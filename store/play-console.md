# Google Play Console — how Ice Dash was published

The steps as they were actually done (4–5 October 2026), with every answer
given, so the next release or a new app can follow them. Texts and graphics
are in `listing.md`.

## The app

| | |
|---|---|
| App id | `com.veetalea.icedash` (permanent) |
| Type | Game, free, category Arcade |
| Privacy policy | https://vitalyganea.github.io/ice-dash/privacy.html (`privacy.html` at the repo root, GitHub Pages from `/ (root)`) |
| Contact email | zzzvitalii@gmail.com |
| Upload key | `C:\Users\Vital\.icedash-signing\` on Windows, `~/.icedash-signing/` on Linux — outside git, back it up. SHA-1 `B5:D4:14:38:4A:00:E2:1D:64:C0:A3:B1:06:02:03:22:E2:C0:FB:7D` |

## App content declarations (Dashboard → "Set up your app")

| Section | Answer |
|---|---|
| Privacy policy | the URL above; the Android app also links it from Settings (`js/native.js`) |
| Sign in details (App access) | No — nothing is restricted |
| Ads | No; **Yes from 1.2.0** (rewarded ads, see "Ads and the leaderboard") |
| Advertising ID | No up to 1.1.4 (INTERNET and VIBRATE only); **Yes from 1.2.0**: the AdMob SDK adds AD_ID — purposes Advertising or marketing, Analytics, Fraud prevention |
| Content rating | category Game, No to every question → PEGI 3, ESRB Everyone, IARC 3+ |
| Target audience | 13–15, 16–17, 18+ (no under-13s, so the Families rules do not apply) |
| Data safety | No data collected or shared up to 1.1.4 (the save never leaves the phone); **from 1.2.0** the answers under "Ads and the leaderboard" |
| News, Government, Financial features, Health | No |
| Store settings | category Arcade, contact email above |
| AI asset declaration | Don't label assets |
| Form factors | Google Play Games on PC opted out; Android XR left on |

## Releases

| Release | versionCode | Track | Status |
|---|---|---|---|
| 1.0.1 | 2 | Closed testing "1.0" | approved 5 Oct 2026 |
| 1.0.2 | 3 | Closed testing "1.0" | built 5 Oct 2026: edge to edge for Android 15 |
| 1.1.0 | 4 | Closed testing "1.0" | approved 20 Oct 2026: comics, economy, new icon, cave, timers (everything up to cc65ae6) |
| 1.1.1 | 5 | Closed testing "1.0" | built 21 Oct 2026: Market fits narrow phones; fixed screens zoom to fit instead of scrolling |
| 1.1.2 | 6 | Production (first) | **published 22 Oct 2026 about 11:12**, an hour after it was sent for review (10:16, submission 6), full rollout, 178 countries and regions; built on Linux, checked on an Android 15 emulator: panels change shape before they shrink, comic buttons, Romanian letters, plurals (everything up to 5b42dab) |
| 1.1.3 | 7 | Production | built and uploaded 22 Oct 2026: one picture per step, so a 90 or 120 Hz phone no longer paints every picture twice (reported stutter after about five minutes of play) |
| 1.1.4 | 8 | Production | built 22 Oct 2026: the hill changes stretch without a stall (reported slowdown each time the map changed in Freeride) |
| 1.2.0 | 9 | Production | **published 27 Oct 2026 18:08**, full rollout, notes in all six languages (begun 23 Oct 2026): rewarded ads (a revive with no spare life, double the fish) and the Freeride board on Play Games; Play's review card; silent behind the lock screen (the music used to play on); the hill half again as fast on a slow phone (no clip to the ice, plants from pictures, SYSTEMS rows 134-135); Graphics in Settings (effects and sharpness, Auto by default). **Internal testing 27 Oct 2026 16:16** (list "Internal testers": the owner and one more address; opt-in https://play.google.com/apps/internaltest/4701354801625932493). Play Games project 378437852809 on Cloud project `ice-dash-512913`, OAuth consent in production, Android credential with the app signing SHA-1 `E4:C6:8C:…:7E:A3`, board Freeride `CgkIib2d5YELEAIQAQ`, all published 27 Oct. Sent for review 27 Oct 2026 (9 changes): Ads and Advertising ID = Yes, Data safety, store listing in six languages (name "Ice Dash" in each), tags Arcade, Casual, Hyper-casual, Runner |
| 1.2.1 | 10 | Internal testing | 28 Oct 2026 16:30: the Freeride board in the game's own panel (cups for the first three), the score's answer from Google logged under `IceDashBoard`; splash pictures as WebP, the bundle 8.7 MB instead of 11.8 (uploaded from the browser, which takes at most 10 MB). Its log showed nothing at all for a best of 5183, which led to the cause below |
| 1.2.2 | 11 | Internal testing | 28 Oct 2026 16:47: the score reaches the board at last (Capacitor's `getLong` gave null for an Integer, so no score had ever been sent). On the OPPO: `score 1767 taken … StatusCode=0 … NewBest=true` for day, week and all time, and the panel showed it first with the gold cup |
| 1.2.3 | 12 | Internal testing | 28 Oct 2026 17:08: the board to 100 in a list that scrolls, the player's own place after it; no button to Google's own board; a fresh install at Low graphics |
| 1.2.4 | 13 | Production | **live 29 Oct 2026 2:14** (approved in under an hour; Play Games project with Saved games published the same night). 28-29 Oct 2026: Graphics as two lists, effects with Off; the save kept in the player's Play Games account (saved games); Play's recommendations (edge to edge on every Android, R8: the bundle 7.7 MB; the deprecated cutout mode is inside Google's own ads and Play libraries, newest versions included, SYSTEMS row 139); a third to a half of the draws a frame (row 139). Play Games project: Saved games turned on (Google Drive API already enabled) and the internal track added as its test track, so testers reach the unpublished project; **publishing the Play Games project makes Saved games permanent** (it cannot be turned off after). Privacy policy updated 28 Oct (the copy in Play Games); Data safety to match. To go to Production with these |
| 1.2.5 | 14 | Production | 29 Oct 2026: internal testing 2:29; production saved and in Google's quick checks, then review (managed publishing off: it goes out by itself once approved). The best on the title opens the board and shows the player's place (no Leaderboard button); the Back buttons under the arrow gone; the arrow off the edge and the bottom corners kept from Android's back swipe; the row of three sends a word that does not fit down a row (SYSTEMS row 140) |
| 1.2.6 | 15 | Production | 29 Oct 2026: internal testing 2:40; production **live 29 Oct 2026 3:14** (it replaced 1.2.5 in review). The place on the plaque as "#101", kept on the device; at 130% letters the board's spans and the mode titles move down (SYSTEMS row 141). Left for the next: at 130% one long word in the Known Lines subtitle (RU, PT) is 8-10 px out |
| 1.2.7 | 16 | Production | 29 Oct 2026: internal testing 11:27; production **live 29 Oct 2026 11:55**. Every screen at 320 px across, measured on the OPPO (SYSTEMS row 142); the word "points" gives way to a big place; the same clear space between stacked buttons; a wheel while the board loads, stopping after 12 s with no answer (row 143). The AD_ID error at every release is an old active artifact on the closed track "1.0" (1.1.x, before ads); the 1.2.x bundles have the permission |
| 1.2.8 | 17 | Production | 29 Oct 2026: internal testing 15:03; production saved after the new store art was approved, waiting for the owner's "Submit 1 change for review"; the app's own icon is the new one, the penguin sliding on his belly (SYSTEMS row 144) |
| 1.2.9 | 18 | Production | 12 Nov 2026: straight to production, full rollout, notes in all six languages (the redrawn hill, SYSTEMS rows 152-156: real animals and penguins, new geysers, ramps, bridges and the fish gate, the find's prize kept secret, no stutter at bridges, nothing misplaced). Sent to review about 14:50, **live the same afternoon**. The AD_ID error again came from the old closed-track artifact (the bundle has the permission): "Release without permission" |
| 1.2.10 | 19 | Production | 12 Nov 2026 ~15:25: straight to production, full rollout, the same notes as 1.2.9 in all six languages. Fish and finds that 1.2.9's placement fix dropped under bridges and over crevasses are carried past them instead (a fifth of a run's fish back, SYSTEMS row 156). AD_ID error from the old closed-track artifact again: "Release without permission". **Live** by 13 Nov 2026 (13 installs) |
| 1.2.11 | 20 | Production | 13 Nov 2026 ~16:40: straight to production, full rollout, notes in all six languages (the comics in depth, redrawn real and their words rewritten; the finds and the buttons of real ice, Nunito Black; fish out of the smashed rocks; the lens over crevasses; comics smooth on slow phones; SYSTEMS rows 157-163). AD_ID error from the old closed-track artifact again (the bundle has the permission): "Release without permission". Sent for review; managed publishing off, so it goes live once approved. **Approved and live**, reported by the owner 17 Nov 2026 |
| 1.2.12 | 21 | Production | 17 Nov 2026: the release prepared as a draft (commit 969d0e5): bundle 21 uploaded, notes in six languages (the 1.2.12 block of `app-store-listing.md`, each under 500 characters), the store listing renamed "Ice Dasher" in six languages as a draft beside it. The AD_ID error from the old closed-track artifact again: "Release without permission". The listing draft had to be taken through its own Review step and saved before it joined the release in Publishing overview; that step now asks an AI asset declaration, left at "Don't label assets" (the owner's choice, 17 Nov 2026). **13 changes sent for review 17 Nov 2026** (the release, full rollout, and name and full description in six languages); managed publishing off, so it goes live once approved |
| 1.3.0 | 22 | Production | 18 Nov 2026 ~22:15: straight to production, full rollout, notes in six languages (the 1.3.0 block of `app-store-listing.md`): a skin for every creature, My profile with portraits, a player's profile from the board, the Today and This week boards with that day's and week's scores, Freeride first on the title, trophies to earn first, no fish in deep snow, smoother on slow phones (SYSTEMS rows 172-180). Sent on the owner's word without waiting for the slow suites (placement passed). AD_ID error from the old closed-track artifact again (the bundle has the permission): "Release without permission". **Sent for review 18 Nov 2026**; managed publishing off, so it goes live once approved |
| 1.3.1 | 23 | Production | 20 Nov 2026: bundle 23 built from commit aade26f (copy in ~/Desktop/icedasher-1.3.1/). The New Year event, the cards board (Play Games leaderboard "Profile cards" CgkIib2d5YELEAIQAg, made and published 19 Nov 2026 in Play Games Services, larger first; tamper protection turned **off** and published 20 Nov 2026 ~12:00 (nothing to protect on a board whose score is a time). Checked at 13:03 both ways, the OPPO and the emulator on two accounts: a card changed on one shows on the other the next time the board is opened (the board does not refresh while it is open). An earlier check that seemed to fail had tapped Android's own nav bar, not the game's Back, and so reopened the old board), the score on the revive screen, the wall along the bank, Back over the windows (SYSTEMS rows 181-187). Notes: the 1.3.1 block of `app-store-listing.md`. **Live 20 Nov 2026** (seen ~11:10): production, full rollout, 178 countries and regions |
| 1.3.2 | 24 | Production | 20 Nov 2026 ~14:10: straight to production, full rollout, notes in six languages (the 1.3.2 block of `app-store-listing.md`); bundle built from commit 0e14a7c (copy in ~/Desktop/icedasher-1.3.2/), uploaded from the browser. AD_ID error from the old closed-track artifact again (the bundle has the permission): "Release without permission". **Sent for review 20 Nov 2026**; managed publishing off |
| 1.3.3 | 25 | Production | 20 Nov 2026 ~17:20: straight to production, full rollout, notes in six languages (the 1.3.3 block of `app-store-listing.md`); bundle built from the 1.3.3 tree (commit 7d00424; copy in ~/Desktop/icedasher-1.3.3/), uploaded from the browser. AD_ID error from the old closed-track artifact again (the bundle has the permission): "Release without permission". **Sent for review 20 Nov 2026** |
| 1.3.4 | 26 | Production | 21 Nov 2026 ~22:45: straight to production, full rollout, notes in six languages (the 1.3.4 block of `app-store-listing.md`); bundle built from commit d09be3d (copy in ~/Desktop/icedasher-1.3.4/), uploaded from the browser. AD_ID error from the old closed-track artifact again: "Release without permission" (to be fixed for good by pausing the closed track "1.0"). 1.3.3 had gone live 20 Nov. **Sent for review 21 Nov 2026** |
| 1.3.5 | 27 | Internal testing | 23 Nov 2026 12:03: a test build, not for production (the real 1.3.5 goes out with a higher code). Crashlytics, and the shared board on board.icedasher.workers.dev: on the owner's OPPO the Play Games server code went through (player VitaliyGanea), the old best 41304 came in once, a run of 376 reached both Play Games and the server, and the panel showed the server's row with the Android head. The Game server credential (web client "Ice Dasher", project ice-dash-512913) is still Draft: it works for the internal testers only until Play Games Services → Publishing. AD_ID error again from the closed track "1.0" ("Release without permission"); the new bundle has AD_ID |
| 1.3.5 | 28 | Production | 23 Nov 2026 ~21:50: straight to production, full rollout, notes in six languages (the 1.3.5 block of `app-store-listing.md`); bundle built from commit 6b3cafb (copy in ~/Desktop/icedasher-1.3.5/), signer checked, uploaded from the browser. The AD_ID error from the old closed-track artifact again (the bundle has the permission): "Release without permission". Sent for review together with Data safety (crash logs; Name and User IDs from Play Games for the shared board, optional, for app functionality, not shared). The Play Games "Game server" credential published the same evening, so the shared board's sign-in works for every player. Managed publishing off. **Approved and published within the hour** (Play's "App update published", 23 Nov 2026); the owner then asked for it to be withdrawn in favour of 1.3.6, but a published full rollout cannot be taken back, so 1.3.6 replaces it |
| 1.3.6 | 29 | Production | 23 Nov 2026 ~23:40: straight to production, full rollout, notes in six languages (the 1.3.6 block of `app-store-listing.md`: 1.3.5's lines, the Market's added); bundle built from the 1.3.6 tree (commit f9e6efe; copy in ~/Desktop/icedasher-1.3.6/), signer checked. The Market shut while a run waits (row 202) and no bridge flash on the title (row 203). AD_ID error from the old closed-track artifact again: "Release without permission". Sent for review. **Live** by 30 Nov 2026 (Production: latest release 29) |
| 1.3.7 | 30 | Production | 30 Nov 2026 ~17:50: straight to production, full rollout, notes in six languages (the 1.3.7 block of `app-store-listing.md`); bundle built from commit be74b42, signer checked, AD_ID in the bundle's manifest. Faster drawing on slow phones (row 207), test ads on the owner's phones, reach for fish only, ten ad doubles a day, no catch-up after a stall (row 208). AD_ID error from the old closed-track artifact again: "Release without permission". Managed publishing off. **Sent for review 30 Nov 2026** |
| 1.3.8 | 31 | Production | 4 Dec 2026 ~00:45: straight to production, full rollout, notes in six languages (the 1.3.8 block of `app-store-listing.md`); bundle built from commit 5a7883e (copy in ~/Desktop/icedasher-1.3.8/), signer checked, AD_ID in the bundle's manifest. Five new creatures (husky, wolverine, snow monkey, raven, polar bear) and the Thaw event with the woolly mammoth beside the New Year (row 209). 1.3.7 had gone live 30 Nov. AD_ID error from the old closed-track artifact again: "Release without permission". Managed publishing off. **Sent for review 4 Dec 2026** |
| 1.3.9 | 32 | Production | 8 Dec 2026 ~18:10: straight to production, full rollout, notes in six languages (the first two lines of the 1.3.9 block of `app-store-listing.md`; the iPhone line left out); bundle built from commit 55c738a (copy in ~/Desktop/icedasher-1.3.9/), signer checked, AD_ID in the bundle's manifest. Four new Known Lines (row 213), the mammoth lighter to draw (row 212), the iPhone's App Store lookup (row 210, iPhone only). 1.3.8 had gone live by 8 Dec (Production: latest release 31). AD_ID error from the old closed-track artifact again: "Release without permission"; the one warning is the usual missing native debug symbols. Managed publishing off. **Sent for review 8 Dec 2026** |
| 1.3.10 | 33 | Production | 9 Dec 2026 ~20:40: straight to production, full rollout (100%, all 178 countries), notes in six languages (the 1.3.10 block of `app-store-listing.md`, the same three lines as the App Store); bundle built from commit d7813bc (copy in ~/Desktop/icedasher-1.3.10/), signer checked (SHA-1 B5:D4:…:FB:7D), AD_ID in the bundle's manifest. New trees and stones in every stretch (row 214), more fish from a snowball's smash (row 216), the Viking and the Astronaut lighter to draw (row 215). 1.3.9 had gone live on 8 Dec (Production: latest release 32). The Crashlytics mapping upload answered 503 on the first build; the second went through. AD_ID error from the old closed-track artifact again: "Release without permission"; the one warning is the usual missing native debug symbols. Managed publishing off. **Sent for review 9 Dec 2026**; **published 9 Dec 2026** (Production on 10 Dec: latest release 33 (1.3.10), 178 countries / regions) |
| 1.3.11 | 34 | Production | 11 Dec 2026 ~00:30: straight to production, full rollout (100%), notes in six languages (the 1.3.11 block of `app-store-listing.md`, the same four lines as the App Store); bundle built from commit 590f3a4 (copy in ~/Desktop/icedasher-1.3.11/), signer checked (SHA-1 B5:D4:…:FB:7D), AD_ID in the bundle's manifest. The ANIME event and its five animated frames, sixteen styled avatar frames for golden fish, an event's leftovers swapped for fish, scree instead of basalt columns, the menus without filter glitches (rows 214, 217–222). Every fast suite passed but `looks` (the 6 creatures without skins, as since 1.3.8). AD_ID error from the old closed-track artifact again: "Release without permission"; the one warning is the usual missing native debug symbols; no device changes. Managed publishing off. **Sent for review 11 Dec 2026** (the owner: "dupa teste faci commit + push, build si arunci totul pe app store si android"); **published 11 Dec 2026** |
| 1.3.12 | 35 | Production | 11 Dec 2026 ~17:40: straight to production, full rollout (100%), notes in six languages (the 1.3.12 block of `app-store-listing.md`); bundle built from commit ce76581 (copy in ~/Desktop/icedasher-1.3.12/), signer checked (SHA-1 B5:D4:…:FB:7D). The taps on My profile and the first-play day kept with the account (row 226), the new-version notice asked again on coming back to the game (223), links into an event (224). AD_ID error from the old closed-track artifact again: "Release without permission"; no device changes. Managed publishing off. **Sent for review 11 Dec 2026** (the owner: "commit push, build si push pe ios si android"); **published** by 12 Dec 2026 (Production: latest release 35 (1.3.12), 178 countries / regions). The same day the AD_ID error was dealt with for good (the owner: "fixeaza problema de deploy pentru android, este o problema mai veche"): the closed track "1.0", whose only release was 1.1.1 (21 Oct 2026, before ads, no AD_ID in its manifest), was **paused** and the change sent for review (12 Dec 2026), published the same day (Closed testing now lists "1.0" under Paused tracks); a paused track's artifact is no longer active, so the next release should not ask for "Release without permission". The other closed track, "Alpha", has no release |
| 1.3.13 | 36 | Production | 12 Dec 2026 ~23:30: straight to production, full rollout (100%), notes in six languages (the 1.3.13 block of `app-store-listing.md`); bundle built from commit 8017c9d (copy in ~/Desktop/icedasher-1.3.13/), signer checked (SHA-1 B5:D4:…:FB:7D). The run's bends in Freeride (SYSTEMS 228), the snowball rising in the air (229), the board fetched afresh on opening and another player's taps on the card (227, 230). **No AD_ID error this time**: pausing the closed track "1.0" settled it; the only message was the usual one about native debug symbols. No device changes. Managed publishing off. **Sent for review 12 Dec 2026** (the owner: "fara sa astepti raspunsuri de la mine, fixeaza totul ce este de fixat apoi push peste tot"); **live** by 14 Dec 2026 |
| 1.3.14 | 37 | Production | 14 Dec 2026 ~17:50: straight to production, full rollout (100%), notes in six languages (the 1.3.14 block of `app-store-listing.md`); bundle built from the tree of commits 0e546e1 + a06274f (copy in ~/Desktop/icedasher-1.3.14/), signer checked (SHA-1 B5:D4:…:FB:7D), AD_ID in the bundle's manifest. Creature levels (SYSTEMS 241), the iPhone's stops mended (242, the HUD's text), the rolling boulder and RAZOR! (231-232), five skins and frames tried on before buying (234-238), Skip for a find and the gift (240), the economy stats sent to the board (239; the server deployed and its two D1 columns added the same day). Sent while the last test suites were still running (the owner: "fa push peste tot, urca pe live in timp ce testele ruleaza"). The only message was the usual one about native debug symbols; no device changes. Managed publishing off. **Sent for review 14 Dec 2026**. Data safety's "Other actions" given the purpose Analytics as well (the stats), saved and sent with the release: the review restarted with both (the owner: "da, go"). The checks still running at sending all passed afterwards: 37 of 37 fast suites, playtest, textfit (every word fits) |
| 1.3.15 | 38 | Production | 15 Dec 2026 ~12:30: straight to production, full rollout (100%), notes in six languages (the 1.3.15 block of `app-store-listing.md`, German shortened to 494 characters); bundle built from commit 202bbe2 (copy in ~/Desktop/icedasher-1.3.15/), signer checked (SHA-1 B5:D4:…:FB:7D), AD_ID in the bundle's manifest. The transfer code between Android and iPhone (SYSTEMS 243), the camera moving with what he does in every mode (245), the avalanche as one cartoon mass (247), a bend carrying him the whole way (244), the update window kept until put away, in players' words (246). 1.3.14 had gone live by 15 Dec (Play page and App Store lookup both 1.3.14); version.json moved to 1.3.14 the same day. No AD_ID error any more (the closed track "1.0" paused 12 Dec); the only message was the usual one about native debug symbols; no device changes. Data safety checked against the transfer code: the save sent for it is App activity > Other actions, already declared optional, for App functionality; nothing to change. Managed publishing off. **Sent for review 15 Dec 2026** (the owner: "hai sa facem commit si push, deploy, build si push pe ios android"). Checks: playtest passed before sending; the fast suites still running then all passed afterwards (37 of 37), and textfit (every word fits) |
| 1.3.16 | 39 | Production | 16 Dec 2026 evening: straight to production, full rollout (100%), notes in six languages (the 1.3.16 block of `app-store-listing.md`); bundle built from commit 280ce2e (copy in ~/Desktop/icedasher-1.3.16/), signer checked (SHA-1 B5:D4:…:FB:7D). The Frozen Harbour and Moorings (SYSTEMS 250-251), the Arctic Fox (252), medallions and the Magnet (253), every prize opening its own way (254), Avalanche a chase from the start (249), nine creatures made stronger (248); not the achievements (the owner sees their list first). Only the usual native debug symbols warning; no device changes. 1.3.15 was live on both stores by then. **Sent for review 16 Dec 2026** (the owner: "azi facem push la tot in afara de" the achievements). Checks: playtest passed (525), the fast suites still running when sent (looks fixed for the fox's skin to come). |
| 1.3.17 | 40 | Production | 17 Dec 2026 ~17:20: straight to production, full rollout (100%), notes in six languages (the 1.3.17 block of `app-store-listing.md`); bundle built from commit f83b356 (copy in ~/Desktop/icedasher-1.3.17/), signer checked (SHA-1 B5:D4:…:FB:7D). Chests in the Market with rare looks (SYSTEMS 257-258), rarities for every frame and fifty chest-only frames, twenty that move on an opened profile (259-260), the chests' prices after the audit (261), the medallions' first part and the hand (255), the pause button on the left (256); not the achievements. Only the usual native debug symbols warning; no device changes. 1.3.16 live on Play by then. **Sent for review 17 Dec 2026** (the owner: "trimite acuma"). Checks: playtest passed on all four (556), textfit every word fits, the fast suites passed up to `fork`; `placement` to `mech` and `economy` still running when sent. Next versionCode 41 |
| 1.3.18 | 41 | Production | 21 Dec 2026: straight to production, full rollout (100%), notes in six languages (the 1.3.18 block of `app-store-listing.md`, all six recognised); bundle built from commit b329ed9 (c7a39b7 and the 39 achievement ids in `play-ids.xml`; copy in ~/Desktop/icedasher-1.3.18/icedasher-1.3.18-41-cu-trofee.aab), signer checked (SHA-1 B5:D4:…:FB:7D), AD_ID kept, 41 CgkI ids inside (39 achievements, 2 leaderboards). The Pika for new players, the pillow buttons, the geyser's rifts, chests under snow, the trophies on Play Games. Only the usual native debug symbols warning. 1.3.17 live by then. **Sent for review 21 Dec 2026** (the owner: "fa push pe live ios + android"). **Play Games achievements, 21 Dec 2026:** seven languages added to the Play Games project (ru-RU, ro, es-ES, es-419, pt-BR, pt-PT, de-DE), the 39 imported from one ZIP (`AchievementsMetadata.csv`, 273 localisation rows, icons), published; the icons then replaced one by one with the medals on a block of ice (the owner chose variant A; ~/Desktop/trofee-gheata-A/play-512, drawn by ice-icons.js beside them) and published again the same day. Checks (the other session's runs, and mine after sending): the fast suites passed but for two fox checks in `perks.js`, a stale test since the run's sway carries the rider (fixed in 4f5a344; the perk itself works); `economy` passed too (989 ok in all). Next versionCode 42 |
| 1.3.19 | 42 | Production | 22 Dec 2026 (1.3.18 live the same day): straight to production, full rollout (100%), managed publishing off, notes in six languages (Kitsune, the fox's and pika's comics, the tasks chip), all six recognised; bundle built from 8b8784f on branch `1.3.18`; one warning only (no native debug symbols); quick checks passed, **in review**. |

Store art, 29 Oct 2026: the listing's icon and feature graphic replaced in all six languages (each translation had its own copy) with the user's Gemini pictures of the penguin sliding on his belly (SYSTEMS row 144); AI asset declaration "Don't label assets", as for the screenshots. The same icon and feature graphic set in the Play Games project's properties. Both saved; sending them (12 listing changes, and Publish for Play Games) is the owner's click.

Applied for production access on 19 Oct 2026; granted by 22 Oct 2026
(Dashboard: "Congratulations! Your game has been granted Google Play
production access"). Open testing is open too. Production stays "Inactive"
until a release is rolled out there: Dashboard → Create and publish a release
→ Select countries and regions, then Create a new release.
Done on 22 Oct 2026: all 177 countries plus rest of world, then 1.1.2 with
release notes in en-US only — the store listing had no other language yet,
and Play refuses notes for a language the listing lacks ("Unsupported
language translation found"). Managed publishing is off, so the release went
live by itself once approved: https://play.google.com/store/apps/details?id=com.veetalea.icedash

versionCode 1 was uploaded once and withdrawn; every new upload needs a higher
number (`android/app/build.gradle`). The next one is **40**.

To build: `bash build-android.sh`, `npx cap sync android`, then in `android/`
`./gradlew bundleRelease` with `JAVA_HOME` set to JDK 21. The bundle is
`android/app/build/outputs/bundle/release/app-release.aab`. It is signed only
if `android/keystore.properties` (git-ignored) points at the upload key; on
Linux: `storeFile=/home/vitaliy/.icedash-signing/upload.jks`, JDK 21 in
`~/.local/jdk-21`, and `bash ./gradlew` (the script is not executable there).
Check the signer before uploading: `keytool -printcert -jarfile` on the
bundle must show the SHA-1 above.

Uploading: Test and release → Closed testing → track → Create new release
(or Edit release) → upload or "Add from library" → Next → **Save** — and
check the release no longer says "Draft" — then Publishing overview →
Submit changes for review. The deobfuscation-file warning can be ignored
(the code is not minified).

## Ads and the leaderboard (1.2.0)

What the app does is in SYSTEMS.md row 131. What has to be set up outside
it, once, with the same Google account as Play Console:

**AdMob** (admob.google.com)
1. Create the AdMob account (country, time zone, currency). Payment details
   can wait until the first payout threshold.
2. Apps → Add app → Android → listed on a store: Yes → find
   `com.veetalea.icedash` → Add. AdMob reviews the app (a few days); until
   then ads are limited.
3. App settings → **App ID** (`ca-app-pub-…~…`) → `admob_app_id` in
   `android/app/src/main/res/values/play-ids.xml`.
4. Ad units → Add ad unit → **Rewarded** ("Revive and double", reward 1 ×
   "reward") → its **ad unit id** (`ca-app-pub-…/…`) → `AD_UNIT` in
   `js/native.js`.
5. Privacy & messaging → **European regulations (GDPR)** → create a message
   for Ice Dash in the six languages → Publish. Without a published message
   there are no ads at all: found on the emulator (26 Oct 2026, the real App
   ID, no message yet), the consent check fails outright ("no form(s)
   configured for the input app ID"), and `native.js` asks for no ad until
   it has an answer. Publish it before the build goes to Play.
6. **app-ads.txt** — AdMob verifies the app through it (added 23 Oct 2026,
   "We couldn't verify Ice Dash"; publisher id `pub-6104904420104536`). It
   must sit at the root of the developer website named in the Play listing,
   and the Play listing had none. The site is the GitHub user site: a public
   repository named exactly `vitalyganea.github.io` with one file,
   `app-ads.txt`:
   `google.com, pub-6104904420104536, DIRECT, f08c47fec0942fa0`
   (served at https://vitalyganea.github.io/app-ads.txt; the project site
   with the privacy policy stays at /ice-dash/). On 26 Oct 2026 the live
   listing named `https://vitalyganea.github.io/ice-dash/` as its website;
   app-ads.txt is read from the root of that host, so the repository is all
   it takes (the Website may also be set to the bare host). In AdMob, a day
   later, Apps → app-ads.txt → Check for updates (Google says up to 7 days).

