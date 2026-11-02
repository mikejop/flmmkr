/** Conteúdo da página /gratis: vídeos do YouTube e carrosséis gratuitos. */

/**
 * BANNER DO TOPO: troque `null` pelo caminho da imagem (ex.: '/gratis/banner.webp', arquivo em /public/gratis).
 * Sem imagem, a página mostra um placeholder escuro com o logo.
 * Tamanho sugerido: 2400x1000 (desktop) e, opcionalmente, uma versão vertical 1080x1350 para celular em `mobileImage`.
 */
export const FREE_BANNER: {
  image: string | null;
  mobileImage?: string | null;
  title: string;
  subtitle: string;
} = {
  image: null,
  mobileImage: null,
  title: 'Conteúdos gratuitos',
  subtitle: 'Aulas, tutoriais e carrosséis de color grading e direção de fotografia, direto do canal FLMMKR.',
};

export type FreeVideo = {
  /** ID do vídeo no YouTube (o que vem depois de youtu.be/). */
  id: string;
  title: string;
  /** Data de publicação no YouTube (ISO). Define a ordem: do mais novo para o mais antigo. */
  publishedAt: string;
  durationSeconds: number;
};

/** Título, data e duração tirados da página de cada vídeo no YouTube em 01/11/2026. */
export const FREE_VIDEOS: FreeVideo[] = [
  { id: 'CkiF4rbSS-0', title: 'Tom de Pele PERFEITO Rápido e Fácil no DaVinci Resolve', publishedAt: '2026-10-28T17:08:50-07:00', durationSeconds: 304 },
  { id: 'EVkYFwlcRM4', title: 'Como Fazer Color Grading Profissional de Produto no DaVinci Resolve', publishedAt: '2026-10-27T08:15:12-07:00', durationSeconds: 2038 },
  { id: 'gKoys6YKoZY', title: 'Criando um COLOR GRADING no DaVinci Resolve GRATUITO para YouTubers', publishedAt: '2025-12-09T15:07:51-08:00', durationSeconds: 1095 },
  { id: 'abGWm_fr3tg', title: 'Direção de Fotografia para Filmmakers: O Guia Completo de Luz e Cor', publishedAt: '2025-08-03T14:30:06-07:00', durationSeconds: 13125 },
  { id: 's6i6-b-5jx0', title: 'Como Fazer o BALANÇO DE BRANCO Perfeito no DaVinci Resolve (Tutorial Rápido)', publishedAt: '2025-08-18T05:01:36-07:00', durationSeconds: 243 },
  { id: 'ZFvfLvOVXMs', title: '[DaVinci Resolve] Técnica para Fazer o Efeito Black Pro Mist em 5 minutos', publishedAt: '2024-03-09T04:30:31-08:00', durationSeconds: 314 },
  { id: 'R94rMvTaOAo', title: 'Eu Descobri o SEGREDO para um Look Cinematográfico com Dehancer Pro!', publishedAt: '2024-03-06T04:42:09-08:00', durationSeconds: 692 },
  { id: 'v62DHZ-ktpA', title: 'Direção de Fotografia: Os Fundamentos da Cor, Câmeras e Planejamento Técnico | Aula 02', publishedAt: '2025-09-03T06:00:06-07:00', durationSeconds: 7785 },
];

export type FreeCarousel = {
  id: string;
  title: string;
  /** Imagens na ordem do carrossel (em /public ou URL do Storage). A primeira vira a thumbnail. Formato ideal: 1080x1350 (4:5). */
  images: string[];
  /** Só para os carrosséis de exemplo: mostra a etiqueta "Exemplo" no card. Apague quando colocar os reais. */
  example?: boolean;
};

const slides = (dir: string, count: number) =>
  Array.from({ length: count }, (_, i) => `/gratis/carrosseis/${dir}/${String(i + 1).padStart(2, '0')}.webp`);

/**
 * CARROSSÉIS, do mais novo para o mais antigo. Imagens em /public/gratis/carrosseis/<nome>/01.webp, 02.webp...
 * Para adicionar um: crie a pasta com as imagens numeradas e acrescente uma linha aqui.
 */
export const FREE_CAROUSELS: FreeCarousel[] = [
  { id: 'tom-de-pele', title: 'Tom de pele: correção rápida no DaVinci Resolve', images: slides('tom-de-pele', 10) },
  { id: 'shot-matching-passo-a-passo', title: 'Shot matching: o passo a passo', images: slides('shot-matching-passo-a-passo', 10) },
  { id: 'shot-matching-etapa-esquecida', title: 'Shot matching: a etapa que você está esquecendo', images: slides('shot-matching-etapa-esquecida', 8) },
];

export const YT_THUMB = (id: string, size: 'maxresdefault' | 'hqdefault' = 'maxresdefault') =>
  `https://i.ytimg.com/vi/${id}/${size}.jpg`;

/** Vídeos do mais novo para o mais antigo. */
export function sortedVideos(videos: FreeVideo[] = FREE_VIDEOS): FreeVideo[] {
  return [...videos].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

/**
 * Divide os vídeos em fileiras: no máximo 5, nunca todos numa fileira só, 4 por fileira enquanto couber.
 * 8 vídeos = 2 fileiras de 4.
 */
export function videoRows(videos: FreeVideo[]): FreeVideo[][] {
  if (videos.length <= 1) return [videos];
  const perRow = videos.length <= 4 ? Math.ceil(videos.length / 2) : Math.max(4, Math.ceil(videos.length / 5));
  const rows: FreeVideo[][] = [];
  for (let i = 0; i < videos.length; i += perRow) rows.push(videos.slice(i, i + perRow));
  return rows;
}
