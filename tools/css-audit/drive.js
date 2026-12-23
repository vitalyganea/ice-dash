// node drive.js : headless Chrome over CDP, the game served at 127.0.0.1:8741, the analyzer run on many screens
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const BASE = 'http://127.0.0.1:8741/';
const DPORT = 9455, PROFILE = path.join(__dirname, 'chrome-profile');
const RULES = require('./rules.json').rules.filter(r => r.kind === 'style');
const ANALYZER = fs.readFileSync(path.join(__dirname, 'page-analyzer.js'), 'utf8');
let CHPID = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function getJSON(u) { return new Promise((res, rej) => http.get(u, r => { let b = ''; r.on('data', c => b += c); r.on('end', () => { try { res(JSON.parse(b)); } catch (e) { rej(e); } }); }).on('error', rej)); }
function CDP(url) {
  const ws = new WebSocket(url); let id = 0; const waits = {}, ls = [];
  const ready = new Promise(r => ws.onopen = r);
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waits[m.id]) { waits[m.id](m); delete waits[m.id]; } else if (m.method) ls.forEach(f => f(m)); };
  return { ready, on: f => ls.push(f), close: () => ws.close(),
    send: (method, params, sessionId) => new Promise((res, rej) => { const n = ++id; waits[n] = m => m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result); ws.send(JSON.stringify({ id: n, method, params: params || {}, sessionId })); }) };
}
(async () => {
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const ch = cp.spawn('google-chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + DPORT, '--user-data-dir=' + PROFILE, 'about:blank'], { stdio: 'ignore' });
  CHPID = ch.pid;
  let wsu; for (let i = 0; i < 80; i++) { try { const v = await getJSON('http://127.0.0.1:' + DPORT + '/json/version'); if (v.webSocketDebuggerUrl) { wsu = v.webSocketDebuggerUrl; break; } } catch (e) {} await sleep(250); }
  const c = CDP(wsu); await c.ready;
  const { targetId } = await c.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId: S } = await c.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (m, p) => c.send(m, p, S);
  await send('Page.enable'); await send('Runtime.enable');
  const errors = [];
  c.on(m => { if (m.sessionId !== S) return;
    if (m.method === 'Runtime.exceptionThrown') errors.push('exception: ' + (m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text).slice(0, 200));
    if (m.method === 'Runtime.consoleAPICalled' && (m.params.type === 'error' || m.params.type === 'warning')) errors.push(m.params.type + ': ' + m.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 200)); });
  async function ev(expr, awaitP) {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: !!awaitP, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text).slice(0, 300));
    return r.result.value;
  }
  async function load(url, vp) {
    await send('Emulation.setDeviceMetricsOverride', { width: vp.w, height: vp.h, deviceScaleFactor: vp.dpr || 2, mobile: !!vp.touch });
    await send('Emulation.setTouchEmulationEnabled', vp.touch ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: vp.reduce ? 'reduce' : 'no-preference' }] });
    await send('Page.navigate', { url });
    for (let i = 0; i < 60; i++) { await sleep(250); try { if (await ev('document.readyState') === 'complete') break; } catch (e) {} }
    await sleep(2500);
  }
  // saves
  const SAVES = {
    mid: `(function(){var s=JSON.parse(localStorage['icedash-save-v1']||'{}');s.best=1843;s.runs=25;s.tutDone=true;s.starter=2;s.courses={firstlight:3,narrows:1};s.fish=2500;s.gold=30;s.comicSeen={snowcap:true};s.lang='en';localStorage['icedash-save-v1']=JSON.stringify(s);})()`,
    all: `(function(){var s=JSON.parse(localStorage['icedash-save-v1']||'{}');s.owned=SKINS.map(function(k){return k.id;});s.fish=99999;s.gold=999;s.ach=ACHIEVEMENTS.map(function(a){return a.id;});s.best=12000;s.runs=99;s.tutDone=true;s.starter=2;s.courses={};COURSES.forEach(function(cd){s.courses[cd.id]=3;});s.prof={own:FRAMES.map(function(F){return F.id;}),frame:'ice',title:'rookie',medals:[]};s.lang='ro';s.comicSeen={};SKINS.forEach(function(k){s.comicSeen[k.id]=true;});localStorage['icedash-save-v1']=JSON.stringify(s);})()`
  };
  const click = sel => `(function(){var e=document.querySelector(${JSON.stringify(sel)});if(!e)return 'none';e.click();return 'ok';})()`;
  const clickAll = sel => `(function(){var l=document.querySelectorAll(${JSON.stringify(sel)});return l.length;})()`;
  const STEPS = [
    ['title', ''],
    ['title+continue', `document.getElementById('resume-row').classList.remove('hidden');dispatchEvent(new Event('resize'))`],
    ['title-back', `document.getElementById('resume-row').classList.add('hidden');dispatchEvent(new Event('resize'))`, true],
    ['help', click('#screen-title [data-action="help"]')],
    ['settings', click('[data-action="back-title"], #btn-back') + ';' + click('#screen-title [data-action="settings"]') + `;document.getElementById('set-xfer').classList.remove('hidden')`],
    ['lang-sheet', click('#lang-open')],
    ['xfer-sheet', click('[data-action="close-sheet"]') + ';' + click('[data-action="xfer-in"]')],
    ['trophies', click('#btn-back') + ';' + click('#screen-title [data-action="trophies"]')],
    ['shop', click('#btn-back') + ';' + click('#screen-title [data-action="shop"]')],
    ...[0, 1, 2, 3, 4, 5].map(i => ['shop-tab' + i, `(function(){var b=document.querySelectorAll('#screen-shop .shop-tabs button')[${i}];if(b)b.click();return !!b;})()`]),
    ['shop-sheet', `(function(){document.querySelectorAll('#screen-shop .shop-tabs button')[0].click();var e=document.querySelector('#screen-shop [data-skin], #screen-shop .skin-card, #screen-shop .shelf-item, #screen-shop button.creature');if(e)e.click();return e?e.className:'none';})()`],
    ['profile', click('[data-action="close-sheet"]') + ';' + click('#btn-back') + ';' + click('#screen-title [data-action="profile"]')],
    ...[1, 2, 3].map(i => ['profile-tab' + i, `(function(){var b=document.querySelectorAll('#screen-profile .prof-tab')[${i}];if(b)b.click();return !!b;})()`]),
    ['modes', click('#btn-back') + ';' + click('#screen-title [data-action="modes"]')],
    ['event', click('#btn-event')],
    ['modes2', click('#btn-back') + ';' + click('#screen-title [data-action="modes"]')],
    ['runs', click('#btn-back') + ';' + click('#screen-title [data-action="runs"]')],
    ['board', click('#btn-back') + ';' + click('#screen-title [data-action="board"], #title-best')],
    ['play', click('#btn-back') + ';' + click('#screen-title [data-action="play"]'), false, 3000],
    ['pause', `document.getElementById('btn-menu').click()`],
    // the screens and sheets not reached by a tap, shown as they stand
    ...['screen-over', 'screen-tutdone', 'screen-revive', 'screen-dragon', 'screen-comic', 'sheet-skin', 'sheet-medal', 'sheet-update', 'sheet-prof', 'sheet-frame', 'sheet-gift'].map(id =>
      ['raw-' + id, `(function(){document.querySelectorAll('.screen,.sheet').forEach(function(e){e.classList.add('hidden')});var e=document.getElementById('${id}');e.classList.remove('hidden');dispatchEvent(new Event('resize'));return 1;})()`])
  ];
  const VPS = [
    { name: 'phone360', w: 360, h: 740, touch: 1, dpr: 3 },
    { name: 'phone390', w: 390, h: 844, touch: 1, dpr: 3 },
    { name: 'land', w: 844, h: 390, touch: 1, dpr: 3 },
    { name: 'desk', w: 1280, h: 800, touch: 0, dpr: 1 },
    { name: 'small', w: 320, h: 568, touch: 1, dpr: 2, reduce: 1 }
  ];
  const results = []; const log = [];
  for (const save of ['mid', 'all']) for (const vp of VPS) {
    // fresh storage, the save written, reload
    await load(BASE + 'index.html', vp);
    await ev('localStorage.clear()');
    await load(BASE + 'index.html', vp);
    await ev(SAVES[save]);
    await load(BASE + 'index.html', vp);
    await ev(ANALYZER);
    const su = await ev('JSON.stringify(__CA.setup(' + JSON.stringify(RULES.map(r => ({ file: r.file, line: r.line, sel: r.sel, ctx: r.ctx, decls: r.decls, order: r.order }))) + '))');
    log.push(save + ' ' + vp.name + ' setup ' + su);
    for (const [tag, js, quiet, wait] of STEPS) {
      let r = '';
      try { if (js) r = await ev(js); } catch (e) { r = 'ERR ' + e.message; }
      await sleep(wait || 700);
      try { const a = await ev(`JSON.stringify(__CA.analyze(${JSON.stringify(tag)}))`); if (!quiet) log.push('  ' + tag + ' -> ' + JSON.stringify(r) + ' ' + a); } catch (e) { log.push('  ' + tag + ' analyze ERR ' + e.message); }
    }
    results.push({ save, vp: vp.name, dump: await ev('__CA.dump()') });
    console.log(save, vp.name, 'done');
  }
  fs.writeFileSync(path.join(__dirname, 'cascade.json'), JSON.stringify({ results, log, errors }));
  console.log(log.join('\n'));
  console.log('page errors', errors.length); errors.slice(0, 30).forEach(e => console.log('  ' + e));
  c.close(); ch.kill();
  process.exit(0);
})().catch(e => { console.error(e); try { process.kill(CHPID); } catch (x) {} process.exit(1); });
