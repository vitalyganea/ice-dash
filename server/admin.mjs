#!/usr/bin/env node
/* Ice Dasher's board: dealing with a cheat, from the owner's machine.
   It runs SQL on the live database through wrangler, so it works only where
   `npx wrangler login` has been done; there is no admin route on the web.

     node admin.mjs top [n]          the board as it stands, with each player's id
     node admin.mjs find <name>      players whose name has this in it
     node admin.mjs reset <id>       scores to nothing (best, day, week, season); the
                                     save's old best is not taken again; a season
                                     already closed keeps its places
     node admin.mjs ban <id>         off every board and the cards; their
                                     scores are taken without a word and kept out
     node admin.mjs unban <id>       back on, with whatever best they had
     node admin.mjs banned           who is banned
     node admin.mjs bench [n]        the newest performance tests (test.html; their own
                                     database, icedasher-bench, not the board's)
     node admin.mjs bench-show <no>  one of them in full (JSON)
     node admin.mjs stats [days]     how the economy stands for real players (1.3.14),
                                     sent in the last [days] (all if none): spread
                                     of each number, never a name
     node admin.mjs seasons          the seasons closed (1.3.20): how many players each
     node admin.mjs season <no> [n]  a closed season's places, with each player's id

   <id> as `top` and `find` show it: a:<Play Games id> or i:<Game Center id>.
   Add --local to work on the wrangler dev database instead. */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2).filter((a) => a !== '--local');
const where = process.argv.includes('--local') ? '--local' : '--remote';
const [cmd, arg] = args;

