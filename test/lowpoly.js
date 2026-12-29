/* The hill's things as low-poly 3D and the hill in perspective (js/lowpoly.js).
   Every tree, plant and stone kind a stretch names has a recipe and draws without an error, with
   no colour made of NaN or undefined, within a budget of faces (the OPPO paid for each one: the
   first trees, ~1200 faces each, cost it 9 fps, 23 Dec 2026). Each says where its points went, and
   that box holds every point it drew: the game shows only that part of its picture (props.js INK),
   so a point outside it would be cut off on the screen. Each thing's tilt is between 0.50 and 0.85
   and the same every time. The perspective is the mapping the owner approved: the top row the
   screen's width, the bottom row at the bottom, 7%. And a run draws with it on and with it off. */
var H = require('./harness.js'); var G = global.Game, LP = global.LOWPOLY;
var fail = 0;
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }

/* ---- a run, with it and without it ---- */
var calls = { tree: 0, rock: 0, drew: 0 };
['tree', 'rock'].forEach(function (k) {
  var f = LP[k];
  LP[k] = function () { calls[k]++; var r = f.apply(this, arguments); if (r) calls.drew++; return r; };
});
var threw = null;
try {
  H.setSeed(7); G.start(0, {}, 'snowcap', null, 9, {});
  var W = G.debug(); G.tap(); W.invuln = 1e9; W.grace = 1e9;
  for (var f = 0; f < 1500; f++) { H.frames(1); if (f % 80 === 40) G.tap(); }
} catch (e) { threw = e; }
ok(!threw, 'a Freeride of 25 s draws with the low-poly things' + (threw ? ': ' + threw.stack.split('\n').slice(0, 3).join(' / ') : ''));
ok(calls.drew > 20, 'its trees and stones were drawn low-poly (' + calls.drew + ' of ' + (calls.tree + calls.rock) + ')');
LP.set('on', false); calls.drew = 0; threw = null;
try { for (var f2 = 0; f2 < 600; f2++) { H.frames(1); if (f2 % 80 === 40) G.tap(); } } catch (e) { threw = e; }
ok(!threw && calls.drew === 0, 'turned off, the hill is drawn as before' + (threw ? ': ' + threw.message : ''));
ok(LP.perspW() === 1, 'turned off, the hill is not painted wider');
LP.set('on', true); G.stop();
ok(Math.abs(LP.perspW() - 1.07) < 1e-9, 'the hill is painted 7% wider for the perspective');

