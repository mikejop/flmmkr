import Script from 'next/script';

/** Página de conteúdos gratuitos: além do Analytics do site, registra a propriedade própria do Conteúdo Grátis. */
export default function ConteudosLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Script src="/conteudos-analytics.js" strategy="afterInteractive" />
    </>
  );
}
