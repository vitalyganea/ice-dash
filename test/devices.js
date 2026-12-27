/* ===========================================================
   devices.js — the hill on three made-up phones: budget, middle, flagship
   -----------------------------------------------------------
   Step 2 of "A better performance test" (TODO.md). perf.js holds each scene
   against plain Freeride on one slowed machine; this rides the real page as
   three phones, each with its own screen (size, pixel density) and its own
   speed (the CPU slowed down), and keeps for each:
     - frames a second, the 95th percentile frame, the worst, the share of
       frames over 20 ms and over 33 ms;
     - the graphics tier the game stepped itself down to;
     - the music's cost: the same ride with the music off and on, twice each,
       in turns (the room of 27 Dec 2026: reverb, echo, wind).
   Also the music's own sound thread: 12 s of the tune rendered offline with
   the room and without it (js/audio.js as it is, and with roomFor and the
   wind left out), how many times faster than real time.

   A baseline is kept in test/devices-baseline.json (BASELINE=1 writes it);
   it fails when a profile's Freeride runs more than 10% slower than its
   baseline, or the music costs more than 10% of the frames. The numbers are
   this PC's: headless Chrome draws without a graphics chip, so it is a
   phone only in how the script and the drawing share a slow CPU.

     node test/devices.js
     BASELINE=1 node test/devices.js     keep these numbers as the baseline
     ONLY=low SECS=8 node test/devices.js
   =========================================================== */
var http = require('http'), fs = require('fs'), path = require('path');
var cp = require('child_process'), os = require('os');
var ROOT = path.join(__dirname, '..'), PORT = 8840 + Math.floor(Math.random() * 50), DPORT = 9400 + Math.floor(Math.random() * 50);
var SECS = +process.env.SECS || 6, ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
var BASEF = path.join(__dirname, 'devices-baseline.json');
var CHROME = process.env.CHROME || [path.join(process.env.PROGRAMFILES || 'C:/Program Files', 'Google/Chrome/Application/chrome.exe')]
  .filter(function (f) { return fs.existsSync(f); })[0] || 'google-chrome';
