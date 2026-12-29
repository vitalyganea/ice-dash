/* ===========================================================
   test/newplayer.js — the first start of someone who just installed it
   -----------------------------------------------------------
   Asked for by the owner (11 Dec 2026): "trebuie de facut test pentru
   jucatorii noi care descarca jocul, daca vad tutorialul, daca il pot
   trece linistit". Real Chrome, the app's own page (native.js in, the
   phone's plugins stood in for), NO save at all and the phone's language
   as the only hint, like a fresh install. For every case:
     - the tutorial comes first (27 Dec 2026; Snowcap's comic before it until then),
       in the phone's language, and Snowcap's comic right after it; taps
       carry it through to the "you are ready" card;
     - nothing else comes up over the comic or the tutorial (no sheet, no
       update notice, no event, no gift, no ad);
     - the tutorial holds the hill until the first tap, its words are in
       the language (no raw keys) and inside its card;
     - a player taps the way a person does (late, early, or not at all
       once the first two taps are given) and still reaches "you are
       ready" without losing a life or seeing a crash screen;
     - the card leads into First Light; riding it to the end gives the
       results and then the title, with its buttons on screen;
     - after the first friend's tour and First Light, the medallions' first
       part waits in the Market's free chest; opened, the hand shows the way
       to the medallions without coming up over the gift's window or the
       first friend's, and is gone for good after Got it (the owner, 21 Dec
       2026: "sa nu aiba conflicte cu tutorialul pentru medalion");
     - with the phone's clock past 20 Jan 2027 (after: days on from now)
       the chest gives an ordinary prize and no hand comes: the medallions'
       tour was for 30 days only;
     - not one script error on the console, start to finish.
   Run: node test/newplayer.js            (every case, ~15 min)
        node test/newplayer.js ro         (only the cases in that language)
   =========================================================== */
var http = require('http'), fs = require('fs'), path = require('path');
var cp = require('child_process'), os = require('os');
var ROOT = path.join(__dirname, '..');
var PORT = +(process.env.PORT || 8211), DPORT = +(process.env.DPORT || 9261);
var SHOTS = path.join(__dirname, 'out', 'newplayer');
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
var fail = 0;
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }

/* a phone, its language, its kind of player */
var CASES = [
  { plat: 'android', lang: 'en', w: 390, h: 844, dpr: 3, who: 'attentive' },
  { plat: 'android', lang: 'ro', w: 390, h: 844, dpr: 3, who: 'attentive' },
  { plat: 'android', lang: 'ru', w: 390, h: 844, dpr: 3, who: 'late' },
  { plat: 'android', lang: 'de', w: 360, h: 640, dpr: 2, who: 'attentive' },
  { plat: 'android', lang: 'es', w: 412, h: 915, dpr: 2.6, who: 'jittery' },
  { plat: 'android', lang: 'pt', w: 390, h: 844, dpr: 3, who: 'attentive' },
  { plat: 'ios', lang: 'en', w: 402, h: 874, dpr: 3, who: 'attentive' },
  { plat: 'ios', lang: 'ro', w: 375, h: 667, dpr: 2, who: 'still' },
  { plat: 'ios', lang: 'ru', w: 820, h: 1180, dpr: 2, who: 'attentive' },
  { plat: 'android', lang: 'en', w: 844, h: 390, dpr: 3, who: 'late' },
  { plat: 'android', lang: 'ro', w: 390, h: 844, dpr: 3, who: 'attentive', after: 40 }
];
var LOCALE = { en: 'en-US', ro: 'ro-RO', ru: 'ru-RU', de: 'de-DE', es: 'es-ES', pt: 'pt-BR' };

