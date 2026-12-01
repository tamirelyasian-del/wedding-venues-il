// Prints the venues the nightly scan should enrich next, most useful first:
// priority regions, then missing capacity / kashrut, then oldest verification.
// Usage: npm run next-batch [-- --n 25]
import { loadDb } from './lib';
import { COVERAGE_ORDER } from './regions';
import type { Venue } from '../src/shared/types';

const n = Number(process.argv[process.argv.indexOf('--n') + 1] || 25);
const rank = (v: Venue) =>
  COVERAGE_ORDER.indexOf(v.region) * 10 +
  (v.spaces.length ? 0 : -4) +
  (v.kashrut === 'unknown' ? -2 : 0) +
  (v.confidence === 'low' ? -1 : v.confidence === 'high' ? 3 : 0);

const today = new Date().toISOString().slice(0, 10);
const batch = loadDb()
  .venues.filter((v) => v.status !== 'closed' && !(v.confidence === 'high' && v.last_verified > shiftDays(today, -30)))
  .sort((a, b) => rank(a) - rank(b) || a.last_verified.localeCompare(b.last_verified))
  .slice(0, n);

for (const v of batch) {
  console.log(JSON.stringify({
    id: v.id, name: v.name, city: v.city, region: v.region,
    website: v.contact.website ?? null, phone: v.contact.phone ?? null,
    sources: v.sources.map((s) => s.url),
    missing: [!v.spaces.length && 'capacity', v.kashrut === 'unknown' && 'kashrut', !v.contact.website && 'website', !v.price_range && !v.spaces.some((s) => s.pricing.length) && 'price'].filter(Boolean),
  }));
}

function shiftDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
