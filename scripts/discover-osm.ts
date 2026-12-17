// Discovers event venues in Israel from OpenStreetMap (Overpass API), with coordinates.
// Venues outside Israel (by Nominatim reverse geocoding) are dropped unless named in Hebrew.
// Usage: npm run discover:osm [-- --region center] [-- --limit 50]
// Output: work/osm-<date>.json — incoming venues, ready for `npm run merge`.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DATA, ROOT, USER_AGENT, loadDb, readJson, sleep, today, writeJson } from './lib';
import { SCAN_BAND, inScanBand, nearestCity, type City } from './regions';
import { cleanName, coreName, distanceKm, guessType, isSuspiciousUrl, makeId } from '../src/shared/extract';
import { TYPE_LABELS } from '../src/shared/labels';
import type { Space, Venue } from '../src/shared/types';

const MIRRORS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const BBOX = `${SCAN_BAND.south},34.2,${SCAN_BAND.north},35.7`; // the couple's search area only
const QUERIES = [
  `[out:json][timeout:180];(nwr[amenity=events_venue](${BBOX});nwr[amenity=wedding_hall](${BBOX});nwr[building=wedding_hall](${BBOX}););out center tags;`,
  `[out:json][timeout:180];nwr[name~"אולם אירועים|אולמי |גן אירועים|גני אירועים|מתחם אירועים|ארועים"](${BBOX});out center tags;`,
];
const NOT_VENUES = new Set(['university', 'place_of_worship', 'school', 'college', 'retail', 'conference_centre']);

interface OsmEl {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags: Record<string, string>;
}

async function overpass(query: string): Promise<OsmEl[]> {
  for (const url of MIRRORS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'User-Agent': USER_AGENT, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(200_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return ((await res.json()) as { elements: OsmEl[] }).elements;
    } catch (e) {
      console.warn(`overpass mirror failed (${new URL(url).host}): ${(e as Error).message}`);
    }
  }
  throw new Error('all Overpass mirrors failed');
}

async function reverse(lat: number, lng: number): Promise<{ country?: string; city?: string; road?: string; house?: string }> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=he&lat=${lat}&lon=${lng}`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) return {};
  const a = ((await res.json()) as { address?: Record<string, string> }).address ?? {};
  return {
    country: a.country_code,
    city: a.city ?? a.town ?? a.village ?? a.municipality ?? a.suburb,
    road: a.road,
    house: a.house_number,
  };
}

const hasHebrew = (s: string) => /[א-ת]/.test(s);

async function main() {
  const args = process.argv.slice(2);
  const arg = (n: string) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : undefined; };
  const cities = readJson<City[]>(join(DATA, 'cities.json'));
  const db = loadDb();

  const els = new Map<string, OsmEl>();
  for (const q of QUERIES) {
    for (const el of await overpass(q)) els.set(`${el.type}/${el.id}`, el);
    await sleep(2000);
  }

  const out: Partial<Venue>[] = [];
  let skipped = 0;
  const limit = Number(arg('limit') ?? Infinity);
  for (const [key, el] of els) {
    if (out.length >= limit) break;
    const t = el.tags;
    const rawName = t['name:he'] ?? t.name;
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (!rawName || lat == null || lng == null) { skipped++; continue; }
    if (!inScanBand(lat)) { skipped++; continue; }
    if (NOT_VENUES.has(t.amenity) || NOT_VENUES.has(t.building) || t.highway || /הרצאה|תפילה|^דרך /.test(rawName)) { skipped++; continue; }

    const near = nearestCity(cities, lat, lng, 40);
    if (arg('region') && near?.region !== arg('region')) continue;
    const name = cleanName(rawName);

    // Already in the database (same distinctive name nearby)? Skip the reverse lookup.
    const core = coreName(name);
    if (db.venues.some((v) => coreName(v.name) === core && distanceKm(v, { lat, lng }) < 0.6)) { skipped++; continue; }

    const rev = await reverse(lat, lng);
    await sleep(1100);
    // Non-Hebrew names are kept only when Nominatim confirms the point is in Israel.
    if (rev.country !== 'il' && !hasHebrew(name)) { skipped++; continue; }
    if (!near) { skipped++; continue; }

    const city = t['addr:city'] && hasHebrew(t['addr:city']) ? t['addr:city'] : rev.city ?? near.name;
    const type = guessType(name);
    const street = t['addr:street'] ?? rev.road;
    const house = t['addr:housenumber'] ?? rev.house;
    const capacity = Number(t.capacity);
    const spaces: Space[] = capacity >= 20 && capacity <= 3000
      ? [{ id: 'main', name: type === 'garden' ? 'הגן' : 'האולם', kind: type === 'garden' ? 'outdoor' : 'indoor', capacity_max: capacity, features: [], pricing: [] }]
      : [];
    const website = t.website ?? t['contact:website'];
    const phone = t.phone ?? t['contact:phone'];
    let site: string | undefined;
    try { site = website ? new URL(/^https?:/.test(website) ? website : `https://${website}`).href : undefined; } catch { /* ignore */ }
    if (site && isSuspiciousUrl(site)) site = undefined;

    out.push({
      id: makeId(name, city),
      name,
      type,
      address: street ? `${street}${house ? ' ' + house : ''}` : undefined,
      city,
      region: near.region,
      lat: Math.round(lat * 1e6) / 1e6,
      lng: Math.round(lng * 1e6) / 1e6,
      kashrut: t['diet:kosher'] === 'yes' ? 'rabbanut' : t['diet:kosher'] === 'no' ? 'none' : 'unknown',
      contact: { ...(phone ? { phone } : {}), ...(site ? { website: site } : {}) },
      features: t.wheelchair === 'yes' ? ['accessible'] : [],
      description: `${TYPE_LABELS[type]} ב${city}.`,
      sources: [{ url: `https://www.openstreetmap.org/${key}`, name: 'OpenStreetMap', accessed: today() }],
      confidence: 'low',
      status: 'active',
      first_seen: today(),
      last_verified: today(),
      spaces,
    });
  }

  mkdirSync(join(ROOT, 'work'), { recursive: true });
  const file = join(ROOT, 'work', `osm-${today()}.json`);
  writeJson(file, out);
  console.log(`${els.size} OSM elements → ${out.length} venues (${skipped} skipped) → ${file}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
