/** Conteúdo da página /conteudos: vídeos do YouTube e carrosséis gratuitos. */

export type BannerSlide = {
  id: string;
  /** Imagem do slide. `null` = mosaico com as thumbnails dos vídeos. Tamanho ideal: 2400x1000; vertical 1080x1350 em `mobileImage`. */
  image: string | null;
  mobileImage?: string | null;
  title: string;
  subtitle: string;
  /** Botão do slide. Sem `cta`, o botão é "Assistir o mais recente" (abre o vídeo mais novo no player). */
  cta?: { label: string; href: string };
};

/** Cada slide do banner fica 5 segundos na tela (ver BANNER_SLIDE_MS). */
export const BANNER_SLIDE_MS = 5000;

/**
 * BANNER DO TOPO: slider. Para trocar ou acrescentar slides, edite esta lista (a ordem é a da tela).
 * O primeiro slide é o título da página (vira o <h1>).
 */
export const FREE_BANNER_SLIDES: BannerSlide[] = [
  {
    id: 'conteudos',
    image: null,
    title: 'Conteúdos gratuitos',
    subtitle:
      'Aulas, tutoriais e carrosséis gratuitos de color grading e direção de fotografia para editores, videomakers, cinegrafistas e estudantes de audiovisual.',
  },
  // Black November do Color Master Produtos (1920x1080 e, no celular, 1080x1080; em /public/conteudos/banners).
  {
    id: 'black-november-color-master',
    image: '/conteudos/banners/black-november-color-master.webp',
    mobileImage: '/conteudos/banners/black-november-color-master-mobile.webp',
    title: 'Black November: Color Master com 50% off',
    subtitle: 'Masterclass de color grading para vídeos de produtos com metade do preço.',
    cta: { label: 'Aproveitar a Black November', href: '/colormasterproduto' },
  },
];

export type FreeVideo = {
  /** ID do vídeo no YouTube (o que vem depois de youtu.be/). */
  id: string;
  title: string;
  /** Data de publicação no YouTube (ISO). Define a ordem: do mais novo para o mais antigo. */
  publishedAt: string;
  durationSeconds: number;
  /** Resumo da descrição do YouTube (vem da API; usado nos dados para o Google e as IAs). */
  description?: string;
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
  { id: 'jZndI-sup9E', title: 'DaVinci Resolve: Z CAM Z-Log para Rec709 (Guia Definitivo)', publishedAt: '2025-11-25T11:00:44-08:00', durationSeconds: 298 },
  { id: 'doZ8-dEeebY', title: 'O Jeito Certo de Converter F-Log para Rec709 (Sem Erros)', publishedAt: '2025-11-25T06:01:05-08:00', durationSeconds: 139 },
  { id: 'Yhyw5lH1cs8', title: 'Como Fazer COLOR GRADING em Imagens de Celular que NÃO É iPhone: Tratamento Profissional', publishedAt: '2025-11-24T12:49:07-08:00', durationSeconds: 1361 },
];

/**
 * Vídeos públicos do canal que NÃO entram na página (a lista vem sozinha do YouTube).
 * Para esconder outro, acrescente o ID aqui (o que vem depois de youtu.be/).
 */
export const HIDDEN_VIDEO_IDS = new Set([
  'xI_wdo3SXF4', // Softown Membership
  'LnomXJIYink', // Como fotometrar usando o celular
  'H-dVFGSrIWI', // A Ferramenta Secreta dos Diretores de Fotografia para Planejar a Luz
]);

/**
 * Texto e perguntas frequentes do fim da página. Ficam visíveis e são o que buscadores e IAs leem para entender a página
 * e responder perguntas (SEO, AEO e GEO). Respostas curtas, diretas e só com fatos.
 */
export const FREE_ABOUT =
  'Esta página reúne todos os conteúdos gratuitos de Michael Oliveira (FLMMKR) sobre color grading no DaVinci Resolve e direção de fotografia: aulas e tutoriais em vídeo do canal @mikeflmmkr no YouTube e carrosséis com o passo a passo das técnicas. Os conteúdos são para editores de vídeo, videomakers, cinegrafistas e estudantes de audiovisual, do nível iniciante ao intermediário. Todo vídeo novo publicado no canal aparece aqui automaticamente.';

