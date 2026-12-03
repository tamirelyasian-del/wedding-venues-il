# Scan log

## 2026-12-01 — initial build
- b144: 38 anchor cities in center / south / shfela → 129 venues.
- OpenStreetMap: 219 elements in Israel → 158 new venues, 17 matched existing ones.
- Enriched from the venues' own sites: 8 (Vitrage, Vigo, Dorya, Troya, Tao, Gallery 35, Neeman, Makom BaYam).
- 21 venue sites unreachable from the scanner (dead domains or blocking); skipped.
- Total: 282 venues, 41 halls with known capacity.
- b144 business cards: 118 read → 29 venues got phone / website / social links.
- Enriched from own sites (second pass): Rokach, Dimol Platinum, Donolo, Riverside.

## 2026-12-03
- b144 rotation (ראשון לציון, פתח תקווה, חולון, בת ים, ראש העין, שוהם): 40 venues found → 9 new, 31 updated. Total now 291 venues, 44 spaces.
- b144 business cards: 40 read → 2 got new contact details; no kashrut or capacity found.
- Own-site enrichment: 0. Only 2 of tonight's 25-venue batch have a website (westevents.co.il, alenby.co.il), and both were unreachable from the scanner, so they were skipped.
- Code to fix (not changed tonight): `scripts/next-batch.ts` doesn't favour venues that have a website, and skipping a venue doesn't change its order. So the same 25 venues with no website (mostly OSM-only entries) will come back every night. Suggest ranking venues with `contact.website` first and moving venues tried without success to the back of the queue (e.g. record a `last_attempted` date in scan-state).

## 2026-12-03 — fixes after the first nightly runs
- Runs on 12-02 and 12-03 (00:18) could not reach the repository: the scheduled task started a fresh session with no repository attached. Fixed: the task now wakes a dedicated session that has the repository checked out.
- The 12-03 test run merged b144 rediscoveries over 27 venues verified on their own sites (e.g. Vitrage lost "מהדרין" and "high" confidence; Vigo got duplicate halls). Fixed in `merge`: less reliable data only fills gaps and never lowers confidence; "unknown" never replaces a known value. The 27 venues were restored.
- Batch selection fixed as suggested: `next-batch --mode site|search --mark` — venues with an own website first, attempts recorded in scan-state so failures rotate to the back; b144 cards are re-read at most every 30 days.
- b144 rotation moved to the Sharon (center / south / shfela were fully scanned on 12-01).
- Suspicious link domains (redirectors such as zeazo.cn) are now rejected; one removed.

## 2026-12-03 (second run: step 2 only, with the fixed next-batch)
- Site queue (20, marked): 3 directory pages that were stored as "websites" were skipped (barbatmitzva.co.il, smahot.co.il, rol.co.il). 14 sites were unreachable, including 1 bot filter (mamila.co.il answers 502 to the scanner's own user agent; not worked around). 3 read: מקום בים (Instagram/Facebook), גן הפקאן (email; the site mainly describes a kosher catering business), הגבעה (Instagram/Facebook). Capacity figures on makombayam.com come from generic blog text, not clearly this venue's own, so they were not recorded.
- Search queue (10, marked): 2 skipped because their names are generic ("אולם אירועים" in Lod, "אולם שמחות" in Mateh Binyamin). For the other 8, the searches found only directories and no official site, so nothing was written.
- Enriched: 3. New: 0.
- Code to fix: the site queue still includes venues whose `contact.website` is a directory page (barbatmitzva, smahot, rol.co.il). Suggest flagging these domains like other suspicious links, or moving them to the search queue. Also, 14 of 17 own sites were unreachable through the proxy (some return 403/502 to every client); expect low yield from the site queue.
- Fixed after the second run: directory pages (barbatmitzva, smahot, rol, b144 mini-sites, Facebook/Instagram…) are no longer treated as a venue's website — 7 such links moved to sources / social fields, and those venues now go to the search queue.
