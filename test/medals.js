/* ===========================================================
   medals.js — medallions (js/medals.js; the owner, 16 Dec 2026)
   -----------------------------------------------------------
   Six parts of one kind make a medallion of the player's choice; it is
   put on one creature and moved from one to another. The Magnet: fish
   from 1.6x further, golden fish 1.2x, the larger of it and the
   creature's own reach, never the two multiplied.
   =========================================================== */
var H = require('./harness.js'); var G = global.Game;
var fs = require('fs'), path = require('path');
eval(fs.readFileSync(path.join(__dirname, '..', 'js', 'medals.js'), 'utf8'));
var fail = 0;
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }

console.log('A. parts, making, putting on, moving');
var m = medalFresh();
ok(m.parts === 0 && !medalMade(m, 'magnet'), 'a new save: no parts, no medallion');
m.parts = MEDAL_PARTS - 1;
ok(!medalMake(m, 'magnet') && m.parts === MEDAL_PARTS - 1, 'five parts make nothing');
m.parts = MEDAL_PARTS + 2;
ok(medalMake(m, 'magnet') && m.parts === 2 && medalMade(m, 'magnet') && medalOn(m, 'fox') === '',
   'six make the Magnet, on no one yet, the rest kept (' + m.parts + ')');
ok(!medalMake(m, 'magnet'), 'and it is made once');
m.parts += 3;
ok(m.parts === 5 && medalMade(m, 'magnet'), 'parts still gathered with the Magnet made, kept for the next medallion (' + m.parts + ')');
ok(!medalMake(m, 'nothing'), 'a medallion that is not there cannot be made');
ok(medalPut(m, 'magnet', 'fox') && medalOn(m, 'fox') === 'magnet', 'put on the fox');
ok(medalPut(m, 'magnet', 'snowcap') && medalOn(m, 'snowcap') === 'magnet' && medalOn(m, 'fox') === '',
   'moved to Snowcap, off the fox');
ok(medalOff(m, 'magnet') && medalOn(m, 'snowcap') === '', 'taken off');

console.log('\nB. an old or a strange save');
function isC(id) { return !!skinById(id) && skinById(id).id === id; }
ok(JSON.stringify(medalAdopt(undefined, isC)) === JSON.stringify(medalFresh()), 'no medallions in it: a fresh start');
var a = medalAdopt({ parts: '7', own: { magnet: 'fox', comet: 'hare' } }, isC);
ok(a.parts === 7 && a.own.magnet === 'fox' && !('comet' in a.own), 'parts read, the Magnet on the fox, an unknown medallion dropped');
a = medalAdopt({ parts: -3, own: { magnet: 'nobody' } }, isC);
ok(a.parts === 0 && a.own.magnet === '', 'parts never below 0; on a creature that is not there: made, on no one');
a = medalAdopt({ parts: 1e9, own: 'x' }, isC);
ok(a.parts === 999 && !medalMade(a, 'magnet'), 'parts kept sensible, a broken list read as none');
/* the first part and the tour, once (17 Dec 2026): a 1.3.16 save has no
   intro and gets them; a save that has had them keeps that */
ok(medalFresh().intro === 0 && medalAdopt({ parts: 2, own: {} }, isC).intro === 0, 'a new or a 1.3.16 save: the first part still to come');
ok(medalAdopt({ intro: 1 }, isC).intro === 1 && medalAdopt({ intro: '2' }, isC).intro === 2, 'given, and the tour seen, both kept');
ok(medalAdopt({ intro: 9 }, isC).intro === 2 && medalAdopt({ intro: -1 }, isC).intro === 0, 'a strange value read as the nearest');

console.log('\nC. the Magnet on the hill');
var K = (H.setSeed(1), G.start(0, {}), G._consts()); G.stop();
function nextRow(W) { for (var i = 0; i < W.rows.length; i++) if (W.rows[i].d > W.dist + 30) return W.rows[i]; return null; }
function steer(W) {
  var r = nextRow(W); if (!r) return;
  var t = G._chuteAt(r.d) + r.gap, fr = Math.max(1, Math.round((r.d - W.dist) / W.speed)), tr = G._turnRate();
  function d(s) { var x = W.px, v = W.vx; for (var k = 0; k < fr; k++) { v += (s * K.DRIFT * W.speed - v) * tr; x += v; } return Math.abs(x - t); }
  if (d(-W.dir) < d(W.dir) - 6) G.tap();
}
function ride(seed, skin, medal) {
  H.setSeed(seed); G.setLevels({}); G.setMedal(medal ? medalById(medal) : null);
  G.start(0, {}, skin);
  var seen = {}, sig = [];
  for (var f = 0; f < 2600; f++) {
    var W = G.debug(); if (!W || W.state !== 'run') break;
    W.rows.forEach(function (r) { var k = Math.round(r.d); if (!seen[k]) { seen[k] = 1; sig.push(k + ':' + Math.round(r.gap)); } });
    steer(W); H.frames(1);
  }
  var W2 = G.debug(), o = { sig: sig.join('|'), rows: sig.length, fish: W2.fish, gold: W2.gold };
  G.stop(); G.setMedal(null);
  return o;
}
var fishA = 0, fishB = 0, goldA = 0, goldB = 0, same = true, rows = 0;
[77, 78, 79, 80, 81, 82].forEach(function (seed) {
  var x = ride(seed, 'snowcap', ''), y = ride(seed, 'snowcap', 'magnet');
  same = same && x.sig === y.sig; rows += x.rows;
  fishA += x.fish; fishB += y.fish; goldA += x.gold; goldB += y.gold;
});
ok(same && rows > 100, 'Snowcap with and without the Magnet rides the same hill (' + rows + ' rows, six seeds)');
ok(fishB > fishA * 1.08, 'with it he takes more fish (' + fishB + ' vs ' + fishA + ')');
ok(goldB >= goldA, 'and at least as many golden fish (' + goldB + ' vs ' + goldA + ')');
var mA = 0, mB = 0;
[77, 78, 79].forEach(function (seed) { mA += ride(seed, 'mitten', '').fish; mB += ride(seed, 'mitten', 'magnet').fish; });
ok(mA === mB, 'on Mitten, whose reach is longer, it adds nothing to her fish (' + mB + ' vs ' + mA + '): the larger reach, not the two multiplied');
G.setMedal(medalById('magnet')); G.setMedal(null);
var c1 = ride(77, 'snowcap', '');
ok(c1.fish === ride(77, 'snowcap', '').fish, 'taken off, he is as he was');

