# Game Spec

> Written from the existing project and the build log rather than a fresh
> discovery interview: Ice Dash was already built when the game-dev skill was
> first applied to it, so genre, platform, art and the genre-specific answers
> below are read off `README.md`, `PLAYABLES.md` and the code, not guessed.
> The scope line is the one thing that was asked and answered directly.

## Core loop

You slide on your belly down a winding ice chute, seen from directly
overhead. You are always drifting to one side; a tap sends you the other
way, and that is the whole control. Boulders, pines and crevasses leave one
opening per row, and the run is a chain of decisions about when to flip.
Fish on the way are the currency; the shop turns them into animals whose
perks change how you earn, and into spare lives. One crash ends the run
unless you are carrying a spare.

## Genre

One-tap endless slide, top-down. Second mode: six fixed, hand-written
courses with a finish line and stars.

## Platform target

Both, mobile-first. The game is built for YouTube Playables, so phone is the
primary target and the viewport fills any screen shape from 9:32 to 32:9
with no letterbox. Desktop adds keyboard (Space / Arrow Up / W to tap, P and
Esc to pause) on top of the same pointer control. Pause on mobile is a large
bottom-right button. Every finger that lands steers: a second finger once
meant pause, and fast play with both thumbs paused the run by accident
(taken out 18 Nov 2026).

**Yandex Games** — asked for by the user (October 2026): the same game,
uploaded to Yandex Games from `yandex/`. Only an adapter and a build of its
own; the game code is shared. Yandex requires monetisation, so that copy
alone shows a full-screen ad when leaving a run's results, at most once in
90 s.

**CrazyGames** — asked for by the user (October 2026): the same game from
`crazygames/`, with its own adapter and build. A midgame ad on leaving a
run's results (CrazyGames sets how often, and shows none in Basic Launch),
and a new player lands straight in the tutorial there, since CrazyGames
wants play within one click; the comic waits in the Market. After CrazyGames' first review (rejected on quality) that build alone also shows more hill ahead on a wide window, opens Freeride from the start, words the tutorial for mouse and keyboard on desktop, and does not pause on Esc (SYSTEMS.md row 121).

**Android app** — on Google Play (October 2026), the same game through
Capacitor. Asked for by the user after launch: rewarded ads only, never one
nobody asked for — a crash with no spare life can be walked back once a run
for a short ad, and the results can double a run's fish for one — and a
Freeride leaderboard on Google Play Games. Both live in `js/native.js` and
the app's own Play Games plugin; no other build shows either. The app also
asks for a Play review with Google's own card — only after a new best or a
first three stars, from the tenth run on, at most once a month, and never
with a question of its own before it.

## Art approach

Vector / flat shapes, drawn on `<canvas>` at runtime. No sprite sheets, no
audio files — every sound is synthesised with WebAudio. The one exception is
the title logo, a supplied raster image in `img/`.

## Scope

**Full small game, ship-ready.** Done means: the known open list is closed,
a full playtest has been run on both declared platforms with findings logged
in `PLAYTEST.md`, and the upload package is rebuilt and correct.

## Genre-specific answers

- **Control feel** — one tap flips the drift. Turn sharpness is per-biome
  (`grip`) and per-skin, and the spawner proves every row reachable against
  the *worst* case: already drifting the wrong way at full tilt, tapping
  now, on the least grippy ice at arrival.
- **Modes** — Freeride (generated, endless) and Known Lines (six written
  courses). Freeride is locked until First Light is finished, so a beginner
  learns the hill on a course that does not reshuffle.
- **Courses** — written one token per row in `js/courses.js`; every row is
  replayed against the same reachability proof the spawner uses. Stars are a
  share of the fish the course actually holds, counted as it is laid down.
