/* ===========================================================
   skins.js — the penguins you can wear, and what each one does
   -----------------------------------------------------------
   ONE rule governs every perk: it may only ever make the hill more
   generous, never harsher. Before it places a row, the spawner proves
   the opening is reachable using the biome's own grip and the top
   speed of the run. A perk that made turning worse — a "slippery"
   penguin, say — would quietly turn some of those rows into openings
   nobody can make. Perks that widen pickup range, add fish, or hand
   out a shield are all safe: they cannot invalidate that proof.

   Currency: one fish is one coin, except the first FIRST_CATCH of a
   run which are worth two. That is there for the player who dies
   early — a strong run collects about eighteen times as many fish as
   a first attempt, and without it the first skin is out of reach for
   the people who most want one.

   Prices (1.3.14, the owner, 14 Dec 2026): creatures for fish, every
   skin for golden fish. Simulated day by day for riders of 10 minutes to
   3 hours a day, from the engine's own measured income (fish ~3,800 an
   hour, golden fish ~44, plus trophies, tasks, gifts and finds): the
   first five creatures stay cheap (a new player buys the first in two
   minutes, ~15 things in the first hour), the rest climb steeply so
   that fish and golden fish run out at about the same time (at an hour
   a day, every creature by day ~61, everything by day ~79), not the
   creatures half way and fish left with nothing to buy.
   =========================================================== */

var FIRST_CATCH = 20;         // fish this early in a run pay double

