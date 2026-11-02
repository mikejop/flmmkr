'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import { BN_PERCENT_OFF, BN_PRICE, BN_RED, BN_REGULAR_PRICE, BN_YELLOW } from '@/components/BlackNovember';
import styles from '@/components/BlackNovember.module.css';
import { isBlackNovember } from '@/utils/priceSchedule';

export const COLOR_MASTER_HREF = '/colormasterproduto';
/** Quanto tempo o anúncio fica no player antes de o vídeo começar. */
const AD_SECONDS = 5;

/** Anúncios do Color Master só durante a Black November (hora do navegador: aqui é só publicidade, o preço é decidido na landing). */
export const colorMasterAdsOn = () => isBlackNovember(new Date());

/** Linhas e repetições de "BLACK NOVEMBER" para o fundo cobrir o player inteiro (mesma conta do modal da landing). */
function gridFor(w: number, h: number) {
  const fontSize = Math.min(120, Math.max(28, w * 0.11));
  const rows = Math.ceil((2.2 * h) / (fontSize * 0.92)) + 2;
  const repeats = Math.max(3, Math.ceil((2.2 * w) / (fontSize * 13)) + 1);
  return { fontSize, rows: rows % 2 === 0 ? rows : rows + 1, repeats };
}

/**
 * Anúncio da Black November do Color Master Produtos dentro do player, antes e no fim dos vídeos:
 * o mesmo fundo animado e o mesmo cartão do modal da landing, no tamanho do player.
 * `countdown`: contador de 5 s no canto inferior direito e, no fim dele, chama onDone (o vídeo começa).
 * Sem contador (fim do vídeo), fica até a pessoa fechar.
 */
export function ColorMasterAd({ countdown, onDone }: { countdown: boolean; onDone: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [grid, setGrid] = useState(() => gridFor(1024, 576));
  const [left, setLeft] = useState(AD_SECONDS);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setGrid(gridFor(el.clientWidth, el.clientHeight)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!countdown) return;
    if (left <= 0) {
      onDoneRef.current();
      return;
    }
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [countdown, left]);

  const rows = Array.from({ length: grid.rows }, (_, i) => i);
  const line = Array.from({ length: grid.repeats }, () => 'BLACK NOVEMBER').join(' ');

  return (
    <div
      ref={boxRef}
      className="@container absolute inset-0 z-30 overflow-hidden bg-black"
      style={{ ['--bn-yellow' as string]: BN_YELLOW }}
    >
      <div className={styles.tilt} aria-hidden="true">
        {/* key: com o tamanho novo a trilha é recriada; sem isso o navegador não redesenha o texto na camada animada. */}
        <div key={grid.fontSize} className={styles.track}>
          {[...rows, ...rows].map((i, idx) => (
            <div key={idx} className={styles.row} style={{ fontSize: grid.fontSize }}>
              {line}
            </div>
          ))}
        </div>
      </div>

      <div className="absolute inset-0 flex items-center justify-center p-3">
        <div
          role="dialog"
          aria-label="Black November: Color Master Produtos"
          className="relative w-[min(100%,420px)] rounded-[18px] bg-black px-4 py-3 text-center text-white shadow-[0_20px_60px_rgba(0,0,0,0.7)] ring-1 ring-white/15 @md:px-7 @md:py-6"
        >
          <p className="text-[9px] uppercase tracking-[0.3em] text-white/80 @md:text-xs">Color Master® | Produtos</p>
          <div className="relative mb-2 mt-1.5 @md:mb-4 @md:mt-3">
            <h2 className={`${styles.modalTitle} text-[30px] @md:text-[60px]`}>
              Black
              <br />
              <span className="text-[22px] @md:text-[43px]">November</span>
            </h2>
            <div
              className={`${styles.strip} absolute left-[-6%] right-[-6%] top-[44%] py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-white @md:py-1 @md:text-[12px]`}
              style={{ background: BN_RED }}
            >
              De R$ {BN_REGULAR_PRICE} por R$ {BN_PRICE} • {BN_PERCENT_OFF}% OFF
            </div>
          </div>
          <div
            className="mb-1.5 inline-block border px-3 py-0.5 text-[9px] uppercase tracking-[0.14em] @md:mb-3 @md:px-4 @md:py-1 @md:text-sm"
            style={{ borderColor: BN_RED }}
          >
            Tempo limitado
          </div>
          <p className="hidden text-[14px] leading-snug text-white/85 @md:block">
            O Color Master Produtos sai de <span className="text-white/50 line-through">R$ {BN_REGULAR_PRICE}</span> por{' '}
            <strong className="text-white">R$ {BN_PRICE}</strong>.
          </p>
          <Link
            href={COLOR_MASTER_HREF}
            prefetch
            className="mt-1 block w-full rounded-full py-2 text-[13px] font-bold text-black transition-transform active:scale-[0.98] @md:mt-4 @md:py-3 @md:text-[15px]"
            style={{ background: BN_YELLOW }}
          >
            Garantir por R$ {BN_PRICE}
          </Link>
        </div>
      </div>

      {countdown ? (
        <div
          className="absolute bottom-2 right-2 flex items-center gap-2 rounded-full bg-black/80 py-1 pl-3 pr-1 text-[11px] text-white ring-1 ring-white/15 backdrop-blur @md:bottom-4 @md:right-4 @md:gap-3 @md:py-1.5 @md:pl-4 @md:pr-1.5 @md:text-sm"
          aria-live="polite"
        >
          O vídeo começa em
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0071e3] font-semibold tabular-nums @md:h-8 @md:w-8">{left}</span>
        </div>
      ) : (
        <button
          type="button"
          onClick={onDone}
          aria-label="Fechar"
          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white/85 ring-1 ring-white/15 hover:bg-black/90 @md:right-4 @md:top-4 @md:h-9 @md:w-9"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
