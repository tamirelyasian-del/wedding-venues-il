// Turns venues found by web search into incoming records: geocodes them, keeps those inside the scan
// band, skips ones already on the map or removed, and fills the required fields.
// Input (written by the nightly scan): work/web-<date>.json, a JSON array of
//   { name, city, address?, website?, phone?, source_url, source_name }
// Usage: npm run web-candidates -- work/web-2026-12-21.json
// Output: work/web-incoming-<date>.json — ready for `npm run merge`.
import { join } from 'node:path';
import { DATA, ROOT, loadDb, readJson, sleep, today, writeJson } from './lib';
import { geocode } from './geocode';
import { loadRemoved } from './merge';
import { inScanBand, nearestCity, type City } from './regions';
import {
  cleanName, coreName, guessType, isDirectoryUrl, isNonVenueName, isSuspiciousUrl, makeId, normalizeUrl,
} from '../src/shared/extract';
import { TYPE_LABELS } from '../src/shared/labels';
import { normalizeHebrew } from '../src/shared/search';
import type { Venue } from '../src/shared/types';

interface Candidate { name: string; city: string; address?: string; website?: string; phone?: string; source_url: string; source_name: string }

const sameCity = (a: string, b: string) => {
  const x = normalizeHebrew(a.replace(/[־–-]/g, ' '));
  const y = normalizeHebrew(b.replace(/[־–-]/g, ' '));
  return x.includes(y) || y.includes(x);
};

async function main() {
  const file = process.argv[2];
  if (!file) { console.error('usage: npm run web-candidates -- work/web-<date>.json'); process.exit(2); }
  const cands = readJson<Candidate[]>(file);
  const cities = readJson<City[]>(join(DATA, 'cities.json'));
  const venues = loadDb().venues;
  const removed = loadRemoved();
  const out: Partial<Venue>[] = [];
  const skipped: string[] = [];

  for (const c of cands) {
    const name = cleanName(c.name ?? '');
    const sourceUrl = normalizeUrl(c.source_url);
    if (!name || !c.city || !sourceUrl) { skipped.push(`${c.name}: missing name/city/source`); continue; }
    if (isNonVenueName(name)) { skipped.push(`${name}: not a venue name`); continue; }
    const core = coreName(name);
    const known = (n: string, city: string) => sameCity(city, c.city) && (normalizeHebrew(n) === normalizeHebrew(name) || (core.length >= 3 && coreName(n) === core));
    if (venues.some((v) => known(v.name, v.city))) { skipped.push(`${name}: already on the map`); continue; }
    if (removed.some((r) => known(r.name, r.city))) { skipped.push(`${name}: removed earlier`); continue; }

    let hit = null;
    let precise = true;
    for (const q of [c.address && `${c.address}, ${c.city}`, `${name}, ${c.city}`]) {
      if (!q) continue;
      hit = await geocode(q, 'il,ps').catch(() => null);
      await sleep(1100);
      if (hit) break;
    }
    if (!hit) {
      hit = await geocode(`${c.city}, ישראל`, 'il,ps').catch(() => null);
      await sleep(1100);
      precise = false;
    }
    if (!hit) { skipped.push(`${name}: could not locate ${c.city}`); continue; }
    if (!inScanBand(hit.lat)) { skipped.push(`${name}: outside the Netanya–Beit Kama band`); continue; }
    const near = nearestCity(cities, hit.lat, hit.lng, 40);
    if (!near) { skipped.push(`${name}: not near any known city`); continue; }

    const web = normalizeUrl(c.website);
    const site = web && !isSuspiciousUrl(web) && !isDirectoryUrl(web) ? web : undefined;
    const type = guessType(name);
    out.push({
      id: makeId(name, c.city),
      name,
      type,
      address: c.address,
      city: c.city,
      region: near.region,
      lat: Math.round(hit.lat * 1e6) / 1e6,
      lng: Math.round(hit.lng * 1e6) / 1e6,
      kashrut: 'unknown',
      contact: { ...(site ? { website: site } : {}), ...(c.phone ? { phone: c.phone } : {}) },
      features: [],
      description: `${TYPE_LABELS[type]} ב${c.city}.${precise ? '' : ' המיקום במפה משוער (מרכז היישוב).'}`,
      sources: [{ url: sourceUrl, name: c.source_name || new URL(sourceUrl).hostname, accessed: today() }],
      confidence: 'low',
      status: 'active',
      first_seen: today(),
      last_verified: today(),
      spaces: [],
    });
  }
  const outFile = join(ROOT, 'work', `web-incoming-${today()}.json`);
  writeJson(outFile, out);
  for (const s of skipped) console.log(`skip: ${s}`);
  console.log(`${cands.length} candidates → ${out.length} new venues → ${outFile}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
