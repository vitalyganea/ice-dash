/* ===========================================================
   bends.js — the run's bends (the owner, 12 Dec 2026)
   -----------------------------------------------------------
   Now and then in Freeride the run itself turns, left or right, like a
   drift course, slowly enough to follow, the camera upright. What has to
   hold:

     A. where — only on the open hill in Freeride: never on a Known Line,
        in Time Rush or Avalanche, or behind the menu; the first one some
        300 m in;
     B. slow — each one 15 to 60 degrees at random, now and then a double;
        the run never jumps sideways, its slant grows and falls away
        smoothly, and the run carries him the whole of its way, so across
        the run he stays where he was and makes none of it himself (the
        owner, 15 Dec 2026: carried in part, he drifted to the outside);
     C. fair — the ordinary aiming bot, which knows nothing of bends, is
        never killed on one, and no crevasse, fork or tunnel sits on one.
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
  /* where the opening will be against what the bend carries him by then */
  var target = G._chuteAt(r.d) + r.gap - G._carryBy(W.dist, r.d, W.px - G._chuteAt(W.dist), r.gap), fr = Math.max(1, Math.round((r.d - W.dist) / W.speed));
  function m(dir) {
    var x = W.px, v = W.vx, tr = G._turnRate();
    for (var k = 0; k < fr; k++) { v += (dir * DRIFT * W.speed - v) * tr; x += v; }
    return Math.abs(x - target);
  }
  if (m(-W.dir) < m(W.dir) - 6) G.tap();
}
function runTo(d, cap) {
  for (var f = 0; f < (cap || 20000); f++) {
    var W = G.debug();
    if (!W || W.state !== 'run' || W.dist >= d) return W;
    W.invuln = 30;
    steer(W);
    G._step(1);
  }
  return G.debug();
}

console.log('\n--- A. where ---');
/* one every 40 to 120 seconds of riding, the first as well: timed in
   frames (60 a second) from the start, and from each one's end to the next */
var firstAt = [], gapsAt = [];
[11, 14, 15, 16].forEach(function (seed) {
  H.setSeed(seed);
  G.start(0, {}, 'snowcap', null, 0);
  var f = 0, seen = 0, lastEnd = null, endF = null;
  for (; f < 60 * 400; f++) {
    var Wa = G.debug();
    if (!Wa || Wa.state !== 'run') break;
    Wa.invuln = 30; steer(Wa);
    var bs = Wa.bends.filter(function (b) { return Wa.dist >= b.d0 && Wa.dist < b.d0 + Wa.speed; });
    if (bs.length && !bs[0].second && bs[0] !== lastEnd) {
      if (!seen) firstAt.push(f / 60); else if (endF !== null) gapsAt.push((f - endF) / 60);
      seen++; lastEnd = bs[0];
    }
    if (lastEnd && Wa.dist >= Wa.bendTo && Wa.dist < Wa.bendTo + Wa.speed) endF = f;
    G._step(1);
    if (seen >= 3) break;
  }
  G.stop();
});
var fMin = Math.min.apply(null, firstAt), fMax = Math.max.apply(null, firstAt);
ok(firstAt.length === 4 && fMin >= 36 && fMax <= 125, 'the first bend 40-120 s in (' + firstAt.map(function (t) { return Math.round(t); }).join(', ') + ' s)');
var gMin = Math.min.apply(null, gapsAt), gMax = Math.max.apply(null, gapsAt);
ok(gapsAt.length >= 4 && gMin >= 36 && gMax <= 125, 'then one every 40-120 s (' + gapsAt.map(function (t) { return Math.round(t); }).join(', ') + ' s)');
[['Time Rush', { mode: 'rush' }], ['Avalanche', { mode: 'avalanche' }]].forEach(function (m) {
  H.setSeed(12);
  G.start(0, {}, 'snowcap', null, 0, m[1]);
  runTo(9000);
  ok(G._bend().n === 0 && !G._bend().on, m[0] + ': no bends');
  G.stop();
});
H.setSeed(13);
G.start(0, {}, 'snowcap', 'firstlight', 0);
runTo(6000);
ok(G._bend().n === 0, 'a Known Line: no bends');
G.stop();
G.attract('snowcap');
ok(!G._bend().on, 'the hill behind the menu: no bends');
G.stop();

