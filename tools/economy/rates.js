/* ===========================================================
   tools/economy/rates.js — what a creature earns, measured with the
   game's own engine (the bot of the price audits: SYSTEMS rows 208,
   238, 241, 248)
   -----------------------------------------------------------
     node tools/economy/rates.js <rider> <runs> <ids> [levels] [max]

   rider   first-timer | casual | good
   runs    how many Freeride runs per creature and level (30 for a
           creature's own numbers; 60 to tell levels 5 and 10 apart,
           a run's length is only good to some 3 s at that)
   ids     creature ids, comma separated (snowcap,fox)
   levels  the creature's levels to ride at, comma separated (1,5,10)
   max     every upgrade at 10 (the boosts)

   MEDAL=magnet in the environment rides every creature with that
   medallion on (js/medals.js).

   One JSON line per creature and level: fish, golden fish and finds an
   hour, the run's seconds and score, and the counts a perk shows in
   (saved, jumps, glides, geyser throws, smashes, the fox's saves in
   slow motion) and what ended the
   runs. A line with level 1 and no `max` is what tools/economy/sim.py
   reads: add it to data/rates.jsonl.
   =========================================================== */
var H = require('../../test/harness.js'); var G = global.Game;
var MEDAL = null;
if (process.env.MEDAL) {
  eval(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'js', 'medals.js'), 'utf8'));
  MEDAL = medalById(process.env.MEDAL);
  if (!MEDAL) { console.error('no medallion ' + process.env.MEDAL); process.exit(1); }
}
var K0 = (H.setSeed(1), G.start(0, {}), G._consts()); G.stop();
var DRIFT = K0.DRIFT;
var PROFILES = {
  'first-timer': { aim: 110, hold: 34, react: 16, fumble: 0.22, dead: 22 },
  'casual':      { aim:  70, hold: 26, react: 11, fumble: 0.12, dead: 14 },
  'good':        { aim:  40, hold: 20, react:  7, fumble: 0.05, dead: 8 }
};
function nextRow(W) { for (var i = 0; i < W.rows.length; i++) if (W.rows[i].d > W.dist + 30) return W.rows[i]; return null; }
function miss(W, dir, fr, t) {
  var x = W.px, v = W.vx, tr = G._turnRate();
  for (var k = 0; k < fr; k++) { v += (dir * DRIFT * W.speed - v) * tr; x += v; }
  return Math.abs(x - t);
}
function run(seed, P, id, lv, boosts) {
  H.setSeed(seed); if (G.setBoosts) G.setBoosts(boosts);
  var LO = {}; LO[id] = lv; if (G.setLevels) G.setLevels(LO);
  if (G.setMedal) G.setMedal(MEDAL);
  G.start(0, {}, id);
  var cool = 0, aim = 0, reRoll = 0, f, hits = {};
  for (f = 0; f < 108000; f++) {
    var W = G.debug(); if (!W) break;
    if (W.state !== 'run') { hits[W.hitBy || W.state] = (hits[W.hitBy || W.state] || 0) + 1; break; }
    if (cool > 0) cool--;
    else {
      var row = nextRow(W);
      if (row) {
        if (--reRoll <= 0) { aim = (Math.random() - 0.5) * P.aim; reRoll = P.hold; }
        var t = G._chuteAt(row.d) + row.gap, fr = Math.max(1, Math.round((row.d - W.dist) / W.speed));
        if (miss(W, -W.dir, fr, t) < miss(W, W.dir, fr, t) - P.dead) {
          if (Math.random() < P.fumble) cool = P.react + 4; else { G.tap(); cool = P.react; }
        }
      }
    }
    H.frames(1);
  }
  var W2 = G.debug();
  var o = { coins: W2.coins, gold: W2.gold, finds: W2.finds || 0, s: f / 60, score: W2.score,
            saved: W2.saved || 0, jumps: W2.jumps || 0, glides: W2.glides || 0,
            geys: W2.geyserThrows || 0, smash: W2.tramples || 0, reflex: W2.reflexSaves || 0, hits: hits };
  G.stop(); return o;
}

var who = process.argv[2], n = +process.argv[3], ids = (process.argv[4] || '').split(',');
var lvs = (process.argv[5] || '1').split(',').map(Number), maxUp = process.argv.indexOf('max') > 5;
if (!PROFILES[who] || !(n > 0) || !ids[0]) {
  console.error('usage: node tools/economy/rates.js <first-timer|casual|good> <runs> <ids> [levels] [max]');
  process.exit(2);
}
var boosts = maxUp ? { rush: 10, chill: 10, twin: 10, call: 10, clock: 10 } : {};
ids.forEach(function (id) {
  lvs.forEach(function (lv) {
    var T = {}, HT = {};
    for (var i = 0; i < n; i++) {
      var r = run(5000 + i * 61, PROFILES[who], id, lv, boosts);
      for (var k in r) if (k !== 'hits') T[k] = (T[k] || 0) + r[k];
      for (var h in r.hits) HT[h] = (HT[h] || 0) + r.hits[h];
    }
    console.log(JSON.stringify({
      who: who, id: id, lv: lv, up: maxUp ? 10 : 0, n: n,
      fishH: Math.round(T.coins * 3600 / T.s), goldH: +(T.gold * 3600 / T.s).toFixed(1),
      findsH: +(T.finds * 3600 / T.s).toFixed(1), secs: +(T.s / n).toFixed(1), score: Math.round(T.score / n),
      saved: +(T.saved / n).toFixed(2), jumps: +(T.jumps / n).toFixed(2), glides: +(T.glides / n).toFixed(2),
      geys: +(T.geys / n).toFixed(2), smash: +(T.smash / n).toFixed(2), reflex: +(T.reflex / n).toFixed(2), hits: HT
    }));
  });
});
