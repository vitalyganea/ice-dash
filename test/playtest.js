/* ===========================================================
   playtest.js — the game, in a real browser, driven by real input
   -----------------------------------------------------------
   Everything else in test/ runs the engine headless with the DOM stubbed
   out. This does not: it starts Chrome, serves the actual page, and walks
   through it with mouse and touch events dispatched by the browser itself,
   on both declared platforms. What it is looking for is the half of the
   game the other suites cannot see — screens that do not open, buttons
   that do nothing, state lost between screens, and anything the page
   writes to the console.

   No dependencies: Chrome is driven over the DevTools protocol through
   node's own WebSocket.

   A third walk is the Android app's page (native.js in it, the way
   build-android.sh makes it) over stand-ins for the native plugins: the
   rewarded ads and the Freeride board, which only the app has. A fourth
   is the same page as the iPhone app has it: the board on Game Center,
   Apple's question about tracking, the iPhone's own test ads.

     node test/playtest.js            all four
     node test/playtest.js desktop    just the one
   =========================================================== */
var http = require('http'), fs = require('fs'), path = require('path');
var cp = require('child_process'), os = require('os');

var ROOT = path.join(__dirname, '..');
var SHOTS = path.join(os.tmpdir(), 'icedash-playtest');
var PORT = 8824, DPORT = 9333;
var fail = 0, notes = [];
function ok(c, m) {
  console.log((c ? '  ok   ' : '  FAIL ') + m);
  notes.push({ ok: !!c, m: m });
  if (!c) fail++;
}
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

/* ---------------------------------------------------------- server */
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
             '.png': 'image/png', '.webp': 'image/webp' };
function serve() {
  return new Promise(function (res) {
    var s = http.createServer(function (q, r) {
      var p = decodeURIComponent(q.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      /* The app's page, as build-android.sh writes it into www/. */
      if (p === '/android.html') {
        var html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
          .split('\n').filter(function (l) { return !/youtube\.com\/game_api/.test(l); }).join('\n')
          .replace('<script src="js/i18n.js"></script>', '<script src="js/native.js"></script>\n<script src="js/i18n.js"></script>');
        r.writeHead(200, { 'content-type': 'text/html' });
        r.end(html);
        return;
      }
      var f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
        r.writeHead(404); r.end('no'); return;
      }
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(r);
    });
    s.listen(PORT, function () { res(s); });
  });
}

/* ---------------------------------------------------------- chrome */
/* `google-chrome` is only on the PATH on Linux. Elsewhere Chrome sits at a
   fixed install path; $CHROME overrides all of them. */
