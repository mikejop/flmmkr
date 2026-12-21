'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  Loader2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { VideoProgressTracker, currentUserId } from '@/lib/videoProgress';

export interface VimeoVideoItem {
  id: string;
  title: string;
  thumbnail_url: string;
  poster_url?: string;
  duration: number;
  duration_formatted: string;
  embed_url: string;
  part_label?: string;
  default_subtitle?: string;
}

interface VimeoLessonPlayerProps {
  lessonId?: string;
  studentName?: string;
  onLessonEnded?: () => void;
  onPlay?: () => void;
}

type QualityKey = 'original' | 'half' | 'quarter';

interface QualityChoice {
  key: QualityKey;
  label: string;
  shortLabel: string;
  hint: string;
  id: string;
}

const QUALITY_META: Record<QualityKey, { label: string; shortLabel: string; ratio: number }> = {
  original: { label: 'Resolução original', shortLabel: 'Original', ratio: 1 },
  half: { label: 'Metade da resolução original', shortLabel: 'Metade', ratio: 0.5 },
  quarter: { label: 'Um quarto da resolução original', shortLabel: '1/4', ratio: 0.25 },
};

const VIMEO_EVENTS = [
  'ready',
  'loaded',
  'play',
  'playing',
  'pause',
  'ended',
  'timeupdate',
  'seeked',
  'qualitychange',
  'error',
  'bufferstart',
  'bufferend',
];

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function buildQualityChoices(qualities: { id: string }[], sourceHeight: number): QualityChoice[] {
  const numeric = qualities
    .map((q) => {
      const match = /^(\d+)p$/.exec(q.id);
      return match ? { id: q.id, height: Number(match[1]) } : null;
    })
    .filter((q): q is { id: string; height: number } => !!q)
    .sort((a, b) => b.height - a.height);

  if (!numeric.length) return [];

  const maxHeight = numeric[0].height;
  const originalHeight = sourceHeight > 0 ? Math.min(sourceHeight, maxHeight) : maxHeight;
  const pickAtMost = (target: number) =>
    numeric.find((q) => q.height <= target + 1)?.id || numeric[numeric.length - 1].id;

  return (Object.keys(QUALITY_META) as QualityKey[]).map((key) => {
    const meta = QUALITY_META[key];
    const target = Math.round(originalHeight * meta.ratio);
    const id = key === 'original' ? pickAtMost(originalHeight) : pickAtMost(target);
    return {
      key,
      label: meta.label,
      shortLabel: meta.shortLabel,
      hint: `${parseInt(id, 10)}p`,
      id,
    };
  });
}

function buildVimeoEmbedSrc(embedUrl: string): string {
  try {
    const url = new URL(embedUrl);
    // Player próprio: esconde controles, título, autor, avatar e logo do Vimeo.
    url.searchParams.set('controls', '0');
    url.searchParams.set('title', '0');
    url.searchParams.set('byline', '0');
    url.searchParams.set('portrait', '0');
    url.searchParams.set('logo', '0');
    url.searchParams.set('pip', '0');
    url.searchParams.set('dnt', '1');
    url.searchParams.set('autopause', '0');
    return url.toString();
  } catch {
    return embedUrl;
  }
}

