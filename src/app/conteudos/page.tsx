import type { Metadata, Viewport } from 'next';
import { FreeContentPage } from '@/components/gratis/FreeContentPage';
import { SITE_CONFIG } from '@/config/siteConfig';
import { FREE_CAROUSELS, FREE_VIDEOS, FREE_VIDEO_CHAPTERS, YT_THUMB, sortedVideos } from '@/config/freeContent';
import { getChannelVideos } from '@/lib/youtubeChannel';

const PAGE_URL = `${SITE_CONFIG.seo.url}/conteudos`;
const TITLE = 'Color grading e direção de fotografia: aulas gratuitas | FLMMKR';
const DESCRIPTION =
  'Aulas, tutoriais e carrosséis gratuitos de color grading no DaVinci Resolve e direção de fotografia. Para editores de vídeo, videomakers, cinegrafistas e estudantes de audiovisual.';

// A imagem de Open Graph é o banner da página: opengraph-image.jpg e twitter-image.jpg nesta pasta (texto alternativo nos .alt.txt).
export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: [
    'color grading',
    'correção de cor',
    'DaVinci Resolve',
    'direção de fotografia',
    'curso gratuito de color grading',
    'tutorial DaVinci Resolve',
    'tom de pele',
    'shot matching',
    'gerenciamento de cores',
    'Rec709',
    'edição de vídeo',
    'videomaker',
    'cinegrafista',
    'audiovisual',
  ],
  authors: [{ name: SITE_CONFIG.author.name, url: SITE_CONFIG.seo.url }],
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
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-video-preview': -1 } },
};

export const viewport: Viewport = {
  themeColor: '#0c0d10',
};

// Busca de novo os vídeos do canal no máximo a cada 15 minutos: vídeo público novo aparece sozinho.
export const revalidate = 900;

/** Duração em ISO 8601 (PT5M4S), como pede o schema.org. */
const isoDuration = (s: number) => `PT${Math.floor(s / 3600) ? `${Math.floor(s / 3600)}H` : ''}${Math.floor((s % 3600) / 60)}M${s % 60}S`;

export default async function ConteudosPage() {
  const channel = await getChannelVideos(revalidate);
  const videos = sortedVideos(channel?.videos.length ? channel.videos : FREE_VIDEOS);
  const chapters = { ...channel?.chapters, ...FREE_VIDEO_CHAPTERS };
  // Autor com os perfis oficiais (sameAs): ajuda buscadores e IAs a ligar a página à pessoa certa.
  const author = {
    '@type': 'Person',
    '@id': `${SITE_CONFIG.seo.url}/#michael-oliveira`,
    name: SITE_CONFIG.author.name,
    jobTitle: 'Diretor, diretor de fotografia e colorista',
    url: SITE_CONFIG.seo.url,
    sameAs: SITE_CONFIG.social.map((s) => s.url),
  };

  // Dados estruturados: página de coleção com a lista dos vídeos (VideoObject) e dos carrosséis, e o caminho (breadcrumb).
  // Não há FAQPage aqui: o layout do site já publica um em todas as páginas, e dois na mesma página dão erro no Search Console.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${PAGE_URL}#pagina`,
    name: TITLE,
    description: DESCRIPTION,
    url: PAGE_URL,
    inLanguage: 'pt-BR',
    isAccessibleForFree: true,
    isPartOf: { '@type': 'WebSite', name: SITE_CONFIG.name, url: SITE_CONFIG.seo.url },
    primaryImageOfPage: { '@type': 'ImageObject', url: `${PAGE_URL}/opengraph-image.jpg`, width: 1200, height: 630 },
    ...(videos[0] && { dateModified: videos[0].publishedAt }),
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: SITE_CONFIG.seo.url },
        { '@type': 'ListItem', position: 2, name: 'Conteúdos gratuitos', item: PAGE_URL },
      ],
    },
    author,
    publisher: { '@type': 'Organization', name: 'FLMMKR', url: SITE_CONFIG.seo.url },
    about: ['Color grading', 'Direção de fotografia', 'DaVinci Resolve'].map((name) => ({ '@type': 'Thing', name })),
    audience: {
      '@type': 'EducationalAudience',
      educationalRole: 'student',
      audienceType: 'Editores de vídeo, videomakers, cinegrafistas e estudantes de audiovisual, iniciantes e intermediários',
    },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: videos.length + FREE_CAROUSELS.length,
      itemListElement: [
        ...videos.map((v, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'VideoObject',
            name: v.title,
            description: v.description || v.title,
            thumbnailUrl: YT_THUMB(v.id),
            uploadDate: v.publishedAt,
            duration: isoDuration(v.durationSeconds),
            embedUrl: `https://www.youtube-nocookie.com/embed/${v.id}`,
            contentUrl: `https://www.youtube.com/watch?v=${v.id}`,
            inLanguage: 'pt-BR',
            isAccessibleForFree: true,
            author,
            // Capítulos como "momentos-chave": o Google pode levar direto ao trecho certo do vídeo.
            ...(chapters[v.id]?.length && {
              hasPart: chapters[v.id].map((c, ci, all) => ({
                '@type': 'Clip',
                name: c.title,
                startOffset: c.start,
                endOffset: ci + 1 < all.length ? all[ci + 1].start : v.durationSeconds,
                url: `https://www.youtube.com/watch?v=${v.id}&t=${c.start}s`,
              })),
            }),
          },
        })),
        ...FREE_CAROUSELS.map((c, i) => ({
          '@type': 'ListItem',
          position: videos.length + i + 1,
          item: {
            '@type': 'ImageGallery',
            name: c.title,
            image: c.images.map((src) => `${SITE_CONFIG.seo.url}${src}`),
            inLanguage: 'pt-BR',
            isAccessibleForFree: true,
            author,
          },
        })),
      ],
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <FreeContentPage channelVideos={channel ? videos : undefined} channelChapters={channel?.chapters} channelSections={channel?.sections} />
    </>
  );
}
