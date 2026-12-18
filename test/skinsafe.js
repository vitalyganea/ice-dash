/* ===========================================================
   skinsafe.js — a perk may only ever be generous
   -----------------------------------------------------------
   The spawner proves every opening reachable using the biome's grip and
   the run's top speed. A perk that made turning worse, the penguin
   wider or the hill faster would silently create rows nobody can make.
   This enforces that as a rule rather than a comment: new perks must be
   declared here, and the scaling ones must point the generous way.
   =========================================================== */
var H = require('./harness.js'); var G = global.Game;
var fail = 0;
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }

/* key -> how it is allowed to move. 'up' means a multiplier that must be
   >= 1; 'flag' means a plain on/off that cannot take anything away. */
/* 'up' may only ever be >= 1, 'down' only ever <= 1, 'flag' is a switch.
   Every perk has to be in here: the whole rule of the catalogue is that a
   perk may only make the hill more forgiving, and a perk nobody declared
   is a perk nobody checked the direction of. */
var ALLOWED = { reach: 'up', shoal: 'up',
                /* a count of bubbles at the start (the orca two from level 5, 1.3.16) */
                startShield: 'more',
                goldRate: 'up', gateBonus: 'up', fogRelief: 'up', grip: 'up',
                rampBoost: 'up', gateWide: 'up', rampWide: 'up',
                foresight: 'flag',
                /* the newest six: each only ever adds, or forgives */
                comboKeep: 'more', bogImmune: 'flag', clockGain: 'up',
                closeBonus: 'up', closeWide: 'up', dailyStar: 'up', comboStart: 'up',
                /* the ramp is GENTLER, so smaller is the generous way */
                slowRamp: 'down',
                /* shrinks his hitbox, so smaller is the generous way */
                slim: 'down',
                /* the dragon's flight: over everything, and down in grace */
                soar: 'flag',
                /* 1.3.8: the polar bear's wider span, the snow monkey's
                   geysers (longer up, wider catch), the wolverine's finds
                   and the raven's glide over a crevasse all only add; the
                   husky's avalanche is SLOWER, so smaller is the generous way */
                spanWide: 'up', geyserLong: 'up', geyserWide: 'up', findRate: 'up', glide: 'flag',
                avSlow: 'down',
                /* the woolly mammoth breaks a boulder instead of crashing on
                   it: only ever one crash fewer */
                smash: 'flag',
                /* the levels (1.3.14, skins.js LEVELS): what grows, each only
                   ever more generous level by level. 'more' a count that may
                   only grow (0 = none), 'fewer' a count that may only shrink
                   and stays above 0 (Puffin's catches to win a miss back),
                   'look' a share of how strongly something is shown */
                fishPay: 'up', goldReach: 'up', comboEvery: 'fewer', bogScore: 'more',
                grace: 'up', shieldBack: 'more', shieldAfter: 'more', sightRows: 'more',
                sightAlpha: 'look', soarLen: 'more', glideLen: 'up', smashMore: 'more',
                /* 1.3.16, the nine made to be felt: 'share' a share of the
                   hill's crevasses or rows, in (0, 1], that may only grow.
                   The narwhal's ramps and the bear's spans take a crevasse
                   from the other kind of crossing: each is his own better
                   one (perks.js measures both). The emperor's combo kept
                   after a miss, the raven's glides over the spine a minute,
                   the share of pines the mammoth breaks, the owl's fish
                   shown: each only ever adds. */
                rampShare: 'share', spanShare: 'share', geyserMore: 'share',
                /* more of the narwhal's and the bear's rows are crevasses
                   (their own crossing waits there) */
                crevMore: 'share',
                /* the snow monkey's throw off a geyser runs further */
                geyserFar: 'up',
                /* the reindeer glances off the edge of a pine or a boulder */
                graze: 'more',
                comboFloor: 'more', spineGlide: 'more', smashTree: 'more', sightFish: 'more',
                /* the arctic fox (1.3.16): time slows round him just before a
                   crash (slower is always safe: every row is proved at the
                   hill's own pace); the moment deeper, and back sooner */
                reflex: 'flag', reflexSlow: 'down', reflexEvery: 'fewer',
                /* the pika (1.3.19): more of the first fish pay three */
                tripleFirst: 'more' };
