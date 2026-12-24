/* node test.js — the board server against a real SQLite (node:sqlite, the
   same SQL dialect as D1), with Google and Apple stood in for: Google's
   token and player answers are faked, Apple's certificate and signature
   are made here with a key of our own. */
'use strict';
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

let fails = 0;
function ok(c, msg) { console.log((c ? '  ok   ' : '  FAIL ') + msg); if (!c) fails++; }

/* D1 over node:sqlite: prepare().bind().first()/all()/run() */
function d1(db) {
  return {
    prepare(sql0) {
      /* D1's numbered ?1 ?2 as named :p1 :p2, which every node:sqlite takes
         (Node 22.15's refuses ?NNN: "column index out of range") */
      const sql = sql0.replace(/\?(\d+)/g, ':p$1');
      const used = new Set((sql.match(/:p\d+/g) || []).map((s) => s.slice(1)));
      let args = [];
      const named = () => {
        if (!used.size) return args;
        const o = {};
        args.forEach((v, i) => { if (used.has('p' + (i + 1))) o['p' + (i + 1)] = v; });
        return [o];
      };
      const st = {
        bind(...a) { args = a; return st; },
        async first() { return db.prepare(sql).get(...named()) || null; },
        async all() { return { results: db.prepare(sql).all(...named()) }; },
        async run() { const r = db.prepare(sql).run(...named()); return { meta: { changes: r.changes } }; }
      };
      return st;
    }
  };
}

/* A self-signed certificate made of a fresh RSA key, in DER, built by hand
   so the test needs no openssl: only its SubjectPublicKeyInfo is read. */
function der(tag, body) {
  const n = body.length;
  const len = n < 128 ? Buffer.from([n]) : n < 256 ? Buffer.from([0x81, n]) : Buffer.from([0x82, n >> 8, n & 255]);
  return Buffer.concat([Buffer.from([tag]), len, body]);
}
function fakeCert(spki) {
  const seq = (...p) => der(0x30, Buffer.concat(p));
  const tbs = seq(der(0xa0, der(0x02, Buffer.from([2]))), der(0x02, Buffer.from([1])), seq(der(0x06, Buffer.from([42, 134, 72, 134, 247, 13, 1, 1, 11]))),
                  seq(), seq(der(0x17, Buffer.from('260101000000Z')), der(0x17, Buffer.from('300101000000Z'))), seq(), spki);
  return seq(tbs, seq(der(0x06, Buffer.from([42, 134, 72, 134, 247, 13, 1, 1, 11]))), der(0x03, Buffer.from([0, 1, 2])));
}

