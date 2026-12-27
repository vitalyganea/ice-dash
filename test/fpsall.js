/* ===========================================================
   fpsall.js — every creature and every skin, ridden for its frame rate
   -----------------------------------------------------------
   Asked for by the owner (4 Dec 2026): "un full test pentru fps pentru
   toate creaturile in browser". Real Chrome, the CPU slowed down (4x by
   default, about a budget Android phone), a page with the game alone (the
   stage, the light over it, no menus), the graphics held at the top a new
   player starts with, so no rider is helped by the game stepping itself
   down. Every rider gets the same hill (Math.random seeded the same) and
   the same autopilot, and is ridden for SECS seconds after a settle.

   Two measures for each creature and skin:
   - the ride: frames a second, the 95th percentile frame, the worst one,
     and how many missed (over 25 ms, a frame and a half at 60 Hz);
   - the drawing of the creature alone, as the hill draws it each frame
     (paintCreature at its size, its gait moving), timed over many paints
     on a canvas of the hill's own density, the CPU not slowed.
   Snowcap rides first, in the middle and last; the others are measured
   against his middle value. It fails if a rider runs more than 15% slower
   than Snowcap, as perf.js holds new things on the hill to.

     node test/fpsall.js                 every creature and skin (~8 min)
     CPU=6 SECS=8 node test/fpsall.js
     ONLY=bear,mammoth node test/fpsall.js
   =========================================================== */
var http = require('http'), fs = require('fs'), path = require('path');
var cp = require('child_process'), os = require('os');
var ROOT = path.join(__dirname, '..'), PORT = 8830, DPORT = 9339;
var CPU = +process.env.CPU || 4, SECS = +process.env.SECS || 6, ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
var OUTF = path.join(os.tmpdir(), 'icedash-fpsall.json');
var fail = 0;
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

global.window = global;
eval(fs.readFileSync(path.join(ROOT, 'js', 'skins.js'), 'utf8'));