console.log('\n--- B. slow, C. fair ---');
var SEEDS = [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32], total = 0, diedOn = 0, deaths = 0, maxStep = 0, maxCurve = 0,
    maxSlant = 0, onBendSpecial = [], dirs = { '-1': 0, '1': 0 }, startSlant = 0, deepest = 0,
    angles = [], doubles = 0, maxOwn = 0, outOfReach = 0, bendRows = 0, hair = 0, wide = [1e9, 0], turned = 0, unturned = 0, laid = 0;
SEEDS.forEach(function (seed) {
  H.setSeed(seed);
  G.start(0, {}, 'snowcap', null, 0);
  var seen = {}, prevX = null, prevStep = null, bends = [];
  for (var f = 0; f < 60000; f++) {
    var Wr = G.debug();
    if (!Wr) break;
    if (Wr.state !== 'run') {
      deaths++;
      var on = bends.some(function (b) { return Wr.dist >= b.d0 - 40 && Wr.dist <= b.d0 + b.len + 160; });
      if (on) diedOn++;
      break;
    }
    Wr.bends.forEach(function (b) {
      var key = Math.round(b.d0);
      if (!seen[key]) {
        seen[key] = 1; bends.push(b); total++; dirs[String(b.dir)]++;
        angles.push(Math.atan(b.s) * 180 / Math.PI);
        if (b.second) doubles++;
        /* nothing special laid on it, now or later */
        Wr.objects.forEach(function (o) {
          if ((o.t === 'crevasse' || o.t === 'nunatak' || o.t === 'tunnel') && o.d + (o.span || 0) > b.d0 && o.d < b.d0 + b.len)
            onBendSpecial.push(o.t + '@' + Math.round(o.d / 8) + 'm');
        });
      }
    });
    /* the run under him, less what it carries him: never a jump, the slant
       he has to keep up with changing smoothly */
    var x = G._chuteAt(Wr.dist) - G._bendX(Wr.dist, true);
    if (prevX !== null && Wr.speed > 0) {
      var st = (x - prevX) / Wr.speed;
      maxStep = Math.max(maxStep, Math.abs(st));
      if (prevStep !== null) maxCurve = Math.max(maxCurve, Math.abs(st - prevStep) / Wr.speed);
      prevStep = st;
    }
    prevX = x;
    var sl = Math.abs(G._bend().slant);
    maxSlant = Math.max(maxSlant, sl);
    maxOwn = Math.max(maxOwn, Math.abs(G._bend().own));
    /* square to its own way the run is as wide on a bend as anywhere */
    if (sl > 0.3) {
      var sq = (G._wallAt(Wr.dist, 1) + G._wallAt(Wr.dist, -1)) / G._runK(Wr.dist);
      wide[0] = Math.min(wide[0], sq); wide[1] = Math.max(wide[1], sq);
    }
    /* every opening on a bend laid within his reach of the last */
    Wr.rows.forEach(function (r) { if (r.at !== undefined && !r.counted) { r.counted = 1; bendRows++; if (r.miss > 3) outOfReach++; else if (r.miss > 0) hair++; } });
    /* what a row on a bend lays is turned with it */
    if (f % 30 === 0) Wr.objects.forEach(function (o) {
      if (!o.m || o.seenT) return;
      o.seenT = 1; laid++;
      if ({ fish: 1, gold: 1, gate: 1, drift: 1, gift: 1 }[o.t]) { if (Math.abs(o.a - Math.atan(o.m)) < 1e-9) turned++; else unturned++; }
    });
    /* (the second of a double turns in as the first turns straight) */
    bends.forEach(function (b) { if (!b.second && Math.abs(Wr.dist - b.d0) < Wr.speed) startSlant = Math.max(startSlant, sl); });
    /* (to ride many: the next one brought near, 25 s or so after the last) */
    if (Wr.dist > Wr.bendTo + 1500 && Wr.bendNext > Wr.nextRowD + 600) Wr.bendNext = Wr.nextRowD + 600;
    steer(Wr);
    G._step(1);
    if (bends.length >= 6 && Wr.dist > bends[5].d0 + bends[5].len + 400) break;
  }
  Wr = G.debug();
  deepest = Math.max(deepest, Wr.dist);
  bends.forEach(function (b) {
    Wr.objects.forEach(function (o) {
      if ((o.t === 'crevasse' || o.t === 'nunatak' || o.t === 'tunnel') && o.d + (o.span || 0) > b.d0 && o.d < b.d0 + b.len)
        onBendSpecial.push(o.t + '@' + Math.round(o.d / 8) + 'm');
    });
  });
  G.stop();
});
ok(total >= SEEDS.length * 5, total + ' bends ridden on ' + SEEDS.length + ' seeds (' + dirs['-1'] + ' left, ' + dirs['1'] + ' right), down to ' +
   Math.round(deepest / 8) + ' m, past full difficulty (' + Math.round(G._consts().HARD_OVER / 8) + ' m)');
