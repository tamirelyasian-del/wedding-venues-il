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

## 2026-12-04
- b144 rotation (נתניה, הרצליה, רעננה, כפר סבא, הוד השרון, כפר יונה): 28 venues found → 22 new, 6 updated. Total now 313 venues, 48 spaces.
- b144 business cards: 40 read → no new kashrut, contact or capacity details.
- Site queue (20, marked): 13 sites read, 7 unreachable (lordim, the-q, globus-events, natalya, vinosocca, duce, haoman17.mefik). Enriched 11: אולמי השרון, לוקא, שרונית, 5.91, החצר האחורית (rabbanut, 50–200), ערוגות בשם, לואי פרדסיה (up to 160), הרמוניה וילג', אקפלה (100–230), מצפה ים (rabbanut Netanya, lodging), Riverside (up to 250 seated).
- Not recorded because the sources conflict or are unclear: Ulamey HaSharon's hall sizes (the site lists 200/400/700 but says it has two halls); Mizpe Yam's capacity (the site gives both 130 and 150); Arugot Bosem's phone (the site shows 1-700-509-999 while 1700509599 is stored); 5.91's maximum (the site gives only a 200-guest minimum).
- Venues to check: boogy.co.il is now a bat-mitzvah portal, not the בוגי קלאב venue site, so its website link should probably be moved to sources. maskit3.co.il returns an empty page.
- Search queue (10, marked): the Or Yehuda community-centre sports hall was skipped (not a wedding venue). For the other 9, only directories, ticketing pages or a sponsored article came up and no official site, so nothing was written. A Tickchak page gives קסנאדו's address as בן ציון גליס 50, while סמטת התבור 1 is stored; this was not changed because only one weak source supports it.
- Enriched: 11. New: 22.

## 2026-12-05
- b144 rotation (אבן יהודה, קדימה, תל מונד, חדרה, תל אביב, יפו): 29 venues found → 14 new, 15 updated. Total now 327 venues, 57 spaces.
- b144 business cards: 40 read → 1 kashrut, 3 contact details.
- Site queue (13 offered, marked): alegria.mitchatnim.co.il was skipped because it is a directory mini-site. 4 sites were unreachable (nour28, gafna.net, maale5, ganey-elize). Enriched 8: רפאל אירועים (two halls, up to 110 and up to 270; badatz mehadrin), קדמא נווה אילן (up to 900, 700 parking spaces), שמורתה (garden up to ~1000, Kibbutz Afek), סטורי עפולה (up to 150; Afula rabbanut), דימול פלטינום (Instagram, parking), דונולו (email), Pavilion ירושלים (email, Facebook), רוטשילד 57 (contact details).
- Search queue (10, marked): אפטאון פתח תקווה → official site up-t.co.il (named in its page title and linked from its b144 card); up to 400 guests, contact details. For the other 9, only directories came up and nothing was written.
- Enriched: 9. New: 14.
- Venues to check: רוטשילד 57's own site describes meeting rooms for rent, not a wedding venue. A person should decide whether it belongs on the map (its status was not changed). Its previously stored Instagram link contained web-proxy tracking parameters (fireglass) taken from a b144 card and has been replaced with the clean link. Suggest that enrich:b144 strip query strings from social links.

## 2026-12-06
- b144 rotation (רמת גן, גבעתיים, בני ברק, ירושלים, מבשרת ציון, אבו גוש): 43 venues found → 26 new, 17 updated. Total now 353 venues, 68 spaces.
- OpenStreetMap (Sunday): the first run failed ("all Overpass mirrors failed"). A later retry succeeded: 219 elements → 9 matched existing venues, 0 new.
- b144 business cards: 40 read → 6 contact details.
- Site queue (6 offered, marked): 1 unreachable (view-garden.co.il). Enriched 4: וואהל סנטר (hall seating 180 at tables, park up to 3,000; paid public parking next door), אורכדיה (up to 420), בית ישראל ירושלים (badatz Edah HaChareidit; היכל הגפן 600 + second hall 220), מרכז ציפורי (rabbanut Jerusalem, badatz on request; lawn and tent for ~400; lodging).
- Search queue (10, marked): no official site found for any; nothing written.
- Enriched: 4. New: 26.
- Venues to check: סיטי הול ירושלים — city-hall.online now redirects to an expired-domain marketplace. The venue may have closed, but its status was not changed. Possible duplicates for a person to review (validate does not catch them): "אולמי אליסון ארועים ושמחות" and "אליסון, אולם אירועים" (both in Ramla); "אולמי הרודיון" and "תרין אירועים" (both at אליעזר מזל 16, ראשון לציון — maybe a rename).
- Code to fix: the site queue had only 6 candidates tonight, so most venues that have a website are now on their 14-day retry wait. Expect smaller site batches until those waits run out.

