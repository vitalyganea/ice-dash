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
  /* A little from the side (the owner, 23 Dec 2026: "sa se vada parca putin dintr-o parte"): seen
     from above and a little from behind the rider, so a thing's height lifts it up the screen by SH
     of itself and its front shows. The ground is not tilted: a thing's foot stays where it is hit. */
  var SH = Q.get('tilt') == null ? 0.35 : +Q.get('tilt') || 0;
  /* ?tilt=rand: each thing its own tilt, from nearly straight down to well from the side (the owner,
     23 Dec 2026: "random sa fie putin inclinat sau mai mult lateral"), the same for it every time */
  var RAND = Q.get('tilt') === 'rand', SH0 = SH;
  /* the firs between 0.50 and 0.85, the bushes and stones between 0.12 and 0.65 (the owner,
     23 Dec 2026: "intre 0.50 pana la 0.85 pentru brazi ... doar pentru brazi") */
  function shOf(o, fir) {
    if (!RAND) return SH0;
    var v = Math.sin(((o.rot || 0) * 7.13 + (o.d || 0) * 0.0173 + (o.x || 0) * 0.031 + 77) * 12.9898) * 43758.5453; v -= Math.floor(v);
    return fir ? 0.5 + v * 0.35 : 0.12 + v * 0.53;
  }
  function P(p) { return [p[0], p[1] - p[2] * SH]; }
  function seen(a, b, c) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nz < 0) { ny = -ny; nz = -nz; }
    return ny * SH + nz > 1e-6;
  }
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
    if (SH && !seen(a, b, c)) return;                // its back, turned away
    var A = P(a), B = P(b), C = P(c);
    ctx.fillStyle = ctx.strokeStyle = fill;
    ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(C[0], C[1]); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  /* a tone from the shade: dark side, lit side, a touch of the sky in the shadow */
  function tone(dark, lite, s) { return css(mix(mix(dark, [70, 100, 140], 0.12 * (1 - s)), lite, s)); }
  /* the outline round a set of points (Andrew's monotone chain) */
  function hull(pts) {
    pts = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [], i;
    for (i = 0; i < pts.length; i++) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], pts[i]) <= 0) lo.pop(); lo.push(pts[i]); }
    for (i = pts.length - 1; i >= 0; i--) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], pts[i]) <= 0) up.pop(); up.push(pts[i]); }
    lo.pop(); up.pop(); return lo.concat(up);
  }
  function seeded(o, salt) {
    var seed = (o.rot || 0) * 7.13 + (o.d || 0) * 0.0173 + (o.x || 0) * 0.031 + salt;
    return function (i) { var v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
  }

  /* ---- a conifer: tiers of cones ----
     Seen from above a fir is a stack of cones, each smaller than the one under it. Each cone here
     has 10-13 faces, every face folded once along its middle (a branch's ridge), its rim toothed
     (the tips of the branches, one out, one in), each face a little greener or yellower than the
     next. Snow lies on the upper part of each cone, its lower edge ragged, with a lump of it on some
     branch tips; fine needle strokes along the ridges; each tier throws its shadow on the one under
     it. A charred pine keeps the embers at the tips of its lowest branches. */
  function conifer(ctx, o, B, look) {
    var r = o.r, rs = seeded(o, 1);
    var green = col(B.tree, '#2f7d4f'), dark = col(B.treeDark, '#215c3a');
    var snowAmt = B.snowyTrees == null ? 1 : B.snowyTrees, snow = col(B.cap, '#f4f9fc');
    var charred = look === 'charred', ghost = look === 'ghost';
    if (charred) { green = hex('#3a322e'); dark = hex('#151110'); snow = col(B.cap, '#cfc6be'); snowAmt = 0.75; }
    if (ghost) { green = hex('#dfeaf3'); dark = hex('#9fb4c7'); snowAmt = 1.4; }
    var lite = mix(green, [255, 250, 220], 0.3), deep = mix(dark, [0, 0, 0], 0.3);
    var snowLite = mix(snow, [255, 255, 255], 0.6), snowDark = mix(snow, [120, 150, 190], 0.45);
    var T = 4 + (rs(9) < 0.35 ? 1 : 0), n = 14 + Math.floor(rs(1) * 5), H = r * 2.6;
    var leanA = rs(2) * 6.2832, leanR = r * (0.04 + rs(3) * 0.12);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    function at(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    /* the trunk, seen only from the side: a short post of eight faces under the lowest tier */
    var tH = r * 0.34, tr = r * 0.13, bark = col(B.trunk, '#7a5236'), barkD = mix(bark, [20, 12, 8], 0.55), barkL = mix(bark, [255, 235, 200], 0.25);
    if (charred) { bark = hex('#1c1614'); barkD = hex('#0a0807'); barkL = hex('#3a302b'); }
    for (var tk = 0; tk < 8; tk++) {
      var ta = tk / 8 * 6.2832, tb = (tk + 1) / 8 * 6.2832;
      var b0 = [Math.cos(ta) * tr, Math.sin(ta) * tr, 0], b1 = [Math.cos(tb) * tr, Math.sin(tb) * tr, 0];
      var u0 = [b0[0], b0[1], tH * 1.2], u1 = [b1[0], b1[1], tH * 1.2], Lb = light(b0, b1, u1);
      tri(ctx, b0, b1, u1, tone(barkD, barkL, Lb.d)); tri(ctx, b0, u1, u0, tone(barkD, barkL, Lb.d));
    }
    for (var t = 0; t < T; t++) {
      var f = T > 1 ? t / (T - 1) : 0, R = r * 1.08 * (1 - f * 0.72);
      var zb = tH + H * f * 0.66, za = zb + H * (0.36 - f * 0.08);
      var A = [Math.cos(leanA) * leanR * (f + 0.3), Math.sin(leanA) * leanR * (f + 0.3), za];
      var bx = Math.cos(leanA) * leanR * f, by = Math.sin(leanA) * leanR * f;
      var spin = (o.rot || 0) + t * 1.3 + rs(70 + t), V = [], k;
      for (k = 0; k < n; k++) {
        var a = spin + (k + (rs(20 + k + t * 13) - 0.5) * 0.3) * 6.2832 / n;
        var rr = R * ((k % 2 ? 0.88 : 1.04) + (rs(40 + k + t * 7) - 0.5) * 0.1);    // the teeth of the rim: the branch tips
        V.push([bx + Math.cos(a) * rr, by + Math.sin(a) * rr, zb - (k % 2 ? 0 : H * 0.02)]);
      }
      if (t > 0) {                                   // its shadow on the tier under it, off toward the lower right
        ctx.fillStyle = 'rgba(10,40,30,.3)'; ctx.beginPath();
        for (k = 0; k < n; k++) { var sp = P([V[k][0] + 0.6 * r * 0.11, V[k][1] + 0.8 * r * 0.11, V[k][2]]); if (k) ctx.lineTo(sp[0], sp[1]); else ctx.moveTo(sp[0], sp[1]); }
        ctx.closePath(); ctx.fill();
      }
      /* each face folded along its middle: the ridge point pushed out and up */
      var RIDGE = [], NEED_L = new Path2D(), NEED_D = new Path2D();
      ctx.lineWidth = 0.7;
      for (k = 0; k < n; k++) {
        var p = V[k], q = V[(k + 1) % n], m = at(p, q, 0.5), ra = at(A, m, 0.62);
        ra[0] += (m[0] - A[0]) * 0.06; ra[1] += (m[1] - A[1]) * 0.06; ra[2] += H * 0.035;
        RIDGE.push(ra);
        var jit = (0.9 + rs(90 + k + t * 11) * 0.2) * (0.86 + f * 0.14);
        var faces = [[A, p, ra], [A, ra, q], [p, m, ra], [m, q, ra]];
        for (var j = 0; j < 4; j++) {
          var L = light(faces[j][0], faces[j][1], faces[j][2]);
          tri(ctx, faces[j][0], faces[j][1], faces[j][2], tone(deep, mix(lite, [255, 255, 255], (jit - 1) * 0.6), Math.min(1, L.d * 1.05 * jit)));
        }
        /* needles: short strokes either side of the ridge line, swept toward the rim */
        var dx = m[0] - A[0], dy = m[1] - A[1], dl = Math.sqrt(dx * dx + dy * dy) || 1; dx /= dl; dy /= dl;
        var px = -dy, py = dx, sun = (px * LX + py * LY) > 0 ? 1 : -1, nl = R * 0.07;
        for (var s = 0.35; s < 0.95; s += 0.12) {
          var c3 = at(A, m, s), cc = P(c3), z3 = c3[2] - nl * 0.3;
          var e1 = P([c3[0] + (px * sun + dx * 0.7) * nl, c3[1] + (py * sun + dy * 0.7) * nl, z3]);
          var e2 = P([c3[0] + (-px * sun + dx * 0.7) * nl, c3[1] + (-py * sun + dy * 0.7) * nl, z3]);
          NEED_L.moveTo(cc[0], cc[1]); NEED_L.lineTo(e1[0], e1[1]);
          NEED_D.moveTo(cc[0], cc[1]); NEED_D.lineTo(e2[0], e2[1]);
        }
      }
      ctx.lineWidth = Math.max(0.6, r * 0.014);
      ctx.globalAlpha = 0.35; ctx.strokeStyle = css(mix(lite, [255, 255, 230], 0.4)); ctx.stroke(NEED_L);
      ctx.globalAlpha = 0.3; ctx.strokeStyle = css(mix(deep, [0, 0, 0], 0.3)); ctx.stroke(NEED_D);
      ctx.globalAlpha = 1; ctx.lineWidth = 0.7;
      /* snow where it can be seen: on the part of this cone the tier above leaves open, a patch on
         most faces from just outside the next tier's rim to short of the tips, ragged at both ends */
      if (snowAmt > 0) {
        var inner = t < T - 1 ? (1 - (f + 1 / (T - 1)) * 0.72) / (1 - f * 0.72) : 0;   // the next tier's rim, as a share of this one
        for (k = 0; k < n; k++) {
          if (rs(60 + k + t * 5) > Math.min(1, 0.55 + snowAmt * 0.4)) continue;
          var p0 = V[k], p1 = V[(k + 1) % n], rg = RIDGE[k];
          var a0 = Math.max(0.05, inner * 0.92 + rs(200 + k + t) * 0.05), a1 = Math.min(0.92, a0 + (0.3 + rs(220 + k + t) * 0.25) * Math.min(1.3, snowAmt));
          if (t === T - 1) { a0 = 0; a1 = Math.min(0.85, (0.45 + rs(240 + k) * 0.2) * Math.min(1.3, snowAmt)); }
          var q0 = at(A, p0, a0), q1 = at(A, p0, a1), q2 = at(A, rg, Math.min(0.97, a1 * 1.08)), q3 = at(A, p1, a1 * (0.85 + rs(260 + k) * 0.2)), q4 = at(A, p1, a0);
          var Ls = light(A, p0, rg), Lt = light(A, rg, p1);
          tri(ctx, q0, q1, q2, tone(snowDark, snowLite, Math.min(1, Ls.d * 1.1 + 0.08)));
          tri(ctx, q0, q2, at(A, rg, a0), tone(snowDark, snowLite, Math.min(1, Ls.d * 1.1 + 0.08)));
          tri(ctx, at(A, rg, a0), q2, q3, tone(snowDark, snowLite, Math.min(1, Lt.d * 1.1 + 0.08)));
          tri(ctx, at(A, rg, a0), q3, q4, tone(snowDark, snowLite, Math.min(1, Lt.d * 1.1 + 0.08)));
        }
      }
      /* the rim of each tier, a fine dark line, so the tiers read one above another */
      if (t > 0) {
        ctx.strokeStyle = 'rgba(8,30,22,.35)'; ctx.lineWidth = Math.max(0.6, r * 0.012); ctx.beginPath();
        for (k = 0; k <= n; k++) { var vv = P(V[k % n]); if (k) ctx.lineTo(vv[0], vv[1]); else ctx.moveTo(vv[0], vv[1]); }
        ctx.stroke(); ctx.lineWidth = 0.7;
      }
      if (charred && t === 0 && B.ember) {             // the embers at the lowest tips
        for (k = 0; k < n; k += 2) {
          if (rs(170 + k) > 0.5) continue;
          var e = P(at(A, V[k], 0.95)), g = ctx.createRadialGradient(e[0], e[1], 0, e[0], e[1], r * 0.16);
          g.addColorStop(0, 'rgba(255,190,90,.95)'); g.addColorStop(0.35, 'rgba(255,110,40,.55)'); g.addColorStop(1, 'rgba(255,80,20,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e[0], e[1], r * 0.16, 0, 6.2832); ctx.fill();
        }
      }
    }
  }

  /* ---- a bush: a few low mounds together ---- */
  function bush(ctx, o, B) {
    var r = o.r, rs = seeded(o, 3);
    var green = col(B.tree, '#2f7d4f'), dark = col(B.treeDark, '#215c3a');
    var lite = mix(green, [255, 250, 220], 0.25), deep = mix(dark, [0, 0, 0], 0.28);
    var snowAmt = B.snowyTrees == null ? 1 : B.snowyTrees, snow = col(B.cap, '#f4f9fc');
    var snowLite = mix(snow, [255, 255, 255], 0.6), snowDark = mix(snow, [120, 150, 190], 0.45);
    ctx.lineWidth = 0.7; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    var lumps = [], m = 3 + Math.floor(rs(1) * 3), i, k;
    for (i = 0; i < m; i++) {
      var la = (o.rot || 0) + i / m * 6.2832 + rs(10 + i), ld = i === 0 ? 0 : r * (0.3 + rs(20 + i) * 0.18);
      var lr = i === 0 ? r * 0.62 : r * (0.42 + rs(30 + i) * 0.14);
      lumps.push({ x: Math.cos(la) * ld, y: Math.sin(la) * ld, r: lr, h: lr * (0.8 + rs(40 + i) * 0.3) });
    }
    lumps.sort(function (a, b) { return (a.y * SH * 2 + a.h) - (b.y * SH * 2 + b.h); });   // the far and low ones first
    lumps.forEach(function (L0, li) {
      var n = 7 + Math.floor(rs(50 + li) * 3), O = [], M = [], top = [L0.x + (rs(60 + li) - 0.5) * L0.r * 0.2, L0.y + (rs(61 + li) - 0.5) * L0.r * 0.2, L0.h];
      for (k = 0; k < n; k++) {
        var a = (o.rot || 0) + li + k * 6.2832 / n, b = a + 3.1416 / n;
        O.push([L0.x + Math.cos(a) * L0.r * (0.88 + rs(70 + k + li * 9) * 0.24), L0.y + Math.sin(a) * L0.r * (0.88 + rs(70 + k + li * 9) * 0.24), 0]);
        M.push([L0.x + Math.cos(b) * L0.r * 0.58, L0.y + Math.sin(b) * L0.r * 0.58, L0.h * (0.62 + rs(90 + k + li * 5) * 0.16)]);
      }
      function face(a, b, c) {
        var L = light(a, b, c), sn = snowAmt > 0 && L.up > 0.92 - snowAmt * 0.06;
        tri(ctx, a, b, c, sn ? tone(snowDark, snowLite, L.d) : tone(deep, lite, L.d));
      }
      for (k = 0; k < n; k++) { var o1 = O[k], o2 = O[(k + 1) % n], m1 = M[k], m0 = M[(k + n - 1) % n]; face(o1, o2, m1); face(o1, m1, m0); }
      for (k = 0; k < n; k++) face(top, M[k], M[(k + 1) % n]);
    });
  }

  /* ---- a boulder of faces, round the stone's own outline ----
     Three rings of points between its foot and its top, each pushed a little round and in, so the
     faces are many and none alike; dark lines in the cracks between some faces, a light line along
     the edges that face the sun, snow on the faces that look up and in some hollows, moss on the
     faces that look up on a mossy stone, specks of lichen. */
  function boulder(ctx, o, B, look) {
    var r = o.r, rs = seeded(o, 5), n = o.pts.length, k;
    var rock = col(B.rock, '#9aa6b2'), dark = col(B.rockDark, '#6f7b88');
    var lite = mix(rock, [255, 250, 235], 0.35), deep = mix(dark, [20, 26, 36], 0.38);
    var snow = col(B.cap, '#f4f9fc'), snowLite = mix(snow, [255, 255, 255], 0.6), snowDark = mix(snow, [120, 150, 190], 0.45);
    var moss = hex('#5f8a3e'), mossLite = hex('#a3c766');
    var h = r * (0.8 + rs(1) * 0.35), O = [], M1 = [], M2 = [];
    /* the rim with twice the stone's points, the new ones between, roughened */
    var P0 = [];
    for (k = 0; k < n; k++) {
      var sm = o.pts[k] * 0.5 + (o.pts[(k + n - 1) % n] + o.pts[(k + 1) % n]) * 0.25, sn = o.pts[(k + 1) % n] * 0.5 + (o.pts[k] + o.pts[(k + 2) % n]) * 0.25;
      P0.push(sm, (sm + sn) / 2 * (0.95 + rs(700 + k) * 0.1));
    }
    n = P0.length;
    for (k = 0; k < n; k++) {
      var a = k / n * 6.2832, pk = P0[k];
      O.push([Math.cos(a) * r * pk, Math.sin(a) * r * pk * 0.94, 0]);
      var a1 = a + (rs(10 + k) - 0.5) * 0.35, r1 = pk * (0.8 + rs(12 + k) * 0.1);
      M1.push([Math.cos(a1) * r * r1, Math.sin(a1) * r * r1 * 0.94, h * (0.3 + rs(14 + k) * 0.14)]);
      if (k % 2 === 0) {
        var a2 = a + (rs(16 + k) - 0.5) * 0.3, r2 = pk * (0.44 + rs(18 + k) * 0.12);
        M2.push([Math.cos(a2) * r * r2, Math.sin(a2) * r * r2 * 0.94, h * (0.82 + rs(20 + k) * 0.12)]);
      }
    }
    var top = [(rs(3) - 0.5) * r * 0.22, (rs(4) - 0.5) * r * 0.22, h];
    /* turned by the stone's own turn here, not by the canvas, so the sun stays where it is */
    var cr = Math.cos(o.rot || 0), sr = Math.sin(o.rot || 0);
    function turn(p) { var x = p[0], y = p[1]; p[0] = x * cr - y * sr; p[1] = x * sr + y * cr; }
    O.forEach(turn); M1.forEach(turn); M2.forEach(turn); turn(top);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    /* the dark line round it first, as the stones have it, the faces over it */
    var HULL = hull(O.concat(M1, M2, [top]).map(P));
    function hullPath() { ctx.beginPath(); ctx.moveTo(HULL[0][0], HULL[0][1]); for (var i = 1; i < HULL.length; i++) ctx.lineTo(HULL[i][0], HULL[i][1]); ctx.closePath(); }
    function dome(x, y) { var d = Math.sqrt(x * x + y * y) / r; return P([x, y, h * Math.pow(Math.max(0, 1 - d * d), 0.6)]); }
    hullPath(); ctx.strokeStyle = 'rgba(52,72,92,.4)'; ctx.lineWidth = 4; ctx.stroke(); ctx.lineWidth = 0.7;
    var SNOW = [], CRACK = new Path2D(), EDGE = new Path2D(), idx = 0;
    function face(a, b, c) {
      var i = idx++, L = light(a, b, c), fill;
      if (L.up > 0.86 || (L.up > 0.66 && rs(300 + i) < 0.3)) { SNOW.push([a, b, c, tone(snowDark, snowLite, L.d)]); return; }
      if (look === 'moss' && L.up > 0.5 && rs(70 + i) < 0.6) fill = tone(moss, mossLite, L.d);
      else fill = tone(deep, mix(lite, [255, 255, 255], (rs(400 + i) - 0.5) * 0.12), Math.min(1, L.d * 1.08));
      tri(ctx, a, b, c, fill);
    }
    var m2 = M2.length;
    for (k = 0; k < n; k++) {
      var k1 = (k + 1) % n;
      face(O[k], O[k1], M1[k1]); face(O[k], M1[k1], M1[k]);
    }
    for (k = 0; k < m2; k++) {                     // between the shoulder and the top: two shoulder points to each top point
      var a_ = M1[(2 * k) % n], b_ = M1[(2 * k + 1) % n], c_ = M1[(2 * k + 2) % n], p_ = M2[k], q_ = M2[(k + 1) % m2];
      face(a_, b_, p_); face(b_, c_, q_); face(b_, q_, p_);
    }
    for (k = 1; k < m2 - 1; k++) face(M2[0], M2[k], M2[k + 1]);   // the top
    for (k = 0; k < n; k++) {
      var k1 = (k + 1) % n;
      /* cracks between some faces; a light edge where a ridge faces the sun */
      var po = P(O[k]), pm1 = P(M1[k]);
      if (rs(500 + k) < 0.45 && (!SH || O[k][1] > -r * 0.3)) { CRACK.moveTo(po[0], po[1]); CRACK.lineTo(pm1[0], pm1[1]); }
      var mk2 = M2[Math.floor(k / 2) % m2], mk3 = M2[(Math.floor(k / 2) + 1) % m2];
      var pk2 = P(mk2), pk3 = P(mk3);
      if (rs(520 + k) < 0.3) { CRACK.moveTo(pm1[0], pm1[1]); CRACK.lineTo(pk2[0], pk2[1]); }
      var ex = (mk2[0] + mk3[0]) / 2, ey = (mk2[1] + mk3[1]) / 2, el = Math.sqrt(ex * ex + ey * ey) || 1;
      if (k % 2 === 0 && (ex * LX + ey * LY) / el > 0.25) { EDGE.moveTo(pk2[0], pk2[1]); EDGE.lineTo(pk3[0], pk3[1]); }
    }
    ctx.strokeStyle = 'rgba(30,38,52,.45)'; ctx.lineWidth = Math.max(0.8, r * 0.035); ctx.stroke(CRACK);
    ctx.strokeStyle = 'rgba(255,252,240,.45)'; ctx.lineWidth = Math.max(0.7, r * 0.025); ctx.stroke(EDGE);
    /* the grain of the rock: specks light and dark over its faces */
    ctx.save(); hullPath(); ctx.clip();
    var GL = new Path2D(), GD = new Path2D();
    for (k = 0; k < 90; k++) {
      var ga = rs(800 + k) * 6.2832, gr = r * Math.sqrt(rs(900 + k)) * 1.05, gx = Math.cos(ga) * gr, gy = Math.sin(ga) * gr, gs = Math.max(0.5, r * (0.012 + rs(1000 + k) * 0.02));
      var pth = rs(1100 + k) < 0.5 ? GL : GD, gp = dome(gx, gy); pth.moveTo(gp[0] + gs, gp[1]); pth.arc(gp[0], gp[1], gs, 0, 6.2832);
    }
    ctx.fillStyle = 'rgba(255,250,240,.22)'; ctx.fill(GL); ctx.fillStyle = 'rgba(20,24,34,.2)'; ctx.fill(GD);
    ctx.restore();
    /* specks of lichen */
    ctx.fillStyle = 'rgba(225,230,200,.55)';
    for (k = 0; k < 7; k++) {
      var la = rs(600 + k) * 6.2832, lrr = r * (0.3 + rs(610 + k) * 0.45);
      var lp = dome(Math.cos(la) * lrr, Math.sin(la) * lrr);
      ctx.beginPath(); ctx.arc(lp[0], lp[1], Math.max(0.7, r * (0.025 + rs(620 + k) * 0.03)), 0, 6.2832); ctx.fill();
    }
    if (look === 'split') {                          // the crack across it
      ctx.strokeStyle = 'rgba(30,36,46,.8)'; ctx.lineWidth = Math.max(1, r * 0.06);
      var j = Math.floor(m2 / 2), ON = O[Math.floor(n / 2)];
      var cpts = [P([O[0][0] * 0.9, O[0][1] * 0.9, h * 0.15]), P(M2[0]), P(top), P(M2[j]), P([ON[0] * 0.9, ON[1] * 0.9, h * 0.15])];
      ctx.beginPath(); cpts.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke();
    }
    if (look === 'banded') {                         // the bands of the rock, across its faces
      ctx.save(); hullPath(); ctx.clip();
      ctx.strokeStyle = 'rgba(255,240,220,.26)'; ctx.lineWidth = r * 0.1;
      for (k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(-r * 1.2, k * r * 0.3 - r * 0.3 * cr); ctx.quadraticCurveTo(0, k * r * 0.3 + r * 0.12, r * 1.2, k * r * 0.3 + r * 0.3 * cr); ctx.stroke(); }
      ctx.restore();
    }
    ctx.lineWidth = 0.7;
    SNOW.forEach(function (f) { tri(ctx, f[0], f[1], f[2], f[3]); });
  }

  window.__expTree = function (ctx, x, y, o, B, bare, look, G) {
    if (!ON || B.flora) return false;
    if (look !== 'pine' && look !== 'charred' && look !== 'ghost' && look !== 'bush') return false;
    var r = o.r;
    SH = shOf(o, look !== 'bush');
    ctx.save(); ctx.translate(x, y);
    if (!bare || bare === 'shadow') G.castShadow(r, r * (look === 'bush' ? 1.0 : 1.9), 'rgba(66,104,144,.24)');
    if (look === 'bush') bush(ctx, o, B); else conifer(ctx, o, B, look);
    ctx.restore();
    return true;
  };
  window.__expRock = function (ctx, x, y, o, B, bare, look, G) {
    if (!ON || !/^(stone|moss|split|banded)$/.test(look) || !o.pts) return false;
    SH = shOf(o);
    ctx.save(); ctx.translate(x, y);
    if (!bare || bare === 'shadow') G.castShadow(o.r, G.rsh, B.shadow || 'rgba(86,132,176,.26)');
    boulder(ctx, o, B, look);
    ctx.restore();
    return true;
  };
  /* how much higher than its footprint a thing's picture must reach, for the game's picture box */
  window.__expUp = function (o, tree) { return ON ? o.r * 3.2 * shOf(o, tree) : 0; };
  window.__expTilt = function (v) { SH = SH0 = v; };
  window.__expReady = function () { return Promise.resolve(true); };
})();
