# 🐧 Ice Dasher

(Called Ice Dash until 1.2.12, 17 Nov 2026; the folder, package id and saves keep the old name.)

A one-tap endless slide for Android and iPhone, written in plain HTML + CSS +
JavaScript and packaged with Capacitor. No libraries, no build step and no
audio files: the hill, the creatures and every effect are drawn on a
`<canvas>`, and every sound is synthesised at runtime with WebAudio. The one
picture in the whole game is the title logo (`img/logo.webp`, with a PNG
fallback).

It was also on YouTube Playables, Yandex Games and CrazyGames until 24 Nov 2026,
when the owner dropped the web portals to focus on the two apps: those keep the
version they have, and their code left the repo (it is in git history).

## Running it

Double-click `index.html`. That's it.

To serve it over a local web server instead:

```bash
python3 -m http.server 8000     # then open http://localhost:8000
```

Opened this way the game runs standalone: the Playables SDK is not present, so
the best score goes to `localStorage` instead of the cloud save, and the
platform pause and audio hooks are simply inactive.

## Five ways down

Freeride and Known Lines are on the title; the other three are behind
**More modes**.

**Time Rush** is the open hill against a clock: twenty seconds to start,
green-gold bubbles off the safe line give three back, and a crash costs
five seconds instead of the run. It keeps its own best, in metres.

**Avalanche** is the open hill with the snow coming down behind you, a
tenth faster than a clean rider. Deep snow and crashes cost lead; every
crystal ring knocks the snow back, by less as the hill hardens, so every
run ends (`test/avalanche.js`). Its own best, in metres.

**The Daily Line** is a marked line written fresh each day from the date,
the same for everyone on that day, with stars and a streak for finishing
on consecutive days. A whole year of dates is run through the same
reachability proof as the hand-written lines (`test/daily.js`).

The other two are below.

## Freeride and Known Lines

**Freeride** is the endless one: the hill is built as you ride it and it never
stops. Distance and points are the scoreboard.

**Known Lines** are fifteen routes that are written down rather than generated —
*First Light*, *The Narrows*, *Gap Teeth*, *Glass Run*, *Nightfall*, *The
Cornice*, *Canopy*, *Starfall*, *Geode*, *Neon Nights*, *Switchback*,
*Snowdrifts*, *Firewalk* and *Moonless*, each in a stretch of its own, and the
*Sakura Garden*, open to everyone. Every opening, boulder and crevasse is in `js/courses.js`, so the
run is the same on your fortieth attempt as on your first; you can learn a
line and have it stay learnt. Each has a finish, one to three stars, and
unlocks the next. They keep their own scoreboard, so a short course can never
spoil a freeride best.

A course is written as one token per row — `4*` is an opening left of centre
with fish through it, `6C|` a crevasse right of centre with a gate over the
ramp. Writing it by hand does not make it fair, so
`test/courses.js` replays every row of every course against the same
reachability proof the generator uses, rides each one to the finish, and
checks that two different random seeds produce an identical hill.

## First run

Someone who has never played is not shown a menu. They land in a short
tutorial line that teaches by playing it: the hill waits for the first
tap, then all but stops at the first two openings until they tap the way
through, and introduces each thing on the hill as it comes into view.
Nothing in it can end the run. It can be skipped at any time and replayed
from How to play; a save with runs in it never sees it unasked.

## The one control

The penguin slides down an ice chute on his belly and is **always** drifting to
one side. A tap sends him the other way. That is the whole game.

| Input | Action |
|---|---|
| tap or click anywhere | slide the other way |
| `Space`, `↑`, `W` | the same |
| `P` | pause |
| `Esc` | pause, or close the open menu |

## What's in it

- An **endless** run down a chute that winds between snow banks
- Pines and boulders to weave through, seen from directly overhead
- 🐟 fish to swallow (25), ✨ a golden fish off the safe line (150),
  🫧 a snow bubble that absorbs one crash, 💠 tongues of wind-polished blue
  ice that pay a bonus if you lean off the safe line to cross them
- 🕳️ **crevasses** that split the run from bank to bank. The only way over is
  the snow ramp sitting in that row's opening: hit it and you fly, clear of
  everything, until you land
- **nunataks** — spines of bare rock standing up through the ice and splitting
  the run in two for a few hundred metres. Both ways past are open and the
  spawner proves it; the tighter one is the one with the gold down it. It is
  the one thing on the hill you choose rather than dodge
