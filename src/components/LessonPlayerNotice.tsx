'use client';

import React from 'react';
import { ServerOff } from 'lucide-react';
import { supportWhatsAppUrl } from '@/config/support';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';

export default function LessonPlayerNotice({ title }: { title?: string }) {
  return (
    <div className="relative flex min-h-[360px] w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#121318] p-6 shadow-2xl sm:aspect-[1.54] sm:min-h-0 sm:rounded-3xl sm:p-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(0,113,227,0.16),transparent_55%)]"
      />
      <div className="relative mx-auto flex max-w-xl flex-col items-center gap-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-[#0071e3]">
          <ServerOff className="h-7 w-7" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          {title && (
            <p className="text-[11px] font-semibold uppercase tracking-widest text-white/40">{title}</p>
          )}
          <h3 className="font-sans text-lg font-black leading-tight tracking-tight text-white sm:text-2xl">
            Estamos trabalhando para estabilizar os servidores
          </h3>
          <p className="mx-auto max-w-md font-sans text-xs leading-relaxed text-white/65 sm:text-sm">
            Muito em breve todas as aulas estarão no ar. Em caso de dúvida, é só entrar em contato pelo WhatsApp.
          </p>
        </div>
        <a
          href={supportWhatsAppUrl('Olá! Tenho uma dúvida sobre as aulas da área de membros.')}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          <WhatsAppIcon className="h-4 w-4" />
          <span>Falar no WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