var SKINS = [
  {
    id: 'snowcap', name: 'Snowcap', price: 0, currency: 'fish',
    blurb: 'The one you turned up in.',
    perkText: 'No bonus — the honest baseline.',
    perk: {},
    body: ['#48536e', '#262d3c', '#131820'],
    flipper: ['#54617d', '#2b3444', '#161c26'],
    trim: '#ff9f2e', trimEdge: 'rgba(180,90,10,.45)',
    shape: 'penguin', accent: null, accessory: null,
    eyeRing: true                      // an Adélie: the white ring round each eye
  },
  {
    id: 'mitten', name: 'Mitten', price: 200, currency: 'fish',
    blurb: 'Someone knitted him a scarf.',
    perkText: 'Hoovers up fish from much further away.',
    perk: { reach: 2.1 },
    body: ['#4d4654', '#2d2732', '#17131a'],
    flipper: ['#5b5364', '#322b39', '#1a1620'],
    trim: '#ffb13d', trimEdge: 'rgba(190,100,10,.45)',
    shape: 'penguin',
    accent: '#e0483c', accessory: 'scarf'
  },
  {
    /* Black back, white face, a beak far too big for him: the one sea bird
       that reads from straight above at this size. */
    id: 'puffin', name: 'Puffin', price: 2000, currency: 'fish',
    blurb: 'All beak, and in no hurry to explain it.',
    perkText: 'Shrugs off one missed fish without losing the run of catches.',
    perk: { comboKeep: 1 },
    body: ['#3a3f4c', '#1d212a', '#0c0e13'],
    flipper: ['#434956', '#22262f', '#101318'],
    trim: '#ff6a24', trimEdge: 'rgba(170,60,10,.5)',
    shape: 'penguin', accent: '#ff5a1f', accessory: 'puffin'
  },
  {
    id: 'seal', name: 'Seal', price: 2500, currency: 'fish',
    blurb: 'Spent her whole life under this ice.',
    perkText: 'Sniffs out the golden fish, far more of them.',
    perk: { goldRate: 2.4 },
    shape: 'seal',
    body: ['#95a3b1', '#647282', '#3d4a58'],
    flipper: ['#84929f', '#54616f', '#36414d'],
    mark: '#c9d4dd', nose: '#2a3138', outline: 'rgba(40,52,64,.45)',
    trim: '#8a98a6', trimEdge: 'rgba(60,70,80,.4)',
    accent: null, accessory: null
  },
  {
    /* Small and orange-brown with a dark stripe down the back: the summer
       coat, for the same reason as the hare's. */
    id: 'lemming', name: 'Lemming', price: 3000, currency: 'fish',
    blurb: 'Comes back every single day, whatever the hill does.',
    perkText: 'Every star on the Daily Line pays 25 fish more.',
    perk: { dailyStar: 25 },
    shape: 'lemming', cat: true, stub: true,
    body: ['#e8a868', '#b8702f', '#7a4318'],
    flipper: ['#d9975a', '#a5602c', '#6e3b18'],
    stripe: '#4a2a14',
    mark: '#f4dcc0', nose: '#2a1a10', outline: 'rgba(70,40,20,.45)',
    trim: '#e8a868', trimEdge: 'rgba(90,50,20,.4)',
    accent: null, accessory: null
  },
  {
    /* Dark shaggy brown with pale horns, built low and wide: deep snow is
       where a musk ox lives, not something it wades through. */
    id: 'muskox', name: 'Musk Ox', price: 3750, currency: 'fish',
    blurb: 'Deep snow is just the floor to him.',
    perkText: 'Deep snow does not slow him down at all.',
    perk: { bogImmune: 1 },
    shape: 'reindeer', horns: true, feet: 'muskox',
    bodyTop: '#6e5440',
    body: ['#5b4130', '#3a291e', '#22170f'],
    flipper: ['#4d3727', '#30221a', '#1d140e'],
    mark: '#cbb79a', nose: '#1a120c', outline: 'rgba(30,20,12,.85)',
    paw: '#2c2018', pawDark: '#1d150f', claw: '#140e0a',
    antler: '#efe4cc',
    trim: '#5b4130', trimEdge: 'rgba(30,20,12,.45)',
    accent: null, accessory: null
  },
  {
    id: 'bubbles', name: 'Bubbles', price: 4500, currency: 'fish',
    blurb: 'Never leaves home unwrapped.',
    perkText: 'Starts every run already inside a bubble.',
    perk: { startShield: 1 },
    body: ['#4d7183', '#274751', '#13262d'],
    flipper: ['#587e91', '#2c4f5a', '#152a32'],
    trim: '#ffd08a', trimEdge: 'rgba(180,120,50,.45)',
    shape: 'penguin',
    accent: '#9fe8ff', accessory: 'glow'
  },
  {
    /* Warm brown with a pale face, flat on her back on the water usually;
       on the ice she simply never wastes a moment. */
    id: 'otter', name: 'Sea Otter', price: 5500, currency: 'fish',
    blurb: 'Always knows exactly how long she has left.',
    perkText: 'Time bubbles give her four seconds instead of three.',
    perk: { clockGain: 1.34 },
    shape: 'seal',
    body: ['#a8764e', '#76492b', '#4a2b17'],
    flipper: ['#966443', '#663e25', '#3f2615'],
    mark: '#e8d6bc', nose: '#20140c', outline: 'rgba(50,30,16,.5)',
    trim: '#9a6a46', trimEdge: 'rgba(60,36,20,.4)',
    accent: null, paws: '#3a2414',
    accessory: null
  },
  {
    /* A perk nobody else has: it changes the SHAPE of a run rather than one
       interaction in it. The gentler the ramp, the longer the hill stays
       readable — which is exactly what a beginner is short of. */
    id: 'hare', name: 'Arctic Hare', price: 6500, currency: 'fish',
    blurb: 'Paces herself. The hill never gets away from her.',
    perkText: 'The run speeds up far more gently.',
    perk: { slowRamp: 0.72 },
    shape: 'hare',
    /* Her summer coat, not her winter one. A white hare on pale ice is the
       mistake this game already made once with an arctic fox and a polar
       bear: no amount of drawing rescued them. Taupe reads from the top of
       the screen, and the white muzzle and black ear tips do the rest. */
    body: ['#f0e9df', '#c0b1a0', '#8f8070'],
    flipper: ['#e6ded3', '#c2b4a4', '#8d7e6e'],
    mark: '#f7f2ea', nose: '#2b3139', outline: 'rgba(72,62,52,.45)',
    trim: '#e8f1f9', trimEdge: 'rgba(90,110,130,.35)',
    accent: null, accessory: null
  },
  {
    /* Grey, not white, with dark rosettes and a tail as long as she is:
       the pale cat on pale ice would have been the fox all over again. */
    id: 'leopard', name: 'Snow Leopard', price: 8000, currency: 'fish',
    blurb: 'Lives on the edge of things, and likes it there.',
    perkText: 'Close calls score double points, and count from further away.',
    perk: { closeBonus: 2, closeWide: 3 },
    shape: 'leopard', cat: true,
    body: ['#c4c8cf', '#8f969f', '#5f6670'],
    flipper: ['#b4b9c1', '#858c96', '#59606a'],
    spot: '#2c3038',
    mark: '#e6e8ec', nose: '#3a2e2e', outline: 'rgba(40,44,52,.55)',
    trim: '#c4c8cf', trimEdge: 'rgba(60,66,76,.4)',
    accent: null, accessory: null
  },
  {
    id: 'compass', name: 'Compass', price: 10000, currency: 'fish',
    blurb: 'Knows where the shoals are.',
    perkText: 'Finds far more shoals, and bigger ones.',
    perk: { shoal: 1.6 },
    body: ['#415d76', '#24384a', '#111f29'],
    flipper: ['#4d6b85', '#284057', '#13222c'],
    trim: '#ffc247', trimEdge: 'rgba(185,120,20,.45)',
    shape: 'penguin',
    accent: '#f0b429', accessory: 'cap'
  },
  {
    id: 'owl', name: 'Snowy Owl', price: 12500, currency: 'fish',
    blurb: 'Sees the line before the line is there.',
    perkText: 'Always knows where the next opening is.',
    perk: { foresight: 1 },
    shape: 'owl',
    /* He stays white, which is what a snowy owl is — so the barring has to
       do the reading for him. Pale grey bars on a pale body left a blank
       oval on the ice; slate ones break the silhouette up, and the wings
       are a clear step darker than the back. */
    body: ['#f7fbff', '#dde7f1', '#aabbcd'],
    flipper: ['#c7d4e1', '#9fb1c4', '#73879b'],
    mark: '#54657a', nose: '#39414b', outline: 'rgba(52,66,82,.55)',
    trim: '#eaf2fa', trimEdge: 'rgba(90,110,130,.35)',
    accent: '#f2b733', accessory: null
  },
  {
    id: 'walrus', name: 'Walrus', price: 15000, currency: 'fish',
    blurb: 'Goes through things, not round them.',
    perkText: 'Reads the crystal rings — they open wider for him, and pay triple.',
    perk: { gateBonus: 3, gateWide: 1.55 },
    shape: 'walrus',
    body: ['#b07e66', '#824f3d', '#512f23'],
    flipper: ['#9c6a52', '#6e4433', '#452720'],
    mark: '#d8ad93', nose: '#3a2019', outline: 'rgba(52,28,20,.45)',
    trim: '#a9765f', trimEdge: 'rgba(70,40,30,.4)',
    accent: null, accessory: null
  },
  {
    /* Same lesson the walrus taught: make the risky thing less risky, not
       just better paid. The ramp over a crevasse is simply wider for him. */
    id: 'narwhal', name: 'Narwhal', price: 18000, currency: 'fish',
    blurb: 'Knows every hole in this ice, and how to clear it.',
    perkText: 'Crevasses come often on his hill, and a wide ramp waits on most of them.',
    perk: { rampWide: 1.6, rampShare: 0.7, crevMore: 0.06 },
    shape: 'orca',
    /* grey above with dark blotches across the back (`mottle`), the way a
       narwhal really is, rather than a pale orca */
    body: ['#d7e0ea', '#a5b5c7', '#76889d'], mottle: '#3e4b59',
    flipper: ['#d4dfeb', '#a7b8cb', '#7a8ca2'],
    mark: '#e8f0f8', nose: '#2f3842', outline: 'rgba(45,58,72,.45)',
    trim: '#aebfd2', trimEdge: 'rgba(70,88,106,.4)',
    accent: '#f0e6d2', accessory: 'tusk'
  },
  {
    id: 'reindeer', name: 'Reindeer', price: 21000, currency: 'fish',
    blurb: 'Knows every inch of this hill.',
    perkText: 'Sure-footed — tucks in tight, and the glacier cannot swing him wide.',
    /* The grip alone was worth nothing, and measurably so: the spawner
       already sizes every row against the grip of the stretch it sits on,
       so a glacier row is reachable at 0.62 and turning faster buys no
       ground (-0.8 standard errors over 70 runs held on the glacier).
       `slim` is the part that pays — it is the dearest skin on the fish
       ladder and it has to be worth the climb. */
    perk: { grip: 1.62, slim: 0.78 },
    shape: 'reindeer',
    body: ['#a07a57', '#6d4e36', '#432f20'],
    flipper: ['#8d6a4a', '#5a402c', '#382718'],
    mark: '#e0cfb6', nose: '#2c221a', outline: 'rgba(56,40,28,.85)',
    paw: '#4a3526', pawDark: '#33241a', claw: '#2a1e15',
    antler: '#cbb694',
    trim: '#a07a57', trimEdge: 'rgba(60,42,28,.45)',
    accent: null, accessory: null
  },
  {
    /* The largest penguin there is, black with a blaze of gold at the neck.
       Gold-priced, like the orca, until 1.3.14: creatures are for fish and
       every skin for golden fish since (the owner, 14 Dec 2026). */
    id: 'emperor', name: 'Emperor Penguin', price: 24000, currency: 'fish',
    blurb: 'Starts every run as if he had already been at it a while.',
    perkText: 'His points combo starts at x2 and never drops below it.',
    perk: { comboStart: 10, comboFloor: 10 },
    body: ['#3c4558', '#1e2430', '#0d1017'],
    flipper: ['#465065', '#242b38', '#11151d'],
    trim: '#f5a524', trimEdge: 'rgba(170,100,10,.5)',
    shape: 'penguin', accent: '#f5b82e', beakStripe: '#ff8a3d',
    accessory: 'collar'
  },
  {
    id: 'orca', name: 'Orca', price: 27000, currency: 'fish',
    blurb: 'Should not be up here at all, and does not care.',
    perkText: 'Hits a ramp so hard she clears half the hill — and starts shielded.',
    perk: { rampBoost: 1.8, startShield: 1 },
    shape: 'orca',
    body: ['#2b3340', '#161b23', '#080b10'],
    flipper: ['#242b36', '#12161d', '#070a0e'],
    mark: '#f2f7fb', nose: '#05070a', outline: 'rgba(6,9,14,.9)',
    paw: '#12161d', pawDark: '#080b10',
    trim: '#1b212a', trimEdge: 'rgba(4,6,10,.5)',
    accent: null, accessory: null
  },
  {
    /* Not for sale at any price: she comes to whoever has earned every
       trophy on the board. Indigo with the northern lights across her back
       and a crown of ice crystals — the one creature nobody can buy, so
       the one you notice on somebody else's screen. Her perk is two that
       are already proved safe, together. */
    id: 'aurora', name: 'Aurora', price: 0, currency: 'trophy',
    blurb: 'Only the ones who did everything have seen her.',
    perkText: 'Starts every run in a bubble and draws fish in from far away.',
    perk: { reach: 1.8, startShield: 1 },
    body: ['#4a4fb0', '#2a2c78', '#14163f'],
    flipper: ['#3d7fa8', '#24547a', '#122f47'],
    trim: '#8ff3ff', trimEdge: 'rgba(40,140,170,.5)',
    shape: 'penguin', accent: '#c9f6ff', accessory: 'aurora'
  },
  {
    /* The dragon (1.3.4, the owner's Japanese event): not sold. He hatches
       from the egg a player feeds with koi for ten days (events.js). Red
       and gold, horns and whiskers, and wings he opens every kilometre to
       fly over the whole hill for three seconds: a perk nobody else has. */
    id: 'dragon', name: 'Dragon', price: 0, currency: 'event',
    blurb: 'Hatched from an egg you fed for ten days.',
    perkText: 'Every 1000 m he spreads his wings and flies over everything for three seconds.',
    perk: { soar: 1 },
    shape: 'dragon',
    body: ['#d23a2c', '#8e1a12', '#3e0805'],
    flipper: ['#e04236', '#a82219', '#6a110c'],
    spot: '#ffc93a',
    mark: '#e0b070', nose: '#5a1a10', outline: 'rgba(30,4,2,.85)',
    trim: '#ffcf3a', trimEdge: 'rgba(150,90,10,.5)',
    accent: '#ffcf3a', accessory: 'dragon'
  },
  /* ---- five more (1.3.8, the owner, 1 Dec 2026) ----
     At the END of the list, as profileCode wants (the Market sorts by
     price anyway): fish-priced, past the reindeer. */
  {
    id: 'husky', name: 'Husky', price: 30000, currency: 'fish',
    /* A sled dog: bred to run for hours in a blizzard. */
    blurb: 'Born to run in harness all day, through any storm.',
    perkText: 'In Avalanche the snow gains on him far more slowly.',
    perk: { avSlow: 0.65 },
    shape: 'husky',
    body: ['#7d8794', '#4a525d', '#262b33'],
    legs: '#d9e0e7', paw: '#eef2f6',
    flipper: ['#d9e0e7', '#b3bdc8', '#7d8895'],
    mark: '#f1f4f7', nose: '#14171b', outline: 'rgba(18,22,28,.82)',
    trim: '#4a525d', trimEdge: 'rgba(20,24,30,.45)',
    accent: null, accessory: null
  },
  {
    id: 'wolverine', name: 'Wolverine', price: 34000, currency: 'fish',
    /* The wolverine smells food under metres of snow and digs it out. */
    blurb: 'Can smell a meal under six feet of snow, and dig it out.',
    perkText: 'Her nose finds far more ice cubes with something frozen inside.',
    perk: { findRate: 2 },
    shape: 'wolverine',
    body: ['#5e4738', '#3b2b21', '#1d1410'],
    flipper: ['#3b2b21', '#2a1e17', '#17100c'],
    mark: '#cfa86c', brow: 'rgba(198,182,160,.85)', nose: '#100a08', outline: 'rgba(18,10,6,.86)',
    paw: '#241912', claw: '#eadfc8',
    trim: '#3b2b21', trimEdge: 'rgba(20,12,8,.45)',
    accent: null, accessory: null
  },
  {
    id: 'monkey', name: 'Snow Monkey', price: 38000, currency: 'fish',
    /* Japan's snow monkeys sit out the winter in the hot springs. */
    blurb: 'Spends the winter in the hot springs, and loves warm water.',
    perkText: 'Geysers spring up right in her path, stay up twice as long and throw her further.',
    perk: { geyserLong: 2, geyserWide: 1.4, geyserMore: 0.12, geyserFar: 1.4 },
    shape: 'monkey',
    body: ['#b5a797', '#877767', '#58493d'],
    flipper: ['#8d7d6d', '#66574a', '#40352c'],
    face: '#d9575c', paw: '#5c4c42',
    mark: '#dccfc1', nose: '#6a2e30', outline: 'rgba(48,38,30,.72)',
    trim: '#877767', trimEdge: 'rgba(48,38,30,.45)',
    accent: null, accessory: null
  },
  {
    id: 'raven', name: 'Raven', price: 42000, currency: 'fish',
    /* A bird: there is no hole in the ice he can fall into. */
    blurb: 'A crack in the ice is nothing to a bird.',
    perkText: 'Never falls into a crevasse: he glides over it.',
    perk: { glide: 1 },
    shape: 'raven',
    body: ['#3d4352', '#1c2029', '#0a0c11'],
    flipper: ['#2a2f3a', '#161a21', '#07080b'],
    sheen: 'rgba(120,138,220,.42)',
    mark: '#5d6fa8', nose: '#16181d', outline: 'rgba(4,6,10,.85)',
    trim: '#1c2029', trimEdge: 'rgba(4,6,10,.45)',
    accent: null, accessory: null
  },
  {
    id: 'bear', name: 'Polar Bear', price: 46000, currency: 'fish',
    /* On thin sea ice a polar bear spreads his weight and walks on. */
    blurb: 'Walks on ice that would not hold anyone else.',
    perkText: 'Crevasses come often on his hill, and a wide bridge of ice waits on most of them.',
    perk: { spanWide: 1.7, spanShare: 0.7, crevMore: 0.06 },
    shape: 'bear', heavyLine: true,
    body: ['#fffaf0', '#ebe2cd', '#c3b69b'],
    legs: '#e6dcc6', paw: '#f6f0e2',
    flipper: ['#f4ecdb', '#ddd2bb', '#b3a68b'],
    mark: '#fffdf6', nose: '#15171b', claw: '#3b3631', outline: 'rgba(56,62,78,.86)',
    trim: '#ebe2cd', trimEdge: 'rgba(90,96,110,.4)',
    accent: null, accessory: null
  },
  {
    id: 'mammoth', name: 'Woolly Mammoth', price: 0, currency: 'event', event: 'thaw2027',
    /* The owner, 2 Dec 2026. Six tonnes of him: a boulder in his way
       breaks, and never a pine. Not sold: he is frozen in the ice of the
       Thaw (events.js, February 2027), and the suns of Freeride free him. */
    blurb: 'Back from the Ice Age, and a boulder will not stop him.',
    perkText: 'Smashes through boulders, and finds fish in every one.',
    perk: { smash: 1 },
    shape: 'mammoth',
    /* ginger, and drawn as a cartoon of our own (the owner, 2 Dec 2026) */
    body: ['#cf9056', '#9a6236', '#5a341a'],
    legs: '#6e4426', paw: '#4c3220',
    flipper: ['#9a6236', '#744624', '#442610'],
    mark: '#ecc28e', nose: '#2e1c12', claw: '#efe4cc', tusk: '#f6eedc', outline: 'rgba(44,20,6,.9)',
    trim: '#9a6236', trimEdge: 'rgba(44,20,6,.45)',
    accent: null, accessory: null
  },
  {
    /* The arctic fox (1.3.16 or after; the owner chose him and his perk on
       15 Dec 2026). Priced by the creature rules (CLAUDE.md): past the bear
       by the last step. In his winter coat, white, the owner's pick of three
       (16 Dec 2026), knowing the first fox of the game was taken out for
       being white: the heavy slate outline and the blue-grey shade down
       every side the sun is not on do the reading, as the bear's do. */
    id: 'fox', name: 'Arctic Fox', price: 20000, currency: 'fish',
    blurb: 'Quick ears, quicker feet.',
    perkText: 'Just before a crash, time slows for a moment.',
    perk: { reflex: 1 },
    shape: 'fox',
    body: ['#ffffff', '#e6ecf2', '#b2bfcd'],
    legs: '#c8d3de', paw: '#edf2f7',
    flipper: ['#e6ecf2', '#c8d3de', '#9aa8b8'],
    mark: 'rgba(255,255,255,.95)', tip: '#d8e1ea', nose: '#121418', eye: '#c8963a', outline: 'rgba(36,48,66,.9)',
    cream: 'rgba(246,234,210,.6)', earTip: 'rgba(150,164,184,.7)',
    trim: '#b2bfcd', trimEdge: 'rgba(36,48,66,.45)',
    accent: null, accessory: null
  },
  {
    /* The pika (18 Dec 2026, the owner: a new creature for new players,
       cheap enough to buy and pick right after the tutorial, so the
       creatures already priced are left as they are). Free, so every new
       player can take him (the owner, 18 Dec 2026: "il punem gratis"), and
       his explorer skin comes with him. His perk, the owner's pick of two:
       the first fish of every run pay three, not two (FIRST_CATCH). His
       levels are priced from LV_BASE, by what the perk gives. On the hill he
       is drawn bigger (`hill`). */
    id: 'pika', name: 'Pika', price: 0, currency: 'fish', starter: true,
    blurb: 'Small, round and always first out of the burrow.',
    perkText: 'The first fish of every run pay triple.',
    perk: { tripleFirst: 20 }, shape: 'pika', cat: true,
    /* drawn as big as a pika is, he was a speck on the hill (the owner,
       18 Dec 2026: "parca este prea mic pe banda"): on the hill only, and
       only his picture; what he hits is everyone's */
    hill: 1.35,
    body: ['#c9b39a', '#9a836c', '#665242'], flipper: ['#b09a82', '#8a745e', '#5e4a3a'],
    paw: '#d6c4ae', mark: '#ece0ce', snout: 'rgba(236,224,206,.85)', earRim: '#f2e8d8', earIn: 'rgba(150,118,104,.95)',
    nose: '#2b201a', whisker: 'rgba(34,24,16,.72)', outline: 'rgba(56,40,28,.55)', trim: '#9a836c', trimEdge: 'rgba(70,50,30,.4)', accent: null, accessory: null
  }
];

