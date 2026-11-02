'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronUp, ChevronDown, X } from 'lucide-react';
import type { FreeCarousel } from '@/config/freeContent';

const SWIPE_PX = 60;

/**
 * Lightbox em tela cheia: esquerda/direita passa os slides, cima/baixo troca de carrossel.
 * Funciona com arraste (mouse), deslize (toque), setas do teclado e Esc.
 */
export function CarouselLightbox({
  carousels,
  startIndex,
  onClose,
}: {
  carousels: FreeCarousel[];
  startIndex: number;
  onClose: () => void;
}) {
  const [ci, setCi] = useState(startIndex);
  const [si, setSi] = useState(0);
  const [drag, setDrag] = useState<{ dx: number; dy: number; axis: 'x' | 'y' | null } | null>(null);
  // Direção da última troca de carrossel, para a entrada vir de baixo ou de cima.
  const [enterFrom, setEnterFrom] = useState<1 | -1 | 0>(0);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const carousel = carousels[ci];
  const slides = carousel.images;

  const goSlide = useCallback((d: number) => setSi((s) => Math.max(0, Math.min(slides.length - 1, s + d))), [slides.length]);
  const goCarousel = useCallback(
    (d: 1 | -1) => {
      const next = ci + d;
      if (next < 0 || next >= carousels.length) return;
      setEnterFrom(d);
      setCi(next);
      setSi(0);
    },
    [ci, carousels.length]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') goSlide(1);
      else if (e.key === 'ArrowLeft') goSlide(-1);
      else if (e.key === 'ArrowDown') goCarousel(1);
      else if (e.key === 'ArrowUp') goCarousel(-1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goSlide, goCarousel, onClose]);

  // Trava a rolagem da página e devolve o foco ao fechar.
  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      prevFocus?.focus?.();
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ dx: 0, dy: 0, axis: null });
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!start.current || start.current.id !== e.pointerId) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    setDrag((d) => {
      let axis = d?.axis ?? null;
      if (!axis && Math.hypot(dx, dy) > 8) axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      return { dx, dy, axis };
    });
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (!start.current || start.current.id !== e.pointerId) return;
    const d = drag;
    start.current = null;
    setDrag(null);
    if (!d?.axis) return;
    if (d.axis === 'x' && Math.abs(d.dx) > SWIPE_PX) goSlide(d.dx < 0 ? 1 : -1);
    if (d.axis === 'y' && Math.abs(d.dy) > SWIPE_PX) goCarousel(d.dy < 0 ? 1 : -1);
  };

  const dx = drag?.axis === 'x' ? drag.dx : 0;
  const dy = drag?.axis === 'y' ? drag.dy : 0;
  // Resistência nas pontas (primeiro/último slide, primeiro/último carrossel).
  const edgeX = (si === 0 && dx > 0) || (si === slides.length - 1 && dx < 0) ? 0.3 : 1;
  const edgeY = (ci === 0 && dy > 0) || (ci === carousels.length - 1 && dy < 0) ? 0.3 : 1;
  const dragging = Boolean(drag?.axis);
  const arrow =
    'hidden h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/10 text-white backdrop-blur transition hover:bg-white/20 disabled:pointer-events-none disabled:opacity-0 sm:flex';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Carrossel: ${carousel.title}`}
      className="fixed inset-0 z-[90] flex flex-col bg-black/95 text-white backdrop-blur-xl"
    >
      {/* Topo */}
      <div className="relative z-10 flex items-center gap-3 px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold sm:text-base">{carousel.title}</p>
          <p className="text-xs tabular-nums text-white/50">
            {si + 1} / {slides.length} · carrossel {ci + 1} de {carousels.length}
          </p>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Palco */}
      <div
        className="relative flex-1 cursor-grab touch-none overflow-hidden active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          start.current = null;
          setDrag(null);
        }}
      >
        <div
          key={carousel.id}
          className="absolute inset-0"
          style={{
            transform: `translateY(${dy * edgeY}px)`,
            opacity: dragging && drag?.axis === 'y' ? 1 - Math.min(Math.abs(dy) / 600, 0.5) : 1,
            transition: dragging ? 'none' : 'transform 300ms cubic-bezier(.2,.8,.2,1), opacity 300ms',
            animation: enterFrom ? `${enterFrom > 0 ? 'lbEnterUp' : 'lbEnterDown'} 380ms cubic-bezier(.2,.8,.2,1)` : undefined,
          }}
        >
          <div
            className="flex h-full"
            style={{
              transform: `translateX(calc(${-si * 100}% + ${dx * edgeX}px))`,
              transition: dragging ? 'none' : 'transform 320ms cubic-bezier(.2,.8,.2,1)',
            }}
          >
            {slides.map((src, i) => (
              <div key={src + i} className="flex h-full w-full shrink-0 items-center justify-center px-3 sm:px-20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`${carousel.title}, imagem ${i + 1} de ${slides.length}`}
                  draggable={false}
                  loading={Math.abs(i - si) <= 1 ? 'eager' : 'lazy'}
                  className="max-h-full max-w-full rounded-2xl object-contain shadow-2xl"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Setas (desktop/tablet) */}
        <div className="pointer-events-none absolute inset-y-0 left-0 right-0 flex items-center justify-between px-4">
          <button type="button" onClick={() => goSlide(-1)} onPointerDown={(e) => e.stopPropagation()} disabled={si === 0} aria-label="Imagem anterior" className={`${arrow} pointer-events-auto`}>
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => goSlide(1)} onPointerDown={(e) => e.stopPropagation()} disabled={si === slides.length - 1} aria-label="Próxima imagem" className={`${arrow} pointer-events-auto`}>
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Rodapé */}
      <div className="relative z-10 flex items-center justify-center gap-4 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
        <button type="button" onClick={() => goCarousel(-1)} disabled={ci === 0} aria-label="Carrossel anterior" className={arrow}>
          <ChevronUp className="h-5 w-5" />
        </button>
        <div className="flex flex-col items-center gap-2">
          <div className="flex gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setSi(i)}
                aria-label={`Ir para a imagem ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${i === si ? 'w-5 bg-white' : 'w-1.5 bg-white/35 hover:bg-white/60'}`}
              />
            ))}
          </div>
          {carousels.length > 1 && (
            <p className="text-[11px] text-white/40">
              <span className="sm:hidden">Deslize para cima ou para baixo para trocar de carrossel</span>
              <span className="hidden sm:inline">Arraste ou use ↑ ↓ para trocar de carrossel · ← → para as imagens</span>
            </p>
          )}
        </div>
        <button type="button" onClick={() => goCarousel(1)} disabled={ci === carousels.length - 1} aria-label="Próximo carrossel" className={arrow}>
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
