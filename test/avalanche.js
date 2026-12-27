/* ===========================================================
   avalanche.js — the open hill with the snow coming down behind
   -----------------------------------------------------------
   A lead to start with, snow a fixed share faster than a clean rider,
   crystal rings that knock it back, crashes that cost lead instead of the
   run. It must close in, pay out for rings, charge for crashes without
   ending the run or touching a spare life, end when the snow arrives —
   and it must END: a ring is worth less as the hill hardens, so even a
   rider who takes every one is caught eventually.
   Freeride must not change at all: Avalanche rolls no dice of its own.
   =========================================================== */
var H = require('./harness.js'); var G = global.Game;
var fail = 0;
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }

var K = (H.setSeed(1), G.start(0, {}), G._consts()); G.stop();
var DRIFT = K.DRIFT;

function nextRow(W) {
  for (var i = 0; i < W.rows.length; i++)
    if (W.rows[i].d > W.dist + 30) return W.rows[i];
  return null;
}
function steer(W) {
  var r = nextRow(W); if (!r) return;
  var t = G._chuteAt(r.d) + r.gap;
  var fr = Math.max(1, Math.round((r.d - W.dist) / W.speed));
  var tr = G._turnRate();
  function m(d) { var x = W.px, v = W.vx;
    for (var k = 0; k < fr; k++) { v += (d * DRIFT * W.speed - v) * tr; x += v; }
    return Math.abs(x - t); }
  if (m(-W.dir) < m(W.dir) - 6) G.tap();
}
/* Clear the hill just ahead, so a check about the snow is not ended early
   by a boulder the simple steering above happened to miss. */
/* past the chase of the first 500 m and the breath after it: the rules of
   the rest of the run (the lead a crash or deep snow costs, being caught) */
function pastChase() {
  var W = G.debug(); W.dist = K.AV_CHASE + 2000; W.nextRowD = W.dist + 100; H.frames(1); clearAhead(G.debug());
}
function clearAhead(W) {
  for (var i = W.objects.length - 1; i >= 0; i--) {
    var o = W.objects[i];
    if (o.t === 'rock' || o.t === 'tree' || o.t === 'crevasse' || o.t === 'ramp' ||
        o.t === 'geyser' || o.t === 'nunatak' || o.t === 'drift' || o.t === 'gate')
      W.objects.splice(i, 1);
  }
}

/* ---- A. the snow closes in ---------------------------------- */
console.log('A. a lead to start with, and the snow closing it');
H.setSeed(7);
G.start(0, {}, 'snowcap', null, 2, { mode: 'avalanche' });
var W = G.debug();
var g0 = W.avGap;
/* 1.3.5 (the owner, 23 Nov 2026): the snow in sight from the start, just
   inside the bottom of the screen, and a little slower than him at first */
ok(W.mode === 'avalanche' && g0 >= 80 && g0 <= K.VIEW_H - K.PLAYER_Y,
   'starts with the snow in sight, just behind him (' + Math.round(g0 / 8) + ' m, the screen shows ' + Math.round((K.VIEW_H - K.PLAYER_Y) / 8) + ' m behind)');
/* 1.3.16 (the owner, 15 Dec 2026, "goană de la start"): for the first
   500 m it closes in to ride at his heels, and cannot catch him */
for (var f = 0; f < 300; f++) { clearAhead(G.debug()); H.frames(1); }
W = G.debug();
ok(W.state === 'run' && Math.abs(W.avGap - K.AV_CHASE_GAP) < Math.max(32, Math.abs(g0 - K.AV_CHASE_GAP) * 0.5),
   'five seconds of clean riding: it rides at his heels, ' + Math.round(K.AV_CHASE_GAP / 8) + ' m behind (' + Math.round(g0 / 8) + ' -> ' + Math.round(W.avGap / 8) + ' m)');
var lo = 1e9;
while (G.debug().dist < K.AV_CHASE) { var wc = G.debug(); clearAhead(wc); wc.bog = 2; lo = Math.min(lo, wc.avGap); H.frames(1); }
ok(G.debug().state === 'run' && lo >= K.AV_CHASE_MIN,
   'wading all the way through the chase it comes no nearer than ' + Math.round(K.AV_CHASE_MIN / 8) + ' m and does not catch him (' + Math.round(lo / 8) + ' m)');
