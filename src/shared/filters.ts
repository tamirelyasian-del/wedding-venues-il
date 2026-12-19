// Pure filtering + URL (de)serialization, shared by the site and the tests.
import { estimateVenueCost, type EventInput } from './calc';
import { KASHRUT_RANK } from './labels';
import { matchesQuery } from './search';
import type {
  Day, Kashrut, Region, Season, SpaceFeature, Venue, VenueFeature, VenueType,
} from './types';

export type SortKey = 'score' | 'price' | 'capacity' | 'name';

export interface Filters {
  q: string;
  types: VenueType[];
  regions: Region[];
  guests: number | null;
  kashrutMin: Kashrut | null;
  /** Max estimated cost per guest. */
  maxPerGuest: number | null;
  /** Max estimated total for the event. */
  budget: number | null;
  venueFeatures: VenueFeature[];
  spaceFeatures: SpaceFeature[];
  day: Exclude<Day, 'any'>;
  season: Exclude<Season, 'any'>;
  /** Hide venues with no price info when a price filter is active. */
  onlyPriced: boolean;
  /** Hide venues whose capacity is not known yet. */
  onlyKnownCapacity: boolean;
  sort: SortKey;
}

/** The site only lists venues for weddings of at least this many guests. */
export const MIN_GUESTS = 300;

/** Raises a guest count below the site minimum to MIN_GUESTS. */
export function clampGuests(n: number | null): number | null {
  return n == null ? null : Math.max(n, MIN_GUESTS);
}

export const DEFAULT_FILTERS: Filters = {
  q: '',
  types: [],
  regions: [],
  guests: null,
  kashrutMin: null,
  maxPerGuest: null,
  budget: null,
  venueFeatures: [],
  spaceFeatures: [],
  day: 'weekday',
  season: 'off',
  onlyPriced: false,
  onlyKnownCapacity: false,
  sort: 'score',
};

export function eventFromFilters(f: Filters, fallbackGuests = MIN_GUESTS): EventInput {
  return { guests: clampGuests(f.guests) ?? fallbackGuests, day: f.day, season: f.season };
}

export function venueText(v: Venue): string {
  return [v.name, v.city, v.address ?? '', v.description ?? '', ...v.spaces.map((s) => s.name)].join(' ');
}

export function venueMatches(v: Venue, f: Filters): boolean {
  if (v.status === 'closed') return false;
  if (f.types.length && !f.types.includes(v.type)) return false;
  if (f.regions.length && !f.regions.includes(v.region)) return false;
  if (f.kashrutMin && KASHRUT_RANK[v.kashrut] < KASHRUT_RANK[f.kashrutMin]) return false;
  if (f.venueFeatures.some((x) => !v.features.includes(x))) return false;

  if (!v.spaces.length) {
    // Capacity unknown: keep unless the user asked for known capacity or for hall features.
    if (f.onlyKnownCapacity || f.spaceFeatures.length) return false;
    if (f.q && !matchesQuery(venueText(v), f.q)) return false;
    if ((f.maxPerGuest != null || f.budget != null) && f.onlyPriced) {
      const est = estimateVenueCost(v, eventFromFilters(f));
      if (!est) return false;
    }
    return true;
  }

  // Capacity and space features must be satisfied by the same space.
  // Halls that hold fewer than MIN_GUESTS are never shown.
  const guests = clampGuests(f.guests);
  const spaces = v.spaces.filter(
    (s) =>
      s.capacity_max >= (guests ?? MIN_GUESTS) &&
      (guests == null || (s.capacity_min ?? 0) <= guests) &&
      f.spaceFeatures.every((x) => s.features.includes(x)),
  );
  if (!spaces.length) return false;

  if (f.maxPerGuest != null || f.budget != null) {
    const est = estimateVenueCost({ ...v, spaces }, eventFromFilters(f));
    if (!est) return !f.onlyPriced;
    if (f.maxPerGuest != null && est.estimate.perGuest > f.maxPerGuest) return false;
    if (f.budget != null && est.estimate.total > f.budget) return false;
  }
  if (f.q && !matchesQuery(venueText(v), f.q)) return false;
  return true;
}

// ---- URL state ----

const LIST_KEYS = ['types', 'regions', 'venueFeatures', 'spaceFeatures'] as const;
const NUM_KEYS = ['guests', 'maxPerGuest', 'budget'] as const;

export function filtersToQuery(f: Filters): string {
  const p = new URLSearchParams();
  if (f.q) p.set('q', f.q);
  for (const k of LIST_KEYS) if (f[k].length) p.set(k, f[k].join(','));
  for (const k of NUM_KEYS) if (f[k] != null) p.set(k, String(f[k]));
  if (f.kashrutMin) p.set('kashrut', f.kashrutMin);
  if (f.day !== DEFAULT_FILTERS.day) p.set('day', f.day);
  if (f.season !== DEFAULT_FILTERS.season) p.set('season', f.season);
  if (f.onlyPriced) p.set('onlyPriced', '1');
  if (f.onlyKnownCapacity) p.set('knownCapacity', '1');
  if (f.sort !== DEFAULT_FILTERS.sort) p.set('sort', f.sort);
  return p.toString();
}

export function filtersFromQuery(query: string): Filters {
  const p = new URLSearchParams(query);
  const f: Filters = structuredClone(DEFAULT_FILTERS);
  f.q = p.get('q') ?? '';
  for (const k of LIST_KEYS) {
    const raw = p.get(k);
    // Values are validated loosely; unknown codes simply match nothing.
    if (raw) (f[k] as string[]) = raw.split(',').filter(Boolean);
  }
  for (const k of NUM_KEYS) {
    const n = Number(p.get(k));
    if (p.has(k) && Number.isFinite(n) && n > 0) f[k] = n;
  }
  f.guests = clampGuests(f.guests);
  const kashrut = p.get('kashrut');
  if (kashrut && kashrut in KASHRUT_RANK) f.kashrutMin = kashrut as Kashrut;
  const day = p.get('day');
  if (day === 'weekday' || day === 'friday' || day === 'motzash') f.day = day;
  const season = p.get('season');
  if (season === 'peak' || season === 'off' || season === 'holiday') f.season = season;
  f.onlyPriced = p.get('onlyPriced') === '1';
  f.onlyKnownCapacity = p.get('knownCapacity') === '1';
  const sort = p.get('sort');
  if (sort === 'score' || sort === 'price' || sort === 'capacity' || sort === 'name') f.sort = sort;
  return f;
}