**Play Games Services** (Play Console → Grow users → Play Games Services)
1. Setup and management → Configuration → "No, my game doesn't use Google
   APIs" → create the Play Games project. Its **project id** (digits) →
   `game_services_project_id` in `play-ids.xml`.
2. Credentials → Add credential → Android: the OAuth consent screen first
   (app name, support email), then an Android OAuth client for
   `com.veetalea.icedash` with the SHA-1 of the **app signing key** (Test
   and release → App integrity → App signing). A second one with the upload
   key's SHA-1 (above) lets a build signed here sign in too.
3. Leaderboards → Add leaderboard: **Freeride**, numeric, no decimals,
   larger is better → its **leaderboard id** (`CgkI…`) →
   `leaderboard_freeride` in `play-ids.xml`. Tamper protection was on at
   first and turned off (and published) on 28 Oct 2026: the board stayed
   empty although 1.2.0 had sent a best of 17477 from a phone signed in to
   Play Games (Play Console showed no scores at all). It was not the cause: the app never sent a score, because Capacitor's
   `getLong` gives null for a number that arrives as an Integer (fixed in
   1.2.2, SYSTEMS.md row 136). It may be turned on again.
4. Testers: add the testers' accounts; then Review and publish the Play
   Games configuration (it can go out before the app does).

