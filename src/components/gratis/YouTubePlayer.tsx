'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Captions,
  Settings,
  Maximize,
  Minimize,
  Check,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import gsap from 'gsap';
import { YT_THUMB, type FreeChapter } from '@/config/freeContent';
import { BN_PERCENT_OFF } from '@/components/BlackNovember';
import { COLOR_MASTER_HREF } from '@/components/gratis/ColorMasterAd';

/** Botão da promoção durante o vídeo: fica 5 s na tela. */
const PROMO_MS = 5000;
/** Vídeos a partir de 4 min: promoção a cada 25%. Mais curtos: uma vez, aos 30 s. */
const promoTimes = (duration: number) =>
  duration >= 240 ? [0.25, 0.5, 0.75].map((f) => f * duration) : duration > 30 ? [30] : [];

/** Botão azul no canto superior direito do player: entra e sai com GSAP (acelera e desacelera). */
function PromoButton({ onHidden }: { onHidden: () => void }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tl = gsap.timeline({ onComplete: onHidden });
    tl.fromTo(el, { autoAlpha: 0, y: -24, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, duration: reduce ? 0 : 0.8, ease: 'power3.inOut' })
      .to(el, { autoAlpha: 0, y: -16, scale: 0.96, duration: reduce ? 0 : 0.7, ease: 'power2.inOut' }, PROMO_MS / 1000 - (reduce ? 0 : 0.7));
    return () => {
      tl.kill();
    };
  }, [onHidden]);

  return (
    <Link
      ref={ref}
      href={COLOR_MASTER_HREF}
      prefetch
      style={{ visibility: 'hidden' }}
      className="absolute right-3 top-3 z-20 flex items-center gap-2 rounded-full bg-[#0071e3] py-2.5 pl-4 pr-3 text-xs font-semibold text-white shadow-lg shadow-black/40 transition-colors hover:bg-[#0077ed] sm:right-5 sm:top-5 sm:text-sm"
    >
      Black November: Color Master® com {BN_PERCENT_OFF}% OFF <ChevronRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}

/** Parte da YouTube IFrame API usada aqui (https://developers.google.com/youtube/iframe_api_reference). */
type YTPlayer = {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  loadVideoById(id: string): void;
  getCurrentTime(): number;
  getDuration(): number;
  getVideoLoadedFraction(): number;
  getPlayerState(): number;
  setPlaybackRate(rate: number): void;
  getPlaybackRate(): number;
  getAvailablePlaybackRates(): number[];
  getPlaybackQuality(): string;
  getAvailableQualityLevels(): string[];
  // Sem efeito desde 2019 (o YouTube ignora), mas não custa pedir.
  setPlaybackQuality(q: string): void;
  mute(): void;
  unMute(): void;
  isMuted(): boolean;
  // Módulo de legendas: não está na documentação oficial, mas é o que o próprio YouTube usa.
  loadModule(name: string): void;
  unloadModule(name: string): void;
  setOption(module: string, option: string, value: unknown): void;
  getOption(module: string, option: string): unknown;
  destroy(): void;
};

type YTEvent = { target: YTPlayer; data: number };
type YTNamespace = {
  Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer;
};
type YTWindow = typeof window & { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void };

const STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3 } as const;

let apiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeApi(): Promise<YTNamespace> {
  const w = window as YTWindow;
  if (w.YT?.Player) return Promise.resolve(w.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve) => {
      const prev = w.onYouTubeIframeAPIReady;
      w.onYouTubeIframeAPIReady = () => {
        prev?.();
        resolve(w.YT as YTNamespace);
      };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      document.head.appendChild(s);
    });
  }
  return apiPromise;
}

/** Altura em pixels de cada resolução: o player é renderizado nesse tamanho e reduzido na tela (ver `quality`). */
const QUALITY_HEIGHT: Record<string, number> = {
  tiny: 144,
  small: 240,
  medium: 360,
  large: 480,
  hd720: 720,
  hd1080: 1080,
  hd1440: 1440,
  hd2160: 2160,
  highres: 2880,
};