export const FREE_FAQ: { question: string; answer: string }[] = [
  {
    question: 'Os conteúdos desta página são gratuitos?',
    answer:
      'Sim. Todos os vídeos e carrosséis são gratuitos e não pedem cadastro. Os vídeos são do canal @mikeflmmkr no YouTube e podem ser assistidos aqui mesmo.',
  },
  {
    question: 'O que é color grading?',
    answer:
      'Color grading é a etapa da pós-produção em que se trabalham cor, contraste e saturação da imagem para dar unidade às cenas e criar o clima (o look) do vídeo. Ele vem depois da correção de cor, que acerta exposição, balanço de branco e tom de pele.',
  },
  {
    question: 'Qual a diferença entre correção de cor e color grading?',
    answer:
      'A correção de cor deixa a imagem tecnicamente correta: exposição, balanço de branco, contraste e tons de pele naturais, com os takes iguais entre si (shot matching). O color grading vem depois e é a parte criativa, que define o visual e a emoção do filme.',
  },
  {
    question: 'O que faz um diretor de fotografia?',
    answer:
      'O diretor de fotografia é responsável pela imagem do filme: planeja a luz, a câmera, as lentes, o enquadramento e a paleta de cores junto com a direção, e garante que o visual planejado chegue à tela.',
  },
  {
    question: 'Qual programa é usado nas aulas de color grading?',
    answer:
      'O DaVinci Resolve. A versão gratuita do programa serve para praticar a maior parte das técnicas mostradas; alguns vídeos também usam plugins, como o Dehancer Pro.',
  },
  {
    question: 'Quem ensina nesses conteúdos?',
    answer:
      'Michael Oliveira, diretor, diretor de fotografia e colorista com mais de 20 anos de experiência, ex-professor de color grading da EBAC e criador da FLMMKR.',
  },
];

export type FreeChapter = {
  /** Início em segundos. */
  start: number;
  title: string;
};

/**
 * Capítulos de cada vídeo, iguais aos da timeline do YouTube (tirados com yt-dlp em 02/11/2026).
 * Vídeo sem entrada aqui não tem capítulos. O do balanço de branco ficou de fora: os "capítulos" dele são linhas da descrição.
 */
export const FREE_VIDEO_CHAPTERS: Record<string, FreeChapter[]> = {
  'CkiF4rbSS-0': [
    { start: 0, title: "Introdução ao ajuste de tom de pele" },
    { start: 19, title: "Como baixar o plugin Skin Tone" },
    { start: 30, title: "Criando o node e configurando a sequência" },
    { start: 44, title: "Por que posicionar o plugin depois do ODT" },
    { start: 78, title: "Aplicando o Skin Tone no DaVinci Resolve" },
    { start: 94, title: "Como interpretar as cores da pele" },
    { start: 127, title: "Selecionando a pele com o Qualifier" },
    { start: 149, title: "Ajustando saturação e luminância" },
    { start: 175, title: "Refinando a seleção com Denoise e máscara" },
    { start: 193, title: "Acompanhando a seleção com o Tracker" },
    { start: 204, title: "Corrigindo o tom de pele com Color Wheels e Offset" },
    { start: 251, title: "Comparação do antes e depois" },
  ],
  'EVkYFwlcRM4': [
    { start: 0, title: "Introduction to Product Color Grading" },
    { start: 33, title: "Color Management in DaVinci Resolve" },
    { start: 84, title: "Setting Up IDT and ODT" },
    { start: 185, title: "F-Log2C Configuration and Color Space" },
    { start: 313, title: "Primary Color Correction: Exposure and White Balance" },
    { start: 364, title: "Analyzing the Image with the Waveform Monitor" },
    { start: 598, title: "Adjusting White Balance" },
    { start: 746, title: "Refining the Primary Grade" },
    { start: 882, title: "Secondary Color Correction: Hue and Saturation" },
    { start: 927, title: "Isolating and Adjusting the Product Logo" },
    { start: 1164, title: "Refining Color and Saturation" },
    { start: 1384, title: "Building Contrast with Glow" },
    { start: 1447, title: "Evaluating Contrast and Saturation" },
    { start: 1648, title: "Image Finishing" },
    { start: 1667, title: "Creating a Vignette" },
    { start: 1694, title: "Applying Bloom and Glow" },
    { start: 1852, title: "Final Look Adjustments" },
    { start: 1916, title: "Adding Film Grain" },
    { start: 2000, title: "Final Color Grading Result" },
    { start: 2027, title: "Outro" },
  ],
  'gKoys6YKoZY': [
    { start: 0, title: "Color Grading with Free Tools" },
    { start: 50, title: "Color Management (S-Log to Rec.709)" },
    { start: 111, title: "Primary Adjustments (White Balance & Exposure)" },
    { start: 283, title: "Using False Color for Exposure Accuracy" },
    { start: 388, title: "Skin Tone Treatment" },
    { start: 552, title: "Subject and Background Separation" },
    { start: 728, title: "HSL Saturation Adjustments" },
    { start: 936, title: "Finishing Effects (Glow & Bloom)" },
    { start: 1049, title: "Final Result" },
  ],
  'v62DHZ-ktpA': [
    { start: 0, title: "Introdução e Análise de Exercício (Moodboard)" },
    { start: 615, title: "A Importância de Incluir a Estética (Grão, Textura) no Planejamento" },
    { start: 1500, title: "A Verdade sobre o Grão e a Aberração Cromática" },
    { start: 2530, title: "O Grande Segredo das Produções de Baixo Orçamento" },
    { start: 3300, title: "A Ciência da Cor: Log, Gama e o Espectro Visível" },
    { start: 4110, title: "As 3 Dimensões da Cor: Matiz, Saturação e Luminosidade" },
    { start: 4665, title: "A Árvore de Munsell: Por que o Círculo Cromático Mente para Você" },
    { start: 5470, title: "Espaços de Cor: Rec. 709, P3 D65 e Rec. 2020 (HDR)" },
    { start: 6300, title: "Especificações de Câmera: A Diferença Real entre 8-bit e 10-bit" },
    { start: 7100, title: "Chroma Subsampling (4:2:2 vs 4:2:0) e o Impacto no Color Grading" },
    { start: 7620, title: "O que é LOG de verdade? Por que sua câmera tem tanto ruído?" },
  ],
  'abGWm_fr3tg': [
    { start: 0, title: "Introdução" },
    { start: 216, title: "Fluxo de trabalho cinematográfico e a importância da pré-produção" },
    { start: 256, title: "A mentalidade do Diretor de Fotografia: Técnico vs. Artista" },
    { start: 478, title: "Estudos de caso: \"Diga Adeus\" e \"Soft Membership\" (Produção de baixo custo)" },
    { start: 627, title: "Ferramentas essenciais: Moodboard e Storyboard na prática" },
    { start: 838, title: "Como usar o PureRef para organizar referências visuais" },
    { start: 2973, title: "Entendendo Perfil Log, Espaço de Cor e Gama (S-Log, Rec709)" },
    { start: 4000, title: "A diferença visual e prática entre filmar em Log vs. Rec709" },
    { start: 4765, title: "Profundidade de cor: Diferenças entre 8 bits, 10 bits e 12 bits" },
    { start: 5692, title: "O que é Chroma Subsampling (4:2:2 vs. 4:2:0) e seu impacto na imagem" },
    { start: 7059, title: "Uso de monitores externos e a ferramenta False Color para exposição" },
    { start: 8800, title: "Guia para escolha de lentes: Prime vs. Zoom e T-Stop vs. F-Stop" },
    { start: 9982, title: "Tamanho do sensor: Full Frame, APS-C e Fator de Corte (Crop Factor)" },
    { start: 10513, title: "Construção de iluminação: Mapa de luz e temperatura de cor (Kelvin)" },
    { start: 10998, title: "Técnicas de composição visual, planos e teoria das cores na prática" },
  ],
  'Yhyw5lH1cs8': [
    { start: 0, title: 'Introdução e oferta do curso de Color Grading' },
    { start: 45, title: 'Gerenciamento de Cores (IDT/ODT) e DaVinci Wide Gamut' },
    { start: 238, title: 'Preparação da Estrutura de Nodes para a correção' },
    { start: 270, title: 'Ajuste de Luminância com False Color' },
    { start: 408, title: 'Correção de Balanço de Branco e Contraste' },
    { start: 447, title: 'Ajuste Fino de Saturação (HSL)' },
    { start: 518, title: 'Correção Secundária (Qualify) e Alinhamento do Tom de Pele' },
    { start: 799, title: 'Início do Color Grading: Efeitos de Profundidade (Depth) e Bloom' },
    { start: 963, title: 'Aplicação de Split Tone e Color Adjust' },
    { start: 1069, title: 'Ajuste Global, Noise Reduction e Film Grain' },
    { start: 1183, title: 'Efeitos Extras: Color Boost e Prism Blur' },
    { start: 1297, title: 'Mensagem Final e Convite' },
  ],
};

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