**Play Console declarations, with 1.2.0**
- App content → Ads: Yes. Advertising ID: Yes (above).
- Data safety (from Google's own disclosure pages for the Mobile Ads SDK and
  Play Games Services; the developer answers for them): data is collected,
  all encrypted in transit, no account creation in the app.
  - Location → Approximate location (IP), App activity → App interactions,
    App info and performance → Diagnostics, Device or other IDs: collected
    and shared, for Advertising or marketing, Analytics, Fraud prevention.
    Not optional.
  - App activity → Other actions (the Freeride score sent to Play Games):
    collected, not shared, for App functionality. Optional (only when
    signed in to Play Games).
  - The review card (SYSTEMS.md row 132) adds nothing: the rating goes
    straight to Google Play under Play's own terms, and the app never
    receives it (Google's In-App Review page: user-entered data, used for a
    review on the Play Store).
- Privacy policy: `privacy.html` describes all three (ads, board 23 Oct,
  review card 26 Oct 2026); it must be live on GitHub Pages before 1.2.0 is.
- Store listing: the texts in `listing.md`, rewritten for search on 26 Oct
  2026 (name, short and full description in all six languages). The ones
  live until then say "no ads, no data collected", which 1.2.0 ends. Add
  the five translations first: only then can 1.2.0 have release notes in
  all six languages.