- **deep snow**, which never kills you and only bogs you down — the game's
  one outcome that is neither fine nor fatal — and **meltwater geysers**,
  which while they are up throw you over whatever lies ahead (a ramp's
  length, landing safe), standing clear of the middle of an opening so
  riding round is always there too
- Three more things to pick up: a **cold draught** that runs the whole hill
  slow for three seconds, a **lens of clear ice** that lights up the next
  openings before you reach them, and a **ring of fish** that pulls every
  fish on the hill towards you
- 🛒 a **market**: fish are the currency, and eleven creatures to spend them
  on — four penguins, then a seal, an arctic hare, a snowy owl, a walrus, a
  narwhal, a reindeer and an orca, priced in a ladder so cost tracks worth.
  One worn at a time, each with a different way of earning. They are deliberately dark or
  strongly marked: the first pair of animals here were an arctic fox and a
  polar bear, and white on pale ice turned out to be unreadable no matter how
  they were drawn
- Ten stretches of hill that rotate every 520 m, cross-fading into each other
  rather than cutting: **Pine Forest**, **Rocky Pass**, **Arctic Shelf**,
  **Glacier** (he turns lazily — tap earlier), **Ashfall**, **Midwinter**,
  **Night Run** (the hill ahead fades into the dark), **Emberflow**,
  **Hollyfrost** and **Everwinter**
- The run gets harder the whole way down: faster, gaps narrower, rows closer
  together and more often doubled up
- Best score saved through the Playables cloud save (distance plus everything collected)
- 🏅 **24 trophies**, each paying out in fish — distance, catches, crevasses
  cleared, creatures owned. Progress is shown whether or not you have earned
  one, so a locked row still tells you how close you are
- A **settings** screen: sound, music, vibration, graphics (two lists: effects
  Auto, High, Medium, Low or Off; sharpness Auto, High, Medium or Low) and the language
- **English and Russian.** English is the fallback for every string. Baloo 2
  has no Cyrillic at all, so a subset of Nunito is embedded alongside it and
  `unicode-range` picks between them per glyph — an English player downloads
  nothing extra, and Russian never drops to whatever font the device happened
  to have. Russian declines its nouns after a number, so the readouts are
  written as labels (`рыба: 37`) rather than as counted phrases
- Music and sound effects, each with its own on/off toggle; every one of
  the fourteen stretches of hill has a tune of its own, written in
  `js/audio.js` as note names and checked by `test/music.js`
- Fills the screen at any shape, from 9:32 to 32:9. A fixed safe region of
  the world is guaranteed visible and the view then extends to the edges, so
  there is never a letterbox or pillarbox — and never a strip of screen that
  ignores your taps

## Layout

```
index.html        the screens (title, help, pause, run over)
css/font.css      Baloo 2, embedded as a data URI (no external requests)
css/style.css     all interface styling
js/i18n.js        every string, in English and Russian, and t()
js/i18n-ro.js     the Romanian (and i18n-es, i18n-pt, i18n-de: one file a language)
js/audio.js       sounds and music synthesised with WebAudio
img/logo.*        the title logo, WebP with a PNG fallback
js/biomes.js      the ten stretches of hill: palette, grip, fog, weather
js/skins.js       the creatures you can wear, and what each one does
js/courses.js     the marked runs, written out row by row
js/achievements.js the trophies and what each one pays
js/game.js        the engine: physics, spawning, collisions, the frame
js/creatures.js   the creatures drawn, their skins and the comic's pictures
js/props.js       the things on the hill drawn: trees, stones, finds, ramps, fish
js/effects.js     haze, snow, the ground, prints, the avalanche, light
js/hud.js         the score and readouts over the hill
js/ui.js          menus, saving, input, and the screens' shared parts
js/ui-*.js        one screen or window each: board, medals, profile, chests, tour,
                  gift, levels, comic, transfer, events, trophies
js/native.js      the apps' own part (Android and iPhone)
build-android.sh  builds www/ for both apps from an allowlist
test/             the checks, and the browser playtest
test.html         the performance test page (js/bench.js; not in the apps)
```

`README.md`, `GAME_SPEC.md`, `SYSTEMS.md`, `PLAYTEST.md`, `unlock.html`,
`test.html` and `test/` are not part of the game: `build-android.sh` copies
only the files on its list into `www/`.

## The Android app

