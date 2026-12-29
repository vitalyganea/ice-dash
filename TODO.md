# To do

## Order for the global launch (owner, 22 Nov 2026)

Most critical first. Every new item gets its place here when it is added (rule in CLAUDE.md);
work always starts at the top. Rewritten 27 Dec 2026: everything that went out up to 1.3.20
(live on both stores 26 Dec 2026) left the list with its section; 1.3.21 (the loader, every chest
prize on one page, the status bar after Play Games, Santa's coat; SYSTEMS 277) was sent for review
on both stores 27 Dec 2026. `main` is the release branch since 27 Dec 2026 (CLAUDE.md).

1. The owner's look at the branch `imbunatatiri` (27 Dec 2026, made while the owner was away, after the
   review that gave the game 6.5/10: the first seconds, the sound, a busy title). Nothing of it is on `main`:
   - the hill first: a new player is in the tutorial a moment after the loader; Snowcap's comic comes right
     after it (before: three pages, nine panels, nine taps before touching the ice);
   - while Freeride is shut, its big button says "Play First Light" and rides it (it did nothing before);
     More modes' red badge for a new event waits until First Light is done;
   - the music with a room: reverb, an echo on the lead, warm wide pads, a bell an octave over the lead,
     the mountain's wind under it, at the old loudness. Old and new side by side in ~/Desktop/sunet-nou/.
   Checked: test/newplayer.js (ro, 126 checks), test/music.js, test/devices.js; on the OPPO, the new start
   ~6 s from a cold launch to the tutorial and no frames lost to the music. The music's cost on the sound
   thread was 7x the old tune; cut to ~5x by shared filter lanes, and the hall turns off by itself on a
   phone that gave up its decoration (~/Desktop/sunet-nou/new-base-telefon-slab.wav). Left: hear it and
   play it, then merge into `main` for the next release.
2. Clean the warnings (the owner, 24 Dec 2026: "putem pe viitor sa reparam Avertismentele ca pe viitor sa fie totul curat?").
   **Done 27 Dec 2026 on `main`, for the next release:** the SystemBars crash (tools/patch-capacitor.js, run by
   npm install and android:sync; the debug APK builds with it), the iOS workflows on the `xcode-27` runner (the
   iOS 27 SDK; the walk passed on GitHub 27 Dec 2026, so warning 90725 goes with the next iOS build) and on Node 24
   actions (checkout@v7, setup-node@v7, upload-artifact@v7). Left:
   - Play's "native code without debug symbols" warning: **not fixable from here** (27 Dec 2026). The
     only native code is androidx datastore's libdatastore_shared_counter.so, which Google ships already
     stripped (llvm-readelf: a .dynsym, no .symtab). With the NDK (27.0.12077973, installed 27 Dec 2026) and
     `ndk { debugSymbolLevel 'SYMBOL_TABLE' }` the bundle still gets no symbols: there are none to take.
     Harmless (it would only name frames inside that 7 KB library in a crash; Crashlytics has none there).
     It goes away if a datastore release ships symbols; nothing to do until then.
3. A better performance test, on many devices (below). Step 1 is `test.html` (js/bench.js, since 24 Nov 2026);
   step 2, `test/devices.js`, is on `imbunatatiri` (27 Dec 2026). Left: steps 3-5.
4. The transfer code (below): built and live since 1.3.15. Left: Play Data safety / App Privacy
   checked against it, then a real Android to iPhone move.
5. After the AdMob suspension: turn the test-ads switch on in the owner's phones (seven taps on
   the Settings title) before the suspension lifts (the AdSense email of 25 Nov 2026 says 29 days,
   one-time, non-appealable, pub-6104904420104536). Never watch or tap a real ad on a test phone.
