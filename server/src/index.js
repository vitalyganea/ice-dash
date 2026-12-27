/* ===========================================================
   Ice Dasher's board server (1.3.5) — Cloudflare Workers + D1
   -----------------------------------------------------------
   Asked for by the owner, 22 Nov 2026: one Freeride board for Android and
   iPhone together. Google Play Games and Game Center cannot show each
   other's players, so the board lives here. The game's own panel already
   draws the rows (ui.js); only where they come from changes (native.js).

   Who sends a score is proven once, at /v1/auth:
     - Android: a Play Games server auth code (requestServerSideAccess),
       exchanged with Google for the player's id and name;
     - iPhone: Game Center's identity signature (fetchItems(for
       IdentityVerificationSignature:)), checked against Apple's own key.
   The answer is a token of ours (30 days), sent with every score after.

   Routes (JSON; CORS for the apps' own pages):
     POST   /v1/auth   {plat:'android', code} | {plat:'ios', id, bundle, url, sig, salt, ts, name}
                       -> {token, k, name}
     POST   /v1/score  {score, dist, secs, card?, taps?, stats?}  a Freeride run
                       {score, kind:'best', card?, taps?, stats?} the save's old best, once
     POST   /v1/card   {card?, taps?, stats?}      the profile card as it is now,
                                                   and/or the taps, the stats (one of them)
     GET    /v1/top?span=all|day|week|season -> {span, rows:[{rank, name, score, card, plat, k, taps?, badge?, best?}]}
                       (best: of all time, on the other spans' rows)
     GET    /v1/me     -> {all:{rank,score}, day:{...}, week:{...}, season:{...},
                           s, badges:[{s, p, of, score}], badge}
     GET    /v1/cards  -> {rows:[{name, card, plat, k, taps?, badge?}]} the hundred newest cards
     POST   /v1/badge  {s, p} | {}   the season badge shown on the player's card, or none
   Seasons (1.3.20; the owner, 24 Dec 2026: "record per sezon, fiecare
   sezon va dura o luna", "luna calendaristica", "oricine a jucat"): a
   season is a calendar month, UTC; Season 1 is January 2027. Every
   Freeride run counts for the month's board as for the day's and the
   week's. Once a month is over its board is closed: every player on it
   gets their place (season_results), the first time anything is asked of
   the server in the new month (closeSeasons), before any score of the
   new month can move a row on. A place is a badge: the player picks the
   one their card shows (POST /v1/badge), the server checks it is theirs,
   and it goes out with their rows as "s:p:of" (season, place, players).
   The all-time board stays for the apps from before 1.3.20.
   taps (1.3.13, the owner, 12 Dec 2026): every tap of the player's in every
   mode, all their life (save.totTaps), shown on their card when another
   player opens it. Only ever grows here (a late send never lowers it).
   stats (1.3.14, the owner, 14 Dec 2026): how the player's economy stands,
   a few whole numbers sent with a score or a card (runs, fish and golden
   fish earned and in the purse, what they own, days since the first run,
   the app's version), so the owner can see how the economy goes for real
   players. Kept as the last sent, read only from the owner's machine
   (admin.mjs stats), never in any answer here.
     DELETE /v1/me     the player's row is removed
   The transfer code (1.3.15, TODO "Move progress between Android and
   iPhone"; the owner, 11 Nov and 14 Dec 2026): no account and no proof, the
   code is the key. The whole save goes up and a short code comes back; on
   the other phone the code fetches it, and once that phone has taken it in,
   the code is spent. A code lives 24 hours, is read at most TAKE_MAX times,
   and is made of 31 characters that cannot be mistaken for each other
   (no 0/O, 1/I/L), 7 of them: 27 billion codes against twelve guesses a
   minute from one address.
     POST /v1/transfer       {save}  -> {code: 'K7M-4QXP', until}
     POST /v1/transfer/take  {code}  -> {save, until}   (404: wrong, old or spent)
     POST /v1/transfer/done  {code}  -> {ok}            the code is spent
   A cheat is dealt with from the owner's own machine, never over the web:
   admin.mjs runs SQL on the database through wrangler (ban, unban, reset).
   A banned player is off every board and the cards, and a score of theirs
   is answered as if taken, so the app does not keep sending it.
   k is a short keyed hash of the player's id: the app finds its own row
   with it, and nobody learns the id.
   =========================================================== */

