/* ===========================================================
   coats.js — fur, feathers, skin and scales on a creature's picture
   -----------------------------------------------------------
   The owner, 23 Dec 2026 ("hai sa le facem pe toate cu texturi noi,
   deasemenea si avatarele"), after the experiments on exp-grafica: every
   creature's pictures off the hill get a coat. The painters draw a creature
   in smooth tones; over the finished picture, and only where its coat is,
   this lays:
     fur      short hairs flowing away from the head: light ones on a dark
              coat, dark ones on a light coat, some of both on any
     feather  small overlapping scallops in rows round the head, each open
              toward it
     skin     a fine mottle, and a wet streak of light along the back
     scale    the feathers' rows, smaller and harder (the dragon)
   "Where its coat is" = the pixels near the creature's own three coat tones
   (S.body, or its skin's), so its eyes, beak, nose, feet, trim and whatever
   it wears stay as they were drawn. Nothing is loaded: the hairs are drawn
   here, once per picture, and the picture is kept by whoever made it (the
   Market's pictures, the portraits, the comic's pictures).
   Not on the hill: there the animal is redrawn every frame, and the OPPO
   is already slowest at drawing the player (SYSTEMS 173, 215). That waits for a
   measurement on the phone.

   COATS.lay(cv, body, o) coats the picture on canvas cv. body: the three
   coat tones; o.kind: 'fur' | 'feather' | 'skin' | 'scale' (COATS.kindOf);
   o.head: [x, y], the head in the canvas's pixels (the hairs flow away from
   it); o.u: how many pixels one painter's unit is; o.ang: the way the body
   points (0 = head up), for the skin's streak; o.front: a face seen from the
   front (no streak); o.seed: any string, the same hairs every time.
   =========================================================== */
