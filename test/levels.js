/* ===========================================================
   levels.js — every creature grows, ten levels (1.3.14)
   -----------------------------------------------------------
   The owner (14 Dec 2026): "putem face cumva upgrade pentru fiecare
   creatura?", ten levels, and "upgrade-urile intradevar sa fie simtite".
   Level 1 is the creature exactly as it was; every level after changes a
   number, only ever the generous way; the price of the nine steps is
   about 60% of the creature's own; and the engine really rides the level
   it is given: each creature's thing checked at level 10 against level 1
   on the same moment (as perks.js checks each against Snowcap).
   =========================================================== */
var H = require('./harness.js'); var G = global.Game;
var fail = 0;
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }

var K = (H.setSeed(1), G.start(0, {}), G._consts()); G.stop();
var PR = K.PR;

/* which way is generous, for every key that grows */
var WAY = {
  fishPay: 1, reach: 1, comboKeep: 1, comboEvery: -1, goldRate: 1, goldReach: 1, dailyStar: 1,
  bogScore: 1, grace: 1, shieldBack: 1, shieldAfter: -1, clockGain: 1, slowRamp: -1, closeBonus: 1,
  closeWide: 1, shoal: 1, sightRows: 1, sightAlpha: 1, gateBonus: 1, gateWide: 1, rampWide: 1,
  grip: 1, slim: -1, comboStart: 1, rampBoost: 1, soarLen: 1, avSlow: -1, findRate: 1,
  geyserLong: 1, geyserWide: 1, glideLen: 1, spanWide: 1, smashMore: 1,
  rampShare: 1, spanShare: 1, comboFloor: 1, startShield: 1, geyserMore: 1, spineGlide: 1,
  smashTree: 1, sightFish: 1, crevMore: 1, geyserFar: 1, graze: 1
};
/* what a key new with the levels is at level 1: nothing yet */
var NEUTRAL = { fishPay: 1, goldReach: 1, comboEvery: 10, bogScore: 0, grace: 1, shieldBack: 0,
                shieldAfter: 0, sightRows: 3, sightAlpha: 0.42, soarLen: 180, glideLen: 1, smashMore: 0,
                spineGlide: 0, smashTree: 0, sightFish: 0, graze: 0 };

console.log('A. level 1 is the creature as it was, and every level after is more');
SKINS.forEach(function (S) {
  var L = LEVELS[S.id];
  ok(!!L, S.id + ': has levels');
  if (!L) return;
  var p1 = perkAt(S.id, 1), base = S.perk || {}, same = true, why = [];
  Object.keys(base).forEach(function (k) { if (p1[k] !== base[k]) { same = false; why.push(k); } });
  Object.keys(L).forEach(function (k) {
    if (!(k in base) && p1[k] !== NEUTRAL[k]) { same = false; why.push(k + '=' + p1[k]); }
    if (!WAY[k]) { same = false; why.push(k + ' has no direction'); }
  });
  var flat = [], wrong = [];
  for (var lv = 2; lv <= LV_MAX; lv++) {
    var a = perkAt(S.id, lv - 1), b = perkAt(S.id, lv), moved = false;
    Object.keys(L).forEach(function (k) {
      if (a[k] === b[k]) return;
      moved = true;
      /* the bubble's way back says how far only once it comes back at all */
      if (k === 'shieldAfter' && !a.shieldBack) return;
      if ((b[k] - a[k]) * WAY[k] < 0) wrong.push(k + ' at ' + lv);
    });
    if (!moved) flat.push(lv);
  }
  ok(same && !flat.length && !wrong.length,
     S.id + ': level 1 as before' + (why.length ? ' (NOT: ' + why.join(', ') + ')' : '') +
     ', every level changes something' + (flat.length ? ' (NOT at ' + flat.join(', ') + ')' : '') +
     ', the generous way' + (wrong.length ? ' (NOT: ' + wrong.join(', ') + ')' : ''));
});

console.log('\nB. the price: nine steps, each dearer, about 60% of the creature');
SKINS.forEach(function (S) {
  var c = [], tot = 0, up = true;
  for (var lv = 2; lv <= LV_MAX; lv++) { c.push(lvCost(S.id, lv)); tot += lvCost(S.id, lv); }
  for (var i = 1; i < c.length; i++) if (c[i] < c[i - 1]) up = false;
  var base = LV_BASE[S.id] || S.price;
  ok(up && c[0] >= 300 && (base < 8400 || Math.abs(tot - base * 0.6) <= base * 0.02),   // (below 8400 the 300 floor is what counts)
     S.id + ': ' + c.join(' ') + ' = ' + tot + ' fish (its price ' + base + ')');
});
/* The price rules for a new creature (CLAUDE.md, "A new creature: its price,
   its levels and the bot"; the owner, 16 Dec 2026: every creature added from
   now on follows the price audit and the levels). What a test can hold: */
