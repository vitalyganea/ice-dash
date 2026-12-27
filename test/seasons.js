/* node test/seasons.js — the seasons' months and badges (1.3.20, js/seasons.js):
   a season is a calendar month, UTC, Season 1 January 2027, as on the server
   (server/src/index.js monthOf, seasonNo; its own checks are server/test.cjs) */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
var fails = 0;
function ok(c, msg) { console.log((c ? '  ok   ' : '  FAIL ') + msg); if (!c) fails++; }
var ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'seasons.js'), 'utf8'), ctx);
var S = function (y, m, d, h) { return ctx.seasonAt(Date.UTC(y, m, d || 1, h || 0)); };

console.log('\n--- the months ---');
ok(S(2027, 0, 1).n === 1 && S(2027, 0, 31, 23).n === 1 && S(2027, 1, 1).n === 2, 'January 2027 is Season 1, February Season 2, the change at midnight UTC');
ok(S(2026, 11, 24).n === 0 && S(2026, 10, 1).n === -1, 'December 2026 is Season 0, before the first');
ok(S(2027, 11, 15).n === 12 && S(2028, 0, 2).n === 13, 'December 2027 is Season 12, and the year turns with no gap');
var mar = S(2027, 2, 3, 10);
ok(mar.n === 3 && mar.starts === Date.UTC(2027, 2, 1) && mar.ends === Date.UTC(2027, 3, 1), 'a season knows when it began and when it ends');
ok(S(2027, 11, 10).ends === Date.UTC(2028, 0, 1), 'December\'s ends on the first of January');
var L = ctx.seasonLeft(Date.UTC(2027, 2, 3, 10, 0, 0));
ok(L.d === 28 && L.h === 14 && L.m === 0 && !L.last, '3 March at 10:00: 28 days 14 hours left (' + JSON.stringify(L) + ')');
L = ctx.seasonLeft(Date.UTC(2027, 2, 31, 22, 30, 10));
ok(L.d === 0 && L.h === 1 && L.m === 30 && L.last, 'the last day: hours and minutes, rounded up, and it is the last (' + JSON.stringify(L) + ')');
L = ctx.seasonLeft(Date.UTC(2027, 2, 31, 23, 59, 59, 500));
ok(L.d === 0 && L.h === 0 && L.m === 1, 'half a second before its end it still says a minute, never nothing');

console.log('\n--- the badges ---');
var b = ctx.badgeParse('3:37:1240');
ok(b && b.s === 3 && b.p === 37 && b.of === 1240 && ctx.badgeKey(b) === '3:37:1240', 'a badge as the server sends it, and back');
ok(ctx.badgeParse('') === null && ctx.badgeParse('0:5:9') === null && ctx.badgeParse('3:x') === null && ctx.badgeParse('3:1.5:9') === null,
   'nonsense is no badge');
ok(ctx.badgeParse('2:40:10').of === 40, 'players never fewer than the place');
ok(ctx.badgePlace(1) === '#1' && ctx.badgePlace(9999) === '#9999' && ctx.badgePlace(15320) === '#15k', 'the place as it fits: #1, #9999, #15k');
var svg = function (p) { return ctx.badgeSvg({ s: 3, p: p }, 60); };
ok(/sbadge-1/.test(svg(1)) && /sbadge-2/.test(svg(2)) && /sbadge-3/.test(svg(3)) && /sbadge-4/.test(svg(4)) && /sbadge-4/.test(svg(888)) &&
   /sbadge-5/.test(ctx.badgeSvg({ s: 3, p: 0 }, 60)), 'first, second and third each their own, everyone else the same; the season\'s emblem with no place');
ok(/>#37</.test(svg(37)) && />S3</.test(svg(37)) && />SEZONUL 3</.test(ctx.badgeSvg({ s: 3, p: 37 }, 150, 'SEZONUL 3')),
   'the place and the season on it, the season in words when it is big');
ok(/height="60"/.test(svg(37)) && /width="50"/.test(svg(37)), 'as tall as asked, five sixths as wide');
var ids = (svg(1) + svg(1)).match(/id="(bd\d+)m"/g);
ok(ids && ids.length === 2 && ids[0] !== ids[1], 'two on one page keep their own gradients');
ok(!/filter|drop-shadow|feGaussian/.test(svg(1) + svg(2) + svg(3) + svg(40) + ctx.badgeSvg({ s: 1, p: 0 }, 60)), 'no filters in them (SYSTEMS: stray pieces on the owner\'s GPU)');

console.log(fails ? '\n' + fails + ' FAILURE(S)' : '\nseasons checks passed');
process.exit(fails ? 1 : 0);
