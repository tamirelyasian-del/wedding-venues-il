// Enriches venues that came from b144 with the facts on their b144 business card:
// kashrut / outdoor / accessibility tags, website, social links, mobile phone and capacity numbers
// parsed from the description (the description itself is never copied).
// Usage: npm run enrich:b144 [-- --n 40]
// Output: work/b144-cards-<date>.json — incoming venues, ready for `npm run merge`.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, fetchText, loadDb, sleep, today, writeJson } from './lib';
import { loadState, markAttempts, saveState, triedRecently } from './state';
import { extractCapacities, isDirectoryUrl, isSuspiciousUrl } from '../src/shared/extract';
import { KASHRUT_RANK } from '../src/shared/labels';
import type { Kashrut, Space, Venue, VenueFeature } from '../src/shared/types';

interface Card {
  Description?: string;
  WebSite?: string;
  FAddress?: string;
  InstagramAddress?: string;
  MobilePhone?: string;
  SubCategories?: unknown;
  Additionals?: unknown;
}

function parseCard(html: string): Card | null {
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return null;
  try {
    return JSON.parse(m[1])?.props?.pageProps?.initialMemberPageData ?? null;
  } catch {
    return null;
  }
}

/** Tag lists arrive as arrays of {link, name} (or, on some pages, as a string holding that list). */
function tagNames(s: unknown): string[] {
  if (Array.isArray(s)) return s.map((x) => String((x as { name?: unknown })?.name ?? '').trim()).filter((x) => x && x !== 'None');
  if (typeof s === 'string') return [...s.matchAll(/'name':\s*'([^']*)'/g)].map((m) => m[1].trim());
  return [];
}

function url(u?: string): string | undefined {
  if (!u || u === 'None') return undefined;
  try {
    const x = new URL(/^https?:\/\//i.test(u.trim()) ? u.trim() : `https://${u.trim()}`);
    decodeURI(x.href);
    return x.hostname.includes('.') && !isSuspiciousUrl(x.href) ? x.href : undefined;
  } catch {
    return undefined;
  }
}

function toIncoming(v: Venue, card: Card, cardUrl: string): Partial<Venue> {
  const tags = new Set([...tagNames(card.SubCategories), ...tagNames(card.Additionals)]);
  const inc: Partial<Venue> = { id: v.id, name: v.name, city: v.city };

  let kashrut: Kashrut | null = null;
  if (tags.has('כשר למהדרין')) kashrut = 'mehadrin';
  else if (tags.has('כשר')) kashrut = 'rabbanut';
  if (kashrut && KASHRUT_RANK[kashrut] > KASHRUT_RANK[v.kashrut]) inc.kashrut = kashrut;

  const features: VenueFeature[] = [];
  if (tags.has('גישה לנכים')) features.push('accessible');
  if (features.length) inc.features = features;

  const contact: Venue['contact'] = {};
  const site = url(card.WebSite);
  if (site && !isDirectoryUrl(site) && !v.contact.website) contact.website = site;
  const fb = url(card.FAddress);
  if (fb && /facebook\.com/.test(fb) && !v.contact.facebook) contact.facebook = fb;
  const ig = url(card.InstagramAddress);
  if (ig && /instagram\.com/.test(ig) && !v.contact.instagram) contact.instagram = ig;
  if (card.MobilePhone && /^0\d{1,2}-?\d{7}$/.test(card.MobilePhone.trim()) && !v.contact.phone) contact.phone = card.MobilePhone.trim();
  if (Object.keys(contact).length) inc.contact = contact;

  const outdoor = tags.has('תחת כיפת השמים');
  if (!v.spaces.length) {
    const caps = extractCapacities(card.Description ?? '');
    if (caps.length) {
      inc.spaces = caps.map((c, i): Space => ({
        id: caps.length === 1 ? 'main' : `space-${i + 1}`,
        name: caps.length === 1 ? (v.type === 'garden' ? 'הגן' : 'האולם') : `אולם ${i + 1}`,
        kind: outdoor ? (v.type === 'garden' ? 'outdoor' : 'mixed') : v.type === 'garden' ? 'mixed' : 'indoor',
        ...(c.min != null ? { capacity_min: c.min } : {}),
        capacity_max: c.max,
        features: outdoor ? ['outdoor_chuppah'] : [],
        pricing: [],
      }));
    }
  }
  if (outdoor && v.type === 'hall' && /גן/.test(v.name)) inc.type = 'garden';
  inc.sources = [{ url: cardUrl, name: 'b144', accessed: today() }];
  if (v.confidence === 'low' && (inc.kashrut ?? v.kashrut) !== 'unknown' && (inc.spaces?.length || v.spaces.length)) inc.confidence = 'medium';
  return inc;
}

async function main() {
  const args = process.argv.slice(2);
  const n = Number(args[args.indexOf('--n') + 1] || 40);
  const db = loadDb();
  const state = loadState();
  const todo = db.venues
    .map((v) => ({ v, card: v.sources.find((s) => /b144\.co\.il\/b144_sip\//.test(s.url))?.url }))
    .filter((x): x is { v: Venue; card: string } => !!x.card && x.v.status !== 'closed')
    // Re-read a card only when facts are still missing and it was not read in the last 30 days.
    .filter(({ v }) => (!v.spaces.length || v.kashrut === 'unknown' || !v.contact.website || !v.contact.phone) && !triedRecently(state, 'card', v.id, 30))
    .slice(0, n);

  const out: Partial<Venue>[] = [];
  for (const { v, card } of todo) {
    try {
      const c = parseCard(await fetchText(card));
      if (c) out.push(toIncoming(v, c, card));
    } catch (e) {
      console.warn(`${v.name}: ${(e as Error).message}`);
    }
    await sleep(1500);
  }
  markAttempts(state, 'card', todo.map(({ v }) => v.id));
  saveState(state);
  mkdirSync(join(ROOT, 'work'), { recursive: true });
  const file = join(ROOT, 'work', `b144-cards-${today()}.json`);
  writeJson(file, out);
  const count = (k: keyof Venue) => out.filter((x) => x[k] != null).length;
  console.log(`read ${todo.length} cards → kashrut ${count('kashrut')}, contact ${count('contact')}, spaces ${count('spaces')} → ${file}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
