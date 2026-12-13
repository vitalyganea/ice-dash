/* ===========================================================
   roll.js — the rolling boulder (the owner, 13 Dec 2026)
   -----------------------------------------------------------
   Now and then a boulder comes off one bank and rolls along a row to the
   other, breaking every stone and pine in its way, with fish leaping out
   of each; touching it ends the run. What has to hold:

     A. where — the open hill only (Freeride, Time Rush, Avalanche), never
        a Known Line, the Daily Line or the hill behind the menu; none in
        the first 300 m, and never two close together;
     B. fair — when he reaches its row it is off the opening by more than
        it can sweep while beside him, so the aiming bot, which knows
        nothing of it, is never caught; and the hill a seed lays is the
        same with boulders or without (the rows, the openings), less the
        stones they break;
     C. what it does — it breaks the stones and pines on its row, fish
        come out ahead of him, and it does end the run of one who rides
        into it (the jump, the rush and the bubble as for any boulder);
     D. the close calls — CLOSE! and, nearer, RAZOR!, each its own word.
   =========================================================== */
var H = require('./harness.js'); var G = global.Game;
var fail = 0;
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }

var K = (H.setSeed(1), G.start(0, {}), G._consts()); G.stop();
var DRIFT = K.DRIFT;

function nextRow(W) {
  for (var i = 0; i < W.rows.length; i++) if (W.rows[i].d > W.dist + 30) return W.rows[i];
  return null;
}
function steer(W) {
  var r = nextRow(W);
  if (!r) return;
  var target = G._chuteAt(r.d) + r.gap - G._carryBy(W.dist, r.d, W.px - G._chuteAt(W.dist), r.gap),
      fr = Math.max(1, Math.round((r.d - W.dist) / W.speed));
  function m(dir) {
    var x = W.px, v = W.vx, tr = G._turnRate();
    for (var k = 0; k < fr; k++) { v += (dir * DRIFT * W.speed - v) * tr; x += v; }
    return Math.abs(x - target);
  }
  if (m(-W.dir) < m(W.dir) - 6) G.tap();
}
function rollsIn(W) { return W.objects.filter(function (o) { return o.t === 'roll'; }); }

console.log('\n--- A. where ---');
var first = 1e9, minGap = 1e9, laid = 0, perKm = [];
[11, 12, 13, 14, 15, 16].forEach(function (seed) {
  H.setSeed(seed);
  G.start(0, {}, 'snowcap', null, 0);
  var seen = {}, ds = [];
  for (var f = 0; f < 60 * 240; f++) {
    var W = G.debug(); if (!W || W.state !== 'run') break;
    W.invuln = 30; steer(W); G._step(1);
    rollsIn(W).forEach(function (o) { if (!seen[o.d]) { seen[o.d] = 1; ds.push(o.d); } });
  }
  ds.sort(function (a, b) { return a - b; });
  laid += ds.length;
  if (ds.length) first = Math.min(first, ds[0]);
  for (var i = 1; i < ds.length; i++) minGap = Math.min(minGap, ds[i] - ds[i - 1]);
  perKm.push(ds.length / Math.max(1, G.debug().dist / 8000));
  G.stop();
});
ok(laid >= 12, 'boulders roll on the open hill (' + laid + ' in 6 runs of 4 minutes)');
ok(first >= K.ROLL_FROM, 'none in the first 300 m (first at ' + Math.round(first / 8) + ' m)');
ok(minGap >= K.ROLL_EVERY, 'never two close together (nearest ' + Math.round(minGap / 8) + ' m apart)');
var avgKm = perKm.reduce(function (a, b) { return a + b; }, 0) / perKm.length;
ok(avgKm > 0.6 && avgKm < 2.6, 'about one a kilometre or so (' + avgKm.toFixed(2) + ' per km)');

function anyRoll(opts, course, demo) {
  H.setSeed(21);
  if (demo) { G.attract(0); var on = G.debug().rollsOn; G.stop(); return on ? 1 : 0; }
  G.start(0, {}, 'snowcap', course || null, 0, opts || {});
  var n = 0;
  for (var f = 0; f < 60 * 120; f++) {
    var W = G.debug(); if (!W || (W.state !== 'run' && !W.demo)) break;
    W.invuln = 30; if (!demo) steer(W); G._step(1);
    n += rollsIn(W).length ? 1 : 0;
    if (W.state === 'finish') break;
  }
  G.stop();
  return n;
}
ok(anyRoll({ mode: 'rush' }) > 0 && anyRoll({ mode: 'avalanche' }) > 0, 'in Time Rush and Avalanche as well');
ok(anyRoll({}, 'firstlight') === 0 && anyRoll({}, 'daily') === 0, 'none on a Known Line or the Daily Line');
ok(anyRoll({}, null, true) === 0, 'none on the hill behind the menu');

