// tools/split/mkpix.js — part of the engine's split into files (17 Dec 2026, SYSTEMS row 263).
// Writes <dir>/pix.html: index.html with everything random and every clock fixed, then
// every creature, skin, portrait, comic panel and some seeded runs drawn, each a hash.
const fs = require('fs'), dir = process.argv[2];
let h = fs.readFileSync(dir + '/index.html', 'utf8');
const head = `<script>
(function(){
  var s = 1;
  window.__seed = function (v) { s = v >>> 0 || 1; now = 1797500000000; pn = 1000; };
  Math.random = function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  var now = 1797500000000, pn = 1000;
  Date.now = function () { return now += 16; };
  performance.now = function () { return pn += 16.6667; };
  try { localStorage.clear(); } catch (e) {}
})();
</script>`;
const tail = `<script>
window.addEventListener('load', function () { (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { setTimeout(function () {
  var out = {}, errs = [];
  function hash(cv) { var d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, a = 2166136261; for (var i = 0; i < d.length; i++) { a ^= d[i]; a = Math.imul(a, 16777619); } return (a >>> 0).toString(16); }
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
  function rec(name, fn) { try { __seed(12345); out[name] = fn(); } catch (e) { errs.push(name + ': ' + e.message); } }
  try { Game.stop && Game.stop(); } catch (e) {}
  var MEASURE = false;
  function pass() {
  var looks = [];
  SKINS.forEach(function (S) { looks.push([S.id, '']); ALT_SKINS.forEach(function (A) { if (A.of === S.id) looks.push([S.id, A.id]); }); });
  looks.forEach(function (L) {
    rec('preview ' + L, function () { var c = cv(128); Game.drawSkinPreview(c, L[0], 128, L[1]); return hash(c); });
    if (typeof drawPortrait === 'function') rec('portrait ' + L, function () { var c = cv(120); drawPortrait(c, 120, L[0], L[1]); return hash(c); });
    rec('paint ' + L, function () { var c = cv(220), x = c.getContext('2d'); for (var i = 0; i < 6; i++) { x.save(); x.translate(110, 110); x.lineJoin = 'round'; x.lineCap = 'round'; var g = i * 0.37;
      Game._paint(x, L[0], { ang: Math.sin(g * 0.2) * 0.4, wag: Math.sin(g) * 0.1, gait: g, turn: Math.sin(g * 0.3), scale: 1.45, lift: 0, air: i === 3, squash: i === 4 ? 0.3 : 0, shield: i === 5 ? 1 : -1, alt: L[1] }); x.restore(); } return hash(c); });
  });
  if (typeof COMICS !== 'undefined') Object.keys(COMICS).forEach(function (k) { (COMICS[k] || []).forEach(function (page, pi) { (page || []).forEach(function (p, i) {
    rec('comic ' + k + ' ' + pi + '.' + i, function () { var c = cv(320, 200), x = c.getContext('2d'); if (p.draw) p.draw(x, 60); return hash(c); }); }); }); });
  ['find', 'heart', 'gold', 'fish', 'shield', 'clock'].forEach(function (k) { rec('hint ' + k, function () { var c = cv(80); Game.drawHint(c, k, 80); return hash(c); }); });
  rec('findPreview', function () { var c = cv(96); Game.drawFindPreview(c, 96); return hash(c); });
  var cbs = { fx: function () {}, hud: function () {}, lesson: function () {}, over: function () {} };
  [['snowcap', null], ['seal', null], ['dragon', null], ['owl', 'firstlight'], ['mammoth', null], ['fox', null],
   ['snowcap', null, { mode: 'avalanche' }], ['walrus', null, { gifts: true, suns: true, lanterns: true }],
   ['snowcap', null, { mode: 'avalanche' }, 2], ['snowcap', null, { mode: 'avalanche' }, 3], ['seal', null, { gifts: true }, 2]].forEach(function (R) {
    rec('run ' + R, function () {
      Game.stop && Game.stop(); __seed(777);
      if (R[3] !== undefined) Game.quality({ res: 1, fx: R[3] });
      Game.start(0, cbs, R[0], R[1], 2, R[2] || {});
      var hs = [];
      if (window.__dbg) { var st = []; for (var q = 0; q < 60; q++) { Game._step(7); var d = Game.debug() || {}, o = {}; for (var kk in d) { var v = d[kk]; if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') o[kk] = typeof v === 'number' ? Math.round(v * 1000) / 1000 : v; else if (Array.isArray(v)) o[kk] = v.length; } st.push(JSON.stringify(o)); } Game.stop && Game.stop(); return st.join('|'); }
      for (var f = 0; f < 6; f++) { Game._step(70); for (var k = 0; k < 4; k++) { if (Game.isRunning && !Game.isRunning()) break; Game.tap && (k % 2 ? Game.tap() : 0); Game._step(5); } Game._render(); hs.push(hash(document.getElementById('game'))); }
      Game.stop && Game.stop(); if (R[3] !== undefined) Game.quality({ res: -1, fx: -1 }); return hs.join('.');
    });
  });
  }
  pass(); out = {}; errs = []; pass();
  var pre = document.createElement('pre'); pre.id = 'pixout'; pre.textContent = JSON.stringify({ n: Object.keys(out).length, errs: errs, out: out }); document.body.appendChild(pre);
}, 300); }); });
</script>`;
h = h.replace('<head>', '<head>' + head).replace('</body>', tail + '</body>');
fs.writeFileSync(dir + '/pix.html', h);
