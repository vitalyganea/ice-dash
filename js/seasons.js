/* ===========================================================
   seasons.js — the seasons of the Freeride board (1.3.20) and their badges
   -----------------------------------------------------------
   Asked for by the owner, 24 Dec 2026: "record per sezon, fiecare sezon va
   dura o luna", "luna calendaristica"; the board's All time becomes the
   season, with a countdown to its end; when a season is over every player
   on its board gets a badge with their place, "badge pentru locul 1,2,3
   mai frumoase si restul v-or fi totuna", "oricine a jucat"; "in insigna
   sa putem cumva afisa si numarul la sezon si ce loc a luat"; the player
   picks the one their card shows and the others see it.
   A season is a calendar month, UTC, as on the server (server/src/index.js
   monthOf); Season 1 is January 2027, December 2026 is Season 0, before the
   first. The places are the server's: it closes a month's board and keeps
   them; here are only the months and the badges' pictures.
   =========================================================== */
var SEASON_ONE = 2027 * 12;
/* the season a time is in: its number, when it began and when it ends (ms) */
function seasonAt(ms) {
  var d = new Date(ms), m = d.getUTCFullYear() * 12 + d.getUTCMonth();
  return { n: m - SEASON_ONE + 1, month: m,
           starts: Date.UTC(Math.floor(m / 12), m % 12, 1), ends: Date.UTC(Math.floor((m + 1) / 12), (m + 1) % 12, 1) };
}
/* what is left of it: days, hours, minutes (rounded up, so it never says
   0 min while there is still some) */
function seasonLeft(ms) {
  var S = seasonAt(ms), left = Math.max(0, S.ends - ms), mins = Math.ceil(left / 60000);
  return { d: Math.floor(mins / 1440), h: Math.floor(mins % 1440 / 60), m: mins % 60, ms: left, last: left <= 864e5 };
}
/* a badge as the server sends it, "season:place:players" */
function badgeParse(v) {
  var a = String(v || '').split(':'), s = +a[0], p = +a[1], of = +a[2];
  if (!(s >= 1 && p >= 1) || s !== Math.floor(s) || p !== Math.floor(p)) return null;
  return { s: s, p: p, of: of >= p ? of : p };
}
function badgeKey(b) { return b ? b.s + ':' + b.p + ':' + (b.of || b.p) : ''; }
/* the place as it fits on a badge: #37, #9999, then #12k */
function badgePlace(p) { return '#' + (p < 10000 ? p : Math.floor(p / 1000) + 'k'); }

/* The badge's picture, an SVG of its own (the words drawn by the page's
   font, Baloo 2, which an <img> would not have). Four kinds, each its own
   shape, not only its own colour (the owner, 10 Dec 2026, for frames and
   skins: "in diferite stiluri, nu doar culoare"): the first, a star of gold
   under a crown; the second, a crystal of silver ice with wings; the third,
   a coin of bronze in laurels; everyone else, a shield of ice with a snowy
   peak. The place big in the middle, the season on a ribbon below. */
