// Builds data/b144-cities.json: every city that has a b144 "אולמות וגני אירועים" page inside the scan band
// (Netanya → Beit Kama), taken from b144's area pages, geocoded with Nominatim and tagged with a region.
// The nightly b144 discovery rotates through this list. Re-run when the band or b144's areas change.
// Usage: npm run b144-cities
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DATA, fetchText, readJson, sleep, writeJson } from './lib';
import { geocode } from './geocode';
import { inScanBand, nearestCity, type B144City, type City } from './regions';

const BASE = 'https://www.b144.co.il/אולמות-וגני-אירועים/';
/** b144 area pages that overlap the scan band. */
const AREAS = [
  'אזור-השרון', 'אזור-תל-אביב-והמרכז', 'אזור-ראש-העין-הסביבה-והשומרון', 'אזור-מודיעין-והשפלה',
  'אזור-ירושלים-והסביבה', 'אזור-אשדוד-והסביבה', 'אזור-אשקלון-הנגב-המערבי-והסביבה', 'אזור-באר-שבע-והנגב',
];
/** Links on those pages that are filters or articles, not cities. */
const NOT_CITY = new Set([
  'אולם-לשבת-חתן', 'אירועים-קטנים', 'בשרי', 'חלבי', 'גישה-לנכים', 'כנסים', 'כשר', 'כשר-למהדרין', 'עיצוב-אירועים',
  'שירותי-הגברה', 'שירותי-תאורה', 'תחת-כיפת-השמים', 'גני-אירועים-אירועי-קיץ', 'נמל-תעופה-לוד-בן-גוריון',
]);

export function citySlugs(html: string): string[] {
  const out = new Set<string>();
  for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
    let u: string;
    try { u = decodeURIComponent(href); } catch { continue; }
    const m = u.match(/\/אולמות-וגני-אירועים\/([^/?#]+)\/?$/);
    if (!m) continue;
    const slug = m[1];
    if (NOT_CITY.has(slug) || slug.startsWith('אזור-') || slug.split('-').length > 5) continue; // long slugs are articles
    out.add(slug);
  }
  return [...out];
}

async function geocodeWithRetry(q: string): Promise<{ lat: number; lng: number } | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await geocode(q, 'il,ps');
    } catch (e) {
      console.warn(`  geocode retry (${(e as Error).message})`);
      await sleep(5000 * (attempt + 1));
    }
  }
  return null;
}

async function main() {
  const path = join(DATA, 'b144-cities.json');
  const anchors = readJson<City[]>(join(DATA, 'cities.json'));
  const known = new Map((existsSync(path) ? readJson<B144City[]>(path) : []).map((c) => [c.slug, c]));
  const slugs = new Set<string>();
  for (const area of AREAS) {
    try {
      const found = citySlugs(await fetchText(encodeURI(`${BASE}${area}/`)));
      found.forEach((s) => slugs.add(s));
      console.log(`${area}: ${found.length} cities`);
    } catch (e) {
      console.warn(`${area}: ${(e as Error).message}`);
    }
    await sleep(1500);
  }

  const out: B144City[] = [];
  let outside = 0;
  for (const slug of [...slugs].sort((a, b) => a.localeCompare(b, 'he'))) {
    let c = known.get(slug);
    if (!c) {
      const name = slug.replace(/-/g, ' ');
      const anchor = anchors.find((a) => a.name === name);
      // Localities in Judea and Samaria are coded "ps" in OpenStreetMap, so both codes are allowed.
      const hit = anchor ?? (await geocodeWithRetry(`${name}, ישראל`));
      if (!anchor) await sleep(1100);
      if (!hit) { console.warn(`not found: ${name}`); continue; }
      const region = nearestCity(anchors, hit.lat, hit.lng, 60)?.region ?? 'center';
      c = { name, slug, region, lat: Math.round(hit.lat * 1e4) / 1e4, lng: Math.round(hit.lng * 1e4) / 1e4 };
    }
    if (inScanBand(c.lat)) out.push(c);
    else outside++;
  }
  // north → south, so each night covers neighbouring towns
  out.sort((a, b) => b.lat - a.lat);
  writeJson(path, out);
  console.log(`${out.length} cities inside the band (${outside} outside) → ${path}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
