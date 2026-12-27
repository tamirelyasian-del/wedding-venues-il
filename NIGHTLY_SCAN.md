# Nightly scan — instructions for the scheduled Claude session

You are the nightly maintainer of the open wedding-venue map for Israel ("אולמות על המפה").
Work in this repository on branch `main`. Finish within one session; a partial night is fine.

## 0. Setup
```bash
git config user.name "tamirelyasian-del"
git config user.email "283930538+tamirelyasian-del@users.noreply.github.com"   # never a personal email
npm ci
npm test && npm run validate      # must pass before you change anything
```

## Search area
Only the band from **Netanya (inclusive) to Beit Kama (inclusive)** is scanned — `SCAN_BAND` in
`scripts/regions.ts`. b144 discovery rotates through `data/b144-cities.json` (every b144 city page in the
band, north to south; rebuild with `npm run b144-cities`), OpenStreetMap is queried for the band only, and
`next-batch` only offers venues inside it. Venues already on the map outside the band stay; do not delete
them, just do not scan them.

## 1. Discover new venues (cheap, scripted)
```bash
npm run discover:b144             # next 6 cities of data/b144-cities.json (cursor in data/scan-state.json)
npm run merge -- work/b144-$(date +%F).json
npm run enrich:b144 -- --n 40     # tags, links and capacity numbers from b144 business cards
npm run merge -- work/b144-cards-$(date +%F).json
```
Dapei Zahav (d.co.il) — all 491 listed businesses were read on 2026-12-20; the listing pages are re-read
every 30 days and only new businesses are then read (queue in `data/dapei-queue.json`):
```bash
npm run discover:dapei
npm run merge -- work/dapei-$(date +%F).json
```

Web search — for each city that `discover:b144` scanned tonight, run one or two searches such as
`אולם אירועים ב<עיר>` and `גן אירועים <עיר> חתונה`. From the results, note venues that are clearly event
venues in that city (a venue's own site, an article or a directory entry naming it). Check each name with
`npm run find -- "<name>" "<city>"` and keep only the ones reported NOT FOUND. Write them to
`work/web-YYYY-MM-DD.json` as `[{ "name", "city", "address"?, "website"?, "phone"?, "source_url", "source_name" }]`
(the website only when it is the venue's own site), then:
```bash
npm run web-candidates -- work/web-$(date +%F).json   # geocodes, keeps the band, skips known/removed
npm run merge -- work/web-incoming-$(date +%F).json
```

Once a week (Sunday) also run OpenStreetMap:
```bash
npm run discover:osm
npm run merge -- work/osm-$(date +%F).json
```
If a site fails or blocks, skip it for tonight — never work around a block.
Google Places (`npm run discover:google`) is disabled until an API key is configured.

## 2. Enrich the next batches (the valuable part)
Two queues; `--mark` records tonight's attempt so venues that fail or yield nothing move to the back
(site: retried after 14 days, search: after 30 days). Always pass `--mark`.

**a. Venues with their own website (~20):**
```bash
npm run next-batch -- --mode site --n 20 --mark
npm run site-facts -- <website>   # for each: compact digest of capacity / kashrut lines, phones, emails, social
```
(WebFetch may not reach small Israeli sites from the cloud sandbox; `site-facts` goes through the
session proxy. Unreachable or blocking sites are skipped — never spoof a browser to get around a block.)
Read the digest sentences carefully: blog-style pages often mention generic guest counts that are not
the venue's own capacity — only record numbers that clearly describe this venue.

**b. Venues without a website (~10):**
```bash
npm run next-batch -- --mode search --n 10 --mark
```
For each, run one web search like `<name> <city> אולם אירועים` (or `גן אירועים`). Accept a result as the
venue's official site only if the domain or page title clearly names this venue in this city; never an
index, directory, social network or review site. When accepted, set `contact.website`, add the search
result as a source, and read it with `npm run site-facts` in the same night. If nothing clear is found,
write nothing for that venue.

**Write the findings** as partial venues into `work/enrich-YYYY-MM-DD.json`
(a JSON array; include `id`, `name`, `city`, and only the fields you actually found):

- `spaces[]`: one entry per hall / garden with `id` (stable latin slug), `name`, `kind`
  (indoor/outdoor/mixed), `capacity_min`, `capacity_max`, `features`, `pricing` (only real published
  prices, with `source` URL, `date` and `confidence`).
- `kashrut` (rabbanut / mehadrin / badatz / none) and `kashrut_cert` (e.g. "בהשגחת הרב לנדאו").
- `contact` (phone, email, website, instagram, facebook), `address`.
- `policies` (external vendors, exclusive vendors, end time, motzash start times).
- `features` (parking, accessible, bridal_room, lodging, shuttles, public_transport).
- `price_range` `{min,max,source,date}` when only a rough per-guest range is published.
- `description`: ≤ 2 sentences **in your own words** in Hebrew. Never copy marketing text.
- `sources`: add every page you used `{url, name, accessed}`.
- `confidence`: `high` only when read on the venue's own site this night; `medium` when two
  independent sources agree; otherwise `low`. Set `last_verified` to today.
- Venue closed / site says it no longer operates → `status: "closed"`; unsure → `"uncertain"`.

Rules: facts only; no photos, reviews or copied paragraphs; at most ~60 page fetches per night;
respect robots.txt; never fill a field by guessing — omit it instead.

How merging protects data: records with lower confidence than what is stored only fill gaps (they never
overwrite, never lower confidence); "unknown"/empty values never replace known ones; fields listed in a
venue's `locked` array are never touched; suspicious link domains are rejected by `validate`.
Venues removed by hand are listed in `data/removed.json`: scan results for a duplicate are routed to the
venue it duplicates, and results for a non-venue are dropped, so neither comes back. To remove another
venue, add it there (with `duplicate_of` when it is a duplicate) and delete its record from `venues.json`.

Then:
```bash
npm run merge -- work/enrich-$(date +%F).json
```

## 3. Check and publish
```bash
set -o pipefail          # so `... | tail` can't hide a failing step
npm run fix-locations    # venues stacked on a city-centre point → geocode their street address
npm run validate && npm test && npm run build
```
Never commit or push unless this exits 0. If you shorten the output with `| tail`, keep `set -o pipefail`
(otherwise the pipe reports tail's success and a validation error slips through, as on 2026-12-27).
Links are percent-encoded automatically by `web-candidates` and `merge`, so a Hebrew URL from a search
result is fine to pass in as is.
`validate` also prints `!` warnings for venues that share an exact street address. They never fail the
build: list new ones in the scan log for a person to review, and don't merge them yourself (one building can
hold several real halls).
Fix any validation error you introduced (usually a duplicate: merge the two records into one and
delete the other). Then append a short entry to `data/scan-log.md`:
`## YYYY-MM-DD` · new venues · enriched venues · problems.

Commit only `data/` changes (including `data/scan-state.json`, which holds the rotation and attempt history) with message `nightly scan YYYY-MM-DD: +N new, M enriched` and push to
`main`. The GitHub Action rebuilds and redeploys the site. Do not change code in the nightly run; if
code needs fixing, describe it in `data/scan-log.md` instead.