const TOP_N = 100;
const TOKEN_MS = 30 * 86400000;
const MIN_GAP_MS = 3000;            // a run takes longer than this
const MAX_SCORE = 5000000;          // nothing near it has been seen
const TOP_CACHE_S = 30;
const MAX_TAPS = 1000000000;        // a tap a second for thirty years is a billion
/* A run's score against its length, from the game's own numbers
   (js/game.js): the slide pays a quarter of the speed each frame, which
   is 2 points a metre, and a metre's pickups never come near 30 more;
   SPEED_MAX 6.4 units a frame, 8 units a metre, is 48 m/s at 60 frames. */
const SCORE_PER_M = 32, SCORE_FREE = 3000, MAX_MPS = 60;

/* the month a time is in, as a number (2027 * 12 + 0 for January 2027);
   Season 1 is January 2027, December 2026 is Season 0, before the first */
const SEASON_ONE = 2027 * 12;
export function monthOf(ms) { const d = new Date(ms); return d.getUTCFullYear() * 12 + d.getUTCMonth(); }
export function seasonNo(month) { return month - SEASON_ONE + 1; }

const XFER_ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const XFER_LEN = 7, XFER_MS = 24 * 3600000, XFER_MAX = 262144, TAKE_MAX = 10;

const ORIGINS =['https://localhost', 'capacitor://localhost', 'http://localhost', 'ionic://localhost'];

export default {
  async fetch(req, env, ctx) {
    const cors = corsFor(req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      const res = await route(req, env, ctx);
      for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
      return res;
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      if (status === 500) console.error(e && e.stack || e);
      return json({ error: e instanceof HttpError ? e.message : 'server error' }, status, cors);
    }
  }
};

async function route(req, env, ctx) {
  const url = new URL(req.url), p = url.pathname, m = req.method;
  if (p === '/v1/health') return json({ ok: true });
  if (p === '/v1/auth' && m === 'POST') return auth(req, env);
  if (p === '/v1/top' && m === 'GET') return top(req, env, ctx, url.searchParams.get('span') || 'all');
  if (p === '/v1/cards' && m === 'GET') return cards(req, env, ctx);
  if (p === '/v1/score' && m === 'POST') return score(req, env, await who(req, env));
  if (p === '/v1/card' && m === 'POST') return card(req, env, await who(req, env));
  if (p === '/v1/me' && m === 'GET') return mine(env, await who(req, env));
  if (p === '/v1/me' && m === 'DELETE') return forget(env, await who(req, env));
  if (p === '/v1/badge' && m === 'POST') return setBadge(req, env, await who(req, env));
  if (p === '/v1/transfer' && m === 'POST') return xferPut(req, env);
  if (p === '/v1/transfer/take' && m === 'POST') return xferTake(req, env);
  if (p === '/v1/transfer/done' && m === 'POST') return xferDone(req, env);
  throw new HttpError(404, 'no such route');
}

/* ---------------- auth ---------------- */