var COATS = (function () {
  'use strict';
  var KIND = {
    penguin: 'feather', owl: 'feather', raven: 'feather',
    seal: 'skin', walrus: 'skin', orca: 'skin', dragon: 'scale',
    lemming: 'fur', reindeer: 'fur', hare: 'fur', leopard: 'fur', husky: 'fur', wolverine: 'fur',
    monkey: 'fur', bear: 'fur', mammoth: 'fur', fox: 'fur', pika: 'fur'
  };
  var BY_ID = { otter: 'fur' };            // a seal's shape, an otter's coat
  function kindOf(S) { return S ? (BY_ID[S.id] || KIND[S.shape] || null) : null; }

  function rgb(h) {
    if (typeof h !== 'string' || h.charAt(0) !== '#' || h.length !== 7) return null;
    var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  /* how far colour p is from the line a-b in RGB, a little past either end
     (a highlight lighter than the lightest tone, a shade darker than the
     darkest are still coat) */
  function segDist(p0, p1, p2, a, b) {
    var ab0 = b[0] - a[0], ab1 = b[1] - a[1], ab2 = b[2] - a[2];
    var ap0 = p0 - a[0], ap1 = p1 - a[1], ap2 = p2 - a[2];
    var L = ab0 * ab0 + ab1 * ab1 + ab2 * ab2, t = L ? (ap0 * ab0 + ap1 * ab1 + ap2 * ab2) / L : 0;
    t = t < -0.35 ? -0.35 : t > 1.35 ? 1.35 : t;
    var d0 = ap0 - ab0 * t, d1 = ap1 - ab1 * t, d2 = ap2 - ab2 * t;
    return Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2);
  }
  function hash(s) { var h = 7; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 2147483646; return h + 1; }
  function seeded(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function canvas(w, h) {
    if (typeof document === 'undefined') return null;
    var c = document.createElement('canvas'); if (!c || !c.getContext) return null;
    c.width = w; c.height = h; return c;
  }

  /* the coat's mask, worked out on a copy at most MASK px across (a comic's
     big picture is millions of pixels; the mask needs far fewer) */
  var MASK = 360, TOL = 34;
  function maskOf(cv, B) {
    var w = cv.width, h = cv.height, mk = Math.min(1, MASK / Math.max(w, h));
    var mw = Math.max(1, Math.round(w * mk)), mh = Math.max(1, Math.round(h * mk));
    var m = canvas(mw, mh); if (!m) return null;
    var mx = m.getContext('2d'), id;
    mx.drawImage(cv, 0, 0, mw, mh);
    try { id = mx.getImageData(0, 0, mw, mh); } catch (e) { return null; }
    if (!id || !id.data || id.data.length < mw * mh * 4) return null;   // no pixels to read (a canvas without them): no coat
    var d = id.data, A = new Uint8Array(mw * mh), area = 0, i, j;
    for (i = 0, j = 0; i < d.length; i += 4, j++) {
      var a = 0;
      if (d[i + 3] >= 200) {
        var e = Math.min(segDist(d[i], d[i + 1], d[i + 2], B[0], B[1]), segDist(d[i], d[i + 1], d[i + 2], B[1], B[2]));
        if (e < TOL) { a = e < TOL * 0.6 ? 255 : Math.round(255 * (TOL - e) / (TOL * 0.4)); area++; }
      }
      d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = a; A[j] = a;
    }
    mx.putImageData(id, 0, 0);
    return { cv: m, A: A, w: mw, h: mh, k: mk, area: area / (mk * mk) };
  }
  function lum(c) { return (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255; }

  function lay(cv, body, o) {
    o = o || {};
    if (!cv || !cv.getContext || !body || body.length < 3 || !o.kind || !(o.u > 0)) return;
    var B = [rgb(body[0]), rgb(body[1]), rgb(body[2])];
    if (!B[0] || !B[1] || !B[2]) return;
    var w = cv.width, h = cv.height; if (w < 24 || h < 24) return;
    var M = maskOf(cv, B); if (!M || M.area < 40) return;
    var st = canvas(w, h); if (!st) return;
    var sx = st.getContext('2d'), u = o.u, R = seeded(hash(o.seed)), kind = o.kind;
    var hx = o.head ? o.head[0] : w / 2, hy = o.head ? o.head[1] : h * 0.3;
    var L = lum(B[1]);
    var dark = 'rgb(' + B[2].map(function (v) { return Math.round(v * 0.55); }).join(',') + ')';
    var lite = 'rgb(' + B[0].map(function (v) { return Math.round(v + (255 - v) * 0.7); }).join(',') + ')';
    var thin = Math.max(0.6, u * 0.22), thick = Math.max(0.75, u * 0.36);
    function on(x, y) {
      var mx = (x * M.k) | 0, my = (y * M.k) | 0;
      return mx >= 0 && my >= 0 && mx < M.w && my < M.h && M.A[my * M.w + mx] > 128;
    }
    var i, n, x, y, dx, dy, dl;
    sx.lineCap = 'round';
    if (kind === 'fur') {
      /* four strokes in all (light and dark, thin and thick), each one
         path of thousands of hairs: drawn hair by hair it was too slow */
      var P = [[], [], [], []], pl = 0.25 + (1 - L) * 0.5;
      n = Math.min(24000, Math.round(M.area / (u * u) * 2.4));
      for (i = 0; i < n; i++) {
        /* every hair takes the same five numbers, drawn or not, so the
           same coat comes out of the same seed whatever the shape */
        x = R() * w; y = R() * h;
        var turn = (R() - 0.5) * 0.7, len = u * (1.6 + R() * 1.6), pick = R(), wid = R();
        if (!on(x, y)) continue;
        dx = x - hx; dy = y - hy; dl = Math.sqrt(dx * dx + dy * dy) || 1; dx /= dl; dy /= dl;
        var cs = Math.cos(turn), sn = Math.sin(turn), fx = dx * cs - dy * sn, fy = dx * sn + dy * cs;
        P[(pick < pl ? 0 : 2) + (wid < 0.5 ? 0 : 1)].push(x, y, x + fx * len * 0.5 + fy * u * 0.3, y + fy * len * 0.5 - fx * u * 0.3, x + fx * len, y + fy * len);
      }
      for (var b = 0; b < 4; b++) {
        var q = P[b]; if (!q.length) continue;
        sx.strokeStyle = b < 2 ? lite : dark; sx.globalAlpha = b < 2 ? 0.55 : 0.5 - 0.2 * L;   // dark hairs fainter on a white coat, or it looks dirty sx.lineWidth = b % 2 ? thick : thin;
        sx.beginPath();
        for (i = 0; i < q.length; i += 6) { sx.moveTo(q[i], q[i + 1]); sx.quadraticCurveTo(q[i + 2], q[i + 3], q[i + 4], q[i + 5]); }
        sx.stroke();
      }
    } else if (kind === 'feather' || kind === 'scale') {
      var r = u * (kind === 'scale' ? 1.1 : 1.25), far = Math.sqrt(w * w + h * h), ring;
      var Dk = new Path2D(), Lt = new Path2D();
      for (ring = r * 2.2; ring < far; ring += r * 1.05) {
        var steps = Math.ceil(2 * Math.PI * ring / (r * 1.7)), off = Math.round(ring / r) % 2 ? 0.5 : 0;
        for (i = 0; i < steps; i++) {
          var ang = (i + off) / steps * 2 * Math.PI;
          x = hx + Math.cos(ang) * ring; y = hy + Math.sin(ang) * ring;
          if (!on(x, y)) continue;
          /* the scallop's edge, on the side away from the head, and the
             light just inside it */
          var rot = ang - Math.PI / 2, a0 = 0.15 * Math.PI + rot, a1 = 0.85 * Math.PI + rot;
          Dk.moveTo(x + r * Math.cos(a0), y + r * Math.sin(a0)); Dk.arc(x, y, r, a0, a1);
          var lx = x + 0.35 * u * Math.sin(rot), ly = y - 0.35 * u * Math.cos(rot), r2 = r * 0.78;
          var b0 = 0.25 * Math.PI + rot, b1 = 0.75 * Math.PI + rot;
          Lt.moveTo(lx + r2 * Math.cos(b0), ly + r2 * Math.sin(b0)); Lt.arc(lx, ly, r2, b0, b1);
        }
      }
      sx.globalAlpha = 0.38; sx.strokeStyle = dark; sx.lineWidth = Math.max(0.6, u * 0.26); sx.stroke(Dk);
      sx.globalAlpha = 0.32; sx.strokeStyle = lite; sx.lineWidth = Math.max(0.5, u * 0.18); sx.stroke(Lt);
    } else if (kind === 'skin') {
      var S4 = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
      n = Math.min(12000, Math.round(M.area / (u * u) * 0.8));
      for (i = 0; i < n; i++) {
        x = R() * w; y = R() * h;
        var lt = R() < 0.45, soft = R() < 0.5, ex = u * (0.25 + R() * 0.5), ey = u * (0.2 + R() * 0.35), er = R() * 3;
        if (!on(x, y)) continue;
        var p = S4[(lt ? 0 : 2) + (soft ? 0 : 1)];
        p.moveTo(x + ex * Math.cos(er), y + ex * Math.sin(er)); p.ellipse(x, y, ex, ey, er, 0, 6.2832);
      }
      for (i = 0; i < 4; i++) { sx.fillStyle = i < 2 ? lite : dark; sx.globalAlpha = i % 2 ? 0.15 : 0.09; sx.fill(S4[i]); }
      if (!o.front) {
        /* a narrow streak of light down the upper left of the back, as on
           wet skin, turned with the body */
        sx.save(); sx.translate(hx, hy); sx.rotate(o.ang || 0); sx.translate(-u * 6, u * 14); sx.rotate(0.12);
        var g = sx.createLinearGradient(-u * 3, 0, u * 3, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        sx.globalAlpha = 1; sx.fillStyle = g; sx.beginPath(); sx.ellipse(0, 0, u * 3, u * 14, 0, 0, 6.2832); sx.fill();
        sx.restore();
      }
    } else return;
    /* only on the coat */
    sx.globalAlpha = 1; sx.globalCompositeOperation = 'destination-in';
    sx.drawImage(M.cv, 0, 0, w, h);
    var c = cv.getContext('2d');
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over';
    c.globalAlpha = o.strength == null ? 1 : o.strength;
    c.drawImage(st, 0, 0);
    c.restore();
  }
  return { on: true, kindOf: kindOf, lay: lay };
})();