console.log('\n--- B. fair ---');
/* where it is when he meets its row, against that row's opening */
var meets = 0, worst = 1e9, caught = 0, bendsRows = 0;
for (var seed = 31; seed <= 42; seed++) {
  H.setSeed(seed);
  G.start(0, {}, 'snowcap', null, 0);
  var done = {};
  for (var f = 0; f < 60 * 300; f++) {
    var W = G.debug();
    if (!W) break;
    if (W.state === 'crash') {
      /* a crash with a boulder beside him is the boulder's */
      var near = rollsIn(W).some(function (o) { return Math.hypot(o.x - W.px, o.d - W.dist) < 80; });
      if (near) caught++;
      W.lives = 9; G.revive(); continue;
    }
    if (W.state !== 'run') break;
    steer(W);
    rollsIn(W).forEach(function (o) {
      if (done[o.d] || W.dist < o.d) return;
      done[o.d] = 1; meets++;
      var row = W.rows.filter(function (r) { return Math.abs(r.d - o.d) < 1; })[0];
      if (!row) return;
      var gC = G._chuteAt(row.d) + row.gap, edge = Math.abs(o.xm - gC) - row.gapW / 2;
      worst = Math.min(worst, edge);
    });
    G._step(1);
  }
  G.stop();
}
ok(meets >= 15, 'boulders met (' + meets + ' across 12 runs of 5 minutes)');
ok(worst >= K.ROLL_CLEAR - 0.5, 'each one off the opening by at least ' + K.ROLL_CLEAR + ' when he meets its row (nearest ' + worst.toFixed(1) + ')');
ok(caught === 0, 'the aiming bot, which knows nothing of boulders, is never caught by one (' + caught + ')');

/* the same hill with boulders or without: rows and openings */
function rowsOf(seed, rolls) {
  H.setSeed(seed);
  G.start(0, {}, 'snowcap', null, 0);
  G.debug().rollsOn = rolls;
  for (var f = 0; f < 60 * 120; f++) {
    var W = G.debug(); if (!W || W.state !== 'run') break;
    W.invuln = 30; steer(W); G._step(1);
  }
  var out = G.debug().rows.map(function (r) { return Math.round(r.d) + ':' + Math.round(r.gap) + ':' + Math.round(r.gapW); }).join(';');
  G.stop();
  return out;
}
var withR = rowsOf(33, true), without = rowsOf(33, false);
ok(withR.length > 100 && withR === without, 'the same rows and openings with boulders or without (seed 33, 2 minutes)');

console.log('\n--- C. what it does ---');
var smashed = 0, runs = 0;
for (seed = 51; seed <= 56; seed++) {
  H.setSeed(seed);
  G.start(0, {}, 'snowcap', null, 0);
  for (f = 0; f < 60 * 240; f++) {
    W = G.debug(); if (!W || W.state !== 'run') break;
    W.invuln = 30; steer(W);
    G._step(1);
  }
  smashed += G.debug().rollSmashed; runs++;
  G.stop();
}
ok(smashed > 10, 'it breaks the stones and pines on its row (' + smashed + ' in ' + runs + ' runs)');

