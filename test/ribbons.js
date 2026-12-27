/* node test/ribbons.js — the ribbons for the card (1.3.20; the owner, 24 Dec
   2026: the Market's Ornamente, frames and ribbons, 12 bought only with
   golden fish, some with words that move): each priced, named in every
   language, drawn (css/ribbons.css), carried on the card's code, and only
   the player's once bought. */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
var fails = 0;
function ok(c, msg) { console.log((c ? '  ok   ' : '  FAIL ') + msg); if (!c) fails++; }
var J = function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); };
var ctx = { console: console };
vm.createContext(ctx);
['js/i18n.js', 'js/i18n-ro.js', 'js/i18n-es.js', 'js/i18n-pt.js', 'js/i18n-de.js', 'js/achievements.js', 'js/skins.js'].forEach(function (f) {
  try { vm.runInContext(J(f), ctx, { filename: f }); } catch (e) { console.log('  (' + f + ': ' + e.message + ')'); }
});
var R = vm.runInContext('TITLES.filter(function (T) { return T.rib; })', ctx);
var M = R.filter(function (T) { return T.currency !== 'chest'; }), C = R.filter(function (T) { return T.currency === 'chest'; });
var css = J('css/ribbons.css'), body = css.replace(/\/\*[\s\S]*?\*\//g, '');

console.log('\n--- the twelve, and the eight of the chests ---');
ok(M.length === 12 && M.filter(function (T) { return T.anim; }).length === 4, 'twelve in the Market, four with words that move (' + M.map(function (T) { return T.id; }).join() + ')');
ok(M.every(function (T) { return T.currency === 'gold' && T.price >= 15 && T.price <= 300; }), 'each for golden fish only, from 15 to 300');
ok(M.filter(function (T) { return T.anim; }).every(function (T) { return M.filter(function (U) { return !U.anim; }).every(function (U) { return U.price < T.price; }); }),
   'every one that moves dearer than every still one');
/* the chests' own (the owner, 24 Dec 2026: "da, go - fa-le"): eight, never sold, after the twelve */
ok(C.length === 8 && C.filter(function (T) { return T.anim; }).length === 3 && C.every(function (T) { return !T.price; }),
   'eight found only in chests, three that move, no price (' + C.map(function (T) { return T.id; }).join() + ')');
ok(R.indexOf(C[0]) === M.length, 'the chests\' own come after the twelve (only ever add at the end)');
ok(vm.runInContext('TITLES.slice(0, 10).every(function (T) { return !T.rib && "ach" in T; }) && TITLES.length <= 64', ctx),
   'after the ten titles won with trophies, which stay as they were; never more than 64 (six bits on the card)');
ok(R.every(function (T) { return vm.runInContext('ribbonRar(TITLES[idxOf(TITLES, "' + T.id + '")])', ctx) === (T.anim ? 'legendary' : 'epic'); }),
   'Epic, or Legendary if it moves');

console.log('\n--- their words ---');
var langs = ['en', 'ru', 'ro', 'es', 'pt', 'de'];
var miss = [];
R.forEach(function (T) {
  var S = vm.runInContext('STRINGS["prof.t.' + T.id + '"]', ctx);
  langs.forEach(function (l) { if (!S || !S[l]) miss.push(T.id + ':' + l); });
});
ok(miss.length === 0, 'each named in all six languages' + (miss.length ? ' (missing ' + miss.join() + ')' : ''));
var long = [];
R.forEach(function (T) { langs.forEach(function (l) { var w = vm.runInContext('STRINGS["prof.t.' + T.id + '"].' + l, ctx); if (w && w.length > 22) long.push(l + ':' + w); }); });
ok(long.length === 0, 'none longer than 22 letters, to fit the card at 320 px' + (long.length ? ' (' + long.join(', ') + ')' : ''));
['shop.tab.orn', 'orn.ribbons', 'orn.ribNote'].forEach(function (k) {
  var S = vm.runInContext('STRINGS["' + k + '"]', ctx);
  ok(S && langs.every(function (l) { return S[l]; }), k + ' in all six (' + (S ? S.ro : '-') + ')');
});

console.log('\n--- their pictures ---');
ok(R.every(function (T) { return body.indexOf('.rb-' + T.id + '{') >= 0; }), 'each drawn in css/ribbons.css (.rb-<id>)');
ok(!/filter\s*:|drop-shadow/.test(body), 'with no filters (SYSTEMS: stray pieces on the owner\'s GPU)');
ok(!/url\((?!"data:)/.test(body), 'and no image files: every picture is SVG data in the CSS');
ok(R.filter(function (T) { return T.anim; }).every(function (T) { return new RegExp('\\.rb-' + T.id + '[^{]*\\{[^}]*animation').test(body); }), 'every one that moves has an animation');
var html = J('index.html'), build = J('build-android.sh');
ok(/href="css\/ribbons\.css"/.test(html) && /^css\/ribbons\.css$/m.test(build), 'on the page, and in the apps\' files (build-android.sh)');

console.log('\n--- on the card ---');
var rt = R.map(function (T) {
  return vm.runInContext('(function(){var c={skin:"puffin",alt:"",frame:"gold",title:"' + T.id + '",trophies:7,medals:[]};return profileFrom(profileTag(c)).title;})()', ctx);
});
ok(rt.join() === R.map(function (T) { return T.id; }).join(), 'every ribbon goes up with the card and comes back the same');
var old = vm.runInContext('(function(){var n=profileTag({skin:"puffin",frame:"gold",title:"flame",trophies:7,medals:[]});var T=TITLES.slice(0,10);return (T[parseInt(n,36)%Math.pow(64,2)/64|0]||T[0]).id;})()', ctx);
ok(old === 'rookie', 'a build from before, with only the ten titles, reads it as the Rookie, not as a wrong title (' + old + ')');
var won = vm.runInContext('(function(){var T=TITLES[idxOf(TITLES,"north")];return [titleWon({ach:[],prof:{ribs:[]}},T),titleWon({ach:[],prof:{ribs:["north"]}},T),titleWon({ach:[]},T),titleWon({ach:[],prof:{ribs:[]}},TITLES[0])];})()', ctx);
ok(JSON.stringify(won) === '[false,true,false,true]', 'a ribbon is the player\'s only once bought; the Rookie always (' + JSON.stringify(won) + ')');

console.log(fails ? '\n' + fails + ' FAILURE(S)' : '\nribbons checks passed');
process.exit(fails ? 1 : 0);