The same game, packaged with [Capacitor](https://capacitorjs.com) so it runs
offline inside the app. `build-android.sh` builds `www/` from the files on
its list, plus `js/native.js` (the Android back button as the Esc key, haptics through the
native plugin, the status bar hidden, a run paused and the sound stopped
while the app is out of sight, rewarded ads, the Freeride board on Play
Games, Play's review card). The game code itself is unchanged.

Needs JDK 21 (Microsoft OpenJDK 21) and the Android SDK (platform 36,
build-tools 36). Android Studio's bundled Java is 25, which this Gradle
does not support yet — point `JAVA_HOME` at the JDK 21.

```bash
npm install
npm run android:sync                 # www/ + copy into android/
cd android && ./gradlew assembleDebug    # app/build/outputs/apk/debug/app-debug.apk ("Ice Dasher debug", installs beside the Play app)
cd android && ./gradlew bundleRelease    # app/build/outputs/bundle/release/app-release.aab
```

A release build is signed with the upload key named in
`android/keystore.properties`, which is git-ignored and points at a key kept
outside the repository. Without that file the release is left unsigned.
The application id is `com.veetalea.icedash`; it cannot change after the
first upload to Play.

## Checking it

```bash
./test/run.sh                   # all thirteen suites
./test/run.sh fork              # or one by name
node test/playtest.js           # the real page, in a real browser
```

The suites run the engine headless with the DOM stubbed out, each one
proving a property rather than pinning a number: that no row the spawner
lays down can be impossible, that a marked run is the same run twice, that
no skin can make the hill harsher, that both ways past a fork are open.
`test/playtest.js` is the other half — it starts Chrome, serves the real
page and walks it end to end on desktop and phone with real mouse and
touch events, failing on anything the page writes to the console.

## Looking at everything without earning it

Open `unlock.html` and press **Unlock everything**, then **Open the game**.
It writes the same saved game the real page reads: Chrome hands every
`file://` document the one `file://` origin, so a sibling page can seed it.
The page also draws all eleven creatures large, using the game's own painter,
so what you see there is exactly what appears on the hill.

`unlock.html?auto=all` does it without the click, if you want a bookmark.

## One control, whole screen

The tap is bound to the window, not to the drawing surface. That matters: the
build before this one sized the canvas to a fixed aspect and centred it, so on
a tall phone more than half the display — including where a thumb naturally
rests — silently swallowed every tap. Two pointers landing within 45 ms count
as one tap, or a two-finger press would flip the direction twice and appear to
do nothing.

The pause button sits bottom right. The top-right corner meant reaching
across the whole phone, and anywhere further in would sit under a resting
thumb and pause the run by accident — the whole screen steers.

## Nothing on the hill is man-made

The mountain is the only thing in the picture. There are no signs, no poles,
no flags, no painted markings, nothing anybody put there — every feature you
steer around or across is something the ice and the weather made: boulders,
pines, crevasses, ramps shoved up out of the glacier, tongues of blue ice
scoured smooth by the wind.

This is a design constraint, not a description. Two things have already had
to be rebuilt for it: the launch ramp lost its painted chevrons and its
moulded look and became a block of cleaved ice, and the bonus gates lost
their posts and pennants and became patches of polished blue ice. Anything
added later is held to the same line.

## What a skin may do

Every perk is allowed to make the hill **more** generous and never harsher:
a wider reach for fish, more shoals, a shield to start with, sharper turning,
longer air off a ramp. That is not a style guide, it is a safety rule with a
test behind it (`test/skinsafe.js`): each perk has to be declared,
the scaling ones have to point upward, and every skin is then run through the
reachability proof below. A "slippery" penguin with a score multiplier would
be rejected, because a wider swing turns openings the spawner already promised
into ones nobody can make.

## How the hill stays fair

The camera looks straight down, so world units and screen pixels are the same
thing: what the collision test measures is exactly what the player sees. There
is no perspective for the two to disagree about.

Rows of obstacles are laid down with one opening each. Before placing an
opening, the spawner works out how far sideways the penguin can actually get
before reaching that row — by simulating the turn from the worst state he can
be in, already drifting the wrong way at full tilt and tapping only now, on
the least grippy ice he will be standing on when he gets there. It then offsets
the opening by at most a fraction of that number, rising from 60% at the start
to 93% at full difficulty.

So the run can demand a near-perfect tap, but it can never demand an impossible
one. `test/mech.js` checks this by replaying every row a real run
produces; it also verifies that the drawn scene and the collision test agree to
within a millionth of a pixel, and that distance survived actually tracks skill.

A tall phone shows far more hill than a laptop does, which would otherwise hand
it several extra seconds of warning. Past a fixed budget of clearly readable
hill the distance hazes over: shapes still show through, but not sharply enough
to plan on, so the run asks about the same of everyone.
