'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link, { useLinkStatus } from 'next/link';
import { ChevronDown, ChevronLeft, ChevronRight, Play, X, Images } from 'lucide-react';
import { YouTubeIcon } from '@/components/SocialIcons';
import {
  BANNER_SLIDE_MS,
  FREE_BANNER_SLIDES,
  type BannerSlide,
  FREE_ABOUT,
  FREE_CAROUSELS,
  FREE_FAQ,
  FREE_VIDEO_CHAPTERS,
  YT_THUMB,
  sortedVideos,
  videoGroups,
  type FreeCarousel,
  type FreeChapter,
  type FreeVideo,
} from '@/config/freeContent';
import { YouTubePlayer } from '@/components/gratis/YouTubePlayer';
import { ColorMasterAd, colorMasterAdsOn } from '@/components/gratis/ColorMasterAd';
import { CarouselLightbox } from '@/components/gratis/CarouselLightbox';
import { InAppBrowserNotice } from '@/components/gratis/InAppBrowserNotice';
import { SiteHeader } from '@/components/SiteHeader';
import { LoginModal } from '@/components/LoginModal';
import { tryEnterMemberArea } from '@/lib/accessEntry';

const DATE_FMT = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Sao_Paulo' });

function formatDuration(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return `${h} h ${m ? `${m} min` : ''}`.trim();
  return `${Math.max(1, m)} min`;
}

/** Thumbnail do YouTube: maxresdefault, com hqdefault se o vídeo não tiver a versão grande. */
function YouTubeThumb({ id, className }: { id: string; className?: string }) {
  const [src, setSrc] = useState(YT_THUMB(id));
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setSrc((s) => (s.includes('maxres') ? YT_THUMB(id, 'hqdefault') : s))}
      // O YouTube devolve uma imagem cinza 120x90 (não um erro) quando falta o maxres.
      onLoad={(e) => {
        if (e.currentTarget.naturalWidth === 120 && src.includes('maxres')) setSrc(YT_THUMB(id, 'hqdefault'));
      }}
      className={className}
    />
  );
}

function RowTitle({ children, count }: { children: React.ReactNode; count?: number }) {
  return (
    <h2 className="mb-3 flex items-baseline gap-2 px-4 text-lg font-semibold tracking-tight text-white sm:px-8 sm:text-xl lg:px-12">
      {children}
      {count !== undefined && <span className="text-sm font-normal text-white/35">{count}</span>}
    </h2>
  );
}

function VideoCard({ video, active, onSelect }: { video: FreeVideo; active: boolean; onSelect: () => void }) {
  return (
    <button type="button" onClick={onSelect} className="group w-full self-start text-left outline-none" aria-label={`Assistir: ${video.title}`}>
      <div
        className={`relative aspect-video overflow-hidden rounded-2xl border bg-[#16161a] shadow-lg transition duration-300 group-hover:-translate-y-1 group-hover:shadow-2xl group-focus-visible:ring-2 group-focus-visible:ring-[#0071e3] ${
          active ? 'border-[#0071e3] ring-2 ring-[#0071e3]' : 'border-white/10'
        }`}
      >
        <YouTubeThumb id={video.id} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-70" />
        <span className="absolute bottom-2 right-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-white/90 backdrop-blur">
          {formatDuration(video.durationSeconds)}
        </span>
        <span
          className={`absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#0071e3] text-white shadow-xl transition duration-300 ${
            active ? 'scale-100 opacity-100' : 'scale-75 opacity-0 group-hover:scale-100 group-hover:opacity-100'
          }`}
        >
          <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
        </span>
        {active && (
          <span className="absolute left-2 top-2 rounded-full bg-[#0071e3] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
            Playing
          </span>
        )}
      </div>
      <p className="mt-2.5 line-clamp-2 text-sm font-medium leading-snug text-white/90 group-hover:text-white">{video.title}</p>
      <p className="mt-1 text-xs text-white/40">{DATE_FMT.format(new Date(video.publishedAt))}</p>
    </button>
  );
}

/**
 * Fileira com rolagem para o lado (arraste no celular, setas no desktop). As setas só aparecem quando há para onde rolar.
 * Os cards são <button>, que centralizam o conteúdo na vertical: `self-start` neles evita que a fileira estique um card
 * de título curto e desça a thumbnail dele.
 */