G.stop();
H.setSeed(7);
G.start(0, {}, 'snowcap', null, 2, { mode: 'avalanche' });
while (G.debug().dist < K.AV_CHASE + 1600) { clearAhead(G.debug()); H.frames(1); }
ok(G.debug().avGap > K.AV_CHASE_GAP + 100, 'past the chase it drops back, a breath (' + Math.round(G.debug().avGap / 8) + ' m at ' + Math.round((K.AV_CHASE + 1600) / 8) + ' m)');
G.stop();
/* the chase's hill: no crevasse, spine or rolling boulder in the first
   500 m, fewer pines and boulders, and the same openings as Freeride */
function firstStretch(mode) {
  H.setSeed(41);
  var n = { solid: 0, hole: 0 }, seen = {};
  G.start(0, {}, 'snowcap', null, 0, mode ? { mode: mode } : {});
  for (var fr = 0; fr < 2400 && G.debug().dist < K.AV_CHASE - 600; fr++) {
    var w = G.debug(); if (w.state !== 'run') break;
    w.objects.forEach(function (o) {
      var key = o.t + Math.round(o.d) + ':' + Math.round(o.x);
      if (seen[key] || o.d > K.AV_CHASE) return; seen[key] = 1;
      if (o.t === 'rock' || o.t === 'tree') n.solid++;
      if (o.t === 'crevasse' || o.t === 'nunatak' || o.t === 'roll') n.hole++;
    });
    w.invuln = 99; w.grace = 99; w.avGap = Math.max(w.avGap, 200);
    w.px = G._chuteAt(w.dist); w.vx = 0;
    H.frames(1);
  }
  G.stop(); return n;
}
var fa = firstStretch('avalanche'), ff = firstStretch();
ok(fa.hole === 0 && fa.solid < ff.solid * 0.8,
   'the chase\'s 500 m are clearer: ' + fa.solid + ' pines and boulders against Freeride\'s ' + ff.solid + ', and ' + fa.hole + ' crevasses or spines (' + ff.hole + ')');

/* ---- B. Freeride is untouched --------------------------------- */
console.log('\nB. the same hill as Freeride');
function rowsOf(seed, opts) {
  H.setSeed(seed);
  G.start(0, {}, 'snowcap', null, 0, opts);
  for (var i = 0; i < 400; i++) { var w = G.debug(); steer(w); clearAhead(w); H.frames(1); }
  var w2 = G.debug(), sig = w2.rows.map(function (r) { return Math.round(r.d) + ':' + Math.round(r.gap); }).join('|');
  G.stop();
  return sig;
}
ok(rowsOf(33) === rowsOf(33, { mode: 'avalanche' }), 'Avalanche draws the very same hill Freeride does');

/* ---- C. a ring knocks it back --------------------------------- */
console.log('\nC. a crystal ring knocks the snow back');
H.setSeed(8);
G.start(0, {}, 'snowcap', null, 2, { mode: 'avalanche' });
H.frames(5);
W = G.debug(); clearAhead(W);
var gBefore = W.avGap;
W.objects.push({ t: 'gate', x: W.px, d: W.dist + 12, w: 60, passed: false });
H.frames(10);
W = G.debug();
ok(W.gates === 1 && W.avGap > gBefore + 150, 'taking one wins back lead (+' + Math.round((W.avGap - gBefore) / 8) + ' m)');
W.avGap = 5000;
W.objects.push({ t: 'gate', x: W.px, d: W.dist + 12, w: 60, passed: false });
H.frames(10);
ok(G.debug().avGap <= 1000, 'but the lead it banks has a ceiling (' + Math.round(G.debug().avGap / 8) + ' m)');
G.stop();

