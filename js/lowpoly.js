/* The hill's things as low-poly 3D (the owner, 23 Dec 2026: the Three.js scene was not liked, its
   trees seen from above were): every tree, plant, stone, crate, buoy, ramp and gate on the hill is a
   few dozen 3D points and the triangles between them, each filled in one flat colour from how much
   it faces the sun (up and to the upper left, as the hill's light), drawn by the game's own Canvas
   2D, no library. Seen from above and a little from the side: each thing its own tilt between 0.50
   and 0.85 (ramps 0.50), the same for it every time. Its picture is kept by the game (props.js
   spriteOf) and only the part of it drawn on goes on the screen each frame.
   And the hill itself in perspective, 7% (persp below).
   A new obstacle is a recipe here (CLAUDE.md "Obstacles are low-poly recipes"). Used by props.js
   (tree, rock, ramp, gateK, up, the picture cut) and game.js (perspW, persp, hud, lift); off the
   hill (comics, icons, menus' pictures) things are drawn as they always were.
   On the OPPO A9 2020 (23 Dec 2026) the new look ran about 3 fps under the old in long Freeride
   rides, after: the perspective done by the browser (persp), the faces filled grown by half a pixel
   instead of stroked, the pictures cut to what they hold. */
var LOWPOLY = (function () {
  /* lift off from the start: on the iPhone the fish and the power-ups lifted over their shadows
     looked to tremble (the owner, 24 Dec 2026: "parca putin putin isi schimba pozitia si este un
     efect de tremurare"); compared on the phone, lifted and bobbing (1.3.20), lifted and still, and
     on the ice, the last was the steadiest ("E merge parca mai stabil ca D"), so they sit on the ice
     again, as before 1.3.20 (and the rolling boulder with them); LOWPOLY.set('lift', 1) brings it back */
  /* the snow bridge in faces: the owner liked it on the OPPO's pictures (28 Dec 2026: "da, imi place"), so it is on;
     LOWPOLY.set('bridge', 0) draws it the old way */
  var ON = true, OFF = { lift: true }, INKADD = null;
  /* Path2D everywhere the game runs; the tests' stub DOM has none */
  function NoPath() {}
  NoPath.prototype.moveTo = NoPath.prototype.lineTo = NoPath.prototype.arc = NoPath.prototype.closePath =
    NoPath.prototype.quadraticCurveTo = NoPath.prototype.bezierCurveTo = NoPath.prototype.ellipse = NoPath.prototype.rect = function () {};
  var PATH = typeof Path2D !== 'undefined' ? Path2D : NoPath;
  var LX = -0.6, LY = -0.8, LZ = 0.8, LL = Math.sqrt(LX * LX + LY * LY + LZ * LZ);
  LX /= LL; LY /= LL; LZ /= LL;
  /* A little from the side (the owner, 23 Dec 2026: "sa se vada parca putin dintr-o parte"): seen
     from above and a little from behind the rider, so a thing's height lifts it up the screen by SH
     of itself and its front shows. The ground is not tilted: a thing's foot stays where it is hit. */
  var SH = 0.5;
  /* each thing its own tilt, from nearly straight down to well from the side (the owner, 23 Dec
     2026: "random sa fie putin inclinat sau mai mult lateral"), the same for it every time */
  var RAND = true, SH0 = SH;
  /* everything between 0.50 and 0.85 (the owner, 23 Dec 2026: first "intre 0.50 pana la 0.85
     pentru brazi", then "fa toate obiectele de la 0.50 pana la 0.85, absolut toate") */
  function shOf(o, fir) {
    if (!RAND) return SH0;
    if (o.__lpSh != null) return o.__lpSh;            // kept on it: a thing that moves (the boulder) keeps its tilt
    var v = Math.sin(((o.rot || 0) * 7.13 + (o.d || 0) * 0.0173 + (o.x || 0) * 0.031 + (o.spin || 0) + 77) * 12.9898) * 43758.5453; v -= Math.floor(v);
    try { o.__lpSh = 0.5 + v * 0.35; } catch (e) {}
    return 0.5 + v * 0.35;
  }
  /* while a thing's picture is painted, the box of every point projected (trackOn/trackOff), for
     props.js to put on the screen only that part of the picture */
  var TRK = false, BX0 = 0, BY0 = 0, BX1 = 0, BY1 = 0;
  /* OX, OY: where a part drawn moved (a scree's pebbles, each translated to its place), so the
     box is in the thing's own units */
  var OX = 0, OY = 0;
  function P(p) {
    var X = p[0], Y = p[1] - p[2] * SH;
    if (TRK) { var TX = X + OX, TY = Y + OY; if (TX < BX0) BX0 = TX; if (TX > BX1) BX1 = TX; if (TY < BY0) BY0 = TY; if (TY > BY1) BY1 = TY; }
    return [X, Y];
  }
  function trackPt(X, Y) { if (TRK) { if (X < BX0) BX0 = X; if (X > BX1) BX1 = X; if (Y < BY0) BY0 = Y; if (Y > BY1) BY1 = Y; } }   // a point drawn without P (a shadow on the ground)
  function trackOn(ctx) { TRK = !!(ctx.canvas && ctx.canvas.id !== 'game' && INKADD); BX0 = BY0 = 1e9; BX1 = BY1 = -1e9; }
  function trackOff(ctx, r) {
    if (!TRK) return;
    TRK = false;
    if (BX1 < BX0) return;
    var m = ctx.getTransform ? ctx.getTransform() : null;
    var pad = r * 0.18 + 3 + 1.5 / Math.max(0.2, m ? Math.abs(m.a) : 1);   // strokes (a scree's outline is 4 wide), berries and glints round a point
    INKADD(BX0 - pad, BY0 - pad, BX1 + pad, BY1 + pad, true);
  }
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
  /* A face, grown by about half a pixel all round so no hairline of the ground shows between it
     and the next. It was filled and then stroked in its own colour, round joins and all: on the
     OPPO the stroke was the dearest part of a picture, a low-poly tree 3.8 ms and the whole hill
     51.7 fps against 55.2 with the old trees (23 Dec 2026). */
  var INF = 0.3;
  function setInf(ctx) {
    var m = ctx.getTransform ? ctx.getTransform() : null;
    INF = m ? 0.5 / Math.max(0.2, Math.sqrt(m.a * m.a + m.b * m.b)) : 0.3;   // half a pixel of the canvas it lands on
  }
  function face3(ctx, A, B, C, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    var gx = (A[0] + B[0] + C[0]) / 3, gy = (A[1] + B[1] + C[1]) / 3, k = INF * 1.8;
    var ax = A[0] - gx, ay = A[1] - gy, bx = B[0] - gx, by = B[1] - gy, cx = C[0] - gx, cy = C[1] - gy;
    var la = Math.sqrt(ax * ax + ay * ay) || 1, lb = Math.sqrt(bx * bx + by * by) || 1, lc = Math.sqrt(cx * cx + cy * cy) || 1;
    ctx.moveTo(A[0] + ax / la * k, A[1] + ay / la * k); ctx.lineTo(B[0] + bx / lb * k, B[1] + by / lb * k); ctx.lineTo(C[0] + cx / lc * k, C[1] + cy / lc * k);
    ctx.closePath(); ctx.fill();
  }
  function tri(ctx, a, b, c, fill) {
    if (SH && !seen(a, b, c)) return;                // its back, turned away
    face3(ctx, P(a), P(b), P(c), fill);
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
      var RIDGE = [], NEED_L = new PATH(), NEED_D = new PATH();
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
    var berg = look === 'berg', lava = look === 'lava';
    if (berg) { lite = hex('#f2fbff'); deep = hex('#3f7fae'); }
    if (lava) { lite = mix(rock, [255, 220, 190], 0.2); deep = mix(dark, [10, 6, 6], 0.5); }
    var h = r * (berg ? 1.15 + rs(1) * 0.4 : 0.8 + rs(1) * 0.35), O = [], M1 = [], M2 = [];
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
        var a2 = a + (rs(16 + k) - 0.5) * 0.3, r2 = pk * (berg ? 0.26 + rs(18 + k) * 0.2 : 0.44 + rs(18 + k) * 0.12);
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
    hullPath(); ctx.strokeStyle = berg ? 'rgba(40,96,150,.35)' : 'rgba(52,72,92,.4)'; ctx.lineWidth = look === 'scree' ? 2.5 : 4; ctx.stroke(); ctx.lineWidth = 0.7;
    var SNOW = [], CRACK = new PATH(), EDGE = new PATH(), idx = 0;
    function face(a, b, c) {
      var i = idx++, L = light(a, b, c), fill;
      if (!lava && (L.up > 0.86 || (L.up > 0.66 && rs(300 + i) < 0.3))) { SNOW.push([a, b, c, tone(snowDark, snowLite, L.d)]); return; }
      if (lava && L.up > 0.9 && B.cap) { SNOW.push([a, b, c, tone(mix(snow, [60, 50, 50], 0.5), snow, L.d)]); return; }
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
      if (rs(500 + k) < (lava ? 0.8 : 0.45) && (!SH || O[k][1] > -r * 0.3)) { CRACK.moveTo(po[0], po[1]); CRACK.lineTo(pm1[0], pm1[1]); }
      var mk2 = M2[Math.floor(k / 2) % m2], mk3 = M2[(Math.floor(k / 2) + 1) % m2];
      var pk2 = P(mk2), pk3 = P(mk3);
      if (rs(520 + k) < (lava ? 0.7 : 0.3)) { CRACK.moveTo(pm1[0], pm1[1]); CRACK.lineTo(pk2[0], pk2[1]); }
      var ex = (mk2[0] + mk3[0]) / 2, ey = (mk2[1] + mk3[1]) / 2, el = Math.sqrt(ex * ex + ey * ey) || 1;
      if (k % 2 === 0 && (ex * LX + ey * LY) / el > 0.25) { EDGE.moveTo(pk2[0], pk2[1]); EDGE.lineTo(pk3[0], pk3[1]); }
    }
    if (lava) {                                      // the cracks still glowing
      ctx.strokeStyle = 'rgba(255,80,20,.35)'; ctx.lineWidth = Math.max(2, r * 0.12); ctx.stroke(CRACK);
      ctx.strokeStyle = 'rgba(255,150,60,.95)'; ctx.lineWidth = Math.max(0.9, r * 0.04); ctx.stroke(CRACK);
    } else { ctx.strokeStyle = berg ? 'rgba(255,255,255,.5)' : 'rgba(30,38,52,.45)'; ctx.lineWidth = Math.max(0.8, r * 0.035); ctx.stroke(CRACK); }
    ctx.strokeStyle = 'rgba(255,252,240,.45)'; ctx.lineWidth = Math.max(0.7, r * 0.025); ctx.stroke(EDGE);
    /* the grain of the rock: specks light and dark over its faces */
    ctx.save(); hullPath(); ctx.clip();
    var GL = new PATH(), GD = new PATH();
    for (k = 0; k < 90; k++) {
      var ga = rs(800 + k) * 6.2832, gr = r * Math.sqrt(rs(900 + k)) * 1.05, gx = Math.cos(ga) * gr, gy = Math.sin(ga) * gr, gs = Math.max(0.5, r * (0.012 + rs(1000 + k) * 0.02));
      var pth = rs(1100 + k) < 0.5 ? GL : GD, gp = dome(gx, gy); pth.moveTo(gp[0] + gs, gp[1]); pth.arc(gp[0], gp[1], gs, 0, 6.2832);
    }
    ctx.fillStyle = 'rgba(255,250,240,.22)'; ctx.fill(GL); if (!berg) { ctx.fillStyle = 'rgba(20,24,34,.2)'; ctx.fill(GD); }
    ctx.restore();
    /* specks of lichen */
    ctx.fillStyle = 'rgba(225,230,200,.55)';
    for (k = 0; k < (berg || lava ? 0 : 7); k++) {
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

  /* ======== the pieces for everything else that grows (the owner, 23 Dec 2026: "putem sa folosim
     acest motor de desenare pentru toate obiectele de pe traseu? ... si pentru obstacolele de
     viitor"). A thing is a recipe of these: posts (trunks, limbs, crystals, the buoy), balls
     (blossom), sheets (leaves, fronds), each lit by the one sun, snow on what looks up, seen at
     its own tilt; the pieces drawn far first. ======== */
  function nrm(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function mid(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; }
  function depth(p) { return p[1] * SH + p[2]; }              // how near the eye: far drawn first
  function rgba(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + a + ')'; }
  /* one face: of a solid, its outside away from cen, drawn only if it faces us; with no cen a
     sheet (a leaf), seen from both sides. paint(d, up) gives its colour from the light on it. */
  function fc(ctx, a, b, c, cen, paint) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    if (cen ? nx * (a[0] - cen[0]) + ny * (a[1] - cen[1]) + nz * (a[2] - cen[2]) < 0 : nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    nx /= l; ny /= l; nz /= l;
    if (cen && ny * SH + nz <= 1e-4) return false;
    face3(ctx, P(a), P(b), P(c), paint(Math.max(0, nx * LX + ny * LY + nz * LZ), nz));
    return true;
  }
  function paintOf(dark, lite, SN) {
    return function (d, up) { return SN && up > SN.at ? tone(SN.dark, SN.lite, Math.min(1, d * 1.1 + 0.08)) : tone(dark, lite, d); };
  }
  function snowOf(B, at) {
    var amt = B.snowyTrees == null ? 1 : B.snowyTrees, s = col(B.cap, '#f4f9fc');
    return amt > 0 ? { at: at - amt * 0.1, dark: mix(s, [120, 150, 190], 0.45), lite: mix(s, [255, 255, 255], 0.6) } : null;
  }
  function line(ctx, pts, style, w) {
    ctx.strokeStyle = style; ctx.lineWidth = w; ctx.beginPath();
    for (var i = 0; i < pts.length; i++) { var q = P(pts[i]); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
    ctx.stroke(); ctx.lineWidth = 0.7;
  }
  /* the points round a post's axis, from a toward b, `sides` of them, turned by rot */
  function ringer(a, b, sides, rot) {
    var ax = nrm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    var e1 = nrm(cross(ax, Math.abs(ax[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), e2 = cross(ax, e1);
    return function (p, rr) {
      var R = [];
      for (var k = 0; k < sides; k++) { var t = rot + k / sides * 6.2832, c = Math.cos(t) * rr, s = Math.sin(t) * rr;
        R.push([p[0] + e1[0] * c + e2[0] * s, p[1] + e1[1] * c + e2[1] * s, p[2] + e1[2] * c + e2[2] * s]); }
      return R;
    };
  }
  /* a post: `sides` faces from a (radius ra) to b (radius rb), its top closed unless cap is false;
     paint may take the side's number as a third argument (the birch's marks) */
  function post(ctx, a, b, ra, rb, sides, rot, paint, cap) {
    var mk = ringer(a, b, sides, rot), A = mk(a, ra), B2 = mk(b, rb), cen = mid(a, b), vis = [], k;
    for (k = 0; k < sides; k++) {
      var k2 = (k + 1) % sides, pk = paint.length > 2 ? (function (kk) { return function (d, up) { return paint(d, up, kk); }; })(k) : paint;
      vis[k] = fc(ctx, A[k], A[k2], B2[k2], cen, pk); fc(ctx, A[k], B2[k2], B2[k], cen, pk);
    }
    if (cap !== false) for (k = 1; k < sides - 1; k++) fc(ctx, B2[0], B2[k], B2[k + 1], cen, cap || paint);
    return { A: A, B: B2, vis: vis };
  }

  /* ---- a bare birch or rowan: limbs forking up and out of the trunk; a birch white with black
     marks, a rowan grey with its red berries at the tips; snow along the tops of the limbs ---- */
  function bareTree(ctx, o, B, look) {
    var r = o.r, rs = seeded(o, 11), idx = 0, rowan = look === 'rowan', k;
    function R() { return rs(300 + idx++); }
    var trunkC = col(B.trunk, '#6b5040');
    var bark = rowan ? mix(trunkC, [150, 150, 150], 0.5) : [240, 236, 228], barkD = rowan ? mix(bark, [30, 30, 44], 0.62) : [112, 122, 138];
    var twig = rowan ? mix(trunkC, [58, 52, 56], 0.35) : mix(trunkC, [74, 58, 68], 0.45);
    var SN = snowOf(B, 0.62), paintBark = paintOf(barkD, bark, SN), paintTwig = paintOf(mix(twig, [0, 0, 0], 0.4), mix(twig, [255, 255, 255], 0.2), SN);
    var H0 = r * (0.5 + rs(900) * 0.15), lx = (rs(901) - 0.5) * r * 0.12, ly = (rs(902) - 0.5) * r * 0.12;
    var ITEMS = [], TIPS = [];
    function limb(a, ang, pitch, len, dep) {
      var b = [a[0] + Math.cos(ang) * Math.cos(pitch) * len, a[1] + Math.sin(ang) * Math.cos(pitch) * len, a[2] + Math.sin(pitch) * len];
      ITEMS.push({ key: depth(mid(a, b)), limb: [a, b, dep] });
      if (dep <= 0) { TIPS.push(b); return; }
      var spread = 0.34 + R() * 0.26, lop = R();
      limb(b, ang - spread + (R() - 0.5) * 0.3, pitch * 0.85 + (R() - 0.5) * 0.15, len * (0.62 + R() * 0.1), dep - 1);
      if (lop > 0.12 || dep > 2) limb(b, ang + spread + (R() - 0.5) * 0.3, pitch * 0.85 + (R() - 0.5) * 0.15, len * (0.62 + R() * 0.1), dep - 1);
    }
    var NL = 6 + Math.floor(rs(0) * 3);
    for (k = 0; k < NL; k++) {
      var f = 0.35 + k / NL * 0.65;
      limb([lx * f, ly * f, H0 * f], (o.rot || 0) + (k + rs(100 + k) * 0.7) / NL * 6.2832, 0.35 + rs(130 + k) * 0.4, r * (0.36 + rs(110 + k) * 0.1) * (1.15 - f * 0.4), 3);
    }
    limb([lx, ly, H0], rs(140) * 6.2832, 1.15, r * 0.3, 2);             // the leader, on up
    /* the trunk in eight short lengths, so a birch's marks are bands */
    var TS = 8, MARK = [];
    for (k = 0; k < TS * 7; k++) MARK.push(!rowan && rs(700 + k) < 0.2);
    for (k = 0; k < TS; k++) (function (s) {
      var a = [lx * s / TS, ly * s / TS, H0 * s / TS], b = [lx * (s + 1) / TS, ly * (s + 1) / TS, H0 * (s + 1) / TS];
      ITEMS.push({ key: depth(mid(a, b)) - r * 0.01, trunk: [a, b, s] });
    })(k);
    /* the twigs too fine to draw: a haze round every tip, under the rest */
    ctx.fillStyle = rgba(twig, 0.13); ctx.beginPath();
    TIPS.forEach(function (t) { var q = P(t); ctx.moveTo(q[0] + r * 0.12, q[1]); ctx.arc(q[0], q[1], r * 0.12, 0, 6.2832); });
    ctx.fill();
    if (rowan) TIPS.forEach(function (t, i) { if (rs(800 + i) < 0.55) ITEMS.push({ key: depth(t) + r * 0.02, berry: t, i: i }); });
    ITEMS.sort(function (p, q) { return p.key - q.key; });
    var W = [r * 0.022, r * 0.034, r * 0.05, r * 0.066];
    ITEMS.forEach(function (it) {
      if (it.trunk) {
        var s = it.trunk[2], w0 = r * (0.11 - s / TS * 0.04), w1 = r * (0.11 - (s + 1) / TS * 0.04);
        post(ctx, it.trunk[0], it.trunk[1], w0, w1, 7, 0, function (d, up, kk) {
          return MARK[s * 7 + kk] ? tone([28, 26, 30], [84, 80, 78], d) : paintBark(d, up);
        }, false);
      } else if (it.limb) {
        var a = it.limb[0], b = it.limb[1], dep = it.limb[2];
        if (dep >= 2) post(ctx, a, b, W[dep], W[dep - 1], 5, 0, dep === 3 ? paintBark : paintTwig, false);
        else line(ctx, [a, b], css(dep ? mix(twig, [0, 0, 0], 0.1) : mix(twig, [0, 0, 0], 0.25)), Math.max(0.7, W[dep] * 1.3));
      } else if (it.berry) {                                   // a bunch of red berries, lit on one side
        for (var j = 0; j < 4; j++) {
          var ba = rs(820 + it.i * 4 + j) * 6.2832, bp = P(add(it.berry, [Math.cos(ba), Math.sin(ba), 0.3], r * 0.045)), br = r * 0.032;
          ctx.fillStyle = '#8e1a14'; ctx.beginPath(); ctx.arc(bp[0], bp[1], br, 0, 6.2832); ctx.fill();
          ctx.fillStyle = '#d8382a'; ctx.beginPath(); ctx.arc(bp[0] - br * 0.25, bp[1] - br * 0.3, br * 0.7, 0, 6.2832); ctx.fill();
          ctx.fillStyle = 'rgba(255,230,220,.8)'; ctx.beginPath(); ctx.arc(bp[0] - br * 0.4, bp[1] - br * 0.45, br * 0.25, 0, 6.2832); ctx.fill();
        }
      }
    });
  }

  /* ---- a cherry in flower: a short dark trunk, limbs up and out, balls of blossom on them,
     petals fallen on the snow round it ---- */
  function cherry(ctx, o, B) {
    var r = o.r, rs = seeded(o, 19), k;
    var pink = col(B.tree, '#f5a3c4'), pinkD = col(B.treeDark, '#d9739f'), wood = col(B.trunk, '#5a3328');
    var paintWood = paintOf(mix(wood, [0, 0, 0], 0.45), mix(wood, [255, 230, 220], 0.2), null);
    ctx.fillStyle = rgba(pink, 0.75); ctx.beginPath();                 // the petals on the snow
    for (k = 0; k < 16; k++) {
      var pa = rs(k) * 6.2832, pd = r * (0.95 + rs(k + 20) * 0.4), pp = P([Math.cos(pa) * pd, Math.sin(pa) * pd, 0]);
      ctx.moveTo(pp[0] + r * 0.04, pp[1]); ctx.ellipse(pp[0], pp[1], r * 0.04, r * 0.025, pa, 0, 6.2832);
    }
    ctx.fill();
    var H0 = r * 0.42, top = [(rs(1) - 0.5) * r * 0.1, (rs(2) - 0.5) * r * 0.1, H0], ITEMS = [];
    ITEMS.push({ key: depth([0, 0, H0 * 0.5]), draw: function () { post(ctx, [0, 0, 0], top, r * 0.11, r * 0.085, 6, 0, paintWood, false); } });
    var N = 7, gap = rs(69) < 0.6 ? Math.floor(rs(70) * N) : -1;
    for (k = 0; k < N; k++) (function (k) {
      var ca = (o.rot || 0) + (k + rs(k + 50) * 0.5) / N * 6.2832, cd = r * (0.5 + rs(k + 60) * 0.1);
      var end = [Math.cos(ca) * cd * 0.8, Math.sin(ca) * cd * 0.8, r * (0.62 + rs(k + 65) * 0.12)];
      ITEMS.push({ key: depth(mid(top, end)), draw: function () { post(ctx, top, end, r * 0.06, r * 0.035, 5, 0, paintWood, false); } });
      if (k === gap) return;                                           // a gap, the limbs showing through
      var c = [Math.cos(ca) * cd, Math.sin(ca) * cd, end[2] + r * 0.06];
      ITEMS.push({ key: depth(c), draw: function () { ball(c, r * (0.3 + rs(k + 80) * 0.08), k); } });
    })(k);
    var cc = [top[0], top[1], r * 0.92];
    ITEMS.push({ key: depth(cc), draw: function () { ball(cc, r * 0.42, 9); } });
    function ball(c, rr, salt) {                                       // a ball of blossom, a dozen faces and more
      var n = 7, T = [c[0], c[1], c[2] + rr * 0.95], Bt = [c[0], c[1], c[2] - rr * 0.7], R1 = [], R2 = [], i;
      for (i = 0; i < n; i++) {
        var a1 = i / n * 6.2832 + salt, a2 = a1 + 3.1416 / n, b1 = rr * (0.8 + rs(400 + salt * 20 + i) * 0.2), b2 = rr * (0.9 + rs(440 + salt * 20 + i) * 0.2);
        R1.push([c[0] + Math.cos(a1) * b1, c[1] + Math.sin(a1) * b1, c[2] + rr * 0.45]);
        R2.push([c[0] + Math.cos(a2) * b2, c[1] + Math.sin(a2) * b2, c[2] - rr * 0.15]);
      }
      var fi = 0;
      function pf() { var j = 0.85 + rs(500 + salt * 40 + fi++) * 0.3; return function (d) { return tone(mix(pinkD, [90, 30, 60], 0.25), mix(pink, [255, 240, 246], 0.3 * j), Math.min(1, d * j)); }; }
      for (i = 0; i < n; i++) {
        var i2 = (i + 1) % n;
        fc(ctx, Bt, R2[i2], R2[i], c, pf());
        fc(ctx, R1[i], R2[i], R1[i2], c, pf()); fc(ctx, R2[i], R2[i2], R1[i2], c, pf());
        fc(ctx, T, R1[i], R1[i2], c, pf());
      }
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath();     // single flowers catching the light
      for (i = 0; i < 5; i++) {
        var fa = rs(600 + salt * 10 + i) * 6.2832, fz = 0.2 + rs(620 + salt * 10 + i) * 0.7, fr = Math.sqrt(1 - fz * fz);
        var nn = [Math.cos(fa) * fr, Math.sin(fa) * fr, fz];
        if (nn[1] * SH + nn[2] < 0.25 || nn[0] * LX + nn[1] * LY + nn[2] * LZ < 0.2) continue;
        var fp = P(add(c, nn, rr * 0.88));
        ctx.moveTo(fp[0] + r * 0.03, fp[1]); ctx.arc(fp[0], fp[1], r * 0.03, 0, 6.2832);
      }
      ctx.fill();
    }
    ITEMS.sort(function (p, q) { return p.key - q.key; }).forEach(function (it) { it.draw(); });
  }

  /* ---- a can buoy frozen in leaning over: dark iron, a faded red band, rust down it, the iron
     cage on top with the lamp long dead, snow on its top ---- */
  function buoy(ctx, o, B) {
    var r = o.r, rs = seeded(o, 23), sides = 10, k;
    var la = (o.rot || 0) + rs(1) * 6.2832, lt = 0.22 + rs(2) * 0.14;
    var ax = [Math.cos(la) * Math.sin(lt), Math.sin(la) * Math.sin(lt), Math.cos(lt)], Hh = r * 1.2, rad = r * 0.44;
    function at(h, off, rr) { var p = add([0, 0, 0], ax, h); return off ? add(p, off, rr) : p; }
    var iron = paintOf([22, 25, 30], [104, 112, 122], null), red = paintOf([110, 34, 26], [214, 98, 72], null);
    var SN = snowOf(B, 0.5), capP = SN ? paintOf(SN.dark, SN.lite, null) : iron;
    var BANDS = [[0, 0.36, iron], [0.36, 0.62, red], [0.62, 1, iron]], RES = [];
    BANDS.forEach(function (bd, i) { RES.push(post(ctx, at(Hh * bd[0]), at(Hh * bd[1]), rad, rad * (i === 2 ? 0.94 : 1), sides, la, bd[2], i === 2 ? capP : false)); });
    /* rust running down from the top band, over the red */
    var up = RES[2];
    for (k = 0; k < sides; k++) {
      if (!up.vis[k] || rs(40 + k) < 0.4) continue;
      var u = 0.3 + rs(60 + k) * 0.4, k2 = (k + 1) % sides;
      var t0 = add(up.B[k], [up.B[k2][0] - up.B[k][0], up.B[k2][1] - up.B[k][1], up.B[k2][2] - up.B[k][2]], u);
      var dn = add(t0, ax, -Hh * (0.35 + rs(80 + k) * 0.4));
      line(ctx, [t0, dn], 'rgba(150,70,36,.55)', Math.max(0.8, r * 0.03));
    }
    /* the cage: four posts up from the top, a ring, the dead lamp in it */
    var T = at(Hh), mk = ringer([0, 0, 0], ax, 4, la + 0.4), foot = mk(T, rad * 0.55), head = mk(add(T, ax, r * 0.42), rad * 0.4);
    var lampA = add(T, ax, r * 0.14), lampB = add(T, ax, r * 0.3), POSTS = [];
    for (k = 0; k < 4; k++) POSTS.push({ key: depth(mid(foot[k], head[k])), k: k });
    var lampKey = depth(mid(lampA, lampB));
    POSTS.sort(function (p, q) { return p.key - q.key; });
    var lampDone = false, ironL = 'rgb(70,76,84)';
    function lamp() { lampDone = true; post(ctx, lampA, lampB, r * 0.11, r * 0.09, 6, la, paintOf([30, 34, 38], [120, 128, 120], null), paintOf([20, 22, 26], [60, 66, 70], null)); }
    POSTS.forEach(function (p) {
      if (!lampDone && p.key > lampKey) lamp();
      line(ctx, [foot[p.k], head[p.k]], ironL, Math.max(1, r * 0.05));
    });
    if (!lampDone) lamp();
    line(ctx, head.concat([head[0]]), ironL, Math.max(1, r * 0.045));
  }

  /* ---- the frozen jungle: broad leaves fanned out from the middle, each folded along its vein,
     arching up and drooping at the tip, a rim of frost; a smaller ring of younger leaves above ---- */
  function leafPlant(ctx, o, B) {
    var r = o.r, rs = seeded(o, 29), n = 6 + Math.floor(rs(0) * 3), k;
    var g1 = col(B.tree, '#1f9a5e'), g2 = col(B.treeDark, '#0f6a40'), wood = col(B.trunk, '#5b4a2a');
    var LV = [];
    for (k = 0; k < n; k++) LV.push({ a: (o.rot || 0) + k / n * 6.2832 + (k % 2) * 0.18, L: r * (k % 2 ? 0.92 : 1.02), W: r * 0.3, z0: r * 0.14, A: 0.5, Bd: 0.2, layer: 0, c: k % 2 ? g2 : g1, s: k });
    var m = Math.max(3, n - 3);
    for (k = 0; k < m; k++) LV.push({ a: (o.rot || 0) + (k + 0.5) / m * 6.2832 + rs(10 + k) * 0.3, L: r * 0.6, W: r * 0.21, z0: r * 0.2, A: 0.9, Bd: 0.12, layer: 1, c: mix(g1, [255, 255, 230], 0.1), s: 20 + k });
    LV.forEach(function (lf) { lf.key = lf.layer * r * 10 + depth([Math.cos(lf.a) * lf.L * 0.6, Math.sin(lf.a) * lf.L * 0.6, 0]); });
    LV.sort(function (p, q) { return p.key - q.key; });
    var budDone = false;
    LV.forEach(function (lf) {
      if (lf.layer && !budDone) { budDone = true; post(ctx, [0, 0, 0], [0, 0, r * 0.26], r * 0.12, r * 0.03, 6, 0, paintOf(mix(wood, [0, 0, 0], 0.4), mix(wood, [255, 240, 210], 0.2), null)); }
      var dx = Math.cos(lf.a), dy = Math.sin(lf.a), px = -dy, py = dx, S = 8, i, RIB = [], LE = [], RE = [];
      for (i = 0; i <= S; i++) {
        var t = i / S, w = lf.W * Math.sin(Math.PI * Math.pow(t, 0.75)), h = lf.L * t;
        var z = Math.max(r * 0.02, lf.z0 + lf.L * (lf.A * t - (lf.A + lf.Bd) * t * t)), rib = [dx * h, dy * h, z];
        RIB.push(rib); LE.push([rib[0] + px * w, rib[1] + py * w, z - w * 0.35]); RE.push([rib[0] - px * w, rib[1] - py * w, z - w * 0.35]);
      }
      var jit = 0.9 + rs(40 + lf.s) * 0.2, dk = mix(lf.c, [0, 10, 10], 0.4), lt = mix(lf.c, [240, 255, 235], 0.3);
      var pt = function (d) { return tone(dk, lt, Math.min(1, d * jit)); };
      for (i = 0; i < S; i++) {
        fc(ctx, RIB[i], LE[i], LE[i + 1], null, pt); fc(ctx, RIB[i], LE[i + 1], RIB[i + 1], null, pt);
        fc(ctx, RIB[i], RE[i + 1], RE[i], null, pt); fc(ctx, RIB[i], RIB[i + 1], RE[i + 1], null, pt);
      }
      line(ctx, LE.concat(RE.slice().reverse()), 'rgba(235,255,250,.7)', Math.max(1, r * 0.028));   // frost on the rim
      line(ctx, RIB.slice(1, S), 'rgba(255,255,255,.4)', Math.max(0.8, r * 0.02));                 // the vein
    });
  }

  /* ---- crystal caves and cosmic ice: a cluster of six-sided crystals grown up out of the ice,
     leaning out, pointed, a light along the edges that catch the sun ---- */
  function crystals(ctx, o, B) {
    var r = o.r, rs = seeded(o, 31), k;
    var c1 = col(B.tree, '#b9a8ff'), c2 = col(B.treeDark, '#6f5ad6');
    var lite = mix(c1, [255, 255, 255], 0.35), dark = mix(c2, [10, 10, 40], 0.25);
    var CR = [{ b: [0, 0, -r * 0.05], a: (o.rot || 0), tilt: rs(1) * 0.15, len: r * (1.3 + rs(2) * 0.3), rad: r * 0.24 }];
    var m = 4 + Math.floor(rs(3) * 3);
    for (k = 0; k < m; k++) {
      var aa = (o.rot || 0) + k / m * 6.2832 + rs(10 + k) * 0.6, dd = r * (0.24 + rs(20 + k) * 0.2);
      CR.push({ b: [Math.cos(aa) * dd, Math.sin(aa) * dd, -r * 0.05], a: aa, tilt: 0.3 + rs(30 + k) * 0.35, len: r * (0.6 + rs(40 + k) * 0.45), rad: r * (0.12 + rs(50 + k) * 0.08) });
    }
    CR.forEach(function (c) { c.ax = [Math.cos(c.a) * Math.sin(c.tilt), Math.sin(c.a) * Math.sin(c.tilt), Math.cos(c.tilt)]; c.tip = add(c.b, c.ax, c.len); c.key = depth(add(c.b, c.ax, c.len * 0.45)); });
    CR.sort(function (p, q) { return p.key - q.key; });
    CR.forEach(function (c, ci) {
      var pt = function (d) { return d > 0.8 ? css(mix(lite, [255, 255, 255], Math.min(1, (d - 0.8) * 3))) : tone(dark, lite, d); };
      var top = add(c.b, c.ax, c.len * 0.74), res = post(ctx, c.b, top, c.rad, c.rad * 0.92, 6, c.a + ci, pt, false), cen = add(c.b, c.ax, c.len * 0.6), tv = [];
      for (k = 0; k < 6; k++) tv[k] = fc(ctx, res.B[k], res.B[(k + 1) % 6], c.tip, cen, pt);
      for (k = 0; k < 6; k++) {                                    // the edges between faces we see, catching the light
        var kp = (k + 5) % 6;
        if (res.vis[k] && res.vis[kp]) line(ctx, [res.A[k], res.B[k]], 'rgba(255,255,255,.38)', Math.max(0.7, r * 0.014));
        if (tv[k] && tv[kp]) line(ctx, [res.B[k], c.tip], 'rgba(255,255,255,.5)', Math.max(0.7, r * 0.014));
      }
    });
  }

  /* ---- neon: a palm, its trunk in rings bending as it rises, long feathered fronds arching out
     of the crown and drooping, a line of neon along each spine and rim ---- */
  function palm(ctx, o, B) {
    var r = o.r, rs = seeded(o, 37), k;
    var fr = col(B.tree, '#22c3cf'), frD = col(B.treeDark, '#11809a'), wood = col(B.trunk, '#ff9a3c');
    var la = (o.rot || 0) + rs(1) * 6.2832, lean = 0.18 + rs(2) * 0.2, Ht = r * (0.95 + rs(3) * 0.2), PT = [], ITEMS = [];
    for (k = 0; k <= 5; k++) { var t = k / 5, off = Math.sin(lean) * Ht * t * t * 0.9; PT.push([Math.cos(la) * off, Math.sin(la) * off, Ht * t]); }
    var paintWood = paintOf(mix(wood, [20, 0, 30], 0.6), mix(wood, [255, 240, 220], 0.15), null);
    for (k = 0; k < 5; k++) (function (k) {
      var w = r * (0.1 - k * 0.008);
      ITEMS.push({ key: depth(mid(PT[k], PT[k + 1])), draw: function () { post(ctx, PT[k], PT[k + 1], w * 0.85, w * 1.2, 6, k * 0.5, paintWood, k === 4 ? undefined : false); } });
    })(k);
    var C = PT[5], n = 9 + Math.floor(rs(4) * 3);
    for (k = 0; k < n; k++) (function (k) {
      var a = (o.rot || 0) + k / n * 6.2832 + (rs(10 + k) - 0.5) * 0.4, L = r * (1.0 + rs(20 + k) * 0.25), dx = Math.cos(a), dy = Math.sin(a);
      var S = 8, SP = [], i;
      for (i = 0; i <= S; i++) { var t = i / S; SP.push([C[0] + dx * L * t, C[1] + dy * L * t, C[2] + L * (0.3 * t - 0.9 * t * t)]); }
      ITEMS.push({ key: depth(SP[4]), draw: function () {
        var px = -dy, py = dx, LT = [], RT = [], j = 0.88 + rs(30 + k) * 0.24;
        var pt = function (d) { return tone(mix(frD, [10, 0, 30], 0.45), mix(fr, [255, 255, 255], 0.12), Math.min(1, d * j)); };
        for (i = 1; i < S; i++) {
          var t = i / S, Ll = r * 0.28 * Math.pow(Math.sin(Math.PI * t), 0.7), base = SP[i];
          var tl = [base[0] + (px + dx * 0.35) * Ll, base[1] + (py + dy * 0.35) * Ll, base[2] - Ll * 0.35];
          var tr = [base[0] + (-px + dx * 0.35) * Ll, base[1] + (-py + dy * 0.35) * Ll, base[2] - Ll * 0.35];
          fc(ctx, SP[i], SP[i + 1], tl, null, pt); fc(ctx, SP[i - 1], SP[i], tl, null, pt);
          fc(ctx, SP[i], SP[i + 1], tr, null, pt); fc(ctx, SP[i - 1], SP[i], tr, null, pt);
          LT.push(tl); RT.push(tr);
        }
        line(ctx, [SP[1]].concat(LT, [SP[S]]), 'rgba(255,95,216,.85)', Math.max(1, r * 0.022));     // the neon on its rim
        line(ctx, [SP[1]].concat(RT, [SP[S]]), 'rgba(255,95,216,.85)', Math.max(1, r * 0.022));
        line(ctx, SP, '#d8fdff', Math.max(1, r * 0.026));                                           // and down its spine
      } });
    })(k);
    ITEMS.sort(function (p, q) { return p.key - q.key; }).forEach(function (it) { it.draw(); });
  }

  /* what each kind is drawn with, the shadow it casts (its length, in its radius, and colour), and
     how high it stands (for the picture box) */
  var KINDS = {
    birch:   { draw: bareTree, sh: [1, 1.9, 'rgba(66,104,144,.2)'], tall: 1.4 },
    rowan:   { draw: bareTree, sh: [1, 1.9, 'rgba(66,104,144,.2)'], tall: 1.4 },
    cherry:  { draw: cherry, sh: [1, 1.5, 'rgba(110,80,120,.22)'], tall: 1.4 },
    buoy:    { draw: buoy, sh: [0.8, 1.7, 'rgba(30,60,96,.28)'], tall: 1.8 },
    leaf:    { draw: leafPlant, sh: [1, 1.0, 'rgba(30,80,70,.24)'], tall: 0.5 },
    crystal: { draw: crystals, sh: [1, 1.9, 'rgba(40,20,70,.24)'], tall: 1.7 },
    palm:    { draw: palm, sh: [0.8, 2.2, 'rgba(10,0,30,.32)'], tall: 1.4 }
  };


  /* ======== the other stones (23 Dec 2026, "absolut toate obiectele de pe partie") ======== */
  /* a point on a four-cornered face, u along its bottom, v up it */
  function onQuad(q, u, v) {
    var b = add(q[0], [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], u), t = add(q[3], [q[2][0] - q[3][0], q[2][1] - q[3][1], q[2][2] - q[3][2]], u);
    return add(b, [t[0] - b[0], t[1] - b[1], t[2] - b[2]], v);
  }
  /* the heap of broken ice a thing out on the ice is frozen into */
  function iceHeap(ctx, o, rr, salt) {
    var rs = seeded(o, salt), n = 11, k, pts = [];
    for (k = 0; k < n; k++) { var a = k / n * 6.2832 + rs(k) * 0.4, d = rr * (1.02 + rs(20 + k) * 0.22); pts.push(P([Math.cos(a) * d, Math.sin(a) * d * 0.96, 0])); }
    ctx.fillStyle = 'rgba(236,248,255,.85)'; ctx.strokeStyle = 'rgba(120,170,210,.45)'; ctx.lineWidth = Math.max(0.8, rr * 0.03);
    ctx.beginPath(); pts.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 0.7;
  }
  /* the faces of a block: a bottom ring and a top ring of as many points; sides, then its top */
  function block(ctx, BOT, TOP, cen, paint, topPaint) {
    var n = BOT.length, vis = [], k;
    for (k = 0; k < n; k++) { var k2 = (k + 1) % n; vis[k] = fc(ctx, BOT[k], BOT[k2], TOP[k2], cen, paint); fc(ctx, BOT[k], TOP[k2], TOP[k], cen, paint); }
    for (k = 1; k < n - 1; k++) fc(ctx, TOP[0], TOP[k], TOP[k + 1], cen, topPaint || paint);
    return vis;
  }

  /* ---- a block of the glacier's own ice, broken off and left standing: flat faces as bright as
     they are turned to the sun, cracks and bubbles frozen inside, a dusting of snow on its top ---- */
  function iceBlock(ctx, o, B) {
    var r = o.r, rs = seeded(o, 41), n = 5 + Math.floor(rs(0) * 2), k;
    var tint = col(B.rock, '#8fb8cf'), dark = mix(hex('#2d7fb8'), tint, 0.25), lite = mix(hex('#a8e2f8'), [255, 255, 255], 0.15), glint = hex('#f4fdff');
    var h = r * (0.75 + rs(1) * 0.3), tx = (rs(2) - 0.5) * 0.3, ty = (rs(3) - 0.5) * 0.3, BOT = [], TOP = [];
    for (k = 0; k < n; k++) {
      var a = (o.rot || 0) + (k + (rs(10 + k) - 0.5) * 0.5) / n * 6.2832, rr = r * (0.85 + rs(20 + k) * 0.22), bx = Math.cos(a) * rr, by = Math.sin(a) * rr, ti = 0.8 + rs(30 + k) * 0.1;
      BOT.push([bx, by, 0]); TOP.push([bx * ti, by * ti, h * (1 + bx / r * tx + by / r * ty)]);
    }
    var cen = [0, 0, h * 0.5];
    var pt = function (d) { return d > 0.8 ? css(mix(lite, glint, Math.min(1, (d - 0.8) * 4))) : tone(dark, lite, d); };
    iceHeap(ctx, o, r * 0.95, 42);
    var vis = block(ctx, BOT, TOP, cen, pt);
    for (k = 0; k < n; k++) {                       // inside the faces we see: a crack, some bubbles; the lit rim
      if (!vis[k]) continue;
      var q = [BOT[k], BOT[(k + 1) % n], TOP[(k + 1) % n], TOP[k]];
      if (rs(50 + k) < 0.7) line(ctx, [onQuad(q, 0.3 + rs(60 + k) * 0.3, 0.95), onQuad(q, 0.45 + rs(61 + k) * 0.2, 0.6), onQuad(q, 0.35 + rs(62 + k) * 0.3, 0.25)], 'rgba(255,255,255,.5)', Math.max(0.7, r * 0.02));
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      for (var j = 0; j < 3; j++) { var bp = P(onQuad(q, 0.2 + rs(70 + k * 3 + j) * 0.6, 0.15 + rs(80 + k * 3 + j) * 0.6)); ctx.beginPath(); ctx.arc(bp[0], bp[1], Math.max(0.6, r * 0.025), 0, 6.2832); ctx.fill(); }
      line(ctx, [TOP[k], TOP[(k + 1) % n]], 'rgba(255,255,255,.6)', Math.max(0.7, r * 0.025));
    }
    var sn = col(B.cap, '#effbff'), tc = [0, 0, 0];                 // the dusting of snow on its top
    TOP.forEach(function (p) { tc[0] += p[0] / n; tc[1] += p[1] / n; tc[2] += p[2] / n; });
    ctx.fillStyle = rgba(mix(sn, [255, 255, 255], 0.4), 0.9); ctx.beginPath();
    TOP.forEach(function (p, i) { var s = 0.45 + rs(90 + i) * 0.35, q = P([tc[0] + (p[0] - tc[0]) * s, tc[1] + (p[1] - tc[1]) * s, tc[2] + (p[2] - tc[2]) * s + r * 0.01]); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
    ctx.closePath(); ctx.fill();
  }

  /* ---- a crate off a ship, frozen in: boards round its sides with a brace, a lid of boards, iron
     on its corners, snow on part of its lid ---- */
  function crate(ctx, o, B) {
    var r = o.r, rs = seeded(o, 43), s = r * 0.66, H = r * (0.95 + rs(1) * 0.15), k, c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0);
    function at(x, y, z) { return [x * c - y * sn, x * sn + y * c, z]; }
    var BOT = [at(-s, -s, 0), at(s, -s, 0), at(s, s, 0), at(-s, s, 0)], TOP = [at(-s, -s, H), at(s, -s, H), at(s, s, H), at(-s, s, H)];
    var wood = paintOf(hex('#4a2f18'), hex('#c08a55'), null), cen = [0, 0, H / 2];
    iceHeap(ctx, o, r * 0.98, 44);
    var vis = block(ctx, BOT, TOP, cen, wood), dk = 'rgba(48,28,12,.75)', w = Math.max(0.8, r * 0.035);
    for (k = 0; k < 4; k++) {
      if (!vis[k]) continue;
      var q = [BOT[k], BOT[(k + 1) % 4], TOP[(k + 1) % 4], TOP[k]];
      line(ctx, [onQuad(q, 0, 0.34), onQuad(q, 1, 0.34)], dk, w * 0.7); line(ctx, [onQuad(q, 0, 0.67), onQuad(q, 1, 0.67)], dk, w * 0.7);
      line(ctx, [onQuad(q, 0.08, 0.08), onQuad(q, 0.92, 0.92)], 'rgba(60,36,16,.6)', w * 1.4);     // the brace
      line(ctx, [q[0], q[1], q[2], q[3], q[0]], 'rgba(40,24,10,.85)', w * 1.6);                    // its frame
    }
    var lid = [TOP[0], TOP[1], TOP[2], TOP[3]];
    for (k = 1; k < 4; k++) line(ctx, [onQuad(lid, k / 4, 0), onQuad(lid, k / 4, 1)], dk, w * 0.7);
    line(ctx, lid.concat([lid[0]]), 'rgba(40,24,10,.85)', w * 1.6);
    ctx.fillStyle = '#80868e';                                         // the iron on its corners
    lid.forEach(function (p) { var q = P(p); ctx.fillRect(q[0] - r * 0.06, q[1] - r * 0.06, r * 0.12, r * 0.12); });
    var snc = col(B.cap, '#ffffff'), u0 = rs(5) * 0.3;                 // snow on part of its lid
    ctx.fillStyle = rgba(mix(snc, [255, 255, 255], 0.3), 0.92); ctx.beginPath();
    [[u0, 0.05], [0.95, 0.05], [0.95, 0.5 + rs(6) * 0.3], [0.6, 0.75 + rs(7) * 0.2], [u0 + 0.1, 0.55]].forEach(function (uv, i) {
      var q = P(add(onQuad(lid, uv[0], uv[1]), [0, 0, 1], r * 0.01)); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
    ctx.closePath(); ctx.fill();
  }

  /* ---- a barrel lying on its side, frozen in to below its middle: staves along it, two black
     hoops, its heads, snow along its top ---- */
  function barrel(ctx, o, B) {
    var r = o.r, rs = seeded(o, 47), sides = 12, k, c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0);
    var L = r * 1.45, rad = r * 0.56, zc = rad * 0.5;
    var a = [-c * L / 2, -sn * L / 2, zc], m = [0, 0, zc], b = [c * L / 2, sn * L / 2, zc], mk = ringer(a, b, sides, 0.13);
    function flat(R) { return R.map(function (p) { return [p[0], p[1], Math.max(0, p[2])]; }); }
    var RA = flat(mk(a, rad * 0.86)), RM = flat(mk(m, rad)), RB = flat(mk(b, rad * 0.86));
    var SN = snowOf(B, 0.97);
    function stave(d, up, kk) { return SN && up > SN.at ? tone(SN.dark, SN.lite, Math.min(1, d * 1.1 + 0.08)) : tone(hex('#2a1a0d'), kk % 2 ? hex('#9a6a3c') : hex('#8a5c32'), d); }
    iceHeap(ctx, o, r * 0.9, 48);
    var head = paintOf(hex('#2a1a0d'), hex('#7a5130'), null), VA = [], VB = [];
    for (k = 0; k < sides; k++) {
      var k2 = (k + 1) % sides, pk = (function (kk) { return function (d, up) { return stave(d, up, kk); }; })(k);
      VA[k] = fc(ctx, RA[k], RA[k2], RM[k2], m, pk); fc(ctx, RA[k], RM[k2], RM[k], m, pk);
      VB[k] = fc(ctx, RM[k], RM[k2], RB[k2], m, pk); fc(ctx, RM[k], RB[k2], RB[k], m, pk);
    }
    for (k = 1; k < sides - 1; k++) { fc(ctx, RA[0], RA[k], RA[k + 1], m, head); fc(ctx, RB[0], RB[k], RB[k + 1], m, head); }
    /* the hoops, on the part of it we see */
    [0.18, 0.82].forEach(function (t) {
      var H = [];
      for (k = 0; k <= sides; k++) { var kk = k % sides, p0 = t < 0.5 ? RA[kk] : RB[kk], p1 = RM[kk], tt = t < 0.5 ? t * 2 : (1 - t) * 2; H.push(add(p0, [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], tt)); }
      for (k = 0; k < sides; k++) if ((t < 0.5 ? VA : VB)[k] && H[k][2] > 0.5 && H[k + 1][2] > 0.5) line(ctx, [H[k], H[k + 1]], '#1c1e22', Math.max(1, r * 0.07));
    });
  }

  /* ---- an anchor where a ship let it go, half under the broken ice: its shank up out of the ice,
     the ring and a few links of chain, one arm and its fluke out ---- */
  function anchor(ctx, o, B) {
    var r = o.r, rs = seeded(o, 53), k, ang = (o.rot || 0), dx = Math.cos(ang), dy = Math.sin(ang), sx = -dy, sy = dx;
    var iron = paintOf(hex('#121418'), hex('#5e646c'), snowOf(B, 0.75));
    /* the broken ice it froze into: plates tipped up round its crown */
    var C = [-dx * r * 0.55, -dy * r * 0.55, 0];
    for (k = 0; k < 5; k++) {
      var pa = k / 5 * 6.2832 + rs(k) * 0.6, pd = r * 0.32, pc = add(C, [Math.cos(pa), Math.sin(pa), 0], pd), w = r * (0.18 + rs(10 + k) * 0.1);
      var p1 = add(pc, [-Math.sin(pa), Math.cos(pa), 0], w), p2 = add(pc, [Math.sin(pa), -Math.cos(pa), 0], w), p3 = add(add(pc, [Math.cos(pa), Math.sin(pa), 0], r * 0.2), [0, 0, 1], r * 0.12);
      fc(ctx, p1, p2, p3, null, function (d) { return tone(hex('#9cc6e4'), hex('#f2fbff'), d); });
    }
    var S = [C[0] + dx * r * 1.3, C[1] + dy * r * 1.3, r * 0.42], PARTS = [];
    PARTS.push({ key: depth(mid(C, S)), draw: function () { post(ctx, C, S, r * 0.085, r * 0.07, 6, 0, iron); } });
    var side = rs(2) < 0.5 ? 1 : -1, A1 = [C[0] + sx * side * r * 0.4 - dx * r * 0.05, C[1] + sy * side * r * 0.4 - dy * r * 0.05, r * 0.18];
    var A2 = [C[0] + sx * side * r * 0.6 + dx * r * 0.28, C[1] + sy * side * r * 0.6 + dy * r * 0.28, r * 0.36];
    PARTS.push({ key: depth(A1), draw: function () {
      post(ctx, C, A1, r * 0.075, r * 0.07, 6, 0, iron); post(ctx, A1, A2, r * 0.07, r * 0.05, 6, 0, iron);
      var fd = nrm([A2[0] - A1[0], A2[1] - A1[1], A2[2] - A1[2]]), fs = [sx * side, sy * side, 0];   // the fluke, a flat blade at the arm's end
      var f0 = add(A2, fd, -r * 0.22), f1 = add(add(f0, fs, r * 0.13), [0, 0, 1], r * 0.03), f2 = add(add(f0, fs, -r * 0.13), [0, 0, 1], -r * 0.03);
      fc(ctx, f1, f2, add(A2, fd, r * 0.06), null, iron);
    } });
    var RC = add(S, [dx, dy, 0.3], r * 0.16);
    PARTS.push({ key: depth(RC) + r * 0.05, draw: function () {        // the ring, upright, and the chain off it on the ice
      var RG = [];
      for (k = 0; k <= 12; k++) { var t = k / 12 * 6.2832; RG.push([RC[0] + dx * Math.cos(t) * r * 0.16, RC[1] + dy * Math.cos(t) * r * 0.16, RC[2] + Math.sin(t) * r * 0.16]); }
      line(ctx, RG, '#16181c', Math.max(1.2, r * 0.06)); line(ctx, RG.slice(4, 9), 'rgba(140,150,160,.7)', Math.max(0.6, r * 0.02));
      for (k = 0; k < 4; k++) {
        var cx = RC[0] + dx * r * (0.2 + k * 0.17) + sx * Math.sin(k * 1.3) * r * 0.08, cy = RC[1] + dy * r * (0.2 + k * 0.17) + sy * Math.sin(k * 1.3) * r * 0.08, cz = Math.max(0.02 * r, RC[2] - r * (0.25 + k * 0.12));
        var cp = P([cx, cy, cz]); ctx.strokeStyle = '#1c1f24'; ctx.lineWidth = Math.max(1, r * 0.04);
        ctx.beginPath(); ctx.ellipse(cp[0], cp[1], r * 0.08, r * 0.045, ang + (k % 2) * 1.2, 0, 6.2832); ctx.stroke();
      }
      ctx.lineWidth = 0.7;
    } });
    PARTS.sort(function (p, q) { return p.key - q.key; }).forEach(function (p) { p.draw(); });
  }

  /* ---- scree: a heap of broken stone, one big block and smaller ones round it ---- */
  function scree(ctx, o, B) {
    var r = o.r, rs = seeded(o, 59), k, ST = [{ x: (rs(1) - 0.5) * r * 0.2, y: (rs(2) - 0.5) * r * 0.2, r: r * 0.62, s: 0 }];
    var m = 4 + Math.floor(rs(3) * 3);
    for (k = 0; k < m; k++) {
      var a = (o.rot || 0) + k / m * 6.2832 + rs(10 + k) * 0.5, d = r * (0.52 + rs(20 + k) * 0.22);
      ST.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: r * (0.24 + rs(30 + k) * 0.14), s: k + 1 });
    }
    ST.sort(function (p, q) { return (p.y + p.r * 0.3) - (q.y + q.r * 0.3); });
    ST.forEach(function (st) {
      var pts = []; for (var i = 0; i < 9; i++) pts.push(0.84 + rs(100 + st.s * 9 + i) * 0.3);
      ctx.save(); ctx.translate(st.x, st.y); OX = st.x; OY = st.y;
      try { boulder(ctx, { r: st.r, rot: rs(40 + st.s) * 6.2832, d: (o.d || 0) + st.s * 13, x: (o.x || 0) + st.s * 7, pts: pts }, B, 'scree'); }
      finally { OX = OY = 0; ctx.restore(); }
    });
  }

  /* ---- a nunatak: a long ridge of rock along the run ----
     Drawn straight onto the hill every frame, as it always was (it is longer than the screen is
     tall). S: its cross-sections at fixed places down its length (so the faces stay put as the hill
     slides), each {k, y, cx, l, r} in the hill's units: its foot runs out l to the left and r to the
     right of cx, exactly the edge the run collides against (nunEdge), so what looks like clear ice
     is clear ice. Over each foot a shoulder either side and a crest, as high as the ridge is wide,
     off-centre and uneven; the faces lit by the sun, a few patches of snow on those that look up,
     its shadow long to the lower right. Snow drifts against it (the collar, props.js) rather than
     onto it: white down its middle read as a crack in the ice. */
  function nunatak(ctx, o, B, S) {
    if (!ON || S.length < 2) return false;
    SH = shOf(o); setInf(ctx);
    var rs = seeded(o, 81), i, j;
    var rock = col(B.rock, '#9aa6b2'), dark = col(B.rockDark, '#6f7b88');
    var lite = mix(rock, [255, 250, 235], 0.36), deep = mix(dark, [20, 26, 36], 0.55);
    var snow = col(B.cap, '#f4f9fc');
    var X = S.map(function (q) {
      var k = q.k, half = Math.max(q.l, q.r), h = half * (0.78 + rs(k) * 0.3);
      var crx = q.cx + (q.r - q.l) * 0.2 + (rs(100 + k) - 0.5) * half * 0.22;
      return [[q.cx - q.l, q.y, 0],
              [q.cx - q.l * (0.48 + rs(200 + k) * 0.12), q.y + (rs(300 + k) - 0.5) * 4, h * (0.56 + rs(400 + k) * 0.12)],
              [crx, q.y, h],
              [q.cx + q.r * (0.4 + rs(500 + k) * 0.12), q.y + (rs(600 + k) - 0.5) * 4, h * (0.5 + rs(700 + k) * 0.12)],
              [q.cx + q.r, q.y, 0]];
    });
    var n = X.length;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    /* its shadow: the left foot down, the crest's shadow (cast along the sun) back up */
    ctx.fillStyle = B.shadow || 'rgba(86,132,176,.26)'; ctx.beginPath();
    for (i = 0; i < n; i++) { var lf = X[i][0]; if (i) ctx.lineTo(lf[0], lf[1]); else ctx.moveTo(lf[0], lf[1]); }
    for (i = n - 1; i >= 0; i--) {
      var c = X[i][2], rf = X[i][4], sx = c[0] - c[2] * LX / LZ, sy = c[1] - c[2] * LY / LZ;
      ctx.lineTo(Math.max(sx, rf[0]), Math.max(sy, rf[1]));
    }
    ctx.closePath(); ctx.fill();
    /* the dark line round its foot, as the stones have */
    ctx.beginPath();
    for (i = 0; i < n; i++) { var a0 = P(X[i][0]); if (i) ctx.lineTo(a0[0], a0[1]); else ctx.moveTo(a0[0], a0[1]); }
    for (i = n - 1; i >= 0; i--) { var b0 = P(X[i][4]); ctx.lineTo(b0[0], b0[1]); }
    ctx.closePath(); ctx.strokeStyle = 'rgba(52,72,92,.4)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.lineWidth = 0.7;
    var idx = 0;
    function face(a, b, c) {
      var L = light(a, b, c), f = idx++;
      /* a dusting of snow on what looks up, never a patch of white (that read as a crack) */
      var lt = mix(lite, [255, 255, 255], (rs(800 + f) - 0.5) * 0.14), dk = deep;
      if (L.up > 0.72) { var dust = (L.up - 0.72) * 1.1 * (0.5 + rs(900 + f) * 0.5); lt = mix(lt, snow, dust); dk = mix(dk, snow, dust * 0.6); }
      tri(ctx, a, b, c, tone(dk, lt, Math.min(1, Math.pow(L.d, 1.25) * 1.15)));
    }
    /* far end first, so a nearer face lies over a farther one where the ridge bends */
    for (i = n - 2; i >= 0; i--) for (j = 0; j < 4; j++) {
      var A = X[i][j], Bq = X[i][j + 1], C = X[i + 1][j], D = X[i + 1][j + 1];
      face(A, Bq, D); face(A, D, C);
    }
    /* the crest catches the light */
    ctx.strokeStyle = 'rgba(255,250,236,.45)'; ctx.lineWidth = 1.1; ctx.beginPath();
    for (i = 0; i < n; i++) { var cq = P(X[i][2]); if (i) ctx.lineTo(cq[0], cq[1]); else ctx.moveTo(cq[0], cq[1]); }
    ctx.stroke();
    ctx.restore();
    return true;
  }

  /* ---- a snowdrift: a low heap of faces ----
     Deep, soft, wind-dumped snow (the owner, 21 Dec 2026: "nu are nici texturi nici efect de
     obiect"): a dome of soft faces over the patch he wades in (its foot the same round patch), a
     ring of lumps under a wobbling top, every face in the stretch's own snow colours, lit from the
     upper left; its shadow on the ice to the lower right as long as it is high; crystals that
     catch the light on its top. */
  function drift(ctx, x, y, o, B) {
    if (!ON) return false;
    var r = o.r, rs = seeded({ d: o.d, x: o.x, rot: (o.ph || 0) * 3.1 }, 91), k;
    SH = shOf(o); setInf(ctx);
    var S = col(B.snowA, '#eef6fb'), D = col(B.bankShade, '#9fb8cc');
    var lit = mix(S, [255, 255, 255], 0.8), deep = mix(S, D, 0.62);
    var h = r * (0.4 + rs(1) * 0.12), N = 16, RIM = [], R1 = [], R2 = [];
    for (k = 0; k < N; k++) {
      var a = k / N * 6.2832 + (rs(10 + k) - 0.5) * 0.18, rr = r * (0.88 + 0.12 * Math.sin(k * 2.1 + (o.ph || 0)));
      RIM.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.8, 0]);
      var a1 = a + 3.1416 / N, r1 = rr * (0.68 + rs(30 + k) * 0.12);
      R1.push([Math.cos(a1) * r1, Math.sin(a1) * r1 * 0.8, h * (0.5 + rs(50 + k) * 0.18)]);
      if (k % 2 === 0) { var r2 = rr * (0.34 + rs(70 + k) * 0.12); R2.push([Math.cos(a) * r2, Math.sin(a) * r2 * 0.8, h * (0.84 + rs(90 + k) * 0.12)]); }
    }
    var top = [(rs(2) - 0.5) * r * 0.16, (rs(3) - 0.5) * r * 0.12, h];
    ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round';
    trackOn(ctx);
    /* its shadow on the ice, along the sun: the outline round its foot and its raised points laid down */
    var gs = RIM.concat(R1, R2, [top]).map(function (p) { return [p[0] - p[2] * LX / LZ, p[1] - p[2] * LY / LZ]; }).concat(RIM.map(function (p) { return [p[0], p[1]]; }));
    var HS = hull(gs);
    [[1.06, 0.1], [1, 0.16]].forEach(function (L) {
      ctx.fillStyle = css(D).replace('rgb', 'rgba').replace(')', ',' + L[1] + ')'); ctx.beginPath();
      HS.forEach(function (q, i) { var qx = q[0] * L[0], qy = q[1] * L[0]; trackPt(qx, qy); if (i) ctx.lineTo(qx, qy); else ctx.moveTo(qx, qy); });
      ctx.closePath(); ctx.fill();
    });
    /* the seam where it sits on the ice */
    ctx.fillStyle = css(deep).replace('rgb', 'rgba').replace(')', ',.55)'); ctx.beginPath();
    RIM.forEach(function (p, i) { var q = P([p[0] * 1.03 + r * 0.02, p[1] * 1.03 + r * 0.03, 0]); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
    ctx.closePath(); ctx.fill();
    var idx = 0;
    function face(a, b, c) {
      var L = light(a, b, c), f = idx++;
      tri(ctx, a, b, c, tone(deep, mix(lit, S, rs(200 + f) * 0.2), Math.min(1, 0.32 + L.d * 0.85)));
    }
    for (k = 0; k < N; k++) {
      var k1 = (k + 1) % N;
      face(RIM[k], RIM[k1], R1[k]); face(RIM[k1], R1[k1], R1[k]);
    }
    var m2 = R2.length;
    for (k = 0; k < m2; k++) {
      var a_ = R1[(2 * k + N - 1) % N], b_ = R1[2 * k], c_ = R1[(2 * k + 1) % N], p_ = R2[k], q_ = R2[(k + 1) % m2];
      face(a_, b_, p_); face(b_, c_, q_); face(b_, q_, p_);
    }
    for (k = 0; k < m2; k++) face(R2[k], R2[(k + 1) % m2], top);
    /* lumps of powder heaped on it, and clods spilled at its foot: small heaps of six faces round a
       top, the far ones first */
    function hAt(px, py) { var dd = Math.sqrt(px * px + py * py / 0.64) / r; return h * Math.max(0, 1 - dd * dd) * 0.92; }
    var LU = [], nl = 4 + Math.floor(rs(4) * 3), q;
    for (k = 0; k < nl; k++) { var la = rs(400 + k) * 6.2832, lr = r * (0.18 + 0.42 * Math.sqrt(rs(420 + k))); LU.push([Math.cos(la) * lr, Math.sin(la) * lr * 0.8, r * (0.16 + rs(440 + k) * 0.1), 1]); }
    for (k = 0; k < 3; k++) { var ca = 0.6 + rs(460 + k) * 2.2, cr = r * (0.95 + rs(480 + k) * 0.12); LU.push([Math.cos(ca) * cr, Math.sin(ca) * cr * 0.8, r * (0.07 + rs(500 + k) * 0.05), 0]); }
    LU.sort(function (p, q2) { return p[1] - q2[1]; });
    for (q = 0; q < LU.length; q++) {
      var cx0 = LU[q][0], cy0 = LU[q][1], lr0 = LU[q][2], z0 = LU[q][3] ? hAt(cx0, cy0) : 0, LR = [], j;
      for (j = 0; j < 6; j++) { var aa = j / 6 * 6.2832 + rs(520 + q * 7 + j) * 0.5; LR.push([cx0 + Math.cos(aa) * lr0, cy0 + Math.sin(aa) * lr0 * 0.85, Math.max(0, z0 - lr0 * 0.15)]); }
      var tp = [cx0 + (rs(560 + q) - 0.5) * lr0 * 0.3, cy0 - lr0 * 0.1, z0 + lr0 * (0.75 + rs(580 + q) * 0.3)];
      for (j = 0; j < 6; j++) face(LR[j], LR[(j + 1) % 6], tp);
    }
    /* crystals that catch the light, on its top */
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    for (k = 0; k < 9; k++) {
      var ga = rs(300 + k) * 6.2832, gr = r * 0.55 * Math.sqrt(rs(320 + k)), gz = h * (1 - (gr / r) * 0.9);
      var g = P([Math.cos(ga) * gr, Math.sin(ga) * gr * 0.8, gz]), sz = 0.8 + rs(340 + k) * 1.2;
      ctx.beginPath(); ctx.arc(g[0], g[1], sz * 0.6, 0, 6.2832); ctx.fill();
      if (k % 3 === 0) { ctx.fillRect(g[0] - sz * 1.6, g[1] - 0.35, sz * 3.2, 0.7); ctx.fillRect(g[0] - 0.35, g[1] - sz * 1.6, 0.7, sz * 3.2); }
    }
    trackOff(ctx, r);
    ctx.restore();
    return true;
  }

  /* ---- a geyser's rift, its lips broken up into plates of ice ----
     The geyser stays a rift in the run's ice (the owner, 21 Dec 2026, after a cone and a fountain
     were "too much like a park fountain"): along both its edges the ice is pushed up into plates,
     each a thin slab of faces tilted up toward the rift, the run's own ice colours, a glint where
     a face looks at the sun, a little shadow under each. R: the rift's parts as props.js builds
     them (at(u, v), half, W). Drawn into the geyser's ground picture, which is not cut. */
  function geyser(ctx, R, r, B, o) {
    if (!ON) return false;
    SH = shOf(o); setInf(ctx);
    var rs = seeded(o, 97), I0 = col(B.iceTop, '#b6e2f7'), I1 = col(B.iceBot, '#8ccbec');
    var dark = mix(I1, [30, 82, 132], 0.42), lite = mix(I0, [255, 255, 255], 0.62), glint = [248, 254, 255];
    var pt = function (d) { return d > 0.82 ? css(mix(lite, glint, Math.min(1, (d - 0.82) * 4))) : tone(dark, lite, d); };
    var PL = [], i, k;
    /* a plate never lies over a rift: it sits on its own rift's lip (moved out until it clears that
       rift's real outline), and one that would cover another rift is left out */
    var NEAR = [[0, 0], [1.1, 0], [-1.1, 0], [0, 0.5], [0, -0.5]], WIDE = [[0, 0], [1.4, 0], [-1.4, 0], [0, 0.7], [0, -0.7], [1, 0.5], [-1, -0.5], [1, -0.5], [-1, 0.5]];
    function inPoly(x, y, Q) {
      var c = false;
      for (var a = 0, b = Q.length - 1; a < Q.length; b = a++) {
        var A = Q[a], Bp = Q[b];
        if ((A[1] > y) !== (Bp[1] > y) && x < (Bp[0] - A[0]) * (y - A[1]) / (Bp[1] - A[1]) + A[0]) c = !c;
      }
      return c;
    }
    function hits(x, y, sz, ang, q, wide) {   // its centre, its ends and its sides (or its widest corners) on part q's outline
      var ca = Math.cos(ang), sa = Math.sin(ang), F = wide ? WIDE : NEAR;
      for (var f = 0; f < F.length; f++) if (inPoly(x + F[f][0] * sz * ca - F[f][1] * sz * sa, y + F[f][0] * sz * sa + F[f][1] * sz * ca, R.parts[q].pts)) return true;
      return false;
    }
    R.parts.forEach(function (pp, pi) {
      var m = pi ? 2 : 4;
      for (var side = -1; side <= 1; side += 2) for (k = 0; k < m; k++) {
        var u = (-0.72 + 1.44 * (k + 0.5) / m + (rs(10 + pi * 20 + k + (side > 0 ? 9 : 0)) - 0.5) * 0.2) * pp.half;
        var taper = 1 - Math.abs(u) / pp.half * 0.5, sz = Math.max(4, r * (0.12 + rs(40 + pi * 20 + k) * 0.07) * taper);
        var ang = pp.ang + (rs(60 + pi * 20 + k) - 0.5) * 0.6, v = pp.W * 0.7 + sz * 0.6, c = pp.at(u, side * v), step;
        for (step = 0; step < 8 && hits(c[0], c[1], sz, ang, pi); step++) { v += sz * 0.3; c = pp.at(u, side * v); }
        var q = pp.at(u, side * v - side), clear = step < 8;           // q: a step toward the rift
        for (var o2 = 0; clear && o2 < R.parts.length; o2++) if (o2 !== pi && hits(c[0], c[1], sz, ang, o2, true)) clear = false;
        if (!clear) continue;
        PL.push({ c: c, sz: sz, tx: q[0] - c[0], ty: q[1] - c[1], ang: ang, s: pi * 40 + k + (side > 0 ? 20 : 0) });
      }
    });
    PL.sort(function (a, b) { return a.c[1] - b.c[1]; });   // the far ones first
    ctx.save(); ctx.lineJoin = 'round';
    PL.forEach(function (L) {
      /* a shard: four to six corners, none alike, longer along the rift than across */
      var n = 4 + Math.floor(rs(90 + L.s) * 3), BOT = [], TOP = [], th = L.sz * (0.28 + rs(80 + L.s) * 0.16), ca = Math.cos(L.ang), sa = Math.sin(L.ang);
      for (k = 0; k < n; k++) {
        var a = (k + (rs(100 + L.s * 5 + k) - 0.5) * 0.7) / n * 6.2832, rr = L.sz * (0.6 + rs(130 + L.s * 5 + k) * 0.6);
        var lx = Math.cos(a) * rr * 1.35, ly = Math.sin(a) * rr * 0.7, x = L.c[0] + lx * ca - ly * sa, y = L.c[1] + lx * sa + ly * ca;
        var toward = ((x - L.c[0]) * L.tx + (y - L.c[1]) * L.ty) / L.sz;             // +1 at the rift side
        BOT.push([x, y, 0]); TOP.push([x, y, th + L.sz * 0.6 * Math.max(0, (toward + 1) / 2)]);
      }
      ctx.fillStyle = 'rgba(' + Math.round(dark[0]) + ',' + Math.round(dark[1]) + ',' + Math.round(dark[2]) + ',.22)'; ctx.beginPath();
      BOT.forEach(function (p, j) { var sx = p[0] + th * 1.1, sy = p[1] + th * 1.4; if (j) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy); });
      ctx.closePath(); ctx.fill();
      var cen = [L.c[0], L.c[1], th * 0.5];
      block(ctx, BOT, TOP, cen, pt);
      /* the lit edge of its top, toward the sun */
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 0.8; ctx.beginPath();
      for (k = 0; k < n; k++) { var a0 = TOP[k], a1 = TOP[(k + 1) % n]; if ((a1[0] - a0[0]) * LY - (a1[1] - a0[1]) * LX < 0) continue; var p0 = P(a0), p1 = P(a1); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); }
      ctx.stroke();
    });
    ctx.restore();
    return true;
  }

  /* ---- a gate's hole: open water in a rim of broken ice ----
     The leaping fish's two holes (props.js drawGate). Seen from up the hill and a little above, the
     far side of the hole shows its wall, the ice as thick as it is, in its own blue; the water under
     it, dark in the middle; round the hole the ice pushed up into plates by the fish going in and
     out, each a thin slab tilted up toward the water, the run's ice colours, lit where a face looks
     at the sun, a little shadow under each, a crust of snow on the ring. Painted once for each hole
     (props.js gateRimPic); only the rings on the water, the splashes and the fish are drawn every
     frame. The hole's middle at 0,0, the water hr across and 0.6 hr deep. With no ctx: whether it
     is drawn at all. side: -1 the left hole, 1 the right. */
  function gateRim(ctx, hr, B, o, side) {
    if (!ON || OFF.gate) return false;
    if (!ctx) return true;
    SH = shOf(o); setInf(ctx); trackOn(ctx);
    var rs = seeded(o, side > 0 ? 131 : 113), I0 = col(B.iceTop, '#b6e2f7'), I1 = col(B.iceBot, '#8ccbec'), snow = col(B.cap, '#f4f9fc');
    /* the plates are the ring's own snow-crusted ice: white on top, their sides in the ice's blue
       shade, so the hole still reads at a glance as the white ring it always was */
    var sdark = mix(I1, [40, 96, 148], 0.38), slite = mix(snow, [255, 255, 255], 0.55), glint = [255, 255, 255];
    var pt = function (d, up) { var t = up > 0.8 ? Math.min(1, 0.55 + d * 0.6) : d * 0.85; return t > 0.9 ? css(mix(slite, glint, (t - 0.9) * 10)) : tone(sdark, slite, t); };
    var RY = 0.6, k, i;
    ctx.save(); ctx.lineJoin = 'round';
    /* the ring of ice and snow round the hole, ragged, a blue edge where it meets the run */
    var ring = [];
    for (k = 0; k < 14; k++) {
      var qa = k / 14 * 6.2832, qr = hr * (1.4 + 0.2 * rs(k));
      ring.push(P([Math.cos(qa) * qr, Math.sin(qa) * qr * 0.62, 0]));
    }
    ctx.fillStyle = css(mix(slite, [255, 255, 255], 0.3)); ctx.strokeStyle = 'rgba(70,120,160,.38)'; ctx.lineWidth = Math.max(0.7, hr * 0.08);
    ctx.beginPath(); ring.forEach(function (p, j) { if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.closePath(); ctx.fill(); ctx.stroke();
    /* the hole: its far wall, the ice's thickness, then the water below it */
    var wall = Math.max(1.2, hr * 0.3 * (SH / 0.85));
    var wg = ctx.createLinearGradient(0, -hr * RY, 0, -hr * RY + wall * 1.6);
    wg.addColorStop(0, css(mix(I0, [70, 140, 190], 0.3))); wg.addColorStop(0.6, css(mix(I1, [18, 60, 100], 0.5))); wg.addColorStop(1, '#0a2f4c');
    ctx.fillStyle = wg; ctx.beginPath(); ctx.ellipse(0, 0, hr, hr * RY, 0, 0, 6.2832); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, hr, hr * RY, 0, 0, 6.2832); ctx.clip();
    var wy = wall * 0.6, wa = ctx.createRadialGradient(0, wy, 1, 0, wy, hr);
    wa.addColorStop(0, '#062a44'); wa.addColorStop(0.7, '#0f557e'); wa.addColorStop(1, '#3a9cc4');
    ctx.fillStyle = wa; ctx.beginPath(); ctx.ellipse(0, wy, hr * 0.98, hr * RY - wall * 0.36, 0, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(170,225,250,.5)'; ctx.lineWidth = Math.max(0.6, hr * 0.06);   // where the wall meets the water
    ctx.beginPath(); ctx.ellipse(0, wy, hr * 0.98, hr * RY - wall * 0.36, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.restore();
    /* the near lip, lit where it looks up at the sun */
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(0.7, hr * 0.09);
    ctx.beginPath(); ctx.ellipse(0, 0, hr, hr * RY, 0, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
    /* the plates on the ring: a few shards of the crust broken by the fish, tilted up toward the
       water, longer along the ring than across it */
    var PL = [], m = 5 + Math.floor(rs(3) * 2), t0 = rs(4) * 6.2832;
    for (k = 0; k < m; k++) {
      var t = t0 + (k + (rs(10 + k) - 0.5) * 0.45) / m * 6.2832, rr0 = hr * (1.22 + rs(30 + k) * 0.12);
      var cx0 = Math.cos(t) * rr0, cy0 = Math.sin(t) * rr0 * 0.62, len = Math.sqrt(cx0 * cx0 + cy0 * cy0) || 1;
      PL.push({ c: [cx0, cy0], sz: hr * (0.3 + rs(50 + k) * 0.14), ang: Math.atan2(Math.cos(t) * 0.62, -Math.sin(t)) + (rs(70 + k) - 0.5) * 0.4,
                tx: -cx0 / len, ty: -cy0 / len, s: k });
    }
    PL.sort(function (a, b) { return a.c[1] - b.c[1]; });   // the far ones first
    PL.forEach(function (L) {
      var n = 4 + Math.floor(rs(90 + L.s) * 2), BOT = [], TOP = [], th = L.sz * (0.28 + rs(80 + L.s) * 0.12), ca = Math.cos(L.ang), sa = Math.sin(L.ang);
      for (k = 0; k < n; k++) {
        var a = (k + (rs(100 + L.s * 5 + k) - 0.5) * 0.6) / n * 6.2832, rr = L.sz * (0.7 + rs(130 + L.s * 5 + k) * 0.4);
        var lx = Math.cos(a) * rr * 1.25, ly = Math.sin(a) * rr * 0.55, x = L.c[0] + lx * ca - ly * sa, y = L.c[1] + lx * sa + ly * ca;
        var toward = ((x - L.c[0]) * L.tx + (y - L.c[1]) * L.ty) / L.sz;             // +1 at the water's side
        BOT.push([x, y, 0]); TOP.push([x, y, th + L.sz * 0.36 * Math.max(0, (toward + 1) / 2)]);
      }
      ctx.fillStyle = 'rgba(' + Math.round(sdark[0]) + ',' + Math.round(sdark[1]) + ',' + Math.round(sdark[2]) + ',.28)'; ctx.beginPath();
      BOT.forEach(function (p, j) { var sx = p[0] + th * 1.2, sy = p[1] + th * 1.4; trackPt(sx, sy); if (j) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy); });
      ctx.closePath(); ctx.fill();
      block(ctx, BOT, TOP, [L.c[0], L.c[1], th * 0.5], pt);
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(0.5, hr * 0.05); ctx.beginPath();
      for (k = 0; k < n; k++) { var a0 = TOP[k], a1 = TOP[(k + 1) % n]; if ((a1[0] - a0[0]) * LY - (a1[1] - a0[1]) * LX < 0) continue; var p0 = P(a0), p1 = P(a1); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); }
      ctx.stroke();
    });
    ctx.restore();
    trackOff(ctx, hr * 1.6);
    return true;
  }

  /* ---- a crevasse: the split clean through the run's ice ----
     Seen from up the hill and a little above, only its far wall shows: faces of glacier ice dropping
     from the far lip to the meltwater, turned away from the sun and so in its own blue shade, the
     faces that lean to the left catching some light, a season's layer between its rows. Along the
     far lip a cornice of snow overhangs the hole, lit on top, icicles hanging from it, now and then
     a drop falling from one and ringing out on the water; the water in the wall's shadow near it;
     the floes on it slabs of ice; a span of ice across it with its sun side lit, its shaded side
     dark, its shadow on the water and icicles under its edges. What stands still ('wall' under the water, 'shade',
     'lips' and 'span' over it) is painted once into two pictures that slide with the hill (props.js
     drawCrevasse, SYSTEMS 269): made again every frame, they took the OPPO from 59 to 35 fps with
     one on the screen (24 Dec 2026). Every frame only what moves: 'floes' (three fills each) and
     'drips'. G: top, bot,
     wTop (the water's line), lTop, rTop, lBot, rBot, rimT(x), rimB(x), t (frames), o, span
     ({x, h, k, mid, dy} or null). */
  function icicles(G, X, n, rs, f) {
    for (var i = 0; i < n; i++) for (var k = 0; k < 2; k++) {
      if (rs(400 + i * 3 + k) < 0.3) continue;
      var ix = X[i] + (X[i + 1] - X[i]) * (0.25 + k * 0.5 + (rs(420 + i * 3 + k) - 0.5) * 0.3);
      f(ix, G.rimT(ix) + 3.5, 4 + rs(440 + i * 3 + k) * 13, 1.6 + rs(460 + i * 3 + k) * 1.6, i, k);
    }
  }
  var CRV = { dark: [8, 30, 52], lite: [126, 192, 230], snow: [246, 251, 255], snowSh: [168, 204, 230], ice: [206, 238, 252], iceSh: [120, 182, 220] };
  function crevasse(ctx, part, G) {
    if (!ON || OFF.crevasse) return false;
    if (part === 'on') return true;                              // only asked whether it would draw
    SH = shOf(G.o); setInf(ctx);
    var rs = seeded(G.o, 61), i, k;
    var xa = G.lTop - 14, xb = G.rTop + 14, n = Math.max(8, Math.round((xb - xa) / 24));
    var X = [];
    for (i = 0; i <= n; i++) X.push(xa + (xb - xa) * i / n + (i && i < n ? (rs(10 + i) - 0.5) * 9 : 0));
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (part === 'wall') {
      /* three rows of points down the far wall: its lip, a ledge, its foot under the water */
      var R = [[], [], []];
      for (i = 0; i <= n; i++) {
        var y0 = G.rimT(X[i]), D = (G.wTop + 6 - y0) / SH;
        R[0].push([X[i], y0, 0]);
        /* the ledge pushed out or back, each a little: faces that lean out catch the sky and the sun */
        R[1].push([X[i] + (rs(30 + i) - 0.5) * 10, y0 + (i % 2 ? 1 : -1) * (5 + rs(50 + i) * 10), -D * (0.4 + rs(70 + i) * 0.16)]);
        R[2].push([X[i] + (rs(90 + i) - 0.5) * 10, y0 + (rs(110 + i) - 0.5) * 12, -D * 1.02]);
      }
      for (var r = 0; r < 2; r++) {
        var lay = r ? 0 : 0.1;                                   // the upper layer a season paler
        var paint = function (d, up) { return tone(mix(CRV.dark, CRV.lite, lay), CRV.lite, Math.min(1, 0.08 + d * 1.5 + Math.max(0, up) * 0.35)); };
        for (i = 0; i < n; i++) {
          var A = R[r][i], B2 = R[r][i + 1], C = R[r + 1][i], D2 = R[r + 1][i + 1];
          var cen = [(A[0] + B2[0]) / 2, A[1] - 40, (A[2] + C[2]) / 2];   // inside the ice, behind the wall
          fc(ctx, A, B2, D2, cen, paint); fc(ctx, A, D2, C, cen, paint);
        }
      }
      /* the layers between the rows, as the cut through a glacier shows its years */
      ctx.strokeStyle = 'rgba(170,225,250,.1)'; ctx.lineWidth = 1.2; ctx.beginPath();
      for (i = 0; i <= n; i++) { var q = P(R[1][i]); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
      ctx.stroke();
      /* meltwater running down it from the lip, a few bright threads */
      ctx.strokeStyle = 'rgba(196,238,255,.28)'; ctx.lineWidth = 1;
      for (i = 0; i < n; i += 3) {
        var tx = X[i] + (X[i + 1] - X[i]) * rs(140 + i), ty = G.rimT(tx) + 4, tl = (G.wTop - ty) * (0.5 + rs(160 + i) * 0.45);
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + (rs(180 + i) - 0.5) * 6, ty + tl * 0.5, tx + (rs(185 + i) - 0.5) * 4, ty + tl); ctx.stroke();
      }
    } else if (part === 'floes') {
      var ph = G.t * 0.035 + (G.o.d % 211) * 0.03;
      [0, 1, 2].forEach(function (fl) {
        var fx = ((fl * 331 + G.t * 0.22 + G.o.d * 2) % (G.W + 120)) - 60;
        var fy = G.wTop + 12 + ((fl * 71) % Math.max(8, G.bot - G.wTop - 22)) + Math.sin(fx / 70 + ph) * 2.5;
        var fr = 9 + (fl % 3) * 5, rot = Math.sin(G.t * 0.01 + fl) * 0.3, m = 5, TOP = [], th = 2.2 + fl * 0.6;
        for (k = 0; k < m; k++) {
          var a = rot + (k + (rs(200 + fl * 9 + k) - 0.5) * 0.5) / m * 6.2832, rr = fr * (0.7 + rs(220 + fl * 9 + k) * 0.45);
          TOP.push([fx + Math.cos(a) * rr * 1.2, fy + Math.sin(a) * rr * 0.45 - th]);
        }
        /* three fills a floe, drawn every frame: its shadow on the water, its edge in the water, its top */
        ctx.fillStyle = 'rgba(2,14,28,.35)'; ctx.beginPath();
        TOP.forEach(function (p, j) { if (j) ctx.lineTo(p[0] + 3, p[1] + th + 2.5); else ctx.moveTo(p[0] + 3, p[1] + th + 2.5); });
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = css(CRV.iceSh); ctx.beginPath();
        TOP.forEach(function (p, j) { if (j) ctx.lineTo(p[0], p[1] + th); else ctx.moveTo(p[0], p[1] + th); });
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = css(CRV.ice); ctx.beginPath();
        TOP.forEach(function (p, j) { if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
        ctx.closePath(); ctx.fill();
      });
    } else if (part === 'shade') {
      /* the far wall's shadow over the water near it */
      var sg = ctx.createLinearGradient(0, G.wTop, 0, G.wTop + (G.bot - G.wTop) * 0.6);
      sg.addColorStop(0, 'rgba(1,8,18,.5)'); sg.addColorStop(1, 'rgba(1,8,18,0)');
      ctx.fillStyle = sg; ctx.fillRect(xa - 40, G.wTop - 2, xb - xa + 80, (G.bot - G.wTop) * 0.6 + 2);
      if (G.span) {                                               // the span's, off to the lower right
        var S = G.span, off = (G.bot - G.wTop) * 0.55;
        ctx.fillStyle = 'rgba(1,8,18,.4)'; ctx.beginPath();
        ctx.moveTo(S.x - S.h * S.k, G.wTop); ctx.lineTo(S.x + S.h * S.k, G.wTop);
        ctx.lineTo(S.x + S.h + off, G.bot + 4); ctx.lineTo(S.x - S.h + off, G.bot + 4);
        ctx.closePath(); ctx.fill();
      }
    } else if (part === 'lips') {
      /* the cornice along the far lip: a front face in its own shade over the hole, a lit top */
      var F = [], T = [], Bk = [];
      for (i = 0; i <= n; i++) {
        var yl = G.rimT(X[i]), h = 3 + rs(300 + i) * 4;
        F.push([X[i], yl + 2.5 + rs(320 + i) * 2, 0]); T.push([X[i], yl + 1.5, h]); Bk.push([X[i], yl - 7 - rs(340 + i) * 3, h * 0.55]);
      }
      var snow = function (d, up) { return tone(CRV.snowSh, CRV.snow, Math.min(1, 0.35 + d * 0.9)); };
      for (i = 0; i < n; i++) {
        var cn = [(X[i] + X[i + 1]) / 2, G.rimT(X[i]) - 3, 0];
        fc(ctx, F[i], F[i + 1], T[i + 1], cn, snow); fc(ctx, F[i], T[i + 1], T[i], cn, snow);
        fc(ctx, T[i], T[i + 1], Bk[i + 1], cn, snow); fc(ctx, T[i], Bk[i + 1], Bk[i], cn, snow);
      }
      /* icicles from it (their drops: 'drips', every frame) */
      icicles(G, X, n, rs, function (ix, iy, len, w) {
        ctx.fillStyle = css(CRV.ice); ctx.beginPath(); ctx.moveTo(ix - w, iy); ctx.lineTo(ix, iy); ctx.lineTo(ix, iy + len); ctx.closePath(); ctx.fill();
        ctx.fillStyle = css(CRV.iceSh); ctx.beginPath(); ctx.moveTo(ix, iy); ctx.lineTo(ix + w, iy); ctx.lineTo(ix, iy + len); ctx.closePath(); ctx.fill();
      });
      /* the near lip: the run's ice ending in a clean white edge, a blue line of its thickness */
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath();
      for (i = 0; i <= 16; i++) { var xx = G.lBot + (G.rBot - G.lBot) * i / 16, yy = G.rimB(xx); if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(120,190,232,.55)'; ctx.lineWidth = 1.4; ctx.beginPath();
      for (i = 0; i <= 16; i++) { var x2 = G.lBot + (G.rBot - G.lBot) * i / 16, y2 = G.rimB(x2) - 2.6; if (i) ctx.lineTo(x2, y2); else ctx.moveTo(x2, y2); }
      ctx.stroke();
    } else if (part === 'drips') {
      /* now and then a drop falls from an icicle and rings out on the water */
      icicles(G, X, n, rs, function (ix, iy, len, w, i, k) {
        if ((i * 2 + k) % 5 !== 2) return;
        var per = 170 + rs(480 + i) * 90, u = ((G.t + rs(500 + i) * per) % per) / per, wy = G.wTop + 8 + ((i * 13) % Math.max(6, G.bot - G.wTop - 16));
        if (u < 0.35) {
          var dy = (u / 0.35) * (u / 0.35) * (wy - iy - len);
          ctx.fillStyle = 'rgba(226,247,255,.95)'; ctx.beginPath(); ctx.ellipse(ix, iy + len + dy, 1.1, 1.8, 0, 0, 6.2832); ctx.fill();
        } else if (u < 0.7) {
          var g2 = (u - 0.35) / 0.35;
          ctx.strokeStyle = 'rgba(200,236,255,' + (0.6 * (1 - g2)).toFixed(3) + ')'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(ix, wy, 2 + g2 * 9, (2 + g2 * 9) * 0.35, 0, 0, 6.2832); ctx.stroke();
        }
      });
    } else if (part === 'span') {
      /* the span's sides: its sun side lit, its shaded side dark, icicles under both */
      var S2 = G.span;
      function side(sg2, t) {   // the side's bow, from the far lip (t 0) to the near (t 1)
        var x0 = S2.x + sg2 * S2.h, y0 = G.rimT(x0), x3 = x0, y3 = G.rimB(x0), x1 = S2.x + sg2 * S2.h * S2.k, y1 = S2.mid - S2.dy, y2 = S2.mid + S2.dy, u = 1 - t;
        return [u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x1 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3];
      }
      [-1, 1].forEach(function (sg2) {
        var pts = []; for (k = 0; k <= 10; k++) pts.push(side(sg2, k / 10));
        for (k = 1; k < 10; k++) {                                 // icicles, out over the hole
          if (rs(600 + k + (sg2 > 0 ? 20 : 0)) < 0.35) continue;
          var p = pts[k], len2 = 3 + rs(640 + k + (sg2 > 0 ? 20 : 0)) * 7, ox = sg2 * 2.5;
          ctx.fillStyle = css(sg2 < 0 ? CRV.ice : CRV.iceSh); ctx.beginPath();
          ctx.moveTo(p[0] + ox - 1.6, p[1]); ctx.lineTo(p[0] + ox + 1.6, p[1]); ctx.lineTo(p[0] + ox, p[1] + len2); ctx.closePath(); ctx.fill();
        }
        if (sg2 > 0) {                                             // the shaded side: its edge dark, then a thin lit lip
          ctx.strokeStyle = 'rgba(14,44,72,.55)'; ctx.lineWidth = 3; ctx.beginPath();
          pts.forEach(function (q2, j) { if (j) ctx.lineTo(q2[0] + 1.5, q2[1] + 1); else ctx.moveTo(q2[0] + 1.5, q2[1] + 1); }); ctx.stroke();
        }
        ctx.strokeStyle = sg2 < 0 ? '#ffffff' : '#d4e9f6'; ctx.lineWidth = sg2 < 0 ? 4 : 3; ctx.beginPath();
        pts.forEach(function (q2, j) { if (j) ctx.lineTo(q2[0], q2[1]); else ctx.moveTo(q2[0], q2[1]); }); ctx.stroke();
      });
    }
    ctx.restore();
    return true;
  }

  /* ---- the snow bridge (27 Dec 2026, on since the owner's yes of 28 Dec 2026; SYSTEMS 278) ----
     Its back a hump of faces between the two mouths, each face one flat colour from the sun: the
     far slope catches the light, the slope down to the near mouth falls into shade, so it reads as
     a mound of snow (or ice, or stone) standing over the run instead of a band painted across it.
     The face of the overhang under the near lip is a wall of faces too, lit at its top and blue in
     its depth. Everything else of the bridge (the dark of the mouth, the run showing through, the
     cornice, the icicles, his light under it) stays as props.js paints it. Drawn into the bridge's
     picture, never every frame. G: { o, kind, B, near, far, X0, X1 } for 'roof', { o, kind, B,
     pts, FACE } for 'face' (pts: [x, y of the lip, share of the face's height]). */
  function brCols(kind, B) {
    if (kind === 'ice') return { dark: [62, 132, 186], lite: [230, 248, 255], fdark: [22, 66, 108], flite: [226, 246, 255] };
    if (kind === 'rock') { var r = col(B.rock, '#7d8794'); return { dark: mix(col(B.rockDark, '#4a525c'), [40, 56, 80], 0.15), lite: mix(r, [255, 255, 255], 0.3), fdark: mix(col(B.rockDark, '#4a525c'), [0, 0, 0], 0.35), flite: mix(r, [255, 255, 255], 0.35) }; }
    var s = col(B.snowA, '#eef5fa');
    return { dark: mix(s, [86, 122, 166], 0.34), lite: mix(s, [255, 255, 255], 0.55), fdark: [40, 64, 90], flite: [226, 241, 250] };
  }
  function bridge(ctx, part, G) {
    if (!ON || OFF.bridge) return false;
    if (part === 'on') return true;
    SH = shOf(G.o); setInf(ctx);
    var rs = seeded(G.o, 83), C = brCols(G.kind, G.B), i, j;
    if (part === 'roof') {
      var near = G.near, far = G.far, n = near.length - 1;
      var yAt = function (pts, x) { var u = (x - pts[0][0]) / (pts[n][0] - pts[0][0]) * n, k = Math.max(0, Math.min(n - 1, Math.floor(u))), f = u - k; return pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f; };
      var nc = Math.max(8, Math.round((G.X1 - G.X0) / 40)), NR = 6, V = [];
      for (j = 0; j <= NR; j++) {
        var v = j / NR, row = [];
        for (i = 0; i <= nc; i++) {
          var edge = i === 0 || i === nc, x = G.X0 + (G.X1 - G.X0) * i / nc + (edge ? 0 : (rs(i * 11 + j) - 0.5) * 22);
          var yf = yAt(far, x), yn = yAt(near, x), deep = yn - yf;
          var vv = j && j < NR ? Math.max(0.02, Math.min(0.98, v + (rs(300 + i * 7 + j) - 0.5) * 0.12)) : v;
          var hump = Math.min(70, deep * 0.3) * Math.pow(Math.sin(Math.PI * vv), 0.8) * (0.75 + 0.5 * rs(500 + i * 5 + j));
          row.push([x, yf + deep * vv, j && j < NR ? hump : 0]);
        }
        V.push(row);
      }
      var paint = function (d, up) { return tone(C.dark, C.lite, Math.min(1, 0.26 + d * 1.1 + Math.max(0, up - 0.9) * 0.6)); };
      for (j = 0; j < NR; j++) for (i = 0; i < nc; i++) {           // far first: the near slope over it
        var A = V[j][i], B2 = V[j][i + 1], Cc = V[j + 1][i], D = V[j + 1][i + 1];
        if ((i + j) % 2) { fc(ctx, A, B2, D, null, paint); fc(ctx, A, D, Cc, null, paint); }
        else { fc(ctx, A, B2, Cc, null, paint); fc(ctx, B2, D, Cc, null, paint); }
      }
      return true;
    }
    if (part === 'face') {
      var pts = G.pts, FACE = G.FACE, L = [[], [], []], HS = [0, 0.5, 1];
      for (i = 0; i < pts.length; i += 2) {
        var p = pts[i], lean = i && i < pts.length - 1;
        for (var r = 0; r < 3; r++)
          L[r].push([p[0] + (lean && r ? (rs(700 + i * 3 + r) - 0.5) * 10 : 0), p[1] + (lean && r === 1 ? (rs(800 + i) - 0.5) * 10 : 0), -FACE * p[2] * HS[r] / SH]);
      }
      for (r = 0; r < 2; r++) {
        var hr = r;
        var wp = function (d, up) { return tone(C.fdark, C.flite, Math.max(0, Math.min(1, 0.9 - hr * 0.42 + d * 0.9 + up * 0.25))); };
        for (i = 0; i < L[r].length - 1; i++) {
          var a = L[r][i], b = L[r][i + 1], c = L[r + 1][i], d = L[r + 1][i + 1];
          var cen = [(a[0] + b[0]) / 2, a[1] - 30, (a[2] + c[2]) / 2];
          fc(ctx, a, b, d, cen, wp); fc(ctx, a, d, c, cen, wp);
        }
      }
      return true;
    }
    return false;
  }
  var STONES = {
    ice:    { draw: iceBlock, sh: [1, 0.8, 'rgba(26,88,150,.24)'] },
    crate:  { draw: crate, sh: [0.9, 0.8, 'rgba(40,64,96,.28)'] },
    barrel: { draw: barrel, sh: [0.8, 0.75, 'rgba(40,64,96,.28)'] },
    anchor: { draw: anchor, sh: [0.85, 0.6, 'rgba(30,70,110,.24)'] },
    scree:  { draw: scree, sh: [1, 0.85, null] }
  };
  var BERG = { rock: '#9ccbe6', rockDark: '#3f7fae', cap: '#f6fcff' };

  function tree(ctx, x, y, o, B, bare, look, G) {
    if (!ON || OFF.tree) return false;
    var kind = B.flora || look, fir = kind === 'pine' || kind === 'charred' || kind === 'ghost', K = KINDS[kind];
    if (!fir && kind !== 'bush' && !K) return false;
    var r = o.r;
    SH = shOf(o, fir); setInf(ctx);
    ctx.save(); ctx.translate(x, y);
    ctx.lineWidth = 0.7; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (!bare || bare === 'shadow') {
      if (K) G.castShadow(r * K.sh[0], r * K.sh[1], K.sh[2]);
      else G.castShadow(r, r * (kind === 'bush' ? 1.0 : 1.9), 'rgba(66,104,144,.24)');
    }
    trackOn(ctx);
    if (K) K.draw(ctx, o, B, kind); else if (kind === 'bush') bush(ctx, o, B); else conifer(ctx, o, B, kind);
    trackOff(ctx, r);
    ctx.restore();
    return true;
  };
  function rock(ctx, x, y, o, B, bare, look, G) {
    if (!ON || OFF.rock) return false;
    var K = STONES[look];
    if (!K && !/^(stone|moss|split|banded|lava|berg)$/.test(look)) return false;
    var oo = o;
    if (!K && !o.pts) { var rs = seeded(o, 61), pts = []; for (var i = 0; i < 9; i++) pts.push(0.86 + rs(i) * 0.26); oo = { r: o.r, rot: o.rot, d: o.d, x: o.x, pts: pts }; }
    SH = shOf(o); setInf(ctx);
    ctx.save(); ctx.translate(x, y);
    ctx.lineWidth = 0.7; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (!bare || bare === 'shadow') {
      if (K) G.castShadow(o.r * K.sh[0], o.r * K.sh[1], K.sh[2] || B.shadow || 'rgba(86,132,176,.26)');
      else G.castShadow(o.r, look === 'berg' ? o.r * 1.15 : G.rsh, look === 'berg' ? 'rgba(30,80,130,.26)' : B.shadow || 'rgba(86,132,176,.26)');
    }
    trackOn(ctx);
    if (K) K.draw(ctx, o, B); else boulder(ctx, oo, look === 'berg' ? BERG : B, look);
    trackOff(ctx, o.r);
    ctx.restore();
    return true;
  };
  /* the things that hover over the ice (the fish, the bubbles, the finds, the gifts...): lifted by
     their height at the same tilt as the rest, their shadow on the ice where they are (and where
     they are caught: the catching is not moved) */
  var LIFT = { fish: 26, gold: 30, bubble: 28, find: 26, gift: 24, clock: 28, rush: 28, chill: 26, twin: 26, call: 26 };
  var SIZE = { fish: 20, gold: 26, bubble: 21, find: 21, gift: 18, clock: 22, rush: 22, chill: 21, twin: 21, call: 21 };
  function lift(ctx, o, x, y, t) {
    if (!ON || OFF.lift || o.got || o.leap) return 0;
    if (o.t === 'roll') {                            // the rolling boulder: a ball, its middle as high as it is round
      var rr = o.r || 20, ru = rr * 0.75 * shOf(o);
      ctx.fillStyle = 'rgba(16,40,72,.22)';
      ctx.beginPath(); ctx.ellipse(x + rr * 0.2, y + rr * 0.15, rr * 0.9, rr * 0.6, 0.5, 0, 6.2832); ctx.fill();
      return ru;
    }
    if (!LIFT[o.t]) return 0;
    var h = LIFT[o.t] * (1 + 0.12 * Math.sin((t || 0) * 0.07 + (o.ph || 0))), up = h * shOf(o), s = SIZE[o.t];
    ctx.fillStyle = 'rgba(30,60,100,.2)';
    ctx.beginPath(); ctx.ellipse(x + h * 0.3, y + h * 0.2, s * 0.7, s * 0.45, 0.6, 0, 6.2832); ctx.fill();
    return up;
  };

  /* ---- a ramp, seen at its tilt: its foot on the ice, its lip up in the air at the far end, the
     slope between facing the rider. A drift of snow (swell), pale planks laid up it (kicker), or a
     dark deck of boards across it (deck). Where it sends him up is where it always was. ---- */
  function ramp(ctx, o, B, kind) {
    var hw = o.w / 2, TOP = -48 * 0.62, BOT = 48 * 0.5, H = 26, u = Math.max(0.3, Math.min(1, hw / 50)), rs = seeded(o, 71), i, j;
    var LW = hw * 0.72, FW = kind === 'swell' ? hw * 1.15 : hw * 1.02;
    var R = kind === 'deck' ? 9 : kind === 'swell' ? 10 : 6, C = kind === 'kicker' ? 7 : kind === 'swell' ? 10 : 4, G = [];                                       // a grid over the slope: rows foot to lip, columns across
    for (i = 0; i <= R; i++) {
      var t = i / R, y = BOT + (TOP - BOT) * t, half = FW + (LW - FW) * t, row = [];
      var zr = kind === 'swell' ? H * (1 - Math.pow(1 - t, 1.7)) : H * t;
      for (j = 0; j <= C; j++) {
        var s = j / C * 2 - 1, x = s * half, z = zr;
        if (kind === 'swell') { z = zr * Math.pow(Math.max(0, 1 - s * s), 0.3); x *= 1 + (1 - t) * 0.12;
          if (j === 0 || j === C) x += (rs(500 + i) - 0.4) * 5 * u * (j ? 1 : -1); else z += (rs(520 + i * 11 + j) - 0.5) * 0.8 * u * Math.sin(Math.PI * t); }
        row.push([x, y, Math.max(0, z)]);
      }
      G.push(row);
    }
    /* its shadow on the ice, off to the lower right, long as the sun is low: the ramp's own ground and
       its lip and sides cast down along the sun (the owner, 23 Dec 2026: "mai multe umbre sa se vada ca
       e 3D"), a dark core and a soft fringe; then a contact shade all round its foot */
    var cast = function (p, k) { return [p[0] + p[2] * 1.15 * k, p[1] + p[2] * 1.5 * k]; };
    function shadowAt(k, al) {
      var pts = [[-FW, BOT], [FW, BOT], [LW, TOP], [-LW, TOP]];
      for (var jj = 0; jj <= C; jj += Math.max(1, Math.floor(C / 4))) pts.push(cast(G[R][jj], k));
      for (var ii = 0; ii <= R; ii += 2) { pts.push(cast(G[ii][C], k)); if (kind !== 'swell') pts.push([G[ii][C][0] + G[ii][C][2] * 0.6, G[ii][C][1]], [G[ii][0][0] - G[ii][0][2] * 0.6, G[ii][0][1]]); }
      var HP = hull(pts.map(function (p) { return P([p[0], p[1], 0]); }));
      ctx.fillStyle = 'rgba(30,62,104,' + al + ')'; ctx.beginPath();
      HP.forEach(function (q, kk) { if (kk) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fill();
    }
    shadowAt(1.25, 0.1); shadowAt(1, 0.16); shadowAt(0.7, 0.16);
    var SW = kind === 'swell' ? 0 : H * 0.6, FOOT = [[-FW, BOT, 0], [FW, BOT, 0], [LW + SW, TOP, 0], [-LW - SW, TOP, 0], [-FW, BOT, 0]];
    line(ctx, FOOT, 'rgba(20,44,76,.28)', Math.max(2, 5 * u));
    /* each plank (kicker: the columns) or board (deck: the rows) its own tone of the wood */
    function plank(dk, lt, salt) { var jit = 0.86 + rs(salt) * 0.28, wv = (rs(salt + 50) - 0.5) * 0.16;
      return function (d) { return tone(mix(dk, [0, 0, 0], 0.1 - wv), mix(lt, [255, 240, 210], wv), Math.min(1, d * jit)); }; }
    var PAINT = [];
    for (i = 0; i < R; i++) { PAINT.push([]); for (j = 0; j < C; j++) {
      /* darker toward its foot, where the light reaches it least */
      var ao = 0.62 + 0.38 * Math.pow((i + 0.5) / R, 0.7);
      if (kind === 'swell') PAINT[i].push((function (ao) { return function (d) { return tone(hex('#a9c5de'), hex('#ffffff'), Math.min(1, (0.38 + 0.72 * Math.pow(d * 1.3, 1.1)) * (0.86 + 0.14 * ao))); }; })(ao));
      else if (kind === 'kicker') PAINT[i].push((function (f, ao) { return function (d) { return f(d * ao); }; })(plank(hex('#5e4a36'), hex('#e6d2b0'), 200 + j), ao));
      else PAINT[i].push((function (f, ao) { return function (d) { return f(d * ao); }; })(plank(hex('#1a120b'), hex('#8a684c'), 300 + i), ao));
    } }
    var side = kind === 'swell' ? null : (kind === 'kicker' ? paintOf(hex('#3a2a1c'), hex('#9a7a58'), null) : paintOf(hex('#160f0a'), hex('#4a382a'), null));
    var cen = [0, (TOP + BOT) / 2, H * 0.3];
    if (side) {                                                      // its sides, down to the ice
      /* its sides lean out to the ice, so the one toward the sun is lit and the other in shade */
      [0, C].forEach(function (jj) {
        var sg = jj ? 1 : -1;
        for (i = 0; i < R; i++) {
          var a = G[i][jj], b = G[i + 1][jj], ag = [a[0] + sg * a[2] * 0.6, a[1], 0], bg = [b[0] + sg * b[2] * 0.6, b[1], 0];
          fc(ctx, a, b, bg, cen, side); fc(ctx, a, bg, ag, cen, side);
        }
      });
    }
    for (i = 0; i < R; i++) for (j = 0; j < C; j++) {               // the slope
      var p00 = G[i][j], p01 = G[i][j + 1], p10 = G[i + 1][j], p11 = G[i + 1][j + 1];
      fc(ctx, p00, p01, p11, null, PAINT[i][j]); fc(ctx, p00, p11, p10, null, PAINT[i][j]);
    }
    if (side) {                                                      // a beam along each side, raised a little
      var beamP = kind === 'kicker' ? paintOf(hex('#3a2a1c'), hex('#a8865e'), null) : paintOf(hex('#120c08'), hex('#5a4434'), null);
      /* the left beam's shadow on the planks beside it, off to the right, as the sun is */
      var BS = []; for (i = 0; i <= R; i++) { var bp = G[i][0], bq = G[i][1]; BS.push(add(bp, [bq[0] - bp[0], bq[1] - bp[1], bq[2] - bp[2]], kind === 'kicker' ? 0.35 : 0.1)); }
      line(ctx, BS, 'rgba(10,6,2,.3)', Math.max(1.5, 4 * u));
      [0, C].forEach(function (jj) { post(ctx, G[0][jj], add(G[R][jj], [0, 0, 1], 2 * u), 3.2 * u, 3.2 * u, 4, 0.78, beamP); });
    }
    function along(tt, ss) {                                          // a point on the slope: tt up it, ss across (-1..1)
      var fi = tt * R, i0 = Math.min(R - 1, Math.floor(fi)), f = fi - i0, fj = (ss + 1) / 2 * C, j0 = Math.min(C - 1, Math.floor(fj)), g = fj - j0;
      var a = G[i0][j0], b = G[i0][j0 + 1], c = G[i0 + 1][j0], d = G[i0 + 1][j0 + 1];
      return [0, 1, 2].map(function (k) { return (a[k] * (1 - g) + b[k] * g) * (1 - f) + (c[k] * (1 - g) + d[k] * g) * f; });
    }
    var k2;
    if (kind === 'kicker') {                                          // the gaps between the planks, up the slope
      for (k2 = 1; k2 < 7; k2++) { var ss = k2 / 7 * 2 - 1, L2 = []; for (i = 0; i <= 8; i++) L2.push(along(i / 8, ss)); line(ctx, L2, 'rgba(70,50,32,.7)', Math.max(0.8, 1.4 * u)); }
      for (k2 = 0; k2 < 5; k2++) { var nt = 0.15 + rs(40 + k2) * 0.7, ns = (rs(50 + k2) * 2 - 1) * 0.8, np = P(along(nt, ns)); ctx.fillStyle = 'rgba(60,44,30,.8)'; ctx.beginPath(); ctx.arc(np[0], np[1], Math.max(0.6, 1.1 * u), 0, 6.2832); ctx.fill(); }
    } else if (kind === 'deck') {                                     // the boards, across
      var NB = 9;
      for (k2 = 1; k2 < NB; k2++) { var bt = k2 / NB; line(ctx, [along(bt, -1), along(bt, 1)], 'rgba(10,6,4,.75)', Math.max(0.8, 1.5 * u)); }
      for (k2 = 0; k2 < NB; k2++) if (rs(60 + k2) < 0.5) { var bt2 = (k2 + 0.5) / NB, x0 = -0.6 + rs(70 + k2) * 0.6; line(ctx, [along(bt2, x0), along(bt2, x0 + 0.5)], 'rgba(245,250,253,.85)', Math.max(1, 2.4 * u)); }
    } else {
      /* the drift (the owner, 23 Dec 2026: "mai multe detalii de zapada"): the grain of the snow,
         ridges the wind left across it (a lit crest, its blue shade under), lumps lying on it,
         clods spilled at its foot, glints */
      var GR = new PATH(), GW = new PATH();
      for (k2 = 0; k2 < 70; k2++) {
        var gp = P(along(rs(600 + k2) * 0.95, (rs(700 + k2) * 2 - 1) * 0.85)), gs = Math.max(0.4, (0.5 + rs(800 + k2)) * 0.6 * u);
        var pth = rs(900 + k2) < 0.55 ? GR : GW; pth.moveTo(gp[0] + gs, gp[1]); pth.arc(gp[0], gp[1], gs, 0, 6.2832);
      }
      ctx.fillStyle = 'rgba(120,155,195,.28)'; ctx.fill(GR); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(GW);
      for (k2 = 0; k2 < 8; k2++) {                    // short ridges here and there, each its own curve
        var wt = 0.1 + k2 * 0.105 + rs(80 + k2) * 0.04, wc = (k2 % 2 ? 0.25 : -0.25) + (rs(85 + k2) - 0.5) * 0.4, wl = 0.2 + rs(87 + k2) * 0.3, Wc = [], Ws = [];
        for (j = 0; j <= 8; j++) { var ws = wc - wl + 2 * wl * j / 8, wv = wt + Math.sin(j * 0.9 + k2 * 1.7) * 0.02 + Math.sin(Math.PI * j / 8) * 0.03;
          Wc.push(along(wv, ws)); Ws.push(along(wv - 0.022, ws)); }
        line(ctx, Ws, 'rgba(110,150,195,.33)', Math.max(1, 2.8 * u));
        line(ctx, Wc, 'rgba(255,255,255,.8)', Math.max(0.7, 1.1 * u));
      }
      for (k2 = 0; k2 < 5; k2++) lump(add(along(0.1 + rs(130 + k2) * 0.75, (rs(140 + k2) * 2 - 1) * 0.7), [0, 0, 1], 1.2 * u), (2.6 + rs(150 + k2) * 2.4) * u, (1.3 + rs(160 + k2) * 1.1) * u);
      for (k2 = 0; k2 < 8; k2++) { var cx2 = (rs(170 + k2) * 2 - 1) * FW * 1.1, cy2 = BOT + 3 + rs(180 + k2) * 7; lump([cx2, cy2, 0], (2 + rs(190 + k2) * 3) * u, (1 + rs(195 + k2) * 1.4) * u); }
      ctx.fillStyle = 'rgba(255,255,255,1)';
      for (k2 = 0; k2 < 16; k2++) { var sp = P(along(rs(100 + k2) * 0.95, (rs(110 + k2) * 2 - 1) * 0.85)), sr = Math.max(0.6, (0.7 + rs(115 + k2) * 0.8) * u);
        ctx.beginPath(); ctx.moveTo(sp[0] - sr * 2, sp[1]); ctx.lineTo(sp[0] + sr * 2, sp[1]); ctx.moveTo(sp[0], sp[1] - sr * 2); ctx.lineTo(sp[0], sp[1] + sr * 2);
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(0.5, 0.5 * u); ctx.stroke(); ctx.beginPath(); ctx.arc(sp[0], sp[1], sr * 0.6, 0, 6.2832); ctx.fill(); }
      ctx.lineWidth = 0.7;
    }
    /* heaps of snow by its foot, and one on the slope (not on the drift) */
    function lump(p, rx, ry) {
      var q = P(p); ctx.fillStyle = 'rgba(80,120,160,.3)'; ctx.beginPath(); ctx.ellipse(q[0] + rx * 0.15, q[1] + ry * 0.4, rx, ry, 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#f4f9fd'; ctx.beginPath(); ctx.ellipse(q[0], q[1], rx, ry, 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(q[0] - rx * 0.2, q[1] - ry * 0.3, rx * 0.55, ry * 0.45, 0, 0, 6.2832); ctx.fill();
    }
    lump([-FW * 1.05, BOT + 5, 0], 10 * u, 4.5 * u); lump([FW * 1.08, BOT + 3, 0], 7 * u, 3.4 * u);
    if (kind !== 'swell') lump(along(0.35 + rs(120) * 0.3, (rs(121) - 0.5) * 1.2), 5 * u, 2.4 * u);
    /* the lip: its edge, and snow along it */
    var LIP = []; for (j = 0; j <= C; j++) LIP.push(G[R][j]);
    if (kind === 'swell') {                                           // a cornice of snow: blue shade under its curl
      line(ctx, LIP.map(function (p) { return [p[0], p[1] + 2.5 * u, p[2] - 3 * u]; }), 'rgba(110,150,195,.45)', Math.max(1.5, 4 * u));
    } else {
      line(ctx, LIP.map(function (p, jj) { return along(1 - 0.06, jj / C * 2 - 1); }), 'rgba(10,6,2,.32)', Math.max(1.5, 4 * u));   // shade under the lip's board
      line(ctx, LIP, 'rgba(15,10,8,.75)', Math.max(1, 2 * u));
    }
    var cor = kind === 'swell' ? 2.2 : 1, NL = kind === 'swell' ? 16 : 10;
    ctx.fillStyle = '#f6fafd'; ctx.beginPath();
    var lp0 = P(LIP[0]); ctx.moveTo(lp0[0], lp0[1]);
    for (j = 0; j <= NL; j++) { var q = P(along(1, j / NL * 2 - 1)); ctx.lineTo(q[0], q[1] - (1.5 + rs(90 + j) * 2.5) * u * cor); }
    var lp1 = P(LIP[C]); ctx.lineTo(lp1[0], lp1[1]);
    if (kind === 'swell') for (j = NL; j >= 0; j--) { var q2 = P(along(0.94, j / NL * 2 - 1)); ctx.lineTo(q2[0], q2[1] + (0.5 + rs(130 + j) * 1.5) * u); }
    ctx.closePath(); ctx.fill();
    if (kind === 'swell') {                                           // the cornice's lit top and the curl's shade under it
      var CT = []; for (j = 0; j <= NL; j++) { var q3 = P(along(1, j / NL * 2 - 1)); CT.push([q3[0], q3[1] - (1.5 + rs(90 + j) * 2.5) * u * cor]); }
      ctx.strokeStyle = 'rgba(255,255,255,1)'; ctx.lineWidth = Math.max(1, 1.6 * u); ctx.beginPath(); CT.forEach(function (q, k) { if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke();
      ctx.lineWidth = 0.7;
    }
  }
  function rampHook(ctx, x, y, o, B, kind) {
    if (!ON) return false;
    SH = RAND ? 0.5 : SH0; setInf(ctx);                         // every ramp at 0.5 (the owner, 23 Dec 2026)
    ctx.save(); ctx.translate(x, y); ctx.lineWidth = 0.7; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ramp(ctx, o, B, kind);
    ctx.restore();
    return true;
  };
  /* the gate's leaping fish: the arc as high as its tilt shows it (the steepest tilt is how it was drawn) */
  function gateK(o) { return ON ? shOf(o) / 0.85 : 1; }

  /* ---- the hill in perspective (the owner, 23 Dec 2026: "schimba si perspectiva partiei sa se
     combine cu 0.50 pana la 0.85 la obstacole, schimbarile sa nu fie foarte radicale", then "hai sa
     vedem cum va fi cu 7%"): the far end of the hill (up the screen) a little narrower and shorter,
     the near end a little wider and taller, the middle about as it was. The canvas is leaned back
     by the browser itself, a CSS matrix3d, done when the page goes on the screen anyway, so it costs
     nothing a frame; the hill is painted 7% wider into it (perspW, game.js) so the far end's sides
     are truly painted; the readouts go on a straight layer of their own (hud). Drawn instead as 96
     bands of the screen copied and drawn back every frame, it cost the OPPO 7.5 fps (42 against 49.6
     with the low-poly things alone, 23 Dec 2026). If freezes ever turn up in it, the next step is
     the perspective computed in the drawing itself (TODO.md). ---- */
  var PK = 0.07, CSSKEY = '';
  function perspW() { return ON && PK ? 1 + PK : 1; }
  function persp(ctx) {
    var cv = ctx && ctx.canvas;
    if (!cv || !cv.style || typeof window === 'undefined') return;
    var W = window.innerWidth || 1, H = window.innerHeight || 1, key = W + 'x' + H + ':' + (ON && PK ? PK : 0);
    if (key === CSSKEY) return;
    CSSKEY = key;
    if (!ON || !PK) { cv.style.transform = ''; return; }
    /* a point (x, y) of the canvas goes to X = (x - cx g y) / (1 - g y), Y = (y / (1 + e)) / (1 - g y):
       the top row stays the screen's width, the bottom row (1 + e) wider (its ends past the screen,
       which #stage clips), the bottom row stays at the bottom */
    var e = (1 + PK) / (1 - PK) - 1, g = e / (H * (1 + e)), cx = W / 2;
    cv.style.transformOrigin = '0 0';
    cv.style.transform = 'matrix3d(1,0,0,0,' + (-cx * g) + ',' + (1 / (1 + e)) + ',0,' + (-g) + ',0,0,1,0,0,0,0,1)';
  }
  var HUDC = null, HUDX = null;
  function hud(show) {
    if (!(ON && PK) || !show || typeof document === 'undefined') { if (HUDC && HUDC.style.display !== 'none') HUDC.style.display = 'none'; return null; }
    var cv = document.getElementById('game');
    if (!cv || !cv.parentNode) return null;
    if (!HUDC) {
      HUDC = document.createElement('canvas'); HUDC.setAttribute('aria-hidden', 'true');
      HUDC.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;display:block';
      cv.parentNode.insertBefore(HUDC, cv.nextSibling);      // under the light (#light), as the readouts were
      HUDX = HUDC.getContext('2d');
    }
    /* only the top of the screen: every readout is there (the score, the pills, the power-ups down
       the right, a stretch's name at a fifth of the height); a layer is a pass of its own to put on
       the screen, so no taller than it needs */
    var cw = window.innerWidth || 1, ch = window.innerHeight || 1, hc = Math.min(ch, Math.max(300, Math.round(ch * 0.4)));
    var pw = cv.width, ph = Math.round(cv.height * hc / ch);
    if (HUDC.width !== pw || HUDC.height !== ph) { HUDC.width = pw; HUDC.height = ph; HUDC.style.width = cw + 'px'; HUDC.style.height = hc + 'px'; }
    else { HUDX.setTransform(1, 0, 0, 1, 0, 0); HUDX.globalAlpha = 1; HUDX.clearRect(0, 0, pw, ph); }
    if (HUDC.style.display === 'none') HUDC.style.display = 'block';
    return HUDX;
  }
  /* how much higher than its footprint a thing's picture must reach, for the game's picture box */
  function up(o, kind) {
    if (!ON || (OFF.tree && OFF.rock)) return 0;
    var fir = kind === true || kind === 'pine' || kind === 'charred' || kind === 'ghost', K = KINDS[kind];
    return o.r * (K ? K.tall * 1.25 : 3.2) * shOf(o, fir);
  }
  var CROP = true;
  return {
    tree: tree, rock: rock, ramp: rampHook, nunatak: nunatak, drift: drift, geyser: geyser, crevasse: crevasse, bridge: bridge, lift: lift, gateK: gateK, gateRim: gateRim, up: up,
    perspW: perspW, persp: persp, hud: hud, tiltOf: shOf,
    crop: function () { return CROP; },
    inkSink: function (f) { INKADD = f; },             // props.js: where a picture's drawn part is told
    /* for the tests and for measuring on a phone: 'on', 'persp' (0 for none), 'crop', 'tree', 'rock',
       'lift', 'tilt' (one tilt for everything; null for each its own) */
    set: function (k, v) {
      if (k === 'crop') CROP = !!v; else if (k === 'on') ON = !!v; else if (k === 'persp') PK = +v || 0;
      else if (k === 'tilt') { RAND = v == null; if (v != null) SH = SH0 = +v; }
      else OFF[k] = !v;
      CSSKEY = '';
    }
  };
})();
