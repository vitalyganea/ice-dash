/* ===========================================================
   perkplay.js — every creature's perk, played for real
   -----------------------------------------------------------
   perks.js proves each perk on a hand-built moment, headless. This one
   plays: real Chrome, the real page, the creature put on in the Market
   with real taps, a Freeride started from the title and steered with
   real touches (the same autopilot playtest.js uses decides WHEN to
   tap). Nothing is placed on the hill for it. A watcher on the page
   counts what happened, and each creature is held against Snowcap
   ridden the same way. A perk that never shows in a real run fails
   here even when perks.js passes: that is the "it does not seem to do
   anything" a player would feel.

     node test/perkplay.js              every creature
     node test/perkplay.js seal owl     just these (Snowcap always rides)
     RUN_MS=60000 node test/perkplay.js longer rides (default 60 s each)

   Screenshots of every ride are in $TMPDIR/icedash-perkplay.
   =========================================================== */
var http = require('http'), fs = require('fs'), path = require('path');
var cp = require('child_process'), os = require('os');
global.window = global;
eval(fs.readFileSync(path.join(__dirname, '..', 'js', 'skins.js'), 'utf8'));

var ROOT = path.join(__dirname, '..');
var SHOTS = path.join(os.tmpdir(), 'icedash-perkplay');
var PORT = 8825, DPORT = 9334;
var RUN_MS = +process.env.RUN_MS || 60000;
var W_ = 390, H_ = 844;
var fail = 0, seen = 0;
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }
function info(m) { console.log('       ' + m); }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