function chromeBin() {
  if (process.env.CHROME) return process.env.CHROME;
  var known = {
    win32: [path.join(process.env['PROGRAMFILES'] || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'),
            path.join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Google\\Chrome\\Application\\chrome.exe'),
            path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe')],
    darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
  }[process.platform] || [];
  for (var i = 0; i < known.length; i++) if (fs.existsSync(known[i])) return known[i];
  return 'google-chrome';
}
function chrome(profile) {
  return cp.spawn(chromeBin(), [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
    '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=' + DPORT,
    '--user-data-dir=' + profile, 'about:blank'
  ], { stdio: 'ignore' });
}
function getJSON(url) {
  return new Promise(function (res, rej) {
    http.get(url, function (r) {
      var b = ''; r.on('data', function (c) { b += c; });
      r.on('end', function () { try { res(JSON.parse(b)); } catch (e) { rej(e); } });
    }).on('error', rej);
  });
}
async function wsTarget() {
  for (var i = 0; i < 80; i++) {
    try { var v = await getJSON('http://127.0.0.1:' + DPORT + '/json/version');
          if (v.webSocketDebuggerUrl) return v.webSocketDebuggerUrl; } catch (e) {}
    await sleep(250);
  }
  throw new Error('chrome never came up');
}

/* A very small CDP client. */
function CDP(url) {
  var ws = new WebSocket(url), id = 0, waits = {}, listeners = [];
  var ready = new Promise(function (r) { ws.onopen = r; });
  ws.onmessage = function (e) {
    var m = JSON.parse(e.data);
    if (m.id && waits[m.id]) { waits[m.id](m); delete waits[m.id]; }
    else if (m.method) listeners.forEach(function (f) { f(m); });
  };
  return {
    ready: ready,
    on: function (f) { listeners.push(f); },
    close: function () { ws.close(); },
    send: function (method, params, sessionId) {
      var n = ++id;
      return new Promise(function (res, rej) {
        waits[n] = function (m) { m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result); };
        ws.send(JSON.stringify({ id: n, method: method, params: params || {}, sessionId: sessionId }));
      });
    }
  };
}

/* ---------------------------------------------------------- the walk */
var PLATFORMS = {
  desktop: { w: 1280, h: 800, mobile: false, touch: 0, name: 'desktop 1280x800' },
  mobile:  { w: 390,  h: 844, mobile: true,  touch: 1, name: 'phone 390x844' },
  android: { w: 390,  h: 844, mobile: true,  touch: 1, name: 'android 390x844', android: true },
  iphone:  { w: 402,  h: 874, mobile: true,  touch: 1, name: 'iphone 402x874', android: true, ios: true }
};

/* Capacitor as the app has it, with AdMob, the app's PlayGames plugin and
   Play's review card answered here. An ad "plays" for a moment and pays,
   unless __adSkip is set, when it is closed early. Everything asked of
   them is counted. */
var FAKE_NATIVE = "(function(){var L={};" +
  "window.__ads={prepared:0,shown:0,privacy:0};window.__board={submits:[],shown:0,tops:[],cards:[]};window.__reviews=0;window.__cloud={loads:0,saves:[]};" +
  /* a newer version in the store (1.3.3): the app's version and version.json
     come from the tab's sessionStorage (appVer, updJson), and Play says it has
     the update unless playHas is '0'; with no appVer nothing is asked */
  "window.__upd={checks:0,starts:0,fetches:0,asks:0};var F0=window.fetch;window.fetch=function(u,o){if(String(u).indexOf('version.json')>=0){__upd.fetches++;" +
  "  var j=null;try{j=sessionStorage.getItem('updJson');}catch(e){}return Promise.resolve({ok:!!j,json:function(){return Promise.resolve(JSON.parse(j));}});}" +
  /* the App Store's own word on the iPhone (1.3.9): its live version from
     the tab's storeVer; with none, out of reach */
  "  if(String(u).indexOf('https://itunes.apple.com/lookup?bundleId=com.veetalea.icedash')===0){__upd.asks++;var sv=null;try{sv=sessionStorage.getItem('storeVer');}catch(e){}" +
  "    if(!sv)return Promise.reject(new TypeError('Failed to fetch'));" +
  "    return Promise.resolve({ok:true,json:function(){return Promise.resolve({resultCount:1,results:[{bundleId:'com.veetalea.icedash',version:sv}]});}});}" +
  "  if(String(u).indexOf('https://board.icedasher.workers.dev/')===0)return __srvFetch(u,o);" +
  "  return F0.apply(this,arguments);};" +
  /* the shared board's server (1.3.5), only while the tab has 'srv' (else
     PlayGames.serverAuth refuses, as with no client id); 'srvDown': out of
     reach. What it was sent is kept in __srv. */
  "window.__srv={auths:0,scores:[],cards:[],gets:[]};" +
  /* the season the server is in: the page's own (its clock may be moved
     to March 2027 with 'srvClock', which makes it Season 3) */
  "window.__srvSeason=function(){var d=new Date(Date.now());return d.getUTCFullYear()*12+d.getUTCMonth()-2027*12+1;};" +
  "try{var ck=+sessionStorage.getItem('srvClock');if(ck){var n0=Date.now.bind(Date),off=ck-n0();Date.now=function(){return n0()+off;};}}catch(e){}" +
  "window.__srvFetch=function(u,o){var p=String(u).slice(35),down=null;try{down=sessionStorage.getItem('srvDown');}catch(e){}" +
  "  if(down)return Promise.reject(new TypeError('Failed to fetch'));" +
  "  var b=o&&o.body?JSON.parse(o.body):null,res=function(j,s){return Promise.resolve({ok:!s||s<400,status:s||200,json:function(){return Promise.resolve(j);}});};" +
  "  if(p==='/v1/auth'){__srv.auths++;__srv.proof=b;return res({token:'tok',k:'kME',name:'Vitalie'});}" +
  "  if(p==='/v1/score'){__srv.scores.push(b);return res({ok:true,taken:true});}" +
  "  if(p==='/v1/card'){__srv.cards.push(b);return res({ok:true});}" +
  /* the transfer code (1.3.15): a save sent up is kept in __srv.xferUp; the
     code K7M-4QXP brings down the tab's 'xferSave', any other is unknown */
  "  if(p==='/v1/transfer'){__srv.xferUp=b.save;return res({code:'K7M-4QXP',until:Date.now()+864e5});}" +
  "  if(p==='/v1/transfer/take'){__srv.takes=(__srv.takes||0)+1;var xs=null;try{xs=sessionStorage.getItem('xferSave');}catch(e){}" +
  "    return b.code==='K7M4QXP'&&xs?res({save:xs,until:Date.now()+864e5}):res({error:'no such code'},404);}" +
  "  if(p==='/v1/transfer/done'){__srv.xferDone=b.code;return res({ok:true});}" +
  "  __srv.gets.push(p);" +
  "  if(p==='/v1/badge'){__srv.badge=b;return res({ok:true,badge:b&&b.s?b.s+':'+b.p+':1240':''});}" +
  /* the seasons (1.3.20): Ana shows her badge, first of Season 2 */
  "  if(p.indexOf('/v1/top')===0)return res({s:__srvSeason(),rows:[{rank:1,name:'Ana',score:70000,card:'x21mlmr',plat:'ios',k:'kA',taps:1234,badge:'2:1:1240'}," +
  "    {rank:2,name:'Vitalie',score:65000,plat:'android',k:'kME'},{rank:3,name:'Ion',score:1000,plat:'ios',k:'kI'}]});" +
  "  if(p.indexOf('/v1/me')===0)return res({all:{rank:2,score:65000},day:null,week:null,season:{rank:2,score:65000},k:'kME'," +
  "    s:__srvSeason(),badges:[{s:2,p:37,of:1240,score:41000},{s:1,p:2,of:880,score:52000}],badge:__srv.badge&&__srv.badge.s?__srv.badge.s+':'+__srv.badge.p+':1240':''});" +
  "  if(p.indexOf('/v1/cards')===0)return res({rows:[{name:'Ana',card:'x21mlmr',plat:'ios',k:'kA'}]});" +
  "  return res({error:'no'},404);};" +
  "function fire(n,d){(L[n]||[]).slice().forEach(function(f){f(d||{});});}window.__fire=fire;" +
  "function on(n,f){(L[n]=L[n]||[]).push(f);return {remove:function(){" +
  "  L[n]=L[n].filter(function(g){return g!==f;});return Promise.resolve();}};}" +
  "window.Capacitor={isNativePlatform:function(){return true;},Plugins:{" +
  /* Crashlytics (1.3.5): what native.js reports is kept in __crash */
  "FirebaseCrashlytics:{recordException:function(o){(window.__crash=window.__crash||{recs:[],keys:{}}).recs.push(o);return Promise.resolve();}," +
  " setCustomKey:function(o){(window.__crash=window.__crash||{recs:[],keys:{}}).keys[o.key]=o.value;return Promise.resolve();}}," +
  "App:{addListener:on,exitApp:function(){},getInfo:function(){var v=null;try{v=sessionStorage.getItem('appVer');}catch(e){}" +
  "  return v?Promise.resolve({version:v}):Promise.reject(new Error('no version'));}}," +
  "AppUpdate:{check:function(){__upd.checks++;var h=null;try{h=sessionStorage.getItem('playHas');}catch(e){}" +
  "  return Promise.resolve({answered:true,available:h!=='0',versionCode:h!=='0'?99:0});}," +
  " start:function(){__upd.starts++;return Promise.resolve({started:true});}}," +
  "AdMob:{requestConsentInfo:function(){return Promise.resolve({status:'OBTAINED',canRequestAds:true," +
  "  privacyOptionsRequirementStatus:'REQUIRED'});}," +
  " showConsentForm:function(){return Promise.resolve({status:'OBTAINED',canRequestAds:true});}," +
  " showPrivacyOptionsForm:function(){__ads.privacy++;return Promise.resolve();}," +
  " initialize:function(){return Promise.resolve();}," +
  " prepareRewardVideoAd:function(){__ads.prepared++;__ads.testing=!!(arguments[0]&&arguments[0].isTesting);return Promise.resolve({adUnitId:'test'});}," +
  " showRewardVideoAd:function(){__ads.shown++;return new Promise(function(res){setTimeout(function(){" +
  "   if(window.__adSkip){fire('onRewardedVideoAdDismissed');return;}" +
  "   fire('onRewardedVideoAdReward',{type:'',amount:1});res({type:'',amount:1});" +
  "   fire('onRewardedVideoAdDismissed');},400);});}," +
  /* as on the phone: the handle itself, not a promise of one */
  " addListener:on}," +
  "PlayGames:{status:function(){return Promise.resolve({available:true,signedIn:true});}," +
  " serverAuth:function(){var s=null;try{s=sessionStorage.getItem('srv');}catch(e){}" +
  "  var d=0;try{d=+sessionStorage.getItem('srvDelay')||0;}catch(e){}" +
  "  return s?new Promise(function(res){setTimeout(function(){res({plat:'android',code:'c1'});},d);}):Promise.reject(new Error('no server client id'));}," +
  " submit:function(o){if(o.which==='cards'){__board.cards.push(o);return Promise.resolve({sent:true});}__board.submits.push(o.score);return Promise.resolve({sent:true});}," +
  " show:function(){__board.shown++;return Promise.resolve();}," +
  /* the board's rows: a hundred players for all time, the player 345th
     and so below them all (or, __boardHideMe, not on it: a private Play
     Games profile); nobody yet today */
  /* the cards board (1.3.1): Ana's newest card, a circus seal in Snow */
  " top:function(o){if(o.which==='cards')return Promise.resolve({rows:[{rank:1,name:'Ana',score:9e6,tag:'x21mlmr'}]});__board.tops.push(o.span);var later=function(v){return new Promise(function(res){setTimeout(function(){res(v);},window.__boardDelay||0);});};" +
  /* this week the second player ran again with a newer card (a pirate
     puffin in Aurora): the all-time board shows it, not their best's */
  "  if(o.span==='week')return later({rows:[{rank:1,name:'Snowcap',score:9000,me:false,tag:'wkacrgp'}]});" +
  "  if(o.span!=='all')return later({rows:[]});" +
  "  var rows=[],names=['Pingu','Snowcap','Ana','A very long Play Games name that will not fit'];" +
  /* the first three carry a card (1.3.0): a Play Games tag, as profileTag makes them */
  /* Pingu's carries three medals too (1.3.3): the old card with them added */
  "  var tags=['1qe0uuezq9','11hv4tjo','1103uw26'];" +
  "  for(var i=1;i<=100;i++)rows.push({rank:i,name:names[i-1]||('Player '+i),score:60000-i*400,me:false,tag:tags[i-1]});" +
  "  return later({rows:rows,me:window.__boardHideMe?null:{rank:345,name:'Me',score:4200,me:true}});}," +
  /* the save in the cloud: none, unless the tab was given one */
  " cloudLoad:function(){__cloud.loads++;var d=null;try{d=sessionStorage.getItem('cloud');}catch(e){}" +
  "  return Promise.resolve({ok:true,signedIn:true,data:d});}," +
  " cloudSave:function(o){__cloud.saves.push(o);return Promise.resolve({saved:true});}," +
  " mine:function(){var r=0;try{r=+sessionStorage.getItem('rank');}catch(e){}return Promise.resolve({rank:r||345,score:4200});}}," +
  "InAppReview:{requestReview:function(){__reviews++;return Promise.resolve();}}}};})();";

/* The same as the iPhone app has it: Capacitor says "ios", the board and
   the save are the app's GameCenter plugin (the same calls; a score only
   goes once Game Center has signed the player in, which it says with
   "signedIn"), and AdMob asks Apple's question about tracking. The order
   of consent, question and start is kept in __ads.order. */
function swap(s, a, b) { if (s.indexOf(a) < 0) throw new Error('FAKE_NATIVE changed: ' + a); return s.replace(a, b); }
var FAKE_NATIVE_IOS = [
  ["isNativePlatform:function(){return true;},", "isNativePlatform:function(){return true;},getPlatform:function(){return 'ios';},"],
  ["window.__ads={prepared:0,shown:0,privacy:0};", "window.__ads={prepared:0,shown:0,privacy:0,order:[],units:[]};window.__gcIn=false;"],
  ["AdMob:{requestConsentInfo:function(){return Promise.resolve(", "AdMob:{requestConsentInfo:function(){__ads.order.push('consent');return Promise.resolve("],
  [" initialize:function(){return Promise.resolve();},",
   " initialize:function(){__ads.order.push('start');return Promise.resolve();}," +
   " trackingAuthorizationStatus:function(){__ads.order.push('asked?');return Promise.resolve({status:'notDetermined'});}," +
   " requestTrackingAuthorization:function(){__ads.order.push('ask');return Promise.resolve();},"],
  [" prepareRewardVideoAd:function(){__ads.prepared++;", " prepareRewardVideoAd:function(o){__ads.prepared++;__ads.units.push(o.adId);"],
  ["PlayGames:{status:", "GameCenter:{addListener:function(n,f){if(n==='signedIn')on(n,function(){__gcIn=true;f();});return on('x',function(){});},status:"],
  [" submit:function(o){if(o.which==='cards'){__board.cards.push(o);return Promise.resolve({sent:true});}__board.submits.push(o.score);return Promise.resolve({sent:true});},",
   " submit:function(o){if(o.which==='cards'){__board.cards.push(o);return Promise.resolve({sent:__gcIn});}__board.submits.push(o.score);return Promise.resolve({sent:__gcIn});},"],
  /* Game Center gives a row's card back as its context, a decimal string
     (GameCenterPlugin.swift row()), not a base-36 tag: 1.3.1 to 1.3.4 read
     it as base 36 and showed no iPhone player's card */
  [" top:function(o){if(o.which==='cards')",
   " top:function(o){return this.__top0(o).then(function(r){((r&&r.rows)||[]).forEach(function(x){if(x.tag){x.ctx=String(parseInt(x.tag,36));delete x.tag;}});return r;});}," +
   " __top0:function(o){if(o.which==='cards')"]
].reduce(function (s, r) { return swap(s, r[0], r[1]); }, FAKE_NATIVE);

async function walk(cdp, sid, P) {
  var errs = [];
  cdp.on(function (m) {
    if (m.sessionId !== sid) return;
    if (m.method === 'Runtime.exceptionThrown')
      errs.push('exception: ' + (m.params.exceptionDetails.exception || {}).description ||
                m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
      errs.push('console.error: ' + m.params.args.map(function (a) { return a.value; }).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error')
      errs.push('log: ' + m.params.entry.text);
  });
  await cdp.send('Runtime.enable', {}, sid);
  await cdp.send('Log.enable', {}, sid);
  await cdp.send('Page.enable', {}, sid);
  await cdp.send('Emulation.setDeviceMetricsOverride',
    { width: P.w, height: P.h, deviceScaleFactor: P.mobile ? 3 : 1, mobile: P.mobile }, sid);
  await cdp.send('Emulation.setTouchEmulationEnabled',
    { enabled: !!P.touch, maxTouchPoints: P.touch || 1 }, sid);

  /* A save with something in it, so the market, the revive and the trophy
     list all have something to show. Written before the page exists. */
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source:
    /* ...unless this tab has been told to come up as a brand-new player,
       which is how the tutorial is reached at the end of the walk. */
    "try{if(!sessionStorage.getItem('fresh'))localStorage.setItem('icedash-save-v1'," + JSON.stringify(JSON.stringify({
      best: 4200, boardBest: 0, runs: 9, sfx: false, music: false, fish: 3000, gold: 4,   // a best the board has never taken
      owned: ['snowcap', 'mitten', 'seal'], equipped: 'seal', lang: 'en',
      ach: ['first'], totFish: 900, totGold: 4, totGates: 20, totJumps: 3,
      totSaves: 1, bestDist: 980, bestRunFish: 60, lives: P.android ? 0 : 2, finds: 3,
      totRevives: 0, totFinds: 0, totRushes: 0, totSmashed: 0, totForks: 0,
      courses: { firstlight: 2 }
    })) + ")}catch(e){}" }, sid);

  if (P.android) await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: P.ios ? FAKE_NATIVE_IOS : FAKE_NATIVE }, sid);

  async function ev(expr) {
    var r = await cdp.send('Runtime.evaluate',
      { expression: expr, returnByValue: true, awaitPromise: true }, sid);
    if (r.exceptionDetails) throw new Error(expr + ' -> ' + r.exceptionDetails.text +
      (r.exceptionDetails.exception && r.exceptionDetails.exception.description ? ' ' + r.exceptionDetails.exception.description : ''));
    return r.result.value;
  }
  async function shot(tag) {
    var r = await cdp.send('Page.captureScreenshot', { format: 'png' }, sid);
    fs.writeFileSync(path.join(SHOTS, P.name.split(' ')[0] + '-' + tag + '.png'),
                     Buffer.from(r.data, 'base64'));
  }
  /* A real click: the page is hit with the same events a finger sends.
     The panel is scrolled to the button first — the Market is eleven
     creatures long and its Back button starts below the fold, so a click
     at its page coordinates landed outside the window and did nothing. */
  async function click(sel) {
    /* a panel still popping in moves its buttons: wait until this one is
       where it will stay, or a tap meant for it lands on its neighbour */
    var was = '';
    for (var st = 0; st < 12; st++) {
      var now = await ev("(function(){var e=document.querySelector(" + JSON.stringify(sel) + ");if(!e)return '';var r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)].join();})()");
      if (now === was) break;
      was = now; await sleep(80);
    }
    var box = await ev("(function(){var e=document.querySelector(" + JSON.stringify(sel) +
      ");if(!e)return {miss:'no such element'};" +
      "try{e.scrollIntoView({block:'center'});}catch(x){}" +
      "var r=e.getBoundingClientRect();" +
      "if(r.width<1||r.height<1)return {miss:'zero size'};" +
      "var vw=innerWidth,vh=innerHeight;" +
      "if(r.right<0||r.bottom<0||r.left>vw||r.top>vh)" +
      "  return {miss:'off screen '+JSON.stringify(r)+' in '+vw+'x'+vh};" +
      /* Aim at the middle of the part that IS on screen, so a button
         sitting half off the bottom edge is still hit where it is. */
      "var x=(Math.max(0,r.left)+Math.min(vw,r.right))/2;" +
      "var y=(Math.max(0,r.top)+Math.min(vh,r.bottom))/2;" +
      "return {x:x,y:y,w:r.width,h:r.height};})()");
    if (!box || box.miss) throw new Error('not clickable: ' + sel + ' (' +
                                          ((box && box.miss) || 'null') + ')');
    await tapAt(Math.round(box.x), Math.round(box.y));
    await sleep(180);
    return box;
  }
  /* Synthesised touch does not always turn into a click: Chrome decides
     whether a touchStart/touchEnd pair was a tap, and now and again it
     decides it was not. Retried rather than ignored, and the retries are
     counted and reported — a button that needs them every time is a real
     problem, not a flaky harness. */
  var retries = 0;
  async function clickFor(sel, expect, tries) {
    tries = tries || 3;
    for (var i = 0; i < tries; i++) {
      await click(sel);
      if (!expect || await waitFor(expect, 2500)) return i;
      retries++;
    }
    return -1;
  }
  async function tapAt(x, y) {
    /* the loader (26 Dec 2026) takes every tap until it is gone */
    for (var bw = 0; bw < 160 && await ev("!!document.getElementById('boot')"); bw++) await sleep(100);
    var p = { x: x, y: y, button: 'left', clickCount: 1 };
    if (P.touch) {
      await cdp.send('Input.dispatchTouchEvent',
        { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] }, sid);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, sid);
    } else {
      await cdp.send('Input.dispatchMouseEvent', Object.assign({ type: 'mousePressed' }, p), sid);
      await cdp.send('Input.dispatchMouseEvent', Object.assign({ type: 'mouseReleased' }, p), sid);
    }
  }
  async function tapHill() {
    await tapAt(Math.round(P.w / 2), Math.round(P.h * 0.35));
  }
  /* Tapping on a timer is not playing: a run died inside a couple of
     hundred metres and the pause button was gone before it could be
     pressed. The decision of WHETHER to tap is read off the same
     prediction the headless bots use; the tap itself is still a real
     touch on the real page, which is the part under test. */
  var WANT_TAP = "(function(){var W=Game.debug();if(!W||W.state!=='run')return -1;" +
    "var r=null;for(var i=0;i<W.rows.length;i++)if(W.rows[i].d>W.dist+30){r=W.rows[i];break;}" +
    "if(!r)return 0;var t=Game._chuteAt(r.d)+r.gap;" +
    "var fr=Math.max(1,Math.round((r.d-W.dist)/W.speed));" +
    "function m(d){var x=W.px,v=W.vx,tr=Game._turnRate();" +
    "for(var k=0;k<fr;k++){v+=(d*0.82*W.speed-v)*tr;x+=v;}return Math.abs(x-t);}" +
    "return m(-W.dir)<m(W.dir)-6?1:0;})()";
  async function steerFor(ms) {
    var t0 = Date.now();
    while (Date.now() - t0 < ms) {
      var want = await ev(WANT_TAP);
      if (want < 0) return false;                    // the run is over
      if (want) await tapHill();
      await sleep(30);
    }
    return true;
  }
  /* Whatever screen the hill left him on, get back to a live run. */
  async function ensureRunning() {
    if (await ev("Game.isRunning() && Game.debug() && Game.debug().state==='run'")) return;
    if (await visible('#screen-revive')) await clickFor('[data-action="no-life"]', '#screen-over');
    if (await visible('#screen-over')) await clickFor('#screen-over [data-action="back-title"]', '#screen-title');
    if (!(await visible('#screen-title'))) await waitFor('#screen-title', 4000);
    await clickFor('#btn-free', null);
    await sleep(400);
  }
  /* offsetParent is null for anything position:fixed, which every screen
     in this game is — the first version of this helper called the whole
     interface invisible while screenshotting it perfectly happily. */
  /* a chest's window put away: Next past its last prize to the list of
     all it gave (the owner, 26 Dec 2026), then Great! */
  async function giftClose() {
    if (await visible('#gift-step')) { await click('#gift-step'); await waitFor('#gift-sum:not(.hidden)', 2000); }
    await click('#gift-ok');
  }
  function visible(sel) {
    return ev("(function(){var e=document.querySelector(" + JSON.stringify(sel) +
              ");if(!e)return false;var st=getComputedStyle(e);" +
              "if(st.display==='none'||st.visibility==='hidden')return false;" +
              "var r=e.getBoundingClientRect();return r.width>1&&r.height>1;})()");
  }
  /* The characters in `chars` that the game font does NOT draw. Each one is
     measured with two different fallbacks behind the game font: if the
     width changes with the fallback, the fallback is what drew it. */
  function notOwnGlyphs(chars) {
    return ev("(async function(c){for(var w of [600,800])await document.fonts.load(w+' 40px \"Baloo 2\"',c);" +
      "var x=document.createElement('canvas').getContext('2d'),out='';Array.from(c).forEach(function(ch){" +
      "x.font='800 40px \"Baloo 2\", monospace';var a=x.measureText(ch).width;x.font='800 40px \"Baloo 2\", serif';" +
      "if(Math.abs(a-x.measureText(ch).width)>0.01)out+=ch;});return out;})(" + JSON.stringify(chars) + ")");
  }
  async function waitFor(sel, ms) {
    for (var i = 0; i < (ms || 4000) / 100; i++) {
      if (await visible(sel)) return true;
      await sleep(100);
    }
    return false;
  }

  /* ---- the iPhone app: the same page, Apple's words and order ---- */
  async function iphoneWalk() {
    await sleep(800);
    var ads = await ev("({order:__ads.order.slice(),units:__ads.units.slice()})");
    ok(ads.order.join() === 'consent,start',
       'Google\'s consent first, then the ads start, and Apple\'s question about tracking is never asked (' + ads.order.join(' > ') + ')');
    ok(ads.units.length > 0 && ads.units.every(function (u) { return u === 'ca-app-pub-6104904420104536/8308143427'; }),
       'the iPhone app\'s own rewarded unit is asked for, not Android\'s (' + ads.units.join() + ')');
    /* Game Center had not signed the player in at the start: the best went
       nowhere. When it says it has, the best goes at once. */
    var before = (await ev("__board.submits.slice()")).length;
    ok(before > 0, 'the best is offered to the board at the start (' + before + ' time(s))');
    await ev("__fire('signedIn');1");
    await sleep(200);
    var after = await ev("__board.submits.slice()");
    ok(after.length > before && after[after.length - 1] === 4200, 'and sent again as soon as Game Center signs the player in (' + JSON.stringify(after) + ')');
    await clickFor('#title-best', '#screen-board');
    await sleep(400);
    ok(await ev("document.querySelectorAll('#board-list .board-row').length") === 101 && (await ev("__board.tops"))[0] === 'all',
       'the best opens the board, the rows from Game Center');
    await sleep(800);
    var gcAv = await ev("(function(){var r=document.querySelectorAll('#board-list .board-row'),c=function(i,k){return r[i].querySelector('.board-av').classList.contains(k);};" +
      "return {gold:c(0,'pf-gold'),aurora:c(1,'pf-aurora'),snow:c(2,'pf-snow'),pic:!!r[0].querySelector('.board-av canvas')};})()");
    ok(gcAv.gold && gcAv.aurora && gcAv.snow && gcAv.pic,
       'the cards come back from Game Center as a decimal context and show as they went up (' + JSON.stringify(gcAv) + ')');
    await click('.q-opt[data-span="day"]');
    await sleep(300);
    var note = await ev("document.getElementById('board-note').textContent");
    ok(/Game Center/.test(note) && !/Google|Play/.test(note),
       'a day without the player names Game Center, not Google Play ("' + note + '")');
    await shot('i1-board-missing');
    await ev("window.__boardDelay=15000;1");
    await click('.q-opt[data-span="week"]');
    await sleep(12700);
    note = await ev("document.getElementById('board-note').textContent");
    ok(/Can't reach Game Center/.test(note) && !/Google/.test(note), 'and no answer says Game Center cannot be reached ("' + note + '")');
    await ev("window.__boardDelay=0;1");
    await sleep(2600);
    await clickFor('#btn-back', '#screen-title');
    var words = await ev("document.body.innerText");
    ok(!/Google|Play Games/.test(words), 'nothing on the title names Google or Play Games');
    /* Low sharpness on a screen of three: never under half its density
       (at a third the hill shimmered on the owner's iPhone 13) */
    var dens = await ev("(function(){var c=document.getElementById('game'),r=[];" +
      "Game.quality({res:2,fx:0});window.dispatchEvent(new Event('resize'));" +
      "return new Promise(function(res){setTimeout(function(){r.push(c.width/innerWidth);Game.quality({res:'auto',fx:'auto'},0);" +
      "window.dispatchEvent(new Event('resize'));setTimeout(function(){r.push(c.width/innerWidth);res(r);},300);},300);});})()");
    /* (the tier set back to the top first: a headless Chrome drawing a
       screen of three without a graphics chip is slow enough that the
       game rightly stepped itself down during the rides before this) */
    ok(dens[0] >= 1.49 && dens[1] >= 1.99, 'Low sharpness keeps half the screen\'s density, Auto all of it (' + dens.map(function (d) { return d.toFixed(2); }).join(', ') + ' canvas pixels to a CSS pixel)');

    /* A newer version (1.3.9): the iPhone asks the App Store too, and the
       newer answer wins. 4 Dec 2026: 1.3.7 had been live since 1 Dec while
       version.json still said 1.3.6, so no iPhone was told. */
    async function updIos(app, json, store, keepSeen) {
      await ev("sessionStorage.setItem('appVer'," + JSON.stringify(app) + ");sessionStorage.setItem('updJson'," + JSON.stringify(JSON.stringify(json)) + ");" +
        (store ? "sessionStorage.setItem('storeVer'," + JSON.stringify(store) + ");" : "sessionStorage.removeItem('storeVer');") +
        (keepSeen ? "" : "localStorage.removeItem('icedash-update-seen');") + "1");
      await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/android.html' }, sid);
      await sleep(4500);
      return ev("({shown:" + "!document.getElementById('sheet-update').classList.contains('hidden'),ver:document.getElementById('sheet-update').getAttribute('data-ver')," +
        "notes:document.querySelectorAll('#sheet-update-notes li').length,head:!document.querySelector('#sheet-update .upd-head').classList.contains('hidden')," +
        "asks:__upd.asks,checks:__upd.checks})");
    }
    var j6 = { android: { version: '1.3.6', min: '' }, ios: { version: '1.3.6', min: '' }, notes: { en: ['Old news one', 'Old news two'] } };
    var j7 = { android: { version: '1.3.7', min: '' }, ios: { version: '1.3.7', min: '' }, notes: { en: ['Faster hill', 'Fish only'] } };
    var u = await updIos('1.3.6', j6, '1.3.7');
    ok(u.shown && /1\.3\.7/.test(u.ver) && u.asks === 1 && u.checks === 0,
       'version.json behind the App Store: the App Store\'s 1.3.7 is announced all the same, and Play is never asked (' + JSON.stringify(u) + ')');
    ok(u.notes === 0 && !u.head, 'with no notes rather than the older version\'s');
    await ev("window.__opened=[];HTMLAnchorElement.prototype.click=function(){__opened.push(this.href);};1");
    await click('#sheet-update-go');
    await sleep(300);
    var went = await ev("__opened.slice()");
    ok(went.length === 1 && went[0] === 'https://apps.apple.com/app/id6830137061', 'Update opens the game\'s App Store page (' + went.join() + ')');
    await click('#sheet-update .upd-later');
    await sleep(300);
    u = await updIos('1.3.6', j7, '1.3.7', true);
    ok(!u.shown, 'Later: not again for the same version, once version.json has caught up');
    u = await updIos('1.3.6', j7, '1.3.7');
    ok(u.shown && /1\.3\.7/.test(u.ver) && u.notes === 2, 'both saying 1.3.7: the banner has version.json\'s notes (' + u.notes + ')');
    u = await updIos('1.3.6', j7, null);
    ok(u.shown && /1\.3\.7/.test(u.ver) && u.notes === 2, 'the App Store out of reach: version.json alone, as before');
    u = await updIos('1.3.6', j7, '1.3.6');
    ok(u.shown && /1\.3\.7/.test(u.ver), 'the App Store\'s answer a version behind (a stale copy): version.json\'s newer one wins');
    u = await updIos('1.3.7', j6, '1.3.7');
    ok(!u.shown, 'the newest already on the phone: nothing is shown');
    /* 11 Dec 2026, the owner: on the iPhone the update's button never came
       up. An iPhone wakes the game from the background for days without
       starting it again; the ask was made only at a start. */
    await ev("localStorage.setItem('icedash-update-seen','1.3.7|'+(Date.now()-25*3600000));1");
    u = await updIos('1.3.6', j7, '1.3.7', true);
    ok(u.shown && /1\.3\.7/.test(u.ver), 'shown a day ago and put away: the same version comes up again the next day');
    var j9 = { android: { version: '1.3.9', min: '' }, ios: { version: '1.3.9', min: '' }, notes: { en: ['Nine'] } };
    u = await updIos('1.3.9', j9, '1.3.9');
    ok(!u.shown, 'at the start the store has nothing newer');
    await ev("sessionStorage.setItem('storeVer','1.3.10');window.__D0=Date.now;Date.now=function(){return __D0()+11*60000;};__fire('resume');1");
    await sleep(3000);
    u = await ev("({shown:!document.getElementById('sheet-update').classList.contains('hidden'),ver:document.getElementById('sheet-update').getAttribute('data-ver'),asks:__upd.asks})");
    ok(u.shown && /1\.3\.10/.test(u.ver) && u.asks === 2, 'the App Store gets 1.3.10 while the game sleeps: coming back to the front asks again, and the button is up (' + JSON.stringify(u) + ')');
    var btn = await ev("(function(){var b=document.getElementById('sheet-update-go').getBoundingClientRect();return b.width>40&&b.height>40&&b.top>=0&&b.bottom<=innerHeight;})()");
    ok(btn, 'the Update button is on screen, whole');
    await click('#sheet-update .upd-later');
    await sleep(300);
    await ev("__fire('resume');1");
    await sleep(2500);
    u = await ev("({shown:!document.getElementById('sheet-update').classList.contains('hidden'),asks:__upd.asks})");
    ok(!u.shown && u.asks === 2, 'back again a moment later: not asked again within ten minutes (' + JSON.stringify(u) + ')');
    await ev("Date.now=__D0;1");
    await ev("['appVer','updJson','storeVer'].forEach(function(k){sessionStorage.removeItem(k);});localStorage.removeItem('icedash-update-seen');1");
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/android.html' }, sid);
    await sleep(2000);
    ok(errs.length === 0, 'nothing on the console (' + (errs.length ? errs.join(' | ') : 'clean') + ')');
  }

  /* ---- the Android app: rewarded ads and the Freeride board ---- */
  async function androidWalk() {
    await sleep(600);
    /* No button of its own for the board on the title: the best's plaque
       is the way to it, with the player's place on it once Google says. */
    var bp = await ev("(function(){var e=document.getElementById('title-best'),r=e.getBoundingClientRect();" +
      "return {to:e.classList.contains('to-board'),act:e.getAttribute('data-action'),role:e.getAttribute('role')," +
      "rank:document.getElementById('bp-rank').classList.contains('hidden')?null:document.getElementById('bp-rank-num').textContent," +
      "lab:document.getElementById('bp-rank-lab').textContent,h:Math.round(r.height),w:Math.round(r.width),right:Math.round(r.right),vw:innerWidth," +
      "btn:!!document.getElementById('title-board'),aria:e.getAttribute('aria-label')};})()");
    ok(bp.to && bp.act === 'board' && bp.role === 'button' && !bp.btn,
       'the best on the title is the way to the leaderboard, with no button of its own (' + JSON.stringify(bp) + ')');
    ok(bp.rank === '#345' && /345/.test(bp.aria), 'and it shows the player\'s own place, #345 (' + bp.rank + ')');
    ok(await ev("JSON.parse(localStorage.getItem('icedash-rank-s')).rank") === 345, 'kept on the device, so the next title shows it at once');
    ok(bp.h >= 44 && bp.right <= bp.vw, 'a finger tall and inside the window');
    var fit = await ev("(function(){var b=document.querySelector('.row-three').getBoundingClientRect();" +
      "return {rowBottom:Math.round(b.bottom),vh:innerHeight};})()");
    ok(fit.rowBottom <= fit.vh, 'and the title still fits the window with it (' + JSON.stringify(fit) + ')');
    await shot('a1-title');
    /* Google answers a moment later: a wheel turns where the rows will be,
       and goes when they come. */
    await ev("window.__boardDelay=800;1");
    await clickFor('#title-best', '#screen-board');
    var wl = await ev("(function(){var w=document.querySelector('#board-list .board-loading'),r=w&&w.getBoundingClientRect();" +
      "return {wheel:!!(w&&w.querySelector('.board-wheel')),role:w&&w.getAttribute('role'),text:w&&w.textContent,h:r?Math.round(r.height):0," +
      "note:!document.getElementById('board-note').classList.contains('hidden'),rows:document.querySelectorAll('#board-list .board-row').length};})()");
    ok(wl.wheel && wl.role === 'status' && /Loading/.test(wl.text) && wl.h >= 150 && !wl.note && wl.rows === 0,
       'while Google answers, a wheel turns where the rows will be (' + JSON.stringify(wl) + ')');
    await sleep(1100);
    ok(await ev("!document.querySelector('#board-list .board-loading') && document.querySelectorAll('#board-list .board-row').length > 0"),
       'and goes when the rows come');
    await ev("window.__boardDelay=0;1");
    await sleep(300);
    var bd = await ev("(function(){var q=function(s){return document.querySelectorAll('#board-list '+s);};" +
      "var on=document.querySelector('.q-opt[data-span].on');" +
      "return {rows:q('.board-row').length,cups:q('.board-place svg').length," +
      "nums:Array.prototype.map.call(q('.board-place.num'),function(e){return e.textContent;})," +
      "me:Array.prototype.map.call(q('.board-row.me .board-who'),function(e){return e.textContent;})," +
      "gap:q('.board-gap').length,tops:__board.tops.slice(),on:on&&on.getAttribute('data-span')};})()");
    ok(bd.rows === 101 && bd.cups === 3, 'the button opens the game\'s own board: places 1 to 100, a cup for each of the first three (' + bd.rows + ' rows, ' + bd.cups + ' cups)');
    ok(bd.nums.slice(0, 2).join(',') === '4,5' && bd.nums[96] === '100' && bd.nums[97] === '345',
       'then the places to 100, and the player\'s own after them with their real place (' + bd.nums.slice(-2).join(',') + ')');
    ok(bd.gap === 0 && bd.me.join() === 'Me' && await ev("document.querySelector('#board-list .board-row:last-child').classList.contains('me')"),
       'the 101st row, marked as theirs');
    var scr = await ev("(function(){var l=document.getElementById('board-list'),p=document.querySelector('#screen-board .panel').getBoundingClientRect();" +
      "return {sh:l.scrollHeight,ch:l.clientHeight,ov:getComputedStyle(l).overflowY,top:l.scrollTop,back:document.getElementById('btn-back').getBoundingClientRect().bottom<=innerHeight&&!document.getElementById('btn-back').classList.contains('hidden')};})()");
    ok(scr.sh > scr.ch && scr.ov === 'auto' && scr.back,
       'the list scrolls inside the panel, Back still in view (' + JSON.stringify(scr) + ')');
    ok(scr.top > 0, 'and opens scrolled to the player\'s own row');
    ok(!(await ev("!!document.querySelector('[data-action=\"board-google\"]')")), 'no button to Google\'s own board');
    ok(bd.tops[0] === 'all' && bd.on === 'season', 'the season comes first (1.3.20); Play Games has none, so its board of all time is shown');
    ok(/season's board can't be reached/.test(await ev("document.getElementById('board-note').textContent")) &&
       /Season \d+ · ends in|Season 1 starts in/.test(await ev("document.getElementById('board-season').textContent")),
       'and says so, under the countdown to the season\'s end (' + await ev("document.getElementById('board-season').textContent") + ')');
    ok((await ev("__board.submits")).indexOf(4200) >= 0,
       'the best already in the save is sent to the board (' + JSON.stringify(await ev("__board.submits")) + ')');
    var rowFit = await ev("Array.prototype.every.call(document.querySelectorAll('#board-list .board-row'),function(r){" +
      "var s=r.querySelector('.board-score').getBoundingClientRect(),b=r.getBoundingClientRect();" +
      "return s.width>0&&s.right<=b.right+0.5&&b.height>=44;})");
    ok(rowFit, 'a long name leaves the score on its row, and every row is a finger tall');
    /* 1.3.0: the cards. Three players carry one (a tag with their best),
       the player's own row shows theirs as it is now. */
    await sleep(800);
    var av = await ev("(function(){var r=document.querySelectorAll('#board-list .board-row');return {first:!!r[0].querySelector('.board-av canvas'),gold:r[0].querySelector('.board-av').classList.contains('pf-gold'),fourth:r[3].querySelector('.board-av').classList.contains('none'),me:!!document.querySelector('#board-list .board-row.me .board-av canvas')};})()");
    ok(av.first && av.gold && av.fourth && av.me,
       'rows with a card show its creature in its frame, rows without one an empty ring, and the player\'s own row theirs (' + JSON.stringify(av) + ')');
    ok(await ev("document.querySelectorAll('#board-list .board-row')[1].querySelector('.board-av').classList.contains('pf-aurora')"),
       'a player who ran this week with a newer card shows it on the all-time board, not the card of their best (reported, 19 Nov 2026)');
    ok(await ev("document.querySelectorAll('#board-list .board-row')[2].querySelector('.board-av').classList.contains('pf-snow')"),
       'and the cards board (1.3.1) comes first: a card changed a moment ago is what everyone sees');
    var cs = await ev("(function(){var c=__board.cards,P=window.ICEDASH_PLATFORM;return {n:c.length,tag:c.length?(c[c.length-1].tag||c[c.length-1].ctx):null,mine:P&&P.boardCard?P.boardCard():0,up:c.every(function(x,i){return !i||x.score>c[i-1].score;}),score:c.length?c[c.length-1].score:0};})()");
    ok(cs.n >= 1 && (cs.tag === cs.mine.toString(36) || cs.tag === String(cs.mine)) && cs.up && cs.score > 2e7,
       'the player\'s own card has gone to the cards board, its score the time (only ever growing) (' + JSON.stringify(cs) + ')');
    await click('#board-list .board-row');
    ok(await waitFor('#sheet-prof', 2000) &&
       await ev("document.querySelector('#sheet-prof .pcard-name').textContent") === 'Pingu' &&
       await ev("document.querySelector('#sheet-prof .pcard-av').classList.contains('pf-gold')") &&
       /Legend/.test(await ev("document.querySelector('#sheet-prof .pcard-title').textContent")),
       'a tap on a row opens that player\'s card: name, frame, title (' + (await ev("document.querySelector('#sheet-prof .pcard').innerText.replace(/\\n/g,' / ')")) + ')');
    ok(await ev("document.querySelectorAll('#sheet-prof .pcard-medals canvas').length") === 3 &&
       await ev("document.querySelector('#sheet-prof .pcard-medals canvas').getAttribute('aria-label')") === await ev("t('ach.dist5000.name')") &&
       await ev("!!document.querySelector('#sheet-prof .pcard-title canvas.pcard-tico')"),
       'and its three medals, in the order picked, and its title\'s icon');
    ok(await ev("!!document.querySelector('#sheet-prof .pcard.hero.hero-gold') && document.querySelectorAll('#sheet-prof .pcard-stats > span').length === 3 && document.querySelector('#sheet-prof .pcard-stats b').textContent === '#1'"),
       'the card is the big one from My profile, in its frame\'s colours, with the place and not the creatures');
    await shot('a1c-card');
    await click('#sheet-prof .sheet-x');
    await shot('a1b-board');
    await click('.q-opt[data-span="day"]');
    await sleep(200);
    ok((await ev("__board.tops")).slice(-1)[0] === 'day' && await ev("document.querySelectorAll('#board-list .board-row').length") === 0,
       'Today asks for the day');
    ok(/only public profiles/.test(await ev("document.getElementById('board-note').textContent")),
       'and a day without the player, whose best is in the save, says Play Games lists only public profiles');
    /* A private Play Games profile: the hundred come, the player's own row
       does not. The panel says the best is kept and why it is not there. */
    await ev("window.__boardHideMe=true;1");
    await click('.q-opt[data-span="season"]');
    await sleep(300);
    ok(await ev("document.querySelectorAll('#board-list .board-row').length") === 100, 'the season\'s tab with a private profile: the hundred of all time, without the player');
    await click('.q-opt[data-span="week"]');
    await sleep(300);
    var pv = await ev("(function(){var n=document.getElementById('board-note'),l=document.getElementById('board-list'),b=document.getElementById('btn-back');" +
      "return {rows:l.querySelectorAll('.board-row').length,me:l.querySelectorAll('.board-row.me').length,shown:!n.classList.contains('hidden'),text:n.textContent," +
      "above:n.getBoundingClientRect().bottom<=l.getBoundingClientRect().top+0.5,back:b.getBoundingClientRect().bottom<=innerHeight,list:Math.round(l.clientHeight)};})()");
    ok(pv.rows === 1 && pv.me === 0 && pv.shown && /Your best is saved/.test(pv.text) && pv.above && pv.back && pv.list >= 150,
       'a private profile: the week without the player, and above it a word that the best is saved but only public profiles are listed (' + JSON.stringify(pv) + ')');
    await shot('a1c-board-private');
    await ev("window.__boardHideMe=false;1");
    /* No network, and Play Games never answers: the wheel stops after a
       while and says so; a list that still comes is shown. */
    await ev("window.__boardDelay=15000;1");
    await click('.q-opt[data-span="week"]');
    await sleep(500);
    ok(await ev("!!document.querySelector('#board-list .board-loading')"), 'no answer yet: the wheel turns');
    await sleep(12200);
    var off = await ev("({wheel:!!document.querySelector('#board-list .board-loading'),note:document.getElementById('board-note').textContent})");
    ok(!off.wheel && /Can't reach/.test(off.note), 'twelve seconds without an answer: the wheel stops, and the panel says Google cannot be reached (' + JSON.stringify(off) + ')');
    await sleep(3000);
    ok(/only public profiles/.test(await ev("document.getElementById('board-note').textContent")), 'and the answer that comes after all is shown');
    await ev("window.__boardDelay=0;1");
    await clickFor('#btn-back', '#screen-title');

    await clickFor('[data-action="settings"]', '#screen-settings');
    var qa = await ev("Array.prototype.map.call(document.querySelectorAll('#screen-settings .q-sel[data-q]'),function(s){return s.getAttribute('data-q')+':'+s.value;}).join(' ')");
    var qn = await ev("(function(){var q=Game.qualityNow();return q.res+','+q.fx;})()");
    ok(qa === 'fx:2 res:2' && qn === '2,2',
       'the app starts a save with no graphics chosen at Low effects and Low sharpness (' + qa + ', in use ' + qn + ')');
    var links = await ev("Array.prototype.map.call(document.querySelectorAll('#screen-settings .set-link'),function(a){" +
      "var r=a.getBoundingClientRect();return a.textContent+' '+Math.round(r.height);})");
    ok(links.length === 2 && /Ad privacy/.test(links[1]), 'Settings has the privacy policy and the ad privacy choices (' + links.join(' | ') + ')');
    ok(await ev("(function(){var l=document.querySelector('#screen-settings .set-link'),b=document.getElementById('lang-open');" +
       "return !!l && !!b && !!(b.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING);})()"),
       'under the language, not between it and its heading');
    ok(links.every(function (l) { return +l.split(' ').pop() >= 44; }), 'both at least 44 px tall');
    await click('#screen-settings .set-link:last-of-type');
    await sleep(200);
    ok(await ev("__ads.privacy") === 1, 'which opens Google\'s ad privacy form');
    /* Test ads on this phone (the owner's, after the AdMob suspension):
       seven taps on the title turn them on, seven more off, and the ad
       loaded meanwhile is swapped for one of the new kind. */
    async function tapTitle(n) {
      await ev("(function(){var h=document.querySelector('#screen-settings .panel-title-text');" +
               "for(var i=0;i<" + n + ";i++)h.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));})();1");
      await sleep(300);
    }
    var p0 = await ev("__ads.prepared");
    ok(await ev("__ads.testing") === false, 'real ads to begin with');
    await tapTitle(6);
    ok(await ev("localStorage.getItem('icedash-testads')") === null, 'six taps on the Settings title do nothing');
    await tapTitle(1);
    ok(await ev("localStorage.getItem('icedash-testads')") === '1' && await ev("__ads.testing") === true && await ev("__ads.prepared") > p0,
       'the seventh turns test ads on for this phone, and a test ad is loaded in place of the real one');
    ok(/Test ads: ON/.test(await ev("document.querySelector('#screen-settings .panel-title-text').textContent")), 'the title says so');
    await sleep(2200);
    ok(!/Test ads/.test(await ev("document.querySelector('#screen-settings .panel-title-text').textContent")), 'and is itself again after two seconds');
    await tapTitle(7);
    ok(await ev("localStorage.getItem('icedash-testads')") === null && await ev("__ads.testing") === false,
       'seven more turn them off again, real ads loaded');
    await clickFor('#btn-back', '#screen-title');

    /* A phone with its display size turned up is 320 px across (the
       user's OPPO A9): on Trophies nothing lies over the words beside it,
       and the prize keeps room for its own. */
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 711, deviceScaleFactor: 2.25, mobile: true }, sid);
    await sleep(300);
    await clickFor('[data-action="trophies"]', '#screen-ach');
    await sleep(500);
    var narrow = await ev("(function(){var bad=0,owed=0,rows=document.querySelectorAll('.ach-row');rows.forEach(function(r){" +
      "var m=r.querySelector('.ach-mid').getBoundingClientRect(),g=r.querySelector('.ach-right').getBoundingClientRect();" +
      "if(r.classList.contains('owed'))owed++;if(g.left<m.right-1&&g.top<m.bottom-1&&g.bottom>m.top+1)bad++;});" +
      "var pm=document.querySelector('.prize-mid');return {rows:rows.length,owed:owed,bad:bad,mid:pm?Math.round(pm.getBoundingClientRect().width):null," +
      "wide:document.documentElement.scrollWidth<=innerWidth};})()");
    ok(narrow.rows > 20 && narrow.bad === 0 && narrow.wide && (narrow.mid === null || narrow.mid >= 120),
       '320 px across: no trophy\'s count or claim button lies over its words, and the prize\'s words have room (' + JSON.stringify(narrow) + ')');
    await clickFor('#btn-back', '#screen-title');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: P.w, height: P.h, deviceScaleFactor: 3, mobile: P.mobile }, sid);
    await sleep(300);


    /* A crash with no life in hand: the ad stands in for one. */
    async function crashOut() {
      for (var c = 0; c < 900 && (await ev("Game.isRunning() && Game.debug() && Game.debug().state==='run'")); c++)
        await sleep(20);
      for (var w = 0; w < 60 && !(await visible('#screen-revive')) && !(await visible('#screen-over')); w++)
        await sleep(100);
    }
    ok(await ev("__ads.prepared") >= 1, 'an ad is loaded ahead of need');
    await clickFor('#btn-free', '#hud');
    await crashOut();
    ok(await visible('#screen-revive'), 'a crash with no life in hand offers an ad instead');
    ok(await visible('[data-action="ad-life"]') && !(await visible('[data-action="use-life"]')) &&
       !(await visible('#revive-count')), 'with the ad button in place of the life');
    ok(/short ad/.test(await ev("document.getElementById('revive-sub').textContent")), 'and words saying so');
    await shot('a2-revive-ad');
    await click('[data-action="ad-life"]');
    for (var r2 = 0; r2 < 80 && !(await ev("Game.debug() && Game.debug().state==='run'")); r2++) await sleep(100);
    ok(await ev("__ads.shown") === 1, 'the ad plays');
    ok(await ev("Game.debug() && Game.debug().state==='run'"), 'and once it has paid he is back on the hill');
    ok(await ev("Game.debug().grace > 0 || Game.debug().invuln > 0"), 'safe for the first moments, as with a life');
    ok((await readSave()).lives === 0, 'no life was spent or given');

    /* Once a run: the next crash ends it. Fish in hand, so the results
       have something to double. */
    await ev("Game.debug().coins = 12; 1");
    await crashOut();
    ok(!(await visible('#screen-revive')) && await waitFor('#screen-over', 6000), 'the second crash ends the run: one ad revive a run');
    ok(await visible('#over-board'), 'a Freeride result offers the board');
    await clickFor('#over-board', '#screen-board');
    await clickFor('#btn-back', '#screen-over');
    ok(await visible('#screen-over'), 'and Back from the board comes back to the results');
    ok(await visible('#over-double'), 'and doubling the fish for an ad');
    await shot('a3-over');
    /* Fish picked up after the 12 count too, so the results say how many. */
    var won = +(/\+(\d+)/.exec(await ev("document.getElementById('over-earned').textContent")) || [0, 0])[1];
    var f0 = (await readSave()).fish;
    await click('#over-double button');
    await sleep(1200);
    var f1 = (await readSave()).fish;
    ok(won >= 12 && f1 - f0 === won, 'the ad pays the run\'s fish once more (+' + won + ': ' + f0 + ' -> ' + f1 + ')');
    ok(new RegExp('\\+' + 2 * won + '\\D').test(await ev("document.getElementById('over-earned').textContent")),
       'and the results say +' + 2 * won);
    ok(!(await visible('#over-double')), 'and the button is gone: once a run');
    var dbl = (await readSave()).adDbl;
    ok(dbl && dbl.n === 1 && dbl.key === await ev("dayKey()"), 'one of today\'s ten doubles is counted (' + JSON.stringify(dbl) + ')');
    await shot('a4-doubled');

    /* An ad closed before its end pays nothing. */
    await ev("window.__adSkip = true; 1");
    await clickFor('#screen-over [data-action="play"]', '#hud');
    await crashOut();
    ok(await visible('#screen-revive'), 'a new run, a new ad revive on offer');
    await click('[data-action="ad-life"]');
    await sleep(1200);
    ok(await visible('#screen-revive') && await ev("Game.debug().state==='crash'"), 'an ad closed early does not revive him');
    ok(await visible('[data-action="no-life"]'), 'and ending the run is still there');
    await clickFor('[data-action="no-life"]', '#screen-over');
    ok(await visible('#screen-over'), 'which ends it');

    /* Play's review card: only after a high point, a moment after the
       results, never into a new run, and once in the month. */
    /* the month's mark from an earlier walk in this browser profile would
       hold the card back: each walk starts without it */
    await ev("localStorage.removeItem('icedash-review');1");
    ok(await ev("__reviews") === 0, 'no review is asked for after an ordinary run');
    async function bestRun(n, quick) {
      await clickFor('#screen-over [data-action="play"]', '#hud');
      await ev("Game.debug().score = " + n + "; 1");
      await crashOut();
      if (await visible('#screen-revive')) await clickFor('[data-action="no-life"]', '#screen-over');
      ok(await visible('#new-best'), 'a new best of ' + n);
      if (quick) await clickFor('#screen-over [data-action="play"]', '#hud');
      await sleep(3200);
    }
    await bestRun(9000, true);
    ok(await ev("__reviews") === 0, 'straight into the next run: the card does not break into it');
    await ev("Game.debug().score = 15000; 1");
    await crashOut();
    if (await visible('#screen-revive')) await clickFor('[data-action="no-life"]', '#screen-over');
    await sleep(3200);
    ok(await ev("__reviews") === 1, 'a new best, with the results left up: Google\'s review card is asked for');
    await bestRun(20000);
    ok(await ev("__reviews") === 1, 'another best the same month does not ask again');

    /* The phone locked in the middle of a run (Capacitor's App pause):
       the run waits on the pause screen and the sound stops outright,
       until the app is back. The tune once went on behind the lock. */
    await ev("(function(){var A=window.AudioContext,s=A.prototype.suspend;" +
      "A.prototype.suspend=function(){window.__ac=this;return s.apply(this,arguments);};return 1;})()");
    await clickFor('#screen-over [data-action="play"]', '#hud');
    await sleep(300);
    await ev("__fire('pause'); 1");
    await sleep(300);
    ok(await visible('#screen-pause') && await ev("Game.isPaused()"), 'the phone locked mid-run: the run waits on the pause screen');
    ok(await ev("!!window.__ac && __ac.state") === 'suspended', 'and the sound stops (' + await ev("window.__ac && __ac.state") + ')');
    await ev("__fire('resume'); 1");
    await sleep(300);
    ok(await ev("__ac.state") === 'running', 'back in the app, the sound comes back (' + await ev("__ac.state") + ')');
    ok(await visible('#screen-pause') && await ev("Game.isPaused()"), 'and the run still waits for the player');
    await clickFor('#screen-pause [data-action="resume"]', '#hud');
    await ev("__fire('pause'); 1");
    await sleep(300);
    ok(await ev("__ac.state") === 'suspended' && await visible('#screen-pause'), 'locked again: paused and silent again');
    await ev("__fire('resume'); 1");
    await sleep(300);

    /* The save in the cloud (Play Games saved games). The cloud had none,
       so it was given this one, put together a few seconds at a time and
       sent at once when the app went out of sight. */
    var cs = await ev("__cloud.saves.map(function(c){var o=JSON.parse(c.data);return o.runs+':'+c.progress;})");
    var runsNow = (await readSave()).runs;
    ok(await ev("__cloud.loads") === 1 && cs.length >= 1 && cs.length < 12,
       'the cloud is asked once at the start, then given the save, a few at a time (' + cs.length + ' sends)');
    ok(cs[cs.length - 1].split(':')[0] == runsNow && +cs[cs.length - 1].split(':')[1] >= runsNow * 100000,
       'the last one as it is now, its progress counted from the runs (' + cs[cs.length - 1] + ')');

    /* Installed again on a phone with nothing on it: the save comes back
       from the cloud before anything is shown, and the graphics stay this
       phone's own. */
    var fromCloud = JSON.stringify({ best: 31000, runs: 120, fish: 7777, gold: 9, owned: ['snowcap', 'mitten'],
      equipped: 'mitten', lang: 'en', tutDone: true, totFish: 5000, totTaps: 4321, since: Date.UTC(2026, 9, 30), gfx: { fx: 0, res: 0 }, comicSeen: { snowcap: true } });
    await ev("sessionStorage.setItem('fresh','1');sessionStorage.setItem('cloud'," + JSON.stringify(fromCloud) +
      ");localStorage.removeItem('icedash-save-v1');Game.stop&&Game.stop();1");
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/android.html' }, sid);
    await sleep(2000);
    var back = await readSave();
    ok(back.runs === 120 && back.fish === 7777 && back.best === 31000 && back.equipped === 'mitten' && back.owned.indexOf('mitten') >= 0,
       'installed again: the fish, the creatures and the best come back from the cloud (' + back.runs + ' runs, ' + back.fish + ' fish)');
    ok(await visible('#screen-title') && !(await visible('#screen-comic')) && !(await visible('#hud')),
       'and the title is shown, not the comic and the tutorial of a new player');
    ok(back.since === Date.UTC(2026, 9, 30) && back.totTaps === 4321,
       'and with them the day he first played and every tap he has made (11 Dec 2026: kept with his account; ' + back.since + ', ' + back.totTaps + ' taps)');
    ok(back.gfx.fx === 2 && back.gfx.res === 2 && await ev("(function(){var q=Game.qualityNow();return q.res+','+q.fx;})()") === '2,2',
       'the graphics stay this phone\'s own, Low and Low');
    await ev("sessionStorage.removeItem('cloud');sessionStorage.removeItem('fresh');1");

    /* The transfer code (1.3.15): this phone's progress out as a code, and
       an iPhone's in by its code, shown first and taken only on Replace. */
    await clickFor('#screen-title [data-action="settings"]', '#screen-settings');
    ok(await visible('#set-xfer'), 'Settings offers the transfer code');
    await clickFor('[data-action="xfer-out"]', '#sheet-xfer');
    await sleep(300);
    var up = await ev("__srv.xferUp?JSON.parse(__srv.xferUp):null");
    ok(up && up.runs === 120 && up.fish === 7777 && await ev("document.getElementById('xfer-code').textContent") === 'K7M-4QXP',
       'Get a code: the whole save goes up, and its code is shown (' + await ev("document.getElementById('xfer-code').textContent") + ')');
    await shot('xfer-out');
    await click('#sheet-xfer .sheet-x');
    var fromIos = JSON.stringify({ best: 88000, runs: 40, fish: 123, gold: 456, owned: ['snowcap', 'mitten', 'aurora'], equipped: 'aurora',
      lang: 'en', tutDone: true, lv: { mitten: 6 }, up: { rush: 9 }, since: Date.UTC(2026, 10, 2), boardBest: 88000, cardSent: 99, gfx: { fx: 0, res: 0 } });
    await ev("sessionStorage.setItem('xferSave'," + JSON.stringify(fromIos) + ");__cloud.saves=[];1");
    await clickFor('[data-action="xfer-in"]', '#xfer-inbox');
    await ev("(function(){var i=document.getElementById('xfer-input');i.value='zzz-zzzz';})()");
    await click('#xfer-check');
    await sleep(300);
    ok(/wrong/.test(await ev("document.getElementById('xfer-msg').textContent")) && (await readSave()).runs === 120,
       'a wrong code says so, and nothing changes');
    await click('#xfer-input');
    await ev("document.getElementById('xfer-input').value='';1");
    await cdp.send('Input.insertText', { text: 'k7m 4qxp' }, sid);
    ok(await ev("document.getElementById('xfer-input').value") === 'k7m 4qxp', 'the code can be typed, W and space and all, without a tap reaching the hill');
    await click('#xfer-check');
    await sleep(300);
    var holds = await ev("document.getElementById('xfer-holds').textContent");
    ok(await visible('#xfer-sure') && /88 000/.test(holds) && /Creatures: 3/.test(holds) && (await readSave()).runs === 120,
       'the right code shows what it holds before anything changes (' + holds + ')');
    await shot('xfer-sure');
    await click('#xfer-take');
    await sleep(600);
    var moved = await readSave();
    ok(moved.runs === 40 && moved.best === 88000 && moved.equipped === 'aurora' && moved.lv.mitten === 6 && moved.up.rush === 9,
       'Replace: the iPhone\'s progress is here, creature levels and Market upgrades too');
    ok(moved.gfx.fx === 2 && moved.gfx.res === 2 && moved.since === Date.UTC(2026, 9, 30) && moved.xfer > 0,
       'this phone keeps its graphics and the earlier first day, and the save is marked as brought by a code');
    ok((await ev("__board.submits")).indexOf(88000) >= 0, 'and its best goes up to this phone\'s board afresh');
    var cl = await ev("__cloud.saves.length?__cloud.saves[__cloud.saves.length-1]:null");
    ok(cl && cl.force === true && JSON.parse(cl.data).runs === 40 && await ev("__srv.xferDone") === 'K7M4QXP',
       'it goes to this phone\'s cloud at once, over the bigger save there, and the code is spent');
    await click('#sheet-xfer .sheet-x');
    /* the cloud still holding the old save with more runs does not take it back */
    var oldCloud = JSON.stringify({ best: 31000, runs: 120, fish: 7777, owned: ['snowcap'], tutDone: true });
    await ev("sessionStorage.setItem('fresh','1');sessionStorage.setItem('cloud'," + JSON.stringify(oldCloud) + ");Game.stop&&Game.stop();1");
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/android.html' }, sid);
    await sleep(2000);
    var after = await readSave();
    ok(after.runs === 40 && after.best === 88000, 'started again with the old save in the cloud: the moved progress stays (' + after.runs + ' runs)');
    ok(await ev("__cloud.saves.length?JSON.parse(__cloud.saves[__cloud.saves.length-1].data).runs:0") === 40 &&
       await ev("__cloud.saves[__cloud.saves.length-1].force") === true, 'and goes back over the cloud\'s, written all the same');
    await ev("sessionStorage.removeItem('cloud');sessionStorage.removeItem('xferSave');sessionStorage.removeItem('fresh');1");

    /* Place 123 456 on a phone 320 px across: the plaque stays one line,
       the word "points" giving way; at place 345 it keeps the word. */
    async function plaqueAt(rank) {
      await ev("sessionStorage.setItem('rank','" + rank + "');localStorage.removeItem('icedash-rank-s');1");
      await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/android.html' }, sid);
      await sleep(2500);
      return ev("(function(){var p=document.getElementById('title-best'),a=p.querySelector('.bp-text'),b=document.getElementById('bp-rank');" +
        "return {num:document.getElementById('bp-rank-num').textContent,line:b.offsetTop-a.offsetTop<=10,unit:getComputedStyle(document.getElementById('bp-unit')).display!=='none'," +
        "inside:p.getBoundingClientRect().right<=innerWidth};})()");
    }
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 711, deviceScaleFactor: 2.25, mobile: true }, sid);
    var big = await plaqueAt(123456), small = await plaqueAt(345);
    ok(big.num.replace(/\s/g, '') === '#123456' && big.line && !big.unit && big.inside, '320 px across, place 123 456: one line, without the word points (' + JSON.stringify(big) + ')');
    /* 1.3.3: My profile's avatar sits beside the plaque, so at 320 px the
       word may go for a short place too; one line, inside, either way */
    ok(small.num === '#345' && small.line && small.inside, 'and place 345 too: one line, inside (' + JSON.stringify(small) + ')');
    await ev("sessionStorage.removeItem('rank');1");
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: P.w, height: P.h, deviceScaleFactor: 3, mobile: P.mobile }, sid);

    /* A newer version in the store (1.3.3): the banner with what is new on
       the title, once a version; Update puts up Play's own update; a version
       older than the store's min cannot put it away; a phone Play has no
       update for yet hears nothing. */
    async function updStart(json, playHas) {
      await ev("sessionStorage.setItem('appVer','1.3.2');sessionStorage.setItem('updJson'," + JSON.stringify(JSON.stringify(json)) +
        ");sessionStorage.setItem('playHas','" + (playHas === false ? '0' : '1') + "');1");
      await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/android.html' }, sid);
      await sleep(4500);
    }
    var updJson = { android: { version: '1.3.3', min: '' }, ios: { version: '1.3.3', min: '' },
                    notes: { en: ['Geysers: they throw you up the hill', 'Two fish in a round of ice'], ro: ['Gheizerele te aruncă'] } };
    await ev("localStorage.removeItem('icedash-update-seen');1");
    await updStart(updJson);
    ok(await waitFor('#sheet-update', 8000) && await visible('#screen-title'), 'a newer version in the store: the banner comes up over the title');
    ok(await ev("document.querySelectorAll('#sheet-update-notes li').length") === 2 &&
       /1\.3\.3/.test(await ev("document.getElementById('sheet-update').getAttribute('data-ver')")),
       'with what is new, in the player\'s language (' + await ev("document.getElementById('sheet-update').getAttribute('data-ver')") + ')');
    /* 15 Dec 2026, the owner: no version number for the players to read,
       a note's title above its sentence, and seen only once put away */
    ok(!/1\.3\.3/.test(await ev("document.getElementById('sheet-update').innerText")) &&
       await ev("document.querySelectorAll('#sheet-update-notes li .upd-what').length") === 1 &&
       await ev("document.querySelector('#sheet-update-notes .upd-what').textContent") === 'Geysers',
       'no version number on it, and "Title: sentence" shows the title above in bold');
    await updStart(updJson);
    ok(await waitFor('#sheet-update', 8000), 'left with it up, never put away: it comes up again at the next start');
    ok(await visible('#sheet-update .upd-later') && await visible('#sheet-update .sheet-x'), 'and Later and the cross to put it away');
    await click('#sheet-update-go');
    await sleep(300);
    ok(await ev("__upd.starts") === 1, 'Update puts up Play\'s own update screen');
    await click('#sheet-update .upd-later');
    await sleep(300);
    ok(!(await visible('#sheet-update')), 'Later puts it away');
    await updStart(updJson);
    ok(!(await visible('#sheet-update')), 'and it does not come back for the same version');
    updJson.android.min = '1.3.3';
    await updStart(updJson);
    ok(await visible('#sheet-update') && !(await visible('#sheet-update .upd-later')) && await visible('#sheet-update-must'),
       'older than the store\'s min: it comes back every start, with no Later');
    await ev("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));1");
    await sleep(300);
    ok(await visible('#sheet-update'), 'and Back (Esc) does not put it away');
    updJson.android.min = '';
    await ev("localStorage.removeItem('icedash-update-seen');1");
    await updStart(updJson, false);
    ok(!(await visible('#sheet-update')), 'Play has no update for this phone yet: nothing is shown');
    /* a link from a store's event card (11 Dec 2026): icedasher://event/<id>
       opens that event's page; anything else is ignored */
    await ev("__fire('appUrlOpen',{url:'icedasher://event/nosuch'});__fire('appUrlOpen',{url:'https://example.com/event/anime2027'});1");
    await sleep(1500);
    ok(await visible('#screen-title') && !(await visible('#screen-event')), 'a link to no event, or not the game\'s own: the title stays');
    await ev("__fire('appUrlOpen',{url:'icedasher://event/anime2027'});1");
    await sleep(1500);
    ok(await visible('#screen-event') && await ev("document.getElementById('screen-event').classList.contains('ev-anime')"),
       'icedasher://event/anime2027 opens the ANIME event\'s page');
    await clickFor('#btn-back', '#screen-title');
    await ev("sessionStorage.removeItem('appVer');sessionStorage.removeItem('updJson');sessionStorage.removeItem('playHas');localStorage.removeItem('icedash-update-seen');1");
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/android.html' }, sid);
    await sleep(2000);

    /* One board for both phones (1.3.5): once the player is proven to the
       game's server, the board's rows, the player's place and the cards
       come from it; a run goes up with its metres
       and seconds, the save's best once; the server out of reach, the board
       is Play Games' as before. */
    await ev("sessionStorage.setItem('srv','1');localStorage.removeItem('icedash-srv');localStorage.removeItem('icedash-srv-run');1");
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/android.html' }, sid);
    await sleep(2500);
    var sv = await ev("({srv:__srv,keep:JSON.parse(localStorage.getItem('icedash-srv')||'null'),best:JSON.parse(localStorage.getItem('icedash-save-v1')).best})");
    ok(sv.srv.auths === 1 && sv.srv.proof && sv.srv.proof.code === 'c1' && sv.keep && sv.keep.k === 'kME' && sv.keep.token === 'tok',
       'the shared board: the player proven once at the start with Play Games\' code, the token kept (' + JSON.stringify(sv.keep) + ')');
    ok(sv.srv.gets.some(function (g) { return /^\/v1\/top\?span=season/.test(g); }),
       'and the rows fetched at the start, before the board is opened (' + sv.srv.gets.join(' ') + ')');
    ok(sv.srv.scores.length === 1 && sv.srv.scores[0].kind === 'best' && sv.srv.scores[0].score === sv.best && sv.keep.imported,
       'the save\'s best goes up once, as the player\'s start (' + JSON.stringify(sv.srv.scores) + ')');
    await clickFor('#title-best', '#screen-board');
    await sleep(1200);
    var sb = await ev("(function(){var r=document.querySelectorAll('#board-list .board-row');return {n:r.length," +
      "names:Array.prototype.map.call(r,function(x){return x.querySelector('.board-who').textContent;})," +
      "me:Array.prototype.map.call(document.querySelectorAll('#board-list .board-row.me .board-who'),function(x){return x.textContent;})," +
      "plat:document.querySelectorAll('#board-list .board-plat').length};})()");
    ok(sb.n === 3 && sb.names.join() === 'Ana,Vitalie,Ion' && sb.me.join() === 'Vitalie' && sb.plat === 0,
       'the rows come from the shared board: both phones on it, no mark of whose phone (the owner, 23 Nov 2026), the player\'s own row marked (' + JSON.stringify(sb) + ')');
    await shot('a9-shared-board');
    /* opened again within the half minute: fetched afresh all the same,
       past the server's cache (the owner, 12 Dec 2026) */
    var g0 = await ev("__srv.gets.filter(function(g){return /^\\/v1\\/top\\?span=season/.test(g);})");
    await ev("(function(){var b=document.querySelector('[data-action=board]');b.click();return 1;})()");
    await sleep(1200);
    var g1 = await ev("__srv.gets.filter(function(g){return /^\\/v1\\/top\\?span=season/.test(g);})");
    ok(g1.length > g0.length && g1[g1.length - 1] !== g0[g0.length - 1] && /[?&]t=\d+/.test(g1[g1.length - 1]),
       'the board opened again at once: its rows fetched afresh, past the server\'s cache (' + g1.slice(-2).join(' ') + ')');
    /* the taps on another player's card (the owner, 12 Dec 2026): from the
       shared board; a row with none (an older app) shows none */
    var cardStats = "(function(){var s=document.querySelectorAll('#sheet-prof .pcard-stats > span');return {n:s.length," +
      "four:document.querySelector('#sheet-prof .pcard-stats').classList.contains('four')," +
      "last:s.length?s[s.length-1].querySelector('small').textContent+'='+s[s.length-1].querySelector('b').textContent:''};})()";
    await click('#board-list .board-row');
    await waitFor('#sheet-prof', 2000);
    var ts = await ev(cardStats);
    ok(ts.n === 4 && ts.four && ts.last === 'Taps=1.2k', 'another player\'s card shows their taps from the shared board, the four in two rows (' + JSON.stringify(ts) + ')');
    await shot('a9b-taps-card');
    await click('#sheet-prof .sheet-x');
    await sleep(300);
    await ev("document.querySelectorAll('#board-list .board-row')[2].click();1");
    await waitFor('#sheet-prof', 2000);
    ts = await ev(cardStats);
    ok(ts.n === 3 && !ts.four && !/Taps/.test(ts.last), 'one the board has no taps for shows none (' + JSON.stringify(ts) + ')');
    await click('#sheet-prof .sheet-x');
    await sleep(300);
    await ev("document.querySelector('#board-list .board-row.me').click();1");
    await waitFor('#sheet-prof', 2000);
    ts = await ev(cardStats);
    var myTaps = await ev("ICEDASH_PLATFORM.boardTaps()");
    ok(ts.n === 4 && ts.last === 'Taps=' + (myTaps < 1000 ? String(myTaps) : (Math.floor(myTaps / 100) / 10).toFixed(1).replace(/\.0$/, '') + 'k'), 'the player\'s own row shows their own, from the save (' + JSON.stringify(ts) + ', ' + myTaps + ')');
    await click('#sheet-prof .sheet-x');
    await sleep(300);
    var gets = await ev("__srv.gets.slice()");
    ok(gets.some(function (g) { return /^\/v1\/top\?span=season&t=\d+$/.test(g); }) && gets.indexOf('/v1/me') >= 0 && gets.some(function (g) { return /^\/v1\/cards/.test(g); }),
       'the top past the cache once the player has sent something, the place and the cards from it too (' + gets.join(' ') + ')');
    await ev("ICEDASH_PLATFORM.boardScore(4321,{secs:61.5,dist:1500});1");
    await sleep(400);
    var last = await ev("__srv.scores[__srv.scores.length-1]");
    ok(last && last.score === 4321 && last.dist === 1500 && last.secs === 61.5 && !last.kind && /^[0-9a-z]+$/.test(last.card || ''),
       'a run goes up with its metres, its seconds and the card (' + JSON.stringify(last) + ')');
    ok(await ev("__board.submits.indexOf(4321)>=0"), 'and to Play Games as before');
    ok(last && last.taps === await ev("ICEDASH_PLATFORM.boardTaps()"), 'and the player\'s taps (' + (last && last.taps) + ')');
    var tq = await ev("(function(){var P=ICEDASH_PLATFORM,n0=__srv.cards.length,keep=P.boardTaps,D0=Date.now;" +
      "P.tapsSend();var same=__srv.cards.length===n0;P.boardTaps=function(){return 98765;};P.tapsSend();var soon=__srv.cards.length===n0;" +
      "Date.now=function(){return D0()+130000;};P.tapsSend();Date.now=D0;P.boardTaps=keep;" +
      "return new Promise(function(r){setTimeout(function(){r({same:same,soon:soon,sent:__srv.cards.slice(n0)});},300);});})()");
    ok(tq.same && tq.soon && tq.sent.length === 1 && tq.sent[0].taps === 98765 && !tq.sent[0].card,
       'taps grown with no score go up alone, never sooner than two minutes after the last (' + JSON.stringify(tq) + ')');
    /* The seasons (1.3.20; the owner, 24 Dec 2026). The page's clock moved
       to 3 March 2027, Season 3: the new season's window comes up on the
       title, once, with the last season's place and the way to put its badge
       on the card; the board's Season tab counts down to the month's end; the
       plaque's place is the season's; a row's card shows its badge. */
    await ev("sessionStorage.setItem('srvClock',String(Date.UTC(2027,2,3,10,0,0)));1");
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/android.html' }, sid);
    for (var w9 = 0; w9 < 150 && !(await visible('#sheet-season')); w9++) await sleep(100);
    await sleep(400);
    var ns = await ev("(function(){var s=document.getElementById('sheet-season');return {up:!s.classList.contains('hidden')," +
      "title:document.getElementById('sheet-season-title').textContent,last:document.getElementById('sheet-season-last').textContent," +
      "left:document.getElementById('sheet-season-left').textContent,pic:!!document.querySelector('#sheet-season-badge svg.sbadge-4')," +
      "wear:!document.getElementById('sheet-season-wear').classList.contains('hidden'),seen:JSON.parse(localStorage.getItem('icedash-save-v1')).seasonSeen};})()");
    ok(ns.up && ns.title === 'Season 3 has begun!' && /Season 2 you finished in place 37 of 1.?240/.test(ns.last) &&
       /Season 3 · ends in 28 d 14 h/.test(ns.left) && ns.pic && ns.wear && ns.seen === 3,
       'a new season: its window on the title, the last season\'s place and badge, the time left, counted as shown (' + JSON.stringify(ns) + ')');
    await shot('a9c-season-news');
    await click('#sheet-season-wear');
    await sleep(500);
    ok(JSON.stringify(await ev("__srv.badge")) === '{"s":2,"p":37}' && await ev("!document.getElementById('sheet-season-worn').classList.contains('hidden')"),
       'Show it on my card: the badge goes to the server, and the window says it is on the card');
    await click('#sheet-season .upd-later');
    await sleep(500);
    var sp = await ev("({num:document.getElementById('bp-rank-num').textContent,lab:document.getElementById('bp-rank-lab').classList.contains('hidden')," +
      "ph:Math.round(document.getElementById('title-best').getBoundingClientRect().height),oh:Math.round(document.getElementById('btn-profile').getBoundingClientRect().height)})");
    ok(sp.num === '#2' && sp.lab && Math.abs(sp.ph - sp.oh) <= 2,
       'the plaque shows this season\'s place alone, one row as high as the avatar beside it (' + JSON.stringify(sp) + ')');
    await clickFor('#title-best', '#screen-board');
    await sleep(1200);
    var sbd = await ev("({on:document.querySelector('.q-opt[data-span].on').getAttribute('data-span'),left:document.getElementById('board-season').textContent," +
      "last:document.getElementById('board-season').classList.contains('last'),note:document.getElementById('board-note').textContent})");
    ok(sbd.on === 'season' && sbd.left === 'Season 3 · ends in 28 d 14 h' && !sbd.last && !sbd.note,
       'the board opens on the season, counting down to its end (' + JSON.stringify(sbd) + ')');
    await shot('a9d-season-board');
    await click('#board-list .board-row');
    await waitFor('#sheet-prof', 2000);
    ok(await ev("(function(){var b=document.querySelector('#sheet-prof .pcard-badge');return !!(b&&b.querySelector('svg.sbadge-1'))&&b.getAttribute('aria-label')==='Season 2 · place 1 of 1,240';})()") ||
       await ev("(function(){var b=document.querySelector('#sheet-prof .pcard-badge');return !!(b&&b.querySelector('svg.sbadge-1'))&&/Season 2 · place 1 of 1.?240/.test(b.getAttribute('aria-label'));})()"),
       'another player\'s card shows the badge they chose: Ana, first of Season 2');
    await click('#sheet-prof .sheet-x');
    await sleep(300);
    await ev("document.querySelector('#board-list .board-row.me').click();1");
    await waitFor('#sheet-prof', 2000);
    ok(await ev("!!document.querySelector('#sheet-prof .pcard-badge svg.sbadge-4')"), 'and the player\'s own, the one just put on');
    await click('#sheet-prof .sheet-x');
    await sleep(300);
    await clickFor('#btn-back', '#screen-title');
    await clickFor('#btn-profile', '#screen-profile');
    await sleep(500);
    await click('#prof-preview .pcard-badge');
    await waitFor('#sheet-badges', 2000);
    var bl = await ev("Array.prototype.map.call(document.querySelectorAll('#sheet-badges-list .badge-tile'),function(e){return e.getAttribute('data-badge')+(e.classList.contains('on')?'*':'');})");
    ok(bl.join() === '2:37:1240*,1:2:880', 'My profile: the badge on the card opens every badge the player has, the one shown ticked (' + bl.join() + ')');
    await shot('a9e-season-badges');
    await ev("document.querySelectorAll('#sheet-badges-list .badge-tile')[1].click();1");
    await sleep(500);
    ok(JSON.stringify(await ev("__srv.badge")) === '{"s":1,"p":2}', 'a tap on another shows that one instead');
    await click('#sheet-badges .sheet-x');
    await sleep(300);
    await clickFor('#btn-back', '#screen-title');
    await sleep(3000);
    /* (a page loaded again here would not tell: this walk writes its save
       afresh into every page it opens) */
    ok(!(await visible('#sheet-season')) && await ev("JSON.parse(localStorage.getItem('icedash-save-v1')).seasonSeen") === 3,
       'back on the title the window does not come again: the season is in the save as shown');
    await ev("sessionStorage.removeItem('srvClock');1");

    /* opened before the first proof has gone through (it takes a moment
       after the start): the board waits for it, and shows the shared rows
       with no tap on Today and back (the owner, 23 Nov 2026) */
    await ev("sessionStorage.setItem('srvDelay','2500');localStorage.removeItem('icedash-srv');1");
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/android.html' }, sid);
    for (var w8 = 0; w8 < 40 && !(await visible('#screen-title')); w8++) await sleep(100);
    await clickFor('#title-best', '#screen-board');
    await sleep(4500);
    var early = await ev("(function(){var r=document.querySelectorAll('#board-list .board-row');return {n:r.length,auth:__srv.auths," +
      "names:Array.prototype.map.call(r,function(x){return x.querySelector('.board-who').textContent;}).join()};})()");
    ok(early.n === 3 && early.names === 'Ana,Vitalie,Ion' && early.auth === 1,
       'the board opened before the first proof has gone through waits for it: the shared rows, no tap needed (' + JSON.stringify(early) + ')');
    await ev("sessionStorage.removeItem('srvDelay');1");
    await ev("sessionStorage.setItem('srvDown','1');1");
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/android.html' }, sid);
    await sleep(2500);
    await clickFor('#title-best', '#screen-board');
    await sleep(1500);
    ok(await ev("document.querySelectorAll('#board-list .board-row').length") === 101,
       'the server out of reach: the board is Play Games\' own, as before');
    await ev("sessionStorage.removeItem('srv');sessionStorage.removeItem('srvDown');localStorage.removeItem('icedash-srv');localStorage.removeItem('icedash-srv-run');1");
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/android.html' }, sid);
    await sleep(2000);

    /* Errors (1.3.5): the whole walk above left none in the phone's error
       log; one thrown on purpose, three times, is written down once, with
       where it was, and so is a promise nobody caught. */
    ok(await ev("JSON.stringify(ICEDASH_PLATFORM.errLog())") === '[]', 'no script error was written down over the whole walk');
    var errsBefore = errs.length;
    await ev("(function(){var s=document.createElement('script');" +
      "s.textContent='for(var i=0;i<3;i++)setTimeout(function(){null.boom;},0);Promise.reject(new Error(\"lost promise\"));';" +
      "document.head.appendChild(s);})();1");
    await sleep(500);
    var el = await ev("ICEDASH_PLATFORM.errLog()");
    ok(el.length === 2 && el[0].kind === 'error' && /boom/.test(el[0].msg) && /:\d+:\d+$/.test(el[0].src) && /boom/.test(el[0].stack) &&
       el[0].at === 'screen-title' && el[0].os === 'android' && /x/.test(el[0].scr) && el[0].lang === 'en',
       'a script error is written down once, with the file and line, the screen, the phone and the language (' + JSON.stringify(el[0]) + ')');
    ok(el[1] && el[1].kind === 'promise' && el[1].msg === 'lost promise', 'and a promise nobody caught (' + JSON.stringify(el[1]) + ')');
    var cr = await ev("window.__crash||null");
    ok(cr && cr.recs.length === 2 && cr.recs[0].message === el[0].msg && cr.recs[0].stacktrace && cr.recs[0].stacktrace[0].lineNumber === 1 &&
       cr.recs[1].message === 'lost promise' && cr.keys.at === 'screen-title' && cr.keys.lang === 'en' && cr.keys.kind === 'promise',
       'and both go to Crashlytics, with their stack and the screen as keys (' + JSON.stringify(cr && cr.recs[0]) + ')');
    errs.splice(errsBefore);
    await ev("localStorage.removeItem('icedash-errlog');1");

    ok(errs.length === 0, 'nothing on the console (' + (errs.length ? errs.join(' | ') : 'clean') + ')');
  }

  console.log('\n--- ' + P.name + ' ---\n');
  await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + (P.android ? '/android.html' : '/index.html') }, sid);
  for (var i = 0; i < 60 && !(await visible('#screen-title')); i++) await sleep(200);
  ok(await visible('#screen-title'), 'the title screen comes up');
  if (P.ios) { await iphoneWalk(); return errs; }
  if (P.android) { await androidWalk(); return errs; }
  ok(await ev("(function(){var e=document.getElementById('title-best');return !e.getAttribute('data-action')&&e.getAttribute('role')==='status'&&" +
     "document.getElementById('bp-rank').classList.contains('hidden')&&!document.getElementById('title-board');})()"),
     'no way to a leaderboard off Android: the best is only the best');
  ok(await ev("!!(window.Game && Game.isRunning)"), 'the engine is on the page');
  await shot('01-title');
  /* the whole title in the window without scrolling: the plaque at the top,
     the row of quiet buttons at the bottom */
  var fit = await ev("(function(){var s=document.getElementById('screen-title');s.scrollTop=0;" +
    "var b=document.querySelector('.row-three').getBoundingClientRect(),p=document.getElementById('title-best').getBoundingClientRect();" +
    "return {rowBottom:Math.round(b.bottom),plaqueTop:Math.round(p.top),vh:innerHeight};})()");
  ok(fit.rowBottom <= fit.vh && fit.plaqueTop > 0, 'the whole title fits the window, best score to bottom row (' + JSON.stringify(fit) + ')');

  /* The bug that was reported: Continue sitting there with nothing to
     continue. */
  ok(!(await visible('#resume-row')),
     'Continue is not offered when there is no run to continue');
  /* The seed holds 3000 fish and three creatures, so the shelf has
     something on it the purse can pay for. */
  ok(await visible('#market-badge'), 'the Market button says something on the shelf is affordable');
  var chip = await ev("document.getElementById('title-tasks').textContent");
  ok(/of 3|all done/.test(chip), 'and the title shows how today\'s tasks are going ("' + chip + '")');

  /* ---- the panels ---- */
  await clickFor('[data-action="help"]', '#screen-help');
  ok(await waitFor('#screen-help'), 'How to play opens');
  var hints = await ev("(function(){var li=document.querySelectorAll('#screen-help [data-hint]');var n=0;" +
    "li.forEach(function(e){var c=e.querySelector('canvas');if(c&&c.width>0)n++;});return {all:li.length,drawn:n,clock:!!document.querySelector('[data-hint=\"clock\"] canvas')};})()");
  ok(hints.drawn === hints.all && hints.clock, 'every line that names a thing has its picture, the time bubble included (' + hints.drawn + ' of ' + hints.all + ')');
  ok(await ev("document.querySelectorAll('#screen-help li').length >= 14"),
     'and it covers the hill (' + (await ev("document.querySelectorAll('#screen-help li').length")) + ' entries)');
  await shot('02-help');
  await cdp.send('Input.dispatchKeyEvent',
    { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }, sid);
  await sleep(250);
  ok(await waitFor('#screen-title'), 'Esc closes it');

  await clickFor('[data-action="settings"]', '#screen-settings');
  ok(await waitFor('#screen-settings'), 'Settings opens');
  await shot('03-settings');
  ok(await ev("!!document.querySelector('#lang-open .flag svg') && /English/.test(document.getElementById('lang-open').textContent)"),
     'Settings shows the language in use, with its flag');
  ok(await clickFor('#lang-open', '#sheet-lang') >= 0, 'a tap on it opens the list of languages');
  var langs = await ev("Array.from(document.querySelectorAll('#lang-row button')).map(b=>b.textContent.trim())");
  var flags = await ev("document.querySelectorAll('#lang-row .flag svg').length");
  ok(langs.length === 6 && flags === 6, 'all six are offered, each with its flag (' + langs.join(', ') + ')');
  await shot('03b-languages');
  await click('#lang-row [data-lang="ru"]');
  ok(!(await visible('#sheet-lang')), 'picking one closes the list');
  var ruTitle = await ev("document.querySelector('#screen-settings .panel-title-text').textContent.trim()");
  ok(/[Ѐ-ӿ]/.test(ruTitle), 'switching language changes the text on screen (' + ruTitle + ')');
  await shot('04-settings-ru');
  await clickFor('#lang-open', '#sheet-lang');
  await click('#lang-row [data-lang="ro"]');
  var roTitle = await ev("document.querySelector('#screen-settings .panel-title-text').textContent.trim()");
  ok(roTitle === 'Setări', 'Romanian is there too (' + roTitle + ')');
  /* ă, ș and ț come from their own cut of the font: it has to be the
     game's font that draws them, not whatever the device falls back to.
     A loaded face proves nothing — fonts.check() was true all the while
     the cut was never used — so each letter is measured instead. */
  ok(await notOwnGlyphs('★') === '★', 'the glyph check can tell a letter the font lacks (★)');
  var roMissing = await notOwnGlyphs('ăâîșțĂÂÎȘȚ');
  ok(roMissing === '', 'and the game font draws ă, â, î, ș and ț itself (' + (roMissing || 'all its own') + ')');
  await shot('04b-settings-ro');
  await clickFor('#lang-open', '#sheet-lang');
  await click('#lang-row [data-lang="de"]');
  var deTitle = await ev("document.querySelector('#screen-settings .panel-title-text').textContent.trim()");
  ok(deTitle === 'Einstellungen', 'German switches too (' + deTitle + ')');
  var latinMissing = await notOwnGlyphs('ñßãçüé¡¿öäÖÄÜ');
  ok(latinMissing === '', 'and the game font draws ñ ß ã ç ü ¡ ¿ itself (' + (latinMissing || 'all its own') + ')');
  /* the longest words: the title and the Market in German, Spanish and Portuguese */
  for (var lg of ['de', 'es', 'pt']) {
    await clickFor('#lang-open', '#sheet-lang');
    await click('#lang-row [data-lang="' + lg + '"]');
    await clickFor('#btn-back', '#screen-title');
    await sleep(300);
    /* the red badges sit over a button's corner on purpose; only words count */
    var over = await ev("(function(){var bd=document.querySelectorAll('#screen-title .badge, #screen-title .todo-dot, #screen-title .tag-new');bd.forEach(function(e){e.style.display='none';});" +
      "var bad=[];document.querySelectorAll('#screen-title .btn, #screen-title .mode-btn').forEach(function(b){if(b.offsetParent&&(b.scrollWidth>b.clientWidth+6))bad.push(b.textContent.trim().slice(0,20));});" +
      "bd.forEach(function(e){e.style.display='';});return bad;})()");
    ok(over.length === 0, lg + ': no title button overflows its words (' + (over.join(' | ') || 'all fit') + ')');
    await shot('01-title-' + lg);
    await clickFor('.row-three [data-action="settings"]', '#screen-settings');
  }
  await clickFor('#lang-open', '#sheet-lang');
  await click('#lang-row [data-lang="en"]');
  ok(/English/.test(await ev("document.getElementById('lang-open').textContent")), 'and back to English');
  /* The sound switch: it has to flip what it shows AND what is saved. */
  var sfx0 = await ev("JSON.parse(localStorage.getItem('icedash-save-v1')).sfx");
  await click('#t-sfx');
  var sfx1 = await ev("JSON.parse(localStorage.getItem('icedash-save-v1')).sfx");
  var shows = await ev("document.getElementById('t-sfx').classList.contains('on')");
  ok(sfx1 === !sfx0 && shows === sfx1, 'the Sounds switch turns sound ' + (sfx1 ? 'on' : 'off') +
     ' and shows it (' + sfx0 + ' -> ' + sfx1 + ')');
  await click('#t-sfx');
  /* Graphics: two lists, Effects (Off as well) and Sharpness, Auto by
     default; a level chosen is used at once, saved, and shown; Auto again
     gives the picture back to the device. */
  var qo = await ev("Array.prototype.map.call(document.querySelectorAll('#screen-settings .q-sel[data-q]'),function(s){" +
    "var r=s.getBoundingClientRect();return {q:s.getAttribute('data-q'),v:s.value,n:s.options.length,h:Math.round(r.height),w:Math.round(r.width),auto:s.options[0].textContent};})");
  ok(qo.length === 2 && qo[0].q === 'fx' && qo[0].n === 5 && qo[1].q === 'res' && qo[1].n === 4 &&
     qo.every(function (o) { return o.h >= 44 && o.w >= 44; }),
     'Settings has two lists, Effects with five levels (Off as well) and Sharpness with four, each at least 44 px (' + JSON.stringify(qo) + ')');
  ok(qo[0].v === 'auto' && qo[1].v === 'auto' && /^Auto · /.test(qo[0].auto), 'both start on Auto, which says the level it is using (' + qo[0].auto + ')');
  var fx0 = await ev("Game.qualityNow().fx");
  async function pick(q, v) {
    await ev("(function(){var s=document.querySelector('#screen-settings .q-sel[data-q=\"" + q + "\"]');s.value='" + v + "';s.dispatchEvent(new Event('change',{bubbles:true}));})()");
    await sleep(150);
  }
  await pick('fx', '2');
  var qs = JSON.parse(await ev("JSON.stringify({save:JSON.parse(localStorage.getItem('icedash-save-v1')).gfx,now:Game.qualityNow(),v:document.querySelector('.q-sel[data-q=\"fx\"]').value,light:document.getElementById('light').classList.contains('spare')})"));
  ok(qs.save.fx === 2 && qs.now.fx === 2 && qs.v === '2' && qs.light, 'Low effects is used at once, saved and shown (' + JSON.stringify(qs) + ')');
  await pick('fx', '3');
  ok(await ev("JSON.parse(localStorage.getItem('icedash-save-v1')).gfx.fx === 3 && Game.qualityNow().fx === 3"), 'and Off turns the effects off altogether');
  await pick('fx', 'auto');
  ok(await ev("JSON.parse(localStorage.getItem('icedash-save-v1')).gfx.fx === 'auto' && Game.qualityNow().fx === " + fx0), 'and Auto gives it back to the device');
  await clickFor('#btn-back', '#screen-title');
  ok(await waitFor('#screen-title'), 'Back returns to the title');

  await clickFor('[data-action="shop"]', '#screen-shop');
  ok(await waitFor('#screen-shop'), 'the Market opens');
  var cards = await ev("document.querySelectorAll('#shop-grid [data-pick]').length");
  var nSkins = await ev("SKINS.length");
  ok(cards === nSkins && nSkins >= 17, 'every creature is on the shelf (' + cards + ' of ' + nSkins + ')');
  var purse = await ev("(function(){var f=document.getElementById('wallet-fish'),g=document.getElementById('wallet-gold');" +
    "var a=f.getBoundingClientRect(),b=g.getBoundingClientRect();" +
    "return {gap:Math.round(b.left-a.right),row:Math.abs(a.top-b.top)<4,coins:document.querySelectorAll('.purse .coin').length," +
    "f:f.textContent,g:g.textContent};})()");
  ok(purse.coins === 2 && purse.gap >= 8 && purse.row && /^\d/.test(purse.f) && !/fish|gold/i.test(purse.f + purse.g),
     'the purse is two pills side by side, a fish and a number each, apart (' + JSON.stringify(purse) + ')');
  ok(await ev("!document.querySelector('#shop-grid .skin-name, #shop-grid .skin-perk, #shop-grid button button')"),
     'the shelf is pictures: no names or perks written on the tiles');
  ok(await ev("!!document.querySelector('#shop-grid [data-pick=\"seal\"] .tag-worn')"),
     'the creature being ridden is marked on its tile');
  await shot('05-market');
  /* A tap on a tile opens its window, with the words and the button. */
  ok(await clickFor('#shop-grid [data-pick="mitten"]', '#sheet-skin') >= 0, 'a tap on a creature opens its window');
  var sk = await ev("({n:document.getElementById('sheet-skin-name').textContent," +
                    "p:document.getElementById('sheet-skin-perk').textContent," +
                    "b:document.getElementById('sheet-skin-btn').textContent})");
  ok(sk.n && sk.p.length > 10 && sk.b === 'Choose',
     'with its name, what it does, and Choose for one already owned (' + JSON.stringify(sk) + ')');
  await shot('05b-market-sheet');
  await click('#sheet-skin-btn');
  await sleep(150);
  ok((await readSave()).equipped === 'mitten' && !(await visible('#sheet-skin')) &&
     await ev("!!document.querySelector('#shop-grid [data-pick=\"mitten\"] .tag-worn')"),
     'Choose puts it on, closes the window, and the tick moves to its tile');
  /* the one being ridden: a plain tag in its window, no button to press */
  await clickFor('#shop-grid [data-pick="mitten"]', '#sheet-skin');
  ok(await visible('#sheet-skin-tag') && !(await visible('#sheet-skin-btn')),
     'its window shows a Chosen tag, not a button that does nothing');
  ok(await clickFor('.sheet-x', null) >= 0 && !(await visible('#sheet-skin')), 'the cross closes the window');
  await clickFor('#shop-grid [data-pick="seal"]', '#sheet-skin');
  await click('#sheet-skin-btn');
  await sleep(150);
  ok((await readSave()).equipped === 'seal' && !(await visible('#sheet-skin')), 'and choosing back works the same way');
  var unowned = await ev("(function(){var e=document.querySelector('#shop-grid .tag-price.can');return e?e.parentNode.getAttribute('data-pick'):null;})()");
  ok(unowned, 'an affordable creature shows its price on the tile (' + unowned + ')');
  await clickFor('#shop-grid [data-pick="' + unowned + '"]', '#sheet-skin');
  var buyTxt = await ev("document.getElementById('sheet-skin-btn').textContent");
  ok(/^(Buy|Take)/.test(buyTxt) && await ev("!document.getElementById('sheet-skin-btn').disabled"),   // Take: the pika is free since the starter tour
     'and its window offers to buy it (' + buyTxt.replace(/\s+/g, ' ') + ')');
  await clickFor('#btn-back', null);
  ok(!(await visible('#sheet-skin')) && await visible('#screen-shop'),
     'the back arrow closes the window first, leaving the Market open');
  /* The way out of the Market must not be a scroll away. The arrow is
     checked where it is, at the top of the window, with the shelf scrolled
     to the middle the way a player looking at one animal leaves it. */
  await ev("(function(){var s=document.querySelector('#screen-shop');s.scrollTop=s.scrollHeight/2;})()");
  var arrow = await ev("(function(){var e=document.querySelector('#btn-back');" +
    "if(!e||e.classList.contains('hidden'))return null;var r=e.getBoundingClientRect();" +
    "return {top:r.top,bottom:r.bottom,left:r.left,w:r.width,vh:innerHeight};})()");
  /* on screen with the shelf scrolled, and in the bottom-left corner: the
     top edge belongs to the platform's own controls */
  ok(arrow && arrow.bottom <= arrow.vh && arrow.top > arrow.vh * 0.6 && arrow.left < 40 && arrow.w >= 44,
     'the back arrow is on screen in the Market, bottom-left, without scrolling (' + JSON.stringify(arrow) + ')');
  ok(await clickFor('#btn-back', '#screen-title') >= 0, 'and it leaves the Market');
  ok(!(await visible('#btn-back')), 'and it is gone again on the title');
  /* the badge said something new was affordable; having looked, it is out,
     though the purse could still buy it */
  ok(await ev("(function(){var b=document.getElementById('market-badge');return b.classList.contains('hidden') || (b.classList.contains('badge-dot') && b.textContent !== '!');})()"),
     'and the Market\'s ! is out once the shelf has been seen (the daily chest\'s count stays until it is opened)');

  ok(await visible('#ach-badge'), 'the Trophies button says a reward is waiting');
  await clickFor('[data-action="trophies"]', '#screen-ach');
  ok(await waitFor('#screen-ach'), 'Trophies opens');
  /* Earned trophies wait to be paid: one claimed by hand, the rest at once. */
  var owed = await ev("document.querySelectorAll('#ach-list [data-claim]').length");
  ok(owed >= 2 && await ev("document.querySelector('#ach-list .ach-row').classList.contains('owed')"),
     'earned trophies wait with a Claim button, at the top of the list (' + owed + ')');
  var claimId = await ev("document.querySelector('#ach-list [data-claim]').getAttribute('data-claim')");
  var f0 = (await readSave()).fish;
  var rew = await ev("ACHIEVEMENTS.filter(function(a){return a.id===" + JSON.stringify(claimId) + ";})[0].reward");
  await click('#ach-list [data-claim="' + claimId + '"]');
  var sv1 = await readSave();
  ok(sv1.fish === f0 + rew && sv1.claimed.indexOf(claimId) >= 0,
     'Claim pays that trophy\'s fish into the purse (' + f0 + ' -> ' + sv1.fish + ', +' + rew + ')');
  ok(!(await ev("!!document.querySelector('#ach-list [data-claim=\"" + claimId + "\"]')")), 'and only once: its button is gone');
  await shot('06a-trophies-claim');
  if (owed >= 3) {
    ok(await visible('#ach-claim-all'), 'with more than one left, Claim all is offered');
    await click('#ach-claim-all');
  } else {
    await click('#ach-list [data-claim]');
  }
  ok(await ev("document.querySelectorAll('#ach-list [data-claim]').length") === 0 && !(await visible('#ach-claim-all')),
     'and when everything is claimed, nothing is left waiting');
  var trophies = await ev("document.querySelectorAll('#ach-list > *').length");
  var nTasks = await ev("document.querySelectorAll('#tasks-list .task-row').length");
  ok(nTasks === 3, 'today\'s three tasks head the trophy list (' + nTasks + ')');
  var nAch = await ev("ACHIEVEMENTS.length");
  ok(trophies === nAch && nAch >= 30, 'every trophy is listed (' + trophies + ' of ' + nAch + ')');
  var raw = await ev("Array.from(document.querySelectorAll('#ach-list .ach-name')).filter(e=>e.textContent.indexOf('ach.')===0).length");
  ok(raw === 0, 'and every one has a name, not a key (' + raw + ' untranslated)');
  await shot('06-trophies');
  await clickFor('#btn-back', '#screen-title');
  ok(!(await visible('#ach-badge')), 'and the badge on the title goes out');

  await clickFor('[data-action="runs"]', '#screen-runs');
  ok(await waitFor('#screen-runs'), 'Known Lines opens');
  var lines = await ev("document.querySelectorAll('#runs-list > *').length");
  var nLines = await ev("COURSES.length");
  ok(lines === nLines && nLines >= 9, 'every marked line is listed (' + lines + ' of ' + nLines + ')');
  /* The seed has First Light done, so The Narrows is open and Gap Teeth is
     the next one locked: that row must say which line opens it. */
  var hint = await ev("Array.from(document.querySelectorAll('#runs-list .run-sub')).map(e=>e.textContent).join('|')");
  ok(/Finish The Narrows/.test(hint), 'the next locked line says which one to finish (' +
     (hint.split('|').filter(function (x) { return /Finish/.test(x); })[0] || 'none') + ')');
  await shot('07-lines');
  await clickFor('#btn-back', '#screen-title');

  /* the pause button for a left thumb (Settings, 17 Dec 2026): chosen,
     kept in the save, and the run's button is then on the left */
  await clickFor('[data-action="settings"]', '#screen-settings');
  ok(await ev("document.getElementById('set-pause').value") === 'right', 'Settings: the pause button starts on the right');
  await ev("(function(){var s=document.getElementById('set-pause');s.value='left';s.dispatchEvent(new Event('change'));})();1");
  ok((await readSave()).pauseLeft === true, 'Left is chosen and kept in the save');
  await clickFor('#btn-back', '#screen-title');

  /* ---- actually riding ---- */
  await click('#btn-free');
  await sleep(400);
  ok(await ev("Game.isRunning()"), 'Freeride starts');
  ok(await visible('#btn-menu'), 'and the pause button is on screen');
  var pb = await ev("(function(){var r=document.getElementById('btn-menu').getBoundingClientRect();return {l:Math.round(r.left),r:Math.round(r.right),b:Math.round(r.bottom),w:innerWidth,h:innerHeight};})()");
  ok(pb.l >= 16 && pb.r < pb.w / 2 && pb.b > pb.h * 0.8, 'on the left, near the bottom, as chosen (' + JSON.stringify(pb) + ')');
  /* Headless Chrome runs rAF well under sixty a second, so seven seconds
     of wall clock is not seven seconds of hill. What is being asked here
     is whether the taps steer — whether he is still going — not how fast
     the browser managed to animate. */
  var stillUp = await steerFor(7000);
  var dist = await ev("Game.debug() ? Math.round(Game.debug().dist/8) : -1");
  ok(stillUp && dist > 100,
     'tapping steers a real run (' + dist + 'm covered, ' +
     (stillUp ? 'still going' : 'ended early') + ')');
  await shot('08-run');
  /* The readout must hold still while its numbers change: it may only
     move when a number gains a digit. With proportional digits it used to
     shuffle a pixel or two every frame as the metres ticked over. */
  var hudMoves = 0, hudSamples = 0, lastH = null;
  for (var hs = 0; hs < 80; hs++) {
    var hl = await ev("Game._hud && Game._hud()");
    if (hl && lastH && hl.digits === lastH.digits) {
      hudSamples++;
      if (hl.w !== lastH.w || hl.fx !== lastH.fx) hudMoves++;
    }
    if (hl) lastH = hl;
    if ((await ev(WANT_TAP)) === 1) await tapHill();
    await sleep(40);
  }
  ok(hudSamples > 20 && hudMoves === 0, 'the score panel holds still while its numbers change (' +
     hudMoves + ' shifts in ' + hudSamples + ' samples)');

  /* ---- pause, menu, and back into the same run ---- */
  await ensureRunning();
  await steerFor(1200);

  await waitFor('#btn-menu', 4000);
  await clickFor('#btn-menu', '#screen-pause');
  ok(await waitFor('#screen-pause'), 'the pause button pauses');
  await shot('09-pause');
  var atPause = await ev("Game.debug() ? Math.round(Game.debug().dist) : -1");
  await clickFor('#screen-pause [data-action="back-title"]', '#screen-title');
  ok(await waitFor('#screen-title'), 'Menu from the pause screen reaches the title');
  ok(await visible('#resume-row'), 'and NOW Continue is offered');
  /* 1.3.6 (the owner): no Market while a run waits; 1.3.5 already kept
     anything bought then out of the run */
  var paused0 = await ev("({lives:Game.debug().lives,skin:Game._skinId(),up:JSON.stringify(Game._boosts())})");
  ok(await ev("document.querySelector('#screen-title [data-action=\"shop\"]').classList.contains('market-off')"),
     'with a run waiting the Market button is greyed out');
  await click('#screen-title [data-action="shop"]');
  await sleep(300);
  ok(await visible('#screen-title') && !(await visible('#screen-shop')) && await visible('#market-wait'),
     'and a tap on it leaves the Market shut and says why (' + (await ev("document.getElementById('market-wait').textContent")) + ')');
  ok(!(await ev("document.querySelector('#screen-title [data-action=\"trophies\"]').classList.contains('market-off')")),
     'the Trophies button beside it is not greyed');
  await clickFor('[data-action="trophies"]', '#screen-ach');
  var goShop = await ev("(function(){var e=document.querySelector('#screen-ach [data-go=\"shop\"]');if(!e)return false;e.click();return true;})()");
  await sleep(300);
  ok(!goShop || (!(await visible('#screen-shop')) && await visible('#screen-title')),
     'a trophy that leads to the Market does not open it either (' + (goShop ? 'tried' : 'none to try') + ')');
  if (!(await visible('#screen-title'))) await clickFor('#btn-back', '#screen-title');
  await clickFor('[data-action="continue"]', null);
  await sleep(300);
  var paused1 = await ev("({lives:Game.debug().lives,skin:Game._skinId(),up:JSON.stringify(Game._boosts())})");
  ok(paused1.lives === paused0.lives && paused1.skin === 'seal' && paused1.up === paused0.up,
     'and the run carries on with what it set out with (' + JSON.stringify(paused1) + ')');
  var back = await ev("Game.debug() ? Math.round(Game.debug().dist) : -1");
  /* A range, not a point: the run is moving again by the time it can be
     read, so the thing to check is that it carried on from where it was
     rather than starting over. */
  ok(back >= atPause && back < atPause + 600,
     'Continue picks the run up where it was left, not from the top (' +
     atPause + ' -> ' + back + ')');
  ok(await ev("!Game.isPaused()"), 'and it is running again, not still paused');

  /* ---- crash, and the life in hand ---- */
  /* No more steering: he runs out of hill on his own. */
  for (var c = 0; c < 900 && (await ev("Game.isRunning() && Game.debug() && Game.debug().state==='run'")); c++)
    await sleep(20);
  for (var w = 0; w < 50 && !(await visible('#screen-revive')) && !(await visible('#screen-over')); w++)
    await sleep(100);
  ok(await visible('#screen-revive'), 'a crash with a life in hand offers the revive');
  await shot('10-revive');
  await click('[data-action="use-life"]');
  for (var r2 = 0; r2 < 60 && !(await ev("Game.debug() && Game.debug().state==='run'")); r2++)
    await sleep(100);
  ok(await ev("Game.debug() && Game.debug().state==='run'"), 'the life puts him back on the hill');
  ok(await ev("Game.debug().grace > 0 || Game.debug().invuln > 0"),
     'and he cannot be killed the instant he lands');
  await shot('11-revived');

  /* ---- all the way to the end ---- */
  /* The seeded save carries two lives, so the next crash offers the second
     one. Turning it down is the other half of that screen and has to be
     walked too. */
  for (var c2 = 0; c2 < 1500; c2++) {
    if (await visible('#screen-over')) break;
    if (await visible('#screen-revive')) {
      await click('[data-action="no-life"]');
      ok(await waitFor('#screen-over', 6000),
         'turning the second life down ends the run');
      break;
    }
    await sleep(20);
  }
  ok(await waitFor('#screen-over', 8000), 'the run ends on the results screen');
  ok(/new story/i.test(await ev("document.getElementById('over-won').textContent")),
     'and the first run with the seal opens her first story');
  var shown = await ev("document.querySelector('#over-score').textContent.trim()");
  ok(/\d/.test(shown), 'which shows a score (' + shown + ')');
  var goals = await ev("Array.from(document.querySelectorAll('#over-goals .goal-txt')).map(e=>e.textContent).join(' | ')");
  ok(goals.length > 0, 'and what to go back for (' + goals + ')');
  await shot('12-over');

  /* ---- the finds: the save is seeded with three, and ALL must open:
     the first left to play out, the second skipped with its button, the
     third with a tap on the cube (Skip, 14 Dec 2026) ----
     Opening one used to leave the button disabled for good, so the second
     find sat there and could never be cracked. Opening only one would not
     have seen it. */
  function finds() {
    return ev("(JSON.parse(localStorage.getItem('icedash-save-v1')||'{}').finds)||0");
  }
  /* what the line under the score says the run paid, and the purse */
  function paidNow() {
    return ev("(function(){var t=document.getElementById('over-earned').textContent,s=JSON.parse(localStorage.getItem('icedash-save-v1')||'{}');" +
      "var f=/\\+(\\d+)\\u00a0fish/.exec(t),g=/\\+(\\d+)\\u00a0gold/.exec(t),d=/fish: (\\d+)/.exec(document.getElementById('over-detail').textContent);" +
      "return {lf:f?+f[1]:0,lg:g?+g[1]:0,pf:s.fish||0,pg:s.gold||0,df:d?+d[1]:-1};})()");
  }
  var pr0 = await paidNow();
  ok(pr0.df === pr0.lf, 'the fish on the results are one number: the detail line says what the line under it does (' + pr0.df + ' and +' + pr0.lf + ')');
  if (await visible('#over-finds')) {
    var opened = 0, prize = '', lineOk = 0, lineBad = [], skipLbl = '', skipMs = [], againLbl = '';
    for (var round = 0; round < 3 && await visible('#over-finds'); round++) {
      var before = await finds();
      if (before <= 0) break;
      var p0 = await paidNow();
      var cube = await ev("(function(){var r=document.getElementById('find-art').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};})()");
      await click('[data-action="open-find"]');
      if (round === 0) skipLbl = await ev("document.querySelector('[data-action=\"open-find\"]').textContent");
      var tSkip = Date.now();
      if (round === 1) await click('[data-action="open-find"]');
      else if (round === 2) await tapAt(cube.x, cube.y);
      /* The words are held back until the shell breaks, so wait for the
         prize line to come back rather than for a fixed moment. */
      var shown = false;
      for (var fi = 0; fi < 160 && !shown; fi++) {
        shown = await ev("!document.querySelector('#find-prize').classList.contains('hidden')" +
                         " && (JSON.parse(localStorage.getItem('icedash-save-v1')||'{}').finds||0) < " + before);
        if (!shown) await sleep(100);
      }
      if (!shown) break;
      if (round > 0) skipMs.push(Date.now() - tSkip);
      if (round === 1) againLbl = await ev("document.querySelector('[data-action=\"open-find\"]').textContent");
      prize = await ev("document.querySelector('#find-prize').textContent.trim()");
      opened++;
      /* the fish or gold it held reach the line under the score as well as
         the purse (1.3.5, the owner: they seemed lost, the line never moved) */
      await sleep(1100);
      var p1 = await paidNow();
      if (p1.lf - p0.lf === p1.pf - p0.pf && p1.lg - p0.lg === p1.pg - p0.pg && p1.df === p1.lf) lineOk++;
      else lineBad.push(JSON.stringify([p0, p1]));
    }
    ok(opened >= 1, 'a frozen find opens and pays out (' + (prize || 'nothing') + ')');
    ok(opened >= 1 && lineOk === opened, 'and what it held is added to the line under the score, as it is to the purse (' + (lineBad.join(' ') || lineOk + ' of ' + opened) + ')');
    ok(opened >= 2, 'and the second one opens too, not just the first (' + opened + ' opened)');
    ok(skipLbl === await ev("t('find.skip')"), 'while one cracks open its button says Skip (' + skipLbl + ')');
    ok(opened === 3 && skipMs.length === 2 && skipMs.every(function (m) { return m < 1000; }) && againLbl === await ev("t('find.again')"),
       'and Skip, or a tap on the cube, goes straight to the prize; then it says Open another (' + opened + ' opened, ' + skipMs.join(' and ') + ' ms, ' + againLbl + ')');
    /* The last one took its box with it: the prize was written into a box
       that vanished on the same frame. Its class said shown all along, so
       the check above could not see it; this one looks at the screen. */
    ok(await visible('#find-prize'), 'and the last one\'s prize stays on screen to be read (' + prize + ')');
    ok(await ev("(function(){var s=document.getElementById('screen-over');return s.scrollHeight<=s.clientHeight+1;})()"),
       'and the results still fit without scrolling once the prize is up');
    await shot('13-find');
  }

  await clickFor('#screen-over [data-action="back-title"]', '#screen-title');
  ok(await waitFor('#screen-title'), 'and back to the title');
  ok(!(await visible('#resume-row')), 'with Continue gone again, the run being over');

  var saved = await ev("localStorage.getItem('icedash-save-v1')");
  ok(saved && saved.length > 100, 'the run was written to the save (' + (saved || '').length + ' bytes)');

  /* ---- More modes ---- */
  ok(!(await visible('#btn-daily')) && !(await visible('#btn-rush')),
     'the title leads with two modes; the Daily Line and Time Rush are not on it');
  ok(await visible('#more-badge'), 'More modes carries a badge while today\'s line is unfinished');
  ok(await clickFor('#btn-more', '#screen-modes') >= 0, 'More modes opens its list');
  ok(await visible('#btn-daily .todo-dot'), 'where the unfinished Daily Line wears a quiet mark');
  ok(await visible('#btn-rush .todo-dot') && await visible('#btn-av .todo-dot'),
     'and so do Time Rush and Avalanche, never ridden on this save');
  await shot('18b-more-modes');
  await clickFor('#btn-back', '#screen-title');
  ok(!(await visible('#more-badge')), 'and having opened the list, the badge is out for the day, line unfinished or not');
  await clickFor('#btn-more', '#screen-modes');

  /* ---- the Daily Line ---- */
  ok(await clickFor('#btn-daily', '#hud') >= 0, 'the Daily Line starts from More modes');
  var dl = await ev("Game.debug().course.id");
  ok(dl === 'daily', 'as today\'s written line (' + dl + ')');
  await sleep(800);
  await shot('19-daily');
  /* Crossing the line is forced: riding all of it here would take minutes
     of headless frames and prove nothing courses.js has not. */
  await ev("(function(){var W=Game.debug();W.state='finish';W.endT=0;})();1");
  ok(await waitFor('#screen-over', 8000), 'finishing it brings up the results');
  var dsv = await ev("JSON.parse(localStorage.getItem('icedash-save-v1'))");
  ok(dsv.dailyStreak === 1 && dsv.daily && dsv.daily.stars >= 1,
     'which start a streak and keep today\'s stars (streak ' + dsv.dailyStreak + ', ' + (dsv.daily && dsv.daily.stars) + ' star)');
  ok(!(dsv.courses && dsv.courses.daily), 'without touching the marked lines\' board');
  ok(/streak/i.test(await ev("document.getElementById('over-detail').textContent")), 'and the results show the streak');
  ok((dsv.ach || []).indexOf('daily1') >= 0, 'and the first one earns its trophy');
  await clickFor('#screen-over [data-action="back-title"]', '#screen-title');
  ok(!(await visible('#more-badge')), 'and the More modes badge goes out once today\'s line is finished');
  await clickFor('#btn-more', '#screen-modes');
  ok(!(await visible('#btn-daily .todo-dot')), 'and its mark is gone once the line is finished');
  var dsub = await ev("document.getElementById('daily-sub').textContent");
  ok(/★/.test(dsub) && /1/.test(dsub), 'the Daily Line button now shows today\'s stars and the streak ("' + dsub + '")');

  /* ---- Time Rush ---- */
  ok(await clickFor('#btn-rush', '#hud') >= 0, 'Time Rush starts from More modes');
  ok(await ev("Game.debug().mode") === 'rush', 'as a timed run');
  /* The bubbles are taken off the hill for this check: riding through one
     puts three seconds back, and the clock read higher at the end than at
     the start of a perfectly good run. */
  await ev("(function(){var W=Game.debug();W.objects=W.objects.filter(function(o){return o.t!=='clock';});})();1");
  var tA = await ev("Game.debug().timeT");
  /* Headless Chrome can run at a handful of frames a second when the
     machine is busy, and a crash pauses the clock while it plays out — so
     wait until it has visibly moved rather than for a fixed time. */
  for (var rr = 0; rr < 100; rr++) {
    if ((await ev(WANT_TAP)) === 1) await tapHill();
    await ev("(function(){var W=Game.debug();if(W)W.objects=W.objects.filter(function(o){return o.t!=='clock';});})();1");
    await sleep(60);
    if (rr > 30 && (await ev("Game.debug()&&Game.debug().timeT")) < tA - 60) break;
  }
  var tB = await ev("Game.debug()&&Game.debug().timeT");
  ok(tB !== null && tB < tA, 'and the clock runs down while you ride (' + (tA / 60).toFixed(1) + 's -> ' + (tB / 60).toFixed(1) + 's)');
  await shot('17-rush');
  await ev("Game.debug().timeT = 2; 1");
  /* with spare lives in hand the clock run out is offered ten more seconds
     first (1.3.0, SYSTEMS row 170); ending the run brings the results */
  if (await waitFor('#screen-revive', 4000)) {
    ok(/10/.test(await ev("document.getElementById('revive-sub').textContent")),
       'out of time with a spare life: ten more seconds are offered (' + (await ev("document.getElementById('revive-sub').textContent")) + ')');
    await clickFor('[data-action="no-life"]', '#screen-over');
  }
  ok(await waitFor('#screen-over', 8000), 'when the time runs out the results come up');
  var rTitle = await ev("document.querySelector('#screen-over .panel-title-text').textContent");
  var rScore = await ev("document.getElementById('over-score').textContent");
  ok(/time is up/i.test(rTitle) && /\sm$/.test(rScore), 'saying the time is up, scored in metres (' + rScore + ')');
  ok((await ev("JSON.parse(localStorage.getItem('icedash-save-v1')).bestRush")) > 0, 'and Time Rush has a best of its own');
  await shot('18-rush-over');
  ok(await clickFor('#screen-over [data-action="retry"]', '#hud') >= 0 &&
     (await ev("Game.debug().mode")) === 'rush', 'Ride again is another Time Rush');
  await waitFor('#btn-menu', 4000);
  await clickFor('#btn-menu', '#screen-pause');
  await clickFor('#screen-pause [data-action="back-title"]', '#screen-title');
  await ev("Game.stop();1");

  /* ---- Avalanche ---- */
  await clickFor('#btn-more', '#screen-modes');
  ok(!(await visible('#btn-rush .todo-dot')) && await visible('#btn-av .todo-dot'),
     'ridden once, Time Rush loses its mark; Avalanche, not yet ridden, keeps it');
  ok(await clickFor('#btn-av', '#hud') >= 0, 'Avalanche starts from More modes');
  ok(await ev("Game.debug().mode") === 'avalanche' && await ev("Game.debug().avGap") > 0,
     'with a lead on the snow');
  /* Brought close, so the wall itself is on screen for the picture. */
  await ev("(function(){var W=Game.debug();W.avGap=140;W.objects.length=0;})();1");
  await sleep(400);
  await shot('18c-avalanche');
  /* on him, not 2 units behind: for the first 1500 m the snow is slower
     than a clean rider (SYSTEMS row 194), and from 2 units back it fell
     away again. Past the opening chase too (1.3.16, row 249: for its first
     500 m the snow keeps to his heels and never catches him, and for 200 m
     after it falls back a little), so the run is carried on to 700 m. */
  await ev("(function(){var W=Game.debug();W.dist=Math.max(W.dist,5601);W.avGap=-20;})();1");
  /* with spare lives in hand one is offered to push the snow back (row 170) */
  if (await waitFor('#screen-revive', 4000)) {
    ok(await ev("document.getElementById('revive-sub').getAttribute('data-i18n')") === 'revive.sub.snow',
       'caught with a spare life: pushing the snow back is offered (' + (await ev("document.getElementById('revive-sub').textContent")) + ')');
    await clickFor('[data-action="no-life"]', '#screen-over');
  }
  ok(await waitFor('#screen-over', 8000), 'when the snow arrives the results come up');
  var aTitle = await ev("document.querySelector('#screen-over .panel-title-text').textContent");
  var aScore = await ev("document.getElementById('over-score').textContent");
  ok(/avalanche/i.test(aTitle) && /\sm$/.test(aScore), 'saying the avalanche got you, scored in metres (' + aTitle + ' / ' + aScore + ')');
  ok((await ev("JSON.parse(localStorage.getItem('icedash-save-v1')).bestAv")) > 0, 'and Avalanche has a best of its own');
  ok(!(await visible('#btn-free .todo-dot')), 'Freeride, ridden on this save, has no mark on the title');
  await shot('18d-avalanche-over');
  ok(await clickFor('#screen-over [data-action="retry"]', '#hud') >= 0 &&
     (await ev("Game.debug().mode")) === 'avalanche', 'Ride again is another Avalanche');
  await waitFor('#btn-menu', 4000);
  await clickFor('#btn-menu', '#screen-pause');
  await clickFor('#screen-pause [data-action="back-title"]', '#screen-title');
  await ev("Game.stop();1");

  /* ---- a brand-new player: the tutorial ----
     Everything above ran on a save with runs in it, and the tutorial never
     appeared — which is itself the check that an existing player is not
     dropped into it. Now the same page as somebody who has never played. */
  async function readSave() {
    return ev("JSON.parse(localStorage.getItem('icedash-save-v1')||'{}')");
  }
  /* ---- the trophy creature ----
     Shut on the shelf until the board is complete, then given, not sold. */
  await clickFor('[data-action="shop"]', '#screen-shop');
  var tTag = await ev("(function(){var e=document.querySelector('#shop-grid [data-pick=\"aurora\"] .tag-trophy');return e?e.textContent:null;})()");
  ok(tTag && /\d+\/\d+/.test(tTag), 'Aurora is on the shelf with the trophies still to go (' + tTag + ')');
  /* Snowcap's window offers his comic; reading it from there returns to the Market */
  await clickFor('#shop-grid [data-pick="snowcap"]', '#sheet-skin');
  ok(await visible('#sheet-skin-comic'), 'Snowcap\'s window offers his comic');
  ok(await clickFor('#sheet-skin-comic', '#screen-comic') >= 0, 'which opens it');
  ok(await clickFor('#comic-skip', '#screen-shop') >= 0, 'and Skip returns to the Market');
  /* the seal has been ridden: her window shows her stories */
  await clickFor('#shop-grid [data-pick="seal"]', '#sheet-skin');
  var alb = await ev("({rows:document.querySelectorAll('#sheet-skin-album .album-row').length,open:document.querySelectorAll('#sheet-skin-album .album-row.open').length,txt:(document.querySelector('#sheet-skin-album .album-row.open .album-txt')||{}).textContent||''})");
  ok(alb.rows === 3 && alb.open >= 1 && alb.txt.length > 20 && alb.txt.indexOf('story.') < 0,
     'her window holds three chapters, the first open with its story ("' + alb.txt.slice(0, 40) + '…")');
  await shot('05d-album');
  await clickFor('.sheet-x', null);
  await clickFor('#shop-grid [data-pick="aurora"]', '#sheet-skin');
  ok(!(await ev("/^Buy/.test(document.getElementById('sheet-skin-btn').textContent)")), 'and she cannot be bought');
  await shot('05c-aurora-locked');
  /* her button leads to the trophies still to win, and back returns to the Market */
  ok(await clickFor('#sheet-skin-btn', '#screen-ach') >= 0 && !(await visible('#sheet-skin')),
     'her trophy count opens Trophies');
  ok(await clickFor('#btn-back', '#screen-shop') >= 0, 'and Back from there returns to the Market');
  /* buying a creature with a comic opens its story straight away */
  await clickFor('#shop-grid [data-pick="puffin"]', '#sheet-skin');
  await click('#sheet-skin-btn');
  ok(await waitFor('#screen-comic', 4000), 'buying the Puffin opens his comic');
  await click('#comic-next'); await sleep(250); await click('#comic-next'); await sleep(300);
  await shot('05e-comic-puffin');
  ok(await clickFor('#comic-skip', '#screen-shop') >= 0, 'and when it is done the Market is back');
  /* and the seal, already owned, reads hers from her window */
  await clickFor('#shop-grid [data-pick="seal"]', '#sheet-skin');
  ok(await clickFor('#sheet-skin-comic', '#screen-comic') >= 0, 'the Seal\'s window opens her comic');
  for (var sp = 0; sp < 4; sp++) { await click('#comic-next'); await sleep(250); }
  await shot('05f-comic-seal');
  await clickFor('#comic-skip', '#screen-shop');
  await clickFor('#btn-back', '#screen-title');
  /* the same player with every trophy earned and paid */
  await ev("(function(){var s=JSON.parse(localStorage.getItem('icedash-save-v1'));" +
           "s.ach=ACHIEVEMENTS.map(function(a){return a.id;});s.claimed=s.ach.slice();" +
           "localStorage.setItem('icedash-save-v1',JSON.stringify(s));sessionStorage.setItem('fresh','1');Game.stop&&Game.stop();})();1");
  await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/index.html' }, sid);
  ok(await waitFor('#screen-title', 8000) && await waitFor('#market-badge', 4000),   // the save loads a beat after the title
     'with every trophy earned, the Market says something is waiting');
  await clickFor('.row-three [data-action="trophies"]', '#screen-ach');
  ok(await visible('#prize-take'), 'and the prize at the top of Trophies offers her');
  await shot('06b-aurora-prize');
  await click('#prize-take');
  var svA = await readSave();
  ok(svA.owned.indexOf('aurora') >= 0 && svA.equipped === 'aurora', 'taking her puts her on (' + svA.equipped + ')');
  ok(!(await visible('#prize-take')) && /yours/i.test(await ev("document.getElementById('ach-prize').textContent")),
     'and the prize now says she is yours');
  await clickFor('#btn-back', '#screen-title');
  await waitFor('#btn-free', 4000);                 // the title is still settling in
  ok(await clickFor('#btn-free', '#hud') >= 0 && (await ev("Game.debug().shield")) === 1,
     'she rides, and starts the run in a bubble as her perk says');
  await sleep(500);
  await shot('06c-aurora-riding');
  /* far down the hill and flat out, the camera has drawn back */
  /* (no bend of the run under the staged close call below: it would
     carry him off the line he is held to) */
  await ev("(function(){var W=Game.debug();W.dist=26000;W.objects.length=0;W.invuln=99999;W.grace=99999;" +
    "W.bendsOn=false;W.bends.length=0;W.bendBase=0;W.bendBaseC=0;})();1");
  /* kept clear while the camera settles: with her reach she will otherwise
     sweep up a cold draught on the way, and the hill slows under it */
  for (var cl = 0; cl < 14; cl++) {
    await ev("(function(){var W=Game.debug();W.objects.length=0;W.chillT=0;W.bog=0;})();1");
    await sleep(180);
  }
  var zoom = await ev("Game.debug().zoom");
  ok(zoom < 0.96 && zoom > 0.9, 'flat out, the camera has drawn back (' + zoom.toFixed(3) + ')');
  var snow = await ev("Game._snow()");
  ok(snow > 0.5, 'and in Freeride the avalanche is felt behind him: a cold haze along the bottom (' + snow.toFixed(2) + ')');
  await shot('06d-camera-back');
  var trail = await ev("(function(){var t=Game.debug().trail;return {n:t.length,behind:t.length?Math.round(Game.debug().dist-t[0].d):0};})()");
  /* the eyes: a glance at a fish off to the right, then wide after a close call */
  /* only that fish on the hill, so it is the nearest; read on the very next frame */
  var look = await ev("(function(){var W=Game.debug();W.objects=W.objects.filter(function(o){return o.t!=='fish'&&o.t!=='gold';});" +
    "W.objects.push({t:'fish',x:W.px+120,d:W.dist+90,r:15,got:false,ph:0});Game._render();var e=Game._eye();return e?e.lx:null;})()");
  ok(look !== null && look > 0.15, 'he glances towards a fish off to his right (' + (look === null ? 'none' : look.toFixed(2)) + ')');
  await ev("Game.debug().closeT=45;1");
  await sleep(120);
  var wide = await ev("(function(){var e=Game._eye();return e?e.wide:null;})()");
  /* a PERFECT, staged: a boulder ahead on his right, his edge set to pass 6 units
     from it, and a tap away from it a fifth of a second before he gets there */
  var perf = await ev("(async function(){var W=Game.debug();W.objects=[];W.closeT=0;W.invuln=0;W.grace=0;W.dir=1;W.vx=0;" +
    "var PR=Game._consts().PR,r=30,hit=r*0.82+PR*0.78,x0=W.px;" +
    "W.objects.push({t:'rock',x:x0+hit+6,d:W.dist+W.speed*24,r:r,rot:0,pts:[1,1,1,1,1,1,1,1,1]});var n0=W.perfects;" +
    /* tapped by distance, not by the clock: a busy headless phone runs fewer frames a second */
    "var rd=W.objects[0].d,tapped=false;for(var i=0;i<200&&Game.debug().perfects===n0;i++){var w=Game.debug();w.px=x0;w.vx=0;" +
    "if(!tapped&&rd-w.dist<=w.speed*12){Game.tap();tapped=true;}await new Promise(function(r){setTimeout(r,8);});}" +
    "return {n:Game.debug().perfects-n0,t:Game.debug().perfT,alive:Game.debug().state==='run'};})()");
  ok(perf.n === 1 && perf.t > 0 && perf.alive, 'a last-moment tap away from a boulder, a scrape past it: PERFECT (' + JSON.stringify(perf) + ')');
  await sleep(60);
  await shot('06e-perfect');
  ok(wide !== null && wide > 1.2, 'and his eyes go wide after a close call (' + (wide === null ? 'none' : wide.toFixed(2)) + ')');
  ok(trail.n > 10 && trail.behind > 100, 'and his belly has cut a groove behind him (' + trail.n + ' points, ' + trail.behind + ' units back)');
  await ev("Game.stop();1");

  await ev("sessionStorage.setItem('fresh','1');localStorage.removeItem('icedash-save-v1');Game.stop&&Game.stop();1");
  await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/index.html' }, sid);
  /* the hill first (27 Dec 2026; Snowcap's comic came before it until then):
     the tutorial, with no comic before it; the comic comes once it is over */
  ok(await waitFor('#tut-card', 8000), 'a brand-new player is dropped straight into the tutorial');
  ok(!(await visible('#screen-comic')), 'with no comic before it');
  ok(!(await visible('#screen-title')) && await visible('#tut-skip'),
     'with no menu in the way, and a Skip button on screen');
  var first = await ev("document.getElementById('tut-text').textContent");
  ok(/tap anywhere/i.test(first), 'it asks for a tap before anything moves ("' + first + '")');
  var d0 = await ev("Game.debug().dist");
  await sleep(1200);
  ok((await ev("Game.debug().dist")) === d0, 'and the hill really is holding still');
  await shot('14-tut-start');
  await tapHill();
  var asked = false;
  for (var ti = 0; ti < 60 && !asked; ti++) {
    asked = await ev("(function(){var t=document.getElementById('tut-tap');" +
      "return !t.classList.contains('hidden')&&(t.classList.contains('to-left')||t.classList.contains('to-right'));})()");
    if (!asked) await sleep(150);
  }
  ok(asked, 'the first opening asks for a tap, with an arrow the way it will send him');
  await shot('15-tut-tap');

  /* Giving up from the pause screen starts the lesson over — it used to
     start Freeride, which a new player does not have yet. */
  await waitFor('#btn-menu', 4000);
  await clickFor('#btn-menu', '#screen-pause');
  await clickFor('#screen-pause [data-action="play"]', '#tut-card');
  var again = await ev("(Game.debug()&&Game.debug().course&&Game.debug().course.id)+'|'+document.getElementById('tut-text').textContent");
  ok(/^tutorial\|.*tap anywhere/i.test(again), 'giving up from pause starts the tutorial over (' + again.split('|')[0] + ')');
  await tapHill();

  if (P.name.indexOf('desktop') === 0) {
    /* Ride it to the end the way a new player would: tap when the ring
       asks, otherwise leave it alone — the crashes that follow are part of
       what is being checked, since nothing in here may end the run. */
    var done = false, taps = 0;
    for (var tw = 0; tw < 2400 && !done; tw++) {
      if (await visible('#screen-comic') || await visible('#screen-tutdone')) { done = true; break; }
      if (await ev("!document.getElementById('tut-tap').classList.contains('hidden')")) {
        await tapHill(); taps++; await sleep(250);
      } else await sleep(100);
    }
    ok(done, 'riding it through ends the tutorial (' + taps + ' asked-for taps)');
    /* then Snowcap's comic: three pages, a panel a tap, then the "you are ready" card */
    ok(await waitFor('#screen-comic', 6000), 'and Snowcap\'s comic comes right after it');
    var comicPages = 0;
    for (var cp = 0; cp < 3; cp++) {
      for (var pn = 0; pn < 3; pn++) {
        if (pn > 0) await click('#comic-next');
        await sleep(260);
      }
      var cinfo = await ev("({panels:document.querySelectorAll('#comic-panels .comic-panel.shown').length," +
        "drawn:Array.from(document.querySelectorAll('#comic-panels canvas')).filter(function(c){return c.width>0;}).length," +
        "caps:Array.from(document.querySelectorAll('#comic-panels .comic-cap')).map(function(e){return e.textContent;}).join(' | ')})");
      if (cinfo.panels === 3 && cinfo.drawn === 3 && cinfo.caps.indexOf('comic.') < 0) comicPages++;
      await shot('13b-comic-' + (cp + 1));
      if (cp < 2) await click('#comic-next');
      await sleep(200);
    }
    ok(comicPages === 3, 'three pages of three drawn panels, every caption in words (' + comicPages + ' pages)');
    ok(/go|vamos|hai|bora|los/i.test(await ev("document.getElementById('comic-next').textContent")), 'the last button says let\'s go');
    await click('#comic-next');
    ok(await waitFor('#screen-tutdone', 8000), 'and it leads to the "you are ready" card');
    var sv = await readSave();
    ok(sv.comicSeen && sv.comicSeen.snowcap === true, 'and the save remembers the comic was read');
    ok(sv.tutDone === true, 'and the save remembers it was done');
    await shot('16-tut-done');
    if (sv.starter === 1) {
      /* a new player meets the Pika first (the starter tour, walked step by
         step in newplayer.js); First Light is then a tap away in Known Lines */
      ok(await clickFor('#tutdone-go', '#screen-shop') >= 0, 'a new player\'s card leads to the Market, to meet the Pika');
      /* the tour itself is newplayer.js's; here it is taken as done */
      await ev("(function(){var s=JSON.parse(localStorage.getItem('icedash-save-v1'));s.starter=2;localStorage.setItem('icedash-save-v1',JSON.stringify(s));location.reload();})();1");
      await sleep(2500);
      await waitFor('#screen-title', 8000);
      ok(await clickFor('[data-action="runs"]', '#screen-runs') >= 0 && await clickFor('#runs-list [data-run="firstlight"]', '#hud') >= 0,
         'and once he has met the Pika, into a real line');
    } else
      ok(await clickFor('#tutdone-go', '#hud') >= 0, 'the card leads straight into a real line');
    ok(await ev("Game.debug()&&Game.debug().course&&Game.debug().course.id") === 'firstlight',
       'which is First Light');
    ok(!(await visible('#tut-skip')), 'with no tutorial chrome left over');
    /* Finishing First Light opens the other modes, and says so. */
    await ev("(function(){var W=Game.debug();W.state='finish';W.endT=0;})();1");
    ok(await waitFor('#over-unlock', 8000), 'finishing First Light announces the modes it opens (' +
       (await ev("document.getElementById('over-unlock').textContent")) + ')');
    await shot('16b-unlocked');
    await clickFor('#screen-over [data-action="back-title"]', '#screen-title');
    ok(await ev("document.getElementById('btn-more').classList.contains('just-opened') && !document.getElementById('btn-rush').disabled"),
       'and on the title the new modes light up, open');
    await shot('16c-title-opened');

    /* A finished line offers the next one by name, and it rides it
       (asked for by the owner, 17 Nov 2026). */
    await clickFor('[data-action="runs"]', '#screen-runs');
    ok(await clickFor('#runs-list [data-run="firstlight"]', '#hud') >= 0, 'First Light rides again from the list');
    await ev("(function(){var W=Game.debug();W.state='finish';W.endT=0;})();1");
    ok(await waitFor('#over-next', 8000) &&
       await ev("document.getElementById('over-next').getAttribute('data-run')") === 'narrows' &&
       (await ev("document.getElementById('over-next-name').textContent")).length > 2,
       'a finished line offers the next one, by name (' + (await ev("document.getElementById('over-next').textContent")) + ')');
    ok(await ev("!document.querySelector('#screen-over [data-action=\"retry\"]').classList.contains('btn-big')"),
       'and running it again steps back to a plain button');
    await shot('16d-next-line');
    ok(await clickFor('#over-next', '#hud') >= 0 &&
       await ev("Game.debug()&&Game.debug().course&&Game.debug().course.id") === 'narrows',
       'Next line rides the next line');
    await ev("(function(){var W=Game.debug();W.state='crash';W.endT=0;W.lives=0;})();1");
    if (await waitFor('#screen-revive', 3000)) await clickFor('[data-action="no-life"]', '#screen-over');
    ok(await waitFor('#screen-over', 8000) && !(await visible('#over-next')),
       'a line not finished offers no next one');
    await clickFor('#screen-over [data-action="back-title"]', '#screen-title');

    /* 1.3.0: a creature's own skin, in its window. Not bought, it is tried
       on in the big picture with its price; bought, the creature wears it
       and the save keeps it; My profile shows the card and the avatars. */
    /* the runs above spent the purse: 3000 fish put back before a reload,
       and 60 golden fish for a skin and a frame (every skin is golden fish
       since 1.3.14) */
    await ev("Game.stop&&Game.stop();(function(){var s=JSON.parse(localStorage.getItem('icedash-save-v1'));s.fish=3000;s.gold=(s.gold||0)+100;localStorage.setItem('icedash-save-v1',JSON.stringify(s));})();1");
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/index.html' }, sid);
    for (var lt = 0; lt < 60 && !(await visible('#screen-title')); lt++) await sleep(200);
    await clickFor('[data-action="shop"]', '#screen-shop');
    ok(await ev("document.querySelectorAll('.shop-tab').length") === 0, 'the Market is the creatures; the profile is off the title');
    await clickFor('#shop-grid [data-pick="snowcap"]', '#sheet-skin');
    ok(await ev("document.querySelectorAll('#sheet-alts .look-tile').length") === 2,
       'a creature\'s window shows its skins: its own coat and its skin');
    var sv0 = await readSave(), f0l = sv0.fish, g0l = sv0.gold,
        ALT_PRICE_ZOMBIE = await ev("ALT_SKINS.filter(function(A){return A.id==='zombie';})[0].price");
    ok(await ev("ALT_SKINS.every(function(A){return A.currency==='gold';})"), 'every skin is for golden fish (1.3.14)');
    await click('#sheet-alts [data-alt="zombie"]');
    var svt = await readSave();
    ok(await visible('#sheet-alt-buy') && svt.fish === f0l && svt.gold === g0l, 'its skin not bought is tried on, with its price, and nothing is paid');
    await click('#sheet-alt-btn');
    var svl = await readSave();
    ok(svl.gold === g0l - ALT_PRICE_ZOMBIE && svl.fish === f0l && svl.alts.own.indexOf('zombie') >= 0 && svl.alts.on.snowcap === 'zombie',
       'Buy pays for it in golden fish and the creature wears it (' + g0l + ' golden fish -> ' + svl.gold + ', ' + JSON.stringify(svl.alts) + ')');
    /* a creature not yet bought: its skin can be neither tried on nor bought */
    await ev("document.querySelector('#sheet-skin [data-action=close-sheet]').click();1");
    await sleep(200);
    await clickFor('#shop-grid [data-pick="puffin"]', '#sheet-skin');
    var lockedAlt = await ev("(function(){var t=document.querySelector('#sheet-alts .look-tile[data-alt]:not([data-alt=\"\"])');return t?t.disabled:null;})()");
    await ev("(function(){var e=document.querySelector('#sheet-alts .look-tile[data-alt]:not([data-alt=\"\"])');if(e)e.click();})();1");
    await sleep(200);
    ok(lockedAlt === true && !(await visible('#sheet-alt-buy')), 'a creature not yet bought: its skin is shut, a tap does nothing');
    await ev("document.querySelector('#sheet-skin [data-action=close-sheet]').click();1");
    await sleep(200);
    await clickFor('#shop-grid [data-pick="snowcap"]', '#sheet-skin');
    await shot('16e-skin');
    await click('#sheet-skin .sheet-x');
    /* the frames (the owner, 14 Dec 2026): a tap on one opens the player's
       own card in it; one not had shows its price and nothing is paid, Buy
       pays and puts it on and the window says so; one had offers Choose */
    await click('#screen-shop [data-stab="fr"]');
    var fNot = await ev("(function(){var s=JSON.parse(localStorage.getItem('icedash-save-v1'));var F=FRAMES.filter(function(F){return F.currency==='gold'&&F.price<=s.gold&&s.prof.own.indexOf(F.id)<0;})[0];return F?F.id+':'+F.price:'';})()");
    ok(!!fNot, 'a frame not had, for golden fish (' + fNot + ')');
    if (fNot) {
      var fId = fNot.split(':')[0], fPrice = +fNot.split(':')[1], fs0 = await readSave();
      await click('#shop-frames [data-frame="' + fId + '"]');
      ok(await waitFor('#sheet-frame', 2000) && await ev("!!document.querySelector('#sheet-frame .pcard.hero .pcard-av.pf-" + fId + "') && document.querySelector('#sheet-frame .pcard-name').textContent === t('prof.you') && document.getElementById('sheet-frame-tag').classList.contains('hidden') && document.getElementById('sheet-frame-btn').textContent.indexOf('" + fPrice + "') >= 0") &&
         JSON.stringify(await readSave()) === JSON.stringify(fs0),
         'a tap on a frame not had opens the player\'s own card in it, with Buy and its price, and pays nothing');
      await shot('16e-frame');
      await click('#sheet-frame-btn');
      var fs1 = await readSave();
      ok(fs1.gold === fs0.gold - fPrice && fs1.prof.own.indexOf(fId) >= 0 && fs1.prof.frame === fId &&
         await ev("!document.getElementById('sheet-frame-tag').classList.contains('hidden') && document.getElementById('sheet-frame-btn').classList.contains('hidden')"),
         'Buy pays for it, puts it on, and the window says it is chosen (' + fs0.gold + ' -> ' + fs1.gold + ' golden fish)');
      await click('#sheet-frame .sheet-x');
      await click('#shop-frames [data-frame="ice"]');
      ok(await ev("!document.getElementById('sheet-frame').classList.contains('hidden') && document.getElementById('sheet-frame-btn').textContent === t('shop.wear')"),
         'a frame had opens with Choose');
      await click('#sheet-frame-btn');
      ok((await readSave()).prof.frame === 'ice', 'and Choose puts it on');
      await click('#sheet-frame .sheet-x');
    }
    /* the ribbons (1.3.20; the owner, 24 Dec 2026): in the same list under
       the frames, "Rame" then "Panglici"; one for golden fish opens on the
       player's own card, Buy pays and puts it on, and My profile's card wears it */
    ok(await ev("(function(){var h=document.querySelectorAll('#shop-pane-frames .orn-head');return h.length===2&&h[0].textContent===t('prof.frames')&&h[1].textContent===t('orn.ribbons')&&document.querySelector('#screen-shop [data-stab=\"fr\"]').textContent===t('shop.tab.orn')&&document.querySelectorAll('#shop-ribbons .rib-tile .rb').length===12;})()"),
       'the Ornamente tab: the frames under their heading, then the twelve ribbons under theirs');
    var rNot = await ev("(function(){var s=JSON.parse(localStorage.getItem('icedash-save-v1'));var T=TITLES.filter(function(T){return T.rib&&T.price<=s.gold&&(s.prof.ribs||[]).indexOf(T.id)<0;})[0];return T?T.id+':'+T.price:'';})()");
    ok(!!rNot, 'a ribbon not had, for golden fish (' + rNot + ')');
    if (rNot) {
      var rId = rNot.split(':')[0], rPrice = +rNot.split(':')[1], rs0 = await readSave();
      await click('#shop-ribbons [data-title="' + rId + '"]');
      ok(await waitFor('#sheet-frame', 2000) && await ev("!!document.querySelector('#sheet-frame .pcard.hero .pcard-rib .rb-" + rId + "') && document.getElementById('sheet-frame-btn').textContent.indexOf('" + rPrice + "') >= 0") &&
         JSON.stringify(await readSave()) === JSON.stringify(rs0),
         'a tap on a ribbon not had shows it on the player\'s own card, with Buy and its price, and pays nothing');
      await shot('16e-ribbon');
      await click('#sheet-frame-btn');
      var rs1 = await readSave();
      ok(rs1.gold === rs0.gold - rPrice && rs1.prof.ribs.indexOf(rId) >= 0 && rs1.prof.title === rId &&
         await ev("document.getElementById('sheet-frame-btn').classList.contains('hidden') && !!document.querySelector('#shop-ribbons [data-title=\"" + rId + "\"].owned.on')"),
         'Buy pays for it and puts it on (' + rs0.gold + ' -> ' + rs1.gold + ' golden fish)');
      await click('#sheet-frame .sheet-x');
    }
    await clickFor('#btn-back', '#screen-title');
    /* the free gift is the daily chest in the Market (17 Dec 2026): no gift
       on the title; yellow dots lead to it, the Market's button, the
       Extras tab, the chest's card, Free on it */
    ok(await ev("!document.getElementById('btn-gift') && document.getElementById('market-badge').classList.contains('badge-dot') && !document.getElementById('market-badge').classList.contains('hidden')"),
       'no gift on the title: a yellow dot on the Market while the daily chest waits');
    await clickFor('#screen-title [data-action="shop"]', '#screen-shop');
    ok(await visible('#tab-ex-dot') && await ev("document.querySelector('#screen-shop [data-stab=\"cr\"]').classList.contains('on')"),
       'the Market opens on its creatures, the dot on its Extras tab');
    await click('#screen-shop [data-stab="ex"]');
    ok(await ev("(function(){var c=document.querySelector('#shop-supply').firstElementChild,b=c&&c.querySelector('.chest-open');return !!(c&&c.classList.contains('chest-card')&&c.classList.contains('ready')&&c.querySelector('.badge-dot')&&b&&b.textContent===t('chest.free'));})()"),
       'Extras: the daily chest first, with its dot, Free');
    await shot('16e-chest-ready');
    /* the medallions' first part (17 Dec 2026): once, before the free gift
       and on no clock of its own; then a hand shows the way to Medallions,
       one tap at a time, and the rest of the screen is shut until Got it */
    if (await visible('#shop-supply .chest-open')) {
      var mg0 = await readSave();
      await click('#shop-supply .chest-open');
      var mg1 = await readSave();
      /* the free gift was ready (this save never opened one): the part takes
         its place, one gift, and its 12 hours start (17 Dec 2026) */
      ok(await waitFor('#sheet-gift', 2000) && mg1.med.parts === ((mg0.med || {}).parts || 0) + 1 && mg1.med.intro === 1 &&
         mg1.gift > 0 && await visible('#gift-next'),
         'the first gift is a medallion part (' + (await ev("document.getElementById('gift-prize').textContent")) + '), in the free gift\'s place: its 12 hours start');
      await click('#gift-art');
      await waitFor('#sheet-gift.gift-done', 4000);
      await giftClose();
      /* opened in the Market, so the hand starts there, on the creatures */
      ok(await waitFor('#med-tour', 2000) && await ev("document.querySelector('#med-tour .mt-text').textContent === t('medtour.creature') && document.querySelector('#screen-shop [data-stab=\"cr\"]').classList.contains('on')"),
         'then the hand points at the creature being ridden, the Market back on its creatures');
      await shot('16g-tour-creature');
      var tb = await ev("(function(){var r=document.getElementById('btn-back').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};})()");
      await tapAt(tb.x, tb.y);
      await sleep(400);
      ok(await visible('#screen-shop') && !(await visible('#screen-title')), 'a tap beside it does nothing (the back arrow stays put)');
      var eqd = (await readSave()).equipped;
      await click('#shop-grid [data-pick="' + (eqd === 'snowcap' ? 'mitten' : 'snowcap') + '"]');
      await sleep(300);
      ok(!(await visible('#sheet-skin')), 'a tap on another creature does nothing');
      await click('#shop-grid [data-pick="' + eqd + '"]');
      ok(await waitFor('#sheet-skin', 2000), 'a tap on its own (' + eqd + ') opens its window');
      await sleep(400);
      ok(await ev("document.querySelector('#med-tour .mt-text').textContent === t('medtour.slot')"), 'and the hand points at its medallion\'s place');
      await shot('16h-tour-slot');
      await click('#sheet-skin-med');
      ok(await waitFor('#sheet-medal', 2000), 'Medallions open');
      await sleep(400);
      ok(await ev("document.querySelector('#med-tour .mt-text').textContent === t('medtour.text') && !document.querySelector('#med-tour .mt-ok').classList.contains('hidden')"),
         'and say what the parts are for, with Got it');
      await shot('16i-tour-medals');
      await click('#med-tour .mt-ok');
      ok((await readSave()).med.intro === 2 && !(await visible('#med-tour')) && await visible('#sheet-medal'), 'Got it ends it for good, Medallions still open');
      await click('#sheet-medal .sheet-x');
      await click('#sheet-skin .sheet-x');
      await click('#screen-shop [data-stab="ex"]');
      ok(await ev("(function(){var c=document.querySelector('#shop-supply .chest-card'),b=c&&c.querySelector('.chest-wait');return !!(c&&!c.classList.contains('ready')&&!c.querySelector('.badge-dot')&&b&&b.disabled&&/12/.test(b.textContent));})()") && !(await visible('#tab-ex-dot')),
         'and no second gift comes after it: the chest stands open, its button counts down (' + (await ev("(document.querySelector('#shop-supply .chest-wait')||{}).textContent")) + ')');
      await shot('16j-chest-opened');
      await clickFor('#btn-back', '#screen-title');
      ok(await ev("!document.getElementById('market-badge').classList.contains('badge-dot')"), 'and the yellow dot is off the Market');
    } else ok(false, 'the medallions\' first part is in the Market\'s daily chest for a save that never had it');
    /* today's free gift opened already: the first part comes all the same,
       and leaves the free gift's clock alone */
    var since = Date.now() - 3600e3;
    await ev("Game.stop&&Game.stop();(function(){var s=JSON.parse(localStorage.getItem('icedash-save-v1'));s.med.intro=0;s.gift=" + since + ";localStorage.setItem('icedash-save-v1',JSON.stringify(s));})();1");
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/index.html' }, sid);
    for (var lg2 = 0; lg2 < 60 && !(await visible('#screen-title')); lg2++) await sleep(200);
    await waitFor('#market-badge', 4000);
    await clickFor('#screen-title [data-action="shop"]', '#screen-shop');
    await click('#screen-shop [data-stab="ex"]');
    ok(await waitFor('#shop-supply .chest-open', 4000), 'with today\'s chest opened an hour ago, the first part\'s chest is there all the same');
    var mh0 = await readSave();
    await click('#shop-supply .chest-open');
    var mh1 = await readSave();
    ok(await waitFor('#sheet-gift', 2000) && mh1.med.parts === mh0.med.parts + 1 && mh1.gift === since && !(await visible('#gift-next')),
       'a part again, and the free gift\'s clock is left as it was (no "12 hours" line)');
    /* the tour put by, and the free gift made ready, for the free gift's own checks */
    await ev("Game.stop&&Game.stop();(function(){var s=JSON.parse(localStorage.getItem('icedash-save-v1'));s.med.intro=2;s.gift=0;localStorage.setItem('icedash-save-v1',JSON.stringify(s));})();1");
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/index.html' }, sid);
    for (var lg3 = 0; lg3 < 60 && !(await visible('#screen-title')); lg3++) await sleep(200);
    await waitFor('#market-badge', 4000);
    /* the free gift (1.3.3), the daily chest in the Market since 17 Dec
       2026: a tap pays fish, a golden fish, a life or (1.3.16) a medallion's
       part, and it stands open for 12 hours. This opens the Market in this
       page again too: the frames check below reads its list. */
    await clickFor('#screen-title [data-action="shop"]', '#screen-shop');
    await click('#screen-shop [data-stab="ex"]');
    if (await visible('#shop-supply .chest-open')) {
      var g0 = await readSave();
      await click('#shop-supply .chest-open');
      var g1 = await readSave();
      ok(await waitFor('#sheet-gift', 2000) && (g1.fish > g0.fish || g1.gold > g0.gold || (g1.lives || 0) > (g0.lives || 0) ||
          ((g1.med || {}).parts || 0) > ((g0.med || {}).parts || 0) ||                      // or a rare look: 15 in 100 since 24 Dec 2026
          g1.alts.own.length > g0.alts.own.length || g1.prof.own.length > g0.prof.own.length || (g1.prof.ribs || []).length > (g0.prof.ribs || []).length) &&
         g1.gift > 0 && !(await ev("!!document.querySelector('#shop-supply .chest-open')")),
         'the free gift opens, pays (' + (await ev("document.getElementById('gift-prize').textContent")) + ') and is gone until the next');
      /* a tap on it while it shakes opens it at once (14 Dec 2026): the
         words come long before the 1.6 s it takes when left alone */
      var gt0 = Date.now(), early = !(await visible('#sheet-gift.gift-done'));
      await click('#gift-art');
      ok(early && await waitFor('#sheet-gift.gift-done', 4000) && Date.now() - gt0 < 1100,
         'and a tap while it shakes opens it at once, the words and the button with it (' + (Date.now() - gt0) + ' ms)');
      await giftClose();
    } else ok(false, 'the daily chest is in the Market for a save that never opened one');
    /* the three chests for sale (17 Dec 2026): after the daily one, 1, 2
       and 5 prizes for fish; the dearest the purse can pay for is bought */
    var cs = await ev("[].map.call(document.querySelectorAll('#shop-supply .chest-tile'),function(e){var b=e.querySelector('[data-buy-chest]');return {nm:e.querySelector('.chest-nm').textContent,n:e.querySelector('.chest-n').textContent,lv:+b.getAttribute('data-buy-chest'),off:b.disabled};})");
    ok(cs.length === 3 && await ev("(function(){var c=document.querySelectorAll('#shop-supply > *');return c[0].classList.contains('chest-card')&&c[1].classList.contains('chest-shop');})()") &&
       cs[0].nm === await ev("t('chest.1')") && cs[2].n === await ev("t('chest.prizes',{n:5})"),
       'Extras: the daily chest, then three for sale (' + cs.map(function (C) { return C.nm + ', ' + C.n; }).join('; ') + ')');
    var c0 = await readSave(), PRICES = { 1: 350, 2: 700, 3: 1500 };          // the owner's audit, 17 Dec 2026
    var lvBuy = c0.fish >= 1500 ? 3 : c0.fish >= 700 ? 2 : c0.fish >= 350 ? 1 : 0;
    ok(cs.every(function (C) { return C.off === (c0.fish < PRICES[C.lv]); }), 'and only those the purse can pay for (' + c0.fish + ' fish) can be bought');
    if (lvBuy) {
      await click('#shop-supply [data-buy-chest="' + lvBuy + '"]');
      var c1 = await readSave();
      var looks = (c1.alts.own.length - c0.alts.own.length) + (c1.prof.own.length - c0.prof.own.length) + ((c1.prof.ribs || []).length - (c0.prof.ribs || []).length);
      var gained = (c1.gold - c0.gold > 0) + (c1.med.parts > c0.med.parts) + ((c1.lives || 0) > (c0.lives || 0)) + (c1.fish > c0.fish - PRICES[lvBuy]) + (looks > 0);
      ok(await waitFor('#sheet-gift', 2000) && await ev("document.getElementById('gift-title').textContent === t('chest." + lvBuy + "') && document.getElementById('gift-next').classList.contains('hidden')") &&
         gained >= 1,
         'a chest bought (' + lvBuy + '): paid for, opened under its own name, no "12 hours" line, every prize by chance');
      /* one prize at a time, Next to the last (the owner, 17 Dec 2026): a
         count over it, Next under it; then the list of all of it, Great!
         under that (26 Dec 2026) */
      var NPZ = { 1: 1, 2: 2, 3: 5 }[lvBuy], seen = [], stepsOk = true;
      await click('#gift-art');
      for (var si = 0; si < NPZ; si++) {
        stepsOk = await waitFor('#sheet-gift.gift-done', 4000) && stepsOk;
        var st = await ev("(function(){var v=function(id){return !document.getElementById(id).classList.contains('hidden');};return {cnt:document.getElementById('gift-count').textContent,cntOn:v('gift-count'),next:v('gift-step'),done:v('gift-ok'),words:document.getElementById('gift-prize').textContent};})()");
        var lastStep = si === NPZ - 1;
        stepsOk = stepsOk && !!st.words && st.next && !st.done && (NPZ < 2 ? !st.cntOn : st.cntOn && st.cnt === (si + 1) + ' / ' + NPZ);
        seen.push(st.words);
        if (si === 0) await shot('16k-chest-bought');
        if (lastStep) await shot('16k2-chest-last');
        await click('#gift-step'); await sleep(120);
      }
      ok(stepsOk, 'its prizes come one at a time, Next on each: ' + JSON.stringify(seen));
      var sum = await ev("(function(){var v=function(id){return !document.getElementById(id).classList.contains('hidden');};var rows=[].map.call(document.querySelectorAll('#gift-sum .sum-row'),function(e){return e.className.replace('sum-row sum-','');});return {on:v('gift-sum'),rows:rows,ok:v('gift-ok'),next:v('gift-step'),art:getComputedStyle(document.getElementById('gift-art')).display,words:document.getElementById('gift-prize').textContent};})()");
      var kinds = {}; c1.fish > c0.fish - PRICES[lvBuy] && (kinds.fish = 1); c1.gold > c0.gold && (kinds.gold = 1); (c1.lives || 0) > (c0.lives || 0) && (kinds.life = 1); c1.med.parts > c0.med.parts && (kinds.part = 1);
      await shot('16k3-chest-sum');
      ok(sum.on && sum.ok && !sum.next && sum.art === 'none' && sum.words === await ev("t('sum.title')") &&
         Object.keys(kinds).every(function (K) { return sum.rows.indexOf(K) >= 0; }) && sum.rows.length >= 1 && sum.rows.length <= NPZ,
         'then the list of all of it, one row a kind, Great! under it: ' + JSON.stringify(sum.rows));
      await click('#gift-ok');
    }
    /* a rare look out of a chest (17 Dec 2026): each prize 3 in 100 a skin
       for a creature the player has, 5 in 100 a frame not had (1 and 3 until 24 Dec 2026), a chest's own
       among them. Math.random is set for the one tap only: the first draw
       picks the kind, the second which one (the last of the frames not had,
       a chest's own; the first skin, the zombie, taken away for it and
       worn again after) */
    await ev("Game.stop&&Game.stop();(function(){var s=JSON.parse(localStorage.getItem('icedash-save-v1'));s.gift=0;s.fish=Math.max(s.fish,5000);s.alts.own=s.alts.own.filter(function(a){return a!=='zombie';});delete s.alts.on.snowcap;localStorage.setItem('icedash-save-v1',JSON.stringify(s));})();1");
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/index.html' }, sid);
    for (var lg4 = 0; lg4 < 60 && !(await visible('#screen-title')); lg4++) await sleep(200);
    await clickFor('#screen-title [data-action="shop"]', '#screen-shop');
    await click('#screen-shop [data-stab="ex"]');
    await waitFor('#shop-supply .chest-open', 4000);
    function rigged(q, sel) {
      return ev("(function(){var q=" + JSON.stringify(q) + ",R=Math.random;Math.random=function(){return q.length?q.shift():R();};try{document.querySelector('" + sel + "').click();}finally{Math.random=R;}return 1;})()");
    }
    var lastChest = await ev("FRAMES[FRAMES.length-1].id");
    /* the draws: a frame, then how rare (the last kind, Legendary), then which (the last of them) */
    await rigged([0.05, 0.999, 0.999], '#shop-supply .chest-open');
    var rf = await readSave();
    ok(await waitFor('#sheet-gift', 2000) && rf.prof.own.indexOf(lastChest) >= 0 &&
       await ev("document.getElementById('gift-prize').textContent === t('find.frame',{f:t('prof.f." + lastChest + "')}) && !document.getElementById('gift-look').classList.contains('hidden') && !!document.querySelector('#gift-look .pcard-av.pf-" + lastChest + " canvas')"),
       'the daily chest can hold a frame found only in chests: had, named, shown round the player\'s face (' + lastChest + ')');
    /* how rare it is (17 Dec 2026): said over its words, in its colour; one that moves comes out
       still: it moves only on a profile opened (the owner, 17 Dec 2026) */
    ok(await ev("(function(){var r=document.getElementById('gift-rar');return frameRar('" + lastChest + "')==='legendary'&&r.classList.contains('rar-legendary')&&!r.classList.contains('hidden')&&r.textContent===t('rar.legendary')&&!document.querySelector('#gift-look .pfx-on, #gift-look .pfx');})()"),
       'a Legendary frame: its rarity over its words, and it comes out still (it moves on a profile)');
    await click('#gift-art');
    await waitFor('#sheet-gift.gift-done', 4000);
    await shot('16l-chest-rare-frame');
    await giftClose();
    var rs0 = await readSave();
    await rigged([0.015, 0], '#shop-supply [data-buy-chest="1"]');
    var rs1 = await readSave(), newAlt = rs1.alts.own.filter(function (a) { return rs0.alts.own.indexOf(a) < 0; })[0];
    ok(await waitFor('#sheet-gift', 2000) && !!newAlt && rs1.fish === rs0.fish - PRICES[1] &&
       await ev("(function(){var A=ALT_BY_ID['" + newAlt + "'];return document.getElementById('gift-prize').textContent === t('find.skin',{skin:t('alt.'+A.id),who:t('skin.'+A.of+'.name')}) && !!document.querySelector('#gift-look .pcard-av canvas');})()"),
       'a bought chest can hold a skin for a creature the player has, no rarity over it (' + (await ev("document.getElementById('gift-rar').classList.contains('hidden')")) + ', ' + (await ev("document.getElementById('gift-prize').textContent")) + ')');
    await click('#gift-art');
    await waitFor('#sheet-gift.gift-done', 4000);
    await shot('16m-chest-rare-skin');
    await giftClose();
    /* a ribbon out of a chest (24 Dec 2026, the owner: a frame 5 in 100, a ribbon 7, never one
       already had): the draws a ribbon, then how rare (the last kind, Legendary), then which */
    var rr0 = await readSave(), lastRib = await ev("TITLES.filter(function(T){return T.rib&&T.anim;}).pop().id");
    await rigged([0.11, 0.999, 0.999], '#shop-supply [data-buy-chest="1"]');
    var rr1 = await readSave();
    ok(await waitFor('#sheet-gift', 2000) && rr1.prof.ribs.indexOf(lastRib) >= 0 && (rr0.prof.ribs || []).indexOf(lastRib) < 0 &&
       await ev("document.getElementById('gift-prize').textContent === t('find.rib',{r:t('prof.t." + lastRib + "')}) && !!document.querySelector('#gift-look .gift-rib .rb.rb-" + lastRib + "') && document.getElementById('gift-rar').classList.contains('rar-legendary')"),
       'a chest can hold a ribbon not had: had, named, the ribbon itself shown, its rarity over it (' + lastRib + ')');
    await click('#gift-art');
    await waitFor('#sheet-gift.gift-done', 4000);
    await shot('16m2-chest-ribbon');
    await giftClose();
    /* and never one already had: the same draws again give the next Legendary */
    await rigged([0.11, 0.999, 0.999], '#shop-supply [data-buy-chest="1"]');
    var rr2 = await readSave(), newRib = rr2.prof.ribs.filter(function (r) { return rr1.prof.ribs.indexOf(r) < 0; });
    ok(await waitFor('#sheet-gift', 2000) && newRib.length === 1 && newRib[0] !== lastRib,
       'the same draws again never give the ribbon already had (' + JSON.stringify(newRib) + ')');
    await click('#gift-art');
    await waitFor('#sheet-gift.gift-done', 4000);
    await giftClose();
    await click('#screen-shop [data-stab="fr"]');
    ok(!(await ev("FRAMES.some(function(F){return F.currency==='chest'&&!!document.querySelector('#shop-frames [data-frame=\"'+F.id+'\"]');})")),
       'the chest frames are never for sale in the Market');
    ok(await ev("[].every.call(document.querySelectorAll('#shop-frames .look-tile'),function(e){var c=e.querySelector('.rar-chip');return c&&c.classList.contains('rar-'+frameRar(e.getAttribute('data-frame')));})"),
       'every frame in the Market says how rare it is');
    /* the zombie worn again, as the checks below have it */
    await ev("Game.stop&&Game.stop();(function(){var s=JSON.parse(localStorage.getItem('icedash-save-v1'));s.alts.on.snowcap='zombie';localStorage.setItem('icedash-save-v1',JSON.stringify(s));})();1");
    await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/index.html' }, sid);
    for (var lg5 = 0; lg5 < 60 && !(await visible('#screen-title')); lg5++) await sleep(200);
    await clickFor('#screen-title [data-action="shop"]', '#screen-shop');
    await clickFor('#btn-back', '#screen-title');
    await clickFor('[data-action="profile"]', '#screen-profile');
    /* only what the player has (1.3.3): the frames owned, the titles won,
       no price and no word on how to get anything; the frames are bought
       in the Market */
    ok(await ev("(function(){var s=JSON.parse(localStorage.getItem('icedash-save-v1'));return !!document.querySelector('#prof-preview .pcard.hero') && document.querySelectorAll('#prof-frames .look-tile').length === s.prof.own.length && document.querySelectorAll('#prof-titles .title-row').length === TITLES.filter(function(T){return titleWon(s,T);}).length && !document.querySelector('#screen-profile .tag-price, #screen-profile .tag-event, #screen-profile .title-row.locked, #screen-profile .look-buy') && !!document.querySelector('#prof-avatars [data-av=\"snowcap:zombie\"]');})()"),
       'My profile: the big card, the avatars (the zombie among them), only the frames owned and the titles won, nothing to buy');
    ok(await ev("document.querySelectorAll('#screen-shop [data-stab=\"fr\"]').length === 1 && document.querySelectorAll('#shop-frames .look-tile').length === FRAMES.filter(function(F){return F.currency!=='event'&&F.currency!=='chest';}).length"),
       'and the Market has the frames to buy (not the chests\' own)');
    /* the medals (1.3.3): none to three of the trophies earned */
    await click('#screen-profile [data-ptab="me"]');
    var mt = await ev("(function(){var s=JSON.parse(localStorage.getItem('icedash-save-v1'));return {tiles:document.querySelectorAll('#prof-medals .medal-tile').length,earned:s.ach.length};})()");
    ok(mt.tiles === mt.earned, 'Medals lists every trophy earned and no other (' + mt.tiles + ' of ' + mt.earned + ')');
    if (mt.tiles) {
      var tiles = await ev("Array.prototype.map.call(document.querySelectorAll('#prof-medals .medal-tile'),function(e){return e.getAttribute('data-medal');})");
      for (var mi = 0; mi < Math.min(4, tiles.length); mi++) await click('#prof-medals [data-medal="' + tiles[mi] + '"]');
      var ms = (await readSave()).prof.medals;
      ok(ms.length === Math.min(3, tiles.length) && await ev("document.querySelectorAll('#prof-preview .pcard-medals canvas').length") === ms.length,
         'up to three go on the card, a fourth is refused (' + ms.join() + ')');
      await click('#prof-medals [data-medal="' + tiles[0] + '"]');
      ok((await readSave()).prof.medals.indexOf(tiles[0]) < 0, 'a tap on one worn takes it off');
      if (await ev("!!(window.ICEDASH_PLATFORM&&ICEDASH_PLATFORM.boardCard)"))
        ok(await ev("JSON.stringify(profileFrom(ICEDASH_PLATFORM.boardCard()).medals)===JSON.stringify(JSON.parse(localStorage.getItem('icedash-save-v1')).prof.medals)"),
           'and the card sent to the board carries them');
    }
    await click('#screen-profile [data-ptab="av"]');
    /* a tap on an avatar or a frame shows it on the card first; Choose puts
       it on (the owner, 14 Dec 2026: a tap chose at once) */
    var av0 = JSON.stringify((await readSave()).prof);
    /* the zombie bought above is worn, so it is the avatar already: shown
       as worn, with no Choose beside it */
    await click('#prof-avatars [data-av="snowcap:zombie"]');
    ok(await waitFor('#sheet-frame', 2000) && JSON.stringify((await readSave()).prof) === av0 &&
       await ev("document.getElementById('sheet-frame-name').textContent === t('alt.zombie') && !document.getElementById('sheet-frame-tag').classList.contains('hidden') && document.getElementById('sheet-frame-btn').classList.contains('hidden')"),
       'a tap on the avatar it is now shows it as worn, with no Choose');
    await click('#sheet-frame .sheet-x');
    await click('#prof-avatars [data-av="snowcap:"]');
    ok(await waitFor('#sheet-frame', 2000) && JSON.stringify((await readSave()).prof) === av0 &&
       await ev("document.getElementById('sheet-frame-btn').textContent === t('shop.wear') && !document.getElementById('sheet-frame-btn').classList.contains('hidden') && document.getElementById('sheet-frame-tag').classList.contains('hidden')"),
       'a tap on another avatar opens it on the card with Choose, and nothing is chosen yet');
    await click('#sheet-frame-btn');
    var avl = (await readSave()).prof.av;
    ok(avl && avl.skin === 'snowcap' && avl.alt === '' && await ev("!document.getElementById('sheet-frame-tag').classList.contains('hidden') && document.getElementById('sheet-frame-btn').classList.contains('hidden')"),
       'Choose makes it the avatar, and it is kept, Choose gone (' + JSON.stringify(avl) + ')');
    await click('#sheet-frame .sheet-x');
    await click('#screen-profile [data-ptab="fr"]');
    var pf0 = (await readSave()).prof, pfOther = pf0.own.filter(function (id) { return id !== pf0.frame; })[0];
    if (pfOther) {
      await click('#prof-frames [data-frame="' + pfOther + '"]');
      ok(await waitFor('#sheet-frame', 2000) && (await readSave()).prof.frame === pf0.frame, 'a tap on a frame in My profile shows it first (' + pfOther + ')');
      await click('#sheet-frame-btn');
      ok((await readSave()).prof.frame === pfOther, 'and Choose puts it on');
      await click('#sheet-frame .sheet-x');
    }
    await click('#screen-profile [data-ptab="av"]');
    await shot('16f-profile');
    await clickFor('#btn-back', '#screen-title');

    /* A trophy not yet earned, tapped, goes where it is earned. */
    await clickFor('[data-action="trophies"]', '#screen-ach');
    var goes = await ev("Array.from(document.querySelectorAll('#ach-list [data-go]')).map(function(e){return e.getAttribute('data-go');}).join(',')");
    ok(goes.split(',').length >= 20 && /rush/.test(goes) && /shop/.test(goes),
       'every trophy not yet earned is a way to where it is earned (' + goes.split(',').length + ')');
    ok(await clickFor('#ach-list [data-go="rush"]', '#hud') >= 0 && await ev("Game.debug().mode") === 'rush',
       'a Time Rush trophy starts Time Rush');
  } else {
    ok(await clickFor('#tut-skip', '#screen-title') >= 0, 'Skip leaves it for the title');
    ok((await readSave()).tutDone === true, 'and the save remembers it was skipped');
  }
  await ev("Game.stop&&Game.stop();1");
  await cdp.send('Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/index.html' }, sid);
  for (var tr = 0; tr < 60 && !(await visible('#screen-title')); tr++) await sleep(200);
  ok(await visible('#screen-title') && !(await visible('#tut-card')),
     'and coming back, it is not shown again');
  /* the title is in the page itself and shows before the scripts have run:
     wait for the game too (9 Dec 2026: a bigger game.js was still loading
     on the phone-sized page when Neon Nights below was started) */
  for (tr = 0; tr < 60 && !(await ev("typeof Game!=='undefined'&&document.readyState==='complete'")); tr++) await sleep(200);

  /* Neon, the newest stretch, on its own marked line */
  await ev("(function(){document.querySelectorAll('.screen').forEach(function(e){e.classList.add('hidden');});" +
           "Game.stop();Game.start(0,{over:function(){}},'snowcap','neonnights',0);var W=Game.debug();W.invuln=99999;W.grace=99999;})();1");
  await sleep(1600);
  var nb = await ev("(function(){var W=Game.debug();return {biome:W.biome,name:BIOMES[W.biome].name,course:W.course&&W.course.id};})()");
  ok(nb.name === 'Neon' && nb.course === 'neonnights', 'Neon Nights rides in the Neon stretch (' + JSON.stringify(nb) + ')');
  await shot('20-neon');
  await ev("Game.stop();1");

  /* Every stretch's tune, played for a moment in a real AudioContext. */
  var tunes = await ev("(async function(){Sfx.unlock&&Sfx.unlock();Sfx.music(true);var n=0;" +
    "for(var i=0;i<BIOMES.length;i++){Sfx.mood(BIOMES[i].mood||'base');n++;await new Promise(function(r){setTimeout(r,250);});}" +
    "Sfx.music(false);return n;})()");
  var stretches = await ev('BIOMES.length');
  ok(tunes === stretches, 'every stretch\'s tune plays in the browser (' + tunes + ' of ' + stretches + ')');

  ok(errs.length === 0, 'nothing on the console (' + (errs.length ? errs.join(' | ') : 'clean') + ')');
  ok(retries <= 3, 'the interface answers the first tap (' + retries +
                   ' tap(s) had to be repeated)');
  return errs;
}

(async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  var only = process.argv[2];
  var server = await serve();
  var profile = fs.mkdtempSync(path.join(os.tmpdir(), 'icedash-chrome-'));
  var br = chrome(profile);
  var cdp = null;
  try {
    var url = await wsTarget();
    cdp = CDP(url); await cdp.ready;
    for (var key in PLATFORMS) {
      if (only && key !== only) continue;
      var t = await cdp.send('Target.createTarget', { url: 'about:blank' });
      var at = await cdp.send('Target.attachToTarget', { targetId: t.targetId, flatten: true });
      await walk(cdp, at.sessionId, PLATFORMS[key]);
      await cdp.send('Target.closeTarget', { targetId: t.targetId });
    }
  } finally {
    if (cdp) cdp.close();
    br.kill(); server.close();
  }
  console.log('\nscreenshots in ' + SHOTS);
  if (fail) { console.log('\n' + fail + ' FAILURE(S)'); process.exit(1); }
  console.log('\nplaytest passed');
})().catch(function (e) { console.error('playtest blew up: ' + e.message); process.exit(1); });
