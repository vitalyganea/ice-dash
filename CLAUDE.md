# Ice Dasher

(Ice Dash until 1.2.12, 17 Nov 2026. The package id `com.veetalea.icedash`, the save keys and the
folder keep the old name on purpose: changing them would lose every player's progress.)

One-tap endless slide for **Android and iPhone** (Capacitor apps on Google Play and the
App Store). Plain HTML + CSS + JS: no libraries, no build step, no audio files.
Everything is drawn on `<canvas>` and every sound is synthesised with WebAudio. See
`README.md` for the layout.

The web portals were dropped on 24 Nov 2026 (the owner: focus on the two apps): YouTube
Playables, Yandex Games and CrazyGames keep the version they have and are not updated;
their code and build scripts left the repo (copies in `~/Desktop/icedasher-portals-archive/`,
and in git history). The GitHub Pages site (`main`) still serves the privacy policy,
`version.json`, the performance test `test.html` and a web copy of the game.

**`main` is the release branch** (the owner, 24 Dec 2026; done 27 Dec 2026, after 1.3.20 went
live on both stores): every Android bundle and every iOS build (Actions → iOS release, branch
`main`) is made from `main`. `1.3.18` was the release branch from 1.3.18 to 1.3.21 and is kept
as it is. Work that waits for the owner's look goes on a branch of its own (`texturi`: the
creatures' coats). `version.json` on `main` is read by the apps, so it names only a version
already live in each store; a push to `main` that touches js/css/ios also starts the `iOS`
walk on GitHub's Macs (`.github/workflows/ios.yml`).

## Rules that are easy to break

- No dependencies and no external requests (the font is embedded in `css/font.css`).
  The apps' `js/native.js` has four exceptions: `version.json` from the game's own page (1.3.3), crash and
  script-error reports to Firebase Crashlytics (1.3.5, SYSTEMS row 188), the shared
  board's server `board.icedasher.workers.dev` (1.3.5, `server/`, SYSTEMS row 189; since
  1.3.15 also the transfer code's `/v1/transfer` routes, only when the player asks for or
  enters a code), and, on the iPhone only, the App Store's own lookup of the game's live version
  (`itunes.apple.com/lookup?bundleId=…`, 1.3.9; nothing about the player is sent).
- The save lives in `localStorage` and, in the apps, in the player's Play Games or iCloud
  account too (`PLAT.cloudLoad` / `cloudSave`); nothing is written to the cloud before it
  has answered.
- The game itself does not watch page visibility: in the apps a run is paused and the
  sound stopped from Capacitor's App `pause` (`js/native.js`).
- Every string goes through `js/i18n.js` in all six languages: English and Russian in
  its main table, then Romanian, Spanish, Portuguese (Brazilian) and German, each in a
  file of its own (`js/i18n-ro.js`, `-es`, `-pt`, `-de`; SYSTEMS row 263). `test/i18n.js`
  fails if any language is missing a key or changes its `{placeholders}` or tags.
- Must fill the viewport at every aspect ratio from 9:32 to 32:9, and work with
  mouse and touch.
- Graphics levels (`js/game.js` LITE, SPARE; Settings > Graphics): a new effect that is
  only for looks stops at low effects (`if (SPARE) return`); nothing that tells the player
  about the hill (fog, lava, hazards) ever does. Effects Off (`OFF`, only when chosen)
  also drops the falling snow, the groove behind him and the shake. Static scenery is
  drawn from a picture (`drawPictured`), never painted fresh each frame.

## Adding content (standing rules — apply without being asked)

- **A new stretch of hill (biome) gets a tune of its own.** Write a new mood in
  `js/audio.js` (note names via `line()` / `bars()`, its own key, lead voice and
  tempo, suited to the place) and name it in the biome's `mood:` field.
  `test/music.js` fails if a biome has no tune or shares one.
- **A new creature (skin) gets a perk no other creature has** — a new mechanic,
  not a reused perk in a different coat. Add the perk key in `js/game.js`,
  declare its direction in `test/skinsafe.js` (it may only make the hill more
  forgiving), give it a check in `test/perks.js` measured against Snowcap, and
  its name and perk text in every language. `test/perks.js` fails if a new
  creature only reuses existing perk keys, duplicates another's perk, or has no
  check. Only then add its id to `FOUNDING` in `test/perks.js`. It also needs
  an album feat in `js/album.js` (`ALBUM_FEAT`, tied to its perk) and its three
  stories in every language — `test/album.js` fails without them.