/* ---------------------------------------------------------- server + chrome */
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
function serve() {
  return new Promise(function (res) {
    var s = http.createServer(function (q, r) {
      var p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
      var f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('no'); return; }
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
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
  var ws = new WebSocket(url), id = 0, waits = {};
  var ready = new Promise(function (r) { ws.onopen = r; });
  ws.onmessage = function (e) { var m = JSON.parse(e.data); if (m.id && waits[m.id]) { waits[m.id](m); delete waits[m.id]; } };
  return { ready: ready, close: function () { ws.close(); },
    send: function (method, params, sid) {
      var n = ++id;
      return new Promise(function (res, rej) {
        waits[n] = function (m) { m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result); };
        ws.send(JSON.stringify({ id: n, method: method, params: params || {}, sessionId: sid }));
      });
    } };
}

/* ---------------------------------------------------------- the watcher
   Installed in the page once; reset at the start of every ride. It reads
   the world after each frame and counts only what the game itself did. */
var WATCH = "(function(){if(window.__pw)return;var S,seen,got,last,old,cur,free=0,PR=Game._consts().PR;" +
  "window.__pwReset=function(){S={frames:0,dist:0,start:null,catches:0,far:0,farMax:0,fish:0,gold:0,gates:0,gateCoins:[],gateW:[],rampW:[]," +
  " air:[],bogF:0,bogRatio:0,closes:0,saved:0,seeing:0,shrugs:0,clockGain:[],spd:[],turns:[],turnT:null,crashes:0,drifts:0," +
  /* the 1.3.4 and 1.3.8 perks: the dragon's flights, the avalanche's gain, finds, spans, glides, geysers, boulders */
  " rows:0,spanK:[],gUpMax:-1,gDownMin:2,soars:0,soarExp:0,soarCrash:0,finds:0,found:0,crevs:0,spanW:[],spansX:0,glides:0,geysers:0,gF:0,gUpF:0,throws:0,tramples:0,trampleFish:[],crashBy:{},av:[]};" +
  " seen=new WeakSet();got=new WeakSet();last=null;cur=null;old=Game.debug();window.__pwSnap='';};window.__pwReset();" +
  "window.__pwGet=function(){S.soarExpNow=S.soarExp+(cur?Math.floor(cur.maxD/8000):0);return S;};" +
  "function snap(k){if(!window.__pwSnap)window.__pwSnap=k;}" +
  "function tick(){if(window.__pwOff){if(last)last.crashed=1;requestAnimationFrame(tick);return;}var W=Game.debug(),nb=0;" +
  /* a staged moment holds him on one line (the hill itself is never moved) */
  " if(W&&window.__pinX!==undefined&&W.state==='run'){W.px=window.__pinX;W.vx=0;}" +
  " if(W&&W!==old&&W.state==='run'&&Game.isRunning()){" +
  "  if(!cur||cur.W!==W){if(cur)S.soarExp+=Math.floor(cur.maxD/8000);cur={W:W,maxD:0};}cur.maxD=Math.max(cur.maxD,W.dist);" +
  "  if(!S.start)S.start={shield:W.shield,combo:W.combo};S.frames++;if(Game._seeing())S.seeing++;" +
  "  for(var r=0;r<W.rows.length;r++)if(!seen.has(W.rows[r])){seen.add(W.rows[r]);S.rows++;}" +
  "  for(var i=0;i<W.objects.length;i++){var o=W.objects[i];" +
  "   if(!seen.has(o)){seen.add(o);if(o.t==='fish')S.fish++;if(o.t==='gold')S.gold++;if(o.bonus)nb++;" +
  "    if(o.t==='gate')S.gateW.push(o.w);if(o.t==='ramp')S.rampW.push(o.w);if(o.t==='drift')S.drifts++;" +
  "    if(o.t==='find')S.finds++;if(o.t==='geyser')S.geysers++;if(o.t==='crevasse'){S.crevs++;if(o.bw){S.spanW.push(o.bw);" +
  /* the span against what anyone would get over that opening: max(64, 0.7 of it) */
  "     for(var r2=0;r2<W.rows.length;r2++)if(Math.abs(W.rows[r2].d-o.d)<0.5){S.spanK.push(o.bw/Math.max(64,W.rows[r2].gapW*0.7));break;}}}}" +
  "   if(o.t==='geyser'&&o.d>W.dist-40&&o.d<W.dist+700){S.gF++;var gp=((W.dist*0.18+o.d*0.7)%170)/170;" +
  /* how far through its turn a geyser was still seen up, and how early seen down */
  "    if(Game._geyserUp(o)){S.gUpF++;if(gp>S.gUpMax)S.gUpMax=gp;}else if(gp<S.gDownMin)S.gDownMin=gp;}" +
  "   if((o.t==='fish'||o.t==='gold')&&o.got&&!got.has(o)){got.add(o);S.catches++;" +
  "    var q=Math.max(Math.abs(o.x-W.px),Math.abs(o.d-W.dist))/(o.r+PR);if(q>1.05)S.far++;if(q>S.farMax)S.farMax=q;}}" +
  "  if(last&&last.W===W){var adv=W.dist-last.dist;if(adv>0&&adv<60)S.dist+=adv;" +
  "   if(W.bog>0&&free>0){S.bogF++;S.bogRatio+=W.speed/free;}else if(!W.bog)free=W.speed;" +
  "   if(W.gates>last.gates)S.gateCoins.push(W.coins-last.coins);" +
  "   if(W.closes>last.closes)S.closes+=W.closes-last.closes;" +
  "   if(W.jumps>last.jumps)S.air.push(W.airSpan);" +
  "   if(W.saved>last.saved)S.saved+=W.saved-last.saved;" +
  "   if(last.ck>0&&!W.comboKeep&&W.combo>0&&W.combo>=last.combo)S.shrugs++;" +
  "   if(W.clocks>last.clocks)S.clockGain.push(W.timeT-last.timeT+1);" +
  "   if(W.soars>last.soars){S.soars+=W.soars-last.soars;snap('soar');}" +
  "   if((W.finds||0)>last.finds){S.found++;snap('find');}" +
  "   if((W.spans||0)>last.spans){S.spansX++;snap('span');}" +
  "   if((W.glides||0)>last.glides){S.glides++;snap('glide');}" +
  "   if((W.geyserThrows||0)>last.gt){S.throws++;snap('geyser');}" +
  "   if((W.tramples||0)>last.tr){S.tramples++;S.trampleFish.push(nb);snap('smash');}" +
  /* how much the avalanche gains on him for every unit he rides, once it is near its full pace
     (past 1125 m; not off the ceiling, not in deep snow, not a ring's push) */
  "   if(W.mode==='avalanche'&&W.dist>=9000&&!W.bog&&!last.bog&&W.avGap<999&&last.avGap<999&&adv>0&&adv<60){var dl=W.avGap-last.avGap;if(Math.abs(dl)<3)S.av.push(dl/adv);}" +
  /* how many frames from a tap until he is actually sliding the new way */
  "   if(W.dir!==last.dir)S.turnT={dir:W.dir,f:0};else if(S.turnT){S.turnT.f++;if(W.vx*S.turnT.dir>=0.5*0.82*W.speed){S.turns.push(S.turnT.f);S.turnT=null;}else if(S.turnT.f>60)S.turnT=null;}" +
  "   if(S.frames%30===0)S.spd.push([Math.round(W.dist),+W.speed.toFixed(3)]);}" +
  "  last={W:W,dist:W.dist,gates:W.gates,coins:W.coins,closes:W.closes,jumps:W.jumps,saved:W.saved,ck:W.comboKeep,combo:W.combo,clocks:W.clocks,timeT:W.timeT,dir:W.dir," +
  "   soars:W.soars,soarT:W.soarT,finds:W.finds||0,spans:W.spans||0,glides:W.glides||0,gt:W.geyserThrows||0,tr:W.tramples||0,bog:W.bog,avGap:W.avGap};" +
  " }else if(W&&last&&last.W===W&&W.state==='crash'&&!last.crashed){S.crashes++;last.crashed=1;" +
  /* what stopped him: a hole has no radius; anything else is found where it stood */
  "  var ca=W.crashAt,ty='other';if(ca){if(ca.r===undefined)ty='crevasse';else for(var j=0;j<W.objects.length;j++)if(W.objects[j].x===ca.x&&W.objects[j].d===ca.d){ty=W.objects[j].t;break;}}" +
  "  S.crashBy[ty]=(S.crashBy[ty]||0)+1;if(last.soarT>0)S.soarCrash++;}" +
  " requestAnimationFrame(tick);}window.__pw=1;requestAnimationFrame(tick);})();1";

/* the same prediction playtest.js taps by */
var WANT_TAP = "(function(){var W=Game.debug();if(!W||W.state!=='run')return -1;" +
  "var r=null;for(var i=0;i<W.rows.length;i++)if(W.rows[i].d>W.dist+30){r=W.rows[i];break;}" +
  "if(!r)return 0;var t=Game._chuteAt(r.d)+r.gap;" +
  "var fr=Math.max(1,Math.round((r.d-W.dist)/W.speed));" +
  "function m(d){var x=W.px,v=W.vx,tr=Game._turnRate();" +
  "for(var k=0;k<fr;k++){v+=(d*0.82*W.speed-v)*tr;x+=v;}return Math.abs(x-t);}" +
  "return m(-W.dir)<m(W.dir)-6?1:0;})()";

async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  var server = await serve();
  var profile = fs.mkdtempSync(path.join(os.tmpdir(), 'icedash-pp-'));
  var bin = process.env.CHROME || 'google-chrome';
  var proc = cp.spawn(bin, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--no-first-run',
    '--no-default-browser-check', '--remote-debugging-port=' + DPORT, '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' });
  var url;
  for (var i = 0; i < 80 && !url; i++) { try { url = (await getJSON('http://127.0.0.1:' + DPORT + '/json/version')).webSocketDebuggerUrl; } catch (e) {} if (!url) await sleep(250); }
  var cdp = CDP(url); await cdp.ready;
  var tid = (await cdp.send('Target.createTarget', { url: 'about:blank' })).targetId;
  var sid = (await cdp.send('Target.attachToTarget', { targetId: tid, flatten: true })).sessionId;
  await cdp.send('Runtime.enable', {}, sid); await cdp.send('Page.enable', {}, sid);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: W_, height: H_, deviceScaleFactor: 2, mobile: true }, sid);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 }, sid);
  /* a player who owns every creature, wearing Snowcap, sound off */
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: "try{if(!localStorage.getItem('icedash-save-v1'))localStorage.setItem('icedash-save-v1'," +
    JSON.stringify(JSON.stringify({ best: 4200, runs: 30, sfx: false, music: false, fish: 5000, gold: 10, lives: 0,
      owned: SKINS.map(function (s) { return s.id; }), equipped: 'snowcap', lang: 'en', gift: Date.now(), seenMarket: 1, courses: { firstlight: 2 } })) + ")}catch(e){}" }, sid);

  async function ev(expr) {
    var r = await cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sid);
    if (r.exceptionDetails) throw new Error(expr.slice(0, 80) + ' -> ' + r.exceptionDetails.text);
    return r.result.value;
  }
  async function shot(tag) {
    var r = await cdp.send('Page.captureScreenshot', { format: 'png' }, sid);
    fs.writeFileSync(path.join(SHOTS, tag + '.png'), Buffer.from(r.data, 'base64'));
  }
  function visible(sel) {
    return ev("(function(){var e=document.querySelector(" + JSON.stringify(sel) + ");if(!e)return false;var s=getComputedStyle(e);" +
      "if(s.display==='none'||s.visibility==='hidden')return false;var r=e.getBoundingClientRect();return r.width>1&&r.height>1;})()");
  }
  async function waitFor(sel, ms) { for (var i = 0; i < (ms || 4000) / 100; i++) { if (await visible(sel)) return true; await sleep(100); } return false; }
  async function tapAt(x, y) {
    /* the loader (26 Dec 2026) takes every tap until it is gone */
    for (var bw = 0; bw < 160 && await ev("!!document.getElementById('boot')"); bw++) await sleep(100);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x, y: y }] }, sid);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, sid);
  }
  async function click(sel, expect) {
    for (var k = 0; k < 3; k++) {
      await sleep(250);
      var b = await ev("(function(){var e=document.querySelector(" + JSON.stringify(sel) + ");if(!e)return null;e.scrollIntoView({block:'center'});" +
        "var r=e.getBoundingClientRect();return r.width>1?{x:r.left+r.width/2,y:r.top+r.height/2}:null;})()");
      if (!b) throw new Error('not clickable: ' + sel);
      await tapAt(Math.round(b.x), Math.round(b.y));
      if (!expect || await waitFor(expect, 2500)) return true;
    }
    await shot('stuck'); throw new Error(sel + ' never led to ' + expect + ' (on ' + (await ev("[].map.call(document.querySelectorAll('.screen:not(.hidden),.sheet:not(.hidden)'),function(e){return e.id;}).join()")) + ')');
  }
  async function toTitle() {
    for (var k = 0; k < 20 && !(await visible('#screen-title')); k++) {
      if (await visible('#btn-menu')) { await click('#btn-menu'); await sleep(300); }
      if (await visible('.screen:not(.hidden) [data-action="back-title"]:not(#btn-back)')) await click('.screen:not(.hidden) [data-action="back-title"]:not(#btn-back)');
      else if (await visible('.sheet:not(.hidden) [data-action="close-sheet"]')) await click('.sheet:not(.hidden) [data-action="close-sheet"]');
      else if (await visible('#screen-revive')) await click('[data-action="no-life"]');
      else if (await visible('#screen-over')) await click('#screen-over [data-action="back-title"]');
      else if (await visible('#btn-back')) await click('#btn-back');
      await sleep(300);
    }
  }
  /* put the creature on the way a player does: Market, its tile, Wear */
  async function wear(id) {
    await toTitle();
    await click('#screen-title [data-action="shop"]', '#screen-shop');
    await click('#shop-grid [data-pick="' + id + '"]', '#sheet-skin');
    if (await visible('#sheet-skin-btn')) await click('#sheet-skin-btn');
    else await click('#sheet-skin [data-action="close-sheet"]');
    await sleep(300);
    var on = await ev("JSON.parse(localStorage.getItem('icedash-save-v1')).equipped");
    if (on !== id) throw new Error('the Market did not put ' + id + ' on (' + on + ')');
    await toTitle();
  }
  /* each perk's moment (a flight, a glide, a broken boulder...) is
     photographed the first time it happens in a ride */
  var snapped = {};
  async function steer(ms, tag) {
    var t0 = Date.now();
    while (Date.now() - t0 < ms) {
      var want = await ev(WANT_TAP);
      if (want < 0) return false;
      if (want) await tapAt(W_ / 2, Math.round(H_ * 0.35));
      if (tag) {
        var k = await ev("(function(){var k=window.__pwSnap;window.__pwSnap='';return k;})()");
        if (k && !snapped[tag + k]) { snapped[tag + k] = 1; await sleep(140); await shot(tag + '-' + k); }
      }
      await sleep(30);
    }
    return true;
  }
  /* A run left from the pause menu waits on the title to be carried on,
     and the Market stays shut until it is over; so every ride ends the
     run as a player's does, in a crash: a pine put straight ahead (the
     watcher is off for it, so it is not counted against anyone). */
  async function endRun() {
    await ev("window.__pwOff=1;1");
    /* in Time Rush and Avalanche a crash does not end the run: pines are
       put in his way until the clock or the snow does */
    for (var k = 0; k < 600; k++) {
      if (await visible('#screen-over') || await visible('#screen-revive')) break;
      await ev("(function(){var W=Game.debug();if(!W||!Game.isRunning()||W.state!=='run')return 0;" +
        "W.objects=W.objects.filter(function(o){return !o.endTree||o.d>W.dist-40;});" +
        "if(W.dist>W.airTo){W.invuln=0;W.grace=0;W.shield=0;W.rushT=0;" +
        "if(!W.objects.some(function(o){return o.endTree;}))W.objects.push({t:'tree',x:W.px+W.vx*8,d:W.dist+50,r:30,rot:0,pts:[1,1,1,1,1,1,1,1,1],endTree:1});}return 1;})()");
      await sleep(150);
    }
    await ev("window.__pwOff=0;1");
  }
  /* ride for `ms`, from a button on the title (or More modes), starting
     again whenever the hill ends the run; `setup` runs once a run is up */
  async function ride(tag, ms, how) {
    how = how || {};
    await ev("__pwReset();1");
    var t0 = Date.now(), first = true, shots = 0;
    while (Date.now() - t0 < ms) {
      await toTitle();
      if (how.modes) { await click('#btn-more', '#screen-modes'); await click(how.modes, '#hud'); }
      else await click('#btn-free', '#hud');
      for (var k = 0; k < 40 && !(await ev("!!(Game.debug()&&Game.debug().state==='run')")); k++) await sleep(100);
      if (how.setup) await ev(how.setup);
      if (first) { await sleep(700); await shot(tag + '-start'); first = false; }
      var left = ms - (Date.now() - t0);
      if (shots < 1 && left > 8000) { await steer(8000, tag); await shot(tag + '-ride'); shots++; left -= 8000; }
      await steer(Math.max(0, left), tag);
    }
    var S = await ev("__pwGet()");
    S.km = S.dist / 8000;
    await endRun();
    return S;
  }

  await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/' }, sid);
  await waitFor('#screen-title', 15000);
  await sleep(800);
  await ev(WATCH);

  var want = process.argv.slice(2);
  var ids = SKINS.map(function (s) { return s.id; }).filter(function (id) { return id !== 'snowcap' && (!want.length || want.indexOf(id) >= 0); });
  function per(S, n) { return S.km > 0 ? n / S.km : 0; }
  function mean(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : 0; }
  function median(a) { if (!a.length) return 0; var b = a.slice().sort(function (x, y) { return x - y; }); return b[b.length >> 1]; }
  function f1(n) { return (+n).toFixed(1); }
  function head(S) { return f1(S.km) + ' km, ' + S.crashes + ' crash(es), ' + S.catches + ' catches'; }

  /* ---- Snowcap, the ruler every perk is held against ---- */
  console.log('\nsnowcap — no perk, ridden the same way');
  await wear('snowcap');
  var base = await ride('snowcap', RUN_MS);
  info(head(base) + '; fish ' + f1(per(base, base.fish)) + '/km, gold ' + f1(per(base, base.gold)) + '/km, close calls ' +
       f1(per(base, base.closes)) + '/km, gates ' + base.gateW.length + ', ramps ' + base.rampW.length + ', deep snow ' + base.bogF + ' frames');
  info('finds ' + base.finds + ', crevasses ' + base.crevs + ' (' + base.spanW.length + ' with a span), geysers ' + base.geysers +
       ', boulders broken ' + base.tramples + ', stopped by ' + JSON.stringify(base.crashBy));
  ok(base.start && base.start.shield === 0 && base.start.combo === 0 && base.far === 0, 'no bubble, no combo, no catch beyond his reach (' + JSON.stringify(base.start) + ', ' + base.far + ' far, furthest ' + f1(base.farMax) + 'x)');
  console.log('\nsnowcap — the same, three times as long, for what is rare on a hill');
  var baseLong = await ride('snowcap-long', RUN_MS * 3);
  info(head(baseLong) + '; gold ' + baseLong.gold + ' in ' + baseLong.rows + ' rows, finds ' + baseLong.finds + ', spans ' + baseLong.spanW.length + ', geysers ' + baseLong.geysers);
  var baseGlacier = null, baseRush = null, baseDaily = null, baseAv = null;

  function speedAgainst(S) {                       // his pace over Snowcap's at the same distance
    var r = []; S.spd.forEach(function (p) {
      if (p[0] < 4000) return;                     // the opening pace is the same for all
      var best = null; base.spd.forEach(function (q) { if (!best || Math.abs(q[0] - p[0]) < Math.abs(best[0] - p[0])) best = q; });
      if (best && Math.abs(best[0] - p[0]) < 400) r.push(p[1] / best[1]);
    }); return r.length ? mean(r) : null;
  }
  async function daily(id) {
    await wear(id);
    await toTitle();
    var f0 = await ev("JSON.parse(localStorage.getItem('icedash-save-v1')).fish");
    await ev("(function(){var s=JSON.parse(localStorage.getItem('icedash-save-v1'));delete s.daily;s.dailyStreak=0;localStorage.setItem('icedash-save-v1',JSON.stringify(s));})();1");
    await cdp.send('Page.reload', {}, sid); await waitFor('#screen-title', 15000); await sleep(600); await ev(WATCH);
    f0 = await ev("JSON.parse(localStorage.getItem('icedash-save-v1')).fish");
    await click('#btn-more', '#screen-modes'); await click('#btn-daily', '#hud');
    await sleep(600);
    /* riding the whole line would take minutes: it is crossed for him, as playtest.js does */
    await ev("(function(){var W=Game.debug();W.state='finish';W.endT=0;})();1");
    await waitFor('#screen-over', 8000); await sleep(500);
    await shot(id + '-daily-results');
    var o = await ev("({fish:JSON.parse(localStorage.getItem('icedash-save-v1')).fish,stars:(JSON.parse(localStorage.getItem('icedash-save-v1')).daily||{}).stars||0," +
                     "detail:document.getElementById('over-earned').textContent," +
    /* what else the run paid on the same screen (a new story in the album, a task done) */
                     "others:[].reduce.call(document.querySelectorAll('#over-won .won-row'),function(a,e){var m=e.textContent.match(/\\+\\s*(\\d+)/);return a+(m?+m[1]:0);},0)})");
    o.gain = o.fish - f0 - o.others;
    return o;
  }

  for (var n = 0; n < ids.length; n++) {
    var id = ids[n], sk = SKIN_BY_ID[id], P = sk.perk;
    console.log('\n' + id + ' — ' + sk.perkText);
    await wear(id);
    var S = await ride(id, RUN_MS * (P.findRate || P.goldRate ? 3 : 1));
    for (var again = 0; P.spanWide && !S.spanK.length && again < 3; again++) {      // half the crevasses have a span: ride on till he meets one
      var S2 = await ride(id + '-more' + again, RUN_MS); S2.spanK.forEach(function (k) { S.spanK.push(k); }); S2.spanW.forEach(function (k) { S.spanW.push(k); }); S.spansX += S2.spansX;
    }
    info(head(S) + ', stopped by ' + JSON.stringify(S.crashBy));
    var any = false;
    if (P.startShield) {
      any = true;
      ok(S.start && S.start.shield === 1, 'the ride opens with the bubble on, where a player sees it');
      ok(S.saved >= 1 || S.crashes === 0, 'and it takes a crash (' + S.saved + ' saved)' + (S.saved ? '' : ' — not hit in this ride'));
    }
    if (P.reach) {
      any = true;
      ok(S.far > 0, S.far + ' of ' + S.catches + ' catches were out of Snowcap\'s reach (furthest ' + f1(S.farMax) + 'x)');
    }
    if (P.comboKeep) {
      any = true;
      ok(S.shrugs > 0, 'missed fish shrugged off without losing the run of catches: ' + S.shrugs + ' time(s)');
    }
    if (P.goldRate) {
      any = true; var g = S.gold / Math.max(1, S.rows), gb = baseLong.gold / Math.max(1, baseLong.rows);
      ok(S.gold > 0 && g >= gb * 1.8, 'golden fish: one in ' + Math.round(1 / Math.max(g, 1e-9)) + ' rows for him, one in ' +
         Math.round(1 / Math.max(gb, 1e-9)) + ' for Snowcap (' + S.gold + ' in ' + S.rows + ' rows, ' + baseLong.gold + ' in ' + baseLong.rows + ')');
    }
    if (P.shoal) {
      any = true; var fi = per(S, S.fish), fb = per(base, base.fish);
      ok(fi >= fb * 1.25, 'fish on the hill: ' + f1(fi) + '/km against Snowcap\'s ' + f1(fb) + '/km');
    }
    if (P.bogImmune) {
      any = true;
      var sr = S.bogF ? S.bogRatio / S.bogF : null, br = base.bogF ? base.bogRatio / base.bogF : null;
      ok(S.bogF > 0, 'he rode into deep snow (' + S.bogF + ' frames; ' + S.drifts + ' patches on his hill, Snowcap ' + base.drifts + ')' + (S.bogF ? '' : ' — never met in this ride: a perk a player may never see'));
      if (sr !== null) ok(sr > 0.95 && (br === null || br < 0.9), 'and kept his pace in it: ' + Math.round(sr * 100) + '% of full speed' + (br !== null ? ', Snowcap ' + Math.round(br * 100) + '%' : ''));
    }
    if (P.slowRamp) {
      any = true; var sa = speedAgainst(S);
      ok(sa !== null && sa < 0.97, sa === null ? 'never got far enough down the hill for the pace to differ' :
         'down the hill he runs at ' + Math.round(sa * 100) + '% of Snowcap\'s pace at the same distance');
    }
    if (P.closeBonus) {
      any = true; var c = per(S, S.closes), cb = per(base, base.closes);
      if (!S.closes && !base.closes) info('--  no close calls for either: this rider keeps to the middle of every opening (perks.js proves the perk)');
      else if (!S.closes) info('--  no close call for her in this ride (Snowcap ' + base.closes + '); staged below');
      else ok(c >= cb * 1.2, 'close calls: ' + f1(c) + '/km against Snowcap\'s ' + f1(cb) + '/km');
    }
    if (P.foresight) {
      any = true;
      ok(S.seeing / S.frames > 0.95, 'the line to the opening was up ' + Math.round(100 * S.seeing / S.frames) + '% of the ride (Snowcap ' +
         Math.round(100 * base.seeing / Math.max(1, base.frames)) + '%)');
    }
    if (P.gateBonus) {
      any = true;
      var gw = mean(S.gateW), gwb = mean(base.gateW);
      ok(S.gateW.length && base.gateW.length && gw / gwb > 1.4, 'crystal rings ' + f1(gw) + ' wide against ' + f1(gwb) + ' (' + S.gateW.length + ' met)');
      ok(S.gateCoins.length && median(S.gateCoins) >= 6, 'and a ring pays ' + median(S.gateCoins) + ' fish (Snowcap ' + median(base.gateCoins) + ')' +
         (S.gateCoins.length ? '' : ' — no ring taken'));
    }
    if (P.rampWide) {
      any = true; var rw = mean(S.rampW), rb = mean(base.rampW);
      ok(S.rampW.length && base.rampW.length && rw / rb > 1.4, 'crevasse ramps ' + f1(rw) + ' wide against ' + f1(rb) + ' (' + S.rampW.length + ' met)');
    }
    if (P.rampBoost) {
      any = true; var ai = mean(S.air), ab = mean(base.air);
      ok(S.air.length > 0 && (!base.air.length || ai / ab > 1.5), 'air off a ramp: ' + Math.round(ai) + ' against ' + Math.round(ab) + ' (' + S.air.length + ' jumps)');
    }
    if (P.comboStart) {
      any = true;
      ok(S.start && S.start.combo === 10, 'the ride opens with the combo at x2 (' + (S.start && S.start.combo) + ')');
    }
    if (P.grip) {
      any = true;
      if (!baseGlacier) { await wear('snowcap'); baseGlacier = await ride('snowcap-glacier', 20000, { setup: 'Game.debug().biome=3;1' }); await wear(id); }
      var G = await ride(id + '-glacier', 20000, { setup: 'Game.debug().biome=3;1' });
      ok(mean(G.turns) < mean(baseGlacier.turns) * 0.8, 'on the Glacier a tap has him sliding the new way in ' + f1(mean(G.turns)) + ' frames, Snowcap ' + f1(mean(baseGlacier.turns)));
    }
    if (P.clockGain) {
      any = true;
      if (!baseRush) { await wear('snowcap'); baseRush = await ride('snowcap-rush', 40000, { modes: '#btn-rush' }); await wear(id); }
      var R = await ride(id + '-rush', 40000, { modes: '#btn-rush' });
      ok(R.clockGain.length > 0 && mean(R.clockGain) > mean(baseRush.clockGain) + 40,
         'in Time Rush a time bubble gives ' + f1(mean(R.clockGain) / 60) + ' s (Snowcap ' + f1(mean(baseRush.clockGain) / 60) + ' s, ' + R.clockGain.length + ' caught)');
    }
    if (P.dailyStar) {
      any = true;
      if (!baseDaily) baseDaily = await daily('snowcap');
      var D = await daily(id);
      ok(D.gain - baseDaily.gain === 25 * D.stars && D.stars > 0 && D.detail.indexOf(String(25 * D.stars)) >= 0,
         'the Daily Line\'s ' + D.stars + ' star(s) pay ' + D.gain + ' fish, Snowcap ' + baseDaily.gain + ', and the results say so ("' + D.detail + '")' +
         (D.others || baseDaily.others ? ' (besides ' + D.others + ' and ' + baseDaily.others + ' for a story or a task on the same screen)' : ''));
    }
    if (P.soar) {
      any = true;
      ok(S.soars > 0 && S.soars <= S.soarExpNow && S.soars >= Math.ceil(S.soarExpNow * 0.6),
         'he took off ' + S.soars + ' time(s) in ' + f1(S.km) + ' km, at ' + S.soarExpNow + ' kilometre mark(s) (one in the air already is let pass)');
      ok(S.soarCrash === 0, 'and nothing caught him in the air (' + S.soarCrash + ')');
    }
    if (P.avSlow) {
      any = true;
      if (!baseAv) { await wear('snowcap'); baseAv = await ride('snowcap-avalanche', RUN_MS * 2, { modes: '#btn-av' }); await wear(id); }
      var A = await ride(id + '-avalanche', RUN_MS * 2, { modes: '#btn-av' });
      var ga = -mean(A.av) * 1000, gab = -mean(baseAv.av) * 1000;
      info('Avalanche: ' + head(A) + '; Snowcap ' + head(baseAv));
      ok(A.av.length >= 120 && baseAv.av.length >= 120 && ga > 0 && ga < gab * 0.5,
         'past 1125 m the snow gains ' + Math.round(ga) + ' m on him for every km he rides, ' + Math.round(gab) + ' m on Snowcap (' +
         A.av.length + ' and ' + baseAv.av.length + ' frames at full pace)');
    }
    if (P.findRate) {
      any = true;
      /* one in 80 rows for anyone, one in 40 for her: too rare for three
         minutes to weigh the two (perks.js does, over a long hill); here a
         player's ride has to turn them up and let her break them open */
      ok(S.finds > 0 && S.found > 0, 'ice cubes with something frozen inside: ' + S.finds + ' in ' + S.rows + ' rows for her, ' + S.found +
         ' broken open (Snowcap ' + baseLong.finds + ' in ' + baseLong.rows + ' rows)');
    }
    if (P.geyserLong) {
      any = true;
      /* a geyser is up for the first part of its turn: 54 of 170 for anyone,
         twice that for her. Seen in a ride: how late in its turn it was still up */
      if (S.gUpMax < 0 || baseLong.gUpMax < 0) info('--  no geyser seen up in this ride (' + S.geysers + ' geysers, Snowcap ' + baseLong.geysers + '); staged below');
      else ok(S.gUpMax > 0.45 && baseLong.gUpMax < 0.33, 'a geyser stayed up until ' + Math.round(S.gUpMax * 100) + '% of its turn for her, ' +
         Math.round(baseLong.gUpMax * 100) + '% for Snowcap (' + S.geysers + ' and ' + baseLong.geysers + ' geysers)');
      info('thrown by a geyser ' + S.throws + ' time(s), Snowcap ' + baseLong.throws + ' (this rider steers round them; the moment is staged below)');
    }
    if (P.glide) {
      any = true;
      ok(!S.crashBy.crevasse, 'never fell into a crevasse: ' + S.crevs + ' on his hill, ' + S.glides + ' glided over (Snowcap fell into ' +
         (base.crashBy.crevasse || 0) + ' of ' + base.crevs + ')');
    }
    if (P.spanWide) {
      any = true;
      var allK = base.spanK.concat(baseLong.spanK);
      function near(a, k) { return a.length && a.every(function (x) { return Math.abs(x - k) < 0.02; }); }
      ok(near(S.spanK, 1.7) && near(allK, 1), 'every span of ice he met was 1.7 times what anyone gets over that opening (' +
         S.spanK.map(function (k) { return k.toFixed(2); }).join(', ') + '; ' + S.spanW.map(function (w) { return Math.round(w); }).join(', ') +
         ' wide); Snowcap\'s ' + allK.length + ' all 1.00; ' + S.spansX + ' crossed on them');
    }
    if (P.smash) {
      any = true;
      ok(!S.crashBy.rock, 'no boulder stopped him: ' + S.tramples + ' broken (Snowcap was stopped by ' + (base.crashBy.rock || 0) + ')');
      if (S.tramples) ok(S.trampleFish.every(function (n) { return n >= 1; }), 'and every one threw out fish: ' + S.trampleFish.join(', '));
    }
    ok(any, 'its perk was looked for');
    seen++;
  }

  /* ---- staged on the real page: the moments this rider seldom meets ----
     The autopilot aims at every opening, so it hardly ever leaves a span,
     runs into a boulder or brushes a geyser. Here, in a real Freeride on
     the real page, the one thing is put on his line and he is held to it
     (the rest of the hill just ahead is cleared); Snowcap meets the very
     same moment. */
  async function stage(id, tag, put) {
    if (want.length && want.indexOf(id) < 0 && id !== 'snowcap') return null;
    await wear(id); await toTitle(); await click('#btn-free', '#hud');
    for (var k = 0; k < 40 && !(await ev("!!(Game.debug()&&Game.debug().state==='run')")); k++) await sleep(100);
    await sleep(1500);
    var READ = "(function(){var W=Game.debug();return {state:W.state,glides:W.glides||0,tr:W.tramples||0,gt:W.geyserThrows||0,closes:W.closes," +
               "thrown:W.objects.filter(function(o){return o.bonus;}).length};})()";
    var b = await ev("(function(){var W=Game.debug(),rel=Math.max(-50,Math.min(50,W.px-Game._chuteAt(W.dist)));" +
      "window.__pinX=W.px;W.invuln=0;W.grace=0;" +
      "W.objects=W.objects.filter(function(o){return o.d<W.dist-80||o.d>W.dist+1000;});" +
      "var x0=W.px;" + put + ";return 1;})()");
    var before = await ev(READ), r = before, shotTaken = false, t0 = Date.now();
    while (Date.now() - t0 < 1600) {
      r = await ev(READ);
      if (!shotTaken && (r.glides > before.glides || r.tr > before.tr || r.gt > before.gt || r.closes > before.closes || r.state !== 'run')) {
        await sleep(110); await shot('staged-' + tag); shotTaken = true;
      }
      if (r.state !== 'run') break;
      await sleep(40);
    }
    if (!shotTaken) await shot('staged-' + tag);
    await ev("delete window.__pinX;1");
    await endRun();
    return { alive: r.state === 'run', closes: r.closes - before.closes, glides: r.glides - before.glides, tr: r.tr - before.tr, gt: r.gt - before.gt, thrown: r.thrown - before.thrown };
  }
  var HOLE = "var d=W.dist+120;W.objects.push({t:'crevasse',x:Game._chuteAt(d),d:d,span:150,passed:false})";
  var ROCK = "var d=W.dist+120;W.objects.push({t:'rock',x:x0,d:d,r:32,rot:1,pts:[0.9,1,0.95,1.05,0.9,1,1.1,0.95,1]})";
  /* a geyser that, as he reaches it, is in the part of its turn that is
     down for anyone else and still up for her (the phase goes by distance) */
  var SPRING = "var d=0;for(var c=Math.round(W.dist)+140;c<W.dist+600&&!d;c++){var lo=(((c-45)*0.18+c*0.7)%170)/170,hi=(((c+45)*0.18+c*0.7)%170)/170;" +
               "if(lo>0.36&&hi<0.6&&hi>lo)d=c;}W.objects.push({t:'geyser',x:x0,d:d,r:42,ph:0})";
  var PRk = await ev("Game._consts().PR");
  /* a boulder just off his line, a pass a little wider than a close call for anyone (18 off its edge) */
  var BESIDE = "var d=W.dist+120,r=30;W.objects.push({t:'rock',x:x0+r*0.82+" + PRk + "*0.78+18,d:d,r:r,rot:0,pts:[1,1,1,1,1,1,1,1,1]})";
  console.log('\nstaged on the real page');
  var st;
  if ((st = await stage('raven', 'raven-crevasse', HOLE))) {
    var sts = await stage('snowcap', 'snowcap-crevasse', HOLE);
    ok(st.alive && st.glides === 1 && !sts.alive, 'raven: a crevasse with no ramp and no span right in front of him — he glides over (' +
       st.glides + '), Snowcap falls in');
  }
  if ((st = await stage('mammoth', 'mammoth-boulder', ROCK))) {
    var stb = await stage('snowcap', 'snowcap-boulder', ROCK);
    ok(st.alive && st.tr === 1 && !stb.alive, 'mammoth: a boulder straight in his way breaks under him; the same one stops Snowcap');
    ok(st.thrown >= 1 && st.thrown <= 3, 'and it throws out fish: ' + st.thrown);
  }
  if ((st = await stage('leopard', 'leopard-close', BESIDE))) {
    var stl = await stage('snowcap', 'snowcap-close', BESIDE);
    ok(st.alive && st.closes === 1 && stl.alive && stl.closes === 0, 'leopard: a boulder passed a little wide is a close call for her (' + st.closes +
       '), not for Snowcap (' + stl.closes + ')');
  }
  if ((st = await stage('monkey', 'monkey-geyser', SPRING))) {
    var stg = await stage('snowcap', 'snowcap-geyser', SPRING);
    ok(st.alive && st.gt === 1 && stg.alive && stg.gt === 0, 'monkey: a geyser just past its burst still throws her; Snowcap rides over it');
  }

  /* ---- a skin worn over a creature is only paint: the perk stays ---- */
  console.log('\nskins — each worn over its creature, the perk the same');
  await ev("(function(){var s=JSON.parse(localStorage.getItem('icedash-save-v1'));s.alts={own:" + JSON.stringify(ALT_SKINS.map(function (a) { return a.id; })) +
           ",on:" + JSON.stringify(ALT_SKINS.reduce(function (m, a) { m[a.of] = a.id; return m; }, {})) + "};" +
           "localStorage.setItem('icedash-save-v1',JSON.stringify(s));})();1");
  await cdp.send('Page.reload', {}, sid); await waitFor('#screen-title', 15000); await sleep(800); await ev(WATCH);
  var altBad = [], altN = 0;
  for (var an = 0; an < ALT_SKINS.length; an++) {
    var AL = ALT_SKINS[an];
    if (want.length && want.indexOf(AL.of) < 0) continue;
    altN++;
    await wear(AL.of); await toTitle(); await click('#btn-free', '#hud');
    for (var k2 = 0; k2 < 40 && !(await ev("!!(Game.debug()&&Game.debug().state==='run')")); k2++) await sleep(100);
    await sleep(600);
    var got2 = await ev("({perk:JSON.stringify(Game._perk()),look:Game._look()})");
    var wantP = JSON.stringify(SKIN_BY_ID[AL.of].perk || {});
    if (got2.look !== AL.id || got2.perk !== wantP) altBad.push(AL.of + ' in ' + AL.id + ': ' + got2.look + ' ' + got2.perk);
    if (an % 6 === 0) await shot('skin-' + AL.id);
    await endRun();
  }
  ok(!altBad.length, 'every creature riding in its skin rides with its own perk' + (altBad.length ? ' — ' + altBad.join('; ') : ' (' + altN + ')'));

  console.log('\nscreenshots in ' + SHOTS);
  cdp.close(); proc.kill(); server.close();
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  console.log('\n' + (fail ? fail + ' FAILURE(S)' : 'every perk showed in real play (' + seen + ' creatures)'));
  process.exit(fail ? 1 : 0);
}
main().catch(function (e) { console.error('blew up: ' + (e.stack || e)); process.exit(2); });