/* the board's database, or with bench the performance tests' own (bench.toml) */
function sql(q, bench) {
  const a = ['wrangler', 'd1', 'execute', bench ? 'icedasher-bench' : 'icedasher-board', where, '--json', '--command', q];
  if (bench) a.push('-c', 'bench.toml');
  /* the local wrangler run by node itself: on Windows 'npx' is npx.cmd, which
     execFileSync cannot start without a shell (and a shell would mangle the SQL's quotes) */
  const local = path.join(here, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  const [exe, argv] = existsSync(local) ? [process.execPath, [local, ...a.slice(1)]] : ['npx', a];
  const out = execFileSync(exe, argv,
                           { cwd: here, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  const j = JSON.parse(out);
  return (j[0] && j[0].results) || [];
}
const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
function idArg() {
  if (!arg || !/^[ai]:[\w.:-]{1,100}$/.test(arg)) { console.error('give the player id, as top or find shows it (a:... or i:...)'); process.exit(2); }
  const r = sql('SELECT id, name, plat, best, banned FROM players WHERE id = ' + q(arg));
  if (!r.length) { console.error('no such player: ' + arg); process.exit(1); }
  return r[0];
}
function show(rows) {
  if (!rows.length) { console.log('(none)'); return; }
  for (const x of rows)
    console.log(String(x.best).padStart(9) + '  ' + (x.plat || '').padEnd(8) + (x.banned ? 'BANNED  ' : '        ') +
                String(x.name || '').padEnd(26) + x.id);
}

switch (cmd) {
  case 'top':
    show(sql('SELECT id, name, plat, best, banned FROM players WHERE best > 0 ORDER BY best DESC LIMIT ' +
             Math.max(1, Math.min(500, parseInt(arg, 10) || 30))));
    break;
  case 'find':
    if (!arg) { console.error('give part of a name'); process.exit(2); }
    show(sql("SELECT id, name, plat, best, banned FROM players WHERE name LIKE " + q('%' + arg + '%') + " ORDER BY best DESC LIMIT 50"));
    break;
  /* the seasons (1.3.20): month 2027 * 12 + 0 is Season 1 */
  case 'seasons':
    for (const x of sql('SELECT season, players, closed FROM seasons ORDER BY season'))
      console.log('Season ' + String(x.season - 2027 * 12 + 1).padStart(3) + '  ' + String(x.players).padStart(7) + ' players  closed ' +
                  new Date(x.closed).toISOString().slice(0, 16));
    break;
  case 'season': {
    const no = parseInt(arg, 10);
    if (!(no >= 1)) { console.error('give a season number, 1 or more'); process.exit(2); }
    const n = Math.max(1, Math.min(500, parseInt(args[2], 10) || 30));
    for (const x of sql('SELECT r.place, r.score, r.id, p.name FROM season_results r LEFT JOIN players p ON p.id = r.id WHERE r.season = ' +
                        (no - 1 + 2027 * 12) + ' ORDER BY r.place LIMIT ' + n))
      console.log(String(x.place).padStart(6) + '  ' + String(x.score).padStart(9) + '  ' + String(x.name || '').padEnd(26) + x.id);
    break;
  }
  case 'banned':
    show(sql('SELECT id, name, plat, best, banned FROM players WHERE banned = 1 ORDER BY best DESC'));
    break;
  case 'reset': {
    const p = idArg();
    sql('UPDATE players SET best = 0, best_t = 0, day_best = 0, week_best = 0, season_best = 0, imported = 1 WHERE id = ' + q(p.id));
    console.log('reset: ' + p.name + ' (' + p.id + '), was ' + p.best);
    break;
  }
  case 'ban': {
    const p = idArg();
    sql('UPDATE players SET banned = 1 WHERE id = ' + q(p.id));
    console.log('banned: ' + p.name + ' (' + p.id + '), best ' + p.best + ' (kept, hidden; reset it too if it should go)');
    break;
  }
  case 'unban': {
    const p = idArg();
    sql('UPDATE players SET banned = 0 WHERE id = ' + q(p.id));
    console.log('unbanned: ' + p.name + ' (' + p.id + ')');
    break;
  }
  case 'bench': {
    const rows = sql('SELECT id, t, hz, fps, p95, late, m, secs, dev, state FROM bench ORDER BY id DESC LIMIT ' +
                     Math.max(1, Math.min(500, parseInt(arg, 10) || 30)), true);
    if (!rows.length) { console.log('(none)'); break; }
    console.log('   no  when              Hz    fps  p95ms  late%       m   min  state         device');
    for (const r of rows)
      console.log(String(r.id).padStart(5) + '  ' + new Date(r.t).toISOString().slice(0, 16).replace('T', ' ') + '  ' +
                  String(r.hz).padStart(3) + '  ' + String(r.fps).padStart(5) + '  ' + String(r.p95).padStart(5) + '  ' +
                  String(r.late).padStart(5) + '  ' + String(r.m).padStart(7) + '  ' + String(Math.round(r.secs / 60)).padStart(4) + '  ' + String(r.state || '').padEnd(12) + '  ' + String(r.dev).slice(0, 60));
    break;
  }
  case 'bench-show': {
    const r = sql('SELECT data FROM bench WHERE id = ' + (parseInt(arg, 10) || 0), true);
    console.log(r.length ? JSON.stringify(JSON.parse(r[0].data), null, 1) : '(no such test)');
    break;
  }
  case 'stats': {
    /* the economy as real players have it (the owner, 14 Dec 2026): each
       number's spread across them, no names and no ids */
    const days = parseInt(arg, 10) || 0;
    const rows = sql("SELECT plat, stats FROM players WHERE stats <> '' AND banned = 0" +
                     (days > 0 ? ' AND stats_t > ' + (Date.now() - days * 86400000) : ''));
    if (!rows.length) { console.log('(none yet: the stats come with 1.3.14)'); break; }
    const all = rows.map((r) => JSON.parse(r.stats));
    const pick = (k) => all.map((o) => o[k]).filter((n) => typeof n === 'number').sort((a, b) => a - b);
    const at = (v, f) => v[Math.min(v.length - 1, Math.floor(f * v.length))];
    console.log(rows.length + ' players (' + rows.filter((r) => r.plat === 'ios').length + ' iPhone, ' +
                rows.filter((r) => r.plat === 'android').length + ' Android)' + (days ? ', sent in the last ' + days + ' days' : ''));
    console.log('              n     min     25%  median     75%     90%     max');
    for (const k of ['runs', 'days', 'tfish', 'tgold', 'fish', 'gold', 'owned', 'alts', 'frames', 'ups', 'ach']) {
      const v = pick(k);
      if (!v.length) continue;
      console.log(k.padEnd(9) + String(v.length).padStart(6) + [v[0], at(v, .25), at(v, .5), at(v, .75), at(v, .9), v[v.length - 1]]
        .map((n) => String(n).padStart(8)).join(''));
    }
    const vs = {};
    for (const o of all) if (o.v) vs[o.v] = (vs[o.v] || 0) + 1;
    console.log('versions: ' + Object.entries(vs).sort().map(([v, n]) => v + ' x' + n).join(', '));
    break;
  }
  default:
    console.log('node admin.mjs top [n] | find <name> | reset <id> | ban <id> | unban <id> | banned | bench [n] | bench-show <no> | stats [days] | seasons | season <no> [n]   [--local]');
}