- **A new creature: its price, its levels and the bot** (the owner, 16 Dec 2026:
  every creature added follows the price audit and the levels; SYSTEMS rows 208,
  238, 241, 248). The tools are in `tools/economy/`.
  1. *Price, by what it gives* (the owner, 16 Dec 2026: "daca sunt puteri care te
     fac usor sa joci si sa strangi pesti - mai scump, daca nu - mai ieftin"). Measure
     it with the bot (3, below) against Snowcap: run seconds and score (an easier
     game) and fish an hour. Price it in fish beside the creatures that give about as
     much, dearer than those that give less and cheaper than those that give more
     (now, casual: Reindeer 21,000, +13% run and +5% fish; Orca 27,000, +33% run;
     Compass 10,000 and Walrus 15,000, +40-45% fish; the Arctic Fox 20,000, +11% run,
     no fish). The shop lists by price, so it takes its place there; never two at one
     price. An event or trophy creature costs nothing but gets `LV_BASE` 30,000 for
     its levels. Its skin costs golden fish, dearer than the first skin of every
     creature that costs less and cheaper than those that cost more. `test/levels.js`
     (B2) fails otherwise.
  2. *Ten levels.* An entry in `LEVELS` (`js/skins.js`): level 1 the creature as
     bought, every level moving its own perk's keys the generous way (each new key
     in `WAY` in `test/levels.js` and in `test/skinsafe.js`), a check of its own
     thing at level 10 against level 1 in `test/levels.js`, and its Market rows in
     six languages (`lv.*`, `LV_SAY` in ui.js). Level prices come from `lvCost`
     (0.6x the price; do not hand-price them).
  3. *Felt by the bot.* `node tools/economy/rates.js casual 30 <id>,snowcap 1,5,10`
     (60 runs if levels 5 and 10 are close). Level 10 against level 1 must gain at
     least 8% in fish an hour, run seconds or score, or half again in its own count
     (finds, jumps, saves, smashes), and level 1 must show its perk against Snowcap.
     A perk the bot cannot see is made stronger before it ships (row 248), only
     ever the forgiving way.
  4. *Never the best earner by far.* Casual fish an hour at level 1 at most 1.45x
     Snowcap's (Compass, the most now) and at level 10 at most 2x; golden fish only
     for Seal (a reach pulls fish and koi, never golden fish or finds: row 208;
     `test/economy.js` fails past 1.6x Snowcap's golden fish a km). A perk that
     pays only points says "points" in its text.
  5. *The days.* Add the creature's level-1 casual line from rates.js to
     `tools/economy/data/rates.jsonl` and run `python3 tools/economy/sim.py`.
     The start must hold (first buy within 3 min, 15 or more in the first hour,
     never more than an hour without a buy in the first 20 h). Before it ships,
     tell the owner the new days at 1 h a day (every creature, everything, the
     days of fish with nothing to buy) against the old: the owner decides the
     length.

- **Obstacles are low-poly recipes** (the owner, 23 Dec 2026: "si sa-l putem folosi si
  pentru obstacolele de viitor"; branch `grafica-3d`, SYSTEMS row 269). Every tree, plant,
  stone and other thing standing on the hill is drawn by `js/lowpoly.js`: a few dozen 3D
  points, triangles between them, each filled in one flat colour by how much it faces the
  sun (`face3`/`shade`), seen a little from the side at the thing's own tilt (0.50-0.85,
  `shOf`; ramps 0.50). A new one is a recipe there, named in `KINDS` (trees and plants) or
  `STONES`, never a new 2D drawing on the hill. Every point goes through `P()`, so the box
  the game cuts its picture to holds it (a part moved with `ctx.translate` sets `OX`/`OY`,
  as the scree does); keep it near 400 faces (a fir has ~490, `test/lowpoly.js` fails past
  700) and fill faces with `face3`, never stroke them (a stroke per face cost the OPPO 3.5
  fps). Its picture box in `props.js` grows by `LP.up()` so the tilt has room. A thing
  drawn straight onto the hill every frame rather than into a picture (the nunatak, longer
  than the screen) pays its faces every frame: keep it under 300 for a screen's height.
  Off the hill (comics, icons) the old drawing stays. Before it ships, play Freeride on the OPPO with
  the scratchpad `freeplay.js` way: a person's taps, held graphics, the old look and the
  new switched every 8 s in one ride (`LOWPOLY.set`).

## TODO.md (standing rule — apply without being asked)

- `TODO.md` starts with an ordered list, "Order for the global launch",
  most critical first. Whenever an item is added to TODO.md (or one is done
  or changes), place it in that list at once by how critical it is, renumber,
  and keep each section's "Release" line in step with its place.
- How critical: something that blocks or breaks play, or loses progress, or
  hurts every player first, then stability and performance, then economy
  changes that must land before many players arrive, then what brings
  players (store pages, SEO), then polish and new features.
- "Do what's in the TODO" means: start at item 1 of that list and go down
  in order. Remove an item (its line and its section) once it has shipped.

## Checking

```bash
bash test/run.sh            # all fast suites (node only)
bash test/run.sh courses    # one suite
node test/ladder.js         # slow; run when skins/prices change
node test/playtest.js       # real Chrome, both platforms
node test/fpsall.js         # real Chrome, CPU 4x slower: every creature and skin's frame rate against Snowcap (~7 min)
node test/playable.js       # real Chrome: the Google Ads playable, built and played (about 2 min)
node test/newplayer.js      # real Chrome: a fresh install's comic, tutorial and first line, 10 phones/languages/players (~10 min)
node test/devices.js        # real Chrome: three made-up phones (budget, middle, flagship), frames and the music's cost against test/devices-baseline.json (~5 min)
node test/textfit.js        # real Chrome: every word fits and reads, 6 languages x 4 widths
                            # (slow; after menu/CSS/translation/HUD-text changes — skill visual-qa)
```

A new runtime file must be added to the `FILES` list in `build-android.sh`, or it will
not ship in either app (`npm run android:sync` and `ios:sync` both build `www/` from it).

## Android

Capacitor in `android/`. `npm run android:sync`, then in `android/`
`./gradlew assembleDebug` or `bundleRelease`, with `JAVA_HOME` set to JDK 21
(Android Studio's bundled Java 25 is too new for this Gradle). `js/native.js`
is the only Android-only game code, beside the app's own Play Games plugin
(`android/app/src/main/java/.../PlayGamesPlugin.java`). It hands ui.js the
rewarded ads and the Freeride board through `window.ICEDASH_PLATFORM`; the
ids Google gives are in `android/app/src/main/res/values/play-ids.xml` and
`AD_UNIT` in `native.js` (empty = Google's test ads, no board). It keeps the
save in the player's Play Games account too (saved games: `PLAT.cloudLoad` and
`cloudSave`; ui.js reads it once at the start and keeps whichever save has more
in it). It also asks for a Play review (`PLAT.goodMoment`, from ui.js on a new best or a first
three stars) through `@capacitor-community/in-app-review`. Out of sight
(Capacitor's App `pause`: the phone locked, Home) it pauses a run and stops
the sound with `Sfx.hold`; the web view would play on behind the lock screen.
`node test/playtest.js android` walks the app's page over stand-ins for the
plugins. `assembleDebug` builds "Ice Dasher debug" (`com.veetalea.icedash.debug`),
which installs beside the Play app with its own save and an inspectable web
view, for measuring on a real phone (SYSTEMS row 134). The upload key lives outside the repo.

## iPhone

Capacitor in `ios/` (Swift Package Manager), the same www/ as Android:
`npm run ios:sync`. There is no Mac here: the app is built and walked through
on GitHub's Macs by `.github/workflows/ios.yml` on every push that touches it
(simulator pictures and films in the run's `ios-walk` artifact; the walk is
`test/ios-check.js`). `js/native.js` serves both phones; on the iPhone the
board and the save go through the app's own `ios/App/App/GameCenterPlugin.swift`
(Game Center and iCloud, the same calls as PlayGames), lines that name Google
Play have a `key.ios` twin in `js/i18n.js` (in all six languages), and Apple's
tracking question follows Google's consent form. The ids Apple and AdMob give
are in `ios/ids.xcconfig` and `AD_UNIT_IOS` in `native.js`.
`node test/playtest.js iphone` walks the page over stand-ins for the plugins.
`store/app-store.md` keeps the App Store side (account, records, builds).
A store build: push, then GitHub Actions → iOS release (its run number is the
build number); the build then turns up in App Store Connect to be chosen on
the version's page.

## The playable ad (Google Ads)

`playable/` is the playable ad for Google Ads App campaigns (4 Dec 2026, SYSTEMS row 211):
the real hill from `js/game.js`, ~25 s with a hand for the first tap, then an end card
with Install. `playable/dev.html` loads the game's own files to work on it;
`node playable/build.js` makes `playable/out/icedasher-playable.zip` (one `index.html`,
git-ignored) and checks Google's rules on it: a ZIP of at most 5 MB, the `ad.orientation`
tag, `exitapi.js` as a literal tag in `<head>` (the ad's only request, Google's own, and
the only way out to the store: `ExitApi.exit()`), no storage, no frames, no self-closing
tags, no picture outside the file (no .webp: `playable/logo-ad.png`). Only the words the
canvas draws (`hud.*`, `biome.*`) and the CSS the ad uses are taken. A change to the
engine reaches the ad at the next build; `node test/playable.js` after it.