/* The trophy creature is given, not bought: every trophy earned opens her. */
function trophySkinOpen(save) {
  for (var i = 0; i < ACHIEVEMENTS.length; i++)
    if (save.ach.indexOf(ACHIEVEMENTS[i].id) < 0) return false;
  return true;
}

var SKIN_BY_ID = {};
for (var _s = 0; _s < SKINS.length; _s++) SKIN_BY_ID[SKINS[_s].id] = SKINS[_s];

function skinById(id) { return SKIN_BY_ID[id] || SKINS[0]; }

/* ---- every creature grows, ten levels (1.3.14) ----
   The owner (14 Dec 2026): "putem face cumva upgrade pentru fiecare
   creatura?", "5 sau 10 niveluri", "upgrade-urile intradevar sa fie
   simtite pentru utilizator". Level 1 is the creature as bought, exactly
   as it was; level 10 is about half as strong again in its own thing, and
   every level changes something you can read in its window. A pair is a
   straight line from level 1 to level 10; ten numbers are the levels one
   by one (whole numbers, and the steps where something new comes: the
   bubble that comes back at 5, the puffin's second and third forgiveness).
   Paid in fish: the nine steps together cost about 60% of the creature's
   price (LV_SHARE), so fish have somewhere to go once everything is
   bought (the 18 days at an hour a day with nothing to buy are gone) and
   a favourite or two is a long goal, while owning it all takes some two
   weeks more at an hour a day, not six (the simulation, 14 Dec 2026: day
   96 against 79; at the creature's whole price, day 119).
   Only what a perk did before grows: a hill more forgiving, never one
   with a row that cannot be got through. The keys new here are read in
   game.js (fishPay in ui.js): fishPay, goldReach, comboEvery, bogScore,
   grace, shieldBack, shieldAfter, sightRows, sightAlpha, soarLen,
   glideLen, smashMore. */
