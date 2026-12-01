import type {
  VenueType, Region, Kashrut, VenueFeature, SpaceFeature, Day, Season, Confidence, VenueStatus,
} from './types';

export const TYPE_LABELS: Record<VenueType, string> = {
  hall: 'אולם',
  garden: 'גן אירועים',
  villa: 'וילה / אחוזה',
  beach: 'חוף',
  restaurant: 'מסעדה',
  nature: 'מקום בטבע',
  other: 'אחר',
};

export const REGION_LABELS: Record<Region, string> = {
  north: 'צפון',
  haifa: 'חיפה והקריות',
  sharon: 'שרון',
  center: 'מרכז',
  'tel-aviv': 'תל אביב',
  jerusalem: 'ירושלים והסביבה',
  shfela: 'שפלה',
  south: 'דרום',
  eilat: 'אילת',
};

export const KASHRUT_LABELS: Record<Kashrut, string> = {
  rabbanut: 'כשר (רבנות)',
  mehadrin: 'כשר למהדרין',
  badatz: 'בד"ץ',
  none: 'לא כשר',
  unknown: 'לא ידוע',
};

/** Strictness rank used for "at least" filtering. */
export const KASHRUT_RANK: Record<Kashrut, number> = {
  unknown: -1, none: 0, rabbanut: 1, mehadrin: 2, badatz: 3,
};

export const VENUE_FEATURE_LABELS: Record<VenueFeature, string> = {
  parking: 'חניה',
  accessible: 'נגישות',
  bridal_room: 'חדר כלה',
  lodging: 'לינה במקום',
  shuttles: 'הסעות',
  public_transport: 'תחבורה ציבורית קרובה',
};

export const SPACE_FEATURE_LABELS: Record<SpaceFeature, string> = {
  outdoor_chuppah: 'חופה בחוץ',
  indoor_chuppah: 'חופה בפנים',
  winter_cover: 'קירוי / חימום בחורף',
  rain_backup: 'גיבוי לגשם',
  pool: 'בריכה',
  dance_floor: 'רחבת ריקודים',
  sea_view: 'נוף לים',
};

export const DAY_LABELS: Record<Day, string> = {
  weekday: 'אמצע שבוע',
  friday: 'שישי בצהריים',
  motzash: 'מוצאי שבת',
  any: 'כל יום',
};

export const SEASON_LABELS: Record<Season, string> = {
  peak: 'עונת שיא',
  off: 'עונה רגילה',
  holiday: 'חגים',
  any: 'כל השנה',
};

export const CONFIDENCE_LABELS: Record<Confidence, string> = {
  high: 'מאומת',
  medium: 'סביר',
  low: 'הערכה',
};

export const STATUS_LABELS: Record<VenueStatus, string> = {
  active: 'פעיל',
  closed: 'נסגר',
  uncertain: 'לא ודאי',
};

export const SPACE_KIND_LABELS = { indoor: 'פנים', outdoor: 'חוץ', mixed: 'פנים וחוץ' } as const;