(async () => {
  const mod = await import(require('url').pathToFileURL(path.join(__dirname, 'src', 'index.js')).href);
  const W = mod.default;
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  const env = { DB: d1(db), TOKEN_KEY: 'test-key', GOOGLE_CLIENT_ID: 'cid', GOOGLE_CLIENT_SECRET: 'sec', IOS_BUNDLE: 'com.veetalea.icedash' };

  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const cert = fakeCert(publicKey.export({ type: 'spki', format: 'der' }));
  const realFetch = global.fetch;
  global.fetch = async (u, o) => {
    u = String(u);
    if (u === 'https://oauth2.googleapis.com/token') {
      const code = new URLSearchParams(o.body).get('code');
      if (code.startsWith('good')) return new Response(JSON.stringify({ access_token: 'at-' + code }));
      return new Response('{}', { status: 400 });
    }
    if (u === 'https://games.googleapis.com/games/v1/players/me') {
      const who = o.headers.authorization.slice('Bearer at-good-'.length);
      return new Response(JSON.stringify({ playerId: 'g' + who, displayName: 'Droid ' + who }));
    }
    if (u === 'https://static.gc.apple.com/public-key/gc-prod-10.cer') return new Response(cert);
    throw new Error('unexpected fetch ' + u);
  };

  let clock = Date.UTC(2026, 10, 23, 10, 0, 0);       // Monday 23 Nov 2026
  const realNow = Date.now;
  Date.now = () => clock;

  const H = { origin: 'https://localhost', 'content-type': 'application/json' };
  async function call(method, p, o, tok) {
    const h = Object.assign({}, H, tok ? { authorization: 'Bearer ' + tok } : {});
    const r = await W.fetch(new Request('https://board.test' + p, { method, headers: h, body: o ? JSON.stringify(o) : undefined }), env, {});
    let j = null;
    try { j = await r.json(); } catch (e) {}
    return { s: r.status, j, h: r.headers };
  }
  function gcProof(id, name, ts, bundle, tamper) {
    const salt = crypto.randomBytes(8);
    const t8 = Buffer.alloc(8); t8.writeBigUInt64BE(BigInt(ts));
    const sig = crypto.sign('sha256', Buffer.concat([Buffer.from(id), Buffer.from(bundle || 'com.veetalea.icedash'), t8, salt]), privateKey);
    return { plat: 'ios', id: tamper ? id + 'x' : id, bundle: bundle || 'com.veetalea.icedash', name,
             url: 'https://static.gc.apple.com/public-key/gc-prod-10.cer', sig: sig.toString('base64'), salt: salt.toString('base64'), ts };
  }

  console.log('\n--- auth ---');
  let a = await call('POST', '/v1/auth', { plat: 'android', code: 'good-1' });
  ok(a.s === 200 && a.j.token && a.j.k && a.j.name === 'Droid 1', 'Android: a good Play Games code gives a token and the player\'s name (' + JSON.stringify(a.j) + ')');
  ok(a.h.get('access-control-allow-origin') === 'https://localhost', 'with CORS for the app\'s page');
  const tA = a.j.token, kA = a.j.k;
  ok((await call('POST', '/v1/auth', { plat: 'android', code: 'bad' })).s === 401, 'a code Google refuses: 401');
  let i = await call('POST', '/v1/auth', gcProof('T:ios1', 'Pingu', clock));
  ok(i.s === 200 && i.j.token && i.j.name === 'Pingu', 'iPhone: a good Game Center signature gives a token');
  const tI = i.j.token, kI = i.j.k;
  ok((await call('POST', '/v1/auth', gcProof('T:ios2', 'X', clock, null, true))).s === 401, 'a signature for another player: 401');
  ok((await call('POST', '/v1/auth', gcProof('T:ios2', 'X', clock, 'com.other.app'))).s === 401, 'another app\'s bundle: 401');
  ok((await call('POST', '/v1/auth', gcProof('T:ios2', 'X', clock - 7 * 3600000))).s === 401, 'a signature seven hours old: 401');
  const evil = gcProof('T:ios2', 'X', clock); evil.url = 'https://evil.example.com/k.cer';
  ok((await call('POST', '/v1/auth', evil)).s === 401, 'a key that is not on apple.com: 401');
  ok((await call('POST', '/v1/score', { score: 10, dist: 10, secs: 5 })).s === 401, 'a score with no token: 401');
  ok((await call('POST', '/v1/score', { score: 10, dist: 10, secs: 5 }, tA + 'x')).s === 401, 'a token tampered with: 401');
  const nameRe = await call('POST', '/v1/auth', gcProof('T:ios3', 'Bad‮Name\u0000 that is far too long for a row', clock));
  ok(nameRe.j.name === 'BadName that is far too', 'names lose control and direction characters and stop at 24 (' + nameRe.j.name + ')');

  console.log('\n--- scores ---');
  let s = await call('POST', '/v1/score', { score: 5000, dist: 1200, secs: 60, card: 'abc123' }, tA);
  ok(s.s === 200 && s.j.taken && s.j.best === 5000, 'a Freeride run is taken (' + JSON.stringify(s.j) + ')');
  ok((await call('POST', '/v1/score', { score: 6000, dist: 1300, secs: 60 }, tA)).s === 429, 'another a second later: too soon');
  clock += 5000;
  ok((await call('POST', '/v1/score', { score: 900000, dist: 1000, secs: 60 }, tA)).s === 422, 'more points than the metres can give: refused');
  ok((await call('POST', '/v1/score', { score: 9000, dist: 9000, secs: 10 }, tA)).s === 422, 'more metres than the seconds allow: refused');
  ok((await call('POST', '/v1/score', { score: -5, dist: 10, secs: 5 }, tA)).s === 400, 'a negative score: 400');
  s = await call('POST', '/v1/score', { score: 3000, dist: 900, secs: 50 }, tA);
  ok(s.s === 200 && s.j.best === 5000, 'a lower run is taken, the best stays');
  clock += 5000;
  s = await call('POST', '/v1/score', { score: 7000, kind: 'best' }, tI);
  ok(s.s === 200 && s.j.taken && s.j.best === 7000, 'iPhone: the save\'s old best comes in once');
  s = await call('POST', '/v1/score', { score: 9999, kind: 'best' }, tI);
  ok(s.s === 200 && !s.j.taken && s.j.best === 7000, 'and only once');
  s = await call('POST', '/v1/score', { score: 2000, dist: 800, secs: 40, card: 'zz9' }, tI);
  ok(s.s === 200, 'then an iPhone run');

  console.log('\n--- the board ---');
  let t = await call('GET', '/v1/top?span=all');
  ok(t.s === 200 && t.j.rows.length === 2 && t.j.rows[0].score === 7000 && t.j.rows[0].plat === 'ios' && t.j.rows[1].plat === 'android',
     'all time: both phones on one board, the best first (' + JSON.stringify(t.j.rows.map((r) => r.plat + ':' + r.score)) + ')');
  ok(t.j.rows[0].k === kI && t.j.rows[1].k === kA && !JSON.stringify(t.j).includes('ios1'), 'each row has its key, and no player id');
  ok(t.j.rows[1].card === 'abc123' && t.j.rows[0].card === 'zz9', 'and the card');
  t = await call('GET', '/v1/top?span=day');
  ok(t.j.rows.length === 2 && t.j.rows[0].score === 5000 && t.j.rows[1].score === 2000,
     'today: the old best is not a run of today, only the runs are (' + JSON.stringify(t.j.rows.map((r) => r.score)) + ')');
  ok(t.j.rows[0].best === 5000 && t.j.rows[1].best === 7000 && !('best' in (await call('GET', '/v1/top?span=all')).j.rows[0]),
     'and each row carries the player\'s best of all time, for their card (' + JSON.stringify(t.j.rows.map((r) => r.best)) + ')');
  ok((await call('GET', '/v1/top?span=year')).s === 400, 'an unknown span: 400');
  let me = await call('GET', '/v1/me', null, tA);
  ok(me.j.all.rank === 2 && me.j.all.score === 5000 && me.j.day.rank === 1 && me.j.week.rank === 1 && me.j.k === kA,
     'my places: 2nd of all time, 1st today and this week (' + JSON.stringify(me.j) + ')');

  clock += 86400000;                                   // Tuesday
  t = await call('GET', '/v1/top?span=day');
  ok(t.j.rows.length === 0, 'the next day starts empty');
  t = await call('GET', '/v1/top?span=week');
  ok(t.j.rows.length === 2, 'the week goes on');
  s = await call('POST', '/v1/score', { score: 1000, dist: 400, secs: 30 }, tA);
  me = await call('GET', '/v1/me', null, tA);
  ok(me.j.day.score === 1000 && me.j.week.score === 5000 && me.j.all.score === 5000, 'a new day\'s run starts the day again, the week keeps its best');
  clock += 6 * 86400000;                               // next Monday
  me = await call('GET', '/v1/me', null, tA);
  ok(me.j.week === null && me.j.day === null && me.j.all.rank === 2, 'a new week: no place this week until a run');

  console.log('\n--- cards ---');
  clock += 5000;
  ok((await call('POST', '/v1/card', { card: 'NEW42' }, tA)).s === 200, 'a new card goes up');
  ok((await call('POST', '/v1/card', { card: 'bad card!' }, tA)).s === 400, 'nonsense is refused');
  let c = await call('GET', '/v1/cards');
  ok(c.j.rows[0].card === 'new42' && c.j.rows[0].k === kA, 'the newest card comes first');

  console.log('\n--- taps (1.3.13) ---');
  ok(!('taps' in c.j.rows[0]), 'a player who never sent taps has none on their row (an older app)');
  clock += 5000;
  ok((await call('POST', '/v1/score', { score: 800, dist: 300, secs: 30, taps: 1234 }, tA)).s === 200, 'a run goes up with the taps');
  ok((await call('POST', '/v1/card', { taps: 1500 }, tA)).s === 200, 'the taps alone can go up, with no card');
  ok((await call('POST', '/v1/card', { taps: 900 }, tA)).s === 200 && db.prepare("SELECT taps FROM players WHERE plat = 'android'").get().taps === 1500,
     'a late send with fewer never lowers them');
  ok((await call('POST', '/v1/card', {}, tA)).s === 400 && (await call('POST', '/v1/card', { taps: -5 }, tA)).s === 400 &&
     (await call('POST', '/v1/card', { taps: 2e9 }, tA)).s === 400, 'no card and no sensible taps: 400');
  c = await call('GET', '/v1/cards?t=taps');
  ok(c.j.rows[0].card === 'new42' && c.j.rows[0].k === kA && c.j.rows[0].taps === 1500,
     'the taps alone leave the card as it was, and come back with it (' + JSON.stringify(c.j.rows[0]) + ')');
  t = await call('GET', '/v1/top?span=all&t=taps');
  ok(t.j.rows.find((x) => x.k === kA).taps === 1500 && !('taps' in t.j.rows.find((x) => x.k === kI)),
     'and on the board\'s rows, only for those who have some (' + JSON.stringify(t.j.rows.map((x) => x.taps)) + ')');
  clock += 5000;
  ok((await call('POST', '/v1/score', { score: 20, kind: 'best', taps: 77 }, tI)).s === 200 &&
     db.prepare("SELECT taps FROM players WHERE plat = 'ios'").get().taps === 0, 'the old best, already taken, does not take taps either');

  console.log('\n--- stats (1.3.14) ---');
  const st = () => db.prepare("SELECT stats, stats_t FROM players WHERE plat = 'android'").get();
  ok((await call('POST', '/v1/score', { score: 900, dist: 330, secs: 33, stats: { runs: 12, tfish: 3400.6, gold: 7, v: '1.3.14' } }, tA)).s === 200 &&
     st().stats === '{"runs":12,"tfish":3400,"gold":7,"v":"1.3.14"}' && st().stats_t > 0,
     'a run goes up with the stats, whole numbers kept (' + st().stats + ')');
  ok((await call('POST', '/v1/card', { stats: { runs: 13, fish: -4, owned: 999, evil: 'x', v: '1; DROP' } }, tA)).s === 200 &&
     st().stats === '{"runs":13}', 'the stats alone can go up; anything out of range or unknown is dropped (' + st().stats + ')');
  ok((await call('POST', '/v1/card', { taps: 1600 }, tA)).s === 200 && st().stats === '{"runs":13}',
     'a send with no stats leaves the last ones as they were');
  ok((await call('POST', '/v1/card', { stats: { evil: 1 } }, tA)).s === 400 && (await call('POST', '/v1/card', { stats: 'x' }, tA)).s === 400,
     'nothing sensible at all: 400');
  t = await call('GET', '/v1/top?span=all&t=stats'); c = await call('GET', '/v1/cards?t=stats');
  ok(!JSON.stringify(t.j).includes('runs') && !JSON.stringify(c.j).includes('runs') &&
     !JSON.stringify((await call('GET', '/v1/me', null, tA)).j).includes('runs'),
     'and they are never in any answer: the board, the cards, the player\'s own place');

  console.log('\n--- a cheat: banned, reset ---');
  db.prepare("UPDATE players SET banned = 1 WHERE id = (SELECT id FROM players WHERE plat = 'android')").run();
  t = await call('GET', '/v1/top?span=all&b=1');
  ok(t.j.rows.every((x) => x.plat !== 'android'), 'a banned player is off the board');
  ok((await call('GET', '/v1/cards?b=1')).j.rows.every((x) => x.plat !== 'android'), 'and off the cards');
  clock += 5000;
  const sb = await call('POST', '/v1/score', { score: 999999, dist: 40000, secs: 900 }, tA);
  ok(sb.s === 200 && sb.j.taken === false, 'their score is answered as taken, and kept out');
  ok(db.prepare("SELECT best FROM players WHERE plat = 'android'").get().best < 999999, 'it never reaches their row');
  const mb = await call('GET', '/v1/me', null, tA);
  ok(mb.s === 200 && mb.j.all === null, 'they have no place on the board');
  db.prepare("UPDATE players SET banned = 0, best = 0, best_t = 0, day_best = 0, week_best = 0, imported = 1 WHERE plat = 'android'").run();
  clock += 5000;
  ok((await call('POST', '/v1/score', { score: 4000000, kind: 'best' }, tA)).j.taken === false, 'reset: the save\'s old best is not taken again');
  clock += 5000;
  const sr = await call('POST', '/v1/score', { score: 300, dist: 200, secs: 20 }, tA);
  ok(sr.j.taken === true && db.prepare("SELECT best FROM players WHERE plat = 'android'").get().best === 300, 'and they start again from their next run');

  console.log('\n--- forget ---');
  ok((await call('DELETE', '/v1/me', null, tI)).s === 200, 'a player can be removed');
  t = await call('GET', '/v1/top?span=all');
  ok(t.j.rows.length === 1 && t.j.rows[0].plat === 'android', 'and is gone from the board');
  ok((await call('POST', '/v1/score', { score: 100, dist: 100, secs: 20 }, tI)).s === 401, 'their token no longer scores');

  console.log('\n--- the transfer code ---');
  const playersBefore = db.prepare('SELECT COUNT(*) AS n, SUM(best) AS b FROM players').get();
  const saveA = JSON.stringify({ best: 41000, runs: 300, fish: 9000, owned: ['snowcap', 'mitten'], lv: { mitten: 4 }, up: { rush: 7 } });
  let x = await call('POST', '/v1/transfer', { save: saveA });
  ok(x.s === 200 && /^[2-9A-HJKMNP-Z]{3}-[2-9A-HJKMNP-Z]{4}$/.test(x.j.code) && x.j.until === clock + 24 * 3600000,
     'a save in, a code out, good for 24 hours, no 0/O/1/I/L in it (' + x.j.code + ')');
  ok(x.h.get('access-control-allow-origin') === 'https://localhost', 'with CORS for the app\'s page, and no token asked');
  const codeA = x.j.code;
  let tk = await call('POST', '/v1/transfer/take', { code: codeA.toLowerCase().replace('-', ' ') });
  ok(tk.s === 200 && tk.j.save === saveA, 'the code, typed small with a space, gives the very save back');
  ok((await call('POST', '/v1/transfer/take', { code: codeA })).s === 200, 'and again (the player looked and came back), until it is spent');
  ok((await call('POST', '/v1/transfer/done', { code: codeA })).s === 200 &&
     (await call('POST', '/v1/transfer/take', { code: codeA })).s === 404, 'spent: the code gives nothing any more');
  ok((await call('POST', '/v1/transfer/take', { code: 'O0I-1LXX' })).s === 404 &&
     (await call('POST', '/v1/transfer/take', { code: '' })).s === 404, 'a code that cannot be: 404');
  ok((await call('POST', '/v1/transfer', { save: '[1,2]' })).s === 400 && (await call('POST', '/v1/transfer', { save: 'nope' })).s === 400 &&
     (await call('POST', '/v1/transfer', {})).s === 400, 'only a save (a JSON object) is taken');
  ok((await call('POST', '/v1/transfer', { save: JSON.stringify({ s: 'x'.repeat(270000) }) })).s === 413, 'and not one far too big');
  const big = JSON.stringify({ runs: 1, s: 'x'.repeat(60000) });
  x = await call('POST', '/v1/transfer', { save: big });
  ok(x.s === 200 && (await call('POST', '/v1/transfer/take', { code: x.j.code })).j.save === big, 'a save of 60 KB goes through whole');
  const codeB = (await call('POST', '/v1/transfer', { save: saveA })).j.code;
  for (let n = 0; n < 10; n++) await call('POST', '/v1/transfer/take', { code: codeB });
  ok((await call('POST', '/v1/transfer/take', { code: codeB })).s === 404, 'read ten times, a code is gone');
  const codeC = (await call('POST', '/v1/transfer', { save: saveA })).j.code;
  clock += 24 * 3600000 + 1000;
  ok((await call('POST', '/v1/transfer/take', { code: codeC })).s === 404, 'a day later, a code is gone');
  await call('POST', '/v1/transfer', { save: saveA });
  ok(db.prepare('SELECT COUNT(*) AS n FROM transfers WHERE until < ?').get(clock).n === 0, 'and codes past their time are cleared when a new one is made');
  const playersAfter = db.prepare('SELECT COUNT(*) AS n, SUM(best) AS b FROM players').get();
  ok(playersAfter.n === playersBefore.n && playersAfter.b === playersBefore.b, 'the board knows nothing of it');
  const seen = new Set();
  for (let n = 0; n < 300; n++) {
    const c = mod.xferCode((await call('POST', '/v1/transfer', { save: '{}' })).j.code);
    if (c) seen.add(c);
  }
  ok(seen.size === 300, 'three hundred codes, all different and all readable back');

  console.log('\n--- seasons (1.3.20) ---');
  /* a token lasts 30 days: the players sign in again as the months go by */
  const P1 = {}, P2 = {}, P3 = {}, P4 = {};
  const relog = async () => { for (const [P, code] of [[P1, 's1'], [P2, 's2'], [P3, 's3'], [P4, 's4']])
    Object.assign(P, (await call('POST', '/v1/auth', { plat: 'android', code: 'good-' + code })).j); };
  const run = async (P, n) => { clock += 4000; return call('POST', '/v1/score', { score: n, dist: Math.ceil(n / 30), secs: 600 }, P.token); };
  clock = Date.UTC(2026, 11, 20, 12, 0, 0);               // December 2026: before the first season
  await relog();
  await run(P1, 500);
  let sn = await call('GET', '/v1/top?span=season&t=dec');
  ok(sn.s === 200 && sn.j.s === 0 && sn.j.rows.length === 1 && sn.j.ends === Date.UTC(2027, 0, 1),
     'December 2026 is Season 0: its board is there, and it ends on 1 January (' + JSON.stringify({ s: sn.j.s, n: sn.j.rows.length }) + ')');
  clock = Date.UTC(2027, 0, 10, 9, 0, 0);                  // January 2027: Season 1
  await relog();
  await run(P1, 4000); await run(P2, 6000); await run(P3, 4000); await run(P4, 9000); await run(P1, 1200);
  clock += 4000;
  await call('POST', '/v1/score', { score: 90000, kind: 'best' }, P3.token);
  db.prepare("UPDATE players SET banned = 1 WHERE id = 'a:gs4'").run();
  sn = await call('GET', '/v1/top?span=season&t=jan');
  ok(sn.j.s === 1 && sn.j.rows.map((r) => r.k).join() === [P2.k, P1.k, P3.k].join() && sn.j.rows[1].score === 4000,
     'January is Season 1: the month\'s best of each, a tie to the earlier, the old best and a banned player left out (' +
     JSON.stringify(sn.j.rows.map((r) => r.score)) + ')');
  let m1 = await call('GET', '/v1/me', null, P1.token);
  ok(m1.j.season && m1.j.season.rank === 2 && m1.j.season.score === 4000 && m1.j.s === 1 && m1.j.badges.length === 0 && m1.j.badge === '',
     'my place this season: 2nd, no badges yet (' + JSON.stringify(m1.j.season) + ')');
  ok((await call('POST', '/v1/badge', { s: 1, p: 2 }, P1.token)).s === 403, 'a badge of a season still going: refused');
  clock = Date.UTC(2027, 1, 1, 0, 0, 30);                  // February: Season 2
  await relog();
  sn = await call('GET', '/v1/top?span=season&t=feb');
  ok(sn.j.s === 2 && sn.j.rows.length === 0, 'a new month: an empty board');
  await run(P3, 700);
  const res = db.prepare('SELECT id, place, score FROM season_results WHERE season = ? ORDER BY place').all(2027 * 12);
  ok(res.map((r) => r.id + ':' + r.place).join() === 'a:gs2:1,a:gs1:2,a:gs3:3' &&
     db.prepare('SELECT players FROM seasons WHERE season = ?').get(2027 * 12).players === 3,
     'January closed by the first run of February, before that run moved its row: three places (' + JSON.stringify(res) + ')');
  ok(db.prepare('SELECT COUNT(*) AS n FROM seasons WHERE season < ?').get(2027 * 12).n === 0, 'December, Season 0, is never closed into badges');
  m1 = await call('GET', '/v1/me', null, P1.token);
  ok(m1.j.s === 2 && m1.j.season === null && JSON.stringify(m1.j.badges) === JSON.stringify([{ s: 1, p: 2, of: 3, score: 4000 }]),
     'my badges: Season 1, 2nd of 3; no place yet this season (' + JSON.stringify(m1.j.badges) + ')');
  ok((await call('POST', '/v1/badge', { s: 1, p: 1 }, P1.token)).s === 403 && (await call('POST', '/v1/badge', { s: 1, p: 2 }, P2.token)).s === 403 &&
     (await call('POST', '/v1/badge', { s: 'x' }, P1.token)).s === 400, 'another\'s place, or nonsense: refused');
  const bd = await call('POST', '/v1/badge', { s: 1, p: 2 }, P1.token);
  ok(bd.s === 200 && bd.j.badge === '1:2:3', 'my own place: it is my badge now (' + bd.j.badge + ')');
  await run(P1, 300);
  clock += 4000; await call('POST', '/v1/card', { card: 'abc' }, P1.token);
  sn = await call('GET', '/v1/top?span=season&t=feb2');
  c = await call('GET', '/v1/cards?t=feb2');
  ok(sn.j.rows.find((r) => r.k === P1.k).badge === '1:2:3' && !('badge' in sn.j.rows.find((r) => r.k === P3.k)) &&
     c.j.rows.find((r) => r.k === P1.k).badge === '1:2:3', 'and it goes out with my rows and my card, nobody else gets one');
  ok((await call('POST', '/v1/badge', {}, P1.token)).j.badge === '' &&
     !('badge' in (await call('GET', '/v1/cards?t=feb3')).j.rows.find((r) => r.k === P1.k)), 'none shown: taken off');
  clock = Date.UTC(2027, 3, 3, 8, 0, 0);                   // April: nobody came in March
  await relog();
  m1 = await call('GET', '/v1/me', null, P3.token);
  ok(m1.j.s === 4 && m1.j.badges.map((b) => b.s + ':' + b.p + '/' + b.of).join() === '2:1/2,1:3/3',
     'a month with nobody asking: February still closed, in April, the newest badge first (' + JSON.stringify(m1.j.badges) + ')');
  ok(!db.prepare('SELECT COUNT(*) AS n FROM seasons WHERE season = ?').get(2027 * 12 + 2).n, 'and March, which nobody played, is no season of anyone\'s');
  ok((await call('DELETE', '/v1/me', null, P3.token)).s === 200 &&
     db.prepare("SELECT COUNT(*) AS n FROM season_results WHERE id = 'a:gs3'").get().n === 0, 'a player removed takes their places with them');
  ok(mod.monthOf(Date.UTC(2027, 0, 31, 23, 59, 59)) === 2027 * 12 && mod.monthOf(Date.UTC(2027, 1, 1)) === 2027 * 12 + 1 && mod.seasonNo(2027 * 12 + 11) === 12,
     'a month is UTC; December 2027 is Season 12');

  console.log('\n--- small things ---');
  ok(mod.weekOf(Date.UTC(2026, 10, 29, 23, 0)) === '2026-11-23' && mod.weekOf(Date.UTC(2026, 10, 30, 0, 1)) === '2026-11-30', 'the week starts on Monday, UTC');
  const tok = await mod.signToken({ p: 'a:x', e: clock - 1 }, 'k');
  ok((await mod.readToken(tok, 'k')) === null, 'an expired token is no token');
  ok((await call('OPTIONS', '/v1/score')).s === 204, 'the CORS question is answered');
  const other = await W.fetch(new Request('https://board.test/v1/top', { headers: { origin: 'https://evil.example.com' } }), env, {});
  ok(!other.headers.get('access-control-allow-origin'), 'and only for the app\'s own pages');

  Date.now = realNow; global.fetch = realFetch;
  console.log(fails ? '\n' + fails + ' FAILURE(S)' : '\nboard server checks passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