## 2026-12-07
- b144 rotation (מעלה אדומים, גוש עציון, מטה יהודה, חיפה, קריית ביאליק, קריית אתא): 22 venues found → 16 new, 6 updated. Total now 369 venues, 71 spaces.
- b144 business cards: 40 read → 1 contact detail.
- Site queue (4 offered, marked): 2 skipped because the stored "website" is a directory (mekomot-eruim.co.il for אחוזת דוד בגלבוע; linot.co.il, a lodging portal, for סער חי נהריה). hamirpeset.com was unreachable. Enriched 1: אצולת העמק עפולה (parking incl. underground, accessible, bridal suites, contact details). The site runs 3 venues in Afula and Beit She'an without saying clearly which hall is where, so no hall sizes were recorded.
- Search queue (10, marked): מ.ס.ר שילת בע"מ was skipped (a company name at the same address as כוכב סגול). For the other 9, no official site was found and nothing was written.
- Enriched: 1. New: 16.
- Venues to check: מופת יהוד is the Mofet culture hall (a venue for shows), probably not a wedding venue. Possible duplicates: "המרפסת" and "המרפסת בת ים" (both Bat Yam); "גני סאם", "אקסייט אירועים" and "דניאל את מייקל" (all at החרושת 6, אור יהודה); "כוכב סגול" and "מ.ס.ר שילת" (both at שמחה הולצברג 16, רמלה). Earlier ones are still open: אליסון ×2 in Ramla, הרודיון/תרין.
- Code to fix: add mekomot-eruim.co.il and linot.co.il to the directory-domain list so they go to the search queue. Consider a validate warning for two venues that share an exact address. The site queue is nearly empty while venues wait for their 14-day retry, so most of the night's value now comes from discovery.

## 2026-12-01 — own-site verification pass (41 sites)
- Sites checked with `site-facts`: 41 (venues with a website and confidence below high; Makom BaYam, Donolo, Dimol Platinum, Riverside done earlier; Luk Rehovot skipped, its link goes to zeazo.cn).
- Verified from own site with capacity (confidence high): Ulamey HaSharon (3 halls, 200/400/700), Kedma Neve Ilan (900), Louie Pardesia (160), Story Afula (150).
- Contact / social / address from own site only: Luca, Sharonit, Pavilion Jerusalem, HaGiva, Arugot Bosem, Shmurata.
- Status set to uncertain: Boogy Club (boogy.co.il is now a bat-mitzvah portal, not the venue).
- No usable facts: Maskit 3 (empty page), Gan HaPekan (site describes catering / ready food only).
- Unreachable: 28 sites (listed in `data/scan-state.json` → `unreachable_sites`). 25 give no response through the proxy or block the scanner; Kalipso returns a 500 page; Ulamey Lesham's link redirects to a blocklist page; Pasha Palace is a Facebook page behind login.
- b144 cards: 115 read → no new kashrut, contact or capacity (first pass already took them); 16 venues got the accessible tag.