/* how the levels' perks move, from one level to the next */
var GROWS = { up: 1, more: 1, share: 1, down: -1, fewer: -1 };

console.log('A. every perk is declared and points the generous way');
SKINS.forEach(function (sk) {
  var keys = Object.keys(sk.perk || {});
  keys.forEach(function (k) {
    var rule = ALLOWED[k];
    ok(!!rule, sk.id + ': "' + k + '" is a declared perk' +
       (rule ? '' : ' — add it to ALLOWED and say which way it may move'));
    if (rule === 'up') ok(sk.perk[k] >= 1,
      sk.id + ': ' + k + ' = ' + sk.perk[k] + ' is generous (>= 1)');
    if (rule === 'share') ok(sk.perk[k] > 0 && sk.perk[k] <= 1,
      sk.id + ': ' + k + ' = ' + sk.perk[k] + ' is a share (0 < x <= 1)');
    if (rule === 'down') ok(sk.perk[k] <= 1 && sk.perk[k] > 0,
      sk.id + ': ' + k + ' = ' + sk.perk[k] + ' is generous (0 < x <= 1)');
  });
  if (!keys.length) ok(true, sk.id + ': no perk');
});

console.log('\nA2. at every level, the same, and each level at least as generous as the one before');
SKINS.forEach(function (sk) {
  if (!LEVELS[sk.id]) { ok(true, sk.id + ': no levels'); return; }
  var bad = [], prev = null, keys = {};
  for (var lv = 1; lv <= LV_MAX; lv++) {
    var p = perkAt(sk.id, lv);
    Object.keys(p).forEach(function (k) {
      keys[k] = 1;
      var rule = ALLOWED[k], v = p[k];
      if (!rule) { bad.push('L' + lv + ' ' + k + ' undeclared'); return; }
      if (rule === 'up' && !(v >= 1)) bad.push('L' + lv + ' ' + k + '=' + v + ' under 1');
      if (rule === 'down' && !(v <= 1 && v > 0)) bad.push('L' + lv + ' ' + k + '=' + v + ' not in (0, 1]');
      if (rule === 'more' && !(v >= 0)) bad.push('L' + lv + ' ' + k + '=' + v + ' under 0');
      if (rule === 'fewer' && !(v > 0)) bad.push('L' + lv + ' ' + k + '=' + v + ' not above 0');
      if ((rule === 'look' || rule === 'share') && !(v > 0 && v <= 1)) bad.push('L' + lv + ' ' + k + '=' + v + ' not in (0, 1]');
      /* Bubbles' regrowth distance shrinks once it exists: 0 is "never" */
      var was = prev ? prev[k] : undefined, way = GROWS[rule];
      if (k === 'shieldAfter') way = was ? -1 : 0;
      if (prev && way && was !== undefined && (v - was) * way < 0) bad.push('L' + lv + ' ' + k + ' ' + was + '->' + v + ' the wrong way');
    });
    prev = p;
  }
  ok(!bad.length, sk.id + ': ' + Object.keys(keys).join(', ') + ' generous at every level' + (bad.length ? ' — ' + bad.join('; ') : ''));
});

console.log('\nB. no skin can make an opening unreachable');
var K0 = (H.setSeed(1), G.start(0, {}), G._consts()); G.stop();
var DRIFT = K0.DRIFT, TURN = K0.TURN;

