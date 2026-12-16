/* ===========================================================
   js/medals.js — medallions (the owner, 16 Dec 2026)
   -----------------------------------------------------------
   Parts, all of one kind, come from the free gift, from frozen finds
   and from a rolling boulder broken by the snowball. Six make a
   medallion, the player choosing which. A medallion is put on one
   creature, and moved from one to another as they like: the creature
   rides with it. It is seen only in the menus (the creature's window,
   under its picture), never on the hill.

   The first is the Magnet: fish come from further away (1.6x the grab),
   golden fish a little (1.2x, under Mitten's 1.3 and Seal's 1.4). It
   does not stack on a creature that already reaches: the larger of the
   two is taken (Game.setMedal, game.js perk()).

   The save keeps { parts: n, own: { medalId: creatureId or '' } }: a
   medallion not in `own` has not been made; '' is made and on no one.
   =========================================================== */
var MEDAL_PARTS = 6;
var MEDALS = [
  { id: 'magnet', reach: 1.6, goldReach: 1.2 }
];
function medalById(id) {
  for (var i = 0; i < MEDALS.length; i++) if (MEDALS[i].id === id) return MEDALS[i];
  return null;
}
function medalFresh() { return { parts: 0, own: {} }; }
/* an old or a strange save: only what can be, every creature with at most one */
function medalAdopt(o, isCreature) {
  var m = medalFresh();
  if (!o || typeof o !== 'object') return m;
  m.parts = Math.max(0, Math.min(999, parseInt(o.parts, 10) || 0));
  var worn = {};
  if (o.own && typeof o.own === 'object')
    MEDALS.forEach(function (M) {
      if (!Object.prototype.hasOwnProperty.call(o.own, M.id)) return;
      var on = typeof o.own[M.id] === 'string' && isCreature(o.own[M.id]) ? o.own[M.id] : '';
      if (on && worn[on]) on = '';
      if (on) worn[on] = true;
      m.own[M.id] = on;
    });
  return m;
}
/* the medallion a creature wears, or '' */
function medalOn(m, creature) {
  if (!m || !m.own) return '';
  for (var k in m.own) if (m.own[k] === creature && medalById(k)) return k;
  return '';
}
function medalMade(m, id) { return !!(m && m.own && Object.prototype.hasOwnProperty.call(m.own, id)); }
/* parts drop only while there is a medallion still to make: once every
   one is made the gift and the finds give what they always gave */
function medalWanted(m) {
  return MEDALS.some(function (M) { return !medalMade(m, M.id); });
}
function medalMake(m, id) {
  if (!medalById(id) || medalMade(m, id) || m.parts < MEDAL_PARTS) return false;
  m.parts -= MEDAL_PARTS; m.own[id] = '';
  return true;
}
/* on this creature; off the one it was on, and whatever this one wore comes off */
function medalPut(m, id, creature) {
  if (!medalMade(m, id) || !creature) return false;
  for (var k in m.own) if (m.own[k] === creature) m.own[k] = '';
  m.own[id] = creature;
  return true;
}
function medalOff(m, id) {
  if (!medalMade(m, id)) return false;
  m.own[id] = '';
  return true;
}

/* ---- the pictures, painted once into a canvas for the menus ----
   paintMedal(c, S, id): a medallion; paintMedalEmpty(c, S): the place
   where one is missing (the owner chose the dashed outline, 16 Dec 2026);
   paintPart(c, S): one part, a sixth of a medallion; paintParts(c, S, n):
   the six places, n of them filled. */
