import 'server-only';
import { VIDEO_SECTIONS, type FreeChapter, type FreeVideo } from '@/config/freeContent';
import { getServerSecret } from '@/utils/serverSecrets';

/**
 * Vídeos públicos do canal @mikeflmmkr, direto da YouTube Data API v3 (chave no Supabase Vault: youtube_api_key).
 * A página /conteudos revalida de tempos em tempos (ver `revalidate` lá): vídeo novo e público aparece sozinho.
 * Sem chave ou com erro na API, devolve null e a página usa a lista fixa de src/config/freeContent.ts.
 */

const CHANNEL_ID = 'UCLQeVvf5KhVSOi6j-N0sLuQ';
// Playlist "Envios" do canal: o ID do canal com UU no lugar de UC.
const UPLOADS_PLAYLIST = `UU${CHANNEL_ID.slice(2)}`;
const API = 'https://www.googleapis.com/youtube/v3';
// Teto de vídeos lidos do canal (50 por página da API).
const MAX_PAGES = 6;

export type ChannelVideos = {
  videos: FreeVideo[];
  chapters: Record<string, FreeChapter[]>;
  /** IDs dos vídeos de cada seção (id da seção → vídeos da playlist dela). */
  sections: Record<string, string[]>;
};

type ApiVideo = {
  id: string;
  snippet: { title: string; description: string; publishedAt: string; liveBroadcastContent: string };
  contentDetails: { duration: string };
  status: { privacyStatus: string; uploadStatus: string };
};

async function api<T>(path: string, params: Record<string, string>, key: string, revalidate: number): Promise<T> {
  // A chave vai no cabeçalho, não na URL: assim não aparece em logs nem na chave do cache do fetch.
  const qs = new URLSearchParams(params);
  const res = await fetch(`${API}/${path}?${qs}`, { headers: { 'x-goog-api-key': key }, next: { revalidate } });
  if (!res.ok) throw new Error(`YouTube API ${path}: ${res.status}`);
  return res.json() as Promise<T>;
}

/** Duração ISO 8601 (PT1H2M3S) em segundos. */
function parseDuration(iso: string): number {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!m) return 0;
  const [, d, h, min, s] = m.map((x) => Number(x) || 0);
  return d * 86400 + h * 3600 + min * 60 + s;
}

/** Capítulos escritos na descrição (pelo menos 3, como no YouTube). O primeiro sempre começa em 0:00. */
export function parseChapters(description: string): FreeChapter[] {
  const list: FreeChapter[] = [];
  for (const line of description.split('\n')) {
    const m = /^\s*[-•▶]?\s*\(?((?:\d{1,2}:)?\d{1,2}:\d{2})\)?\s*[-–—:|]?\s*(.+?)\s*$/.exec(line);
    if (!m) continue;
    const start = m[1].split(':').reduce((acc, n) => acc * 60 + Number(n), 0);
    if (list.length && start <= list[list.length - 1].start) continue;
    list.push({ start, title: m[2] });
  }
  return list.length >= 3 ? [{ ...list[0], start: 0 }, ...list.slice(1)] : [];
}

/** Começo da descrição do vídeo, sem links, hashtags e linhas de capítulo (até ~300 caracteres, cortando numa palavra). */
function descriptionExcerpt(description: string): string {
  const text = description
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/https?:\/\//.test(l) && !/^#/.test(l) && !/^\(?\d{1,2}:\d{2}/.test(l))
    .join(' ')
    .replace(/\s+/g, ' ');
  if (text.length <= 300) return text;
  return `${text.slice(0, 300).replace(/\s+\S*$/, '')}…`;
}

/** Shorts ficam de fora: o endereço /shorts/ID só abre (200) quando o vídeo é um Short; os outros redirecionam. */
async function isShort(id: string, revalidate: number): Promise<boolean> {
  try {
    const res = await fetch(`https://www.youtube.com/shorts/${id}`, { method: 'HEAD', redirect: 'manual', next: { revalidate } });
    return res.status === 200;
  } catch {
    return false;
  }
}

/** IDs dos vídeos de uma playlist, na ordem dela (até MAX_PAGES páginas de 50). */
async function playlistVideoIds(playlistId: string, key: string, revalidate: number): Promise<string[]> {
  const ids: string[] = [];
  let pageToken = '';
  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await api<{ items: { contentDetails: { videoId: string } }[]; nextPageToken?: string }>(
      'playlistItems',
      { part: 'contentDetails', playlistId, maxResults: '50', ...(pageToken && { pageToken }) },
      key,
      revalidate
    );
    ids.push(...res.items.map((i) => i.contentDetails.videoId));
    if (!res.nextPageToken) break;
    pageToken = res.nextPageToken;
  }
  return ids;
}

export async function getChannelVideos(revalidate: number): Promise<ChannelVideos | null> {
  try {
    const key = await getServerSecret('youtubeApiKey');
    const ids = await playlistVideoIds(UPLOADS_PLAYLIST, key, revalidate);

    const details: ApiVideo[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const res = await api<{ items: ApiVideo[] }>(
        'videos',
        { part: 'snippet,contentDetails,status', id: ids.slice(i, i + 50).join(','), maxResults: '50' },
        key,
        revalidate
      );
      details.push(...res.items);
    }

    // Só vídeos públicos e já publicados (sem privados, não listados, agendados, lives ou estreias).
    const published = details
      .map((v) => ({ v, seconds: parseDuration(v.contentDetails.duration) }))
      .filter(
        ({ v, seconds }) =>
          v.status.privacyStatus === 'public' &&
          v.status.uploadStatus === 'processed' &&
          v.snippet.liveBroadcastContent === 'none' &&
          seconds > 0
      );

    // Shorts têm no máximo 3 minutos: só esses precisam da checagem.
    const shorts = await Promise.all(published.map(({ v, seconds }) => (seconds <= 180 ? isShort(v.id, revalidate) : false)));
    const kept = published.filter((_, i) => !shorts[i]);

    // Seções: quem decide são as playlists do canal. Só entram vídeos que já passaram nos filtros acima.
    const keptIds = new Set(kept.map(({ v }) => v.id));
    const lists = await Promise.all(VIDEO_SECTIONS.map((sec) => playlistVideoIds(sec.playlistId, key, revalidate)));
    const sections = Object.fromEntries(VIDEO_SECTIONS.map((sec, i) => [sec.id, lists[i].filter((id) => keptIds.has(id))]));

    const chapters: Record<string, FreeChapter[]> = {};
    for (const { v } of kept) {
      const c = parseChapters(v.snippet.description);
      if (c.length) chapters[v.id] = c;
    }
    return {
      videos: kept.map(({ v, seconds }) => ({
        id: v.id,
        title: v.snippet.title,
        publishedAt: v.snippet.publishedAt,
        durationSeconds: seconds,
        description: descriptionExcerpt(v.snippet.description) || undefined,
      })),
      chapters,
      sections,
    };
  } catch (err) {
    console.error('[conteudos] falha ao buscar os vídeos do YouTube; usando a lista fixa.', err);
    return null;
  }
}
