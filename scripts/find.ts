// Looks a venue up in the database before adding it (spelling-tolerant Hebrew search).
// Usage: npm run find -- "<name>" ["<city>"]
import { loadDb } from './lib';
import { loadRemoved } from './merge';
import { coreName } from '../src/shared/extract';
import { matchesQuery, normalizeHebrew } from '../src/shared/search';
import { venueText } from '../src/shared/filters';

const [name, city] = process.argv.slice(2);
if (!name) { console.error('usage: npm run find -- "<name>" ["<city>"]'); process.exit(2); }
const core = coreName(name);
const sameCity = (c: string) => !city || normalizeHebrew(c).includes(normalizeHebrew(city)) || normalizeHebrew(city).includes(normalizeHebrew(c));
const hits = loadDb().venues.filter((v) => sameCity(v.city) && (matchesQuery(venueText(v), name) || (core.length >= 3 && matchesQuery(coreName(v.name), core))));
const removed = loadRemoved().filter((r) => sameCity(r.city) && matchesQuery(r.name, core.length >= 3 ? core : name));
for (const v of hits) console.log(`ON MAP   ${v.id} | ${v.name} | ${v.city} | ${v.contact.website ?? ''}`);
for (const r of removed) console.log(`REMOVED  ${r.id} | ${r.name} | ${r.city} | ${r.duplicate_of ? 'duplicate of ' + r.duplicate_of : 'not a venue'}`);
if (!hits.length && !removed.length) console.log('NOT FOUND');
