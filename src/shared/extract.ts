// Heuristics for turning free Hebrew text from listings into structured fields.
import type { VenueType } from './types';

export interface CapacityRange { min?: number; max: number }

const GUEST_WORDS = 'איש|אורחים|אורח|מוזמנים|מקומות|משתתפים|סועדים|מקומות ישיבה';
const NUM = '(\\d{1,2},\\d{3}|\\d{2,4})';
const toN = (s: string) => Number(s.replace(/,/g, ''));
const plausible = (n: number) => n >= 20 && n <= 3000;

/**
 * Extracts guest-capacity ranges from text like
 * "בין 60 עד 450 אורחים", "350 ל-800 מוזמנים", "עד 300 איש", "600 מקומות ישיבה".
 */
export function extractCapacities(text: string): CapacityRange[] {
  const t = text.replace(/\s+/g, ' ');
  const out: CapacityRange[] = [];
  const seen = new Set<string>();
  const push = (r: CapacityRange) => {
    if (!plausible(r.max) || (r.min != null && (!plausible(r.min) || r.min >= r.max))) return;
    const k = `${r.min ?? ''}-${r.max}`;
    if (!seen.has(k)) { seen.add(k); out.push(r); }
  };
  const used: Array<[number, number]> = [];
  const range = new RegExp(`(?:בין\\s*)?${NUM}\\s*(?:עד|ל\\s*-?\\s*|–|-)\\s*${NUM}\\s*(?:${GUEST_WORDS})`, 'g');
  for (const m of t.matchAll(range)) {
    push({ min: toN(m[1]), max: toN(m[2]) });
    used.push([m.index!, m.index! + m[0].length]);
  }
  const single = new RegExp(`(?:עד|מכיל(?:ה|ים)?(?:\\s+עד)?|מעל|כ-?)\\s*${NUM}\\s*(?:${GUEST_WORDS})|${NUM}\\s*מקומות ישיבה`, 'g');
  for (const m of t.matchAll(single)) {
    const at = m.index!;
    if (used.some(([a, b]) => at >= a && at < b)) continue;
    push({ max: toN(m[1] ?? m[2]) });
  }
  return out;
}

export function guessType(name: string, text = ''): VenueType {
  const s = `${name} ${text}`;
  if (/חוף|על הים|בים\b/.test(name)) return 'beach';
  if (/וילה|אחוזה|אחוזת|חווה|חוות/.test(name)) return 'villa';
  if (/גן|גני|גארדן|garden|בוסתן|חורשה|יער/i.test(name)) return 'garden';
  if (/מסעדה|מסעדת|restaurant/i.test(s) && !/אולם/.test(name)) return 'restaurant';
  if (/בטבע|כיפת השמים/.test(name)) return 'nature';
  return 'hall';
}

/** Legal-entity listings ("... בע"מ", "(1999)") that duplicate a real venue card. */
export function isLegalEntityName(name: string): boolean {
  return /בע(?:["״]|'')?מ|\(\d{4}\)|חברה\s|שותפות/.test(name);
}

/** Names of professionals or companies that are not venues (lawyers, "יזמות וניהול" companies). */
export function isNonVenueName(name: string): boolean {
  if (/(?<![א-ת])(?:עו|רו)["״']{1,2}[דח](?![א-ת])|עורכי? דין/.test(name)) return true;
  return isLegalEntityName(name) && !/אולם|אולמי|גן|גני|מתחם|אירוע|ארוע|חאן|חוות|וילה|בית/.test(name);
}

/** b144 shows "נותן שירות באזור X" instead of a street address for service-area listings. */
export function realAddress(a?: string): string | undefined {
  const t = a?.trim();
  return t && !/^נותן שירות/.test(t) ? t : undefined;
}

export function cleanName(name: string): string {
  return name
    .replace(/\s*בע(?:["״]|'')?מ\s*/g, ' ')
    .replace(/\s*-\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const GENERIC = new Set([
  'אולמי', 'אולמות', 'אולם', 'אירועים', 'ארועים', 'אירוע', 'גן', 'גני', 'מרכז', 'מתחם', 'לאירועים', 'שמחות',
  'בעמ', 'event', 'events', 'hall', 'halls', 'garden', 'gardens', 'the', 'ו', 'ה',
]);

/** Distinctive part of a venue name, for fuzzy duplicate detection. */
export function coreName(name: string): string {
  return name
    .toLowerCase()
    .replace(/["'׳״`.,()\-–]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !GENERIC.has(w))
    .join(' ');
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const TRANSLIT: Record<string, string> = {
  'א': 'a', 'ב': 'b', 'ג': 'g', 'ד': 'd', 'ה': 'h', 'ו': 'v', 'ז': 'z', 'ח': 'ch', 'ט': 't', 'י': 'y',
  'כ': 'k', 'ך': 'k', 'ל': 'l', 'מ': 'm', 'ם': 'm', 'נ': 'n', 'ן': 'n', 'ס': 's', 'ע': 'a', 'פ': 'p',
  'ף': 'f', 'צ': 'tz', 'ץ': 'tz', 'ק': 'k', 'ר': 'r', 'ש': 'sh', 'ת': 't',
};

/** Readable latin id from a Hebrew/English name ("גני הדר", "רחובות" -> "gny-hdr-rchvvt"). */
export function makeId(...parts: string[]): string {
  const s = parts
    .join(' ')
    .toLowerCase()
    .split('')
    .map((c) => TRANSLIT[c] ?? c)
    .join('')
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return s || 'venue';
}

/** Link hosts we never store: redirectors / spam domains seen in index listings. */
const BLOCKED_HOST = /(^|\.)(zeazo\.cn|bit\.ly|tinyurl\.com|t\.co|goo\.gl)$|\.(cn|ru|tk|top|xyz|click|buzz)$/i;

export function isSuspiciousUrl(u: string): boolean {
  try {
    return BLOCKED_HOST.test(new URL(u).hostname);
  } catch {
    return true;
  }
}

/**
 * A link in the form the schema accepts: Hebrew or other non-ASCII path/query characters become
 * percent-escapes and a non-ASCII host becomes punycode. Returns undefined for anything that isn't an
 * http(s) URL. Already-encoded links come back unchanged.
 */
export function normalizeUrl(u: string | undefined): string | undefined {
  if (!u) return undefined;
  try {
    const url = new URL(u.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** Directory / social / index pages: useful as sources, but never a venue's own website. */
const DIRECTORY_HOST = /(^|\.)(facebook\.com|instagram\.com|linktr\.ee|b144\.co\.il|b144websites\.co\.il|d\.co\.il|easy\.co\.il|index\.co\.il|index\.org\.il|mit4mit\.co\.il|barbatmitzva\.co\.il|smahot\.co\.il|rol\.co\.il|zap\.co\.il|business\.site|wixsite\.com|tiuli\.com|mekomot-eruim\.co\.il|linot\.co\.il|mitchatnim\.co\.il|mefik\.co\.il|halls\.co\.il|rest\.co\.il|indexm\.co\.il)$/i;

export function isDirectoryUrl(u: string): boolean {
  try {
    return DIRECTORY_HOST.test(new URL(u).hostname);
  } catch {
    return false;
  }
}
