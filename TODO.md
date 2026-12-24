# To do

## Order for the global launch (owner, 22 Nov 2026)

Most critical first. Items 1–7 and 9 went out in 1.3.5 (Android, live 23 Nov 2026)
and 1.3.6 (both stores, in review 24 Nov 2026, with the Market shut while a run
waits and the title's bridge flash fixed, SYSTEMS rows 202–203); remove them
once 1.3.6 is live on both, and move version.json then.
(The owner pulled the shared leaderboard forward to 7 on 23 Nov 2026.)
Every new item gets its place here when it is added (rule in CLAUDE.md);
work always starts at the top.

1. The close button under a player's card (minutes). **Done 22 Nov 2026, ships in 1.3.5.**
2. No vibration on a golden fish (minutes, ships with 1). **Done 22 Nov 2026, ships in 1.3.5.**
3. The ×2/×3 that seems to come from nowhere (below). **Done 22 Nov 2026, ships in 1.3.5.**
4. Crash and error reporting (below). **Done 23 Nov 2026 (Crashlytics on both apps,
   script errors, privacy page); Data safety and App Privacy updated 23 Nov.
   Live on Android in 1.3.5, on iOS with 1.3.6 (in review).**
5. Visual quality: text that fits, translations, the palette and contrast
   (the brand book's core) and the avatars evened out, with a visual-QA
   skill to keep it so. **Mostly done 22 Nov 2026 (text fit, contrast, avatars,
   skill, and on 23 Nov the translation fixes of `i18n-review.md`), ships in
   1.3.5.**
6. Review every mode: the bugs part first. **Done 23 Nov 2026: no bugs found;
   the owner decided the 4 points (Avalanche in sight from the start, row 194;
   modes and events stay as they are; the dragon egg's button in dragon fire;
   one fish number on the results, row 193), ships in 1.3.5.**
7. One leaderboard for Android and iPhone (below). **Built 23 Nov 2026, server
   live at board.icedasher.workers.dev, ships in 1.3.5; Android checked on the
   OPPO (internal test 27) and the owner's iPhone (TestFlight build 16); the
   Play Games "Game server" credential published 23 Nov; banning and resetting
   a cheat with `server/admin.mjs` (SYSTEMS row 201). Live on Android in 1.3.5,
   on iOS with 1.3.6 (in review).**
8. A better performance test, on many devices.
9. Economy: upgrades cost more, fewer golden fish (below). **Done 23 Nov 2026
   (SYSTEMS row 197), ships in 1.3.5.**
10. After the AdMob suspension and the economy audit: test ads on the owner's
   phones (seven taps on the Settings title), reach for fish only (Mitten,
   Aurora), ten ad doubles a day, Leopard's and Emperor's texts, no catch-up
   after a stall. **Done 30 Nov 2026 (SYSTEMS row 208); 1.3.7 sent for review:
   Android 30 on 30 Nov, iOS build 19 on 1 Dec (1.3.6 live on both). Turn the test-ads switch on in the
   owner's phones once 1.3.7 is installed, before the suspension lifts
   (24 Dec 2026: the AdSense email of 25 Nov says 29 days, one-time,
   non-appealable, pub-6104904420104536).**
11. The iPhone build on Xcode 27 (the iOS 27 SDK) before April 2027 (below): Apple's
   warning on every upload since 1.3.13 (code 90725), after which an older build is
   refused. **Release:** the first version after GitHub's macOS runners carry Xcode 27.
12. The nine creatures the bot barely feels (Reindeer, Narwhal, Emperor, Orca, Snow monkey,
   Raven, Polar bear, Mammoth, Owl): each perk strengthened until it is felt (the owner chose
   it, 15 Dec 2026). Built 15 Dec on 1.3.0 (SYSTEMS row 248); left: a look on a phone at the
   owl's fish rings, the orca's two bubbles and the reindeer's glance. **Release:** 1.3.16.
13. Avalanche, a chase from the start: for about the first 20 s the run is clearer and the snow
   comes close behind, so a first-timer feels the chase before an obstacle ends it (the owner
   chose it, 15 Dec 2026). Built 15 Dec on 1.3.0 (SYSTEMS row 249). **Release:** 1.3.16.
14. Store listings and SEO/ASO in every language (below). The old mode names in
   the texts go too (Liber, Libre, Livre, Freie Fahrt: now Freeride). Also pause the old
   Play closed-testing track "1.0" (the AD_ID error).
15. The rest of the brand book (the written book, store art style).
16. Play Games / Game Center achievements: all 39 trophies one to one, unlocked at the same
   moment (the owner chose it, 15 Dec 2026). The owner sees the final list first (17 Dec 2026:
   "as vrea sa le vad mai intii, dar asta maine"); not in 1.3.16 nor 1.3.17. **Release:** the next version after 1.3.17.
   **The list, approved by the owner 21 Dec 2026** ("da, go"): the 39 below, points split by each
   trophy's fish reward over 700 (695 after rounding to 5s), so about 300 of the 1000 each store
   allows stay for trophies added later (the owner asked whether new ones can come: yes, Game
   Center takes 100 in all; past the 39th the card's medalsCode needs a version 2). A published
   achievement cannot be deleted, only hidden. "progres n" = incremental with n steps.

   | # | id | Romanian name | kind | points |
   |---|---|---|---|---|
   | 1 | `first` | De sus | o dată | 5 |
   | 2 | `dist500` | Încălzit | progres 500 | 5 |
   | 3 | `dist2000` | Drum lung | progres 3000 | 10 |
   | 4 | `dist5000` | Tot muntele | progres 8000 | 25 |
   | 5 | `runfish30` | Captură bună | progres 30 | 5 |
   | 6 | `fish500` | Sătul | progres 1000 | 5 |
   | 7 | `fish3000` | Ai golit marea | progres 10000 | 25 |
   | 8 | `gold1` | Ceva strălucitor | o dată | 5 |
   | 9 | `gold25` | Goana după aur | progres 60 | 20 |
   | 10 | `gates100` | Cititor de gheață | progres 250 | 10 |
   | 11 | `jump1` | În aer | o dată | 5 |
   | 12 | `jump50` | Nu mai atinge pământul | progres 150 | 15 |
   | 13 | `saves10` | Bine învelit | progres 25 | 10 |
   | 14 | `wear3` | O garderobă | progres 3 | 5 |
   | 15 | `wearAll` | Toată menajeria | o dată | 35 |
   | 16 | `find1` | Ceva înăuntru | o dată | 10 |
   | 17 | `find10` | Căutător | progres 25 | 35 |
   | 18 | `rush5` | Bulgăre de zăpadă | progres 15 | 15 |
   | 19 | `smash50` | Drept prin ele | progres 150 | 20 |
   | 20 | `revive1` | Al doilea suflu | o dată | 5 |
   | 21 | `forks10` | Ocolul stâncii | progres 30 | 20 |
   | 22 | `lines1` | Linie învățată | o dată | 10 |
   | 23 | `linesAll` | Toate liniile | o dată | 50 |
   | 24 | `stars18` | Nimic de învățat | o dată | 80 |
   | 25 | `rush500` | Contra cronometru | progres 500 | 10 |
   | 26 | `rush2000` | Timp împrumutat | progres 3000 | 25 |
   | 27 | `clocks50` | Păzitorul timpului | progres 150 | 15 |
   | 28 | `daily1` | Linia zilei | o dată | 5 |
   | 29 | `streak3` | Trei la rând | progres 3 | 15 |
   | 30 | `streak7` | O săptămână întreagă | progres 7 | 50 |
   | 31 | `av500` | Am scăpat de ea | progres 500 | 10 |
   | 32 | `av1500` | Zăpada n-a ajuns | progres 2500 | 30 |
   | 33 | `avrings50` | Am ținut-o în loc | progres 120 | 20 |
   | 34 | `dry500` | Pe nemâncate | progres 500 | 10 |
   | 35 | `clean1000` | Mână sigură | progres 1000 | 15 |
   | 36 | `gold5run` | Lacom | progres 5 | 25 |
   | 37 | `combo3` | În ritm | progres 20 | 10 |
   | 38 | `nosnow1500` | Pas ușor | progres 1500 | 15 |
   | 39 | `spans10` | Pe punte | progres 10 | 10 |

   **Done 21 Dec 2026, in 1.3.18 (the owner: "fa push pe live ios + android deasemenea la toate
   achevements pe live"):** on Play Games the 39 imported and published, their ids in `play-ids.xml`
   (b329ed9), Android 1.3.18 (41) sent for review; on Game Center the 39 created in seven
   localizations, but Apple takes a game's first achievements only with an app version, so they wait
   in a draft submission for 1.3.18 sent again or 1.3.19 (the owner chooses; store/app-store.md). **Sent 22 Dec 2026 with iOS 1.3.19 (build 31)**, the owner's "la achievements la fel": Waiting for Review. The store icons are the medals on a block of ice (the owner chose
   variant A of idea 1, 21 Dec; ~/Desktop/trofee-gheata-A with the drawing script ice-icons.js);
   `store/achievements/icons` still holds the first, blue ones made by `tools/achievements/make.js`.
17. The transfer code. **Built 14 Dec 2026 (SYSTEMS row 243); the server is
   deployed (checked 15 Dec); ships in 1.3.15 (sent to both stores 15 Dec, on the
   owner's word). Left: Data safety / App Privacy checked against it, then a real
   Android to iPhone move once 1.3.15 is live.**
18. Avatars, second pass.
19. A new stretch of hill, the Frozen Harbour: ships held in the ice, icebergs, a lighthouse,
   gulls, crates on the quay, with a tune of its own (the owner chose it, 15 Dec 2026).
   **Built 16 Dec 2026 on 1.3.0 (SYSTEMS row 250):** the sixteenth stretch, its tune
   `harbour`, and a Known Line of its own, Moorings (15th, opens after Moonless);
   kept by the owner as the third thing on the hill somebody built (GAME_SPEC.md).
   **Release:** 1.3.16 (the owner, 16 Dec 2026: everything but the achievements).
20. A new creature, the arctic fox, perk Reflexes: just before a hit time slows for a moment so
   there is time to turn (at most once every few seconds; the owner chose it, 15 Dec 2026).
   Built 16 Dec 2026 on 1.3.0 (SYSTEMS row 252): coat C drawn from scratch, avatar, the perk,
   ten levels felt by the bot, 20,000 fish by what it gives (the owner: an easier game or
   more fish dearer, the rest cheaper), the days told to the owner (all 111 -> 117 at 1 h).
   It ships in 1.3.16 without its skin and comic (the owner, 16 Dec 2026: everything but the
   achievements). Left for later: its skin, golden fish between 225 and 250 (pictures first),
   its comic. **Release:** 1.3.16, the skin and comic after.
   22 Dec 2026: the Kitsune skin (240 gold, SYSTEMS 265) and the fox's and the pika's comics
   (SYSTEMS 266) built on 1.3.18 for the next release.
21. Medallions (the owner's idea, 16 Dec 2026): parts of one kind from the gift, frozen finds and a
   rolling boulder broken by the snowball; six make a medallion of the player's choice, put on one
   creature from its window. The first, the Magnet (fish 1.6x further, golden fish 1.2x); the owner
   kept it after the days (everything 117 -> 100 at 1 h). And every prize opens its own way (fish out
   of a splash, gold turning over, a heart beating, a part flying into its place). **Built 16 Dec 2026
   on 1.3.0 (SYSTEMS rows 253-254). Release:** 1.3.16. Next: more medallions (each its own idea).
22. The medallions' first part and the way to them, once for every player (the owner, 17 Dec 2026):
   a gift beside the Market on no clock of its own, always a part, then a hand shows the way one tap
   at a time (the Market, the creature ridden, its medallion's place, what parts are for, Got it).
   **Built 17 Dec 2026 on 1.3.0 (SYSTEMS row 255). Release:** 1.3.17, Android and iPhone together: **sent for review 17 Dec 2026** (Android 40, iOS build 29).
23. The pause button on the left for a left thumb: Settings, Controls, Pause button Right / Left
   (the owner, 17 Dec 2026). **Built 17 Dec 2026 on 1.3.0 (SYSTEMS row 256). Release:** 1.3.17, sent for review 17 Dec 2026.
24. The free gift is the daily chest, in the Market (the owner, 17 Dec 2026: "arata ca un cadou
   banal de anul nou", then the chest chosen from pictures, then moved off the title into the
   Market's new Extras tab, beside the lives). Yellow dots lead to it (the Market's button, the
   Extras tab, its card), Free while it waits, then it stands open with the time to the next; a
   little worn, the Market's dearer chests less so. **Built 17 Dec 2026 on 1.3.0 (SYSTEMS row 257).
   Release:** 1.3.17, with 22, sent for review 17 Dec 2026.
25. Chests for sale in the Market's Extras (the owner, 17 Dec 2026): one prize (as the daily chest),
   two, five, each less worn than the last; "adauga si restul". **Built 17 Dec 2026 on 1.3.0 (SYSTEMS
   row 257)**; prices settled by the owner's audit (17 Dec 2026, "da, go"; SYSTEMS row 261):
   350 / 700 / 1,500 fish, the five's two set prizes with the look chance too
   (`node tools/economy/chests.js`). sim.py's days do not change: a chest is bought only with fish
   left over. **Release:** 1.3.17 with 24, sent for review 17 Dec 2026.
26. Rare looks out of chests (the owner, 17 Dec 2026: "in cazuri foarte rare sa nimereasca skin-uri
   la personajele care le ai + rame din magazin (plus o sa adaugam circa 50 rame care nu v-or fi in
   magazin) care le vei putea primi doar din asa chests"): every prize of every chest, the daily one
   too, 1 in 100 a skin for a creature had, 2 in 100 a frame not had (the Market's or a chest's own).
   **Built 17 Dec 2026 on 1.3.0 (SYSTEMS rows 258-260)**: rarities for every frame (Common, Rare,
   Epic, Legendary; a chest opens each in its colour and gives the rarer less often) and all 50
   chest-only frames, 30 still (Epic) and 20 that move (Legendary), 78 frames in all; past the 64th a
   card goes as version 2 (profileCode). Odds kept as they are after the audit (row 261). **Release:** 1.3.17 with 24-25, sent for review 17 Dec 2026.
27. Every chest prize by its own chance (the owner, 17 Dec 2026, after 15 treasure chests gave 23 parts:
   "eu vreau sa fie in procentaje, sa fie rar partea pentru medalion"): a skin 1, a frame 3 (by rarity),
   a part 5, a life 18, golden fish 20, fish 53 in 100, every chest the daily one too, no set prizes; parts
   drop always, kept for the next medallion. **Built 17 Dec 2026 on 1.3.0 (SYSTEMS row 262). Release:**
   1.3.18, a release of its own (the owner: "o sa facem push aparte").
28. The engine in files of its own (the owner, 17 Dec 2026: "poti sa separi totul in fisiere aparte sa fie comod
   pe viitor de lucrat"): game.js's creatures, hill objects, effects and HUD in files of their own, then ui.js and
   i18n.js. Easier work, not speed. **Being built 17 Dec 2026 on branch `split` (SYSTEMS row 263); nothing else
   goes into game.js, ui.js or i18n.js meanwhile. Release:** a release of its own after 1.3.18, with nothing else in it.
29. The CSS cleanup, after the audit of 23 Dec 2026 (the owner: "auditul pentru css il adaugam mai tarziu").
   No syntax errors, no broken selectors, no page errors. To do, in this order:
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
   - **The menus' blur:** `.screen` has `backdrop-filter` without `-webkit-`, so iPhones on iOS 15-17
     show no blur behind the menus and Android does.
   The checks are in `tools/css-audit/` (parse.js, static.js, drive.js with page-analyzer.js in
   headless Chrome over the game served on a local port, report.js, definitive.js).
30. Graphics experiments (the owner, 23 Dec 2026): PixiJS (2D on the GPU: textures, effects, maybe
   more frames on the OPPO), Three.js (3D models, lights; or 3D models rendered to 2D pictures ahead of
   time) and real textures (ice, snow, wood, stone) without a library. Both libraries are MIT; CC0
   textures. On a branch of its own, nothing into a release until the owner has seen them; the rules
   "no libraries" and "no image files" (CLAUDE.md, GAME_SPEC.md) stand until the owner changes them.
   Done 23 Dec on branch exp-grafica (exp/README.md, pictures in ~/Desktop/experimente-grafica):
   textures in the real game (exp/textures.html), a Three.js penguin and hill (exp/three.html), a
   PixiJS hill from the game's own pictures (exp/pixi.html). The owner chose the low-poly things
   (Experiment 5) and the hill's perspective: moved into the game on branch `grafica-3d` (23 Dec,
   js/lowpoly.js, SYSTEMS 269), for a version after 1.3.20 (which one: the owner). Before it ships:
   an iPhone check of the leaned canvas and the readouts' layer (not yet seen on WebKit), and
   Freeride on the OPPO once more. The creatures' and avatars' coats are on branch `texturi`.
   On the OPPO (23 Dec) it costs about 3 fps in long Freeride rides (old 56.3 / 50.9, new 53.8 /
   47.9, both held at the same graphics); the owner took that ("varianta A").
   **Plan C, kept in case freezes turn up** (the owner, 23 Dec 2026: "pastram C daca pe viitor gasim
   bug-uri de freez-uri"): the perspective is now the browser leaning the whole canvas (a CSS
   matrix3d on #game) plus a straight layer for the readouts, two layers the phone puts together
   every frame. If a phone stutters, stops or shows the hill torn or doubled with it, and not with
   `LOWPOLY.set('persp', 0)`, do the perspective in the drawing instead: each thing's place, size
   and the hill's banks, ice and lines projected by the same mapping (x' = cx + (x - cx) s(y),
   y' = Y(y), as `persp` in js/lowpoly.js), one canvas, no CSS lean, no second layer. More work
   (every draw on the hill goes through it, the banks and the ice are paths of many points) and a
   little more script time each frame, but nothing left for the compositor.
   **The rest of the hill, one by one** (the owner, 23 Dec 2026: "fale toate rand pe rand"): done on
   `grafica-3d` (58c79f2): the nunatak, the snowdrift, the geyser's lips as plates of ice; then the
   crevasse (24 Dec, the owner: "am putea adauga ceva efecte, texturi, umbre, 3d la el?", then
   "verifica puntea pana la final si optimizeaza daca este nevoie"): its wall, cornice, icicles,
   drops, floes and span, costing on the OPPO what the old crevasse cost (SYSTEMS 269). It goes
   into the next push with the rest of the 3D, the seasons and the ribbons (the owner, 24 Dec 2026:
   "da, actualizarea data tot va intra in urmatorul push tot cu efectele 3d"); 1.3.20 as built
   (5c2b484, Android 44, iOS build 32) has it not and is held. Then the gates' holes (24 Dec):
   open water in a ring of snow-crusted ice, plates of the crust tilted toward the water, painted
   once for each hole (SYSTEMS 269). Left, in this order: the snow bridge, the rolling boulder, the ice-cube
   find, the gifts and lanterns, the run's banks (the dearest for speed). Fish stay as they are.
   Each: pictures to the owner first, then `test/lowpoly.js`, then the OPPO (the four done so far
   measured 24 Dec: no cost over the rest of the look, SYSTEMS 269). Before measuring on the OPPO,
   look at its battery saver (`settings get global low_power`): on, it sits at the edge of 60 fps
   and the same thing measures a few fps apart from one minute to the next; compare by switching
   between variants often in one run (scratchpad tools/crv-bench.js REPEAT).
31. Seasons (the owner, 24 Dec 2026; SYSTEMS 270): a calendar month each, Season 1 January 2027;
   the board's All time is the Season, with a countdown; at a season's end everyone on its board
   gets a badge with the season and their place (1, 2, 3 finer); the player picks the one their card
   shows; a window like the update's when a new one begins. **Built 24 Dec on `grafica-3d`,
   server and app, for the next push with the 3D.** The server is live since 24 Dec 2026 (the owner:
   "da, actualizeaza serverul"): the database exported first (79 players), migrate-1320.sql tried on
   a copy of it, then run on the live one, then `npx wrangler deploy` (version eb7766dd); span=all
   answers as before for the apps out now, span=season gives Season 0 until 1 January. Decided by me while the owner was away, theirs to change: Season 1 = January 2027; the
   plaque's place is the season's; a player with under three runs is not shown the window; the
   badge chosen from the card in My profile (no fifth tab); "#15k" from 10,000.
32. The Market's Frames tab becomes Ornamente (EN Cosmetics, RU Украшения, ES Adornos, PT Enfeites,
   DE Deko; the owner, 24 Dec 2026): one list, "Rame" (frames) then "Panglici" (ribbons). 12 new
   ribbons, bought only with golden fish, 4 of them with moving words (pictures approved 24 Dec:
   "panglicile imi plac"; scratchpad ribbons/gen.js, ~/Desktop/panglici). Another set only out of
   chests: 8, approved and built 24 Dec. The 10 trophy titles stay, won by trophies.
   **The tab and the twelve built 24 Dec on `grafica-3d` (SYSTEMS 271)**; the chest set waits.
   **The twelve come out of chests too since 24 Dec (SYSTEMS 273)**: per prize a skin 3%, a frame 5%,
   a ribbon 7%, never one already had (the owner: "o regula, sa nu pice deja ceea ce ai in inventar").
   A chest now gives ~2.7x its price counting looks at Market price: the owner's call whether prices move.
   **The chest set built 24 Dec (SYSTEMS 274)**: 8 ribbons only in chests (Pirate, Samurai, Treasure, Monarch,
   Mammoth; Comet, Dragon, Rainbow that move); 34 title places left of 64.
   **10 more drawn 24 Dec (scratchpad ribbons3/gen2.js, ~/Desktop/panglici-10)**, redone with more detail
   ("mai multe detalii si fa-le mai frumoase"): Viking, Ice Angler, Polar Lighthouse, Nordic Sweater, Snowman,
   Hot Cocoa, Crystal Cave, Clockwork, Penguin Parade, Ice Phoenix (5 move). Waiting: the owner's look, and
   where they go (chests, the Market for golden fish, or some of each).
33. A second medallion (the owner, 24 Dec 2026: "am mai putea adauga inca un medalion", then "da ...
   carligul de aur"). **Built 24 Dec on `grafica-3d` (SYSTEMS 272): the Golden Hook, golden fish 1.3x
   as often**; the strength is the owner's to change.
34. The medallion part on the results (the owner, 24 Dec 2026: "adauga la sfarsit de cursa iconita + text").
    **Built 24 Dec on `grafica-3d` (SYSTEMS 275)**: its own row with the six places, what it was for, how far.
35. A player's card on the board shows their record of all time on every tab (the owner, 24 Dec 2026).
    **Built 24 Dec (SYSTEMS 276); the server deployed 24 Dec, the rows carry `best`; the app goes out in 1.3.20
    Android 47 / iOS build 35 with items 32 (chest ribbons) and 34.**
36. Clean the warnings (the owner, 24 Dec 2026: "putem pe viitor sa reparam Avertismentele ca pe viitor sa fie totul curat?"):
    - Play, every upload: "This App Bundle contains native code, and you've not uploaded debug symbols". The only native
      code is androidx datastore's libdatastore_shared_counter.so. Fix: install the Android NDK (sdkmanager, a download:
      ask first) and add `ndk { debugSymbolLevel 'SYMBOL_TABLE' }` to the release build type in android/app/build.gradle,
      so the symbols go inside the bundle; check the next upload shows no warning.
    - Crashlytics (Android, 90 days, the only crash): Capacitor 8.5.2 SystemBars.getWebViewMajorVersion does
      Integer.valueOf on the WebView's version, and a WebView named "Developer Build" throws NumberFormatException
      (a rooted Samsung Galaxy A70 on Android 8.1, app 1.3.6, 3 crashes on 22 Dec, 1 user). Fix: a Capacitor release that
      parses it safely, or a small patch of that function (patch-package) until then. iOS: no crashes at all.
    - iOS, every upload: warning 90725, built with the iOS 26.5 SDK (see "The iPhone build on Xcode 27" below).
    - GitHub Actions, the iOS release run: "Node.js 20 is deprecated" for actions/checkout@v4 and
      actions/setup-node@v4: move both workflows to the versions that run on Node 24 (checkout@v5, setup-node@v5).
37. `main` becomes the branch the store builds come from (the owner, 24 Dec 2026: "pana cand lasam asa pana
    actualizarile de azi nu ajung pe ambele magazine pe live, la viitoarele schimbari pentru live facem asa ca main
    sa fie ramura principala pentru push pentru magazine"). Until 1.3.20 (Android 47, iOS build 35) is live on both
    stores, nothing changes: releases from `1.3.18`, new work on `grafica-3d`. **Once it is live on both:**
    - bring `main` up to date with `1.3.18` (and `grafica-3d`'s finished work), with version.json saying 1.3.20 on
      both and its notes for players in six languages (the update window);
    - from then on every Android bundle and every iOS build (Actions, branch `main`) is made from `main`;
    - keep in mind: `main` is also the GitHub Pages site (version.json, privacy policy, test.html), so version.json
      still names only a version already live in each store; and the `iOS` workflow (.github/workflows/ios.yml)
      starts a Mac build on every push to `main` that touches js/css/ios: decide whether to keep it;
    - update CLAUDE.md and the release notes in SYSTEMS so the next session knows `main` is the release branch.
38. A new trailer and new store screenshots (the owner, 24 Dec 2026: "sa facem un trailer nou, alte screen-uri mai
    interesante sa captureze atentia oamenilor care le vad prin magazine"). For Google Play (screenshots, feature
    graphic, the YouTube trailer) and the App Store (screenshots for each iPhone/iPad size, an app preview video):
    - show what 1.3.20 has that the old pictures do not: the low-poly 3D hill and its perspective, the seasons and the
      board, the creatures and their skins, the ribbons and frames, the medallions, the rolling boulder and the
      snowball, the events (New Year, ANIME, the Thaw);
    - the first two screenshots carry the hook (most people see only those): action, a short caption in big letters,
      in the store's language (six languages);
    - the trailer short (15-30 s), the best moments first, recorded from real play at 60 fps (the headless recorder
      or a phone), with the game's own sounds; no copyrighted music or characters;
    - show the owner the drafts first (~/Desktop/<folder>), then upload with their OK.

Items 12, 13 and 19-21 went out on Android in 1.3.16 (live 16 Dec 2026); the iPhone skips
1.3.16 and gets them in 1.3.17 with item 22, in one build (the owner, 17 Dec 2026). Remove them
once 1.3.17 is live on the iPhone (sent for review 17 Dec 2026). Items 22-26 go once 1.3.17 is live on both.

## The iPhone build on Xcode 27 (Apple's SDK deadline)

Every upload since 1.3.13 came back with warning 90725 (App Store Connect's
build upload, read 15 Dec 2026): built with the iOS 26.5 SDK; from April 2027
iPhone and iPad apps must be built with the iOS 27 SDK or later (Xcode 27) to
be uploaded or submitted. `.github/workflows/ios-release.yml` and `ios.yml`
run on `macos-26`; move them to the runner image that carries Xcode 27 once
GitHub has one, build, and walk the app (`test/ios-check.js`) before the next
release after that.

- **Release:** the first version after the runners have Xcode 27, and before
  April 2027.

## The ×2/×3 that seems to come from nowhere

Reported by the owner, 22 Nov 2026: with some creatures, "×2", "×3" turns up
by itself, without the player doing anything.

What it most likely is (to confirm by playing): the yellow pill next to the
score is the catch multiplier, `comboMult()` in `js/game.js` (1 + one per ten
fish in a row, up to ×3, on points only). `comboUp()` counts every fish
caught. With creatures that pull fish in by themselves (magnet or reach
perks), or with the puffin keeping the run (`comboKeep`, the pill flashing
white), the run of catches grows without the player aiming, so the ×2/×3
pops up unexplained. The "CLOSE! ×2" of the leopard and "PERFECT! ×N" are
other ×-words that may be mistaken for it.

- First reproduce it: which creatures, which ×, where on screen (a
  screenshot or a recording from the owner helps).
- Then fix by making it understood, or by changing the rule:
  - The pill says what it is ("combo ×2" / a fish icon with the count to the
    next step), with a short pop and a sound when it rises, and a "combo
    lost" when it resets.
  - A line about it in the tutorial / first run.
  - Maybe count only fish the player steered to, not those pulled in by a
    perk (check what this does to the perk's worth in `test/perks.js`).
- Check that every ×-word is in all 6 languages and doesn't collide with the
  others on screen.

## Crash and error reporting

Added 22 Nov 2026. Today nobody learns that the game crashed or threw on a
player's phone.

**Status (23 Nov 2026):** built (SYSTEMS row 188). Firebase project
`ice-dasher`, Crashlytics on Android and iOS, script errors from `native.js`
as non-fatals, `privacy.html` updated, CLAUDE.md exception written. Checked
on the emulator and the owner's OPPO: a report is written and sent. Left:
- ~~The iOS build on GitHub~~: passed 23 Nov 2026 (iOS check 14, iOS release
  16 into TestFlight).
- Play Console → App content → Data safety: crash logs, diagnostics,
  device or other IDs; collected, not shared, not optional, for app
  functionality/analytics, encrypted in transit, not linked to the player.
- App Store Connect → App Privacy: Crash data and Other diagnostic data,
  not linked to the user, not used for tracking.

- **Native crashes:** Firebase Crashlytics on Android and iOS (free).
- **JS errors:** `window.onerror` and `unhandledrejection` in `native.js`,
  sent as non-fatal reports (Crashlytics custom logs, or the Cloudflare
  server), with the version, device, screen and mode. Throttle them: the
  same error once per session.
- **Paperwork:** Play Data safety and Apple App Privacy (crash data, not
  linked to the player). One sentence in `privacy.html`. The CLAUDE.md
  external-requests exception (native apps only).
- Check the Play Console's own Android vitals (ANR and crash rate) and the
  pre-launch report each release.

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

## Google Play achievements (and Game Center on the iPhone)

**Status (21 Dec 2026):** done in 1.3.18, 39 trophies on both stores (see item 16 above).

*(22 Nov 2026:* not started. It can go out with the transfer code above.)

The game's 33 lasting trophies (`ACHIEVEMENTS` in `js/achievements.js`)
become Play Games achievements. Each reads one number out of the save. The
13 daily tasks (`TASK_POOL`) change every day, so they stay in the game
only.

- **Plugin** (`PlayGamesPlugin.java`):
  - `achUnlock(id)`.
  - `achSteps(id, n)`, using setStepsImmediate so it can be repeated safely.
  - `achShow()` to open Play's own achievements list.
- **The game** (`js/native.js`, `PLAT.ach*`):
  - A trophy earned unlocks its achievement.
  - Counting trophies (e.g. `fish3000`, `jump50`, `smash50`) are
    incremental and send their steps, so Play shows the progress bar.
  - At the first start after the update, every trophy already in the save
    is sent, so existing players get theirs at once.
  - The Trophies panel gets a Play Games button (its words in all 6
    languages, plus a `.ios` twin for Game Center).
- **Mapping:** trophy id → Play achievement id, kept in `play-ids.xml` the
  way the leaderboard's is.
- **Play Console, one entry per achievement:**
  - Name and description in all 6 languages, from the trophies' own text in
    `js/i18n.js`.
  - A 512×512 icon drawn from the game's trophy art.
  - Points: at most 1000 in all, in steps of 5, split by each trophy's fish
    reward.
  - Incremental achievements: 2 to 10,000 steps.
  - Achievements cannot be deleted once published, so fix the list before
    publishing.
- **Release:** the same version as the transfer code (1.3.6 or
  later).
- **iPhone, same pass if wanted:**
  - Game Center achievements through `GameCenterPlugin.swift`, with the same
    calls.
  - App Store Connect: up to 100 achievements, 1000 points in all, 100 at
    most each.

## Visual quality: text that fits, one palette, even avatars, translations

Asked for by the owner, 22 Nov 2026. The honest review (graphics 65/100):
everything is drawn from code, coherent and friendly, but it shows that no
artist went over it. Three things give it away: the avatars are uneven, about
246 colours have no shared palette, and texts don't fit. This pass, done
together with the brand book below, should take graphics to ~75. Every word
must show properly on every screen: buttons, tabs, prices, pills, popups, the
HUD, the comic captions, the market rows.

**Progress, 22 Nov 2026:**
- Done:
  - `test/textfit.js` (real Chrome, 22 screens, 6 languages × 4 widths). It checks fit, clipping and "…", 3-line buttons, WCAG contrast, and the HUD's painted words per phone width.
  - Fixed the task rows in de/ru/es and the RO modes button.
  - Gold words on pale ground were at 2.4:1. They are now `--gold-ink`.
  - Darker title ribbons on the profile card, the "worn" tick and the red button's text.
  - PERFECT!/CLOSE! are slid onto the screen near the edge, where half the word used to be lost.
  - The skill: `.claude/skills/visual-qa/`.
- Left:
  - Translations: done 23 Nov 2026 (`i18n-review.md`: Freeride under one name everywhere, one word for spare life, trophies and skins in each language, ten outright mistakes).
  - Avatars evened out, 22 Nov 2026. The owner said: "the dragon stays, the rest as detailed as him". The musk ox also stays as in 1.3.3.
    - All creatures got the dragon's finish (`ptFinish` in `js/portraits.js`): a drawn edge on head, shoulders and ears, the underside in shadow and a lit rim. A soft shadow replaced the flat grey ellipse under the chin.
    - The orca, seal, walrus and narwhal were worked up one by one.
    - The 18 alternate skins still draw correctly (test/out/avatars-*.png).
  - The rest of the palette goes with the brand book (item 10).

**A skill for it.** Write a project skill once (`.claude/skills/visual-qa/`,
with the skill-creator), so every later change gets the same check without
being asked. It would:
- Screenshot every screen in all 6 languages at 360/390/412 px and wide.
- Run the text-fit test, the contrast check and the "no colour outside the
  palette" check.
- Line the avatars up side by side on one sheet to compare them.
- Report each problem with its screenshot, the file and line, and a proposed
  fix.

Before writing it, look for an existing skill or plugin for UI and visual QA
or accessibility audits, and use or adapt it if one fits.

**Avatars evened out** (the part of the avatar pass that belongs here, ahead
of the full realism pass, item 13):
- All portraits on one sheet at the same size.
- Fix the ones that stand out: line weight, the amount of detail, the light
  direction, how much of the frame the head fills, and saturation against
  the palette.
- The musk ox stays as in 1.3.3.

**Text and translations:**

- Walk every screen in all 6 languages (en, ru, ro, es, pt-BR, de) at phone
  widths (360, 390, 412) and on a wide screen. Look for text cut off, spilling
  out of a button, wrapping onto a third line or overlapping an icon. German
  and Russian are the longest, so check them first.
- Make it a test in real Chrome (like `test/playtest.js`). For each language
  and screen, every text element must fit in its box (scrollWidth ≤
  clientWidth, no overflow past its parent), with screenshots of each failure.
- Fixes: shorter wording where a word is too long, `hyphens`/wrapping or a
  smaller font step only where it still reads well, never `…` on something
  the player has to understand.
- Read every translation again for meaning and tone, not only length:
  - Same names everywhere (creatures, stretches, upgrades, the dragon event).
  - Correct plurals (ru/ro numbers with "fish", "seconds", "days").
  - Russian uses "ты" throughout. "Зверь" is gone (now "наши друзья").
  - The `.ios` twins say Game Center, not Google Play.

## Economy: upgrades cost more, fewer golden fish on the hill

**Done 23 Nov 2026, ships in 1.3.5 (SYSTEMS row 197).** Asked for by the
owner, 22 Nov 2026: a player of one week could buy every upgrade and still
had golden fish left over.
- Upgrades `[3, 6, 10, 14, 19, 25, 32, 40, 50, 61]`: 260 a line, 1300 for
  all five (was 55 and 275).
- Golden fish: a casual rider ~45 an hour (was ~69), a first-timer ~49 (was
  ~64); the fixed ones on the risky lines kept.
- Everything unlocked: ~31 hours of play, about 4.5 weeks at an hour a day
  (the gold side; the fish-priced creatures take ~13 hours of it).

## The close button hides under a player's card

Reported by the owner, 22 Nov 2026. A tap on a player's row on the board
opens their card (`#sheet-prof` in `index.html`), and its close cross
(`.sheet-x`) is drawn under the card (`#sheet-prof-card.prof-preview`), so it
can't be seen or tapped. Likely cause: `.sheet-x` is `position:absolute`
with no `z-index`, and the card comes after it in the markup and is
positioned too, so it paints on top. Fix: `z-index` on `.sheet-x` in
`css/style.css` (or keep the card clear of the corner). Check the other
sheets with the same cross (skin, update, language) at the same time, and
check the player's own profile screen.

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
2. **Several simulated devices on the PC** (fast, every change):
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

## Review every mode: does it work, and what is it for

Asked for by the owner, 22 Nov 2026. The modes today (title screen and the
"More" screen, `index.html` ~143–372; `W.mode` in `js/game.js`):

- **Freeride** (`free`): the endless main run, its board, the stretches
  (biomes).
- **Known Lines** (`runs`, `js/courses.js`): fixed courses with stars and
  "Next line", including the event lines (Sakura).
- **Daily** (`daily`): the day's run.
- **Rush** (`rush`): against the clock, with clock pickups.
- **Avalanche** (`avalanche`): the snow chasing from behind.
- **Events:**
  - New Year (`btn-event`, `js/events.js`).
  - The dragon egg, Sakura Garden (`btn-dragon`).
- **The tutorial / First Light** (`tut-first`).

**Findings, 22 Nov 2026 (first pass, by the machine):**

*Real-Chrome walk (390 px).* Each mode was played start to end:

| Mode | Start | Pause/resume | Spare life (3-2-1, carry on) | Results | Fish paid once | Console errors |
|---|---|---|---|---|---|---|
| Freeride | ok | ok | ok | ok | ok | 0 |
| Known Line (First Light) | ok | — | ok | ok | ok | 0 |
| Daily | ok | — | ok | ok | ok | 0 |
| Rush | ok | ok | ok | ok | ok | 0 |
| Avalanche | ok | ok | ok | ok | ok | 0 |
| Event (New Year) | ok | ok | ok | ok | ok | 0 |
| Dragon / Sakura | ok | — | ok | ok | ok | 0 |

- "—" means the bot crashed before it could pause.
- **No player-facing bug found.**
- A pause tapped during the crash does nothing, so it cannot strand a run. The resume button only stranded a run when a script clicked it while hidden.

*Simulated players* (the `ladder.js` bot, 12 runs each). Fish per minute:

| Mode | First-timer | Casual | Run length (first-timer / casual) |
|---|---|---|---|
| Freeride | 58 | 65 | 27 / 78 s |
| Rush | 57 | 61 | 24 / 29 s |
| Avalanche | 58 | 62 | 27 / 64 s |
| Daily | 85 | 73 | — |
| Known Lines | ~60 | ~60 | — |

- Daily pays a bit more, which suits a daily habit.
- Finish rate on the first Known Line: 33% for first-timers, 92% for casual players.
- Finish rate on Daily: 8% for first-timers, 83% for casual players.
- Finish rate on Sakura: 8% for first-timers, 75% for casual players.

**Points for the owner to decide:**
1. **Avalanche and Freeride are the same game for a first-timer.** They crash before the snow ever matters. Avalanche only becomes its own game for players who already survive a minute.
2. **Every mode pays about the same per minute.** Modes are variety and trophies, not a better farm. That is healthy, but nothing pulls a player towards Rush or Avalanche either. Idea: each gets its own board, or its own weekly trophy.
3. **The Event is not a separate mode.** It is Freeride with gifts on the hill, and the event button opens its page, whose button is Freeride. That is fine, but the "Modes" screen lists it as if it were a mode.
4. **The results line is confusing.** It shows "fish: 4" (fish caught) while the purse gets 8 (the first catches pay double). The `over-earned` "+8" line says the real number, but two different fish numbers on one card can confuse. **Decided 23 Nov 2026: one number** (SYSTEMS row 193, done).

For each mode:

1. **Does it work?**
   - Play it start to finish as a player would, in real Chrome
     (`test/playtest.js` style) and on a phone.
   - Start, pause, resume, give up, die, continue with a heart or an ad,
     finish.
   - Rewards (fish, golden fish, stars, trophies, daily tasks) arrive once
     and only once.
   - The best/record is saved (and sent to the board where it has one).
   - Every creature's perk behaves in it.
   - All 6 languages; low and high graphics.
   - List each bug found, then fix it.
2. **What is it for?**
   - What it gives the player that the others don't (a reason to come back
     each day, a skill to practise, a short session, collecting).
   - How it feeds the economy and progression.
   - Whether its rules are clear from its button and first screen.
   - Overlaps: e.g. Daily vs Known Lines vs Freeride; Rush vs Avalanche
     (both are "go fast").
3. **Numbers** (where there is data): how often each mode is opened and
   played.
   - There are no analytics today. A small anonymous count could go with the
     performance summaries to the Cloudflare server, if wanted.
   - Until then, judge from play.
4. **Write-up for the owner:**
   - A short table: mode / works? (bugs) / its purpose / keep, improve,
     merge or drop.
   - For "improve", one or two concrete ideas each (e.g. Avalanche gets its
     own board; Daily gets a streak reward).
   - Decide together before changing anything.

## No vibration on a golden fish

Asked for by the owner, 22 Nov 2026. Picking up a golden fish should not buzz
the phone. Remove `gold: 28` from `BUZZ` in `js/ui.js` (line ~1624). The
other buzzes (crash, caught, rewards) stay. Small, so it can go out with any
version.

## One leaderboard for Android and iPhone together

**Status (23 Nov 2026):** built (SYSTEMS row 189). Cloudflare account (the
owner's), subdomain `icedasher.workers.dev`, Worker `board`, D1
`icedasher-board` (region EEUR), secret `TOKEN_KEY` set. `server/` has the
Worker, its schema and `npm test` (40 checks on SQLite). The game sends to
both the native board and the server, and shows the server's rows (with
each player's phone) once the player has been proven to it; the server
out of reach, the native board as before. Left:
- **Android: done.** Web client "Ice Dasher" in the Play Games Cloud project
  `ice-dash-512913`, linked in Play Console as a "Game server" credential
  (still **Draft**: internal testers only until Play Games Services →
  Publishing, which goes with the 1.3.5 release). Its id is in `play-ids.xml`
  and `server/wrangler.toml`; its secret is the Worker's
  `GOOGLE_CLIENT_SECRET` (set by the owner from a real terminal). Checked on
  the OPPO with internal test 27: the code went through, the old best came
  in once, a run reached both boards, the panel showed the server's row.
- **iPhone: done.** TestFlight build 16 (1.3.5) on the owner's iPhone: Game
  Center's signature went through, the old best came in once, the board showed
  both phones' players.
- Play Data safety (user IDs, name, gameplay: collected, shared with no
  one, for app functionality) and Apple App Privacy (User ID, Gameplay
  Content: linked to the user, app functionality).

Asked for by the owner, 22 Nov 2026. Today the Freeride board is two boards:
Play Games on Android, Game Center on the iPhone (`js/native.js`, `PG`).
Neither service can show the other's players, so a shared board needs a
server of our own. The game's own board panel already draws the rows
(`PLAT.boardTop`, `PLAT.boardMine`, the cards board), so only where the
rows come from changes. The look stays.

- **Server:** the same Cloudflare Worker and D1 as the transfer code above
  (one free account, one deploy).
  - `POST /score`: score, profile card code, platform and identity proof.
  - `GET /top?span=day|week|all`, `GET /me`.
  - Keep each player's best of the day, the week and all time, as the native
    boards do (the reset of 18 Nov 2026).
  - Rate-limit by player and IP.
- **Proof of who sends it** (no fake scores in someone else's name):
  - iPhone: Game Center `fetchItems(forIdentityVerificationSignature:)` in
    `GameCenterPlugin.swift`. The Worker checks the signature against Apple's
    public key.
  - Android: Play Games `requestServerSideAccess` in `PlayGamesPlugin.java`.
    The Worker exchanges the code with Google for the player id.
- **Plausibility checks:** refuse a score that is impossible for the run's
  length (distance / time above the top speed), plus the run's seed and
  duration with the score.
- **In the game:**
  - `native.js` sends the best and the card to the server as well as to the
    native board, which stays as a backup (and for Game Center
    achievements).
  - The panel reads the shared rows (no mark of the player's phone: the
    owner, 23 Nov 2026).
  - If the server can't be reached, fall back to today's native rows.
- **Old scores:** they can't be copied out of the native boards. Each player
  shows up with their saved best the first time they sync (the game sends it
  from the save), so nothing is really lost.
- **Known gap:** someone who plays on both phones appears twice. Leave it for
  later; the transfer code could link the two ids.
- **Optional:** the web builds (CrazyGames, Yandex) could join the same
  board.
- **Paperwork:**
  - `privacy.html`: nickname and scores kept on our server for the
    leaderboard.
  - Play Data safety and Apple's App Privacy: user ID and gameplay content,
    linked to the player, used for app functionality.
  - CLAUDE.md: the no-external-requests rule gets this exception, `native.js`
    only, as with the transfer code.
- **Effort:** about 2–3 days with tests.
- **Release:** 1.3.5 (pulled forward by the owner, 23 Nov 2026; iOS from
  GitHub Actions → iOS release).
- **Owner first:** a free Cloudflare account, then `npx wrangler login`.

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
