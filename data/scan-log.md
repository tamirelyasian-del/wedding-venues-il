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

## 2026-12-07 — own-site pass (33 sites) and b144 cards
- Sites checked with `site-facts`: 33 (every venue with a website and confidence below high; Makom BaYam, Donolo, Dimol Platinum and Riverside are already high, and Luk Rehovot has no website stored, so none of them were in the set). All 33 marked as tried in `attempts.site`.
- Enriched from own site: סקויה מעלה החמישה (confidence high): badatz Yoreh De'ah (Rav Mahfud), phone and email, accessible (ground floor, 8 accessible parking spaces), parking. The site gives a 150-guest minimum but no maximum, so no hall was recorded. סער חי נופש ואירועים: the stored link linot.co.il 301-redirects to the group's own site inbalpool.co.il (so it is not a lodging portal, as noted earlier tonight). From that site: website, phone for events, Facebook, Instagram, lodging. No capacity is given. Confidence stays low.
- Unreachable: 27 sites (no HTML response through the proxy), plus city-hall.online (redirects to an expired-domain marketplace) and maskit3.co.il (empty page). All 29 are in `data/scan-state.json` → `unreachable_sites`, dated 2026-12-07.
- No new facts: בוגי קלאב (boogy.co.il is still a bat-mitzvah portal; status already uncertain). אחוזת דוד בגלבוע: its mekomot-eruim directory link now redirects to a generic listing page.
- b144 cards (`--n 300`): 43 read (the rest were read within 30 days) → 0 kashrut, 1 contact (TRIO Facebook), 0 spaces; 4 venues got the accessible tag.
- Enriched: 2 (+43 from b144 cards). New: 0.
- Venues to check: סער חי is stored at "נהריה", but its own site places the hall at Hof Betzet. A person should check the address and coordinates. סיטי הול ירושלים is still on an expired domain; the venue may have closed.
- Code to fix: `site-facts` read 50 pages for the mekomot-eruim link, although the default is 4 pages. Without `--pages`, `args[args.indexOf('--pages') + 1]` is the URL itself, so `maxPages` becomes NaN and there is no page limit. Every run tonight was affected (up to 12 pages per site), which is over the ~60-fetch budget. Add mekomot-eruim.co.il and mitchatnim.co.il to the directory-domain list.
## 2026-12-07 — verification pass 2, batch 1 (Google search + own sites)
- Method change: the web-search tool in the cloud session rarely finds Israeli venue sites, so searches were run on Google through the user's browser; official sites were then read with `site-facts` (or the browser when the sandbox could not reach them). Same acceptance rules as NIGHTLY_SCAN.md.
- Retried the 28 unreachable sites: 13 domains no longer exist (DNS NXDOMAIN: oryana, aristo-events, westevents, moon-stone, riya, lordim, vinosocca, harmoniabaga, classevents, garden-hall, tevel10, gafna.net, duce). hamirpeset.com is an unpublished Lovable page, bezzelahahar.com a disconnected Wix domain, the Beit Shemesh business.site page is 404, alenby and maale5 still give no response. These venues may have closed or moved to new domains; they are queued for a Google search in the next batch.
- Verified from own site (high): מייפל פתח תקווה (new domain maple.evv.co.il; 50–600, mehadrin), פראיסו (up to 350), אמדאוס רמלה (3 halls 120/130/60; rabbanut Ramla), בראשית ראשל"צ (site bereshita-events.co.il at the same address; halls 600 + 250, garden chuppah; mehadrin), השדרה 15 מודיעין (s15.co.il; 100–300), מילא נס ציונה (mila-events.co.il; up to 130, mainly bar/bat mitzvah), אליבא אופקים (aliba.co.il; up to 1,500).
- Medium (two sources agree): Fiesta ראשל"צ rooftop up to ~120, covered in winter; המרפסת אור יהודה Instagram + phone; נוף עלית address שדרות יחזקאל 2, מודיעין עילית; קמפוס ראדין has guest rooms (lodging).
- No official site found: בת קול בת ים, עמרן אשדוד, בית הדבש נס ציונה. Skipped: זילברמן רחל (עו"ד) is a lawyer's office, not a venue (should be removed); קסנדו פתח תקווה is probably a duplicate of קסאנאדו.
- Venues to check: אולמי קליפסו רמלה — several directories and Waze give קהילת דטרויט 1 while המעפילים is stored. מילא's site says it works with kosher caterers, while mehadrin is stored from the index. נוף עלית is filed under מטה בנימין but its address is in Modiin Illit.

## 2026-12-07 — verification pass 2, batch 2 (venues whose sites were gone)
- Googled the venues behind the dead or unreachable sites from batch 1.
- New official sites found and read (high): מונסטון → moon-events.co.il (now "מון אירועים", up to 300); RIYA → riya-events.co.il (up to 300); הרמוניה בגן → harmoniabagan.co.il (the stored domain had a typo; halls קלאס 900 and קלאב 450, weddings from 250); תבל באר שבע → tevel-event.co.il (rabbanut per the Beer Sheva religious council list; no capacity on the site); גפנא → gafna.org.il (2 halls of 270 and 170, 60 rooms, mehadrin Rav Landau); חוות אלנבי → alenby-events.co.il (Netzer Sereni, up to 350, Gezer rabbanut); סקויה → sakoya-events.co.il (badatz Yoreh Deah).
- Medium (two sources agree, or the venue's own social account): אוריאנה (phone, Instagram), אריסטו (Instagram), ווסט (up to 150, Instagram), קלאס גן יבנה (phone), המרפסת בת ים (phone), הקיו (garden up to 700 at Kibbutz Glil Yam, Instagram, Facebook), בצלע ההר (Instagram).
- Closed: וינו סוקה הרצליה — its own Facebook page says it is closing, and its domain no longer exists.
- Dead website links removed (domain gone or disconnected, no replacement found): oryana, aristo-events, westevents, lordim, vinosocca, classevents, garden-hall, duce, bezzelahahar, hamirpeset.com.
- Venues to check: בית הלורדים תל מונד and דוצ'ה וילה show no current site or recent activity (maybe closed; בית מלצ'ט now operates in Tel Mond). אריסטו: Instagram says halls of 700 and 220, a portal says 800 and 220, so no sizes were recorded. Possible duplicate: אדל אירועים and מונסטון/מון are both at פלוטיצקי 18, ראשון לציון. Not searched yet: אולם אילת שרה בית שמש.

## 2026-12-07 — verification pass 2, batch 3 (search queue, south)
- Search queue (15, marked): the first 4 had just been done in batch 2. Of the other 11 (mostly OpenStreetMap entries in the south):
  - פאלאסיו אופקים → palacio.co.il (high): three set-ups of 300, 600 and 1,200 guests; address הבנאים 23.
  - לורד גארדן אשקלון (medium): garden and hall up to 700 (three directories agree).
  - No official site: סיוויו אשקלון (Google suggests C View at Leonardo hotel, גולני 11, not confirmed as the same place), קונקורד אשדוד (conc.co.il is a different hall in Bnei Brak), אולמי פרידמאן אשדוד (directories say "אחוזת פרידמן", יהלום 4), האחוזה על הים אשדוד (only old pages). Not searched: the unnamed "אולם אירועים" in Shafir, גני בראשית תל שבע, לופט 114, צל מדבר.
- Venues to check: דום אקספו (Dome X, Dead Sea) is a show and festival dome, probably not a wedding venue. The duplicate "המרפסת" (hmrpst-avlm-ayrvaym-vmsadh-bt-ym) and "המרפסת בת ים" are the same place.
- Possible new venues for discovery (not in the data yet): טירה על הים אשדוד (tira-events.co.il, 50–380), אהובת הספן (sapanlove.co.il), קלואה אירועים אשדוד, אחוזת טל אשדוד (יהלום 4, up to 700).

## 2026-12-07 — verification pass 2, batch 4 (search queue, south)
- Search queue (12, marked). Medium: פפה נתיבות (rabbanut Netivot, on the religious council's list), רפאלי אשקלון (address ההסתדרות 40 and phone), שבא אשקלון (phone, Instagram). No official site found: טיבולי גרדן אשדוד. Not searched this time: שמיים כחולים, שוהם אירועים קרית גת, טרופי גן, זרריב אורן, אחוזת דניאל.
- Possible duplicates: "אליבה - גן ואולם אירועים" and "אליבה מתחם אירועים וכנסים" (both Ofakim) are probably the same venue as אליבא; "סיביו אולם אירועים" (גולני 12) and "אולם אירועים סיוויו" (Ashkelon) are probably both C View.

## 2026-12-07 — verification pass 2, batch 5 (duplicates)
- New `data/removed.json` + merge rule: a removed duplicate's scan results go to the venue it duplicates, and a removed non-venue is dropped, so discovery does not add them back. 8 records removed (369 → 361):
  - Duplicates merged into the kept venue: אולמי אליסון ארועים ושמחות → אליסון, אולם אירועים; מ.ס.ר שילת → כוכב סגול; קסנדו → קסנאדו; המרפסת → המרפסת בת ים; אליבה ×2 → אליבא; סיוויו → סיביו (C View).
  - Not a venue: זילברמן רחל (עו"ד).
- Checked and kept as separate venues: אדל אירועים and מון (ex-Moonstone) are two halls in the same building at פלוטיצקי 18; תרין is at אליעזר מזל 6 (address fixed), so אולמי הרודיון (16) stays until checked; גני סאם and אקסייט share an address but no source ties them.
- Verified from own site while checking (high): אליסון רמלה (alison-events.co.il, mehadrin, היצירה 21), אדל אירועים (70–130 guests, 195 ₪ per guest from 80 guests), תרין (up to 1,000), אקסייט (excitehalls.co.il, החרושת 4).
- Still for a person to decide (not removed): דום אקספו (show dome), מופת יהוד (culture hall), רוטשילד 57 (meeting rooms).

## 2026-12-07 — verification pass 2, batch 6 (leftover unreachable sites)
- Directory links stored as "website" removed (אחוזת דוד בגלבוע, סער חי נהריה, אלגריה, הגן האורבני); mekomot-eruim, linot, mitchatnim and mefik added to the directory-domain list so those venues go to the search queue.
- Medium: אולמי לשם אשקלון (phone, Instagram), Pasha Palace (Instagram), הינומה באר שבע (address מקס נורדאו 1, phone, Facebook; hinooma.com is an unfinished template, not used), אחוזת דוד בגלבוע (phone, Instagram fixed: the stored link was an Instagram login page).
- Venues to check: "אלגריה אירועים" is placed in Tel Aviv, but Alegria (alegriaevent.co.il, halls of 900 and 600) is on road 40 near Kiryat Ekron/Rehovot, matching its 08 phone. Its city and map position need fixing by hand. אחוזת דוד's own domain adavid.co.il did not respond.

## 2026-12-07 — verification pass 2, batch 7 (search queue, south)
- Search queue (15, marked). From own site (high): אפריון קריית גת (apiryon-events.co.il, בד"ץ הרב מחפוד, accessible), אגמים באר שבע (agamim-events.co.il, halls of 1,000 and 500 and a garden of 400; address הקישון 32, not 22), הטירה הכחולה אשדוד = בלו קאסל (bluecastle.co.il, halls of 800, 400 and 300 plus a henna hall of 280; the site gives נורדאו 20, b144 gave שד' משה דיין 20), ארמון זהרה (zahara.co.il, up to 400, rabbanut Be'er Sheva; the stored "mehadrin" was wrong), אודיסאה (odisea.idoido.co.il, up to 1,100, next to the Leonardo hotel).
- Medium: קלרה קריית גת (phone, Instagram), אדורה דימונה (phone, Instagram), ליאם שדרות (up to 350, Facebook).
- No official site: אולמי מרסל וניו (marcelle-venue.co.il does not exist), אולמי דניאל דימונה (directories only, המלאכה 3), איבנט אשדוד (b144 only).
- Possible new venue for discovery: גני דניאל דימונה (ganeydaniel.com, התעשייה 1), a different business from אולמי דניאל. Not venues to search by name: בסונוב תמרה, דהן שלמה. Already done in batch 6: לשם, הינומה.

## 2026-12-07 — verification pass 2, batch 8 (search queue, Shfela and Be'er Sheva)
- Search queue (15, marked). From own site (high): עדיה יבנה (adia.co.il, עדיה פאלאס 850 and עדיה בוטיק 520, next to a train station), אגדתא (agadata.com, צומת ראם, main hall 400–800 plus אולם דקלים from 200), חוות דרך ארץ (deretz.co.il, weddings March to December), גלוריה (gloria-events.co.il, 80–200), אמרלד בית שמש (emeraldgarden.co.il, 350–950, mehadrin Beit Yosef), אולמי פפה מישל (papa.idoido.co.il).
- Medium: גארדן הול באר שבע (phone, Instagram; garden-hall.co.il no longer exists), TOP דוראן רחובות (up to 600), סברס קרית עקרון (up to 200, phone; its email domain has no site), אהבתיה קרית מלאכי (phone, Instagram).
- Duplicate removed: "אולמי כינור דוד - חזן" → אולמי כינור דוד (Beit Shemesh has one Kinor David hall, at האומן 2). 361 → 360.
- No site, nothing added: אולם אילת שרה (a community hall in the Esh Kodesh synagogue building), א. תבל השקעות גדרה (looks like a company name, not a venue).
- Venues to check: אולמי פפה מישל's own site gives מאיר שניידרוביץ' 6 in קריית יהודית, while b144 and directories still say ההסתדרות 85; the site's address was used. גני כנען (kibbutz Na'an) may have closed: its domain no longer answers and its Instagram bio says the place closed. Google also suggests "טופ דוראן נסגר", so TOP דוראן may have closed too. Alegria's own site gives המלך חסן 12, קריית עקרון, which supports moving it out of Tel Aviv (batch 6).

## 2026-12-07 — verification pass 2, batch 9 (search queue, Shfela)
- Search queue (15, marked). From own site (high): חצר המלכה (qce.co.il, three halls and a garden for 400–1,200, צומת כנות), שונס (shons-events.co.il, hall of 300 and a gallery room of 50–120; address המלך חסן 6), גושן אירועים (rimonim-rehovot.co.il, up to 150, mehadrin Rehovot), הפרדס רחובות (hapardesevents.co.il, up to 1,000 across two spaces), נסיה (nesyaevent.co.il, two halls for 250–1,000), בארכה גדרה (barakerestaurant.co.il).
- Medium: מעגלים יבנה (up to 700), פנינת תמר בית שמש (phone; address set to שדרות יגאל אלון 17, which five directories agree on).
- Duplicates removed (360 → 358): the second חצר המלכה listing, and בי אנד איי גני אירועים (a company name at exactly the same spot as הפרדס).
- No site, nothing added: יגל אור יבנה (company listing only), אולמי בית שלמה (sources disagree on capacity, 65 or 200), אולמי פאהרנד (two Google listings at רשב"י 1–3 and 7). בצלע ההר was already done in batch 2.
- Venues to check: שאטו קרית עקרון has no site or Google listing, and Google suggests "שאטו אירועים נסגר", so it may have closed. בארכה is a restaurant with a small events room (directories say up to 85), so it may not belong on a wedding-venue map. The religious council lists הפרדס at דרך גד פיינשטיין 101, the same address directories give TOP דוראן, so דוראן may be HaPardes's old name. Note that b144's "תעשיה מזרח 9926, בית שמש" is a placeholder used for several venues, not a real address.

## 2026-12-07 — verification pass 2, batch 10 (search queue, Shfela and Sharon)
- Search queue (15, marked). From own site (high): רוז רחובות (rose-events.co.il, up to 220), וסיליו יבנה (vasilio.co.il, up to 350), עדן גן האירועים (gan-eden.co.il, 150–650, near Kfar Saba), אגדת דשא (agadat-deshe.co.il, hall of about 800 and courtyard of about 700, mehadrin Beit Yosef), אודאון (odeon.co.il, 250–600), WIN עמק חפר (winevents.co.il), פאפוס רחובות (paposs.co.il, a restaurant with events up to 70), The Twins יבנה (the-twins.co.il).
- Not searched: איגנס בר, מסעדת מסובין and צמח גריל בר (bars and restaurants), אולמי לוק (its link is skipped by rule), class קלאס (done in batch 2).
- Venues to check: אל-עמאר ענבתא is in Anabta in the West Bank, so it is probably out of scope for the map. יער הפקאן חדרה was closed by court order in 2013 (ynet); גן הפקאן (pekangarden.co.il) and יארה (yaragarden.com) may be what operates there now. The Twins is mainly a bat-mitzvah club and פאפוס is a restaurant, so they may not belong on a wedding-venue map.

## 2026-12-07 — verification pass 2, batch 11 (search queue, Sharon)
- Search queue (15, marked). From own site (high): אחוזת השרון הוד השרון (up to 300), בדולינה רעננה (150–450), חוות רונית (ronitfarm.com, hall of 1,200 m² plus an amphitheatre), גאיה חדרה (up to 800; address האומן 12), קדיתא עמק חפר (from 250, accessible), וואלי כפר סבא, עלמה אבן יהודה, ויה קסליו חדרה (up to 700, rabbanut; address הזגג 19).
- Removed (358 → 356): "אולמי בני ברית" (same hall as אחוזת השרון, 100 m apart on the same street) and "עיריית הוד השרון" (the municipality, not a venue).
- No site, nothing added: מצודת ברקאי (directories only), אולמי כינור דוד נתניה (directories only).
- Venues to check: חגיגה בכפר (Kfar Hess) announced on its own Facebook page that it closed. בית הלורדים תל מונד has no site of its own; בית מלצ'ט (beitmelchett.co.il, דרך הלורד 100) may be what operates there now. אמדו הרצליה: amado.co.il does not resolve, and a wedding directory says it is not taking 2027 events because of a large renovation. אולמי כינור דוד נתניה has been in court with the city for years, so it is unclear whether it is open. בדולינה's stored address is just its name and needs a real street address.

## 2026-12-07 — verification pass 2, batch 12 (search queue, Sharon)
- Search queue (15, marked). From own site (high): ביער חדרה (bayaar.co.il, accessible with a ramp to the lawn), לואי רעננה (louie-raanana.co.il, up to 120, kosher meat kitchen), מעדנא רעננה (maadana.co.il, 20–120, rabbanut Ra'anana).
- Medium: פיטאיה כפר סבא (up to 1,000), קיטרו בגן הרצליה (phone, email, Instagram), מרלו חדרה (up to 200, phone, rabbanut; the stored 700 from one index was replaced by hand because two directories agree on 200), שיבולים נתניה (phone, Instagram; shibolymevents.co.il does not exist), משכית 3 הרצליה (phone, Instagram; maskit3.co.il answers but shows an empty page), אואזיס חדרה (phone, Instagram).
- Not searched: מיני גן נתניה, סמי בכיכר חדרה and Restaurant Shalom חדרה (restaurants).
- Venues to check: מעדנא is a culinary-workshop space on an 11th floor, and לואי רעננה is mainly a bar/bat-mitzvah club, so they may not belong on a wedding-venue map. אואזיס is a restaurant. מיגו רעננה now seems to be mainly מיגו מרקט, a ready-food and catering shop (migo-r.co.il, התעשייה 15); the events hall appears only in old directories. סטאר ארועים הרצליה looks like a DJ and catering service at חירם 4, not a venue. שוהם נתניה has no Google listing; it may be an old name of the hall at פנקס 14. ביער's stored address (ארבע האגודות 152) matches its site's map pin, but Google gives דרך הרכבת. שיבולים: Instagram and a directory give הצורן 4א, the stored address says הצורן 2.

## 2026-12-07 — verification pass 2, batch 13 (search queue, Bnei Brak and Tel Aviv)
- Search queue (15, marked). From own site (high): היכלי מלכות בני ברק (donolo.co.il, שלמה המלך 18, Rav Landau), כתר הרימון (keter-harimon.co.il, reception garden of about 3,500 m², Rav Landau), קונקורד בני ברק (conc.co.il, address כנרת 2, hall and garden on one level, Beit Yosef mehadrin), איסט תל אביב (east-tlv.co.il, מיטב 13, up to about 500), בית השמחות תל אביב (beithasmachot.com, 600 m² hall and a courtyard for 350).
- Medium: גני הדקל בני ברק (phone), רויאל בני ברק (about 400 seats, first floor with elevator, parking).
- Closed: קונטיננטל בני ברק closed on 1 January 2020 (בחדרי חרדים and ביזנעס, December 2019).
- Fixed by hand: גרנד הול's address is הרב כהנמן 111 (five sources agree; the stored שלמה המלך 31 was wrong). בית השמחות's address is דרך מנחם בגין 21 (Google, באים and a directory agree). שמחת עולם's name was stored twice in a row.
- No site, nothing added: הוד והדר (listed as "אולמי יד עזרה הוד והדר", שלמה המלך 31), אולמי מודיעין רמת גן (directories give דרך בן גוריון 20, at the corner of הפודים), שערי שמחה and שמחת עולם (one complex with two halls, but sources disagree on the address and capacity).
- Venues to check: היכל הפאר תל אביב shows up only as a company registered in 1973 at יצחק שדה 34, with no current business listing, so it may no longer operate. קולטורה תל אביב: easy suspects it closed for good and cultura.co.il does not answer. A news item says the city ordered two old Bnei Brak halls closed; which ones was not checked.

## 2026-12-07 — verification pass 2, batch 14 (search queue, Tel Aviv and Bnei Brak)
- Search queue (15, marked). From own site (high): גלריה מאירהוף, now called גלריה דובנוב (dubnovgallery.co.il, דובנוב 8, main space up to 250 seated and a patio up to 200, covered and heated in winter).
- Medium: אחוזת וגשל בני ברק (up to about 500, Badatz Edah HaCharedit, phone; address set to הרב מלצר 13, which many sources agree on), אולמי השמחות בני ברק (phone), אולמי קינג דיויד בני ברק (phone; address set to ז'בוטינסקי 9, which three directories agree on), ברכת משה בני ברק (phone).
- Removed (356 → 355): "קאדילק - אולמות תצוגה", a car showroom, not a venue.
- Not searched: אלישיוב אירועים, אולם שטרן and אולמי נאות ירושלים (Bnei Brak), עזריה אילן (looks like a person's name).
- Venues to check: a February 2025 news item (אמס) says police warned that היכלי מלכות (verified in batch 13) faces closure over security faults; it still has a live site. נובה אירועים (Tel Aviv port), גן הלוטוס פתח תקווה and אולמי קינג דיויד appear only in old directories or company records, with no current Google listing, so they may have closed. בית הרופא is a b144 listing at the doctors' association building (הפטמן 1). הבית הירוק at רוקח 97 may be the old name of רוקח (רוקח 101, already on the map) or of קמילו - הבית הירוק at ג'ורג' וייז 24, a different venue that is not on the map yet. "אולמי ויזניץ" could be any of several halls in Kiryat Vizhnitz.

## 2026-12-07 — verification pass 2, batch 15 (search queue, Tel Aviv, Bnei Brak, Ramat Gan)
- Search queue (15, marked). From own site (high): אלגריה (alegriaevent.co.il; it is in קרית עקרון at המלך חסן השני 12, not Tel Aviv, so city, region and map point were moved by hand; the point is copied from שונס on the same street and is approximate; halls TEMPIO up to 900 and LUNA up to 600), הדודאים בני ברק (hadudaim.co.il, Badatz Edah HaCharedit and Beit Yosef, free parking), הגן האורבני תל אביב (haoman17tlv.co.il, address דרך שלמה 38; the site is aimed at company events up to 1,500).
- Medium: TRIO תל אביב (up to 120, phone, Instagram).
- Duplicates removed (355 → 353): "מרכז וול" and "ווהאל כנסים ואירועים" are both the Wohl Center at Bar-Ilan, already on the map as מרכז כנסים וואהל סנטר.
- No site, nothing added: דוצ'ה וילה (directories only, and they disagree on capacity and phone; no current Google listing, so it may have closed).
- Not searched: דן דיזיין סנטר (an office and shopping building with a hall), קהילת היכל מרן - אולמי בית רחל, אולמי עטרת, אוהלי אברהם, היכלי הרשב"י (Bnei Brak community halls), אולם ניקנור (Mateh Binyamin), אולמי אהבת תורה (Jerusalem). שנדליר was already medium.

## 2026-12-07 — verification pass 2, batch 16 (search queue, Jerusalem)
- Search queue (15, marked). From own site (high): ארמונות אור (armonotor.co.il, two halls up to 400, Badatz Edah HaCharedit, courtyard for the chuppah, parking, accessible; address בית הדפוס 30), ג'רוזלם פלאם (jerusalemflam.com, phone; address אהליאב 8).
- Medium: אולמי גוטניק (catering on site, Badatz Edah HaCharedit).
- Duplicate removed (353 → 352): "אולמי ארמונות וואלף". Yad Ezra veShulamit bought ארמונות וולף and reopened it as ארמונות אור in the same building.
- Addresses from the Jerusalem municipality's list of licensed halls (jerusalem.muni.il, "אולמות שמחה מורשים"): היכל דוד at אהליאב 14 and the Beit Vagan guest house at הפסגה 6. The list has only about 26 entries, so a hall missing from it is not a sign that it closed.
- Not searched: אליהו הנביא, אורה (Mateh Yehuda), בעלז, בערגער, בנות ירושלים, בית יעקב הישן, בית ישראל, דרכי דוד, היהלום שבכתר (mostly community halls in Haredi neighbourhoods).

## 2026-12-07 — verification pass 2, batch 17 (search queue, Jerusalem area)
- Search queue (15, marked). From own site (high): פביליון מהדרין (pavilion-mehadrin.co.il, האומן 14, three halls of 650, 500 and 400, Badatz Edah HaCharedit, free parking), בנייני האומה (iccjer.co.il), הבוסתן אבו גוש (bustanbacfar.co.il, about 10 dunams of garden), יער עין חמד (ein-hemed.co.il, grove for 250–600 and terrace for 150–300, mehadrin, free parking).
- Medium: הדריה ירושלים (up to about 1,100; address set to האומן 2, which Google, directories and its Facebook page agree on). Its site hadarya.evv.co.il shows a bot check, so it was not read.
- Duplicate removed (352 → 351): "אי סי סי ירושלים" in Mevaseret Zion. ICC Jerusalem is the English name of בנייני האומה, and no separate venue by that name was found.
- Not searched: היזדים, מונדיאל, סדיגורא, שירת הים, ספיר, סוכת דוד, תמיר, סאטמר (Jerusalem community halls), and "גן אירועים" in Gush Etzion (no name to search).
- Venues to check: "The Pavilion Jerusalem" (pavilionjerusalem.com) may be a separate conference venue from פביליון מהדרין.

## 2026-12-07 — verification pass 2, batch 18 (search queue, Jerusalem area and the north)
- Search queue (15, marked). From own site (high): קאלה חיפה (kala.co.il, יוליוס סימון 3, PRIME up to 1,000 and MITOS up to 600, plus a garden), אולמי אליזה, now called ROCCA (rocca-events.co.il, two halls with separate entrances, up to 1,000).
- Duplicates removed (351 → 349): a second "ארמונות אור" listing at מרכז ספיר 5, and "גני אליזה" (b144), the same venue as אולמי אליזה/ROCCA.
- Venues to check: אסמביה בנימינה is a historic farm courtyard with small events, and easy suspects it closed for good. קאלה in Rishon LeZion (OpenStreetMap only) is probably unrelated to קאלה Haifa.
- Not searched: טרקלין אירועים ברמה אחרת, מומנט and י.מ. אירועים (Ma'ale Adumim), ASTRA (Mevaseret), לה-בל, טנטור, אנטריקוט, שמחת יעקב, רב טובך (Jerusalem), על הים (Hof HaCarmel, no address), אדם וחוה (Haifa, no address).

## 2026-12-07 — verification pass 2, batch 19 (search queue, Binyamina, Caesarea, Yagur, Haifa)
- Search queue (15, marked). From own site (high): בורג' בנימינה (burge-binyamina.com, lawn terraces for 600 seated around a historic khan, accessible), כרמלה יגור (carmelayagur.co.il, house and yard for up to about 500), גן החורשה יגור (hahorsha.co.il, a separate venue in Kibbutz Yagur), טרה קיסריה (terra-c.co.il, from 300 guests; it is in קיסריה at החרש 1, not Binyamina, so the city was fixed by hand), יקבי בנימינה (binyaminawines.co.il, four halls for 50–250, rabbanut Binyamina, accessible).
- Removed (349 → 348): "גדר וגן חיפה", a stage and event-equipment supplier, not a venue.
- Venues to check: חצר הבאר זכרון יעקב's own Facebook page links to agadat-deshe.co.il, so it may belong to the owners of אגדת דשא (a separate place, about 13 km away).
- Not searched: LUNA אור עקיבא, White פרדס חנה, אחוזת הכרמל, אולמי אלמוג and אודיטוריום רפופורט (Haifa), and הגן בעתיקות קיסריה, כוכב הים and שונית (Hof HaCarmel, no address).

## 2026-12-07 — verification pass 2, batch 20 (search queue, Haifa and the north)
- Search queue (15, marked). From own site (high): אידיליה ראש פינה (eidilya.com, in the בית המכס compound, rabbanut Rosh Pina, accessible, parking).
- Venues to check: אולמי אלמוג is at דוד אלעזר 10, Haifa, the same address as ימה - בית אירועים על הים (in the Leonardo hotel complex, up to about 550); אלמוג may be an old name, or ימה may be a missing venue. הרקיע (שד' ההסתדרות 247) appears only in directories with no current Google listing. טנג'יר (הדשנים 13) appears only on b144, and a Facebook page by that name is a henna-event producer, not a hall.
- Not searched: לבן קרית אתא, מרום, נוביה, פליקס (Haifa and the Krayot), Druze and Arab village halls in Daliyat al-Karmel, Isfiya and Eilabun (no street addresses), כחול וירוק (Jezreel Valley, no address).

## 2026-12-07 — verification pass 2, batch 21 (last of the search queue, the north)
- Search queue (12, marked; the queue is now empty). אחוזת דוד בגלבוע: its Instagram name points to adavid.co.il, but that domain does not exist (NXDOMAIN), so it stays medium.
- Not searched: גני הסולטן, הנופש הפעיל, הצריף, פארק אוסטרליה, שפיק, טופז עכו, Pasha Palace, מאגיה טבריה, אולם מרום (קריסטל לשעבר) עכו, סער חי נהריה, and "גן אירועים" in Upper Galilee (no name to search).
- Venues to check: the new same-address check flags אולמי דונולו at שלמה המלך 31. donolo.co.il is the site of היכלי מלכות (שלמה המלך 18), and a phone list gives דונולו the same phone (03-5792552), so דונולו and היכלי מלכות may be one business.

## 2026-12-08
- b144 rotation (טירת כרמל, עתלית, זכרון יעקב, בנימינה, נהריה, עכו): 22 venues found → 8 new, 14 updated. Total now 377 venues, 76 spaces.
- b144 business cards: 40 read → 5 contact details. The two venues whose directory links were removed yesterday (mekomot-eruim, linot) did not get them back.
- Site queue (4 offered, marked): 2 skipped as directories (halls.co.il, the "venue" פורטל halls in Nahariya, which is probably the portal itself; rest.co.il for מסעדת אינדיאנה). Enriched 2: בורג' בנימינה (lawn terraces 600 seated; external vendors allowed; parking, accessible), טופז על הים עכו (3 halls of 100–1,000; upper hall 1,000; several kashrut options).
- Search queue (10, marked): "זילברמן רחל (עו"ד)" was skipped because it is a lawyer's office, not a venue. For the other 9, no official site was found and nothing was written.
- Enriched: 2. New: 8.
- Venues to check: זילברמן רחל (עו"ד), רמת גן — not a venue, should probably be removed (b144 discovery picked it up). פורטל halls, נהריה — probably the halls.co.il directory, not a venue. Possible duplicate: "קסנדו" (התבור) and "קסנאדו - אירועים" (סמטת התבור 1), both in Petah Tikva. בראשית כנסים ואירועים: the only b144 listing found under that name is a hall in Jerusalem, so check its city. validate still shows the same 8 shared-address warnings (none merged; waiting for a decision).
- Code to fix: add halls.co.il and rest.co.il to the directory-domain list. discover:b144 should skip listings whose names mark a professional rather than a venue (e.g. עו"ד).

## Merge of the 2026-12-08 nightly scan into the verification branch
- Removed "פורטל halls - אולמות אירועים" (נהריה): its only link is the halls.co.il directory, so it is the portal, not a venue.
- Added halls.co.il and rest.co.il to the directory-domain list.
- The lawyer's office and the קסנדו duplicate flagged by the nightly scan were already in removed.json on this branch.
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

## Merge of the 2026-12-10 nightly scan into the verification branch
- That scan wrote b144's placeholder "נותן שירות באזור …" over the real street address of 15 existing venues. Those changes were not taken; the new venues that only had the placeholder now have no address. discover-b144 now ignores that placeholder.
- Removed "שקמו יזמות וניהול בע''מ" (a company, not a venue). discover-b144 now skips lawyers/accountants (עו"ד, רו"ח) and company names (בע"מ, including בע''מ) that have no venue word in them.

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
- Merged into the verification branch: removed "LTD PHARMACEUTICAL STEBA" (a pharmaceutical company, not a venue).

## 2026-12-14
- b144 rotation (שדרות, נתיבות, אופקים, דימונה, ערד, ירוחם): 16 venues found → 1 new (גני דניאל, דימונה), 15 updated. Total now 412 venues, 86 spaces.
- b144 business cards: 1 read → nothing new.
- Site queue (1 offered, marked): skipped because daniel.indexm.co.il is a directory mini-site (indexm), not the venue's own site.
- Search queue (10, marked): "א .תבל השקעות" (Gedera) was skipped because it is an investment company. For the other 9, only directory listings came up and no official site, so nothing was written.
- Enriched: 0. New: 1.
- Venues to check: א .תבל השקעות (גדרה) is not a venue. Possible duplicate: "גני דניאל" and "אולמי דניאל", both in Dimona. Everything listed on earlier nights is still open.
- Code to fix: add indexm.co.il to the directory-domain list (with halls.co.il and rest.co.il from 12-08).
- Merged into the verification branch: removed "א .תבל השקעות" (an investment company, not a venue) and added indexm.co.il to the directory-domain list.

## 2026-12-15
- b144 rotation (מצפה רמון, עומר, להבים, שער הנגב, חוף אשקלון, רחובות): 19 venues found → 1 new (אולמי ויקס - היכל תרבות, רחובות), 18 updated. Total now 413 venues, 86 spaces.
- b144 business cards: 1 read → nothing new.
- Site queue: empty (retry windows still closed).
- Search queue (10, marked): 8 searched (two pairs were duplicates, see below). Only directory listings came up and no official site, so nothing was written.
- Enriched: 0. New: 1.
- Venues to check: near-certain duplicates: "אולמי כינור דוד - חזן" (תעשיה מזרח 9926) and "אולמי כינור דוד" (האומן), Beit Shemesh; "חצר המלכה, גן ארועים" (אזור תעשיה כנות) and "חצר המלכה, גן ארועים , המלכה" (גדרה). Everything listed on earlier nights is still open.
- Merged into the verification branch: both duplicate pairs above are already resolved there (one כינור דוד record in Beit Shemesh, one חצר המלכה record).

## 2026-12-16
- b144 rotation (יבנה, גדרה, מזכרת בתיה, קריית עקרון, בית שמש, גן יבנה): 30 venues found → 1 new (טרוסא אירועים, גדרה), 29 updated. Total now 414 venues, 86 spaces.
- b144 business cards: 1 read → nothing new.
- Site queue (1 offered, marked): enriched ארמונות אור, ירושלים. Badatz Edah HaChareidit; 2 halls up to 400; outdoor courtyard for the chuppah; parking, accessible.
- Search queue (10, marked): 9 searched ("בי אנד איי" and "הפרדס" share an address and were searched together). Only directory listings came up and no official site, so nothing was written.
- Enriched: 1. New: 1.
- Venues to check: possible duplicate: "בי אנד איי גני אירועים" and "הפרדס בית לאירועים", both at פיינשטיין 9082, Rehovot. Everything listed on earlier nights is still open.
- Merged into the verification branch: ארמונות אור is a duplicate there of אולמי ארמונות אור (removed.json), so tonight's facts went to the kept record (kashrut certificate, outdoor chuppah). אולמי פארהנד got the house number (רשב"י 7). b144 now gives שד' יגאל אלון 17 for אולמי כינור דוד too, the same address as פנינת תמר, so its address was left as it was.

## Merge of main (nightly scans 2026-12-08 to 2026-12-16 and PR #2) into the own-site pass branch
- 3-way merge per venue id: this branch's own-site facts kept, main's newer last_verified, contacts, sources and new venues taken, ids in removed.json dropped, scan-state keys unioned (newest attempt date wins).
- Kept this branch's wording where both changed: סקויה מעלה החמישה description and kashrut certificate; סער חי keeps inbalpool.co.il as its website.

## 2026-12-17
- Pulled the merged cleanup (PRs #2 and #3: own-site verification, removed duplicates and non-venues listed in data/removed.json). The map now has 389 venues before tonight's scan.
- b144 rotation (קריית מלאכי, נתניה, הרצליה, רעננה, כפר סבא, הוד השרון): 32 venues found → 4 new (מלון המלך כורש, אורבן אירועים, סי לופט, Merci — all Netanya), 27 updated.
- b144 business cards: 6 read → 2 contact details.
- Removed 1 duplicate, following the removed.json procedure: "ארועים בטרויה" (בני דרום) → duplicate_of טרויה (troya-garden.co.il). Troya operates at the Bnei Darom complex in Hevel Yavne.
- Site queue (1 offered, marked): koreshotel.co.il was unreachable.
- Search queue (10, marked): 9 searched (Troya removed). Only directories and hotel listings came up and no official site, so nothing was written.
- Enriched: 0. New: 4. Total now 392 venues, 161 spaces.

## 2026-12-17 — search area and city list
- Search area set by the owner: Netanya (inclusive) to Beit Kama (inclusive). Discovery, OpenStreetMap and enrichment batches now stay inside this band; venues already outside it remain on the map but are no longer scanned.
- b144 rotation now uses data/b144-cities.json: 129 b144 city pages in the band (was 79 anchor cities across the whole country), built from b144's area pages with `npm run b144-cities`. Rotation restarts at the top (north) of the list.

## 2026-12-18
- First night with the Netanya–Beit Kama search area. b144 rotation (data/b144-cities.json, cursor 0→6): בת חפר, נתניה, בקעת הירדן, כפר יונה, פרדסיה, קלנסווה. 14 venues found → 3 new (אולם ארועים טרויה נתניה, גני המשולש קלנסווה, שון השכרת אירועים קלנסווה), 11 updated. Total now 395 venues, 161 spaces.
- b144 business cards: 3 read → nothing new.
- Site queue: empty (no in-band venue with a website is due for a retry).
- Search queue (3, the only in-band venues due): no official site found; nothing written.
- Enriched: 0. New: 3.
- Venues to check: "שון השכרת אירועים" (Qalansawe) looks like an event-equipment rental company, not a venue (one directory listing). "אולם ארועים טרויה" (הקדר 30, Netanya) is a separate b144 listing; the Troya brand found online is in Bnei Darom, so it may be a different hall under the same name.
- Code to fix: SCAN_BAND limits latitude only, so data/b144-cities.json includes towns far east of the coastal/central strip, e.g. בקעת הירדן (Jordan Valley, 3rd in the list). If the area is meant to be Netanya–Beit Kama on the coast and in the center, the band and the city list also need an eastern limit (longitude).

## 2026-12-19
- b144 rotation (קדימה צורן, אבן יהודה, טייבה, תל מונד, טירה, כוכב יאיר צור יגאל): 6 venues found → 0 new, 6 updated (mostly b144's promoted listings, which appear on every city page). Total stays 395 venues, 161 spaces.
- b144 business cards: none due.
- Site and search queues: both empty for the Netanya–Beit Kama band (all in-band venues are on retry wait).
- Enriched: 0. New: 0.

## 2026-12-20
- b144 rotation (קדומים, רעננה, כפר סבא, אלפי מנשה, קרני שומרון, הרצליה): 14 venues found → 0 new, 14 updated.
- OpenStreetMap (Sunday, band only): the first try failed ("all Overpass mirrors failed"). The retry succeeded: 165 elements → 2 new (גן הפקאן, דרום השרון; נוף ציון, מטה בנימין), 10 updated.
- b144 business cards: none due. Site and search queues: empty for the band (retry wait).
- Enriched: 0. New: 2. Total now 397 venues, 162 spaces.
- Code to fix (repeat from 12-18): the latitude-only SCAN_BAND keeps pulling in places east of the coastal/central strip: קדומים, אלפי מנשה and קרני שומרון in tonight's b144 rotation, and נוף ציון (lng 35.24, near Jerusalem) from OpenStreetMap. An eastern longitude limit would keep the scan inside Netanya–Beit Kama as intended.

## 2026-12-20 — more sources (owner's request; band kept as is)
- New source: Dapei Zahav (d.co.il) category "אולמות וגני אירועים" — 491 businesses queued from 89 listing pages (`npm run discover:dapei`, 30 pages a night). First 60 read: 43 inside the band → 40 new venues (after removing 3 QA/test listings and 2 duplicates: Duc'e = דוצ'ה וילה, Blue Castle = הטירה הכחולה; both in removed.json).
- New step: web-search discovery per city, with `npm run find` (is it on the map?) and `npm run web-candidates` (geocode, band, skip known/removed). First try (Kfar Yona, Gedera): 1 new venue (שנהב אירועים, Gedera); אודאון skipped (Emek Hefer, north of the band).
- mit4mit, mitchatnim and easy.co.il refuse automated access (403) and are not used.
- Same day, finished Dapei Zahav (owner's request): the remaining 431 business pages read → 268 inside the band → 213 new venues, 55 matched existing ones. Most listings have no description, so no capacity from this source (its "up to / above 1000" tags are not reliable and are not used).
- Many Dapei listings carry a city-centre point instead of the street location: `npm run fix-locations` (new, also part of step 3) geocoded 44 of them to their street address; 25 that could not be placed are marked "המיקום במפה משוער".
- Removed after review (removed.json): 6 duplicates listed under a second name (נוף עילית, לואי, מצפה ים, פלאשבק לופט, רפאל אירועים, וואלי) and 2 non-venues (singing-waiters service, dairy caterer). Total now 638 venues.
- Left for review: possibly the same venue — טירה-אירועי שף & בוטיק / טירה - אירועים על הים (Ashdod); הברון / אחוזת המלך שלמה (Ashkelon, 13 m apart).

## 2026-12-21
- b144 rotation (מתן, עמנואל, הוד השרון, רמת השרון, כפר ברא, אורנית): 15 venues found → 2 new (אולם בית כנסת הגדול, עמנואל; מולדת אירועים, רמת השרון), 12 updated.
- Dapei Zahav: queue already fully read (0 business pages left until the 30-day refresh).
- Web search for tonight's cities: 4 searches. One NOT FOUND name, מברוק אירועים בע"מ (הבנאי 4, הוד השרון), was not added: it appears only in a directory, its company-style name is the kind b144 discovery filters out, and nothing shows it is a venue rather than an event company. No web candidates were merged.
- b144 business cards: 2 read → nothing new.
- Site queue (10 offered, marked; retry windows reopened): city-hall.online (expired domain) and boogy.co.il (portal) were skipped. 6 sites were unreachable (hamirpeset, natalya, globus-events, the-q, nour28, view-garden), and maskit3.co.il returned an empty page. Enriched 1: ממילא אשדוד (garden open in summer, covered in winter, up to 700 seated; rabbanut Ashdod, other supervisions for a fee). mamila.co.il answered this time with the scanner's normal request; on 12-05 it returned 502.
- Search queue (10, marked): 2 skipped as organizations, not venues (ארגון תורה וחסד, אלעד; הסתדרות פועלי אגודת ישראל, פתח תקווה). No official site was found for the other 8, and nothing was written.
- Enriched: 1. New: 2. Total now 640 venues, 169 spaces; validate shows 35 shared-address warnings (up from 3, after the Dapei import).
- Venues to check: the two organizations above probably are not venues.

## 2026-12-22
- b144 rotation (שערי תקווה, כפר קאסם, אלקנה, ברקן, אריאל, גבעת השלושה): 5 venues found → 4 new (אולמי אלפרדוס, כפר קאסם; גן הפיקוס, גבעת השלושה; and two non-venues, see below), 1 updated. Total now 644 venues, 169 spaces.
- Dapei Zahav: queue empty until the 30-day refresh.
- Web search for tonight's cities: 3 searches. "Andalusian Palace" was NOT FOUND on the map but was not added: directory listings give it conflicting addresses (Kafr Qasim, Petah Tikva, Tel Aviv), so it is not clearly in tonight's city.
- b144 business cards: 4 read → nothing new.
- Site queue: empty (retry wait). Search queue (10, marked): 2 skipped as non-venues (below). No official site was found for the other 8, and nothing was written.
- Enriched: 0. New: 4 (2 of them likely non-venues).
- Venues to check (b144 discovery let these through): "גבעת - השלושה(נזלה) הקיבוץ המאוחד" is the kibbutz itself, not a venue; "האוס אין הנהלה ושירות לקוחות" (ברקן) is a management/customer-service office. Both are candidates for data/removed.json; I did not remove them myself because the decision is a judgment call on new records.
- Code to fix: b144 discovery could also filter names containing "הקיבוץ המאוחד", "הנהלה", "שירות לקוחות".
- Follow-up 2026-12-22 (owner's request): removed the two non-venues flagged above, the Givat HaShlosha kibbutz record and the Barkan customer-service office, and listed both in data/removed.json so they don't come back. 642 venues.

## 2026-12-22 — venue inquiries
- Inquiry emails sent from the owner's Gmail to 43 addresses (45 venues in the band with email, capacity fits 200+ or unknown). kitarob@bezeqint.net (קיטרו בגן) bounced (address not found) and was removed from the record.

## 2026-12-23
- b144 rotation (ראש העין, פתח תקווה, בני ברק, תל אביב יפו, גבעת שמואל, גבעתיים): 39 venues found → 9 new, 30 updated. Total now 651 venues, 170 spaces.
- Dapei Zahav: queue empty. Web search for tonight's cities: 2 searches. The candidates (אולמי עטרת and כתר הרימון, Bnei Brak) are already on the map, so nothing was added.
- b144 business cards: 11 read → 4 contact details.
- Site queue (1, marked): owlbar.co.il was unreachable. Search queue (10, marked): no official site found; nothing written.
- Enriched: 0. New: 9.
- Venues to check: likely duplicate: "ומוס אירועים" (הרכבת 4, which is also Uptown's address) and "ואמוס - vamoss" (בן ציון גליס 55), Petah Tikva. A kosher directory lists Vamoss as a Petah Tikva hall for up to 300 (rabbanut PT). The "בראשית" records in Petah Tikva (ז'בוטינסקי 63), Rishon LeZion (דרך המכבים 56) and Elad (אבטליון 11) may all be b144 copies of the Jerusalem hall בראשית אירועים (בית הדפוס 22); searches found no hall of that name in those cities. validate: 38 shared-address warnings.

## 2026-12-24
- b144 rotation (רמת גן, נחשונים, גני תקווה, קרית אונו, מזור, אלעד): 17 venues found → 6 new, 11 updated.
- Removed 2 of tonight's new records, following the removed.json procedure: "וואהל סנטר כנסים ואירועים" (address אוניברסיטת בר אילן) → duplicate_of מרכז כנסים וואהל סנטר (two other spellings of Wohl Center were already removed for the same reason); "מיילך זולדן קלידן" (אלעד) is a keyboard player, not a venue.
- Dapei Zahav: queue empty. Web search (רמת גן): the one named venue (הדר דימול) is already on the map; nothing added.
- b144 business cards: 6 read → nothing new.
- Site queue (2, marked): ruoclub.co.il and biankini.co.il were unreachable. Search queue (9 searched): no official site found; nothing written.
- Enriched: 0. New: 4 net. Total now 655 venues, 170 spaces.
- Venues to check: "שנדליר, אולם אירועים" (שדרות ירושלים 103, רמת גן) and "שנדליר - אולם אירועים" (חזון איש 78, בני ברק) have different addresses on the Ramat Gan–Bnei Brak border, so they may or may not be one hall. Not merged.

## 2026-12-25
- b144 rotation (סביון, בית אריה, יהוד מונוסון, אזור, אור יהודה, חולון): 24 venues found → 1 new, 23 updated.
- Removed 3 records, following the removed.json procedure (sources of the duplicates moved to the kept records):
  - "קסאנאדו Xanadu" (Dapei, בן ציון גליס 50) → duplicate_of קסנאדו - אירועים. Same venue, about 100 m apart; Tickchak gives Xanadu's address as בן ציון גליס 50.
  - "גני דלוינו" (Dapei, הירקונים 67) → duplicate_of אולמי דל - וינו (same address).
  - "שימורי איכות" (אזור, tonight's only new b144 record) is a food-preserves business, not a venue.
- Dapei Zahav: queue empty. Web search (סביון/יהוד/אזור): no venue names found; nothing added.
- b144 business cards: 1 read → nothing new.
- Site queue (1, marked): oryana.co.il was unreachable. Search queue: 7 searched, no official site found; nothing written.
- Enriched: 0. New: 0 net. Total now 653 venues, 170 spaces.
- Venues to check: "גריי GRAY" (החרושת 2, יהוד) is the Gray live-music club, probably not a wedding venue.

## 2026-12-26
- b144 rotation (בת ים, בית דגן, גלגל, שוהם, כפר חב"ד, אחיעזר): 20 venues found → 0 new, 20 updated.
- Dapei Zahav: queue empty. b144 cards: none due. Web search (בת ים): the named venue (בורה בורה) is already on the map.
- Site queue: empty. Search queue (10, marked): 9 searches (סקופ and סטאר at אצ"ל 15 searched together). No official site found; nothing written.
- Enriched: 0. New: 0. Total stays 653 venues, 170 spaces.
- Venues to check: "MILLER CLUB" is stored at יוסף לישנסקי 27, but Dapei Zahav lists Miller at אליהו איתן 26 (Rishon LeZion); not changed (directory-only source). "מועדון סקופ" and "מועדון סטאר" (both אצ"ל 15) are clubs used mainly for bat-mitzvahs and may be one business.

## 2026-12-27
- b144 rotation (ראשון לציון, עופרה, בני עיש, ניר צבי, לוד, באר יעקב): 23 venues found → 3 new (בלר גארדן, הבואה 17, אולמי PURE; all Rishon LeZion), 20 updated.
- OpenStreetMap (Sunday): worked on the first try. 165 elements → 0 new, 15 updated.
- Dapei Zahav: queue empty. Web search (ראשון לציון): 1 new, ALMARE אירועי בוטיק (Atly directory entry; location approximate, city center). toX at G City was not added (a show and conference venue opening in 2026, not a wedding venue).
- b144 business cards: 4 read → 3 contact details.
- Site queue (2, marked): pure-events.co.il was unreachable. Enriched 1: מועדון סקופסטאר (bat-mitzvah club up to 250; badatz, meat kitchen; accessible). Its own site gives the name as one word, so the separate "מועדון סטאר" at the same address (אצ"ל 15) was removed as duplicate_of סקופסטאר (removed.json).
- Search queue (10, marked): no official site found; nothing written.
- Enriched: 1. New: 4 (3 b144 + 1 web), minus 1 duplicate. Total now 656 venues, 174 spaces.
- Fix (same night): the push above (0d82c4c) went out with a validation error. The ALMARE source URL had raw Hebrew characters, which the schema's "uri" format rejects, and the nightly command chain did not stop because the validate output was piped through tail. The URL is now percent-encoded; validate and tests pass.
- Code to fix: web-candidates should percent-encode source_url (and website) before writing, so Hebrew URLs from search results never fail the schema.

## 2026-12-28
- b144 rotation (בית אל, אחיסמך, מודיעין עילית, חשמונאים, נס ציונה, רמלה): 26 venues found → 2 new (שערי תפילה, ההיכל; both מודיעין עילית), 23 updated.
- Dapei Zahav: queue empty. Web search (נס ציונה/רמלה): "אולם גבריאל" was NOT FOUND on the map but was not added: a Maariv article puts it in the Ness Ziona area, while a Cvent listing puts "Gavriel" in Rishon LeZion, so its city is unclear. VIA Events is already on the map.
- b144 business cards: 2 read → nothing new.
- Site queue: empty. Search queue (10, marked): no official site found; nothing written.
- Enriched: 0. New: 2. Total now 658 venues, 174 spaces. Before committing, validate/test/build exit codes were checked directly (after last night's slip).
- Venues to check: Atly gives ALMARE's address as לזרוב 17, Rishon LeZion, the stored address of "ספליט אירועים - split events". They may be the same venue (possibly renamed). Not merged.

## 2026-12-29
- b144 rotation (לפיד, עיינות, מודיעין מכבים רעות, מצליח, רחובות, סתריה): 25 venues found → 1 new (הנחלה - גן ארועים, עיינות), 24 updated. The new record was then removed as duplicate_of "הנחלה" (בית עובד, דרך השדות 1), about 600 m away in the neighbouring village; its sources were kept on the existing record (removed.json).
- Dapei Zahav: queue empty. Web search (רחובות/מודיעין): nothing new and clearly located found.
- b144 business cards: 1 read → nothing new.
- Site queue: empty. Search queue (10, marked): no official site found (searches returned only directories); nothing written.
- Enriched: 0. New: 0 (1 found, 1 duplicate). Total now 658 venues, 174 spaces. validate/test/build exit codes checked directly.
- Venues to check: "בלר גארדן" and "גן ארועים VOCO" are both stored at אלטלנה 8, Rishon LeZion (same coordinates); possibly one venue renamed. "מילר - מקום לאירועים" (אליהו איתן 26) and "MILLER CLUB" (יוסף לישנסקי 27) are likely the same business (see 12-26). Not merged: directory-only evidence.

## 2026-12-30
- b144 rotation (בית חשמונאי, כפר הנגיד, כוכב יעקב, כפר בילו, יבנה, נוף איילון): 11 venues found → 0 new, 11 updated.
- Dapei Zahav: queue empty. Web search (יבנה): the only lead, אגדתא - AGADATA (צומת ראם), is already on the map.
- b144 business cards: 1 read → nothing new.
- Site queue: empty. Search queue (10, marked; Ashdod/Ashkelon/south): no official site found; nothing written. A b144 directory lists "אולמי הברון וגני הברון" at צה"ל 5, Ashkelon, but the record has צה"ל 1; not changed (directory only).
- Enriched: 0. New: 0. Total still 658 venues, 174 spaces. validate/test/build exit codes checked directly.

## 2026-12-31
- b144 rotation (שעלבים, גבעת זאב, קרית עקרון, גבע בנימין, כרמי יוסף, בית אלעזרי): 7 venues found → 0 new, 7 updated.
- Dapei Zahav: queue empty. Web search (קרית עקרון/שעלבים/גבעת זאב): nothing new found (only שאטו אירועים, already on the map).
- b144 business cards: none due.
- Site queue (1, marked): koreshotel.co.il (מלון המלך כורש, Netanya) was unreachable; skipped.
- Search queue (10, marked; Ashdod/Ashkelon/Kiryat Gat/Berekhya): no official site found; nothing written.
- Enriched: 0. New: 0. Total still 658 venues, 174 spaces. validate/test/build exit codes checked directly.

## 2027-01-01
- b144 rotation (מזכרת בתיה, הר אדר, עשרת, בני דרום, קדרון, גדרה): 13 venues found → 1 new (לארה אירועים, כנות; b144 gives אזור התעשייה כנות, Gedera), 11 updated.
- Dapei Zahav: queue empty. Web search (גדרה/מזכרת בתיה): nothing new (חצר המלכה, טרוסה, שנהב and לארה are already on the map).
- b144 business cards: 2 read → 1 contact detail.
- Site queue (1, marked): laraevents.co.il was unreachable (http and https); skipped.
- Search queue (10, marked): no official site found; nothing written.
- Enriched: 0. New: 1. Total now 659 venues, 175 spaces. validate/test/build exit codes checked directly.

## 2027-01-02
- b144 rotation (אבו גוש, מבשרת ציון, מעלה אדומים, יד בנימין, אשדוד, שורש): 20 venues found → 2 new (ארמונות לה ממוניה, שריקי הלנה; both Ashdod), 18 updated.
- Dapei Zahav: queue empty. Web search (אשדוד): no newly opened hall found.
- b144 business cards: 3 read → 1 contact detail.
- Site queue: empty. Search queue (10, marked): no official site found; nothing written.
- Enriched: 0. New: 2. Total now 661 venues, 175 spaces. validate/test/build exit codes checked directly.
- Venues to check: "ארמונות לה ממוניה" (b144, שדרות משה דיין 20) and "לה ממוניה ארועים" (Dapei Zahav, נורדאו 20) are about 3 km apart, so they may be one brand at two addresses or one hall that moved. Not merged. "שריקי הלנה" (אקסודוס 20) looks like a personal name. No web result confirms that it is an event venue, so a person should check it.