Until the ids are in, a build plays Google's test ads and has no board; a
build sent to Play must have all four.

## Testers

- Closed testing needs **12 testers opted in for 14 days in a row** before
  "Apply for production" (Dashboard) unlocks.
- Only Gmail accounts on the list **QA Ice Dash** can join. Google sends them
  nothing: add the address, then send them the opt-in link yourself
  (`https://play.google.com/apps/testing/com.veetalea.icedash`).
- On the phone, logged in with that same account, Play shows
  "Install (early access)". If no install button appears, open the link in
  Chrome rather than the Play app.
- A Google Group as the tester list saves collecting addresses: anyone who
  joins the group can opt in.
- Testers must be real people; fake accounts can close the developer account.

## Plan (agreed 5 October 2026)

1. **Android to production.** 1.0.2 (edge to edge for Android 15) on the
   closed track; 12 testers for 14 days; then "Apply for production".
2. **Leaderboards (1.1).** Google Play Games Services, Android only through
   `native.js`: Freeride distance, Time Rush score, Daily Line (the same line
   for everyone, so a fair daily board); the weekly span is the "season".
   Optionally the 30 trophies as Play achievements. Needs the Play Games
   project, leaderboard ids and OAuth with both SHA-1 fingerprints (upload
   key and Play app signing key) — the usual place it goes wrong. Testable
   only on a real phone. Update Data safety and the privacy policy.