var LV_MAX = 10;
var LEVELS = {
  /* the one with nothing: a little more for every fish, +2% a level */
  snowcap:   { fishPay: [1, 1.18] },
  /* her reach is for blue fish (30 Nov 2026); from level 5 a little of it
     reaches golden fish too, to 1.3x at 10, under Seal's 1.4x and with none
     of Seal's extra golden fish (the owner, 14 Dec 2026, of the two ways
     to make her levels felt: "go 2") */
  mitten:    { reach: [2.1, 2.8], goldReach: [1, 1, 1, 1, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3] },
  /* the token comes back sooner; a second at 5, a third at 10 */
  puffin:    { comboEvery: [10, 9, 8, 7, 7, 6, 5, 4, 3, 3], comboKeep: [1, 1, 1, 1, 2, 2, 2, 2, 2, 3] },
  /* a little more gold, not a lot (it buys the skins); and the golden fish
     come to her from further off, which is where it is felt */
  /* golden fish come to her from 1.4x out at 10; 1.8x made 360 an hour of
     a casual rider's against 104 at level 1, for 2,700 fish of levels
     (levelrates, 14 Dec 2026) */
  seal:      { goldRate: [2.4, 2.8], goldReach: [1, 1.4] },
  lemming:   { dailyStar: [25, 31, 36, 42, 47, 53, 58, 64, 69, 75] },
  /* he ploughs deep snow untouched, and from level 2 it scores for him */
  muskox:    { bogScore: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45] },
  /* a longer moment of safety after the bubble bursts; from 5 the bubble
     comes back once, from 10 twice, sooner with each level */
  bubbles:   { grace: [1, 2], shieldBack: [0, 0, 0, 0, 1, 1, 1, 1, 1, 2],
               shieldAfter: [0, 0, 0, 0, 4000, 3600, 3200, 2800, 2400, 2000] },
  otter:     { clockGain: [1.34, 2] },
  hare:      { slowRamp: [0.72, 0.55] },
  leopard:   { closeBonus: [2, 4], closeWide: [3, 3.6] },
  compass:   { shoal: [1.6, 2.2] },
  /* the line through the openings, further ahead and plainer */
  owl:       { sightRows: [3, 3, 4, 4, 5, 5, 5, 6, 6, 6], sightAlpha: [0.42, 0.9],
               /* from level 5 the fish on the way are ringed in its light */
               sightFish: [0, 0, 0, 0, 1, 1, 1, 1, 1, 1] },
  walrus:    { gateBonus: [3, 5], gateWide: [1.55, 1.8] },
  /* The nine the bot barely felt (15 Dec 2026), made to be felt (the
     owner, the same day: "da, goooooo"): each in its own thing, only more
     forgiving, and the levels in something that shows in a run. */
  /* his ramp on more of the crevasses, every one at 10 */
  narwhal:   { rampWide: [1.6, 2.2], rampShare: [0.7, 1], crevMore: [0.06, 0.14] },
  /* and from level 5 he glances off the edge of a pine or a boulder: the
     outer share of a hit that is only a touch */
  reindeer:  { grip: [1.62, 2.2], slim: [0.78, 0.6], graze: [0, 0, 0, 0, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4] },
  /* 10 is x2 and 20 is x3, the most there is: x3 sooner each level */
  emperor:   { comboStart: [10, 11, 12, 13, 14, 16, 17, 18, 19, 20],
  /* and a miss leaves him there, not at nothing: x3 for good at 10 */
               comboFloor: [10, 11, 12, 13, 14, 15, 16, 17, 18, 20] },
  /* two bubbles at the start from level 5 */
  orca:      { rampBoost: [1.8, 2.3], startShield: [1, 1, 1, 1, 2, 2, 2, 2, 2, 2] },
  aurora:    { reach: [1.8, 2.4] },
  /* three seconds in the air, five at the top */
  dragon:    { soarLen: [180, 193, 207, 220, 233, 247, 260, 273, 287, 300] },
  husky:     { avSlow: [0.65, 0.4] },
  wolverine: { findRate: [2, 2.6] },
  /* a geyser in the opening on one row in eight, nearly one in three at 10 */
  monkey:    { geyserLong: [2, 2.6], geyserWide: [1.4, 1.7], geyserMore: [0.12, 0.3],
  /* and each throws her further */
               geyserFar: [1.4, 2] },
  /* from level 5 over the spine of rock too, twice a minute at first, five
     times at 10 */
  raven:     { glideLen: [1, 1.35], spineGlide: [0, 0, 0, 0, 2, 2.4, 2.9, 3.5, 4.2, 5] },
  /* his span wider, on more of the crevasses (every one at 10: where a
     ramp was left him, it was the ramp that took him, 10 falls in 60 runs
     against 3 with his span on all), and more crevasses on his hill */
  bear:      { spanWide: [1.7, 2.6], spanShare: [0.7, 1], crevMore: [0.06, 0.18] },
  /* from level 5 the smaller pines go down too: a share of a pine's sizes,
     the smallest first, three quarters of them at 10 */
  mammoth:   { smashMore: [0, 0.5], smashTree: [0, 0, 0, 0, 0.35, 0.42, 0.5, 0.58, 0.66, 0.75] },
  /* the arctic fox's moment deeper (the hill to 40% of its pace, to 25%
     at 10), and ready again sooner (5 s after it came, 2.5 s at 10) */
  fox:       { reflexSlow: [0.4, 0.25], reflexEvery: [300, 285, 270, 250, 230, 210, 195, 180, 165, 150] },
  /* the pika's triple fish last longer: the first 20 of a run, 35 at 10 */
  pika:      { tripleFirst: [20, 22, 23, 25, 27, 28, 30, 32, 33, 35] }
};
/* what each of the nine steps costs, as a share of the creature's price
   (0.6 in all, each dearer than the one before) */
