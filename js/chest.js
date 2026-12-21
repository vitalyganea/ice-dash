/* The chests (the owner, 17 Dec 2026): the daily chest, the free gift in
   the Market, "Free" while it waits, then how long until the next, and the
   chest left open; and the Market's three for sale. Wood and metal in the
   snow, seen from the front and a little above, the way the owner's
   picture of two treasure chests sees them ("vezi perspectivele la unul
   deschis si unul inchis"): shut, the lid's rounded top and its end caps;
   open, the lid thrown back so its inside faces us and its rounded edge
   stands at the top with the hasp hanging from it, and the box's inside
   seen from above, its rim, its back wall, its floor. Drawn here, not
   taken.

   paintChest(c, S, mode, lv, fit): onto c, already scaled to css pixels,
   in an S x S square. mode: 'closed' (locked, snow heaped over it), 'bare' (the same without its snow), 'lift'
   (the lock sprung, the lid jumping, light out of the gap), 'open' (the lid
   thrown back, lit from inside), 'empty' (open, unlit). fit: fill the
   square (a button), else the chest sits low with room above for what
   comes out.
   lv: 0 the daily chest, 1-3 the Market's three, cheapest first. Each one
   better than the last, to be seen at a glance (the owner, 17 Dec 2026:
   "mai multe detalii sa arate ca unul e mai bun ca altul"): weathered
   pine and rusty iron; oak and bronze; walnut and gold, two straps, a
   crest, blue velvet inside; mahogany and bright gold, ice gems, scrolls,
   claw feet, red velvet, coins and pearls caught under its lid. And the
   free one a little broken, the dearer ones less and less so ("daily chest
   va fi unul putin mai stricat, iar cele 3 mai scumpe in dependenta de pret
   sa fie din ce in ce mai putin stricat"): wear 3 - lv. Wear 1 scratches
   and a nail gone; 2 a split plank; 3 a corner plate lost, a board nailed
   over a hole, a chip out of the lid, rust. */