const QUALITY_LABEL: Record<string, string> = {
  tiny: '144p',
  small: '240p',
  medium: '360p',
  large: '480p',
  hd720: '720p',
  hd1080: '1080p',
  hd1440: '1440p',
  hd2160: '4K',
  highres: '4K+',
};

function formatTime(s: number): string {
  if (!Number.isFinite(s) || s < 0) s = 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  const mm = h ? String(m).padStart(2, '0') : String(m);
  return `${h ? `${h}:` : ''}${mm}:${String(sec).padStart(2, '0')}`;
}

type CaptionTrack = { languageCode: string; displayName?: string; kind?: string };

const pickTrack = (list: CaptionTrack[]) => list.find((t) => t.languageCode.startsWith('pt')) || list[0];

type FsDocument = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
type FsElement = HTMLElement & { webkitRequestFullscreen?: () => void };

/**
 * Player do YouTube sem os controles do YouTube (controls=0), com controles próprios do site.
 * Resolução: o YouTube ignora setPlaybackQuality desde 2019, mas escolhe a resolução pelo tamanho do player.
 * Ao escolher uma resolução, o iframe é renderizado nesse tamanho (ex.: 1920x1080) e reduzido com CSS para caber na tela.
 * A resolução que o YouTube está usando de fato aparece no menu; com conexão lenta ela pode ficar abaixo da escolhida.
 */
