// The couple's private data: favorites, statuses, notes, checklist, quotes, preferences.
// Lives only in this browser (localStorage), with JSON export/import for backup.
import { DEFAULT_PREFERENCES, type Preferences } from '../../src/shared/scoring';

export type PersonalStatus = 'none' | 'to_contact' | 'contacted' | 'visit' | 'candidate' | 'rejected';

export const PERSONAL_STATUS_LABELS: Record<PersonalStatus, string> = {
  none: '—',
  to_contact: 'לפנות',
  contacted: 'פניתי',
  visit: 'נקבע סיור',
  candidate: 'מועמד',
  rejected: 'נפסל',
};

export interface Quote {
  date: string;
  price_per_guest?: number;
  min_guests?: number;
  available_dates?: string;
  includes?: string;
  notes?: string;
}

export interface VenueNotes {
  fav?: boolean;
  status?: PersonalStatus;
  notes?: string;
  checklist?: Record<string, boolean>;
  quotes?: Quote[];
}

export interface PersonalData {
  version: 1;
  prefs: Preferences;
  venues: Record<string, VenueNotes>;
  compare: string[];
  checklistQuestions: string[];
}

export const DEFAULT_CHECKLIST = [
  'מה המחיר למנה ביום ובעונה שלנו, ומה מינימום המנות?',
  'מה כלול: אלכוהול, עיצוב, הגברה ותאורה, מפיק?',
  'אפשר להביא ספקים חיצוניים (צלם, DJ, עיצוב)? בכמה זה עולה?',
  'עד איזו שעה מותר להמשיך את האירוע? יש מגבלת רעש?',
  'מה התוכנית למקרה של גשם או חום כבד?',
  'איזו תעודת כשרות יש, והאם יש חלבי או בשרי?',
  'כמה חניות יש, ויש הסדר הסעות?',
  'מה תנאי התשלום והמקדמה? מה מדיניות הביטול?',
  'יש עוד אירוע במתחם באותו ערב?',
  'נגישות לאורחים מבוגרים ולכיסאות גלגלים',
];

const KEY = 'wedding-venues-personal-v1';

const fresh = (): PersonalData => ({
  version: 1,
  prefs: structuredClone(DEFAULT_PREFERENCES),
  venues: {},
  compare: [],
  checklistQuestions: [...DEFAULT_CHECKLIST],
});

function normalize(raw: unknown): PersonalData {
  const base = fresh();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<PersonalData>;
  return {
    version: 1,
    prefs: { ...base.prefs, ...r.prefs, weights: { ...base.prefs.weights, ...r.prefs?.weights } },
    venues: r.venues && typeof r.venues === 'object' ? r.venues : {},
    compare: Array.isArray(r.compare) ? r.compare.slice(0, 4) : [],
    checklistQuestions: Array.isArray(r.checklistQuestions) && r.checklistQuestions.length ? r.checklistQuestions : base.checklistQuestions,
  };
}

export function loadPersonal(): PersonalData {
  try {
    const s = localStorage.getItem(KEY);
    return s ? normalize(JSON.parse(s)) : fresh();
  } catch {
    return fresh();
  }
}

export function savePersonal(d: PersonalData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    /* storage unavailable (private mode) — the session still works in memory */
  }
}

export function importPersonal(text: string): PersonalData {
  return normalize(JSON.parse(text));
}

export function notesFor(d: PersonalData, id: string): VenueNotes {
  return (d.venues[id] ??= {});
}