/* fish out of what it breaks: a boulder set going on a row of stones */
H.setSeed(61);
G.start(0, {}, 'snowcap', null, 0);
for (f = 0; f < 60 * 30; f++) { W = G.debug(); W.invuln = 30; steer(W); G._step(1); }
W = G.debug();
var dRow = W.dist + 600, c0 = G._chuteAt(dRow), fishBefore = W.objects.filter(function (o) { return o.bonus; }).length;
for (var sx = -240; sx <= 240; sx += 80) W.objects.push({ t: 'rock', x: c0 + sx, d: dRow, r: 30, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
/* set going from the left bank now: where it is goes by how far he has come */
W.objects.push({ t: 'roll', d: dRow, xm: c0 - 300 + K.ROLL_V * 600, dir: 1, r: K.ROLL_R, x: c0 - 300, spin: 0, seed: 0.3, on: false, heard: false,
                 track: { d: dRow, x0: c0 - 340, x1: c0 - 300 } });
W.tracks.push(W.objects[W.objects.length - 1].track);
W.rolls++;
var sm0 = W.rollSmashed;
for (f = 0; f < 130; f++) { W = G.debug(); W.invuln = 30; G._step(1); }
W = G.debug();
var broke = W.rollSmashed - sm0, fishAfter = W.objects.filter(function (o) { return o.bonus; }).length;
ok(broke >= 3, 'a row of stones in its way is broken as it goes (' + broke + ' of 7, so far)');
ok(fishAfter - fishBefore >= 3, 'one or two fish out of every one (' + (fishAfter - fishBefore) + ' from ' + broke + ')');
var rock0 = W.objects.filter(function (o) { return o.t === 'rock' && Math.abs(o.d - dRow) < 1; }).length;
ok(rock0 < 7, 'and they are gone from the hill (' + rock0 + ' left standing)');
G.stop();

/* riding into it ends the run; a jump clears it; the rush breaks it */
function rideInto(setup) {
  H.setSeed(62);
  G.start(0, {}, 'snowcap', null, 0);
  for (var f = 0; f < 60 * 25; f++) { var W = G.debug(); W.invuln = 30; steer(W); G._step(1); }
  W = G.debug();
  W.invuln = 0; W.grace = 0;
  var d = W.dist + 40;
  W.objects.push({ t: 'roll', d: d, xm: W.px, dir: 1, r: K.ROLL_R, x: W.px - 18, spin: 0, seed: 0.5, on: true, heard: true,
                   track: { d: d, x0: W.px - 300, x1: W.px - 18 } });
  W.tracks.push(W.objects[W.objects.length - 1].track); W.rolls++;
  if (setup) setup(W);
  for (f = 0; f < 30; f++) { W = G.debug(); if (W.state !== 'run') break; G._step(1); }
  var st = G.debug().state, left = G.debug().objects.filter(function (o) { return o.t === 'roll'; }).length;
  G.stop();
  return { st: st, left: left };
}
var r1 = rideInto(), r2 = rideInto(function (W) { W.airTo = W.dist + 300; }),
    r3 = rideInto(function (W) { W.rushT = 200; }), r4 = rideInto(function (W) { W.shield = 1; });
ok(r1.st === 'crash', 'riding into it ends the run (' + r1.st + ')');
ok(r2.st === 'run', 'in the air, he clears it (' + r2.st + ')');
ok(r3.st === 'run' && r3.left === 0, 'rushing, he breaks it (' + r3.st + ', ' + r3.left + ' left)');
ok(r4.st === 'run', 'the bubble saves him from it once (' + r4.st + ')');

console.log('\n--- D. the close calls ---');
/* a stone passed at a set distance from its edge, with no tap: CLOSE! or RAZOR! */
function passAt(gapPx) {
  H.setSeed(63);
  G.start(0, {}, 'snowcap', null, 0);
  for (var f = 0; f < 60 * 25; f++) { var W = G.debug(); W.invuln = 30; steer(W); G._step(1); }
  W = G.debug();
  W.invuln = 0; W.grace = 0; W.rushT = 0; W.airTo = -1; W.tapD = -1e9;
  W.objects = W.objects.filter(function (o) { return o.t !== 'rock' && o.t !== 'tree' && o.t !== 'roll' || o.d < W.dist - 20 || o.d > W.dist + 400; });
  W.vx = 0; W.dir = 1;
  var rk = { t: 'rock', x: 0, d: W.dist + 60, r: 30, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] };
  var hr = rk.r * 0.82 + K.PR * 0.78;
  W.objects.push(rk);
  var c0 = W.closes, r0 = W.razors;
  for (f = 0; f < 40; f++) {
    W = G.debug(); if (W.state !== 'run') break;
    W.vx = 0; W.dir = 1;
    rk.x = W.px - hr - gapPx;                       // keep it beside him at that distance
    G._step(1);
  }
  var res = { closes: G.debug().closes - c0, razors: G.debug().razors - r0, k: G.debug().closeK, st: G.debug().state };
  G.stop();
  return res;
}
var near = passAt(3), mid = passAt(10), far = passAt(30);
ok(near.closes === 1 && near.razors === 1 && near.k === 2, 'a pass 3 px from the edge is RAZOR! (' + JSON.stringify(near) + ')');
ok(mid.closes === 1 && mid.razors === 0 && mid.k === 1, 'a pass 10 px off is CLOSE! (' + JSON.stringify(mid) + ')');
ok(far.closes === 0, 'a pass 30 px off is nothing (' + JSON.stringify(far) + ')');

console.log('\n' + (fail ? fail + ' FAILURE(S)' : 'rolling boulder checks passed'));
process.exit(fail ? 1 : 0);
