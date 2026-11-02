'use client';

import React, { useState, useEffect } from 'react';
import { detectSocialBrowser, SocialPlatform } from '@/utils/detectBrowser';
import { SocialLanding } from '@/components/SocialLanding';
import { OfficialLanding } from '@/components/OfficialLanding';
import { trackEvent } from '@/utils/analytics';

interface MainClientSwitcherProps {
  initialPlatform?: SocialPlatform;
  initialIsInApp?: boolean;
}

export const MainClientSwitcher: React.FC<MainClientSwitcherProps> = ({
  initialPlatform = 'other',
  initialIsInApp = false
}) => {
  // A URL é lida só no navegador (não com useSearchParams): assim o servidor já entrega a landing oficial com todo o texto,
  // que é o que o Google lê. Quem vem do Instagram/TikTok troca para a versão social logo ao abrir, como antes.
  const [platform, setPlatform] = useState<SocialPlatform>(initialPlatform);
  const [isInApp, setIsInApp] = useState<boolean>(initialIsInApp);
  const [overrideView, setOverrideView] = useState<'social' | 'official' | null>(null);
  const [isLoginRequested, setIsLoginRequested] = useState(false);

  useEffect(() => {
    // Executa detecção no client-side para garantir suporte caso o header do server não esteja completo
    const detected = detectSocialBrowser();
    // User agent e URL só existem no navegador: a escolha da versão acontece depois da hidratação.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlatform(detected.platform);
    setIsInApp(detected.isInAppBrowser);

    trackEvent('detected_platform', {
      platform: detected.platform,
      is_in_app: detected.isInAppBrowser
    });

    // ?view=social|official escolhe a versão; ?login=true abre a oficial com o login
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view');
    if (viewParam === 'social' || viewParam === 'official') setOverrideView(viewParam);
    setIsLoginRequested(params.get('login') === 'true');
  }, []);

  // Se o usuário solicitou login pela URL (?login=true), direciona para a visualização oficial com modal
  if (isLoginRequested) {
    return (
      <OfficialLanding
        platform={platform}
        onSwitchToSocial={() => setOverrideView('social')}
      />
    );
  }

  // Se o usuário passou um parâmetro explícito na URL, obedece essa escolha
  if (overrideView === 'social') {
    return (
      <SocialLanding
        platform={platform}
        onSwitchToOfficial={() => setOverrideView('official')}
      />
    );
  }

  if (overrideView === 'official') {
    return (
      <OfficialLanding
        platform={platform}
        onSwitchToSocial={() => setOverrideView('social')}
      />
    );
  }

  // Se for Instagram ou TikTok e estiver dentro de in-app browser (ou detectado como tal)
  if (isInApp || platform === 'instagram' || platform === 'tiktok') {
    return (
      <SocialLanding
        platform={platform}
        onSwitchToOfficial={() => setOverrideView('official')}
      />
    );
  }

  // Padrão: Navegador normal ou origem geral -> Página Oficial
  return (
    <OfficialLanding
      platform={platform}
      onSwitchToSocial={() => setOverrideView('social')}
    />
  );
};
