// Fixes venues stacked on the same coordinates (a directory's city-centre fallback): geocodes each one's
// street address with Nominatim and moves it when a match is found nearby. Venues that cannot be placed
// keep the city centre and are marked as approximate in their description.
// Usage: npm run fix-locations
import { VENUES_PATH, loadDb, sleep, writeJson } from './lib';
import { geocode } from './geocode';
import { distanceKm } from '../src/shared/extract';
import type { Venue } from '../src/shared/types';

const APPROX = 'המיקום במפה משוער (מרכז היישוב).';
const key = (v: Venue) => `${v.lat.toFixed(5)},${v.lng.toFixed(5)}`;

/** A street address, not just a town name: has a number or differs from the city. */
const hasStreet = (v: Venue) => !!v.address && (/\d/.test(v.address) || v.address.replace(/,.*$/, '').trim() !== v.city.trim());

export async function fixLocations(venues: Venue[]): Promise<{ moved: number; approx: number }> {
  const groups = new Map<string, Venue[]>();
  for (const v of venues) groups.set(key(v), [...(groups.get(key(v)) ?? []), v]);
  let moved = 0;
  let approx = 0;
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    for (const v of group) {
      if (v.locked?.includes('lat') || v.locked?.includes('lng')) continue;
      let hit = null;
      if (hasStreet(v)) {
        const street = v.address!.includes(v.city) ? v.address! : `${v.address}, ${v.city}`;
        hit = await geocode(street, 'il,ps').catch(() => null);
        await sleep(1100);
      }
      if (hit && distanceKm(hit, v) < 20 && distanceKm(hit, v) > 0.02) {
        v.lat = Math.round(hit.lat * 1e6) / 1e6;
        v.lng = Math.round(hit.lng * 1e6) / 1e6;
        if (v.description?.includes(APPROX)) v.description = v.description.replace(' ' + APPROX, '').replace(APPROX, '').trim();
        moved++;
      } else if (!v.description?.includes(APPROX)) {
        v.description = `${v.description ?? ''} ${APPROX}`.trim();
        approx++;
      }
    }
  }
  return { moved, approx };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const db = loadDb();
  fixLocations(db.venues).then(({ moved, approx }) => {
    writeJson(VENUES_PATH, db);
    console.log(`moved ${moved} venues to their street address; ${approx} marked as approximate`);
  });
}
