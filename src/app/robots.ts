import { MetadataRoute } from 'next';
import { SITE_CONFIG } from '@/config/siteConfig';

/**
 * Next.js Robots.txt Generator
 * Configurado rigorosamente para Search Engines e IA Search/Citations (GEO/AEO).
 */
// Área de membros, login, fluxo de senha e APIs: fora de todos os buscadores (inclusive Googlebot, que só lê o grupo dele).
// /_next/ fica liberado: sem os arquivos de JS e CSS o Google não consegue montar a página para ler.
const PRIVATE_PATHS = [
  '/api/',
  '/cmpmembers',
  // `$` = só o endereço exato. Sem ele, a regra também bloqueava /conteudos (robots.txt compara pelo começo).
  '/conteudo$',
  '/conteudo/',
  '/login',
  '/primeiro-acesso',
  '/definir-senha',
];

export default function robots(): MetadataRoute.Robots {
  const baseUrl = SITE_CONFIG.seo.url;

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: PRIVATE_PATHS,
      },
      // 1. Buscadores Tradicionais (com foco explícito em Bingbot conforme Webmaster Guidelines)
      {
        userAgent: 'Bingbot',
        allow: '/',
        disallow: PRIVATE_PATHS,
      },
      {
        userAgent: ['Googlebot', 'Applebot', 'DuckDuckBot', 'YandexBot'],
        allow: '/',
        // /api/ liberado aqui: ao montar a página, o Google busca o preço atual em /api/offer-timer (bloqueado, ele leria o preço padrão).
        disallow: PRIVATE_PATHS.filter((p) => p !== '/api/'),
      },
      // 2. Assistentes e Buscadores com IA (Citação, Busca em Tempo Real e GEO)
      {
        userAgent: [
          'OAI-SearchBot',   // OpenAI Search (SearchGPT)
          'ChatGPT-User',    // Navegação em tempo real do ChatGPT
          'Claude-SearchBot',// Claude Search / Web browsing
          'Claude-User',     // Ações de usuário no Claude
          'PerplexityBot',   // Perplexity AI Search Crawler
          'Perplexity-User', // Requisições em tempo real do usuário no Perplexity
          'DuckAssistBot',   // Respostas com IA do DuckDuckGo
          'MistralAI-User',  // Le Chat (Mistral) buscando páginas para responder
        ],
        allow: '/',
        disallow: PRIVATE_PATHS,
      },
      // 3. Crawlers de TREINAMENTO de modelos de IA: bloqueados (as IAs de busca acima continuam liberadas).
      {
        userAgent: [
          'GPTBot',          // Treinamento de modelos da OpenAI
          'ClaudeBot',       // Treinamento de modelos da Anthropic
          'Google-Extended', // Treinamento Gemini / Vertex AI
          'CCBot',           // Common Crawl (dataset público de IA)
          'Bytespider',      // ByteDance
          'Applebot-Extended', // Apple: uso do conteúdo para treinar modelos (o Applebot de busca segue liberado)
        ],
        // Exceção: os conteúdos gratuitos e o llms.txt podem ser lidos por todas as IAs, para virarem referência nelas.
        allow: ['/conteudos', '/llms.txt'],
        disallow: '/',
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
