import { mergeInto, mergeVenue } from '../scripts/merge';
import { validateDb } from '../scripts/validate';
import { loadDb } from '../scripts/lib';
import { venue } from './fixtures';

describe('merge', () => {
  it('respects locked fields', () => {
    const old = venue({ locked: ['kashrut', 'spaces.main.capacity_max'] });
    const m = mergeVenue(old, {
      name: old.name, city: old.city, kashrut: 'none', address: 'רחוב חדש 1',
      spaces: [{ ...old.spaces[0], capacity_max: 999, features: ['pool'] }],
    });
    expect(m.kashrut).toBe('mehadrin');
    expect(m.address).toBe('רחוב חדש 1');
    expect(m.spaces[0].capacity_max).toBe(450);
    expect(m.spaces[0].features).toEqual(['outdoor_chuppah', 'pool']);
  });

  it('replaces an older price row and keeps sources unique', () => {
    const old = venue();
    const row = { ...old.spaces[0].pricing[0], price_per_guest: 320, date: '2026-12-01' };
    const m = mergeVenue(old, { name: old.name, city: old.city, spaces: [{ ...old.spaces[0], pricing: [row] }], sources: old.sources });
    expect(m.spaces[0].pricing.find((r) => r.day === 'weekday')!.price_per_guest).toBe(320);
    expect(m.sources).toHaveLength(1);
  });

  it('a high-confidence read replaces guessed spaces', () => {
    const old = venue();
    const fresh = { ...old.spaces[0], id: 'hall-a', capacity_max: 300 };
    const m = mergeVenue(old, { name: old.name, city: old.city, confidence: 'high', spaces: [fresh] });
    expect(m.spaces.map((s) => s.id)).toEqual(['hall-a']);
    const low = mergeVenue(old, { name: old.name, city: old.city, confidence: 'low', spaces: [fresh] });
    expect(low.spaces).toHaveLength(3);
  });

  it('matches by normalized name+city and adds new venues', () => {
    const db = { updated: '', venues: [venue()] };
    const r = mergeInto(db, [
      { name: 'גני  הדר', city: 'רחובות', description: 'עודכן' },
      { ...venue({ id: 'new-one', name: 'אחוזת חדשה', city: 'אשדוד', region: 'south' }) },
    ]);
    expect(r.updated).toEqual(['garden-a']);
    expect(r.added).toEqual(['new-one']);
  });
});

describe('validation', () => {
  it('accepts the fixture and flags duplicates', () => {
    expect(validateDb({ updated: 'x', venues: [venue()] })).toEqual([]);
    const errs = validateDb({ updated: 'x', venues: [venue(), venue({ id: 'other' })] });
    expect(errs.some((e) => e.includes('duplicate'))).toBe(true);
  });
  it('rejects coordinates outside Israel', () => {
    expect(validateDb({ updated: 'x', venues: [venue({ lat: 40 })] }).length).toBeGreaterThan(0);
  });
  it('the real database is valid', () => {
    expect(validateDb(loadDb())).toEqual([]);
  });
});