3. **Ads (1.2), if wanted.** Android only, rewarded ads at the revive and
   results screens, EU consent (UMP); Ads = Yes, Advertising ID = Yes, Data
   safety and the privacy policy updated. Playables stays ad-free.
4. **iOS, once Android has players.** `npx cap add ios`, the same game files;
   `native.js` without the back button. Needs a Mac with Xcode (or a cloud
   build such as Codemagic or GitHub Actions on macOS) and an Apple Developer
   account at $99 a year; testing through TestFlight.
   Begun 3 Nov 2026 (account paid and active the same day; built on
   GitHub Actions): see `app-store.md`.

The web version keeps running throughout. It can also be served from an
own server: the files on `build-android.sh`'s list behind any web server with HTTPS.

## Promotional content (event cards on Google Play), 11 Dec 2026

From the store audit (the owner: "fa-le pe fiecare la rand"). Grow users → Promotional
content → Create event. An event lasts at most 28 days and must start more than 24 h
ahead; no deep link is asked for. Texts in six languages (tagline ≤ 80, description ≤ 500;
"Manage languages" in the language menu, then "Next language"); the primary image is
1920x1080 with no words on it (`store/events/*-card.jpg`, real runs with the HUD off),
uploaded through the asset library while the default language is shown (an image added
while another language is shown stays on that language only; "Attach to event" from the
library puts it on the default). AI asset declaration: "Don't label assets".

