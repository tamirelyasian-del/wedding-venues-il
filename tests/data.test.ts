import { mergeInto, mergeVenue } from '../scripts/merge';
import { validateDb, warnDb } from '../scripts/validate';
import { loadDb } from '../scripts/lib';
import { venue } from './fixtures';

describe('merge', () => {
  it('stores Hebrew links percent-encoded so the schema accepts them', () => {
    const db = { updated: '', venues: [] as ReturnType<typeof venue>[] };
    const v = venue({ id: 'new-hall', name: 'אולם חדש', city: 'ראשון לציון' });
    mergeInto(db, [{
      ...v,
      sources: [{ url: 'https://www.atly.com/location/אולם-חדש', name: 'Atly', accessed: '2026-12-27' }, { url: 'junk', name: 'x', accessed: '2026-12-27' }],
      contact: { website: 'https://אולם.co.il/', phone: '03-0000000' },
    }]);
    const added = db.venues[0];
    expect(added.sources).toEqual([{ url: 'https://www.atly.com/location/%D7%90%D7%95%D7%9C%D7%9D-%D7%97%D7%93%D7%A9', name: 'Atly', accessed: '2026-12-27' }]);
    expect(added.contact.website).toMatch(/^https:\/\/xn--[a-z0-9-]+\.co\.il\/$/);
    expect(validateDb(db as never)).toEqual([]);
  });

  it('respects locked fields', () => {
    const old = venue({ confidence: 'low', locked: ['kashrut', 'spaces.main.capacity_max'] });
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
    const old = venue({ confidence: 'low' });
    const row = { ...old.spaces[0].pricing[0], price_per_guest: 320, date: '2026-12-01' };
    const m = mergeVenue(old, { name: old.name, city: old.city, spaces: [{ ...old.spaces[0], pricing: [row] }], sources: old.sources });
    expect(m.spaces[0].pricing.find((r) => r.day === 'weekday')!.price_per_guest).toBe(320);
    expect(m.sources).toHaveLength(1);
  });

  it('a high-confidence read replaces guessed spaces', () => {
    const old = venue({ confidence: 'low' });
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

  it('routes removed duplicates to the kept venue and drops non-venues', () => {
    const db = { updated: 'x', venues: [venue({ id: 'kept', name: 'אולמי אליסון', city: 'רמלה', kashrut: 'unknown' })] };
    const removed = [
      { id: 'dup', name: 'אליסון אירועים', city: 'רמלה', duplicate_of: 'kept', reason: 'duplicate' },
      { id: 'lawyer', name: 'משרד עו"ד', city: 'רמלה', reason: 'not a venue' },
    ];
    const r = mergeInto(db, [
      { name: 'אליסון  אירועים', city: 'רמלה', kashrut: 'mehadrin', address: 'אחר 1' },
      { name: 'משרד עו"ד', city: 'רמלה' },
    ], removed);
    expect(r.updated).toEqual(['kept']);
    expect(r.added).toEqual([]);
    expect(db.venues).toHaveLength(1);
    expect(db.venues[0].name).toBe('אולמי אליסון');
    expect(db.venues[0].kashrut).toBe('mehadrin');
    expect(db.venues[0].address).not.toBe('אחר 1');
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
  it('warns (without failing) when two venues share an exact address', () => {
    const a = venue({ address: 'החרושת 6, רחובות' });
    const b = venue({ id: 'other', name: 'שם אחר לגמרי', address: 'החרושת 6' });
    const c = venue({ id: 'third', name: 'עוד שם', address: 'אזור התעשייה' });
    const db = { updated: 'x', venues: [a, b, c] };
    expect(validateDb(db)).toEqual([]);
    const w = warnDb(db);
    expect(w).toHaveLength(1);
    expect(w[0]).toContain('other');
    expect(w[0]).not.toContain('third');
  });
  it('the real database is valid', () => {
    expect(validateDb(loadDb())).toEqual([]);
  });
});

describe('nightly batch selection', () => {
  it('picks venues with a site for "site" mode and skips recent attempts', async () => {
    const { selectBatch } = await import('../scripts/next-batch');
    const a = venue({ id: 'a', confidence: 'low', contact: { website: 'https://a.co.il' } });
    const b = venue({ id: 'b', confidence: 'low', contact: { website: 'https://facebook.com/b' } });
    const c = venue({ id: 'c', confidence: 'low', contact: {} });
    const state = { cursor: 0, cities_per_night: 6, last_run: null, history: [], attempts: { site: { a: '2026-12-01' } } };
    expect(selectBatch([a, b, c], state, 'site', 10, '2026-12-03').map((v) => v.id)).toEqual([]);
    expect(selectBatch([a, b, c], state, 'site', 10, '2026-12-20').map((v) => v.id)).toEqual(['a']);
    expect(selectBatch([a, b, c], state, 'search', 10, '2026-12-03').map((v) => v.id).sort()).toEqual(['b', 'c']);
  });
});

describe('merge never degrades verified data', () => {
  it('a low-confidence rediscovery only fills gaps', () => {
    const verified = venue({ confidence: 'high', kashrut: 'mehadrin', description: 'בניסוח שלנו', last_verified: '2026-12-01', contact: { website: 'https://a.co.il' } });
    const m = mergeVenue(verified, {
      name: verified.name, city: verified.city, confidence: 'low', kashrut: 'rabbanut', description: 'תבנית',
      contact: { website: 'https://zeazo.cn/x', phone: '08-1234567' },
      spaces: [{ id: 'space-1', name: 'אולם 1', kind: 'indoor', capacity_max: 320, features: [], pricing: [] }],
      sources: [{ url: 'https://b144.co.il/x', name: 'b144', accessed: '2026-12-03' }],
    });
    expect(m.confidence).toBe('high');
    expect(m.kashrut).toBe('mehadrin');
    expect(m.description).toBe('בניסוח שלנו');
    expect(m.contact).toEqual({ website: 'https://a.co.il', phone: '08-1234567' });
    expect(m.spaces.map((s) => s.id)).toEqual(['main', 'hall']);
    expect(m.sources).toHaveLength(2);
    expect(m.last_verified).toBe('2026-12-01');
  });
  it('"unknown" never overwrites a known value', () => {
    const m = mergeVenue(venue({ confidence: 'low', kashrut: 'rabbanut' }), { name: 'x', city: 'y', confidence: 'low', kashrut: 'unknown' });
    expect(m.kashrut).toBe('rabbanut');
  });
});

describe('scan band (Netanya → Beit Kama)', () => {
  it('keeps only the couple\'s search area', async () => {
    const { inScanBand } = await import('../scripts/regions');
    expect(inScanBand(32.3286)).toBe(true); // Netanya
    expect(inScanBand(31.4475)).toBe(true); // Beit Kama
    expect(inScanBand(31.77)).toBe(true); // Jerusalem
    expect(inScanBand(32.44)).toBe(false); // Hadera
    expect(inScanBand(31.25)).toBe(false); // Be'er Sheva
  });
  it('enrichment batches skip venues outside the band', async () => {
    const { selectBatch } = await import('../scripts/next-batch');
    const inside = venue({ id: 'in', confidence: 'low', contact: { website: 'https://in.co.il' } });
    const north = venue({ id: 'north', confidence: 'low', lat: 32.8, contact: { website: 'https://north.co.il' } });
    const state = { cursor: 0, cities_per_night: 6, last_run: null, history: [] };
    expect(selectBatch([inside, north], state, 'site', 10, '2026-12-17').map((v) => v.id)).toEqual(['in']);
  });
});
