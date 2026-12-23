/* portraits.js — the face each creature shows on a player's profile and on
   the board: head and shoulders seen from the front, on a disc of ice, lit
   from the top left as everything on the hill is (asked for by the owner,
   18 Nov 2026; the first one, Snowcap's, was approved as the model for the
   rest). One for every creature, and one for each in its own skin. They are
   painted like everything else in the game, in a 100-unit box.

   drawPortrait(canvas, size, creatureId, skinId) fills a canvas;
   paintPortrait(ctx, size, creatureId, skinId) paints into a context. */

/* ---- helpers ---- */
function ptMix(a, b, t) {
  var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  var r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  var g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  var bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}
function ptLit(col, t) { return t >= 0 ? ptMix(col, '#ffffff', t) : ptMix(col, '#000000', -t); }
/* a body part lit from the top left: light, mid and dark of its colour */
function ptRound(c, x, y, rx, ry, cols, lx, ly) {
  var g = c.createRadialGradient(x - rx * (lx || 0.4), y - ry * (ly || 0.55), Math.min(rx, ry) * 0.1, x, y, Math.max(rx, ry) * 1.1);
  g.addColorStop(0, cols[0]); g.addColorStop(0.55, cols[1]); g.addColorStop(1, cols[2]);
  return g;
}
function ptEll(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); }
/* a fixed scatter, so every painting of a portrait is the same */
function ptH(i) { var x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
/* the eyes, as an animal's are (1.3.4, the owner: more real): set in a
   socket, almost all iris, no white showing; the iris coloured in depth
   and darker at its rim, a round pupil, the upper lid's shadow across the
   top, a wet line along the lower lid, and one sharp glint with a soft
   one. `o.iris` the colour, `o.ring` a ring of bare skin round it (the
   puffin's, the owl's lid), `o.dead` the zombie's milky eye. */
function ptEyes(c, cx, cy, gap, r, o) {
  o = o || {};
  r = r * (o.big ? 1 : 0.8);
  [-1, 1].forEach(function (s) {
    var ex = cx + s * gap, ey = cy;
    var sk = c.createRadialGradient(ex, ey, r * 0.9, ex, ey, r * (o.small ? 1.15 : 1.7));   // the socket's shadow
    sk.addColorStop(0, 'rgba(0,0,0,.28)'); sk.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sk; ptEll(c, ex, ey, r * (o.small ? 1.15 : 1.7), r * (o.small ? 1.1 : 1.55)); c.fill();
    if (o.ring) { c.fillStyle = o.ring; ptEll(c, ex, ey, r * 1.3, r * 1.24); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 0.4; c.stroke(); }
    c.fillStyle = '#120d0a'; ptEll(c, ex, ey, r * 1.06, r * 1.0); c.fill();     // the lid's dark rim
    if (o.dead && s < 0) {                          // a dead eye, milky, and the scratch across it
      var dg = c.createRadialGradient(ex - r * 0.3, ey - r * 0.3, 0.5, ex, ey, r);
      dg.addColorStop(0, '#f2f4ea'); dg.addColorStop(1, '#b8bfae');
      c.fillStyle = dg; ptEll(c, ex, ey, r * 0.92, r * 0.88); c.fill();
      c.fillStyle = 'rgba(150,160,140,.6)'; ptEll(c, ex - s * 0.6, ey + 0.6, r * 0.5, r * 0.5); c.fill();
      return;
    }
    var iris = o.iris || '#3a2a1e';
    var ig = c.createRadialGradient(ex - r * 0.15, ey + r * 0.1, r * 0.1, ex, ey, r * 0.92);
    ig.addColorStop(0, ptLit(iris, 0.35)); ig.addColorStop(0.6, iris); ig.addColorStop(1, ptLit(iris, -0.55));
    c.fillStyle = ig; ptEll(c, ex, ey, r * 0.92, r * 0.88); c.fill();
    c.strokeStyle = ptLit(iris, 0.25); c.globalAlpha = 0.35; c.lineWidth = 0.3;  // the fibres of the iris
    c.beginPath(); for (var a = 0; a < 6.28; a += 0.5) { c.moveTo(ex + Math.cos(a) * r * 0.38, ey + Math.sin(a) * r * 0.38); c.lineTo(ex + Math.cos(a) * r * 0.8, ey + Math.sin(a) * r * 0.8); } c.stroke();
    c.globalAlpha = 1;
    c.fillStyle = '#050403'; ptEll(c, ex + (o.lx || 0), ey + r * 0.04, o.slit ? r * 0.16 : r * 0.42, o.slit ? r * 0.7 : r * 0.42); c.fill();
    if (o.veins && s > 0) {
      c.strokeStyle = 'rgba(200,40,40,.55)'; c.lineWidth = 0.35; c.beginPath();
      [0.3, 1.4, 2.6, 3.7, 5].forEach(function (a2) { c.moveTo(ex + Math.cos(a2) * r * 0.9, ey + Math.sin(a2) * r * 0.9); c.lineTo(ex + Math.cos(a2 + 0.2) * r * 0.6, ey + Math.sin(a2 + 0.2) * r * 0.6); });
      c.stroke();
    }
    var lid = c.createLinearGradient(0, ey - r, 0, ey);                          // the upper lid's shadow
    lid.addColorStop(0, 'rgba(0,0,0,.55)'); lid.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = lid; ptEll(c, ex, ey - r * 0.25, r * 0.95, r * 0.7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 0.4;                  // the wet line of the lower lid
    c.beginPath(); c.ellipse(ex, ey, r * 0.98, r * 0.94, 0, 0.35, Math.PI - 0.35); c.stroke();
    c.fillStyle = '#ffffff'; ptEll(c, ex - r * 0.32, ey - r * 0.34, r * 0.2, r * 0.17); c.fill();   // the glints
    c.fillStyle = 'rgba(255,255,255,.4)'; ptEll(c, ex + r * 0.3, ey + r * 0.32, r * 0.12, r * 0.08); c.fill();
  });
}
/* fur: short strands over a shape, lit ones and shadowed ones, lying
   outward from `ox, oy` and downward; clipped by the caller */
function ptFur(c, x, y, rx, ry, col, n, len, seed) {
  n = n || 220; len = len || 2.6; seed = seed || 1;
  c.lineCap = 'round';
  for (var k = 0; k < 2; k++) {
    c.strokeStyle = k ? 'rgba(255,255,255,.16)' : ptLit(col, -0.3); c.globalAlpha = k ? 1 : 0.35; c.lineWidth = k ? 0.35 : 0.5;
    c.beginPath();
    for (var i = 0; i < n; i++) {
      var a = ptH(i * 3.1 + seed + k * 7) * 6.2832, rr = Math.sqrt(ptH(i * 5.7 + seed + k)), px = x + Math.cos(a) * rx * rr, py = y + Math.sin(a) * ry * rr;
      var dx = px - x, dy = py - y, dl = Math.hypot(dx, dy) || 1, l = len * (0.6 + ptH(i + seed) * 0.8);
      var ux = dx / dl * 0.6, uy = dy / dl * 0.6 + 0.8, ul = Math.hypot(ux, uy) || 1;
      c.moveTo(px, py); c.lineTo(px + ux / ul * l + (k ? -0.3 : 0.3), py + uy / ul * l + (k ? -0.3 : 0.3));
    }
    c.stroke();
  }
  c.globalAlpha = 1;
}
function ptCheeks(c, cx, cy, gap, col) {
  if (!col) return;                                 // (no cartoon blush: 1.3.4, more real)
  c.fillStyle = col;
  [-1, 1].forEach(function (s) { ptEll(c, cx + s * gap, cy, 5, 3); c.fill(); });
}
function ptShade(c, x, y, rx, ry, a) {
  if (PT_OLD) { c.fillStyle = 'rgba(15,22,40,' + (a || 0.28) + ')'; ptEll(c, x, y, rx, ry); c.fill(); return; }
  /* a soft shadow, densest at its middle and gone at its edge (a flat grey
     ellipse under the chin read as a mistake: the owner, 22 Nov 2026) */
  c.save(); c.translate(x, y); c.scale(1, ry / rx);
  var g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, 'rgba(10,16,34,' + ((a || 0.28) * 1.35) + ')'); g.addColorStop(0.55, 'rgba(10,16,34,' + ((a || 0.28) * 0.7) + ')'); g.addColorStop(1, 'rgba(10,16,34,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 6.2832); c.fill();
  c.restore();
}
/* ---- the finish (22 Nov 2026, the owner: every face as worked as the
   dragon's) ----
   What the dragon has and the others lacked: a drawn edge, the underside
   in shadow, a lit rim where the sky catches it, and texture. These run
   over a shape already painted; `path` lays the shape down again. The
   musk ox and the dragon keep their own finish (PT_OLD). */
var PT_OLD = false;
function ptFinish(c, path, x, y, rx, ry, dark, o) {
  if (PT_OLD) return;
  o = o || {};
  c.save(); path(); c.clip();
  /* the underside: the shape curving away from the light */
  var ao = c.createRadialGradient(x - rx * 0.25, y - ry * 0.45, Math.min(rx, ry) * 0.35, x, y, Math.max(rx, ry) * 1.12);
  ao.addColorStop(0, 'rgba(0,0,0,0)'); ao.addColorStop(0.7, 'rgba(0,0,0,0)'); ao.addColorStop(1, 'rgba(8,12,28,' + (o.ao || 0.3) + ')');
  c.fillStyle = ao; c.fillRect(x - rx - 2, y - ry - 2, rx * 2 + 4, ry * 2 + 4);
  /* the lit rim, top left, where the sky catches the edge */
  c.lineWidth = Math.max(1.4, rx * 0.09); c.strokeStyle = 'rgba(225,245,255,' + (o.rim || 0.38) + ')';
  c.translate(1.1, 1.3); path(); c.stroke();
  c.restore();
  /* the drawn edge */
  c.strokeStyle = dark; c.lineWidth = o.lw || 0.9; path(); c.stroke();
}
function ptOutlineCol(col) { return ptLit(col, -0.62); }
function ptSparkle(c, x, y, r, col) {
  c.fillStyle = col || '#ffffff';
  c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y); c.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
  c.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y); c.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r); c.closePath(); c.fill();
}
function ptStar(c, x, y, r, col) {
  c.fillStyle = col; c.beginPath();
  for (var q = 0; q < 10; q++) { var a = q / 10 * 6.2832 - Math.PI / 2, rr = q % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath(); c.fill();
}
/* the disc of ice the portrait sits on, and a clip to it */
var PT_NODISC = false;              // the creature alone, to be coated (drawPortrait)
function ptDisc(c, a, b) {
  if (PT_NODISC) return;
  var g = c.createRadialGradient(34, 28, 6, 50, 50, 70);
  g.addColorStop(0, a || '#e9f6fd'); g.addColorStop(1, b || '#a9d6ef');
  c.fillStyle = g; c.beginPath(); c.arc(50, 50, 50, 0, 6.2832); c.fill();
}
function ptClip(c) { c.beginPath(); c.arc(50, 50, 50, 0, 6.2832); c.clip(); }

/* ---- limbs (1.3.4: more real) ----
   A flipper in its own frame: the root at the shoulder (y = -9), the tip
   down at y = 21, the outer edge toward +x (the caller mirrors it). A
   penguin's is flat and tapering, its inner edge pale and its face scaled
   with tiny feathers; a seal's short and broad, five fingers showing
   through it and a dark claw on each; a whale's a long glossy paddle. */
function ptFlipper(c, kind, cols, side) {
  var w = kind === 'whale' ? 15 : kind === 'seal' ? 12.5 : 12.5, L = kind === 'seal' ? 18 : 22;
  function path(dx, dy) {
    c.beginPath(); c.moveTo(-w * 0.55 + dx, -9 + dy);
    c.bezierCurveTo(-w * 0.78 + dx, 2 + dy, -w * 0.62 + dx, L * 0.62 + dy, -w * 0.12 + dx, L + dy);
    c.quadraticCurveTo(w * 0.05 + dx, L + 2.2 + dy, w * 0.24 + dx, L - 1 + dy);
    c.bezierCurveTo(w * 0.62 + dx, L * 0.5 + dy, w * 0.72 + dx, 0 + dy, w * 0.5 + dx, -9 + dy);
    c.closePath();
  }
  c.save(); c.scale(side, 1);
  c.fillStyle = 'rgba(10,15,30,.28)'; path(-1.6, 2.2); c.fill();                       // its shadow on the body
  var g = c.createLinearGradient(-w * 0.6, 0, w * 0.6, 0);
  g.addColorStop(0, cols[2]); g.addColorStop(0.55, cols[1]); g.addColorStop(1, cols[0]);
  c.fillStyle = g; path(0, 0); c.fill();
  c.save(); path(0, 0); c.clip();
  var gl = c.createLinearGradient(0, -9, 0, L);                                        // darker toward the root, where the body shades it
  gl.addColorStop(0, 'rgba(0,0,0,.35)'); gl.addColorStop(0.35, 'rgba(0,0,0,0)'); gl.addColorStop(1, 'rgba(0,0,0,.12)');
  c.fillStyle = gl; c.fillRect(-w, -10, w * 2, L + 14);
  if (kind === 'penguin') {
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 0.45;                        // the tiny feathers, like scales
    for (var y = -6; y < L; y += 1.9) for (var x = -w * 0.7; x < w * 0.7; x += 2.2) {
      c.beginPath(); c.arc(x + ((Math.round(y / 1.9) & 1) ? 1.1 : 0), y, 0.95, 0.3, Math.PI - 0.3); c.stroke();
    }
    c.strokeStyle = 'rgba(245,248,252,.75)'; c.lineWidth = 2;                           // the pale inner edge
    c.beginPath(); c.moveTo(-w * 0.6, -4); c.bezierCurveTo(-w * 0.78, 4, -w * 0.62, L * 0.62, -w * 0.12, L); c.stroke();
  } else if (kind === 'seal') {
    c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 0.6;                               // the fingers inside it
    for (var f = -2; f <= 2; f++) { c.beginPath(); c.moveTo(f * 1.6, -2); c.quadraticCurveTo(f * 2.4, L * 0.5, f * 2.2, L - 2.6); c.stroke(); }
    c.fillStyle = 'rgba(30,36,44,.28)';
    [[-3, 2, 1.4], [3, 6, 1.1], [-1, 10, 1.2], [4, 13, 0.9]].forEach(function (d) { ptEll(c, d[0], d[1], d[2], d[2] * 0.8); c.fill(); });
  } else {
    c.fillStyle = 'rgba(255,255,255,.28)';                                               // a wet gleam down its length
    ptEll(c, w * 0.22, 4, 1.6, 10, -0.15); c.fill();
  }
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 0.7;                            // light along the outer edge
  c.beginPath(); c.moveTo(w * 0.5, -8); c.bezierCurveTo(w * 0.72, 0, w * 0.62, L * 0.5, w * 0.24, L - 1); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.5; path(0, 0); c.stroke();
  if (kind === 'seal') {                                                                  // a claw at each fingertip
    c.fillStyle = '#2a2622';
    for (var k = -2; k <= 2; k++) { ptEll(c, k * 2.2, L - 2.2 + Math.abs(k) * -0.6, 0.55, 1.1, k * 0.12); c.fill(); }
  }
  c.restore();
}
/* an otter's paw from the front: a broad pad, four short toes curled over
   what it holds, a small claw on each, and its dense fur */
function ptPaw(c, x, y, side, col) {
  c.save(); c.translate(x, y); c.rotate(side * 0.35);
  c.fillStyle = 'rgba(10,15,30,.3)'; ptEll(c, 0.8, 1.6, 5.2, 4.4); c.fill();
  var g = c.createRadialGradient(-1.4, -1.6, 0.4, 0, 0, 5.4); g.addColorStop(0, ptLit(col, 0.3)); g.addColorStop(1, ptLit(col, -0.3));
  c.fillStyle = g; ptEll(c, 0, 0, 5, 4.2); c.fill();
  c.save(); ptEll(c, 0, 0, 5, 4.2); c.clip(); ptFur(c, 0, 0, 5, 4.2, col, 50, 1.2, x); c.restore();
  for (var t = -1.5; t <= 1.5; t++) {                                                      // the toes over the top, and their claws
    var tx = t * 2.4, ty = -3.4 + Math.abs(t) * 0.6;
    c.fillStyle = ptLit(col, 0.12); ptEll(c, tx, ty, 1.5, 1.3); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 0.35; c.stroke();
    c.fillStyle = '#e8dccb'; ptEll(c, tx, ty - 1.3, 0.45, 0.6); c.fill();
  }
  c.restore();
}
/* ---- penguins ----
   Shoulders and a white front up to the throat, two flippers, a big round
   head; what tells one kind from another is on the head (the white of the
   face, a cap, a patch, a ring round the eyes) and the beak. */
var PT_PENGUIN = {
  snowcap: { hw: 27, hh: 27, crest: 1, face: 'adelie', beak: '#2c2e34', bill: 'short' },
  mitten:  { hw: 29, hh: 27, face: 'chinstrap', beak: '#26282e', bill: 'short', scarf: '#e0483c' },
  puffin:  { hw: 27, hh: 25, face: 'puffin', beak: '#e4521c', bill: 'puffin', collar: true },
  bubbles: { hw: 25, hh: 23, face: 'little', beak: '#3a3f48', bill: 'short', bubble: '#9fe8ff', iris: '#8f9aa6' },
  compass: { hw: 31, hh: 25, face: 'gentoo', beak: '#f0541c', bill: 'long', compass: '#f0b429' },
  emperor: { hw: 25.5, hh: 28.5, face: 'emperor', beak: '#1f2126', bill: 'long', patch: ['#ffe9a6', '#f5a524'], stripe: '#ff8a3d', blaze: '#f5b82e' },
  aurora:  { hw: 25.5, hh: 28.5, face: 'king', beak: '#1f2126', bill: 'long', patch: ['#e9fdff', '#5fd8ee'], stripe: '#8ff3ff', crown: '#c9f6ff' }
};
function ptPenguin(c, S, P, o) {
  o = o || {};
  var body = o.body || S.body, fl = o.flipper || S.flipper || S.body;
  c.save(); ptClip(c);
  ptShade(c, 56, 104, 44, 30, 0.18);
  [-1, 1].forEach(function (s) {
    c.save(); c.translate(50 + s * 35, 87); c.rotate(s * 0.12);
    ptFlipper(c, 'penguin', fl, s);
    c.restore();
  });
  c.fillStyle = ptRound(c, 52, 92, 36, 32, body, 0.38, 0.6); ptEll(c, 50, 100, 36, 32); c.fill();
  /* the white front: on an emperor and a king it warms toward the throat */
  var wg = c.createRadialGradient(44, 82, 2, 52, 96, 28);
  if (P.patch && !o.noWarm) { wg.addColorStop(0, ptMix(P.patch[0], '#ffffff', 0.4)); wg.addColorStop(0.5, '#f2f0e8'); wg.addColorStop(1, '#b9c4d2'); }
  else { wg.addColorStop(0, o.front || '#ffffff'); wg.addColorStop(0.6, o.front2 || '#eaf0f6'); wg.addColorStop(1, '#b9c4d2'); }
  c.fillStyle = wg; c.beginPath(); c.moveTo(50, 70); c.bezierCurveTo(64, 70, 74, 84, 72, 100); c.lineTo(28, 100); c.bezierCurveTo(26, 84, 36, 70, 50, 70); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 0.6; c.beginPath();
  for (var ry = 78, r = 0; ry < 100; ry += 4, r++) for (var rx = 18 + (r % 2) * 3; rx < 84; rx += 6) {
    if (Math.abs(rx - 50) < 22 - (ry - 70) * 0.1) continue;
    c.moveTo(rx + 2.6, ry); c.arc(rx, ry, 2.6, 0.2, 2.9);
  }
  c.stroke();
  if (P.collar) {                                  // a puffin's black collar under its face, the white below it
    c.fillStyle = body[1]; c.beginPath(); c.moveTo(26, 70); c.quadraticCurveTo(50, 66, 74, 70); c.lineTo(73, 80); c.quadraticCurveTo(50, 86, 27, 80); c.closePath(); c.fill();
  }
  c.save(); c.beginPath(); c.moveTo(50, 70); c.bezierCurveTo(64, 70, 74, 84, 72, 100); c.lineTo(28, 100); c.bezierCurveTo(26, 84, 36, 70, 50, 70); c.clip();
  c.globalAlpha = 0.45; ptFur(c, 50, 86, 22, 16, '#c3ccd6', 220, 1, 3); c.globalAlpha = 1;   // the white front's feathers, close
  c.restore();
  if (o.chest) o.chest(c);
  ptFinish(c, function () { ptEll(c, 50, 100, 36, 32); }, 50, 100, 36, 32, ptOutlineCol(body[2]), { ao: 0.2, rim: 0.3 });
  ptShade(c, 53, 70, 24, 8, 0.28);
  c.restore();
  /* the head: its size and shape the kind's own (1.3.4) */
  var HW = P.hw || 29, HH = P.hh || 27;
  c.fillStyle = ptRound(c, 50, 44, HW, HH, [ptLit(body[0], 0.12), body[1], body[2]]); ptEll(c, 50, 45, HW, HH); c.fill();
  if (P.crest) {                                 // an Adelie's short crest, raised at the back of the crown
    c.fillStyle = body[1];
    for (var cq = -1; cq <= 1; cq++) { c.beginPath(); c.moveTo(50 + cq * 3.4 - 3, 45 - HH + 2.4); c.quadraticCurveTo(50 + cq * 3.8, 45 - HH - 1.6 - (1 - Math.abs(cq)) * 0.8, 50 + cq * 3.4 + 3, 45 - HH + 2.4); c.fill(); }
  }
  var f = P.face;
  if (f === 'chinstrap' || f === 'puffin') {
    /* a white face under a dark cap; the chinstrap's thin dark band under it */
    var fg2 = c.createRadialGradient(44, 48, 2, 50, 54, 26);
    fg2.addColorStop(0, '#ffffff'); fg2.addColorStop(0.7, f === 'puffin' ? '#e4e6ea' : '#eef2f6'); fg2.addColorStop(1, f === 'puffin' ? '#a9afba' : '#bcc6d3');
    c.fillStyle = fg2; c.beginPath();
    c.moveTo(23, 46); c.bezierCurveTo(26, 30, 74, 30, 77, 46); c.bezierCurveTo(78, 64, 66, 72, 50, 72); c.bezierCurveTo(34, 72, 22, 64, 23, 46);
    c.closePath(); c.fill();
    /* the chinstrap's thin band, low, along the bottom of his face from
       ear to ear (higher up it read as a grin) */
    if (f === 'chinstrap') { c.strokeStyle = ptLit(body[1], 0.05); c.lineWidth = 0.8; c.beginPath(); c.moveTo(25.6, 60.6); c.quadraticCurveTo(50, 86, 74.4, 60.6); c.stroke(); }
  }
  if (f === 'little') {
    /* a little blue penguin's white comes up its throat to its lower cheeks,
       fading into the blue (a sharp white crescent there read as a grin) */
    c.save(); ptEll(c, 50, 45, HW, HH); c.clip();
    var lg = c.createLinearGradient(0, 50, 0, 72); lg.addColorStop(0, 'rgba(240,246,250,0)'); lg.addColorStop(0.55, 'rgba(240,246,250,.7)'); lg.addColorStop(1, 'rgba(250,252,255,1)');
    c.fillStyle = lg; ptEll(c, 50, 70, 25, 18); c.fill();
    c.restore();
  }
  if (f === 'gentoo') {
    c.fillStyle = '#f4f7fb'; c.beginPath(); c.moveTo(30, 34); c.quadraticCurveTo(50, 24, 70, 34); c.quadraticCurveTo(50, 30, 30, 34); c.closePath(); c.fill();
    [-1, 1].forEach(function (s) { c.fillStyle = '#f4f7fb'; ptEll(c, 50 + s * 15, 34, 5.5, 2.6, s * 0.35); c.fill(); });
  }
  if (P.patch) {
    /* the bright ear patches either side, a spot of the colour down the neck */
    [-1, 1].forEach(function (s) {
      /* behind the eye and inside the head, a teardrop running down toward
         the neck, deep at the top and paling below (out past the head they
         were a pair of earmuffs) */
      var pg = c.createLinearGradient(0, 42, 0, 68);
      pg.addColorStop(0, P.patch[1]); pg.addColorStop(1, P.patch[0]);
      var k = (HW - 1.5) / 29; c.fillStyle = pg; c.beginPath(); c.moveTo(50 + s * 17 * k, 41); c.quadraticCurveTo(50 + s * 27 * k, 44, 50 + s * 25.6 * k, 56); c.quadraticCurveTo(50 + s * 24 * k, 66, 50 + s * 18.6 * k, 70); c.quadraticCurveTo(50 + s * 19.6 * k, 58, 50 + s * 17 * k, 41); c.closePath(); c.fill();
    });
  }
  /* feathers: short, close and glossy, over the whole head and its markings */
  c.save(); ptEll(c, 50, 45, HW, HH); c.clip();
  c.globalAlpha = 0.4; ptFur(c, 50, 44, HW, HH, '#7a8492', 300, 0.9, 7); c.globalAlpha = 1;   // close and sleek, not a coat
  var hr = c.createLinearGradient(21, 0, 79, 0);
  hr.addColorStop(0, 'rgba(200,235,255,.2)'); hr.addColorStop(0.25, 'rgba(255,255,255,0)'); hr.addColorStop(0.8, 'rgba(0,0,0,0)'); hr.addColorStop(1, 'rgba(0,0,0,.25)');
  c.fillStyle = hr; c.fillRect(20, 16, 60, 58);
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.14)'; ptEll(c, 39, 30, 10, 5, -0.5); c.fill();
  c.strokeStyle = 'rgba(120,150,200,.35)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(50, 45, HW - 0.6, HH - 0.6, 0, 3.3, 4.7); c.stroke();
  ptFinish(c, function () { ptEll(c, 50, 45, HW, HH); }, 50, 45, HW, HH, ptOutlineCol(body[2]), { ao: 0.26 });
  if (!o.noCheeks) ptCheeks(c, 50, 55, 18, o.cheek);
  ptEyes(c, 50, 43, 11, 6.6, { ring: o.ring !== undefined ? o.ring : (f === 'adelie' ? '#f6f9fc' : f === 'puffin' ? '#e8553a' : null), dead: o.dead, veins: o.veins, iris: o.iris || P.iris });
  if (f === 'puffin') {                            // the little dark marks fore and aft of a puffin's eye
    c.fillStyle = '#3a3f4c'; [-1, 1].forEach(function (s) { ptEll(c, 50 + s * 11, 34.6, 1.6, 0.8); c.fill(); });
  }
  ptBeak(c, P, o);
}
/* the beak, toward us: short and dark, long and orange, or a puffin's,
   tall and banded in grey, yellow and orange */
function ptBeak(c, P, o) {
  var bk = o.beak || P.beak;
  if (P.bill === 'puffin') {
    c.save(); c.translate(50, 52); c.scale(1.32, 1.32); c.translate(-50, -52);   // a puffin's bill is as deep as its face
    c.fillStyle = 'rgba(0,0,0,.3)'; ptEll(c, 51.4, 63, 8, 4); c.fill();
    var pb = function () { c.beginPath(); c.moveTo(42.6, 51.6); c.quadraticCurveTo(50, 47.6, 57.4, 51.6); c.quadraticCurveTo(57, 59, 50, 65); c.quadraticCurveTo(43, 59, 42.6, 51.6); c.closePath(); };
    c.fillStyle = '#e4521c'; pb(); c.fill();
    c.save(); pb(); c.clip();
    c.fillStyle = '#6b7383'; c.fillRect(40, 46, 20, 6.2);
    c.fillStyle = '#f4c43a'; c.fillRect(40, 52.2, 20, 1.6);
    c.strokeStyle = 'rgba(120,30,0,.45)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(44, 57); c.quadraticCurveTo(50, 59, 56, 57); c.moveTo(45.6, 60.6); c.quadraticCurveTo(50, 62, 54.4, 60.6); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.3)'; ptEll(c, 46.6, 55, 1.6, 3, 0.2); c.fill();
    c.restore();
    c.strokeStyle = 'rgba(80,20,0,.5)'; c.lineWidth = 0.5; pb(); c.stroke();
    c.fillStyle = '#f4c43a'; [-1, 1].forEach(function (s2) { ptEll(c, 50 + s2 * 7.6, 52.2, 1.4, 0.9); c.fill(); });   // the yellow rosettes at the gape
    c.restore();
    return;
  }
  var long = P.bill === 'long', tip = long ? 67 : 61.6, w = long ? 3.4 : 4.2;
  c.fillStyle = 'rgba(0,0,0,.3)'; ptEll(c, 51.2, tip - 1.8, w, 3); c.fill();
  var bkg = c.createLinearGradient(45, 50, 55, tip); bkg.addColorStop(0, ptLit(bk, 0.32)); bkg.addColorStop(1, ptLit(bk, -0.45));
  c.fillStyle = bkg; c.beginPath(); c.moveTo(50 - w, 53.2); c.quadraticCurveTo(50, 50.4, 50 + w, 53.2); c.quadraticCurveTo(50 + w * 0.6, tip - 1.6, 50, tip); c.quadraticCurveTo(50 - w * 0.6, tip - 1.6, 50 - w, 53.2); c.closePath(); c.fill();
  /* an emperor's and a king's colour on the lower half of the beak, along
     its sides (a curve across it read as a smile) */
  if (P.stripe) {
    c.save(); c.beginPath(); c.moveTo(50 - w, 53.2); c.quadraticCurveTo(50, 50.4, 50 + w, 53.2); c.quadraticCurveTo(50 + w * 0.6, tip - 1.6, 50, tip); c.quadraticCurveTo(50 - w * 0.6, tip - 1.6, 50 - w, 53.2); c.clip();
    c.fillStyle = P.stripe; [-1, 1].forEach(function (s) { ptEll(c, 50 + s * w * 0.62, 55.4, w * 0.36, 2.6, s * -0.5); c.fill(); });
    c.restore();
  }
  /* the line where the two halves of the bill meet, and the nostrils */
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 0.5; c.beginPath();
  c.moveTo(50 - w * 0.85, 54.4); c.quadraticCurveTo(50 - w * 0.25, tip - 3.4, 50, tip - 0.6);
  c.moveTo(50 + w * 0.85, 54.4); c.quadraticCurveTo(50 + w * 0.25, tip - 3.4, 50, tip - 0.6); c.stroke();
  c.fillStyle = 'rgba(0,0,0,.55)'; [-1, 1].forEach(function (s) { ptEll(c, 50 + s * w * 0.42, 53.2, 0.7, 0.35, s * 0.4); c.fill(); });
  c.strokeStyle = 'rgba(255,255,255,.38)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(50, 51.8); c.lineTo(50, tip - 1.4); c.stroke();   // the ridge of the bill
}
/* Mitten's red scarf, knotted, a tail hanging over his chest */
function ptScarf(c, col) {
  var dk = ptLit(col, -0.35);
  c.fillStyle = 'rgba(15,22,40,.3)'; c.beginPath(); c.moveTo(24, 71); c.quadraticCurveTo(52, 82, 78, 70); c.lineTo(77, 76); c.quadraticCurveTo(52, 88, 25, 77); c.closePath(); c.fill();
  var sg = c.createLinearGradient(0, 64, 0, 80); sg.addColorStop(0, ptLit(col, 0.18)); sg.addColorStop(1, dk);
  c.fillStyle = sg; c.beginPath(); c.moveTo(23, 67); c.quadraticCurveTo(50, 78, 77, 66); c.lineTo(77, 73); c.quadraticCurveTo(50, 85, 23, 74); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(24, 70.4); c.quadraticCurveTo(50, 81.4, 76.4, 69.6); c.stroke();
  c.fillStyle = sg; c.beginPath(); c.moveTo(58, 76); c.quadraticCurveTo(64, 86, 61, 99); c.lineTo(69, 99); c.quadraticCurveTo(70, 86, 65, 74); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1; c.beginPath(); c.moveTo(61, 88); c.lineTo(69.4, 87.4); c.moveTo(61.6, 94); c.lineTo(69.6, 93.4); c.stroke();
  c.fillStyle = ptLit(col, 0.1); ptEll(c, 61, 76, 4.6, 3.6, 0.3); c.fill();
}
/* Bubbles' bubble round all of him, its rainbow sheen and a window of light */
function ptBubble(c, col) {
  c.save(); ptClip(c);
  var g = c.createRadialGradient(40, 36, 30, 50, 50, 48);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.82, 'rgba(160,232,255,.12)'); g.addColorStop(1, 'rgba(160,232,255,.5)');
  c.fillStyle = g; c.beginPath(); c.arc(50, 50, 47, 0, 6.2832); c.fill();
  ['rgba(255,150,200,.55)', 'rgba(255,240,150,.5)', 'rgba(150,240,200,.5)', 'rgba(150,200,255,.55)'].forEach(function (cl, i) {
    c.strokeStyle = cl; c.lineWidth = 1.4; c.beginPath(); c.arc(50, 50, 46, 3.4 + i * 0.5, 3.9 + i * 0.5); c.stroke();
  });
  c.fillStyle = 'rgba(255,255,255,.55)'; ptEll(c, 27, 24, 6, 3, -0.7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; ptEll(c, 74, 78, 3, 1.4, -0.7); c.fill();
  c.restore();
}
/* Compass's brass compass on its cord, on his chest */
function ptCompass(c, x, y, r, col) {
  c.strokeStyle = 'rgba(60,40,20,.75)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(36, 72); c.quadraticCurveTo(x - 2, y - r * 0.6, x, y - r); c.moveTo(64, 72); c.quadraticCurveTo(x + 2, y - r * 0.6, x, y - r); c.stroke();
  c.fillStyle = 'rgba(15,22,40,.3)'; ptEll(c, x + 1, y + 1.4, r + 0.4, r * 0.95); c.fill();
  var g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#ffe08a'); g.addColorStop(0.5, col); g.addColorStop(1, '#8a5a12');
  c.fillStyle = g; ptEll(c, x, y, r, r * 0.95); c.fill();
  c.fillStyle = '#eef3f2'; ptEll(c, x, y, r * 0.72, r * 0.68); c.fill();
  c.fillStyle = '#d8302c'; c.beginPath(); c.moveTo(x, y - r * 0.6); c.lineTo(x + r * 0.18, y); c.lineTo(x - r * 0.18, y); c.closePath(); c.fill();
  c.fillStyle = '#9aa3ab'; c.beginPath(); c.moveTo(x, y + r * 0.6); c.lineTo(x + r * 0.18, y); c.lineTo(x - r * 0.18, y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.55)'; ptEll(c, x - r * 0.3, y - r * 0.32, r * 0.28, r * 0.15, -0.5); c.fill();
}
/* the emperor's gold blazes at his neck */
function ptBlazes(c, col) {
  [-1, 1].forEach(function (s) {
    var g = c.createLinearGradient(50 + s * 14, 66, 50 + s * 24, 80); g.addColorStop(0, '#fff2b0'); g.addColorStop(0.5, col); g.addColorStop(1, '#a8741a');
    c.fillStyle = g; c.beginPath(); c.moveTo(50 + s * 13, 68); c.quadraticCurveTo(50 + s * 24, 70, 50 + s * 26, 82); c.quadraticCurveTo(50 + s * 19, 78, 50 + s * 13, 68); c.closePath(); c.fill();
  });
}
/* Aurora's crown of ice crystals round the top of her head, and the
   northern lights behind */
function ptAuroraSky(c) {
  c.save(); ptClip(c);
  ['rgba(120,255,200,.32)', 'rgba(140,200,255,.28)', 'rgba(200,150,255,.24)'].forEach(function (cl, i) {
    var g = c.createLinearGradient(0, 4 + i * 8, 0, 34 + i * 8); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, cl); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 18 + i * 8); c.bezierCurveTo(25, 4 + i * 6, 70, 30 + i * 4, 100, 12 + i * 8); c.lineTo(100, 34 + i * 8); c.bezierCurveTo(70, 50 + i * 4, 25, 24 + i * 6, 0, 40 + i * 8); c.closePath(); c.fill();
  });
  c.restore();
}
function ptIceCrown(c, col) {
  for (var i = 0; i < 7; i++) {
    var a = Math.PI * (1.15 + i * 0.7 / 6), x = 50 + Math.cos(a) * 26, y = 45 + Math.sin(a) * 24, h = i % 2 ? 8 : 11;
    c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2);
    var g = c.createLinearGradient(-2, 0, 2, -h); g.addColorStop(0, '#ffffff'); g.addColorStop(1, col);
    c.fillStyle = 'rgba(15,22,40,.25)'; c.beginPath(); c.moveTo(-2.4 + 0.8, 1); c.lineTo(0.8, -h + 1); c.lineTo(2.4 + 0.8, 1); c.closePath(); c.fill();
    c.fillStyle = g; c.beginPath(); c.moveTo(-2.4, 0); c.lineTo(0, -h); c.lineTo(2.4, 0); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(90,170,210,.6)'; c.lineWidth = 0.4; c.stroke();
    c.restore();
  }
}

/* ---- the painters, one per creature ---- */
var PORTRAIT = {};
['snowcap', 'mitten', 'puffin', 'bubbles', 'compass', 'emperor', 'aurora'].forEach(function (id) {
  PORTRAIT[id] = function (c, S, o) {
    var P = PT_PENGUIN[id];
    o = o || {};
    if (P.crown && !o.noSky) ptAuroraSky(c);
    var chest = o.chest;
    o.chest = function (cc) {
      if (P.scarf && !o.noScarf) ptScarf(cc, P.scarf);
      if (P.compass && !o.noCompass) ptCompass(cc, 50, 86, 6.4, P.compass);
      if (P.blaze && !o.noBlaze) ptBlazes(cc, P.blaze);
      if (chest) chest(cc);
    };
    ptPenguin(c, S, P, o);
    if (P.crown && !o.noCrown) ptIceCrown(c, P.crown);
    if (P.bubble && !o.noBubble) ptBubble(c, P.bubble);
  };
});

/* ---- the furred and the finned ----
   The same head and shoulders, the shoulders in the body's colours with a
   paler front where the animal has one; then whatever its face is made of. */
function ptBust(c, body, o) {
  o = o || {};
  c.save(); ptClip(c);
  ptShade(c, 56, 104, 44, 30, 0.18);
  c.fillStyle = ptRound(c, 52, 92, o.w || 38, 32, body, 0.38, 0.6); ptEll(c, 50, 101, o.w || 38, 32); c.fill();
  if (o.front) {
    var wg = c.createRadialGradient(46, 84, 2, 52, 98, 26);
    wg.addColorStop(0, ptLit(o.front, 0.25)); wg.addColorStop(1, ptLit(o.front, -0.2));
    c.fillStyle = wg; ptEll(c, 50, 100, o.fw || 20, 26); c.fill();
  }
  if (o.fur) {                                    // shaggy: strands down the shoulders
    c.strokeStyle = 'rgba(255,240,220,.12)'; c.lineWidth = 0.8; c.beginPath();
    for (var x = 14; x < 88; x += 3.4) { var y0 = 76 + Math.abs(x - 50) * 0.18; c.moveTo(x, y0); c.quadraticCurveTo(x + 1, y0 + 8, x - 0.5, y0 + 18); }
    c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.18)'; c.beginPath();
    for (x = 15.7; x < 88; x += 3.4) { var y1 = 78 + Math.abs(x - 50) * 0.18; c.moveTo(x, y1); c.quadraticCurveTo(x + 1, y1 + 8, x - 0.5, y1 + 18); }
    c.stroke();
  }
  if (!o.skin) {                                  // fur over shoulders and front (1.3.4: more real)
    ptFur(c, 50, 96, o.w || 38, 26, body[1], 360, 2.4, 11);
    if (o.front) ptFur(c, 50, 96, (o.fw || 20) * 0.9, 22, ptLit(o.front, -0.2), 160, 2, 13);
  } else {                                        // a hide: the sheen of wet skin
    c.fillStyle = 'rgba(255,255,255,.1)'; ptEll(c, 34, 82, 12, 5, -0.4); c.fill();
  }
  if (o.chest) o.chest(c);
  ptFinish(c, function () { ptEll(c, 50, 101, o.w || 38, 32); }, 50, 101, o.w || 38, 32, ptOutlineCol(body[2]), { ao: 0.2, rim: 0.3 });
  ptShade(c, 53, 71, o.sw || 24, 8, 0.28);
  c.restore();
}
function ptWhiskers(c, cx, cy, col, len) {
  c.strokeStyle = col || 'rgba(255,255,255,.75)'; c.lineWidth = 0.6; c.beginPath();
  [-1, 1].forEach(function (s) { [-2.2, 0, 2.2].forEach(function (d) { c.moveTo(cx + s * 7, cy + d * 0.6); c.lineTo(cx + s * (7 + (len || 14)), cy + d * 1.6 - 1); }); });
  c.stroke();
}
function ptNose(c, x, y, w, col) {
  c.fillStyle = 'rgba(0,0,0,.25)'; ptEll(c, x + 0.6, y + 1, w, w * 0.62); c.fill();
  var g = c.createRadialGradient(x - w * 0.3, y - w * 0.3, 0.2, x, y, w); g.addColorStop(0, ptLit(col, 0.35)); g.addColorStop(1, col);
  c.fillStyle = g; c.beginPath(); c.moveTo(x - w, y - w * 0.4); c.quadraticCurveTo(x, y - w * 0.9, x + w, y - w * 0.4); c.quadraticCurveTo(x + w * 0.5, y + w * 0.7, x, y + w * 0.7); c.quadraticCurveTo(x - w * 0.5, y + w * 0.7, x - w, y - w * 0.4); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.4)'; ptEll(c, x - w * 0.35, y - w * 0.35, w * 0.3, w * 0.16, -0.3); c.fill();
}
/* Heads are not all balls (the owner, 1.3.4): each kind its own outline,
   seen from the front, as half-widths down from the crown (-1) to the chin
   (1); the other half is the mirror of it. */
var PT_HEADS = {
  cat:    [[-1, 0], [-0.93, 0.5], [-0.62, 0.86], [-0.15, 0.97], [0.28, 1.07], [0.6, 0.82], [0.88, 0.42], [1, 0]],
  hare:   [[-1, 0], [-0.92, 0.42], [-0.6, 0.76], [-0.12, 0.86], [0.34, 0.74], [0.7, 0.5], [0.94, 0.24], [1, 0]],
  deer:   [[-1, 0], [-0.94, 0.56], [-0.66, 0.92], [-0.3, 0.9], [0.1, 0.64], [0.5, 0.45], [0.86, 0.38], [1, 0]],
  otter:  [[-1, 0], [-0.94, 0.64], [-0.6, 0.97], [0, 1.02], [0.45, 0.94], [0.78, 0.66], [0.96, 0.3], [1, 0]],
  owl:    [[-1, 0], [-0.96, 0.56], [-0.72, 0.92], [-0.25, 1.06], [0.3, 1.0], [0.7, 0.72], [0.94, 0.34], [1, 0]],
  walrus: [[-1, 0], [-0.95, 0.52], [-0.62, 0.8], [-0.12, 0.92], [0.28, 1.08], [0.64, 1.06], [0.9, 0.62], [1, 0]],
  dome:   [[-1, 0], [-0.96, 0.46], [-0.7, 0.82], [-0.25, 0.98], [0.25, 1], [0.62, 0.86], [0.88, 0.54], [1, 0]]
};
function ptHeadPath(c, shape, x, y, rx, ry) {
  var P = PT_HEADS[shape];
  if (!P) { ptEll(c, x, y, rx, ry); return; }
  var pts = [], i;
  for (i = 0; i < P.length; i++) pts.push([x + P[i][1] * rx, y + P[i][0] * ry]);
  for (i = P.length - 2; i > 0; i--) pts.push([x - P[i][1] * rx, y + P[i][0] * ry]);
  var n = pts.length, m = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  c.beginPath(); var s0 = m(pts[n - 1], pts[0]); c.moveTo(s0[0], s0[1]);
  for (i = 0; i < n; i++) { var q = pts[i], e = m(q, pts[(i + 1) % n]); c.quadraticCurveTo(q[0], q[1], e[0], e[1]); }
  c.closePath();
}
function ptHead(c, x, y, rx, ry, body, fur, shape) {
  c.fillStyle = ptRound(c, x, y, rx, ry, [ptLit(body[0], 0.12), body[1], body[2]]); ptHeadPath(c, shape, x, y, rx, ry); c.fill();
  c.save(); ptHeadPath(c, shape, x, y, rx, ry); c.clip();
  if (fur) ptFur(c, x, y - ry * 0.1, rx, ry, body[1], 260, fur === true ? 2.4 : fur, rx);
  else {                                            // skin, or close fur: a fine grain and a sheen
    c.fillStyle = 'rgba(0,0,0,.06)';
    for (var i = 0; i < 90; i++) { var a = ptH(i + rx) * 6.28, rr = Math.sqrt(ptH(i * 2.3 + ry)); ptEll(c, x + Math.cos(a) * rx * rr, y + Math.sin(a) * ry * rr, 0.6, 0.6); c.fill(); }
  }
  var rim = c.createLinearGradient(x - rx, y, x + rx, y);                         // the edge in shade, the sky's light along the left
  rim.addColorStop(0, 'rgba(200,235,255,.22)'); rim.addColorStop(0.2, 'rgba(255,255,255,0)'); rim.addColorStop(0.8, 'rgba(0,0,0,0)'); rim.addColorStop(1, 'rgba(0,0,0,.22)');
  c.fillStyle = rim; c.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.12)'; ptEll(c, x - rx * 0.38, y - ry * 0.55, rx * 0.34, ry * 0.18, -0.5); c.fill();
  ptFinish(c, function () { ptHeadPath(c, shape, x, y, rx, ry); }, x, y, rx, ry, ptOutlineCol(body[2]));
}
function ptMuzzle(c, x, y, rx, ry, col) {
  var g = c.createRadialGradient(x - rx * 0.3, y - ry * 0.4, 0.5, x, y, Math.max(rx, ry));
  g.addColorStop(0, ptLit(col, 0.3)); g.addColorStop(1, ptLit(col, -0.12));
  c.fillStyle = g; ptEll(c, x, y, rx, ry); c.fill();
}
/* round ears, dark backs with a pale spot or a pink inside */
function ptRoundEars(c, x, y, gap, r, back, inner) {
  [-1, 1].forEach(function (s) {
    c.fillStyle = back; ptEll(c, x + s * gap, y, r, r * 0.92); c.fill();
    if (!PT_OLD && back.charAt(0) === '#') { c.strokeStyle = ptOutlineCol(back); c.lineWidth = 0.8; c.stroke(); }
    c.fillStyle = inner; ptEll(c, x + s * gap + s * 0.4, y + 0.6, r * 0.55, r * 0.5); c.fill();
  });
}

PORTRAIT.seal = function (c, S) {
  var b = S.body;
  ptBust(c, b, {});
  /* her front flippers, held up at the sides */
  [-1, 1].forEach(function (s) { c.save(); c.translate(50 + s * 30, 84); c.rotate(s * 0.4); c.scale(0.7, 0.7); ptFlipper(c, 'seal', S.flipper, s); c.restore(); });
  ptHead(c, 50, 46, 27, 25, b, 0, 'dome');
  /* her coat (22 Nov 2026, the dragon's finish): close short fur with a
     sheen, and a ringed seal's markings, dark spots and pale-centred rings
     scattered over her crown, cheeks and shoulders, smaller toward the face */
  var spots = function (cx, cy, rx, ry, n, seed) {
    for (var i = 0; i < n; i++) {
      var a2 = ptH(i * 7.3 + seed) * 6.2832, rr = Math.sqrt(ptH(i * 3.9 + seed)), x = cx + Math.cos(a2) * rx * rr, y = cy + Math.sin(a2) * ry * rr;
      if (Math.abs(x - 50) < 13 && y > 48 && y < 66) continue;                       // the muzzle stays clean
      var r = 0.7 + ptH(i * 1.7 + seed) * 1.7, rot = ptH(i + seed) * 3;
      c.fillStyle = 'rgba(38,46,58,.42)'; ptEll(c, x, y, r * 1.3, r, rot); c.fill();
      if (r > 1.5) { c.fillStyle = ptLit(b[1], 0.08); ptEll(c, x, y, r * 0.65, r * 0.45, rot); c.fill(); }   // a ring's pale middle
    }
  };
  c.save(); ptHeadPath(c, 'dome', 50, 46, 27, 25); c.clip();
  c.globalAlpha = 0.5; ptFur(c, 50, 44, 27, 25, b[1], 240, 0.9, 5); c.globalAlpha = 1;
  spots(50, 44, 27, 25, 46, 2);
  c.restore();
  c.save(); ptClip(c); c.beginPath(); c.ellipse(50, 101, 38, 32, 0, 0, 6.2832); c.clip(); spots(50, 92, 38, 18, 34, 9); c.restore();
  ptMuzzle(c, 50, 58, 13, 8.6, S.mark);
  /* the whisker pads, swelling either side under her nose */
  [-1, 1].forEach(function (s) { var wp = c.createRadialGradient(50 + s * 5.4, 58, 0.5, 50 + s * 5.4, 58.6, 6.4); wp.addColorStop(0, 'rgba(255,255,255,.25)'); wp.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = wp; ptEll(c, 50 + s * 5.4, 58.6, 6.4, 4.6); c.fill(); });
  /* the brow whiskers, a few long hairs over each eye */
  c.strokeStyle = 'rgba(240,245,250,.7)'; c.lineWidth = 0.4; c.beginPath();
  [-1, 1].forEach(function (s) { [0, 1.6].forEach(function (d) { c.moveTo(50 + s * (9 + d), 33.6 - d * 0.4); c.quadraticCurveTo(50 + s * (14 + d), 28 - d, 50 + s * (19 + d), 27 - d * 0.6); }); });
  c.stroke();
  ptEyes(c, 50, 42, 12, 7.2, { iris: '#141820' });
  /* a seal's nostrils: two slits closing in a V over the muzzle (a round
     nose made her a dog) */
  [-1, 1].forEach(function (s) {
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(50 + s * 1.2 + 0.4, 51.6 + 0.6); c.quadraticCurveTo(50 + s * 3.4 + 0.4, 52.4 + 0.6, 50 + s * 3.6 + 0.4, 55.2 + 0.6); c.stroke();
    c.strokeStyle = S.nose; c.lineWidth = 1.3; c.beginPath(); c.moveTo(50 + s * 1.2, 51.6); c.quadraticCurveTo(50 + s * 3.4, 52.4, 50 + s * 3.6, 55.2); c.stroke();
  });
  c.fillStyle = 'rgba(60,70,80,.55)'; [-1, 1].forEach(function (s) { [[5, 58], [8, 60], [6, 62.4]].forEach(function (d) { ptEll(c, 50 + s * d[0], d[1], 0.6, 0.6); c.fill(); }); });
  c.strokeStyle = 'rgba(60,70,80,.55)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(50, 56.6); c.lineTo(50, 60); c.moveTo(48, 61.4); c.quadraticCurveTo(50, 62.2, 52, 61.4); c.stroke();
  ptWhiskers(c, 50, 59, 'rgba(255,255,255,.8)', 15);
};
PORTRAIT.otter = function (c, S) {
  var b = S.body;
  ptBust(c, b, { front: '#c99a6c', fw: 18 });
  /* her paws on her chest, holding a clam */
  c.fillStyle = 'rgba(15,22,40,.3)'; ptEll(c, 51, 89, 9, 6); c.fill();
  var cg = c.createRadialGradient(47, 84, 0.5, 50, 87, 8); cg.addColorStop(0, '#ffffff'); cg.addColorStop(1, '#cfc2a8');
  c.fillStyle = cg; c.beginPath(); c.moveTo(42, 88); c.quadraticCurveTo(50, 78, 58, 88); c.quadraticCurveTo(50, 92, 42, 88); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(120,100,80,.55)'; c.lineWidth = 0.5; c.beginPath(); [-4, -2, 0, 2, 4].forEach(function (d) { c.moveTo(50 + d * 1.6, 89.6); c.lineTo(50 + d * 0.5, 82); }); c.stroke();
  [-1, 1].forEach(function (s) { ptPaw(c, 50 + s * 9, 88, s, S.paws); });
  /* a sea otter's head is pale, grizzled cream all over, broad and flat,
     her ears small and low at its sides, her nose broad, flat and dark
     (a brown hood round a pale face, round ears on top, made her a bear) */
  [-1, 1].forEach(function (s) { c.fillStyle = ptLit(S.mark, -0.35); ptEll(c, 50 + s * 26.4, 42, 2.6, 2.2); c.fill(); c.strokeStyle = ptOutlineCol(S.mark); c.lineWidth = 0.7; c.stroke(); c.fillStyle = 'rgba(120,90,60,.6)'; ptEll(c, 50 + s * 26.6, 42.2, 1.2, 1); c.fill(); });
  ptHead(c, 50, 47, 27, 23, [ptLit(S.mark, 0.35), S.mark, ptLit(S.mark, -0.3)], true, 'otter');
  c.strokeStyle = 'rgba(150,120,90,.25)'; c.lineWidth = 0.6; c.beginPath();
  for (var gq = 0; gq < 16; gq++) { var ga = 3.4 + gq * 0.19; c.moveTo(50 + Math.cos(ga) * 20, 47 + Math.sin(ga) * 17); c.lineTo(50 + Math.cos(ga) * 25.4, 47 + Math.sin(ga) * 21.6); }
  c.stroke();
  ptCheeks(c, 50, 56, 16);
  ptEyes(c, 50, 42, 11, 5.6, { iris: '#1a120c' });
  /* the whisker pads, puffed either side of her nose */
  [-1, 1].forEach(function (s) { ptMuzzle(c, 50 + s * 5.2, 58.4, 6.6, 5.4, '#f6ecdc'); });
  c.fillStyle = 'rgba(0,0,0,.25)'; ptEll(c, 50.6, 54.6, 5.4, 3); c.fill();
  var ng = c.createRadialGradient(48.6, 52.6, 0.4, 50, 54, 5.4); ng.addColorStop(0, ptLit(S.nose, 0.35)); ng.addColorStop(1, S.nose);
  c.fillStyle = ng; c.beginPath(); c.moveTo(45, 52.4); c.quadraticCurveTo(50, 50.6, 55, 52.4); c.quadraticCurveTo(54.4, 56.4, 50, 57); c.quadraticCurveTo(45.6, 56.4, 45, 52.4); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; ptEll(c, 48, 52.4, 1.8, 0.7, -0.2); c.fill();
  c.strokeStyle = 'rgba(60,40,20,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(50, 57); c.lineTo(50, 60); c.moveTo(46.4, 61); c.quadraticCurveTo(50, 63, 53.6, 61); c.stroke();
  ptWhiskers(c, 50, 59, 'rgba(255,255,255,.85)', 13);
};
PORTRAIT.lemming = function (c, S) {
  var b = S.body;
  ptBust(c, b, { front: S.mark, fw: 17 });
  ptRoundEars(c, 50, 31, 22, 2.8, ptLit(b[2], -0.1), 'rgba(250,200,180,.6)');   // small, nearly lost in the fur, as a lemming's are
  ptHead(c, 50, 47, 27, 25, b, true);
  /* the dark cap from his brow back over his head */
  var sg = c.createLinearGradient(50, 22, 50, 40); sg.addColorStop(0, S.stripe); sg.addColorStop(1, 'rgba(74,42,20,0)');
  c.fillStyle = sg; c.beginPath(); c.moveTo(30, 34); c.quadraticCurveTo(50, 14, 70, 34); c.quadraticCurveTo(50, 40, 30, 34); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,230,190,.25)'; c.lineWidth = 0.7; c.beginPath();
  for (var a = 3.5; a < 6; a += 0.22) { c.moveTo(50 + Math.cos(a) * 24, 47 + Math.sin(a) * 22); c.lineTo(50 + Math.cos(a) * 27.4, 47 + Math.sin(a) * 25.2); }
  c.stroke();
  ptCheeks(c, 50, 57, 17);
  ptMuzzle(c, 50, 58, 11.4, 8, S.mark);
  ptEyes(c, 50, 45, 11, 4.2, { iris: '#1a120c', small: true });   // a lemming's eyes are small beads in its fur
  ptNose(c, 50, 54.6, 2.8, '#c26a5a');
  /* two front teeth */
  c.fillStyle = '#ffffff'; c.fillRect(48.1, 60.6, 1.7, 2.6); c.fillRect(50.2, 60.6, 1.7, 2.6);
  c.strokeStyle = 'rgba(90,50,30,.5)'; c.lineWidth = 0.4; c.strokeRect(48.1, 60.6, 1.7, 2.6); c.strokeRect(50.2, 60.6, 1.7, 2.6);
  c.strokeStyle = 'rgba(90,50,30,.55)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(50, 56.6); c.lineTo(50, 59.4); c.moveTo(46.6, 60.2); c.quadraticCurveTo(50, 61.4, 53.4, 60.2); c.stroke();
  ptWhiskers(c, 50, 58, 'rgba(255,250,240,.8)', 12);
};
/* horns of horn: pale over the boss, darkening to the tip; a musk ox's
   sweep down past his cheeks and hook up and out */
function ptOxHorns(c, col) {
  [-1, 1].forEach(function (s) {
    var hp = function (dx, dy) {
      c.beginPath(); c.moveTo(50 + s * 2 + dx, 27 + dy);
      c.bezierCurveTo(50 + s * 22 + dx, 20 + dy, 50 + s * 36 + dx, 30 + dy, 50 + s * 33 + dx, 50 + dy);
      c.quadraticCurveTo(50 + s * 32 + dx, 60 + dy, 50 + s * 39 + dx, 58 + dy);
      c.quadraticCurveTo(50 + s * 30 + dx, 66 + dy, 50 + s * 27 + dx, 52 + dy);
      c.bezierCurveTo(50 + s * 28 + dx, 38 + dy, 50 + s * 18 + dx, 33 + dy, 50 + s * 2 + dx, 36 + dy); c.closePath();
    };
    c.fillStyle = 'rgba(15,22,40,.3)'; hp(1.4, 1.8); c.fill();
    var g = c.createLinearGradient(50 + s * 4, 26, 50 + s * 38, 60); g.addColorStop(0, '#f6efdc'); g.addColorStop(0.45, col); g.addColorStop(0.8, '#8a7152'); g.addColorStop(1, '#2e241b');
    c.fillStyle = g; hp(0, 0); c.fill();
    c.strokeStyle = 'rgba(60,44,28,.55)'; c.lineWidth = 0.6; hp(0, 0); c.stroke();
    c.strokeStyle = 'rgba(120,96,64,.45)'; c.lineWidth = 0.6; c.beginPath();
    for (var q = 0; q < 4; q++) { c.moveTo(50 + s * (4 + q * 3.4), 26 + q * 0.2); c.quadraticCurveTo(50 + s * (5 + q * 3.4), 31, 50 + s * (4.4 + q * 3.4), 35.6); }
    c.stroke();
    c.strokeStyle = 'rgba(255,250,235,.6)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(50 + s * 4, 26.6); c.bezierCurveTo(50 + s * 20, 21.4, 50 + s * 33, 30, 50 + s * 32, 44); c.stroke();
  });
}
/* a musk ox's face: a long head, a long pale muzzle down to a broad dark
   nose, a beard at his chin; with `hair`, the long coat hanging round it */
function ptOxFace(c, S, b, long) {
  var hair = function (x0, y0, len, lean) { c.moveTo(x0, y0); c.quadraticCurveTo(x0 + lean, y0 + len * 0.5, x0 + lean * 0.4, y0 + len); }, x;
  /* the long hair hanging round his face, behind it */
  if (long) {
  c.fillStyle = b[2]; c.beginPath(); c.moveTo(26, 44); c.quadraticCurveTo(22, 66, 27, 82);
  for (var hx = 27; hx < 73; hx += 4.6) { c.quadraticCurveTo(hx + 1.6, 78, hx + 2.3, 86 - Math.abs(hx - 50) * 0.08); c.quadraticCurveTo(hx + 3, 79, hx + 4.6, 82); }
  c.quadraticCurveTo(78, 66, 74, 44); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.beginPath();
  for (x = 27; x <= 73; x += 3) hair(x, 50 + Math.abs(x - 50) * 0.1, 30 - Math.abs(x - 50) * 0.2, (x - 50) * 0.08);
  c.stroke();
  c.strokeStyle = 'rgba(200,170,130,.18)'; c.lineWidth = 0.8; c.beginPath();
  for (x = 28.5; x <= 73; x += 3) hair(x, 51 + Math.abs(x - 50) * 0.1, 28 - Math.abs(x - 50) * 0.2, (x - 50) * 0.08);
  c.stroke();
  }
  ptHead(c, 50, 50, 20, 25, b);
  /* the muzzle, long and pale, down to a broad dark nose */
  var mg = c.createLinearGradient(0, 50, 0, 74); mg.addColorStop(0, ptLit(S.mark, -0.25)); mg.addColorStop(1, ptLit(S.mark, 0.15));
  c.fillStyle = mg; c.beginPath(); c.moveTo(42, 52); c.quadraticCurveTo(50, 48, 58, 52); c.quadraticCurveTo(60, 66, 57, 73); c.quadraticCurveTo(50, 77, 43, 73); c.quadraticCurveTo(40, 66, 42, 52); c.closePath(); c.fill();
  ptNose(c, 50, 68.6, 5, S.nose);
  c.strokeStyle = 'rgba(40,28,18,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(46, 73.6); c.quadraticCurveTo(50, 75, 54, 73.6); c.stroke();
  /* the beard of his chin, over the bust */
  c.fillStyle = b[1]; c.beginPath(); c.moveTo(42, 72); c.quadraticCurveTo(50, 76, 58, 72); c.quadraticCurveTo(57, 80, 53, 86); c.lineTo(50.6, 83); c.lineTo(48.4, 87); c.lineTo(46.6, 83); c.quadraticCurveTo(43, 80, 42, 72); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 0.6; c.beginPath();
  for (x = 44; x <= 56; x += 2.4) hair(x, 75, 9 - Math.abs(x - 50) * 0.3, (x - 50) * 0.12);
  c.stroke();
  ptEyes(c, 50, 47, 13, 4.6, { iris: '#20160f' });
}
PORTRAIT.muskox = function (c, S) {
  /* A musk ox: a long face, not a round one; a long pale muzzle; his coat
     hangs long and shaggy off his cheeks and chin and down over his
     shoulders like a beard; the horns meet in a boss across his brow, run
     down flat by his eyes and hook out and up at the tips. A round face
     and a small snout made him a bear with horns. */
  var b = S.body;
  ptBust(c, b, { fur: true, w: 44 });
  ptOxFace(c, S, b, true);
  ptOxHorns(c, S.antler);
};
/* a reindeer's antlers: a beam back and up from each side of the crown,
   tines off it, velvet-brown at the base, pale at the points */
function ptAntlers(c, col) {
  [-1, 1].forEach(function (s) {
    var sh = function (dx, dy, lw, cl) {
      c.strokeStyle = cl; c.lineWidth = lw; c.beginPath();
      c.moveTo(50 + s * 10 + dx, 26 + dy); c.bezierCurveTo(50 + s * 16 + dx, 14 + dy, 50 + s * 28 + dx, 10 + dy, 50 + s * 36 + dx, 2 + dy);
      c.moveTo(50 + s * 15 + dx, 17 + dy); c.quadraticCurveTo(50 + s * 12 + dx, 8 + dy, 50 + s * 15 + dx, 1 + dy);
      c.moveTo(50 + s * 24 + dx, 11 + dy); c.quadraticCurveTo(50 + s * 24 + dx, 2 + dy, 50 + s * 28 + dx, -4 + dy);
      c.moveTo(50 + s * 31 + dx, 6 + dy); c.quadraticCurveTo(50 + s * 38 + dx, 8 + dy, 50 + s * 42 + dx, 6 + dy);
      c.moveTo(50 + s * 12 + dx, 22 + dy); c.quadraticCurveTo(50 + s * 6 + dx, 17 + dy, 50 + s * 6 + dx, 12 + dy);
      c.stroke();
    };
    sh(1.3, 1.7, 3.4, 'rgba(15,22,40,.28)');
    sh(0, 0, 3.2, ptLit(col, -0.25));
    sh(-0.4, -0.5, 1.2, ptLit(col, 0.35));
  });
}
PORTRAIT.reindeer = function (c, S, o) {
  o = o || {};
  var b = S.body;
  ptBust(c, b, { front: '#e8dcc8', fw: 19, chest: function (cc) {
    /* the pale mane at his throat: long shaggy locks, a ragged lower edge */
    var L = [[36, 84, -1.6], [40, 89, -1], [44, 92, -0.6], [48, 95, -0.2], [52, 94, 0.2], [56, 92, 0.6], [60, 88, 1], [64, 83, 1.6]];
    cc.fillStyle = '#ece4d6'; cc.beginPath(); cc.moveTo(33, 70); cc.quadraticCurveTo(50, 65, 67, 70);
    for (var li = L.length - 1; li >= 0; li--) { var q = L[li]; cc.quadraticCurveTo(q[0] + 2.4, q[1] - 6, q[0] + q[2], q[1]); cc.quadraticCurveTo(q[0] - 1, q[1] - 5, q[0] - 2, q[1] - 7); }
    cc.closePath(); cc.fill();
    cc.strokeStyle = 'rgba(140,120,95,.35)'; cc.lineWidth = 0.6; cc.beginPath();
    L.forEach(function (q) { cc.moveTo(q[0] - 0.6, 71); cc.quadraticCurveTo(q[0] - q[2], q[1] - 12, q[0] + q[2] * 0.6, q[1] - 2); });
    cc.stroke();
    cc.strokeStyle = 'rgba(255,255,255,.5)'; cc.lineWidth = 0.5; cc.beginPath();
    L.forEach(function (q) { cc.moveTo(q[0] + 1.2, 72); cc.quadraticCurveTo(q[0] + 0.6, q[1] - 14, q[0] + 1.4, q[1] - 6); });
    cc.stroke();
    if (o.chest) o.chest(cc);
  } });
  if (!o.noAntlers) ptAntlers(c, S.antler);
  /* his ears, out to the sides */
  [-1, 1].forEach(function (s) {
    c.save(); c.translate(50 + s * 24, 32); c.rotate(s * 0.9);
    c.fillStyle = ptRound(c, 0, 0, 4, 8.4, [ptLit(b[0], 0.1), b[1], b[2]]); ptEll(c, 0, 0, 4, 8.4); c.fill();
    c.fillStyle = 'rgba(240,210,190,.7)'; ptEll(c, 0, 0.6, 2, 5.4); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.35; c.beginPath();     // the pale hairs inside it
    for (var eh = -1; eh <= 1; eh++) { c.moveTo(eh * 0.7, 4.6); c.lineTo(eh * 1.2, -2.6); }
    c.stroke();
    c.strokeStyle = ptOutlineCol(b[2]); c.lineWidth = 0.8; ptEll(c, 0, 0, 4, 8.4); c.stroke();
    c.restore();
  });
  /* a long face, narrowing to a broad, pale, furred muzzle (a round face
     made him a cartoon fawn) */
  c.fillStyle = ptRound(c, 50, 46, 21, 27, [ptLit(b[0], 0.12), b[1], b[2]]);
  c.beginPath(); c.moveTo(50, 22); c.bezierCurveTo(66, 22, 72, 36, 69, 48); c.bezierCurveTo(66, 60, 62, 70, 50, 74); c.bezierCurveTo(38, 70, 34, 60, 31, 48); c.bezierCurveTo(28, 36, 34, 22, 50, 22); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.14)'; ptEll(c, 42, 30, 6, 3.2, -0.5); c.fill();
  var rm = c.createLinearGradient(0, 54, 0, 74); rm.addColorStop(0, ptLit(S.mark, -0.15)); rm.addColorStop(1, ptLit(S.mark, 0.2));
  c.fillStyle = rm; c.beginPath(); c.moveTo(39, 58); c.quadraticCurveTo(50, 53, 61, 58); c.quadraticCurveTo(63, 68, 58, 73); c.quadraticCurveTo(50, 77, 42, 73); c.quadraticCurveTo(37, 68, 39, 58); c.closePath(); c.fill();
  c.save(); c.beginPath(); c.moveTo(50, 22); c.bezierCurveTo(66, 22, 72, 36, 69, 48); c.bezierCurveTo(66, 60, 62, 70, 50, 74); c.bezierCurveTo(38, 70, 34, 60, 31, 48); c.bezierCurveTo(28, 36, 34, 22, 50, 22); c.clip();
  ptFur(c, 50, 44, 20, 26, b[1], 300, 2, 21); c.restore();
  ptFinish(c, function () { c.beginPath(); c.moveTo(50, 22); c.bezierCurveTo(66, 22, 72, 36, 69, 48); c.bezierCurveTo(66, 60, 62, 70, 50, 74); c.bezierCurveTo(38, 70, 34, 60, 31, 48); c.bezierCurveTo(28, 36, 34, 22, 50, 22); c.closePath(); }, 50, 47, 20, 27, ptOutlineCol(b[2]));
  ptEyes(c, 50, 43, 12, 5.6, { iris: '#20160f' });
  if (o.nose) o.nose(c);
  else ptNose(c, 50, 64, 5, S.nose);
  c.strokeStyle = 'rgba(70,50,30,.55)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(50, 67.4); c.lineTo(50, 70); c.moveTo(45.6, 71.2); c.quadraticCurveTo(50, 73, 54.4, 71.2); c.stroke();
};
PORTRAIT.hare = function (c, S, o) {
  o = o || {};
  var b = S.body;
  ptBust(c, b, { front: '#ffffff', fw: 16 });
  /* the long ears standing up, pink inside, their tips dark */
  [-1, 1].forEach(function (s) {
    c.save(); c.translate(50 + s * 10, 28); c.rotate(s * 0.22);
    var ear = function () { c.beginPath(); c.moveTo(-5, 2); c.bezierCurveTo(-7, -14, -5, -26, 0, -30); c.bezierCurveTo(5, -26, 7, -14, 5, 2); c.closePath(); };
    c.fillStyle = 'rgba(15,22,40,.25)'; c.save(); c.translate(1.2, 1.6); ear(); c.restore(); c.fill();
    c.fillStyle = ptRound(c, -1, -12, 6, 16, b, 0.5, 0.3); ear(); c.fill();
    c.fillStyle = 'rgba(250,190,190,.7)'; c.beginPath(); c.moveTo(-2.4, 0); c.bezierCurveTo(-3.6, -12, -2.6, -21, 0, -24); c.bezierCurveTo(2.6, -21, 3.6, -12, 2.4, 0); c.closePath(); c.fill();
    c.save(); ear(); c.clip(); c.fillStyle = o.earTip || S.nose; ptEll(c, 0, -30, 8, 7); c.fill(); c.restore();
    c.strokeStyle = ptOutlineCol(b[2]); c.lineWidth = 0.8; ear(); c.stroke();
    c.restore();
  });
  ptHead(c, 50, 48, 24, 23, b, true, 'hare');
  ptCheeks(c, 50, 57, 15);
  ptMuzzle(c, 50, 59, 11, 8, S.mark);
  ptEyes(c, 50, 45, 10.4, 6.2, { iris: '#2a2018' });
  c.fillStyle = ptLit(S.nose, 0.1); c.beginPath(); c.moveTo(47.6, 55); c.quadraticCurveTo(50, 53.8, 52.4, 55); c.quadraticCurveTo(50, 58, 47.6, 55); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(60,50,40,.55)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(50, 57); c.lineTo(50, 59.6); c.moveTo(50, 59.6); c.quadraticCurveTo(47.4, 61.6, 45.6, 60); c.moveTo(50, 59.6); c.quadraticCurveTo(52.6, 61.6, 54.4, 60); c.stroke();
  ptWhiskers(c, 50, 58, 'rgba(120,110,100,.6)', 13);
};
PORTRAIT.leopard = function (c, S, o) {
  o = o || {};
  var b = o.body || S.body, spot = o.spot || S.spot;
  ptBust(c, b, { front: '#eef0f3', fw: 15, chest: function (cc) {
    cc.fillStyle = spot; [[22, 86, 3], [34, 80, 2.6], [70, 82, 2.8], [80, 92, 3], [28, 96, 2.6]].forEach(function (d) {
      for (var q = 0; q < 4; q++) { var a = q * 1.6 + d[0]; cc.beginPath(); cc.ellipse(d[0] + Math.cos(a) * d[2], d[1] + Math.sin(a) * d[2], d[2] * 0.45, d[2] * 0.3, a, 0, 6.2832); cc.fill(); }
    });
    if (o.chest) o.chest(cc);
  } });
  ptRoundEars(c, 50, 27, 19, 5.4, ptLit(b[2], -0.2), '#e6e8ec');
  ptHead(c, 50, 47, 26, 24, b, 2.8, 'cat');
  /* small solid spots on the face, rosettes further back: broken dark
     rings round a warmer middle, as a snow leopard's are */
  c.fillStyle = spot;
  [[44, 33, 0.9], [56, 33, 0.9], [50, 30, 0.8], [40, 37, 0.8], [60, 37, 0.8], [47, 36, 0.6], [53, 36, 0.6]].forEach(function (d) { ptEll(c, d[0], d[1], d[2], d[2]); c.fill(); });
  [[36, 28, 2.6], [64, 28, 2.6], [50, 24.5, 2.3], [29, 38, 2.4], [71, 38, 2.4], [27, 50, 2.2], [73, 50, 2.2]].forEach(function (d) {
    c.fillStyle = 'rgba(190,175,150,.55)'; ptEll(c, d[0], d[1], d[2] * 0.7, d[2] * 0.6); c.fill();
    c.fillStyle = spot;
    for (var q = 0; q < 4; q++) { var a = q * 1.57 + d[0] * 0.1; ptEll(c, d[0] + Math.cos(a) * d[2], d[1] + Math.sin(a) * d[2] * 0.85, d[2] * 0.42, d[2] * 0.26, a + 1.57); c.fill(); }
  });
  ptMuzzle(c, 50, 58, 12, 9, S.mark);
  ptEyes(c, 50, 44, 10.6, 6.2, { iris: '#9fb3a0' });
  ptNose(c, 50, 54.4, 3.4, '#8a6666');
  c.strokeStyle = 'rgba(50,40,40,.6)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(50, 56.6); c.lineTo(50, 59.6); c.moveTo(50, 59.6); c.quadraticCurveTo(47, 62, 45, 60); c.moveTo(50, 59.6); c.quadraticCurveTo(53, 62, 55, 60); c.stroke();
  ptWhiskers(c, 50, 58, 'rgba(255,255,255,.85)', 15);
};
PORTRAIT.owl = function (c, S, o) {
  o = o || {};
  var b = S.body;
  /* her wings folded at her sides, flecked */
  c.save(); ptClip(c);
  [-1, 1].forEach(function (s) { c.save(); c.translate(50 + s * 30, 90); c.rotate(s * 0.28); c.fillStyle = ptRound(c, 0, 0, 11, 22, S.flipper); ptEll(c, 0, 4, 11, 22); c.fill(); c.restore(); });
  c.restore();
  ptBust(c, b, { chest: function (cc) {
    cc.fillStyle = S.mark;
    [[34, 84], [44, 90], [56, 86], [66, 92], [40, 97], [60, 98], [28, 94], [72, 84]].forEach(function (d) { cc.beginPath(); cc.moveTo(d[0] - 2, d[1]); cc.quadraticCurveTo(d[0], d[1] - 1.4, d[0] + 2, d[1]); cc.quadraticCurveTo(d[0], d[1] + 0.6, d[0] - 2, d[1]); cc.fill(); });
    if (o.chest) o.chest(cc);
  } });
  ptHead(c, 50, 47, 28, 25, b, 2.2, 'owl');
  /* the flat round face, two discs about the eyes */
  [-1, 1].forEach(function (s) { var g = c.createRadialGradient(50 + s * 11, 45, 1, 50 + s * 11, 46, 13); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#dbe5ef'); c.fillStyle = g; ptEll(c, 50 + s * 11, 46, 12.4, 12); c.fill(); });
  c.fillStyle = S.mark; [[36, 30], [44, 27], [56, 27], [64, 30], [30, 38], [70, 38], [50, 26]].forEach(function (d) { c.beginPath(); c.moveTo(d[0] - 1.6, d[1]); c.quadraticCurveTo(d[0], d[1] - 1.1, d[0] + 1.6, d[1]); c.quadraticCurveTo(d[0], d[1] + 0.5, d[0] - 1.6, d[1]); c.fill(); });
  ptEyes(c, 50, 45, 11, 7.4, { iris: S.accent, white: '#fff6dc' });
  /* the little hooked beak, dark, half in her feathers */
  c.fillStyle = 'rgba(0,0,0,.25)'; ptEll(c, 50.8, 58, 2.6, 1.6); c.fill();
  c.fillStyle = S.nose; c.beginPath(); c.moveTo(47.2, 52.6); c.quadraticCurveTo(50, 51, 52.8, 52.6); c.quadraticCurveTo(52, 57, 50, 59.4); c.quadraticCurveTo(48, 57, 47.2, 52.6); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; ptEll(c, 48.8, 53.6, 0.9, 1.6); c.fill();
};
PORTRAIT.walrus = function (c, S, o) {
  o = o || {};
  var b = S.body;
  ptBust(c, b, { w: 42, chest: o.chest, skin: true });
  /* wrinkles across his shoulders */
  c.save(); ptClip(c); c.strokeStyle = 'rgba(60,30,20,.3)'; c.lineWidth = 0.8; c.beginPath();
  [80, 86, 92].forEach(function (y) { c.moveTo(18, y + 4); c.quadraticCurveTo(50, y - 4, 82, y + 4); }); c.stroke(); c.restore();
  ptHead(c, 50, 45, 30, 25, b, 0, 'walrus');
  c.strokeStyle = 'rgba(60,30,20,.3)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(36, 30); c.quadraticCurveTo(50, 26, 64, 30); c.moveTo(38, 34); c.quadraticCurveTo(50, 31, 62, 34); c.stroke();
  /* (22 Nov 2026, the dragon's finish) his hide: lumpy, creased round the
     eyes and down the cheeks, pinker where it is thin, scarred */
  c.save(); ptHeadPath(c, 'walrus', 50, 45, 30, 25); c.clip();
  for (var wk = 0; wk < 70; wk++) {                                             // the lumps, each lit on top
    var wx = 22 + ptH(wk * 2.3 + 4) * 56, wy = 22 + ptH(wk * 1.9 + 8) * 44, wr = 0.8 + ptH(wk * 5.1) * 1.4;
    if (wy > 44 && Math.abs(wx - 50) < 18) continue;
    c.fillStyle = 'rgba(60,28,18,.18)'; ptEll(c, wx + 0.3, wy + 0.4, wr, wr * 0.8); c.fill();
    c.fillStyle = 'rgba(255,220,200,.12)'; ptEll(c, wx - 0.2, wy - 0.3, wr * 0.6, wr * 0.45); c.fill();
  }
  var pk = c.createRadialGradient(50, 36, 2, 50, 36, 18); pk.addColorStop(0, 'rgba(230,150,130,.22)'); pk.addColorStop(1, 'rgba(230,150,130,0)');
  c.fillStyle = pk; ptEll(c, 50, 36, 18, 12); c.fill();
  c.strokeStyle = 'rgba(60,30,20,.38)'; c.lineWidth = 0.55; c.beginPath();
  [-1, 1].forEach(function (s) {
    [0, 1.8, 3.6].forEach(function (d) { c.moveTo(50 + s * (19 + d), 34 + d * 0.6); c.quadraticCurveTo(50 + s * (22 + d), 40 + d, 50 + s * (20 + d * 0.6), 47 + d); });   // creases at the eyes' corners
    c.moveTo(50 + s * 23, 48); c.quadraticCurveTo(50 + s * 27, 56, 50 + s * 24, 64);                                                                                     // down the cheek
  });
  c.stroke();
  c.strokeStyle = 'rgba(255,225,205,.3)'; c.lineWidth = 0.45; c.beginPath(); c.moveTo(60, 24); c.lineTo(66, 31); c.moveTo(61.6, 23.6); c.lineTo(67.4, 30); c.stroke();   // an old scar
  c.restore();
  ptEyes(c, 50, 38, 13, 5, { iris: '#2a1810' });
  /* the tusks, long and ivory, down from under his lip */
  [-1, 1].forEach(function (s) {
    var tk = function (dx, dy) { c.beginPath(); c.moveTo(50 + s * 5 + dx, 58 + dy); c.quadraticCurveTo(50 + s * 8 + dx, 74 + dy, 50 + s * 6 + dx, 90 + dy); c.quadraticCurveTo(50 + s * 4 + dx, 76 + dy, 50 + s * 1.4 + dx, 58 + dy); c.closePath(); };
    c.fillStyle = 'rgba(15,22,40,.3)'; tk(1.2, 1.6); c.fill();
    var g = c.createLinearGradient(50 + s * 1.4, 0, 50 + s * 8, 0); g.addColorStop(0, '#fffdf4'); g.addColorStop(1, '#d4c6a4');
    c.fillStyle = g; tk(0, 0); c.fill();
    c.save(); tk(0, 0); c.clip();                                                 // the ivory's growth lines, and a worn tip
    c.strokeStyle = 'rgba(150,125,85,.35)'; c.lineWidth = 0.35; c.beginPath();
    for (var ty = 62; ty < 90; ty += 2.6) { c.moveTo(50 + s * 0.5, ty); c.lineTo(50 + s * 9, ty + 1.2); }
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.5)'; ptEll(c, 50 + s * 3.4, 70, 0.7, 7, -s * 0.12); c.fill();
    c.restore();
    c.strokeStyle = 'rgba(70,55,35,.7)'; c.lineWidth = 0.6; tk(0, 0); c.stroke();
  });
  /* the whiskered pad, two lobes, bristles in rows */
  [-1, 1].forEach(function (s) { c.fillStyle = 'rgba(15,22,40,.25)'; ptEll(c, 50 + s * 8 + 0.8, 53.4, 10.6, 8); c.fill(); });
  [-1, 1].forEach(function (s) { c.fillStyle = ptRound(c, 50 + s * 8, 52, 10.6, 8, [ptLit(S.mark, 0.25), S.mark, ptLit(S.mark, -0.25)]); ptEll(c, 50 + s * 8, 52, 10.6, 8); c.fill(); });
  c.fillStyle = 'rgba(90,50,35,.55)';
  [-1, 1].forEach(function (s) { for (var r = 0; r < 3; r++) for (var q = 0; q < 4; q++) { ptEll(c, 50 + s * (4 + q * 3.2), 49 + r * 3 + q * 0.3, 0.5, 0.5); c.fill(); } });
  c.strokeStyle = 'rgba(250,240,220,.85)'; c.lineWidth = 0.6; c.beginPath();
  [-1, 1].forEach(function (s) { for (var q = 0; q < 6; q++) { c.moveTo(50 + s * (5 + q * 2.4), 57 + q * 0.4); c.lineTo(50 + s * (6 + q * 2.6), 61 + q * 0.4); } });
  c.stroke();
  ptNose(c, 50, 44.6, 3.4, S.nose);
};
/* the dragon (1.3.4): a dragon of Japan, face on. A coil of his scaled
   body under the chin, a flame of mane round the head, branching gold
   horns, heavy brows over amber eyes with slit pupils, a long snout with
   curled nostrils, two fangs, a beard, and whiskers that sweep out. */
PORTRAIT.dragon = function (c, S, o) {
  var red = S.body, gold = S.accent;
  c.save(); ptClip(c);
  /* the coil of body behind, its belly plates gold */
  var cg = c.createLinearGradient(10, 70, 90, 100); cg.addColorStop(0, red[0]); cg.addColorStop(1, red[2]);
  c.fillStyle = cg; c.beginPath(); c.moveTo(4, 104); c.bezierCurveTo(10, 72, 40, 70, 50, 82); c.bezierCurveTo(62, 94, 88, 84, 98, 104); c.closePath(); c.fill();
  c.fillStyle = S.mark;
  for (var b = 0; b < 6; b++) { c.beginPath(); c.ellipse(38 + b * 5, 86 + Math.sin(b) * 2, 3, 5, 0.4, 0, 6.2832); c.fill(); }
  c.restore();
  /* the neck: thick and muscled, coming up from below into the head,
     scaled at its sides, the gold plates of the throat down its middle,
     a shadow under the jaw and spines along the nape behind */
  c.save(); ptClip(c);
  [-1, 1].forEach(function (sd) {                                          // spines on the nape, either side
    c.fillStyle = '#2a0806';
    for (var k = 0; k < 3; k++) { var y0 = 64 + k * 11; c.beginPath(); c.moveTo(50 + sd * 17, y0); c.lineTo(50 + sd * (29 + k * 2), y0 + 3); c.lineTo(50 + sd * 18.5, y0 + 7); c.closePath(); c.fill(); }
  });
  function neck(cc) { cc.beginPath(); cc.moveTo(34, 58); cc.bezierCurveTo(33, 78, 26, 92, 22, 104); cc.lineTo(78, 104); cc.bezierCurveTo(74, 92, 67, 78, 66, 58); cc.closePath(); }
  var ng = c.createLinearGradient(22, 0, 78, 0); ng.addColorStop(0, red[2]); ng.addColorStop(0.3, red[1]); ng.addColorStop(0.55, red[0]); ng.addColorStop(1, red[2]);
  c.fillStyle = ng; neck(c); c.fill();
  c.strokeStyle = 'rgba(30,4,2,.8)'; c.lineWidth = 1; neck(c); c.stroke();
  c.save(); neck(c); c.clip();
  c.strokeStyle = 'rgba(255,150,120,.3)'; c.lineWidth = 0.7;               // scales down its sides
  for (var ny = 62; ny < 104; ny += 4.2) for (var nx = 24; nx < 78; nx += 4.6) {
    if (Math.abs(nx - 50) < 9) continue;
    c.beginPath(); c.arc(nx + ((Math.round(ny / 4.2) & 1) ? 2.3 : 0), ny, 2.2, 0.3, Math.PI - 0.3); c.stroke();
  }
  for (var pl = 0; pl < 7; pl++) {                                          // the throat's plates, gold and ridged
    var py = 74 + pl * 4.6, pw = 8 + pl * 0.9;
    var pg = c.createLinearGradient(0, py - 2, 0, py + 2.4); pg.addColorStop(0, ptLit(S.mark, 0.2)); pg.addColorStop(1, ptLit(S.mark, -0.35));
    c.fillStyle = pg; c.beginPath(); c.ellipse(50, py, pw, 2.4, 0, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(90,40,0,.55)'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(50, py, pw, 2.4, 0, 0.2, Math.PI - 0.2); c.stroke();
  }
  var sh = c.createLinearGradient(0, 62, 0, 80); sh.addColorStop(0, 'rgba(20,0,0,.55)'); sh.addColorStop(1, 'rgba(20,0,0,0)');
  c.fillStyle = sh; c.fillRect(20, 60, 60, 20);                             // the shadow under the jaw
  c.restore();
  c.restore();
  /* the frill: dark spikes round the head */
  for (var q = 0; q < 14; q++) {
    var a = -Math.PI * 1.05 + q / 13 * Math.PI * 1.1 + Math.PI * 0.02, r0 = 22, r1 = 36 + (q % 2) * 6;
    var mx = 50 + Math.cos(a) * r1, my = 46 + Math.sin(a) * r1 * 0.95;
    var mg = c.createLinearGradient(50, 46, mx, my); mg.addColorStop(0, '#1a0302'); mg.addColorStop(0.7, '#6e120c'); mg.addColorStop(1, 'rgba(160,30,20,.25)');
    c.fillStyle = mg;
    c.beginPath(); c.moveTo(50 + Math.cos(a - 0.2) * r0, 46 + Math.sin(a - 0.2) * r0);
    c.quadraticCurveTo(50 + Math.cos(a - 0.12) * r1 * 0.8, 46 + Math.sin(a - 0.12) * r1 * 0.8, mx, my);
    c.quadraticCurveTo(50 + Math.cos(a + 0.18) * r1 * 0.7, 46 + Math.sin(a + 0.18) * r1 * 0.7, 50 + Math.cos(a + 0.22) * r0, 46 + Math.sin(a + 0.22) * r0);
    c.closePath(); c.fill();
  }
  /* the horns: a pair of great ones, dark at the root and paling to ivory
     at the tips, twisted, ringed with ridges all the way up and a tine
     branching off halfway; and a small pair beside them, by the ears */
  function bez(p0, p1, p2, p3, t) {
    var u = 1 - t;
    return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
            u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]];
  }
  function horn(P, w0, n) {
    var L = [], R = [], i, t, a, b, d, nx, ny, w;
    for (i = 0; i <= n; i++) {
      t = i / n; a = bez(P[0], P[1], P[2], P[3], t); b = bez(P[0], P[1], P[2], P[3], Math.min(1, t + 0.01));
      d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; nx = -(b[1] - a[1]) / d; ny = (b[0] - a[0]) / d;
      w = w0 * Math.pow(1 - t, 0.8) + 0.3;
      L.push([a[0] + nx * w, a[1] + ny * w]); R.push([a[0] - nx * w, a[1] - ny * w]);
    }
    c.beginPath(); c.moveTo(L[0][0], L[0][1]);
    for (i = 1; i <= n; i++) c.lineTo(L[i][0], L[i][1]);
    for (i = n; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
    c.closePath();
    var g = c.createLinearGradient(P[0][0], P[0][1], P[3][0], P[3][1]);
    g.addColorStop(0, '#3a2412'); g.addColorStop(0.35, '#8a6a42'); g.addColorStop(0.75, '#e6d6b0'); g.addColorStop(1, '#fffaf0');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(25,10,0,.8)'; c.lineWidth = 0.8; c.stroke();
    /* the twist: rings of ridge across it, dark in their groove and lit on their edge */
    for (i = 2; i < n - 1; i += 2) {
      c.strokeStyle = 'rgba(40,20,5,.55)'; c.lineWidth = 0.9;
      c.beginPath(); c.moveTo(L[i][0], L[i][1]); c.quadraticCurveTo((L[i][0] + R[i][0]) / 2 + (R[i + 1][0] - R[i][0]) * 0.6, (L[i][1] + R[i][1]) / 2 + (R[i + 1][1] - R[i][1]) * 0.6, R[i + 1][0], R[i + 1][1]); c.stroke();
      c.strokeStyle = 'rgba(255,245,220,.45)'; c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(L[i + 1][0], L[i + 1][1]); c.lineTo((L[i + 1][0] + R[i + 1][0]) / 2, (L[i + 1][1] + R[i + 1][1]) / 2); c.stroke();
    }
    /* a gleam down its length */
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.8; c.beginPath();
    for (i = 1; i < n; i++) { var m = [(L[i][0] * 0.7 + R[i][0] * 0.3), (L[i][1] * 0.7 + R[i][1] * 0.3)]; if (i === 1) c.moveTo(m[0], m[1]); else c.lineTo(m[0], m[1]); }
    c.stroke();
  }
  [-1, 1].forEach(function (sd) {
    var X = function (x) { return 50 + sd * x; };
    horn([[X(24), 40], [X(34), 40], [X(40), 30], [X(47), 26]], 2.4, 10);           // a small pair, by the ears, out to the sides
    horn([[X(9), 30], [X(13), 14], [X(26), 8], [X(40), 5]], 4.6, 16);              // the great horn, swept out and back
    horn([[X(19), 13], [X(19), 6], [X(21), 3], [X(22), 1]], 1.7, 7);               // the tine standing up off it
  });
  /* the head: broad brow, cheeks, and the snout coming forward and down */
  function head(cc) {
    cc.beginPath(); cc.moveTo(50, 24);
    cc.bezierCurveTo(66, 24, 74, 34, 72, 46); cc.bezierCurveTo(71, 54, 64, 58, 62, 64);
    cc.bezierCurveTo(61, 72, 57, 77, 50, 77); cc.bezierCurveTo(43, 77, 39, 72, 38, 64);
    cc.bezierCurveTo(36, 58, 29, 54, 28, 46); cc.bezierCurveTo(26, 34, 34, 24, 50, 24); cc.closePath();
  }
  var hg = c.createRadialGradient(44, 36, 3, 50, 50, 34); hg.addColorStop(0, red[0]); hg.addColorStop(0.6, red[1]); hg.addColorStop(1, red[2]);
  c.fillStyle = hg; head(c); c.fill();
  c.save(); head(c); c.clip();
  c.strokeStyle = 'rgba(255,190,150,.35)'; c.lineWidth = 0.7;              // scales on the brow and cheeks
  for (var sy = 26; sy < 56; sy += 4.5) for (var sx = 30; sx < 72; sx += 5) {
    if (Math.abs(sx - 50) < 6 && sy > 40) continue;
    c.beginPath(); c.arc(sx + ((sy / 4.5) & 1 ? 2.5 : 0), sy, 2.4, 0.3, Math.PI - 0.3); c.stroke();
  }
  var sn = c.createLinearGradient(50, 48, 50, 77); sn.addColorStop(0, red[1]); sn.addColorStop(1, red[2]);
  c.fillStyle = sn; c.beginPath(); c.ellipse(50, 66, 10, 11, 0, 0, 6.2832); c.fill();     // the snout, darker
  c.restore();
  c.strokeStyle = 'rgba(30,4,2,.85)'; c.lineWidth = 1.2; head(c); c.stroke();
  /* nostrils: slits, a wisp of smoke out of each */
  [-1, 1].forEach(function (sd) {
    c.fillStyle = '#140202'; c.beginPath(); c.ellipse(50 + sd * 4.4, 68, 1.2, 2.6, sd * 0.5, 0, 6.2832); c.fill();
    c.fillStyle = 'rgba(90,90,100,.35)'; c.beginPath(); c.arc(50 + sd * 7, 62, 2.4, 0, 6.2832); c.arc(50 + sd * 9, 56, 3.2, 0, 6.2832); c.fill();
  });
  /* the jaw: a hard line, fangs down over the lip, spikes under the chin */
  c.strokeStyle = '#1a0202'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(40, 73); c.lineTo(50, 76); c.lineTo(60, 73); c.stroke();
  c.fillStyle = '#fbf6e8'; [-1, 1].forEach(function (sd) { c.beginPath(); c.moveTo(50 + sd * 7, 74); c.lineTo(50 + sd * 6, 81); c.lineTo(50 + sd * 4.6, 75); c.closePath(); c.fill(); });
  c.fillStyle = '#2a0806'; [-6, 0, 6].forEach(function (dx) { c.beginPath(); c.moveTo(50 + dx - 3, 77); c.lineTo(50 + dx, 86 - Math.abs(dx) * 0.4); c.lineTo(50 + dx + 3, 77); c.closePath(); c.fill(); });
  /* the brows: heavy, drawn down towards the middle */
  [-1, 1].forEach(function (sd) {
    c.fillStyle = '#2a0806'; c.beginPath(); c.moveTo(50 + sd * 3, 44); c.lineTo(50 + sd * 21, 34); c.lineTo(50 + sd * 20, 39); c.lineTo(50 + sd * 5, 47); c.closePath(); c.fill();
  });
  /* the eyes: narrow, burning amber, a black slit, glowing round */
  [-1, 1].forEach(function (sd) {
    var ex = 50 + sd * 12, ey = 46;
    var gl = c.createRadialGradient(ex, ey, 0, ex, ey, 8); gl.addColorStop(0, 'rgba(255,190,40,.6)'); gl.addColorStop(1, 'rgba(255,120,0,0)');
    c.fillStyle = gl; c.beginPath(); c.arc(ex, ey, 8, 0, 6.2832); c.fill();
    c.fillStyle = '#ffd23a';
    c.beginPath(); c.moveTo(ex - sd * 6, ey + 1.6); c.quadraticCurveTo(ex, ey - 3.6, ex + sd * 6, ey - 1); c.quadraticCurveTo(ex, ey + 3, ex - sd * 6, ey + 1.6); c.fill();
    c.fillStyle = '#100200'; c.beginPath(); c.ellipse(ex + sd * 0.5, ey, 0.9, 2.6, 0, 0, 6.2832); c.fill();
  });
  /* the whiskers, sweeping out and down from the snout */
  [-1, 1].forEach(function (sd) {
    [[2.2, 'rgba(110,50,0,.5)'], [1.2, gold]].forEach(function (L) {
      c.strokeStyle = L[1]; c.lineWidth = L[0]; c.lineCap = 'round';
      c.beginPath(); c.moveTo(50 + sd * 8, 66); c.bezierCurveTo(50 + sd * 22, 62, 50 + sd * 30, 78, 50 + sd * 44, 74); c.stroke();
    });
  });
};
PORTRAIT.orca = function (c, S, o) {
  /* Turned three-quarters, her snout to the RIGHT (1.3.5, the owner: from
     the front she looked strange; and then, the first side view was the
     narwhal's own shape, with the fin growing out of the back of her head).
     An orca's own shape: a big round head with no beak and no neck, the
     line of her throat running straight up to a rounded chin; behind the
     head her back rises to the tall dorsal fin, curved back at its tip,
     with the grey saddle behind it. Black and glossy; the white patch
     behind and above her eye, long and tilted up toward her back; the white
     of her lower jaw running back under her throat; a big round paddle of
     a flipper, black over the white; the pale rake marks from her family's
     teeth. The light comes from the upper left, as on every portrait. */
  o = o || {};
  var b = o.body || S.body, mark = o.mark || S.mark, white = ptLit(mark, 0.1), edge = ptOutlineCol(b[2]);
  c.save(); ptClip(c);
  function orcaShape(cc) {
    cc.beginPath(); cc.moveTo(88, 59);                                   // the tip of her snout
    cc.bezierCurveTo(87, 46, 72, 32, 51, 31);                            // the melon, one long round curve
    cc.bezierCurveTo(38, 31, 24, 35, 8, 43);                             // her back, falling away behind the fin
    cc.lineTo(-6, 50); cc.lineTo(-6, 110); cc.lineTo(68, 110);
    cc.bezierCurveTo(68, 94, 71, 80, 78, 71);                            // her throat, leaning back
    cc.bezierCurveTo(83, 66, 88, 63, 88, 59); cc.closePath();           // and the rounded chin
  }
  var hg = c.createRadialGradient(46, 40, 4, 50, 62, 58);
  hg.addColorStop(0, ptLit(b[0], 0.18)); hg.addColorStop(0.5, b[1]); hg.addColorStop(1, b[2]);
  c.fillStyle = hg; orcaShape(c); c.fill();
  c.save(); orcaShape(c); c.clip();
  /* the grey saddle, on her back behind the fin */
  var sg = c.createRadialGradient(4, 52, 1, 4, 52, 12);
  sg.addColorStop(0, 'rgba(170,182,198,.42)'); sg.addColorStop(0.6, 'rgba(160,172,188,.18)'); sg.addColorStop(1, 'rgba(160,172,188,0)');
  c.fillStyle = sg; ptEll(c, 4, 52, 12, 7, -0.35); c.fill();
  /* the white of her lower jaw and throat, back under her to the belly,
     shaded where it curves away */
  var jaw = function () {
    c.beginPath(); c.moveTo(88, 60.6); c.quadraticCurveTo(74, 67.2, 61, 64);
    c.bezierCurveTo(56, 70, 50, 86, 42, 110); c.lineTo(92, 110); c.lineTo(92, 60); c.closePath();
  };
  var wg = c.createLinearGradient(0, 62, 0, 106); wg.addColorStop(0, ptLit(white, -0.12)); wg.addColorStop(0.35, white); wg.addColorStop(1, ptLit(white, -0.2));
  c.fillStyle = wg; jaw(); c.fill();
  c.save(); jaw(); c.clip();
  var js = c.createLinearGradient(42, 0, 88, 0); js.addColorStop(0, 'rgba(60,80,110,.3)'); js.addColorStop(0.35, 'rgba(60,80,110,0)'); js.addColorStop(0.75, 'rgba(60,80,110,0)'); js.addColorStop(1, 'rgba(40,55,80,.42)');
  c.fillStyle = js; c.fillRect(40, 58, 54, 54);
  var ju = c.createLinearGradient(0, 62, 0, 73); ju.addColorStop(0, 'rgba(10,16,30,.36)'); ju.addColorStop(1, 'rgba(10,16,30,0)');
  c.fillStyle = ju; c.fillRect(54, 60, 40, 13);                                       // under the line of her mouth
  c.restore();
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 0.55; c.beginPath(); c.moveTo(61, 64); c.bezierCurveTo(56, 70, 50, 86, 42, 110); c.stroke();
  /* the eye patch: behind and above the eye, long, tilted up toward her
     back, crisp at its edge with a shade along its lower side */
  var patch = function () { c.beginPath(); c.ellipse(47, 50, 9.4, 3.7, 0.38, 0, 6.2832); };
  if (!o.noPatch) {
    var pg = c.createLinearGradient(43, 46, 51, 55); pg.addColorStop(0, white); pg.addColorStop(1, ptLit(white, -0.1));
    c.fillStyle = pg; patch(); c.fill();
    c.save(); patch(); c.clip(); c.fillStyle = 'rgba(30,40,60,.2)'; ptEll(c, 45.5, 52.8, 9, 2.4, 0.38); c.fill(); c.restore();
    c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 0.45; patch(); c.stroke();
  }
  /* rake marks: pale scratches in twos and threes on her crown and side */
  c.strokeStyle = 'rgba(205,218,232,.17)'; c.lineWidth = 0.4; c.beginPath();
  [[34, 40, -0.5], [24, 68, 0.3], [66, 44, -0.9], [16, 84, -0.2]].forEach(function (r) {
    for (var k = 0; k < 3; k++) { var dx = Math.cos(r[2] + 1.57) * k * 1.3, dy = Math.sin(r[2] + 1.57) * k * 1.3;
      c.moveTo(r[0] + dx - Math.cos(r[2]) * 4, r[1] + dy - Math.sin(r[2]) * 4); c.lineTo(r[0] + dx + Math.cos(r[2]) * 4, r[1] + dy + Math.sin(r[2]) * 4); }
  });
  c.stroke();
  /* light from the upper left: lit along her back and crown, shade round
     her chin and throat; the wet gloss on her melon */
  var sh = c.createLinearGradient(10, 28, 90, 92);
  sh.addColorStop(0, 'rgba(255,255,255,.1)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.3)');
  c.fillStyle = sh; c.fillRect(-6, 26, 100, 86);
  c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = 2; c.beginPath(); c.ellipse(54, 60, 25, 25, 0, 3.8, 4.8); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 0.7; c.beginPath(); c.ellipse(54, 60, 25, 25, 0, 4.0, 4.6); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.2)'; ptEll(c, 80, 47, 3.4, 1.4, 0.8); c.fill();             // a glint on her snout
  c.restore();
  ptFinish(c, function () { orcaShape(c); }, 44, 70, 44, 40, edge, { ao: 0.26 });
  /* the dorsal fin, out of her back where it rises: tall, curved back at
     its tip; its root runs into the body, so only its two edges are drawn */
  /* its leading edge to the front (toward her head), convex, sweeping up
     and back to the tip, which bends toward her tail; the trailing edge
     hollowed under it */
  var finEdges = function () { c.moveTo(34, 33); c.bezierCurveTo(28, 29.6, 23.4, 24, 20.4, 18.6); c.quadraticCurveTo(18.8, 17.4, 18.4, 19.4);
                               c.bezierCurveTo(19, 27, 13.6, 36, 6, 44); };
  var fin = function () { c.beginPath(); finEdges(); c.lineTo(20, 41); c.closePath(); };
  var dg = c.createLinearGradient(20, 18, 24, 42); dg.addColorStop(0, ptLit(b[0], 0.16)); dg.addColorStop(0.6, b[1]); dg.addColorStop(1, b[1]);
  c.fillStyle = dg; fin(); c.fill();
  c.strokeStyle = 'rgba(225,245,255,.32)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(32.4, 32); c.bezierCurveTo(27.4, 29, 23.2, 24, 20.6, 19.2); c.stroke();   // lit along the leading edge
  c.strokeStyle = edge; c.lineWidth = 0.9; c.beginPath(); finEdges(); c.stroke();
  /* the near flipper: a big round paddle from under her jaw, swept back,
     black over the white of her belly */
  c.save(); orcaShape(c); c.clip();
  var fl = function (dx, dy) { c.beginPath(); c.moveTo(64 + dx, 78 + dy); c.bezierCurveTo(54 + dx, 78 + dy, 44 + dx, 87 + dy, 42 + dx, 98 + dy); c.bezierCurveTo(41 + dx, 105 + dy, 50 + dx, 105 + dy, 55 + dx, 98 + dy); c.bezierCurveTo(59 + dx, 92 + dy, 63 + dx, 85 + dy, 64 + dx, 78 + dy); c.closePath(); };
  c.fillStyle = 'rgba(15,22,35,.25)'; fl(1.6, 2); c.fill();
  var fg = c.createLinearGradient(46, 80, 62, 104); fg.addColorStop(0, ptLit(b[0], 0.12)); fg.addColorStop(0.6, b[1]); fg.addColorStop(1, b[2]);
  c.fillStyle = fg; fl(0, 0); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(63, 78.4); c.bezierCurveTo(54, 78.6, 45, 87, 43, 97); c.stroke();
  c.strokeStyle = edge; c.lineWidth = 0.7; fl(0, 0); c.stroke();
  c.restore();
  /* the mouth, long and curving up to its end under the eye, a lit lip over it */
  c.strokeStyle = 'rgba(0,0,0,.65)'; c.lineWidth = 0.8;
  c.beginPath(); c.moveTo(87.6, 60.2); c.quadraticCurveTo(74, 66.6, 61, 63.6); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 0.45;
  c.beginPath(); c.moveTo(86, 59.2); c.quadraticCurveTo(74, 65, 61.8, 62.4); c.stroke();
  /* the blowhole on her crown */
  c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(49, 33.2, 3, 1, -0.06, 0, Math.PI); c.fill();
  /* the eye, just above the end of her mouth and in front of the patch */
  if (!o.noEyes) {
    c.fillStyle = 'rgba(0,0,0,.35)'; ptEll(c, 58.5, 58.6, 3.3, 2.7); c.fill();
    ptEyes(c, 58.5, 58.6, 0, 2.25, { iris: '#0a0c10', big: true, small: true });
  }
  c.restore();
};
PORTRAIT.narwhal = function (c, S, o) {
  /* Turned three-quarters, her snout to the left (1.3.4): a narwhal's tooth
     grows straight ahead out of her upper lip, so from the front it could
     only ever look stuck on her face. A whale has no neck: head and body are
     one, grey and mottled all over, the belly only a little paler; a small
     eye low behind the corner of the mouth; small round flippers low on her
     sides. The far eye is round the curve of her head, out of sight. */
  o = o || {};
  var b = o.body || S.body, mark = o.mark || S.mark;
  c.save(); ptClip(c);
  function whale(cc) {
    cc.beginPath(); cc.moveTo(60, 22);
    cc.bezierCurveTo(78, 22, 86, 40, 88, 60); cc.bezierCurveTo(90, 80, 92, 96, 94, 108);
    cc.lineTo(16, 108); cc.bezierCurveTo(20, 92, 26, 80, 28, 70);
    cc.bezierCurveTo(22, 66, 19, 60, 20, 55); cc.bezierCurveTo(21, 49, 27, 45, 33, 43);
    cc.bezierCurveTo(37, 30, 46, 22, 60, 22); cc.closePath();
  }
  /* the tooth first: it grows from the left of her upper lip, the far side
     from us as she is turned, so its root is behind her snout */
  if (!o.noTusk) ptTusk(c, o.tusk);
  var hg = c.createRadialGradient(48, 34, 4, 58, 56, 52);
  hg.addColorStop(0, ptLit(b[0], 0.15)); hg.addColorStop(0.5, b[1]); hg.addColorStop(1, b[2]);
  c.fillStyle = hg; whale(c); c.fill();
  c.save(); whale(c); c.clip();
  var bl = c.createRadialGradient(34, 86, 2, 34, 86, 30);                             // the paler throat and belly, fading out
  bl.addColorStop(0, 'rgba(240,246,250,.55)'); bl.addColorStop(1, 'rgba(240,246,250,0)');
  c.fillStyle = bl; c.fillRect(0, 50, 80, 60);
  /* the mottling: many small dark spots, densest on her back, fewer toward her belly */
  for (var k = 0; k < 120; k++) {
    var px = 22 + ptH(k * 1.7) * 70, py = 22 + ptH(k * 2.9 + 5) * 84;
    var back = Math.max(0, Math.min(1, (px - 36) / 44 + (60 - py) / 120));
    if (ptH(k * 4.1) > back * 0.9 + 0.12) continue;
    c.fillStyle = o.mottle || 'rgba(55,70,88,' + (0.25 + back * 0.25).toFixed(2) + ')';
    ptEll(c, px, py, 0.8 + ptH(k * 7.3) * 1.6, 0.6 + ptH(k * 5.9) * 1.1, ptH(k) * 3); c.fill();
  }
  var sh = c.createLinearGradient(18, 0, 92, 0);                                      // light on the near side, shade round the far
  sh.addColorStop(0, 'rgba(255,255,255,.16)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.3)');
  c.fillStyle = sh; c.fillRect(14, 18, 82, 92);
  c.fillStyle = 'rgba(255,255,255,.2)'; ptEll(c, 52, 30, 10, 4, -0.3); c.fill();      // the shine on her melon
  /* (22 Nov 2026, the dragon's finish) the folds of skin where her head
     turns into her body, a few pale old scratches, and the grain of her skin */
  c.strokeStyle = 'rgba(30,42,58,.35)'; c.lineWidth = 0.6; c.beginPath();
  [0, 3.2, 6.4].forEach(function (d) { c.moveTo(28 + d * 0.4, 66 + d); c.quadraticCurveTo(36 + d, 64 + d * 0.8, 44 + d * 1.4, 66 + d * 0.5); });
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 0.4; c.beginPath();
  [0, 3.2, 6.4].forEach(function (d) { c.moveTo(28.4 + d * 0.4, 67 + d); c.quadraticCurveTo(36 + d, 65 + d * 0.8, 44 + d * 1.4, 67 + d * 0.5); });
  [[66, 40, 0.5], [72, 70, -0.3], [56, 46, 0.9]].forEach(function (r) { for (var k2 = 0; k2 < 2; k2++) { c.moveTo(r[0] + k2 * 1.4, r[1] - 4); c.lineTo(r[0] + k2 * 1.4 + r[2] * 5, r[1] + 4); } });
  c.stroke();
  c.fillStyle = 'rgba(0,0,0,.05)';
  for (var gk = 0; gk < 140; gk++) { ptEll(c, 20 + ptH(gk * 2.1 + 9) * 72, 22 + ptH(gk * 3.3 + 2) * 84, 0.5, 0.5); c.fill(); }
  c.restore();
  ptFinish(c, function () { whale(c); }, 56, 64, 38, 44, ptOutlineCol(b[2]), { ao: 0.28 });
  /* a small rounded flipper, low on her near side */
  /* the near flipper, from under the jaw and swept back along her side, its
     skin running on into the body's (the far one is behind her) */
  c.save(); whale(c); c.clip();
  var fg = c.createLinearGradient(38, 74, 58, 96); fg.addColorStop(0, b[1]); fg.addColorStop(1, b[2]);
  c.fillStyle = 'rgba(20,30,45,.18)'; c.beginPath(); c.moveTo(37, 75); c.quadraticCurveTo(52, 80, 60, 98); c.quadraticCurveTo(48, 95, 39, 84); c.closePath(); c.fill();
  c.fillStyle = fg; c.beginPath(); c.moveTo(36, 73); c.quadraticCurveTo(51, 77, 58, 95); c.quadraticCurveTo(46, 93, 37.5, 82); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(37, 73.6); c.quadraticCurveTo(51, 77.6, 57.4, 94); c.stroke();
  c.restore();
  /* the blowhole on the crown, and the mouth, curving up at its end */
  c.fillStyle = 'rgba(30,40,55,.5)'; c.beginPath(); c.ellipse(62, 24.6, 3, 1, 0.15, 0, Math.PI); c.fill();
  c.strokeStyle = 'rgba(30,40,55,.55)'; c.lineWidth = 0.8;
  c.beginPath(); c.moveTo(22, 57); c.quadraticCurveTo(30, 61.6, 38, 60.4); c.quadraticCurveTo(40.5, 60, 41.5, 58.6); c.stroke();
  /* the eye, small and low behind the corner of the mouth */
  c.fillStyle = 'rgba(40,52,68,.35)'; ptEll(c, 45, 54, 3.6, 2.9); c.fill();                // a fold of lid round it
  ptEyes(c, 45, 54, 0, 2.4, { iris: '#1a2028', big: true, small: true });
  c.restore();
};
/* the narwhal's tooth: out of the middle of her face where a nose would
   be, up between her eyes and past her head, with its left-handed spiral */
function ptTusk(c, rainbow) {
  /* Straight ahead out of the far side of her upper lip, its root hidden
     behind her snout (the head is painted over it); stained a yellowish
     brown near the root, ivory and polished toward the tip, the spiral
     curving round it all the way. */
  var x0 = 27, y0 = 53.5, L = 32, ang = -1.25, w0 = 2.6;
  c.save(); c.translate(x0, y0); c.rotate(ang);
  var tk = function () {
    c.beginPath(); c.moveTo(-w0, 0);
    c.quadraticCurveTo(-w0 * 0.55, -L * 0.55, -0.2, -L);
    c.quadraticCurveTo(0, -L - 0.5, 0.2, -L);
    c.quadraticCurveTo(w0 * 0.55, -L * 0.55, w0, 0); c.closePath();
  };
  var g = c.createLinearGradient(-w0, 0, w0, 0);
  g.addColorStop(0, '#fffdf6'); g.addColorStop(0.45, '#efe4cc'); g.addColorStop(1, '#a8977a');
  c.fillStyle = g; tk(); c.fill();
  c.save(); tk(); c.clip();
  var ln = c.createLinearGradient(0, 0, 0, -L);                                       // stained at the root, polished at the tip
  ln.addColorStop(0, 'rgba(150,120,60,.45)'); ln.addColorStop(0.45, 'rgba(200,175,120,.15)'); ln.addColorStop(1, 'rgba(255,255,255,.25)');
  c.fillStyle = ln; c.fillRect(-w0 - 1, -L - 1, w0 * 2 + 2, L + 2);
  var RC = ['#ff5a6a', '#ffb43a', '#ffe24a', '#5ad87a', '#4aa8ff', '#a86af0'];
  for (var q = 0; q * 2.8 < L; q++) {
    var y = -q * 2.8, ww = w0 * (1 - q * 2.8 / L) + 0.3;
    c.strokeStyle = rainbow ? RC[q % 6] : 'rgba(120,98,66,.55)'; c.lineWidth = rainbow ? 1.6 : 0.5;
    c.beginPath(); c.moveTo(-ww, y + 0.9); c.quadraticCurveTo(0, y - 0.9, ww, y - 1.3); c.stroke();
  }
  c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.5;                        // the polish catching the light
  c.beginPath(); c.moveTo(-w0 * 0.45, -2); c.quadraticCurveTo(-w0 * 0.3, -L * 0.55, -0.1, -L + 1); c.stroke();
  c.restore();
  c.strokeStyle = 'rgba(90,75,50,.45)'; c.lineWidth = 0.4; tk(); c.stroke();
  c.restore();
}

/* ---- the skins ----
   Each is its creature's portrait in the skin's colours, with what the
   skin wears on the hill seen now from the front. */
/* ---- 1.3.8: the husky, the wolverine, the snow monkey, the raven, the
   polar bear ---- */
/* ---- 1.3.8: drawn after the real animals (the owner, 2 Dec 2026: more
   real, compared with the real animals, more detail) ----
   An outline here is a list of points a smooth curve runs through, so its
   edge can be walked: fur sticks out of it in tufts, and one colour of fur
   frays into the next instead of meeting it on a line. */
function ptCurve(c, P, open) {
  var n = P.length, m = open ? n - 1 : n, i;
  c.beginPath(); c.moveTo(P[0][0], P[0][1]);
  for (i = 0; i < m; i++) {
    var p0 = P[open ? Math.max(i - 1, 0) : (i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[open ? Math.min(i + 2, n - 1) : (i + 2) % n];
    c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (!open) c.closePath();
}
/* a right half, from the top of the middle line to its foot, made whole */
function ptSym(H, cx) {
  cx = cx === undefined ? 50 : cx;
  var P = H.slice();
  for (var i = H.length - 2; i > 0; i--) P.push([2 * cx - H[i][0], H[i][1]]);
  return P;
}
/* points every `step` along the curve, each with the way out of it */
function ptWalk(P, step, open) {
  var n = P.length, m = open ? n - 1 : n, out = [], i, k, area = 0;
  for (i = 0; i < n; i++) { var a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  var sg = area > 0 ? 1 : -1;
  for (i = 0; i < m; i++) {
    var p0 = P[open ? Math.max(i - 1, 0) : (i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[open ? Math.min(i + 2, n - 1) : (i + 2) % n];
    var ns = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (k = 0; k < ns; k++) {
      var t = k / ns, t2 = t * t, t3 = t2 * t, pt = [0, 0], tg = [0, 0];
      for (var q = 0; q < 2; q++) {
        var A = -p0[q] + p2[q], B = 2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q], C = -p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q];
        pt[q] = 0.5 * (2 * p1[q] + A * t + B * t2 + C * t3); tg[q] = 0.5 * (A + 2 * B * t + 3 * C * t2);
      }
      var tl = Math.hypot(tg[0], tg[1]) || 1;
      out.push([pt[0], pt[1], sg * tg[1] / tl, -sg * tg[0] / tl]);
    }
  }
  return out;
}
/* fur standing out of an edge in tapering wisps, falling by `down`; only
   where `keep(x, y, nx, ny)` says, if given */
function ptTufts(c, W, col, len, w, alpha, seed, keep, down) {
  c.fillStyle = col; c.globalAlpha = alpha; c.beginPath();
  var dn = down === undefined ? 0.45 : down;
  for (var i = 0; i < W.length; i++) {
    var p = W[i]; if (keep && !keep(p[0], p[1], p[2], p[3])) continue;
    var l = len * (0.45 + ptH(i * 1.7 + seed) * 0.9), j = (ptH(i * 3.3 + seed) - 0.5) * 0.8;
    var dx = p[2], dy = p[3] + dn, dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    var ex = dx - dy * j, ey = dy + dx * j;
    var bx = p[0] - p[2] * l * 0.45, by = p[1] - p[3] * l * 0.45, tx = p[0] + ex * l, ty = p[1] + ey * l;
    var nx = -dy * w, ny = dx * w, mx = p[0] + dx * l * 0.3, my = p[1] + dy * l * 0.3 + l * 0.08;
    c.moveTo(bx + nx, by + ny); c.quadraticCurveTo(mx + nx * 0.6, my + ny * 0.6, tx, ty);
    c.quadraticCurveTo(mx - nx * 0.6, my - ny * 0.6, bx - nx, by - ny); c.closePath();
  }
  c.fill(); c.globalAlpha = 1;
}
/* a coat of strands over an ellipse, lying away from the point `fx, fy`
   (a face's fur runs back from the nose) and falling by `down` */
function ptCoat(c, x, y, rx, ry, fx, fy, col, n, len, lw, alpha, seed, down) {
  c.strokeStyle = col; c.lineWidth = lw; c.globalAlpha = alpha; c.lineCap = 'round'; c.beginPath();
  for (var i = 0; i < n; i++) {
    var a = ptH(i * 3.1 + seed) * 6.2832, rr = Math.sqrt(ptH(i * 5.7 + seed * 1.3)), px = x + Math.cos(a) * rx * rr, py = y + Math.sin(a) * ry * rr;
    var dx = px - fx, dy = py - fy, dl = Math.hypot(dx, dy) || 1, l = len * (0.55 + ptH(i * 1.9 + seed) * 0.9);
    dx /= dl; dy = dy / dl + (down || 0); dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    var bend = (ptH(i * 7.7 + seed) - 0.5) * 0.5;
    c.moveTo(px, py); c.quadraticCurveTo(px + dx * l * 0.5 - dy * bend * l, py + dy * l * 0.5 + dx * bend * l, px + dx * l, py + dy * l);
  }
  c.stroke(); c.globalAlpha = 1;
}
/* soft light or shade: a blurred ellipse */
function ptGlow(c, x, y, rx, ry, col, a, rot) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(1, ry / rx);
  var g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(0.6, 'rgba(' + col + ',' + (a * 0.45) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 6.2832); c.fill();
  c.restore();
}
/* an almond eye, a dog's or a bear's: the lid's dark rim all round it, the
   iris filling it, the outer corner raised by `tilt`; `s` the side */
function ptAlmond(c, x, y, w, h, tilt, s, o) {
  o = o || {};
  ptGlow(c, x, y + h * 0.1, w * 1.7, h * 2.1, '10,8,6', o.socket === undefined ? 0.3 : o.socket);
  c.save(); c.translate(x, y); c.scale(s, 1); c.rotate(-tilt);
  var lid = function (k) {
    c.beginPath(); c.moveTo(-w * k, h * 0.25);
    c.bezierCurveTo(-w * 0.55 * k, -h * 1.3 * k, w * 0.5 * k, -h * 1.25 * k, w * k, -h * 0.1);
    c.bezierCurveTo(w * 0.45 * k, h * 1.15 * k, -w * 0.5 * k, h * 1.1 * k, -w * k, h * 0.25); c.closePath();
  };
  c.fillStyle = o.rim || '#0b0907'; lid(1.12); c.fill();
  c.save(); lid(0.9); c.clip();
  c.fillStyle = o.white || '#3b2e26'; c.fillRect(-w, -h * 1.5, w * 2, h * 3);
  var ir = h * (o.irisK || 1.02), ix = w * 0.04, iy = h * 0.06, iris = o.iris || '#3a2a1e';
  var ig = c.createRadialGradient(ix - ir * 0.2, iy + ir * 0.15, ir * 0.1, ix, iy, ir);
  ig.addColorStop(0, ptLit(iris, 0.42)); ig.addColorStop(0.55, iris); ig.addColorStop(0.86, ptLit(iris, -0.35)); ig.addColorStop(1, o.ring || ptLit(iris, -0.7));
  c.fillStyle = ig; c.beginPath(); c.arc(ix, iy, ir, 0, 6.2832); c.fill();
  c.strokeStyle = ptLit(iris, 0.45); c.globalAlpha = 0.4; c.lineWidth = 0.22; c.beginPath();
  for (var a = 0; a < 6.28; a += 0.32) { c.moveTo(ix + Math.cos(a) * ir * 0.42, iy + Math.sin(a) * ir * 0.42); c.lineTo(ix + Math.cos(a + 0.12) * ir * 0.88, iy + Math.sin(a + 0.12) * ir * 0.88); }
  c.stroke(); c.globalAlpha = 1;
  c.fillStyle = '#040303'; c.beginPath(); c.arc(ix, iy, ir * (o.pupil || 0.4), 0, 6.2832); c.fill();
  var sh = c.createLinearGradient(0, -h * 1.2, 0, h * 0.2);
  sh.addColorStop(0, 'rgba(0,0,0,.7)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = sh; c.fillRect(-w, -h * 1.5, w * 2, h * 1.7);
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 0.3; c.beginPath();      // the wet lower lid
  c.moveTo(-w * 0.7, h * 0.6); c.quadraticCurveTo(0, h * 1.12, w * 0.75, h * 0.3); c.stroke();
  c.fillStyle = '#1a0f0c'; c.beginPath(); c.ellipse(-w * 0.98, h * 0.32, w * 0.16, h * 0.3, 0.5, 0, 6.2832); c.fill();   // the inner corner
  c.restore();
  c.fillStyle = '#ffffff'; ptEll(c, x - w * 0.2, y - h * 0.34, h * 0.3, h * 0.24); c.fill();     // glints, lit from the top left
  c.fillStyle = 'rgba(255,255,255,.35)'; ptEll(c, x + w * 0.22, y + h * 0.4, h * 0.18, h * 0.1); c.fill();
}
/* a dog's nose, or a bear's, from the front: the leather of it, the two
   nostrils curling outward, the groove down the middle */
function ptLeatherNose(c, x, y, w, col) {
  var h = w * 0.74;
  var shape = function (dx, dy) {
    var X = x + (dx || 0), Y = y + (dy || 0);
    c.beginPath(); c.moveTo(X, Y - h * 0.66);
    c.bezierCurveTo(X + w * 0.66, Y - h * 0.76, X + w * 1.04, Y - h * 0.5, X + w, Y - h * 0.02);
    c.bezierCurveTo(X + w * 0.97, Y + h * 0.44, X + w * 0.62, Y + h * 0.64, X + w * 0.3, Y + h * 0.62);
    c.quadraticCurveTo(X + w * 0.08, Y + h * 0.62, X, Y + h * 0.9);
    c.quadraticCurveTo(X - w * 0.08, Y + h * 0.62, X - w * 0.3, Y + h * 0.62);
    c.bezierCurveTo(X - w * 0.62, Y + h * 0.64, X - w * 0.97, Y + h * 0.44, X - w, Y - h * 0.02);
    c.bezierCurveTo(X - w * 1.04, Y - h * 0.5, X - w * 0.66, Y - h * 0.76, X, Y - h * 0.66); c.closePath();
  };
  c.fillStyle = 'rgba(0,0,0,.28)'; shape(0.5, 1.1); c.fill();
  var g = c.createRadialGradient(x - w * 0.35, y - h * 0.4, 0.2, x, y, w * 1.1);
  g.addColorStop(0, ptLit(col, 0.32)); g.addColorStop(0.5, col); g.addColorStop(1, ptLit(col, -0.4));
  c.fillStyle = g; shape(); c.fill();
  c.save(); shape(); c.clip();
  c.fillStyle = 'rgba(255,255,255,.08)';                     // the leather's grain
  for (var i = 0; i < 70; i++) { ptEll(c, x + (ptH(i * 2.1 + w) - 0.5) * w * 2, y + (ptH(i * 4.3 + w) - 0.6) * h * 1.6, w * 0.045, w * 0.04); c.fill(); }
  c.restore();
  [-1, 1].forEach(function (s) {
    c.fillStyle = '#020202';
    c.beginPath(); c.moveTo(x + s * w * 0.18, y + h * 0.1);
    c.bezierCurveTo(x + s * w * 0.22, y - h * 0.3, x + s * w * 0.74, y - h * 0.26, x + s * w * 0.74, y + h * 0.04);
    c.quadraticCurveTo(x + s * w * 0.8, y + h * 0.3, x + s * w * 0.94, y + h * 0.42);
    c.quadraticCurveTo(x + s * w * 0.66, y + h * 0.36, x + s * w * 0.52, y + h * 0.32);
    c.quadraticCurveTo(x + s * w * 0.22, y + h * 0.38, x + s * w * 0.18, y + h * 0.1); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 0.3; c.beginPath();
    c.moveTo(x + s * w * 0.24, y - h * 0.12); c.quadraticCurveTo(x + s * w * 0.5, y - h * 0.3, x + s * w * 0.74, y - h * 0.1); c.stroke();
  });
  c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(x, y - h * 0.1); c.lineTo(x, y + h * 0.86); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.45)'; ptEll(c, x - w * 0.34, y - h * 0.38, w * 0.3, h * 0.12, -0.15); c.fill();
  c.fillStyle = 'rgba(255,255,255,.2)'; ptEll(c, x + w * 0.3, y - h * 0.4, w * 0.2, h * 0.08, 0.15); c.fill();
}

/* The husky, as a Siberian husky is: the ears tall and set high, furred
   white inside; the dark cap coming down between the eyes to a point and
   along the nose; white spectacles round almond eyes of pale blue, a white
   spot over each; the cheeks' fur standing out in a ruff; the muzzle long,
   the nose black leather, black lips; the white of the chest in a ruff. */
PORTRAIT.husky = function (c, S, o) {
  o = o || {};
  var b = S.body, W = S.mark, N = S.nose;
  var furL = ptLit(b[0], 0.18), furD = ptLit(b[2], -0.25);
  ptBust(c, b, { front: W, fw: 17, chest: function (cc) {
    cc.save(); cc.beginPath(); cc.ellipse(50, 101, 38, 32, 0, 0, 6.2832); cc.clip();
    ptCoat(cc, 50, 96, 38, 28, 50, 70, furL, 260, 3.4, 0.45, 0.45, 41, 0.9);
    ptCoat(cc, 50, 96, 38, 28, 50, 70, furD, 220, 3.2, 0.5, 0.5, 43, 0.9);
    /* the ruff: white fur from the throat fanning over the chest */
    var R = ptSym([[50, 62], [60, 64], [68.4, 70.4], [70.6, 79], [65.4, 89], [57.4, 97], [50, 100]]);
    var rg = cc.createRadialGradient(44, 72, 2, 50, 84, 26);
    rg.addColorStop(0, ptLit(W, 0.1)); rg.addColorStop(0.6, W); rg.addColorStop(1, ptLit(W, -0.2));
    cc.fillStyle = rg; ptCurve(cc, R); cc.fill();
    var RW = ptWalk(R, 1.1);
    ptTufts(cc, RW, ptLit(W, -0.06), 5.4, 0.9, 1, 3, function (x, y) { return y > 68; }, 0.9);
    cc.save(); ptCurve(cc, R); cc.clip();
    ptCoat(cc, 50, 84, 22, 18, 50, 64, ptLit(W, -0.32), 260, 3.6, 0.4, 0.5, 5, 0.9);
    ptCoat(cc, 50, 84, 22, 18, 50, 64, '#ffffff', 200, 3.2, 0.45, 0.7, 7, 0.9);
    ptGlow(cc, 62, 88, 14, 12, '70,90,120', 0.18);
    cc.restore();
    cc.restore();
    if (o.chest) o.chest(cc);
  } });

  /* the ears, behind the head: tall, set high, the tips a little round;
     the dark rim, the grey skin deep inside, white fur filling the rest */
  [-1, 1].forEach(function (s) {
    c.save(); c.translate(50 + s * 14.2, 30); c.scale(s, 1); c.rotate(0.3);
    var ear = function () {
      c.beginPath(); c.moveTo(-7.8, 5);
      c.bezierCurveTo(-6.6, -5, -3.2, -12.6, 0.6, -18.4);
      c.quadraticCurveTo(1.6, -19.4, 2.4, -18.2);
      c.bezierCurveTo(5.6, -12, 7.8, -5, 7.8, 4); c.closePath();
    };
    var inner = function () {
      c.beginPath(); c.moveTo(-5, 5);
      c.bezierCurveTo(-4.2, -3.4, -1.6, -10, 1.3, -14.4);
      c.bezierCurveTo(4, -9.6, 5.2, -3.4, 5, 5); c.closePath();
    };
    c.fillStyle = 'rgba(15,22,40,.25)'; c.save(); c.translate(1.1, 1.4); ear(); c.fill(); c.restore();
    c.fillStyle = ptRound(c, 0, -6, 8, 13, [ptLit(b[1], 0.1), b[2], furD], 0.4, 0.3); ear(); c.fill();
    var ig = c.createLinearGradient(0, -14, 0, 5);
    ig.addColorStop(0, '#5a4c50'); ig.addColorStop(0.5, '#8f7c80'); ig.addColorStop(1, '#b3a3a3');
    c.fillStyle = ig; inner(); c.fill();
    c.save(); inner(); c.clip();
    ptGlow(c, 1.4, -6, 3, 8, '30,20,24', 0.55);
    c.restore();
    /* the white fur inside, growing up from the inner edge and the base */
    c.strokeStyle = ptLit(W, -0.04); c.lineCap = 'round'; c.lineWidth = 0.5; c.beginPath();
    for (var i = 0; i < 38; i++) {
      var t = ptH(i * 2.7 + s), y0 = 5 - t * 15, x0 = -4.6 + t * 4.4 + ptH(i * 1.3) * 1.4;
      var l = 4 + ptH(i * 5.1) * 4.5;
      c.moveTo(x0, y0); c.quadraticCurveTo(x0 + l * 0.5, y0 - l * 0.3, x0 + l * 0.62, y0 - l * 0.9);
    }
    for (i = 0; i < 26; i++) {
      var x1 = -4 + ptH(i * 3.9 + 2) * 9, y1 = 5 - ptH(i * 1.7 + 4) * 3.4, l1 = 3 + ptH(i * 2.2) * 4;
      c.moveTo(x1, y1); c.quadraticCurveTo(x1 + 0.3, y1 - l1 * 0.6, x1 + (x1 - 0.6) * 0.18, y1 - l1);
    }
    c.stroke();
    c.save(); ear(); c.clip();                       // the rim lit where the sky catches it
    c.strokeStyle = 'rgba(220,240,255,.35)'; c.lineWidth = 1.2; c.translate(s > 0 ? 0.9 : -0.9, 1); ear(); c.stroke();
    c.restore();
    c.strokeStyle = ptOutlineCol(b[2]); c.lineWidth = 0.7; ear(); c.stroke();
    c.restore();
  });

  /* the head, a wolf's: broad at the crown, the cheeks' fur flaring out,
     narrowing down the long muzzle to the chin */
  var H = ptSym([[50, 25.2], [57.6, 25.6], [65, 28.4], [70.8, 33.6], [74.2, 40.8], [76.6, 48.4], [76, 55.4], [71.6, 62], [64.4, 68.2], [57.2, 72.2], [50, 73.4]]);
  var head = function () { ptCurve(c, H); };
  c.fillStyle = ptRound(c, 50, 46, 28, 26, [ptLit(b[0], 0.1), b[1], b[2]]); head(); c.fill();
  /* the white of the face: the spectacles round the eyes, the dark cap
     reaching down to each eye's outer corner, the cheeks, the muzzle */
  var M = ptSym([[50, 47.2], [52.6, 45.6], [53.6, 41.8], [56.6, 38.6], [61.4, 37.8], [65.4, 39.4], [67.6, 42.6], [71.4, 46.4], [75.4, 48.8], [78, 54.4], [74, 62.8], [65.4, 69.4], [57.4, 73], [50, 74.4]]);
  c.save(); head(); c.clip();
  ptCoat(c, 50, 42, 28, 18, 50, 58, furL, 300, 2.6, 0.4, 0.5, 11, 0.15);
  ptCoat(c, 50, 42, 28, 18, 50, 58, furD, 240, 2.4, 0.45, 0.5, 13, 0.15);
  var mg = c.createLinearGradient(0, 40, 0, 74);
  mg.addColorStop(0, ptLit(W, 0.06)); mg.addColorStop(0.6, W); mg.addColorStop(1, ptLit(W, -0.16));
  c.fillStyle = mg; ptCurve(c, M); c.fill();
  var MW = ptWalk(M, 0.9);
  ptTufts(c, MW, W, 1.9, 0.55, 0.75, 21, function (x, y) { return y < 52; }, -0.1);
  ptTufts(c, MW.map(function (p) { return [p[0], p[1], -p[2], -p[3]]; }), b[1], 1.6, 0.5, 0.55, 23, function (x, y) { return y < 50; }, 0);
  [-1, 1].forEach(function (s) {                     // the white spot over each eye
    c.save(); c.translate(50 + s * 9.4, 34.8); c.rotate(-s * 0.16);
    var spot = ptSym([[0, -2.6], [3, -2], [4.4, 0], [3, 1.9], [0, 2.4]], 0);
    c.fillStyle = W; ptCurve(c, spot); c.fill();
    ptTufts(c, ptWalk(spot, 0.8), W, 1.6, 0.35, 0.9, 31 + s, null, 0);
    c.restore();
  });
  c.save(); ptCurve(c, M); c.clip();
  ptCoat(c, 50, 60, 28, 14, 50, 58, ptLit(W, -0.3), 260, 2.2, 0.35, 0.45, 15, 0.1);
  ptCoat(c, 50, 60, 28, 14, 50, 58, '#ffffff', 160, 2, 0.35, 0.7, 17, 0.1);
  /* the long muzzle stands out of the face: shade down its sides, light
     along its bridge, the whisker pads rounded under the nose */
  [-1, 1].forEach(function (s) {
    ptGlow(c, 50 + s * 8.4, 54, 3.6, 9, '60,74,100', 0.3, s * 0.1);
    ptGlow(c, 50 + s * 6.4, 61.6, 4.6, 3.4, '255,255,255', 0.6);
    ptGlow(c, 50 + s * 6, 64.8, 5, 1.8, '60,74,100', 0.3);
  });
  ptGlow(c, 50, 50, 3, 6, '255,255,255', 0.5);
  ptGlow(c, 64, 64, 12, 9, '60,80,110', 0.22);
  c.restore();
  /* the dark of the cap running down the bridge of the nose */
  var st = c.createLinearGradient(0, 44, 0, 56);
  st.addColorStop(0, 'rgba(30,34,40,.6)'); st.addColorStop(1, 'rgba(30,34,40,0)');
  c.fillStyle = st; c.beginPath(); c.moveTo(47.4, 44); c.quadraticCurveTo(50, 43, 52.6, 44); c.lineTo(51.3, 55); c.lineTo(48.7, 55); c.closePath(); c.fill();
  c.restore();
  ptFinish(c, head, 50, 49, 28, 25, ptOutlineCol(b[2]), { ao: 0.18, rim: 0.3, lw: 0.6 });
  /* the cheeks' fur standing out past the outline, in soft tufts */
  var HW = ptWalk(H, 0.6);
  ptTufts(c, HW, b[2], 2.2, 0.75, 0.8, 51, function (x, y) { return y > 31 && y < 48.5; }, 0.6);
  ptTufts(c, HW, b[1], 1.8, 0.7, 1, 52, function (x, y) { return y > 31 && y < 48.5; }, 0.6);
  ptTufts(c, HW, ptLit(W, -0.28), 3, 0.8, 0.7, 53, function (x, y) { return y >= 48.5 && y < 71; }, 0.8);
  ptTufts(c, HW, ptLit(W, -0.02), 2.6, 0.8, 1, 54, function (x, y) { return y >= 48.5 && y < 71; }, 0.8);
  ptTufts(c, HW, '#ffffff', 1.6, 0.5, 0.8, 55, function (x, y) { return y >= 48.5 && y < 64 && x < 50; }, 0.8);

  ptAlmond(c, 39.6, 43.4, 5.2, 3.2, 0.22, -1, { iris: o.iris || '#8ed0f4', ring: '#24597c', white: '#2e3a44' });
  ptAlmond(c, 60.4, 43.4, 5.2, 3.2, 0.22, 1, { iris: o.iris || '#8ed0f4', ring: '#24597c', white: '#2e3a44' });
  /* glad (the owner, 2 Dec 2026): the cheeks pushed up under the eyes,
     the lower lids rising, so the eyes smile */
  [-1, 1].forEach(function (s) {
    c.save(); c.translate(50 + s * 10.4, 43.4); c.scale(s, 1); c.rotate(-0.22);
    var lid = function () { c.beginPath(); c.moveTo(-6.2, 2.9); c.quadraticCurveTo(0, 0.2, 6.2, 1.5); c.quadraticCurveTo(0, 5.6, -6.2, 2.9); c.closePath(); };
    c.fillStyle = W; lid(); c.fill();
    c.strokeStyle = '#0b0907'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-5.4, 2.5); c.quadraticCurveTo(0, 0.5, 5.6, 1.3); c.stroke();
    c.strokeStyle = 'rgba(60,74,100,.35)'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(-3.6, 3.9); c.quadraticCurveTo(0, 2.6, 3.8, 3.1); c.stroke();
    c.restore();
  });

  /* the whisker pads: rows of dark pits, and a few long whiskers */
  c.fillStyle = 'rgba(40,46,56,.55)';
  [-1, 1].forEach(function (s) {
    for (var r = 0; r < 3; r++) for (var k = 0; k < 4; k++) { ptEll(c, 50 + s * (3.6 + k * 1.5 + r * 0.4), 59.6 + r * 1.3 + k * 0.25, 0.3, 0.26); c.fill(); }
  });
  c.strokeStyle = 'rgba(250,252,255,.7)'; c.lineWidth = 0.28; c.beginPath();
  [-1, 1].forEach(function (s) { [0, 1, 2].forEach(function (k) { var y0 = 60 + k * 1.3; c.moveTo(50 + s * (5 + k), y0); c.quadraticCurveTo(50 + s * (14 + k * 2), y0 - 1 + k, 50 + s * (22 + k * 2), y0 + 1 + k * 2.4); }); });
  c.stroke();
  ptLeatherNose(c, 50, 56.6, 4.9, N);
  /* a husky's smile: the mouth open, the black lips drawn back to the
     corners, the tongue hanging out over the lower lip */
  c.strokeStyle = '#121418'; c.lineCap = 'round'; c.lineWidth = 0.7; c.beginPath();
  c.moveTo(50, 60.2); c.lineTo(50, 62.4); c.stroke();
  var mouth = function () {
    c.beginPath(); c.moveTo(41, 61.6);
    c.bezierCurveTo(44, 64.2, 47.6, 64, 50, 62.4); c.bezierCurveTo(52.4, 64, 56, 64.2, 59, 61.6);
    c.bezierCurveTo(57.8, 69.8, 42.2, 69.8, 41, 61.6); c.closePath();
  };
  c.fillStyle = '#2a1014'; mouth(); c.fill();
  c.save(); mouth(); c.clip(); ptGlow(c, 50, 63.6, 9, 2.4, '0,0,0', 0.6); c.restore();
  c.strokeStyle = '#121418'; c.lineWidth = 0.8; mouth(); c.stroke();
  c.lineWidth = 0.5; c.beginPath();                  // the corners, drawn back into the cheeks
  c.moveTo(41, 61.6); c.quadraticCurveTo(40, 61, 39.8, 59.8);
  c.moveTo(59, 61.6); c.quadraticCurveTo(60, 61, 60.2, 59.8);
  c.stroke();
  var tongue = function () {
    c.beginPath(); c.moveTo(45, 64.8);
    c.bezierCurveTo(44.4, 69.6, 45.8, 74.4, 50, 74.6); c.bezierCurveTo(54.2, 74.4, 55.6, 69.6, 55, 64.8);
    c.quadraticCurveTo(50, 63.4, 45, 64.8); c.closePath();
  };
  c.fillStyle = 'rgba(10,16,34,.25)'; c.save(); c.translate(0.6, 0.8); tongue(); c.fill(); c.restore();
  var tg = c.createLinearGradient(45, 64, 55, 75);
  tg.addColorStop(0, '#f4a2ae'); tg.addColorStop(0.55, '#e0707e'); tg.addColorStop(1, '#b84a5a');
  c.fillStyle = tg; tongue(); c.fill();
  c.strokeStyle = 'rgba(120,30,44,.55)'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(50, 66); c.quadraticCurveTo(49.8, 70, 50, 73.4); c.stroke();
  c.strokeStyle = 'rgba(120,30,44,.45)'; c.lineWidth = 0.4; tongue(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.45)'; ptEll(c, 47.4, 67.6, 1, 2.2, 0.15); c.fill();
  ptGlow(c, 50, 65.2, 5, 1.2, '60,10,20', 0.35);       // where it comes over the lower lip
};

/* The wolverine, as Gulo gulo is: a broad, flat head like a small bear's,
   the ears short and round, set wide and low and edged pale; the dark mask
   over small black eyes and a short, broad muzzle; the band of silvery fur
   across the brow from ear to ear; coarse, shaggy fur with pale tips; a
   pale blaze at the throat, the gold stripes starting over the shoulders,
   and the big paws in front with their long pale claws. */
PORTRAIT.wolverine = function (c, S, o) {
  o = o || {};
  var b = S.body, G = S.mark, BR = S.brow, N = S.nose;
  var tipL = ptLit(b[0], 0.35), deep = ptLit(b[2], -0.3);
  ptBust(c, b, { w: 40, chest: function (cc) {
    cc.save(); cc.beginPath(); cc.ellipse(50, 101, 40, 32, 0, 0, 6.2832); cc.clip();
    /* the gold stripes, one over each shoulder, running back along the
       flanks: soft-edged, the fur of them frayed */
    [-1, 1].forEach(function (s) {
      var P = [[50 + s * 23, 74], [50 + s * 31, 78], [50 + s * 38, 86], [50 + s * 41, 98], [50 + s * 35, 98], [50 + s * 31, 88], [50 + s * 25, 81]];
      var sg = cc.createLinearGradient(50 + s * 22, 74, 50 + s * 40, 98);
      sg.addColorStop(0, ptLit(G, 0.15)); sg.addColorStop(1, ptLit(G, -0.2));
      cc.fillStyle = sg; cc.globalAlpha = 0.85; ptCurve(cc, P); cc.fill(); cc.globalAlpha = 1;
      var PW = ptWalk(P, 0.8);
      ptTufts(cc, PW, G, 2.6, 0.6, 0.7, 61 + s, null, 0.8);
      ptTufts(cc, PW.map(function (p) { return [p[0], p[1], -p[2], -p[3]]; }), b[1], 2.2, 0.5, 0.6, 63 + s, null, 0.8);
    });
    ptCoat(cc, 50, 96, 40, 28, 50, 70, tipL, 300, 4.4, 0.45, 0.45, 71, 1.2);
    ptCoat(cc, 50, 96, 40, 28, 50, 70, deep, 260, 4.2, 0.55, 0.55, 73, 1.2);
    /* the pale blaze at the throat, ragged */
    var T = [[49, 72.4], [52.6, 72.8], [54.6, 75.4], [53.4, 78.6], [51.6, 80], [50.6, 83.4], [49, 81], [46.6, 79.6], [45.6, 76.4], [46.6, 73.8]];
    cc.fillStyle = ptLit(G, 0.45); cc.globalAlpha = 0.9; ptCurve(cc, T); cc.fill(); cc.globalAlpha = 1;
    ptTufts(cc, ptWalk(T, 0.7), ptLit(G, 0.4), 2.2, 0.5, 0.8, 75, null, 0.9);
    cc.restore();
    if (o.chest) o.chest(cc);
  } });

  /* the paws, resting in front: broad and furred, the toes' bumps along
     the front, and from each a long pale claw curving down */
  [-1, 1].forEach(function (s) {
    var px = 50 + s * 18.4, py = 84.6;
    c.save(); ptClip(c);
    var P = [[px - 9, py - 3], [px - 6, py - 6.4], [px, py - 7], [px + 6, py - 6.4], [px + 9, py - 3], [px + 9.4, py + 2.4], [px + 6.6, py + 5.4], [px + 3.3, py + 5.8], [px, py + 6], [px - 3.3, py + 5.8], [px - 6.6, py + 5.4], [px - 9.4, py + 2.4]];
    ptShade(c, px + 1, py + 7.6, 10, 2.6, 0.3);
    c.fillStyle = ptRound(c, px, py, 9.4, 7, [ptLit(b[1], 0.12), b[2], deep], 0.4, 0.5); ptCurve(c, P); c.fill();
    c.save(); ptCurve(c, P); c.clip();
    ptCoat(c, px, py - 1, 9, 6, px, py - 12, tipL, 90, 2.6, 0.4, 0.5, 81 + s, 0.3);
    ptCoat(c, px, py - 1, 9, 6, px, py - 12, deep, 70, 2.4, 0.45, 0.5, 82 + s, 0.3);
    for (var k = -2; k <= 2; k++) ptGlow(c, px + k * 3.5 + 0.6, py + 5.6, 1.2, 2.6, '0,0,0', 0.45);   // the grooves between the toes
    c.restore();
    ptTufts(c, ptWalk(P, 0.8), b[2], 1.8, 0.5, 0.8, 83 + s, function (x, y) { return y < py + 1; }, 0.4);
    for (k = -2; k <= 2; k++) {                       // the claws, out of the toes' tips
      var cx = px + k * 3.5 + s * 0.2, cy = py + 5 - Math.abs(k) * 0.5, cl = S.claw || '#eadfc8';
      c.fillStyle = 'rgba(10,16,34,.3)'; ptEll(c, cx + 0.9, cy + 4.4, 1.2, 0.6); c.fill();
      var cg = c.createLinearGradient(cx, cy, cx, cy + 4.4);
      cg.addColorStop(0, ptLit(cl, -0.45)); cg.addColorStop(0.4, cl); cg.addColorStop(1, ptLit(cl, 0.35));
      c.fillStyle = cg; c.beginPath(); c.moveTo(cx - 0.9, cy);
      c.quadraticCurveTo(cx - 0.8, cy + 3, cx + 0.2, cy + 4.6); c.quadraticCurveTo(cx + 0.8, cy + 2.6, cx + 0.9, cy); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(40,30,20,.55)'; c.lineWidth = 0.22; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.5)'; ptEll(c, cx - 0.35, cy + 1.6, 0.18, 0.9); c.fill();
    }
    c.restore();
  });

  /* the ears: short, round, wide apart and low, the pale rim of them */
  [-1, 1].forEach(function (s) {
    var ex = 50 + s * 23.6, ey = 32.6;
    var E = ptSym([[0, -5.6], [4, -5], [6, -1.4], [5.4, 3], [0, 4.4]], 0).map(function (q) { return [ex + q[0], ey + q[1]]; });
    c.fillStyle = ptRound(c, ex, ey, 6, 5, [ptLit(b[1], 0.05), b[2], deep], 0.4, 0.4); ptCurve(c, E); c.fill();
    c.fillStyle = '#1a120d'; ptEll(c, ex + s * 0.6, ey + 0.8, 3, 2.8); c.fill();
    var EW = ptWalk(E, 0.6);
    ptTufts(c, EW, ptLit(BR.indexOf('rgba') === 0 ? '#c6b6a0' : BR, 0), 2.2, 0.5, 0.85, 91 + s, function (x, y) { return y < ey + 2; }, 0.2);
    c.save(); ptCurve(c, E); c.clip();
    ptCoat(c, ex + s * 0.6, ey + 1, 3, 3, ex + s * 0.6, ey + 4, 'rgba(214,200,176,1)', 26, 2.4, 0.3, 0.6, 93 + s, -0.3);
    c.restore();
  });

  /* the head: broad and flat, a small bear's, the fur shaggy */
  var H = ptSym([[50, 26.6], [59.6, 27], [68.4, 29.6], [74.6, 35], [78.2, 42.6], [79, 50.4], [76.4, 57.6], [70.4, 64.2], [62.4, 69], [55.4, 71.4], [50, 71.8]]);
  var head = function () { ptCurve(c, H); };
  c.fillStyle = ptRound(c, 50, 48, 29, 23, [ptLit(b[0], 0.05), b[1], b[2]]); head(); c.fill();
  c.save(); head(); c.clip();
  /* the brow band: silver over the forehead, broadening and paler toward
     the ears, frayed at both edges */
  var BN = ptSym([[50, 33.2], [60, 32.2], [68.4, 33.6], [75.6, 37.4], [81, 43], [81, 50.6], [76, 47.4], [70, 42.8], [62, 40.4], [50, 41]]);
  var bg = c.createLinearGradient(0, 32, 0, 50);
  bg.addColorStop(0, '#d6cbbb'); bg.addColorStop(1, '#a99a86');
  c.fillStyle = BR.indexOf('rgba') === 0 ? bg : BR; c.globalAlpha = 0.92; ptCurve(c, BN); c.fill(); c.globalAlpha = 1;
  var BW = ptWalk(BN, 0.6);
  ptTufts(c, BW, '#c9bca8', 2.2, 0.5, 0.8, 101, null, 0.3);
  ptTufts(c, BW.map(function (p) { return [p[0], p[1], -p[2], -p[3]]; }), b[1], 1.8, 0.45, 0.7, 103, null, 0.3);
  /* the mask, darkest round the eyes and down the muzzle */
  ptGlow(c, 50, 54, 24, 16, '14,8,5', 0.75);
  ptGlow(c, 50, 40, 12, 6, '14,8,5', 0.3);
  /* coarse fur over all, the guard hairs' tips catching the light */
  ptCoat(c, 50, 46, 30, 24, 50, 58, tipL, 320, 2.6, 0.4, 0.45, 105, 0.2);
  ptCoat(c, 50, 46, 30, 24, 50, 58, deep, 260, 2.4, 0.45, 0.5, 107, 0.2);
  ptCoat(c, 50, 38, 28, 6, 50, 58, '#e4dacb', 120, 2.2, 0.35, 0.5, 109, 0.2);
  c.restore();
  ptFinish(c, head, 50, 49, 29, 23, ptOutlineCol(b[2]), { ao: 0.2, rim: 0.28, lw: 0.6 });
  var HW = ptWalk(H, 0.6);
  ptTufts(c, HW, b[2], 2.6, 0.8, 0.85, 111, function (x, y) { return y > 30; }, 0.6);
  ptTufts(c, HW, b[1], 1.6, 0.6, 0.8, 112, function (x, y) { return y <= 30; }, -0.2);
  ptTufts(c, HW, '#b8a891', 2.4, 0.6, 0.9, 113, function (x, y) { return y > 38 && y < 54; }, 0.5);
  ptTufts(c, HW, tipL, 1.8, 0.4, 0.5, 115, function (x, y) { return y > 30; }, 0.6);

  /* the muzzle: short and broad, standing out of the mask */
  ptGlow(c, 50, 58.6, 11, 7.4, '70,52,40', 0.5);
  ptGlow(c, 47, 55.6, 5, 2.4, '150,120,96', 0.35);
  ptGlow(c, 50, 65, 9, 3, '0,0,0', 0.35);
  c.save(); c.beginPath(); c.ellipse(50, 59, 12, 8.6, 0, 0, 6.2832); c.clip();
  ptCoat(c, 50, 59, 12, 8, 50, 56, '#7a6250', 120, 1.6, 0.3, 0.6, 117, 0);
  c.restore();
  ptEyes(c, 50, 47.2, 9.8, 3.8, { iris: '#2a160a', small: true });
  /* glad (the owner): the cheeks up under the eyes, so they smile */
  [-1, 1].forEach(function (s) {
    var x = 50 + s * 9.8, y = 47.2;
    var lid = function () { c.beginPath(); c.moveTo(x - 4, y + 2.2); c.quadraticCurveTo(x, y + 0.2, x + 4, y + 2.2); c.quadraticCurveTo(x, y + 4.4, x - 4, y + 2.2); c.closePath(); };
    c.fillStyle = ptMix(b[1], '#0e0805', 0.5); lid(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(x - 3.2, y + 1.7); c.quadraticCurveTo(x, y + 0.4, x + 3.2, y + 1.7); c.stroke();
    c.strokeStyle = 'rgba(190,160,130,.45)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(x - 2.8, y + 3); c.quadraticCurveTo(x, y + 1.9, x + 2.8, y + 3); c.stroke();
  });
  ptLeatherNose(c, 50, 55.8, 4.7, N);
  /* the mouth: the upper lip split under the nose, the line of the jaw */
  c.strokeStyle = 'rgba(8,4,2,.85)'; c.lineWidth = 0.7; c.lineCap = 'round'; c.beginPath();
  c.moveTo(50, 59.6); c.lineTo(50, 61.8);
  c.stroke();
  /* a smile, the mouth a little open, the corners up, the tongue */
  var mouth = function () {
    c.beginPath(); c.moveTo(42.6, 60.8);
    c.quadraticCurveTo(46.4, 63.4, 50, 61.8); c.quadraticCurveTo(53.6, 63.4, 57.4, 60.8);
    c.bezierCurveTo(56.4, 67.4, 43.6, 67.4, 42.6, 60.8); c.closePath();
  };
  c.fillStyle = '#240c0e'; mouth(); c.fill();
  c.save(); mouth(); c.clip();
  var tg = c.createRadialGradient(48.8, 65, 0.4, 50, 66, 4.4);
  tg.addColorStop(0, '#ee98a0'); tg.addColorStop(0.7, '#cc6070'); tg.addColorStop(1, '#963a48');
  c.fillStyle = tg; ptEll(c, 50, 66.6, 4.8, 2.6); c.fill();
  c.strokeStyle = 'rgba(110,26,38,.5)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(50, 64.6); c.lineTo(50, 67); c.stroke();
  ptGlow(c, 50, 62.6, 7, 1.8, '0,0,0', 0.6);
  c.restore();
  c.strokeStyle = 'rgba(8,4,2,.9)'; c.lineWidth = 0.7; mouth(); c.stroke();
  c.lineWidth = 0.45; c.beginPath();
  c.moveTo(42.6, 60.8); c.quadraticCurveTo(41.8, 60.2, 41.8, 59.2);
  c.moveTo(57.4, 60.8); c.quadraticCurveTo(58.2, 60.2, 58.2, 59.2);
  c.stroke();
  c.strokeStyle = 'rgba(214,204,186,.55)'; c.lineWidth = 0.25; c.beginPath();     // short pale whiskers
  [-1, 1].forEach(function (s) { [0, 1, 2, 3].forEach(function (k) { var y0 = 58.6 + k * 1.1; c.moveTo(50 + s * (5 + k * 0.6), y0); c.quadraticCurveTo(50 + s * (11 + k), y0 - 0.6 + k * 0.4, 50 + s * (16 + k * 1.4), y0 + 0.6 + k * 1.4); }); });
  c.stroke();
};

/* The snow monkey, as a Japanese macaque is in winter: the thick grey-
   brown coat, longest on the cheeks, framing a bare red face; the heavy
   brow with the pale lids and the close-set amber eyes deep under it; a
   flat nose, the muzzle standing forward, the mouth turned up a little
   (the owner asked for her to look glad); snow on her head and in her fur,
   and a snowball in her hands, as they make them. */
PORTRAIT.monkey = function (c, S, o) {
  o = o || {};
  var b = S.body, F = S.face, P2 = S.mark, HAND = S.paw;
  var tipL = ptLit(b[0], 0.3), deep = ptLit(b[2], -0.2);
  ptBust(c, b, { w: 40, chest: function (cc) {
    cc.save(); cc.beginPath(); cc.ellipse(50, 101, 40, 32, 0, 0, 6.2832); cc.clip();
    ptCoat(cc, 50, 96, 40, 28, 50, 66, tipL, 320, 4.4, 0.45, 0.5, 201, 1.3);
    ptCoat(cc, 50, 96, 40, 28, 50, 66, deep, 260, 4.2, 0.5, 0.5, 203, 1.3);
    cc.restore();
    if (o.chest) o.chest(cc);
  } });

  /* the arms coming in from the shoulders, the hands holding a snowball */
  var bx = 50, by = 88.4, br = 8.2;
  c.save(); ptClip(c);
  [-1, 1].forEach(function (s) {
    var A = [[50 + s * 30, 104], [50 + s * 33, 92], [50 + s * 25, 84.4], [50 + s * 13.6, 84], [50 + s * 10.6, 90.6], [50 + s * 16, 96], [50 + s * 20, 104]];
    if (o.sleeve) { o.sleeve(c, A, s); return; }            // a skin's sleeve over the arm (1.3.14)
    c.fillStyle = ptRound(c, 50 + s * 22, 92, 13, 12, [ptLit(b[0], 0.1), b[1], b[2]], 0.4, 0.5); ptCurve(c, A); c.fill();
    c.save(); ptCurve(c, A); c.clip();
    ptCoat(c, 50 + s * 22, 93, 13, 11, 50 + s * 34, 82, tipL, 120, 3.2, 0.4, 0.5, 211 + s, 0.6);
    ptCoat(c, 50 + s * 22, 93, 13, 11, 50 + s * 34, 82, deep, 100, 3, 0.45, 0.5, 213 + s, 0.6);
    ptGlow(c, 50 + s * 17, 96, 8, 6, '20,14,10', 0.3);
    c.restore();
    ptTufts(c, ptWalk(A, 0.7), b[1], 2.4, 0.6, 0.9, 215 + s, function (x, y) { return y < 90; }, 0.5);
  });
  /* the snowball: packed snow, grainy, lit from the top left (or, in a
     skin, what she holds instead: o.held, 1.3.14) */
  if (o.held) o.held(c, bx, by);
  else {
  ptShade(c, bx + 1.4, by + br + 1, br, 2, 0.3);
  var sg = c.createRadialGradient(bx - 3, by - 3.4, 0.5, bx, by, br * 1.05);
  sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.55, '#e8f1f8'); sg.addColorStop(1, '#a9bfd2');
  c.fillStyle = sg; c.beginPath(); c.arc(bx, by, br, 0, 6.2832); c.fill();
  c.save(); c.beginPath(); c.arc(bx, by, br, 0, 6.2832); c.clip();
  for (var i = 0; i < 46; i++) {
    var a = ptH(i * 2.3 + 5) * 6.2832, rr = Math.sqrt(ptH(i * 4.1 + 2)) * br, gx = bx + Math.cos(a) * rr, gy = by + Math.sin(a) * rr;
    c.fillStyle = (gx - bx) + (gy - by) > 2 ? 'rgba(110,140,170,.3)' : 'rgba(255,255,255,.85)';
    ptEll(c, gx, gy, 0.5 + ptH(i) * 0.6, 0.4 + ptH(i + 3) * 0.5, a); c.fill();
  }
  c.restore();
  c.strokeStyle = 'rgba(90,120,150,.45)'; c.lineWidth = 0.4; c.beginPath(); c.arc(bx, by, br, 0, 6.2832); c.stroke();
  }
  [-1, 1].forEach(function (s) {                   // the hands round its sides: dark skin, the fingers curled over it
    var hx = bx + s * 7.4, hy = by + 0.8;
    c.fillStyle = ptRound(c, hx, hy, 4, 5.6, [ptLit(HAND, 0.25), HAND, ptLit(HAND, -0.4)], 0.4, 0.5);
    c.beginPath(); c.moveTo(hx + s * 4, hy - 5.6);
    c.bezierCurveTo(hx - s * 0.6, hy - 6.6, hx - s * 3.2, hy - 3, hx - s * 3.4, hy + 0.4);
    c.bezierCurveTo(hx - s * 3.4, hy + 4, hx - s * 1, hy + 6.8, hx + s * 3.6, hy + 5.8);
    c.lineTo(hx + s * 5, hy); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(20,12,10,.55)'; c.lineWidth = 0.35; c.stroke();
    c.strokeStyle = 'rgba(25,15,12,.6)'; c.lineWidth = 0.35; c.beginPath();   // the gaps between the fingers
    for (var k = 0; k < 3; k++) { var fy = hy - 2.4 + k * 2.4; c.moveTo(hx - s * 3.2, fy + 0.2); c.quadraticCurveTo(hx - s * 1.4, fy - 0.3, hx + s * 0.4, fy + 0.4); }
    c.stroke();
    c.fillStyle = 'rgba(255,220,210,.22)';            // the knuckles catching the light
    for (k = 0; k < 4; k++) { ptEll(c, hx - s * 2.4, hy - 3.6 + k * 2.4, 0.9, 0.6); c.fill(); }
    c.fillStyle = ptLit(HAND, 0.15); c.beginPath(); c.ellipse(hx - s * 1.6, hy - 5.2, 2.4, 1.3, -s * 0.5, 0, 6.2832); c.fill();   // the thumb over the top
    c.strokeStyle = 'rgba(20,12,10,.5)'; c.stroke();
    ptTufts(c, [[hx + s * 4.4, hy - 4, s, -0.2], [hx + s * 4.8, hy - 1.6, s, 0], [hx + s * 4.8, hy + 1, s, 0.1], [hx + s * 4.4, hy + 3.6, s, 0.3]], b[1], 2.4, 0.7, 1, 221 + s, null, 0.2);
  });
  c.restore();

  /* the head in its hood of long fur, longest over the cheeks */
  var H = ptSym([[50, 19.6], [58, 20.4], [66, 23.6], [72.6, 29.6], [76.6, 37.6], [78.8, 46], [80, 54], [77, 61.6], [70.4, 67.6], [61.4, 72], [50, 73.6]]);
  var head = function () { ptCurve(c, H); };
  c.fillStyle = ptRound(c, 50, 44, 29, 28, [ptLit(b[0], 0.1), b[1], b[2]]); head(); c.fill();
  c.save(); head(); c.clip();
  ptGlow(c, 50, 58, 26, 14, ptHex(P2), 0.55);
  ptCoat(c, 50, 46, 30, 28, 50, 48, tipL, 380, 3.4, 0.4, 0.5, 231, 0.35);
  ptCoat(c, 50, 46, 30, 28, 50, 48, deep, 300, 3.2, 0.45, 0.5, 233, 0.35);
  ptCoat(c, 50, 30, 18, 8, 50, 40, '#d8c8a4', 90, 2.6, 0.4, 0.5, 235, 0.2);
  c.restore();
  ptFinish(c, head, 50, 46, 29, 27, ptOutlineCol(b[2]), { ao: 0.18, rim: 0.3, lw: 0.5 });
  /* the ears, small and bare, just showing through the fur */
  [-1, 1].forEach(function (s) {
    var ex = 50 + s * 27.4, ey = 45.6;
    c.fillStyle = ptRound(c, ex, ey, 3.8, 5, [ptMix(F, '#c8a8a0', 0.5), ptMix(F, '#8a6a64', 0.5), ptMix(F, '#4a3430', 0.5)], 0.3, 0.4);
    ptEll(c, ex, ey, 3.6, 4.8, s * 0.25); c.fill();
    c.strokeStyle = 'rgba(60,30,28,.5)'; c.lineWidth = 0.4; c.stroke();
    c.strokeStyle = 'rgba(60,30,28,.45)'; c.lineWidth = 0.45; c.beginPath(); c.ellipse(ex + s * 0.4, ey + 0.4, 1.8, 2.8, s * 0.25, -1.2, 2.2); c.stroke();
  });
  var HW = ptWalk(H, 0.6);
  ptTufts(c, HW, b[2], 3.6, 0.8, 0.8, 241, function (x, y) { return y > 26; }, 0.7);
  ptTufts(c, HW, b[1], 3.2, 0.75, 1, 243, function (x, y) { return y > 24; }, 0.7);
  ptTufts(c, HW, tipL, 2.6, 0.5, 0.7, 245, function (x, y) { return y > 24; }, 0.7);
  ptTufts(c, HW, ptMix(P2, b[0], 0.5), 3.2, 0.6, 0.8, 247, function (x, y) { return y > 50; }, 0.9);

  /* the face, bare: red skin, lit from the top left */
  var FC = ptSym([[50, 34.2], [55.2, 32.2], [61.4, 33.4], [65.6, 37.6], [67, 43.4], [66.2, 49.6], [63.6, 55.6], [60.2, 61.2], [56.2, 65.6], [50, 67.6]]);
  var face = function () { ptCurve(c, FC); };
  var fg = c.createRadialGradient(45, 42, 1, 50, 50, 21);
  fg.addColorStop(0, ptLit(F, 0.34)); fg.addColorStop(0.55, F); fg.addColorStop(1, ptLit(F, -0.3));
  c.fillStyle = fg; face(); c.fill();
  c.save(); face(); c.clip();
  c.fillStyle = 'rgba(90,20,24,.09)';                 // the skin's grain
  for (i = 0; i < 140; i++) { ptEll(c, 33 + ptH(i * 1.9 + 3) * 34, 32 + ptH(i * 3.7 + 1) * 36, 0.35, 0.3); c.fill(); }
  ptGlow(c, 50, 37.6, 14, 3.6, '255,230,225', 0.35);     // the brow, standing out
  [-1, 1].forEach(function (s) {
    ptGlow(c, 50 + s * 5.4, 44.6, 5.6, 3.6, '80,14,20', 0.42);   // the eyes deep under it
    ptGlow(c, 50 + s * 9.6, 51.4, 5, 4, '255,200,195', 0.3);     // the cheeks
    ptGlow(c, 50 + s * 9, 59, 3, 6, '80,14,20', 0.28, s * 0.3);  // the muzzle's sides in shade
  });
  ptGlow(c, 48.4, 56.4, 6.4, 3.6, '255,226,220', 0.32);  // the muzzle, standing forward
  ptGlow(c, 50, 64.4, 6, 2.4, '80,14,20', 0.3);
  /* fine lines: the folds under the eyes, and the brow's crease */
  c.strokeStyle = 'rgba(110,24,30,.35)'; c.lineWidth = 0.3; c.beginPath();
  [-1, 1].forEach(function (s) {
    c.moveTo(50 + s * 2.8, 48.2); c.quadraticCurveTo(50 + s * 6, 49.8, 50 + s * 9.4, 48);
    c.moveTo(50 + s * 4, 49.8); c.quadraticCurveTo(50 + s * 7, 51.4, 50 + s * 10.4, 50);
    c.moveTo(50 + s * 10.2, 52.6); c.quadraticCurveTo(50 + s * 9.6, 57, 50 + s * 7, 60.6);
  });
  c.moveTo(44, 36.4); c.quadraticCurveTo(50, 35.2, 56, 36.4);
  c.stroke();
  c.restore();
  /* the hood's fur lies over the edge of the face */
  var FW = ptWalk(FC, 0.5).map(function (p) { return [p[0], p[1], -p[2], -p[3]]; });
  ptTufts(c, FW, b[1], 2, 0.5, 0.9, 251, function (x, y) { return y < 62; }, 0.3);
  ptTufts(c, FW, tipL, 1.6, 0.35, 0.8, 253, function (x, y) { return y < 62; }, 0.3);
  ptTufts(c, FW, ptMix(P2, b[1], 0.5), 1.8, 0.4, 0.7, 255, function (x, y) { return y >= 56; }, 0.5);
  c.strokeStyle = 'rgba(70,30,26,.3)'; c.lineWidth = 0.5; face(); c.stroke();

  /* the eyes: the pale lids over them, the amber of the iris */
  [-1, 1].forEach(function (s) { ptGlow(c, 50 + s * 5.4, 42.8, 3.2, 1.5, '250,222,212', 0.85); });
  ptEyes(c, 50, 44.8, 5.4, 3, { iris: o.iris || '#a8742e', small: true });
  [-1, 1].forEach(function (s) {                    // her cheeks up under the eyes: they smile
    var x = 50 + s * 5.4, y = 44.8;
    var lid = function () { c.beginPath(); c.moveTo(x - 3.2, y + 1.8); c.quadraticCurveTo(x, y + 0.1, x + 3.2, y + 1.8); c.quadraticCurveTo(x, y + 3.6, x - 3.2, y + 1.8); c.closePath(); };
    c.fillStyle = ptLit(F, -0.14); lid(); c.fill();
    c.strokeStyle = ptLit(F, -0.6); c.lineWidth = 0.45; c.beginPath(); c.moveTo(x - 2.6, y + 1.4); c.quadraticCurveTo(x, y + 0.3, x + 2.6, y + 1.4); c.stroke();
  });
  c.strokeStyle = 'rgba(90,18,24,.55)'; c.lineWidth = 0.5; c.beginPath();
  [-1, 1].forEach(function (s) { c.moveTo(50 + s * 2.8, 43.3); c.quadraticCurveTo(50 + s * 5.4, 41.6, 50 + s * 8, 43.4); });
  c.stroke();
  /* the nose, flat: the bridge, the two nostrils */
  ptGlow(c, 50, 48.6, 1.6, 3.4, '255,230,225', 0.3);
  c.fillStyle = ptLit(F, -0.5);
  [-1, 1].forEach(function (s) { c.beginPath(); c.ellipse(50 + s * 1.45, 53, 1.05, 0.62, s * 0.45, 0, 6.2832); c.fill(); });
  ptGlow(c, 50, 51.6, 3, 1.2, '255,236,230', 0.35);
  /* the mouth open in a smile, the corners turned up, the tongue; the
     lower lip, the chin */
  var mouth = function () {
    c.beginPath(); c.moveTo(43.6, 58.4);
    c.quadraticCurveTo(47, 60.2, 50, 59.6); c.quadraticCurveTo(53, 60.2, 56.4, 58.4);
    c.bezierCurveTo(55.4, 64.4, 44.6, 64.4, 43.6, 58.4); c.closePath();
  };
  c.fillStyle = '#4a1418'; mouth(); c.fill();
  c.save(); mouth(); c.clip();
  var tg = c.createRadialGradient(49, 62, 0.3, 50, 63, 4);
  tg.addColorStop(0, '#f6a6ac'); tg.addColorStop(0.7, '#de7480'); tg.addColorStop(1, '#a84452');
  c.fillStyle = tg; ptEll(c, 50, 63.2, 4.2, 2.2); c.fill();
  ptGlow(c, 50, 60, 6, 1.4, '0,0,0', 0.5);
  c.restore();
  c.strokeStyle = ptLit(F, -0.55); c.lineWidth = 0.6; c.lineCap = 'round'; mouth(); c.stroke();
  c.strokeStyle = 'rgba(110,24,30,.4)'; c.lineWidth = 0.35; c.beginPath();
  c.moveTo(43.8, 58.4); c.quadraticCurveTo(43.8, 59.6, 44.6, 60);
  c.moveTo(56.2, 58.4); c.quadraticCurveTo(56.2, 59.6, 55.4, 60);
  c.moveTo(50, 53.8); c.lineTo(50, 56.4);
  c.stroke();
  ptGlow(c, 50, 64.8, 3.6, 1, '255,220,214', 0.35);
  c.strokeStyle = 'rgba(220,210,196,.6)'; c.lineWidth = 0.3; c.beginPath();      // a few pale hairs on the chin
  for (i = 0; i < 9; i++) { var hx2 = 46.6 + i * 0.85; c.moveTo(hx2, 65.4); c.quadraticCurveTo(hx2 + 0.2, 66.8, hx2 + (hx2 - 50) * 0.15, 68.2); }
  c.stroke();

  /* the snow: a lump of it settled on her head, the fur showing through
     its edge, and a little more caught on her shoulders (none in a skin
     that puts something on her head: o.noSnow) */
  if (o.noSnow) return;
  var lumps = [[50, 21.4, 9.4, 3.6], [43.4, 22.6, 4.6, 2.6], [56.6, 22.2, 5, 2.8], [47, 19.8, 4.6, 2.4], [53.6, 20, 3.8, 2.2],
    [32.4, 76.6, 4, 1.6], [29.6, 78, 2.4, 1.2], [68.6, 76.4, 3.4, 1.5]];
  ptShade(c, 51, 24.4, 11, 2, 0.3);
  lumps.forEach(function (L, i) {
    var g = c.createRadialGradient(L[0] - L[2] * 0.3, L[1] - L[3] * 0.6, 0.2, L[0], L[1], L[2]);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#eaf3fa'); g.addColorStop(1, '#a8bfd3');
    c.fillStyle = g; ptEll(c, L[0], L[1], L[2], L[3], (ptH(i) - 0.5) * 0.3); c.fill();
  });
  ptTufts(c, ptWalk([[39, 23.4], [44, 25.2], [50, 25.4], [56, 25], [61, 23.4]], 0.7, true).map(function (p) { return [p[0], p[1], 0, -1]; }), b[1], 1.6, 0.4, 0.8, 261, null, 0);
  c.fillStyle = 'rgba(255,255,255,.9)'; ptEll(c, 46.4, 19.2, 3, 0.9, -0.15); c.fill();
  for (i = 0; i < 12; i++) {                         // a few flakes, on the fur that faces up
    var fx = 26 + ptH(i * 7.3 + 1) * 48, fy = 26 + ptH(i * 3.9 + 4) * 22;
    if (Math.abs(fx - 50) < 18 || Math.hypot(fx - 50, fy - 46) > 30) continue;
    var r = 0.4 + ptH(i * 2.1) * 0.45;
    c.fillStyle = 'rgba(80,100,130,.25)'; ptEll(c, fx + 0.25, fy + 0.3, r, r * 0.8); c.fill();
    c.fillStyle = '#ffffff'; ptEll(c, fx, fy, r, r * 0.8); c.fill();
  }
};
/* '#rrggbb' as 'r,g,b', for ptGlow */
function ptHex(h) { var v = parseInt(h.slice(1), 16); return ((v >> 16) & 255) + ',' + ((v >> 8) & 255) + ',' + (v & 255); }

/* The raven, as Corvus corax is, his head turned a little, as the orca's
   is, so his bill shows: long, deep and heavy, the ridge of it arched to
   the hooked tip, its root hidden under the bristles that lie forward over
   it; the flat crown; the dark brown eye; the shaggy beard of pointed
   feathers at his throat; black all over, with a gloss of blue and violet
   where the light lies; the feathers of his back and wings in rows. */
PORTRAIT.raven = function (c, S, o) {
  o = o || {};
  var b = S.body, SH = S.sheen, BL = S.nose, M = S.mark;
  var hiF = ptLit(b[0], 0.25);
  /* the body as a bird's sits (the owner: not just one circle): the
     wings folded down his sides, each bending out at the shoulder, small
     feathers in rows over the top of it and the long flight feathers
     below; between them, in front, the rounded breast */
  c.save(); ptClip(c);
  ptShade(c, 52, 104, 40, 14, 0.25);
  [-1, 1].forEach(function (s) {
    var X = function (d) { return 50 + s * d; };
    var Wg = [[X(12), 68], [X(21), 64.4], [X(28.8), 67], [X(33.4), 73.6], [X(36), 83.4], [X(36), 95], [X(33), 106], [X(22), 109], [X(19.4), 98], [X(19.6), 86], [X(16.6), 76]];
    var wing = function () { ptCurve(c, Wg); };
    c.fillStyle = ptRound(c, X(24), 82, 16, 24, [ptLit(b[1], s < 0 ? 0.12 : 0.02), b[2], ptLit(b[2], -0.3)], 0.4, 0.5); wing(); c.fill();
    c.save(); wing(); c.clip();
    /* the long flight feathers, from under the coverts down past the
       edge of the picture, the outer ones lying over the inner */
    for (var k = 0; k < 6; k++) {
      var fx = X(20.4 + k * 2.9), fy = 79 + k * 0.8, fl = 28, fw = 2.3;
      var fg = c.createLinearGradient(fx, fy, fx + s * fw, fy + fl);
      fg.addColorStop(0, ptLit(b[1], 0.04)); fg.addColorStop(1, ptLit(b[2], -0.2));
      c.fillStyle = fg; c.beginPath(); c.moveTo(fx - fw, fy);
      c.quadraticCurveTo(fx - fw * 1.1 + s * 0.6, fy + fl * 0.6, fx + s * 1.6, fy + fl); c.quadraticCurveTo(fx + fw * 1.1 + s * 1.4, fy + fl * 0.6, fx + fw, fy); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 0.3; c.stroke();
      c.strokeStyle = SH; c.globalAlpha = 0.45 + k * 0.06; c.lineWidth = 0.35; c.beginPath();
      c.moveTo(fx + s * fw * 0.8, fy + 1); c.quadraticCurveTo(fx + s * (fw + 0.6), fy + fl * 0.5, fx + s * 2.4, fy + fl); c.stroke(); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 0.25; c.beginPath(); c.moveTo(fx, fy + 1); c.quadraticCurveTo(fx + s * 0.4, fy + fl * 0.5, fx + s * 1.4, fy + fl); c.stroke();
    }
    /* the coverts: small rounded feathers in rows over the shoulder, the
       upper rows lying over the lower */
    for (var r = 2; r >= 0; r--) {
      var ry = 68 + r * 4.4, n = 4;
      for (var i = 0; i < n; i++) {
        var cx = X(19 + i * 4.2 + (r % 2) * 1.8 + r * 0.8), cy = ry + i * 0.5;
        var cw = 2.5 + r * 0.4, ch = 3.4 + r * 0.8;
        var cg = c.createLinearGradient(cx - cw, cy - ch, cx + cw, cy + ch);
        cg.addColorStop(0, ptLit(b[1], 0.1)); cg.addColorStop(1, ptLit(b[2], -0.12));
        c.fillStyle = cg; c.beginPath(); c.moveTo(cx - cw, cy - ch);
        c.lineTo(cx - cw, cy); c.quadraticCurveTo(cx - cw * 0.9, cy + ch * 0.9, cx, cy + ch); c.quadraticCurveTo(cx + cw * 0.9, cy + ch * 0.9, cx + cw, cy);
        c.lineTo(cx + cw, cy - ch); c.closePath(); c.fill();
        c.strokeStyle = SH; c.globalAlpha = 0.55; c.lineWidth = 0.3; c.beginPath();
        c.moveTo(cx - cw * 0.95, cy + 0.2); c.quadraticCurveTo(cx - cw * 0.8, cy + ch * 0.85, cx, cy + ch * 0.95); c.stroke(); c.globalAlpha = 1;
      }
    }
    ptGlow(c, X(26), 70, 9, 4, '170,186,250', s < 0 ? 0.25 : 0.12);   // the light on the bend of the wing
    c.restore();
    ptFinish(c, wing, X(24), 84, 16, 22, ptOutlineCol(b[2]), { ao: 0.25, rim: 0.001, lw: 0.55 });
    if (s < 0) {                                     // the sky's light along the outer edge only
      c.save(); wing(); c.clip();
      c.strokeStyle = 'rgba(225,245,255,.28)'; c.lineWidth = 1.4; c.beginPath();
      c.moveTo(X(21), 65.6); c.quadraticCurveTo(X(31), 66.6, X(34.4), 76); c.quadraticCurveTo(X(36.4), 86, X(35.4), 98); c.stroke();
      c.restore();
    }
  });
  /* the breast, rounded, standing in front of the folded wings */
  var BR = [[50, 68.4], [58.2, 69.6], [64.6, 74], [68.8, 81], [70.4, 89.4], [69, 98.4], [63.4, 106], [36.6, 106], [31, 98.4], [29.6, 89.4], [31.2, 81], [35.4, 74], [41.8, 69.6]];
  var breast = function () { ptCurve(c, BR); };
  c.fillStyle = ptRound(c, 48, 86, 19, 20, [ptLit(b[0], 0.08), b[1], b[2]], 0.35, 0.5); breast(); c.fill();
  c.save(); breast(); c.clip();
  for (var r2 = 0; r2 < 7; r2++) {                 // soft breast feathers, their tips just showing
    var y2 = 76 + r2 * 4.2;
    for (var x2 = 34 + (r2 % 2) * 2.4; x2 < 67; x2 += 4.8) {
      if (ptH(x2 * 1.3 + r2) < 0.3) continue;
      c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 0.35; c.beginPath();
      c.moveTo(x2 - 2.2, y2); c.quadraticCurveTo(x2, y2 + 2.6, x2 + 2.2, y2); c.stroke();
      c.strokeStyle = SH; c.globalAlpha = 0.35; c.lineWidth = 0.3; c.beginPath();
      c.moveTo(x2 - 2, y2 - 0.5); c.quadraticCurveTo(x2 - 0.6, y2 + 1.6, x2 + 0.8, y2 + 1.4); c.stroke(); c.globalAlpha = 1;
    }
  }
  ptCoat(c, 50, 88, 18, 20, 50, 60, hiF, 160, 1.8, 0.3, 0.35, 311, 0.6);
  var gl = c.createLinearGradient(32, 72, 56, 100);
  gl.addColorStop(0, SH); gl.addColorStop(0.55, 'rgba(0,0,0,0)');
  c.fillStyle = gl; c.fillRect(30, 66, 40, 42);
  ptGlow(c, 63, 92, 8, 14, '0,0,0', 0.35);
  ptGlow(c, 42, 80, 9, 7, '170,186,250', 0.12);
  if (o.chest) o.chest(c);
  c.restore();
  ptFinish(c, breast, 50, 86, 18, 22, 'rgba(4,6,10,.55)', { ao: 0.22, rim: 0.001, lw: 0.4 });
  c.restore();

  /* the head and the neck, turned toward the left */
  var H = [[40.4, 35.6], [42.8, 31.4], [47.4, 27.8], [53.4, 26.2], [60.4, 26.6], [66.4, 29.4], [70.6, 34.4], [72.6, 41], [72.6, 48.4], [74.4, 56], [76.6, 63.4], [74, 70.6], [64, 75], [50, 75.6], [40, 72], [35.4, 64], [35.8, 56.6], [38.4, 50]];
  var head = function () { ptCurve(c, H); };
    c.fillStyle = ptRound(c, 52, 44, 22, 26, [ptLit(b[0], 0.1), b[1], b[2]], 0.3, 0.6); head(); c.fill();
  c.save(); head(); c.clip();
  /* the gloss: blue over the crown, violet down the nape */
  var g1 = c.createRadialGradient(52, 30, 1, 52, 32, 16);
  g1.addColorStop(0, SH); g1.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g1; ptEll(c, 52, 31, 18, 8, -0.1); c.fill();
  ptGlow(c, 68, 50, 5, 16, '150,110,210', 0.25);
  /* small feathers over all, lying back from the bill */
  ptCoat(c, 55, 50, 26, 38, 34, 42, hiF, 420, 1.9, 0.35, 0.45, 301, 0.3);
  ptCoat(c, 55, 50, 26, 38, 34, 42, ptLit(b[2], -0.4), 340, 1.7, 0.4, 0.5, 303, 0.3);
  ptGlow(c, 66, 80, 16, 8, '0,0,0', 0.3);
  var g2 = c.createLinearGradient(24, 60, 50, 86); g2.addColorStop(0, SH); g2.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g2; c.globalAlpha = 0.5; ptEll(c, 36, 76, 14, 9, -0.5); c.fill(); c.globalAlpha = 1;
  ptCoat(c, 55, 32, 14, 6, 34, 42, 'rgba(170,186,250,1)', 70, 1.6, 0.3, 0.45, 305, 0);
  c.restore();
  ptFinish(c, head, 54, 44, 20, 28, ptOutlineCol(b[2]), { ao: 0.25, rim: 0.32, lw: 0.6 });
  
  /* the beard: long pointed feathers hanging shaggy from the throat,
     standing out in front of it; the lower rows first, each row above
     lying over the roots of the one below */
  for (var r = 4; r >= 0; r--) {
    var ry = 47.6 + r * 4.6, x0 = 39 - r * 1.6, x1 = 60 - r * 0.6, nf = 13 - r;
    for (var i = 0; i < nf; i++) {
      var t = nf > 1 ? i / (nf - 1) : 0, hx = x0 + (x1 - x0) * t + (ptH(i * 3.1 + r) - 0.5) * 1.4, hy = ry + ptH(i * 1.7 + r) * 1.6 + t * 1.6;
      var len = 5.4 + ptH(i * 2.9 + r * 5) * 4.6 - t * 1.6 + r * 0.5, w = 1.3 + ptH(i * 4.4 + r) * 0.8;
      var dx = -0.46 - (1 - t) * 0.2 + t * 0.3, dy = 0.88, tx = hx + dx * len, ty = hy + dy * len;
      c.fillStyle = (i + r) % 3 === 0 ? ptLit(b[1], 0.14) : (i + r) % 3 === 1 ? ptLit(b[2], -0.1) : b[1];
      c.beginPath(); c.moveTo(hx - w, hy - 1); c.quadraticCurveTo(hx - w * 0.8 + dx * len * 0.5, hy + len * 0.5, tx, ty);
      c.quadraticCurveTo(hx + w * 0.8 + dx * len * 0.5, hy + len * 0.5, hx + w, hy - 1); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 0.25; c.stroke();
      c.strokeStyle = (i + r) % 2 ? SH : 'rgba(110,190,200,.25)'; c.lineWidth = 0.3; c.beginPath();
      c.moveTo(hx - w * 0.3, hy); c.quadraticCurveTo(hx - w * 0.3 + dx * len * 0.5, hy + len * 0.5, tx + 0.2, ty - 0.6); c.stroke();
    }
  }

  /* the bill: the upper half arched to its hook, the lower under it */
  var up = function () {
    c.beginPath(); c.moveTo(41.4, 35.4);
    c.bezierCurveTo(34, 35, 26.4, 37, 20.6, 41.4); c.quadraticCurveTo(16.4, 44.6, 15.8, 48.6); c.quadraticCurveTo(15.9, 50.2, 17, 50.2);
    c.quadraticCurveTo(18, 48.6, 20.6, 48.2); c.bezierCurveTo(26, 47.2, 33, 46.4, 39.6, 46.6); c.lineTo(41.4, 44); c.closePath();
  };
  var lo = function () {
    c.beginPath(); c.moveTo(39.6, 46.2);
    c.bezierCurveTo(33, 46, 26, 47, 20.6, 48.2); c.quadraticCurveTo(19.4, 48.8, 19.8, 49.6);
    c.bezierCurveTo(25, 50.6, 31, 51.2, 36, 50.4); c.quadraticCurveTo(38.4, 50, 40, 48.8); c.closePath();
  };
  c.fillStyle = 'rgba(10,16,34,.28)'; c.save(); c.translate(0.8, 1.6); up(); c.fill(); lo(); c.fill(); c.restore();
  var lg = c.createLinearGradient(0, 47, 0, 51);
  lg.addColorStop(0, ptLit(BL, -0.3)); lg.addColorStop(0.7, BL); lg.addColorStop(1, ptLit(BL, 0.15));
  c.fillStyle = lg; lo(); c.fill();
  var ug = c.createLinearGradient(0, 35, 0, 47);
  ug.addColorStop(0, ptLit(BL, 0.35)); ug.addColorStop(0.3, ptLit(BL, 0.1)); ug.addColorStop(0.75, BL); ug.addColorStop(1, ptLit(BL, -0.5));
  c.fillStyle = ug; up(); c.fill();
  c.strokeStyle = 'rgba(200,210,235,.55)'; c.lineWidth = 0.6; c.beginPath();    // the light along the ridge
  c.moveTo(37, 36); c.bezierCurveTo(31, 36.4, 25.4, 38.4, 21, 41.8); c.stroke();
  c.strokeStyle = 'rgba(200,210,235,.25)'; c.lineWidth = 1.4; c.beginPath();
  c.moveTo(35, 37.6); c.bezierCurveTo(30, 38, 26, 39.6, 22.6, 42.4); c.stroke();
  c.strokeStyle = '#000000'; c.lineWidth = 0.55; c.beginPath();                    // where the halves meet
  c.moveTo(39.8, 46.4); c.bezierCurveTo(33, 46.2, 26, 47, 20.6, 48.2); c.quadraticCurveTo(18.4, 48.8, 17, 50.1); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 0.3; c.beginPath();
  c.moveTo(38.6, 45.6); c.bezierCurveTo(32, 45.4, 26, 46.2, 21.6, 47.2); c.stroke();
  c.strokeStyle = ptOutlineCol(b[2]); c.lineWidth = 0.5; up(); c.stroke(); lo(); c.stroke();
  /* the bristles over the root of the bill, lying forward along it */
  c.lineCap = 'round';
  for (var k = 0; k < 2; k++) {
    c.strokeStyle = k ? SH : b[1]; c.lineWidth = k ? 0.3 : 0.55; c.globalAlpha = k ? 1 : 0.95; c.beginPath();
    for (i = 0; i < 34; i++) {
      var sy = 34.6 + ptH(i * 2.3 + k) * 10.4, sx = 41.6 + ptH(i * 1.1 + k * 3) * 2.4, l2 = 5 + ptH(i * 3.7) * 5 - Math.abs(sy - 39) * 0.3;
      c.moveTo(sx, sy); c.quadraticCurveTo(sx - l2 * 0.5, sy - 0.6 + (sy - 40) * 0.1, sx - l2, sy + 0.6 + (sy - 38) * 0.18);
    }
    c.stroke();
  }
  c.globalAlpha = 1;
  /* the eye: dark brown, a ring of tiny feathers round it */
  ptGlow(c, 52.8, 38, 4.6, 4, '0,0,0', 0.4);
  c.fillStyle = '#060608'; c.beginPath(); c.arc(52.8, 38, 2.9, 0, 6.2832); c.fill();
  var eg = c.createRadialGradient(52.4, 38.4, 0.2, 52.8, 38, 2.4);
  eg.addColorStop(0, '#6a4630'); eg.addColorStop(0.7, o.iris || '#3c2418'); eg.addColorStop(1, '#120a06');
  c.fillStyle = eg; c.beginPath(); c.arc(52.8, 38, 2.4, 0, 6.2832); c.fill();
  c.fillStyle = '#030303'; c.beginPath(); c.arc(52.7, 38.1, 1.2, 0, 6.2832); c.fill();
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(52.8, 36.8, 2.6, 1.3, 0, 3.14, 6.28); c.fill();
  c.fillStyle = '#ffffff'; ptEll(c, 52, 37.1, 0.75, 0.6); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; ptEll(c, 53.8, 39.2, 0.45, 0.3); c.fill();
  c.strokeStyle = 'rgba(150,165,220,.35)'; c.lineWidth = 0.3; c.beginPath(); c.arc(52.8, 38, 3.3, 0, 6.2832); c.stroke();
  /* glad (the owner, 2 Dec 2026): a bird has no lips to smile with, so
     the feathers under his eye rise, and the corner of his bill turns up */
  var lid = function () { c.beginPath(); c.moveTo(49, 39.2); c.quadraticCurveTo(52.8, 35.8, 56.6, 39.2); c.quadraticCurveTo(52.8, 42.8, 49, 39.2); c.closePath(); };
  c.fillStyle = b[1]; lid(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(49.6, 38.9); c.quadraticCurveTo(52.8, 36.3, 56, 38.9); c.stroke();
  c.strokeStyle = 'rgba(170,186,250,.6)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(50, 40.2); c.quadraticCurveTo(52.8, 38.2, 55.6, 40.2); c.stroke();
  ptGlow(c, 45.4, 43, 4, 2.4, '170,186,250', 0.45);     // the cheek, pushed up
  c.strokeStyle = 'rgba(0,0,0,.95)'; c.lineWidth = 1; c.beginPath();
  c.moveTo(24, 47.8); c.bezierCurveTo(32, 47.4, 39.6, 47.4, 44.2, 43.2); c.stroke();
  c.strokeStyle = 'rgba(205,215,240,.7)'; c.lineWidth = 0.55; c.beginPath();
  c.moveTo(24.4, 48.9); c.bezierCurveTo(32, 48.5, 40.2, 48.5, 44.9, 44); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(44.2, 43.2); c.quadraticCurveTo(44.8, 42.4, 44.6, 41.6); c.stroke();
};

/* The polar bear, drawn as a cartoon (the owner, 2 Dec 2026, from a
   picture he liked; our own drawing in that manner, not a copy): a big
   round white head with a fluffy edge, round ears dark inside, big blue
   eyes in soft grey hollows under thick grey brows, a broad white muzzle
   running up between the eyes to the brow, a big soft grey nose, and a
   small open smile. Inked in soft slate, shaded in the blue-grey of snow
   in shadow. */
PORTRAIT.bear = function (c, S, o) {
  o = o || {};
  var b = S.body, INK = '#4b5262', SH = '150,166,194', DK = '#5d606c';
  function inked(path, fill, lw, col) {
    c.fillStyle = fill; path(); c.fill();
    c.strokeStyle = col || INK; c.lineWidth = lw || 1.1; c.lineJoin = 'round'; path(); c.stroke();
  }
  /* fur sticking out of an edge in little points: P along the edge, n its
     outward normal, each point a short inked spike */
  /* soft tufts of fur on an edge: at each point (x, y) along its outward
     normal (nx, ny), a wide-based lock with a rounded point swept down */
  function tuftPath(pts, len) {
    pts.forEach(function (q) {
      var x = q[0], y = q[1], nx = q[2], ny = q[3], tx = -ny, ty = nx, L = len * (q[4] || 1), w = 3.4;
      c.moveTo(x + tx * w - nx * 2, y + ty * w - ny * 2);
      c.quadraticCurveTo(x + nx * L * 0.7 + tx * w * 0.5, y + ny * L * 0.7 + ty * w * 0.5, x + nx * L, y + ny * L + 0.6);
      c.quadraticCurveTo(x + nx * L * 0.35 - tx * w * 0.5, y + ny * L * 0.35 - ty * w * 0.5, x - tx * w - nx * 2, y - ty * w - ny * 2);
      c.closePath();
    });
  }
  /* a shape and its tufts filled as one, inked only round the outside of
     them all (the ink laid twice as wide first, then the fill over it) */
  function fluffy(shape, pts, len, fill, lw) {
    var all = function () { c.beginPath(); shape(); tuftPath(pts, len); };
    c.strokeStyle = INK; c.lineWidth = lw * 2; c.lineJoin = 'round'; all(); c.stroke();
    c.fillStyle = fill;                                       // apart, or their windings cancel where they meet
    c.beginPath(); tuftPath(pts, len); c.fill();
    c.beginPath(); shape(); c.fill();
  }
  /* the neck and shoulders: white fur, fluffy along its edge */
  c.save(); ptClip(c);
  var NP = [];
  for (var nk = 0; nk < 11; nk++) { var na = Math.PI + 0.3 + nk / 10 * (Math.PI - 0.6); NP.push([50 + Math.cos(na) * 40, 101 + Math.sin(na) * 31, Math.cos(na - 0.25), Math.sin(na - 0.25) * 0.9, 0.9]); }
  fluffy(function () { c.ellipse(50, 101, 40, 31, 0, 0, 6.2832); }, NP, 4.4, ptRound(c, 46, 86, 40, 26, ['#ffffff', b[0], b[1]], 0.38, 0.5), 1.1);
  c.beginPath(); c.ellipse(50, 101, 40, 31, 0, 0, 6.2832); c.clip();
  ptGlow(c, 50, 74, 22, 8, SH, 0.55);                       // the shade under the head
  ptGlow(c, 76, 94, 14, 16, SH, 0.4);
  c.strokeStyle = 'rgba(120,134,160,.45)'; c.lineWidth = 0.7; c.lineCap = 'round'; c.beginPath();   // a few strokes of its fur
  [[30, 84, -1], [37, 88, -1], [63, 88, 1], [70, 84, 1], [24, 92, -1], [76, 92, 1]].forEach(function (q) { c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[0] + q[2] * 0.8, q[1] + 2.4, q[0] + q[2] * 0.3, q[1] + 4.8); });
  c.stroke();
  if (o.chest) o.chest(c);
  c.restore();

  /* the ears: round, fluffy, grey inside */
  [-1, 1].forEach(function (s) {
    var ex = 50 + s * 22.6, ey = 20.4;
    inked(function () { c.beginPath(); c.arc(ex, ey, 9.4, 0, 6.2832); }, ptRound(c, ex, ey, 9.4, 9.4, ['#ffffff', b[0], b[1]], 0.4, 0.4), 1.1);
    var ig = c.createRadialGradient(ex + s * 0.6, ey + 1.2, 0.5, ex + s * 0.8, ey + 1.4, 6);
    ig.addColorStop(0, '#6d717e'); ig.addColorStop(1, '#4c4f5a');
    c.fillStyle = ig; c.beginPath(); c.ellipse(ex + s * 0.9, ey + 1.4, 5.6, 5.4, 0, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.7; c.lineCap = 'round'; c.beginPath();   // the white hairs over its rim
    for (var k = 0; k < 5; k++) { var a = -2.6 + k * 0.32 * s + (s < 0 ? 0 : 1.9), hx = ex + Math.cos(a) * 5.4, hy = ey + Math.sin(a) * 5.4; c.moveTo(hx, hy); c.lineTo(hx + Math.cos(a) * 1.8, hy + Math.sin(a) * 1.8); }
    c.stroke();
  });

  /* the head: round and broad across the cheeks, its fur sticking out
     at the cheeks and a tuft on top */
  var H = ptSym([[50, 13], [58.4, 13.6], [65.8, 16.4], [71.6, 21], [75.4, 27.2], [77.4, 34.4], [78, 42], [77.4, 49.4], [75.6, 55.8], [72.4, 61.4], [67.6, 66.2], [61.6, 70], [55.6, 72.2], [50, 72.8]]);
  var head = function () { ptCurve(c, H); };
  var tufts = [];
  [-1, 1].forEach(function (s) {
    [[77.6, 44, 0.9, 0.44, 0.9], [76.6, 51, 0.84, 0.54, 1.1], [74.2, 57.6, 0.72, 0.7, 1], [70.4, 63, 0.6, 0.8, 0.8]].forEach(function (q) {
      tufts.push([50 + (q[0] - 50) * s, q[1], q[2] * s, q[3], q[4]]);
    });
  });
  tufts.push([50.6, 13.4, 0.2, -1, 0.8], [47.6, 13.8, -0.35, -0.94, 0.55]);   // and a little tuft on top
  var headFill = ptRound(c, 47, 34, 30, 32, ['#ffffff', b[0], b[1]], 0.36, 0.42);
  fluffy(function () {                                      // the head's curve, as ptCurve draws it, in the same path
    var n = H.length; c.moveTo(H[0][0], H[0][1]);
    for (var i = 0; i < n; i++) { var p0 = H[(i - 1 + n) % n], p1 = H[i], p2 = H[(i + 1) % n], p3 = H[(i + 2) % n];
      c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]); }
    c.closePath();
  }, tufts, 5, headFill, 1.2);
  c.save(); head(); c.clip();
  ptGlow(c, 74, 52, 9, 18, SH, 0.45);                        // the shade down the right side
  ptGlow(c, 26, 52, 7, 16, SH, 0.22);
  ptGlow(c, 50, 70, 20, 5, SH, 0.35);                        // and under the jaw
  [-1, 1].forEach(function (s) { ptGlow(c, 50 + s * 13, 40, 9, 8.6, '206,214,228', 0.75); });   // the soft grey hollows round the eyes
  c.restore();
  /* a few strokes of fur on the forehead */
  c.strokeStyle = 'rgba(120,134,160,.55)'; c.lineWidth = 0.6; c.lineCap = 'round'; c.beginPath();
  [[46, 19, -1], [50, 18, 0], [54, 19, 1], [42.6, 22.6, -1], [57.4, 22.6, 1]].forEach(function (q) { c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[0] + q[2] * 0.6, q[1] + 1.6, q[0] + q[2] * 0.2, q[1] + 3.2); });
  c.stroke();

  /* the brows: soft grey arcs, easy, not lifted in surprise */
  [-1, 1].forEach(function (s) {
    var x = 50 + s * 13.2, y = 31.4;
    var brow = function () { c.beginPath(); c.moveTo(x - s * 5, y + 0.6); c.quadraticCurveTo(x - s * 0.2, y - 1.8, x + s * 5, y + 1.2); };
    c.lineCap = 'round';
    c.strokeStyle = '#6d7383'; c.lineWidth = 2.9; brow(); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 0.8; c.save(); c.translate(0, -0.6); brow(); c.stroke(); c.restore();
  });

  /* the eyes: blue and gentle (the owner, 2 Dec 2026: smaller, kinder):
     the lids a little down over them, the cheeks lifting under them, so
     they smile */
  [-1, 1].forEach(function (s) {
    var x = 50 + s * 13, y = 40, ix = x - s * 0.3, iy = y + 0.5, rx = 5.8, ry = 6.1;
    var eye = function () { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832); };
    c.fillStyle = '#ffffff'; eye(); c.fill();
    c.save(); eye(); c.clip();
    var ig = c.createRadialGradient(ix, iy + 1.5, 0.4, ix, iy, 4.6);
    ig.addColorStop(0, o.iris ? ptLit(o.iris, 0.4) : '#a8dcff'); ig.addColorStop(0.55, o.iris || '#4a9ee6'); ig.addColorStop(1, o.iris ? ptLit(o.iris, -0.3) : '#2a64ac');
    c.fillStyle = ig; c.beginPath(); c.arc(ix, iy, 4.4, 0, 6.2832); c.fill();
    c.strokeStyle = '#1d4878'; c.lineWidth = 0.5; c.stroke();
    c.fillStyle = '#0d1828'; c.beginPath(); c.arc(ix, iy, 2.4, 0, 6.2832); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ix - 1.5, iy - 1.2, 1.4, 0, 6.2832); c.fill();
    c.beginPath(); c.arc(ix + 1.3, iy + 1.3, 0.6, 0, 6.2832); c.fill();
    c.fillStyle = '#eef1f6';                              // the upper lid, a little down
    c.beginPath(); c.moveTo(x - rx - 1, y - ry - 1); c.lineTo(x + rx + 1, y - ry - 1); c.lineTo(x + rx + 1, y - ry * 0.62); c.quadraticCurveTo(x, y - ry * 1.04, x - rx - 1, y - ry * 0.62); c.closePath(); c.fill();
    c.fillStyle = '#f4f2ea';                              // the cheek, lifting under it
    c.beginPath(); c.ellipse(x, y + ry + 3.6, rx * 1.3, 3.6, 0, 0, 6.2832); c.fill();
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 1.05; c.lineCap = 'round'; eye(); c.stroke();
    c.lineWidth = 0.95; c.beginPath(); c.moveTo(x - rx * 0.92, y - ry * 0.6); c.quadraticCurveTo(x, y - ry * 1.04, x + rx * 0.92, y - ry * 0.6); c.stroke();   // the lid's edge
    c.lineWidth = 0.8; c.beginPath(); c.moveTo(x - rx * 0.66, y + ry * 0.82); c.quadraticCurveTo(x, y + ry * 0.5, x + rx * 0.66, y + ry * 0.82); c.stroke();   // and the cheek's
  });

  /* the muzzle: broad and white, from between the eyes down over the
     mouth, its sides inked */
  var muz = function () {
    c.beginPath(); c.moveTo(44.4, 35.4);
    c.quadraticCurveTo(50, 33.2, 55.6, 35.4);
    c.bezierCurveTo(56.6, 42, 62.6, 47, 64.6, 55.4);
    c.bezierCurveTo(66.4, 63.4, 59.8, 69.6, 50, 69.6);
    c.bezierCurveTo(40.2, 69.6, 33.6, 63.4, 35.4, 55.4);
    c.bezierCurveTo(37.4, 47, 43.4, 42, 44.4, 35.4);
    c.closePath();
  };
  var mg = c.createLinearGradient(0, 34, 0, 70);
  mg.addColorStop(0, '#ffffff'); mg.addColorStop(1, ptMix(b[0], '#e6e9f0', 0.5));
  c.fillStyle = mg; muz(); c.fill();
  c.save(); muz(); c.clip();
  ptGlow(c, 60, 60, 7, 9, SH, 0.3);
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 1; c.lineJoin = 'round'; c.globalAlpha = 0.85; muz(); c.stroke(); c.globalAlpha = 1;

  /* the nose: big, soft and grey, shining */
  var nose = function () {
    c.beginPath(); c.moveTo(41.6, 51.4);
    c.bezierCurveTo(41.4, 47.4, 58.6, 47.4, 58.4, 51.4);
    c.bezierCurveTo(58.2, 55.8, 53.4, 59.6, 50, 59.8);
    c.bezierCurveTo(46.6, 59.6, 41.8, 55.8, 41.6, 51.4); c.closePath();
  };
  var ng = c.createRadialGradient(47.4, 50.6, 0.8, 50, 53, 9.6);
  ng.addColorStop(0, '#7a7e8a'); ng.addColorStop(0.6, DK); ng.addColorStop(1, '#353842');
  inked(nose, ng, 1, '#2c2f38');
  c.fillStyle = '#23252c';
  c.beginPath(); c.ellipse(46.2, 54.2, 2.2, 1.4, 0.5, 0, 6.2832); c.fill();
  c.beginPath(); c.ellipse(53.8, 54.2, 2.2, 1.4, -0.5, 0, 6.2832); c.fill();
  c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(47.6, 49.8, 3, 1.2, -0.1, 0, 6.2832); c.fill();

  /* the mouth: a little open smile under the nose */
  c.strokeStyle = INK; c.lineWidth = 1; c.lineCap = 'round';
  c.beginPath(); c.moveTo(50, 59.8); c.lineTo(50, 61.8); c.stroke();
  var mouth = function () {
    c.beginPath(); c.moveTo(42.4, 61);
    c.quadraticCurveTo(46.4, 63.4, 50, 61.8); c.quadraticCurveTo(53.6, 63.4, 57.6, 61);
    c.bezierCurveTo(56.6, 67.6, 43.4, 67.6, 42.4, 61); c.closePath();
  };
  inked(mouth, '#3c1a20', 1);
  c.save(); mouth(); c.clip();
  c.fillStyle = '#ef7d86'; c.beginPath(); c.ellipse(50.4, 66.2, 6, 3.4, 0, 0, 6.2832); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(48.6, 64.6, 1.6, 0.6, -0.2, 0, 6.2832); c.fill();
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 0.8; c.beginPath();      // the corners tucked up
  c.moveTo(42.4, 61); c.quadraticCurveTo(41.4, 60.4, 41.4, 59.2);
  c.moveTo(57.6, 61); c.quadraticCurveTo(58.6, 60.4, 58.6, 59.2);
  c.stroke();
  c.strokeStyle = 'rgba(75,82,98,.5)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(45.6, 71.4); c.quadraticCurveTo(50, 73.2, 54.4, 71.4); c.stroke();   // the chin
};

/* The woolly mammoth, drawn as a cartoon (the owner, 2 Dec 2026: "aspect
   de desen animat"), a character of our own: a round head under a shock
   of hair (no longer curls: "a cartoon, and a little more real", the
   owner, the same day), big round eyes, rosy cheeks, a wide open smile, short tusks
   turned up, the trunk curled at its tip, the shaggy coat in a few big
   locks. Ginger, and gentle. */
PORTRAIT.mammoth = function (c, S, o) {
  o = o || {};
  var b = S.body, TK = S.tusk || '#f0e6cc', INK = ptLit(b[2], -0.35);
  var light = ptLit(b[0], 0.22), pink = ptMix(b[0], '#f4a0a0', 0.6);
  function inked(path, fill, lw) {
    c.fillStyle = fill; path(); c.fill();
    c.strokeStyle = INK; c.lineWidth = lw || 1.2; c.lineJoin = 'round'; path(); c.stroke();
  }
  ptBust(c, b, { w: 42, fur: true, chest: function (cc) {
    cc.save(); cc.beginPath(); cc.ellipse(50, 101, 42, 32, 0, 0, 6.2832); cc.clip();
    ptGlow(cc, 40, 84, 18, 12, ptHex(light), 0.45);
    cc.strokeStyle = 'rgba(40,20,8,.35)'; cc.lineWidth = 0.9; cc.lineCap = 'round'; cc.beginPath();   // a few big strokes of hair
    for (var i = 0; i < 9; i++) { var hx = 22 + i * 7, hy = 80 + (i % 2) * 4; cc.moveTo(hx, hy); cc.quadraticCurveTo(hx + 2, hy + 6, hx + (hx - 50) * 0.08, hy + 12); }
    cc.stroke();
    cc.restore();
    if (o.chest) o.chest(cc);
  } });
  /* the shaggy coat's edge: puffs run together into one fluffy outline
     (inked twice as wide, then filled over, so only the outside edge of
     them all is left), the hair parted between them in short strokes */
  function puffs(P, fill) {
    var path = function () { c.beginPath(); P.forEach(function (q) { c.moveTo(q[0] + q[2], q[1]); c.arc(q[0], q[1], q[2], 0, 6.2832); }); };
    c.strokeStyle = INK; c.lineWidth = 2.2; path(); c.stroke();
    c.fillStyle = fill; path(); c.fill();
    c.strokeStyle = 'rgba(60,26,8,.4)'; c.lineWidth = 0.8; c.lineCap = 'round'; c.beginPath();
    P.forEach(function (q, k) { if (k % 2) return; c.moveTo(q[0] - q[2] * 0.2, q[1] - q[2] * 0.5); c.quadraticCurveTo(q[0] + q[2] * 0.2, q[1], q[0], q[1] + q[2] * 0.6); });
    c.stroke();
  }
  /* the coat over the shoulders */
  var SP = [];
  for (var sh = 0; sh < 15; sh++) {
    var sa = Math.PI + 0.22 + sh / 14 * (Math.PI - 0.44);
    SP.push([50 + Math.cos(sa) * 40.4, 101 + Math.sin(sa) * 30.4 + 1.4, 5 + (sh % 3) * 0.8]);
  }
  puffs(SP, ptRound(c, 50, 92, 42, 26, [b[0], b[1], b[2]], 0.4, 0.4));

  /* the ears: round, the pink inside */
  [-1, 1].forEach(function (s) {
    var ex = 50 + s * 24.6, ey = 41;
    inked(function () { c.beginPath(); c.ellipse(ex, ey, 8.4, 9.2, s * 0.25, 0, 6.2832); }, ptRound(c, ex, ey, 8.4, 9.2, [b[0], b[1], b[2]], 0.4, 0.4), 1.2);
    c.fillStyle = pink; c.beginPath(); c.ellipse(ex + s * 0.8, ey + 0.6, 4.8, 5.8, s * 0.25, 0, 6.2832); c.fill();
    ptGlow(c, ex + s * 1.4, ey + 1.4, 3, 3.6, '120,50,40', 0.3);
  });

  /* the head: round, lit from the top left, one soft shade low on the right */
  var H = ptSym([[50, 16.6], [58.2, 17.2], [65.6, 20.4], [71, 26], [73.8, 33.4], [74.4, 41.6], [72.8, 49.4], [69, 56], [63.6, 62.4], [57, 67], [50, 68.6]]);
  var head = function () { ptCurve(c, H); };
  /* the shaggy hair round the jaw: puffs behind the head's edge */
  var JP = [];
  ptWalk(H, 4.6).forEach(function (q, k) { if (q[1] >= 40) JP.push([q[0] + q[2] * 2.6, q[1] + q[3] * 2.6 + 0.8, 4.2 + (k % 3) * 0.7]); });
  puffs(JP, ptRound(c, 50, 52, 28, 22, [b[0], b[1], b[2]], 0.4, 0.5));
  c.fillStyle = ptRound(c, 50, 40, 25, 25, [light, b[0], b[1]], 0.36, 0.5); head(); c.fill();
  c.save(); head(); c.clip();
  c.fillStyle = 'rgba(60,24,8,.2)'; c.beginPath(); c.ellipse(60, 54, 22, 16, -0.4, 0, 6.2832); c.fill();   // the shade under the cheek
  ptGlow(c, 40, 26, 12, 7, '255,236,210', 0.4);
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 1.3; c.lineJoin = 'round'; head(); c.stroke();

  /* the shade the fringe of his hair (drawn last, over the brows) casts on his brow */
  ptGlow(c, 50, 31.6, 22, 3.8, '60,24,6', 0.4);                      // the fringe's shade on the brow
  /* the rosy cheeks */
  ptGlow(c, 35.6, 52.4, 5.4, 3.4, '240,110,110', 0.55);
  ptGlow(c, 64.4, 52.4, 5.4, 3.4, '240,110,110', 0.55);

  /* the mouth, open in a wide smile under the root of the trunk (asleep,
     in the ice of the Thaw: shut, and smiling still) */
  if (o.asleep) {
    c.strokeStyle = INK; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath();
    c.moveTo(42, 61); c.quadraticCurveTo(50, 66.4, 58, 61); c.stroke();
  }
  var mouth = function () { c.beginPath(); c.moveTo(40, 59.4); c.quadraticCurveTo(50, 62.4, 60, 59.4); c.bezierCurveTo(59.4, 68.4, 54.6, 73, 50, 73); c.bezierCurveTo(45.4, 73, 40.6, 68.4, 40, 59.4); c.closePath(); };
  if (!o.asleep) {
  inked(mouth, '#5c1e1c', 1.1);
  c.save(); mouth(); c.clip();
  c.fillStyle = '#ec8a8e'; c.beginPath(); c.ellipse(50, 72.4, 8.4, 5, 0, 0, 6.2832); c.fill();   // the tongue
  c.strokeStyle = 'rgba(150,40,50,.55)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(50, 68.4); c.lineTo(50, 71.6); c.stroke();
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 0.9; c.lineCap = 'round'; c.beginPath();   // the dimples at the corners
  c.moveTo(39, 58.2); c.quadraticCurveTo(38.6, 60.2, 40.2, 61.2);
  c.moveTo(61, 58.2); c.quadraticCurveTo(61.4, 60.2, 59.8, 61.2);
  c.stroke();
  }

  /* the tusks: short, and turned up and out like the smile */
  [-1, 1].forEach(function (s) {
    var P = [[50 + s * 12.4, 57], [50 + s * 13.6, 65.4], [50 + s * 21.4, 66], [50 + s * 24.2, 57.2]];
    var at = function (t) { var u = 1 - t, r = []; for (var q = 0; q < 2; q++) r[q] = u * u * u * P[0][q] + 3 * u * u * t * P[1][q] + 3 * u * t * t * P[2][q] + t * t * t * P[3][q]; return r; };
    var N = 12, k, a, bb, w;
    c.lineCap = 'round';
    for (var pass = 0; pass < 2; pass++) for (k = 0; k < N; k++) {
      a = at(k / N); bb = at((k + 1) / N); w = 5 - 2.4 * (k + 0.5) / N;
      c.strokeStyle = pass ? TK : INK; c.lineWidth = pass ? w : w + 1.8;
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(bb[0], bb[1]); c.stroke();
    }
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1; c.beginPath();   // its shine
    a = at(0.3); c.moveTo(a[0], a[1] - 1); for (var t2 = 0.36; t2 <= 0.82; t2 += 0.06) { a = at(t2); c.lineTo(a[0] - s * 0.3, a[1] - 1.2); }
    c.stroke();
  });

  /* the trunk: from between the eyes down over the mouth, its tip curled
     up to the side */
  var TC = [[50, 40], [50, 48.4], [49.8, 55], [51.4, 60.4], [55.4, 62.2], [58.2, 59.4], [57, 56.2], [54.6, 57.4]];
  var pts = [];
  for (var i = 0; i < TC.length - 1; i++) {
    var p0 = TC[Math.max(0, i - 1)], p1 = TC[i], p2 = TC[i + 1], p3 = TC[Math.min(TC.length - 1, i + 2)];
    for (var u = 0; u < 1; u += 0.125) {
      var u2 = u * u, u3 = u2 * u;
      pts.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
                0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)]);
    }
  }
  pts.push(TC[TC.length - 1]);
  var tw = function (j) { var t = j / (pts.length - 1); return 11 - 6 * t; };
  c.lineCap = 'round';
  for (pass = 0; pass < 3; pass++) {
    for (i = 0; i < pts.length - 1; i++) {
      c.strokeStyle = pass === 0 ? INK : pass === 1 ? b[0] : light;
      c.lineWidth = pass === 0 ? tw(i) + 2 : pass === 1 ? tw(i) : tw(i) * 0.34;
      if (pass === 2 && (i < 4 || i > pts.length - 10)) continue;
      c.beginPath();
      var dx = pass === 2 ? -tw(i) * 0.22 : 0;
      c.moveTo(pts[i][0] + dx, pts[i][1]); c.lineTo(pts[i + 1][0] + dx, pts[i + 1][1]); c.stroke();
    }
  }
  c.strokeStyle = 'rgba(70,30,10,.55)'; c.lineWidth = 0.8; c.beginPath();      // the creases across it
  for (i = 0; i < 3; i++) { var cy = 48.6 + i * 2.8, hw = 4.2 - i * 0.4; c.moveTo(49.8 - hw, cy); c.quadraticCurveTo(49.8, cy + 1.3, 49.8 + hw, cy); }
  c.stroke();
  c.fillStyle = INK; c.beginPath(); c.ellipse(54.8, 57.6, 1.1, 0.9, 0.5, 0, 6.2832); c.fill();   // the tip's opening

  /* the eyes: big and round, looking out, smiling from below */
  [-1, 1].forEach(function (s) {
    var x = 50 + s * 10.6, y = 39.6, ix = x - s * 0.7, iy = y + 0.9;
    if (o.asleep) {                                    // shut, sleeping: a curve and its lashes
      c.strokeStyle = INK; c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath();
      c.moveTo(x - 5.4, y + 0.4); c.quadraticCurveTo(x, y + 5, x + 5.4, y + 0.4); c.stroke();
      c.lineWidth = 0.9; c.beginPath();
      [-0.6, 0, 0.6].forEach(function (f) { var lx = x + f * 4.6 + s * 0.4, ly = y + 2.8 - Math.abs(f) * 1.4; c.moveTo(lx, ly + 0.6); c.lineTo(lx + f * 1.4 + s * 0.3, ly + 2.6); });
      c.stroke();
      return;
    }
    inked(function () { c.beginPath(); c.ellipse(x, y, 6.2, 7, 0, 0, 6.2832); }, '#ffffff', 1.1);
    var ig = c.createRadialGradient(ix - 0.8, iy - 1, 0.4, ix, iy, 4.4);
    ig.addColorStop(0, o.iris ? ptLit(o.iris, 0.25) : '#8a5a30'); ig.addColorStop(1, o.iris || '#4a2a14');
    c.fillStyle = ig; c.beginPath(); c.arc(ix, iy, 4.3, 0, 6.2832); c.fill();
    c.fillStyle = '#140a06'; c.beginPath(); c.arc(ix, iy + 0.2, 2.5, 0, 6.2832); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ix - 1.6, iy - 1.8, 1.7, 0, 6.2832); c.fill();
    c.beginPath(); c.arc(ix + 1.5, iy + 1.6, 0.75, 0, 6.2832); c.fill();
    /* the cheek pushing up under it, so the eye smiles */
    c.save(); c.beginPath(); c.ellipse(x, y, 6.2, 7, 0, 0, 6.2832); c.clip();
    c.fillStyle = b[0]; c.beginPath(); c.ellipse(x, y + 9.6, 8.4, 4.4, 0, 0, 6.2832); c.fill();
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 5.2, y + 5.6); c.quadraticCurveTo(x, y + 4.2, x + 5.2, y + 5.6); c.stroke();
    /* the brow: a bushy arc, lifted */
    c.strokeStyle = INK; c.lineWidth = 3.2; c.beginPath(); c.moveTo(x - s * 4.6, y - 8.4); c.quadraticCurveTo(x + s * 0.6, y - 11.6, x + s * 5.4, y - 9.2); c.stroke();
    c.strokeStyle = b[1]; c.lineWidth = 1.8; c.stroke();
  });

  /* the hair on his crown (the owner, 2 Dec 2026: other than the curls,
     a cartoon still but a little more real): the high dome of a mammoth's
     skull under a thick shock of long hair, a shade darker than his face,
     parted a little off the middle and falling forward over the brow in
     pointed locks, the longest down the sides of the face; shaggy all round
     the dome, and an under layer, darker still, between the locks */
  var PART = [47.4, 6.4];
  function shock(F, cx, cy, rx, ry, n, grow) {
    /* the outline: round the dome in tufts from the left to the right,
       then the fringe F back from the right to the left */
    var P = [], a0 = Math.PI - 0.3, a1 = 2 * Math.PI + 0.3;
    for (var i = 0; i <= n * 2; i++) {
      var a = a0 + (a1 - a0) * i / (n * 2), tipp = i % 2 === 1, r = (tipp ? 1.0 : 0.925) + grow;
      var x = cx + Math.cos(a) * rx * r, sw = tipp ? (x < PART[0] ? -1.3 : 1.3) : 0;
      P.push([x + sw, cy + Math.sin(a) * ry * r + (tipp ? 1.2 : 0), tipp]);
    }
    F.forEach(function (q, k) { P.push([q[0], q[1], k % 2 === 0]); });
    return P;
  }
  function lockPath(P) {
    var n = P.length;
    c.beginPath(); c.moveTo(P[0][0], P[0][1]);
    for (var i = 0; i < n; i++) {
      var p = P[i], q = P[(i + 1) % n], tip = p[2] ? p : q, o1 = p[2] ? P[(i - 1 + n) % n] : P[(i + 2) % n];
      var cx = (p[0] + q[0] + o1[0]) / 3, cy = (p[1] + q[1] + o1[1]) / 3;
      var mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = mx - cx, dy = my - cy, L = Math.sqrt(dx * dx + dy * dy) || 1;
      c.quadraticCurveTo(mx + dx / L * 1.4, my + dy / L * 1.4, q[0], q[1]);
    }
    c.closePath();
  }
  var FB = [[75, 36.4], [70, 31.6], [69.6, 33.6], [62, 30.6], [62, 32.4], [54, 29.6], [54, 32], [45.8, 29.6], [45.4, 32.2], [37.4, 30.4], [37, 33], [29.6, 31.6], [25, 36.4]];
  var PB = shock(FB, 50, 25.4, 27.6, 23.4, 8, 0.04);
  var under = function () { lockPath(PB); };
  c.fillStyle = ptRound(c, 46, 18, 30, 24, [b[2], ptLit(b[2], -0.12), ptLit(b[2], -0.25)], 0.36, 0.5); under(); c.fill();
  c.strokeStyle = INK; c.lineWidth = 1.2; c.lineJoin = 'round'; under(); c.stroke();
  var FF = [[73.4, 38.4], [67.8, 27.4], [64.6, 34.2], [60.2, 24.8], [56.6, 31.4], [51.8, 23.4], [47.6, 30.8], [43.8, 23.8], [39.2, 31.8], [35, 25.2], [31, 34.6], [28.4, 28.2], [26.4, 38.4]];
  var PF = shock(FF, 50, 25.4, 26.4, 22.4, 8, 0);
  var front = function () { lockPath(PF); };
  c.fillStyle = ptRound(c, 42, 14, 32, 26, [ptLit(b[0], 0.05), b[1], ptLit(b[1], -0.12)], 0.3, 0.4); front(); c.fill();
  c.save(); front(); c.clip();
  /* the hair, combed out from the parting to every tip, in long strands */
  for (var pass = 0; pass < 2; pass++) {
    c.strokeStyle = pass ? 'rgba(255,226,186,.42)' : 'rgba(52,20,4,.4)'; c.lineWidth = pass ? 0.6 : 0.8; c.lineCap = 'round';
    c.beginPath();
    PF.forEach(function (T) {
      if (!T[2]) return;
      for (var k = -1; k <= 1; k++) {
        var off = k * 1.7 + (pass ? 0.8 : 0);
        var sx = PART[0] + (T[0] - PART[0]) * 0.12 + off * 0.4, sy = PART[1] + (T[1] - PART[1]) * 0.12;
        var ex = PART[0] + (T[0] - PART[0]) * (0.86 - Math.abs(k) * 0.06) + off * 0.5, ey = PART[1] + (T[1] - PART[1]) * (0.86 - Math.abs(k) * 0.06);
        var bx = (sx + ex) / 2 + (T[0] - PART[0]) * 0.14, by = (sy + ey) / 2 - Math.abs(T[0] - PART[0]) * 0.08;
        c.moveTo(sx, sy); c.quadraticCurveTo(bx, by, ex, ey);
      }
    });
    c.stroke();
  }
  ptGlow(c, 38, 12, 10, 6, '255,236,206', 0.5);                     // the light on the dome
  ptGlow(c, 50, 30, 24, 3, '40,16,4', 0.3);                          // the fringe darker at its ends
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 1.3; c.lineJoin = 'round'; front(); c.stroke();
  /* the locks parted: a line up from each notch of the fringe */
  c.strokeStyle = INK; c.lineWidth = 0.8; c.lineCap = 'round'; c.beginPath();
  FF.forEach(function (q, k) {
    if (k % 2 === 0) return;
    var ex = q[0] + (PART[0] - q[0]) * 0.3, ey = q[1] + (PART[1] - q[1]) * 0.42;
    c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[0] + (q[0] - PART[0]) * 0.06, q[1] - 4, ex, ey);
  });
  c.stroke();
  /* and a few loose hairs up off the top of the dome */
  [[46.6, 4.6, -1, 4.6], [49.6, 4.2, 1, 4]].forEach(function (q) {
    var wisp = function () { c.beginPath(); c.moveTo(q[0], q[1]); c.bezierCurveTo(q[0] + q[2] * 0.4, q[1] - q[3] * 0.6, q[0] + q[2] * 2.6, q[1] - q[3] * 1.05, q[0] + q[2] * 3.4, q[1] - q[3] * 0.7); };
    c.lineCap = 'round';
    c.strokeStyle = INK; c.lineWidth = 2.4; wisp(); c.stroke();
    c.strokeStyle = b[1]; c.lineWidth = 1.1; wisp(); c.stroke();
  });

};

/* The woolly mammoth seen from the side, whole (the Thaw's scene, ui.js
   paintThaw; the owner, 3 Dec 2026: his bust in the ice "arata straniu",
   then "mai detaliat, mai realist, mai multe umbre"): the cartoon of his
   portrait, facing right, in a box 120 wide and 90 tall, his feet on
   y = 86, lit from the upper right (the sun of the scene). A high dome of
   a head under its shock of hair, the hump over the shoulders, the back
   sloping down to the hips; the coat in long locks of guard hair over the
   darker wool, hanging in a ragged fringe over four thick legs; the
   tusks long and curving up; the trunk round, ringed with wrinkles.
   Asleep (frozen): the eye shut, the trunk hanging and curled at its tip.
   Awake: the eye open and glad, the trunk up. */
function paintMammothSide(c, S, o) {
  o = o || {};
  var b = S.body, INK = ptLit(b[2], -0.35), light = ptLit(b[0], 0.22), deep = ptLit(b[2], -0.18), TK = S.tusk || '#f0e6cc';
  var awake = !!o.awake, SHD = '40,16,4', SUN = '255,230,190';
  c.lineJoin = 'round'; c.lineCap = 'round';
  function inked(path, fill, lw) { c.fillStyle = fill; path(); c.fill(); c.strokeStyle = INK; c.lineWidth = lw || 1.2; path(); c.stroke(); }
  function curve(P, closed) {                      // ptCurve, inside the current path
    var n = P.length, m = closed ? n : n - 1; c.moveTo(P[0][0], P[0][1]);
    for (var i = 0; i < m; i++) {
      var p0 = P[closed ? (i - 1 + n) % n : Math.max(i - 1, 0)], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[closed ? (i + 2) % n : Math.min(i + 2, n - 1)];
      c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
    if (closed) c.closePath();
  }
  /* strands of hair in a box, falling down and a little back: n of them,
     from (x0..x1, y0..y1), `len` long, as one stroke */
  function strands(x0, x1, y0, y1, n, len, col, lw, alpha, seed, lean) {
    c.strokeStyle = col; c.lineWidth = lw; c.globalAlpha = alpha; c.beginPath();
    for (var i = 0; i < n; i++) {
      var x = x0 + ptH(i * 3.3 + seed) * (x1 - x0), y = y0 + ptH(i * 7.1 + seed * 1.7) * (y1 - y0), l = len * (0.6 + ptH(i * 1.3 + seed) * 0.8);
      var bend = (ptH(i * 9.7 + seed) - 0.5) * 2.4, lx = (lean === undefined ? -0.16 : lean) * l;
      c.moveTo(x, y); c.quadraticCurveTo(x + lx * 0.4 + bend, y + l * 0.55, x + lx, y + l);
    }
    c.stroke(); c.globalAlpha = 1;
  }
  /* a leg, seen from the side as the rest of him: a thick pillar, a
     little narrower at the ankle, the foot rounded out in front (he faces
     right) and flat under; lit on its right, the hair hanging down it and
     a ragged fringe at the ankle swept back; the nails on the front of the
     foot, seen edge on, two of them (the owner, 3 Dec 2026: three across
     the front of every foot made them all look turned to us) */
  function leg(x, top, w, far) {
    var dk = far ? -0.32 : 0, hl = x - w / 2, hr = x + w / 2;
    var path = function () {
      c.beginPath(); c.moveTo(hl, top);
      c.quadraticCurveTo(hl - 0.6, 72, hl + w * 0.06, 79.6);              // the back of the leg, down to the heel
      c.quadraticCurveTo(hl - w * 0.06, 86.2, x - w * 0.1, 86.2);
      c.lineTo(x + w * 0.42, 86.2);                                        // the sole, flat
      c.quadraticCurveTo(hr + w * 0.2, 86, hr + w * 0.16, 82.6);           // the toe, rounded out in front
      c.quadraticCurveTo(hr + w * 0.12, 79.4, hr - w * 0.02, 77.6);
      c.quadraticCurveTo(hr + 0.6, 70, hr, top); c.closePath();
    };
    var lg = c.createLinearGradient(hl, 0, hr, 0);
    lg.addColorStop(0, ptLit(b[2], dk)); lg.addColorStop(0.62, ptLit(b[1], dk)); lg.addColorStop(1, ptLit(b[0], dk - 0.04));
    inked(path, lg, 1.1);
    c.save(); path(); c.clip();
    ptGlow(c, x, top + 2, w, 7, SHD, far ? 0.6 : 0.5);     // the shade under the coat
    strands(hl, hr, top, 76, 22, 8, 'rgb(' + SHD + ')', 0.6, 0.35, x, -0.1);
    strands(x, hr, top + 4, 76, 10, 7, 'rgb(' + SUN + ')', 0.45, far ? 0.15 : 0.35, x + 3, -0.1);
    c.fillStyle = ptLit(b[1], dk - 0.06);                 // the fringe of hair round the ankle, hanging back
    c.beginPath(); c.moveTo(hr + w, 75.2);
    for (var k = 0; k <= 7; k++) { var fx = hr + w * 0.1 - k * w * 0.16; c.lineTo(fx, 76.6); c.lineTo(fx - w * 0.12, 79.6 + ptH(k + x) * 1.6); }
    c.lineTo(hl - w, 76); c.lineTo(hl - w, 70); c.lineTo(hr + w, 70); c.closePath(); c.fill();
    ptGlow(c, x, 85.6, w * 0.8, 1.8, SHD, 0.45);          // the foot, darker underneath
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 0.6; c.beginPath();
    for (k = 0; k <= 6; k += 2) { fx = hr + w * 0.1 - k * w * 0.16; c.moveTo(fx, 76.8); c.lineTo(fx - w * 0.12, 79.4 + ptH(k + x) * 1.6); }
    c.stroke();
    /* the nails, on the round of the toe: the front one at its edge, the
       next a little back and lower, part hidden by the curve */
    [[hr + w * 0.06, 83.3, 1.5, 2.1, 0.5, 1], [x + w * 0.24, 85.2, 1.3, 1.4, 0.1, 0.85]].forEach(function (N) {
      var ng = c.createLinearGradient(N[0] - 1, N[1] - 1.5, N[0] + 1, N[1] + 1.5);
      ng.addColorStop(0, '#fffaf0'); ng.addColorStop(1, ptMix(TK, '#8a6a46', far ? 0.6 : 0.3));
      c.save(); c.translate(N[0], N[1]); c.rotate(N[4]);
      c.fillStyle = ng; c.strokeStyle = INK; c.lineWidth = 0.55; c.globalAlpha = N[5];
      c.beginPath(); c.ellipse(0, 0, N[2], N[3], 0, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fill(); c.stroke();
      c.restore(); c.globalAlpha = 1;
    });
  }
  /* his shade on the ground */
  ptGlow(c, 56, 86.4, 50, 3.6, SHD, 0.45);
  /* the legs, the far ones in his shade, all under the hanging coat */
  leg(44, 58, 10, true); leg(81, 56, 10.4, true);        // the back pair well under the rump (3 Dec: they stuck out behind)
  leg(33, 60, 11, false); leg(68, 60, 11.4, false);
  /* the tail, its tuft */
  c.strokeStyle = INK; c.lineWidth = 3.6; c.beginPath(); c.moveTo(20, 40); c.quadraticCurveTo(14.6, 46, 15.6, 54); c.stroke();
  c.strokeStyle = b[1]; c.lineWidth = 2; c.stroke();
  c.strokeStyle = deep; c.lineWidth = 0.9; c.beginPath();
  for (var tq = -2; tq <= 2; tq++) { c.moveTo(15.4 + tq * 0.5, 53); c.quadraticCurveTo(15.4 + tq * 1.1, 57, 15 + tq * 1.6, 61); }
  c.stroke();
  /* the body with its shaggy skirt, as one shape: the back from the rump up
     over the hump to the neck, the skirt's locks hanging under the belly */
  var BACK = [[21.2, 65], [18.2, 52], [19.6, 38], [27, 28.4], [40, 24.4], [52, 20], [62, 16.4], [71, 19.6], [78, 28], [86, 40], [90, 54], [88, 64]];
  var LOCKS = [7.4, 9.6, 6.2, 10.4, 8, 11.2, 7, 9.8, 6.6, 10.6, 8.4, 9.2, 6.8], skirt = [];
  for (var i = 0; i <= 12; i++) { var x = 88 - i * 5.4; skirt.push([x - (i === 12 ? 0.2 : 1.4), 63.4 + LOCKS[i]]); skirt.push([i === 12 ? 21.2 : x - 4, i === 12 ? 66 : 63.6 + (i % 3) * 0.8]); }   // the last lock hangs straight down at the rump
  var body = function () {
    c.beginPath(); curve(BACK, false);
    for (var k = 0; k < skirt.length - 1; k += 2) { var tp = skirt[k], nt = skirt[k + 1]; c.quadraticCurveTo(tp[0] + 2.2, tp[1] - 2, tp[0], tp[1]); c.quadraticCurveTo(tp[0] - 0.6, tp[1] - 3.4, nt[0], nt[1]); }
    c.closePath();
  };
  var bg = c.createLinearGradient(0, 16, 0, 74);
  bg.addColorStop(0, light); bg.addColorStop(0.35, b[0]); bg.addColorStop(0.75, b[1]); bg.addColorStop(1, b[2]);
  c.fillStyle = bg; body(); c.fill();
  c.save(); body(); c.clip();
  /* the light from the sun on his back and shoulder, the round of his
     side turning away from it into shade below; the hips in shade, and
     the head's shadow on the shoulder */
  ptGlow(c, 66, 22, 30, 12, SUN, 0.5);
  ptGlow(c, 44, 26, 22, 7, SUN, 0.35);
  var core = c.createLinearGradient(0, 40, 0, 76);
  core.addColorStop(0, 'rgba(' + SHD + ',0)'); core.addColorStop(0.55, 'rgba(' + SHD + ',.28)'); core.addColorStop(1, 'rgba(' + SHD + ',.5)');
  c.fillStyle = core; c.fillRect(14, 40, 80, 40);
  ptGlow(c, 22, 46, 10, 20, SHD, 0.35);
  ptGlow(c, 82, 44, 11, 16, SHD, 0.42);
  /* the coat: the dark wool deep in it, the long guard hair over it in
     locks, lit where the sun is on it */
  strands(18, 90, 20, 64, 170, 13, 'rgb(' + SHD + ')', 0.9, 0.32, 11);
  strands(18, 90, 34, 66, 70, 16, deep, 1.6, 0.35, 23);
  strands(18, 90, 22, 62, 90, 14, b[1], 1.2, 0.55, 37);
  strands(30, 88, 18, 44, 110, 11, 'rgb(' + SUN + ')', 0.6, 0.38, 41);
  strands(20, 90, 44, 70, 60, 12, light, 0.7, 0.18, 53);
  /* the light along the top of his back */
  c.strokeStyle = 'rgba(' + SUN + ',.32)'; c.lineWidth = 2; c.save(); c.translate(0.6, 1.6); c.beginPath(); curve(BACK.slice(1, 9), false); c.stroke(); c.restore();
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 1.3; body(); c.stroke();
  /* the fringe of the coat: long hairs hanging past its edge over the legs */
  c.lineWidth = 0.9;
  [[deep, 0.7, 61], [b[1], 0.8, 67], [INK, 0.5, 71]].forEach(function (L) {
    c.strokeStyle = L[0]; c.globalAlpha = L[1]; c.beginPath();
    for (var q = 0; q < 30; q++) { var fx = 27 + ptH(q * 2.3 + L[2]) * 61, fy = 64 + ptH(q * 4.1 + L[2]) * 4, fl = 4 + ptH(q * 1.7 + L[2]) * 7;
      c.moveTo(fx, fy); c.quadraticCurveTo(fx - 0.6, fy + fl * 0.6, fx - 1.2, fy + fl); }
    c.stroke(); c.globalAlpha = 1;
  });
  /* the head: a high dome over the brow, the cheek round */
  var HEAD = [[76, 26], [80, 12.6], [88.6, 9.4], [97, 13.4], [101.4, 22], [102.2, 32], [99.6, 42], [92, 47], [82.6, 45], [76.6, 37]];
  var head = function () { c.beginPath(); curve(HEAD, true); };
  /* a tusk: long, from under the cheek, curving forward and up, shaded
     round, brown at its root, the lines of its growth across it */
  var tusk = function (sx, sy, far) {
    var P = [[sx, sy], [sx + 6, sy + 9.6], [sx + 17, sy + 9.4], [sx + 22, sy - 3.4]];
    var at = function (t) { var u = 1 - t; return [u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0], u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1]]; };
    var N = 16, q, a, bb, wq, base = far ? ptMix(TK, '#7a6248', 0.35) : TK;
    for (var pass = 0; pass < 4; pass++) for (q = 0; q < N; q++) {
      a = at(q / N); bb = at((q + 1) / N); wq = 5.2 - 3 * (q + 0.5) / N;
      var col = pass === 0 ? INK : pass === 1 ? ptMix(base, '#9a7a52', 0.45) : pass === 2 ? (q < 2 ? ptMix(base, '#6a4a2a', 0.5 - q * 0.2) : base) : 'rgba(255,255,255,.75)';
      var lwq = pass === 0 ? wq + 1.8 : pass === 1 ? wq : pass === 2 ? wq * 0.62 : wq * 0.2, oy = pass === 2 ? -wq * 0.16 : pass === 3 ? -wq * 0.3 : 0;
      if (pass === 3 && (q < 3 || q > N - 3)) continue;
      c.strokeStyle = col; c.lineWidth = lwq; c.beginPath(); c.moveTo(a[0], a[1] + oy); c.lineTo(bb[0], bb[1] + oy); c.stroke();
    }
    c.strokeStyle = 'rgba(120,90,50,.35)'; c.lineWidth = 0.4; c.beginPath();          // the lines of its growth
    for (q = 2; q < N - 2; q += 2) { a = at(q / N); bb = at((q + 1) / N); var dx = bb[1] - a[1], dy = -(bb[0] - a[0]), L = Math.sqrt(dx * dx + dy * dy) || 1, hw = (5.2 - 3 * q / N) * 0.45;
      c.moveTo(a[0] - dx / L * hw, a[1] - dy / L * hw); c.lineTo(a[0] + dx / L * hw, a[1] + dy / L * hw); }
    c.stroke();
  };
  tusk(91, 44, true);                                   // the far one first, a little higher and in shade
  inked(head, ptRound(c, 92, 18, 18, 22, [light, b[0], b[1]], 0.3, 0.3), 1.3);
  c.save(); head(); c.clip();
  ptGlow(c, 94, 14, 9, 6, SUN, 0.5);                    // the dome lit
  ptGlow(c, 86, 44, 16, 6, SHD, 0.4);                   // the jaw in shade
  ptGlow(c, 79, 32, 6, 12, SHD, 0.35);                  // the head turning away behind the ear
  ptGlow(c, 92, 30, 6.4, 4.4, SHD, 0.28);               // the hollow of the eye
  strands(78, 102, 14, 44, 70, 5, 'rgb(' + SHD + ')', 0.55, 0.3, 61, -0.05);
  strands(86, 102, 12, 36, 40, 4, 'rgb(' + SUN + ')', 0.45, 0.35, 67, -0.05);
  c.restore();
  /* the fur along his jaw, standing out of its edge */
  c.strokeStyle = b[1]; c.lineWidth = 1; c.beginPath();
  for (var jf = 0; jf < 9; jf++) { var ja = jf / 8, jx = 80 + ja * 16, jy = 44.6 + Math.sin(ja * 3.1) * 2.2; c.moveTo(jx, jy - 1); c.quadraticCurveTo(jx - 0.8, jy + 2, jx - 1.6, jy + 4 + (jf % 2) * 1.6); }
  c.stroke();
  /* the ear: small and round, pink inside, in shade */
  inked(function () { c.beginPath(); c.ellipse(79.4, 30.4, 5, 6.4, -0.2, 0, 6.2832); }, ptRound(c, 80, 29, 5, 6.4, [b[0], b[1], b[2]], 0.45, 0.35), 1.1);
  var eg = c.createRadialGradient(80.6, 31.6, 0.4, 80, 31, 4.2);
  eg.addColorStop(0, ptMix(b[1], '#c86a6a', 0.55)); eg.addColorStop(1, ptMix(b[0], '#f4a0a0', 0.5));
  c.fillStyle = eg; c.beginPath(); c.ellipse(80, 31, 2.8, 4, -0.2, 0, 6.2832); c.fill();
  c.strokeStyle = ptLit(b[0], 0.1); c.lineWidth = 0.5; c.beginPath();
  for (var ef = 0; ef < 6; ef++) { var ea = -1.9 + ef * 0.42, ex = 79.4 + Math.cos(ea) * 5, ey = 30.4 + Math.sin(ea) * 6.4; c.moveTo(ex, ey); c.lineTo(ex + Math.cos(ea) * 1.6, ey + Math.sin(ea) * 1.6); }
  c.stroke();
  /* the eye: shut and smiling in his sleep, or open and glad */
  if (!awake) {
    ptGlow(c, 92, 27.4, 5, 2.6, SHD, 0.25);              // the lid, heavy with sleep
    c.strokeStyle = INK; c.lineWidth = 1.3; c.beginPath(); c.moveTo(88.4, 28.4); c.quadraticCurveTo(91.8, 31.6, 95.2, 28.4); c.stroke();
    c.lineWidth = 0.8; c.beginPath(); [89.6, 91.8, 94].forEach(function (lx) { c.moveTo(lx, 30); c.lineTo(lx + 0.4, 31.8); }); c.stroke();
  } else {
    inked(function () { c.beginPath(); c.ellipse(92, 27.6, 3.8, 4.4, 0, 0, 6.2832); }, '#ffffff', 1);
    c.save(); c.beginPath(); c.ellipse(92, 27.6, 3.8, 4.4, 0, 0, 6.2832); c.clip();
    ptGlow(c, 92, 24.4, 4.4, 2.4, '120,90,70', 0.35);    // the lid's shade on the white
    var ig = c.createRadialGradient(92.6, 28.8, 0.3, 93, 28, 2.8);
    ig.addColorStop(0, o.iris ? ptLit(o.iris, 0.3) : '#9a6a3a'); ig.addColorStop(1, o.iris || '#4a2a12');
    c.fillStyle = ig; c.beginPath(); c.arc(93, 28, 2.6, 0, 6.2832); c.fill();
    c.fillStyle = '#140a06'; c.beginPath(); c.arc(93.2, 28.2, 1.4, 0, 6.2832); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(92.2, 27, 0.9, 0, 6.2832); c.fill();
    c.beginPath(); c.arc(94, 29.2, 0.4, 0, 6.2832); c.fill();
    c.fillStyle = b[0]; c.beginPath(); c.ellipse(92, 33.6, 5, 2.4, 0, 0, 6.2832); c.fill();   // the cheek pushing up: it smiles
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 0.9; c.beginPath(); c.moveTo(88.6, 31.4); c.quadraticCurveTo(92, 30.4, 95.4, 31.4); c.stroke();
  }
  ptGlow(c, 94, 36, 3.6, 2.2, '240,110,110', 0.45);    // the rosy cheek
  /* the trunk, round: dark on its under side, lit on its top, ringed with
     wrinkles; hanging and curled at its tip asleep, lifted in a curl awake */
  var T = awake ? [[99, 36], [105, 34], [109.6, 27], [110.6, 19], [107.6, 14.4], [104.2, 16.4], [105.6, 20]]
                : [[99, 36], [102.4, 46], [103, 57], [101, 66], [97, 69.6], [94, 67.4], [95.6, 64.2]];
  var pts = [];
  for (i = 0; i < T.length - 1; i++) {
    var p0 = T[Math.max(0, i - 1)], p1 = T[i], p2 = T[i + 1], p3 = T[Math.min(T.length - 1, i + 2)];
    for (var u = 0; u < 1; u += 0.125) {
      var u2 = u * u, u3 = u2 * u;
      pts.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
                0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)]);
    }
  }
  pts.push(T[T.length - 1]);
  var tw = function (j) { return 9.6 - 5.4 * j / (pts.length - 1); };
  var norm = function (j) { var A = pts[Math.max(0, j - 1)], B = pts[Math.min(pts.length - 1, j + 1)], dx = B[1] - A[1], dy = -(B[0] - A[0]), L = Math.sqrt(dx * dx + dy * dy) || 1; return [dx / L, dy / L]; };
  for (var pass = 0; pass < 4; pass++) for (i = 0; i < pts.length - 1; i++) {
    var nn = norm(i), off = pass === 2 ? 0.22 : pass === 3 ? 0.34 : 0, sgn = nn[0] > 0 ? 1 : -1;   // the lit side is toward the sun, up and right
    var ox = -nn[0] * sgn * tw(i) * off, oy = -nn[1] * sgn * tw(i) * off;
    if (pass === 3 && (i < 2 || i > pts.length - 8)) continue;
    c.strokeStyle = pass === 0 ? INK : pass === 1 ? ptLit(b[1], -0.08) : pass === 2 ? b[0] : 'rgba(' + SUN + ',.7)';
    c.lineWidth = pass === 0 ? tw(i) + 2 : pass === 1 ? tw(i) : pass === 2 ? tw(i) * 0.62 : tw(i) * 0.2;
    c.beginPath(); c.moveTo(pts[i][0] + ox, pts[i][1] + oy); c.lineTo(pts[i + 1][0] + ox, pts[i + 1][1] + oy); c.stroke();
  }
  c.lineWidth = 0.6;                                     // the rings of wrinkles, a light line between each
  for (i = 3; i < pts.length - 5; i += 2) {
    var A = pts[i], nm = norm(i), hw = tw(i) * 0.46;
    c.strokeStyle = 'rgba(60,24,6,.5)'; c.beginPath(); c.moveTo(A[0] - nm[0] * hw, A[1] - nm[1] * hw); c.quadraticCurveTo(A[0] + (pts[i + 1][0] - A[0]) * 0.7, A[1] + (pts[i + 1][1] - A[1]) * 0.7, A[0] + nm[0] * hw, A[1] + nm[1] * hw); c.stroke();
  }
  var tip = pts[pts.length - 1];                         // the finger at its tip, and its opening
  c.fillStyle = INK; c.beginPath(); c.ellipse(tip[0], tip[1], 1.1, 0.8, 0.4, 0, 6.2832); c.fill();
  /* the mouth under the trunk's root: a smile */
  c.strokeStyle = INK; c.lineWidth = 1; c.beginPath();
  if (awake) { c.moveTo(91, 41); c.quadraticCurveTo(94.6, 45.4, 98, 41.4); c.stroke(); c.fillStyle = '#ec8a8e'; c.beginPath(); c.ellipse(94.6, 43, 2, 1.1, 0, 0, 6.2832); c.fill(); }
  else { c.moveTo(91.6, 41.6); c.quadraticCurveTo(94.4, 43.6, 97.4, 41.8); c.stroke(); }
  /* the near tusk, over the trunk */
  tusk(94, 45.4, false);
  /* the shock of hair on his crown: locks falling forward over the brow,
     lit on top, darker at their ends, a strand line down each */
  var HAIR = [[75.6, 24], [77.4, 12.6], [86, 6.4], [96, 8.6], [101.8, 15.4], [103.4, 22.6], [99.6, 19.6], [98.6, 24.6], [95, 19.4], [92.6, 24.2], [89.4, 18.6], [86.2, 22.8], [83.6, 18.4], [80.4, 23.4], [79, 19.4]];
  var hair = function () { c.beginPath(); c.moveTo(HAIR[0][0], HAIR[0][1]); for (var q = 1; q < HAIR.length; q++) { var pv = HAIR[q - 1], cu = HAIR[q]; c.quadraticCurveTo((pv[0] + cu[0]) / 2 + (q > 4 ? 0.6 : -0.6), (pv[1] + cu[1]) / 2 + (q > 4 ? 0.8 : -1.2), cu[0], cu[1]); } c.closePath(); };
  c.fillStyle = 'rgba(' + SHD + ',.3)'; c.save(); c.translate(0.4, 1.6); hair(); c.fill(); c.restore();   // its shade on the brow
  inked(hair, ptRound(c, 90, 10, 18, 14, [ptLit(b[0], 0.08), b[1], ptLit(b[1], -0.18)], 0.3, 0.3), 1.2);
  c.save(); hair(); c.clip();
  ptGlow(c, 92, 8, 10, 4, SUN, 0.55);
  var hd = c.createLinearGradient(0, 14, 0, 25); hd.addColorStop(0, 'rgba(' + SHD + ',0)'); hd.addColorStop(1, 'rgba(' + SHD + ',.4)');
  c.fillStyle = hd; c.fillRect(74, 14, 32, 12);
  strands(77, 103, 6, 16, 50, 9, 'rgb(' + SHD + ')', 0.6, 0.4, 81, 0.3);
  strands(80, 103, 6, 12, 30, 7, 'rgb(' + SUN + ')', 0.5, 0.45, 87, 0.3);
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.moveTo(85, 6.8); c.bezierCurveTo(84.4, 3.4, 87.4, 1.6, 89, 3.2); c.stroke();   // a loose hair up off the top
  c.strokeStyle = b[1]; c.lineWidth = 1; c.stroke();
}

/* The arctic fox (the owner chose him, 15 Dec 2026; his winter coat,
   chosen of three on 16 Dec), drawn from the real animal: a face rounder
   and shorter than any other fox's, the cheeks' fur standing out in a
   wide ruff below the eyes so the head is broader than it is tall; small
   round ears set wide and low, half lost in the fur; a short, narrow
   muzzle to a small black nose; dark-rimmed almond eyes of gold; a thick
   ruff on the chest. White, so every shade is the blue-grey of snow out of
   the sun, and the outline is drawn in slate. */
PORTRAIT.fox = function (c, S, o) {
  o = o || {};
  var b = S.body, W = '#ffffff', SH = '140,158,186', INK = ptOutlineCol(b[2]);
  var fr = ptLit(b[2], -0.12);
  /* the shoulders and the ruff of the chest */
  ptBust(c, b, { w: 40, chest: function (cc) {
    cc.save(); cc.beginPath(); cc.ellipse(50, 101, 40, 32, 0, 0, 6.2832); cc.clip();
    ptCoat(cc, 50, 96, 40, 28, 50, 70, fr, 240, 3.6, 0.45, 0.4, 61, 0.9);
    ptCoat(cc, 50, 96, 40, 28, 50, 70, W, 260, 3.4, 0.5, 0.7, 63, 0.9);
    var R = ptSym([[50, 60], [61, 62], [70.6, 68.6], [74, 78], [69, 88.6], [60, 96.6], [50, 99.6]]);
    var rg = cc.createRadialGradient(44, 72, 2, 50, 84, 28);
    rg.addColorStop(0, W); rg.addColorStop(0.6, b[1]); rg.addColorStop(1, b[2]);
    cc.fillStyle = rg; ptCurve(cc, R); cc.fill();
    ptTufts(cc, ptWalk(R, 1), b[1], 5.8, 0.95, 1, 65, function (x, y) { return y > 66; }, 0.9);
    cc.save(); ptCurve(cc, R); cc.clip();
    ptCoat(cc, 50, 84, 24, 18, 50, 62, fr, 220, 3.8, 0.4, 0.45, 67, 0.9);
    ptCoat(cc, 50, 84, 24, 18, 50, 62, W, 200, 3.4, 0.45, 0.8, 69, 0.9);
    ptGlow(cc, 64, 88, 15, 12, SH, 0.3);
    ptGlow(cc, 48, 72, 14, 8, '246,234,210', 0.4);                // the faint cream of a winter coat at the throat
    /* the ruff parts into locks, each a soft lit ridge with its shade */
    for (var lk = 0; lk < 9; lk++) {
      var lx = 34 + lk * 4 + (ptH(lk * 3.1) - 0.5) * 2, ly = 70 + Math.abs(lx - 50) * 0.32 + ptH(lk) * 3;
      var lockP = [[lx, ly], [lx + (lx - 50) * 0.08 + 0.6, ly + 6], [lx + (lx - 50) * 0.16, ly + 12]];
      cc.strokeStyle = 'rgba(' + SH + ',.32)'; cc.lineWidth = 1.2; ptCurve(cc, lockP.map(function (q) { return [q[0] + 1.1, q[1] + 0.4]; }), true); cc.stroke();
      cc.strokeStyle = 'rgba(255,255,255,.85)'; cc.lineWidth = 1; ptCurve(cc, lockP, true); cc.stroke();
    }
    cc.restore();
    cc.restore();
    if (o.chest) o.chest(cc);
  } });

  /* under the kitsune's mask his head is drawn narrower, so the slim
     mask hides all his face (the owner, 22 Dec 2026: the mask had looked
     fat on him) */
  if (o.masked) { c.save(); c.translate(50, 0); c.scale(0.84, 1); c.translate(-50, 0); }
  /* the ears: short and round, set wide and low on the crown, slate at
     the rim, white fur standing up out of them */
  if (!o.masked) [-1, 1].forEach(function (s) {   // under the mask its own tall ears stand in for his
    c.save(); c.translate(50 + s * 20.4, 25.4); c.scale(s, 1); c.rotate(0.7);
    var ear = function () {
      c.beginPath(); c.moveTo(-7.4, 5);
      c.bezierCurveTo(-7.6, -2.4, -4.4, -8, 0, -8.4);
      c.bezierCurveTo(4.4, -8, 7.6, -2.4, 7.4, 5); c.closePath();
    };
    c.fillStyle = 'rgba(15,22,40,.2)'; c.save(); c.translate(1, 1.3); ear(); c.fill(); c.restore();
    c.fillStyle = ptRound(c, 0, -3, 7.2, 9, [W, b[1], b[2]], 0.4, 0.3); ear(); c.fill();
    c.save(); ear(); c.clip();
    ptGlow(c, 0.6, -1, 4.2, 6.6, '96,108,130', 0.55);              // the hollow inside
    c.strokeStyle = W; c.lineCap = 'round'; c.lineWidth = 0.55; c.beginPath();
    for (var i = 0; i < 34; i++) {
      var t = ptH(i * 2.3 + s * 5), x0 = -5 + t * 10, y0 = 5 - ptH(i * 3.7) * 4, l = 3.6 + ptH(i * 1.9) * 4.4;
      c.moveTo(x0, y0); c.quadraticCurveTo(x0 + (x0 * 0.2), y0 - l * 0.6, x0 * 0.7, y0 - l);
    }
    c.stroke();
    ptGlow(c, 0, -7.4, 4.6, 2.4, '120,132,152', 0.45);           // the tip a shade darker, as the real one's often is
    c.restore();
    c.strokeStyle = 'rgba(70,84,108,.75)'; c.lineWidth = 0.5; ear(); c.stroke();
    /* the thick fur of its rim spilling over the edge */
    var EP = [[-7.4, 5], [-7.6, -2.4], [-4.4, -7.4], [0, -8.4], [4.4, -7.4], [7.6, -2.4], [7.4, 5]];
    ptTufts(c, ptWalk(EP, 0.7, true), W, 1.8, 0.45, 0.95, 81 + s, function (x, y) { return y > -6.4; }, 0.2);
    c.restore();
  });

  /* The face is one shape (the owner, 16 Dec 2026: the ruff, the muzzle
     and the chin had looked like pieces laid on each other): a single
     outline from the crown out over the cheeks' ruff and down to the tuft
     of the chin, one coat of fur over all of it running out from the nose,
     and the muzzle, the eyes' hollows and the jaw made by light and shade
     alone, never by a line. */
  var F = ptSym([[50, 19.6], [57.6, 20.2], [64.2, 23], [69, 27.6], [72, 33.4], [75.6, 40.4], [79.4, 47], [79, 53.6],
                 [75, 59.2], [68.4, 64], [61.4, 67.4], [56.6, 69.6], [53.6, 72.6], [50, 74.2]]);
  var face = function () { ptCurve(c, F); };
  var FW = ptWalk(F, 0.6);
  /* the fringe first, under the face: the cheeks' long tufts swept down
     and back, running on without a break into the chin's */
  var fringe = function (x, y) { return y > 38; };
  ptTufts(c, FW, b[2], 4.4, 0.9, 0.7, 75, fringe, 0.8);
  c.fillStyle = ptRound(c, 47, 40, 31, 32, [W, b[1], b[2]], 0.36, 0.42); face(); c.fill();
  c.save(); face(); c.clip();
  /* one coat, out from the nose: short over the muzzle and the brow,
     longer over the cheeks, every strand lying the same way as the next */
  ptCoat(c, 50, 52, 9, 13, 50, 57, fr, 90, 1.6, 0.3, 0.4, 70, 0.2);
  ptCoat(c, 50, 42, 30, 26, 50, 57, fr, 320, 2.8, 0.4, 0.42, 71, 0.25);
  ptCoat(c, 50, 42, 30, 26, 50, 57, W, 300, 2.6, 0.45, 0.75, 73, 0.25);
  ptCoat(c, 50, 58, 28, 12, 50, 52, fr, 160, 3.6, 0.4, 0.4, 74, 0.7);    // the cheeks' and the chin's falling down
  ptCoat(c, 50, 58, 28, 12, 50, 52, W, 150, 3.4, 0.45, 0.8, 76, 0.7);
  /* light and shade: the side away from the sun, under the jaw, the eyes'
     hollows; the muzzle rising out of the face, lit down its bridge and
     shaded along its sides; the whisker pads full under the nose */
  ptGlow(c, 75, 50, 9, 15, SH, 0.42);
  ptGlow(c, 26, 50, 7, 12, SH, 0.16);
  [-1, 1].forEach(function (s) {
    ptGlow(c, 50 + s * 10.4, 41, 7.4, 5.4, SH, 0.3);
    ptGlow(c, 50 + s * 7.2, 52.6, 3.2, 8.8, SH, 0.48, s * 0.12);
    ptGlow(c, 50 + s * 6.4, 62, 4.2, 2, SH, 0.3);                  // under the whisker pads
    ptGlow(c, 50 + s * 3.8, 59.4, 3.4, 2.6, '255,255,255', 0.7);
  });
  ptGlow(c, 49.2, 49, 2.6, 7.4, '255,255,255', 0.85);
  ptGlow(c, 54.4, 56.4, 2.4, 5.4, SH, 0.28);
  ptGlow(c, 50, 64.2, 10, 2.2, SH, 0.4);                           // the jaw's shade over the chin's fur
  ptGlow(c, 50, 67, 14, 5, '246,234,210', 0.3);                   // and the faint cream of the coat there
  ptGlow(c, 48.8, 70.2, 2.6, 3, '255,255,255', 0.7);
  /* the cheeks' fur parting into locks: a lit ridge with its shade, soft */
  [-1, 1].forEach(function (s) {
    for (var q = 0; q < 7; q++) {
      var y0 = 44 + q * 2.6, x0 = 50 + s * (13 + q * 0.9 + ptH(q * 2.3 + s) * 2.2);
      var P = [[x0, y0], [x0 + s * 4.6, y0 + 2.4], [x0 + s * 9.4, y0 + 5.6 + q * 0.3]];
      c.strokeStyle = 'rgba(' + SH + ',.28)'; c.lineWidth = 1.1; ptCurve(c, P.map(function (z) { return [z[0] + 0.5, z[1] + 0.8]; }), true); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.8; ptCurve(c, P, true); c.stroke();
    }
  });
  /* and the chin's, three locks falling */
  c.strokeStyle = 'rgba(' + SH + ',.4)'; c.lineWidth = 0.45; c.lineCap = 'round'; c.beginPath();
  [[-2.6, 0.3], [0, 0], [2.6, -0.3]].forEach(function (q) { c.moveTo(50 + q[0], 66.4); c.quadraticCurveTo(50 + q[0] * 1.1 + q[1], 69.4, 50 + q[0] * 0.8 + q[1] * 2, 72.6); });
  c.stroke();
  c.restore();
  /* the outline: only round the outside, and soft, so nothing inside the
     face is cut off from the rest; then the fringe's light tufts over it */
  c.strokeStyle = 'rgba(70,84,108,.55)'; c.lineWidth = 0.5; face(); c.stroke();
  ptTufts(c, FW, W, 3.8, 0.85, 1, 76, fringe, 0.8);
  ptTufts(c, FW, b[1], 1.8, 0.55, 0.9, 77, function (x, y) { return y <= 38; }, 0.1);
  ptTufts(c, FW, W, 1.6, 0.5, 0.8, 78, function (x, y) { return y <= 38; }, 0.1);

  var iris = S.eye || '#c8963a';
  ptAlmond(c, 40, 41.2, 4.6, 2.9, 0.24, -1, { iris: iris, ring: '#6a4210', white: '#2c2420' });
  ptAlmond(c, 60, 41.2, 4.6, 2.9, 0.24, 1, { iris: iris, ring: '#6a4210', white: '#2c2420' });
  /* a fox's eyes are lined in black: the rim running past the outer corner
     in a point, and a short dark line from the inner corner toward the
     muzzle */
  [-1, 1].forEach(function (s) {
    c.strokeStyle = 'rgba(20,18,22,.8)'; c.lineCap = 'round'; c.lineWidth = 0.5; c.beginPath();
    c.moveTo(50 + s * 14.4, 39.6); c.quadraticCurveTo(50 + s * 15.4, 39.6, 50 + s * 16.2, 39.2); c.stroke();
    c.strokeStyle = 'rgba(70,74,90,.55)'; c.lineWidth = 0.6; c.beginPath();
    c.moveTo(50 + s * 5.6, 42.6); c.quadraticCurveTo(50 + s * 5.4, 44.6, 50 + s * 5.9, 46.4); c.stroke();
  });
  /* glad: the fur of the cheeks pushing the lower lids up */
  [-1, 1].forEach(function (s) {
    c.save(); c.translate(50 + s * 10, 41.2); c.scale(s, 1); c.rotate(-0.24);
    var lid = function () { c.beginPath(); c.moveTo(-5.6, 2.7); c.quadraticCurveTo(0, 0.3, 5.6, 1.4); c.quadraticCurveTo(0, 5.2, -5.6, 2.7); c.closePath(); };
    c.fillStyle = W; lid(); c.fill();
    c.strokeStyle = '#0b0907'; c.lineWidth = 0.55; c.beginPath(); c.moveTo(-4.9, 2.3); c.quadraticCurveTo(0, 0.5, 5, 1.2); c.stroke();
    c.strokeStyle = 'rgba(' + SH + ',.5)'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(-3.4, 3.7); c.quadraticCurveTo(0, 2.5, 3.6, 2.9); c.stroke();
    c.restore();
  });

  /* whisker pits and long white whiskers, a small black nose */
  c.fillStyle = 'rgba(90,104,128,.5)';
  [-1, 1].forEach(function (s) {
    for (var r = 0; r < 3; r++) for (var k = 0; k < 3; k++) { ptEll(c, 50 + s * (2.6 + k * 1.1 + r * 0.3), 59 + r * 1 + k * 0.2, 0.24, 0.2); c.fill(); }
  });
  if (!o.masked) {                     // under the kitsune's mask they would stick out past it (the owner, 22 Dec 2026)
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 0.3; c.beginPath();
    [-1, 1].forEach(function (s) { [0, 1, 2, 3].forEach(function (k) { var y0 = 59.2 + k * 0.9; c.moveTo(50 + s * (3.6 + k * 0.7), y0); c.quadraticCurveTo(50 + s * (13 + k * 2), y0 - 1.6 + k * 0.8, 50 + s * (24 + k * 1.6), y0 - 1 + k * 2.6); }); });
    c.stroke();
    c.strokeStyle = 'rgba(70,84,108,.55)'; c.lineWidth = 0.2; c.beginPath();
    [-1, 1].forEach(function (s) { [0, 1, 2, 3].forEach(function (k) { var y0 = 59.2 + k * 0.9; c.moveTo(50 + s * (3.6 + k * 0.7), y0 + 0.3); c.quadraticCurveTo(50 + s * (13 + k * 2), y0 - 1.3 + k * 0.8, 50 + s * (24 + k * 1.6), y0 - 0.7 + k * 2.6); }); });
    c.stroke();
  }
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.25; c.beginPath();       // the whiskers over the eyes
  [-1, 1].forEach(function (s) { [0, 1, 2].forEach(function (k) { var x0 = 50 + s * (8 + k * 1.6), y0 = 36.4 - k * 0.3; c.moveTo(x0, y0); c.quadraticCurveTo(x0 + s * 3, y0 - 3.4, x0 + s * (6 + k), y0 - 5.6 + k * 0.6); }); });
  c.stroke();
  var br = c.createLinearGradient(0, 45, 0, 56);                    // the bridge of the nose a little greyer
  br.addColorStop(0, 'rgba(150,160,178,0)'); br.addColorStop(1, 'rgba(150,160,178,.4)');
  c.fillStyle = br; c.beginPath(); c.moveTo(48.4, 45); c.quadraticCurveTo(50, 44.4, 51.6, 45); c.lineTo(51.4, 55.6); c.lineTo(48.6, 55.6); c.closePath(); c.fill();
  ptLeatherNose(c, 50, 57.6, 3.1, S.nose || '#121418');
  /* a fox's smile: the mouth closed, its line running back along the
     muzzle and turning up at the corners */
  c.strokeStyle = '#1a1c22'; c.lineCap = 'round'; c.lineWidth = 0.55; c.beginPath();
  c.moveTo(50, 60.4); c.lineTo(50, 62.2);
  c.moveTo(50, 62.2); c.bezierCurveTo(48.4, 63.6, 46.2, 63.6, 44.6, 62.2);
  c.moveTo(50, 62.2); c.bezierCurveTo(51.6, 63.6, 53.8, 63.6, 55.4, 62.2);
  c.stroke();
  c.lineWidth = 0.42; c.beginPath();
  c.moveTo(44.6, 62.2); c.quadraticCurveTo(43.9, 61.6, 43.9, 60.8);
  c.moveTo(55.4, 62.2); c.quadraticCurveTo(56.1, 61.6, 56.1, 60.8);
  c.stroke();
  c.fillStyle = 'rgba(' + SH + ',.35)'; ptEll(c, 50, 65.2, 3.6, 1.2); c.fill();  // the chin's shade
  if (o.masked) c.restore();
};
/* The pika (18 Dec 2026, the first friend after the tutorial): a round
   face on a round body, the ears his mark: big, round and upright, a
   cream rim round each; dark eyes, bigger than a lemming's beads, a pale
   snout with a small dark nose, and long dark whiskers. The face is one
   shape (the owner's rule for the fox, 16 Dec 2026): the snout by its
   paler fur only. */
PORTRAIT.pika = function (c, S) {
  var b = S.body;
  ptBust(c, b, { front: S.mark, fw: 16 });
  /* the ears, behind the head: the cream rim, the furred back, the opening */
  [-1, 1].forEach(function (s) {
    var ex = 50 + s * 21, ey = 28;
    c.fillStyle = 'rgba(15,22,40,.25)'; ptEll(c, ex + 1.2, ey + 1.6, 12, 12.6, s * 0.25); c.fill();
    c.fillStyle = S.earRim; ptEll(c, ex, ey, 12, 12.6, s * 0.25); c.fill();
    c.strokeStyle = ptOutlineCol(b[2]); c.lineWidth = 0.9; c.stroke();
    c.fillStyle = ptRound(c, ex, ey + 0.8, 9.8, 10.4, [ptLit(b[1], 0.1), b[1], b[2]]); ptEll(c, ex + s * 0.4, ey + 0.8, 9.8, 10.4, s * 0.25); c.fill();
    var ig = c.createRadialGradient(ex + s * 1.2, ey + 2.4, 0.5, ex + s * 0.8, ey + 2, 7);
    ig.addColorStop(0, ptLit(S.earIn, -0.15)); ig.addColorStop(1, S.earIn);
    c.fillStyle = ig; ptEll(c, ex + s * 0.8, ey + 2, 6.4, 7, s * 0.25); c.fill();
  });
  ptHead(c, 50, 50, 26, 23, b, true);
  ptMuzzle(c, 50, 59, 10.6, 7.6, S.mark);
  ptEyes(c, 50, 46.6, 11.6, 4.8, { iris: '#160f0a' });
  ptNose(c, 50, 55.6, 2.6, '#4a3028');
  c.strokeStyle = 'rgba(70,46,30,.55)'; c.lineWidth = 0.6; c.beginPath();
  c.moveTo(50, 57.6); c.lineTo(50, 60); c.moveTo(46.8, 60.8); c.quadraticCurveTo(50, 62.4, 53.2, 60.8); c.stroke();
  ptWhiskers(c, 50, 58.6, 'rgba(36,26,18,.72)', 17);
};

function ptWith(S, pal) { var o = {}, k; for (k in S) o[k] = S[k]; for (k in pal) o[k] = pal[k]; return o; }
var PORTRAIT_ALT = {};

/* Snowcap the zombie: green and blotched, a scar stitched over his head, a
   dirty bandage round his neck, one eye dead and milky, the other yellow and
   bloodshot, and flies */
PORTRAIT_ALT.zombie = function (c, S) {
  var Z = ptWith(S, { body: ['#8ea67e', '#5b7550', '#2c3d27'], flipper: ['#86a076', '#52704a', '#2a3a25'] });
  PORTRAIT.snowcap(c, Z, { ring: '#e4ead8', dead: true, veins: true, iris: '#9aa018', cheek: 'rgba(70,40,90,.3)', beak: '#55513e', chest: function (cc) {
    /* the bandage round his neck, two turns, knotted, its ends hanging */
    var bd = function (y, dy) { cc.beginPath(); cc.moveTo(22, y); cc.quadraticCurveTo(50, y + 12 + dy, 78, y); cc.lineTo(78, y + 6); cc.quadraticCurveTo(50, y + 18 + dy, 22, y + 6); cc.closePath(); };
    cc.fillStyle = 'rgba(15,22,40,.3)'; bd(69.4, 0); cc.fill();
    var bg = cc.createLinearGradient(0, 66, 0, 84); bg.addColorStop(0, '#f2ecd8'); bg.addColorStop(1, '#bdb294');
    cc.fillStyle = bg; bd(67, 0); cc.fill(); bd(72.6, 1); cc.fill();
    cc.strokeStyle = 'rgba(110,90,60,.45)'; cc.lineWidth = 0.5; bd(67, 0); cc.stroke(); bd(72.6, 1); cc.stroke();
    cc.fillStyle = 'rgba(140,110,60,.35)'; [[36, 74, 2.4], [58, 79, 3], [66, 74, 1.8]].forEach(function (d) { ptEll(cc, d[0], d[1], d[2], d[2] * 0.6); cc.fill(); });
    cc.fillStyle = '#d8cfb4'; ptEll(cc, 64, 79, 3.4, 2.6, 0.3); cc.fill();
    cc.beginPath(); cc.moveTo(63, 80); cc.quadraticCurveTo(66, 88, 63, 96); cc.lineTo(66, 96); cc.quadraticCurveTo(69, 88, 66, 80); cc.closePath(); cc.fill();
    cc.beginPath(); cc.moveTo(66, 80); cc.quadraticCurveTo(73, 86, 74, 93); cc.lineTo(76.4, 92); cc.quadraticCurveTo(74, 84, 67, 79); cc.closePath(); cc.fill();
  } });
  /* rot on his head, and the stitched scar */
  c.fillStyle = 'rgba(40,60,30,.4)'; [[36, 30, 4], [63, 28, 3], [70, 46, 2.4]].forEach(function (d) { ptEll(c, d[0], d[1], d[2], d[2] * 0.7, 0.5); c.fill(); });
  c.fillStyle = 'rgba(30,20,20,.7)'; ptEll(c, 66, 30, 1.4, 1); c.fill();
  c.strokeStyle = '#3a2a22'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(40, 24); c.quadraticCurveTo(50, 20, 60, 25); c.stroke();
  c.lineWidth = 0.6; c.beginPath(); for (var q = 0; q < 6; q++) { var x = 42 + q * 3.4, y = 22.6 - Math.sin(q / 5 * Math.PI) * 1.4 + q * 0.2; c.moveTo(x - 0.6, y - 1.6); c.lineTo(x + 0.6, y + 1.6); } c.stroke();
  c.strokeStyle = 'rgba(60,30,30,.6)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(34, 38); c.lineTo(44, 48); c.moveTo(35, 41.6); c.lineTo(37.6, 39.4); c.moveTo(38.4, 44.6); c.lineTo(41, 42.4); c.stroke();
  /* flies */
  [[20, 22], [80, 30], [76, 14]].forEach(function (f) {
    c.fillStyle = 'rgba(200,220,240,.55)'; ptEll(c, f[0] - 1.6, f[1] - 1.4, 1.8, 1, 0.5); c.fill(); ptEll(c, f[0] + 1.6, f[1] - 1.4, 1.8, 1, -0.5); c.fill();
    c.fillStyle = '#20242a'; ptEll(c, f[0], f[1], 1.3, 1.6); c.fill();
  });
};

/* Mitten the elf: a green hat, its soft point flopping over and a bell on
   it, his pointed ears out from under the brim, his red scarf */
PORTRAIT_ALT.elf = function (c, S) {
  PORTRAIT.mitten(c, S);
  [-1, 1].forEach(function (s) {
    /* small and pointed, in his own colour, a pink inside (big and dark
       they made him a cat) */
    var ear = function (dx, dy) { c.beginPath(); c.moveTo(50 + s * 26 + dx, 37 + dy); c.quadraticCurveTo(50 + s * 33 + dx, 32 + dy, 50 + s * 37 + dx, 25 + dy); c.quadraticCurveTo(50 + s * 34 + dx, 37 + dy, 50 + s * 28 + dx, 43 + dy); c.closePath(); };
    c.fillStyle = 'rgba(15,22,40,.25)'; ear(1, 1.4); c.fill();
    c.fillStyle = ptRound(c, 50 + s * 31, 34, 6, 6, [ptLit(S.body[0], 0.2), S.body[0], S.body[1]]); ear(0, 0); c.fill();
    c.fillStyle = 'rgba(250,180,180,.65)'; c.beginPath(); c.moveTo(50 + s * 27.4, 38); c.quadraticCurveTo(50 + s * 32.4, 34, 50 + s * 35, 28.6); c.quadraticCurveTo(50 + s * 32.6, 37, 50 + s * 28.6, 41); c.closePath(); c.fill();
  });
  var dark = '#17682e', light = '#25913f';
  /* the point, flopping over to his left, and its bell */
  var pt = function (dx, dy) { c.beginPath(); c.moveTo(34 + dx, 26 + dy); c.bezierCurveTo(36 + dx, 6 + dy, 60 + dx, -2 + dy, 78 + dx, 10 + dy); c.quadraticCurveTo(82 + dx, 18 + dy, 80 + dx, 24 + dy); c.quadraticCurveTo(70 + dx, 12 + dy, 58 + dx, 14 + dy); c.quadraticCurveTo(62 + dx, 20 + dy, 66 + dx, 26 + dy); c.closePath(); };
  c.fillStyle = 'rgba(15,22,40,.3)'; pt(1.4, 1.8); c.fill();
  var hg = c.createLinearGradient(34, 4, 74, 28); hg.addColorStop(0, ptLit(light, 0.15)); hg.addColorStop(1, dark);
  c.fillStyle = hg; pt(0, 0); c.fill();
  c.strokeStyle = 'rgba(8,48,20,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(46, 12); c.quadraticCurveTo(52, 18, 54, 26); c.moveTo(58, 8); c.quadraticCurveTo(62, 14, 62, 20); c.stroke();
  c.fillStyle = 'rgba(15,22,40,.3)'; ptEll(c, 81.6, 27.4, 3.6, 3.6); c.fill();
  var bl = c.createRadialGradient(79, 24.6, 0.4, 80, 26, 3.6); bl.addColorStop(0, '#fff2b0'); bl.addColorStop(1, '#b8860c');
  c.fillStyle = bl; ptEll(c, 80, 26, 3.4, 3.4); c.fill();
  c.fillStyle = '#6a4a08'; ptEll(c, 80, 27.4, 1.2, 0.6); c.fill();
  /* the brim, a rolled band round his head */
  c.fillStyle = 'rgba(15,22,40,.3)'; c.beginPath(); c.moveTo(22, 30); c.quadraticCurveTo(50, 20, 78, 30); c.lineTo(78, 35); c.quadraticCurveTo(50, 26, 22, 35); c.closePath(); c.fill();
  var rg = c.createLinearGradient(0, 22, 0, 33); rg.addColorStop(0, '#e8483f'); rg.addColorStop(1, '#8e1620');
  c.fillStyle = rg; c.beginPath(); c.moveTo(21, 28); c.quadraticCurveTo(50, 17, 79, 28); c.lineTo(79, 33); c.quadraticCurveTo(50, 23, 21, 33); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,220,200,.45)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(22, 28.4); c.quadraticCurveTo(50, 18, 78, 28.4); c.stroke();
};

/* Puffin the pirate: the pirate's hat as it is known, wings swept up and a
   skull on the front, a patch over his right eye, a gold hoop in his ear
   and the gold-braided collar of a navy coat */
PORTRAIT_ALT.pirate = function (c, S) {
  PORTRAIT.puffin(c, S, { chest: function (cc) {
    [-1, 1].forEach(function (s) {
      cc.fillStyle = '#1c2f52'; cc.beginPath(); cc.moveTo(50 + s * 12, 70); cc.quadraticCurveTo(50 + s * 30, 70, 50 + s * 40, 100); cc.lineTo(50 + s * 14, 100); cc.quadraticCurveTo(50 + s * 18, 84, 50 + s * 12, 70); cc.closePath(); cc.fill();
      cc.strokeStyle = '#d9a83a'; cc.lineWidth = 1.2; cc.beginPath(); cc.moveTo(50 + s * 12.6, 71); cc.quadraticCurveTo(50 + s * 17.6, 84, 50 + s * 14.4, 100); cc.stroke();
      cc.fillStyle = '#f0c858'; [80, 89].forEach(function (y) { ptEll(cc, 50 + s * 18, y, 1.3, 1.3); cc.fill(); });
    });
  } });
  /* the patch, and its strap round his head */
  c.strokeStyle = '#15171d'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(22, 30); c.lineTo(78, 52); c.stroke();
  c.fillStyle = 'rgba(0,0,0,.3)'; ptEll(c, 61.6, 44.6, 8, 7.4, 0.3); c.fill();
  var pg = c.createRadialGradient(58.6, 40, 0.5, 61, 43, 8); pg.addColorStop(0, '#3a3d48'); pg.addColorStop(1, '#0e0f14');
  c.fillStyle = pg; ptEll(c, 61, 43, 7.6, 7, 0.3); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 0.45; c.setLineDash([0.8, 0.8]); ptEll(c, 61, 43, 6, 5.4, 0.3); c.stroke(); c.setLineDash([]);
  /* the gold hoop in his left ear */
  c.strokeStyle = 'rgba(15,22,40,.3)'; c.lineWidth = 1.5; c.beginPath(); c.arc(22.6, 57.4, 3.4, 0, 6.2832); c.stroke();
  c.strokeStyle = '#f0c43c'; c.lineWidth = 1.3; c.beginPath(); c.arc(22, 56, 3.4, 0, 6.2832); c.stroke();
  /* the hat */
  var hat = function (dx, dy) { c.beginPath(); c.moveTo(16 + dx, 32 + dy); c.quadraticCurveTo(13 + dx, 16 + dy, 18 + dx, 6 + dy); c.quadraticCurveTo(30 + dx, 14 + dy, 40 + dx, 12 + dy); c.bezierCurveTo(42 + dx, 2 + dy, 58 + dx, 2 + dy, 60 + dx, 12 + dy); c.quadraticCurveTo(70 + dx, 14 + dy, 82 + dx, 6 + dy); c.quadraticCurveTo(87 + dx, 16 + dy, 84 + dx, 32 + dy); c.quadraticCurveTo(50 + dx, 22 + dy, 16 + dx, 32 + dy); c.closePath(); };
  c.fillStyle = 'rgba(15,22,40,.35)'; hat(1.6, 2); c.fill();
  var hg = c.createLinearGradient(20, 4, 70, 32); hg.addColorStop(0, '#3c3f4a'); hg.addColorStop(0.5, '#1d1e25'); hg.addColorStop(1, '#09090c');
  c.fillStyle = hg; hat(0, 0); c.fill();
  c.strokeStyle = '#e0b440'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(18, 6); c.quadraticCurveTo(30, 14, 40, 12); c.bezierCurveTo(42, 2, 58, 2, 60, 12); c.quadraticCurveTo(70, 14, 82, 6); c.stroke();
  c.strokeStyle = 'rgba(70,46,6,.6)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(16, 31.6); c.quadraticCurveTo(50, 21.6, 84, 31.6); c.stroke();
  var sx = 50, sy = 17;
  c.strokeStyle = '#f2f0e6'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(sx - 5, sy - 3); c.lineTo(sx + 5, sy + 4); c.moveTo(sx + 5, sy - 3); c.lineTo(sx - 5, sy + 4); c.stroke();
  c.fillStyle = '#f2f0e6'; ptEll(c, sx, sy - 0.6, 3.2, 3); c.fill(); c.fillRect(sx - 1.8, sy + 1.6, 3.6, 1.8);
  c.fillStyle = '#15171d'; ptEll(c, sx - 1.2, sy - 0.8, 0.9, 0.9); c.fill(); ptEll(c, sx + 1.2, sy - 0.8, 0.9, 0.9); c.fill();
};

/* the seal of the circus: a pleated ruff round her neck with red pompoms,
   a red clown's nose, and her striped ball balanced over her head */
PORTRAIT_ALT.circus = function (c, S) {
  PORTRAIT.seal(c, S);
  /* the ruff, its pleats fanning round the bottom of her head */
  c.save(); ptClip(c);
  for (var tier = 0; tier < 2; tier++) {
    var R0 = tier ? 26 : 30, N = 15;
    for (var q = 0; q < N; q++) {
      var a0 = Math.PI * (0.08 + q / N * 0.84), a1 = Math.PI * (0.08 + (q + 1) / N * 0.84), am = (a0 + a1) / 2;
      c.fillStyle = tier ? (q % 2 ? '#ffffff' : '#f0ecf6') : (q % 2 ? '#f2eff8' : '#d8d2e6');
      c.beginPath(); c.moveTo(50 + Math.cos(a0) * 16, 62 + Math.sin(a0) * 10); c.lineTo(50 + Math.cos(a0) * R0, 64 + Math.sin(a0) * (R0 * 0.55));
      c.quadraticCurveTo(50 + Math.cos(am) * (R0 + 3), 64 + Math.sin(am) * (R0 * 0.55 + 2), 50 + Math.cos(a1) * R0, 64 + Math.sin(a1) * (R0 * 0.55));
      c.lineTo(50 + Math.cos(a1) * 16, 62 + Math.sin(a1) * 10); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(90,86,130,.4)'; c.lineWidth = 0.4; c.stroke();
    }
  }
  c.fillStyle = '#e23a3a';
  for (q = 0; q < 8; q++) { var ap = Math.PI * (0.12 + q / 7 * 0.76); ptEll(c, 50 + Math.cos(ap) * 31.6, 64 + Math.sin(ap) * 18.6, 1.6, 1.6); c.fill(); }
  c.restore();
  /* the clown's nose over her own */
  c.fillStyle = 'rgba(0,0,0,.3)'; ptEll(c, 51, 55.6, 4.4, 3.6); c.fill();
  var ng = c.createRadialGradient(48.6, 52, 0.4, 50, 54, 4.4); ng.addColorStop(0, '#ff8a80'); ng.addColorStop(0.6, '#e2262a'); ng.addColorStop(1, '#8a0e14');
  c.fillStyle = ng; ptEll(c, 50, 54, 4.2, 4); c.fill();
  c.fillStyle = 'rgba(255,255,255,.7)'; ptEll(c, 48.6, 52.4, 1.2, 0.7, -0.5); c.fill();
  /* the ball, up over her head */
  var bx = 50, by = 12, br = 11;
  c.fillStyle = 'rgba(15,22,40,.25)'; ptEll(c, bx + 2, by + 3, br, br * 0.9); c.fill();
  var cols = ['#e23a3a', '#f4c62c', '#2f7fe0', '#ffffff', '#2fbf6e', '#f4c62c'];
  for (var k = 0; k < 6; k++) { c.fillStyle = cols[k]; c.beginPath(); c.moveTo(bx, by); c.arc(bx, by, br, k / 6 * 6.2832 + 0.4, (k + 1) / 6 * 6.2832 + 0.4); c.closePath(); c.fill(); }
  var bs = c.createRadialGradient(bx - 3.6, by - 4, 0.5, bx, by, br); bs.addColorStop(0, 'rgba(255,255,255,.55)'); bs.addColorStop(0.45, 'rgba(255,255,255,0)'); bs.addColorStop(1, 'rgba(20,30,60,.38)');
  c.fillStyle = bs; ptEll(c, bx, by, br, br); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 0.7; ptEll(c, bx, by, br, br); c.stroke();
};

/* the pika explorer (redrawn 18 Dec 2026, the owner: the goggles sat on
   his ears, more detail; then "check the goggles from scratch"): the blue
   sleeping mat rolled across his back, showing past both shoulders; the
   goggles over his eyes, their strap round his head (on the hill none); the rucksack's
   shoulder straps with their buckles and a chest strap across between
   them; the pennant over his left shoulder, a white mountain on it */
PORTRAIT_ALT.explorer = function (c, S) {
  /* the mat, rolled, behind him: drawn first, so the bust covers its
     middle and its two rolled ends show past his shoulders */
  c.save(); ptClip(c);
  var X0 = 9, X1 = 91, Y0 = 73, Y1 = 90, YM = (Y0 + Y1) / 2, R = (Y1 - Y0) / 2;
  c.fillStyle = 'rgba(15,22,40,.3)'; c.fillRect(X0 + 1, Y0 + 1.4, X1 - X0, Y1 - Y0);
  var mg = c.createLinearGradient(0, Y0, 0, Y1); mg.addColorStop(0, '#8cc8ff'); mg.addColorStop(0.45, '#2f7fd0'); mg.addColorStop(1, '#1a4f8c');
  c.fillStyle = mg; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  c.strokeStyle = 'rgba(15,45,95,.45)'; c.lineWidth = 0.6; c.beginPath();
  for (var x = X0 + 3; x < X1 - 2; x += 3) { c.moveTo(x, Y0 + 0.6); c.lineTo(x, Y1 - 0.6); }
  c.stroke();
  c.strokeStyle = 'rgba(210,235,255,.7)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(X0, Y0 + 2); c.lineTo(X1, Y0 + 2); c.stroke();
  /* the rolled ends: the foam wound round itself */
  [X0, X1].forEach(function (ex) {
    c.fillStyle = '#3d8ad8'; ptEll(c, ex, YM, R * 0.42, R); c.fill();
    c.strokeStyle = 'rgba(15,45,95,.8)'; c.lineWidth = 0.7; ptEll(c, ex, YM, R * 0.42, R); c.stroke();
    c.strokeStyle = 'rgba(15,45,95,.6)'; c.lineWidth = 0.6; c.beginPath();
    for (var t = 0; t < 14; t += 0.2) { var rr = R * (0.92 - t / 16), px = ex + Math.cos(t) * rr * 0.42, py = YM + Math.sin(t) * rr; if (t === 0) c.moveTo(px, py); else c.lineTo(px, py); }
    c.stroke();
  });
  /* its two ties */
  c.fillStyle = '#6a1e14'; c.fillRect(17, Y0 - 0.4, 3, Y1 - Y0 + 0.8); c.fillRect(80, Y0 - 0.4, 3, Y1 - Y0 + 0.8);
  c.restore();
  PORTRAIT.pika(c, S);
  c.save(); ptClip(c);
  /* the pennant's stick and flag over his left shoulder */
  c.strokeStyle = 'rgba(15,22,40,.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(25, 100); c.lineTo(17, 54); c.stroke();
  c.strokeStyle = '#7a5530'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(24, 99); c.lineTo(16, 53); c.stroke();
  c.fillStyle = '#c9a040'; c.beginPath(); c.arc(16, 53, 1.4, 0, 6.2832); c.fill();
  var fg = c.createLinearGradient(16, 55, 2, 64); fg.addColorStop(0, '#ffe066'); fg.addColorStop(1, '#f0a818');
  c.fillStyle = 'rgba(15,22,40,.25)'; c.beginPath(); c.moveTo(17.4, 56); c.quadraticCurveTo(9, 59, 3, 63.6); c.quadraticCurveTo(11, 64.6, 19, 65); c.closePath(); c.fill();
  c.fillStyle = fg; c.beginPath(); c.moveTo(16.4, 55); c.quadraticCurveTo(8, 58, 2, 62.6); c.quadraticCurveTo(10, 63.6, 18, 64); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 0.9; c.beginPath();
  c.moveTo(14.6, 61.4); c.lineTo(11.8, 58.6); c.lineTo(10.2, 60.2); c.lineTo(8.6, 58.8); c.lineTo(6.2, 61.8); c.stroke();
  /* the shoulder straps, their buckles, the chest strap between them */
  [-1, 1].forEach(function (s) {
    var st = function (dx, dy) { c.beginPath(); c.moveTo(50 + s * 18 + dx, 70 + dy); c.quadraticCurveTo(50 + s * 15.4 + dx, 85 + dy, 50 + s * 17.4 + dx, 101 + dy); };
    c.strokeStyle = 'rgba(15,22,40,.3)'; st(1, 1); c.lineWidth = 6; c.stroke();
    c.strokeStyle = '#8c2418'; st(0, 0); c.lineWidth = 5.6; c.stroke();
    c.strokeStyle = '#d8412c'; st(0, 0); c.lineWidth = 4.2; c.stroke();
    c.save(); c.setLineDash([1.4, 1.2]); c.strokeStyle = 'rgba(255,220,200,.6)'; c.lineWidth = 0.5;
    st(-s * 1.5, 0); c.stroke(); st(s * 1.5, 0); c.stroke(); c.restore();
    c.fillStyle = 'rgba(15,22,40,.3)'; c.fillRect(50 + s * 15.9 - 2.6 + 0.8, 79 + 0.8, 5.2, 3);
    c.fillStyle = '#e3c25a'; c.fillRect(50 + s * 15.9 - 2.6, 79, 5.2, 3);
    c.fillStyle = '#8a6a1c'; c.fillRect(50 + s * 15.9 - 1.6, 79.8, 3.2, 1.4);
  });
  c.fillStyle = 'rgba(15,22,40,.3)'; c.fillRect(35.4 + 0.8, 88 + 0.8, 29.2, 2.8);
  c.fillStyle = '#2e3442'; c.fillRect(35.4, 88, 29.2, 2.8);
  c.fillStyle = 'rgba(200,210,230,.35)'; c.fillRect(35.4, 88, 29.2, 0.6);
  c.fillStyle = '#e3c25a'; c.beginPath(); c.moveTo(46, 87.2); c.lineTo(54, 87.2); c.lineTo(55, 89.4); c.lineTo(54, 91.6); c.lineTo(46, 91.6); c.lineTo(45, 89.4); c.closePath(); c.fill();
  c.fillStyle = '#2a2f3a'; c.fillRect(49.4, 87.8, 1.2, 3.2);
  c.restore();
  /* the ski goggles over his eyes, in their place (the owner, 18 Dec
     2026: bigger, no strap at all): one wide mirrored lens in a thick
     frame across his face, inside his head's outline (clear of his ears,
     which show past its edge), a notch over his nose, a foam rim on the
     fur and a contact shadow. The same goggles as on the hill. */
  var GX0 = 50, GY0 = 46, GW = 21.5, GT = 8.4, GB = 7.6;
  /* only here, in the avatar, the strap (the owner, 18 Dec 2026): wide,
     dark with an orange stripe, from each side of the goggles out to the
     edge of his head and round it out of sight (cut just past the
     outline, as a band round a head shows at its edge); a metal clip
     where it goes into the frame */
  c.save(); ptEll(c, 50, 50, 26.7, 23.7); c.clip();
  var strap = function (s, dx, dy) { c.beginPath(); c.moveTo(GX0 + s * (GW - 2) + dx, GY0 - 0.6 + dy); c.quadraticCurveTo(GX0 + s * (GW + 3) + dx, GY0 - 0.2 + dy, GX0 + s * (GW + 8) + dx, GY0 + 1.8 + dy); };
  [-1, 1].forEach(function (s) {
    c.strokeStyle = 'rgba(15,22,40,.3)'; c.lineWidth = 6.2; strap(s, 0.8, 1); c.stroke();
    c.strokeStyle = '#262b36'; c.lineWidth = 5.6; strap(s, 0, 0); c.stroke();
    c.strokeStyle = '#e8642a'; c.lineWidth = 1.4; strap(s, 0, 0); c.stroke();
    c.strokeStyle = 'rgba(190,205,225,.35)'; c.lineWidth = 0.6; strap(s, 0, -2.2); c.stroke();
  });
  c.restore();
  var gog = function (dx, dy, sc) {
    var w = GW * sc, t = GY0 - GT * sc, b = GY0 + GB * sc;
    c.beginPath(); c.moveTo(GX0 - w + dx, GY0 + dy);
    c.quadraticCurveTo(GX0 - w + dx, t + dy, GX0 - w * 0.5 + dx, t + 0.4 + dy);
    c.quadraticCurveTo(GX0 + dx, t - 1.6 * sc + dy, GX0 + w * 0.5 + dx, t + 0.4 + dy);
    c.quadraticCurveTo(GX0 + w + dx, t + dy, GX0 + w + dx, GY0 + dy);
    c.quadraticCurveTo(GX0 + w + dx, b + dy, GX0 + w * 0.42 + dx, b + dy);
    c.quadraticCurveTo(GX0 + dx, b - 6.4 * sc + dy, GX0 - w * 0.42 + dx, b + dy);      // the notch over his nose
    c.quadraticCurveTo(GX0 - w + dx, b + dy, GX0 - w + dx, GY0 + dy); c.closePath();
  };
  c.fillStyle = 'rgba(15,22,40,.32)'; gog(1, 1.4, 1.02); c.fill();             // the contact shadow, close under
  c.fillStyle = '#3a3f4c'; gog(0, 0.7, 1.03); c.fill();                         // the foam rim
  var fr = c.createLinearGradient(0, GY0 - GT, 0, GY0 + GB); fr.addColorStop(0, '#5a6274'); fr.addColorStop(1, '#14171f');
  c.fillStyle = fr; gog(0, 0, 1); c.fill();
  var lg = c.createLinearGradient(GX0 - GW, GY0 - GT, GX0 + GW, GY0 + GB);
  lg.addColorStop(0, '#ffe08a'); lg.addColorStop(0.35, '#ff7a3c'); lg.addColorStop(0.7, '#c2477a'); lg.addColorStop(1, '#5a3ca8');
  c.save(); c.translate(GX0, GY0); c.scale(0.87, 0.78); c.translate(-GX0, -GY0);
  c.fillStyle = lg; gog(0, 0, 1); c.fill();
  gog(0, 0, 1); c.clip();
  c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath();                         // the sky caught in it
  c.moveTo(GX0 - GW, GY0 - 1); c.quadraticCurveTo(GX0 - 6, GY0 - 12, GX0 + 12, GY0 - 9); c.lineTo(GX0 + 10, GY0 - 5.4);
  c.quadraticCurveTo(GX0 - 5, GY0 - 7.4, GX0 - GW + 1.5, GY0 + 3.4); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; ptEll(c, GX0 + 13, GY0 + 3, 3.4, 1.2, -0.3); c.fill();
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 0.8; gog(0, -0.3, 0.99); c.stroke();
  [-1, 1].forEach(function (s) {                                                 // the clips
    var cx = GX0 + s * (GW - 0.4);
    c.fillStyle = 'rgba(15,22,40,.3)'; c.fillRect(cx - 1.6 + 0.6, GY0 - 3.4 + 0.8, 3.2, 6.4);
    var cg = c.createLinearGradient(cx - 1.6, 0, cx + 1.6, 0); cg.addColorStop(0, '#e8edf4'); cg.addColorStop(1, '#8a94a4');
    c.fillStyle = cg; c.fillRect(cx - 1.6, GY0 - 3.4, 3.2, 6.4);
  });
};
/* the lemming miner: a yellow hard hat with a lamp on the front, its beam
   up and out, coal dust on his face, and a pickaxe over his shoulder */
PORTRAIT_ALT.miner = function (c, S) {
  PORTRAIT.lemming(c, S);
  /* the pickaxe over his right shoulder */
  c.save(); ptClip(c);
  c.strokeStyle = 'rgba(15,22,40,.3)'; c.lineWidth = 3; c.beginPath(); c.moveTo(70, 100); c.lineTo(86, 56); c.stroke();
  c.strokeStyle = '#8a5a2c'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(68.6, 99); c.lineTo(84.6, 55); c.stroke();
  c.strokeStyle = '#555a64'; c.lineWidth = 3; c.beginPath(); c.moveTo(74, 52); c.quadraticCurveTo(86, 52, 96, 62); c.stroke();
  c.strokeStyle = '#b8bec8'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(75, 51); c.quadraticCurveTo(86, 51, 95, 60.6); c.stroke();
  c.restore();
  /* coal dust */
  [[36, 52, 4], [63, 50, 3.4], [56, 33, 2.6]].forEach(function (b) { var g = c.createRadialGradient(b[0], b[1], 0.2, b[0], b[1], b[2]); g.addColorStop(0, 'rgba(30,24,20,.42)'); g.addColorStop(1, 'rgba(30,24,20,0)'); c.fillStyle = g; ptEll(c, b[0], b[1], b[2], b[2]); c.fill(); });
  /* the beam */
  var lg = c.createLinearGradient(50, 16, 50, -10); lg.addColorStop(0, 'rgba(255,240,170,.55)'); lg.addColorStop(1, 'rgba(255,240,170,0)');
  c.fillStyle = lg; c.beginPath(); c.moveTo(47, 16); c.lineTo(32, -6); c.lineTo(68, -6); c.lineTo(53, 16); c.closePath(); c.fill();
  /* the hat: a dome with a ridge and a brim */
  c.fillStyle = 'rgba(15,22,40,.3)'; ptEll(c, 51.4, 33.4, 29, 6); c.fill();
  var br = c.createLinearGradient(0, 28, 0, 36); br.addColorStop(0, '#f6cc2c'); br.addColorStop(1, '#a87a08');
  c.fillStyle = br; ptEll(c, 50, 32, 29, 5.4); c.fill();
  var dg = c.createRadialGradient(42, 16, 1, 50, 26, 22); dg.addColorStop(0, '#fff4b0'); dg.addColorStop(0.5, '#f2c21c'); dg.addColorStop(1, '#b8860c');
  c.fillStyle = dg; c.beginPath(); c.moveTo(29, 31); c.bezierCurveTo(29, 8, 71, 8, 71, 31); c.quadraticCurveTo(50, 35, 29, 31); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(150,110,10,.6)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(50.6, 13.6); c.lineTo(50.6, 32); c.stroke();
  c.strokeStyle = 'rgba(255,250,210,.8)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(49.4, 13.8); c.lineTo(49.4, 31.6); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.35)'; ptEll(c, 39, 20, 5, 2.4, -0.6); c.fill();
  /* the lamp */
  c.fillStyle = '#3e4048'; ptEll(c, 50, 22, 5, 4.4); c.fill();
  var lp = c.createRadialGradient(50, 21.6, 0.3, 50, 22, 5); lp.addColorStop(0, 'rgba(255,252,220,1)'); lp.addColorStop(0.6, 'rgba(255,240,170,.9)'); lp.addColorStop(1, 'rgba(255,240,170,0)');
  c.fillStyle = lp; ptEll(c, 50, 22, 4.4, 3.8); c.fill();
};

/* the musk ox viking: a steel helmet on his head with a bronze crest, his
   own horns coming out through it, a fur collar and a red cloak */
PORTRAIT_ALT.viking = function (c, S) {
  var b = S.body;
  ptBust(c, b, { fur: false, w: 42, chest: function (cc) {
    var cg = cc.createLinearGradient(0, 70, 0, 100); cg.addColorStop(0, '#c23038'); cg.addColorStop(1, '#5a0e14');
    cc.fillStyle = cg; cc.beginPath(); cc.moveTo(8, 100); cc.quadraticCurveTo(14, 74, 50, 72); cc.quadraticCurveTo(86, 74, 92, 100); cc.closePath(); cc.fill();
    cc.strokeStyle = 'rgba(60,0,8,.45)'; cc.lineWidth = 0.9; cc.beginPath(); [26, 38, 62, 74].forEach(function (x) { cc.moveTo(x, 80); cc.quadraticCurveTo(x + (x < 50 ? -2 : 2), 90, x + (x < 50 ? -4 : 4), 100); }); cc.stroke();
    for (var k = 0; k <= 12; k++) {
      var t = k / 12, fx = 18 + t * 64, fy = 76 - Math.sin(t * Math.PI) * 5;
      cc.fillStyle = 'rgba(15,22,40,.3)'; ptEll(cc, fx + 1, fy + 1.4, 4.2, 4.2); cc.fill();
    }
    for (k = 0; k <= 12; k++) {
      var t2 = k / 12, fx2 = 18 + t2 * 64, fy2 = 76 - Math.sin(t2 * Math.PI) * 5;
      var fg = cc.createRadialGradient(fx2 - 1.2, fy2 - 1.3, 0.3, fx2, fy2, 4.2); fg.addColorStop(0, '#d8c8b0'); fg.addColorStop(1, '#6a5a46');
      cc.fillStyle = fg; ptEll(cc, fx2, fy2, 4, 4); cc.fill();
    }
  } });
  ptOxFace(c, S, b, false);   // the musk ox's long face, as without the skin
  /* the helmet over his brow */
  c.fillStyle = 'rgba(15,22,40,.35)'; c.beginPath(); c.moveTo(25, 40); c.bezierCurveTo(25, 12, 75, 12, 75, 40); c.quadraticCurveTo(50, 46, 25, 40); c.closePath(); c.fill();
  var hg = c.createRadialGradient(40, 18, 1, 50, 30, 28); hg.addColorStop(0, '#f6f8fb'); hg.addColorStop(0.45, '#a2a8b2'); hg.addColorStop(1, '#454a53');
  c.fillStyle = hg; c.beginPath(); c.moveTo(24, 38); c.bezierCurveTo(24, 10, 76, 10, 76, 38); c.quadraticCurveTo(50, 43, 24, 38); c.closePath(); c.fill();
  c.strokeStyle = '#b07c30'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(24.4, 37.6); c.quadraticCurveTo(50, 42.6, 75.6, 37.6); c.stroke();
  c.strokeStyle = 'rgba(255,226,160,.6)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(25, 36.6); c.quadraticCurveTo(50, 41.4, 75, 36.6); c.stroke();
  c.strokeStyle = '#c0903e'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(50, 14); c.lineTo(50, 46); c.stroke();
  c.strokeStyle = 'rgba(255,232,175,.75)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(49, 15); c.lineTo(49, 45); c.stroke();
  c.fillStyle = '#ead8aa'; [20, 26, 32].forEach(function (y) { ptEll(c, 51.6, y, 0.7, 0.7); c.fill(); }); [32, 68].forEach(function (x) { ptEll(c, x, 38.6, 0.7, 0.7); c.fill(); });
  c.fillStyle = 'rgba(255,255,255,.45)'; ptEll(c, 38, 21, 5, 2.4, -0.6); c.fill();
  /* his horns, out through the sides of it, in bronze sleeves */
  c.save(); c.beginPath(); c.rect(0, 0, 100, 100); c.ellipse(50, 30, 16, 20, 0, 0, 6.2832); c.clip('evenodd');
  ptOxHorns(c, S.antler);
  c.restore();
  [-1, 1].forEach(function (s) {
    var bz = c.createLinearGradient(50 + s * 15, 0, 50 + s * 19, 0); bz.addColorStop(0, '#f0c878'); bz.addColorStop(1, '#6a4a18');
    c.fillStyle = bz; ptEll(c, 50 + s * 17, 27, 2.6, 5.4, s * 0.3); c.fill();
  });
};

/* Bubbles the astronaut: a white helmet round his head with a clear visor,
   his face behind it, a neck ring, and an aerial with a red light */
PORTRAIT_ALT.astro = function (c, S) {
  var A = ptWith(S, { body: ['#9aa6b8', '#6f7b8e', '#3e4757'], flipper: ['#a6b0c0', '#788396', '#424b5a'] });
  PORTRAIT.bubbles(c, A, { noBubble: true, chest: function (cc) {
    cc.fillStyle = 'rgba(15,22,40,.3)'; ptEll(cc, 29.6, 89.4, 4.4, 4.4); cc.fill();
    cc.fillStyle = '#1e3a7a'; ptEll(cc, 28.6, 88, 4.2, 4.2); cc.fill(); cc.strokeStyle = '#e8eef6'; cc.lineWidth = 0.7; cc.stroke();
    ptStar(cc, 28.6, 88, 2.4, '#ffd23a');
    [-1, 1].forEach(function (s) { cc.strokeStyle = '#c4ccd8'; cc.lineWidth = 3; cc.beginPath(); cc.moveTo(50 + s * 18, 94); cc.quadraticCurveTo(50 + s * 26, 82, 50 + s * 22, 74); cc.stroke(); cc.strokeStyle = 'rgba(70,80,96,.6)'; cc.setLineDash([0.6, 1.2]); cc.stroke(); cc.setLineDash([]); });
  } });
  /* the shell, with a window cut for the visor */
  c.save(); c.beginPath(); c.rect(0, 0, 100, 100); c.ellipse(50, 47, 23, 19, 0, 0, 6.2832); c.clip('evenodd');
  c.fillStyle = 'rgba(15,22,40,.3)'; ptEll(c, 52, 47, 34, 33); c.fill();
  var sh = c.createRadialGradient(38, 28, 2, 50, 45, 34); sh.addColorStop(0, '#ffffff'); sh.addColorStop(0.55, '#e2e7ef'); sh.addColorStop(0.86, '#a7b1c1'); sh.addColorStop(1, '#6c768a');
  c.fillStyle = sh; ptEll(c, 50, 45, 33, 32); c.fill();
  c.strokeStyle = '#4a5468'; c.lineWidth = 0.8; c.stroke();
  c.restore();
  /* the visor glass over his face */
  var gl = c.createRadialGradient(46, 44, 2, 50, 47, 24); gl.addColorStop(0, 'rgba(190,225,255,.06)'); gl.addColorStop(0.7, 'rgba(150,200,255,.14)'); gl.addColorStop(1, 'rgba(40,64,110,.4)');
  c.fillStyle = gl; ptEll(c, 50, 47, 23, 19); c.fill();
  c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(31, 42); c.quadraticCurveTo(33, 31, 45, 29); c.quadraticCurveTo(36, 33, 34, 44); c.closePath(); c.fill();
  c.strokeStyle = '#3e4757'; c.lineWidth = 2.2; ptEll(c, 50, 47, 23.6, 19.6); c.stroke();
  c.strokeStyle = 'rgba(220,180,90,.75)'; c.lineWidth = 0.5; ptEll(c, 50, 47, 22.8, 18.8); c.stroke();
  /* the neck ring */
  c.strokeStyle = '#98a2b4'; c.lineWidth = 3; c.beginPath(); c.moveTo(22, 72); c.quadraticCurveTo(50, 84, 78, 72); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(23, 71); c.quadraticCurveTo(50, 82.6, 77, 71); c.stroke();
  /* the aerial and its light */
  c.strokeStyle = '#3a4252'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(72, 20); c.quadraticCurveTo(74, 10, 80, 3); c.stroke();
  var bgl = c.createRadialGradient(80, 3, 0.2, 80, 3, 6); bgl.addColorStop(0, 'rgba(255,90,70,.8)'); bgl.addColorStop(1, 'rgba(255,90,70,0)');
  c.fillStyle = bgl; ptEll(c, 80, 3, 6, 6); c.fill();
  c.fillStyle = '#ff4a3a'; ptEll(c, 80, 3, 2.2, 2.2); c.fill();
  c.fillStyle = '#5e6878'; ptEll(c, 72, 20.6, 2.6, 1.6); c.fill();
};

/* the otter lifeguard: wet, in a red suit with a white cross, black
   sunglasses, a whistle on a red cord and cream on her nose */
PORTRAIT_ALT.lifeguard = function (c, S) {
  PORTRAIT.otter(c, S);
  /* her red suit over her front, up to straps at her neck */
  c.save(); ptClip(c);
  var sg = c.createLinearGradient(30, 70, 70, 100); sg.addColorStop(0, '#d42a32'); sg.addColorStop(1, '#6e0a12');
  c.fillStyle = sg; c.beginPath(); c.moveTo(22, 100); c.quadraticCurveTo(26, 80, 34, 74); c.lineTo(40, 76); c.quadraticCurveTo(50, 82, 60, 76); c.lineTo(66, 74); c.quadraticCurveTo(74, 80, 78, 100); c.closePath(); c.fill();
  c.fillStyle = '#fbfaf6'; c.fillRect(46.4, 84, 7.2, 14); c.fillRect(43, 87.4, 14, 7.2);
  c.restore();
  /* the whistle on its cord */
  c.strokeStyle = '#d62a2a'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(36, 72); c.quadraticCurveTo(38, 80, 42, 82); c.stroke();
  c.fillStyle = 'rgba(15,22,40,.3)'; ptEll(c, 43, 84.4, 2.4, 1.8); c.fill();
  var wg = c.createLinearGradient(40, 81, 45, 85); wg.addColorStop(0, '#ffffff'); wg.addColorStop(1, '#8a92a0');
  c.fillStyle = wg; ptEll(c, 42.4, 83, 2.6, 1.8, 0.3); c.fill();
  /* sun cream on her nose */
  c.fillStyle = 'rgba(255,255,255,.95)'; ptEll(c, 50, 53, 3.6, 1.6); c.fill();
  /* the sunglasses: thick black frames, the tops swept up at the corners */
  var lens = function (s, grow) { var ox = 50 + s * 11, oy = 43, g2 = grow || 0;
    c.beginPath(); c.moveTo(ox - s * (7 + g2), oy - 4.6 - g2); c.lineTo(ox + s * (8.4 + g2), oy - 6 - g2);
    c.quadraticCurveTo(ox + s * (8.8 + g2), oy + 2, ox + s * (5 + g2), oy + 5 + g2); c.quadraticCurveTo(ox, oy + 6.4 + g2, ox - s * (6 + g2), oy + 3.6 + g2);
    c.quadraticCurveTo(ox - s * (7.4 + g2), oy - 1, ox - s * (7 + g2), oy - 4.6 - g2); c.closePath(); };
  [-1, 1].forEach(function (s) { c.fillStyle = 'rgba(15,22,40,.3)'; c.save(); c.translate(1, 1.4); lens(s, 1.3); c.restore(); c.fill(); });
  [-1, 1].forEach(function (s) {
    c.fillStyle = '#17181d'; lens(s, 1.3); c.fill();
    var lg = c.createLinearGradient(50 + s * 11 - 6, 38, 50 + s * 11 + 6, 48); lg.addColorStop(0, '#4e6458'); lg.addColorStop(0.5, '#1c2620'); lg.addColorStop(1, '#070a08');
    c.fillStyle = lg; lens(s, 0); c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(50 + s * 11 - 4.6, 40); c.lineTo(50 + s * 11 - 1, 38.6); c.lineTo(50 + s * 11 - 4.2, 46); c.lineTo(50 + s * 11 - 5.8, 44.6); c.closePath(); c.fill();
  });
  c.strokeStyle = '#17181d'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(44, 40.4); c.quadraticCurveTo(50, 38.4, 56, 40.4); c.stroke();
  /* water beads on her fur */
  [[30, 36, 1.4], [68, 32, 1.1], [62, 64, 1], [34, 66, 1.2], [56, 26, 1]].forEach(function (d) {
    c.fillStyle = 'rgba(25,32,48,.22)'; ptEll(c, d[0] + 0.5, d[1] + 0.7, d[2], d[2]); c.fill();
    var dg = c.createRadialGradient(d[0] - d[2] * 0.35, d[1] - d[2] * 0.35, 0.1, d[0], d[1], d[2]); dg.addColorStop(0, 'rgba(255,255,255,.7)'); dg.addColorStop(1, 'rgba(50,90,140,.5)');
    c.fillStyle = dg; ptEll(c, d[0], d[1], d[2], d[2]); c.fill();
  });
};

/* the magician's rabbit: white, her ear tips grey, a black cape with a
   high collar lined in red, and playing cards and sparkles about her */
PORTRAIT_ALT.magic = function (c, S) {
  var M = ptWith(S, { body: ['#ffffff', '#e6e8ee', '#b2b7c4'], flipper: ['#fbfbfd', '#e2e5ec', '#aeb3c0'], mark: '#ffffff' });
  PORTRAIT.hare(c, M, { earTip: '#b4bbc8' });
  c.save(); ptClip(c);
  [-1, 1].forEach(function (s) {
    var col = function () { c.beginPath(); c.moveTo(50 + s * 10, 74); c.quadraticCurveTo(50 + s * 26, 56, 50 + s * 34, 58); c.quadraticCurveTo(50 + s * 42, 80, 50 + s * 46, 100); c.lineTo(50 + s * 14, 100); c.closePath(); };
    c.fillStyle = '#a3172b'; col(); c.fill();
    var cg = c.createLinearGradient(50 + s * 14, 70, 50 + s * 40, 100); cg.addColorStop(0, '#3c3e4a'); cg.addColorStop(1, '#0a0a0e');
    c.fillStyle = cg; c.beginPath(); c.moveTo(50 + s * 13, 76); c.quadraticCurveTo(50 + s * 30, 66, 50 + s * 36, 70); c.quadraticCurveTo(50 + s * 42, 84, 50 + s * 46, 100); c.lineTo(50 + s * 16, 100); c.closePath(); c.fill();
    c.strokeStyle = '#d8b04a'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(50 + s * 10.4, 74.4); c.quadraticCurveTo(50 + s * 26, 56.4, 50 + s * 33.6, 58.4); c.stroke();
  });
  c.restore();
  /* the cards */
  [[16, 40, -0.4, 1], [84, 36, 0.35, 0], [80, 70, 0.6, 1]].forEach(function (cd) {
    c.save(); c.translate(cd[0], cd[1]); c.rotate(cd[2]);
    c.fillStyle = 'rgba(15,22,40,.3)'; c.fillRect(-3.6 + 1, -5 + 1.4, 7.2, 10);
    c.fillStyle = '#fbfbf6'; c.fillRect(-3.6, -5, 7.2, 10);
    c.strokeStyle = 'rgba(200,40,50,.5)'; c.lineWidth = 0.4; c.strokeRect(-3, -4.4, 6, 8.8);
    c.fillStyle = cd[3] ? '#d6202a' : '#16181e';
    c.beginPath(); c.moveTo(0, 2.2); c.quadraticCurveTo(-2.8, -0.2, -1.4, -1.8); c.quadraticCurveTo(-0.4, -2.4, 0, -1.1); c.quadraticCurveTo(0.4, -2.4, 1.4, -1.8); c.quadraticCurveTo(2.8, -0.2, 0, 2.2); c.fill();
    c.restore();
  });
  ptSparkle(c, 24, 18, 3, '#fff2b0'); ptSparkle(c, 76, 14, 2.2, '#ffffff'); ptSparkle(c, 88, 54, 1.8, '#fff2b0');
};

/* the ninja: a darker coat, a black mask across her eyes knotted at the
   side, its tails hanging, two sword hilts over her shoulders */
PORTRAIT_ALT.ninja = function (c, S) {
  var N = ptWith(S, { body: ['#7a7f8c', '#4c505c', '#262932'], flipper: ['#6f7480', '#454954', '#23262e'] });
  /* the swords behind her, over each shoulder: the hilt, the guard, and
     the black scabbard running on down behind her back (her body hides
     the rest). Only the hilts were drawn, and they hung beside her with a
     gap to her back (the owner, 14 Dec 2026: "ar trebui sa fie afisate
     sabiile") */
  [-1, 1].forEach(function (s) {
    c.save(); c.translate(50 + s * 30, 70); c.rotate(s * 0.45);
    c.fillStyle = 'rgba(15,22,40,.3)'; c.fillRect(-2.4 + 1, -5 + 1.4, 4.8, 29);
    var sg = c.createLinearGradient(-2.6, 0, 2.6, 0); sg.addColorStop(0, '#2c2226'); sg.addColorStop(0.45, '#0e0a0c'); sg.addColorStop(1, '#241a1e');
    c.fillStyle = sg; c.beginPath(); c.moveTo(-2.6, -5); c.lineTo(2.6, -5); c.lineTo(2.4, 24); c.lineTo(-2.4, 24); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-1.5, -4); c.lineTo(-1.4, 23); c.stroke();
    c.fillStyle = '#b8902e'; c.fillRect(-2.8, -5, 5.6, 2.2);                 // the mouth's fitting
    c.fillStyle = '#8a1c26'; c.fillRect(-2.7, 3.4, 5.4, 1.6); c.fillRect(-2.7, 6.2, 5.4, 1.2);   // the cord wound round it
    c.fillStyle = 'rgba(15,22,40,.3)'; c.fillRect(-1.6 + 1, -26 + 1.4, 3.2, 22);
    c.fillStyle = '#e8e2d0'; c.fillRect(-1.7, -26, 3.4, 20);
    c.strokeStyle = '#1a1c22'; c.lineWidth = 0.6; c.beginPath(); for (var q = 0; q < 6; q++) { c.moveTo(-1.7, -24 + q * 3); c.lineTo(1.7, -22.4 + q * 3); c.moveTo(1.7, -24 + q * 3); c.lineTo(-1.7, -22.4 + q * 3); } c.stroke();
    c.fillStyle = '#d8b04a'; ptEll(c, 0, -5, 4.6, 1.6); c.fill();
    c.fillStyle = '#c9a040'; ptEll(c, 0, -27, 2, 1.6); c.fill();
    c.restore();
  });
  PORTRAIT.leopard(c, N);
  /* the mask across her eyes, curving with her head */
  var m = function (dx, dy) { c.beginPath(); c.moveTo(23 + dx, 40 + dy); c.quadraticCurveTo(50 + dx, 30 + dy, 77 + dx, 40 + dy); c.quadraticCurveTo(78.6 + dx, 46 + dy, 76.6 + dx, 51 + dy); c.quadraticCurveTo(50 + dx, 44 + dy, 23.4 + dx, 51 + dy); c.quadraticCurveTo(21.4 + dx, 46 + dy, 23 + dx, 40 + dy); c.closePath(); };
  c.fillStyle = 'rgba(15,22,40,.35)'; m(1.2, 1.6); c.fill();
  var mg = c.createLinearGradient(20, 34, 80, 50); mg.addColorStop(0, '#41454f'); mg.addColorStop(0.5, '#1f2128'); mg.addColorStop(1, '#0a0b0e');
  c.fillStyle = mg; m(0, 0); c.fill();
  c.strokeStyle = 'rgba(150,160,185,.22)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(24, 41); c.quadraticCurveTo(50, 31.6, 76, 41); c.stroke();
  /* her eyes through the slits */
  [-1, 1].forEach(function (s) {
    var ex = 50 + s * 10.6, ey = 44;
    c.fillStyle = '#050608'; ptEll(c, ex, ey, 5.6, 3.4); c.fill();
    c.fillStyle = '#d8e6f0'; ptEll(c, ex, ey + 0.3, 4.6, 2.6); c.fill();
    c.fillStyle = '#7e9a86'; ptEll(c, ex - s * 0.4, ey + 0.3, 2.2, 2.2); c.fill();
    c.fillStyle = '#0b0d12'; ptEll(c, ex - s * 0.4, ey + 0.3, 1.2, 1.2); c.fill();
    c.fillStyle = '#ffffff'; ptEll(c, ex - s * 0.4 - 0.8, ey - 0.5, 0.6, 0.6); c.fill();
  });
  /* the knot at the side of her head, and its tails */
  c.fillStyle = '#1a1c22'; ptEll(c, 77, 47, 3.4, 3); c.fill();
  [0, 1].forEach(function (i) { c.fillStyle = i ? '#24272f' : '#1a1c22'; c.beginPath(); c.moveTo(77, 48); c.quadraticCurveTo(84 + i * 3, 56, 82 + i * 6, 66 + i * 2); c.lineTo(85 + i * 6, 65 + i * 2); c.quadraticCurveTo(87 + i * 3, 55, 79, 46); c.closePath(); c.fill(); });
};

/* Compass the sea captain: a captain's cap, white over navy with the gold
   anchor, a navy coat with gold epaulettes, and his pipe alight */
PORTRAIT_ALT.captain = function (c, S) {
  PORTRAIT.compass(c, S, { noCompass: true, chest: function (cc) {
    var jg = cc.createLinearGradient(20, 70, 80, 100); jg.addColorStop(0, '#3e5c92'); jg.addColorStop(1, '#0b1630');
    cc.fillStyle = jg; cc.beginPath(); cc.moveTo(12, 100); cc.quadraticCurveTo(16, 74, 36, 70); cc.lineTo(50, 92); cc.lineTo(64, 70); cc.quadraticCurveTo(84, 74, 88, 100); cc.closePath(); cc.fill();
    cc.strokeStyle = '#e0b440'; cc.lineWidth = 0.9; cc.beginPath(); cc.moveTo(36, 70); cc.lineTo(50, 92); cc.lineTo(64, 70); cc.stroke();
    cc.fillStyle = '#f0c858'; [[44, 90], [56, 90], [42, 98], [58, 98]].forEach(function (d) { ptEll(cc, d[0], d[1], 1.3, 1.3); cc.fill(); });
    [-1, 1].forEach(function (s) {
      for (var q = 0; q < 8; q++) { var a = -0.9 + q * 0.26; cc.strokeStyle = q % 2 ? '#f0c43c' : '#c9962a'; cc.lineWidth = 0.8; cc.beginPath(); cc.moveTo(50 + s * (25 + Math.cos(a) * 6), 78 + Math.sin(a) * 2.6); cc.lineTo(50 + s * (25 + Math.cos(a) * 10.4), 80 + Math.sin(a) * 4); cc.stroke(); }
      var eg = cc.createRadialGradient(50 + s * 25 - 1.2, 76, 0.3, 50 + s * 25, 77, 6.4); eg.addColorStop(0, '#fff2b0'); eg.addColorStop(0.6, '#e0b440'); eg.addColorStop(1, '#9a6a10');
      cc.fillStyle = eg; ptEll(cc, 50 + s * 25, 77, 6.4, 3.6, s * 0.15); cc.fill();
    });
  } });
  /* the pipe, out of the side of his beak, a red fire in it and smoke */
  for (var k = 4; k >= 0; k--) { var p = k / 5, px = 74 + p * 8 + Math.sin(k * 1.7) * 2, py = 50 - p * 30, r = 2 + p * 4.6; c.fillStyle = 'rgba(206,212,222,' + (0.7 * (1 - p)).toFixed(3) + ')'; ptEll(c, px, py, r, r); c.fill(); }
  c.strokeStyle = '#5a3418'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(54, 58); c.quadraticCurveTo(64, 62, 70, 58); c.stroke();
  var pg = c.createLinearGradient(68, 50, 76, 60); pg.addColorStop(0, '#b07a40'); pg.addColorStop(1, '#4a2810');
  c.fillStyle = pg; c.beginPath(); c.moveTo(68, 52); c.lineTo(76, 52); c.lineTo(75, 60); c.quadraticCurveTo(72, 62, 69, 60); c.closePath(); c.fill();
  var gl = c.createRadialGradient(72, 51, 0.3, 72, 51, 6); gl.addColorStop(0, 'rgba(255,90,30,.6)'); gl.addColorStop(1, 'rgba(255,60,20,0)');
  c.fillStyle = gl; ptEll(c, 72, 51, 6, 6); c.fill();
  c.fillStyle = '#ff6a1c'; ptEll(c, 72, 52, 3.6, 1.2); c.fill();
  c.fillStyle = '#e8261c'; c.beginPath(); c.moveTo(70, 52); c.quadraticCurveTo(71, 47, 72.6, 45); c.quadraticCurveTo(73, 48, 74.4, 52); c.closePath(); c.fill();
  c.fillStyle = '#ffe27a'; c.beginPath(); c.moveTo(71.4, 52); c.quadraticCurveTo(72, 49, 72.8, 48); c.quadraticCurveTo(73, 50, 73.4, 52); c.closePath(); c.fill();
  /* the cap: the white crown puffed over the band, the gold cord and the
   anchor, the black peak over his brow */
  c.fillStyle = 'rgba(15,22,40,.35)'; c.beginPath(); c.moveTo(18, 30); c.bezierCurveTo(14, 18, 30, 8, 50, 8); c.bezierCurveTo(70, 8, 86, 18, 82, 30); c.closePath(); c.fill();
  var wtg = c.createRadialGradient(36, 12, 1, 50, 20, 34); wtg.addColorStop(0, '#ffffff'); wtg.addColorStop(0.65, '#e6eaf1'); wtg.addColorStop(1, '#a9b2c2');
  c.fillStyle = wtg; c.beginPath(); c.moveTo(17, 28); c.bezierCurveTo(12, 16, 30, 6, 50, 6); c.bezierCurveTo(70, 6, 88, 16, 83, 28); c.quadraticCurveTo(50, 22, 17, 28); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(100,110,130,.55)'; c.lineWidth = 0.6; c.stroke();
  var bdg = c.createLinearGradient(20, 0, 80, 0); bdg.addColorStop(0, '#3a5686'); bdg.addColorStop(0.5, '#1c3054'); bdg.addColorStop(1, '#0c1830');
  c.fillStyle = bdg; c.beginPath(); c.moveTo(22, 27); c.quadraticCurveTo(50, 21, 78, 27); c.lineTo(78, 34); c.quadraticCurveTo(50, 28, 22, 34); c.closePath(); c.fill();
  c.fillStyle = 'rgba(15,22,40,.35)'; c.beginPath(); c.moveTo(24, 34); c.quadraticCurveTo(50, 28, 76, 34); c.quadraticCurveTo(64, 44, 50, 44); c.quadraticCurveTo(36, 44, 24, 34); c.closePath(); c.fill();
  var pkg = c.createLinearGradient(0, 30, 0, 42); pkg.addColorStop(0, '#4a4f5c'); pkg.addColorStop(1, '#07080b');
  c.fillStyle = pkg; c.beginPath(); c.moveTo(24, 33); c.quadraticCurveTo(50, 27, 76, 33); c.quadraticCurveTo(64, 41, 50, 41); c.quadraticCurveTo(36, 41, 24, 33); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.4)'; ptEll(c, 42, 34.6, 6, 1, -0.05); c.fill();
  c.strokeStyle = '#e0b440'; c.lineWidth = 1; c.beginPath(); c.moveTo(24, 32.4); c.quadraticCurveTo(50, 26.4, 76, 32.4); c.stroke();
  c.fillStyle = '#e0b440'; ptEll(c, 50, 25, 4, 3.4); c.fill();
  c.fillStyle = '#1c3054'; ptEll(c, 50, 25, 3, 2.5); c.fill();
  c.strokeStyle = '#f6d260'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(50, 23.2); c.lineTo(50, 26.8); c.moveTo(48.8, 24); c.lineTo(51.2, 24); c.stroke();
  c.beginPath(); c.arc(50, 25.2, 1.5, 0.3, Math.PI - 0.3); c.stroke();
};

/* the owl wizard: a tall purple hat, its point bent over, a gold band, a
   star and a moon on it, and sparkles */
PORTRAIT_ALT.wizard = function (c, S) {
  PORTRAIT.owl(c, S);
  c.fillStyle = 'rgba(15,22,40,.3)'; ptEll(c, 51.6, 30, 34, 7); c.fill();
  var brg = c.createLinearGradient(0, 22, 0, 34); brg.addColorStop(0, '#6a3aa8'); brg.addColorStop(1, '#2a1250');
  c.fillStyle = brg; ptEll(c, 50, 28, 34, 6.4); c.fill();
  c.strokeStyle = 'rgba(200,160,255,.4)'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(50, 28, 33.4, 5.8, 0, 3.3, 6.1); c.stroke();
  var cone = function (dx, dy) { c.beginPath(); c.moveTo(30 + dx, 27 + dy); c.bezierCurveTo(36 + dx, 12 + dy, 44 + dx, 0 + dy, 56 + dx, -6 + dy); c.quadraticCurveTo(72 + dx, -8 + dy, 80 + dx, 4 + dy); c.quadraticCurveTo(70 + dx, -2 + dy, 62 + dx, 4 + dy); c.quadraticCurveTo(64 + dx, 16 + dy, 70 + dx, 27 + dy); c.quadraticCurveTo(50 + dx, 31 + dy, 30 + dx, 27 + dy); c.closePath(); };
  c.fillStyle = 'rgba(15,22,40,.3)'; cone(1.4, 1.8); c.fill();
  var cg = c.createLinearGradient(30, 0, 70, 28); cg.addColorStop(0, '#8a52c8'); cg.addColorStop(0.6, '#5a2a98'); cg.addColorStop(1, '#2e1258');
  c.fillStyle = cg; cone(0, 0); c.fill();
  c.strokeStyle = 'rgba(30,10,60,.4)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(42, 18); c.quadraticCurveTo(50, 20, 58, 17); c.moveTo(46, 10); c.quadraticCurveTo(52, 12, 58, 9); c.stroke();
  c.fillStyle = '#e0b440'; c.beginPath(); c.moveTo(31, 24); c.quadraticCurveTo(50, 28, 69, 24); c.lineTo(70, 27.4); c.quadraticCurveTo(50, 31.4, 30, 27.4); c.closePath(); c.fill();
  ptStar(c, 47, 14, 3.4, '#ffe066');
  c.fillStyle = '#fff2b0'; c.beginPath(); c.arc(58, 20, 3, 0.7, 5.6); c.arc(59.6, 19.2, 2.4, 5.2, 1.1, true); c.closePath(); c.fill();
  ptStar(c, 80, 4, 2, '#ffe066');
  ptSparkle(c, 16, 24, 2.6, '#e8d8ff'); ptSparkle(c, 86, 40, 2, '#fff2b0'); ptSparkle(c, 20, 62, 1.6, '#e8d8ff'); ptSparkle(c, 84, 66, 1.8, '#fff2b0');
};

/* the walrus gentleman: a black top hat with a grey band, a monocle on a
   gold chain, and his moustache waxed into curls */
PORTRAIT_ALT.gent = function (c, S) {
  PORTRAIT.walrus(c, S);
  /* the curls at the ends of his moustache */
  [-1, 1].forEach(function (s) { c.strokeStyle = ptLit(S.mark, -0.35); c.lineWidth = 1.6; c.beginPath(); c.moveTo(50 + s * 16, 56); c.quadraticCurveTo(50 + s * 23, 56, 50 + s * 22, 50); c.quadraticCurveTo(50 + s * 20, 48, 50 + s * 19, 51); c.stroke(); });
  /* the monocle over his right eye, its chain looping down */
  c.strokeStyle = '#d8b04a'; c.lineWidth = 0.6; c.setLineDash([0.8, 0.6]); c.beginPath(); c.moveTo(69, 40); c.quadraticCurveTo(80, 60, 72, 78); c.stroke(); c.setLineDash([]);
  c.fillStyle = 'rgba(200,225,255,.25)'; ptEll(c, 63, 38, 6.4, 6.4); c.fill();
  c.strokeStyle = '#d8b04a'; c.lineWidth = 1.3; ptEll(c, 63, 38, 6.4, 6.4); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.5)'; ptEll(c, 60.6, 35.6, 2, 1, -0.6); c.fill();
  /* the hat */
  c.fillStyle = 'rgba(15,22,40,.35)'; ptEll(c, 51.6, 24, 26, 5.6); c.fill();
  var brg = c.createLinearGradient(0, 18, 0, 28); brg.addColorStop(0, '#3a3d48'); brg.addColorStop(1, '#0c0d12');
  c.fillStyle = brg; ptEll(c, 50, 22, 26, 5); c.fill();
  var cyl = c.createLinearGradient(32, 0, 68, 0); cyl.addColorStop(0, '#4a4e5c'); cyl.addColorStop(0.3, '#25272f'); cyl.addColorStop(1, '#08080b');
  c.fillStyle = cyl; c.beginPath(); c.moveTo(33, 21); c.lineTo(35, -4); c.quadraticCurveTo(50, -8, 65, -4); c.lineTo(67, 21); c.quadraticCurveTo(50, 25, 33, 21); c.closePath(); c.fill();
  c.fillStyle = '#8a8f9c'; c.beginPath(); c.moveTo(33.4, 15); c.quadraticCurveTo(50, 19, 66.6, 15); c.lineTo(67, 21); c.quadraticCurveTo(50, 25, 33, 21); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(39, -2); c.lineTo(38, 18); c.stroke();
};

/* the narwhal unicorn: lilac, her tooth a rainbow spiral, sparkles */
PORTRAIT_ALT.unicorn = function (c, S) {
  var U = ptWith(S, { body: ['#d6a8e6', '#a874c4', '#6a3f8a'], flipper: ['#a8c8f0', '#6c92cc', '#3e5a8c'] });
  PORTRAIT.narwhal(c, U, { mottle: 'rgba(120,70,150,.25)', mark: '#f4e6fa', tusk: true });
  ptSparkle(c, 22, 30, 2.8, '#ffffff'); ptSparkle(c, 80, 24, 2.2, '#fff2b0'); ptSparkle(c, 76, 62, 1.8, '#ffffff'); ptStar(c, 86, 46, 2, '#ffe066');
};

/* the reindeer of Father Christmas: a red hat with white fur between his
   antlers, his red nose glowing, and coloured lights round his neck */
PORTRAIT_ALT.santa = function (c, S) {
  PORTRAIT.reindeer(c, S, { chest: function (cc) {
    cc.strokeStyle = '#2a4a2a'; cc.lineWidth = 0.8; cc.beginPath(); cc.moveTo(22, 76); cc.quadraticCurveTo(50, 90, 78, 76); cc.stroke();
    var LC = ['#ff4a4a', '#ffd23a', '#3ad66a', '#4aa8ff', '#ff7ad8'];
    for (var q = 0; q < 9; q++) {
      var t = (q + 0.5) / 9, x = 22 + t * 56, y = 76 + Math.sin(t * Math.PI) * 7;
      var lg = cc.createRadialGradient(x, y + 1.6, 0.2, x, y + 1.6, 4); lg.addColorStop(0, LC[q % 5]); lg.addColorStop(1, 'rgba(255,255,255,0)');
      cc.fillStyle = lg; ptEll(cc, x, y + 1.6, 4, 4); cc.fill();
      cc.fillStyle = LC[q % 5]; ptEll(cc, x, y + 1.8, 1.4, 2); cc.fill();
    }
  }, nose: function (cc) {
    var gl = cc.createRadialGradient(50, 64, 0.5, 50, 64, 10); gl.addColorStop(0, 'rgba(255,80,60,.7)'); gl.addColorStop(1, 'rgba(255,60,40,0)');
    cc.fillStyle = gl; ptEll(cc, 50, 64, 10, 10); cc.fill();
    var ng = cc.createRadialGradient(48.4, 62.4, 0.4, 50, 64, 5); ng.addColorStop(0, '#ff9a8a'); ng.addColorStop(0.6, '#e2262a'); ng.addColorStop(1, '#8a0e14');
    cc.fillStyle = ng; ptEll(cc, 50, 64, 5, 4.4); cc.fill();
    cc.fillStyle = 'rgba(255,255,255,.7)'; ptEll(cc, 48.4, 62.2, 1.4, 0.8, -0.5); cc.fill();
  } });
  /* the hat, its tip with the pompom falling to his left */
  var hat = function (dx, dy) { c.beginPath(); c.moveTo(32 + dx, 32 + dy); c.bezierCurveTo(32 + dx, 14 + dy, 50 + dx, 6 + dy, 66 + dx, 12 + dy); c.quadraticCurveTo(76 + dx, 18 + dy, 78 + dx, 32 + dy); c.quadraticCurveTo(72 + dx, 22 + dy, 68 + dx, 22 + dy); c.quadraticCurveTo(68 + dx, 28 + dy, 68 + dx, 32 + dy); c.closePath(); };
  c.fillStyle = 'rgba(15,22,40,.3)'; hat(1.4, 1.8); c.fill();
  var hg = c.createLinearGradient(32, 8, 70, 32); hg.addColorStop(0, '#ff4a4a'); hg.addColorStop(1, '#8a0e14');
  c.fillStyle = hg; hat(0, 0); c.fill();
  c.fillStyle = 'rgba(15,22,40,.3)'; c.beginPath(); c.moveTo(29, 33); c.quadraticCurveTo(50, 26, 71, 33); c.lineTo(71, 38.6); c.quadraticCurveTo(50, 31.6, 29, 38.6); c.closePath(); c.fill();
  var fg = c.createLinearGradient(0, 28, 0, 38); fg.addColorStop(0, '#ffffff'); fg.addColorStop(1, '#cfd6e0');
  c.fillStyle = fg; c.beginPath(); c.moveTo(28, 31.6); c.quadraticCurveTo(50, 24.6, 72, 31.6); c.lineTo(72, 37); c.quadraticCurveTo(50, 30, 28, 37); c.closePath(); c.fill();
  c.fillStyle = 'rgba(15,22,40,.3)'; ptEll(c, 79.4, 34.4, 4.6, 4.6); c.fill();
  var pp = c.createRadialGradient(77, 31.6, 0.4, 78, 33, 4.6); pp.addColorStop(0, '#ffffff'); pp.addColorStop(1, '#cfd6e0');
  c.fillStyle = pp; ptEll(c, 78, 33, 4.4, 4.4); c.fill();
};

/* the emperor king: a gold crown set with jewels, and a red velvet robe
   with an ermine collar */
PORTRAIT_ALT.king = function (c, S) {
  PORTRAIT.emperor(c, S, { noBlaze: true, chest: function (cc) {
    var rg = cc.createLinearGradient(20, 72, 80, 100); rg.addColorStop(0, '#d8303a'); rg.addColorStop(1, '#5a0e14');
    cc.fillStyle = rg; cc.beginPath(); cc.moveTo(6, 100); cc.quadraticCurveTo(14, 76, 34, 72); cc.lineTo(44, 100); cc.closePath(); cc.fill();
    cc.beginPath(); cc.moveTo(94, 100); cc.quadraticCurveTo(86, 76, 66, 72); cc.lineTo(56, 100); cc.closePath(); cc.fill();
    var eg = cc.createLinearGradient(0, 66, 0, 80); eg.addColorStop(0, '#ffffff'); eg.addColorStop(1, '#d6dbe4');
    cc.fillStyle = eg; cc.beginPath(); cc.moveTo(16, 80); cc.quadraticCurveTo(50, 62, 84, 80); cc.quadraticCurveTo(80, 86, 74, 84); cc.quadraticCurveTo(50, 72, 26, 84); cc.quadraticCurveTo(20, 86, 16, 80); cc.closePath(); cc.fill();
    cc.fillStyle = '#16181e'; [[24, 80], [34, 75], [46, 72.6], [58, 73], [70, 76], [79, 80]].forEach(function (d) { cc.beginPath(); cc.moveTo(d[0], d[1] - 1.4); cc.quadraticCurveTo(d[0] + 0.9, d[1] + 0.6, d[0], d[1] + 2); cc.quadraticCurveTo(d[0] - 0.9, d[1] + 0.6, d[0], d[1] - 1.4); cc.fill(); });
  } });
  /* the crown */
  var cr = function (dx, dy) { c.beginPath(); c.moveTo(28 + dx, 26 + dy); c.lineTo(26 + dx, 6 + dy); c.lineTo(36 + dx, 15 + dy); c.lineTo(43 + dx, 2 + dy); c.lineTo(50 + dx, 13 + dy); c.lineTo(57 + dx, 2 + dy); c.lineTo(64 + dx, 15 + dy); c.lineTo(74 + dx, 6 + dy); c.lineTo(72 + dx, 26 + dy); c.quadraticCurveTo(50 + dx, 31 + dy, 28 + dx, 26 + dy); c.closePath(); };
  c.fillStyle = 'rgba(15,22,40,.35)'; cr(1.6, 2); c.fill();
  var cg = c.createLinearGradient(26, 2, 74, 30); cg.addColorStop(0, '#fff2b0'); cg.addColorStop(0.45, '#e8b838'); cg.addColorStop(1, '#8a5a10');
  c.fillStyle = cg; cr(0, 0); c.fill();
  c.strokeStyle = 'rgba(90,60,10,.6)'; c.lineWidth = 0.6; cr(0, 0); c.stroke();
  c.fillStyle = '#8a5a10'; c.beginPath(); c.moveTo(28, 21); c.quadraticCurveTo(50, 25, 72, 21); c.lineTo(72, 26); c.quadraticCurveTo(50, 31, 28, 26); c.closePath(); c.fill();
  [[36, 24.2, '#d8263a'], [50, 26, '#2f7fe0'], [64, 24.2, '#2fbf6e']].forEach(function (j) { c.fillStyle = j[2]; ptEll(c, j[0], j[1], 2.4, 1.9); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; ptEll(c, j[0] - 0.7, j[1] - 0.6, 0.7, 0.5); c.fill(); });
  c.fillStyle = '#ffffff'; [[26, 6], [43, 2], [57, 2], [74, 6]].forEach(function (d) { ptEll(c, d[0], d[1], 1.6, 1.6); c.fill(); });
  c.fillStyle = 'rgba(255,255,255,.5)'; ptEll(c, 34, 12, 2, 4, 0.4); c.fill();
};

/* the robot orca, side on like the orca herself (1.3.5, the owner): steel
   plates with rivets along their seams, a dark visor across her eye with a
   red light in it, an aerial on her crown, a vent grille on her flank, the
   fin in riveted plate too */
PORTRAIT_ALT.robot = function (c, S) {
  var R = ptWith(S, { body: ['#b4c0ce', '#6c7a8c', '#2c3440'], flipper: ['#8a98aa', '#526072', '#262e3a'], mark: '#9aa8ba' });
  PORTRAIT.orca(c, R, { noEyes: true, noPatch: true, mark: R.mark });
  c.save(); ptClip(c);
  var rivet = function (x, y) {
    c.fillStyle = 'rgba(20,28,40,.45)'; ptEll(c, x + 0.3, y + 0.4, 1, 1); c.fill();
    c.fillStyle = '#e2e7ee'; ptEll(c, x, y, 0.85, 0.85); c.fill();
  };
  /* the seams of her plates: one round her head behind the eye, one down
     her flank, one along her back; dark with a lit edge, riveted */
  var seams = [
    [[50, 33], [42, 48], [44, 66], [52, 78]],
    [[30, 40], [24, 58], [24, 78], [30, 104]],
    [[60, 32], [74, 40], [84, 50], [87, 58]]
  ];
  seams.forEach(function (q) {
    c.strokeStyle = 'rgba(20,28,40,.55)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(q[0][0], q[0][1]); c.bezierCurveTo(q[1][0], q[1][1], q[2][0], q[2][1], q[3][0], q[3][1]); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.5;
    c.beginPath(); c.moveTo(q[0][0] + 0.8, q[0][1] + 0.6); c.bezierCurveTo(q[1][0] + 0.8, q[1][1] + 0.6, q[2][0] + 0.8, q[2][1] + 0.6, q[3][0] + 0.8, q[3][1] + 0.6); c.stroke();
  });
  [[47, 40], [43, 54], [45, 68], [27, 50], [24, 66], [26, 84], [68, 36], [80, 46]].forEach(function (p2) { rivet(p2[0], p2[1]); });
  rivet(24, 31); rivet(16, 39);                                                         // on the fin
  /* the vent grille on her flank, and its rivets */
  c.fillStyle = 'rgba(20,28,40,.6)'; [70, 74, 78, 82].forEach(function (y) { c.beginPath(); c.moveTo(6, y); c.lineTo(20, y - 1); c.lineTo(20, y + 0.8); c.lineTo(6, y + 1.8); c.closePath(); c.fill(); });
  c.fillStyle = 'rgba(255,255,255,.3)'; [70, 74, 78, 82].forEach(function (y) { c.beginPath(); c.moveTo(6, y + 1.8); c.lineTo(20, y + 0.8); c.lineTo(20, y + 1.3); c.lineTo(6, y + 2.3); c.closePath(); c.fill(); });
  rivet(4, 68); rivet(22, 67); rivet(4, 86); rivet(22, 85);
  /* the visor across her eye, curving round her head, the red light in it */
  var visor = function (dy) { c.beginPath(); c.moveTo(48, 52 + dy); c.quadraticCurveTo(62, 51 + dy, 76, 55 + dy); c.lineTo(75, 62 + dy); c.quadraticCurveTo(62, 58.6 + dy, 49, 60 + dy); c.closePath(); };
  c.fillStyle = 'rgba(15,22,40,.4)'; visor(1.4); c.fill();
  var vg = c.createLinearGradient(0, 51, 0, 61); vg.addColorStop(0, '#2c3440'); vg.addColorStop(1, '#0a0d12');
  c.fillStyle = vg; visor(0); c.fill();
  var rl = c.createRadialGradient(60, 56.4, 0.3, 60, 56.4, 8); rl.addColorStop(0, 'rgba(255,80,60,.95)'); rl.addColorStop(0.4, 'rgba(255,40,30,.5)'); rl.addColorStop(1, 'rgba(255,40,30,0)');
  c.save(); visor(0); c.clip(); c.fillStyle = rl; ptEll(c, 60, 56.4, 8, 3.4); c.fill(); c.restore();
  c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(50, 52.6); c.quadraticCurveTo(62, 51.6, 74, 55.4); c.lineTo(74, 56.4); c.quadraticCurveTo(62, 52.6, 50, 53.6); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(10,14,22,.6)'; c.lineWidth = 0.5; visor(0); c.stroke();
  /* the aerial, up from her crown */
  c.strokeStyle = '#3a4252'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(56, 32); c.lineTo(58, 17); c.stroke();
  var ag = c.createRadialGradient(58.2, 15.6, 0.3, 58.2, 15.6, 5); ag.addColorStop(0, 'rgba(255,90,70,.8)'); ag.addColorStop(1, 'rgba(255,90,70,0)');
  c.fillStyle = ag; ptEll(c, 58.2, 15.6, 5, 5); c.fill();
  c.fillStyle = '#ff4a3a'; ptEll(c, 58.2, 15.6, 2, 2); c.fill();
  c.fillStyle = '#5e6878'; ptEll(c, 56, 32.2, 3, 1.3, -0.1); c.fill();
  c.restore();
};

/* Aurora's galaxy: night-blue, a spiral galaxy turning on her front, stars
   on her, a crown of gold and white stars, and the night behind her */
PORTRAIT_ALT.galaxy = function (c, S) {
  var G = ptWith(S, { body: ['#4a3a9a', '#24186a', '#0c0830'], flipper: ['#5a40b0', '#2c1c78', '#100a38'] });
  c.save(); ptClip(c);
  var sky = c.createRadialGradient(40, 30, 4, 50, 50, 64); sky.addColorStop(0, '#3a2a7a'); sky.addColorStop(1, '#0a0620');
  c.fillStyle = sky; c.fillRect(0, 0, 100, 100);
  c.fillStyle = '#ffffff'; [[14, 30, 0.8], [24, 14, 0.6], [84, 20, 0.9], [90, 50, 0.6], [10, 60, 0.7], [76, 8, 0.5], [30, 6, 0.5]].forEach(function (d) { ptEll(c, d[0], d[1], d[2], d[2]); c.fill(); });
  c.restore();
  PORTRAIT.aurora(c, G, { noSky: true, noCrown: true, noWarm: true, front: '#7a5ad0', front2: '#3a2a8a', chest: function (cc) {
    var gx = 50, gy = 90;
    var core = cc.createRadialGradient(gx, gy, 0.5, gx, gy, 14); core.addColorStop(0, 'rgba(255,240,250,.95)'); core.addColorStop(0.3, 'rgba(255,150,220,.6)'); core.addColorStop(1, 'rgba(120,150,255,0)');
    cc.fillStyle = core; ptEll(cc, gx, gy, 14, 10); cc.fill();
    for (var arm = 0; arm < 2; arm++) for (var q = 0; q < 12; q++) {
      var t = q / 12, a = arm * Math.PI + t * 4, r = 2 + t * 14, x = gx + Math.cos(a) * r, y = gy + Math.sin(a) * r * 0.6;
      cc.fillStyle = 'rgba(' + Math.round(255 - t * 120) + ',' + Math.round(170 + t * 40) + ',255,' + (0.7 - t * 0.4).toFixed(2) + ')'; ptEll(cc, x, y, 2.4 - t, 2.4 - t); cc.fill();
    }
    cc.fillStyle = '#ffffff'; [[30, 84, 0.8], [70, 82, 0.7], [36, 96, 0.6], [64, 96, 0.8]].forEach(function (d) { ptEll(cc, d[0], d[1], d[2], d[2]); cc.fill(); });
  } });
  c.fillStyle = '#ffffff'; [[34, 30, 0.7], [64, 28, 0.6], [70, 50, 0.6], [30, 52, 0.5]].forEach(function (d) { ptEll(c, d[0], d[1], d[2], d[2]); c.fill(); });
  /* the crown of stars round the top of her head */
  [[28, 26, 3.4, '#ffe066'], [38, 18, 4, '#ffffff'], [50, 15, 4.8, '#ffe066'], [62, 18, 4, '#ffffff'], [72, 26, 3.4, '#ffe066']].forEach(function (st) {
    c.fillStyle = 'rgba(15,22,40,.3)'; ptStar(c, st[0] + 0.8, st[1] + 1, st[2], 'rgba(15,22,40,.3)');
    ptStar(c, st[0], st[1], st[2], st[3]);
  });
  /* a ringed planet by her */
  c.fillStyle = '#f0a860'; ptEll(c, 84, 74, 4.4, 4.4); c.fill();
  c.strokeStyle = 'rgba(255,230,190,.85)'; c.lineWidth = 1; ptEll(c, 84, 74, 8, 2.2, -0.35); c.stroke();
};

/* ---- 1.3.14: the five of 1.3.8 in their skins (the owner, 14 Dec 2026) ---- */

/* the husky, a pilot: a leather flying helmet over his crown, the flaps
   down his cheeks with the chin straps loose, the goggles pushed up on
   it; a brown leather jacket with a curly sheepskin collar, and a white
   silk scarf round his neck, its end flying out to the side */
PORTRAIT_ALT.aviator = function (c, S) {
  PORTRAIT.husky(c, S, { chest: function (cc) {
    [-1, 1].forEach(function (s) {                    // the jacket, open over his white chest
      var P = [[50 + s * 42, 104], [50 + s * 40, 86], [50 + s * 30, 75], [50 + s * 17, 71], [50 + s * 8, 84], [50 + s * 5, 104]];
      cc.fillStyle = 'rgba(20,10,4,.3)'; ptCurve(cc, P.map(function (q) { return [q[0] + 1.2, q[1] + 1.6]; })); cc.fill();
      var jg = cc.createLinearGradient(50 + s * 40, 76, 50 + s * 8, 100); jg.addColorStop(0, s < 0 ? '#b47c48' : '#8a5428'); jg.addColorStop(1, '#4a2810');
      cc.fillStyle = jg; ptCurve(cc, P); cc.fill();
      cc.strokeStyle = 'rgba(40,18,4,.45)'; cc.lineWidth = 0.5; cc.beginPath();
      cc.moveTo(50 + s * 36, 88); cc.quadraticCurveTo(50 + s * 30, 90, 50 + s * 26, 86); cc.moveTo(50 + s * 34, 96); cc.quadraticCurveTo(50 + s * 28, 98, 50 + s * 22, 95); cc.stroke();
      /* the sheepskin lapel along its edge */
      var L = [[50 + s * 27, 72.6], [50 + s * 17, 69.6], [50 + s * 8.6, 80], [50 + s * 6.4, 104], [50 + s * 13, 104], [50 + s * 15, 86], [50 + s * 22, 78]];
      var lg = cc.createLinearGradient(50 + s * 8, 70, 50 + s * 24, 100); lg.addColorStop(0, '#fff8ea'); lg.addColorStop(1, '#c9b38c');
      cc.fillStyle = lg; ptCurve(cc, L); cc.fill();
      cc.fillStyle = 'rgba(150,118,76,.4)';
      for (var k = 0; k < 14; k++) { var t = k / 13; ptEll(cc, 50 + s * (20 - t * 9 + ptH(k) * 3), 74 + t * 28, 0.9, 0.8); cc.fill(); }
    });
    /* the scarf round his neck, knotted at his left, its end flying out */
    cc.fillStyle = 'rgba(30,40,60,.25)'; ptEll(cc, 51.4, 75.6, 18, 4.6, 0); cc.fill();
    var sg = cc.createLinearGradient(34, 70, 66, 80); sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.7, '#ece6da'); sg.addColorStop(1, '#bdb4a2');
    cc.fillStyle = sg; cc.beginPath(); cc.moveTo(32, 70.6); cc.quadraticCurveTo(50, 80, 68, 70.6); cc.lineTo(67.4, 76.4); cc.quadraticCurveTo(50, 85, 32.6, 76.4); cc.closePath(); cc.fill();
    cc.strokeStyle = 'rgba(120,110,95,.35)'; cc.lineWidth = 0.4; cc.beginPath(); cc.moveTo(36, 74.6); cc.quadraticCurveTo(50, 81, 64, 74.6); cc.stroke();
    cc.fillStyle = '#f6f2ea'; cc.beginPath(); cc.moveTo(58, 79); cc.quadraticCurveTo(70, 80, 80, 86); cc.quadraticCurveTo(86, 90, 90, 89); cc.lineTo(88, 95);
    cc.quadraticCurveTo(82, 95, 76, 91); cc.quadraticCurveTo(68, 86, 58, 85); cc.closePath(); cc.fill();
    cc.strokeStyle = 'rgba(140,128,110,.45)'; cc.lineWidth = 0.4; cc.stroke();
    cc.strokeStyle = '#e4ded0'; cc.lineWidth = 0.5; cc.beginPath(); for (var q = 0; q < 5; q++) { cc.moveTo(89 - q * 0.4, 89.6 + q * 1.1); cc.lineTo(92 - q * 0.3, 90.6 + q * 1.1); } cc.stroke();
    cc.fillStyle = '#f2eee4'; ptEll(cc, 58.6, 80.6, 4.4, 3.4, 0.3); cc.fill(); cc.strokeStyle = 'rgba(120,110,95,.45)'; cc.stroke();
  } });
  /* the helmet's flaps down his cheeks, and their loose straps */
  [-1, 1].forEach(function (s) {
    var F = [[50 + s * 25.6, 36], [50 + s * 28.2, 46], [50 + s * 28.6, 57], [50 + s * 25, 63.6], [50 + s * 20, 62], [50 + s * 19.4, 50], [50 + s * 20.6, 38]];
    c.fillStyle = 'rgba(20,10,4,.3)'; ptCurve(c, F.map(function (q) { return [q[0] + 1, q[1] + 1.4]; })); c.fill();
    c.fillStyle = ptRound(c, 50 + s * 24, 48, 6, 14, ['#a86c3a', '#7a4620', '#3e200a'], 0.35, 0.3); ptCurve(c, F); c.fill();
    c.strokeStyle = '#ece0c6'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(50 + s * 27.6, 50); c.quadraticCurveTo(50 + s * 27.4, 60, 50 + s * 22.4, 63); c.stroke();
    c.strokeStyle = '#3a2010'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(50 + s * 23, 63); c.quadraticCurveTo(50 + s * 22, 69, 50 + s * 24.4, 74); c.stroke();
    c.fillStyle = '#c9a040'; ptEll(c, 50 + s * 24.6, 74.6, 1.4, 1.2); c.fill();
  });
  /* the cap over his crown, seamed, behind his eyes */
  var C = [[24.6, 42], [25.4, 34], [30, 27.4], [38, 23.4], [50, 22], [62, 23.4], [70, 27.4], [74.6, 34], [75.4, 42], [68, 36.4], [59, 33.6], [50, 33], [41, 33.6], [32, 36.4]];
  c.fillStyle = 'rgba(20,10,4,.3)'; ptCurve(c, C.map(function (q) { return [q[0] + 1, q[1] + 1.4]; })); c.fill();
  c.fillStyle = ptRound(c, 46, 28, 28, 12, ['#c8925a', '#8c5628', '#4a2610'], 0.35, 0.3); ptCurve(c, C); c.fill();
  c.strokeStyle = 'rgba(40,18,4,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(50, 22.2); c.lineTo(50, 33); c.moveTo(36, 24.8); c.quadraticCurveTo(33, 30, 32.4, 36); c.moveTo(64, 24.8); c.quadraticCurveTo(67, 30, 67.6, 36); c.stroke();
  c.strokeStyle = 'rgba(255,230,190,.55)'; c.lineWidth = 0.35; c.setLineDash([0.8, 0.8]);
  c.beginPath(); c.moveTo(51, 22.6); c.lineTo(51, 32.6); c.moveTo(26.4, 41); c.quadraticCurveTo(38, 33.6, 50, 33.8); c.quadraticCurveTo(62, 33.6, 73.6, 41); c.stroke(); c.setLineDash([]);
  c.fillStyle = 'rgba(255,236,204,.35)'; ptEll(c, 38, 26.4, 6, 2.2, -0.3); c.fill();
  /* the goggles, pushed up on it: the strap, the brass rims, the glass */
  c.strokeStyle = '#2a1a10'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(25.2, 37); c.quadraticCurveTo(30, 30.6, 35, 29.4); c.moveTo(74.8, 37); c.quadraticCurveTo(70, 30.6, 65, 29.4); c.stroke();
  [-1, 1].forEach(function (s) {
    var gx = 50 + s * 8.6, gy = 28.6;
    c.fillStyle = 'rgba(20,10,4,.35)'; ptEll(c, gx + 1, gy + 1.4, 6.6, 6.2); c.fill();
    var rg = c.createLinearGradient(gx - 6, gy - 6, gx + 6, gy + 6); rg.addColorStop(0, '#f2d68a'); rg.addColorStop(0.5, '#b8902e'); rg.addColorStop(1, '#6a4a10');
    c.fillStyle = rg; ptEll(c, gx, gy, 6.6, 6.2); c.fill();
    var lg = c.createLinearGradient(gx - 4.6, gy - 4.6, gx + 4.6, gy + 4.6); lg.addColorStop(0, '#eefaff'); lg.addColorStop(0.45, '#7cbce4'); lg.addColorStop(1, '#173e64');
    c.fillStyle = lg; ptEll(c, gx, gy, 4.9, 4.6); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; ptEll(c, gx - 1.8, gy - 1.8, 1.6, 0.8, -0.7); c.fill();
    c.strokeStyle = 'rgba(60,40,6,.6)'; c.lineWidth = 0.4; ptEll(c, gx, gy, 6.6, 6.2); c.stroke();
  });
  c.fillStyle = '#8a6a22'; c.fillRect(47, 27.4, 6, 2.2);
};

/* the wolverine, a lumberjack: a knitted cap with a turned-up brim and a
   bobble, a red and black checked flannel shirt with its collar and
   buttons, and his axe over his shoulder behind him */
PORTRAIT_ALT.lumberjack = function (c, S) {
  /* the axe, behind him: the haft up past his shoulder, the head at the top */
  c.save(); ptClip(c);
  c.save(); c.translate(84, 64); c.rotate(0.18);
  c.fillStyle = 'rgba(20,10,4,.3)'; c.fillRect(-1.6 + 1, -30 + 1.4, 3.2, 70);
  var hg = c.createLinearGradient(-1.6, 0, 1.6, 0); hg.addColorStop(0, '#e6bc7c'); hg.addColorStop(0.5, '#b07c40'); hg.addColorStop(1, '#6a4418');
  c.fillStyle = hg; c.fillRect(-1.6, -30, 3.2, 70);
  var ah = function (dx, dy) { c.beginPath(); c.moveTo(-2.4 + dx, -33 + dy); c.lineTo(2.4 + dx, -33 + dy); c.quadraticCurveTo(9 + dx, -34 + dy, 12 + dx, -40 + dy);
    c.quadraticCurveTo(14 + dx, -31 + dy, 12 + dx, -22 + dy); c.quadraticCurveTo(8 + dx, -27 + dy, 2.4 + dx, -26 + dy); c.lineTo(-2.4 + dx, -26 + dy); c.lineTo(-4.4 + dx, -29.5 + dy); c.closePath(); };
  c.fillStyle = 'rgba(20,10,4,.3)'; ah(1.2, 1.6); c.fill();
  c.fillStyle = '#c62c32'; ah(0, 0); c.fill();
  c.save(); ah(0, 0); c.clip();
  var eg = c.createLinearGradient(7, 0, 14, 0); eg.addColorStop(0, 'rgba(200,206,214,0)'); eg.addColorStop(0.4, '#c8ced6'); eg.addColorStop(1, '#f6f8fb');
  c.fillStyle = eg; c.fillRect(7, -42, 8, 22);
  c.restore();
  c.strokeStyle = 'rgba(40,10,10,.55)'; c.lineWidth = 0.5; ah(0, 0); c.stroke();
  c.restore(); c.restore();
  PORTRAIT.wolverine(c, S, { chest: function (cc) {
    cc.save(); cc.beginPath(); cc.ellipse(50, 101, 44, 34, 0, 0, 6.2832); cc.clip();
    cc.fillStyle = '#c62c32'; cc.fillRect(0, 60, 100, 44);
    cc.fillStyle = 'rgba(22,6,8,.55)';
    for (var x = 2; x < 100; x += 12) cc.fillRect(x, 60, 6, 44);
    for (var y = 66; y < 104; y += 12) cc.fillRect(0, y, 100, 6);
    cc.strokeStyle = 'rgba(255,190,180,.13)'; cc.lineWidth = 0.4; cc.beginPath();
    for (x = 0; x < 100; x += 2) { cc.moveTo(x, 60); cc.lineTo(x, 104); }
    cc.stroke();
    var sh = cc.createRadialGradient(36, 80, 4, 50, 92, 46); sh.addColorStop(0, 'rgba(255,220,210,.18)'); sh.addColorStop(1, 'rgba(20,0,0,.4)');
    cc.fillStyle = sh; cc.fillRect(0, 60, 100, 44);
    cc.restore();
    cc.fillStyle = '#8a1c22'; cc.fillRect(48.6, 74, 2.8, 30);                    // the placket and its buttons
    cc.fillStyle = '#f2e6d0'; [80, 89, 98].forEach(function (by) { ptEll(cc, 50, by, 1.2, 1.2); cc.fill(); });
    [-1, 1].forEach(function (s) {                                             // the collar
      var P = [[50 + s * 1, 72], [50 + s * 14, 68], [50 + s * 18, 72], [50 + s * 9, 82]];
      cc.fillStyle = 'rgba(20,0,0,.35)'; ptCurve(cc, P.map(function (q) { return [q[0] + 1, q[1] + 1.4]; })); cc.fill();
      cc.fillStyle = '#b4262e'; ptCurve(cc, P); cc.fill();
      cc.save(); ptCurve(cc, P); cc.clip(); cc.fillStyle = 'rgba(22,6,8,.5)'; cc.fillRect(50 + s * 8 - 2.5, 60, 5, 30); cc.restore();
      cc.strokeStyle = 'rgba(30,4,6,.6)'; cc.lineWidth = 0.4; ptCurve(cc, P); cc.stroke();
    });
  } });
  /* the knitted cap: rows of stitches, the brim turned up, the bobble */
  var CAP = [[21.2, 43], [21.6, 33], [26, 24], [34, 17.6], [44, 14.6], [50, 14.2], [56, 14.6], [66, 17.6], [74, 24], [78.4, 33], [78.8, 43]];
  c.fillStyle = 'rgba(20,10,4,.3)'; ptCurve(c, CAP.map(function (q) { return [q[0] + 1, q[1] + 1.4]; })); c.fill();
  c.fillStyle = ptRound(c, 44, 24, 30, 16, ['#f2b85e', '#d0802a', '#8a4a10'], 0.35, 0.3); ptCurve(c, CAP); c.fill();
  c.save(); ptCurve(c, CAP); c.clip();
  for (var r = 0; r < 6; r++) {
    var ry = 17 + r * 3.4;
    for (var sx = 18; sx <= 82; sx += 2.4) {
      var yy = ry + Math.pow((sx - 50) / 30, 2) * 4;
      c.strokeStyle = 'rgba(110,56,8,.5)'; c.lineWidth = 0.55; c.beginPath(); c.moveTo(sx - 1, yy - 1); c.lineTo(sx, yy + 0.6); c.lineTo(sx + 1, yy - 1); c.stroke();
    }
  }
  c.restore();
  var BR = [[20.6, 44], [20.8, 35], [35, 32.4], [50, 31.8], [65, 32.4], [79.2, 35], [79.4, 44], [65, 41.6], [50, 41], [35, 41.6]];
  c.fillStyle = 'rgba(20,10,4,.3)'; ptCurve(c, BR.map(function (q) { return [q[0], q[1] + 1.4]; })); c.fill();
  c.fillStyle = ptRound(c, 40, 36, 30, 6, ['#c87424', '#a85a14', '#6a3404'], 0.35, 0.3); ptCurve(c, BR); c.fill();
  c.save(); ptCurve(c, BR); c.clip();
  c.lineWidth = 0.7;
  for (var bx = 19; bx < 82; bx += 1.8) { c.strokeStyle = (Math.round(bx / 1.8) % 2) ? 'rgba(60,24,2,.5)' : 'rgba(255,200,130,.3)'; c.beginPath(); c.moveTo(bx, 30); c.lineTo(bx, 46); c.stroke(); }
  c.restore();
  ptShade(c, 51, 15.6, 7, 2, 0.3);
  for (var k = 0; k < 16; k++) {
    var a = k / 16 * 6.2832, rr = k % 2 ? 4.4 : 2.4;
    c.fillStyle = k % 3 ? '#fbf6ea' : '#e2d6ba';
    ptEll(c, 50 + Math.cos(a) * rr, 11.4 + Math.sin(a) * rr, 3, 3); c.fill();
  }
  c.fillStyle = '#ffffff'; ptEll(c, 48, 9.4, 2, 1.6); c.fill();
};

/* the snow monkey, a painter: a navy beret tipped on her head, a brush
   tucked behind her ear, a black jumper with her stained mustard apron
   over it, and the palette in her hands where the snowball was */
PORTRAIT_ALT.painter = function (c, S) {
  /* the brush behind her ear, drawn first so her head is over its end */
  c.save(); c.translate(74, 32); c.rotate(0.7);
  c.fillStyle = '#2a5a9a'; c.fillRect(-1.1, -2, 2.2, 22);
  c.fillStyle = '#c8ccd4'; c.fillRect(-1.3, -6, 2.6, 4.4);
  c.fillStyle = '#5a3a1e'; c.beginPath(); c.moveTo(-1.4, -6); c.quadraticCurveTo(-1.6, -11, 0, -13.4); c.quadraticCurveTo(1.6, -11, 1.4, -6); c.closePath(); c.fill();
  c.fillStyle = '#e2443a'; c.beginPath(); c.moveTo(-1, -10.4); c.quadraticCurveTo(0, -14, 1, -10.4); c.closePath(); c.fill();
  c.restore();
  PORTRAIT.monkey(c, S, { noSnow: true,
    chest: function (cc) {
      /* a black jumper with a rolled neck, ribbed; over it her mustard
         painter's apron, stained with every colour, its strap round her
         neck and brushes standing in its pocket (the owner, 14 Dec 2026,
         chose this over the smock and the bow) */
      cc.save(); cc.beginPath(); cc.ellipse(50, 101, 42, 33, 0, 0, 6.2832); cc.clip();
      var jg = cc.createLinearGradient(14, 70, 86, 104); jg.addColorStop(0, '#4c4c56'); jg.addColorStop(0.55, '#24242c'); jg.addColorStop(1, '#08080c');
      cc.fillStyle = jg; cc.fillRect(0, 62, 100, 42);
      cc.strokeStyle = 'rgba(160,160,180,.13)'; cc.lineWidth = 0.5; cc.beginPath();
      for (var k = 4; k < 100; k += 1.6) { cc.moveTo(k, 66); cc.quadraticCurveTo(50 + (k - 50) * 1.08, 86, 50 + (k - 50) * 1.16, 104); }
      cc.stroke();
      cc.restore();
      /* the rolled neck */
      cc.fillStyle = 'rgba(0,0,0,.35)'; ptEll(cc, 51, 76.4, 15, 4.4); cc.fill();
      var ng = cc.createLinearGradient(0, 70, 0, 80); ng.addColorStop(0, '#3a3a44'); ng.addColorStop(1, '#101016');
      cc.fillStyle = ng; cc.beginPath(); cc.moveTo(35, 72); cc.quadraticCurveTo(50, 80.6, 65, 72); cc.lineTo(64.4, 77); cc.quadraticCurveTo(50, 84.4, 35.6, 77); cc.closePath(); cc.fill();
      cc.strokeStyle = 'rgba(170,170,190,.25)'; cc.lineWidth = 0.45; cc.beginPath();
      for (k = 0; k <= 14; k++) { var t = k / 14, nx = 36 + t * 28, ny = 74.4 + Math.sin(t * Math.PI) * 4.6; cc.moveTo(nx, ny - 2); cc.lineTo(nx, ny + 2.2); }
      cc.stroke();
      /* the apron's strap round her neck */
      cc.strokeStyle = '#a8741c'; cc.lineWidth = 2; cc.beginPath(); cc.moveTo(37.6, 82); cc.quadraticCurveTo(36.6, 78, 37.4, 75.6); cc.moveTo(62.4, 82); cc.quadraticCurveTo(63.4, 78, 62.6, 75.6); cc.stroke();
      /* the bib of the apron */
      var A = [[36.4, 80.6], [63.6, 80.6], [64.6, 94], [71, 97], [73, 106], [27, 106], [29, 97], [35.4, 94]];
      cc.fillStyle = 'rgba(0,0,0,.35)'; ptCurve(cc, A.map(function (q) { return [q[0] + 1.2, q[1] + 1.6]; })); cc.fill();
      var ag = cc.createLinearGradient(36, 84, 64, 106); ag.addColorStop(0, '#f6cc5c'); ag.addColorStop(0.55, '#e0a830'); ag.addColorStop(1, '#a8741c');
      cc.fillStyle = ag; ptCurve(cc, A); cc.fill();
      cc.save(); ptCurve(cc, A); cc.clip();
      cc.strokeStyle = 'rgba(120,80,10,.28)'; cc.lineWidth = 0.4; cc.beginPath(); for (k = 28; k <= 72; k += 1.2) { cc.moveTo(k, 84); cc.lineTo(k, 106); } cc.stroke();
      [[55.6, 83.4, 1.5, '#e2443a', 2.4], [40.6, 84, 1.2, '#2f74c8', 1.8], [32, 101, 1.6, '#3aa65a', 0], [67.6, 101.6, 1.5, '#9a4ac8', 0], [36.4, 98, 1, '#ffffff', 0], [64.6, 96.6, 1.2, '#f08a2a', 1.6], [50, 103, 1.3, '#f2c230', 0]].forEach(function (d, i) {
        cc.fillStyle = d[3]; cc.beginPath();
        for (var q = 0; q < 9; q++) { var a = q / 9 * 6.2832, rr = d[2] * (q % 2 ? 0.65 : 1.2) * (0.85 + ptH(i * 9 + q) * 0.3); cc.lineTo(d[0] + Math.cos(a) * rr, d[1] + Math.sin(a) * rr); }
        cc.closePath(); cc.fill();
        if (d[4]) { cc.fillRect(d[0] - 0.35, d[1], 0.7, d[4]); ptEll(cc, d[0], d[1] + d[4], 0.6, 0.6); cc.fill(); }
      });
      cc.restore();
      cc.strokeStyle = 'rgba(110,70,8,.55)'; cc.lineWidth = 0.45; ptCurve(cc, A); cc.stroke();
      cc.strokeStyle = 'rgba(255,240,200,.55)'; cc.lineWidth = 0.35; cc.setLineDash([0.8, 0.8]); cc.beginPath(); cc.moveTo(37.4, 82); cc.lineTo(62.6, 82); cc.stroke(); cc.setLineDash([]);
      /* the brushes in its breast pocket, and the pocket */
      [[59.6, '#c8283a', 79.6], [61.6, '#f2e6c8', 78.2], [63.6, '#2a5a9a', 79.2]].forEach(function (b) {
        cc.fillStyle = b[1]; cc.fillRect(b[0] - 0.6, b[2], 1.2, 9);
        cc.fillStyle = '#c8ccd4'; cc.fillRect(b[0] - 0.7, b[2] - 1.6, 1.4, 1.8);
        cc.fillStyle = '#4a2e14'; cc.beginPath(); cc.moveTo(b[0] - 0.7, b[2] - 1.6); cc.quadraticCurveTo(b[0], b[2] - 4.4, b[0] + 0.7, b[2] - 1.6); cc.fill();
      });
      cc.fillStyle = 'rgba(60,36,4,.3)'; cc.fillRect(57.4, 85.8, 9, 1);
      cc.fillStyle = '#d29a26'; cc.fillRect(57.4, 85, 9, 6);
      cc.strokeStyle = 'rgba(255,240,200,.6)'; cc.lineWidth = 0.35; cc.setLineDash([0.6, 0.6]); cc.strokeRect(57.9, 85.5, 8, 5); cc.setLineDash([]);
    },
    sleeve: function (cc, A, s) {                                             // her jumper's sleeves, ribbed at the cuff
      cc.fillStyle = 'rgba(0,0,0,.3)'; ptCurve(cc, A.map(function (q) { return [q[0] + 1, q[1] + 1.2]; })); cc.fill();
      var sg = cc.createLinearGradient(50 + s * 34, 84, 50 + s * 12, 100); sg.addColorStop(0, s < 0 ? '#55555f' : '#34343c'); sg.addColorStop(0.6, '#1e1e26'); sg.addColorStop(1, '#0a0a0e');
      cc.fillStyle = sg; ptCurve(cc, A); cc.fill();
      cc.save(); ptCurve(cc, A); cc.clip();
      cc.strokeStyle = 'rgba(160,160,180,.16)'; cc.lineWidth = 0.45; cc.beginPath();
      for (var k = 0; k < 9; k++) { var x = 50 + s * (14 + k * 2.2); cc.moveTo(x, 82); cc.quadraticCurveTo(x + s * 2, 94, x + s * 1, 106); }
      cc.stroke();
      cc.strokeStyle = '#121218'; cc.lineWidth = 3.4; cc.beginPath(); cc.moveTo(50 + s * 16.4, 83); cc.lineTo(50 + s * 13.2, 92); cc.stroke();
      cc.strokeStyle = 'rgba(170,170,190,.28)'; cc.lineWidth = 0.4; cc.beginPath();
      for (k = 0; k <= 6; k++) { var t = k / 6, px = 50 + s * (16.4 - 3.2 * t), py = 83 + 9 * t; cc.moveTo(px - s * 1.6, py - 0.5); cc.lineTo(px + s * 1.6, py + 0.5); }
      cc.stroke();
      cc.restore();
      cc.strokeStyle = 'rgba(0,0,0,.5)'; cc.lineWidth = 0.4; ptCurve(cc, A); cc.stroke();
    },
    held: function (cc, bx, by) {                                             // the palette, the thumb hole at her right, the colours on it
      var P = [[bx - 12, by - 2], [bx - 8, by - 8], [bx, by - 9.4], [bx + 9, by - 7.6], [bx + 12.6, by - 1], [bx + 10, by + 6.6], [bx, by + 8.4], [bx - 9.6, by + 6.6]];
      cc.fillStyle = 'rgba(30,20,10,.3)'; ptCurve(cc, P.map(function (q) { return [q[0] + 1.2, q[1] + 1.6]; })); cc.fill();
      var pg = cc.createLinearGradient(bx - 12, by - 9, bx + 12, by + 8); pg.addColorStop(0, '#eccb92'); pg.addColorStop(1, '#a8743a');
      cc.fillStyle = pg; ptCurve(cc, P); cc.fill();
      cc.strokeStyle = 'rgba(90,50,16,.5)'; cc.lineWidth = 0.4; ptCurve(cc, P); cc.stroke();
      cc.strokeStyle = 'rgba(130,80,30,.3)'; cc.lineWidth = 0.35; cc.beginPath(); for (var k = 0; k < 4; k++) { cc.moveTo(bx - 10, by - 4 + k * 3); cc.quadraticCurveTo(bx, by - 5 + k * 3.2, bx + 10, by - 3 + k * 3); } cc.stroke();
      [[bx - 4.6, by - 5, '#e2443a'], [bx + 1, by - 6, '#f2c230'], [bx + 6.4, by - 4, '#3aa65a'], [bx + 8, by + 1.6, '#2f74c8'], [bx + 3, by + 4.6, '#ffffff'], [bx - 3.4, by + 4, '#9a4ac8']].forEach(function (d) {
        cc.fillStyle = 'rgba(0,0,0,.15)'; ptEll(cc, d[0] + 0.4, d[1] + 0.5, 1.8, 1.5); cc.fill();
        cc.fillStyle = d[2]; ptEll(cc, d[0], d[1], 1.8, 1.5); cc.fill();
        cc.fillStyle = 'rgba(255,255,255,.5)'; ptEll(cc, d[0] - 0.5, d[1] - 0.5, 0.6, 0.4); cc.fill();
      });
    } });
  /* the beret, tipped to her left, the band round its edge, the stalk on top */
  c.save(); c.translate(54, 21); c.rotate(0.14);
  c.fillStyle = 'rgba(10,14,30,.3)'; ptEll(c, 1.2, 2.4, 22, 8, 0); c.fill();
  var bg = c.createRadialGradient(-8, -4, 1, 0, 0, 24); bg.addColorStop(0, '#56669a'); bg.addColorStop(0.6, '#26304e'); bg.addColorStop(1, '#10162a');
  c.fillStyle = bg; c.beginPath(); c.moveTo(-22, 2); c.quadraticCurveTo(-20, -9, 0, -9.6); c.quadraticCurveTo(21, -9, 22, 1); c.quadraticCurveTo(14, 7, 0, 6.6); c.quadraticCurveTo(-15, 7, -22, 2); c.closePath(); c.fill();
  c.fillStyle = '#0c1020'; c.beginPath(); c.moveTo(-18, 4.4); c.quadraticCurveTo(0, 9.4, 18, 4.4); c.lineTo(17.4, 6.6); c.quadraticCurveTo(0, 11.2, -17.4, 6.6); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(170,190,240,.25)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-14, -4); c.quadraticCurveTo(-4, -7.6, 8, -6.4); c.stroke();
  c.strokeStyle = '#10162a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -9.4); c.lineTo(1.2, -13); c.stroke();
  c.restore();
};

/* the raven, a detective: a brown felt fedora, the crown pinched and
   banded, the brim snapped down at the front; a trench coat with its
   collar turned up round his neck; the magnifying glass in his wing */
PORTRAIT_ALT.detective = function (c, S) {
  PORTRAIT.raven(c, S, { chest: function (cc) {
    cc.save(); cc.beginPath(); cc.ellipse(50, 104, 44, 36, 0, 0, 6.2832); cc.clip();
    var cg = cc.createLinearGradient(14, 70, 86, 104); cg.addColorStop(0, '#e6cc9a'); cg.addColorStop(0.6, '#bc9a64'); cg.addColorStop(1, '#7a5a30');
    cc.fillStyle = cg; cc.fillRect(0, 66, 100, 40);
    cc.strokeStyle = 'rgba(80,56,24,.45)'; cc.lineWidth = 0.6; cc.beginPath();
    cc.moveTo(20, 84); cc.quadraticCurveTo(30, 82, 38, 88); cc.moveTo(80, 84); cc.quadraticCurveTo(70, 82, 62, 88); cc.stroke();
    cc.fillStyle = '#3a2a14'; [[44, 92], [56, 92], [44, 100], [56, 100]].forEach(function (b) { ptEll(cc, b[0], b[1], 1.3, 1.3); cc.fill(); });
    cc.restore();
    [-1, 1].forEach(function (s) {                                             // the lapels and the collar turned up
      var L = [[50 + s * 4, 104], [50 + s * 3, 86], [50 + s * 12, 74], [50 + s * 22, 66], [50 + s * 27, 70], [50 + s * 20, 80], [50 + s * 12, 104]];
      cc.fillStyle = 'rgba(40,24,8,.3)'; ptCurve(cc, L.map(function (q) { return [q[0] + 1, q[1] + 1.4]; })); cc.fill();
      cc.fillStyle = s < 0 ? '#d8bc88' : '#a8844c'; ptCurve(cc, L); cc.fill();
      cc.strokeStyle = 'rgba(80,56,24,.55)'; cc.lineWidth = 0.45; ptCurve(cc, L); cc.stroke();
    });
  } });
  /* the magnifying glass, held up at the bottom right */
  c.save(); ptClip(c);
  c.save(); c.translate(78, 84); c.rotate(-0.6);
  c.fillStyle = '#3a2414'; c.fillRect(-1.8, 8, 3.6, 16);
  c.fillStyle = '#c9a040'; c.fillRect(-2.2, 6.6, 4.4, 2.4);
  c.strokeStyle = 'rgba(20,10,4,.35)'; c.lineWidth = 2.6; c.beginPath(); c.arc(0.8, 1.2, 8, 0, 6.2832); c.stroke();
  var gl = c.createRadialGradient(-3, -2.4, 0.4, 0, 0, 8); gl.addColorStop(0, 'rgba(255,255,255,.95)'); gl.addColorStop(0.5, 'rgba(200,232,250,.55)'); gl.addColorStop(1, 'rgba(120,180,220,.6)');
  c.fillStyle = gl; c.beginPath(); c.arc(0, 0, 7.2, 0, 6.2832); c.fill();
  var rg = c.createLinearGradient(-8, -8, 8, 8); rg.addColorStop(0, '#f4d88c'); rg.addColorStop(0.5, '#c09434'); rg.addColorStop(1, '#6a4a10');
  c.strokeStyle = rg; c.lineWidth = 2.2; c.beginPath(); c.arc(0, 0, 7.6, 0, 6.2832); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.8; c.beginPath(); c.arc(0, 0, 5, 3.6, 4.6); c.stroke();
  c.restore(); c.restore();
  /* the fedora: the back of the brim, the crown, the band, the front of the brim */
  c.save(); c.translate(57, 27); c.rotate(-0.08);
  c.fillStyle = 'rgba(20,10,4,.3)'; ptEll(c, 1.2, 1.8, 23, 6.4, 0); c.fill();
  var br = c.createLinearGradient(0, -6, 0, 6); br.addColorStop(0, '#5a3e24'); br.addColorStop(1, '#2e1e10');
  c.fillStyle = br; c.beginPath(); c.ellipse(0, 0, 23, 6.2, 0, Math.PI, 2 * Math.PI); c.fill();
  var crown = function () { c.beginPath(); c.moveTo(-14.6, 0.6); c.quadraticCurveTo(-15.4, -10, -11, -15.6); c.quadraticCurveTo(-5, -19.4, -1, -16.4);
    c.quadraticCurveTo(0, -14.6, 1.6, -16.4); c.quadraticCurveTo(6, -19.6, 11, -15.6); c.quadraticCurveTo(15.4, -10, 14.6, 0.6); c.quadraticCurveTo(0, 3.6, -14.6, 0.6); c.closePath(); };
  c.fillStyle = ptRound(c, -5, -10, 16, 12, ['#b08c64', '#7a5a38', '#3e2a16'], 0.35, 0.3); crown(); c.fill();
  c.save(); crown(); c.clip();
  c.strokeStyle = 'rgba(40,24,10,.55)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0.4, -15.6); c.quadraticCurveTo(-0.6, -9, 0.6, -4); c.stroke();
  c.fillStyle = 'rgba(40,24,10,.3)'; ptEll(c, -6.6, -11, 2.2, 4.6, 0.2); c.fill(); ptEll(c, 7, -11, 2.2, 4.6, -0.2); c.fill();
  c.fillStyle = '#1e140c'; c.fillRect(-16, -5.4, 32, 5.2);
  c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(-16, -5.4, 32, 1);
  c.restore();
  c.fillStyle = '#1e140c'; c.beginPath(); c.moveTo(10, -4); c.lineTo(15.4, -7); c.lineTo(15.4, -1.4); c.closePath(); c.fill();   // the bow of the band
  var bf = c.createLinearGradient(0, 0, 0, 7); bf.addColorStop(0, '#7a5a38'); bf.addColorStop(1, '#3a2614');
  c.fillStyle = bf; c.beginPath(); c.moveTo(-23, 0); c.quadraticCurveTo(-12, 9.4, 0, 8.6); c.quadraticCurveTo(12, 9.4, 23, 0); c.quadraticCurveTo(0, 5, -23, 0); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,230,200,.25)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-20, 1.6); c.quadraticCurveTo(-8, 7.6, 4, 7.6); c.stroke();
  c.restore();
};

/* the polar bear, a hockey player: a navy helmet with a white stripe and
   a clear visor over his eyes, his team's red jersey with the stripes on
   the shoulders and laces at the neck, a star on the crest, and his stick
   over his shoulder behind him */
PORTRAIT_ALT.hockey = function (c, S) {
  /* the stick, behind him: over his right shoulder, the blade up at the top */
  c.save(); ptClip(c);
  c.save(); c.translate(84, 60); c.rotate(0.2);
  c.fillStyle = 'rgba(20,10,4,.3)'; c.fillRect(-1.8 + 1, -34 + 1.4, 3.6, 76);
  var sg = c.createLinearGradient(-1.8, 0, 1.8, 0); sg.addColorStop(0, '#ecc894'); sg.addColorStop(0.5, '#c89a5a'); sg.addColorStop(1, '#8a6030');
  c.fillStyle = sg; c.fillRect(-1.8, -34, 3.6, 76);
  c.fillStyle = '#1c2c66'; c.fillRect(-1.9, -4, 3.8, 9);
  c.fillStyle = '#1e2026'; c.beginPath(); c.moveTo(-1.8, -34); c.quadraticCurveTo(-3, -40, -12, -42); c.lineTo(-12.6, -37.4); c.quadraticCurveTo(-4, -36, 1.8, -30); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(240,240,240,.5)'; c.lineWidth = 0.5; c.beginPath(); for (var q = 0; q < 4; q++) { c.moveTo(-4 - q * 2, -39.6 + q * 0.3); c.lineTo(-4.6 - q * 2, -36.2 + q * 0.4); } c.stroke();
  c.restore(); c.restore();
  PORTRAIT.bear(c, S, { chest: function (cc) {
    cc.save(); cc.beginPath(); cc.ellipse(50, 104, 46, 36, 0, 0, 6.2832); cc.clip();
    var jg = cc.createLinearGradient(14, 70, 86, 104); jg.addColorStop(0, '#ee4a54'); jg.addColorStop(0.6, '#c42634'); jg.addColorStop(1, '#7a101c');
    cc.fillStyle = jg; cc.fillRect(0, 66, 100, 40);
    [-1, 1].forEach(function (s) {                                             // the stripes over the shoulders
      cc.save(); cc.translate(50 + s * 34, 86); cc.rotate(s * 0.55);
      cc.fillStyle = '#ffffff'; cc.fillRect(-12, -3.4, 24, 2.6); cc.fillRect(-12, 2.2, 24, 1.8);
      cc.fillStyle = '#1c2c66'; cc.fillRect(-12, -0.8, 24, 3);
      cc.restore();
    });
    var sh = cc.createRadialGradient(36, 80, 4, 50, 92, 48); sh.addColorStop(0, 'rgba(255,220,220,.2)'); sh.addColorStop(1, 'rgba(30,0,6,.35)');
    cc.fillStyle = sh; cc.fillRect(0, 66, 100, 40);
    cc.restore();
    cc.fillStyle = '#1c2c66'; cc.beginPath(); cc.moveTo(42, 74); cc.lineTo(50, 88); cc.lineTo(58, 74); cc.lineTo(55, 74); cc.lineTo(50, 83); cc.lineTo(45, 74); cc.closePath(); cc.fill();
    cc.strokeStyle = '#ffffff'; cc.lineWidth = 0.6; cc.beginPath(); for (var k = 0; k < 3; k++) { cc.moveTo(47.4 + k * 0.4, 77 + k * 2.6); cc.lineTo(52.6 - k * 0.4, 78.4 + k * 2.6); cc.moveTo(52.6 - k * 0.4, 77 + k * 2.6); cc.lineTo(47.4 + k * 0.4, 78.4 + k * 2.6); } cc.stroke();
    cc.fillStyle = '#ffffff'; ptEll(cc, 50, 96, 6.6, 6.6); cc.fill();                 // the crest: a star in a ring
    cc.strokeStyle = '#1c2c66'; cc.lineWidth = 1; ptEll(cc, 50, 96, 6.6, 6.6); cc.stroke();
    cc.fillStyle = '#1c2c66'; cc.beginPath();
    for (var p = 0; p < 10; p++) { var a = p / 10 * 6.2832 - Math.PI / 2, rr = p % 2 ? 2.1 : 4.6; cc.lineTo(50 + Math.cos(a) * rr, 96 + Math.sin(a) * rr); }
    cc.closePath(); cc.fill();
  } });
  /* the helmet over his head and ears, the white stripe, the vents */
  var Hm = [[22.4, 34], [23.6, 24], [29, 15.6], [38, 9.6], [50, 7.6], [62, 9.6], [71, 15.6], [76.4, 24], [77.6, 34], [70, 30.4], [60, 28.8], [50, 28.4], [40, 28.8], [30, 30.4]];
  c.fillStyle = 'rgba(10,14,30,.3)'; ptCurve(c, Hm.map(function (q) { return [q[0] + 1, q[1] + 1.6]; })); c.fill();
  c.fillStyle = ptRound(c, 42, 16, 30, 16, ['#4a64b2', '#20347a', '#0e1a44'], 0.35, 0.3); ptCurve(c, Hm); c.fill();
  c.save(); ptCurve(c, Hm); c.clip();
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(46.6, 6); c.quadraticCurveTo(48, 18, 46.8, 30); c.lineTo(53.2, 30); c.quadraticCurveTo(52, 18, 53.4, 6); c.closePath(); c.fill();
  c.fillStyle = '#0a1230';
  [[34, 18, -0.5], [66, 18, 0.5], [40, 12.6, -0.3], [60, 12.6, 0.3]].forEach(function (v) { ptEll(c, v[0], v[1], 1.2, 3.4, v[2]); c.fill(); });
  c.fillStyle = 'rgba(255,255,255,.3)'; ptEll(c, 34, 14, 6, 2.2, -0.6); c.fill();
  c.restore();
  [-1, 1].forEach(function (s) {                                               // the ear guards and the visor's screws
    c.fillStyle = '#16245a'; ptEll(c, 50 + s * 25.4, 36.6, 4.6, 6.4); c.fill();
    c.fillStyle = '#0a1230'; ptEll(c, 50 + s * 25.4, 36.6, 1.6, 2.4); c.fill();
    c.fillStyle = '#c8ccd6'; ptEll(c, 50 + s * 25, 30.6, 1.3, 1.3); c.fill();
  });
  /* the visor, clear, over his eyes: its rim, the light on it */
  var V = [[25, 30.4], [50, 28], [75, 30.4], [74, 43], [62, 47.6], [50, 48.6], [38, 47.6], [26, 43]];
  c.fillStyle = 'rgba(200,232,250,.28)'; ptCurve(c, V); c.fill();
  c.strokeStyle = 'rgba(240,250,255,.85)'; c.lineWidth = 0.7; ptCurve(c, V); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(31, 33.4); c.quadraticCurveTo(38, 31, 46, 31.4); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(66, 44); c.quadraticCurveTo(70, 42, 72, 38); c.stroke();
};

/* the arctic fox, a kitsune (22 Dec 2026, the owner chose it of four):
   the red and white rope round his neck under the ruff of his cheeks, the
   golden bell hanging from it on his chest, a zigzag paper streamer
   either side; nine tails fanned up behind him; the white fox mask
   painted in red over his face; a wisp
   of blue foxfire at the bottom left. Each white thing is drawn round in slate, as he is. */
PORTRAIT_ALT.kitsune = function (c, S) {
  var RED = '#d6282c', RED_D = '#86121a', INK = 'rgba(52,62,84,.85)';
  /* only him and his mask before the sky (the owner, 22 Dec 2026: the
     smoke and what was behind him, his nine tails and the foxfire, taken
     off his picture; on the hill he keeps his nine tails) */
  PORTRAIT.fox(c, S, { masked: true, chest: function (cc) {
    /* the streamers, hanging from the rope over his chest */
    [-1, 1].forEach(function (s) {
      var Z = [[0, 0], [3.6, 4.6], [-0.6, 8.8], [3, 13.2], [-0.8, 17.2], [2.4, 21.4]];
      cc.save(); cc.translate(50 + s * 15, 79.4); cc.rotate(s * 0.18); cc.scale(s, 1);
      var zig = function (dx, dy) { cc.beginPath(); cc.moveTo(Z[0][0] + dx, Z[0][1] + dy); for (var i = 1; i < Z.length; i++) cc.lineTo(Z[i][0] + dx, Z[i][1] + dy); };
      cc.lineJoin = 'miter'; cc.lineCap = 'butt';
      cc.strokeStyle = 'rgba(15,22,40,.22)'; cc.lineWidth = 4.4; zig(1, 1.4); cc.stroke();
      cc.strokeStyle = INK; cc.lineWidth = 4.6; zig(0, 0); cc.stroke();
      cc.strokeStyle = '#ffffff'; cc.lineWidth = 3.4; zig(0, 0); cc.stroke();
      cc.strokeStyle = 'rgba(150,164,190,.6)'; cc.lineWidth = 0.8; zig(0.9, 0.5); cc.stroke();
      cc.restore();
    });
    /* the rope: red, a white strand wound round it */
    var rope = function (dx, dy) { cc.beginPath(); cc.moveTo(22 + dx, 70 + dy); cc.quadraticCurveTo(50 + dx, 90 + dy, 78 + dx, 70 + dy); };
    cc.lineJoin = 'round'; cc.lineCap = 'round';
    cc.strokeStyle = 'rgba(15,22,40,.25)'; cc.lineWidth = 5.6; rope(1, 1.6); cc.stroke();
    cc.strokeStyle = RED_D; cc.lineWidth = 5.8; rope(0, 0); cc.stroke();
    cc.strokeStyle = RED; cc.lineWidth = 4.4; rope(0, 0); cc.stroke();
    cc.strokeStyle = '#ffffff'; cc.lineWidth = 1.5; cc.beginPath();
    for (var i = 0; i <= 18; i++) {
      var t = i / 18, x = (1 - t) * (1 - t) * 22 + 2 * (1 - t) * t * 50 + t * t * 78, y = (1 - t) * (1 - t) * 70 + 2 * (1 - t) * t * 90 + t * t * 70;
      cc.moveTo(x - 1.2, y - 1.8); cc.lineTo(x + 1.2, y + 1.8);
    }
    cc.stroke();
    cc.strokeStyle = 'rgba(255,200,190,.6)'; cc.lineWidth = 0.8; rope(-0.4, -1.4); cc.stroke();
    /* the bell on its loop, gold, its slit and its round mouth */
    cc.strokeStyle = RED_D; cc.lineWidth = 1.4; cc.beginPath(); cc.moveTo(50, 80); cc.lineTo(50, 84); cc.stroke();
    cc.fillStyle = 'rgba(15,22,40,.25)'; ptEll(cc, 51.2, 90.6, 6.2, 6.2); cc.fill();
    cc.fillStyle = ptRound(cc, 50, 89, 6, 6, ['#fff6c8', '#f0c23e', '#8a5c0c'], 0.4, 0.4); ptEll(cc, 50, 89, 6, 6); cc.fill();
    cc.strokeStyle = '#5e3e06'; cc.lineWidth = 0.7; ptEll(cc, 50, 89, 6, 6); cc.stroke();
    cc.strokeStyle = 'rgba(94,62,6,.8)'; cc.lineWidth = 0.8; cc.beginPath(); cc.moveTo(44.2, 88.4); cc.quadraticCurveTo(50, 90.4, 55.8, 88.4); cc.stroke();
    cc.fillStyle = '#3a2606'; ptEll(cc, 50, 92.4, 1.5, 1.1); cc.fill();
    cc.fillStyle = '#3a2606'; cc.fillRect(49.4, 92.4, 1.2, 2.8);
    cc.fillStyle = 'rgba(255,255,255,.85)'; ptEll(cc, 47.6, 86.2, 1.8, 1, -0.6); cc.fill();
  } });
  /* the mask, as the owner showed it (22 Dec 2026, a third picture:
     "incearca sa faci asta"): a carved kitsune mask, ivory, inked with a
     fine hatching in its shade: tall narrow ears red inside, deep brows
     over dark eye holes, high cheekbones, a narrow muzzle out to a red
     nose, a mouth with two small fangs; on its brow a red flame with a
     round spot either side and a thin flame between, red round the eyes
     out to the temples and down the cheeks. It covers all his face; his
     eyes glint gold in its eye holes. */
  var IV = '#f8f3ea', IVS = '#dcd4e0', IVD = '#bdb3c8', INK = '#3a1820', RD = '#d6344a', RDD = '#8e1a2c';
  var RH = [[55, 24.2, 59.4, 25.6], [61.6, 18, 64.6, 10.4, 68.2, 5.6], [71.4, 12, 74.6, 22, 75.2, 32.4], [76.8, 36, 77.8, 41.4, 77.4, 46.6],
            [76.4, 52, 72.4, 56.6, 66.4, 59.6], [63.4, 61.4, 61.2, 64.6, 60.4, 68.4], [59.8, 73, 56.6, 77.4, 50, 78.2]];
  var shape = function (dx, dy) {
    var i, q, st = [[50, 25]];
    c.beginPath(); c.moveTo(50 + dx, 25 + dy);
    for (i = 0; i < RH.length; i++) {
      q = RH[i];
      if (q.length === 4) c.quadraticCurveTo(q[0] + dx, q[1] + dy, q[2] + dx, q[3] + dy);
      else c.bezierCurveTo(q[0] + dx, q[1] + dy, q[2] + dx, q[3] + dy, q[4] + dx, q[5] + dy);
      st.push([q[q.length - 2], q[q.length - 1]]);
    }
    for (i = RH.length - 1; i >= 0; i--) {
      q = RH[i];
      if (q.length === 4) c.quadraticCurveTo(100 - q[0] + dx, q[1] + dy, 100 - st[i][0] + dx, st[i][1] + dy);
      else c.bezierCurveTo(100 - q[2] + dx, q[3] + dy, 100 - q[0] + dx, q[1] + dy, 100 - st[i][0] + dx, st[i][1] + dy);
    }
    c.closePath();
  };
  var leaf = function (x0, y0, x1, y1, w, bend, col) {
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / l, ny = dx / l, bx = mx + nx * bend, by = my + ny * bend;
    c.beginPath(); c.moveTo(x0, y0);
    c.quadraticCurveTo(bx + nx * w, by + ny * w, x1, y1);
    c.quadraticCurveTo(bx - nx * w, by - ny * w, x0, y0); c.closePath();
    c.fillStyle = col || RD; c.fill();
  };
  var hatch = function (x0, y0, x1, y1, n, len, ang, al) {
    c.strokeStyle = 'rgba(58,24,32,' + al + ')'; c.lineWidth = 0.32; c.beginPath();
    for (var i = 0; i < n; i++) {
      var t = (i + 0.5) / n, x = x0 + (x1 - x0) * t + (ptH(i * 2.7 + x0) - 0.5) * 1.2, y = y0 + (y1 - y0) * t + (ptH(i * 1.3 + y0) - 0.5) * 1.2;
      c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    }
    c.stroke();
  };
  c.fillStyle = 'rgba(15,22,40,.32)'; shape(1.4, 2); c.fill();
  c.fillStyle = IV; shape(0, 0); c.fill();
  c.save(); shape(0, 0); c.clip();
  /* the carving: the shade down its far side and round its edge, under
     the brows and the cheekbones, along the muzzle; a glint down its bridge */
  c.strokeStyle = IVS; c.lineWidth = 3; shape(0, 0); c.stroke();
  c.fillStyle = IVS; c.beginPath(); c.moveTo(79, 26); c.bezierCurveTo(72, 40, 70, 54, 60, 66); c.lineTo(55, 80); c.lineTo(82, 80); c.closePath(); c.fill();
  c.fillStyle = IVD; c.beginPath(); c.moveTo(80, 40); c.bezierCurveTo(76, 50, 70, 58, 62, 64); c.lineTo(60, 80); c.lineTo(82, 80); c.closePath(); c.fill();
  [-1, 1].forEach(function (s) {
    var X = function (x) { return 50 + s * (x - 50); };
    c.fillStyle = s < 0 ? '#e8e2ea' : IVD;
    c.beginPath(); c.moveTo(X(22), 47); c.quadraticCurveTo(X(30), 52.4, X(37), 59.6); c.quadraticCurveTo(X(29), 57.6, X(22), 60); c.closePath(); c.fill();
    c.fillStyle = s < 0 ? '#ebe5ec' : IVS;
    c.beginPath(); c.moveTo(X(45.2), 55.4); c.quadraticCurveTo(X(46.4), 62, X(47.4), 67.6); c.quadraticCurveTo(X(44.4), 63, X(42.4), 57.4); c.closePath(); c.fill();
  });
  c.fillStyle = '#ffffff'; ptEll(c, 49.4, 58.6, 1.2, 6.6); c.fill();
  ptEll(c, 46, 31.6, 3.2, 1.4); c.fill();
  /* the ears' insides, red, with their hatching */
  [-1, 1].forEach(function (s) {
    var X = function (x) { return 50 + s * (x - 50); };
    c.beginPath(); c.moveTo(X(40.2), 27);
    c.bezierCurveTo(X(38.4), 19.6, X(35.6), 13, X(32.6), 9.4);
    c.bezierCurveTo(X(30.2), 15, X(28), 23, X(27.6), 31);
    c.quadraticCurveTo(X(33.4), 27.6, X(40.2), 27); c.closePath();
    c.fillStyle = RD; c.fill();
    c.save(); c.clip();
    c.fillStyle = RDD; c.beginPath(); c.moveTo(X(41), 28); c.bezierCurveTo(X(38.6), 20, X(35.6), 13, X(32.6), 9); c.lineTo(X(36), 9); c.bezierCurveTo(X(38.4), 15, X(40.6), 21, X(42.4), 28); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(70,10,20,.55)'; c.lineWidth = 0.4; c.beginPath();
    for (var i = 0; i < 9; i++) { var x = X(29.6 + i * 1.2), y = 30 - i * 0.2; c.moveTo(x, y); c.quadraticCurveTo(X(31 + i * 0.6), 22, X(32.8 + i * 0.1), 12 + i * 0.4); }
    c.stroke();
    c.fillStyle = 'rgba(255,170,180,.5)'; leaf(X(29.4), 28, X(31.8), 14, 0.5, s * -0.6, 'rgba(255,170,180,.5)');
    c.restore();
  });
  /* the red round the eyes: over them out to the temples, under them down the cheeks */
  [-1, 1].forEach(function (s) {
    var X = function (x) { return 50 + s * (x - 50); };
    c.fillStyle = RD;
    c.beginPath(); c.moveTo(X(46.2), 50.2); c.quadraticCurveTo(X(36.4), 42.6, X(23.6), 40.2);
    c.quadraticCurveTo(X(23.4), 43.6, X(25), 45.8); c.quadraticCurveTo(X(35), 46.4, X(44.4), 52.6); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(X(44.8), 54.4); c.quadraticCurveTo(X(34.4), 53.4, X(24.4), 48.6);
    c.quadraticCurveTo(X(26.6), 53.4, X(28.6), 54.6); c.quadraticCurveTo(X(37), 58.4, X(44.2), 56.8); c.closePath(); c.fill();
    c.fillStyle = RDD;
    c.beginPath(); c.moveTo(X(25), 45.8); c.quadraticCurveTo(X(35), 46.4, X(44.4), 52.6); c.quadraticCurveTo(X(35.4), 47.8, X(26.4), 47.6); c.closePath(); c.fill();
  });
  /* the flame on its brow, its spots, the thin flames between */
  c.beginPath(); c.moveTo(50, 28.4);
  c.bezierCurveTo(51.4, 33.4, 55, 36.4, 54.2, 39.8); c.bezierCurveTo(53.6, 42.4, 51, 43.8, 50, 49.4);
  c.bezierCurveTo(49, 43.8, 46.4, 42.4, 45.8, 39.8); c.bezierCurveTo(45, 36.4, 48.6, 33.4, 50, 28.4); c.closePath();
  c.fillStyle = RD; c.fill();
  leaf(48.8, 31.6, 47.4, 40.4, 0.7, 0.5, '#f07a88');
  [-1, 1].forEach(function (s) {
    var X = function (x) { return 50 + s * (x - 50); };
    leaf(X(46.4), 47, X(42.6), 37.2, 0.85, s * 0.9);
    c.save(); c.translate(X(39.4), 38.8); c.rotate(s * -0.35);
    c.fillStyle = RD; ptEll(c, 0, 0, 3.6, 3); c.fill();
    c.fillStyle = '#f07a88'; ptEll(c, -0.9, -0.9, 1.3, 0.8); c.fill();
    c.restore();
  });
  /* the hatching in its shade */
  hatch(70, 30, 76, 56, 22, 2.6, 2.2, 0.3);
  hatch(62, 62, 72, 56, 9, 2.2, 2, 0.28);
  hatch(26, 30, 24, 46, 8, 2, 2.4, 0.18);
  hatch(38, 70, 62, 70, 12, 1.6, 1.3, 0.16);
  c.restore();
  /* the eye holes, dark, red deep in them, his eyes glinting gold */
  [-1, 1].forEach(function (s) {
    c.save(); c.translate(50 + s * 11.6, 50.2); c.scale(s, 1); c.rotate(-0.34);
    var hole = function () { c.beginPath(); c.moveTo(-6.8, 0.4); c.quadraticCurveTo(-0.6, -3.8, 6.4, -0.6); c.quadraticCurveTo(0, 3.4, -6.8, 0.4); c.closePath(); };
    c.fillStyle = '#22101a'; hole(); c.fill();
    c.save(); hole(); c.clip();
    ptGlow(c, 0, 1.8, 6, 2.2, '170,30,50', 0.75);
    c.fillStyle = S.eye || '#c8963a'; ptEll(c, -0.6, -0.2, 2.2, 1.9); c.fill();
    c.fillStyle = '#121216'; ptEll(c, -0.6, -0.2, 0.7, 1.6); c.fill();
    c.fillStyle = '#ffffff'; ptEll(c, -1.4, -0.9, 0.7, 0.55); c.fill();
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 0.8; hole(); c.stroke();
    c.lineWidth = 0.5; c.beginPath(); c.moveTo(-7.4, -1.4); c.quadraticCurveTo(-0.4, -6, 7.6, -2.6); c.stroke();   // the brow's carved edge
    c.restore();
  });
  /* the lines of the carving: the cheekbones, the muzzle's sides, the brow */
  c.strokeStyle = 'rgba(58,24,32,.6)'; c.lineWidth = 0.45; c.lineCap = 'round'; c.beginPath();
  [-1, 1].forEach(function (s) {
    var X = function (x) { return 50 + s * (x - 50); };
    c.moveTo(X(24.2), 50.6); c.quadraticCurveTo(X(30), 56.6, X(36.4), 59);
    c.moveTo(X(45), 55.4); c.quadraticCurveTo(X(46.4), 61, X(46.6), 66.4);
    c.moveTo(X(41.6), 61.4); c.quadraticCurveTo(X(40.6), 65.6, X(41.4), 70.4);
  });
  c.moveTo(47.6, 46.4); c.quadraticCurveTo(50, 45.4, 52.4, 46.4);
  c.stroke();
  /* the nose, the mouth, its two small fangs, the chin */
  c.fillStyle = '#d84a5a'; c.beginPath(); c.moveTo(46.6, 68.6); c.quadraticCurveTo(50, 67.2, 53.4, 68.6); c.quadraticCurveTo(52.4, 71.6, 50, 72.2); c.quadraticCurveTo(47.6, 71.6, 46.6, 68.6); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,220,225,.8)'; ptEll(c, 48.8, 68.8, 1.2, 0.5); c.fill();
  c.strokeStyle = INK; c.lineWidth = 0.6; c.stroke();
  c.beginPath(); c.moveTo(46.6, 68.6); c.quadraticCurveTo(50, 67.2, 53.4, 68.6); c.quadraticCurveTo(52.4, 71.6, 50, 72.2); c.quadraticCurveTo(47.6, 71.6, 46.6, 68.6); c.closePath(); c.stroke();
  [-1, 1].forEach(function (s) {
    var X = function (x) { return 50 + s * (x - 50); };
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(X(46), 73.6); c.lineTo(X(47.6), 73.9); c.lineTo(X(46.9), 76.2); c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 0.4; c.stroke();
  });
  c.strokeStyle = INK; c.lineWidth = 0.7; c.beginPath();
  c.moveTo(50, 72.2); c.lineTo(50, 73.4);
  c.moveTo(43.8, 72.8); c.quadraticCurveTo(50, 74.8, 56.2, 72.8);
  c.stroke();
  c.lineWidth = 0.45; c.beginPath(); c.moveTo(46.2, 76.6); c.quadraticCurveTo(50, 77.4, 53.8, 76.6); c.stroke();
  /* its ink line, last, over all */
  c.strokeStyle = INK; c.lineWidth = 1.2; c.lineJoin = 'round'; shape(0, 0); c.stroke();
};


function paintPortrait(c, size, id, alt) {
  var S = null;
  for (var i = 0; i < SKINS.length; i++) if (SKINS[i].id === id) S = SKINS[i];
  if (!S) S = SKINS[0];
  c.save(); c.scale(size / 100, size / 100);
  c.lineJoin = 'round'; c.lineCap = 'round';
  ptDisc(c);
  var A = alt && PORTRAIT_ALT[alt];
  PT_OLD = S.id === 'muskox' || S.id === 'dragon';
  try {
    if (A) A(c, S);
    else if (PORTRAIT[S.id]) PORTRAIT[S.id](c, S);
  } finally { PT_OLD = false; }
  c.restore();
}
/* a portrait once painted at a size is kept, and copied after: the 1.3.8
   faces take some thousands of strokes, and the board shows dozens */
var PT_MADE = {}, PT_MADE_N = 0;
function drawPortrait(cv, size, id, alt) {
  if (!cv || !cv.getContext) return;
  var k = Math.min(window.devicePixelRatio || 1, 2.5);
  var W = Math.round(size * k);
  cv.width = W; cv.height = W;
  cv.style.width = size + 'px'; cv.style.height = size + 'px';
  var c = cv.getContext('2d'), key = id + '|' + (alt || '') + '|' + W, done = PT_MADE[key];
  if (done) { c.drawImage(done, 0, 0); return; }
  c.setTransform(k, 0, 0, k, 0, 0);
  c.clearRect(0, 0, size, size);
  /* its coat (coats.js, 23 Dec 2026): the animal painted alone, so the ice
     disc behind it is never taken for a white coat, coated, then laid on
     the disc. The fur flows out from the nose, over the face and down the
     shoulders. */
  var C = typeof COATS !== 'undefined' && COATS.on && typeof Game !== 'undefined' && Game.coatOf ? Game.coatOf(id, alt) : null;
  var lone = C && C.kind ? document.createElement('canvas') : null;
  if (lone && lone.getContext) {
    lone.width = W; lone.height = W;
    var lc = lone.getContext('2d');
    lc.setTransform(k, 0, 0, k, 0, 0);
    PT_NODISC = true;
    try { paintPortrait(lc, size, id, alt); } finally { PT_NODISC = false; }
    var pu = W / 100;
    COATS.lay(lone, C.body, { kind: C.kind, u: pu, head: [50 * pu, 56 * pu], front: true, seed: C.id + (alt || '') + 'face' });
    c.save(); c.scale(size / 100, size / 100); ptDisc(c); c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(lone, 0, 0);
  } else paintPortrait(c, size, id, alt);
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (PT_MADE_N > 60) { PT_MADE = {}; PT_MADE_N = 0; }
  var keep = document.createElement('canvas'); keep.width = W; keep.height = W;
  keep.getContext('2d').drawImage(cv, 0, 0); PT_MADE[key] = keep; PT_MADE_N++;
}

/* ---- Emblems (1.3.3): a title's icon and a trophy's medal ----
   The owner, 20 Nov 2026: titles get icons, and a player picks up to three
   of their trophies as medals, shown on their card (in My profile, and on
   the board when someone opens it). Each is a small glyph drawn in a box
   from -1 to 1, the same glyph for a title and the trophies of its kind. */
var EMBLEM_GLYPH = {
  flake: function (c) {
    c.lineWidth = .16; c.lineCap = 'round';
    for (var i = 0; i < 6; i++) {
      c.save(); c.rotate(i * Math.PI / 3);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -.82);
      c.moveTo(0, -.45); c.lineTo(-.22, -.64); c.moveTo(0, -.45); c.lineTo(.22, -.64);
      c.stroke(); c.restore();
    }
  },
  mountain: function (c) {
    c.beginPath(); c.moveTo(-.9, .62); c.lineTo(-.28, -.5); c.lineTo(.02, .02); c.lineTo(.3, -.28); c.lineTo(.9, .62); c.closePath(); c.fill();
    c.save(); c.globalCompositeOperation = 'destination-out';
    c.beginPath(); c.moveTo(-.28, -.5); c.lineTo(-.48, -.14); c.lineTo(-.34, -.2); c.lineTo(-.24, -.08); c.lineTo(-.12, -.21); c.closePath(); c.fill();
    c.restore();
  },
  fish: function (c) {
    c.beginPath(); c.moveTo(-.55, 0);
    c.quadraticCurveTo(-.05, -.6, .5, 0); c.quadraticCurveTo(-.05, .6, -.55, 0); c.fill();
    c.beginPath(); c.moveTo(-.45, 0); c.lineTo(-.88, -.38); c.lineTo(-.8, 0); c.lineTo(-.88, .38); c.closePath(); c.fill();
    c.save(); c.globalCompositeOperation = 'destination-out';
    c.beginPath(); c.arc(.22, -.07, .08, 0, 7); c.fill(); c.restore();
  },
  path: function (c) {
    c.lineWidth = .2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-.6, .75); c.bezierCurveTo(.6, .45, -.7, -.15, .1, -.4); c.stroke();
    c.beginPath(); c.moveTo(.1, -.85); c.lineTo(.1, -.35); c.lineWidth = .1; c.stroke();
    c.beginPath(); c.moveTo(.1, -.85); c.lineTo(.62, -.7); c.lineTo(.1, -.55); c.closePath(); c.fill();
  },
  star: function (c) {
    c.beginPath();
    for (var i = 0; i < 10; i++) { var r = i % 2 ? .38 : .88, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r + .05); }
    c.closePath(); c.fill();
  },
  watch: function (c) {
    c.lineWidth = .16; c.lineCap = 'round';
    c.beginPath(); c.arc(0, .1, .62, 0, 7); c.stroke();
    c.fillRect(-.16, -.86, .32, .18);
    c.beginPath(); c.moveTo(0, .1); c.lineTo(0, -.28); c.moveTo(0, .1); c.lineTo(.26, .24); c.stroke();
  },
  avalanche: function (c) {
    c.beginPath(); c.moveTo(-.9, .7); c.lineTo(.9, .7); c.lineTo(.9, -.2); c.closePath(); c.fill();
    [[-.45, -.3, .2], [-.05, -.55, .17], [.35, -.68, .14], [-.62, .1, .15]].forEach(function (b) { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 7); c.fill(); });
  },
  calendar: function (c) {
    c.lineWidth = .14;
    c.beginPath(); c.rect(-.7, -.55, 1.4, 1.3); c.stroke();
    c.fillRect(-.7, -.55, 1.4, .34);
    c.fillRect(-.42, -.85, .14, .4); c.fillRect(.28, -.85, .14, .4);
    c.beginPath(); c.moveTo(-.32, .26); c.lineTo(-.06, .5); c.lineTo(.36, .02); c.lineWidth = .16; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  },
  paw: function (c) {
    c.beginPath(); c.ellipse(0, .32, .4, .34, 0, 0, 7); c.fill();
    [[-.55, -.12, .17], [-.22, -.48, .18], [.22, -.48, .18], [.55, -.12, .17]].forEach(function (b) { c.beginPath(); c.ellipse(b[0], b[1], b[2] * .85, b[2] * 1.1, b[0] * .5, 0, 7); c.fill(); });
  },
  crown: function (c) {
    c.beginPath(); c.moveTo(-.8, .5); c.lineTo(-.85, -.4); c.lineTo(-.4, .02); c.lineTo(0, -.62); c.lineTo(.4, .02); c.lineTo(.85, -.4); c.lineTo(.8, .5); c.closePath(); c.fill();
    c.fillRect(-.8, .58, 1.6, .2);
    [[-.85, -.48], [0, -.72], [.85, -.48]].forEach(function (b) { c.beginPath(); c.arc(b[0], b[1], .12, 0, 7); c.fill(); });
  },
  flag: function (c) {
    c.fillRect(-.55, -.8, .13, 1.6);
    c.beginPath(); c.moveTo(-.45, -.78); c.quadraticCurveTo(0, -.95, .25, -.7); c.quadraticCurveTo(.5, -.5, .75, -.62); c.lineTo(.75, .02); c.quadraticCurveTo(.5, .12, .25, -.04); c.quadraticCurveTo(0, -.25, -.45, -.1); c.closePath(); c.fill();
  },
  coin: function (c) {
    c.beginPath(); c.arc(0, 0, .78, 0, 7); c.fill();
    c.save(); c.globalCompositeOperation = 'destination-out';
    c.lineWidth = .1; c.beginPath(); c.arc(0, 0, .58, 0, 7); c.stroke();
    c.beginPath(); for (var i = 0; i < 10; i++) { var r = i % 2 ? .16 : .38, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r + .03); } c.closePath(); c.fill();
    c.restore();
  },
  ring: function (c) {
    c.lineWidth = .2;
    c.beginPath(); c.ellipse(0, 0, .5, .78, 0, 0, 7); c.stroke();
    c.lineWidth = .08; c.beginPath(); c.moveTo(-.9, .55); c.quadraticCurveTo(0, .1, .9, -.55); c.stroke();
  },
  jump: function (c) {
    c.beginPath(); c.moveTo(-.9, .72); c.lineTo(.1, .72); c.lineTo(.1, .3); c.closePath(); c.fill();
    c.lineWidth = .14; c.lineCap = 'round'; c.setLineDash([.18, .14]);
    c.beginPath(); c.moveTo(.1, .2); c.quadraticCurveTo(.4, -.7, .8, -.2); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(.5, -.5, .16, 0, 7); c.fill();
  },
  shield: function (c) {
    c.beginPath(); c.moveTo(0, -.85); c.lineTo(.7, -.58); c.quadraticCurveTo(.7, .45, 0, .88); c.quadraticCurveTo(-.7, .45, -.7, -.58); c.closePath(); c.fill();
    c.save(); c.globalCompositeOperation = 'destination-out';
    c.lineWidth = .15; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-.28, 0); c.lineTo(-.04, .25); c.lineTo(.32, -.22); c.stroke(); c.restore();
  },
  gem: function (c) {
    c.beginPath(); c.moveTo(-.75, -.25); c.lineTo(-.4, -.68); c.lineTo(.4, -.68); c.lineTo(.75, -.25); c.lineTo(0, .82); c.closePath(); c.fill();
    c.save(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = .07;
    c.beginPath(); c.moveTo(-.75, -.25); c.lineTo(.75, -.25); c.moveTo(-.2, -.68); c.lineTo(-.3, -.25); c.lineTo(0, .7); c.moveTo(.2, -.68); c.lineTo(.3, -.25); c.stroke(); c.restore();
  },
  /* four of their own (the owner, 21 Dec 2026), so no two trophies share a medal */
  nofish: function (c) {                       // a fish struck through: none caught
    EMBLEM_GLYPH.fish(c);
    c.save(); c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round';
    c.lineWidth = .34; c.beginPath(); c.moveTo(-.72, .66); c.lineTo(.72, -.66); c.stroke(); c.restore();
    c.lineCap = 'round'; c.lineWidth = .14; c.beginPath(); c.moveTo(-.72, .66); c.lineTo(.72, -.66); c.stroke();
  },
  fishes: function (c) {                       // two fish: many, over time
    [[-.12, -.36, .7], [.16, .36, .7]].forEach(function (f) {
      c.save(); c.translate(f[0], f[1]); c.scale(f[2], f[2]); EMBLEM_GLYPH.fish(c); c.restore();
    });
  },
  hand: function (c) {                         // an open hand, held steady
    c.lineCap = 'round'; c.lineWidth = .2;
    [[-.34, -.52], [-.12, -.74], [.1, -.72], [.31, -.54]].forEach(function (f) {
      c.beginPath(); c.moveTo(f[0], .05); c.lineTo(f[0], f[1]); c.stroke();
    });
    c.beginPath(); c.moveTo(-.44, .2); c.lineTo(-.44, -.02); c.quadraticCurveTo(-.44, -.12, -.34, -.12);
    c.lineTo(.34, -.12); c.quadraticCurveTo(.44, -.12, .44, -.02); c.lineTo(.44, .38);
    c.quadraticCurveTo(.44, .82, 0, .82); c.quadraticCurveTo(-.44, .82, -.44, .38); c.closePath(); c.fill();
    c.lineWidth = .21; c.beginPath(); c.moveTo(-.38, .4); c.quadraticCurveTo(-.62, .22, -.74, -.08); c.stroke();
  },
  x3: function (c) {                           // the catch at x3
    c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = .2;
    c.beginPath(); c.moveTo(-.78, -.22); c.lineTo(-.28, .3); c.moveTo(-.28, -.22); c.lineTo(-.78, .3); c.stroke();
    c.lineWidth = .21;
    c.beginPath(); c.arc(.36, -.3, .26, Math.PI * 1.1, Math.PI * 2.45); c.stroke();
    c.beginPath(); c.arc(.36, .3, .3, Math.PI * 1.55, Math.PI * 2.9); c.stroke();
  },
  step: function (c) {                         // a light footprint
    c.beginPath(); c.ellipse(.04, -.08, .3, .46, .12, 0, 7); c.fill();
    c.beginPath(); c.ellipse(-.06, .56, .23, .24, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(-.22, .1); c.lineTo(.17, .2); c.lineTo(.12, .5); c.lineTo(-.26, .5); c.closePath(); c.fill();
    [[-.2, -.72, .12], [.01, -.8, .1], [.17, -.77, .085], [.3, -.68, .075], [.39, -.56, .065]].forEach(function (b) {
      c.beginPath(); c.arc(b[0], b[1], b[2], 0, 7); c.fill();
    });
  },
  bolt: function (c) {
    c.beginPath(); c.moveTo(.2, -.9); c.lineTo(-.55, .12); c.lineTo(-.05, .12); c.lineTo(-.22, .9); c.lineTo(.58, -.18); c.lineTo(.06, -.18); c.closePath(); c.fill();
  },
  burst: function (c) {
    c.beginPath();
    for (var i = 0; i < 16; i++) { var r = i % 2 ? .38 : (i % 4 ? .7 : .9), a = i * Math.PI / 8; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.fill();
  },
  heart: function (c) {
    c.beginPath(); c.moveTo(0, .78);
    c.bezierCurveTo(-.95, .1, -.75, -.85, 0, -.38); c.bezierCurveTo(.75, -.85, .95, .1, 0, .78); c.fill();
  },
  fork: function (c) {
    c.lineWidth = .2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, .85); c.lineTo(0, .05); c.quadraticCurveTo(0, -.25, -.5, -.55); c.moveTo(0, .05); c.quadraticCurveTo(0, -.25, .5, -.55); c.stroke();
    c.beginPath(); c.moveTo(-.72, -.76); c.lineTo(-.32, -.74); c.lineTo(-.62, -.4); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(.72, -.76); c.lineTo(.32, -.74); c.lineTo(.62, -.4); c.closePath(); c.fill();
  }
};
/* a title's glyph and its colours (top, bottom) */
var TITLE_ICON = {
  rookie: ['flake', '#8fd6ff', '#2f86d6'], far: ['mountain', '#9ad7ff', '#3069b8'], fisher: ['fish', '#ffb08a', '#e0563a'],
  liner: ['path', '#a6e88a', '#2f9a52'], stars: ['star', '#ffe27a', '#e09a12'], clock: ['watch', '#ffd08a', '#e0702a'],
  storm: ['avalanche', '#c8e4ff', '#5470c8'], daily: ['calendar', '#ffa6c8', '#d0457e'], keeper: ['paw', '#e0b48a', '#8a5a32'],
  legend: ['crown', '#fff0a0', '#d08a00']
};
/* a trophy's glyph */
var ACH_GLYPH = {
  first: 'flag', dist500: 'mountain', dist2000: 'mountain', dist5000: 'mountain', runfish30: 'fish', fish500: 'fishes', fish3000: 'fish',
  gold1: 'coin', gold25: 'coin', gates100: 'ring', jump1: 'jump', jump50: 'jump', saves10: 'shield', wear3: 'paw', wearAll: 'paw',
  find1: 'gem', find10: 'gem', rush5: 'bolt', smash50: 'burst', revive1: 'heart', forks10: 'fork', lines1: 'path', linesAll: 'path',
  stars18: 'star', rush500: 'watch', rush2000: 'watch', clocks50: 'watch', daily1: 'calendar', streak3: 'calendar', streak7: 'calendar',
  av500: 'avalanche', av1500: 'avalanche', avrings50: 'ring',
  dry500: 'nofish', clean1000: 'hand', gold5run: 'coin', combo3: 'x3', nosnow1500: 'step', spans10: 'path'
};
/* a medal's metal from what the trophy pays */
var MEDAL_METAL = {
  bronze: ['#ffd2a6', '#d08850', '#8a4e22', '#6a3612', '#c0563a'],
  silver: ['#ffffff', '#c6d4e0', '#7d93a8', '#45596c', '#3a7ad6'],
  gold:   ['#fff6c0', '#ffcf3a', '#d08a00', '#7a4a00', '#d83a3a']
};
function medalMetal(a) { var r = a ? a.reward : 0; return r >= 200 ? 'gold' : r >= 75 ? 'silver' : 'bronze'; }
function emblemCanvas(cv, size) {
  var k = Math.min(window.devicePixelRatio || 1, 2.5);
  cv.width = Math.round(size * k); cv.height = Math.round(size * k);
  cv.style.width = size + 'px'; cv.style.height = size + 'px';
  var c = cv.getContext('2d');
  c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, size, size);
  return c;
}
function paintGlyph(c, g, cx, cy, r, col) {
  if (!EMBLEM_GLYPH[g]) return;
  c.save(); c.translate(cx, cy); c.scale(r, r);
  c.fillStyle = col; c.strokeStyle = col;
  EMBLEM_GLYPH[g](c);
  c.restore();
}
/* plain: the glyph alone, in one colour (on the card's ribbon) */
function drawTitleIcon(cv, size, id, plain) {
  if (!cv || !cv.getContext) return;
  var T = TITLE_ICON[id] || TITLE_ICON.rookie, c = emblemCanvas(cv, size), m = size / 2;
  if (plain) {
    /* drawn on a layer of its own, so its cut-outs go through to the ribbon */
    paintGlyph(c, T[0], m, m, m * .92, typeof plain === 'string' ? plain : '#fff');
    return;
  }
  var g = c.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, T[1]); g.addColorStop(1, T[2]);
  c.fillStyle = 'rgba(0,30,70,.25)'; c.beginPath(); c.arc(m, m + size * .04, m * .94, 0, 7); c.fill();
  c.fillStyle = g; c.beginPath(); c.arc(m, m, m * .92, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = Math.max(1, size * .05);
  c.beginPath(); c.arc(m, m, m * .8, 0, 7); c.stroke();
  /* the glyph cut on its own layer, then laid on with a soft shadow */
  var L = document.createElement('canvas'); L.width = cv.width; L.height = cv.height;
  var lc = L.getContext('2d'), k = cv.width / size; lc.setTransform(k, 0, 0, k, 0, 0);
  paintGlyph(lc, T[0], m, m, m * .56, '#fff');
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.shadowColor = 'rgba(0,30,60,.4)'; c.shadowOffsetY = size * k * .03; c.shadowBlur = size * k * .03;
  c.drawImage(L, 0, 0); c.restore();
}
/* a trophy as a medal: bronze, silver or gold by what it pays, hung from a
   ribbon, the trophy's glyph struck into it. Drawn as a real one (the
   owner, 21 Dec 2026: "mai detaliate, umbre, texture, lumina, panglice mai
   reale"): a woven ribbon in two strips with stripes, folds and the shade
   of the ring, a jump ring, a reeded rim with a bevel down to the field,
   the field spun like turned metal, the glyph raised with light and shade,
   a shine and a glint, and the whole medal's shadow under it. The fine
   work (weave, reeding, spun lines, glint) only where there is room for it:
   a medal on a card is 34 px and must stay clear. */
function drawMedal(cv, size, achId) {
  if (!cv || !cv.getContext) return;
  var a = null;
  if (typeof ACHIEVEMENTS !== 'undefined') for (var i = 0; i < ACHIEVEMENTS.length; i++) if (ACHIEVEMENTS[i].id === achId) a = ACHIEVEMENTS[i];
  var M = MEDAL_METAL[medalMetal(a)], out = emblemCanvas(cv, size), s = size, fine = s >= 64, PI = Math.PI;
  var k = cv.width / s;
  /* all of it drawn on its own layer first, laid on with one soft shadow */
  var B = document.createElement('canvas'); B.width = cv.width; B.height = cv.height;
  var c = B.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0);
  var cx = s / 2, cy = s * .6, r = s * .335, ringY = cy - r - s * .03, ringR = s * .042;
  function lerp(p, q, t) { return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }
  function quad(P, u0, u1, v0, v1) {           // a piece of a strip, u across it, v along it
    var a0 = lerp(lerp(P[0], P[1], u0), lerp(P[3], P[2], u0), v0), a1 = lerp(lerp(P[0], P[1], u1), lerp(P[3], P[2], u1), v0),
        b1 = lerp(lerp(P[0], P[1], u1), lerp(P[3], P[2], u1), v1), b0 = lerp(lerp(P[0], P[1], u0), lerp(P[3], P[2], u0), v1);
    c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.lineTo(b1[0], b1[1]); c.lineTo(b0[0], b0[1]); c.closePath();
  }
  /* ---- the ribbon: two strips from the top edge down into the ring ---- */
  function strip(P, back) {
    quad(P, 0, 1, 0, 1); c.fillStyle = M[4]; c.fill();
    /* the stripes woven in: white, then the metal's own colour */
    c.fillStyle = 'rgba(255,255,255,.92)'; quad(P, .16, .27, 0, 1); c.fill(); quad(P, .73, .84, 0, 1); c.fill();
    c.fillStyle = M[1]; quad(P, .44, .56, 0, 1); c.fill();
    /* the cloth curves: dark at both edges, light down the middle */
    var mL = lerp(P[0], P[3], .5), mR = lerp(P[1], P[2], .5), g = c.createLinearGradient(mL[0], mL[1], mR[0], mR[1]);
    g.addColorStop(0, 'rgba(0,0,0,.26)'); g.addColorStop(.2, 'rgba(0,0,0,.02)'); g.addColorStop(.42, 'rgba(255,255,255,.26)');
    g.addColorStop(.62, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(0,0,0,.3)');
    c.fillStyle = g; quad(P, 0, 1, 0, 1); c.fill();
    /* the weave: fine threads along the strip */
    if (fine) {
      c.strokeStyle = 'rgba(0,0,0,.07)'; c.lineWidth = Math.max(.5, s * .0025);
      for (var u = .03; u < 1; u += 1 / Math.max(10, s / 14)) {
        var p0 = lerp(P[0], P[1], u), p1 = lerp(P[3], P[2], u);
        c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();
      }
    }
    /* darker where it bends into the ring, and the back strip in the other's shade */
    var t0 = lerp(P[0], P[1], .5), t1 = lerp(P[3], P[2], .5), d = c.createLinearGradient(t0[0], t0[1], t1[0], t1[1]);
    d.addColorStop(0, 'rgba(0,0,0,' + (back ? .2 : .04) + ')'); d.addColorStop(.75, 'rgba(0,0,0,' + (back ? .2 : 0) + ')');
    d.addColorStop(1, 'rgba(0,0,0,.35)');
    c.fillStyle = d; quad(P, 0, 1, 0, 1); c.fill();
    /* a crease across it near the top, where it was folded */
    if (fine) {
      c.fillStyle = 'rgba(255,255,255,.18)'; quad(P, 0, 1, .2, .23); c.fill();
      c.fillStyle = 'rgba(0,0,0,.14)'; quad(P, 0, 1, .23, .27); c.fill();
    }
  }
  var w = s * .23, bw = s * .085;
  var right = [[cx + s * .08, 0], [cx + s * .08 + w, 0], [cx + bw * .55, ringY + ringR * .2], [cx - bw * .45, ringY + ringR * .2]];
  var left  = [[cx - s * .08 - w, 0], [cx - s * .08, 0], [cx + bw * .45, ringY + ringR * .2], [cx - bw * .55, ringY + ringR * .2]];
  strip(right, true); strip(left, false);
  /* ---- the disc ---- */
  /* the rim: lit from the top left */
  var g = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  g.addColorStop(0, M[0]); g.addColorStop(.35, M[1]); g.addColorStop(.75, M[2]); g.addColorStop(1, M[3]);
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 2 * PI); c.fill();
  /* reeding round the edge, as on a coin */
  if (fine) {
    c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 2 * PI); c.arc(cx, cy, r * .9, 0, 2 * PI, true); c.clip();
    c.lineWidth = Math.max(.6, s * .006);
    for (var j = 0; j < 90; j++) {
      var an = j * 2 * PI / 90, co = Math.cos(an), si = Math.sin(an);
      c.strokeStyle = j % 2 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.22)';
      c.beginPath(); c.moveTo(cx + co * r * .9, cy + si * r * .9); c.lineTo(cx + co * r, cy + si * r); c.stroke();
    }
    c.restore();
  }
  /* the bevel down to the field: shaded the other way, so it reads as a step in */
  var bv = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  bv.addColorStop(0, M[3]); bv.addColorStop(.5, M[2]); bv.addColorStop(1, M[0]);
  c.fillStyle = bv; c.beginPath(); c.arc(cx, cy, r * .86, 0, 2 * PI); c.fill();
  /* the field */
  var fg = c.createRadialGradient(cx - r * .35, cy - r * .4, r * .05, cx, cy, r * .85);
  fg.addColorStop(0, M[0]); fg.addColorStop(.5, M[1]); fg.addColorStop(1, M[2]);
  c.fillStyle = fg; c.beginPath(); c.arc(cx, cy, r * .8, 0, 2 * PI); c.fill();
  /* spun like turned metal: rings of light and dark, each a hair wide */
  if (fine) {
    c.lineWidth = Math.max(.5, s * .0022);
    for (var q = r * .06, n = 0; q < r * .79; q += Math.max(1.2, s * .006), n++) {
      c.strokeStyle = n % 2 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.06)';
      c.beginPath(); c.arc(cx, cy, q, 0, 2 * PI); c.stroke();
    }
    /* the turning catches the light in a cross, as brushed metal does */
    c.save(); c.beginPath(); c.arc(cx, cy, r * .8, 0, 2 * PI); c.clip();
    [[-.8, .2], [.8 + PI, .2]].forEach(function (z) {
      var sg = c.createRadialGradient(cx, cy, 0, cx, cy, r * .8);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.6, 'rgba(255,255,255,.16)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sg; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r * .8, z[0] + PI * 1.0 - z[1], z[0] + PI * 1.0 + z[1]); c.closePath(); c.fill();
    });
    c.restore();
  }
  /* the field's own edge: a dark line in the shadow side, a light one in the lit */
  c.lineWidth = Math.max(.7, s * .008);
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(cx, cy, r * .8, PI * .75, PI * 1.75); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(cx, cy, r * .8, PI * 1.75, PI * 2.75); c.stroke();
  /* ---- the glyph, raised: its shadow under and to the right, light on its top left ---- */
  var gl = ACH_GLYPH[achId] || 'star', gr = r * .5;
  function glyphLayer(dx, dy, col, blur) {
    var L = document.createElement('canvas'); L.width = cv.width; L.height = cv.height;
    var lc = L.getContext('2d'); lc.setTransform(k, 0, 0, k, 0, 0);
    var fill = col;
    if (col === 'metal') {
      fill = lc.createLinearGradient(-1, -1, 1, 1);
      fill.addColorStop(0, M[2]); fill.addColorStop(.6, M[3]); fill.addColorStop(1, M[3]);
    }
    paintGlyph(lc, gl, cx, cy, gr, fill);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    if (blur) {                     // only its shadow is drawn: the glyph itself stays off the canvas
      c.shadowColor = col; c.shadowBlur = blur * k; c.shadowOffsetX = dx * k + cv.width * 4; c.shadowOffsetY = dy * k;
      c.drawImage(L, -cv.width * 4, 0);
    } else c.drawImage(L, dx * k, dy * k);
    c.restore();
  }
  var o = Math.max(.5, s * .006);
  if (fine) glyphLayer(o * 1.2, o * 1.6, 'rgba(40,20,0,.55)', s * .012);
  else glyphLayer(o, o, 'rgba(0,0,0,.3)');
  glyphLayer(-o, -o, 'rgba(255,255,255,.7)');
  glyphLayer(0, 0, 'metal');
  /* ---- light on the whole disc ---- */
  c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 2 * PI); c.clip();
  var hl = c.createRadialGradient(cx - r * .45, cy - r * .55, 0, cx - r * .45, cy - r * .55, r * .9);
  hl.addColorStop(0, 'rgba(255,255,255,.45)'); hl.addColorStop(.4, 'rgba(255,255,255,.12)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = hl; c.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  /* the ribbon's shade on the top of the disc */
  var rs = c.createRadialGradient(cx, ringY + ringR, 0, cx, ringY + ringR, r * .45);
  rs.addColorStop(0, 'rgba(0,0,0,.3)'); rs.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = rs; c.fillRect(cx - r, cy - r, 2 * r, r);
  c.restore();
  /* a bright edge along the lit side of the rim, a faint one where light bounces back */
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = Math.max(.8, s * .012);
  c.beginPath(); c.arc(cx, cy, r * .975, PI * 1.05, PI * 1.45); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = Math.max(.6, s * .008);
  c.beginPath(); c.arc(cx, cy, r * .975, PI * .1, PI * .4); c.stroke();
  /* ---- the jump ring the ribbon goes through, in front of it ---- */
  var rg = c.createLinearGradient(cx - ringR, ringY - ringR, cx + ringR, ringY + ringR);
  rg.addColorStop(0, M[0]); rg.addColorStop(.5, M[2]); rg.addColorStop(1, M[3]);
  c.strokeStyle = rg; c.lineWidth = Math.max(1, s * .02);
  c.beginPath(); c.ellipse(cx, ringY, ringR * .75, ringR, 0, 0, 2 * PI); c.stroke();
  /* the lug on the disc it hangs from */
  c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy - r + s * .004, s * .03, s * .022, 0, PI, 2 * PI); c.fill();
  /* ---- a glint where the light strikes hardest ---- */
  if (fine) {
    var gx = cx - r * .62, gy = cy - r * .62, gz = s * .06;
    var gg = c.createRadialGradient(gx, gy, 0, gx, gy, gz * .5);
    gg.addColorStop(0, 'rgba(255,255,255,.95)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gg; c.beginPath(); c.arc(gx, gy, gz * .5, 0, 2 * PI); c.fill();
    c.fillStyle = 'rgba(255,255,255,.9)';
    c.beginPath(); c.moveTo(gx - gz, gy); c.quadraticCurveTo(gx, gy, gx, gy - gz); c.quadraticCurveTo(gx, gy, gx + gz, gy);
    c.quadraticCurveTo(gx, gy, gx, gy + gz); c.quadraticCurveTo(gx, gy, gx - gz, gy); c.fill();
  }
  /* ---- laid on with the medal's shadow ---- */
  out.save(); out.setTransform(1, 0, 0, 1, 0, 0);
  out.shadowColor = 'rgba(0,25,60,.38)'; out.shadowOffsetX = s * k * .015; out.shadowOffsetY = s * k * .03; out.shadowBlur = s * k * .035;
  out.drawImage(B, 0, 0);
  out.restore();
}
