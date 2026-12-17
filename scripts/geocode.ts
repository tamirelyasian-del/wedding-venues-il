// Fills lat/lng for incoming venues from their address via OpenStreetMap Nominatim
// (1 request/second, per Nominatim's usage policy).
// Usage: npm run geocode -- work/incoming.json   (edits the file in place)
import { USER_AGENT, readJson, sleep, writeJson } from './lib';

interface Item { name: string; address?: string; city: string; lat?: number; lng?: number }

export async function geocode(query: string, countrycodes = 'il'): Promise<{ lat: number; lng: number } | null> {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.search = new URLSearchParams({ q: query, format: 'jsonv2', countrycodes, limit: '1', 'accept-language': 'he' }).toString();
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);
  const hits = (await res.json()) as Array<{ lat: string; lon: string }>;
  return hits[0] ? { lat: Number(hits[0].lat), lng: Number(hits[0].lon) } : null;
}

async function main() {
  const file = process.argv[2];
  if (!file) { console.error('usage: npm run geocode -- <file.json>'); process.exit(2); }
  const items = readJson<Item[]>(file);
  let filled = 0;
  for (const it of items) {
    if (it.lat != null && it.lng != null) continue;
    for (const q of [it.address && `${it.address}, ${it.city}`, `${it.name}, ${it.city}`, it.city]) {
      if (!q) continue;
      const hit = await geocode(q);
      await sleep(1100);
      if (hit) { Object.assign(it, hit); filled++; break; }
    }
    if (it.lat == null) console.warn(`could not geocode: ${it.name} (${it.city})`);
  }
  writeJson(file, items);
  console.log(`geocoded ${filled} item(s)`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
