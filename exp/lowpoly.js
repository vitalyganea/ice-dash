/* EXPERIMENT 5 (branch exp-grafica): trees and stones as low-poly 3D seen from straight above, drawn
   by the game's own Canvas 2D, no library. The owner (23 Dec 2026) did not like the Three.js scene but
   liked its trees seen from above: cones of flat faces, each face lit by the sun on its own.
   Each thing is a few dozen 3D points; each triangle is filled in one flat colour from how much it
   faces the sun (up and to the upper left, as the hill's light), and the picture is kept by the game
   (spriteOf), so a frame costs what it costs now.
     pine, charred, ghost  three or four cones of 7-10 faces stacked, snow on each tier's top
     bush                  a low dome of faces
     stone, moss, split, banded  a boulder of faces round the stone's own outline (o.pts), snow or
                           moss on the faces that look up
   ?lp=0 turns it off. */
(function () {
  var Q = new URLSearchParams(location.search), ON = Q.get('lp') !== '0';
  var LX = -0.6, LY = -0.8, LZ = 0.8, LL = Math.sqrt(LX * LX + LY * LY + LZ * LZ);
  LX /= LL; LY /= LL; LZ /= LL;
  function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function css(c) { return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')'; }
  function col(h, fb) { return typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h) ? hex(h) : hex(fb); }
  /* light on a face: its normal from the triangle, turned to face up */
  function light(a, b, c) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    nx /= l; ny /= l; nz /= l;
    return { d: Math.max(0, nx * LX + ny * LY + nz * LZ), up: nz };
  }
  /* a face filled, and stroked in its own colour so no hairline of the ground shows between faces */
  function tri(ctx, a, b, c, fill) {
    ctx.fillStyle = ctx.strokeStyle = fill;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  /* a tone from the shade: dark side, lit side, a touch of the sky in the shadow */
  function tone(dark, lite, s) { return css(mix(mix(dark, [70, 100, 140], 0.12 * (1 - s)), lite, s)); }
  function seeded(o, salt) {
    var seed = (o.rot || 0) * 7.13 + (o.d || 0) * 0.0173 + (o.x || 0) * 0.031 + salt;
    return function (i) { var v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
  }

  /* ---- a conifer: tiers of cones ---- */
  function conifer(ctx, o, B, look) {
    var r = o.r, rs = seeded(o, 1);
    var green = col(B.tree, '#2f7d4f'), dark = col(B.treeDark, '#215c3a');
    var snowAmt = B.snowyTrees == null ? 1 : B.snowyTrees, snow = col(B.cap, '#f4f9fc');
    if (look === 'charred') { green = hex('#3a322e'); dark = hex('#151110'); snow = col(B.cap, '#cfc6be'); snowAmt = 0.75; }
    if (look === 'ghost') { green = hex('#dfeaf3'); dark = hex('#9fb4c7'); snowAmt = 1.4; }
    var lite = mix(green, [255, 250, 220], 0.28), deep = mix(dark, [0, 0, 0], 0.25);
    var snowLite = mix(snow, [255, 255, 255], 0.6), snowDark = mix(snow, [120, 150, 190], 0.45);
    var T = look === 'ghost' ? 3 : 3 + (rs(9) < 0.3 ? 1 : 0), n = 7 + Math.floor(rs(1) * 4), H = r * 2.6;
    var leanA = rs(2) * 6.2832, leanR = r * (0.04 + rs(3) * 0.12);
    ctx.lineWidth = 0.7; ctx.lineJoin = 'round';
    for (var t = 0; t < T; t++) {
      var f = T > 1 ? t / (T - 1) : 0, R = r * 1.06 * (1 - f * 0.62);
      var zb = H * f * 0.62, za = zb + H * (0.42 - f * 0.08);
      var ax = Math.cos(leanA) * leanR * (f + 0.35), ay = Math.sin(leanA) * leanR * (f + 0.35);
      var bx = Math.cos(leanA) * leanR * f, by = Math.sin(leanA) * leanR * f;
      var A = [ax, ay, za], V = [], spin = (o.rot || 0) + t * Math.PI / n;
      for (var k = 0; k < n; k++) {
        var a = spin + (k + (rs(20 + k + t * 13) - 0.5) * 0.35) * 6.2832 / n, rr = R * (0.9 + rs(40 + k + t * 7) * 0.18);
        V.push([bx + Math.cos(a) * rr, by + Math.sin(a) * rr, zb]);
      }
      if (t > 0) {                                   // its shadow on the tier under it, off toward the lower right
        ctx.fillStyle = 'rgba(10,40,30,.28)'; ctx.beginPath();
        for (k = 0; k < n; k++) { var sx = V[k][0] + 0.6 * r * 0.12, sy = V[k][1] + 0.8 * r * 0.12; if (k) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy); }
        ctx.closePath(); ctx.fill();
      }
      /* the green, then the snow lying on the tier's top part, its lower edge ragged */
      for (k = 0; k < n; k++) {
        var p = V[k], q = V[(k + 1) % n], L = light(A, p, q);
        tri(ctx, A, p, q, tone(deep, lite, Math.min(1, L.d * 1.05)));
      }
      if (snowAmt > 0) {
        var S = [];
        for (k = 0; k < n; k++) {
          var c = Math.min(0.92, (t === T - 1 ? 0.24 + rs(60 + k + t * 5) * 0.16 : 0.16 + rs(60 + k + t * 5) * 0.12) * snowAmt);
          S.push([A[0] + (V[k][0] - A[0]) * c, A[1] + (V[k][1] - A[1]) * c, A[2] + (V[k][2] - A[2]) * c]);
        }
        for (k = 0; k < n; k++) {
          var p2 = S[k], q2 = S[(k + 1) % n], L2 = light(A, V[k], V[(k + 1) % n]);
          tri(ctx, A, p2, q2, tone(snowDark, snowLite, Math.min(1, L2.d * 1.1)));
        }
      }
    }
  }

  /* ---- a bush: a low dome ---- */
  function bush(ctx, o, B) {
    var r = o.r, rs = seeded(o, 3), n = 8 + Math.floor(rs(1) * 3), h = r * 0.9;
    var green = col(B.tree, '#2f7d4f'), dark = col(B.treeDark, '#215c3a');
    var lite = mix(green, [255, 250, 220], 0.25), deep = mix(dark, [0, 0, 0], 0.25);
    var snowAmt = B.snowyTrees == null ? 1 : B.snowyTrees, snow = col(B.cap, '#f4f9fc');
    var snowLite = mix(snow, [255, 255, 255], 0.6), snowDark = mix(snow, [120, 150, 190], 0.45);
    var O = [], M = [], top = [(rs(5) - 0.5) * r * 0.15, (rs(6) - 0.5) * r * 0.15, h], k, s = o.rot || 0;
    for (k = 0; k < n; k++) {
      var a = s + k * 6.2832 / n, b = s + (k + 0.5) * 6.2832 / n;
      O.push([Math.cos(a) * r * (0.9 + rs(10 + k) * 0.2), Math.sin(a) * r * (0.9 + rs(10 + k) * 0.2), 0]);
      M.push([Math.cos(b) * r * (0.55 + rs(30 + k) * 0.15), Math.sin(b) * r * (0.55 + rs(30 + k) * 0.15), h * (0.62 + rs(50 + k) * 0.15)]);
    }
    ctx.lineWidth = 0.7; ctx.lineJoin = 'round';
    function face(a, b, c) {
      var L = light(a, b, c), sn = snowAmt > 0 && L.up > 0.8 - snowAmt * 0.12;
      tri(ctx, a, b, c, sn ? tone(snowDark, snowLite, L.d) : tone(deep, lite, L.d));
    }
    for (k = 0; k < n; k++) {
      var o1 = O[k], o2 = O[(k + 1) % n], m1 = M[k], m0 = M[(k + n - 1) % n];
      face(o1, o2, m1); face(o1, m1, m0);
    }
    for (k = 0; k < n; k++) face(top, M[k], M[(k + 1) % n]);
  }

  /* ---- a boulder of faces, round the stone's own outline ---- */
  function boulder(ctx, o, B, look) {
    var r = o.r, rs = seeded(o, 5), n = o.pts.length, k;
    var f = typeof o.form === 'number' ? o.form : 0;
    var rock = col(B.rock, '#9aa6b2'), dark = col(B.rockDark, '#6f7b88');
    var lite = mix(rock, [255, 250, 235], 0.35), deep = mix(dark, [20, 26, 36], 0.35);
    var snow = col(B.cap, '#f4f9fc'), snowLite = mix(snow, [255, 255, 255], 0.6), snowDark = mix(snow, [120, 150, 190], 0.45);
    var moss = hex('#5f8a3e'), mossLite = hex('#9cc25e');
    var h = r * (0.75 + rs(1) * 0.35), O = [], M = [];
    for (k = 0; k < n; k++) {
      var a = k / n * 6.2832, pk = o.pts[k] * 0.5 + (o.pts[(k + n - 1) % n] + o.pts[(k + 1) % n]) * 0.25;
      O.push([Math.cos(a) * r * pk, Math.sin(a) * r * pk * 0.94, 0]);
      var mk = pk * (0.56 + rs(10 + k) * 0.12), ma = a + (rs(15 + k) - 0.5) * 0.25;
      M.push([Math.cos(ma) * r * mk, Math.sin(ma) * r * mk * 0.94, h * (0.66 + rs(20 + k) * 0.14)]);
    }
    var top = [(rs(3) - 0.5) * r * 0.25, (rs(4) - 0.5) * r * 0.25, h];
    /* turned by the stone's own turn here, not by the canvas, so the sun stays where it is */
    var cr = Math.cos(o.rot || 0), sr = Math.sin(o.rot || 0);
    function turn(p) { var x = p[0], y = p[1]; p[0] = x * cr - y * sr; p[1] = x * sr + y * cr; }
    O.forEach(turn); M.forEach(turn); turn(top);
    ctx.lineWidth = 0.7; ctx.lineJoin = 'round';
    /* the dark line round it first, as the stones have it, the faces over it */
    ctx.beginPath(); ctx.moveTo(O[0][0], O[0][1]); for (k = 1; k < n; k++) ctx.lineTo(O[k][0], O[k][1]); ctx.closePath();
    ctx.strokeStyle = 'rgba(52,72,92,.4)'; ctx.lineWidth = 4; ctx.stroke(); ctx.lineWidth = 0.7;
    var SNOW = [];                                   // the faces under snow, laid last, over the bands
    function face(a, b, c, i) {
      var L = light(a, b, c), fill;
      if (L.up > 0.86) { SNOW.push([a, b, c, tone(snowDark, snowLite, L.d)]); return; }
      else if (look === 'moss' && L.up > 0.6 && rs(70 + i) < 0.65) fill = tone(moss, mossLite, L.d);
      else fill = tone(deep, lite, Math.min(1, L.d * 1.08));
      tri(ctx, a, b, c, fill);
    }
    for (k = 0; k < n; k++) {
      var o1 = O[k], o2 = O[(k + 1) % n], m1 = M[k], m2 = M[(k + 1) % n];
      face(o1, o2, m2, k); face(o1, m2, m1, k + 20);
    }
    for (k = 0; k < n; k++) face(top, M[k], M[(k + 1) % n], k + 40);
    if (look === 'split') {                          // the crack across it
      ctx.strokeStyle = 'rgba(30,36,46,.75)'; ctx.lineWidth = Math.max(1, r * 0.06);
      ctx.beginPath(); ctx.moveTo(O[0][0] * 0.9, O[0][1] * 0.9); ctx.lineTo(top[0], top[1]);
      var j = Math.floor(n / 2); ctx.lineTo(O[j][0] * 0.9, O[j][1] * 0.9); ctx.stroke();
    }
    if (look === 'banded') {                         // the bands of the rock, across its faces
      ctx.save(); ctx.beginPath(); ctx.moveTo(O[0][0], O[0][1]); for (k = 1; k < n; k++) ctx.lineTo(O[k][0], O[k][1]); ctx.closePath(); ctx.clip();
      ctx.strokeStyle = 'rgba(255,240,220,.28)'; ctx.lineWidth = r * 0.12;
      for (k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(-r * 1.2, k * r * 0.38 - r * 0.3); ctx.lineTo(r * 1.2, k * r * 0.38 + r * 0.3); ctx.stroke(); }
      ctx.restore();
    }
    ctx.lineWidth = 0.7;
    SNOW.forEach(function (f) { tri(ctx, f[0], f[1], f[2], f[3]); });
  }

  window.__expTree = function (ctx, x, y, o, B, bare, look, G) {
    if (!ON || B.flora) return false;
    if (look !== 'pine' && look !== 'charred' && look !== 'ghost' && look !== 'bush') return false;
    var r = o.r;
    ctx.save(); ctx.translate(x, y);
    if (!bare || bare === 'shadow') G.castShadow(r, r * (look === 'bush' ? 1.0 : 1.9), 'rgba(66,104,144,.24)');
    if (look === 'bush') bush(ctx, o, B); else conifer(ctx, o, B, look);
    ctx.restore();
    return true;
  };
  window.__expRock = function (ctx, x, y, o, B, bare, look, G) {
    if (!ON || !/^(stone|moss|split|banded)$/.test(look) || !o.pts) return false;
    ctx.save(); ctx.translate(x, y);
    if (!bare || bare === 'shadow') G.castShadow(o.r, G.rsh, B.shadow || 'rgba(86,132,176,.26)');
    boulder(ctx, o, B, look);
    ctx.restore();
    return true;
  };
  window.__expReady = function () { return Promise.resolve(true); };
})();
