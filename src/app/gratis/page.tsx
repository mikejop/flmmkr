import type { Metadata, Viewport } from 'next';
import { FreeContentPage } from '@/components/gratis/FreeContentPage';
import { SITE_CONFIG } from '@/config/siteConfig';

const PAGE_URL = `${SITE_CONFIG.seo.url}/gratis`;
const TITLE = 'Conteúdos gratuitos | FLMMKR';
const DESCRIPTION =
  'Aulas, tutoriais e carrosséis gratuitos de color grading no DaVinci Resolve e direção de fotografia, por Michael Oliveira.';

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    type: 'website',
    url: PAGE_URL,
    siteName: 'FLMMKR',
    title: TITLE,
    description: DESCRIPTION,
    locale: 'pt_BR',
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: '#0c0d10',
};

export default function GratisPage() {
  return <FreeContentPage />;
}