var LV_SHARE = [0.036, 0.042, 0.048, 0.054, 0.066, 0.072, 0.084, 0.096, 0.102];
/* the ones not sold for fish are priced as if they were */
/* the pika is free, but his levels are priced by what his perk gives at
   level 10 (1.62x Snowcap's fish, past the Compass's 1.45x): as a 25,000
   creature, so a player who has the others does not ride him to the top
   for next to nothing (18 Dec 2026) */
var LV_BASE = { snowcap: 3000, aurora: 30000, dragon: 30000, mammoth: 30000, pika: 25000 };

function lvOf(save, id) {
  var n = save && save.lv ? parseInt(save.lv[id], 10) || 1 : 1;
  return Math.max(1, Math.min(LV_MAX, n));
}
/* fish to go from level lv-1 to lv (2..10) */
function lvCost(id, lv) {
  var s = skinById(id), base = LV_BASE[id] || (s.currency === 'fish' ? s.price : 30000);
  return Math.max(300, Math.round(base * LV_SHARE[lv - 2] / 50) * 50);
}
/* the creature's perk at a level: its own, with what grows set to that level */
function perkAt(id, lv) {
  var s = skinById(id), base = s.perk || {}, L = LEVELS[s.id], o = {}, k;
  for (k in base) o[k] = base[k];
  if (!L) return o;
  lv = Math.max(1, Math.min(LV_MAX, lv | 0 || 1));
  for (k in L) {
    var g = L[k];
    o[k] = g.length === LV_MAX ? g[lv - 1]
         : Math.round((g[0] + (g[1] - g[0]) * (lv - 1) / (LV_MAX - 1)) * 1000) / 1000;
  }
  return o;
}

/* The lemming's perk, here rather than in the UI so a test can read it:
   fish paid on top for each star of a finished Daily Line. */
function dailyStarPay(skinId, stars, finished, lv) {
  var per = perkAt(skinId, lv || 1).dailyStar || 0;
  return finished ? per * (stars || 0) : 0;
}

/* What a run's catch is worth in the shop. */
function coinsFor(fishCount) {
  var doubled = Math.min(fishCount, FIRST_CATCH);
  return doubled * 2 + Math.max(0, fishCount - FIRST_CATCH);
}

/* ---- each creature's own skin, and the profile (1.3.0) ----
   Asked for by the owner (17 Nov 2026): one skin for every creature, a
   whole new character of its own (a zombie penguin, Father Christmas
   riding the reindeer), bought in the creature's window in the Market,
   and a profile for every player on the leaderboard with things to make
   it your own. All of it is paint: nothing here touches a perk or the
   hill. A skin is bought for its own creature, which has to be owned
   first, and worn by it (save.alts.on). Frames are bought; titles are won
   with a trophy, never bought. The painters are in game.js (ALT_PAINT),
   the frames in style.css (.pf-<id>).

   THE ORDER OF EVERY LIST BELOW IS PART OF THE SAVE AND OF THE BOARD:
   a player's card travels with the score as indexes into these lists
   (profileCode). Only ever add at the end. */