async function auth(req, env) {
  if (env.AUTH_RL) {
    const ip = req.headers.get('cf-connecting-ip') || 'x';
    const { success } = await env.AUTH_RL.limit({ key: ip });
    if (!success) throw new HttpError(429, 'too many');
  }
  const b = await body(req);
  let id, name, plat;
  if (b.plat === 'android') {
    const g = await googlePlayer(String(b.code || ''), env);
    id = 'a:' + g.playerId; name = g.displayName; plat = 'android';
  } else if (b.plat === 'ios') {
    await verifyGameCenter(b, env);
    id = 'i:' + b.id; name = b.name; plat = 'ios';
  } else throw new HttpError(400, 'plat');
  name = cleanName(name);
  const now = Date.now();
  await env.DB.prepare(
    'INSERT INTO players (id, plat, name, created) VALUES (?1, ?2, ?3, ?4) ' +
    'ON CONFLICT (id) DO UPDATE SET name = CASE WHEN ?3 <> \'\' THEN ?3 ELSE name END, plat = ?2'
  ).bind(id, plat, name, now).run();
  const token = await signToken({ p: id, e: now + TOKEN_MS }, env.TOKEN_KEY);
  return json({ token, k: await keyOf(id, env), name });
}

async function googlePlayer(code, env) {
  if (!code) throw new HttpError(400, 'code');
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) throw new HttpError(503, 'android not set up');
  const t = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
                                redirect_uri: '', grant_type: 'authorization_code' })
  });
  if (!t.ok) throw new HttpError(401, 'google refused the code');
  const tok = await t.json();
  const me = await fetch('https://games.googleapis.com/games/v1/players/me', {
    headers: { authorization: 'Bearer ' + tok.access_token }
  });
  if (!me.ok) throw new HttpError(401, 'google gave no player');
  const pl = await me.json();
  if (!pl.playerId) throw new HttpError(401, 'google gave no player');
  return { playerId: String(pl.playerId), displayName: pl.displayName || '' };
}

/* Game Center: the signature is over the team player id, the bundle id,
   the timestamp (8 bytes, big-endian) and the salt, made with the key in
   the certificate at publicKeyURL, which must be Apple's own. */
async function verifyGameCenter(b, env) {
  const id = String(b.id || ''), bundle = String(b.bundle || '');
  if (!id || id.length > 100) throw new HttpError(400, 'id');
  if (bundle !== (env.IOS_BUNDLE || 'com.veetalea.icedash')) throw new HttpError(401, 'bundle');
  let url;
  try { url = new URL(String(b.url || '')); } catch (e) { throw new HttpError(400, 'url'); }
  if (url.protocol !== 'https:' || !(url.hostname === 'apple.com' || url.hostname.endsWith('.apple.com')))
    throw new HttpError(401, 'not an apple key');
  const ts = Number(b.ts);
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > 6 * 3600000) throw new HttpError(401, 'stale');
  const der = await appleCert(url.href);
  const key = await crypto.subtle.importKey('spki', spkiOf(der), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ts8 = new Uint8Array(8);
  new DataView(ts8.buffer).setBigUint64(0, BigInt(Math.round(ts)));
  const data = concat([utf8(id), utf8(bundle), ts8, unb64(String(b.salt || ''))]);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, unb64(String(b.sig || '')), data);
  if (!ok) throw new HttpError(401, 'signature');
}

const certs = new Map();
async function appleCert(href) {
  if (certs.has(href)) return certs.get(href);
  const r = await fetch(href, { cf: { cacheTtl: 86400, cacheEverything: true } });
  if (!r.ok) throw new HttpError(502, 'apple key unreachable');
  const der = new Uint8Array(await r.arrayBuffer());
  certs.set(href, der);
  return der;
}

/* The SubjectPublicKeyInfo out of an X.509 certificate (DER): the seventh
   field of tbsCertificate once the optional [0] version is stepped over. */
function derAt(buf, off) {
  const tag = buf[off];
  let len = buf[off + 1], p = off + 2;
  if (len & 0x80) {
    const n = len & 0x7f; len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + buf[p++];
  }
  if (p + len > buf.length) throw new HttpError(502, 'bad certificate');
  return { tag, hdr: off, start: p, end: p + len };
}
export function spkiOf(buf) {
  const cert = derAt(buf, 0), tbs = derAt(buf, cert.start);
  let p = tbs.start, it = derAt(buf, p);
  if (it.tag === 0xa0) p = it.end;                       // [0] version
  for (let i = 0; i < 5; i++) p = derAt(buf, p).end;     // serial, algorithm, issuer, validity, subject
  it = derAt(buf, p);
  if (it.tag !== 0x30) throw new HttpError(502, 'bad certificate');
  return buf.slice(it.hdr, it.end);
}