console.log('\nB2. the shop\'s ladder: a newer creature is never cheaper');
var FISHC = SKINS.filter(function (S) { return S.currency === 'fish' && S.price > 0; });
var steps = [], down = [], shrink = [];
for (var fi = 1; fi < FISHC.length; fi++) {
  var st = FISHC[fi].price - FISHC[fi - 1].price;
  if (st <= 0) down.push(FISHC[fi].id);
  /* past the first five (the start, kept as it was: row 238) the steps
     between one creature and the next never get smaller */
  if (fi >= 6 && st < steps[steps.length - 1]) shrink.push(FISHC[fi].id + ' (' + st + ' after ' + steps[steps.length - 1] + ')');
  steps.push(st);
}
ok(!down.length && !shrink.length,
   'fish creatures in shop order cost more each, the steps never shrinking past the first five' +
   (down.length ? ' (NOT dearer: ' + down.join(', ') + ')' : '') + (shrink.length ? ' (step shrank: ' + shrink.join(', ') + ')' : '') +
   ': the last ' + FISHC[FISHC.length - 1].id + ' ' + FISHC[FISHC.length - 1].price + ', a next one ' +
   (FISHC[FISHC.length - 1].price + steps[steps.length - 1]) + ' or more');
var free = SKINS.filter(function (S) { return !(S.price > 0) && !LV_BASE[S.id]; }).map(function (S) { return S.id; });
ok(!free.length, 'a creature that is not bought for fish (trophy, event) has its levels priced from LV_BASE' +
   (free.length ? ' (NOT: ' + free.join(', ') + ')' : ''));
/* a creature's first skin: golden fish, dearer than the first skin of every
   fish creature that costs less (the newest creatures' skins the dearest) */
var firstAlt = {};
ALT_SKINS.forEach(function (a) { if (!firstAlt[a.of]) firstAlt[a.of] = a; });
var notGold = ALT_SKINS.filter(function (a) { return a.currency !== 'gold'; }).map(function (a) { return a.id; });
var badAlt = [];
FISHC.forEach(function (A) { FISHC.forEach(function (B) {
  var a = firstAlt[A.id], b = firstAlt[B.id];
  if (a && b && A.price < B.price && a.price >= b.price) badAlt.push(b.id + ' ' + b.price + ' not above ' + a.id + ' ' + a.price);
}); });
ok(!notGold.length && !badAlt.length, 'every skin costs golden fish, a dearer creature\'s skin dearer' +
   (notGold.length ? ' (NOT golden: ' + notGold.join(', ') + ')' : '') + (badAlt.length ? ' (NOT: ' + badAlt.join('; ') + ')' : ''));

ok(lvOf({ lv: { mitten: 7 } }, 'mitten') === 7 && lvOf({}, 'mitten') === 1 && lvOf({ lv: { mitten: 99 } }, 'mitten') === LV_MAX &&
   lvOf({ lv: { mitten: 'x' } }, 'mitten') === 1, 'a level from a save: 1 when there is none or it is nonsense, never past 10');

/* ---- the engine rides the level it is given ---- */
function clean(id, lv, opts, seed) {
  var o = {}; if (lv) o[id] = lv;
  G.setLevels(o);
  H.setSeed(seed || 5);
  G.start(0, {}, id, null, 0, opts);
  for (var f = 0; f < 30; f++) {
    var W = G.debug(); W.objects = []; W.px = G._chuteAt(W.dist); W.vx = 0; H.frames(1);
  }
  W = G.debug(); W.objects = [];
  W.nextRowD = 1e12;
  return W;
}
function hold(n) {
  var x0 = G.debug().px;
  for (var f = 0; f < n; f++) { var w = G.debug(); if (!w) return; w.px = x0; w.vx = 0; H.frames(1); }
}
function done() { G.stop(); G.setLevels({}); }

console.log('\nC. the engine takes the level');
G.setLevels({ mitten: 10 }); H.setSeed(5); G.start(0, {}, 'mitten', null, 0);
var r10 = G._perk().reach; G.stop();
G.setLevels({}); H.setSeed(5); G.start(0, {}, 'mitten', null, 0);
var r1 = G._perk().reach; G.stop();
ok(r10 === 2.8 && r1 === 2.1, 'Mitten\'s reach: ' + r1 + ' at level 1, ' + r10 + ' at level 10');

console.log('\nD. each creature\'s own thing, level 10 against level 1');
function grab(id, lv, type, far) {
  var W = clean(id, lv);
  W.objects.push({ t: type, x: W.px + (15 + PR) * far, d: W.dist + 12, r: 15, got: false, ph: 0 });
  hold(20);
  var D = G.debug(), n = type === 'gold' ? D.gold : D.fish; done(); return n;
}
ok(grab('mitten', 10, 'fish', 2.5) === 1 && grab('mitten', 1, 'fish', 2.5) === 0,
   'mitten: a fish 2.5x out is hers at level 10, not at level 1');
