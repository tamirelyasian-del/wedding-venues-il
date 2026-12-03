// Picks the venues the nightly scan should enrich next and prints one JSON line per venue.
//   --mode site    venues with their own website (read it with `npm run site-facts`)
//   --mode search  venues without a website (look for their official site with a web search)
//   --n 25         batch size
//   --mark         record tonight's attempt, so venues tried recently go to the back of the queue
// Priority: the couple's regions first (center, south, shfela...), then the most missing facts,
// then the oldest verification. Venues tried recently (site: 14 days, search: 30 days) are skipped.
import { loadDb, today } from './lib';
import { COVERAGE_ORDER } from './regions';
import { loadState, markAttempts, saveState, triedRecently, type ScanState } from './state';
import type { Venue } from '../src/shared/types';

export type Mode = 'site' | 'search';
const SOCIAL = /facebook\.com|instagram\.com|b144websites|index\.co\.il|business\.site|linktr\.ee/i;
const RETRY_DAYS: Record<Mode, number> = { site: 14, search: 30 };

export const hasOwnSite = (v: Venue): boolean => !!v.contact.website && !SOCIAL.test(v.contact.website);

export function missingFacts(v: Venue): string[] {
  return [
    !v.spaces.length && 'capacity',
    v.kashrut === 'unknown' && 'kashrut',
    !v.contact.website && 'website',
    !v.contact.phone && 'phone',
    !v.price_range && !v.spaces.some((s) => s.pricing.length) && 'price',
  ].filter((x): x is string => !!x);
}

export function selectBatch(venues: Venue[], state: ScanState, mode: Mode, n: number, now = today()): Venue[] {
  const fresh = (v: Venue) => v.confidence === 'high' && v.last_verified >= shift(now, -60);
  const rank = (v: Venue) => {
    const region = COVERAGE_ORDER.indexOf(v.region);
    return (region < 0 ? 99 : region) * 10 - missingFacts(v).length;
  };
  return venues
    .filter((v) => v.status !== 'closed' && !fresh(v))
    .filter((v) => (mode === 'site' ? hasOwnSite(v) : !hasOwnSite(v)))
    .filter((v) => !triedRecently(state, mode, v.id, RETRY_DAYS[mode], now))
    .sort((a, b) => rank(a) - rank(b) || a.last_verified.localeCompare(b.last_verified) || a.id.localeCompare(b.id))
    .slice(0, n);
}

function shift(iso: string, days: number): string {
  const d = new Date(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const arg = (k: string) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : undefined; };
  const mode = (arg('mode') ?? 'site') as Mode;
  if (mode !== 'site' && mode !== 'search') { console.error('--mode must be site or search'); process.exit(2); }
  const state = loadState();
  const batch = selectBatch(loadDb().venues, state, mode, Number(arg('n') ?? 25));
  for (const v of batch) {
    console.log(JSON.stringify({
      id: v.id, name: v.name, city: v.city, region: v.region, address: v.address ?? null,
      website: v.contact.website ?? null, phone: v.contact.phone ?? null,
      sources: v.sources.map((s) => s.url), missing: missingFacts(v),
    }));
  }
  if (args.includes('--mark')) {
    markAttempts(state, mode, batch.map((v) => v.id));
    saveState(state);
  }
  if (!batch.length) console.error(`no venues left to try in mode "${mode}" — the queue resets as retry windows pass`);
}
