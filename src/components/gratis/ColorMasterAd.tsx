'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Play } from 'lucide-react';
import { BN_MINUTES, BlackNovemberModal } from '@/components/BlackNovember';
import { isBlackNovember } from '@/utils/priceSchedule';

export const COLOR_MASTER_HREF = '/colormasterproduto';
/** Quanto tempo o anúncio fica na tela antes de o vídeo começar (o modal também fecha sozinho em 5 s). */
const AD_SECONDS = 5;

/** Anúncios do Color Master só durante a Black November (hora do navegador: aqui é só publicidade, o preço é decidido na landing). */
export const colorMasterAdsOn = () => isBlackNovember(new Date());

/** Contador do canto: "O vídeo começa em 5". Se a pessoa mexer no modal, ele não fecha sozinho e o contador vira botão. */
function StartCountdown({ close }: { close: () => void }) {
  const [left, setLeft] = useState(AD_SECONDS);
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  return left > 0 ? (
    <div className="flex items-center gap-3 rounded-full bg-black/80 py-2 pl-4 pr-2 text-sm text-white ring-1 ring-white/15 backdrop-blur" aria-live="polite">
      O vídeo começa em
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0071e3] font-semibold tabular-nums">{left}</span>
    </div>
  ) : (
    <button
      type="button"
      onClick={close}
      className="flex items-center gap-2 rounded-full bg-[#0071e3] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#0071e3]/25 transition hover:bg-[#0077ed]"
    >
      <Play className="h-4 w-4 fill-current" aria-hidden="true" /> Assistir o vídeo
    </button>
  );
}

/**
 * Anúncio da Black November do Color Master Produtos antes e no fim dos vídeos: o mesmo modal da landing.
 * `countdown` mostra o contador de 5 s no canto (antes do vídeo). Ao fechar, chama onDone; "Garantir" leva à landing.
 */
export function ColorMasterAd({ countdown, onDone }: { countdown: boolean; onDone: () => void }) {
  const router = useRouter();
  const leavingRef = useRef(false);

  useEffect(() => {
    router.prefetch(COLOR_MASTER_HREF);
  }, [router]);

  return (
    <BlackNovemberModal
      stage={{ kind: 'live', remainingSeconds: BN_MINUTES * 60 }}
      active
      onClose={() => {
        if (!leavingRef.current) onDone();
      }}
      onBuy={() => {
        leavingRef.current = true;
        router.push(COLOR_MASTER_HREF);
      }}
      corner={countdown ? StartCountdown : undefined}
    />
  );
}