var ALT_SKINS = [
  /* Every skin is for golden fish since 1.3.14 (the owner, 14 Dec 2026:
     creatures for fish, their skins for golden fish), and dearer: a good
     run of half an hour brought in 30-60 golden fish and bought several
     skins at once (the owner). Golden fish come at about 53 an hour of
     play whoever rides (a better rider rides longer, not richer), so the
     prices are hours: the first three a quarter to half an hour, so a new
     player has some soon (the owner: "skinuri usor de cumparat pentru
     unele creaturi de la inceput"), then up to some eight hours each. */
  { id: 'zombie',    of: 'snowcap',  price: 15,     currency: 'gold' },
  { id: 'elf',       of: 'mitten',   price: 20,     currency: 'gold' },
  { id: 'pirate',    of: 'puffin',   price: 30,     currency: 'gold' },
  { id: 'circus',    of: 'seal',     price: 45,     currency: 'gold' },
  { id: 'miner',     of: 'lemming',  price: 60,     currency: 'gold' },
  { id: 'viking',    of: 'muskox',   price: 75,     currency: 'gold' },
  { id: 'astro',     of: 'bubbles',  price: 90,     currency: 'gold' },
  { id: 'lifeguard', of: 'otter',    price: 105,     currency: 'gold' },
  { id: 'magic',     of: 'hare',     price: 120,     currency: 'gold' },
  { id: 'ninja',     of: 'leopard',  price: 140,     currency: 'gold' },
  { id: 'captain',   of: 'compass',  price: 160,     currency: 'gold' },
  { id: 'wizard',    of: 'owl',      price: 180,     currency: 'gold' },
  { id: 'gent',      of: 'walrus',   price: 200,    currency: 'gold' },
  { id: 'unicorn',   of: 'narwhal',  price: 225,    currency: 'gold' },
  { id: 'santa',     of: 'reindeer', price: 250,    currency: 'gold' },
  { id: 'king',      of: 'emperor',  price: 275,    currency: 'gold' },
  { id: 'robot',     of: 'orca',     price: 300,   currency: 'gold' },
  { id: 'galaxy',    of: 'aurora',   price: 330,   currency: 'gold' },
  /* 1.3.14: the five of 1.3.8 (the owner chose the themes, 14 Dec 2026),
     the dearest, a little above santa..galaxy (the owner, 14 Dec 2026) */
  { id: 'aviator',    of: 'husky',     price: 360,    currency: 'gold' },
  { id: 'lumberjack', of: 'wolverine', price: 380,    currency: 'gold' },
  { id: 'painter',    of: 'monkey',    price: 400,    currency: 'gold' },
  { id: 'detective',  of: 'raven',     price: 425,    currency: 'gold' },
  { id: 'hockey',     of: 'bear',      price: 450,    currency: 'gold' },
  /* the pika's (18 Dec 2026): it comes with him, free (`withSkin`, the
     owner: "costum gratis cu pika"); the price is only what the shelf
     would show. Last, as profileCode wants. */
  { id: 'explorer',   of: 'pika',      price: 1,      currency: 'gold', withSkin: true },
  /* the arctic fox's (22 Dec 2026, the owner chose the theme of four):
     the fox costs 20,000 fish, between the narwhal (unicorn 225) and the
     reindeer (santa 250), so his skin sits between them */
  { id: 'kitsune',    of: 'fox',       price: 240,    currency: 'gold' }
];
var ALT_BY_ID = {}, ALT_OF = {};
for (var _a = 0; _a < ALT_SKINS.length; _a++) { ALT_BY_ID[ALT_SKINS[_a].id] = ALT_SKINS[_a]; ALT_OF[ALT_SKINS[_a].of] = ALT_SKINS[_a]; }
/* a skin that comes with its creature (`withSkin`): owned once he is */
function giveWithSkins(save) {
  if (!save || !save.owned || !save.alts) return;
  ALT_SKINS.forEach(function (A) {
    if (A.withSkin && save.owned.indexOf(A.of) >= 0 && save.alts.own.indexOf(A.id) < 0) save.alts.own.push(A.id);
  });
}

var FRAMES = [
  { id: 'ice',    price: 0,    currency: 'fish' },
  /* snow stays 1,000 fish (1.3.14): the frame a new player can buy at once */
  { id: 'snow',   price: 1000,  currency: 'fish' },
  { id: 'neon',   price: 6000, currency: 'fish' },
  { id: 'aurora', price: 10000, currency: 'fish' },
  { id: 'gold',   price: 50,    currency: 'gold' },
  /* won, not bought: the New Year event's last step (events.js). Last in
     the list, as profileCode wants; an older game reads it as Ice */
  { id: 'wreath', price: 0,    currency: 'event', event: 'ny2027' },
  /* the Thaw's (February 2027): a ring of thawing ice, a sun rising on it */
  { id: 'thaw',   price: 0,    currency: 'event', event: 'thaw2027' },
  /* each in a style of its own, not a colour (the owner, 10 Dec 2026:
     "ramele sa fie in diferite stiluri, nu doar culoare, de exemplu
     japonez, din pesti"), all for golden fish ("fa-le toate de pesti
     aurii"); the pictures are in style.css. Priced again in 1.3.14 with
     the skins (the owner, 14 Dec 2026: some hard to buy, but something a
     new player can afford at once): the plain ones from 15 golden fish, a
     quarter of an hour, the most worked up to 250, near five hours (golden
     fish come at about 53 an hour; skins.js ALT_SKINS) */
  { id: 'japan',    price: 140, currency: 'gold' },
  { id: 'fishring', price: 40, currency: 'gold' },
  { id: 'wheel',    price: 80, currency: 'gold' },
  { id: 'gear',     price: 180, currency: 'gold' },
  { id: 'pixel',    price: 25, currency: 'gold' },
  { id: 'comic',    price: 70, currency: 'gold' },
  { id: 'shield',   price: 100, currency: 'gold' },
  { id: 'space',    price: 120, currency: 'gold' },
  { id: 'jungle',   price: 20, currency: 'gold' },
  { id: 'fire',     price: 160, currency: 'gold' },
  { id: 'icicle',   price: 30, currency: 'gold' },
  { id: 'laurel',   price: 225, currency: 'gold' },
  { id: 'buoy',     price: 15, currency: 'gold' },
  { id: 'crystal',  price: 200, currency: 'gold' },
  { id: 'web',      price: 60, currency: 'gold' },
  { id: 'royal',    price: 250, currency: 'gold' },
  /* the ANIME frames (the owner, 10 Dec 2026): on the big card they move
     (anim, ui.js profileCard); won in an ANIME event, its shape still to
     be settled with the owner */
  { id: 'aura',    price: 0,  currency: 'event', event: 'anime', anim: true },
  { id: 'magical', price: 0,  currency: 'event', event: 'anime', anim: true },
  { id: 'sakura',  price: 0,  currency: 'event', event: 'anime', anim: true },
  { id: 'mecha',   price: 0,  currency: 'event', event: 'anime', anim: true },
  { id: 'manga',   price: 0,  currency: 'event', event: 'anime', anim: true },
  /* found only in chests (the owner, 17 Dec 2026: "rame ... care nu v-or
     fi in magazin) care le vei putea primi doar din asa chests"): never in
     the Market, 5 in 100 a prize out of any chest is a frame (ui-chests.js rareRoll); the
     pictures by tools/chestframes.py, in frames.css. Always at the end:
     profileCode keeps a frame's place in six bits, and from the 65th on
     in version 2 of the code (PROFILE_V2): only ever add at the end */
  { id: 'rope',     price: 0, currency: 'chest' },
  { id: 'pearl',    price: 0, currency: 'chest' },
  { id: 'treasure', price: 0, currency: 'chest' },
  { id: 'runes',    price: 0, currency: 'chest' },
  { id: 'paws',     price: 0, currency: 'chest' },
  { id: 'stained',  price: 0, currency: 'chest' },
  { id: 'candy',    price: 0, currency: 'chest' },
  { id: 'circuit',  price: 0, currency: 'chest' },
  { id: 'compass',  price: 0, currency: 'chest' },
  { id: 'gems',     price: 0, currency: 'chest' },
  /* and ten that move (the owner, 17 Dec 2026: "next 10 animate"), all
     Legendary: still everywhere, moving on the big card and as they come
     out of a chest (ui.js profileCard, giftLook), as the ANIME frames */
  { id: 'northern',  price: 0, currency: 'chest', anim: true },
  { id: 'blizzard',  price: 0, currency: 'chest', anim: true },
  { id: 'koipond',   price: 0, currency: 'chest', anim: true },
  { id: 'firefly',   price: 0, currency: 'chest', anim: true },
  { id: 'clockwork', price: 0, currency: 'chest', anim: true },
  { id: 'deepsea',   price: 0, currency: 'chest', anim: true },
  { id: 'storm',     price: 0, currency: 'chest', anim: true },
  { id: 'comet',     price: 0, currency: 'chest', anim: true },
  { id: 'heartbeat', price: 0, currency: 'chest', anim: true },
  { id: 'prism',     price: 0, currency: 'chest', anim: true },
  /* thirty more (the owner, 17 Dec 2026: "20 rame din 50, fa-le restul"):
     twenty still, Epic, ten that move, Legendary; from the 65th on they
     travel on the card as version 2 (profileCode) */
  { id: 'igloo',       price: 0, currency: 'chest' },
  { id: 'knit',        price: 0, currency: 'chest' },
  { id: 'bamboo',      price: 0, currency: 'chest' },
  { id: 'honey',       price: 0, currency: 'chest' },
  { id: 'sushi',       price: 0, currency: 'chest' },
  { id: 'mosaic',      price: 0, currency: 'chest' },
  { id: 'celtic',      price: 0, currency: 'chest' },
  { id: 'origami',     price: 0, currency: 'chest' },
  { id: 'chess',       price: 0, currency: 'chest' },
  { id: 'music',       price: 0, currency: 'chest' },
  { id: 'mushroom',    price: 0, currency: 'chest' },
  { id: 'lace',        price: 0, currency: 'chest' },
  { id: 'egypt',       price: 0, currency: 'chest' },
  { id: 'anchor',      price: 0, currency: 'chest' },
  { id: 'butterfly',   price: 0, currency: 'chest' },
  { id: 'artdeco',     price: 0, currency: 'chest' },
  { id: 'rink',        price: 0, currency: 'chest' },
  { id: 'gingerbread', price: 0, currency: 'chest' },
  { id: 'castle',      price: 0, currency: 'chest' },
  { id: 'moon',        price: 0, currency: 'chest' },
  { id: 'fireworks',   price: 0, currency: 'chest', anim: true },
  { id: 'snowglobe',   price: 0, currency: 'chest', anim: true },
  { id: 'carousel',    price: 0, currency: 'chest', anim: true },
  { id: 'disco',       price: 0, currency: 'chest', anim: true },
  { id: 'penguins',    price: 0, currency: 'chest', anim: true },
  { id: 'candles',     price: 0, currency: 'chest', anim: true },
  { id: 'radar',       price: 0, currency: 'chest', anim: true },
  { id: 'jellyfish',   price: 0, currency: 'chest', anim: true },
  { id: 'balloons',    price: 0, currency: 'chest', anim: true },
  { id: 'lava',        price: 0, currency: 'chest', anim: true }
];
/* How rare a frame is (the owner, 17 Dec 2026: "la toate ramele le face
   categorie cat de rare sunt, cand le deschizi sa sa deschida cu culoare
   diferita in dependenta de raretate"): every frame has one of four, by
   how hard it is to come by. The plain and cheap ones Common; Rare up to
   120 golden fish; Epic the dearest, the events' and the chests' still
   ones; Legendary those that move. A chest gives the rarer ones less
   often (ui.js rareRoll, RAR_WEIGHT), opens each in its own colour and
   says which it is; the Market and My profile mark each tile. */
