/* The trophies sent to Play Games / Game Center (native.js PLAT.achSync,
   TODO 16): only what grew goes, a trophy earned goes as done, a counted one
   as its steps, one the store does not know is let be, and a refusal (not
   signed in) is tried again at the next save. Run: node test/achplat.js */
'use strict';
var fs = require('fs'), vm = require('vm'), path = require('path');
var root = path.join(__dirname, '..');
var fails = 0;
function ok(c, m) { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; }

function world(plat, known, signedIn) {
  var calls = [], store = {};
  var ctx = {
    console: console, setTimeout: setTimeout, clearTimeout: clearTimeout, JSON: JSON, Math: Math,
    localStorage: { getItem: function (k) { return k in store ? store[k] : null; }, setItem: function (k, v) { store[k] = String(v); } },
    Event: function (n) { this.type = n; },
    document: { addEventListener: function () {}, querySelector: function () { return null; }, getElementById: function () { return null; }, createElement: function () { return { style: {}, setAttribute: function () {}, appendChild: function () {}, addEventListener: function () {} }; } }, navigator: { userAgent: '' }, location: { href: '', hash: '', search: '' },
    SKINS: [{ id: 'a', currency: 'fish' }, { id: 'b', currency: 'fish' }], COURSES: [1, 2],
    linesDone: function (s) { return s.lines || 0; }, starsTotal: function () { return 0; }
  };
  var listeners = {};
  ctx.window = ctx;
  ctx.addEventListener = function (n, f) { (listeners[n] = listeners[n] || []).push(f); };
  ctx.dispatchEvent = function (e) { (listeners[e.type] || []).forEach(function (f) { f(e); }); };
  var PG = {
    status: function () { return Promise.resolve({ available: true, signedIn: signedIn.v }); },
    submit: function () { return Promise.resolve({ sent: false }); },
    achSet: function (w) {
      calls.push(w);
      if (known.indexOf(w.id) < 0) return Promise.resolve({ sent: false, missing: true });
      return Promise.resolve({ sent: signedIn.v });
    },
    achShow: function () { return Promise.resolve(); }
  };
  ctx.Capacitor = { isNativePlatform: function () { return true; }, getPlatform: function () { return plat; },
                    Plugins: plat === 'ios' ? { GameCenter: PG } : { PlayGames: PG } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/achievements.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/native.js'), 'utf8'), ctx);
  return { ctx: ctx, calls: calls, store: store, PLAT: ctx.ICEDASH_PLATFORM };
}
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function save(o) {
  var s = { ach: [], runs: 0, bestDist: 0, totFish: 0, owned: ['snowcap'], totGold: 0 };
  for (var k in o) s[k] = o[k];
  return s;
}

(async function () {
  var signed = { v: true };
  var w = world('android', ['first', 'dist500', 'fish3000', 'wearAll', 'gold1'], signed);
  await wait(10);
  ok(typeof w.PLAT.achSync === 'function' && typeof w.PLAT.achShow === 'function', 'native.js gives achSync and achShow');
  ok(w.ctx.ACHIEVEMENTS.length === 39, '39 trophies, one achievement each');

  // a player with trophies already: the first start sends them all
  w.PLAT.achSync(save({ ach: ['first'], runs: 3, bestDist: 320, totFish: 2500 }));
  await wait(1700);
  var by = {}; w.calls.forEach(function (c) { by[c.id] = c; });
  ok(by.first && by.first.steps === 1 && by.first.total === 1, 'an earned one-time trophy is unlocked');
  ok(by.dist500 && by.dist500.steps === 320 && by.dist500.total === 500, 'a counted one goes as its steps (320 of 500)');
  ok(by.fish3000 && by.fish3000.steps === 2500 && by.fish3000.total === 10000, 'fish3000 counted from the total fish');
  ok(!by.gold1, 'nothing to send for a trophy at 0');
  var missing = w.calls.filter(function (c) { return ['first', 'dist500', 'fish3000', 'wearAll', 'gold1'].indexOf(c.id) < 0; }).map(function (c) { return c.id; });
  ok(JSON.parse(w.store['icedash-ach']).dist500 === 320, 'what was taken is kept');

  // the same save again: nothing goes; one grew: only it goes
  w.calls.length = 0;
  w.PLAT.achSync(save({ ach: ['first'], runs: 4, bestDist: 320, totFish: 2500 }));
  await wait(1700);
  ok(w.calls.filter(function (c) { return missing.indexOf(c.id) < 0; }).length === 0, 'nothing sent twice');
  ok(w.calls.filter(function (c) { return missing.indexOf(c.id) >= 0; }).length === 0, 'an achievement the store has not got is not asked again');
  w.PLAT.achSync(save({ ach: ['first', 'dist500'], runs: 5, bestDist: 600, totFish: 2600 }));
  await wait(1700);
  by = {}; w.calls.forEach(function (c) { by[c.id] = c; });
  ok(by.dist500 && by.dist500.steps === 500, 'earned: a counted one goes full');
  ok(by.fish3000 && by.fish3000.steps === 2600 && Object.keys(by).length === 2, 'only what grew goes');

  // a counted trophy not earned never goes full, even past its goal (the goal moved)
  w.calls.length = 0;
  w.PLAT.achSync(save({ ach: ['first', 'dist500'], runs: 5, bestDist: 600, totFish: 12000 }));
  await wait(1700);
  by = {}; w.calls.forEach(function (c) { by[c.id] = c; });
  ok(by.fish3000 && by.fish3000.steps === 9999, 'not in save.ach: one step short of done');

  // not signed in: nothing kept, it goes again once signed in
  signed.v = false; w.calls.length = 0;
  w.PLAT.achSync(save({ ach: ['first', 'dist500', 'gold1'], runs: 5, bestDist: 600, totFish: 12000, totGold: 1 }));
  await wait(1700);
  ok(w.calls.length === 1 && w.calls[0].id === 'gold1', 'not signed in: tried, and stopped');
  signed.v = true; w.calls.length = 0;
  w.PLAT.achSync(save({ ach: ['first', 'dist500', 'gold1'], runs: 5, bestDist: 600, totFish: 12000, totGold: 1 }));
  await wait(1700);
  var sent = w.calls.filter(function (c) { return c.id === 'gold1'; });
  ok(sent.length === 1 && sent[0].steps === 1, 'signed in: it goes');

  // the iPhone answers the same calls
  var i = world('ios', ['first'], { v: true });
  await wait(10);
  i.PLAT.achSync(save({ ach: ['first'], runs: 1 }));
  await wait(1700);
  ok(i.calls.some(function (c) { return c.id === 'first' && c.steps === 1; }), 'iPhone: the same call to GameCenter');

  console.log(fails ? fails + ' failed' : 'all passed');
  process.exit(fails ? 1 : 0);
})();
