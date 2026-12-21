/* The trophies as Play Games / Game Center achievements (TODO 16): what
   Play Console and App Store Connect ask for, made from the game itself.

     node tools/achievements/make.js [http://127.0.0.1:8732/index.html]

   with the game served at that address (python3 -m http.server). Writes to
   store/achievements/:
     icons/<id>.png   512x512, the trophy's medal (portraits.js drawMedal)
                      on the game's icy blue, no transparency (Apple wants none)
     achievements.csv one row a trophy: Play / Game Center id, kind, steps,
                      points, then name and description in en ru ro es pt de
     README.md        the same as a table, and how to enter it
   Points: the owner's list (21 Dec 2026): each trophy's fish reward over 700
   points in all, in 5s, at least 5; the rest of the 1000 each store allows
   kept for trophies added later. */
'use strict';
const cp = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const URL = process.argv[2] || 'http://127.0.0.1:8732/index.html';
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'store', 'achievements');
const PORT = 9473, sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(path.join(OUT, 'icons'), { recursive: true });
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'achicons-'));
const chrome = cp.spawn('google-chrome', ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + prof,
  '--mute-audio', '--no-first-run', 'about:blank'], { stdio: 'ignore' });

const PAGE = function () {
  var LANGS_OUT = ['en', 'ru', 'ro', 'es', 'pt', 'de'];
  var tot = 0; ACHIEVEMENTS.forEach(function (a) { tot += a.reward; });
  var pts = ACHIEVEMENTS.map(function (a) { return Math.max(5, Math.min(100, Math.round(a.reward / tot * 700 / 5) * 5)); });
  var sum = pts.reduce(function (x, y) { return x + y; }, 0);
  while (sum > 700) { var i = pts.indexOf(Math.max.apply(null, pts)); pts[i] -= 5; sum -= 5; }
  var keep = getLang(), rows = [];
  ACHIEVEMENTS.forEach(function (a, k) {
    var counted = a.goal >= 2 && a.goal <= 10000, r = { n: k + 1, id: a.id, kind: counted ? 'incremental' : 'standard',
      steps: counted ? a.goal : '', points: pts[k], reward: a.reward };
    LANGS_OUT.forEach(function (l) {
      setLang(l);
      r['name_' + l] = t('ach.' + a.id + '.name');
      r['desc_' + l] = t('ach.' + a.id + '.desc', { n: achGoal(a) });
    });
    /* the icon: the icy blue of the title, the medal on it */
    var S = 512, cv = document.createElement('canvas'); cv.width = S; cv.height = S;
    var c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, S);
    g.addColorStop(0, '#bfe6ff'); g.addColorStop(1, '#5aa7e6');
    c.fillStyle = g; c.fillRect(0, 0, S, S);
    /* the ribbon from the top edge, as if the medal hung from it */
    var m = document.createElement('canvas'), M = 480;
    drawMedal(m, M, a.id);
    c.drawImage(m, (S - M) / 2, 0, M, M);
    r.png = cv.toDataURL('image/png').split(',')[1];
    rows.push(r);
  });
  setLang(keep);
  return JSON.stringify({ rows: rows, sum: sum });
};

(async () => {
  let tabs;
  for (let i = 0; i < 60; i++) { try { tabs = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (tabs.length) break; } catch (e) {} await sleep(200); }
  const page = tabs.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let id = 0; const wait = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait[d.id]) { wait[d.id](d); delete wait[d.id]; } };
  const send = (method, params) => new Promise(r => { const i = ++id; wait[i] = r; ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  await send('Emulation.setDeviceMetricsOverride', { width: 600, height: 800, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: URL });
  await sleep(4000);
  const r = await send('Runtime.evaluate', { expression: '(' + PAGE + ')()', returnByValue: true });
  if (!r.result || !r.result.result || r.result.result.type !== 'string') { console.error('page failed', JSON.stringify(r).slice(0, 600)); chrome.kill(); process.exit(1); }
  const { rows, sum } = JSON.parse(r.result.result.value);
  const L = ['en', 'ru', 'ro', 'es', 'pt', 'de'];
  const q = s => '"' + String(s).replace(/"/g, '""') + '"';
  const head = ['n', 'trophy', 'play_string', 'game_center_id', 'kind', 'steps', 'points'].concat(...L.map(l => ['name_' + l, 'desc_' + l]));
  const csv = [head.join(',')].concat(rows.map(x => [x.n, x.id, 'ach_' + x.id, 'ach_' + x.id, x.kind, x.steps, x.points]
    .concat(...L.map(l => [q(x['name_' + l]), q(x['desc_' + l])])).join(','))).join('\n') + '\n';
  fs.writeFileSync(path.join(OUT, 'achievements.csv'), csv);
  const warn = [];
  rows.forEach(x => {
    fs.writeFileSync(path.join(OUT, 'icons', x.id + '.png'), Buffer.from(x.png, 'base64'));
    /* Game Center: a title of 30 characters at most; Play: 100 and 500 */
    L.forEach(l => { if (x['name_' + l].length > 30) warn.push(x.id + ' ' + l + ' name ' + x['name_' + l].length + ' > 30 (Game Center)');
                     if (x['desc_' + l].length > 200) warn.push(x.id + ' ' + l + ' desc > 200'); });
  });
  /* a canvas gives RGBA; App Store Connect wants no alpha at all: flattened to RGB */
  cp.execFileSync('python3', ['-c', "import sys,glob\nfrom PIL import Image\nfor f in glob.glob(sys.argv[1]+'/*.png'): Image.open(f).convert('RGB').save(f, optimize=True)", path.join(OUT, 'icons')]);
  let md = '# The trophies as achievements\n\nMade by `node tools/achievements/make.js` from the game itself; do not edit by hand.\n' +
    'The owner\'s list, 21 Dec 2026 (TODO 16): ' + rows.length + ' achievements, ' + sum + ' points of the 1000 each store allows ' +
    '(the rest kept for trophies added later). A published achievement cannot be deleted.\n\n' +
    '| # | trophy | kind | steps | points | English | Română |\n|---|---|---|---|---|---|---|\n' +
    rows.map(x => `| ${x.n} | \`${x.id}\` | ${x.kind} | ${x.steps} | ${x.points} | **${x.name_en}**: ${x.desc_en} | **${x.name_ro}**: ${x.desc_ro} |`).join('\n') +
    '\n\nEvery language (en ru ro es pt de) is in `achievements.csv`; the icons, 512x512 RGB, in `icons/`.\n\n' +
    '## Entering them\n\n' +
    '- **Play Console** → Play Games Services → Achievements → Add, one a row, in this order: name and description ' +
    '(English, then a translation for ru ro es pt de), the icon, incremental with its steps or not, the points; ' +
    'not hidden. Then Publish the changes to Play Games Services. Each one gets an id (CgkI…): it goes in ' +
    '`android/app/src/main/res/values/play-ids.xml` as `<string name="ach_<trophy>" translatable="false">CgkI…</string>`.\n' +
    '- **App Store Connect** → the app → Game Center → Achievements → +: Achievement ID `ach_<trophy>` ' +
    '(nothing to copy back: the app asks Game Center which exist), the points, not hidden, not achievable more than once; ' +
    'a localization for each language with the name as title, the description as both descriptions, the icon.\n';
  fs.writeFileSync(path.join(OUT, 'README.md'), md);
  console.log(rows.length + ' achievements, ' + sum + ' points; icons and table in ' + OUT);
  warn.forEach(w => console.log('WARN ' + w));
  ws.close(); chrome.kill();
  process.exit(0);
})();
