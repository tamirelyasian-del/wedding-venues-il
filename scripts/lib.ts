import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import type { VenueDb } from '../src/shared/types';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const DATA = join(ROOT, 'data');
export const VENUES_PATH = join(DATA, 'venues.json');

export const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
export const writeJson = (path: string, value: unknown): void =>
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n');

export const loadDb = (path = VENUES_PATH): VenueDb => readJson<VenueDb>(path);

export const today = (): string => new Date().toISOString().slice(0, 10);

/** Latin slug for ids; Hebrew names get transliterated by the caller or fall back to a hash. */
export function slugify(s: string): string {
  const slug = s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (slug) return slug;
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return 'v-' + h.toString(36);
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const USER_AGENT = 'Mozilla/5.0 (compatible; wedding-venues-il/1.0; open wedding-venue map)';

/** GET with a polite user agent, a timeout and a few retries. */
export async function fetchText(url: string, opts: { retries?: number; init?: RequestInit } = {}): Promise<string> {
  const retries = opts.retries ?? 2;
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, {
        ...opts.init,
        headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'he,en;q=0.8', ...(opts.init?.headers ?? {}) },
        signal: AbortSignal.timeout(60_000),
      });
      if (res.status === 404) throw Object.assign(new Error(`404 ${url}`), { notFound: true });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
      return await res.text();
    } catch (e) {
      if ((e as { notFound?: boolean }).notFound || attempt >= retries) throw e;
      await sleep(2000 * (attempt + 1));
    }
  }
}
