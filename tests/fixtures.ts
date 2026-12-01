import type { Venue } from '../src/shared/types';

export function venue(over: Partial<Venue> = {}): Venue {
  return {
    id: 'garden-a',
    name: 'גני הדר',
    type: 'garden',
    city: 'רחובות',
    region: 'shfela',
    lat: 31.9,
    lng: 34.8,
    kashrut: 'mehadrin',
    contact: { website: 'https://example.com' },
    features: ['parking', 'bridal_room'],
    sources: [{ url: 'https://example.com', name: 'אתר המקום', accessed: '2026-11-30' }],
    confidence: 'high',
    first_seen: '2026-11-30',
    last_verified: '2026-11-30',
    status: 'active',
    spaces: [
      {
        id: 'main',
        name: 'הגן הגדול',
        kind: 'outdoor',
        capacity_min: 150,
        capacity_max: 450,
        features: ['outdoor_chuppah'],
        pricing: [
          {
            day: 'weekday', season: 'off', price_per_guest: 300, min_guests: 250,
            extras: [
              { name: 'אלכוהול', price: 40, per_guest: true, mandatory: false },
              { name: 'הגברה', price: 5000, per_guest: false, mandatory: true },
            ],
            source: 'https://example.com', date: '2026-11-01', confidence: 'high',
          },
          { day: 'any', season: 'any', price_per_guest: 350, source: 'x', date: '2026-11-01', confidence: 'medium' },
        ],
      },
      { id: 'hall', name: 'האולם', kind: 'indoor', capacity_max: 200, features: ['indoor_chuppah'], pricing: [] },
    ],
    ...over,
  };
}