/* ---- every kind, alone, on a canvas that keeps its transform and every point ---- */
function recorder() {
  var M = [1, 0, 0, 1, 0, 0], st = [], pts = [], bad = [], n = { fill: 0, stroke: 0 };
  function mul(a, b, c, d, e, f) { var m = M; M = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
  function pt(x, y, r) {
    r = r || 0;
    [[x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r]].forEach(function (p) { pts.push([M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]]); });
  }
  var grad = { addColorStop: function (s, c) { if (/NaN|undefined/.test(String(c))) bad.push(c); } };
  var c = {
    canvas: { id: 'pic', width: 400, height: 400 },
    save: function () { st.push(M.slice()); }, restore: function () { M = st.pop() || M; },
    translate: function (x, y) { mul(1, 0, 0, 1, x, y); }, scale: function (x, y) { mul(x, 0, 0, y, 0, 0); },
    rotate: function (a) { var co = Math.cos(a), si = Math.sin(a); mul(co, si, -si, co, 0, 0); },
    transform: function (a, b, cc, d, e, f) { mul(a, b, cc, d, e, f); },
    setTransform: function (a, b, cc, d, e, f) { M = [a, b, cc, d, e, f]; },
    getTransform: function () { return { a: M[0], b: M[1], c: M[2], d: M[3], e: M[4], f: M[5] }; },
    moveTo: function (x, y) { pt(x, y); }, lineTo: function (x, y) { pt(x, y); },
    quadraticCurveTo: function (a, b, x, y) { pt(a, b); pt(x, y); },
    bezierCurveTo: function (a, b, cc, d, x, y) { pt(a, b); pt(cc, d); pt(x, y); },
    arc: function (x, y, r) { pt(x, y, r); }, ellipse: function (x, y, rx, ry) { pt(x, y, Math.max(rx, ry)); },
    rect: function (x, y, w, h) { pt(x, y); pt(x + w, y + h); },
    fill: function () { n.fill++; }, stroke: function () { n.stroke++; },
    createLinearGradient: function () { return grad; }, createRadialGradient: function () { return grad; },
    beginPath: function () {}, closePath: function () {}, clip: function () {}, fillRect: function () {}, strokeRect: function () {}, setLineDash: function () {}
  };
  var ctx = new Proxy(c, {
    get: function (o, k) { return k in o ? o[k] : function () {}; },
    set: function (o, k, v) { if ((k === 'fillStyle' || k === 'strokeStyle') && /NaN|undefined/.test(String(v))) bad.push(k + '=' + v); o[k] = v; return true; }
  });
  return { ctx: ctx, pts: pts, bad: bad, n: n };
}
var box = null;
LP.inkSink(function (x0, y0, x1, y1, body) {
  var m = this && this.M;   // (unused) the box comes in the drawing's own units, at trackOff
  box = { x0: x0, y0: y0, x1: x1, y1: y1, body: body };
});
var noShadow = { castShadow: function () {}, rsh: 20 };
var kinds = {};
BIOMES.forEach(function (b, bi) {
  (b.trees || ['pine']).forEach(function (k) { if (!kinds['tree:' + k]) kinds['tree:' + k] = bi; });
  if (b.flora) kinds['flora:' + b.flora] = kinds['flora:' + b.flora] != null ? kinds['flora:' + b.flora] : bi;
  (b.rocks || ['stone']).forEach(function (k) { if (!kinds['rock:' + k]) kinds['rock:' + k] = bi; });
});
var FACES = 700, worst = '', worstN = 0;
Object.keys(kinds).forEach(function (key) {
  var part = key.split(':'), B = BIOMES[kinds[key]], look = part[1], miss = 0, maxF = 0, err = null, drawn = true, badC = [];
  for (var i = 0; i < 12; i++) {
    var o = { t: part[0] === 'rock' ? 'rock' : 'tree', r: 14 + i * 2.5, rot: i * 0.71, d: 1000 + i * 137, x: -60 + i * 11 };
    if (o.t === 'rock') { o.pts = []; for (var k = 0; k < 9; k++) o.pts.push(0.86 + ((k * 37 + i * 11) % 26) / 100); }
    var R = recorder(), Bp = part[0] === 'flora' ? Object.assign({}, B, { flora: look }) : B;
    box = null;
    try {
      R.ctx.translate(200, 230);            // a picture's own offset, so the box is mapped as the game maps it
      drawn = o.t === 'rock' ? LP.rock(R.ctx, 0, 0, o, Bp, false, look, noShadow) : LP.tree(R.ctx, 0, 0, o, Bp, false, part[0] === 'flora' ? look : look, noShadow);
    } catch (e) { err = e; break; }
    if (!drawn) break;
    badC = badC.concat(R.bad);
    if (R.n.fill > maxF) maxF = R.n.fill;
    if (!box || !box.body) { miss = -1; break; }
    /* the box as the game maps it: in the drawing's units after translate(200, 230) */
    var X0 = box.x0 + 200, Y0 = box.y0 + 230, X1 = box.x1 + 200, Y1 = box.y1 + 230;
    R.pts.forEach(function (p) { if (p[0] < X0 - 0.01 || p[0] > X1 + 0.01 || p[1] < Y0 - 0.01 || p[1] > Y1 + 0.01) miss++; });
  }
  if (maxF > worstN) { worstN = maxF; worst = key; }
  ok(!err && drawn, key + ' has a recipe and draws' + (err ? ': ' + err.stack.split('\n').slice(0, 2).join(' / ') : drawn ? '' : ' (no recipe: drawn the old way)'));
  if (err || !drawn) return;
  ok(!badC.length, key + ': every colour is a colour' + (badC.length ? ' (' + badC.slice(0, 2).join(', ') + ')' : ''));
  ok(maxF <= FACES, key + ': at most ' + FACES + ' faces (' + maxF + ')');
  ok(miss === 0, key + ': every point inside the box it reported' + (miss < 0 ? ' (no box)' : miss ? ' (' + miss + ' outside)' : ''));
});
console.log('  (most faces: ' + worst + ', ' + worstN + ')');

