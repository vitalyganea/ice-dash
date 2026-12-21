/* ===========================================================
   looks.js — each creature's own skin, and the card on the board (1.3.0)
   -----------------------------------------------------------
   A player's card travels with their best as one number (a Play Games
   tag, a Game Center context): it must come back exactly, survive a code
   from a later build without breaking, and stay inside what each store
   takes. Every skin, frame and title has its words in every language, and
   every title is won by a trophy that exists. Every creature has exactly
   one skin of its own. Skins are paint: never a perk.
   =========================================================== */
var fs = require('fs'), path = require('path');
var DIR = path.join(__dirname, '..', 'js') + path.sep;
var fail = 0;
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }
global.window = {}; global.document = { documentElement: {}, querySelectorAll: function () { return []; } };
eval(fs.readFileSync(DIR + 'skins.js', 'utf8'));
eval(fs.readFileSync(DIR + 'achievements.js', 'utf8'));
eval(fs.readFileSync(DIR + 'i18n.js', 'utf8'));
['ro', 'es', 'pt', 'de'].forEach(function (l) { eval(fs.readFileSync(DIR + 'i18n-' + l + '.js', 'utf8')); });   // the other languages (SYSTEMS 263)

console.log('A. the card comes back as it went');
var all = 0, bad = 0;
SKINS.forEach(function (sk, si) {
  ['', ALT_OF[sk.id] ? ALT_OF[sk.id].id : ''].forEach(function (alt) {
    var p = { skin: sk.id, alt: alt, frame: FRAMES[si % FRAMES.length].id,
              title: TITLES[si % TITLES.length].id, trophies: (si * 7) % (ACHIEVEMENTS.length + 1),
              medals: ACHIEVEMENTS.filter(function (A, k) { return (k + si) % 11 === 0; }).slice(0, si % 4).map(function (A) { return A.id; }) };
    var back = profileFrom(profileTag(p)), num = profileFrom(profileCode(p));
    all++;
    if (JSON.stringify(back) !== JSON.stringify(p) || JSON.stringify(num) !== JSON.stringify(p)) bad++;
  });
});
ok(bad === 0, 'every creature, in its own coat and in its skin: ' + all + ' cards, ' + bad + ' changed on the way');
/* the last creature with a skin of its own (the dragon, newest, has none) */
var LASTALT = SKINS.filter(function (sk) { return ALT_OF[sk.id]; }).pop();
var big = profileCode({ skin: LASTALT.id, alt: ALT_OF[LASTALT.id].id, frame: FRAMES[FRAMES.length - 1].id, title: 'legend', trophies: 63,
                        medals: ACHIEVEMENTS.slice(-3).map(function (A) { return A.id; }) });
ok(ACHIEVEMENTS.length < MEDAL_B, 'every trophy fits a medal slot (' + ACHIEVEMENTS.length + ' of ' + (MEDAL_B - 1) + ')');
/* a build before the medals reads only the low 42 bits, the kept field ignored */
function oldFrom(n) { var f = []; for (var i = 0; i < 7; i++) { f.unshift(n % 64); n = Math.floor(n / 64); } return f; }
var plain = { skin: 'reindeer', alt: '', frame: 'gold', title: 'liner', trophies: 20 };
var withM = JSON.parse(JSON.stringify(plain)); withM.medals = ['dist5000', 'stars18', 'first'];
var o1 = oldFrom(profileCode(plain)), o2 = oldFrom(profileCode(withM));
ok([0, 1, 2, 4, 5, 6].every(function (i) { return o1[i] === o2[i]; }), 'an older build reads a card with medals as the same card');
ok(JSON.stringify(profileFrom(profileCode(withM)).medals) === JSON.stringify(withM.medals), 'the medals come back in their order');
ok(JSON.stringify(profileFrom(profileCode(plain)).medals) === '[]', 'no medals, none shown');
ok(profileFrom(profileCode({ skin: 'snowcap', medals: ['first', 'first', 'nope', 'dist500'] })).medals.length <= 3, 'never more than three');
ok(big < Math.pow(2, 53) && /^[0-9a-z]{1,12}$/.test(big.toString(36)),
   'the largest fits a double exactly and a Play Games tag (' + big.toString(36) + ')');
ok(profileFrom('') === null && profileFrom(0) === null && profileFrom('not a tag!') === null,
   'no tag, no card');
var later = (3 * Math.pow(64, 6)).toString(36);
ok(profileFrom(later) === null, 'a card from a later version of the code is not misread');
var far = profileFrom((((((1 * 64 + 63) * 64 + 0) * 64 + 0) * 64 + 0) * 64 + 0) * 64 + 3);
ok(far && far.skin === SKINS[0].id, 'a creature this build does not have shows as the first one');
ok(profileFrom(profileCode({ skin: 'snowcap', alt: 'santa' })).alt === '', 'a skin that is not the creature\'s own does not travel');

