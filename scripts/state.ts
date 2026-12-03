// Nightly-scan bookkeeping in data/scan-state.json: rotation cursors and when each venue was last tried
// by each enrichment step, so failed or empty attempts move to the back of the queue.
import { join } from 'node:path';
import { DATA, readJson, today, writeJson } from './lib';

export type AttemptKind = 'site' | 'search' | 'card';

export interface ScanState {
  note?: string;
  cursor: number;
  b144_cursor?: number;
  cities_per_night: number;
  last_run: string | null;
  history: unknown[];
  /** kind -> venue id -> ISO date of the last attempt. */
  attempts?: Partial<Record<AttemptKind, Record<string, string>>>;
}

export const STATE_PATH = join(DATA, 'scan-state.json');
export const loadState = (): ScanState => readJson<ScanState>(STATE_PATH);
export const saveState = (s: ScanState): void => writeJson(STATE_PATH, s);

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

/** True when the venue was tried for this kind within the last `days` days. */
export function triedRecently(s: ScanState, kind: AttemptKind, id: string, days: number, now = today()): boolean {
  const at = s.attempts?.[kind]?.[id];
  return !!at && daysBetween(at, now) < days;
}

export function markAttempts(s: ScanState, kind: AttemptKind, ids: string[], now = today()): void {
  s.attempts ??= {};
  const map = (s.attempts[kind] ??= {});
  for (const id of ids) map[id] = now;
  // keep the file small: forget attempts older than 120 days
  for (const [id, at] of Object.entries(map)) if (daysBetween(at, now) > 120) delete map[id];
}
