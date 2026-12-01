// Finds venue candidates with Google Places Text Search (New) for the next cities in rotation.
// The API key is injected by the environment's network proxy (or GOOGLE_MAPS_API_KEY locally).
// Output: work/candidates-<date>.json — only candidates not already in the database.
// Usage: npm run discover [-- --cities 6] [-- --city "באר שבע"]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DATA, ROOT, loadDb, readJson, sleep, today, writeJson } from './lib';
import { COVERAGE_ORDER, REGION_CITIES, SEARCH_TERMS } from './regions';
import { normalizeHebrew } from '../src/shared/search';
import type { Region } from '../src/shared/types';

interface PlaceResult {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  websiteUri?: string;
  nationalPhoneNumber?: string;
  location?: { latitude: number; longitude: number };
  businessStatus?: string;
  types?: string[];
}

export interface Candidate {
  google_place_id: string;
  name: string;
  address?: string;
  website?: string;
  phone?: string;
  lat?: number;
  lng?: number;
  region: Region;
  query_city: string;
  business_status?: string;
}

const FIELDS = [
  'places.id', 'places.displayName', 'places.formattedAddress', 'places.websiteUri',
  'places.nationalPhoneNumber', 'places.location', 'places.businessStatus', 'places.types', 'nextPageToken',
].join(',');

async function searchText(textQuery: string, pageToken?: string): Promise<{ places: PlaceResult[]; next?: string }> {
  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // The proxy replaces this placeholder with the real key.
      'X-Goog-Api-Key': process.env.GOOGLE_MAPS_API_KEY ?? 'proxy-injected',
      'X-Goog-FieldMask': FIELDS,
    },
    body: JSON.stringify({ textQuery, languageCode: 'he', regionCode: 'IL', pageSize: 20, pageToken }),
  });
  if (!res.ok) throw new Error(`Places API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const body = (await res.json()) as { places?: PlaceResult[]; nextPageToken?: string };
  return { places: body.places ?? [], next: body.nextPageToken };
}

function rotation(): Array<{ region: Region; city: string }> {
  return COVERAGE_ORDER.flatMap((region) => REGION_CITIES[region].map((city) => ({ region, city })));
}

async function main() {
  const args = process.argv.slice(2);
  const arg = (name: string) => {
    const i = args.indexOf('--' + name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const statePath = join(DATA, 'scan-state.json');
  const state = readJson<{ cursor: number; cities_per_night: number; last_run: string | null; history: unknown[] }>(statePath);
  const all = rotation();

  let targets: Array<{ region: Region; city: string }>;
  const oneCity = arg('city');
  if (oneCity) {
    const hit = all.find((t) => t.city === oneCity);
    if (!hit) throw new Error(`unknown city ${oneCity}; add it to scripts/regions.ts`);
    targets = [hit];
  } else {
    const n = Number(arg('cities') ?? state.cities_per_night);
    targets = Array.from({ length: n }, (_, i) => all[(state.cursor + i) % all.length]);
  }

  const db = loadDb();
  const known = new Set(db.venues.flatMap((v) => [v.google_place_id ?? '', normalizeHebrew(v.name)]));
  const found = new Map<string, Candidate>();

  for (const t of targets) {
    for (const term of SEARCH_TERMS) {
      let token: string | undefined;
      for (let page = 0; page < 3; page++) {
        const { places, next } = await searchText(`${term} ב${t.city}`, token);
        for (const p of places) {
          const name = p.displayName?.text ?? '';
          if (!name || p.businessStatus === 'CLOSED_PERMANENTLY') continue;
          if (known.has(p.id) || known.has(normalizeHebrew(name)) || found.has(p.id)) continue;
          found.set(p.id, {
            google_place_id: p.id, name, address: p.formattedAddress, website: p.websiteUri,
            phone: p.nationalPhoneNumber, lat: p.location?.latitude, lng: p.location?.longitude,
            region: t.region, query_city: t.city, business_status: p.businessStatus,
          });
        }
        if (!next) break;
        token = next;
        await sleep(1500); // next page token needs a moment to become valid
      }
    }
    console.log(`${t.city}: ${found.size} new candidates so far`);
  }

  mkdirSync(join(ROOT, 'work'), { recursive: true });
  const out = join(ROOT, 'work', `candidates-${today()}.json`);
  writeJson(out, [...found.values()]);
  if (!oneCity) {
    state.cursor = (state.cursor + targets.length) % all.length;
    state.last_run = new Date().toISOString();
    state.history = [...state.history, { date: today(), cities: targets.map((t) => t.city), candidates: found.size }].slice(-60);
    writeJson(statePath, state);
  }
  console.log(`wrote ${found.size} candidates to ${out}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