ok(dirs['-1'] > 0 && dirs['1'] > 0, 'both ways');
var aMin = Math.min.apply(null, angles), aMax = Math.max.apply(null, angles);
ok(aMin >= 15 && aMax <= 60 && aMax - aMin > 30, 'each one 15-60 degrees at random (' + aMin.toFixed(0) + ' to ' + aMax.toFixed(0) + ')');
ok(maxSlant <= Math.tan(Math.PI / 3) + 1e-6, 'the run never past 60 degrees (most ' + (Math.atan(maxSlant) * 180 / Math.PI).toFixed(1) + ')');
ok(doubles > 0 && doubles < total / 2, 'now and then a double, one way and on into the other (' + doubles + ')');
ok(maxOwn < 1e-9, 'the run carries him the whole of every bend: he makes none of it himself (most ' + maxOwn.toFixed(6) + ')');
ok(startSlant < 0.01, 'it starts from straight (' + startSlant.toFixed(4) + ' at its first metre)');
ok(maxStep < DRIFT - 0.05, 'the run, less its carry and with its own winding, never moves sideways as fast as he can (' + maxStep.toFixed(3) + ' per unit down)');
/* how fast he turns himself from one way to most of the other, in slant
   per unit down; the slant he has to follow may change at most a tenth as
   fast */
H.setSeed(1); G.start(0, {}, 'snowcap', null, 0);
var sp = G.debug().speed, tr = G._turnRate(), v = DRIFT * sp, k = 0;
while (v > -0.8 * DRIFT * sp && k < 1000) { v += (-DRIFT * sp - v) * tr; k++; }
var turnPer = 1.8 * DRIFT / (k * sp);
G.stop();
ok(maxCurve < turnPer / 10, 'no jolt: the slant changes by at most ' + maxCurve.toFixed(5) + ' a unit, under a tenth of how fast he turns (' + turnPer.toFixed(4) + ')');
var flat = G._consts().CHUTE - G._consts().PR;
ok(wide[0] >= flat * 2 - 1 && wide[1] <= flat * 2 + 40, 'square to its own way the run is as wide on a bend as on the straight (' + wide[0].toFixed(0) + '-' + wide[1].toFixed(0) + ' between the walls, ' + (flat * 2) + ' at the least on the straight)');
ok(laid > 100 && turned > 20 && unturned === 0, 'what a row lays on a bend stands square across the run, the fish, gates and drifts turned with it (' + laid + ' things, ' + turned + ' turned)');
ok(bendRows > 300 && outOfReach === 0, 'every opening on a bend within his reach of the last, the run\'s slide and carry counted (' + bendRows + ' rows, ' +
   outOfReach + ' out of reach; ' + hair + ' a hair out, under 3 units, and left clear of anything that hurts)');
ok(diedOn === 0, 'the aiming bot, which knows nothing of bends, is never caught on one (' + deaths + ' fall(s) in all, ' + diedOn + ' on a bend)');
ok(onBendSpecial.length === 0, 'no crevasse, fork or tunnel on a bend' + (onBendSpecial.length ? ' (' + onBendSpecial.join(', ') + ')' : ''));

console.log(fail ? '\n' + fail + ' FAILURE(S)' : '\nbends checks passed');
process.exit(fail ? 1 : 0);