console.log('\nD. the Golden Hook on the hill (24 Dec 2026)');
/* golden fish come only past the first stretch of a run: a long ride, kept going, counting the
   golden fish laid on the hill (not only those he catches) */
function goldsLaid(seed, skin, medal) {
  H.setSeed(seed); G.setLevels({}); G.setMedal(medal ? medalById(medal) : null);
  G.start(0, {}, skin); G.tap();
  var laid = [], rows = 0, seen = {};
  for (var f = 0; f < 9000; f++) {
    var W = G.debug(); if (!W || W.state !== 'run') break;
    W.invuln = 1e9; W.grace = 1e9;
    W.rows.forEach(function (r) { var k = Math.round(r.d); if (!seen[k]) { seen[k] = 1; rows++; } });
    W.objects.forEach(function (o) { if (o.t === 'gold' && laid.indexOf(o) < 0) laid.push(o); });
    steer(W); H.frames(1);
  }
  G.stop(); G.setMedal(null);
  return { gold: laid.length, rows: rows };
}
var hA = 0, hB = 0, hRows = true;
[77, 78, 79, 80].forEach(function (seed) {
  var x = goldsLaid(seed, 'snowcap', ''), y = goldsLaid(seed, 'snowcap', 'hook');
  hRows = hRows && x.rows === y.rows && x.rows > 60;
  hA += x.gold; hB += y.gold;
});
var fA = 0, fB = 0, hSame = true;
[77, 78, 79].forEach(function (seed) { var x = ride(seed, 'snowcap', ''), y = ride(seed, 'snowcap', 'hook'); hSame = hSame && x.sig === y.sig; fA += x.fish; fB += y.fish; });
ok(hSame && hRows, 'Snowcap with and without the Hook rides the same hill');
ok(hB > hA * 1.12, 'with it more golden fish are laid on the hill (' + hB + ' vs ' + hA + ' in four long rides)');
ok(fA === fB, 'and the same fish (' + fB + ' vs ' + fA + '): it gives golden fish, not reach');
/* the same run twice in a row does not lay exactly the same golden fish in this harness (59 and
   58 for Seal on seed 78, no medallion either time), so the Seal is checked on the rule itself */
function goldRateOn(skin, medal) {
  H.setSeed(5); G.setLevels({}); G.setMedal(medal ? medalById(medal) : null); G.start(0, {}, skin);
  var g = G._perk().goldRate || 1; G.stop(); G.setMedal(null); return g;
}
var sealOwn = goldRateOn('seal', ''), sealHook = goldRateOn('seal', 'hook'), snowHook = goldRateOn('snowcap', 'hook');
ok(sealOwn >= 2.4 && sealHook === sealOwn && snowHook === 1.3,
   'on Seal, whose golden fish come ' + sealOwn + 'x as often, it adds nothing (' + sealHook + '); on Snowcap 1x becomes ' + snowHook + 'x: the larger, not the two multiplied');
var hk = medalById('hook');
ok(hk && hk.goldRate > 1 && !hk.reach && !hk.goldReach, 'the Hook: golden fish more often, and nothing else');
var mm = medalFresh(); mm.parts = MEDAL_PARTS * 2;
ok(medalMake(mm, 'magnet') && medalMake(mm, 'hook') && medalPut(mm, 'magnet', 'fox') && medalPut(mm, 'hook', 'fox') && medalOn(mm, 'fox') === 'hook' && mm.own.magnet === '',
   'both made, one creature wears one: the Hook put on the fox takes the Magnet off him');
var langs = ['', '-ro', '-es', '-pt', '-de'].map(function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', 'i18n' + f + '.js'), 'utf8'); });
ok(langs.every(function (src) { return /'med\.hook\.name':/.test(src) && /'med\.hook\.text':/.test(src); }) && /'med\.hook\.name': \{ en: '[^']+', ru: '[^']+' \}/.test(langs[0]),
   'its name and what it does in all six languages');

console.log('\n' + (fail ? fail + ' FAILURE(S)' : 'medallion checks passed'));
process.exit(fail ? 1 : 0);