/* the phone's plugins, as little as the game needs to run as the app */
function stub(plat) {
  return "(function(){var L={};function on(n,f){(L[n]=L[n]||[]).push(f);return {remove:function(){return Promise.resolve();}};}" +
    "window.__fire=function(n,d){(L[n]||[]).forEach(function(f){f(d||{});});};" +
    "window.__ads={shown:0};" +
    "window.Capacitor={isNativePlatform:function(){return true;},getPlatform:function(){return '" + plat + "';},Plugins:{" +
    "App:{addListener:on,exitApp:function(){},getInfo:function(){return Promise.resolve({version:'1.3.12'});}}," +
    "AdMob:{requestConsentInfo:function(){return Promise.resolve({status:'OBTAINED',canRequestAds:true});}," +
    " showConsentForm:function(){return Promise.resolve({status:'OBTAINED',canRequestAds:true});}," +
    " initialize:function(){return Promise.resolve();}," +
    " trackingAuthorizationStatus:function(){return Promise.resolve({status:'denied'});}," +
    " prepareRewardVideoAd:function(){return Promise.resolve({});}," +
    " showRewardVideoAd:function(){__ads.shown++;return Promise.resolve({type:'',amount:1});},addListener:on}" +
    "}};" +
    /* the store's answer to "is there a newer version": none */
    "var F0=window.fetch;window.fetch=function(u){u=String(u);" +
    "if(u.indexOf('version.json')>=0)return Promise.resolve({ok:true,json:function(){return Promise.resolve({android:{version:'1.3.12'},ios:{version:'1.3.12'},notes:{}});}});" +
    "if(u.indexOf('itunes.apple.com')>=0)return Promise.resolve({ok:true,json:function(){return Promise.resolve({resultCount:1,results:[{bundleId:'com.veetalea.icedash',version:'1.3.12'}]});}});" +
    "if(/^https?:\\/\\//.test(u)&&u.indexOf('127.0.0.1')<0)return Promise.reject(new TypeError('offline'));" +
    "return F0.apply(this,arguments);};})();";
}
function langOf(code) {
  return "Object.defineProperty(navigator,'language',{get:function(){return '" + code + "';}});" +
         "Object.defineProperty(navigator,'languages',{get:function(){return ['" + code + "'];}});";
}

/* ---- server: the game, and the app's page as build-android.sh writes it */
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp',
             '.json': 'application/json', '.jpg': 'image/jpeg' };
function serve() {
  return new Promise(function (res) {
    var s = http.createServer(function (q, r) {
      var p = decodeURIComponent(q.url.split('?')[0]);
      if (p === '/' || p === '/app.html') {
        var html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
          .replace('<script src="js/i18n.js"></script>', '<script src="js/native.js"></script>\n<script src="js/i18n.js"></script>');
        r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); return;
      }
      var f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('no'); return; }
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(r);
    });
    s.listen(PORT, function () { res(s); });
  });
}
function chrome(profile) {
  return cp.spawn(process.env.CHROME || 'google-chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
    '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + DPORT, '--user-data-dir=' + profile, 'about:blank'],
    { stdio: 'ignore', detached: true });
}
function getJSON(url) {
  return new Promise(function (res, rej) {
    http.get(url, function (r) { var b = ''; r.on('data', function (c) { b += c; });
      r.on('end', function () { try { res(JSON.parse(b)); } catch (e) { rej(e); } }); }).on('error', rej);
  });
}
function CDP(url) {
  var ws = new WebSocket(url), id = 0, waits = {}, listeners = [];
  var ready = new Promise(function (r) { ws.onopen = r; });
  ws.onmessage = function (e) {
    var m = JSON.parse(e.data);
    if (m.id && waits[m.id]) { waits[m.id](m); delete waits[m.id]; }
    else if (m.method) listeners.forEach(function (f) { f(m); });
  };
  return { ready: ready, on: function (f) { listeners.push(f); }, close: function () { ws.close(); },
    send: function (method, params, sessionId) {
      var n = ++id;
      return new Promise(function (res, rej) {
        waits[n] = function (m) { m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result); };
        ws.send(JSON.stringify({ id: n, method: method, params: params || {}, sessionId: sessionId }));
      });
    } };
}