/* a ramp of each kind */
['swell', 'kicker', 'deck'].forEach(function (kind) {
  var R = recorder(), err = null, r = false;
  try { r = LP.ramp(R.ctx, 0, 0, { t: 'ramp', w: 90, d: 2000, x: 0 }, BIOMES[0], kind); } catch (e) { err = e; }
  ok(!err && r && !R.bad.length && R.n.fill > 10, 'a ' + kind + ' ramp draws (' + R.n.fill + ' faces)' + (err ? ': ' + err.message : ''));
});

/* a snowdrift: its points inside the box it reports and inside its picture (props.js drawDrift:
   x -1.3r..1.5r, y -1.52r..1.3r) */
(function () {
  var miss = 0, outPic = 0, maxF = 0, badC = [], err = null, n = 0;
  for (var i = 0; i < 12; i++) {
    var r = 16 + i * 3, o = { t: 'drift', r: r, d: 3000 + i * 211, x: -50 + i * 9, ph: i * 0.37 }, R = recorder();
    box = null;
    try { R.ctx.translate(200, 230); if (!LP.drift(R.ctx, 0, 0, o, BIOMES[i % BIOMES.length])) break; } catch (e) { err = e; break; }
    n++; badC = badC.concat(R.bad); if (R.n.fill > maxF) maxF = R.n.fill;
    if (!box || !box.body) { miss = -1; break; }
    R.pts.forEach(function (p) {
      var x = p[0] - 200, y = p[1] - 230;
      if (x < box.x0 - 0.01 || x > box.x1 + 0.01 || y < box.y0 - 0.01 || y > box.y1 + 0.01) miss++;
      if (x < -r * 1.3 || x > r * 1.5 || y < -r * 1.52 || y > r * 1.3) outPic++;
    });
  }
  ok(!err && n === 12, 'a snowdrift has a recipe and draws' + (err ? ': ' + err.stack.split('\n').slice(0, 2).join(' / ') : ''));
  ok(!badC.length, 'a snowdrift: every colour is a colour' + (badC.length ? ' (' + badC.slice(0, 2).join(', ') + ')' : ''));
  ok(maxF <= FACES, 'a snowdrift: at most ' + FACES + ' faces (' + maxF + ')');
  ok(miss === 0, 'a snowdrift: every point inside the box it reported' + (miss < 0 ? ' (no box)' : miss ? ' (' + miss + ' outside)' : ''));
  ok(outPic === 0, 'a snowdrift: every point inside its picture' + (outPic ? ' (' + outPic + ' outside)' : ''));
})();

