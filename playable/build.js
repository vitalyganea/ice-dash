/* ===========================================================
   build.js — the playable ad as Google Ads takes it
   -----------------------------------------------------------
   node playable/build.js   →  playable/out/index.html and
                               playable/out/icedasher-playable.zip

   One index.html with everything inside, from the files dev.html loads:
   - the game's engine, audio, stretches, creatures and portraits as they
     are, so the ad is the real hill;
   - only the words the canvas draws (hud.*, biome.*) out of js/i18n.js,
     and i18n.js's own functions after them;
   - only the CSS the ad uses out of css/style.css (the stage, the light,
     .hidden, the buttons), with the embedded font and the ad's own CSS;
   - the logo as a PNG (Google takes no .webp).
   Google's rules (help article 9981650, read 4 Dec 2026): a ZIP of at most
   5 MB and 512 files, an ad.orientation meta tag, exitapi.js as a literal
   <script> in <head> with ExitApi.exit() on the call to action, nothing
   else from outside, no localStorage, no frames, no self-closing tags.
   The build checks each of these and stops if one fails.
   =========================================================== */
var fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
var HERE = __dirname, ROOT = path.join(HERE, '..'), OUT = path.join(HERE, 'out');
var EXIT_TAG = '<script type="text/javascript" src="https://tpc.googlesyndication.com/pagead/gadgets/html5/api/exitapi.js"></script>';
function read(p) { return fs.readFileSync(path.join(ROOT, p), 'utf8'); }
function die(m) { console.error('build: ' + m); process.exit(1); }

/* ---- the words: hud.* and biome.* in all six languages ---- */
function words() {
  var src = read('js/i18n.js');
  var langs = ['ro', 'es', 'pt', 'de'].map(function (l) { return read('js/i18n-' + l + '.js'); }).join('\n;\n');   // SYSTEMS 263
  var c = { navigator: { languages: ['en'] }, window: {}, console: console };
  vm.createContext(c);
  vm.runInContext(src + '\n;' + langs + '\n;this.__S = STRINGS; this.__L = LANGS;', c);
  var keep = {};
  Object.keys(c.__S).forEach(function (k) { if (/^(hud|biome)\./.test(k)) keep[k] = c.__S[k]; });
  var tail = src.slice(src.indexOf("var LANG = 'en';"));
  if (tail.length > 6000 || tail.indexOf('function t(') < 0) die('i18n.js changed shape: its functions are not where they were');
  return 'var LANGS = ' + JSON.stringify(c.__L) + ';\nvar STRINGS = ' + JSON.stringify(keep) + ';\n' + tail;
}

/* ---- the CSS: the rules whose selectors the ad uses ---- */
var KEEP_SEL = [/^:root$/, /^html$/, /^body$/, /^#stage$/, /^#game$/, /^\.light$/, /^\.hidden$/,
                /^\.btn(-[a-z]+)?((:[a-z-]+(\([^)]*\))?)|(::(before|after))|(\.btn-[a-z]+))*$/];
function blocks(css) {           // top-level { } blocks, comments dropped
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  var out = [], i = 0, n = css.length;
  while (i < n) {
    var open = css.indexOf('{', i);
    if (open < 0) break;
    var head = css.slice(i, open).trim(), depth = 1, j = open + 1, q = null;
    for (; j < n && depth; j++) {
      var ch = css[j];
      if (q) { if (ch === q && css[j - 1] !== '\\') q = null; continue; }
      if (ch === '"' || ch === "'") q = ch;
      else if (ch === '{') depth++;
      else if (ch === '}') depth--;
    }
    out.push({ head: head, body: css.slice(open + 1, j - 1) });
    i = j;
  }
  return out;
}
function pickCss(css) {
  var kept = [];
  blocks(css).forEach(function (b) {
    if (/^@media/.test(b.head)) {
      var inner = pickCss(b.body);
      if (inner.trim()) kept.push(b.head + '{' + inner + '}');
      return;
    }
    if (b.head[0] === '@') return;             // @font-face and @keyframes are added below as needed
    var sels = b.head.split(',').map(function (s) { return s.trim(); })
      .filter(function (s) { return KEEP_SEL.some(function (r) { return r.test(s); }); });
    if (sels.length) kept.push(sels.join(',') + '{' + b.body.trim() + '}');
  });
  return kept.join('\n');
}
function keyframesFor(css, used) {
  return blocks(css).filter(function (b) {
    var m = /^@(-webkit-)?keyframes\s+([\w-]+)/.exec(b.head);
    return m && new RegExp('\\b' + m[2] + '\\b').test(used);
  }).map(function (b) { return b.head + '{' + b.body + '}'; }).join('\n');
}

