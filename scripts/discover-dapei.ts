// Discovers venues from Dapei Zahav (d.co.il), category 990 "אולמות וגני אירועים".
// 1. Builds a queue of business ids from the category page and its filter pages (refreshed every 30 days).
// 2. Each night reads the next unseen business pages and keeps venues inside the scan band.
// Facts only: name, address, coordinates, phone, and capacity numbers parsed from the "אודות" text
// (the text itself is never copied). robots.txt allows these pages.
// Usage: npm run discover:dapei [-- --n 30] [-- --refresh]
// Output: work/dapei-<date>.json — incoming venues, ready for `npm run merge`.
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DATA, ROOT, fetchText, readJson, sleep, today, writeJson } from './lib';
import { inScanBand, nearestCity, type City } from './regions';
import { daysBetween } from './state';
import { cleanName, extractCapacities, guessType, isNonVenueName, makeId } from '../src/shared/extract';
import { TYPE_LABELS } from '../src/shared/labels';
import type { Space, Venue } from '../src/shared/types';

const ORIGIN = 'https://www.d.co.il';
const CATEGORY = '/h-c990-e0-p0-l0/';
const QUEUE_PATH = join(DATA, 'dapei-queue.json');
const DELAY_MS = 1500;

interface Queue { updated: string | null; ids: string[]; seen: Record<string, string> }

const decode = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');

const businessIds = (html: string) => [...new Set([...html.matchAll(/href="\/(\d{6,9})\/990\/"/g)].map((m) => m[1]))];

async function refreshQueue(q: Queue): Promise<void> {
  const root = await fetchText(ORIGIN + CATEGORY);
  const ids = new Set([...q.ids, ...businessIds(root)]);
  const filters = [...new Set([...root.matchAll(/href="(\/h-c990-[^"#]+)"/g)].map((m) => m[1]))].filter((p) => p !== CATEGORY);
  for (const path of filters) {
    await sleep(DELAY_MS);
    try {
      businessIds(await fetchText(ORIGIN + path)).forEach((id) => ids.add(id));
    } catch (e) {
      console.warn(`${path}: ${(e as Error).message}`);
    }
  }
  q.ids = [...ids];
  q.updated = today();
  console.log(`queue refreshed: ${q.ids.length} businesses from ${filters.length + 1} listing pages`);
}

export function parseBusiness(html: string): {
  name: string; address?: string; lat: number; lng: number; phone?: string; about: string;
} | null {
  const map = html.match(/<div class="map_wrapper"[^>]*>/)?.[0];
  if (!map) return null;
  const attr = (k: string) => {
    const m = map.match(new RegExp(`data-${k}="([^"]*)"`));
    return m ? decode(m[1]).trim() : undefined;
  };
  const lat = Number(attr('latitude'));
  const lng = Number(attr('longitude'));
  const name = attr('customer-name');
  if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const text = decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, '\n'));
  const about = text.match(/\n\s*אודות\s*\n([\s\S]*?)(?:\n\s*להמשך קריאה|\n\s*חוות דעת)/)?.[1]?.replace(/\s+/g, ' ').trim() ?? '';
  // Sponsored numbers are call-tracking lines run by the directory, not the venue's own phone.
  const phone = attr('is-sponsoredphone') === 'true' ? undefined : attr('phone');
  return { name, address: attr('display-address'), lat, lng, phone, about };
}

function toVenue(b: NonNullable<ReturnType<typeof parseBusiness>>, cities: City[], url: string): Partial<Venue> | null {
  const name = cleanName(b.name);
  if (isNonVenueName(name)) return null;
  // the directory's own QA / test listings
  if (/בדיקות|טסט|\bqa\b|\btest\b|זאפ|\bzap\b/i.test(name)) return null;
  const near = nearestCity(cities, b.lat, b.lng, 40);
  if (!near) return null;
  const city = b.address?.split(',').pop()?.trim() || near.name;
  const type = guessType(name, b.about);
  const outdoor = /כיפת השמי/.test(b.about);
  const caps = extractCapacities(b.about);
  const spaces: Space[] = caps.map((c, i) => ({
    id: caps.length === 1 ? 'main' : `space-${i + 1}`,
    name: caps.length === 1 ? (type === 'garden' ? 'הגן' : 'האולם') : `אולם ${i + 1}`,
    kind: type === 'garden' ? 'outdoor' : outdoor ? 'mixed' : 'indoor',
    ...(c.min != null ? { capacity_min: c.min } : {}),
    capacity_max: c.max,
    features: outdoor ? ['outdoor_chuppah'] : [],
    pricing: [],
  }));
  const capText = caps.length ? ` לפי דפי זהב: ${caps.map((c) => (c.min ? `${c.min}–${c.max}` : `עד ${c.max}`)).join(', ')} אורחים.` : '';
  return {
    id: makeId(name, city),
    name,
    type,
    address: b.address?.replace(/,\s*[^,]+$/, '').trim() || undefined,
    city,
    region: near.region,
    lat: Math.round(b.lat * 1e6) / 1e6,
    lng: Math.round(b.lng * 1e6) / 1e6,
    kashrut: 'unknown',
    contact: b.phone ? { phone: b.phone } : {},
    features: [],
    description: `${TYPE_LABELS[type]} ב${city}${outdoor ? ', עם חופה תחת כיפת השמים' : ''}.${capText}`,
    sources: [{ url, name: 'דפי זהב', accessed: today() }],
    confidence: caps.length ? 'medium' : 'low',
    status: 'active',
    first_seen: today(),
    last_verified: today(),
    spaces,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const n = Number(args[args.indexOf('--n') + 1] || 30);
  const cities = readJson<City[]>(join(DATA, 'cities.json'));
  const q: Queue = existsSync(QUEUE_PATH) ? readJson<Queue>(QUEUE_PATH) : { updated: null, ids: [], seen: {} };
  // New listings are picked up by a monthly refresh of the listing pages.
  if (args.includes('--refresh') || !q.updated || daysBetween(q.updated, today()) >= 30) {
    await refreshQueue(q);
  }

  const todo = q.ids.filter((id) => !q.seen[id]).slice(0, n);
  const out: Partial<Venue>[] = [];
  let outside = 0;
  for (const id of todo) {
    const url = `${ORIGIN}/${id}/990/`;
    try {
      const b = parseBusiness(await fetchText(url));
      q.seen[id] = today();
      if (!b) continue;
      if (!inScanBand(b.lat)) { outside++; continue; }
      const v = toVenue(b, cities, url);
      if (v) out.push(v);
    } catch (e) {
      console.warn(`${id}: ${(e as Error).message}`);
    }
    await sleep(DELAY_MS);
  }
  writeJson(QUEUE_PATH, q);
  mkdirSync(join(ROOT, 'work'), { recursive: true });
  const file = join(ROOT, 'work', `dapei-${today()}.json`);
  writeJson(file, out);
  const left = q.ids.filter((id) => !q.seen[id]).length;
  console.log(`read ${todo.length} business pages → ${out.length} venues in the band (${outside} outside); ${left} left in queue → ${file}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
