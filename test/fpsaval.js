/* ===========================================================
   fpsaval.js — the avalanche's frame rate, against the one it replaced
   -----------------------------------------------------------
   Asked for by the owner (15 Dec 2026, after the avalanche was redrawn as
   one cartoon mass, SYSTEMS row 247): "ruleaza teste pentru fps sa vedem
   cum merge avalansa". fpsall.js's way: real Chrome, the CPU slowed down
   (4x by default, about a budget Android phone), a phone's screen, a page
   with the game alone, the graphics held where they are put (no stepping
   down), the same hill every ride (Math.random seeded the same) and the
   same autopilot.

   Rides, each SECS seconds after a settle, taken in turns so the machine's
   drift falls on both alike, ROUNDS times (3), the best of each counting:
   - Freeride, no avalanche (the floor everything is measured against);
   - Avalanche mode with the snow held close (its edge 70 below him, so
     most of what it draws is on the screen), the avalanche as it is now
     and as it was at the last commit (git HEAD's js/game.js, its circles);
   - the same two at low effects (SPARE: no curls, clods or puffs).
   It fails if the avalanche as it is now runs more than 10% slower than
   the one it replaced, at either setting.

     node test/fpsaval.js
     CPU=6 SECS=8 ROUNDS=4 node test/fpsaval.js
   Run it with the machine otherwise quiet: beside the fast suites the
   same unchanged ride came out 104% and 91% (15 Dec 2026).
     OLD=<git ref> node test/fpsaval.js     against another version
   =========================================================== */
var http = require('http'), fs = require('fs'), path = require('path');
var cp = require('child_process'), os = require('os');
var ROOT = path.join(__dirname, '..'), PORT = 8831, DPORT = 9341;
var CPU = +process.env.CPU || 4, SECS = +process.env.SECS || 6, OLD = process.env.OLD || 'HEAD', ROUNDS = +process.env.ROUNDS || 3;
var fail = 0;
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