var BADGE_INK = [
  { a: '#fff3a6', b: '#f4c21c', c: '#b07800', edge: '#6e4600', rib: '#c42a35', ribE: '#7a1219' },
  { a: '#ffffff', b: '#d6e1ec', c: '#93a6ba', edge: '#4f6478', rib: '#2f5a9a', ribE: '#16315c' },
  { a: '#ffd9b0', b: '#e0905a', c: '#a55a26', edge: '#5e2e0c', rib: '#2f7a4c', ribE: '#163f26' },
  { a: '#e6f7ff', b: '#8fd0f5', c: '#3a8ad0', edge: '#16467a', rib: '#1f5c9c', ribE: '#0c2c54' },
  { a: '#ffffff', b: '#bfe6ff', c: '#5aa8e0', edge: '#16467a', rib: '#c42a35', ribE: '#7a1219' }
];
var badgeUid = 0;
function badgeSvg(b, size, label) {
  /* p 0: no place, the season's own emblem (the new season's window, for
     a player with no badge from the one before) */
  var k = b.p === 0 ? 4 : b.p <= 3 ? b.p - 1 : 3, C = BADGE_INK[k], u = 'bd' + (++badgeUid), place = b.p ? badgePlace(b.p) : '';
  var g = function (id, x1, y1, x2, y2, s) {
    return '<linearGradient id="' + u + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' +
      s.map(function (c, i) { return '<stop offset="' + (i / (s.length - 1)) + '" stop-color="' + c + '"/>'; }).join('') + '</linearGradient>';
  };
  var defs = '<defs>' + g('m', 0, 0, 0.35, 1, [C.a, C.b, C.c]) + g('r', 0, 0, 0, 1, [C.rib, C.ribE]) +
    '<radialGradient id="' + u + 'h" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>';
  var M = 'url(#' + u + 'm)', H = 'url(#' + u + 'h)', R = 'url(#' + u + 'r)', E = C.edge, body = '';
  var poly = function (n, r1, r2, cx, cy, rot) {
    var pts = [];
    for (var i = 0; i < n * 2; i++) { var r = i % 2 ? r2 : r1, a = (i / (n * 2)) * Math.PI * 2 + (rot || 0); pts.push((cx + Math.sin(a) * r).toFixed(1) + ',' + (cy - Math.cos(a) * r).toFixed(1)); }
    return pts.join(' ');
  };
  if (k === 0) {
    /* a ribbon's two tails behind, a star of sixteen points, a crown */
    body += '<path d="M34 78 L24 116 L34 109 L41 118 L48 84Z M66 78 L76 116 L66 109 L59 118 L52 84Z" fill="' + R + '" stroke="' + C.ribE + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<polygon points="' + poly(16, 43, 35, 50, 60) + '" fill="' + M + '" stroke="' + E + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<circle cx="50" cy="60" r="29" fill="' + C.b + '" stroke="' + E + '" stroke-width="2"/>' +
      '<circle cx="50" cy="60" r="25" fill="none" stroke="#fff6c8" stroke-width="1.6" stroke-dasharray="2.5 3"/>' +
      '<path d="M30 22 L35 6 L43 16 L50 2 L57 16 L65 6 L70 22 Z" fill="' + M + '" stroke="' + E + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<rect x="29" y="20" width="42" height="7" rx="2" fill="' + C.c + '" stroke="' + E + '" stroke-width="2.2"/>' +
      '<circle cx="50" cy="12" r="3" fill="#e2333f" stroke="' + E + '" stroke-width="1.2"/><circle cx="37" cy="15" r="2.2" fill="#3a8ad0"/><circle cx="63" cy="15" r="2.2" fill="#3a8ad0"/>' +
      '<path d="M84 18 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6-4 -4-1.6 4-1.6Z M14 36 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2-3 -3-1.2 3-1.2Z" fill="#fff8d0"/>';
  } else if (k === 1) {
    /* two wings, a hexagon of ice with a frost spike at each corner */
    var wing = function (s) {
      return '<g transform="translate(50 0) scale(' + s + ' 1) translate(-50 0)">' +
        '<path d="M22 46 C12 40 4 40 0 44 C6 46 8 48 4 51 C10 52 11 54 6 57 C12 58 13 61 9 63 C15 66 22 66 26 62 Z" fill="' + M + '" stroke="' + E + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M22 50 C16 49 11 48 6 46 M22 55 C17 55 13 54 8 53 M22 60 C18 60 15 60 11 60" fill="none" stroke="' + E + '" stroke-width="1" opacity=".55"/></g>';
    };
    body += wing(1) + wing(-1);
    var hx = [], sp = '';
    for (var i = 0; i < 6; i++) {
      var a = i / 6 * Math.PI * 2, x = 50 + Math.sin(a) * 38, y = 58 - Math.cos(a) * 38;
      hx.push(x.toFixed(1) + ',' + y.toFixed(1));
      var x2 = 50 + Math.sin(a) * 48, y2 = 58 - Math.cos(a) * 48, ax = Math.cos(a) * 4, ay = Math.sin(a) * 4;
      sp += '<path d="M' + (x - ax).toFixed(1) + ' ' + (y - ay).toFixed(1) + ' L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' L' + (x + ax).toFixed(1) + ' ' + (y + ay).toFixed(1) + 'Z" fill="' + C.a + '" stroke="' + E + '" stroke-width="1.8" stroke-linejoin="round"/>';
    }
    body += sp + '<polygon points="' + hx.join(' ') + '" fill="' + M + '" stroke="' + E + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<polygon points="' + hx.map(function (p) { var q = p.split(','); return (50 + (q[0] - 50) * 0.8).toFixed(1) + ',' + (58 + (q[1] - 58) * 0.8).toFixed(1); }).join(' ') +
        '" fill="none" stroke="#fff" stroke-width="1.6" opacity=".85"/>' +
      '<path d="M50 26 V36 M50 80 V90 M22 42 L30 47 M78 42 L70 47 M22 74 L30 69 M78 74 L70 69" stroke="' + C.c + '" stroke-width="2" stroke-linecap="round"/>';
  } else if (k === 2) {
    /* laurels round a coin with a notched rim */
    var leaves = '';
    for (var j = 0; j < 7; j++) {
      var t = 0.55 + j * 0.33, lx = 50 - Math.sin(t) * 44, ly = 62 + Math.cos(t) * 40, rot = (t * 180 / Math.PI) - 40;
      leaves += '<ellipse cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" rx="7" ry="3.4" transform="rotate(' + (rot + 90).toFixed(0) + ' ' + lx.toFixed(1) + ' ' + ly.toFixed(1) + ')" fill="#5fa35a" stroke="#235c25" stroke-width="1.3"/>';
    }
    body += '<g>' + leaves + '</g><g transform="translate(100 0) scale(-1 1)">' + leaves + '</g>' +
      '<polygon points="' + poly(24, 39, 35.5, 50, 58) + '" fill="' + M + '" stroke="' + E + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<circle cx="50" cy="58" r="30" fill="' + C.b + '" stroke="' + E + '" stroke-width="2"/>' +
      '<circle cx="50" cy="58" r="26" fill="none" stroke="#ffe2c4" stroke-width="1.5"/>';
  } else if (k === 4) {
    /* a round medallion of ice, a snowflake on it, a ring of small ones */
    var arms = '';
    for (var q = 0; q < 6; q++)
      arms += '<g transform="rotate(' + (q * 60) + ' 50 58)"><path d="M50 58 V30 M43 37 L50 43 L57 37 M45 47 L50 51 L55 47" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>' +
              '<circle cx="50" cy="16.5" r="2.2" fill="#fff"/></g>';
    body += '<circle cx="50" cy="58" r="44" fill="' + M + '" stroke="' + E + '" stroke-width="2.8"/>' +
      '<circle cx="50" cy="58" r="36" fill="' + C.c + '" stroke="#fff" stroke-width="1.6" opacity=".9"/>' + arms +
      '<circle cx="50" cy="58" r="5" fill="#fff"/>';
  } else {
    /* a shield of ice, a snowy peak across its top */
    var sh = 'M50 6 C62 12 76 13 88 12 C90 44 82 76 50 98 C18 76 10 44 12 12 C24 13 38 12 50 6Z';
    body += '<path d="' + sh + '" fill="' + M + '" stroke="' + E + '" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<clipPath id="' + u + 'c"><path d="' + sh + '"/></clipPath>' +
      '<g clip-path="url(#' + u + 'c)"><path d="M8 40 L26 22 L36 30 L52 12 L66 28 L74 22 L94 40 V0 H8Z" fill="#2c6fb0" opacity=".55"/>' +
      '<path d="M8 40 L26 22 L36 30 L52 12 L66 28 L74 22 L94 40" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M45 19 L52 12 L59 20 L55 18 L52 21 L49 18Z M21 27 L26 22 L31 26 L27 25Z" fill="#fff"/></g>' +
      '<path d="M50 11 C61 16 73 17 83 17 C84 45 77 72 50 92 C23 72 16 45 17 17 C27 17 39 16 50 11Z" fill="none" stroke="#fff" stroke-width="1.6" opacity=".8"/>';
  }
  body += '<path d="' + (k === 3 ? 'M50 6 C62 12 76 13 88 12 C89 30 86 46 80 58 C60 50 36 44 14 42 C12 30 12 20 12 12 C24 13 38 12 50 6Z' :
                                  'M50 20 a38 38 0 0 1 0 76 a38 38 0 0 1 0 -76Z') + '" fill="' + H + '"/>';
  /* the place, big, white with a dark edge; the season on a ribbon */
  var fs = place.length <= 2 ? 34 : place.length === 3 ? 31 : place.length === 4 ? 26 : 21;
  var ty = k === 3 ? 62 : 60 + fs * 0.35 - 2;
  if (place) body += '<text x="50" y="' + ty.toFixed(1) + '" text-anchor="middle" font-size="' + fs + '" font-weight="800" fill="#fff" stroke="' + E +
    '" stroke-width="' + (fs / 6).toFixed(1) + '" stroke-linejoin="round" paint-order="stroke" style="font-family:var(--display, sans-serif)">' + place + '</text>';
  /* "S3" on a small badge, big enough to read; a word ("SEASON 3") on a big one */
  var lab = label || ('S' + b.s), short = lab.length <= 4, lf = short ? 17 : 12, lh = short ? 20 : 16,
      lw = Math.max(34, Math.min(92, lab.length * lf * 0.72 + 14)), x0 = 50 - lw / 2, x1 = 50 + lw / 2, y0 = 112 - lh - 2;
  body += '<path d="M' + (x0 - 8) + ' ' + (y0 + 3) + ' L' + x0 + ' ' + (y0 + 3) + ' L' + x0 + ' ' + (y0 + lh + 3) + ' L' + (x0 - 8) + ' ' + (y0 + lh + 3) + ' L' + (x0 - 4) + ' ' + (y0 + 3 + lh / 2) +
    'Z M' + (x1 + 8) + ' ' + (y0 + 3) + ' L' + x1 + ' ' + (y0 + 3) + ' L' + x1 + ' ' + (y0 + lh + 3) + ' L' + (x1 + 8) + ' ' + (y0 + lh + 3) + ' L' + (x1 + 4) + ' ' + (y0 + 3 + lh / 2) + 'Z" fill="' + C.ribE + '"/>' +
    '<rect x="' + x0 + '" y="' + y0 + '" width="' + lw + '" height="' + lh + '" rx="2.5" fill="' + R + '" stroke="' + C.ribE + '" stroke-width="1.6"/>' +
    '<text x="50" y="' + (y0 + lh / 2 + lf * 0.36).toFixed(1) + '" text-anchor="middle" font-size="' + lf + '" font-weight="800" fill="#fff" style="font-family:var(--display, sans-serif)" letter-spacing=".4">' + lab + '</text>';
  return '<svg class="sbadge sbadge-' + (k + 1) + '" viewBox="0 0 100 120" width="' + Math.round(size * 100 / 120) + '" height="' + size + '" role="img">' + defs + body + '</svg>';
}