var RARITIES = ['common', 'rare', 'epic', 'legendary'];
var FRAME_RAR = {
  ice: 'common', snow: 'common', buoy: 'common', jungle: 'common', pixel: 'common', icicle: 'common', fishring: 'common',
  neon: 'rare', gold: 'rare', web: 'rare', comic: 'rare', wheel: 'rare', shield: 'rare', space: 'rare',
  aurora: 'epic', japan: 'epic', fire: 'epic', gear: 'epic', crystal: 'epic', laurel: 'epic', royal: 'epic',
  wreath: 'epic', thaw: 'epic',
  rope: 'epic', pearl: 'epic', treasure: 'epic', runes: 'epic', paws: 'epic', stained: 'epic', candy: 'epic',
  circuit: 'epic', compass: 'epic', gems: 'epic',
  aura: 'legendary', magical: 'legendary', sakura: 'legendary', mecha: 'legendary', manga: 'legendary',
  northern: 'legendary', blizzard: 'legendary', koipond: 'legendary', firefly: 'legendary', clockwork: 'legendary',
  deepsea: 'legendary', storm: 'legendary', comet: 'legendary', heartbeat: 'legendary', prism: 'legendary',
  igloo: 'epic', knit: 'epic', bamboo: 'epic', honey: 'epic', sushi: 'epic', mosaic: 'epic', celtic: 'epic',
  origami: 'epic', chess: 'epic', music: 'epic', mushroom: 'epic', lace: 'epic', egypt: 'epic', anchor: 'epic',
  butterfly: 'epic', artdeco: 'epic', rink: 'epic', gingerbread: 'epic', castle: 'epic', moon: 'epic',
  fireworks: 'legendary', snowglobe: 'legendary', carousel: 'legendary', disco: 'legendary', penguins: 'legendary',
  candles: 'legendary', radar: 'legendary', jellyfish: 'legendary', balloons: 'legendary', lava: 'legendary'
};
/* one not named here: Legendary if it moves, else Epic */
function frameRar(id) {
  if (FRAME_RAR[id]) return FRAME_RAR[id];
  var F = FRAMES[idxOf(FRAMES, id)];
  return F && F.anim ? 'legendary' : 'epic';
}

