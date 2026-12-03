// Validates data/venues.json: JSON schema + consistency checks.
// Usage: npm run validate [-- path/to/venues.json]
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { join } from 'node:path';
import { DATA, VENUES_PATH, readJson } from './lib';
import { normalizeHebrew } from '../src/shared/search';
import { isSuspiciousUrl } from '../src/shared/extract';
import type { VenueDb } from '../src/shared/types';

export function validateDb(db: unknown): string[] {
  const errors: string[] = [];
  const ajv = new Ajv({ allErrors: true });
  addFormats(ajv);
  const check = ajv.compile(readJson(join(DATA, 'schema.json')));
  if (!check(db)) {
    for (const e of check.errors ?? []) errors.push(`schema ${e.instancePath || '/'}: ${e.message}`);
    return errors;
  }
  const { venues } = db as VenueDb;
  const ids = new Set<string>();
  const placeIds = new Map<string, string>();
  const nameCity = new Map<string, string>();
  for (const v of venues) {
    const at = `${v.id} (${v.name})`;
    if (ids.has(v.id)) errors.push(`${at}: duplicate id`);
    ids.add(v.id);
    if (v.google_place_id) {
      const other = placeIds.get(v.google_place_id);
      if (other) errors.push(`${at}: same google_place_id as ${other}`);
      placeIds.set(v.google_place_id, v.id);
    }
    const key = normalizeHebrew(v.name) + '|' + normalizeHebrew(v.city);
    const dup = nameCity.get(key);
    if (dup) errors.push(`${at}: looks like a duplicate of ${dup} (same name and city)`);
    nameCity.set(key, v.id);
    if (v.last_verified < v.first_seen) errors.push(`${at}: last_verified before first_seen`);
    for (const [k, u] of Object.entries(v.contact)) {
      if (k !== 'phone' && k !== 'email' && u && isSuspiciousUrl(u)) errors.push(`${at}: suspicious ${k} link ${u}`);
    }
    if (v.price_range && v.price_range.min > v.price_range.max) errors.push(`${at}: price_range min > max`);
    const spaceIds = new Set<string>();
    for (const s of v.spaces) {
      if (spaceIds.has(s.id)) errors.push(`${at}: duplicate space id ${s.id}`);
      spaceIds.add(s.id);
      if ((s.capacity_min ?? 0) > s.capacity_max) errors.push(`${at}/${s.id}: capacity_min > capacity_max`);
      const seen = new Set<string>();
      for (const r of s.pricing) {
        const k = r.day + '/' + r.season;
        if (seen.has(k)) errors.push(`${at}/${s.id}: two price rows for ${k}`);
        seen.add(k);
      }
    }
  }
  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const path = process.argv[2] ?? VENUES_PATH;
  const db = readJson<VenueDb>(path);
  const errors = validateDb(db);
  if (errors.length) {
    console.error(`✗ ${errors.length} problem(s) in ${path}:`);
    for (const e of errors) console.error('  - ' + e);
    process.exit(1);
  }
  console.log(`✓ ${db.venues.length} venues, ${db.venues.reduce((n, v) => n + v.spaces.length, 0)} spaces — valid`);
}
