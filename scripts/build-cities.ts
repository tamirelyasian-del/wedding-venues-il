// Geocodes the anchor cities in scripts/regions.ts into data/cities.json (run once, or after adding cities).
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DATA, readJson, writeJson } from './lib';
import { geocode } from './geocode';
import { REGION_CITIES, type City } from './regions';
import type { Region } from '../src/shared/types';
import { sleep } from './lib';

const path = join(DATA, 'cities.json');
const known: City[] = existsSync(path) ? readJson<City[]>(path) : [];
const have = new Set(known.map((c) => c.name));

for (const [region, cities] of Object.entries(REGION_CITIES) as [Region, string[]][]) {
  for (const name of cities) {
    if (have.has(name)) continue;
    const hit = await geocode(`${name}, ישראל`);
    await sleep(1100);
    if (!hit) { console.warn('not found:', name); continue; }
    known.push({ name, region, ...hit });
    have.add(name);
    console.log(`${name}: ${hit.lat.toFixed(4)}, ${hit.lng.toFixed(4)}`);
  }
}
writeJson(path, known);
console.log(`${known.length} cities in ${path}`);