export function YouTubePlayer({
  videoId,
  title,
  chapters = [],
  promo = false,
  onEnded,
  overlay,
}: {
  videoId: string;
  title: string;
  chapters?: FreeChapter[];
  /** Mostra o botão da promoção do Color Master durante o vídeo. */
  promo?: boolean;
  /** Chamado quando o vídeo chega ao fim. */
  onEnded?: () => void;
  /** Camada por cima do vídeo, dentro do player (ex.: anúncio no fim do vídeo). Vale também em tela cheia. */
  overlay?: React.ReactNode;
}) {
  const onEndedRef = useRef(onEnded);
  useEffect(() => {
    onEndedRef.current = onEnded;
  });
  const wrapRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const captionsOnRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [state, setState] = useState<number>(-1);
  // No iPhone o primeiro play precisa ser um toque dentro do iframe; até lá ele recebe os toques.
  const [started, setStarted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const [muted, setMuted] = useState(false);
  // Autoplay com som bloqueado (Safari, celular): o vídeo começa sem som e aparece o botão "Ativar som".
  const [autoMuted, setAutoMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [rates, setRates] = useState<number[]>([1]);
  const [quality, setQuality] = useState('');
  const [qualities, setQualities] = useState<string[]>([]);
  const [qualityPref, setQualityPref] = useState<string>('auto');
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [tracks, setTracks] = useState<CaptionTrack[]>([]);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [menu, setMenu] = useState<null | 'settings'>(null);
  // Altura máxima do menu: cabe dentro do player (no celular em retrato o player é baixo).
  const [menuMax, setMenuMax] = useState(400);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isFs, setIsFs] = useState(false);
  const [pseudoFs, setPseudoFs] = useState(false);
  const [scrub, setScrub] = useState<number | null>(null);

  const playing = state === STATE.PLAYING || state === STATE.BUFFERING;

  const readCaptionTracks = useCallback((p: YTPlayer) => {
    try {
      const list = p.getOption('captions', 'tracklist') as CaptionTrack[] | undefined;
      if (Array.isArray(list) && list.length) {
        setTracks(list);
        // As legendas começam desligadas; só ligam quando a pessoa aperta o botão.
        if (captionsOnRef.current) p.setOption('captions', 'track', { languageCode: pickTrack(list).languageCode });
        else p.setOption('captions', 'track', {});
      }
    } catch {
      /* vídeo sem legendas */
    }
  }, []);

  // Cria o player uma vez; troca de vídeo usa loadVideoById.
  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return;
    loadYouTubeApi().then((YT) => {
      if (cancelled || playerRef.current) return;
      // O YouTube troca o elemento alvo pelo iframe: usamos um filho criado fora do React.
      const target = document.createElement('div');
      host.appendChild(target);
      playerRef.current = new YT.Player(target, {
        host: 'https://www.youtube-nocookie.com',
        videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          rel: 0,
          playsinline: 1,
          iv_load_policy: 3,
          cc_load_policy: 0,
          cc_lang_pref: 'pt',
          hl: 'pt-BR',
          origin: window.location.origin,
        },
        events: {
          onReady: (e: YTEvent) => {
            setReady(true);
            setDuration(e.target.getDuration());
            setRates(e.target.getAvailablePlaybackRates());
            setMuted(e.target.isMuted());
            // Sem isso o vídeo fica parado com o botão e os controles do YouTube à mostra.
            setTimeout(() => {
              const p = e.target;
              if (cancelled || p.getPlayerState() === STATE.PLAYING || p.getPlayerState() === STATE.BUFFERING) return;
              p.mute();
              p.playVideo();
              setMuted(true);
              setAutoMuted(true);
            }, 1200);
          },
          onStateChange: (e: YTEvent) => {
            setState(e.data);
            // Ao pausar, os controles voltam; ao retomar, somem depois de alguns segundos.
            if (e.data !== STATE.PLAYING) setControlsVisible(true);
            if (e.data === STATE.ENDED) onEndedRef.current?.();
            if (e.data === STATE.PLAYING) {
              setStarted(true);
              setDuration(e.target.getDuration());
              setQuality(e.target.getPlaybackQuality());
              // Abaixo de 480p o YouTube não desce: o player pequeno continua em 480p, então essas opções não aparecem.
              setQualities(e.target.getAvailableQualityLevels().filter((q) => QUALITY_HEIGHT[q] >= 480));
              // Garante a legenda desligada se o YouTube ligou sozinho (preferência salva no navegador).
              if (!captionsOnRef.current) readCaptionTracks(e.target);
            }
          },
          onPlaybackRateChange: (e: YTEvent) => setRate(e.data as unknown as number),
          onPlaybackQualityChange: (e: YTEvent) => setQuality(String(e.data)),
          onApiChange: (e: YTEvent) => readCaptionTracks(e.target),
        },
      });
    });
    return () => {
      cancelled = true;
      playerRef.current?.destroy();
      playerRef.current = null;
      host.innerHTML = '';
    };
    // videoId inicial: as trocas seguintes passam pelo efeito abaixo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const firstVideo = useRef(videoId);
  useEffect(() => {
    if (videoId === firstVideo.current) return;
    firstVideo.current = videoId;
    const p = playerRef.current;
    if (!p || !ready) return;
    setTracks([]);
    setQualities([]);
    setTime(0);
    setLoaded(0);
    p.loadVideoById(videoId);
  }, [videoId, ready]);

  // Tempo e buffer enquanto toca.
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      const p = playerRef.current;
      if (!p) return;
      setTime(p.getCurrentTime());
      setLoaded(p.getVideoLoadedFraction());
    }, 250);
    return () => clearInterval(id);
  }, [playing]);

  const showControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControlsVisible(false), 2800);
  }, []);

  useEffect(() => {
    // Pausado ou com menu aberto os controles ficam visíveis (ver `visible`); tocando, somem sozinhos.
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (playing && !menu) hideTimer.current = setTimeout(() => setControlsVisible(false), 2800);
  }, [playing, menu, showControls]);

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (p.getPlayerState() === STATE.PLAYING) p.pauseVideo();
    else p.playVideo();
  }, []);

  const seekBy = useCallback((delta: number) => {
    const p = playerRef.current;
    if (!p) return;
    const next = Math.max(0, Math.min(p.getDuration() || 0, p.getCurrentTime() + delta));
    p.seekTo(next, true);
    setTime(next);
  }, []);

  const seekTo = useCallback((t: number) => {
    playerRef.current?.seekTo(t, true);
    setTime(t);
  }, []);

  const toggleMute = () => {
    const p = playerRef.current;
    if (!p) return;
    if (p.isMuted()) p.unMute();
    else p.mute();
    setMuted(!muted);
    setAutoMuted(false);
  };

  const changeRate = (r: number) => {
    playerRef.current?.setPlaybackRate(r);
    setRate(r);
  };

  const toggleCaptions = () => {
    const p = playerRef.current;
    if (!p || !tracks.length) return;
    const next = !captionsOn;
    p.setOption('captions', 'track', next ? { languageCode: pickTrack(tracks).languageCode } : {});
    captionsOnRef.current = next;
    setCaptionsOn(next);
  };

  const changeQuality = (q: string) => {
    if (q !== 'auto') playerRef.current?.setPlaybackQuality(q);
    setQualityPref(q);
  };

  // Tamanho do player na tela, para reduzir o iframe renderizado na resolução escolhida.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Tela cheia: API nativa onde existe; no iPhone (sem fullscreen de elemento) o player ocupa a tela via CSS.
  useEffect(() => {
    const onChange = () => {
      const d = document as FsDocument;
      setIsFs(Boolean(d.fullscreenElement || d.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, []);

  useEffect(() => {
    if (!pseudoFs) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [pseudoFs]);

  const fullscreen = isFs || pseudoFs;

  const toggleFullscreen = useCallback(() => {
    const d = document as FsDocument;
    const el = wrapRef.current as FsElement | null;
    if (!el) return;
    if (pseudoFs) return setPseudoFs(false);
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      if (d.exitFullscreen) d.exitFullscreen();
      else d.webkitExitFullscreen?.();
      return;
    }
    if (el.requestFullscreen) {
      el.requestFullscreen()
        .then(() => {
          // Celular: tenta girar para paisagem (Android; o iOS não deixa).
          const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
          o?.lock?.('landscape').catch(() => {});
        })
        .catch(() => setPseudoFs(true));
    } else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    else setPseudoFs(true);
  }, [pseudoFs]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!started) return;
    const k = e.key;
    if (k === ' ' || k === 'k') togglePlay();
    else if (k === 'ArrowLeft' || k === 'j') seekBy(-10);
    else if (k === 'ArrowRight' || k === 'l') seekBy(10);
    else if (k === 'f') toggleFullscreen();
    else if (k === 'm') toggleMute();
    else if (k === 'Escape' && pseudoFs) setPseudoFs(false);
    else return;
    e.preventDefault();
    showControls();
  };

  // Toque: um toque mostra/esconde os controles; toque duplo nas laterais volta/avança 10 s. Mouse: clique = play/pause.
  const lastTap = useRef<{ t: number; x: number } | null>(null);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSurfacePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (menu) return setMenu(null);
    if (e.pointerType === 'mouse') {
      togglePlay();
      showControls();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const now = Date.now();
    if (lastTap.current && now - lastTap.current.t < 300) {
      if (tapTimer.current) clearTimeout(tapTimer.current);
      lastTap.current = null;
      if (x < 0.35) seekBy(-10);
      else if (x > 0.65) seekBy(10);
      else togglePlay();
      showControls();
      return;
    }
    lastTap.current = { t: now, x };
    tapTimer.current = setTimeout(() => {
      lastTap.current = null;
      if (controlsVisible && playing) setControlsVisible(false);
      else showControls();
    }, 280);
  };

  // Barra de progresso com arraste (mouse e toque).
  const barRef = useRef<HTMLDivElement>(null);
  const timeAt = (clientX: number) => {
    const r = barRef.current?.getBoundingClientRect();
    if (!r || !duration) return 0;
    return Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * duration;
  };
  const onBarDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setScrub(timeAt(e.clientX));
  };
  const onBarMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrub !== null) setScrub(timeAt(e.clientX));
  };
  const onBarUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrub === null) return;
    seekTo(timeAt(e.clientX));
    setScrub(null);
    showControls();
  };
  const onBarKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.stopPropagation();
      e.preventDefault();
      seekBy(e.key === 'ArrowLeft' ? -5 : 5);
    }
  };

  const shownTime = scrub ?? time;
  const pct = duration ? (shownTime / duration) * 100 : 0;

  // Capítulos: cada um vira um trecho da barra, como no YouTube. Sem capítulos, um trecho só.
  const segments = (chapters.length && duration ? chapters : [{ start: 0, title: '' }]).map((c, i, all) => ({
    ...c,
    end: i + 1 < all.length ? all[i + 1].start : duration,
  }));
  const chapterAt = (t: number) => (chapters.length ? [...segments].reverse().find((c) => t >= c.start) : undefined);
  const currentChapter = chapterAt(shownTime);
  const hoverTime = scrub ?? (hoverX !== null && duration ? hoverX * duration : null);
  const fill = (t: number, c: { start: number; end: number }) =>
    `${Math.max(0, Math.min(1, (t - c.start) / Math.max(c.end - c.start, 0.001))) * 100}%`;

  // Resolução escolhida: o iframe é renderizado no tamanho dela e reduzido para caber no player.
  const forcedH = qualityPref !== 'auto' ? QUALITY_HEIGHT[qualityPref] : 0;
  const forcedW = (forcedH * 16) / 9;
  const scale = forcedH && box.w ? Math.min(box.w / forcedW, box.h / forcedH) : 1;
  const hostStyle: React.CSSProperties | undefined = forcedH
    ? {
        right: 'auto',
        bottom: 'auto',
        width: forcedW,
        height: forcedH,
        transformOrigin: '0 0',
        transform: `translate(${(box.w - forcedW * scale) / 2}px, ${(box.h - forcedH * scale) / 2}px) scale(${scale})`,
      }
    : undefined;
  const ended = state === STATE.ENDED;

  // Promoção: cada marca dispara uma vez por vídeo, só se o vídeo passar por ela tocando (pular por cima não dispara).
  const promoShownRef = useRef<Set<number>>(new Set());
  const [promoOn, setPromoOn] = useState(false);
  useEffect(() => {
    promoShownRef.current = new Set();
  }, [videoId]);
  useEffect(() => {
    if (!promo || !playing || promoOn || !duration) return;
    const due = promoTimes(duration).find((t) => time >= t && time < t + 3 && !promoShownRef.current.has(t));
    if (due === undefined) return;
    promoShownRef.current.add(due);
    setPromoOn(true);
  }, [promo, playing, promoOn, duration, time]);
  const hidePromo = useCallback(() => setPromoOn(false), []);
  const visible = controlsVisible || !playing || Boolean(menu);
  const btn =
    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/90 transition hover:bg-white/15 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0071e3] disabled:opacity-35';

  return (
    <div
      ref={wrapRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseMove={started ? showControls : undefined}
      aria-label={`Player: ${title}`}
      className={`group/player relative select-none overflow-hidden bg-black outline-none ${
        fullscreen ? 'fixed inset-0 z-[100] h-[100dvh] w-screen' : 'aspect-video w-full rounded-none sm:rounded-3xl'
      } ${visible ? '' : 'cursor-none'}`}
    >
      {/* iframe do YouTube, 90px mais alto em cima e embaixo: o vídeo continua do mesmo tamanho, mas o título, "Mais vídeos"
          e o logo que o YouTube mostra ao começar e ao pular ficam nessas faixas, cortadas pelo player. */}
      <div
        ref={hostRef}
        style={hostStyle}
        className="absolute inset-0 [&_iframe]:absolute [&_iframe]:inset-x-0 [&_iframe]:top-[-90px] [&_iframe]:h-[calc(100%+180px)] [&_iframe]:w-full"
      />

      {/* Capa enquanto o player carrega */}
      {!ready && (
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={YT_THUMB(videoId)} alt="" className="h-full w-full object-cover opacity-60" />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/25 border-t-white" />
          </div>
        </div>
      )}

      {/* Superfície de toque/clique: só depois do primeiro play (antes, o toque vai para o iframe) */}
      {started && <div className="absolute inset-0" onPointerUp={onSurfacePointerUp} />}

      {autoMuted && muted && started && !ended && (
        <button
          type="button"
          onClick={toggleMute}
          className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/70 px-4 py-2 text-xs font-semibold text-white backdrop-blur transition hover:bg-black/85 sm:left-5 sm:top-5 sm:text-sm"
        >
          <VolumeX className="h-4 w-4" aria-hidden="true" /> Ativar som
        </button>
      )}

      {promoOn && <PromoButton key={videoId} onHidden={hidePromo} />}

      {/* Fim do vídeo: cobre as sugestões do YouTube */}
      {ended && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/85 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={YT_THUMB(videoId)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
          <button
            type="button"
            onClick={() => seekTo(0)}
            className="relative flex items-center gap-2 rounded-full bg-[#0071e3] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0077ed]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Assistir de novo
          </button>
        </div>
      )}

      {/* Pausado: botão grande central */}
      {started && !playing && !ended && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Continuar"
          className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#0071e3]/95 text-white shadow-2xl transition hover:scale-105 hover:bg-[#0077ed] sm:h-20 sm:w-20"
        >
          <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" aria-hidden="true" />
        </button>
      )}

      {/* Barra de controles */}
      {started && (
        <div
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-10 transition-opacity duration-300 sm:px-4 sm:pb-3 ${
            visible ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          {/* Progresso */}
          <div
            ref={barRef}
            role="slider"
            tabIndex={0}
            aria-label="Progresso do vídeo"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(shownTime)}
            aria-valuetext={`${formatTime(shownTime)} de ${formatTime(duration)}`}
            onPointerDown={onBarDown}
            onPointerMove={(e) => {
              onBarMove(e);
              const r = barRef.current?.getBoundingClientRect();
              if (r && e.pointerType === 'mouse') setHoverX(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
            }}
            onPointerLeave={() => setHoverX(null)}
            onPointerUp={onBarUp}
            onPointerCancel={() => setScrub(null)}
            onKeyDown={onBarKey}
            className="group/bar relative mx-2 flex h-5 cursor-pointer touch-none items-center outline-none"
          >
            <div className="flex h-1.5 w-full items-center gap-[3px]">
              {segments.map((c) => {
                const hovered = hoverTime !== null && hoverTime >= c.start && hoverTime < c.end;
                return (
                  <div
                    key={c.start}
                    className={`relative overflow-hidden rounded-full bg-white/25 transition-[height] ${
                      hovered && chapters.length ? 'h-1.5' : 'h-1 group-hover/bar:h-1.5'
                    }`}
                    style={{ width: `${duration ? ((c.end - c.start) / duration) * 100 : 100}%` }}
                  >
                    <div className="absolute inset-y-0 left-0 bg-white/35" style={{ width: fill(loaded * duration, c) }} />
                    <div className="absolute inset-y-0 left-0 bg-[#0071e3]" style={{ width: fill(shownTime, c) }} />
                  </div>
                );
              })}
            </div>
            {/* Prévia ao passar o mouse ou arrastar: tempo e capítulo */}
            {hoverTime !== null && (
              <div
                className="pointer-events-none absolute bottom-6 -translate-x-1/2 whitespace-nowrap rounded-lg bg-black/80 px-2.5 py-1 text-center text-[11px] text-white shadow-lg backdrop-blur"
                style={{ left: `clamp(70px, ${(hoverTime / (duration || 1)) * 100}%, calc(100% - 70px))` }}
              >
                {chapterAt(hoverTime)?.title && (
                  <span className="block max-w-[220px] truncate font-semibold">{chapterAt(hoverTime)?.title}</span>
                )}
                <span className="tabular-nums text-white/75">{formatTime(hoverTime)}</span>
              </div>
            )}
            <div
              className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow transition-transform ${
                scrub !== null ? 'scale-125' : 'scale-0 group-hover/bar:scale-100 group-focus-visible/bar:scale-100'
              }`}
              style={{ left: `${pct}%` }}
            />
          </div>

          <div className="mt-1 flex items-center gap-0.5 sm:gap-1">
            <button type="button" onClick={togglePlay} aria-label={playing ? 'Pausar' : 'Reproduzir'} className={btn}>
              {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
            </button>
            <button type="button" onClick={() => seekBy(-10)} aria-label="Voltar 10 segundos" className={`${btn} relative`}>
              <RotateCcw className="h-5 w-5" />
              <span className="absolute text-[8px] font-bold">10</span>
            </button>
            <button type="button" onClick={() => seekBy(10)} aria-label="Avançar 10 segundos" className={`${btn} relative`}>
              <RotateCw className="h-5 w-5" />
              <span className="absolute text-[8px] font-bold">10</span>
            </button>
            <button type="button" onClick={toggleMute} aria-label={muted ? 'Ativar som' : 'Silenciar'} className={`${btn} hidden sm:flex`}>
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <span className="ml-1 whitespace-nowrap text-[11px] tabular-nums text-white/80 sm:text-xs">
              {formatTime(shownTime)} <span className="text-white/40">/ {formatTime(duration)}</span>
            </span>
            {currentChapter?.title && (
              <span className="ml-2 hidden min-w-0 truncate text-xs text-white/70 sm:block">· {currentChapter.title}</span>
            )}

            <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
              <button
                type="button"
                onClick={toggleCaptions}
                disabled={!tracks.length}
                aria-pressed={captionsOn}
                aria-label={tracks.length ? (captionsOn ? 'Desligar legendas' : 'Ligar legendas') : 'Este vídeo não tem legendas'}
                title={tracks.length ? undefined : 'Este vídeo não tem legendas'}
                className={`${btn} relative`}
              >
                <Captions className="h-5 w-5" />
                {captionsOn && <span className="absolute bottom-1.5 h-0.5 w-4 rounded-full bg-[#0071e3]" />}
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setMenuMax(Math.max(120, (wrapRef.current?.clientHeight ?? 480) - 76));
                    setMenu(menu ? null : 'settings');
                  }}
                  aria-label="Velocidade e resolução"
                  aria-expanded={menu === 'settings'}
                  className={btn}
                >
                  <Settings className={`h-5 w-5 transition-transform ${menu ? 'rotate-45' : ''}`} />
                </button>
                {menu === 'settings' && (
                  <div
                    className="absolute bottom-12 right-0 z-10 w-56 overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-[#16161a]/95 p-2 text-sm text-white shadow-2xl backdrop-blur-xl"
                    style={{ maxHeight: menuMax }}
                    onPointerUp={(e) => e.stopPropagation()}
                  >
                    <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-white/45">Velocidade</p>
                    <div className="grid grid-cols-4 gap-1 px-1">
                      {rates.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => changeRate(r)}
                          className={`rounded-lg py-1.5 text-xs tabular-nums transition ${
                            r === rate ? 'bg-[#0071e3] text-white' : 'text-white/75 hover:bg-white/10'
                          }`}
                        >
                          {r === 1 ? '1x' : `${r}x`}
                        </button>
                      ))}
                    </div>
                    <p className="mt-3 px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/45">Resolução</p>
                    <div className="flex flex-col gap-0.5">
                      {['auto', ...qualities].map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => changeQuality(q)}
                          className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition ${
                            q === qualityPref ? 'bg-white/10 text-white' : 'text-white/75 hover:bg-white/5'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            <Check className={`h-3.5 w-3.5 text-[#0071e3] ${q === qualityPref ? '' : 'invisible'}`} aria-hidden="true" />
                            {q === 'auto' ? 'Automática' : QUALITY_LABEL[q]}
                          </span>
                          {q === 'auto' && qualityPref === 'auto' && (
                            <span className="tabular-nums text-white/55">{QUALITY_LABEL[quality] || '—'}</span>
                          )}
                        </button>
                      ))}
                    </div>
                    <p className="px-2 pt-1.5 text-[11px] leading-snug text-white/40">
                      Tocando em {QUALITY_LABEL[quality] || '—'}. Se a conexão não aguentar, o YouTube pode usar uma resolução menor.
                    </p>
                  </div>
                )}
              </div>
              <button type="button" onClick={toggleFullscreen} aria-label={fullscreen ? 'Sair da tela cheia' : 'Tela cheia'} className={btn}>
                {fullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {overlay}
    </div>
  );
}