(function () {
  'use strict';
  var TAU = Math.PI * 2;
  var METAL = {
    iron:   { hi: '#e3e7eb', mid: '#9aa2ab', lo: '#5b626a', dk: '#2a2f35', rv: ['#f2f4f6', '#a8b0b8', '#4a5057'] },
    bronze: { hi: '#ffe0bd', mid: '#d0884a', lo: '#8c5024', dk: '#4c280d', rv: ['#fff0dc', '#d28c52', '#7a431a'] },
    gold:   { hi: '#fbefc0', mid: '#e8bb4a', lo: '#aa7618', dk: '#6a4409', rv: ['#fffbe0', '#e2b13c', '#8a5c0e'] },
    bright: { hi: '#fffbe2', mid: '#ffd04a', lo: '#c98a10', dk: '#6f4708', rv: ['#ffffff', '#f6c640', '#94620c'] }
  };
  var TIERS = [
    { metal: 'iron',   wood: ['#a98560', '#8a6a4a', '#634a33'], inner: ['#3b2a1c', '#6a5038'], lining: null },
    { metal: 'bronze', wood: ['#b0652f', '#8f4b22', '#683218'], inner: ['#3e1d0b', '#6e3a1a'], lining: ['#d8c08e', '#a88a58'] },
    { metal: 'gold',   wood: ['#9c5228', '#7a3a1b', '#552410'], inner: ['#3a170a', '#64301a'], lining: ['#4a8ad0', '#1f4f8c'] },
    { metal: 'bright', wood: ['#8e3428', '#6c221c', '#481311'], inner: ['#36100c', '#5e1e18'], lining: ['#d24456', '#86182c'] }
  ];
  var T = TIERS[0], GT = METAL.iron, LV = 0, W = 3;      // the chest being drawn: its tier, its metal, its level, its wear

  function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); }
  function poly(c, p) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath(); }
  /* where it stands: only a soft dark close under its foot, fading out a
     little past its sides (the owner, 21 Dec 2026: the wide grey disc
     under it, the snow mound gone, looked strange) */
  function shadow(c, x, y, rx, ry) {
    c.save(); c.translate(x, y - 2); c.scale(1, ry / rx);
    var g = c.createRadialGradient(0, 0, 0, 0, 0, rx * 0.9);
    g.addColorStop(0, 'rgba(12,30,60,.3)'); g.addColorStop(0.55, 'rgba(12,30,60,.14)'); g.addColorStop(1, 'rgba(12,30,60,0)');
    c.fillStyle = g; ell(c, 0, 0, rx * 0.9, rx * 0.9); c.fill();
    c.restore();
  }
  function twinkle(c, x, y, r, col) {
    c.fillStyle = col || '#fff';
    c.beginPath(); c.moveTo(x, y - r);
    c.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y); c.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
    c.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y); c.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r); c.fill();
  }
  function mg(c, x0, y0, x1, y1) {
    var g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, GT.hi); g.addColorStop(0.4, GT.mid); g.addColorStop(0.85, GT.lo); g.addColorStop(1, GT.dk);
    return g;
  }
  function band(c, x0, y0, x1, y1) {
    c.fillStyle = mg(c, 0, y0, 0, y1); c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.strokeStyle = GT.dk; c.lineWidth = 0.45; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x0 + 0.3, y0 + 0.3, x1 - x0 - 0.6, 0.45);
  }
  function vband(c, x0, y0, x1, y1) {
    c.fillStyle = mg(c, x0, 0, x1, 0); c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.strokeStyle = GT.dk; c.lineWidth = 0.45; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x0 + 0.3, y0 + 0.3, 0.45, y1 - y0 - 0.6);
  }
  function rivet(c, x, y, r) {
    c.fillStyle = 'rgba(40,25,5,.55)'; ell(c, x + 0.25, y + 0.3, r, r); c.fill();
    var g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, 0.05, x, y, r);
    g.addColorStop(0, GT.rv[0]); g.addColorStop(0.5, GT.rv[1]); g.addColorStop(1, GT.rv[2]);
    c.fillStyle = g; ell(c, x, y, r, r); c.fill();
  }
  function gem(c, x, y, r, red) {
    var g = c.createLinearGradient(x - r, y - r, x + r, y + r);
    if (red) { g.addColorStop(0, '#ffd8de'); g.addColorStop(0.45, '#e8344e'); g.addColorStop(1, '#7a0f22'); }
    else { g.addColorStop(0, '#e8fbff'); g.addColorStop(0.45, '#5cc8f5'); g.addColorStop(1, '#1d5fae'); }
    c.fillStyle = g; poly(c, [[x, y - r], [x + r, y], [x, y + r], [x - r, y]]); c.fill();
    c.strokeStyle = GT.dk; c.lineWidth = 0.45; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.85)'; poly(c, [[x - r * 0.15, y - r * 0.75], [x + r * 0.35, y - r * 0.2], [x - r * 0.1, y - r * 0.05]]); c.fill();
  }
  /* where a nail is gone, by wear: a dark hole in its place */
  var GONE = [[71, 53.3, 1], [38, 86.3, 2], [78, 71.5, 2], [26, 53.3, 3]];
  function nail(c, x, y, r) {
    for (var i = 0; i < GONE.length; i++) {
      if (W >= GONE[i][2] && Math.abs(GONE[i][0] - x) < 0.2 && Math.abs(GONE[i][1] - y) < 0.2) {
        c.fillStyle = '#241004'; ell(c, x, y, r * 0.8, r * 0.8); c.fill();
        c.fillStyle = 'rgba(150,80,30,.5)'; ell(c, x + 0.5, y + 0.9, r * 0.9, r * 0.5); c.fill();    // a little rust run
        return;
      }
    }
    rivet(c, x, y, r);
  }
  /* a split in the wood: dark, with a pale torn edge under it */
  function split(c, pts) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.strokeStyle = 'rgba(236,176,120,.55)'; c.lineWidth = 0.45; c.save(); c.translate(0.35, 0.55); c.stroke(); c.restore();
    c.strokeStyle = '#1e0b02'; c.lineWidth = 0.85; c.stroke();
  }
  function scratches(c, list) {
    c.strokeStyle = 'rgba(240,200,150,.45)'; c.lineWidth = 0.3;
    list.forEach(function (l) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); });
  }
  function rust(c, spots) {
    if (LV) return;
    spots.forEach(function (p) {
      var g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], p[2]);
      g.addColorStop(0, 'rgba(150,62,20,.7)'); g.addColorStop(1, 'rgba(150,62,20,0)');
      c.fillStyle = g; ell(c, p[0], p[1], p[2], p[2] * 0.7); c.fill();
    });
  }
  /* an L-shaped plate on a corner; (x, y) the corner, fx/fy into the face */
  function cornerCap(c, x, y, fx, fy) {
    var s = LV >= 2 ? 11 : 10, w = 4;
    c.save(); c.translate(x, y); c.scale(fx, fy);
    var g = c.createLinearGradient(0, 0, s, s); g.addColorStop(0, GT.hi); g.addColorStop(0.45, GT.mid); g.addColorStop(1, GT.lo);
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(s, 0); c.lineTo(s, w);
    if (LV >= 2) { c.quadraticCurveTo(s - 1.2, w + 1.6, s - 3, w); }      // the dearer ones: a scalloped end
    c.lineTo(w + 2, w);
    c.quadraticCurveTo(w, w, w, w + 2);
    if (LV >= 2) { c.lineTo(w, s - 3); c.quadraticCurveTo(w + 1.6, s - 1.2, w, s); }
    c.lineTo(w, s); c.lineTo(0, s); c.closePath(); c.fill();
    c.strokeStyle = GT.dk; c.lineWidth = 0.5; c.stroke();
    /* an embossed line along it */
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.3;
    c.beginPath(); c.moveTo(1, s - 1); c.lineTo(1, 1); c.lineTo(s - 1, 1); c.stroke();
    c.restore();
    rivet(c, x + fx * w * 0.5, y + fy * w * 0.5, 0.85);
    rivet(c, x + fx * (s - 1.6), y + fy * w * 0.5, 0.6); rivet(c, x + fx * w * 0.5, y + fy * (s - 1.6), 0.6);
    if (LV >= 3) gem(c, x + fx * w * 0.5, y + fy * w * 0.5, 1.5);
  }
  /* a knot in a board: dark heart, its rings round it */
  function knot(c, x, y, s) {
    c.fillStyle = 'rgba(40,20,8,.5)'; ell(c, x, y, 1.2 * s, 0.7 * s); c.fill();
    c.strokeStyle = 'rgba(40,20,8,.3)'; c.lineWidth = 0.3;
    ell(c, x, y, 2.2 * s, 1.2 * s); c.stroke(); ell(c, x, y, 3.2 * s, 1.6 * s); c.stroke();
  }
  function wood(c, x0, y0, x1, y1, seams, knots) {
    var g = c.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, T.wood[0]); g.addColorStop(0.5, T.wood[1]); g.addColorStop(1, T.wood[2]);
    c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    var v = c.createLinearGradient(0, y0, 0, y1); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(30,10,0,.28)');
    c.fillStyle = v; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
    c.strokeStyle = 'rgba(40,18,6,.32)'; c.lineWidth = 0.35;
    for (var k = 0; k < 9; k++) {
      var yy = y0 + (y1 - y0) * (0.06 + k * 0.11);
      c.beginPath(); c.moveTo(x0, yy); c.bezierCurveTo(x0 + (x1 - x0) * 0.3, yy - 0.9, x0 + (x1 - x0) * 0.6, yy + 1.1, x1, yy - 0.3); c.stroke();
    }
    (knots || []).forEach(function (p) { knot(c, p[0], p[1], p[2] || 1); });
    /* the dearest is polished: a soft sheen across it */
    if (LV >= 3) {
      var sh = c.createLinearGradient(x0, y0, x1, y1);
      sh.addColorStop(0.15, 'rgba(255,255,255,0)'); sh.addColorStop(0.3, 'rgba(255,230,210,.16)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)');
      c.fillStyle = sh; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    c.restore();
    seams.forEach(function (yy) {
      c.strokeStyle = '#2e1406'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x1, yy); c.stroke();
      c.strokeStyle = 'rgba(230,170,110,.45)'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(x0, yy + 0.7); c.lineTo(x1, yy + 0.7); c.stroke();
    });
  }
  function padlock(c, open) {
    c.save(); c.translate(50, 59);
    if (open) c.rotate(0.38);
    c.lineCap = 'butt';
    c.strokeStyle = GT.lo; c.lineWidth = 2;
    c.beginPath();
    if (open) { c.moveTo(-2.8, 6); c.lineTo(-2.8, -1); c.arc(0, -1, 2.8, Math.PI, 0); c.lineTo(2.8, 1.5); }
    else { c.moveTo(-2.8, 5); c.lineTo(-2.8, 1.5); c.arc(0, 1.5, 2.8, Math.PI, 0); c.lineTo(2.8, 5); }
    c.stroke();
    c.strokeStyle = GT.hi; c.lineWidth = 0.8; c.stroke();
    var g = c.createLinearGradient(-5.5, 4.5, 5.5, 14.5);
    g.addColorStop(0, GT.hi); g.addColorStop(0.4, GT.mid); g.addColorStop(1, GT.lo);
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-5.5, 7); c.quadraticCurveTo(-5.5, 4.5, -3, 4.5); c.lineTo(3, 4.5); c.quadraticCurveTo(5.5, 4.5, 5.5, 7);
    c.lineTo(5.5, 12); c.quadraticCurveTo(5.5, 14.6, 0, 14.6); c.quadraticCurveTo(-5.5, 14.6, -5.5, 12); c.closePath(); c.fill();
    c.strokeStyle = GT.dk; c.lineWidth = 0.55; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(-3.5, 5.2, 7, 0.6);
    c.fillStyle = '#2b1c06'; ell(c, 0, 8.4, 1.15, 1.15); c.fill();
    poly(c, [[-0.6, 8.6], [0.6, 8.6], [0.9, 11.6], [-0.9, 11.6]]); c.fill();
    if (!LV) { c.fillStyle = 'rgba(150,62,20,.55)'; ell(c, 3, 12.6, 1.8, 1); c.fill(); }      // rust on the old lock
    if (LV >= 3) gem(c, 0, 5.6, 0.9, true);
    c.restore();
  }
  /* the plate behind the lock: plain iron, a bronze one with round
     corners, a gold shield, a gold shield with a ruby and scrolls */
  function escutcheon(c) {
    c.save();
    c.fillStyle = mg(c, 44, 59, 56, 77); c.strokeStyle = GT.dk; c.lineWidth = 0.5;
    c.beginPath();
    if (LV === 0) c.rect(45, 61, 10, 12.5);
    else if (LV === 1) { c.moveTo(47, 60.5); c.lineTo(53, 60.5); c.quadraticCurveTo(55.5, 60.5, 55.5, 63); c.lineTo(55.5, 72); c.quadraticCurveTo(55.5, 74.5, 53, 74.5); c.lineTo(47, 74.5); c.quadraticCurveTo(44.5, 74.5, 44.5, 72); c.lineTo(44.5, 63); c.quadraticCurveTo(44.5, 60.5, 47, 60.5); }
    else { c.moveTo(43.4, 60); c.quadraticCurveTo(50, 62.2, 56.6, 60); c.lineTo(56.6, 68); c.quadraticCurveTo(56.6, 74.6, 50, 77.2); c.quadraticCurveTo(43.4, 74.6, 43.4, 68); c.closePath(); }
    c.fill(); c.stroke();
    if (LV >= 2) {
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.35;
      c.beginPath(); c.moveTo(44.6, 61.6); c.quadraticCurveTo(50, 63.4, 55.4, 61.6); c.lineTo(55.4, 68); c.quadraticCurveTo(55.4, 73.8, 50, 76); c.quadraticCurveTo(44.6, 73.8, 44.6, 68); c.closePath(); c.stroke();
    }
    c.restore();
    var cs = LV === 0 ? [[46.2, 62.2], [53.8, 62.2], [46.2, 72.3], [53.8, 72.3]] : LV === 1 ? [[46.2, 62.2], [53.8, 62.2], [46.2, 72.8], [53.8, 72.8]] : [[44.9, 61.6], [55.1, 61.6], [50, 75.4]];
    cs.forEach(function (p) { rivet(c, p[0], p[1], 0.55); });
    rust(c, [[54, 72, 2]]);
  }
  /* the treasure chest's scrolls: gold curls on the front, either side */
  function scrolls(c) {
    if (LV < 3) return;
    [-1, 1].forEach(function (d) {
      c.save(); if (d > 0) { c.translate(100, 0); c.scale(-1, 1); }
      var curl = function () {
        c.beginPath();
        c.moveTo(35.6, 79); c.bezierCurveTo(35.6, 73, 42.4, 73.4, 42.2, 69.2); c.bezierCurveTo(42, 66.2, 38.4, 66, 38.4, 68.6); c.bezierCurveTo(38.4, 70.2, 40.4, 70.4, 40.6, 69.2);
        c.moveTo(35.6, 79); c.bezierCurveTo(38, 79.4, 41.8, 78.4, 41.6, 75.8);
        c.moveTo(25.6, 63); c.bezierCurveTo(27.6, 61.8, 29.6, 62.8, 29.2, 65); c.bezierCurveTo(28.9, 66.4, 27.2, 66.2, 27.3, 65);
      };
      curl(); c.strokeStyle = GT.dk; c.lineWidth = 1.3; c.stroke();
      curl(); c.strokeStyle = GT.mid; c.lineWidth = 0.7; c.stroke();
      c.fillStyle = GT.hi; ell(c, 40.6, 69.2, 0.5, 0.5); c.fill();
      c.restore();
    });
  }
  /* feet: none on the old one; bronze blocks; gold blocks; gold claws */
  function feet(c) {
    if (!LV) return;
    [23.5, 76.5].forEach(function (x) {
      if (LV < 3) {
        c.fillStyle = mg(c, 0, 87.5, 0, 91.5); poly(c, [[x - 3.6, 87.6], [x + 3.6, 87.6], [x + 3, 91.4], [x - 3, 91.4]]); c.fill();
        c.strokeStyle = GT.dk; c.lineWidth = 0.45; c.stroke();
      } else {
        c.fillStyle = mg(c, 0, 87, 0, 92.6);
        c.beginPath(); c.moveTo(x - 4.2, 87.4); c.lineTo(x + 4.2, 87.4); c.quadraticCurveTo(x + 4.6, 92.6, x, 92.6); c.quadraticCurveTo(x - 4.6, 92.6, x - 4.2, 87.4); c.fill();
        c.strokeStyle = GT.dk; c.lineWidth = 0.45; c.stroke();
        c.beginPath(); c.moveTo(x - 1.5, 89.5); c.lineTo(x - 1.6, 92.2); c.moveTo(x + 1.5, 89.5); c.lineTo(x + 1.6, 92.2); c.stroke();     // the toes
      }
    });
  }
  /* the crest on the hasp: a snowflake in a gold disc; on the treasure
     chest bigger, winged, a ruby in it */
  function crest(c) {
    if (LV < 2) return;
    var x = 50, y = 43.8, r = LV >= 3 ? 4.4 : 3.6;
    if (LV >= 3) {
      [-1, 1].forEach(function (d) {
        c.fillStyle = mg(c, x, y - 3, x + d * 9, y + 3);
        c.beginPath(); c.moveTo(x + d * 3, y - 1.6); c.quadraticCurveTo(x + d * 8.5, y - 4.4, x + d * 9.6, y - 0.6); c.quadraticCurveTo(x + d * 7, y - 1.4, x + d * 6.6, y + 0.8);
        c.quadraticCurveTo(x + d * 5, y + 2.6, x + d * 3, y + 1.8); c.closePath(); c.fill();
        c.strokeStyle = GT.dk; c.lineWidth = 0.45; c.stroke();
      });
    }
    var g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 0.2, x, y, r);
    g.addColorStop(0, GT.hi); g.addColorStop(0.55, GT.mid); g.addColorStop(1, GT.lo);
    c.fillStyle = g; ell(c, x, y, r, r); c.fill();
    c.strokeStyle = GT.dk; c.lineWidth = 0.5; c.stroke();
    c.strokeStyle = GT.dk; c.lineWidth = 0.45;
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 3, q = r * 0.72;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); c.stroke();
      c.beginPath(); c.moveTo(x + Math.cos(a) * q * 0.55 + Math.cos(a + 1) * q * 0.22, y + Math.sin(a) * q * 0.55 + Math.sin(a + 1) * q * 0.22);
      c.lineTo(x + Math.cos(a) * q * 0.55, y + Math.sin(a) * q * 0.55);
      c.lineTo(x + Math.cos(a) * q * 0.55 + Math.cos(a - 1) * q * 0.22, y + Math.sin(a) * q * 0.55 + Math.sin(a - 1) * q * 0.22); c.stroke();
    }
    if (LV >= 3) gem(c, x, y, 1.7, true);
  }
  /* the treasure chest, shut: coins and a string of pearls caught under its lid */
  function spill(c) {
    if (LV < 3) return;
    [[36.6, 55.6, -0.35], [39.8, 56.4, 0.25], [42.4, 55.5, 0.6], [58.8, 55.5, -0.5], [61.8, 56.3, 0.15]].forEach(function (p) {
      c.save(); c.translate(p[0], p[1]); c.rotate(p[2]);
      var g = c.createLinearGradient(-1.8, -1.2, 1.8, 1.2); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.5, '#f4c23c'); g.addColorStop(1, '#a8700e');
      c.fillStyle = g; ell(c, 0, 0, 1.9, 1.15); c.fill();
      c.strokeStyle = '#6f4708'; c.lineWidth = 0.35; c.stroke();
      c.strokeStyle = 'rgba(111,71,8,.6)'; c.lineWidth = 0.25; ell(c, 0, 0, 1.2, 0.7); c.stroke();
      c.restore();
    });
    for (var i = 0; i <= 9; i++) {
      var s = i / 9, x = 63.4 + s * 7, y = 55.4 + Math.sin(s * Math.PI) * 5.6;
      var pg = c.createRadialGradient(x - 0.25, y - 0.25, 0.05, x, y, 0.75);
      pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.6, '#e9eef4'); pg.addColorStop(1, '#9aa8b8');
      c.fillStyle = pg; ell(c, x, y, 0.72, 0.72); c.fill();
    }
  }
  /* the lid, shut: its rounded top seen a little from above, planked, its
     metal and its snow */
  function lid(c) {
    var P = function () { c.beginPath(); c.moveTo(19, 55); c.lineTo(19, 40); c.quadraticCurveTo(19, 32, 27, 32); c.lineTo(73, 32); c.quadraticCurveTo(81, 32, 81, 40); c.lineTo(81, 55); c.closePath(); };
    var g = c.createLinearGradient(0, 32, 0, 55);
    g.addColorStop(0, T.wood[2]); g.addColorStop(0.18, T.wood[0]); g.addColorStop(0.55, T.wood[1]); g.addColorStop(1, T.wood[2]);
    P(); c.fillStyle = g; c.fill();
    c.save(); P(); c.clip();
    var h = c.createLinearGradient(19, 0, 81, 0); h.addColorStop(0, 'rgba(255,220,170,.12)'); h.addColorStop(1, 'rgba(20,5,0,.25)');
    c.fillStyle = h; c.fillRect(19, 32, 62, 23);
    c.strokeStyle = 'rgba(40,18,6,.3)'; c.lineWidth = 0.35;
    [37.5, 43, 44.5, 50, 52.5].forEach(function (yy) { c.beginPath(); c.moveTo(19, yy); c.bezierCurveTo(36, yy - 0.8, 60, yy + 0.9, 81, yy - 0.2); c.stroke(); });
    knot(c, 38, 45.6, 0.8); knot(c, 63, 50.4, 0.7);
    [40.5, 47.5].forEach(function (yy) {
      c.strokeStyle = '#2e1406'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(19, yy); c.lineTo(81, yy); c.stroke();
      c.strokeStyle = 'rgba(230,160,100,.4)'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(19, yy + 0.7); c.lineTo(81, yy + 0.7); c.stroke();
    });
    c.restore();
    P(); c.strokeStyle = '#2e1406'; c.lineWidth = 0.7; c.stroke();
    band(c, 19, 51.5, 81, 55);
    vband(c, 19, 40, 22.8, 55); vband(c, 77.2, 40, 81, 55);
    /* the end caps over its rounded corners */
    [-1, 1].forEach(function (d) {
      c.save(); if (d > 0) { c.translate(100, 0); c.scale(-1, 1); }
      var cg = c.createLinearGradient(19, 32, 30, 44); cg.addColorStop(0, GT.hi); cg.addColorStop(0.5, GT.mid); cg.addColorStop(1, GT.lo);
      c.fillStyle = cg;
      c.beginPath(); c.moveTo(19, 46); c.lineTo(19, 40); c.quadraticCurveTo(19, 32, 27, 32); c.lineTo(31, 32); c.lineTo(31, 35.6);
      c.lineTo(27.5, 35.6); c.quadraticCurveTo(22.8, 35.6, 22.8, 40.5); c.lineTo(22.8, 46); c.closePath(); c.fill();
      c.strokeStyle = GT.dk; c.lineWidth = 0.5; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(20, 45); c.lineTo(20, 40); c.quadraticCurveTo(20, 33, 27, 33); c.lineTo(30, 33); c.stroke();
      c.restore();
      rivet(c, d < 0 ? 21 : 79, 34.6, 0.75);
    });
    if (LV >= 2) [32.5, 67.5].forEach(function (x) { vband(c, x - 2, 32, x + 2, 55); rivet(c, x, 37, 0.6); rivet(c, x, 44, 0.6); });
    rust(c, [[24, 53, 2.2], [57, 52.6, 1.8], [79, 43, 1.6]]);
    /* wear on the lid: scratches; a split along a plank; a chip out of its
       front edge, the metal band torn with it */
    if (W >= 1) scratches(c, [[56, 43, 63, 42.2], [36, 49.5, 41, 48.6]]);
    if (W >= 2) split(c, [[57, 45], [61, 46.3], [64, 45.6], [69, 46.8]]);
    if (W >= 3) {
      c.fillStyle = '#3c1b08'; poly(c, [[68.5, 51.3], [75.5, 51.3], [74, 53.4], [72.4, 55.2], [70.6, 53.6]]); c.fill();
      c.fillStyle = 'rgba(214,150,96,.7)'; poly(c, [[70.6, 53.6], [72.4, 55.2], [72, 55.4], [70.2, 53.9]]); c.fill();
      c.strokeStyle = GT.dk; c.lineWidth = 0.45; c.beginPath(); c.moveTo(68.5, 51.3); c.lineTo(69.2, 52.6); c.moveTo(75.5, 51.3); c.lineTo(74.8, 52.7); c.stroke();
    }
    /* the hasp, down over the seam to the lock */
    vband(c, 46.6, 31.5, 53.4, 56);
    c.beginPath(); c.moveTo(45.4, 55); c.lineTo(54.6, 55); c.lineTo(54.6, 60); c.quadraticCurveTo(54.6, 62.2, 52.4, 62.2); c.lineTo(47.6, 62.2); c.quadraticCurveTo(45.4, 62.2, 45.4, 60); c.closePath();
    c.fillStyle = mg(c, 0, 55, 0, 62.2); c.fill();
    c.strokeStyle = GT.dk; c.lineWidth = 0.5; c.stroke();
    c.fillStyle = '#2a1404'; c.fillRect(48.6, 57.4, 2.8, 2.6);
    rivet(c, 50, 34.6, 0.65); if (LV < 2) rivet(c, 50, 41, 0.65); rivet(c, 50, 47.6, 0.65);
    for (var x = 26; x <= 75; x += 5) {
      if (x > 44 && x < 56) continue;
      if (LV >= 2 && (Math.abs(x - 32.5) < 3 || Math.abs(x - 67.5) < 3)) continue;
      if (W >= 3 && x > 67 && x < 76) continue;                 // in the chip
      nail(c, x, 53.3, 0.6);
    }
    rivet(c, 20.9, 49, 0.6); rivet(c, 79.1, 49, 0.6);
    crest(c);
    spill(c);
  }
  /* The snow lying over it (the owner, 21 Dec 2026: "as vrea zapada sa fie
     peste ele"): a thick blanket heaped on the lid, hanging over its edges
     and its ends in rounded lumps, thinner over the hasp so the crest
     shows; its shadow on the wood below its edge. Its own picture
     (paintChestSnow), so that on opening it can jump off. */
  var CAP_TOP = [[15.6, 40.5], [15.2, 34], [17, 28.6], [21.5, 25], [27, 23.2], [33, 21.4], [39.5, 21.8], [44, 23.2], [49, 22.4],
                 [55, 20.6], [61.5, 21], [67, 22.6], [72.5, 23.4], [78.5, 25.6], [83, 29.4], [84.8, 34.6], [84.4, 40.6]];
  /* its front edge, right to left: lumps hanging down, short over the hasp */
  var CAP_EDGE = [[84.4, 40.6], [82.6, 43.4], [80, 42.2], [77.6, 44.8], [74.6, 41.4], [71, 40.6], [68.4, 43.6], [65, 40.2], [61, 39.4],
                  [57.6, 37.6], [54.6, 38.4], [50, 37.6], [45.6, 38.2], [42.6, 37.4], [39, 39.6], [35.6, 42.6], [32.6, 40], [28.6, 40.8],
                  [25.6, 44], [22.4, 41.2], [19.6, 43.4], [17.2, 42.6], [15.6, 40.5]];
  function capPath(c, dy) {
    dy = dy || 0;
    c.beginPath(); c.moveTo(CAP_TOP[0][0], CAP_TOP[0][1] + dy);
    for (var i = 1; i < CAP_TOP.length; i++) {
      var p = CAP_TOP[i - 1], q = CAP_TOP[i];
      c.quadraticCurveTo(p[0], p[1] + dy, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + dy);
    }
    c.lineTo(CAP_TOP[CAP_TOP.length - 1][0], CAP_TOP[CAP_TOP.length - 1][1] + dy);
    for (i = 1; i < CAP_EDGE.length; i++) {
      var a = CAP_EDGE[i - 1], b = CAP_EDGE[i], up = i % 2 ? 1.6 : -1.2;   // rounded lumps, a dip between
      c.quadraticCurveTo((a[0] + b[0]) / 2, Math.max(a[1], b[1]) + up + dy, b[0], b[1] + dy);
    }
    c.closePath();
  }
  function snowCap(c) {
    /* its shadow on the lid and the end caps below its edge */
    c.save(); c.translate(0.6, 2.2); c.fillStyle = 'rgba(20,45,80,.28)'; capPath(c); c.fill(); c.restore();
    c.save(); c.translate(0.3, 1); c.fillStyle = 'rgba(20,45,80,.2)'; capPath(c); c.fill(); c.restore();
    /* the snow: white where the light falls, blue in its folds */
    var g = c.createLinearGradient(0, 20, 0, 44);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#f4f9fd'); g.addColorStop(0.8, '#d9e9f6'); g.addColorStop(1, '#b9d3ea');
    c.fillStyle = g; capPath(c); c.fill();
    c.save(); capPath(c); c.clip();
    /* the far side in shade, the lumps along the front each rounded */
    var sh = c.createLinearGradient(16, 0, 85, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.7, 'rgba(160,195,225,0)'); sh.addColorStop(1, 'rgba(140,180,215,.45)');
    c.fillStyle = sh; c.fillRect(14, 18, 72, 30);
    CAP_EDGE.forEach(function (p, i) {
      if (i % 2 || i === 0) return;
      var lg = c.createRadialGradient(p[0] - 0.8, p[1] - 2.6, 0.2, p[0], p[1] - 1.6, 3.6);
      lg.addColorStop(0, 'rgba(255,255,255,.9)'); lg.addColorStop(0.6, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(120,165,205,.35)');
      c.fillStyle = lg; ell(c, p[0], p[1] - 1.6, 3.8, 3.4); c.fill();
    });
    /* the hollows between the heaps on top, and their soft lit crowns */
    [[36.5, 27.5, 9, 2.4], [58.5, 26.8, 10, 2.6], [74, 29.6, 6, 2]].forEach(function (h) {
      var hg = c.createRadialGradient(h[0] + 1, h[1] + 1, 0.3, h[0], h[1], h[2]);
      hg.addColorStop(0, 'rgba(150,190,225,.35)'); hg.addColorStop(1, 'rgba(150,190,225,0)');
      c.fillStyle = hg; ell(c, h[0], h[1], h[2], h[3]); c.fill();
    });
    c.fillStyle = 'rgba(255,255,255,.95)';
    [[30, 24.4, 5.5, 1.1], [52, 23.8, 6, 1.1], [66, 24.6, 4.5, 0.9], [21, 28, 3, 0.9]].forEach(function (h) { ell(c, h[0], h[1], h[2], h[3]); c.fill(); });
    /* its edge, thick: a band of blue under the lip of each lump */
    c.strokeStyle = 'rgba(120,165,205,.55)'; c.lineWidth = 1.6;
    c.beginPath();
    for (var i = 1; i < CAP_EDGE.length; i++) { var a = CAP_EDGE[i - 1], b = CAP_EDGE[i]; if (i === 1) c.moveTo(a[0], a[1] + 0.4); c.quadraticCurveTo((a[0] + b[0]) / 2, Math.max(a[1], b[1]) + (i % 2 ? 1.6 : -1.2) + 0.4, b[0], b[1] + 0.4); }
    c.stroke();
    /* grains that catch the light */
    for (var k = 0; k < 26; k++) {
      var x = 18 + ((k * 37) % 64), y = 23 + ((k * 13) % 15);
      c.fillStyle = k % 3 ? 'rgba(255,255,255,.95)' : 'rgba(170,205,235,.7)';
      ell(c, x, y, 0.35, 0.35); c.fill();
    }
    c.restore();
    capPath(c); c.strokeStyle = 'rgba(120,160,200,.8)'; c.lineWidth = 0.45; c.stroke();
    twinkle(c, 27, 23.6, 1.3); twinkle(c, 61, 22.4, 1.1); twinkle(c, 80, 31, 0.9);
  }
  function icicles(c) {
    [[26, 4.5], [30.5, 3], [36, 5.5], [41, 2.8], [60, 3.2], [64.5, 5.4], [70, 3], [74.5, 4.6]].forEach(function (p) {
      if (LV >= 3 && ((p[0] > 35 && p[0] < 44) || (p[0] > 57 && p[0] < 72))) return;    // not where the coins and pearls are
      var g = c.createLinearGradient(p[0] - 1, 0, p[0] + 1, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#8cc8ec');
      c.fillStyle = g; poly(c, [[p[0] - 1.1, 55], [p[0] + 1.1, 55], [p[0] + 0.15, 55 + p[1]]]); c.fill();
      c.strokeStyle = 'rgba(70,140,200,.6)'; c.lineWidth = 0.3; c.stroke();
    });
  }
  function body(c, open) {
    wood(c, 20, 55, 80, 88, [66, 77], [[35.5, 61.5, 1], [64, 71.8, 0.9], [29, 81, 0.8]]);
    c.save(); c.beginPath(); c.rect(20, 55, 60, 33); c.clip();
    [[21, 87, 7], [79, 87, 7]].forEach(function (f) {
      var g = c.createRadialGradient(f[0], f[1], 0, f[0], f[1], f[2]); g.addColorStop(0, 'rgba(235,248,255,.55)'); g.addColorStop(1, 'rgba(235,248,255,0)');
      c.fillStyle = g; ell(c, f[0], f[1], f[2], f[2]); c.fill();
    });
    c.restore();
    /* wear on the front: weathered grey, scratches, a split plank */
    if (W >= 3) { c.fillStyle = 'rgba(120,112,104,.16)'; c.fillRect(20, 55, 60, 33); }
    if (W >= 1) scratches(c, [[27, 62, 33, 61], [58, 80.5, 64, 79.8], [40, 73.5, 44, 74.2]]);
    if (W >= 2) split(c, W >= 3 ? [[24, 70.5], [29, 71.8], [32, 70.6], [37, 72.3], [41, 71.2], [43.5, 72.4]] : [[26, 71], [30, 72.2], [33, 71.1], [37.5, 72.4]]);
    c.strokeStyle = '#2e1406'; c.lineWidth = 0.7; c.strokeRect(20, 55, 60, 33);
    scrolls(c);
    band(c, 20, 55, 80, 58.6); band(c, 20, 84.6, 80, 88);
    vband(c, 20, 55, 24, 88); vband(c, 76, 55, 80, 88);
    if (LV >= 2) [32.5, 67.5].forEach(function (x) { vband(c, x - 2, 55, x + 2, 88); rivet(c, x, 66.5, 0.6); rivet(c, x, 77.5, 0.6); });
    rust(c, [[30, 56.6, 2], [72, 86.4, 2.4], [22, 75, 1.8], [78, 61, 1.6]]);
    for (var x = 28; x <= 73; x += 5) {
      if (x > 42 && x < 58) continue;
      if (LV >= 2 && (Math.abs(x - 32.5) < 3 || Math.abs(x - 67.5) < 3)) continue;
      nail(c, x, 56.8, 0.6); nail(c, x, 86.3, 0.6);
    }
    [63, 71.5, 80].forEach(function (y) { nail(c, 22, y, 0.6); nail(c, 78, y, 0.6); });
    cornerCap(c, 20, 55, 1, 1); cornerCap(c, 80, 55, -1, 1);
    cornerCap(c, 80, 88, -1, -1);
    if (W < 3) cornerCap(c, 20, 88, 1, -1);
    else {
      /* the plate lost: paler wood where it was, two nail holes, rust */
      c.fillStyle = 'rgba(206,150,100,.55)';
      c.beginPath(); c.moveTo(20, 88); c.lineTo(30, 88); c.lineTo(30, 84); c.lineTo(24, 84); c.lineTo(24, 78); c.lineTo(20, 78); c.closePath(); c.fill();
      c.fillStyle = '#241004'; ell(c, 22, 86, 0.55, 0.55); c.fill(); ell(c, 28.4, 86, 0.5, 0.5); c.fill(); ell(c, 22, 79.6, 0.5, 0.5); c.fill();
      c.fillStyle = 'rgba(150,80,30,.45)'; ell(c, 22.4, 87.2, 0.9, 0.5); c.fill();
      c.strokeStyle = '#2e1406'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(20, 78); c.lineTo(20, 88); c.lineTo(30, 88); c.stroke();
      /* the patch: a paler board, a little crooked, three nails */
      c.save(); c.translate(64, 80.6); c.rotate(-0.07);
      var pg = c.createLinearGradient(0, -3, 0, 3); pg.addColorStop(0, '#c99563'); pg.addColorStop(1, '#93613a');
      c.fillStyle = pg; c.fillRect(-8, -2.7, 16, 5.4);
      c.strokeStyle = '#2e1406'; c.lineWidth = 0.5; c.strokeRect(-8, -2.7, 16, 5.4);
      c.strokeStyle = 'rgba(60,28,10,.35)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(-7.5, -0.6); c.bezierCurveTo(-2, -1.2, 3, 0.4, 7.5, -0.2); c.stroke();
      [[-6.4, 0], [0.2, -0.3], [6.4, 0.1]].forEach(function (p) { c.fillStyle = '#8d949c'; ell(c, p[0], p[1], 0.6, 0.6); c.fill(); c.fillStyle = '#e4e9ee'; ell(c, p[0] - 0.18, p[1] - 0.2, 0.22, 0.22); c.fill(); });
      c.restore();
    }
    escutcheon(c);
    c.strokeStyle = GT.lo; c.lineWidth = 1; c.beginPath(); c.arc(50, 58.6, 1.6, Math.PI, 0); c.stroke();   // the staple
    padlock(c, open);
  }
  /* Open, as the owner's picture sees one: the lid thrown back, its inside
     facing us (bare boards, canvas, blue velvet, buttoned red velvet), its
     rounded edge standing at the top with the hasp hanging from it; below
     its hinge the box's inside from above, inside its rim: the back wall
     and the floor, lit when the prize has just come out of it. */
  function openBack(c, lit) {
    var F = [[19.5, 16.5], [80.5, 16.5], [78, 45], [22, 45]];
    /* the lid's inside */
    var ig = c.createLinearGradient(0, 16, 0, 45); ig.addColorStop(0, T.inner[0]); ig.addColorStop(1, T.inner[1]);
    c.fillStyle = ig; poly(c, F); c.fill();
    if (T.lining) {
      var IN = [[24, 20], [76, 20], [74.2, 41.5], [25.8, 41.5]];
      var lg = c.createLinearGradient(0, 20, 0, 41.5); lg.addColorStop(0, T.lining[1]); lg.addColorStop(0.5, T.lining[0]); lg.addColorStop(1, T.lining[1]);
      c.fillStyle = lg; poly(c, IN); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.5; c.stroke();
      if (LV >= 3) {
        /* buttoned: stitched diamonds, a gold button at each crossing */
        c.save(); poly(c, IN); c.clip();
        c.strokeStyle = 'rgba(70,0,10,.45)'; c.lineWidth = 0.4;
        for (var d = -60; d < 110; d += 7) { c.beginPath(); c.moveTo(d, 20); c.lineTo(d + 21.5, 41.5); c.stroke(); c.beginPath(); c.moveTo(d + 21.5, 20); c.lineTo(d, 41.5); c.stroke(); }
        c.restore();
        for (var by = 23.5; by < 41; by += 7) for (var bx = 28 + ((by - 23.5) / 7 % 2) * 3.5; bx < 73; bx += 7) {
          c.fillStyle = '#f6d36a'; ell(c, bx, by, 0.6, 0.6); c.fill();
        }
      } else if (LV === 2) {
        c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 0.5;
        [26, 31, 36].forEach(function (yy) { c.beginPath(); c.moveTo(25.6, yy); c.lineTo(74.4, yy); c.stroke(); });
      } else {
        c.strokeStyle = 'rgba(90,60,20,.35)'; c.lineWidth = 0.3;
        for (var sx = 27; sx < 74; sx += 3) { c.beginPath(); c.moveTo(sx, 20.5); c.lineTo(sx - 0.4, 41); c.stroke(); }
      }
    } else {
      c.strokeStyle = 'rgba(20,8,2,.55)'; c.lineWidth = 0.7;
      [24.5, 32.5, 39.5].forEach(function (yy) { var k = (yy - 16.5) / 28.5 * 2.5; c.beginPath(); c.moveTo(19.5 + k + 0.6, yy); c.lineTo(80.5 - k - 0.6, yy); c.stroke(); });
      knot(c, 34, 28.5, 0.8); knot(c, 64, 36, 0.7);
    }
    if (W >= 2) { c.strokeStyle = '#140600'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(29, 27); c.lineTo(34, 28.4); c.lineTo(37, 27.2); c.lineTo(42, 28.8); c.stroke(); }
    /* framed in metal along its sides and its hinge */
    c.strokeStyle = GT.dk; c.lineWidth = 3; c.lineJoin = 'round'; poly(c, F); c.stroke();
    c.strokeStyle = GT.mid; c.lineWidth = 2.1; poly(c, F); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.4;
    c.beginPath(); c.moveTo(19.8, 17.6); c.lineTo(22.3, 44); c.stroke();
    /* its rounded edge, now at the top, seen from outside: its boards, its
       end caps, the snow that stayed on it */
    var D = function () { c.beginPath(); c.moveTo(19, 17.5); c.lineTo(19, 11); c.quadraticCurveTo(19, 5, 26, 5); c.lineTo(74, 5); c.quadraticCurveTo(81, 5, 81, 11); c.lineTo(81, 17.5); c.closePath(); };
    var dg = c.createLinearGradient(0, 5, 0, 17.5); dg.addColorStop(0, T.wood[0]); dg.addColorStop(0.6, T.wood[1]); dg.addColorStop(1, T.wood[2]);
    D(); c.fillStyle = dg; c.fill();
    c.save(); D(); c.clip();
    c.strokeStyle = '#2e1406'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(19, 11.2); c.lineTo(81, 11.2); c.stroke();
    c.restore();
    D(); c.strokeStyle = '#2e1406'; c.lineWidth = 0.6; c.stroke();
    band(c, 19, 14.6, 81, 17.6);
    [-1, 1].forEach(function (s) {
      c.save(); if (s > 0) { c.translate(100, 0); c.scale(-1, 1); }
      c.fillStyle = mg(c, 19, 5, 27, 17);
      c.beginPath(); c.moveTo(19, 17.6); c.lineTo(19, 11); c.quadraticCurveTo(19, 5, 26, 5); c.lineTo(28.5, 5); c.lineTo(28.5, 8.2); c.lineTo(26.5, 8.2); c.quadraticCurveTo(22.6, 8.2, 22.6, 12); c.lineTo(22.6, 17.6); c.closePath(); c.fill();
      c.strokeStyle = GT.dk; c.lineWidth = 0.45; c.stroke();
      c.restore();
    });
    if (LV >= 2) [32.5, 67.5].forEach(function (x) { vband(c, x - 2, 5, x + 2, 17.6); });
    rust(c, [[26, 16, 2], [73, 9, 1.8]]);
    /* the hasp hangs from it, down over the lid's inside */
    vband(c, 46.8, 5, 53.2, 21);
    c.beginPath(); c.moveTo(45.4, 20); c.lineTo(54.6, 20); c.lineTo(54.6, 25); c.quadraticCurveTo(54.6, 27.2, 52.4, 27.2); c.lineTo(47.6, 27.2); c.quadraticCurveTo(45.4, 27.2, 45.4, 25); c.closePath();
    c.fillStyle = mg(c, 0, 20, 0, 27.2); c.fill(); c.strokeStyle = GT.dk; c.lineWidth = 0.5; c.stroke();
    c.fillStyle = '#2a1404'; c.fillRect(48.6, 22.4, 2.8, 2.6);
    rivet(c, 50, 8.4, 0.6);
    if (LV >= 2) { c.save(); c.translate(0, -31.4); crest(c); c.restore(); } else rivet(c, 50, 13, 0.6);
    /* the box's inside, from above, in its rim: the back wall, the floor */
    var bw = c.createLinearGradient(0, 45, 0, 55);
    if (T.lining) { bw.addColorStop(0, T.lining[1]); bw.addColorStop(0.55, T.lining[0]); bw.addColorStop(1, T.lining[1]); }
    else { bw.addColorStop(0, T.wood[1]); bw.addColorStop(0.55, T.inner[1]); bw.addColorStop(1, T.inner[0]); }
    c.fillStyle = bw; poly(c, [[22, 45], [78, 45], [80, 55], [20, 55]]); c.fill();
    c.fillStyle = 'rgba(10,3,0,.45)';                                  // the side walls, in their own shadow
    poly(c, [[22, 45], [25, 47.4], [24, 55], [20, 55]]); c.fill();
    poly(c, [[78, 45], [75, 47.4], [76, 55], [80, 55]]); c.fill();
    c.strokeStyle = 'rgba(10,3,0,.5)'; c.lineWidth = 0.5;
    c.beginPath(); c.moveTo(25, 47.4); c.lineTo(75, 47.4); c.stroke();     // where the back wall meets the floor
    if (!T.lining) { c.strokeStyle = 'rgba(10,3,0,.35)'; c.lineWidth = 0.35; [50.4, 53].forEach(function (yy) { c.beginPath(); c.moveTo(24.4, yy); c.lineTo(75.6, yy); c.stroke(); }); }
    /* the rim: the back edge's metal, and the sides' */
    c.strokeStyle = GT.dk; c.lineWidth = 1.8; c.beginPath(); c.moveTo(20, 55); c.lineTo(22, 45); c.lineTo(78, 45); c.lineTo(80, 55); c.stroke();
    c.strokeStyle = GT.mid; c.lineWidth = 1.1; c.stroke();
    if (lit) {
      /* light out of it: a glow on the floor, shafts going up, motes */
      var fl = c.createRadialGradient(50, 51, 1, 50, 50, 26);
      fl.addColorStop(0, 'rgba(255,244,190,1)'); fl.addColorStop(0.4, 'rgba(255,206,90,.6)'); fl.addColorStop(1, 'rgba(255,206,90,0)');
      c.fillStyle = fl; poly(c, [[22, 45], [78, 45], [80, 55], [20, 55]]); c.fill();
      c.save(); c.globalCompositeOperation = 'lighter';
      [[30, 38, 0.1], [42, 52, 0.14], [56, 64, 0.12], [66, 72, 0.08]].forEach(function (s) {
        var sg = c.createLinearGradient(0, 50, 0, 8); sg.addColorStop(0, 'rgba(255,226,140,' + s[2] + ')'); sg.addColorStop(1, 'rgba(255,226,140,0)');
        c.fillStyle = sg; poly(c, [[s[0], 50], [s[1], 50], [s[1] + 3, 8], [s[0] - 3, 8]]); c.fill();
      });
      c.restore();
      [[36, 40, 0.9], [61, 36, 1.1], [47, 31, 0.7], [70, 42, 0.7], [29, 33, 0.6]].forEach(function (p) { twinkle(c, p[0], p[1], p[2] * 1.6, '#fff6c8'); });
    }
  }
  function art(c, mode) {
    if (mode === 'open' || mode === 'empty') {
      shadow(c, 50, 91, 37, 3.2);
      openBack(c, mode === 'open');
      body(c, true);
      feet(c);
      return;
    }
    shadow(c, 50, 91, 37, 3.2);
    if (mode !== 'lift') {                            // 'closed', or 'shut': the same without its snow
      body(c, false);
      lid(c);
      icicles(c);
      if (mode === 'closed') snowCap(c);
      feet(c);
      if (LV >= 3) { twinkle(c, 27, 60, 1.3); twinkle(c, 72, 46, 1.1, '#fff6c0'); twinkle(c, 41, 35.5, 1); }
      return;
    }
    body(c, true);
    c.fillStyle = '#251106'; c.fillRect(20, 47, 60, 8.5);
    var gg = c.createRadialGradient(50, 52, 1, 50, 50, 34);
    gg.addColorStop(0, 'rgba(255,240,160,1)'); gg.addColorStop(0.3, 'rgba(255,210,90,.8)'); gg.addColorStop(1, 'rgba(255,210,90,0)');
    c.fillStyle = gg; c.fillRect(8, 30, 84, 30);
    c.save(); c.translate(50, 55); c.rotate(-0.05); c.translate(-50, -62); lid(c); c.restore();
    feet(c);
    twinkle(c, 18, 30, 1.8); twinkle(c, 84, 22, 1.5, '#fff6c0');
  }
  /* the same square as paintChest's, for both */
  function frame(c, S, mode, lv, fit) {
    c.scale(S / 100, S / 100);
    if (fit) {
      c.translate(50, 50);
      if (mode === 'open' || mode === 'empty') { c.scale(1.02, 1.02); c.translate(-50, -50.5); }   // open, its lid up to the top: 2..98 x 4..96
      else { c.scale(1.06, 1.06); c.translate(-50, -61); }                                       // shut, the chest's own box, 3..97 x 27..95
    }
    /* wider than tall, as a chest is */
    c.translate(50, 92); c.scale(1.14, 0.96); c.translate(-50, -92);
    LV = Math.max(0, Math.min(3, lv || 0));
    T = TIERS[LV]; GT = METAL[T.metal]; W = 3 - LV;
  }
  /* mode 'bare': shut, without its snow (the gift's window draws the snow
     itself, with paintChestSnow, to throw it off as it opens) */
  window.paintChestSnow = function (c, S, lv, fit) {
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    frame(c, S, 'closed', lv, fit); snowCap(c);
    c.restore();
  };
  window.paintChest = function (c, S, mode, lv, fit) {
    mode = mode || 'closed';
    c.save();
    c.lineJoin = 'round'; c.lineCap = 'round';
    frame(c, S, mode, lv, fit);
    art(c, mode === 'bare' ? 'shut' : mode);
    c.restore();
  };
})();