function nextRow(W) {
  for (var i = 0; i < W.rows.length; i++)
    if (W.rows[i].d > W.dist + 30) return W.rows[i];
  return null;
}
function steer(W) {
  var r = nextRow(W); if (!r) return;
  var t = G._chuteAt(r.d) + r.gap;
  var fr = Math.max(1, Math.round((r.d - W.dist) / W.speed));
  /* Steer with the rate the game is really using, perk included — the
     bare constant made a sharper-turning skin look worse than none. */
  function m(d) { var x = W.px, v = W.vx;
    for (var k = 0; k < fr; k++) { v += (d * DRIFT * W.speed - v) * G._turnRate(); x += v; }
    return Math.abs(x - t); }
  if (m(-W.dir) < m(W.dir) - 6) G.tap();
}
function achievable(step, speed, grip) {
  var fr = Math.max(1, Math.floor(step / speed));
  var t = TURN * grip, x = 0, vx = -DRIFT * speed;
  for (var k = 0; k < fr; k++) { vx += (DRIFT * speed - vx) * t; x += vx; }
  return x;
}

/* each creature as bought, and at level 10 those whose levels touch how he
   moves or how the hill is laid */
var MOVE = { grip: 1, slim: 1, slowRamp: 1, rampBoost: 1, rampWide: 1, avSlow: 1, spanWide: 1, glideLen: 1,
             soarLen: 1, geyserLong: 1, geyserWide: 1, gateWide: 1, closeWide: 1, reflexSlow: 1 };
var RUNS = [];
SKINS.forEach(function (sk) {
  RUNS.push({ sk: sk, lv: 1 });
  if (LEVELS[sk.id] && Object.keys(LEVELS[sk.id]).some(function (k) { return MOVE[k]; })) RUNS.push({ sk: sk, lv: LV_MAX });
});
RUNS.forEach(function (run) {
  var sk = run.sk, pairs = 0, bad = 0, over = 0, tight = 1e9;
  var lvs = {}; if (run.lv > 1) lvs[sk.id] = run.lv;
  G.setLevels(lvs);
  [7, 555, 90210].forEach(function (seed) {
    H.setSeed(seed); G.start(0, {}, sk.id);
    var rows = [], byD = {};
    for (var f = 0; f < 5000; f++) {
      var W = G.debug(); if (!W || W.state !== 'run') break;
      steer(W); H.frames(1);
      W = G.debug(); if (!W || W.state !== 'run') break;
      for (var i = 0; i < W.rows.length; i++) {
        var r = W.rows[i];
        /* on a bend (r.at, 12 Dec 2026) the run moves under him between
           rows, less what it carries him: where the opening really is,
           and the carry there, are kept as it is laid */
        if (!byD[r.d]) { var pr = W.rows[i - 1];
                         byD[r.d] = { d: r.d, gap: r.gap, reach: r.reach, crossed: false, bend: r.at !== undefined && !!pr,
                                      wx: G._chuteAt(r.d) + r.gap, cy: pr ? G._carryBy(pr.d, r.d, pr.gap, r.gap) : 0 };
                         rows.push(byD[r.d]); }
        var rec = byD[r.d];
        if (!rec.crossed && W.dist >= r.d) {
          rec.crossed = true;
          rec.grip = BIOMES[W.biome % BIOMES.length].grip;
          rec.speed = W.speed;
        }
      }
    }
    G.stop();
    rows.sort(function (a, b) { return a.d - b.d; });
    for (var j = 1; j < rows.length; j++) {
      var a = rows[j - 1], b = rows[j];
      if (!a.crossed || !b.crossed) continue;
      var need = b.bend ? Math.abs(b.wx - a.wx - b.cy) : Math.abs(b.gap - a.gap);
      var can = achievable(b.d - a.d, Math.max(a.speed, b.speed), Math.min(a.grip, b.grip));
      pairs++;
      if (need > can) bad++;
      if (b.reach > can) over = Math.max(over, b.reach - can);
      tight = Math.min(tight, can - need);
    }
  });
  G.setLevels({});
  ok(bad === 0 && over === 0,
     (sk.id + (run.lv > 1 ? ' L' + run.lv : '')).padEnd(12) + ' ' + pairs + ' pairs, ' + bad + ' impossible, ' +
     over.toFixed(1) + 'px overreach, tightest ' + tight.toFixed(1) + 'px');
});

console.log('\n' + (fail ? fail + ' FAILURE(S)' : 'skin safety checks passed'));
process.exit(fail ? 1 : 0);
