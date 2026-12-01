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
