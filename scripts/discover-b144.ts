// Discovers venues from b144.co.il city listings ("אולמות וגני אירועים ב<עיר>").
// Only facts are kept (name, address, coordinates, phone, site, capacity numbers, kashrut / outdoor facets);
// listing descriptions are parsed for numbers and never copied.
//
// Usage:
//   npm run discover:b144 -- --regions center,south      (all anchor cities of these regions)
//   npm run discover:b144 -- --city "באר שבע"
//   npm run discover:b144                                  (next cities in the nightly rotation)
// Output: work/b144-<date>.json — incoming venues, ready for `npm run merge`.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DATA, ROOT, fetchText, readJson, sleep, today, writeJson } from './lib';
import { inScanBand, nearestCity, type B144City, type City } from './regions';
import {
  cleanName, coreName, extractCapacities, guessType, isDirectoryUrl, isLegalEntityName, isNonVenueName, isSuspiciousUrl, realAddress, makeId,
} from '../src/shared/extract';
import { TYPE_LABELS } from '../src/shared/labels';
import type { Kashrut, Region, Space, Venue } from '../src/shared/types';

const BASE = 'https://www.b144.co.il/אולמות-וגני-אירועים/';
const FACETS = ['כשר', 'כשר-למהדרין', 'תחת-כיפת-השמים', 'גישה-לנכים'] as const;
type Facet = (typeof FACETS)[number];
const DELAY_MS = 1500;

interface B144Item {
  MID?: string;
  Name?: string;
  City?: string;
  Service_Location?: string;
  FAddress?: string;
  Phone?: string;
  MapX?: number | string;
  MapY?: number | string;
  Web?: string;
  InstagramAddress?: string;
  Description?: string;
  shortDescription?: string;
}

const slug = (city: string) => city.trim().replace(/\s+/g, '-');
const pageUrl = (city: string, facet?: Facet) => encodeURI(`${BASE}${facet ? facet + '/' : ''}${slug(city)}/`);