/* ---- put it together ---- */
var dev = fs.readFileSync(path.join(HERE, 'dev.html'), 'utf8');
var body = dev.slice(dev.indexOf('<body'), dev.indexOf('<script'));
var logo = 'data:image/png;base64,' + fs.readFileSync(path.join(HERE, 'logo-ad.png')).toString('base64');
body = body.replace('src="../img/logo.webp"', 'src="' + logo + '"');
if (/\.\.\//.test(body)) die('the page still points at a file outside the ad: ' + /[^"]*\.\.\/[^"]*/.exec(body)[0]);

var style = read('css/style.css'), picked = pickCss(style);
var css = read('css/font.css') + '\n' + picked + '\n' + keyframesFor(style, picked) + '\n' +
          fs.readFileSync(path.join(HERE, 'playable.css'), 'utf8');
css = css.replace(/url\((["']?)\.\.\/img\/[^)]*\)/g, 'none')    // no picture from the game's folder is in the ad
         .replace(/https?:\/\/(scripts\.sil\.org\/OFL)/g, '$1');      // the font's licence named, not linked

var shell = fs.readFileSync(path.join(HERE, 'playable.js'), 'utf8');
if (!/\/\*STORE\{\*\/[\s\S]*?\/\*\}STORE\*\//.test(shell)) die('playable.js lost its STORE markers');
shell = "var PA_NET = 'google';\n" + shell.replace(/\/\*STORE\{\*\/[\s\S]*?\/\*\}STORE\*\//, '');
var js = [words(), read('js/audio.js'), read('js/biomes.js'), read('js/skins.js'), read('js/props.js'), read('js/creatures.js'), read('js/effects.js'), read('js/hud.js'), read('js/game.js'),
          read('js/portraits.js'), shell]
  .join('\n;\n').replace(/<\/(script)/gi, '<\\/$1');

var html = '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n' +
  '<meta name="ad.orientation" content="portrait">\n' +
  '<title>Ice Dasher</title>\n' + EXIT_TAG + '\n<style>\n' + css + '\n</style>\n</head>\n' +
  body + '<script>\n' + js + '\n</script>\n</body>\n</html>\n';

/* ---- Google's rules, checked ---- */
var bad = [];
if (html.indexOf(EXIT_TAG) < 0 || html.indexOf(EXIT_TAG) > html.indexOf('</head>')) bad.push('exitapi.js is not a literal tag in <head>');
if (!/<meta name="ad.orientation" content="portrait">/.test(html)) bad.push('no ad.orientation meta tag');
if (/\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b/.test(js.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ''))) bad.push('storage is touched');
if (/<i?frame/i.test(html)) bad.push('a frame');
var outside = (html.match(/https?:\/\/[^\s"')<]+/g) || []).filter(function (u) {
  return !/^https:\/\/tpc\.googlesyndication\.com\/pagead\/gadgets\/html5\/api\/exitapi\.js$/.test(u) &&
         !/^http:\/\/www\.w3\.org\//.test(u);                                   // SVG's namespace, a name and not a fetch
});
if (outside.length) bad.push('an address from outside: ' + outside.join(' '));
var markup = html.replace(/<script>[\s\S]*?<\/script>/, '').replace(/<style>[\s\S]*?<\/style>/, '');
if (/<[a-z][^>]*\/>/i.test(markup)) bad.push('a self-closing tag: ' + /<[a-z][^>]*\/>/i.exec(markup)[0]);
if (bad.length) die(bad.join('; '));

fs.mkdirSync(OUT, { recursive: true });
var idx = path.join(OUT, 'index.html'), zipf = path.join(OUT, 'icedasher-playable.zip');
fs.writeFileSync(idx, html);
try { fs.unlinkSync(zipf); } catch (e) {}
cp.execFileSync('zip', ['-9', '-q', '-j', zipf, idx]);
var zs = fs.statSync(zipf).size, hs = fs.statSync(idx).size;
if (zs > 5 * 1024 * 1024) die('the ZIP is ' + (zs / 1048576).toFixed(2) + ' MB, over Google\'s 5 MB');
console.log('index.html ' + (hs / 1024).toFixed(0) + ' KB, ZIP ' + (zs / 1024).toFixed(0) + ' KB (Google: 5 MB at most), 1 file');
console.log('words kept: ' + (words().match(/"(hud|biome)\.[^"]+"/g) || []).length + ', CSS kept: ' + (picked.length / 1024).toFixed(1) + ' KB of ' + (style.length / 1024).toFixed(0) + ' KB');
console.log(zipf);