console.log('\nB. every one has its words, every creature its skin, every title a trophy');
var langs = LANGS.map(function (L) { return L.id; }), missing = [];
function need(key) { langs.forEach(function (l) { var v = STRINGS[key] && STRINGS[key][l]; if (!v) missing.push(l + ':' + key); }); }
ALT_SKINS.forEach(function (A) { need('alt.' + A.id); });
FRAMES.forEach(function (F) { need('prof.f.' + F.id); });
TITLES.forEach(function (T) { need('prof.t.' + T.id); });
ok(langs.length >= 6 && missing.length === 0, 'looks, frames and titles named in ' + langs.length + ' languages' +
   (missing.length ? ' — missing ' + missing.slice(0, 6).join(', ') : ''));
var ids = ACHIEVEMENTS.map(function (a) { return a.id; });
var lost = TITLES.filter(function (T) { return T.ach && T.ach !== '*' && ids.indexOf(T.ach) < 0; });
ok(lost.length === 0, 'every title is won by a trophy that exists');
/* (an event's creature, the dragon, is won, not bought, and has none yet;
   and the arctic fox ships in 1.3.16 before its skin is drawn: TODO.md
   item 20, pictures first. Take it out of SKIN_TO_DRAW once it has one.) */
var SKIN_TO_DRAW = { fox: 1 };
ok(SKINS.every(function (sk) { var n = ALT_SKINS.filter(function (A) { return A.of === sk.id; }).length;
     return sk.currency === 'event' ? n === 0 : SKIN_TO_DRAW[sk.id] ? n <= 1 : n === 1; }) &&
   ALT_SKINS.every(function (A) { return !!SKIN_BY_ID[A.of]; }),
   'every creature has exactly one skin of its own (' + ALT_SKINS.length + ')');
ok(ALT_SKINS.every(function (L) { return L.price > 0 && (L.currency === 'fish' || L.currency === 'gold'); }) &&
   FRAMES[0].price === 0 && FRAMES.slice(1).every(function (F) { return F.price > 0 || (F.currency === 'event' && !!F.event) || (F.currency === 'chest' && !F.price); }),
   'every skin and frame but the first frame has a price in fish or gold, or is an event\'s prize, or is found only in chests');
/* the frames found only in chests (17 Dec 2026): after every other, so no
   frame already on a card moves; and the card keeps a frame in six bits */
var firstChest = FRAMES.findIndex(function (F) { return F.currency === 'chest'; });
ok(firstChest > 0 && FRAMES.slice(firstChest).every(function (F) { return F.currency === 'chest'; }),
   'the chest frames come last (' + (FRAMES.length - firstChest) + ')');
ok(FRAMES.length <= 64 * 32, 'every frame fits the card (' + FRAMES.length + ' of ' + 64 * 32 + ')');
/* past the 64th frame (17 Dec 2026): version 2, every frame comes back,
   a card with one of the first 64 is the very number it was, and an older
   build (version 1 only) shows no card rather than the wrong frame */
var fr = FRAMES.map(function (F, i) {
  var p = { skin: 'seal', alt: i % 2 ? 'circus' : '', frame: F.id, title: 'liner', trophies: 9, medals: ['first'] };
  return { i: i, p: p, c: profileCode(p) };
});
ok(fr.every(function (x) { return JSON.stringify(profileFrom(x.c)) === JSON.stringify(x.p) && JSON.stringify(profileFrom(x.c.toString(36))) === JSON.stringify(x.p); }),
   'every frame comes back on the card, the 65th and on too (' + FRAMES.length + ')');
function v1Code(p) {
  var alt = p.alt && ALT_BY_ID[p.alt] && ALT_BY_ID[p.alt].of === p.skin ? 1 : 0, m = medalsCode(p.medals);
  var f = [1, idxOf(SKINS, p.skin), alt, m % 64, idxOf(FRAMES, p.frame), idxOf(TITLES, p.title), p.trophies], n = 0;
  for (var i = 0; i < 7; i++) n = n * 64 + f[i];
  return n + Math.floor(m / 64) * Math.pow(2, 42);
}
ok(fr.filter(function (x) { return x.i < 64; }).every(function (x) { return x.c === v1Code(x.p); }),
   'a card with one of the first 64 frames is the same number as before');
ok(fr.filter(function (x) { return x.i >= 64; }).every(function (x) { return oldFrom(x.c)[0] === 2; }),
   'a card past them is version 2, which an older build does not read (no card, not the wrong frame)');
ok(fr.every(function (x) { return x.c < Math.pow(2, 53) && x.c.toString(36).length <= 12; }), 'and fits a double and a Play Games tag');
var css = fs.readFileSync(DIR + '../css/frames.css', 'utf8') + fs.readFileSync(DIR + '../css/style.css', 'utf8');
var bare = FRAMES.filter(function (F) { return css.indexOf('.pf-' + F.id + '{') < 0; }).map(function (F) { return F.id; });
ok(bare.length === 0, 'every frame has its picture in the CSS' + (bare.length ? ' — missing ' + bare.join(', ') : ''));
/* how rare each frame is (17 Dec 2026): named for every one, one of the
   four, and every frame that moves has its three layers */