/* a nunatak: drawn straight onto the hill every frame, so its faces are counted per frame */
(function () {
  var err = null, R = recorder(), o = { t: 'nunatak', d: 4000, x: 0, rel: 0, span: 900 }, S = [];
  for (var k = 0; k <= 35; k++) S.push({ k: k, y: 800 - k * 26, cx: 195 + Math.sin(k * 0.3) * 30, l: 34 + (k % 5) * 3, r: 30 + (k % 4) * 4 });
  var drawn = false;
  try { drawn = LP.nunatak(R.ctx, o, BIOMES[3], S); } catch (e) { err = e; }
  ok(!err && drawn, 'a nunatak has a recipe and draws' + (err ? ': ' + err.stack.split('\n').slice(0, 2).join(' / ') : ''));
  ok(!R.bad.length, 'a nunatak: every colour is a colour' + (R.bad.length ? ' (' + R.bad.slice(0, 2).join(', ') + ')' : ''));
  ok(R.n.fill <= 300, 'a nunatak the height of a tall screen: at most 300 faces a frame (' + R.n.fill + ')');
  ok(LP.nunatak(recorder().ctx, o, BIOMES[3], S.slice(0, 1)) === false, 'a nunatak with one cross-section on the screen is left to the old drawing');
})();

/* a geyser's rift with its lips broken into plates: handmade rifts of each shape props.js makes
   (one, a Y, two side by side, a star of three); every plate inside its ground picture
   (-1.5r..1.5r, -1.3r..1.3r) and none lying over another rift */
(function () {
  function part(cx, cy, half, W, ang) {
    var ca = Math.cos(ang), sa = Math.sin(ang), top = [], bot = [];
    var at = function (u, v) { return [cx + u * ca - v * sa, cy + u * sa + v * ca]; };
    for (var i = 0; i <= 14; i++) { var t = i / 14, u = -half + t * 2 * half, w = W * Math.pow(Math.sin(Math.PI * t), 0.65); top.push(at(u, -w)); bot.push(at(u, w * 0.85)); }
    return { pts: top.concat(bot.slice().reverse()), ang: ang, half: half, W: W, at: at };
  }
  function inPoly(x, y, Q) { var c = false; for (var a = 0, b = Q.length - 1; a < Q.length; b = a++) { var A = Q[a], B2 = Q[b]; if ((A[1] > y) !== (B2[1] > y) && x < (B2[0] - A[0]) * (y - A[1]) / (B2[1] - A[1]) + A[0]) c = !c; } return c; }
  var r = 34, half = r * 0.95, W = r * 0.21, shapes = {
    'one rift': [part(0, 0, half, W, 0.2)],
    'a Y': [part(0, 0, half, W, 0.1), part(half * 0.3 + Math.cos(0.95) * half * 0.45, Math.sin(0.95) * half * 0.45, half * 0.5, W * 0.7, 0.95)],
    'two side by side': [part(0, 0, half * 0.8, W * 0.95, -0.1), part(half * 0.3, W * 2.6, half * 0.6, W * 0.75, 0.1)],
    'a star of three': [0, 1, 2].map(function (k) { var a = 0.3 + k * 2.094, h = half * 0.55; return part(Math.cos(a) * h * 0.8, Math.sin(a) * h * 0.8, h, W * (k ? 0.8 : 1), a); })
  };
  Object.keys(shapes).forEach(function (name, si) {
    var RF = { parts: shapes[name] }, err = null, plates = [], cur = [], R = recorder(), drawn = false;
    var c0 = R.ctx, ctx = new Proxy({}, {
      get: function (o, k) {
        if (k === 'beginPath') return function () { cur = []; };
        if (k === 'moveTo' || k === 'lineTo') return function (x, y) { cur.push([x, y]); c0[k](x, y); };
        if (k === 'fill') return function () { if (/,\.22\)$/.test(String(c0.fillStyle))) plates.push(cur.slice()); c0.fill(); };
        var v = c0[k]; return typeof v === 'function' ? v.bind(c0) : v;
      },
      set: function (o, k, v) { c0[k] = v; return true; }
    });
    try { drawn = LP.geyser(ctx, RF, r, BIOMES[si], { t: 'geyser', d: 5000 + si * 333, x: si * 13, r: r }); } catch (e) { err = e; }
    ok(!err && drawn, 'a geyser (' + name + '): its rift\'s lips draw as plates of ice' + (err ? ': ' + err.stack.split('\n').slice(0, 2).join(' / ') : ''));
    if (err || !drawn) return;
    var over = 0, out = 0;
    plates.forEach(function (Q) {
      var mx = 0, my = 0; Q.forEach(function (p) { mx += p[0] / Q.length; my += p[1] / Q.length; });
      var own = -1, d0 = 1e9;   // the plate's own rift: the nearest
      RF.parts.forEach(function (p, q) { var m = p.at(0, 0), dd = Math.hypot(mx - m[0], my - m[1]) - p.half; if (dd < d0) { d0 = dd; own = q; } });
      RF.parts.forEach(function (p, q) { if (q !== own && inPoly(mx - 2, my - 2, p.pts)) over++; });
    });
    R.pts.forEach(function (p) { if (isFinite(p[0]) && (Math.abs(p[0]) > r * 1.5 || Math.abs(p[1]) > r * 1.3)) out++; if (!isFinite(p[0]) || !isFinite(p[1])) out++; });
    ok(plates.length >= 4, 'a geyser (' + name + '): ' + plates.length + ' plates');
    ok(!R.bad.length && R.n.fill <= 200, 'a geyser (' + name + '): every colour a colour, at most 200 faces (' + R.n.fill + ')');
    ok(over === 0, 'a geyser (' + name + '): no plate lies over another rift' + (over ? ' (' + over + ')' : ''));
    ok(out === 0, 'a geyser (' + name + '): every plate inside its ground picture' + (out ? ' (' + out + ' points outside)' : ''));
  });
})();

