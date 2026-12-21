/* ===========================================================
   perks.js — every creature's perk does what its card says
   -----------------------------------------------------------
   One check per creature, each the same moment ridden twice: once by
   that creature and once by Snowcap, who has no perk. The difference is
   the perk. skinsafe.js proves no perk can make the hill unfair; this
   proves each one is actually there.
   =========================================================== */
var H = require('./harness.js'); var G = global.Game;
var fail = 0, covered = {};
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }
function skin(id, title) { covered[id] = 1; console.log('\n' + id + ' — ' + title); }

var K = (H.setSeed(1), G.start(0, {}), G._consts()); G.stop();
var PR = K.PR;

/* A world with nothing on it, so only what a check puts there matters. */
function clean(id, opts, seed) {
  H.setSeed(seed || 5);
  G.start(0, {}, id, null, 0, opts);
  for (var f = 0; f < 30; f++) {
    var W = G.debug(); W.objects = []; W.px = G._chuteAt(W.dist); W.vx = 0; H.frames(1);
  }
  W = G.debug(); W.objects = [];
  W.nextRowD = 1e12;                                // no more rows laid
  return W;
}
function hold(n) {                                  // ride straight for n frames
  var x0 = G.debug().px;
  for (var f = 0; f < n; f++) { var w = G.debug(); if (!w) return; w.px = x0; w.vx = 0; H.frames(1); }
}
var HAZARD = { rock: 1, tree: 1, crevasse: 1, ramp: 1, geyser: 1, nunatak: 1, drift: 1, roll: 1 };   // (roll: the boulder, 1.3.14)
/* The open hill as the spawner lays it, with every hazard lifted off so
   nothing ends the ride; `see` is shown every object once. */
function hill(id, frames, see, seed, keep) {
  H.setSeed(seed || 77);
  G.start(0, {}, id, null, 0);
  var seen = {};
  for (var f = 0; f < frames; f++) {
    var W = G.debug(); if (!W || W.state !== 'run') break;
    for (var i = W.objects.length - 1; i >= 0; i--) {
      var o = W.objects[i], key = o.t + ':' + Math.round(o.d) + ':' + Math.round(o.x);
      if (!seen[key]) { seen[key] = 1; see(o, W); }
      if (HAZARD[o.t] && !(keep && keep[o.t])) W.objects.splice(i, 1);
    }
    W.px = G._chuteAt(W.dist); W.vx = 0;
    H.frames(1);
  }
  G.stop();
}
function count(id, type, frames, seed) {
  var n = 0; hill(id, frames, function (o) { if (o.t === type) n++; }, seed); return n;
}

skin('snowcap', 'no perk at all');
var W = clean('snowcap');
ok(W.shield === 0 && W.combo === 0 && G._turnRate() === K.TURN, 'no bubble, no combo, the plain turn rate');
G.stop();

skin('mitten', 'hoovers up fish from much further away');
function grab(id, far) {
  var W = clean(id);
  W.objects.push({ t: 'fish', x: W.px + (15 + PR) * far, d: W.dist + 12, r: 15, got: false, ph: 0 });
  hold(20);
  var n = G.debug().fish; G.stop(); return n;
}
ok(grab('mitten', 1.7) === 1 && grab('snowcap', 1.7) === 0, 'a fish 1.7x out of reach: his, not Snowcap\'s');
ok(grab('mitten', 2.3) === 0, 'and his reach still has an end (2.3x is too far)');
/* Fish only (30 Nov 2026): the reach took golden fish and finds as well,
   and Mitten earned four times Snowcap's gold (test/economy.js). */
function grabAny(id, type, far) {
  var W = clean(id);
  W.objects.push({ t: type, x: W.px + (15 + PR) * far, d: W.dist + 12, r: 15, got: false, ph: 0 });
  hold(20);
  var D = G.debug(), n = type === 'gold' ? D.gold : D.finds; G.stop(); return n;
}
ok(grabAny('mitten', 'gold', 1.7) === 0 && grabAny('mitten', 'gold', 0.5) === 1,
   'a golden fish 1.7x out is not his: the reach is for fish only (one close by still is)');
ok(grabAny('mitten', 'find', 1.7) === 0 && grabAny('aurora', 'find', 1.6) === 0,
   'nor a frozen find, for him or for Aurora');

