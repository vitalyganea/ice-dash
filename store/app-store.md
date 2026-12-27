# App Store (the iPhone app)

What exists on Apple's side, what was decided, and what is left. The Android
side is in `play-console.md`; the code is described in `CLAUDE.md` (iPhone)
and SYSTEMS row 148.

## Account

| | |
|---|---|
| Program | Apple Developer Program, enrolled as an individual (the owner's legal name is the seller on the App Store) |
| Team ID | 6Q7DMJAPL4 |
| Paid | 3 Nov 2026, US$99 a year; renews 4 Nov 2027 |
| Active | 3 Nov 2026 (about half an hour after paying) |
| Bundle ID | `com.veetalea.icedash`, the same as on Android; registered 3 Nov 2026 (App ID 74T58DYCNT) with Game Center and iCloud (CloudKit option, no container: the save uses only the key-value store) |
| App Store Connect | app record created 3 Nov 2026: **"Ice Dash: Penguin Slide"** ("Ice Dash" is taken on the App Store; the owner chose this name), Apple ID 6830137061, primary language English (U.S.), SKU `icedash`, user access Full; version 1.0 waiting (to become 1.2.9 with the first build) |
| Terms | App Store Connect Terms of Service accepted by the owner, 3 Nov 2026 |

## Building without a Mac

Nobody here has a Mac. `.github/workflows/ios.yml` builds on GitHub's macOS
runners, free for this public repository: Debug for the simulator and
Release for a phone, both unsigned, then walks the Debug build on iPhone,
small iPhone and iPad simulators and keeps the pictures (artifact
`ios-walk`). Codemagic (500 free minutes a month) was the other choice; it
needs an account of its own, GitHub does not.

## Stage 1 (3 Nov 2026): done without the account

The project, the Game Center and iCloud plugin, the iPhone's ads and
tracking question, its words for the board, the privacy policy, the walk.
Version 1.2.9.

## Stage 2: needs the account (left to do)

1. ~~Identifiers~~: done 3 Nov 2026.
2. ~~App Store Connect record~~: done 3 Nov 2026.
3. ~~Game Center~~: done 3 Nov 2026, after an hour of "Sorry, something
   went wrong" (503s from App Store Connect for the new record, while
   Apple's status page said all was well). Classic leaderboard "Freeride",
   Leaderboard ID `freeride` (the id in `ios/ids.xcconfig`), Integer, best
   score, high to low, not hidden; names as the game's own mode names, with
   the game's word for points: English (U.S.) Freeride / point, points;
   Russian Фрирайд / очко, очков; Romanian Liber / de puncte (one suffix
   only there); Spanish (Mexico) Libre / puntos (one suffix); Spanish
   (Spain) Libre / punto, puntos; Portuguese (Brazil) Livre / ponto, pontos;
   German Freie Fahrt / Punkt, Punkte. "Prepare for Submission": it goes
   for review with the first version.
4. ~~API key~~: done 3 Nov 2026. The owner asked for API access (approved
   at once), made an Admin key "GitHub Actions" and put it in the
   repository's secrets `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`.
   Keys are never typed here.
5. ~~AdMob~~: done 3 Nov 2026. iOS app "Ice Dash: Penguin Slide" (not yet
   linked to a store; AdMob reviews it once the App Store listing is live
   and linked in its App settings), app id `ca-app-pub-6104904420104536~5953442824`
   in `ios/ids.xcconfig`; rewarded unit "Revive and double" (1 Reward, no
   partner bidding) `ca-app-pub-6104904420104536/8308143427` in
   `AD_UNIT_IOS`. The EU consent message (Privacy & messaging → European
   regulations) now covers both apps, the iOS one with the same privacy
   policy URL; the owner clicked "Publish changes" (the classifier stops
   that click here). app-ads.txt (https://vitalyganea.github.io/app-ads.txt)
   already lists the publisher id; AdMob finds it through the store
   listing's website, so the App Store listing's Marketing URL must be
   `https://vitalyganea.github.io/ice-dash/` (stage 3).
6. `.github/workflows/ios-release.yml` (by hand: Actions → iOS release):
   archives unsigned, signs the frameworks and the app ad hoc with the
   entitlements written out in full, then `-exportArchive` signs with
   Apple's cloud-managed certificate and uploads (no certificate made per
   run or kept anywhere). The build number is the workflow's run number.

## Submitted (3 Nov 2026, about 17:10 Chișinău time)

Version 1.2.9 with build 5 and the Game Center leaderboard Freeride, one
submission ("2 Items Submitted"), state WAITING_FOR_REVIEW; release
automatically once approved. The owner clicked "Submit for Review" (the
classifier stops that click here, as it stops Play's and AdMob's publishing).

What the submission holds:
- Listing in English (U.S.), Romanian, Russian, Spanish (Spain and Mexico),
  Portuguese (Brazil), German (`app-store-listing.md`): name, subtitle,
  description, keywords, promotional text, support and marketing URL,
  privacy policy URL in every language, copyright "2026 Vitalie Ganea".
- Screenshots: 8 for the iPhone (6.1/6.3-inch, 1206x2622, which App Store
  Connect now asks for and scales to the other iPhones) and 8 for the
  13-inch iPad (2064x2752) in each language, from `store/promo.js`
  (PROMO_FORMAT=iphone|ipad, the iPhone set shrunk from 1320x2868).
- Category Games (Casual, Action); price free; 175 countries or regions.
- Age rating 4+ (all None or No; Advertising Yes; not Made for Kids).
- Content rights: uses third-party content (the ads), with the rights (the
  owner's answer).
- App Privacy, published by the owner: Coarse Location, Device ID, Product
  Interaction, Advertising Data (third-party advertising, analytics), Crash,
  Performance and Other Diagnostic Data (analytics); none linked to the
  user, none used for tracking ("Data Not Linked to You").
- App Review contact: the owner, zzzvitalii@gmail.com; sign-in not
  required; a note on the ads, the board and the iCloud save.

EU trader declaration (Business → DSA): the trader route's phone check
never got through (3 Nov: "Too many verification codes have been sent";
9 Nov: the SMS to the Moldovan number never arrived). On 9 Nov 2026 the
owner declared "I'm not a trader under the DSA"; Business → Compliance
shows Digital Services Act, 27 countries, Active. A declared status keeps
the app on the EU storefronts (only apps with no status are removed), with
no contact details shown. The owner may switch to trader later from the
same row, once the SMS arrives (the form already holds "Dacia 34/1", Chisinau
2060 and the email; the phone is left).

Answered on 4 Nov 2026, 1:00: Guideline 2.1, Information Needed (shown as
"Rejected, 2.1.0 Performance: App Completeness"; the leaderboard stays Ready
for Review). Apple wants, in the App Review notes, a screen recording from a
real device beginning at the app's launch, plus the app's purpose, how to
use it, its outside services, regional differences and third-party
content: `app-review-notes.md`. Then the owner clicks "Resubmit to App
Review".

AdMob shows the iOS app as "Requires review, Limited ad serving: add store
to lift limit", so the iPhone gets almost no real ads until the app is live
and linked in AdMob (Apps → the iOS app → Add store). With no ad loaded the
game hides the revive and double offers, as on Android.
For the recording the owner installs a TestFlight build made with
`ios-release.yml`'s test_ads box (AD_UNIT_IOS emptied, Google's test unit,
which always has an ad); the version keeps build 5.
Resubmitted 4 Nov 2026 10:09 UTC by the owner, state WAITING_FOR_REVIEW:
the notes from `app-review-notes.md` (set through App Store Connect's own
API from the page) and the recording attached (720x1558 H.264, 50 MB, 6.5
minutes, made from the phone's 730 MB HEVC file).
Still WAITING_FOR_REVIEW on 11 Nov 2026 (seven days, no message from Apple).
That day the owner asked App Review about it (developer.apple.com/contact →
App Review → App Review Status → Email), case 30000011995418; the answer comes
by email to the account's address.
Still WAITING_FOR_REVIEW on 13 Nov 2026 (nine days since the resubmission): no new
message on the submission, history unchanged since 4 Nov 12:09, the Free Apps
Agreement and the DSA row both Active, so nothing on the account holds it.
On 15 Nov 2026 the owner asked for an expedited review (developer.apple.com/contact/app-store/?topic=expedite, from the home PC); that evening it was taken up.
**Approved 15 Nov 2026**: In Review 18:43, Ready for Distribution 18:58
(Chișinău time), eleven days after the resubmission, without a word on the
case. Released at once (automatic release), live on the App Store:
https://apps.apple.com/us/app/ice-dash-penguin-slide/id6830137061 (checked
16 Nov: free, 4+, Casual, 12.5 MB, iOS 15+, Game Center leaderboard).
Left after it:
- AdMob: linked to the store listing 16 Nov 2026 (the owner clicked Add and
  Save; found by the listing's URL, not its numeric ID). Verification of
  app-ads.txt failed at first ("your details don't match"), though the file
  at https://vitalyganea.github.io/app-ads.txt has the right line and the
  listing's seller URL is https://vitalyganea.github.io/ice-dash/, the same
  domain that verified the Android app: AdMob's crawler had not caught up.
  Status "Verify app to lift limit"; check again a day later.
- The store page lists the languages as English only: the build declares no
  localizations (CFBundleLocalizations in Info.plist), though the game
  speaks six. Add them in the next build.
- 1.2.9 on the iPhone is the game as of 3 Nov, before the hill was redrawn
  (Android 1.2.9-1.2.11); the next iOS build should carry 1.2.11, and the
  listing's "crystal rings" become the arcs of leaping fish.

## Stage 3: the store

Listing in six languages from `listing.md` (name 30 characters, subtitle
30, keywords 100, description), screenshots for the 6.9" iPhone and the
13" iPad from the game itself, an app preview from the 30 s gameplay clips
(App Store previews may show only the app, so not the trailer), App Privacy
answers (as Play's Data safety: AdMob's data for advertising, analytics and
fraud prevention; the score to Game Center), age rating, the EU trader
declaration (the owner confirms), then the owner's "Submit for Review".

## Builds

| Version | Build | Sent | Notes |
|---|---|---|---|
| 1.2.9 | 1 | 3 Nov 2026 11:57 UTC, `ios-release.yml` run 1 | the first: "Upload succeeded"; the only warning, no dSYM inside Google's own frameworks (they ship none). Ad hoc entitlements seen in the log (Game Center, key-value store) before Apple's signing |
| 1.2.9 | 2 | 3 Nov 2026, run 2 | the app's own AdMob app id and rewarded unit (real ads) |
| 1.2.9 | 3 | 3 Nov 2026, run 3 (second attempt: the first stopped at "Error Downloading App Information" from App Store Connect, a passing fault) | the hill no longer trembles (SYSTEMS row 149); the iPhone starts at Auto graphics |
| 1.2.9 | 4 | 3 Nov 2026, run 4 | Low sharpness on the iPhone never under half the screen's density (SYSTEMS row 150) |
| 1.2.9 | 5 | 3 Nov 2026, run 5 | no tracking question, NSUserTrackingUsageDescription gone (SYSTEMS row 151); the build to submit |
| 1.2.9 | 6 | 4 Nov 2026, run 6, test_ads | build 5 with Google's test ads, for App Review's screen recording only; never submitted |
| 1.3.0 | 11 | 18 Nov 2026, run 11, branch `1.3.0` | skins for every creature, My profile, portraits, day and week boards (SYSTEMS rows 172-180); submitted for review 18 Nov 2026 |
| 1.3.1 | 12 | 20 Nov 2026, run 12, branch `1.3.0` | the New Year event, the cards board (Game Center leaderboard "Profile cards" `cards`: Integer, most recent score, high to low, hidden), the revive score, the bank wall (SYSTEMS rows 181-187). Version 1.3.1 created 20 Nov 2026, What's New in all seven localizations (the 1.3.1 block of `app-store-listing.md`), build 12, release automatic to all users at once; the version and the leaderboard **submitted for review together 20 Nov 2026 ~11:05** on the owner's word, without waiting for the test suites: 2 Items Submitted, Waiting for Review |
| 1.3.2 | 13 | 20 Nov 2026, run 13, branch `1.3.0`, commit 0e14a7c | geysers throw, the twin fish, avatars on the board, the event page bigger and framed, a richer wreath and gifts. 1.3.1 (build 12) was taken out of review on the owner's word and the same version record renamed 1.3.2: build 13, What's New in seven localizations (1.3.1's lines folded in, as 1.3.1 never reached the iPhone), the cards leaderboard added again; **submitted 20 Nov 2026 ~14:25**: 2 Items Submitted, Waiting for Review |
| 1.3.3 | 14 | 20 Nov 2026, run 14, branch `1.3.0`, commit 7d00424 | a free gift every 12 hours, medals on the card, My profile made over, the update notice. 1.3.2 (build 13) taken out of review on the owner's word and the same record renamed 1.3.3: build 14, What's New in seven localizations, the cards leaderboard added again; **submitted 20 Nov 2026 ~17:37**: 2 Items Submitted |
| 1.3.4 | 15 | 21 Nov 2026, run 15, branch `1.3.0`, commit d09be3d | the Dragon's egg and the Sakura Garden, upgrades, a dearer Market, smooth at 90/120 Hz, lifelike avatars. 1.3.3 (build 14) was still waiting: taken out of review on the owner's word, the same record renamed 1.3.4, build 15, What's New in seven localizations, the cards leaderboard added again; **submitted 21 Nov 2026 ~22:45**: 2 Items Submitted |
| 1.3.5 | 16 | 23 Nov 2026, run 16, branch `1.3.0`, commit 70f05be | a TestFlight build, not submitted: Crashlytics (Firebase `ice-dasher`) and the shared board. On the owner's iPhone Game Center's signature went through (player "veetalea"), the old best 186732 came in once with the card, and the board showed both phones' players (VitaliyGanea from Android). The iOS check run 14 on the same branch passed (26 min, Firebase by SPM the first time) |
| 1.3.5 | 17 | 23 Nov 2026, run 17, branch `1.3.0`, commit 6b3cafb | the 1.3.5 release: the shared board, Crashlytics, spans of ice, Avalanche in sight, six trophies, the orca side on, the New Year's 2,027, the economy and the fair-play pause. Version 1.3.5 created, What's New in seven localizations (the 1.3.5 block of `app-store-listing.md`), build 17, released automatically to all users at once; **submitted 23 Nov 2026 ~22:00**: Waiting for Review. App Privacy updated the same evening (published at once): User ID and Gameplay Content, linked to the user, for app functionality, no tracking; Crash Data also for app functionality. **Withdrawn the same evening** on the owner's word (Cancel Submission: Developer Rejected), for 1.3.6 |
| 1.3.6 | 18 | 23 Nov 2026, run 18, branch `1.3.0`, commit f9e6efe | 1.3.5 and the Market shut while a run waits (row 202), no bridge flash on the title (row 203). The 1.3.5 record renamed 1.3.6, build 18, What's New in seven localizations (the 1.3.6 block of `app-store-listing.md`), Game Center kept on; **submitted 24 Nov 2026 ~00:10**: Waiting for Review; **Ready for Distribution** (live) by 1 Dec 2026 |
| 1.3.7 | 19 | 30 Nov 2026, run 19, branch `1.3.0`, commit be74b42 (the first attempt failed without building: GitHub found no macOS runner; re-run 1 Dec 2026, attempt 2 uploaded) | the hill drawn faster, no leap after a stutter (row 207, 208), reach for fish only, 10 ad doubles a day, the Leopard and the Emperor say points, the test-ads switch on the Settings title (row 208). Version 1.3.7 created (1.3.6 live), What's New in seven localizations (the 1.3.7 block of `app-store-listing.md`), build 19, released automatically to all users at once, rating kept, Game Center kept on; **submitted 1 Dec 2026 ~10:50**: Waiting for Review |
| 1.3.8 | 20 | 4 Dec 2026, run 20, branch `1.3.0`, commit 5a7883e | five new creatures (husky, wolverine, snow monkey, raven, polar bear) and the Thaw event with the woolly mammoth beside the New Year (row 209). Version 1.3.8 created (1.3.7 live), What's New in seven localizations (the 1.3.8 block of `app-store-listing.md`), build 20, released automatically to all users at once, rating kept, Game Center kept on; **submitted 4 Dec 2026 ~00:59**: Waiting for Review |
| 1.3.9 | 21 | 8 Dec 2026, run 21, branch `1.3.0`, commit 55c738a | four new Known Lines (row 213), the mammoth lighter to draw (row 212), the update notice from the App Store's own lookup (row 210). Version 1.3.9 created (1.3.8 live since 4 Dec), What's New in seven localizations (the 1.3.9 block of `app-store-listing.md`), build 21, released automatically to all users at once, rating kept, Game Center kept on. App Store Connect answered 500 to every request for some 15 minutes after the build was processed (Apple's status page said available); it came back by itself. **Submitted 8 Dec 2026 ~18:50**: Waiting for Review |
| 1.3.10 | 22 | 9 Dec 2026, run 22, branch `1.3.0`, commit d7813bc (the first attempt failed without building: GitHub found no macOS runner; attempt 2 uploaded) | new trees and stones in every stretch (row 214), the Viking and the Astronaut lighter to draw (row 215), more fish from what a snowball smashes (row 216). Version 1.3.10 created (1.3.9 live since 9 Dec), What's New in seven localizations (the 1.3.10 block of `app-store-listing.md`, checked against the store's own copy after saving), build 22, released automatically to all users at once, rating kept, Game Center kept on. The new age-rating questions (location sharing, dating) are not required for updates until 15 Jan 2027 and were left as they were. **Submitted 10 Dec 2026 ~10:14**: Waiting for Review; Ready for Distribution by 10 Dec |
| 1.3.11 | 23 | 11 Dec 2026, run 23, branch `1.3.0`, commit 590f3a4 | the ANIME event and its five animated frames, sixteen styled avatar frames for golden fish, an event's leftovers swapped for fish, scree instead of basalt columns, the menus without filter glitches (rows 214, 217–222). Version 1.3.11 created (1.3.10 Ready for Distribution), What's New in seven localizations (the 1.3.11 block of `app-store-listing.md`) set through the iris API from the page (PATCH `/iris/v1/appStoreVersionLocalizations/<id>`, header `X-Csrf-Itc: itc`) and read back, build 23 attached the same way (`appStoreVersions/<id>/relationships/build`), encryption exempt, released automatically after approval, Game Center kept on. **Submitted 11 Dec 2026 ~01:35**: Waiting for Review; **live 11 Dec 2026 14:31 UTC** (the owner: "dupa teste faci commit + push, build si arunci totul pe app store si android") |
| 1.3.12 | 24 | 11 Dec 2026, run 24, branch `1.3.0`, commit ce76581 | the taps on My profile and the first-play day kept with the account (row 226), the new-version notice asked again on coming back to the game (223), links into an event, icedasher://event/<id> (224). With it the store audit's App Store side, all through the iris API from the page: the new description in seven localizations (no emoji at the heads), keywords without the category word (games/игры/jocuri/juegos/jogos/Spiele) and with the slide word added, es-MX given words of its own (the US store reads it too), subtitles with "penguin" in every language (ro "Pinguin pe gheață, o atingere", es "Pingüino en hielo, un toque", pt "Pinguim no gelo, um só toque", de "Pinguin auf Eis, ein Tipp"; en and ru had it), the ANIME promotional text, What's New (the 1.3.12 block of `app-store-listing.md`), and the 8 new screenshots for the iPhone (1206x2622) and the 13-inch iPad (2064x2752) in each localization (`store/promo/iphone-jpg`, `ipad-jpg`, from `promo.js`: 25 creatures, 14 lines, the events picture, the Sakura frame), the old ones deleted, uploaded in order (appScreenshots reserve, PUT, PATCH uploaded; the set's order set after). Build 24 attached, encryption exempt, released automatically after approval. The submission also carried the five new subtitles (shared app information). **Submitted 11 Dec 2026 ~18:50**: Waiting for Review (the owner: "commit push, build si push pe ios si android") |
| 1.3.13 | 25 | 12 Dec 2026, run 25, branch `main` (the same commit as `1.3.0`), commit 8017c9d | the run's bends in Freeride (SYSTEMS 228), the snowball rising in the air (229), the board fetched afresh on opening and another player's taps on the card (227, 230). Version 1.3.13 created through the iris API (POST `appStoreVersions`, released automatically after approval), What's New in seven localizations (the 1.3.13 block of `app-store-listing.md`) and read back, build 25 attached (encryption exempt), Game Center kept on. One review submission (POST `reviewSubmissions`, two `reviewSubmissionItems`: the version and the In-App Event "New Year 2027 gifts", then PATCH `submitted: true`). **Submitted 12 Dec 2026 21:33Z**: version and event Waiting for Review (the owner: "fa si serverul, version.json si evenimentul, apoi push pentru apple si android, fara sa astepti raspunsuri de la mine"); approved and **Ready for Sale** by 14 Dec 2026 |
| 1.3.14 | 26 | 14 Dec 2026, run 26, branch `main` (the same commit as `1.3.0`), commit a06274f | creature levels (SYSTEMS 241), the iPhone's short stops mended (242: the HUD's text laid out once into pictures), the rolling boulder and RAZOR! (231-232), five skins and frames tried on before buying (234-238), Skip for a find and the gift (240), the economy stats sent to the board (239). Version 1.3.14 created through the iris API (released automatically after approval), What's New in seven localizations (the 1.3.14 block of `app-store-listing.md`) and read back. App Privacy the same day: Gameplay Content now used for Analytics as well as App Functionality (the stats), still linked to the user, no tracking; published. Started while the last test suites were still running (the owner: "fa push peste tot, urca pe live in timp ce testele ruleaza"). GitHub had no macOS arm64 runner for the first two attempts ("The job was not acquired by Runner of type hosted even after multiple attempts", 15 minutes each, while the push's iOS walk held the one Mac); attempt 3 ran 16:22-16:28Z. Build 26 VALID (encryption exempt) by 16:42Z, attached, Game Center kept on. One review submission with the version alone (POST `reviewSubmissions`, one `reviewSubmissionItems`, PATCH `submitted: true`). **Submitted 14 Dec 2026 16:43Z**: Waiting for Review |
| 1.3.15 | 27 | 15 Dec 2026, run 27, branch `main` (the same commit as `1.3.0`), commit 202bbe2 | the transfer code between Android and iPhone (SYSTEMS 243), the camera moving with what he does in every mode (245), the avalanche as one cartoon mass (247), a bend carrying him the whole way (244), the update window kept until put away, in players' words (246). The run waited behind the push's iOS walk for its Mac, then ran 10:26-10:32Z first time. Apple took about 30 minutes to process it (upload 10:32Z, VALID by 11:03Z; the holiday notice warns of high volume); warning 90725 again (iOS 27 SDK from April 2027, TODO item 11). Version 1.3.15 created through the iris API (released automatically after approval), What's New in seven localizations (the 1.3.15 block of `app-store-listing.md`) and read back; build 27 (encryption exempt) attached, Game Center kept on. App Privacy left as it was: the transfer sends the save, Gameplay Content, already declared for App Functionality. One review submission with the version alone. **Submitted 15 Dec 2026 11:03Z**: Waiting for Review (the owner: "hai sa facem commit si push, deploy, build si push pe ios android") |
| 1.3.17 | 29 | 17 Dec 2026, run 29, branch `1.3.0`, commit f83b356 (the first attempt failed without building, as run 28 for 1.3.16 on 16 Dec: GitHub found no macOS arm64 runner, "capacity constraints"; attempt 2 ran 15:07-15:12Z and uploaded) | the iPhone skipped 1.3.16: the version left in Prepare for Submission as 1.3.16 on 16 Dec was renamed 1.3.17 through the iris API, What's New in seven localizations = the 1.3.17 lines then the 1.3.16 lines (818-912 characters), read back. Apple had build 29 VALID within minutes of the upload; encryption exempt; attached. One review submission with the version alone, released automatically after approval. **Submitted 17 Dec 2026 15:19Z**: Waiting for Review (the owner: "trimite acuma") |
| 1.3.18 | 30 | 21 Dec 2026, run 30, branch `1.3.18`, commit c7a39b7 | the Pika for new players, the pillow buttons, the geyser's rifts, chests under snow, the trophies on Game Center. Version 1.3.18 created through the iris API, What's New in seven localizations (the 1.3.18 block of `app-store-listing.md`, es for Spain and Mexico), read back; build 30 VALID, encryption exempt, attached; Game Center on; released automatically after approval. **Submitted 21 Dec 2026 15:44Z**: Waiting for Review (the owner: "fa push pe live ios + android"). **Game Center achievements, 21 Dec 2026:** the 39 created through the iris API (`gameCenterAchievements`, vendor ids `ach_<trophy>`, points and order as on Play, shown before earned), each in seven localizations (en-US, ru, ro, es-ES, es-MX, pt-BR, de-DE) with the medal on a block of ice (1024×1024 JPEG, ~/Desktop/trofee-gheata-A/apple-1024). Sent to review on their own the same day in a second submission (f45b491d, the 39 achievement versions as items): Apple refused it, `FIRST_OF_TYPE_MUST_ATTACH_VERSION_FOR_REVIEW`, "You do not have any live AchievementVersion. Please add a corresponding Game Center enabled App Version for review" (as the `cards` leaderboard went with 1.3.1). The submission stays a draft (Ready for Review, 39 items) until an app version joins it: 1.3.18 taken out of review and sent again with them, or 1.3.19; the owner chooses. **1.3.18 approved and live (READY_FOR_SALE) by 22 Dec 2026**; the draft sent again on the owner's word ("poti sa le dai acuma in review") and refused the same way: a live app version is not enough, the first achievements must go to review together with one. version.json on main moved to iOS 1.3.18 with these notes for players the same day (8390288; the owner: "da, fa update"): until then the iPhone's update window had found 1.3.18 in the App Store but showed no words |
| 1.3.19 | 31 | 22 Dec 2026, run 31, branch `1.3.18`, commit 8b8784f (attempts 1 and 2 got no macOS arm64 runner, "capacity constraints"; attempt 3 ran 14:07-14:12Z and uploaded; Apple processed it in ~33 min) | the fox's Kitsune skin, the fox's and the pika's comics, the tasks chip readable, the trophies on Game Center. Version 1.3.19 created through the iris API, What's New in seven localizations (a Game Center line first, then the 1.3.19 Play notes; es for Spain and Mexico); build 31 VALID, encryption exempt, attached; added to the draft submission f45b491d with the 39 Game Center achievements and **submitted 22 Dec 14:45Z, Waiting for Review** (40 items, automatic release). |

## 1.2.11 (prepared 16 Nov 2026)

The game as on Android 1.2.11 (commit 554f6d3: MARKETING_VERSION 1.2.11 and
an InfoPlist.strings in six languages so the store lists them). Version
1.2.11 created in App Store Connect 16 Nov, Prepare for Submission, with
What's New, the promotional text (a new version starts with it empty) and
the description's crystal rings turned to arcs of leaping fish, in all
seven localizations (`app-store-listing.md`), each saved and the page
reloaded between languages. The owner added this machine's SSH key to the
GitHub account on 16 Nov (the remote is now git@github.com:vitalyganea/
ice-dash.git, so pushes go from here); pushed, then `ios-release.yml` run 7
(3 min 24 s), **build 7**, processed by Apple as Ready to Submit, chosen on
the version page and saved. The App Review notes now open with a line on
the update and say the recording was attached to 1.2.9 (a new version does
not carry the attachment over). Release: automatically, to all users at
once. **Sent for review by the owner, 16 Nov 2026**: 1.2.11 Waiting for Review
(1.2.9 stays live meanwhile).
The same morning the owner saw iOS's magnifier on a held tap (SYSTEMS row
165); fixed in commit 3c12e32, `ios-release.yml` run 8, **build 8**. 1.2.11
removed from review (Developer Rejected, at the owner's word), build 7
taken off the version, build 8 chosen and saved; texts and notes unchanged.
Left: "Add for Review", then Submit, again. No second expedite request so soon
after the one of 15 Nov; ask only if 1.2.11 still waits after 3-4 days.
**Approved** (build 8), reported by the owner 17 Nov 2026.

## Rename to "Ice Dasher" (17 Nov 2026)

The owner wanted one short name in both stores ("Ice Dash" alone is held on
the App Store by someone else's unpublished record; no live app carries it).
Candidates were checked against Google Play, the App Store search (us, gb, de,
ru) and the web; "Ice Dasher" had no game anywhere. The owner chose it.
Version **1.2.12** created (Prepare for Submission) so the name could be
edited; App Information → English (U.S.) → Name "Ice Dasher" **saved without
complaint** (the name is free and now held by this app's pending version).
Still to do before 1.2.12 goes out: the name in the other five languages, the
in-game logo, the name under the icon (iOS `CFBundleDisplayName` and the
`*.lproj/InfoPlist.strings`, Android `app_name`), Google Play's listing in six
languages, screenshots and trailer that show the logo. The live store page
keeps "Ice Dash: Penguin Slide" until 1.2.12 is approved.

## 1.2.12 (prepared 17 Nov 2026)

The new name (above) and the features of SYSTEMS rows 167-171 (commit
969d0e5). `ios-release.yml` run 10, **build 10**, chosen on the version and
saved. What's New in all seven localizations (the 1.2.12 block of
`app-store-listing.md`), "Ice Dash" made "Ice Dasher" in every description
and in the review notes. **Sent for review 17 Nov 2026** with the owner's word: Add for Review
(the submission carried the seven name changes), Submit; 1.2.12 Waiting for
Review, 1.2.11 live meanwhile.

## 1.3.0 (18 Nov 2026)

A skin for every creature, My profile with portraits, a player's profile
from the board, the Today and This week boards with that day's and week's
scores, Freeride first on the title, trophies to earn first, no fish in deep
snow, smoother on slow phones (SYSTEMS rows 172-180). 1.2.12 was live (Ready
for Distribution) by then. Branch `1.3.0` (not merged to main yet), commit
af152ad; `ios-release.yml` run 11 dispatched on that branch, **build 11**,
Ready to Submit in TestFlight. Version 1.3.0 created, What's New in all seven
localizations (the 1.3.0 block of `app-store-listing.md`), build 11 chosen,
release automatic to all users at once. The first Add for Review hung on
"Processing" and the version page then answered "We can't process your
request" (with an unrelated "News Request" notice) until reopened from the
app list, where 1.3.0 already read Ready for Review: the draft submission had
been made. **Submitted for review 18 Nov 2026 ~22:20** on the owner's word
("fa build si posteaza"): 1 Item Submitted, Waiting for Review.

## Promotional text and In-App Events, 11 Dec 2026

From the store audit (the owner: "fa-le pe fiecare la rand").

- **Promotional text** (170 characters, changed without review): on the live 1.3.10 the New
  Year gifts and the mammoth to free, 25 creatures, offline; on 1.3.11 (in review) the ANIME
  Festival, so it shows once 1.3.11 is live. All seven localizations, set through the iris
  API (PATCH `appStoreVersionLocalizations/<id>` `promotionalText`) and read back.
- **In-App Events** need an event deep link before they can go to review. The app had none:
  `icedasher://event/<id>` was added (SYSTEMS 224) and ships in 1.3.12. So the events wait
  for 1.3.12 to be live. Ready as a draft: **"New Year 2027 gifts"** (event 6845967357):
  Special Event, high priority, all 175 territories, 12 Dec 2026 00:00 – 7 Jan 2027 23:59
  (GMT+2), deep link icedasher://event/ny2027, name / short / long text in seven
  localizations, card (1920x1080) and details-page (1080x1920) pictures from
  `store/events/` in each. 1.3.12 went live 12 Dec 2026; the event's publish and start moved
  to 13 Dec 2026 22:00Z (14 Dec 00:00 GMT+2), its end 7 Jan 2027 21:59Z, and it went to review
  with 1.3.13 on 12 Dec 2026 (Waiting for Review).
  Still to make the same way: the Thaw (thaw2027, Challenge, at most 31 days per event:
  e.g. 8 Jan – 7 Feb, 8 – 28 Feb) and the ANIME Festival (anime2027, Challenge, to 31 Mar).
  The pictures put the rider in the upper half: Apple lays the event's words over the lower
  third. Created through the iris API from the page (appEvents, appEventLocalizations,
  appEventScreenshots: reserve, PUT, PATCH uploaded) with the files read from a file input.
