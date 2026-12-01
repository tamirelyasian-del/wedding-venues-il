// Data model for the venue database. Codes are English (stable, URL-safe);
// Hebrew labels live in labels.ts.

export type VenueType = 'hall' | 'garden' | 'villa' | 'beach' | 'restaurant' | 'nature' | 'other';
export type Region =
  | 'north' | 'haifa' | 'sharon' | 'center' | 'tel-aviv'
  | 'jerusalem' | 'shfela' | 'south' | 'eilat';
export type Kashrut = 'rabbanut' | 'mehadrin' | 'badatz' | 'none' | 'unknown';
export type Confidence = 'high' | 'medium' | 'low';
export type VenueStatus = 'active' | 'closed' | 'uncertain';

/** Venue-level features. */
export type VenueFeature =
  | 'parking' | 'accessible' | 'bridal_room' | 'lodging' | 'shuttles' | 'public_transport';

/** Space-level (hall / garden) features. */
export type SpaceFeature =
  | 'outdoor_chuppah' | 'indoor_chuppah' | 'winter_cover' | 'rain_backup' | 'pool' | 'dance_floor' | 'sea_view';

export type Day = 'weekday' | 'friday' | 'motzash' | 'any';
export type Season = 'peak' | 'off' | 'holiday' | 'any';

export interface Source {
  url: string;
  name: string;
  /** ISO date the source was read. */
  accessed: string;
}

export interface Extra {
  name: string;
  price: number;
  /** true: price is per billable guest; false: flat price for the event. */
  per_guest: boolean;
  mandatory: boolean;
}

export interface PriceRow {
  day: Day;
  season: Season;
  /** ILS per guest, including VAT. */
  price_per_guest: number;
  min_guests?: number;
  includes?: string[];
  extras?: Extra[];
  source: string;
  date: string;
  confidence: Confidence;
}

export interface Space {
  id: string;
  name: string;
  kind: 'indoor' | 'outdoor' | 'mixed';
  capacity_min?: number;
  capacity_max: number;
  capacity_seated?: number;
  features: SpaceFeature[];
  pricing: PriceRow[];
}

export interface Venue {
  id: string;
  name: string;
  type: VenueType;
  google_place_id?: string;
  address?: string;
  city: string;
  region: Region;
  lat: number;
  lng: number;
  kashrut: Kashrut;
  kashrut_cert?: string;
  kashrut_notes?: string;
  contact: {
    phone?: string;
    email?: string;
    website?: string;
    instagram?: string;
    facebook?: string;
  };
  policies?: {
    external_vendors?: 'allowed' | 'fee' | 'not_allowed' | 'unknown';
    external_vendor_fee?: string;
    exclusive_vendors?: string[];
    /** Latest end time, "HH:MM". */
    end_time?: string;
    motzash_start_winter?: string;
    motzash_start_summer?: string;
  };
  features: VenueFeature[];
  /** Rough per-guest price range when no detailed price list is known. */
  price_range?: { min: number; max: number; source: string; date: string };
  /** Short summary written in our own words (never copied). */
  description?: string;
  sources: Source[];
  confidence: Confidence;
  first_seen: string;
  last_verified: string;
  status: VenueStatus;
  /** Field paths that were corrected by hand; the nightly merge never overwrites them. */
  locked?: string[];
  /** Halls / gardens in the complex. Empty when not yet known. */
  spaces: Space[];
}

export interface VenueDb {
  updated: string;
  venues: Venue[];
}