export function parseListing(html: string): B144Item[] {
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return [];
  try {
    const data = JSON.parse(m[1]);
    const items = data?.props?.pageProps?.searchObj;
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function normalizeUrl(u?: string): string | undefined {
  if (!u) return undefined;
  const s = u.trim();
  if (!s || /\s/.test(s)) return undefined;
  try {
    const url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    decodeURI(url.href); // rejects truncated percent-encoding
    return url.hostname.includes('.') && !isSuspiciousUrl(url.href) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** The venue's own site only: directory pages (other index sites) are not stored as websites. */
function ownSite(u?: string): string | undefined {
  const x = normalizeUrl(u);
  return x && !isDirectoryUrl(x) ? x : undefined;
}

function toVenue(item: B144Item, facets: Set<Facet>, cities: City[], fallbackRegion: Region, source: string): Partial<Venue> | null {
  const rawName = item.Name?.trim();
  if (!rawName) return null;
  const text = [item.Description, item.shortDescription].filter(Boolean).join(' ');
  if (isLegalEntityName(rawName) && !text) return null; // duplicate legal-entity listing
  if (isNonVenueName(rawName)) return null; // a lawyer or a company, not a venue
  const name = cleanName(rawName);
  // Caterers / production companies listed in the venue category, with no venue of their own.
  if (/קייטרינג|הפקות|קולינ/.test(name) && !/אולם|גן|מתחם/.test(name) && !extractCapacities(text).length) return null;
  const lat = Number(item.MapY);
  const lng = Number(item.MapX);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 29.4 || lat > 33.4 || lng < 34.2 || lng > 35.9) return null;

  const near = nearestCity(cities, lat, lng);
  const region = near?.region ?? fallbackRegion;
  const city = item.City?.trim() || near?.name || '';
  const outdoor = facets.has('תחת-כיפת-השמים');
  let type = guessType(name, text);
  if (outdoor && type === 'hall' && /גן|גני/.test(text)) type = 'garden';

  const caps = extractCapacities(text);
  const spaces: Space[] = caps.map((c, i) => ({
    id: caps.length === 1 ? 'main' : `space-${i + 1}`,
    name: caps.length === 1 ? (type === 'garden' ? 'הגן' : 'האולם') : `אולם ${i + 1}`,
    kind: outdoor ? (type === 'garden' ? 'outdoor' : 'mixed') : type === 'garden' ? 'mixed' : 'indoor',
    ...(c.min != null ? { capacity_min: c.min } : {}),
    capacity_max: c.max,
    features: outdoor ? ['outdoor_chuppah'] : [],
    pricing: [],
  }));

  const kashrut: Kashrut = facets.has('כשר-למהדרין') ? 'mehadrin' : facets.has('כשר') ? 'rabbanut' : 'unknown';
  const capText = caps.length
    ? ` לפי האינדקס: ${caps.map((c) => (c.min ? `${c.min}–${c.max}` : `עד ${c.max}`)).join(', ')} אורחים.`
    : '';
  const phone = item.Phone && !item.Phone.startsWith('...') ? item.Phone.trim() : undefined;
  const website = ownSite(item.Web);
  const instagram = item.InstagramAddress
    ? normalizeUrl(item.InstagramAddress.includes('instagram.com') ? item.InstagramAddress : `instagram.com/${item.InstagramAddress.replace(/^@/, '')}`)
    : undefined;

  return {
    id: makeId(name, city),
    name,
    type,
    address: realAddress(item.Service_Location) ?? realAddress(item.FAddress),
    city,
    region,
    lat: Math.round(lat * 1e6) / 1e6,
    lng: Math.round(lng * 1e6) / 1e6,
    kashrut,
    contact: { ...(phone ? { phone } : {}), ...(website ? { website } : {}), ...(instagram ? { instagram } : {}) },
    features: facets.has('גישה-לנכים') ? ['accessible'] : [],
    description: `${TYPE_LABELS[type]} ב${city}${outdoor ? ', עם אפשרות לאירוע תחת כיפת השמים' : ''}.${capText}`,
    sources: [{ url: item.MID ? `https://www.b144.co.il/b144_sip/${item.MID}/` : source, name: 'b144', accessed: today() }],
    confidence: caps.length && kashrut !== 'unknown' ? 'medium' : 'low',
    status: 'active',
    first_seen: today(),
    last_verified: today(),
    spaces,
  };
}

async function fetchCity(city: string): Promise<{ items: Map<string, B144Item>; facets: Map<string, Set<Facet>> } | null> {
  const items = new Map<string, B144Item>();
  const facets = new Map<string, Set<Facet>>();
  const key = (it: B144Item) => it.MID ?? `${it.Name}|${it.MapX}|${it.MapY}`;
  try {
    for (const it of parseListing(await fetchText(pageUrl(city)))) items.set(key(it), it);
  } catch (e) {
    if ((e as { notFound?: boolean }).notFound) return null;
    throw e;
  }
  for (const f of FACETS) {
    await sleep(DELAY_MS);
    try {
      for (const it of parseListing(await fetchText(pageUrl(city, f)))) {
        const k = key(it);
        if (!items.has(k)) items.set(k, it);
        if (!facets.has(k)) facets.set(k, new Set());
        facets.get(k)!.add(f);
      }
    } catch (e) {
      if (!(e as { notFound?: boolean }).notFound) console.warn(`  ${f}: ${(e as Error).message}`);
    }
  }
  return { items, facets };
}

async function main() {
  const args = process.argv.slice(2);
  const arg = (n: string) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : undefined; };
  const cities = readJson<City[]>(join(DATA, 'cities.json'));
  const statePath = join(DATA, 'scan-state.json');
  const state = readJson<Record<string, unknown> & { b144_cursor?: number; cities_per_night: number }>(statePath);
  // Every b144 city page inside the scan band (Netanya → Beit Kama), north to south; see build-b144-cities.
  const all = readJson<B144City[]>(join(DATA, 'b144-cities.json')).map((c) => ({ region: c.region, city: c.name }));

  let targets: Array<{ region: Region; city: string }>;
  const regions = arg('regions');
  if (arg('city')) targets = all.filter((t) => t.city === arg('city'));
  else if (regions) targets = all.filter((t) => regions.split(',').includes(t.region));
  else {
    const cur = state.b144_cursor ?? 0;
    targets = Array.from({ length: state.cities_per_night }, (_, i) => all[(cur + i) % all.length]);
    state.b144_cursor = (cur + targets.length) % all.length;
  }

  const out = new Map<string, Partial<Venue>>();
  for (const t of targets) {
    const res = await fetchCity(t.city);
    await sleep(DELAY_MS);
    if (!res) { console.log(`${t.city}: no b144 page`); continue; }
    let added = 0;
    for (const [k, it] of res.items) {
      const v = toVenue(it, res.facets.get(k) ?? new Set(), cities, t.region, pageUrl(t.city));
      if (!v) continue;
      if (!inScanBand(v.lat!)) continue; // facet pages also list promoted venues from other parts of the country
      // de-duplicate within the run (same distinctive name within ~500 m)
      const dup = [...out.values()].find(
        (o) => coreName(o.name!) === coreName(v.name!) && Math.abs(o.lat! - v.lat!) < 0.005 && Math.abs(o.lng! - v.lng!) < 0.005,
      );
      if (dup) {
        dup.kashrut = dup.kashrut === 'unknown' ? v.kashrut : dup.kashrut;
        if (!dup.spaces!.length) dup.spaces = v.spaces;
        continue;
      }
      out.set(v.id!, v);
      added++;
    }
    console.log(`${t.city}: ${res.items.size} listings → ${added} venues`);
  }

  mkdirSync(join(ROOT, 'work'), { recursive: true });
  const file = join(ROOT, 'work', `b144-${today()}.json`);
  writeJson(file, [...out.values()]);
  if (!arg('city') && !regions) writeJson(statePath, state);
  console.log(`wrote ${out.size} venues to ${file}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
