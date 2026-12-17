/* ===========================================================
   game.js — Ice Dasher: one-tap belly slide, seen from above
   -----------------------------------------------------------
   A top-down chute that winds down the mountain. Everything lives in
   world pixels, so what the collision code measures is exactly what the
   player sees — no perspective to disagree with.
   =========================================================== */
var Game = (function () {
  'use strict';

  var STEP_MS = 1000 / 60, STEP_EARLY = 1.5;
  var STALL_MS = 250;                   // a frame longer than this is a stall, not caught up (loop)
  /* The world region that must always be on screen. Everything is scaled so
     this fits, and then the viewport simply IS the screen — both dimensions
     run past the safe region rather than leaving a bar anywhere. */
  var SAFE_W = 680, SAFE_H = 540;
  var VIEW_W = 960, VIEW_H = 540;
  var CLEAR_AHEAD = 400;       // hill you can always read plainly, in world units
  var BEHIND = 300;            // how far past the penguin things stay alive (set by resize)

  var PLAYER_Y = 390;          // where the penguin sits on screen
  var CHUTE = 300;             // half-width of the ice run
  var LOOK   = 620;            // how far up the hill objects are kept alive (set by resize)

  var SPEED0 = 3.0, SPEED_MAX = 6.4, SPEED_RAMP = 0.000155;
  var ZONE_SHOW = 110;         // frames the stretch's name stays up
  var CLOSE_GAP = 14;          // a pass this near the edge of a hit is a close call
  var PERF_CHAIN = 180;        // frames: a PERFECT this soon after the last one chains
  /* Time Rush: the clock you start with, what a clock bubble gives back,
     and what a crash takes away instead of the run. */
  var RUSH_START = 20 * 60, CLOCK_GAIN = 3 * 60, CRASH_COST = 5 * 60;
  /* Avalanche: the lead you start with, how much faster than your clean
     pace the snow comes, what a crystal ring knocks it back by (less as the
     hill hardens, so a run always ends), and the most lead you can bank. */
  var AV_GAP0 = 200, AV_K0 = 0.95, AV_K = 1.06, AV_PUSH0 = 180, AV_PUSH1 = 50, AV_CAP = 1000;
  /* A spare life where the run ends other than by a crash (the owner,
     17 Nov 2026: hearts must work in every mode): Time Rush's clock run
     out buys ten more seconds, the avalanche that caught him is pushed
     back to most of its starting lead. */
  var HEART_TIME = 10 * 60, HEART_AVGAP = 600;
  /* The snow in sight from the start (the owner, 23 Nov 2026: Avalanche
     played as Freeride for most of a beginner's run). It used to start
     100 m back, which a phone shows only from 52 m and a wide screen from
     19 m: a first-timer saw it after 33-62 of his 60 seconds, a casual
     rider after 55-82. Now it starts 25 m back (nearer on a wide screen,
     where less of the hill behind is shown) at 0.95 of a clean rider's
     pace, so he slides away from it at first and every slip brings it into
     view; it builds to its full pace over the first 1500 m (was 500 m from
     1.00), which keeps a clean rider's run as long as before. */
  var AV_EASE = 12000;
  /* Avalanche, a chase from the start (1.3.16, the owner chose it, 15 Dec
     2026): for the first 500 m (about 20 s) the snow closes in to ride at
     his heels, AV_CHASE_GAP behind, and cannot come nearer than
     AV_CHASE_MIN, while the hill is clearer; then it drops back towards
     AV_AFTER, a breath, before it builds as it always did. */
  var AV_CHASE = 4000, AV_CHASE_GAP = 100, AV_CHASE_MIN = 56, AV_AFTER = 320;
  var DRIFT  = 0.82;           // sideways speed as a fraction of the slide
  var TURN   = 0.16;           // how quickly the tap takes effect

  var ROW_GAP0 = 230, ROW_GAP1 = 165;   // rows close up as the run goes on

  /* ---- the bends (the owner, 12 Dec 2026) ----
     Now and then in Freeride the run itself turns, left or right, like a
     drift course: it eases into the turn, runs on at its angle for a
     moment and eases straight again, slowly enough to follow ("sa nu fie
     brusc sa fie lent ca persoana sa reuseasca sa faca miscarile"), the
     camera upright as always ("fara rotatie a camerei"). Each one is
     random, 15 to 60 degrees ("random, cu grade diferite"), and now and
     then a double, one way and straight on into the other. Past 90 degrees
     an upright camera would have the run going back down the screen, so
     60 is the most (the owner chose it, 12 Dec 2026).
     The run carries him the whole of its way: across the run he stays
     where he was, and taps as on the straight (the owner, 15 Dec 2026:
     carried only in part, he drifted to the outside of a bend or, making
     up for it, overshot to the inside). On the steepest part (past
     BEND_STEEP) there are only fish, the camera drawing back a little so
     more of the turn shows. Rows go on through the rest of a
     bend, wider and further apart, each opening laid where he can reach
     with the run moving under him; no crevasse, fork or tunnel on a bend.
     Every point of the run is chuteAt(d), so the banks, the ice and all
     that is laid on it follow. One every 40 to 120 seconds of riding, the
     first as well (the owner: "mai rare, de exemplu odata in 40-120
     secunde").
     Seen square: on a bend the run is as wide as ever across its own way,
     so wider across the screen (runK); a row stands square across it, and
     what lies on it, the fish, the gates and the lines in the ice, turns
     with it, as they would on a straight run seen from above it (the
     owner: "sa aiba o perspectiva calculata corect"). */
  var BEND_SEC0 = 40, BEND_SEC1 = 120;
  var BEND_FR = 500;           // frames a bend lasts at the hill's pace there (8.3 s: 2.7 s in, 2.8 s at the full, 2.7 s out)
  var BEND_EASE = 0.33;        // the share of it spent turning in, and again turning straight
  var BEND_A0 = 15, BEND_A1 = 60;   // its angle at the full, degrees
  var BEND_STEEP = 0.6;        // past this slant (31 degrees) only fish,
  var BEND_STEEP1 = 0.9;       // rising to 42 degrees by full difficulty
  var BEND_DOUBLE = 0.3;       // how often a bend runs straight on into one the other way
  var BEND_WIDE = 1.3, BEND_SPACE = 1.25;   // a bend's openings wider, its rows further apart

  /* A crevasse splits the whole run, and the only way over is the ramp of
     packed snow sitting in that row's opening. Because the ramp IS the
     opening, the reachability proof needs no special case: steer to the gap
     as always, and the gap happens to throw you into the air.
     Air is measured in DISTANCE, not frames, so it covers the same stretch
     of hill whether you are crawling at the start or flat out later on. */
  /* A gate spans this much of its opening, and sits this far off centre.
     Both numbers are forced: for the gate to exclude the middle of the
     opening (so a safe line does not collect it for free) yet still lie
     wholly inside it (so collecting it is never a crash), its half-width
     must be under a quarter of the opening. At 0.56 it could not do both,
     and every gate went on being free. */
  var GATE_W = 0.40;
  var GATE_OFF = 0.47;
  /* How long a snow rush lasts. Measured in SECONDS, not metres: by
     distance it ran out faster and faster as the hill sped up, so the same
     bonus was worth half as much at the bottom of a run as at the top. Six
     seconds is six seconds wherever you take it. */
  var RUSH_SECONDS = 6, RUSH_FRAMES = RUSH_SECONDS * 60;
  /* A rock or a tree smashed by the rush now and then throws out fish
     (owner, 13 Nov 2026): this share of them do, one to three fish each,
     leaping ahead to where he can still catch them; a gold one now and then.
     Seven in ten (the owner, 9 Dec 2026, "nu prea sunt pesti din
     obstacole": at four in ten a six-second rush rammed into everything
     threw 3.6 fish and one rush in six none at all); the mammoth's rocks
     every one. Free runs only: a marked run (and the day's line) holds the
     same fish for everyone, and its stars count the fish laid on it. */
  var SMASH_FISH = 0.7, SMASH_GOLD = 0.047, SMASH_LEAP = 28;      // gold a third rarer (1.3.5; was 0.07)
  /* The rolling boulder (1.3.14; the owner, 13 Dec 2026: a boulder that
     rolls across the run, smashing what stands in its way, with fish out
     of everything it breaks, and touching it ends the run). It rolls along
     one row, from the bank on one side to the bank on the other. Where it
     is goes by how far down the hill HE has come, not by the frame count
     (as a geyser's cycle does): however a chill or deep snow slows him, it
     is at the one place the spawner chose for it when he reaches its row,
     off the opening by more than it can sweep while it is beside him. */
  var ROLL_V = 0.45;           // across the run, for each unit of hill he covers
  var ROLL_R = 38;             // its radius: bigger than any standing stone
  var ROLL_CLEAR = 112;        // past the opening's edge, where it is when he meets its row
  var ROLL_FROM = 2400;        // none in the first 300 m
  var ROLL_EVERY = 4000;       // at least this much hill between two
  var ROLL_P = 0.08;           // the chance on a row where one may go
  var RAZOR_GAP = 6;           // a close call nearer than this is RAZOR! (1.3.14)
  /* The breathing space after spending a life. Separate from the ordinary
     invulnerability because it has to cover a crevasse too, and ordinary
     invulnerability deliberately does not — a shield save and a landing
     grant it, and neither should let you walk over a hole. */
  var GRACE_SECONDS = 3, GRACE_FRAMES = GRACE_SECONDS * 60;
  /* The three timed finds that are not the snow rush. All of them only
     ever make the hill easier to read or easier to ride, which is what
     lets them sit on top of the spawner's promise without disturbing it. */
  var CHILL_FRAMES = 3 * 60, CHILL_FACTOR = 0.62;   // the hill slows down
  /* The arctic fox's reflexes (1.3.16): when what he is doing now would
     end the run within REFLEX_LOOK frames, time slows round him for a
     moment, the hill to REFLEX_FACTOR of its pace, so there is time to
     turn; then it is a while before it can again (levels: deeper, sooner).
     Warned 24 frames ahead (0.4 s), ready again 5 s after: warned half a
     second ahead and ready again only after 9 s, the casual bot gained
     nothing (13 of 15 falls came while it was spent on a danger he would
     have turned from anyway); a quarter of a second ahead was too late
     for a person's hand. 0.4 s and 5 s: 70 s a run against Snowcap's 62.5.
     The moment holds while the danger is ahead of him and lets go as he
     is past it: held on for a set time, it ran on over the next row,
     where whatever he planned in slowed time came out short as the hill
     picked up again (the bot fell oftener at level 10 than at 1), and
     never longer than REFLEX_FRAMES. The levels: deeper (`reflexSlow`),
     and ready again sooner (`reflexEvery`). */
  var REFLEX_LOOK = 24, REFLEX_FRAMES = 60, REFLEX_EVERY = 300, REFLEX_FACTOR = 0.4;
  /* Deep snow bogs him down. It costs pace, and pace is score — but it
     never kills, and slower is always safe against a hill whose rows were
     proved at full speed. The game had only two outcomes before this,
     fine or dead, and nothing in between. */
  var BOG_FACTOR = 0.68;
  /* A geyser no longer kills (the owner, 20 Nov 2026): while it is up it
     throws him into the air, a ramp's length, over whatever stands beyond
     it, and he lands with a touchdown's moment of safety like any jump. It
     still never covers the whole opening, so riding round it is a choice:
     the burst is a short cut, not a toll. A throw is not counted as a jump
     (the day's tasks and the trophies stay what they were). */
  var GEYSER_PERIOD = 170, GEYSER_UP = 54, GEYSER_R = 42;
  /* The fork. A nunatak is rock that never got buried — a spine of it
     standing up through the run and splitting the ice in two for a few
     hundred metres. Both ways past are open; only one of them is the one
     the hill proved for you, and the other is where the gold is. It is
     the first choice in the game that is a bet rather than a dodge, and
     it is still made with the same single tap. */
  var FORK_MIN = 96;                  // the narrowest the far way past may be
  var TWIN_FRAMES  = 8 * 60;                        // every fish counts twice (in place of the lens, the owner, 20 Nov 2026)
  var CALL_FRAMES  = 5 * 60;                        // every fish bends to you
  var CREV_SPAN = 150;                  // how wide the hole in the ice is
  /* An event's gifts: one every GIFT_EVERY of hill (45 m) once past the
     first GIFT_FROM, a little either side of it. Laid off the row's own hash, not Math.random, so a seed
     gives the same hill with gifts or without. */
  /* 1.3.5: one gift every ~250 m (was 360 units, ~45 m; the owner, 23 Nov
     2026: a player had all 1,000 in an hour). The tests' casual rider now
     takes ~290 an hour (was ~1,140), so the 2,027 of the goal are some 7
     hours of Freeride before 7 January. */
  var GIFT_EVERY = 2000, GIFT_FROM = 800;
  /* the dragon's flight (1.3.4): every kilometre, three seconds over it all */
  var SOAR_EVERY = 8000, SOAR_FRAMES = 180;
  var RAMP_LEAD = 52;                   // how far the ramp sits before it
  var AIR_DIST  = 340;                  // hill covered while airborne
  var HARD_OVER = 30000;                // world units to reach full difficulty
  var PR = 24;                 // the penguin's radius

  var canvas, ctx, stage, W = null;
  var skin = (typeof SKINS !== 'undefined') ? SKINS[0] : null;
  var pendingCourse = null;
  /* the creature's perk at its level (1.3.14: every creature grows, ten
     levels, skins.js LEVELS): worked out once for a creature and level,
     not on every one of the many calls a frame */
  var LV = {}, perkMemo = null, perkFor = null, perkLv = 0;
  /* the medallion he wears (medals.js, 16 Dec 2026): its reach for fish
     and golden fish, the larger of it and his own, never the two
     multiplied (a Magnet on Mitten adds nothing to her fish) */
  var MEDAL = null;
  function perk() {
    if (!skin) return {};
    var lv = LV[skin.id] || 1;
    if (perkFor !== skin || perkLv !== lv) {
      perkFor = skin; perkLv = lv;
      perkMemo = typeof perkAt === 'function' ? perkAt(skin.id, lv) : (skin.perk || {});
      if (MEDAL) {
        var pm = {}, pk;
        for (pk in perkMemo) pm[pk] = perkMemo[pk];
        if (MEDAL.reach) pm.reach = Math.max(pm.reach || 1, MEDAL.reach);
        if (MEDAL.goldReach) pm.goldReach = Math.max(pm.goldReach || 1, MEDAL.goldReach);
        perkMemo = pm;
      }
    }
    return perkMemo;
  }
  var rafId = null, lastT = 0, accT = 0, paused = false, suspended = false;
  var drawnW = null;                                  // the world the canvas last showed (loop)
  var hooks = { hud: null, over: null, fx: null };
  /* Moments worth feeling in the hand: the UI turns these into a buzz on
     a phone, if the player has it on. The engine only says what happened. */
  function fx(e) { if (hooks.fx) { try { hooks.fx(e); } catch (x) {} } }
  var pendingMode = null, pendingGifts = false, pendingSuns = false, pendingLanterns = false, pendingKoi = false;   // gifts, suns: an event is on (events.js), Freeride only
  var drawK = 1;

  /* The canvas draws its own words. i18n.js may not be there — the engine
     is loaded on its own by the tests — so fall back to the English. */
  function tr(key, fallback) {
    return (typeof t === 'function') ? t(key, null, fallback) : fallback;
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  /* Everything you only LOOK at draws from a generator of its own: puffs,
     falling snow, streaks, the shake, the shape of a boulder, the scenery
     out past the banks. They used to share Math.random with the spawner,
     so the hill itself depended on them — catching a fish a frame earlier
     threw a different puff and every row after it came out different, and
     the scenery's count followed the width of the screen, so the same seed
     was a different hill on a phone and on a laptop. The hill now depends
     on the seed and on what the player does, and on nothing else. */
  var fxS = 0x2f6b9d;
  function frand() { fxS = (Math.imul(fxS, 1664525) + 1013904223) >>> 0; return fxS / 4294967296; }
  function frnd(a, b) { return a + frand() * (b - a); }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);         c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  /* The chute snakes down the mountain. One function decides where its
     centre is at any distance, and everything else is placed relative to it. */
  function chuteAt(d) {
    return Math.sin(d * 0.0016) * 96 + Math.sin(d * 0.00061 + 1.7) * 62 + (W && W.bends ? bendX(d) : 0);
  }
  /* chuteHere(), which every point of every edge asks for, a few
     hundred times a frame: worked out once for each distance */
  var hereD = NaN, hereC = 0;
  function chuteHere() { if (W.dist !== hereD) { hereD = W.dist; hereC = chuteAt(hereD); } return hereC; }
  /* Which stretch the zone'th one is: the plain round. (1.3.4 had the
     Sakura Garden first in Freeride while the dragon's event ran; the owner
     chose a Freeride as it always was, the garden and its koi on a marked
     line of their own.) */
  function zoneB(i) { return ((i % BIOMES.length) + BIOMES.length) % BIOMES.length; }
  function zoneAtD(d) { return W.biome + Math.floor((W.biomeT + Math.max(0, d - W.dist)) / zoneLen()); }
  function biome() { return BIOMES[zoneB(W.biome)]; }

  /* BIOME_LEN is in metres and eight world units make a metre. This used to
     read BIOME_LEN * 3, so every stretch was a third of its stated length
     and the hill changed its mind roughly every five seconds. */
  function zoneLen() { return BIOME_LEN * 8; }

  /* ---- crossfading one stretch of hill into the next ----------
     Only the look is blended. grip must stay exactly what biome() reports,
     because that is the number the spawner already predicted when it placed
     each row; a blended grip would quietly break that promise. */
  var FADE = 520;
  var PAL = null;
  /* true while render() paints the hill itself, rather than an icon, a
     comic panel or the find: only there do things keep pictures of
     themselves, which are made at the hill's scale */
  var HILL = false;

  function rgbOf(h) {
    /* Through a fade the palette's colours are mixHex's rgb(r,g,b), not
       hex; read either. Read as hex they came out black. */
    if (h && h.charAt(0) === 'r') {
      var m = h.match(/[\d.]+/g) || [];
      return [+m[0] || 0, +m[1] || 0, +m[2] || 0];
    }
    var n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function lumOf(h) {
    var c = rgbOf(h);
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function mixHex(a, b, t) {
    var A = rgbOf(a), B2 = rgbOf(b);
    return 'rgb(' + Math.round(A[0] + (B2[0] - A[0]) * t) + ',' +
                    Math.round(A[1] + (B2[1] - A[1]) * t) + ',' +
                    Math.round(A[2] + (B2[2] - A[2]) * t) + ')';
  }
  function mixTriplet(a, b, t) {
    if (!a) a = b; if (!b) b = a;
    if (!a) return '';
    var A = a.split(','), B2 = b.split(',');
    return Math.round(+A[0] + (+B2[0] - +A[0]) * t) + ',' +
           Math.round(+A[1] + (+B2[1] - +A[1]) * t) + ',' +
           Math.round(+A[2] + (+B2[2] - +A[2]) * t);
  }
  var AIR0 = { rgb: '255,255,255', a: 0.5, r: 1.6, rise: 0, drift: 0, hot: 0 };
  var TINTS = ['snowA', 'iceTop', 'iceBot', 'bankEdge', 'bankShade',
               'far', 'edge', 'tree', 'treeDark', 'trunk', 'rock', 'rockDark'];

  function buildPal() {
    var cur = biome();
    if (W.course) return cur;        // a marked run stays in its own weather
    if (W.biome === 0 || W.biomeT >= FADE) return cur;      // nothing to fade
    var prev = BIOMES[zoneB(W.biome - 1)];
    var t = W.biomeT / FADE;
    var out = { name: cur.name, grip: cur.grip };
    for (var i = 0; i < TINTS.length; i++)
      out[TINTS[i]] = mixHex(prev[TINTS[i]], cur[TINTS[i]], t);
    out.sky = [mixHex(prev.sky[0], cur.sky[0], t), mixHex(prev.sky[1], cur.sky[1], t)];
    out.fog = prev.fog + (cur.fog - prev.fog) * t;
    out.fogRGB = mixTriplet(prev.fogRGB, cur.fogRGB, t);
    out.hazeRGB = mixTriplet(prev.hazeRGB, cur.hazeRGB, t);
    /* What is falling through the frame crossfades as well, or snow would
       turn to ash between one frame and the next. */
    var pa = prev.air || AIR0, ca = cur.air || AIR0;
    out.air = { rgb:   mixTriplet(pa.rgb, ca.rgb, t),
                a:     pa.a + (ca.a - pa.a) * t,
                r:     pa.r + (ca.r - pa.r) * t,
                rise:  (pa.rise || 0) + ((ca.rise || 0) - (pa.rise || 0)) * t,
                drift: (pa.drift || 0) + ((ca.drift || 0) - (pa.drift || 0)) * t,
                hot:   (pa.hot || 0) + ((ca.hot || 0) - (pa.hot || 0)) * t };
    out.ember = (prev.ember || 0) + ((cur.ember || 0) - (prev.ember || 0)) * t;
    out.vents = (prev.vents || 0) + ((cur.vents || 0) - (prev.vents || 0)) * t;
    out.lava = (prev.lava || 0) + ((cur.lava || 0) - (prev.lava || 0)) * t;
    out.shore = (prev.shore || 0) + ((cur.shore || 0) - (prev.shore || 0)) * t;
    out.berries = (prev.berries || 0) + ((cur.berries || 0) - (prev.berries || 0)) * t;
    out.sparkle = (prev.sparkle || 0) + ((cur.sparkle || 0) - (prev.sparkle || 0)) * t;
    out.neon = (prev.neon || 0) + ((cur.neon || 0) - (prev.neon || 0)) * t;
    out.snowyTrees = (prev.snowyTrees || 0) +
                     ((cur.snowyTrees || 0) - (prev.snowyTrees || 0)) * t;
    /* A boulder's cap is a colour and blends; the two shade washes are rgba
       strings, so they change hands at the midpoint instead. */
    out.cap = mixHex(prev.cap || '#ffffff', cur.cap || '#ffffff', t);
    out.lip = mixHex(prev.lip || '#ffffff', cur.lip || '#ffffff', t);
    out.streak = (t < 0.5 ? prev : cur).streak;
    out.capShade = (t < 0.5 ? prev : cur).capShade;
    out.shadow = (t < 0.5 ? prev : cur).shadow;
    /* What grows on the hill is a shape, not a colour: it changes over at
       the midpoint of the fade, like the shade washes. */
    out.flora = (t < 0.5 ? prev : cur).flora;
    out.trees = (t < 0.5 ? prev : cur).trees;        // the kinds of tree and stone, as the plants do
    out.rocks = (t < 0.5 ? prev : cur).rocks;
    if (prev.aurora || cur.aurora) {
      out.aurora = mixTriplet(prev.aurora, cur.aurora, t);
      out.auroraA = (prev.aurora ? 1 : 0) + ((cur.aurora ? 1 : 0) - (prev.aurora ? 1 : 0)) * t;
    }
    return out;
  }
  function pal() { return PAL || biome(); }

  /* --------------------- world construction ------------------- */
  function newRun() {
    var w = {
      t: 0, dist: 0, speed: SPEED0, score: 0, fish: 0, gold: 0, gates: 0, coins: 0,
      shield: 0, invuln: 0, saved: 0, shieldAt: 0, shieldBacks: 0, lvGain: 0, keepRun: 0,
      rushT: 0, lastRush: -1e9, smashed: 0, rushes: 0, grace: 0,
      chillT: 0, sightT: 0, twinT: 0, callT: 0, bog: 0,
      reflexT: 0, reflexN: 0, reflexAt: 0, reflexD: 0, reflexes: 0, reflexSaves: 0, timeAcc: 0,
      px: 0, vx: 0, dir: 1, tilt: 0,
      objects: [], rows: [], flakes: [], puffs: [], spray: [], squash: 0, impact: 0, streaks: [],
      lastGap: 0, nextRowD: 320, lastStep: ROW_GAP0,
      airTo: -1, airSpan: AIR_DIST, clearUntil: 520, crevs: 0, jumps: 0, spans: 0, soarNext: SOAR_EVERY, soarT: 0, soars: 0, taps: 0,
      roofTo: -1e9, forkTo: -1e9, forceGap: null, forceGapW: 0, forks: 0,
      course: null, finishD: -1, fishTotal: 0, tunnelTo: -1e9,
      biome: 0, biomeT: 0, shake: 0,
      state: 'run', endT: 0, best: 0, crashAt: null, tapFlash: 0, zoneT: 0,
      mode: 'free', timeT: 0, clocks: 0, penT: 0, avGap: 0, avPush: 0, avPushN: 0, zoom: 1, zoomV: 0, thumpT: 0, trail: [],
      lastTapT: -999, tapPrev: -999, tapX: 0, tapD: -1e9, tapDir: 0, perfects: 0, perfT: 0, perfX: 0, perfD: 0,
      perfChain: 0, perfChainBest: 0, lastPerfT: -1e9,
      combo: 0, comboBest: 0, closes: 0, closeT: 0, closeX: 0, closeK: 1, razors: 0,
      rollsOn: false, rollNext: ROLL_FROM, tracks: [], rolls: 0, rollSmashed: 0, rollBroken: 0,
      bends: [], bendNext: -1, bendWait: false, bendsOn: false, bendBase: 0, bendBaseC: 0, bendTo: -1e9, bendN: 0,
      lives: 0, revives: 0, finds: 0, gifts: 0, giftsOn: false, nextGiftD: 0, suns: 0, sunsOn: false, nextSunD: 0, lanterns: 0, lanternsOn: false, nextLanternD: 0, kois: 0, koiOn: false
    };
    if (W && W.objects) W.objects.forEach(freeAll);      // the last run's, or the title's
    W = w;
    if (pendingCourse) {
      w.course = { id: pendingCourse.id, step: pendingCourse.step, i: 0,
                   rows: parseCourse(pendingCourse, CHUTE),
                   tut: !!pendingCourse.tutorial, koi: !!pendingCourse.koi,
                   lessons: pendingCourse.lessons || null };
      w.biome = pendingCourse.biome;
      w.clearUntil = 0;
    }
    /* The tutorial: lessons waiting for their row, the one that is holding
       the hill until he taps, and a short slow while a line is read. The
       hill also stands still until the very first tap. */
    w.lessons = []; w.tutWait = null; w.tutK = 1; w.tutRead = 0;
    w.hold = !!(w.course && w.course.tut);
    /* Time Rush is the open hill against a clock. */
    if (pendingMode === 'rush' && !w.course) { w.mode = 'rush'; w.timeT = RUSH_START; }
    /* Avalanche is the open hill with the snow coming down behind you. */
    if (pendingMode === 'avalanche' && !w.course) {
      w.mode = 'avalanche';
      w.avGap = Math.max(80, Math.min(AV_GAP0, Math.round((VIEW_H - PLAYER_Y) * 0.8)));   // just inside the bottom of the screen
      w.avSeen = w.avGap + 320;          // drawn: it rises into sight from below the screen (avalancheStep)
    }
    /* An event's gifts: only on the open hill in Freeride, never in the
       demo behind the menu (the owner, 19 Nov 2026) */
    w.giftsOn = !!pendingGifts && !w.course && w.mode === 'free';
    w.sunsOn = !!pendingSuns && !w.course && w.mode === 'free';   // the Thaw's (events.js, `pick`), beside the gifts or alone
    w.lanternsOn = !!pendingLanterns && !w.course && w.mode === 'free';   // ANIME's paper lanterns, the same way
    /* the dragon's event (1.3.4): the Sakura Garden second, and koi in it */
    w.koiOn = pendingKoi && w.mode === 'free' && !!w.course && !!w.course.koi;   // the Sakura line only
    w.bendsOn = !w.course && w.mode === 'free';          // the bends: the open hill in Freeride
    w.rollsOn = !w.course;                               // the rolling boulder: the open hill, in every mode
    w.nextGiftD = GIFT_FROM;
    w.nextSunD = GIFT_FROM + GIFT_EVERY * 0.5;          // half a gap after, so with both on they take turns
    w.nextLanternD = GIFT_FROM + GIFT_EVERY * 0.25;     // and the lanterns between
    /* The name of the stretch you are on, once as the run begins. Not in
       the tutorial, whose own words sit in that same place. */
    w.zoneT = w.hold ? 0 : ZONE_SHOW;
    w.px = chuteAt(0);
    /* the orca starts with two bubbles from level 5 (1.3.16) */
    if (perk().startShield) w.shield = Math.max(1, +perk().startShield | 0);
    /* the trophies' clean stretches (1.3.5): where the stretch without a
       fish, without a fall or a bubble, and without deep snow began */
    w.fishFrom = w.cleanFrom = w.snowFrom = w.dist;
    w.dryBest = 0; w.cleanBest = 0; w.snowBest = 0;
    /* The combo perks: one starts the run of catches already at ten (x2),
       the other carries a token that forgives a single missed fish. */
    w.combo = Math.max(perk().comboStart || 0, perk().comboFloor || 0);
    w.comboKeep = perk().comboKeep ? (perk().comboKeep | 0) : 0;
    /* the multiplier as the HUD last showed it: a rise or a loss is said
       in words (1.3.5: a bare x2 seemed to come from nowhere) */
    w.multWas = 1; w.multT = 0; w.multUp = 0;
    var i;
    var nStreak = Math.round(46 * Math.max(1, LOOK / 620));
    for (i = 0; i < nStreak; i++)
      /* Drawn from the look's own generator (frnd). Once these shared the
         hill's: a `lane` field added and never read took one extra draw per
         streak, every generated hill changed, and a mechanics check that had
         nothing to do with the look started failing. */
      w.streaks.push({ x: frnd(-CHUTE, CHUTE), d: frnd(0, LOOK), len: frnd(40, 130),
                       a: frnd(0.05, 0.22) });
    /* The pool is sized for the thickest weather on the hill; a clear
       stretch simply draws less of it (air.n). */
    var nFlake = Math.round(120 * Math.max(1, (VIEW_W * VIEW_H) / (960 * 540)));
    for (i = 0; i < Math.min(nFlake, 300); i++)
      w.flakes.push({ x: frnd(-VIEW_W, VIEW_W), y: frnd(0, VIEW_H), v: frnd(0.4, 1.5),
                      r: frnd(1, 2.6), ph: frnd(0, 6.2832), sw: frnd(0.6, 1.5) });
    layRows(LOOK);
    return w;
  }

  function hardness() { return clamp(W.dist / HARD_OVER, 0, 1); }
  /* What the spawner decides about a row is keyed to where the ROW is, as
     if it were laid a fixed distance ahead of the player. It used to read
     the player's own distance at the moment the row was laid — and rows
     are laid as far ahead as the screen can see, so a tall phone laid the
     same row earlier, easier, and with different dice than a laptop did.
     SPAWN_LEAD is the stock look-ahead, so on an ordinary screen nothing
     moves by more than a few metres. */
  var SPAWN_LEAD = 620;
  function hardAt(d) { return clamp((d - SPAWN_LEAD) / HARD_OVER, 0, 1); }

  /* How far sideways the penguin can actually get while covering `step` of
     hill — simulated honestly from the worst case: already drifting the wrong
     way at full tilt, and tapping only now. Ice biomes turn lazily, so the
     current grip is part of the answer. The spawner is then allowed to ask
     for a fraction of that, rising with difficulty: at the top end the turn
     has to be near perfect, but it is never impossible. */
  /* The hill's own pace. The spawner proves every row against THIS, not
     against whatever the player is riding — and `slowRamp` only ever makes
     the player slower than it, which leaves more time to turn, never less.
     A perk that sped him up would have to be proved against instead. */
  function speedAt(d) { return Math.min(SPEED_MAX, SPEED0 + d * SPEED_RAMP); }
  function rampOf() { return perk().slowRamp || 1; }
  /* 0 at the top of the hill, 1 at terminal velocity. Everything that has
     to look faster reads off this one number. */
  function pace() { return clamp((W.speed - SPEED0) / (SPEED_MAX - SPEED0), 0, 1); }

  /* A row is laid down LOOK units before anyone rides it, and the hill may
     have changed by then. Biome length is measured in distance, so which ice
     will be underfoot when this row arrives is known exactly. */
  function gripAt(d) {
    var ahead = Math.max(0, d - W.dist);
    var i = W.biome + Math.floor((W.biomeT + ahead) / zoneLen());
    return BIOMES[zoneB(i)].grip;
  }

  /* How far sideways the penguin can actually get while covering `step` of
     hill, simulated from the worst case he can be in: already drifting the
     wrong way at full tilt, tapping only now, on the least grippy ice he
     will be standing on. The spawner may then ask for a fraction of that,
     rising with difficulty — near the top the turn has to be sharp, but it
     is never more than the physics allows. */
  function reachOver(step, hard, d) {
    var speed = speedAt(d);
    var frames = Math.max(1, Math.floor(step / speed));
    /* A row can land exactly on a zone boundary, where the penguin crosses
       the line in the same instant he reaches it. Sample just past the row
       as well, so the promise is made on the grip he will actually have
       underfoot rather than the one he had a frame earlier. */
    var t = TURN * Math.min(gripAt(d - step), gripAt(d), gripAt(d + 12));
    var x = 0, vx = -DRIFT * speed;
    for (var i = 0; i < frames; i++) { vx += (DRIFT * speed - vx) * t; x += vx; }
    return Math.max(0, x) * lerp(0.60, 0.93, hard);
  }
  function reachBetweenRows() { return W ? reachOver(W.lastStep, hardAt(W.nextRowD), W.nextRowD) : 0; }

  /* One stable number per (row, column). A marked run has to come out the
     same every time, so the sides cannot be random — but keying them to the
     column alone, as they were, gave every row the identical wall of trees
     and boulders all the way down the course. Mixing the row index in keeps
     it repeatable and stops it repeating. */
  function courseNoise(row, col, salt) {
    var n = (row * 73856093) ^ (col * 19349663) ^ (salt * 83492791);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  /* Which of several silhouettes a boulder or pine wears. Read off the
     rotation the spawner already gave it, so it is stable for a given
     object and deterministic on a marked run without a single spawn site
     having to change. Every pine used to be the identical spiky star and
     every boulder the identical capped lump — nine of them in one frame
     read as a tiled texture rather than a hillside. */
  function formOf(o, n) {
    return Math.floor(((o.rot * 5.21) % 1 + 1) % 1 * n) % n;
  }

  function rockPts() {
    var p = [];
    for (var k = 0; k < 9; k++) p.push(0.70 + frand() * 0.44);
    return p;
  }

  /* A marked run is read, not invented. Everything the generator would
     decide — where the opening is, how wide, what is in it — is already
     written down, so the hill comes out the same every single time. */
  /* ---- after a row is laid: nothing where it cannot be ----
     Things turned up under a bridge, over a crevasse, out on the bank,
     inside a boulder, and trees stood in the lava (owner, 12 Nov 2026):
     a row's fish and finds run on past it, and the bridge or crevasse that
     comes next is decided after they are laid. So once a row is down, this
     goes over what lies beyond the top of the screen and puts it right. It
     only ever takes a thing away, slides a pickup over or fits a drift
     smaller — it never draws a random number, so a seed is still the same
     hill for every creature. test/placement.js holds it to this. */
  var PICKUPS = { fish: 1, gold: 1, find: 1, bubble: 1, clock: 1, rush: 1, chill: 1, twin: 1, call: 1, gift: 1 };
  function bankEdge(d, side) { return runK(d) * (CHUTE + Math.sin(d * 0.011 + side * 2.1) * 9 + Math.sin(d * 0.03) * 4); }
  /* Where his middle stops against a bank. The bank is drawn winding (bankX,
     the same wobble as bankEdge), but the wall used to stand straight at
     CHUTE - PR: where the bank bowed out he bounced off clear ice, and a
     lane of ice that looked wide enough between the last boulder of a row
     and the bank (37-50 px, about 1 row in 22) was shut. Reported by
     players, 18 Nov 2026 ("you physically cannot get through some parts
     of the road"). Now the wall follows the bank as drawn, his body (the
     radius he is hit with) touching it; never nearer the middle than it
     stood, so no opening laid against the old wall gets narrower. */
  function wallAt(d, side) { var k = runK(d); return Math.max((CHUTE - PR) * k, bankEdge(d, side) - PR * 0.78 * k); }
  function laidReach(o) {                          // how far a thing reaches on the ice, as drawn
    if (o.t === 'drift') return o.r * 0.9;
    if (o.t === 'rock' || o.t === 'tree') return o.r * 0.9;
    return o.r || 0;
  }
  /* gathered once a row: what stands, and what spans the run */
  var tidySolids = [], tidySpans = [], tidyDrifts = [];
  function solidNear(x, d, rr, except) {          // a boulder, tree or geyser within rr of (x, d)
    for (var i = 0; i < tidySolids.length; i++) {
      var q = tidySolids[i];
      if (q === except || q._gone) continue;
      var need = laidReach(q) + rr, dx = q.x - x, dd = q.d - d;
      if (dx * dx + dd * dd < need * need) return q;
    }
    return null;
  }
  /* deep snow a pickup lies in: where his middle would be in the snow's
     slowing reach to take it (the radius bog() uses), with a little room */
  function driftNear(x, d) {
    for (var i = 0; i < tidyDrifts.length; i++) {
      var q = tidyDrifts[i];
      if (q._gone) continue;
      var need = q.r + PR * 0.6 + 2, dx = q.x - x, dd = q.d - d;
      if (dx * dx + dd * dd < need * need) return q;
    }
    return null;
  }
  function inSpan(o, rr) {                         // under a roof, over a crevasse, on a nunatak, on a ramp
    for (var i = 0; i < tidySpans.length; i++) {
      var q = tidySpans[i];
      if (q === o) continue;
      if (q.t === 'tunnel' && o.d + rr > q.d - 10 && o.d - rr < q.d + q.span + 20) return q;
      if (q.t === 'crevasse' && o.d + rr > q.d - 12 && o.d - rr < q.d + q.span + 12) return q;
      if (q.t === 'nunatak' && o.d > q.d - 10 && o.d < q.d + q.span + 10 &&
          Math.abs(o.x - q.x) < q.w / 2 + rr * 0.4) return q;
      if (q.t === 'ramp' && !PICKUPS[o.t] && Math.abs(o.x - q.x) < q.w / 2 * 1.2 + rr &&
          o.d + rr > q.d - 30 && o.d - rr < q.d + 26) return q;       // a boulder or geyser in the ramp
    }
    return null;
  }
  /* A fish or a find that fell under a bridge or over a crevasse is not
     thrown away: the shoal carries on past it, on the same line, its
     spacing halved, where the stretch beyond is kept clear of boulders.
     Thrown away, they took a fifth of the fish out of a run and the shop
     came that much slower (economy.js). */
  function pickupNear(o, d) {
    for (var i = 0; i < W.objects.length; i++) {
      var q = W.objects[i];
      if (q !== o && !q._gone && PICKUPS[q.t] && Math.abs(q.d - d) < 30 && Math.abs(q.x - o.x) < 30) return true;
    }
    return false;
  }
  function carryPast(o, q, rr) {
    var start = q.t === 'tunnel' ? q.d - 10 : q.d - 12, end = q.d + q.span + (q.t === 'tunnel' ? 20 : 12);
    var rel = o.x - chuteAt(o.d), nd = end + rr + 24 + Math.max(0, o.d - start) * 0.5;
    for (var tries = 0; tries < 4 && pickupNear(o, nd); tries++) nd += 34;
    o.d = nd; o.x = chuteAt(nd) + rel;
    return !inSpan(o, rr);
  }
  function tidyLaid() {
    var from = W.dist + PLAYER_Y / 0.9 + 60, out = [], i, o, any = false;
    tidySolids = []; tidySpans = []; tidyDrifts = [];
    for (i = 0; i < W.objects.length; i++) {
      o = W.objects[i];
      if (o.d + (o.span || 0) < from - 120) continue;                // long behind what is being judged
      if (o.t === 'rock' || o.t === 'tree' || o.t === 'geyser') tidySolids.push(o);
      else if (o.t === 'drift') tidyDrifts.push(o);
      else if (o.t === 'tunnel' || o.t === 'crevasse' || o.t === 'nunatak' || o.t === 'ramp') tidySpans.push(o);
    }
    /* first what stands (geysers, then boulders and trees), so a pickup is
       then judged against what is still there */
    for (var pass = 0; pass < 3; pass++) {
      for (i = 0; i < W.objects.length; i++) {
        o = W.objects[i];
        if (o._gone || o.d < from) continue;
        var t = o.t, rr = laidReach(o);
        if (pass === 0 && t !== 'geyser') continue;
        if (pass === 1 && t !== 'rock' && t !== 'tree' && t !== 'drift' && t !== 'gate') continue;
        if (pass === 2 && !PICKUPS[t]) continue;
        var c = chuteAt(o.d), rel = o.x - c, side = rel < 0 ? -1 : 1, edge = bankEdge(o.d, side);
        var sp = inSpan(o, rr);
        if (sp && !(PICKUPS[t] && (sp.t === 'tunnel' || sp.t === 'crevasse') && carryPast(o, sp, rr))) { o._gone = true; continue; }
        if (sp) { c = chuteAt(o.d); rel = o.x - c; side = rel < 0 ? -1 : 1; edge = bankEdge(o.d, side); }
        if (t === 'geyser') {
          if (Math.abs(rel) + rr > edge - 4 || solidNear(o.x, o.d, rr * 0.75, o)) o._gone = true;
        } else if (t === 'drift') {
          var fit = (edge - 4 - Math.abs(rel)) / 0.9;
          if (fit < 30) o._gone = true; else if (fit < o.r) o.r = fit;
        } else if (t === 'gate') {
          /* where the arc's two holes go: each as far out as its default,
             but drawn in off the bank and out of any boulder (looks only:
             what scores is o.w, which is not touched) */
          var hw0 = o.w / 2 + PR * 0.95;
          [-1, 1].forEach(function (k) {
            var h = hw0;
            /* in as far as half the scoring zone if it must: an arc a
               little narrower than what scores is generous, not unfair */
            while (h > o.w / 4 && (Math.abs(rel + k * h) + 12 > bankEdge(o.d, rel + k * h < 0 ? -1 : 1) ||
                                   solidNear(o.x + k * h, o.d, 10, null))) h -= 3;
            o[k < 0 ? 'hl' : 'hr'] = h;
          });
        } else if (PICKUPS[t]) {
          /* off the run: slid back on; inside a boulder: slid clear of it,
             whichever way is nearer; and if neither works, not there */
          var lim = edge - 6 - rr;
          if (Math.abs(rel) > lim) o.x = c + side * lim;
          if (solidNear(o.x, o.d, rr * 0.6, null)) {
            var moved = false;
            for (var step = 8; step <= 64 && !moved; step += 8) {
              for (var dir = -1; dir <= 1 && !moved; dir += 2) {
                var nx = o.x + dir * step, nrel = nx - c;
                if (Math.abs(nrel) > bankEdge(o.d, nrel < 0 ? -1 : 1) - 6 - rr) continue;
                if (!solidNear(nx, o.d, rr * 0.6, null)) { o.x = nx; moved = true; }
              }
            }
            if (!moved) o._gone = true;
          }
          /* in deep snow: slid out of it the nearer way, clear of boulders
             and the banks, or not there (reported by the owner, 18 Nov 2026:
             fish lay under the snow that slows him) */
          if (!o._gone && driftNear(o.x, o.d)) {
            var freed = false;
            for (var st2 = 8; st2 <= 80 && !freed; st2 += 8) {
              for (var dr2 = -1; dr2 <= 1 && !freed; dr2 += 2) {
                var nx2 = o.x + dr2 * st2, nrel2 = nx2 - c;
                if (Math.abs(nrel2) > bankEdge(o.d, nrel2 < 0 ? -1 : 1) - 6 - rr) continue;
                if (!solidNear(nx2, o.d, rr * 0.6, null) && !driftNear(nx2, o.d)) { o.x = nx2; freed = true; }
              }
            }
            if (!freed) o._gone = true;
          }
        }
      }
    }
    for (i = 0; i < W.objects.length; i++) {
      o = W.objects[i];
      if (!o._gone) { out.push(o); continue; }
      any = true; freeAll(o);
      if (o.t === 'fish' && W.course && W.fishTotal) W.fishTotal--;   // a marked run's count is of fish you can have
    }
    if (any) W.objects = out;
  }

  function spawnCourseRow(d) {
    var C = W.course;
    var cr = C.rows[C.i++];
    var prevStep = W.lastStep;
    W.lastStep = C.step;
    W.nextRowD += C.step;

    if (!cr) {                                       // past the last row
      if (W.finishD < 0) {
        /* The run-out used to be an empty chute and then the run simply
           stopped: nothing told you the course had ended, so the last two
           seconds read as a bug. Mark it on the hill instead — the glacier
           opens out into a bright apron of blue ice with seracs standing
           either side of the mouth. Natural, and visible from far enough
           back to see it coming. */
        W.finishD = d + 300;
        W.objects.push({ t: 'finish', x: place(0, W.finishD), d: W.finishD });
        /* (on the lava field, out past the channel: they stood in it) */
        var hot = !!biome().lava;
        for (var sk = 0; sk < 6; sk++) {
          var ss = sk < 3 ? -1 : 1, si = sk % 3;
          var sd = W.finishD + (si - 1) * 62;
          W.objects.push({
            t: 'deco', kind: 'rock',
            x: place(ss * (CHUTE + (hot ? 84 + 34 + si * 9 : 18 + si * 20)), sd), d: sd,
            r: 34 + si * 9, rot: sk * 1.7, pts: rockPts()
          });
        }
      }
      return;
    }
    W.lastGap = cr.gap;
    W.rows.push({ d: d, gap: cr.gap, gapW: cr.gapW,
                  reach: reachOver(prevStep, hardAt(d), d), step: prevStep });
    while (W.rows.length && W.rows[0].d < W.dist - BEHIND - 80) W.rows.shift();
    var ls = C.lessons && C.lessons[C.i - 1];
    if (ls) W.lessons.push({ d: d, key: ls.key, want: ls.want || 0, hint: ls.hint || null,
                             shown: false });

    function place(rel, dd) { return chuteAt(dd) + rel; }

    /* the Sakura line's koi, one in every opening while the event runs */
    if (W.koiOn && C.koi && !cr.crevasse) {
      var cks = hh(d, 19) < 0.5 ? -1 : 1, ckd = d + 40;
      W.objects.push({ t: 'koi', x: place(cr.gap + cks * Math.min(cr.gapW / 2 - 22, 20 + hh(d, 21) * 46), ckd), d: ckd,
                       r: 17, got: false, ph: hh(d, 23) * 6.28, v: Math.floor(hh(d, 25) * 3) });
    }

    if (cr.crevasse) {
      W.crevs++;
      W.objects.push({ t: 'ramp', x: place(cr.gap, d - RAMP_LEAD), d: d - RAMP_LEAD,
                       w: cr.gapW * (perk().rampWide || 1), used: false });
      W.objects.push({ t: 'crevasse', x: place(0, d), d: d, span: CREV_SPAN, passed: false });
      return;
    }
    if (cr.gate) {
      var cgw = cr.gapW * GATE_W * (perk().gateWide || 1);
      /* Fixed side, so a marked run stays the same run every time. */
      var coff = ((C.i % 2) ? 1 : -1) * (cr.gapW - cgw) * GATE_OFF;
      W.objects.push({ t: 'gate', x: place(cr.gap + coff, d), d: d,
                       w: cgw, passed: false });
    }

    /* The clearance either side of the opening is unchanged — only which
       thing stands where, how big and which way round. The wall is as solid
       as it was; it just stops looking stamped out. */
    var col = 0;
    var underRoof = d < (W.roofTo || -1e9);
    for (var x = -CHUTE + 26; !underRoof && x <= CHUTE - 26; x += 74) {
      col++;
      var n1 = courseNoise(C.i, col, 1), n2 = courseNoise(C.i, col, 2),
          n3 = courseNoise(C.i, col, 3), n4 = courseNoise(C.i, col, 4);
      /* Nudge it sideways first, then test the clearance against where it
         actually ends up. Testing the nominal column and shifting afterwards
         would let a boulder creep 11px into the opening and quietly narrow
         every course. */
      var jx = x + Math.round(n4 * 22) - 11;
      if (Math.abs(jx - cr.gap) < cr.gapW / 2 + 28) continue;
      var dd = d + Math.round(n1 * 38) - 19;
      W.objects.push({
        t: n2 < 0.58 ? 'tree' : 'rock',
        x: place(jx, dd), d: dd,
        r: 27 + Math.round(n3 * 11), rot: n4 * 6.28, pts: rockPts()
      });
    }
    spawnScenery(d);

    if (cr.fish) {
      var sweep = Math.min(58, cr.gapW / 2 + 8);
      for (var i = 0; i < 4; i++) {
        var fd = d + i * 46 - 44;
        W.objects.push({ t: 'fish', x: place(cr.gap + Math.sin(i * 0.85) * sweep, fd),
                         d: fd, r: 15, got: false, ph: i * 1.1 });
        W.fishTotal++;
      }
    }
    if (cr.gold)
      W.objects.push({ t: 'gold',
                       x: place(clamp(cr.gap + 120, -CHUTE + 24, CHUTE - 24), d + 20),
                       d: d + 20, r: 19, got: false, ph: 1.4 });
    if (cr.bubble)
      W.objects.push({ t: 'bubble', x: place(cr.gap, d + 90), d: d + 90, r: 24,
                       got: false, ph: 2.2 });
    if (cr.drift) {
      /* Alternating sides, and held inside the run: written against a row
         whose opening is already hard over, a fixed offset put the patch
         out on the bank where nobody would ever touch it. */
      var dsx = clamp(cr.gap + ((C.i % 2) ? -1 : 1) * 120, -CHUTE + 34, CHUTE - 34);
      W.objects.push({ t: 'drift', x: place(dsx, d + 20), d: d + 20,
                       r: 58, ph: 1.0 });
    }
    if (cr.geyser) {
      var gso = ((C.i % 2) ? 1 : -1), gsx = cr.gap + geyserOff(cr.gapW, gso);
      if (Math.abs(gsx) > CHUTE - 30) gsx = cr.gap + geyserOff(cr.gapW, -gso);
      if (Math.abs(gsx) <= CHUTE - 30)
        W.objects.push({ t: 'geyser', x: place(gsx, d), d: d,
                         r: GEYSER_R, ph: 0 });
    }
    ['chill', 'twin', 'call'].forEach(function (k, ki) {
      if (!cr[k]) return;
      W.objects.push({ t: k, x: place(clamp(cr.gap + 100, -CHUTE + 28, CHUTE - 28), d + 40),
                       d: d + 40, r: 22, got: false, ph: 0.4 + ki });
    });
    if (cr.rush)
      W.objects.push({ t: 'rush', x: place(cr.gap, d + 60), d: d + 60, r: 25,
                       got: false, ph: 1.6 });
    if (cr.tunnel) {
      var ts = C.step * 1.6;
      W.objects.push({ t: 'tunnel', x: place(0, d + 40), d: d + 40,
                       span: ts, ph: 1.1 });
      W.roofTo = Math.max(W.roofTo || -1e9, d + 40 + ts + 230);
    }
    if (cr.find)
      W.objects.push({ t: 'find',
                       x: place(clamp(cr.gap + 110, -CHUTE + 30, CHUTE - 30), d + 40),
                       d: d + 40, r: 23, got: false, ph: 0.8 });
  }

  /* The rows up to `to`. In Avalanche the chase's first 500 m are laid as
     anywhere else (the same hill as Freeride, row for row) and then
     cleared: no crevasse, no spine of rock, no rolling boulder, and of the
     pines and boulders a share that grows from an eighth to three fifths by
     the chase's end, off each one's own hash (a third to all of them still
     let 30% of first-timers fall in the first 20 s, the bot, 15 Dec 2026). */
  function layRows(to) {
    while (W.nextRowD < to) {
      var n0 = W.objects.length;
      spawnRow();
      if (W.mode === 'avalanche') chaseClear(n0);
    }
  }
  function chaseClear(n0) {
    for (var i = W.objects.length - 1; i >= n0; i--) {
      var o = W.objects[i];
      if (!(o.d < AV_CHASE)) continue;
      if (o.t === 'crevasse' || o.t === 'ramp' || o.t === 'nunatak' || o.t === 'roll' ||
          (solid(o) && hh(Math.round(o.d * 3 + o.x), 57) > lerp(0.12, 0.6, o.d / AV_CHASE))) {
        freeAll(o); W.objects.splice(i, 1);
      }
    }
  }
  function spawnRow() {
    var n0 = W.objects.length;
    W.layAt = null;
    spawnRowRaw();
    if (W.layAt !== null) { bendLay(n0, W.layAt, W.layGap); W.layAt = null; }
    tidyLaid();
  }
  function spawnRowRaw() {
    var d = W.nextRowD;
    if (W.course) return spawnCourseRow(d);
    /* The first: 40 s in without a throw of the dice, then the rest of its
       wait thrown only once there, so the hill a seed lays for the first
       40 s is what it was before there were bends at all. */
    if (W.bendsOn && W.bendNext < 0) { W.bendNext = d + bendGap(d, BEND_SEC0); W.bendWait = true; }
    if (W.bendsOn && W.bendWait && d >= W.bendNext) { W.bendWait = false; W.bendNext += bendGap(W.bendNext, rnd(0, BEND_SEC1 - BEND_SEC0)); }
    if (W.bendsOn && d >= W.bendNext && d > W.clearUntil && d > (W.roofTo || -1e9) && d > W.tunnelTo + 200 && d > W.forkTo - 3100)
      startBend(d);
    var hard = hardAt(d), at = d - SPAWN_LEAD;
    var gapW = lerp(215, 84, hard);
    var prevStep = W.lastStep;
    var reach = reachOver(prevStep, hard, d);

    var step = lerp(ROW_GAP0, ROW_GAP1, hard);
    var onBend = d < W.bendTo + 120;                  // a bend under this row: wider, further apart
    /* (the more so the easier the hill: by full difficulty a bend asks as
       much as the straight, or the hill would stop catching anyone) */
    if (onBend) { gapW = Math.min(gapW * lerp(BEND_WIDE, 1, hard), 2 * CHUTE - 48); step *= lerp(BEND_SPACE, 1, hard); }
    /* Past full difficulty the hill used to stop getting harder at all, and
       a good player could ride on for many minutes. The rows keep doubling
       up a little more often over the next stretch instead. Same single
       draw as before, so the dice are not disturbed — only the odds. */
    var past = clamp((at - HARD_OVER) / HARD_OVER, 0, 1);
    if (Math.random() < lerp(0, 0.3, hard) + 0.14 * past && !onBend) step *= 0.62;    // rows doubling up (never on a bend)
    W.lastStep = step;
    W.nextRowD += step;
    /* on a bend the run moves under him between rows: where he can be
       against it is shifted back by as much as it moved, its own winding
       with it (off a bend that winding is slight enough for the reach's
       margin to carry) */
    var lo = Math.max(-CHUTE + gapW / 2, W.lastGap - reach);
    var hi = Math.min(CHUTE - gapW / 2, W.lastGap + reach);
    if (onBend) {
      /* On a bend the run moves under him between rows, less what it
         carries him, and is wider across the screen. Every place across
         is tried against what he can reach from the last opening (the
         row's own record: where it really is), and the opening is laid
         within those he can. */
      var lr = W.rows.length ? W.rows[W.rows.length - 1] : { d: d - prevStep, gap: W.lastGap };
      var X1 = chuteAt(lr.d) + lr.gap, D1 = lr.d, glo = -CHUTE + gapW / 2, ghi = CHUTE - gapW / 2;
      var fLo = null, fHi = null, best = 0, bestMiss = 1e9;
      var tryAt = function (gc) {
        var op = bendOpen(gc, d), dd2 = op.d - D1;
        var own = op.x - X1 - carryBy(D1, op.d, lr.gap, op.x - chuteAt(op.d));
        var miss = Math.max(0, Math.abs(own) - reachOver(dd2, hard, d)) + Math.max(0, prevStep * 0.5 - dd2) * 4;
        if (miss <= 0) { if (fLo === null || gc < fLo) fLo = gc; if (fHi === null || gc > fHi) fHi = gc; }
        if (miss < bestMiss) { bestMiss = miss; best = gc; }
      };
      for (var gi = 0; gi <= 24; gi++) tryAt(lerp(glo, ghi, gi / 24));
      /* none on the coarse look: a closer one about the nearest miss (the
         places he can reach may lie between two of the first) */
      if (fLo === null) {
        var gs = (ghi - glo) / 24, b0 = best;
        for (gi = -12; gi <= 12; gi++) tryAt(clamp(b0 + gi * gs / 12, glo, ghi));
      }
      if (fLo === null) lo = hi = best;
      else { lo = fLo; hi = fHi; }
      W.bendMiss = fLo === null ? bestMiss : 0;
    }
    if (lo > hi) lo = hi = clamp(W.lastGap, -CHUTE + gapW / 2, CHUTE - gapW / 2);
    var gap = rnd(lo, hi);
    /* Coming off a fork the two ways have to become one again, and which
       one you took is not known here. The row that closes a fork is pinned
       to the point both sides were proved to reach. */
    if (W.forceGap !== null) {
      if (W.forceGapW) gapW = Math.min(W.forceGapW, 2 * CHUTE - 48);
      gap = clamp(W.forceGap, -CHUTE + gapW / 2, CHUTE - gapW / 2);
      W.forceGap = null; W.forceGapW = 0;
    }
    W.lastGap = gap;
    /* the row's record says where its opening really is: on a bend, turned
       with the row (an aiming player, or a test, goes for that) */
    var opn = onBend ? bendOpen(gap, d) : null;
    W.rows.push(opn ? { d: opn.d, gap: opn.x - chuteAt(opn.d), gapW: gapW * runK(opn.d), reach: reach, step: prevStep, at: d, miss: W.bendMiss }
                    : { d: d, gap: gap, gapW: gapW, reach: reach, step: prevStep });
    if (onBend) { W.layAt = d; W.layGap = gap; }
    while (W.rows.length && W.rows[0].d < W.dist - BEHIND - 80) W.rows.shift();

    /* Rows reason in chute-relative space, but every object is stored in
       absolute world x. Mixing the two put the rocks outside the run. */
    function place(rel, dd) { return chuteAt(dd) + rel; }

    /* Now and then the row is a crevasse instead. Nothing else is placed on
       it, and the stretch beyond stays clear so nobody lands on a boulder
       they were never given the chance to avoid. */
    /* The narwhal and the bear (1.3.16): their crossing is the easy way
       over, so on their hill more rows are crevasses, from the row's hash
       (after the dice, which are drawn as for anyone). */
    if (d > 1500 && d > W.clearUntil && !onBend && (Math.random() < lerp(0.05, 0.17, hard) ||
        (perk().crevMore > 0 && hh(Math.round(d), 71) < perk().crevMore))) {
      W.crevs++;
      var crv = { t: 'crevasse', x: place(0, d), d: d, span: CREV_SPAN, passed: false };
      /* The way over is one of two (1.3.5, the owner: either the span or the
         ramp, never both): half the crevasses have the ramp in the row's
         opening, the other half have the two lips joined there instead, a
         narrow span of ice ridden across without a jump. Either sits in the
         opening, so it is aimed at like any other gap. Which one is decided
         off the row's own hash, not the dice, so a seed lays the same hill. */
      /* The narwhal's ramp and the bear's span come on more of the
         crevasses for them (1.3.16, the owner: the nine creatures "barely
         felt" made to be felt): the same hash, the cut moved, so every
         other crevasse is as it was. The narrow span is where the
         crevasses kill (the bot, 15 Dec 2026: the bear's wider span took
         them from 17% of the falls to 3%); a ramp is the easy way over. */
      var spanCut = perk().spanShare || (perk().rampShare ? 1 - perk().rampShare : 0.5);
      if (hh(Math.round(d), 31) < spanCut) {
        /* the polar bear's perk (1.3.8): he crosses ice that would not hold
           anyone else, spreading his weight, so for him the span runs wider */
        crv.bx = place(gap, d); crv.bw = Math.max(64, gapW * 0.7) * (perk().spanWide || 1);
      } else {
        W.objects.push({ t: 'ramp', x: place(gap, d - RAMP_LEAD), d: d - RAMP_LEAD,
                         w: gapW * (perk().rampWide || 1), used: false });
      }
      W.objects.push(crv);
      W.clearUntil = d + CREV_SPAN + 200;
      return;
    }

    /* The landing lane is kept clear of things that can HURT you. It used to
       skip the whole row, fish included, which left long dead stretches and
       quietly made the run a good deal easier than it was meant to be. */
    var clearLane = d < W.clearUntil;
    /* the steepest part of a bend: only fish (the run slips off the side of
       a phone's screen there, and he is busy keeping up) */
    if (onBend && Math.abs(bendSlant(d)) > lerp(BEND_STEEP, BEND_STEEP1, hard)) clearLane = true;
    /* and a bend row whose opening could not be laid quite within his
       reach (a hair out, now and then, hard by the bank on a bend's
       outside): nothing on it that hurts either */
    if (onBend && W.bendMiss > 0) clearLane = true;

    spawnScenery(d);

    /* Narrower than the opening AND off to one side of it. Centred it was
       free score: the line that gets you through the row alive is the
       middle, and a gate on the middle is taken without deciding anything.
       Shifted over, it costs you the safest line to collect it. */
    var gateSide = 0;
    if (Math.random() < 0.15 && at > 900) {
      /* The walrus reads the blue ice, so for him the tongue of it is
         broader — he does not have to leave the safe line as far to be on
         it. Tripling what a gate pays without this made the perk a trap:
         it bought a reason to take a risk and nothing to make the risk
         smaller, and over 60 runs the walrus earned 90 coins against the
         100-fish mitten's 108. */
      var gw = gapW * GATE_W * (perk().gateWide || 1);
      var off = (Math.random() < 0.5 ? -1 : 1) * (gapW - gw) * GATE_OFF;
      W.objects.push({ t: 'gate', x: place(gap + off, d), d: d,
                       w: gw, passed: false });
      gateSide = off < 0 ? -1 : 1;
    }

    if (!clearLane) for (var x = -CHUTE + 26; x <= CHUTE - 26; x += rnd(62, 96)) {
      if (Math.abs(x - gap) < gapW / 2 + 28) continue;
      if (Math.random() > lerp(0.60, 0.94, hard)) continue;
      var dd = d + rnd(-26, 26);
      W.objects.push({
        t: Math.random() < 0.58 ? 'tree' : 'rock',
        x: place(x + rnd(-10, 10), dd), d: dd,
        r: rnd(26, 40), rot: rnd(0, 6.28), pts: rockPts()
      });
    }
    /* Mostly MORE strings, only a little longer: scaling both by the same
       factor multiplied out to nearly four times the fish, which is far more
       than one 850-fish skin should be worth. */
    /* ---- a perk may not change the HILL ----------------------------
       Everything below draws its random numbers BEFORE asking whether the
       thing it is placing exists, and always draws the same count. It
       reads oddly and it matters: a perk that gates a spawn used to change
       how many numbers came out of the stream on that row, so every row
       after it came out differently. Two skins were never riding the same
       hill, which is exactly what `economy.js` and `ladder.js` set out to
       compare. The seal looked 20% short of the free skin over twenty
       runs; most of that was the two of them being measured on different
       mountains. */
    var shoal = perk().shoal || 1;
    var longer = 1 + (shoal - 1) * 0.45;
    var shoalRoll = Math.random(), lenRoll = Math.random();
    var phase = rnd(0, 6.28), fishPh = [];
    for (var fp = 0; fp < 8; fp++) fishPh.push(rnd(0, 6.28));
    if (shoalRoll < Math.min(0.85, 0.3 * shoal)) {
      var n = Math.min(8, 2 + ((lenRoll * 3 * longer) | 0));
      /* The shoal weaves across the lane instead of sitting on the racing
         line. On the line it was free score that asked nothing of you — and
         it made the reach perk worthless, because you already passed within
         a few units of every fish. The sweep is kept inside the opening so
         chasing one never walks you into a boulder. */
      var sweep = Math.min(58, gapW / 2 + 8);
      for (var i = 0; i < n; i++) {
        var fd = d + i * 46 - 44;
        W.objects.push({ t: 'fish',
                         x: place(gap + Math.sin(phase + i * 0.85) * sweep, fd), d: fd,
                         r: 15, got: false, ph: fishPh[i] });
      }
    }
    /* an event's gift, in the opening and off its middle, so it is taken
       on purpose (it asks a lean, as the shoal does) */
    var gifted = false;
    if (W.giftsOn && d >= W.nextGiftD) {
      var gh = hh(d, 3), gside = hh(d, 5) < 0.5 ? -1 : 1, gfd = d + 30;
      W.objects.push({ t: 'gift', x: place(gap + gside * Math.min(gapW / 2 - 22, 26 + gh * 46), gfd), d: gfd,
                       r: 18, got: false, ph: hh(d, 7) * 6.28, v: Math.floor(hh(d, 9) * 3),
                       flip: hh(d, 13) < 0.5,       // some face the other way (the owner, 20 Nov 2026)
                       k: Math.floor(hh(d, 15) * 3) });  // and three kinds: a box, a round box, a cracker (1.3.3)
      W.nextGiftD = d + GIFT_EVERY * (0.8 + hh(d, 11) * 0.4);
      gifted = true;
    }
    /* the Thaw's sun, the same way, at the same pace, never in a row that
       has a gift (it waits for the next) */
    if (W.sunsOn && d >= W.nextSunD && !gifted) {
      var sh = hh(d, 17), sside = hh(d, 19) < 0.5 ? -1 : 1, sfd = d + 30;
      W.objects.push({ t: 'gift', k: 'sun', x: place(gap + sside * Math.min(gapW / 2 - 22, 26 + sh * 46), sfd), d: sfd,
                       r: 18, got: false, ph: hh(d, 21) * 6.28 });
      W.nextSunD = d + GIFT_EVERY * (0.8 + hh(d, 23) * 0.4);
      gifted = true;
    }
    /* ANIME's paper lantern, the same way and at the same pace, never in a
       row that has a gift or a sun */
    if (W.lanternsOn && d >= W.nextLanternD && !gifted) {
      var th = hh(d, 25), tside = hh(d, 27) < 0.5 ? -1 : 1, tfd = d + 30;
      W.objects.push({ t: 'gift', k: 'lantern', x: place(gap + tside * Math.min(gapW / 2 - 22, 26 + th * 46), tfd), d: tfd,
                       r: 18, got: false, ph: hh(d, 29) * 6.28 });
      W.nextLanternD = d + GIFT_EVERY * (0.8 + hh(d, 31) * 0.4);
    }
    var goldRoll = Math.random(), goldSide = Math.random() < 0.5 ? -1 : 1;
    var goldOff = rnd(90, 150), goldPh = rnd(0, 6.28);
    /* a third fewer than before 1.3.5 (0.13; the owner: a player of one week
       bought every upgrade and had golden fish left over); still off the
       opening, a lean away, where they are a reward. The roll is drawn as
       before, so the rest of the hill is unchanged. */
    if (goldRoll < Math.min(0.5, 0.087 * (perk().goldRate || 1)) && at > 1200) {
      var gd = d + 20;
      W.objects.push({ t: 'gold',
                       x: place(clamp(gap + goldSide * goldOff,
                                      -CHUTE + 24, CHUTE - 24), gd),
                       d: gd, r: 19, got: false, ph: goldPh });
    }
    /* Clock bubbles, in Time Rush only — and the dice for them are only
       rolled there, so the open hill draws exactly the same random numbers
       it always did and every Freeride check sees the same hills. Off the
       line like the golden fish: time is earned by leaning out for it.
       Thinner as the hill hardens, so a run cannot go on for ever. */
    if (W.mode === 'rush' && Math.random() < lerp(0.5, 0.1, hard)) {
      var cside = Math.random() < 0.5 ? -1 : 1, cdd = d + 60;
      W.objects.push({ t: 'clock',
                       x: place(clamp(gap + cside * rnd(60, 130), -CHUTE + 26, CHUTE - 26), cdd),
                       d: cdd, r: 27, got: false, ph: rnd(0, 6.28) });
    }
    /* Offered whether or not he is already carrying one: whether he is
       depends on when the row happens to be laid, which depends on the
       screen. Taking a second one simply keeps the one he has. */
    if (Math.random() < 0.055 && at > 1800) {
      var bd = d + 90;
      W.objects.push({ t: 'bubble', x: place(gap + rnd(-16, 16), bd), d: bd, r: 24,
                       got: false, ph: rnd(0, 6.28) });
    }
    /* A patch of deep soft snow. Never on the racing line's centre — it is
       a cost, not a wall, and it should be something you choose to clip. */
    if (Math.random() < 0.065 && at > 900) {
      var bd2 = d + rnd(-40, 60);
      W.objects.push({ t: 'drift',
                       x: place(clamp(gap + (Math.random() < 0.5 ? -1 : 1) * rnd(25, 130),
                                      -CHUTE + 40, CHUTE - 40), bd2),
                       d: bd2, r: rnd(40, 72), ph: rnd(0, 6.28) });
    }

    /* A meltwater geyser, standing off to one side of the opening. */
    if (Math.random() < 0.040 && at > 2600) {
      var side2 = Math.random() < 0.5 ? -1 : 1;
      /* a ring on this row is off to one side: the geyser goes to the
         other, or its spout stood in the ring's arc */
      if (gateSide) side2 = -gateSide;
      var gx2 = gap + geyserOff(gapW, side2);
      /* If that side has run out of chute, try the other one, and if
         neither fits, let the row go without a geyser rather than crowd
         the opening. */
      if (Math.abs(gx2) > CHUTE - 30 && !gateSide) gx2 = gap + geyserOff(gapW, -side2);
      if (Math.abs(gx2) <= CHUTE - 30)
        W.objects.push({ t: 'geyser', x: place(gx2, d), d: d,
                         r: GEYSER_R, ph: 0 });
    }
    /* The snow monkey's hot springs (1.3.16): on her hill a share of the
       rows have a geyser in the opening itself, where she passes, so it
       throws her over what comes next. Off the row's hash, not the dice:
       the hill is otherwise the same one. A geyser is never a danger. */
    else if (perk().geyserMore && at > 1200 && !gateSide &&
             hh(Math.round(d), 53) < perk().geyserMore) {
      W.objects.push({ t: 'geyser', x: place(gap, d), d: d,
                       r: GEYSER_R, ph: 0 });
    }

    /* The three readable finds. Each sits off the racing line like the
       golden fish does, so taking one costs you the safe line. */
    if (Math.random() < 0.030 && at > 1400) {
      var pk = ['chill', 'twin', 'call'][(Math.random() * 3) | 0];
      var kd = d + 50;
      W.objects.push({ t: pk,
                       x: place(clamp(gap + (Math.random() < 0.5 ? -1 : 1) * rnd(60, 130),
                                      -CHUTE + 28, CHUTE - 28), kd),
                       d: kd, r: 22, got: false, ph: rnd(0, 6.28) });
    }

    /* A drift of loose powder packed into a ball. Take it and he gathers
       it as he goes, and for a while nothing on the hill can stop him. */
    if (Math.random() < 0.013 && at > 2000 && at > W.lastRush + 2600) {
      var rd = d + 70;
      W.lastRush = d;               // spaced from the last one OFFERED, row by row
      W.objects.push({ t: 'rush',
                       x: place(clamp(gap + (Math.random() < 0.5 ? -1 : 1) * rnd(50, 120),
                                      -CHUTE + 30, CHUTE - 30), rd),
                       d: rd, r: 25, got: false, ph: rnd(0, 6.28) });
    }

    /* A snow bridge over the run: drifted snow that has arched across the
       chute and frozen there. You pass underneath it. It is not a hazard —
       it darkens the stretch it covers, so the line is harder to read
       without ever being hidden. */
    if (Math.random() < 0.035 && at > 2400 && d > W.tunnelTo + 900) {
      var tspan = rnd(300, 520);
      W.objects.push({ t: 'tunnel', x: place(0, d), d: d, span: tspan, ph: rnd(0, 6.28) });
      W.tunnelTo = d + tspan;
      /* The roof is solid, so anything standing under it would be a hazard
         the player cannot see. The bridge covers a clear stretch instead:
         it is a held breath, not a guessing game. */
      /* And a clear beat past the far mouth: you come out of a bridge with
         no idea what the hill is doing, so the first thing you meet must
         not already be on top of you. */
      W.clearUntil = Math.max(W.clearUntil, d + tspan + 260);
      W.roofTo = Math.max(W.roofTo || -1e9, d + tspan + 40);
    }

    /* A nodule of clear ice with something frozen into it. Rare on purpose:
       roughly one every eighty rows, so a long run turns up one or two and
       a short one usually turns up none. It sits off the racing line, like
       the golden fish, so finding one costs you something. */
    /* the wolverine's perk (1.3.8): her nose finds food buried deep under
       the snow, so for her there are far more of them (only the chance:
       where each is laid is as for anyone) */
    if (Math.random() < 0.012 * (perk().findRate || 1) && at > 1200) {
      var nd = d + 60;
      W.objects.push({ t: 'find',
                       x: place(clamp(gap + (Math.random() < 0.5 ? -1 : 1) * rnd(70, 140),
                                      -CHUTE + 30, CHUTE - 30), nd),
                       d: nd, r: 23, got: false, ph: rnd(0, 6.28) });
    }

    /* ---- the fork ---------------------------------------------------
       A nunatak: rock that never got buried, standing up through the run
       a little way past this row and splitting it in two. It is laid on
       the line the row was just proved to reach, so both ways past it ask
       the same of you — and the narrower of the two is the one with the
       gold down it. That is the whole idea: the first thing in the game
       you choose rather than dodge, chosen with the same single tap.

       It is laid last, after the row is finished, because the row has to
       be an ordinary one: you need somewhere proved to be standing when
       the rock comes into view. */
    if (d > 3000 && d > W.forkTo && !clearLane && Math.random() < 0.05) {
      var flead = 300, fspan = rnd(360, 580);
      /* Two limits on how big the rock may be. It may be no wider than he
         can get clear of by the time it is at its widest — and its flank
         may not recede faster than he can follow it back in on the far
         side, or there is no way back to the line the two lanes close on. */
      var fcap = Math.min(reachOver(flead + fspan * 0.5, hard, d + flead + fspan * 0.5)
                          - PR * 0.74 - 26,
                          fspan * 0.18);
      var fihw = Math.min(rnd(58, 104), fcap);
      var froomL = gap - fihw + CHUTE, froomR = CHUTE - gap - fihw;
      if (fihw >= 44 && froomL >= FORK_MIN && froomR >= FORK_MIN) {
        var fd0 = d + flead;
        W.objects.push({ t: 'nunatak', rel: gap, x: place(gap, fd0), d: fd0,
                         span: fspan, w: fihw * 2, ph: rnd(0, 6.28),
                         el: nunFacets(), er: nunFacets() });

        /* The tighter way past is the one that pays. Nothing is marked and
           nothing is explained: you can see both lanes and you can see
           where the gold is. */
        var frich = froomL < froomR ? -1 : 1, fwide = Math.max(froomL, froomR);
        /* Both strings run right alongside the rock rather than down the
           middle of their lane. That is the line the proof covers — the
           spawner guarantees he can get clear of the flank, not that he can
           get out to the bank — and it is the line worth riding, because a
           reward on the tight side is only a reward if it can be had. The
           figure is the one the cap above leaves room for: at PR * 1.15 it
           sat exactly on the limit, and a tap landing a frame late put him
           into the flank. */
        var fhug = fihw + PR * 1.05;
        var fcx = gap + frich * fhug;                   // the tight side
        var fpx = gap - frich * fhug;                   // the open one
        var fn = 3 + ((Math.random() * 3) | 0);
        for (var fi = 0; fi < fn; fi++) {
          var ffd = fd0 + 50 + fi * (fspan - 100) / Math.max(1, fn - 1);
          W.objects.push({ t: 'fish', x: place(fcx, ffd), d: ffd,
                           r: 15, got: false, ph: rnd(0, 6.28) });
          W.objects.push({ t: 'fish', x: place(fpx, ffd), d: ffd,
                           r: 15, got: false, ph: rnd(0, 6.28) });
        }
        var fgd = fd0 + fspan * 0.5;
        W.objects.push({ t: 'gold', x: place(fcx, fgd), d: fgd,
                         r: 19, got: false, ph: rnd(0, 6.28) });

        /* A row at the spine's far tip, pointing down the OPEN side, close
           in. It is the line anyone not going after the gold should be on,
           and it holds the aim inside a lane for as long as the rock is
           alongside. Without it the thing to steer at while the rock is
           still there is the opening past it, and the way to that opening
           runs through the rock. */
        W.rows.push({ d: fd0 + fspan, gap: gap - frich * (fihw + 46),
                      gapW: Math.min(fwide, 150), reach: reach, step: fspan });

        /* And past the tip the two lanes become one again. The closing
           opening is held wide enough to take both of them — it spans the
           rock's own width and a little more — so whichever side he rode,
           and however far out on it, he is already most of the way into
           it. A run-out as long as the run-in covers the rest. */
        W.nextRowD = fd0 + fspan + flead;
        W.lastStep = flead;
        W.lastGap = gap;
        W.forceGap = gap;
        W.forceGapW = Math.max(gapW, fihw * 2 + 110);
        W.clearUntil = Math.max(W.clearUntil, fd0 + fspan + flead * 0.6);
        W.forkTo = fd0 + fspan + flead + 3200;
        /* Blocks shed off the ends of it, sitting in the drift. They are
           scenery, not hazards — the lanes have to stay open — but they
           stop the rock from reading as one clean leaf dropped on the
           ice. */
        for (var fb = 0; fb < 3; fb++) {
          var fbd = fd0 + (fb === 0 ? frnd(-54, -16) : frnd(fspan + 10, fspan + 56));
          W.objects.push({ t: 'deco', kind: frand() < 0.8 ? 'rock' : 'tree',
                           x: place(gap + frnd(-26, 26), fbd), d: fbd,
                           r: frnd(14, 26), rot: frnd(0, 6.28), pts: rockPts() });
        }
        spawnScenery(fd0 + fspan * 0.4);
        spawnScenery(fd0 + fspan * 0.85);
      }
    }
    layRoll(d, gap, gapW, clearLane, onBend);
  }

  /* ---- the rolling boulder ------------------------------------------
     Laid last, on a finished ordinary row, off its own hash and never the
     dice, so a seed lays the same hill with it or without it (the rows,
     their openings, every stone the same: it only takes stones away). */
  var ROLL_BIG = { crevasse: 1, tunnel: 1, nunatak: 1, ramp: 1, geyser: 1, finish: 1 };
  function rollX(o, dist) { return o.xm + o.dir * ROLL_V * (dist - o.d); }
  function layRoll(d, gap, gapW, clear, onBend) {
    if (!W.rollsOn || clear || onBend || d < ROLL_FROM || d < W.rollNext) return;
    var key = Math.round(d);
    if (hh(key, 41) >= ROLL_P) return;
    /* nothing big on its row or beside it: it rolls along open ice */
    for (var i = 0; i < W.objects.length; i++) {
      var b = W.objects[i];
      if (ROLL_BIG[b.t] && b.d - 80 < d && b.d + (b.span || 0) + 80 > d) return;
    }
    var dir = hh(key, 43) < 0.5 ? -1 : 1, edge = CHUTE - 24, clr = gapW / 2 + ROLL_CLEAR;
    /* where it is when he meets the row: past the opening on its far side
       (it has rolled through in front of him) or short of it (it rolls on
       through behind him), whichever has room; neither, and no boulder */
    var farLo = gap + dir * clr, farRoom = edge - farLo * dir;
    var nearHi = gap - dir * clr, nearRoom = nearHi * dir + edge;
    var rel;
    if (farRoom > 0 && (nearRoom <= 0 || hh(key, 45) < 0.6)) rel = farLo + dir * farRoom * hh(key, 47);
    else if (nearRoom > 0) rel = nearHi - dir * nearRoom * hh(key, 47);
    else return;
    var c = chuteAt(d);
    var o = { t: 'roll', d: d, xm: c + rel, dir: dir, r: ROLL_R, x: 0, spin: hh(key, 49) * 6.28,
              seed: hh(key, 51), on: false, heard: false };
    o.x = rollX(o, W.dist);
    o.track = { d: d, x0: c - dir * (CHUTE + ROLL_R * 2), x1: o.x };
    /* what it has already rolled through, out of sight up the hill */
    for (i = W.objects.length - 1; i >= 0; i--) {
      var s = W.objects[i];
      if (!solid(s) || Math.abs(s.d - d) > ROLL_R * 0.9 + s.r * 0.75) continue;
      if ((s.x - o.x) * dir < ROLL_R * 0.9 && (s.x - o.track.x0) * dir > 0) { freeAll(s); W.objects.splice(i, 1); }
    }
    W.objects.push(o); W.tracks.push(o.track);
    W.rolls++;
    W.rollNext = d + ROLL_EVERY;
  }
  /* Each step: on along its row, through whatever stands there. */
  function rollPass() {
    var rolls = [], i, j;
    for (i = 0; i < W.objects.length; i++) if (W.objects[i].t === 'roll') rolls.push(W.objects[i]);
    for (i = W.tracks.length - 1; i >= 0; i--) if (W.tracks[i].d < W.dist - BEHIND - 60) W.tracks.splice(i, 1);
    for (var k = 0; k < rolls.length; k++) {
      var b = rolls[k], nx = rollX(b, W.dist), mv = nx - b.x;
      b.x = nx; b.spin += Math.abs(mv) / b.r; b.track.x1 = nx;
      var c = chuteAt(b.d), across = (nx - c) * b.dir + CHUTE;     // in from its own bank
      var sy = scrY(b.d), seen = sy > -b.r * 2 && sy < VIEW_H + b.r * 2;
      if (seen && !b.heard) { b.heard = true; Sfx.rumble(0.55); }
      if (!b.on && across > -b.r) {                                 // off the bank and onto the ice
        b.on = true;
        if (!SPARE) for (j = 0; j < 10; j++)
          W.puffs.push({ x: nx + frnd(-b.r, b.r), d: b.d + frnd(-b.r * 0.6, b.r * 0.6), life: 24, max: 24, s: frnd(5, 12) });
      }
      if (across > 2 * CHUTE + b.r * 2) {                           // into the far bank, and gone
        b.track.x1 = c + b.dir * (CHUTE + b.r);
        if (seen) for (j = 0; j < 12; j++)
          W.puffs.push({ x: c + b.dir * CHUTE + frnd(-14, 14), d: b.d + frnd(-b.r, b.r), life: 28, max: 28, s: frnd(6, 14) });
        freeAll(b); W.objects.splice(W.objects.indexOf(b), 1);
        continue;
      }
      for (j = W.objects.length - 1; j >= 0; j--) {
        var s = W.objects[j];
        if (!solid(s) || s.leap) continue;
        var reachR = b.r * 0.9 + s.r * 0.75;
        if (Math.abs(s.d - b.d) > reachR || Math.abs(s.x - nx) > reachR) continue;
        rollSmash(s, b, seen);
        freeAll(s); W.objects.splice(j, 1);
      }
      if (seen && !SPARE && b.on && W.t % 3 === 0)                  // snow thrown up behind it
        W.puffs.push({ x: nx - b.dir * b.r * 0.7, d: b.d + frnd(-b.r * 0.5, b.r * 0.5), life: 18, max: 18, s: frnd(4, 9) });
    }
  }
  /* A stone or a pine broken by the boulder: in pieces, and fish out of it */
  function rollSmash(s, b, seen) {
    W.rollSmashed++;
    if (seen) {
      Sfx.crunch();
      W.shake = Math.max(W.shake, Math.abs(s.d - W.dist) < 300 ? 6 : 3);
      if (Math.abs(s.d - W.dist) < 300 && (W.thumpT || 0) < 4) W.thumpT = 16;   // the camera nudges in and out
      for (var p = 0; p < 12; p++)
        W.puffs.push({ x: s.x + frnd(-s.r, s.r), d: s.d + frnd(-s.r, s.r), life: 26, max: 26, s: frnd(5, 13),
                       tint: s.t === 'tree' ? (p % 3 ? null : '#6f8f72') : (p % 3 ? null : '#b9ada0') });
      if (!W.chips) W.chips = [];
      for (var q = 0; q < (SPARE ? 6 : 12); q++) {
        var ca = frnd(-1.2, 1.2) + (b.dir > 0 ? 0 : Math.PI), cv = frnd(3, 8);
        W.chips.push({ x: s.x, d: s.d, vx: Math.cos(ca) * cv, vd: Math.sin(ca) * cv * 0.8,
                       a: frnd(0, 6.28), va: frnd(-0.3, 0.3), s: frnd(4, 10), life: 34, max: 34, dark: q % 3 === 0 });
      }
    }
    rollFish(s);
  }
  function landFree(x, d, r, except) {
    for (var i = 0; i < W.objects.length; i++) {
      var q = W.objects[i];
      if (q === except || q._gone) continue;
      if (q.t === 'rock' || q.t === 'tree' || q.t === 'geyser' || q.t === 'drift') {
        var need = laidReach(q) + (q.t === 'drift' ? PR * 0.6 : r * 0.6) + 4;
        if ((q.x - x) * (q.x - x) + (q.d - d) * (q.d - d) < need * need) return false;
      } else if (q.t === 'tunnel') { if (d + r > q.d - 14 && d - r < q.d + q.span + 24) return false; }
      else if (q.t === 'crevasse') { if (d + r > q.d - 16 && d - r < q.d + q.span + 16) return false; }
      else if (q.t === 'nunatak') { if (d > q.d - 14 && d < q.d + q.span + 14 && Math.abs(x - q.x) < q.w / 2 + r) return false; }
      else if (q.t === 'finish') { if (d + r > q.d - 14) return false; }
    }
    return true;
  }
  /* One or two fish out of each, leaping on down the hill from it; none in
     a marked run (there is no boulder there anyway), none that would come
     down behind him. Effects' numbers (frand), never the hill's. */
  function rollFish(s) {
    if (W.course || s.d < W.dist + 60) return;
    var nf = 1 + (frand() < 0.5 ? 1 : 0);
    for (var k = 0; k < nf; k++) {
      /* a few tries for a place it may land: not in another stone or pine,
         under a snow bridge, over a crack, on a nunatak or in deep snow
         (none free, no fish) */
      var fg = frand() < SMASH_GOLD, fr = fg ? 19 : 15, ld = 0, lx = 0, tr;
      for (tr = 0; tr < 6; tr++) {
        ld = s.d + frnd(50, 150);
        lx = clamp(s.x + frnd(-50, 50), chuteAt(ld) - CHUTE + 30, chuteAt(ld) + CHUTE - 30);
        if (landFree(lx, ld, fr, s)) break;
      }
      if (tr === 6) continue;
      W.objects.push({ t: fg ? 'gold' : 'fish', x: lx, d: ld, r: fr, got: false, ph: frnd(0, 6.28), bonus: true,
                       leap: { x0: s.x, d0: s.d, t: -k * 3, dur: SMASH_LEAP + k * 4 } });
    }
  }

  /* What is actually ON the ice. Long stretches of the run were a flat
     field of blue with a few streaks over it; real ice is cracked, has old
     air trapped in it, and keeps the grooves of everything that came down
     before you. All of it is pinned to world distance so it scrolls with
     the hill rather than crawling on the glass, and all of it is keyed to
     that distance so the same stretch looks the same every time.

     Called from inside drawChute's clip, so none of it can stray onto the
     banks. */
  function drawIceDetail(B) {
    if (SPARE) return;                 // grooves, cracks and air in the ice: looks only
    var i, k, d, y, cx, h;
    /* A mark in the ice is the ice with light taken out of it. Keying the
       colour to B.bankShade looked right and was invisible: on most of the
       hill the bank shade is within a few points of the ice it would be
       drawn on. Same neutral grey the bridge shadow uses, at the same
       biome-aware strength, halved — these are hairlines, not shadows. */
    var ink = roofInk(B) * 0.62;

    /* ---- old grooves: the lines left by everything that slid here ---- */
    ctx.strokeStyle = 'rgb(' + ROOF_RGB + ')';
    ctx.lineCap = 'round';
    var gstep = 420, gbase = Math.floor((W.dist - 400) / gstep) * gstep;
    for (i = 0; i < 6; i++) {
      d = gbase + i * gstep;
      y = scrY(d);
      if (y < -500 || y > VIEW_H + 200) continue;
      h = Math.abs(Math.sin(d * 0.0131));
      cx = scrX(chuteAt(d) + (h * 2 - 1) * CHUTE * 0.8 * runK(d));
      ctx.globalAlpha = ink * (0.34 + h * 0.26);
      ctx.lineWidth = 2 + h * 2;
      if (W.bends.length) {                           // on a bend the pair follows the run's curve
        var gr = (h * 2 - 1) * CHUTE * 0.8;
        for (k = 0; k < 2; k++) {
          ctx.beginPath();
          for (var gq = 0; gq <= 14; gq++) {
            var gu = gq / 14, gdd = d + 300 - gu * 560, gm = bendSlant(gdd), gk2 = Math.sqrt(1 + gm * gm);
            var gw = Math.sin(gu * 3.1416) * 10 * (1 - 2 * gu) + k * 13;
            var gx = scrX(chuteAt(gdd) + (gr + gw) / gk2), gy = scrY(gdd - (gr + gw) * gm / gk2);
            if (gq) ctx.lineTo(gx, gy); else ctx.moveTo(gx, gy);
          }
          ctx.stroke();
        }
        continue;
      }
      for (k = 0; k < 2; k++) {                       // a pair, like runners
        ctx.beginPath();
        ctx.moveTo(cx + k * 13, y - 300);
        ctx.bezierCurveTo(cx + k * 13 + 14, y - 150, cx + k * 13 - 10, y + 80,
                          cx + k * 13 + 6, y + 260);
        ctx.stroke();
      }
    }

    /* ---- cracks ---- */
    var cstep = 150, cbase = Math.floor((W.dist - 200) / cstep) * cstep;
    for (i = 0; i < 16; i++) {
      d = cbase + i * cstep;
      y = scrY(d);
      if (y < -260 || y > VIEW_H + 160) continue;
      h = Math.abs(Math.sin(d * 0.0217 + 1.3));
      cx = scrX(chuteAt(d) + (Math.sin(d * 0.0091) * CHUTE * 0.86 * runK(d)));
      var len = 40 + h * 110, wob = (h * 2 - 1), cm = W.bends.length ? bendSlant(d) : 0;   // on a bend it runs along the run
      ctx.globalAlpha = ink * (0.52 + h * 0.46);
      ctx.lineWidth = 1.4 + h * 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      var px2 = cx, py2 = y;
      for (k = 1; k <= 4; k++) {                      // a few kinked segments
        px2 += Math.sin(d * 0.03 + k * 2.1) * 22 + wob * 8 - cm * len / 4;
        py2 += len / 4;
        ctx.lineTo(px2, py2);
      }
      ctx.stroke();
      if (h > 0.62) {                                 // a branch off the main one
        ctx.beginPath();
        ctx.moveTo(cx - cm * len * 0.5, y + len * 0.5);
        ctx.lineTo(cx + wob * 46 - cm * (len * 0.5 + 34), y + len * 0.5 + 34);
        ctx.stroke();
      }
    }

    /* ---- air trapped in the ice, in clusters ---- */
    var bstep = 130, bbase = Math.floor((W.dist - 150) / bstep) * bstep;
    for (i = 0; i < 20; i++) {
      d = bbase + i * bstep;
      y = scrY(d);
      if (y < -200 || y > VIEW_H + 140) continue;
      h = Math.abs(Math.sin(d * 0.0331 + 2.7));
      if (h < 0.34) continue;
      cx = scrX(chuteAt(d) + Math.sin(d * 0.0073 + 2.1) * CHUTE * 0.88 * runK(d));
      for (k = 0; k < 5; k++) {
        var a2 = k * 1.9 + d * 0.01;
        var rr2 = 2 + ((k * 7 + i * 3) % 4);
        /* Trapped air is brighter than the ice, not darker, so plain white
           reads on every stretch including the dark ones. */
        ctx.globalAlpha = 0.22 + h * 0.20;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a2) * (9 + k * 7), y + Math.sin(a2) * (7 + k * 5),
                rr2, 0, 6.2832);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  /* A bend from d: its length at the hill's pace there, which way, its
     angle, and how much of its way the run carries him (c); now and then a
     second one the other way, turning in as the first turns straight.
     Nothing else special may sit on it. */
  function oneBend(d0, len, dir) {
    var sl = Math.tan(rnd(BEND_A0, BEND_A1) * Math.PI / 180);
    /* c: the part of its slant that carries him along, all of it (the
       owner, 15 Dec 2026; it was what he could not make himself, past
       0.45, so a gentle bend carried him not at all and a steep one 3/4) */
    return { d0: d0, len: len, dir: dir, s: sl, c: 1 };
  }
  function startBend(d) {
    var len = Math.round(speedAt(d) * BEND_FR), dir = Math.random() < 0.5 ? -1 : 1, end = d + len;
    W.bends.push(oneBend(d, len, dir));
    if (Math.random() < BEND_DOUBLE) {
      var d2 = d + len * (1 - BEND_EASE);
      var b2 = oneBend(d2, len, -dir);
      b2.second = true;
      W.bends.push(b2);
      end = d2 + len;
    }
    W.bendN++;
    W.bendTo = end;
    W.tunnelTo = Math.max(W.tunnelTo, W.bendTo);
    W.forkTo = Math.max(W.forkTo, W.bendTo + 200);
    W.bendNext = W.bendTo + bendGap(W.bendTo, rnd(BEND_SEC0, BEND_SEC1));
  }
  /* how far the hill runs in `sec` seconds from d, at its own pace */
  function bendGap(d, sec) {
    var x = d;
    for (var t = 0; t < sec; t++) x += speedAt(x) * 60 * Math.min(1, sec - t);
    return x - d;
  }
  /* How far the bends have carried the run sideways by d (carried: the
     part of it that carries him along too): the slant eases in on a
     smootherstep and out again (no jolt at either end), and this is its
     integral, F(t) = t^6 - 3t^5 + 2.5t^4. A bend wholly behind everything
     still drawn is folded into bendBase. */
  function bendF(t) { return t * t * t * t * (t * (t - 3) + 2.5); }
  function bendX(d, carried) {
    var x = carried ? W.bendBaseC || 0 : W.bendBase || 0;
    for (var i = 0; i < W.bends.length; i++) {
      var b = W.bends[i], u = (d - b.d0) / b.len, e = BEND_EASE, k = b.dir * b.s * b.len * (carried ? b.c : 1);
      if (u <= 0 || !k) continue;
      if (u >= 1) x += k * (1 - e);
      else if (u < e) x += k * e * bendF(u / e);
      else if (u < 1 - e) x += k * (e * 0.5 + u - e);
      else { var t = (u - 1 + e) / e; x += k * (e * 0.5 + 1 - 2 * e + e * (t - bendF(t))); }
    }
    return x;
  }
  /* the bends' slant at d, sideways per unit down (carried: the part that
     carries him) */
  function bendSlant(d, carried) { return (bendX(d + 1, carried) - bendX(d - 1, carried)) / 2; }
  /* The run is CHUTE wide each side square to its own way; across the
     screen, on a bend, that is wider by k = sqrt(1 + slant^2). */
  function runK(d) {
    if (!W || !W.bends || !W.bends.length) return 1;
    var m = bendSlant(d);
    return Math.sqrt(1 + m * m);
  }
  /* What a row on a bend laid as if the run went straight on (W.objects
     from `from`, the row at d, its opening g out), turned to stand square
     across the run there. It turns about its opening, which stays where
     the spawner proved he can reach it: a thing `rel` out goes as far from
     the opening along the run's own crossways, and what lay ahead of the
     row goes ahead along the run. (Turned about the middle of the run
     instead, two rows on a sharply changing bend closed up on its inside,
     and an opening there came nearer the last one than he can turn.)
     Turned things (the fish, the gates, the drifts, the finds) are drawn
     turned with it (o.a), a gate is crossed along its own slant (o.m, o.kw). */
  var TURNED = { gate: 1, fish: 1, gold: 1, gift: 1, clock: 1, rush: 1, find: 1, chill: 1, twin: 1, call: 1, koi: 1, drift: 1, bubble: 1 };
  function bendLay(from, d, g) {
    var m = bendSlant(d), k = Math.sqrt(1 + m * m);
    if (Math.abs(m) < 1e-4) return;
    for (var i = from; i < W.objects.length; i++) {
      var o = W.objects[i], L = o.x - chuteAt(o.d) - g, dd = d + (o.d - d) / k;
      o.d = dd - L * m / k;
      o.x = chuteAt(dd) + g * k + L / k;
      o.m = m; o.kw = k;               // (not o.k: a gift's k says which it is, a sun or a lantern)
      if (TURNED[o.t]) o.a = Math.atan(m);
    }
  }
  /* where a row's opening (g out, the row at d) is on a bend: as far out
     square to the run, so wider across the screen */
  function bendOpen(g, d) { return { x: chuteAt(d) + g * runK(d), d: d }; }
  /* What the bends carry him from d0 to d1, h0 and h1 his offsets from the
     middle of the run (across the screen) at the two ends: the carried part
     of their slant, and as much of the run's widening or narrowing across
     the screen where he is (as a bend eases straight the run narrows again,
     and one hard by the bank on its outside would otherwise have to come in
     faster than he can follow). stepCore carries him by it frame by frame. */
  function carryBy(d0, d1, h0, h1) {
    if (!W.bends.length) return 0;
    var k0 = runK(d0), k1 = runK(d1), dm = (d0 + d1) / 2, sT = bendSlant(dm);
    var ce = Math.abs(sT) > 1e-6 ? bendSlant(dm, true) / sT : 0;
    return bendX(d1, true) - bendX(d0, true) + ce * ((h0 / k0 + h1 / k1) / 2) * (k1 - k0);
  }
  /* Trees and boulders standing off the run itself. They never collide —
     they are there because on a wide screen the banks are most of the
     picture, and an empty field of snow reads as a bar rather than a place.
     They stay well clear of the bank edge so nothing looks like a hazard
     you were meant to dodge. */
  function spawnScenery(d) {
    var half = VIEW_W / 2 + 150;
    var room = half - CHUTE - 80;
    if (room < 60) return;
    var n = Math.min(5, 1 + Math.round(room / 230));
    for (var i = 0; i < n; i++) {
      var side = frand() < 0.5 ? -1 : 1;
      var dd = d + frnd(-95, 95), kind = frand() < 0.62 ? 'tree' : 'rock', fr = frand(), dr = frnd(19, 37);
      /* clear of the bank and of the lava channel that runs along it on
         the lava field (18 to 68 out), whatever the stretch: a tree used
         to stand in the lava */
      var out = 70 + dr + 14;
      W.objects.push({
        t: 'deco', kind: kind,
        x: chuteAt(dd) + side * (CHUTE + out + fr * Math.max(0, room + 80 - out)),
        d: dd, r: dr, rot: frnd(0, 6.28), pts: rockPts()
      });
    }
  }

  /* world position -> screen. One to one: no perspective anywhere. */
  function scrX(worldX) { return VIEW_W / 2 + (worldX - chuteHere()); }
  function scrY(d) { return PLAYER_Y - (d - W.dist); }

  /* --------------------------- input -------------------------- */
  function tap() {
    if (!W || W.state !== 'run') return;
    /* The tutorial's first tap only lets the hill go; it does not turn him,
       or the very first lesson would be answered before it was asked. */
    if (W.hold) { W.hold = false; lesson({ key: null }); return; }
    W.dir = -W.dir;
    W.taps++;                                        // every turn he is given (My profile's count, 11 Dec 2026)
    W.tapFlash = 8;
    W.tapPrev = W.lastTapT; W.lastTapT = W.t; W.tapX = W.px; W.tapD = W.dist; W.tapDir = W.dir;
    Sfx.turn();
    for (var i = 0; i < 4; i++)
      W.puffs.push({ x: W.px - W.dir * 8, d: W.dist - 6, life: 18, max: 18, s: frnd(5, 11) });
    /* He digs in to turn: his body gives for a moment, and the edge he
       carves throws a fan of snow out of the turn and behind him. */
    W.squash = 1;
    for (i = 0; i < 12; i++)
      W.spray.push({ x: W.px - W.dir * 6, d: W.dist - 4, vx: -W.dir * frnd(1.2, 4.2), vd: -frnd(0.5, 3.4),
                     life: 26, max: 26, s: frnd(1.6, 3.4) });
    /* The reindeer's hooves bite where everyone else skids: on slippery
       ice each turn throws a spray of ice chips, so the grip is seen. */
    if (perk().grip && biome().grip < 1)
      for (i = 0; i < 10; i++)
        W.puffs.push({ x: W.px - W.dir * frnd(4, 14), d: W.dist - frnd(0, 10), life: 20, max: 20,
                       s: frnd(3, 7), tint: '#e8fbff' });
  }

  /* ---------------------------- step -------------------------- */
  /* ---- the hill behind the menu ----
     On the title the hill is alive: the chosen animal sliding down it,
     weaving gently, the stretches going by. A demo, not a run — nothing on
     the ice but the scenery past the banks, nothing to hit, nothing scored
     or saved, and not a sound: every Sfx call it makes goes to a silent
     stand-in while it steps. Any real run simply replaces it. */
  var SILENT = null;
  function silentSfx() {
    if (SILENT) return SILENT;
    SILENT = {};
    for (var k in Sfx) SILENT[k] = typeof Sfx[k] === 'function' ? function () {} : Sfx[k];
    return SILENT;
  }
  /* It steers the way a player does — by turning, with a tap's give and
     spray — towards a line that weaves gently down the middle. */
  function demoPre() {
    W.objects = W.objects.filter(function (o) { return o.t === 'deco'; });
    W.invuln = 1e9; W.grace = 1e9; W.hold = false; W.lives = 0; W.zoneT = 0;
    var want = chuteAt(W.dist + 140) + Math.sin(W.dist * 0.0037) * CHUTE * 0.4;
    if ((want - W.px) * W.dir < -26 && W.t - (W.lastTapT || 0) > 24) {
      W.dir = -W.dir; W.lastTapT = W.t; W.squash = 1;
      for (var i = 0; i < 8; i++)
        W.spray.push({ x: W.px - W.dir * 6, d: W.dist - 4, vx: -W.dir * frnd(1.2, 4), vd: -frnd(0.5, 3),
                       life: 24, max: 24, s: frnd(1.4, 3) });
    }
  }
  /* and what the step just laid is cleared again before the frame is
     drawn: cleared only in demoPre, a bridge laid at the top of the view
     was painted for one frame and gone the next, a flash at the top of
     the title (the owner's recording, 23 Nov 2026, 1.3.6) */
  function demoPost() {
    W.speed = Math.min(W.speed, 5.2);
    W.objects = W.objects.filter(function (o) { return o.t === 'deco'; });
  }
  function step() {
    if (W && W.demo) {
      var keepS = Sfx; Sfx = silentSfx();
      try { demoPre(); stepCore(); if (W) demoPost(); } finally { Sfx = keepS; }
      return;
    }
    stepCore();
  }
  function stepCore() {
    W.t++;
    /* Where he is in his stride, advanced a frame at a time at the rate his
       speed sets now. It was W.t times that rate, so whenever the speed
       changed every frame of the run so far was re-timed at once: coming
       out of the tutorial's slow motion the flippers raced through dozens
       of strokes in a moment, as if the slowed ones had piled up. */
    W.gait = (W.gait || 0) + 0.15 + (W.state === 'run' && !W.hold ? W.speed : 0) * 0.038;
    if (W.shake > 0) { W.shake *= 0.86; if (W.shake < 0.05) W.shake = 0; }
    if (W.tapFlash > 0) W.tapFlash--;
    if (W.squash > 0) W.squash = Math.max(0, W.squash - 0.075);
    if (W.impact > 0) W.impact = Math.max(0, W.impact - 0.05);

    if (W.state !== 'run') {
      W.endT++;
      /* The end of a run in every mode: a crash, caught by the avalanche,
         time up on the clock: the camera leans in on him, slowly, as it
         ends (the owner, 15 Dec 2026: first for the crash, then "la
         avalansa si restul modurilor ... doar sa nu fie brusca si tare
         aproape"): about 3% by the end screen, on a soft spring. The run
         has stopped, so it hides nothing; back on the hill it comes out
         again (above). A line finished is left as it is. Only for looks. */
      if ((W.state === 'crash' || W.state === 'caught' || W.state === 'timeup') && !SPARE && !W.demo) zoomTo(1.05, 0.04);
      if (W.zoneT > 0) W.zoneT--;
      if (W.crashAt) W.crashAt.spin += 0.22;
      updPuffs(); updFlakes();
      /* Nothing ends the tutorial but its finish line: a crash puts him
         back on the hill a beat later, the row that got him cleared, and
         no life is spent — a lesson you can fail out of is a bad lesson. */
      /* In Time Rush a crash is paid for in seconds, not with the run. */
      if (W.state === 'crash' && W.mode === 'rush' && W.endT === 30) {
        W.lives++; revive(); W.revives--;
        W.timeT = Math.max(0, W.timeT - CRASH_COST); W.penT = 70;
        if (W.timeT <= 0) { W.state = 'timeup'; W.endT = 0; }
        return;
      }
      /* In Avalanche a crash does not end the run either: he is back on
         the hill a beat later. The snow does not wait while he is down,
         and that is the whole of the cost. */
      if (W.state === 'crash' && W.mode === 'avalanche') {
        avalancheStep(0);
        if (W.state === 'crash' && W.endT === 30) { W.lives++; revive(); W.revives--; }
        return;
      }
      if (W.state === 'crash' && W.course && W.course.tut && W.endT === 30) {
        W.lives++; revive(); W.revives--;
        lesson({ key: 'tut.oops' });
        readFor('tut.oops');
        return;
      }
      if (W.endT === 46 && hooks.over) hooks.over(runResult());
      return;
    }

    if (W.hold) { updPuffs(); updFlakes(); hud(); return; }

    var B = biome();
    reflexWatch();
    W.speed = Math.min(SPEED_MAX, SPEED0 + W.dist * SPEED_RAMP * rampOf())
              * slowmo() * bogged() * tutPace();
    if (W.bog > 0) W.bog--;
    var distWas = W.dist, hWas = W.bends.length ? W.px - chuteAt(W.dist) : 0;
    W.dist += W.speed;
    W.carryV = 0;
    if (W.bends.length) {
      W.carryV = carryBy(distWas, W.dist, hWas, hWas);  // a steep bend carries him part of its way
      W.px += W.carryV;
      if (W.bends[0].d0 + W.bends[0].len < W.dist - BEHIND - 400) {
        var ob = W.bends.shift(), ok = ob.dir * ob.s * ob.len * (1 - BEND_EASE);   // long behind: its sideways kept, the bend let go
        W.bendBase += ok; W.bendBaseC += ok * ob.c;
      }
    }
    stretchStep();
    /* The dragon opens his wings every kilometre and flies over everything
       for three seconds. He comes down in a moment's grace, as after a life,
       so nothing he lands on or beside can catch him. */
    if (perk().soar && W.state === 'run') {
      if (W.dist >= W.soarNext) {
        W.soarNext = W.dist + SOAR_EVERY;
        if (!airborne() && !rushing()) {
          var sl = perk().soarLen || SOAR_FRAMES;
          W.airSpan = W.speed * sl; W.airTo = W.dist + W.airSpan;
          W.soarT = sl; W.soarLen = sl; W.soars++;
          W.grace = Math.max(W.grace, sl + 50);
          W.shake = Math.max(W.shake, 6); W.tapFlash = 12;
          Sfx.jump();
          for (var sw = 0; sw < 22; sw++)
            W.puffs.push({ x: W.px + frnd(-30, 30), d: W.dist - frnd(0, 20), life: 28, max: 28, s: frnd(5, 12), tint: '#ffd0a0' });
        }
      }
      if (W.soarT > 0) W.soarT--;
    }
    W.score += W.speed * 0.25;

    /* In the fox's moment it is time that slows: his sideways pace slows
       with the hill's, so the line he is on keeps its slant, and only his
       turn keeps its own quickness. That is the reflex: the same tap turns
       him in a shorter stretch of the hill. */
    var rxEff = slowmo();
    if (W.reflexT > 0 || W.rxWas) W.vx *= rxEff / (W.rxEff || rxEff);
    W.rxWas = W.reflexT > 0; W.rxEff = rxEff;
    var target = W.dir * DRIFT * W.speed;
    /* A grip perk may only ever turn SHARPER. The spawner sizes every
       opening against the biome's own grip, so a sharper turn beats the
       promise rather than breaking it. */
    W.vx = lerp(W.vx, target, turnRate());
    W.px += W.vx;

    var c = chuteHere();
    var wl = wallAt(W.dist, -1), wr = wallAt(W.dist, 1);
    if (W.px < c - wl) { W.px = c - wl; W.dir = 1;  bank(); }
    if (W.px > c + wr) { W.px = c + wr; W.dir = -1; bank(); }
    W.tilt = lerp(W.tilt, clamp(W.vx / Math.max(1, W.speed), -1.1, 1.1), 0.18);

    if (W.rolls) rollPass();
    for (var i = W.objects.length - 1; i >= 0; i--) {
      var o = W.objects[i];
      /* A tunnel or a crevasse is not a point: its body reaches BACK up the
         screen from o.d, and the far end is the last part to leave the
         frame. Culling on o.d alone deleted a snow bridge a whole span
         early, so it vanished while a third of it was still in view. */
      if (o.d + (o.span || 0) < W.dist - BEHIND) {
        /* Counted here rather than where it is laid down: a rock that fell
           off the back of the world is one he actually got past. */
        if (o.t === 'nunatak') W.forks++;
        freeAll(o); W.objects.splice(i, 1); continue;
      }
      var dy = o.d - W.dist, dx = o.x - W.px;
      if (o.leap) {                                    // still in the air, out of a smashed rock
        if (++o.leap.t >= o.leap.dur) o.leap = null;
        else continue;
      }

      /* Reach only ever widens what he can PICK UP. The rock test below is
         untouched, so no perk can move the line between a clean pass and a
         crash — only how far he can lean for a fish. */
      /* While the call is up, every fish on the hill leans his way. It
         moves the fish, not his reach: a reach big enough to hoover the
         whole run would quietly swallow the gold off the far side too. */
      if (W.callT > 0 && (o.t === 'fish' || o.t === 'gold') && !o.got) {
        var cdx = W.px - o.x, cdd = W.dist + 60 - o.d;
        var cl = Math.sqrt(cdx * cdx + cdd * cdd);
        if (cl > 1 && cl < 320) {
          var pull = 2.6 * (1 - cl / 320);
          o.x += cdx / cl * pull * 3.4;
          o.d += cdd / cl * pull * 0.9;
        }
      }
      /* The reach is for fish, as both perks say (Mitten, Aurora). It used
         to take everything else too: with Mitten a casual rider came home
         with four times Snowcap's golden fish and more than twice the
         frozen finds, two and a half times what Seal, the golden-fish
         creature, brings in (the economy audit, 25 Nov 2026; the owner,
         30 Nov: fish only). Golden fish, finds and the power-ups are taken
         at the plain grab, the same for every creature. */
      var grab = (o.t === 'fish' || o.t === 'koi') ? (o.r + PR) * (perk().reach || 1)
               : o.t === 'gold' ? (o.r + PR) * (perk().goldReach || 1) : o.r + PR;
      if ((o.t === 'fish' || o.t === 'gold' || o.t === 'bubble' || o.t === 'find' ||
           o.t === 'rush' || o.t === 'chill' || o.t === 'twin' || o.t === 'call' ||
           o.t === 'clock' || o.t === 'gift' || o.t === 'koi') && !o.got &&
          Math.abs(dy) < grab && Math.abs(dx) < grab) {
        o.got = true;
        var tone = '#bfe4ff';
        /* A fish only a reach perk could take (outside the plain grab) goes
           in the purse but leaves the run of catches as it was: neither a
           step up nor a miss. The x2/x3 is for fish the player steered to;
           with Mitten's long reach it used to climb by itself (the owner,
           22 Nov 2026). */
        var plain = o.r + PR, steered = Math.abs(dy) < plain && Math.abs(dx) < plain;
        if (o.t === 'fish')      {
          if (steered) comboUp(); else W.lvGain++;
          var tw = W.twinT > 0 ? 2 : 1;                    // the twin fish: every catch counts twice
          W.fish++; W.score += 25 * comboMult() * tw; W.fishFrom = W.dist;
          W.coins += ((W.fish <= FIRST_CATCH) ? 2 : 1) * tw;   // early catch pays double
          Sfx.berry();
        }
        else if (o.t === 'gold') {
          if (steered) comboUp(); else W.lvGain++; W.gold++; W.fishFrom = W.dist; W.score += 150 * comboMult(); Sfx.gold(); tone = '#ffd83d'; W.tapFlash = 12;
          fx('gold');
        }
        else if (o.t === 'find') { W.finds++; W.score += 60; Sfx.gold(); tone = '#fff0b0'; W.tapFlash = 16; fx('find'); }
        else if (o.t === 'koi') { W.kois++; W.score += 25 * comboMult(); Sfx.gold(); tone = '#ff9a5a'; W.tapFlash = 8; }
        else if (o.t === 'gift') {                       // the event's only: no points, no fish
          var sunny = o.k === 'sun', lit = o.k === 'lantern';
          if (sunny) W.suns++; else if (lit) W.lanterns++; else W.gifts++;
          if (sunny && Sfx.sun) Sfx.sun(); else if (lit && Sfx.lantern) Sfx.lantern(); else if (Sfx.gift) Sfx.gift(); else Sfx.berry();
          tone = sunny ? '#ffd86a' : lit ? '#ffb48a' : '#ffb3b3'; W.tapFlash = 8; fx('gift');
        }
        else if (o.t === 'clock') {
          W.timeT += clockGain(); W.clocks++; W.lvGain += clockGain() - Math.round(CLOCK_GAIN * boost('clock')); Sfx.gold(); tone = '#d8ffb0'; W.tapFlash = 10; fx('clock');
        }
        else if (o.t === 'chill') {
          W.chillT = lasts('chill', CHILL_FRAMES); Sfx.bubble(); tone = '#bfe4ff'; W.tapFlash = 14;
        }
        else if (o.t === 'twin') {
          W.twinT = lasts('twin', TWIN_FRAMES); Sfx.gold(); tone = '#ffe08a'; W.tapFlash = 14;
        }
        else if (o.t === 'call') {
          W.callT = lasts('call', CALL_FRAMES); Sfx.berry(); tone = '#9fe8ff'; W.tapFlash = 14;
        }
        else if (o.t === 'rush') {
          if (W.rushT <= 0) { W.rollFrom = W.t; snowBurst(16, 1); }
          W.rushT = lasts('rush', RUSH_FRAMES); W.rushes++; fx('rush');
          Sfx.excite(true);
          Sfx.bubble(); tone = '#ffffff'; W.tapFlash = 18; W.shake = Math.max(W.shake, 10);
        }
        else                     { W.shield = Math.max(W.shield | 0, 1); Sfx.bubble(); tone = '#9fe8ff'; W.tapFlash = 12; }
        for (var b = 0; b < (o.t === 'fish' ? 7 : 15); b++)
          W.puffs.push({ x: o.x, d: o.d, life: 22, max: 22, s: frnd(4, 11), tint: tone });
      }
      if (o.t === 'ramp' && !o.used && o.d <= W.dist) {
        o.used = true;
        if (Math.abs(dx) < o.w / 2) {
          W.airSpan = AIR_DIST * (perk().rampBoost || 1);
          W.airTo = W.dist + W.airSpan;
          W.jumps++;
          W.shake = Math.max(W.shake, 5);
          Sfx.jump();
          for (var j = 0; j < 12; j++)
            W.puffs.push({ x: W.px + frnd(-14, 14), d: W.dist - frnd(0, 16),
                           life: 24, max: 24, s: frnd(5, 12) });
        }
      }
      if (o.t === 'crevasse' && !o.passed && o.d <= W.dist) {
        o.passed = true;
        /* over the span of ice: the lips meet there, nothing to fall into */
        if (o.bw && !airborne() && Math.abs(W.px - o.bx) < o.bw / 2) { W.spans++; continue; }
        /* Nothing on the hill may stop a rush, or catch him in the grace
           after he has just spent a life. A hole that killed him while the
           screen says he cannot be hurt is the nastiest kind of surprise;
           the momentum carries him over instead. */
        /* nor in the moment after a touchdown (1.3.16): thrown far by a
           geyser he could come down just short of a lip with no time to
           reach its ramp or span (the snow monkey's falls in them went
           from 6 to 10 in 30 runs), and what he comes down on is never
           to end it (the touchdown, below) */
        if ((rushing() || W.grace > 0 || W.t - (W.landT == null ? -1e9 : W.landT) < 30) && !airborne()) {
          W.airSpan = AIR_DIST * (perk().rampBoost || 1);
          W.airTo = W.dist + W.airSpan;
          W.jumps++;
          Sfx.jump();
          continue;
        }
        /* the raven's perk (1.3.8): a bird cannot fall into a hole. At the
           lip he gives two beats of his wings and glides over it, landing
           with a touchdown's moment of safety as from any jump. Not counted
           as a jump (the tasks and trophies stay what they were). */
        if (perk().glide && !airborne()) {
          W.airSpan = AIR_DIST * (perk().glideLen || 1); W.airTo = W.dist + W.airSpan;
          W.glides = (W.glides || 0) + 1;
          Sfx.jump();
          for (var rq = 0; rq < 10; rq++)
            W.puffs.push({ x: W.px + frnd(-22, 22), d: W.dist + frnd(-6, 10), life: 22, max: 22, s: frnd(4, 9) });
          continue;
        }
        if (!airborne()) {
          /* The bubble is told to take one crash, and a fall down a
             crevasse is a crash. It used to be the one hit it silently did
             not cover, so a player carrying it died to the thing they had
             paid to be protected from. It carries you across rather than
             putting you back on ice that is not there. */
          if (W.shield > 0) {
            shieldBurst();
            W.airSpan = AIR_DIST * (perk().rampBoost || 1);
            W.airTo = W.dist + W.airSpan;
            W.shake = 14; W.tapFlash = 12;
            Sfx.bubble();
            for (var bq = 0; bq < 18; bq++)
              W.puffs.push({ x: W.px + frnd(-18, 18), d: W.dist + frnd(-10, 10),
                             life: 28, max: 28, s: frnd(5, 13), tint: '#9fe8ff' });
          } else { crash(o); continue; }
        }
      }
      if (o.t === 'gate' && !o.passed && o.d - (o.m || 0) * (W.px - o.x) < W.dist) {   // a gate on a bend stands along its slant
        o.passed = true;
        if (Math.abs(dx) * (o.kw || 1) < o.w / 2) {
          var gb = perk().gateBonus || 1;
          o.scored = true; o.passT = W.t;    // green means you took it,
          W.gates++;                         // not merely that it is behind you
          comboUp();
          W.score += Math.round(50 * gb) * comboMult();
          W.lvGain += (Math.round(50 * gb) - 50) * comboMult();
          W.coins += Math.round(2 * gb);       // gates pay the shop as well
          Sfx.gate(); W.tapFlash = 10; fx('ring');
          if (W.mode === 'avalanche') {
            var before = W.avGap;
            W.avGap = Math.min(AV_CAP, W.avGap + lerp(AV_PUSH0, AV_PUSH1, hardAt(W.dist)));
            W.avPushN = W.avGap - before; W.avPush = 50;
          }
        }
      }
      /* plain circle overlap, in the very pixels being drawn */
      /* Deep snow: he wades. Not a hazard, a tax — and because it only
         ever slows him, it cannot break a row that was proved at pace. */
      if (o.t === 'drift') {
        var bdx = o.x - W.px, bdd = o.d - W.dist;
        if (bdx * bdx + bdd * bdd < (o.r + PR * 0.6) * (o.r + PR * 0.6)) {
          W.bog = 8;
          /* the musk ox ploughs: a bow wave of snow thrown both ways, every
             frame, where anyone else only wades */
          if (perk().bogImmune) {
            if (!o.ploughed && perk().bogScore) {
              o.ploughed = true;
              W.score += perk().bogScore * comboMult(); W.lvGain += perk().bogScore * comboMult();
            }
            for (var pw = 0; pw < 2; pw++)
              W.puffs.push({ x: W.px + (pw ? 1 : -1) * frnd(10, 26), d: W.dist + frnd(0, 14),
                             life: 24, max: 24, s: frnd(6, 13), tint: '#ffffff' });
          } else if (W.t % 5 === 0)
            W.puffs.push({ x: W.px + frnd(-14, 14), d: W.dist - 10,
                           life: 22, max: 22, s: frnd(4, 9) });
        }
        continue;
      }
      /* The spine. It is read off the same curve the painter draws, so the
         clear ice at its tips really is clear ice. */
      if (o.t === 'nunatak') {
        if (W.dist > o.d - 6 && W.dist < o.d + o.span + 6 &&
            !airborne() && W.invuln <= 0 && !rushing()) {
          var nnx = chuteHere() + o.rel, nrel = W.px - nnx;
          if (nrel > -(nunEdge(o, W.dist, -1) + PR * 0.74) &&
              nrel <  (nunEdge(o, W.dist,  1) + PR * 0.74)) {
            /* The raven, from level 5 (1.3.16): now and then he lifts
               over the spine of rock as he glides over a crevasse, clear
               to its far end; then it is a while before he can again. */
            if (perk().spineGlide && W.t >= (W.spineGlideAt || 0)) {
              W.airSpan = Math.max(AIR_DIST * (perk().glideLen || 1), o.d + o.span + 40 - W.dist);
              W.airTo = W.dist + W.airSpan;
              W.glides = (W.glides || 0) + 1; W.spineGlides = (W.spineGlides || 0) + 1;
              W.spineGlideAt = W.t + Math.round(3600 / perk().spineGlide);
              Sfx.jump();
              for (var sq = 0; sq < 10; sq++)
                W.puffs.push({ x: W.px + frnd(-22, 22), d: W.dist + frnd(-6, 10), life: 22, max: 22, s: frnd(4, 9) });
            }
            else if (W.shield > 0) { shieldBurst(); W.shake = 16; }
            else { crash({ x: nnx, d: W.dist, r: 40 }); continue; }
          }
        }
        continue;
      }
      /* A geyser, while it is up, throws him over what lies ahead. */
      if (o.t === 'geyser') {
        var gw = perk().geyserWide || 1;
        if (geyserUp(o) && !rushing() && !airborne() &&
            Math.abs(o.x - W.px) < o.r * 0.62 * gw + PR * 0.7 &&
            Math.abs(o.d - W.dist) < o.r * 0.62 * gw + PR * 0.7) {
          /* the snow monkey rides the spout further (1.3.16) */
          W.airSpan = AIR_DIST * (perk().rampBoost || 1) * (perk().geyserFar || 1);
          W.airTo = W.dist + W.airSpan;
          W.geyserThrows = (W.geyserThrows || 0) + 1;
          W.shake = Math.max(W.shake, 10); W.tapFlash = Math.max(W.tapFlash, 8);
          Sfx.jump();
          for (var gw = 0; gw < 18; gw++)
            W.puffs.push({ x: W.px + frnd(-16, 16), d: W.dist - frnd(-8, 20),
                           life: 26, max: 26, s: frnd(5, 13), tint: '#bfe8ff' });
        }
        continue;
      }
      /* The rolling boulder: like a standing one, but where it is now. The
         rush breaks it, a jump clears it, the mammoth tramples it, the
         bubble saves him once; anything else, and the run is over. A close
         pass is a close call like any other (below). */
      if (o.t === 'roll' && !airborne() && dx * dx + dy * dy < hitR(o) * hitR(o)) {
        if (rushing() || (perk().smash && W.invuln <= 0)) {
          /* a boulder rolling at him broken by the snowball: rare, and
             it pays a medallion's part (ui.js, the owner, 16 Dec 2026) */
          if (rushing()) { W.smashed++; W.rollBroken++; W.score += 20; if ((W.thumpT || 0) < 4) W.thumpT = 16; } else W.tramples = (W.tramples || 0) + 1;
          W.shake = Math.max(W.shake, 10);
          Sfx.crash();
          for (var rb = 0; rb < 16; rb++)
            W.puffs.push({ x: o.x + frnd(-o.r, o.r), d: o.d + frnd(-o.r, o.r),
                           life: 28, max: 28, s: frnd(5, 14), tint: rb % 3 ? null : '#b9ada0' });
          smashFish(o, true);
          freeAll(o); W.objects.splice(i, 1);
          continue;
        }
        if (W.invuln <= 0) {
          if (W.shield > 0) {
            shieldBurst(); W.shake = 16; W.tapFlash = 12;
            Sfx.pop(); fx('save');
            for (var rq = 0; rq < 20; rq++)
              W.puffs.push({ x: W.px + frnd(-16, 16), d: W.dist + frnd(-12, 12),
                             life: 26, max: 26, s: frnd(5, 13), tint: '#9fe8ff' });
          } else crash(o);
        }
      }
      /* Rushing, he goes through it. The boulder is removed rather than
         merely ignored, so it cannot come back round and kill him at the
         moment the rush runs out. */
      if (solid(o) && rushing() && !airborne() &&
          Math.abs(o.x - W.px) < o.r * 0.9 + PR * 0.8 &&
          Math.abs(o.d - W.dist) < o.r * 0.9 + PR * 0.8) {
        W.smashed++; W.score += 20;
        W.shake = Math.max(W.shake, 8);
        if ((W.thumpT || 0) < 4) W.thumpT = 16;              // the camera nudges in and out
        Sfx.crash();
        for (var sm = 0; sm < 10; sm++)
          W.puffs.push({ x: o.x + frnd(-o.r, o.r), d: o.d + frnd(-o.r, o.r),
                         life: 26, max: 26, s: frnd(5, 13) });
        smashFish(o, perk().smash && o.t === 'rock');
        freeAll(o); W.objects.splice(i, 1);
        continue;
      }
      /* A close call: how near he came, kept while the thing is beside
         him, and paid out once it is behind him untouched. */
      if ((solid(o) || o.t === 'roll') && !o.nearDone) {
        if (Math.abs(dy) < 70) {
          var nd = Math.sqrt(dx * dx + dy * dy) - hitR(o);
          if (o.near === undefined || nd < o.near) o.near = nd;
        }
        if (dy < -20) {
          o.nearDone = true;
          if (o.near !== undefined && o.near >= 0 && o.near < CLOSE_GAP * (perk().closeWide || 1) &&
              W.state === 'run' && !airborne() && !rushing() && W.grace <= 0) {
            W.closes++; W.score += Math.round(15 * (perk().closeBonus || 1)) * comboMult();
            W.lvGain += (Math.round(15 * (perk().closeBonus || 1)) - 15) * comboMult();
            /* A PERFECT is a close call he made himself: the tap that turned
               him away from this very obstacle came in the last moment —
               within about half a second before he reached it, or while he
               was alongside it — and he scraped past. A close call with no
               such tap is just CLOSE. `lead` is how far ahead the obstacle
               was at the tap; below zero he was already level with it. */
            var lead = o.d - W.tapD;
            if (lead > -hitR(o) && lead <= W.speed * 33 && W.tapDir * (W.tapX - o.x) > 0) {
              /* PERFECTs within three seconds of each other chain: x2, x3...
                 each one worth that much more, the flourish climbing */
              W.perfChain = (W.t - W.lastPerfT <= PERF_CHAIN) ? W.perfChain + 1 : 1;
              W.perfChainBest = Math.max(W.perfChainBest, W.perfChain);
              W.lastPerfT = W.t;
              W.perfects++; W.perfT = 50;
              W.perfX = o.x + (W.px > o.x ? 1 : -1) * hitR(o) * 0.8; W.perfD = o.d;
              comboUp();
              W.score += 40 * W.perfChain * comboMult();
              W.tapD = -1e9;                       // one PERFECT per tap
              Sfx.perfect(W.perfChain); fx('perfect');
            } else {
              /* how close: within a few pixels of the edge it is RAZOR!,
                 its own word, colour and sound, and worth a little more
                 (1.3.14; the owner chose steps by distance, 13 Dec 2026) */
              /* (the same few pixels for every creature: the leopard's wider
                 close calls would have made hers 18, wider than anyone's
                 CLOSE!; her double points are still paid on it) */
              var razor = o.near < RAZOR_GAP;
              W.closeT = 55; W.closeX = o.x; W.closeK = razor ? 2 : 1;
              if (razor) { W.razors++; W.score += Math.round(10 * (perk().closeBonus || 1)) * comboMult(); Sfx.razor(); fx('razor'); }
              else { Sfx.close(); fx('close'); }
            }
          }
        }
      }
      /* a fish that went by uncaught breaks the run of catches */
      if (o.t === 'fish' && !o.got && !o.missed && !o.bonus && dy < -30) {   // (a thrown one does not count against him)
        o.missed = true;
        /* (only a run of catches is worth keeping: with none, the shrug
           waited for one, rather than being spent on nothing) */
        if (W.comboKeep > 0 && W.combo > 0) {         // the puffin shrugs one off,
          W.comboKeep--; W.keepT = 40; W.lvGain++;    // and the combo pill shows it
          Sfx.bubble();
          for (var kp = 0; kp < 12; kp++)
            W.puffs.push({ x: W.px + frnd(-20, 20), d: W.dist + frnd(-10, 16), life: 24, max: 24,
                           s: frnd(4, 9), tint: '#ffd36b' });
        }
        /* the emperor's never falls below his floor (1.3.16): x2 at
           level 1, x3 at level 10 */
        else W.combo = Math.min(W.combo, perk().comboFloor || 0);
      }
      if (solid(o) && W.invuln <= 0 && !rushing() && !airborne() &&
          dx * dx + dy * dy < hitR(o) * hitR(o)) {
        /* The reindeer, from level 5 (1.3.16): sure-footed, a pine or a
           boulder only caught at its edge he glances off, set back beside
           it, and rides on; caught square it stops him as it would anyone.
           (The bot, 15 Dec 2026: half of its falls on them were touches
           with his middle more than nine tenths of the way out.) */
        var gz = perk().graze || 0, hr0 = hitR(o);
        if (gz > 0 && Math.abs(dx) > hr0 * (1 - gz)) {
          var gside = dx > 0 ? -1 : 1;                  // the side of it he is on
          W.px = o.x + gside * (Math.sqrt(Math.max(0, hr0 * hr0 - dy * dy)) + 0.5);
          if (!o.grazed) {
            o.grazed = true; W.grazes = (W.grazes || 0) + 1;
            W.shake = Math.max(W.shake, 4);
            for (var gp = 0; gp < 6; gp++)
              W.puffs.push({ x: W.px - gside * frnd(4, 12), d: W.dist + frnd(-6, 10), life: 18, max: 18, s: frnd(3, 7) });
          }
          continue;
        }
        /* the woolly mammoth's perk (1.3.8): six tonnes of him, and a
           boulder in his way is not a crash but a heap of stones, with fish
           in every one. Only boulders: a pine still stops him (from level 5
           a small one does not, below). Before the
           bubble, so the bubble is kept for what he cannot break. Not the
           rush's smash (it scores nothing, and the trophies stay theirs). */
        /* and from level 5 (1.3.16) the smaller pines too: a share of the
           sizes a pine comes in (26 to 40), the smallest first */
        if (perk().smash && (o.t === 'rock' ||
            (o.t === 'tree' && perk().smashTree > 0 && o.r <= 26 + 14 * perk().smashTree))) {
          var pine = o.t === 'tree';
          if (pine) W.pines = (W.pines || 0) + 1;            // (the album counts boulders)
          else W.tramples = (W.tramples || 0) + 1;
          W.shake = Math.max(W.shake, 10);
          Sfx.crash();
          for (var tp = 0; tp < 14; tp++)
            W.puffs.push({ x: o.x + frnd(-o.r, o.r), d: o.d + frnd(-o.r, o.r),
                           life: 28, max: 28, s: frnd(5, 14), tint: tp % 3 ? null : (pine ? '#6f8f72' : '#b9ada0') });
          /* and the stones of it, thrown out round him (a pine: its snow) */
          if (!W.chips) W.chips = [];
          for (var tc = 0; tc < (pine ? 0 : 14); tc++) {
            var ca = frnd(0, 6.2832), cv = frnd(3, 8.4);
            W.chips.push({ x: o.x + Math.cos(ca) * o.r * 0.4, d: o.d + Math.sin(ca) * o.r * 0.4,
                           vx: Math.cos(ca) * cv, vd: Math.sin(ca) * cv * 0.8 + W.speed * 0.5,
                           a: frnd(0, 6.28), va: frnd(-0.3, 0.3), s: frnd(5, 11), life: 36, max: 36, dark: tc % 3 === 0 });
          }
          smashFish(o, true);
          freeAll(o); W.objects.splice(i, 1);
          continue;
        }
        if (W.shield > 0) {
          shieldBurst(); W.shake = 16; W.tapFlash = 12;
          Sfx.pop(); fx('save');
          for (var q = 0; q < 20; q++)
            W.puffs.push({ x: W.px + frnd(-16, 16), d: W.dist + frnd(-12, 12),
                           life: 26, max: 26, s: frnd(5, 13), tint: '#9fe8ff' });
        } else crash(o);
      }
    }

    layRows(W.dist + LOOK);

    if (W.wasAir && !airborne()) {                   // touchdown
      W.wasAir = false;
      /* You cannot be killed by whatever you happen to come down on. The
         alternative was clearing the hill for as far as the longest possible
         flight, which with a ramp-boosting skin meant hollowing out 600
         units of run every time — the landing lane is for looks now, and
         this is what actually makes the landing fair. */
      W.invuln = Math.max(W.invuln, 30);
      W.landT = W.t;                                   // (a lip just after it carries him over)
      Sfx.land(); fx('land');
      W.shake = Math.max(W.shake, 9);
      for (var lp = 0; lp < 16; lp++)
        W.puffs.push({ x: W.px + frnd(-20, 20), d: W.dist - frnd(0, 18),
                       life: 26, max: 26, s: frnd(5, 14) });
    }
    if (airborne()) W.wasAir = true;

    if (W.course && W.finishD > 0 && W.dist >= W.finishD && W.state === 'run') {
      W.state = 'finish'; W.endT = 0; W.rushT = 0; Sfx.excite(false);
      Sfx.zone(); fx('finish');
      for (var fp = 0; fp < 22; fp++)
        W.puffs.push({ x: W.px + frnd(-26, 26), d: W.dist + frnd(-16, 16),
                       life: 34, max: 34, s: frnd(5, 14), tint: '#ffe08a' });
    }

    tutorial();
    if (W.mode === 'rush' && W.state === 'run') {
      /* the clock runs a frame a frame; in the fox's moment it slows with
         the hill, so the moment costs him no time (only more forgiving) */
      W.timeAcc += W.reflexT > 0 ? reflexK() : 1;
      var tick = Math.floor(W.timeAcc); W.timeAcc -= tick; W.timeT -= tick;
      if (W.timeT <= 0) {
        W.timeT = 0; W.state = 'timeup'; W.endT = 0; W.rushT = 0;
        Sfx.excite(false); Sfx.zone(); fx('timeup');
      }
    }
    if (W.mode === 'avalanche' && W.state === 'run') avalancheStep(W.speed);
    var fsn = freerideSnow();
    if (fsn > 0 && W.t % 330 === 0 && Sfx.rumble) Sfx.rumble(0.35 + 0.65 * fsn);
    /* The groove his belly cuts in the ice, a point every few units of
       hill, broken where he flies; kept only as far back as can be seen. */
    var tr = W.trail, lastT = tr[tr.length - 1];
    if (airborne()) { if (lastT && lastT.x !== null) tr.push({ x: null, d: W.dist }); }
    else if (!lastT || W.dist - lastT.d >= 7)
      /* with where he is in his stride and which way he faces, so an
         animal that runs can leave its footprints where its feet came down */
      tr.push({ x: W.px, d: W.dist, rush: W.rushT > 0, g: W.gait || 0,
                a: Math.atan2(W.vx + (W.carryV || 0), Math.max(W.speed, 3)) * 0.85 });
    while (tr.length && tr[0].d < W.dist - BEHIND - 40) tr.shift();
    /* the camera draws back with pace (7% at full speed), and leans in a
       little on a close call */
    var zt = 1 - 0.07 * pace();
    /* and on a steep bend, a little more, so more of the turn is on the
       screen; never so far that the top of it shows what is not laid yet */
    if (W.bends.length) {
      var steepK = clamp((Math.abs(bendSlant(W.dist + 260)) - 0.5) / 1.0, 0, 1);
      if (steepK > 0) zt = Math.max(Math.min(zt, 1 - 0.07 * pace() - 0.2 * steepK), Math.min(zt, PLAYER_Y / (LOOK - 30)));
    }
    if (W.closeT > 0 || W.perfT > 30) zt = Math.min(1, zt + 0.04);
    /* Avalanche: as the snow closes in behind him the camera draws back a
       little, up to 3%, so more of it is in sight (the owner, 15 Dec 2026,
       asked for the camera's moves in the avalanche too). Gentle, on the
       same spring; only for looks. */
    if (W.mode === 'avalanche' && !SPARE && !W.demo) zt -= 0.03 * clamp(1 - (W.avGap - 60) / 200, 0, 1);
    /* The camera's moves for what he does (the owner, 15 Dec 2026:
       "apropierea si departarea camerei pentru unele actiuni"): on a RAZOR!
       or a PERFECT it leans in on him, about 4% at most; a smash by the
       snowball or by the rolling boulder near him nudges it in about 2% and
       out (thumpT); a crash, below. Gently: the owner, the same day, found
       9% and a quick lean "prea brusc si prea tare", so the camera moves as
       a spring with no overshoot (zoomTo), starting and stopping softly.
       Only for looks: not at low effects, not on the title's hill. Leaning
       in hides a little of what is ahead, so each is short. In every mode
       (Freeride, Time Rush, Avalanche, the lines): nothing here asks which. */
    var kick = 0;
    if (W.thumpT > 0) W.thumpT--;
    if (!SPARE && !W.demo) {
      if ((W.closeT > 10 && W.closeK === 2) || W.perfT > 5) kick = 0.05;
      if (W.thumpT > 0) kick = Math.max(kick, 0.045);
    }
    zoomTo(zt + kick, kick ? (W.thumpT > 0 ? 0.1 : 0.07)
                     : W.zoom > zt + 0.005 ? 0.06
                     : (W.closeT > 0 || W.perfT > 30) ? 0.08 : 0.04);
    if (W.penT > 0) W.penT--;
    if (W.closeT > 0) W.closeT--;
    if (W.keepT > 0) W.keepT--;
    if (W.perfT > 0) W.perfT--;
    /* The catch multiplier: say it when it rises (COMBO x2, with a chime)
       and when a miss or a crash takes it away. The emperor's head start
       is said too, as the run begins. */
    var mNow = comboMult();
    if (mNow > W.multWas) { W.multT = 75; W.multUp = mNow; if (!W.demo) Sfx.combo(mNow); }
    else if (mNow < W.multWas) { W.multT = 55; W.multUp = 0; }
    W.multWas = mNow;
    if (W.multT > 0) W.multT--;
    if (W.zoneT > 0) W.zoneT--;
    if (W.invuln > 0) W.invuln--;
    shieldBack();
    if (W.rushT > 0) {
      /* As the ball breaks he comes out of it in a hop, over whatever the
         ball was rolling through, and lands with the touchdown's moment of
         safety (asked for by the owner, 17 Nov 2026: breaking out among
         the boulders and dying at once was a poor end to a rush). The hop
         lasts the same time at any speed and counts as no jump. */
      if (W.rushT === ROLL_OUT && W.state === 'run' && !airborne()) {
        W.airSpan = Math.max(160, W.speed * 36);
        W.airTo = W.dist + W.airSpan;
        Sfx.jump();
      }
      if (--W.rushT === 0) { Sfx.excite(false); snowBurst(22, 1.25); W.grace = Math.max(W.grace, 30); }
    }
    if (W.grace > 0) W.grace--;
    if (W.chillT > 0) W.chillT--;
    if (W.reflexT > 0) {
      /* held right down while what it is for is still ahead (as long as
         it can hold), then eased out */
      if (W.reflexD && W.dist < W.reflexD + 44 && W.reflexN < REFLEX_FRAMES)   // (past it: out of a boulder's reach)
        W.reflexT = Math.max(W.reflexT, 16);
      W.reflexT--; W.reflexN++;
    }
    /* the fox's moment counts as a save once he is past what it was for */
    if (W.reflexD && W.dist > W.reflexD + 40) { W.reflexD = 0; W.reflexSaves++; }
    if (W.sightT > 0) W.sightT--;
    if (W.twinT > 0) W.twinT--;
    if (W.callT  > 0) W.callT--;
    if (!W.course) W.biomeT += W.speed;
    /* Carry the overshoot over instead of dropping it: zeroing here makes
       every zone a fraction longer than the last, and the drift eventually
       puts gripAt() in the wrong biome when it places a row near a border.
       A marked run never changes zone at all. */
    if (!W.course && W.biomeT >= zoneLen()) {
      W.biomeT -= zoneLen(); W.biome++; Sfx.zone(); W.tapFlash = 14; W.zoneT = ZONE_SHOW;
      if (Sfx.mood) Sfx.mood(biome().mood || 'base');
    }

    updPuffs(); updFlakes();
    hud();
  }

  /* ---- the tutorial ----
     Each lesson belongs to a row. A line is shown as its row comes into
     view; a lesson that wants a direction is raised earlier — as soon as
     the row before it is behind him — so there is room left to make the
     turn once he has tapped. */
  function lesson(msg) { if (hooks.lesson) hooks.lesson(msg); }
  function tutorial() {
    var C = W.course;
    if (!C || !C.tut) return;
    for (var i = 0; i < W.lessons.length; i++) {
      var L = W.lessons[i];
      if (L.shown) continue;
      var at = L.want ? Math.min(C.step * 0.95, PLAYER_Y + 60) : PLAYER_Y - 30;
      if (L.d - W.dist > at) continue;
      L.shown = true;
      if (L.want && W.dir !== L.want) {
        W.tutWait = L;
        lesson({ key: L.key, want: L.want, wait: true });
      } else if (L.want) {
        /* Already going the right way, by luck or by the bank turning him:
           say so instead of asking for a tap that would turn him wrong. */
        lesson({ key: 'tut.going', want: L.want });
        readFor('tut.going');
      } else {
        lesson({ key: L.key, hint: L.hint });
        readFor(L.key);
      }
    }
    if (W.tutWait && W.dir === W.tutWait.want) {
      W.tutWait = null;
      lesson({ key: 'tut.nice', ok: true });
      readFor('tut.nice');
    }
    if (W.tutRead > 0) W.tutRead--;
    /* The hill eases to a stop while a tap is asked for and eases back off
       after it — never a jump. Lines that only tell you something no
       longer slow it at all: each one used to drop the hill to 60% for
       two and a half seconds, and over a whole lesson the speed lurched up
       and down twenty-odd times, which reads as a game that stutters. */
    /* tutK runs in a straight line (to a stop in half a second, back up in
       0.4 s) and the pace follows it through an S-curve, so the change
       starts and ends softly — an exponential ease made its biggest jump
       on the very first frame, which is the lurch this is here to stop. */
    /* While a tap is asked for the hill does not stop at once: it settles
       into slow motion (45%) and only comes to rest if nobody has tapped by
       the time the opening is close. A player who answers in a second
       never sees it stop at all — stopping dead right after the start was
       a second interruption on top of the first. */
    /* and while a line is up to be read, slow motion too (55%), for as
       long as that line takes to read in the player's language */
    var want = W.tutRead > 0 ? 0.55 : 1;
    if (W.tutWait) {
      var left = W.tutWait.d - W.dist;
      want = left > 110 ? 0.45 : 0.45 * clamp((left - 20) / 90, 0, 1);
    }
    if (W.tutK > want) W.tutK = Math.max(want, W.tutK - 1 / 30);
    else W.tutK = Math.min(want, W.tutK + 1 / 24);
  }
  /* How long a line holds the hill in slow motion: time to read it, from
     its length in the language being shown — two seconds at the least,
     five at the most. */
  function readFor(key) {
    var txt = String(tr(key, '')).replace(/<[^>]+>/g, '');
    W.tutRead = Math.round(clamp(80 + txt.length * 2.4, 120, 300));
  }
  /* Slower is always safe — every row is proved at full pace — so the
     tutorial may bring the hill to a stop while it waits for a tap. */
  function tutPace() {
    if (!W.course || !W.course.tut) return 1;
    var k = W.tutK === undefined ? 1 : W.tutK;
    return k * k * (3 - 2 * k);
  }
  /* While the hill is held for a tap: the edges dim and a ring pulses
     round him, so the stop reads as the game handing him the move, not as
     the game stalling. */
  function drawTutWait() {
    if (!W.course || !W.course.tut || !W.tutWait) return;
    var k = clamp((1 - W.tutK) / 0.55, 0, 1);
    ctx.save();
    var g = ctx.createRadialGradient(VIEW_W / 2, PLAYER_Y - 60, VIEW_H * 0.2, VIEW_W / 2, PLAYER_Y - 60, VIEW_H * 0.9);
    g.addColorStop(0, 'rgba(6,20,52,0)');
    g.addColorStop(1, 'rgba(6,20,52,' + (0.42 * k).toFixed(3) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    var ph = (W.t % 50) / 50;
    ctx.strokeStyle = 'rgba(255,255,255,' + ((1 - ph) * 0.85 * k).toFixed(3) + ')';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(scrX(W.px), PLAYER_Y, 34 + ph * 46, 0, 6.2832); ctx.stroke();
    ctx.restore();
  }

  /* A word said over something near the edge of the hill is slid in so all
     of it is on the screen: centred on a rock at the side, PERFECT! (and
     ИДЕАЛЬНО!, ¡PERFECTO! wider still) lost half its letters. */
  function onScreenX(x, w) {
    var m = 8 + w / 2;
    return m * 2 >= VIEW_W ? VIEW_W / 2 : clamp(x, m, VIEW_W - m);
  }
  /* Two steps by how near (1.3.14): CLOSE! in yellow, and nearer still
     RAZOR!, a size up, ice-white into blue, with a pop as it comes and a
     cut of light either side of it. PERFECT! (the tap that made it) is the
     step above both, drawn by itself below. */
  function drawCloseCall() {
    if (!W.closeT) return;
    var razor = W.closeK === 2;
    var a = Math.min(1, W.closeT / 18), rise = (55 - W.closeT) * 0.9;
    var pop = razor ? 1 + Math.max(0, W.closeT - 45) * 0.035 : 1;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = '800 ' + (razor ? 29 : 26) + 'px "Baloo 2", "Comic Sans MS", system-ui, sans-serif';
    var tx = scrX(W.px), ty = PLAYER_Y - 62 - rise;
    var word = razor ? tr('hud.razor', 'RAZOR!') : tr('hud.close', 'CLOSE!');
    if ((perk().closeBonus || 1) > 1) word += ' \u00d7' + Math.round(perk().closeBonus * 10) / 10;   // the leopard's double, said
    var ww = ctx.measureText(word).width;
    tx = onScreenX(tx, (ww + 6) * pop);
    ctx.translate(tx, ty); ctx.scale(pop, pop);
    ctx.lineWidth = razor ? 7 : 6; ctx.strokeStyle = '#062a78';
    ctx.strokeText(word, 0, 0);
    if (razor) {
      var g = ctx.createLinearGradient(0, -22, 0, 4);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#6fd8ff');
      ctx.fillStyle = g;
    } else ctx.fillStyle = '#ffe066';
    ctx.fillText(word, 0, 0);
    if (razor) {                                    // the cut of light, either side
      var cl = 1 - W.closeT / 55;
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.9 * (1 - cl)).toFixed(3) + ')';
      ctx.lineCap = 'round'; ctx.lineWidth = 2.6;
      for (var sd = -1; sd <= 1; sd += 2) {
        var x0 = sd * (ww / 2 + 8), x1 = sd * (ww / 2 + 8 + 12 + cl * 16);
        ctx.beginPath(); ctx.moveTo(x0, -6); ctx.lineTo(x1, -14); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x0, 2); ctx.lineTo(x1 + sd * 4, 2); ctx.stroke();
      }
    }
    ctx.restore();
  }
  /* The PERFECT: a spark where he scraped past the obstacle, and the word
     over it, so it is plain what was dodged and where. Not real speed: the
     spawner proves each row at the hill's own pace (reachOver at speedAt),
     and on the Glacier a 6% burst would cost about a sixth of the sideways
     reach that proof relies on. */
  function drawPerfect() {
    if (!W.perfT) return;
    var a = Math.min(1, W.perfT / 16), rise = (50 - W.perfT) * 1.1, pop = 1 + Math.max(0, W.perfT - 40) * 0.04;
    var sx = scrX(W.perfX), sy = scrY(W.perfD);
    /* the spark on the obstacle's edge, flaring out and fading */
    var sp = 1 - W.perfT / 50;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - sp * 1.4);
    ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';
    for (var k = 0; k < 8; k++) {
      var ang = k * 0.785 + 0.2, r0 = 4 + sp * 10, r1 = 10 + sp * 34 * (k % 2 ? 0.6 : 1);
      ctx.lineWidth = k % 2 ? 2 : 3.2;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(ang) * r0, sy + Math.sin(ang) * r0);
      ctx.lineTo(sx + Math.cos(ang) * r1, sy + Math.sin(ang) * r1);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff6c9';
    ctx.beginPath(); ctx.arc(sx, sy, 7 * (1 - sp), 0, 6.2832); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = '800 30px "Baloo 2", "Comic Sans MS", system-ui, sans-serif';
    var word = tr('hud.perfect', 'PERFECT!') + (W.perfChain > 1 ? ' \u00d7' + W.perfChain : '');
    ctx.translate(onScreenX(sx, (ctx.measureText(word).width + 7) * pop), sy - 44 - rise);
    ctx.scale(pop, pop);
    ctx.lineWidth = 7; ctx.strokeStyle = '#062a78';
    ctx.strokeText(word, 0, 0);
    var g = ctx.createLinearGradient(0, -24, 0, 6);
    g.addColorStop(0, '#fff6c9'); g.addColorStop(1, '#ffb22e');
    ctx.fillStyle = g;
    ctx.fillText(word, 0, 0);
    ctx.restore();
  }
  function solid(o) { return o.t === 'rock' || o.t === 'tree'; }
  /* The run of catches. Every ten in a row lifts the multiplier on POINTS,
     up to three — fish in the purse are untouched, so the shop is priced
     exactly as before. A missed fish or a crash starts it again. */
  function comboUp() {
    W.combo++; if (W.combo > W.comboBest) W.comboBest = W.combo;
    /* a spent forgiveness comes back at every tenth in the run of catches;
       sooner with the puffin's level, and with more than one to carry */
    if (perk().comboKeep && W.comboKeep < perk().comboKeep && W.combo % (perk().comboEvery || 10) === 0) W.comboKeep++;
  }
  /* What a time bubble gives, for whoever is wearing what. */
  /* The snow comes down at a fixed share faster than the pace a clean
     rider holds at this point of the hill, so riding clean only slows the
     loss; deep snow, a crash or a cold draught you did not need cost lead. */
  function avalancheStep(mySpeed) {
    var clean = Math.min(SPEED_MAX, SPEED0 + W.dist * SPEED_RAMP * rampOf()) * slowmo();
    /* It starts at his own pace and builds to its full lead over the first
       500 m, so a new rider has time to find the rhythm before it presses.
       At 10% faster from the first frame, with a 70 m start, a real player
       — who clips the deep snow and crashes now and then — was caught in a
       few hundred metres, and the mode played as a punishment. */
    var k = AV_K0 + (AV_K - AV_K0) * Math.min(1, W.dist / AV_EASE);
    /* the husky's perk (1.3.8): a sled dog runs for hours in a blizzard,
       so the part of the avalanche's pace that is faster than his own
       start is cut back: it still comes, but gains on him far more slowly */
    if (perk().avSlow) k = AV_K0 + (k - AV_K0) * perk().avSlow;
    if (W.dist < AV_CHASE) {
      /* the chase: at his pace, drawn in to his heels over a few seconds,
         gaining when he is slowed (deep snow, a crash), never quite on him */
      W.avGap = Math.max(AV_CHASE_MIN, W.avGap + mySpeed - clean + (AV_CHASE_GAP - W.avGap) * 0.006);
    } else {
      W.avGap = Math.min(AV_CAP, W.avGap + mySpeed - clean * k);    // slower than him at first: the ceiling holds for that too
      /* and once it is over, it falls back a little, a breath before the
         snow builds as it always did (where it would have been by now) */
      if (W.dist < AV_CHASE + 1600 && W.avGap < AV_AFTER) W.avGap += (AV_AFTER - W.avGap) * 0.004;
    }
    /* It is heard before it is seen close: a roll of thunder that comes
       oftener and louder from 40 m in, and the hill shaking under him in
       the last 12 m (the shake goes at Effects Off with every other one). */
    var lead = W.avGap / 8;
    if (mySpeed > 0 && lead < 40) {
      var near = 1 - lead / 40, every = Math.round(150 - 100 * near);
      if (W.t % every === 0 && Sfx.rumble) Sfx.rumble(0.4 + 0.6 * near);
      if (lead < 12) W.shake = Math.max(W.shake, 3.5 * (1 - lead / 12));
    }
    if (W.avPush > 0) W.avPush--;
    if (W.avGap <= 0) {
      W.avGap = 0; W.state = 'caught'; W.endT = 0; W.rushT = 0; W.shake = 18;
      Sfx.excite(false); Sfx.crash(); fx('caught');
    }
    /* Where it is drawn (avSeen) follows the gap; but a jump away (a gate's
       push, a life spent) slides the snow back down the screen instead of
       blinking it out, and at the start it rises into sight from below
       (the owner, 15 Dec 2026: it came and went all at once). Closing in,
       it is drawn exactly where it is: that is the danger. */
    if (W.avSeen == null) W.avSeen = W.avGap;
    if (W.avGap > W.avSeen || W.t < 90) W.avSeen += (W.avGap - W.avSeen) * 0.06;
    else W.avSeen = W.avGap;
  }
  /* The bubble bursts, whoever is wearing it: a moment of safety after,
     longer with the bubbles creature's level, and from its fifth level the
     bubble grows back some way further down (1.3.14) */
  function shieldBurst() {
    W.shield = Math.max(0, (W.shield | 0) - 1); W.saved++; W.invuln = Math.round(80 * (perk().grace || 1));
    if (W.shieldBacks < (perk().shieldBack || 0)) W.shieldAt = W.dist + (perk().shieldAfter || 4000);
  }
  function shieldBack() {
    if (!(W.shieldAt > 0) || W.dist < W.shieldAt) return;
    W.shieldAt = 0;
    if (W.shield > 0) return;
    W.shield = 1; W.shieldBacks++;
    Sfx.bubble(); W.tapFlash = 12; fx('shield');
    for (var q = 0; q < 14; q++)
      W.puffs.push({ x: W.px + frnd(-22, 22), d: W.dist + frnd(-12, 18), life: 26, max: 26, s: frnd(4, 9), tint: '#bff0ff' });
  }
  function clockGain() { return Math.round(CLOCK_GAIN * (perk().clockGain || 1) * boost('clock')); }
  /* The Market's upgrades (1.3.4): each level a timed pickup's 10% longer,
     ten levels at most. Set by the UI from the save; empty, nothing changes. */
  var BOOST = {};
  function boost(k) { return 1 + 0.1 * Math.max(0, Math.min(10, BOOST[k] || 0)); }
  function lasts(k, F) { return Math.round(F * boost(k)); }
  function comboMult() { return 1 + Math.min(2, Math.floor(W.combo / 10)); }
  /* How close a boulder has to be before it counts. `slim` tucks the
     creature in; it touches this and nothing else, so it cannot double as
     a reach perk and cannot let him ride inside the bank. */
  function hitR(o) { return o.r * 0.82 + PR * 0.78 * (perk().slim || 1); }
  /* What a run comes to, as the results take it: at its end, and when the
     player gives one up from the pause screen (1.3.4: giving up lost the
     best and the fish). */
  /* The longest of each clean stretch in this run, in metres (the 1.3.5
     trophies): no fish or golden fish taken; no fall and no bubble held
     (one held carries him, so the stretch is his own only once it is
     gone); no deep snow touched, ploughing through it included. */
  function stretchStep() {
    if (W.shield > 0) W.cleanFrom = W.dist;
    if (W.bog > 0) W.snowFrom = W.dist;
    W.dryBest = Math.max(W.dryBest, Math.floor((W.dist - W.fishFrom) / 8));
    W.cleanBest = Math.max(W.cleanBest, Math.floor((W.dist - W.cleanFrom) / 8));
    W.snowBest = Math.max(W.snowBest, Math.floor((W.dist - W.snowFrom) / 8));
  }
  function runResult() {
    return { score: Math.floor(W.score), dist: Math.floor(W.dist / 8), secs: Math.round(W.t / 6) / 10,   // the run's length (1.3.5: the shared board checks it)
                     fish: W.fish, gold: W.gold, gates: W.gates, saved: W.saved, gifts: W.gifts, suns: W.suns, lanterns: W.lanterns, kois: W.kois,
                     coins: W.coins, jumps: W.jumps, taps: W.taps || 0, spans: W.spans || 0, geysers: W.geyserThrows || 0, glides: W.glides || 0, boulders: W.tramples || 0,
                     finished: W.state === 'finish',
                     mode: W.mode, clocks: W.clocks, perfects: W.perfects, perfChain: W.perfChainBest, caught: W.state === 'caught', closes: W.closes, comboBest: W.comboBest,
                     course: W.course ? W.course.id : null,
                     fishTotal: W.fishTotal,
                     finds: W.finds, revives: W.revives, lives: W.lives, skin: skin ? skin.id : '',
                     lvGain: W.lvGain || 0, soars: W.soars || 0, lv: skin ? (LV[skin.id] || 1) : 1,
                     reflexes: W.reflexSaves || 0,
                     dry: W.dryBest || 0, clean: W.cleanBest || 0, noSnow: W.snowBest || 0,
                     rushes: W.rushes, smashed: W.smashed, rollBroken: W.rollBroken || 0, forks: W.forks,
                     /* Only a crash, the clock or the snow can be walked
                        back, and only while a life is in hand. Crossing
                        the line is final. */
                     canRevive: rescuable() && W.lives > 0,
                     rescuable: rescuable(),
                     crashed: W.state === 'crash' };
  }
  function airborne() { return W.airTo > W.dist; }
  function rushing() { return W.rushT > 0; }
  /* The camera's zoom moves toward zt as a critically damped spring (om:
     how quick, per frame): it sets off and settles softly and never
     overshoots, where easing straight at the target started with a jerk. */
  function zoomTo(zt, om) {
    var v = W.zoomV || 0;
    v += om * om * (zt - W.zoom) - 2 * om * v;
    W.zoomV = v; W.zoom += v;
  }
  /* Fish out of a smashed rock: a share of them throw one to three, the
     mammoth's (`every`) all of them. The effects' own numbers (frand), never
     the hill's: the hill must not depend on which rocks happened to throw
     fish. Free runs only, as above. */
  function smashFish(o, every) {
    if (W.course) return;
    if (frand() >= SMASH_FISH && !every) return;
    var nf = 1 + Math.floor(frand() * 3);
    if (every) nf += Math.round(nf * (perk().smashMore || 0));
    for (var fk = 0; fk < nf; fk++) {
      /* landing ahead of where he will be when it comes down: he would
         pass it while it is in the air and it would land behind him */
      var fg = frand() < SMASH_GOLD, ld = W.dist + W.speed * (SMASH_LEAP + fk * 7) + frnd(40, 120);
      var lx = clamp(o.x + frnd(-60, 60), chuteAt(ld) - CHUTE + 30, chuteAt(ld) + CHUTE - 30);
      W.objects.push({ t: fg ? 'gold' : 'fish', x: lx, d: ld, r: fg ? 19 : 15, got: false, ph: frnd(0, 6.28), bonus: true,
                       leap: { x0: o.x, d0: o.d, t: -fk * 3, dur: SMASH_LEAP + fk * 4 } });
    }
  }
  /* Slower is always safe: every row was proved against the hill's own
     pace, and moving under it only ever buys more time to turn. */
  function slowmo() { return Math.min(W.chillT > 0 ? CHILL_FACTOR : 1, reflexK()); }
  /* The fox's moment: in over a few frames, held, and out over the last
     sixteen, so the hill never lurches */
  function reflexK() {
    var T = W.reflexT; if (!(T > 0)) return 1;
    var e = Math.min(1, W.reflexN / 6, T / 16);
    return 1 - (1 - (perk().reflexSlow || REFLEX_FACTOR)) * e;
  }
  /* Would what he is doing now end the run? His path if he does nothing,
     frame by frame as the game will move him (the turn he is in carried
     through at the rate he really turns), against every boulder, pine and
     rolling boulder, every crevasse with no span or ramp where he will
     meet it, and the spine of rock. Only when nothing else would save him:
     not in the air, in a rush, in grace, or with a bubble to burst. */
  var RX_PATH = [];
  function reflexWatch() {
    if (!perk().reflex || W.demo || W.state !== 'run' || W.reflexT > 0 || W.t < W.reflexAt) return;
    if (airborne() || rushing() || W.invuln > 0 || W.grace > 0 || W.shield > 0) return;
    var sp = Math.max(1, W.speed), x = W.px, v = W.vx, tr = turnRate(), aim = W.dir * DRIFT * sp, k;
    RX_PATH.length = 0;
    for (k = 0; k <= REFLEX_LOOK; k++) { RX_PATH.push(x); v += (aim - v) * tr; x += v; }
    function at(d) { var q = Math.max(0, Math.min(REFLEX_LOOK, Math.round((d - W.dist) / sp))); return RX_PATH[q]; }
    var far = W.dist + sp * REFLEX_LOOK, hitD = 0;
    for (var i = 0; i < W.objects.length && !hitD; i++) {
      var o = W.objects[i];
      if (o.t === 'rock' || o.t === 'tree' || o.t === 'roll') {
        if (o.d < W.dist || o.d > far) continue;
        if (Math.abs(o.x - at(o.d)) < hitR(o)) hitD = o.d;
      } else if (o.t === 'crevasse') {
        if (o.passed || o.d < W.dist || o.d > far) continue;
        var ex = at(o.d);
        if (o.bw && Math.abs(ex - o.bx) < o.bw / 2) continue;
        var ramped = false;
        for (var j = 0; j < W.objects.length && !ramped; j++) {
          var r = W.objects[j];
          if (r.t === 'ramp' && !r.used && r.d >= W.dist && r.d <= o.d + 1 && Math.abs(at(r.d) - r.x) < r.w / 2) ramped = true;
        }
        if (!ramped) hitD = o.d;
      } else if (o.t === 'nunatak') {
        if (o.d + o.span < W.dist || o.d > far) continue;
        for (var d = Math.max(o.d, W.dist); d <= Math.min(far, o.d + o.span) && !hitD; d += sp * 2) {
          var rel = at(d) - (chuteAt(d) + o.rel);
          if (rel > -(nunEdge(o, d, -1) + PR * 0.74) && rel < nunEdge(o, d, 1) + PR * 0.74) hitD = d;
        }
      }
    }
    if (!hitD) return;
    W.reflexT = 16; W.reflexN = 0;
    W.reflexAt = W.t + Math.round(perk().reflexEvery || REFLEX_EVERY);   // ready again so long after it came
    W.reflexD = hitD; W.reflexes++;
    if (Sfx.reflex) Sfx.reflex();
    fx('reflex');
  }
  function bogged() { return (W.bog > 0 && !perk().bogImmune) ? BOG_FACTOR : 1; }
  /* How far through its cycle a geyser is. Keyed to how far down the hill
     the player has come, not to the frame count: by frames the same geyser
     on the same marked line was up on one run and down on the next,
     depending on nothing the player could see or do. By distance it is
     always in the same state at the moment you reach it, and it still
     breathes the whole way down as you close on it — the tell is real and
     the line is learnable. */
  function geyserPhase(o) {
    return ((W.dist * 0.18 + o.d * 0.7) % GEYSER_PERIOD) / GEYSER_PERIOD;
  }
  /* how much of its period a geyser is up: for the snow monkey (1.3.8,
     at home in the hot springs) twice as long, never more than 4/5 */
  function geyserUpF() { return Math.min(0.8, GEYSER_UP * (perk().geyserLong || 1) / GEYSER_PERIOD); }
  function geyserUp(o) { return geyserPhase(o) < geyserUpF(); }
  /* Where a geyser stands, measured out from the centre of the opening.
     Its inner edge is held a clear player's width off that centre, so the
     line straight through the gap is never the thing it threatens: on a
     wide row it eats a real part of one side, and on a tight row it steps
     out of the way almost entirely. Without this it sat at a flat 30% of
     the width — which on a late, narrow row put it squarely on the only
     line there was. */
  /* How wide the spine is at a given point down the run: nothing at both
     tips, widest through the middle, with a slow waver along it so it
     reads as rock rather than as a drawn shape. */
  /* How far one flank of the spine stands out from its line, at a point
     down the run. Underneath it is a straight taper, and that is what makes
     the thing provable: the spawner proves the way past at the widest point
     only, and one proof covers the whole length just as long as the rock
     never widens FASTER than the penguin can move away from it. Sideways
     travel is a concave curve, so a straight line meeting it at the middle
     sits under it the whole way in — a rounded flank does not, and it was
     the first stretch of the rock that kept killing people.

     On top of the taper the flank is broken into facets, each one pulled
     IN from it and never out, so the silhouette is rock rather than a
     drawn diamond without any of the proof being spent. The two flanks are
     broken differently, which is most of what stops it reading as a
     shape. */
  function nunEdge(o, dd, side) {
    var u = clamp((dd - o.d) / o.span, 0, 1);
    var t = u < 0.5 ? u * 2 : (1 - u) * 2;
    var a = side < 0 ? o.el : o.er;
    var f = u * (a.length - 1), i0 = f | 0, k = f - i0;
    var i1 = Math.min(a.length - 1, i0 + 1);
    return o.w * 0.5 * t * (a[i0] + (a[i1] - a[i0]) * k);
  }
  function nunHalf(o, dd) {
    return Math.max(nunEdge(o, dd, -1), nunEdge(o, dd, 1));
  }
  function nunFacets() {
    var a = [], i;
    for (i = 0; i < 6; i++) a.push(rnd(0.66, 1));
    return a;
  }
  function geyserOff(gapW, side) {
    return side * (GEYSER_R * 0.62 + PR * 0.7 + Math.max(34, gapW * 0.25));
  }
  function seeing() { return W.sightT > 0 || perk().foresight; }

  /* How fast the steering actually answers right now, perk included. Anything
     predicting where the creature will be has to use this and not the raw
     constant, or it will steer for a machine that is not the one running. */
  /* The grip perk fills in what a slippery stretch takes away; it never
     sharpens the steering past what ordinary ice already gives you.

     Multiplying without the cap made the dearest skin on the ladder a
     downgrade, and not by a little: over 90 runs a weak player went 814m
     with it against 922m without, every quartile lower. Sharper steering
     punishes a slow reaction — you commit, and in the frames before your
     thumb lands the sharper turn has carried you further past the line.
     Capped at 1 it does nothing on good ice and lifts the glacier from
     0.62 to 0.90, which is exactly what the skin says it does. */
  /* (1.3.16: a reindeer quicker to turn on any ice was tried, and the bot
     lived shorter with it, 70.7 s at level 1 to 65.2 s at 1.5x: the
     reaction stays as slow, so a quicker swing only overshoots more.) */
  function turnRate() {
    return TURN * Math.min(1, biome().grip * (perk().grip || 1));
  }

  function bank() { W.shake = Math.max(W.shake, 6); Sfx.bank(); }

  function crash(o) {
    W.state = 'crash'; W.endT = 0; W.shake = 24; W.impact = 1;
    W.combo = 0; fx('crash');
    W.rushT = 0; Sfx.excite(false);
    W.crashAt = { x: o.x, d: o.d, r: o.r, spin: 0 };
    W.hitBy = o.t || 'nunatak';          // what ended it, for the tests' tallies
    W.reflexT = 0; W.reflexD = 0;        // the fox's moment did not save him: no save to count
    Sfx.crash();
    for (var i = 0; i < 20; i++)
      W.puffs.push({ x: W.px + frnd(-18, 18), d: W.dist + frnd(-14, 14),
                     life: 34, max: 34, s: frnd(6, 15) });
  }

  /* Picking yourself up where you fell. The hill is not rewound — the row
     that got you is simply cleared out of the way, because dropping the
     player back on top of the same boulder would spend the life and kill
     them in the same frame.

     Invulnerability covers boulders and trees but NOT a crevasse: that test
     is separate and does not consult it. So the crevasse and its ramp are
     removed outright rather than trusted to the timer. */
  /* The ends a spare life can walk back: a crash anywhere, Time Rush's
     clock run out, the avalanche catching him. Crossing a finish is final. */
  function rescuable() {
    return !!W && (W.state === 'crash' ||
                   (W.state === 'timeup' && W.mode === 'rush') ||
                   (W.state === 'caught' && W.mode === 'avalanche'));
  }
  function revive() {
    if (!rescuable() || W.lives <= 0) return false;
    var was = W.state;
    W.lives--; W.revives++;
    W.cleanFrom = W.dist;                            // a fall: the clean stretch starts again
    W.state = 'run'; W.endT = 0; W.crashAt = null; W.shake = 0;
    if (was === 'timeup') { W.timeT = HEART_TIME; W.penT = 0; }
    if (was === 'caught') W.avGap = Math.max(W.avGap, HEART_AVGAP);
    /* Three seconds where nothing at all can end the run: boulders, pines
       and crevasses alike. Spending a life and dying again two beats later
       is the one outcome that would make the whole feature feel like a
       swindle. */
    W.invuln = GRACE_FRAMES; W.grace = GRACE_FRAMES;
    W.airTo = -1; W.airSpan = 0; W.wasAir = false;
    if (perk().comboFloor) W.combo = Math.max(W.combo, perk().comboFloor);

    var from = W.dist - 140, to = W.dist + 340, n = 0;
    for (var i = W.objects.length - 1; i >= 0; i--) {
      var o = W.objects[i];
      var far = o.d + (o.t === 'crevasse' ? (o.span || 0) : 0);
      if (far < from || o.d > to) continue;
      if (o.t === 'rock' || o.t === 'tree' || o.t === 'crevasse' || o.t === 'ramp' || o.t === 'roll') {
        freeAll(o); W.objects.splice(i, 1); n++;
      }
    }
    for (var p = 0; p < 18; p++)
      W.puffs.push({ x: W.px + frnd(-26, 26), d: W.dist + frnd(-20, 20),
                     life: 30, max: 30, s: frnd(6, 14), tint: '#bfe9ff' });
    Sfx.gold();
    return true;
  }

  function updPuffs() {
    for (var i = W.puffs.length - 1; i >= 0; i--) {
      var p = W.puffs[i];
      p.s *= 1.035; p.life--;
      if (p.life <= 0) W.puffs.splice(i, 1);
    }
    /* the mammoth's broken boulders: stones flying out, slowing, gone */
    if (W.chips) for (i = W.chips.length - 1; i >= 0; i--) {
      var h = W.chips[i];
      h.x += h.vx; h.d += h.vd; h.vx *= 0.88; h.vd *= 0.88; h.a += h.va; h.life--;
      if (h.life <= 0) W.chips.splice(i, 1);
    }
    for (i = W.spray.length - 1; i >= 0; i--) {
      var q = W.spray[i];
      q.x += q.vx; q.d += q.vd; q.vx *= 0.9; q.vd *= 0.9; q.life--;
      if (q.life <= 0) W.spray.splice(i, 1);
    }
  }
  /* Snow falls with the run; an ember climbs against it. `rise` is taken
     off the fall, so over the lava field the air moves the other way and
     the hill reads as hot without anything being said about it. */
  function updFlakes() {
    var A = (pal().air) || AIR0, sway = A.drift || 0;
    for (var i = 0; i < W.flakes.length; i++) {
      var f = W.flakes[i];
      f.y += f.v + W.speed * 0.3 - (A.rise || 0) * (0.5 + f.v);
      f.x += Math.sin(W.t * 0.035 * f.sw + f.ph) * sway * 0.5;
      if (f.y > VIEW_H + 6) { f.y = -6; f.x = frand() * VIEW_W; }
      else if (f.y < -8) { f.y = VIEW_H + 6; f.x = frand() * VIEW_W; }
      if (f.x < -10) f.x += VIEW_W + 20; else if (f.x > VIEW_W + 10) f.x -= VIEW_W + 20;
    }
  }

  function hud() {
    if (hooks.hud) hooks.hud({ score: Math.floor(W.score), dist: Math.floor(W.dist / 8) });
  }

  /* ========================= RENDERING ========================= */
  /* For measuring on a phone (test/README, SYSTEMS row 169): layers named
     here are left out of the picture. Empty in play. */
  var SKIP = {};
  function render() {
    PAL = buildPal();
    PRP.FADING = fadeOf(); PRP.NEXT = PRP.FADING ? null : nextOf(); PRP.spriteBudget = SPRITES_PER_FRAME;
    ctx.setTransform(drawK, 0, 0, drawK, 0, 0);
    ctx.globalAlpha = 1;
    var shx = (frand() - 0.5) * W.shake, shy = (frand() - 0.5) * W.shake;
    if (OFF) shx = shy = 0;              // effects Off: the picture holds still
    /* Behind the title on a wide screen the menu stands on the left, so
       the demo's camera looks at the hill from the right half instead. */
    var camX = (W.demo && VIEW_W > VIEW_H * 1.15) ? VIEW_W * 0.24 : 0;
    if (camX) { ctx.fillStyle = pal().snowA; ctx.fillRect(0, 0, VIEW_W, VIEW_H); shx += camX; }
    /* on a phone the menu fills the middle, so the demo's animal rides low,
       in the strip of hill showing under it */
    var keepPY0 = PLAYER_Y;
    if (W.demo && VIEW_H > VIEW_W) PLAYER_Y = Math.round(VIEW_H * 0.93);
    ctx.save();
    ctx.translate(shx, shy);
    /* The camera breathes: it draws back as the hill speeds up, and leans
       in for a moment on a close call. Drawn back, the world is painted as
       if the screen were larger and scaled down to fit, so every painter
       still covers the whole view and nothing at the edges is left bare;
       for a moment it leans in past 1 (a RAZOR!, a PERFECT, a smash, a
       crash), closing on him rather than on the run's middle, so he stays
       where he is on the screen and the banks may go out of sight. */
    var z = W.zoom || 1, keepW = VIEW_W, keepH = VIEW_H, keepP = PLAYER_Y;
    if (Math.abs(z - 1) > 0.001) {
      if (z > 1) ctx.translate(-(z - 1) * (W.px - chuteHere()), 0);
      VIEW_W = keepW / z; VIEW_H = keepH / z; PLAYER_Y = keepP / z; ctx.scale(z, z);
    }
    try {
    HILL = true;
    if (W.objects.length) prepBridges();
    if (!SKIP.chute) drawChute();
    if (!SKIP.ground) drawGround();
    if (!SKIP.ember) drawEmberGlow();
    if (!SKIP.neon) drawNeon();
    if (!SKIP.objects) drawRollTracks();
    if (!OFF && !SKIP.trail) drawTrail();
    if (!SKIP.objects) drawObjects();
    /* the lens's path of light over the things on the hill: under them, a
       crevasse's water covered it, and the path vanished just where it was
       wanted (owner, 13 Nov 2026) */
    if (!SKIP.sight) drawSightLine();
    if (!SKIP.streaks) drawSpeedStreaks();
    if (!SKIP.aurora) drawAurora();
    if (!OFF) drawGulls();
    if (!SKIP.veils) drawVeils();          /* the haze far up the hill, and the fog */
    if (!SKIP.avalanche) drawAvalancheDust();  /* under him: the avalanche's powder cloud */
    if (!SKIP.penguin) drawPenguin();
    if (!SKIP.gates) drawGateFronts();     /* after him: he goes THROUGH the hoop */
    if (!SKIP.close) drawCloseCall();
    if (!SKIP.perfect) drawPerfect();
    drawTutWait();
    if (!SKIP.chill) drawChill();
    drawReflex();
    if (!SKIP.vignette) drawPaceVignette();
    if (!SKIP.bridges) drawBridges();        /* after him: he is UNDER the bridge */
    if (!SKIP.avalanche) drawAvalanche();      /* when it catches him, it covers him */
    } finally { HILL = false; VIEW_W = keepW; VIEW_H = keepH; PLAYER_Y = keepP; }
    ctx.restore();
    ctx.save();
    ctx.translate(shx, shy);
    if (!OFF && !SKIP.flakes) drawFlakes();  /* falling snow is in front of the lens, not on the hill */
    ctx.restore();
    if (!SKIP.light) drawLight();
    PLAYER_Y = keepPY0;
    if (!SKIP.hud) drawHud();
  }

  /* the ice run and the snow banks that wind along either side */
  /* ---- the ground, with some volume to it ----
     A hash for things fixed to the hill: the same patch of deep ice or the
     same glint on the snow is in the same place every time you pass it,
     and scrolls with the hill instead of swimming on the screen. */
  function hh(n, k) { var v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }
  function bankX(d, side) {
    var wob = Math.sin(d * 0.011 + side * 2.1) * 9 + Math.sin(d * 0.03) * 4;
    return VIEW_W / 2 + (chuteAt(d) - chuteHere()) + side * (CHUTE + wob) * runK(d);
  }
  /* The ice: deeper and clearer in patches, darker there; frost dulling it
     in others; old bubbles caught in it; the left bank's shadow lying
     across its edge (the sun is upper left, so the right bank throws none
     onto it); and a broad soft sheen of sky that holds still on the screen
     while the ice runs under it — which is what reflections do, and what
     makes a floor read as glassy rather than painted. */
  function iceBody(B) {
    if (LITE) return iceStrip(B);
    var dTop = W.dist + PLAYER_Y + 160, dBot = W.dist + PLAYER_Y - VIEW_H - 160, cell, k, d, x, y, r;
    for (cell = Math.floor(dBot / 170); cell <= Math.floor(dTop / 170); cell++) {
      for (k = 0; k < 1; k++) {
        d = cell * 170 + hh(cell, k) * 170;
        x = scrX(chuteAt(d) + (hh(cell, k + 7) - 0.5) * CHUTE * 1.7 * runK(d)); y = scrY(d);
        r = 40 + hh(cell, k + 13) * 60;
        var deep = hh(cell, k + 19) < 0.55, blob = iceBlob(deep);
        if (blob) ctx.drawImage(blob, x - r * 1.3, y - r * 0.8, r * 2.6, r * 1.6);   // unrotated: a turned image is dear to paint
      }
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;          // bubbles held in it
      for (k = 0; k < 4; k++) {
        d = cell * 170 + hh(cell, k + 30) * 170;
        x = scrX(chuteAt(d) + (hh(cell, k + 40) - 0.5) * CHUTE * 1.8 * runK(d)); y = scrY(d);
        ctx.beginPath(); ctx.arc(x, y, 1.5 + hh(cell, k + 50) * 2.5, 0, 6.2832); ctx.stroke();
      }
    }
    iceStrip(B);
  }
  /* the left bank's shadow across the edge of the ice */
  function iceStrip(B) {
    var y, d;
    ctx.fillStyle = B.bankShade;
    for (var pass = 0; pass < 2; pass++) {
      ctx.globalAlpha = pass ? 0.22 : 0.18;
      var wd = pass ? 16 : 34;
      ctx.beginPath();
      for (y = -40; y <= VIEW_H + 40; y += 12) { d = W.dist + (PLAYER_Y - y); ctx.lineTo(bankX(d, -1) - 4, y); }
      for (y = VIEW_H + 40; y >= -40; y -= 12) { d = W.dist + (PLAYER_Y - y); ctx.lineTo(bankX(d, -1) + wd + Math.sin(d * 0.02) * 4, y); }
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    /* (the sky's sheen holds still on the screen, so it is part of the
       light laid over the canvas — index.html #light) */
  }
  var blobs = {};
  function iceBlob(deep) {
    var k = deep ? 'd' : 'f';
    if (blobs[k] !== undefined) return blobs[k];
    blobs[k] = null;
    if (typeof document === 'undefined') return null;
    var cv = document.createElement('canvas'), cx = cv && cv.getContext ? cv.getContext('2d') : null;
    if (!cx) return null;
    cv.width = 64; cv.height = 64;
    var g = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, deep ? 'rgba(30,120,200,.07)' : 'rgba(255,255,255,.16)');
    g.addColorStop(1, deep ? 'rgba(30,120,200,0)' : 'rgba(255,255,255,0)');
    cx.fillStyle = g; cx.fillRect(0, 0, 64, 64);
    return (blobs[k] = cv);
  }
  /* A bank: snow heaped up beside the run, not a flat white margin. The
     slope down to the ice faces the run — in shade on the left, in the sun
     on the right — and the top of the bank rolls in soft drifts, with now
     and then a glint where a crystal catches the sun. Called with the
     bank's own outline as the current path. */
  function bankBody(B, side) {
    var y, d, k, cell, x;
    ctx.save();
    /* LITE draws only the slope, which reaches past the outline by two
       units at most, under the lip drawn next; the clip, dear on a slow
       phone, is kept for the drifts and glints (34 -> 40 frames a second
       on the A9 2020, row 134) */
    if (!LITE) ctx.clip();
    /* the slope: bands along the edge, shaded or lit — filled, not
       stroked; a stroke seventy wide down the whole screen was one of the
       dearest things in the frame */
    var bands = side < 0 ? [[36, 0.16], [15, 0.22]] : [[28, 0.26]];
    ctx.fillStyle = side < 0 ? B.bankShade : '#ffffff';
    for (k = 0; k < bands.length; k++) {
      ctx.globalAlpha = bands[k][1];
      ctx.beginPath();
      for (y = -40; y <= VIEW_H + 40; y += 14) { d = W.dist + (PLAYER_Y - y); ctx.lineTo(bankX(d, side) - side * 2, y); }
      for (y = VIEW_H + 40; y >= -40; y -= 14) { d = W.dist + (PLAYER_Y - y); ctx.lineTo(bankX(d, side) + side * bands[k][0], y); }
      ctx.closePath(); ctx.fill();
    }
    if (LITE) { ctx.globalAlpha = 1; ctx.restore(); return; }
    /* drifts rolling across the top, each lit on its upper left */
    var dTop = W.dist + PLAYER_Y + 160, dBot = W.dist + PLAYER_Y - VIEW_H - 160;
    for (cell = Math.floor(dBot / 120); cell <= Math.floor(dTop / 120); cell++) {
      d = cell * 120 + hh(cell, side + 3) * 120;
      x = bankX(d, side) + side * (40 + hh(cell, side + 5) * 110); y = scrY(d);
      var rr = 26 + hh(cell, side + 9) * 34;
      ctx.globalAlpha = 0.1; ctx.fillStyle = B.bankShade;
      ctx.beginPath(); ctx.ellipse(x + rr * 0.25, y + rr * 0.2, rr * 1.5, rr * 0.7, -0.3, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 0.5; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(x - rr * 0.2, y - rr * 0.15, rr * 1.3, rr * 0.55, -0.3, 0, 6.2832); ctx.fill();
    }
    /* glints */
    for (cell = Math.floor(dBot / 46); cell <= Math.floor(dTop / 46); cell++) {
      var tw = Math.sin(W.t * 0.045 + hh(cell, side + 60) * 40);
      if (tw < 0.8) continue;
      d = cell * 46 + hh(cell, side + 61) * 46;
      x = bankX(d, side) + side * (14 + hh(cell, side + 62) * 150); y = scrY(d);
      var a = (tw - 0.8) * 5, sz = 2.2 + hh(cell, side + 63) * 2.5;
      ctx.globalAlpha = a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x - sz, y); ctx.lineTo(x + sz, y); ctx.moveTo(x, y - sz); ctx.lineTo(x, y + sz); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawChute() {
    var B = pal(), y, d, c, i;

    ctx.fillStyle = B.snowA;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    var ice = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    ice.addColorStop(0, B.iceTop); ice.addColorStop(1, B.iceBot);

    ctx.beginPath();                                  // left edge, top to bottom
    for (y = -40; y <= VIEW_H + 40; y += 10) {
      d = W.dist + (PLAYER_Y - y);
      c = chuteAt(d) - chuteHere();
      ctx.lineTo(VIEW_W / 2 + c - CHUTE * runK(d), y);
    }
    for (y = VIEW_H + 40; y >= -40; y -= 10) {        // back up the right edge
      d = W.dist + (PLAYER_Y - y);
      c = chuteAt(d) - chuteHere();
      ctx.lineTo(VIEW_W / 2 + c + CHUTE * runK(d), y);
    }
    ctx.closePath();
    ctx.fillStyle = ice; ctx.fill();

    /* What lies in the ice is not clipped to it: whatever runs over its
       edge is covered by the banks, which are filled out to that edge
       below. The clip was the dearest thing in the frame on a slow
       phone: an OPPO A9 2020 drew 23 frames a second with it and 34
       without, and the picture is the same to the pixel but for the
       edge's own anti-aliasing (27 Oct 2026). */
    ctx.save();
    iceBody(B);
    /* The one thing a run is ABOUT is that it gets faster, and at 1127m it
       used to look exactly as quick as at 76m. The streaks carry it: they
       stretch, thin and brighten as he picks up, so the floor is visibly
       tearing past by the end. */
    var sp = pace(), s, sy, sx, bendy = W.bends.length > 0;
    ctx.strokeStyle = B.streak || 'rgba(255,255,255,.5)';   // streaks of polished ice
    ctx.lineWidth = 5 - 2.4 * sp;                    // a little bolder (the owner, 23 Nov 2026: 4 to 1.8 before)
    for (i = 0; i < W.streaks.length; i++) {          // the ones gone below come round again
      s = W.streaks[i];
      if (scrY(s.d) > VIEW_H + 320) { s.d += LOOK + 200; s.x = frnd(-CHUTE, CHUTE); }
    }
    /* A hundred streaks, each its own shade of 0.05 to 0.22: drawn in six
       bands of shade, one stroke a band, rather than a stroke a streak. */
    for (var sb = 0; sb < 6; sb++) {
      ctx.globalAlpha = (0.05 + (sb + 0.5) * 0.17 / 6) * (1.9 + 3.4 * sp);
      ctx.beginPath();
      for (i = 0; i < W.streaks.length; i++) {
        s = W.streaks[i];
        if (Math.min(5, ((s.a - 0.05) / 0.17 * 6) | 0) !== sb) continue;
        sy = scrY(s.d);
        if (sy < -320 || sy > VIEW_H + 320) continue;
        var sL = s.len * (1 + 4.2 * sp);
        if (bendy) {                                  // on a bend: square to the run, and along it
          var sm = bendSlant(s.d), sk = Math.sqrt(1 + sm * sm);
          sx = scrX(chuteAt(s.d) + s.x / sk); sy = scrY(s.d - s.x * sm / sk);
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + (6 - sm * sL) / sk, sy + (sL + 6 * sm) / sk);
          continue;
        }
        sx = scrX(chuteAt(s.d) + s.x);
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 6, sy + sL);
      }
      ctx.stroke();
    }
    drawIceDetail(B);
    ctx.globalAlpha = 1;
    ctx.restore();

    /* the lip of snow where the banks meet the ice */
    [-1, 1].forEach(function (side) {
      /* The bank's outline wobbles, and where it stands back from the ice
         the snow between is the background showing through. The fill goes
         out to the ice's own edge there (cover), which hides what ran over
         that edge; the true outline is then traced again for the bank's
         slope and its lip. */
      function outline(cover) {
        ctx.beginPath();
        for (y = -40; y <= VIEW_H + 40; y += 10) {
          d = W.dist + (PLAYER_Y - y);
          c = chuteAt(d) - chuteHere();
          var wob = Math.sin(d * 0.011 + side * 2.1) * 9 + Math.sin(d * 0.03) * 4;
          if (cover && wob > 0) wob = 0;
          ctx.lineTo(VIEW_W / 2 + c + side * (CHUTE + wob) * runK(d), y);
        }
        ctx.lineTo(side < 0 ? -60 : VIEW_W + 60, VIEW_H + 40);
        ctx.lineTo(side < 0 ? -60 : VIEW_W + 60, -40);
        ctx.closePath();
      }
      outline(true);
      ctx.fillStyle = B.snowA; ctx.fill();
      if (!LITE) outline(false);        // bankBody clips to it; LITE does not
      bankBody(B, side);
      /* a blue shadow where the bank drops onto the ice, then a bright lip:
         without it the snow and the ice read as one flat field. Traced
         again, since bankBody leaves its own last shape as the path: the
         lip used to be stroked round an off-screen drift (row 135). */
      outline(false);
      ctx.strokeStyle = B.bankShade; ctx.lineWidth = 11;
      ctx.stroke();
      ctx.strokeStyle = B.lip || '#ffffff'; ctx.lineWidth = 4;
      ctx.stroke();
      drawShore(B, side);               // the harbour's ships, lighthouse and quays

      /* Sastrugi: the ridges wind carves into packed snow, running the way
         the wind ran. These used to be ellipses, and from directly overhead
         a shaded ellipse on snow reads as a puddle, which is the one thing
         it cannot be up here. */
      ctx.strokeStyle = B.bankShade;
      ctx.lineCap = 'round';
      var base = Math.floor(W.dist / 96) * 96;
      for (var fi = -1; fi < 11; fi++) {
        var fd = base + fi * 96;
        var fy = scrY(fd);
        if (fy < -160 || fy > VIEW_H + 160) continue;
        var fc = chuteAt(fd) - chuteHere();
        var wob2 = Math.sin(fd * 0.011 + side * 2.1) * 9 + Math.sin(fd * 0.03) * 4;
        var ex = VIEW_W / 2 + fc + side * (CHUTE + wob2) * runK(fd);
        var off = 10 + ((fi * 29) % 26);
        var len = 34 + ((fi * 37) % 44);
        var lean = side * (2 + ((fi * 13) % 7));
        var fm = W.bends.length ? bendSlant(fd) * len / 2 : 0;      // along the run on a bend
        ctx.globalAlpha = 0.13 + ((fi * 7) % 5) * 0.022;
        ctx.lineWidth = 3 + ((fi * 11) % 3);
        ctx.beginPath();
        ctx.moveTo(ex + side * off + fm, fy - len / 2);
        ctx.lineTo(ex + side * off + lean - fm, fy + len / 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });
  }

  /* The pictures of what is about to come over the top of the screen are
     made a little before it does (AHEAD), out of what is left of the
     frame's share once everything on screen has had its own, at most
     PREP_N a frame: made the frame it came into view, a rock's picture
     landed on the same frame as the next stretch's, the fish and a bridge,
     and those were the frames that ran late on a slow phone (OPPO A9 2020,
     test.html report 7, 24 Nov 2026: 14-24% of them, against 9% on a plain
     stretch). Nothing is drawn: PREP has drawPictured make and return. */
  var PREP = false, AHEAD = 260, PREP_N = 2;
  function prepAhead() {
    if (PRP.spriteBudget <= 0) return;
    var keepB = PRP.spriteBudget, give = Math.min(PRP.spriteBudget, PREP_N), B = pal(), roofs = 0;
    PRP.spriteBudget = give; PREP = true;
    try {
      for (var i = 0; i < W.objects.length && PRP.spriteBudget > 0; i++) {
        var o = W.objects[i], y = scrY(o.d);
        if (o.t === 'tunnel') {          // a bridge's roof (prepBridges makes it once it is in), one a frame: they are big
          if (roofs || y >= -120 || y < -120 - AHEAD) continue;
          var r0 = PRP.spriteBudget;
          bridgeKind(o, B); roofSet(o, B, roofInk(B), true);
          if (PRP.spriteBudget < r0) { roofs++; PICS.ahead++; }
          continue;
        }
        if (y > -140 || y < -140 - AHEAD) continue;
        var x = scrX(o.x), n0 = PRP.spriteBudget;
        if (o.t === 'rock') drawRock(x, y, o, B);
        else if (o.t === 'tree') drawTree(x, y, o, B);
        else if (o.t === 'deco') { if (o.kind === 'tree') drawTree(x, y, o, B); else drawRock(x, y, o, B); }
        else if (o.t === 'ramp') drawRamp(x, y, o, B);
        else continue;
        PICS.ahead += n0 - PRP.spriteBudget;
      }
    } finally { PREP = false; PRP.spriteBudget = keepB - (give - PRP.spriteBudget); }
  }
  function drawObjects() {
    var list = W.objects.filter(function (o) {
      var y = scrY(o.d);
      /* The finish is 450 units tall and is the one thing the player needs
         to see coming, so it is kept well before the ordinary cull. */
      if (o.t === 'finish') return y > -700 && y < VIEW_H + 200;
      /* A spanned thing is culled on BOTH its ends: its near end can be off
         the bottom of the screen while most of it is still in view. */
      if (o.t === 'nunatak') return scrY(o.d + o.span) < VIEW_H + 160 && y > -160;
      return y > -140 && y < VIEW_H + 140;
    }).sort(function (a, b) { return a.d - b.d; });        // nearest drawn last

    var B = pal();
    for (var i = 0; i < list.length; i++) {
      var o = list[i], x = scrX(o.x), y = scrY(o.d);
      /* turned with a bend (never a tunnel: none is laid on one) */
      if (o.a) { ctx.save(); ctx.translate(x, y); ctx.rotate(o.a); ctx.translate(-x, -y); }
      if (o.t === 'tunnel')      continue;               // drawn in its own pass
      else if (o.t === 'finish')  drawFinish(y, o, B);
      else if (o.t === 'crevasse') drawCrevasse(y, o, B);
      else if (o.t === 'ramp')   drawRamp(x, y, o, B);
      else if (o.t === 'rock')   drawRock(x, y, o, B);
      else if (o.t === 'tree')   drawTree(x, y, o, B);
      else if (o.t === 'roll')   drawRoller(x, y, o, B);
      else if (o.t === 'deco') {                       // never a hazard, so it sits back
        if (!(B.shore > 0.5 && Math.abs(o.x - chuteAt(o.d)) > CHUTE)) {   // the harbour's banks have their own
          ctx.globalAlpha = 0.82;
          if (o.kind === 'tree') drawTree(x, y, o, B); else drawRock(x, y, o, B);
          ctx.globalAlpha = 1;
        }
        /* hidden behind the harbour's own banks: the pictures it held from
           the stretch before go back to the pool now (test/fade.js) */
        else if (o._pics) freeAll(o);
      }
      else if (o.t === 'gate')   drawGate(x, y, o, 'back');
      else if ((o.t === 'fish' || o.t === 'gold') && o.leap) drawLeapingFish(o, o.t === 'gold');
      else if (o.t === 'fish')   { if (!o.got) drawFish(x, y, o, false); }
      else if (o.t === 'gold')   { if (!o.got) drawFish(x, y, o, true); }
      else if (o.t === 'bubble') { if (!o.got) drawBubble(x, y, o); }
      else if (o.t === 'find')   { if (!o.got) drawFind(x, y, o); }
      else if (o.t === 'gift')   { if (!o.got) (o.k === 'sun' ? drawSun : o.k === 'lantern' ? drawLantern : drawGift)(x, y, o); }
      else if (o.t === 'koi')    { if (!o.got) drawKoi(ctx, x, y, o.r, (W ? W.t : 0) * 0.08 + o.ph, o.v); }
      else if (o.t === 'clock')  { if (!o.got) drawClock(x, y, o); }
      else if (o.t === 'rush')   { if (!o.got) drawRushBall(x, y, o); }
      else if (o.t === 'chill' || o.t === 'twin' || o.t === 'call') {
        if (!o.got) drawFind3(x, y, o);
      }
      else if (o.t === 'drift')  drawDrift(x, y, o, B);
      else if (o.t === 'geyser') drawGeyser(x, y, o, B);
      else if (o.t === 'nunatak') drawNunatak(o, B);
      if (o.a) ctx.restore();
    }
    prepAhead();
    for (i = 0; i < W.puffs.length; i++) {
      var p = W.puffs[i];
      ctx.globalAlpha = Math.max(0, p.life / p.max) * 0.75;
      ctx.fillStyle = p.tint || B.snowA;     // pure white glares on the night run
      ctx.beginPath(); ctx.arc(scrX(p.x), scrY(p.d), p.s, 0, 6.2832); ctx.fill();
    }
    /* the stones of a boulder the mammoth broke: two paths, the lit ones
       and the dark, each stone four corners turning as it flies */
    if (W.chips && W.chips.length) {
      ctx.globalAlpha = 1; ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(30,26,22,.5)';
      for (var cz = 0; cz < 2; cz++) {
        ctx.beginPath();
        for (i = 0; i < W.chips.length; i++) {
          var hc = W.chips[i];
          if ((hc.dark ? 1 : 0) !== cz) continue;
          var hx = scrX(hc.x), hy = scrY(hc.d), hr = hc.s * Math.min(1, hc.life / 12);
          ctx.moveTo(hx + Math.cos(hc.a) * hr, hy + Math.sin(hc.a) * hr);
          for (var ck = 1; ck < 4; ck++) {
            var cr2 = hr * (ck % 2 ? 0.66 : 0.9);
            ctx.lineTo(hx + Math.cos(hc.a + ck * 1.62) * cr2, hy + Math.sin(hc.a + ck * 1.62) * cr2);
          }
          ctx.closePath();
        }
        ctx.fillStyle = cz ? B.rockDark : B.rock; ctx.fill(); ctx.stroke();
      }
    }
    /* The fan of snow off his edge, seventy-odd flecks: in five steps of
       fading and two sizes, each a rim (so it shows on pale ice) and then
       the white, one stroke apiece, rather than two strokes a fleck. */
    ctx.lineCap = 'round';
    for (var qa = 0; qa < 5; qa++) for (var qz = 0; qz < 2; qz++) {
      var some = false;
      ctx.beginPath();
      for (i = 0; i < W.spray.length; i++) {
        var q = W.spray[i];
        if (Math.min(4, (Math.max(0, q.life / q.max) * 5) | 0) !== qa || (q.s >= 2.4 ? 1 : 0) !== qz) continue;
        var qx = scrX(q.x), qy = scrY(q.d);
        ctx.moveTo(qx, qy); ctx.lineTo(qx - q.vx * 2.2, qy + q.vd * 2.2);
        some = true;
      }
      if (!some) continue;
      var qs = qz ? 2.9 : 1.9;                        // the middle of each size, 1.4 to 3.4
      ctx.globalAlpha = (qa + 0.5) / 5 * 0.95;
      ctx.strokeStyle = B.bankShade; ctx.lineWidth = qs * 2.2; ctx.stroke();
      ctx.strokeStyle = B.snowA; ctx.lineWidth = qs * 1.5; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }


  /* props.js (moved out of here, SYSTEMS 263): what it needs from here, and what comes back */
  var PRP = makeProps({
    CHUTE: CHUTE,
    FADE: FADE,
    PR: PR,
    ROLL_R: ROLL_R,
    RUSH_FRAMES: RUSH_FRAMES,
    bankX: bankX,
    biome: biome,
    chuteAt: chuteAt,
    chuteHere: chuteHere,
    clamp: clamp,
    clockGain: clockGain,
    formOf: formOf,
    frnd: frnd,
    geyserPhase: geyserPhase,
    geyserUp: geyserUp,
    geyserUpF: geyserUpF,
    hh: hh,
    lerp: lerp,
    lumOf: lumOf,
    mixHex: mixHex,
    nunEdge: nunEdge,
    pal: pal,
    rgbOf: rgbOf,
    rr: rr,
    scrX: scrX,
    scrY: scrY,
    zoneB: zoneB,
    zoneLen: zoneLen,
    get CRE() { return CRE; },
    get HILL() { return HILL; },
    get PAL() { return PAL; },
    get PLAYER_Y() { return PLAYER_Y; },
    get PREP() { return PREP; },
    get SPARE() { return SPARE; },
    get VIEW_H() { return VIEW_H; },
    get VIEW_W() { return VIEW_W; },
    get W() { return W; },
    get canvas() { return canvas; },
    get ctx() { return ctx; }, set ctx(v) { ctx = v; },
    get drawK() { return drawK; },
    get glowAt() { return glowAt; },
    get paintCreature() { return paintCreature; },
    get skin() { return skin; }
  });
  var BRIDGE_KINDS = PRP.BRIDGE_KINDS, CUBE_TONE = PRP.CUBE_TONE, PICS = PRP.PICS, ROLL_OUT = PRP.ROLL_OUT,
      ROOF_RGB = PRP.ROOF_RGB, SPRITES_PER_FRAME = PRP.SPRITES_PER_FRAME, bridgeKind = PRP.bridgeKind, cubeFaces = PRP.cubeFaces,
      drawBridges = PRP.drawBridges, drawBubble = PRP.drawBubble, drawClock = PRP.drawClock, drawCrevasse = PRP.drawCrevasse,
      drawDrift = PRP.drawDrift, drawFind = PRP.drawFind, drawFind3 = PRP.drawFind3, drawFinish = PRP.drawFinish,
      drawFish = PRP.drawFish, drawGate = PRP.drawGate, drawGateFronts = PRP.drawGateFronts, drawGeyser = PRP.drawGeyser,
      drawGift = PRP.drawGift, drawGulls = PRP.drawGulls, drawKoi = PRP.drawKoi, drawLantern = PRP.drawLantern,
      drawLeapingFish = PRP.drawLeapingFish, drawNeon = PRP.drawNeon, drawNunatak = PRP.drawNunatak, drawRamp = PRP.drawRamp,
      drawRock = PRP.drawRock, drawRollBall = PRP.drawRollBall, drawRollTracks = PRP.drawRollTracks, drawRoller = PRP.drawRoller,
      drawRushBall = PRP.drawRushBall, drawShore = PRP.drawShore, drawSun = PRP.drawSun, drawTree = PRP.drawTree,
      fadeOf = PRP.fadeOf, findHue = PRP.findHue, freeAll = PRP.freeAll, giftPic = PRP.giftPic,
      glint4 = PRP.glint4, lanternPic = PRP.lanternPic, nextOf = PRP.nextOf, paintGift = PRP.paintGift,
      paintGiftIcon = PRP.paintGiftIcon, paintLantern = PRP.paintLantern, paintSunFace = PRP.paintSunFace, paintSunRays = PRP.paintSunRays,
      polyPath = PRP.polyPath, prepBridges = PRP.prepBridges, prizeFx = PRP.prizeFx, realFish = PRP.realFish,
      rollMorph = PRP.rollMorph, roofInk = PRP.roofInk, roofSet = PRP.roofSet, snowBurst = PRP.snowBurst,
      sunPic = PRP.sunPic;

  /* creatures.js (moved out of here, SYSTEMS 263): what it needs from here, and what comes back */
  var CRE = makeCreatures({
    SOAR_FRAMES: SOAR_FRAMES,
    clamp: clamp,
    drawBubble: drawBubble,
    drawClock: drawClock,
    drawDrift: drawDrift,
    drawFind: drawFind,
    drawFind3: drawFind3,
    drawFish: drawFish,
    drawGate: drawGate,
    drawHeart: drawHeart,
    drawRamp: drawRamp,
    drawRock: drawRock,
    drawRushBall: drawRushBall,
    drawTree: drawTree,
    glint4: glint4,
    mixHex: mixHex,
    paintLantern: paintLantern,
    rr: rr,
    get HILL() { return HILL; },
    get LITE() { return LITE; },
    get SPARE() { return SPARE; },
    get W() { return W; },
    get ctx() { return ctx; }, set ctx(v) { ctx = v; }
  });
  var ALT_PAINT = CRE.ALT_PAINT, comicPic = CRE.comicPic, glowAt = CRE.glowAt, paintCreature = CRE.paintCreature,
      paintHint = CRE.paintHint;


  function drawPenguin() {
    var S = skin || SKINS[0];
    /* heading, forward is up. Measured against a floor on the speed: with
       the hill slowed nearly to a stop the slightest sideways drift turned
       him almost side-on, and each tap swung him across — the shiver a new
       player saw in the tutorial's first seconds. */
    var ang = Math.atan2(W.vx + (W.carryV || 0), Math.max(W.speed, 3)) * 0.85;   // the way he really goes, a bend's carry with it
    var crashed = W.state !== 'run';
    /* The eyes: a blink every few seconds (a little irregular, never in
       the same rhythm twice running), a glance at the nearest fish ahead,
       and wide for a moment after a close call. */
    var bt = W.t % 263, shut = bt < 4 ? 0.1 : bt < 7 ? 0.5 : (W.t % 571 < 4 ? 0.1 : 1);
    var lx = 0, ly = -0.4, best = 1e9;
    for (var fi = 0; fi < W.objects.length; fi++) {
      var fo = W.objects[fi];
      if ((fo.t !== 'fish' && fo.t !== 'gold') || fo.got) continue;
      var fdd = fo.d - W.dist, fdx = fo.x - W.px;
      if (fdd < 10 || fdd > 240) continue;
      var dist2 = fdd * fdd + fdx * fdx;
      if (dist2 < best) { best = dist2; var len = Math.sqrt(dist2);
        /* into the animal's own frame: forward is up, and it is turned by ang */
        var vx = fdx / len, vy = -fdd / len;
        lx = vx * Math.cos(-ang) - vy * Math.sin(-ang); ly = vx * Math.sin(-ang) + vy * Math.cos(-ang); }
    }
    var alarm = Math.max(W.closeT, W.perfT);
    CRE.EYE = { shut: crashed ? 0.1 : shut, wide: alarm > 0 ? 1 + 0.45 * Math.min(1, alarm / 30) : 1,
            lx: crashed ? 0 : lx, ly: crashed ? 0 : ly };
    /* Being briefly safe is shown with a ring, not by messing with the
       animal itself. Two earlier attempts were both worse: half opacity
       let the seams between a creature's lumps show through as circles,
       and blinking it out left you unable to see your own line for half
       of the second that matters most. */
    var safe = W.invuln > 0 && !crashed && !W.demo;

    /* Rushing: he has become a snowball, rolling and throwing a wake (see
       drawRollBall). It was a see-through ball round him before. */
    var roll = crashed ? 0 : rollMorph();
    if (roll > 0) {
      var left = W.rushT / RUSH_FRAMES, px = scrX(W.px);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,.5)';
      ctx.lineCap = 'round';
      for (var wq = 0; wq < 9; wq++) {                  // the wake, streaming out behind
        var ws = wq % 2 ? 1 : -1;
        ctx.globalAlpha = 0.6 * (1 - wq / 11) * Math.min(1, left * 4) * roll;
        ctx.lineWidth = 6 - wq * 0.45;
        ctx.beginPath();
        ctx.moveTo(px + ws * (14 + wq * 5), PLAYER_Y + 18 + wq * 9);
        ctx.lineTo(px + ws * (20 + wq * 7), PLAYER_Y + 46 + wq * 13);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(scrX(W.px), PLAYER_Y);
    ctx.rotate(crashed && W.crashAt ? W.crashAt.spin : ang);
    var lift = 0;
    if (airborne()) {
      var p = 1 - (W.airTo - W.dist) / W.airSpan;    // 0 at the lip, 1 at touchdown
      lift = Math.sin(Math.PI * clamp(p, 0, 1));

      /* Over the hole there is nothing for a shadow to fall on, so height
         has to be said another way: rushing air, streaming past and behind. */
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,.55)';
      ctx.lineCap = 'round';
      for (var a = 0; a < 7; a++) {
        var side = a % 2 ? 1 : -1;
        var off = 26 + (a * 13) % 34;
        var len = 22 + lift * 30 + (a * 7) % 14;
        var wob = Math.sin(W.t * 0.4 + a) * 3;
        ctx.globalAlpha = (0.2 + 0.4 * lift) * (1 - a / 9);
        ctx.lineWidth = 3.4 - a * 0.3;
        ctx.beginPath();
        ctx.moveTo(side * off + wob, 16 + a * 5);
        ctx.lineTo(side * (off + 5) + wob, 16 + a * 5 + len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    /* Spray off his belly, longer the faster he goes. */
    if (!crashed && !airborne() && roll < 0.5) {
      var spw = pace();
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineCap = 'round';
      for (var sq = 0; sq < 6; sq++) {
        var ss = sq % 2 ? 1 : -1;
        var sh = (10 + sq * 7) * (0.6 + 1.5 * spw);
        ctx.globalAlpha = (0.30 - sq * 0.04) * (0.35 + 0.65 * spw);
        ctx.lineWidth = 4 - sq * 0.5;
        ctx.beginPath();
        ctx.moveTo(ss * (7 + sq * 3), 16 + sq * 4);
        ctx.lineTo(ss * (10 + sq * 4), 16 + sq * 4 + sh);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    /* Everything the creature needs to look alive: where it is in its
       stride (faster downhill means quicker paddling), and how hard it is
       leaning. One shared `wag` moved both sides of an animal the same
       way, which is why they read as pictures — nothing alternates. */
    var gait = W.gait || 0;
    var turn = clamp(W.vx / Math.max(1, DRIFT * W.speed), -1, 1);
    /* curling up as the snow wraps him; all snowball, he is not drawn */
    if (roll < 0.98) paintCreature(ctx, S, {
      ang: ang, wag: Math.sin(gait) * 0.1, gait: gait, turn: turn,
      scale: 1.45 * (1 - 0.42 * roll), lift: lift, air: airborne(), squash: W.squash || 0,
      shield: (W.shield > 0 && !crashed) ? W.t : -1, alt: CRE.PLAYER_ALT
    });
    if (roll > 0) {
      ctx.save();
      ctx.rotate(-(crashed && W.crashAt ? W.crashAt.spin : ang));   // back to the hill's own frame
      drawRollBall(0, -lift * 18, ang, roll, lift);
      ctx.restore();
    }

    if (safe) {
      /* Short spokes flung outward, turning and dying away. The shield is
         a circle, so this must not be one: the two can be on together —
         they were, the very first time I looked at it — and a ring inside
         a bubble is two circles nobody can tell apart. These sit outside
         the bubble and point away from it. */
      var life = Math.min(1, W.invuln / 30);
      var puls = 0.6 + 0.4 * Math.sin(W.t * 0.45);
      ctx.save();
      ctx.rotate(W.t * 0.05);
      ctx.lineCap = 'round';
      for (var sp = 0; sp < 10; sp++) {
        var a2 = sp / 10 * 6.2832;
        var r0 = 52, r1 = r0 + 6 + (sp % 3) * 3;
        ctx.strokeStyle = 'rgba(200,244,255,' + (0.9 * life * puls).toFixed(2) + ')';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a2) * r0, Math.sin(a2) * r0);
        ctx.lineTo(Math.cos(a2) * r1, Math.sin(a2) * r1);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /* A tall phone shows far more hill than a laptop does. Left alone that
     would hand the phone player several extra seconds of warning, so past a
     fixed budget of clearly-readable hill the distance hazes over: shapes
     still show through, but not sharply enough to plan on. */
  /* Haze over the far end of the hill, above what you can always read
     plainly: clear at CLEAR_AHEAD, 0.82 at the top edge. */
  function hazeA(y, top) {
    if (y >= top) return 0;
    var u = (top - y) / top;
    return u < 0.55 ? 0.5 * u / 0.55 : 0.5 + 0.32 * (u - 0.55) / 0.45;
  }
  /* Night closes the hill in: the far end of the run fades out, so a tap has
     to be committed to before the next row is fully in view. The fog is f
     at the top edge, f·0.28 at 0.65 of the way down to h, clear at h. */
  function fogA(y, h, f) {
    var v = y / h;
    return v < 0.65 ? f * (1 - 0.72 * v / 0.65) : f * 0.28 * (1 - (v - 0.65) / 0.35);
  }
  /* The two lie over the same top of the screen, and painted one over the
     other they were two passes over half its pixels on every frame (twelve
     stretches of fourteen have fog). A veil over a veil is one veil, alpha
     1 − (1 − a)(1 − b) with the colours weighted to match, so they go down
     together in one pass, stopped wherever either has a stop and every
     sixteenth of the way between, since their product is not a straight
     line. */
  function drawVeils() {
    var B = pal(), top = PLAYER_Y - CLEAR_AHEAD, h = PLAYER_Y - 40;
    var haze = top > 8, fog = !!(B.fog && B.fogRGB);
    if (!haze && !fog) return;
    var hr = (B.hazeRGB || '220,238,250').split(','), fr = fog ? B.fogRGB.split(',') : hr;
    var H = fog ? h : top, g = ctx.createLinearGradient(0, 0, 0, H), N = 16, ys = [0, top * 0.45, top, h * 0.65, H], i;
    for (i = 1; i < N; i++) ys.push(H * i / N);
    ys = ys.filter(function (y) { return y >= 0 && y <= H; }).sort(function (p, q) { return p - q; });
    for (i = 0; i < ys.length; i++) {
      var y = ys[i], a = haze ? hazeA(y, top) : 0, b = fog ? fogA(y, h, B.fog) : 0;
      var A = 1 - (1 - a) * (1 - b), wa = A > 0 ? a * (1 - b) / A : 0, wb = 1 - wa;
      g.addColorStop(y / H, 'rgba(' + Math.round(hr[0] * wa + fr[0] * wb) + ',' + Math.round(hr[1] * wa + fr[1] * wb) + ',' +
                                      Math.round(hr[2] * wa + fr[2] * wb) + ',' + A.toFixed(3) + ')');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, H);
  }

  function drawFlakes() {
    var A = (pal().air) || AIR0, hot = A.hot || 0, f, i, a;
    var lim = Math.round(W.flakes.length * (0.34 + 0.66 * (A.n === undefined ? 0 : A.n)) * (SPARE ? 0.4 : 1));
    if (!hot) {
      /* plain snow is one colour at one strength: one path, one fill */
      ctx.globalAlpha = A.a;
      ctx.fillStyle = 'rgb(' + A.rgb + ')';
      ctx.beginPath();
      for (i = 0; i < lim; i++) {
        f = W.flakes[i];
        ctx.moveTo(f.x + f.r, f.y);
        ctx.arc(f.x, f.y, f.r, 0, 6.2832);
      }
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    if (hot > 0.02) ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < lim; i++) {
      f = W.flakes[i];
      /* An ember is a coal, not a flake: it pulses as it burns down. */
      a = A.a * (hot ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(W.t * 0.13 + f.ph)) : 1);
      if (hot > 0.02 && !SPARE) {                    // the heat it throws
        ctx.globalAlpha = a * 0.3 * hot;
        ctx.fillStyle = 'rgb(' + A.rgb + ')';
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 3.4, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = hot > 0.5 ? '#ffe9b0' : 'rgb(' + A.rgb + ')';
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * (hot ? 0.35 + 1.5 * (f.ph / 6.2832) : 1), 0, 6.2832);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  /* The bank edge, as drawChute lays it down. Anything that has to sit ON
     the bank has to follow the same wobble or it drifts off the edge. */
  function bankX(d, side) {
    var c = chuteAt(d) - chuteHere();
    var wob = Math.sin(d * 0.011 + side * 2.1) * 9 + Math.sin(d * 0.03) * 4;
    return VIEW_W / 2 + c + side * (CHUTE + wob) * runK(d);
  }
  /* Everything pinned to world distance rather than to the screen, so it
     scrolls past with the hill instead of swimming on top of it. */
  function eachAlong(gap, run, fn) {
    var base = Math.floor(W.dist / gap) * gap;
    for (var i = -1; i < run; i++) {
      var d = base + i * gap, y = scrY(d);
      if (y < -200 || y > VIEW_H + 200) continue;
      fn(d, y, i);
    }
  }

  function drawGround() {
    var B = pal();
    /* Open lava either side of the line. It is the reason that stretch is
       frightening, so it is drawn bright and it moves. */
    if ((B.lava || 0) > 0.01) {
      var amt = B.lava;
      ctx.save();
      [-1, 1].forEach(function (side) {
        for (var pass = 0; pass < 2; pass++) {
          ctx.beginPath();
          for (var y = -40; y <= VIEW_H + 40; y += 14) {
            var d = W.dist + (PLAYER_Y - y);
            var x = bankX(d, side) + side * (34 + 16 * Math.sin(d * 0.008 + side));
            y === -40 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
          }
          ctx.lineCap = 'round';
          ctx.lineWidth = pass ? 13 : 36;
          ctx.strokeStyle = pass ? 'rgba(255,214,132,' + (0.85 * amt).toFixed(3) + ')'
                                 : 'rgba(226,74,16,' + (0.42 * amt).toFixed(3) + ')';
          ctx.stroke();
        }
      });
      /* Brighter clots riding down the channel, so it reads as flowing. */
      ctx.globalCompositeOperation = 'lighter';
      eachAlong(150, 8, function (d, y, i) {
        var side = ((i + Math.floor(W.dist / 150)) % 2) ? 1 : -1;
        var bob = Math.sin(W.t * 0.03 + i) * 8;
        var x = bankX(d, side) + side * (34 + 16 * Math.sin(d * 0.008 + side));
        var g = ctx.createRadialGradient(x, y + bob, 0, x, y + bob, 46);
        g.addColorStop(0, 'rgba(255,236,186,' + (0.7 * amt).toFixed(3) + ')');
        g.addColorStop(0.4, 'rgba(255,128,32,' + (0.34 * amt).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(220,60,10,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y + bob, 46, 0, 6.2832); ctx.fill();
      });
      ctx.restore();
    }

    /* Rowan along the banks: three or four berries to a cluster, half sunk
       in the snow, with the snow dimpled under each one. */
    if ((B.berries || 0) > 0.01) {
      var ba = B.berries;
      eachAlong(58, 16, function (d, y, i) {
        var side = Math.sin(d * 0.021) > 0 ? 1 : -1;
        var off = 30 + ((i * 37) % 46);
        var bx = bankX(d, side) + side * off;
        var n = 4 + ((i * 13) % 3);
        for (var k = 0; k < n; k++) {
          var a = k / n * 6.2832 + d * 0.01;
          var px = bx + Math.cos(a) * 9, py = y + Math.sin(a) * 8;
          ctx.globalAlpha = 0.22 * ba;
          ctx.fillStyle = '#7c95ad';
          ctx.beginPath(); ctx.arc(px + 1.5, py + 2, 4.2, 0, 6.2832); ctx.fill();
          ctx.globalAlpha = ba;
          ctx.fillStyle = '#c62f28';
          ctx.beginPath(); ctx.arc(px, py, 4.6, 0, 6.2832); ctx.fill();
          ctx.fillStyle = 'rgba(255,190,180,.75)';     // the highlight on each
          ctx.beginPath(); ctx.arc(px - 1.4, py - 1.5, 1.6, 0, 6.2832); ctx.fill();
        }
        ctx.globalAlpha = 1;
      });
    }

    /* Frost catching the moon. Each point has its own clock, so they come
       and go rather than blinking together. */
    if ((B.sparkle || 0) > 0.01) {
      var sa = B.sparkle;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      eachAlong(34, 30, function (d, y, i) {
        for (var s3 = 0; s3 < 3; s3++) {
          var seedy = Math.sin(d * 0.0731 + i * 2.7 + s3 * 1.9);
          var x = scrX(seedy * CHUTE * 1.06);
          var yy = y + ((s3 * 11) % 26) - 13;
          var tw = Math.sin(W.t * 0.09 + d * 0.31 + s3 * 2.4);
          if (tw < 0.2) continue;
          var k = (tw - 0.2) / 0.8, r = 1.4 + 3.0 * k;
          ctx.globalAlpha = k * 0.95 * sa;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(x, yy, r, 0, 6.2832); ctx.fill();
          ctx.fillRect(x - r * 3.4, yy - 0.7, r * 6.8, 1.4);   // the cross-flare
          ctx.fillRect(x - 0.7, yy - r * 3.4, 1.4, r * 6.8);
        }
      });
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  /* Wind along the sides, and only once he is really moving. Kept off the
     middle third so it never competes with the line he is reading. */
  function drawSpeedStreaks() {
    if (SPARE) return;                 // atmosphere only (low effects)
    /* a perfect tap throws the streaks out as if he had surged */
    var sp = Math.min(1, pace() + (W.perfT > 0 ? 0.45 * W.perfT / 50 : 0));
    if (sp < 0.10) return;
    var k = clamp((sp - 0.10) / 0.45, 0, 1);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineCap = 'round';
    var step = 150, base = Math.floor((W.dist - 200) / step) * step;
    for (var i = 0; i < 26; i++) {
      var d = base + i * step;
      var y = scrY(d);
      if (y < -260 || y > VIEW_H + 120) continue;
      var h = ((i * 37) % 100) / 100;
      var side = (i % 2) ? 1 : -1;
      /* outside the middle third, hugging the edge of the frame */
      var x = VIEW_W / 2 + side * (VIEW_W * (0.34 + 0.15 * h));
      var len = (90 + 230 * h) * k;
      ctx.globalAlpha = (0.16 + 0.40 * h) * k;
      ctx.lineWidth = 1.6 + 2.8 * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + side * 4, y + len);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /* The fox's moment: the edges of the view go soft and warm, the amber
     of his eyes, while the hill is slowed. Only for looks: the slowing
     itself is what tells (gone at low effects). */
  function drawReflex() {
    if (!(W.reflexT > 0) || SPARE) return;
    var k = Math.min(1, (1 - reflexK()) / (1 - REFLEX_FACTOR));
    if (k <= 0.01) return;
    ctx.save();
    var g = ctx.createRadialGradient(VIEW_W / 2, PLAYER_Y, VIEW_W * 0.14, VIEW_W / 2, PLAYER_Y, VIEW_W * 0.85);
    g.addColorStop(0, 'rgba(255,236,200,0)');
    g.addColorStop(0.5, 'rgba(255,214,150,' + (0.2 * k).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(226,166,84,' + (0.55 * k).toFixed(3) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }
  /* The frame closes in at speed. Subtle on purpose — it is a pressure you
     feel rather than a frame you notice. */
  function drawChill() {
    if (W.chillT <= 0) return;
    var k = Math.min(1, W.chillT / 40);
    ctx.save();
    /* The first pass was so faint you could not tell it was on. It has to
       be visible enough to explain why the hill suddenly went quiet. */
    var g = ctx.createRadialGradient(VIEW_W / 2, PLAYER_Y, VIEW_W * 0.12,
                                     VIEW_W / 2, PLAYER_Y, VIEW_W * 0.9);
    g.addColorStop(0, 'rgba(186,232,255,0)');
    g.addColorStop(0.55, 'rgba(168,220,250,' + (0.22 * k).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(132,196,238,' + (0.62 * k).toFixed(3) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    /* frost creeping in from the edges */
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.72 * k).toFixed(3) + ')';
    ctx.lineCap = 'round';
    for (var i = 0; i < 26; i++) {
      var side = i % 2 ? 1 : -1, h = ((i * 37) % 100) / 100;
      var x = VIEW_W / 2 + side * VIEW_W * (0.46 - 0.06 * h);
      var y = VIEW_H * h;
      ctx.lineWidth = 2.2 + h * 3.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - side * (18 + 52 * h * k), y + 18 - 36 * h);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* The run he has made: a groove in the ice behind him, a shadowed cut
     with a line of light along one lip, fading as it falls behind. Under a
     snow rush it is cut deeper and catches the light gold. */
  function drawTrail() {
    var tr = W.trail;
    if (!tr || tr.length < 2) return;
    var S = skin || SKINS[0], feet = FEET[S.feet || S.shape];
    if (feet) { drawPrints(tr, feet); return; }
    /* Drawn as unbroken strokes, a few points each, so no two pieces of the
       line overlap: drawn segment by segment with round ends, every joint
       was painted twice and the groove came out as a string of beads. */
    var BAND = 6;
    ctx.save();
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    for (var pass = 0; pass < 2; pass++) {
      for (var i0 = 0; i0 < tr.length - 1; i0 += BAND) {
        var end = Math.min(tr.length - 1, i0 + BAND);
        var p1 = tr[end];
        var back = clamp((W.dist - tr[i0].d) / (BEHIND + 40), 0, 1), fade = 1 - back;
        var rush = !!tr[end].rush;
        var off = pass ? -PR * 0.32 : 0;
        if (pass === 0) {
          ctx.strokeStyle = rush ? 'rgba(150,110,40,' + (0.22 * fade).toFixed(3) + ')'
                                 : 'rgba(40,96,140,' + (0.24 * fade).toFixed(3) + ')';
          ctx.lineWidth = PR * (rush ? 1.15 : 0.9);
        } else {
          ctx.strokeStyle = rush ? 'rgba(255,224,140,' + (0.5 * fade).toFixed(3) + ')'
                                 : 'rgba(255,255,255,' + (0.55 * fade).toFixed(3) + ')';
          ctx.lineWidth = 1.6;
        }
        ctx.beginPath();
        var open = false;
        for (var i = i0; i <= end; i++) {
          var p = tr[i];
          if (p.x === null) { open = false; continue; }
          var x = scrX(p.x) + off, y = scrY(p.d);
          if (open) ctx.lineTo(x, y); else { ctx.moveTo(x, y); open = true; }
        }
        ctx.stroke();
      }
    }
    ctx.restore();
    /* a penguin's toboggan track is more than the groove: a scuff from
       each foot as it kicks, and the long brush of the flippers when they
       row, either side */
    if (!S.shape || S.shape === 'penguin') drawPrints(tr, PENG_MARKS);
    else if (S.shape === 'monkey') drawPrints(tr, MONKEY_MARKS);
  }

  /* What a running animal leaves on the hill instead of a groove: a print
     where each foot came down. Each foot is listed by its place in the
     stride (on, in radians of the gait, the moment it lands — the same
     clock the body painter moves the legs by), where it lands in the
     drawing's units (x across, y ahead of the body negative), and the
     print it makes. Animals that slide on their bellies have no entry and
     cut the groove. */
  var FEET = {
    /* the gallop in bodyReindeer: a foreleg lands at the front of its
       reach, a hind leg as it comes forward under the body */
    reindeer: [
      { on: 0,           x: -11.6, y: -35, k: 'hoof', r: 2.6 }, { on: -0.45,        x: 11.6, y: -35, k: 'hoof', r: 2.6 },
      { on: Math.PI - 0.15, x: -10.9, y: 26, k: 'hoof', r: 2.7 }, { on: Math.PI - 0.6, x: 10.9, y: 26, k: 'hoof', r: 2.7 }
    ],
    muskox: [
      { on: 0,           x: -12.6, y: -25, k: 'hoof', r: 3.1 }, { on: -0.45,        x: 12.6, y: -25, k: 'hoof', r: 3.1 },
      { on: Math.PI - 0.15, x: -11.9, y: 26, k: 'hoof', r: 3.1 }, { on: Math.PI - 0.6, x: 11.9, y: 26, k: 'hoof', r: 3.1 }
    ],
    /* a hare's track: the two forefeet one behind the other, then the
       long hind feet side by side ahead of them */
    hare: [
      { on: 0.9, x: -6, y: -24.6, k: 'round', r: 1.9 }, { on: 0.9, x: 6, y: -19.4, k: 'round', r: 1.9 },
      { on: Math.PI, x: -15, y: -6, k: 'long', r: 3.4 }, { on: Math.PI, x: 15, y: -6, k: 'long', r: 3.4 }
    ],
    /* a lemming's: tiny prints in pairs, a quick trot (its legs go 1.8
       times the gait's clock) */
    lemming: [
      { on: -Math.PI / 2, mul: 1.8, x: -11, y: -18, k: 'round', r: 1.3 }, { on: Math.PI / 2, mul: 1.8, x: 11, y: -18, k: 'round', r: 1.3 },
      { on: Math.PI / 2, mul: 1.8, x: -11.5, y: 11, k: 'round', r: 1.3 }, { on: -Math.PI / 2, mul: 1.8, x: 11.5, y: 11, k: 'round', r: 1.3 }
    ],
    /* a big cat's: round pads with four toes, the forepaws landing at the
       front of their reach, the hind paws close behind them */
    leopard: [
      { on: 0, x: -9.5, y: -39, k: 'pad', r: 3 }, { on: -0.4, x: 9.5, y: -39, k: 'pad', r: 3 },
      { on: Math.PI - 0.15, x: -9, y: 9, k: 'pad', r: 3.2 }, { on: Math.PI - 0.55, x: 9, y: 9, k: 'pad', r: 3.2 }
    ],
    /* the owl flies: it leaves nothing on the ice */
    owl: [],
    raven: [],
    /* a dog's: oval pads with four toes, the gallop of the leopard */
    husky: [
      { on: 0, x: -9, y: -37, k: 'pad', r: 2.8 }, { on: -0.4, x: 9, y: -37, k: 'pad', r: 2.8 },
      { on: Math.PI - 0.15, x: -8.8, y: 9, k: 'pad', r: 3 }, { on: Math.PI - 0.55, x: 8.8, y: 9, k: 'pad', r: 3 }
    ],
    /* the bear's walk (walkLeg: gait * 0.8, diagonal pairs): broad prints
       where each paw comes down at the front of its stride */
    bear: [
      { on: 0, mul: 0.8, x: -12.5, y: -32, k: 'pad', r: 4.2 }, { on: Math.PI, mul: 0.8, x: 12.5, y: -32, k: 'pad', r: 4.2 },
      { on: Math.PI, mul: 0.8, x: -12, y: 20, k: 'pad', r: 4.4 }, { on: 0, mul: 0.8, x: 12, y: 20, k: 'pad', r: 4.4 }
    ],
    wolverine: [
      { on: 0, x: -11, y: -28, k: 'pad', r: 3 }, { on: -0.3, x: 11, y: -28, k: 'pad', r: 3 },
      { on: Math.PI - 0.1, x: -10.5, y: 11, k: 'pad', r: 3.2 }, { on: Math.PI - 0.45, x: 10.5, y: 11, k: 'pad', r: 3.2 }
    ],
    /* (the snow monkey slides on her back: she cuts the groove, with her
       hands' marks in it, MONKEY_MARKS) */
    /* the mammoth's walk (the bear's clock): big round prints */
    mammoth: [
      { on: 0, mul: 0.8, x: -13.2, y: -28, k: 'round', r: 5.2 }, { on: Math.PI, mul: 0.8, x: 13.2, y: -28, k: 'round', r: 5.2 },
      { on: Math.PI, mul: 0.8, x: -12.4, y: 36, k: 'round', r: 5.4 }, { on: 0, mul: 0.8, x: 12.4, y: 36, k: 'round', r: 5.4 }
    ]
  };
  /* bodyPenguin's kick (sin(gait), the left foot half a turn behind) and
     row (sin(gait * 0.55), both together) */
  /* the snow monkey's hands, at each end of her snow angel's sweep
     (monkeySweep: gait * 0.55, arms down at 0, up at MONKEY_UP of the turn) */
  var MONKEY_MARKS = [
    { on: 0, mul: 0.55, x: 17, y: 5, k: 'stroke', r: 2.2 }, { on: 0, mul: 0.55, x: -17, y: 5, k: 'stroke', r: 2.2 },
    { on: 6.2832 * 0.7, mul: 0.55, x: 19.2, y: -23.5, k: 'stroke', r: 2.2 }, { on: 6.2832 * 0.7, mul: 0.55, x: -19.2, y: -23.5, k: 'stroke', r: 2.2 }
  ];
  var PENG_MARKS = [
    { on: Math.PI / 2, x: 9, y: 31, k: 'scuff', r: 2 }, { on: Math.PI * 1.5, x: -9, y: 31, k: 'scuff', r: 2 },
    { on: Math.PI / 2, mul: 0.55, x: 23, y: 8, k: 'stroke', r: 2.4 }, { on: Math.PI / 2, mul: 0.55, x: -23, y: 8, k: 'stroke', r: 2.4 }
  ];
  function drawPrints(tr, feet) {
    var TAU = 6.2832, K = 1.45;                      // the body painter's scale on the hill
    ctx.save();
    for (var i = 1; i < tr.length; i++) {
      var p0 = tr[i - 1], p1 = tr[i];
      if (p0.x === null || p1.x === null || p1.g === undefined || p0.g === undefined || p1.g <= p0.g) continue;
      for (var f = 0; f < feet.length; f++) {
        var F = feet[f];
        /* the gait's clock passes this foot's landing between the two points */
        var m = F.mul || 1, g0 = p0.g * m, g1 = p1.g * m;
        var n0 = Math.floor((g0 - F.on) / TAU), n1 = Math.floor((g1 - F.on) / TAU);
        if (n1 === n0) continue;
        var t = ((n1 * TAU + F.on) - g0) / (g1 - g0);
        var x = p0.x + (p1.x - p0.x) * t, d = p0.d + (p1.d - p0.d) * t, a = p0.a + (p1.a - p0.a) * t;
        var px = x + (F.x * Math.cos(a) - F.y * Math.sin(a)) * K;
        var pd = d - (F.x * Math.sin(a) + F.y * Math.cos(a)) * K;
        var fade = 1 - clamp((W.dist - pd) / (BEHIND + 40), 0, 1);
        if (fade <= 0) continue;
        stampPrint(scrX(px), scrY(pd), a, F, fade * K, p1.rush);
      }
    }
    ctx.restore();
  }
  /* One print, pressed into the ice: the hollow in the shade the groove
     has, and the snow it pushed up catching the light on the far side. */
  function stampPrint(x, y, a, F, k, gold) {
    /* larger than life: a hoof print to scale is a few pixels across on a
       phone, and the eye reads them as specks, not as tracks */
    var r = F.r * k * 1.9, al = clamp(k / 1.45, 0, 1);
    var dark = gold ? 'rgba(150,110,40,' : 'rgba(40,96,140,';
    ctx.save();
    ctx.translate(x, y); ctx.rotate(a);
    if (F.k === 'hoof') {
      /* cloven: two toes, a gap between them, pointing ahead */
      [-1, 1].forEach(function (s2) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.55 * al).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(s2 * r * 0.5 + 1, 1, r * 0.46, r * 0.86, s2 * 0.12, 0, 6.2832); ctx.fill();
        ctx.fillStyle = dark + (0.5 * al).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(s2 * r * 0.5, 0, r * 0.42, r * 0.8, s2 * 0.12, 0, 6.2832); ctx.fill();
      });
    } else if (F.k === 'pad') {
      /* a paw: the heel pad and four toes ahead of it (a cat's, a lemming's) */
      ctx.fillStyle = dark + (0.34 * al).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(0, r * 0.25, r * 0.62, r * 0.5, 0, 0, 6.2832); ctx.fill();
      for (var tq = 0; tq < 4; tq++) {
        var ta = -0.75 + tq * 0.5;
        ctx.beginPath(); ctx.ellipse(Math.sin(ta) * r * 0.85, -r * 0.55 - Math.cos(ta) * r * 0.25, r * 0.24, r * 0.3, ta * 0.5, 0, 6.2832); ctx.fill();
      }
    } else if (F.k === 'scuff' || F.k === 'stroke') {
      /* a penguin's: a foot's short scuff, a flipper's long brush swept
         out to its side */
      var st = F.k === 'stroke', sd2 = F.x < 0 ? -1 : 1;
      ctx.rotate(sd2 * (st ? 0.35 : 0.15));
      ctx.fillStyle = 'rgba(255,255,255,' + (0.5 * al).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(0.7, 0.5, r * (st ? 0.42 : 0.55), r * (st ? 3.2 : 1.4), 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = dark + ((st ? 0.36 : 0.45) * al).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(0, 0, r * (st ? 0.38 : 0.5), r * (st ? 3 : 1.3), 0, 0, 6.2832); ctx.fill();
    } else {
      /* a long foot (a hare's hind foot) or a small round one */
      var long = F.k === 'long';
      ctx.fillStyle = 'rgba(255,255,255,' + (0.4 * al).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(0.6, 0.6, r * (long ? 0.55 : 0.6), r * (long ? 1.5 : 0.7), 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = dark + (0.34 * al).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(0, 0, r * (long ? 0.5 : 0.55), r * (long ? 1.4 : 0.65), 0, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
  }

  /* The avalanche: a churning wall of snow coming up from the bottom of
     the screen, its top edge where the snow has got to. Out of sight, a
     cold haze along the bottom edge says it is there and how near. */
  /* In Freeride the avalanche is never seen, only felt: once the hill is
     fast, a cold haze along the bottom edge, thicker the faster he goes,
     and a far-off rumble now and then. It cannot catch anyone here. */
  function freerideSnow() {
    return (W && W.mode === 'free' && !W.course && W.state === 'run')
         ? clamp((pace() - 0.55) / 0.45, 0, 1) : 0;
  }
  function snowHaze(near) {
    var hz = VIEW_H * (0.10 + 0.16 * near);
    var g = ctx.createLinearGradient(0, VIEW_H - hz, 0, VIEW_H);
    g.addColorStop(0, 'rgba(236,246,255,0)');
    g.addColorStop(1, 'rgba(236,246,255,' + (0.35 + 0.45 * near).toFixed(3) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, VIEW_H - hz, VIEW_W, hz);
  }
  function drawAvalanche() {
    if (!W) return;
    if (W.mode !== 'avalanche') {
      var fs = freerideSnow();
      if (fs > 0) snowHaze(fs * 0.6);
      return;
    }
    /* the haze tells how near it really is; the snow is drawn where avSeen
       says (avalancheStep), sliding rather than jumping */
    var near = clamp(1 - (PLAYER_Y + W.avGap - VIEW_H) / 420, 0, 1);
    if (near > 0) snowHaze(near);
    var top = PLAYER_Y + (W.avSeen != null ? W.avSeen : W.avGap), t = W.t;
    if (top - 70 > VIEW_H) return;                  // nothing of it reaches the screen yet
    drawAvalancheMass(top, t);
  }

  /* One mass of snow, not a heap of balls, drawn the way the rest of the
     hill is drawn (the owner, 15 Dec 2026, in turn: "zapada arata ca
     cercuri rotunde ... adauga texturi si umbre", then "oricum e ca niste
     cercuri, fa sa arate ca un tot intreg", then, of a soft cloud of
     churning light and shade, "acuma arata prea realist, pastreaza
     structura asta doar ca fa-o mai animata putin in stilul jocului").
     ONE shape, its front the outline of billows (the upper envelope of
     round humps, the whole front heaving and the humps rolling along),
     with a clean outline like the rocks'. Shaded in two flat tones like
     everything else here: each hump's crest white, bulging down under
     its top and leaning to the left as the sun is upper left, the snow
     under it a cool blue, bluer deep down. Alive with what a cartoon
     avalanche does: curls of snow turning inside it, clods tossed up off
     the front and tumbling back, and little puffs of powder popping off
     the edge. Only for looks beyond the mass itself: no curls, clods or
     puffs at low effects. */
  var AV_STEP = 8, avEdge = [], avHump = [];
  function avFront(top, t, n, out, hump) {
    var sp = 80, drift = -t * 0.3;
    for (var i = 0; i < n; i++) {
      var x = -40 + i * AV_STEP, best = 0;
      var j0 = Math.floor((x - drift) / sp) - 2;
      for (var j = j0; j <= j0 + 4; j++) {
        var cx = j * sp + drift + (hh(j, 1) - 0.5) * sp * 0.6;
        var w = sp * (0.6 + hh(j, 7) * 0.55);
        var h = 30 + hh(j, 13) * 34 + Math.sin(t * 0.06 + j * 1.9) * 7;
        var u = (x - cx) / w;
        if (u > -1 && u < 1) { var v = h * Math.sqrt(1 - u * u); if (v > best) best = v; }
      }
      hump[i] = best;
      /* the whole front heaves too, higher here and lower there */
      out[i] = top + Math.sin(x * 0.0061 + t * 0.011) * 22 + Math.sin(x * 0.0137 - t * 0.017 + 2.1) * 11 - best;
    }
  }
  /* Clods of snow, tumbling: each one an oval turned by its angle, with a
     shadow below and a shaded side. Gathered (avClodAt) and then drawn as
     one path a tone (avClods), not three fills and a stroke each. */
  var avClodQ = [];
  function avClodAt(x, y, r, a) { avClodQ.push(x, y, r, a); }
  function avOval(cx, cy, rx, ry, rot) {
    ctx.moveTo(cx + rx * Math.cos(rot), cy + rx * Math.sin(rot));
    ctx.ellipse(cx, cy, rx, ry, rot, 0, 6.2832);
  }
  function avClods() {
    var q = avClodQ, i, x, y, r, a, c, sn;
    if (!q.length) return;
    ctx.fillStyle = '#9fbad3';
    ctx.beginPath();
    for (i = 0; i < q.length; i += 4) {
      x = q[i]; y = q[i + 1]; r = q[i + 2]; a = q[i + 3]; c = Math.cos(a); sn = Math.sin(a);
      avOval(x + (c * 0.22 - sn * 0.3) * r, y + (sn * 0.22 + c * 0.3) * r, r * 1.05, r * 0.82, a);
    }
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (i = 0; i < q.length; i += 4) avOval(q[i], q[i + 1], q[i + 2], q[i + 2] * 0.78, q[i + 3]);
    ctx.fill();
    ctx.strokeStyle = '#8eaecd'; ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#dbe8f4';
    ctx.beginPath();
    for (i = 0; i < q.length; i += 4) {
      x = q[i]; y = q[i + 1]; r = q[i + 2]; a = q[i + 3]; c = Math.cos(a); sn = Math.sin(a);
      avOval(x + (c * 0.3 - sn * 0.28) * r, y + (sn * 0.3 + c * 0.28) * r, r * 0.52, r * 0.34, a + 0.3);
    }
    ctx.fill();
    q.length = 0;
  }
  /* A puff of powder: three rounds in one path, so it is one little cloud.
     Puffs fading together are gathered into four steps of fading (avPuffAt,
     by how far gone they are) and each step drawn as one path, its shadow
     and then its white (avPuffs): eight fills, not two for every puff. */
  var avPuffQ = [[], [], [], []];
  function avPuffAt(x, y, s, fade) {
    avPuffQ[Math.max(0, Math.min(3, Math.floor(fade * 4)))].push(x, y, s);
  }
  function avPuffPath(x, y, s) {
    ctx.moveTo(x + s, y); ctx.arc(x, y, s, 0, 6.2832);
    ctx.moveTo(x - s * 0.15, y + s * 0.25); ctx.arc(x - s * 0.9, y + s * 0.25, s * 0.75, 0, 6.2832);
    ctx.moveTo(x + s * 1.55, y + s * 0.3); ctx.arc(x + s * 0.85, y + s * 0.3, s * 0.7, 0, 6.2832);
  }
  function avPuffs(alphaAt, dx, dy) {
    for (var b = 0; b < 4; b++) {
      var q = avPuffQ[b], i;
      if (!q.length) continue;
      ctx.globalAlpha = alphaAt((b + 0.5) / 4);
      ctx.fillStyle = '#c3d6e8';
      ctx.beginPath();
      for (i = 0; i < q.length; i += 3) avPuffPath(q[i] + dx, q[i + 1] + dy, q[i + 2]);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (i = 0; i < q.length; i += 3) avPuffPath(q[i], q[i + 1], q[i + 2]);
      ctx.fill();
      q.length = 0;
    }
    ctx.globalAlpha = 1;
  }
  function drawAvalancheMass(top, t) {
    var n = Math.ceil((VIEW_W + 80) / AV_STEP) + 1, i, k, x0 = -40, xn = -40 + (n - 1) * AV_STEP;
    var bottom = VIEW_H + 20, E = avEdge, V = avHump;
    E.length = n; V.length = n;
    avFront(top, t, n, E, V);
    /* the mass in its cool blue, deeper down bluer */
    var gr = ctx.createLinearGradient(0, top, 0, Math.max(top + 220, bottom));
    gr.addColorStop(0, '#d7e7f5');
    gr.addColorStop(1, '#a9c3dc');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(x0, bottom);
    for (i = 0; i < n; i++) ctx.lineTo(x0 + i * AV_STEP, E[i]);
    ctx.lineTo(xn, bottom);
    ctx.closePath();
    ctx.fill();
    /* each hump's crest, white, as deep as the hump is high, leaning left */
    var lit = ctx.createLinearGradient(0, top - 60, 0, top + 40);
    lit.addColorStop(0, '#ffffff');
    lit.addColorStop(1, '#f1f7fc');
    ctx.fillStyle = lit;
    ctx.beginPath();
    for (i = 0; i < n; i++) ctx[i ? 'lineTo' : 'moveTo'](x0 + i * AV_STEP, E[i]);
    for (i = n - 1; i >= 0; i--) {
      var vh = V[Math.min(n - 1, i + 1)];
      ctx.lineTo(x0 + i * AV_STEP, E[i] + 9 + vh * 0.72);
    }
    ctx.closePath();
    ctx.fill();
    /* its outline, soft blue, like the rocks' */
    ctx.strokeStyle = '#8eaecd';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (i = 0; i < n; i++) ctx[i ? 'lineTo' : 'moveTo'](x0 + i * AV_STEP, E[i]);
    ctx.stroke();
    if (SPARE) return;
    /* curls of snow turning over inside it */
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2.6;
    var nc = Math.ceil((VIEW_W + 100) / 140);
    ctx.beginPath();
    for (k = 0; k < nc; k++) {
      var dir = k % 2 ? 1 : -1;
      var cx = ((k * 140 + (k * 37 % 41) + t * 0.5 * dir) % (VIEW_W + 100) + VIEW_W + 100) % (VIEW_W + 100) - 50;
      var cy = top + 24 + (k % 3) * 26 + Math.sin(t * 0.05 + k) * 5, cr = 10 + (k % 3) * 4;
      if (cy - cr > VIEW_H) continue;
      var a0 = t * 0.09 * dir + k * 1.3;
      for (var m = 0; m <= 14; m++) {
        var an = a0 + m * 0.32 * dir, rr = cr * (1 - m / 19);
        ctx[m ? 'lineTo' : 'moveTo'](cx + Math.cos(an) * rr, cy + Math.sin(an) * rr);
      }
    }
    ctx.stroke();
    /* clods tossed up off the front, tumbling back into it */
    var nk = Math.ceil((VIEW_W + 80) / 110);
    for (k = 0; k < nk; k++) {
      var ph = ((t * (0.011 + (k % 3) * 0.003) + k * 0.37) % 1);
      var kx = ((k * 110 + (k * 53 % 47) + t * (k % 2 ? 0.6 : -0.45)) % (VIEW_W + 80) + VIEW_W + 80) % (VIEW_W + 80) - 40;
      var ki = Math.max(0, Math.min(n - 1, Math.round((kx - x0) / AV_STEP)));
      avClodAt(kx, E[ki] + 6 - Math.sin(ph * Math.PI) * (30 + (k % 3) * 14), 7 + (k % 3) * 2.5, t * 0.12 * (k % 2 ? 1 : -1) + k);
    }
    avClods();
    /* puffs of powder popping off the edge, rising, growing and fading */
    var np = Math.ceil((VIEW_W + 80) / 70);
    for (k = 0; k < np; k++) {
      var pp = ((t * 0.018 + k * 0.29) % 1);
      var px = ((k * 70 + (k * 31 % 29) + t * (k % 2 ? 0.4 : -0.35)) % (VIEW_W + 80) + VIEW_W + 80) % (VIEW_W + 80) - 40;
      var pi = Math.max(0, Math.min(n - 1, Math.round((px - x0) / AV_STEP)));
      avPuffAt(px, E[pi] - 4 - pp * 34, 7 + pp * 13 + (k % 2) * 3, pp);
    }
    avPuffs(avEdgeFade, 2, 3);
  }
  function avEdgeFade(pp) { return Math.max(0, 1 - pp) * 0.95; }

  /* The powder cloud the avalanche throws up ahead of it: little clouds
     drawn like the puffs on its edge, rising, growing and thinning. Drawn
     under him (render, before the penguin), so near the snow he is never
     covered by it. It is the first of the avalanche to come up the bottom
     of the screen, faint and thickening, and the last to leave. Only for
     looks. */
  function drawAvalancheDust() {
    if (!W || W.mode !== 'avalanche' || SPARE) return;
    var top = PLAYER_Y + (W.avSeen != null ? W.avSeen : W.avGap), t = W.t, reach = 230;
    if (top - reach > VIEW_H) return;
    var show = clamp(1 - (top - VIEW_H) / reach, 0, 1), i, x, L, ph;
    avDustShow = show;
    var np = Math.ceil((VIEW_W + 220) / 120);
    for (i = 0; i < np; i++) {
      L = 150 + (i % 3) * 40;
      ph = ((t * (0.55 + (i % 4) * 0.12) + i * 61) % L) / L;
      x = ((i * 120 + (i * 41 % 37) + t * (i % 2 ? 0.35 : -0.3)) % (VIEW_W + 220) + VIEW_W + 220) % (VIEW_W + 220) - 110;
      /* rising, it thickens and then thins: by its fade, 0 at its
         thickest, going to 1 at both ends */
      avPuffAt(x, top - 40 - ph * (90 + (i % 3) * 26), 14 + ph * 18 + (i % 3) * 4, 1 - Math.min(1, Math.sin(ph * Math.PI) * 1.2));
    }
    avPuffs(avDustFade, 3, 4);
  }
  var avDustShow = 1;
  function avDustFade(f) { return (1 - f) * 0.55 * avDustShow; }

  /* The light over the whole picture, the way a camera sees it: the sun's
     warmth spilling in from the upper left, the corners falling off a
     little, and on a crash a flash of white and a ring of snow thrown out
     from where he hit. Cached: the gradients only change with the screen
     size, and two full-screen gradients built every frame are not free. */
  var lightMoon = null;
  function drawLight() {
    var B = pal(), ib = String(B.iceBot || '#8ccbec');
    /* the light itself is a layer over the canvas (index.html #light);
       on a dark stretch it turns to moonlight, cool and fainter */
    var dark = ib.charCodeAt(0) === 35 && ib.length >= 7 &&
      (parseInt(ib.substr(1, 2), 16) * 0.3 + parseInt(ib.substr(3, 2), 16) * 0.59 + parseInt(ib.substr(5, 2), 16) * 0.11) < 120;
    if (dark !== lightMoon && typeof document !== 'undefined') {
      var el = document.getElementById('light');
      if (el && el.classList) el.classList.toggle('moon', dark);
      lightMoon = dark;
    }
    if (W.impact > 0) {
      var im = W.impact;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.5 * im * im).toFixed(3) + ')';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      var cx = scrX(W.px), cy = PLAYER_Y, rad = 30 + (1 - im) * 140;
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 * im).toFixed(3) + ')';
      ctx.lineWidth = 3 + 9 * im;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, 6.2832); ctx.stroke();
    }
  }

  function drawPaceVignette() {
    var sp = pace();
    if (sp < 0.12 || SPARE) return;
    var k = clamp((sp - 0.12) / 0.6, 0, 1);
    var w = VIEW_W * (0.34 - 0.10 * k);
    var a = 'rgba(22,52,82,' + (0.26 * k).toFixed(3) + ')', clear = 'rgba(22,52,82,0)';
    /* two strips, one down each side: the middle of a gradient across the
       whole screen was clear, and filling it was a pass over every pixel
       for nothing */
    var gl = ctx.createLinearGradient(0, 0, w, 0);
    gl.addColorStop(0, a); gl.addColorStop(1, clear);
    ctx.fillStyle = gl; ctx.fillRect(0, 0, w, VIEW_H);
    var gr = ctx.createLinearGradient(VIEW_W - w, 0, VIEW_W, 0);
    gr.addColorStop(0, clear); gr.addColorStop(1, a);
    ctx.fillStyle = gr; ctx.fillRect(VIEW_W - w, 0, w, VIEW_H);
  }

  /* Where the next few openings are, drawn on the ice. The one find that
     gives you information rather than protection — and the owl carries a
     faint version of it permanently. */
  function drawSightLine() {
    if (!seeing()) return;
    var full = W.sightT > 0;                          // (the lens is gone from the hill: only the owl's line, faint)
    var fade = full ? Math.min(1, W.sightT / 45) : (perk().sightAlpha || 0.42);
    var rows = [], i, far = full ? 3 : (perk().sightRows || 3);
    for (i = 0; i < W.rows.length && rows.length < far; i++)
      if (W.rows[i].d > W.dist + 20) rows.push(W.rows[i]);
    if (!rows.length) return;

    /* A path of light, the way the lens shows it: a smooth curve from him
       through the next openings, gold lights flowing along it towards
       them, smaller and fainter as they go, and a pool of light on the ice
       in each opening. It was a straight green ribbon broken at every
       opening, with a ring drawn round each — a diagram, not a light. */
    var pts = [[scrX(W.px), PLAYER_Y - 18]];
    /* round a fork's spine of rock by the side he is on, not through it */
    var lastD = W.dist;
    for (i = 0; i < rows.length; i++) {
      for (var oi = 0; oi < W.objects.length; oi++) {
        var nu = W.objects[oi];
        if (nu.t !== 'nunatak' || nu.d + nu.span < W.dist || nu.d > rows[i].d) continue;
        var side = W.px < chuteAt(Math.max(nu.d, W.dist)) + nu.rel ? -1 : 1;
        [0.4, 0.82].forEach(function (fr) {          // along its flank, and by its far tip
          var nd = Math.max(nu.d + nu.span * fr, W.dist + 30);
          if (nd <= lastD || nd >= rows[i].d) return;  // once, between the two points it lies between
          pts.push([scrX(chuteAt(nd) + nu.rel + side * (nunHalf(nu, nd) + 30)), scrY(nd)]);
          lastD = nd;
        });
      }
      pts.push([scrX(chuteAt(rows[i].d) + rows[i].gap), scrY(rows[i].d)]);
      lastD = rows[i].d;
    }
    /* sample a Catmull-Rom curve through them */
    var path = [];
    for (i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (var tt = 0; tt < 1; tt += 0.05) {
        var t2 = tt * tt, t3 = t2 * tt;
        path.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * tt + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
                   0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * tt + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
      }
    }
    path.push(pts[pts.length - 1]);
    ctx.save();
    /* the owl, from level 5 (1.3.16): the fish on the way, each in a soft
       ring of the same light, as far as the line reaches */
    if (!full && perk().sightFish) {
      var toD = rows[rows.length - 1].d + 40;
      /* outside the fish's own blue glow, and bright enough to be read
         at a glance (15 inside it was lost, 15 Dec 2026) */
      ctx.strokeStyle = 'rgba(255,190,60,' + Math.min(1, 0.55 + 0.4 * fade).toFixed(3) + ')';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (i = 0; i < W.objects.length; i++) {
        var fo = W.objects[i];
        if ((fo.t !== 'fish' && fo.t !== 'gold') || fo.got || fo.d < W.dist + 20 || fo.d > toD) continue;
        var fx0 = scrX(fo.x), fy0 = scrY(fo.d);
        ctx.moveTo(fx0 + 25, fy0); ctx.arc(fx0, fy0, 25, 0, 6.2832);
      }
      ctx.stroke();
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    /* a faint glow under the whole path, so it reads as one line */
    ctx.beginPath();
    path.forEach(function (q, n) { n ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
    ctx.strokeStyle = 'rgba(255,200,90,' + (0.2 * fade).toFixed(3) + ')';
    ctx.lineWidth = 12; ctx.stroke();
    /* lights every 16px along it, flowing forward */
    var total = 0, seg = [];
    for (i = 1; i < path.length; i++) {
      var dl = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      seg.push(dl); total += dl;
    }
    var gapPx = 16, off = (W.t * 0.9) % gapPx, at = off, si = 0, acc = 0;
    while (at < total && si < seg.length) {
      while (si < seg.length && acc + seg[si] < at) { acc += seg[si]; si++; }
      if (si >= seg.length) break;
      var f = (at - acc) / seg[si];
      var lx = path[si][0] + (path[si + 1][0] - path[si][0]) * f;
      var ly = path[si][1] + (path[si + 1][1] - path[si][1]) * f;
      var u = at / total, a = fade * (1 - u * 0.65), r = 4.2 - u * 2;
      ctx.fillStyle = 'rgba(255,196,60,' + (0.4 * a).toFixed(3) + ')';            // warm halo
      ctx.beginPath(); ctx.arc(lx, ly, r * 2.1, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(255,186,40,' + (0.95 * a).toFixed(3) + ')';           // the light
      ctx.beginPath(); ctx.arc(lx, ly, r, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(255,252,230,' + (0.9 * a).toFixed(3) + ')';           // its bright heart
      ctx.beginPath(); ctx.arc(lx - r * 0.25, ly - r * 0.25, r * 0.45, 0, 6.2832); ctx.fill();
      at += gapPx;
    }
    /* a pool of light on the ice in each opening, the nearest strongest */
    for (i = 0; i < rows.length; i++) {
      var rx = pts[i + 1][0], ry = pts[i + 1][1], k = 1 - i * 0.28;
      var pool = ctx.createRadialGradient(rx, ry, 1, rx, ry, 34 * k);
      pool.addColorStop(0, 'rgba(255,206,90,' + (0.6 * fade * k).toFixed(3) + ')');
      pool.addColorStop(1, 'rgba(255,206,90,0)');
      ctx.fillStyle = pool;
      ctx.beginPath(); ctx.ellipse(rx, ry, 34 * k, 15 * k, 0, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
  }

  /* An aurora seen from above is not a curtain in the sky — it is the light
     it lays on the snow. Three slow bands, each on its own drift, so the
     pattern never repeats within a run. */
  function drawAurora() {
    var B = pal(), amt = B.aurora ? (B.auroraA === undefined ? 1 : B.auroraA) : 0;
    if (amt <= 0.01 || SPARE) return;
    ctx.save();
    /* Rotating the whole band is the simple way to lean it. Skewing it with
       a transform put two of the three off the side of the screen. */
    ctx.translate(VIEW_W / 2, VIEW_H / 2);
    var reach = Math.max(VIEW_W, VIEW_H) * 1.6;
    for (var b = 0; b < 3; b++) {
      var ph = W.t * (0.0014 + b * 0.0008) + b * 2.1;
      var cx = VIEW_W * 0.46 * Math.sin(ph);
      var w = VIEW_W * (0.26 + 0.11 * Math.sin(ph * 1.7 + b));
      var tint = b === 1 ? '118,164,240' : B.aurora;   // one band runs colder
      var g = ctx.createLinearGradient(cx - w, 0, cx + w, 0);
      g.addColorStop(0, 'rgba(' + tint + ',0)');
      g.addColorStop(0.42, 'rgba(' + tint + ',' + (0.30 * amt).toFixed(3) + ')');
      g.addColorStop(0.60, 'rgba(' + tint + ',' + (0.42 * amt).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + tint + ',0)');
      ctx.save();
      ctx.rotate(0.26 * Math.sin(ph * 0.6 + b * 1.3));
      ctx.fillStyle = g;
      ctx.fillRect(cx - w, -reach / 2, w * 2, reach);
      ctx.restore();
    }
    ctx.restore();
  }

  /* The lava field lights the run from the edges inward, the way ground
     heat actually shows from above: brightest against the banks. */
  function drawEmberGlow() {
    var B = pal(), amt = B.ember || 0;
    if (amt <= 0.01 || SPARE) return;  // the lava itself (drawGround) stays
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var puls = 0.78 + 0.22 * Math.sin(W.t * 0.021) + 0.08 * Math.sin(W.t * 0.071);
    var g = ctx.createLinearGradient(0, 0, VIEW_W, 0);
    var mid = 'rgba(255,92,24,0)';
    g.addColorStop(0, 'rgba(255,104,28,' + (0.34 * amt * puls).toFixed(3) + ')');
    g.addColorStop(0.18, mid);
    g.addColorStop(0.82, mid);
    g.addColorStop(1, 'rgba(255,104,28,' + (0.34 * amt * puls).toFixed(3) + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    /* What is under the ice, showing through it. The vents are pinned to
       world distance, so they slide past with the hill instead of sitting
       on the screen, and each breathes on its own clock. */
    var v = B.vents || 0;
    if (v > 0.01) {
      var base = Math.floor(W.dist / 260) * 260;
      for (var i = -1; i < 6; i++) {
        var vd = base + i * 260;
        var vy = scrY(vd);
        if (vy < -180 || vy > VIEW_H + 180) continue;
        var j = Math.abs(Math.sin(vd * 0.0137));
        var vx = scrX(Math.sin(vd * 0.0041) * CHUTE * 0.72);
        var rad = 70 + j * 110;
        var br = (0.30 + 0.22 * Math.sin(W.t * 0.017 + j * 9)) * v;
        var rg = ctx.createRadialGradient(vx, vy, 0, vx, vy, rad);
        rg.addColorStop(0, 'rgba(255,152,52,' + br.toFixed(3) + ')');
        rg.addColorStop(0.45, 'rgba(226,74,22,' + (br * 0.40).toFixed(3) + ')');
        rg.addColorStop(1, 'rgba(180,40,12,0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(vx, vy, rad, 0, 6.2832); ctx.fill();
      }
    }
    ctx.restore();
  }


  /* The readouts, laid out in CSS pixels so they are the same physical size
     on every device. Everything below is measured off `u`, which is tied to
     the shorter edge of the screen — that keeps them chunky on a phone and
     stops them swelling to billboards on a desktop. */
  /* ---- the HUD's words and numbers, from pictures (14 Dec 2026) ----
     The iPhone stopped for 0.2-0.7 s about every 150 s of a run (SYSTEMS
     207), the time outside the game's script. stall.html on the owner's
     iPhone, six minutes each: a blank page, and the hill behind the menu
     drawn or not (it draws no HUD), never stopped; a real run with
     nothing drawn but the HUD stopped at 2:48 and 5:22; the same run with
     the HUD left out too, never. The HUD wrote its numbers as text every
     frame, and the score is a new number nearly every frame: Safari keeps
     something for each new string it lays out and, every couple of
     minutes, clears the lot in one go. Now each digit, and each word
     between digits, is laid out once per size and colour into a small
     picture, and the HUD only places pictures: after the first seconds
     of a run it draws no text at all. Until the game's font is in, the
     words are written as before (a picture then would keep the stand-in
     font for good). */
  var HUDPIC = {}, hudPicN = 0, HUDST = {}, hudFontOk = false;
  var HUD_FONT = 'px "Baloo 2", "Comic Sans MS", system-ui, sans-serif';
  function hudStyle(fill, stroke, ow, drop) {
    var k = fill + '|' + (stroke || '') + '|' + (ow ? Math.round(ow * 100) / 100 : 0) + '|' + (drop || '');
    return HUDST[k] || (HUDST[k] = { k: k, fill: fill, stroke: stroke, ow: ow || 0, drop: drop || null });
  }
  /* the outlined words: a drop under them, the deep blue edge, the fill */
  function hudOut(fill, ow) { return hudStyle(fill, '#062a78', ow, 'rgba(2,18,52,.35)'); }
  function hudPic(tok, px, st) {
    var key = tok + '|' + px + '|' + st.k + '|' + hudK, p = HUDPIC[key];
    if (p) return p;
    if (hudPicN > 600) { for (var k in HUDPIC) { if (HUDPIC[k].under) HUDPIC[k].under.width = 0; HUDPIC[k].fill.width = 0; } HUDPIC = {}; hudPicN = 0; }
    var font = '800 ' + px + HUD_FONT;
    ctx.save(); ctx.font = font; var w = ctx.measureText(tok).width; ctx.restore();
    /* room for a capital's accent above (Ă, Ü) and a ș or a g below */
    var pad = Math.ceil(st.ow / 2 + px * 0.12 + 2), base = Math.ceil(px * 1.2) + pad;
    var cw = Math.max(1, Math.ceil((Math.ceil(w) + pad * 2) * hudK)), ch = Math.max(1, Math.ceil((base + Math.ceil(px * 0.45) + pad) * hudK));
    function layer(paint) {
      var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      var c = cv.getContext('2d');
      c.setTransform(hudK, 0, 0, hudK, 0, 0);
      c.font = font; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.miterLimit = 2;
      paint(c); return cv;
    }
    p = { w: w, pad: pad, base: base, W: cw / hudK, H: ch / hudK, under: null, fill: null };
    if (st.ow) p.under = layer(function (c) {
      c.lineWidth = st.ow;
      if (st.drop) { c.strokeStyle = st.drop; c.strokeText(tok, pad, base + px * 0.07); }
      c.strokeStyle = st.stroke; c.strokeText(tok, pad, base);
    });
    p.fill = layer(function (c) { c.fillStyle = st.fill; c.fillText(tok, pad, base); });
    HUDPIC[key] = p; hudPicN++;
    return p;
  }
  var HUD_TOK = /[0-9]|[^0-9]+/g, hudPics = [];
  /* one line of the HUD at (x, y), its baseline; align 'left' or 'center' */
  function hudText(txt, x, y, px, st, align) {
    txt = String(txt);
    if (!txt) return;
    if (!hudFontOk) hudFontOk = !document.fonts || !document.fonts.check || document.fonts.check('800 ' + px + 'px "Baloo 2"');
    if (!hudFontOk || !ctx.drawImage) {             // as it was: written, not placed
      ctx.save();
      ctx.font = '800 ' + px + HUD_FONT; ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
      ctx.lineJoin = 'round'; ctx.miterLimit = 2;
      if (st.ow) {
        ctx.lineWidth = st.ow;
        if (st.drop) { ctx.strokeStyle = st.drop; ctx.strokeText(txt, x, y + px * 0.07); }
        ctx.strokeStyle = st.stroke; ctx.strokeText(txt, x, y);
      }
      ctx.fillStyle = st.fill; ctx.fillText(txt, x, y);
      ctx.restore();
      return;
    }
    HUD_TOK.lastIndex = 0;
    var m, n = 0, tw = 0, i, q, xx;
    while ((m = HUD_TOK.exec(txt))) { q = hudPic(m[0], px, st); hudPics[n++] = q; tw += q.w; }
    var x0 = align === 'center' ? x - tw / 2 : x;
    /* every edge first, then every fill, as one string was drawn: the
       next digit's edge must not lie over this one's face */
    if (st.ow) for (i = 0, xx = x0; i < n; i++) {
      q = hudPics[i];
      ctx.drawImage(q.under, Math.round((xx - q.pad) * hudK) / hudK, Math.round((y - q.base) * hudK) / hudK, q.W, q.H);
      xx += q.w;
    }
    for (i = 0, xx = x0; i < n; i++) {
      q = hudPics[i];
      ctx.drawImage(q.fill, Math.round((xx - q.pad) * hudK) / hudK, Math.round((y - q.base) * hudK) / hudK, q.W, q.H);
      xx += q.w;
    }
    hudPics.length = 0;
  }

  function drawHud() {
    if (W.demo) return;
    ctx.save();
    ctx.setTransform(hudK, 0, 0, hudK, 0, 0);

    var u = Math.max(13, Math.min(22, Math.min(CSS_W, CSS_H) / 26));
    var padL = 12 + INSET_L, padT = 12 + INSET_T;
    var FONT = 'px "Baloo 2", "Comic Sans MS", system-ui, sans-serif';

    /* ---- everything you are reading, in one place ----
       Score, metres, the catch, spare lives and the best used to be three
       separate things: a dark score card, a BEST pill of another style
       that collided with it on a phone, and the lives on a chip of their
       own. They are one slab of the same ice as the menus now, sized to
       what it holds, so nothing can run into anything else. */
    /* ---- what you are reading, as a game shows it ----
       It was one white slab of menu ice in the corner — tidy, and exactly
       what a form looks like. Now the score stands on the hill by itself,
       big, white, outlined in the deep blue of the buttons and lifted by
       a shadow, readable over snow and over a night run alike; and the
       metres, the catch and the spare lives each sit in a small dark pill
       with its own picture, the way a game's counters do. */
    var gap = u * 0.45;
    var fS = Math.round(u * 1.95), fM = Math.round(u * 0.98), fB = Math.round(u * 0.74), fL = Math.round(u * 0.6);
    /* Time Rush reads the clock where the score would be: it is the thing
       you are racing, and the score there is the distance underneath. */
    var timed = W.mode === 'rush';
    /* Avalanche reads the lead on the snow there instead, in metres. */
    var aval = W.mode === 'avalanche', lead = Math.floor(W.avGap / 8);
    var score = timed ? (W.timeT / 60).toFixed(1)
              : aval ? lead + ' ' + tr('hud.m', 'M') : String(Math.floor(W.score));
    var scoreLab = timed ? tr('hud.time', 'TIME') : aval ? tr('hud.av', 'AVALANCHE') : tr('hud.score', 'SCORE');
    var distTxt = String(Math.floor(W.dist / 8)) + ' ' + tr('hud.m', 'M');
    /* The catch as the purse counts it — the same number the results card
       adds to your fish — and not the count of fish swallowed, which a
       creature's perk makes a different number. */
    var fishTxt = String(W.coins);
    var lifeTxt = (W.lives > 0 && !timed && !aval) ? String(W.lives) : '';
    /* The best is a Freeride number. On a marked run it is another game's
       score, so it is not shown there at all. */
    var bestTxt = (W.best > 0 && !W.course)
                ? tr('hud.best', 'BEST') + '  ' + W.best + ((timed || aval) ? ' ' + tr('hud.m', 'M') : '') : '';

    var mult = comboMult();
    /* Widths are taken as if every digit were the widest one. The font's
       digits are proportional — a 1 is narrower than an 8 — so measured as
       they stood, everything after the metres shuffled a pixel or two every
       frame as the numbers ticked over. Now the layout only moves when a
       number gains a digit. */
    function tab(t2) { return String(t2).replace(/[0-9]/g, '8'); }
    function outlined(txt, x, y, px, fill, ow) { hudText(txt, x, y, px, hudOut(fill, ow)); }
    var WHITE = hudStyle('#ffffff');
    function pill(x, y, w2, h2) {
      ctx.fillStyle = 'rgba(6,30,74,.5)';
      rr(ctx, x, y, w2, h2, h2 / 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = Math.max(1, u * 0.07);
      rr(ctx, x + 0.5, y + 0.5, w2 - 1, h2 - 1, h2 / 2); ctx.stroke();
    }
    var x0 = padL + u * 0.15;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    /* the label over the score, then the score, the big one */
    var yL = padT + fL * 0.9;
    outlined(scoreLab, x0 + u * 0.1, yL, fL, 'rgba(255,255,255,.92)', Math.max(2, u * 0.22));
    var y1 = yL + u * 0.15 + fS * 0.86;
    var secs = W.timeT / 60;
    var sFill = aval ? (lead < 15 ? '#ff6b7d' : lead < 30 ? '#ffb24d' : '#ffffff')
              : !timed ? '#ffffff' : secs < 5 ? '#ff6b7d' : secs < 8 ? '#ffb24d' : '#ffffff';
    if ((timed && secs < 5) || (aval && lead < 15)) ctx.globalAlpha = 0.65 + 0.35 * Math.abs(Math.sin(W.t * 0.15));
    outlined(score, x0, y1, fS, sFill, Math.max(4, u * 0.36));
    ctx.globalAlpha = 1;
    var after = x0 + measureAt(tab(score), fS) + u * 0.5;
    /* the run of catches, as a multiplier on points */
    if (mult > 1) {
      var mx = after;
      /* a rise pops the pill */
      var pop = (W.multT > 55 && W.multUp) ? 1 + 0.35 * (W.multT - 55) / 20 : 1;
      if (pop > 1) {
        ctx.save();
        ctx.translate(mx + u * 1.05, y1 - u * 0.6); ctx.scale(pop, pop); ctx.translate(-(mx + u * 1.05), -(y1 - u * 0.6));
      }
      /* the puffin's shrug: the pill flashes white, kept */
      if (W.keepT > 0) {
        ctx.save(); ctx.globalAlpha = Math.min(1, W.keepT / 15) * (0.5 + 0.5 * Math.abs(Math.sin(W.t * 0.4)));
        ctx.fillStyle = '#ffffff';
        rr(ctx, mx - u * 0.3, y1 - u * 1.55, u * 2.7, u * 1.9, u * 0.95); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#ffcd3a';
      rr(ctx, mx, y1 - u * 1.25, u * 2.1, u * 1.3, u * 0.65); ctx.fill();
      ctx.strokeStyle = '#062a78'; ctx.lineWidth = Math.max(2, u * 0.14);
      rr(ctx, mx, y1 - u * 1.25, u * 2.1, u * 1.3, u * 0.65); ctx.stroke();
      hudText('x' + mult, mx + u * 1.05, y1 - u * 0.28, Math.round(u * 0.9), hudStyle('#7a4a00'), 'center');
      /* how far to the next step: ten catches in a row each */
      if (mult < 3) {
        var cp = (W.combo % 10) / 10;
        ctx.fillStyle = 'rgba(6,42,120,.22)';
        rr(ctx, mx + u * 0.35, y1 + u * 0.22, u * 1.4, u * 0.22, u * 0.11); ctx.fill();
        if (cp > 0) { ctx.fillStyle = '#ffcd3a';
          rr(ctx, mx + u * 0.35, y1 + u * 0.22, u * 1.4 * cp, u * 0.22, u * 0.11); ctx.fill(); }
      }
      if (pop > 1) ctx.restore();
      after += u * 2.5;
    }
    /* the multiplier said in words, beside where its pill is (or was) */
    if (W.multT > 0) {
      ctx.globalAlpha = Math.min(1, W.multT / 18);
      if (W.multUp) outlined(tr('hud.combo', 'COMBO') + ' x' + W.multUp, after, y1 - u * 0.2, Math.round(u * 1.0), '#ffe066', Math.max(3, u * 0.22));
      else outlined(tr('hud.comboLost', 'COMBO LOST'), after, y1 - u * 0.2, Math.round(u * 0.9), '#ff9aa8', Math.max(3, u * 0.22));
      ctx.globalAlpha = 1;
    }
    /* what the last ring won back from the snow, for a moment */
    if (aval && W.avPush > 0) {
      ctx.globalAlpha = Math.min(1, W.avPush / 20);
      outlined('+' + Math.round(W.avPushN / 8) + ' ' + tr('hud.m', 'M'), after, y1 - u * 0.2, Math.round(u * 1.0), '#8dffb8', Math.max(3, u * 0.22));
      ctx.globalAlpha = 1;
    }
    /* what the last crash cost, for a moment */
    if (timed && W.penT > 0) {
      ctx.globalAlpha = Math.min(1, W.penT / 20);
      outlined('-' + Math.round(CRASH_COST / 60) + tr('hud.s', 's'), after, y1 - u * 0.2, Math.round(u * 1.0), '#ff6b7d', Math.max(3, u * 0.22));
      ctx.globalAlpha = 1;
    }

    /* metres · the catch · spare lives, each in its own pill */
    var ph = Math.round(fM * 1.45), py = y1 + gap + u * 0.25, pp = u * 0.5, ic = u * 1.15;
    var wDist = ic + measureAt(tab(distTxt), fM), wFish = ic * 1.08 + measureAt(tab(fishTxt), fM);
    var wLife = lifeTxt ? ic + measureAt(tab(lifeTxt), fM) : 0;
    var tY = py + ph / 2 + fM * 0.34;
    ctx.font = '800 ' + fM + FONT;
    var px1 = x0;
    pill(px1, py, wDist + pp * 2, ph);
    /* a little flag on a pole: how far down the hill */
    var flx = px1 + pp + ic * 0.32, fly = py + ph * 0.24;
    ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = Math.max(1.5, u * 0.1);
    ctx.beginPath(); ctx.moveTo(flx, fly); ctx.lineTo(flx, py + ph * 0.78); ctx.stroke();
    ctx.fillStyle = '#ff6b5e';
    ctx.beginPath(); ctx.moveTo(flx, fly); ctx.lineTo(flx + ic * 0.5, fly + ph * 0.13); ctx.lineTo(flx, fly + ph * 0.26); ctx.closePath(); ctx.fill();
    hudText(distTxt, px1 + pp + ic, tY, fM, WHITE);
    var fx = px1 + wDist + pp * 2 + u * 0.35;
    pill(fx, py, wFish + pp * 2, ph);
    /* it jumps when you catch one */
    if (hudCoinsSeen >= 0 && W.coins > hudCoinsSeen) hudBump = 1;
    hudCoinsSeen = W.coins;
    if (hudBump > 0) hudBump = Math.max(0, hudBump - 0.06);
    hudFish(fx + pp + ic * 0.48, py + ph / 2, u * 0.47, hudBump > 0 ? 1 - hudBump : 0);
    hudText(fishTxt, fx + pp + ic * 1.08, tY, fM, WHITE);
    var w = fx + wFish + pp * 2 - x0;
    if (lifeTxt) {
      var lx = fx + wFish + pp * 2 + u * 0.35;
      pill(lx, py, wLife + pp * 2, ph);
      drawHeart(lx + pp + ic * 0.4, py + ph / 2 + u * 0.02, u * 0.46);
      hudText(lifeTxt, lx + pp + ic, tY, fM, WHITE);
      w = lx + wLife + pp * 2 - x0;
    }
    /* an event's gifts this run, and the Thaw's suns, each in a pill of
       its own after the rest. With three events on, a narrow phone and a
       long run, the row would run off the screen (10 Dec 2026, 320 px:
       the stars' pill half off): a pill that would not fit goes to a row
       of its own under the first. */
    var rowY = py, rowW = w, rowTY = tY;
    function slot(wP) {
      if (x0 + rowW + u * 0.35 + wP > CSS_W - padL && rowW > 0) { rowY += ph + u * 0.3; rowW = 0; rowTY = rowY + ph / 2 + fM * 0.34; return x0; }
      return x0 + rowW + u * 0.35;
    }
    [['gift', W.giftsOn, W.gifts], ['sun', W.sunsOn, W.suns], ['lantern', W.lanternsOn, W.lanterns]].forEach(function (E) {
      if (!E[1]) return;
      var sunny = E[0] === 'sun', starry = E[0] === 'lantern', gTxt = String(E[2]), wG = ic * 1.08 + measureAt(tab(gTxt), fM), gx = slot(wG + pp * 2);
      pill(gx, rowY, wG + pp * 2, ph);
      var gp = sunny ? sunPic('all') : starry ? lanternPic() : giftPic(0), gcx = gx + pp + ic * 0.48, gcy = rowY + ph / 2;
      if (gp && ctx.drawImage) { var gk = (ph * (sunny ? 1.1 : starry ? 1.15 : 0.95)) / 192; ctx.drawImage(gp, gcx - 96 * gk, gcy - (sunny || starry ? 96 : 104) * gk, 192 * gk, 192 * gk); }
      else if (sunny) { ctx.save(); ctx.translate(gcx, gcy); paintSunRays(ctx, ph * 0.34); paintSunFace(ctx, ph * 0.34); ctx.restore(); }
      else if (starry) { ctx.save(); ctx.translate(gcx, gcy); paintLantern(ctx, ph * 0.4); ctx.restore(); }
      else paintGift(ctx, gcx, gcy, ph * 0.3, 0);
      hudText(gTxt, gx + pp + ic * 1.08, rowTY, fM, WHITE);
      rowW = gx + wG + pp * 2 - x0; w = Math.max(w, rowW);
    });
    /* the koi this run, while the dragon's event runs */
    if (W.koiOn) {
      var kTxt = String(W.kois), wK = ic * 1.08 + measureAt(tab(kTxt), fM), kx = slot(wK + pp * 2);
      pill(kx, rowY, wK + pp * 2, ph);
      drawKoi(ctx, kx + pp + ic * 0.48, rowY + ph / 2, ph * 0.4, 0.6, 0, true);
      hudText(kTxt, kx + pp + ic * 1.08, rowTY, fM, WHITE);
      rowW = kx + wK + pp * 2 - x0; w = Math.max(w, rowW);
    }
    hudLayout = { w: Math.round(w), fx: Math.round(fx), rows: rowY > py ? 2 : 1, right: Math.round(x0 + w), screen: Math.round(CSS_W - padL), digits: score.length + '|' + distTxt.length + '|' + fishTxt.length };

    /* and the best, small, in gold underneath */
    if (bestTxt) {
      var y3 = rowY + ph + gap + fB * 0.95;
      outlined(bestTxt, x0 + u * 0.1, y3, fB, '#ffd96a', Math.max(2, u * 0.22));
    }

    /* The right-hand corner holds the timed things. In the tutorial the
       Skip button lives there, so they sit below it. */
    var rY = padT + ((W.course && W.course.tut) ? 56 : 0);

    /* Everything that runs out, each in its own pill: what it is (its
       picture), how long it has left in seconds, and a bar emptying under
       it; the last two seconds blink, so nothing simply stops. The rush
       ball had the only clock; the magnet, the cold snap and the lens ran
       out with no warning at all. */
    function timerPill(left, max, kind) {
      var txt = (left / 60).toFixed(1) + tr('hud.s', 'S');
      ctx.font = '800 ' + Math.round(u * 0.95) + FONT;
      var tw = measureAt(tab(txt), Math.round(u * 0.95));
      var ph2 = u * 1.8, pw = tw + u * 2.9, px2 = CSS_W - padL - pw;
      var warn = left < 120 ? 0.45 + 0.55 * Math.abs(Math.sin(W.t * 0.3)) : 1;
      ctx.save();
      ctx.globalAlpha = warn;
      ctx.fillStyle = 'rgba(255,255,255,.93)';
      rr(ctx, px2, rY, pw, ph2, ph2 / 2); ctx.fill();
      ctx.strokeStyle = '#062a78'; ctx.lineWidth = Math.max(2, u * 0.12);
      rr(ctx, px2, rY, pw, ph2, ph2 / 2); ctx.stroke();
      /* the bar, emptying along the bottom */
      var bw = (pw - ph2) * Math.max(0, left / max);
      ctx.fillStyle = kind === 'call' ? '#e2453c' : kind === 'twin' ? '#f0b429' : kind === 'chill' ? '#55b8f0' : kind === 'soar' ? '#c42a1e' : '#3f93cc';
      rr(ctx, px2 + ph2 / 2, rY + ph2 - u * 0.42, bw, u * 0.22, u * 0.11); ctx.fill();
      /* its picture */
      var ix = px2 + u * 0.95, iy = rY + ph2 * 0.46, ir = u * 0.48;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (kind === 'call') {                         // a horseshoe magnet, red with silver tips
        ctx.lineWidth = ir * 0.62; ctx.strokeStyle = '#e2453c';
        ctx.beginPath(); ctx.arc(ix, iy + ir * 0.1, ir * 0.62, Math.PI * 0.05, Math.PI * 0.95, false); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ix - ir * 0.62, iy + ir * 0.1); ctx.lineTo(ix - ir * 0.62, iy - ir * 0.55);
        ctx.moveTo(ix + ir * 0.62, iy + ir * 0.1); ctx.lineTo(ix + ir * 0.62, iy - ir * 0.55); ctx.stroke();
        ctx.strokeStyle = '#dfe6ee'; ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.moveTo(ix - ir * 0.62, iy - ir * 0.45); ctx.lineTo(ix - ir * 0.62, iy - ir * 0.85);
        ctx.moveTo(ix + ir * 0.62, iy - ir * 0.45); ctx.lineTo(ix + ir * 0.62, iy - ir * 0.85); ctx.stroke();
      } else if (kind === 'chill') {                 // a snowflake
        ctx.strokeStyle = '#2f8fd0'; ctx.lineWidth = Math.max(1.4, ir * 0.2);
        for (var sf = 0; sf < 3; sf++) {
          var sa3 = sf * Math.PI / 3;
          ctx.beginPath(); ctx.moveTo(ix - Math.cos(sa3) * ir, iy - Math.sin(sa3) * ir); ctx.lineTo(ix + Math.cos(sa3) * ir, iy + Math.sin(sa3) * ir); ctx.stroke();
        }
      } else if (kind === 'twin') {                  // two fish, crossed
        [-1, 1].forEach(function (sg) {
          ctx.save(); ctx.translate(ix, iy); ctx.rotate(sg * 0.62);
          realFish(ctx, ir * 0.95, ir * 0.38, 0.6, sg > 0, 0.4);
          ctx.restore();
        });
      } else if (kind === 'soar') {                  // the dragon's flight: a bat wing, spread
        ctx.fillStyle = '#c42a1e'; ctx.strokeStyle = '#3a0806'; ctx.lineWidth = Math.max(1, ir * 0.12);
        ctx.beginPath(); ctx.moveTo(ix - ir * 0.95, iy + ir * 0.35);
        ctx.quadraticCurveTo(ix - ir * 0.2, iy - ir * 1.05, ix + ir * 0.95, iy - ir * 0.75);
        ctx.quadraticCurveTo(ix + ir * 0.7, iy - ir * 0.1, ix + ir * 0.8, iy + ir * 0.2);
        ctx.quadraticCurveTo(ix + ir * 0.35, iy - ir * 0.05, ix + ir * 0.3, iy + ir * 0.5);
        ctx.quadraticCurveTo(ix - ir * 0.1, iy + ir * 0.1, ix - ir * 0.25, iy + ir * 0.65);
        ctx.quadraticCurveTo(ix - ir * 0.55, iy + ir * 0.25, ix - ir * 0.95, iy + ir * 0.35);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ix - ir * 0.95, iy + ir * 0.35); ctx.lineTo(ix + ir * 0.95, iy - ir * 0.75);
        ctx.moveTo(ix - ir * 0.2, iy - ir * 0.3); ctx.lineTo(ix + ir * 0.3, iy + ir * 0.5);
        ctx.moveTo(ix + ir * 0.35, iy - ir * 0.5); ctx.lineTo(ix + ir * 0.8, iy + ir * 0.2); ctx.stroke();
      } else {                                       // the rush: a ball of packed powder
        var bgr = ctx.createRadialGradient(ix - ir * 0.3, iy - ir * 0.3, 1, ix, iy, ir);
        bgr.addColorStop(0, '#ffffff'); bgr.addColorStop(1, '#a9d8f2');
        ctx.fillStyle = bgr; ctx.strokeStyle = '#3f93cc'; ctx.lineWidth = Math.max(1.2, ir * 0.16);
        ctx.beginPath(); ctx.arc(ix, iy, ir * 0.8, 0, 6.2832); ctx.fill(); ctx.stroke();
      }
      hudText(txt, px2 + u * 1.75, rY + ph2 * 0.66, Math.round(u * 0.95), hudStyle('#0b3d7a'));
      ctx.restore();
      rY += ph2 + u * 0.45;
    }
    if (W.rushT > 0)  timerPill(W.rushT, lasts('rush', RUSH_FRAMES), 'rush');
    if (W.callT > 0)  timerPill(W.callT, lasts('call', CALL_FRAMES), 'call');
    if (W.chillT > 0) timerPill(W.chillT, lasts('chill', CHILL_FRAMES), 'chill');
    if (W.twinT > 0)  timerPill(W.twinT, lasts('twin', TWIN_FRAMES), 'twin');
    if (W.soarT > 0)  timerPill(W.soarT, W.soarLen || SOAR_FRAMES, 'soar');      // the dragon in flight (1.3.4)

    /* one for each bubble he carries (the orca starts with two from level
       5, 1.3.16), side by side */
    for (var shn = 0; shn < Math.min(2, W.shield | 0); shn++) {
      ctx.save();
      ctx.translate(CSS_W - padL - u * 1.0 - shn * u * 1.95, rY + u * 1.0);
      var g = ctx.createRadialGradient(-u * 0.22, -u * 0.26, 1, 0, 0, u * 0.85);
      g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(140,220,255,.35)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, u * 0.85, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = 'rgba(210,245,255,.95)'; ctx.lineWidth = u * 0.12;
      ctx.beginPath(); ctx.arc(0, 0, u * 0.85, 0, 6.2832); ctx.stroke();
      ctx.restore();
    }

    /* Its own clock. It used to ride on tapFlash — the flash every tap and
       every pickup sets — gated on being near the start of a zone; a marked
       run never leaves its first zone, so on every course the name came
       back on every single tap. */
    if (W.zoneT > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, W.zoneT / 20);
      var zone = tr('biome.' + zoneB(W.biome), biome().name);
      hudText(zone, CSS_W / 2, CSS_H * 0.2, Math.round(u * 1.5), hudStyle('#12496f', 'rgba(255,255,255,.92)', u * 0.34), 'center');
      ctx.restore();
    }
    ctx.restore();
  }

  var hudLayout = null;

  /* The fish on the readout: still, and drawn for its size. The swimming
     fish off the hill, shrunk into the panel, flicked its tail and bobbed
     beside a number that was trying to be read. */
  /* Drawn as a game's icon now: a plump fish with a pale belly, a forked
     tail and fins, fine scales, a gloss along its back and an eye with a
     light in it, outlined in the buttons' deep blue. `bump` (0..1) is the
     little jump it gives when you catch one. */
  function hudFish(x, y, r, bump) {
    ctx.save();
    ctx.translate(x, y);
    if (bump) { var bs = 1 + 0.35 * Math.sin(bump * Math.PI); ctx.scale(bs, bs); ctx.rotate(-0.25 * Math.sin(bump * Math.PI)); }
    var ow = Math.max(1, r * 0.12);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = '#062a78'; ctx.lineWidth = ow;
    /* forked tail */
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, 0);
    ctx.quadraticCurveTo(-r * 1.1, -r * 0.2, -r * 1.42, -r * 0.72);
    ctx.quadraticCurveTo(-r * 1.2, -r * 0.05, -r * 1.3, 0);
    ctx.quadraticCurveTo(-r * 1.2, r * 0.05, -r * 1.42, r * 0.72);
    ctx.quadraticCurveTo(-r * 1.1, r * 0.2, -r * 0.72, 0);
    ctx.closePath();
    ctx.fillStyle = '#2a86cc'; ctx.fill(); ctx.stroke();
    /* dorsal fin */
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, -r * 0.55); ctx.quadraticCurveTo(-r * 0.05, -r * 1.05, r * 0.3, -r * 0.6); ctx.closePath();
    ctx.fillStyle = '#2a86cc'; ctx.fill(); ctx.stroke();
    /* body */
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.02, r * 0.7, 0, 0, 6.2832);
    var g = ctx.createLinearGradient(0, -r * 0.7, 0, r * 0.7);
    g.addColorStop(0, '#4fb2f0'); g.addColorStop(0.55, '#7fcdf8'); g.addColorStop(1, '#d9f3ff');
    ctx.fillStyle = g; ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(20,90,160,.3)'; ctx.lineWidth = Math.max(0.7, r * 0.08);   // scales
    for (var sc = 0; sc < 3; sc++) {
      ctx.beginPath(); ctx.arc(-r * 0.45 + sc * r * 0.32, -r * 0.08, r * 0.22, -1.2, 1.2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,.55)';                                             // gloss
    ctx.beginPath(); ctx.ellipse(-r * 0.1, -r * 0.38, r * 0.55, r * 0.14, -0.08, 0, 6.2832); ctx.fill();
    ctx.restore();
    /* pectoral fin */
    ctx.beginPath();
    ctx.moveTo(r * 0.05, r * 0.12); ctx.quadraticCurveTo(-r * 0.1, r * 0.5, -r * 0.4, r * 0.38); ctx.closePath();
    ctx.fillStyle = '#3c9ee0'; ctx.fill();
    ctx.lineWidth = ow * 0.7; ctx.stroke();
    /* the eye, with a light in it, and a smile */
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(r * 0.5, -r * 0.12, r * 0.24, 0, 6.2832); ctx.fill();
    ctx.lineWidth = ow * 0.6; ctx.stroke();
    ctx.fillStyle = '#062a78';
    ctx.beginPath(); ctx.arc(r * 0.56, -r * 0.1, r * 0.12, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(r * 0.6, -r * 0.15, r * 0.045, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = '#062a78'; ctx.lineWidth = ow * 0.55;
    ctx.beginPath(); ctx.arc(r * 0.72, r * 0.18, r * 0.14, 0.4, 1.9); ctx.stroke();
    ctx.restore();
  }
  var hudCoinsSeen = -1, hudBump = 0;

  /* Measuring at a size other than the one currently set, without leaving
     the font changed behind us. */
  /* Widths kept, once the game's font is in (see hudText): the HUD
     measures the same few strings every frame (its numbers with every
     digit an 8), and every measuring is text laid out by Safari. */
  var MEASURED = {}, measuredN = 0;
  function measureAt(txt, px) {
    var key = txt + '|' + px, wd = hudFontOk ? MEASURED[key] : undefined;
    if (wd !== undefined) return wd;
    var keep = ctx.font;
    ctx.font = '800 ' + px + 'px "Baloo 2", "Comic Sans MS", system-ui, sans-serif';
    wd = ctx.measureText(txt).width;
    ctx.font = keep;
    if (hudFontOk) { if (measuredN > 400) { MEASURED = {}; measuredN = 0; } MEASURED[key] = wd; measuredN++; }
    return wd;
  }

  /* A heart with a proper cleft. The old curve had its control points so
     far out that the lobes swallowed the notch and it came out a blob. */
  function heartPath(c, r) {
    c.beginPath();
    c.moveTo(0, r * 1.0);
    c.bezierCurveTo(-r * 0.62, r * 0.42, -r * 1.12, -r * 0.08, -r * 1.0, -r * 0.46);
    c.bezierCurveTo(-r * 0.92, -r * 0.92, -r * 0.34, -r * 1.00, 0, -r * 0.52);
    c.bezierCurveTo(r * 0.34, -r * 1.00, r * 0.92, -r * 0.92, r * 1.0, -r * 0.46);
    c.bezierCurveTo(r * 1.12, -r * 0.08, r * 0.62, r * 0.42, 0, r * 1.0);
    c.closePath();
  }
  function drawHeart(x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    heartPath(ctx, r);
    var g = ctx.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, '#ff8fa0');
    g.addColorStop(1, '#e03b55');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(1, r * 0.2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)';         // one highlight
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.42, r * 0.22, r * 0.14, -0.5, 0, 6.2832);
    ctx.fill();
    ctx.restore();
  }

  /* ====================== VIEWPORT / LOOP ====================== */
  var CSS_W = 960, CSS_H = 540, hudK = 1;
  var dprQuery = null;
  function setup() {
    canvas = document.getElementById('game');
    stage  = document.getElementById('stage');
    ctx    = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', reflow);
    window.addEventListener('orientationchange', reflow);
    /* On phones the visual viewport changes on its own when the browser
       chrome slides away, and after a rotation innerHeight is briefly the
       old one — so measure again a moment later. */
    if (window.visualViewport && window.visualViewport.addEventListener)
      window.visualViewport.addEventListener('resize', reflow);
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    watchDpr();
  }
  var reflowT = null;
  function reflow() {
    resize();
    if (reflowT) clearTimeout(reflowT);
    reflowT = setTimeout(function () { reflowT = null; resize(); }, 260);
  }

  function watchDpr() {
    if (!window.matchMedia) return;
    if (dprQuery && dprQuery.removeEventListener) dprQuery.removeEventListener('change', onDpr);
    dprQuery = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
    if (dprQuery.addEventListener) dprQuery.addEventListener('change', onDpr);
  }
  function onDpr() { resize(); watchDpr(); }

  /* The corner the readouts sit in can be under a phone's camera hole or
     rounded glass when the page runs edge to edge (the Android app does).
     The browser reports those margins as env(safe-area-inset-*); reading
     them through a probe element is the only way a canvas can know them.
     Everywhere else they are 0 and nothing moves. */
  var INSET_T = 0, INSET_L = 0, insetProbe = null;
  function readInsets() {
    try {
      if (!insetProbe) {
        insetProbe = document.createElement('div');
        insetProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
          'padding-top:env(safe-area-inset-top,0px);padding-left:env(safe-area-inset-left,0px)';
        document.body.appendChild(insetProbe);
      }
      var cs = getComputedStyle(insetProbe);
      INSET_T = parseFloat(cs.paddingTop) || 0;
      INSET_L = parseFloat(cs.paddingLeft) || 0;
    } catch (e) { INSET_T = INSET_L = 0; }
  }

  function resize() {
    if (!canvas) return;
    var vw = Math.max(1, window.innerWidth || 960), vh = Math.max(1, window.innerHeight || 540);

    var scale = Math.min(vw / SAFE_W, vh / SAFE_H);   // world units per css pixel
    /* A platform may ask for more hill above the penguin on a wide, short
       window (crazygames.js: on a 16:9 desktop the safe region alone left
       well under half the lookahead a phone gets). Unset everywhere else. */
    var minH = (window.ICEDASH_PLATFORM || {}).minViewH;
    if (minH > SAFE_H) scale = Math.min(scale, vh / minH);
    VIEW_W = Math.round(vw / scale);                  // both are >= the safe region,
    VIEW_H = Math.round(vh / scale);                  // and together they fill the screen
    stage.style.width = vw + 'px'; stage.style.height = vh + 'px';

    var dpr = window.devicePixelRatio || 1;
    /* A platform may keep the canvas from going below a share of the
       screen's own density (minSharp; the iPhone app: half). On a screen of
       three, Low's one pixel to a CSS pixel is a third, and the hill's edges
       shimmered as they moved (SYSTEMS row 150). */
    var floorK = dpr * (+(window.ICEDASH_PLATFORM || {}).minSharp || 0);
    var eff = Math.max(1, Math.min(dpr, Math.max(RES_CAP[RES], floorK), 3840 / vw, 2160 / vh));
    /* The readouts are drawn in CSS pixels, not world units. In world units
       a 22px label came out at 12.6 real pixels on a 390px phone, because
       one world unit is only `scale` CSS pixels there — which is exactly why
       the score was unreadable on a phone and fine on a laptop. */
    CSS_W = vw; CSS_H = vh; hudK = eff;
    readInsets();
    canvas.width = Math.round(vw * eff); canvas.height = Math.round(vh * eff);
    drawK = canvas.width / VIEW_W;                    // equals canvas.height / VIEW_H
    ctx.setTransform(drawK, 0, 0, drawK, 0, 0);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    PLAYER_Y = Math.round(VIEW_H * 0.72);
    LOOK = Math.max(620, PLAYER_Y + 300);             // spawn before it can be seen
    /* A tall screen shows a lot of hill BELOW the penguin. Culling at a fixed
       distance made everything he had just passed wink out halfway down the
       picture. Keep it until it has genuinely left the view. */
    BEHIND = (VIEW_H - PLAYER_Y) + 190;
    if (W && !suspended) render();
  }

  /* The canvas is never denser than DENSITY pixels to a CSS pixel. A
     phone's screen is 2 to 3.5; past 2 a soft, painted hill gains nothing
     you can see, and 2.5 cost a 412px phone 56% more pixels to fill on every
     frame than 2 does — fill the GPU pays for in heat. */
  var DENSITY = 2;

  /* Quality, in two parts, each 0 (high), 1 (medium) or 2 (low): how sharp
     the picture is (RES: the density cap, 2, 1.5, then 1 pixel to a CSS
     pixel) and how much is painted on it that tells you nothing about the
     hill (FX: at 1 LITE, the patches in the ice and the drifts and glints
     on the banks; at 2 SPARE as well, the weather thinned and the glows put
     out; at 3, Off, chosen only, the weather, the track behind the rider and
     the shake go too). Nothing that tells you about the hill is ever touched: the fog
     that hides the way ahead, the lava, the hazards all stay.
     Each part is the player's choice in Settings, or left to the device
     (auto, the default). Left to it, the picture steps down the LADDER
     when a run keeps missing frames — slower than about 50 a second for two
     seconds, so a hiccup is told apart from a slow device — one tier at a
     time, each given two seconds more to show whether it was enough. The
     tier reached is handed out (onQualityStep) for ui.js to remember on
     that device, so a slow phone starts where it ended instead of
     stuttering down the ladder again every time. It used to wait for 42
     frames a second and take both steps at once; by then a phone that was
     heating up had been struggling for a while. */
  var RES_CAP = [DENSITY, 1.5, 1];
  /* [RES, FX] at each tier: fewer pixels first, the decoration next, then
     the weather and the glows. Density 1 is not on it: on the A9 2020,
     once the clips were gone (row 134), it gained nothing in seven
     stretches out of seven and made the picture soft; it is there to be
     chosen, for a big screen on a weak chip. */
  var LADDER = [[0, 0], [1, 0], [1, 1], [1, 2]];
  var RES = 0, FX = 0, LOWRES = false, LITE = false, SPARE = false, OFF = false;
  var qWant = { res: 'auto', fx: 'auto' }, qTier = 0, qNext = 1, onQStep = null;
  var slowEma = 16, slowN = 0;
  function applyQuality() {
    var t = LADDER[qTier];
    RES = qWant.res === 'auto' ? t[0] : qWant.res;
    FX = qWant.fx === 'auto' ? t[1] : qWant.fx;
    LOWRES = RES >= 1; LITE = FX >= 1; SPARE = FX >= 2; OFF = FX >= 3;
    /* the light laid over the canvas (index.html #light) is one more pass
       over the whole screen, for looks only */
    if (typeof document !== 'undefined') {
      var lt = document.getElementById('light');
      if (lt && lt.classList) lt.classList.toggle('spare', SPARE);
    }
    /* the next tier that changes something left to the device, or -1 */
    qNext = -1;
    for (var i = qTier + 1; i < LADDER.length && qNext < 0; i++)
      if ((qWant.res === 'auto' && LADDER[i][0] !== t[0]) || (qWant.fx === 'auto' && LADDER[i][1] !== t[1])) qNext = i;
    slowN = 0; slowEma = 16;
  }
  function watchPace(dt) {
    if (qNext < 0 || paused || !W || W.state !== 'run') { slowN = 0; return; }
    slowEma = slowEma * 0.95 + dt * 0.05;
    /* counted in time, not frames: a phone this slow takes a long while
       to show a hundred and twenty of them */
    if (slowEma > 20) {
      slowN += dt;
      if (slowN > 2000) {
        qTier = qNext;
        applyQuality();
        resize();
        if (onQStep) { try { onQStep(qTier); } catch (e) {} }
      }
    }
    else slowN = 0;
  }

  function loop(t) {
    if (suspended) { rafId = null; return; }
    rafId = requestAnimationFrame(loop);
    if (!W) return;
    if (!lastT) lastT = t;
    var gap = t - lastT, dt = Math.min(120, gap); lastT = t;
    watchPace(dt);
    if (paused) {
      /* Nothing moves, so nothing needs repainting. The canvas keeps the
         last frame, which is exactly the frozen hill you want behind a
         menu — and a paused run no longer redraws the whole world sixty
         times a second while somebody reads the shop. */
      accT = 0;
      return;
    }
    /* A stall is not caught up (1.3.7). The iPhone stops for 0.4-0.5 s
       now and then, inside Safari and out of the game's reach (SYSTEMS
       207); the frame after it then ran five steps at once and the hill
       leapt ahead under a player who had seen none of it. Past a quarter
       of a second it is one step, as if the stall had not happened. A
       slow phone's frames (up to ~120 ms) are made up as before. */
    accT += gap > STALL_MS ? STEP_MS : dt;
    var n = 0;
    /* A hook called from inside step() may end the run there and then —
       the tutorial's finish goes straight to its own card and stops the
       engine — so the world can be gone by the next line.
       A step is taken up to STEP_EARLY ms before it is due, and the next
       frame owes that back. Safari hands out frame times to the whole
       millisecond (17, 17, 16 for a 60 Hz screen), so now and then a frame
       came in a hair short of a step: it moved nothing, the next moved two,
       and on the iPhone the whole hill trembled. No time is lost or gained
       this way, as it would be by rounding the frame's length. */
    while (W && accT >= STEP_MS - STEP_EARLY && n < 5) {
      var sd0 = W.dist, sx0 = W.px;
      step(); accT -= STEP_MS; n++;
      if (W) { W.stepDD = W.dist - sd0; W.stepDX = W.px - sx0; }
    }
    if (accT > 400) accT = 0;
    /* The picture is the world's alone, and the world moves only in step():
       a frame that ran no step would paint what the canvas already shows.
       A 90 or 120 Hz phone calls this 90 or 120 times a second, so every
       picture was painted twice, or one in three twice — and after a few
       minutes of that a phone grew hot, slowed itself down, and the game
       stuttered with it. A new world is painted at once. */
    /* Smooth on fast screens (1.3.4: an iPhone at 120 Hz looked choppy).
       The world steps at 60 a second whatever the screen does, so on 90 or
       120 Hz, or a ProMotion screen changing its rate, some pictures stayed
       up twice as long as others: up to a third out, measured (test/hz.js).
       Now the picture is painted at the moment it is shown, the hill and
       the animal carried on by the part of a step that has passed; and
       above 100 Hz on every other refresh, so still sixty pictures a
       second, evenly spaced, and no hotter a phone than before. */
    hzEma = hzEma ? hzEma * 0.9 + dt * 0.1 : dt;
    frameN++;
    var smooth = W && W.state === 'run' && !W.demo && !W.hold;
    var due = hzEma < 10.5 ? (frameN & 1) === 0 : true;
    if (W && ((smooth && due) || (!smooth && n) || W !== drawnW)) {
      var fr = smooth ? clamp(accT / STEP_MS, 0, 1) : 0;
      if (fr > 0 && W.stepDD !== undefined) {
        var kd = W.dist, kx = W.px;
        W.dist += W.stepDD * fr; W.px += W.stepDX * fr;
        try { render(); } finally { W.dist = kd; W.px = kx; }
      } else render();
      drawnW = W; renders++; drawnD = W.dist + (fr > 0 && W.stepDD !== undefined ? W.stepDD * fr : 0);
    }
  }
  var hzEma = 0, frameN = 0, renders = 0, drawnD = 0;

  if (typeof document !== 'undefined' && document.getElementById('game')) setup();

  return {
    /* `lives` is how many spares the player is carrying into this run.
       It comes in from the save rather than being read here, so the engine
       stays free of storage. */
    start: function (best, cbs, skinId, courseId, lives, opts) {
      if (!ctx) setup();
      if (typeof SKINS !== 'undefined') skin = skinById(skinId);
      pendingCourse = (courseId && typeof courseById === 'function')
                    ? courseById(courseId) : null;
      hooks.hud = cbs.hud; hooks.over = cbs.over; hooks.lesson = cbs.lesson || null;
      hooks.fx = cbs.fx || null;
      pendingMode = (opts && opts.mode) || null;
      pendingGifts = !!(opts && opts.gifts);
      pendingSuns = !!(opts && opts.suns);
      pendingLanterns = !!(opts && opts.lanterns);
      pendingKoi = !!(opts && opts.koi);
      newRun();
      if (W.hold) lesson({ key: 'tut.start', wait: true });
      if (Sfx.mood) Sfx.mood(biome().mood || 'base');   // the stretch it starts in
      W.best = best || 0;
      W.lives = Math.max(0, lives | 0);
      /* A run always begins at the hill's own tempo, whatever the last one
         ended in the middle of. */
      Sfx.excite(false);
      paused = false; lastT = 0; accT = 0;
      hud();
      if (rafId == null && !suspended) rafId = requestAnimationFrame(loop);
    },
    stop: function () { W = null; if (rafId != null) { cancelAnimationFrame(rafId); rafId = null; } },
    /* the hill behind the menu (see demoSteer); a run that is only paused
       keeps its place */
    attract: function (skinId) {
      if (W && !W.demo) return;
      if (W && W.demo) { if (typeof SKINS !== 'undefined') skin = skinById(skinId); return; }
      if (!ctx) setup();
      if (!ctx) return;
      if (typeof SKINS !== 'undefined') skin = skinById(skinId);
      pendingCourse = null; pendingMode = null; pendingGifts = false; pendingSuns = false; pendingLanterns = false;
      hooks.hud = null; hooks.over = function () {}; hooks.lesson = null; hooks.fx = null;
      var keepS = Sfx; Sfx = silentSfx();
      try { newRun(); } finally { Sfx = keepS; }
      W.demo = true; W.hold = false; W.invuln = 1e9; W.grace = 1e9; W.lives = 0;
      W.bendsOn = false;                                 // the hill behind the menu does not turn
      W.rollsOn = false;                                 // and nothing rolls down it
      paused = false; lastT = 0; accT = 0;
      if (rafId == null && !suspended) rafId = requestAnimationFrame(loop);
    },
    tap: tap,
    revive: revive,
    /* A revive paid for with something other than a spare life (a short ad,
       in the Android app): the life is handed over and spent at once. */
    reviveFree: function () {
      if (!rescuable()) return false;
      W.lives++;
      return revive();
    },
    livesLeft: function () { return W ? W.lives : 0; },
    /* Paint one last frame on the way in, so what sits behind the menu is
       the moment it stopped rather than whatever was up a frame earlier. */
    pause:  function () { paused = true; if (W) render(); },

    /* Whatever the player did in the menu while the run sat paused. Buying
       a life and finding it was not there when you carried on would be
       worse than not being able to buy one at all.

       The shield is deliberately NOT re-applied: `startShield` is a perk
       you get for beginning a run wearing that animal, and equipping it
       halfway down should not hand out a free one. Everything else a perk
       does only ever makes the hill more forgiving — that is the one rule
       of the catalogue — so swapping mid-run cannot make a row unreachable. */
    syncFromSave: function (lives, skinId) {
      if (!W) return;
      W.lives = Math.max(0, lives | 0);
      if (typeof SKINS !== 'undefined' && skinId) skin = skinById(skinId);
    },
    resume: function () { paused = false; lastT = 0; },
    isPaused:  function () { return paused; },
    /* a real run given up: its result, as if it had ended there, with no
       revive to offer; null when there is none */
    giveUp: function () {
      if (!W || W.demo || W.state !== 'run' || W.given) return null;
      var r = runResult(); r.canRevive = false; r.rescuable = false; r.gaveUp = true;
      W.given = true;                                // banked once, never twice
      return r;
    },
    isRunning: function () { return !!W && W.state === 'run' && !W.demo && !W.given; },
    isDemo: function () { return !!W && !!W.demo; },
    hasRun:    function () { return !!W; },
    suspend: function () { suspended = true; if (rafId != null) { cancelAnimationFrame(rafId); rafId = null; } },
    unsuspend: function () {
      if (!suspended) return;
      suspended = false; lastT = 0; accT = 0;
      if (W && rafId == null) rafId = requestAnimationFrame(loop);
    },
    isSuspended: function () { return suspended; },
    resize: resize,

    debug: function () { return W; },
    _fading: function () { return !!PRP.FADING; },       // a fade between stretches is on (test.html's bench)
    /* the bends (12 Dec 2026): the slant where he is, where the next one
       starts, how many so far; _bendSoon starts one at the next row */
    _bend: function () { return W ? { slant: bendSlant(W.dist), own: bendSlant(W.dist) - bendSlant(W.dist, true), x: bendX(W.dist),
                                      next: W.bendNext, to: W.bendTo, n: W.bendN, on: W.bendsOn } : null; },
    _bendX: function (d, carried) { return W ? bendX(d, !!carried) : 0; },
    _carryBy: function (d0, d1, h0, h1) { return W ? carryBy(d0, d1, h0, h1) : 0; },
    _bendSoon: function () { if (W && W.bendsOn) { W.bendWait = false; W.bendNext = W.bendNext < 0 ? W.nextRowD : Math.min(W.bendNext, W.nextRowD); } },
    _runK: function (d) { return runK(d); },
    _pics: function () { return PICS; },
    _bridgeKinds: function () { return BRIDGE_KINDS.filter(function (k, i, a) { return a.indexOf(k) === i; }); },   // the bench's five bridges
    _skip: function (o) { SKIP = o || {}; },
    /* for tests: the second tier (fewer pixels, no decoration) or none */
    _lite: function (v) { if (v !== undefined) { qWant = { res: 'auto', fx: 'auto' }; qTier = v ? 2 : 0; applyQuality(); if (canvas) resize(); } return LITE; },
    _lowres: function () { return LOWRES; },
    /* Settings and the device's own record (ui.js): what the player chose
       for each part ('auto', or 0 high to 2 low) and the tier the device
       had come down to. Either may be left out. Returns what is in use. */
    quality: function (want, tier) {
      /* effects go one step further than sharpness: 3 is Off */
      function lvl(v, top) { return v === 0 || v === 1 || v === 2 || (top && v === 3) ? v : 'auto'; }
      if (want) qWant = { res: lvl(want.res), fx: lvl(want.fx, true) };
      if (tier !== undefined) qTier = Math.max(0, Math.min(LADDER.length - 1, tier | 0));
      applyQuality();
      if (canvas) resize();
      return { res: RES, fx: FX, tier: qTier };
    },
    qualityNow: function () { return { res: RES, fx: FX, tier: qTier }; },
    onQualityStep: function (fn) { onQStep = fn; },
    /* draws one geyser at a chosen point of its cycle, for the eye checks */
    _drawGeyser: function (c, x, y, r, ph, t, kind) {
      var keepCtx = ctx, keepW = W;
      ctx = c; W = { t: t || 0, dist: ph * GEYSER_PERIOD / 0.18 };
      try { drawGeyser(x, y, { d: 0, x: x, r: r, kind: kind }, null); } finally { ctx = keepCtx; W = keepW; }
    },

    /* A still portrait of one skin, for the shop card. Borrows the very
       painter the hill uses, so a card can never drift out of step with
       what you actually get. */
    drawFindPreview: function (cv, size) {
      if (!cv || !cv.getContext) return;
      var k = Math.min(window.devicePixelRatio || 1, 2.5);
      size = size || 120;
      cv.width = Math.round(size * k); cv.height = Math.round(size * k);
      cv.style.width = size + 'px'; cv.style.height = size + 'px';
      var c = cv.getContext('2d');
      c.setTransform(k, 0, 0, k, 0, 0);
      c.clearRect(0, 0, size, size);
      c.lineJoin = 'round'; c.lineCap = 'round';
      drawFind(size / 2, size / 2, { r: Math.min(size * 0.32, 45), ph: 0.8 }, c);
    },

    /* Cracking one open. Pressing a button and having a line of text appear
       is not an opening; this one shakes, splits, throws its shards and
       leaves the prize turning in the light. Runs on its own animation
       frame and calls back when it is done so the UI can say what fell out.

       `kind` only picks the colour of what was inside — the prize itself is
       decided by the caller, because the engine has no business knowing
       what a fish is worth. */
    playFindOpen: function (cv, size, kind, done, onBreak, info) {
      /* The opening is a moment, so it is staged: the nodule shakes harder
         and harder while cracks of light run through it, it gives with a
         flash, rays turn behind it and the shell flies apart, and what was
         inside settles in its own colour — blue for fish, gold for gold,
         rose for a spare life, the rarest. `onBreak` fires at the instant it
         gives, so the page can throw its own burst across the whole screen. */
      if (!cv || !cv.getContext) { if (onBreak) onBreak(); if (done) done(); return; }
      var k = Math.min(window.devicePixelRatio || 1, 2.5);
      size = size || 140;
      cv.width = Math.round(size * k); cv.height = Math.round(size * k);
      cv.style.width = size + 'px'; cv.style.height = size + 'px';
      var c = cv.getContext('2d');
      c.lineJoin = 'round'; c.lineCap = 'round';

      var tone = kind === 'life' ? ['#ffd0dc', '#e03b6a', '255,120,170']
               : kind === 'gold' ? ['#fff0b0', '#e0a81f', '255,210,90']
               : kind === 'part' ? ['#eef7ff', '#7fb4dc', '200,230,255']
                                 : ['#d6f1ff', '#3f93cc', '150,215,255'];
      var R = Math.min(size * 0.32, 45), cx = size / 2, cy = size / 2, i;
      var S = R * 0.8;
      /* The cube is struck three times. Each knock jolts it and runs a
         crack further across its faces — tock, tock, TOCK — and on the
         third it gives: the cube comes apart into its own pieces, each a
         bit of a face in that face's colour, spinning out and falling, and
         what was inside rises in its light. It used to shake harder and
         harder at random and throw triangles that had never been part of
         anything. */
      var KNOCKS = [0.12, 0.27, 0.42], BREAK = 0.5;
      /* The cracks run out from where it is struck, each throwing a branch,
         the way ice splits, and each knock knocks snow and chips off it. */
      var cracks = [
        [[0, 0], [-S * 0.28, -S * 0.26], [-S * 0.52, -S * 0.42], [-S * 0.9, -S * 0.5]],
        [[0, 0], [S * 0.2, S * 0.35], [S * 0.45, S * 0.5], [S * 0.85, S * 0.45]],
        [[0, 0], [-S * 0.15, S * 0.4], [-S * 0.5, S * 0.55], [-S * 0.8, S * 0.3]],
        [[0, 0], [S * 0.25, -S * 0.3], [S * 0.2, -S * 0.7], [S * 0.05, -S * 1.0]]
      ];
      var branches = [
        [[-S * 0.28, -S * 0.26], [-S * 0.3, -S * 0.55], [-S * 0.45, -S * 0.75]],
        [[S * 0.45, S * 0.5], [S * 0.5, S * 0.75], [S * 0.62, S * 0.92]],
        [[-S * 0.15, S * 0.4], [S * 0.02, S * 0.62], [-S * 0.05, S * 0.95]],
        [[S * 0.25, -S * 0.3], [S * 0.55, -S * 0.42], [S * 0.8, -S * 0.36]]
      ];
      /* the pieces: each face cut into three from its middle */
      var F = cubeFaces(S), pieces = [], bits = [], puffs = [], lastKn = 0;
      for (var f = 0; f < 3; f++) {
        var P = F[f], mx = 0, my = 0;
        for (i = 0; i < 4; i++) { mx += P[i][0] / 4; my += P[i][1] / 4; }
        var cuts = [[P[0], P[1]], [P[1], P[2], P[3]], [P[3], P[0]]];
        for (i = 0; i < 3; i++) {
          var poly = [[mx, my]].concat(cuts[i]);
          if (i === 0) poly.push([(P[1][0] + P[2][0]) / 2, (P[1][1] + P[2][1]) / 2]);
          var pcx = 0, pcy = 0;
          for (var q = 0; q < poly.length; q++) { pcx += poly[q][0] / poly.length; pcy += poly[q][1] / poly.length; }
          var dl = Math.hypot(pcx, pcy) || 1;
          pieces.push({ f: f, pts: poly.map(function (p) { return [p[0] - pcx, p[1] - pcy]; }),
                        x: cx + pcx, y: cy + pcy - S * 0.05, a: 0,
                        vx: pcx / dl * (1.3 + ((f * 3 + i) % 3) * 0.45), vy: pcy / dl * 1.2 - 2.8 - (i % 2),
                        spin: ((f + i) % 2 ? 1 : -1) * (0.06 + ((f * 5 + i) % 3) * 0.04),
                        floor: cy + S * (0.9 + 0.5 * hh(f, i)), life: 1 });
        }
      }
      function spawn(n, kind, x, y, spread, up, seed) {
        for (var j = 0; j < n; j++) {
          var h1 = hh(seed, j), h2 = hh(seed + 1, j), h3 = hh(seed + 2, j);
          bits.push({ k: kind, x: x + (h1 - 0.5) * spread, y: y + (h2 - 0.5) * spread * 0.4,
                      vx: (h1 - 0.5) * (kind === 'snow' ? 3.4 : 4), vy: -up * (0.5 + h2),
                      r: kind === 'lump' ? 2.6 + h3 * 3 : kind === 'chip' ? 2.2 + h3 * 3 : 0.7 + h3 * 1.5,
                      a: h3 * 6, spin: (h2 - 0.5) * 0.5, f: j % 3,
                      floor: cy + S * (0.95 + 0.55 * h3), life: 1 });
        }
      }
      function fall(b, fade) {
        b.x += b.vx; b.y += b.vy; b.vy += 0.17; b.a += b.spin;
        if (b.y > b.floor && b.vy > 0) {                 // it lands, skips, and lies there melting away
          b.y = b.floor; b.vy = Math.abs(b.vy) > 1.2 ? -b.vy * 0.25 : 0; b.vx *= 0.5; b.spin *= 0.4; b.down = true;
        }
        if (b.down) b.life -= fade;
      }
      function shard(pts, f, alpha) {
        var g = c.createLinearGradient(-S * 0.4, -S * 0.4, S * 0.4, S * 0.4);
        g.addColorStop(0, CUBE_TONE[f][0]); g.addColorStop(1, CUBE_TONE[f][1]);
        c.globalAlpha = alpha * 0.92;
        c.fillStyle = g; polyPath(c, pts); c.fill();
        c.globalAlpha = alpha;
        c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.1; c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.8;   // the fracture shining across it
        c.beginPath(); c.moveTo(pts[0][0] * 0.6, pts[0][1] * 0.6); c.lineTo(pts[1][0] * 0.3, pts[1][1] * 0.3); c.stroke();
      }
      function drawBits() {
        for (var j = 0; j < bits.length; j++) {
          var b = bits[j];
          if (b.life <= 0) continue;
          c.save(); c.translate(b.x, b.y); c.rotate(b.a);
          if (b.k === 'chip') {
            shard([[-b.r, -b.r * 0.5], [b.r, -b.r * 0.2], [b.r * 0.1, b.r * 0.8]], b.f, b.life);
          } else if (b.k === 'lump') {
            c.globalAlpha = b.life;
            c.fillStyle = 'rgba(120,160,196,.6)';
            c.beginPath(); c.arc(b.r * 0.2, b.r * 0.3, b.r, 0, 6.2832); c.fill();
            c.fillStyle = '#ffffff';
            c.beginPath(); c.arc(0, 0, b.r, 0, 6.2832); c.arc(b.r * 0.7, -b.r * 0.2, b.r * 0.6, 0, 6.2832); c.fill();
          } else {
            c.globalAlpha = b.life;
            c.fillStyle = '#ffffff';
            c.beginPath(); c.arc(0, 0, b.r, 0, 6.2832); c.fill();
          }
          c.restore();
        }
        c.globalAlpha = 1;
      }
      /* a part takes longer: it flies into its place, and the sixth lights the whole */
      var T = 0, DUR = kind === 'part' ? ((info && info.part >= 6) ? 215 : 180) : 150, broke = false, raf = null;
      function knockAt(t) {                             // how hard the last knock still shakes it
        var j = 0;
        for (var n = 0; n < KNOCKS.length; n++) if (t >= KNOCKS[n]) j = n + 1;
        var since = j ? t - KNOCKS[j - 1] : 1;
        return { n: j, since: since, jolt: j ? Math.max(0, 1 - since * 18) * (0.6 + 0.4 * j) : 0 };
      }
      function crackLine(pts, grow) {
        var n = pts.length - 1, upto = grow * n;
        c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
        for (var pi = 1; pi <= n; pi++) {
          if (pi - 1 >= upto) break;
          var tt = Math.min(1, upto - (pi - 1));
          c.lineTo(pts[pi - 1][0] + (pts[pi][0] - pts[pi - 1][0]) * tt, pts[pi - 1][1] + (pts[pi][1] - pts[pi - 1][1]) * tt);
        }
      }
      function frame() {
        T++;
        var t = T / DUR;
        c.setTransform(k, 0, 0, k, 0, 0);
        c.clearRect(0, 0, size, size);

        if (t < BREAK) {                              /* struck, and struck again */
          var kn = knockAt(t), q = kn.n / KNOCKS.length;
          if (kn.n > lastKn) {                         /* each knock throws snow and chips off it */
            lastKn = kn.n;
            spawn(10 + kn.n * 4, 'snow', cx, cy - S * 0.75, S * 1.2, 2.6, kn.n * 10);
            spawn(kn.n + 1, 'chip', cx + (kn.n - 2) * S * 0.6, cy - S * 0.2, S * 0.4, 2.2, kn.n * 10 + 50);
            if (kn.n === 2) spawn(2, 'lump', cx - S * 0.35, cy - S * 0.3, S * 0.3, 1.2, 77);
          }
          var jx = Math.sin(T * 2.3) * kn.jolt * 5, jy = -kn.jolt * 6;
          var squash = 1 + kn.jolt * 0.12;
          var pulse = 0.5 + 0.5 * Math.sin(T * (0.15 + q * 0.4));
          var gl = c.createRadialGradient(cx, cy, 1, cx, cy, R * (1.2 + q));
          /* the light before it gives is the find's own turning light, not
             the prize's colour, which would give the answer away */
          var hueK = findHue(0.8 + (W ? W.t : 0) * 0.021);
          gl.addColorStop(0, 'rgba(' + hueK + ',' + (0.2 + 0.5 * q * pulse).toFixed(3) + ')');
          gl.addColorStop(1, 'rgba(' + hueK + ',0)');
          c.fillStyle = gl;
          c.beginPath(); c.arc(cx, cy, R * (1.2 + q), 0, 6.2832); c.fill();
          c.save(); c.translate(cx + jx, cy + jy); c.scale(squash, 2 - squash);
          drawFind(0, 0, { r: R, ph: 0.8 }, c);
          /* the cracks: each knock runs one more across, and they grow */
          c.translate(0, -S * 0.05);
          var grow = Math.min(1, kn.since * 22);
          var shown = Math.min(cracks.length, kn.n + (kn.n === 3 ? 1 : 0));
          for (i = 0; i < shown; i++) {
            var gi = (i >= kn.n - 1) ? grow : 1;
            c.shadowColor = 'rgba(' + hueK + ',1)'; c.shadowBlur = 5 + 10 * kn.jolt;
            c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 5;            // the plane of the split, catching light
            crackLine(cracks[i], gi); c.stroke();
            c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.5;
            crackLine(cracks[i], gi); c.stroke();
            if (gi >= 1 && i < kn.n - 1 + (kn.n === 3 ? 1 : 0)) { c.lineWidth = 1; crackLine(branches[i], 1); c.stroke(); }
            c.shadowBlur = 0;
          }
          c.restore();
          if (kn.jolt > 0.5) {                         /* a puff of frost knocked off it */
            c.fillStyle = 'rgba(255,255,255,' + ((kn.jolt - 0.5) * 1.0).toFixed(3) + ')';
            for (i = 0; i < 6; i++) {
              var fa = i * 1.05 + kn.n, fd = R * (1.1 + (1 - kn.jolt) * 0.8);
              c.beginPath(); c.arc(cx + Math.cos(fa) * fd, cy + Math.sin(fa) * fd * 0.8, 3 + (i % 3) * 1.5, 0, 6.2832); c.fill();
            }
          }
          for (i = 0; i < bits.length; i++) fall(bits[i], 0.03);
          drawBits();
        } else {                                      /* it gives */
          if (!broke) {
            broke = true; if (onBreak) onBreak();
            spawn(22, 'chip', cx, cy, S * 1.6, 4.2, 300);
            spawn(8, 'lump', cx, cy - S * 0.6, S * 1.2, 3.2, 400);
            spawn(56, 'snow', cx, cy - S * 0.3, S * 2.2, 4.4, 500);
            for (i = 0; i < 7; i++) puffs.push({ x: cx + (hh(i, 600) - 0.5) * S * 1.4, y: cy + (hh(i, 601) - 0.3) * S, r: S * 0.3, vr: 0.9 + hh(i, 602) * 0.8 });
          }
          var q2 = (t - BREAK) / (1 - BREAK);
          /* the flash */
          if (q2 < 0.12) {
            c.fillStyle = 'rgba(255,255,255,' + (0.8 * (1 - q2 / 0.12)).toFixed(3) + ')';
            c.fillRect(0, 0, size, size);
          }
          /* two rings of light running out from it, the second behind the
             first (1.3.4: more to the moment it gives) */
          for (var wv = 0; wv < 2; wv++) {
            var wq = q2 * 2.2 - wv * 0.18;
            if (wq <= 0 || wq >= 1) continue;
            c.strokeStyle = 'rgba(' + tone[2] + ',' + (0.85 * (1 - wq)).toFixed(3) + ')';
            c.lineWidth = 1 + 5 * (1 - wq);
            c.beginPath(); c.arc(cx, cy, R * (0.5 + wq * 2.4), 0, 6.2832); c.stroke();
            c.strokeStyle = 'rgba(255,255,255,' + (0.6 * (1 - wq)).toFixed(3) + ')'; c.lineWidth = 1;
            c.beginPath(); c.arc(cx, cy, R * (0.45 + wq * 2.4), 0, 6.2832); c.stroke();
          }
          /* rays turning behind it, softer now: the light let out */
          c.save(); c.translate(cx, cy); c.rotate(T * 0.02);
          var ra = Math.max(0, 0.42 * (1 - q2 * 0.7));
          for (i = 0; i < 12; i++) {
            c.rotate(6.2832 / 12);
            c.fillStyle = 'rgba(' + tone[2] + ',' + (ra * (i % 2 ? 0.5 : 1)).toFixed(3) + ')';
            c.beginPath(); c.moveTo(0, 0); c.lineTo(-R * 0.2, -size); c.lineTo(R * 0.2, -size); c.closePath(); c.fill();
          }
          c.restore();
          /* the powder it burst into, drifting out and thinning */
          for (i = 0; i < puffs.length; i++) {
            var pf = puffs[i]; pf.r += pf.vr; pf.vr *= 0.96; pf.y -= 0.15;
            var pa = Math.max(0, 0.55 * (1 - q2 * 1.3));
            if (pa <= 0) continue;
            var pfg = c.createRadialGradient(pf.x, pf.y, 0, pf.x, pf.y, pf.r);
            pfg.addColorStop(0, 'rgba(255,255,255,' + pa.toFixed(3) + ')'); pfg.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = pfg; c.beginPath(); c.arc(pf.x, pf.y, pf.r, 0, 6.2832); c.fill();
          }

          /* the block's own pieces, flung, falling, skipping on the ice and
             lying there, and the chips and the snow off its top with them */
          for (i = 0; i < pieces.length; i++) {
            var pc = pieces[i];
            fall(pc, 0.016);
            if (pc.life <= 0) continue;
            c.save(); c.translate(pc.x, pc.y); c.rotate(pc.a);
            shard(pc.pts, pc.f, Math.max(0, Math.min(1, pc.life)));
            c.restore();
          }
          c.globalAlpha = 1;
          for (i = 0; i < bits.length; i++) fall(bits[i], bits[i].k === 'snow' ? 0.035 : 0.018);
          drawBits();

          /* and what was inside, by what it is (prizeFx) */
          prizeFx(c, kind, info, Math.max(0, (T - BREAK * DUR) / 60), cx, cy, R * 0.92, tone[2]);
        }

        /* Everything fades out in a soft circle well inside the canvas. The
           glow, the rays and the burst all reached past its edges, and the
           canvas cut them off straight — a square of light behind the find. */
        c.setTransform(k, 0, 0, k, 0, 0);
        c.globalCompositeOperation = 'destination-in';
        var mask = c.createRadialGradient(cx, cy, size * 0.3, cx, cy, size * 0.5);
        mask.addColorStop(0, 'rgba(0,0,0,1)');
        mask.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = mask;
        c.fillRect(0, 0, size, size);
        c.globalCompositeOperation = 'source-over';

        if (T < DUR) raf = requestAnimationFrame(frame);
        else if (done) done();
      }
      frame();
      var stop = function () { if (raf != null) cancelAnimationFrame(raf); };
      /* A tap while it plays goes straight to what was inside (the owner,
         14 Dec 2026): it gives at once if it has not yet, the shards and
         the powder are swept away, and the last frame is drawn and handed
         back as if it had run its length. */
      stop.skip = function () {
        if (T >= DUR) return;
        if (raf != null) cancelAnimationFrame(raf);
        raf = null;
        if (!broke) { broke = true; if (onBreak) onBreak(); }
        for (i = 0; i < pieces.length; i++) pieces[i].life = 0;
        bits.length = 0; puffs.length = 0;
        T = DUR - 1; frame();
      };
      return stop;
    },
    /* One thing off the hill, painted into a little canvas for the How to
       play panel. It borrows the game's OWN painters rather than drawing
       the same objects a second time in a second style — change the bubble
       on the hill and the bubble in the panel changes with it. The module's
       canvas context and world are swapped out and put back, so nothing
       else in here knows it happened. */
    drawHint: function (cv, kind, size) {
      if (!cv || !cv.getContext || typeof BIOMES === 'undefined') return;
      CRE.EYE = null;
      size = size || 54;
      var k = Math.min(window.devicePixelRatio || 1, 2.5);
      cv.width = Math.round(size * k); cv.height = Math.round(size * k);
      cv.style.width = size + 'px'; cv.style.height = size + 'px';
      var keepCtx = ctx, keepW = W;
      ctx = cv.getContext('2d');
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      /* A still frame. The painters read W.t to breathe and there is no run
         behind a menu, so they are handed a world that is not moving. */
      if (!W) W = { t: 0, dist: 0, px: 0, speed: 0, objects: [], rows: [],
                    biome: 0, biomeT: 0 };
      try { paintHint(kind, size); } catch (e) { /* a missing icon is not a crash */ }
      ctx = keepCtx; W = keepW;
    },
    /* what the player's animal wears: { color, wear } or null (looks) */
    /* the skin the player's animal is in ('' its own coat) */
    setBoosts: function (o) { BOOST = o || {}; },
    /* every creature's level (1.3.14), from the save; a paused run keeps
       the levels it set out with, as with the upgrades */
    setLevels: function (o) { LV = o || {}; perkFor = null; },
    /* the medallion he rides with: { reach, goldReach } (medals.js), or none */
    setMedal: function (m) { MEDAL = m || null; perkFor = null; },
    /* a prize, drawn by what it is, for the gift's scene (ui.js) */
    prizeFx: function (c, kind, o, s, x, y, r, rgb) { prizeFx(c, kind, o, s, x, y, r, rgb); },
    _perk: function () { return perk(); },
    _skinId: function () { return skin ? skin.id : ''; },    // the creature the run is ridden on (tests)
    _boosts: function () { return BOOST; },
    _drawn: function () { return { n: renders, d: drawnD }; },
    drawKoi: function (c, x, y, r, t, v, bare) { drawKoi(c, x, y, r, t, v, bare); },
    setLook: function (alt) { CRE.PLAYER_ALT = ALT_PAINT[alt] ? alt : ''; },
    altIds: function () { return Object.keys(ALT_PAINT); },
    drawSkinPreview: function (cv, skinId, size, alt) {
      if (!cv || !cv.getContext || typeof SKINS === 'undefined') return;
      CRE.EYE = null;                                    // a portrait looks at you, open-eyed
      var k = Math.min(window.devicePixelRatio || 1, 2.5);
      size = size || 92;
      cv.width = Math.round(size * k); cv.height = Math.round(size * k);
      cv.style.width = size + 'px'; cv.style.height = size + 'px';
      var c = cv.getContext('2d');
      c.setTransform(k, 0, 0, k, 0, 0);
      c.clearRect(0, 0, size, size);
      c.lineJoin = 'round'; c.lineCap = 'round';
      c.save();
      c.translate(size / 2, size / 2 + size * 0.03);
      paintCreature(c, skinById(skinId),
                    { ang: 0, wag: 0, scale: size / 112, shield: -1, still: true, alt: alt || '' });
      c.restore();
    },
    /* stepping the world by hand, for tests and screenshots */
    _step: function (n) { for (var i = 0; i < n; i++) if (W) step(); },
    _render: function () { if (W) render(); },
    /* For the comic: a creature or any thing off the hill, painted at (x, y)
       and `size` across into any context — the game's own painters, so the
       pages look like the hill. opts: skin, ang, eye (as EYE), gait, t. */
    comicDraw: function (c, kind, x, y, size, opts) {
      opts = opts || {};
      var keepCtx = ctx, keepW = W, keepEye = CRE.EYE;
      if (!W || opts.t !== undefined)
        W = { t: opts.t || 0, dist: 0, px: 0, speed: 0, objects: [], rows: [], biome: 0, biomeT: 0 };
      try {
        if (kind === 'creature') {
          if (!comicPic(c, x, y, size, opts)) {
            CRE.EYE = opts.eye || null;
            CRE.DETAIL = size >= 200;
            c.save(); c.translate(x, y); c.rotate(opts.ang || 0);
            paintCreature(c, skinById(opts.skin || 'snowcap'),
                          { ang: 0, wag: 0, scale: size / 112, shield: -1, still: !opts.gait, gait: opts.gait || 0,
                            noShadow: !!opts.noShadow, held: opts.held, sunTurn: -(opts.ang || 0) });
            c.restore();
          }
        } else if (kind === 'ramp' || kind === 'arc') {
          /* the hill's own ramp and gate, at a width the panel asks for */
          ctx = c;
          if (kind === 'ramp') drawRamp(x, y, { w: opts.w || size, kind: opts.kind, d: 0, x: 0 }, BIOMES[0], 'page');
          else drawGate(x, y, { w: Math.max(20, (opts.w || size) - PR * 1.9), d: 0, passed: false, scored: !!opts.lit });
        } else {
          ctx = c;
          ctx.save(); ctx.translate(x - size / 2, y - size / 2);
          paintHint(kind, size);
          ctx.restore();
        }
      } catch (e) { /* a missing picture is not a crash */ }
      ctx = keepCtx; W = keepW; CRE.EYE = keepEye; CRE.DETAIL = false;
    },
    /* the comic's pictures of its animals, let go when the comic closes */
    comicForget: function () { CRE.CPICS = {}; CRE.CPIC_PX = 0; },
    /* paint a creature into any context, for tests and portraits */
    _paint: function (c, skinId, opts) {
      var kd = CRE.DETAIL; CRE.DETAIL = !!(opts && opts.detail);
      try { paintCreature(c, skinById(skinId), opts); } finally { CRE.DETAIL = kd; }
    },
    _screen: function (x, d) { return { x: scrX(x), y: scrY(d) }; },
    _chuteAt: chuteAt,
    /* The spine's half-width, so a test measures the two ways past a fork
       off the same curve the game collides against. */
    _nunHalf: nunHalf,
    /* where the readout last put things, for a test to watch it hold still */
    _hud: function () { return hudLayout; },
    _turnRate: function () { return W ? turnRate() : TURN; },
    _seeing: function () { return !!(W && seeing()); },
    /* for perkplay.js: whether a geyser is up right now (the monkey's
       perk keeps it up longer), and the perk the engine is riding with
       (a skin worn over a creature must leave it the creature's own) */
    _geyserUp: function (o) { return !!(W && geyserUp(o)); },
    _perk: function () { return perk(); },
    _look: function () { return CRE.PLAYER_ALT; },
    _eye: function (e) { if (e !== undefined) CRE.EYE = e; return CRE.EYE; },
    _snow: function () { return W ? freerideSnow() : 0; },
    /* Exposed so a test can walk the whole crossfade: a field the blender
       forgets turns into "rgb(undefined,...)", which canvas ignores without
       a word. */
    _buildPal: function () { return buildPal(); },
    _consts: function () { return { CHUTE: CHUTE, PR: PR, LOOK: LOOK, RAMP_LEAD: RAMP_LEAD,
                                    AV_CHASE: AV_CHASE, AV_CHASE_GAP: AV_CHASE_GAP, AV_CHASE_MIN: AV_CHASE_MIN, AV_AFTER: AV_AFTER,
                                    ROLL_V: ROLL_V, ROLL_R: ROLL_R, ROLL_CLEAR: ROLL_CLEAR, ROLL_EVERY: ROLL_EVERY, ROLL_FROM: ROLL_FROM, RAZOR_GAP: RAZOR_GAP,
                                    PLAYER_Y: PLAYER_Y, VIEW_W: VIEW_W, VIEW_H: VIEW_H,
                                    SPEED_MAX: SPEED_MAX, HARD_OVER: HARD_OVER,
                                    ROW_GAP0: ROW_GAP0, ROW_GAP1: ROW_GAP1,
                                    DRIFT: DRIFT, TURN: TURN,
                                    reach: reachBetweenRows() }; },
    _wallAt: function (d, side) { return wallAt(d, side); },
    /* the Thaw's sun on a canvas of its own (the event page) */
    drawSun: function (canvas, size) {
      var dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(size * dpr); canvas.height = Math.round(size * dpr);
      canvas.style.width = size + 'px'; canvas.style.height = size + 'px';
      var g = canvas.getContext('2d'); if (!g) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, size, size);
      g.translate(size / 2, size / 2); paintSunRays(g, size * 0.46); paintSunFace(g, size * 0.46);
    },
    sunPic: function () { return sunPic('all'); },
    /* an event's gift on a canvas of its own (the event page, the HUD's) */
    drawGift: function (canvas, size, v, flip, shape) {
      var dpr = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(size * dpr); canvas.height = Math.round(size * dpr);
      canvas.style.width = size + 'px'; canvas.style.height = size + 'px';
      var g = canvas.getContext('2d'); if (!g) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, size, size);
      return paintGiftIcon(g, size, v || 0, flip);
    }
  };
})();