/* ---- a crevasse: what stands still in it painted once, into two pictures kept while it is on the hill ----
   The two sat on the crevasse itself, and one thing keeps one picture (pictureOf), so each pushed
   the other out and both were made again every frame: the OPPO fell from 59 to 35 fps with one on
   the screen (24 Dec 2026). */
(function () {
  var err = null, seen = null, pics = null, frames = 0, remade = 0, wentBy = false, freed = false;
  function picOf(o, k) { var P = o._crv && o._crv[k] && o._crv[k]._pics; return P && P[0] ? P[0].s : null; }
  try {
    H.setSeed(11); G.quality({ res: 1, fx: 2 }); G.start(0, {}, 'snowcap', null, 9, {});
    var W = G.debug(); G.tap(); W.invuln = 1e9; W.grace = 1e9;
    for (var f = 0; f < 30000 && !wentBy; f++) {
      H.frames(1); if (f % 80 === 40) G.tap(); W.invuln = 1e9; W.grace = 1e9;
      if (!seen) {
        for (var i = 0; i < W.objects.length; i++) { var o = W.objects[i];
          if (o.t === 'crevasse' && picOf(o, 'U') && picOf(o, 'O')) { seen = o; pics = [picOf(o, 'U'), picOf(o, 'O')]; break; } }
        continue;
      }
      if (W.objects.indexOf(seen) < 0) { wentBy = true; freed = !seen._crv && pics[0].dead && pics[1].dead; break; }
      frames++;
      if (picOf(seen, 'U') !== pics[0] || picOf(seen, 'O') !== pics[1]) { remade++; pics = [picOf(seen, 'U'), picOf(seen, 'O')]; }
    }
  } catch (e) { err = e; }
  ok(!err && seen, 'a crevasse in a Freeride gets its two pictures, under the water and over it' + (err ? ': ' + err.stack.split('\n').slice(0, 2).join(' / ') : ''));
  ok(frames > 30 && remade === 0, 'and keeps them, made once, for as long as it is on the hill (' + frames + ' frames, made again ' + remade + ' times)');
  ok(wentBy && freed, 'gone by, it lets both go');
  G.stop();
})();

/* ---- a gate's two holes: each painted once (props.js gateRimPic), on a holder of its own ----
   As with the crevasse, two pictures on the gate itself would push each other out (pictureOf keeps
   one a thing) and be made again every frame. Made above the screen (prepAhead), let go with it. */
