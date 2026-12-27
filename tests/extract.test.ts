import { coreName, extractCapacities, guessType, isLegalEntityName, makeId } from '../src/shared/extract';

describe('extract', () => {
  it('finds capacity ranges and maxima', () => {
    expect(extractCapacities('אולם אירועים יפייפה המכיל בין 60 עד 450 אורחים')).toEqual([{ min: 60, max: 450 }]);
    expect(extractCapacities('באולם הגדול בין 350 ל-800 מוזמנים ובאולם הקטן אירוח של 150 עד 340 אורחים')).toEqual([
      { min: 350, max: 800 }, { min: 150, max: 340 },
    ]);
    expect(extractCapacities('אולם אירועים עד 300 איש.')).toEqual([{ max: 300 }]);
    expect(extractCapacities('גן אירועים ומכיל עד 600 מקומות ישיבה')).toEqual([{ max: 600 }]);
    expect(extractCapacities('חתונות עד 1,200 איש')).toEqual([{ max: 1200 }]);
    expect(extractCapacities('פתוח עד השעה 23:00, טלפון 08-6105550')).toEqual([]);
  });
  it('guesses type and cleans names', () => {
    expect(guessType('הינומה גן אירועים')).toBe('garden');
    expect(guessType('אחוזת השרון')).toBe('villa');
    expect(guessType('אולמי פאפא מישל')).toBe('hall');
    expect(isLegalEntityName('נרניה שמחות ארועים בע"מ')).toBe(true);
    expect(isLegalEntityName('אולמי אגמים גן אירועים')).toBe(false);
  });
  it('builds ids and core names', () => {
    expect(makeId('גני הדר', 'רחובות')).toBe('gny-hdr-rchvbvt');
    expect(coreName('אולמי ויטראז\'')).toBe(coreName('ויטראז\' מרכז אירועים'));
  });
});

describe('link classification', () => {
  it('separates directory pages and suspicious links from own sites', async () => {
    const { isDirectoryUrl, isSuspiciousUrl } = await import('../src/shared/extract');
    expect(isDirectoryUrl('https://www.barbatmitzva.co.il/places/x')).toBe(true);
    expect(isDirectoryUrl('https://www.facebook.com/venue')).toBe(true);
    expect(isDirectoryUrl('https://mekomot-eruim.co.il/businesses/x')).toBe(true);
    expect(isDirectoryUrl('https://www.linot.co.il/')).toBe(true);
    expect(isDirectoryUrl('https://www.vitrage.co.il/')).toBe(false);
    expect(isSuspiciousUrl('https://zeazo.cn/abc')).toBe(true);
    expect(isSuspiciousUrl('https://troya-garden.co.il/')).toBe(false);
  });
});

describe('b144 non-venues', () => {
  it('flags lawyers and companies, keeps venues', async () => {
    const { isNonVenueName, isLegalEntityName, realAddress } = await import('../src/shared/extract');
    expect(isNonVenueName('זילברמן רחל (עו"ד)')).toBe(true);
    expect(isNonVenueName("שקמו יזמות וניהול בע''מ")).toBe(true);
    expect(isLegalEntityName("שקמו יזמות וניהול בע''מ")).toBe(true);
    expect(isNonVenueName('אולמי הדר בע"מ')).toBe(false);
    expect(isNonVenueName('עודד אירועים')).toBe(false);
    expect(isNonVenueName('גולד אירועים')).toBe(false);
    expect(realAddress('נותן שירות באזור חדרה')).toBeUndefined();
    expect(realAddress(' הזגג 22, חדרה ')).toBe('הזגג 22, חדרה');
  });
});

describe('Dapei Zahav business page', () => {
  it('reads name, coordinates and capacities, and skips sponsored phones', async () => {
    const { parseBusiness } = await import('../scripts/discover-dapei');
    const html = `<div class="map_wrapper" data-longitude="34.800202" data-latitude="32.008817" data-customer-name="אולמי רויה פרימיום חולון" data-display-address="הרוקמים 21, חולון" data-phone="055-4310070" data-is-sponsoredphone="true">
      <div> אודות </div><p>מתחם עם אולם קטן עד 100 אורחים, אולם בינוני עד 200 אורחים ואולם גדול עד 350 אורחים.</p><a> להמשך קריאה </a>`;
    const b = parseBusiness(html)!;
    expect(b.name).toBe('אולמי רויה פרימיום חולון');
    expect(b.lat).toBeCloseTo(32.0088);
    expect(b.phone).toBeUndefined();
    const { extractCapacities } = await import('../src/shared/extract');
    expect(extractCapacities(b.about).map((c) => c.max)).toEqual([100, 200, 350]);
  });
});

describe('normalizeUrl', () => {
  it('percent-encodes Hebrew paths and leaves encoded links alone', async () => {
    const { normalizeUrl } = await import('../src/shared/extract');
    const raw = 'https://www.atly.com/location/אולם-ALMARE';
    const enc = normalizeUrl(raw)!;
    expect(enc).toBe('https://www.atly.com/location/%D7%90%D7%95%D7%9C%D7%9D-ALMARE');
    expect(normalizeUrl(enc)).toBe(enc);
    expect(normalizeUrl(' https://vitrage.co.il ')).toBe('https://vitrage.co.il/');
  });
  it('rejects things that are not http(s) links', async () => {
    const { normalizeUrl } = await import('../src/shared/extract');
    expect(normalizeUrl('not a url')).toBeUndefined();
    expect(normalizeUrl('mailto:a@b.co.il')).toBeUndefined();
    expect(normalizeUrl(undefined)).toBeUndefined();
  });
});
