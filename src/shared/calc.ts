// Total-cost estimate for a space, given the event the couple has in mind.
import type { Confidence, Day, PriceRow, Season, Space, Venue } from './types';

export interface EventInput {
  guests: number;
  day: Exclude<Day, 'any'>;
  season: Exclude<Season, 'any'>;
  /** Names of optional extras the couple wants (matched case-insensitively). */
  wantedExtras?: string[];
}

export interface CostLine {
  label: string;
  amount: number;
}

export interface CostEstimate {
  total: number;
  /** Total / actual guests. */
  perGuest: number;
  billableGuests: number;
  lines: CostLine[];
  confidence: Confidence;
  /** True when we fell back to the venue's rough price range. */
  rough: boolean;
  /** Notes for the user, e.g. "minimum 300 guests". */
  notes: string[];
}

const CONF_ORDER: Confidence[] = ['high', 'medium', 'low'];
const lower = (c: Confidence, steps = 1): Confidence =>
  CONF_ORDER[Math.min(CONF_ORDER.indexOf(c) + steps, CONF_ORDER.length - 1)];

/**
 * Pick the price row that best matches the event: exact day+season first, then
 * matching day with any season, then any day with matching season, then any/any.
 * Returns the number of fallback steps taken (0 = exact).
 */
export function matchPriceRow(
  rows: PriceRow[], day: EventInput['day'], season: EventInput['season'],
): { row: PriceRow; fallback: number } | null {
  const order: Array<[Day, Season]> = [
    [day, season], [day, 'any'], ['any', season], ['any', 'any'],
  ];
  for (let i = 0; i < order.length; i++) {
    const [d, s] = order[i];
    const row = rows.find((r) => r.day === d && r.season === s);
    if (row) return { row, fallback: i };
  }
  return null;
}

export function capacityFits(space: Space, guests: number): boolean {
  return guests <= space.capacity_max && (space.capacity_min ?? 0) <= guests;
}

export function estimateSpaceCost(venue: Venue, space: Space, ev: EventInput): CostEstimate | null {
  const notes: string[] = [];
  if (!capacityFits(space, ev.guests)) {
    notes.push(`קיבולת ${space.capacity_min ?? 0}–${space.capacity_max} אורחים`);
  }

  const match = matchPriceRow(space.pricing, ev.day, ev.season);
  if (match) {
    const { row, fallback } = match;
    const billable = Math.max(ev.guests, row.min_guests ?? 0);
    const lines: CostLine[] = [
      { label: `${billable} מנות × ₪${row.price_per_guest}`, amount: billable * row.price_per_guest },
    ];
    if (billable > ev.guests) notes.push(`מינימום ${row.min_guests} מנות`);
    const wanted = new Set((ev.wantedExtras ?? []).map((x) => x.trim().toLowerCase()));
    for (const ex of row.extras ?? []) {
      if (!ex.mandatory && !wanted.has(ex.name.trim().toLowerCase())) continue;
      const amount = ex.per_guest ? ex.price * billable : ex.price;
      lines.push({ label: ex.mandatory ? `${ex.name} (חובה)` : ex.name, amount });
    }
    if (fallback > 0) notes.push('המחיר אינו ספציפי ליום או לעונה שנבחרו');
    const total = lines.reduce((s, l) => s + l.amount, 0);
    return {
      total,
      perGuest: Math.round(total / ev.guests),
      billableGuests: billable,
      lines,
      confidence: fallback > 0 ? lower(row.confidence, fallback > 1 ? 2 : 1) : row.confidence,
      rough: false,
      notes,
    };
  }

  if (venue.price_range) {
    const mid = Math.round((venue.price_range.min + venue.price_range.max) / 2);
    notes.push(`טווח משוער ₪${venue.price_range.min}–${venue.price_range.max} למנה`);
    return {
      total: mid * ev.guests,
      perGuest: mid,
      billableGuests: ev.guests,
      lines: [{ label: `${ev.guests} מנות × ~₪${mid}`, amount: mid * ev.guests }],
      confidence: 'low',
      rough: true,
      notes,
    };
  }
  return null;
}

/** Cheapest fitting space of a venue, or the cheapest at all if none fits. */
export function estimateVenueCost(
  venue: Venue, ev: EventInput,
): { space: Space | null; estimate: CostEstimate } | null {
  if (!venue.spaces.length) {
    const placeholder: Space = { id: '_', name: '', kind: 'mixed', capacity_max: Number.MAX_SAFE_INTEGER, features: [], pricing: [] };
    const estimate = estimateSpaceCost(venue, placeholder, ev);
    return estimate && { space: null, estimate };
  }
  let best: { space: Space; estimate: CostEstimate; fits: boolean } | null = null;
  for (const space of venue.spaces) {
    const estimate = estimateSpaceCost(venue, space, ev);
    if (!estimate) continue;
    const fits = capacityFits(space, ev.guests);
    if (
      !best ||
      (fits && !best.fits) ||
      (fits === best.fits && estimate.total < best.estimate.total)
    ) {
      best = { space, estimate, fits };
    }
  }
  return best && { space: best.space, estimate: best.estimate };
}

export const formatILS = (n: number): string => `${Math.round(n).toLocaleString('he-IL')} ₪`;