skin('puffin', 'shrugs off one missed fish without losing the run of catches');
function missOne(id) {
  var W = clean(id); W.combo = 7;
  W.objects.push({ t: 'fish', x: W.px + 200, d: W.dist + 10, r: 15, got: false, ph: 0 });
  hold(30); var c = G.debug().combo; G.stop(); return c;
}
ok(missOne('puffin') === 7 && missOne('snowcap') === 0, 'a missed fish keeps his combo (7) and breaks Snowcap\'s (0)');

skin('seal', 'sniffs out the golden fish, far more of them');
var gSeal = count('seal', 'gold', 9000), gBase = count('snowcap', 'gold', 9000);
ok(gSeal >= gBase * 1.6, 'on the same hill: ' + gSeal + ' golden fish against ' + gBase);

skin('lemming', 'every star on the Daily Line pays 25 fish more');
ok(dailyStarPay('lemming', 3, true) === 75 && dailyStarPay('snowcap', 3, true) === 0,
   'three stars: +' + dailyStarPay('lemming', 3, true) + ' for him, +0 for Snowcap');
ok(dailyStarPay('lemming', 3, false) === 0, 'and nothing for a line not finished');

skin('muskox', 'deep snow does not slow him down at all');
function wade(id) {
  var W = clean(id); W.objects.push({ t: 'drift', x: W.px, d: W.dist + 40, r: 70, ph: 0 });
  var d0 = W.dist; hold(40); var g = G.debug().dist - d0; G.stop(); return g;
}
var ox = wade('muskox'), sw = wade('snowcap');
ok(ox > sw * 1.15, 'through the same drift: ' + ox.toFixed(0) + ' against ' + sw.toFixed(0) + ' units');

