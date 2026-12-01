# Scan log

## 2026-12-01 — initial build
- b144: 38 anchor cities in center / south / shfela → 129 venues.
- OpenStreetMap: 219 elements in Israel → 158 new venues, 17 matched existing ones.
- Enriched from the venues' own sites: 8 (Vitrage, Vigo, Dorya, Troya, Tao, Gallery 35, Neeman, Makom BaYam).
- 21 venue sites unreachable from the scanner (dead domains or blocking); skipped.
- Total: 282 venues, 41 halls with known capacity.
- b144 business cards: 118 read → 29 venues got phone / website / social links.
- Enriched from own sites (second pass): Rokach, Dimol Platinum, Donolo, Riverside.

## 2026-12-01 — own-site verification pass (41 sites)
- Sites checked with `site-facts`: 41 (venues with a website and confidence below high; Makom BaYam, Donolo, Dimol Platinum, Riverside done earlier; Luk Rehovot skipped, its link goes to zeazo.cn).
- Verified from own site with capacity (confidence high): Ulamey HaSharon (3 halls, 200/400/700), Kedma Neve Ilan (900), Louie Pardesia (160), Story Afula (150).
- Contact / social / address from own site only: Luca, Sharonit, Pavilion Jerusalem, HaGiva, Arugot Bosem, Shmurata.
- Status set to uncertain: Boogy Club (boogy.co.il is now a bat-mitzvah portal, not the venue).
- No usable facts: Maskit 3 (empty page), Gan HaPekan (site describes catering / ready food only).
- Unreachable: 28 sites (listed in `data/scan-state.json` → `unreachable_sites`). 25 give no response through the proxy or block the scanner; Kalipso returns a 500 page; Ulamey Lesham's link redirects to a blocklist page; Pasha Palace is a Facebook page behind login.
- b144 cards: 115 read → no new kashrut, contact or capacity (first pass already took them); 16 venues got the accessible tag.