/* the game alone: the stage, its light, the engine and what it reads */
var PAGE = '<!DOCTYPE html><html><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<link rel="stylesheet" href="/css/font.css"><link rel="stylesheet" href="/css/style.css"></head><body>' +
  '<div id="stage"><canvas id="game"></canvas><div id="light" class="light" aria-hidden="true"></div></div>' +
  '<script src="/js/i18n.js"></script><script src="/js/i18n-ro.js"></script><script src="/js/i18n-es.js"></script><script src="/js/i18n-pt.js"></script><script src="/js/i18n-de.js"></script><script src="/js/audio.js"></script><script src="/js/biomes.js"></script>' +
  '<script src="/js/skins.js"></script><script src="/js/lowpoly.js"></script><script src="/js/props.js"></script><script src="/js/creatures.js"></script><script src="/js/effects.js"></script><script src="/js/hud.js"></script><script src="/js/game.js"></script></body></html>';
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
function serve() {
  return new Promise(function (res) {
    var s = http.createServer(function (q, r) {
      var p = decodeURIComponent(q.url.split('?')[0]);
      if (p === '/fps.html') { r.writeHead(200, { 'content-type': 'text/html' }); r.end(PAGE); return; }
      var f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(PORT, function () { res(s); });
  });
}
function getJSON(u) { return new Promise(function (res, rej) { http.get(u, function (r) { var b = ''; r.on('data', function (c) { b += c; }); r.on('end', function () { try { res(JSON.parse(b)); } catch (e) { rej(e); } }); }).on('error', rej); }); }

/* in the page: a seeded generator, the autopilot (perf.js's, tapping the
   engine itself), a ride, its frames, and the creature's drawing alone */
var TOOLS = "(function(){if(window.__fps)return;window.__fps=1;var R0=Math.random;" +
  "window.__seed=function(s){Math.random=function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};" +
  "function step(){var W=Game.debug();if(W&&W.state==='run'&&!W.demo){W.invuln=99999;var r=null;for(var i=0;i<W.rows.length;i++)if(W.rows[i].d>W.dist+30){r=W.rows[i];break;}" +
  "if(r){var t=Game._chuteAt(r.d)+r.gap,fr=Math.max(1,Math.round((r.d-W.dist)/W.speed));" +
  "function m(d){var x=W.px,v=W.vx,tr=Game._turnRate();for(var k=0;k<fr;k++){v+=(d*0.82*W.speed-v)*tr;x+=v;}return Math.abs(x-t);}" +
  "if(m(-W.dir)<m(W.dir)-6)Game.tap();}}requestAnimationFrame(step);}requestAnimationFrame(step);" +
  "window.__ride=function(skin,alt){Game.stop();window.__seed(20261204);Game.quality({res:0,fx:0});if(Game.setLook)Game.setLook(alt||'');" +
  "Game.start(0,{hud:function(){},over:function(){},lesson:function(){}},skin,null,0,{});return 1;};" +
  "window.__frames=function(ms){return new Promise(function(res){var t=[],last=0,end=performance.now()+ms;" +
  "function f(now){if(last)t.push(now-last);last=now;if(now<end)requestAnimationFrame(f);else res(t);}requestAnimationFrame(f);});};" +
  /* paintCreature as the hill calls it: scale 1.45, the gait and the lean moving, at the hill's density */
  "window.__paint=function(skin,alt,n){var k=document.getElementById('game').width/Game._consts().VIEW_W,px=Math.ceil(90*k);" +
  "var cv=document.createElement('canvas');cv.width=cv.height=px;var c=cv.getContext('2d');var best=1e9;" +
  "for(var b=0;b<3;b++){var t0=performance.now();for(var i=0;i<n;i++){c.setTransform(k,0,0,k,px/2,px/2);c.clearRect(-45,-45,90,90);" +
  "c.lineJoin='round';c.lineCap='round';var g=i*0.37;Game._paint(c,skin,{ang:Math.sin(g*0.2)*0.4,wag:Math.sin(g)*0.1,gait:g,turn:Math.sin(g*0.3),scale:1.45,lift:0,air:false,squash:0,shield:-1,alt:alt||''});}" +
  "var ms=(performance.now()-t0)/n;if(ms<best)best=ms;}return best;};})();1";

async function main() {
  var server = await serve();
  var prof = fs.mkdtempSync(path.join(os.tmpdir(), 'icedash-fps-'));
  /* No frame-rate cap and no wait for the screen: a frame starts as soon as
     the last one is done, so its interval is the work it took, not that
     work rounded up to the screen's next refresh (with the cap, every
     rider read 60, or 12, and nothing told them apart). */
  var proc = cp.spawn(process.env.CHROME || 'google-chrome', ['--headless=new', '--mute-audio', '--no-first-run',
    '--disable-frame-rate-limit', '--disable-gpu-vsync',
    '--remote-debugging-port=' + DPORT, '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore' });
  var out = { cpu: CPU, secs: SECS, rides: [] };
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
    await send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/fps.html' }, sid);
    await sleep(2500);
    async function ev(x) { var r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }, sid); return r.result && r.result.value; }
    await ev(TOOLS);

    var list = [];
    SKINS.forEach(function (s) {
      if (ONLY.length && ONLY.indexOf(s.id) < 0 && s.id !== 'snowcap') return;
      list.push({ skin: s.id, alt: '' });
      ALT_SKINS.forEach(function (a) { if (a.of === s.id) list.push({ skin: s.id, alt: a.id }); });
    });
    var mid = Math.floor(list.length / 2);
    var order = [{ skin: 'snowcap', alt: '', base: 'first' }].concat(list.slice(0, mid), [{ skin: 'snowcap', alt: '', base: 'middle' }],
                list.slice(mid), [{ skin: 'snowcap', alt: '', base: 'last' }]);
    console.log('CPU ' + CPU + 'x slower, ' + SECS + ' s a ride, the top graphics held (no stepping down), the same hill for every rider; ' +
                list.length + ' creatures and skins\n');

    async function ride(r) {
      await send('Emulation.setCPUThrottlingRate', { rate: CPU }, sid);
      await ev("__ride(" + JSON.stringify(r.skin) + "," + JSON.stringify(r.alt) + ")");
      await sleep(1200);
      var m0 = await send('Performance.getMetrics', {}, sid);
      var t = await ev("__frames(" + SECS * 1000 + ")");
      var m1 = await send('Performance.getMetrics', {}, sid);
      function met(m, k) { var x = (m.metrics || []).filter(function (e) { return e.name === k; })[0]; return x ? x.value : 0; }
      var busy = (met(m1, 'TaskDuration') - met(m0, 'TaskDuration')) * 1000 / t.length;   // ms of the main thread's work a frame
      await send('Emulation.setCPUThrottlingRate', { rate: 1 }, sid);
      var paint = await ev("__paint(" + JSON.stringify(r.skin) + "," + JSON.stringify(r.alt) + ",120)");
      var q = await ev("JSON.stringify(Game.qualityNow())");
      t.sort(function (a, b) { return a - b; });
      var avg = t.reduce(function (a, b) { return a + b; }, 0) / t.length;
      var o = { skin: r.skin, alt: r.alt, base: r.base || '', fps: 1000 / avg, p95: t[Math.floor(t.length * 0.95)], worst: t[t.length - 1],
                miss: t.filter(function (x) { return x > 25; }).length, n: t.length, paint: paint, busy: busy, q: q };
      out.rides.push(o);
      var name = (r.skin + (r.alt ? ' + ' + r.alt : '') + (r.base ? ' (' + r.base + ')' : '')).padEnd(30);
      console.log('  ' + name + o.fps.toFixed(1).padStart(5) + ' fps   p95 ' + o.p95.toFixed(1).padStart(5) + ' ms   worst ' + o.worst.toFixed(0).padStart(4) +
                  ' ms   missed ' + String(o.miss).padStart(3) + '/' + o.n + '   work ' + o.busy.toFixed(1) + ' ms a frame   drawing him ' + o.paint.toFixed(2) + ' ms');
      return o;
    }
    for (var k = 0; k < order.length; k++) await ride(order[k]);

    var bases = out.rides.filter(function (o) { return o.base; }), bm = bases.map(function (o) { return o.fps; }).sort(function (a, b) { return a - b; });
    var base = bm[1] || bm[0], basePaint = bases.map(function (o) { return o.paint; }).sort(function (a, b) { return a - b; })[1];
    var spread = (bm[bm.length - 1] - bm[0]) / base * 100;
    console.log('\nSnowcap ' + bm.map(function (f) { return f.toFixed(1); }).join(', ') + ' fps (first, middle, last sorted): the machine drifts ' + spread.toFixed(0) + '% over the test');
    console.log('the slowest ten:');
    var others = out.rides.filter(function (o) { return !o.base; });
    others.slice().sort(function (a, b) { return a.fps - b.fps; }).slice(0, 10).forEach(function (o) {
      console.log('  ' + (o.skin + (o.alt ? ' + ' + o.alt : '')).padEnd(28) + o.fps.toFixed(1).padStart(5) + ' fps (' + Math.round(o.fps / base * 100) + '% of Snowcap)   drawing him ' +
                  o.paint.toFixed(2) + ' ms (' + (o.paint / basePaint).toFixed(1) + 'x Snowcap)');
    });
    console.log('');
    /* A ride under the line is ridden again, twice, each time right after
       Snowcap, and the better of the two pairs counts: on a desktop at full
       speed one ride in forty came out 15% low and rode at 98% when
       ridden again (4 Dec 2026), the machine busy with something else. */
    var LINE = +process.env.LINE || 0.85, low = [];
    for (var u = 0; u < others.length; u++) {
      var o = others[u], ratio = o.fps / base;
      if (ratio >= LINE) continue;
      var bestR = ratio;
      for (var tr = 0; tr < 2 && bestR < LINE; tr++) {
        var sb = await ride({ skin: 'snowcap', alt: '', base: 'again' }), rb = await ride({ skin: o.skin, alt: o.alt, base: '' });
        out.rides.pop(); out.rides.pop();
        bestR = Math.max(bestR, rb.fps / sb.fps);
      }
      console.log('  ' + (o.skin + (o.alt ? ' + ' + o.alt : '')) + ' ridden again: ' + Math.round(bestR * 100) + '% of Snowcap at best');
      if (bestR < LINE) low.push((o.skin + (o.alt ? ' + ' + o.alt : '')) + ' ' + Math.round(bestR * 100) + '%');
    }
    ok(low.length === 0, 'every creature and skin rides at ' + Math.round(LINE * 100) + '% or more of Snowcap\'s rate (' + others.length + ' measured' + (low.length ? '; under it: ' + low.join(', ') : '') + ')');
    ok(errs.length === 0, 'nothing on the console' + (errs.length ? ' (' + errs.slice(0, 3).join(' | ') + ')' : ''));
    out.base = base; out.basePaint = basePaint;
    fs.writeFileSync(OUTF, JSON.stringify(out, null, 1));
    console.log('\nevery number in ' + OUTF);
  } finally { proc.kill(); server.close(); }
  console.log('\n' + (fail ? fail + ' FAILURE(S)' : 'fps checks passed'));
  process.exit(fail ? 1 : 0);
}
main().catch(function (e) { console.error('blew up: ' + (e.stack || e)); process.exit(2); });
