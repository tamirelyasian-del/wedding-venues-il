import type { Region } from '../src/shared/types';

/** Search anchors per region. Coverage order follows the couple's priorities (center + south first). */
export const REGION_CITIES: Record<Region, string[]> = {
  center: ['ראשון לציון', 'פתח תקווה', 'חולון', 'בת ים', 'ראש העין', 'שוהם', 'מודיעין', 'לוד', 'רמלה', 'יהוד', 'אור יהודה', 'גני תקווה', 'קריית אונו', 'נס ציונה', 'באר יעקב'],
  south: ['באר שבע', 'אשדוד', 'אשקלון', 'קריית גת', 'שדרות', 'נתיבות', 'אופקים', 'דימונה', 'ערד', 'ירוחם', 'מצפה רמון', 'עומר', 'להבים', 'שער הנגב', 'חוף אשקלון'],
  shfela: ['רחובות', 'יבנה', 'גדרה', 'מזכרת בתיה', 'קריית עקרון', 'בית שמש', 'גן יבנה', 'קריית מלאכי'],
  sharon: ['נתניה', 'הרצליה', 'רעננה', 'כפר סבא', 'הוד השרון', 'כפר יונה', 'אבן יהודה', 'קדימה', 'תל מונד', 'חדרה'],
  'tel-aviv': ['תל אביב', 'יפו', 'רמת גן', 'גבעתיים', 'בני ברק'],
  jerusalem: ['ירושלים', 'מבשרת ציון', 'אבו גוש', 'מעלה אדומים', 'גוש עציון', 'מטה יהודה'],
  haifa: ['חיפה', 'קריית ביאליק', 'קריית אתא', 'טירת כרמל', 'עתלית', 'זכרון יעקב', 'בנימינה'],
  north: ['נהריה', 'עכו', 'כרמיאל', 'צפת', 'טבריה', 'עפולה', 'נצרת', 'יקנעם', 'קריית שמונה', 'רמת ישי', 'גליל עליון', 'עמק יזרעאל'],
  eilat: ['אילת'],
};

export const COVERAGE_ORDER: Region[] = ['center', 'south', 'shfela', 'sharon', 'tel-aviv', 'jerusalem', 'haifa', 'north', 'eilat'];

export const SEARCH_TERMS = ['אולם אירועים', 'גן אירועים', 'מתחם אירועים לחתונות', 'וילה לאירועים'];

export interface City { name: string; region: Region; lat: number; lng: number }

/** Region of the nearest known city, if it is within maxKm. */
export function nearestCity(cities: City[], lat: number, lng: number, maxKm = 25): City | null {
  let best: City | null = null;
  let bestD = Infinity;
  for (const c of cities) {
    const d = Math.hypot((c.lat - lat) * 111, (c.lng - lng) * 94.5); // km, good enough at Israel's latitude
    if (d < bestD) { bestD = d; best = c; }
  }
  return bestD <= maxKm ? best : null;
}
