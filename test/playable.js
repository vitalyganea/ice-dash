/* ===========================================================
   playable.js — the Google Ads playable, as built, in real Chrome
   -----------------------------------------------------------
   Builds playable/out/index.html (playable/build.js, which checks Google's
   rules on the file itself), then opens it as an ad would be, at the
   screen sizes the ad meets, and plays it with taps:
   - nothing is fetched but exitapi.js (answered here with a stand-in that
     counts ExitApi.exit()), no storage is touched, nothing on the console;
   - no sound exists before the first tap (Google: none before the player
     acts), and the hill waits for that tap with the hand and its line;
   - a tap lets the hill go; the clock and Install come up; Install leaves
     through ExitApi.exit();
   - the clock's end (or a crash) brings the end card, all of it on the
     screen at 320x480, with the fish the counter showed; Play free leaves
     through ExitApi.exit(); Try again rides once more;
   - every one of the six languages fits the end card at 320x480.

     node test/playable.js            (about two minutes)
   =========================================================== */
var http = require('http'), fs = require('fs'), path = require('path');
var cp = require('child_process'), os = require('os');

var ROOT = path.join(__dirname, '..');
var SHOTS = path.join(os.tmpdir(), 'icedash-playable');
var PORT = 8829, DPORT = 9338;
var SIZES = [[320, 480], [360, 640], [390, 844], [412, 915], [768, 1024]];
var LANGS = ['en', 'ro', 'ru', 'es', 'pt', 'de'];
var fail = 0;
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

function serve() {
  return new Promise(function (res) {
    var s = http.createServer(function (q, r) {
      var p = decodeURIComponent(q.url.split('?')[0]);
      var f = path.join(ROOT, 'playable', 'out', p === '/' ? 'index.html' : p);
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('no'); return; }
      r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      fs.createReadStream(f).pipe(r);
    });
    s.listen(PORT, function () { res(s); });
  });
}
function getJSON(url) {
  return new Promise(function (res, rej) {
    http.get(url, function (r) { var b = ''; r.on('data', function (c) { b += c; });
      r.on('end', function () { try { res(JSON.parse(b)); } catch (e) { rej(e); } }); }).on('error', rej);
  });
}
function CDP(url) {
  var ws = new WebSocket(url), id = 0, waits = {}, subs = [];
  var ready = new Promise(function (r) { ws.onopen = r; });
  ws.onmessage = function (e) {
    var m = JSON.parse(e.data);
    if (m.id && waits[m.id]) { waits[m.id](m); delete waits[m.id]; return; }
    subs.forEach(function (f) { f(m); });
  };
  return { ready: ready, close: function () { ws.close(); }, on: function (f) { subs.push(f); },
    send: function (method, params, sid) {
      var n = ++id;
      return new Promise(function (res, rej) {
        waits[n] = function (m) { m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result); };
        ws.send(JSON.stringify({ id: n, method: method, params: params || {}, sessionId: sid }));
      });
    } };
}

/* in the page before anything of its own: storage that counts a touch,
   and a sound engine that says when it was made */
var TRAPS = "window.__store=0;window.__acs=[];window.__tapped=false;" +
  "['localStorage','sessionStorage'].forEach(function(k){try{Object.defineProperty(window,k,{configurable:true,get:function(){window.__store++;throw new Error('no storage in an ad');}});}catch(e){}});" +
  "(function(){var A=window.AudioContext;if(!A)return;window.AudioContext=function(o){window.__acs.push(window.__tapped);return new A(o);};window.AudioContext.prototype=A.prototype;})();" +
  "window.addEventListener('pointerdown',function(){window.__tapped=true;},true);";
var EXIT_STUB = "window.ExitApi={exit:function(){window.__exits=(window.__exits||0)+1;}};";

