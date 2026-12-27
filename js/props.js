/* ===========================================================
   props.js — the things on the hill, as Ice Dasher draws them
   -----------------------------------------------------------
   Moved out of game.js unchanged (17 Dec 2026, SYSTEMS 263; the owner:
   "poti sa separi totul in fisiere aparte sa fie comod pe viitor de
   lucrat"): snow bridges, drifts, geysers, the snowball and the rolling
   boulder, finds, gifts, the sun, lanterns and koi, stones, trees and
   plants, the harbour, crevasses and spans, ramps, gates and fish, and
   the pictures they are kept in so they are painted once.

   game.js calls makeProps() once while it sets itself up, as it does
   makeCreatures() (creatures.js): what changes while the game runs (the
   world W, the view, the palette, the context being drawn into) is read
   through the object it gives at the moment of drawing; what the engine
   uses from here comes back on the object makeProps returns.
   Load this file before game.js.
   =========================================================== */
function makeProps(PX) {
  'use strict';
  /* the hill's things as low-poly 3D (js/lowpoly.js): on the hill only; absent, as drawn before */
  var LP = typeof LOWPOLY !== 'undefined' ? LOWPOLY : null;
  /* from game.js, as they are there */
  var CHUTE = PX.CHUTE, FADE = PX.FADE, PR = PX.PR, ROLL_R = PX.ROLL_R,
      RUSH_FRAMES = PX.RUSH_FRAMES, bankX = PX.bankX, biome = PX.biome, chuteAt = PX.chuteAt,
      chuteHere = PX.chuteHere, clamp = PX.clamp, clockGain = PX.clockGain, formOf = PX.formOf,
      frnd = PX.frnd, geyserPhase = PX.geyserPhase, geyserUp = PX.geyserUp, geyserUpF = PX.geyserUpF,
      hh = PX.hh, lerp = PX.lerp, lumOf = PX.lumOf, mixHex = PX.mixHex,
      nunEdge = PX.nunEdge, pal = PX.pal, rgbOf = PX.rgbOf, rr = PX.rr,
      scrX = PX.scrX, scrY = PX.scrY, zoneB = PX.zoneB, zoneLen = PX.zoneLen;
  /* read through PX while drawing, as game.js has them then: CRE, HILL, PAL, PLAYER_Y, PREP, SPARE, VIEW_H, VIEW_W, W, canvas, ctx, drawK, glowAt, paintCreature, skin */
  /* ---- the snow bridge ----
     You go UNDER it, and what you can see of yourself is your shadow. That
     was the idea from the start; it got lost when an attempt at an ice cave
     filled the frame with a blue slab and had to be torn out.

     The roof is opaque and the colour of the snow it is made of, taken from
     the stretch of hill it crosses so it is never a grey card dropped on a
     coloured world. It is drawn after the creature, so he is beneath it. */
  var ROOF_RGB = '18,22,28';
  function roofInk(B) {
    /* How hard to shade the roof so it takes the same share of the light on
       every stretch. Deriving the colour from the biome's own bank shade
       looked right and was invisible on the lava field, where the bank is
       already near-black: it changed the picture by two points out of 255. */
    var lum = (lumOf(B.iceTop) + lumOf(B.iceBot)) * 0.5;
    return clamp(0.23 * lum / Math.max(10, lum - 20), 0.18, 0.52);
  }

  /* The creature flattened to one colour and softened, for showing through
     the snow above him. Painted into a buffer and tinted with source-in
     rather than drawn twice: what has to show is his outline, not his
     markings. A plain dark oval stood in for this once and read as a
     thumbprint on the glass. */
  var shadeBuf = null, shadeSoft = null, SHADE = 132;
  /* It is a soft blur of him, so it need not be painted every frame:
     his outline is redrawn every third frame
     or when he turns, and the picture held in between. Painting the whole
     creature each frame was the costliest thing left under a bridge. */
  var shadeAt = -1e9, shadeAng = 0;
  function ballShade(x, y, r) {
    var g = PX.ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 1.15);
    g.addColorStop(0, 'rgba(32,54,79,.6)'); g.addColorStop(0.7, 'rgba(32,54,79,.45)'); g.addColorStop(1, 'rgba(32,54,79,0)');
    PX.ctx.fillStyle = g;
    PX.ctx.beginPath(); PX.ctx.arc(x, y, r * 1.15, 0, 6.2832); PX.ctx.fill();
  }
  function creatureShade(x, y, ang) {
    if (typeof document === 'undefined' || !document.createElement) return;
    /* Both buffers are kept in plain memory (willReadFrequently). Left to
       the browser, the first could be put on the graphics chip and the
       second not, and copying one into the other then waited for the chip
       to hand the picture back: on the OPPO A9 every frame under a bridge
       took 40-60 ms (measured 17 Nov 2026, SYSTEMS row 169). */
    if (!shadeBuf) {
      shadeBuf = document.createElement('canvas');
      shadeBuf.width = SHADE; shadeBuf.height = SHADE;
    }
    var c = shadeBuf.getContext('2d', { willReadFrequently: true });
    if (!c) return;
    if (!shadeSoft) { shadeSoft = document.createElement('canvas'); shadeSoft.width = shadeSoft.height = SHADE / 3; }
    if (Math.abs(PX.W.t - shadeAt) >= 3 || PX.W.t < shadeAt || Math.abs(ang - shadeAng) > 0.08) {
      shadeAt = PX.W.t; shadeAng = ang;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, SHADE, SHADE);
      c.lineJoin = 'round'; c.lineCap = 'round';
      c.save();
      c.translate(SHADE / 2, SHADE / 2);
      c.rotate(ang);
      PX.paintCreature(c, PX.skin || SKINS[0],
                    { ang: 0, wag: 0, gait: PX.W.t * 0.2, turn: 0,
                      scale: 1.2 * ((PX.skin || SKINS[0]).hill || 1), lift: 0, air: false, shield: -1, alt: PX.CRE.PLAYER_ALT });
      c.restore();
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = '#20364f';
      c.fillRect(0, 0, SHADE, SHADE);
      c.globalCompositeOperation = 'source-over';
      /* Softened by shrinking it to a third and letting it be stretched
         back: a blur filter on the main canvas cost 2.5 ms a frame. */
      var sc = shadeSoft.getContext('2d', { willReadFrequently: true });
      sc.clearRect(0, 0, SHADE / 3, SHADE / 3);
      sc.drawImage(shadeBuf, 0, 0, SHADE / 3, SHADE / 3);
    }
    PX.ctx.save();
    PX.ctx.globalAlpha = 0.6;
    PX.ctx.imageSmoothingEnabled = true;
    PX.ctx.drawImage(shadeSoft, x - SHADE / 2, y - SHADE / 2, SHADE, SHADE);
    PX.ctx.restore();
  }

  /* Players new to the hill read the old bridge as a wall: a flat band of
     the banks' own snow laid straight across the screen, edge to edge, with
     nothing to say the run carries on beneath it. It now has the shape of a
     snow bridge seen from above:
       - each mouth is an ARCH over the run, the snow thinning where the
         channel passes and anchored deep into the banks on either side;
       - under the near arch the ice falls into shadow, a dark opening you
         can see into before you reach it;
       - icicles hang off the near lip, which only an overhang has;
       - the run's own edges show faintly through the roof, so the way on
         is visible the whole way across.
     Nothing in it is built: it is snow, ice and shadow, like the rest. */
  var ARCH = 104, ARCH_K = 1;             // how far the mouth bows back over the run; ARCH_K: less for the short arches of a pair
  function archAt(x, my, dir, ph) {
    /* The edge of the roof at screen x. Over the banks it sits on the mouth
       line; over the run it bows back by ARCH, flat-topped and steep-sided
       so it reads as an opening rather than as a wave. dir is +1 for the
       near mouth (bows up the screen), -1 for the far one. */
    var d = PX.W.dist + (PX.PLAYER_Y - my);
    var cx = PX.VIEW_W / 2 + chuteAt(d) - chuteHere();
    var t = (x - cx) / (CHUTE * 0.94);
    var t2 = t * t, s = Math.abs(t) < 1 ? 1 - t2 * t2 * t2 : 0;
    return my - dir * ARCH * ARCH_K * s + Math.sin(x * 0.045 + ph) * 3;
  }
  function archPath(my, dir, ph, x0, x1, n) {
    var pts = [];
    n = n || 40;
    for (var k = 0; k <= n; k++) {
      var x = x0 + (x1 - x0) * k / n;
      pts.push([x, archAt(x, my, dir, ph)]);
    }
    return pts;
  }
  function tracePts(pts, dy) {
    PX.ctx.beginPath();
    for (var q = 0; q < pts.length; q++) {
      if (q) PX.ctx.lineTo(pts[q][0], pts[q][1] + (dy || 0));
      else PX.ctx.moveTo(pts[q][0], pts[q][1] + (dy || 0));
    }
  }
  /* The run's two edges between two screen heights, as a closed path. */
  function traceRun(top, bot) {
    var y, d;
    PX.ctx.beginPath();
    for (y = top; y <= bot; y += 10) { d = PX.W.dist + (PX.PLAYER_Y - y); PX.ctx.lineTo(bankX(d, -1), y); }
    for (y = bot; y >= top; y -= 10) { d = PX.W.dist + (PX.PLAYER_Y - y); PX.ctx.lineTo(bankX(d, 1), y); }
    PX.ctx.closePath();
  }

  /* The bridge is the costliest thing on the hill to paint: its shadows
     and the dark of its mouth are dozens of wide strokes laid across the
     whole run. Painted fresh every frame it nearly doubled the time a frame
     took (18 ms to 33 in Chrome, 38 under it), and the game stuttered as
     you came up to one. But nothing in it moves while it is on screen —
     it is fixed to the hill, and the hill only slides — so it is painted
     once into a picture and the picture is slid. Only the light of him
     underneath is painted each frame. While the palette is still turning
     (a fade between stretches) it is painted directly, since a picture
     would have to be made again every frame. */
  function drawBridges() {
    var B = pal(), ink = null;
    for (var i = 0; i < PX.W.objects.length; i++) {
      var o = PX.W.objects[i];
      if (o.t !== 'tunnel') continue;
      var yIn = scrY(o.d), yOut = scrY(o.d + o.span);
      if (yOut > PX.VIEW_H + 120 || yIn < -120) continue;
      if (ink === null) ink = roofInk(B);
      bridgeKind(o, B);
      /* Through a fade between stretches the palette turns every frame,
         so the bridge is not painted in it: it is the picture in the old
         palette and the picture in the new, the new laid over the old as
         the fade goes, the way the rocks and trees do it. Painting it
         fresh every frame of the fade was what still dropped a phone to
         15 a second there. The pictures are made in prepBridges(), before
         anything else in the frame takes its share of new pictures. */
      var S2 = roofSet(o, B, ink, false), F = FADING;
      if (F && S2.a && S2.b) {
        var a0 = PX.ctx.globalAlpha, an = a0 * F.t, ao = an >= 1 ? 1 : a0 * (1 - F.t) / (1 - an);
        PX.ctx.globalAlpha = ao; roofBlit(S2.a);
        PX.ctx.globalAlpha = an; roofBlit(S2.b);
        PX.ctx.globalAlpha = a0;
      } else if (S2.a || S2.b) roofBlit(S2.a || S2.b);
      else bridgeParts(o).forEach(function (P) { ARCH_K = P.bow || 1; paintBridge(P.o, B, ink, -20, PX.VIEW_W + 20, -60, PX.VIEW_H + 60, P.kind); ARCH_K = 1; });
      bridgeLight(o);
    }
  }
  /* The picture is made in the screen's terms at the moment it is made.
     Afterwards the hill has slid (W.dist), the camera has followed the
     chute sideways (chuteHere) and drawn back or leaned in with pace
     (VIEW_W and PLAYER_Y change with the zoom, every frame at speed): all
     of which only move the picture. The zoom first sat in its key, and on
     the phone the picture was made again every frame, which was slower
     than painting the bridge outright. */
  var ROOF_MARGIN = 0.18;                  // how far the picture runs past each side, a share of the screen
  /* Four kinds of bridge, one picked for each by where it stands: the
     snow bridge, an arch of clear blue glacier ice, an arch of the hill's
     own stone, and a pair of short snow or ice arches with open sky
     between them. They only look different: each covers the same stretch
     of run, so nothing about the hill changes. */
  var BRIDGE_KINDS = ['snow', 'snow', 'ice', 'rock', 'double'];
  function bridgeKind(o, B) {
    /* settled the first time it is drawn, and kept: on the lava field
       there is no clear ice to make an arch of, so it is stone there */
    if (!o._kind) {
      var k = o.kind || BRIDGE_KINDS[Math.floor(hh(Math.round(o.d || 0), 23) * BRIDGE_KINDS.length) % BRIDGE_KINDS.length];
      o._hot = !!(B && (B.ember || 0) > 0.3);
      if (o._hot && k === 'ice') k = 'rock';
      o._kind = k;
    }
    return o._kind;
  }
  function snowPatch(x, y, r, sd, col) {      // a patch of snow lying in a hollow: lumps, not a pill
    PX.ctx.fillStyle = col;
    PX.ctx.beginPath();
    for (var j = 0; j < 4; j++) {
      var a = hh(sd, j) * 6.2832, d = r * 0.55 * hh(sd, j + 4);
      PX.ctx.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.45, r * (0.35 + 0.35 * hh(sd, j + 8)), r * (0.18 + 0.16 * hh(sd, j + 12)),
                  (hh(sd, j + 16) - 0.5) * 0.8, 0, 6.2832);
    }
    PX.ctx.fill();
  }
  function bridgeParts(o) {
    var k = bridgeKind(o);
    if (k !== 'double') return [{ o: o, kind: k }];
    var inner = hh(Math.round(o.d || 0), 29) < 0.5 || o._hot ? 'snow' : 'ice', part = o.span * 0.38;
    var bow = Math.min(1, part * 0.36 / ARCH);
    return [{ o: { d: o.d, span: part, ph: o.ph }, kind: inner, bow: bow },
            { o: { d: o.d + o.span - part, span: part, ph: o.ph + 1.7 }, kind: inner, bow: bow }];
  }
  function roofBlit(R) { if (!R.dead) PX.ctx.drawImage(R.cv, 0, 0, R.pw, R.ph, R.x0 + roofDX(R), R.y0 + roofDY(R), R.w, R.h); }
  /* the pictures a bridge is drawn from this frame: one, or through a
     fade the old stretch's and the new one's; made only when build is set,
     at most one a frame, and out of the frame's share of new pictures */
  function roofSet(o, B, ink, build) {
    var budget = { n: build ? 1 : 0 }, F = FADING;
    if (!F) {
      var cur = roofPicture(o, B, ink, budget);
      if (cur && NEXT && NEXT !== B) roofPicture(o, NEXT, roofInk(NEXT), budget, true);   // the stretch about to come, ahead of its fade
      return { a: cur, b: null };
    }
    var to = roofPicture(o, F.to, roofInk(F.to), budget, true);
    return { a: roofPicture(o, F.from, roofInk(F.from), budget, true), b: to };
  }
  function prepBridges() {
    var B = pal();
    for (var i = 0; i < PX.W.objects.length; i++) {
      var o = PX.W.objects[i];
      if (o.t !== 'tunnel') continue;
      if (scrY(o.d + o.span) > PX.VIEW_H + 120 || scrY(o.d) < -120) continue;
      bridgeKind(o, B);
      roofSet(o, B, roofInk(B), true);
    }
  }
  function roofDX(R) { return (PX.VIEW_W - R.vw) / 2 - (chuteHere() - R.ch); }
  function roofDY(R) { return (PX.PLAYER_Y - R.py) + (PX.W.dist - R.dist); }
  function roofPicture(o, B, ink, budget, fading) {
    if (typeof document === 'undefined' || !PX.HILL) return null;
    var key = [B.snowA, B.rock, B.rockDark, B.cap, B.lip, ink.toFixed(3), PX.drawK, PX.SPARE, !!(LP && LP.bridge(null, 'on'))].join('|');
    var Rs = o._roofs || (o._roofs = []), R = null, i;
    for (i = 0; i < Rs.length; i++) if (Rs[i].key === key) { R = Rs[i]; break; }
    if (R) {
      var dx = roofDX(R);
      if (R.x0 + dx <= -4 && R.x0 + R.w + dx >= PX.VIEW_W + 4) return R;     // still covers the screen
      free({ s: R }); Rs.splice(i, 1); R = null;
    }
    if (!budget || budget.n <= 0 || spriteBudget <= 0) return null;
    if (!fading && FADING) return null;
    budget.n--; spriteBudget--;
    var m = PX.VIEW_W * ROOF_MARGIN, yIn = scrY(o.d), yOut = scrY(o.d + o.span);
    var x0 = -m - 20, x1 = PX.VIEW_W + m + 20, y0 = yOut - ARCH - 70, y1 = yIn + 240;
    R = spriteOf(x0, y0, x1, y1, function (ox, oy) {
      PX.ctx.save(); PX.ctx.translate(ox, oy);
      bridgeParts(o).forEach(function (P) { ARCH_K = P.bow || 1; paintBridge(P.o, B, ink, x0, x1, y0, y1, P.kind); ARCH_K = 1; });
      PX.ctx.restore();
    });
    if (!R) return null;
    R.key = key; R.ch = chuteHere(); R.dist = PX.W.dist; R.vw = PX.VIEW_W; R.py = PX.PLAYER_Y;
    Rs.push(R);
    while (Rs.length > 2) free({ s: Rs.shift() });                         // the oldest: the stretch behind
    return R;
  }
  /* him underneath, as light scattering up through the snow: inside the
     roof only */
  function bridgeLight(o0) {
    var parts = bridgeParts(o0);
    for (var pi = 0; pi < parts.length; pi++) { ARCH_K = parts[pi].bow || 1; bridgeLightUnder(parts[pi].o); ARCH_K = 1; }
  }
  function bridgeLightUnder(o) {
    var yIn = scrY(o.d), yOut = scrY(o.d + o.span);
    var py = PX.PLAYER_Y, pxx = scrX(PX.W.px);
    if (!(py < archAt(pxx, yIn, 1, o.ph) + 8 && py > archAt(pxx, yOut, -1, o.ph + 2) - 8)) return;
    var near = archPath(yIn, 1, o.ph, pxx - 110, pxx + 110, 12), far = archPath(yOut, -1, o.ph + 2, pxx - 110, pxx + 110, 12), k;
    PX.ctx.save();
    PX.ctx.beginPath();
    for (k = 0; k < far.length; k++) PX.ctx.lineTo(far[k][0], far[k][1]);
    for (k = near.length - 1; k >= 0; k--) PX.ctx.lineTo(near[k][0], near[k][1]);
    PX.ctx.closePath(); PX.ctx.clip();
    {
      var gl = PX.ctx.createRadialGradient(pxx, py, 4, pxx, py, 92);
      gl.addColorStop(0, 'rgba(176,214,242,.52)');
      gl.addColorStop(0.5, 'rgba(192,222,246,.28)');
      gl.addColorStop(1, 'rgba(206,232,250,0)');
      PX.ctx.fillStyle = gl;
      PX.ctx.beginPath(); PX.ctx.arc(pxx, py, 92, 0, 6.2832); PX.ctx.fill();
      /* rolling as a snowball, what shows through the roof is the ball,
         round, not the animal inside it (reported by the owner, 17 Nov
         2026: the creature's shape showed under a bridge mid-rush) */
      var rm = rollMorph();
      if (rm > 0.5) ballShade(pxx, py, rollRadius(PX.skin || SKINS[0]) * (0.62 + 0.38 * rm));
      else creatureShade(pxx, py, Math.atan2(PX.W.vx + (PX.W.carryV || 0), Math.max(PX.W.speed, 3)) * 0.85);
    }
    PX.ctx.restore();
  }
  /* The bridge itself, in screen terms, between X0..X1 and Y0..Y1. */
  function paintBridge(o, B, ink, X0, X1, Y0, Y1, kind) {
    kind = kind || 'snow';
    var yIn = scrY(o.d), yOut = scrY(o.d + o.span);
    var k, sh, nA = Math.max(40, Math.round(40 * (X1 - X0) / (PX.VIEW_W + 40)));
    var near = archPath(yIn, 1, o.ph, X0, X1, nA);
    var far = archPath(yOut, -1, o.ph + 2, X0, X1, nA);

    /* ---- the opening: shadow on the ice under the near arch ----
       Laid down first, under the roof. Clipped to the run so the banks
       are never smudged, and darkest right under the lip. */
    PX.ctx.save();
    traceRun(yIn - ARCH - 20, yIn + 100);
    PX.ctx.clip();
    PX.ctx.lineCap = 'round'; PX.ctx.lineJoin = 'round';
    PX.ctx.lineWidth = 8;
    for (sh = 0; sh < 18; sh++) {
      PX.ctx.strokeStyle = 'rgba(' + ROOF_RGB + ',' +
        Math.min(0.9, ink * 1.5 * Math.pow(1 - sh / 18, 1.5)).toFixed(3) + ')';
      tracePts(near, 3 + sh * 5);
      PX.ctx.stroke();
    }
    /* a cave, not a bridge: right under the lip the ice falls into a deep
       blue dark, the mouth you are riding into */
    PX.ctx.lineWidth = 12;
    for (sh = 0; sh < 4; sh++) {
      PX.ctx.strokeStyle = 'rgba(8,28,58,' + Math.min(0.75, ink * (2.6 - sh * 0.55)).toFixed(3) + ')';
      tracePts(near, 4 + sh * 8);
      PX.ctx.stroke();
    }
    PX.ctx.restore();

    /* ---- the roof ---- */
    PX.ctx.save();
    PX.ctx.beginPath();
    for (k = 0; k < far.length; k++) {
      if (k) PX.ctx.lineTo(far[k][0], far[k][1]); else PX.ctx.moveTo(far[k][0], far[k][1]);
    }
    for (k = near.length - 1; k >= 0; k--) PX.ctx.lineTo(near[k][0], near[k][1]);
    PX.ctx.closePath();
    /* lifted off the hill: a soft shadow falling towards you */
    PX.ctx.save();
    PX.ctx.shadowColor = 'rgba(' + ROOF_RGB + ',' + (ink * 0.9).toFixed(3) + ')';
    PX.ctx.shadowBlur = 30; PX.ctx.shadowOffsetY = 20;          // it stands high: the shadow falls further
    if (kind === 'ice') {                                  // clear blue glacier ice, paler towards the far side
      var ig0 = PX.ctx.createLinearGradient(0, yOut - ARCH, 0, yIn);
      ig0.addColorStop(0, '#dff4fd'); ig0.addColorStop(0.5, '#9fd4ee'); ig0.addColorStop(1, '#5fa9d6');
      PX.ctx.fillStyle = ig0;
    } else if (kind === 'rock') {                          // a natural arch of the hill's own stone
      var rg0 = PX.ctx.createLinearGradient(0, yOut - ARCH, 0, yIn);
      rg0.addColorStop(0, mixHex(B.rock, '#ffffff', 0.18)); rg0.addColorStop(0.6, B.rock); rg0.addColorStop(1, B.rockDark);
      PX.ctx.fillStyle = rg0;
    } else PX.ctx.fillStyle = B.snowA;
    PX.ctx.fill();
    PX.ctx.restore();
    PX.ctx.clip();
    /* in faces (lowpoly.js, a draft for the owner): the hump of them stands for the shading,
       the ridge and the kind's own marks below */
    var lowR = !!(LP && PX.HILL && LP.bridge(PX.ctx, 'roof', { o: o, kind: kind, B: B, near: near, far: far, X0: X0, X1: X1 }));
    if (!lowR) {

    /* Shaded into each mouth, where the drift curls over: the roof is
       rounded, not a card. */
    PX.ctx.lineWidth = 10;
    for (sh = 0; sh < 5; sh++) {
      PX.ctx.strokeStyle = 'rgba(' + ROOF_RGB + ',' + (ink * 0.42 * (1 - sh / 5)).toFixed(3) + ')';
      tracePts(near, -(5 + sh * 9)); PX.ctx.stroke();
      tracePts(far, 5 + sh * 9); PX.ctx.stroke();
    }
    /* the back of the hill: a lit ridge along the middle of the roof */
    var midY = (yIn + yOut) / 2;
    var rg = PX.ctx.createLinearGradient(0, midY - 60, 0, midY + 60);
    rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(0.5, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    PX.ctx.fillStyle = rg; PX.ctx.fillRect(X0 - 20, midY - 60, X1 - X0 + 40, 120);
    }

    /* The run showing through: its two edges, faint, the whole way
       across. This is what says the way on is under here. */
    var top = Math.max(yOut - ARCH, Y0), bot = Math.min(yIn + 10, Y1);
    var see = kind === 'ice' ? 1.6 : kind === 'rock' ? 0.7 : 1;      // ice lets more of it through
    traceRun(top, bot);
    PX.ctx.fillStyle = 'rgba(' + ROOF_RGB + ',' + (ink * 0.2 * see).toFixed(3) + ')';
    PX.ctx.fill();
    PX.ctx.strokeStyle = 'rgba(' + ROOF_RGB + ',' + Math.min(0.9, ink * 0.55 * see).toFixed(3) + ')';
    PX.ctx.lineWidth = 3;
    PX.ctx.stroke();

    /* Sastrugi: the ridges wind carves into hard snow, each a low
       crescent lit along its crest and blue in its lee. Pinned to
       distance, so they ride with the roof. */
    var st = 52, base = Math.floor((PX.W.dist + (PX.PLAYER_Y - bot)) / st) * st;
    PX.ctx.lineCap = 'round';
    var cxR = scrX(chuteAt(o.d + o.span / 2)), sdB = Math.floor(o.ph * 97), j2;
    if (lowR) { /* the faces are its marks */ } else if (kind === 'ice') {
      /* Glacier ice is banded where each summer's melt froze into it
         (ogives), bowed the way the ice flowed; split by crevasses along
         its length; dusted with snow in patches. */
      for (j2 = 1; j2 <= 7; j2++) {
        PX.ctx.strokeStyle = j2 % 2 ? 'rgba(255,255,255,.28)' : 'rgba(26,86,140,.16)';
        PX.ctx.lineWidth = j2 % 2 ? 12 : 7;
        tracePts(near, -(24 + j2 * (yIn - yOut) / 8)); PX.ctx.stroke();
      }
      for (j2 = 0; j2 < 4; j2++) {
        var kx = cxR + (hh(sdB, j2 + 600) - 0.5) * CHUTE * 2.2, ky0 = yIn - ARCH * 0.6, ky1 = yOut + 10;
        PX.ctx.strokeStyle = 'rgba(18,66,118,.4)'; PX.ctx.lineWidth = 1.6;
        PX.ctx.beginPath(); PX.ctx.moveTo(kx, ky0);
        for (var kq = 1; kq <= 6; kq++) PX.ctx.lineTo(kx + (hh(sdB + kq, j2 + 610) - 0.5) * 14 + kq * 2, lerp(ky0, ky1, kq / 6));
        PX.ctx.stroke();
      }
      for (j2 = 0; j2 < 9; j2++) {
        var px3 = cxR + (hh(sdB, j2 + 620) - 0.5) * CHUTE * 2.6, py3 = lerp(yOut - 20, yIn - ARCH * 0.5, hh(sdB, j2 + 630)), pr3 = 10 + hh(sdB, j2 + 640) * 22;
        snowPatch(px3, py3, pr3 * 1.3, sdB * 7 + j2, 'rgba(255,255,255,.7)');
      }
    } else if (kind === 'rock') {
      /* Stone laid down in beds, bowed with the arch; joints across the
         beds; snow lying in the hollows on its back. */
      for (j2 = 1; j2 <= 9; j2++) {
        PX.ctx.strokeStyle = j2 % 2 ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.14)';
        PX.ctx.lineWidth = j2 % 2 ? 2.4 : 1.6;
        tracePts(near, -(16 + j2 * (yIn - yOut) / 10)); PX.ctx.stroke();
      }
      for (j2 = 0; j2 < 12; j2++) {                     // knobs of harder stone standing out of it
        var nx2 = cxR + (hh(sdB, j2 + 730) - 0.5) * CHUTE * 2.6, ny2 = lerp(yOut, yIn - ARCH * 0.5, hh(sdB, j2 + 740)), nr = 6 + hh(sdB, j2 + 750) * 12;
        PX.ctx.fillStyle = 'rgba(0,0,0,.18)';
        PX.ctx.beginPath(); PX.ctx.ellipse(nx2 + nr * 0.25, ny2 + nr * 0.3, nr, nr * 0.7, 0.3, 0, 6.2832); PX.ctx.fill();
        PX.ctx.fillStyle = 'rgba(255,255,255,.16)';
        PX.ctx.beginPath(); PX.ctx.ellipse(nx2 - nr * 0.2, ny2 - nr * 0.2, nr * 0.75, nr * 0.5, 0.3, 0, 6.2832); PX.ctx.fill();
      }
      PX.ctx.strokeStyle = 'rgba(0,0,0,.2)'; PX.ctx.lineWidth = 1.4;
      for (j2 = 0; j2 < 14; j2++) {
        var jx = cxR + (hh(sdB, j2 + 660) - 0.5) * CHUTE * 2.6, jy = lerp(yOut, yIn - ARCH * 0.5, hh(sdB, j2 + 670));
        PX.ctx.beginPath(); PX.ctx.moveTo(jx, jy); PX.ctx.lineTo(jx + 3, jy + 10 + hh(sdB, j2 + 680) * 10); PX.ctx.stroke();
      }
      for (j2 = 0; j2 < 10; j2++) {
        var sx4 = cxR + (hh(sdB, j2 + 690) - 0.5) * CHUTE * 2.6, sy4 = lerp(yOut - 10, yIn - ARCH * 0.6, hh(sdB, j2 + 700)), sr4 = 9 + hh(sdB, j2 + 710) * 20;
        snowPatch(sx4 + 2, sy4 + 3, sr4 * 1.4, sdB * 5 + j2, 'rgba(' + ROOF_RGB + ',' + (ink * 0.35).toFixed(3) + ')');
        snowPatch(sx4, sy4, sr4 * 1.4, sdB * 5 + j2, B.cap || '#ffffff');
      }
    }
    for (var g2 = 0; g2 < (PX.SPARE || kind !== 'snow' || lowR ? 0 : 40); g2++) {      // looks only: not at low effects
      var gd = base + g2 * st, gy = scrY(gd);
      if (gy < top - 40 || gy > bot + 40) continue;
      var gk = Math.floor(gd / st);
      for (var gq = 0; gq < 3; gq++) {
        var gx = scrX(chuteAt(gd)) + (hh(gk, gq) - 0.5) * CHUTE * 2.6, gw = 18 + hh(gk, gq + 7) * 30, gh = 4 + hh(gk, gq + 11) * 5;
        var ga = (hh(gk, gq + 13) - 0.5) * 0.5;
        PX.ctx.strokeStyle = 'rgba(' + ROOF_RGB + ',' + (ink * 0.32).toFixed(3) + ')'; PX.ctx.lineWidth = 3;
        PX.ctx.beginPath(); PX.ctx.ellipse(gx + 1.5, gy + 2, gw, gh, ga, 0.15, Math.PI - 0.15); PX.ctx.stroke();
        PX.ctx.strokeStyle = 'rgba(255,255,255,.75)'; PX.ctx.lineWidth = 1.4;
        PX.ctx.beginPath(); PX.ctx.ellipse(gx, gy, gw, gh, ga, 0.25, Math.PI - 0.25); PX.ctx.stroke();
      }
    }

    /* The hill the cave runs under: stone breaking through the snow on
       its back, each lit on the upper left and dark below, with snow
       lying on top of it, and drifts banked against it. Pinned to the
       roof's own distance, so it rides with it. */
    for (var rk = 0; rk < (kind === 'snow' ? 7 : 0); rk++) {
      var u1 = hh(Math.floor(o.ph * 97), rk), u2 = hh(Math.floor(o.ph * 97), rk + 20);
      var rdd = o.d + o.span * (0.18 + 0.64 * u2), ry = scrY(rdd);
      var rxx = cxR + (u1 - 0.5) * CHUTE * 2.3, rr2 = 14 + hh(Math.floor(o.ph * 97), rk + 40) * 22;
      if (ry < top - 40 || ry > bot + 40) continue;
      PX.ctx.fillStyle = 'rgba(' + ROOF_RGB + ',' + (ink * 0.35).toFixed(3) + ')';          // its shadow on the snow
      PX.ctx.beginPath(); PX.ctx.ellipse(rxx + rr2 * 0.35, ry + rr2 * 0.45, rr2 * 1.15, rr2 * 0.75, 0, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = B.rockDark;
      PX.ctx.beginPath();
      for (var rq = 0; rq < 11; rq++) {
        var ra = rq / 11 * 6.2832, rrad = rr2 * (0.7 + 0.42 * hh(rk + 7, rq));
        var qx = rxx + Math.cos(ra) * rrad, qy = ry + Math.sin(ra) * rrad * 0.74;
        rq ? PX.ctx.lineTo(qx, qy) : PX.ctx.moveTo(qx, qy);
      }
      PX.ctx.closePath(); PX.ctx.fill();
      PX.ctx.save(); PX.ctx.clip();
      PX.ctx.fillStyle = B.rock;                                                              // the lit facets
      PX.ctx.beginPath(); PX.ctx.moveTo(rxx - rr2, ry - rr2); PX.ctx.lineTo(rxx + rr2 * 0.5, ry - rr2);
      PX.ctx.lineTo(rxx + rr2 * 0.15, ry + rr2 * 0.1); PX.ctx.lineTo(rxx - rr2 * 0.4, ry + rr2 * 0.35); PX.ctx.lineTo(rxx - rr2, ry + rr2 * 0.2); PX.ctx.closePath(); PX.ctx.fill();
      PX.ctx.strokeStyle = 'rgba(0,0,0,.25)'; PX.ctx.lineWidth = 1.2;                          // a crack across it
      PX.ctx.beginPath(); PX.ctx.moveTo(rxx - rr2 * 0.1, ry - rr2 * 0.6); PX.ctx.lineTo(rxx + rr2 * 0.1, ry); PX.ctx.lineTo(rxx + rr2 * 0.5, ry + rr2 * 0.4); PX.ctx.stroke();
      PX.ctx.fillStyle = B.cap || '#ffffff';                                                  // snow lying on it, in lumps
      PX.ctx.beginPath();
      PX.ctx.ellipse(rxx - rr2 * 0.25, ry - rr2 * 0.6, rr2 * 0.7, rr2 * 0.32, -0.2, 0, 6.2832);
      PX.ctx.ellipse(rxx + rr2 * 0.3, ry - rr2 * 0.55, rr2 * 0.45, rr2 * 0.26, 0.2, 0, 6.2832);
      PX.ctx.fill();
      PX.ctx.restore();
      PX.ctx.fillStyle = B.snowA;                                                             // a drift banked against it
      PX.ctx.beginPath(); PX.ctx.ellipse(rxx - rr2 * 0.75, ry + rr2 * 0.35, rr2 * 0.45, rr2 * 0.22, 0.4, 0, 6.2832); PX.ctx.fill();
    }

    PX.ctx.restore();

    /* ---- the face of the overhang ----
       Hanging down from the near lip over the run: the front of the
       rock and ice the cave is cut into, lit at the top and falling into
       blue shade, layered where the ice built up, so the roof has height
       and is not a sheet laid over the run. */
    var FACE = 58, cxF = scrX(chuteAt(o.d)), facePts = [];
    for (var fq = 0; fq <= 36; fq++) {
      var fxx = cxF - CHUTE * 1.02 + fq / 36 * CHUTE * 2.04;
      var ft = (fxx - cxF) / (CHUTE * 0.98), fs = Math.max(0, 1 - Math.pow(Math.abs(ft), 6));
      /* an arch cut into it: shallow over the middle of the run, the
         full height at the sides — the mouth, with its pillars */
      facePts.push([fxx, archAt(fxx, yIn, 1, o.ph), fs * (0.4 + 0.6 * Math.pow(Math.abs(ft), 2.5))]);
    }
    /* The dark inside, seen through the mouth: deepest right under the
       arch, falling away across the ice towards you. Laid down first, so
       the face sits over its top. This is what says you go IN there. */
    PX.ctx.save();
    traceRun(yIn - ARCH, yIn + FACE + 160);
    PX.ctx.clip();
    PX.ctx.lineCap = 'round'; PX.ctx.lineJoin = 'round'; PX.ctx.lineWidth = 5;
    for (var dk = 0; dk < 34; dk++) {                 // fine steps: no bands
      PX.ctx.strokeStyle = 'rgba(4,14,34,' + (0.5 * Math.pow(1 - dk / 34, 1.8)).toFixed(3) + ')';
      PX.ctx.beginPath();
      for (var fq0 = 0; fq0 <= 36; fq0++) {
        var fp0 = facePts[fq0];
        PX.ctx.lineTo(fp0[0], fp0[1] + FACE * fp0[2] - 6 + dk * 3.3);
      }
      PX.ctx.stroke();
    }
    /* and a glimpse of the way on, far inside: a faint blue glow of
       daylight at the other end */
    var glY = yIn + FACE * 0.4 + 10, glR = CHUTE * 0.6;
    var gl2 = PX.ctx.createRadialGradient(cxF, glY, 2, cxF, glY, glR);
    gl2.addColorStop(0, 'rgba(120,190,240,.28)'); gl2.addColorStop(1, 'rgba(120,190,240,0)');
    /* the whole round of it, out to where it has faded to nothing. It was
       laid in a box that stopped FACE + 80 under the arch, where the glow
       still had a sixth of its light: a straight edge across the dark under
       every bridge, a paler box that a dark stretch (Ashfall, the night)
       showed plainly (reported by the owner, 23 Nov 2026) */
    PX.ctx.fillStyle = gl2; PX.ctx.fillRect(cxF - glR, glY - glR, glR * 2, glR * 2);
    PX.ctx.restore();
    PX.ctx.beginPath();
    for (fq = 0; fq < facePts.length; fq++) PX.ctx.lineTo(facePts[fq][0], facePts[fq][1]);
    for (fq = facePts.length - 1; fq >= 0; fq--) PX.ctx.lineTo(facePts[fq][0], facePts[fq][1] + FACE * facePts[fq][2] + Math.sin(fq * 1.7 + o.ph) * 2.5 * facePts[fq][2]);
    PX.ctx.closePath();
    var fgr = PX.ctx.createLinearGradient(0, yIn - ARCH, 0, yIn + FACE);
    if (kind === 'ice') {
      fgr.addColorStop(0, '#e8f8ff'); fgr.addColorStop(0.45, '#7cc6ea'); fgr.addColorStop(0.8, '#2f7fb6'); fgr.addColorStop(1, '#1b4f7a');
    } else if (kind === 'rock') {
      fgr.addColorStop(0, mixHex(B.rock, '#ffffff', 0.3)); fgr.addColorStop(0.45, B.rock);
      fgr.addColorStop(0.8, B.rockDark); fgr.addColorStop(1, mixHex(B.rockDark, '#000000', 0.35));
    } else {
      fgr.addColorStop(0, '#e2f1fa'); fgr.addColorStop(0.45, '#8fb4cf'); fgr.addColorStop(0.8, '#4d6f8c'); fgr.addColorStop(1, '#2c445c');
    }
    PX.ctx.fillStyle = fgr; PX.ctx.fill();
    PX.ctx.save(); PX.ctx.clip();
    if (LP && PX.HILL && LP.bridge(PX.ctx, 'face', { o: o, kind: kind, B: B, pts: facePts, FACE: FACE })) facePts.lowF = true;
    for (var lay = 1; lay <= (facePts.lowF ? 0 : 5); lay++) {                                            // the layers: firn, then ice, a winter each
      PX.ctx.strokeStyle = lay % 2 ? 'rgba(255,255,255,.4)' : 'rgba(30,80,130,.28)';
      PX.ctx.lineWidth = lay % 2 ? 1.6 : 2.4;
      PX.ctx.beginPath();
      for (fq = 0; fq < facePts.length; fq++)
        PX.ctx.lineTo(facePts[fq][0], facePts[fq][1] + FACE * facePts[fq][2] * lay / 6 + Math.sin(fq * 0.9 + lay * 2 + o.ph) * 2);
      PX.ctx.stroke();
    }
    for (fq = 1; fq < facePts.length - 1; fq += 2) {                                // stone showing through the ice
      var hs2 = hh(fq, Math.floor(o.ph * 10)), fy0 = facePts[fq][1] + FACE * facePts[fq][2] * (0.35 + 0.4 * hs2);
      if (kind !== 'snow' || facePts.lowF || facePts[fq][2] < 0.3 || hs2 < 0.78) continue;
      var rw = 8 + hs2 * 14, rh = 6 + hs2 * 9;
      PX.ctx.fillStyle = 'rgba(40,58,80,.3)';
      PX.ctx.beginPath(); PX.ctx.ellipse(facePts[fq][0], fy0, rw * 0.7, rh * 0.7, hs2 - 0.5, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = 'rgba(200,225,245,.35)';
      PX.ctx.beginPath(); PX.ctx.ellipse(facePts[fq][0] - rw * 0.3, fy0 - rh * 0.4, rw * 0.5, rh * 0.3, -0.3, 0, 6.2832); PX.ctx.fill();
    }
    PX.ctx.restore();
    PX.ctx.strokeStyle = 'rgba(10,30,60,.45)'; PX.ctx.lineWidth = 2;                     // its bottom edge, over the dark
    PX.ctx.beginPath();
    for (fq = 0; fq < facePts.length; fq++) PX.ctx.lineTo(facePts[fq][0], facePts[fq][1] + FACE * facePts[fq][2] + Math.sin(fq * 1.7 + o.ph) * 2.5 * facePts[fq][2]);
    PX.ctx.stroke();

    /* ---- the lips ----
     The near mouth's edge is a cornice: the roof's snow rolled over the
     opening in a thick, lumpy lip, lit along its crest and blue in its
     own shade, with icicles hanging off it here and there, in twos and
     threes where the meltwater ran, each its own length. Now and then a
     stone shows through. It was a row of cobbles, which read as a wall
     built across the run; before that, a white line with a row of
     identical icicles, which read as teeth. */
    var seedL = Math.floor(o.ph * 131), cxIn = scrX(chuteAt(o.d));
    var x0L = cxIn - CHUTE * 1.04, x1L = cxIn + CHUTE * 1.04, NL = 44, CP = [];
    for (var cq = 0; cq <= NL; cq++) {
      var cxq = x0L + (x1L - x0L) * cq / NL;
      CP.push([cxq, archAt(cxq, yIn, 1, o.ph), hh(seedL, cq), hh(seedL, cq + 300)]);
    }
    var lipOn = CP[0][1] > Y0 && CP[0][1] < Y1;
    if (lipOn) {
      /* the icicles, under the lip */
      PX.ctx.lineCap = 'round';
      for (cq = 2; cq < (PX.SPARE ? 0 : NL - 1); cq++) {  // looks only: not at low effects
        if (CP[cq][2] > (kind === 'ice' ? 0.55 : kind === 'rock' ? 0.14 : 0.34)) continue;
        var nIc = 1 + Math.floor(CP[cq][3] * 3);
        for (var ci = 0; ci < nIc; ci++) {
          var icx = CP[cq][0] + ci * 4.2, il = (8 + hh(seedL + ci, cq + 40) * 24) * (ci ? 0.55 : 1), iw = 2 + hh(seedL + ci, cq + 60) * 2;
          var iy2 = CP[cq][1] + 5;
          PX.ctx.fillStyle = 'rgba(178,220,244,.92)';
          PX.ctx.beginPath(); PX.ctx.moveTo(icx - iw, iy2); PX.ctx.quadraticCurveTo(icx - iw * 0.35, iy2 + il * 0.6, icx + 0.3, iy2 + il);
          PX.ctx.quadraticCurveTo(icx + iw * 0.45, iy2 + il * 0.55, icx + iw, iy2); PX.ctx.closePath(); PX.ctx.fill();
          PX.ctx.strokeStyle = 'rgba(255,255,255,.9)'; PX.ctx.lineWidth = 0.9;
          PX.ctx.beginPath(); PX.ctx.moveTo(icx - iw * 0.5, iy2 + 1); PX.ctx.lineTo(icx - iw * 0.1, iy2 + il * 0.7); PX.ctx.stroke();
        }
      }
      /* a stone now and then, set in the face under the snow */
      for (cq = 3; cq < (kind === 'snow' ? NL - 2 : 0); cq += 5) {
        if (CP[cq][3] < 0.5) continue;
        var sr = 5 + CP[cq][2] * 6, sx2 = CP[cq][0], sy3 = CP[cq][1] + 5;
        PX.ctx.fillStyle = B.rockDark;
        PX.ctx.beginPath(); PX.ctx.ellipse(sx2, sy3, sr * 1.2, sr * 0.8, CP[cq][3] - 0.5, 0, 6.2832); PX.ctx.fill();
        PX.ctx.fillStyle = B.rock;
        PX.ctx.beginPath(); PX.ctx.ellipse(sx2 - sr * 0.3, sy3 - sr * 0.25, sr * 0.7, sr * 0.45, -0.4, 0, 6.2832); PX.ctx.fill();
      }
      /* the cornice: its shaded underside, then the snow, then its crest */
      PX.ctx.fillStyle = 'rgba(64,116,164,.55)';
      PX.ctx.beginPath(); PX.ctx.moveTo(CP[0][0], CP[0][1]);
      for (cq = 0; cq <= NL; cq++) PX.ctx.lineTo(CP[cq][0], CP[cq][1] + 6 + CP[cq][2] * 4);
      for (cq = NL; cq >= 0; cq--) PX.ctx.lineTo(CP[cq][0], CP[cq][1] - 4);
      PX.ctx.closePath(); PX.ctx.fill();
      var lipCol = kind === 'rock' ? B.rock : kind === 'ice' ? '#eefaff' : B.snowA, thick = kind === 'ice' ? 0.55 : 1;
      PX.ctx.fillStyle = lipCol;
      PX.ctx.beginPath(); PX.ctx.moveTo(CP[0][0], CP[0][1] - 8 * thick);
      for (cq = 0; cq <= NL; cq++) PX.ctx.lineTo(CP[cq][0], CP[cq][1] + (2 + CP[cq][3] * 3.5) * thick);
      for (cq = NL; cq >= 0; cq--) PX.ctx.lineTo(CP[cq][0], CP[cq][1] - 9 * thick);
      PX.ctx.closePath(); PX.ctx.fill();
      for (cq = 1; cq < NL; cq += 2) {                                  // rolled over in lumps
        var lr = (4 + CP[cq][2] * 5) * thick;
        PX.ctx.fillStyle = 'rgba(' + ROOF_RGB + ',' + (ink * 0.25).toFixed(3) + ')';
        PX.ctx.beginPath(); PX.ctx.arc(CP[cq][0] + 1.2, CP[cq][1] + 1.5, lr, 0, Math.PI); PX.ctx.fill();
        PX.ctx.fillStyle = lipCol;
        PX.ctx.beginPath(); PX.ctx.arc(CP[cq][0], CP[cq][1] - 0.5, lr, 0, 6.2832); PX.ctx.fill();
        if (kind === 'rock' && CP[cq][3] > 0.35) {                      // snow lying on the stones of the lip
          PX.ctx.fillStyle = B.cap || '#ffffff';
          PX.ctx.beginPath(); PX.ctx.ellipse(CP[cq][0] - lr * 0.15, CP[cq][1] - lr * 0.55, lr * 0.85, lr * 0.4, 0, 0, 6.2832); PX.ctx.fill();
        }
      }
      PX.ctx.strokeStyle = B.lip || 'rgba(255,255,255,.95)'; PX.ctx.lineWidth = 2;
      PX.ctx.beginPath();
      for (cq = 0; cq <= NL; cq++) PX.ctx.lineTo(CP[cq][0], CP[cq][1] - 6 - CP[cq][2] * 1.5);
      PX.ctx.stroke();
    }

    /* The far edge: the cornice curling over the way out, its shadow
       falling on the ice beyond it. */
    PX.ctx.save();
    traceRun(yOut - ARCH - 40, yOut + 20); PX.ctx.clip();
    PX.ctx.lineCap = 'round'; PX.ctx.lineJoin = 'round';
    for (sh = 0; sh < 4; sh++) {
      PX.ctx.strokeStyle = 'rgba(' + ROOF_RGB + ',' + (ink * 0.5 * (1 - sh / 4)).toFixed(3) + ')';
      PX.ctx.lineWidth = 6; tracePts(far, -6 - sh * 5); PX.ctx.stroke();
    }
    PX.ctx.restore();
    PX.ctx.fillStyle = kind === 'rock' ? B.rock : kind === 'ice' ? '#eefaff' : B.snowA;
    PX.ctx.beginPath(); PX.ctx.moveTo(far[0][0], far[0][1] + 6);
    for (var fxp = 0; fxp < far.length; fxp++) PX.ctx.lineTo(far[fxp][0], far[fxp][1] - 3 - hh(seedL + 3, fxp) * 5);
    for (fxp = far.length - 1; fxp >= 0; fxp--) PX.ctx.lineTo(far[fxp][0], far[fxp][1] + 6);
    PX.ctx.closePath(); PX.ctx.fill();
    PX.ctx.strokeStyle = B.lip || 'rgba(255,255,255,.95)'; PX.ctx.lineWidth = 2.5;
    PX.ctx.beginPath();
    for (fxp = 0; fxp < far.length; fxp++) PX.ctx.lineTo(far[fxp][0], far[fxp][1] - 3 - hh(seedL + 3, fxp) * 5);
    PX.ctx.stroke();
  }

  /* Deep, soft, wind-dumped snow, drawn as a heap of it (the owner, 21 Dec
     2026: "arata ca o pata colorata, nu are nici texturi nici efect de
     obiect"): its shadow thrown on the ice down and to the right, a darker
     seam where it sits on the ice, a body that bulges, lit from the top
     left like everything on the hill, lumps of powder heaped in it, grains
     that catch the light, and clods spilled at its edge. All in the stretch's own snow colours, so it is the same snow as
     the banks. Painted once into a picture (drawPictured): only that is
     drawn each frame. The patch is still the same circle he wades in. */
  function driftKey(P) { return P.snowA + P.bankShade + P.bankEdge + (P.shadow || '') + '|' + PX.drawK; }
  function drawDrift(x, y, o, B, bare) {
    var r = o.r, k;
    if (!bare && drawPictured(o, x, y, B, driftKey, function (P) {
      return spriteOf(-r * 1.3, -r * 1.12 - (LP ? r * 0.4 : 0), r * 1.5, r * 1.3, function (cx, cy) { drawDrift(cx, cy, o, P, 'pic'); });
    })) return;
    if (LP && PX.HILL && LP.drift(PX.ctx, x, y, o, B)) return;     // on the hill a heap of soft faces (lowpoly.js)
    var c = PX.ctx, seed = Math.round((o.ph || 0) * 1000), rnd = function (n) { return hh(seed, n); };
    var S = rgbOf(B.snowA), D = rgbOf(B.bankShade), E = rgbOf(B.bankEdge);
    function col(A, a) { return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + a + ')'; }
    function mix(A, Bc, t) { return [Math.round(A[0] + (Bc[0] - A[0]) * t), Math.round(A[1] + (Bc[1] - A[1]) * t), Math.round(A[2] + (Bc[2] - A[2]) * t)]; }
    var lit = mix(S, [255, 255, 255], 0.55), deep = mix(S, D, 0.75), mid = mix(S, D, 0.3);
    c.save();
    c.translate(x, y);
    /* its outline: rounded, not faceted (straight segments between wobbling
       radii came out as a spiky star, which reads as a splash) */
    var N = 20, pts = [], a, rr;
    for (k = 0; k < N; k++) {
      a = k / N * 6.2832;
      rr = r * (0.88 + 0.12 * Math.sin(k * 1.7 + o.ph));
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.76]);
    }
    function outline(s, dx, dy) {
      c.beginPath();
      c.moveTo((pts[N - 1][0] + pts[0][0]) / 2 * s + dx, (pts[N - 1][1] + pts[0][1]) / 2 * s + dy);
      for (var q = 0; q < N; q++) {
        var nx = pts[(q + 1) % N];
        c.quadraticCurveTo(pts[q][0] * s + dx, pts[q][1] * s + dy, (pts[q][0] + nx[0]) / 2 * s + dx, (pts[q][1] + nx[1]) / 2 * s + dy);
      }
      c.closePath();
    }
    /* the shadow it throws, soft at its edge: three rings fading out */
    var sx = SUN_DX * r * 0.22, sy = SUN_DY * r * 0.22;
    for (k = 0; k < 3; k++) { c.fillStyle = col(D, 0.16); outline(1 + k * 0.05, sx, sy); c.fill(); }
    /* the seam where it sits on the ice */
    c.fillStyle = col(deep, 0.75); outline(1.02, r * 0.02, r * 0.04); c.fill();
    /* the body, bulging: lit at its top left, in its own shade at the bottom right */
    var g = c.createRadialGradient(-r * 0.35, -r * 0.38, r * 0.05, 0, 0, r * 1.05);
    g.addColorStop(0, col(lit, 1)); g.addColorStop(0.4, col(S, 1)); g.addColorStop(0.75, col(mix(S, D, 0.45), 1)); g.addColorStop(1, col(mix(S, D, 0.85), 1));
    c.fillStyle = g; outline(1, 0, 0); c.fill();
    c.save(); outline(1, 0, 0); c.clip();
    /* lumps of powder heaped in it, the far ones first (what gives it its texture) */
    var L = [], nl = 7 + Math.floor(rnd(1) * 4);
    for (k = 0; k < nl; k++) {
      var la = rnd(k + 10) * 6.2832, lr = r * (0.15 + 0.55 * Math.sqrt(rnd(k + 30)));
      L.push([Math.cos(la) * lr, Math.sin(la) * lr * 0.74, r * (0.24 + 0.18 * rnd(k + 50))]);
    }
    L.sort(function (p, q) { return p[1] - q[1]; });
    for (k = 0; k < L.length; k++) {
      var lx = L[k][0], ly = L[k][1], ls = L[k][2];
      var sg = c.createRadialGradient(lx + ls * 0.25, ly + ls * 0.25, ls * 0.2, lx + ls * 0.25, ly + ls * 0.25, ls * 1.05);
      sg.addColorStop(0, col(D, 0.5)); sg.addColorStop(1, col(D, 0));          // its shade, down and to the right
      c.fillStyle = sg; c.beginPath(); c.ellipse(lx + ls * 0.25, ly + ls * 0.25, ls * 1.05, ls * 0.75, 0, 0, 6.2832); c.fill();
      var lg = c.createRadialGradient(lx - ls * 0.3, ly - ls * 0.35, 0, lx, ly, ls * 0.95);
      lg.addColorStop(0, col(lit, 1)); lg.addColorStop(0.55, col(S, 0.9)); lg.addColorStop(1, col(S, 0));
      c.fillStyle = lg; c.beginPath(); c.ellipse(lx, ly, ls, ls * 0.7, 0, 0, 6.2832); c.fill();
    }
    /* grain: specks of shade, and crystals that catch the light */
    for (k = 0; k < 34; k++) {
      var ga = rnd(k + 100) * 6.2832, gr = r * 0.95 * Math.sqrt(rnd(k + 140)), gx = Math.cos(ga) * gr, gy = Math.sin(ga) * gr * 0.76;
      if (k % 3) { c.fillStyle = col(D, 0.18 + 0.12 * rnd(k + 180)); c.beginPath(); c.arc(gx, gy, 0.8 + rnd(k + 200) * 1.4, 0, 6.2832); c.fill(); }
      else {
        var gs = 1 + rnd(k + 220) * 1.6;
        c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(gx, gy, gs * 0.6, 0, 6.2832); c.fill();
        if (k % 2 === 0) { c.fillRect(gx - gs * 1.6, gy - 0.35, gs * 3.2, 0.7); c.fillRect(gx - 0.35, gy - gs * 1.6, 0.7, gs * 3.2); }
      }
    }
    c.restore();
    /* its edge: bright along the lit side, soft and shaded along the other */
    c.save(); c.beginPath(); c.rect(-r * 0.2, -r * 0.2, r * 1.6, r * 1.4); c.clip();
    c.strokeStyle = col(deep, 0.55); c.lineWidth = Math.max(1, r * 0.03); outline(1, 0, 0); c.stroke();
    c.restore();
    c.save(); c.beginPath(); c.rect(-r * 1.3, -r * 1.2, r * 1.3, r * 1.1); c.clip();
    c.strokeStyle = col(lit, 0.95); c.lineWidth = Math.max(1.2, r * 0.035); outline(0.975, 0, 0); c.stroke();
    c.restore();
    /* clods of it spilled over the edge onto the ice */
    var nc = 6 + Math.floor(rnd(300) * 5);
    for (k = 0; k < nc; k++) {
      var ca = rnd(k + 310) * 6.2832, cr = r * (0.84 + 0.1 * rnd(k + 330)), cs = r * (0.035 + 0.04 * rnd(k + 350));
      var px = Math.cos(ca) * cr, py = Math.sin(ca) * cr * 0.76;
      c.fillStyle = col(deep, 0.55); c.beginPath(); c.ellipse(px + cs * 0.45, py + cs * 0.55, cs, cs * 0.7, 0, 0, 6.2832); c.fill();
      var cg = c.createRadialGradient(px - cs * 0.4, py - cs * 0.4, 0, px, py, cs);
      cg.addColorStop(0, col(lit, 1)); cg.addColorStop(1, col(mid, 1));
      c.fillStyle = cg; c.beginPath(); c.ellipse(px, py, cs, cs * 0.8, 0, 0, 6.2832); c.fill();
    }
    c.restore();
  }

  /* A meltwater geyser. It breathes before it goes, which is the whole
     fairness of it: you can see the next one coming from far enough back
     to lengthen your line and arrive after it has dropped. */
  /* A geyser comes up through the ice of the run itself, after the
     owner's sketch. Two kinds, one for each geyser by where it stands:
       - a burst: the ice round it smashed in a star: cracks running out,
         deep and blue, plates of ice heaved up at the hole's edge with
         their broken sides showing, shards strewn about;
       - a crater: the ice round it sunk in steps, cracked in rings and a
         few cracks running out, a crust of frozen spray on its rim with
         icicles hanging into the water.
     In the middle of each a hole of dark water, which rises as its turn
     comes, boils, swells into a blue dome, and then goes up: a roaring
     column of jets out of a boil of white foam, steam rolling off it.
     (A sinter cone and a terraced fountain came before these; the owner
     found them too much like a park fountain.) What it can hit is the
     same circle it always was. The ice is painted once into a picture;
     only water, steam and spray move. */
  var GEYSER_KINDS = ['ring', 'burst'];
  function geyserKind(o) {
    return o.kind || GEYSER_KINDS[Math.floor(hh(Math.round(o.d || 0) + Math.round(o.x || 0) * 7, 41) * 2) % 2];
  }
  /* where the water comes out, above the spot on the ice: the crater */
  function geyserTop(kind, r) {
    return kind === 'ring' ? { y: -r * 0.02, rx: r * 0.24, ry: r * 0.18 }
                           : { y: -r * 0.02, rx: r * 0.26, ry: r * 0.19 };
  }
  /* The geyser's colours, all from the stretch's own ice and snow (the
     owner, 21 Dec 2026: in some stretches it stood out in blue on a run of
     another colour): the run's ice, darker for cracks and water, paler for
     plates and frost. */
  function geyserTint(B) {
    B = B || PX.PAL || {};
    var Z = { I0: rgbOf(B.iceTop || '#b6e2f7'), I1: rgbOf(B.iceBot || '#8ccbec'), SN: rgbOf(B.snowA || '#f2f8fc'),
              WH: [255, 255, 255], DK: [4, 14, 24] };
    Z.mx = function (A, C, t) { return [Math.round(A[0] + (C[0] - A[0]) * t), Math.round(A[1] + (C[1] - A[1]) * t), Math.round(A[2] + (C[2] - A[2]) * t)]; };
    Z.rgb = function (A, a) { return a === undefined ? 'rgb(' + A.join(',') + ')' : 'rgba(' + A.join(',') + ',' + a + ')'; };
    Z.deep = Z.mx(Z.I1, Z.DK, 0.7); Z.dark = Z.mx(Z.I1, Z.DK, 0.4); Z.mid = Z.mx(Z.I1, Z.DK, 0.15);
    Z.pale = Z.mx(Z.I0, Z.WH, 0.45); Z.paler = Z.mx(Z.I0, Z.WH, 0.7);
    return Z;
  }
  /* The rift the water comes up through (the owner, 21 Dec 2026: "ca
     crapatura in traseu din care iese apa ... acuma parca este un cerc
     perfect", then "sa nu fie doar o crapatura"): cracks in the run's ice,
     each longer than it is wide, wandering a little, wide in the middle and
     closing to nothing at its ends, its edges broken in little zigzags.
     Four shapes, one a geyser by its seed: one rift; one with a branch off
     it (a Y); two side by side; three meeting in a star. The first always
     lies across the geyser's middle, where the column comes up. Worked out
     from the geyser's own seed, so its picture and its water agree.
     { parts: [{ top, bot (its far and near edges, end to end), pts (its
     outline), ang, half, W, at(u, v) }], and the first one's fields }. */
  function geyserRift(r, rnd) {
    function part(cx, cy, half, W, ang, sd) {
      var N = 14, bend = (rnd(sd + 50) - 0.5) * r * 0.3 * (half / r);
      var ca = Math.cos(ang), sa = Math.sin(ang), top = [], bot = [];
      var at = function (u, v) { return [cx + u * ca - v * sa, cy + u * sa + v * ca]; };
      for (var i = 0; i <= N; i++) {
        var t = i / N, u = -half + t * 2 * half;
        var v = (rnd(sd + i) - 0.5) * r * 0.08 + bend * Math.sin(Math.PI * t);
        var w = W * Math.pow(Math.sin(Math.PI * t), 0.65) * (0.75 + 0.5 * rnd(sd + 100 + i));
        var z1 = (i % 2 ? 1 : -0.4) * w * 0.3 * rnd(sd + 400 + i), z2 = (i % 2 ? -0.4 : 1) * w * 0.3 * rnd(sd + 450 + i);
        top.push(at(u, v - w - z1)); bot.push(at(u, v + w * 0.85 + z2));
      }
      return { top: top, bot: bot, pts: top.concat(bot.slice().reverse()), ang: ang, half: half, W: W, at: at };
    }
    var half = r * (0.85 + 0.2 * rnd(2300)), W = r * (0.18 + 0.06 * rnd(2310)), ang = (rnd(2200) - 0.5) * 0.7;
    var shape = Math.floor(rnd(2290) * 4), P = [], k;
    if (shape === 0) P.push(part(0, 0, half, W, ang, 2000));
    else if (shape === 1) {                           // a Y: a branch off its far half
      P.push(part(0, 0, half, W, ang, 2000));
      var side = rnd(2291) < 0.5 ? -1 : 1, ba = ang + side * (0.7 + 0.3 * rnd(2292)), bh = half * 0.5;
      var root = P[0].at(half * 0.35 * (rnd(2293) < 0.5 ? -1 : 1), 0);
      P.push(part(root[0] + Math.cos(ba) * bh * 0.9, root[1] + Math.sin(ba) * bh * 0.9, bh, W * 0.7, ba, 2500));
    } else if (shape === 2) {                         // two side by side
      P.push(part(0, 0, half * 0.8, W * 0.95, ang, 2000));
      var off = P[0].at(half * 0.35 * (rnd(2294) < 0.5 ? -1 : 1), W * 2.6 * (rnd(2295) < 0.5 ? -1 : 1));
      P.push(part(off[0], off[1], half * 0.6, W * 0.75, ang + (rnd(2296) - 0.5) * 0.5, 2500));
    } else {                                          // a star of three
      for (k = 0; k < 3; k++) {
        var a3 = ang + k * 2.094 + (rnd(2297 + k) - 0.5) * 0.4, h3 = half * (0.5 + 0.12 * rnd(2280 + k));
        P.push(part(Math.cos(a3) * h3 * 0.8, Math.sin(a3) * h3 * 0.8, h3, W * (k ? 0.8 : 1), a3, 2000 + k * 500));
      }
    }
    var R = P[0];
    return { parts: P, top: R.top, bot: R.bot, pts: R.pts, ang: R.ang, half: R.half, W: R.W, at: R.at, shape: shape };
  }
  /* all the parts' outlines as one path (they are wound alike: their union) */
  function riftPath(c, RF) {
    c.beginPath();
    RF.parts.forEach(function (p) {
      c.moveTo(p.pts[0][0], p.pts[0][1]);
      for (var i = 1; i < p.pts.length; i++) c.lineTo(p.pts[i][0], p.pts[i][1]);
      c.closePath();
    });
  }
  function geyserGround(r, rnd, lobe, kind, B, inPic) {
    var k, j, Z = geyserTint(B), rgb = Z.rgb, mx = Z.mx, c = PX.ctx, R = geyserRift(r, rnd);
    /* wet, darkened ice round it, drawn out along the rift. No shadow of its
       own: it is a hole in the ice of the run, not a thing lying on it (the
       owner, 21 Dec 2026: "un tot intreg cu traseul"). */
    c.save(); c.rotate(R.ang); c.scale(1.25, 0.75);
    var mg = c.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.1);
    mg.addColorStop(0, rgb(Z.dark, 0.3)); mg.addColorStop(1, rgb(Z.dark, 0));
    c.fillStyle = mg; c.beginPath(); c.arc(0, 0, r * 1.1, 0, 6.2832); c.fill();
    c.restore();
    /* the ice itself: air caught in it, and old fractures deep inside */
    for (k = 0; k < 16; k++) {
      var ba = rnd(k + 2500) * 6.2832, bd = r * (0.35 + 0.85 * Math.sqrt(rnd(k + 2520))), bs = 0.7 + rnd(k + 2540) * 1.8;
      var bx = Math.cos(ba) * bd, by = Math.sin(ba) * bd * 0.8;
      c.fillStyle = rgb(Z.paler, 0.12); c.beginPath(); c.arc(bx, by, bs, 0, 6.2832); c.fill();
      c.strokeStyle = rgb(Z.paler, 0.45); c.lineWidth = 0.6; c.beginPath(); c.arc(bx, by, bs, 3.6, 5.6); c.stroke();
    }
    c.lineCap = 'round';
    for (k = 0; k < 5; k++) {
      var fa = rnd(k + 2560) * 3.1416, fd = (rnd(k + 2570) - 0.5) * r * 1.4, fl = r * (0.4 + 0.5 * rnd(k + 2580));
      var fx = Math.cos(fa + 1.57) * fd, fy = Math.sin(fa + 1.57) * fd * 0.8;
      c.strokeStyle = rgb(Z.paler, 0.16); c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(fx - Math.cos(fa) * fl, fy - Math.sin(fa) * fl * 0.8);
      c.quadraticCurveTo(fx + (rnd(k + 2590) - 0.5) * r * 0.2, fy, fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl * 0.8); c.stroke();
    }
    /* frost where the spray fell and froze, thickest beside the rift */
    for (k = 0; k < 9; k++) {
      var ft = rnd(k + 2600), fs = rnd(k + 2610) < 0.5 ? -1 : 1, fp = R.at(-R.half + ft * 2 * R.half, fs * r * (0.18 + 0.3 * rnd(k + 2620)));
      c.save(); c.translate(fp[0], fp[1]);
      c.fillStyle = rgb(Z.paler, 0.22); lobe(r * (0.12 + 0.12 * rnd(k + 2630)), r * (0.08 + 0.08 * rnd(k + 2640)), 9, 0.3, 2650 + k * 10); c.fill();
      c.restore();
    }
    for (k = 0; k < 46; k++) {                               // its grains, catching the light
      var gt = rnd(k + 2700), gs = (rnd(k + 2710) - 0.5) * 2, gp = R.at(-R.half * 1.1 + gt * 2.2 * R.half, gs * r * 0.55 * (0.4 + rnd(k + 2720)));
      c.fillStyle = rgb(Z.paler, 0.35 + 0.5 * rnd(k + 2730));
      c.beginPath(); c.arc(gp[0], gp[1], 0.5 + rnd(k + 2740) * 0.9, 0, 6.2832); c.fill();
    }
    /* cracks off it: running on from its two ends, and out from its sides,
       dark and deep at the root, narrowing to nothing, lit along one lip */
    var crack = function (P, w0) {
      var L = [], Rr = [], n = P.length;
      for (var q = 0; q < n; q++) {
        var a1 = P[Math.min(q + 1, n - 1)], a2 = P[Math.max(q - 1, 0)];
        var dx = a1[0] - a2[0], dy = a1[1] - a2[1], dl = Math.hypot(dx, dy) || 1, w = w0 * (1 - q / (n - 1));
        L.push([P[q][0] - dy / dl * w, P[q][1] + dx / dl * w]); Rr.push([P[q][0] + dy / dl * w, P[q][1] - dx / dl * w]);
      }
      var g = c.createLinearGradient(P[0][0], P[0][1], P[n - 1][0], P[n - 1][1]);
      g.addColorStop(0, rgb(Z.deep)); g.addColorStop(1, rgb(Z.mid));
      c.fillStyle = g; c.beginPath(); c.moveTo(L[0][0], L[0][1]);
      for (q = 1; q < n; q++) c.lineTo(L[q][0], L[q][1]);
      for (q = n - 1; q >= 0; q--) c.lineTo(Rr[q][0], Rr[q][1]);
      c.closePath(); c.fill();
      c.strokeStyle = rgb(Z.paler, 0.7); c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(L[0][0], L[0][1] - 0.5); for (q = 1; q < n; q++) c.lineTo(L[q][0], L[q][1] - 0.5); c.stroke();
    };
    var run = function (from, a0, len, sd, w0) {
      var P = [from], aa = a0;
      for (var q = 1; q <= 5; q++) {
        aa += (rnd(sd + q) - 0.5) * 0.6;
        P.push([P[q - 1][0] + Math.cos(aa) * len / 5, P[q - 1][1] + Math.sin(aa) * len / 5 * 0.85]);
      }
      crack(P, w0);
      return P;
    };
    R.parts.forEach(function (pp, pi) {                // on from each rift's two ends
      var sc = pi ? 0.6 : 1;
      run(pp.top[0], pp.ang + Math.PI + (rnd(2800 + pi * 7) - 0.5) * 0.5, r * sc * (0.35 + 0.3 * rnd(2801 + pi * 7)), 2810 + pi * 40, r * 0.045 * sc);
      run(pp.top[pp.top.length - 1], pp.ang + (rnd(2820 + pi * 7) - 0.5) * 0.5, r * sc * (0.35 + 0.3 * rnd(2821 + pi * 7)), 2830 + pi * 40, r * 0.045 * sc);
    });
    for (k = 0; k < 7; k++) {
      var side = k % 2 ? 1 : -1, ei = 2 + Math.floor(rnd(k + 2840) * (R.top.length - 4));
      var from = side < 0 ? R.top[ei] : R.bot[ei], out = R.ang + side * 1.5708 + (rnd(k + 2850) - 0.5) * 0.9;
      var Pk = run(from, out, r * (0.25 + 0.4 * rnd(k + 2860)), 2870 + k * 10, r * (0.025 + 0.02 * rnd(k + 2880)));
      if (rnd(k + 2890) < 0.5) run(Pk[2], out + (rnd(k + 2895) < 0.5 ? -0.8 : 0.8), r * 0.18, 2900 + k * 10, r * 0.015);
    }
    /* slabs of ice heaved up along its edges, tipped towards it: the broken
       edge stands up and shows its side */
    for (k = 0; k < 3; k++) {
      var E = k === 1 ? R.bot : R.top, sg = k === 1 ? 1 : -1;
      var i0 = 2 + Math.floor(rnd(k + 2950) * (E.length - 7)), inner = [], outer = [];
      for (j = 0; j <= 3; j++) {
        var pe = E[i0 + j], o2 = R.at(0, sg * r * (0.12 + 0.1 * rnd(k * 5 + j + 2960)));
        inner.push([pe[0], pe[1]]);
        outer.push([pe[0] + o2[0] - R.at(0, 0)[0], pe[1] + o2[1] - R.at(0, 0)[1]]);
      }
      var th = r * (0.05 + 0.04 * rnd(k + 2980));
      var lifted = inner.map(function (pt) { return [pt[0], pt[1] - th]; });
      var plate = lifted.concat(outer.slice().reverse()), sideW = lifted.concat(inner.slice().reverse());
      var eg = c.createLinearGradient(0, -th - r * 0.2, 0, r * 0.2);
      eg.addColorStop(0, rgb(mx(Z.I1, Z.WH, 0.2))); eg.addColorStop(1, rgb(Z.dark));
      c.fillStyle = eg; polyPath(c, sideW); c.fill();
      var pg = c.createLinearGradient(-r, -r, r, r);
      pg.addColorStop(0, rgb(Z.pale)); pg.addColorStop(1, rgb(Z.I1));
      c.fillStyle = pg; polyPath(c, plate); c.fill();
      c.strokeStyle = rgb(Z.paler, 0.95); c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(lifted[0][0], lifted[0][1]); for (j = 1; j <= 3; j++) c.lineTo(lifted[j][0], lifted[j][1]); c.stroke();
      c.strokeStyle = rgb(Z.dark, 0.4); c.lineWidth = 0.9; polyPath(c, plate); c.stroke();
    }
    /* what is round the rift fades into the run's own ice at its edge, so it
       is part of the run rather than a disc laid on it (only in its picture:
       drawn straight onto a comic it would wipe what is under it) */
    if (inPic) {
      c.save(); c.rotate(R.ang); c.scale(1.2, 0.8); c.globalCompositeOperation = 'destination-in';
      var fm = c.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.3);
      fm.addColorStop(0, 'rgba(0,0,0,1)'); fm.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = fm; c.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 3.2);
      c.restore();
    }
    /* ---- the rifts ---- */
    var P = R.parts;
    /* the ice's broken edge round each, a hair proud of the run */
    c.fillStyle = rgb(Z.paler, 0.8);
    P.forEach(function (pp) {
      var m = pp.at(0, 0);
      polyPath(c, pp.pts.map(function (q) { return [m[0] + (q[0] - m[0]) * 1.06, m[1] + (q[1] - m[1]) * 1.1 - 0.6]; })); c.fill();
    });
    /* the water down in them, dark, lighter towards the near side */
    var down = R.at(0, R.W * 1.2), upp = R.at(0, -R.W * 1.2);
    var wg = c.createLinearGradient(upp[0], upp[1], down[0], down[1]);
    wg.addColorStop(0, rgb(mx(Z.I1, Z.DK, 0.9))); wg.addColorStop(0.6, rgb(mx(Z.I1, Z.DK, 0.62))); wg.addColorStop(1, rgb(mx(Z.I1, Z.DK, 0.38)));
    c.fillStyle = wg; riftPath(c, R); c.fill();
    c.save(); riftPath(c, R); c.clip();
    P.forEach(function (pp, pi) {
      /* the far wall: the thickness of the ice, seen down into the rift */
      var wall = pp.top.concat(pp.top.map(function (q) { return [q[0], q[1] + r * 0.11]; }).reverse());
      var u0 = pp.at(0, -pp.W * 1.2), m0 = pp.at(0, 0);
      var wl = c.createLinearGradient(u0[0], u0[1], m0[0], m0[1]);
      wl.addColorStop(0, rgb(Z.pale)); wl.addColorStop(1, rgb(Z.dark, 0.6));
      c.fillStyle = wl; polyPath(c, wall); c.fill();
      c.strokeStyle = rgb(Z.paler, 0.35); c.lineWidth = 0.6;          // layers in it
      for (k = 1; k <= 2; k++) {
        c.beginPath(); for (j = 0; j < pp.top.length; j++) c.lineTo(pp.top[j][0], pp.top[j][1] + r * 0.035 * k); c.stroke();
      }
      /* chips of ice floating in it */
      for (k = 0; k < (pi ? 2 : 4); k++) {
        var cp = pp.at(-pp.half * 0.6 + rnd(k + 3000 + pi * 30) * pp.half * 1.2, pp.W * 0.3 * (rnd(k + 3010 + pi * 30) - 0.2)), cs = r * (0.025 + 0.025 * rnd(k + 3020 + pi * 30));
        c.fillStyle = rgb(Z.paler, 0.85);
        polyPath(c, [[cp[0] - cs, cp[1]], [cp[0] - cs * 0.2, cp[1] - cs * 0.6], [cp[0] + cs, cp[1] - cs * 0.1], [cp[0] + cs * 0.2, cp[1] + cs * 0.5]]); c.fill();
      }
    });
    c.restore();
    /* their lips: the far one lit, the near one in shade, then a lit hair */
    c.lineJoin = 'round';
    P.forEach(function (pp) {
      c.strokeStyle = rgb(mx(Z.paler, Z.WH, 0.5), 1); c.lineWidth = 1.8;
      c.beginPath(); for (j = 0; j < pp.top.length; j++) c.lineTo(pp.top[j][0], pp.top[j][1] - 0.5); c.stroke();
      c.strokeStyle = rgb(Z.deep, 0.75); c.lineWidth = 1.5;
      c.beginPath(); for (j = 0; j < pp.bot.length; j++) c.lineTo(pp.bot[j][0], pp.bot[j][1] + 0.3); c.stroke();
      c.strokeStyle = rgb(Z.paler, 0.55); c.lineWidth = 0.7;
      c.beginPath(); for (j = 0; j < pp.bot.length; j++) c.lineTo(pp.bot[j][0], pp.bot[j][1] + 1.2); c.stroke();
    });
  }
  function drawGeyser(x, y, o, B) {
    var ph = geyserPhase(o), up = geyserUp(o), r = o.r, k, upF = geyserUpF();
    var t = up ? ph / upF : 0, h = up ? Math.sin(Math.PI * t) : 0;
    var w8 = up ? 1 : (ph - upF) / (1 - upF);       // build-up, 0 just after, 1 just before
    var kind = geyserKind(o), T = geyserTop(kind, r);
    var seed = o.d * 0.0137 + (o.x || 0) * 0.031;
    function rnd(i) { var v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); }
    function lobe(rx, ry, n, wob, off) {
      var P = [];
      for (var i = 0; i < n; i++) {
        var a = i / n * 6.2832, f = 1 - wob + wob * 2 * rnd(i + off);
        P.push([Math.cos(a) * rx * f, Math.sin(a) * ry * f]);
      }
      PX.ctx.beginPath();
      PX.ctx.moveTo((P[n - 1][0] + P[0][0]) / 2, (P[n - 1][1] + P[0][1]) / 2);
      for (i = 0; i < n; i++) {
        var q = P[(i + 1) % n];
        PX.ctx.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + q[0]) / 2, (P[i][1] + q[1]) / 2);
      }
      PX.ctx.closePath();
    }
    PX.ctx.save();
    PX.ctx.translate(x, y);
    var GB = B || PX.PAL || {}, Z = geyserTint(GB);
    /* its ice painted once into a picture in the stretch's colours, made
       again for the next stretch and crossfaded through the change, as the
       stones are (drawPictured); the key had no colours in it, so it kept
       the first stretch's blue for good */
    function groundKey(P) { return 'geyser|' + kind + '|' + P.iceTop + P.iceBot + P.snowA + '|' + PX.drawK; }
    function groundPic(P) {
      return spriteOf(-r * 1.5, -r * 1.3, r * 1.5, r * 1.3, function (ox, oy) {
        PX.ctx.save(); PX.ctx.translate(ox, oy); geyserGround(r, rnd, lobe, kind, P, true);
        if (LP && PX.HILL) LP.geyser(PX.ctx, geyserRift(r, rnd), r, P, o);      // its lips broken into plates of ice (lowpoly.js)
        PX.ctx.restore();
      });
    }
    if (up) {
      /* the column's shadow, thrown down the hill along the ice; laid
         down before the geyser itself, which stands in it */
      var SL = r * (0.6 + 1.2 * h) - T.y * 0.6, sw = T.rx * 1.6;
      PX.ctx.save(); PX.ctx.rotate(Math.atan2(SUN_DY, SUN_DX));
      PX.ctx.fillStyle = 'rgba(30,70,110,' + (0.16 * h).toFixed(3) + ')';
      PX.ctx.beginPath(); PX.ctx.moveTo(r * 0.2, -sw);
      PX.ctx.bezierCurveTo(SL * 0.5, -sw * 1.1, SL * 0.85, -sw * 1.6, SL, -sw * 0.8);
      PX.ctx.quadraticCurveTo(SL + sw * 1.5, 0, SL, sw * 0.8);
      PX.ctx.bezierCurveTo(SL * 0.85, sw * 1.6, SL * 0.5, sw * 1.1, r * 0.2, sw);
      PX.ctx.closePath(); PX.ctx.fill();
      PX.ctx.restore();
    }
    if (!drawPictured(o, 0, 0, GB, groundKey, groundPic)) {
      geyserGround(r, rnd, lobe, kind, GB, false);
      if (LP && PX.HILL) LP.geyser(PX.ctx, geyserRift(r, rnd), r, GB, o);
    }

    /* the water in the crater: rising as its turn comes, rippling faster,
       boiling, then swelling into a dome — the warning from far up the hill */
    /* in the rift (geyserRift), as its picture has it: rising along it as
       its turn comes, rippling faster, boiling */
    var RF = geyserRift(r, rnd), lv = 0.35 + 0.65 * w8, NP = RF.parts.length;
    PX.ctx.save(); riftPath(PX.ctx, RF); PX.ctx.clip();
    RF.parts.forEach(function (pp, pi) {
      var m = pp.at(0, 0);
      PX.ctx.save(); PX.ctx.translate(m[0], m[1]); PX.ctx.rotate(pp.ang);
      var wg = PX.ctx.createRadialGradient(-pp.half * 0.2 * lv, -pp.W * 0.4, 0.5, 0, 0, pp.half * lv);
      wg.addColorStop(0, Z.rgb(Z.mx(Z.I0, Z.WH, 0.3), (0.4 + 0.5 * w8).toFixed(2)));
      wg.addColorStop(1, Z.rgb(Z.mx(Z.I1, Z.DK, 0.3), (0.25 + 0.45 * w8).toFixed(2)));
      PX.ctx.fillStyle = wg;
      PX.ctx.beginPath(); PX.ctx.ellipse(0, 0, pp.half * lv, pp.W * 1.8, 0, 0, 6.2832); PX.ctx.fill();
      if (!up && w8 > 0.35) {                         // boiling, all along it
        var nb = Math.round((3 + 7 * (w8 - 0.35)) * (pi ? 0.6 : 1));
        for (k = 0; k < nb; k++) {
          var bp = (PX.W.t * (0.04 + 0.05 * w8) + rnd(k + 150 + pi * 20)) % 1;
          var bu = (rnd(k + 170 + pi * 20) - 0.5) * 1.6 * pp.half * lv, bv = (rnd(k + 190 + pi * 20) - 0.5) * pp.W;
          PX.ctx.strokeStyle = 'rgba(235,250,255,' + (0.9 * (1 - bp)).toFixed(2) + ')'; PX.ctx.lineWidth = 0.8;
          PX.ctx.beginPath(); PX.ctx.arc(bu, bv, 0.6 + bp * (1.2 + 1.5 * w8), 0, 6.2832); PX.ctx.stroke();
        }
      }
      if (up) {                                       // erupting: white water filling it, churning
        var fz2 = Math.floor(PX.W.t / 4) % 3;
        PX.ctx.fillStyle = 'rgba(255,255,255,' + (0.55 + 0.35 * h).toFixed(2) + ')';
        PX.ctx.beginPath(); PX.ctx.ellipse(0, 0, pp.half * (0.85 + 0.15 * h), pp.W * 1.6, 0, 0, 6.2832); PX.ctx.fill();
        PX.ctx.fillStyle = 'rgba(200,226,240,.7)';
        for (k = 0; k < 6; k++) {
          var fu = (rnd(k + 600 + pi * 10 + fz2 * 50) - 0.5) * 1.7 * pp.half, fv = (rnd(k + 620 + pi * 10 + fz2 * 50) - 0.5) * pp.W;
          PX.ctx.beginPath(); PX.ctx.arc(fu, fv, pp.W * (0.25 + 0.3 * rnd(k + 640 + fz2 * 50)), 0, 6.2832); PX.ctx.fill();
        }
      }
      PX.ctx.restore();
    });
    PX.ctx.restore();
    if (up) {
      /* water spurting out all along the rifts, not only up the column:
         jets of spray leaping and falling, each in its own time */
      PX.ctx.lineCap = 'round';
      RF.parts.forEach(function (pp, pi) {
        for (k = 0; k < 4; k++) {
          var ju = (-0.75 + k * 0.5 + (rnd(k + 700 + pi * 10) - 0.5) * 0.2) * pp.half;
          var jp = pp.at(ju, 0), jph = PX.W.t * (0.21 + 0.07 * rnd(k + 710 + pi * 10)) + rnd(k + 720 + pi * 10) * 6.28;
          var jh = r * (0.35 + 0.45 * rnd(k + 730 + pi * 10)) * (0.4 + 0.6 * h) * (0.55 + 0.45 * Math.sin(jph));
          if (jh < 2) continue;
          var jw = r * (0.07 + 0.04 * rnd(k + 740 + pi * 10)), lean = (rnd(k + 750 + pi * 10) - 0.5) * jh * 0.5;
          PX.ctx.strokeStyle = 'rgba(184,214,234,.75)'; PX.ctx.lineWidth = jw * 1.5;
          PX.ctx.beginPath(); PX.ctx.moveTo(jp[0] + 1, jp[1]); PX.ctx.quadraticCurveTo(jp[0] + lean * 0.3 + 1, jp[1] - jh * 0.6, jp[0] + lean + 1, jp[1] - jh); PX.ctx.stroke();
          PX.ctx.strokeStyle = 'rgba(255,255,255,.95)'; PX.ctx.lineWidth = jw;
          PX.ctx.beginPath(); PX.ctx.moveTo(jp[0], jp[1]); PX.ctx.quadraticCurveTo(jp[0] + lean * 0.3, jp[1] - jh * 0.6, jp[0] + lean, jp[1] - jh); PX.ctx.stroke();
          for (var dq = 0; dq < 3; dq++) {             // its drops, flung off the top and falling back
            var dp2 = (PX.W.t * 0.05 + rnd(k * 3 + dq + 760 + pi * 20)) % 1, dsd = (rnd(k * 3 + dq + 780) - 0.5) * jh * 0.8;
            PX.ctx.fillStyle = 'rgba(240,250,255,' + (0.9 * (1 - dp2)).toFixed(2) + ')';
            PX.ctx.beginPath(); PX.ctx.arc(jp[0] + lean + dsd * dp2, jp[1] - jh + jh * 0.9 * dp2 * dp2 - jh * 0.3 * Math.sin(Math.PI * dp2), 0.8 + rnd(k + dq + 790) * 1.1, 0, 6.2832); PX.ctx.fill();
          }
        }
      });
    }
    /* the dome and the column come up from its middle */
    PX.ctx.translate(0, T.y);
    var vr = T.rx, vy = T.ry;
    if (!up && w8 > 0.86) {                           // the blue dome, the instant before
      var dm = (w8 - 0.86) / 0.14, dr = vr * (0.6 + 0.9 * dm);
      var dg = PX.ctx.createRadialGradient(-dr * 0.3, -dr * 0.4 - dm * 3, 0.5, 0, -dm * 3, dr);
      dg.addColorStop(0, Z.rgb(Z.paler, 0.95)); dg.addColorStop(0.5, Z.rgb(Z.I1, 0.9)); dg.addColorStop(1, Z.rgb(Z.mx(Z.I1, Z.DK, 0.3), 0.75));
      PX.ctx.fillStyle = dg;
      PX.ctx.beginPath(); PX.ctx.ellipse(0, -dm * 3, dr, dr * 0.8, 0, 0, 6.2832); PX.ctx.fill();
    }
    /* steam, always: thin when it sleeps, thick as it wakes, rolling off
       up the hill, lit on its upper left */
    /* asleep, it breathes out of the rifts all along them, wisps rising
       from here and there in the cracks (the owner, 21 Dec 2026: "pana cat
       apa nu iese - sa iasa aburi din crapatura"); erupting, round the column */
    if (up) {
      for (k = 0; k < 7; k++) {
        var sp = (PX.W.t * 0.006 + rnd(k + 210)) % 1;
        var sx = (rnd(k + 230) - 0.5) * r * 0.4 + Math.sin(sp * 4 + k) * r * 0.15 - sp * r * 0.35, sy = -sp * r * (1.1 + 0.8 * h);
        var srr = r * (0.16 + sp * 0.4) * 1.4, sal = (1 - sp) * 0.5;
        var sg = PX.ctx.createRadialGradient(sx - srr * 0.3, sy - srr * 0.3, 0, sx, sy, srr);
        sg.addColorStop(0, 'rgba(255,255,255,' + sal.toFixed(2) + ')');
        sg.addColorStop(0.6, 'rgba(226,236,244,' + (sal * 0.7).toFixed(2) + ')');
        sg.addColorStop(1, 'rgba(206,222,236,0)');
        PX.ctx.fillStyle = sg;
        PX.ctx.beginPath(); PX.ctx.arc(sx, sy, srr, 0, 6.2832); PX.ctx.fill();
      }
    } else {
      /* vents along the rifts, each breathing out a stream of steam: puffs
         leaving it one after another, swelling, curling and thinning as
         they rise, thicker the nearer it is to going up */
      var NV = 2 + NP + Math.round(2 * w8), sa2 = 0.75 + 0.25 * w8;
      for (var v2 = 0; v2 < NV; v2++) {
        var vq = RF.parts[v2 % NP], vo = vq.at((rnd(v2 + 240) - 0.5) * 1.4 * vq.half, 0);
        var vx = vo[0], vy2 = vo[1] - T.y, rate = 0.011 + 0.006 * rnd(v2 + 250) + 0.01 * w8;
        var bg = PX.ctx.createRadialGradient(vx, vy2, 0, vx, vy2, r * 0.16);        // the breath at its mouth
        bg.addColorStop(0, 'rgba(255,255,255,' + (0.8 * sa2).toFixed(2) + ')'); bg.addColorStop(1, 'rgba(255,255,255,0)');
        PX.ctx.fillStyle = bg; PX.ctx.beginPath(); PX.ctx.ellipse(vx, vy2, r * 0.16, r * 0.09, 0, 0, 6.2832); PX.ctx.fill();
        for (var j2 = 0; j2 < 5; j2++) {
          var sp = (PX.W.t * rate + j2 / 5 + rnd(v2 + 260)) % 1;
          var curl = Math.sin(PX.W.t * 0.05 + sp * 5 + v2 * 1.7) * r * 0.12 * sp;
          var sx = vx + curl - sp * r * 0.25, sy = vy2 - sp * r * (0.75 + 0.35 * w8);
          var srr = r * (0.08 + 0.3 * sp), sal = Math.min(1, sp * 4) * Math.pow(1 - sp, 0.7) * sa2;
          var sg = PX.ctx.createRadialGradient(sx - srr * 0.3, sy - srr * 0.3, 0, sx, sy, srr);
          sg.addColorStop(0, 'rgba(255,255,255,' + sal.toFixed(2) + ')');
          sg.addColorStop(0.5, 'rgba(240,246,250,' + (sal * 0.8).toFixed(2) + ')');
          sg.addColorStop(1, 'rgba(214,228,240,0)');
          PX.ctx.fillStyle = sg;
          PX.ctx.beginPath(); PX.ctx.arc(sx, sy, srr, 0, 6.2832); PX.ctx.fill();
        }
      }
    }

    if (up) {
      /* Erupting. The column leaps from the crater or the hole, lit on the
         sun's side and grey on the other, and bursts at the top into spray
         and a cloud of steam; out of the ice it roars up in several jets
         from a boil of white foam. */
      var H = r * (0.6 + 1.8 * h), bw = vr * 1.0;
      {
        /* the boil of white water round its foot, churning */
        var fz = Math.floor(PX.W.t / 5) % 4;
        PX.ctx.fillStyle = 'rgba(150,186,212,.8)';
        lobe(vr * (1.55 + 0.3 * h), vy * (1.6 + 0.3 * h), 22, 0.12, 500 + fz * 30); PX.ctx.fill();
        PX.ctx.save(); PX.ctx.translate(-1.5, -2);
        PX.ctx.fillStyle = 'rgba(255,255,255,.95)';
        lobe(vr * (1.35 + 0.3 * h), vy * (1.4 + 0.3 * h), 22, 0.12, 520 + fz * 30); PX.ctx.fill();
        PX.ctx.restore();
      }
      var cl = [], cr2 = [], NC = 10;
      for (k = 0; k <= NC; k++) {
        var u = k / NC, wob = Math.sin(PX.W.t * 0.31 + k * 1.9) * bw * 0.22, wob2 = Math.sin(PX.W.t * 0.27 + k * 2.3) * bw * 0.22;
        var half = bw * (0.9 + u * 1.15) * (0.9 + 0.2 * rnd(k + 450 + Math.floor(PX.W.t / 4) % 4));
        var mid = Math.sin(PX.W.t * 0.13 + u * 3) * bw * 0.15 * u;
        cl.push([mid - half - wob, -H * u]); cr2.push([mid + half + wob2, -H * u]);
      }
      var colPath = function () {
        PX.ctx.beginPath(); PX.ctx.moveTo(cl[0][0], cl[0][1]);
        for (k = 1; k <= NC; k++) PX.ctx.quadraticCurveTo(cl[k - 1][0], cl[k - 1][1], (cl[k - 1][0] + cl[k][0]) / 2, (cl[k - 1][1] + cl[k][1]) / 2);
        PX.ctx.lineTo(cl[NC][0], cl[NC][1]); PX.ctx.lineTo(cr2[NC][0], cr2[NC][1]);
        for (k = NC; k >= 1; k--) PX.ctx.quadraticCurveTo(cr2[k][0], cr2[k][1], (cr2[k - 1][0] + cr2[k][0]) / 2, (cr2[k - 1][1] + cr2[k][1]) / 2);
        PX.ctx.lineTo(cr2[0][0], cr2[0][1]);
        PX.ctx.closePath();
      };
      var cg2 = PX.ctx.createLinearGradient(-bw * 2, 0, bw * 2.2, 0);
      cg2.addColorStop(0, 'rgba(255,255,255,.97)'); cg2.addColorStop(0.45, 'rgba(240,247,252,.95)');
      cg2.addColorStop(0.8, 'rgba(184,208,226,.93)'); cg2.addColorStop(1, 'rgba(150,182,206,.9)');
      PX.ctx.fillStyle = cg2; colPath(); PX.ctx.fill();
      PX.ctx.strokeStyle = 'rgba(150,196,224,.5)'; PX.ctx.lineWidth = 1;           // jets streaking up it
      for (k = -1; k <= 1; k++) {
        PX.ctx.beginPath(); PX.ctx.moveTo(k * bw * 0.45, -2);
        PX.ctx.quadraticCurveTo(k * bw * 0.8 + Math.sin(PX.W.t * 0.2 + k) * 2, -H * 0.5, k * bw * 1.1, -H * 0.85); PX.ctx.stroke();
      }
      {
        /* more jets inside the roar of it, fanning a little as they rise,
           and steam rolling off its sides */
        PX.ctx.lineCap = 'round';
        for (k = 0; k < 5; k++) {
          var jt = (k - 2) / 2, jw2 = Math.sin(PX.W.t * 0.4 + k * 1.3) * bw * 0.15;
          PX.ctx.strokeStyle = 'rgba(255,255,255,' + (0.75 + 0.2 * (k % 2)).toFixed(2) + ')'; PX.ctx.lineWidth = bw * (0.35 + 0.15 * (k % 2));
          PX.ctx.beginPath(); PX.ctx.moveTo(jt * bw * 0.5, -2);
          PX.ctx.quadraticCurveTo(jt * bw * 0.8 + jw2, -H * 0.55, jt * bw * 1.9 + jw2, -H * (0.92 + 0.12 * Math.sin(PX.W.t * 0.2 + k))); PX.ctx.stroke();
        }
        for (k = 0; k < (PX.SPARE ? 3 : 6); k++) {
          var side2 = k % 2 ? 1 : -1, sp2 = (PX.W.t * 0.008 + rnd(k + 560)) % 1;
          var stx = side2 * (bw * 1.6 + sp2 * r * 0.6), sty = -H * (0.25 + 0.5 * rnd(k + 570)) - sp2 * r * 0.3, str2 = r * (0.22 + 0.3 * sp2) * (0.6 + 0.5 * h);
          var stg = PX.ctx.createRadialGradient(stx - str2 * 0.3, sty - str2 * 0.3, 0, stx, sty, str2);
          stg.addColorStop(0, 'rgba(255,255,255,' + (0.7 * (1 - sp2)).toFixed(2) + ')'); stg.addColorStop(1, 'rgba(220,232,242,0)');
          PX.ctx.fillStyle = stg; PX.ctx.beginPath(); PX.ctx.arc(stx, sty, str2, 0, 6.2832); PX.ctx.fill();
        }
      }
      for (k = 0; k < 22; k++) {                       // drops flung out and falling back
        var dp = (PX.W.t * 0.035 + rnd(k + 300)) % 1;
        var da = rnd(k + 320) * 6.2832, dr2 = r * (0.25 + dp * (0.6 + 0.6 * rnd(k + 340))) * (0.5 + 0.5 * h);
        var lift = Math.sin(Math.PI * dp) * r * 0.5 * h;
        PX.ctx.fillStyle = 'rgba(235,250,255,' + (0.95 * (1 - dp * 0.7)).toFixed(2) + ')';
        PX.ctx.beginPath(); PX.ctx.arc(Math.cos(da) * dr2, -H * 0.6 + Math.sin(da) * dr2 * 0.8 - lift, 1 + rnd(k + 360) * 1.6, 0, 6.2832); PX.ctx.fill();
      }
      for (k = 0; k < 7; k++) {                          // the cloud it bursts into at the top
        var ca = k * 0.9 + PX.W.t * 0.02;
        var crr = bw * (1.4 + 0.7 * rnd(k + 500)) * (0.6 + 0.6 * h);
        var ccx = Math.cos(ca) * bw * 1.5 - k * bw * 0.12, ccy = -H - r * 0.15 + Math.sin(ca) * bw * 0.6 - k * bw * 0.2;
        var cgr = PX.ctx.createRadialGradient(ccx - crr * 0.3, ccy - crr * 0.3, 0, ccx, ccy, crr);
        cgr.addColorStop(0, 'rgba(255,255,255,.85)'); cgr.addColorStop(0.6, 'rgba(228,238,246,.55)');
        cgr.addColorStop(1, 'rgba(210,226,238,0)');
        PX.ctx.fillStyle = cgr;
        PX.ctx.beginPath(); PX.ctx.arc(ccx, ccy, crr, 0, 6.2832); PX.ctx.fill();
      }
    }
    PX.ctx.restore();
  }

  /* The three readable finds, told apart by shape as well as colour: a
     six-point frost star that slows the hill, a clear lens that shows the
     line, and a ring of little fish that calls the shoal. Colour alone
     would not do it — three coloured discs on blue ice read as three
     coloured discs. */
/* ---- the finds on the hill, as the things they are (13 Nov 2026) ----
     The owner asked for the six to be redone like the fish and the frozen
     find: each the real thing, still told apart at a glance at the size
     the hill has them. Each throws its shadow down and to the right, from
     the hill's one sun. */
  function findShadow(r, k) {
    PX.ctx.fillStyle = 'rgba(46,98,146,' + (0.24 * k).toFixed(3) + ')';
    PX.ctx.beginPath(); PX.ctx.ellipse(r * 0.3, r * 0.42, r * 0.95, r * 0.82, 0, 0, 6.2832); PX.ctx.fill();
  }
  /* a four-pointed glint */
  function glint4(x, y, s, a) {
    if (a <= 0.02) return;
    PX.ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, a).toFixed(3) + ')';
    PX.ctx.beginPath();
    PX.ctx.moveTo(x, y - s); PX.ctx.quadraticCurveTo(x, y, x + s, y); PX.ctx.quadraticCurveTo(x, y, x, y + s);
    PX.ctx.quadraticCurveTo(x, y, x - s, y); PX.ctx.quadraticCurveTo(x, y, x, y - s); PX.ctx.fill();
  }
  /* the sky caught on something round and glossy: a curved window of light
     up to the left */
  function skyWindow(r, a) {
    PX.ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.74, 3.55, 4.55); PX.ctx.arc(0, 0, r * 0.5, 4.55, 3.55, true); PX.ctx.closePath(); PX.ctx.fill();
  }

  /* The snow bubble, the shield: a real bubble, clear, the colours of its
     film running round the edge, and frost growing in from the rim in
     ferns, the bubble freezing hard, which is what makes it take a hit.
     (A honeycomb drawn on a sphere before.) Its shadow is bright in the
     middle, where the bubble gathers the light. */
  function drawBubble(x, y, o) {
    var ph = PX.W.t * 0.08 + o.ph, r = o.r + Math.sin(ph) * 1.4, k;
    var sx = 1 + Math.sin(ph * 1.7) * 0.05, sy = 1 - Math.sin(ph * 1.7) * 0.05;   // never quite round
    PX.ctx.save();
    PX.ctx.translate(x, y);
    PX.ctx.fillStyle = 'rgba(52,108,158,.17)';
    PX.ctx.beginPath(); PX.ctx.ellipse(r * 0.34, r * 0.5, r * 0.95, r * 0.8, 0, 0, 6.2832); PX.ctx.fill();
    PX.ctx.fillStyle = 'rgba(255,255,255,.4)';
    PX.ctx.beginPath(); PX.ctx.ellipse(r * 0.42, r * 0.6, r * 0.32, r * 0.22, 0, 0, 6.2832); PX.ctx.fill();
    PX.ctx.scale(sx, sy);
    var g = PX.ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
    g.addColorStop(0, 'rgba(232,248,255,.3)'); g.addColorStop(0.7, 'rgba(176,222,250,.38)');
    g.addColorStop(0.9, 'rgba(110,180,234,.62)'); g.addColorStop(1, 'rgba(76,144,208,.8)');
    PX.ctx.fillStyle = g;
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r, 0, 6.2832); PX.ctx.fill();
    PX.ctx.save();
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r, 0, 6.2832); PX.ctx.clip();
    var film = ['255,110,196', '255,214,110', '110,250,206', '128,164,255'];
    PX.ctx.lineWidth = r * 0.17;
    for (k = 0; k < 4; k++) {                        // the film's colours, turning slowly
      var a0 = ph * 0.32 + k * 1.5708;
      PX.ctx.strokeStyle = 'rgba(' + film[k] + ',.3)';
      PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.9, a0, a0 + 1.15); PX.ctx.stroke();
    }
    PX.ctx.strokeStyle = 'rgba(255,255,255,.8)'; PX.ctx.lineCap = 'round';
    PX.ctx.lineWidth = Math.max(0.8, r * 0.045);
    for (k = 0; k < 5; k++) {                        // frost ferns, growing in from the rim
      var fa = k * 1.2566 + 0.35, bx = Math.cos(fa) * r * 0.98, by = Math.sin(fa) * r * 0.98;
      var ix = -Math.cos(fa), iy = -Math.sin(fa), L = r * (0.3 + 0.09 * Math.sin(k * 2.3));
      PX.ctx.beginPath(); PX.ctx.moveTo(bx, by); PX.ctx.lineTo(bx + ix * L, by + iy * L);
      for (var b = 1; b <= 3; b++) {
        var t = b / 4, px = bx + ix * L * t, py = by + iy * L * t, sl = L * 0.36 * (1 - t * 0.5);
        PX.ctx.moveTo(px, py); PX.ctx.lineTo(px + (ix * 0.6 - iy) * sl, py + (iy * 0.6 + ix) * sl);
        PX.ctx.moveTo(px, py); PX.ctx.lineTo(px + (ix * 0.6 + iy) * sl, py + (iy * 0.6 - ix) * sl);
      }
      PX.ctx.stroke();
    }
    PX.ctx.restore();
    PX.ctx.strokeStyle = 'rgba(46,104,166,.6)'; PX.ctx.lineWidth = Math.max(0.8, r * 0.04);   // a thin dark edge outside: seen on white ice
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r + Math.max(1, r * 0.06), 0, 6.2832); PX.ctx.stroke();
    PX.ctx.strokeStyle = 'rgba(236,250,255,.95)'; PX.ctx.lineWidth = Math.max(1.2, r * 0.075);
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r, 0, 6.2832); PX.ctx.stroke();
    PX.ctx.strokeStyle = 'rgba(56,122,186,.5)'; PX.ctx.lineWidth = Math.max(0.8, r * 0.05);
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.93, 0.3, 2.9); PX.ctx.stroke();      // the far side of the film, in shade
    skyWindow(r, 0.85);
    PX.ctx.fillStyle = 'rgba(255,255,255,.55)';
    PX.ctx.beginPath(); PX.ctx.ellipse(r * 0.46, r * 0.5, r * 0.13, r * 0.08, -0.7, 0, 6.2832); PX.ctx.fill();
    PX.ctx.restore();
  }

  /* The snowball that sets you rolling: packed snow, lumpy, its grain
     turning as it rolls, ice glinting in it and powder flicking off. (A
     glowing heart and speed lines before: a jellyfish, more than a ball.) */
  var BALL_LUMPS = [];
  (function () {                                     // the grain: small clumps all over it, fixed
    for (var i = 0; i < 22; i++) {
      var a = i * 2.39996, rr = Math.sqrt((i + 0.5) / 22) * 0.86;
      BALL_LUMPS.push([Math.cos(a) * rr, Math.sin(a) * rr, 0.09 + 0.05 * ((i * 7) % 5) / 4]);
    }
  })();
  /* Snow thrown off as the ball forms round him and again as it breaks. */
  function snowBurst(n, k) {
    for (var i = 0; i < n; i++)
      PX.W.puffs.push({ x: PX.W.px + frnd(-24, 24) * k, d: PX.W.dist + frnd(-20, 20) * k,
                     life: 30, max: 30, s: frnd(5, 12) * k, tint: '#ffffff' });
  }
  /* How far he is into the ball: 0 himself, 1 all snowball. The snow
     wraps round him over a quarter of a second and breaks off over a
     third, so it is a change you see happen, not a swap (asked for by the
     owner, 17 Nov 2026: he turns into the snowball and rolls). */
  var ROLL_IN = 16, ROLL_OUT = 22;
  /* The ball is as big as the animal inside it (the owner, 17 Nov 2026:
     at a fixed 34 it was now and then smaller than the creature). Each one
     is measured once, painted as on the hill, and the ball made to reach
     as far as nine tenths of it does: a lemming's ball stays small, a
     reindeer's antlers do not make it swallow the screen. */
  var ROLL_R_OF = {};
  function rollRadius(S) {
    var id = (S && S.id) || '';
    if (ROLL_R_OF[id]) return ROLL_R_OF[id];
    var r = 46;
    try {
      var cv = document.createElement('canvas'), n = 220;
      cv.width = cv.height = n;
      var c = cv.getContext('2d', { willReadFrequently: true });   // read back once, never shown
      if (c && c.getImageData) {
        c.translate(n / 2, n / 2);
        var keepEye = PX.CRE.EYE; PX.CRE.EYE = null;
        try { PX.paintCreature(c, S, { ang: 0, wag: 0, scale: 1.45 * (S.hill || 1), shield: -1, still: true }); }
        finally { PX.CRE.EYE = keepEye; }
        var d = c.getImageData(0, 0, n, n).data, rs = [];
        for (var y = 0; y < n; y += 2)
          for (var x = 0; x < n; x += 2)
            if (d[(y * n + x) * 4 + 3] > 200) rs.push(Math.hypot(x - n / 2, y - n / 2));
        if (rs.length > 20) { rs.sort(function (a, b) { return a - b; }); r = rs[Math.floor(rs.length * 0.9)]; }
      }
    } catch (e) {}
    return (ROLL_R_OF[id] = Math.max(42, Math.min(60, r)));
  }
  function rollMorph() {
    if (PX.W.rushT <= 0 || PX.W.state !== 'run') return 0;
    var a = Math.min(1, (PX.W.t - (PX.W.rollFrom || -1e9)) / ROLL_IN), b = Math.min(1, PX.W.rushT / ROLL_OUT);
    var m = Math.max(0, Math.min(a, b));
    return m * m * (3 - 2 * m);
  }
  /* Points on the ball for its grain, fixed, spread evenly over the sphere. */
  var ROLL_LUMPS = [];
  (function () {
    var n = 34;
    for (var i = 0; i < n; i++) {
      var z = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(1 - z * z), a = i * 2.39996;
      ROLL_LUMPS.push([Math.cos(a) * rr, Math.sin(a) * rr, z, 0.11 + 0.06 * ((i * 5) % 4) / 3]);
    }
  })();
  /* The snowball he has become, rolling down the hill. `head` is his
     heading (forward is up), `m` how far the ball has formed. It turns
     with the ground under it: the grain comes over the top towards the
     way he is going, a turn of the ball for every 2πR of hill. The light
     stays where the sun is whatever the heading. */
  function drawRollBall(x, y, head, m, lift) {
    var R = rollRadius(PX.skin || SKINS[0]);
    lift = lift || 0;
    /* In the air it comes up toward the eye as he does in a leap
       (paintCreature's 1 + 0.5 lift; the owner, 12 Dec 2026: the snowball
       over the river "mai aproape de camera", off a ramp or carried over
       by its own rush): bigger, and its shadow left on the hill below,
       smaller, fainter and further off toward the sun's side. */
    var r0 = R * (0.62 + 0.38 * m), r = r0 * (1 + 0.5 * lift), roll = PX.W.dist / R, k;
    var ch = Math.cos(head), sh = Math.sin(head);
    PX.ctx.save();
    PX.ctx.translate(x, y);
    PX.ctx.globalAlpha = Math.min(1, m * 1.4);
    if (lift > 0.01) {
      PX.ctx.fillStyle = 'rgba(46,98,146,' + (0.276 * (1 - 0.55 * lift)).toFixed(3) + ')';
      PX.ctx.beginPath();
      PX.ctx.ellipse(r0 * 0.3 + lift * 14, -y + r0 * 0.42 + lift * 34, r0 * (0.95 - 0.3 * lift), r0 * (0.82 - 0.26 * lift), 0, 0, 6.2832);
      PX.ctx.fill();
    } else findShadow(r, 1.15);
    /* powder thrown off behind as it turns (none in the air) */
    for (k = 0; k < 7 && lift < 0.98; k++) {
      var u = (PX.W.t * 0.045 + k / 7) % 1, sd = k % 2 ? 1 : -1;
      var bx = sd * r * (0.35 + 0.25 * u) + Math.sin(k * 2.7) * 4, by = r * (0.75 + 1.3 * u);
      PX.ctx.fillStyle = 'rgba(255,255,255,' + (0.8 * (1 - u) * m * (1 - lift)).toFixed(3) + ')';
      PX.ctx.beginPath(); PX.ctx.arc(bx * ch - by * sh, bx * sh + by * ch, r * (0.07 + 0.08 * (1 - u)), 0, 6.2832); PX.ctx.fill();
    }
    PX.ctx.beginPath();                                   // never quite round
    var N = 16, op = [];
    for (k = 0; k < N; k++) {
      var an = k / N * 6.2832, rk = r * (1 + 0.05 * Math.sin(k * 3.7 + roll * 0.7) + 0.03 * Math.sin(k * 5.3 - roll));
      op.push([Math.cos(an) * rk, Math.sin(an) * rk]);
    }
    PX.ctx.moveTo((op[N - 1][0] + op[0][0]) / 2, (op[N - 1][1] + op[0][1]) / 2);
    for (k = 0; k < N; k++) {
      var nx = op[(k + 1) % N];
      PX.ctx.quadraticCurveTo(op[k][0], op[k][1], (op[k][0] + nx[0]) / 2, (op[k][1] + nx[1]) / 2);
    }
    PX.ctx.closePath();
    var g = PX.ctx.createRadialGradient(-r * 0.36, -r * 0.42, r * 0.08, 0, 0, r * 1.05);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#eef6fc'); g.addColorStop(0.8, '#c6dcee'); g.addColorStop(1, '#9cbfdc');
    PX.ctx.fillStyle = g; PX.ctx.fill();
    PX.ctx.save(); PX.ctx.clip();
    var ca = Math.cos(roll), sa = Math.sin(roll), lumps = PX.SPARE ? 16 : ROLL_LUMPS.length;
    for (k = 0; k < lumps; k++) {
      var L = ROLL_LUMPS[k];
      /* turned about the axle (his left-right), forward being -y */
      var ly = L[1] * ca - L[2] * sa, lz = L[1] * sa + L[2] * ca;
      if (lz <= 0.05) continue;                        // round the back, out of sight
      var lx = L[0];
      var sx = (lx * ch - ly * sh) * r, sy = (lx * sh + ly * ch) * r, s2 = L[3] * r;
      var edge = Math.min(1, Math.hypot(sx, sy) / r);
      var squash = Math.max(0.25, lz), rot = Math.atan2(sy, sx);
      PX.ctx.fillStyle = 'rgba(150,184,216,' + (0.24 * (0.6 + edge * 0.4)).toFixed(3) + ')';
      PX.ctx.beginPath(); PX.ctx.ellipse(sx + s2 * 0.22, sy + s2 * 0.26, s2, s2 * squash, rot, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = 'rgba(255,255,255,.75)';
      PX.ctx.beginPath(); PX.ctx.ellipse(sx - s2 * 0.15, sy - s2 * 0.18, s2 * 0.72, s2 * 0.72 * squash, rot, 0, 6.2832); PX.ctx.fill();
    }
    PX.ctx.restore();
    /* the last two seconds the rim flashes, so it never simply stops */
    var left = PX.W.rushT / RUSH_FRAMES;
    var warn = left < 0.18 ? (0.35 + 0.65 * Math.abs(Math.sin(PX.W.t * 0.35))) : 0.55;
    PX.ctx.strokeStyle = 'rgba(96,140,184,' + (0.55 * warn + 0.2).toFixed(3) + ')'; PX.ctx.lineWidth = Math.max(1, r * 0.06);
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.98, 0.1, 2.9); PX.ctx.stroke();
    if (left < 0.18) {
      PX.ctx.strokeStyle = 'rgba(255,255,255,' + (0.9 * warn).toFixed(3) + ')'; PX.ctx.lineWidth = 3;
      PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 1.06, 0, 6.2832); PX.ctx.stroke();
    }
    for (k = 0; k < 3; k++) glint4(Math.cos(k * 2.3 + 0.6) * r * 0.5, Math.sin(k * 2.3 + 0.6) * r * 0.45 - r * 0.1,
                                   r * 0.12, Math.sin(PX.W.t * 0.11 + k * 2.1));
    PX.ctx.restore();
  }

  function drawRushBall(x, y, o) {
    var r = o.r, a = PX.W.t * 0.05 + o.ph, k;
    PX.ctx.save();
    PX.ctx.translate(x, y);
    findShadow(r, 1.1);
    for (k = 0; k < 5; k++) {                        // powder flicking off as it turns
      var u = (a * 0.9 + k / 5) % 1, fa = 2.2 + k * 0.5 + Math.sin(k * 3.1) * 0.3;
      PX.ctx.fillStyle = 'rgba(255,255,255,' + (0.75 * (1 - u)).toFixed(3) + ')';
      PX.ctx.beginPath(); PX.ctx.arc(Math.cos(fa) * r * (1.02 + u * 0.55), Math.sin(fa) * r * (1.02 + u * 0.55), r * (0.08 + 0.05 * u), 0, 6.2832); PX.ctx.fill();
    }
    PX.ctx.beginPath();                                 // its outline, never quite round, soft between the lumps
    var N = 14, op = [];
    for (k = 0; k < N; k++) {
      var an = k / N * 6.2832, rr = r * (1 + 0.055 * Math.sin(k * 3.7 + 1) + 0.035 * Math.sin(k * 5.3));
      op.push([Math.cos(an) * rr, Math.sin(an) * rr]);
    }
    PX.ctx.moveTo((op[N - 1][0] + op[0][0]) / 2, (op[N - 1][1] + op[0][1]) / 2);
    for (k = 0; k < N; k++) {
      var nx = op[(k + 1) % N];
      PX.ctx.quadraticCurveTo(op[k][0], op[k][1], (op[k][0] + nx[0]) / 2, (op[k][1] + nx[1]) / 2);
    }
    PX.ctx.closePath();
    var g = PX.ctx.createRadialGradient(-r * 0.36, -r * 0.42, r * 0.08, 0, 0, r * 1.05);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#eef6fc'); g.addColorStop(0.8, '#c6dcee'); g.addColorStop(1, '#9cbfdc');
    PX.ctx.fillStyle = g; PX.ctx.fill();
    PX.ctx.save(); PX.ctx.clip();
    var ca = Math.cos(a * 0.8), sa = Math.sin(a * 0.8);
    BALL_LUMPS.forEach(function (L) {               // the grain of packed snow, rolling round
      var lx = (L[0] * ca - L[1] * sa) * r, ly = (L[0] * sa + L[1] * ca) * r, s = L[2] * r;
      var edge = Math.min(1, Math.hypot(lx, ly) / r);
      PX.ctx.fillStyle = 'rgba(150,184,216,' + (0.2 * (0.6 + edge * 0.4)).toFixed(3) + ')';
      PX.ctx.beginPath(); PX.ctx.ellipse(lx + s * 0.22, ly + s * 0.26, s, s * (1 - edge * 0.4), Math.atan2(ly, lx), 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = 'rgba(255,255,255,.7)';
      PX.ctx.beginPath(); PX.ctx.ellipse(lx - s * 0.15, ly - s * 0.18, s * 0.72, s * 0.72 * (1 - edge * 0.4), Math.atan2(ly, lx), 0, 6.2832); PX.ctx.fill();
    });
    PX.ctx.restore();
    PX.ctx.strokeStyle = 'rgba(96,140,184,.5)'; PX.ctx.lineWidth = Math.max(0.8, r * 0.05);
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.98, 0.1, 2.9); PX.ctx.stroke();
    for (k = 0; k < 3; k++) glint4(Math.cos(k * 2.3 + 0.6) * r * 0.5, Math.sin(k * 2.3 + 0.6) * r * 0.45 - r * 0.1,
                                   r * 0.13, Math.sin(a * 2.2 + k * 2.1));
    PX.ctx.restore();
  }

  /* The cold draught: a little whirl of freezing air, mist going round
     with diamond dust glittering in it, and under it the ice furred white
     with rime. (A snowflake with three cartoon gusts before.) */
  function paintChillFind(r, a) {
    var k;
    var rg = PX.ctx.createRadialGradient(0, r * 0.15, 0, 0, r * 0.15, r * 1.15);
    rg.addColorStop(0, 'rgba(255,255,255,.8)'); rg.addColorStop(0.6, 'rgba(232,247,255,.5)'); rg.addColorStop(1, 'rgba(232,247,255,0)');
    PX.ctx.fillStyle = rg;
    PX.ctx.beginPath(); PX.ctx.ellipse(0, r * 0.15, r * 1.15, r * 0.98, 0, 0, 6.2832); PX.ctx.fill();
    PX.ctx.strokeStyle = 'rgba(255,255,255,.85)'; PX.ctx.lineCap = 'round'; PX.ctx.lineWidth = Math.max(0.7, r * 0.04);
    for (k = 0; k < 9; k++) {                        // rime feathers on the ice
      var fa = k * 0.698 + 0.2, f0 = r * 0.55, f1 = r * (0.86 + 0.12 * Math.sin(k * 1.9));
      var cx0 = Math.cos(fa), sy0 = Math.sin(fa) * 0.85;
      PX.ctx.beginPath(); PX.ctx.moveTo(cx0 * f0, r * 0.15 + sy0 * f0); PX.ctx.lineTo(cx0 * f1, r * 0.15 + sy0 * f1);
      var mx = cx0 * (f0 + f1) / 2, my = r * 0.15 + sy0 * (f0 + f1) / 2, sl = r * 0.1;
      PX.ctx.moveTo(mx, my); PX.ctx.lineTo(mx + (cx0 - sy0) * sl, my + (sy0 + cx0) * sl);
      PX.ctx.moveTo(mx, my); PX.ctx.lineTo(mx + (cx0 + sy0) * sl, my + (sy0 - cx0) * sl);
      PX.ctx.stroke();
    }
    for (k = 0; k < 3; k++) {                        // the whirl: three arms of mist
      var pts = [];
      for (var i = 0; i <= 16; i++) {
        var u = i / 16, ang = -a * 1.6 + k * 2.094 + u * 3.3, rad = r * (0.16 + u * 0.8);
        pts.push([Math.cos(ang) * rad, Math.sin(ang) * rad * 0.82 - u * r * 0.1]);
      }
      [[r * 0.32, 'rgba(66,138,206,.62)', 1.6], [r * 0.22, 'rgba(255,255,255,.7)', 0], [r * 0.08, 'rgba(255,255,255,.95)', -1]].forEach(function (L) {
        PX.ctx.strokeStyle = L[1]; PX.ctx.lineWidth = L[0];
        PX.ctx.beginPath();
        pts.forEach(function (p, j) { var q = j / 16, w = 1 - q * 0.7; if (j) PX.ctx.lineTo(p[0], p[1] + L[2] * w); else PX.ctx.moveTo(p[0], p[1] + L[2] * w); });
        PX.ctx.stroke();
      });
    }
    var cg = PX.ctx.createRadialGradient(0, -r * 0.05, 0, 0, -r * 0.05, r * 0.34);
    cg.addColorStop(0, 'rgba(255,255,255,.95)'); cg.addColorStop(1, 'rgba(190,232,255,0)');
    PX.ctx.fillStyle = cg; PX.ctx.beginPath(); PX.ctx.arc(0, -r * 0.05, r * 0.34, 0, 6.2832); PX.ctx.fill();
    for (k = 0; k < 7; k++) {                        // diamond dust, going round with it
      var da = -a * 1.2 + k * 0.9, dr = r * (0.35 + 0.08 * k);
      glint4(Math.cos(da) * dr, Math.sin(da) * dr * 0.8, r * (0.07 + 0.03 * (k % 2)), 0.5 + 0.5 * Math.sin(a * 3 + k * 1.7));
    }
  }

  /* The twin fish (in place of the ice lens, the owner, 20 Nov 2026): a
     round of clear ice with two fish in it, one silver and one gold,
     going round after each other's tails, a warm light between them.
     Taken, for eight seconds every fish counts twice. */
  function paintTwinFind(r, a) {
    var k;
    findShadow(r, 1);
    var lg = PX.ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r * 0.95);
    lg.addColorStop(0, 'rgba(240,251,255,.92)'); lg.addColorStop(0.6, 'rgba(186,226,248,.88)'); lg.addColorStop(1, 'rgba(104,166,218,.92)');
    PX.ctx.fillStyle = lg; PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.92, 0, 6.2832); PX.ctx.fill();
    var wg = PX.ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.62);                  // the warm light between them
    wg.addColorStop(0, 'rgba(255,236,150,.85)'); wg.addColorStop(1, 'rgba(255,214,90,0)');
    PX.ctx.fillStyle = wg; PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.62, 0, 6.2832); PX.ctx.fill();
    PX.ctx.save();
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.8, 0, 6.2832); PX.ctx.clip();
    for (k = 0; k < 2; k++) {                        // the two fish, round after each other
      var an = -a * 1.1 + k * Math.PI, rad = r * 0.4;
      PX.ctx.save();
      PX.ctx.translate(Math.cos(an) * rad, Math.sin(an) * rad * 0.9);
      PX.ctx.rotate(an - Math.PI / 2);
      realFish(PX.ctx, r * 0.42, r * 0.15, a * 5 + k * 2, k === 1, 0.5);
      PX.ctx.restore();
    }
    PX.ctx.restore();
    PX.ctx.lineCap = 'round';
    PX.ctx.strokeStyle = 'rgba(255,255,255,.95)'; PX.ctx.lineWidth = r * 0.13;           // the bevel, lit up to the left
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.86, 2.5, 5.6); PX.ctx.stroke();
    PX.ctx.strokeStyle = 'rgba(52,110,170,.6)'; PX.ctx.lineWidth = r * 0.09;              // and in shade below
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.86, -0.55, 2.3); PX.ctx.stroke();
    PX.ctx.strokeStyle = 'rgba(232,248,255,.9)'; PX.ctx.lineWidth = Math.max(0.8, r * 0.04);
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.93, 0, 6.2832); PX.ctx.stroke();
    for (k = 0; k < 3; k++) glint4(Math.cos(k * 2.1 + a) * r * 0.62, Math.sin(k * 2.1 + a) * r * 0.55,
                                   r * 0.1, 0.5 + 0.5 * Math.sin(a * 2.4 + k * 1.9));
    skyWindow(r * 0.9, 0.7);
  }

  /* The magnet: a horseshoe magnet painted red, its ends ground bright
     steel, frozen in a lump of clear ice with bubbles caught in it. Two
     small fish are being drawn in to its poles. (The one made thing on the
     hill, by the owner's choice: a magnet says at once what it does.) */
  var MAG_ICE = [[-0.82, -0.86], [-0.1, -0.98], [0.78, -0.84], [0.96, -0.08], [0.84, 0.78], [0.05, 0.94], [-0.78, 0.82], [-0.96, 0.02]];
  function paintMagnetFind(r, a) {
    var k, bob = Math.sin(a * 1.6) * r * 0.03;
    function ice(grow) {
      PX.ctx.beginPath();
      MAG_ICE.forEach(function (p, i) {
        var n = MAG_ICE[(i + 1) % MAG_ICE.length], q = MAG_ICE[(i + MAG_ICE.length - 1) % MAG_ICE.length];
        var x0 = (p[0] + (q[0] - p[0]) * 0.18) * r * grow, y0 = (p[1] + (q[1] - p[1]) * 0.18) * r * grow;
        var x1 = (p[0] + (n[0] - p[0]) * 0.18) * r * grow, y1 = (p[1] + (n[1] - p[1]) * 0.18) * r * grow;
        if (!i) PX.ctx.moveTo(x0, y0); else PX.ctx.lineTo(x0, y0);
        PX.ctx.quadraticCurveTo(p[0] * r * grow, p[1] * r * grow, x1, y1);
      });
      PX.ctx.closePath();
    }
    findShadow(r, 1);
    PX.ctx.save(); PX.ctx.translate(0, bob);
    var ig = PX.ctx.createLinearGradient(-r, -r, r, r);                 // the lump of ice, behind
    ig.addColorStop(0, 'rgba(236,249,255,.9)'); ig.addColorStop(0.55, 'rgba(178,222,246,.85)'); ig.addColorStop(1, 'rgba(112,176,222,.9)');
    PX.ctx.fillStyle = ig; ice(1); PX.ctx.fill();
    var w = r * 0.28, R = r * 0.4, cy = r * 0.1, top = -r * 0.5;   // the magnet, frozen in it
    PX.ctx.lineCap = 'butt';
    PX.ctx.strokeStyle = '#7a1219'; PX.ctx.lineWidth = w + r * 0.07;
    PX.ctx.beginPath(); PX.ctx.moveTo(-R, top + r * 0.2); PX.ctx.lineTo(-R, cy); PX.ctx.arc(0, cy, R, Math.PI, 0, true); PX.ctx.lineTo(R, top + r * 0.2); PX.ctx.stroke();
    var mg = PX.ctx.createLinearGradient(-R - w, 0, R + w, 0);
    mg.addColorStop(0, '#e2434b'); mg.addColorStop(0.5, '#c4222c'); mg.addColorStop(1, '#a3161f');
    PX.ctx.strokeStyle = mg; PX.ctx.lineWidth = w;
    PX.ctx.beginPath(); PX.ctx.moveTo(-R, top + r * 0.2); PX.ctx.lineTo(-R, cy); PX.ctx.arc(0, cy, R, Math.PI, 0, true); PX.ctx.lineTo(R, top + r * 0.2); PX.ctx.stroke();
    PX.ctx.strokeStyle = 'rgba(255,255,255,.45)'; PX.ctx.lineWidth = w * 0.22;           // the shine along its paint
    PX.ctx.beginPath(); PX.ctx.moveTo(-R - w * 0.22, top + r * 0.22); PX.ctx.lineTo(-R - w * 0.22, cy); PX.ctx.arc(0, cy, R + w * 0.22, Math.PI, Math.PI * 1.35, true); PX.ctx.stroke();
    [-1, 1].forEach(function (s) {                   // the ground steel ends
      var sg = PX.ctx.createLinearGradient(s * R - w / 2, 0, s * R + w / 2, 0);
      sg.addColorStop(0, '#f4f7f9'); sg.addColorStop(0.5, '#b9c3cc'); sg.addColorStop(1, '#7f8b96');
      PX.ctx.fillStyle = sg; PX.ctx.fillRect(s * R - w / 2, top, w, r * 0.22);
      PX.ctx.strokeStyle = 'rgba(40,50,60,.6)'; PX.ctx.lineWidth = Math.max(0.6, r * 0.03);
      PX.ctx.strokeRect(s * R - w / 2, top, w, r * 0.22);
    });
    PX.ctx.fillStyle = 'rgba(214,240,252,.16)'; ice(1); PX.ctx.fill();    // the ice in front of it
    PX.ctx.fillStyle = 'rgba(255,255,255,.7)';                          // bubbles caught in the ice
    [[-0.55, 0.45, 0.06], [-0.62, 0.3, 0.04], [0.6, 0.5, 0.05], [0.12, 0.62, 0.035], [0.66, -0.55, 0.045]].forEach(function (b) {
      PX.ctx.beginPath(); PX.ctx.arc(b[0] * r, b[1] * r, b[2] * r, 0, 6.2832); PX.ctx.fill();
    });
    PX.ctx.strokeStyle = 'rgba(255,255,255,.95)'; PX.ctx.lineWidth = Math.max(1, r * 0.07);
    ice(1); PX.ctx.stroke();
    PX.ctx.strokeStyle = 'rgba(60,120,176,.45)'; PX.ctx.lineWidth = Math.max(0.8, r * 0.05);
    PX.ctx.beginPath(); PX.ctx.moveTo(r * 0.94, r * 0.05); PX.ctx.lineTo(r * 0.82, r * 0.74); PX.ctx.lineTo(r * 0.06, r * 0.9); PX.ctx.stroke();
    PX.ctx.restore();
    for (k = 0; k < 4; k++) {                        // the pull: a dotted arc from each pole, going out and fading
      var ph2 = (a * 0.9 + k / 4) % 1;
      PX.ctx.fillStyle = 'rgba(255,255,255,' + (0.8 * (1 - ph2)).toFixed(3) + ')';
      for (var d = 0; d < 7; d++) {
        var ang = Math.PI * (1.15 + d * 0.7 / 6), rr2 = r * (0.5 + ph2 * 0.75);
        PX.ctx.beginPath(); PX.ctx.arc(Math.cos(ang) * rr2, -r * 0.42 + Math.sin(ang) * rr2 * 0.8, Math.max(0.6, r * 0.035), 0, 6.2832); PX.ctx.fill();
      }
    }
    for (k = 0; k < 2; k++) {                        // two small fish being drawn in
      var t2 = (a * 0.7 + k * 0.5) % 1, side = k ? 1 : -1;
      var fx = side * r * (1.3 - t2 * 0.8), fy = -r * (1.0 - t2 * 0.5);
      PX.ctx.save();
      PX.ctx.globalAlpha = Math.min(1, (1 - t2) * 2.4);
      PX.ctx.translate(fx, fy); PX.ctx.rotate(Math.atan2(-r * 0.5 - fy, side * r * 0.4 - fx) + Math.PI);
      realFish(PX.ctx, r * 0.32, r * 0.11, a * 6 + k, false, 0.4);
      PX.ctx.restore();
    }
  }

  function drawFind3(x, y, o) {
    var r = o.r, a = PX.W.t * 0.03 + o.ph;
    PX.ctx.save();
    PX.ctx.translate(x, y);
    if (o.t === 'chill') paintChillFind(r, a);
    else if (o.t === 'twin') paintTwinFind(r, a);
    else paintMagnetFind(r, a);
    PX.ctx.restore();
  }

  /* The time bubble (Time Rush): a brass stopwatch in a clear bubble, the
     seconds it gives back on its dial and its hand going round, a green
     light about it to tell it from the shield. (A green sweet with +3 on
     it before.) */
  function drawClock(x, y, o) {
    var r = o.r, bob = Math.sin(PX.W.t * 0.08 + o.ph) * 2.5, k;
    PX.ctx.save();
    PX.ctx.translate(x, y + bob);
    findShadow(r, 0.8);
    var halo = PX.ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.6);
    halo.addColorStop(0, 'rgba(190,255,150,.42)'); halo.addColorStop(1, 'rgba(190,255,150,0)');
    PX.ctx.fillStyle = halo;
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 1.6, 0, 6.2832); PX.ctx.fill();
    var bg = PX.ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r);       // the bubble
    bg.addColorStop(0, 'rgba(236,255,226,.15)'); bg.addColorStop(0.85, 'rgba(176,236,150,.3)'); bg.addColorStop(1, 'rgba(110,196,92,.6)');
    PX.ctx.fillStyle = bg; PX.ctx.beginPath(); PX.ctx.arc(0, 0, r, 0, 6.2832); PX.ctx.fill();
    PX.ctx.strokeStyle = 'rgba(240,255,232,.95)'; PX.ctx.lineWidth = Math.max(1.2, r * 0.07);
    PX.ctx.stroke();
    var cr = r * 0.66;                               // the stopwatch: brass case, crown on top
    PX.ctx.fillStyle = '#9a6a1c';
    PX.ctx.fillRect(-r * 0.09, -cr - r * 0.2, r * 0.18, r * 0.16);
    PX.ctx.beginPath(); PX.ctx.ellipse(0, -cr - r * 0.22, r * 0.15, r * 0.07, 0, 0, 6.2832); PX.ctx.fill();
    var cg = PX.ctx.createLinearGradient(-cr, -cr, cr, cr);
    cg.addColorStop(0, '#fbe49a'); cg.addColorStop(0.45, '#d7a63c'); cg.addColorStop(1, '#8a5a14');
    PX.ctx.fillStyle = cg; PX.ctx.beginPath(); PX.ctx.arc(0, 0, cr, 0, 6.2832); PX.ctx.fill();
    var fc = PX.ctx.createRadialGradient(-cr * 0.2, -cr * 0.25, 0, 0, 0, cr * 0.84);   // its white dial
    fc.addColorStop(0, '#ffffff'); fc.addColorStop(1, '#e3e9e4');
    PX.ctx.fillStyle = fc; PX.ctx.beginPath(); PX.ctx.arc(0, 0, cr * 0.82, 0, 6.2832); PX.ctx.fill();
    PX.ctx.strokeStyle = 'rgba(60,70,60,.55)'; PX.ctx.lineWidth = Math.max(0.6, r * 0.035);
    for (k = 0; k < 12; k++) {
      var ta = k * 0.5236;
      PX.ctx.beginPath(); PX.ctx.moveTo(Math.cos(ta) * cr * 0.7, Math.sin(ta) * cr * 0.7); PX.ctx.lineTo(Math.cos(ta) * cr * 0.78, Math.sin(ta) * cr * 0.78); PX.ctx.stroke();
    }
    var hand = PX.W.t * 0.09 + o.ph;                    // the second hand going round, under the number
    PX.ctx.strokeStyle = '#d33a2c'; PX.ctx.lineWidth = Math.max(0.8, r * 0.05); PX.ctx.lineCap = 'round';
    PX.ctx.beginPath(); PX.ctx.moveTo(0, 0); PX.ctx.lineTo(Math.cos(hand) * cr * 0.72, Math.sin(hand) * cr * 0.72); PX.ctx.stroke();
    PX.ctx.font = '800 ' + Math.round(r * 0.78) + 'px "Baloo 2", "Comic Sans MS", system-ui, sans-serif';
    PX.ctx.textAlign = 'center'; PX.ctx.textBaseline = 'middle';
    var gainTxt = '+' + Math.round(clockGain() / 60);
    PX.ctx.lineWidth = Math.max(1.5, r * 0.12); PX.ctx.strokeStyle = '#ffffff'; PX.ctx.strokeText(gainTxt, 0, r * 0.04);
    PX.ctx.fillStyle = '#1f6a24'; PX.ctx.fillText(gainTxt, 0, r * 0.04);
    PX.ctx.fillStyle = 'rgba(255,255,255,.4)';           // the glass over the dial
    PX.ctx.beginPath(); PX.ctx.ellipse(-cr * 0.3, -cr * 0.4, cr * 0.42, cr * 0.2, -0.5, 0, 6.2832); PX.ctx.fill();
    skyWindow(r, 0.7);
    PX.ctx.restore();
  }

  /* A ball of packed powder, still spinning where the wind rolled it. */


  /* Seen from above, a snow bridge is a band of shadow with a bright lip of
     drifted snow at each mouth. Nothing here is built: it is snow that
     drifted across the gap and set. */









  /* A ball of packed powder, still spinning where the wind rolled it. */

  
  /* An ice cube with something frozen inside it: a block of clear blue
     glacier ice, seen from above and a little to the side so you get its
     top and two of its faces, bevelled and frosted at the edges, and a
     golden fish caught stiff in the middle, glowing through the ice. It
     was a lumpy nodule — asked to become a cube, and a cube is what you
     would want to crack open. Bobs gently where it lies. */
  /* the three faces (top, left, right) for a cube of half-size s, round
     the corner nearest you at the centre */
  function cubeFaces(s) {
    return [
      [[0, -s * 1.1], [s, -s * 0.55], [0, 0], [-s, -s * 0.55]],
      [[-s, -s * 0.55], [0, 0], [0, s * 1.1], [-s, s * 0.55]],
      [[0, 0], [s, -s * 0.55], [s, s * 0.55], [0, s * 1.1]]
    ];
  }
  var CUBE_TONE = [['#f2fbff', '#bfe7fa'], ['#a6dcf5', '#6cbbe6'], ['#5fa9db', '#3a82c0']];
  function polyPath(c, pts, dx, dy) {
    c.beginPath();
    for (var q = 0; q < pts.length; q++) {
      var px = pts[q][0] + (dx || 0), py = pts[q][1] + (dy || 0);
      q ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath();
  }
  function cubeFill(c, f, pts, s, alpha) {
    var g = c.createLinearGradient(-s, -s, s, s);
    g.addColorStop(0, CUBE_TONE[f][0]); g.addColorStop(1, CUBE_TONE[f][1]);
    c.globalAlpha = alpha;
    c.fillStyle = g; polyPath(c, pts); c.fill();
    c.globalAlpha = 1;
  }
  /* the golden fish frozen in a find, nose to the right, lying aslant */
  function drawGoldFish(c, r, pulse) {
    c.save();
    c.rotate(-0.45);
    c.scale(-1, 1);
    c.translate(-r * 0.03, 0);
    realFish(c, r * 0.47, r * 0.16, 2.4, true, pulse);
    c.restore();
  }
  /* The block itself. Glacier ice is never glass: it is blue where it is
     thick, cloudy at the heart where the air was pushed as it froze, with
     a stream of bubbles caught rising, a fracture shining inside it, rime
     on its foot and its corners knocked. Snow has settled on top and
     slumps over the front edge, and more is banked round its foot, so it
     sits IN the hill rather than on it. It no longer bobs: a block of ice
     does not.
     What is inside is NOT shown (owner, 12 Nov 2026): a golden fish seen
     through clear ice promised gold, and the find pays fish, gold or a
     life. So the ice is frosted thick and milky, and all that shows
     through it is a question mark of light, its colour turning slowly
     through the three things it might be — gold, blue, rose. */
  var FIND_HUES = [[255, 206, 84], [110, 196, 255], [255, 128, 182]];
  function findHue(a) {                       // the light inside, turning: rgb triplet
    var t = (a * 0.18) % 3, i = Math.floor(t), f = t - i, f2 = f * f * (3 - 2 * f);
    var A = FIND_HUES[i % 3], B2 = FIND_HUES[(i + 1) % 3], wh = 0.55 * Math.sin(Math.PI * f);   // through white, not mud
    function ch(j) { var v = A[j] + (B2[j] - A[j]) * f2; return Math.round(v + (255 - v) * wh); }
    return ch(0) + ',' + ch(1) + ',' + ch(2);
  }
  /* ---- an event's gift ----
     A wrapped box seen from up the hill, three-quarters on: its front, its
     side away from the sun in shade, a lid a little wider than the box,
     wrapping paper with a pattern of its own, a ribbon round it all with
     a sheen, a bow of two folded loops and curling tails, a pinch of snow
     on the lid and a soft shadow to the lower right. Made richer at the
     owner's word, 20 Nov 2026. Painted once a colour into a picture (twice
     the size it is drawn, for sharp phones) and drawn from it, so a hill
     full of them still costs one draw each. */
  var GIFT_COL = [
    { box: '#e0393e', dark: '#97202a', lite: '#ff8077', rib: '#ffd34a', ribD: '#c38d10', ribL: '#fff1a8', pat: 'dots',  ink: 'rgba(255,255,255,.55)' },
    { box: '#2c9e57', dark: '#17653a', lite: '#73d896', rib: '#ef4148', ribD: '#9c1f25', ribL: '#ff9a9a', pat: 'flake', ink: 'rgba(255,255,255,.6)' },
    { box: '#3a7fe0', dark: '#1e4e9e', lite: '#87bbff', rib: '#f6f8fc', ribD: '#aebbd0', ribL: '#ffffff', pat: 'star',  ink: 'rgba(255,224,120,.75)' }
  ];
  /* The gift's paper pattern over whatever is clipped (dots, snowflakes or
     stars, by its colour), and a bow of two folded loops with tails: shared
     by the round box and the cracker (1.3.3, the owner: three kinds of
     gift, not one turned about). */
  function giftPattern(c, C, s, x0, y0, w, h) {
    c.fillStyle = C.ink; c.strokeStyle = C.ink; c.lineWidth = Math.max(0.6, s * 0.035); c.lineCap = 'round';
    for (var yy = -1; yy * s * 0.28 < h + s * 0.3; yy++) for (var xx = -1; xx * s * 0.3 < w + s * 0.3; xx++) {
      var px = x0 + xx * s * 0.3 + (yy % 2) * s * 0.15, py = y0 + yy * s * 0.28;
      if (C.pat === 'dots') { c.beginPath(); c.arc(px, py, s * 0.05, 0, 6.2832); c.fill(); }
      else if (C.pat === 'star') {
        c.beginPath();
        for (var a = 0; a < 10; a++) { var rr = a % 2 ? s * 0.03 : s * 0.075, an = a * Math.PI / 5 - Math.PI / 2;
          if (a) c.lineTo(px + Math.cos(an) * rr, py + Math.sin(an) * rr); else c.moveTo(px + Math.cos(an) * rr, py + Math.sin(an) * rr); }
        c.closePath(); c.fill();
      } else {
        c.beginPath();
        for (var b = 0; b < 3; b++) { var ba = b * Math.PI / 3; c.moveTo(px - Math.cos(ba) * s * 0.07, py - Math.sin(ba) * s * 0.07); c.lineTo(px + Math.cos(ba) * s * 0.07, py + Math.sin(ba) * s * 0.07); }
        c.stroke();
      }
    }
  }
  function giftBow(c, C, bx, by, s, k) {
    k = k || 1;
    [-1, 1].forEach(function (d) {                                   // two tails, curling
      c.fillStyle = C.ribD;
      c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + d * s * 0.2 * k, by + s * 0.25 * k, bx + d * s * 0.34 * k, by + s * 0.34 * k);
      c.lineTo(bx + d * s * 0.24 * k, by + s * 0.38 * k); c.quadraticCurveTo(bx + d * s * 0.12 * k, by + s * 0.22 * k, bx - d * s * 0.04 * k, by + s * 0.04 * k); c.closePath(); c.fill();
    });
    [-1, 1].forEach(function (d) {                                   // two loops, folded
      var lx = bx + d * s * 0.3 * k, ly = by - s * 0.14 * k;
      var g = c.createRadialGradient(lx - d * s * 0.06 * k, ly - s * 0.08 * k, 0, lx, ly, s * 0.34 * k);
      g.addColorStop(0, C.ribL); g.addColorStop(0.5, C.rib); g.addColorStop(1, C.ribD);
      c.fillStyle = g;
      c.beginPath(); c.moveTo(bx, by - s * 0.05 * k);
      c.bezierCurveTo(bx + d * s * 0.18 * k, by - s * 0.5 * k, bx + d * s * 0.6 * k, by - s * 0.32 * k, bx + d * s * 0.5 * k, by - s * 0.06 * k);
      c.bezierCurveTo(bx + d * s * 0.42 * k, by + s * 0.1 * k, bx + d * s * 0.16 * k, by + s * 0.04 * k, bx, by - s * 0.02 * k); c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,.22)';
      c.beginPath(); c.moveTo(bx + d * s * 0.06 * k, by - s * 0.06 * k);
      c.quadraticCurveTo(bx + d * s * 0.3 * k, by - s * 0.26 * k, bx + d * s * 0.4 * k, by - s * 0.1 * k);
      c.quadraticCurveTo(bx + d * s * 0.26 * k, by - s * 0.06 * k, bx + d * s * 0.06 * k, by - s * 0.03 * k); c.closePath(); c.fill();
    });
    var kg = c.createRadialGradient(bx - s * 0.04 * k, by - s * 0.08 * k, 0, bx, by - s * 0.04 * k, s * 0.13 * k);
    kg.addColorStop(0, C.ribL); kg.addColorStop(1, C.ribD);
    c.fillStyle = kg; c.beginPath(); c.ellipse(bx, by - s * 0.04 * k, s * 0.12 * k, s * 0.1 * k, 0, 0, 6.2832); c.fill();
  }
  function giftGlint(c, x, y, gs) {
    c.fillStyle = 'rgba(255,255,255,.9)';
    c.beginPath(); c.moveTo(x, y - gs); c.quadraticCurveTo(x, y, x + gs, y); c.quadraticCurveTo(x, y, x, y + gs);
    c.quadraticCurveTo(x, y, x - gs, y); c.quadraticCurveTo(x, y, x, y - gs); c.fill();
  }
  /* A round hatbox: a drum of patterned paper, lit from the left, its lid a
     little wider with a band, a ribbon down its front and over the lid,
     the bow on top and a pinch of snow on the lid's rim. */
  function giftRound(c, C, cx, cy, s) {
    var rx = s * 0.78, ry = s * 0.3, bodyT = cy - s * 0.32, bodyB = cy + s * 0.52, lidH = s * 0.2, lo = s * 0.07;
    function drum(t, b, r) { c.beginPath(); c.moveTo(cx - r, t); c.lineTo(cx - r, b); c.ellipse(cx, b, r, ry, 0, Math.PI, 0, true); c.lineTo(cx + r, t); c.ellipse(cx, t, r, ry, 0, 0, Math.PI, false); c.closePath(); }
    var g = c.createLinearGradient(cx - rx, 0, cx + rx, 0);         // the drum, lit from the left
    g.addColorStop(0, C.lite); g.addColorStop(0.35, C.box); g.addColorStop(1, C.dark);
    drum(bodyT, bodyB, rx); c.fillStyle = g; c.fill();
    c.save(); drum(bodyT, bodyB, rx); c.clip(); giftPattern(c, C, s, cx - rx, bodyT - ry, rx * 2, bodyB - bodyT + ry * 2);
    var sh = c.createLinearGradient(cx - rx, 0, cx + rx, 0);         // the curve's shade over the pattern
    sh.addColorStop(0, 'rgba(255,255,255,.18)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.28)');
    c.fillStyle = sh; c.fillRect(cx - rx, bodyT - ry, rx * 2, bodyB - bodyT + ry * 2);
    c.restore();
    var rw = s * 0.2;                                                // the ribbon down the front
    var rg = c.createLinearGradient(cx - rw / 2, 0, cx + rw / 2, 0);
    rg.addColorStop(0, C.ribD); rg.addColorStop(0.4, C.rib); rg.addColorStop(0.6, C.ribL); rg.addColorStop(1, C.ribD);
    c.fillStyle = rg; c.beginPath(); c.moveTo(cx - rw / 2, bodyT); c.lineTo(cx - rw / 2, bodyB + ry * 0.98); c.lineTo(cx + rw / 2, bodyB + ry * 0.98); c.lineTo(cx + rw / 2, bodyT); c.closePath(); c.fill();
    var lt = bodyT - lidH, lr = rx + lo;                             // the lid: a band, then its top
    var lg = c.createLinearGradient(cx - lr, 0, cx + lr, 0);
    lg.addColorStop(0, C.lite); lg.addColorStop(0.4, C.box); lg.addColorStop(1, C.dark);
    drum(lt, bodyT + s * 0.04, lr); c.fillStyle = lg; c.fill();
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(cx, bodyT + s * 0.05, lr, ry, 0, 0, Math.PI); c.lineTo(cx - lr, bodyT + s * 0.05); c.fill();
    c.fillStyle = rg; c.fillRect(cx - rw / 2, lt, rw, bodyT + s * 0.04 - lt + ry * 0.95);
    var tg = c.createRadialGradient(cx - lr * 0.35, lt - ry * 0.3, 0, cx, lt, lr);
    tg.addColorStop(0, C.lite); tg.addColorStop(1, C.box);
    c.beginPath(); c.ellipse(cx, lt, lr, ry, 0, 0, 6.2832); c.fillStyle = tg; c.fill();
    c.save(); c.beginPath(); c.ellipse(cx, lt, lr, ry, 0, 0, 6.2832); c.clip(); giftPattern(c, C, s, cx - lr, lt - ry, lr * 2, ry * 2);
    c.fillStyle = C.rib; c.fillRect(cx - rw / 2, lt - ry, rw, ry * 2); c.fillRect(cx - lr, lt - rw * 0.3, lr * 2, rw * 0.6);
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = Math.max(0.6, s * 0.04);
    c.beginPath(); c.ellipse(cx, lt, lr, ry, 0, Math.PI * 0.95, Math.PI * 1.6); c.stroke();
    giftBow(c, C, cx + s * 0.02, lt - s * 0.04, s, 0.95);
    c.fillStyle = 'rgba(255,255,255,.95)';                           // snow on the lid's far rim
    c.beginPath(); c.ellipse(cx + lr * 0.55, lt - ry * 0.7, s * 0.2, s * 0.07, 0.25, 0, 6.2832); c.fill();
    giftGlint(c, cx - rx * 0.6, cy + s * 0.05, s * 0.09);
  }
  /* A Christmas cracker: a tube of patterned paper lying across the hill,
     pinched at both ends with gold bands, its ends opened out and fringed,
     a small bow at one pinch, lit from the top left. */
  function giftCracker(c, C, cx, cy, s) {
    var L = s * 0.66, R = s * 0.4, nk = s * 0.17, eL = s * 0.52, eR = s * 0.5, y = cy + s * 0.06;
    function tubeGrad(r) {
      var g = c.createLinearGradient(0, y - r, 0, y + r);
      g.addColorStop(0, C.lite); g.addColorStop(0.45, C.box); g.addColorStop(1, C.dark); return g;
    }
    [-1, 1].forEach(function (d) {                                   // the opened ends, fringed
      var x0 = cx + d * (L + nk), x1 = x0 + d * eL;
      c.beginPath(); c.moveTo(x0, y - R * 0.38);
      c.lineTo(x1, y - eR);
      for (var f = 0; f <= 6; f++) { var fy = y - eR + (2 * eR) * f / 6; c.lineTo(x1 + d * (f % 2 ? -s * 0.08 : 0), fy); }
      c.lineTo(x0, y + R * 0.38); c.closePath();
      c.fillStyle = tubeGrad(eR); c.fill();
      c.save(); c.clip(); giftPattern(c, C, s, Math.min(x0, x1), y - eR, eL, eR * 2);
      c.fillStyle = 'rgba(0,0,0,' + (d > 0 ? 0.22 : 0.08) + ')'; c.fillRect(Math.min(x0, x1), y - eR, eL, eR * 2);
      c.restore();
      c.beginPath(); c.ellipse(x1 - d * s * 0.02, y, s * 0.06, eR * 0.92, 0, 0, 6.2832); c.fillStyle = 'rgba(0,0,0,.25)'; c.fill();
    });
    [-1, 1].forEach(function (d) {                                   // the pinched necks, gold bands
      var x0 = cx + d * L, x1 = x0 + d * nk;
      c.beginPath(); c.moveTo(x0, y - R); c.quadraticCurveTo((x0 + x1) / 2, y - R * 0.3, x1, y - R * 0.4);
      c.lineTo(x1, y + R * 0.4); c.quadraticCurveTo((x0 + x1) / 2, y + R * 0.3, x0, y + R); c.closePath();
      c.fillStyle = tubeGrad(R); c.fill();
      var gg = c.createLinearGradient(0, y - R * 0.5, 0, y + R * 0.5);
      gg.addColorStop(0, '#fff2b0'); gg.addColorStop(0.5, '#f0c43c'); gg.addColorStop(1, '#a87410');
      c.fillStyle = gg; c.fillRect(Math.min(x0, x1) + nk * 0.3, y - R * 0.42, nk * 0.4, R * 0.84);
    });
    c.beginPath(); c.moveTo(cx - L, y - R); c.lineTo(cx + L, y - R);  // the body
    c.ellipse(cx + L, y, R * 0.35, R, 0, -Math.PI / 2, Math.PI / 2); c.lineTo(cx - L, y + R);
    c.ellipse(cx - L, y, R * 0.35, R, 0, Math.PI / 2, Math.PI * 1.5); c.closePath();
    c.fillStyle = tubeGrad(R); c.fill();
    c.save(); c.clip(); giftPattern(c, C, s, cx - L - R, y - R, (L + R) * 2, R * 2);
    var sh = c.createLinearGradient(0, y - R, 0, y + R);
    sh.addColorStop(0, 'rgba(255,255,255,.3)'); sh.addColorStop(0.3, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.3)');
    c.fillStyle = sh; c.fillRect(cx - L - R, y - R, (L + R) * 2, R * 2);
    c.fillStyle = C.rib; c.fillRect(cx - s * 0.08, y - R, s * 0.16, R * 2);   // a band round its middle
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = Math.max(0.6, s * 0.035);
    c.beginPath(); c.moveTo(cx - L * 0.8, y - R * 0.72); c.lineTo(cx + L * 0.6, y - R * 0.72); c.stroke();
    giftBow(c, C, cx + L + nk * 0.5, y - R * 0.3, s, 0.6);
    c.fillStyle = 'rgba(255,255,255,.95)';                           // snow along its top
    c.beginPath(); c.ellipse(cx - L * 0.25, y - R * 0.95, s * 0.24, s * 0.07, 0, 0, 6.2832); c.fill();
    giftGlint(c, cx - L * 0.55, y - R * 0.2, s * 0.08);
  }
  /* The gift as an icon (the title's button and its opening): straight on
     and a little from above, the way a present is drawn on a card. The
     hill's gifts keep their own slanted look, made for the hill seen from
     above; on the title that slant read as a box tipping over. Fits a
     square of side S; returns where the lid ends, for the opening. */
  function paintGiftIcon(c, S, v, flip) {
    var C = GIFT_COL[v % GIFT_COL.length], u = S / 100, k;
    var bx0 = 24 * u, bx1 = 76 * u, by0 = 50 * u, by1 = 88 * u;          // the box
    var lx0 = 19 * u, lx1 = 81 * u, ly0 = 38 * u, ly1 = 52 * u;          // the lid's band
    var tIn = 7 * u, tTop = 30 * u;                                       // the lid's top, seen from above
    var rw = 9 * u, cx = 50 * u;                                          // the ribbon
    c.save();
    if (flip) { c.translate(S, 0); c.scale(-1, 1); }
    c.lineJoin = 'round'; c.lineCap = 'round';
    /* its shadow on the snow */
    for (k = 0; k < 3; k++) {
      c.fillStyle = 'rgba(12,30,60,' + (0.12 - k * 0.035).toFixed(3) + ')';
      c.beginPath(); c.ellipse(cx, by1 + 1 * u, (30 + k * 5) * u, (4 + k * 1.6) * u, 0, 0, 6.2832); c.fill();
    }
    /* the box: lit from the upper left, its paper and pattern */
    var g = c.createLinearGradient(bx0, 0, bx1, 0);
    g.addColorStop(0, C.lite); g.addColorStop(0.35, C.box); g.addColorStop(1, C.dark);
    c.fillStyle = g; rr(c, bx0, by0 - 4 * u, bx1 - bx0, by1 - by0 + 4 * u, 4 * u); c.fill();
    c.save(); rr(c, bx0, by0 - 4 * u, bx1 - bx0, by1 - by0 + 4 * u, 4 * u); c.clip();
    giftPattern(c, C, 20 * u, bx0, by0, bx1 - bx0, by1 - by0);
    var sh = c.createLinearGradient(0, by0, 0, by1);                     // the lid's shadow on it, the floor's light
    sh.addColorStop(0, 'rgba(0,0,0,.28)'); sh.addColorStop(0.25, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.12)');
    c.fillStyle = sh; c.fillRect(bx0, by0 - 4 * u, bx1 - bx0, by1 - by0 + 4 * u);
    c.restore();
    c.strokeStyle = C.dark; c.lineWidth = 1.2 * u; rr(c, bx0, by0 - 4 * u, bx1 - bx0, by1 - by0 + 4 * u, 4 * u); c.stroke();
    /* the ribbon down the front of the box */
    function ribbon(x0, y0, x1, y1) {
      var rg = c.createLinearGradient(x0, 0, x1, 0);
      rg.addColorStop(0, C.ribD); rg.addColorStop(0.3, C.ribL); rg.addColorStop(0.6, C.rib); rg.addColorStop(1, C.ribD);
      c.fillStyle = rg; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
    ribbon(cx - rw / 2, by0, cx + rw / 2, by1);
    /* the lid's top, a band of it seen from above: lighter, the sun on it */
    var top = [[lx0 + tIn, tTop], [lx1 - tIn, tTop], [lx1, ly0], [lx0, ly0]];
    var tg = c.createLinearGradient(0, tTop, 0, ly0);
    tg.addColorStop(0, C.lite); tg.addColorStop(1, C.box);
    c.fillStyle = tg; polyPath(c, top); c.fill();
    c.save(); polyPath(c, top); c.clip();
    /* the ribbon's cross on the lid, in perspective */
    c.fillStyle = C.rib;
    c.beginPath(); c.moveTo(cx - rw * 0.38, tTop); c.lineTo(cx + rw * 0.38, tTop); c.lineTo(cx + rw / 2, ly0); c.lineTo(cx - rw / 2, ly0); c.closePath(); c.fill();
    var my = (tTop + ly0) / 2;
    c.fillRect(lx0, my - 1.6 * u, lx1 - lx0, 3.2 * u);
    c.fillStyle = C.ribL; c.fillRect(lx0, my - 1.6 * u, lx1 - lx0, 1 * u);
    c.restore();
    c.strokeStyle = C.dark; c.lineWidth = 1.2 * u; polyPath(c, top); c.stroke();
    /* the lid's front band, overhanging the box */
    var lg = c.createLinearGradient(lx0, 0, lx1, 0);
    lg.addColorStop(0, C.lite); lg.addColorStop(0.3, C.box); lg.addColorStop(1, C.dark);
    c.fillStyle = lg; rr(c, lx0, ly0, lx1 - lx0, ly1 - ly0, 2.5 * u); c.fill();
    c.save(); rr(c, lx0, ly0, lx1 - lx0, ly1 - ly0, 2.5 * u); c.clip();
    giftPattern(c, C, 20 * u, lx0, ly0, lx1 - lx0, ly1 - ly0);
    ribbon(cx - rw / 2, ly0, cx + rw / 2, ly1);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(lx0, ly0, lx1 - lx0, 1.4 * u);   // its lit top edge
    c.restore();
    c.strokeStyle = C.dark; c.lineWidth = 1.2 * u; rr(c, lx0, ly0, lx1 - lx0, ly1 - ly0, 2.5 * u); c.stroke();
    /* a little snow settled on the lid, at the back */
    c.fillStyle = '#ffffff';
    c.beginPath(); c.moveTo(lx0 + tIn + 2 * u, tTop + 1 * u);
    c.quadraticCurveTo(lx0 + tIn + 6 * u, tTop - 3 * u, lx0 + tIn + 12 * u, tTop - 0.5 * u);
    c.quadraticCurveTo(lx0 + tIn + 16 * u, tTop - 2.5 * u, lx0 + tIn + 20 * u, tTop + 1 * u);
    c.quadraticCurveTo(lx0 + tIn + 11 * u, tTop + 4 * u, lx0 + tIn + 2 * u, tTop + 1 * u); c.fill();
    /* the bow: two loops, two tails, and the knot */
    var ky = tTop + 4 * u;
    function loop(dir) {
      c.save(); c.translate(cx, ky); c.scale(dir, 1);
      var bg2 = c.createLinearGradient(0, -14 * u, 0, 4 * u);
      bg2.addColorStop(0, C.ribL); bg2.addColorStop(0.5, C.rib); bg2.addColorStop(1, C.ribD);
      c.fillStyle = bg2;
      c.beginPath(); c.moveTo(0, 0);
      c.bezierCurveTo(4 * u, -16 * u, 22 * u, -16 * u, 19 * u, -4 * u);
      c.bezierCurveTo(17 * u, 2 * u, 8 * u, 3 * u, 0, 0); c.closePath(); c.fill();
      c.strokeStyle = C.ribD; c.lineWidth = 1 * u; c.stroke();
      c.fillStyle = 'rgba(0,0,0,.18)';                                     // the fold inside the loop
      c.beginPath(); c.moveTo(3 * u, -2 * u); c.bezierCurveTo(6 * u, -9 * u, 14 * u, -10 * u, 15 * u, -5 * u);
      c.bezierCurveTo(12 * u, -4 * u, 7 * u, -2 * u, 3 * u, -2 * u); c.fill();
      c.restore();
    }
    function tail(dir) {
      c.save(); c.translate(cx, ky); c.scale(dir, 1);
      c.fillStyle = C.rib; c.strokeStyle = C.ribD; c.lineWidth = 1 * u;
      c.beginPath(); c.moveTo(-1 * u, 1 * u); c.quadraticCurveTo(5 * u, 8 * u, 7 * u, 17 * u);
      c.lineTo(10 * u, 14 * u); c.lineTo(12 * u, 18 * u); c.quadraticCurveTo(9 * u, 7 * u, 3 * u, 0); c.closePath(); c.fill(); c.stroke();
      c.restore();
    }
    tail(-1); tail(1); loop(-1); loop(1);
    var kg = c.createRadialGradient(cx - 1 * u, ky - 2 * u, 0, cx, ky, 5 * u);
    kg.addColorStop(0, C.ribL); kg.addColorStop(1, C.rib);
    c.fillStyle = kg; c.beginPath(); c.ellipse(cx, ky - 0.5 * u, 4.5 * u, 4 * u, 0, 0, 6.2832); c.fill();
    c.strokeStyle = C.ribD; c.lineWidth = 1 * u; c.stroke();
    /* a glint on the box's lit corner */
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6 * u;
    c.beginPath(); c.moveTo(bx0 + 3 * u, by0 + 6 * u); c.lineTo(bx0 + 3 * u, by1 - 6 * u); c.stroke();
    c.restore();
    return { lidBottom: ly1 / S };
  }

  function paintGift(c, cx, cy, s, v, flip, shape) {
    var C = GIFT_COL[v % GIFT_COL.length], k;
    var w = s * 1.32, h = s * 0.96, sd = s * 0.42, top = s * 0.72;  // front, side, how deep the lid reads
    var x0 = cx - w / 2 - sd * 0.25, y0 = cy - h / 2 + top * 0.3, x1 = x0 + w;
    var lo = s * 0.08, lh = s * 0.2;                                 // the lid's overhang and its band
    function quad(p) { c.beginPath(); c.moveTo(p[0], p[1]); for (var q = 2; q < p.length; q += 2) c.lineTo(p[q], p[q + 1]); c.closePath(); }
    var FRONT = [x0, y0, x1, y0, x1, y0 + h, x0, y0 + h];
    var SIDE = [x1, y0, x1 + sd, y0 - top * 0.7, x1 + sd, y0 + h - top * 0.7, x1, y0 + h];
    var LTOP = [x0 - lo, y0 - lh, x1 + lo, y0 - lh, x1 + lo + sd, y0 - lh - top * 0.7, x0 - lo + sd, y0 - lh - top * 0.7];
    var LFRONT = [x0 - lo, y0 - lh, x1 + lo, y0 - lh, x1 + lo, y0 + lh * 0.35, x0 - lo, y0 + lh * 0.35];
    var LSIDE = [x1 + lo, y0 - lh, x1 + lo + sd, y0 - lh - top * 0.7, x1 + lo + sd, y0 + lh * 0.35 - top * 0.7, x1 + lo, y0 + lh * 0.35];
    c.save();
    for (k = 0; k < 4; k++) {                                        // a soft shadow, lower right
      c.fillStyle = 'rgba(12,22,44,' + (0.09 - k * 0.015).toFixed(3) + ')';
      c.beginPath(); c.ellipse(cx + s * 0.28, cy + h * 0.6, w * (0.55 + k * 0.09), s * (0.2 + k * 0.05), 0, 0, 6.2832); c.fill();
    }
    if (flip) { c.translate(cx + s * 0.2, 0); c.scale(-1, 1); c.translate(-cx - s * 0.2, 0); }   // turned the other way; its shadow still falls to the right
    if (shape === 1 || shape === 2) { (shape === 1 ? giftRound : giftCracker)(c, C, cx, cy, s); c.restore(); return; }
    function paper(face, g0, g1) {                                   // a face of the box, with its pattern
      quad(face);
      var g = c.createLinearGradient(face[0], face[1], face[4], face[5]);
      g.addColorStop(0, g0); g.addColorStop(1, g1);
      c.fillStyle = g; c.fill();
      c.save(); quad(face); c.clip();
      c.fillStyle = C.ink; c.strokeStyle = C.ink; c.lineWidth = Math.max(0.6, s * 0.035); c.lineCap = 'round';
      for (var yy = -2; yy < 7; yy++) for (var xx = -2; xx < 8; xx++) {
        var px = x0 + xx * s * 0.3 + (yy % 2) * s * 0.15, py = y0 - top + yy * s * 0.28;
        if (C.pat === 'dots') { c.beginPath(); c.arc(px, py, s * 0.05, 0, 6.2832); c.fill(); }
        else if (C.pat === 'star') {
          c.beginPath();
          for (var a = 0; a < 10; a++) { var rr = a % 2 ? s * 0.03 : s * 0.075, an = a * Math.PI / 5 - Math.PI / 2;
            if (a) c.lineTo(px + Math.cos(an) * rr, py + Math.sin(an) * rr); else c.moveTo(px + Math.cos(an) * rr, py + Math.sin(an) * rr); }
          c.closePath(); c.fill();
        } else {
          c.beginPath();
          for (var b = 0; b < 3; b++) { var ba = b * Math.PI / 3; c.moveTo(px - Math.cos(ba) * s * 0.07, py - Math.sin(ba) * s * 0.07); c.lineTo(px + Math.cos(ba) * s * 0.07, py + Math.sin(ba) * s * 0.07); }
          c.stroke();
        }
      }
      c.restore();
    }
    paper(SIDE, C.dark, C.dark);                                     // the side away from the sun
    c.fillStyle = 'rgba(0,0,0,.18)'; quad(SIDE); c.fill();
    paper(FRONT, C.box, C.dark);                                     // the front, darker to its foot
    var rw = w * 0.16, rx = cx - sd * 0.25 - rw / 2;                 // the ribbon down the front and the side
    function ribbon(p) {
      quad(p); var g = c.createLinearGradient(p[0], 0, p[2], 0);
      g.addColorStop(0, C.ribD); g.addColorStop(0.35, C.rib); g.addColorStop(0.55, C.ribL); g.addColorStop(1, C.ribD);
      c.fillStyle = g; c.fill();
    }
    ribbon([rx, y0, rx + rw, y0, rx + rw, y0 + h, rx, y0 + h]);
    var sy = y0 + h * 0.48;
    c.fillStyle = C.ribD; quad([x1, sy - rw * 0.4, x1 + sd, sy - rw * 0.4 - top * 0.7, x1 + sd, sy + rw * 0.4 - top * 0.7, x1, sy + rw * 0.4]); c.fill();
    paper(LSIDE, C.dark, C.dark); c.fillStyle = 'rgba(0,0,0,.12)'; quad(LSIDE); c.fill();
    paper(LFRONT, C.lite, C.box);                                    // the lid's band, lit
    ribbon([rx, y0 - lh, rx + rw, y0 - lh, rx + rw, y0 + lh * 0.35, rx, y0 + lh * 0.35]);
    c.fillStyle = 'rgba(0,0,0,.22)';                                 // where the lid sits over the box
    c.fillRect(x0, y0 + lh * 0.35, w, s * 0.05);
    paper(LTOP, C.lite, C.box);                                      // the lid from above
    c.fillStyle = 'rgba(255,255,255,.22)'; quad(LTOP); c.fill();
    var tx = rx + sd * 0.5, ty = y0 - lh - top * 0.35;               // the ribbon across the lid, both ways
    c.fillStyle = C.rib;
    quad([rx, y0 - lh, rx + rw, y0 - lh, rx + rw + sd, y0 - lh - top * 0.7, rx + sd, y0 - lh - top * 0.7]); c.fill();
    quad([x0 - lo + sd * 0.5, ty - rw * 0.3, x1 + lo + sd * 0.5, ty - rw * 0.3, x1 + lo + sd * 0.5, ty + rw * 0.3, x0 - lo + sd * 0.5, ty + rw * 0.3]); c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)';
    c.fillRect(x0 - lo + sd * 0.5, ty - rw * 0.3, w + lo * 2, rw * 0.18);
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(0.6, s * 0.04);   // the lid's lit edge
    c.beginPath(); c.moveTo(x0 - lo, y0 - lh); c.lineTo(x1 + lo, y0 - lh); c.stroke();
    var bx = tx + rw * 0.2, by = ty - s * 0.06;                     // the bow
    [-1, 1].forEach(function (d) {                                   // two tails, curling
      c.fillStyle = C.ribD;
      c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + d * s * 0.2, by + s * 0.25, bx + d * s * 0.34, by + s * 0.34);
      c.lineTo(bx + d * s * 0.24, by + s * 0.38); c.quadraticCurveTo(bx + d * s * 0.12, by + s * 0.22, bx - d * s * 0.04, by + s * 0.04); c.closePath(); c.fill();
    });
    [-1, 1].forEach(function (d) {                                   // two loops, folded
      var lx = bx + d * s * 0.3, ly = by - s * 0.14;
      var g = c.createRadialGradient(lx - d * s * 0.06, ly - s * 0.08, 0, lx, ly, s * 0.34);
      g.addColorStop(0, C.ribL); g.addColorStop(0.5, C.rib); g.addColorStop(1, C.ribD);
      c.fillStyle = g;
      c.beginPath(); c.moveTo(bx, by - s * 0.05);
      c.bezierCurveTo(bx + d * s * 0.18, by - s * 0.5, bx + d * s * 0.6, by - s * 0.32, bx + d * s * 0.5, by - s * 0.06);
      c.bezierCurveTo(bx + d * s * 0.42, by + s * 0.1, bx + d * s * 0.16, by + s * 0.04, bx, by - s * 0.02); c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,.22)';                               // the fold inside it
      c.beginPath(); c.moveTo(bx + d * s * 0.06, by - s * 0.06);
      c.quadraticCurveTo(bx + d * s * 0.3, by - s * 0.26, bx + d * s * 0.4, by - s * 0.1);
      c.quadraticCurveTo(bx + d * s * 0.26, by - s * 0.06, bx + d * s * 0.06, by - s * 0.03); c.closePath(); c.fill();
    });
    var kg = c.createRadialGradient(bx - s * 0.04, by - s * 0.08, 0, bx, by - s * 0.04, s * 0.13);
    kg.addColorStop(0, C.ribL); kg.addColorStop(1, C.ribD);
    c.fillStyle = kg; c.beginPath(); c.ellipse(bx, by - s * 0.04, s * 0.12, s * 0.1, 0, 0, 6.2832); c.fill();
    c.fillStyle = 'rgba(255,255,255,.95)';                           // a pinch of snow on the lid's far corner
    c.beginPath(); c.ellipse(x0 - lo + sd * 0.8, y0 - lh - top * 0.62, s * 0.2, s * 0.08, -0.5, 0, 6.2832); c.fill();
    c.beginPath(); c.ellipse(x0 - lo + sd * 0.55, y0 - lh - top * 0.5, s * 0.11, s * 0.06, -0.5, 0, 6.2832); c.fill();
    [[x0 + w * 0.15, y0 + h * 0.25, 0.09], [x1 + sd * 0.6, y0 - lh - top * 0.5, 0.07]].forEach(function (g) {   // glints
      c.fillStyle = 'rgba(255,255,255,.9)';
      var gx = g[0], gy = g[1], gs = s * g[2];
      c.beginPath(); c.moveTo(gx, gy - gs); c.quadraticCurveTo(gx, gy, gx + gs, gy); c.quadraticCurveTo(gx, gy, gx, gy + gs);
      c.quadraticCurveTo(gx, gy, gx - gs, gy); c.quadraticCurveTo(gx, gy, gx, gy - gs); c.fill();
    });
    c.restore();
  }
  var GIFT_PICS = {};
  function giftPic(v, flip, shape) {
    var key = v + (flip ? 'f' : '') + (shape || 0);
    if (GIFT_PICS[key] !== undefined) return GIFT_PICS[key];
    var P = null;
    if (typeof document !== 'undefined' && document.createElement) {
      var cv = document.createElement('canvas'), g = cv && cv.getContext ? cv.getContext('2d') : null;
      if (g && g.ellipse) { cv.width = cv.height = 192; paintGift(g, 96, 100, 60, v, flip, shape); P = cv; }
    }
    return (GIFT_PICS[key] = P);
  }
  /* ---- the Thaw's sun (events.js, February 2027) ----
     A little sun lying on the hill: a round face, its eyes shut in a smile
     and its cheeks pink, in a ring of wavy rays like flames, warm against
     the ice and nothing like a fish. Painted once and kept, the rays apart
     from the face, so they can turn slowly while the face stays upright. */
  var SUN_PICS = {};
  function sunPic(part) {                              // 'rays', 'face' or 'all'
    if (SUN_PICS[part] !== undefined) return SUN_PICS[part];
    var P = null;
    if (typeof document !== 'undefined' && document.createElement) {
      var cv = document.createElement('canvas'), g = cv && cv.getContext ? cv.getContext('2d') : null;
      if (g && g.ellipse) {
        cv.width = cv.height = 192; g.translate(96, 96);
        if (part !== 'face') paintSunRays(g, 60);
        if (part !== 'rays') paintSunFace(g, 60);
        P = cv;
      }
    }
    return (SUN_PICS[part] = P);
  }
  function paintSunRays(c, s) {
    var n = 12, r0 = s * 0.56;
    var path = function () {
      c.beginPath(); c.moveTo(r0, 0);
      for (var i = 0; i < n; i++) {
        var a = i / n * 6.2832, a1 = (i + 0.55) / n * 6.2832, a2 = (i + 1) / n * 6.2832, L = s * (i % 2 ? 0.84 : 1);
        c.quadraticCurveTo(Math.cos(a + 0.2) * L * 0.84, Math.sin(a + 0.2) * L * 0.84, Math.cos(a1) * L, Math.sin(a1) * L);
        c.quadraticCurveTo(Math.cos(a2 - 0.12) * L * 0.66, Math.sin(a2 - 0.12) * L * 0.66, Math.cos(a2) * r0, Math.sin(a2) * r0);
      }
      c.closePath();
    };
    var g = c.createRadialGradient(0, 0, s * 0.5, 0, 0, s);
    g.addColorStop(0, '#ffd23a'); g.addColorStop(0.65, '#ffa424'); g.addColorStop(1, '#ff7a1c');
    c.fillStyle = g; path(); c.fill();
    c.strokeStyle = 'rgba(150,62,0,.85)'; c.lineWidth = s * 0.05; c.lineJoin = 'round'; path(); c.stroke();
  }
  function paintSunFace(c, s) {
    var r = s * 0.62;
    c.fillStyle = 'rgba(130,52,0,.28)'; c.beginPath(); c.arc(s * 0.03, s * 0.06, r, 0, 6.2832); c.fill();   // its shade
    var g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#fffbe2'); g.addColorStop(0.45, '#ffe04c'); g.addColorStop(1, '#ffb222');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(150,62,0,.9)'; c.lineWidth = s * 0.05; c.stroke();
    c.fillStyle = 'rgba(255,118,96,.5)';                // the cheeks
    [-1, 1].forEach(function (k) { c.beginPath(); c.ellipse(k * r * 0.52, r * 0.24, r * 0.17, r * 0.11, 0, 0, 6.2832); c.fill(); });
    c.strokeStyle = '#7a3200'; c.lineWidth = s * 0.065; c.lineCap = 'round';
    [-1, 1].forEach(function (k) { c.beginPath(); c.arc(k * r * 0.34, r * 0.02, r * 0.15, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); });   // eyes shut, glad
    c.beginPath(); c.arc(0, r * 0.14, r * 0.3, Math.PI * 0.2, Math.PI * 0.8); c.stroke();   // the smile
    c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(-r * 0.44, -r * 0.5, r * 0.17, r * 0.09, -0.6, 0, 6.2832); c.fill();
  }
  function drawSun(x, y, o) {
    var t = PX.W ? PX.W.t : 0, bob = Math.sin(t * 0.08 + (o.ph || 0)) * 2.2, s = o.r * 1.1, k = s / 60;
    PX.glowAt(PX.ctx, x, y + bob, o.r * 2.4, [[0, '255,206,110', 0.55], [1, '255,206,110', 0]], 1);
    var R = sunPic('rays'), F = sunPic('face');
    if (R && F && PX.ctx.drawImage) {
      PX.ctx.save(); PX.ctx.translate(x, y + bob); PX.ctx.rotate(t * 0.012 + (o.ph || 0));
      PX.ctx.drawImage(R, -96 * k, -96 * k, 192 * k, 192 * k);
      PX.ctx.restore();
      PX.ctx.drawImage(F, x - 96 * k, y + bob - 96 * k, 192 * k, 192 * k);
    } else { PX.ctx.save(); PX.ctx.translate(x, y + bob); paintSunRays(PX.ctx, s); paintSunFace(PX.ctx, s); PX.ctx.restore(); }
  }
  /* ---- ANIME's paper lantern (events.js, 2027; the owner, 10 Dec 2026:
     "go felinar de hartie", in place of the magic stars) ----
     A red paper lantern of Japan: a barrel of paper on bamboo ribs, lit
     from inside (warm at its heart, deep red at its edges), black lacquer
     caps top and bottom, a white crest with a cherry blossom on it, a cord
     and ring above, a tassel below. Painted once and kept; on the hill it
     hangs from its ring and sways, and its glow breathes. */
  var LANTERN_PIC;
  function lanternPic() {
    if (LANTERN_PIC !== undefined) return LANTERN_PIC;
    var P = null;
    if (typeof document !== 'undefined' && document.createElement) {
      var cv = document.createElement('canvas'), g = cv && cv.getContext ? cv.getContext('2d') : null;
      if (g && g.ellipse) { cv.width = cv.height = 192; g.translate(96, 96); paintLantern(g, 60); P = cv; }
    }
    return (LANTERN_PIC = P);
  }
  function paintLantern(c, s) {
    var rx = s * 0.6, ry = s * 0.7, i;
    c.lineJoin = 'round'; c.lineCap = 'round';
    /* the cord and its ring */
    c.strokeStyle = '#3a1a08'; c.lineWidth = s * 0.04;
    c.beginPath(); c.moveTo(0, -s * 1.02); c.lineTo(0, -s * 0.84); c.stroke();
    c.strokeStyle = '#e0b040'; c.lineWidth = s * 0.05;
    c.beginPath(); c.arc(0, -s * 1.06, s * 0.07, 0, 6.2832); c.stroke();
    /* its shade, then the paper lit from inside */
    c.fillStyle = 'rgba(90,10,0,.25)'; c.beginPath(); c.ellipse(s * 0.05, s * 0.06, rx, ry, 0, 0, 6.2832); c.fill();
    var g = c.createRadialGradient(-rx * 0.15, -ry * 0.1, s * 0.05, 0, 0, Math.max(rx, ry));
    g.addColorStop(0, '#fff0b0'); g.addColorStop(0.35, '#ff9a4a'); g.addColorStop(0.75, '#e8322f'); g.addColorStop(1, '#9a0c10');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 6.2832); c.fill();
    /* the bamboo ribs, round with it */
    c.strokeStyle = 'rgba(110,10,10,.5)'; c.lineWidth = s * 0.025;
    for (i = -3; i <= 3; i++) {
      var y = i * ry * 0.27, hw = rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)));
      c.beginPath(); c.moveTo(-hw, y); c.quadraticCurveTo(0, y + s * 0.07, hw, y); c.stroke();
    }
    c.strokeStyle = 'rgba(80,6,6,.9)'; c.lineWidth = s * 0.045; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 6.2832); c.stroke();
    /* the crest: a white disc with a cherry blossom */
    c.fillStyle = 'rgba(255,248,236,.95)'; c.beginPath(); c.arc(0, s * 0.02, s * 0.24, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(120,20,20,.6)'; c.lineWidth = s * 0.025; c.stroke();
    c.fillStyle = '#ff7aa8';
    for (i = 0; i < 5; i++) {
      c.save(); c.translate(0, s * 0.02); c.rotate(i * 1.2566);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-s * 0.1, -s * 0.06, -s * 0.11, -s * 0.17, -s * 0.04, -s * 0.19);
      c.lineTo(0, -s * 0.16); c.lineTo(s * 0.04, -s * 0.19); c.bezierCurveTo(s * 0.11, -s * 0.17, s * 0.1, -s * 0.06, 0, 0); c.fill();
      c.restore();
    }
    c.fillStyle = '#c4164e'; c.beginPath(); c.arc(0, s * 0.02, s * 0.035, 0, 6.2832); c.fill();
    /* a light down its side */
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-rx * 0.55, -ry * 0.15, rx * 0.12, ry * 0.45, -0.1, 0, 6.2832); c.fill();
    /* the black lacquer caps */
    var cap = function (y) { c.fillStyle = '#1a1210'; c.beginPath(); c.moveTo(-s * 0.32, y - s * 0.08); c.lineTo(s * 0.32, y - s * 0.08);
      c.quadraticCurveTo(s * 0.36, y, s * 0.32, y + s * 0.08); c.lineTo(-s * 0.32, y + s * 0.08); c.quadraticCurveTo(-s * 0.36, y, -s * 0.32, y - s * 0.08); c.fill();
      c.strokeStyle = 'rgba(255,220,150,.45)'; c.lineWidth = s * 0.02; c.beginPath(); c.moveTo(-s * 0.26, y - s * 0.04); c.lineTo(s * 0.26, y - s * 0.04); c.stroke(); };
    cap(-ry + s * 0.02); cap(ry - s * 0.02);
    /* the tassel */
    c.strokeStyle = '#e0b040'; c.lineWidth = s * 0.035;
    for (i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * s * 0.05, ry + s * 0.08); c.lineTo(i * s * 0.07, ry + s * 0.3); c.stroke(); }
    c.fillStyle = '#c41a1a'; c.beginPath(); c.arc(0, ry + s * 0.1, s * 0.06, 0, 6.2832); c.fill();
  }
  function drawLantern(x, y, o) {
    var t = PX.W ? PX.W.t : 0, s = o.r * 1.32, k = s / 60, sway = Math.sin(t * 0.05 + (o.ph || 0)) * 0.14;   // as big on the hill as a sun
    var breathe = 0.5 + 0.12 * Math.sin(t * 0.13 + (o.ph || 0) * 2);
    PX.glowAt(PX.ctx, x, y, o.r * 2.6, [[0, '255,170,90', breathe], [1, '255,170,90', 0]], 1);
    var P = lanternPic();
    PX.ctx.save(); PX.ctx.translate(x, y - s * 1.06); PX.ctx.rotate(sway); PX.ctx.translate(0, s * 1.06);
    if (P && PX.ctx.drawImage) PX.ctx.drawImage(P, -96 * k, -96 * k, 192 * k, 192 * k); else paintLantern(PX.ctx, s);
    PX.ctx.restore();
  }
  /* A koi in a hole in the ice (1.3.4): dark water in a rim of broken ice,
     rings spreading on it, and in it the fish, seen from above: a long
     body lit along the back, its scales catching the light, the patches of
     its kind (kohaku red on white, ogon all gold, showa black and red on
     white), fins like veils and a tail that sways. `bare` leaves the pool
     out (the HUD, the comic). */
  /* Painted once and kept (1.3.4: a koi painted fresh every frame cost the
     Sakura line a fifth of its frames on a slow phone): the pool and the fish
     at rest, by kind and size; each frame only the rings on the water are
     drawn, and the fish turned a little as it swims. */
  var KOI_PIC = {};
  function drawKoi(c, x, y, r, t, v, bare) {
    v = (v || 0) % 3;
    if (typeof document === 'undefined' || !document.createElement) { koiRaw(c, x, y, r, t, v, bare); return; }
    var key = v + (bare ? 'b' : 'p') + Math.round(r * 2), K = 3, P = KOI_PIC[key];
    var half = Math.ceil(r * 1.75 + 2);
    if (!P) {
      P = KOI_PIC[key] = { pool: null, fish: document.createElement('canvas') };
      P.fish.width = P.fish.height = half * 2 * K;
      var fc = P.fish.getContext('2d'); if (!fc) { delete KOI_PIC[key]; koiRaw(c, x, y, r, t, v, bare); return; }
      fc.scale(K, K); koiRaw(fc, half, half, r, 0, v, true, true);
      if (!bare) {
        P.pool = document.createElement('canvas'); P.pool.width = P.pool.height = half * 2 * K;
        var pc = P.pool.getContext('2d'); pc.scale(K, K); koiRaw(pc, half, half, r, 0, v, false, true, true);
      }
    }
    if (P.pool) c.drawImage(P.pool, x - half, y - half, half * 2, half * 2);
    if (!bare) {                                                  // the rings on the water, the only thing alive
      c.save(); c.strokeStyle = 'rgba(200,240,255,.35)'; c.lineWidth = 0.8;
      for (var k = 0; k < 2; k++) { var q = ((t * 0.12 + k * 0.5) % 1); c.globalAlpha = 1 - q; c.beginPath(); c.ellipse(x, y - r * 0.6 * (1 - q), r * 1.3 * q, r * 1.05 * q, 0, 0, 6.2832); c.stroke(); }
      c.restore();
    }
    c.save(); c.translate(x, y); c.rotate(Math.sin(t) * 0.12);
    c.drawImage(P.fish, -half, -half, half * 2, half * 2);
    c.restore();
  }
  /* the koi painted for real: `still` at rest (the tail straight, no rings),
     `poolOnly` the water and rim without the fish */
  function koiRaw(c, x, y, r, t, v, bare, still, poolOnly) {
    v = (v || 0) % 3;
    c.save(); c.translate(x, y);
    if (!bare) {
      var R = r * 1.45;
      c.fillStyle = 'rgba(20,50,80,.22)'; c.beginPath(); c.ellipse(2, 3, R * 1.08, R * 0.98, 0, 0, 6.2832); c.fill();
      var rim = c.createLinearGradient(-R, -R, R, R); rim.addColorStop(0, '#ffffff'); rim.addColorStop(1, '#a9cbe2');
      c.fillStyle = rim; c.beginPath();
      for (var a = 0; a < 6.2832; a += 0.42) { var rr = R * (1.06 + 0.07 * Math.sin(a * 5 + 1.3)); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.94); }
      c.closePath(); c.fill();
      var wg = c.createRadialGradient(-R * 0.2, -R * 0.25, R * 0.1, 0, 0, R);
      wg.addColorStop(0, '#3f9cc0'); wg.addColorStop(0.7, '#1d6688'); wg.addColorStop(1, '#0d3a55');
      c.fillStyle = wg; c.beginPath(); c.ellipse(0, 0, R * 0.92, R * 0.86, 0, 0, 6.2832); c.fill();
      c.save(); c.beginPath(); c.ellipse(0, 0, R * 0.92, R * 0.86, 0, 0, 6.2832); c.clip();
      c.strokeStyle = 'rgba(200,240,255,.35)'; c.lineWidth = 0.8;            // rings on the water
      if (!still) for (var k = 0; k < 2; k++) { var q = ((t * 0.12 + k * 0.5) % 1); c.globalAlpha = 1 - q; c.beginPath(); c.ellipse(0, -r * 0.6, R * q, R * q * 0.8, 0, 0, 6.2832); c.stroke(); }
      c.globalAlpha = 1;
      c.fillStyle = 'rgba(0,20,40,.35)'; c.beginPath(); c.ellipse(r * 0.18, r * 0.22, r * 0.36, r * 0.95, 0, 0, 6.2832); c.fill();   // its shadow on the bottom
      c.restore();                                                          // (the water's clip: everything after the koi was drawn inside its pool)
    }
    if (poolOnly) { c.restore(); return; }
    var L = r * 1.0, sw = still ? 0 : Math.sin(t) * 0.5;
    var base = v === 1 ? ['#fff1b0', '#f0b72a', '#b97c08'] : ['#ffffff', '#f6f0ea', '#d8cfc6'];
    function bodyPath() {
      var tx = sw * r * 0.22;
      c.beginPath(); c.moveTo(0, -L);
      c.bezierCurveTo(r * 0.32, -L, r * 0.44, -L * 0.45, r * 0.4, -L * 0.1);
      c.bezierCurveTo(r * 0.34, L * 0.35, r * 0.14 + tx * 0.5, L * 0.62, r * 0.1 + tx, L * 0.78);
      c.lineTo(-r * 0.1 + tx, L * 0.78);
      c.bezierCurveTo(-r * 0.14 + tx * 0.5, L * 0.62, -r * 0.34, L * 0.35, -r * 0.4, -L * 0.1);
      c.bezierCurveTo(-r * 0.44, -L * 0.45, -r * 0.32, -L, 0, -L); c.closePath();
    }
    /* the tail: a veil in two lobes, rayed, swaying behind */
    c.save(); c.translate(sw * r * 0.22, L * 0.76); c.rotate(sw * 0.45);
    var tg = c.createLinearGradient(0, 0, 0, r * 0.9);
    tg.addColorStop(0, v === 2 ? 'rgba(40,30,30,.75)' : v === 1 ? 'rgba(250,200,70,.85)' : 'rgba(230,90,60,.7)'); tg.addColorStop(1, 'rgba(255,255,255,.25)');
    c.fillStyle = tg;
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-r * 0.3, r * 0.2, -r * 0.6, r * 0.6, -r * 0.42, r * 0.95);
    c.quadraticCurveTo(-r * 0.1, r * 0.55, 0, r * 0.62); c.quadraticCurveTo(r * 0.1, r * 0.55, r * 0.42, r * 0.95);
    c.bezierCurveTo(r * 0.6, r * 0.6, r * 0.3, r * 0.2, 0, 0); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.5;
    for (var ry = -3; ry <= 3; ry++) { c.beginPath(); c.moveTo(0, r * 0.05); c.lineTo(ry * r * 0.12, r * 0.85); c.stroke(); }
    c.restore();
    /* the pectoral fins, spread like fans */
    [-1, 1].forEach(function (sd) {
      c.save(); c.translate(sd * r * 0.32, -L * 0.42); c.rotate(sd * (0.9 + Math.sin(t * 1.3 + sd) * 0.2));
      c.fillStyle = 'rgba(255,255,255,.6)';
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(sd * r * 0.1, r * 0.35, 0, r * 0.5); c.quadraticCurveTo(-sd * r * 0.18, r * 0.25, 0, 0); c.fill();
      c.restore();
    });
    /* the body, lit along its back */
    var bg = c.createLinearGradient(-r * 0.42, 0, r * 0.42, 0);
    bg.addColorStop(0, base[2]); bg.addColorStop(0.45, base[0]); bg.addColorStop(1, base[1]);
    c.fillStyle = bg; bodyPath(); c.fill();
    c.save(); bodyPath(); c.clip();
    /* its kind's patches */
    if (v !== 1) {
      c.fillStyle = '#e2401e';
      c.beginPath(); c.ellipse(-r * 0.05, -L * 0.62, r * 0.3, r * 0.26, 0.4, 0, 6.2832); c.fill();
      c.beginPath(); c.ellipse(r * 0.12, -L * 0.05, r * 0.28, r * 0.36, -0.3, 0, 6.2832); c.fill();
      c.beginPath(); c.ellipse(-r * 0.14, L * 0.42, r * 0.18, r * 0.2, 0.2, 0, 6.2832); c.fill();
    }
    if (v === 2) {
      c.fillStyle = '#16141a';
      c.beginPath(); c.ellipse(r * 0.2, -L * 0.38, r * 0.14, r * 0.3, 0.5, 0, 6.2832); c.fill();
      c.beginPath(); c.ellipse(-r * 0.22, L * 0.12, r * 0.12, r * 0.26, -0.4, 0, 6.2832); c.fill();
      c.beginPath(); c.ellipse(r * 0.05, L * 0.6, r * 0.1, r * 0.14, 0, 0, 6.2832); c.fill();
    }
    /* scales catching the light, and the sheen down the spine */
    c.strokeStyle = 'rgba(255,255,255,.38)'; c.lineWidth = Math.max(0.3, r * 0.025);
    for (var sy = -L * 0.55; sy < L * 0.7; sy += r * 0.13) for (var sx = -r * 0.36; sx <= r * 0.36; sx += r * 0.13) {
      c.beginPath(); c.arc(sx + ((Math.round(sy / (r * 0.13)) & 1) ? r * 0.065 : 0), sy, r * 0.07, 0.3, Math.PI - 0.3); c.stroke();
    }
    var sh = c.createLinearGradient(-r * 0.2, 0, r * 0.2, 0);
    sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,.45)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = sh; c.fillRect(-r * 0.2, -L, r * 0.4, L * 1.7);
    c.restore();
    c.strokeStyle = 'rgba(90,40,20,.4)'; c.lineWidth = Math.max(0.5, r * 0.04); bodyPath(); c.stroke();
    /* the head: eyes on the sides, two little barbels by the mouth */
    c.fillStyle = '#141014';
    [-1, 1].forEach(function (sd) { c.beginPath(); c.arc(sd * r * 0.25, -L * 0.72, r * 0.06, 0, 6.2832); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.8)';
    [-1, 1].forEach(function (sd) { c.beginPath(); c.arc(sd * r * 0.25 - r * 0.02, -L * 0.74, r * 0.022, 0, 6.2832); c.fill(); });
    c.strokeStyle = 'rgba(120,60,40,.6)'; c.lineWidth = Math.max(0.4, r * 0.03);
    [-1, 1].forEach(function (sd) { c.beginPath(); c.moveTo(sd * r * 0.1, -L * 0.96); c.quadraticCurveTo(sd * r * 0.2, -L * 1.06, sd * r * 0.24, -L * 0.98); c.stroke(); });
    c.restore();
  }
  function drawGift(x, y, o) {
    var bob = Math.sin((PX.W ? PX.W.t : 0) * 0.08 + (o.ph || 0)) * 2.2, s = o.r * 0.95, P = giftPic(o.v || 0, o.flip, o.k);
    PX.glowAt(PX.ctx, x, y + bob, o.r * 2.1, [[0, '255,236,170', 0.42], [1, '255,236,170', 0]], 1);
    if (P && PX.ctx.drawImage) { var k = s / 60; PX.ctx.drawImage(P, x - 96 * k, y + bob - 100 * k, 192 * k, 192 * k); }
    else paintGift(PX.ctx, x, y + bob, s, o.v || 0, o.flip, o.k);
  }


  function drawFind(x, y, o, c) {
    c = c || PX.ctx;
    var r = o.r, a = (PX.W ? PX.W.t : 0) * 0.021 + o.ph, k, i;
    var s = r * 0.82, F = cubeFaces(s), pulse = 0.55 + 0.45 * Math.sin(a * 2.1), hue = findHue(a);
    var w = function (f) { return Math.max(0.5, s * f); };
    function on(P, u, v) {                    // a point on face P, u along P0-P1, v along P0-P3
      return [P[0][0] + (P[1][0] - P[0][0]) * u + (P[3][0] - P[0][0]) * v,
              P[0][1] + (P[1][1] - P[0][1]) * u + (P[3][1] - P[0][1]) * v];
    }
    function blob(P, uv, dx, dy) {            // a soft lump through points on a face
      var q = uv.map(function (t) { var p = on(P, t[0], t[1]); return [p[0] + (dx || 0), p[1] + (dy || 0)]; });
      var n = q.length;
      c.beginPath();
      c.moveTo((q[n - 1][0] + q[0][0]) / 2, (q[n - 1][1] + q[0][1]) / 2);
      for (var j = 0; j < n; j++) {
        var nx = q[(j + 1) % n];
        c.quadraticCurveTo(q[j][0], q[j][1], (q[j][0] + nx[0]) / 2, (q[j][1] + nx[1]) / 2);
      }
      c.closePath();
    }
    var hex = [[0, -1.1 * s], [s, -0.55 * s], [s, 0.55 * s], [0, 1.1 * s], [-s, 0.55 * s], [-s, -0.55 * s]];
    c.save();
    c.translate(x, y);

    /* its shadow, thrown down and to the right, and in it the light the
       block gathers and lets through: ice casts a bright patch, not only
       a dark one */
    c.fillStyle = 'rgba(24,66,112,.22)';
    polyPath(c, [[0, 0], [0.95 * s, 0.6 * s], [1.95 * s, 1.15 * s], [0.95 * s, 1.72 * s], [-0.05 * s, 1.15 * s], [-s, 0.55 * s]]);
    c.fill();
    var cs = c.createRadialGradient(0.95 * s, 1.15 * s, 0, 0.95 * s, 1.15 * s, 0.7 * s);
    cs.addColorStop(0, 'rgba(' + hue + ',' + (0.3 + 0.25 * pulse).toFixed(3) + ')');
    cs.addColorStop(0.5, 'rgba(190,240,255,.3)'); cs.addColorStop(1, 'rgba(190,240,255,0)');
    c.fillStyle = cs;
    c.beginPath(); c.ellipse(0.95 * s, 1.15 * s, 0.7 * s, 0.38 * s, 0.5, 0, 6.2832); c.fill();

    /* the block, seen into: pale at the top, deep blue in the thick of it */
    var bg = c.createLinearGradient(-s * 0.6, -1.1 * s, s * 0.6, 1.1 * s);
    bg.addColorStop(0, '#dcf2fc'); bg.addColorStop(0.5, '#86c6e9'); bg.addColorStop(1, '#2d70a8');
    c.fillStyle = bg; polyPath(c, hex); c.fill();
    c.save(); polyPath(c, hex); c.clip();
    var cg = c.createRadialGradient(0, s * 0.05, 1, 0, s * 0.05, s * 1.1);
    cg.addColorStop(0, 'rgba(' + hue + ',' + (0.75 + 0.25 * pulse).toFixed(3) + ')');
    cg.addColorStop(0.55, 'rgba(' + hue + ',' + (0.3 + 0.2 * pulse).toFixed(3) + ')');
    cg.addColorStop(1, 'rgba(' + hue + ',0)');
    c.fillStyle = cg; c.fillRect(-s * 1.5, -s * 1.5, s * 3, s * 3);
    /* frosted through: milky, so nothing inside has a shape */
    var mg = c.createRadialGradient(-s * 0.15, s * 0.1, 0, 0, s * 0.1, s * 1.1);
    mg.addColorStop(0, 'rgba(244,250,255,.45)'); mg.addColorStop(1, 'rgba(226,240,250,.6)');
    c.fillStyle = mg; c.fillRect(-s * 1.2, -s * 1.2, s * 2.4, s * 2.4);
    c.restore();

    /* the three faces over it: the top frosted, the lit side clear, the
       side away from the sun deep */
    cubeFill(c, 0, F[0], s, 0.3);
    cubeFill(c, 1, F[1], s, 0.14);
    cubeFill(c, 2, F[2], s, 0.24);

    /* the lit face: a stream of bubbles caught rising, and darker where
       the ice is thickest, at its foot */
    c.save(); polyPath(c, F[1]); c.clip();
    var dg = c.createLinearGradient(0, -0.2 * s, 0, 1.1 * s);
    dg.addColorStop(0, 'rgba(20,70,130,0)'); dg.addColorStop(1, 'rgba(20,70,130,.3)');
    c.fillStyle = dg; c.fillRect(-s, -s, s, 2.2 * s);
    c.strokeStyle = 'rgba(255,255,255,.62)'; c.lineWidth = w(0.025);
    for (i = 0; i < 7; i++) {
      var bp = on(F[1], 0.3 + Math.sin(i * 1.9) * 0.04, 0.88 - i * 0.1);
      c.beginPath(); c.arc(bp[0], bp[1], s * (0.05 - i * 0.005), 0, 6.2832); c.stroke();
    }
    /* a feather of fracture inside, catching the light */
    var f0 = on(F[1], 0.55, 0.18), f1 = on(F[1], 0.72, 0.42), f2 = on(F[1], 0.62, 0.66);
    c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = w(0.16);
    c.beginPath(); c.moveTo(f0[0], f0[1]); c.quadraticCurveTo(f1[0], f1[1], f2[0], f2[1]); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = w(0.025);
    c.stroke();
    c.restore();

    /* the face away from the sun: a shell-shaped fracture shining in it,
       runnels where it has started to melt, and rime along its foot */
    c.save(); polyPath(c, F[2]); c.clip();
    c.fillStyle = dg; c.fillRect(0, -s, s, 2.2 * s);
    var cp = on(F[2], 0.58, 0.4);
    c.fillStyle = 'rgba(255,255,255,.13)';
    c.beginPath(); c.ellipse(cp[0], cp[1], s * 0.27, s * 0.15, -0.55, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = w(0.025);
    c.beginPath(); c.ellipse(cp[0], cp[1], s * 0.27, s * 0.15, -0.55, 3.6, 6.0); c.stroke();
    c.strokeStyle = 'rgba(236,250,255,.28)'; c.lineWidth = w(0.03);
    for (i = 0; i < 2; i++) {
      var r0 = on(F[2], 0.25 + i * 0.4, 0.08), r1 = on(F[2], 0.27 + i * 0.42, 0.62 + i * 0.1);
      c.beginPath(); c.moveTo(r0[0], r0[1]); c.lineTo(r1[0], r1[1]); c.stroke();
    }
    c.fillStyle = 'rgba(244,252,255,.6)';
    for (i = 0; i < 16; i++) {
      var rp = on(F[2], hh(i, 3), 0.8 + hh(i, 7) * 0.2);
      c.beginPath(); c.arc(rp[0], rp[1], s * (0.018 + hh(i, 11) * 0.025), 0, 6.2832); c.fill();
    }
    c.restore();

    /* the question mark of light, deep in the frosted ice: a wide glow of
       the turning colour, the mark in it, and a bright core */
    c.save();
    polyPath(c, hex); c.clip();
    c.translate(-s * 0.08, s * 0.32); c.rotate(-0.1);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    var qf = function (sz) { return '800 ' + Math.max(6, Math.round(sz)) + 'px "Baloo 2", "Comic Sans MS", system-ui, sans-serif'; };
    var qg = c.createRadialGradient(0, 0, 0, 0, 0, s * 0.8);
    qg.addColorStop(0, 'rgba(' + hue + ',' + (0.55 + 0.25 * pulse).toFixed(3) + ')'); qg.addColorStop(1, 'rgba(' + hue + ',0)');
    c.fillStyle = qg; c.beginPath(); c.arc(0, 0, s * 0.8, 0, 6.2832); c.fill();
    c.font = qf(s * 1.3);
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(' + hue + ',.95)'; c.lineWidth = Math.max(1, s * 0.14);
    c.strokeText('?', 0, 0);
    c.fillStyle = 'rgba(255,255,255,' + (0.85 + 0.15 * pulse).toFixed(3) + ')';
    c.fillText('?', 0, 0);
    c.restore();

    /* the edges, worn round: bright where they face the sun, a thin dark
       line where the block turns away; and a corner knocked off */
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = 'rgba(16,58,108,.5)'; c.lineWidth = w(0.05);
    c.beginPath(); c.moveTo(s, -0.55 * s); c.lineTo(s, 0.55 * s); c.lineTo(0, 1.1 * s); c.lineTo(-s, 0.55 * s); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = w(0.07);
    polyPath(c, F[0]); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = w(0.045);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 1.1 * s); c.moveTo(-s, -0.55 * s); c.lineTo(-s, 0.55 * s); c.stroke();
    c.fillStyle = 'rgba(232,248,255,.92)';
    polyPath(c, [[s, -0.55 * s], [s * 0.78, -0.44 * s], [s * 0.86, -0.3 * s], [s, -0.36 * s]]); c.fill();
    c.strokeStyle = 'rgba(30,90,150,.45)'; c.lineWidth = w(0.025);
    c.beginPath(); c.moveTo(s * 0.78, -0.44 * s); c.lineTo(s * 0.86, -0.3 * s); c.stroke();

    /* the snow on top: a cap settled on the back of it, its edge broken
       into lumps, thinner and bluer where it is in its own shade, slumped
       over the front edge in one place and sparkling */
    var cap = [];
    for (i = 0; i < 18; i++) {
      var ca = i / 18 * 6.2832, cr = 0.34 * (0.86 + 0.24 * hh(i, 21)) * (i & 1 ? 0.93 : 1.03);
      cap.push([0.4 + Math.cos(ca) * cr * 1.1, 0.44 + Math.sin(ca) * cr]);
    }
    c.fillStyle = 'rgba(96,146,190,.5)'; blob(F[0], cap, s * 0.03, s * 0.06); c.fill();
    var sg = c.createLinearGradient(-s * 0.6, -s * 1.1, s * 0.3, -s * 0.1);
    sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.6, '#f3f8fc'); sg.addColorStop(1, '#cfe0ee');
    c.fillStyle = sg; blob(F[0], cap); c.fill();
    var e0 = on(F[0], 0.26, 1), e1 = on(F[0], 0.42, 1);   // a lump slumped over the front edge
    c.fillStyle = '#eef5fa';
    c.beginPath(); c.moveTo(e0[0] - s * 0.04, e0[1] - s * 0.06);
    c.bezierCurveTo(e0[0], e0[1] + s * 0.12, e1[0] - s * 0.06, e1[1] + s * 0.16, e1[0] + s * 0.02, e1[1] - s * 0.02);
    c.lineTo(on(F[0], 0.34, 0.86)[0], on(F[0], 0.34, 0.86)[1]);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = w(0.04);
    var l0 = on(F[0], 0.1, 0.3), lm = on(F[0], 0.2, 0.12), l1 = on(F[0], 0.5, 0.1);
    c.beginPath(); c.moveTo(l0[0], l0[1]); c.quadraticCurveTo(lm[0], lm[1], l1[0], l1[1]); c.stroke();
    for (i = 0; i < 4; i++) {                 // the sparkle of it
      var tw = Math.max(0, Math.sin(a * 3.1 + i * 1.7));
      if (tw < 0.2) continue;
      var sp = on(F[0], [0.3, 0.52, 0.2, 0.46][i], [0.3, 0.42, 0.55, 0.66][i]), sl = s * 0.08 * tw;
      c.strokeStyle = 'rgba(255,255,255,' + tw.toFixed(3) + ')'; c.lineWidth = w(0.025);
      c.beginPath(); c.moveTo(sp[0] - sl, sp[1]); c.lineTo(sp[0] + sl, sp[1]);
      c.moveTo(sp[0], sp[1] - sl); c.lineTo(sp[0], sp[1] + sl); c.stroke();
    }

    /* snow drifted against its foot: low, lumpy, hugging the bottom edges */
    function drift(x0, y0, x1, y1, ht, seed) {
      var n = 6, dxl = x1 - x0, dyl = y1 - y0;
      c.beginPath(); c.moveTo(x0, y0);
      for (var j = 1; j <= n; j++) {
        var t0 = (j - 0.5) / n, t1 = j / n, bump = ht * (0.55 + 0.45 * Math.sin(Math.PI * t0)) * (0.7 + 0.5 * hh(seed, j));
        c.quadraticCurveTo(x0 + dxl * t0, y0 + dyl * t0 - bump, x0 + dxl * t1, y0 + dyl * t1 - bump * 0.35 * Math.sin(Math.PI * t1));
      }
      c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + ht * 0.7, x0, y0);
      c.closePath();
    }
    [[-1.12, 0.5, -0.12, 1.08, 0.22, 3], [-0.25, 1.12, 0.45, 0.82, 0.16, 5], [0.62, 0.66, 1.08, 0.48, 0.12, 9]].forEach(function (m) {
      c.fillStyle = 'rgba(96,146,190,.42)'; c.save(); c.translate(s * 0.03, s * 0.05);
      drift(m[0] * s, m[1] * s, m[2] * s, m[3] * s, m[4] * s, m[5]); c.fill(); c.restore();
      var dg2 = c.createLinearGradient(0, (m[1] + m[3]) / 2 * s - m[4] * s, 0, (m[1] + m[3]) / 2 * s + m[4] * s * 0.6);
      dg2.addColorStop(0, '#ffffff'); dg2.addColorStop(1, '#d6e6f2');
      c.fillStyle = dg2; drift(m[0] * s, m[1] * s, m[2] * s, m[3] * s, m[4] * s, m[5]); c.fill();
    });

    /* a glint running along the front edge of the top */
    var gp = (a * 0.35) % 1, g0 = on(F[0], 1, 0), g1 = on(F[0], 1, 1);
    c.fillStyle = 'rgba(255,255,255,' + (0.9 * Math.sin(gp * Math.PI)).toFixed(3) + ')';
    c.beginPath(); c.arc(g0[0] + (g1[0] - g0[0]) * gp, g0[1] + (g1[1] - g0[1]) * gp, s * 0.08, 0, 6.2832); c.fill();
    c.restore();
  }

  /* Where the course runs out. Not a banner or a flag — the ice itself
     changes: a wide apron of clean blue glacier, a bright lip where it
     starts, and spray hanging over it. */
  function drawFinish(y, o, B) {
    /* The run does not get a line drawn across it — it stops being a run.
       The ice breaks off in a ridge of blocks and beyond it is open snow.

       It used to be a white stroke with two pale rectangles behind it, and
       both rectangles ended in a hard horizontal edge straight across the
       frame. Three graphic bands stacked up; nothing about it said you had
       arrived anywhere. */
    var i, k, t, lx, ly;
    var w = CHUTE + 140, cx = scrX(o.x);
    /* Far enough that its far edge is never on screen: at 460 it ended in
       a hard horizontal line straight across the frame. */
    var past = 1500;

    PX.ctx.save();

    /* ---- the snowfield beyond, with a broken edge where the ice ends ---- */
    PX.ctx.beginPath();
    PX.ctx.moveTo(cx - w, y - past);
    PX.ctx.lineTo(cx + w, y - past);
    for (i = 24; i >= 0; i--) {
      t = i / 24;
      lx = cx - w + w * 2 * t;
      /* the break is ragged, and sags a little in the middle where the
         run has worn it thinnest */
      ly = y - Math.sin(t * Math.PI) * 26
             + Math.sin(t * 13.1 + o.d * 0.01) * 13
             + Math.sin(t * 31.7) * 5;
      PX.ctx.lineTo(lx, ly);
    }
    PX.ctx.closePath();
    var sg = PX.ctx.createLinearGradient(0, y, 0, y - past);
    sg.addColorStop(0, B.snowA);
    sg.addColorStop(0.55, B.snowA);
    sg.addColorStop(1, B.bankEdge || B.snowA);
    PX.ctx.fillStyle = sg;
    PX.ctx.fill();

    /* ---- the ridge: blocks of ice stood on end where it sheared ---- */
    for (i = 0; i < 26; i++) {
      t = (i + 0.5) / 26;
      lx = cx - w + w * 2 * t;
      ly = y - Math.sin(t * Math.PI) * 26 + Math.sin(t * 13.1 + o.d * 0.01) * 13;
      var h = 16 + Math.abs(Math.sin(i * 2.3 + o.d * 0.013)) * 30;
      var bw = 13 + ((i * 7) % 9);
      var lean = Math.sin(i * 1.7) * 0.22;
      PX.ctx.save();
      PX.ctx.translate(lx, ly);
      PX.ctx.rotate(lean);
      var bg = PX.ctx.createLinearGradient(0, -h, 0, h * 0.5);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.55, B.bankEdge || '#dff1fb');
      bg.addColorStop(1, B.bankShade);
      PX.ctx.fillStyle = bg;
      PX.ctx.beginPath();
      PX.ctx.moveTo(-bw, h * 0.5);
      PX.ctx.lineTo(-bw * 0.72, -h);
      PX.ctx.lineTo(bw * 0.78, -h * 0.86);
      PX.ctx.lineTo(bw, h * 0.5);
      PX.ctx.closePath();
      PX.ctx.fill();
      PX.ctx.strokeStyle = 'rgba(255,255,255,.85)'; PX.ctx.lineWidth = 2;
      PX.ctx.stroke();
      PX.ctx.restore();
    }

    /* ---- loose chunks scattered on the snow just past the break ---- */
    for (i = 0; i < 11; i++) {
      /* x and y need their own numbers. Taking both from one made every
         chunk fall on the same perfect diagonal. */
      var hx = Math.sin(i * 3.1 + o.d * 0.007);
      var hy = Math.abs(Math.sin(i * 1.73 + o.d * 0.019 + 2.2));
      var h2 = Math.abs(hx);
      var px = cx + hx * w * 0.82;
      var py = y - 40 - hy * 300;
      var r2 = 7 + h2 * 11;
      PX.ctx.fillStyle = 'rgba(150,186,212,.30)';
      PX.ctx.beginPath(); PX.ctx.ellipse(px + 3, py + 4, r2, r2 * 0.8, 0, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = B.bankEdge || '#eaf6ff';
      PX.ctx.beginPath();
      PX.ctx.moveTo(px - r2, py + r2 * 0.6);
      PX.ctx.lineTo(px - r2 * 0.5, py - r2);
      PX.ctx.lineTo(px + r2 * 0.8, py - r2 * 0.6);
      PX.ctx.lineTo(px + r2, py + r2 * 0.7);
      PX.ctx.closePath(); PX.ctx.fill();
      PX.ctx.strokeStyle = 'rgba(255,255,255,.8)'; PX.ctx.lineWidth = 1.6; PX.ctx.stroke();
    }

    /* ---- a last wash of light on the ice just short of it ---- */
    var lg = PX.ctx.createLinearGradient(0, y + 150, 0, y);
    lg.addColorStop(0, 'rgba(226,246,255,0)');
    lg.addColorStop(1, 'rgba(226,246,255,.40)');
    PX.ctx.fillStyle = lg;
    PX.ctx.fillRect(cx - CHUTE - 20, y, CHUTE * 2 + 40, 150);
    PX.ctx.restore();
  }


  /* A boulder from above: grey stone with a cap of snow sitting on its upper
     face, the join between them wavy rather than a clean arc. */
  /* A nunatak from above: a ridge, not a wall. The crest takes the light
     and holds what snow stays on it, the flanks fall away into the rock's
     own shadow, and both tips run out to nothing so you can see exactly
     where the ice starts again at either end of it. Every edge is read off
     nunEdge, which is also what the run collides against, so what looks
     like clear ice is clear ice. */
  function drawNunatak(o, B) {
    var d0 = Math.max(o.d, PX.W.dist + PX.PLAYER_Y - PX.VIEW_H - 80);
    var d1 = Math.min(o.d + o.span, PX.W.dist + PX.PLAYER_Y + 80);
    if (d1 <= d0) return;
    var n = Math.max(4, Math.ceil((d1 - d0) / 14)), i;

    /* One pass down the rock per band. `a` and `b` are how far out on each
       flank its two edges run — a number, or a function of how far down the
       rock you are, which is what lets a band pinch out to nothing and open
       up again. Reading them off nunEdge means a band follows the facets
       instead of cutting across them. */
    function band(a, b, dx, dy) {
      var k, dd, u, cx, y;
      var fa = typeof a === 'function' ? a : function () { return a; };
      var fb = typeof b === 'function' ? b : function () { return b; };
      PX.ctx.beginPath();
      for (k = 0; k <= n; k++) {
        dd = d0 + (d1 - d0) * k / n; u = (dd - o.d) / o.span;
        cx = scrX(chuteAt(dd) + o.rel) + (dx || 0); y = scrY(dd) + (dy || 0);
        if (k === 0) PX.ctx.moveTo(cx - nunEdge(o, dd, -1) * fa(u), y);
        else PX.ctx.lineTo(cx - nunEdge(o, dd, -1) * fa(u), y);
      }
      for (k = n; k >= 0; k--) {
        dd = d0 + (d1 - d0) * k / n; u = (dd - o.d) / o.span;
        cx = scrX(chuteAt(dd) + o.rel) + (dx || 0);
        PX.ctx.lineTo(cx + nunEdge(o, dd, 1) * fb(u), scrY(dd) + (dy || 0));
      }
      PX.ctx.closePath();
    }

    /* on the hill, low-poly (lowpoly.js): the snow drifted against it as here, then the ridge of
       faces over cross-sections fixed down its length */
    if (LP && PX.HILL) {
      PX.ctx.save();
      PX.ctx.fillStyle = B.cap || '#ffffff';
      PX.ctx.globalAlpha = 0.26; band(1.40, 1.40); PX.ctx.fill();
      PX.ctx.globalAlpha = 0.52; band(1.17, 1.17); PX.ctx.fill();
      PX.ctx.globalAlpha = 1;
      var K = Math.max(4, Math.round(o.span / 26)), step = o.span / K, secs = [];
      for (i = 0; i <= K; i++) {
        var sd = o.d + step * i;
        if (sd < d0 - step || sd > d1 + step) continue;
        secs.push({ k: i, y: scrY(sd), cx: scrX(chuteAt(sd) + o.rel), l: nunEdge(o, sd, -1), r: nunEdge(o, sd, 1) });
      }
      var drawn = LP.nunatak(PX.ctx, o, B, secs);
      PX.ctx.restore();
      if (drawn) return;
    }
    PX.ctx.save();
    band(1, 1, 7, 10);
    PX.ctx.fillStyle = B.shadow || 'rgba(86,132,176,.26)'; PX.ctx.fill();

    /* Snow drifts AGAINST a rock, not onto it — from straight above, a
       ridge is a dark thing with a bright collar of packed drift piled
       round it. Painted white down the middle instead it read as a crack
       in the ice, which is the one thing it must not look like. */
    PX.ctx.fillStyle = B.cap || '#ffffff';
    PX.ctx.globalAlpha = 0.26; band(1.40, 1.40); PX.ctx.fill();
    PX.ctx.globalAlpha = 0.52; band(1.17, 1.17); PX.ctx.fill();
    PX.ctx.globalAlpha = 1;

    band(1, 1);
    PX.ctx.fillStyle = B.rockDark; PX.ctx.fill();
    PX.ctx.save(); PX.ctx.clip();

    band(0.74, 0.14);                                 // the lit flank
    PX.ctx.fillStyle = B.rock; PX.ctx.fill();

    /* And the faces between the facets, each one taking the light a little
       differently. Without them the lit flank is one flat brown shape the
       whole length of the rock. */
    var nodes = o.el.length;
    for (i = 0; i < nodes - 1; i++) {
      var ua = i / (nodes - 1), ub = (i + 1) / (nodes - 1);
      var sda = o.d + o.span * ua, sdb = o.d + o.span * ub;
      if (sdb < d0 || sda > d1) continue;
      var tone = ((i * 7919) % 5) / 5;
      PX.ctx.fillStyle = tone < 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(22,30,40,.13)';
      /* Along the flank, not across the rock: a quad spanning both edges
         reads as a band painted over it. */
      PX.ctx.beginPath();
      PX.ctx.moveTo(scrX(chuteAt(sda) + o.rel) - nunEdge(o, sda, -1), scrY(sda));
      PX.ctx.lineTo(scrX(chuteAt(sdb) + o.rel) - nunEdge(o, sdb, -1), scrY(sdb));
      PX.ctx.lineTo(scrX(chuteAt(sdb) + o.rel) - nunEdge(o, sdb, -1) * 0.18, scrY(sdb));
      PX.ctx.lineTo(scrX(chuteAt(sda) + o.rel) - nunEdge(o, sda, -1) * 0.18, scrY(sda));
      PX.ctx.closePath(); PX.ctx.fill();
    }

    /* Two cracks running the LENGTH of it, which is how a ridge of rock
       breaks. Across it they read as hoops on a barrel; along it they
       split the thing into blocks. */
    PX.ctx.strokeStyle = 'rgba(28,38,50,.28)'; PX.ctx.lineWidth = 2.4;
    [-0.30, 0.34].forEach(function (f, ci) {
      PX.ctx.beginPath();
      for (var k = 0; k <= n; k++) {
        var dd2 = d0 + (d1 - d0) * k / n;
        var e = f < 0 ? -nunEdge(o, dd2, -1) : nunEdge(o, dd2, 1);
        var wob = Math.sin(dd2 * 0.016 + o.ph + ci * 2.1) * 0.16;
        var xx = scrX(chuteAt(dd2) + o.rel) + e * (Math.abs(f) + wob);
        if (k === 0) PX.ctx.moveTo(xx, scrY(dd2)); else PX.ctx.lineTo(xx, scrY(dd2));
      }
      PX.ctx.stroke();
    });

    /* Fractures: short, angled, never reaching across — a line all the way
       over turned the thing into a barrel with hoops on it. */
    PX.ctx.strokeStyle = 'rgba(34,46,60,.34)'; PX.ctx.lineCap = 'round';
    var fstep = 46, fbase = Math.ceil(d0 / fstep) * fstep;
    for (i = 0; fbase + i * fstep < d1; i++) {
      var fd = fbase + i * fstep;
      var fl = nunEdge(o, fd, -1), fr = nunEdge(o, fd, 1);
      var fx = scrX(chuteAt(fd) + o.rel), fy = scrY(fd);
      var side = ((i * 7919) % 11) < 5 ? -1 : 1;
      var inn = ((i * 104729) % 7) / 7 * 0.34;
      var len = (side < 0 ? fl : fr) * (0.44 + ((i * 7717) % 5) / 11);
      PX.ctx.lineWidth = 2 + ((i * 31) % 2);
      PX.ctx.beginPath();
      PX.ctx.moveTo(fx + side * (side < 0 ? fl : fr) * inn, fy - 4);
      PX.ctx.lineTo(fx + side * ((side < 0 ? fl : fr) * inn + len), fy + 7);
      PX.ctx.stroke();
    }
    PX.ctx.restore();

    band(1, 1);
    PX.ctx.strokeStyle = 'rgba(52,72,92,.40)'; PX.ctx.lineWidth = 2; PX.ctx.stroke();
    PX.ctx.restore();
  }

  /* ---- painted once, blitted after ----
     A pine is a few hundred points and a stone four clipped passes; the
     scenery past the banks alone is dozens of them, every frame. None of
     it moves, so each is painted once into a little canvas of its own at
     the screen's resolution and copied from then on.
     While one stretch fades into the next the colours change every frame.
     That used to mean drawing everything fresh for the length of the fade,
     which doubled the cost of a frame, and at its end every stone and pine
     on screen painted its new picture in the same frame: thirty to sixty
     canvases at once, which a phone felt as the game freezing each time the
     hill changed. Now a thing keeps its picture in the old stretch's
     colours and gets one in the new, and the two are crossfaded. Pictures
     are made a few a frame (SPRITES_PER_FRAME); a thing whose picture is
     not made yet is drawn fresh, exactly as before, so nothing pops. The
     new stretch's are begun a second and a half before it (NEXT), so the
     fade opens with them made. */
  var SPRITES_PER_FRAME = 4, spriteBudget = SPRITES_PER_FRAME;
  var FADING = null, NEXT = null;   // set by render(): { from, to, t } through a fade; the stretch about to come
  function fadeOf() {
    if (!PX.W || PX.W.course || PX.W.biome === 0 || PX.W.biomeT >= FADE) return null;
    return { from: BIOMES[zoneB(PX.W.biome - 1)], to: biome(), t: PX.W.biomeT / FADE };
  }
  function nextOf() {
    if (!PX.W || PX.W.course || PX.W.biomeT < zoneLen() - PX.W.speed * 90) return null;
    return BIOMES[zoneB(PX.W.biome + 1)];
  }
  /* o's picture under key, made now by make() if the frame can afford it.
     A thing holds one picture; through a fade, and the run-up to one, two. */
  function pictureOf(o, key, make, keep) {
    var P = o._pics || (o._pics = []), s = null, i;
    for (i = 0; i < P.length; i++) if (P[i].k === key) { s = P[i].s; break; }
    if (i === P.length) {
      if (spriteBudget <= 0) return null;
      spriteBudget--;
      s = make();
      P.push({ k: key, s: s });
    }
    while (P.length > keep) free(P.splice(P[0].k === key ? 1 : 0, 1)[0]);   // the oldest: the stretch behind
    return s;
  }
  /* A picture let go is kept for the next one of about its size
     (takeCanvas). A canvas was made and thrown away for every rock, tree
     and bridge that went by, some fourteen a second, and a thing that left
     the hill took its pictures with it for the garbage collector to find:
     the memory piled up and was cleared all at once, a freeze of 0.4 to
     0.5 s every few minutes on the iPhone (test.html, report 6, 24 Nov
     2026). Past POOL_MAX pixels a picture is emptied as before (its memory
     now, not at the next GC). One let go is marked dead and never drawn
     again: its canvas may already be another thing's. */
  /* One that does not fit there is emptied (its memory now) but the canvas
     itself is kept too (EMPTY_CV) and sized again for a later picture, so
     the hill never throws a canvas away: the iPhone still froze for 0.4 s
     about every 155 s with nearly all of the time outside the page's
     script (report 10, 24 Nov 2026), some 7,500 canvases thrown away in a
     quarter of an hour for it to clear. */
  var POOL = [], POOL_PX = 0, POOL_MAX = 6e6, POOL_N = 24, EMPTY_CV = [];
  function free(p) {
    var s = p && p.s;
    if (!s || !s.cv || s.dead) return;
    var cv = s.cv, px = cv.width * cv.height;
    s.dead = true; s.cv = null;
    if (px > 0 && POOL_PX + px <= POOL_MAX && POOL.length < POOL_N) { POOL.push(cv); POOL_PX += px; PICS.pooled++; }
    else { cv.width = cv.height = 0; if (EMPTY_CV.length < 400) EMPTY_CV.push(cv); }
  }
  function freeAll(o) {                  // a thing leaving the hill lets its pictures go with it
    var i;
    if (o._pics) { for (i = 0; i < o._pics.length; i++) free(o._pics[i]); o._pics = null; }
    if (o._roofs) { for (i = 0; i < o._roofs.length; i++) free({ s: o._roofs[i] }); o._roofs = null; }
    if (o._crv) { freeAll(o._crv.U); freeAll(o._crv.O); o._crv = null; }   // a crevasse's two pictures (drawCrevasse)
    if (o._gr) { freeAll(o._gr.L); freeAll(o._gr.R); o._gr = null; }        // a gate's two holes (gateRimPic)
  }
  /* the smallest kept canvas that holds pw by ph, if one is not much bigger */
  function takeCanvas(pw, ph) {
    var best = -1, bestA = Infinity, need = pw * ph;
    for (var i = 0; i < POOL.length; i++) {
      var c = POOL[i], a = c.width * c.height;
      if (c.width >= pw && c.height >= ph && a < bestA && a <= need * 1.6 + 4096) { best = i; bestA = a; }
    }
    if (best < 0) return null;
    POOL_PX -= bestA;
    return POOL.splice(best, 1)[0];
  }
  /* Draws o from its pictures and says whether it could; when it could
     not, the caller draws it fresh in B. key(P) names o's picture in a
     palette P, paint(P) makes it. */
  function drawPictured(o, x, y, B, key, paint) {
    if (!PX.HILL) return false;           // a comic or an icon: painted fresh, at its own size (a picture made at the hill's size came out blurred)
    var F = (B === PX.PAL) ? FADING : null, N = (B === PX.PAL) ? NEXT : null;
    if (PX.PREP) {                        // just above the screen (prepAhead): its pictures made, nothing drawn
      if (!F) {
        pictureOf(o, key(B), function () { return paint(B); }, N ? 2 : 1);
        if (N && spriteBudget > 0) pictureOf(o, key(N), function () { return paint(N); }, 2);
      } else {
        pictureOf(o, key(F.from), function () { return paint(F.from); }, 2);
        pictureOf(o, key(F.to), function () { return paint(F.to); }, 2);
      }
      return true;
    }
    if (!F) {
      var one = pictureOf(o, key(B), function () { return paint(B); }, N ? 2 : 1);
      if (N && spriteBudget > 2)            // what is on the hill now goes first
        pictureOf(o, key(N), function () { return paint(N); }, 2);
      if (one) blit(one, x, y);
      return !!one;
    }
    var kf = key(F.from), kt = key(F.to);
    var sf = pictureOf(o, kf, function () { return paint(F.from); }, 2);
    var st = pictureOf(o, kt, function () { return paint(F.to); }, 2);
    if (!sf || !st) return false;
    /* the new over the old, at alphas that sum, for an opaque pixel, to
       the alpha this thing is drawn at and to a mix of t of the new one */
    var a0 = PX.ctx.globalAlpha, an = a0 * F.t, ao = an >= 1 ? 1 : a0 * (1 - F.t) / (1 - an);
    PX.ctx.globalAlpha = ao; blit(sf, x, y);
    PX.ctx.globalAlpha = an; blit(st, x, y);
    PX.ctx.globalAlpha = a0;
    return true;
  }
  /* The box runs from (x0, y0) to (x1, y1) around the thing's centre, with
     room for the shadow it throws, which is painted into it too. */
  /* every picture made, counted (test.html's bench reads it, _pics): how
     many, how long they took, how many pixels; the wide ones (a bridge's
     roof, as wide as the screen) on their own */
  var PICS = { n: 0, ms: 0, max: 0, px: 0, wide: 0, wideMs: 0, wideMax: 0, widePx: 0, reused: 0, pooled: 0, ahead: 0, resized: 0 };
  function spriteOf(x0, y0, x1, y1, paint) {
    if (typeof document === 'undefined') return null;
    var t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    var w = x1 - x0, h = y1 - y0, pw = Math.ceil(w * PX.drawK), ph = Math.ceil(h * PX.drawK);
    var cv = takeCanvas(pw, ph), reused = !!cv;
    if (!cv && EMPTY_CV.length) {      // sized again: its context is as new, its pixels clear
      cv = EMPTY_CV.pop(); cv.width = pw; cv.height = ph; PICS.resized++;
    }
    if (!cv) {
      cv = document.createElement('canvas');
      if (!cv) return null;
      cv.width = pw; cv.height = ph;
    }
    var crop = !!(LP && LP.crop());
    var cx = cv.getContext ? cv.getContext('2d') : null;
    if (!cx) return null;
    if (reused) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); PICS.reused++; }
    /* painted inside a save, so what it leaves set (a clip, an alpha) goes
       with it and the canvas is as new for the next picture */
    cx.save();
    cx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    var keep = PX.ctx, keepInk = INK, ink = null; PX.ctx = cx;
    INK = crop ? { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, body: false } : null;
    try { paint(-x0, -y0); } finally { PX.ctx = keep; cx.restore(); ink = INK; INK = keepInk; }
    if (t0) {
      var dt = performance.now() - t0, px = pw * ph;
      PICS.n++; PICS.ms += dt; PICS.px += px; if (dt > PICS.max) PICS.max = dt;
      if (w > PX.VIEW_W) { PICS.wide++; PICS.wideMs += dt; PICS.widePx += px; if (dt > PICS.wideMax) PICS.wideMax = dt; }
    }
    var spr = { cv: cv, x0: x0, y0: y0, w: w, h: h, pw: pw, ph: ph };
    if (ink && ink.body && ink.x1 > ink.x0) {        // every part of it said where it drew: only that part goes on the screen
      var ix0 = Math.max(0, Math.floor(ink.x0) - 3), iy0 = Math.max(0, Math.floor(ink.y0) - 3);   // and the smoothing round the edges
      var ix1 = Math.min(pw, Math.ceil(ink.x1) + 3), iy1 = Math.min(ph, Math.ceil(ink.y1) + 3);
      if (ix1 > ix0 && iy1 > iy0) { spr.cx = ix0; spr.cy = iy0; spr.cw = ix1 - ix0; spr.ch = iy1 - iy0; }
    }
    return spr;
  }
  /* Where on its picture a thing is drawn, so each frame puts only that part on the screen. The box
     holds the thing, its shadow and room to spare: over a Freeride only 31% of it was drawn on (27%
     with the low-poly things, whose boxes are taller), and a phone fills every pixel it is given,
     empty or not. Found from the drawing itself, never read back from the picture: read back, the
     pictures had to be kept off the GPU and were painted by the phone's own processor, and the OPPO
     went from 54.8 to 52.1 fps (23 Dec 2026). The low-poly things say where their points went
     (lowpoly.js trackOff), the shadow says where it fell (castShadow); a picture is cut only when
     its body said so (the things drawn the old way are not cut). In canvas pixels. */
  var INK = null;
  function inkAdd(lx0, ly0, lx1, ly1, body) {      // a box in the current drawing's own units
    if (!INK || !PX.ctx.getTransform) return;
    var m = PX.ctx.getTransform();
    if (!m) return;
    var xs = [lx0, lx1, lx0, lx1], ys = [ly0, ly0, ly1, ly1];
    for (var i = 0; i < 4; i++) {
      var X = m.a * xs[i] + m.c * ys[i] + m.e, Y = m.b * xs[i] + m.d * ys[i] + m.f;
      if (X < INK.x0) INK.x0 = X; if (X > INK.x1) INK.x1 = X; if (Y < INK.y0) INK.y0 = Y; if (Y > INK.y1) INK.y1 = Y;
    }
    if (body) INK.body = true;
  }
  if (LP) LP.inkSink(inkAdd);
  function rockKey(P) { return P.rock + P.rockDark + (P.cap || '') + (P.rocks ? P.rocks.join() : '') + '|' + PX.drawK; }
  function treeKey(P) { return P.tree + P.treeDark + (P.cap || '') + (P.snowyTrees || 0) + (P.trees ? P.trees.join() : '') + '|' + PX.drawK; }
  function plantKey(P) { return (P.flora ? P.flora + P.trunk : '') + treeKey(P); }
  function blit(spr, x, y) {
    if (spr.dead) return;
    if (spr.cw === undefined) PX.ctx.drawImage(spr.cv, 0, 0, spr.pw, spr.ph, x + spr.x0, y + spr.y0, spr.w, spr.h);
    else if (spr.cw > 0) {                           // only where it is drawn on (INK)
      var kx = spr.w / spr.pw, ky = spr.h / spr.ph;
      PX.ctx.drawImage(spr.cv, spr.cx, spr.cy, spr.cw, spr.ch, x + spr.x0 + spr.cx * kx, y + spr.y0 + spr.cy * ky, spr.cw * kx, spr.ch * ky);
    }
  }

  /* ---- one sun for the whole hill ----
     Low in the upper left, where every highlight in the game already sits.
     Each thing standing on the ice throws its shadow the same way, down
     and to the right, as long as the thing is tall: a pine a long one, a
     boulder a short one. It used to be a round disc under everything, the
     same for a tree as for a stone, which is what made them read as
     stickers laid on the ice rather than things standing on it. Under the
     long shadow a tight, darker one where it meets the ice — the contact
     that says it is heavy and it is there. */
  var SUN_DX = 0.6, SUN_DY = 0.8;
  function castShadow(r, h, col) {
    var L = h, ang = Math.atan2(SUN_DY, SUN_DX), w = r * 0.78;
    PX.ctx.save();
    PX.ctx.translate(SUN_DX * r * 0.2, SUN_DY * r * 0.2);   // starts under its far side, no halo on the lit one
    PX.ctx.rotate(ang);
    PX.ctx.fillStyle = col;
    PX.ctx.beginPath();
    PX.ctx.moveTo(0, -w);
    PX.ctx.bezierCurveTo(L * 0.45, -w, L * 0.8, -w * 0.62, L, -w * 0.34);
    PX.ctx.quadraticCurveTo(L + w * 0.5, 0, L, w * 0.34);
    PX.ctx.bezierCurveTo(L * 0.8, w * 0.62, L * 0.45, w, 0, w);
    PX.ctx.arc(0, 0, w, Math.PI / 2, Math.PI * 1.5);
    PX.ctx.closePath(); PX.ctx.fill();
    PX.ctx.globalAlpha = 0.5;                            // softer towards its tip
    PX.ctx.beginPath(); PX.ctx.ellipse(L * 0.35, 0, L * 0.55 + w * 0.3, w * 1.15, 0, 0, 6.2832); PX.ctx.fill();
    if (INK) inkAdd(-Math.max(w, L * 0.2 + w * 0.3) - 1, -w * 1.15 - 1, Math.max(L + w * 0.5, L * 0.9 + w * 0.3) + 1, w * 1.15 + 1);
    PX.ctx.restore();
    PX.ctx.fillStyle = 'rgba(16,40,72,.22)';             // contact
    PX.ctx.beginPath(); PX.ctx.ellipse(r * 0.1, r * 0.14, r * 0.84, r * 0.78, 0, 0, 6.2832); PX.ctx.fill();
    if (INK) inkAdd(r * 0.1 - r * 0.84 - 1, r * 0.14 - r * 0.78 - 1, r * 0.1 + r * 0.84 + 1, r * 0.14 + r * 0.78 + 1);
  }

  /* how long a stone's shadow is: as tall as it stands */
  function rockShadow(o, look) {
    if (look === 'berg' || look === 'crate' || look === 'barrel' || look === 'anchor') return harbourShadow(o, look);
    if (look === 'scree') return o.r * 0.85;
    if (look === 'ice') return o.r * 0.8;
    return o.r * (formOf(o, 4) === 2 ? 0.45 : formOf(o, 4) === 1 ? 1.0 : 0.7);
  }
  /* The rolling boulder. Round, or it would not roll; the light stays put
     (upper left) and its face turns under it: its marks, a fleck of lichen,
     a crack, snow packed into a hollow, sit on a ball and are carried over
     the top along its way, foreshortened as they go round. A hop as it
     drops off the bank, a small bounce now and then after. */
  /* The rolling boulder. Round, or it would not roll; the light stays put
     (upper left) and its face turns under it: its marks sit on a ball and
     are carried over the top along its way, foreshortened as they go
     round, and a seam right round it sweeps across the face, which is what
     says rolling at a glance. Each one its own (its outline, its tone, where
     its marks are, off its row's hash), and of the stone of the stretch it
     came down in (the stretch's own kinds, `rocks` in biomes.js; owner,
     13 Dec 2026): plain granite, lichened, split, banded, a ball of the
     glacier's ice, or lava rock with its cracks still glowing. A hop as it
     drops off the bank, a small bounce now and then after. */
  var ROLL_LOOKS = { stone: 1, moss: 1, split: 1, banded: 1, ice: 1, lava: 1 };
  var ROLL_LICHEN = ['rgba(204,186,84,.9)', 'rgba(222,132,52,.85)', 'rgba(166,186,150,.9)', 'rgba(190,200,92,.88)'];
  function rollLook(o, B) {
    if (!o.look) {
      var list = (B.rocks || ['stone']).filter(function (l) { return ROLL_LOOKS[l]; });
      o.look = list.length ? list[Math.floor(o.seed * 7919) % list.length] : 'stone';
    }
    return o.look;
  }
  function drawRoller(x, y, o, B) {
    var r = o.r, k, c = chuteAt(o.d), fromWall = (o.x - c) * o.dir + CHUTE, look = rollLook(o, B);
    var ice = look === 'ice', lava = look === 'lava', sd = Math.round(o.seed * 997);
    var hop = fromWall > -r && fromWall < 80 ? Math.sin(clamp((fromWall + r) / (80 + r), 0, 1) * Math.PI) * 16
                                              : Math.abs(Math.sin(o.spin * 0.55)) * 2.5;
    PX.ctx.save();
    PX.ctx.translate(x, y);
    castShadow(r * (1 - hop / 70), r * 0.7 + hop * 0.6, ice ? 'rgba(26,88,150,.24)' : (B.shadow || 'rgba(86,132,176,.26)'));
    PX.ctx.translate(0, -hop);
    var n = ice ? 8 : 11, pt = [];
    for (k = 0; k < n; k++) {
      var a = k / n * 6.2832 + o.spin * o.dir * 0.12, rr = r * ((ice ? 0.9 : 0.87) + (ice ? 0.1 : 0.13) * hh(sd + k, 3));
      pt.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    function body() {
      PX.ctx.beginPath();
      if (ice) {                                                      // ice breaks in faces: corners kept
        PX.ctx.moveTo(pt[0][0], pt[0][1]);
        for (var m = 1; m < n; m++) PX.ctx.lineTo(pt[m][0], pt[m][1]);
      } else {
        PX.ctx.moveTo((pt[n - 1][0] + pt[0][0]) / 2, (pt[n - 1][1] + pt[0][1]) / 2);
        for (var q = 0; q < n; q++) {
          var nx = pt[(q + 1) % n];
          PX.ctx.quadraticCurveTo(pt[q][0], pt[q][1], (pt[q][0] + nx[0]) / 2, (pt[q][1] + nx[1]) / 2);
        }
      }
      PX.ctx.closePath();
    }
    var dark = ice ? '#7cc3e8' : lava ? '#2a2422' : B.rockDark, lit = ice ? '#dff4fd' : lava ? '#4a3f3a' : B.rock;
    body();
    PX.ctx.strokeStyle = ice ? 'rgba(30,96,150,.55)' : 'rgba(30,44,62,.62)'; PX.ctx.lineWidth = 4.5; PX.ctx.stroke();
    PX.ctx.fillStyle = dark; PX.ctx.fill();
    PX.ctx.save();
    body(); PX.ctx.clip();
    PX.ctx.fillStyle = lit;                                             // the lit side
    PX.ctx.beginPath(); PX.ctx.ellipse(-r * 0.24, -r * 0.26, r * 0.9, r * 0.84, -0.4, 0, 6.2832); PX.ctx.fill();
    var tone = (o.seed * 7.7) % 1;                                    // a warmer or a colder grey
    if (!ice && !lava && (tone < 0.33 || tone > 0.66)) {
      PX.ctx.fillStyle = tone < 0.33 ? 'rgba(130,96,60,.14)' : 'rgba(50,80,120,.13)';
      PX.ctx.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
    }
    /* a point on the ball, carried round: where it shows, how square it
       faces us (0 at the rim), or null on the far side */
    function onBall(th, ph) {
      var face = Math.cos(th);
      if (face <= 0.05) return null;
      return { x: o.dir * r * 0.94 * Math.sin(th) * Math.cos(ph), y: r * 0.94 * Math.sin(ph), f: face, g: Math.cos(ph) };
    }
    /* the seam, square to the axis it turns on; banded stone has its bands
       all round it the same way, so they sweep across together */
    var seams = look === 'banded' ? 6 : 2;
    for (var sm = 0; sm < seams; sm++) {
      var sth = o.spin + sm * 6.2832 / seams, sface = Math.cos(sth);
      if (sface <= 0) continue;
      PX.ctx.save();
      PX.ctx.translate(o.dir * r * 0.94 * Math.sin(sth), 0);
      if (look === 'banded') {
        PX.ctx.fillStyle = sm % 2 ? 'rgba(255,232,194,.55)' : 'rgba(84,42,16,.46)';
        PX.ctx.beginPath(); PX.ctx.ellipse(0, 0, Math.max(1.5, r * 0.26 * sface), r * 0.99, 0, 0, 6.2832); PX.ctx.fill();
      } else if (ice) {
        PX.ctx.strokeStyle = 'rgba(255,255,255,.6)'; PX.ctx.lineWidth = 1.4;  // a fracture plane, catching the light
        PX.ctx.beginPath(); PX.ctx.ellipse(0, 0, Math.max(1, r * 0.2 * sface), r * 0.95, 0, -1.4, 1.4); PX.ctx.stroke();
      } else {
        var deep = look === 'split';
        if (!lava) {
          PX.ctx.fillStyle = deep ? 'rgba(255,255,255,.3)' : 'rgba(40,50,64,.22)';
          PX.ctx.beginPath(); PX.ctx.ellipse(deep ? -o.dir * r * 0.05 : 0, 0, Math.max(1.5, r * (deep ? 0.12 : 0.22) * sface), r * 0.98, 0, 0, 6.2832); PX.ctx.fill();
        }
        var crackW = lava ? [[r * 0.2, 'rgba(255,96,24,.3)'], [r * 0.08, '#ff7a26'], [r * 0.03, 'rgba(255,236,160,.95)']]
                   : deep ? [[r * 0.13, 'rgba(14,20,32,.78)'], [r * 0.035, colA(B.cap || '#ffffff', 0.7)]]
                          : [[1.3, 'rgba(24,32,46,.4)']];
        PX.ctx.lineCap = 'round'; PX.ctx.lineJoin = 'round';
        for (var cw = 0; cw < crackW.length; cw++) {
          PX.ctx.strokeStyle = crackW[cw][1]; PX.ctx.lineWidth = crackW[cw][0];
          PX.ctx.beginPath();
          for (var sq = -4; sq <= 4; sq++) {
            var syy = sq / 4 * r * 0.9, sxx = Math.sin(sq * 1.9 + o.seed * 9) * r * 0.06 * sface;
            if (sq === -4 || (!deep && !lava && sq === 1)) PX.ctx.moveTo(sxx, syy); else PX.ctx.lineTo(sxx, syy);
          }
          PX.ctx.stroke();
        }
      }
      PX.ctx.restore();
    }
    /* the marks */
    var marks = PX.SPARE ? 14 : 24;                 // (at low effects fewer, but enough to tell its stone)
    for (k = 0; k < marks; k++) {
      /* spread round it by the golden angle, so whichever way it has turned
         about half of them face us (by the hash alone, some faces were bare) */
      var P = onBall(k * 2.39996 + hh(sd + k, 7) * 0.8 + o.spin, (hh(sd + k, 9) - 0.5) * 2.3);
      if (!P) continue;
      var kind = k % 4 === 3 ? 3 : k % 3, sz = r * (0.13 + 0.13 * hh(sd + k, 11));
      if (look === 'moss' && kind) { kind = 1; sz *= 1.45; }         // lichened all over
      PX.ctx.save();
      PX.ctx.translate(P.x, P.y);
      PX.ctx.scale(Math.max(0.15, P.f), Math.max(0.3, P.g));
      if (ice) {
        if (kind === 1 || kind === 3) {                               // air frozen into it
          PX.ctx.fillStyle = 'rgba(255,255,255,.7)';
          PX.ctx.beginPath(); PX.ctx.arc(0, 0, sz * (kind === 3 ? 0.35 : 0.55), 0, 6.2832); PX.ctx.fill();
        } else if (kind === 2) {
          PX.ctx.strokeStyle = 'rgba(255,255,255,.55)'; PX.ctx.lineWidth = 1.2;
          PX.ctx.beginPath(); PX.ctx.moveTo(-sz, -sz * 0.3); PX.ctx.lineTo(sz * 0.2, sz * 0.25); PX.ctx.lineTo(sz, -sz * 0.1); PX.ctx.stroke();
        } else {                                                      // a deeper blue in it
          PX.ctx.fillStyle = 'rgba(40,130,200,.22)';
          PX.ctx.beginPath(); PX.ctx.ellipse(0, 0, sz * 1.4, sz, 0.4, 0, 6.2832); PX.ctx.fill();
        }
      } else if (lava) {
        if (kind === 0 || kind === 3) {                               // its pores
          PX.ctx.fillStyle = 'rgba(0,0,0,.42)';
          PX.ctx.beginPath(); PX.ctx.arc(0, 0, sz * 0.45, 0, 6.2832); PX.ctx.fill();
        } else if (kind === 1 || kind === 2) {                        // a crack still glowing
          PX.ctx.lineCap = 'round'; PX.ctx.lineJoin = 'round';
          PX.ctx.beginPath(); PX.ctx.moveTo(-sz * 1.3, -sz * 0.4); PX.ctx.lineTo(-sz * 0.2, sz * 0.3); PX.ctx.lineTo(sz * 0.5, -sz * 0.05); PX.ctx.lineTo(sz * 1.3, sz * 0.2);
          PX.ctx.strokeStyle = 'rgba(255,96,24,.32)'; PX.ctx.lineWidth = 7; PX.ctx.stroke();
          PX.ctx.strokeStyle = '#ff7a26'; PX.ctx.lineWidth = 3; PX.ctx.stroke();
          PX.ctx.strokeStyle = 'rgba(255,236,160,.95)'; PX.ctx.lineWidth = 1.1; PX.ctx.stroke();
        }
      } else if (kind === 0) {                                        // snow packed in a hollow
        PX.ctx.fillStyle = '#ffffff';
        PX.ctx.beginPath(); PX.ctx.ellipse(0, 0, sz * 1.4, sz * 1.1, 0.3, 0, 6.2832); PX.ctx.fill();
      } else if (kind === 1) {                                        // lichen: dark, or the stretch's colours
        if (look === 'moss') {                                        // a crust of it, lobed, its rim pale
          PX.ctx.fillStyle = ROLL_LICHEN[k % ROLL_LICHEN.length];
          PX.ctx.beginPath();
          for (var lb = 0; lb < 4; lb++) { var la = lb * 1.57 + k; PX.ctx.moveTo(Math.cos(la) * sz * 0.45 + sz * 0.6, Math.sin(la) * sz * 0.45); PX.ctx.arc(Math.cos(la) * sz * 0.45, Math.sin(la) * sz * 0.45, sz * 0.6, 0, 6.2832); }
          PX.ctx.fill();
          PX.ctx.strokeStyle = 'rgba(255,255,230,.35)'; PX.ctx.lineWidth = 0.8; PX.ctx.stroke();
        } else {
          PX.ctx.fillStyle = 'rgba(30,40,36,.42)';
          PX.ctx.beginPath(); PX.ctx.ellipse(0, 0, sz * 0.9, sz * 0.7, 0, 0, 6.2832); PX.ctx.fill();
        }
      } else if (kind === 3) {                                        // grain: a pale fleck
        PX.ctx.fillStyle = look === 'moss' ? ROLL_LICHEN[(k + 1) % ROLL_LICHEN.length] : 'rgba(236,242,248,.5)';
        PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.07, 0, 6.2832); PX.ctx.fill();
      } else {                                                        // a crack
        PX.ctx.strokeStyle = 'rgba(24,32,46,.55)'; PX.ctx.lineWidth = 1.8;
        PX.ctx.beginPath(); PX.ctx.moveTo(-sz, -sz * 0.4); PX.ctx.lineTo(-sz * 0.1, sz * 0.2); PX.ctx.lineTo(sz * 0.9, sz * 0.05); PX.ctx.stroke();
      }
      PX.ctx.restore();
    }
    /* turned away from the sun: the lower right falls into shade, round;
       ice is lit through, a bright edge on the far side */
    var sg = PX.ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.15, 0, 0, r * 1.08);
    sg.addColorStop(0, ice ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.18)');
    sg.addColorStop(0.55, 'rgba(255,255,255,0)');
    sg.addColorStop(1, ice ? 'rgba(20,80,140,.38)' : 'rgba(18,28,44,.42)');
    PX.ctx.fillStyle = sg; PX.ctx.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
    if (ice) {
      PX.ctx.strokeStyle = 'rgba(255,255,255,.7)'; PX.ctx.lineWidth = 2;
      PX.ctx.beginPath(); PX.ctx.arc(r * 0.1, r * 0.1, r * 0.78, 0.2, 1.4); PX.ctx.stroke();
    }
    PX.ctx.restore();
    PX.ctx.restore();
  }

  /* Where a boulder has rolled: a pressed groove along its row from the
     bank it came off, dented where it bounced. Under everything. */
  function drawRollTracks() {
    if (!PX.W.tracks || !PX.W.tracks.length) return;
    for (var i = 0; i < PX.W.tracks.length; i++) {
      var t = PX.W.tracks[i], y = scrY(t.d);
      if (y < -40 || y > PX.VIEW_H + 40) continue;
      var c = chuteAt(t.d), lim = CHUTE + 6;
      var a = clamp(t.x0, c - lim, c + lim), b = clamp(t.x1, c - lim, c + lim);
      if (Math.abs(b - a) < 2) continue;
      var xa = scrX(Math.min(a, b)), xb = scrX(Math.max(a, b)), h = ROLL_R * 0.55;
      PX.ctx.save();
      PX.ctx.fillStyle = 'rgba(70,112,156,.22)';                     // pressed into the snow
      PX.ctx.beginPath(); PX.ctx.ellipse((xa + xb) / 2, y, (xb - xa) / 2 + h * 0.6, h, 0, 0, 6.2832); PX.ctx.fill();
      PX.ctx.strokeStyle = 'rgba(255,255,255,.4)'; PX.ctx.lineWidth = 1.6;  // the lit lip on the far side
      PX.ctx.beginPath(); PX.ctx.moveTo(xa, y - h * 0.82); PX.ctx.lineTo(xb, y - h * 0.82); PX.ctx.stroke();
      PX.ctx.strokeStyle = 'rgba(56,96,140,.2)'; PX.ctx.lineWidth = 2;
      PX.ctx.beginPath(); PX.ctx.moveTo(xa, y + h * 0.78); PX.ctx.lineTo(xb, y + h * 0.78); PX.ctx.stroke();
      if (!PX.SPARE) {                                                 // dents where it came down
        PX.ctx.fillStyle = 'rgba(60,100,146,.14)';
        for (var q = xa + 18; q < xb - 8; q += 46) {
          var w = 9 + hh(Math.round(q - scrX(c)), 13) * 7;
          PX.ctx.beginPath(); PX.ctx.ellipse(q, y + (hh(Math.round(q - scrX(c)), 17) - 0.5) * 6, w, h * 0.55, 0, 0, 6.2832); PX.ctx.fill();
        }
      }
      PX.ctx.restore();
    }
  }

  function drawRock(x, y, o, B, bare) {
    var r = o.r, k, a, rad;
    if (!bare && drawPictured(o, x, y, B, rockKey, function (P) {
      var sh = rockShadow(o, lookOf(o, P.rocks, 'stone'));
      var up = LP ? LP.up(o) * 0.45 : 0;               // a low-poly stone stands up the picture by its tilt
      return spriteOf(-r * 1.6, -r * 1.6 - up, r * 1.6 + sh * 0.7, r * 1.6 + sh * 0.9,
                      function (cx, cy) { drawRock(cx, cy, o, P, 'shadow'); });
    })) return;
    var look = lookOf(o, B.rocks, 'stone');
    /* on the hill every stone is low-poly, seen a little from the side (lowpoly.js) */
    if (LP && PX.HILL && LP.rock(PX.ctx, x, y, o, B, bare, look, { castShadow: castShadow, rsh: rockShadow(o, look) })) return;
    if (look === 'ice') return drawIceBlock(x, y, o, B, bare);
    if (look === 'berg') return drawBerg(x, y, o, B, bare);
    if (look === 'crate') return drawCrate(x, y, o, B, bare);
    if (look === 'barrel') return drawBarrel(x, y, o, B, bare);
    if (look === 'anchor') return drawAnchor(x, y, o, B, bare);
    if (look === 'scree') return drawScree(x, y, o, B, bare);
    var rsh = rockShadow(o, look);
    PX.ctx.save();
    PX.ctx.translate(x, y);
    if (!bare || bare === 'shadow') castShadow(r, rsh, B.shadow || 'rgba(86,132,176,.26)');
    PX.ctx.rotate(o.rot);

    function outline(scale, noLump) {
      var f = formOf(o, 4);
      var n = o.pts.length, pt = [];
      var squashY = f === 2 ? 0.66 : 0.94;           // the slab lies flat
      var squashX = f === 1 ? 0.82 : 1;              // the shard stands up
      for (k = 0; k < n; k++) {
        a = k / n * 6.2832;
        /* The shard's radii are pushed to extremes so it reads as cleaved
           rather than weathered. */
        var pk = f === 1 ? (o.pts[k] > 1 ? 1.22 : 0.74) : o.pts[k];
        rad = r * scale * pk;
        pt.push([Math.cos(a) * rad * squashX, Math.sin(a) * rad * squashY]);
      }
      PX.ctx.beginPath();
      if (f === 1) {                                 // flat faces, hard corners
        PX.ctx.moveTo(pt[0][0], pt[0][1]);
        for (k = 1; k < n; k++) PX.ctx.lineTo(pt[k][0], pt[k][1]);
      } else {                                       // round the corners off
        PX.ctx.moveTo((pt[n - 1][0] + pt[0][0]) / 2, (pt[n - 1][1] + pt[0][1]) / 2);
        for (k = 0; k < n; k++) {
          var nx = pt[(k + 1) % n];
          PX.ctx.quadraticCurveTo(pt[k][0], pt[k][1],
                               (pt[k][0] + nx[0]) / 2, (pt[k][1] + nx[1]) / 2);
        }
      }
      PX.ctx.closePath();
      if (f === 3 && !noLump) {                      // a second lump beside it
        PX.ctx.moveTo(r * 0.52 * scale, -r * 0.1 * scale);
        PX.ctx.arc(r * 0.22 * scale, r * 0.16 * scale, r * 0.44 * scale, 0, 6.2832);
      }
    }

    /* 0 a rounded boulder, 1 a cleaved shard with flat faces, 2 a low
       slab, 3 a pair leaning together. The outline helper takes the
       per-form squash so the footprint stays the same size. */
    var rform = formOf(o, 4);
    /* the dark outline drawn first and the stone over it, so only its
       outer half shows: stroked last, the pair's second lump drew a whole
       circle across the middle of the stone */
    outline(1, true);
    PX.ctx.strokeStyle = 'rgba(52,72,92,.4)'; PX.ctx.lineWidth = 4; PX.ctx.stroke();
    outline(1);
    PX.ctx.fillStyle = B.rockDark; PX.ctx.fill();

    PX.ctx.save();
    outline(1); PX.ctx.clip();
    /* The stone is turned at random, but sunlight is not: undo the rotation
       so the cap always lies on the upper face instead of drifting round. */
    PX.ctx.rotate(-o.rot);
    PX.ctx.fillStyle = B.rock;                       // lit face
    PX.ctx.beginPath(); PX.ctx.ellipse(-r * 0.22, -r * 0.22, r * 0.92, r * 0.82, -0.35, 0, 6.2832); PX.ctx.fill();
    /* each stone its own: a warmer or a colder grey, and more or less snow
       on it (from its own shape, so it is the same stone every pass) */
    var rtone = (o.pts[2] * 7.7) % 1;
    if (rtone < 0.33 || rtone > 0.66) {
      PX.ctx.fillStyle = rtone < 0.33 ? 'rgba(130,96,60,.13)' : 'rgba(50,80,120,.12)';
      PX.ctx.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3);
    }
    if (look !== 'stone') stoneGrain(o, B, look, r);
    var capLift = (o.pts[1] - 0.92) * r * 0.9;

    /* The cap follows the curve of the boulder, so it thins out towards the
       sides instead of cutting straight across like a lid. */
    var t, capY = function (u) {
      return r * (-0.04 - 0.46 * u * u + Math.sin(u * 4.1 + o.pts[0] * 9) * 0.08) + capLift;
    };
    PX.ctx.fillStyle = B.cap || '#ffffff';
    PX.ctx.beginPath();
    PX.ctx.moveTo(-r * 1.25, capY(-1.25));
    for (t = -1.25; t <= 1.25; t += 0.16) PX.ctx.lineTo(r * t, capY(t));
    PX.ctx.lineTo(r * 1.25, -r * 1.4);
    PX.ctx.lineTo(-r * 1.25, -r * 1.4);
    PX.ctx.closePath(); PX.ctx.fill();

    PX.ctx.fillStyle = B.capShade || 'rgba(163,196,224,.5)';   // under its lower lip
    PX.ctx.beginPath();
    PX.ctx.moveTo(-r * 1.25, capY(-1.25));
    for (t = -1.25; t <= 1.25; t += 0.16) PX.ctx.lineTo(r * t, capY(t));
    for (t = 1.25; t >= -1.25; t -= 0.16) PX.ctx.lineTo(r * t, capY(t) + r * 0.11);
    PX.ctx.closePath(); PX.ctx.fill();

    /* facets: a darker plane turned away from the sun and a lighter one
       facing it, with the crease between them; and a crack */
    PX.ctx.fillStyle = 'rgba(30,40,56,.16)';
    PX.ctx.beginPath(); PX.ctx.moveTo(r * 0.05, r * 0.05); PX.ctx.lineTo(r * 1.2, -r * 0.1); PX.ctx.lineTo(r * 1.2, r * 1.2); PX.ctx.lineTo(-r * 0.3, r * 1.2); PX.ctx.closePath(); PX.ctx.fill();
    PX.ctx.strokeStyle = 'rgba(30,40,56,.22)'; PX.ctx.lineWidth = 1.1;
    PX.ctx.beginPath(); PX.ctx.moveTo(r * 0.05, r * 0.05); PX.ctx.lineTo(r * 1.2, -r * 0.1);
    PX.ctx.moveTo(r * 0.05, r * 0.05); PX.ctx.lineTo(-r * 0.3, r * 1.2); PX.ctx.stroke();
    PX.ctx.strokeStyle = 'rgba(30,40,56,.3)'; PX.ctx.lineWidth = 1;
    PX.ctx.beginPath(); PX.ctx.moveTo(-r * 0.15, r * 0.25); PX.ctx.lineTo(-r * 0.32, r * 0.42); PX.ctx.lineTo(-r * 0.3, r * 0.6); PX.ctx.stroke();
    if (look !== 'stone') stoneMarks(o, B, look, r, capY);
    PX.ctx.restore();

    /* the edges: lit along the upper left, dark along the lower right */
    function edgeLine(dx, dy, col, wdt) {
      PX.ctx.save();
      outline(1); PX.ctx.clip();
      PX.ctx.rotate(-o.rot); PX.ctx.translate(dx, dy); PX.ctx.rotate(o.rot);
      outline(1, true); PX.ctx.strokeStyle = col; PX.ctx.lineWidth = wdt; PX.ctx.stroke();
      PX.ctx.restore();
    }
    edgeLine(2.2, 2.2, 'rgba(255,255,255,.45)', 2);
    edgeLine(-2.4, -2.4, 'rgba(20,30,46,.3)', 2.4);
    PX.ctx.restore();
  }

  /* ---- the Frozen Harbour (1.3.16, a preview until the owner says) ----
     Its stones are icebergs grounded in the harbour ice, crates, barrels
     and anchors left on it; its trees are buoys frozen where they floated.
     Each stands on the stone's or the pine's own footprint (a buoy's body
     is the hit radius itself, r * 0.82), lit from the upper left, its
     shadow down and to the right as tall as it stands. */
  function harbourShadow(o, look) {
    var r = o.r;
    return look === 'berg' ? r * 1.15 : look === 'buoy' ? r * 1.7 : look === 'anchor' ? r * 0.6 : look === 'barrel' ? r * 0.75 : r * 0.8;
  }
  function drawBerg(x, y, o, B, bare) {
    var r = o.r, R = ownRand(o, 21), n = 9, P = [], k;
    PX.ctx.save(); PX.ctx.translate(x, y);
    if (!bare || bare === 'shadow') castShadow(r, r * 1.15, 'rgba(30,80,130,.26)');
    for (k = 0; k < n; k++) {
      var a = (k + R(k) * 0.45) / n * 6.2832 + o.rot, dd = r * (0.8 + R(k + 9) * 0.28);
      P.push([Math.cos(a) * dd, Math.sin(a) * dd * 0.94]);
    }
    var top = [Math.cos(SUN_A) * r * 0.16, Math.sin(SUN_A) * r * 0.16];   // its peak leans to the sun
    function poly() { PX.ctx.beginPath(); PX.ctx.moveTo(P[0][0], P[0][1]); for (var m = 1; m < n; m++) PX.ctx.lineTo(P[m][0], P[m][1]); PX.ctx.closePath(); }
    PX.ctx.lineJoin = 'round';
    poly(); PX.ctx.strokeStyle = 'rgba(28,78,120,.75)'; PX.ctx.lineWidth = 3.4; PX.ctx.stroke();
    PX.ctx.fillStyle = '#6ea9cc'; PX.ctx.fill();
    for (k = 0; k < n; k++) {                      // the faces, each lit by how it faces the sun
      var p0 = P[k], p1 = P[(k + 1) % n];
      var face = Math.cos(Math.atan2((p0[1] + p1[1]) / 2, (p0[0] + p1[0]) / 2) - SUN_A);
      PX.ctx.beginPath(); PX.ctx.moveTo(top[0], top[1]); PX.ctx.lineTo(p0[0], p0[1]); PX.ctx.lineTo(p1[0], p1[1]); PX.ctx.closePath();
      PX.ctx.fillStyle = face > 0 ? rgbaMix('#b9e0f4', '#f6fcff', face, 0.97) : rgbaMix('#9ccbe6', '#3f7fae', -face * 0.8, 0.95);
      PX.ctx.fill();
      PX.ctx.strokeStyle = face > 0.2 ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.25)'; PX.ctx.lineWidth = 1.1; PX.ctx.stroke();
    }
    PX.ctx.fillStyle = colA(B.cap || '#ffffff', 0.95);  // snow on the peak
    PX.ctx.beginPath(); PX.ctx.ellipse(top[0] - r * 0.04, top[1] - r * 0.04, r * 0.24, r * 0.16, -0.6, 0, 6.2832); PX.ctx.fill();
    PX.ctx.fillStyle = 'rgba(255,255,255,.5)';           // a glint down its lit side
    PX.ctx.beginPath(); PX.ctx.ellipse(top[0] - r * 0.3, top[1] + r * 0.12, r * 0.05, r * 0.2, 0.5, 0, 6.2832); PX.ctx.fill();
    PX.ctx.restore();
  }
  function drawCrate(x, y, o, B, bare) {
    var r = o.r, R = ownRand(o, 22), s = r * 1.32, k;
    PX.ctx.save(); PX.ctx.translate(x, y);
    if (!bare || bare === 'shadow') castShadow(r * 0.9, r * 0.8, 'rgba(40,64,96,.28)');
    if (bare !== 'shore') iceHeap(r, R, 50, 0.98);      // frozen in, like everything out on the ice
    PX.ctx.rotate(o.rot);
    PX.ctx.save(); PX.ctx.rotate(-o.rot); PX.ctx.translate(SUN_DX * r * 0.2, SUN_DY * r * 0.2); PX.ctx.rotate(o.rot);   // its side, in shade: it stands up
    PX.ctx.fillStyle = '#3b2412'; PX.ctx.fillRect(-s / 2 - 2, -s / 2 - 2, s + 4, s + 4); PX.ctx.restore();
    PX.ctx.fillStyle = '#3b2412'; PX.ctx.fillRect(-s / 2 - 2, -s / 2 - 2, s + 4, s + 4);
    PX.ctx.fillStyle = '#a8743f'; PX.ctx.fillRect(-s / 2, -s / 2, s, s);
    for (k = 0; k < 4; k++) {                         // the boards of its lid
      PX.ctx.fillStyle = k % 2 ? '#b98250' : '#9c6838';
      PX.ctx.fillRect(-s * 0.4, -s * 0.4 + k * s * 0.2, s * 0.8, s * 0.2 - 1.2);
    }
    PX.ctx.strokeStyle = '#5a3a1f'; PX.ctx.lineWidth = r * 0.12;  // the frame, the brace
    PX.ctx.strokeRect(-s / 2 + r * 0.06, -s / 2 + r * 0.06, s - r * 0.12, s - r * 0.12);
    PX.ctx.beginPath(); PX.ctx.moveTo(-s * 0.4, -s * 0.4); PX.ctx.lineTo(s * 0.4, s * 0.4); PX.ctx.stroke();
    PX.ctx.fillStyle = '#80868e';                        // iron corners
    var c = r * 0.24;
    PX.ctx.fillRect(-s / 2, -s / 2, c, c); PX.ctx.fillRect(s / 2 - c, -s / 2, c, c);
    PX.ctx.fillRect(s / 2 - c, s / 2 - c, c, c); PX.ctx.fillRect(-s / 2, s / 2 - c, c, c);
    PX.ctx.rotate(-o.rot);                               // light and snow do not turn with it
    PX.ctx.fillStyle = 'rgba(255,236,200,.18)'; PX.ctx.beginPath(); PX.ctx.arc(-r * 0.3, -r * 0.3, r * 0.6, 0, 6.2832); PX.ctx.fill();
    PX.ctx.fillStyle = colA(B.cap || '#ffffff', 0.96);
    PX.ctx.beginPath(); PX.ctx.ellipse(-r * 0.18 + (R(1) - 0.5) * r * 0.2, -r * 0.16, r * 0.42, r * 0.26, 0.3, 0, 6.2832);
    PX.ctx.ellipse(r * 0.2, r * 0.12, r * 0.22, r * 0.15, -0.2, 0, 6.2832); PX.ctx.fill();
    PX.ctx.restore();
  }
  /* broken ice heaped where a thing froze in: slabs pushed up round it, no
     two alike, each face lit by how it faces the sun. It is what tells the
     eye the thing is stuck fast and solid, not lying on the ice to be
     taken (the owner, 16 Dec 2026: in clean round rings they looked like
     something to pick up). */
  function iceHeap(r, R, salt, k) {
    var n = 8, P = [], i;
    for (i = 0; i < n; i++) {
      var a = (i + R(salt + i) * 0.6) / n * 6.2832, dd = r * k * (0.78 + R(salt + 10 + i) * 0.4);
      P.push([Math.cos(a) * dd, Math.sin(a) * dd * 0.92]);
    }
    PX.ctx.beginPath(); PX.ctx.moveTo(P[0][0], P[0][1]); for (i = 1; i < n; i++) PX.ctx.lineTo(P[i][0], P[i][1]); PX.ctx.closePath();
    PX.ctx.strokeStyle = 'rgba(40,86,124,.55)'; PX.ctx.lineWidth = 2.6; PX.ctx.stroke();
    PX.ctx.fillStyle = '#9cc3dc'; PX.ctx.fill();
    var cx = Math.cos(SUN_A) * r * 0.1, cy = Math.sin(SUN_A) * r * 0.1;
    for (i = 0; i < n; i++) {
      var p0 = P[i], p1 = P[(i + 1) % n];
      var face = Math.cos(Math.atan2((p0[1] + p1[1]) / 2, (p0[0] + p1[0]) / 2) - SUN_A);
      PX.ctx.beginPath(); PX.ctx.moveTo(cx, cy); PX.ctx.lineTo(p0[0], p0[1]); PX.ctx.lineTo(p1[0], p1[1]); PX.ctx.closePath();
      PX.ctx.fillStyle = face > 0 ? rgbaMix('#c4def0', '#f4fbff', face, 0.96) : rgbaMix('#a9cde4', '#5f93ba', -face * 0.8, 0.95);
      PX.ctx.fill();
      PX.ctx.strokeStyle = face > 0.2 ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.2)'; PX.ctx.lineWidth = 1; PX.ctx.stroke();
    }
  }
  /* a can buoy frozen in leaning over: dark iron with a faded red band,
     rust running down it, the iron cage on its top with the lamp long
     dead; tall, so a long shadow. (A round red-and-white one read as a life
     ring, and a red one beside the paper lantern as something to take.) */
  function drawBuoy(x, y, o, B, bare) {
    var r = o.r, R = ownRand(o, 23), k;
    PX.ctx.save(); PX.ctx.translate(x, y);
    if (!bare || bare === 'shadow') castShadow(r * 0.8, r * 1.7, 'rgba(30,60,96,.28)');
    iceHeap(r, R, 0, 1.0);
    var la = R(30) * 6.2832, L = r * 0.42, tx = Math.cos(la) * L, ty = Math.sin(la) * L, rb = r * 0.5, rt = r * 0.46;
    var nx = -Math.sin(la), ny = Math.cos(la);         // across the way it leans
    function side() {
      PX.ctx.beginPath();
      PX.ctx.moveTo(nx * rb, ny * rb); PX.ctx.lineTo(tx + nx * rt, ty + ny * rt);
      PX.ctx.arc(tx, ty, rt, la + Math.PI / 2, la - Math.PI / 2, true);
      PX.ctx.lineTo(-nx * rb, -ny * rb);
      PX.ctx.arc(0, 0, rb, la - Math.PI / 2, la + Math.PI / 2, true);
      PX.ctx.closePath();
    }
    side(); PX.ctx.fillStyle = '#30363d'; PX.ctx.fill();
    PX.ctx.save(); side(); PX.ctx.clip();
    var g = PX.ctx.createLinearGradient(Math.cos(SUN_A) * r, Math.sin(SUN_A) * r, -Math.cos(SUN_A) * r, -Math.sin(SUN_A) * r);
    g.addColorStop(0, 'rgba(255,190,160,.35)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,8,6,.45)');
    PX.ctx.fillStyle = g; PX.ctx.fillRect(-r * 2, -r * 2, r * 4, r * 4);
    PX.ctx.strokeStyle = '#7a2e24'; PX.ctx.lineWidth = r * 0.24;  // the faded red band round it
    PX.ctx.beginPath(); PX.ctx.moveTo(tx * 0.45 + nx * r, ty * 0.45 + ny * r); PX.ctx.lineTo(tx * 0.45 - nx * r, ty * 0.45 - ny * r); PX.ctx.stroke();
    PX.ctx.strokeStyle = 'rgba(150,80,40,.5)'; PX.ctx.lineWidth = 1.4;   // rust running down it
    for (k = 0; k < 4; k++) { var f = (R(40 + k) - 0.5) * 1.6; PX.ctx.beginPath(); PX.ctx.moveTo(tx + nx * rt * f, ty + ny * rt * f); PX.ctx.lineTo(nx * rb * f * 1.05 - tx * 0.3, ny * rb * f * 1.05 - ty * 0.3); PX.ctx.stroke(); }
    PX.ctx.restore();
    side(); PX.ctx.strokeStyle = '#121519'; PX.ctx.lineWidth = 2.2; PX.ctx.stroke();
    PX.ctx.translate(tx, ty);                             // its top
    PX.ctx.fillStyle = '#454c55'; PX.ctx.beginPath(); PX.ctx.arc(0, 0, rt, 0, 6.2832); PX.ctx.fill();
    PX.ctx.strokeStyle = '#121519'; PX.ctx.lineWidth = 2; PX.ctx.stroke();
    PX.ctx.strokeStyle = '#2b2f35'; PX.ctx.lineWidth = 2;   // the cage, its bars to the lamp
    PX.ctx.beginPath();
    for (k = 0; k < 4; k++) { var a = k * 1.5708 + 0.5; PX.ctx.moveTo(Math.cos(a) * rt * 0.85, Math.sin(a) * rt * 0.85); PX.ctx.lineTo(tx * 0.35, ty * 0.35); }
    PX.ctx.stroke();
    PX.ctx.fillStyle = '#3a4248'; PX.ctx.beginPath(); PX.ctx.arc(tx * 0.35, ty * 0.35, rt * 0.28, 0, 6.2832); PX.ctx.fill();
    PX.ctx.fillStyle = 'rgba(200,220,235,.5)'; PX.ctx.beginPath(); PX.ctx.arc(tx * 0.35 - 1, ty * 0.35 - 1, rt * 0.1, 0, 6.2832); PX.ctx.fill();
    PX.ctx.fillStyle = colA(B.cap || '#ffffff', 0.95);   // snow on its upper side
    PX.ctx.beginPath(); PX.ctx.ellipse(-rt * 0.35, -rt * 0.35, rt * 0.55, rt * 0.3, -0.7, 0, 6.2832); PX.ctx.fill();
    PX.ctx.restore();
  }
  /* an anchor where a ship let it go, half under the broken ice it froze
     into: its shank and one arm out, the ring and a few links of chain */
  function drawAnchor(x, y, o, B, bare) {
    var r = o.r, R = ownRand(o, 24);
    PX.ctx.save(); PX.ctx.translate(x, y);
    if (!bare || bare === 'shadow') castShadow(r * 0.85, r * 0.6, 'rgba(30,70,110,.24)');
    iceHeap(r, R, 0, 0.98);
    PX.ctx.rotate(o.rot);
    var a = r * 1.0;
    function shape() {
      PX.ctx.beginPath();
      PX.ctx.moveTo(-a * 0.1, -a * 0.62); PX.ctx.lineTo(a * 0.1, -a * 0.62); PX.ctx.lineTo(a * 0.1, a * 0.42);
      PX.ctx.quadraticCurveTo(a * 0.45, a * 0.4, a * 0.6, a * 0.08); PX.ctx.lineTo(a * 0.78, a * 0.18); PX.ctx.lineTo(a * 0.68, -a * 0.08);
      PX.ctx.quadraticCurveTo(a * 0.56, a * 0.64, 0, a * 0.72); PX.ctx.quadraticCurveTo(-a * 0.56, a * 0.64, -a * 0.68, -a * 0.08);
      PX.ctx.lineTo(-a * 0.78, a * 0.18); PX.ctx.lineTo(-a * 0.6, a * 0.08); PX.ctx.quadraticCurveTo(-a * 0.45, a * 0.4, -a * 0.1, a * 0.42); PX.ctx.closePath();
      PX.ctx.rect(-a * 0.48, -a * 0.5, a * 0.96, a * 0.14);
    }
    PX.ctx.save(); PX.ctx.translate(SUN_DX * 3, SUN_DY * 3); shape(); PX.ctx.fillStyle = 'rgba(20,40,70,.3)'; PX.ctx.fill(); PX.ctx.restore();
    shape(); PX.ctx.fillStyle = '#373c43'; PX.ctx.fill(); PX.ctx.strokeStyle = '#121418'; PX.ctx.lineWidth = 2; PX.ctx.stroke();
    PX.ctx.save(); shape(); PX.ctx.clip();
    PX.ctx.fillStyle = 'rgba(160,80,40,.45)';             // rust on it
    for (var k = 0; k < 5; k++) { PX.ctx.beginPath(); PX.ctx.ellipse((R(50 + k) - 0.5) * a * 1.2, (R(60 + k) - 0.5) * a * 1.2, a * 0.12, a * 0.06, R(70 + k) * 3, 0, 6.2832); PX.ctx.fill(); }
    PX.ctx.restore();
    PX.ctx.strokeStyle = 'rgba(255,255,255,.3)'; PX.ctx.lineWidth = 1.4;
    PX.ctx.beginPath(); PX.ctx.moveTo(-a * 0.05, -a * 0.56); PX.ctx.lineTo(-a * 0.05, a * 0.38); PX.ctx.stroke();
    PX.ctx.strokeStyle = '#373c43'; PX.ctx.lineWidth = a * 0.08; PX.ctx.beginPath(); PX.ctx.arc(0, -a * 0.74, a * 0.12, 0, 6.2832); PX.ctx.stroke();
    PX.ctx.strokeStyle = '#4a4f57'; PX.ctx.lineWidth = a * 0.06;   // a few links of chain
    for (k = 0; k < 3; k++) { PX.ctx.beginPath(); PX.ctx.ellipse(a * (0.12 + k * 0.16), -a * (0.9 + k * 0.06), a * 0.09, a * 0.05, 0.3, 0, 6.2832); PX.ctx.stroke(); }
    /* ice slabs over its crown: it is in the ice, not on it */
    PX.ctx.rotate(-o.rot);
    var sx = Math.cos(o.rot + 1.5708) * a * 0.55, sy = Math.sin(o.rot + 1.5708) * a * 0.55;
    PX.ctx.fillStyle = 'rgba(214,236,250,.95)'; PX.ctx.strokeStyle = 'rgba(60,110,150,.6)'; PX.ctx.lineWidth = 1.4;
    PX.ctx.beginPath(); PX.ctx.moveTo(sx - a * 0.4, sy - a * 0.05); PX.ctx.lineTo(sx - a * 0.1, sy - a * 0.3); PX.ctx.lineTo(sx + a * 0.35, sy - a * 0.12);
    PX.ctx.lineTo(sx + a * 0.3, sy + a * 0.22); PX.ctx.lineTo(sx - a * 0.2, sy + a * 0.25); PX.ctx.closePath(); PX.ctx.fill(); PX.ctx.stroke();
    PX.ctx.fillStyle = 'rgba(255,255,255,.8)'; PX.ctx.beginPath(); PX.ctx.moveTo(sx - a * 0.3, sy - a * 0.04); PX.ctx.lineTo(sx - a * 0.08, sy - a * 0.24); PX.ctx.lineTo(sx + a * 0.1, sy - a * 0.1); PX.ctx.closePath(); PX.ctx.fill();
    PX.ctx.fillStyle = colA(B.cap || '#ffffff', 0.95); PX.ctx.beginPath(); PX.ctx.ellipse(-a * 0.25, -a * 0.3, a * 0.2, a * 0.1, 0.6, 0, 6.2832); PX.ctx.fill();
    PX.ctx.restore();
  }
  /* a barrel lying on its side, frozen in to its middle: staves along it,
     two black hoops, its head at one end, snow along its top */
  function drawBarrel(x, y, o, B, bare) {
    var r = o.r, R = ownRand(o, 25), k, shore = bare === 'shore';
    PX.ctx.save(); PX.ctx.translate(x, y);
    if (!bare || bare === 'shadow') castShadow(r * 0.8, r * 0.75, 'rgba(40,64,96,.28)');
    if (!shore) iceHeap(r, R, 0, 0.96);
    PX.ctx.rotate(o.rot);
    var hl = r * 0.88, hw = r * 0.5;
    function body() {
      PX.ctx.beginPath(); PX.ctx.moveTo(-hl, -hw * 0.82);
      PX.ctx.quadraticCurveTo(0, -hw * 1.18, hl, -hw * 0.82); PX.ctx.lineTo(hl, hw * 0.82);
      PX.ctx.quadraticCurveTo(0, hw * 1.18, -hl, hw * 0.82); PX.ctx.closePath();
    }
    body(); PX.ctx.fillStyle = '#8e5f33'; PX.ctx.fill();
    PX.ctx.save(); body(); PX.ctx.clip();
    for (k = -3; k <= 3; k++) { PX.ctx.fillStyle = k % 2 ? 'rgba(255,220,170,.14)' : 'rgba(60,30,10,.16)'; PX.ctx.fillRect(-hl, k * hw * 0.3 - hw * 0.15, hl * 2, hw * 0.3); }
    PX.ctx.rotate(-o.rot);                                // lit from the upper left whichever way it lies
    var g = PX.ctx.createLinearGradient(Math.cos(SUN_A) * r, Math.sin(SUN_A) * r, -Math.cos(SUN_A) * r, -Math.sin(SUN_A) * r);
    g.addColorStop(0, 'rgba(255,235,200,.35)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(25,12,4,.5)');
    PX.ctx.fillStyle = g; PX.ctx.fillRect(-r * 2, -r * 2, r * 4, r * 4);
    PX.ctx.rotate(o.rot);
    PX.ctx.fillStyle = '#25282d';                          // the hoops
    [-0.55, -0.18, 0.18, 0.55].forEach(function (f, i) { if (i === 1 || i === 2) return; PX.ctx.fillRect(f * hl - r * 0.07, -hw * 1.3, r * 0.14, hw * 2.6); });
    PX.ctx.restore();
    body(); PX.ctx.strokeStyle = '#2a1a0d'; PX.ctx.lineWidth = 2; PX.ctx.stroke();
    PX.ctx.fillStyle = '#7a5130'; PX.ctx.beginPath(); PX.ctx.ellipse(hl, 0, r * 0.14, hw * 0.82, 0, 0, 6.2832); PX.ctx.fill();   // its head
    PX.ctx.strokeStyle = '#25282d'; PX.ctx.lineWidth = 1.8; PX.ctx.stroke();
    PX.ctx.fillStyle = '#2a1a0d'; PX.ctx.beginPath(); PX.ctx.arc(-hl * 0.05, -hw * 0.05, r * 0.06, 0, 6.2832); PX.ctx.fill();   // the bung
    if (!shore) {                                       // ice frozen up its lower side
      PX.ctx.fillStyle = 'rgba(210,234,248,.92)'; PX.ctx.strokeStyle = 'rgba(60,110,150,.5)'; PX.ctx.lineWidth = 1.2;
      PX.ctx.beginPath(); PX.ctx.moveTo(-hl * 1.05, hw * 0.5);
      for (k = 0; k <= 6; k++) PX.ctx.lineTo(-hl + k * hl / 3, hw * (0.45 + R(80 + k) * 0.35));
      PX.ctx.lineTo(hl * 1.05, hw * 1.15); PX.ctx.lineTo(-hl * 1.05, hw * 1.15); PX.ctx.closePath(); PX.ctx.fill(); PX.ctx.stroke();
    }
    PX.ctx.rotate(-o.rot);
    PX.ctx.fillStyle = colA(B.cap || '#ffffff', 0.95);    // snow along its top
    PX.ctx.beginPath(); PX.ctx.ellipse(Math.cos(SUN_A) * hw * 0.35, Math.sin(SUN_A) * hw * 0.35, hl * 0.62, hw * 0.24, o.rot, 0, 6.2832); PX.ctx.fill();
    PX.ctx.restore();
  }

  /* On the banks: ships held fast in the ice, lying along the shore; a
     lighthouse on its rock, its long striped shadow telling how tall it
     is; a quay of boards with bollards, crates and a coil of rope. Laid
     out by stretches of the bank from its own hash, not the hill's draw,
     so the hill is the very same hill. Scenery only: they stand off the
     ice and stop nothing. */
  var SHORE_CELL = 760;
  /* Each piece is painted once into a picture and only placed after (the
     first measure, 16 Dec 2026, painted fresh: the harbour ran at 81% of
     the pine forest's rate on a phone's screen and 67% on a wide one).
     A ship's picture lies bow up or bow down and is turned the little the
     bank leans; the quay is laid straight along the bank's chord, a little
     off its lip so the bank's wobble never runs under it. */
  var SHORE_PICS = {}, SHORE_K = 0;
  function shorePic(key, x0, y0, x1, y1, paint) {
    if (SHORE_K !== PX.drawK) { for (var q in SHORE_PICS) free({ s: SHORE_PICS[q] }); SHORE_PICS = {}; SHORE_K = PX.drawK; }
    var sp = SHORE_PICS[key];
    if (sp && !sp.dead) return sp;
    if (!PX.HILL || spriteBudget <= 0) return null;
    spriteBudget--;
    sp = spriteOf(x0, y0, x1, y1, paint);
    if (sp) SHORE_PICS[key] = sp;
    return sp;
  }
  function placed(sp, x, y, a) { PX.ctx.save(); PX.ctx.translate(x, y); if (a) PX.ctx.rotate(a); blit(sp, 0, 0); PX.ctx.restore(); }
  function drawShore(B, side) {
    var k = B.shore || 0;
    if (k < 0.02) return;
    var dTop = PX.W.dist + PX.PLAYER_Y + 420, dBot = PX.W.dist + PX.PLAYER_Y - PX.VIEW_H - 420;
    /* painted in the harbour's own colours, not a fade's (whose change
       every frame would make a new picture every frame); the fade is the
       alpha they are placed at */
    for (var hb = 0; hb < BIOMES.length && !BIOMES[hb].shore; hb++);
    B = BIOMES[hb] || B;
    var a0 = PX.ctx.globalAlpha; PX.ctx.globalAlpha = a0 * Math.min(1, k);
    for (var cell = Math.floor(dBot / SHORE_CELL); cell <= Math.floor(dTop / SHORE_CELL); cell++) {
      var pick = hh(cell, side + 140), d = cell * SHORE_CELL + 200 + hh(cell, side + 143) * (SHORE_CELL - 400);
      var y = scrY(d), lip = bankX(d, side), sp;
      if (y < -420 || y > PX.VIEW_H + 420) continue;
      var bendy = Math.abs(bankX(d + 150, side) - 2 * lip + bankX(d - 150, side)) > 24;
      if (pick < 0.42 && !bendy) {
        var L = 230 + 35 * Math.floor(hh(cell, side + 144) * 3), hw = L * 0.2;
        var down = hh(cell, side + 145) < 0.5, base = down ? Math.PI / 2 : -Math.PI / 2;
        var ang = Math.atan2(-120, bankX(d + 60, side) - bankX(d - 60, side)) + (down ? Math.PI : 0) + (hh(cell, side + 146) - 0.5) * 0.16;
        sp = shorePic('ship' + L + down, -L * 0.26 - 6, -L * 0.78 - 6, L * 0.26 + 18, L * 0.78 + 18,
                      function (cx, cy) { drawShip(cx, cy, L, base, B); });
        if (sp) placed(sp, lip + side * (hw + 10), y, ang - base); else drawShip(lip + side * (hw + 10), y, L, ang, B);
      } else if (pick < 0.54) {
        var s0 = 32, lx = lip + side * 46;
        sp = shorePic('light', -s0 * 1.4, -s0 * 1.3, s0 * 2.5, s0 * 3.1, function (cx, cy) { drawLighthouse(cx, cy, s0, B); });
        if (sp) placed(sp, lx, y, 0); else drawLighthouse(lx, y, s0, B);
        if (!PX.SPARE) {                                   // its beam turning: a look only
          var bm = shorePic('beam', -2, -s0 * 0.9, s0 * 5, s0 * 0.9, function (cx, cy) { drawBeam(cx, cy, s0); });
          if (bm) placed(bm, lx, y, PX.W.t * 0.03);
        }
      } else if (pick < 0.86) {
        var len = 240 + 60 * Math.floor(hh(cell, side + 147) * 3), m = 18;
        var qx0 = bankX(d, side) + side * m, qx1 = bankX(d + len, side) + side * m;
        sp = shorePic('quay' + len + side, -84, -len - 14, 84, 16, function (cx, cy) { drawQuay(cx, cy, len, side, B); });
        var qa = Math.atan2(qx1 - qx0, len);
        if (sp) placed(sp, qx0, y, qa); else { PX.ctx.save(); PX.ctx.translate(qx0, y); PX.ctx.rotate(qa); drawQuay(0, 0, len, side, B); PX.ctx.restore(); }
      }
    }
    PX.ctx.globalAlpha = a0;
  }
  function drawShip(x, y, L, ang, B) {
    var W2 = L * 0.15, k;
    PX.ctx.save(); PX.ctx.translate(x, y);
    PX.ctx.save(); PX.ctx.translate(SUN_DX * 16, SUN_DY * 16); PX.ctx.rotate(ang); hull(1.04);   // it stands tall: its shadow
    PX.ctx.fillStyle = 'rgba(40,60,90,.22)'; PX.ctx.fill(); PX.ctx.restore();
    PX.ctx.rotate(ang);
    function hull(g) {                                // a square stern, the sides swelling, a sharp bow
      var e = (g - 1) * W2;
      PX.ctx.beginPath(); PX.ctx.moveTo(-L / 2 - e, -W2 * 0.78 * g); PX.ctx.quadraticCurveTo(-L * 0.3, -W2 * 1.05 * g, L * 0.12, -W2 * g);
      PX.ctx.quadraticCurveTo(L * 0.45, -W2 * 0.85 * g, L * 0.56 + e, 0); PX.ctx.quadraticCurveTo(L * 0.45, W2 * 0.85 * g, L * 0.12, W2 * g);
      PX.ctx.quadraticCurveTo(-L * 0.3, W2 * 1.05 * g, -L / 2 - e, W2 * 0.78 * g); PX.ctx.closePath();
    }
    hull(1.3); PX.ctx.fillStyle = 'rgba(176,210,232,.9)'; PX.ctx.fill();    // the ice heaved up round it
    PX.ctx.strokeStyle = 'rgba(255,255,255,.85)'; PX.ctx.lineWidth = 2; PX.ctx.stroke();
    hull(1.06); PX.ctx.fillStyle = '#7a2b22'; PX.ctx.fill();
    hull(1); PX.ctx.fillStyle = '#3a2a1e'; PX.ctx.fill();
    hull(0.86); PX.ctx.fillStyle = '#9b7148'; PX.ctx.fill();                // the deck
    PX.ctx.save(); hull(0.86); PX.ctx.clip();
    for (k = -6; k <= 6; k++) { PX.ctx.fillStyle = k % 2 ? 'rgba(80,50,25,.25)' : 'rgba(255,230,190,.1)'; PX.ctx.fillRect(-L, k * W2 * 0.15, L * 2, W2 * 0.08); }
    PX.ctx.fillStyle = colA(B.cap || '#ffffff', 0.95);                  // drifted snow
    PX.ctx.beginPath(); PX.ctx.ellipse(-L * 0.28, -W2 * 0.35, L * 0.16, W2 * 0.4, 0.2, 0, 6.2832); PX.ctx.ellipse(L * 0.1, W2 * 0.3, L * 0.2, W2 * 0.35, -0.1, 0, 6.2832);
    PX.ctx.ellipse(L * 0.38, -W2 * 0.1, L * 0.08, W2 * 0.3, 0, 0, 6.2832); PX.ctx.fill();
    PX.ctx.restore();
    var cap = colA(B.cap || '#ffffff', 0.95), u = W2 / 45;   // u: one unit at a ship of 300
    function hatch(hx, hw, hh2) {                     // a hatch, its grating, snow in a corner
      PX.ctx.fillStyle = '#3e2a18'; PX.ctx.fillRect(hx - hw / 2, -hh2 / 2, hw, hh2);
      PX.ctx.strokeStyle = 'rgba(150,110,70,.7)'; PX.ctx.lineWidth = 0.8; PX.ctx.beginPath();
      for (var gx = hx - hw / 2 + 3; gx < hx + hw / 2; gx += 4) { PX.ctx.moveTo(gx, -hh2 / 2 + 1); PX.ctx.lineTo(gx, hh2 / 2 - 1); }
      for (var gy = -hh2 / 2 + 3; gy < hh2 / 2; gy += 4) { PX.ctx.moveTo(hx - hw / 2 + 1, gy); PX.ctx.lineTo(hx + hw / 2 - 1, gy); }
      PX.ctx.stroke();
      PX.ctx.strokeStyle = '#2a1a0d'; PX.ctx.lineWidth = 1.6; PX.ctx.strokeRect(hx - hw / 2, -hh2 / 2, hw, hh2);
      PX.ctx.fillStyle = cap; PX.ctx.beginPath(); PX.ctx.ellipse(hx - hw * 0.25, -hh2 * 0.25, hw * 0.3, hh2 * 0.22, 0.3, 0, 6.2832); PX.ctx.fill();
    }
    function barrel(bx, by, br) {
      PX.ctx.fillStyle = '#2a1a0d'; PX.ctx.beginPath(); PX.ctx.arc(bx, by, br, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = '#8e5f33'; PX.ctx.beginPath(); PX.ctx.arc(bx, by, br * 0.82, 0, 6.2832); PX.ctx.fill();
      PX.ctx.strokeStyle = '#25282d'; PX.ctx.lineWidth = 1; PX.ctx.beginPath(); PX.ctx.arc(bx, by, br * 0.62, 0, 6.2832); PX.ctx.stroke();
      PX.ctx.fillStyle = cap; PX.ctx.beginPath(); PX.ctx.arc(bx - br * 0.25, by - br * 0.25, br * 0.42, 0, 6.2832); PX.ctx.fill();
    }
    function coil(cx2, cy2, cr) {
      PX.ctx.strokeStyle = '#b8a27a'; PX.ctx.lineWidth = 1.8;
      for (var q = 0; q < 3; q++) { PX.ctx.beginPath(); PX.ctx.arc(cx2, cy2, cr * (0.4 + q * 0.3), 0, 6.2832); PX.ctx.stroke(); }
    }
    hatch(L * 0.32, L * 0.09, W2 * 0.5);              // the hatches, fore and aft of the mainmast
    hatch(L * 0.06, L * 0.07, W2 * 0.42);
    barrel(-L * 0.05, W2 * 0.55, 6 * u + 3); barrel(-L * 0.02, W2 * 0.62, 5 * u + 2.5);   // stores lashed by the rail
    coil(L * 0.18, -W2 * 0.5, 7 * u + 3); coil(-L * 0.17, W2 * 0.55, 6 * u + 3);
    PX.ctx.save(); PX.ctx.translate(L * 0.45, 0);           // the capstan at the bow
    PX.ctx.fillStyle = '#4a3220'; PX.ctx.beginPath(); PX.ctx.arc(0, 0, 7 * u + 3, 0, 6.2832); PX.ctx.fill();
    PX.ctx.strokeStyle = '#2a1a0d'; PX.ctx.lineWidth = 1.6; PX.ctx.beginPath();
    for (k = 0; k < 4; k++) { var ca = k * 0.785; PX.ctx.moveTo(Math.cos(ca) * (12 * u + 5), Math.sin(ca) * (12 * u + 5)); PX.ctx.lineTo(-Math.cos(ca) * (12 * u + 5), -Math.sin(ca) * (12 * u + 5)); }
    PX.ctx.stroke(); PX.ctx.fillStyle = cap; PX.ctx.beginPath(); PX.ctx.arc(-2, -2, 3.5 * u + 1.5, 0, 6.2832); PX.ctx.fill();
    PX.ctx.restore();
    PX.ctx.save(); PX.ctx.translate(-L * 0.26, 0);          // the wheel, aft, before the deckhouse
    PX.ctx.fillStyle = '#3e2a18'; PX.ctx.fillRect(-2, -W2 * 0.2, 4, W2 * 0.4);
    PX.ctx.strokeStyle = '#5a3a1f'; PX.ctx.lineWidth = 2; PX.ctx.beginPath(); PX.ctx.moveTo(-1, -W2 * 0.28); PX.ctx.lineTo(-1, W2 * 0.28); PX.ctx.stroke();
    PX.ctx.strokeStyle = '#2a1a0d'; PX.ctx.lineWidth = 1.2; PX.ctx.beginPath();
    for (k = -3; k <= 3; k++) { PX.ctx.moveTo(-3, k * W2 * 0.08); PX.ctx.lineTo(1, k * W2 * 0.08); }
    PX.ctx.stroke(); PX.ctx.restore();
    PX.ctx.fillStyle = '#5a3a1f'; PX.ctx.fillRect(-L * 0.44, -W2 * 0.34, L * 0.14, W2 * 0.68);   // the deckhouse
    PX.ctx.strokeStyle = '#2a1a0d'; PX.ctx.lineWidth = 1.6; PX.ctx.strokeRect(-L * 0.44, -W2 * 0.34, L * 0.14, W2 * 0.68);
    PX.ctx.fillStyle = 'rgba(40,26,12,.35)';             // its roof boards
    for (k = 1; k < 5; k++) PX.ctx.fillRect(-L * 0.44 + k * L * 0.028, -W2 * 0.34, 1, W2 * 0.68);
    PX.ctx.fillStyle = cap; PX.ctx.beginPath(); PX.ctx.moveTo(-L * 0.44, -W2 * 0.34); PX.ctx.lineTo(-L * 0.3, -W2 * 0.34); PX.ctx.lineTo(-L * 0.3, -W2 * 0.05);
    PX.ctx.quadraticCurveTo(-L * 0.37, W2 * 0.05, -L * 0.44, -W2 * 0.02); PX.ctx.closePath(); PX.ctx.fill();
    PX.ctx.fillStyle = '#23272d'; PX.ctx.beginPath(); PX.ctx.arc(-L * 0.34, W2 * 0.18, 4 * u + 2, 0, 6.2832); PX.ctx.fill();   // its stove pipe
    PX.ctx.fillStyle = 'rgba(30,30,30,.25)'; PX.ctx.beginPath(); PX.ctx.ellipse(-L * 0.32, W2 * 0.26, 7 * u + 3, 4 * u + 2, 0.5, 0, 6.2832); PX.ctx.fill();
    PX.ctx.fillStyle = '#e2d7bd'; PX.ctx.beginPath(); PX.ctx.ellipse(L * 0.02, -W2 * 0.55, L * 0.07, W2 * 0.17, 0, 0, 6.2832); PX.ctx.fill();   // a boat on deck, upturned
    PX.ctx.strokeStyle = '#6b4a2d'; PX.ctx.lineWidth = 1.5; PX.ctx.stroke();
    PX.ctx.strokeStyle = '#7a2e24'; PX.ctx.lineWidth = 1.6; PX.ctx.beginPath(); PX.ctx.moveTo(-L * 0.045, -W2 * 0.55); PX.ctx.lineTo(L * 0.085, -W2 * 0.55); PX.ctx.stroke();
    PX.ctx.fillStyle = cap; PX.ctx.beginPath(); PX.ctx.ellipse(L * 0.0, -W2 * 0.6, L * 0.045, W2 * 0.08, 0, 0, 6.2832); PX.ctx.fill();
    hull(0.93); PX.ctx.strokeStyle = '#6b4a2d'; PX.ctx.lineWidth = 3; PX.ctx.stroke();            // the rail, its posts
    PX.ctx.setLineDash([1.6, 7]); PX.ctx.strokeStyle = '#3e2a18'; PX.ctx.lineWidth = 4.4; PX.ctx.stroke(); PX.ctx.setLineDash([]);
    PX.ctx.strokeStyle = 'rgba(255,255,255,.55)'; PX.ctx.lineWidth = 1; PX.ctx.stroke();          // a line of snow along it
    PX.ctx.strokeStyle = 'rgba(40,30,20,.55)'; PX.ctx.lineWidth = 0.8;                         // the shrouds, mast to rail
    [[-0.12, 1.25], [0.22, 1.05]].forEach(function (m) {
      var mx = L * m[0]; PX.ctx.beginPath();
      for (var q = 0; q < 4; q++) { var rx = mx - L * (0.02 + q * 0.025); PX.ctx.moveTo(mx, 0); PX.ctx.lineTo(rx, -W2 * 0.92); PX.ctx.moveTo(mx, 0); PX.ctx.lineTo(rx, W2 * 0.92); }
      PX.ctx.stroke();
    });
    [[-0.12, 1.25], [0.22, 1.05]].forEach(function (m) {            // masts, yards, the sails furled and frozen
      var mx = L * m[0], yw = W2 * m[1] * 1.1;
      PX.ctx.fillStyle = '#4a3220'; PX.ctx.fillRect(mx - 3, -yw, 6, yw * 2);
      PX.ctx.fillStyle = '#e9e2cf'; PX.ctx.beginPath(); PX.ctx.ellipse(mx + 5, 0, 5, yw * 0.92, 0, 0, 6.2832); PX.ctx.fill();
      PX.ctx.strokeStyle = 'rgba(150,135,100,.8)'; PX.ctx.lineWidth = 0.8; PX.ctx.beginPath();          // the gaskets round the sail
      for (var q = -3; q <= 3; q++) { PX.ctx.moveTo(mx + 1, q * yw * 0.25); PX.ctx.lineTo(mx + 9, q * yw * 0.25 + 1.5); }
      PX.ctx.stroke();
      PX.ctx.fillStyle = cap; PX.ctx.beginPath(); PX.ctx.ellipse(mx + 3, -yw * 0.2, 3, yw * 0.5, 0, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = '#6e4a2a'; PX.ctx.beginPath(); PX.ctx.arc(mx, 0, 6, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = '#3e2a18'; PX.ctx.beginPath(); PX.ctx.arc(mx, 0, 3, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = 'rgba(220,242,255,.9)';                       // icicles off the yard's ends
      [-1, 1].forEach(function (e) { PX.ctx.beginPath(); PX.ctx.moveTo(mx - 2, e * yw); PX.ctx.lineTo(mx + 6, e * (yw + 5)); PX.ctx.lineTo(mx + 3, e * yw); PX.ctx.fill(); });
    });
    PX.ctx.fillStyle = '#4a3220'; PX.ctx.fillRect(L * 0.5, -2, L * 0.2, 4);                    // the bowsprit and its stays
    PX.ctx.strokeStyle = 'rgba(40,30,20,.6)'; PX.ctx.lineWidth = 0.8; PX.ctx.beginPath();
    PX.ctx.moveTo(L * 0.7, 0); PX.ctx.lineTo(L * 0.22, 0); PX.ctx.moveTo(L * 0.62, 0); PX.ctx.lineTo(L * 0.5, -W2 * 0.4); PX.ctx.moveTo(L * 0.62, 0); PX.ctx.lineTo(L * 0.5, W2 * 0.4); PX.ctx.stroke();
    [-1, 1].forEach(function (e) {                    // her anchors, catted at the bow
      PX.ctx.save(); PX.ctx.translate(L * 0.4, e * W2 * 0.98); PX.ctx.rotate(e * 0.3);
      PX.ctx.strokeStyle = '#23272d'; PX.ctx.lineWidth = 2.4; PX.ctx.beginPath(); PX.ctx.moveTo(-8 * u - 3, 0); PX.ctx.lineTo(8 * u + 3, 0);
      PX.ctx.moveTo(8 * u + 3, -5 * u - 2); PX.ctx.quadraticCurveTo(12 * u + 4, 0, 8 * u + 3, 5 * u + 2); PX.ctx.stroke();
      PX.ctx.restore();
    });
    hull(1); PX.ctx.strokeStyle = '#21160d'; PX.ctx.lineWidth = 3; PX.ctx.stroke();
    PX.ctx.restore();
  }
  function drawLighthouse(x, y, s, B) {
    PX.ctx.save(); PX.ctx.translate(x, y);
    PX.ctx.fillStyle = B.rockDark; PX.ctx.beginPath(); PX.ctx.ellipse(0, s * 0.1, s * 1.2, s * 1.0, 0.3, 0, 6.2832); PX.ctx.fill();  // its rock
    PX.ctx.fillStyle = B.rock; PX.ctx.beginPath(); PX.ctx.ellipse(-s * 0.12, -s * 0.05, s * 1.05, s * 0.85, 0.3, 0, 6.2832); PX.ctx.fill();
    PX.ctx.fillStyle = colA(B.cap || '#ffffff', 0.95); PX.ctx.beginPath(); PX.ctx.ellipse(-s * 0.35, -s * 0.3, s * 0.7, s * 0.45, 0.3, 0, 6.2832); PX.ctx.fill();
    PX.ctx.save(); PX.ctx.rotate(Math.atan2(SUN_DY, SUN_DX) - Math.PI / 2);          // its shadow, striped as it is
    for (var k = 0; k < 6; k++) { PX.ctx.fillStyle = k % 2 ? 'rgba(40,60,90,.26)' : 'rgba(90,40,40,.26)'; PX.ctx.fillRect(-s * 0.34, s * 0.3 + k * s * 0.5, s * 0.68, s * 0.5); }
    PX.ctx.restore();
    PX.ctx.fillStyle = '#f3f3f0'; PX.ctx.beginPath(); PX.ctx.arc(0, 0, s * 0.62, 0, 6.2832); PX.ctx.fill();
    PX.ctx.strokeStyle = '#2b2f36'; PX.ctx.lineWidth = 2.6; PX.ctx.stroke();
    PX.ctx.fillStyle = '#c0342b'; PX.ctx.beginPath(); PX.ctx.arc(0, 0, s * 0.5, 0, 6.2832); PX.ctx.fill();
    PX.ctx.strokeStyle = '#2b2f36'; PX.ctx.lineWidth = 1.6; PX.ctx.beginPath(); PX.ctx.arc(0, 0, s * 0.56, 0, 6.2832); PX.ctx.stroke();   // the gallery's rail
    PX.ctx.fillStyle = '#fff3c4'; PX.ctx.beginPath(); PX.ctx.arc(0, 0, s * 0.34, 0, 6.2832); PX.ctx.fill();   // the lamp room's glass
    PX.ctx.fillStyle = '#a32a22'; PX.ctx.beginPath(); PX.ctx.arc(0, 0, s * 0.26, 0, 6.2832); PX.ctx.fill();   // its roof
    PX.ctx.fillStyle = 'rgba(255,255,255,.5)'; PX.ctx.beginPath(); PX.ctx.arc(-s * 0.08, -s * 0.08, s * 0.1, 0, 6.2832); PX.ctx.fill();
    PX.ctx.restore();
  }
  /* the lighthouse's beam, pointing along +x from (x, y): placed turned */
  function drawBeam(x, y, s) {
    var g = PX.ctx.createRadialGradient(x, y, s * 0.3, x, y, s * 5);
    g.addColorStop(0, 'rgba(255,240,170,.42)'); g.addColorStop(1, 'rgba(255,240,170,0)');
    PX.ctx.fillStyle = g; PX.ctx.beginPath(); PX.ctx.moveTo(x, y); PX.ctx.arc(x, y, s * 5, -0.16, 0.16); PX.ctx.closePath(); PX.ctx.fill();
  }
  /* a quay, laid straight from (x, y) up the screen for len, out over the
     bank on `side`. The owner (16 Dec 2026): more on them; seen bare from
     above, boards and a crate read as a table. Its edge stands on piles
     driven into the ice, icicles hang off it, mooring lines run from its
     bollards down onto the ice; on the boards nets heaped with their
     floats, lobster pots, sacks, a boat turned over for the winter, oars,
     a lamp post, crates and barrels; snow drifted against the landward
     side. Painted once into a picture (drawShore), so all of it is free
     to draw. */
  function drawQuay(x, y, len, side, B) {
    var wide = 64, k, step = 12, xl = side > 0 ? x : x - wide, R = function (n) { return hh(len * 7 + side, n); };
    var cap = colA(B.cap || '#ffffff', 0.94);
    function X(f) { return x + side * f; }            // so far out from the ice's edge
    PX.ctx.fillStyle = 'rgba(40,60,90,.22)'; PX.ctx.fillRect(xl + SUN_DX * 8, y - len + SUN_DY * 8, wide, len);   // it stands up off the ice
    PX.ctx.fillStyle = '#4e3520'; PX.ctx.fillRect(xl, y - len, wide, len);
    for (k = 0; k * step < len; k++) {                // the boards, each its own shade, a gap between
      var t = R(10 + k), short = R(200 + k) < 0.12 ? 6 + R(300 + k) * 10 : 0;
      PX.ctx.fillStyle = 'rgb(' + Math.round(128 + t * 26) + ',' + Math.round(90 + t * 18) + ',' + Math.round(56 + t * 12) + ')';
      PX.ctx.fillRect(side > 0 ? xl : xl + short, y - (k + 1) * step + 1.2, wide - short, step - 2.2);
      PX.ctx.fillStyle = 'rgba(255,235,205,.18)'; PX.ctx.fillRect(side > 0 ? xl : xl + short, y - (k + 1) * step + 1.2, wide - short, 1.6);
      PX.ctx.fillStyle = 'rgba(40,26,14,.7)';             // the nails
      PX.ctx.fillRect(X(9) - 1, y - (k + 0.5) * step - 2, 2, 2); PX.ctx.fillRect(X(9) - 1, y - (k + 0.5) * step + 1.5, 2, 2);
      PX.ctx.fillRect(X(wide - 8) - 1, y - (k + 0.5) * step - 2, 2, 2); PX.ctx.fillRect(X(wide - 8) - 1, y - (k + 0.5) * step + 1.5, 2, 2);
    }
    PX.ctx.fillStyle = '#5a3d23'; PX.ctx.fillRect(Math.min(X(0), X(6)), y - len, 6, len);   // the beam along its edge
    PX.ctx.fillStyle = 'rgba(255,235,205,.2)'; PX.ctx.fillRect(Math.min(X(0), X(6)), y - len, 6, 1.5);
    for (k = 0; k <= len / 40; k++) {                 // the piles it stands on, dark and squared, one beside each other
      var py = y - 6 - k * 40; if (py < y - len + 4) break;
      PX.ctx.fillStyle = 'rgba(40,60,90,.3)'; PX.ctx.fillRect(X(-3) - 4 + 2, py - 4 + 2.5, 8, 8);
      PX.ctx.fillStyle = '#2e1f12'; PX.ctx.fillRect(X(-3) - 4.5, py - 4.5, 9, 9);
      PX.ctx.fillStyle = '#4a3220'; PX.ctx.fillRect(X(-3) - 3.5, py - 3.5, 6, 6);
      PX.ctx.fillStyle = 'rgba(235,245,252,.85)'; PX.ctx.fillRect(X(-3) - 3.5, py - 3.5, 4, 2.2);
    }
    PX.ctx.fillStyle = 'rgba(220,242,255,.92)';          // icicles off its edge
    for (k = 0; k < len / 9; k++) {
      var iy = y - 4 - k * 9 - R(400 + k) * 4, il = 4 + R(500 + k) * 7;
      PX.ctx.beginPath(); PX.ctx.moveTo(X(-1), iy - 2.2); PX.ctx.lineTo(X(-1 - il), iy); PX.ctx.lineTo(X(-1), iy + 2.2); PX.ctx.fill();
    }
    PX.ctx.save(); PX.ctx.beginPath(); PX.ctx.rect(xl, y - len, wide, len); PX.ctx.clip();
    PX.ctx.fillStyle = cap;                              // drifted against the landward side, and lying about
    PX.ctx.beginPath(); PX.ctx.moveTo(X(wide), y - len);
    for (k = 0; k <= 16; k++) PX.ctx.lineTo(X(wide - 8 - R(600 + k) * 12), y - len + len * k / 16);
    PX.ctx.lineTo(X(wide), y); PX.ctx.closePath(); PX.ctx.fill();
    for (k = 0; k < 4; k++) { PX.ctx.beginPath(); PX.ctx.ellipse(X(20 + R(700 + k) * 26), y - len * (0.1 + k * 0.25 + R(710 + k) * 0.08), 9 + R(720 + k) * 7, 14 + R(730 + k) * 10, 0.2, 0, 6.2832); PX.ctx.fill(); }
    PX.ctx.restore();

    /* what stands on it, in slots up its length, in an order of its own */
    var kinds = ['net', 'pots', 'boat', 'crates', 'sacks', 'lamp', 'barrels', 'oars', 'coil'], slots = Math.floor(len / 46), used = {};
    for (k = 0; k < slots; k++) {
      var pickN = Math.floor(R(800 + k) * kinds.length), kind = kinds[pickN];
      if (used[kind] && R(820 + k) < 0.7) kind = kinds[(pickN + 1 + k) % kinds.length];
      used[kind] = 1;
      var sy = y - len * (k + 0.5) / slots, fx = 30 + (R(840 + k) - 0.5) * 8;
      onQuay(kind, X(fx), sy, k);
    }
    for (k = 0; k < 3; k++) {                         // bollards at the ice's edge, a line to the ice from one
      var bx = X(11), by = y - len * (0.16 + k * 0.34);
      PX.ctx.fillStyle = 'rgba(40,60,90,.3)'; PX.ctx.beginPath(); PX.ctx.arc(bx + 2, by + 2.5, 6.5, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = '#23272d'; PX.ctx.beginPath(); PX.ctx.arc(bx, by, 6.5, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = '#4e5560'; PX.ctx.beginPath(); PX.ctx.arc(bx - 1.4, by - 1.4, 4.2, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = cap; PX.ctx.beginPath(); PX.ctx.arc(bx - 2, by - 2, 2.6, 0, 6.2832); PX.ctx.fill();
      if (k !== 1) {
        PX.ctx.strokeStyle = '#b8a27a'; PX.ctx.lineWidth = 2;
        PX.ctx.beginPath(); PX.ctx.moveTo(bx, by); PX.ctx.quadraticCurveTo(X(-8), by - 6, X(-22), by - 14 + R(900 + k) * 10); PX.ctx.stroke();
        PX.ctx.strokeStyle = 'rgba(255,255,255,.5)'; PX.ctx.lineWidth = 0.8;
        PX.ctx.beginPath(); PX.ctx.moveTo(bx, by - 0.6); PX.ctx.quadraticCurveTo(X(-8), by - 6.6, X(-22), by - 14.6 + R(900 + k) * 10); PX.ctx.stroke();
      }
    }

    function onQuay(kind, cx, cy, n) {
      var q, a;
      if (kind === 'net') {                           // a heap of net, its corks along it
        PX.ctx.save(); PX.ctx.beginPath();
        for (q = 0; q < 10; q++) { a = q / 10 * 6.2832; var rr = 13 + R(1000 + n * 10 + q) * 6; PX.ctx.lineTo(cx + Math.cos(a) * rr * 0.8, cy + Math.sin(a) * rr); }
        PX.ctx.closePath(); PX.ctx.fillStyle = '#3f4a3a'; PX.ctx.fill(); PX.ctx.strokeStyle = '#222820'; PX.ctx.lineWidth = 1.2; PX.ctx.stroke(); PX.ctx.clip();
        PX.ctx.strokeStyle = 'rgba(150,170,130,.55)'; PX.ctx.lineWidth = 0.7; PX.ctx.beginPath();
        for (q = -24; q <= 24; q += 4) { PX.ctx.moveTo(cx + q - 20, cy - 24); PX.ctx.lineTo(cx + q + 20, cy + 24); PX.ctx.moveTo(cx + q + 20, cy - 24); PX.ctx.lineTo(cx + q - 20, cy + 24); }
        PX.ctx.stroke(); PX.ctx.restore();
        PX.ctx.fillStyle = '#9a6b3c';
        for (q = 0; q < 6; q++) { a = R(1100 + n * 6 + q) * 6.2832; PX.ctx.beginPath(); PX.ctx.ellipse(cx + Math.cos(a) * 9, cy + Math.sin(a) * 11, 2.6, 1.8, a, 0, 6.2832); PX.ctx.fill(); }
        PX.ctx.fillStyle = cap; PX.ctx.beginPath(); PX.ctx.ellipse(cx - 3, cy - 4, 7, 5, 0.4, 0, 6.2832); PX.ctx.fill();
      } else if (kind === 'pots') {                   // lobster pots, stacked
        for (q = 0; q < 2; q++) {
          var px = cx + (q ? 7 : -6) * side, py = cy + (q ? 9 : -8);
          PX.ctx.fillStyle = 'rgba(40,60,90,.28)'; PX.ctx.fillRect(px - 9 + 2, py - 7 + 2.5, 18, 14);
          PX.ctx.fillStyle = '#7a5a36'; PX.ctx.fillRect(px - 9, py - 7, 18, 14);
          PX.ctx.strokeStyle = '#3b2814'; PX.ctx.lineWidth = 1.2; PX.ctx.strokeRect(px - 9, py - 7, 18, 14);
          PX.ctx.strokeStyle = 'rgba(40,26,12,.8)'; PX.ctx.lineWidth = 0.9; PX.ctx.beginPath();
          for (a = -6; a <= 6; a += 3) { PX.ctx.moveTo(px + a, py - 7); PX.ctx.lineTo(px + a, py + 7); }
          PX.ctx.stroke();
          PX.ctx.fillStyle = cap; PX.ctx.fillRect(px - 8, py - 6, 9, 4);
        }
      } else if (kind === 'boat') {                   // a dinghy turned over for the winter
        PX.ctx.save(); PX.ctx.translate(cx, cy);
        PX.ctx.fillStyle = 'rgba(40,60,90,.28)'; PX.ctx.beginPath(); PX.ctx.ellipse(3, 4, 11, 24, 0, 0, 6.2832); PX.ctx.fill();
        PX.ctx.beginPath(); PX.ctx.moveTo(0, -24); PX.ctx.quadraticCurveTo(12, -12, 10, 14); PX.ctx.quadraticCurveTo(0, 22, -10, 14); PX.ctx.quadraticCurveTo(-12, -12, 0, -24); PX.ctx.closePath();
        PX.ctx.fillStyle = '#2f5a4a'; PX.ctx.fill(); PX.ctx.strokeStyle = '#17302a'; PX.ctx.lineWidth = 1.4; PX.ctx.stroke();
        PX.ctx.strokeStyle = 'rgba(255,255,255,.25)'; PX.ctx.lineWidth = 1; PX.ctx.beginPath(); PX.ctx.moveTo(-5, -14); PX.ctx.quadraticCurveTo(-8, 0, -6, 14); PX.ctx.stroke();
        PX.ctx.strokeStyle = '#7a2e24'; PX.ctx.lineWidth = 2.2; PX.ctx.beginPath(); PX.ctx.moveTo(0, -22); PX.ctx.lineTo(0, 18); PX.ctx.stroke();   // the keel
        PX.ctx.fillStyle = cap; PX.ctx.beginPath(); PX.ctx.ellipse(-3, -6, 5, 11, 0.1, 0, 6.2832); PX.ctx.fill();
        PX.ctx.restore();
      } else if (kind === 'crates') {
        drawCrate(cx - 4 * side, cy - 6, { r: 12, rot: 0.15 * side, d: len + n, x: side }, B, 'shore');
        drawCrate(cx + 6 * side, cy + 9, { r: 10, rot: -0.35, d: len + n + 7, x: side }, B, 'shore');
      } else if (kind === 'sacks') {                  // sacks of salt or flour, tied at the neck
        for (q = 0; q < 3; q++) {
          var sx = cx + (q - 1) * 6 * side, syy = cy + (q - 1) * 10;
          PX.ctx.fillStyle = 'rgba(40,60,90,.25)'; PX.ctx.beginPath(); PX.ctx.ellipse(sx + 2, syy + 3, 8, 6.5, 0.3, 0, 6.2832); PX.ctx.fill();
          PX.ctx.fillStyle = '#c2a878'; PX.ctx.beginPath(); PX.ctx.ellipse(sx, syy, 8, 6.5, 0.3, 0, 6.2832); PX.ctx.fill();
          PX.ctx.strokeStyle = '#7d6440'; PX.ctx.lineWidth = 1; PX.ctx.stroke();
          PX.ctx.fillStyle = '#8a7048'; PX.ctx.beginPath(); PX.ctx.arc(sx + 6 * side, syy - 2, 1.8, 0, 6.2832); PX.ctx.fill();
          PX.ctx.fillStyle = cap; PX.ctx.beginPath(); PX.ctx.ellipse(sx - 2, syy - 2, 4, 2.6, 0.3, 0, 6.2832); PX.ctx.fill();
        }
      } else if (kind === 'lamp') {                   // a lamp post, its lamp long out
        PX.ctx.strokeStyle = 'rgba(40,60,90,.3)'; PX.ctx.lineWidth = 3; PX.ctx.beginPath(); PX.ctx.moveTo(cx, cy); PX.ctx.lineTo(cx + SUN_DX * 30, cy + SUN_DY * 30); PX.ctx.stroke();
        PX.ctx.fillStyle = '#23272d'; PX.ctx.fillRect(cx - 4, cy - 4, 8, 8);
        PX.ctx.fillStyle = '#3a4048'; PX.ctx.beginPath(); PX.ctx.arc(cx, cy, 6, 0, 6.2832); PX.ctx.fill();
        PX.ctx.fillStyle = 'rgba(200,215,225,.85)'; PX.ctx.beginPath(); PX.ctx.arc(cx, cy, 3.6, 0, 6.2832); PX.ctx.fill();
        PX.ctx.fillStyle = cap; PX.ctx.beginPath(); PX.ctx.arc(cx - 1.6, cy - 1.6, 2.4, 0, 6.2832); PX.ctx.fill();
      } else if (kind === 'barrels') {
        drawBarrel(cx, cy - 7, { r: 10, rot: 1.5708 + 0.2, d: len + n, x: side }, B, 'shore');
        drawBarrel(cx + 4 * side, cy + 10, { r: 9, rot: 1.5708 - 0.1, d: len + n + 3, x: side }, B, 'shore');
      } else if (kind === 'oars') {                   // a pair of oars
        PX.ctx.strokeStyle = '#a07a4c'; PX.ctx.lineWidth = 2.6;
        for (q = 0; q < 2; q++) {
          var oa = 0.35 + q * 0.28;
          PX.ctx.beginPath(); PX.ctx.moveTo(cx - Math.sin(oa) * 20, cy - Math.cos(oa) * 20); PX.ctx.lineTo(cx + Math.sin(oa) * 20, cy + Math.cos(oa) * 20); PX.ctx.stroke();
          PX.ctx.fillStyle = '#a07a4c'; PX.ctx.beginPath(); PX.ctx.ellipse(cx + Math.sin(oa) * 18, cy + Math.cos(oa) * 18, 3.4, 8, -oa, 0, 6.2832); PX.ctx.fill();
        }
        PX.ctx.fillStyle = cap; PX.ctx.beginPath(); PX.ctx.ellipse(cx - 2, cy - 3, 3, 6, 0.3, 0, 6.2832); PX.ctx.fill();
      } else {                                        // a coil of rope
        PX.ctx.strokeStyle = '#b8a27a'; PX.ctx.lineWidth = 2.6;
        for (q = 0; q < 3; q++) { PX.ctx.beginPath(); PX.ctx.arc(cx, cy, 4 + q * 3.2, 0, 6.2832); PX.ctx.stroke(); }
        PX.ctx.strokeStyle = 'rgba(80,60,30,.5)'; PX.ctx.lineWidth = 0.7;
        for (q = 0; q < 3; q++) { PX.ctx.beginPath(); PX.ctx.arc(cx, cy, 4 + q * 3.2 + 1, 0, 6.2832); PX.ctx.stroke(); }
        PX.ctx.fillStyle = cap; PX.ctx.beginPath(); PX.ctx.ellipse(cx - 3, cy - 3, 5, 3.4, 0.5, 0, 6.2832); PX.ctx.fill();
      }
    }
  }

  /* Gulls over the harbour. Each comes in from beyond an edge on a way of
     its own and goes out over another, wandering a little as it goes: a
     few beats of the wings, then a long glide, leaning into its turns (the
     inner wing shorter, seen from above). High over the hill, so the hill
     runs under it slower than under him; its shadow on the ice below. The
     owner (16 Dec 2026): circling, they seemed to fly round him. Their
     chances come from their own hash, never the hill's draw. A look only:
     none at low effects. */
  function drawGulls() {
    var B = pal(), k0 = B.shore || 0;
    if (PX.SPARE || !PX.W) return;
    var gs = PX.W.gulls || (PX.W.gulls = []), dt = Math.max(0, Math.min(4, PX.W.t - (PX.W.gullT == null ? PX.W.t : PX.W.gullT)));
    PX.W.gullT = PX.W.t;
    if (PX.W.gullNext == null) PX.W.gullNext = PX.W.t + 30;
    if (k0 > 0.3 && PX.W.t >= PX.W.gullNext && gs.length < 2) {
      var n = PX.W.gullN = (PX.W.gullN || 0) + 1;
      var th = hh(n, 171) * 6.2832, hx = Math.sin(th), hy = -Math.cos(th);   // the way it heads, on the screen
      /* heading up the screen it flies against the hill running under it:
         a little quicker, so it is never seen going backwards */
      var sp = 2.6 + hh(n, 172) * 1.8 + (hy < 0 ? -hy * PX.W.speed * 0.35 : 0);
      /* it starts just beyond the edge it comes in over, off the middle by its own share */
      var R = Math.min(Math.abs(PX.VIEW_W / 2 / (hx || 1e-6)), Math.abs(PX.VIEW_H / 2 / (hy || 1e-6))) + 50, side = (hh(n, 173) - 0.5) * 0.7;
      gs.push({ x: PX.VIEW_W / 2 - hx * R - hy * side * PX.VIEW_W, y: PX.VIEW_H / 2 - hy * R + hx * side * PX.VIEW_H,
                th: th, sp: sp, age: 0, n: n, s: 12 + hh(n, 174) * 4, alt: 40 + hh(n, 175) * 40,
                wob: 0.2 + hh(n, 176) * 0.35, wf: 0.006 + hh(n, 177) * 0.008, ph: hh(n, 178) * 6.28,
                cyc: 150 + hh(n, 179) * 140 });
      PX.W.gullNext = PX.W.t + 70 + hh(n, 180) * 260 + (hh(n, 181) < 0.25 ? 300 : 0);
    }
    for (var i = gs.length - 1; i >= 0; i--) {
      var g = gs[i];
      g.age += dt;
      var turn = g.wob * Math.cos(g.age * g.wf + g.ph) * g.wf;   // how fast it is turning now
      g.th += turn * dt;
      g.x += Math.sin(g.th) * g.sp * dt;
      g.y += (-Math.cos(g.th) * g.sp + PX.W.speed * 0.35) * dt;     // the hill runs under it, slower
      var out = g.x < -120 || g.x > PX.VIEW_W + 120 || g.y < -120 || g.y > PX.VIEW_H + 120;
      if (!out) g.seen = true;
      if (out && (g.seen || g.age > 900)) { gs.splice(i, 1); continue; }
      var ph = g.age % g.cyc, flapping = ph < 48;                  // a few beats, then a glide
      var span = flapping ? 0.66 + 0.34 * (0.5 + 0.5 * Math.cos(ph * 0.62)) : 1;
      var bank = Math.max(-1, Math.min(1, turn * 140));
      PX.ctx.globalAlpha = 1;
      gull(g.x + SUN_DX * g.alt, g.y + SUN_DY * g.alt, g.s, span, bank, g.th, true);
      gull(g.x, g.y, g.s, span, bank, g.th, false);
    }
    PX.ctx.globalAlpha = 1;
    function gull(x, y, s, span, bank, ang, shadow) {
      PX.ctx.save(); PX.ctx.translate(x, y); PX.ctx.rotate(ang);
      var fl = span * (1 + bank * 0.22), fr = span * (1 - bank * 0.22);   // the inner wing foreshortened
      function wing(sd, f) {                         // long and narrow, bent at the wrist
        PX.ctx.moveTo(sd * s * 0.1, -s * 0.2);
        PX.ctx.quadraticCurveTo(sd * s * 0.5 * f, -s * 0.36, sd * s * 0.92 * f, -s * 0.24);
        PX.ctx.quadraticCurveTo(sd * s * 1.3 * f, -s * 0.12, sd * s * 1.66 * f, s * 0.2);
        PX.ctx.quadraticCurveTo(sd * s * 1.2 * f, s * 0.06, sd * s * 0.88 * f, s * 0.06);
        PX.ctx.quadraticCurveTo(sd * s * 0.45 * f, s * 0.12, sd * s * 0.1, s * 0.14);
        PX.ctx.closePath();
      }
      function body() {                              // a head, a tapering body, a fanned tail
        PX.ctx.moveTo(0, -s * 0.66);
        PX.ctx.quadraticCurveTo(s * 0.15, -s * 0.62, s * 0.15, -s * 0.38);
        PX.ctx.quadraticCurveTo(s * 0.19, -s * 0.05, s * 0.12, s * 0.36);
        PX.ctx.lineTo(s * 0.17, s * 0.6); PX.ctx.quadraticCurveTo(0, s * 0.66, -s * 0.17, s * 0.6);
        PX.ctx.lineTo(-s * 0.12, s * 0.36);
        PX.ctx.quadraticCurveTo(-s * 0.19, -s * 0.05, -s * 0.15, -s * 0.38);
        PX.ctx.quadraticCurveTo(-s * 0.15, -s * 0.62, 0, -s * 0.66); PX.ctx.closePath();
      }
      PX.ctx.beginPath(); wing(-1, fl); wing(1, fr);
      if (shadow) { body(); PX.ctx.fillStyle = 'rgba(40,60,90,.13)'; PX.ctx.fill(); PX.ctx.restore(); return; }
      PX.ctx.fillStyle = '#a9b5c1'; PX.ctx.fill();         // the grey of its back
      PX.ctx.save(); PX.ctx.clip();
      PX.ctx.fillStyle = 'rgba(255,255,255,.35)';        // the lit leading edge
      PX.ctx.beginPath(); PX.ctx.ellipse(-s * 0.6 * fl, -s * 0.26, s * 0.55 * fl, s * 0.06, 0.1, 0, 6.2832);
      PX.ctx.ellipse(s * 0.6 * fr, -s * 0.26, s * 0.55 * fr, s * 0.06, -0.1, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = 'rgba(255,255,255,.8)';         // the white trailing edge
      PX.ctx.beginPath(); PX.ctx.ellipse(-s * 0.6 * fl, s * 0.1, s * 0.48 * fl, s * 0.035, 0.08, 0, 6.2832);
      PX.ctx.ellipse(s * 0.6 * fr, s * 0.1, s * 0.48 * fr, s * 0.035, -0.08, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = '#1d2228';                      // the black tips
      PX.ctx.beginPath(); PX.ctx.arc(-s * 1.66 * fl, s * 0.16, s * 0.46 * fl, 0, 6.2832); PX.ctx.arc(s * 1.66 * fr, s * 0.16, s * 0.46 * fr, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = '#ffffff';                      // and the white spots in them
      PX.ctx.beginPath(); PX.ctx.arc(-s * 1.5 * fl, s * 0.1, s * 0.045, 0, 6.2832); PX.ctx.arc(s * 1.5 * fr, s * 0.1, s * 0.045, 0, 6.2832); PX.ctx.fill();
      PX.ctx.restore();
      PX.ctx.beginPath(); wing(-1, fl); wing(1, fr); PX.ctx.strokeStyle = 'rgba(60,72,86,.7)'; PX.ctx.lineWidth = 0.9; PX.ctx.stroke();
      PX.ctx.beginPath(); body(); PX.ctx.fillStyle = '#fbfcfd'; PX.ctx.fill(); PX.ctx.stroke();
      PX.ctx.fillStyle = 'rgba(150,165,180,.35)';        // the shade along its right side
      PX.ctx.beginPath(); PX.ctx.ellipse(s * 0.07, s * 0.05, s * 0.06, s * 0.3, 0, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = '#f0b429';                      // a yellow bill, the red spot on it
      PX.ctx.beginPath(); PX.ctx.moveTo(-s * 0.04, -s * 0.64); PX.ctx.lineTo(0, -s * 0.86); PX.ctx.lineTo(s * 0.04, -s * 0.64); PX.ctx.fill();
      PX.ctx.fillStyle = '#d8402f'; PX.ctx.beginPath(); PX.ctx.arc(0, -s * 0.76, s * 0.022, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = '#1d2228'; PX.ctx.beginPath(); PX.ctx.arc(-s * 0.07, -s * 0.55, s * 0.025, 0, 6.2832); PX.ctx.arc(s * 0.07, -s * 0.55, s * 0.025, 0, 6.2832); PX.ctx.fill();
      PX.ctx.restore();
    }
  }

  /* ---- more than one kind of stone and tree (1.3.10) ----
     The owner (9 Dec 2026): "acuma sunt 2 obstacole principale, copaci si
     pietre, am putea adauga mai multe tipuri de pietre si copaci?" A
     stretch names the looks its stones and its trees come in (`rocks`,
     `trees` in biomes.js; a look named twice turns up twice as often), and
     each thing picks one from its own shape, so a tree is the same tree
     every time you pass it. 'stone' and 'pine' are the looks there were
     before. Every look stands on the same footprint: a row is exactly as
     hard as it was, only what stands in it changes. */
  function lookOf(o, list, base) {
    if (o.look) return o.look;
    if (!list || !list.length) return base;
    var lk = list[Math.floor(ownRand(o, 1)(0) * list.length) % list.length];
    /* what stands on the banks is on land: no buoy, iceberg or anchor there */
    if (o.t === 'deco' && (lk === 'buoy' || lk === 'berg' || lk === 'anchor')) return base;
    return lk;
  }
  /* this thing's own numbers, the same every pass: an integer hash of
     where it stands and how it is turned, mixed again for each number
     asked for. (The sine hash the pine uses gave runs of near-equal
     numbers one after another, and a cherry lost every cluster on one
     side.) */
  function ownRand(o, salt) {
    var h = Math.floor(((o.rot || 0) * 7.13 + (o.d || 0) * 0.0173 + (o.x || 0) * 0.031 +
                        (o.pts ? o.pts[4] * 3.7 : 0)) * 100003) ^ Math.imul(salt || 0, 0x27d4eb2d);
    return function (i) {
      var t = (h + Math.imul(i + 1, 0x9e3779b1)) | 0;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function colA(c, al) { return rgbaMix(c, c, 0, al); }
  var SUN_A = Math.atan2(-SUN_DY, -SUN_DX);          // the way the light comes from: up and to the left

  /* What a stone's own rock shows, under its snow (the stone is clipped
     to its outline here and turned to the sun). Layered sandstone: bands
     of warmer and darker rock across it, bent a little. Lava rock: the
     holes the gas left as it set. */
  function stoneGrain(o, B, look, r) {
    var R = ownRand(o, 3), k, t;
    if (look === 'banded') {
      PX.ctx.save(); PX.ctx.rotate(0.25 + R(1) * 0.6);
      for (k = -5; k <= 5; k++) {
        var by = k * r * 0.21 + R(2) * r * 0.1, bw = r * (0.06 + R(10 + k + 5) * 0.08);
        PX.ctx.fillStyle = k % 2 ? 'rgba(255,232,194,.42)' : 'rgba(84,42,16,.34)';
        PX.ctx.beginPath(); PX.ctx.moveTo(-r * 1.5, by);
        for (t = -1.5; t <= 1.51; t += 0.25) PX.ctx.lineTo(r * t, by + Math.sin(t * 2.1 + k * 0.7) * r * 0.06);
        for (t = 1.5; t >= -1.51; t -= 0.25) PX.ctx.lineTo(r * t, by + bw + Math.sin(t * 2.1 + k * 0.7 + 0.4) * r * 0.06);
        PX.ctx.closePath(); PX.ctx.fill();
      }
      PX.ctx.restore();
    } else if (look === 'lava') {
      PX.ctx.fillStyle = 'rgba(0,0,0,.32)';
      PX.ctx.beginPath();
      for (k = 0; k < 16; k++) {
        var px = (R(20 + k) * 2 - 1) * r * 0.85, py = (R(40 + k) * 2 - 1) * r * 0.8, pr = r * (0.03 + R(60 + k) * 0.045);
        PX.ctx.moveTo(px + pr, py); PX.ctx.arc(px, py, pr, 0, 6.2832);
      }
      PX.ctx.fill();
      PX.ctx.fillStyle = 'rgba(255,255,255,.12)';         // each hole's lower rim catches the light
      PX.ctx.beginPath();
      for (k = 0; k < 16; k++) {
        var qx = (R(20 + k) * 2 - 1) * r * 0.85, qy = (R(40 + k) * 2 - 1) * r * 0.8, qr = r * (0.03 + R(60 + k) * 0.045);
        PX.ctx.moveTo(qx + qr * 1.3, qy + qr * 0.5); PX.ctx.arc(qx + qr * 0.3, qy + qr * 0.5, qr, 0, 6.2832);
      }
      PX.ctx.fill();
    }
  }
  /* What lies on it or runs through it, over its snow. Lichen: crusts of
     ochre, orange and grey-green below the snow line, moss at its foot.
     Split: a crack clean through, its far wall in the sun. Lava rock:
     cracks still glowing from inside. */
  function stoneMarks(o, B, look, r, capY) {
    var R = ownRand(o, 5), k, q;
    if (look === 'moss') {
      PX.ctx.fillStyle = 'rgba(78,112,46,.42)';            // moss along the foot, out of the sun
      PX.ctx.beginPath(); PX.ctx.ellipse(r * 0.35, r * 0.82, r * 0.95, r * 0.38, -0.35, 0, 6.2832); PX.ctx.fill();
      var LCH = ['rgba(204,186,84,.9)', 'rgba(222,132,52,.85)', 'rgba(166,186,150,.9)', 'rgba(190,200,92,.88)'];
      for (k = 0; k < 8; k++) {
        var u = R(k) * 2 - 1, px = u * r * 0.8, low = capY(u) + r * 0.14;
        var py = low + R(k + 20) * Math.max(0, r * 0.82 - low);
        var pr = r * (0.07 + R(k + 30) * 0.08);
        PX.ctx.fillStyle = LCH[k % LCH.length];
        PX.ctx.beginPath();
        for (q = 0; q < 5; q++) {
          var qa = q / 5 * 6.2832 + R(k * 7 + q), qd = pr * (0.4 + R(k * 5 + q + 90) * 0.5);
          PX.ctx.moveTo(px + Math.cos(qa) * qd + pr * 0.55, py + Math.sin(qa) * qd);
          PX.ctx.arc(px + Math.cos(qa) * qd, py + Math.sin(qa) * qd, pr * 0.55, 0, 6.2832);
        }
        PX.ctx.fill();
        PX.ctx.strokeStyle = 'rgba(255,255,230,.35)'; PX.ctx.lineWidth = 0.8; PX.ctx.stroke();   // the crust's pale rim
      }
    } else if (look === 'split') {
      var a0 = 0.7 + R(1) * 0.5, ca = Math.cos(a0), sa = Math.sin(a0), P = [], n = 7;
      for (k = 0; k <= n; k++) {                    // edge to edge, through the middle, jagged
        var f = k / n * 2.6 - 1.3, j = (k % 2 ? 1 : -1) * r * (0.04 + R(k + 3) * 0.06);
        P.push([ca * f * r - sa * j, sa * f * r + ca * j, Math.sin(k / n * Math.PI)]);
      }
      PX.ctx.lineCap = 'round'; PX.ctx.lineJoin = 'round';
      function crack(w, dx, dy) {
        PX.ctx.beginPath(); PX.ctx.moveTo(P[0][0] + dx, P[0][1] + dy);
        for (k = 1; k <= n; k++) PX.ctx.lineTo(P[k][0] + dx, P[k][1] + dy);
        PX.ctx.lineWidth = w; PX.ctx.stroke();
      }
      PX.ctx.strokeStyle = 'rgba(255,255,255,.5)'; crack(r * 0.2, r * 0.05, r * 0.05);   // the far wall, lit
      PX.ctx.strokeStyle = 'rgba(14,20,32,.78)'; crack(r * 0.15, 0, 0);                  // the dark inside
      PX.ctx.strokeStyle = colA(B.cap || '#ffffff', 0.7); crack(r * 0.04, -r * 0.01, -r * 0.02);   // snow fallen in
    } else if (look === 'lava') {
      PX.ctx.lineCap = 'round'; PX.ctx.lineJoin = 'round';
      var paths = [];
      for (k = 0; k < 3; k++) {
        var aa = R(k) * 6.2832, x0 = Math.cos(aa) * r * 0.15, y0 = r * 0.2 + Math.sin(aa) * r * 0.15, pts = [[x0, y0]];
        var dir = aa + (R(k + 10) - 0.5);
        for (q = 0; q < 4; q++) {
          dir += (R(k * 4 + q + 20) - 0.5) * 1.1;
          var last = pts[pts.length - 1];
          pts.push([last[0] + Math.cos(dir) * r * 0.26, last[1] + Math.sin(dir) * r * 0.26]);
        }
        paths.push(pts);
      }
      [[r * 0.2, 'rgba(255,96,24,.28)'], [r * 0.08, '#ff7a26'], [r * 0.03, 'rgba(255,236,160,.95)']].forEach(function (st) {
        PX.ctx.strokeStyle = st[1]; PX.ctx.lineWidth = st[0];
        PX.ctx.beginPath();
        paths.forEach(function (pp) { PX.ctx.moveTo(pp[0][0], pp[0][1]); for (var m = 1; m < pp.length; m++) PX.ctx.lineTo(pp[m][0], pp[m][1]); });
        PX.ctx.stroke();
      });
    }
  }

  /* A block of the glacier's own ice, broken off and left standing: flat
     faces, each as bright as it is turned to the sun, cracks and bubbles
     frozen inside and a dusting of snow on its top. */
  function drawIceBlock(x, y, o, B, bare) {
    var r = o.r, R = ownRand(o, 7), k, n = 7, pt = [];
    PX.ctx.save(); PX.ctx.translate(x, y);
    if (!bare || bare === 'shadow') castShadow(r, r * 0.8, 'rgba(26,88,150,.24)');
    PX.ctx.rotate(o.rot);
    for (k = 0; k < n; k++) {
      var a = (k + R(k) * 0.55) / n * 6.2832, rad = r * (0.8 + R(k + 10) * 0.28);
      pt.push([Math.cos(a) * rad, Math.sin(a) * rad * 0.9]);
    }
    function poly() { PX.ctx.beginPath(); PX.ctx.moveTo(pt[0][0], pt[0][1]); for (var m = 1; m < n; m++) PX.ctx.lineTo(pt[m][0], pt[m][1]); PX.ctx.closePath(); }
    var deep = rgbaMix('#3f9bd0', B.rockDark, 0.2, 1), lit = '#effbff', mid = rgbaMix('#a8e2f8', B.rock, 0.12, 1);
    PX.ctx.lineJoin = 'round';
    poly(); PX.ctx.strokeStyle = 'rgba(16,62,112,.5)'; PX.ctx.lineWidth = 3.4; PX.ctx.stroke();
    PX.ctx.fillStyle = deep; PX.ctx.fill();
    /* the faces, from a ridge up and to the left of its middle out to each
       edge, each lit by how squarely it faces the sun */
    var ax = Math.cos(SUN_A - o.rot) * r * 0.2, ay = Math.sin(SUN_A - o.rot) * r * 0.2;
    for (k = 0; k < n; k++) {
      var p0 = pt[k], p1 = pt[(k + 1) % n];
      var face = Math.cos(Math.atan2((p0[1] + p1[1]) / 2, (p0[0] + p1[0]) / 2) + o.rot - SUN_A);
      PX.ctx.beginPath(); PX.ctx.moveTo(ax, ay); PX.ctx.lineTo(p0[0], p0[1]); PX.ctx.lineTo(p1[0], p1[1]); PX.ctx.closePath();
      PX.ctx.fillStyle = face > 0 ? rgbaMix('#a8e2f8', '#f4fdff', face * 0.85, 0.92) : rgbaMix('#a8e2f8', '#2d7fb8', -face * 0.75, 0.9);
      PX.ctx.fill();
      PX.ctx.strokeStyle = face > 0.2 ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.3)'; PX.ctx.lineWidth = 1.2; PX.ctx.stroke();
    }
    PX.ctx.save(); poly(); PX.ctx.clip();
    PX.ctx.strokeStyle = 'rgba(255,255,255,.55)'; PX.ctx.lineWidth = 0.9;       // cracks inside it
    PX.ctx.beginPath();
    for (k = 0; k < 3; k++) {
      var ca = R(20 + k) * 6.2832, cl = r * (0.35 + R(23 + k) * 0.4);
      PX.ctx.moveTo(ax * 0.5, ay * 0.5);
      PX.ctx.lineTo(ax * 0.5 + Math.cos(ca) * cl * 0.5 + r * 0.06, ay * 0.5 + Math.sin(ca) * cl * 0.5);
      PX.ctx.lineTo(ax * 0.5 + Math.cos(ca + 0.3) * cl, ay * 0.5 + Math.sin(ca + 0.3) * cl);
    }
    PX.ctx.stroke();
    PX.ctx.strokeStyle = 'rgba(255,255,255,.6)'; PX.ctx.lineWidth = 0.8;        // and the air caught in it
    PX.ctx.beginPath();
    for (k = 0; k < 5; k++) {
      var bx = (R(30 + k) * 2 - 1) * r * 0.55, by = (R(40 + k) * 2 - 1) * r * 0.5, br = r * (0.03 + R(50 + k) * 0.04);
      PX.ctx.moveTo(bx + br, by); PX.ctx.arc(bx, by, br, 0, 6.2832);
    }
    PX.ctx.stroke();
    PX.ctx.rotate(-o.rot);
    PX.ctx.fillStyle = colA(B.cap || '#ffffff', 0.85);                       // snow on its top
    PX.ctx.beginPath(); PX.ctx.ellipse(-r * 0.28, -r * 0.34, r * 0.42, r * 0.22, -0.5, 0, 6.2832); PX.ctx.fill();
    PX.ctx.fillStyle = 'rgba(255,255,255,.75)';                              // and a glint
    PX.ctx.beginPath(); PX.ctx.ellipse(-r * 0.05, -r * 0.05, r * 0.16, r * 0.04, -0.7, 0, 6.2832); PX.ctx.fill();
    PX.ctx.restore();
    PX.ctx.restore();
  }

  /* Scree: a heap of broken stone, one big block and smaller ones round
     it, every one its own uneven shape and size, lit from the same side,
     each throwing its shade on those below, snow (or ash) caught on the
     upper faces. In place of the basalt columns (the owner, 10 Dec 2026:
     their hexagons looked "prea ideal"): the same footprint, so a row is as
     hard as before. */
  function drawScree(x, y, o, B, bare) {
    var r = o.r, R = ownRand(o, 9), k, j;
    PX.ctx.save(); PX.ctx.translate(x, y);
    if (!bare || bare === 'shadow') castShadow(r, r * 0.85, B.shadow || 'rgba(86,132,176,.26)');
    var n = 5 + Math.floor(R(1) * 3), base = o.rot, stones = [];
    for (k = 0; k < n; k++) {
      var a = base + k / n * 6.2832 + (R(10 + k) - 0.5) * 0.7, d = r * (0.48 + R(20 + k) * 0.22);
      stones.push({ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.92, s: r * (0.26 + R(30 + k) * 0.18), h: R(40 + k) * 0.5, seed: 50 + k * 7 });
    }
    stones.push({ x: (R(2) - 0.5) * r * 0.18, y: (R(3) - 0.5) * r * 0.16, s: r * (0.5 + R(4) * 0.1), h: 1, seed: 7 });   // the big one on top
    stones.sort(function (p, q) { return p.h - q.h; });
    function shape(st, grow) {
      var m = 6 + Math.floor(R(st.seed) * 3), pts = [];
      for (j = 0; j < m; j++) {
        var aa = j / m * 6.2832 + (R(st.seed + j + 1) - 0.5) * 0.5 + st.seed, rr = st.s * grow * (0.72 + R(st.seed + j + 11) * 0.45);
        pts.push([st.x + Math.cos(aa) * rr, st.y + Math.sin(aa) * rr * 0.9]);
      }
      PX.ctx.beginPath(); PX.ctx.moveTo(pts[0][0], pts[0][1]);
      for (j = 1; j < m; j++) PX.ctx.lineTo(pts[j][0], pts[j][1]);
      PX.ctx.closePath();
      return pts;
    }
    PX.ctx.lineJoin = 'round';
    for (k = 0; k < stones.length; k++) {
      var st = stones[k];
      if (k > 0) {                                             // the shade it throws on what is lower
        PX.ctx.save(); PX.ctx.translate(SUN_DX * st.s * 0.35 * (0.5 + st.h), SUN_DY * st.s * 0.35 * (0.5 + st.h));
        shape(st, 1.02); PX.ctx.fillStyle = 'rgba(8,12,22,.26)'; PX.ctx.fill(); PX.ctx.restore();
      }
      var pts = shape(st, 1);
      PX.ctx.strokeStyle = 'rgba(30,40,56,.55)'; PX.ctx.lineWidth = 2.4; PX.ctx.stroke();
      PX.ctx.fillStyle = B.rockDark; PX.ctx.fill();
      PX.ctx.save(); shape(st, 1); PX.ctx.clip();
      PX.ctx.fillStyle = rgbaMix(B.rock, '#ffffff', 0.02 + st.h * 0.1 + R(st.seed + 60) * 0.06, 1);   // the face toward the sun
      PX.ctx.beginPath(); PX.ctx.ellipse(st.x - st.s * 0.25, st.y - st.s * 0.25, st.s * 0.95, st.s * 0.8, -0.5, 0, 6.2832); PX.ctx.fill();
      /* a crease where two faces meet, a darker face turned away */
      var p0 = pts[Math.floor(R(st.seed + 70) * pts.length)], p1 = pts[(Math.floor(R(st.seed + 70) * pts.length) + Math.floor(pts.length / 2)) % pts.length];
      PX.ctx.fillStyle = 'rgba(20,24,36,.18)';
      PX.ctx.beginPath(); PX.ctx.moveTo(p0[0], p0[1]); PX.ctx.lineTo(st.x + st.s * 0.15, st.y + st.s * 0.1); PX.ctx.lineTo(p1[0], p1[1]);
      PX.ctx.lineTo(st.x + st.s * 1.3, st.y + st.s * 1.3); PX.ctx.closePath(); PX.ctx.fill();
      PX.ctx.strokeStyle = 'rgba(255,255,255,.22)'; PX.ctx.lineWidth = 0.9;
      PX.ctx.beginPath(); PX.ctx.moveTo(p0[0], p0[1]); PX.ctx.lineTo(st.x + st.s * 0.15, st.y + st.s * 0.1); PX.ctx.stroke();
      /* snow caught on its upper face, more on the big ones */
      if (st.s > r * 0.3 || R(st.seed + 80) < 0.5) {
        PX.ctx.fillStyle = colA(B.cap || '#ffffff', 0.9);
        PX.ctx.beginPath(); PX.ctx.ellipse(st.x - st.s * 0.38, st.y - st.s * 0.42, st.s * (0.35 + R(st.seed + 81) * 0.3), st.s * 0.26, -0.55, 0, 6.2832); PX.ctx.fill();
      }
      /* a fleck or two of grit */
      PX.ctx.fillStyle = 'rgba(16,20,30,.35)';
      PX.ctx.beginPath(); PX.ctx.arc(st.x + st.s * (R(st.seed + 90) - 0.3) * 0.7, st.y + st.s * (R(st.seed + 91) - 0.2) * 0.6, Math.max(0.6, st.s * 0.06), 0, 6.2832); PX.ctx.fill();
      PX.ctx.restore();
    }
    PX.ctx.restore();
  }

  /* A conifer from directly overhead: rings of needles stepping inward and
     catching more light as they near the tip, with snow settled along the
     upper branches. Nothing sits dead centre — a dot there reads as an eye. */
  /* ---- what grows where it is not pine ----
     Same radius as the pine it stands in for, so a row is exactly as hard
     as it was; only what it looks like changes. */

  /* The frozen jungle: a broad-leaved plant seen from above, its leaves
     fanned out from the middle, each with its vein and a rim of frost. */
  function drawLeafPlant(x, y, o, B) {
    var r = o.r, n = 6 + formOf(o, 3), k;
    PX.ctx.save();
    PX.ctx.translate(x, y);
    castShadow(r, r * 1.0, 'rgba(30,80,70,.24)');
    PX.ctx.rotate(o.rot);
    for (k = 0; k < n; k++) {
      PX.ctx.save();
      PX.ctx.rotate(k / n * 6.2832 + (k % 2) * 0.18);
      var L = r * (k % 2 ? 0.92 : 1.02), Wd = r * 0.34;
      PX.ctx.beginPath();
      PX.ctx.moveTo(0, 0);
      PX.ctx.quadraticCurveTo(Wd, -L * 0.45, 0, -L);
      PX.ctx.quadraticCurveTo(-Wd, -L * 0.45, 0, 0);
      PX.ctx.fillStyle = k % 2 ? B.treeDark : B.tree;
      PX.ctx.fill();
      PX.ctx.lineWidth = 1.6; PX.ctx.strokeStyle = 'rgba(235,255,250,.75)';   // frost on the rim
      PX.ctx.stroke();
      PX.ctx.beginPath(); PX.ctx.moveTo(0, -L * 0.08); PX.ctx.lineTo(0, -L * 0.9);  // the vein
      PX.ctx.lineWidth = 1.2; PX.ctx.strokeStyle = 'rgba(255,255,255,.4)'; PX.ctx.stroke();
      PX.ctx.restore();
    }
    PX.ctx.fillStyle = B.trunk;
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.16, 0, 6.2832); PX.ctx.fill();
    PX.ctx.restore();
  }

  /* Neon: a palm seen from straight above — long feathered fronds raying
     out of the crown, dark against the violet ice with a line of neon
     along each spine and rim. */
  function drawPalm(x, y, o, B) {
    var r = o.r * 1.12, n = 7 + formOf(o, 3), k, j;
    PX.ctx.save();
    PX.ctx.translate(x, y);
    castShadow(r * 0.8, r * 2.2, 'rgba(10,0,30,.32)');
    PX.ctx.rotate(o.rot);
    for (k = 0; k < n; k++) {
      PX.ctx.save();
      PX.ctx.rotate(k / n * 6.2832 + (k % 2) * 0.22);
      var L = r * (k % 2 ? 0.95 : 1.08), bend = (k % 3 - 1) * 0.18;
      /* the frond: leaflets either side of a curving spine */
      PX.ctx.fillStyle = k % 2 ? B.treeDark : B.tree;
      for (j = 1; j <= 6; j++) {
        var u = j / 7, sx = Math.sin(bend * u * 3) * L * 0.2, sy = -L * u, w = r * 0.44 * (1 - u * 0.55);
        PX.ctx.beginPath();
        PX.ctx.moveTo(sx, sy);
        PX.ctx.quadraticCurveTo(sx + w, sy + L * 0.02, sx + w * 1.1, sy + L * 0.12);
        PX.ctx.quadraticCurveTo(sx + w * 0.4, sy + L * 0.06, sx, sy + L * 0.08);
        PX.ctx.quadraticCurveTo(sx - w * 0.4, sy + L * 0.06, sx - w * 1.1, sy + L * 0.12);
        PX.ctx.quadraticCurveTo(sx - w, sy + L * 0.02, sx, sy);
        PX.ctx.fill();
      }
      PX.ctx.strokeStyle = '#d8fdff'; PX.ctx.lineWidth = 1.6;                 // light down the spine
      PX.ctx.beginPath(); PX.ctx.moveTo(0, 0);
      PX.ctx.quadraticCurveTo(Math.sin(bend * 1.5) * L * 0.2, -L * 0.5, Math.sin(bend * 3) * L * 0.2, -L);
      PX.ctx.stroke();
      PX.ctx.restore();
    }
    PX.ctx.fillStyle = B.trunk;                                           // the crown
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.17, 0, 6.2832); PX.ctx.fill();
    PX.ctx.strokeStyle = '#ff5fd8'; PX.ctx.lineWidth = 1.4; PX.ctx.stroke();
    PX.ctx.restore();
  }

  /* Neon's sky, seen in the ice: a striped sun going down far ahead, its
     bands cut through, and faint scanlines rolling down the run. Under
     everything on the hill, and only as strong as the stretch is Neon. */
  function drawNeon() {
    var B = pal(), amt = B.neon || 0;
    if (amt <= 0.01 || PX.SPARE) return;
    PX.ctx.save();
    var cx = PX.VIEW_W / 2, cy = PX.VIEW_H * 0.2, R = Math.min(PX.VIEW_W, PX.VIEW_H) * 0.34;
    var sg = PX.ctx.createLinearGradient(0, cy - R, 0, cy + R);
    sg.addColorStop(0, 'rgba(255,230,120,' + (0.42 * amt).toFixed(3) + ')');
    sg.addColorStop(0.55, 'rgba(255,90,170,' + (0.36 * amt).toFixed(3) + ')');
    sg.addColorStop(1, 'rgba(160,40,220,' + (0.18 * amt).toFixed(3) + ')');
    PX.ctx.save();
    PX.ctx.beginPath(); PX.ctx.arc(cx, cy, R, 0, 6.2832); PX.ctx.clip();
    PX.ctx.fillStyle = sg;
    /* painted in slices, the gaps between them widening down the lower
       half — the bands are left out, never cut out of what is under it */
    var yy = cy - R;
    for (var b = 0; b < 6; b++) {
      var by = cy + R * (0.08 + b * 0.16), bh = R * (0.025 + b * 0.014);
      PX.ctx.fillRect(cx - R, yy, R * 2, by - yy);
      yy = by + bh;
    }
    PX.ctx.fillRect(cx - R, yy, R * 2, cy + R - yy);
    PX.ctx.restore();
    /* scanlines, rolling slowly down the run */
    PX.ctx.fillStyle = 'rgba(40,232,255,' + (0.06 * amt).toFixed(3) + ')';
    var off = (PX.W.t * 0.6) % 14;
    for (var y = -14 + off; y < PX.VIEW_H; y += 14) PX.ctx.fillRect(0, y, PX.VIEW_W, 2);
    PX.ctx.restore();
  }

  /* Crystal caves and cosmic ice: a cluster of crystals grown up out of
     the ice, faceted, catching the light on one face. */
  function drawCrystalSpire(x, y, o, B) {
    var r = o.r, n = 5 + formOf(o, 3), k;
    PX.ctx.save();
    PX.ctx.translate(x, y);
    castShadow(r, r * 1.9, 'rgba(40,20,70,.24)');
    PX.ctx.rotate(o.rot);
    PX.ctx.lineJoin = 'round';
    for (k = 0; k < n; k++) {
      PX.ctx.save();
      PX.ctx.rotate(k / n * 6.2832 + (k % 2) * 0.35);
      var L = r * (0.72 + 0.3 * ((k * 7) % 4) / 3), Wd = r * 0.24;
      /* lit face, shaded face, and an edge between them */
      PX.ctx.beginPath(); PX.ctx.moveTo(0, 0); PX.ctx.lineTo(-Wd, -L * 0.55); PX.ctx.lineTo(0, -L); PX.ctx.closePath();
      PX.ctx.fillStyle = B.tree; PX.ctx.fill();
      PX.ctx.beginPath(); PX.ctx.moveTo(0, 0); PX.ctx.lineTo(Wd, -L * 0.55); PX.ctx.lineTo(0, -L); PX.ctx.closePath();
      PX.ctx.fillStyle = B.treeDark; PX.ctx.fill();
      PX.ctx.beginPath(); PX.ctx.moveTo(0, 0); PX.ctx.lineTo(-Wd, -L * 0.55); PX.ctx.lineTo(0, -L);
      PX.ctx.lineTo(Wd, -L * 0.55); PX.ctx.closePath();
      PX.ctx.lineWidth = 1.3; PX.ctx.strokeStyle = 'rgba(255,255,255,.55)'; PX.ctx.stroke();
      PX.ctx.restore();
    }
    var g = PX.ctx.createRadialGradient(0, 0, 1, 0, 0, r * 0.4);
    g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    PX.ctx.fillStyle = g;
    PX.ctx.beginPath(); PX.ctx.arc(0, 0, r * 0.4, 0, 6.2832); PX.ctx.fill();
    PX.ctx.restore();
  }

  /* The box a tree's picture needs, for a pine or for what grows instead:
     its reach, and its shadow down and to the right. */
  function plantBox(o, P) {
    var r = o.r, R = r, sh;
    if (P.flora === 'palm') { R = r * 1.21; sh = r * 1.12 * 2.2; }
    else if (P.flora) { R = r * 1.04; sh = r * (P.flora === 'crystal' ? 1.9 : 1.0); }
    else {
      var lk = lookOf(o, P.trees, 'pine');
      sh = lk !== 'pine' && lk !== 'charred' ? treeShadow(o, lk) : r * (formOf(o, 3) === 1 ? 2.3 : formOf(o, 3) === 2 ? 1.2 : 1.9);
      if (lk === 'cherry') R = r * 1.3;              // its petals lie on the snow round it
    }
    return [-R * 1.35, -R * 1.35, R * 1.35 + sh * 0.7, R * 1.35 + sh * 0.95];
  }
  function drawTree(x, y, o, B, bare) {
    /* What grows where it is not pine keeps a picture as the pine does
       (bare 'shadow' is that picture being painted). Painted fresh, the
       leaves, palms and crystals were most of a frame on a slow phone: on
       the OPPO A9 2020 the frozen jungle ran at 25 frames a second with
       them and 53 without (row 135). Through a fade the old picture and the
       new crossfade, pine into leaf, where the plant used to swap halfway. */
    if (!bare && drawPictured(o, x, y, B, plantKey, function (P) {
      var m = plantBox(o, P);
      if (LP) m[1] -= LP.up(o, P.flora || lookOf(o, P.trees, 'pine'));   // a low-poly tree stands up the picture by its tilt
      return spriteOf(m[0], m[1], m[2], m[3], function (cx, cy) { drawTree(cx, cy, o, P, 'shadow'); });
    })) return;
    /* on the hill every tree and plant is low-poly, seen a little from the side (lowpoly.js) */
    if (LP && PX.HILL && LP.tree(PX.ctx, x, y, o, B, bare, B.flora ? B.flora : lookOf(o, B.trees, 'pine'), { castShadow: castShadow })) return;
    if (B.flora === 'leaf')    return drawLeafPlant(x, y, o, B);
    if (B.flora === 'crystal') return drawCrystalSpire(x, y, o, B);
    if (B.flora === 'palm')    return drawPalm(x, y, o, B);
    var look = lookOf(o, B.trees, 'pine');
    if (look !== 'pine' && look !== 'charred') return drawLookTree(x, y, o, B, bare, look);
    /* A pine the fire went through (Ashfall, Emberflow): still standing,
       its whole crown, but black, ash lying on it where snow would, and
       the tips of its lowest branches still glowing. Drawn as the pine, so
       it fills its footprint as the pine does. */
    var charred = look === 'charred';
    if (charred) B = { tree: '#2b2522', treeDark: '#151110', trunk: '#120e0c', cap: B.cap || '#cfc6be',
                       snowyTrees: 0.75, ember: B.ember || 0 };
    var r = o.r, k, a, rad, ri;
    var tsh = r * (formOf(o, 3) === 1 ? 2.3 : formOf(o, 3) === 2 ? 1.2 : 1.9);
    PX.ctx.save();
    PX.ctx.translate(x, y);

    if (!bare || bare === 'shadow') castShadow(r, tsh, 'rgba(66,104,144,.24)');

    PX.ctx.rotate(o.rot);
    /* No two trees alike. Turning one round did nothing you could see —
       a ring of branches looks the same from every side, and the light and
       the snow are fixed to the sun — so each tree draws its own: how many
       branches, how far each one reaches, how big each tier is, which way
       it leans and how far, a darker or a yellower green, and how much
       snow it is carrying. From a seed of its own, so the same tree is
       the same every time you pass it. Its footprint never changes. */
    var seed = o.rot * 7.13 + (o.d || 0) * 0.0173 + (o.x || 0) * 0.031;
    function rs(i) { var v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); }
    var leanA = rs(2) * 6.2832, leanR = r * (0.04 + rs(3) * 0.13);
    var tone = rs(4), snowK = 0.7 + rs(5) * 0.6;
    function lean(ri, n) {                             // how far up the tree this tier is, pushed over
      var f = n > 1 ? ri / (n - 1) : 0;
      return [Math.cos(leanA) * leanR * f, Math.sin(leanA) * leanR * f];
    }
    /* A tier is a ring of fir branches seen end-on from above: each a
       pointed spray with full curved sides, the tips of one tier falling
       between those of the tier under it. */
    var LOBES = 8 + Math.floor(rs(1) * 4);
    function tipOf(k) { return 0.97 + rs(20 + k) * 0.17; }
    function ring(scale, spin, pinch) {
      rad = r * scale;
      var vIn = rad * (0.42 + pinch * 0.42), n = LOBES, span = 6.2832 / n, jag = rad * 0.05;
      /* each side of a spray is ragged with needles: points along the
         curve from the notch to the tip, pushed in and out in turn */
      function side(a0, am, tip, dir) {
        for (var q = 1; q <= 6; q++) {
          var u = q / 6;
          var ang = dir > 0 ? a0 + (am - a0) * Math.pow(u, 0.7) : am + (a0 - am) * (1 - Math.pow(1 - u, 1.4));
          var rr = dir > 0 ? vIn + (tip - vIn) * u : tip + (vIn - tip) * u;
          var bulge = Math.sin(Math.PI * u) * rad * 0.1;
          var out = (q % 2 ? 1 : -0.6) * jag * Math.sin(Math.PI * u);
          PX.ctx.lineTo(Math.cos(ang) * (rr + bulge + out), Math.sin(ang) * (rr + bulge + out));
        }
      }
      PX.ctx.beginPath();
      PX.ctx.moveTo(Math.cos(spin) * vIn, Math.sin(spin) * vIn);
      for (k = 0; k < n; k++) {
        var a0 = spin + k * span, am = a0 + span / 2, a1 = a0 + span;
        var tip = rad * tipOf(k);
        side(a0, am, tip, 1);
        side(a1, am, tip, -1);
      }
      PX.ctx.closePath();
    }
    function needles(scale, spin, col) {               // the rib down each branch
      PX.ctx.strokeStyle = col; PX.ctx.lineWidth = Math.max(0.7, r * 0.03); PX.ctx.lineCap = 'round';
      PX.ctx.beginPath();
      for (k = 0; k < LOBES; k++) {
        var am = spin + (k + 0.5) / LOBES * 6.2832;
        PX.ctx.moveTo(Math.cos(am) * r * scale * 0.45, Math.sin(am) * r * scale * 0.45);
        PX.ctx.lineTo(Math.cos(am) * r * scale * 0.92, Math.sin(am) * r * scale * 0.92);
      }
      PX.ctx.stroke();
    }
    /* 0 a full spruce, 1 a narrow spire, 2 an old one with the crown
       mostly gone. Same radius in every case, so nothing about the hill
       changes except what it looks like. */
    var form = formOf(o, 3);
    var tiers = form === 1
      ? [[0.86, 0.00, 0.62, B.treeDark],
         [0.62, 0.42, 0.64, B.tree],
         [0.40, 0.84, 0.66, B.tree],
         [0.20, 1.26, 0.68, B.tree]]
      : form === 2
      ? [[1.00, 0.00, 0.88, B.treeDark],
         [0.58, 0.50, 0.90, B.tree]]
      : [[1.00, 0.00, 0.76, B.treeDark],
         [0.76, 0.36, 0.78, B.tree],
         [0.52, 0.72, 0.80, B.tree],
         [0.30, 1.08, 0.82, B.tree]];
    for (ri = 1; ri < tiers.length; ri++)            // the upper tiers each a little bigger or smaller
      tiers[ri] = [tiers[ri][0] * (0.9 + rs(40 + ri) * 0.18), tiers[ri][1] + rs(50 + ri) * 0.6, tiers[ri][2], tiers[ri][3]];
    var NT = tiers.length;
    for (ri = 0; ri < NT; ri++) {
      var lo = lean(ri, NT);
      PX.ctx.save();
      PX.ctx.rotate(-o.rot); PX.ctx.translate(lo[0], lo[1]); PX.ctx.rotate(o.rot);
      if (ri > 0) {                                  // the tier above throws its shadow on this one
        PX.ctx.save();
        PX.ctx.rotate(-o.rot); PX.ctx.translate(r * 0.07, r * 0.1); PX.ctx.rotate(o.rot);
        ring(tiers[ri][0] * 1.04, tiers[ri][1], tiers[ri][2]);
        PX.ctx.fillStyle = 'rgba(6,30,24,.32)'; PX.ctx.fill();
        PX.ctx.restore();
      }
      ring(tiers[ri][0], tiers[ri][1], tiers[ri][2]);
      PX.ctx.fillStyle = tiers[ri][3];
      PX.ctx.fill();
      if (ri > 0) {                                  // each tier steps into the light
        PX.ctx.globalAlpha = 0.10 * ri;
        PX.ctx.fillStyle = '#ffffff'; PX.ctx.fill();
        PX.ctx.globalAlpha = 1;
      }
      if (tone < 0.34 || tone > 0.66) {              // this one's own green
        PX.ctx.fillStyle = tone < 0.34 ? 'rgba(0,26,16,.16)' : 'rgba(214,236,150,.13)';
        PX.ctx.fill();
      }
      needles(tiers[ri][0], tiers[ri][1], 'rgba(0,30,20,.2)');
      PX.ctx.restore();
    }
    if (charred && (B.ember || 0) > 0.05) {            // embers at the tips of the lowest branches
      var eS = 6.2832 / LOBES;
      PX.ctx.fillStyle = 'rgba(255,96,24,.35)';
      PX.ctx.beginPath();
      for (k = 0; k < LOBES; k++) if (rs(70 + k) < 0.55) {
        var eA = tiers[0][1] + (k + 0.5) * eS, eR = r * tiers[0][0] * tipOf(k) * 0.9;
        PX.ctx.moveTo(Math.cos(eA) * eR + r * 0.09, Math.sin(eA) * eR); PX.ctx.arc(Math.cos(eA) * eR, Math.sin(eA) * eR, r * 0.09, 0, 6.2832);
      }
      PX.ctx.fill();
      PX.ctx.fillStyle = '#ffb04a';
      PX.ctx.beginPath();
      for (k = 0; k < LOBES; k++) if (rs(70 + k) < 0.55) {
        var eA2 = tiers[0][1] + (k + 0.5) * eS, eR2 = r * tiers[0][0] * tipOf(k) * 0.9;
        PX.ctx.moveTo(Math.cos(eA2) * eR2 + r * 0.035, Math.sin(eA2) * eR2); PX.ctx.arc(Math.cos(eA2) * eR2, Math.sin(eA2) * eR2, r * 0.035, 0, 6.2832);
      }
      PX.ctx.fill();
    }
    PX.ctx.rotate(-o.rot);                              // light comes from one place

    /* Snow on the branches that face the sun: the outer part of each
       sunward spray, thicker the more squarely it faces the light (and the
       deeper the winter), none on the far side. */
    var load = B.snowyTrees || 0;
    PX.ctx.fillStyle = B.cap || '#ffffff';
    for (ri = 0; ri < tiers.length; ri++) {
      var trad = r * tiers[ri][0], span = 6.2832 / LOBES, lo2 = lean(ri, NT);
      PX.ctx.save(); PX.ctx.translate(lo2[0], lo2[1]);
      for (k = 0; k < LOBES; k++) {
        var am = tiers[ri][1] + o.rot + (k + 0.5) * span;
        /* The snow turns with the tree: asked for, every tree visibly
           turned its own way — fifteen degrees, thirty, ninety — and with
           the snow fixed to the sun no turn could be seen. The shadow on
           the ice still falls away from the sun. */
        var face = Math.cos(am - (-2.3 + o.rot));
        if (face < 0.15) continue;
        var from = 1 - Math.min(0.75, (0.28 + 0.3 * load) * face * snowK);
        var tip = trad * tipOf(k);
        PX.ctx.globalAlpha = Math.min(1, (0.55 + 0.4 * face + 0.3 * load) * (0.8 + 0.2 * snowK));
        PX.ctx.beginPath();
        PX.ctx.moveTo(Math.cos(am - span * 0.3) * trad * from * 0.95, Math.sin(am - span * 0.3) * trad * from * 0.95);
        PX.ctx.quadraticCurveTo(Math.cos(am - span * 0.2) * trad * 0.94, Math.sin(am - span * 0.2) * trad * 0.94,
                             Math.cos(am) * tip * 0.99, Math.sin(am) * tip * 0.99);
        PX.ctx.quadraticCurveTo(Math.cos(am + span * 0.12) * trad * 0.9, Math.sin(am + span * 0.12) * trad * 0.9,
                             Math.cos(am + span * 0.16) * trad * from, Math.sin(am + span * 0.16) * trad * from);
        PX.ctx.quadraticCurveTo(Math.cos(am - span * 0.05) * trad * (from + 0.06), Math.sin(am - span * 0.05) * trad * (from + 0.06),
                             Math.cos(am - span * 0.3) * trad * from * 0.95, Math.sin(am - span * 0.3) * trad * from * 0.95);
        PX.ctx.fill();
      }
      PX.ctx.restore();
    }
    PX.ctx.globalAlpha = 1;
    if (load > 0.02) {                               // and a cap right on the crown
      var top = lean(NT - 1, NT);
      PX.ctx.globalAlpha = 0.6 * load;
      PX.ctx.fillStyle = B.cap || '#ffffff';
      PX.ctx.beginPath();
      PX.ctx.ellipse(top[0] - r * 0.04, top[1] - r * 0.08, r * 0.3, r * 0.26, 0, 0, 6.2832);
      PX.ctx.fill();
    }
    PX.ctx.globalAlpha = 1;
    PX.ctx.restore();
  }

  /* ---- trees that are not pine (1.3.10) ---- */
  function treeShadow(o, look) {
    var r = o.r;
    if (look === 'buoy') return harbourShadow(o, look);
    return look === 'bush' ? r * 0.9 : look === 'ghost' ? r * 1.6 : look === 'cherry' ? r * 1.5 : r * 1.9;
  }
  function drawLookTree(x, y, o, B, bare, look) {
    if (look === 'ghost') return drawSnowGhost(x, y, o, B, bare);
    if (look === 'bush') return drawBush(x, y, o, B, bare);
    if (look === 'cherry') return drawCherry(x, y, o, B, bare);
    if (look === 'buoy') return drawBuoy(x, y, o, B, bare);
    return drawBareTree(x, y, o, B, bare, look);
  }

  /* Bare in winter, seen from above: limbs forking out from the trunk to
     a haze of twigs. A birch's limbs are white with black marks and its
     twigs dark; a rowan's are grey, with its red fruit still at the tips
     (Hollyfrost). Snow along the top of every limb. */
  function drawBareTree(x, y, o, B, bare, look) {
    var r = o.r, R = ownRand(o, 11), k, idx = 0, rowan = look === 'rowan';
    PX.ctx.save(); PX.ctx.translate(x, y);
    if (!bare || bare === 'shadow') castShadow(r, r * 1.9, 'rgba(66,104,144,.2)');
    PX.ctx.rotate(o.rot);
    var twig = rowan ? rgbaMix(B.trunk, '#3a3438', 0.35, 1) : rgbaMix(B.trunk, '#4a3a44', 0.45, 1);
    var bark = rowan ? rgbaMix(B.trunk, '#8a8a8a', 0.45, 1) : '#efebe2';
    var segs = [[], [], [], [], []], tips = [];
    function limb(x0, y0, ang, len, dep) {
      var bend = (R(idx++) - 0.5) * 0.5;
      var x1 = x0 + Math.cos(ang + bend) * len, y1 = y0 + Math.sin(ang + bend) * len;
      segs[4 - dep].push([x0, y0, x1, y1]);
      if (dep <= 0) { tips.push([x1, y1]); return; }
      /* a birch or a rowan forks in two, a little unevenly; a fork can
         fail, so the crown is ragged */
      var spread = 0.34 + R(idx++) * 0.26, lop = R(idx++);
      limb(x1, y1, ang + bend - spread, len * (0.6 + R(idx++) * 0.12), dep - 1);
      if (lop > 0.12 || dep > 2) limb(x1, y1, ang + bend + spread, len * (0.6 + R(idx++) * 0.12), dep - 1);
    }
    var WID = [r * 0.12, r * 0.075, r * 0.05, r * 0.032, r * 0.02];
    var NL = 6 + Math.floor(R(0) * 3);
    for (k = 0; k < NL; k++)
      limb(0, 0, (k + R(100 + k) * 0.7) / NL * 6.2832, r * (0.27 + R(110 + k) * 0.08), 4);
    /* the twigs too fine to draw one by one: a haze round every tip, one
       fill, so the crown has the ragged edge a bare tree has */
    PX.ctx.fillStyle = colA(twig, 0.3);
    PX.ctx.beginPath();
    for (k = 0; k < tips.length; k++) { PX.ctx.moveTo(tips[k][0] + r * 0.17, tips[k][1]); PX.ctx.arc(tips[k][0] * 0.92, tips[k][1] * 0.92, r * 0.17, 0, 6.2832); }
    PX.ctx.moveTo(r * 0.6, 0); PX.ctx.arc(0, 0, r * 0.6, 0, 6.2832);
    PX.ctx.fill();
    var sa = SUN_A - o.rot, sx = Math.cos(sa), sy = Math.sin(sa);
    PX.ctx.lineCap = 'round';
    function stroke(list, col, w, dx, dy) {
      if (!list.length) return;
      PX.ctx.strokeStyle = col; PX.ctx.lineWidth = w;
      PX.ctx.beginPath();
      for (var m = 0; m < list.length; m++) { PX.ctx.moveTo(list[m][0] + dx, list[m][1] + dy); PX.ctx.lineTo(list[m][2] + dx, list[m][3] + dy); }
      PX.ctx.stroke();
    }
    for (k = 4; k >= 0; k--) {
      var col = k === 0 ? bark : (k === 1 && !rowan) ? rgbaMix('#efebe2', twig, 0.5, 1) : twig;
      if (k === 0) stroke(segs[0], 'rgba(40,36,40,.5)', WID[0] * 1.3, 0, 0);   // its edge against the snow
      stroke(segs[k], col, WID[k], 0, 0);
    }
    if (!rowan) {                            // the black marks on the birch's white
      PX.ctx.strokeStyle = 'rgba(30,28,30,.75)'; PX.ctx.lineWidth = WID[0] * 0.9; PX.ctx.lineCap = 'butt';
      PX.ctx.beginPath();
      for (k = 0; k < segs[0].length; k++) {
        var s0 = segs[0][k];
        for (var m = 1; m <= 2; m++) {
          var f = 0.25 + m * 0.25 + R(200 + k * 3 + m) * 0.1, mx = s0[0] + (s0[2] - s0[0]) * f, my = s0[1] + (s0[3] - s0[1]) * f;
          var dl = Math.hypot(s0[2] - s0[0], s0[3] - s0[1]) || 1, ux = (s0[2] - s0[0]) / dl, uy = (s0[3] - s0[1]) / dl;
          PX.ctx.moveTo(mx - ux * r * 0.03, my - uy * r * 0.03); PX.ctx.lineTo(mx + ux * r * 0.03, my + uy * r * 0.03);
        }
      }
      PX.ctx.stroke(); PX.ctx.lineCap = 'round';
    }
    /* snow (or ash) along the top of each limb */
    var snowC = B.cap || '#ffffff', sk = 0.5 + 0.45 * Math.min(1, B.snowyTrees || 0.4);
    for (k = 1; k < 4; k++) stroke(segs[k], colA(snowC, sk), WID[k] * 0.5, sx * WID[k] * 0.42, sy * WID[k] * 0.42);
    if (rowan) {                                       // the fruit, in clusters at the tips
      PX.ctx.fillStyle = '#c8261e';
      PX.ctx.beginPath();
      for (k = 0; k < tips.length; k++) {
        if (R(300 + k) > 0.34) continue;
        for (var b = 0; b < 4; b++) {
          var bx = tips[k][0] + (R(400 + k * 4 + b) - 0.5) * r * 0.16, by = tips[k][1] + (R(500 + k * 4 + b) - 0.5) * r * 0.16;
          PX.ctx.moveTo(bx + r * 0.055, by); PX.ctx.arc(bx, by, r * 0.055, 0, 6.2832);
        }
      }
      PX.ctx.fill();
      PX.ctx.fillStyle = 'rgba(255,220,200,.7)';
      PX.ctx.beginPath();
      for (k = 0; k < tips.length; k++) {
        if (R(300 + k) > 0.34) continue;
        for (b = 0; b < 4; b++) {
          var hx = tips[k][0] + (R(400 + k * 4 + b) - 0.5) * r * 0.16 + sx * r * 0.022, hy = tips[k][1] + (R(500 + k * 4 + b) - 0.5) * r * 0.16 + sy * r * 0.022;
          PX.ctx.moveTo(hx + r * 0.018, hy); PX.ctx.arc(hx, hy, r * 0.018, 0, 6.2832);
        }
      }
      PX.ctx.fill();
    }
    PX.ctx.fillStyle = bark;                              // where the limbs meet, on top of the trunk
    PX.ctx.beginPath(); PX.ctx.ellipse(0, 0, r * 0.1, r * 0.08, R(5) * 3, 0, 6.2832); PX.ctx.fill();
    PX.ctx.restore();
  }

  /* A fir the snow has swallowed (Arctic Shelf, Midwinter, Everwinter): a
     mound of white lumps, each with its blue shade away from the sun, a
     few branch tips of green still showing at its edge. */
  function drawSnowGhost(x, y, o, B, bare) {
    var r = o.r, R = ownRand(o, 13), k, N = 8;
    PX.ctx.save(); PX.ctx.translate(x, y);
    if (!bare || bare === 'shadow') castShadow(r, r * 1.6, 'rgba(56,92,140,.3)');
    PX.ctx.rotate(o.rot);
    var snow = B.cap || '#ffffff', shadeC = rgbaMix(snow, '#5f84b4', 0.4, 1), deepC = rgbaMix(B.treeDark, '#2c4a6e', 0.3, 1);
    var sa = SUN_A - o.rot, sx = Math.cos(sa), sy = Math.sin(sa);
    var L = [];
    for (k = 0; k < N; k++) {
      var a = (k + R(k) * 0.4) / N * 6.2832, d = r * (0.5 + R(k + 10) * 0.1);
      L.push([Math.cos(a) * d, Math.sin(a) * d, r * (0.3 + R(k + 20) * 0.1)]);
    }
    for (k = 0; k < 3; k++) {
      var ia = R(40 + k) * 6.2832;
      L.push([Math.cos(ia) * r * 0.25, Math.sin(ia) * r * 0.25, r * (0.4 + R(43 + k) * 0.06)]);
    }
    L.push([0, 0, r * 0.42]);                          // the top, highest, last
    /* green tips showing between the outer lumps */
    PX.ctx.fillStyle = B.treeDark;
    for (k = 0; k < N; k++) {
      if (R(60 + k) < 0.3) continue;
      var ga = (k + 0.5 + R(k) * 0.2) / N * 6.2832, gr = r * (0.98 + R(70 + k) * 0.1);
      PX.ctx.beginPath();
      PX.ctx.moveTo(Math.cos(ga) * gr, Math.sin(ga) * gr);
      PX.ctx.lineTo(Math.cos(ga - 0.2) * r * 0.62, Math.sin(ga - 0.2) * r * 0.62);
      PX.ctx.lineTo(Math.cos(ga + 0.2) * r * 0.62, Math.sin(ga + 0.2) * r * 0.62);
      PX.ctx.closePath(); PX.ctx.fill();
    }
    PX.ctx.beginPath();
    for (k = 0; k < L.length; k++) { PX.ctx.moveTo(L[k][0] + L[k][2], L[k][1]); PX.ctx.arc(L[k][0], L[k][1], L[k][2], 0, 6.2832); }
    PX.ctx.strokeStyle = 'rgba(50,80,124,.42)'; PX.ctx.lineWidth = 3; PX.ctx.stroke();
    PX.ctx.fillStyle = deepC; PX.ctx.fill();
    for (k = 0; k < L.length; k++) {
      var l = L[k];
      PX.ctx.fillStyle = shadeC;
      PX.ctx.beginPath(); PX.ctx.arc(l[0], l[1], l[2] * 0.97, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = snow;
      PX.ctx.beginPath(); PX.ctx.arc(l[0] + sx * l[2] * 0.2, l[1] + sy * l[2] * 0.2, l[2] * 0.78, 0, 6.2832); PX.ctx.fill();
    }
    PX.ctx.fillStyle = 'rgba(255,255,255,.9)';            // rime catching the light
    PX.ctx.beginPath();
    for (k = 0; k < L.length; k++) {
      var gx = L[k][0] + sx * L[k][2] * 0.45, gy = L[k][1] + sy * L[k][2] * 0.45;
      PX.ctx.moveTo(gx + r * 0.035, gy); PX.ctx.arc(gx, gy, r * 0.035, 0, 6.2832);
    }
    PX.ctx.fill();
    PX.ctx.restore();
  }

  /* Dwarf mountain pine (Rocky Pass, Glacier, the Pine Forest's edges): a
     low spreading clump, a few round mats of needles pressed together by
     the wind, snow on their sunward sides. */
  function drawBush(x, y, o, B, bare) {
    var r = o.r, R = ownRand(o, 17), k, q, N = 4 + Math.floor(R(0) * 2);
    PX.ctx.save(); PX.ctx.translate(x, y);
    if (!bare || bare === 'shadow') castShadow(r, r * 0.9, 'rgba(66,104,144,.26)');
    PX.ctx.rotate(o.rot);
    var sa = SUN_A - o.rot, sx = Math.cos(sa), sy = Math.sin(sa);
    var C = [];
    for (k = 0; k < N; k++) {
      var a = (k + R(k) * 0.5) / N * 6.2832, d = r * (0.44 + R(k + 5) * 0.1);
      C.push([Math.cos(a) * d, Math.sin(a) * d, r * (0.4 + R(k + 9) * 0.12)]);
    }
    C.push([(R(20) - 0.5) * r * 0.15, (R(21) - 0.5) * r * 0.15, r * 0.48]);
    function tuft(c) {
      PX.ctx.beginPath();
      for (q = 0; q < 18; q++) {
        var ta = q / 18 * 6.2832, tr = c[2] * (q % 2 ? 0.86 : 1.02);
        if (q) PX.ctx.lineTo(c[0] + Math.cos(ta) * tr, c[1] + Math.sin(ta) * tr);
        else PX.ctx.moveTo(c[0] + tr, c[1]);
      }
      PX.ctx.closePath();
    }
    for (k = 0; k < C.length; k++) { tuft(C[k]); PX.ctx.strokeStyle = 'rgba(8,36,26,.4)'; PX.ctx.lineWidth = 3; PX.ctx.stroke(); }
    var load = Math.max(0.3, B.snowyTrees || 0);
    for (k = 0; k < C.length; k++) {
      var c = C[k];
      tuft(c); PX.ctx.fillStyle = B.treeDark; PX.ctx.fill();
      PX.ctx.save(); PX.ctx.clip();
      PX.ctx.fillStyle = B.tree;
      PX.ctx.beginPath(); PX.ctx.arc(c[0] + sx * c[2] * 0.3, c[1] + sy * c[2] * 0.3, c[2] * 0.8, 0, 6.2832); PX.ctx.fill();
      PX.ctx.strokeStyle = 'rgba(0,30,20,.28)'; PX.ctx.lineWidth = Math.max(0.7, r * 0.025);   // the needles, raying out
      PX.ctx.beginPath();
      for (q = 0; q < 10; q++) {
        var na = q / 10 * 6.2832 + k;
        PX.ctx.moveTo(c[0] + Math.cos(na) * c[2] * 0.25, c[1] + Math.sin(na) * c[2] * 0.25);
        PX.ctx.lineTo(c[0] + Math.cos(na) * c[2] * 0.9, c[1] + Math.sin(na) * c[2] * 0.9);
      }
      PX.ctx.stroke();
      PX.ctx.fillStyle = colA(B.cap || '#ffffff', Math.min(1, 0.45 + load * 0.5));
      PX.ctx.beginPath(); PX.ctx.arc(c[0] + sx * c[2] * 0.75, c[1] + sy * c[2] * 0.75, c[2] * (0.4 + load * 0.2), 0, 6.2832); PX.ctx.fill();
      PX.ctx.restore();
    }
    PX.ctx.restore();
  }

  /* A cherry in flower (the Sakura Garden): a round crown of blossom in
     clusters, dark limbs showing between them, petals fallen on the snow
     round it. */
  function drawCherry(x, y, o, B, bare) {
    var r = o.r, R = ownRand(o, 19), k, q;
    PX.ctx.save(); PX.ctx.translate(x, y);
    if (!bare || bare === 'shadow') castShadow(r, r * 1.5, 'rgba(110,80,120,.22)');
    PX.ctx.rotate(o.rot);
    var sa = SUN_A - o.rot, sx = Math.cos(sa), sy = Math.sin(sa);
    PX.ctx.fillStyle = colA(B.tree, 0.75);               // petals on the snow
    PX.ctx.beginPath();
    for (k = 0; k < 14; k++) {
      var pa = R(k) * 6.2832, pd = r * (1.0 + R(k + 20) * 0.3);
      PX.ctx.moveTo(Math.cos(pa) * pd + r * 0.04, Math.sin(pa) * pd);
      PX.ctx.ellipse(Math.cos(pa) * pd, Math.sin(pa) * pd, r * 0.04, r * 0.025, pa, 0, 6.2832);
    }
    PX.ctx.fill();
    PX.ctx.strokeStyle = B.trunk; PX.ctx.lineCap = 'round';  // the limbs
    PX.ctx.lineWidth = r * 0.09;
    PX.ctx.beginPath();
    for (k = 0; k < 5; k++) { var la = (k + R(k + 40) * 0.5) / 5 * 6.2832; PX.ctx.moveTo(0, 0); PX.ctx.lineTo(Math.cos(la) * r * 0.75, Math.sin(la) * r * 0.75); }
    PX.ctx.stroke();
    var CL = [], N = 7, gap = R(69) < 0.6 ? Math.floor(R(70) * N) : -1;
    for (k = 0; k < N; k++) {
      var ca = (k + R(k + 50) * 0.5) / N * 6.2832, cd = r * (0.56 + R(k + 60) * 0.1);
      if (k === gap) continue;                         // a gap, the limbs showing through
      CL.push([Math.cos(ca) * cd, Math.sin(ca) * cd, r * (0.3 + R(k + 80) * 0.08)]);
    }
    CL.push([0, 0, r * 0.42]);
    function puff(c, grow) {                           // a cluster: small rounds of blossom
      PX.ctx.beginPath();
      for (q = 0; q < 6; q++) {
        var qa = q / 6 * 6.2832 + c[0], qx = c[0] + Math.cos(qa) * c[2] * 0.55, qy = c[1] + Math.sin(qa) * c[2] * 0.55;
        PX.ctx.moveTo(qx + c[2] * 0.5 * grow, qy); PX.ctx.arc(qx, qy, c[2] * 0.5 * grow, 0, 6.2832);
      }
      PX.ctx.moveTo(c[0] + c[2] * 0.6 * grow, c[1]); PX.ctx.arc(c[0], c[1], c[2] * 0.6 * grow, 0, 6.2832);
    }
    for (k = 0; k < CL.length; k++) { puff(CL[k], 1.06); PX.ctx.fillStyle = 'rgba(110,40,70,.3)'; PX.ctx.fill(); }
    for (k = 0; k < CL.length; k++) {
      var c = CL[k];
      puff(c, 1); PX.ctx.fillStyle = B.treeDark; PX.ctx.fill();
      PX.ctx.save(); PX.ctx.clip();
      PX.ctx.fillStyle = B.tree;
      PX.ctx.beginPath(); PX.ctx.arc(c[0] + sx * c[2] * 0.3, c[1] + sy * c[2] * 0.3, c[2] * 0.95, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = 'rgba(255,240,246,.6)';
      PX.ctx.beginPath(); PX.ctx.arc(c[0] + sx * c[2] * 0.6, c[1] + sy * c[2] * 0.6, c[2] * 0.5, 0, 6.2832); PX.ctx.fill();
      PX.ctx.restore();
    }
    PX.ctx.fillStyle = 'rgba(255,255,255,.85)';           // single flowers catching the light
    PX.ctx.beginPath();
    for (k = 0; k < 18; k++) {
      var fa = R(100 + k) * 6.2832, fd = r * Math.sqrt(R(120 + k)) * 0.85;
      var fx = Math.cos(fa) * fd, fy = Math.sin(fa) * fd;
      PX.ctx.moveTo(fx + r * 0.03, fy); PX.ctx.arc(fx, fy, r * 0.03, 0, 6.2832);
    }
    PX.ctx.fill();
    PX.ctx.restore();
  }

  /* A split clean through the ice. Drawn as a hole rather than a stripe:
     the walls catch the light, the depth does not. */
  function drawCrevasse(y, o, B) {
    var top = scrY(o.d + o.span), bot = y;
    var cTop = chuteAt(o.d + o.span) - chuteHere();
    var cBot = chuteAt(o.d) - chuteHere();
    var lTop = PX.VIEW_W / 2 + cTop - CHUTE - 30, rTop = PX.VIEW_W / 2 + cTop + CHUTE + 30;
    var lBot = PX.VIEW_W / 2 + cBot - CHUTE - 30, rBot = PX.VIEW_W / 2 + cBot + CHUTE + 30;
    var rimT = function (xx) { return rimAt(xx, top, lTop, rTop, 7, 0.6); },
        rimB = function (xx) { return rimAt(xx, bot, lBot, rBot, 7, 2.3); };
    /* on the hill, low-poly (lowpoly.js): each part in its place below, the old drawing kept off it */
    var G3 = LP && PX.HILL ? { top: top, bot: bot, wTop: top + (bot - top) * 0.46, lTop: lTop, rTop: rTop, lBot: lBot, rBot: rBot,
      rimT: rimT, rimB: rimB, t: PX.W.t, o: o, W: PX.VIEW_W,
      span: o.bw ? { x: scrX(o.bx), h: o.bw / 2, k: SPAN_BOW, mid: (top + bot) / 2, dy: (bot - top) * 0.2 } : null } : null;
    var low = !!(G3 && LP.crevasse(null, 'on', G3));
    /* What stands still in it is painted once into two pictures that slide with the hill, as a
       bridge's roof is: under the water (its far wall) and over it (the cornice, its icicles, the
       near lip, the span's sides). Painted fresh every frame, cut to the hole, it took the OPPO
       from 54 to 23 fps with one on the screen (24 Dec 2026). Its shape is fixed to the hill: the
       whole of it moves with the run's middle (ax) and its near lip (ay). */
    var ax = PX.VIEW_W / 2 - chuteHere(), ay = bot;
    var px0 = Math.min(lTop, lBot) - 24 - ax, px1 = Math.max(rTop, rBot) + 24 - ax;
    function holePath() {
      PX.ctx.beginPath();
      PX.ctx.moveTo(lTop, top);
      edge(top, lTop, rTop, 7, 0.6);
      PX.ctx.lineTo(rBot, bot);
      for (var i = 16; i >= 0; i--) {
        var t = i / 16, xx = lBot + (rBot - lBot) * t;
        PX.ctx.lineTo(xx, bot + Math.sin(t * 9 + 2.3) * 7 + Math.sin(t * 23) * 2.8);
      }
      PX.ctx.closePath();
    }
    function spanCut() {
      PX.ctx.beginPath(); PX.ctx.rect(-PX.VIEW_W - 50, top - 400, 3 * PX.VIEW_W + 100, bot - top + 800);
      spanPath(o, top, bot, rimT, rimB, 20);
      PX.ctx.clip('evenodd');
    }
    /* in the order they were drawn on the hill, so a picture is the same as painting it there:
       under the swell, the hole's dark fill, its far wall and the water's own colour; over it,
       the shade and the breath off the water (clipped to the hole) and then the lips */
    function paintUnder() {
      PX.ctx.save(); if (o.bw) spanCut();
      holePath(); PX.ctx.fillStyle = holeFill(); PX.ctx.fill();
      holePath(); PX.ctx.clip(); LP.crevasse(PX.ctx, 'wall', G3);
      PX.ctx.fillStyle = waterFill(); PX.ctx.fillRect(0, G3.wTop, PX.VIEW_W, bot - G3.wTop);
      PX.ctx.restore();
    }
    function paintOver() {
      PX.ctx.save(); if (o.bw) spanCut();
      PX.ctx.save(); holePath(); PX.ctx.clip(); LP.crevasse(PX.ctx, 'shade', G3); mistOver(G3.wTop); PX.ctx.restore();
      LP.crevasse(PX.ctx, 'lips', G3);
      PX.ctx.restore();
      if (o.bw) LP.crevasse(PX.ctx, 'span', G3);
    }
    var U0 = top - 14, U1 = bot + 12, O0 = top - 30, O1 = bot + 14;
    function pic(kind, y0, y1, paint) {
      /* each picture on its own holder: one thing keeps one picture (pictureOf's keep), so the two
         on the crevasse itself pushed each other out and were both made again every frame */
      var H = o._crv || (o._crv = { U: {}, O: {} });
      return drawPictured(H[kind], ax, ay, CRV_B, function () { return 'crv' + kind + '|' + PX.drawK; }, function () {
        return spriteOf(px0, y0 - ay, px1, y1 - ay, function (cx, cy) { PX.ctx.save(); PX.ctx.translate(cx - ax, cy - ay); paint(); PX.ctx.restore(); });
      });
    }
    if (PX.PREP) {                                    // just above the screen (prepAhead): its pictures made, nothing drawn
      if (low) { pic('U', U0, U1, paintUnder); pic('O', O0, O1, paintOver); }
      return;
    }
    /* A span of ice (1.3.5): the hole is not painted there at all, so what
       shows is the run itself, its own colour and its streaks, joined from
       lip to lip (the owner's picture); only the rim round each end of the
       hole is drawn, after. */
    if (o.bw) {
      PX.ctx.save();
      PX.ctx.beginPath(); PX.ctx.rect(-50, -50, PX.VIEW_W + 100, PX.VIEW_H + 100);
      spanPath(o, top, bot, rimT, rimB, 20);
      PX.ctx.clip('evenodd');
    }

    function edge(yy, xa, xb, amp, phase) {          // a broken, icy lip
      var n = 16, i;
      for (i = 0; i <= n; i++) {
        var t = i / n, xx = xa + (xb - xa) * t;
        PX.ctx.lineTo(xx, yy + Math.sin(t * 9 + phase) * amp + Math.sin(t * 23) * amp * 0.4);
      }
    }
    function holeFill() {
      var g = PX.ctx.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, '#12354f'); g.addColorStop(0.45, '#06131f'); g.addColorStop(1, '#0d2841');
      return g;
    }
    function waterFill() {
      var wt = top + (bot - top) * 0.46, wg = PX.ctx.createLinearGradient(0, wt, 0, bot);
      wg.addColorStop(0, 'rgba(6,26,48,.75)');
      wg.addColorStop(1, 'rgba(14,52,86,.9)');
      return wg;
    }
    function mistOver(wt) {
      var mist = PX.ctx.createLinearGradient(0, wt - 26, 0, wt + 6);
      mist.addColorStop(0, 'rgba(226,244,255,0)');     // breath coming off the water
      mist.addColorStop(1, 'rgba(216,238,252,.22)');
      PX.ctx.fillStyle = mist;
      PX.ctx.fillRect(0, wt - 26, PX.VIEW_W, 32);
    }
    if (low) { if (!pic('U', U0, U1, paintUnder)) paintUnder(); }
    else { holePath(); PX.ctx.fillStyle = holeFill(); PX.ctx.fill(); }
    holePath();
    PX.ctx.save(); PX.ctx.clip();
    if (!low) {
    PX.ctx.fillStyle = 'rgba(120,200,240,.3)';          // ice walls, lit near the lip
    PX.ctx.beginPath(); PX.ctx.rect(0, top, PX.VIEW_W, 16); PX.ctx.fill();
    PX.ctx.fillStyle = 'rgba(90,170,215,.2)';
    PX.ctx.beginPath(); PX.ctx.rect(0, bot - 13, PX.VIEW_W, 13); PX.ctx.fill();

    /* Layers in the wall: a glacier is laid down season by season and the
       cut through it shows the years. */
    PX.ctx.fillStyle = 'rgba(150,215,250,.07)';
    for (var ly = 1; ly < 5; ly++)
      PX.ctx.fillRect(0, top + (bot - top) * ly / 6, PX.VIEW_W, 3);
    }

    /* Meltwater at the bottom of it, moving. The hole used to be an empty
       dark band — there was nothing down there to be afraid of. */
    var wTop = top + (bot - top) * 0.46;
    if (!low) { PX.ctx.fillStyle = waterFill(); PX.ctx.fillRect(0, wTop, PX.VIEW_W, bot - wTop); }   // low-poly: in its picture

    var ph = PX.W.t * 0.035 + (o.d % 211) * 0.03;
    PX.ctx.strokeStyle = 'rgba(150,205,240,.4)'; PX.ctx.lineWidth = 1.6;
    /* only across the hole (it is cut to it), a point every 24 px: the waves are 330 px and more
       long, so the line is off the curve by a tenth of a pixel; the whole width every 12 px cost
       the OPPO 0.9 ms a frame (24 Dec 2026) */
    var wx0 = Math.floor((Math.min(lTop, lBot) - 24) / 24) * 24, wx1 = Math.max(rTop, rBot) + 24;
    for (var wv = 0; wv < 4; wv++) {                 // swell running across it
      var wy = wTop + 6 + wv * (bot - wTop - 10) / 4;
      var amp = 2.4 + wv * 0.7, len = 52 + wv * 17;
      PX.ctx.globalAlpha = 0.5 - wv * 0.07;
      PX.ctx.beginPath();
      for (var wx = wx0; wx <= wx1 + 23; wx += 24)
        PX.ctx.lineTo(wx, wy + Math.sin(wx / len + ph + wv) * amp);
      PX.ctx.stroke();
    }
    PX.ctx.globalAlpha = 1;

    PX.ctx.fillStyle = 'rgba(214,242,255,.7)';          // glints off the swell
    for (var gl = 0; gl < 7; gl++) {
      var gx = ((gl * 137 + PX.W.t * 0.5 + o.d) % (PX.VIEW_W + 60)) - 30;
      var gy = wTop + 10 + ((gl * 53) % Math.max(10, bot - wTop - 16));
      PX.ctx.fillRect(gx, gy + Math.sin(gx / 60 + ph) * 2, 5 + (gl % 3) * 3, 1.6);
    }

    if (!(low && LP.crevasse(PX.ctx, 'floes', G3))) [0, 1, 2].forEach(function (fl) {                // floes turning on the water
      var fx = ((fl * 331 + PX.W.t * 0.22 + o.d * 2) % (PX.VIEW_W + 120)) - 60;
      var fy = wTop + 12 + ((fl * 71) % Math.max(8, bot - wTop - 22));
      var fr2 = 9 + (fl % 3) * 5;
      PX.ctx.save();
      PX.ctx.translate(fx, fy + Math.sin(fx / 70 + ph) * 2.5);
      PX.ctx.rotate(Math.sin(PX.W.t * 0.01 + fl) * 0.3);
      PX.ctx.fillStyle = 'rgba(206,234,250,.85)';
      PX.ctx.beginPath();
      PX.ctx.moveTo(-fr2, 2); PX.ctx.lineTo(-fr2 * 0.4, -3.5); PX.ctx.lineTo(fr2 * 0.5, -2.6);
      PX.ctx.lineTo(fr2, 2.4); PX.ctx.lineTo(0, 4);
      PX.ctx.closePath(); PX.ctx.fill();
      PX.ctx.fillStyle = 'rgba(70,120,160,.35)';
      PX.ctx.fillRect(-fr2, 2.6, fr2 * 2, 1.6);
      PX.ctx.restore();
    });

    if (!low) mistOver(wTop);                         // low-poly: the shade and this in its picture over it
    PX.ctx.restore();

    if (!low) {
      PX.ctx.strokeStyle = '#ffffff'; PX.ctx.lineWidth = 4;  // the broken rim
      PX.ctx.beginPath(); PX.ctx.moveTo(lTop, top); edge(top, lTop, rTop, 7, 0.6); PX.ctx.stroke();
      PX.ctx.beginPath(); PX.ctx.moveTo(lBot, bot); edge(bot, lBot, rBot, 7, 2.3); PX.ctx.stroke();
    }
    if (o.bw) { PX.ctx.restore(); if (!low) drawSpanRims(o, top, bot, rimT, rimB); }
    if (low) { if (!pic('O', top - 30, bot + 14, paintOver)) paintOver(); LP.crevasse(PX.ctx, 'drips', G3); }
  }
  /* where the broken rim runs at x (the same wave as edge() draws) */
  function rimAt(xx, yy, xa, xb, amp, phase) {
    var t = (xx - xa) / (xb - xa);
    return yy + Math.sin(t * 9 + phase) * amp + Math.sin(t * 23) * amp * 0.4;
  }
  /* The two lips joined across the crevasse (1.3.5; on half of them, in
     place of the ramp). */
  /* The span's outline: its sides bowing a little inward from lip to lip,
     carried on straight past the lips by `over`. */
  var SPAN_BOW = 0.84;
  var CRV_B = {};                       // the crevasse's pictures: its colours are its own, not a stretch's
  function spanPath(o, top, bot, rimT, rimB, over) {
    var x = scrX(o.bx), h = o.bw / 2, mid = (top + bot) / 2, dy = (bot - top) * 0.2, k = SPAN_BOW;
    PX.ctx.moveTo(x - h, top - over); PX.ctx.lineTo(x - h, rimT(x - h));
    PX.ctx.bezierCurveTo(x - h * k, mid - dy, x - h * k, mid + dy, x - h, rimB(x - h));
    PX.ctx.lineTo(x - h, bot + over); PX.ctx.lineTo(x + h, bot + over); PX.ctx.lineTo(x + h, rimB(x + h));
    PX.ctx.bezierCurveTo(x + h * k, mid + dy, x + h * k, mid - dy, x + h, rimT(x + h));
    PX.ctx.lineTo(x + h, top - over); PX.ctx.closePath();
  }
  /* the white broken rim, round the end of each hole: from the far lip
     down the span's side to the near */
  function drawSpanRims(o, top, bot, rimT, rimB) {
    var x = scrX(o.bx), h = o.bw / 2, mid = (top + bot) / 2, dy = (bot - top) * 0.2, k = SPAN_BOW;
    PX.ctx.save();
    PX.ctx.strokeStyle = '#ffffff'; PX.ctx.lineWidth = 4; PX.ctx.lineCap = 'round';
    PX.ctx.beginPath(); PX.ctx.moveTo(x - h, rimT(x - h));
    PX.ctx.bezierCurveTo(x - h * k, mid - dy, x - h * k, mid + dy, x - h, rimB(x - h)); PX.ctx.stroke();
    PX.ctx.beginPath(); PX.ctx.moveTo(x + h, rimT(x + h));
    PX.ctx.bezierCurveTo(x + h * k, mid - dy, x + h * k, mid + dy, x + h, rimB(x + h)); PX.ctx.stroke();
    PX.ctx.restore();
  }




  /* The way across: packed snow heaped into a ramp, sitting exactly in the
     row's opening so it is aimed at the same way as every other gap. */
  /* A block of the hill's own ice, shoved up into a ramp. Ice is not a
     smooth moulding: it cleaves into flat planes, it traps bubbles, and it
     is darkest where it is thickest. A single soft gradient with a big
     white highlight over it is exactly what makes a thing look like
     plastic, so there is none of that here.

     The colours are fixed rather than taken from the biome — the rocky
     pass has a sandy snow palette and a sand-coloured ramp read as a dune
     — with only a whisper of the local light washed over the top. */
  /* Three kinds of ramp, after the owner's pictures (12 Nov 2026), one
     for each ramp by where it stands:
       - a swell: a great smooth drift of snow heaped against the lip,
         rounded, lit on the sun's side, blue in its own shade, fading
         into the run at its foot;
       - a kicker: weathered planks of pale wood laid up the slope, ragged
         at the foot where they splay, a beam across the top, snow dusted
         on them;
       - a slab: a dark deck of old boards laid across, worn and gapped,
         with snow lying in the gaps and a beam down each side.
     The planks are the second thing on the hill that somebody built, by
     the owner's choice (GAME_SPEC.md, non-goals). All three are lifted on
     dark stretches if they need it, so a ramp can never be missed.
     Painted once into a picture. */
  var RAMP_KINDS = ['swell', 'kicker', 'slab'];
  function rampKind(o) {
    return o.kind || RAMP_KINDS[Math.floor(hh(Math.round(o.d || 0) + Math.round(o.x || 0) * 3, 17) * 3) % 3];
  }
  function rampKey(P) { return 'ramp' + P.iceTop + P.iceBot + P.snowA + (P.fog || 0) + '|' + PX.drawK; }
  function rgbaMix(a, b, t, al) {             // a mix of two hex colours, as rgba
    var A = rgbOf(a), C = rgbOf(b);
    return 'rgba(' + Math.round(A[0] + (C[0] - A[0]) * t) + ',' + Math.round(A[1] + (C[1] - A[1]) * t) + ',' +
           Math.round(A[2] + (C[2] - A[2]) * t) + ',' + al.toFixed(3) + ')';
  }
  function drawRamp(x, y, o, B, bare) {
    var hw = o.w / 2, h = 48;
    var TOP = -h * 0.62, BOT = h * 0.5;
    if (!bare && PX.HILL && drawPictured(o, x, y, B, rampKey, function (P) {
      return spriteOf(-hw * 1.7 - 12, TOP - 22 - (LP ? 26 : 0), hw * 1.7 + 28, BOT + 44,   // a low-poly ramp's lip stands up
                      function (cx, cy) { drawRamp(cx, cy, o, P, true); });
    })) return;
    var kind = rampKind(o);
    /* on the hill the ramp is low-poly, at tilt 0.5 (lowpoly.js); a comic's page keeps its picture */
    if (bare !== 'page' && bare !== 'body' && LP && PX.HILL && LP.ramp(PX.ctx, x, y, o, B, kind)) return;
    var seed = Math.round(o.w * 7.3 + (o.d || 0) * 0.13);
    var u = clamp(hw / 50, 0.3, 1);                  // the small things are sized to the ramp: the icon's is tiny
    var iceL = (lumOf(B.iceTop) + lumOf(B.iceBot)) * 0.5 - (B.fog || 0) * 60;
    var lift = clamp((205 - iceL) / 120, 0, 1) * 0.78;
    function tone(c, to) { return mixHex(c, to || '#eaf7ff', lift); }
    function lipY(t) {                               // the lip, a shallow curve, t 0..1 across
      var q = 1 - t; return q * q * TOP + 2 * q * t * (TOP - h * 0.22) + t * t * TOP;
    }
    function lipX(t) { return -hw * 0.72 + t * hw * 1.44; }

    PX.ctx.save();
    PX.ctx.translate(x, y);

    /* ---- the ice round it, shared by all three ---- */
    /* its shadow, thrown to the right by the sun on the upper left: none
       at the foot, where it has no height, longest beside the lip */
    for (var sh = 0; sh < 3; sh++) {
      var sg = 3 + sh * 4;
      PX.ctx.fillStyle = 'rgba(40,78,116,' + (0.13 - sh * 0.035).toFixed(3) + ')';
      PX.ctx.beginPath();
      PX.ctx.moveTo(hw * 1.0, BOT + 2);
      PX.ctx.lineTo(hw * 0.7, TOP);
      PX.ctx.lineTo(hw * 0.72 + (12 + sg) * u, TOP + 6 * u);
      PX.ctx.quadraticCurveTo(hw * 1.0 + (10 + sg) * u, (TOP + BOT) / 2, hw * 1.06 + sg * 0.3, BOT + 2);
      PX.ctx.closePath(); PX.ctx.fill();
    }
    var k;
    PX.ctx.lineCap = 'round'; PX.ctx.lineJoin = 'round';
    function snowLump(cx, cy, rx, ry, sd) {          // a little heap of snow, lit on top, blue beneath
      PX.ctx.fillStyle = 'rgba(80,120,160,.35)';
      PX.ctx.beginPath(); PX.ctx.ellipse(cx + rx * 0.15, cy + ry * 0.4, rx, ry, 0, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = '#f6fafd';
      PX.ctx.beginPath(); PX.ctx.ellipse(cx, cy, rx, ry, (hh(sd, 1) - 0.5) * 0.4, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = '#ffffff';
      PX.ctx.beginPath(); PX.ctx.ellipse(cx - rx * 0.2, cy - ry * 0.3, rx * 0.55, ry * 0.45, 0, 0, 6.2832); PX.ctx.fill();
    }

    if (kind === 'swell') {
      /* ---- a great smooth drift of snow ---- */
      var body = function () {
        PX.ctx.beginPath();
        PX.ctx.moveTo(-hw * 1.28, BOT + 12);
        PX.ctx.bezierCurveTo(-hw * 1.25, BOT - 14, -hw * 0.95, TOP + 2, lipX(0.05), lipY(0.05) - 1);
        PX.ctx.quadraticCurveTo(0, TOP - h * 0.3, lipX(0.95), lipY(0.95) - 1);
        PX.ctx.bezierCurveTo(hw * 0.95, TOP + 2, hw * 1.25, BOT - 14, hw * 1.28, BOT + 12);
        PX.ctx.quadraticCurveTo(0, BOT + 22, -hw * 1.28, BOT + 12);
        PX.ctx.closePath();
      };
      var g = PX.ctx.createRadialGradient(-hw * 0.35, TOP + (BOT - TOP) * 0.25, 2, 0, (TOP + BOT) / 2, hw * 1.35);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#f2f7fb'); g.addColorStop(0.8, '#d4e4ef'); g.addColorStop(1, '#b9d0e1');
      PX.ctx.fillStyle = g; body(); PX.ctx.fill();
      PX.ctx.save(); body(); PX.ctx.clip();
      var sd2 = PX.ctx.createLinearGradient(-hw * 1.3, 0, hw * 1.3, 0);        // the side away from the sun
      sd2.addColorStop(0, 'rgba(255,255,255,0)'); sd2.addColorStop(0.6, 'rgba(120,160,196,0)'); sd2.addColorStop(1, 'rgba(110,150,190,.4)');
      PX.ctx.fillStyle = sd2; PX.ctx.fillRect(-hw * 1.4, TOP - 20, hw * 2.8, BOT - TOP + 50);
      /* its foot fading into the run: in its own picture the snow itself
         is rubbed out towards the foot; drawn straight onto the hill (an
         icon, or a frame short of pictures) the run's colour is laid over */
      var ft = PX.ctx.createLinearGradient(0, BOT + 22, 0, BOT - 14);
      if (bare === true) {                          // its own picture: rub the snow out (never on a page: it would cut a hole)
        ft.addColorStop(0, 'rgba(0,0,0,1)'); ft.addColorStop(0.3, 'rgba(0,0,0,.85)'); ft.addColorStop(1, 'rgba(0,0,0,0)');
        PX.ctx.globalCompositeOperation = 'destination-out';
        PX.ctx.fillStyle = ft; PX.ctx.fillRect(-hw * 1.4, BOT - 14, hw * 2.8, 38);
        PX.ctx.globalCompositeOperation = 'source-over';
      } else {
        ft.addColorStop(0, rgbaMix(B.iceBot, '#ffffff', 0.15, 1)); ft.addColorStop(1, rgbaMix(B.iceBot, '#ffffff', 0.15, 0));
        PX.ctx.fillStyle = ft; PX.ctx.fillRect(-hw * 1.4, BOT - 14, hw * 2.8, 38);
      }
      for (k = 0; k < 6; k++) {                     // soft wind lines across its back
        var wy = lerp(BOT - 8, TOP + 10, hh(seed, k + 600)), ww = hw * (0.25 + 0.3 * hh(seed, k + 610)), wx = (hh(seed, k + 620) - 0.5) * hw;
        PX.ctx.strokeStyle = 'rgba(140,175,205,.3)'; PX.ctx.lineWidth = 1.6;
        PX.ctx.beginPath(); PX.ctx.moveTo(wx - ww, wy + 1); PX.ctx.quadraticCurveTo(wx, wy - 4, wx + ww, wy + 1); PX.ctx.stroke();
        PX.ctx.strokeStyle = 'rgba(255,255,255,.8)'; PX.ctx.lineWidth = 0.9;
        PX.ctx.beginPath(); PX.ctx.moveTo(wx - ww, wy); PX.ctx.quadraticCurveTo(wx, wy - 5, wx + ww, wy); PX.ctx.stroke();
      }
      PX.ctx.restore();
      /* the crest at the lip, crisp, with the drop behind it */
      PX.ctx.strokeStyle = 'rgba(70,110,150,.45)'; PX.ctx.lineWidth = 2.4;
      PX.ctx.beginPath(); PX.ctx.moveTo(lipX(0.05), lipY(0.05) - 3); PX.ctx.quadraticCurveTo(0, TOP - h * 0.3 - 3, lipX(0.95), lipY(0.95) - 3); PX.ctx.stroke();
      PX.ctx.strokeStyle = '#ffffff'; PX.ctx.lineWidth = 2;
      PX.ctx.beginPath(); PX.ctx.moveTo(lipX(0.05), lipY(0.05) - 0.5); PX.ctx.quadraticCurveTo(0, TOP - h * 0.3 - 0.5, lipX(0.95), lipY(0.95) - 0.5); PX.ctx.stroke();
      PX.ctx.fillStyle = 'rgba(255,255,255,.85)';      // snow grains blown off it
      for (k = 0; k < 12; k++) {
        PX.ctx.beginPath();
        PX.ctx.arc((hh(seed, k + 640) - 0.5) * hw * 2.8, BOT + 10 + hh(seed, k + 650) * 14 * u, (0.8 + hh(seed, k + 660) * 1.4) * u, 0, 6.2832);
        PX.ctx.fill();
      }
    } else if (kind === 'kicker') {
      /* ---- weathered planks of pale wood, laid up the slope ---- */
      var NP = Math.max(4, Math.round(hw / 9)), WOOD = ['#d4ad7c', '#c69c69', '#b98c5a', '#cfa676', '#c09460'];
      PX.ctx.fillStyle = 'rgba(60,40,24,.55)';          // the dark under them, seen between
      polyPath(PX.ctx, [[-hw * 1.02, BOT + 4], [lipX(0) - 2, TOP + 2], [lipX(1) + 2, TOP + 2], [hw * 1.02, BOT + 4]]); PX.ctx.fill();
      for (k = 0; k < NP; k++) {
        var t0 = k / NP, t1 = (k + 1) / NP, gap = 0.012;
        var splay = (t0 + t1 - 1) * 0.14 * hw;     // they splay out at the foot
        var foot = BOT + (hh(seed, k + 700) - 0.3) * 12 * u, len = 0.86 + 0.14 * hh(seed, k + 710);
        var bx0 = lerp(-hw, hw, t0 + gap) + splay, bx1 = lerp(-hw, hw, t1 - gap) + splay;
        var tx0 = lipX(t0 + gap), tx1 = lipX(t1 - gap), ty0 = lipY(t0 + gap), ty1 = lipY(t1 - gap);
        var fy0 = lerp(ty0, foot, len), fy1 = lerp(ty1, foot + (hh(seed, k + 720) - 0.5) * 6 * u, len);
        var wc = WOOD[k % WOOD.length];
        var pg = PX.ctx.createLinearGradient(0, TOP, 0, BOT);
        pg.addColorStop(0, mixHex(wc, '#ffffff', 0.18)); pg.addColorStop(1, mixHex(wc, '#6b4a2c', 0.2));
        PX.ctx.fillStyle = pg;
        polyPath(PX.ctx, [[bx0, fy0], [tx0, ty0], [tx1, ty1], [bx1, fy1]]); PX.ctx.fill();
        PX.ctx.strokeStyle = 'rgba(70,44,22,.5)'; PX.ctx.lineWidth = 0.9; PX.ctx.stroke();
        PX.ctx.strokeStyle = 'rgba(110,72,40,.35)'; PX.ctx.lineWidth = 0.7;  // its grain
        for (var gq = 1; gq <= 2; gq++) {
          var gt = gq / 3 + (hh(seed + gq, k + 730) - 0.5) * 0.12;
          PX.ctx.beginPath(); PX.ctx.moveTo(lerp(bx0, bx1, gt), lerp(fy0, fy1, gt));
          PX.ctx.quadraticCurveTo(lerp(lerp(bx0, bx1, gt), lerp(tx0, tx1, gt), 0.5) + (hh(seed, k + gq + 740) - 0.5) * 3, (TOP + BOT) / 2, lerp(tx0, tx1, gt), lerp(ty0, ty1, gt));
          PX.ctx.stroke();
        }
        PX.ctx.strokeStyle = 'rgba(255,240,215,.45)'; PX.ctx.lineWidth = 0.8;   // its lit edge
        PX.ctx.beginPath(); PX.ctx.moveTo(bx0 + 0.6, fy0); PX.ctx.lineTo(tx0 + 0.6, ty0); PX.ctx.stroke();
        if (hh(seed, k + 750) < 0.3) {              // a split end
          PX.ctx.strokeStyle = 'rgba(60,38,18,.6)'; PX.ctx.lineWidth = 0.9;
          PX.ctx.beginPath(); PX.ctx.moveTo(lerp(bx0, bx1, 0.5), lerp(fy0, fy1, 0.5)); PX.ctx.lineTo(lerp(bx0, bx1, 0.45), lerp(fy0, fy1, 0.5) - 8 * u); PX.ctx.stroke();
        }
      }
      /* the beam across the top, and snow dusted on the boards */
      PX.ctx.fillStyle = '#8c6440';
      PX.ctx.beginPath(); PX.ctx.moveTo(lipX(0) - 3, lipY(0) + 3); PX.ctx.quadraticCurveTo(0, TOP - h * 0.22 + 3, lipX(1) + 3, lipY(1) + 3);
      PX.ctx.lineTo(lipX(1) + 3, lipY(1) - 3); PX.ctx.quadraticCurveTo(0, TOP - h * 0.22 - 3, lipX(0) - 3, lipY(0) - 3); PX.ctx.closePath(); PX.ctx.fill();
      PX.ctx.strokeStyle = 'rgba(255,230,200,.5)'; PX.ctx.lineWidth = 1;
      PX.ctx.beginPath(); PX.ctx.moveTo(lipX(0) - 3, lipY(0) - 2.5); PX.ctx.quadraticCurveTo(0, TOP - h * 0.22 - 2.5, lipX(1) + 3, lipY(1) - 2.5); PX.ctx.stroke();
      PX.ctx.fillStyle = 'rgba(250,253,255,.8)';
      for (k = 0; k < 7; k++) {
        var st = hh(seed, k + 760), sv = 0.15 + 0.7 * hh(seed, k + 770);
        PX.ctx.beginPath(); PX.ctx.ellipse(lerp(lerp(-hw, hw, st), lipX(st), sv), lerp(BOT, TOP, sv), (4 + hh(seed, k + 780) * 7) * u, (1.6 + hh(seed, k + 790) * 2) * u, 0, 0, 6.2832); PX.ctx.fill();
      }
      snowLump(-hw * 1.05, BOT + 6, 9 * u, 4 * u, seed + 1); snowLump(hw * 1.08, BOT + 4, 8 * u, 3.6 * u, seed + 2);
    } else {
      /* ---- a dark deck of old boards, laid across ---- */
      var RISE = 10 * u, NB = Math.max(5, Math.round((BOT - TOP) / 7));
      /* the beams down each side, standing on the ice */
      var beam = function (side) {
        var x0 = side * hw * 1.02, x1 = side * hw * 0.74;
        PX.ctx.fillStyle = '#3a2e25';
        polyPath(PX.ctx, [[x0, BOT + 3], [x1, TOP + 2], [x1 + side * 5 * u, TOP + RISE], [x0 + side * 6 * u, BOT + 5]]); PX.ctx.fill();
      };
      beam(-1); beam(1);
      PX.ctx.fillStyle = '#231b15';                    // the dark between the boards
      polyPath(PX.ctx, [[-hw, BOT + 2], [lipX(0), TOP], [lipX(1), TOP], [hw, BOT + 2]]); PX.ctx.fill();
      for (k = 0; k < NB; k++) {
        var v0 = k / NB, v1 = (k + 1) / NB - 0.022;
        var yA = lerp(BOT, TOP, v0), yB = lerp(BOT, TOP, v1);
        var xA = lerp(hw, hw * 0.72, v0) + (hh(seed, k + 800) - 0.5) * 4 * u, xB = lerp(hw, hw * 0.72, v1) + (hh(seed, k + 810) - 0.5) * 4 * u;
        var xa = -lerp(hw, hw * 0.72, v0) - (hh(seed, k + 820) - 0.5) * 4 * u, xb = -lerp(hw, hw * 0.72, v1) - (hh(seed, k + 830) - 0.5) * 4 * u;
        var bc = ['#5d4c3f', '#544336', '#62513f', '#4d3e33'][k % 4];
        var bg = PX.ctx.createLinearGradient(-hw, 0, hw, 0);
        bg.addColorStop(0, mixHex(bc, '#ffffff', 0.12 + lift * 0.3)); bg.addColorStop(1, mixHex(bc, '#1c140f', 0.25 - lift * 0.15));
        PX.ctx.fillStyle = bg;
        polyPath(PX.ctx, [[xa, yA], [xb, yB], [xB, yB], [xA, yA]]); PX.ctx.fill();
        PX.ctx.strokeStyle = 'rgba(200,180,160,.25)'; PX.ctx.lineWidth = 0.9;   // its worn top edge, and grain along it
        PX.ctx.beginPath(); PX.ctx.moveTo(xb, yB + 0.5); PX.ctx.lineTo(xB, yB + 0.5); PX.ctx.stroke();
        PX.ctx.strokeStyle = 'rgba(20,14,10,.35)'; PX.ctx.lineWidth = 0.7;
        PX.ctx.beginPath(); PX.ctx.moveTo(lerp(xa, xb, 0.5) + 6, (yA + yB) / 2 + (hh(seed, k + 840) - 0.5));
        PX.ctx.lineTo(lerp(xA, xB, 0.5) - 6, (yA + yB) / 2 + (hh(seed, k + 850) - 0.5)); PX.ctx.stroke();
        PX.ctx.fillStyle = 'rgba(30,22,16,.7)';        // the nails at its ends
        PX.ctx.beginPath(); PX.ctx.arc(xa + 4 * u, (yA + yB) / 2, 0.9 * u, 0, 6.2832); PX.ctx.arc(xA - 4 * u, (yA + yB) / 2, 0.9 * u, 0, 6.2832); PX.ctx.fill();
        if (hh(seed, k + 860) < 0.55) {              // snow lying in the gap above it
          PX.ctx.fillStyle = 'rgba(245,250,253,.85)';
          var sx0 = lerp(xb, xB, hh(seed, k + 870) * 0.6), sl = (xB - xb) * (0.15 + 0.3 * hh(seed, k + 880));
          PX.ctx.beginPath(); PX.ctx.ellipse(sx0 + sl / 2, yB - 0.3, sl / 2, 1.6 * u, 0, 0, 6.2832); PX.ctx.fill();
        }
      }
      /* the lip: the last board's edge, and snow along it */
      PX.ctx.strokeStyle = 'rgba(15,10,8,.7)'; PX.ctx.lineWidth = 2;
      PX.ctx.beginPath(); PX.ctx.moveTo(lipX(0), TOP); PX.ctx.lineTo(lipX(1), TOP); PX.ctx.stroke();
      PX.ctx.fillStyle = '#f2f7fb';
      PX.ctx.beginPath(); PX.ctx.moveTo(lipX(0) - 2, TOP);
      for (k = 0; k <= 10; k++) PX.ctx.lineTo(lipX(k / 10), TOP - (1.5 + hh(seed, k + 890) * 2.5) * u);
      PX.ctx.lineTo(lipX(1) + 2, TOP); PX.ctx.closePath(); PX.ctx.fill();
      snowLump(-hw * 1.08, BOT + 6, 10 * u, 4.5 * u, seed + 3); snowLump(hw * 1.1, BOT + 4, 7 * u, 3.4 * u, seed + 4);
      snowLump(-hw * 0.86, TOP + 8, 6 * u, 3 * u, seed + 5);
    }
    PX.ctx.restore();
  }

  /* The gate: an arc of leaping fish (owner's choice, 12 Nov 2026). Two
     holes in the ice, one each side of the opening, and fish leaping from
     the one into the other one after another, over the opening, so the
     animal slides under a bow of fish. It was an arch of ice crystals, and
     before that a tongue of blue ice, and before that posts with pennants.
     Kept as type 'gate' in the code because that is what it is to the
     rules: a thing you steer through for a bonus. The holes stand where
     the arch's feet stood, as wide as ever, so where it pays has not moved.
     Drawn in two parts: the holes, the light in the opening and the fishes'
     shadows on the ice under everything; the fish after the creature,
     because they are over him. Taken, the fish turn gold and sparks fall;
     passed by, the shoal has gone down and only the holes are left.
     `part` is 'back', 'front', or nothing for the whole thing (icons). */
  function arcFish(gold, ph, sc) {               // one fish, nose along +y turned up, at scale sc
    var pic = (PX.HILL && PX.ctx.canvas === PX.canvas) ? fishPic(gold, ph) : null;
    PX.ctx.save(); PX.ctx.scale(sc, sc);
    if (pic) blit(pic, 0, 0);
    else { PX.ctx.rotate(Math.PI / 2); realFish(PX.ctx, gold ? 24 : 18, gold ? 7.8 : 6.1, ph, gold, 0.6); }
    PX.ctx.restore();
  }
  /* A hole as low-poly 3D (lowpoly.js gateRim): its wall, its water and
     the plates of ice round it, painted once into a picture of its own that
     slides with the hill; each hole on its own holder, so the two do not
     push each other out (pictureOf keeps one a thing). The rings on the
     water, the splashes and the fish stay drawn every frame, over it. */
  function gateRimPic(o, k, hx, hr) {
    if (!(LP && LP.gateRim && PX.HILL && LP.gateRim(null))) return false;
    var H = o._gr || (o._gr = { L: {}, R: {} }), B = PX.PAL;
    var x0 = -hr * 1.9 - 4, x1 = hr * 1.9 + 4, y0 = -hr * 1.5 - 6, y1 = hr * 1.3 + 6;
    return drawPictured(H[k < 0 ? 'L' : 'R'], hx, 2, B, function (P) { return 'gr' + hr.toFixed(2) + (P.iceTop || '') + (P.iceBot || '') + (P.cap || '') + '|' + PX.drawK; }, function (P) {
      return spriteOf(x0, y0, x1, y1, function (cx, cy) { PX.ctx.save(); PX.ctx.translate(cx, cy); LP.gateRim(PX.ctx, hr, P, o, k); PX.ctx.restore(); });
    });
  }
  function drawGate(x, y, o, part) {
    /* The gate scores on his centre, so his body passes as far again to
       either side: the holes sit that much wider than the scoring zone,
       and the arc stands tall enough to clear him. The light on the ice
       still shows the zone itself. */
    var zone = o.w / 2, hw = zone + PR * 0.95;
    /* the holes may have been drawn in off the bank or out of a boulder
       (tidyLaid): the arc then spans them, a little off centre */
    var hL = o.hl || hw, hR = o.hr || hw, mid = (hR - hL) / 2;
    hw = (hL + hR) / 2;
    var H = hw * 0.85 * (LP && PX.HILL ? LP.gateK(o) : 1);   // the leaping fish's arc as high as the gate's tilt shows it
    var ice = part !== 'front', arch = part !== 'back';   // null or undefined: all of it
    var lit = o.scored, gone = o.passed && !o.scored;
    var hr = clamp(hw * 0.17, 4, 12), N = 5, spd = 0.016, seedG = (o.d || 0) % 97;
    if (PX.PREP) { gateRimPic(o, -1, -hw, hr); gateRimPic(o, 1, hw, hr); return; }   // just above the screen (prepAhead): the holes' pictures made, nothing drawn
    PX.ctx.save();
    PX.ctx.translate(x + mid, y);
    if (gone) PX.ctx.globalAlpha = 0.7;

    if (ice) {
      /* the light held in the opening: the part you aim for */
      var glow = PX.ctx.createRadialGradient(-mid, 0, 2, -mid, 0, zone);
      glow.addColorStop(0, lit ? 'rgba(255,224,120,.5)' : gone ? 'rgba(200,210,220,.1)' : 'rgba(170,232,255,.4)');
      glow.addColorStop(1, 'rgba(170,232,255,0)');
      PX.ctx.fillStyle = glow;
      PX.ctx.beginPath(); PX.ctx.ellipse(-mid, 0, zone, 14, 0, 0, 6.2832); PX.ctx.fill();
      /* the holes: open water in a rim of broken ice, rings spreading on it */
      [-1, 1].forEach(function (k) {
        var hx = k * hw;
        if (!gateRimPic(o, k, hx, hr)) {               // the old flat hole: an icon, a comic, the low-poly look off
          PX.ctx.fillStyle = 'rgba(255,255,255,.95)';
          PX.ctx.beginPath();
          for (var q = 0; q < 10; q++) {
            var qa = q / 10 * 6.2832, qr = hr * (1.35 + 0.18 * hh(seedG + k, q));
            PX.ctx.lineTo(hx + Math.cos(qa) * qr, 2 + Math.sin(qa) * qr * 0.62);
          }
          PX.ctx.closePath(); PX.ctx.fill();
          PX.ctx.strokeStyle = 'rgba(70,120,160,.35)'; PX.ctx.lineWidth = 1.1; PX.ctx.stroke();
          var wg = PX.ctx.createRadialGradient(hx, 2, 1, hx, 2, hr);
          wg.addColorStop(0, '#062a44'); wg.addColorStop(0.7, '#0f557e'); wg.addColorStop(1, '#3a9cc4');
          PX.ctx.fillStyle = wg;
          PX.ctx.beginPath(); PX.ctx.ellipse(hx, 2, hr, hr * 0.6, 0, 0, 6.2832); PX.ctx.fill();
        }
        PX.ctx.strokeStyle = 'rgba(210,244,255,.6)'; PX.ctx.lineWidth = 0.9;       // rings where they go in and out
        var rp = (PX.W.t * spd * N) % 1;
        PX.ctx.globalAlpha *= (1 - rp);
        PX.ctx.beginPath(); PX.ctx.ellipse(hx, 2, hr * (0.3 + 0.65 * rp), hr * 0.6 * (0.3 + 0.65 * rp), 0, 0, 6.2832); PX.ctx.stroke();
        PX.ctx.globalAlpha = gone ? 0.7 : 1;
      });
      /* the fishes' shadows, running across the ice under the arc */
      if (!gone) {                                    // one path for them all (a fill each was five draws a gate)
        PX.ctx.fillStyle = 'rgba(30,70,110,.12)';
        PX.ctx.beginPath();
        for (var j = 0; j < N; j++) {
          var su = (PX.W.t * spd + j / N) % 1;
          if (su < 0.06 || su > 0.94) continue;
          var sh2 = Math.sin(Math.PI * su), sx2 = lerp(-hw, hw, su) + 6 + sh2 * 8, srx = 7 * (1 - 0.3 * sh2);
          PX.ctx.moveTo(sx2 + srx, 5); PX.ctx.ellipse(sx2, 5, srx, 2.6, 0, 0, 6.2832);
        }
        PX.ctx.fill();
      }
    }

    if (arch && !gone) {
      /* the bow they leap along: a faint ribbon of spray, so the arc reads
         as one thing even between the fish */
      PX.ctx.lineCap = 'round';
      PX.ctx.strokeStyle = lit ? 'rgba(255,236,170,.4)' : 'rgba(235,250,255,.35)'; PX.ctx.lineWidth = 3;
      PX.ctx.beginPath(); PX.ctx.ellipse(0, 2, hw, H, 0, Math.PI * 1.04, Math.PI * 1.96); PX.ctx.stroke();
      /* the fish, each leaping out of the one hole and into the other, a
         few drops flung off behind it (every fish's drops one path, laid first: they trail behind
         their own fish and never under another) */
      PX.ctx.fillStyle = lit ? 'rgba(255,240,180,.8)' : 'rgba(240,250,255,.8)';
      PX.ctx.beginPath();
      for (j = 0; j < N; j++) {
        var u0 = (PX.W.t * spd + j / N) % 1;
        if (Math.min(1, u0 / 0.07, (1 - u0) / 0.07) <= 0) continue;
        for (var dq = 1; dq <= 2; dq++) {
          var ua = Math.PI + Math.max(0, u0 - dq * 0.035) * Math.PI, dr = 1.6 / dq + 0.6, dx = Math.cos(ua) * hw, dy = 2 + Math.sin(ua) * H;
          PX.ctx.moveTo(dx + dr, dy); PX.ctx.arc(dx, dy, dr, 0, 6.2832);
        }
      }
      PX.ctx.fill();
      for (j = 0; j < N; j++) {
        var u = (PX.W.t * spd + j / N) % 1, a = Math.PI + u * Math.PI;
        var fx = Math.cos(a) * hw, fy = 2 + Math.sin(a) * H;
        var th = Math.atan2(Math.cos(a) * H, -Math.sin(a) * hw);         // along the arc, the way it is going
        var vis = Math.min(1, u / 0.07, (1 - u) / 0.07);                  // out of the water and back in
        if (vis <= 0) continue;
        PX.ctx.save();
        PX.ctx.globalAlpha *= vis;
        PX.ctx.translate(fx, fy); PX.ctx.rotate(th + Math.PI / 2);
        arcFish(!!lit, PX.W.t * 0.24 + j * 1.3 + seedG, (lit ? 0.5 : 0.62) * clamp(hw / 60, 0.35, 1));   // smaller on a small arc (the icon)
        PX.ctx.restore();
      }
      /* splashes where they leave and where they land */
      [-1, 1].forEach(function (k) {
        var sp = ((PX.W.t * spd * N) + (k > 0 ? 0.93 : 0.07) * N) % 1;
        if (sp > 0.35) return;
        PX.ctx.fillStyle = 'rgba(240,250,255,' + (0.9 * (1 - sp / 0.35)).toFixed(3) + ')';
        PX.ctx.beginPath();
        for (var q = 0; q < 5; q++) {
          var qa = Math.PI * (1.1 + 0.8 * q / 4), qd = hr * (0.4 + sp * 2.2);
          var qx = k * hw + Math.cos(qa) * qd, qy = 2 + Math.sin(qa) * qd * 0.9 - sp * 6;
          PX.ctx.moveTo(qx + 1.4, qy); PX.ctx.arc(qx, qy, 1.4, 0, 6.2832);
        }
        PX.ctx.fill();
      });
      /* taken: sparks falling off the arc onto him */
      if (lit && o.passT !== undefined && PX.W.t - o.passT < 30) {
        var age = (PX.W.t - o.passT) / 30;
        PX.ctx.fillStyle = 'rgba(255,236,160,' + (1 - age).toFixed(3) + ')';
        for (j = 0; j < 12; j++) {
          var a2 = Math.PI + (j + 0.5) / 12 * Math.PI;
          PX.ctx.beginPath(); PX.ctx.arc(Math.cos(a2) * hw, 2 + Math.sin(a2) * H + age * 34 * (0.6 + (j % 3) * 0.25), 2.6 * (1 - age * 0.5), 0, 6.2832); PX.ctx.fill();
        }
      }
    }
    PX.ctx.restore();
  }
  /* The arches, drawn after the creature: they stand over him. */
  function drawGateFronts() {
    for (var i = 0; i < PX.W.objects.length; i++) {
      var o = PX.W.objects[i];
      if (o.t !== 'gate') continue;
      var y = scrY(o.d);
      if (y < -80 || y > PX.VIEW_H + 60) continue;
      var gx3 = scrX(o.x);
      if (o.a) { PX.ctx.save(); PX.ctx.translate(gx3, y); PX.ctx.rotate(o.a); PX.ctx.translate(-gx3, -y); }
      drawGate(gx3, y, o, 'front');
      if (o.a) PX.ctx.restore();
    }
  }

  /* Time, in Time Rush: a bubble of green-gold light with what it gives
     written in it. No clock face — nothing on this hill is made — just
     the seconds, and a glint running round the rim like a sweep hand. */


  /* A fish, not a fish-shaped lozenge. The body flexes in an S that runs
     from the nose back to the tail, the tail follows a beat behind it, and
     the fins trail. A golden one is the same fish with everything turned
     up: longer fins, a brighter flank, and sparks coming off it. */
  function drawFish(x, y, o, gold) {
    var ph = PX.W.t * 0.24 + o.ph;
    var bend = Math.sin(ph - 0.8) * 0.3;             // the body trails the tail
    var L = gold ? 25 : 18;
    var by = y + Math.sin(PX.W.t * 0.07 + o.ph) * 3;

    var halo = gold ? 0.3 + 0.16 * Math.sin(PX.W.t * 0.13 + o.ph) : 0.22;
    if (gold) {
      PX.ctx.fillStyle = 'rgba(255,205,60,' + halo.toFixed(2) + ')';
      PX.ctx.beginPath(); PX.ctx.arc(x, by, L * 1.35, 0, 6.2832); PX.ctx.fill();
    } else {
      /* the plain fish's blue, stronger (owner, 13 Nov 2026): a deeper
         ring round a paler heart, breathing a little, so a fish on the
         white ice is seen from as far off as a gold one. Two flat fills,
         no gradient: a shoal has a dozen of them on the screen. */
      var bl = 0.3 + 0.06 * Math.sin(PX.W.t * 0.11 + o.ph);
      PX.ctx.fillStyle = 'rgba(70,158,240,' + bl.toFixed(3) + ')';
      PX.ctx.beginPath(); PX.ctx.arc(x, by, L * 1.45, 0, 6.2832); PX.ctx.fill();
      PX.ctx.fillStyle = 'rgba(160,218,255,.3)';
      PX.ctx.beginPath(); PX.ctx.arc(x, by, L * 1.0, 0, 6.2832); PX.ctx.fill();
    }

    /* The fish itself is the same at the same point of its stroke, so on
       the hill it comes from one of FISH_FRAMES pictures of the stroke:
       one picture, not a dozen shapes and two fresh gradients, a fish a
       frame. Anywhere else (the icons) it is painted as it always was. */
    var pic = PX.ctx.canvas === PX.canvas ? fishPic(gold, ph) : null;
    if (pic) { blit(pic, x, by); if (!gold) return; }
    PX.ctx.save();
    PX.ctx.translate(x, by);
    PX.ctx.rotate(Math.PI / 2 + bend * 0.3);
    if (!pic) fishBody(gold, ph);

    if (gold) {                                      // sparks coming off it
      PX.ctx.fillStyle = 'rgba(255,248,200,.9)';
      for (var sp = 0; sp < 3; sp++) {
        var sa = PX.W.t * 0.06 + o.ph + sp * 2.1;
        var sr = L * (1.1 + 0.16 * Math.sin(PX.W.t * 0.11 + sp));
        var ss = 1.4 + 1.1 * Math.abs(Math.sin(PX.W.t * 0.09 + sp * 1.7));
        PX.ctx.beginPath();
        PX.ctx.arc(Math.cos(sa) * sr, Math.sin(sa) * sr * 0.62, ss, 0, 6.2832);
        PX.ctx.fill();
      }
    }
    PX.ctx.restore();
  }
  /* A fish thrown out of a smashed rock: up in an arc from where the rock
     stood to where it lands, its shadow on the ice under it, turning over
     as it goes; it can be caught once it is down. */
  function drawLeapingFish(o, gold) {
    var L = o.leap, t = L.t / L.dur;
    if (t < 0) return;
    var e = t * (2 - t);                               // fast out, settling as it comes down
    var gx = L.x0 + (o.x - L.x0) * e, gd = L.d0 + (o.d - L.d0) * e;
    var sx = scrX(gx), sy = scrY(gd), lift = Math.sin(Math.PI * t) * 46;
    PX.ctx.fillStyle = 'rgba(40,90,140,' + (0.22 * (1 - Math.sin(Math.PI * t) * 0.5)).toFixed(3) + ')';
    PX.ctx.beginPath(); PX.ctx.ellipse(sx + 3, sy + 4, 13 - lift * 0.08, 6 - lift * 0.04, 0, 0, 6.2832); PX.ctx.fill();
    PX.ctx.save();
    PX.ctx.translate(sx, sy - lift);
    PX.ctx.rotate(Math.sin(Math.PI * t * 2) * 0.6);
    var k = 1 + Math.sin(Math.PI * t) * 0.25;          // nearer the eye at the top of the leap
    PX.ctx.scale(k, k);
    drawFish(0, 0, o, gold);
    PX.ctx.restore();
  }
  var FISH_FRAMES = 24, fishPics = { k: 0, n: [], g: [] };
  function fishPic(gold, ph) {
    if (fishPics.k !== PX.drawK) fishPics = { k: PX.drawK, n: [], g: [] };
    var set = gold ? fishPics.g : fishPics.n;
    var f = Math.round((ph % 6.2832 + 6.2832) % 6.2832 / 6.2832 * FISH_FRAMES) % FISH_FRAMES;
    if (set[f] === undefined) {
      var fph = f / FISH_FRAMES * 6.2832;
      set[f] = spriteOf(-38, -38, 38, 38, function (ox, oy) {
        PX.ctx.save();
        PX.ctx.translate(ox, oy);
        PX.ctx.rotate(Math.PI / 2 + Math.sin(fph - 0.8) * 0.3 * 0.3);
        fishBody(gold, fph);
        PX.ctx.restore();
      });
    }
    return set[f];
  }
  /* the fish at one point of its stroke, around its middle, nose up */
  function fishBody(gold, ph) {
    realFish(PX.ctx, gold ? 24 : 18, gold ? 7.8 : 6.1, ph, gold, 0.6);
  }

  /* A real fish, flapping on its side on the ice, nose towards -x. The
     plain one is an Arctic char: blue-black back, a silver flank with
     pale spots, a white belly. The golden one is the same fish in gold.
     It was a cartoon: a lozenge with a ring for an eye. Now it has the
     shape of a fish (a blunt head, the deepest point behind the gills, a
     narrow root to the tail), the fins a char has (dorsal, the little
     adipose, pectoral, pelvic, anal), fins you can see the rays in, a
     forked tail, scales, a lateral line and a small eye. It bends in one
     curve from behind the gills, and the tail follows the curve. */
  var FISH_INK = {
    n: { back: '#1f4766', mid: '#5f8fae', flank: '#b9d8e8', belly: '#f6fbfd', fin: '96,138,168',
         ray: '30,62,90', iris: '#cfdbe2', sheen: '206,178,236', spot: '236,246,252', line: '30,60,86' },
    g: { back: '#a85006', mid: '#e48a12', flank: '#ffc63e', belly: '#fff3c6', fin: '238,160,40',
         ray: '140,70,0', iris: '#ffe7a0', sheen: '255,248,214', spot: '255,236,170', line: '130,64,0' }
  };
  /* What came out of a find or a gift, shown by what it is (the owner,
     16 Dec 2026: "efecte diferite in dependenta de ce anume ti se
     nimereste"): fish leap out of a splash, one to three by how many,
     with bubbles going up; golden fish turn over once like a coin under a
     shower of glitter, a glint running along them; a heart beats and each
     beat sends a ring out, small hearts rising; a medallion's part spins
     up and flies into its own place among the six, and the sixth makes
     the whole light up. Used by the find's opening and by the gift (ui.js).
       s     seconds since it came out (0: the moment it gives)
       x, y  its middle; r its size
       o     { n: how many fish or golden fish, part: the parts now }
       rgb   its light, 'r,g,b' */
  function prizeFx(c, kind, o, s, x, y, r, rgb) {
    o = o || {}; rgb = rgb || '150,215,255';
    var TAU = 6.2832, i, j;
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function out3(v) { return 1 - Math.pow(1 - cl(v), 3); }
    function hq(a, b) { var h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); }
    function star4(sx, sy, sz) {
      c.beginPath(); c.moveTo(sx, sy - sz); c.quadraticCurveTo(sx, sy, sx + sz, sy); c.quadraticCurveTo(sx, sy, sx, sy + sz);
      c.quadraticCurveTo(sx, sy, sx - sz, sy); c.quadraticCurveTo(sx, sy, sx, sy - sz); c.fill();
    }
    var pop = cl(s / 0.42);
    var ease = Math.max(0, 1 + 0.25 * Math.sin(pop * Math.PI) * (1 - pop) - Math.pow(1 - pop, 3));
    /* its own light behind it */
    var lg = c.createRadialGradient(x, y, 0, x, y, r * 1.5 * Math.max(0.3, ease));
    lg.addColorStop(0, 'rgba(255,255,255,.85)'); lg.addColorStop(0.4, 'rgba(' + rgb + ',.55)'); lg.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = lg; c.beginPath(); c.arc(x, y, r * 1.5 * Math.max(0.3, ease), 0, TAU); c.fill();

    if (kind === 'fish' || kind === 'gold') {
      var gold = kind === 'gold', n = o.n || 1;
      var k = gold ? (n >= 3 ? 3 : 1) : (n >= 200 ? 3 : n >= 100 ? 2 : 1);
      if (!gold && s < 0.95) {                           /* the splash it leaps out of */
        var bx0 = x, by0 = y + r * 0.55, sq = s / 0.95;
        c.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - sq)).toFixed(3) + ')'; c.lineWidth = 1 + 2 * (1 - sq);
        c.beginPath(); c.ellipse(bx0, by0, r * (0.3 + sq * 1.5), r * (0.08 + sq * 0.3), 0, 0, TAU); c.stroke();
        for (i = 0; i < 16; i++) {
          var da = Math.PI * (1.08 + 0.84 * i / 15) + (hq(i, 1) - 0.5) * 0.2, dv = r * (2.2 + 1.6 * hq(i, 2));
          var dx = bx0 + Math.cos(da) * dv * s, dy = by0 + Math.sin(da) * dv * s + r * 4.2 * s * s;
          var dr = r * (0.045 + 0.04 * hq(i, 3)) * (1 - sq * 0.5);
          c.fillStyle = 'rgba(120,196,240,' + (0.9 * (1 - sq)).toFixed(3) + ')';
          c.beginPath(); c.ellipse(dx, dy, dr, dr * 1.35, Math.atan2(Math.sin(da) * dv + r * 8.4 * s, Math.cos(da) * dv) + Math.PI / 2, 0, TAU); c.fill();
          c.fillStyle = 'rgba(255,255,255,' + (0.9 * (1 - sq)).toFixed(3) + ')';
          c.beginPath(); c.arc(dx - dr * 0.3, dy - dr * 0.3, dr * 0.35, 0, TAU); c.fill();
        }
      }
      if (!gold && s > 0.3) {                            /* bubbles going up */
        for (i = 0; i < 7; i++) {
          var bp = (s * 0.42 + i / 7) % 1, bb = r * (0.035 + 0.04 * hq(i, 7));
          var bxx = x + (hq(i, 5) - 0.5) * r * 1.9 + Math.sin(bp * 7 + i) * r * 0.06, byy = y + r * 0.95 - bp * r * 2.1;
          c.globalAlpha = Math.sin(bp * Math.PI) * 0.85 * cl((s - 0.3) * 3);
          c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(0.8, bb * 0.3);
          c.beginPath(); c.arc(bxx, byy, bb, 0, TAU); c.stroke();
          c.fillStyle = '#ffffff'; c.beginPath(); c.arc(bxx - bb * 0.35, byy - bb * 0.35, bb * 0.28, 0, TAU); c.fill();
        }
        c.globalAlpha = 1;
      }
      if (gold) {                                        /* a shower of glitter */
        for (i = 0; i < 24; i++) {
          var gp = (s * 0.5 + hq(i, 11)) % 1;
          var gx = x + (hq(i, 12) - 0.5) * r * 2.6 + Math.sin(gp * 6 + i) * r * 0.08, gy = y - r * 1.5 + gp * r * 2.8;
          var gz = r * (0.04 + 0.05 * hq(i, 13)) * (0.6 + 0.4 * Math.abs(Math.sin(s * 9 + i)));
          c.globalAlpha = Math.sin(gp * Math.PI) * cl(s * 3);
          c.fillStyle = i % 3 ? '#ffd84a' : '#ffffff';
          c.save(); c.translate(gx, gy); c.rotate(s * 3 + i);
          c.beginPath(); c.moveTo(0, -gz * 1.4); c.lineTo(gz * 0.7, 0); c.lineTo(0, gz * 1.4); c.lineTo(-gz * 0.7, 0); c.closePath(); c.fill();
          c.restore();
        }
        c.globalAlpha = 1;
      }
      var offs = k === 1 ? [0] : k === 2 ? [-0.5, 0.5] : [-1, 0, 1];
      var fl0 = r * 0.86 * (k === 1 ? 1 : k === 2 ? 0.74 : 0.62);
      for (j = 0; j < k; j++) {                          /* the fish, leaping out and settling */
        var off = offs[j], pj = cl((s - j * 0.09) / 0.55);
        if (pj <= 0) continue;
        var e = out3(pj);
        var fx2 = x + off * r * 0.72 * e, fy2 = y + r * 0.5 * (1 - e) - Math.sin(pj * Math.PI) * r * 0.45 * (1 - Math.abs(off) * 0.3)
                  + (pj >= 1 ? Math.sin(s * 2.6 + j * 1.7) * r * 0.035 : 0) + Math.abs(off) * r * 0.1;
        var rot = -1.25 * (1 - e) + (0.42 + off * 0.22) * e + (pj >= 1 ? Math.sin(s * 2.2 + j) * 0.08 : 0);
        var fl = fl0 * (0.5 + 0.5 * e);
        c.save(); c.translate(fx2, fy2); c.rotate(rot);
        if (gold && s < 1.0) c.scale(Math.cos(cl(s / 1.0) * TAU), 1);   // turned over once, like a coin
        c.translate(-fl * 0.06, 0);
        realFish(c, fl, fl * (gold ? 0.32 : 0.3), s * 19 * (pj < 1 ? 2 : 1) + j, gold, 0.5 + 0.5 * Math.sin(s * 12 + j));
        if (gold) {                                      /* a glint running along it */
          var gl2 = (s * 0.7 + j * 0.3) % 1;
          if (gl2 < 0.45) {
            c.fillStyle = 'rgba(255,255,255,' + (Math.sin(gl2 / 0.45 * Math.PI) * 0.95).toFixed(3) + ')';
            star4(-fl + fl * 1.4 * (gl2 / 0.45), -fl * 0.06, fl * 0.16);
          }
        }
        c.restore();
      }
    } else if (kind === 'life') {
      var bt = s > 0.45 ? (s - 0.45) % 1.0 : -1;
      function bump(v, at) { return Math.max(0, 1 - Math.abs(v - at) / 0.07); }
      var beat = bt < 0 ? 0 : 0.17 * bump(bt, 0.07) + 0.1 * bump(bt, 0.25);
      for (i = 0; i < 2; i++) {                          /* a ring sent out by each beat */
        var rb = s > 0.45 ? ((s - 0.45) % 1.0 + i) / 2 : -1;
        if (rb < 0 || rb > 1 || (i === 1 && s < 1.45)) continue;
        c.strokeStyle = 'rgba(255,110,150,' + (0.75 * (1 - rb)).toFixed(3) + ')'; c.lineWidth = 1 + 3.5 * (1 - rb);
        c.beginPath(); c.arc(x, y, r * (0.75 + rb * 1.25), 0, TAU); c.stroke();
      }
      for (i = 0; i < 6; i++) {                          /* small hearts going up */
        var hp = (s * 0.38 + i / 6) % 1, hs = r * (0.09 + 0.06 * hq(i, 21));
        var hx = x + (hq(i, 22) - 0.5) * r * 2.1 + Math.sin(hp * 5 + i) * r * 0.1, hy = y + r * 0.7 - hp * r * 2.1;
        c.globalAlpha = Math.sin(hp * Math.PI) * 0.8 * cl((s - 0.25) * 3);
        c.fillStyle = i % 2 ? '#ff7fa3' : '#ffb3c8';
        c.beginPath(); c.moveTo(hx, hy + hs * 0.42);
        c.bezierCurveTo(hx - hs * 0.75, hy - hs * 0.05, hx - hs * 0.32, hy - hs * 0.62, hx, hy - hs * 0.22);
        c.bezierCurveTo(hx + hs * 0.32, hy - hs * 0.62, hx + hs * 0.75, hy - hs * 0.05, hx, hy + hs * 0.42); c.fill();
      }
      c.globalAlpha = 1;
      var hr = r * 1.15 * ease * (1 + beat);             /* the heart, beating */
      c.save(); c.translate(x, y); c.rotate(Math.sin(s * 4.2) * 0.07);
      var hg = c.createLinearGradient(0, -hr * 0.6, 0, hr * 0.45);
      hg.addColorStop(0, '#ff8aa8'); hg.addColorStop(1, '#c4123f');
      c.fillStyle = hg;
      c.beginPath(); c.moveTo(0, hr * 0.42);
      c.bezierCurveTo(-hr * 0.75, -hr * 0.05, -hr * 0.32, -hr * 0.62, 0, -hr * 0.22);
      c.bezierCurveTo(hr * 0.32, -hr * 0.62, hr * 0.75, -hr * 0.05, 0, hr * 0.42); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)';
      c.beginPath(); c.ellipse(-hr * 0.26, -hr * 0.26, hr * 0.12, hr * 0.07, -0.6, 0, TAU); c.fill();
      c.restore();
    } else if (kind === 'part' && typeof paintPartAt === 'function') {
      var np = Math.max(1, Math.min(6, o.part || 1)), idx = np - 1, D = r * 2.4, ox = x - D / 2, oy = y - D / 2;
      var whole = np >= 6 ? cl((s - 1.05) / 0.35) : 0;
      c.save(); c.translate(ox, oy);
      c.globalAlpha = cl((s - 0.1) / 0.3) * (1 - whole);            /* the six places, those had already in them */
      paintParts(c, D, idx);
      c.globalAlpha = 1;
      var th = -Math.PI / 2 + (idx + 0.5) * TAU / 6, hx2 = D / 2 + Math.cos(th) * D * 0.28, hy2 = D / 2 + Math.sin(th) * D * 0.28;
      var fly = out3((s - 0.38) / 0.45), up = out3(s / 0.35);
      if (whole < 1) {                                  /* the new part: up, turning, then into its place */
        var sx0 = D / 2, sy0 = D / 2 - D * 0.08;
        var px2 = sx0 + (hx2 - sx0) * fly, py2 = sy0 + (hy2 - sy0) * fly;
        var spin = (1 - fly) * TAU * 1.25 * (1 - up * 0.3), sc = (0.3 + 0.7 * up) * (1 + 0.25 * (1 - fly));
        c.save(); c.globalAlpha = 1 - whole;
        c.translate(px2, py2); c.rotate(spin); c.scale(sc, sc); c.translate(-hx2, -hy2);
        paintPartAt(c, D, idx);
        c.restore();
      }
      var snap = s - 0.83;                              /* it clicks into place */
      if (snap > 0 && snap < 0.5) {
        c.fillStyle = 'rgba(255,255,255,' + (0.85 * (1 - snap / 0.5)).toFixed(3) + ')';
        var a0 = -Math.PI / 2 + idx * TAU / 6;
        c.beginPath(); c.moveTo(D / 2, D / 2); c.arc(D / 2, D / 2, D * 0.46, a0, a0 + TAU / 6); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(255,255,255,' + (0.9 * (1 - snap / 0.5)).toFixed(3) + ')'; c.lineWidth = 2;
        c.beginPath(); c.arc(hx2, hy2, D * (0.06 + snap * 0.5), 0, TAU); c.stroke();
        c.fillStyle = '#ffffff';
        for (i = 0; i < 8; i++) {
          var sa = i * TAU / 8 + idx, sd = D * (0.05 + snap * 0.55);
          c.globalAlpha = 1 - snap / 0.5; star4(hx2 + Math.cos(sa) * sd, hy2 + Math.sin(sa) * sd, D * 0.035);
        }
        c.globalAlpha = 1;
      }
      if (whole > 0) {                                  /* six: the whole lights up */
        c.globalAlpha = whole; paintPartsWhole(c, D); c.globalAlpha = 1;
        var wq = (s - 1.05) / 0.9;
        if (wq < 1) {
          c.strokeStyle = 'rgba(255,214,90,' + (0.9 * (1 - wq)).toFixed(3) + ')'; c.lineWidth = 2 + 5 * (1 - wq);
          c.beginPath(); c.arc(D / 2, D / 2, D * (0.46 + wq * 0.6), 0, TAU); c.stroke();
        }
        c.lineWidth = D * 0.045; c.lineCap = 'round';
        for (i = 0; i < 3; i++) {                        /* light running round its rim */
          var ra = s * 2.4 + i * TAU / 3;
          c.strokeStyle = 'rgba(255,214,90,' + (0.95 * whole).toFixed(3) + ')';
          c.beginPath(); c.arc(D / 2, D / 2, D * 0.465, ra, ra + 0.5); c.stroke();
        }
      } else if (s > 1.35) {                            /* and a light going round the parts it has */
        var sw = (s * 1.6) % TAU;
        c.save(); c.beginPath(); c.moveTo(D / 2, D / 2); c.arc(D / 2, D / 2, D * 0.46, -Math.PI / 2, -Math.PI / 2 + np * TAU / 6); c.closePath(); c.clip();
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = D * 0.05;
        c.beginPath(); c.arc(D / 2, D / 2, D * 0.4, sw, sw + 0.35); c.stroke();
        c.restore();
      }
      c.restore();
    }
    if (pop >= 1) {                                      /* stars winking round it */
      for (i = 0; i < 7; i++) {
        var ta = s * 1.5 + i * 0.9, td = r * (1.1 + 0.18 * Math.sin(s * 3 + i));
        c.fillStyle = i % 2 ? '#ffffff' : 'rgba(' + rgb + ',1)';
        star4(x + Math.cos(ta) * td, y + Math.sin(ta) * td * 0.85, r * 0.12 * (0.4 + 0.6 * Math.abs(Math.sin(s * 6.6 + i * 1.7))));
      }
    }
  }

  function realFish(c, L, H, ph, gold, glint) {
    var I = gold ? FISH_INK.g : FISH_INK.n, k, u, x;
    var bend = Math.sin(ph - 0.8) * 0.55, lw = Math.max(0.5, H * 0.07);
    var x0 = -L, x1 = 0.5 * L;
    function yc(xx) { var q = (xx + 0.45 * L) / L; return q > 0 ? bend * H * 1.1 * q * q : 0; }
    function half(q) {                                 // 0 at the snout, 1 at the root of the tail
      return q < 0.36 ? Math.sqrt(q / 0.36) * (0.78 + 0.22 * q / 0.36)
                      : 1 - 0.8 * Math.pow((q - 0.36) / 0.64, 1.35);
    }
    function topY(xx) { return yc(xx) - H * half((xx - x0) / (x1 - x0)); }
    function botY(xx) { return yc(xx) + H * 0.86 * half((xx - x0) / (x1 - x0)); }
    function body() {
      c.beginPath(); c.moveTo(x0, yc(x0) + H * 0.04);
      for (k = 1; k <= 16; k++) { x = x0 + (x1 - x0) * k / 16; c.lineTo(x, topY(x)); }
      for (k = 16; k >= 1; k--) { x = x0 + (x1 - x0) * k / 16; c.lineTo(x, botY(x)); }
      c.closePath();
    }
    function fin(pts, base) {                          // a fin of rays and the skin between them
      c.fillStyle = 'rgba(' + I.fin + ',.72)';
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      c.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
      c.quadraticCurveTo(pts[3][0], pts[3][1], pts[4][0], pts[4][1]);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(' + I.ray + ',.38)'; c.lineWidth = lw * 0.7;
      c.beginPath();
      for (var r = 0; r <= 4; r++) {
        var t = r / 4, bx = pts[0][0] + (pts[4][0] - pts[0][0]) * t, by = pts[0][1] + (pts[4][1] - pts[0][1]) * t;
        var ex = pts[1][0] + (pts[3][0] - pts[1][0]) * t, ey = pts[1][1] + (pts[3][1] - pts[1][1]) * t;
        c.moveTo(bx, by); c.lineTo(bx + (ex - bx) * (base || 0.62), by + (ey - by) * (base || 0.62));
      }
      c.stroke();
    }

    /* the tail, forked, set at the angle the body ends at */
    var ang = Math.atan(bend * H * 1.1 * 2 * 0.95 / L) + Math.sin(ph) * 0.18, TL = L * (gold ? 0.74 : 0.62);
    c.save();
    c.translate(x1 - L * 0.04, yc(x1)); c.rotate(ang);
    var tg = c.createLinearGradient(0, 0, TL, 0);
    tg.addColorStop(0, gold ? 'rgba(230,140,20,.98)' : 'rgba(70,112,146,.98)');
    tg.addColorStop(1, 'rgba(' + I.fin + ',.72)');
    c.fillStyle = tg;
    c.beginPath(); c.moveTo(0, -H * 0.2);
    c.quadraticCurveTo(TL * 0.4, -H * 0.5, TL, -H * 1.05);
    c.quadraticCurveTo(TL * 0.68, -H * 0.3, TL * 0.58, 0);
    c.quadraticCurveTo(TL * 0.68, H * 0.3, TL, H * 1.05);
    c.quadraticCurveTo(TL * 0.4, H * 0.5, 0, H * 0.2);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(' + I.ray + ',.34)'; c.lineWidth = lw * 0.7;
    c.beginPath();
    for (k = -4; k <= 4; k++) {
      var tt = k / 4;
      c.moveTo(TL * 0.04, H * 0.16 * tt);
      c.lineTo(TL * (0.6 + 0.36 * Math.abs(tt)), H * 1.0 * tt);
    }
    c.stroke();
    c.restore();

    /* the fins behind the body */
    var dx = -0.3 * L;
    fin([[dx, topY(dx) + 1], [dx + 0.04 * L, topY(dx) - H * 0.95], [dx + 0.2 * L, topY(dx + 0.2 * L) - H * 0.7],
         [dx + 0.3 * L, topY(dx + 0.3 * L) - H * 0.12], [dx + 0.34 * L, topY(dx + 0.34 * L) + 1]]);
    x = 0.3 * L;                                        // the adipose: a small fleshy lobe, no rays
    c.fillStyle = gold ? '#c96c0a' : '#2f5878';
    c.beginPath(); c.moveTo(x - 0.06 * L, topY(x - 0.06 * L) + 0.5);
    c.quadraticCurveTo(x, topY(x) - H * 0.38, x + 0.08 * L, topY(x + 0.08 * L) + 0.5); c.fill();
    x = 0.18 * L;                                       // the anal fin
    fin([[x, botY(x) - 1], [x + 0.03 * L, botY(x) + H * 0.4], [x + 0.12 * L, botY(x + 0.12 * L) + H * 0.36],
         [x + 0.17 * L, botY(x + 0.17 * L) + H * 0.08], [x + 0.19 * L, botY(x + 0.19 * L) - 1]]);
    x = -0.1 * L;                                       // the pelvic fin
    fin([[x, botY(x) - 1], [x + 0.05 * L, botY(x) + H * 0.36], [x + 0.16 * L, botY(x + 0.16 * L) + H * 0.3],
         [x + 0.15 * L, botY(x + 0.15 * L) + H * 0.04], [x + 0.13 * L, botY(x + 0.13 * L) - 1]]);

    /* the body: dark back, silver flank, white belly */
    var g = c.createLinearGradient(0, -H, 0, H * 0.9);
    g.addColorStop(0, I.back); g.addColorStop(0.3, I.mid); g.addColorStop(0.52, I.flank);
    g.addColorStop(0.78, I.belly); g.addColorStop(1, mixHex(I.belly, I.mid, 0.25));
    c.fillStyle = g; body(); c.fill();

    c.save(); body(); c.clip();
    c.lineCap = 'round';
    /* the light along the flank, and the sheen scales throw */
    c.strokeStyle = 'rgba(' + I.sheen + ',.4)'; c.lineWidth = H * 0.38;
    c.beginPath();
    for (k = 0; k <= 10; k++) { x = -0.6 * L + 1.05 * L * k / 10; c.lineTo(x, yc(x) - H * 0.08); }
    c.stroke();
    /* the scales, small and in rows, catching the light as a mesh */
    c.strokeStyle = gold ? 'rgba(255,246,200,.3)' : 'rgba(240,250,255,.26)'; c.lineWidth = lw * 0.6;
    var sr = H * 0.17;
    c.beginPath();
    for (var row = -3; row <= 3; row++) {
      for (x = -0.5 * L + (row & 1) * sr; x < x1; x += sr * 1.6) {
        var yy = yc(x) + row * sr * 1.05;
        c.moveTo(x + sr * 0.9, yy - sr * 0.55);
        c.quadraticCurveTo(x + sr * 1.5, yy, x + sr * 0.9, yy + sr * 0.55);
      }
    }
    c.stroke();
    /* the char's pale spots, along the back and the upper flank */
    if (!gold) {
      c.fillStyle = 'rgba(' + I.spot + ',.55)';
      for (k = 0; k < 9; k++) {
        x = -0.5 * L + k * 0.105 * L;
        c.beginPath(); c.arc(x, yc(x) - H * (0.42 + 0.18 * ((k * 7) % 3) / 2), H * 0.075, 0, 6.2832); c.fill();
      }
    }
    /* the lateral line, gill to tail */
    c.strokeStyle = 'rgba(' + I.line + ',.4)'; c.lineWidth = lw * 0.8;
    c.beginPath();
    for (k = 0; k <= 10; k++) { x = -0.6 * L + 1.1 * L * k / 10; c.lineTo(x, yc(x) - H * (0.2 - 0.12 * k / 10)); }
    c.stroke();
    /* the gill cover, and its lit edge */
    x = -0.6 * L;
    c.strokeStyle = 'rgba(' + I.line + ',.55)'; c.lineWidth = lw * 1.1;
    c.beginPath(); c.moveTo(x - 0.02 * L, topY(x) + H * 0.1);
    c.quadraticCurveTo(x + 0.1 * L, yc(x) + H * 0.1, x - 0.02 * L, botY(x) - H * 0.05); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = lw * 0.7;
    c.beginPath(); c.moveTo(x + 0.03 * L, topY(x) + H * 0.25);
    c.quadraticCurveTo(x + 0.14 * L, yc(x) + H * 0.1, x + 0.03 * L, botY(x) - H * 0.15); c.stroke();
    /* wet: a bright streak along the top of the back */
    c.strokeStyle = 'rgba(255,255,255,' + (0.35 + 0.35 * (glint || 0)).toFixed(3) + ')'; c.lineWidth = lw * 1.4;
    c.beginPath();
    for (k = 0; k <= 8; k++) { x = -0.78 * L + 0.9 * L * k / 8; c.lineTo(x, topY(x) + H * 0.2); }
    c.stroke();
    c.restore();

    c.strokeStyle = gold ? 'rgba(120,56,0,.45)' : 'rgba(18,44,66,.45)'; c.lineWidth = lw;
    body(); c.stroke();

    /* the pectoral fin, low behind the gill, clear enough to see the flank through */
    c.save();
    c.translate(-0.56 * L, yc(-0.56 * L) + H * 0.38);
    c.rotate(0.5 + Math.sin(ph - 1.2) * 0.3);
    fin([[0, -H * 0.12], [L * 0.16, -H * 0.2], [L * 0.3, -H * 0.02], [L * 0.2, H * 0.16], [0, H * 0.1]], 0.7);
    c.restore();

    /* the mouth, the nostril and the eye: small, as a fish's are */
    c.strokeStyle = 'rgba(' + I.line + ',.65)'; c.lineWidth = lw;
    c.beginPath(); c.moveTo(x0 + 0.01 * L, yc(x0) + H * 0.06); c.lineTo(x0 + 0.15 * L, H * 0.18); c.stroke();
    var ex = x0 + 0.24 * L, ey = -H * 0.24, er = H * 0.21;
    c.fillStyle = I.iris; c.beginPath(); c.arc(ex, ey, er, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(' + I.line + ',.7)'; c.lineWidth = lw * 0.8; c.stroke();
    c.fillStyle = '#0d141c'; c.beginPath(); c.arc(ex + er * 0.05, ey + er * 0.05, er * 0.6, 0, 6.2832); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(ex - er * 0.25, ey - er * 0.28, er * 0.24, 0, 6.2832); c.fill();
    c.fillStyle = 'rgba(' + I.line + ',.6)';
    c.beginPath(); c.arc(x0 + 0.08 * L, -H * 0.3, H * 0.05, 0, 6.2832); c.fill();
  }

  /* A bubble of trapped air, not a glass marble: it wobbles as it drifts,
     the highlight slides around the inside of the skin as it turns, and
     there are motes caught in it. */


  /* A tongue of blue ice: wind-scoured glacier surface, polished smooth and
     darker than the snow around it. It replaced a pair of posts with
     pennants — those were the one thing on the hill somebody had to have
     put there, and nothing else in this game is man-made.

     Kept as type 'gate' in the code because that is what it is to the
     rules: a thing you steer through for a bonus. */

  /* A fish, not a fish-shaped lozenge. The body flexes in an S that runs
     from the nose back to the tail, the tail follows a beat behind it, and
     the fins trail. A golden one is the same fish with everything turned
     up: longer fins, a brighter flank, and sparks coming off it. */
  return {
    BRIDGE_KINDS: BRIDGE_KINDS,
    CUBE_TONE: CUBE_TONE,
    PICS: PICS,
    ROLL_OUT: ROLL_OUT,
    ROOF_RGB: ROOF_RGB,
    SPRITES_PER_FRAME: SPRITES_PER_FRAME,
    bridgeKind: bridgeKind,
    cubeFaces: cubeFaces,
    drawBridges: drawBridges,
    drawBubble: drawBubble,
    drawClock: drawClock,
    drawCrevasse: drawCrevasse,
    drawDrift: drawDrift,
    drawFind: drawFind,
    drawFind3: drawFind3,
    drawFinish: drawFinish,
    drawFish: drawFish,
    drawGate: drawGate,
    drawGateFronts: drawGateFronts,
    drawGeyser: drawGeyser,
    drawGift: drawGift,
    drawGulls: drawGulls,
    drawKoi: drawKoi,
    drawLantern: drawLantern,
    drawLeapingFish: drawLeapingFish,
    drawNeon: drawNeon,
    drawNunatak: drawNunatak,
    drawRamp: drawRamp,
    drawRock: drawRock,
    drawRollBall: drawRollBall,
    drawRollTracks: drawRollTracks,
    drawRoller: drawRoller,
    drawRushBall: drawRushBall,
    drawShore: drawShore,
    drawSun: drawSun,
    drawTree: drawTree,
    fadeOf: fadeOf,
    findHue: findHue,
    freeAll: freeAll,
    giftPic: giftPic,
    glint4: glint4,
    lanternPic: lanternPic,
    nextOf: nextOf,
    paintGift: paintGift,
    paintGiftIcon: paintGiftIcon,
    paintLantern: paintLantern,
    paintSunFace: paintSunFace,
    paintSunRays: paintSunRays,
    polyPath: polyPath,
    prepBridges: prepBridges,
    prizeFx: prizeFx,
    realFish: realFish,
    rollMorph: rollMorph,
    roofInk: roofInk,
    roofSet: roofSet,
    snowBurst: snowBurst,
    sunPic: sunPic,
    get FADING() { return FADING; }, set FADING(v) { FADING = v; },
    get NEXT() { return NEXT; }, set NEXT(v) { NEXT = v; },
    get spriteBudget() { return spriteBudget; }, set spriteBudget(v) { spriteBudget = v; }
  };
}
