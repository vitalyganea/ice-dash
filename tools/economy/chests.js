// The chests' prices against what is in them (the owner's audit, 17 Dec 2026,
// SYSTEMS 261): the game's own chest rolls (ui.js chestRoll, rareRoll,
// buyChest, giftRoll; copied here, keep them in step) many times over, with
// the catalogue from js/skins.js and the prices and odds read from js/ui.js.
//   node tools/economy/chests.js                      as the game has it
//   PRICES=350,700,1500 node tools/economy/chests.js  other prices
var fs = require('fs'), path = require('path');
var G = path.join(__dirname, '..', '..') + path.sep;
var UI = ['ui.js'].concat(fs.readdirSync(G + 'js').filter(function (f) { return /^ui-.*\.js$/.test(f); }))
  .map(function (f) { return fs.readFileSync(G + 'js/' + f, 'utf8'); }).join('\n');   // ui.js and its parts (SYSTEMS 263)
global.window = global; global.document = {};
eval(fs.readFileSync(G + 'js/skins.js', 'utf8') + '; global.FRAMES=FRAMES; global.FRAME_RAR=FRAME_RAR; global.ALT_SKINS=ALT_SKINS; global.RARITIES=RARITIES; global.SKINS=SKINS; global.TITLES=TITLES; global.ribbonRar=ribbonRar;');

var CHESTS = eval(UI.match(/var CHESTS = (\[[^\]]*\])/)[1]);
if (process.env.PRICES) process.env.PRICES.split(',').map(Number).forEach(function (p, i) { CHESTS[i].price = p; });
var PRIZE_ODDS = eval(UI.match(/var PRIZE_ODDS = (\[[^;]*\]);/)[1]);   // the owner's chances, 17 Dec 2026
var RARE_SKIN = +UI.match(/RARE_SKIN = ([\d.]+)/)[1], RARE_FRAME = +UI.match(/RARE_FRAME = ([\d.]+)/)[1];
var RARE_RIB = +((UI.match(/RARE_RIB = ([\d.]+)/) || [0, 0])[1]);   // ribbons in chests (24 Dec 2026)
var RAR_WEIGHT = eval('(' + UI.match(/var RAR_WEIGHT = (\{[^}]*\})/)[1] + ')');
var LIFE_PRICE = +UI.match(/LIFE_PRICE = (\d+)/)[1];
// earning per hour, casual on Snowcap, as sim.py has it: fish from rates.jsonl,
// golden fish from the big samples (gold-big.jsonl)
var FISH_H = 0, GOLD_H, gs = [0, 0];
fs.readFileSync(__dirname + '/data/rates.jsonl', 'utf8').split('\n').forEach(function (l) {
  if (l[0] !== '{') return; var o = JSON.parse(l); if (o.who === 'casual' && o.id === 'snowcap' && o.up === 0) FISH_H = o.fishH; });
fs.readFileSync(__dirname + '/data/gold-big.jsonl', 'utf8').split('\n').forEach(function (l) {
  if (l[0] !== '{') return; var o = JSON.parse(l); if (o.who === 'casual') { gs[0] += o.goldH * o.secs * o.n; gs[1] += o.secs * o.n; } });
GOLD_H = gs[0] / gs[1];
var GOLD_IN_FISH = FISH_H / GOLD_H;                          // fish of play a golden fish is worth