## 2026-12-08
- b144 rotation (טירת כרמל, עתלית, זכרון יעקב, בנימינה, נהריה, עכו): 22 venues found → 8 new, 14 updated. Total now 377 venues, 76 spaces.
- b144 business cards: 40 read → 5 contact details. The two venues whose directory links were removed yesterday (mekomot-eruim, linot) did not get them back.
- Site queue (4 offered, marked): 2 skipped as directories (halls.co.il, the "venue" פורטל halls in Nahariya, which is probably the portal itself; rest.co.il for מסעדת אינדיאנה). Enriched 2: בורג' בנימינה (lawn terraces 600 seated; external vendors allowed; parking, accessible), טופז על הים עכו (3 halls of 100–1,000; upper hall 1,000; several kashrut options).
- Search queue (10, marked): "זילברמן רחל (עו"ד)" was skipped because it is a lawyer's office, not a venue. For the other 9, no official site was found and nothing was written.
- Enriched: 2. New: 8.
- Venues to check: זילברמן רחל (עו"ד), רמת גן — not a venue, should probably be removed (b144 discovery picked it up). פורטל halls, נהריה — probably the halls.co.il directory, not a venue. Possible duplicate: "קסנדו" (התבור) and "קסנאדו - אירועים" (סמטת התבור 1), both in Petah Tikva. בראשית כנסים ואירועים: the only b144 listing found under that name is a hall in Jerusalem, so check its city. validate still shows the same 8 shared-address warnings (none merged; waiting for a decision).
- Code to fix: add halls.co.il and rest.co.il to the directory-domain list. discover:b144 should skip listings whose names mark a professional rather than a venue (e.g. עו"ד).

## 2026-12-09
- b144 rotation (כרמיאל, צפת, טבריה, עפולה, נצרת, יקנעם): 20 venues found → 13 new, 7 updated. Total now 390 venues, 82 spaces.
- b144 business cards: 25 read → 8 contact details.
- Site queue (2 offered, marked): tetvav.co.il was unreachable. Enriched 1: אלבי מגדל העמק. Its own site gives capacity up to 250, replacing the 300 from b144, and says external vendors are allowed.
- Search queue (10, marked): the generic "אולם אירועים" in מועצה אזורית שפיר was skipped. For the other 9, no official site was found and nothing was written.
- Enriched: 1. New: 13.
- Venues to check: דום אקספו (מועצה אזורית תמר) is an inflatable concert and conference dome in Ein Bokek for about 5,000 people, probably not a wedding venue. גני בראשית is listed in תל שבע, but the one article found places it at the foot of Tel Be'er Sheva near Omer, so check its city. Still open from earlier nights: 8 shared-address warnings, Xanadu ×2, Alison ×2, the lawyer's listing in Ramat Gan.

## 2026-12-10
- b144 rotation (קריית שמונה, רמת ישי, גליל עליון, עמק יזרעאל, אילת, ראשון לציון): 57 venues found → 14 new, 43 updated. Total now 404 venues, 84 spaces.
- b144 business cards: 14 read → 4 contact details.
- Site queue (4 offered, marked): 3 unreachable (ruoclub.co.il, biankini.co.il, sipur-ahava.co.il). Enriched 1: בקתה ביער, בית אורן (garden up to 600; rabbanut Hof HaCarmel).
- Search queue (10, marked): שקמו יזמות וניהול בע"מ was skipped (a company, not a venue). No official site found for the rest, and nothing was written.
- Enriched: 1. New: 14.
- Venues to check: שקמו יזמות וניהול בע"מ (מודיעין עילית) is not a venue (from b144 discovery). Possible duplicates in Ofakim: "אליבה - גן ואולם אירועים" (ירמיהו 34), "אליבה מתחם אירועים וכנסים" (מרכז מסחרי חדש 27) and "אליבא" (המסגר). Still open: the 8 shared-address warnings, Xanadu ×2, Alison ×2, the lawyer's listing, Dome Expo, פורטל halls.
- Code to fix: b144 discovery keeps adding non-venues whose names end in בע"מ / עו"ד; filter them out.

## 2026-12-11
- b144 rotation (פתח תקווה, חולון, בת ים, ראש העין, שוהם, מודיעין): the rotation has wrapped back to the center. 32 venues found → 1 new (אולמי אמור, פתח תקווה), 31 updated. Total now 405 venues, 84 spaces.
- b144 business cards: 1 read → nothing new.
- Site queue: empty. Every venue with a website is waiting out its 14-day retry window.
- Search queue (10, marked): 3 skipped because the names are people, not venues (בסונוב תמרה, דהן שלמה, עמרן; all Ashdod). No official site was found for the other 7, and nothing was written.
- Enriched: 0. New: 1.
- Venues to check: בסונוב תמרה, דהן שלמה and עמרן (Ashdod) look like private people's or businesses' names rather than venues. Still open: the 8 shared-address warnings, Xanadu ×2, Alison ×2, Aliva ×3, the lawyer's listing, the company names (שכמו, מ.ס.ר שילת), Dome Expo, פורטל halls.
- Code to fix: with the site queue empty and the b144 rotation repeating cities, nightly yield is now close to zero. Suggest extending the b144 city list (more northern and southern towns), or running enrichment only every few days until retry windows open again.

## 2026-12-12
- b144 rotation (לוד, רמלה, יהוד, אור יהודה, גני תקווה, קריית אונו): 26 venues found → 0 new, 26 updated. Total stays at 405 venues, 84 spaces.
- b144 business cards: none due (all read within the last 30 days).
- Site queue: empty (all on retry wait).
- Search queue (10, marked): no official site found for any; nothing written.
- Enriched: 0. New: 0.
- Venues to check: "סיביו" (גולני 12) and "סיוויו" (יפה נוף), both Ashkelon, are probably the same venue. b144 lists רפאלי מרכז אירועים at צהל 5, which is the stored address of "שבא מתחם לאירועי בוטיק", so they may be related. Everything listed on earlier nights is still open.
- Code to fix: for the second night in a row the scan produced nothing. The b144 city list has been exhausted and the site queue is on retry wait. Until the city list is extended or the retry windows open (around 2026-12-17 for the first site batch), the nightly run mostly repeats work.

## 2026-12-13
- b144 rotation (נס ציונה, באר יעקב, באר שבע, אשדוד, אשקלון, קריית גת): 42 venues found → 6 new, 36 updated. Total now 411 venues, 85 spaces.
- OpenStreetMap (Sunday): failed twice ("all Overpass mirrors failed"); skipped for tonight.
- b144 business cards: 6 read → 1 contact detail.
- Site queue (2 offered, marked): enriched 2: טירה על הים אשדוד (garden and hall, 50–380; contact details), מרכז אור מנחם אשדוד (Instagram; a community center with an events hall).
- Search queue (10, marked): 3 skipped: LTD PHARMACEUTICAL STEBA (a company), זרריב אורן (a person's name, same address as אולמי דניאל), אולמי אגמים (searched on 12-10 with no result). No official site was found for the other 7, and nothing was written.
- Enriched: 2. New: 6.
- Venues to check: "LTD PHARMACEUTICAL STEBA" (נס ציונה) is a pharmaceutical company, not a venue, and should be removed. Possible duplicates: "אולמי אגמים" (נהריים) and "אולמי אגמים גן אירועים" (קישון 22), Beersheba; "טירה - אירועים על הים" (מפקורה 2) and "הטירה הכחולה" (משה דיין 20), Ashdod. Everything listed on earlier nights is still open.

## 2026-12-14
- b144 rotation (שדרות, נתיבות, אופקים, דימונה, ערד, ירוחם): 16 venues found → 1 new (גני דניאל, דימונה), 15 updated. Total now 412 venues, 86 spaces.
- b144 business cards: 1 read → nothing new.
- Site queue (1 offered, marked): skipped because daniel.indexm.co.il is a directory mini-site (indexm), not the venue's own site.
- Search queue (10, marked): "א .תבל השקעות" (Gedera) was skipped because it is an investment company. For the other 9, only directory listings came up and no official site, so nothing was written.
- Enriched: 0. New: 1.
- Venues to check: א .תבל השקעות (גדרה) is not a venue. Possible duplicate: "גני דניאל" and "אולמי דניאל", both in Dimona. Everything listed on earlier nights is still open.
- Code to fix: add indexm.co.il to the directory-domain list (with halls.co.il and rest.co.il from 12-08).

## 2026-12-15
- b144 rotation (מצפה רמון, עומר, להבים, שער הנגב, חוף אשקלון, רחובות): 19 venues found → 1 new (אולמי ויקס - היכל תרבות, רחובות), 18 updated. Total now 413 venues, 86 spaces.
- b144 business cards: 1 read → nothing new.
- Site queue: empty (retry windows still closed).
- Search queue (10, marked): 8 searched (two pairs were duplicates, see below). Only directory listings came up and no official site, so nothing was written.
- Enriched: 0. New: 1.
- Venues to check: near-certain duplicates: "אולמי כינור דוד - חזן" (תעשיה מזרח 9926) and "אולמי כינור דוד" (האומן), Beit Shemesh; "חצר המלכה, גן ארועים" (אזור תעשיה כנות) and "חצר המלכה, גן ארועים , המלכה" (גדרה). Everything listed on earlier nights is still open.

## 2026-12-16
- b144 rotation (יבנה, גדרה, מזכרת בתיה, קריית עקרון, בית שמש, גן יבנה): 30 venues found → 1 new (טרוסא אירועים, גדרה), 29 updated. Total now 414 venues, 86 spaces.
- b144 business cards: 1 read → nothing new.
- Site queue (1 offered, marked): enriched ארמונות אור, ירושלים. Badatz Edah HaChareidit; 2 halls up to 400; outdoor courtyard for the chuppah; parking, accessible.
- Search queue (10, marked): 9 searched ("בי אנד איי" and "הפרדס" share an address and were searched together). Only directory listings came up and no official site, so nothing was written.
- Enriched: 1. New: 1.
- Venues to check: possible duplicate: "בי אנד איי גני אירועים" and "הפרדס בית לאירועים", both at פיינשטיין 9082, Rehovot. Everything listed on earlier nights is still open.