function ScrollRow({ children }: { children: React.ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const update = useCallback(() => {
    const el = scroller.current;
    if (el) setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update]);
  const scrollBy = (dir: 1 | -1) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };
  const arrow =
    'absolute top-0 bottom-8 z-10 hidden w-12 items-center justify-center text-white opacity-0 transition group-hover/row:opacity-100 hover:bg-black/30';
  return (
    <div className="group/row relative">
      <div
        ref={scroller}
        onScroll={update}
        className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 pt-1 [scrollbar-width:none] sm:scroll-px-8 sm:gap-4 sm:px-8 lg:scroll-px-12 lg:px-12 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      <button type="button" onClick={() => scrollBy(-1)} aria-label="Rolar para a esquerda" className={`${arrow} left-0 rounded-r-2xl ${edges.left ? 'lg:flex' : ''}`}>
        <ChevronLeft className="h-7 w-7" />
      </button>
      <button type="button" onClick={() => scrollBy(1)} aria-label="Rolar para a direita" className={`${arrow} right-0 rounded-l-2xl ${edges.right ? 'lg:flex' : ''}`}>
        <ChevronRight className="h-7 w-7" />
      </button>
    </div>
  );
}

function CarouselRow({ carousels, onOpen }: { carousels: FreeCarousel[]; onOpen: (i: number) => void }) {
  return (
    <ScrollRow>
      {carousels.map((c, i) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onOpen(i)}
          aria-label={`Abrir carrossel: ${c.title}`}
          className="group w-[44vw] max-w-[260px] shrink-0 snap-start self-start text-left outline-none sm:w-[220px] lg:w-[240px]"
        >
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/10 bg-[#16161a] shadow-lg transition duration-300 group-hover:-translate-y-1 group-hover:shadow-2xl group-focus-visible:ring-2 group-focus-visible:ring-[#0071e3]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.images[0]} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
            <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur">
              <Images className="h-3 w-3" aria-hidden="true" /> {c.images.length}
            </span>
            {c.example && (
              <span className="absolute left-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-black">
                Exemplo
              </span>
            )}
          </div>
          <p className="mt-2.5 line-clamp-2 text-sm font-medium leading-snug text-white/90 group-hover:text-white">{c.title}</p>
        </button>
      ))}
    </ScrollRow>
  );
}

/** Seta do botão do banner; vira um spinner enquanto a página de destino carrega (mesmo tamanho, sem pular). */
function CtaPendingIcon() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span role="status" aria-label="Carregando" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
  ) : (
    <ChevronRight className="h-4 w-4" aria-hidden="true" />
  );
}