/* ---- D. a crash costs lead, not the run ----------------------- */
console.log('\nD. a crash costs lead, not the run');
H.setSeed(9);
G.start(0, {}, 'snowcap', null, 2, { mode: 'avalanche' });
H.frames(5); pastChase();
W = G.debug(); clearAhead(W);
W.objects.push({ t: 'rock', x: W.px, d: W.dist + 6, r: 30, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
for (f = 0; f < 60 && G.debug().state === 'run'; f++) H.frames(1);
ok(G.debug().state === 'crash', 'a boulder still stops him');
var gCrash = G.debug().avGap;
H.frames(40);
W = G.debug();
ok(W.state === 'run', 'and he is put back on the hill a beat later');
ok(gCrash - W.avGap >= 80, 'with the snow nearer for it (' + Math.round((gCrash - W.avGap) / 8) + ' m lost)');
ok(W.lives === 2 && W.revives === 0, 'and no spare life spent (' + W.lives + ' still in hand)');
G.stop();

/* ---- E. deep snow costs lead ----------------------------------- */
console.log('\nE. deep snow costs lead');
function leadAfter(bog) {
  H.setSeed(10);
  G.start(0, {}, 'snowcap', null, 0, { mode: 'avalanche' }); pastChase();
  for (var i = 0; i < 120; i++) { var w = G.debug(); clearAhead(w); if (bog) w.bog = 2; H.frames(1); }
  var g = G.debug().avGap; G.stop(); return g;
}
var clean = leadAfter(false), bogged = leadAfter(true);
ok(bogged < clean - 60, 'two seconds wading loses lead a clean rider keeps (' +
   Math.round(clean / 8) + ' vs ' + Math.round(bogged / 8) + ' m)');

/* ---- F. caught ends it ----------------------------------------- */
console.log('\nF. when the snow arrives, the run is over');
var over = null;
H.setSeed(11);
G.start(0, { over: function (r) { over = r; } }, 'snowcap', null, 2, { mode: 'avalanche' });
pastChase(); G.debug().avGap = 3;
for (f = 0; f < 200 && !over; f++) { G.debug() && G.debug().bog !== undefined && (G.debug().bog = 2); H.frames(1); }
ok(over && over.mode === 'avalanche' && over.caught, 'the results arrive, marked as caught in Avalanche');
/* With spare lives in hand one pushes the snow back (SYSTEMS row 170). */
ok(over && !over.finished && over.canRevive && !over.crashed,
   'with two spare lives the offer is to push the snow back');
G.stop();

/* ---- G. it ends, even for the best rider ---------------------- */
console.log('\nG. rings are worth less as the hill hardens, so every run ends');
function ride(seed, takeAll) {
  H.setSeed(seed);
  var res = null;
  G.start(0, { over: function (x) { res = x; } }, 'snowcap', null, 0, { mode: 'avalanche' });
  for (var fr = 0; fr < 40000 && !res; fr++) {
    var w = G.debug(); if (!w) break;
    if (w.state === 'run') {
      /* nothing to hit, so the only thing that ends it is the snow */
      for (var i = w.objects.length - 1; i >= 0; i--) {
        var o = w.objects[i];
        if (o.t === 'rock' || o.t === 'tree' || o.t === 'crevasse' || o.t === 'ramp' ||
            o.t === 'geyser' || o.t === 'nunatak' || o.t === 'drift') w.objects.splice(i, 1);
        else if (o.t === 'gate' && !o.passed && o.d < w.dist + 8) {
          if (takeAll) o.x = w.px; else w.objects.splice(i, 1);
        }
      }
      steer(w);
    }
    H.frames(1);
  }
  G.stop();
  return res ? res.dist : -1;
}
/* Without rings the run is the same on every hill — the snow's pace
   follows the clean pace, which depends only on distance — so one is
   enough; with them it depends on where the rings fall, so two. */
var none = [ride(500, false)], all = [ride(500, true), ride(517, true)];
function med(a) { var b = a.slice().sort(function (x, y) { return x - y; }); return b[0]; }
ok(none.every(function (d) { return d > 0; }) && all.every(function (d) { return d > 0; }),
   'every run reached the end, rings or none (' + none.join('m, ') + 'm / ' + all.join('m, ') + 'm)');
ok(med(none) >= 1200 && med(none) <= 2600, 'clean riding without a ring is caught well before the rings run out (' + med(none) + 'm)');
ok(med(all) >= med(none) * 2, 'and taking every ring makes it a much longer one (' + med(all) + 'm)');

console.log('\n' + (fail ? fail + ' FAILURE(S)' : 'avalanche checks passed'));
process.exit(fail ? 1 : 0);