var R = Math.random;
function mkState(opts) {
  return { frames: new Set(opts.frames || ['ice']), alts: new Set(opts.alts || []), ribs: new Set(opts.ribs || []), owned: opts.owned || ['snowcap'], };
}
function rareRoll(S, taken) {
  var r = R(), pool, kind;
  if (r < RARE_SKIN) {
    kind = 'skin';
    pool = ALT_SKINS.filter(function (A) { return S.owned.indexOf(A.of) >= 0 && !S.alts.has(A.id) && taken.indexOf(A.id) < 0; });
  } else if (r < RARE_SKIN + RARE_FRAME) {
    kind = 'frame';
    var all = FRAMES.filter(function (F) { return (F.currency === 'fish' || F.currency === 'gold' || F.currency === 'chest') && !S.frames.has(F.id) && taken.indexOf(F.id) < 0; });
    var tiers = RARITIES.filter(function (T) { return all.some(function (F) { return FRAME_RAR[F.id] === T; }); });
    if (tiers.length) {
      var tw = 0, x, tier = tiers[tiers.length - 1];
      tiers.forEach(function (T) { tw += RAR_WEIGHT[T]; });
      x = R() * tw;
      for (var i = 0; i < tiers.length; i++) { x -= RAR_WEIGHT[tiers[i]]; if (x < 0) { tier = tiers[i]; break; } }
      pool = all.filter(function (F) { return FRAME_RAR[F.id] === tier; });
    }
  } else if (r < RARE_SKIN + RARE_FRAME + RARE_RIB) {
    kind = 'rib';
    var rall = TITLES.filter(function (T) { return T.rib && !S.ribs.has(T.id) && taken.indexOf(T.id) < 0; });
    var rt = RARITIES.filter(function (T) { return rall.some(function (L) { return ribbonRar(L) === T; }); });
    if (rt.length) {
      var rw = 0, y, rtier = rt[rt.length - 1];
      rt.forEach(function (T) { rw += RAR_WEIGHT[T]; });
      y = R() * rw;
      for (var j = 0; j < rt.length; j++) { y -= RAR_WEIGHT[rt[j]]; if (y < 0) { rtier = rt[j]; break; } }
      pool = rall.filter(function (L) { return ribbonRar(L) === rtier; });
    }
  }
  if (!pool || !pool.length) return null;
  return { kind: kind, id: pool[Math.floor(R() * pool.length)].id };
}
function prizeKind() {
  var tot = 0, i;
  for (i = 0; i < PRIZE_ODDS.length; i++) tot += PRIZE_ODDS[i][1];
  var x = R() * tot;
  for (i = 0; i < PRIZE_ODDS.length; i++) { x -= PRIZE_ODDS[i][1]; if (x < 0) return PRIZE_ODDS[i][0]; }
  return 'fish';
}
function chestRoll(S, taken) {
  var rare = rareRoll(S, taken); if (rare) return rare;
  var k = prizeKind();
  if (k === 'part') return { kind: 'part', n: 1 };
  if (k === 'life') return { kind: 'life', n: 1 };
  if (k === 'gold') return { kind: 'gold', n: 3 + Math.floor(R() * 3) };
  return { kind: 'fish', n: 250 + 50 * Math.floor(R() * 6) };
}
function giftRoll(S) {
  var rare = rareRoll(S, []); if (rare) return rare;
  var k = prizeKind();
  if (k === 'part') return { kind: 'part', n: 1 };
  if (k === 'life') return { kind: 'life', n: 1 };
  if (k === 'gold') return { kind: 'gold', n: 1 };
  return { kind: 'fish', n: 50 + 10 * Math.floor(R() * 8) };
}
function openChest(S, ch) {
  var list = [];
  while (list.length < ch.n) list.push(chestRoll(S, list.filter(function (p) { return p.kind === 'skin' || p.kind === 'frame' || p.kind === 'rib'; }).map(function (p) { return p.id; })));
  list.forEach(function (p) { if (p.kind === 'skin') S.alts.add(p.id); if (p.kind === 'frame') S.frames.add(p.id); if (p.kind === 'rib') S.ribs.add(p.id); });
  return list;
}

var CHEST_FR = FRAMES.filter(function (F) { return F.currency === 'chest'; }).map(function (F) { return F.id; });
var LEG = CHEST_FR.filter(function (id) { return FRAME_RAR[id] === 'legendary'; });
var MARKET_FR = FRAMES.filter(function (F) { return F.currency === 'fish' || F.currency === 'gold'; }).map(function (F) { return F.id; });
var ALL_CRE = SKINS.map(function (S) { return S.id; });
var ALT_PRICE = {}; ALT_SKINS.forEach(function (A) { ALT_PRICE[A.id] = A.price; });
var FR_BY = {}; FRAMES.forEach(function (F) { FR_BY[F.id] = F; });

function fmt(n, d) { return n.toLocaleString('en-US', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }); }

/* 1. what a chest gives, on average (100,000 of each), endgame and early */
function contents(label, opts) {
  console.log('\n## ' + label);
  console.log('chest      price  fish back  golden  lives  parts  skins%  frames%  ribbons%  chest-only%  value(fish)  value/price');
  CHESTS.forEach(function (ch) {
    var N = 100000, t = { fish: 0, gold: 0, life: 0, part: 0, skin: 0, frame: 0, rib: 0, chestfr: 0, lookVal: 0 };
    for (var i = 0; i < N; i++) {
      var S = mkState(opts);
      openChest(S, ch).forEach(function (p) {
        if (p.kind === 'fish') t.fish += p.n; else if (p.kind === 'gold') t.gold += p.n; else if (p.kind === 'life') t.life++;
        else if (p.kind === 'part') t.part++;
        else if (p.kind === 'skin') { t.skin++; t.lookVal += ALT_PRICE[p.id] * GOLD_IN_FISH; }
        else if (p.kind === 'rib') { t.rib++; var RT = TITLES.filter(function (T) { return T.id === p.id; })[0]; t.lookVal += RT.price * GOLD_IN_FISH; }
        else { t.frame++; var F = FR_BY[p.id]; if (F.currency === 'chest') t.chestfr++; else t.lookVal += F.currency === 'gold' ? F.price * GOLD_IN_FISH : F.price; }
      });
    }
    var val = (t.fish + t.gold * GOLD_IN_FISH + t.life * LIFE_PRICE + t.lookVal) / N;   // parts and chest-only frames not counted in fish
    console.log(('lv' + ch.lv + ' (' + ch.n + ')').padEnd(10) + String(ch.price).padStart(6) + fmt(t.fish / N).padStart(11) + fmt(t.gold / N, 1).padStart(8) +
      fmt(t.life / N, 2).padStart(7) + fmt(t.part / N, 2).padStart(7) + fmt(100 * t.skin / N, 1).padStart(8) + fmt(100 * t.frame / N, 1).padStart(9) + fmt(100 * t.rib / N, 1).padStart(10) +
      fmt(100 * t.chestfr / N, 2).padStart(13) + fmt(val).padStart(13) + fmt(val / ch.price, 2).padStart(13));
  });
}
var endgame = { frames: MARKET_FR.slice(), alts: ALT_SKINS.map(function (A) { return A.id; }), owned: ALL_CRE };
var early = { frames: ['ice'], alts: [], owned: ['snowcap', 'mitten', 'puffin', 'seal'] };
contents('what one chest gives on average: a player past the Market (every creature, skin and Market frame had, medallions made)', endgame);
contents('the same for an early player (4 creatures, no skins, no frames, a medallion to make)', early);