/** Vídeos do mais novo para o mais antigo, sem os de HIDDEN_VIDEO_IDS. */
export function sortedVideos(videos: FreeVideo[] = FREE_VIDEOS): FreeVideo[] {
  return videos.filter((v) => !HIDDEN_VIDEO_IDS.has(v.id)).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

/**
 * SEÇÕES por assunto: cada uma é ligada a uma playlist do canal no YouTube.
 * Vídeo que entra na playlist aparece na seção sozinho. Para criar outra seção, acrescente título, âncora e o ID da playlist.
 */
export const VIDEO_SECTIONS: { id: string; title: string; playlistId: string }[] = [
  { id: 'color-grading', title: 'Color Grading', playlistId: 'PLNrASrhAq20VvYe93n8El_1hynmt620al' },
  { id: 'direcao-de-fotografia', title: 'Direção de Fotografia', playlistId: 'PLCUZJ8YPbX0I' },
];

/**
 * Organiza a página: os mais novos (uma linha, até 5), as seções (vídeos de cada playlist) e o resto.
 * Do resto, os 5 mais novos ficam em "Mais vídeos" e os outros em "Do arquivo" (recolhido).
 */
export function videoGroups(videos: FreeVideo[], sectionIds: Record<string, string[]> = {}) {
  const latest = videos.length > 5 ? videos.slice(0, 5) : videos.slice(0, Math.ceil(videos.length / 2));
  const sections = VIDEO_SECTIONS.map((s) => {
    const ids = new Set(sectionIds[s.id] ?? []);
    return { ...s, videos: videos.filter((v) => ids.has(v.id)) };
  }).filter((s) => s.videos.length);
  const used = new Set([...latest, ...sections.flatMap((s) => s.videos)].map((v) => v.id));
  const others = videos.filter((v) => !used.has(v.id));
  return { latest, sections, more: others.slice(0, 5), archive: others.slice(5) };
}
