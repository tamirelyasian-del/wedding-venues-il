// Spelling-tolerant Hebrew text matching ("גני" ~ "גאני", "אחוזת" ~ "אחוזה").

const FINALS: Record<string, string> = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };

export function normalizeHebrew(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[֑-ׇ]/g, '') // niqqud and cantillation
    .replace(/[ךםןףץ]/g, (c) => FINALS[c])
    .replace(/[׳'"״`.\-_/(),]/g, ' ')
    .replace(/(?<=\S)[ויא]+/g, '') // matres lectionis anywhere after the first letter (גני ~ גאני)
    .replace(/(?<=\S)ה(?=\s|$)/g, '') // word-final ה/ת (אחוזה ~ אחוזת)
    .replace(/(?<=\S)ת(?=\s|$)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Every query word must appear somewhere in the haystack. */
export function matchesQuery(haystack: string, query: string): boolean {
  const q = normalizeHebrew(query);
  if (!q) return true;
  const h = normalizeHebrew(haystack);
  return q.split(' ').every((w) => h.includes(w));
}
