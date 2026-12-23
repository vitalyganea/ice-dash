/* EXPERIMENT (branch exp-grafica): a coat on a creature's picture, made once.
   The painters draw a creature in flat tones. Here, over the finished picture, only where its coat is
   (the pixels near the creature's own three coat tones, S.body: not its eyes, beak, trim or what it
   wears), go:
     fur      short hairs flowing away from the head, light ones on a dark coat, dark on a light one
     feather  small overlapping scallops in rows, opening toward the head
     skin     a fine mottle and a wet sheen (seals, walrus, orca)
     scale    feathers' rows, smaller and harder (the dragon)
   Nothing is downloaded: the strands are drawn here, so they follow the animal's shape.
   texCreature(cv, S, o): cv holds the picture (drawSkinPreview), S the creature, o { head: [x, y] in
   picture px, size: the picture's width in css px, k: its pixels per css px, strength }. */
(function () {
  var KIND = {
    penguin: 'feather', owl: 'feather', raven: 'feather',
    seal: 'skin', walrus: 'skin', orca: 'skin', dragon: 'scale',
    lemming: 'fur', reindeer: 'fur', hare: 'fur', leopard: 'fur', husky: 'fur', wolverine: 'fur',
    monkey: 'fur', bear: 'fur', mammoth: 'fur', fox: 'fur', pika: 'fur'
  };
  KIND.otter = 'fur';                       // a seal's shape, an otter's coat
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function segDist(p, a, b) {
    var ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
    var L = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2], t = L ? (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / L : 0;
    t = Math.max(-0.35, Math.min(1.35, t));  // a little past the lightest and the darkest tone: highlights, shade
    var d0 = ap[0] - ab[0] * t, d1 = ap[1] - ab[1] * t, d2 = ap[2] - ab[2] * t;
    return Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2);
  }
  /* the coat: a mask canvas, white where the coat is */
  function coatMask(cv, S) {
    var w = cv.width, h = cv.height, x = cv.getContext('2d'), id = x.getImageData(0, 0, w, h), d = id.data;
    var B = S.body.map(rgb), m = document.createElement('canvas'); m.width = w; m.height = h;
    var mx = m.getContext('2d'), md = mx.createImageData(w, h), o = md.data, i, p = [0, 0, 0], tol = 34, area = 0;
    for (i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200) continue;
      p[0] = d[i]; p[1] = d[i + 1]; p[2] = d[i + 2];
      var e = Math.min(segDist(p, B[0], B[1]), segDist(p, B[1], B[2]));
      if (e < tol) { var a = e < tol * 0.6 ? 255 : Math.round(255 * (tol - e) / (tol * 0.4)); o[i] = o[i + 1] = o[i + 2] = 255; o[i + 3] = a; area++; }
    }
    mx.putImageData(md, 0, 0);
    return { cv: m, data: o, w: w, h: h, area: area };
  }
  function lum(c) { return (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255; }
  function seeded(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  window.texCreature = function (cv, S, o) {
    var kind = KIND[S.id] || KIND[S.shape]; if (!kind || !S.body) return;
    var M = coatMask(cv, S); if (M.area < 50) return;
    var w = cv.width, h = cv.height, u = o.size * o.k / 112;      // one painter's unit in picture px
    var hx = o.head[0], hy = o.head[1], R = seeded(7 + S.id.length * 31);
    var B = S.body.map(rgb), L = lum(B[1]);
    var dark = 'rgb(' + B[2].map(function (v) { return Math.round(v * 0.55); }).join(',') + ')';
    var lite = 'rgb(' + B[0].map(function (v) { return Math.round(v + (255 - v) * 0.7); }).join(',') + ')';
    var st = document.createElement('canvas'); st.width = w; st.height = h;
    var sx = st.getContext('2d'); sx.lineCap = 'round';
    function on(x, y) { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < w && y < h && M.data[(y * w + x) * 4 + 3] > 128; }
    function flow(x, y) { var dx = x - hx, dy = y - hy, l = Math.sqrt(dx * dx + dy * dy) || 1; return [dx / l, dy / l]; }
    var n, i, x, y, f, a, len;
    if (kind === 'fur') {
      /* more light hairs on a dark coat, more dark on a light one; both, so it reads on any */
      var pl = 0.25 + (1 - L) * 0.5;
      n = Math.round(M.area / (u * u) * 2.4);
      for (i = 0; i < n; i++) {
        x = R() * w; y = R() * h; if (!on(x, y)) continue;
        f = flow(x, y); a = (R() - 0.5) * 0.7; len = u * (1.6 + R() * 1.6);
        var cs = Math.cos(a), sn = Math.sin(a), fx = f[0] * cs - f[1] * sn, fy = f[0] * sn + f[1] * cs;
        var light = R() < pl;
        sx.strokeStyle = light ? lite : dark; sx.globalAlpha = light ? 0.55 : 0.5;
        sx.lineWidth = u * (0.22 + R() * 0.18);
        sx.beginPath(); sx.moveTo(x, y); sx.quadraticCurveTo(x + fx * len * 0.5 + fy * u * 0.3, y + fy * len * 0.5 - fx * u * 0.3, x + fx * len, y + fy * len); sx.stroke();
      }
    } else if (kind === 'feather' || kind === 'scale') {
      /* rows of scallops round the head, each one's open side toward it */
      var r = u * (kind === 'scale' ? 1.1 : 1.25), ring, ang;
      for (ring = r * 2.2; ring < Math.max(w, h) * 1.2; ring += r * 1.05) {
        var steps = Math.ceil(2 * Math.PI * ring / (r * 1.7)), off = (ring / r) % 2 ? 0.5 : 0;
        for (i = 0; i < steps; i++) {
          ang = (i + off) / steps * 2 * Math.PI;
          x = hx + Math.cos(ang) * ring; y = hy + Math.sin(ang) * ring;
          if (!on(x, y)) continue;
          sx.save(); sx.translate(x, y); sx.rotate(ang - Math.PI / 2);
          sx.globalAlpha = 0.38; sx.strokeStyle = dark; sx.lineWidth = u * 0.26;
          sx.beginPath(); sx.arc(0, 0, r, 0.15 * Math.PI, 0.85 * Math.PI); sx.stroke();          // the edge, away from the head
          sx.globalAlpha = 0.32; sx.strokeStyle = lite; sx.lineWidth = u * 0.18;
          sx.beginPath(); sx.arc(0, -u * 0.35, r * 0.78, 0.25 * Math.PI, 0.75 * Math.PI); sx.stroke(); // the light along it
          sx.restore();
        }
      }
    } else if (kind === 'skin') {
      n = Math.round(M.area / (u * u) * 0.8);
      for (i = 0; i < n; i++) {
        x = R() * w; y = R() * h; if (!on(x, y)) continue;
        var lt = R() < 0.45; sx.fillStyle = lt ? lite : dark; sx.globalAlpha = 0.07 + R() * 0.09;
        sx.beginPath(); sx.ellipse(x, y, u * (0.25 + R() * 0.5), u * (0.2 + R() * 0.35), R() * 3, 0, 6.3); sx.fill();
      }
      /* the wet sheen: a soft light across the back, from the sun's side */
      /* a narrow streak of light down the upper left of the back, as on wet skin */
      sx.save(); sx.translate(hx - u * 6, hy + u * 14); sx.rotate(0.12);
      var g = sx.createLinearGradient(-u * 3, 0, u * 3, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      sx.globalAlpha = 1; sx.fillStyle = g; sx.beginPath(); sx.ellipse(0, 0, u * 3, u * 14, 0, 0, 6.3); sx.fill(); sx.restore();
    }
    /* only on the coat */
    sx.globalAlpha = 1; sx.globalCompositeOperation = 'destination-in'; sx.drawImage(M.cv, 0, 0);
    var x0 = cv.getContext('2d'); x0.save(); x0.setTransform(1, 0, 0, 1, 0, 0);
    x0.globalAlpha = o.strength == null ? 1 : o.strength; x0.drawImage(st, 0, 0); x0.restore();
  };
})();
