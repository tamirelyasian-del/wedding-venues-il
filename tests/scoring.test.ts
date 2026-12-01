import { DEFAULT_PREFERENCES, scoreVenues } from '../src/shared/scoring';
import { venue } from './fixtures';

describe('personal score', () => {
  const ev = { guests: 300, day: 'weekday', season: 'off' } as const;
  const cheap = venue({ id: 'cheap' });
  const pricey = venue({
    id: 'pricey', name: 'אחר', kashrut: 'none', region: 'north',
    spaces: [{ ...venue().spaces[0], pricing: [{ ...venue().spaces[0].pricing[0], price_per_guest: 500 }] }],
  });

  it('ranks the cheaper, better-fitting venue higher', () => {
    const s = scoreVenues([cheap, pricey], DEFAULT_PREFERENCES, ev);
    expect(s.get('cheap')!.score).toBeGreaterThan(s.get('pricey')!.score);
    expect(s.get('cheap')!.parts.price).toBe(1);
    expect(s.get('pricey')!.parts.price).toBe(0);
  });

  it('reacts to weights and preferences', () => {
    const prefs = { ...DEFAULT_PREFERENCES, weights: { ...DEFAULT_PREFERENCES.weights, price: 0, kashrut: 5 }, kashrutMin: 'mehadrin' as const };
    const s = scoreVenues([cheap, pricey], prefs, ev);
    expect(s.get('pricey')!.parts.kashrut).toBe(0);
    const region = { ...DEFAULT_PREFERENCES, preferredRegions: ['north' as const] };
    expect(scoreVenues([cheap, pricey], region, ev).get('pricey')!.parts.region).toBe(1);
  });
});