/* the old engine, as git has it */
var OLD_GAME = cp.execFileSync('git', ['show', OLD + ':js/game.js'], { cwd: ROOT, maxBuffer: 64 << 20 }).toString();
/* the creatures' painters, in their own file since 17 Dec 2026 (SYSTEMS 263): the old one's if it had it */
function oldFile(f) { try { return cp.execFileSync('git', ['show', OLD + ':js/' + f], { cwd: ROOT, maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch (e) { return null; } }
var OLD_CRE = oldFile('creatures.js'), OLD_PRP = oldFile('props.js'), OLD_EFX = oldFile('effects.js'), OLD_HUD = oldFile('hud.js');

function page(game, cre, prp, efx, hud) {
  return '<!DOCTYPE html><html><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
    '<link rel="stylesheet" href="/css/font.css"><link rel="stylesheet" href="/css/style.css"></head><body>' +
    '<div id="stage"><canvas id="game"></canvas><div id="light" class="light" aria-hidden="true"></div></div>' +
    '<script src="/js/i18n.js"></script><script src="/js/i18n-ro.js"></script><script src="/js/i18n-es.js"></script><script src="/js/i18n-pt.js"></script><script src="/js/i18n-de.js"></script><script src="/js/audio.js"></script><script src="/js/biomes.js"></script>' +
    '<script src="/js/skins.js"></script>' + (prp ? '<script src="' + prp + '"></script>' : '') + (cre ? '<script src="' + cre + '"></script>' : '') + (efx ? '<script src="' + efx + '"></script>' : '') + (hud ? '<script src="' + hud + '"></script>' : '') + '<script src="' + game + '"></script></body></html>';
}
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
function serve() {
  return new Promise(function (res) {
    var s = http.createServer(function (q, r) {
      var p = decodeURIComponent(q.url.split('?')[0]);
      if (p === '/new.html') { r.writeHead(200, { 'content-type': 'text/html' }); r.end(page('/js/game.js', '/js/creatures.js', '/js/props.js', '/js/effects.js', '/js/hud.js')); return; }
      if (p === '/old.html') { r.writeHead(200, { 'content-type': 'text/html' }); r.end(page('/old-game.js', OLD_CRE ? '/old-creatures.js' : '', OLD_PRP ? '/old-props.js' : '', OLD_EFX ? '/old-effects.js' : '', OLD_HUD ? '/old-hud.js' : '')); return; }
      if (p === '/old-game.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(OLD_GAME); return; }
      if (p === '/old-creatures.js' && OLD_CRE) { r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(OLD_CRE); return; }
      if (p === '/old-props.js' && OLD_PRP) { r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(OLD_PRP); return; }
      if (p === '/old-effects.js' && OLD_EFX) { r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(OLD_EFX); return; }
      if (p === '/old-hud.js' && OLD_HUD) { r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(OLD_HUD); return; }
      var f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(PORT, function () { res(s); });
  });
}
function getJSON(u) { return new Promise(function (res, rej) { http.get(u, function (r) { var b = ''; r.on('data', function (c) { b += c; }); r.on('end', function () { try { res(JSON.parse(b)); } catch (e) { rej(e); } }); }).on('error', rej); }); }

/* in the page: fpsall.js's seeded generator and autopilot, and the snow
   held where it is put (__hold), its drawn place too */
var TOOLS = "(function(){if(window.__fps)return;window.__fps=1;window.__hold=null;" +
  "window.__seed=function(s){Math.random=function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};" +
  "function step(){var W=Game.debug();if(W&&!W.demo){W.invuln=99999;if(W.state!=='run'){W.lives=9;Game.revive();}" +
  "if(window.__hold!=null&&W.mode==='avalanche'){W.avGap=window.__hold;W.avSeen=window.__hold;}" +
  "var r=null;for(var i=0;i<W.rows.length;i++)if(W.rows[i].d>W.dist+30){r=W.rows[i];break;}" +
  "if(r&&W.state==='run'){var t=Game._chuteAt(r.d)+r.gap,fr=Math.max(1,Math.round((r.d-W.dist)/W.speed));" +
  "function m(d){var x=W.px,v=W.vx,tr=Game._turnRate();for(var k=0;k<fr;k++){v+=(d*0.82*W.speed-v)*tr;x+=v;}return Math.abs(x-t);}" +
  "if(m(-W.dir)<m(W.dir)-6)Game.tap();}}requestAnimationFrame(step);}requestAnimationFrame(step);" +
  "window.__ride=function(mode,fx){Game.stop();window.__seed(20261215);Game.quality({res:0,fx:fx});" +
  "window.__hold=mode==='avalanche'?70:null;" +
  "Game.start(0,{hud:function(){},over:function(){},lesson:function(){}},'snowcap',null,9,mode==='avalanche'?{mode:'avalanche'}:{});return 1;};" +
  "window.__frames=function(ms){return new Promise(function(res){var t=[],last=0,end=performance.now()+ms;" +
  "function f(now){if(last)t.push(now-last);last=now;if(now<end)requestAnimationFrame(f);else res(t);}requestAnimationFrame(f);});};})();1";

async function main() {
  var server = await serve();
  var prof = fs.mkdtempSync(path.join(os.tmpdir(), 'icedash-fpsav-'));
  var proc = cp.spawn(process.env.CHROME || 'google-chrome', ['--headless=new', '--mute-audio', '--no-first-run',
    '--disable-frame-rate-limit', '--disable-gpu-vsync',
    '--remote-debugging-port=' + DPORT, '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore' });
  try {
    var url; for (var i = 0; i < 80 && !url; i++) { try { url = (await getJSON('http://127.0.0.1:' + DPORT + '/json/version')).webSocketDebuggerUrl; } catch (e) { await sleep(250); } }
    var ws = new WebSocket(url), id = 0, waits = {}, errs = [];
    await new Promise(function (r) { ws.onopen = r; });
    ws.onmessage = function (e) {
      var m = JSON.parse(e.data);
      if (m.id && waits[m.id]) { waits[m.id](m); delete waits[m.id]; return; }
      if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text);
    };
    function send(method, params, sid) { var n = ++id; return new Promise(function (res) { waits[n] = function (m) { res(m.result || {}); }; ws.send(JSON.stringify({ id: n, method: method, params: params || {}, sessionId: sid })); }); }
    var tid = (await send('Target.createTarget', { url: 'about:blank' })).targetId;
    var sid = (await send('Target.attachToTarget', { targetId: tid, flatten: true })).sessionId;
    await send('Runtime.enable', {}, sid);
    await send('Performance.enable', { timeDomain: 'timeTicks' }, sid);
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2.6, mobile: true }, sid);
    await send('Page.enable', {}, sid);
    async function ev(x) { var r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }, sid); return r.result && r.result.value; }
    var at = '';
    async function open(which) {
      if (at === which) return;
      await send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/' + which + '.html' }, sid);
      await sleep(2500);
      await ev(TOOLS);
      at = which;
    }
    console.log('CPU ' + CPU + 'x slower, a phone\'s screen (390x844 at 2.6), ' + SECS + ' s a ride, the snow held 70 below him; old = ' + OLD + '\n');

    async function ride(which, mode, fx, label) {
      await open(which);
      await send('Emulation.setCPUThrottlingRate', { rate: CPU }, sid);
      await ev("__ride(" + JSON.stringify(mode) + "," + fx + ")");
      await sleep(1500);
      var m0 = await send('Performance.getMetrics', {}, sid);
      var t = await ev("__frames(" + SECS * 1000 + ")");
      var m1 = await send('Performance.getMetrics', {}, sid);
      await send('Emulation.setCPUThrottlingRate', { rate: 1 }, sid);
      function met(m, k) { var x = (m.metrics || []).filter(function (e) { return e.name === k; })[0]; return x ? x.value : 0; }
      var busy = (met(m1, 'TaskDuration') - met(m0, 'TaskDuration')) * 1000 / t.length;
      var shown = await ev("(function(){var W=Game.debug();return W.mode+' gap '+Math.round(W.avGap)+' '+W.state;})()");
      t.sort(function (a, b) { return a - b; });
      var avg = t.reduce(function (a, b) { return a + b; }, 0) / t.length;
      var o = { label: label, fps: 1000 / avg, p95: t[Math.floor(t.length * 0.95)], worst: t[t.length - 1], miss: t.filter(function (x) { return x > 25; }).length, n: t.length, busy: busy };
      console.log('  ' + label.padEnd(34) + o.fps.toFixed(1).padStart(5) + ' fps   p95 ' + o.p95.toFixed(1).padStart(5) + ' ms   worst ' + o.worst.toFixed(0).padStart(4) +
                  ' ms   missed ' + String(o.miss).padStart(3) + '/' + o.n + '   work ' + o.busy.toFixed(1) + ' ms a frame   (' + shown + ')');
      return o;
    }
    var R = { free: [], nw: [], old: [], nwLow: [], oldLow: [] };
    for (var round = 0; round < ROUNDS; round++) {
      R.free.push(await ride('new', 'free', 0, 'Freeride, no avalanche'));
      R.nw.push(await ride('new', 'avalanche', 0, 'Avalanche now'));
      R.old.push(await ride('old', 'avalanche', 0, 'Avalanche before (circles)'));
      R.oldLow.push(await ride('old', 'avalanche', 2, 'Avalanche before, low effects'));
      R.nwLow.push(await ride('new', 'avalanche', 2, 'Avalanche now, low effects'));
    }
    function best(a) { return Math.max.apply(null, a.map(function (o) { return o.fps; })); }
    var f = best(R.free), n = best(R.nw), o = best(R.old), nl = best(R.nwLow), ol = best(R.oldLow);
    console.log('\nbest of ' + ROUNDS + ':  Freeride ' + f.toFixed(1) + ' fps   avalanche now ' + n.toFixed(1) + ' (before ' + o.toFixed(1) + ')   at low effects now ' +
                nl.toFixed(1) + ' (before ' + ol.toFixed(1) + ')');
    console.log('the avalanche now runs at ' + Math.round(n / o * 100) + '% of the old one\'s rate, ' + Math.round(nl / ol * 100) + '% at low effects; ' +
                Math.round(n / f * 100) + '% of Freeride\'s\n');
    ok(n >= o * 0.9, 'the avalanche as it is now runs at 90% or more of the old one\'s rate (' + Math.round(n / o * 100) + '%)');
    ok(nl >= ol * 0.9, 'and at low effects (' + Math.round(nl / ol * 100) + '%)');
    ok(errs.length === 0, 'nothing on the console' + (errs.length ? ' (' + errs.slice(0, 3).join(' | ') + ')' : ''));
  } finally { proc.kill(); server.close(); }
  console.log('\n' + (fail ? fail + ' FAILURE(S)' : 'avalanche fps checks passed'));
  process.exit(fail ? 1 : 0);
}
main().catch(function (e) { console.error('blew up: ' + (e.stack || e)); process.exit(2); });
