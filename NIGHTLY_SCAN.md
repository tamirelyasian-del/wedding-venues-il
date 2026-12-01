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

## 1. Discover new venues (cheap, scripted)
```bash
npm run discover:b144             # next 6 cities in rotation (cursor in data/scan-state.json)
npm run merge -- work/b144-$(date +%F).json
npm run enrich:b144 -- --n 40     # tags, links and capacity numbers from b144 business cards
npm run merge -- work/b144-cards-$(date +%F).json
```
Once a week (Sunday) also run OpenStreetMap:
```bash
npm run discover:osm
npm run merge -- work/osm-$(date +%F).json
```
If a site fails or blocks, skip it for tonight — never work around a block.
Google Places (`npm run discover:google`) is disabled until an API key is configured.

## 2. Enrich the next batch (the valuable part)
```bash
npm run next-batch -- --n 25
```
For each venue printed, read **its own website first**:
```bash
npm run site-facts -- <website>   # compact digest: capacity numbers, kashrut lines, phones, emails, social
```
(WebFetch may not reach small Israeli sites from the cloud sandbox; `site-facts` goes through the
session proxy. Unreachable or blocking sites are skipped — never spoof a browser to get around a block.)
Read the digest sentences carefully: blog-style pages often mention generic guest counts that are not
the venue's own capacity — only record numbers that clearly describe this venue. Extract only facts and write them as partial venues into `work/enrich-YYYY-MM-DD.json`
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

Then:
```bash
npm run merge -- work/enrich-$(date +%F).json
```
`merge` never overwrites fields listed in a venue's `locked` array (manual corrections).

## 3. Check and publish
```bash
npm run validate && npm test && npm run build
```
Fix any validation error you introduced (usually a duplicate: merge the two records into one and
delete the other). Then append a short entry to `data/scan-log.md`:
`## YYYY-MM-DD` · new venues · enriched venues · problems.

Commit only `data/` changes with message `nightly scan YYYY-MM-DD: +N new, M enriched` and push to
`main`. The GitHub Action rebuilds and redeploys the site. Do not change code in the nightly run; if
code needs fixing, describe it in `data/scan-log.md` instead.