| Event (internal name) | Type | Shown | Status |
|---|---|---|---|
| ANIME Festival 2027 | Time-limited, competition/challenge | 13 Dec 2026 – 9 Jan 2027 | submitted 11 Dec 2026 |
| New Year 2027 gifts | Time-limited, special | 13 Dec 2026 – 7 Jan 2027 | submitted 11 Dec 2026 |
| The Thaw 2027 mammoth (1) | Time-limited, competition/challenge | 8 Jan – 4 Feb 2027 | submitted 11 Dec 2026 |

Still to make (each at most 28 days): ANIME 10 Jan – 6 Feb, 7 Feb – 6 Mar, 7 – 31 Mar;
the Thaw 5 – 28 Feb. Texts: `ev-*` in the scratch of 11 Dec are in the table below the
App Store's In-App Events (`app-store.md`), the same words.

## Store listing refreshed, 11 Dec 2026 (the store audit)

All six languages: the eight phone screenshots replaced by the 1.3.11 set from
`store/promo.js` (today's counts: 25 creatures, 18 skins, 14 Known Lines, 28 frames; an
events picture of the ANIME page in place of Time Rush; the profile with the Sakura frame
that moves), uploaded as `<lang>-dec11-NN-*.png`, and the new full descriptions (the
"Full descriptions, 11 Dec 2026" block of `listing.md`). The name and the short
description are unchanged (the name is the owner's to decide). Uploading: the asset
library's file input attaches what it takes in whatever order the uploads finish, so
the pictures were removed and attached again from the library in order (select
01→08, "Attach to listing"); a translation with no screenshots of its own shows the
default language's. AI asset declaration: "Don't label assets". **12 changes sent for
review 11 Dec 2026.**