(function () {
  var TAU = Math.PI * 2;
  function rimPath(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
  function metal(c, x, y, r, gold) {
    var g = c.createLinearGradient(x - r, y - r, x + r, y + r);
    if (gold) { g.addColorStop(0, '#fff3c4'); g.addColorStop(0.35, '#f1c04a'); g.addColorStop(0.7, '#c98a12'); g.addColorStop(1, '#8a5a06'); }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#d6e0ea'); g.addColorStop(0.7, '#9aa9b9'); g.addColorStop(1, '#66778a'); }
    return g;
  }
  function bail(c, x, y, R, S, gold) {               // the little ring it hangs by
    var by = y - R - S * 0.035, br = S * 0.06;
    c.lineWidth = S * 0.035; c.strokeStyle = 'rgba(20,40,70,.6)';
    rimPath(c, x, by, br); c.stroke();
    c.lineWidth = S * 0.022; c.strokeStyle = metal(c, x, by, br, gold);
    rimPath(c, x, by, br); c.stroke();
  }
  function rim(c, x, y, R, Ri, S, gold) {
    c.fillStyle = metal(c, x, y, R, gold); rimPath(c, x, y, R); c.fill();
    c.lineWidth = Math.max(1, S * 0.018); c.strokeStyle = 'rgba(16,36,66,.6)'; rimPath(c, x, y, R); c.stroke();
    for (var i = 0; i < 24; i++) {                    // a beaded edge
      var a = i / 24 * TAU, rr = (R + Ri) / 2;
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x + Math.cos(a) * rr - S * 0.004, y + Math.sin(a) * rr - S * 0.004, S * 0.012, 0, TAU); c.fill();
      c.fillStyle = 'rgba(30,50,80,.25)'; c.beginPath(); c.arc(x + Math.cos(a) * rr + S * 0.006, y + Math.sin(a) * rr + S * 0.006, S * 0.01, 0, TAU); c.fill();
    }
    c.lineWidth = Math.max(1, S * 0.014); c.strokeStyle = 'rgba(16,36,66,.45)'; rimPath(c, x, y, Ri); c.stroke();
  }
  function iceFace(c, x, y, Ri) {
    var g = c.createRadialGradient(x - Ri * 0.3, y - Ri * 0.35, Ri * 0.1, x, y, Ri);
    g.addColorStop(0, '#f2fbff'); g.addColorStop(0.6, '#bfe2f6'); g.addColorStop(1, '#86bfe3');
    c.fillStyle = g; rimPath(c, x, y, Ri); c.fill();
    c.save(); rimPath(c, x, y, Ri); c.clip();        // its recess: shade under the top of the rim
    c.lineWidth = Ri * 0.22; c.strokeStyle = 'rgba(30,80,130,.22)';
    c.beginPath(); c.arc(x, y + Ri * 0.08, Ri * 1.02, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
    c.restore();
  }
  function magnet(c, x, y, r) {                       // the horseshoe, as on the hill's find
    var w = r * 0.3, R = r * 0.42, cy = y + r * 0.12, top = y - r * 0.5;
    c.lineCap = 'butt';
    c.strokeStyle = '#5e0d13'; c.lineWidth = w + r * 0.08;
    c.beginPath(); c.moveTo(x - R, top + r * 0.2); c.lineTo(x - R, cy); c.arc(x, cy, R, Math.PI, 0, true); c.lineTo(x + R, top + r * 0.2); c.stroke();
    var mg = c.createLinearGradient(x - R - w, 0, x + R + w, 0);
    mg.addColorStop(0, '#f0525a'); mg.addColorStop(0.5, '#cc2630'); mg.addColorStop(1, '#a3161f');
    c.strokeStyle = mg; c.lineWidth = w;
    c.beginPath(); c.moveTo(x - R, top + r * 0.2); c.lineTo(x - R, cy); c.arc(x, cy, R, Math.PI, 0, true); c.lineTo(x + R, top + r * 0.2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = w * 0.22;
    c.beginPath(); c.moveTo(x - R - w * 0.22, top + r * 0.22); c.lineTo(x - R - w * 0.22, cy); c.arc(x, cy, R + w * 0.22, Math.PI, Math.PI * 1.35, true); c.stroke();
    [-1, 1].forEach(function (s) {                    // its ground steel ends
      var sg = c.createLinearGradient(x + s * R - w / 2, 0, x + s * R + w / 2, 0);
      sg.addColorStop(0, '#f4f7f9'); sg.addColorStop(0.5, '#b9c3cc'); sg.addColorStop(1, '#7f8b96');
      c.fillStyle = sg; c.fillRect(x + s * R - w / 2, top, w, r * 0.22);
      c.strokeStyle = 'rgba(30,40,50,.7)'; c.lineWidth = Math.max(0.8, r * 0.03); c.strokeRect(x + s * R - w / 2, top, w, r * 0.22);
    });
    for (var k = 0; k < 2; k++) {                    // the pull, two dotted arcs over the poles
      c.fillStyle = 'rgba(255,255,255,' + (0.85 - k * 0.35) + ')';
      for (var d = 0; d < 7; d++) {
        var ang = Math.PI * (1.15 + d * 0.7 / 6), rr = r * (0.62 + k * 0.22);
        c.beginPath(); c.arc(x + Math.cos(ang) * rr, top - r * 0.02 + Math.sin(ang) * rr * 0.55 + r * 0.25, Math.max(0.7, r * 0.04), 0, TAU); c.fill();
      }
    }
  }
  function enamel(c, x, y, Ri, a, b) {
    var g = c.createRadialGradient(x - Ri * 0.3, y - Ri * 0.35, Ri * 0.1, x, y, Ri);
    g.addColorStop(0, a); g.addColorStop(1, b);
    c.fillStyle = g; rimPath(c, x, y, Ri); c.fill();
  }
  function glint(c, x, y, Ri) {
    c.save(); rimPath(c, x, y, Ri); c.clip();
    c.fillStyle = 'rgba(255,255,255,.22)';
    c.beginPath(); c.ellipse(x - Ri * 0.35, y - Ri * 0.45, Ri * 0.55, Ri * 0.22, -0.6, 0, TAU); c.fill();
    c.restore();
  }
  window.paintMedal = function (c, S, id) {
    var x = S / 2, y = S * 0.54, R = S * 0.42, Ri = R * 0.76;
    bail(c, x, y, R, S, true);
    rim(c, x, y, R, Ri, S, true);
    if (id === 'magnet') {
      enamel(c, x, y, Ri, '#3d82d6', '#123a7a');
      magnet(c, x, y + Ri * 0.04, Ri * 0.9);
    } else {
      iceFace(c, x, y, Ri);
    }
    glint(c, x, y, Ri);
  };
  /* where a medallion is missing: its outline dashed, and a + to put one on */
  window.paintMedalEmpty = function (c, S) {
    var x = S / 2, y = S / 2, R = S * 0.42, p = R * 0.42;
    c.fillStyle = 'rgba(255,255,255,.55)'; rimPath(c, x, y, R); c.fill();
    c.lineWidth = Math.max(1.4, S * 0.03); c.setLineDash([S * 0.05, S * 0.035]); c.strokeStyle = '#2a64a8';
    rimPath(c, x, y, R); c.stroke(); c.setLineDash([]);
    c.lineCap = 'round'; c.lineWidth = p * 0.3;
    c.beginPath(); c.moveTo(x - p, y); c.lineTo(x + p, y); c.moveTo(x, y - p); c.lineTo(x, y + p); c.stroke();
  };
  function wedge(c, x, y, R, i, gap) {
    var a0 = -Math.PI / 2 + i / 6 * TAU + gap, a1 = a0 + TAU / 6 - gap * 2;
    c.beginPath(); c.moveTo(x + Math.cos((a0 + a1) / 2) * gap * R * 0.5, y + Math.sin((a0 + a1) / 2) * gap * R * 0.5);
    c.arc(x, y, R, a0, a1); c.closePath();
  }
  function partAt(c, x, y, R, Ri, S, i) {
    c.save(); wedge(c, x, y, R, i, 0.02); c.clip();
    c.fillStyle = metal(c, x, y, R, false); rimPath(c, x, y, R); c.fill();
    for (var b = 0; b < 24; b++) {
      var a = b / 24 * TAU, rr = (R + Ri) / 2;
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, S * 0.012, 0, TAU); c.fill();
    }
    iceFace(c, x, y, Ri);
    c.restore();
    c.lineWidth = Math.max(1, S * 0.016); c.strokeStyle = 'rgba(16,36,66,.6)'; wedge(c, x, y, R, i, 0.02); c.stroke();
    c.lineWidth = Math.max(1, S * 0.01); c.strokeStyle = 'rgba(16,36,66,.35)';
    var a0 = -Math.PI / 2 + i / 6 * TAU + 0.02; c.beginPath(); c.arc(x, y, Ri, a0, a0 + TAU / 6 - 0.04); c.stroke();
  }
  /* one part on its own: its point down, its arc up, tipped a little */
  window.paintPart = function (c, S) {
    var R = S * 0.8;
    c.save(); c.translate(S / 2, S * 0.93); c.rotate(-Math.PI / 6 + 0.12);
    partAt(c, 0, 0, R, R * 0.76, S, 0);
    c.restore();
  };
  /* part i of six where it sits in the whole, in a box of S (the parts'
     reveal: game.js prizeFx); and the six together, made whole */
  window.paintPartAt = function (c, S, i) {
    var R = S * 0.46; partAt(c, S / 2, S / 2, R, R * 0.76, S, i);
  };
  window.paintPartsWhole = function (c, S) {
    var x = S / 2, y = S / 2, R = S * 0.46, Ri = R * 0.76;
    rim(c, x, y, R, Ri, S, false); iceFace(c, x, y, Ri); glint(c, x, y, Ri);
  };
  window.paintParts = function (c, S, n) {
    var x = S / 2, y = S / 2, R = S * 0.46, Ri = R * 0.76;
    c.lineWidth = Math.max(1, S * 0.012); c.setLineDash([S * 0.025, S * 0.02]);
    c.strokeStyle = 'rgba(20,60,110,.45)'; c.fillStyle = 'rgba(255,255,255,.35)';
    for (var i = 0; i < 6; i++) { wedge(c, x, y, R, i, 0.02); c.fill(); c.stroke(); }
    c.setLineDash([]);
    for (i = 0; i < Math.min(6, n); i++) partAt(c, x, y, R, Ri, S, i);
  };
})();