/* ---------------- tokens ---------------- */

async function hmac(secret) {
  if (!secret) throw new HttpError(503, 'not set up');
  return crypto.subtle.importKey('raw', utf8(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function signToken(o, secret) {
  const p = b64u(utf8(JSON.stringify(o)));
  const s = await crypto.subtle.sign('HMAC', await hmac(secret), utf8(p));
  return p + '.' + b64u(new Uint8Array(s));
}
export async function readToken(t, secret) {
  const [p, s] = String(t || '').split('.');
  if (!p || !s) return null;
  let ok = false;
  try { ok = await crypto.subtle.verify('HMAC', await hmac(secret), unb64(s), utf8(p)); } catch (e) { return null; }
  if (!ok) return null;
  let o;
  try { o = JSON.parse(new TextDecoder().decode(unb64(p))); } catch (e) { return null; }
  return o && o.p && o.e > Date.now() ? o : null;
}
async function who(req, env) {
  const h = req.headers.get('authorization') || '';
  const o = await readToken(h.replace(/^Bearer\s+/i, ''), env.TOKEN_KEY);
  if (!o) throw new HttpError(401, 'token');
  return o.p;
}
async function keyOf(id, env) {
  const s = await crypto.subtle.sign('HMAC', await hmac(env.TOKEN_KEY), utf8('k:' + id));
  return b64u(new Uint8Array(s)).slice(0, 12);
}

/* ---------------- scores ---------------- */

export function dayOf(ms) { return new Date(ms).toISOString().slice(0, 10); }
export function weekOf(ms) {
  const d = new Date(ms), back = (d.getUTCDay() + 6) % 7;      // days since Monday
  return dayOf(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back));
}

async function score(req, env, id) {
  const b = await body(req);
  const n = Math.floor(Number(b.score));
  if (!Number.isFinite(n) || n <= 0 || n > MAX_SCORE) throw new HttpError(400, 'score');
  const row = await env.DB.prepare('SELECT * FROM players WHERE id = ?1').bind(id).first();
  if (!row) throw new HttpError(401, 'no player');
  const now = Date.now(), cd = cleanCard(b.card), tp = cleanTaps(b.taps), st = cleanStats(b.stats);
  if (row.banned) return json({ ok: true, taken: false, best: row.best });
  if (b.kind !== 'best') await closeSeasons(env, now);
  if (b.kind === 'best') {
    /* the best kept in the save from before this board, once a player */
    if (row.imported) return json({ ok: true, taken: false, best: row.best });
    await env.DB.prepare(
      'UPDATE players SET best = MAX(best, ?2), best_t = CASE WHEN ?2 > best THEN ?3 ELSE best_t END, imported = 1, ' +
      'card = CASE WHEN ?4 <> \'\' THEN ?4 ELSE card END, card_t = CASE WHEN ?4 <> \'\' AND ?4 <> card THEN ?3 ELSE card_t END, ' +
      'taps = MAX(taps, ?5), stats = CASE WHEN ?6 <> \'\' THEN ?6 ELSE stats END, stats_t = CASE WHEN ?6 <> \'\' THEN ?3 ELSE stats_t END WHERE id = ?1'
    ).bind(id, n, now, cd, tp, st).run();
    return json({ ok: true, taken: true, best: Math.max(row.best, n) });
  }
  const dist = Math.floor(Number(b.dist)), secs = Number(b.secs);
  if (!Number.isFinite(dist) || dist < 0 || !Number.isFinite(secs) || secs <= 0) throw new HttpError(400, 'run');
  if (n > SCORE_PER_M * dist + SCORE_FREE || dist > MAX_MPS * secs + 50) throw new HttpError(422, 'not a run');
  if (now - row.last_t < MIN_GAP_MS) throw new HttpError(429, 'too soon');
  const day = dayOf(now), week = weekOf(now), month = monthOf(now);
  /* the month's best and when it was made: of two equal, the earlier
     is ahead (SQLite reads every column as it was before the update) */
  await env.DB.prepare(
    'UPDATE players SET ' +
    'best = MAX(best, ?2), best_t = CASE WHEN ?2 > best THEN ?3 ELSE best_t END, ' +
    'day_best = CASE WHEN day = ?4 THEN MAX(day_best, ?2) ELSE ?2 END, day = ?4, ' +
    'week_best = CASE WHEN week = ?5 THEN MAX(week_best, ?2) ELSE ?2 END, week = ?5, last_t = ?3, ' +
    'season_t = CASE WHEN season <> ?9 OR ?2 > season_best THEN ?3 ELSE season_t END, ' +
    'season_best = CASE WHEN season = ?9 THEN MAX(season_best, ?2) ELSE ?2 END, season = ?9, ' +
    'card = CASE WHEN ?6 <> \'\' THEN ?6 ELSE card END, card_t = CASE WHEN ?6 <> \'\' AND ?6 <> card THEN ?3 ELSE card_t END, ' +
    'taps = MAX(taps, ?7), stats = CASE WHEN ?8 <> \'\' THEN ?8 ELSE stats END, stats_t = CASE WHEN ?8 <> \'\' THEN ?3 ELSE stats_t END WHERE id = ?1'
  ).bind(id, n, now, day, week, cd, tp, st, month).run();
  return json({ ok: true, taken: true, best: Math.max(row.best, n) });
}

async function card(req, env, id) {
  const b = await body(req), cd = cleanCard(b.card), tp = cleanTaps(b.taps), st = cleanStats(b.stats);
  if (!cd && !tp && !st) throw new HttpError(400, 'card');
  /* the taps alone (they grew in a run that sent no score) leave the card
     and its time as they are: the cards board is the newest cards */
  const r = await env.DB.prepare(
    'UPDATE players SET card = CASE WHEN ?2 <> \'\' THEN ?2 ELSE card END, card_t = CASE WHEN ?2 <> \'\' THEN ?3 ELSE card_t END, ' +
    'taps = MAX(taps, ?4), stats = CASE WHEN ?5 <> \'\' THEN ?5 ELSE stats END, stats_t = CASE WHEN ?5 <> \'\' THEN ?3 ELSE stats_t END WHERE id = ?1'
  ).bind(id, cd, Date.now(), tp, st).run();
  if (!r.meta || !r.meta.changes) throw new HttpError(401, 'no player');
  return json({ ok: true });
}

function spanSql(span, now) {
  if (span === 'day') return { col: 'day_best', key: 'day', tie: 'best_t', where: 'day = ?1 AND day_best > 0 AND banned = 0', arg: dayOf(now) };
  if (span === 'week') return { col: 'week_best', key: 'week', tie: 'best_t', where: 'week = ?1 AND week_best > 0 AND banned = 0', arg: weekOf(now) };
  if (span === 'season') return { col: 'season_best', key: 'season', tie: 'season_t', where: 'season = ?1 AND season_best > 0 AND banned = 0', arg: monthOf(now) };
  if (span === 'all') return { col: 'best', key: '', tie: 'best_t', where: 'best > 0 AND banned = 0 AND ?1 = ?1', arg: '' };
  throw new HttpError(400, 'span');
}

/* ---------------- seasons ---------------- */

/* Every month before this one closed: once a month on each of the
   server's copies, the months whose board is not closed yet are looked
   for, and each gets its places. Two copies closing a month at once agree
   (the same rows, the same order) and the first one's places stand. */
let closedBelow = 0;
async function closeSeasons(env, now) {
  const cur = monthOf(now);
  if (closedBelow >= cur) return;
  const open = await env.DB.prepare(
    'SELECT DISTINCT season FROM players WHERE season >= ?1 AND season < ?2 AND season NOT IN (SELECT season FROM seasons)'
  ).bind(SEASON_ONE, cur).all();
  for (const r of open.results || []) {
    await env.DB.prepare(
      'INSERT OR IGNORE INTO season_results (season, id, place, score) ' +
      'SELECT season, id, ROW_NUMBER() OVER (ORDER BY season_best DESC, season_t ASC), season_best ' +
      'FROM players WHERE season = ?1 AND season_best > 0 AND banned = 0'
    ).bind(r.season).run();
    const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM season_results WHERE season = ?1').bind(r.season).first();
    await env.DB.prepare('INSERT OR IGNORE INTO seasons (season, players, closed) VALUES (?1, ?2, ?3)')
      .bind(r.season, c ? c.n : 0, now).run();
  }
  closedBelow = cur;
}
/* only for the test: a fresh database, a fresh server */
export function _forgetClosed() { closedBelow = 0; }

/* a badge as it is kept and sent: season, place, players ("3:37:1240") */
function badgeOf(s, p, of) { return s + ':' + p + ':' + of; }

async function setBadge(req, env, id) {
  const b = await body(req);
  const row = await env.DB.prepare('SELECT id FROM players WHERE id = ?1').bind(id).first();
  if (!row) throw new HttpError(401, 'no player');
  if (b.s == null) {                                  // none shown
    await env.DB.prepare('UPDATE players SET badge = \'\' WHERE id = ?1').bind(id).run();
    return json({ ok: true, badge: '' });
  }
  const s = Math.floor(Number(b.s)), p = Math.floor(Number(b.p));
  if (!Number.isFinite(s) || !Number.isFinite(p) || s < 1 || p < 1) throw new HttpError(400, 'badge');
  const r = await env.DB.prepare(
    'SELECT r.place, x.players FROM season_results r JOIN seasons x ON x.season = r.season WHERE r.season = ?1 AND r.id = ?2'
  ).bind(s - 1 + SEASON_ONE, id).first();
  if (!r || r.place !== p) throw new HttpError(403, 'not yours');
  const badge = badgeOf(s, p, r.players);
  await env.DB.prepare('UPDATE players SET badge = ?2 WHERE id = ?1').bind(id, badge).run();
  return json({ ok: true, badge });
}

async function cached(req, ctx, make) {
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const key = new Request(new URL(req.url).toString(), { method: 'GET' });
  if (cache) { const hit = await cache.match(key); if (hit) return new Response(hit.body, hit); }
  const res = await make();
  res.headers.set('cache-control', 'public, max-age=' + TOP_CACHE_S);
  if (cache && ctx && ctx.waitUntil) ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

async function top(req, env, ctx, span) {
  const now = Date.now(), s = spanSql(span, now);
  return cached(req, ctx, async () => {
    const r = await env.DB.prepare(
      'SELECT id, plat, name, card, taps, badge, best AS allbest, ' + s.col + ' AS score FROM players WHERE ' + s.where +
      ' ORDER BY ' + s.col + ' DESC, ' + s.tie + ' ASC LIMIT ' + TOP_N
    ).bind(s.arg).all();
    const rows = [];
    for (const [i, x] of (r.results || []).entries()) {
      const o = withTaps({ rank: i + 1, name: x.name, score: x.score, card: x.card, plat: x.plat, k: await keyOf(x.id, env) }, x);
      /* the player's best of all time, on the day's, week's and season's
         rows too: a tap on a row shows it on their card as their record
         (the owner, 24 Dec 2026: "as vrea sa-l arate pe scorul lui maxim
         general din timpul jocului") */
      if (span !== 'all' && x.allbest > 0) o.best = x.allbest;
      rows.push(o);
    }
    const out = { span, rows };
    if (span === 'season') { out.s = seasonNo(s.arg); out.ends = Date.UTC(Math.floor((s.arg + 1) / 12), (s.arg + 1) % 12, 1); }
    return json(out);
  });
}

async function cards(req, env, ctx) {
  return cached(req, ctx, async () => {
    const r = await env.DB.prepare(
      'SELECT id, plat, name, card, taps, badge FROM players WHERE card <> \'\' AND banned = 0 ORDER BY card_t DESC LIMIT ' + TOP_N
    ).all();
    const rows = [];
    for (const x of r.results || []) rows.push(withTaps({ name: x.name, card: x.card, plat: x.plat, k: await keyOf(x.id, env) }, x));
    return json({ rows });
  });
}

async function mine(env, id) {
  const now = Date.now();
  await closeSeasons(env, now);
  const row = await env.DB.prepare('SELECT * FROM players WHERE id = ?1').bind(id).first();
  if (!row) throw new HttpError(401, 'no player');
  const out = {};
  for (const span of ['all', 'day', 'week', 'season']) {
    const s = spanSql(span, now);
    if (row.banned) { out[span] = null; continue; }
    const mineScore = span === 'all' ? row.best : (row[s.key] === s.arg ? row[s.col] : 0);
    if (!mineScore) { out[span] = null; continue; }
    const c = await env.DB.prepare(
      'SELECT COUNT(*) AS n FROM players WHERE ' + s.where + ' AND (' + s.col + ' > ?2 OR (' + s.col + ' = ?2 AND ' + s.tie + ' < ?3))'
    ).bind(s.arg, mineScore, row[s.tie]).first();
    out[span] = { rank: (c ? c.n : 0) + 1, score: mineScore };
  }
  /* the season now, and every place the player has had: their badges,
     the newest first */
  out.s = seasonNo(monthOf(now));
  const b = await env.DB.prepare(
    'SELECT r.season, r.place, r.score, x.players FROM season_results r JOIN seasons x ON x.season = r.season ' +
    'WHERE r.id = ?1 ORDER BY r.season DESC LIMIT 120'
  ).bind(id).all();
  out.badges = (b.results || []).map((x) => ({ s: seasonNo(x.season), p: x.place, of: x.players, score: x.score }));
  out.badge = row.badge || '';
  out.k = await keyOf(id, env);
  return json(out);
}

async function forget(env, id) {
  await env.DB.prepare('DELETE FROM players WHERE id = ?1').bind(id).run();
  await env.DB.prepare('DELETE FROM season_results WHERE id = ?1').bind(id).run();
  return json({ ok: true });
}

/* ---------------- the transfer code ---------------- */

async function xferLimited(req, env) {
  if (env.XFER_RL) {
    const { success } = await env.XFER_RL.limit({ key: req.headers.get('cf-connecting-ip') || 'x' });
    if (!success) throw new HttpError(429, 'too many');
  }
}
/* what the player typed, as the code is kept: capitals, no dash or space */
export function xferCode(v) {
  const s = String(v == null ? '' : v).toUpperCase().replace(/[\s-]/g, '');
  if (s.length !== XFER_LEN) return '';
  for (const ch of s) if (XFER_ABC.indexOf(ch) < 0) return '';
  return s;
}
function newCode() {
  const b = crypto.getRandomValues(new Uint8Array(XFER_LEN * 2));
  let s = '';
  for (let i = 0; s.length < XFER_LEN && i < b.length; i++)
    if (b[i] < 248) s += XFER_ABC[b[i] % 31];        // 248 = 8 * 31: every character as likely
  return s.length === XFER_LEN ? s : newCode();
}
const shown = (c) => c.slice(0, 3) + '-' + c.slice(3);

async function xferPut(req, env) {
  await xferLimited(req, env);
  const b = await body(req, XFER_MAX + 1024);
  const data = typeof b.save === 'string' ? b.save : '';
  if (!data || data.length > XFER_MAX) throw new HttpError(400, 'save');
  let o = null;
  try { o = JSON.parse(data); } catch (e) {}
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new HttpError(400, 'save');
  const now = Date.now(), until = now + XFER_MS;
  await env.DB.prepare('DELETE FROM transfers WHERE until < ?1').bind(now).run();
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    const r = await env.DB.prepare(
      'INSERT INTO transfers (code, data, created, until, takes) VALUES (?1, ?2, ?3, ?4, 0) ON CONFLICT (code) DO NOTHING'
    ).bind(code, data, now, until).run();
    if (r.meta && r.meta.changes) return json({ code: shown(code), until });
  }
  throw new HttpError(503, 'no code');
}

async function xferTake(req, env) {
  await xferLimited(req, env);
  const code = xferCode((await body(req)).code);
  if (!code) throw new HttpError(404, 'no such code');
  const now = Date.now();
  const row = await env.DB.prepare('SELECT * FROM transfers WHERE code = ?1').bind(code).first();
  if (!row || row.until < now || row.takes >= TAKE_MAX) {
    if (row) await env.DB.prepare('DELETE FROM transfers WHERE code = ?1').bind(code).run();
    throw new HttpError(404, 'no such code');
  }
  await env.DB.prepare('UPDATE transfers SET takes = takes + 1 WHERE code = ?1').bind(code).run();
  return json({ save: row.data, until: row.until });
}

async function xferDone(req, env) {
  await xferLimited(req, env);
  const code = xferCode((await body(req)).code);
  if (code) await env.DB.prepare('DELETE FROM transfers WHERE code = ?1').bind(code).run();
  return json({ ok: true });
}

/* ---------------- small things ---------------- */

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

function corsFor(req) {
  const o = req.headers.get('origin') || '';
  if (ORIGINS.indexOf(o) < 0) return {};
  return { 'access-control-allow-origin': o, 'access-control-allow-methods': 'GET, POST, DELETE',
           'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '86400', vary: 'origin' };
}
function json(o, status, extra) {
  return new Response(JSON.stringify(o), { status: status || 200, headers: Object.assign({ 'content-type': 'application/json' }, extra || {}) });
}
async function body(req, max) {
  const t = await req.text();
  if (t.length > (max || 4096)) throw new HttpError(413, 'too big');
  try { const o = JSON.parse(t || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { throw new HttpError(400, 'json'); }
}
export function cleanName(s) {
  return String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim().slice(0, 24).trim();
}
/* taps sent: a whole number from 1 to MAX_TAPS; anything else is none (0) */
function cleanTaps(v) {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 && n <= MAX_TAPS ? n : 0;
}
/* the stats sent: only the names known here, each a whole number in its
   range, and the version as x.y.z; anything else is dropped. Kept as JSON,
   '' when nothing is left (an older app sends none). */
const STATS = { runs: 1e7, tfish: 1e10, tgold: 1e8, fish: 1e10, gold: 1e8, owned: 200, alts: 200,
                frames: 200, ribs: 200, ups: 10000, ach: 1000, days: 20000 };
export function cleanStats(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return '';
  const out = {};
  for (const k of Object.keys(STATS)) {
    const n = Math.floor(Number(o[k]));
    if (Number.isFinite(n) && n >= 0 && n <= STATS[k]) out[k] = n;
  }
  if (typeof o.v === 'string' && /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(o.v)) out.v = o.v;
  return Object.keys(out).length ? JSON.stringify(out) : '';
}
/* a row's taps only when there are some: a player on an older app has
   none; and the season badge they show, when they show one */
function withTaps(o, x) { if (x.taps > 0) o.taps = x.taps; if (x.badge) o.badge = x.badge; return o; }
function cleanCard(c) {
  const s = String(c == null ? '' : c).toLowerCase();
  return /^[0-9a-z]{1,16}$/.test(s) ? s : '';
}
const utf8 = (s) => new TextEncoder().encode(s);
function concat(parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
function b64u(bytes) {
  let s = '';
  for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64(s) {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