var PROFILES = [
  { id: 'low',  name: 'budget phone',   cpu: 6,   w: 360, h: 800, dpr: 2 },
  { id: 'mid',  name: 'middle phone',   cpu: 4,   w: 412, h: 915, dpr: 2.6 },
  { id: 'high', name: 'flagship phone', cpu: 1.5, w: 430, h: 932, dpr: 3 }
].filter(function (p) { return !ONLY.length || ONLY.indexOf(p.id) >= 0; });
var fail = 0;
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
function serve() {
  return new Promise(function (res) {
    var s = http.createServer(function (q, r) {
      var p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
      var f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(PORT, function () { res(s); });
  });
}
function getJSON(u) { return new Promise(function (res, rej) { http.get(u, function (r) { var b = ''; r.on('data', function (c) { b += c; }); r.on('end', function () { try { res(JSON.parse(b)); } catch (e) { rej(e); } }); }).on('error', rej); }); }

/* perf.js's autopilot */
var PILOT = "(function(){if(window.__pilot)return;window.__pilot=1;function step(){var W=Game.debug();" +
  "if(W&&W.state==='run'&&!W.demo){W.invuln=99999;var r=null;for(var i=0;i<W.rows.length;i++)if(W.rows[i].d>W.dist+30){r=W.rows[i];break;}" +
  "if(r){var t=Game._chuteAt(r.d)+r.gap,fr=Math.max(1,Math.round((r.d-W.dist)/W.speed));" +
  "function m(d){var x=W.px,v=W.vx,tr=Game._turnRate();for(var k=0;k<fr;k++){v+=(d*0.82*W.speed-v)*tr;x+=v;}return Math.abs(x-t);}" +
  "if(m(-W.dir)<m(W.dir)-6)document.getElementById('game').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:200,clientY:300}));}}" +
  "requestAnimationFrame(step);}requestAnimationFrame(step);})();1";
var FRAMES = "new Promise(function(res){var t=[],last=0,end=performance.now()+" + (SECS * 1000) + ";" +
  "function f(now){if(last)t.push(now-last);last=now;if(now<end)requestAnimationFrame(f);else res(t);}requestAnimationFrame(f);})";
function stats(t) {
  t = t.slice().sort(function (a, b) { return a - b; });
  var sum = t.reduce(function (a, b) { return a + b; }, 0);
  return { fps: 1000 * t.length / sum, p95: t[Math.floor(t.length * 0.95)], max: t[t.length - 1],
           o20: t.filter(function (x) { return x > 20; }).length / t.length, o33: t.filter(function (x) { return x > 33; }).length / t.length };
}
function line(name, s, extra) {
  return '  ' + name.padEnd(30) + s.fps.toFixed(1).padStart(5) + ' fps   p95 ' + s.p95.toFixed(1).padStart(5) + ' ms   worst ' + s.max.toFixed(0).padStart(4) +
    ' ms   >20ms ' + (s.o20 * 100).toFixed(0).padStart(2) + '%   >33ms ' + (s.o33 * 100).toFixed(0).padStart(2) + '%' + (extra || '');
}

async function main() {
  var server = await serve();
  var prof = fs.mkdtempSync(path.join(os.tmpdir(), 'icedash-dev-'));
  var proc = cp.spawn(CHROME, ['--headless=new', '--no-first-run', '--no-proxy-server', '--autoplay-policy=no-user-gesture-required',
    '--remote-debugging-port=' + DPORT, '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore' });
  var out = { when: new Date().toISOString().slice(0, 10), secs: SECS, profiles: {} };
  try {
    var url; for (var i = 0; i < 80 && !url; i++) { try { url = (await getJSON('http://127.0.0.1:' + DPORT + '/json/version')).webSocketDebuggerUrl; } catch (e) { await sleep(250); } }
    var ws = new WebSocket(url), id = 0, waits = {};
    await new Promise(function (r) { ws.onopen = r; });
    ws.onmessage = function (e) { var m = JSON.parse(e.data); if (m.id && waits[m.id]) { waits[m.id](m); delete waits[m.id]; } };
    function send(method, params, sid) { var n = ++id; return new Promise(function (res) { waits[n] = function (m) { res(m.result || {}); }; ws.send(JSON.stringify({ id: n, method: method, params: params || {}, sessionId: sid })); }); }

    /* the sound thread: 12 s of music offline, the room in and out */
    var tid0 = (await send('Target.createTarget', { url: 'about:blank' })).targetId;
    var sid0 = (await send('Target.attachToTarget', { targetId: tid0, flatten: true })).sessionId;
    var src = fs.readFileSync(path.join(ROOT, 'js/audio.js'), 'utf8').replace(/LOOKAHEAD = 0\.25/, 'LOOKAHEAD = 12');
    var dry = src.replace('var hallIn = null, roomOn = true;', 'var hallIn = null, roomOn = false;');
    if (dry === src) throw new Error('audio.js changed: roomOn not found');
    async function render(code) {
      var page = "(async function(){var SR=44100,N=SR*12,off=new OfflineAudioContext(2,N,SR);off.resume=function(){return Promise.resolve();};" +
        "window.AudioContext=function(){return off;};var timers=[];window.setInterval=function(f){timers.push(f);return 1;};window.clearInterval=function(){};" +
        code + "\nSfx.music(true);timers.forEach(function(f){f();});var t0=performance.now();await off.startRendering();return performance.now()-t0;})()";
      var best = 1e9;
      for (var k = 0; k < 3; k++) { var r = await send('Runtime.evaluate', { expression: page, awaitPromise: true, returnByValue: true }, sid0); best = Math.min(best, r.result.value); await send('Page.reload', {}, sid0); await sleep(400); }
      return best;
    }
    var tRoom = await render(src), tDry = await render(dry);
    out.sound = { roomMs: tRoom, dryMs: tDry };
    console.log('The music\'s sound thread, 12 s rendered offline (the best of 3):');
    console.log('  with the hall (the reverb)          ' + tRoom.toFixed(0).padStart(5) + ' ms   ' + (12000 / tRoom).toFixed(0) + 'x real time');
    console.log('  the hall off, as on a slow phone    ' + tDry.toFixed(0).padStart(5) + ' ms   ' + (12000 / tDry).toFixed(0) + 'x real time');
    PROFILES.forEach(function (p) {
      console.log('  on the ' + p.name + ' (' + p.cpu + 'x slower): ' + (12000 / tRoom / p.cpu).toFixed(1) + 'x real time with the hall, ' + (12000 / tDry / p.cpu).toFixed(1) + 'x without');
    });
    await send('Target.closeTarget', { targetId: tid0 });

    for (var p of PROFILES) {
      console.log('\n' + p.name + ': CPU ' + p.cpu + 'x slower, ' + p.w + 'x' + p.h + ' at ' + p.dpr + 'x, ' + SECS + ' s a scene');
      var tid = (await send('Target.createTarget', { url: 'about:blank' })).targetId;
      var sid = (await send('Target.attachToTarget', { targetId: tid, flatten: true })).sessionId;
      await send('Emulation.setDeviceMetricsOverride', { width: p.w, height: p.h, deviceScaleFactor: p.dpr, mobile: true }, sid);
      await send('Page.addScriptToEvaluateOnNewDocument', { source: "if(!sessionStorage.getItem('dev')){sessionStorage.setItem('dev','1');localStorage.clear();localStorage.setItem('icedash-save-v1'," + JSON.stringify(JSON.stringify({
        best: 4200, runs: 30, sfx: true, music: true, fish: 3000, gold: 4, owned: ['snowcap', 'dragon'], equipped: 'snowcap', lang: 'en', starter: 2,
        courses: { firstlight: 2 }, gift: Date.now(), egg: { fed: 3, hatched: false }, med: { intro: 2, parts: 0, own: {} },
        comicSeen: { snowcap: true, pika: true } })) + ")}" }, sid);
      await send('Page.enable', {}, sid);
      await send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/' }, sid);
      await sleep(4000);
      async function ev(x) { var r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }, sid); return r.result && r.result.value; }
      await ev("(function(){var s=document.createElement('style');s.textContent='[data-action^=\"ad-\"]{pointer-events:none!important;display:none!important}';document.head.appendChild(s);" +
        "if(window.ICEDASH_PLATFORM)window.ICEDASH_PLATFORM.showAd=function(){return Promise.resolve(false)};document.querySelectorAll('.sheet:not(.hidden) .sheet-x').forEach(function(b){b.click()});return 1})()");
      await ev(PILOT);
      await send('Emulation.setCPUThrottlingRate', { rate: p.cpu }, sid);
      var tier0 = await ev("JSON.stringify(Game.qualityNow())");
      async function scene(start, music) {
        await ev("Sfx.music(" + music + ");" + start);
        await sleep(1500);
        return stats(await ev(FRAMES));
      }
      var ride = "(function(skin,course){Game.start(0,{hud:function(){},over:function(){},lesson:function(){}},skin,course,0,{koi:!!course});})";
      var R = { tierStart: JSON.parse(tier0) };
      R.title = await scene("1", true);
      console.log(line('title, music on', R.title));
      /* ridden a while first, so the game has stepped its graphics down as far
         as this phone needs before anything is measured */
      await ev("Sfx.music(true);" + ride + "('snowcap',null);1");
      await sleep(10000);
      R.tierRide = JSON.parse(await ev("JSON.stringify(Game.qualityNow())"));
      var off = [], on = [];
      for (var k = 0; k < 6; k++) {
        var m = k % 2 === 1;
        var s = await scene("1", m);
        (m ? on : off).push(s);
        console.log(line('Freeride, music ' + (m ? 'on ' : 'off'), s));
      }
      function mean(a, f) { return a.reduce(function (x, y) { return x + y[f]; }, 0) / a.length; }
      R.freeOff = { fps: mean(off, 'fps'), p95: mean(off, 'p95'), o33: mean(off, 'o33') };
      R.freeOn = { fps: mean(on, 'fps'), p95: mean(on, 'p95'), o33: mean(on, 'o33') };
      R.heavy = await scene(ride + "('dragon','sakura');1", true);
      console.log(line('Sakura, koi, dragon, music on', R.heavy));
      R.tierEnd = JSON.parse(await ev("JSON.stringify(Game.qualityNow())"));
      R.room = await ev("Sfx._roomOn ? Sfx._roomOn() : null");
      console.log('  graphics tier ' + R.tierStart.tier + ' at the start, ' + R.tierRide.tier + ' after 10 s of riding, ' + R.tierEnd.tier + ' at the end; the music hall ' + (R.room ? 'on' : 'off'));
      out.profiles[p.id] = R;
      await send('Emulation.setCPUThrottlingRate', { rate: 1 }, sid);
      await send('Target.closeTarget', { targetId: tid });
    }
  } finally { proc.kill(); server.close(); }

  console.log('');
  var base = fs.existsSync(BASEF) ? JSON.parse(fs.readFileSync(BASEF, 'utf8')) : null;
  for (var pid in out.profiles) {
    var R = out.profiles[pid], cost = 1 - R.freeOn.fps / R.freeOff.fps;
    ok(cost <= 0.10, pid + ': the music costs ' + (cost * 100).toFixed(1) + '% of the frames (' + R.freeOff.fps.toFixed(1) + ' off, ' + R.freeOn.fps.toFixed(1) + ' on)');
    if (base && base.profiles[pid]) {
      var b = base.profiles[pid].freeOff.fps;
      ok(R.freeOff.fps >= b * 0.9, pid + ': Freeride ' + R.freeOff.fps.toFixed(1) + ' fps against the baseline\'s ' + b.toFixed(1) + ' (' + base.when + ')');
    }
  }
  ok(12000 / out.sound.roomMs / 4 >= 3, 'the music with its hall, 4x slower (a middle phone that keeps it): ' + (12000 / out.sound.roomMs / 4).toFixed(1) + 'x real time, 3x wanted');
  ok(12000 / out.sound.dryMs / 6 >= 4, 'the music without its hall, 6x slower (a budget phone, which drops it): ' + (12000 / out.sound.dryMs / 6).toFixed(1) + 'x real time, 4x wanted');
  if (process.env.BASELINE === '1') { fs.writeFileSync(BASEF, JSON.stringify(out, null, 1) + '\n'); console.log('baseline written: ' + BASEF); }
  else if (!base) console.log('no baseline yet: BASELINE=1 node test/devices.js keeps one');
  console.log('\n' + (fail ? fail + ' FAILURE(S)' : 'device checks passed'));
  process.exit(fail ? 1 : 0);
}
main().catch(function (e) { console.error('blew up: ' + (e.stack || e)); process.exit(2); });