6. Store listings and SEO/ASO in every language (below). In the files since 27 Dec 2026: Freeride by its
   name in every language (no more Liber, Libre, Livre, Freie Fahrt) and today's counts (27 creatures, 25 skins,
   78 frames, 16 lines) in store/listing.md and store/app-store-listing.md. Left: put them on the stores'
   pages (the owner's word), and pause the old Play closed-testing track "1.0" (the AD_ID error).
7. A new trailer and new store screenshots (the owner, 24 Dec 2026: "sa facem un trailer nou, alte screen-uri mai
   interesante sa captureze atentia oamenilor care le vad prin magazine"). For Google Play (screenshots, feature
   graphic, the YouTube trailer) and the App Store (screenshots for each iPhone/iPad size, an app preview video):
   - show what the game has now that the old pictures do not: the low-poly 3D hill and its perspective, the seasons and
     the board, the creatures and their skins, the ribbons and frames, the medallions, the rolling boulder and the
     snowball, the events (New Year, ANIME, the Thaw);
   - the first two screenshots carry the hook (most people see only those): action, a short caption in big letters,
     in the store's language (six languages);
   - the trailer short (15-30 s), the best moments first, recorded from real play at 60 fps (the headless recorder
     or a phone), with the game's own sounds; no copyrighted music or characters;
   - show the owner the drafts first (~/Desktop/<folder>), then upload with their OK.
   **27 Dec 2026:** `store/promo.js` runs on Windows now (tools/png.js in place of python3 + PIL); the eight
   pictures remade from 1.3.21 with the counts brought up to date, for Play and the iPhone in six languages,
   drafts in ~/Desktop/capturi-noi/. Left: new frames for the seasons, the chests and the medallions; the owner's
   look. The trailer remade too (ffmpeg installed 27 Dec 2026 with the owner's OK): 31 s, wide and tall,
   drafts in ~/Desktop/trailer-nou/, with the music of `imbunatatiri`; then upload with the owner's OK.
8. The rest of the brand book (the written book, store art style; below).
9. The nine creatures the bot barely feels (shipped in 1.3.16, SYSTEMS row 248): seen on the OPPO
   27 Dec 2026, ridden in Freeride: the owl's fish rings and her line to them, the orca's bubble round
   him, the reindeer's antlers and hoofprints, nothing broken (~/Desktop/verificare-oppo/). Left: the
   owner's eye on the reindeer's glance, too small to judge from above; then remove this item.
10. The CSS cleanup, after the audit of 23 Dec 2026 (the owner: "auditul pentru css il adaugam mai tarziu").
   No syntax errors, no broken selectors, no page errors. **27 Dec 2026, on `main`:** the menus' blur on
   iOS 15-17 (-webkit-backdrop-filter), the declarations beaten inside their own rule, the "Bubble Reef"
   header. To do, in this order:
   - **Dead code (nothing on screen changes):** 76 declarations that can never apply, mostly the old
     looks of Back, Pause, the switches, lists, language, Skip, the sheets' X, the tasks chip, the profile
     tab and orb, all redone by the ice-button block at the end (style.css ~2716); the old Market grid
     (~667-726); the logo and panel padding for short screens (~617, 629, 1611, 1622) and the modes' gap
     (~1809), all beaten by rules further down; `.tag-new` and `.todo-dot` set a property twice. Also 40
     rules for 24 classes nothing uses any more (the old template: level grid, stars, floating emoji,
     `.peng`, `.hud-side`...), the header still says "Bubble Reef", four unused colours (`--paper`,
     `--blue`, `--purple`, `--pink`), two unused keyframes in frames.css (pfxPulse, cfxFlicker; frames.css
     is written by a script). Check with screenshots before and after, pixel for pixel.
   - **Small visible conflicts (the owner to choose):** the comic button in the creature sheet is 18 px
     down, its own rule says 8 (`.comic-row` loses to `.sheet-card .btn-row`); the update sheet's
     buttons 18 not 16; the medals note 12 not 14; the earned trophy's green icon never shows (gold wins).
   - **Filters still in 23 places** despite the 10 Dec rule: riskiest the logo's drop-shadow
     (`.game-title`) and the icicles under the panels (`.drips`).
   The checks are in `tools/css-audit/` (parse.js, static.js, drive.js with page-analyzer.js in
   headless Chrome over the game served on a local port, report.js, definitive.js).
11. The rest of the hill in low-poly 3D, one by one (the owner, 23 Dec 2026: "fale toate rand pe rand"; the 3D
   itself, the crevasse and the gates' holes went out in 1.3.20, SYSTEMS 269). Left, in this order: the snow
   bridge, the rolling boulder, the ice-cube find, the gifts and lanterns, the run's banks (the dearest for
   speed). Fish stay as they are. **The snow bridge, 27 Dec 2026:** a draft on branch `pod-3d` (off by default,
   LOWPOLY.set('bridge', 1)): its back and its overhang in faces, all four kinds; old and new side by side in
   ~/Desktop/pod-3d/. **On the OPPO 28 Dec 2026** (branch test-27dec, where it is on): held on the screen,
   all four kinds as fast as the old look (57.8-59.0 fps either way); its picture takes 10-14 ms to make
   once before it comes in (30-70 ms the first time, against ~10). Freeride played like a person with the
   new music, ABBA 4 x 3 min: 49.0 fps old, 49.1 faces; with a bridge on the screen 49.0 against 49.2; no
   errors. More stops over 100 ms in the faces rides (23 against 7), but the game's own work in those
   frames was 7-32 ms, almost none made a picture, and three came in the first 240 m where no bridge can
   be: the phone's, not the bridge's. The stone arch loses its snow patches and pebbles under the faces.
   Phone pictures in ~/Desktop/pod-3d-oppo/. Waiting: the owner's look. Each: pictures to the owner first, then `test/lowpoly.js`, then the OPPO.
   Before measuring on the OPPO, look at its battery saver (`settings get global low_power`): on, it sits at
   the edge of 60 fps and the same thing measures a few fps apart from one minute to the next; compare by
   switching between variants often in one run.
   The creatures' and avatars' coats (fur, feathers, skin, scales) wait on branch `texturi` for the owner.
   **Plan C, kept in case freezes turn up** (the owner, 23 Dec 2026: "pastram C daca pe viitor gasim
   bug-uri de freez-uri"): the perspective is now the browser leaning the whole canvas (a CSS
   matrix3d on #game) plus a straight layer for the readouts, two layers the phone puts together
   every frame. If a phone stutters, stops or shows the hill torn or doubled with it, and not with
   `LOWPOLY.set('persp', 0)`, do the perspective in the drawing instead: each thing's place, size
   and the hill's banks, ice and lines projected by the same mapping (x' = cx + (x - cx) s(y),
   y' = Y(y), as `persp` in js/lowpoly.js), one canvas, no CSS lean, no second layer.
12. Ten more ribbons drawn 24 Dec 2026 (scratchpad ribbons3/gen2.js, ~/Desktop/panglici-10): Viking, Ice Angler,
   Polar Lighthouse, Nordic Sweater, Snowman, Hot Cocoa, Crystal Cave, Clockwork, Penguin Parade, Ice Phoenix
   (5 move). Waiting: the owner's look, and where they go (chests, the Market for golden fish, or some of each).
   Also the owner's call: a chest now gives ~2.7x its price counting looks at Market price; do prices move?
13. More medallions after the Magnet and the Golden Hook (each its own idea; the owner chooses).
14. Avatars, second pass (below).

## The iPhone build on Xcode 27 (Apple's SDK deadline)

Every upload since 1.3.13 came back with warning 90725: built with the iOS 26.5 SDK; from April
2027 iPhone and iPad apps must be built with the iOS 27 SDK or later (Xcode 27). GitHub's
`xcode-27` runner is generally available since 23 Nov 2026; both workflows moved to it on 27 Dec
2026 and the walk (`test/ios-check.js`) passed there (run 52077830131).

- **Release:** the next iOS build (Actions → iOS release, branch `main`). Remove this section
  once that upload comes back without warning 90725.

## SEO and store listings (ASO) in every language

Asked for by the owner, 22 Nov 2026. How the game is found: in the Play
Store and the App Store (ASO), on the web (the GitHub Pages site,
`index.html`/`privacy.html`) and on CrazyGames/Yandex. Texts now live in
`store/listing.md`, `store/app-store-listing.md`, `yandex/`, `crazygames/`.

1. **Keywords per language** (en, ru, ro, es, pt-BR, de, and maybe more
   markets later: fr, it, tr, ja, ko, id).
   - What players actually search: "penguin game", "snow slide", "ski
     game", "endless runner", "offline game", in each language. Use the Play
     Console's search terms report and App Store Connect's "Search" source.
   - Competitors' titles and short descriptions in the same niche.
2. **Play Store:**
   - Title (30 characters): the name plus one keyword, e.g. "Ice Dasher:
     Penguin Slide".
   - Short description (80) carrying the main keyword.
   - Full description with the keywords used naturally (Google reads it, no
     stuffing).
   - Localised in each language, not only translated.
3. **App Store:**
   - Name (30), subtitle (30), keyword field (100 characters, comma-separated,
     no spaces, no words already in the name), one per localisation.
   - Use the extra localisations Apple counts for a country (e.g. English UK
     and Mexican Spanish for the US store) for more keywords.
   - Promotional text (170) changed with each event (dragon, New Year)
     without a review.
4. **Store art:**
   - Screenshots that sell in the first two (the title captioned with the
     main benefit, in each language).
   - The feature graphic and an app preview video (`store/trailer`).
   - The icon tested against alternatives (Play's store listing
     experiments).
5. **Ratings:** the in-app review prompt is already at good moments. Answer
   reviews in the player's language. Watch the rating per country.
6. **Web SEO** (the GitHub Pages page):
   - A real landing page: `<title>`, meta description, Open Graph and
     Twitter cards (picture), `hreflang` for the languages, the store
     badges with links, JSON-LD `VideoGame`/`MobileApplication` schema,
     `sitemap.xml` and `robots.txt`.
   - Fast load, and Search Console set up (the owner verifies the site).
7. **CrazyGames and Yandex:** titles, descriptions, tags and covers checked
   against the same keywords.
8. **Measure:** store listing visitors → installs (conversion) per country
   before and after, in the Play Console and App Store Connect analytics.
   Use Play's store listing experiments (A/B) for the title, icon and
   screenshots.

## Move progress between Android and iPhone (transfer code)

**Status (15 Dec 2026):** built (SYSTEMS row 243), ships in 1.3.15 (sent to both
stores 15 Dec). The server is deployed (the `transfers` table is there and
`/v1/transfer` answers, checked 15 Dec). Left: Play Data safety and Apple's App
Privacy checked against it, and a real move between the owner's phones once it is live.

Today the save goes to Play Games saved games on Android and to Game
Center/iCloud on the iPhone (`js/native.js`). A new phone of the same kind
gets everything back. A player moving from Android to an iPhone, or back,
keeps nothing. There are no real-money purchases (fish, skins and trophies
are all earned), so the whole save can move.

Chosen (owner, 11 Nov 2026): **a transfer code**. No account, no login, no
personal data.

- **Old phone:** Settings → "Move progress". The save goes up to the server
  and a short code comes back (e.g. `K7M-4QX`), good for 24 hours.
- **New phone:** Settings → "Have a code?". Type it in and see what the save
  holds (best, fish, skins). Confirm that it replaces this phone's progress,
  then load it and write it to the platform cloud as well. Each code works
  once.
- **Server:** Cloudflare Workers, free plan, on a `*.workers.dev` address.
  - The owner makes the free Cloudflare account.
  - Store saves in D1: 100,000 writes a day. KV allows only 1,000 a day.
  - Endpoints: `POST /transfer` (save in, code out) and
    `POST /transfer/<code>` (save out, then deleted).
  - Expiry: 24 h.
  - Rate-limit by IP.
  - Size cap on the save.
  - Codes avoid look-alike characters (0/O, 1/I/L).
- **In the game:**
  - Two buttons in Settings, on the native apps only (Yandex and CrazyGames
    have their own clouds).
  - Every word in all 6 languages (`js/i18n.js`).
  - Clear errors: code wrong or expired, no internet.
  - Merge rule: the incoming save replaces the old one after the
    confirmation, never silently.
- **Store paperwork:**
  - One sentence in `privacy.html` (game progress kept on our server for up
    to 24 h, only to move it).
  - The Play Data safety form and Apple's App Privacy: gameplay content, not
    linked to the player.
- **The no-external-requests rule:** CLAUDE.md forbids external requests.
  The transfer is the first one the page itself makes, so it goes in
  `js/native.js` only (the phone apps; Playables, Yandex and CrazyGames
  never load it), and CLAUDE.md gets that exception written down.
- **Release:** the version after the global-launch one (1.3.6 or later),
  in both stores, with the achievements below. The server it needs is
  already up for the shared leaderboard (1.3.5, SYSTEMS row 189): the
  transfer is two more routes on the same Worker and D1.
- **Later:** the Godot version can use the same server and save format.

## A better performance test, on many devices

Asked for by the owner, 22 Nov 2026. Today `test/perf.js` runs only in
headless Chrome on this PC, with the CPU slowed 4×, and compares scenes
against plain Freeride (relative, ≥ 85%). It says nothing about real phone
GPUs, heat, memory or 120 Hz screens.

1. **A benchmark mode in the game itself** (the base for everything below).
   - A URL flag or intent, e.g. `?bench=1`, plays a fixed scripted run: same
     seed, same taps, every stretch, the heavy scenes (Sakura with koi, the
     dragon flying, many ice cubes, low/high graphics), about 2–3 minutes.
   - Records each frame's time and reports p50/p95/p99, the share of frames
     over 20 ms and over 33 ms, the longest freeze, the screen's Hz, the
     quality tier and any tier changes, the JS heap and the start-up time.
   - Writes a JSON result (console + a file on the phone + logcat), plus the
     device model, OS and web view version.
2. **Several simulated devices on the PC** (fast, every change). **Done 27 Dec 2026 on `imbunatatiri`:**
   `test/devices.js`, the three profiles below, Freeride with the music off and on, the Sakura scene with the
   dragon, the tier reached, the sound thread's headroom, a baseline it fails 10% under. Not yet: the 120 Hz
   clock and a run with the real GPU.
   - CDP profiles: low-end (CPU 6×, DPR 2, 360×800), mid (CPU 4×, DPR 2.6,
     412×915), high (CPU 1×, DPR 3, 430×932), plus a 120 Hz clock as in
     `test/hz.js`.
   - Absolute budgets per profile (e.g. p95 ≤ 16.7 ms on high), not only
     relative ones. Keep a saved baseline and fail when a change makes it
     more than ~10% worse.
   - Headless Chrome uses software drawing, so also run once with the real
     GPU (`--headless=new --use-angle=...` or a visible window).
3. **Real Android phones over USB:** the debug build (`assembleDebug`, web
   view inspectable) driven with `adb` and Chrome's remote debugging (CDP),
   the same script as on the PC. Also a 10-minute soak to see heat
   throttling and battery (`adb shell dumpsys batterystats`, `gfxinfo`).
4. **Many real devices in the cloud:**
   - **Firebase Test Lab, "Game Loop" tests**, on Android and iOS. The app is
     started with the test-loop intent, runs the benchmark by itself and
     writes the result file. The free plan has a few physical-device runs a
     day, enough for a weekly sweep over cheap, mid and flagship phones
     (Samsung A-series, Pixel, an older iPhone and a 120 Hz iPhone).
   - Alternatives (paid, per minute): BrowserStack App Automate or AWS
     Device Farm.
   - A script that collects the JSON from every device into one table.
5. **From real players (optional, later):** the game measures its own
   frame times in normal play and sends a small anonymous summary (model,
   p95, tier) to the same Cloudflare server. That shows what phones are
   really slow. It needs the privacy note like the leaderboard.

## A brand book, and the colours and fonts tidied up

Asked for by the owner, 22 Nov 2026. Choose the game's colours and fonts
once, write them down, and use only them everywhere, so text, buttons and
panels look like one game and read well.

Today:
- `:root` in `css/style.css` has a small palette (`--ink #0f3a55`,
  `--ink-soft`, `--paper`, green, blue, purple, pink, gold and their dark
  twins).
- Beside it, ~246 hard-coded hex colours are scattered through the CSS (e.g.
  `#062a78` on the close cross), plus colours written inside `js/ui.js` and
  the canvas code.
- Fonts: Nunito and Baloo 2, embedded in `css/font.css`
  (`--display: 'Nunito','Baloo 2',…`).

1. **Audit:** list every colour and font size actually used (CSS, inline
   styles, canvas text such as the HUD pills, the comic captions, the profile
   card). Group near-duplicates (several almost-same blues and inks).
2. **Choose the palette:**
   - Brand colours: ice blue, deep ink, gold for golden fish, fish orange, and
     the green "buy/go" colour.
   - Neutrals: paper and panel whites, soft ink for secondary text.
   - States: success, warning, danger, disabled.
   - One text colour for each background, measured for contrast (WCAG AA:
     4.5:1 for normal text, 3:1 for big text and icons). In particular: white
     on the green/gold/pink buttons, soft ink on paper, text over the hill.
3. **Choose the type:**
   - Display font for titles and buttons, body font for text.
   - A small scale of sizes (e.g. 12/14/16/19/23/30) and weights (700, 900).
   - Line heights.
   - It has to work for Cyrillic (ru) and the diacritics of ro, de, pt and es.
     Check that the embedded fonts carry them, and replace or add a font if
     not.
4. **Write the brand book** as a page (an Artifact) and a short
   `BRAND.md` in the repo. It covers:
   - The palette with hex codes and where each colour is used.
   - Type samples in all 6 languages.
   - Buttons (primary, secondary, ghost, buy with a price, disabled), panels,
     tabs, pills, sheets, the HUD.
   - The logo/title and the app icon, with their clear space.
   - Do's and don'ts.
   - The store art style (screenshots, covers) so new media matches.
5. **Apply it:**
   - Turn every hard-coded colour into a `--token`, with fonts and sizes as
     tokens too. Canvas code reads the same values (one JS palette mirroring
     the tokens).
   - Fix the contrast problems found in step 2.
   - Add a test: no raw hex outside the token block in `style.css`, and a
     contrast check of each button's text on its background.
   - Before/after screenshots of every screen for the owner to approve before
     shipping.
- Goes well together with "Text that fits everywhere" above (the same pass
  over every screen and language).

## Make the avatars more real (second pass)

Asked for by the owner, 21 Nov 2026, after the first pass of 1.3.4 (eyes,
fur and feathers, a head shape of its own for each kind, real flippers and
paws, the narwhal turned three-quarters). Everything is in `js/portraits.js`.
Check each one afterwards as the narwhal was checked: big (600 px), one part
at a time (eyes, head, muzzle or bill, ears, limbs, body, the kind's own
marks), against the real animal. The musk ox stays as it was in 1.3.3 (the
owner did not like the new horns).

First, the shared painting (it changes every avatar at once, ~1–1.5 h):

1. **Light and shadow.** One light from the side for all of them: shadow
   under the brows, the muzzle and the chin; a warm shadow where the head
   meets the body; cool light bounced up from the snow under the face.
2. **Fur in layers.** Short on the face, longer on the cheeks and neck,
   long on the shoulders; strands laid the way they grow (from the nose
   back to the ears, then down the neck); the outline of a furred head made
   of strands breaking its edge, not a smooth line.
3. **Livelier eyes.** The sky or a window reflected in them, a wet corner,
   and the dark rim of the lid on the mammals.

Then each kind (~2–3 h):

4. **Noses:** the grain of wet nose leather (cats, hare), nostrils with depth.
5. **Whiskers from their roots:** seal, leopard, otter and hare — rows of
   whisker pads, each whisker thinning to its tip.
6. **Inside the ears:** hare, leopard, reindeer, lemming — thin skin, fine
   veins on the hare's, hairs coming out of the ear.
7. **Penguins' feathers by zone:** small on the face, larger on the chest;
   on the emperor and the king, the orange fading to yellow down the neck.

Optional (~45 min):

8. **A soft background with depth** (out-of-focus snow or sky), so the
   avatar looks photographed, not cut out.
9. **Colour in the fur:** lighter at the tips, darker at the roots, subtle
   patches, not one gradient a zone.