function shielded(id) {
  var W = clean(id);
  var s0 = W.shield;
  W.invuln = 0; W.grace = 0;
  W.objects.push({ t: 'rock', x: W.px, d: W.dist + 20, r: 30, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
  hold(30);
  var w = G.debug(), out = { start: s0, alive: w.state === 'run', saved: w.saved };
  G.stop(); return out;
}
skin('bubbles', 'starts every run already inside a bubble');
var bb = shielded('bubbles'), bs = shielded('snowcap');
ok(bb.start === 1 && bs.start === 0, 'the run opens with her in a bubble, Snowcap without');
ok(bb.alive && bb.saved === 1 && !bs.alive, 'and it takes a boulder for her (Snowcap crashes)');

skin('otter', 'time bubbles give her four seconds instead of three');
function clock(id) {
  var W = clean(id, { mode: 'rush' });
  W.objects.push({ t: 'clock', x: W.px, d: W.dist + 15, r: 27, got: false, ph: 0 });
  var t0 = W.timeT; hold(10); var g = G.debug().timeT - t0; G.stop(); return g;
}
var co = clock('otter'), cs = clock('snowcap');
ok(Math.abs((co - cs) - 60) <= 2, 'one bubble: ' + ((co - cs) / 60).toFixed(2) + ' s more for her');

skin('hare', 'the run speeds up far more gently');
function paceAt(id) {
  var W = clean(id); W.dist = 20000;
  hold(2); var s = G.debug().speed; G.stop(); return s;
}
/* The perk is on the climb, not the pace you start at: what the hill has
   added by 2.5 km is the thing that is gentler. */
var start = (function () { var W = clean('snowcap'); W.dist = 0; hold(1); var s = G.debug().speed; G.stop(); return s; })();
var ph = paceAt('hare'), ps = paceAt('snowcap');
var climb = (ph - start) / (ps - start);
ok(climb > 0.6 && climb < 0.8, '2.5 km down the hill has sped him up ' + Math.round(climb * 100) +
   '% as much as Snowcap (' + ph.toFixed(2) + ' against ' + ps.toFixed(2) + ' units a frame)');

skin('leopard', 'close calls score double points, and count from further away');
function closeCall(id, gap) {
  var W = clean(id); W.combo = 0;
  var r = 30, hit = r * 0.82 + PR * 0.78;
  W.objects.push({ t: 'rock', x: W.px + hit + gap, d: W.dist + 60, r: r, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
  W.invuln = 0; W.grace = 0;
  var s0 = W.score; hold(60);
  var w = G.debug(), out = { n: w.closes, score: w.score - s0, alive: w.state === 'run' };
  G.stop(); return out;
}
/* (10 px: CLOSE! for both; under RAZOR_GAP it would be RAZOR! for both,
   which pays a little more, 1.3.14) */
var lc = closeCall('leopard', 10), sc = closeCall('snowcap', 10);
ok(lc.n === 1 && sc.n === 1 && lc.alive && sc.alive, 'a near pass is a close call for both');
ok(Math.round(lc.score - sc.score) === 15, 'and pays her 15 points more on the same pass (' + (lc.score - sc.score).toFixed(1) + ')');
ok(closeCall('leopard', 18).n === 1 && closeCall('snowcap', 18).n === 0, 'a wider pass counts only for her');

skin('compass', 'finds far more shoals, and bigger ones');
var fc = count('compass', 'fish', 9000), fs = count('snowcap', 'fish', 9000);
ok(fc >= fs * 1.3, 'on the same hill: ' + fc + ' fish against ' + fs);

skin('owl', 'always knows where the next opening is');
W = clean('owl'); var so = G._seeing(); G.stop();
W = clean('snowcap'); var ss = G._seeing(); G.stop();
ok(so && !ss, 'the line to the next opening is drawn for him and not for Snowcap');
ok(perkAt('owl', 5).sightFish === 1 && !perkAt('owl', 4).sightFish && perkAt('owl', 10).sightRows === 6,
   'from level 5 his line rings the fish on the way, and at 10 it reaches six openings ahead');

skin('walrus', 'the crystal rings open wider for him, and pay triple');
function ringWidth(id) {
  var w = 0; hill(id, 6000, function (o) { if (o.t === 'gate' && !w) w = o.w; }); return w;
}
var rw = ringWidth('walrus'), rs = ringWidth('snowcap');
ok(rs > 0 && Math.abs(rw / rs - 1.55) < 0.02, 'the same ring: ' + rw.toFixed(1) + ' wide for him, ' + rs.toFixed(1) + ' for Snowcap');
function ringPay(id) {
  var W = clean(id); W.combo = 0;
  W.objects.push({ t: 'gate', x: W.px, d: W.dist + 12, w: 60, passed: false });
  var c0 = W.coins; hold(20); var g = G.debug().coins - c0; G.stop(); return g;
}
ok(ringPay('walrus') === 3 * ringPay('snowcap'), 'and one ring pays him ' + ringPay('walrus') + ' fish to Snowcap\'s ' + ringPay('snowcap'));

skin('narwhal', 'a wide ramp waits for him on most crevasses');
/* every crossing on a long hill: how many ramps and spans, how many rows
   in all, and each one's width against its row's opening (a ramp is the
   opening wide, a span 0.7 of it, at least 64) */
function crossings(id, lv) {
  if (lv) G.setLevels(lv);
  var r = { ramps: 0, spans: 0, rows: 0, rampX: 0, spanX: 0 };
  function rowAt(W, d) { for (var i = W.rows.length - 1; i >= 0; i--) if (Math.abs(W.rows[i].d - d) < 1) return W.rows[i]; return null; }
  hill(id, 40000, function (o, W) {
    var row;
    if (o.t === 'ramp') { r.ramps++; row = rowAt(W, o.d + K.RAMP_LEAD); if (row && !r.rampX) r.rampX = o.w / row.gapW; }
    if (o.t === 'crevasse' && o.bw) { r.spans++; row = rowAt(W, o.d); if (row && !r.spanX) r.spanX = o.bw / Math.max(64, row.gapW * 0.7); }
  });
  G.setLevels({});
  return r;
}
var cn = crossings('narwhal'), cs = crossings('snowcap');
ok(cs.rampX > 0 && Math.abs(cs.rampX - 1) < 0.02 && Math.abs(cn.rampX - 1.6) < 0.02,
   'his ramp is 1.6 times the opening it sits in (' + cn.rampX.toFixed(2) + '), Snowcap\'s once (' + cs.rampX.toFixed(2) + ')');
var shN = cn.ramps / (cn.ramps + cn.spans), shS = cs.ramps / (cs.ramps + cs.spans);
ok(shN > 0.6 && shS < 0.6 && shN > shS + 0.12, 'and his ramp is on ' + Math.round(shN * 100) + '% of the crevasses, Snowcap\'s on ' + Math.round(shS * 100) + '%');
var cn10 = crossings('narwhal', { narwhal: 10 });
ok(cn10.spans === 0 && cn10.ramps > 0, 'at level 10 every crevasse has his ramp (' + cn10.ramps + ' ramps, ' + cn10.spans + ' spans)');
ok(cn.ramps + cn.spans > (cs.ramps + cs.spans) * 1.15, 'and his hill has more crevasses: ' + (cn.ramps + cn.spans) + ' against Snowcap\'s ' + (cs.ramps + cs.spans));

skin('reindeer', 'sure-footed: tucks in tight, and the glacier cannot swing him wide');
function glacierTurn(id) {
  var W = clean(id); W.biome = 3;                   // Glacier, the one slippery stretch
  var t = G._turnRate(); G.stop(); return t;
}
var tr = glacierTurn('reindeer'), ts = glacierTurn('snowcap');
ok(tr > ts * 1.3, 'on the Glacier he turns at ' + tr.toFixed(3) + ' against ' + ts.toFixed(3));
function squeeze(id) {
  var W = clean(id);
  var r = 30, edge = r * 0.82 + PR * 0.78 * 0.89;   // between his reach and Snowcap's
  W.invuln = 0; W.grace = 0;
  W.objects.push({ t: 'rock', x: W.px + edge, d: W.dist + 40, r: r, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
  hold(50); var alive = G.debug().state === 'run'; G.stop(); return alive;
}
ok(squeeze('reindeer') && !squeeze('snowcap'), 'and he slips past a boulder that catches Snowcap');
/* a pine he comes at with its edge: his middle four fifths of the way out */
function glance(id, lv, out) {
  if (lv) G.setLevels(lv);
  var W = clean(id); W.invuln = 0; W.grace = 0;
  var hr = 34 * 0.82 + PR * 0.78 * (perkAt(id, (lv || {})[id] || 1).slim || 1);
  W.objects.push({ t: 'tree', x: W.px + hr * out, d: W.dist + 40, r: 34, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
  hold(40); var w = G.debug(), r = { alive: w.state === 'run', grazes: w.grazes || 0 }; G.stop(); G.setLevels({}); return r;
}
var g5 = glance('reindeer', { reindeer: 5 }, 0.9), g4 = glance('reindeer', { reindeer: 4 }, 0.9), gs0 = glance('snowcap', null, 0.9);
ok(g5.alive && g5.grazes === 1 && !g4.alive && !gs0.alive, 'from level 5 a pine caught at its edge he glances off (at 4 it stops him, and Snowcap)');
var gsq = glance('reindeer', { reindeer: 10 }, 0.3);
ok(!gsq.alive, 'but one caught square still stops him, even at level 10');

skin('emperor', 'every run starts with the combo already at x2');
W = clean('emperor'); var ce = W.combo; G.stop();
W = clean('snowcap'); var cb = W.combo; G.stop();
ok(ce === 10 && cb === 0, 'combo ' + ce + ' (x2) at the start, against ' + cb);
function afterMiss(id, lv) {
  if (lv) G.setLevels(lv);
  var W = clean(id); W.combo = 24;
  W.objects.push({ t: 'fish', x: W.px + 160, d: W.dist + 30, r: 15, got: false, ph: 0 });
  hold(30); var c = G.debug().combo; G.stop(); G.setLevels({}); return c;
}
ok(afterMiss('emperor') === 10 && afterMiss('snowcap') === 0, 'a fish missed: his combo falls to 10 (x2), Snowcap\'s to ' + afterMiss('snowcap'));
ok(afterMiss('emperor', { emperor: 10 }) === 20, 'and at level 10 it falls only to 20 (x3)');

skin('orca', 'hits a ramp so hard she clears half the hill, and starts shielded');
function air(id) {
  var W = clean(id);
  W.objects.push({ t: 'ramp', x: W.px, d: W.dist + 10, w: 80, used: false });
  hold(12); var a = G.debug().airSpan; G.stop(); return a;
}
var ao = air('orca'), as = air('snowcap');
ok(as > 0 && Math.abs(ao / as - 1.8) < 0.02, 'off the same ramp: ' + ao.toFixed(0) + ' units of air against ' + as.toFixed(0));
var os = shielded('orca');
ok(os.start === 1 && os.alive, 'and she starts in a bubble that takes a boulder');
function twoBoulders(id, lv) {
  if (lv) G.setLevels(lv);
  var W = clean(id), start = W.shield; W.invuln = 0; W.grace = 0;
  W.objects.push({ t: 'rock', x: W.px, d: W.dist + 20, r: 30, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
  hold(40);
  W = G.debug(); W.invuln = 0; W.grace = 0;
  W.objects.push({ t: 'rock', x: W.px, d: W.dist + 20, r: 30, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
  hold(40);
  var r = { start: start, alive: G.debug().state === 'run' }; G.stop(); G.setLevels({}); return r;
}
var o5 = twoBoulders('orca', { orca: 5 }), o4 = twoBoulders('orca', { orca: 4 });
ok(o5.start === 2 && o5.alive && o4.start === 1 && !o4.alive, 'from level 5 she starts with two bubbles and two boulders cannot stop her (at 4 the second does)');

skin('aurora', 'starts every run in a bubble and draws fish in from far away');
var au = shielded('aurora');
ok(au.start === 1 && au.alive && au.saved === 1, 'the run opens with her in a bubble, and it takes a boulder');
ok(grab('aurora', 1.6) === 1 && grab('snowcap', 1.6) === 0, 'a fish 1.6x out of reach: hers, not Snowcap\'s');

skin('dragon', 'every 1000 m he spreads his wings and flies over everything for three seconds');
function soarAt(id) {
  var W = clean(id); W.dist = 7990; W.soarNext = 8000;
  W.invuln = 0; W.grace = 0;
  W.objects.push({ t: 'rock', x: W.px, d: W.dist + 120, r: 30, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
  hold(4); var w = G.debug(), up = w.airTo > w.dist, soarT = w.soarT;
  hold(60); var alive = G.debug().state === 'run';
  G.stop(); return { up: up, soarT: soarT, alive: alive };
}
var sd = soarAt('dragon'), ss = soarAt('snowcap');
ok(sd.up && sd.soarT > 150 && !ss.up, 'at 1000 m he takes off for three seconds; Snowcap stays on the ice');
ok(sd.alive && !ss.alive, 'and flies over a boulder that stops Snowcap');

/* ---- the five of 1.3.8 ---- */
skin('husky', 'in Avalanche the snow gains on him far more slowly');
function avLoss(id) {
  var W = clean(id, { mode: 'avalanche' }); W.dist = 20000;   // the avalanche at its full pace
  W.avGap = 900; var g0 = W.avGap; hold(120);
  var lost = g0 - G.debug().avGap; G.stop(); return lost;
}
var ah = avLoss('husky'), as = avLoss('snowcap');
ok(as > 0 && ah > 0 && ah < as * 0.5, 'two seconds at full pace: the snow gains ' + Math.round(ah / 8) + ' m on him, ' + Math.round(as / 8) + ' m on Snowcap');

skin('wolverine', 'her nose finds far more ice cubes with something frozen inside');
var fw = count('wolverine', 'find', 40000, 91), fs = count('snowcap', 'find', 40000, 91);
ok(fs > 0 && fw > fs * 1.5, 'on the same long hill: ' + fw + ' finds for her, ' + fs + ' for Snowcap');

skin('monkey', 'geysers stay up twice as long for her, and catch her from further away');
function geyserThrow(id, off) {
  var W = clean(id), D = W.dist;
  /* a geyser whose spout, as she reaches it, is in the part of its turn
     that is down for anyone else and still up for her */
  var d = 0;
  for (var c = D + 80; c < D + 400 && !d; c++) {
    var lo = ((((c - 45) * 0.18 + c * 0.7) % 170) + 170) % 170 / 170, hi = (((c + 45) * 0.18 + c * 0.7) % 170) / 170;
    if (lo > 0.36 && hi < 0.6 && hi > lo) d = c;
  }
  W.objects.push({ t: 'geyser', x: W.px + (off || 0), d: d, r: 42, ph: 0 });
  hold(Math.round((d - D) / Math.max(1, W.speed)) + 30);
  var n = G.debug().geyserThrows || 0; G.stop(); return n;
}
ok(geyserThrow('monkey') === 1 && geyserThrow('snowcap') === 0, 'a geyser just past its burst still throws her; Snowcap rides over it');
function geyserCatch(id) {
  var W = clean(id), d = 0;
  for (var c = W.dist + 80; c < W.dist + 400 && !d; c++) if ((((c - 45) * 0.18 + c * 0.7) % 170) / 170 < 0.04) d = c;
  W.objects.push({ t: 'geyser', x: W.px + 48, d: d, r: 42, ph: 0 });   // outside Snowcap's catch (42.8), inside hers (53.3)
  hold(Math.round((d - W.dist) / Math.max(1, W.speed)) + 30);
  var n = G.debug().geyserThrows || 0; G.stop(); return n;
}
ok(geyserCatch('monkey') === 1 && geyserCatch('snowcap') === 0, 'one a little off her line catches her and not Snowcap');
function geysers(id, lv) {
  if (lv) G.setLevels(lv);
  var n = count(id, 'geyser', 30000); G.setLevels({}); return n;
}
var gm = geysers('monkey'), gs = geysers('snowcap'), gm10 = geysers('monkey', { monkey: 10 });
ok(gm > gs * 2 && gm10 > gm * 1.5, 'and on the same hill far more geysers rise for her: ' + gs + ' for Snowcap, ' + gm + ' for her, ' + gm10 + ' at level 10');

skin('raven', 'never falls into a crevasse: he glides over it');
function crevasse(id) {
  var W = clean(id);
  W.objects.push({ t: 'crevasse', x: 0, d: W.dist + 40, span: 150, passed: false });
  hold(140);
  var w = G.debug(), r = { alive: w.state === 'run', glides: w.glides || 0 }; G.stop(); return r;
}
var cr = crevasse('raven'), cs2 = crevasse('snowcap');
ok(cr.alive && cr.glides === 1 && !cs2.alive, 'a crevasse with no ramp and no span: he glides over, Snowcap falls in');
function spine(id, lv, twice) {
  if (lv) G.setLevels(lv);
  var W = clean(id);
  /* a spine of rock right ahead of him, on his line */
  function put() {
    W = G.debug(); W.invuln = 0; W.grace = 0;
    W.objects.push({ t: 'nunatak', rel: W.px - G._chuteAt(W.dist), x: W.px, d: W.dist + 40, span: 400, w: 120, ph: 0, el: [1, 1, 1, 1, 1, 1], er: [1, 1, 1, 1, 1, 1] });
  }
  put(); hold(160);
  if (twice && G.debug().state === 'run') { put(); hold(160); }   // and, once down, another
  var w = G.debug(), r = { alive: w.state === 'run', spineGlides: w.spineGlides || 0 }; G.stop(); G.setLevels({}); return r;
}
var rv5 = spine('raven', { raven: 5 }), rv4 = spine('raven', { raven: 4 }), rvs = spine('snowcap');
ok(rv5.alive && rv5.spineGlides === 1 && !rv4.alive && !rvs.alive, 'from level 5 he glides over the spine of rock that stops him at 4 and stops Snowcap');
var rvT = spine('raven', { raven: 10 }, true);
ok(!rvT.alive && rvT.spineGlides === 1, 'and not twice in a row: a second spine a moment later still stops him');

skin('bear', 'a wide bridge of ice waits for him on most crevasses');
var cb2 = crossings('bear');
ok(cs.spanX > 0 && Math.abs(cs.spanX - 1) < 0.02 && Math.abs(cb2.spanX - 1.7) < 0.02,
   'his span is 1.7 times what Snowcap\'s would be on the same opening (' + cb2.spanX.toFixed(2) + ', Snowcap\'s ' + cs.spanX.toFixed(2) + ')');
var shB = cb2.spans / (cb2.ramps + cb2.spans), shS2 = cs.spans / (cs.ramps + cs.spans);
ok(shB > 0.6 && shB > shS2 + 0.12, 'and his span is on ' + Math.round(shB * 100) + '% of the crevasses, Snowcap\'s on ' + Math.round(shS2 * 100) + '%');
var cb10 = crossings('bear', { bear: 10 });
ok(cb10.ramps === 0 && cb10.spans > (cb2.ramps + cb2.spans) * 1.15, 'at level 10 his span on every crevasse, and more of them: ' + cb10.spans + ' spans, ' + cb10.ramps + ' ramps');
ok(cb2.ramps + cb2.spans > (cs.ramps + cs.spans) * 1.15, 'and his hill has more crevasses: ' + (cb2.ramps + cb2.spans) + ' against Snowcap\'s ' + (cs.ramps + cs.spans));

skin('mammoth', 'smashes through boulders, and finds fish in every one');
function boulder(id, kind, seed) {
  var W = clean(id, undefined, seed);
  W.invuln = 0; W.grace = 0;
  W.objects.push({ t: kind || 'rock', x: W.px, d: W.dist + 20, r: 30, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
  hold(12);
  var w = G.debug(), thrown = w.objects.filter(function (o) { return (o.t === 'fish' || o.t === 'gold') && o.bonus; }).length;
  var r = { alive: w.state === 'run', tramples: w.tramples || 0, thrown: thrown, score: w.score };
  G.stop(); return r;
}
var mb = boulder('mammoth'), sb3 = boulder('snowcap'), mt = boulder('mammoth', 'tree');
ok(mb.alive && mb.tramples === 1 && !sb3.alive, 'a boulder in his way breaks; the same one stops Snowcap');
ok(mb.thrown >= 1 && mb.thrown <= 3, 'and it throws out fish: ' + mb.thrown);
var many = 0, runs = 8;
for (var mr = 0; mr < runs; mr++) if (boulder('mammoth', 'rock', 300 + mr).thrown > 0) many++;
ok(many === runs, 'every boulder he breaks has fish in it (' + many + ' of ' + runs + ')');
ok(!mt.alive, 'but a pine still stops him');
function pine(id, lv, r) {
  if (lv) G.setLevels(lv);
  var W = clean(id); W.invuln = 0; W.grace = 0;
  W.objects.push({ t: 'tree', x: W.px, d: W.dist + 20, r: r, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
  hold(12); var alive = G.debug().state === 'run'; G.stop(); G.setLevels({}); return alive;
}
ok(pine('mammoth', { mammoth: 5 }, 27) && !pine('mammoth', { mammoth: 4 }, 27) && !pine('snowcap', { mammoth: 10 }, 27),
   'from level 5 a small pine breaks under him (at 4 it still stops him, and Snowcap)');
ok(pine('mammoth', { mammoth: 10 }, 36) && !pine('mammoth', { mammoth: 10 }, 40), 'at level 10 most pines do, the biggest still stops him');

/* ---- the arctic fox (1.3.16) ---- */
skin('fox', 'just before a crash, time slows for a moment');
/* A boulder a second ahead on the line he is drifting along, and a tap
   away from it that comes late, on the same frame for him and for Snowcap
   (a player who sees it late). Then, if he is still up, a second boulder
   on his line right after: the moment does not come again so soon. */
function lateTap(id, tapF, opts) {
  opts = opts || {};
  var W = clean(id); W.invuln = 0; W.grace = 0;
  if (opts.shield) W.shield = 1;
  function ahead(w) {
    var x = w.px, v = w.vx, tr = G._turnRate(), sp = w.speed, aim = w.dir * K.DRIFT * sp;
    for (var k = 0; k < 60; k++) { v += (aim - v) * tr; x += v; }
    /* the run's sway carries him on the way there (1.3.18), so the boulder
       goes where he will be, not where the drift alone would take him */
    x += G._chuteAt(w.dist + sp * 60) - G._chuteAt(w.dist);
    w.objects.push({ t: 'rock', x: x, d: w.dist + sp * 60, r: 30, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
  }
  ahead(W);
  var sp0 = W.speed, low = 9, f, w;
  for (f = 0; f < 200; f++) {
    w = G.debug(); if (!w || w.state !== 'run') break;
    if (f === tapF) G.tap();
    low = Math.min(low, w.speed); H.frames(1);
  }
  w = G.debug();
  var r = { alive: w.state === 'run', moments: w.reflexes, saves: w.reflexSaves, slow: low / sp0 };
  if (opts.again && r.alive) {                     // straight at a boulder just ahead, at once
    w.invuln = 0; w.grace = 0;
    w.objects.push({ t: 'rock', x: w.px, d: w.dist + 30, r: 30, rot: 0, pts: [1, 1, 1, 1, 1, 1, 1, 1, 1] });
    hold(30);
    r.moments2 = G.debug().reflexes; r.alive2 = G.debug().state === 'run';
  }
  G.stop(); return r;
}
var fx1 = lateTap('fox', 50, { again: true }), sn1 = lateTap('snowcap', 50);
ok(fx1.moments === 1 && sn1.moments === 0 && fx1.slow < 0.45,
   'a boulder on his line: time slows for him (the hill to ' + Math.round(fx1.slow * 100) + '% of its pace), never for Snowcap');
ok(fx1.alive && fx1.saves === 1 && !sn1.alive, 'and a tap too late for Snowcap is in time for him');
ok(fx1.moments2 === 1 && !fx1.alive2, 'not again so soon: a second boulder on his line a moment later stops him');
var fx2 = lateTap('fox', 999);
ok(fx2.moments === 1 && !fx2.alive && fx2.saves === 0, 'it only gives him time: if he never turns, the boulder still stops him, and no save is counted');
ok(lateTap('fox', 50, { shield: 1 }).moments === 0, 'with a bubble to burst, the moment does not come');

/* ---- the pika (1.3.19) ---- */
skin('pika', 'the first fish of every run pay triple, not double');
/* one fish caught as the run's n-th: what it pays */
function nth(id, n, lv) {
  var lv0 = {}; if (lv) lv0[id] = lv; G.setLevels(lv0);
  var W = clean(id); W.fish = n - 1;
  W.objects.push({ t: 'fish', x: W.px, d: W.dist + 12, r: 15, got: false, ph: 0 });
  var c0 = W.coins; hold(20);
  var D = G.debug(), r = { pay: D.coins - c0, triples: D.triples }; G.stop(); G.setLevels({}); return r;
}
var pk1 = nth('pika', 1), sc1 = nth('snowcap', 1);
ok(pk1.pay === 3 && sc1.pay === 2 && pk1.triples === 1 && sc1.triples === 0,
   'the first fish of a run: ' + pk1.pay + ' to him, ' + sc1.pay + ' to Snowcap, and counted');
ok(nth('pika', 20).pay === 3 && nth('pika', 21).pay === 1 && nth('snowcap', 21).pay === 1,
   'triple to the 20th, then one fish a fish, as for anyone');
ok(nth('pika', 35, 10).pay === 3 && nth('pika', 36, 10).pay === 1, 'at level 10, triple to the 35th');

/* ---- the rule for new creatures ----
   Every creature brings something of its own. A new one must carry at
   least one perk key no other creature has — a new mechanic, not a reused
   one with a different coat — and no two creatures may have the very same
   perk. The eighteen below were in the catalogue when the rule was made
   (Aurora is two proved perks together, on purpose); add a new creature's
   id here only once its new perk is in game.js, skinsafe.js and above. */
var FOUNDING = ['snowcap', 'mitten', 'puffin', 'seal', 'lemming', 'muskox', 'bubbles', 'otter', 'hare',
                'leopard', 'compass', 'owl', 'walrus', 'narwhal', 'reindeer', 'emperor', 'orca', 'aurora', 'dragon'];
/* (the newer ones, each proved here first: the fox's reflex, 1.3.16, and
   the pika's tripleFirst, 1.3.19, are keys no one else has, and are not
   in this list) */
console.log('\nthe rule for new creatures');
var sets = {}, keyOwners = {};
SKINS.forEach(function (sk) {
  var keys = Object.keys(sk.perk || {}).sort();
  var sig = keys.map(function (k) { return k + '=' + sk.perk[k]; }).join(',');
  (sets[sig] = sets[sig] || []).push(sk.id);
  keys.forEach(function (k) { (keyOwners[k] = keyOwners[k] || []).push(sk.id); });
});
var twins = Object.keys(sets).filter(function (k) { return sets[k].length > 1; });
ok(!twins.length, 'no two creatures have the very same perk' + (twins.length ? ' (' + twins.map(function (k) { return sets[k].join(' = '); }).join('; ') + ')' : ''));
ok(SKINS.every(function (sk) { return sk.id === 'snowcap' || Object.keys(sk.perk || {}).length; }),
   'every creature but Snowcap has a perk');
SKINS.forEach(function (sk) {
  if (FOUNDING.indexOf(sk.id) >= 0) return;
  var own = Object.keys(sk.perk || {}).filter(function (k) { return keyOwners[k].length === 1; });
  ok(own.length > 0, sk.id + ' is new, and brings a perk no other creature has' +
     (own.length ? ' (' + own.join(', ') + ')' : ' — it only reuses ' + Object.keys(sk.perk || {}).join(', ')));
});

var missing = SKINS.filter(function (s) { return !covered[s.id]; }).map(function (s) { return s.id; });
console.log('');
ok(!missing.length, 'every creature in the catalogue has a check here' + (missing.length ? ' (missing: ' + missing.join(', ') + ')' : ' (' + SKINS.length + ')'));

console.log('\n' + (fail ? fail + ' FAILURE(S)' : 'perk checks passed'));
process.exit(fail ? 1 : 0);