var unrated = FRAMES.filter(function (F) { return RARITIES.indexOf(FRAME_RAR[F.id]) < 0; }).map(function (F) { return F.id; });
ok(unrated.length === 0, 'every frame has its rarity' + (unrated.length ? ' — missing ' + unrated.join(', ') : ''));
ok(FRAMES.every(function (F) { return !F.anim || frameRar(F.id) === 'legendary'; }), 'every frame that moves is Legendary');
ok(RARITIES.every(function (R) { ['en', 'ru', 'ro', 'es', 'pt', 'de'].forEach(function (l) { if (!STRINGS['rar.' + R] || !STRINGS['rar.' + R][l]) missing.push(l + ':rar.' + R); }); return true; }) && missing.length === 0,
   'the four rarities named in six languages');
var still = FRAMES.filter(function (F) { return F.anim && ['a', 'b', 'c'].some(function (L) { return css.indexOf('.pf-' + F.id + ' > .pfx-' + L + '{') < 0; }); }).map(function (F) { return F.id; });
ok(still.length === 0, 'every frame that moves has its three layers' + (still.length ? ' — missing ' + still.join(', ') : ''));
/* and keeps moving (the owner, 17 Dec 2026: "nu toate au animatie permanenta"):
   a layer that loops forever, and a loop put after the coming-in (pfxIn, ...)
   must say where it starts: a keyframes with only `to` stood still in Chrome
   there (the disco, the penguins, the blizzard, the clockwork, the prism...) */
var KF = {}, kre = /@keyframes (\w+)\{(.*)\}\s*$/gm, km;
while ((km = kre.exec(css))) KF[km[1]] = /(^|[{\s,])(from|0%)\s*[{,]/.test(km[2]);
var LAYER = {}, LOOPS = {}, lre = /\.pf-([\w-]+) > \.pfx-([abc])\{ background-image:url\("([^"]*)"\); animation:([^;]*);/g, lm;
while ((lm = lre.exec(css))) {
  (LAYER[lm[1]] = LAYER[lm[1]] || {})[lm[2]] = lm[4];
  /* a loop: the layer's own (CSS), or drawn inside its picture (the ANIME ones: SMIL) */
  if ((lm[2] !== 'a' && / infinite/.test(lm[4])) || /repeatCount=(%27|')indefinite/.test(lm[3])) LOOPS[lm[1]] = true;
}
var notLoop = FRAMES.filter(function (F) { return F.anim && !LOOPS[F.id]; }).map(function (F) { return F.id; });
ok(notLoop.length === 0, 'every frame that moves keeps moving on an opened profile (a layer that loops)' + (notLoop.length ? ' — not ' + notLoop.join(', ') : ''));
var stuck = [];
Object.keys(LAYER).forEach(function (id) { Object.keys(LAYER[id]).forEach(function (L) {
  var parts = LAYER[id][L].split(',');
  if (parts.length < 2) return;
  parts.forEach(function (p) { var n = (p.match(/\b([pc]fx\w+)\b/) || [])[1]; if (n && KF[n] === false) stuck.push(id + '.' + L + ':' + n); });
}); });
ok(stuck.length === 0, 'a loop after the coming-in says where it starts' + (stuck.length ? ' — ' + stuck.join(', ') : ''));

console.log('\nC. paint, on its creature');
var H = require('./harness.js'), G = global.Game;
ok(G.altIds().slice().sort().join() === ALT_SKINS.map(function (A) { return A.id; }).sort().join(),
   'the painter has exactly the skins on sale');
var calls = 0, threw = [];
function stubCtx() {
  return new Proxy({}, { get: function (t, k) {
    if (k === 'canvas') return { width: 100, height: 100 };
    if (k === 'createRadialGradient' || k === 'createLinearGradient') return function () { return { addColorStop: function () {} }; };
    if (k === 'getImageData') return function () { return { data: new Uint8ClampedArray(4) }; };
    if (k in t) return t[k];
    return function () { calls++; };
  }, set: function (t, k, v) { t[k] = v; return true; } });
}
ALT_SKINS.forEach(function (A) {
  try { G.drawSkinPreview({ getContext: stubCtx, style: {} }, A.of, 60, A.id); }
  catch (e) { threw.push(A.id + ': ' + e.message); }
});
ok(threw.length === 0 && calls > 0, 'every skin paints on its creature (' + calls + ' calls)' + (threw.length ? ' — ' + threw[0] : ''));
H.setSeed(3); G.start(0, {}, 'reindeer', null, 0);
var perkBefore = JSON.stringify(G._consts());
G.setLook('santa');
ok(JSON.stringify(G._consts()) === perkBefore && typeof G._consts().LOOK === 'number',
   'wearing a skin changes nothing on the hill');
G.setLook(''); G.stop();

console.log('\n' + (fail ? fail + ' FAILURE(S)' : 'looks checks passed'));
process.exit(fail ? 1 : 0);