ok(grab('seal', 10, 'gold', 1.35) === 1 && grab('seal', 1, 'gold', 1.35) === 0,
   'seal: a golden fish 1.35x out comes to her at level 10, not at level 1');
ok(grab('mitten', 10, 'gold', 1.25) === 1 && grab('mitten', 4, 'gold', 1.25) === 0 && grab('mitten', 10, 'gold', 1.4) === 0,
   'mitten: a golden fish 1.25x out comes to her at level 10, not at level 4, and 1.4x out never (Seal\'s is 1.4x)');
ok(grab('aurora', 10, 'fish', 2.2) === 1 && grab('aurora', 1, 'fish', 2.2) === 0,
   'aurora: a fish 2.2x out is hers at level 10, not at level 1');

function tokens(lv) { var W = clean('puffin', lv); var n = W.comboKeep; done(); return n; }
ok(tokens(1) === 1 && tokens(5) === 2 && tokens(10) === 3, 'puffin: forgives ' + tokens(1) + ', ' + tokens(5) + ' and ' + tokens(10) + ' misses at levels 1, 5 and 10');
function misses(lv) {
  var W = clean('puffin', lv); W.combo = 7;
  for (var i = 0; i < 3; i++) W.objects.push({ t: 'fish', x: W.px + 200, d: W.dist + 10 + i * 40, r: 15, got: false, ph: 0 });
  hold(60); var c = G.debug().combo; done(); return c;
}
ok(misses(10) === 7 && misses(1) === 0, 'and three missed fish in a row keep her combo at level 10 (' + misses(10) + '), not at level 1 (' + misses(1) + ')');

function bog(lv) {
  var W = clean('muskox', lv); W.objects.push({ t: 'drift', x: W.px, d: W.dist + 40, r: 70, ph: 0 });
  var s0 = W.score; hold(40); var D = G.debug(), g = D.score - s0, n = D.lvGain; done(); return [g, n];
}
var b10 = bog(10), b1 = bog(1);
ok(b10[1] === 45 && b1[1] === 0 && b10[0] > b1[0], 'muskox: a drift ridden through pays ' + b10[1] + ' points at level 10, none at level 1');

function bubble(lv) {
  var W = clean('bubbles', lv);
  W.invuln = 0; W.grace = 0;
  W.objects.push({ t: 'rock', x: W.px, d: W.dist + 20, r: 30, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
  hold(30);
  var D = G.debug(), inv = D.invuln, s1 = D.shield;
  for (var f = 0; f < 3000 && G.debug() && G.debug().shield === 0; f++) { var w = G.debug(); w.objects = []; hold(1); }
  D = G.debug(); var back = D ? D.shield : -1, at = D ? D.dist : 0;
  done(); return { inv: inv, s1: s1, back: back };
}
var u1 = bubble(1), u5 = bubble(5), u10 = bubble(10);
ok(u1.s1 === 0 && u1.back === 0 && u5.back === 1 && u10.back === 1,
   'bubbles: burst, the bubble grows back at level 5 and 10, never at level 1 (' + [u1.back, u5.back, u10.back].join(', ') + ')');
ok(u10.inv > u1.inv + 50, 'and the moment of safety after it is longer: ' + u10.inv + ' frames against ' + u1.inv);

function clock(lv) {
  var W = clean('otter', lv, { mode: 'rush' });
  W.objects.push({ t: 'clock', x: W.px, d: W.dist + 15, r: 27, got: false, ph: 0 });
  var t0 = W.timeT; hold(10); var g = G.debug().timeT - t0; done(); return g;
}
var c10 = clock(10), c1 = clock(1);
ok(c10 >= c1 * 1.45, 'otter: a time bubble gives ' + (c10 / 60).toFixed(1) + ' s at level 10, ' + (c1 / 60).toFixed(1) + ' s at level 1');

ok(dailyStarPay('lemming', 3, true, 10) === 225 && dailyStarPay('lemming', 3, true, 1) === 75,
   'lemming: three stars pay ' + dailyStarPay('lemming', 3, true, 10) + ' at level 10, ' + dailyStarPay('lemming', 3, true, 1) + ' at level 1');

function soar(lv) {
  var W = clean('dragon', lv);
  W.soarNext = W.dist + 20;                          // the next thousand metres, now
  var top = 0;
  for (var f = 0; f < 600; f++) {
    var w = G.debug(); if (!w || w.state !== 'run') break;
    w.objects = [];
    H.frames(1);
    if (G.debug() && G.debug().soarT > top) top = G.debug().soarT;
    if (top && G.debug().soarT === 0) break;
  }
  done(); return top;
}
var s10 = soar(10), s1 = soar(1);
ok(s10 >= 295 && s1 >= 175 && s1 <= 180, 'dragon: in the air ' + (s10 / 60).toFixed(1) + ' s at level 10, ' + (s1 / 60).toFixed(1) + ' s at level 1');

console.log('\n' + (fail ? fail + ' FAILURE(S)' : 'level checks passed'));
process.exit(fail ? 1 : 0);
