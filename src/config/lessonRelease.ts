/**
 * Liberação das aulas por data e hora. Todas as datas estão no horário de Brasília (UTC-3, sem horário de verão).
 * Aula que não aparece aqui está liberada desde o começo.
 */

/** Início da contagem: Shot Matching libera segunda, 02/11/2026, às 12h30 (horário de Brasília). Cada aula seguinte libera 24h após a anterior. */
const START = new Date('2026-11-02T12:30:00-03:00').getTime();
const DAY_MS = 24 * 60 * 60 * 1000;
const afterDays = (days: number) => START + days * DAY_MS;

// Livres: tudo até Primárias. O resto entra em sequência (definido em 31/10/2026).
const LESSON_RELEASE_AT: Record<string, number> = {
  'mod2-2': new Date('2026-11-03T12:00:00-03:00').getTime(), // Shot Matching: 03/11 12h (travada de novo; antes 02/11 20h)
  'mod2-3': afterDays(2), // Secundárias: +48h (+24h em 02/11)
  'mod3-1': afterDays(3), // Criando Look sem Plugins: +72h (+24h em 02/11)
  'mod3-2': afterDays(4), // Film Look Creator: +96h (+24h em 02/11)
  'mod3-3': afterDays(5), // Dehancer Pro: +120h (+24h em 02/11)
  'mod4-1': afterDays(6), // Bônus 1: +144h (+24h em 02/11)
  'mod4-2': afterDays(7), // Bônus 2: +168h (+24h em 02/11)
  'mod4-3': afterDays(8), // Bônus 3: +192h (+24h em 02/11)
};

/** Momento da liberação (ms desde 1970), ou null se a aula já nasce liberada. */
export function getLessonReleaseAt(lessonId: string): number | null {
  return Object.hasOwn(LESSON_RELEASE_AT, lessonId) ? LESSON_RELEASE_AT[lessonId] : null;
}

/** Próximo momento de liberação depois de `now`, para o site se atualizar sozinho quando a hora chegar. */
export function getNextReleaseAfter(now: number): number | null {
  const all = Object.values(LESSON_RELEASE_AT).filter((t) => t > now);
  return all.length ? Math.min(...all) : null;
}

export function formatReleaseDate(ms: number): string {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date(ms));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const minutes = get('minute') === '00' ? '' : get('minute');
  return `${get('day')}/${get('month')}/${get('year')} às ${get('hour')}h${minutes} (horário de Brasília)`;
}
