// Personal score: how well a venue fits this couple's priorities (0–100).
import { capacityFits, estimateVenueCost, type EventInput } from './calc';
import { KASHRUT_RANK } from './labels';
import type { Kashrut, Region, SpaceFeature, Venue, VenueFeature } from './types';

export const CRITERIA = ['price', 'capacity', 'kashrut', 'outdoor', 'features', 'region', 'confidence'] as const;
export type Criterion = (typeof CRITERIA)[number];

export const CRITERION_LABELS: Record<Criterion, string> = {
  price: 'מחיר',
  capacity: 'מתאים לכמות האורחים',
  kashrut: 'כשרות',
  outdoor: 'שטח פתוח / חופה בחוץ',
  features: 'שירותים שחשובים לי',
  region: 'אזור מועדף',
  confidence: 'מידע מאומת',
};

export interface Preferences {
  weights: Record<Criterion, number>; // 0–5
  kashrutMin: Kashrut | null;
  wantOutdoor: boolean;
  desiredFeatures: Array<VenueFeature | SpaceFeature>;
  preferredRegions: Region[];
}

export const DEFAULT_PREFERENCES: Preferences = {
  weights: { price: 4, capacity: 5, kashrut: 3, outdoor: 2, features: 2, region: 3, confidence: 1 },
  kashrutMin: null,
  wantOutdoor: false,
  desiredFeatures: [],
  preferredRegions: [],
};

export interface ScoreBreakdown {
  score: number;
  parts: Record<Criterion, number>; // each 0–1
}

/**
 * Scores a list of venues together, because the price criterion is relative to
 * the cheapest and most expensive venue in the list.
 */
export function scoreVenues(venues: Venue[], prefs: Preferences, ev: EventInput): Map<string, ScoreBreakdown> {
  const prices = new Map<string, number>();
  for (const v of venues) {
    const est = estimateVenueCost(v, ev);
    if (est) prices.set(v.id, est.estimate.perGuest);
  }
  const vals = [...prices.values()];
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);

  const out = new Map<string, ScoreBreakdown>();
  for (const v of venues) {
    const p = prices.get(v.id);
    const price = p == null ? 0.4 : hi === lo ? 1 : (hi - p) / (hi - lo);

    let capacity = 0;
    if (!v.spaces.length) capacity = 0.5; // unknown
    else if (v.spaces.some((s) => capacityFits(s, ev.guests))) capacity = 1;
    else if (v.spaces.some((s) => s.capacity_max >= ev.guests * 0.9)) capacity = 0.5;

    const kashrut = !prefs.kashrutMin
      ? 1
      : v.kashrut === 'unknown'
        ? 0.5
        : KASHRUT_RANK[v.kashrut] >= KASHRUT_RANK[prefs.kashrutMin] ? 1 : 0;

    const hasOutdoor = v.spaces.some(
      (s) => s.kind !== 'indoor' || s.features.includes('outdoor_chuppah'),
    );
    const outdoor = prefs.wantOutdoor ? (hasOutdoor ? 1 : 0) : 1;

    const allFeatures = new Set<string>([...v.features, ...v.spaces.flatMap((s) => s.features)]);
    const features = prefs.desiredFeatures.length
      ? prefs.desiredFeatures.filter((f) => allFeatures.has(f)).length / prefs.desiredFeatures.length
      : 1;

    const region = prefs.preferredRegions.length ? (prefs.preferredRegions.includes(v.region) ? 1 : 0) : 1;
    const confidence = { high: 1, medium: 0.6, low: 0.3 }[v.confidence];

    const parts: Record<Criterion, number> = { price, capacity, kashrut, outdoor, features, region, confidence };
    let sum = 0;
    let wsum = 0;
    for (const c of CRITERIA) {
      sum += prefs.weights[c] * parts[c];
      wsum += prefs.weights[c];
    }
    out.set(v.id, { score: wsum ? Math.round((sum / wsum) * 100) : 0, parts });
  }
  return out;
}
