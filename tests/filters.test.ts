import { DEFAULT_FILTERS, filtersFromQuery, filtersToQuery, venueMatches, type Filters } from '../src/shared/filters';
import { venue } from './fixtures';

const f = (over: Partial<Filters>): Filters => ({ ...structuredClone(DEFAULT_FILTERS), ...over });

describe('filters', () => {
  const v = venue();
  it('matches capacity against a single space', () => {
    expect(venueMatches(v, f({ guests: 400 }))).toBe(true);
    expect(venueMatches(v, f({ guests: 500 }))).toBe(false);
  });
  it('requires capacity and space features on the same space', () => {
    // The hall (max 200) is below the 300-guest minimum; only the garden (150–450) counts.
    expect(venueMatches(v, f({ guests: 400, spaceFeatures: ['outdoor_chuppah'] }))).toBe(true);
    expect(venueMatches(v, f({ guests: 400, spaceFeatures: ['indoor_chuppah'] }))).toBe(false);
  });
  it('never shows halls for fewer than 300 guests', () => {
    const small = venue({ spaces: [{ ...venue().spaces[1] }] }); // max 200
    expect(venueMatches(small, f({}))).toBe(false);
    expect(venueMatches(small, f({ guests: 100 }))).toBe(false);
    expect(venueMatches(v, f({ guests: 100 }))).toBe(true); // treated as 300, fits the garden
    expect(filtersFromQuery('guests=120').guests).toBe(300);
  });
  it('filters by kashrut level', () => {
    expect(venueMatches(v, f({ kashrutMin: 'mehadrin' }))).toBe(true);
    expect(venueMatches(v, f({ kashrutMin: 'badatz' }))).toBe(false);
  });
  it('filters by budget and per-guest price', () => {
    expect(venueMatches(v, f({ guests: 300, budget: 100_000 }))).toBe(true); // 95,000
    expect(venueMatches(v, f({ guests: 300, budget: 90_000 }))).toBe(false);
    expect(venueMatches(v, f({ guests: 300, maxPerGuest: 300 }))).toBe(false); // 317 per guest
  });
  it('keeps unpriced venues unless onlyPriced', () => {
    const np = venue({ spaces: [{ ...venue().spaces[1], capacity_max: 400 }] });
    expect(venueMatches(np, f({ budget: 1000 }))).toBe(true);
    expect(venueMatches(np, f({ budget: 1000, onlyPriced: true }))).toBe(false);
  });
  it('searches Hebrew with spelling tolerance', () => {
    expect(venueMatches(v, f({ q: 'גאני הדר' }))).toBe(true);
    expect(venueMatches(v, f({ q: 'רחובת' }))).toBe(true);
    expect(venueMatches(v, f({ q: 'אשדוד' }))).toBe(false);
  });
  it('hides closed venues', () => {
    expect(venueMatches(venue({ status: 'closed' }), f({}))).toBe(false);
  });
  it('round-trips through the URL', () => {
    const orig = f({ q: 'גן', regions: ['south', 'center'], guests: 300, kashrutMin: 'mehadrin', day: 'friday', budget: 120000, sort: 'price' });
    expect(filtersFromQuery(filtersToQuery(orig))).toEqual(orig);
  });
});

describe('unknown capacity', () => {
  const unknown = venue({ id: 'u', spaces: [] });
  it('is kept by default and dropped on request', () => {
    expect(venueMatches(unknown, f({ guests: 300 }))).toBe(true);
    expect(venueMatches(unknown, f({ guests: 300, onlyKnownCapacity: true }))).toBe(false);
    expect(venueMatches(unknown, f({ spaceFeatures: ['pool'] }))).toBe(false);
  });
});