/* 2. how long the chest frames take: every fish of an hour's play into chests */
function collect(label, ch, opts, hoursCap) {
  var runs = 400, res = { first: [], ten: [], half: [], all: [], legAll: [], firstLeg: [] };
  for (var k = 0; k < runs; k++) {
    var S = mkState(opts), fish = 0, h = 0, got = 0, leg = 0, done = false, step = 1 / 60;
    var mark = { first: null, ten: null, half: null, all: null, legAll: null, firstLeg: null };
    while (h < hoursCap && !done) {
      fish += FISH_H * step; h += step;
      while (fish >= ch.price) {
        fish -= ch.price;
        openChest(S, ch).forEach(function (p) {
          if (p.kind === 'frame' && FR_BY[p.id].currency === 'chest') {
            got++; if (FRAME_RAR[p.id] === 'legendary') leg++;
            if (got === 1 && mark.first === null) mark.first = h;
            if (FRAME_RAR[p.id] === 'legendary' && leg === 1) mark.firstLeg = h;
            if (got === 10) mark.ten = h; if (got === 25) mark.half = h; if (got === CHEST_FR.length) { mark.all = h; done = true; }
            if (leg === LEG.length) mark.legAll = h;
          }
        });
      }
    }
    Object.keys(mark).forEach(function (m) { res[m].push(mark[m] === null ? Infinity : mark[m]); });
  }
  function med(a) { a = a.slice().sort(function (x, y) { return x - y; }); var v = a[Math.floor(a.length / 2)]; return v === Infinity ? '> ' + hoursCap : fmt(v, 0); }
  console.log(label.padEnd(44) + med(res.first).padStart(8) + med(res.firstLeg).padStart(10) + med(res.ten).padStart(8) + med(res.half).padStart(8) + med(res.all).padStart(9) + med(res.legAll).padStart(10));
}
console.log('\n## hours of casual play (' + fmt(FISH_H) + ' fish/h, all of it into one kind of chest) to the chest-only frames, median of 400 players');
console.log('                                               first  1st Leg.  10 of 50  25 of 50  all 50  all 20 Leg.');
CHESTS.forEach(function (ch) { collect('lv' + ch.lv + ', past the Market', ch, endgame, 6000); });
collect('lv3, Market frames not had', CHESTS[2], { frames: ['ice'], alts: ALT_SKINS.map(function (A) { return A.id; }), owned: ALL_CRE }, 6000);

/* 3. the free gift alone (2 a day) */
(function () {
  var N = 200000, chestfr = 0, frames = 0, skins = 0;
  for (var i = 0; i < N; i++) { var p = giftRoll(mkState(endgame)); if (p.kind === 'frame') { frames++; if (FR_BY[p.id].currency === 'chest') chestfr++; } if (p.kind === 'skin') skins++; }
  console.log('\n## the free gift, past the Market: a chest-only frame in ' + fmt(100 * chestfr / N, 2) + '% of gifts, i.e. one every ' + fmt(N / chestfr / 2, 0) + ' days at two gifts a day');
})();
console.log('\nprices ' + CHESTS.map(function (C) { return C.price; }).join(' / ') + ', every prize by chance (' + PRIZE_ODDS.map(function (o) { return o[0] + ' ' + o[1]; }).join(', ') + ' of 100, a skin ' + (100 * RARE_SKIN) + ', a frame ' + Math.round(100 * RARE_FRAME) + ', a ribbon ' + Math.round(100 * RARE_RIB) + ')' + '; rates: ' + fmt(FISH_H) + ' fish/h, ' + fmt(GOLD_H, 1) + ' golden/h casual => a golden fish is worth ' + fmt(GOLD_IN_FISH, 0) + ' fish of play; a life ' + LIFE_PRICE + ' fish (its Market price)');
