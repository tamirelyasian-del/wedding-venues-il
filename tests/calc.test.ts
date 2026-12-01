import { estimateSpaceCost, estimateVenueCost, matchPriceRow } from '../src/shared/calc';
import { venue } from './fixtures';

describe('cost calculator', () => {
  const v = venue();
  const main = v.spaces[0];

  it('applies minimum guests and mandatory extras', () => {
    const e = estimateSpaceCost(v, main, { guests: 200, day: 'weekday', season: 'off' })!;
    expect(e.billableGuests).toBe(250);
    expect(e.total).toBe(250 * 300 + 5000);
    expect(e.perGuest).toBe(Math.round((250 * 300 + 5000) / 200));
    expect(e.notes.join()).toContain('מינימום 250');
    expect(e.confidence).toBe('high');
  });

  it('adds optional extras only when wanted', () => {
    const e = estimateSpaceCost(v, main, { guests: 300, day: 'weekday', season: 'off', wantedExtras: ['אלכוהול'] })!;
    expect(e.total).toBe(300 * 300 + 300 * 40 + 5000);
  });

  it('falls back to a generic row and lowers confidence', () => {
    const m = matchPriceRow(main.pricing, 'friday', 'peak')!;
    expect(m.row.price_per_guest).toBe(350);
    expect(m.fallback).toBe(3);
    const e = estimateSpaceCost(v, main, { guests: 300, day: 'friday', season: 'peak' })!;
    expect(e.total).toBe(300 * 350);
    expect(e.confidence).toBe('low');
  });

  it('uses the rough price range when there is no price list', () => {
    const vr = venue({ price_range: { min: 200, max: 300, source: 'x', date: '2026-11-01' } });
    const e = estimateSpaceCost(vr, vr.spaces[1], { guests: 100, day: 'weekday', season: 'off' })!;
    expect(e.rough).toBe(true);
    expect(e.total).toBe(250 * 100);
  });

  it('returns null without any price info', () => {
    expect(estimateSpaceCost(v, v.spaces[1], { guests: 100, day: 'weekday', season: 'off' })).toBeNull();
  });

  it('prefers a space that fits the guest count', () => {
    const r = estimateVenueCost(v, { guests: 300, day: 'weekday', season: 'off' })!;
    expect(r.space?.id).toBe('main');
  });
});
