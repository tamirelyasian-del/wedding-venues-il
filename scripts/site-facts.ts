// Fetches a venue's website (home page + a few relevant internal pages) and prints a compact digest:
// only sentences that mention capacity, halls, kashrut, prices, policies, plus emails / phones / social links.
// Used by the nightly scan to enrich venues without reading whole pages.
// Usage: npm run site-facts -- <url> [--pages 4]
import { USER_AGENT, sleep } from './lib';
import { extractCapacities } from '../src/shared/extract';

const KEYWORDS = /אורחים|איש|מוזמנים|מקומות ישיבה|קיבולת|אולם|גן |גן$|חופה|כשר|השגחה|מהדרין|בד"ץ|רבנות|מחיר|₪|ש"ח|למנה|מינימום|חניה|חנייה|נגיש|חדר כלה|לינה|הסעות|ספקים|צלם|די ג'יי|DJ|שעת סיום|מוצאי שבת|מוצ"ש|מקורה|חורף|גשם|בריכה|נוף|ים/;
const LINK_HINT = /אולם|אולמות|גן|גנים|אודות|about|hall|venue|garden|space|kosher|כשרות|מחיר|price|אירועים|events|wedding|חתונ|contact|צור-קשר|צור קשר/i;

function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<(br|p|div|li|h\d|tr|section|article)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/[ \t]+/g, ' ');
}

/** Tries https first (plain-http requests do not pass the session proxy), then the URL as given. */
async function get(url: string): Promise<{ html: string; finalUrl: string } | null> {
  const https = url.replace(/^http:/, 'https:');
  return (await getOnce(https)) ?? (https !== url ? await getOnce(url) : null);
}

async function getOnce(url: string): Promise<{ html: string; finalUrl: string } | null> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'he,en;q=0.8' },
      redirect: 'follow',
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('html')) return null;
    return { html: await res.text(), finalUrl: res.url };
  } catch {
    return null;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const start = args.find((a) => /^https?:/.test(a));
  if (!start) { console.error('usage: npm run site-facts -- <url> [--pages 4]'); process.exit(2); }
  const pagesAt = args.indexOf('--pages');
  const maxPages = pagesAt >= 0 ? Number(args[pagesAt + 1]) || 4 : 4;

  const first = await get(start);
  if (!first) { console.log(JSON.stringify({ url: start, error: 'unreachable' })); return; }
  const origin = new URL(first.finalUrl).origin;
  const pages = [first];
  const links = [...first.html.matchAll(/<a\s[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
    .map(([, href, label]) => {
      try { return { url: new URL(href, first.finalUrl).href, label: htmlToText(label).trim() }; } catch { return null; }
    })
    .filter((l): l is { url: string; label: string } => !!l && l.url.startsWith(origin) && l.url !== first.finalUrl)
    .filter((l) => LINK_HINT.test(decodeURIComponent(l.url)) || LINK_HINT.test(l.label));
  const seen = new Set([first.finalUrl]);
  for (const l of links) {
    if (pages.length >= maxPages) break;
    if (seen.has(l.url)) continue;
    seen.add(l.url);
    await sleep(800);
    const p = await get(l.url);
    if (p) pages.push(p);
  }

  const all = pages.map((p) => p.html).join('\n');
  const sentences = new Set<string>();
  for (const p of pages) {
    for (const raw of htmlToText(p.html).split(/\n|(?<=[.!?])\s/)) {
      const s = raw.replace(/\s+/g, ' ').trim();
      // Keep sentences with a number, or about kashrut / policies: that is where the facts are.
      if (s.length >= 6 && s.length <= 220 && KEYWORDS.test(s) && (/\d/.test(s) || /כשר|השגח|מהדרין|בד"ץ|ספקים|נגיש|חניה|חנייה|מקורה|חדר כלה|לינה/.test(s))) sentences.add(s);
    }
  }
  const text = [...sentences].join('\n');
  const out = {
    url: first.finalUrl,
    pages: pages.map((p) => p.finalUrl),
    title: (first.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').replace(/\s+/g, ' ').trim(),
    capacities: extractCapacities(text),
    emails: [...new Set(all.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) ?? [])].filter((e) => !/\.(png|jpg|webp|svg)$/i.test(e) && !/sentry|wixpress|example/.test(e)).slice(0, 5),
    phones: [...new Set(all.match(/(?:\+972[-\s]?|0)(?:[23489]|5\d|7\d)[-\s]?\d{3}[-\s]?\d{4}|\*\d{4}|1[-]?(?:700|800|599)[-]?\d{2,3}[-]?\d{3}/g) ?? [])].slice(0, 5),
    social: [...new Set(all.match(/https?:\/\/(?:www\.)?(?:instagram|facebook)\.com\/[\w.\-/%]+/g) ?? [])].slice(0, 4),
    facts: [...sentences].slice(0, 60),
  };
  console.log(JSON.stringify(out, null, 1));
}

main().catch((e) => { console.error(e); process.exit(1); });