(function () {
  var err = null, seen = null, pics = null, frames = 0, remade = 0, wentBy = false, freed = false, ahead = false;
  function picOf(o, k) { var P = o._gr && o._gr[k] && o._gr[k]._pics; return P && P[0] ? P[0].s : null; }
  try {
    H.setSeed(13); G.quality({ res: 1, fx: 2 }); G.start(0, {}, 'snowcap', null, 9, {});
    var W = G.debug(), K = G._consts(); G.tap(); W.invuln = 1e9; W.grace = 1e9;
    for (var f = 0; f < 30000 && !wentBy; f++) {
      H.frames(1); if (f % 80 === 40) G.tap(); W.invuln = 1e9; W.grace = 1e9;
      if (!seen) {
        for (var i = 0; i < W.objects.length; i++) { var o = W.objects[i];
          if (o.t === 'gate' && picOf(o, 'L') && picOf(o, 'R')) { seen = o; pics = [picOf(o, 'L'), picOf(o, 'R')]; ahead = K.PLAYER_Y - (o.d - W.dist) < -100; break; } }
        continue;
      }
      if (W.objects.indexOf(seen) < 0) { wentBy = true; freed = !seen._gr && pics[0].dead && pics[1].dead; break; }
      frames++;
      if (picOf(seen, 'L') !== pics[0] || picOf(seen, 'R') !== pics[1]) { remade++; pics = [picOf(seen, 'L'), picOf(seen, 'R')]; }
    }
  } catch (e) { err = e; }
  ok(!err && seen, 'a gate in a Freeride gets a picture for each of its two holes' + (err ? ': ' + err.stack.split('\n').slice(0, 2).join(' / ') : ''));
  ok(ahead, 'made above the screen, before it shows');
  ok(frames > 30 && remade <= 1, 'and keeps them for as long as it is on the hill (' + frames + ' frames, made again ' + remade + ' times: once at most, for a new stretch\'s colours)');
  ok(wentBy && freed, 'gone by, it lets both go');
  G.stop();
})();

/* ---- the tilt ---- */
var lo = 9, hi = -9, same = true, sum = 0, N = 3000;
for (var j = 0; j < N; j++) {
  var o1 = { t: 'tree', r: 20, rot: (j * 2.399) % 6.283, d: j * 41.3, x: (j * 17) % 300 - 150 }, o2 = { t: o1.t, r: o1.r, rot: o1.rot, d: o1.d, x: o1.x };
  var t1 = LP.tiltOf(o1), t2 = LP.tiltOf(o2);
  if (t1 < lo) lo = t1; if (t1 > hi) hi = t1; if (t1 !== t2) same = false; sum += t1;
}
ok(lo >= 0.5 && hi <= 0.85, 'every tilt between 0.50 and 0.85 (' + lo.toFixed(3) + '…' + hi.toFixed(3) + ')');
ok(hi - lo > 0.3 && Math.abs(sum / N - 0.675) < 0.02, 'spread over the whole range (mean ' + (sum / N).toFixed(3) + ')');
ok(same, 'a thing has the same tilt every time it is drawn');
var gk = LP.gateK({ t: 'gate', d: 5000, x: 0 });
ok(gk >= 0.5 / 0.85 - 1e-9 && gk <= 1 + 1e-9, 'a gate\'s arc is as high as its tilt shows it (' + gk.toFixed(3) + ')');

