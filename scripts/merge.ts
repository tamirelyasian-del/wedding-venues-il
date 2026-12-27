// Merges scan results into data/venues.json without clobbering hand-made fixes.
// Usage: npm run merge -- work/incoming-2026-12-01.json [more.json ...]
// Each input file is a JSON array of (partial) venues. Matching order: id, google_place_id, name+city.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DATA, VENUES_PATH, loadDb, readJson, today, writeJson } from './lib';
import { normalizeHebrew } from '../src/shared/search';
import { coreName, distanceKm, normalizeUrl } from '../src/shared/extract';
import type { PriceRow, Space, Venue, VenueDb } from '../src/shared/types';

type Incoming = Partial<Venue> & { name: string; city: string };

/** A venue removed from the map by hand: a duplicate of another venue, or not a venue at all. */
export type Removed = { id: string; name: string; city: string; duplicate_of?: string; reason: string };
export const REMOVED_PATH = join(DATA, 'removed.json');
export const loadRemoved = (): Removed[] => (existsSync(REMOVED_PATH) ? readJson<Removed[]>(REMOVED_PATH) : []);

/** Routes scan results for a removed venue: to the venue it duplicates, or nowhere (null). */
export function routeRemoved(inc: Incoming, removed: Removed[]): Incoming | null {
  const key = normalizeHebrew(inc.name) + '|' + normalizeHebrew(inc.city);
  const r = removed.find((x) => x.id === inc.id || normalizeHebrew(x.name) + '|' + normalizeHebrew(x.city) === key);
  if (!r) return inc;
  if (!r.duplicate_of) return null;
  // Only facts carry over; the kept venue keeps its own id, name and location.
  const { name: _n, city: _c, lat: _la, lng: _ln, address: _a, google_place_id: _g, ...rest } = inc;
  return { ...rest, id: r.duplicate_of, name: '', city: '' };
}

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

const CONF_RANK = { low: 0, medium: 1, high: 2 } as const;
/** Values that carry no information and must never replace a known value. */
const isEmpty = (v: unknown) =>
  v === undefined || v === null || v === '' || v === 'unknown' || (Array.isArray(v) && v.length === 0);

/**
 * Merges an incoming (partial) record into an existing venue.
 * - Fields listed in `locked` (manual corrections) are never touched.
 * - Empty / "unknown" values never replace known ones.
 * - Incoming data that is LESS reliable than the stored record (e.g. an index-site rediscovery of a
 *   venue verified on its own site) only fills gaps: it adds sources, missing fields, missing contact
 *   details and halls when none are known, but never overwrites, never lowers confidence, and does not
 *   move `last_verified`.
 */
export function mergeVenue(old: Venue, inc: Incoming): Venue {
  const locked = old.locked ?? [];
  const out: Venue = structuredClone(old);
  const rec = out as unknown as Record<string, unknown>;
  const incConf = inc.confidence ?? 'low';
  const fillOnly = CONF_RANK[incConf] < CONF_RANK[old.confidence];

  for (const [k, val] of Object.entries(inc)) {
    if (isEmpty(val) || k === 'id' || k === 'first_seen' || k === 'locked' || k === 'last_verified') continue;
    if (isLocked(locked, k)) continue;
    if (k === 'confidence') {
      if (CONF_RANK[val as Venue['confidence']] > CONF_RANK[out.confidence]) out.confidence = val as Venue['confidence'];
      continue;
    }
    if (k === 'sources') {
      const urls = new Set(out.sources.map((s) => s.url));
      for (const s of val as Venue['sources']) if (!urls.has(s.url)) out.sources.push(s);
      continue;
    }
    if (k === 'features') {
      out.features = [...new Set([...out.features, ...(val as Venue['features'])])];
      continue;
    }
    if (k === 'spaces') {
      const incSpaces = val as Space[];
      if (fillOnly) {
        if (!out.spaces.length) out.spaces = incSpaces;
        continue;
      }
      // A high-confidence read of the venue's own site describes all its halls: drop guesses from index
      // sites that it does not mention (unless corrected by hand).
      const base = incConf === 'high'
        ? out.spaces.filter((s) => incSpaces.some((x) => x.id === s.id) || isLocked(locked, `spaces.${s.id}`))
        : out.spaces;
      out.spaces = mergeSpaces(base, incSpaces, locked);
      continue;
    }
    if (isObj(val)) {
      if (!isObj(rec[k])) { if (!fillOnly || isEmpty(rec[k])) rec[k] = val; continue; }
      const target = rec[k] as Record<string, unknown>;
      for (const [sk, sv] of Object.entries(val)) {
        if (isEmpty(sv) || isLocked(locked, `${k}.${sk}`)) continue;
        if (!fillOnly || isEmpty(target[sk])) target[sk] = sv;
      }
      continue;
    }
    if (!fillOnly || isEmpty(rec[k])) rec[k] = val;
  }
  if (!fillOnly) out.last_verified = inc.last_verified ?? today();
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

/**
 * Puts every link of an incoming record in the form the schema accepts (Hebrew paths percent-encoded),
 * whichever scan step produced it. A source whose link can't be read is dropped; so is such a contact link.
 */
export function cleanUrls(inc: Incoming): Incoming {
  const out = { ...inc };
  if (out.sources) {
    out.sources = out.sources.flatMap((s) => {
      const url = normalizeUrl(s.url);
      return url ? [{ ...s, url }] : [];
    });
  }
  if (out.contact) {
    const contact = { ...out.contact };
    for (const k of ['website', 'instagram', 'facebook'] as const) {
      if (contact[k] === undefined) continue;
      const url = normalizeUrl(contact[k]);
      if (url) contact[k] = url;
      else delete contact[k];
    }
    out.contact = contact;
  }
  return out;
}

export function mergeInto(db: VenueDb, incoming: Incoming[], removed: Removed[] = []): { added: string[]; updated: string[] } {
  const added: string[] = [];
  const updated: string[] = [];
  for (const raw of incoming) {
    const inc = routeRemoved(cleanUrls(raw), removed);
    if (!inc) continue;
    const i = findMatch(db.venues, inc);
    if (i < 0 && !inc.name) continue; // duplicate_of points at a venue that is gone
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
  const { added, updated } = mergeInto(db, incoming, loadRemoved());
  writeJson(VENUES_PATH, db);
  console.log(`added ${added.length}: ${added.join(', ') || '-'}`);
  console.log(`updated ${updated.length}: ${updated.join(', ') || '-'}`);
  console.log('Now run: npm run validate');
}