(async function main() {
  console.log('\nthe build');
  try { console.log(cp.execFileSync('node', [path.join(ROOT, 'playable', 'build.js')]).toString().trim().split('\n').map(function (l) { return '       ' + l; }).join('\n')); ok(true, 'it builds, and passes its own check of Google\'s rules'); }
  catch (e) { ok(false, 'the build stopped: ' + String(e.stderr || e.message).trim()); process.exit(1); }

  fs.mkdirSync(SHOTS, { recursive: true });
  var server = await serve();
  var profile = fs.mkdtempSync(path.join(os.tmpdir(), 'icedash-pa-'));
  var proc = cp.spawn(process.env.CHROME || 'google-chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--no-first-run',
    '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=' + DPORT, '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' });
  var url;
  for (var i = 0; i < 80 && !url; i++) { try { url = (await getJSON('http://127.0.0.1:' + DPORT + '/json/version')).webSocketDebuggerUrl; } catch (e) {} if (!url) await sleep(250); }
  var cdp = CDP(url); await cdp.ready;
  var tid = (await cdp.send('Target.createTarget', { url: 'about:blank' })).targetId;
  var sid = (await cdp.send('Target.attachToTarget', { targetId: tid, flatten: true })).sessionId;
  var errs = [], asked = [];
  cdp.on(function (m) {
    if (m.sessionId !== sid) return;
    if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) errs.push(m.params.args.map(function (a) { return a.value || a.description; }).join(' '));
    if (m.method === 'Network.requestWillBeSent' && !/^data:/.test(m.params.request.url)) asked.push(m.params.request.url);
    if (m.method === 'Fetch.requestPaused') {
      var u = m.params.request.url;
      if (/^https:\/\/tpc\.googlesyndication\.com\/pagead\/gadgets\/html5\/api\/exitapi\.js$/.test(u))
        cdp.send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200,
          responseHeaders: [{ name: 'content-type', value: 'text/javascript' }], body: Buffer.from(EXIT_STUB).toString('base64') }, sid);
      else cdp.send('Fetch.failRequest', { requestId: m.params.requestId, errorReason: 'BlockedByClient' }, sid);
    }
  });
  await cdp.send('Runtime.enable', {}, sid); await cdp.send('Page.enable', {}, sid); await cdp.send('Network.enable', {}, sid);
  await cdp.send('Fetch.enable', { patterns: [{ urlPattern: 'http*://*' }] }, sid);
  await cdp.send('Fetch.disable', {}, sid);
  await cdp.send('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }] }, sid);   // the page itself comes from 127.0.0.1
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: TRAPS }, sid);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 }, sid);

  async function ev(expr) {
    var r = await cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sid);
    if (r.exceptionDetails) throw new Error(expr.slice(0, 80) + ' -> ' + (r.exceptionDetails.exception ? r.exceptionDetails.exception.description : r.exceptionDetails.text));
    return r.result.value;
  }
  async function shot(tag) {
    var r = await cdp.send('Page.captureScreenshot', { format: 'png' }, sid);
    fs.writeFileSync(path.join(SHOTS, tag + '.png'), Buffer.from(r.data, 'base64'));
  }
  async function size(w, h) { await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }, sid); }
  async function open(lang) {
    asked = []; errs = [];
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/index.html' + (lang ? '?lang=' + lang : '') }, sid);
    for (var k = 0; k < 50; k++) { await sleep(100); if (await ev("!!(window.__pa&&document.readyState==='complete')").catch(function () { return false; })) break; }
    await sleep(600);
  }
  async function tapAt(x, y) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x, y: y }] }, sid);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, sid);
  }
  async function press(sel) {
    var r = await ev("(function(){var b=document.querySelector(" + JSON.stringify(sel) + ").getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2};})()");
    await tapAt(r.x, r.y);
  }
  function inside(sel) {
    return ev("(function(){var e=document.querySelector(" + JSON.stringify(sel) + ");if(!e)return false;var s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden')return false;" +
      "var r=e.getBoundingClientRect();return r.width>1&&r.height>1&&r.left>=-0.5&&r.top>=-0.5&&r.right<=innerWidth+0.5&&r.bottom<=innerHeight+0.5;})()");
  }
  /* a word that spills out of its box: the box's content wider than the box */
  function spills(root) {
    return ev("(function(){var out=[];document.querySelectorAll(" + JSON.stringify(root + ' *') + ").forEach(function(e){if(e.offsetParent===null)return;" +
      "if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow!=='visible')out.push(e.id||e.className);});return out;})()");
  }

  try {
    for (var si = 0; si < SIZES.length; si++) {
      var w = SIZES[si][0], h = SIZES[si][1], tag = w + 'x' + h;
      console.log('\n' + tag);
      await size(w, h);
      await open('en');
      ok(await ev("__pa.state()") === 'wait' && await inside('.pa-hand') && await inside('#pa-hint-text'),
         'the hill waits for the first tap, the hand and its line on the screen');
      ok(await ev("__acs.length") === 0, 'and there is no sound at all before it (' + await ev("__acs.length") + ' sound engine(s))');
      ok(await ev("__store") === 0, 'no storage is touched');
      await shot(tag + '-1-start');
      await tapAt(w / 2, h * 0.6);
      await sleep(400);
      ok(await ev("__pa.state()") === 'ride' && await inside('#pa-get-mini') && await inside('.pa-time'), 'a tap lets the hill go: the clock and Install come up');
      ok(await ev("__acs.length>0 && __acs.every(function(t){return t;})"), 'the sound starts with that tap, not before');
      if (si === 0) {
        await press('#pa-get-mini');
        await sleep(200);
        ok(await ev("window.__exits||0") === 1 && await ev("__pa.state()") === 'ride', 'Install leaves through Google\'s ExitApi.exit(), and the ride goes on');
      }
      /* steer for the fish for a while, then the clock's end */
      await ev("Game.debug().invuln=1e9;1");
      for (var k = 0; k < 10; k++) {
        await sleep(300);
        if (await ev("(function(){var W=Game.debug();var o=(W.objects||[]).filter(function(o){return o.t==='fish'&&o.d>W.dist+40&&o.d<W.dist+260;})[0];return o?(o.x-W.px)*W.dir<0:Math.random()<0.2;})()")) await tapAt(w / 2, h * 0.6);
      }
      await shot(tag + '-2-ride');
      var counter = await ev("Game.debug().coins|0");
      await ev("__pa.end(true);1");
      await sleep(700);
      ok(await inside('.pa-card') && await inside('#pa-get') && await inside('#pa-again'), 'the end card is on the screen whole, Play free and Try again on it');
      var said = await ev("document.getElementById('pa-end-fish').textContent");
      ok(counter === 0 ? said === '' : new RegExp('\\b' + counter + '\\b').test(said), 'with the fish the counter showed (' + counter + ': "' + said + '")');
      var sp = await spills('.pa-card');
      ok(sp.length === 0, 'and no word spills out of it' + (sp.length ? ' (' + sp.join(', ') + ')' : ''));
      await shot(tag + '-3-end');
      if (si === 0) {
        var before = await ev("window.__exits||0");
        await press('#pa-get');
        await sleep(200);
        ok(await ev("window.__exits||0") === before + 1, 'Play free leaves through ExitApi.exit()');
        await press('#pa-again');
        await sleep(500);
        ok(await ev("__pa.state()") === 'wait' && await ev("document.getElementById('pa-end').classList.contains('hidden')"), 'Try again: the hill waits for a tap once more');
        await tapAt(w / 2, h * 0.6);
        await sleep(300);
        /* a pine put in his way every so often, as perkplay.js ends a ride */
        await ev("Game.debug().invuln=0;Game.debug().grace=0;1");
        for (var c = 0; c < 60 && await ev("__pa.state()") !== 'end'; c++) {
          await ev("(function(){var W=Game.debug();if(!W)return 0;if(!W.objects.some(function(o){return o.endTree&&o.d>W.dist;}))" +
            "W.objects.push({t:'tree',x:W.px+W.vx*8,d:W.dist+50,r:30,rot:0,pts:[1,1,1,1,1,1,1,1,1],endTree:1});return 1;})()");
          await sleep(150);
        }
        ok(await ev("__pa.state()") === 'end' && /Ouch/.test(await ev("document.getElementById('pa-end-head').textContent")), 'a crash brings the end card too, with its own words');
      }
      var stray = asked.filter(function (u) { return !/^http:\/\/127\.0\.0\.1:/.test(u) && !/exitapi\.js$/.test(u); });
      ok(stray.length === 0, 'nothing fetched but exitapi.js' + (stray.length ? ' (' + stray.join(', ') + ')' : ''));
      ok(await ev("__store") === 0, 'still no storage touched');
      ok(errs.length === 0, 'nothing on the console' + (errs.length ? ' (' + errs.slice(0, 3).join(' | ') + ')' : ''));
    }

    console.log('\nthe six languages at 320x480');
    await size(320, 480);
    for (var li = 0; li < LANGS.length; li++) {
      await open(LANGS[li]);
      var hintOk = await inside('#pa-hint-text');
      await tapAt(160, 300); await sleep(200);
      var mini = await inside('#pa-get-mini') && (await spills('#pa-get-mini')).length === 0;
      await ev("__pa.end(true);1"); await sleep(600);
      var card = await inside('.pa-card'), sp2 = await spills('.pa-card');
      ok(hintOk && mini && card && sp2.length === 0 && errs.length === 0,
         LANGS[li] + ': the line, Install and the end card fit (' + (await ev("document.getElementById('pa-get').textContent")) + ')' + (sp2.length ? ' spills: ' + sp2.join(', ') : ''));
      await shot('lang-' + LANGS[li] + '-end');
    }
  } catch (e) { ok(false, 'blew up: ' + e.message); }
  finally { cdp.close(); proc.kill(); server.close(); }
  console.log('\nscreenshots in ' + SHOTS);
  if (fail) { console.log('\n' + fail + ' FAILURE(S)'); process.exit(1); }
  console.log('\nplayable checks passed');
})();