/* ---- the perspective ---- */
var cv = { style: {} }, pctx = { canvas: cv };
LP.persp(pctx);
var m = /^matrix3d\((.*)\)$/.exec(cv.style.transform || ''), v = m ? m[1].split(',').map(Number) : [];
ok(v.length === 16 && cv.style.transformOrigin === '0 0', 'the canvas is leaned back by a CSS matrix3d');
function map(x, y) { var w = v[3] * x + v[7] * y + v[15]; return [(v[0] * x + v[4] * y + v[12]) / w, (v[1] * x + v[5] * y + v[13]) / w]; }
var Wd = window.innerWidth, Hd = window.innerHeight, e = 1.07 / 0.93 - 1;
var tl = map(0, 0), tr = map(Wd, 0), bm = map(Wd / 2, Hd), bl = map(0, Hd), mid = map(Wd / 2, Hd / 2);
ok(Math.abs(tl[0]) < 1e-6 && Math.abs(tl[1]) < 1e-6 && Math.abs(tr[0] - Wd) < 1e-6, 'its top row stays the screen\'s width');
ok(Math.abs(bm[1] - Hd) < 1e-6 && Math.abs(bm[0] - Wd / 2) < 1e-6, 'its bottom row stays at the bottom, its middle in the middle');
ok(Math.abs((Wd / 2 - bl[0]) / (Wd / 2) - (1 + e)) < 1e-6, 'its bottom row ' + Math.round(e * 100) + '% wider (7% each way)');
ok(mid[1] < Hd / 2 && mid[1] > Hd * 0.4, 'the middle of the hill a little up the screen (' + Math.round(mid[1]) + ' of ' + Hd + ')');
var t0 = cv.style.transform; cv.style.transform = 'x'; LP.persp(pctx);
ok(cv.style.transform === 'x', 'set once, not every frame');
LP.set('persp', 0); LP.persp(pctx);
ok(cv.style.transform === '' && LP.perspW() === 1, 'persp 0: no perspective, the hill its own width');
LP.set('persp', 0.07); LP.persp(pctx);
ok(cv.style.transform === t0, 'and back');

/* the snow bridge in faces (SYSTEMS 278), last: LOWPOLY.set clears the perspective's key: on by default, its back and its overhang draw for each
   kind with real colours, and its points stay over the run between its mouths */
(function () {
  ok(LP.bridge(null, 'on') === true, 'the snow bridge is drawn in faces by default');
  LP.set('bridge', 0); ok(LP.bridge(null, 'on') === false, 'and LOWPOLY.set(\'bridge\', 0) draws it the old way'); LP.set('bridge', 1);
  ['snow', 'ice', 'rock', 'double'].forEach(function (kind, k) {
    var near = [], far = [], pts = [], i, err = null, roof = false, face = false;
    for (i = 0; i <= 12; i++) { var x = -200 + i * 400 / 12; near.push([x, 300 + Math.sin(i) * 8]); far.push([x, 100 + Math.cos(i) * 8]); pts.push([x, 300, 0.4 + 0.6 * Math.abs(i - 6) / 6]); }
    var o = { t: 'tunnel', d: 3000 + k * 111, x: 0, span: 300, ph: 0.5 }, R = recorder(), F = recorder();
    try { roof = LP.bridge(R.ctx, 'roof', { o: o, kind: kind, B: BIOMES[k % BIOMES.length], near: near, far: far, X0: -200, X1: 200 }); } catch (e) { err = e; }
    try { if (!err) face = LP.bridge(F.ctx, 'face', { o: o, kind: kind, B: BIOMES[k % BIOMES.length], pts: pts, FACE: 58 }); } catch (e) { err = e; }
    var out = R.pts.filter(function (p) { return p[0] < -201 || p[0] > 201 || p[1] < 0 || p[1] > 320; }).length;
    ok(!err && roof && face && R.n.fill > 20 && F.n.fill > 5, 'a ' + kind + ' bridge draws its back (' + R.n.fill + ' faces) and its overhang (' + F.n.fill + ')' + (err ? ': ' + err.message : ''));
    ok(!R.bad.length && !F.bad.length, 'a ' + kind + ' bridge: every colour is a colour');
    ok(out === 0, 'a ' + kind + ' bridge: its back between its mouths' + (out ? ' (' + out + ' points outside)' : ''));
  });
})();
console.log(fail ? fail + ' failed' : 'all passed');
process.exit(fail ? 1 : 0);