function VimeoLessonPlayerInner({
  lessonId,
  onLessonEnded,
  onPlay,
  initialVideos,
}: VimeoLessonPlayerProps & { initialVideos: VimeoVideoItem[] }) {
  const [videos] = useState<VimeoVideoItem[]>(initialVideos);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [iframeKey, setIframeKey] = useState(0);
  const [completedVideos, setCompletedVideos] = useState<string[]>([]);

  const activeVideo = videos[currentIndex] || videos[0];
  const embedSrc = useMemo(() => buildVimeoEmbedSrc(activeVideo.embed_url), [activeVideo.embed_url]);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const initKeyRef = useRef('');
  const resumedKeyRef = useRef('');
  const appliedQualityRef = useRef('');
  const hideControlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPlayRef = useRef(false);
  const isPlayingRef = useRef(false);

  const [tracker, setTracker] = useState<VideoProgressTracker | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(activeVideo.duration || 0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [qualities, setQualities] = useState<{ id: string; label?: string }[]>([]);
  const [sourceHeight, setSourceHeight] = useState(0);
  const [qualityKey, setQualityKey] = useState<QualityKey>('original');
  const [videoError, setVideoError] = useState(false);

  const qualityChoices = useMemo(
    () => buildQualityChoices(qualities, sourceHeight),
    [qualities, sourceHeight],
  );
  const activeQuality = qualityChoices.find((q) => q.key === qualityKey) || qualityChoices[0];
  const posterUrl = activeVideo.poster_url || activeVideo.thumbnail_url || '';
  const showPoster = !!posterUrl && !hasStarted && !videoError;

  const post = useCallback((method: string, value?: unknown) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(value === undefined ? { method } : { method, value }, '*');
  }, []);

  // Rastreador de progresso (mesma API usada pelo player do Panda)
  useEffect(() => {
    let alive = true;
    let created: VideoProgressTracker | null = null;
    (async () => {
      const uid = await currentUserId();
      if (!alive) return;
      created = new VideoProgressTracker(uid);
      await Promise.race([
        created.loadRemote(initialVideos.map((v) => v.id)),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
      if (alive) setTracker(created);
      else created.dispose();
    })();
    return () => {
      alive = false;
      created?.dispose();
      setTracker(null);
    };
  }, [initialVideos]);

  const initPlayer = useCallback(() => {
    const key = `${activeVideo.id}-${iframeKey}`;
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    setIsReady(true);
    setIsBuffering(false);
    post('getDuration');
    post('getCurrentTime');
    post('getQualities');
    post('getVideoHeight');
    post('getMuted');
    post('getVolume');
    if (pendingPlayRef.current) {
      pendingPlayRef.current = false;
      post('play');
    }
  }, [activeVideo.id, iframeKey, post]);

  const subscribeEvents = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    for (const value of VIMEO_EVENTS) win.postMessage({ method: 'addEventListener', value }, '*');
  }, []);

  const clearControlsTimer = useCallback(() => {
    if (hideControlsTimerRef.current) {
      clearTimeout(hideControlsTimerRef.current);
      hideControlsTimerRef.current = null;
    }
  }, []);

  const scheduleHideControls = useCallback(() => {
    clearControlsTimer();
    hideControlsTimerRef.current = setTimeout(() => setShowControls(false), 3200);
  }, [clearControlsTimer]);

  useEffect(() => () => {
    clearControlsTimer();
    if (initTimerRef.current) clearTimeout(initTimerRef.current);
  }, [clearControlsTimer]);

  // Retoma de onde o aluno parou (uma vez por vídeo)
  useEffect(() => {
    if (!tracker || !isReady) return;
    const key = `${activeVideo.id}-${iframeKey}`;
    if (resumedKeyRef.current === key) return;
    resumedKeyRef.current = key;
    const pos = tracker.getResume(activeVideo.id, duration || activeVideo.duration || undefined);
    if (pos > 0) post('setCurrentTime', pos);
  }, [tracker, isReady, activeVideo.id, activeVideo.duration, duration, iframeKey, post]);

  // Aplica a qualidade escolhida assim que o player informa as qualidades disponíveis
  useEffect(() => {
    if (!isReady || !activeQuality) return;
    const key = `${activeVideo.id}-${iframeKey}:${activeQuality.id}`;
    if (appliedQualityRef.current === key) return;
    appliedQualityRef.current = key;
    post('setQuality', activeQuality.id);
  }, [isReady, activeQuality, activeVideo.id, iframeKey, post]);

  const handleSelectVideo = useCallback((index: number) => {
    if (index === currentIndex || index < 0 || index >= videos.length) return;
    tracker?.flush(true);
    if (initTimerRef.current) {
      clearTimeout(initTimerRef.current);
      initTimerRef.current = null;
    }
    pendingPlayRef.current = false;
    isPlayingRef.current = false;
    setCurrentIndex(index);
    setIframeKey((k) => k + 1);
    setIsReady(false);
    setIsPlaying(false);
    setIsBuffering(false);
    setHasStarted(false);
    setCurrentTime(0);
    setDuration(videos[index]?.duration || 0);
    setQualities([]);
    setSourceHeight(0);
    setQualityKey('original');
    setShowQualityMenu(false);
    setVideoError(false);
    setShowControls(true);
  }, [currentIndex, tracker, videos]);

  // Mensagens do player Vimeo (mesmo protocolo postMessage do player.js)
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const frame = iframeRef.current;
      if (!frame || event.source !== frame.contentWindow) return;
      let data = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== 'object') return;

      if (typeof data.event === 'string') {
        const d = (data.data || {}) as {
          seconds?: number;
          percent?: number;
          duration?: number;
          quality?: string;
        };
        switch (data.event) {
          case 'ready':
          case 'loaded':
            initPlayer();
            break;
          case 'play': {
            pendingPlayRef.current = false;
            isPlayingRef.current = true;
            setHasStarted(true);
            setIsPlaying(true);
            setIsBuffering(false);
            setShowControls(true);
            scheduleHideControls();
            onPlay?.();
            tracker?.handle(activeVideo.id, lessonId || 'mod1-analise-tecnica', { message: 'panda_play' }, activeVideo.duration || undefined);
            break;
          }
          case 'playing':
            setIsBuffering(false);
            break;
          case 'pause':
            isPlayingRef.current = false;
            setIsPlaying(false);
            setIsBuffering(false);
            setShowControls(true);
            clearControlsTimer();
            tracker?.handle(
              activeVideo.id,
              lessonId || 'mod1-analise-tecnica',
              { message: 'panda_pause', currentTime: typeof d.seconds === 'number' ? d.seconds : undefined },
              activeVideo.duration || undefined,
            );
            break;
          case 'timeupdate':
            if (typeof d.seconds === 'number') setCurrentTime(d.seconds);
            if (typeof d.duration === 'number' && d.duration > 0) setDuration(d.duration);
            tracker?.handle(
              activeVideo.id,
              lessonId || 'mod1-analise-tecnica',
              { message: 'panda_timeupdate', currentTime: d.seconds, duration: d.duration },
              activeVideo.duration || undefined,
            );
            break;
          case 'seeked':
            if (typeof d.seconds === 'number') setCurrentTime(d.seconds);
            tracker?.handle(
              activeVideo.id,
              lessonId || 'mod1-analise-tecnica',
              { message: 'panda_seeked', currentTime: d.seconds },
              activeVideo.duration || undefined,
            );
            break;
          case 'ended': {
            isPlayingRef.current = false;
            setIsPlaying(false);
            setIsBuffering(false);
            setShowControls(true);
            clearControlsTimer();
            tracker?.handle(activeVideo.id, lessonId || 'mod1-analise-tecnica', { message: 'panda_ended' }, activeVideo.duration || undefined);
            setCompletedVideos((prev) => (prev.includes(activeVideo.id) ? prev : [...prev, activeVideo.id]));
            if (currentIndex >= videos.length - 1) onLessonEnded?.();
            break;
          }
          case 'qualitychange':
            if (typeof d.quality === 'string') {
              const match = qualityChoices.find((q) => q.id === d.quality);
              if (match) setQualityKey(match.key);
            }
            break;
          case 'bufferstart':
            if (isPlayingRef.current || pendingPlayRef.current) setIsBuffering(true);
            break;
          case 'bufferend':
            setIsBuffering(false);
            break;
          case 'error':
            setVideoError(true);
            setIsBuffering(false);
            break;
          default:
            break;
        }
        return;
      }

      if (typeof data.method === 'string') {
        switch (data.method) {
          case 'getDuration':
            if (typeof data.value === 'number' && data.value > 0) setDuration(data.value);
            break;
          case 'getCurrentTime':
            if (typeof data.value === 'number' && data.value > 0 && currentTime === 0) setCurrentTime(data.value);
            break;
          case 'getQualities':
            if (Array.isArray(data.value)) {
              setQualities(
                data.value.filter(
                  (q: unknown): q is { id: string; label?: string } =>
                    !!q && typeof q === 'object' && typeof (q as { id?: unknown }).id === 'string',
                ),
              );
            }
            break;
          case 'getVideoHeight':
            if (typeof data.value === 'number' && data.value > 0) setSourceHeight(data.value);
            break;
          case 'getMuted':
            if (typeof data.value === 'boolean') setIsMuted(data.value);
            break;
          case 'getVolume':
            if (typeof data.value === 'number') setVolume(data.value);
            break;
          default:
            break;
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [
    activeVideo.id,
    activeVideo.duration,
    clearControlsTimer,
    currentIndex,
    currentTime,
    initPlayer,
    lessonId,
    onLessonEnded,
    onPlay,
    qualityChoices,
    scheduleHideControls,
    tracker,
    videos.length,
  ]);

  // Fullscreen muda por fora (Esc) → sincroniza o ícone
  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const togglePlay = useCallback(() => {
    if (videoError) return;
    if (isPlaying) {
      post('pause');
      return;
    }
    if (!isReady) {
      pendingPlayRef.current = true;
      setIsBuffering(true);
      return;
    }
    post('play');
  }, [isReady, isPlaying, post, videoError]);

  const seekTo = useCallback((seconds: number) => {
    if (!isReady) return;
    const max = duration || activeVideo.duration || 0;
    const target = Math.max(0, Math.min(max > 0 ? max - 0.25 : seconds, seconds));
    setCurrentTime(target);
    post('setCurrentTime', target);
  }, [isReady, duration, activeVideo.duration, post]);

  const skipBy = useCallback((delta: number) => {
    seekTo((currentTime || 0) + delta);
  }, [seekTo, currentTime]);

  const toggleMute = useCallback(() => {
    if (!isReady) return;
    const next = !isMuted;
    setIsMuted(next);
    post('setMuted', next);
  }, [isReady, isMuted, post]);

  const handleVolumeChange = useCallback((next: number) => {
    if (!isReady) return;
    const clamped = Math.max(0, Math.min(1, next));
    setVolume(clamped);
    if (clamped === 0 !== isMuted) {
      setIsMuted(clamped === 0);
      post('setMuted', clamped === 0);
    }
    post('setVolume', clamped);
  }, [isReady, isMuted, post]);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement === el) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  }, []);

  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (isPlaying) scheduleHideControls();
  }, [isPlaying, scheduleHideControls]);

  const retry = useCallback(() => {
    pendingPlayRef.current = false;
    setVideoError(false);
    setIsReady(false);
    setIsBuffering(false);
    setHasStarted(false);
    initKeyRef.current = '';
    resumedKeyRef.current = '';
    appliedQualityRef.current = '';
    setIframeKey((k) => k + 1);
  }, []);

  const playerKey = `${activeVideo.id}-${iframeKey}`;

  return (
    <div className="w-full bg-[#121318] border border-white/10 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden selection:bg-[#0071e3] selection:text-white">
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => { if (isPlaying) setShowControls(false); }}
        className="relative w-full aspect-[1.54] bg-black overflow-hidden group"
      >
        <iframe
          key={`vimeo-${playerKey}`}
          ref={iframeRef}
          src={embedSrc}
          title={`${activeVideo.title}${activeVideo.part_label ? ` — ${activeVideo.part_label}` : ''}`}
          className="absolute inset-0 h-full w-full border-0"
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => {
            subscribeEvents();
            if (initTimerRef.current) clearTimeout(initTimerRef.current);
            initTimerRef.current = setTimeout(initPlayer, 1200);
          }}
        />

        {/* Thumbnail da aula (capa enviada no Vimeo): aparece até o primeiro play */}
        {showPoster && (
          <div className="pointer-events-none absolute inset-0 z-[12] overflow-hidden bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={posterUrl} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-black/10" aria-hidden="true" />
          </div>
        )}

        {/* Camada de clique: play/pause com um clique, tela cheia com duplo clique */}
        <div
          role="button"
          tabIndex={0}
          aria-label={isPlaying ? 'Pausar vídeo' : 'Reproduzir vídeo'}
          onClick={togglePlay}
          onDoubleClick={toggleFullscreen}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); togglePlay(); }
            if (e.key === 'ArrowRight') { e.preventDefault(); skipBy(10); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); skipBy(-10); }
          }}
          className="absolute inset-0 z-10 cursor-pointer focus:outline-none"
        />

        {/* Botão central de play (some quando está tocando) */}
        {!isPlaying && !videoError && !isBuffering && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/15">
            <span className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-[#0071e3] text-white shadow-2xl pl-1">
              <Play className="h-7 w-7 sm:h-9 sm:w-9 fill-white" aria-hidden="true" />
            </span>
          </div>
        )}

        {/* Carregando / bufferizando (só enquanto toca ou quando não há thumbnail) */}
        {(isBuffering || (!isReady && !showPoster)) && !videoError && (
          <div className="pointer-events-none absolute inset-0 z-[25] flex flex-col items-center justify-center gap-3 bg-black/50">
            <Loader2 className="h-10 w-10 animate-spin text-white" aria-hidden="true" />
            <span role="status" className="text-xs font-medium text-white/80">Carregando vídeo…</span>
          </div>
        )}

        {/* Erro */}
        {videoError && (
          <div className="absolute inset-0 z-[30] flex flex-col items-center justify-center gap-4 bg-black/85 px-6 text-center">
            <p className="text-sm font-medium text-white">Não foi possível carregar o vídeo agora.</p>
            <button
              type="button"
              onClick={retry}
              className="rounded-full bg-[#0071e3] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0077ed] transition-colors cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {/* Barra de controles própria */}
        <div
          className={`absolute inset-x-0 bottom-0 z-30 flex flex-col gap-2 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-3 sm:px-5 pb-3 sm:pb-4 pt-14 transition-opacity duration-300 ${
            showControls || !isPlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Progresso */}
          <div className="relative flex h-5 items-center">
            <div className="absolute inset-x-0 h-1.5 rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0071e3]"
                style={{ width: `${duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={Math.min(currentTime, duration || 1)}
              onChange={(e) => seekTo(Number(e.target.value))}
              aria-label="Progresso do vídeo"
              className="relative z-10 h-5 w-full cursor-pointer opacity-0"
            />
          </div>

          <div className="flex items-center justify-between gap-2 text-white">
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
                title={isPlaying ? 'Pausar' : 'Reproduzir'}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              >
                {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 fill-current" />}
              </button>
              <button
                type="button"
                onClick={() => skipBy(-10)}
                aria-label="Retroceder 10 segundos"
                title="Retroceder 10 segundos"
                className="relative flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-5 w-5" />
                <span className="pointer-events-none absolute text-[8px] font-bold leading-none">10</span>
              </button>
              <button
                type="button"
                onClick={() => skipBy(10)}
                aria-label="Avançar 10 segundos"
                title="Avançar 10 segundos"
                className="relative flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RotateCw className="h-5 w-5" />
                <span className="pointer-events-none absolute text-[8px] font-bold leading-none">10</span>
              </button>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Ativar som' : 'Silenciar'}
                title={isMuted ? 'Ativar som' : 'Silenciar'}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              >
                {isMuted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                aria-label="Volume"
                className="hidden sm:block h-1 w-16 accent-[#0071e3] cursor-pointer"
              />

              <span className="ml-1 font-mono text-[11px] sm:text-xs text-white/85 tabular-nums">
                {formatTime(currentTime)} / {formatTime(duration || activeVideo.duration)}
              </span>
            </div>

            <div className="flex items-center gap-1 sm:gap-2">
              {/* Resolução */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowQualityMenu((v) => !v)}
                  disabled={!qualityChoices.length}
                  aria-haspopup="menu"
                  aria-expanded={showQualityMenu}
                  aria-label={`Resolução: ${activeQuality?.label || 'Original'}`}
                  title={`Resolução: ${activeQuality?.label || 'Original'}`}
                  className="flex h-9 items-center gap-1.5 rounded-full px-2.5 hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-default"
                >
                  <Settings className="h-4.5 w-4.5" />
                  <span className="text-[11px] sm:text-xs font-medium">
                    {activeQuality ? activeQuality.shortLabel : 'Resolução'}
                  </span>
                </button>
                {showQualityMenu && qualityChoices.length > 0 && (
                  <div
                    role="menu"
                    className="absolute bottom-full right-0 mb-2 w-64 overflow-hidden rounded-xl border border-white/15 bg-[#16171d] p-1.5 text-white shadow-2xl"
                  >
                    {qualityChoices.map((choice) => {
                      const selected = choice.key === qualityKey;
                      return (
                        <button
                          key={choice.key}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          onClick={() => {
                            setQualityKey(choice.key);
                            setShowQualityMenu(false);
                          }}
                          className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                            selected ? 'bg-[#0071e3]/20 text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <span>
                            <span className="block font-medium">{choice.label}</span>
                            <span className="block text-[10px] text-white/50">{choice.hint}</span>
                          </span>
                          {selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0071e3]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
                title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              >
                {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Barra inferior: partes da aula e navegação */}
      <div className="px-4 py-3 bg-[#0d0e12] border-t border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs text-white/70">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#0071e3]" />
          <span className="truncate font-medium text-white">{activeVideo.title}</span>
          <span className="shrink-0 text-white/40">
            · {activeVideo.part_label || `Parte ${String(currentIndex + 1).padStart(2, '0')}`}
          </span>
          <span className="hidden sm:flex items-center gap-1 text-white/40">
            <Clock className="h-3 w-3" />
            {formatTime(duration || activeVideo.duration)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {videos.map((vid, idx) => {
            const isCurrent = idx === currentIndex;
            const isDone = completedVideos.includes(vid.id);
            return (
              <button
                key={vid.id}
                type="button"
                onClick={() => handleSelectVideo(idx)}
                aria-current={isCurrent ? 'true' : undefined}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border-[#0071e3] bg-[#0071e3]/15 text-white'
                    : 'border-white/10 bg-white/5 text-white/65 hover:bg-white/10 hover:text-white'
                }`}
              >
                {isDone && <CheckCircle2 className="h-3 w-3 text-emerald-400" aria-hidden="true" />}
                {vid.part_label || `Parte ${String(idx + 1).padStart(2, '0')}`}
              </button>
            );
          })}

          {currentIndex > 0 && (
            <button
              type="button"
              onClick={() => handleSelectVideo(currentIndex - 1)}
              className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1.5 text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Anterior</span>
            </button>
          )}
          {currentIndex < videos.length - 1 ? (
            <button
              type="button"
              onClick={() => handleSelectVideo(currentIndex + 1)}
              className="flex items-center gap-1 rounded-full bg-[#0071e3] px-3.5 py-1.5 font-medium text-white shadow-sm transition-colors hover:bg-[#0077ed] cursor-pointer"
            >
              <span>Próximo vídeo</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <span className="flex items-center gap-1 font-medium text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Playlist completa</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VimeoLessonPlayer(props: VimeoLessonPlayerProps) {
  const lessonId = props.lessonId || 'mod1-analise-tecnica';
  type LoadState = { lessonId: string; status: 'loading' | 'error' | 'ready'; videos: VimeoVideoItem[]; denied?: boolean };
  const [loaded, setLoaded] = useState<LoadState>({ lessonId, status: 'loading', videos: [] });
  const state: LoadState = loaded.lessonId === lessonId ? loaded : { lessonId, status: 'loading', videos: [] };
  const setState = (next: Omit<LoadState, 'lessonId'>) => setLoaded({ ...next, lessonId });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/api/content/panda-info?lessonId=${encodeURIComponent(lessonId)}`, {
          cache: 'no-store',
          credentials: 'same-origin',
        });
        const data = await res.json().catch(() => null);
        if (!alive) return;
        if (res.ok && data?.success && Array.isArray(data.videos) && data.videos.length > 0) {
          setState({ status: 'ready', videos: data.videos as VimeoVideoItem[] });
        } else {
          setState({ status: 'error', videos: [], denied: res.status === 401 || res.status === 403 });
        }
      } catch {
        if (alive) setState({ status: 'error', videos: [] });
      }
    })();
    return () => { alive = false; };
  }, [lessonId, attempt]);

  if (state.status === 'ready') {
    return <VimeoLessonPlayerInner key={lessonId} {...props} lessonId={lessonId} initialVideos={state.videos} />;
  }

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-white/10 bg-[#121318] shadow-2xl sm:rounded-3xl">
      <div className="flex aspect-[1.54] w-full flex-col items-center justify-center gap-4 bg-black px-6 text-center">
        {state.status === 'loading' ? (
          <>
            <span aria-hidden="true" className="h-12 w-12 animate-spin rounded-full border-4 border-white/15 border-t-[#0071e3] motion-reduce:animate-none" />
            <span role="status" className="font-sans text-sm font-medium text-white/70">Carregando vídeo…</span>
          </>
        ) : (
          <>
            <p role="alert" className="max-w-sm font-sans text-sm text-white/80">
              {state.denied ? 'O vídeo está disponível só para alunos com acesso ativo.' : 'Não foi possível carregar o vídeo agora.'}
            </p>
            <button
              type="button"
              onClick={() => { setState({ status: 'loading', videos: [] }); setAttempt((n) => n + 1); }}
              className="rounded-full bg-[#0071e3] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0077ed] cursor-pointer"
            >
              Tentar novamente
            </button>
          </>
        )}
      </div>
    </div>
  );
}