async function play(cdp, C) {
  var tag = C.plat + '-' + C.lang + '-' + C.w + 'x' + C.h + '-' + C.who + (C.after ? '-after' + C.after + 'd' : '');
  console.log('\n# ' + tag);
  var t = await cdp.send('Target.createTarget', { url: 'about:blank' });
  var sid = (await cdp.send('Target.attachToTarget', { targetId: t.targetId, flatten: true })).sessionId;
  var errs = [];
  cdp.on(function (m) {
    if (m.sessionId !== sid) return;
    if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push(m.params.args.map(function (a) { return a.value || a.description; }).join(' '));
  });
  await cdp.send('Runtime.enable', {}, sid);
  await cdp.send('Page.enable', {}, sid);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: C.w, height: C.h, deviceScaleFactor: C.dpr, mobile: true }, sid);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, sid);
  /* a fresh install: nothing left from the case before (the same origin) */
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: (C.after ? "(function(){var n=Date.now.bind(Date),o=" + C.after * 864e5 + ";Date.now=function(){return n()+o;};})();" : '') + "try{if(!sessionStorage.getItem('__np')){localStorage.clear();sessionStorage.setItem('__np','1');}}catch(e){}" + langOf(LOCALE[C.lang]) + stub(C.plat) }, sid);
  await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/app.html' }, sid);

  async function ev(x) {
    var r = await cdp.send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }, sid);
    if (r.exceptionDetails) throw new Error(x.slice(0, 80) + ' -> ' + r.exceptionDetails.text);
    return r.result.value;
  }
  async function visible(sel) {
    return ev("(function(){var e=document.querySelector(" + JSON.stringify(sel) + ");if(!e)return false;" +
      "var s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||e.closest('.hidden'))return false;" +
      "var r=e.getBoundingClientRect();return r.width>0&&r.height>0;})()");
  }
  async function waitFor(sel, ms) { for (var i = 0; i < ms / 100; i++) { if (await visible(sel)) return true; await sleep(100); } return false; }
  async function tapAt(x, y) {
    /* the loader (26 Dec 2026) takes every tap until it is gone */
    for (var bw = 0; bw < 160 && await ev("!!document.getElementById('boot')"); bw++) await sleep(100);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x, y: y }] }, sid);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, sid);
  }
  async function tapEl(sel) {
    var b = await ev("(function(){var e=document.querySelector(" + JSON.stringify(sel) + ");if(!e)return null;var r=e.getBoundingClientRect();" +
      "if(r.width<1||r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)return null;return {x:(r.left+r.right)/2,y:(r.top+r.bottom)/2};})()");
    if (!b) return false;
    await tapAt(Math.round(b.x), Math.round(b.y)); return true;
  }
  async function shot(name) {
    var r = await cdp.send('Page.captureScreenshot', { format: 'png' }, sid);
    fs.writeFileSync(path.join(SHOTS, tag + '-' + name + '.png'), Buffer.from(r.data, 'base64'));
  }
  var anySheet = "Array.prototype.map.call(document.querySelectorAll('.sheet:not(.hidden)'),function(s){return s.id;}).join(',')";
  var rawKey = /\b(tut|comic|ev|upd|btn|mode)\.[a-z]/;

  /* 1. the hill first (27 Dec 2026): the tutorial, in the phone's language, no comic before it */
  ok(await waitFor('#tut-card', 10000), tag + ': a new player is on the hill first, in the tutorial');
  ok(!(await visible('#screen-comic')), '  with no comic before it');
  ok(await ev("getLang()") === C.lang, '  in the phone\x27s language (' + await ev("getLang()") + ')');

  /* 2. the tutorial holds still until the first tap, in the language, inside its card */
  var txt = await ev("document.getElementById('tut-text').textContent");
  ok(txt.length > 3 && !rawKey.test(txt), '  its first words are words ("' + txt + '")');
  var fits = await ev("(function(){var c=document.getElementById('tut-card'),r=c.getBoundingClientRect(),p=document.getElementById('tut-text');" +
    "return r.left>=0&&r.right<=innerWidth+0.5&&r.top>=0&&r.bottom<=innerHeight+0.5&&p.scrollWidth<=p.clientWidth+1;})()");
  ok(fits, '  and they sit inside the card, on screen');
  var lives0 = await ev("JSON.parse(localStorage.getItem('icedash-save-v1')||'{}').lives");
  var d0 = await ev("Game.debug()?Game.debug().dist:-1");
  await sleep(1500);
  ok(await ev("Game.debug()?Game.debug().dist:-1") === d0, '  the hill holds still until the first tap');
  await shot('2-tutorial');
  await tapAt(Math.round(C.w / 2), Math.round(C.h * 0.4));

  /* 3. ride it as a person: tap when asked, after a person's reaction */
  var asked = 0, extra = 0, overTut = '', crashed = false, done = false, t0 = Date.now();
  while (Date.now() - t0 < 240000) {
    if (await visible('#screen-comic') || await visible('#screen-tutdone')) { done = true; break; }
    if (await visible('#screen-over')) { crashed = true; break; }
    overTut = overTut || await ev(anySheet);
    var want = await ev("!document.getElementById('tut-tap').classList.contains('hidden')");
    if (want && (C.who !== 'still' || asked < 2)) {
      var react = C.who === 'late' ? 650 + Math.random() * 500 : C.who === 'jittery' ? 120 + Math.random() * 150 : 280 + Math.random() * 300;
      await sleep(react);
      await tapAt(Math.round(C.w / 2), Math.round(C.h * 0.4)); asked++;
      await sleep(350);
    } else {
      if (C.who === 'jittery' && Math.random() < 0.04) { await tapAt(Math.round(C.w * 0.3), Math.round(C.h * 0.5)); extra++; }
      await sleep(90);
    }
  }
  var secs = Math.round((Date.now() - t0) / 1000);
  ok(done && !crashed, '  the tutorial is finished, no crash screen (' + asked + ' asked taps, ' + extra + ' stray, ' + secs + ' s)');
  ok(!overTut, '  nothing came up over the tutorial (' + (overTut || 'none') + ')');
  /* 3b. Snowcap's comic once the tutorial is over, then the "you are ready" card */
  ok(await waitFor('#screen-comic', 6000), '  then Snowcap\x27s comic');
  await shot('1-comic');
  var pages = 0, overComic = '';
  for (var k = 0; k < 14 && !(await visible('#screen-tutdone')); k++) {
    var words = await ev("Array.prototype.map.call(document.querySelectorAll('#comic-panels .comic-cap'),function(e){return e.textContent;}).join(' | ')+' '+document.getElementById('comic-next').textContent");
    if (rawKey.test(words)) ok(false, '  a caption is a raw key: ' + words.slice(0, 120));
    overComic = overComic || await ev(anySheet);
    await sleep(350 + Math.random() * 400);                  // reading
    if (!(await tapEl('#comic-next'))) break;
    pages++;
  }
  ok(await waitFor('#screen-tutdone', 8000), '  the comic\x27s last button goes to the "you are ready" card (' + pages + ' taps)');
  ok(!overComic, '  nothing came up over the comic (' + (overComic || 'none') + ')');
  var sv = await ev("JSON.parse(localStorage.getItem('icedash-save-v1')||'{}')");
  ok(sv.tutDone === true, '  the save knows it is done');
  var pageNow = await ev("Date.now()");
  ok(sv.since > pageNow - 900000 && sv.since <= pageNow, '  and keeps the moment he first played (' + new Date(sv.since).toISOString() + ')');
  ok(sv.totTaps >= asked - 1, '  and counts the taps that turned him (' + sv.totTaps + ')');
  ok((sv.lives || 0) === (lives0 || 0), '  and no life was spent on it (' + lives0 + ' -> ' + sv.lives + ')');
  var ready = await ev("document.getElementById('screen-tutdone').innerText");
  ok(!rawKey.test(ready) && ready.length > 10, '  the "you are ready" card is in words');
  await shot('3-ready');

  /* 4. The first friend (1.3.19): the ready card's button opens the
     Market, and the hand leads, one tap in its ring at a time, to the
     pika, Take, his explorer skin, then Let's ride, which rides First Light */
  ok(await tapEl('#tutdone-go') && await waitFor('#screen-shop', 5000), '  its button opens the Market for the first friend');
  var handSay = "(function(){var o=document.getElementById('med-tour');return o&&!o.classList.contains('hidden')?o.querySelector('.mt-text').textContent:'';})()";
  var said = [];
  for (var hs = 0; hs < 8; hs++) {
    await sleep(700);
    var sNow = await ev(handSay);
    if (!sNow) break;
    said.push(sNow);
    if (await ev("!document.querySelector('#med-tour .mt-ok').classList.contains('hidden')")) break;
    await ev("(function(){var r=document.querySelector('#med-tour .mt-ring').getBoundingClientRect();" +
             "document.getElementById('med-tour').dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));})();1");
  }
  ok(said.length >= 5 && !said.some(function (s) { return rawKey.test(s) || /\bstour\.[a-z]/.test(s); }), '  the hand leads the way in words (' + said.length + ' steps)');
  var sv2 = await ev("JSON.parse(localStorage.getItem('icedash-save-v1')||'{}')");
  ok(sv2.owned.indexOf('pika') >= 0 && sv2.equipped === 'pika' && sv2.alts.on.pika === 'explorer' && sv2.fish === sv.fish,
     '  the pika taken for nothing, ridden, in his explorer skin');
  ok(await tapEl('#med-tour .mt-ok') && await waitFor('#hud', 5000), '  and Let\'s ride rides First Light');
  ok((await ev("JSON.parse(localStorage.getItem('icedash-save-v1')).starter")) === 2, '  the tour is not shown again');
  ok(await ev("Game.debug()&&Game.debug().course&&Game.debug().course.id") === 'firstlight', '  which is First Light');
  await ev("(function(){var DR=Game._consts().DRIFT;window.__ride=setInterval(function(){var W=Game.debug();if(!W||W.state!=='run')return;W.invuln=30;" +
    "var r=null;for(var i=0;i<W.rows.length;i++)if(W.rows[i].d>W.dist+30){r=W.rows[i];break;}if(!r)return;" +
    "var t=Game._chuteAt(r.d)+r.gap,fr=Math.max(1,Math.round((r.d-W.dist)/W.speed)),tr=Game._turnRate();" +
    "function m(d){var x=W.px,v=W.vx;for(var k=0;k<fr;k++){v+=(d*DR*W.speed-v)*tr;x+=v;}return Math.abs(x-t);}" +
    "if(m(-W.dir)<m(W.dir)-6)Game.tap();},16);})();1");
  var over = await waitFor('#screen-over', 150000);
  await ev("clearInterval(window.__ride);1");
  ok(over, '  First Light ends on its results');
  await shot('4-results');
  var home = false;
  for (var b = 0; b < 4 && !home; b++) {
    await tapEl('#screen-over [data-action="back-title"]');
    home = await waitFor('#screen-title', 3000);
  }
  ok(home, '  and the menu takes the player to the title');
  await sleep(3500);                                          // whatever a title brings up by itself
  var title = await ev("(function(){var ids=['#btn-free','#screen-title [data-action=\"shop\"]','#btn-more'];return ids.map(function(id){var e=document.querySelector(id);if(!e)return id+':none';" +
    "var r=e.getBoundingClientRect();return id+':'+(r.width>0&&r.top>=0&&r.bottom<=innerHeight+1?'ok':'off');}).join(' ');})()");
  ok(!/off|none/.test(title), '  the title\'s main buttons are on screen (' + title + ')');
  var onTitle = await ev(anySheet);
  ok(!onTitle || onTitle === 'sheet-gift', '  only the welcome gift may greet the title (' + (onTitle || 'none') + ')');
  await shot('5-title');

  /* 6. The medallions' first part, in the Market's free chest, and the
     hand that shows the way to them; past 20 Jan 2027, neither */
  if (onTitle) { await tapEl('#gift-step'); await sleep(500); await tapEl('#gift-ok'); await sleep(600); }
  var medDue = !C.after;
  ok(!(await visible('#med-tour')), '  no hand on the title before the chest is opened');
  ok(await tapEl('#screen-title .market-btn[data-action="shop"]') && await waitFor('#screen-shop', 4000), '  the Market opens');
  ok(await visible('#tab-ex-dot'), '  its Extras tab shows the dot of a chest waiting');
  await sleep(900);                                           // the Market still coming in
  for (var xt = 0; xt < 3 && !(await ev("document.querySelector('.shop-tabs [data-stab=\"ex\"]').classList.contains('on')")); xt++) {
    await tapEl('.shop-tabs [data-stab="ex"]'); await sleep(600);
  }
  ok(await ev("document.querySelector('.shop-tabs [data-stab=\"ex\"]').classList.contains('on')"), '  Extras');
  await ev("(function(){var e=document.querySelector('.chest-card');if(e)e.scrollIntoView({block:'center'});})();1");
  await sleep(400);
  ok(await tapEl('.chest-card .chest-open') && await waitFor('#sheet-gift', 4000), '  its free chest opens');
  var handOverGift = false;
  for (var gw = 0; gw < 25; gw++) { await sleep(100); if (await visible('#med-tour')) handOverGift = true; }
  ok(!handOverGift, '  no hand over the gift\'s window');
  var sv3 = await ev("JSON.parse(localStorage.getItem('icedash-save-v1')||'{}')");
  if (medDue) ok(sv3.med && sv3.med.intro === 1 && sv3.med.parts === 1, '  it held the medallions\' first part (' + JSON.stringify(sv3.med) + ')');
  else ok(sv3.med && sv3.med.intro === 0, '  past 20 Jan 2027 an ordinary prize, not the medallions\' first part (' + JSON.stringify(sv3.med) + ')');
  await shot('6-gift');
  ok(await tapEl('#gift-step') && (await sleep(500), await visible('#gift-sum')) && await tapEl('#gift-ok'), '  Next shows all it gave, and its window closes');
  var said2 = [];
  for (var ms = 0; ms < 8; ms++) {
    await sleep(800);
    var mNow = await ev(handSay);
    if (!mNow) break;
    ok(!(await ev(anySheet)).split(',').some(function (id) { return id && id !== 'sheet-skin' && id !== 'sheet-medal'; }), '  step ' + (ms + 1) + ': no other window under the hand');
    said2.push(mNow);
    if (await ev("!document.querySelector('#med-tour .mt-ok').classList.contains('hidden')")) break;
    await ev("(function(){var r=document.querySelector('#med-tour .mt-ring').getBoundingClientRect();" +
             "document.getElementById('med-tour').dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2}));})();1");
  }
  if (medDue) {
    ok(said2.length >= 3 && !said2.some(function (s) { return rawKey.test(s) || /\b(stour|medtour)\.[a-z]/.test(s); }), '  the hand shows the way to the medallions in words (' + said2.length + ' steps)');
    ok(said2.every(function (s) { return said.indexOf(s) < 0; }), '  in its own words, none of the first friend\'s');
    await shot('7-medtour');
    ok(await tapEl('#med-tour .mt-ok'), '  Got it');
    await sleep(800);
    ok((await ev("JSON.parse(localStorage.getItem('icedash-save-v1')).med.intro")) === 2 && !(await visible('#med-tour')), '  and the hand is gone for good');
  } else ok(said2.length === 0, '  and no hand comes (' + said2.join(' / ') + ')');
  await ev("location.reload();1"); await sleep(3500);
  ok(!(await visible('#med-tour')), '  nor after the app starts again');
  ok(await ev("__ads.shown") === 0, '  no ad was shown to a new player');
  ok(errs.length === 0, '  no script error from start to finish (' + (errs.length ? errs.slice(0, 3).join(' | ') : 'clean') + ')');
  await cdp.send('Target.closeTarget', { targetId: t.targetId });
}

(async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  var only = process.argv[2];
  var server = await serve();
  var profile = fs.mkdtempSync(path.join(os.tmpdir(), 'icedash-new-'));
  var br = chrome(profile), cdp = null;
  try {
    var url = null;
    for (var i = 0; i < 80 && !url; i++) { try { url = (await getJSON('http://127.0.0.1:' + DPORT + '/json/version')).webSocketDebuggerUrl; } catch (e) { await sleep(250); } }
    cdp = CDP(url); await cdp.ready;
    for (var c = 0; c < CASES.length; c++) {
      if (only && CASES[c].lang !== only && CASES[c].plat !== only) continue;
      try { await play(cdp, CASES[c]); } catch (e) { ok(false, 'blew up: ' + e.message); }
    }
  } finally {
    if (cdp) cdp.close();
    try { process.kill(-br.pid); } catch (e) { br.kill(); }
    server.close();
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  }
  console.log('\nscreenshots in ' + SHOTS);
  if (fail) { console.log('\n' + fail + ' FAILURE(S)'); process.exit(1); }
  console.log('\nnew player checks passed');
})();