/** Fundo de um slide: a imagem ocupando o banner inteiro ou, sem imagem, o mosaico com as thumbnails dos vídeos. */
function SlideBackground({ slide, videos }: { slide: BannerSlide; videos: FreeVideo[] }) {
  if (!slide.image) {
    return (
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        {/* Mosaico inclinado subindo devagar na direção das colunas (o movimento acompanha a inclinação).
            São duas cópias iguais empilhadas: ao subir 50% a segunda está onde a primeira começou, e o loop não tem emenda. */}
        <div className="absolute -left-[10%] -top-[30%] w-[130%] -rotate-[8deg] opacity-55 lg:-top-[45%]">
          <div className="animate-[mosaicUp_90s_linear_infinite] will-change-transform motion-reduce:animate-none">
            {[0, 1].map((copy) => (
              <div key={copy} className="grid grid-cols-3 gap-3 pb-3 sm:grid-cols-4 lg:grid-cols-5">
                {[...videos, ...videos, ...videos, ...videos].slice(0, 25).map((v, i) => (
                  <div key={i} className="aspect-video overflow-hidden rounded-2xl border border-white/10 bg-[#16161a] shadow-2xl">
                    <YouTubeThumb id={v.id} className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_10%,rgba(0,113,227,0.25),transparent_55%)]" />
      </div>
    );
  }
  return (
    <picture>
      {slide.mobileImage && <source media="(max-width: 640px) and (orientation: portrait)" srcSet={slide.mobileImage} />}
      { }
      {/* Com arte de celular (quadrada), no celular em pé ela fica inteira no topo e o texto vai no espaço escuro abaixo. */}
      <img
        src={slide.image}
        alt=""
        className={`absolute inset-0 h-full w-full object-cover ${
          slide.mobileImage ? 'max-sm:portrait:bottom-auto max-sm:portrait:h-auto max-sm:portrait:aspect-square max-sm:portrait:[mask-image:linear-gradient(to_bottom,black_70%,transparent)]' : ''
        }`}
      />
    </picture>
  );
}

/** Banner do topo: slider com os slides de FREE_BANNER_SLIDES (src/config/freeContent.ts), 5 segundos cada. */
function Banner({ videos, onPlay }: { videos: FreeVideo[]; onPlay: () => void }) {
  const slides = FREE_BANNER_SLIDES;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  // Passa para o próximo a cada 5 s. Trocar de slide pelos pontinhos reinicia a contagem (o efeito depende de `active`).
  useEffect(() => {
    if (slides.length < 2 || paused) return;
    const id = setTimeout(() => setActive((a) => (a + 1) % slides.length), BANNER_SLIDE_MS);
    return () => clearTimeout(id);
  }, [active, paused, slides.length]);

  // Do tamanho da coluna geral (1280px). No computador fica em 16:9, a proporção das artes, para a imagem aparecer inteira.
  return (
    <div
      className="relative mx-auto h-[78svh] min-h-[460px] max-h-[880px] max-w-[1280px] overflow-hidden landscape:max-lg:h-[100svh] landscape:max-lg:min-h-[320px] lg:aspect-video lg:h-auto min-[1280px]:mt-6 min-[1280px]:rounded-3xl"
      aria-roledescription="carrossel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {slides.map((slide, i) => {
        const Title = i === 0 ? 'h1' : 'h2';
        return (
          <div
            key={slide.id}
            aria-roledescription="slide"
            aria-label={`${i + 1} de ${slides.length}`}
            aria-hidden={i !== active}
            inert={i !== active}
            className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${i === active ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
          >
            <SlideBackground slide={slide} videos={videos} />
            {/* Mesmo degradê (de baixo e da esquerda) nos dois tipos de slide; na arte ele fica só nas bordas, para ela ficar legível. */}
            <div
              className={`absolute inset-0 bg-gradient-to-t ${
                slide.image ? 'from-[#0c0d10]/90 via-transparent to-transparent' : 'from-[#0c0d10] via-[#0c0d10]/70 to-[#0c0d10]/10'
              }`}
            />
            <div
              className={`absolute inset-0 bg-gradient-to-r ${
                slide.image ? 'from-[#0c0d10]/45 via-transparent to-transparent' : 'from-[#0c0d10]/90 via-[#0c0d10]/30 to-transparent'
              }`}
            />

            <div className="absolute inset-x-0 bottom-0 pb-14 sm:pb-16">
              <div className="mx-auto max-w-[1280px] px-4 sm:px-8 lg:px-12">
                {/* Na arte (slide com imagem) o título é menor, para ficar abaixo do texto que já vem desenhado nela. */}
                <Title
                  className={`max-w-xl landscape:max-lg:max-w-[52%] font-semibold tracking-tight text-white ${
                    slide.image ? 'text-xl sm:text-2xl lg:text-[1.75rem]' : 'text-3xl sm:text-4xl lg:text-5xl'
                  }`}
                >
                  {slide.title}
                </Title>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-white/65 sm:text-base landscape:max-lg:max-w-[52%]">{slide.subtitle}</p>
                {slide.cta ? (
                  // <Link> pré-carrega a página assim que o banner aparece: o clique abre na hora. Se ainda não carregou, o botão mostra que está carregando.
                  <Link
                    href={slide.cta.href}
                    prefetch
                    className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#0071e3]/25 transition hover:bg-[#0077ed] active:scale-[0.98]"
                  >
                    {slide.cta.label} <CtaPendingIcon />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={onPlay}
                    className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#0071e3]/25 transition hover:bg-[#0077ed] active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" /> Assistir o mais recente
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* Pontinhos: mostram o slide atual e o tempo dele (a barra enche em 5 s) */}
      {slides.length > 1 && (
        <div className="absolute inset-x-0 bottom-5 sm:bottom-6">
          <div className="mx-auto flex max-w-[1280px] gap-2 px-4 sm:px-8 lg:px-12">
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Ir para o slide ${i + 1}: ${slide.title}`}
                aria-current={i === active}
                className="relative h-1.5 w-8 overflow-hidden rounded-full bg-white/25 transition hover:bg-white/40"
              >
                {i === active && (
                  <span
                    key={`${active}-${paused}`}
                    className="absolute inset-y-0 left-0 rounded-full bg-white"
                    style={{
                      animation: paused ? undefined : `bannerProgress ${BANNER_SLIDE_MS}ms linear forwards`,
                      width: paused ? '100%' : undefined,
                    }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function FreeContentPage({
  channelVideos,
  channelChapters,
  channelSections,
}: {
  /** Vídeos públicos do canal, lidos da API do YouTube no servidor. Sem eles, vale a lista fixa FREE_VIDEOS. */
  channelVideos?: FreeVideo[];
  channelChapters?: Record<string, FreeChapter[]>;
  /** Vídeos de cada seção, vindos das playlists do canal. */
  channelSections?: Record<string, string[]>;
}) {
  const videos = useMemo(() => sortedVideos(channelVideos?.length ? channelVideos : undefined), [channelVideos]);
  // Capítulos escritos à mão em FREE_VIDEO_CHAPTERS valem mais que os lidos da descrição.
  const chapters = useMemo(() => ({ ...channelChapters, ...FREE_VIDEO_CHAPTERS }), [channelChapters]);
  const groups = useMemo(() => videoGroups(videos, channelSections), [videos, channelSections]);
  const [playing, setPlaying] = useState<FreeVideo | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const heroRef = useRef<HTMLElement>(null);

  // Black November: anúncio do Color Master antes de cada vídeo (com contador de 5 s) e quando ele acaba.
  const [ad, setAd] = useState<null | { kind: 'pre'; video: FreeVideo } | { kind: 'post' }>(null);
  const [adsOn, setAdsOn] = useState(false);

  const start = useCallback((v: FreeVideo) => {
    setPlaying(v);
    // Rola até o player (depois que ele substitui o banner).
    requestAnimationFrame(() => heroRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);

  const play = useCallback(
    (v: FreeVideo) => {
      const on = colorMasterAdsOn();
      setAdsOn(on);
      setAd(on ? { kind: 'pre', video: v } : null);
      start(v);
    },
    [start]
  );

  // Esc fecha o player (quando não está em tela cheia nem com o lightbox aberto).
  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lightbox === null && !ad && !document.fullscreenElement) {
        const t = e.target as HTMLElement | null;
        if (!t?.closest('[aria-label^="Player"]')) setPlaying(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playing, lightbox, ad]);

  const renderVideoRow = (row: FreeVideo[], title?: string, id?: string, count?: number) => (
    <section key={id ?? title} id={id} className="mt-10 scroll-mt-16 first:mt-0 sm:mt-12">
      {title && <RowTitle count={count}>{title}</RowTitle>}
      {/* Uma linha só, com rolagem para o lado. Cards 20% maiores que 2/3/5 por tela (celular/tablet/desktop). */}
      <ScrollRow>
        {row.map((v) => (
          <div
            key={v.id}
            className="w-[calc((100vw-2.75rem)*1.2/2.15)] shrink-0 snap-start sm:w-[calc((100vw-5rem)*1.2/3.2)] lg:w-[calc((min(100vw,1280px)-10rem)*1.2/5)]"
          >
            <VideoCard video={v} active={playing?.id === v.id} onSelect={() => play(v)} />
          </div>
        ))}
      </ScrollRow>
    </section>
  );

  return (
    <div className="free-content-page min-h-screen bg-[#0c0d10] pb-20 text-white">
      {/* Mesmo menu do topo da landing; os links levam às seções dela. */}
      <SiteHeader
        hrefBase="/"
        onAccess={async () => {
          if (!(await tryEnterMemberArea())) setLoginOpen(true);
        }}
      />
      <LoginModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} />

      <main>
        <section ref={heroRef} className="scroll-mt-13">
          {playing ? (
            <div className="bg-black px-0 pb-6 pt-4 sm:px-8 sm:pt-6 lg:px-12">
              <div className="mx-auto w-full max-w-[min(100%,1280px,calc((100svh-14rem)*16/9))] landscape:max-lg:max-w-[min(100%,calc((100svh-1rem)*16/9))]">
                {/* Anúncio antes do vídeo: ocupa o lugar do player; o player só monta (e começa) quando ele acaba. */}
                {ad?.kind === 'pre' ? (
                  <div className="relative aspect-video w-full overflow-hidden bg-black sm:rounded-3xl">
                    <ColorMasterAd key={ad.video.id} countdown onDone={() => setAd(null)} />
                  </div>
                ) : (
                  <YouTubePlayer
                    videoId={playing.id}
                    title={playing.title}
                    chapters={chapters[playing.id]}
                    promo={adsOn}
                    onEnded={adsOn ? () => setAd({ kind: 'post' }) : undefined}
                    overlay={ad?.kind === 'post' ? <ColorMasterAd countdown={false} onDone={() => setAd(null)} /> : null}
                  />
                )}
                <div className="mt-4 flex items-start gap-3 px-4 sm:px-0">
                  <div className="min-w-0 flex-1">
                    <h1 className="text-lg font-semibold leading-snug sm:text-2xl">{playing.title}</h1>
                    <p className="mt-1 text-xs text-white/45 sm:text-sm">
                      {DATE_FMT.format(new Date(playing.publishedAt))} · {formatDuration(playing.durationSeconds)}
                    </p>
                  </div>
                  <a
                    href={`https://youtu.be/${playing.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-white/80 transition hover:bg-white/10 sm:flex"
                  >
                    <YouTubeIcon className="h-4 w-4" /> Ver no YouTube
                  </a>
                  <button
                    type="button"
                    onClick={() => setPlaying(null)}
                    aria-label="Fechar o player"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/80 transition hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <Banner videos={videos} onPlay={() => play(videos[0])} />
          )}
        </section>

        {/* Conteúdo numa coluna de no máximo 1280px, centralizada em telas maiores. */}
        <div className="relative z-10 mx-auto max-w-[1280px] pt-6 sm:pt-8">
          {/* Novos no canal · Carrosséis (sempre em 2º) · seções por assunto · Mais vídeos · Do arquivo (recolhido) */}
          {groups.latest.length > 0 && renderVideoRow(groups.latest, 'Novos no canal')}

          {FREE_CAROUSELS.length > 0 && (
            <section className="mt-10 sm:mt-12">
              <RowTitle count={FREE_CAROUSELS.length}>Carrosséis</RowTitle>
              <CarouselRow carousels={FREE_CAROUSELS} onOpen={setLightbox} />
            </section>
          )}

          {groups.sections.map((sec) => renderVideoRow(sec.videos, sec.title, sec.id, sec.videos.length))}

          {groups.more.length > 0 && renderVideoRow(groups.more, 'Mais vídeos')}

          {/* "Do arquivo" começa fechado: os vídeos mais antigos só aparecem quando a pessoa abre. */}
          {groups.archive.length > 0 && (
            <section className="mt-10 sm:mt-12">
              <h2 className="px-4 sm:px-8 lg:px-12">
                <button
                  type="button"
                  onClick={() => setArchiveOpen((o) => !o)}
                  aria-expanded={archiveOpen}
                  aria-controls="do-arquivo"
                  className="group inline-flex items-center gap-1.5 text-sm font-medium text-white/50 transition hover:text-white"
                >
                  Do arquivo
                  <span className="text-white/30">{groups.archive.length}</span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${archiveOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                </button>
              </h2>
              {archiveOpen && (
                <div id="do-arquivo" className="mt-4">
                  {renderVideoRow(groups.archive, undefined, 'do-arquivo-videos')}
                </div>
              )}
            </section>
          )}

          {/* Sobre e perguntas frequentes: texto que buscadores e IAs leem para entender e citar a página (SEO, AEO e GEO).
              As respostas ficam no HTML mesmo fechadas (<details>). */}
          <section aria-labelledby="sobre-conteudos" className="mt-16 border-t border-white/10 px-4 pt-10 sm:mt-20 sm:px-8 lg:px-12">
            <h2 id="sobre-conteudos" className="text-lg font-semibold tracking-tight text-white sm:text-xl">
              Sobre os conteúdos gratuitos
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/60 sm:text-base">{FREE_ABOUT}</p>
            <h2 className="mt-10 text-lg font-semibold tracking-tight text-white sm:text-xl">Perguntas frequentes</h2>
            <div className="mt-3 max-w-3xl divide-y divide-white/10 border-y border-white/10">
              {FREE_FAQ.map((item) => (
                <details key={item.question} className="group py-1">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-sm font-medium text-white/85 transition hover:text-white sm:text-base [&::-webkit-details-marker]:hidden">
                    <h3>{item.question}</h3>
                    <ChevronDown className="h-4 w-4 shrink-0 text-white/40 transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <p className="pb-4 pr-8 text-sm leading-relaxed text-white/60">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </main>

      {lightbox !== null && <CarouselLightbox carousels={FREE_CAROUSELS} startIndex={lightbox} onClose={() => setLightbox(null)} />}
      <InAppBrowserNotice />
    </div>
  );
}