- **Hazards** — boulders and pines (one opening per row), crevasses crossed
  by an ice ramp, snow bridges that cast a shadow over a cleared stretch,
  deep snow (never fatal: it costs pace, and pace is score), meltwater
  geysers (while up they throw him over what lies ahead, a ramp's length, landing safe as from any jump; never over the middle of an opening)
  and nunataks, spines of rock that split the run in two for a few hundred
  metres with both ways past open and proved.
- **Pickups** — fish (currency), golden fish, snow bubble (absorbs one
  crash, including a crevasse fall), frozen find (rare; cracked open after
  the run for fish, gold or a spare life), snow rush (six seconds of
  ploughing through anything), and three readable finds: a cold draught
  that slows the hill, a lens that lights up the openings ahead, and a call
  that bends every fish towards you.
- **Biomes** — ten stretches of hill, each with its own palette, weather and
  in one case its own grip. Six are tied one-to-one to a course so you know
  which line you are on from the first frame. Each has its own tune, synthesised like every other sound.
- **Economy** — fish buy eleven animals, priced in a ladder, each with a
  perk that changes how you earn, and spare lives at 250 fish (cap 5). A
  perk may only ever make the hill *more* forgiving; `test/skinsafe.js`
  holds a declared direction for each one and fails on any that does not.
- **Neon** — asked for by the user: a fourteenth stretch, a retrowave
  sunset frozen over — violet ice with a striped sun going down in it,
  scanlines, hot pink banks with cyan light along the edge, palms in place
  of pines — with a synthpop tune of its own and a marked line, Neon Nights.
- **Aurora** — asked for by the user: one creature that cannot be bought,
  given to whoever earns every trophy, shown as the prize at the top of
  Trophies. Trophy rewards are claimed by hand.
- **Extra lives** — a crash with a spare in hand offers a 3-2-1 revive from
  where you fell. Nothing is banked until the player chooses.
- **First-run tutorial** — added at the user's request: a brand-new player
  (no runs in the save) is dropped straight into a short written line that
  teaches by playing it. The hill holds still until the first tap, then
  slows almost to a stop at the first two openings until the player taps
  the right way (left, then right). After that each thing on the hill is
  introduced as it comes into view — fish, the golden fish, the bubble,
  blue ice, the snow bridge, the crevasse and its ramp — with its own icon
  and one line. Nothing in it can end the run: a crash puts you straight
  back on the hill without spending a life. It can be skipped at any
  moment, replayed from How to play, and ends on a "you're ready" card that
  leads into First Light. English and Russian, like every other string.
- **Time Rush** — asked for by the user: the open hill against a clock.
  Twenty seconds to start; clock bubbles (+3 s) sit off the safe line, so
  time is earned by leaning out for it. A crash costs five seconds instead
  of the run. The score is the distance; it has its own best.
- **Avalanche** — asked for by the user, picked from a list: the open hill
  with a wall of snow behind. It starts 70 m back and comes down 10% faster
  than the pace a clean rider holds, so riding clean only slows the loss;
  deep snow and crashes (which put you back on the hill, as in Time Rush)
  cost lead, and each crystal ring knocks the snow back 22 m at the top of
  the hill, 6 m at the bottom, banked up to 112 m. Clean riding with no
  ring is caught near 700 m; taking every ring, near 3–4 km. Distance is
  the score; it has its own best. The title holds Freeride and Known Lines;
  Daily Line, Time Rush and Avalanche are under More modes.
- **Daily Line** — a marked line written fresh each day from the date, the
  same for everyone on that day, with stars like the others and a streak
  for finishing on consecutive days.
- **Three more stretches** — Frozen Jungle, Cosmic Ice and Crystal Caves,
  each with a marked line of its own. Still nothing built: leaves, stars
  and crystal, all under ice.
- **Trophies** for the new modes, the new lines and the streak.
- **Languages** — English, Russian, Romanian, Spanish, Portuguese (Brazil) and German,
  picked from a window of flags in Settings; a device in any of them starts in it.
- **My profile** (1.3.3) — the player's card, big, in the colours of its
  frame: the avatar, a title with its icon, and up to three trophies worn
  as medals (bronze, silver or gold by what the trophy pays). Only what the
  player has is listed; frames are bought in the Market. The card goes up
  to the board with every change (the medals in bits an older build never
  reads), and a tap on a player there opens the same big card.
- **A free gift** (1.3.3) — beside the Market every twelve hours: fish
  (50–120), a golden fish or a life (fish when the lives are full), opened
  with a little scene. A round avatar between the logo and Freeride is the
  way into My profile.
- **A newer version** (1.3.3) — the apps read `version.json` (GitHub Pages)
  and say what is new, with a button to the store; a version marked `min`
  cannot be played on until updated. Published there only once a version
  is live in both stores.
- **The Dragon's egg** (1.3.4, until 31 Jan 2027) — feed it koi on the
  Sakura Garden line (Known Lines, open to all): the first 15 caught each
  day feed it, ten days and it hatches the **Dragon**, who spreads his wings
  every 1000 m and flies over everything for three seconds. His comic tells
  of an egg lost in a storm and saved by the player (their board name, or
  "you"). The Sakura Garden is also a stretch of its own, with its tune.
- **Upgrades** (1.3.4) — a third Market tab: each timed pickup (snowball,
  cold draught, twin fish, magnet, time bubble) lasts 10% longer a level,
  ten levels, 1 to 10 golden fish each.
- **A dearer Market** (1.3.4) — fish prices ×2.5, gold ×2 (lives stay 250),
  harder trophies; a spare life with all five carried is offered for sale.
- **Smooth at any refresh rate** (1.3.4) — the picture is painted at the
  moment it is shown, sixty even pictures a second above 100 Hz.
- **Medallions** (1.3.16) — parts of one kind, from the
  free gift, frozen finds and a rolling boulder broken by the snowball; six
  make a medallion of the player's choice, hung on one creature and moved
  between them, seen only in the menus (under the creature's picture in its
  window). The first is the **Magnet**: fish from 1.6× further, golden fish
  1.2×, the larger of it and the creature's own reach.

## Explicit non-goals

- **Nothing man-made in the game world.** A standing constraint from the
  user: no flags, banners, crates, signs or chevrons. The finish is an
  apron of glacier ice; the "loot box" is a nodule of ice with something
  frozen inside it.
  **One exception, by the user's choice (October 2026):** the find that pulls
  every fish towards you is a red-and-blue horseshoe magnet frozen in a block
  of ice. As a ring of little fish it read as nothing; a magnet says at once
  what it does. Nothing else man-made follows from it.
  **Second exception, by the user's choice (12 November 2026):** two of the
  three ramp kinds are made of planks, after pictures the user chose: a
  kicker of pale weathered boards laid up the slope, and a dark deck of old
  boards laid across. The third is a drift of snow. The bridges, geysers
  and everything else stay natural.
  **Third exception, by the user's choice (16 December 2026):** the Frozen
  Harbour, a stretch of its own (biomes.js, the sixteenth) and its marked
  line, Moorings. On its ice: icebergs, and crates, barrels, anchors and can
  buoys frozen into heaps of broken ice; on its banks ships held fast,
  a lighthouse, quays with their nets, pots and boats; gulls over it. They
  stay in the harbour: no other stretch gains anything built.
- No libraries, no build step, no bundler.
- No image or audio asset files beyond the title logo.
- No orientation lock, and no in-game master mute (Playables forbids both).
- No 3D, no engine.
