// Merges scan results into data/venues.json without clobbering hand-made fixes.
// Usage: npm run merge -- work/incoming-2026-12-01.json [more.json ...]
// Each input file is a JSON array of (partial) venues. Matching order: id, google_place_id, name+city.
import { VENUES_PATH, loadDb, readJson, today, writeJson } from './lib';
import { normalizeHebrew } from '../src/shared/search';
import { coreName, distanceKm } from '../src/shared/extract';
import type { PriceRow, Space, Venue, VenueDb } from '../src/shared/types';

type Incoming = Partial<Venue> & { name: string; city: string };

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);

const isLocked = (locked: string[], path: string) =>
  locked.some((l) => path === l || path.startsWith(l + '.'));

function mergePricing(old: PriceRow[], inc: PriceRow[]): PriceRow[] {
  const out = [...old];
  for (const r of inc) {
    const i = out.findIndex((o) => o.day === r.day && o.season === r.season);
    if (i < 0) out.push(r);
    else if (r.date >= out[i].date) out[i] = r;
  }
  return out;
}

function mergeSpaces(old: Space[], inc: Space[], locked: string[]): Space[] {
  const out = old.map((s) => ({ ...s }));
  for (const s of inc) {
    const i = out.findIndex((o) => o.id === s.id);
    if (i < 0) { out.push(s); continue; }
    const base = `spaces.${s.id}`;
    const cur = out[i];
    for (const [k, val] of Object.entries(s) as [keyof Space, unknown][]) {
      if (val === undefined || isLocked(locked, `${base}.${k}`)) continue;
      if (k === 'pricing') cur.pricing = mergePricing(cur.pricing, val as PriceRow[]);
      else if (k === 'features') cur.features = [...new Set([...cur.features, ...(val as Space['features'])])];
      else (cur as unknown as Record<string, unknown>)[k] = val;
    }
  }
  return out;
}

export function mergeVenue(old: Venue, inc: Incoming): Venue {
  const locked = old.locked ?? [];
  const out: Venue = structuredClone(old);
  const rec = out as unknown as Record<string, unknown>;
  for (const [k, val] of Object.entries(inc)) {
    if (val === undefined || k === 'id' || k === 'first_seen' || k === 'locked') continue;
    if (isLocked(locked, k)) continue;
    if (k === 'spaces') {
      const incSpaces = val as Space[];
      // A high-confidence read of the venue's own site describes all its halls: drop guesses from index
      // sites that it does not mention (unless corrected by hand).
      const base = inc.confidence === 'high' && incSpaces.length
        ? out.spaces.filter((s) => incSpaces.some((x) => x.id === s.id) || isLocked(locked, `spaces.${s.id}`))
        : out.spaces;
      out.spaces = mergeSpaces(base, incSpaces, locked);
    }
    else if (k === 'sources') {
      const urls = new Set(out.sources.map((s) => s.url));
      for (const s of val as Venue['sources']) if (!urls.has(s.url)) out.sources.push(s);
    } else if (k === 'features') {
      out.features = [...new Set([...out.features, ...(val as Venue['features'])])];
    } else if (isObj(val) && isObj(rec[k])) {
      const target = rec[k] as Record<string, unknown>;
      for (const [sk, sv] of Object.entries(val)) {
        if (sv !== undefined && !isLocked(locked, `${k}.${sk}`)) target[sk] = sv;
      }
    } else rec[k] = val;
  }
  out.last_verified = inc.last_verified ?? today();
  return out;
}

export function findMatch(venues: Venue[], inc: Incoming): number {
  if (inc.id) {
    const i = venues.findIndex((v) => v.id === inc.id);
    if (i >= 0) return i;
  }
  if (inc.google_place_id) {
    const i = venues.findIndex((v) => v.google_place_id === inc.google_place_id);
    if (i >= 0) return i;
  }
  const key = normalizeHebrew(inc.name) + '|' + normalizeHebrew(inc.city);
  const exact = venues.findIndex((v) => normalizeHebrew(v.name) + '|' + normalizeHebrew(v.city) === key);
  if (exact >= 0 || inc.lat == null || inc.lng == null) return exact;
  // Same distinctive name within ~600 m (e.g. "אולמי ויטראז'" vs "ויטראז' מרכז אירועים").
  const core = coreName(inc.name);
  if (core.length < 3) return -1;
  return venues.findIndex((v) => {
    const c = coreName(v.name);
    return c.length >= 3 && (c === core || c.includes(core) || core.includes(c)) &&
      distanceKm(v, { lat: inc.lat!, lng: inc.lng! }) < 0.6;
  });
}

export function mergeInto(db: VenueDb, incoming: Incoming[]): { added: string[]; updated: string[] } {
  const added: string[] = [];
  const updated: string[] = [];
  for (const inc of incoming) {
    const i = findMatch(db.venues, inc);
    if (i >= 0) {
      db.venues[i] = mergeVenue(db.venues[i], inc);
      updated.push(db.venues[i].id);
    } else {
      const v = { first_seen: today(), last_verified: today(), status: 'active', ...inc } as Venue;
      db.venues.push(v);
      added.push(v.id);
    }
  }
  db.venues.sort((a, b) => a.region.localeCompare(b.region) || a.name.localeCompare(b.name, 'he'));
  db.updated = new Date().toISOString();
  return { added, updated };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.error('usage: npm run merge -- <incoming.json> [...]');
    process.exit(2);
  }
  const db = loadDb();
  const incoming = files.flatMap((f) => readJson<Incoming[]>(f));
  const { added, updated } = mergeInto(db, incoming);
  writeJson(VENUES_PATH, db);
  console.log(`added ${added.length}: ${added.join(', ') || '-'}`);
  console.log(`updated ${updated.length}: ${updated.join(', ') || '-'}`);
  console.log('Now run: npm run validate');
}