/* ach: the trophy that wins it ('*' every trophy, null from the start) */
var TITLES = [
  { id: 'rookie', ach: null },
  { id: 'far',    ach: 'dist5000' },
  { id: 'fisher', ach: 'fish3000' },
  { id: 'liner',  ach: 'linesAll' },
  { id: 'stars',  ach: 'stars18' },
  { id: 'clock',  ach: 'rush2000' },
  { id: 'storm',  ach: 'av1500' },
  { id: 'daily',  ach: 'streak7' },
  { id: 'keeper', ach: 'wearAll' },
  { id: 'legend', ach: '*' },
  /* The ribbons (1.3.20; the owner, 24 Dec 2026: the Market's Ornamente,
     frames and ribbons, "panglicile le v-om putea cumpara doar de pesti
     galbeni"): bought, not won, each its own picture (css/ribbons.css, the
     class rb-<id>), the last four with words that move (anim). Always at
     the end: profileCode keeps a title's place in six bits (64), and a
     build from before reads a place it does not know as the Rookie. Priced
     with the frames (15 to 250 golden fish, about 53 an hour): the plainest
     a little over half an hour, the four that move from three hours to
     five, as the dearest frames. */
  { id: 'calm',     rib: true, price: 30,  currency: 'gold' },
  { id: 'angel',    rib: true, price: 40,  currency: 'gold' },
  { id: 'north',    rib: true, price: 50,  currency: 'gold' },
  { id: 'frost',    rib: true, price: 60,  currency: 'gold' },
  { id: 'fish',     rib: true, price: 75,  currency: 'gold' },
  { id: 'night',    rib: true, price: 90,  currency: 'gold' },
  { id: 'iceberg',  rib: true, price: 100, currency: 'gold' },
  { id: 'explorer', rib: true, price: 120, currency: 'gold' },
  { id: 'blizzard', rib: true, price: 160, currency: 'gold', anim: true },
  { id: 'aurora',   rib: true, price: 190, currency: 'gold', anim: true },
  { id: 'bolt',     rib: true, price: 220, currency: 'gold', anim: true },
  { id: 'flame',    rib: true, price: 260, currency: 'gold', anim: true },
  /* found only in chests (the owner, 24 Dec 2026: "da, go - fa-le"): never
     in the Market, a chest's prize (ui-chests.js rareRoll), as the chest
     frames; the last three move. Only ever add at the end (six bits). */
  { id: 'pirate',   rib: true, price: 0, currency: 'chest' },
  { id: 'samurai',  rib: true, price: 0, currency: 'chest' },
  { id: 'treasure', rib: true, price: 0, currency: 'chest' },
  { id: 'monarch',  rib: true, price: 0, currency: 'chest' },
  { id: 'mammoth',  rib: true, price: 0, currency: 'chest' },
  { id: 'comet',    rib: true, price: 0, currency: 'chest', anim: true },
  { id: 'dragon',   rib: true, price: 0, currency: 'chest', anim: true },
  { id: 'rainbow',  rib: true, price: 0, currency: 'chest', anim: true }
];
/* a ribbon's rarity, as the frames': Legendary if its words move, else Epic */
function ribbonRar(T) { return T && T.anim ? 'legendary' : 'epic'; }
/* how rare a prize out of a chest is: a frame's or a ribbon's rarity, '' for anything else (ui-chests.js, ui-gift.js) */
function prizeRar(kind, id) {
  if (!id) return '';
  if (kind === 'frame') return frameRar(id);
  if (kind === 'rib') { var T = TITLES[idxOf(TITLES, id)]; return T && T.rib ? ribbonRar(T) : ''; }
  return '';
}
function idxOf(list, id) { for (var i = 0; i < list.length; i++) if ((list[i].id || list[i]) === id) return i; return -1; }
function titleWon(save, t) {
  if (!t) return false;
  if (t.rib) return !!(save.prof && save.prof.ribs && save.prof.ribs.indexOf(t.id) >= 0);   // a ribbon: bought
  if (!t.ach) return true;
  if (t.ach === '*') return typeof ACHIEVEMENTS !== 'undefined' && save.ach.length >= ACHIEVEMENTS.length;
  return save.ach.indexOf(t.ach) >= 0;
}

/* A player's card as one number: what goes up with the score to the board
   (a Play Games score tag, as base 36; Game Center's 64-bit context, as
   is). Seven fields of six bits: the version, the creature, whether it is
   in its own skin, one kept for later, the frame, the title, and how many
   trophies. 42 bits, well inside a double's exact integers. */
var PROFILE_V = 1;
/* More than 64 frames (the owner, 17 Dec 2026: fifty found only in
   chests): a frame from the 65th on goes as version 2, its place's high
   part in the skin field above its one bit (that field held only 0 or 1).
   Every card whose frame is among the first 64 stays version 1, the very
   number it always was; a build before 1.3.17 reads a version 2 card as
   one it does not know (no card) rather than as the wrong frame. */
var PROFILE_V2 = 2;
/* The medals (1.3.3, the owner, 20 Nov 2026: none to three trophies picked
   to show): each a trophy's place in ACHIEVEMENTS plus one (0 an empty
   slot), as one number in base MEDAL_B. Its low six bits go in the field
   kept for later, the rest above the 42 bits, where a build before 1.3.3
   never looks: it reads the card as it always did, without the medals.
   Room for 39 trophies, and there are 39 (1.3.5): one more needs a
   wider medal field first; 40^3 / 64 = 1000 above the 42
   bits keeps it under 2^52, exact in a double, 11 base-36 characters. */
var MEDAL_B = 40, MEDAL_MAX = 3;
function medalsCode(list) {
  var n = 0;
  if (typeof ACHIEVEMENTS === 'undefined' || !list) return 0;
  for (var i = Math.min(list.length, MEDAL_MAX) - 1; i >= 0; i--) {
    var k = idxOf(ACHIEVEMENTS, list[i]);
    n = n * MEDAL_B + (k >= 0 && k < MEDAL_B - 1 ? k + 1 : 0);
  }
  return n;
}
function medalsFrom(n) {
  var out = [];
  if (typeof ACHIEVEMENTS === 'undefined') return out;
  for (var i = 0; i < MEDAL_MAX; i++) {
    var k = n % MEDAL_B; n = Math.floor(n / MEDAL_B);
    if (k && ACHIEVEMENTS[k - 1] && out.indexOf(ACHIEVEMENTS[k - 1].id) < 0) out.push(ACHIEVEMENTS[k - 1].id);
  }
  return out;
}
function profileCode(p) {
  var alt = p.alt && ALT_BY_ID[p.alt] && ALT_BY_ID[p.alt].of === p.skin ? 1 : 0;
  var m = medalsCode(p.medals);
  var fi = Math.max(0, idxOf(FRAMES, p.frame));
  var f = [fi < 64 ? PROFILE_V : PROFILE_V2, Math.max(0, idxOf(SKINS, p.skin)), alt + 2 * (fi >> 6), m % 64, fi & 63,
           Math.max(0, idxOf(TITLES, p.title)), Math.min(63, Math.max(0, p.trophies | 0))];
  var n = 0;
  for (var i = 0; i < f.length; i++) n = n * 64 + (f[i] & 63);
  return n + Math.floor(m / 64) * Math.pow(2, 42);
}
function profileTag(p) { return profileCode(p).toString(36); }
/* The card back from a tag or a context; null for none, a code from a
   version this build does not know, or nonsense. An index past the end of
   a list (a later build's creature) shows as the first, never an error. */
function profileFrom(v) {
  var n = typeof v === 'string' ? parseInt(v, 36) : +v;
  if (!n || !isFinite(n) || n < 0) return null;
  var f = [];
  for (var i = 0; i < 7; i++) { f.unshift(n % 64); n = Math.floor(n / 64); }
  if (f[0] !== PROFILE_V && f[0] !== PROFILE_V2) return null;
  var sk = (SKINS[f[1]] || SKINS[0]).id, fi = f[4] + (f[0] === PROFILE_V2 ? 64 * (f[2] >> 1) : 0);
  /* what is left above the 42 bits: the medals' high part */
  return { skin: sk, alt: (f[2] & 1) && ALT_OF[sk] ? ALT_OF[sk].id : '',
           frame: (FRAMES[fi] || FRAMES[0]).id, title: (TITLES[f[5]] || TITLES[0]).id, trophies: f[6],
           medals: medalsFrom(n * 64 + f[3]) };
}
