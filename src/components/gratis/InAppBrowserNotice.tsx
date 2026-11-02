'use client';

import React, { useEffect, useState } from 'react';
import { Compass, Copy, Check, ExternalLink, X } from 'lucide-react';

type InApp = { app: 'Instagram' | 'TikTok'; os: 'ios' | 'android' | 'other' };

const DISMISS_KEY = 'flmmkr_gratis_inapp_dismissed';

/** Navegador interno do Instagram ou do TikTok, pelo user agent. */
export function detectInAppBrowser(ua: string): InApp | null {
  let app: InApp['app'] | null = null;
  if (/Instagram/i.test(ua)) app = 'Instagram';
  else if (/musical_ly|BytedanceWebview|TikTok/i.test(ua)) app = 'TikTok';
  if (!app) return null;
  const os = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? 'ios' : 'other';
  return { app, os };
}

type Option = { label: string; href: string };

function browserOptions(os: InApp['os'], url: string): Option[] {
  const u = new URL(url);
  const rest = `${u.host}${u.pathname}${u.search}${u.hash}`;
  if (os === 'android') {
    const intent = (pkg?: string) =>
      `intent://${rest}#Intent;scheme=https;${pkg ? `package=${pkg};` : ''}S.browser_fallback_url=${encodeURIComponent(url)};end`;
    return [
      { label: 'Abrir no Chrome', href: intent('com.android.chrome') },
      { label: 'Abrir no Samsung Internet', href: intent('com.sec.android.app.sbrowser') },
      { label: 'Abrir no Firefox', href: intent('org.mozilla.firefox') },
      // Sem pacote: o Android pergunta qual navegador usar.
      { label: 'Escolher outro navegador', href: intent() },
    ];
  }
  if (os === 'ios') {
    return [
      { label: 'Abrir no Safari', href: `x-safari-https://${rest}` },
      // googlechromes:// abre endereços https no Chrome (googlechrome:// é a variante para http).
      { label: 'Abrir no Chrome', href: `googlechromes://${rest}` },
    ];
  }
  return [];
}

/** Aviso para quem abriu a página dentro do Instagram ou do TikTok: oferece abrir num navegador de verdade. */
export function InAppBrowserNotice() {
  const [inApp, setInApp] = useState<InApp | null>(null);
  const [step, setStep] = useState<'ask' | 'options' | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const found = detectInAppBrowser(navigator.userAgent);
    if (!found) return;
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === '1') return;
    } catch {
      /* sem storage: mostra o aviso */
    }
    // Leitura do user agent só existe no navegador: o aviso aparece depois da hidratação.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInApp(found);
    setStep('ask');
  }, []);

  if (!inApp || !step) return null;

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* ignora */
    }
    setStep(null);
  };

  const copy = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Navegadores internos às vezes bloqueiam a área de transferência: cai no método antigo.
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const options = browserOptions(inApp.os, window.location.href);

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="inapp-title"
        className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#16161a] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-white shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0071e3]/15 text-[#0071e3]">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="inapp-title" className="text-base font-semibold">
              {step === 'ask' ? `Você está no navegador do ${inApp.app}` : 'Abrir em outro navegador'}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-white/60">
              {step === 'ask'
                ? 'Aqui alguns recursos podem não funcionar bem, como tela cheia e reprodução dos vídeos. Quer abrir em outro navegador para ter a experiência completa?'
                : 'Escolha o navegador. Se nada acontecer, copie o link e cole no navegador.'}
            </p>
          </div>
          <button type="button" onClick={dismiss} aria-label="Fechar" className="-mr-1 -mt-1 flex h-8 w-8 items-center justify-center rounded-full text-white/50 hover:bg-white/10 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 'ask' ? (
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button type="button" onClick={dismiss} className="rounded-full border border-white/10 bg-white/5 py-3 text-sm font-medium text-white/80 transition hover:bg-white/10">
              Não, continuar
            </button>
            <button type="button" onClick={() => setStep('options')} className="rounded-full bg-[#0071e3] py-3 text-sm font-semibold transition hover:bg-[#0077ed]">
              Sim, abrir
            </button>
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-2">
            {options.map((o) => (
              <a
                key={o.label}
                href={o.href}
                className="flex items-center justify-between rounded-2xl bg-[#0071e3] px-4 py-3 text-sm font-semibold transition hover:bg-[#0077ed]"
              >
                {o.label}
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            ))}
            <button
              type="button"
              onClick={copy}
              className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium transition hover:bg-white/10"
            >
              {copied ? 'Link copiado' : 'Copiar link'}
              {copied ? <Check className="h-4 w-4 text-[#30d158]" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            </button>
            {inApp.os === 'ios' && (
              <p className="px-1 pt-1 text-xs leading-relaxed text-white/45">
                Outra forma: toque em ··· no canto da tela e escolha &quot;Abrir no navegador&quot;.
              </p>
            )}
            <button type="button" onClick={dismiss} className="mt-1 py-2 text-sm text-white/50 hover:text-white">
              Continuar aqui
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
