/* ===========================================================
   creatures.js — every creature and skin as Ice Dasher draws it
   -----------------------------------------------------------
   Moved out of game.js unchanged (17 Dec 2026, SYSTEMS 263; the owner:
   "poti sa separi totul in fisiere aparte sa fie comod pe viitor de
   lucrat"): the penguin and the other twenty-five creatures seen from
   above, their skins, the comic's pictures of them, and what is drawn
   on them (hats, scarves, the compass, the shield).

   game.js calls makeCreatures() once while it sets itself up, giving it
   what these painters use from the engine; a few things that change
   while the game runs (the world W, the hill, the graphics levels, the
   context being drawn into) are read through that object at the moment
   of drawing, so they are always what the engine has then. What the
   engine uses from here comes back on the object makeCreatures returns.
   Load this file before game.js.
   =========================================================== */
function makeCreatures(GX) {
  'use strict';
  /* from game.js, as they are there */
  var SOAR_FRAMES = GX.SOAR_FRAMES, clamp = GX.clamp, drawBubble = GX.drawBubble, drawClock = GX.drawClock,
      drawDrift = GX.drawDrift, drawFind = GX.drawFind, drawFind3 = GX.drawFind3, drawFish = GX.drawFish,
      drawGate = GX.drawGate, drawHeart = GX.drawHeart, drawRamp = GX.drawRamp, drawRock = GX.drawRock,
      drawRushBall = GX.drawRushBall, drawTree = GX.drawTree, glint4 = GX.glint4, mixHex = GX.mixHex,
      paintLantern = GX.paintLantern, rr = GX.rr;
  /* read through GX while drawing, as game.js has them then: HILL, LITE, SPARE, W, ctx */
  /* ---- the penguin, flat on its belly, seen from directly above ---- */
  /* What tells one penguin from another when you are looking straight down
     at his back: something round the neck, something on his head, or a light
     of his own. Anything subtler than that is invisible at this size. */
  /* the needle of his compass: at the nearest fish on the hill, north
     anywhere else (a shop card, a comic) */
  function compassNeedle() {
    var nd = -Math.PI / 2 + Math.sin((GX.W ? GX.W.t : 0) * 0.05) * 0.15;
    if (GX.HILL && GX.W && GX.W.objects) {
      var best = 1e9;
      for (var fi = 0; fi < GX.W.objects.length; fi++) {
        var fo = GX.W.objects[fi];
        if ((fo.t !== 'fish' && fo.t !== 'gold') || fo.got || fo.d < GX.W.dist - 10) continue;
        var fdx = fo.x - GX.W.px, fdd = fo.d - GX.W.dist, fq = fdx * fdx + fdd * fdd;
        if (fq < best) { best = fq; nd = Math.atan2(-fdd, fdx) - PENG_ANG; }
      }
    }
    return nd;
  }
  /* the brass compass, centred at (x, y), k its size: Compass wears it on a
     cord */
  function drawCompass(c, x, y, k, accent) {
    var nd = compassNeedle();
    c.save(); c.translate(x, y); c.scale(k, k); c.translate(0, 8);   // its face is drawn round (0, -8): centred on (x, y)
    c.fillStyle = 'rgba(0,0,0,.25)';
    c.beginPath(); c.ellipse(0.8, -7, 6.4, 5.6, 0, 0, 6.2832); c.fill();
    var cgb = c.createLinearGradient(-6, -13, 6, -1);
    cgb.addColorStop(0, '#ffe08a'); cgb.addColorStop(0.5, accent); cgb.addColorStop(1, '#8a5a12');
    c.fillStyle = cgb;
    c.beginPath(); c.ellipse(0, -8, 6.2, 5.6, 0, 0, 6.2832); c.fill();
    c.fillStyle = '#eef3f2';                        // the face under its glass
    c.beginPath(); c.ellipse(0, -8, 4.5, 4, 0, 0, 6.2832); c.fill();
    c.save(); c.translate(0, -8); c.rotate(nd);    // the needle: red to the fish, white behind
    c.fillStyle = '#d8302c';
    c.beginPath(); c.moveTo(4, 0); c.lineTo(0, -1.1); c.lineTo(0, 1.1); c.closePath(); c.fill();
    c.fillStyle = '#9aa3ab';
    c.beginPath(); c.moveTo(-3.4, 0); c.lineTo(0, -1.1); c.lineTo(0, 1.1); c.closePath(); c.fill();
    c.restore();
    c.fillStyle = 'rgba(255,255,255,.55)';          // the glass catching the light
    c.beginPath(); c.ellipse(-1.6, -9.6, 1.8, 1, -0.5, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(90,60,10,.6)'; c.lineWidth = 0.7;
    c.beginPath(); c.ellipse(0, -8, 6.2, 5.6, 0, 0, 6.2832); c.stroke();
    c.restore();
  }
  function drawSkinExtra(c, S) {
    if (!S.accessory || !S.accent) return;
    if (S.accessory === 'scarf') {
      c.fillStyle = S.accent;
      c.beginPath(); c.ellipse(0, -15, 15.5, 7.5, 0, 0, 6.2832); c.fill();
      c.fillStyle = 'rgba(0,0,0,.18)';
      c.beginPath(); c.ellipse(0, -13, 15.5, 5.5, 0, 0, 6.2832); c.fill();
      c.fillStyle = S.accent;                       // two tails streaming behind
      /* a skin may shorten them (the elf's, so they end clear of his shoes) */
      if (S.scarfTail) { c.save(); c.translate(0, -12); c.scale(1, S.scarfTail); c.translate(0, 12); }
      [-1, 1].forEach(function (k) {
        c.beginPath();
        c.moveTo(k * 8, -12);
        c.quadraticCurveTo(k * 17, 6, k * 12, 20);
        c.lineTo(k * 5, 17);
        c.quadraticCurveTo(k * 9, 4, k * 3, -11);
        c.closePath(); c.fill();
        /* knitted in stripes, two pale bands across each tail, and a fringe
           at its end, at any size (they were only there close up) */
        c.save(); c.clip();
        c.fillStyle = 'rgba(255,236,226,.55)';
        [6, 11].forEach(function (yy) {
          c.beginPath(); c.moveTo(k * 2, yy - 1.3); c.lineTo(k * 18, yy - 0.3); c.lineTo(k * 18, yy + 1.3); c.lineTo(k * 2, yy + 0.3); c.closePath(); c.fill();
        });
        c.restore();
        c.strokeStyle = S.accent; c.lineWidth = 0.9; c.lineCap = 'round';
        for (var fr = 0; fr < 4; fr++) {
          c.beginPath(); c.moveTo(k * (5.6 + fr * 1.6), 18 - fr * 0.4); c.lineTo(k * (5.4 + fr * 1.8), 22.5 - fr * 0.3); c.stroke();
        }
      });
      if (S.scarfTail) c.restore();
      c.save();                                       // ribs round the collar, faint at this size
      c.beginPath(); c.ellipse(0, -15, 15.5, 7.5, 0, 0, 6.2832); c.clip();
      c.strokeStyle = 'rgba(110,16,16,.28)'; c.lineWidth = 0.7;
      for (var rb0 = -14; rb0 <= 14; rb0 += 2.6) { c.beginPath(); c.moveTo(rb0, -22); c.lineTo(rb0 + 1.2, -8); c.stroke(); }
      c.restore();
      if (DETAIL) {
        /* the knit: ribs round the collar and down the tails, and a darker
           fold where it wraps */
        c.save();
        c.beginPath(); c.ellipse(0, -15, 15.5, 7.5, 0, 0, 6.2832); c.clip();
        c.strokeStyle = 'rgba(120,20,20,.35)'; c.lineWidth = 0.6;
        for (var rb = -15; rb <= 15; rb += 1.8) {
          c.beginPath(); c.moveTo(rb, -22); c.lineTo(rb + 1.2, -8); c.stroke();
        }
        c.strokeStyle = 'rgba(255,200,200,.25)'; c.lineWidth = 0.5;
        for (rb = -14; rb <= 15; rb += 1.8) {
          c.beginPath(); c.moveTo(rb + 0.6, -22); c.lineTo(rb + 1.8, -8); c.stroke();
        }
        c.restore();
      }
    } else if (S.accessory === 'cap') {
      /* A brass compass on a cord, lying on his back behind the head, and
         its needle pointing at the nearest fish: he knows where the shoals
         are. Off the hill (a shop card, a comic) it settles on north. */
      c.strokeStyle = 'rgba(60,40,20,.7)'; c.lineWidth = 0.9;            // the cord, round his neck
      c.beginPath(); c.moveTo(-8, -15); c.quadraticCurveTo(0, -11.5, 8, -15); c.stroke();
      drawCompass(c, 0, -8, 1, S.accent);
    } else if (S.accessory === 'tusk') {
      /* The one thing that makes a narwhal a narwhal: a tooth, grown out
         through the LEFT side of the upper lip, straight ahead and a touch
         to the left, with the left-handed spiral it is known for. It came
         out of the middle of the crown, like a unicorn's horn. Drawn from
         the lip forward, so the head covers its root. */
      c.save();
      c.translate(-2.2, -41); c.rotate(-0.04);
      var tg = c.createLinearGradient(-2.4, 0, 2.4, 0);
      tg.addColorStop(0, '#d8cdb4'); tg.addColorStop(0.45, S.accent); tg.addColorStop(1, '#c9bc9e');
      c.fillStyle = tg;
      c.beginPath();
      c.moveTo(-2.4, 2); c.lineTo(2.4, 2);
      c.lineTo(0.8, -27); c.quadraticCurveTo(0, -28.4, -0.8, -27);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(110,100,82,.55)'; c.lineWidth = 0.8;
      for (var tw = 0; tw < 6; tw++) {                 // the spiral
        var ty = -1 - tw * 4.4, hw = 2.2 - tw * 0.24;
        c.beginPath(); c.moveTo(-hw, ty); c.lineTo(hw, ty - 2.6); c.stroke();
      }
      c.restore();
    } else if (S.accessory === 'puffin') {
      /* nothing: the puffin's face and bill are his own (bodyPenguin) */
    } else if (S.accessory === 'collar') {
      /* nothing: the emperor's gold is his own ear patch (bodyPenguin) */
    } else if (S.accessory === 'aurora') {
      /* The northern lights across her back: soft bands of green and
         violet, kept inside the body and drifting slowly, a glow rather
         than a line. */
      var ph = (GX.W ? GX.W.t : 0) * 0.035;
      c.save();
      c.beginPath(); c.ellipse(0, -1, 14.5, 19, 0, 0, 6.2832); c.clip();
      c.globalCompositeOperation = 'lighter';
      [['110,255,180', -9, 0], ['150,200,255', -2, 1.7], ['190,130,255', 5, 3.4]].forEach(function (rb) {
        /* each a glow picture laid in (glowAt): 33 gradients a frame were
           a draw each, the slowest creature on a slow phone (24 Nov 2026) */
        var stops = [[0, rb[0], 0.32], [1, rb[0], 0]];
        for (var bx = -15; bx <= 15; bx += 3) {
          var by = rb[1] + Math.sin(bx * 0.16 + ph + rb[2]) * 2.2;
          glowAt(c, bx, by, 6, stops, 1);
        }
      });
      c.restore();
    } else if (S.accessory === 'glow') {
      /* a soap bubble round him: clear, its film banded with the colours
         thin film throws, turning slowly, a window of light on it */
      var bt = (GX.W ? GX.W.t : 0) * 0.02;
      var gg = c.createRadialGradient(0, -6, 26, 0, -6, 46);
      gg.addColorStop(0, 'rgba(200,240,255,0)'); gg.addColorStop(1, 'rgba(200,240,255,.28)');
      c.fillStyle = gg;
      c.beginPath(); c.ellipse(0, -6, 43, 46, 0, 0, 6.2832); c.fill();
      c.lineWidth = 2.4;
      [['255,120,220', 0], ['255,230,120', 1.6], ['120,255,190', 3.2], ['120,200,255', 4.8]].forEach(function (f) {
        c.strokeStyle = 'rgba(' + f[0] + ',.38)';
        c.beginPath(); c.ellipse(0, -6, 42, 45, 0, f[1] + bt, f[1] + bt + 1.5); c.stroke();
      });
      c.strokeStyle = 'rgba(235,250,255,.75)'; c.lineWidth = 1;
      c.beginPath(); c.ellipse(0, -6, 43, 46, 0, 0, 6.2832); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.6)';           // the window, and its little twin
      c.beginPath(); c.ellipse(-22, -36, 8, 4.4, -0.6, 0, 6.2832); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.beginPath(); c.ellipse(25, 22, 4, 2.2, -0.6, 0, 6.2832); c.fill();
    }
  }

  /* One painter, two callers: the live penguin on the hill and the little
     portrait on each shop card. Everything it needs comes in through `o`,
     so the preview does not have to fake a world to borrow the drawing. */
  /* ---- the creatures -------------------------------------------
     All of them are seen from straight above, flat out on their fronts
     with the head forward. What has to read at this size is the
     silhouette and two or three markings; anything finer is mud. */

  /* The penguins, after the owner's pick (12 Nov 2026): each one a real
     species, and all of them tobogganing as penguins really do.
     - The body is a torpedo now, not a ball: the head forward on a short
       neck, the widest point behind the shoulders, tapering to a stiff
       tail. Lying on its belly it is the back you see, glossy and finely
       feathered; the white front shows only at the flanks, and more of it
       on the outside of a turn, where the body rolls up off the snow.
     - It moves the way they do: the feet kick back by turns, the flippers
       row together now and then, a stroke and a slow return.
     - Each skin is a species you could tell from above: Snowcap an Adélie
       (all black head, the white ring round the eye, a stubby black bill,
       pink feet); Mitten a chinstrap (a black cap, white face, the thin
       black strap under the chin); Puffin a puffin, as his name and his
       story say (a pale face, the red-ringed eye, the great banded bill); Bubbles a
       little blue penguin in a real soap bubble; Compass a gentoo (the
       white band over the crown, an orange bill and feet) with a brass
       compass whose needle points at the nearest fish; the Emperor
       larger, gold at the ear fading down the neck, a long black bill with
       its orange streak, black feet; Aurora shaped as a king penguin, with
       the northern lights for its ear patches and across its back.
     The eyes are as they were. */
  var PENGUIN_SP = {
    snowcap: { sp: 'adelie', beak: '#2c2e34', bill: 'short', feet: '#eeaaa6', edge: 'rgba(150,70,70,.5)' },
    mitten:  { sp: 'chinstrap', beak: '#26282e', bill: 'short', feet: '#eeaaa6', edge: 'rgba(150,70,70,.5)' },
    puffin:  { sp: 'puffin', beak: '#e4521c', bill: 'puffin', feet: '#ff7a2a', edge: 'rgba(170,60,10,.5)', ring: '#e8553a' },
    bubbles: { sp: 'little', beak: '#3a3f48', bill: 'short', feet: '#efb6b2', edge: 'rgba(150,80,80,.45)' },
    compass: { sp: 'gentoo', beak: '#f0541c', bill: 'long', feet: '#ff8a2a', edge: 'rgba(170,70,10,.5)' },
    emperor: { sp: 'emperor', beak: '#1f2126', bill: 'long', feet: '#2a2c31', edge: 'rgba(0,0,0,.45)', size: 1.07, stripe: '#ff8a3d' },
    aurora:  { sp: 'king', beak: '#1f2126', bill: 'long', feet: '#2b2d33', edge: 'rgba(0,0,0,.45)', size: 1.03, stripe: '#8ff3ff' }
  };
  /* a penguin's foot, webbed, three round toes; k is the side. Shared with
     the skins that dress his feet, so they keep their shape */
  function penguinFoot(c, k, dx, dy) {
    dx = dx || 0; dy = dy || 0;
    c.beginPath();
    c.moveTo(-2.6 + dx, -3.5 + dy);
    c.quadraticCurveTo(-k * 5.5 + dx, 4 + dy, -k * 4.2 + dx, 11 + dy);
    c.quadraticCurveTo(-k * 3 + dx, 13.2 + dy, -k * 1.6 + dx, 11.4 + dy);
    c.quadraticCurveTo(-k * 0.4 + dx, 14.6 + dy, k * 1.4 + dx, 12.6 + dy);
    c.quadraticCurveTo(k * 3.2 + dx, 14.4 + dy, k * 4.6 + dx, 11.6 + dy);
    c.quadraticCurveTo(k * 6 + dx, 4 + dy, 2.6 + dx, -3.5 + dy);
    c.closePath();
  }
  /* where a penguin's flipper is and how it is turned, rowing now and then
     (k the side, ang his heading), and its outline there: shared with the
     skins that dress his flippers (the captain's sleeves) */
  function penguinFlipperAngle(k, o, ang) {
    var row = Math.pow(Math.max(0, Math.sin((o.gait || 0) * 0.55)), 2);
    return k * (0.3 + 0.8 * row + swing(o, k > 0 ? 0 : 0.4, 0.05)) - (ang || 0) * 0.32 * k;
  }
  function penguinFlipperPose(c, k, o, ang) {
    c.translate(k * 15, -9);
    c.rotate(penguinFlipperAngle(k, o, ang));
  }
  function penguinFlipperPath(c, k) {
    c.beginPath(); c.moveTo(0, -6.5);
    c.quadraticCurveTo(k * 14, -8, k * 22, 2);
    c.quadraticCurveTo(k * 25, 8, k * 19, 9);
    c.quadraticCurveTo(k * 9, 9, 0, 7.5);
    c.closePath();
  }
  function penguinBody(c, more) {                 // round and plump: a cartoon penguin, not a torpedo
    if (!more) c.beginPath();                      // more: add to the path already begun (to clip round him)
    c.moveTo(0, -20);
    c.bezierCurveTo(13, -21.5, 21, -12, 21, -1);
    c.bezierCurveTo(21, 11, 15, 21, 7, 24);
    c.quadraticCurveTo(0, 27, -7, 24);
    c.bezierCurveTo(-15, 21, -21, 11, -21, -1);
    c.bezierCurveTo(-21, -12, -13, -21.5, 0, -20);
    c.closePath();
  }
  /* a crown of ice crystals round the rim of her head, pointing out:
     over the eyes it hid them, behind them it read as teeth */
  function penguinCrown(c) {
    [-162, -128, -90, -52, -18].forEach(function (deg, ci) {
      var ca = deg * Math.PI / 180, len = ci === 2 ? 8.5 : (ci === 1 || ci === 3 ? 6.5 : 5);
      c.save();
      c.translate(Math.cos(ca) * 10.2, -26 + Math.sin(ca) * 9.6);
      c.rotate(ca + Math.PI / 2);
      var cg2 = c.createLinearGradient(0, 0, 0, -len);
      cg2.addColorStop(0, '#7fd8f0'); cg2.addColorStop(1, '#ffffff');
      c.fillStyle = cg2;
      c.beginPath();
      c.moveTo(-2.2, 0.5); c.lineTo(0, -len); c.lineTo(2.2, 0.5); c.lineTo(0, 2);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(20,60,110,.55)'; c.lineWidth = 0.7; c.stroke();
      c.restore();
    });
  }
  /* Cartoon eyes (owner, 12 Nov 2026: "a bit cuter, like a cartoon"):
     big and glossy, white round a dark iris, two lights in each. They
     still blink, glance at the nearest fish and go wide in a fright. */
  function cuteEyes(c, cy, spread, r, iris) {
    var E = eyeState(), rr = r * Math.min(1.25, E.wide);
    [-1, 1].forEach(function (k) {
      var ex = k * spread, ey = cy;
      c.fillStyle = 'rgba(0,0,0,.22)';
      c.beginPath(); c.ellipse(ex + 0.3, ey + 0.9, rr * 1.04, rr * Math.max(0.3, E.shut), 0, 0, 6.2832); c.fill();
      if (E.shut < 0.3) {                            // a blink: a happy curve
        c.strokeStyle = '#121418'; c.lineWidth = Math.max(1, r * 0.4); c.lineCap = 'round';
        c.beginPath(); c.moveTo(ex - rr * 0.9, ey); c.quadraticCurveTo(ex, ey - rr * 0.6, ex + rr * 0.9, ey); c.stroke();
        return;
      }
      c.fillStyle = '#ffffff';
      c.beginPath(); c.ellipse(ex, ey, rr, rr * 0.96 * E.shut, 0, 0, 6.2832); c.fill();
      c.strokeStyle = 'rgba(20,24,32,.5)'; c.lineWidth = 0.6; c.stroke();
      var px = ex + E.lx * r * 0.28 - k * r * 0.08, py = ey - r * 0.2 + E.ly * r * 0.28;   // looking ahead, a touch inward
      c.fillStyle = iris || '#1c2230';
      c.beginPath(); c.ellipse(px, py, r * 0.64, r * 0.64 * E.shut, 0, 0, 6.2832); c.fill();
      c.fillStyle = '#0b0d12';
      c.beginPath(); c.ellipse(px, py, r * 0.4, r * 0.4 * E.shut, 0, 0, 6.2832); c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(px - r * 0.24, py - r * 0.26, r * 0.24, 0, 6.2832); c.fill();
      c.beginPath(); c.arc(px + r * 0.2, py + r * 0.2, r * 0.11, 0, 6.2832); c.fill();
    });
  }
  var PENG_ANG = 0;                     // his heading, for the compass needle
  function bodyPenguin(c, S, ang, wag, o) {
    PENG_ANG = ang || 0;
    var P = PENGUIN_SP[S.id] || { sp: 'plain', beak: S.trim, bill: 'short', feet: S.trim, edge: S.trimEdge };
    if (S.spOver) { var P2 = {}, pk; for (pk in P) P2[pk] = P[pk]; for (pk in S.spOver) P2[pk] = S.spOver[pk]; P = P2; }
    var g = o.gait || 0, turn = clamp(o.turn || 0, -1, 1), k;
    c.save();
    if (P.size) c.scale(P.size, P.size);

    /* the flippers: held out a little back, and now and then both rowing
       hard against the snow, a stroke and a slow return */
    [-1, 1].forEach(function (k) {
      c.save();
      penguinFlipperPose(c, k, o, ang);
      var fg = c.createLinearGradient(0, -5, k * 28, 12);
      fg.addColorStop(0, S.flipper[0]); fg.addColorStop(0.6, S.flipper[1]); fg.addColorStop(1, S.flipper[2]);
      c.fillStyle = fg;
      c.beginPath();                                   // short and plump, a rounded paddle
      c.moveTo(0, -6.5);
      c.quadraticCurveTo(k * 14, -8, k * 22, 2);
      c.quadraticCurveTo(k * 25, 8, k * 19, 9);
      c.quadraticCurveTo(k * 9, 9, 0, 7.5);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(170,198,230,.45)'; c.lineWidth = 1.3;  // its lit leading edge
      c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(k * 14, -7.5, k * 21.5, 2); c.stroke();
      c.fillStyle = 'rgba(244,250,255,.55)';           // white on its trailing edge, underneath
      c.beginPath(); c.moveTo(k * 4, 7); c.quadraticCurveTo(k * 12, 8, k * 19, 8.4); c.quadraticCurveTo(k * 12, 6, k * 4, 5.6); c.closePath(); c.fill();
      c.restore();
    });

    /* the feet, kicking back by turns: a push and a slow draw up */
    [-1, 1].forEach(function (k) {
      var kick = Math.max(0, Math.sin(g + (k > 0 ? 0 : Math.PI)));
      c.save();
      c.translate(k * 8.5, 22 + kick * 4.5);
      c.rotate(k * (0.25 + 0.35 * kick));
      c.fillStyle = P.feet;
      penguinFoot(c, k); c.fill();
      c.strokeStyle = P.edge; c.lineWidth = 1; c.stroke();
      c.restore();
    });

    /* the short stiff tail, between the feet */
    c.fillStyle = S.body[2];
    c.beginPath(); c.moveTo(-4.5, 22); c.quadraticCurveTo(0, 33, 4.5, 22); c.closePath(); c.fill();

    /* the white front, showing at the flanks: more on the outside of a
       turn, where he rolls up off the snow */
    [-1, 1].forEach(function (k) {
      var up = 0.35 + 0.65 * Math.max(0, -k * turn);
      c.fillStyle = 'rgba(244,250,255,' + (0.55 + 0.35 * up).toFixed(3) + ')';
      c.beginPath();
      c.moveTo(k * 17, -10);
      c.bezierCurveTo(k * (20.5 + 3 * up), -2, k * (19 + 3 * up), 12, k * 8, 24);
      c.bezierCurveTo(k * 14, 12, k * 16.5, 0, k * 15, -10);
      c.closePath(); c.fill();
    });

    var bg = c.createRadialGradient(-7, -12, 4, 0, 0, 33);
    bg.addColorStop(0, S.body[0]); bg.addColorStop(0.55, S.body[1]); bg.addColorStop(1, S.body[2]);
    c.fillStyle = bg;
    penguinBody(c); c.fill();
    c.save();
    c.globalAlpha = 0.2;
    furCoat(c, 0, 16, 17, 22, S.body[0], 7);
    c.globalAlpha = 1;
    c.restore();
    /* the feathers: small, overlapping, in staggered rows like roof tiles,
       every light edge in one stroke and every shadow in another */
    c.save();
    penguinBody(c); c.clip();
    c.lineWidth = 0.8;
    for (var fp = 0; fp < 2; fp++) {
      var fa0 = fp ? 0.6 : 0.5, fa1 = fp ? 2.54 : 2.64, fdy = fp ? 0.8 : 0;
      c.strokeStyle = fp ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.05)';
      c.beginPath();
      for (var fr = 0, fy = -19; fy <= 28; fy += 3.4, fr++) {
        for (var fx = -20 + (fr % 2) * 2.5; fx <= 20; fx += 5) {
          c.moveTo(fx + 2.6 * Math.cos(fa0), fy + fdy + 2.6 * Math.sin(fa0));
          c.arc(fx, fy + fdy, 2.6, fa0, fa1);
        }
      }
      c.stroke();
    }
    if (P.sp === 'emperor' || P.sp === 'king') {      // their pale gold showing at the neck, either side
      var nc = P.neck || (P.sp === 'king' ? '160,230,255' : '255,214,120');   // a skin may tint them (sp)
      [-1, 1].forEach(function (k) {
        var ng = c.createRadialGradient(k * 13, -15, 0, k * 13, -15, 10);
        ng.addColorStop(0, 'rgba(' + nc + ',.55)'); ng.addColorStop(1, 'rgba(' + nc + ',0)');
        c.fillStyle = ng; c.beginPath(); c.arc(k * 13, -15, 10, 0, 6.2832); c.fill();
      });
    }
    c.restore();

    crease(c, 0, -18, 11, 4.5, 0.16);                 // where the head sits on the back
    sheen(c, -7, -8, 7.5, 15, -0.25, 0.14);           // along the back
    sheen(c, 9, 2, 3, 11, 0.2, 0.07);                 // a thin edge on the far side
    var hb = Math.sin(g * 2) * 0.4;                    // the head nodding with the kicks
    function face() {                                  // the head, a quarter bigger than life: a cartoon's
      c.translate(0, -26 + hb); c.scale(1.26, 1.26); c.translate(0, 26 - hb);
    }
    /* what he wears goes on before the head, which sits over it: drawn
       after, the scarf came up over his chin once the head grew */
    if (S.accessory !== 'glow') {
      c.save(); if (S.accessory === 'scarf') c.translate(0, 3);
      drawSkinExtra(c, S); c.restore();
    }
    c.save(); face();
    c.fillStyle = bg;
    c.beginPath(); c.ellipse(0, -26 + hb, 11.5, 10.8, 0, 0, 6.2832); c.fill();
    sheen(c, -3.5, -29 + hb, 5.5, 4, -0.4, 0.18);     // light on the crown
    penguinFace(c, S, P, hb);
    c.fillStyle = P.cheek || 'rgba(255,130,150,.32)';  // rosy cheeks, behind the eyes (a skin may pale them)
    [-1, 1].forEach(function (k) { c.beginPath(); c.ellipse(k * 9.2, -22.2 + hb, 2.6, 1.6, k * 0.5, 0, 6.2832); c.fill(); });
    if (S.accessory === 'aurora') penguinCrown(c);    // behind the eyes, on the back of the head
    cuteEyes(c, -27.2 + hb, 5.6, 3.5, P.eye);
    if (P.ring) {                                     // the puffin's red ring round each eye
      c.strokeStyle = P.ring; c.lineWidth = 0.55;
      [-1, 1].forEach(function (k) { c.beginPath(); c.arc(k * 5.6, -27.2 + hb, 3.5 * 1.04, 0, 6.2832); c.stroke(); });
    }
    c.restore();

    if (S.accessory === 'glow') drawSkinExtra(c, S);
    c.save(); face(); penguinBill(c, S, P, hb); c.restore();
    c.restore();
  }
  /* the marks of each species on the head, under the eyes */
  function penguinFace(c, S, P, hb) {
    var k;
    if (P.sp === 'puffin') {
      /* a puffin's face: pale grey-white from the bill back past the eyes,
         a dark line running back from each eye */
      var pf = c.createRadialGradient(0, -30 + hb, 1, 0, -28 + hb, 10);
      pf.addColorStop(0, '#f6f8fa'); pf.addColorStop(1, '#cdd5de');
      c.fillStyle = pf;
      c.beginPath(); c.ellipse(0, -28.5 + hb, 9.6, 7.4, 0, 0, 6.2832); c.fill();
      c.strokeStyle = 'rgba(70,80,96,.55)'; c.lineWidth = 0.9; c.lineCap = 'round';
      [-1, 1].forEach(function (k) {
        c.beginPath(); c.moveTo(k * 7.6, -25.5 + hb); c.quadraticCurveTo(k * 9.6, -23.5 + hb, k * 10.4, -21.5 + hb); c.stroke();
      });
      return;
    }
    if (P.sp === 'chinstrap') {
      /* a black cap; the face below it white, and the strap under the chin
         showing at each side */
      [-1, 1].forEach(function (k) {
        c.fillStyle = '#f4f7fa';
        c.beginPath();
        c.moveTo(k * 3.5, -33 + hb);
        c.bezierCurveTo(k * 9, -34 + hb, k * 12.5, -29 + hb, k * 11.4, -22.5 + hb);
        c.quadraticCurveTo(k * 8, -20.5 + hb, k * 6, -23 + hb);
        c.quadraticCurveTo(k * 9, -28 + hb, k * 3.5, -33 + hb);
        c.closePath(); c.fill();
        c.strokeStyle = '#1a1c22'; c.lineWidth = 1.1;
        /* the cap's edge round the white face; close up, where the arcs over
           the eyes read as headphones, the strap itself, under the eyes */
        if (!DETAIL) { c.beginPath(); c.moveTo(k * 5, -33.4 + hb); c.quadraticCurveTo(k * 11.6, -31 + hb, k * 11.8, -24 + hb); c.stroke(); }
      });
      if (DETAIL) {
        c.strokeStyle = '#1a1c22'; c.lineWidth = 0.9; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-11.2, -25 + hb); c.quadraticCurveTo(0, -17.2 + hb, 11.2, -25 + hb); c.stroke();
      }
    } else if (P.sp === 'gentoo') {
      /* the white band over the crown, from one eye to the other */
      /* (bowed towards the bill, a bonnet over the crown: bowed the other
         way it sat behind the eyes like a grin) */
      c.fillStyle = '#f6f9fc';
      c.beginPath();
      c.moveTo(-9, -29 + hb);
      c.quadraticCurveTo(0, -34.5 + hb, 9, -29 + hb);
      c.quadraticCurveTo(7.5, -27 + hb, 6, -28.4 + hb);
      c.quadraticCurveTo(0, -31.2 + hb, -6, -28.4 + hb);
      c.quadraticCurveTo(-7.5, -27 + hb, -9, -29 + hb);
      c.closePath(); c.fill();
    } else if (P.sp === 'emperor' || P.sp === 'king') {
      /* the ear patch: deep at the ear, fading down the side of the neck */
      var c0 = P.ear0 || (P.sp === 'king' ? '180,140,255' : '255,150,40'), c1 = P.ear1 || (P.sp === 'king' ? '140,240,255' : '255,214,110');
      [-1, 1].forEach(function (k) {
        var eg = c.createLinearGradient(k * 8, -27 + hb, k * 14, -14);
        eg.addColorStop(0, 'rgba(' + c0 + ',.95)'); eg.addColorStop(0.6, 'rgba(' + c1 + ',.8)'); eg.addColorStop(1, 'rgba(' + c1 + ',0)');
        c.fillStyle = eg;
        c.beginPath();
        c.moveTo(k * 9.8, -26 + hb);
        c.bezierCurveTo(k * 13, -27 + hb, k * 15, -20, k * 14.5, -13);
        c.quadraticCurveTo(k * 11, -16, k * 8.4, -21 + hb);
        c.closePath(); c.fill();
      });
    }
  }
  /* the bill, in each species' own shape and colour */
  function penguinBill(c, S, P, hb) {
    if (P.bill === 'puffin') {
      /* The puffin's bill from above: a deep wedge, orange-red, a ridge
         down its middle, the grey plate at its root and the yellow rosette
         at each corner of the mouth. Stripes across it, in any shape,
         read as a hat from up here. */
      var y1 = -33 + hb, L2 = 8.6, W3 = 4.2;
      var pb = function (cc) {
        cc.beginPath();
        cc.moveTo(-W3, y1 + 0.8);
        cc.quadraticCurveTo(-W3 * 0.8, y1 - L2 * 0.6, -0.6, y1 - L2);
        cc.quadraticCurveTo(0, y1 - L2 - 0.6, 0.6, y1 - L2);
        cc.quadraticCurveTo(W3 * 0.8, y1 - L2 * 0.6, W3, y1 + 0.8);
        cc.quadraticCurveTo(0, y1 - 0.6, -W3, y1 + 0.8);
        cc.closePath();
      };
      var bg2 = c.createLinearGradient(-W3, 0, W3, 0);
      bg2.addColorStop(0, '#ff7a3a'); bg2.addColorStop(0.5, '#e8501e'); bg2.addColorStop(1, '#b8360f');
      c.save();
      pb(c); c.fillStyle = bg2; c.fill();
      c.clip();
      c.fillStyle = '#6f8196';                        // the grey plate at its root
      c.beginPath(); c.ellipse(0, y1 + 0.4, W3 * 1.05, 2.2, 0, 0, 6.2832); c.fill();
      c.restore();
      pb(c); c.strokeStyle = 'rgba(90,30,10,.6)'; c.lineWidth = 0.7; c.stroke();
      c.strokeStyle = 'rgba(255,220,180,.75)'; c.lineWidth = 0.7;  // the ridge, lit
      c.beginPath(); c.moveTo(-0.4, y1 - 1.6); c.lineTo(-0.2, y1 - L2 + 0.8); c.stroke();
      c.fillStyle = '#ffd23a';                        // the rosettes at the gape
      [-1, 1].forEach(function (k) { c.beginPath(); c.ellipse(k * (W3 + 0.6), y1 + 1, 1.1, 0.8, 0, 0, 6.2832); c.fill(); });
      return;
    }
    var L = P.bill === 'long' ? 8.5 : P.bill === 'stout' ? 6 : 5, W2 = P.bill === 'long' ? 2.3 : P.bill === 'stout' ? 3.4 : 2.8;
    var y0 = -33.5 + hb, tip = y0 - L;       // small and rounded, a cartoon's
    function shape(cc) {
      cc.beginPath();
      cc.moveTo(-W2, y0 + 0.6); cc.quadraticCurveTo(-W2 * 0.75, y0 - L * 0.55, -0.4, tip + 0.4);
      cc.quadraticCurveTo(0, tip - 0.4, 0.4, tip + 0.4);
      cc.quadraticCurveTo(W2 * 0.75, y0 - L * 0.55, W2, y0 + 0.6);
      cc.quadraticCurveTo(0, y0 - 0.8, -W2, y0 + 0.6);
      cc.closePath();
    }
    var bk = c.createLinearGradient(-W2, 0, W2, 0);
    bk.addColorStop(0, mixHex(P.beak, '#ffffff', 0.25)); bk.addColorStop(0.5, P.beak); bk.addColorStop(1, mixHex(P.beak, '#000000', 0.25));
    c.fillStyle = bk; shape(c); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.6; c.stroke();
    if (P.stripe) {                                   // the streak along the lower mandible, showing each side
      c.strokeStyle = P.stripe; c.lineWidth = 1.1; c.lineCap = 'round';
      [-1, 1].forEach(function (k) {
        c.beginPath(); c.moveTo(k * W2 * 0.85, y0 - 0.2); c.quadraticCurveTo(k * W2 * 0.6, y0 - L * 0.5, k * 0.6, tip + L * 0.25); c.stroke();
      });
    }
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.6;   // light along the ridge
    c.beginPath(); c.moveTo(0.5, y0 - 1); c.quadraticCurveTo(0.9, y0 - L * 0.5, 0.2, tip + 1); c.stroke();
    if (DETAIL) {                                     // close up: nostrils and the gape
      c.fillStyle = 'rgba(0,0,0,.5)';
      [-1, 1].forEach(function (k) { c.beginPath(); c.ellipse(k * W2 * 0.45, y0 - L * 0.35, 0.5, 0.25, k * 1.2, 0, 6.2832); c.fill(); });
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.45;
      c.beginPath(); c.moveTo(-W2 * 0.8, y0); c.quadraticCurveTo(-W2 * 0.3, y0 - L * 0.6, 0, tip + 0.8); c.stroke();
    }
  }

  /* ---- what separates an animal from a shape ------------------
     Three things, in order of how much they buy you: eyes, a coat that
     breaks the outline, and toes. A perfectly smooth vector edge is the
     single biggest tell that you are looking at a drawing, so the furred
     animals get their silhouette broken up and the sleek ones get a wet
     sheen instead. Everything here is deterministic — a creature must not
     shimmer from frame to frame. */

  /* Stable per-strand jitter for fur and feathers: the same strand lands in
     the same place every frame. It was called frnd, and so was the look's
     random generator added beside it — JavaScript keeps the LAST of two
     functions with one name, so every puff, flake and streak quietly got
     this hash instead of a random number and came out in the same place
     every time. One name each now. */
  function strandJit(i, k) {
    var x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  /* A furred edge, not a fringe of spikes. The first attempt used forty
     long strands and every one of them read separately — the polar bear
     came out looking like a sea urchin. Fur at this size is DENSE, SHORT
     and barely darker than the coat: what the eye picks up is a softened,
     slightly uneven outline, never an individual hair. */
  function furRing(c, cy, rx, ry, n, len, dark, light, seed) {
    var i, a, ca, sa, bx, by, nx, ny, L, w;
    c.save();
    c.lineCap = 'round';
    for (var pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? light : dark;
      c.globalAlpha = pass ? 0.5 : 0.65;
      c.lineWidth = pass ? 1.3 : 1.9;
      for (i = 0; i < n; i++) {
        a = (i + (pass ? 0.5 : 0)) / n * 6.2832;
        ca = Math.cos(a); sa = Math.sin(a);
        bx = ca * rx; by = cy + sa * ry;
        nx = ca / rx; ny = sa / ry;
        L = Math.sqrt(nx * nx + ny * ny) || 1;
        nx /= L; ny /= L;
        w = len * (0.5 + strandJit(i, seed + pass) * 0.7);
        c.beginPath();
        c.moveTo(bx - nx * w, by - ny * w);
        c.lineTo(bx + nx * w * 0.9, by + ny * w * 0.9);
        c.stroke();
      }
    }
    c.restore();
  }

  /* Fur lying on the back. Every stroke used to be vertical, which on a
     pale animal read as wax running down it; they lie along the body's own
     radius now, the way a coat actually sits, and they are short. */
  function furCoat(c, cy, rx, ry, n, tone, seed) {
    c.save();
    c.strokeStyle = tone; c.lineWidth = 1.3; c.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      var a = strandJit(i, seed) * 6.2832;
      var d = 0.3 + strandJit(i, seed + 3) * 0.62;
      var x = Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
      /* Flowing back from the head rather than out from the middle: taking
         the centre as the origin made every stroke point at it and the
         whole coat read as a starburst. */
      var hx = 0, hy = cy - ry * 1.15;
      var ox = x - hx, oy = y - hy;
      var m = Math.sqrt(ox * ox + oy * oy) || 1;
      ox /= m; oy /= m;
      var L = 2.6 + strandJit(i, seed + 7) * 3.4;
      c.beginPath();
      c.moveTo(x - ox * L, y - oy * L);
      c.lineTo(x + ox * L, y + oy * L);
      c.stroke();
    }
    c.restore();
  }

  /* Eyes do more for this than everything else put together. Placed on the
     sides of the head for prey, further forward for a hunter. */
  /* What the eyes are doing, set by drawPenguin for the animal on the hill
     and null for a portrait: a blink now and then, a glance at the nearest
     fish, wide with alarm for a moment after a close call. */
  var EYE = null;
  /* Close-up detail: on when a comic paints a creature large. At the size
     it rides the hill a beak is a triangle and nothing finer would show;
     four times bigger, the triangle is all you see. */
  var DETAIL = false;
  function eyeState() {
    return EYE || { shut: 1, wide: 1, lx: 0, ly: 0 };
  }
  function eyes(c, cy, spread, up, r, dark) {
    var E = eyeState(), rr = r * E.wide;
    [-1, 1].forEach(function (k) {
      var ex = k * spread, ey = cy - up;
      c.fillStyle = 'rgba(0,0,0,.22)';
      c.beginPath(); c.ellipse(ex, ey + 0.8, rr * 1.35, rr * 1.2 * Math.max(0.35, E.shut), 0, 0, 6.2832); c.fill();
      if (E.wide > 1.05) {                           // the whites, showing in alarm
        c.fillStyle = 'rgba(255,255,255,' + Math.min(0.95, (E.wide - 1) * 2.4).toFixed(3) + ')';
        c.beginPath(); c.ellipse(ex, ey, rr * 1.3, rr * 1.25, 0, 0, 6.2832); c.fill();
      }
      if (E.shut < 0.3) {                            // a blink: the lid, a line
        c.strokeStyle = dark || '#121418'; c.lineWidth = Math.max(1, r * 0.55); c.lineCap = 'round';
        c.beginPath(); c.moveTo(ex - rr, ey); c.quadraticCurveTo(ex, ey + rr * 0.45, ex + rr, ey); c.stroke();
        return;
      }
      var px = ex + E.lx * r * 0.35, py = ey + E.ly * r * 0.35;   // a glance
      c.fillStyle = dark || '#121418';
      c.beginPath(); c.ellipse(px, py, rr, rr * 0.95 * E.shut, 0, 0, 6.2832); c.fill();
      if (DETAIL) {
        /* close up: a dark brown iris round the pupil, a wet rim, and two
           lights — a window and the sky */
        var ig = c.createRadialGradient(px, py, rr * 0.2, px, py, rr * 0.82);
        ig.addColorStop(0, '#0a0b0d'); ig.addColorStop(0.45, '#0a0b0d');
        ig.addColorStop(0.5, '#4a2c1a'); ig.addColorStop(1, '#2a1a10');
        c.fillStyle = ig;
        c.beginPath(); c.ellipse(px, py, rr * 0.82, rr * 0.78 * E.shut, 0, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = rr * 0.12;
        c.beginPath(); c.ellipse(px, py, rr * 0.96, rr * 0.91 * E.shut, 0, 3.6, 5.9); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.55)';
        c.beginPath(); c.arc(px + rr * 0.32, py + rr * 0.3, rr * 0.13, 0, 6.2832); c.fill();
      }
      c.fillStyle = 'rgba(255,255,255,.85)';         // catchlight, same side on both
      c.beginPath(); c.arc(px - rr * 0.34, py - rr * 0.34, rr * 0.34, 0, 6.2832); c.fill();
    });
  }

  /* Three toes and a claw apiece: a paw without them is a mitten. */
  function toes(c, k, r, tone, claw) {
    c.fillStyle = tone;
    for (var i = -1; i <= 1; i++) {
      var a = i * 0.55;
      var x = Math.sin(a) * r * 0.62, y = -Math.cos(a) * r * 0.95;
      c.beginPath(); c.ellipse(x, y, r * 0.3, r * 0.34, a, 0, 6.2832); c.fill();
    }
    if (!claw) return;
    c.strokeStyle = claw; c.lineWidth = 1.3; c.lineCap = 'round';
    for (i = -1; i <= 1; i++) {
      var a2 = i * 0.55;
      var x2 = Math.sin(a2) * r * 0.62, y2 = -Math.cos(a2) * r * 0.95;
      c.beginPath();
      c.moveTo(x2, y2 - r * 0.18);
      c.lineTo(x2 + Math.sin(a2) * r * 0.3, y2 - r * 0.5);
      c.stroke();
    }
  }

  /* Light off the top left, and a soft dark crease where one mass sits on
     another. Between them they turn a flat blob into something with a back
     and a head. */
  function sheen(c, x, y, rx, ry, rot, a) {
    c.fillStyle = 'rgba(255,255,255,' + a + ')';
    c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 6.2832); c.fill();
  }
  function crease(c, x, y, rx, ry, a) {
    c.fillStyle = 'rgba(0,0,0,' + a + ')';
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832); c.fill();
  }

  /* A white animal on white snow has no silhouette at all unless you draw
     it one. Dark creatures leave `outline` off and get nothing. */
  function edge(c, S, w) {
    if (!S.outline) return false;
    c.strokeStyle = S.outline; c.lineWidth = w || 2.2;
    return true;
  }

  /* An animal drawn as separate closed shapes reads as separate shapes: a
     circle for the head, ovals for the paws, all sitting beside each other.
     These build the whole creature as ONE path out of overlapping lumps,
     then stroke it heavily before filling. The stroke lands on the internal
     seams too, but the fill covers those, so what is left is a single
     unbroken outline round the lot — limbs growing out of the body instead
     of parked next to it. */
  function lump(c, x, y, rx, ry, rot) {
    c.moveTo(x + Math.cos(rot || 0) * rx, y + Math.sin(rot || 0) * rx);
    c.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832);
  }
  function wedge(c, x, y, tipX, tipY, half) {
    c.moveTo(x - half, y);
    c.lineTo(tipX, tipY);
    c.lineTo(x + half, y);
    c.closePath();
  }
  /* A leg described by where it leaves the body and which way it points,
     so the pad can be put on the far end of it. Placing pads relative to
     the leg's CENTRE put every one of them inside the animal. */
  function limbTip(sx, sy, a, len) {
    return [sx + Math.cos(a) * len, sy + Math.sin(a) * len];
  }
  function limb(cc, sx, sy, a, len, wide) {
    lump(cc, sx + Math.cos(a) * len * 0.5, sy + Math.sin(a) * len * 0.5,
         len * 0.5, wide, a);
  }

  /* A leg as it is seen from above, in two parts with a joint between:
     L.sx, L.sy where it leaves the body (inside it, so the join is hidden),
     the upper part (thigh or forearm) at angle a1 for l1, the lower part
     at a2 for l2; w0, wk, w1 its half-width at the root, the joint and the
     foot. Traced as one smooth outline into the same path as the body, so
     it grows out of the animal instead of lying on it. */
  function legPts(L) {
    var kx = L.sx + Math.cos(L.a1) * L.l1, ky = L.sy + Math.sin(L.a1) * L.l1;
    var tx = kx + Math.cos(L.a2) * L.l2, ty = ky + Math.sin(L.a2) * L.l2;
    return { kx: kx, ky: ky, tx: tx, ty: ty };
  }
  function leg(cc, L) {
    var q = legPts(L), am = (L.a1 + L.a2) / 2;
    function side(x, y, a, w, k) { return [x - Math.sin(a) * w * k, y + Math.cos(a) * w * k]; }
    var pts = [
      side(L.sx, L.sy, L.a1, L.w0, 1), side(q.kx, q.ky, am, L.wk, 1), side(q.tx, q.ty, L.a2, L.w1, 1),
      [q.tx + Math.cos(L.a2) * L.w1 * 1.3, q.ty + Math.sin(L.a2) * L.w1 * 1.3],
      side(q.tx, q.ty, L.a2, L.w1, -1), side(q.kx, q.ky, am, L.wk, -1), side(L.sx, L.sy, L.a1, L.w0, -1),
      [L.sx - Math.cos(L.a1) * L.w0, L.sy - Math.sin(L.a1) * L.w0]
    ];
    /* the same turn as the body's ellipses: a leg wound the other way
       cancels where it overlaps the body (the nonzero rule) and leaves a
       hole at the shoulder */
    var area = 0;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], q2 = pts[(i + 1) % pts.length];
      area += p[0] * q2[1] - q2[0] * p[1];
    }
    if (area < 0) pts.reverse();
    smoothClosed(cc, pts);
  }
  /* Inside the silhouette: a soft well where the leg goes under the body,
     and light along the top of it, so it has a round side and a shaded one
     like everything else. */
  function legShade(c, L, well) {
    var q = legPts(L);
    pocket(c, L.sx, L.sy, L.w0 * 1.5, well);
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    /* from partway down the upper leg: begun at the root, inside the body,
       the light ran across the chest as a stripe */
    var ux = L.sx + Math.cos(L.a1) * L.l1 * 0.55, uy = L.sy + Math.sin(L.a1) * L.l1 * 0.55;
    var nx = -Math.sin(L.a2) * L.k, ny = Math.cos(L.a2) * L.k;     // across the leg, outward
    c.strokeStyle = 'rgba(255,244,228,.18)'; c.lineWidth = L.wk * 0.8;
    c.beginPath();
    c.moveTo(ux - nx * L.wk * 0.3, uy - ny * L.wk * 0.3); c.lineTo(q.kx - nx * L.wk * 0.3, q.ky - ny * L.wk * 0.3);
    c.lineTo(q.tx - nx * L.w1 * 0.3, q.ty - ny * L.w1 * 0.3);
    c.stroke();
    c.strokeStyle = 'rgba(30,20,12,.18)'; c.lineWidth = L.wk * 0.6;
    c.beginPath();
    c.moveTo(ux + nx * L.wk * 0.55, uy + ny * L.wk * 0.55); c.lineTo(q.kx + nx * L.wk * 0.55, q.ky + ny * L.wk * 0.55);
    c.lineTo(q.tx + nx * L.w1 * 0.5, q.ty + ny * L.w1 * 0.5);
    c.stroke();
    c.restore();
  }
  /* A cloven hoof on the end of a leg, seen from above: two dark toes side
     by side, lit along their tops, and the dewclaws just behind. */
  function hoof(c, L, S) {
    var q = legPts(L), h = L.hoof;
    c.save();
    c.translate(q.tx, q.ty); c.rotate((L.face === undefined ? L.a2 : L.face) + Math.PI / 2);
    c.fillStyle = S.pawDark;
    [-1, 1].forEach(function (k) {
      c.beginPath(); c.ellipse(k * h * 0.42, -h * 0.25, h * 0.46, h * 0.8, k * 0.12, 0, 6.2832); c.fill();
    });
    c.fillStyle = 'rgba(255,240,220,.22)';
    [-1, 1].forEach(function (k) {
      c.beginPath(); c.ellipse(k * h * 0.42 - h * 0.12, -h * 0.45, h * 0.16, h * 0.4, 0, 0, 6.2832); c.fill();
    });
    c.fillStyle = S.pawDark;
    [-1, 1].forEach(function (k) {
      c.beginPath(); c.ellipse(k * h * 0.55, h * 0.95, h * 0.2, h * 0.24, 0, 0, 6.2832); c.fill();
    });
    c.restore();
  }
  /* A running leg from its root under the body (bx, by) to where the hoof
     is (hx, hy), with a slight bend at the knee or hock (the foreleg's
     knee bends back, the hind leg's hock forward), its hoof facing ahead. */
  function runLegSpec(k, bx, by, hx, hy, w0, w1, hoofR, fore) {
    var dx = hx - bx, dy = hy - by, d = Math.max(2, Math.sqrt(dx * dx + dy * dy)), a = Math.atan2(dy, dx);
    var bend = (fore ? -1 : 1) * k * 0.16 * (dy < 0 ? 1 : -1);
    return { k: k, sx: bx, sy: by, a1: a + bend, l1: d * 0.52, a2: a - bend, l2: d * 0.5,
             w0: w0, wk: (w0 + w1) / 2, w1: w1, hoof: hoofR, face: -Math.PI / 2 };
  }
  /* Drawn under the body: the coat's dark tone, lighter down the side
     the sun is on, and its own outline. */
  function runLeg(c, S, L, tone) {
    c.save();
    c.beginPath(); leg(c, L);
    if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke(); }
    c.fillStyle = tone || S.body[2]; c.fill();
    c.clip();
    var q = legPts(L);
    c.strokeStyle = S.body[1]; c.lineCap = 'round'; c.lineWidth = L.wk * 0.9;
    c.beginPath();
    c.moveTo(L.sx - L.k * 0.8, L.sy); c.lineTo(q.kx - L.k * 0.7, q.ky); c.lineTo(q.tx - L.k * 0.5, q.ty);
    c.stroke();
    c.restore();
  }
  /* The musk ox's skirt of guard hair, from above: wider than the body,
     hanging past it on both sides, its edge a run of soft locks that sway
     as it runs, and longest over the flanks. */
  function oxSkirt(cc, o) {
    var pts = [], N = 30, sway = o && !o.still ? (o.gait || 0) : 0;
    for (var i = 0; i < N; i++) {
      var a = i / N * 6.2832, sx = Math.sin(a), cy = -Math.cos(a);
      var rx = 17.5, ry = 26;
      var lock = (i % 2 ? 1.6 : -0.6) + Math.sin(sway + i) * 0.5 * Math.abs(sx);
      var flank = Math.abs(sx) > 0.5 ? 1.5 : 0;
      pts.push([sx * (rx + lock + flank), 7 + cy * (ry + lock * 0.6)]);
    }
    smoothClosed(cc, pts);
  }
  /* A patch of lighter hair: strong in the middle, fading out to nothing,
     never a hard edge. */
  function softPatch(c, x, y, rx, ry, col) {
    c.save();
    c.translate(x, y); c.scale(1, ry / rx);
    var g = c.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
    g.addColorStop(0, col);
    g.addColorStop(0.6, col.replace(/[\d.]+\)$/, function (a) { return (parseFloat(a) * 0.6).toFixed(3) + ')'; }));
    g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, rx, 0, 6.2832); c.fill();
    c.restore();
  }

  /* The one thing that separates a flat cut-out from something with a
     body: a soft dark rim on the INSIDE of the outline. Stroke the shape
     several times, thick to thin, with the shape itself as the clip —
     only the inner half of each stroke survives, and the edge rolls away
     from the light instead of stopping dead. */
  /* Rim shading for a shape made of several sub-paths. Stroking the path
     would trace the seams BETWEEN the lumps as well, and the body came out
     looking like a stack of discs; filling a darker copy and then a
     slightly smaller bright one can only ever darken the true outer edge. */
  /* One gradient stretched over a whole animal makes a flat shape with a
     sheen on it. Volume comes from shading each MASS separately: light
     catching the near-top of the skull, of the shoulders, of each paw,
     and each one falling away to a shaded rim of its own. Clipped to the
     silhouette so the masses still read as one creature. */
  function sphere(c, x, y, rx, ry, rot, k) {
    var r = Math.max(rx, ry);
    var g = c.createRadialGradient(x - rx * 0.34, y - ry * 0.36, r * 0.12, x, y, r * 1.22);
    g.addColorStop(0,    'rgba(255,255,255,' + (0.62 * k).toFixed(3) + ')');
    g.addColorStop(0.42, 'rgba(255,255,255,' + (0.14 * k).toFixed(3) + ')');
    g.addColorStop(0.72, 'rgba(96,126,160,0)');
    g.addColorStop(1,    'rgba(88,118,152,' + (0.42 * k).toFixed(3) + ')');
    c.save();
    c.translate(x, y); c.rotate(rot || 0); c.translate(-x, -y);
    c.fillStyle = g;
    c.beginPath(); c.ellipse(x, y, rx * 1.16, ry * 1.16, rot || 0, 0, 6.2832); c.fill();
    c.restore();
  }

  function rimShade(c, build, dark, k) {
    /* The ring between the shape and a shrunken copy of it, filled in one
       go with the even-odd rule. The first version punched the inner copy
       out with destination-out, which erased the ANIMAL as well as the
       shade — the body went transparent and the page behind it showed
       through, which is why a black orca came out grey. */
    c.save();
    c.beginPath();
    build(c);                                        // outer
    c.save();
    c.scale(k, k);
    build(c);                                        // inner, same path
    c.restore();
    c.fillStyle = dark;
    c.fill('evenodd');
    c.restore();
  }

  function innerShade(c, build, col, w) {
    c.save();
    c.beginPath(); build(c); c.clip();
    c.strokeStyle = col;
    c.lineJoin = 'round';
    /* Gentle. At full strength this greyed the whole animal out and it
       read as hollow rather than rounded. */
    for (var i = 4; i >= 1; i--) {
      c.globalAlpha = 0.055;
      c.lineWidth = w * i * 0.5;
      c.beginPath(); build(c); c.stroke();
    }
    c.globalAlpha = 1;
    c.restore();
  }

  /* A soft dark well where a limb disappears under the body. Without these
     the legs read as shapes laid on top rather than joints. */
  function pocket(c, x, y, r, col) {
    var g = c.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill();
  }

  /* Overlapping ellipses give a lumpy outline — every lump shows as a
     bulge and the animal reads as a bag of balls. A real contour is one
     flowing line, so these two are traced as a list of points and drawn
     as a smooth closed curve through them. Only half the points are
     written: the other side is the mirror, which is also how you keep a
     creature from drifting lopsided. */
  function smoothClosed(c, pts) {
    var n = pts.length, i, p, q;
    c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
    for (i = 0; i < n; i++) {
      p = pts[i]; q = pts[(i + 1) % n];
      c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    c.closePath();
  }
  function mirrored(half) {
    var out = half.slice(), i;
    for (i = half.length - 2; i >= 1; i--) out.push([-half[i][0], half[i][1]]);
    return out;
  }

  function oneSilhouette(c, S, build, fill) {
    c.beginPath(); build(c);
    if (S.outline) {                                  // outer edge only
      c.save();
      /* A pale animal on pale ice has almost no contrast — in the painting
         this was copied from, the ice is a saturated blue and the white
         reads against it. Ours is a light chute, so the white ones carry a
         heavier line to hold their shape at the size they are played at. */
      c.strokeStyle = S.outline;
      c.lineWidth = S.heavyLine ? 5.2 : 3.6;
      c.lineJoin = 'round';
      c.stroke();
      c.restore();
    }
    c.fillStyle = fill;
    c.beginPath(); build(c); c.fill();
  }

  /* four paws, used by everything that is not a bird */
  function paws(c, S, ang, wag, fx, fy, fr, bx, by, br) {
    [-1, 1].forEach(function (k) {
      c.save();
      c.translate(k * fx, fy);
      c.rotate(k * (0.5 + wag) - ang * 0.3 * k);
      c.fillStyle = S.paw || S.flipper[1];
      c.beginPath(); c.ellipse(0, 0, fr, fr * 1.5, k * 0.3, 0, 6.2832); c.fill();
      if (edge(c, S, 1.8)) c.stroke();
      if (S.claw) toes(c, k, fr, S.pawDark || S.flipper[2], S.claw);
      c.restore();
      c.save();
      c.translate(k * bx, by);
      c.rotate(k * 0.35);
      c.fillStyle = S.pawDark || S.flipper[2];
      c.beginPath(); c.ellipse(0, 0, br, br * 1.4, k * 0.2, 0, 6.2832); c.fill();
      if (edge(c, S, 1.8)) c.stroke();
      c.restore();
    });
  }

  /* Sprawled flat, seen from straight above. The thing that was wrong
     before was the face: from up here you are looking at the top of a
     skull, so there are no eyes to draw. What reads instead is the
     outline, four legs thrown out to the sides, and dark pads and a
     dark nose as the only strong marks on all that white. */
  /* Sprawled flat, straight down on top of him. There are no eyes up
     here — you are looking at the crown of a skull — so what has to do
     the work is the outline, four legs thrown out wide, and the dark
     pads and nose, which are the only strong marks on all that white. */
  /* Sprawled flat, straight down on top of him. There are no eyes up here
     — you are looking at the crown of a skull — so the work is done by the
     outline, four legs thrown wide, and the dark pads and nose, which are
     the only strong marks on all that white. */
  function bodyWalrus(c, S, ang, wag, o) {
    /* (a walrus is all but hairless: thick, creased skin, no fur fringe) */
    [-1, 1].forEach(function (k) {                    // broad front flippers
      c.save();
      c.translate(k * 20, 2);
      c.rotate(k * (0.72 + swing(o, k > 0 ? 0 : Math.PI, 0.19)) - ang * 0.3 * k);
      c.fillStyle = S.flipper[1];
      c.beginPath();
      c.moveTo(0, -9);
      c.quadraticCurveTo(k * 24, -2, k * 20, 15);
      c.quadraticCurveTo(k * 9, 10, 0, 10);
      c.closePath(); c.fill();
      c.restore();
    });
    /* the hind flippers: two broad webbed fans held together behind it,
       sweeping from side to side as one (they were two dark balls) */
    var sw2 = o.still ? 0 : swing(o, 0.6, 0.2) - ang * 0.2;
    c.save();
    c.translate(0, 22); c.rotate(sw2);
    [-1, 1].forEach(function (k) {
      c.save();
      c.translate(k * 5, 0); c.rotate(k * 0.22);
      var fg = c.createLinearGradient(0, 0, 0, 22);
      fg.addColorStop(0, S.body[2]); fg.addColorStop(1, S.flipper[1]);
      c.fillStyle = fg;
      c.beginPath();
      c.moveTo(-k * 3, 0);
      c.quadraticCurveTo(-k * 6, 10, -k * 7.5, 20);
      c.quadraticCurveTo(-k * 4, 23, -k * 1.5, 20.5);
      c.quadraticCurveTo(k * 1, 23.5, k * 3.5, 20.8);
      c.quadraticCurveTo(k * 6.5, 23, k * 9.5, 19.5);
      c.quadraticCurveTo(k * 8, 9, k * 5, 0);
      c.closePath(); c.fill();
      if (edge(c, S, 1.6)) c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 0.9;
      [-4.5, -1.5, 1.8, 5].forEach(function (dx) {
        c.beginPath(); c.moveTo(k * dx * 0.3, 3); c.lineTo(k * dx * 1.05, 19.5); c.stroke();
      });
      c.restore();
    });
    c.restore();
    var bg = c.createRadialGradient(-8, -12, 5, 0, 0, 36);
    bg.addColorStop(0, S.body[0]); bg.addColorStop(0.55, S.body[1]); bg.addColorStop(1, S.body[2]);
    c.fillStyle = bg;
    c.beginPath();                                    // bulky, tapering to the tail
    c.moveTo(0, -18);
    c.bezierCurveTo(19, -21, 25, -6, 23, 9);
    c.bezierCurveTo(21, 23, 11, 28, 0, 28);
    c.bezierCurveTo(-11, 28, -21, 23, -23, 9);
    c.bezierCurveTo(-25, -6, -19, -21, 0, -18);
    c.closePath(); c.fill();
    if (edge(c, S, 2)) c.stroke();
    crease(c, 0, -13, 15, 6, 0.16);                   // fold behind the head
    c.fillStyle = bg;
    c.beginPath(); c.ellipse(0, -23, 16, 12, 0, 0, 6.2832); c.fill();
    sheen(c, -9, -4, 9, 15, -0.2, 0.16);
    /* the tusks, from the upper jaw under the moustache: they point down
       and a little forward, so from above only their lower halves show,
       foreshortened, coming out from under the front of the whisker pad */
    [-1, 1].forEach(function (k) {
      var tg2 = c.createLinearGradient(k * 2, 0, k * 8, 0);
      tg2.addColorStop(0, '#d9cfb6'); tg2.addColorStop(0.5, '#fbf8ee'); tg2.addColorStop(1, '#cfc4a8');
      c.fillStyle = tg2;
      c.beginPath();
      c.moveTo(k * 2.4, -33);
      c.quadraticCurveTo(k * 2.6, -45, k * 2.3, -53);
      c.quadraticCurveTo(k * 3.6, -50, k * 5.4, -33);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(120,100,70,.55)'; c.lineWidth = 0.7; c.stroke();
    });
    c.fillStyle = S.mark;                             // the great whiskery pad
    c.beginPath(); c.ellipse(0, -31, 12, 9, 0, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.1;
    [-1, 1].forEach(function (k) {
      for (var w = 0; w < 3; w++) {
        c.beginPath();
        c.moveTo(k * 4, -31 + w * 3);
        c.lineTo(k * (13 + w * 2), -34 + w * 4);
        c.stroke();
      }
    });
    eyes(c, -26, 11, 0, 1.8);                         // small, sunk in the fat
    /* thick folds of skin across the neck and shoulders, uneven */
    c.lineCap = 'round';
    [[-14, -8, 12, -10, 0.24], [-16, -2, 14, -3, 0.2], [-12, 4, 6, 5, 0.14], [-6, 9, 13, 8, 0.12]].forEach(function (f) {
      c.strokeStyle = 'rgba(70,40,28,' + f[4] + ')'; c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(f[0], f[1]); c.quadraticCurveTo((f[0] + f[2]) / 2, f[1] + 4, f[2], f[3]); c.stroke();
      c.strokeStyle = 'rgba(255,220,200,' + (f[4] * 0.6).toFixed(3) + ')'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(f[0], f[1] - 1.4); c.quadraticCurveTo((f[0] + f[2]) / 2, f[1] + 2.6, f[2], f[3] - 1.4); c.stroke();
    });
    /* the nostrils: two slits on top of the muzzle, not a dark blob */
    c.fillStyle = S.nose;
    [-1, 1].forEach(function (k) {
      c.beginPath(); c.ellipse(k * 1.9, -34.5, 1.5, 0.9, k * 0.5, 0, 6.2832); c.fill();
    });
    if (DETAIL) {
      /* close up: the bristly moustache pads, a dot for every whisker, and
         the nose's nostrils */
      c.fillStyle = 'rgba(70,40,24,.5)';
      [-1, 1].forEach(function (k) {
        for (var wr = 0; wr < 3; wr++) for (var wc = 0; wc < 4; wc++) {
          c.beginPath(); c.arc(k * (4.4 + wc * 1.7), -31.6 + wr * 1.7 + wc * 0.2, 0.32, 0, 6.2832); c.fill();
        }
      });
      c.fillStyle = 'rgba(0,0,0,.55)';
      [-1, 1].forEach(function (k) { c.beginPath(); c.ellipse(k * 1.4, -35.4, 0.7, 0.45, k * 0.6, 0, 6.2832); c.fill(); });
      c.fillStyle = 'rgba(255,255,255,.28)';
      c.beginPath(); c.ellipse(-0.8, -36.6, 1.4, 0.5, 0, 0, 6.2832); c.fill();
    }
  }

  function bodySeal(c, S, ang, wag, o) {
    /* a sea otter has no front flippers: its forearms are on its chest */
    if (!S.paws) [-1, 1].forEach(function (k) {       // little front flippers
      c.save();
      c.translate(k * 15, 0);
      c.rotate(k * (0.62 + swing(o, k > 0 ? 0 : Math.PI, 0.2)) - ang * 0.3 * k);
      c.fillStyle = S.flipper[1];
      c.beginPath(); c.ellipse(0, 2, 6.5, 12, k * 0.35, 0, 6.2832); c.fill();
      c.restore();
    });
    /* The hind flippers, as a seal's really are: held together behind it,
       pointing back, two broad webbed fans side by side with the digits
       showing as ridges, the body's own colour a shade darker; they sweep
       from side to side together as it undulates. They were two dark blades
       splayed in a V, apart from each other and from the seal. A sea otter
       (on its back) holds its big webbed hind feet up the same way, with
       the flat tail between them. */
    var sweep = o.still ? 0 : swing(o, 0, 0.22) - ang * 0.25;
    c.save();
    c.translate(0, 22);
    c.rotate(sweep);
    if (S.paws) {                                     // the otter's flat tail
      c.fillStyle = S.flipper[1];
      c.beginPath(); c.ellipse(0, 14, 4.2, 11, 0, 0, 6.2832); c.fill();
      if (edge(c, S, 1.4)) c.stroke();
    }
    [-1, 1].forEach(function (k) {
      c.save();
      c.translate(k * (S.paws ? 6.5 : 3.2), 0);
      c.rotate(k * (S.paws ? 0.32 : 0.1) + (o.still ? 0 : k * swing(o, 1.4, 0.06)));
      var fg = c.createLinearGradient(0, 0, 0, 20);
      fg.addColorStop(0, S.body[2]); fg.addColorStop(1, S.flipper[1]);
      c.fillStyle = fg;
      c.beginPath();
      c.moveTo(-k * 1.5, 0);
      c.quadraticCurveTo(-k * 3.5, 9, -k * 4.8, 18);
      c.quadraticCurveTo(-k * 2.6, 20.5, -k * 0.9, 18.6);
      c.quadraticCurveTo(k * 0.6, 21.2, k * 2.2, 18.8);
      c.quadraticCurveTo(k * 4.2, 21, k * 6.4, 17.8);
      c.quadraticCurveTo(k * 5.2, 8, k * 3.4, 0);
      c.closePath(); c.fill();
      if (edge(c, S, 1.4)) c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 0.8;            // the digits
      [-3, -0.9, 1.2, 3.6].forEach(function (dx, di) {
        c.beginPath(); c.moveTo(k * dx * 0.3, 3); c.lineTo(k * dx, 17 + (di % 2)); c.stroke();
      });
      c.restore();
    });
    c.restore();
    var bg = c.createRadialGradient(-7, -12, 4, 0, 0, 32);
    bg.addColorStop(0, S.body[0]); bg.addColorStop(0.55, S.body[1]); bg.addColorStop(1, S.body[2]);
    c.fillStyle = bg;
    c.beginPath();                                    // sleek and tapered
    c.moveTo(0, -24);
    c.bezierCurveTo(13, -26, 18, -10, 17, 6);
    c.bezierCurveTo(16, 20, 9, 27, 0, 27);
    c.bezierCurveTo(-9, 27, -16, 20, -17, 6);
    c.bezierCurveTo(-18, -10, -13, -26, 0, -24);
    c.closePath(); c.fill();
    if (edge(c, S, 2)) c.stroke();
    sheen(c, -5, 2, 6, 18, -0.1, 0.1);                // wet, not furry
    c.fillStyle = 'rgba(0,0,0,.14)';                  // the seal's dappled back
    if (!S.paws) [[-7, -6], [6, -2], [-3, 8], [8, 12], [-8, 15]].forEach(function (q) {
      c.beginPath(); c.ellipse(q[0], q[1], 3.4, 2.6, 0.3, 0, 6.2832); c.fill();
    });
    if (S.paws) {
      /* A sea otter floats on its back with its forepaws on its chest, and
         that is how it rides the hill: short furred forearms coming in from
         the sides, the small dark paws at their ends holding a clam to its
         chest (they were two dark ovals on their own, which read as eyes) */
      var pw = o.still ? 0 : swing(o, 0.5, 0.6);
      if (o.held === 'pebble') {                      // her favourite stone (the comic): smooth, grey, a little shine
        var pg = c.createRadialGradient(-1.6, -12.6 + pw * 0.3, 0.5, 0, -11 + pw * 0.3, 5.2);
        pg.addColorStop(0, '#c3ccd4'); pg.addColorStop(0.6, '#8d99a5'); pg.addColorStop(1, '#5f6b77');
        c.fillStyle = pg;
        c.beginPath(); c.ellipse(0, -11 + pw * 0.3, 5, 3.9, 0.25, 0, 6.2832); c.fill();
      } else {
        c.fillStyle = '#efe6d6';                      // the clam
        c.beginPath(); c.ellipse(0, -11 + pw * 0.3, 4.6, 3.6, 0, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(120,100,80,.6)'; c.lineWidth = 0.6;
        for (var cr = -2; cr <= 2; cr++) {
          c.beginPath(); c.moveTo(cr * 1.4, -8 + pw * 0.3); c.lineTo(cr * 0.5, -13.6 + pw * 0.3); c.stroke();
        }
      }
      [-1, 1].forEach(function (k) {
        var px2 = k * 4.6, py2 = -11.5 + pw * (k > 0 ? 0.6 : -0.6);
        c.lineCap = 'round';
        c.strokeStyle = S.outline || S.body[2]; c.lineWidth = 6.4;
        c.beginPath(); c.moveTo(k * 14, -4); c.quadraticCurveTo(k * 11, -12, px2 + k * 1.5, py2); c.stroke();
        c.strokeStyle = S.body[1]; c.lineWidth = 5;
        c.beginPath(); c.moveTo(k * 14, -4); c.quadraticCurveTo(k * 11, -12, px2 + k * 1.5, py2); c.stroke();
        c.fillStyle = S.paws;
        c.beginPath(); c.ellipse(px2, py2, 2.8, 2.4, k * 0.5, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 0.5;    // the folded digits
        for (var dg = -1; dg <= 1; dg++) {
          c.beginPath(); c.moveTo(px2 - k * 1.6, py2 + dg * 0.9); c.lineTo(px2 - k * 0.2, py2 + dg * 1.1); c.stroke();
        }
      });
    }
    crease(c, 0, -19, 11, 5, 0.14);
    c.fillStyle = bg;
    c.beginPath(); c.ellipse(0, -28, 13, 12, 0, 0, 6.2832); c.fill();
    if (edge(c, S, 1.8)) c.stroke();
    if (S.paws) {
      /* a sea otter's head is pale, grizzled cream, the brown of the body
         ending at the neck */
      c.save();
      c.beginPath(); c.ellipse(0, -28, 13, 12, 0, 0, 6.2832); c.clip();
      softPatch(c, 0, -30, 13, 11, 'rgba(232,214,188,.85)');
      c.fillStyle = 'rgba(255,255,255,.25)';
      for (var gz = 0; gz < 14; gz++) {
        var ga = gz * 2.4, gr = 3 + (gz % 4) * 2.2;
        c.beginPath(); c.ellipse(Math.cos(ga) * gr, -29 + Math.sin(ga) * gr * 0.8, 0.5, 1.4, ga, 0, 6.2832); c.fill();
      }
      c.restore();
    }
    sheen(c, -4, -32, 6, 4.5, -0.4, 0.18);
    c.fillStyle = S.mark;
    c.beginPath(); c.ellipse(0, -36, 7, 5.5, 0, 0, 6.2832); c.fill();
    if (DETAIL) {
      /* close up: whisker pads either side, dotted where the whiskers grow,
         two V-shaped nostrils and the line of the mouth */
      [-1, 1].forEach(function (k) {
        c.fillStyle = 'rgba(255,255,255,.22)';
        c.beginPath(); c.ellipse(k * 3.4, -35.5, 3.6, 2.8, 0, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(40,50,60,.45)';
        for (var wd = 0; wd < 6; wd++)
          { c.beginPath(); c.arc(k * (2 + (wd % 3) * 1.5), -36.6 + Math.floor(wd / 3) * 1.6, 0.32, 0, 6.2832); c.fill(); }
      });
      c.fillStyle = S.nose;
      c.beginPath(); c.ellipse(0, -39.2, 3.3, 2.5, 0, 0, 6.2832); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.beginPath(); c.ellipse(-1, -40.2, 1.2, 0.6, -0.3, 0, 6.2832); c.fill();
      c.strokeStyle = '#0d1014'; c.lineWidth = 0.6;
      [-1, 1].forEach(function (k) {
        c.beginPath(); c.moveTo(k * 0.6, -39.6); c.lineTo(k * 1.8, -38.4); c.lineTo(k * 2.2, -39.8); c.stroke();
      });
      c.strokeStyle = 'rgba(30,38,46,.55)'; c.lineWidth = 0.55;
      c.beginPath(); c.moveTo(0, -37.4); c.lineTo(0, -34.6); c.moveTo(-2.4, -33.6); c.quadraticCurveTo(0, -32.4, 2.4, -33.6); c.stroke();
    } else {
      c.fillStyle = S.nose;
      c.beginPath(); c.ellipse(0, -39, 3.2, 2.6, 0, 0, 6.2832); c.fill();
    }
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.1;
    [-1, 1].forEach(function (k) {
      c.beginPath(); c.moveTo(k * 3.5, -37); c.lineTo(k * 15, -41); c.stroke();
      c.beginPath(); c.moveTo(k * 3.5, -35); c.lineTo(k * 15, -35); c.stroke();
      c.beginPath(); c.moveTo(k * 3.5, -33); c.lineTo(k * 13, -29); c.stroke();
    });
    sheen(c, -6, -8, 7, 13, -0.2, 0.12);
    /* The eyes are the whole animal — big, black and wet. */
    eyes(c, -31, 6.6, 0, 2.9);
    sheen(c, 0, -22, 9, 4, 0, 0.16);
  }

  /* ---- reindeer ------------------------------------------------
     The antlers do all the work. Nothing else in the set has anything
     like that shape from above, so he is identifiable in a glance even
     at the size he is actually drawn. */
  /* A beam of tapering segments with tines off it. Built out of round
     lumps it came out as a bunch of grapes; antlers are made of straight
     runs that fork. */
  function beam(cc, pts, w0, w1) {
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      var t = i / Math.max(1, pts.length - 2);
      var ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      var len = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
      lump(cc, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2,
           len * 0.56, w0 + (w1 - w0) * t, ang);
    }
  }
  /* Which headgear the reindeer body is wearing: antlers, or the musk
     ox's horns — a heavy boss across the brow, each horn sweeping out and
     down past the cheek. Set by bodyReindeer before it builds. */
  var hornKind = 'deer';
  function antler(cc, k) {
    if (hornKind === 'ox') {
      /* one smooth horn: the boss broad across the brow, then the horn
         sweeping down past the cheek, narrowing, its tip hooking out and
         up — a tapered band traced as a single outline, not a chain of
         beads, which read as a cloud */
      var spine = [[k * 0.5, -39.5], [k * 7, -41.5], [k * 14, -40], [k * 19, -35.5], [k * 20.5, -29], [k * 18.5, -24], [k * 21.5, -21]];
      var wid = [4.4, 4.6, 4.2, 3.4, 2.6, 1.8, 0.8];
      var L = [], R = [];
      for (var i = 0; i < spine.length; i++) {
        var p0 = spine[Math.max(0, i - 1)], p1 = spine[Math.min(spine.length - 1, i + 1)];
        var dx = p1[0] - p0[0], dy = p1[1] - p0[1], dl = Math.sqrt(dx * dx + dy * dy) || 1;
        var nx = -dy / dl, ny = dx / dl;
        L.push([spine[i][0] + nx * wid[i], spine[i][1] + ny * wid[i]]);
        R.push([spine[i][0] - nx * wid[i], spine[i][1] - ny * wid[i]]);
      }
      var outl = L.concat(R.reverse());
      var area = 0;
      for (i = 0; i < outl.length; i++) {
        var q1 = outl[i], q2 = outl[(i + 1) % outl.length];
        area += q1[0] * q2[1] - q2[0] * q1[1];
      }
      if (area < 0) outl.reverse();
      smoothClosed(cc, outl);
      return;
    }
    var main = [[k * 6, -37], [k * 12, -46], [k * 21, -48], [k * 28, -43], [k * 32, -35]];
    beam(cc, main, 3.6, 2.2);
    beam(cc, [[k * 11, -45], [k * 9, -54], [k * 11, -61]], 2.6, 1.6);   // brow tine
    beam(cc, [[k * 20, -48], [k * 23, -58], [k * 28, -63]], 2.4, 1.5);  // second
    beam(cc, [[k * 28, -43], [k * 37, -46], [k * 42, -41]], 2.2, 1.4);  // and the top
  }

  function bodyReindeer(c, S, ang, wag, o) {
    hornKind = S.horns ? 'ox' : 'deer';
    var ox = !!S.horns;
    /* Up on its legs and running, the way a deer or a musk ox goes down a
       hill — not lying on its belly with its legs thrown out, which is how
       it was drawn, and read as a rug sliding on the ice. From straight
       above you see its back; the legs are under the body, in its shadow,
       and show only where they reach out ahead of the chest and out behind
       the rump. A gallop: the forelegs reach forward together while the
       hind legs drive back (the stretched moment, the body long), then all
       four gather under it (the body short), the lead leg a beat ahead of
       the other. The hooves always point ahead. In the air it stretches out
       as a deer leaps; standing still (a portrait) it stands square. A musk
       ox is all hair and short legs: a heavier, shorter stride, hooves just
       showing out of the skirt. */
    var P = Math.PI, gait = o.gait || 0, lift = o.lift || 0;
    var reach = ox ? 11 : 21, back = ox ? 11 : 21;
    function stride(off) {
      if (o.still) return 0.15;
      if (lift > 0.05) return Math.min(1, 0.4 + lift * 1.2);     // stretched out in the leap
      /* stance is slower than swing: the hoof is planted and goes back
         with the ground for longer than it takes to come forward */
      var a = gait + off;
      return Math.cos(a + 0.3 * Math.sin(a));
    }
    var LEGS = [];
    [-1, 1].forEach(function (k) {
      var fc = stride(k > 0 ? 0.45 : 0), hc = stride(k > 0 ? 0.6 : 0.15);
      var fx = k * (ox ? 11 : 10), hx = k * (ox ? 10.5 : 9.5);
      LEGS.push(runLegSpec(k, fx, -12, fx + k * 1.6, -14 - reach * (0.5 + 0.5 * fc), ox ? 4.8 : 4.2, ox ? 3.4 : 2.5, ox ? 3 : 2.7, true));
      LEGS.push(runLegSpec(k, hx, 22, hx + k * 1.4, 26 + back * (0.5 + 0.5 * hc), ox ? 5.2 : 4.8, ox ? 3.4 : 2.6, ox ? 3 : 2.8, false));
    });
    /* the back flexes with the stride: long when it is stretched out,
       short when it gathers, and it rises a little at each push */
    var flex = o.still ? 0 : (lift > 0.05 ? 0.05 : 0.045 * stride(0.3));
    var narrow = ox ? 1 : 0.84;                      // standing, it is narrower than lying flat
    function build(cc) {
      antler(cc,  1);
      antler(cc, -1);
      cc.save(); cc.scale(1, 1 + flex);
      lump(cc, 0, -34, 8.5, 8, 0);                   // skull
      lump(cc, 0, -42, 5.6, 7, 0);                   // long muzzle
      wedge(cc, 8, -33, 13, -30, 4);                 // ears, low and sideways
      wedge(cc, -8, -33, -13, -30, 4);
      lump(cc, 0, -24, 9 * narrow, 10, 0);           // neck
      lump(cc, 0, -10, 15 * narrow, 15, 0);          // chest
      lump(cc, 0, 8, 14.5 * narrow, 18, 0);          // barrel
      lump(cc, 0, 26, 13.5 * narrow, 13, 0);         // haunches
      if (!ox) lump(cc, 0, 37, 3, 3.8, 0);           // the short tail
      cc.restore();
      if (ox) oxSkirt(cc, o);
    }
    /* the legs first, under the body and darker in its shadow */
    LEGS.forEach(function (L) { runLeg(c, S, L, ox ? S.mark : null); });
    LEGS.forEach(function (L) { hoof(c, L, S); });

    var bg = c.createLinearGradient(-16, -40, 18, 38);
    bg.addColorStop(0, S.bodyTop || '#b78d66');
    bg.addColorStop(0.5, S.body[1]);
    bg.addColorStop(1, S.body[2]);
    oneSilhouette(c, S, build, bg);

    c.save();
    c.beginPath(); build(c); c.clip();
    sphere(c, 0, 4, 15, 30, 0, 0.8);                 // one back, not a set of muscles
    sphere(c, 0, -34, 9, 9, 0, 0.95);                // skull
    sphere(c, 0, -42, 5.6, 7, 0, 0.8);
    /* where the legs go under: a soft shadow along the belly's edge */
    LEGS.forEach(function (L) { pocket(c, L.sx, L.sy, 7, 'rgba(40,26,16,.22)'); });
    /* The pale rump and the pale throat a reindeer has, as hair that
       lightens, not as two stickers: soft-edged, with the coat's own grain
       running through them. */
    softPatch(c, 0, 32, 10, 8, ox ? 'rgba(232,220,200,.5)' : 'rgba(236,224,204,.7)');
    softPatch(c, 0, -25, 7.5, 6.5, 'rgba(232,220,200,.6)');
    if (!ox) softPatch(c, 0, 37.5, 3, 3.6, 'rgba(248,242,232,.85)');
    c.restore();


    if (ox) {
      /* The coat a musk ox is known for, as it really looks: long guard
         hair falling from the spine down over the flanks in a heavy skirt,
         lying in long soft locks that sway as it runs — light on the top of
         each lock, shade between them — and the pale saddle in the middle
         of the back. It was drawn as a comb of separate dark strands
         sticking out of the sides, which looked like nothing that grows. */
      c.save();
      c.beginPath(); oxSkirt(c, o); c.clip();
      c.lineCap = 'round';
      /* many fine, long, uneven strands, parted along the spine and falling
         back and out over the flanks: a texture, not a row of ribs */
      for (var li = 0; li < 64; li++) {
        var side = li % 2 ? 1 : -1;
        var j = strandJit(li * 7 + 3, 5), j2 = strandJit(li * 13 + 1, 7);
        var ly = -18 + (li >> 1) * 1.45 + j2 * 1.2;
        var x0 = side * (1.5 + j * 2.5);
        var x1 = side * (13 + j2 * 6), y1 = ly + 14 + j * 8;
        var sway = o.still ? 0 : Math.sin((o.gait || 0) + ly * 0.12) * 1.2;
        c.strokeStyle = li % 3 === 0 ? 'rgba(200,170,140,.10)' : 'rgba(14,9,5,.12)';
        c.lineWidth = 0.9 + j * 1.3;
        c.beginPath(); c.moveTo(x0, ly);
        c.bezierCurveTo(side * (4 + j * 3), ly + 2, side * (10 + j2 * 3), ly + 6 + j * 3, x1 + sway, y1);
        c.stroke();
      }
      /* the saddle: paler, creamy-brown hair over the middle of the back */
      softPatch(c, 0, 4, 8, 10, 'rgba(196,168,132,.7)');
      /* the hump over the shoulders catching the light */
      softPatch(c, -2, -11, 9, 7, 'rgba(255,236,210,.16)');
      c.restore();
    }
    if (ox) {
      /* The musk ox's horns are horn, not hair: pale cream across the
         boss, darkening down the curve to a near-black tip, ridged where
         they meet on the brow. Tinted with the coat they read as a pair of
         floppy ears (owner, 12 Nov 2026). */
      [-1, 1].forEach(function (k) {
        var hg = c.createLinearGradient(k * 1, -41, k * 21, -22);
        hg.addColorStop(0, '#ece2cb'); hg.addColorStop(0.45, '#cdb894'); hg.addColorStop(0.8, '#8a7152'); hg.addColorStop(1, '#2e241b');
        c.fillStyle = hg;
        c.beginPath(); antler(c, k); c.fill();
        c.strokeStyle = 'rgba(60,44,28,.55)'; c.lineWidth = 0.8; c.stroke();
        c.strokeStyle = 'rgba(120,96,64,.45)'; c.lineWidth = 0.6;              // the ridges on the boss
        for (var rq = 0; rq < 4; rq++) {
          c.beginPath(); c.moveTo(k * (2 + rq * 3), -44 + rq * 0.2); c.quadraticCurveTo(k * (3 + rq * 3), -40, k * (2.4 + rq * 3), -36.5); c.stroke();
        }
        c.strokeStyle = 'rgba(255,250,235,.6)'; c.lineWidth = 1;                // the light along its top
        c.beginPath(); c.moveTo(k * 3, -43); c.quadraticCurveTo(k * 15, -44.5, k * 21.5, -33); c.stroke();
      });
    } else {
      c.fillStyle = S.antler;                        // the antlers, lit on top
      c.globalAlpha = 0.34;
      [-1, 1].forEach(function (k) {
        c.beginPath(); antler(c, k); c.fill();
      });
      c.globalAlpha = 1;
    }

    c.fillStyle = S.mark;                            // muzzle
    c.beginPath(); c.ellipse(0, -45, 5, 5.6, 0, 0, 6.2832); c.fill();
    c.fillStyle = S.nose;
    c.beginPath(); c.ellipse(0, -49, 3.2, 2.6, 0, 0, 6.2832); c.fill();
    if (DETAIL) {                                    // close up: nostrils, a wet light
      c.fillStyle = 'rgba(0,0,0,.55)';
      [-1, 1].forEach(function (k) { c.beginPath(); c.ellipse(k * 1.4, -48.4, 0.7, 0.45, k * 0.5, 0, 6.2832); c.fill(); });
      c.fillStyle = 'rgba(255,255,255,.3)';
      c.beginPath(); c.ellipse(-0.6, -50, 1.2, 0.5, 0, 0, 6.2832); c.fill();
    }
    /* a musk ox's eyes sit low on the cheek, under the boss of the horns
       and inside their curve; up on the brow they peered through the horn
       like goggles in a close-up */
    if (ox) eyes(c, -32.5, 10.6, 0, 1.8, '#20160f');
    else eyes(c, -38, 6.4, 0, 2, '#20160f');
  }

  /* ---- orca ------------------------------------------------------
     Glossy black with white patches: the strongest contrast in the set,
     and the one silhouette with no legs at all. */
  /* A narwhal's spout (the owner, 18 Nov 2026): every so often a blow of
     water out of the blowhole at (0, -27). Seen from straight above the jet
     comes up at us, so it is a bright core over the hole, a cloud of spray
     opening round it and drifting back as she swims on, and drops thrown
     out and falling behind, with the spray's shadow on her back. The
     unicorn's is the same blow in the colours of the rainbow. In a still
     portrait it is shown mid-blow, so the market's window has it. Looks
     only: not at low effects. No randomness: seeded by index. */
  var SPOUT_RB = ['255,90,90', '255,180,58', '255,225,74', '90,208,106', '74,168,255', '154,106,255'];
  function drawSpout(c, o, rainbow) {
    if (GX.SPARE) return;
    var P = 80, p;
    if (o.still) p = 0.42;
    else { var ph = ((o.gait || 0) % P) / P; if (ph > 0.42) return; p = ph / 0.42; }
    var x = 0, y = -27, life = Math.sin(p * Math.PI), drift = p * p * 22;
    var r = 4 + p * 24, cy = y + drift * 0.55, i, sd;
    var seed = function (n) { var v = Math.sin((n + 1) * 12.9898) * 43758.5453; return v - Math.floor(v); };
    /* the spray's shadow on her back and the snow */
    c.fillStyle = 'rgba(25,32,48,' + (0.18 * life).toFixed(3) + ')';
    c.beginPath(); c.ellipse(x + 3.6, cy + 4.6, r * 0.9, r * 0.8, 0, 0, 6.2832); c.fill();
    /* the cloud of spray, pale blue so it shows on snow */
    var mg = c.createRadialGradient(x, cy, 0.5, x, cy, r);
    if (rainbow) {
      mg.addColorStop(0, 'rgba(255,255,255,' + (0.7 * life).toFixed(3) + ')');
      for (var q = 0; q < 6; q++) mg.addColorStop(0.22 + q * 0.12, 'rgba(' + SPOUT_RB[q] + ',' + (0.5 * life).toFixed(3) + ')');
      mg.addColorStop(1, 'rgba(' + SPOUT_RB[5] + ',0)');
    } else {
      mg.addColorStop(0, 'rgba(255,255,255,' + (0.85 * life).toFixed(3) + ')');
      mg.addColorStop(0.5, 'rgba(170,215,245,' + (0.55 * life).toFixed(3) + ')');
      mg.addColorStop(1, 'rgba(150,200,240,0)');
    }
    c.fillStyle = mg; c.beginPath(); c.arc(x, cy, r, 0, 6.2832); c.fill();
    /* streaks of the jet fanning out as it bursts */
    if (p < 0.6) {
      var sk = 1 - p / 0.6;
      c.lineCap = 'round'; c.lineWidth = 1.1;
      for (i = 0; i < 16; i++) {
        sd = seed(i + 40);
        var sa = i / 16 * 6.2832 + sd * 0.4, r0 = r * 0.25, r1 = r * (0.7 + sd * 0.3);
        c.strokeStyle = rainbow ? 'rgba(' + SPOUT_RB[i % 6] + ',' + (0.8 * sk).toFixed(3) + ')' : 'rgba(255,255,255,' + (0.85 * sk).toFixed(3) + ')';
        c.beginPath(); c.moveTo(x + Math.cos(sa) * r0, y + Math.sin(sa) * r0 * 0.85); c.lineTo(x + Math.cos(sa) * r1, y + Math.sin(sa) * r1 * 0.85 + drift * 0.3); c.stroke();
      }
    }
    /* the drops, thrown out all round and carried back */
    for (i = 0; i < 34; i++) {
      sd = seed(i);
      var an = i / 34 * 6.2832 + sd * 0.6, dd = p * (10 + sd * 22);
      var dx = x + Math.cos(an) * dd, dy = y + Math.sin(an) * dd * 0.85 + drift * (0.5 + sd * 0.6);
      var al = life * (0.5 + 0.35 * sd), rr = (1.3 - p * 0.5) * (0.5 + sd * 0.7);
      c.fillStyle = 'rgba(25,32,48,' + (al * 0.25).toFixed(3) + ')';
      c.beginPath(); c.arc(dx + 1, dy + 1.3, rr, 0, 6.2832); c.fill();
      c.fillStyle = 'rgba(' + (rainbow ? SPOUT_RB[i % 6] : (i % 3 ? '178,220,248' : '240,250,255')) + ',' + al.toFixed(3) + ')';
      c.beginPath(); c.arc(dx, dy, rr, 0, 6.2832); c.fill();
      c.strokeStyle = 'rgba(' + (rainbow ? '90,60,140' : '60,120,180') + ',' + (al * 0.5).toFixed(3) + ')'; c.lineWidth = 0.3;
      c.stroke();
      if (!rainbow) {
        c.fillStyle = 'rgba(255,255,255,' + (al * 0.7).toFixed(3) + ')';
        c.beginPath(); c.arc(dx - rr * 0.3, dy - rr * 0.3, rr * 0.3, 0, 6.2832); c.fill();
      }
    }
    /* the jet's core straight over the hole, strongest as it starts */
    var core = Math.max(0, 1 - p * 1.6);
    if (core > 0) {
      c.fillStyle = 'rgba(255,255,255,' + (0.95 * core).toFixed(3) + ')';
      c.beginPath(); c.arc(x, y + drift * 0.2, 2 + 3.6 * core, 0, 6.2832); c.fill();
      c.strokeStyle = 'rgba(' + (rainbow ? '154,106,255' : '120,180,230') + ',' + (0.6 * core).toFixed(3) + ')'; c.lineWidth = 0.6; c.stroke();
    }
  }
  function bodyOrca(c, S, ang, wag, o) {
    var fa = 0.5 + swing(o, 0, 0.16) - ang * 0.3;
    /* She has nothing to paddle with, so the tail does the work: the beat
       runs from the peduncle out to the flukes, a little behind it. */
    var tw = swing(o, 0, 0.3);
    var tw2 = swing(o, -0.7, 0.34);
    function build(cc) {
      lump(cc, 0, -34, 9, 11, 0);                    // blunt head
      lump(cc, 0, -18, 14, 16, 0);                   // shoulders
      lump(cc, 0, 2, 15, 22, 0);                     // the great barrel
      lump(cc, 0, 24, 10, 14, 0);                    // tail stock
      lump(cc, tw * 9, 38, 5, 9, tw);                // peduncle
      lump(cc,  10 + tw2 * 11, 47, 9, 5, 0.5 + tw2); // flukes, trailing the beat
      lump(cc, -10 + tw2 * 11, 47, 9, 5, -0.5 + tw2);
      /* pectoral flippers: an orca's big round paddles; a narwhal's
         small, with the tips turned up */
      var fl = S.mottle ? 13 : 19, fw = S.mottle ? 5 : 7;
      limb(cc,  14, -8,  0.62 + fa * 0.1 + swing(o, 0, 0.1), fl, fw);
      limb(cc, -14, -8,  2.52 - fa * 0.1 - swing(o, Math.PI, 0.1), fl, fw);
      if (!S.mottle) lump(cc, 0, 6, 6, 13, 0);       // the dorsal, edge on
    }

    var bg = c.createLinearGradient(-14, -40, 16, 46);
    /* Taken from the skin rather than written in here. It was hardcoded to
       the orca's own black, which meant anything else sharing this body —
       a narwhal, say — came out an orca in a different name. */
    bg.addColorStop(0, S.body[0]);
    bg.addColorStop(0.4, S.body[1]);
    bg.addColorStop(1, S.body[2]);
    oneSilhouette(c, S, build, bg);

    c.save();
    c.beginPath(); build(c); c.clip();
    sphere(c, 0, -4, 15, 34, 0, 0.22);           // a wet gleam, not a grey wash
    sphere(c, 0, -33, 9, 11, 0, 0.26);
    if (S.mottle) {
      /* A narwhal is not an orca in grey: its back is dark and broken up
         with blotches that thin out and pale towards the flanks, and it
         has no patches round the eyes and no saddle. */
      var MOT = [[-4,-26,2.6],[3,-22,2.2],[-7,-16,2.8],[6,-12,3],[0,-8,2.4],[-9,-4,2.2],
                 [8,0,2.6],[-3,2,3.2],[4,8,2.4],[-8,10,2.6],[9,14,2],[0,16,2.8],
                 [-5,22,2.2],[5,24,2.4],[0,30,2],[-2,-15,1.8],[2,-1,1.6],[-11,6,1.6],[11,-6,1.6]];
      MOT.forEach(function (m) {
        var far = Math.min(1, Math.abs(m[0]) / 12);
        c.fillStyle = S.mottle;
        c.globalAlpha = 0.62 - far * 0.32;
        c.beginPath(); c.ellipse(m[0], m[1], m[2], m[2] * 0.75, m[0] * 0.1, 0, 6.2832); c.fill();
      });
      c.globalAlpha = 1;
    } else {
      /* the eye patches: long white ovals on the sides of the head, behind
         and above the eye, swept back along the body (the white chin is
         underneath and does not show from up here) */
      c.fillStyle = S.mark;
      [-1, 1].forEach(function (k) {
        c.save();
        c.translate(k * 7, -29); c.rotate(-k * 0.18);
        c.beginPath(); c.ellipse(0, 0, 2.6, 6.4, 0, 0, 6.2832); c.fill();
        c.restore();
      });
      /* the saddle behind the dorsal: a pale grey band across the back,
         soft at its edges */
      softPatch(c, 0, 18, 12, 5.5, 'rgba(188,200,212,.75)');
    }
    c.fillStyle = 'rgba(255,255,255,.2)';            // wet shine down the back
    c.beginPath(); c.ellipse(-5, -6, 4.5, 26, -0.04, 0, 6.2832); c.fill();
    if (!S.mottle) {
      /* the dorsal stands up, so from here it is a hard-edged blade */
      c.fillStyle = 'rgba(0,0,0,.45)';
      c.beginPath(); c.ellipse(1.5, 6, 4.5, 13, 0, 0, 6.2832); c.fill();
      c.fillStyle = 'rgba(120,140,164,.5)';
      c.beginPath(); c.ellipse(-1.5, 6, 2.2, 12, 0, 0, 6.2832); c.fill();
    } else {
      /* a narwhal has no fin, only a low ridge along the back: a line of
         light, not a slot */
      c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-0.6, 4); c.quadraticCurveTo(-1, 14, -0.4, 24); c.stroke();
    }
    c.fillStyle = S.nose;                            // the blowhole on top of the head
    c.beginPath(); c.ellipse(0, -27, 1.8, 0.8, 0, 0, 6.2832); c.fill();
    c.restore();

    /* a whale's eyes are small and low on the sides of the head: from
       above they show only at its edges (they sat on the crown, staring
       up, like a cartoon's) */
    eyes(c, -35, 8.2, 0, 1.05, '#05080c');
  
    /* The penguin body calls this from inside itself, so anything on
       another body got no accessory at all — which is why the narwhal
       turned up without the one thing that makes it a narwhal. */
    drawSkinExtra(c, S);
    /* the narwhal's blow (the unicorn paints her own, in rainbow) */
    if (S.id === 'narwhal' && !S.altPaint) drawSpout(c, o, false);
}

  /* ---- the three that run on four soft feet ---------------------
     Each one up on its legs and moving the way the real animal does, the
     legs under the body and in its shadow, showing where they reach out
     ahead and behind; the feet are paws (a hare's long furred hind feet,
     a cat's broad round ones, a lemming's tiny ones), always facing ahead.
     They used to share one body lying on its belly, with paws stuck on
     beside it and the hare's ears pointing forward over its eyes. */

  /* A paw on the end of a leg, seen from above, facing ahead: a furred
     oval (long for a hare's hind foot), toes as soft bumps along the
     front, a little light on top. */
  function pawTop(c, L, S, len, wid, col, toes) {
    var q = legPts(L);
    c.save();
    c.translate(q.tx, q.ty);
    c.rotate(L.face === undefined ? L.a2 + Math.PI / 2 : L.face + Math.PI / 2);
    c.fillStyle = col;
    c.beginPath(); c.ellipse(0, len * 0.15, wid, len * 0.62, 0, 0, 6.2832); c.fill();
    if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 1.1; c.stroke(); }
    if (toes) {
      c.strokeStyle = 'rgba(40,30,24,.35)'; c.lineWidth = 0.7;
      for (var t = -1; t <= 1; t++) {
        c.beginPath(); c.moveTo(t * wid * 0.45, -len * 0.42); c.lineTo(t * wid * 0.42, -len * 0.2); c.stroke();
      }
    }
    c.fillStyle = 'rgba(255,255,255,.22)';
    c.beginPath(); c.ellipse(-wid * 0.3, -len * 0.05, wid * 0.35, len * 0.3, 0, 0, 6.2832); c.fill();
    c.restore();
  }
  /* soft fur lying back along a body, clipped to it */
  /* Short strokes of fur over a body, a light one and a dark one beside it
     every few units. All the light strokes go into one path and all the
     dark into another: stroked one by one they were some 150 separate
     draws a frame, and the phone's graphics chip, not the script, was what
     held the fur-coated creatures back (OPPO A9 2020, 18 Nov 2026, Medium /
     Medium: leopard 35 to 49 fps, hare 47 to 57, lemming 47 to 56). The
     strokes do not touch, so it looks the same. */
  /* build null: drawn inside a clip to the body already made by the caller
     (the bodies draw it last in their own clip: a second clip to the same
     outline was another dear one for the chip) */
  function furStrokes(c, build, x0, x1, y0, y1, light, dark) {
    c.save();
    if (build) { c.beginPath(); build(c); c.clip(); }
    c.lineWidth = 0.9; c.lineCap = 'round';
    for (var pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? dark : light;
      c.beginPath();
      for (var fy = y0; fy <= y1; fy += 4.2) {
        for (var fx = x0; fx <= x1; fx += 4.6) {
          var jx = fx + ((fy * 7 + fx * 3) % 5) * 0.5, jy = fy + ((fx * 5) % 3) * 0.6, tilt = jx * 0.06;
          if (pass) { c.moveTo(jx + 0.9, jy + 0.5); c.lineTo(jx + 0.9 + tilt * 3, jy + 3.7); }
          else { c.moveTo(jx, jy); c.lineTo(jx + tilt * 3, jy + 3.2); }
        }
      }
      c.stroke();
    }
    c.restore();
  }
  /* an eye on the side of the head, seen from above: a dark dome with a
     pale rim and a light in it (hares and lemmings have them high on the
     sides, so from up here they show at the edges of the skull) */
  function sideEyes(c, x, y, r, rim) {
    var E = eyeState();
    [-1, 1].forEach(function (k) {
      var ex = k * x;
      if (rim) {
        c.fillStyle = rim;
        c.beginPath(); c.ellipse(ex, y, r * 1.4 * E.wide, r * 1.25 * E.wide, k * 0.3, 0, 6.2832); c.fill();
      }
      if (E.shut < 0.3) {
        c.strokeStyle = '#1f1812'; c.lineWidth = Math.max(0.8, r * 0.4);
        c.beginPath(); c.moveTo(ex - r, y); c.lineTo(ex + r, y + 0.2); c.stroke();
        return;
      }
      c.fillStyle = '#1f1812';
      c.beginPath(); c.ellipse(ex + E.lx * r * 0.25, y + E.ly * r * 0.25, r * E.wide, r * 0.9 * E.shut * E.wide, k * 0.3, 0, 6.2832); c.fill();
      c.fillStyle = 'rgba(255,255,255,.85)';
      c.beginPath(); c.arc(ex - r * 0.3, y - r * 0.35, r * 0.3, 0, 6.2832); c.fill();
    });
  }

  /* The mountain hare, bounding. From above: a long head with the eyes high
     on its sides and the long ears laid back from the crown along the
     shoulders, black-tipped; a narrow chest, broad haunches, a white scut.
     The bound is a hare's: the forefeet land one behind the other, then the
     long hind feet swing past them outside the body and land ahead, side
     by side, and it launches — stretched out long in the air, bunched
     short as the hind feet come through. */
  /* the gallop of the hare and the leopard: the body stretches out and
     bunches up, carrying the head forward and back (1 stretched out, -1
     bunched). A skin's painter draws after the body, so it moves what sits
     on the head and back by the same stretch, measured from the still pose
     it was drawn in, or the hat stays put while the head moves under it */
  function gallopE(o, stillE) {
    o = o || {};
    return o.still ? stillE : (o.lift || 0) > 0.05 ? 1 : Math.cos(o.gait || 0);
  }
  function hareStretch(o) { return 1 + 0.08 * gallopE(o, -0.2); }
  function leopardStretch(o) { return 1 + 0.1 * gallopE(o, 0); }
  /* the snow leopard's short round ears set wide, dark at the back with a
     pale spot, at the back of the head clear of the eyes (close up they are
     drawn otherwise). Their own function so the ninja can lay them back
     over the band tied round her head */
  function leopardEars(c, S, ys) {
    if (DETAIL) return;
    [-1, 1].forEach(function (k) {
      c.fillStyle = S.body[2];
      c.beginPath(); c.ellipse(k * 7.4, ys(-25.5), 3, 2.6, k * 0.6, 0, 6.2832); c.fill();
      c.fillStyle = S.mark;
      c.beginPath(); c.ellipse(k * 7.6, ys(-25.2), 1.4, 1.1, k * 0.6, 0, 6.2832); c.fill();
    });
  }
  /* the hare's ears, from the crown behind the eyes, laid back along his
     neck and shoulders. Their own function so that a skin with a cloak over
     his back (the magician) can lay them back on top of it */
  var HARE_ANG = 0;
  function hareEars(c, S, o, ang, ys) {
    var g = o.gait || 0;
    /* laid back along the neck
       and shoulders (flatter the faster), parting a little at each bound */
    [-1, 1].forEach(function (k) {
      var spread = 0.16 + 0.07 * (o.still ? 0 : Math.sin(g + 0.8)) - ang * 0.3 * k;
      if (DETAIL) spread = 0.85;                      // close up: laid back to each side, not down over his chest
      c.save();
      c.translate(k * 3.2, ys(-24));
      c.rotate(-k * spread);
      c.fillStyle = S.body[1];
      c.beginPath();
      c.moveTo(0, -1.5);
      c.bezierCurveTo(k * 5.5, 2, k * 5.2, 16, k * 2, 25);
      c.bezierCurveTo(k * 0.5, 27.5, -k * 2.2, 25, -k * 2.4, 16);
      c.bezierCurveTo(-k * 2.6, 7, -k * 1.6, 1, 0, -1.5);
      c.closePath(); c.fill();
      if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 1.1; c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.25)';           // light along the ear's back
      c.beginPath(); c.ellipse(k * 1.2, 11, 1.4, 8, -k * 0.08, 0, 6.2832); c.fill();
      c.fillStyle = S.earTip || S.nose;               // the tip, at the back: black, or a skin's own (earTip)
      c.beginPath();
      c.moveTo(k * 3.4, 20); c.bezierCurveTo(k * 2.8, 24.5, k * 0.8, 27.4, -k * 1.2, 25.5);
      c.bezierCurveTo(-k * 2.2, 23.5, -k * 2.3, 21.5, -k * 2.3, 20.5);
      c.closePath(); c.fill();
      c.restore();
    });
  }
  function bodyHare(c, S, ang, wag, o) {
    HARE_ANG = ang || 0;
    var P = Math.PI, g = o.gait || 0, lift = o.lift || 0;
    var e = gallopE(o, -0.2);
    var str = hareStretch(o), ys = function (y) { return y * str; };
    var LEGS = [], HIND = [];
    [-1, 1].forEach(function (k) {
      /* forelegs: reaching ahead under the chin in the air, back under the
         body when the hind feet come through; one a little behind the other */
      var ef = o.still ? -0.2 : lift > 0.05 ? 1 : Math.cos(g + (k > 0 ? 0.35 : 0));
      LEGS.push(runLegSpec(k, k * 5.5, ys(-12), k * 6, -14 - 17 * ef, 3.4, 1.8, 0, true));
      /* hind legs: the long feet trail behind in the air, and swing round
         outside the body to land ahead of the forefeet */
      HIND.push(runLegSpec(k, k * 8, ys(13), k * (11 - 4 * e), 13 + 21 * e, 5.6, 3, 0, false));
    });
    function build(cc) {
      lump(cc, 0, ys(14), 13, 13.5, 0);              // haunches
      lump(cc, 0, ys(1), 11.5, 13.5, 0);             // barrel
      lump(cc, 0, ys(-11), 9.5, 9.5, 0);             // chest, narrow
      lump(cc, 0, ys(-19), 6.5, 6, 0);               // neck
      lump(cc, 0, ys(-26), 7.6, 9, 0);               // head, long
      lump(cc, 0, ys(-33), 5, 5, 0);                 // muzzle
    }
    /* under the body: the legs and feet */
    LEGS.forEach(function (L) { runLeg(c, S, L); });
    LEGS.forEach(function (L) { pawTop(c, L, S, 5, 2.2, S.flipper[1], false); });
    HIND.forEach(function (L) { runLeg(c, S, L); });
    HIND.forEach(function (L) { pawTop(c, L, S, 13, 3.4, S.flipper[0], true); });

    var bg = c.createLinearGradient(-10, -34, 12, 30);
    bg.addColorStop(0, S.body[0]); bg.addColorStop(0.55, S.body[1]); bg.addColorStop(1, S.body[2]);
    oneSilhouette(c, S, build, bg);
    c.save();
    c.beginPath(); build(c); c.clip();
    sphere(c, 0, ys(14), 13, 13.5, 0, 0.7);
    sphere(c, 0, ys(-10), 10, 11, 0, 0.6);
    sphere(c, 0, ys(-27), 7.6, 9, 0, 0.8);
    softPatch(c, 0, ys(-31), 5.5, 5, 'rgba(250,246,240,.75)');   // pale muzzle
    furStrokes(c, null, -13, 13, -20, 26, 'rgba(255,255,255,.2)', 'rgba(40,30,20,.12)');
    c.restore();
    /* the white scut, held up */
    var sc = c.createRadialGradient(-1, ys(27), 1, 0, ys(28), 5.5);
    sc.addColorStop(0, '#ffffff'); sc.addColorStop(1, 'rgba(255,255,255,.6)');
    c.fillStyle = sc;
    c.beginPath(); c.ellipse(0, ys(28), 4.6, 4.2, 0, 0, 6.2832); c.fill();

    hareEars(c, S, o, ang, ys);
    /* eyes high on the sides of the head, a pale ring round each */
    sideEyes(c, 6.6, ys(-28), 1.9, 'rgba(250,246,240,.9)');
    c.fillStyle = S.nose;                             // the nose, a soft Y at the tip
    c.beginPath(); c.ellipse(0, ys(-37), 1.9, 1.4, 0, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(90,80,70,.5)'; c.lineWidth = 0.6;          // whiskers
    [-1, 1].forEach(function (k) {
      c.beginPath(); c.moveTo(k * 2.5, ys(-35)); c.lineTo(k * 11, ys(-38)); c.stroke();
      c.beginPath(); c.moveTo(k * 2.5, ys(-34)); c.lineTo(k * 11.5, ys(-34.5)); c.stroke();
    });
  }

  /* The lemming: a round ball of fur on short legs, scurrying. A blunt
     face, the ears all but hidden in the fur, eyes like beads; the
     Norway lemming's black cap and back over golden flanks, a stub of a
     tail. Its legs go so fast they are a blur of tiny paws at the edges,
     diagonal pairs together, and the whole body wobbles from side to side. */
  /* the lemming's scurry: his whole body rocks side to side as he runs.
     A skin's painter draws after the body, so it rocks by the same amount
     or his hat and kit stay still while his head moves under them */
  function lemWobble(o) {
    o = o || {};
    return o.still || (o.lift || 0) > 0.05 ? 0 : Math.sin((o.gait || 0) * 1.8);
  }
  function bodyLemming(c, S, ang, wag, o) {
    var g = (o.gait || 0) * 1.8, lift = o.lift || 0;
    var w = lemWobble(o);
    var LEGS = [];
    [-1, 1].forEach(function (k) {
      var a = o.still ? 0.3 : lift > 0.05 ? 1 : Math.sin(g + (k > 0 ? 0 : Math.PI));
      LEGS.push(runLegSpec(k, k * 8, -9, k * 11, -14 - 4 * a, 3.4, 2.2, 0, true));
      /* diagonal pairs: the hind foot moves with the opposite forefoot */
      var ah = o.still ? 0.3 : lift > 0.05 ? 1 : Math.sin(g + (k > 0 ? Math.PI : 0));
      LEGS.push(runLegSpec(k, k * 8, 10, k * 11.5, 15 - 4 * ah * (lift > 0.05 ? -1 : 1), 3.8, 2.4, 0, false));
    });
    c.save();
    c.rotate(w * 0.06);                               // the scurry's wobble
    function build(cc) {
      lump(cc, 0, 9, 12, 12, 0);                     // rump
      lump(cc, 0, -1, 13, 13.5, 0);                  // body, plump
      lump(cc, 0, -12, 11, 9.5, 0);                  // shoulders
      lump(cc, 0, -19, 8.6, 7.6, 0);                 // head, blunt
      lump(cc, 0, -24.5, 5.2, 4, 0);                 // snout
      lump(cc, 0, 21.5, 2.6, 3, 0);                  // the stub of a tail
    }
    LEGS.forEach(function (L) { runLeg(c, S, L); });
    LEGS.forEach(function (L) { pawTop(c, L, S, 3.6, 2, '#d9b29a', true); });
    var bg = c.createLinearGradient(-12, -24, 12, 22);
    bg.addColorStop(0, S.body[0]); bg.addColorStop(0.55, S.body[1]); bg.addColorStop(1, S.body[2]);
    oneSilhouette(c, S, build, bg);
    c.save();
    c.beginPath(); build(c); c.clip();
    /* the black cap and saddle, soft-edged, over the golden sides */
    var sg = c.createRadialGradient(0, -14, 2, 0, -8, 16);
    sg.addColorStop(0, S.stripe); sg.addColorStop(0.6, 'rgba(74,42,20,.75)'); sg.addColorStop(1, 'rgba(74,42,20,0)');
    c.fillStyle = sg;
    c.beginPath(); c.ellipse(0, -9, 10, 15, 0, 0, 6.2832); c.fill();
    var st = c.createLinearGradient(-6, 0, 6, 0);
    st.addColorStop(0, 'rgba(0,0,0,0)'); st.addColorStop(0.5, 'rgba(74,42,20,.7)'); st.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = st; c.fillRect(-6, -4, 12, 24);
    sphere(c, 0, 0, 13, 15, 0, 0.6);
    sphere(c, 0, -19, 8.6, 7.6, 0, 0.6);
    softPatch(c, 0, -24, 5, 3.6, 'rgba(244,220,192,.8)');           // pale snout
    furStrokes(c, null, -13, 13, -16, 20, 'rgba(255,230,190,.22)', 'rgba(40,24,10,.14)');
    c.restore();
    /* little round ears, nearly lost in the fur */
    [-1, 1].forEach(function (k) {
      c.fillStyle = S.body[2];
      c.beginPath(); c.ellipse(k * 7.6, -16, 2.6, 2.2, k * 0.4, 0, 6.2832); c.fill();
      c.fillStyle = 'rgba(244,200,170,.6)';
      c.beginPath(); c.ellipse(k * 7.4, -16.2, 1.3, 1, k * 0.4, 0, 6.2832); c.fill();
    });
    sideEyes(c, 6.2, -20.5, 1.3, null);
    c.fillStyle = S.nose;
    c.beginPath(); c.ellipse(0, -28, 1.6, 1.2, 0, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(255,240,220,.55)'; c.lineWidth = 0.5;      // whiskers
    [-1, 1].forEach(function (k) {
      c.beginPath(); c.moveTo(k * 2.5, -26.5); c.lineTo(k * 10, -29); c.stroke();
      c.beginPath(); c.moveTo(k * 2.5, -25.5); c.lineTo(k * 10.5, -25.8); c.stroke();
    });
    c.restore();
  }

  /* The pika (the first friend after the tutorial, the owner, 18 Dec 2026:
     "hai atunci pika"): a little round haymaker of the cold mountain
     screes, cousin of the hare but with none of his length. From above: an
     egg of fur wider behind than in front, no tail at all, the head one
     with the body (no neck to speak of), a short round snout, and the ears
     that tell him from the lemming at once: big, round, standing up off
     the crown, each with a cream rim. The coat is a warm grey-brown,
     peppered light and dark, paler round the snout; long dark whiskers.
     He bounds rather than scurries: the forefeet land together, then the
     hind feet together, and the body stretches long and bunches short
     between them, where the lemming rocks side to side. The tones are in
     skins.js: body (light, mid, dark), mark (the snout and the pale fur),
     earRim, earIn, nose, outline. */
  function pikaBound(o) {
    o = o || {};
    return o.still || (o.lift || 0) > 0.05 ? 0 : Math.sin((o.gait || 0) * 1.7);
  }
  /* the pika's ears: big and round, standing up at the sides of the crown
     and turned a little out, so from above each is a cupped flap past the
     head's edge, its opening forward and its cream rim round the back
     (drawn as rings on top they read as a second pair of eyes). */
  function pikaEars(c, S) {
    [-1, 1].forEach(function (k) {
      c.save();
      c.translate(k * 10, -13); c.rotate(k * 0.42);
      c.fillStyle = 'rgba(30,40,60,.2)';                            // the shadow it throws
      c.beginPath(); c.ellipse(1.2 * k + 0.6, 1.6, 4.2, 5.6, 0, 0, 6.2832); c.fill();
      c.fillStyle = S.earRim;
      c.beginPath(); c.ellipse(0, 0, 4.2, 5.6, 0, 0, 6.2832); c.fill();
      if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 1.2; c.stroke(); }
      c.fillStyle = S.body[1];                                      // the furred back of the ear
      c.beginPath(); c.ellipse(-k * 0.5, 0.7, 3.1, 4.3, 0, 0, 6.2832); c.fill();
      c.fillStyle = S.earIn;                                        // the opening, forward
      c.beginPath(); c.ellipse(-k * 0.7, -1.2, 2.1, 3, 0, 0, 6.2832); c.fill();
      c.restore();
    });
  }
  function bodyPika(c, S, ang, wag, o) {
    var lift = o.lift || 0, b = pikaBound(o), air = lift > 0.05;
    var LEGS = [];
    [-1, 1].forEach(function (k) {
      /* forefeet together, hind feet together, each pair the other way */
      var a = o.still ? 0.25 : air ? 1 : b;
      LEGS.push(runLegSpec(k, k * 6.4, -7, k * 8.8, -12 - 3.2 * a, 3.1, 2.1, 0, true));
      LEGS.push(runLegSpec(k, k * 8.2, 5.5, k * 11, 11 + (air ? -2.5 : 3.6 * a), 3.9, 2.6, 0, false));
    });
    c.save();
    c.scale(1 - 0.03 * b, 1 + 0.06 * b);            // the bound: long, then bunched
    function build(cc) {
      lump(cc, 0, 5.5, 13, 11, 0);                   // haunches, the widest
      lump(cc, 0, -2, 12.8, 11.6, 0);                // body, round as a ball
      lump(cc, 0, -9.5, 11, 8.6, 0);                 // shoulders
      lump(cc, 0, -15.5, 9.4, 7.8, 0);               // head, round, one with the body
      lump(cc, 0, -20.6, 5.6, 4, 0);                 // snout, short and blunt
    }
    LEGS.forEach(function (L) { runLeg(c, S, L); });
    LEGS.forEach(function (L) { pawTop(c, L, S, L.sy > 0 ? 4.4 : 3.3, L.sy > 0 ? 2.2 : 1.9, S.paw || '#cdb9a3', true); });
    var bg = c.createLinearGradient(-12, -24, 12, 20);
    bg.addColorStop(0, S.body[0]); bg.addColorStop(0.55, S.body[1]); bg.addColorStop(1, S.body[2]);
    oneSilhouette(c, S, build, bg);
    c.save();
    c.beginPath(); build(c); c.clip();
    /* the back a shade darker down the middle, the sides paler */
    var st = c.createLinearGradient(-12, 0, 12, 0);
    st.addColorStop(0, 'rgba(255,245,225,.18)'); st.addColorStop(0.5, 'rgba(70,52,36,.28)'); st.addColorStop(1, 'rgba(255,245,225,.12)');
    c.fillStyle = st; c.fillRect(-13, -20, 26, 40);
    sphere(c, 0, 0, 12.8, 12.6, 0, 0.55);
    sphere(c, 0, -15.5, 9.4, 7.8, 0, 0.55);
    softPatch(c, 0, -20.4, 5.2, 3.8, S.snout || 'rgba(236,224,206,.85)');   // pale snout
    furStrokes(c, null, -12, 12, -18, 15, 'rgba(255,240,215,.14)', 'rgba(40,28,16,.1)');
    /* peppered: the agouti coat, every hair banded, light and dark grains
       (two paths, not a draw each) */
    if (DETAIL) {
      for (var pass = 0; pass < 2; pass++) {
        c.fillStyle = pass ? 'rgba(50,36,24,.3)' : 'rgba(255,246,228,.32)';
        c.beginPath();
        for (var i = 0; i < 46; i++) {
          var h1 = Math.sin(i * 12.9898 + pass * 7.3) * 43758.5453; h1 -= Math.floor(h1);
          var h2 = Math.sin(i * 78.233 + pass * 3.1) * 12345.6789; h2 -= Math.floor(h2);
          var gx = (h1 * 2 - 1) * 11, gy = -17 + h2 * 32;
          c.moveTo(gx + 0.55, gy); c.arc(gx, gy, 0.55, 0, 6.2832);
        }
        c.fill();
      }
    }
    c.restore();
    pikaEars(c, S);
    sideEyes(c, 6.2, -17.6, 1.65, null);
    c.fillStyle = S.nose;
    c.beginPath(); c.ellipse(0, -24.3, 1.5, 1.1, 0, 0, 6.2832); c.fill();
    /* the whiskers: long and dark, a fan each side of the snout */
    c.strokeStyle = S.whisker || 'rgba(34,24,16,.7)'; c.lineWidth = 0.55; c.lineCap = 'round';
    c.beginPath();
    [-1, 1].forEach(function (k) {
      c.moveTo(k * 2.6, -23); c.quadraticCurveTo(k * 8, -25.8, k * 13.4, -27);
      c.moveTo(k * 2.8, -22); c.quadraticCurveTo(k * 8.4, -22.6, k * 14, -21.8);
      c.moveTo(k * 2.6, -21.2); c.quadraticCurveTo(k * 7.6, -19.8, k * 12.4, -17.6);
    });
    c.stroke();
    c.restore();
  }

  /* The snow leopard: long and low, a small round head with short round
     ears set wide, big furred paws, and the tail that is the length of the
     body again, thick as an arm, carried out behind and swinging. A cat's
     gallop: the forepaws reach far out ahead, the hind legs drive out
     behind, and the spine — the most supple there is — stretches long and
     curls short between them. Grey-white, with dark rosettes. */
  function bodyLeopard(c, S, ang, wag, o) {
    var P = Math.PI, g = o.gait || 0, lift = o.lift || 0;
    var e = gallopE(o, 0);
    var str = leopardStretch(o), ys = function (y) { return y * str; };
    /* the tail first, under everything: out from the rump, swinging */
    var side = tailSide(o);
    var tsw = 0.3 * side + (o.still ? 0 : swing(o, 0.6, 0.22)) - ang * 0.3;
    var t0 = [0, ys(24)], t1 = [10 * Math.sin(tsw) + 3 * side, ys(24) + 22], t2 = [22 * Math.sin(tsw + 0.5 * side), ys(24) + 46];
    function tailPath(w) {
      c.lineWidth = w;
      c.beginPath(); c.moveTo(t0[0], t0[1]); c.quadraticCurveTo(t1[0], t1[1], t2[0], t2[1]); c.stroke();
    }
    c.save();
    c.lineCap = 'round';
    if (S.outline) { c.strokeStyle = S.outline; tailPath(13); }
    c.strokeStyle = S.body[1]; tailPath(11);
    c.strokeStyle = S.body[0]; c.globalAlpha = 0.5; tailPath(5); c.globalAlpha = 1;
    c.fillStyle = S.spot;                            // dark rings, and a dark tip
    for (var k2 = 1; k2 <= 4; k2++) {
      var tt = k2 / 4.6, tx = 2 * (1 - tt) * tt * t1[0] + tt * tt * t2[0];
      var ty = (1 - tt) * (1 - tt) * t0[1] + 2 * (1 - tt) * tt * t1[1] + tt * tt * t2[1];
      c.beginPath(); c.ellipse(tx, ty, 4.6, 2.2, Math.atan2(t2[0] - t0[0], 46) * -0.6, 0, 6.2832); c.fill();
    }
    c.beginPath(); c.arc(t2[0], t2[1], 4.4, 0, 6.2832); c.fill();
    c.restore();
    var LEGS = [];
    /* the dragon has none: he slides on his belly like a serpent (1.3.4) */
    if (!S.noLegs) [-1, 1].forEach(function (k) {
      var ef = o.still ? 0 : lift > 0.05 ? 1 : Math.cos(g + (k > 0 ? 0.4 : 0));
      var eh = o.still ? 0 : lift > 0.05 ? 1 : Math.cos(g + (k > 0 ? 0.55 : 0.15));
      LEGS.push(runLegSpec(k, k * 7.5, ys(-14), k * 9.5, -22 - 17 * ef, 5, 3.2, 0, true));
      LEGS.push(runLegSpec(k, k * 7.5, ys(17), k * 9, 26 + 17 * eh, 6, 3.4, 0, false));
    });
    function build(cc) {
      lump(cc, 0, ys(18), 10.5, 10.5, 0);            // hips
      lump(cc, 0, ys(6), 9.5, 12, 0);                // waist
      lump(cc, 0, ys(-6), 11, 12, 0);                // ribs
      lump(cc, 0, ys(-15), 11.5, 8.5, 0);            // shoulders
      lump(cc, 0, ys(-22), 7, 5.5, 0);               // neck
      lump(cc, 0, ys(-29), 8.6, 8, 0);               // head, round
      lump(cc, 0, ys(-35.5), 5, 3.8, 0);             // muzzle, short
    }
    LEGS.forEach(function (L) { runLeg(c, S, L); });
    LEGS.forEach(function (L) { pawTop(c, L, S, 7, 3.8, S.flipper[0], true); });
    var bg = c.createLinearGradient(-10, -36, 12, 28);
    bg.addColorStop(0, S.body[0]); bg.addColorStop(0.55, S.body[1]); bg.addColorStop(1, S.body[2]);
    /* close up (a comic's whole page): the ears stand out from the sides of
       the head, round, dark-rimmed and pale inside. Set into the crown as on
       the hill, at that size they read as two rings on her cheeks. */
    if (DETAIL) [-1, 1].forEach(function (k) {
      c.save(); c.translate(k * 8.2, ys(-28)); c.rotate(k * 0.45);
      c.fillStyle = S.body[2]; c.beginPath(); c.ellipse(0, 0, 3.8, 3.3, 0, 0, 6.2832); c.fill();
      c.fillStyle = S.mark; c.beginPath(); c.ellipse(k * 0.8, 0.3, 2.3, 2, 0, 0, 6.2832); c.fill();
      c.restore();
    });
    oneSilhouette(c, S, build, bg);
    c.save();
    c.beginPath(); build(c); c.clip();
    sphere(c, 0, ys(-15), 11, 9, 0, 0.6);           // the shoulder blades
    sphere(c, 0, ys(17), 10.5, 10.5, 0, 0.6);
    sphere(c, 0, ys(-29), 8.6, 8, 0, 0.75);
    /* rosettes: broken rings of dark blots round a darker middle, smaller
       and denser toward the head, plain spots on the head itself */
    var ROS = [[-6, -12, 3.2], [6, -10, 3], [-7, 0, 3.4], [7, 2, 3.4], [0, -4, 2.6],
               [-5, 12, 3.2], [5, 14, 3.2], [0, 7, 2.4], [-8, 20, 2.8], [8, 21, 2.6], [0, 22, 2.4]];
    /* every darker middle in one path, then every blot and crown spot in
       another: filled one by one they were some 56 draws a frame for the
       phone's graphics chip (SYSTEMS 173). Nothing in either overlaps, and
       each shape starts on its own outline so no line joins them. */
    c.fillStyle = 'rgba(70,76,88,.28)';
    c.beginPath();
    ROS.forEach(function (r) {
      var rx = r[0], ry = ys(r[1]), rr = r[2] * 0.8;
      c.moveTo(rx + rr, ry); c.arc(rx, ry, rr, 0, 6.2832);
    });
    c.fill();
    c.fillStyle = S.spot;
    c.beginPath();
    ROS.forEach(function (r, ri) {
      var rx = r[0], ry = ys(r[1]);
      var nb = 3 + (ri % 2), a0 = ri * 1.9;
      for (var bi = 0; bi < nb; bi++) {
        var ba = a0 + bi / nb * 6.2832, bx = rx + Math.cos(ba) * r[2], by = ry + Math.sin(ba) * r[2], brx = r[2] * 0.4;
        c.moveTo(bx + Math.cos(ba) * brx, by + Math.sin(ba) * brx);
        c.ellipse(bx, by, brx, r[2] * 0.28, ba, 0, 6.2832);
      }
    });
    /* small spots on the crown, behind the eyes and between the ears:
       set round the face they drew a second face in a close-up */
    [[0, -26.5], [-2.6, -24.5], [2.6, -24.5], [-1.2, -22.4], [1.4, -22.2], [-4.6, -27.6], [4.6, -27.6]].forEach(function (d) {
      var dx = d[0], dy = ys(d[1]);
      c.moveTo(dx + 0.7, dy); c.arc(dx, dy, 0.7, 0, 6.2832);
    });
    c.fill();
    softPatch(c, 0, ys(-35), 4.6, 3.4, 'rgba(236,238,242,.8)');      // pale muzzle
    furStrokes(c, null, -12, 12, -26, 26, 'rgba(255,255,255,.18)', 'rgba(30,34,40,.1)');
    c.restore();
    leopardEars(c, S, ys);
    if (DETAIL) {                                    // close up: the pale grey-green of a snow leopard's eyes
      [-1, 1].forEach(function (k) {
        c.fillStyle = '#c9d6c2';
        c.beginPath(); c.ellipse(k * 4.2, ys(-32.6), 1.9, 1.7, 0, 0, 6.2832); c.fill();
      });
    }
    eyes(c, ys(-31), 4.2, 1.6, 1.5, '#1d2228');
    c.fillStyle = S.nose;
    c.beginPath(); c.ellipse(0, ys(-38.5), 1.8, 1.3, 0, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.7;       // whiskers
    [-1, 1].forEach(function (k) {
      c.beginPath(); c.moveTo(k * 3, ys(-36)); c.lineTo(k * 12, ys(-38.5)); c.stroke();
      c.beginPath(); c.moveTo(k * 3, ys(-35)); c.lineTo(k * 12.5, ys(-34.5)); c.stroke();
    });
  }

  /* The snowy owl, flying low over the ice — an owl does not slide or run,
     and it was drawn sitting with its face turned up to the sky, which from
     up here is not something you could see. From above you see its back:
     the round crown of the head (the face looks ahead, out of sight, only
     the hook of the beak showing past it), the body, a short fanned tail,
     and above all the wings, broad and rounded, the long primaries at
     each tip spread like fingers. White, barred across the back and wings
     with rows of dark crescents. Slow, deep beats: on the upstroke the
     hands fold back and the span shortens, on the downstroke it opens out
     full; it banks a little into a turn. */
  function owlWing(c, S, k, span, sweep) {
    /* in the wing's frame, x out from the body, y back; the hand (past the
       wrist at x 28) is folded back by `sweep` and shortened by `span` */
    var W0 = [[6, -7], [14, -10.5], [22, -11], [28, -10.5]];
    var HAND = [[36, -9], [44, -6.5], [50, -3.5], [53, -0.5], [50.5, 1], [52, 3.5], [49, 5], [49.5, 7.5],
                [46, 8.5], [45.5, 11], [41.5, 11.5], [40, 14], [35, 14.5]];
    var W1 = [[28, 15.5], [20, 16], [12, 14.5], [6.5, 10]];
    function hand(p) {
      var dx = (p[0] - 28) * span, dy = p[1] + 10.5;
      var cs = Math.cos(sweep), sn = Math.sin(sweep);
      return [28 + dx * cs - dy * sn * 0.25, -10.5 + dx * sn + dy * cs];
    }
    var pts = W0.concat(HAND.map(hand), W1);
    c.save();
    c.scale(k, 1);
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) {
      var q = pts[i], pm = pts[i - 1];
      c.quadraticCurveTo(pm[0], pm[1], (pm[0] + q[0]) / 2, (pm[1] + q[1]) / 2);
    }
    c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    c.closePath();
    var wg = c.createLinearGradient(6, -10, 30, 16);
    wg.addColorStop(0, S.body[0]); wg.addColorStop(0.6, S.body[1]); wg.addColorStop(1, S.flipper[0]);
    c.fillStyle = wg;
    if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 1.6; c.lineJoin = 'round'; c.stroke(); }
    c.fill();
    c.save(); c.clip();
    /* the flight feathers: the secondaries along the trailing edge, the
       primaries out to the fingers, each a faint line with a darker tip */
    /* the tips of the secondaries along the trailing edge, each a soft
       shadowed curve, the way feathers overlap */
    c.strokeStyle = 'rgba(80,98,120,.28)'; c.lineWidth = 0.8;
    for (var f = 0; f < 7; f++) {
      var fx = 8 + f * 3.3;
      c.beginPath(); c.arc(fx + 1.6, 13.4 + (f > 4 ? 0.6 : 0), 1.9, 0.3, Math.PI - 0.3); c.stroke();
    }
    /* the primaries, each a faint line out to its finger */
    c.strokeStyle = 'rgba(80,98,120,.22)'; c.lineWidth = 0.6;
    var FING = [[53, -0.5], [52, 3.5], [49.5, 7.5], [45.5, 11], [40, 14]];
    for (f = 0; f < 5; f++) {
      var a0 = hand([30 + f * 1.5, -6 + f * 3.5]), a1 = hand([FING[f][0] - 2, FING[f][1] - 0.5]);
      c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.stroke();
    }
    /* the coverts: rows of dark crescents, the snowy owl's barring */
    c.fillStyle = S.mark;
    var ROWS = [[-5, 10, 26, 4.6], [0, 9, 30, 4.4], [5, 10, 28, 4.8], [10, 12, 26, 5]];
    ROWS.forEach(function (r, ri) {
      for (var x = r[1]; x <= r[2]; x += r[3]) {
        var y = r[0] + Math.sin(x * 0.7 + ri) * 0.6;
        c.globalAlpha = 0.55 - ri * 0.06;
        c.beginPath(); c.ellipse(x, y, 1.8, 0.8, 0.25, 0, Math.PI); c.fill();
      }
    });
    for (f = 0; f < 3; f++) {                         // a few bars across the primaries
      var bc = hand([37 + f * 4.5, 2 + f * 1.5]);
      c.globalAlpha = 0.32;
      c.beginPath(); c.ellipse(bc[0], bc[1], 1.1, 3.6, 0.25 + sweep, 0, 6.2832); c.fill();
    }
    c.globalAlpha = 1;
    /* light along the leading edge */
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(8, -8); c.quadraticCurveTo(18, -10, 28, -9.5);
    var h1 = hand([42, -7]); c.quadraticCurveTo(34, -9, h1[0], h1[1]); c.stroke();
    c.restore();
    c.restore();
  }
  function bodyOwl(c, S, ang, wag, o) {
    var g = o.gait || 0, turn = o.turn || 0;
    c.save();
    c.scale(0.8, 0.8);                               // the wings are what make it big
    /* slow beats, with a glide between bursts of them */
    var f = o.still ? -1 : Math.sin(g * 0.55) * (0.6 + 0.4 * Math.sin(g * 0.11));
    var up = Math.max(0, f);
    [-1, 1].forEach(function (k) {
      var bank = 1 - 0.08 * Math.abs(turn) - 0.05 * turn * k;
      owlWing(c, S, k, (1 - 0.22 * up) * bank, 0.42 * up);
    });
    /* the tail: a short rounded fan, barred */
    c.save();
    c.beginPath();
    c.moveTo(-5, 14); c.quadraticCurveTo(-9.5, 26, -6, 31); c.quadraticCurveTo(0, 34, 6, 31);
    c.quadraticCurveTo(9.5, 26, 5, 14); c.closePath();
    if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 1.4; c.stroke(); }
    c.fillStyle = S.body[1]; c.fill();
    c.clip();
    c.strokeStyle = S.mark; c.globalAlpha = 0.45; c.lineWidth = 1.3;
    [21, 26, 30].forEach(function (ty) {
      c.beginPath(); c.moveTo(-7, ty); c.quadraticCurveTo(0, ty + 1.8, 7, ty); c.stroke();
    });
    c.globalAlpha = 1;
    c.restore();
    /* the body, slim in flight */
    function build(cc) {
      lump(cc, 0, 3, 9.5, 15, 0);
      lump(cc, 0, -9, 9, 8, 0);
      lump(cc, 0, -17.5, 10, 9.5, 0);                // the head, big and round
    }
    var bg = c.createRadialGradient(-4, -14, 3, 0, 0, 26);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.6, S.body[0]); bg.addColorStop(1, S.body[1]);
    oneSilhouette(c, S, build, bg);
    c.save();
    c.beginPath(); build(c); c.clip();
    sphere(c, 0, -17.5, 10, 9.5, 0, 0.5);
    /* the back's barring, finer up toward the nape */
    c.fillStyle = S.mark;
    [[-4, -4, 0.5], [3, -2, 0.5], [-2, 3, 0.55], [4, 6, 0.55], [-4, 9, 0.5], [1, 12, 0.5], [0, -8, 0.4], [-5, 13, 0.45], [5, 12, 0.45]].forEach(function (p) {
      c.globalAlpha = p[2];
      c.beginPath(); c.ellipse(p[0], p[1], 1.9, 0.8, 0.15, 0, Math.PI); c.fill();
    });
    /* fine flecks on the crown */
    c.globalAlpha = 0.4;
    [[-4, -21], [0, -23], [4, -21.5], [-6, -16.5], [6.5, -17], [-2, -18], [2.5, -15]].forEach(function (p) {
      c.beginPath(); c.ellipse(p[0], p[1], 0.8, 0.6, 0, 0, 6.2832); c.fill();
    });
    c.globalAlpha = 1;
    c.restore();
    if (DETAIL) {
      /* Close up, in a comic, she has turned her head right round to look
         up at you, as only an owl can: the round white facial disc, two
         great yellow eyes, the beak between them half buried in feathers.
         Her story is about how far those eyes see; seen from behind she
         had no face at all (owl comic, 12 Nov 2026). */
      var E = eyeState();
      var fd = c.createRadialGradient(-2, -19.5, 1, 0, -17.5, 10);
      fd.addColorStop(0, '#ffffff'); fd.addColorStop(0.8, '#f1f4f8'); fd.addColorStop(1, '#cfd8e2');
      c.fillStyle = fd;
      c.beginPath(); c.ellipse(0, -17.5, 9.4, 8.8, 0, 0, 6.2832); c.fill();
      c.strokeStyle = 'rgba(120,134,150,.45)'; c.lineWidth = 0.6;          // the ruff round the disc
      c.beginPath(); c.ellipse(0, -17.5, 9.4, 8.8, 0, 0, 6.2832); c.stroke();
      [-1, 1].forEach(function (k) {
        var ex = k * 3.9, ey = -19.2;
        if (E.shut < 0.3) {                          // a blink: lids, a curve
          c.strokeStyle = '#3a2a10'; c.lineWidth = 0.9; c.lineCap = 'round';
          c.beginPath(); c.moveTo(ex - 2.6, ey); c.quadraticCurveTo(ex, ey + 1.6, ex + 2.6, ey); c.stroke();
          return;
        }
        var er = 2.9 * Math.min(1.2, E.wide);
        c.fillStyle = 'rgba(80,90,104,.35)';
        c.beginPath(); c.arc(ex, ey + 0.4, er + 0.8, 0, 6.2832); c.fill();
        var ig = c.createRadialGradient(ex - 0.6, ey - 0.6, 0.2, ex, ey, er);
        ig.addColorStop(0, '#fff3a0'); ig.addColorStop(1, '#f2b81c');
        c.fillStyle = ig;
        c.beginPath(); c.ellipse(ex, ey, er, er * E.shut, 0, 0, 6.2832); c.fill();
        c.fillStyle = '#121418';
        c.beginPath(); c.ellipse(ex + E.lx * 0.6, ey + E.ly * 0.6, er * 0.55, er * 0.55 * E.shut, 0, 0, 6.2832); c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(ex - er * 0.3, ey - er * 0.35, er * 0.22, 0, 6.2832); c.fill();
      });
      c.fillStyle = S.nose;                          // the beak, between and below the eyes
      c.beginPath(); c.moveTo(-1.2, -17); c.quadraticCurveTo(0, -12.6, 1.2, -17); c.closePath(); c.fill();
      c.fillStyle = S.mark; c.globalAlpha = 0.35;     // a few flecks on the crown
      [[-5, -24], [0, -25.4], [5, -24]].forEach(function (p2) { c.beginPath(); c.arc(p2[0], p2[1], 0.6, 0, 6.2832); c.fill(); });
      c.globalAlpha = 1;
    } else {
      /* past the crown, the hook of the beak, half hidden in feathers */
      c.fillStyle = S.nose;
      c.beginPath(); c.moveTo(-1.5, -26.6); c.quadraticCurveTo(0, -29.4, 1.5, -26.6); c.closePath(); c.fill();
    }
    c.restore();
  }



  /* ---- five more (1.3.8, the owner, 1 Dec 2026) ----------------------
     A husky, a raven, a snow monkey, a wolverine and a polar bear. All but
     the bear are dark or strongly marked, which is what reads on pale ice;
     the bear is the one white animal asked for knowing the arctic fox and
     the first polar bear were taken out for it, so he is cream rather than
     white (a polar bear's coat is), carries the heavy line, and is shaded
     slate-blue along every side the sun is not on. */

  /* A leg's paw with claws showing past its front edge, from above. */
  function clawsAt(c, L, n, len, spread, col) {
    var q = legPts(L), a = L.face === undefined ? L.a2 : L.face;
    c.save();
    c.translate(q.tx, q.ty); c.rotate(a + Math.PI / 2);
    c.fillStyle = col;
    c.beginPath();
    for (var i = 0; i < n; i++) {
      var x = (i - (n - 1) / 2) * spread, y = -len * 0.5 + Math.abs(x) * 0.18;
      c.moveTo(x + spread * 0.3, y); c.ellipse(x, y, spread * 0.3, len * 0.08, 0, 0, 6.2832);
    }
    c.fill();
    c.restore();
  }
  /* a walk rather than a gallop: the legs in diagonal pairs, each swinging
     through its stride (forward is negative), never all four off together */
  function walkLeg(o, k, fore, amp) {
    if (o.still) return 0;
    var g = (o.gait || 0) * 0.8 + (fore ? 0 : Math.PI) + (k > 0 ? Math.PI : 0);
    return Math.cos(g) * amp;
  }

  /* The husky, galloping, a sled dog. From above: a grey-black saddle over
     the back and the crown, the husky's mask (a white muzzle, white brows
     over the eyes, the dark cap coming down to a point between them), two
     ears standing up, white legs and the plume of a tail curled up over the
     rump with its white underside showing. */
  function huskyStretch(o) { return 1 + 0.08 * gallopE(o, 0); }
  function bodyHusky(c, S, ang, wag, o) {
    var g = o.gait || 0, lift = o.lift || 0;
    var str = huskyStretch(o), ys = function (y) { return y * str; };
    var LEGS = [];
    [-1, 1].forEach(function (k) {
      var ef = o.still ? 0 : lift > 0.05 ? 1 : Math.cos(g + (k > 0 ? 0.4 : 0));
      var eh = o.still ? 0 : lift > 0.05 ? 1 : Math.cos(g + (k > 0 ? 0.55 : 0.15));
      LEGS.push(runLegSpec(k, k * 7.5, ys(-13), k * 9, -21 - 15 * ef, 5, 3.3, 0, true));
      LEGS.push(runLegSpec(k, k * 7.6, ys(16), k * 8.8, 25 + 15 * eh, 6, 3.5, 0, false));
    });
    function build(cc) {
      lump(cc, 0, ys(17), 10, 10, 0);                // hips
      lump(cc, 0, ys(5), 9.6, 12, 0);                // waist
      lump(cc, 0, ys(-6), 11.5, 12, 0);              // ribs, the deep chest
      lump(cc, 0, ys(-15), 11.6, 8.6, 0);            // shoulders
      lump(cc, 0, ys(-22), 8, 6, 0);                 // the neck in its ruff
      lump(cc, 0, ys(-29), 8, 7.4, 0);               // skull
      lump(cc, 0, ys(-36.5), 4.4, 5.2, 0);           // muzzle, a wolf's length
    }
    LEGS.forEach(function (L) { runLeg(c, S, L, S.legs); });
    LEGS.forEach(function (L) { pawTop(c, L, S, 6.6, 3.6, S.paw, true); });
    var bg = c.createLinearGradient(-10, -36, 12, 28);
    bg.addColorStop(0, S.body[0]); bg.addColorStop(0.55, S.body[1]); bg.addColorStop(1, S.body[2]);
    oneSilhouette(c, S, build, bg);
    c.save();
    c.beginPath(); build(c); c.clip();
    /* the white of his flanks and chest, just showing past the saddle */
    [-1, 1].forEach(function (k) {
      softPatch(c, k * 11.5, ys(-8), 4.6, 11, 'rgba(238,242,246,.75)');
      softPatch(c, k * 10.5, ys(14), 3.6, 7, 'rgba(238,242,246,.55)');
      softPatch(c, k * 7.6, ys(-22), 3.2, 4.2, 'rgba(238,242,246,.7)');   // the ruff
    });
    sphere(c, 0, ys(-15), 11, 9, 0, 0.55);
    sphere(c, 0, ys(17), 10, 10, 0, 0.55);
    sphere(c, 0, ys(-29), 8, 7.4, 0, 0.7);
    /* the mask: a white muzzle, and white brows over the eyes with the dark
       cap running down to a point between them */
    softPatch(c, 0, ys(-37.5), 5.4, 5.6, 'rgba(244,247,250,.96)');
    [-1, 1].forEach(function (k) {
      softPatch(c, k * 3.9, ys(-32.6), 3, 2.4, 'rgba(244,247,250,.92)');
      softPatch(c, k * 5.6, ys(-34.4), 2.6, 2.6, 'rgba(244,247,250,.8)');
    });
    c.fillStyle = S.body[2];                         // the widow's peak
    c.beginPath(); c.moveTo(-2.2, ys(-28)); c.quadraticCurveTo(0, ys(-31), 0, ys(-34.2));
    c.quadraticCurveTo(0, ys(-31), 2.2, ys(-28)); c.closePath(); c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1;
    furStrokes(c, null, -12, 12, -24, 24, 'rgba(255,255,255,.16)', 'rgba(16,20,26,.14)');
    c.restore();
    /* the ears, standing up: from above two narrow wedges at the back of
       the crown, dark, with the pale fur inside them */
    [-1, 1].forEach(function (k) {
      c.save(); c.translate(k * 6.4, ys(-26.4)); c.rotate(k * 0.9);
      c.fillStyle = S.body[2];
      c.beginPath(); c.moveTo(-3, 1.8); c.quadraticCurveTo(-1.4, -3.4, 0, -6.6); c.quadraticCurveTo(1.4, -3.4, 3, 1.8); c.closePath(); c.fill();
      if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 1; c.stroke(); }
      c.fillStyle = 'rgba(200,196,198,.75)';
      c.beginPath(); c.moveTo(-1.2, 1.2); c.quadraticCurveTo(-0.5, -1.6, 0, -3.2); c.quadraticCurveTo(0.5, -1.6, 1.2, 1.2); c.closePath(); c.fill();
      c.restore();
    });
    /* the tail, curled up over his back: a plume from the root, round to
       one side and back over the hips, the white of its underside along
       the inside of the curl */
    var tsw = o.still ? 0 : swing(o, 0.4, 0.12), sd = tailSide(o);
    var T0 = [0, ys(25)], T1 = [12 * sd + tsw * 8, ys(31)], T2 = [10 * sd + tsw * 6, ys(14)], T3 = [3 * sd + tsw * 4, ys(11)];
    function tailPath(w) {
      c.lineWidth = w;
      c.beginPath(); c.moveTo(T0[0], T0[1]); c.bezierCurveTo(T1[0], T1[1], T2[0], T2[1], T3[0], T3[1]); c.stroke();
    }
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (S.outline) { c.strokeStyle = S.outline; tailPath(10.5); }
    c.strokeStyle = S.body[1]; tailPath(8.6);
    c.strokeStyle = S.body[0]; c.globalAlpha = 0.6; tailPath(4.4); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(240,244,248,.55)'; c.lineWidth = 3.4;      // the underside, along the inside of the curl
    c.beginPath(); c.moveTo(T1[0] - 3.4 * sd, T1[1] - 4); c.bezierCurveTo(T2[0] - 1.6 * sd, T2[1] + 4, T2[0] - 3 * sd, T2[1] + 1, T3[0] + 1.4 * sd, T3[1] + 1.6); c.stroke();
    softPatch(c, T3[0], T3[1], 3.6, 3.4, 'rgba(242,246,250,.95)');      // a white tip
    c.restore();
    if (DETAIL) {                                    // close up: a husky's ice-blue eyes
      [-1, 1].forEach(function (k) {
        c.fillStyle = '#9fd3f2';
        c.beginPath(); c.ellipse(k * 3.7, ys(-33.2), 1.8, 1.6, 0, 0, 6.2832); c.fill();
      });
    }
    eyes(c, ys(-31.6), 3.7, 1.6, 1.35, '#161a20');
    c.fillStyle = S.nose;
    c.beginPath(); c.ellipse(0, ys(-41.2), 1.9, 1.4, 0, 0, 6.2832); c.fill();
    c.fillStyle = 'rgba(255,255,255,.4)';
    c.beginPath(); c.ellipse(-0.6, ys(-41.6), 0.7, 0.4, 0, 0, 6.2832); c.fill();
  }

  /* The arctic fox (the owner chose him, 15 Dec 2026), trotting. Small and
     round in his winter fur: a short muzzle (shorter than a red fox's),
     short round ears half sunk in the fur of the crown, short legs on
     furred paws, and the tail: as thick as he is and three quarters of his
     length, carried out behind him and swung to the side away from the
     turn. The coat's tones are in skins.js: body (light, mid, dark), legs,
     paw, mark (the paler fur of the cheeks, throat and flanks), tip (the
     tail's end), eye (the iris, close up). */
  function foxTail(c, S, o) {
    var sd = tailSide(o), tsw = o.still ? 0 : swing(o, 0.9, 0.16);
    var P0 = [0, 16], P1 = [sd * 3 + tsw * 5, 30], P2 = [sd * 11 + tsw * 10, 41], P3 = [sd * 16 + tsw * 16, 56];
    function at(t) {
      var u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
      return [a * P0[0] + b * P1[0] + d * P2[0] + e * P3[0], a * P0[1] + b * P1[1] + d * P2[1] + e * P3[1]];
    }
    var N = 16, Lp = [], Rp = [], mid = [];
    for (var i = 0; i <= N; i++) {
      var t = i / N, p = at(t), q = at(Math.min(1, t + 0.03)), r = at(Math.max(0, t - 0.03));
      var dx = q[0] - r[0], dy = q[1] - r[1], dd = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / dd, ny = dx / dd;
      /* thin at the root, fullest a little past the middle, then narrowing
         gently to a soft round point, as a real one's does (the owner,
         16 Dec 2026, did not like the blunt end and its brush of hairs); the
         edge in tufts, smaller toward the tip */
      var w0 = 3.6 * (1 - t) + 3 * t + 6.6 * Math.sin(Math.PI * Math.pow(t, 0.95));
      var w = w0 + (i > 0 && i < N ? (i % 2 ? 1.1 : -0.4) * Math.min(1, w0 / 6) : 0);
      Lp.push([p[0] + nx * w, p[1] + ny * w]); Rp.push([p[0] - nx * w, p[1] - ny * w]); mid.push(p);
    }
    function plume(cc) {
      cc.moveTo(Lp[0][0], Lp[0][1]);
      for (var j = 1; j <= N; j++) cc.lineTo(Lp[j][0], Lp[j][1]);
      var e = mid[N], f = mid[N - 1], ea = Math.atan2(e[1] - f[1], e[0] - f[0]);
      var er = Math.sqrt(Math.pow(Lp[N][0] - e[0], 2) + Math.pow(Lp[N][1] - e[1], 2));
      var ux = Math.cos(ea), uy = Math.sin(ea), tip = [e[0] + ux * er * 1.45, e[1] + uy * er * 1.45];   // a soft, rounded point
      cc.bezierCurveTo(Lp[N][0] + ux * er * 0.9, Lp[N][1] + uy * er * 0.9, tip[0] - uy * er * 0.7, tip[1] + ux * er * 0.7, tip[0], tip[1]);
      cc.bezierCurveTo(tip[0] + uy * er * 0.7, tip[1] - ux * er * 0.7, Rp[N][0] + ux * er * 0.9, Rp[N][1] + uy * er * 0.9, Rp[N][0], Rp[N][1]);
      for (j = N; j >= 0; j--) cc.lineTo(Rp[j][0], Rp[j][1]);
      cc.closePath();
    }
    c.save();
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath(); plume(c);
    if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 2.4; c.stroke(); }
    var g = c.createLinearGradient(P0[0], P0[1], P3[0], P3[1] + 6);
    g.addColorStop(0, S.body[1]); g.addColorStop(0.6, S.body[1]); g.addColorStop(1, S.tip || S.body[2]);
    c.fillStyle = g; c.fill();
    c.clip();
    /* the light along its top, the shade down its far side, and the long
       guard hairs lying back along it */
    c.strokeStyle = S.body[0]; c.globalAlpha = 0.55; c.lineWidth = 5;
    c.beginPath(); c.moveTo(mid[1][0] - 2, mid[1][1]);
    for (i = 2; i < N - 1; i++) c.lineTo(mid[i][0] - 2.2, mid[i][1]);
    c.stroke();
    c.strokeStyle = S.body[2]; c.globalAlpha = 0.35; c.lineWidth = 4;
    c.beginPath(); c.moveTo(Rp[2][0] + 1, Rp[2][1]);
    for (i = 3; i < N; i++) c.lineTo(Rp[i][0] + 1.4, Rp[i][1]);
    c.stroke();
    c.globalAlpha = 1;
    /* the long fur lying back along it, a little out toward the edges, in
       staggered strands of different lengths (lengthwise, never across: a
       row across it reads as ribs): a lit ridge with its shade beside it */
    for (var pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? 'rgba(10,12,20,.13)' : 'rgba(255,255,255,.5)';
      c.lineWidth = pass ? 0.9 : 0.7;
      c.beginPath();
      for (i = 1; i < N - 1; i++) {
        for (var lane = -3; lane <= 3; lane++) {
          if ((i + lane + 8) % 2) continue;
          var hh = Math.sin(i * 12.9898 + lane * 78.233) * 43758.5453; hh -= Math.floor(hh);
          var f0 = lane / 3.6 + (hh - 0.5) * 0.12, f1 = f0 * 1.18, len = 2 + Math.round(hh * 1.4);
          var i1 = Math.min(N, i + len), off = pass ? 0.6 : 0;
          var a0 = [mid[i][0] + (Lp[i][0] - mid[i][0]) * f0, mid[i][1] + (Lp[i][1] - mid[i][1]) * f0];
          var am = Math.round((i + i1) / 2), fm = (f0 + f1) / 2;
          var a1 = [mid[am][0] + (Lp[am][0] - mid[am][0]) * fm, mid[am][1] + (Lp[am][1] - mid[am][1]) * fm];
          var a2 = [mid[i1][0] + (Lp[i1][0] - mid[i1][0]) * f1, mid[i1][1] + (Lp[i1][1] - mid[i1][1]) * f1];
          c.moveTo(a0[0] + off, a0[1] + off); c.quadraticCurveTo(a1[0] + off, a1[1] + off, a2[0] + off, a2[1] + off);
        }
      }
      c.stroke();
    }
    c.restore();
  }
  /* a kitsune's tails (the owner, 22 Dec 2026: "adauga 9 cozi la vulpe,
     ca la Kitsune"): his one tail n times over, fanned out behind him from
     the one root, the outer ones a little shorter and laid down first, the
     middle one on top; they all swing together, as his one tail does */
  /* a kitsune's tail as an anime draws one (the owner, 22 Dec 2026: "fa-o
     in stil anime, adauga mai multe detalii"): flat pale fur, one hard
     shade down its far side, a white streak of light along its top, two
     flame-like locks standing off its near edge, and its end gone to the
     blue of foxfire behind a sharp zigzag, a deeper blue at the very tip;
     a clean dark line round it all. Lighter to draw than his own furred
     tail, which matters nine times over. */
  function kitTail(c, S, o) {
    var sd = tailSide(o), tsw = o.still ? 0 : swing(o, 0.9, 0.16);
    var P0 = [0, 16], P1 = [sd * 3 + tsw * 5, 30], P2 = [sd * 11 + tsw * 10, 41], P3 = [sd * 16 + tsw * 16, 56];
    var N = 12, L = [], R = [], M = [], i;
    for (i = 0; i <= N; i++) {
      var t = i / N, u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
      var p = [a * P0[0] + b * P1[0] + d * P2[0] + e * P3[0], a * P0[1] + b * P1[1] + d * P2[1] + e * P3[1]];
      var tq = Math.min(1, t + 0.04), tr = Math.max(0, t - 0.04);
      var q = [(1 - tq) * (1 - tq) * (1 - tq) * P0[0] + 3 * (1 - tq) * (1 - tq) * tq * P1[0] + 3 * (1 - tq) * tq * tq * P2[0] + tq * tq * tq * P3[0],
               (1 - tq) * (1 - tq) * (1 - tq) * P0[1] + 3 * (1 - tq) * (1 - tq) * tq * P1[1] + 3 * (1 - tq) * tq * tq * P2[1] + tq * tq * tq * P3[1]];
      var r = [(1 - tr) * (1 - tr) * (1 - tr) * P0[0] + 3 * (1 - tr) * (1 - tr) * tr * P1[0] + 3 * (1 - tr) * tr * tr * P2[0] + tr * tr * tr * P3[0],
               (1 - tr) * (1 - tr) * (1 - tr) * P0[1] + 3 * (1 - tr) * (1 - tr) * tr * P1[1] + 3 * (1 - tr) * tr * tr * P2[1] + tr * tr * tr * P3[1]];
      var dx = q[0] - r[0], dy = q[1] - r[1], dd = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / dd, ny = dx / dd;
      var w = 3.2 * (1 - t) + 2.4 * t + 6.8 * Math.sin(Math.PI * Math.pow(t, 0.95));
      var wl = w + (i === 4 || i === 7 ? 2.2 : 0), wr = w + (i === 6 ? 1.6 : 0);
      L.push([p[0] + nx * wl, p[1] + ny * wl]); R.push([p[0] - nx * wr, p[1] - ny * wr]); M.push([p[0], p[1], nx, ny]);
    }
    var e0 = M[N], f0 = M[N - 1], ea = Math.atan2(e0[1] - f0[1], e0[0] - f0[0]), ux = Math.cos(ea), uy = Math.sin(ea);
    var er = Math.sqrt(Math.pow(L[N][0] - e0[0], 2) + Math.pow(L[N][1] - e0[1], 2)), tip = [e0[0] + ux * er * 1.7, e0[1] + uy * er * 1.7];
    function plume() {
      c.beginPath(); c.moveTo(L[0][0], L[0][1]);
      for (var j = 1; j <= N; j++) {
        if (j === 4 || j === 7) c.lineTo(L[j][0], L[j][1]);            // the locks' points stay sharp
        else c.quadraticCurveTo(L[j - 1][0] * 0.3 + L[j][0] * 0.7, L[j - 1][1] * 0.3 + L[j][1] * 0.7, L[j][0], L[j][1]);
      }
      c.quadraticCurveTo(L[N][0] + ux * er * 1.2, L[N][1] + uy * er * 1.2, tip[0], tip[1]);
      c.quadraticCurveTo(R[N][0] + ux * er * 1.2, R[N][1] + uy * er * 1.2, R[N][0], R[N][1]);
      for (j = N - 1; j >= 0; j--) c.lineTo(R[j][0], R[j][1]);
      c.closePath();
    }
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    c.fillStyle = '#eef3f8'; plume(); c.fill();
    c.save(); plume(); c.clip();
    /* the hard shade down the far side */
    c.fillStyle = '#c4d0de'; c.beginPath(); c.moveTo(R[0][0], R[0][1]);
    for (i = 1; i <= N; i++) c.lineTo(R[i][0], R[i][1]);
    for (i = N; i >= 0; i--) { var m = M[i], k = (i % 2 ? 0.18 : 0.3); c.lineTo(m[0] - m[2] * k * 6, m[1] - m[3] * k * 6); }
    c.closePath(); c.fill();
    /* the end in foxfire's blue, behind a zigzag, deeper at the very tip */
    var z = 8;
    c.fillStyle = '#b8e4ff'; c.beginPath(); c.moveTo(L[z][0], L[z][1]);
    c.lineTo(M[z + 1][0] + M[z + 1][2] * 2.6, M[z + 1][1] + M[z + 1][3] * 2.6); c.lineTo(M[z][0], M[z][1]);
    c.lineTo(M[z + 1][0] - M[z + 1][2] * 2.6, M[z + 1][1] - M[z + 1][3] * 2.6); c.lineTo(R[z][0], R[z][1]);
    c.lineTo(R[N][0] + ux * 14, R[N][1] + uy * 14); c.lineTo(L[N][0] + ux * 14, L[N][1] + uy * 14); c.closePath(); c.fill();
    c.fillStyle = '#6fb6f2'; c.beginPath(); c.moveTo(L[N - 1][0], L[N - 1][1]);
    c.lineTo(M[N][0], M[N][1]); c.lineTo(R[N - 1][0], R[N - 1][1]);
    c.lineTo(R[N][0] + ux * 14, R[N][1] + uy * 14); c.lineTo(L[N][0] + ux * 14, L[N][1] + uy * 14); c.closePath(); c.fill();
    /* the streak of light along its top */
    c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.beginPath();
    for (i = 2; i <= 8; i++) { var h = M[i], hk = 2.4 + Math.sin(i / N * Math.PI) * 1.6; if (i === 2) c.moveTo(h[0] + h[2] * hk, h[1] + h[3] * hk); else c.lineTo(h[0] + h[2] * hk, h[1] + h[3] * hk); }
    c.stroke();
    c.restore();
    c.strokeStyle = 'rgba(30,40,60,.8)'; c.lineWidth = 1.3; plume(); c.stroke();
    c.restore();
  }
  var FOX_TAILS_S = null;
  function foxTails(c, S, o, n) {
    /* their outline softer than his one tail's: nine dark edges together read as a grid */
    if (!FOX_TAILS_S || FOX_TAILS_S.of !== S) { FOX_TAILS_S = Object.create(S); FOX_TAILS_S.of = S; FOX_TAILS_S.outline = 'rgba(36,48,66,.5)'; }
    var one = S.tailArt === 'anime' ? kitTail : foxTail;
    var order = [], i;
    for (i = 0; i < n; i++) order.push(i);
    order.sort(function (a, b) { return Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2); });
    order.forEach(function (i) {
      var k = i - (n - 1) / 2, a = k * 0.28, sc = 1 - Math.abs(k) / n * 0.5;
      c.save(); c.translate(0, 15); c.rotate(-a); c.scale(sc, sc); c.translate(0, -15);
      one(c, FOX_TAILS_S, o);
      c.restore();
    });
  }
  /* Drawn on its own, not on another animal's frame (the owner, 16 Dec
     2026: the first try, built on the husky, showed it). One outline round
     head and body together, the way a fox in winter fur is one soft shape
     from above: the head a broad heart, its cheeks flaring out behind the
     eyes, the muzzle short and narrow to a black nose; a thin neck in its
     ruff; a body round as a loaf; the whole edge in tufts. The legs hardly
     show under so much fur: four furred paws peeping out in a trot, in
     diagonal pairs, and the body swaying over them, head and rump each
     the other way. */
  var FOX_HALF = [[-39.6, 0], [-38.2, 1.6], [-36, 2.6], [-33.4, 3.5], [-31, 5.4], [-29, 8.4],
                  [-27, 10.8], [-25, 11.4], [-23.2, 10], [-21.6, 7.8], [-19.8, 8], [-17, 10.2],
                  [-12, 11.8], [-7, 12.2], [-2, 10.6], [3, 8.8], [7, 9.6], [10.6, 10.8], [13.8, 10],
                  [16.2, 7.4], [17.6, 3.6], [18, 0]];
  function foxHalfW(y) {
    for (var i = 1; i < FOX_HALF.length; i++) {
      var a = FOX_HALF[i - 1], b = FOX_HALF[i];
      if (y <= b[0]) return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]);
    }
    return 0;
  }
  function bodyFox(c, S, ang, wag, o) {
    var g = o.gait || 0, sway = o.still ? 0 : Math.sin(g) * 0.9;
    function sx(y) { return sway * Math.sin(y * 0.055); }
    /* the outline: down the left side and up the right, a tuft every two
       units from the eyes back, the cheeks' longest tufts flaring behind */
    var L = [], R = [], y, n = 0;
    for (y = -39.6; y <= 18; y += 1.7, n++) {
      var w = foxHalfW(y);
      if (y > -31) w += (n % 2 ? 0.85 : -0.25);
      if (y > -27 && y < -23) w += (n % 2 ? 1.6 : 0);
      L.push([sx(y) - w, y]); R.push([sx(y) + w, y]);
    }
    var sil = L.concat(R.reverse());
    function outline(cc) { smoothClosed(cc, sil); }

    /* the legs in a trot, the diagonal pairs together: a foreleg reaching
       out beside the neck while the hind leg across from it comes forward
       under him, slender, on furred paws. The hind legs go in before the
       tail, which is carried over them (the owner, 16 Dec 2026: a hind paw
       kept coming up over its root), the forelegs after it. */
    function foxLeg(P, i) {
      var k = P[0], ph = o.still ? (i < 2 ? 0.6 : -0.6) : Math.cos(g + P[1]), fore = i < 2;
      var hy0 = fore ? -13 : 10, fy = fore ? -18 - 6.5 * ph : 15 - 6 * ph;
      var hx0 = sx(hy0) + k * 6.6, fx = sx(fy) + k * (fore ? 12.4 : 10.8);
      c.lineCap = 'round';
      if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 4.2; c.beginPath(); c.moveTo(hx0, hy0); c.lineTo(fx, fy); c.stroke(); }
      c.strokeStyle = S.legs; c.lineWidth = 2.8;
      c.beginPath(); c.moveTo(hx0, hy0); c.lineTo(fx, fy); c.stroke();
      c.strokeStyle = S.body[0]; c.globalAlpha = 0.5; c.lineWidth = 1;        // the light down its front
      c.beginPath(); c.moveTo(hx0 - k * 0.5, hy0); c.lineTo(fx - k * 0.6, fy); c.stroke(); c.globalAlpha = 1;
      /* the paw: furred all over, as an arctic fox's are even underneath,
       four toes just showing in the fur at its front, a tuft out behind */
      var py = fy + (fore ? -0.8 : 0.8), dir = fore ? -1 : 1;
      c.fillStyle = S.paw;
      c.beginPath(); c.ellipse(fx, py, 2.1, 2.7, 0, 0, 6.2832); c.fill();
      if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 0.8; c.stroke(); }
      c.fillStyle = S.paw;
      c.beginPath();
      for (var t = 0; t < 4; t++) { var tx = fx + (t - 1.5) * 1, ty = py + dir * 2.3; c.moveTo(tx + 0.7, ty); c.arc(tx, ty, 0.7, 0, 6.2832); }
      c.fill();
      if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 0.45; c.stroke(); }
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.5; c.beginPath();
      c.moveTo(fx - 0.6, py - dir * 2.4); c.lineTo(fx - 1, py - dir * 3.6); c.moveTo(fx + 0.6, py - dir * 2.4); c.lineTo(fx + 1, py - dir * 3.6);
      c.stroke();
    }
    var LEGS = [[-1, 0], [1, Math.PI], [1, 0], [-1, Math.PI]];
    foxLeg(LEGS[2], 2); foxLeg(LEGS[3], 3);
    if (S.tails > 1) foxTails(c, S, o, S.tails); else foxTail(c, S, o);
    foxLeg(LEGS[0], 0); foxLeg(LEGS[1], 1);

    /* the coat, lit from the upper left like the hill */
    c.beginPath(); outline(c);
    if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 2.2; c.lineJoin = 'round'; c.stroke(); }
    var bg = c.createLinearGradient(-12, -30, 12, 18);
    bg.addColorStop(0, S.body[0]); bg.addColorStop(0.5, S.body[1]); bg.addColorStop(1, S.body[2]);
    c.fillStyle = bg; c.fill();
    c.save();
    c.clip();
    /* the darker line down his back, the paler fur of his flanks */
    c.lineCap = 'round';
    [[9, 0.1], [5.5, 0.14], [2.6, 0.16]].forEach(function (D) {
      c.strokeStyle = S.body[2]; c.globalAlpha = D[1]; c.lineWidth = D[0];
      c.beginPath(); c.moveTo(sx(-21), -21);
      for (var yy = -18; yy <= 20; yy += 3) c.lineTo(sx(yy), yy);
      c.stroke();
    });
    c.globalAlpha = 1;
    var pale = S.mark;
    [-1, 1].forEach(function (k) {
      softPatch(c, sx(-4) + k * 10.4, -4, 3.6, 12, pale.replace(/[\d.]+\)$/, function (a) { return (parseFloat(a) * 0.55).toFixed(3) + ')'; }));
      softPatch(c, sx(-25.6) + k * 8, -25.6, 4.6, 3.8, pale);                // the cheeks
      softPatch(c, sx(-20.6) + k * 5.4, -20.6, 3, 2.6, pale);                // the ruff at the throat
    });
    softPatch(c, sx(-35), -35, 2.6, 3.8, pale);                              // the top of the muzzle
    if (S.cream) {                                   // a winter coat's faint cream, at the throat and low on the flanks
      softPatch(c, sx(-21), -21, 4.4, 3, S.cream);
      [-1, 1].forEach(function (k) { softPatch(c, sx(4) + k * 9.4, 4, 2.6, 8, S.cream); });
    }
    if (S.saddle) softPatch(c, sx(-2), -2, 6, 18, S.saddle);
    /* where the light falls fullest: the crown, the shoulders, the hips */
    [[-28.5, 6.5, 0.32], [-10, 8.5, 0.22], [10, 7.5, 0.18]].forEach(function (H) {
      var hy = H[0], hx = sx(hy) - 2.4, rg = c.createRadialGradient(hx - 1, hy - 1.5, 0.5, hx, hy, H[1]);
      rg.addColorStop(0, 'rgba(255,255,255,' + H[2] + ')'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = rg; c.beginPath(); c.arc(hx, hy, H[1], 0, 6.2832); c.fill();
    });
    /* the shoulder blades and the hips rising under the fur, in shade only */
    c.strokeStyle = S.body[2]; c.globalAlpha = 0.28; c.lineWidth = 1.4;
    [-1, 1].forEach(function (k) {
      c.beginPath(); c.moveTo(sx(-16) + k * 3, -16.5); c.quadraticCurveTo(sx(-12) + k * 7.6, -13.5, sx(-7) + k * 7, -6.8); c.stroke();
      c.beginPath(); c.moveTo(sx(7) + k * 4, 7); c.quadraticCurveTo(sx(11) + k * 8, 9.5, sx(15) + k * 5.4, 14.6); c.stroke();
    });
    c.globalAlpha = 1;
    /* the ruff: the fur of the neck standing in a ring of locks */
    c.lineWidth = 0.9;
    for (var rp = 0; rp < 2; rp++) {
      c.strokeStyle = rp ? 'rgba(14,18,30,.14)' : 'rgba(255,255,255,.4)';
      c.beginPath();
      for (var ri = -4; ri <= 4; ri++) {
        var rx = sx(-20) + ri * 2 + (rp ? 0.6 : 0), ry = -20.4 + Math.abs(ri) * 0.5 + (rp ? 0.5 : 0);
        c.moveTo(rx, ry); c.quadraticCurveTo(rx + ri * 0.25, ry + 1.6, rx + ri * 0.45, ry + 3);
      }
      c.stroke();
    }
    /* longer locks over the flanks, a lit ridge with its shade beside it */
    [-1, 1].forEach(function (k) {
      for (var li = 0; li < 4; li++) {
        var ly = -10 + li * 6.4, lx = sx(ly) + k * (foxHalfW(ly) - 3.4);
        c.strokeStyle = 'rgba(14,18,30,.16)'; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(lx + k * 0.4 + 0.5, ly + 0.6); c.quadraticCurveTo(lx + k * 1.8 + 0.5, ly + 3, lx + k * 2.2 + 0.5, ly + 5.6); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.9;
        c.beginPath(); c.moveTo(lx, ly); c.quadraticCurveTo(lx + k * 1.4, ly + 2.4, lx + k * 1.8, ly + 5); c.stroke();
      }
    });
    /* the fur: soft strands lying back, here and there, never in rows */
    c.lineWidth = 0.7;
    for (var pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? 'rgba(12,14,22,.13)' : 'rgba(255,255,255,.17)';
      c.beginPath();
      for (var fi = 0; fi < 34; fi++) {
        var hr = Math.sin(fi * 12.9898 + 4.1) * 43758.5453, u = hr - Math.floor(hr);
        var hv = Math.sin(fi * 78.233 + 1.7) * 43758.5453, v = hv - Math.floor(hv);
        var fy2 = -22 + u * 37, hw = foxHalfW(fy2) - 2, fx2 = sx(fy2) + (v * 2 - 1) * hw;
        var lean = (fx2 - sx(fy2)) * 0.3, len = 1.8 + v * 1, ox = pass ? 0.7 : 0;
        c.moveTo(fx2 + ox, fy2); c.quadraticCurveTo(fx2 + ox + lean * 0.5, fy2 + len * 0.6, fx2 + ox + lean, fy2 + len);
      }
      c.stroke();
    }
    c.restore();

    /* the ears: short and round, low on the sides of the crown and turned
       back, their dark backs to us, fringed with pale fur */
    [-1, 1].forEach(function (k) {
      c.save(); c.translate(sx(-27.6) + k * 7.2, -27.6); c.rotate(k * 1.75);
      c.beginPath();
      c.moveTo(-3, 0.6); c.quadraticCurveTo(-2.4, -3.2, -0.2, -5.6); c.quadraticCurveTo(0.5, -5.9, 0.9, -5.2);
      c.quadraticCurveTo(2.8, -2.4, 3, 0.6); c.closePath();
      c.fillStyle = S.body[2]; c.fill();
      if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 0.9; c.stroke(); }
      c.fillStyle = pale;                              // the fur inside, showing at its front edge
      c.beginPath(); c.moveTo(-2.4, 0.2); c.quadraticCurveTo(-1.9, -2.6, -0.3, -4.4); c.quadraticCurveTo(-0.4, -1.8, 0.2, 0.4); c.closePath(); c.fill();
      if (S.earTip) { c.fillStyle = S.earTip; c.beginPath(); c.ellipse(0.2, -4.6, 1.3, 1, 0, 0, 6.2832); c.fill(); }
      c.restore();
    });

    /* the eyes: almonds slanting up and out, amber close up */
    var E = eyeState();
    [-1, 1].forEach(function (k) {
      var ex = sx(-31.4) + k * 3.8, ey = -31.4;
      c.save(); c.translate(ex, ey); c.rotate(k * 0.28);
      if (E.shut < 0.3) {
        c.strokeStyle = '#141418'; c.lineWidth = 0.9;
        c.beginPath(); c.moveTo(-1.8, 0); c.quadraticCurveTo(0, 0.7, 1.8, 0); c.stroke();
      } else {
        var h = 1.15 * E.shut * E.wide;
        c.beginPath(); c.moveTo(-1.9, 0); c.quadraticCurveTo(0, -h * 1.6, 1.9, 0); c.quadraticCurveTo(0, h * 1.6, -1.9, 0); c.closePath();
        c.fillStyle = DETAIL ? (S.eye || '#d6a03c') : '#17161a'; c.fill();
        c.strokeStyle = '#121216'; c.lineWidth = 0.5; c.stroke();
        if (DETAIL) { c.lineWidth = 0.35; c.beginPath(); c.moveTo(1.9, 0); c.lineTo(2.6, 0.1); c.stroke(); }   // a fox's black liner past the corner
        if (DETAIL) { c.fillStyle = '#121216'; c.beginPath(); c.ellipse(E.lx * 0.4, E.ly * 0.3, 0.5, h * 0.95, 0, 0, 6.2832); c.fill(); }
        c.fillStyle = 'rgba(255,255,255,.85)';
        c.beginPath(); c.arc(-0.5, -0.4, 0.38, 0, 6.2832); c.fill();
      }
      c.restore();
    });
    /* the nose, a rounded black triangle; whiskers close up */
    var nx = sx(-38.6);
    c.fillStyle = S.nose;
    c.beginPath(); c.moveTo(nx - 1.7, -38.2); c.quadraticCurveTo(nx, -40.4, nx + 1.7, -38.2); c.quadraticCurveTo(nx, -36.8, nx - 1.7, -38.2); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.4)';
    c.beginPath(); c.ellipse(nx - 0.5, -38.9, 0.55, 0.3, 0, 0, 6.2832); c.fill();
    if (DETAIL || !GX.LITE) {
      c.strokeStyle = S.whisker || 'rgba(255,255,255,.5)'; c.lineWidth = 0.35;
      [-1, 1].forEach(function (k) {
        c.beginPath();
        c.moveTo(nx + k * 1.6, -35.6); c.quadraticCurveTo(nx + k * 5, -36.4, nx + k * 8.4, -35.2);
        c.moveTo(nx + k * 1.6, -35); c.quadraticCurveTo(nx + k * 5.2, -34.6, nx + k * 8.6, -32.8);
        c.stroke();
      });
    }
  }

  /* The polar bear, walking: the long neck and the narrow head that a
     polar bear has, a deep body heaved along on big flat paws, the dark
     claws past them, small round ears and a black nose. Cream, heavy-lined,
     with the slate shade down his sides doing what the owl's barring does. */
  function bodyBear(c, S, ang, wag, o) {
    var LEGS = [];
    [-1, 1].forEach(function (k) {
      var ef = walkLeg(o, k, true, 1), eh = walkLeg(o, k, false, 1);
      LEGS.push(runLegSpec(k, k * 10, -12, k * 14, -21 - 6 * ef, 6.4, 5, 0, true));
      LEGS.push(runLegSpec(k, k * 10, 17, k * 13.2, 27 + 6 * eh, 7.2, 5.2, 0, false));
    });
    function build(cc) {
      lump(cc, 0, 18, 13.6, 12, 0);                  // haunches, the highest point
      lump(cc, 0, 5, 13.4, 13.4, 0);                 // belly
      lump(cc, 0, -6, 14, 12.4, 0);                  // chest
      lump(cc, 0, -14, 13, 8.8, 0);                  // shoulders
      lump(cc, 0, -23, 7.4, 8, 0);                   // the long neck
      lump(cc, 0, -31.5, 6.8, 6.8, 0);               // skull, small for the size of him
      lump(cc, 0, -38.5, 4.2, 5.4, 0);               // muzzle
    }
    LEGS.forEach(function (L) { runLeg(c, S, L, S.legs); });
    LEGS.forEach(function (L) { pawTop(c, L, S, 9.4, 5.2, S.paw, true); if (L.sy < 0) clawsAt(c, L, 4, 9.4, 1.6, S.claw); });
    var bg = c.createLinearGradient(-12, -36, 14, 30);
    bg.addColorStop(0, S.body[0]); bg.addColorStop(0.5, S.body[1]); bg.addColorStop(1, S.body[2]);
    oneSilhouette(c, S, build, bg);
    c.save();
    c.beginPath(); build(c); c.clip();
    sphere(c, 0, -14, 12, 9, 0, 0.5);
    sphere(c, 0, 18, 12.4, 11.6, 0, 0.5);
    sphere(c, 0, -31.5, 6.8, 6.8, 0, 0.6);
    /* the shade along the side away from the sun, and down both flanks:
       the slate that holds his shape on white ice */
    innerShade(c, build, 'rgba(84,100,128,.9)', 5);
    [-1, 1].forEach(function (k) {
      softPatch(c, k * 12.5, 2, 4.6, 17, 'rgba(110,124,150,.32)');
      softPatch(c, k * 7.4, -24, 2.6, 6, 'rgba(110,124,150,.26)');
    });
    softPatch(c, 0, -2, 7, 12, 'rgba(255,255,250,.5)');                  // light down the spine
    furStrokes(c, null, -13, 13, -26, 28, 'rgba(255,255,255,.35)', 'rgba(120,106,84,.2)');
    c.restore();
    /* the tail, a small round stub */
    c.fillStyle = S.body[1];
    c.beginPath(); c.ellipse(0, 30.4, 3, 2.6, 0, 0, 6.2832); c.fill();
    if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 1.1; c.stroke(); }
    /* the ears, small and round, set low on the sides of the skull */
    [-1, 1].forEach(function (k) {
      c.fillStyle = S.body[1];
      c.beginPath(); c.ellipse(k * 6.2, -29.8, 2.1, 1.7, k * 0.6, 0, 6.2832); c.fill();
      if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 0.9; c.stroke(); }
    });
    eyes(c, -35.6, 3.1, 0.4, 1.3, '#14161a');
    c.fillStyle = S.nose;                            // the black nose, wide
    c.beginPath(); c.ellipse(0, -43.3, 2.5, 1.7, 0, 0, 6.2832); c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)';
    c.beginPath(); c.ellipse(-0.8, -43.8, 0.9, 0.45, 0, 0, 6.2832); c.fill();
  }

  /* The wolverine, loping: low and broad, a small bear in the shape of a
     weasel. Dark brown, with the pale band that runs from each shoulder
     down the flank and meets its twin over the root of the tail, a pale
     brow across the face, small round ears, a bushy tail, and big dark paws
     with pale claws. The lope bunches him up and stretches him out. */
  function wolverineStretch(o) { return 1 + 0.07 * gallopE(o, 0); }
  function bodyWolverine(c, S, ang, wag, o) {
    var g = o.gait || 0, lift = o.lift || 0;
    var str = wolverineStretch(o), ys = function (y) { return y * str; };
    /* the bushy tail first, under the rump, swinging */
    var side = tailSide(o);
    var tsw = 0.2 * side + (o.still ? 0 : swing(o, 0.5, 0.18)) - ang * 0.3;
    var t0 = [0, ys(20)], t1 = [5 * Math.sin(tsw), ys(20) + 9], t2 = [10 * Math.sin(tsw + 0.3 * side), ys(20) + 17];
    c.save();
    c.lineCap = 'round';
    /* bushy: three soft lumps along its line, fattest in the middle */
    function tailBuild(cc) {
      lump(cc, t0[0], t0[1] + 2, 4.6, 5, 0);
      lump(cc, t1[0], t1[1], 6, 6.6, Math.atan2(t2[0] - t0[0], t2[1] - t0[1]) * -1);
      lump(cc, (t1[0] + t2[0]) / 2, (t1[1] + t2[1]) / 2 + 2, 4.6, 5.6, 0);
    }
    oneSilhouette(c, S, tailBuild, S.body[2]);
    c.save(); c.beginPath(); tailBuild(c); c.clip();
    softPatch(c, t1[0] - 1, t1[1] - 1, 4, 5, 'rgba(120,96,74,.5)');
    c.restore();
    c.restore();
    var LEGS = [];
    [-1, 1].forEach(function (k) {
      var ef = o.still ? 0 : lift > 0.05 ? 1 : Math.cos(g + (k > 0 ? 0.3 : 0));
      var eh = o.still ? 0 : lift > 0.05 ? 1 : Math.cos(g + (k > 0 ? 0.45 : 0.1));
      LEGS.push(runLegSpec(k, k * 8.4, ys(-11), k * 11, -19 - 9 * ef, 5.6, 4.2, 0, true));
      LEGS.push(runLegSpec(k, k * 8.4, ys(12), k * 10.5, 20 + 9 * eh, 6.2, 4.4, 0, false));
    });
    function build(cc) {
      lump(cc, 0, ys(13), 11.2, 10, 0);              // haunches
      lump(cc, 0, ys(3), 10.8, 10.4, 0);             // back
      lump(cc, 0, ys(-6), 11.6, 10, 0);              // chest
      lump(cc, 0, ys(-13), 11.4, 7.6, 0);            // shoulders
      lump(cc, 0, ys(-19), 8.4, 5.2, 0);             // neck
      lump(cc, 0, ys(-24.6), 8.6, 6.8, 0);           // head, broad
      lump(cc, 0, ys(-30.4), 5, 4.2, 0);             // muzzle, short
    }
    LEGS.forEach(function (L) { runLeg(c, S, L); });
    LEGS.forEach(function (L) { pawTop(c, L, S, 7.4, 4.6, S.paw, true); clawsAt(c, L, 5, 7.4, 1.5, S.claw); });
    var bg = c.createLinearGradient(-10, -32, 12, 24);
    bg.addColorStop(0, S.body[0]); bg.addColorStop(0.55, S.body[1]); bg.addColorStop(1, S.body[2]);
    oneSilhouette(c, S, build, bg);
    c.save();
    c.beginPath(); build(c); c.clip();
    sphere(c, 0, ys(-13), 11, 8, 0, 0.45);
    sphere(c, 0, ys(13), 11, 10, 0, 0.45);
    /* the band, each side: from the shoulder down the flank and in over
       the rump to the tail, soft-edged, the colour of dry grass */
    c.lineCap = 'round'; c.lineJoin = 'round';
    [[6, 0.3], [3.2, 0.75]].forEach(function (p) {
      c.strokeStyle = S.mark; c.globalAlpha = p[1]; c.lineWidth = p[0];
      c.beginPath();
      [-1, 1].forEach(function (k) {
        c.moveTo(k * 5.8, ys(-10));
        c.bezierCurveTo(k * 9.4, ys(-3), k * 9.2, ys(9), k * 3.6, ys(17));
        c.lineTo(0, ys(18.4));
      });
      c.stroke();
    });
    c.globalAlpha = 1;
    softPatch(c, 0, ys(-26.4), 7.6, 2.8, S.brow);    // the pale brow
    softPatch(c, 0, ys(-30.6), 3.8, 3.2, 'rgba(24,16,12,.6)');           // the dark mask below it
    furStrokes(c, null, -12, 12, -20, 22, 'rgba(255,236,210,.14)', 'rgba(10,6,4,.16)');
    c.restore();
    [-1, 1].forEach(function (k) {                   // small round ears, pale-rimmed
      c.fillStyle = S.body[2];
      c.beginPath(); c.ellipse(k * 7.8, ys(-22.2), 2.2, 1.8, k * 0.6, 0, 6.2832); c.fill();
      c.strokeStyle = 'rgba(200,180,150,.45)'; c.lineWidth = 0.6; c.stroke();
    });
    eyes(c, ys(-28.2), 3.5, 0.4, 1.2, '#0c0806');
    c.fillStyle = S.nose;
    c.beginPath(); c.ellipse(0, ys(-34.2), 2, 1.4, 0, 0, 6.2832); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.beginPath(); c.ellipse(-0.6, ys(-34.6), 0.7, 0.4, 0, 0, 6.2832); c.fill();
  }

  /* The snow monkey (a Japanese macaque), sliding down on her back, head
     first, making a snow angel as she goes (the owner, 1 Dec 2026). On
     her belly she showed her face to the sky, which an animal seen from
     above cannot do; on her back the red face really is turned up to us
     and the paler fur of her chest and belly shows. Her arms lie out to
     her sides on the ice, nearly straight, and sweep in a slow arc from
     down by her hips up beside her head and back, her legs opening as the
     arms go up and closing as they come down, the way you make an angel
     in the snow. All of it lies on the ice, so arms and legs are traced
     into the body's own outline and grow out of it with no seam. She cuts
     a groove like a penguin, and her hands leave their marks at each end
     of the sweep (MONKEY_MARKS). */
  /* 0 arms down by the hips, 1 up beside the head; `pull` how far into
     the snap back she is (0 while they rise). They go up slowly along
     her sides, then she pulls them in to her body quickly, to push
     herself on (the owner, 1 Dec 2026): seven tenths of the stroke up,
     three down, the pull fast at first and easing as the hands reach her
     hips (gait * 0.55, as the marks are timed). */
  var MONKEY_UP = 0.7;
  function monkeySweep(o) {
    if (o.still) return { w: 0.35, pull: 0 };
    var u = ((o.gait || 0) * 0.55) / 6.2832; u -= Math.floor(u);
    if (u < MONKEY_UP) { var t = u / MONKEY_UP; return { w: t * t * (3 - 2 * t), pull: 0 }; }
    var d = (u - MONKEY_UP) / (1 - MONKEY_UP);
    return { w: Math.pow(1 - d, 2.2), pull: d };
  }
  function bodyMonkey(c, S, ang, wag, o) {
    var M = monkeySweep(o), w = M.w;
    /* the pull is the push: she surges forward a little with it */
    var surge = M.pull > 0 ? Math.sin(M.pull * Math.PI) * 0.07 : 0;
    var ys = function (y) { return y * (1 + surge); };
    var th = (150 - 110 * w) * Math.PI / 180, AL = 16.5;        // the arm's angle from straight ahead, and its length
    var lt = (176 - 30 * w) * Math.PI / 180, LL = 12.5;         // the legs', opening as the arms go up
    var ARMS = [], LEGS = [];
    [-1, 1].forEach(function (k) {
      var sx = k * 8.6, sy = ys(-10);
      ARMS.push(runLegSpec(k, sx, sy, sx + k * Math.sin(th) * AL, sy - Math.cos(th) * AL, 4.4, 3.1, 0, th < Math.PI / 2));
      var bx = k * 6.4, by = ys(13);
      LEGS.push(runLegSpec(k, bx, by, bx + k * Math.sin(lt) * LL, by - Math.cos(lt) * LL, 6, 4.2, 0, false));
    });
    function shag(cc, cx, cy, rx, ry, n, lock) {
      var pts = [];
      for (var i = 0; i < n; i++) {
        var a = i / n * 6.2832, l = (i % 2 ? lock : -lock * 0.5);
        pts.push([cx + Math.sin(a) * (rx + l), cy - Math.cos(a) * (ry + l * 0.7)]);
      }
      smoothClosed(cc, pts);
    }
    function build(cc) {
      shag(cc, 0, ys(3), 11.4, 14.4, 34, 0.9);       // the body, belly up
      lump(cc, 0, ys(-9.5), 11.2, 7, 0);             // shoulders
      shag(cc, 0, ys(-19.4), 10.2, 9.8, 26, 0.8);    // the head in its ruff
      ARMS.forEach(function (L) { leg(cc, L); });
      LEGS.forEach(function (L) { leg(cc, L); });
    }
    var bg = c.createLinearGradient(-10, -28, 12, 20);
    bg.addColorStop(0, S.body[0]); bg.addColorStop(0.55, S.body[1]); bg.addColorStop(1, S.body[2]);
    oneSilhouette(c, S, build, bg);
    c.save();
    c.beginPath(); build(c); c.clip();
    sphere(c, 0, ys(-19.4), 10, 9.6, 0, 0.5);
    sphere(c, 0, ys(3), 11, 14, 0, 0.4);
    softPatch(c, 0, ys(3), 8, 12, 'rgba(232,222,208,.72)');            // the paler chest and belly
    softPatch(c, 0, ys(-9), 7, 4, 'rgba(232,222,208,.5)');
    /* the limbs' own shading inside the outline: a soft well where each
       leaves the body and light along the top, none of it a line */
    ARMS.forEach(function (L) { legShade(c, L, 'rgba(40,30,22,.2)'); });
    LEGS.forEach(function (L) { legShade(c, L, 'rgba(40,30,22,.2)'); });
    furStrokes(c, null, -26, 26, -36, 30, 'rgba(255,250,240,.2)', 'rgba(40,30,22,.14)');
    c.restore();
    /* her hands and feet, dark, on the ice; the snow she sweeps aside
       heaped a little at each hand */
    ARMS.forEach(function (L) {
      var q = legPts(L);
      if (!o.still) { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(q.tx + L.k * 2.6, q.ty, 2.2, 3.4, 0, 0, 6.2832); c.fill(); }
      pawTop(c, L, S, 5, 3.3, S.paw, true);
    });
    LEGS.forEach(function (L) { pawTop(c, L, S, 6.2, 3.4, S.paw, true); });
    /* the ears, small and bare, at the sides of the head */
    [-1, 1].forEach(function (k) {
      c.fillStyle = shade(S.face, 0.15);
      c.beginPath(); c.ellipse(k * 9.6, ys(-19.6), 1.7, 2.3, k * 0.3, 0, 6.2832); c.fill();
      if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 0.7; c.stroke(); }
    });
    /* the face, turned up to us: red, heart-shaped, bare, in its ruff */
    var fy = ys(-19.2);
    var fg = c.createRadialGradient(-1.4, fy - 1.6, 0.4, 0, fy, 7.4);
    fg.addColorStop(0, '#f39a92'); fg.addColorStop(0.65, S.face); fg.addColorStop(1, shade(S.face, -0.25));
    c.fillStyle = fg;
    c.beginPath();
    c.moveTo(0, fy - 4.2);
    c.bezierCurveTo(-2.8, fy - 7, -7.4, fy - 5, -6.6, fy - 0.2);
    c.bezierCurveTo(-6, fy + 3.4, -2.8, fy + 5.6, 0, fy + 6.2);
    c.bezierCurveTo(2.8, fy + 5.6, 6, fy + 3.4, 6.6, fy - 0.2);
    c.bezierCurveTo(7.4, fy - 5, 2.8, fy - 7, 0, fy - 4.2);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(90,40,36,.45)'; c.lineWidth = 0.7; c.stroke();
    var E = eyeState();
    c.strokeStyle = shade(S.face, -0.3); c.lineWidth = 0.9; c.lineCap = 'round';   // the brows, lifted and arched
    [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(k * 1.1, fy - 2.9); c.quadraticCurveTo(k * 2.6, fy - 4.3, k * 4.1, fy - 3.1); c.stroke(); });
    [-1, 1].forEach(function (k) { softPatch(c, k * 3.9, fy + 1.4, 1.9, 1.3, 'rgba(255,150,150,.55)'); });     // a blush
    [-1, 1].forEach(function (k) {
      var ex = k * 2.5, ey = fy - 0.9;
      if (E.shut < 0.3) {
        c.strokeStyle = '#3a1a14'; c.lineWidth = 0.75; c.lineCap = 'round';
        c.beginPath(); c.moveTo(ex - 1.2, ey); c.quadraticCurveTo(ex, ey + 0.5, ex + 1.2, ey); c.stroke();
        return;
      }
      c.fillStyle = '#6a4420';                       // amber-brown eyes
      c.beginPath(); c.ellipse(ex, ey, 1.3 * E.wide, 1.2 * E.shut * E.wide, 0, 0, 6.2832); c.fill();
      c.fillStyle = '#140c08';
      c.beginPath(); c.arc(ex + E.lx * 0.4, ey + E.ly * 0.4, 0.65, 0, 6.2832); c.fill();
      c.fillStyle = 'rgba(255,255,255,.85)';
      c.beginPath(); c.arc(ex - 0.4, ey - 0.45, 0.3, 0, 6.2832); c.fill();
      /* the cheek pushed up under the eye, as it is in a real smile */
      c.fillStyle = fg;
      c.beginPath(); c.moveTo(ex - 1.7, ey + 1.6); c.quadraticCurveTo(ex, ey - 0.1, ex + 1.7, ey + 1.6);
      c.quadraticCurveTo(ex, ey + 1.1, ex - 1.7, ey + 1.6); c.closePath(); c.fill();
      c.strokeStyle = shade(S.face, -0.32); c.lineWidth = 0.45;
      c.beginPath(); c.moveTo(ex - 1.5, ey + 1.35); c.quadraticCurveTo(ex, ey + 0.2, ex + 1.5, ey + 1.35); c.stroke();
    });
    c.fillStyle = shade(S.face, -0.35);              // the nose and a small mouth
    [-1, 1].forEach(function (k) { c.beginPath(); c.ellipse(k * 0.65, fy + 2.2, 0.5, 0.35, 0, 0, 6.2832); c.fill(); });
    c.strokeStyle = shade(S.face, -0.4); c.lineWidth = 0.6; c.lineCap = 'round';
    /* a smile (the owner, 1 Dec 2026): open a little, the corners up */
    c.fillStyle = '#7c2b2b';
    c.beginPath(); c.moveTo(-2.4, fy + 3.3); c.quadraticCurveTo(0, fy + 4.1, 2.4, fy + 3.3);
    c.quadraticCurveTo(0, fy + 6.3, -2.4, fy + 3.3); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,170,160,.7)';            // the tongue's tip, just showing
    c.beginPath(); c.ellipse(0, fy + 4.9, 1.1, 0.55, 0, 0, 6.2832); c.fill();
    c.strokeStyle = shade(S.face, -0.4); c.lineWidth = 0.55; c.lineCap = 'round';
    [-1, 1].forEach(function (k) {                    // the corners turned up
      c.beginPath(); c.moveTo(k * 2.3, fy + 3.4); c.quadraticCurveTo(k * 2.9, fy + 3.1, k * 3.1, fy + 2.5); c.stroke();
    });
  }

  /* The raven, flying. From above: long fingered wings, glossy black with
     a blue-violet sheen where the light lies on them, a wedge of a tail,
     and the heavy beak a raven has, well out past the head. Quicker beats
     than the owl's, and longer glides between them. */
  function ravenWing(c, S, k, span, sweep) {
    var W0 = [[5, -7], [13, -10.5], [22, -12], [30, -12.4]];
    var HAND = [[38, -11.4], [46, -9], [53, -6.4], [59, -3.6], [55.5, -1.6], [57.6, 1.4], [53.6, 2.6], [55, 5.2],
                [50.6, 5.6], [51.4, 8.4], [46.6, 8.4], [46.4, 11], [41.6, 10.8], [39, 12.6]];
    var W1 = [[30, 13.6], [21, 13.8], [12, 12.4], [6, 8.6]];
    function hand(p) {
      var dx = (p[0] - 30) * span, dy = p[1] + 12.4;
      var cs = Math.cos(sweep), sn = Math.sin(sweep);
      return [30 + dx * cs - dy * sn * 0.25, -12.4 + dx * sn + dy * cs];
    }
    var pts = W0.concat(HAND.map(hand), W1);
    c.save();
    c.scale(k, 1);
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) {
      var q = pts[i], pm = pts[i - 1];
      c.quadraticCurveTo(pm[0], pm[1], (pm[0] + q[0]) / 2, (pm[1] + q[1]) / 2);
    }
    c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    c.closePath();
    var wg = c.createLinearGradient(6, -12, 34, 14);
    wg.addColorStop(0, S.body[0]); wg.addColorStop(0.55, S.body[1]); wg.addColorStop(1, S.body[2]);
    c.fillStyle = wg;
    if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke(); }
    c.fill();
    c.save(); c.clip();
    /* the sheen, along the coverts where the light falls */
    var sh = c.createLinearGradient(8, -12, 30, 6);
    sh.addColorStop(0, 'rgba(120,140,220,0)'); sh.addColorStop(0.45, S.sheen); sh.addColorStop(1, 'rgba(120,140,220,0)');
    c.fillStyle = sh;
    c.beginPath(); c.ellipse(20, -4, 16, 6, -0.08, 0, 6.2832); c.fill();
    /* the feathers: the secondaries' tips along the trailing edge, then a
       faint line out to each finger of the hand */
    c.strokeStyle = 'rgba(150,160,190,.3)'; c.lineWidth = 0.7;
    for (var f = 0; f < 8; f++) {
      var fx = 7 + f * 3.2;
      c.beginPath(); c.arc(fx + 1.6, 12.6, 1.8, 0.35, Math.PI - 0.35); c.stroke();
    }
    var FING = [[59, -3.6], [57.6, 1.4], [55, 5.2], [51.4, 8.4], [46.4, 11]];
    for (f = 0; f < 5; f++) {
      var a0 = hand([32 + f * 1.4, -7 + f * 3.4]), a1 = hand([FING[f][0] - 2, FING[f][1] - 0.4]);
      c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.stroke();
    }
    c.strokeStyle = 'rgba(190,200,235,.4)'; c.lineWidth = 1.2;           // light on the leading edge
    c.beginPath(); c.moveTo(7, -8); c.quadraticCurveTo(18, -11.6, 30, -11.6);
    var h1 = hand([46, -8.4]); c.quadraticCurveTo(38, -11, h1[0], h1[1]); c.stroke();
    c.restore();
    c.restore();
  }
  function bodyRaven(c, S, ang, wag, o) {
    var g = o.gait || 0, turn = o.turn || 0;
    c.save();
    c.scale(0.8, 0.8);
    var f = o.still ? -1 : Math.sin(g * 0.85) * Math.max(0, Math.sin(g * 0.17) * 0.8 + 0.4);
    var up = Math.max(0, f);
    [-1, 1].forEach(function (k) {
      var bank = 1 - 0.08 * Math.abs(turn) - 0.05 * turn * k;
      ravenWing(c, S, k, (1 - 0.24 * up) * bank, 0.38 * up);
    });
    /* the tail: a raven's wedge, longest in the middle */
    c.beginPath();
    c.moveTo(-4.4, 12); c.lineTo(-8.6, 27); c.quadraticCurveTo(-4, 32.5, 0, 34.5);
    c.quadraticCurveTo(4, 32.5, 8.6, 27); c.lineTo(4.4, 12); c.closePath();
    if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 1.4; c.lineJoin = 'round'; c.stroke(); }
    c.fillStyle = S.body[1]; c.fill();
    c.save(); c.clip();
    c.strokeStyle = 'rgba(150,160,190,.28)'; c.lineWidth = 0.6;
    [-4, -1.4, 1.4, 4].forEach(function (x) {
      c.beginPath(); c.moveTo(x * 0.6, 14); c.lineTo(x * 1.6, 31); c.stroke();
    });
    c.restore();
    function build(cc) {
      lump(cc, 0, 3, 8, 13.5, 0);                    // the body
      lump(cc, 0, -9, 8, 7.4, 0);                    // chest and shoulders
      lump(cc, 0, -17.6, 6.2, 6.6, 0);               // the head
    }
    var bg = c.createRadialGradient(-3, -14, 2, 0, 0, 24);
    bg.addColorStop(0, S.body[0]); bg.addColorStop(0.6, S.body[1]); bg.addColorStop(1, S.body[2]);
    oneSilhouette(c, S, build, bg);
    c.save();
    c.beginPath(); build(c); c.clip();
    sphere(c, 0, -17.6, 6.2, 6.6, 0, 0.35);
    softPatch(c, -2, -6, 4.6, 9, S.sheen);           // the gloss along the back
    c.restore();
    /* the beak: heavy, a little hooked, well past the head */
    c.beginPath();
    c.moveTo(-2.8, -22.2); c.quadraticCurveTo(-2.2, -28, 0, -31.6);
    c.quadraticCurveTo(2.2, -28, 2.8, -22.2); c.closePath();
    c.fillStyle = S.nose; c.fill();
    if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 0.9; c.stroke(); }
    c.strokeStyle = 'rgba(200,210,230,.45)'; c.lineWidth = 0.7;          // the ridge of it
    c.beginPath(); c.moveTo(-0.2, -23); c.quadraticCurveTo(-0.3, -28, 0, -30.8); c.stroke();
    /* the bristles over its root, and the eyes on the sides of the head */
    c.fillStyle = S.body[1];
    c.beginPath(); c.ellipse(0, -22.4, 3, 1.6, 0, 0, 6.2832); c.fill();
    sideEyes(c, 4.4, -19.4, 1.05, 'rgba(60,64,80,.8)');
    c.restore();
  }

  /* The woolly mammoth, walking (the owner, 2 Dec 2026): the biggest thing
     on the hill. From above: the high dome of the skull and the hump over
     the shoulders, the back sloping down to the hips; a coat of long
     red-brown guard hair hanging past the body on both sides in a skirt of
     locks, the pale underwool showing through along the spine; small ears
     (a mammoth's were small, to keep the heat in); the two long tusks
     curving out, forward and in again, ivory going brown at the root; the
     trunk swinging between them; columns of legs with round feet and pale
     toenails just showing out of the hair, and a short tail with a tuft. */
  /* Short strokes with round ends, each its own width, as one fill: every
     stroke is the two round ends and the band between them, all wound the
     same way, so the nonzero rule fills the lot, exactly where the strokes
     lay. The mammoth's tusks and trunk were rows of such strokes drawn one
     by one, about seventy draws a frame (the owner's fps test, 4 Dec 2026:
     he cost nearly twice Snowcap to draw, and draws one at a time are what
     a phone's graphics chip is slowest at, SYSTEMS rows 169 and 212). */
  function capsules(c, list) {
    c.beginPath();
    for (var i = 0; i < list.length; i++) {
      var q = list[i], h = q[4] / 2, dx = q[2] - q[0], dy = q[3] - q[1], l = Math.sqrt(dx * dx + dy * dy) || 1;
      var nx = -dy / l * h, ny = dx / l * h;
      c.moveTo(q[0] + h, q[1]); c.arc(q[0], q[1], h, 0, 6.2832);
      c.moveTo(q[2] + h, q[3]); c.arc(q[2], q[3], h, 0, 6.2832);
      var ax = q[0] + nx, ay = q[1] + ny, bx = q[2] + nx, by = q[3] + ny, ex = q[2] - nx, ey = q[3] - ny, fx = q[0] - nx, fy = q[1] - ny;
      if ((ax * by - bx * ay) + (bx * ey - ex * by) + (ex * fy - fx * ey) + (fx * ay - ax * fy) >= 0) {
        c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(ex, ey); c.lineTo(fx, fy);
      } else { c.moveTo(ax, ay); c.lineTo(fx, fy); c.lineTo(ex, ey); c.lineTo(bx, by); }
      c.closePath();
    }
    c.fill();
  }
  function mammothSkirt(cc, o) {
    /* the cartoon's coat (2 Dec 2026): longer, shaggier locks, swinging
       wider as he walks; long and not so wide (3 Dec: "prea rotund"),
       as a mammoth's long body is */
    var pts = [], N = 40, sway = o && !o.still ? (o.gait || 0) * 0.8 : 0;
    for (var i = 0; i < N; i++) {
      var a = i / N * 6.2832, sx = Math.sin(a), cy = -Math.cos(a);
      var rx = 16.2 - Math.max(0, cy) * 2.4, ry = 28.4;
      var lock = (i % 2 ? 2.4 : -0.7) + Math.sin(sway + i * 1.3) * 1.1 * Math.abs(sx);
      var flank = Math.abs(sx) > 0.45 ? 1.6 : 0;
      pts.push([sx * (rx + lock + flank), 6 + cy * (ry + lock * 0.5)]);
    }
    smoothClosed(cc, pts);
  }
  function bodyMammoth(c, S, ang, wag, o) {
    var g = o.gait || 0;
    var LEGS = [];
    [-1, 1].forEach(function (k) {
      var ef = walkLeg(o, k, true, 1), eh = walkLeg(o, k, false, 1);
      LEGS.push(runLegSpec(k, k * 11, -9, k * 13.2, -20 - 5.6 * ef, 7.4, 6, 0, true));
      LEGS.push(runLegSpec(k, k * 10.6, 19, k * 12.4, 28.6 + 5.6 * eh, 7.6, 6, 0, false));
    });
    function body(cc) {
      lump(cc, 0, 21, 12.4, 12.6, 0);                // hips, lower than the shoulders
      lump(cc, 0, 7, 13.6, 15, 0);                   // barrel, long
      lump(cc, 0, -7, 14.6, 13.6, 0);                // the hump over the shoulders
      lump(cc, 0, -19, 10.4, 8, 0);                  // the short neck
      lump(cc, 0, -28, 10.8, 10.6, 0);               // the head of a cartoon
      lump(cc, 0, -35.8, 7.4, 5.8, 0);               // the brow, down to the trunk
    }
    function build(cc) { body(cc); mammothSkirt(cc, o); }
    /* the legs first, in the shade under all that hair */
    LEGS.forEach(function (L) { runLeg(c, S, L, S.legs); });
    LEGS.forEach(function (L) {
      pawTop(c, L, S, 8.2, 5.6, S.paw, false);
      clawsAt(c, L, 4, 7.2, 2.3, S.claw);            // the toenails, round the front of the foot
    });
    var bg = c.createLinearGradient(-16, -38, 18, 32);
    bg.addColorStop(0, S.body[0]); bg.addColorStop(0.5, S.body[1]); bg.addColorStop(1, S.body[2]);
    oneSilhouette(c, S, build, bg);
    c.save();
    c.beginPath(); build(c); c.clip();
    sphere(c, 0, -8, 14, 13, 0, 0.85);               // the hump, the highest point of him
    softPatch(c, 0, -18.6, 9, 3, 'rgba(26,12,4,.35)');   // the dip behind the skull
    sphere(c, 0, 19, 11.6, 12, 0, 0.45);
    sphere(c, 0, -28, 10.4, 10.2, 0, 0.95);          // the head
    LEGS.forEach(function (L) { pocket(c, L.sx, L.sy, 8, 'rgba(30,16,8,.22)'); });
    innerShade(c, build, 'rgba(26,12,4,.6)', 5);
    /* the pale underwool along the spine, and on the crown its tuft */
    softPatch(c, 0, 2, 7, 18, 'rgba(214,170,120,.42)');
    softPatch(c, -1, -30, 5, 4.4, 'rgba(226,186,138,.5)');
    /* the guard hair: long strands parted along the spine, falling out and
       back over the flanks, in two paths (light and dark) */
    c.lineCap = 'round';
    for (var pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? 'rgba(20,9,3,.15)' : 'rgba(246,206,156,.3)';
      c.lineWidth = pass ? 1.1 : 0.8;
      c.beginPath();
      for (var li = 0; li < 46; li++) {
        var side = li % 2 ? 1 : -1;
        var j = strandJit(li * 7 + 3 + pass, 5), j2 = strandJit(li * 13 + 1 + pass, 7);
        var ly = -20 + (li >> 1) * 2 + j2 * 1.2;
        var x0 = side * (1.2 + j * 2.4), x1 = side * (15 + j2 * 6), y1 = ly + 12 + j * 7;
        var sw = o.still ? 0 : Math.sin(g * 0.8 + ly * 0.12) * 2.6;
        c.moveTo(x0 + pass * side * 0.8, ly + pass * 0.6);
        c.bezierCurveTo(side * (5 + j * 3), ly + 2, side * (11 + j2 * 3), ly + 5 + j * 3, x1 + sw, y1);
      }
      c.stroke();
    }
    c.restore();
    /* the tail, short, with its tuft of long hair */
    var tsw = o.still ? 0 : swing(o, 0.3, 0.3);
    c.save(); c.translate(0, 29.6); c.rotate(tsw);
    c.fillStyle = S.body[2];
    c.beginPath(); c.ellipse(0, 2.2, 1.8, 3.4, 0, 0, 6.2832); c.fill();
    c.strokeStyle = S.body[2]; c.lineWidth = 0.9; c.beginPath();
    for (var tq = -2; tq <= 2; tq++) { c.moveTo(tq * 0.5, 4.6); c.lineTo(tq * 1.1, 8.4); }
    c.stroke();
    c.restore();
    /* the ears, small, against the sides of the skull, hairy */
    [-1, 1].forEach(function (k) {
      c.fillStyle = S.body[1];
      c.beginPath(); c.ellipse(k * 11.4, -26.6, 3.4, 4.2, k * -0.3, 0, 6.2832); c.fill();
      if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 1; c.stroke(); }
      c.fillStyle = 'rgba(236,150,140,.7)';            // round, and pink inside
      c.beginPath(); c.ellipse(k * 11.9, -26.8, 1.7, 2.5, k * -0.3, 0, 6.2832); c.fill();
    });
    /* the trunk, hanging down in front of the face and swinging as he
       walks, wrinkled across, its tip curled */
    /* the tusks, under the trunk's root: forward from beside it, short and
       stout, the tips flicked out; ivory, brown at the root, lit along the top */
    [-1, 1].forEach(function (k) {
      var P0 = [k * 2.8, -39.4], P1 = [k * 5, -44.4], P2 = [k * 7.6, -47.4], P3 = [k * 10.4, -47.6];
      var path = function () { c.beginPath(); c.moveTo(P0[0], P0[1]); c.bezierCurveTo(P1[0], P1[1], P2[0], P2[1], P3[0], P3[1]); };
      c.save(); c.lineCap = 'round';
      var steps = 8;
      var at = function (t) { var u = 1 - t; return [u * u * u * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * P3[0], u * u * u * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * P3[1]]; };
      /* the same eight short strokes as ever, gathered: the outline in one
         fill, then the two browner pieces at the root, then the rest */
      var segs = [], segsO = [];
      for (var ti = 0; ti < steps; ti++) {
        var t0 = ti / steps, t1 = (ti + 1) / steps, a = at(t0), b = at(t1), w = 4.8 - 2 * (t0 + t1) / 2;
        segs.push([a[0], a[1], b[0], b[1], w]); segsO.push([a[0], a[1], b[0], b[1], w + 1.6]);
      }
      /* the outline is see-through too: every other stroke, as for the trunk's light */
      c.fillStyle = S.outline || 'rgba(40,24,10,.8)';
      capsules(c, segsO.filter(function (q, i) { return !(i % 2); })); capsules(c, segsO.filter(function (q, i) { return i % 2; }));
      c.fillStyle = mixHex(S.tusk, '#6a4a2a', 0.5); capsules(c, segs.slice(0, 1));
      c.fillStyle = mixHex(S.tusk, '#6a4a2a', 0.3); capsules(c, segs.slice(1, 2));
      c.fillStyle = S.tusk; capsules(c, segs.slice(2));
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 0.8;   // the light along its top
      c.beginPath(); var q0 = at(0.15); c.moveTo(q0[0] - k * 0.6, q0[1] - 0.6);
      for (var tt = 0.25; tt <= 0.9; tt += 0.1) { var q = at(tt); c.lineTo(q[0] - k * 0.5, q[1] - 0.5); }
      c.stroke();
      c.restore();
    });
    /* a cartoon's trunk (2 Dec 2026): its tip curls round in a happy loop,
       and the loop swings over to whichever way he is turning */
    var tr = o.still ? 0.25 : Math.sin(g * 0.8) * 1;
    var tn = (o.still || o.turn === undefined) ? 0 : clamp(o.turn * 1.6, -1, 1), cs = tn < -0.05 ? -1 : 1;
    var T0 = [0, -37.4], T1 = [tr * 1.2 + tn * 0.6, -41.8], T2 = [tr * 2.4 + 1 + tn * 3, -45.4], T3 = [tr * 3 + 2.4 + tn * 5, -46.4 + Math.abs(tn) * 1.4];
    var C1 = [T3[0] + cs * 3.4, T3[1] - 1.6], C2 = [T3[0] + cs * 4.4, T3[1] + 2.8], C3 = [T3[0] + cs * 1.6, T3[1] + 2.6];
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    function bez(P0, P1, P2, P3, w0, w1, out) {
      var steps = 6;
      var p = function (t) { var u = 1 - t; return [u * u * u * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * P3[0], u * u * u * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * P3[1]]; };
      for (var ti = 0; ti < steps; ti++) {
        var t0 = ti / steps, t1 = (ti + 1) / steps, a = p(t0), b = p(t1);
        out.push([a[0], a[1], b[0], b[1], w0 + (w1 - w0) * (t0 + t1) / 2]);
      }
    }
    /* the trunk's twelve short strokes a coat, each coat one fill; the
       see-through coats (the outline, the light down the middle) in two,
       every other stroke, so where neighbours overlap they still double,
       as they did drawn one by one (the light's rings) */
    function trunk(w0, w1, w2, split) {
      var out = []; bez(T0, T1, T2, T3, w0, w1, out); bez(T3, C1, C2, C3, w1, w2, out);
      if (!split) { capsules(c, out); return; }
      capsules(c, out.filter(function (q, i) { return !(i % 2); }));
      capsules(c, out.filter(function (q, i) { return i % 2; }));
    }
    if (S.outline) { c.fillStyle = S.outline; trunk(8, 5.4, 4, true); }
    c.fillStyle = S.body[2]; trunk(6.4, 3.8, 2.6);
    c.fillStyle = S.body[1]; c.globalAlpha = 0.7; trunk(3, 1.6, 1, true); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(30,14,6,.45)'; c.lineWidth = 0.5; c.beginPath();   // the wrinkles across it
    for (var wq = 0; wq < 3; wq++) { var wy = -39.6 - wq * 1.8, wx = tr * (0.4 + wq * 0.5); c.moveTo(wx - 2.6 + wq * 0.3, wy); c.quadraticCurveTo(wx, wy - 0.8, wx + 2.6 - wq * 0.3, wy); }
    c.stroke();
    c.fillStyle = S.nose; c.beginPath(); c.ellipse(C3[0], C3[1], 1.1, 0.9, 0, 0, 6.2832); c.fill();
    c.restore();
    mammothHair(c, S, o);
    mammothEyes(c, S);
  }
  /* The shock of hair on his crown (2 Dec 2026, as on his portrait): seen
     from above, a shaggy mop darker than his face, its locks pointed and
     swept forward and out, longest in front, where they fall over his brow
     to his eyes; the light catches it on the left. Small on the hill, so a
     cartoon's few lines (strands drawn all over it read as a leaf or a
     star). The locks sway a little as he goes. */
  var MAM_TIPS = [1.5, 1.24, 0.98, 0.9, 0.84, 0.8, 0.84, 0.9, 0.98, 1.24];   // round from straight ahead, clockwise
  function mammothHair(c, S, o) {
    var g = o.still ? 0 : (o.gait || 0), cx = 0, cy = -25, n = MAM_TIPS.length, P = [];
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + Math.PI * 2 * i / n, r = MAM_TIPS[i] + (o.still ? 0 : Math.sin(g * 0.8 + i) * 0.04);
      var side = Math.cos(a), fwd = -Math.sin(a), sweep = (side > 0.05 ? 1 : side < -0.05 ? -1 : 0) * (0.5 + Math.max(0, fwd)) * 1.6;
      P.push([cx + Math.cos(a) * 8.4 * r + sweep, cy + Math.sin(a) * 7 * r]);            // a tip
      var a2 = a + Math.PI / n;
      P.push([cx + Math.cos(a2) * 8.4 * 0.8, cy + Math.sin(a2) * 7 * 0.8]);               // the notch after it
    }
    var N = P.length;
    var path = function () {
      c.beginPath(); c.moveTo(P[N - 1][0], P[N - 1][1]);
      for (var i = 0; i < N; i += 2) {
        var t = P[i], n0 = P[(i - 1 + N) % N], n1 = P[i + 1];
        c.quadraticCurveTo((n0[0] + t[0]) / 2 + (t[0] - cx) * 0.12, (n0[1] + t[1]) / 2 + (t[1] - cy) * 0.12, t[0], t[1]);
        c.quadraticCurveTo((n1[0] + t[0]) / 2 + (t[0] - cx) * 0.06, (n1[1] + t[1]) / 2 + (t[1] - cy) * 0.06, n1[0], n1[1]);
      }
      c.closePath();
    };
    c.fillStyle = 'rgba(30,12,2,.3)'; c.save(); c.translate(0.5, 1.3); path(); c.fill(); c.restore();   // its shade on his head
    var hg = c.createRadialGradient(cx - 2.6, cy - 2.4, 0.6, cx, cy, 10);
    hg.addColorStop(0, S.body[1]); hg.addColorStop(0.6, mixHex(S.body[1], S.body[2], 0.6)); hg.addColorStop(1, S.body[2]);
    c.fillStyle = hg; path(); c.fill();
    c.strokeStyle = 'rgba(255,214,160,.5)'; c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath();   // the light along its left
    c.arc(cx + 0.8, cy + 0.4, 5.6, Math.PI * 0.98, Math.PI * 1.46); c.stroke();
    if (S.outline) { c.strokeStyle = S.outline; c.lineWidth = 0.9; c.lineJoin = 'round'; path(); c.stroke(); }
    c.strokeStyle = 'rgba(30,12,2,.45)'; c.lineWidth = 0.6; c.lineCap = 'round'; c.beginPath();   // the forelock parted
    c.moveTo(cx - 0.4, cy - 1.4); c.quadraticCurveTo(cx - 1.8, cy - 4.4, cx - 1.2, cy - 7.4);
    c.moveTo(cx + 0.6, cy - 1); c.quadraticCurveTo(cx + 2.4, cy - 3.8, cx + 2.6, cy - 6.6);
    c.stroke();
  }
  /* A cartoon's eyes (2 Dec 2026): big and round, their whites showing,
     looking out ahead from the front of his head. Shut, they are a happy
     squint; half shut, the lid comes down over them, cross or sleepy. */
  function mammothEyes(c, S) {
    var E = eyeState(), ink = '#2c1406';
    [-1, 1].forEach(function (k) {
      var ex = k * 5.2, ey = -33.6, rw = 3.2 * E.wide, rh = 3.6 * E.wide;
      var eye = function () { c.beginPath(); c.ellipse(ex, ey, rw, rh, 0, 0, 6.2832); };
      c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(ex + 0.4, ey + 0.7, rw, rh, 0, 0, 6.2832); c.fill();
      if (E.shut < 0.3) {                              // shut: a happy squint
        c.strokeStyle = ink; c.lineWidth = 1.2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(ex - rw * 0.85, ey + 0.8); c.quadraticCurveTo(ex, ey - rh * 0.9, ex + rw * 0.85, ey + 0.8); c.stroke();
        return;
      }
      c.fillStyle = '#ffffff'; eye(); c.fill();
      c.save(); eye(); c.clip();
      var px = ex - k * 0.3 + E.lx * 1, py = ey - 0.7 + E.ly * 1, pr = 2.1;
      c.fillStyle = '#4a2a12'; c.beginPath(); c.arc(px, py, pr, 0, 6.2832); c.fill();
      c.fillStyle = '#0c0604'; c.beginPath(); c.arc(px, py, pr * 0.56, 0, 6.2832); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px - 0.7, py - 0.8, 0.66, 0, 6.2832); c.fill();
      if (E.shut < 0.97) {                             // the lid down over the front of it
        var lid = ey - rh + 2 * rh * (1 - E.shut);
        c.fillStyle = S.body[1]; c.fillRect(ex - rw - 1, ey - rh - 1, rw * 2 + 2, lid - (ey - rh) + 1);
        c.strokeStyle = ink; c.lineWidth = 0.9; c.beginPath(); c.moveTo(ex - rw, lid); c.lineTo(ex + rw, lid); c.stroke();
      }
      c.restore();
      c.strokeStyle = ink; c.lineWidth = 0.8; eye(); c.stroke();
    });
  }

  /* ---- the dragon (1.3.4) -------------------------------------------
     A dragon, seen from above, and meant to look like one: a deep chest
     and a strong neck, a long head shaped like a wedge with bone horns
     swept back, brows drawn down over burning eyes, smoke from the
     nostrils, a ridge of black spines down the back, bat wings folded
     along his sides (spread when he flies), and a heavy tail ending in a
     barb. No legs: he slides on his belly, wings in. */
  function bodyDragon(c, S, ang, wag, o) {
    var ph = o.still ? 0.5 : (o.gait || 0) * 0.8, t = GX.W ? GX.W.t : 0;
    var red = S.body, ridge = '#2a0806', bone = ['#f4ead2', '#cdb98e', '#7d6240'];
    var line = S.outline || 'rgba(30,4,2,.85)';
    /* the tail: thick at the root, swinging, a barb at its tip */
    var TP = [];
    for (var i = 0; i <= 10; i++) {
      var f = i / 10;
      TP.push({ x: Math.sin(f * 3.2 - ph) * 9 * f + ang * 12 * f, y: 12 + f * 34, w: 7.5 * (1 - f) + 1.2 });
    }
    var tip = TP[10], pre = TP[9], ta = Math.atan2(tip.y - pre.y, tip.x - pre.x);
    c.save(); c.translate(tip.x, tip.y); c.rotate(ta - Math.PI / 2);
    c.fillStyle = ridge; c.strokeStyle = line; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(0, 9); c.lineTo(-6, -1); c.quadraticCurveTo(0, 1.5, 6, -1); c.closePath(); c.fill(); c.stroke();
    c.restore();
    var k;
    for (k = 10; k >= 0; k--) { c.fillStyle = line; c.beginPath(); c.arc(TP[k].x, TP[k].y, TP[k].w + 1, 0, 6.2832); c.fill(); }
    var tailScale = function (w) {
      return function (c, x, y) {
        var tg = c.createRadialGradient(x - w * 0.4, y, 0.3, x, y, w);
        tg.addColorStop(0, red[0]); tg.addColorStop(0.6, red[1]); tg.addColorStop(1, red[2]);
        c.fillStyle = tg; c.beginPath(); c.arc(x, y, w, 0, 6.2832); c.fill();
      };
    };
    for (k = 10; k >= 0; k--) {
      var tq = TP[k];
      dab(c, 'dragonTail' + red.join() + tq.w.toFixed(2), tq.x, tq.y, tq.w + 0.4, tailScale(tq.w));
    }
    /* the wings, folded along his sides */
    dragonWings(c, S, o);
    /* the body: a deep chest narrowing to the hips */
    function torso(cc) {
      cc.beginPath(); cc.moveTo(0, -17);
      cc.bezierCurveTo(9, -17, 13.5, -9, 13, -1); cc.bezierCurveTo(12.5, 7, 9, 13, 6.5, 16);
      cc.lineTo(-6.5, 16); cc.bezierCurveTo(-9, 13, -12.5, 7, -13, -1); cc.bezierCurveTo(-13.5, -9, -9, -17, 0, -17); cc.closePath();
    }
    c.strokeStyle = line; c.lineWidth = 2; torso(c); c.stroke();
    var bg = c.createLinearGradient(-13, -10, 13, 10);
    bg.addColorStop(0, red[0]); bg.addColorStop(0.5, red[1]); bg.addColorStop(1, red[2]);
    c.fillStyle = bg; torso(c); c.fill();
    c.save(); torso(c); c.clip();
    c.strokeStyle = 'rgba(255,150,120,.28)'; c.lineWidth = 0.6;         // scales over the back
    for (var sy = -15; sy < 17; sy += 3.2) for (var sx = -12; sx <= 12; sx += 3.6) {
      c.beginPath(); c.arc(sx + ((Math.round(sy / 3.2) & 1) ? 1.8 : 0), sy, 1.9, 0.35, Math.PI - 0.35); c.stroke();
    }
    var rg = c.createLinearGradient(-5, 0, 5, 0);                       // the dark stripe down the spine
    rg.addColorStop(0, 'rgba(42,8,6,0)'); rg.addColorStop(0.5, 'rgba(42,8,6,.7)'); rg.addColorStop(1, 'rgba(42,8,6,0)');
    c.fillStyle = rg; c.fillRect(-5, -18, 10, 36);
    c.restore();
    /* the neck */
    var nx = Math.sin(ph * 0.7) * 1.2;
    c.fillStyle = line; c.beginPath(); c.ellipse(nx * 0.5, -21, 7.4, 7.6, 0, 0, 6.2832); c.fill();
    var ng = c.createLinearGradient(-7, -21, 7, -21); ng.addColorStop(0, red[0]); ng.addColorStop(0.5, red[1]); ng.addColorStop(1, red[2]);
    c.fillStyle = ng; c.beginPath(); c.ellipse(nx * 0.5, -21, 6.4, 6.8, 0, 0, 6.2832); c.fill();
    /* the spines: black, raked back, biggest over the shoulders */
    function spine(x, y, h, a) {
      c.save(); c.translate(x, y); c.rotate(a);
      var g2 = c.createLinearGradient(0, -h, 0, h); g2.addColorStop(0, '#5a1a14'); g2.addColorStop(1, '#120202');
      c.fillStyle = g2; c.strokeStyle = 'rgba(255,120,80,.35)'; c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(-h * 0.45, -h * 0.5); c.lineTo(0, h * 1.3); c.lineTo(h * 0.45, -h * 0.5); c.quadraticCurveTo(0, -h * 0.2, -h * 0.45, -h * 0.5); c.fill(); c.stroke();
      c.restore();
    }
    [[-24, 2.2], [-19, 2.8], [-13, 3.6], [-7, 4], [-1, 3.8], [5, 3.4], [10.5, 3]].forEach(function (sp) { spine(sp[0] < -16 ? nx * 0.5 : 0, sp[0], sp[1], 0); });
    for (k = 1; k < 9; k += 2) spine(TP[k].x, TP[k].y, Math.max(1.4, 2.8 - k * 0.2), Math.atan2(TP[k + 1].y - TP[k].y, TP[k + 1].x - TP[k].x) - Math.PI / 2);
    /* the head: a wedge, broad behind, the snout narrow and long */
    var hx = nx, hy = -26;
    /* the horns first, under the skull's edge: bone, ridged, swept back */
    [-1, 1].forEach(function (sd) {
      var hg2 = c.createLinearGradient(hx + sd * 4, hy - 4, hx + sd * 13, hy + 12);
      hg2.addColorStop(0, bone[2]); hg2.addColorStop(0.35, bone[1]); hg2.addColorStop(1, bone[0]);
      c.fillStyle = hg2; c.strokeStyle = line; c.lineWidth = 0.7;
      c.beginPath(); c.moveTo(hx + sd * 3.5, hy - 5); c.quadraticCurveTo(hx + sd * 12, hy - 4, hx + sd * 14, hy + 11);
      c.quadraticCurveTo(hx + sd * 9.5, hy + 1, hx + sd * 5.5, hy - 1.2); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(90,60,30,.5)'; c.lineWidth = 0.5;
      for (var r2 = 0; r2 < 3; r2++) { c.beginPath(); c.moveTo(hx + sd * (7 + r2 * 2), hy - 4 + r2 * 3); c.lineTo(hx + sd * (8.5 + r2 * 2), hy - 1.5 + r2 * 3); c.stroke(); }
      /* frills of spikes along the jaw */
      c.fillStyle = '#3a0a06';
      for (var fz = 0; fz < 3; fz++) { c.beginPath(); c.moveTo(hx + sd * 6, hy - 9 - fz * 3); c.lineTo(hx + sd * (10.5 - fz), hy - 8 - fz * 3.2); c.lineTo(hx + sd * 6, hy - 6.5 - fz * 3); c.closePath(); c.fill(); }
    });
    function skull(cc) {
      cc.beginPath(); cc.moveTo(hx, hy - 22);
      cc.lineTo(hx + 3.2, hy - 21); cc.lineTo(hx + 4.4, hy - 14); cc.lineTo(hx + 7.4, hy - 8);
      cc.quadraticCurveTo(hx + 8, hy - 2, hx + 4, hy + 1); cc.lineTo(hx - 4, hy + 1);
      cc.quadraticCurveTo(hx - 8, hy - 2, hx - 7.4, hy - 8); cc.lineTo(hx - 4.4, hy - 14); cc.lineTo(hx - 3.2, hy - 21); cc.closePath();
    }
    c.strokeStyle = line; c.lineWidth = 2; skull(c); c.stroke();
    var sg2 = c.createLinearGradient(hx - 7, hy - 12, hx + 7, hy - 6);
    sg2.addColorStop(0, red[0]); sg2.addColorStop(0.5, red[1]); sg2.addColorStop(1, red[2]);
    c.fillStyle = sg2; skull(c); c.fill();
    c.fillStyle = 'rgba(42,8,6,.55)'; c.beginPath(); c.ellipse(hx, hy - 8, 1.6, 7, 0, 0, 6.2832); c.fill();   // the ridge down the snout
    /* fangs showing at the sides of the jaw */
    c.fillStyle = '#fbf6e8';
    [-1, 1].forEach(function (sd) { c.beginPath(); c.moveTo(hx + sd * 3.6, hy - 18); c.lineTo(hx + sd * 5, hy - 16.6); c.lineTo(hx + sd * 3.9, hy - 15.6); c.closePath(); c.fill(); });
    /* nostrils, and the smoke out of them */
    c.fillStyle = '#120202';
    [-1, 1].forEach(function (sd) { c.beginPath(); c.ellipse(hx + sd * 1.7, hy - 20, 0.7, 1.3, sd * 0.5, 0, 6.2832); c.fill(); });
    if (!o.still) for (var sm = 0; sm < 3; sm++) {
      var sp2 = ((t * 0.03 + sm / 3) % 1);
      c.fillStyle = 'rgba(80,80,90,' + (0.35 * (1 - sp2)).toFixed(3) + ')';
      c.beginPath(); c.arc(hx + Math.sin(sm * 2 + t * 0.05) * 2, hy - 20 + sp2 * 14, 1.2 + sp2 * 2.6, 0, 6.2832); c.fill();
    }
    /* the brows, drawn down hard over the eyes, and the eyes burning under them */
    [-1, 1].forEach(function (sd) {
      var ex = hx + sd * 4.6, ey = hy - 9.5;
      var eg = c.createRadialGradient(ex, ey, 0, ex, ey, 3.2);
      eg.addColorStop(0, 'rgba(255,200,60,.55)'); eg.addColorStop(1, 'rgba(255,120,0,0)');
      c.fillStyle = eg; c.beginPath(); c.arc(ex, ey, 3.2, 0, 6.2832); c.fill();
      c.fillStyle = '#ffd23a';
      c.beginPath(); c.moveTo(ex - sd * 2, ey + 0.6); c.quadraticCurveTo(ex, ey - 1.6, ex + sd * 2.2, ey - 0.4); c.quadraticCurveTo(ex, ey + 1.4, ex - sd * 2, ey + 0.6); c.fill();
      c.fillStyle = '#140200'; c.beginPath(); c.ellipse(ex + sd * 0.2, ey, 0.35, 1, 0, 0, 6.2832); c.fill();
      c.fillStyle = '#1a0404';
      c.beginPath(); c.moveTo(hx + sd * 1.4, hy - 10.8); c.lineTo(ex + sd * 3, ey - 3.4); c.lineTo(ex + sd * 2.6, ey - 1.6); c.lineTo(hx + sd * 1.8, hy - 9.4); c.closePath(); c.fill();
    });
  }
  /* bat wings: folded close along his sides, or spread wide while he flies,
     the membrane dark between long finger bones, a hooked claw at the wrist */
  function dragonWings(c, S, o) {
    /* small while he slides; in the air (his own flight, or off a ramp or a
       geyser) they open far wider and beat */
    var soar = (GX.W && !GX.W.demo && GX.W.soarT > 0 && !o.still) ? Math.min(1, GX.W.soarT / 20, ((GX.W.soarLen || SOAR_FRAMES) - GX.W.soarT + 1) / 14) : 0;
    var fly = Math.max(soar, o.still ? 0 : Math.min(1, (o.lift || 0) * 3));
    var flap = fly ? Math.sin(((GX.W && GX.W.t) || 0) * 0.3) * 0.18 * fly : 0;
    var big = 0.72 + 0.88 * fly;
    var line = S.outline || 'rgba(30,4,2,.85)';
    [-1, 1].forEach(function (sd) {
      c.save(); c.scale(sd, 1); c.translate(8, -12); c.rotate(-flap); c.scale(big, big);
      /* the wrist and the fingers: folded they lie back along the body,
         spread they fan out sideways */
      var wx = 11 + 15 * fly, wy = -4 - 6 * fly;
      var tips = [[wx + 6 + 18 * fly, wy + 7 - 3 * fly], [wx + 4 + 15 * fly, wy + 15 + 9 * fly], [wx + 7 * fly, wy + 21 + 13 * fly], [3, 20]];
      var mg = c.createLinearGradient(0, 0, wx + 20, 30);
      mg.addColorStop(0, '#5a0e0a'); mg.addColorStop(1, '#a8261c');
      c.fillStyle = mg; c.strokeStyle = line; c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(wx, wy); c.lineTo(tips[0][0], tips[0][1]);
      for (var q = 1; q < tips.length; q++) {
        var a = tips[q - 1], b = tips[q];
        c.quadraticCurveTo((a[0] + b[0]) / 2 - 3, (a[1] + b[1]) / 2 - 2, b[0], b[1]);
      }
      c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = '#2a0806'; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(wx, wy);
      tips.slice(0, 3).forEach(function (tp) { c.moveTo(wx, wy); c.lineTo(tp[0], tp[1]); });
      c.stroke();
      c.fillStyle = '#e8dcc0'; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + 1.5, wy - 3.5); c.lineTo(wx + 2, wy); c.closePath(); c.fill();
      c.restore();
    });
  }
  var BODIES = { penguin: bodyPenguin, walrus: bodyWalrus, seal: bodySeal,
                 reindeer: bodyReindeer, orca: bodyOrca, dragon: bodyDragon,
                 hare: bodyHare, lemming: bodyLemming, leopard: bodyLeopard, owl: bodyOwl,
                 husky: bodyHusky, bear: bodyBear, wolverine: bodyWolverine, monkey: bodyMonkey, raven: bodyRaven,
                 mammoth: bodyMammoth, fox: bodyFox, pika: bodyPika };

  /* The dispatch behind drawHint. Everything is drawn at the size it has
     on the hill and then scaled to the box, so the proportions between one
     icon and the next are the proportions between the things themselves —
     a fish really is smaller than a boulder. */
  function paintHint(kind, size) {
    var B = (typeof BIOMES !== 'undefined') ? BIOMES[0] : null;
    var c = size / 2, s = size / 62;
    var pts = [0.92, 0.78, 1.04, 0.86, 1.10, 0.80, 0.98, 0.88, 1.02];
    GX.ctx.save();
    GX.ctx.translate(c, c); GX.ctx.scale(s, s); GX.ctx.translate(-c, -c);
    if (kind === 'fish')        drawFish(c, c, { r: 15, ph: 0.6 }, false);
    else if (kind === 'gold')   drawFish(c, c, { r: 19, ph: 0.6 }, true);
    else if (kind === 'bubble') drawBubble(c, c, { r: 21, ph: 1.2 });
    else if (kind === 'gate')   { GX.ctx.save(); GX.ctx.translate(c, c + 12); GX.ctx.scale(0.7, 0.7);       // the arc is wider than the icon
                                  drawGate(0, 0, { w: 18, d: 0, passed: false, scored: false }); GX.ctx.restore(); }
    else if (kind === 'find')   drawFind(c, c, { r: 21, ph: 0.4 });
    else if (kind === 'rush')   drawRushBall(c, c, { r: 22, ph: 1.4 });
    else if (kind === 'lantern') { GX.ctx.save(); GX.ctx.translate(c, c + 2); paintLantern(GX.ctx, 19); GX.ctx.restore(); }   // ANIME's (events.js)
    /* bigger, for the ANIME page's round badges (the owner, 10 Dec 2026: they could not be made out) */
    else if (kind === 'lanternbig') { GX.ctx.save(); GX.ctx.translate(c, c + 3); paintLantern(GX.ctx, 25); GX.ctx.restore(); }
    else if (kind === 'clock')  drawClock(c, c, { r: 22, ph: 0.8 });
    else if (kind === 'chill' || kind === 'twin' || kind === 'call')
                                drawFind3(c, c, { t: kind, r: 21, ph: 0.5 });
    else if (kind === 'drift')  drawDrift(c, c, { r: 26, ph: 1.0 }, B);
    else if (kind === 'geyser') hintGeyser(c, c, B);
    else if (kind === 'rock')   drawRock(c, c, { r: 22, rot: 0.4, d: 0, pts: pts, look: 'stone' }, B);
    else if (kind === 'tree')   drawTree(c, c, { r: 22, rot: 0.2, d: 0, pts: pts, look: 'pine' }, B);
    else if (kind === 'heart')  drawHeart(c, c, 17);
    else if (kind === 'crevasse') hintCrevasse(c, c, B);
    else if (kind === 'fork')     hintFork(c, c, B);
    else if (kind === 'bridge')   hintBridge(c, c, B);
    GX.ctx.restore();
  }

  /* The snow bridge, small: a strip of the run, the roof across it with
     its arched mouth, dark beneath and icicles off the lip. The same marks
     the hill uses, so the picture in the panel is the thing you meet. */
  function hintBridge(x, y, B) {
    GX.ctx.save(); GX.ctx.translate(x, y);
    /* the run, top to bottom, with banks either side */
    GX.ctx.fillStyle = B ? B.bankShade : '#a8cfe6';
    GX.ctx.globalAlpha = 0.55;
    GX.ctx.fillRect(-27, -27, 54, 54);
    GX.ctx.globalAlpha = 1;
    var ice = GX.ctx.createLinearGradient(0, -27, 0, 27);
    ice.addColorStop(0, B ? B.iceTop : '#b6e2f7'); ice.addColorStop(1, B ? B.iceBot : '#8ccbec');
    GX.ctx.fillStyle = ice;
    GX.ctx.fillRect(-15, -27, 30, 54);
    /* the opening's shadow, soft, under the arch */
    var sh = GX.ctx.createLinearGradient(0, -4, 0, 10);
    sh.addColorStop(0, 'rgba(18,22,28,.42)'); sh.addColorStop(1, 'rgba(18,22,28,0)');
    GX.ctx.fillStyle = sh;
    GX.ctx.fillRect(-15, -6, 30, 16);
    /* the roof: straight across the far side, arched over the run on the
       near side, and dropped onto the banks like snow, not a beam */
    GX.ctx.fillStyle = '#ffffff';
    GX.ctx.beginPath();
    GX.ctx.moveTo(-27, -21); GX.ctx.lineTo(27, -21); GX.ctx.lineTo(27, 2); GX.ctx.lineTo(16, 2);
    GX.ctx.bezierCurveTo(14, -9, -14, -9, -16, 2); GX.ctx.lineTo(-27, 2);
    GX.ctx.closePath();
    GX.ctx.shadowColor = 'rgba(18,22,28,.35)'; GX.ctx.shadowBlur = 3; GX.ctx.shadowOffsetY = 2;
    GX.ctx.fill();
    GX.ctx.shadowColor = 'transparent';
    GX.ctx.strokeStyle = 'rgba(70,110,140,.55)'; GX.ctx.lineWidth = 1.2; GX.ctx.stroke();
    /* three thin icicles off the arch */
    GX.ctx.fillStyle = 'rgba(190,226,248,.95)';
    [-7, 0, 7].forEach(function (ix, n) {
      var iy = -5.6 + Math.abs(ix) * 0.18, len = 3 + (n % 2) * 2;
      GX.ctx.beginPath(); GX.ctx.moveTo(ix - 1.3, iy); GX.ctx.lineTo(ix + 1.3, iy); GX.ctx.lineTo(ix, iy + len);
      GX.ctx.closePath(); GX.ctx.fill();
    });
    /* and a penguin heading in underneath */
    if (typeof SKINS !== 'undefined') {
      GX.ctx.save(); GX.ctx.translate(0, 17);
      paintCreature(GX.ctx, SKINS[0], { ang: 0, wag: 0, scale: 0.3, shield: -1, still: true });
      GX.ctx.restore();
    }
    GX.ctx.restore();
  }

  /* The two that span the run rather than sitting at a point. Drawn small
     on purpose: a crevasse is a slot with the ramp in front of it, a fork
     is a ridge with a way past on either side. */
  function hintCrevasse(x, y, B) {
    GX.ctx.save(); GX.ctx.translate(x, y);
    var g = GX.ctx.createLinearGradient(0, -17, 0, 0);
    g.addColorStop(0, '#2a4a66'); g.addColorStop(0.5, '#10243a'); g.addColorStop(1, '#081626');
    GX.ctx.fillStyle = g;
    GX.ctx.beginPath(); rr(GX.ctx, -23, -17, 46, 17, 4); GX.ctx.fill();
    GX.ctx.fillStyle = 'rgba(214,238,255,.75)';          // the near lip, catching light
    GX.ctx.beginPath(); rr(GX.ctx, -23, -2, 46, 4, 2); GX.ctx.fill();
    drawRamp(0, 15, { w: 26, used: false }, B);
    GX.ctx.restore();
  }
  /* The geyser gets its own small drawing rather than a frozen frame of
     the real one. Caught mid-eruption and shrunk to 44px the plume spreads
     into a round white puff, which is exactly what the deep snow icon
     above it already is — two different hazards, one picture. A narrow
     column out of a dark hole cannot be mistaken for a drift. */
  function hintGeyser(x, y, B) {
    GX.ctx.save(); GX.ctx.translate(x, y);
    GX.ctx.fillStyle = '#0d2438';                        // the hole it comes out of
    GX.ctx.beginPath(); GX.ctx.ellipse(0, 16, 15, 7, 0, 0, 6.2832); GX.ctx.fill();
    GX.ctx.strokeStyle = 'rgba(206,234,252,.8)'; GX.ctx.lineWidth = 2.6;
    GX.ctx.beginPath(); GX.ctx.ellipse(0, 16, 15, 7, 0, 0, 6.2832); GX.ctx.stroke();

    var g = GX.ctx.createLinearGradient(0, -26, 0, 16);  // the column
    g.addColorStop(0, 'rgba(255,255,255,.28)');
    g.addColorStop(0.45, 'rgba(236,250,255,.92)');
    g.addColorStop(1, '#bfe4f8');
    GX.ctx.fillStyle = g;
    GX.ctx.beginPath();
    GX.ctx.moveTo(-5, 16);
    GX.ctx.bezierCurveTo(-9, -2, -7, -16, -3, -27);
    GX.ctx.bezierCurveTo(-1, -30, 2, -30, 4, -27);
    GX.ctx.bezierCurveTo(8, -16, 10, -2, 6, 16);
    GX.ctx.closePath(); GX.ctx.fill();

    GX.ctx.fillStyle = 'rgba(255,255,255,.9)';           // thrown clear of it
    [[-12, -14, 2.6], [11, -9, 2.2], [-9, 2, 2.0], [13, 3, 2.4], [0, -31, 2.2]]
      .forEach(function (p) {
        GX.ctx.beginPath(); GX.ctx.arc(p[0], p[1], p[2], 0, 6.2832); GX.ctx.fill();
      });
    GX.ctx.restore();
  }

  function hintFork(x, y, B) {
    GX.ctx.save(); GX.ctx.translate(x, y);
    GX.ctx.fillStyle = B && B.cap ? B.cap : '#ffffff';
    GX.ctx.globalAlpha = 0.45;
    GX.ctx.beginPath();
    GX.ctx.moveTo(0, -27); GX.ctx.lineTo(13, 0); GX.ctx.lineTo(0, 27); GX.ctx.lineTo(-13, 0);
    GX.ctx.closePath(); GX.ctx.fill();
    GX.ctx.globalAlpha = 1;
    GX.ctx.fillStyle = B ? B.rockDark : '#6b5a48';
    GX.ctx.beginPath();
    GX.ctx.moveTo(0, -24); GX.ctx.lineTo(9, 0); GX.ctx.lineTo(0, 24); GX.ctx.lineTo(-9, 0);
    GX.ctx.closePath(); GX.ctx.fill();
    GX.ctx.fillStyle = B ? B.rock : '#8d7a63';
    GX.ctx.beginPath();
    GX.ctx.moveTo(0, -24); GX.ctx.lineTo(-9, 0); GX.ctx.lineTo(0, 24); GX.ctx.lineTo(-2, 0);
    GX.ctx.closePath(); GX.ctx.fill();
    GX.ctx.strokeStyle = 'rgba(52,72,92,.4)'; GX.ctx.lineWidth = 1.6;
    GX.ctx.beginPath();
    GX.ctx.moveTo(0, -24); GX.ctx.lineTo(9, 0); GX.ctx.lineTo(0, 24); GX.ctx.lineTo(-9, 0);
    GX.ctx.closePath(); GX.ctx.stroke();
    GX.ctx.restore();
  }

  /* One painter, two callers: the creature on the hill and the little
     portrait on each shop card. Everything it needs comes in through `o`,
     so the preview does not have to fake a world to borrow the drawing. */
  /* Per-limb swing. Legs on one side lead the ones on the other, and the
     diagonal pairs of a four-legged animal move together, which is what a
     trot actually looks like from above. */
  function swing(o, phase, amp) {
    return Math.sin((o.gait || 0) + phase) * (amp === undefined ? 0.18 : amp);
  }
  /* Which side a long tail is carried to: away from the way he is
     heading, as a tail trails out of a turn, so each tap swings it over
     to the other side (the owner, 1 Dec 2026). o.turn is the drift
     itself (W.vx against its top), so the swing over takes as long as
     the turn does. Standing for a picture, or on a comic's page (no
     turn given), it lies to the right as it always did. */
  function tailSide(o) {
    if (o.still || o.turn === undefined) return 1;
    return clamp(-o.turn * 1.6, -1, 1);
  }

  /* ---- the creature, in the same light as the hill ----
     The animals were lit from inside themselves: each body has its own
     sheens, but nothing tied them to the sun that throws every shadow on
     the hill. Now the body is painted into a buffer of its own, and the
     sun is laid over it — warm on the upper left, falling into a cool
     shade on the lower right — on the body's own pixels only, then the
     whole is copied in. Turning, he turns under the light, not with it.
     Where the canvas cannot say how it is transformed (an old browser, the
     test harness) he is painted as he always was. */
  var litBuf = null, litCtx = null;
  function litBody(c, paint) {
    var T = c.getTransform ? c.getTransform() : null;
    if (!T || typeof document === 'undefined') { paint(c); return; }
    /* At low effects, on the hill, he is painted straight onto it with no
       buffer and no light over him: on a slow phone's graphics chip that
       buffer cost 4-6 fps on every creature (OPPO A9 2020, 18 Nov 2026),
       and the light is looks only. A painting that keeps the look in plain
       memory moved the cost onto the script instead (SYSTEMS 173). Off the
       hill (the market, the comic) he is always lit. */
    if (GX.SPARE && GX.HILL) { paint(c); return; }
    var k = Math.sqrt(T.a * T.a + T.b * T.b);
    var half = Math.ceil(88 * k);                    // the body, antlers and all, fits in 88 units
    if (half < 8 || half > 1400) { paint(c); return; }
    if (!litBuf) {
      litBuf = document.createElement('canvas');
      litCtx = litBuf && litBuf.getContext ? litBuf.getContext('2d') : null;
      if (!litCtx) { litBuf = null; paint(c); return; }
    }
    if (litBuf.width < half * 2 || litBuf.height < half * 2) {   // a new canvas is 300 by 150
      litBuf.width = Math.max(litBuf.width, half * 2); litBuf.height = Math.max(litBuf.height, half * 2);
    }
    var L = litCtx;
    L.setTransform(1, 0, 0, 1, 0, 0);
    L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1;
    /* cleared a little past the square that is copied: copied to a place
       between two pixels, the smoothing reads one pixel beyond it, and there
       a bigger creature painted earlier was still lying, a thin line down
       the square's right side and along its foot (the emperor's comic,
       three penguins in a row, 13 Nov 2026) */
    L.clearRect(0, 0, Math.min(litBuf.width, half * 2 + 2), Math.min(litBuf.height, half * 2 + 2));
    L.setTransform(T.a, T.b, T.c, T.d, half, half);
    L.lineJoin = 'round'; L.lineCap = 'round';
    paint(L);
    L.setTransform(1, 0, 0, 1, 0, 0);
    L.globalCompositeOperation = 'source-atop';
    var g = L.createLinearGradient(half * 0.35, half * 0.25, half * 1.65, half * 1.8);
    g.addColorStop(0, 'rgba(255,246,222,.30)');
    g.addColorStop(0.42, 'rgba(255,255,255,0)');
    g.addColorStop(0.62, 'rgba(14,32,64,0)');
    g.addColorStop(1, 'rgba(14,32,64,.34)');
    L.fillStyle = g; L.fillRect(0, 0, half * 2, half * 2);
    L.globalCompositeOperation = 'source-over';
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(litBuf, 0, 0, half * 2, half * 2, T.e - half, T.f - half, half * 2, half * 2);
    c.restore();
  }

  /* A comic's animal is the same picture frame after frame (most stand
     still, the rest step through a stride), and painting one took ten
     milliseconds and more on a slow phone: the emperors' colony, seven of
     them, was 96 ms a frame on the OPPO, the page at 13 frames a second.
     So each is painted once into a picture at the size it is shown, and the
     picture laid in after: a walker's stride in 16 pictures, the eyes to a
     tenth, the scale in quarter-octave steps so the slow push-in of a
     deep panel does not repaint it every frame. Kept to CPIC_MAX pixels. */
  var CPICS = {}, CPIC_PX = 0, CPIC_MAX = 8e6;
  function comicPic(c, x, y, size, opts) {
    if (typeof document === 'undefined' || !c.getTransform) return false;
    var T = c.getTransform();
    if (!T || T.a === undefined) return false;
    var k = Math.sqrt(T.a * T.a + T.b * T.b);
    if (!(k > 0)) return false;
    var res = Math.pow(2, Math.ceil(Math.log(k) / Math.LN2 * 4) / 4);
    var g = opts.gait ? Math.round((((opts.gait % 6.2832) + 6.2832) % 6.2832) / 6.2832 * 16) % 16 : -1;
    var e = opts.eye, E = e ? [e.shut, e.wide, e.lx, e.ly].map(function (v) { return Math.round((v || 0) * 10); }).join(',') : '';
    var key = [opts.skin || 'snowcap', opts.alt || '', size, (opts.ang || 0).toFixed(2), g, E, opts.held || '', opts.noShadow ? 1 : 0, res].join('|');
    var P = CPICS[key];
    if (!P) {
      var half = size * 0.9, n = Math.ceil(half * 2 * res);
      if (n > 2600) return false;
      var cv = document.createElement('canvas');
      var cc = cv && cv.getContext ? cv.getContext('2d') : null;
      if (!cc) return false;
      cv.width = cv.height = n;
      cc.setTransform(res, 0, 0, res, half * res, half * res);
      cc.lineJoin = 'round'; cc.lineCap = 'round';
      var keepE = EYE, keepD = DETAIL;
      EYE = e ? { shut: e.shut, wide: e.wide, lx: Math.round((e.lx || 0) * 10) / 10, ly: Math.round((e.ly || 0) * 10) / 10 } : null;
      DETAIL = size >= 200;
      cc.rotate(opts.ang || 0);
      paintCreature(cc, skinById(opts.skin || 'snowcap'),
                    { ang: 0, wag: 0, scale: size / 112, shield: -1, still: g < 0, gait: g < 0 ? 0 : g / 16 * 6.2832,
                      noShadow: !!opts.noShadow, held: opts.held, sunTurn: -(opts.ang || 0), alt: opts.alt || '' });
      EYE = keepE; DETAIL = keepD;
      /* its coat (coats.js, 23 Dec 2026), turned with it: the head is 16
         units up the body from its middle */
      var CS = skinById(opts.skin || 'snowcap'), CK = typeof COATS !== 'undefined' && COATS.on && COATS.kindOf(CS);
      if (CK) {
        var ca = opts.ang || 0, cu = size / 112 * res;
        COATS.lay(cv, altSkin(CS, opts.alt || '').body, { kind: CK, u: cu, ang: ca, seed: CS.id + (opts.alt || ''),
          head: [half * res + Math.sin(ca) * 16 * cu, half * res - Math.cos(ca) * 16 * cu] });
      }
      if (CPIC_PX + n * n > CPIC_MAX) { CPICS = {}; CPIC_PX = 0; }
      CPICS[key] = P = { cv: cv, half: half };
      CPIC_PX += n * n;
    }
    c.drawImage(P.cv, x - P.half, y - P.half, P.half * 2, P.half * 2);
    return true;
  }
  var SHADOW_K = { penguin: [1, 1], lemming: [0.55, 0.62], hare: [0.62, 0.95], leopard: [0.62, 1.0],
                   husky: [0.6, 1.0], bear: [0.82, 1.12], wolverine: [0.68, 0.82], monkey: [0.66, 0.78],
                   mammoth: [1.05, 1.25], fox: [0.56, 0.9], pika: [0.55, 0.6] };
  /* ================== a creature's own skin (1.3.0) ==================
     Each creature has one skin of its own, a whole new character, not a
     hat that every animal shares (the owner, 17 Nov 2026: "zombie penguin
     for the plain penguin, Santa riding the reindeer"). A skin is paint
     only: new colours for the coat (pal, laid over the creature's own,
     sp over a penguin's beak and feet) and things painted over the body
     (paint), placed by the body's own head (WEAR_AT, measured off the
     animals drawn on a grid). The catalogue, the prices and the order are
     in skins.js (ALT_SKINS); never a perk. */
  /* head centre, its radius, the eyes (y, half their spread), in the
     body's own units, forward being up */
  var WEAR_AT = {
    penguin: { hy: -27, hr: 14, ey: -27.2, es: 7 },
    seal:    { hy: -30, hr: 13, ey: -31,   es: 6.6 },
    lemming: { hy: -21, hr: 8,  ey: -20.5, es: 6.2 },
    reindeer:{ hy: -39, hr: 8,  ey: -38,   es: 6.4 },
    ox:      { hy: -31, hr: 10, ey: -32.5, es: 10.6 },
    hare:    { hy: -32, hr: 9,  ey: -28,   es: 6.6 },
    leopard: { hy: -33, hr: 10, ey: -31,   es: 4.6 },
    owl:     { hy: -13, hr: 9,  ey: -16,   es: 4.2 },
    walrus:  { hy: -26, hr: 12, ey: -26,   es: 11 },
    orca:    { hy: -33, hr: 12, ey: -35,   es: 8.2 },
    dragon:  { hy: -42, hr: 8,  ey: -40,   es: 5.2 },
    husky:   { hy: -29, hr: 8,  ey: -31.6, es: 3.7 },
    bear:    { hy: -31.5, hr: 7, ey: -36,  es: 3.1 },
    wolverine:{ hy: -24.6, hr: 8.6, ey: -28.6, es: 3.5 },
    monkey:  { hy: -19.4, hr: 9, ey: -20.1, es: 2.5 },
    raven:   { hy: -14, hr: 5,  ey: -15.5, es: 3.5 },
    mammoth: { hy: -28, hr: 10, ey: -32.4, es: 7 },
    fox:     { hy: -28, hr: 8.6, ey: -31.4, es: 3.8 },
    pika:    { hy: -15.5, hr: 8.8, ey: -17.6, es: 6.2 }
  };
  function wearAt(S) { return (S.shape === 'reindeer' && S.horns) ? WEAR_AT.ox : (WEAR_AT[S.shape] || WEAR_AT.penguin); }
  function shade(col, t) { return t >= 0 ? mixHex(col, '#ffffff', t) : mixHex(col, '#000000', -t); }
  function dropShadow(c, x, y, rx, ry) {
    c.fillStyle = 'rgba(30,40,60,.24)';
    c.beginPath(); c.ellipse(x + 1.6, y + 2.2, rx, ry, 0, 0, 6.2832); c.fill();
  }
  /* a hat seen from straight above: the brim, the crown, a band */
  function topHat(c, x, y, r, col, band) {
    dropShadow(c, x, y, r * 1.45, r * 1.3);
    c.fillStyle = shade(col, -0.25);
    c.beginPath(); c.ellipse(x, y, r * 1.45, r * 1.3, 0, 0, 6.2832); c.fill();
    var g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, shade(col, 0.28)); g.addColorStop(1, col);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill();
    if (band) { c.strokeStyle = band; c.lineWidth = r * 0.22; c.beginPath(); c.arc(x, y, r * 0.9, 0, 6.2832); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.22, -0.6, 0, 6.2832); c.fill();
  }
  function eyePatch(c, x, y, r, A) {
    c.strokeStyle = '#151820'; c.lineWidth = Math.max(0.8, r * 0.28);
    c.beginPath(); c.moveTo(x - r * 2.2, y - r * 1.6); c.lineTo(x + r * 2.6, y + r * 1.2); c.stroke();
    c.fillStyle = '#151820'; c.beginPath(); c.ellipse(x, y, r * 1.15, r * 1.0, 0.4, 0, 6.2832); c.fill();
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.35, r * 0.45, r * 0.25, -0.4, 0, 6.2832); c.fill();
  }
  function stitches(c, x0, y0, x1, y1, n, col) {
    c.strokeStyle = col; c.lineCap = 'round';
    c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L * 2.4, ny = dx / L * 2.4;
    c.lineWidth = 0.9; c.beginPath();
    for (var i = 0; i <= n; i++) { var t = i / n, px = x0 + dx * t, py = y0 + dy * t; c.moveTo(px - nx, py - ny); c.lineTo(px + nx, py + ny); }
    c.stroke();
  }
  /* glint4 paints into ctx; a skin's sparkle goes into the context it is
     given (a portrait, the market's window), not the hill's */
  function sparkle(c, x, y, s, a) { var keep = GX.ctx; GX.ctx = c; try { glint4(x, y, s, a); } finally { GX.ctx = keep; } }
  function crownTop(c, x, y, r) {
    var n = 5, k;
    dropShadow(c, x, y, r * 1.2, r * 1.2);
    c.beginPath();
    for (k = 0; k < n * 2; k++) { var a = k / (n * 2) * 6.2832 - Math.PI / 2, rr = k % 2 ? r * 0.78 : r * 1.25; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath();
    var g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r * 1.3);
    g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#f0c43c'); g.addColorStop(1, '#a8740c');
    c.fillStyle = g; c.fill(); c.strokeStyle = '#7a520a'; c.lineWidth = Math.max(0.6, r * 0.08); c.stroke();
    c.fillStyle = '#c0202e'; c.beginPath(); c.arc(x, y, r * 0.5, 0, 6.2832); c.fill();
    var gems = ['#e2364a', '#2f8be0', '#2fbf6e', '#9a4fe0', '#e2364a'];
    for (k = 0; k < n; k++) { var b = k / n * 6.2832 - Math.PI / 2; c.fillStyle = gems[k]; c.beginPath(); c.arc(x + Math.cos(b) * r, y + Math.sin(b) * r, Math.max(0.9, r * 0.15), 0, 6.2832); c.fill(); }
  }
  /* where the elf's hat point is flung: -1 over his left shoulder, 1 over
     his right; it goes to the side away from where he steers, as a loose
     thing would, and stays there while he runs straight (ELF_AIM is the
     side it is going to, ELF_FLING where it is now, eased toward it) */
  var ELF_FLING = 1, ELF_AIM = 1;
  /* the same for the wizard's hat point (her own, so the two never pull
     at each other) */
  var WIZ_FLING = 1, WIZ_AIM = 1;
  /* shared by the skins' painters (redrawn 17 Nov 2026): the shadow every
     piece throws toward the bottom right, a hat tipped back so its side
     shows, a tapering ribbon along a curve (tails, manes, a hat's point),
     shaded as one shape, and a five-pointed star */
  var SHD = 'rgba(25,32,48,.3)';
  /* A soft glow painted once into a small picture and laid in wherever it
     is wanted, sized, and faded by globalAlpha: a gradient made and filled
     afresh for every one of many small glows was a draw of its own each for
     a phone's graphics chip (the galaxy's arms were 52 a frame, OPPO A9 2020,
     18 Nov 2026), and the same picture laid in many times is next to
     nothing. stops: [[offset, 'r,g,b', alpha], ...]; f: how far up and left
     the gradient it stands for had its inner circle, as a part of the
     radius. Off a page (the tests) it is that gradient, as before. */
  var GLOWS = {};
  function glowPic(stops, f) {
    var key = JSON.stringify(stops) + '|' + (f || 0);
    if (GLOWS[key] !== undefined) return GLOWS[key];
    var P = null;
    if (typeof document !== 'undefined' && document.createElement) {
      var cv = document.createElement('canvas');
      var g = cv && cv.getContext ? cv.getContext('2d') : null;
      if (g && g.createRadialGradient) {
        cv.width = cv.height = 64;
        var fo = (f || 0) * 32, gr = g.createRadialGradient(32 - fo, 32 - fo, f ? 32 * 0.1 : 0, 32, 32, 32);
        stops.forEach(function (st) { gr.addColorStop(st[0], 'rgba(' + st[1] + ',' + st[2] + ')'); });
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
        P = cv;
      }
    }
    return (GLOWS[key] = P);
  }
  function glowAt(c, x, y, r, stops, alpha, f) {
    var P = glowPic(stops, f);
    if (P && c.drawImage) {
      var ka = c.globalAlpha;
      c.globalAlpha = ka * alpha;
      c.drawImage(P, x - r, y - r, r * 2, r * 2);
      c.globalAlpha = ka;
      return;
    }
    var fo = (f || 0) * r, gr = c.createRadialGradient(x - fo, y - fo, f ? r * 0.1 : 0, x, y, r);
    stops.forEach(function (st) { gr.addColorStop(st[0], 'rgba(' + st[1] + ',' + (st[2] * alpha).toFixed(3) + ')'); });
    c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill();
  }
  /* A small thing a creature wears many of — a bead of water, a ball of
     fur, a pearl, a rivet, a scale of a tail — painted once into a picture
     at the size it is shown and laid in after, at low effects on the hill
     (SPARE): each was a shape with a gradient of its own, a draw apiece for
     a slow phone's graphics chip (Lifeguard's 21 drops were 84 draws; the
     skins with the most such were the slowest on the OPPO A9 2020, 20-30%
     of frames late against 3-8% for their plain creature, test.html report
     7, 24 Nov 2026). paint(c, x, y) paints it centred on (x, y); R is how far
     it reaches from there. Anywhere else, or with no picture to be had, it
     is painted as before. */
  var DABS = {}, DAB_N = 0;
  function dab(c, key, x, y, R, paint) {
    var T = (GX.SPARE && GX.HILL && c.getTransform && typeof document !== 'undefined') ? c.getTransform() : null;
    var k = T ? Math.sqrt(T.a * T.a + T.b * T.b) : 0;
    if (!(k > 0) || k * R > 60) { paint(c, x, y); return; }
    var res = Math.pow(2, Math.ceil(Math.log(k) / Math.LN2 * 8) / 8);   // eighth-octave steps: a few pictures, not one a frame
    var id = key + '|' + res, P = DABS[id];
    if (P === undefined) {
      if (DAB_N >= 400) { DABS = {}; DAB_N = 0; }
      var n = Math.ceil(R * 2 * res) + 4, cv = document.createElement('canvas');
      var cc = cv && cv.getContext ? cv.getContext('2d') : null;
      P = null;
      if (cc) {
        cv.width = cv.height = n;
        cc.setTransform(res, 0, 0, res, n / 2, n / 2);
        cc.lineJoin = c.lineJoin; cc.lineCap = c.lineCap;
        paint(cc, 0, 0);
        P = { cv: cv, half: n / 2 / res };
      }
      DABS[id] = P; DAB_N++;
    }
    if (!P) { paint(c, x, y); return; }
    c.drawImage(P.cv, x - P.half, y - P.half, P.half * 2, P.half * 2);
  }
  /* A part of a skin that never changes its shape (the viking's shield and
     axes, his helmet with the horns through it, the fur collar), painted
     once into a picture at the size it is shown and laid in after, at every
     level, on the hill. Each was dozens of fills and strokes, a draw apiece
     for a slow phone's graphics chip: the viking rode at 80% of Snowcap's
     rate at top graphics on the OPPO A9 2020, and each of these parts left
     out gave back a frame a second or more (9 Dec 2026). (cx, cy) and R:
     the part's middle and how far it reaches from there, in the units it is
     painted in; paint(c) paints it as before. The picture is made in
     sixteenth-octave steps of scale, never smaller than shown along either
     axis. Off the hill
     (the market, the comic) or with no picture to be had it is painted as
     it always was. */
  var WORN = {}, WORN_N = 0;
  function wornPic(c, key, cx, cy, R, paint) {
    var T = (GX.HILL && c.getTransform && typeof document !== 'undefined') ? c.getTransform() : null;
    var k = T ? Math.max(Math.sqrt(T.a * T.a + T.b * T.b), Math.sqrt(T.c * T.c + T.d * T.d)) : 0;
    if (!(k > 0) || k * R > 160) { c.save(); paint(c); c.restore(); return; }
    var res = Math.pow(2, Math.ceil(Math.log(k) / Math.LN2 * 16) / 16);
    var id = key + '|' + res + '|' + (GX.SPARE ? 1 : 0), P = WORN[id];
    if (P === undefined) {
      if (WORN_N >= 48) { WORN = {}; WORN_N = 0; }
      var n = Math.ceil(R * 2 * res) + 4, cv = document.createElement('canvas');
      var cc = cv && cv.getContext ? cv.getContext('2d') : null;
      P = null;
      if (cc) {
        cv.width = cv.height = n;
        cc.setTransform(res, 0, 0, res, n / 2 - cx * res, n / 2 - cy * res);
        cc.lineJoin = c.lineJoin; cc.lineCap = c.lineCap;
        paint(cc);
        P = { cv: cv, half: n / 2 / res };
      }
      WORN[id] = P; WORN_N++;
    }
    if (!P) { c.save(); paint(c); c.restore(); return; }
    c.drawImage(P.cv, cx - P.half, cy - P.half, P.half * 2, P.half * 2);
  }
  function hexRgb(h) { var n = parseInt(h.slice(1), 16); return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }
  /* A cloak over a creature's shoulders, seen from above: wider than he is
     at a scalloped hem, pleats fanning from the shoulders to each fold of
     it, its lining showing past the edges where the cloth billows, a braid
     along the hem; the hem ripples as he runs and swings out behind him in
     a turn. Made for the pirate; the owner asked for the viking's the same
     (18 Nov 2026). G is the cut: the neck (nx, ny), the shoulder (sx, sy)
     and its curve (scx, scy), the side's curve (sdx, sdy), the hem's half
     width hw, its ends' y hy and sag in the middle, and where the pleats
     start (pt). C is the cloth: cols (three, light to dark), lining,
     light and dark (the pleats), far and near (the shade round his back),
     braid (three) and, if it is woven, weave (dashes along the braid). */
  function capePaint(c, o, G, C) {
    var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, i, x;
    var sway = run ? -clamp(o.turn || 0, -1, 1) * 3.4 : 0;
    var wv = function (xx) { return run ? Math.sin(g * 2 + xx * 0.32) * 1.2 : Math.sin(xx * 0.32) * 0.45; };
    var HW = G.hw, NF = 6, len = G.hy + G.sag - G.ny;
    var hemY = function (xx) { var u = (xx - sway) / HW; return G.hy + G.sag * (1 - u * u) + wv(xx); };
    var hemPts = [];
    for (i = 0; i <= NF; i++) { x = -HW + sway + i * 2 * HW / NF; hemPts.push([x, hemY(x)]); }
    var cloak = function (dx, dy) {
      c.beginPath(); c.moveTo(-G.nx + dx, G.ny + dy);
      c.quadraticCurveTo(-G.scx + dx, G.scy + dy, -G.sx + dx, G.sy + dy);
      c.quadraticCurveTo(-G.sdx + sway * 0.3 + dx, G.sdy + dy, hemPts[0][0] + dx, hemPts[0][1] + dy);
      for (i = 1; i <= NF; i++) {
        var p0 = hemPts[i - 1], p1 = hemPts[i];
        c.quadraticCurveTo((p0[0] + p1[0]) / 2 + dx, Math.max(p0[1], p1[1]) + 2.6 + dy, p1[0] + dx, p1[1] + dy);
      }
      c.quadraticCurveTo(G.sdx + sway * 0.3 + dx, G.sdy + dy, G.sx + dx, G.sy + dy);
      c.quadraticCurveTo(G.scx + dx, G.scy + dy, G.nx + dx, G.ny + dy);
      c.quadraticCurveTo(dx, G.ny + 2.6 + dy, -G.nx + dx, G.ny + dy); c.closePath();
    };
    c.fillStyle = SHD; cloak(1.5, 1.9); c.fill();
    /* the lining, showing past the edges where the cloth billows */
    c.save(); c.translate(sway * 0.12, 0.9); c.scale(1.035, 1.01);
    c.fillStyle = C.lining; cloak(0, 0); c.fill();
    c.restore();
    var clg = c.createLinearGradient(-G.sx + 2.6, G.ny + 0.6, G.sx - 2.6, G.hy + G.sag + 0.5);
    clg.addColorStop(0, C.cols[0]); clg.addColorStop(0.5, C.cols[1]); clg.addColorStop(1, C.cols[2]);
    c.fillStyle = clg; cloak(0, 0); c.fill();
    c.save(); cloak(0, 0); c.clip();
    /* pleats fanning from the shoulders to each fold of the hem: the light
       sides in one fill, the dark in another (no two of them touch, so it is
       the same picture; twelve draws were two, 9 Dec 2026) */
    var pleat = function (dark) {
      c.fillStyle = dark ? C.dark : C.light; c.beginPath();
      for (i = 0; i < NF; i++) {
        var h0 = hemPts[i], h1 = hemPts[i + 1], mx = (h0[0] + h1[0]) / 2;
        var top = G.pt + Math.abs(mx) * 0.1;
        if (dark) { c.moveTo(mx * 0.42 + 1, top); c.lineTo(mx + 0.4, Math.max(h0[1], h1[1]) + 3); c.lineTo(h1[0] - 0.6, h1[1] + 1); }
        else { c.moveTo(mx * 0.42 - 1, top); c.lineTo(h0[0] + 0.6, h0[1] + 1); c.lineTo(mx - 0.4, Math.max(h0[1], h1[1]) + 3); }
        c.closePath();
      }
      c.fill();
    };
    pleat(false); pleat(true);
    /* rounded over his back: the far side in shade, light on the near shoulder */
    c.fillStyle = C.far; c.beginPath(); c.ellipse(G.sx - 1.6 + sway * 0.5, G.sdy, 7.5 * G.sx / 18.6, 26 * len / 41.1, -0.1, 0, 6.2832); c.fill();
    c.fillStyle = C.near; c.beginPath(); c.ellipse(-G.sx * 0.484, G.sy + 1.4, 6.5 * G.sx / 18.6, 9 * len / 41.1, 0.3, 0, 6.2832); c.fill();
    c.restore();
    /* the braid along the hem */
    var hem = function (dx, dy) {
      c.beginPath(); c.moveTo(hemPts[0][0] + dx, hemPts[0][1] + dy);
      for (i = 1; i <= NF; i++) { var p0 = hemPts[i - 1], p1 = hemPts[i]; c.quadraticCurveTo((p0[0] + p1[0]) / 2 + dx, Math.max(p0[1], p1[1]) + 2.6 + dy, p1[0] + dx, p1[1] + dy); }
    };
    c.strokeStyle = C.braid[0]; c.lineWidth = C.weave ? 2.6 : 1.8; hem(0.3, -0.6); c.stroke();
    c.strokeStyle = C.braid[1]; c.lineWidth = C.weave ? 1.8 : 1; hem(0, -0.9); c.stroke();
    if (C.weave) { c.strokeStyle = C.weave; c.lineWidth = 0.7; c.setLineDash([0.9, 1.3]); hem(0, -0.9); c.stroke(); c.setLineDash([]); }
    c.strokeStyle = C.braid[2]; c.lineWidth = 0.35; hem(-0.2, C.weave ? -1.6 : -1.2); c.stroke();
    return hemPts;                                  // for anything that holds the hem (the magician's doves)
  }
  function hat25(c, x, y, rx, ry, h, col, band) {
    var cyl = function (dx, dy, hh) {
      c.beginPath(); c.moveTo(x - rx + dx, y + dy); c.lineTo(x - rx + dx, y + hh + dy);
      c.ellipse(x + dx, y + hh + dy, rx, ry, 0, Math.PI, 0, true);
      c.lineTo(x + rx + dx, y + dy); c.ellipse(x + dx, y + dy, rx, ry, 0, 0, Math.PI, true); c.closePath();
    };
    c.fillStyle = SHD; c.beginPath(); c.ellipse(x + 1.4, y + 1.8, rx * 1.6, ry * 1.7, 0, 0, 6.2832); c.fill();
    cyl(1.4, 1.8, h); c.fill();
    var bg = c.createRadialGradient(x - rx * 0.6, y - ry * 0.8, 0.3, x, y, rx * 1.6);
    bg.addColorStop(0, shade(col, 0.3)); bg.addColorStop(1, shade(col, -0.2));
    c.fillStyle = bg; c.beginPath(); c.ellipse(x, y, rx * 1.6, ry * 1.7, 0, 0, 6.2832); c.fill();
    var sg = c.createLinearGradient(x - rx, 0, x + rx, 0);
    sg.addColorStop(0, shade(col, 0.22)); sg.addColorStop(0.35, col); sg.addColorStop(1, shade(col, -0.45));
    c.fillStyle = sg; cyl(0, 0, h); c.fill();
    if (band) { c.fillStyle = band; cyl(0, 0, h * 0.32); c.fill(); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + rx * 0.3, y, rx * 0.7, h * 0.32); }
    var tg = c.createRadialGradient(x - rx * 0.4, y + h - ry * 0.4, 0.2, x, y + h, rx);
    tg.addColorStop(0, shade(col, 0.35)); tg.addColorStop(1, shade(col, 0.05));
    c.fillStyle = tg; c.beginPath(); c.ellipse(x, y + h, rx, ry, 0, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = Math.max(0.4, rx * 0.12);
    c.beginPath(); c.moveTo(x - rx * 0.6, y + h * 0.4); c.lineTo(x - rx * 0.6, y + h * 0.95); c.stroke();
  }
  function ribbon(spine, n, wid) {
    var L = [], R = [], M = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n, a = spine(Math.max(0, t - 0.03)), b = spine(Math.min(1, t + 0.03)), p = spine(t);
      var tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1, w = wid(t);
      L.push([p[0] + ty / tl * w, p[1] - tx / tl * w]); R.push([p[0] - ty / tl * w, p[1] + tx / tl * w]); M.push([p[0], p[1], tx / tl, ty / tl, w]);
    }
    return { mid: M, path: function (c, dx, dy) {
      c.beginPath(); c.moveTo(L[0][0] + dx, L[0][1] + dy);
      for (var j = 1; j <= n; j++) c.lineTo(L[j][0] + dx, L[j][1] + dy);
      for (j = n; j >= 0; j--) c.lineTo(R[j][0] + dx, R[j][1] + dy);
      c.closePath();
    } };
  }
  function ribbonPaint(c, rb, col, dark, s) {
    s = s || 1;
    c.fillStyle = SHD; rb.path(c, 1.3, 1.7); c.fill();
    c.fillStyle = dark; rb.path(c, 0, 0); c.fill();
    c.save(); rb.path(c, 0, 0); c.clip(); c.fillStyle = col; rb.path(c, -1.2 * s, -0.9 * s); c.fill(); c.restore();
  }
  function star5(c, x, y, r, col) {
    c.fillStyle = col; c.beginPath();
    for (var q = 0; q < 10; q++) { var a = q / 10 * 6.2832 - Math.PI / 2, rr = q % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath(); c.fill();
  }
  var ALT_PAINT = {
    /* Snowcap — the zombie penguin: grey-green and blotched, a scar stitched
       across the back, one eye patched with a rag, a bandage on a flipper */
    zombie: { pal: { body: ['#8ea67e', '#5b7550', '#2c3d27'], flipper: ['#86a076', '#52704a', '#2a3a25'] },
              sp: { beak: '#55513e', feet: '#9a9874', edge: 'rgba(60,60,40,.5)', eye: '#d8e04a', cheek: 'rgba(70,40,90,.3)' },
      /* Snowcap the zombie, drawn with the care of Father Christmas (the
         owner, 17 Nov 2026: more detail, more shadows, clearer): skin gone
         green and blotched with rot, a few holes, a scar stitched across
         his back, a dirty bandage round his neck, knotted, its loose ends
         flapping as he runs, one eye dead and milky under a stitched
         scratch, the other yellow and bloodshot, and flies circling his
         head. Every piece throws its shadow
         toward the bottom right like everything on the hill. */
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k;
        /* rot: dark blotches with a paler rim, and two holes */
        [[-9, -3, 4.4], [8.5, 7, 3.6], [-3.5, 13, 3], [12, -9, 2.6], [-12.5, 9, 2.4]].forEach(function (b) {
          var rg = c.createRadialGradient(b[0], b[1], 0.3, b[0], b[1], b[2]);
          rg.addColorStop(0, 'rgba(38,52,26,.65)'); rg.addColorStop(0.7, 'rgba(60,80,40,.45)'); rg.addColorStop(1, 'rgba(160,190,120,0)');
          c.fillStyle = rg; c.beginPath(); c.arc(b[0], b[1], b[2], 0, 6.2832); c.fill();
        });
        [[-8, -1.5, 1.3], [9.5, 8.4, 1]].forEach(function (h) {
          c.fillStyle = '#1a2214'; c.beginPath(); c.ellipse(h[0], h[1], h[2], h[2] * 0.8, 0.4, 0, 6.2832); c.fill();
          c.fillStyle = 'rgba(200,220,170,.5)'; c.beginPath(); c.ellipse(h[0] - h[2] * 0.4, h[1] - h[2] * 0.5, h[2] * 0.6, h[2] * 0.25, 0.4, 0, 6.2832); c.fill();
        });
        /* the scar: a pink wound across his back, stitched shut */
        var x0 = -12.5, y0 = -12, x1 = 12.5, y1 = 10;
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(20,28,16,.35)'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(x0 + 1.2, y0 + 1.6); c.lineTo(x1 + 1.2, y1 + 1.6); c.stroke();
        c.strokeStyle = '#b8666a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        c.strokeStyle = '#6a2a30'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L * 3.2, ny = dx / L * 3.2;
        for (k = 1; k < 9; k++) {
          var t = k / 9, px = x0 + dx * t, py = y0 + dy * t;
          c.strokeStyle = 'rgba(20,28,16,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px - nx + 0.8, py - ny + 1); c.lineTo(px + nx + 0.8, py + ny + 1); c.stroke();
          c.strokeStyle = '#1e1a12'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(px - nx, py - ny); c.lineTo(px + nx, py + ny); c.stroke();
        }
        /* a dirty bandage wound round his neck (the owner preferred it there
           to one over his eye), two turns of it, stained, tied in a knot on
           the bandage itself at his right, its two loose ends flapping
           behind him as he runs */
        var ny0 = A.hy + 5, nrx = A.hr * 0.95, nry = A.hr * 0.55, t0 = Math.PI * 0.05, t1 = Math.PI * 0.95;
        var flap = run ? Math.sin(g * 2.6) : 0;
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(20,28,16,.32)'; c.lineWidth = 5.6;
        c.beginPath(); c.ellipse(1.2, ny0 + 1.7, nrx, nry, 0, t0, t1); c.stroke();
        [[0, '#d6cdac', 4.6], [-1.3, '#ece6cc', 3.2]].forEach(function (w) {
          c.strokeStyle = w[1]; c.lineWidth = w[2];
          c.beginPath(); c.ellipse(0, ny0 + w[0], nrx + w[0] * 0.3, nry, 0, t0 + 0.04, t1 - 0.04); c.stroke();
        });
        c.strokeStyle = 'rgba(120,100,60,.5)'; c.lineWidth = 0.55;
        for (k = 1; k < 9; k++) {
          var tt = t0 + (t1 - t0) * k / 9, mx = Math.cos(tt) * nrx, my = ny0 + Math.sin(tt) * nry;
          c.beginPath(); c.moveTo(mx - Math.cos(tt) * 2.2 - 0.8, my - Math.sin(tt) * 2.2); c.lineTo(mx + Math.cos(tt) * 2.2 + 0.8, my + Math.sin(tt) * 2.2); c.stroke();
        }
        c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.6;
        c.beginPath(); c.ellipse(0, ny0 - 1.8, nrx - 0.4, nry - 1, 0, t0 + 0.2, t1 - 0.2); c.stroke();
        var bx = Math.cos(Math.PI * 0.62) * nrx, by = ny0 + Math.sin(Math.PI * 0.62) * nry;
        var bl = c.createRadialGradient(bx, by, 0.2, bx, by, 3); bl.addColorStop(0, 'rgba(130,30,26,.7)'); bl.addColorStop(1, 'rgba(130,30,26,0)');
        c.fillStyle = bl; c.beginPath(); c.arc(bx, by, 3, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(110,100,50,.35)'; c.beginPath(); c.ellipse(-nrx * 0.7, ny0 + nry * 0.6, 1.8, 1.1, 0.4, 0, 6.2832); c.fill();
        /* the knot sits on the band; the ends come out of it */
        var tk = Math.PI * 0.3, kx = Math.cos(tk) * nrx, ky = ny0 + Math.sin(tk) * nry;
        [[0, 2.5, '#e6dfc4'], [1, 2.1, '#d4ccae']].forEach(function (e) {
          var j = e[0], sw = flap * (j ? -2 : 2.4), ex = kx + 4 + j * 3, ey = ky + 9 + j * 1.5;
          c.strokeStyle = 'rgba(20,28,16,.3)'; c.lineWidth = e[1] + 0.3;
          c.beginPath(); c.moveTo(kx + 1.2, ky + 1.6); c.quadraticCurveTo(kx + 2 + sw + 1.2, ky + 5 + 1.6, ex + sw * 1.4 + 1.2, ey + 1.6); c.stroke();
          c.strokeStyle = e[2]; c.lineWidth = e[1];
          c.beginPath(); c.moveTo(kx, ky); c.quadraticCurveTo(kx + 2 + sw, ky + 5, ex + sw * 1.4, ey); c.stroke();
          c.strokeStyle = 'rgba(120,100,60,.45)'; c.lineWidth = 0.45;
          c.beginPath(); c.moveTo(ex + sw * 1.4 - 1, ey - 0.4); c.lineTo(ex + sw * 1.4 + 1, ey + 0.4); c.stroke();
        });
        c.fillStyle = 'rgba(20,28,16,.3)'; c.beginPath(); c.ellipse(kx + 1.1, ky + 1.5, 2.6, 2.1, 0.5, 0, 6.2832); c.fill();
        var kg = c.createRadialGradient(kx - 0.8, ky - 0.8, 0.3, kx, ky, 2.6); kg.addColorStop(0, '#f2ecd4'); kg.addColorStop(1, '#bdb290');
        c.fillStyle = kg; c.beginPath(); c.ellipse(kx, ky, 2.5, 2, 0.5, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(120,100,60,.6)'; c.lineWidth = 0.5; c.beginPath(); c.arc(kx, ky, 1.2, 0.6, 4.2); c.stroke();
        /* one eye dead: milky, no pupil, a scratch across the brow above it */
        var dx2 = -A.es, dy2 = A.ey;
        var de = c.createRadialGradient(dx2 - 1, dy2 - 1, 0.4, dx2, dy2, 5.4); de.addColorStop(0, '#f2f4ea'); de.addColorStop(1, '#b8c2b0');
        c.fillStyle = de; c.beginPath(); c.arc(dx2, dy2, 5.5, 0, 6.2832); c.fill();
        var di = c.createRadialGradient(dx2 + 0.4, dy2 + 0.4, 0.2, dx2 + 0.4, dy2 + 0.4, 3.2); di.addColorStop(0, 'rgba(190,200,205,.9)'); di.addColorStop(1, 'rgba(150,165,170,.6)');
        c.fillStyle = di; c.beginPath(); c.arc(dx2 + 0.4, dy2 + 0.4, 3.1, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(40,50,40,.55)'; c.lineWidth = 0.8; c.beginPath(); c.arc(dx2, dy2, 5.5, 0, 6.2832); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(dx2 - 2, dy2 - 2.2, 1.4, 0.8, -0.6, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(20,28,16,.3)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(dx2 - 5 + 0.8, dy2 - 8 + 1.1); c.lineTo(dx2 + 4 + 0.8, dy2 - 4 + 1.1); c.stroke();
        c.strokeStyle = '#a85a5e'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(dx2 - 5, dy2 - 8); c.lineTo(dx2 + 4, dy2 - 4); c.stroke();
        c.strokeStyle = '#1e1a12'; c.lineWidth = 0.6;
        [0.3, 0.65].forEach(function (f) { var sx = dx2 - 5 + 9 * f, sy = dy2 - 8 + 4 * f; c.beginPath(); c.moveTo(sx - 0.9, sy + 1.6); c.lineTo(sx + 0.9, sy - 1.6); c.stroke(); });
        /* the other eye, bulging, bloodshot round its yellow */
        c.strokeStyle = 'rgba(200,40,40,.55)'; c.lineWidth = 0.45;
        for (k = 0; k < 4; k++) { var a3 = k * 1.6 + 0.4; c.beginPath(); c.moveTo(A.es + Math.cos(a3) * 4.6, A.ey + Math.sin(a3) * 4.4); c.lineTo(A.es + Math.cos(a3) * 3, A.ey + Math.sin(a3) * 2.8); c.stroke(); }
        /* the flies, circling his head */
        for (k = 0; k < 3; k++) {
          var fa = (run ? g * 0.9 : 0) + k * 2.1, fr = A.hr + 5 + (k % 2) * 3;
          var fx = Math.cos(fa) * fr, fy = A.hy - 2 + Math.sin(fa) * fr * 0.7;
          c.fillStyle = 'rgba(20,28,16,.25)'; c.beginPath(); c.arc(fx + 2, fy + 3, 1.3, 0, 6.2832); c.fill();
          var wing = run ? 0.5 + 0.5 * Math.abs(Math.sin(g * 9 + k)) : 0.8;
          c.fillStyle = 'rgba(230,240,255,' + (0.5 * wing + 0.2).toFixed(2) + ')';
          c.beginPath(); c.ellipse(fx - 1.5, fy - 0.8, 1.7, 0.85, -0.6, 0, 6.2832); c.ellipse(fx + 1.5, fy - 0.8, 1.7, 0.85, 0.6, 0, 6.2832); c.fill();
          c.fillStyle = '#16181e'; c.beginPath(); c.ellipse(fx, fy, 1.1, 1.5, fa, 0, 6.2832); c.fill();
          c.fillStyle = 'rgba(120,200,120,.6)'; c.beginPath(); c.arc(fx, fy - 0.9, 0.5, 0, 6.2832); c.fill();
        }
      } },
    /* Mitten — the elf, drawn with the care of Father Christmas (the owner,
       17 Nov 2026): a green elf's hat pushed back on his head, a white fur
       brim behind his eyes, its long point flopping over his back with a
       gold bell swinging at the tip; pointed elf ears out at the sides; the
       scarf red; green shoes curling up at the toes, a little bell on each.
       Everything throws its shadow toward the bottom right. */
    elf: { pal: { accent: '#d6303a', scarfTail: 0.72 }, sp: { feet: '#2a8a40', edge: 'rgba(8,48,20,.7)' },
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = (o && o.gait) || 0, gr = run ? g : 0;
        var sh = 'rgba(25,32,48,.3)';
        /* the shoes' curled toes, in step with the feet (same kick as the
           penguin's own feet, so they stay on them) */
        [-1, 1].forEach(function (k) {
          var kick = Math.max(0, Math.sin(g + (k > 0 ? 0 : Math.PI)));
          c.save(); c.translate(k * 8.5, 22 + kick * 4.5); c.rotate(k * (0.25 + 0.35 * kick));
          c.lineCap = 'round';
          c.strokeStyle = sh; c.lineWidth = 2.6;
          c.beginPath(); c.moveTo(k * 0.4 + 1, 12.4 + 1.3); c.quadraticCurveTo(k * 0.6 + 1, 18 + 1.3, k * 3.6 + 1, 18.2 + 1.3); c.quadraticCurveTo(k * 5 + 1, 16 + 1.3, k * 3.4 + 1, 15.2 + 1.3); c.stroke();
          c.strokeStyle = '#2a8a40'; c.lineWidth = 2.4;
          c.beginPath(); c.moveTo(k * 0.4, 12.4); c.quadraticCurveTo(k * 0.6, 18, k * 3.6, 18.2); c.quadraticCurveTo(k * 5, 16, k * 3.4, 15.2); c.stroke();
          c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 0.6;
          c.beginPath(); c.moveTo(k * -0.3, 13); c.quadraticCurveTo(k * -0.1, 17.4, k * 3, 17.4); c.stroke();
          c.fillStyle = '#f0c43c'; c.beginPath(); c.arc(k * 3.4, 15.2, 1.3, 0, 6.2832); c.fill();
          c.fillStyle = '#9a6a10'; c.beginPath(); c.arc(k * 3.4, 15.7, 0.4, 0, 6.2832); c.fill();
          c.restore();
        });
        /* the pointed ears, coming out from under the hat's brim at its
           sides, twitching as he runs */
        [-1, 1].forEach(function (k) {
          var tw = run ? Math.sin(g * 2 + (k > 0 ? 0 : 1.4)) * 0.09 : 0;
          c.save(); c.translate(k * 9.5 + 1.2, -19.6 + k * 1.6); c.rotate(k * (tw - 0.12));
          c.fillStyle = sh;
          c.beginPath(); c.moveTo(1.2, -3.4 + 1.6); c.quadraticCurveTo(k * 7.5 + 1.2, -4.4 + 1.6, k * 14 + 1.2, 3.4 + 1.6); c.quadraticCurveTo(k * 6 + 1.2, 4.4 + 1.6, 1.2, 3.6 + 1.6); c.closePath(); c.fill();
          var eg = c.createLinearGradient(0, -3, k * 10, 4); eg.addColorStop(0, S.body[0]); eg.addColorStop(1, S.body[1]);
          c.fillStyle = eg;
          c.beginPath(); c.moveTo(0, -3.4); c.quadraticCurveTo(k * 7.5, -4.4, k * 14, 3.4); c.quadraticCurveTo(k * 6, 4.4, 0, 3.6); c.closePath(); c.fill();
          c.fillStyle = '#f2a6a8';
          c.beginPath(); c.moveTo(k * 1.4, -1.6); c.quadraticCurveTo(k * 7, -2.4, k * 11.6, 2.6); c.quadraticCurveTo(k * 6, 2.4, k * 1.4, 2); c.closePath(); c.fill();
          c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(k * 6, -2.2, 3.2, 0.7, k * 0.2, 0, 6.2832); c.fill();
          c.restore();
        });
        /* the hat, seen from above: its white fur brim a ring round the back
           of his head, the crown a dome inside it, and the long point a soft
           felt tube that narrows and streams out over his shoulder like a
           tail in the wind, waving more toward its end as he runs; the bell hangs
           off the very tip on a gold ring and follows it (a rigid cone, and
           a bell set beside its tip, looked stuck on: the owner, 17 Nov) */
        var side = 1;
        if (run) {
          var tn = (o && o.turn) || 0;
          if (tn > 0.1) ELF_AIM = -1; else if (tn < -0.1) ELF_AIM = 1;
          ELF_FLING += (ELF_AIM - ELF_FLING) * 0.14;
          side = ELF_FLING;
        }
        var hx = 1.2, hy = -19, rx = 10.6, ry = 5.6, tilt = -0.16 * side;
        /* it streams back over a shoulder, the one away from his turn
           (straight down his middle it read as a trunk hanging from his
           face; it only passes through there on its way across) */
        var ph = run ? g * 1.7 : 1.1, sway = run ? Math.sin(g) * 0.06 : 0, LEN = 24, NS = 16;
        var be = 0.98 * side + sway, dx0 = Math.sin(be), dy0 = Math.cos(be);
        var spine = function (t) {
          var wv = 4.2 * Math.pow(t, 1.3) * Math.sin(ph - t * 3.4), dr = 7 * t * t;
          return [hx + 1.4 * side + dx0 * LEN * t + dy0 * wv, hy + 0.9 + dy0 * LEN * t - dx0 * wv + dr];
        };
        var lft = [], rgt = [], mid = [];
        for (var i = 0; i <= NS; i++) {
          var t = i / NS, p0 = spine(Math.max(0, t - 0.03)), p1 = spine(Math.min(1, t + 0.03)), pc = spine(t);
          var tx = p1[0] - p0[0], ty = p1[1] - p0[1], tl = Math.hypot(tx, ty) || 1;
          var nx = -ty / tl, ny = tx / tl, w = 6.2 * Math.pow(1 - t, 1.05) + 0.5;
          lft.push([pc[0] - nx * w, pc[1] - ny * w]); rgt.push([pc[0] + nx * w, pc[1] + ny * w]); mid.push([pc[0], pc[1], tx / tl, ty / tl, w]);
        }
        var tube = function (dx, dy) {
          c.beginPath(); c.moveTo(lft[0][0] + dx, lft[0][1] + dy);
          for (var j = 1; j <= NS; j++) c.lineTo(lft[j][0] + dx, lft[j][1] + dy);
          for (j = NS; j >= 0; j--) c.lineTo(rgt[j][0] + dx, rgt[j][1] + dy);
          c.closePath();
        };
        var end = mid[NS], bx = end[0] + end[2] * 2.6, by = end[1] + end[3] * 2.6;
        /* shadows: the brim, the tube and the bell */
        c.fillStyle = sh;
        c.beginPath(); c.ellipse(hx + 1.3, hy + 1.7, rx + 1.7, ry + 1.7, tilt, 0, 6.2832); c.fill();
        tube(1.5, 1.9); c.fill();
        c.beginPath(); c.arc(bx + 1.3, by + 1.6, 2.4, 0, 6.2832); c.fill();
        /* the fur brim */
        c.fillStyle = '#f2f2ec'; c.beginPath(); c.ellipse(hx, hy, rx + 1.6, ry + 1.6, tilt, 0, 6.2832); c.fill();
        var ct = Math.cos(tilt), st = Math.sin(tilt);
        for (var q = 0; q < 14; q++) {
          var a = q / 14 * 6.2832, ex = Math.cos(a) * (rx + 0.9), ey = Math.sin(a) * (ry + 0.9);
          var px = hx + ex * ct - ey * st, py = hy + ex * st + ey * ct, lo = Math.sin(a + 0.6) > 0;
          c.fillStyle = lo ? 'rgba(150,168,192,.6)' : 'rgba(255,255,255,1)';
          c.beginPath(); c.arc(px + (lo ? 0.4 : -0.3), py + (lo ? 0.5 : -0.4), 0.95, 0, 6.2832); c.fill();
        }
        /* the crown and the point are one piece of felt, so they are shaded
           as one shape: all of it dark green first, then the light green of
           the whole shape moved up and left over it, which leaves one dark
           rim running unbroken round the crown and down the point (shaded
           apart, two greens and a seam showed where they met: the owner) */
        var crown = function (dx, dy) { c.beginPath(); c.ellipse(hx + dx, hy + dy, rx - 0.6, ry - 0.5, tilt, 0, 6.2832); };
        c.fillStyle = '#17682e';
        crown(0, 0); c.fill(); tube(0, 0); c.fill();
        c.fillStyle = '#25913f';
        [crown, tube].forEach(function (shape) {
          c.save(); shape(0, 0); c.clip();
          crown(-1.7, -1.2); c.fill(); tube(-1.7, -1.2); c.fill();
          c.restore();
        });
        /* a soft light on top of the crown, fading out before its edge */
        var cgl = c.createRadialGradient(hx - 3.4, hy - 1.8, 0.3, hx - 3.4, hy - 1.8, 5);
        cgl.addColorStop(0, 'rgba(150,240,170,.5)'); cgl.addColorStop(1, 'rgba(150,240,170,0)');
        c.fillStyle = cgl; c.beginPath(); c.arc(hx - 3.4, hy - 1.8, 5, 0, 6.2832); c.fill();
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 0.9;
        c.beginPath();
        for (i = 4; i < NS - 3; i++) {
          var m = mid[i], hn = (m[3] - m[2] > 0) ? -1 : 1;
          var lx = m[0] + hn * m[3] * m[4] * 0.5, ly = m[1] - hn * m[2] * m[4] * 0.5;
          if (i === 4) c.moveTo(lx, ly); else c.lineTo(lx, ly);
        }
        c.stroke();
        c.strokeStyle = 'rgba(0,40,14,.3)'; c.lineWidth = 0.6;
        [5, 10].forEach(function (k2) {
          var m2 = mid[k2];
          c.beginPath(); c.moveTo(m2[0] + m2[3] * m2[4] * 0.8, m2[1] - m2[2] * m2[4] * 0.8);
          c.quadraticCurveTo(m2[0] + m2[2] * 1.4, m2[1] + m2[3] * 1.4, m2[0] - m2[3] * m2[4] * 0.8, m2[1] + m2[2] * m2[4] * 0.8); c.stroke();
        });
        /* the bell on its ring at the very tip */
        var rgx = end[0] + end[2] * 0.6, rgy = end[1] + end[3] * 0.6;
        var bg2 = c.createRadialGradient(bx - 0.8, by - 0.9, 0.3, bx, by, 2.5);
        bg2.addColorStop(0, '#fff2b0'); bg2.addColorStop(0.5, '#f0c43c'); bg2.addColorStop(1, '#a8780e');
        c.fillStyle = bg2; c.beginPath(); c.arc(bx, by, 2.4, 0, 6.2832); c.fill();
        c.strokeStyle = '#5a3c06'; c.lineWidth = 0.45;
        c.beginPath(); c.moveTo(bx - end[3] * 1.4 + end[2] * 0.6, by + end[2] * 1.4 + end[3] * 0.6); c.lineTo(bx + end[3] * 1.4 + end[2] * 0.6, by - end[2] * 1.4 + end[3] * 0.6); c.stroke();
        c.fillStyle = '#5a3c06'; c.beginPath(); c.arc(bx + end[2] * 0.9, by + end[3] * 0.9, 0.6, 0, 6.2832); c.fill();
        c.strokeStyle = '#c99a1c'; c.lineWidth = 0.7; c.beginPath(); c.arc(rgx, rgy, 0.9, 0, 6.2832); c.stroke();
        c.fillStyle = '#1d6a32'; c.beginPath(); c.arc(end[0], end[1], 0.9, 0, 6.2832); c.fill();
      } },
    /* Puffin — the pirate (redrawn 17 Nov 2026 with the care of Father
       Christmas: detail, shadows toward the bottom right, life as he runs).
       His hat is the pirate's hat as everyone knows it, seen from the
       front: wings swept up either side, the crown domed between his eyes,
       gold on its edge, skull and bones on the front, its base on the back
       of his head. The owner asked for it up on his head; a top-down
       tricorn moved there read as a black muzzle over his face. A red
       feather waves out from behind its right wing, a patch over his right
       eye on a strap across his brow, a gold hoop swings from his left ear.
       Over his shoulders a captain's cloak, navy, pleated, wider than he is
       at a scalloped hem braided in gold, the crimson lining showing at its
       edges and in the collar turned up round his head; the hem ripples as
       he runs and swings out behind him in a turn */
    pirate: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k, i, x;
        c.lineCap = 'round'; c.lineJoin = 'round';
        /* the cloak */
        capePaint(c, o, { nx: 7, ny: -14.6, scx: 16, scy: -15.4, sx: 18.6, sy: -8.4, sdx: 21.8, sdy: 6, hw: 20.6, hy: 20.5, sag: 6, pt: -13 },
          { cols: ['#36547f', '#1d3154', '#0d172c'], lining: '#7e1222', light: 'rgba(150,185,240,.13)', dark: 'rgba(2,6,18,.34)',
            far: 'rgba(2,6,18,.3)', near: 'rgba(170,200,250,.14)', braid: ['rgba(60,38,4,.55)', '#d9a83a', 'rgba(255,236,170,.5)'] });
        /* the collar, turned up round the back of his head: crimson inside,
           gold on its edge, a gold clasp at each end */
        var hy = A.hy;
        var collar = function (dx, dy, r) { c.beginPath(); c.arc(dx, hy + dy, r, 0.62, Math.PI - 0.62); };
        c.strokeStyle = SHD; c.lineWidth = 3.8; collar(1.2, 1.7, 16.4); c.stroke();
        c.strokeStyle = '#18294a'; c.lineWidth = 3.6; collar(0, 0, 16.4); c.stroke();
        c.strokeStyle = '#a81c2e'; c.lineWidth = 1.3; collar(0, 0, 15); c.stroke();
        c.strokeStyle = '#d9a83a'; c.lineWidth = 0.6; collar(0, 0, 18.1); c.stroke();
        [-1, 1].forEach(function (k) {
          var bx = k * Math.cos(0.62) * 16.4, by = hy + Math.sin(0.62) * 16.4;
          c.fillStyle = SHD; c.beginPath(); c.arc(bx + 0.9, by + 1.2, 1.8, 0, 6.2832); c.fill();
          var bgr = c.createRadialGradient(bx - 0.6, by - 0.6, 0.2, bx, by, 1.8); bgr.addColorStop(0, '#fff2b0'); bgr.addColorStop(1, '#a87818');
          c.fillStyle = bgr; c.beginPath(); c.arc(bx, by, 1.7, 0, 6.2832); c.fill();
        });
        /* the earring, a gold hoop swinging from his left ear */
        var sw = run ? Math.sin(g * 2) * 0.45 : 0.2;
        c.save(); c.translate(-13.4, -32.4); c.rotate(sw);
        c.strokeStyle = SHD; c.lineWidth = 1.3; c.beginPath(); c.arc(1.1, 3.6, 1.9, 0, 6.2832); c.stroke();
        c.strokeStyle = '#f0c43c'; c.lineWidth = 1.1; c.beginPath(); c.arc(0, 2, 1.9, 0, 6.2832); c.stroke();
        c.strokeStyle = 'rgba(255,255,230,.85)'; c.lineWidth = 0.5; c.beginPath(); c.arc(0, 2, 1.9, 3.5, 4.6); c.stroke();
        c.restore();
        /* the patch, its strap across his brow and down under the hat */
        var ex = A.es, ey = A.ey;
        var strap = function (dx, dy) { c.beginPath(); c.moveTo(-9.6 + dx, -37 + dy); c.quadraticCurveTo(0 + dx, -33.6 + dy, ex + dx, ey + dy); c.quadraticCurveTo(12 + dx, -24 + dy, 13.4 + dx, -20 + dy); };
        c.strokeStyle = SHD; c.lineWidth = 1.6; strap(1.2, 1.6); c.stroke();
        c.strokeStyle = '#15171d'; c.lineWidth = 1.2; strap(0, 0); c.stroke();
        c.fillStyle = SHD; c.beginPath(); c.ellipse(ex + 1.2, ey + 1.6, 4.6, 4.1, 0.35, 0, 6.2832); c.fill();
        var pg = c.createRadialGradient(ex - 1.4, ey - 1.5, 0.3, ex, ey, 4.6); pg.addColorStop(0, '#3a3d48'); pg.addColorStop(1, '#0e0f14');
        c.fillStyle = pg; c.beginPath(); c.ellipse(ex, ey, 4.5, 4, 0.35, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 0.45; c.setLineDash([0.8, 0.8]);
        c.beginPath(); c.ellipse(ex, ey, 3.5, 3, 0.35, 0, 6.2832); c.stroke(); c.setLineDash([]);
        c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(ex - 1.5, ey - 1.6, 1.4, 0.7, -0.5, 0, 6.2832); c.fill();
        /* the feather, its quill behind the hat's right wing, waving out */
        var fw = run ? Math.sin(g * 1.6) * 0.24 : 0;
        c.save(); c.translate(10.6, -20.6); c.rotate(-1.72 + fw);
        var feather = function (dx, dy) { c.beginPath(); c.moveTo(dx, dy); c.quadraticCurveTo(3.8 + dx, 6 + dy, 0.8 + dx, 14.5 + dy); c.quadraticCurveTo(-2.8 + dx, 6.5 + dy, dx, dy); c.closePath(); };
        c.fillStyle = SHD; c.save(); c.rotate(1.72 - fw); c.translate(1.2, 1.6); c.rotate(-1.72 + fw); feather(0, 0); c.restore(); c.fill();
        var fg = c.createLinearGradient(-2, 0, 3, 13); fg.addColorStop(0, '#a8141e'); fg.addColorStop(1, '#ff6a5a');
        c.fillStyle = fg; feather(0, 0); c.fill();
        c.strokeStyle = 'rgba(255,225,215,.75)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(0, 0.4); c.quadraticCurveTo(0.9, 7, 0.8, 14); c.stroke();
        c.strokeStyle = 'rgba(90,0,10,.45)'; c.lineWidth = 0.4;
        for (k = 1; k < 6; k++) { var fy = k * 2.3; c.beginPath(); c.moveTo(0.7, fy); c.lineTo(2.8 - k * 0.2, fy + 1.5); c.moveTo(0.5, fy); c.lineTo(-1.9 + k * 0.15, fy + 1.5); c.stroke(); }
        c.restore();
        /* the hat, sitting on his head seen from the front as a pirate's hat
           is known: wings swept up to a point either side, the crown domed
           in the middle between his eyes, gold along its edge, the skull and
           bones on the front; its base on the back of his head */
        var hat = function (dx, dy) {
          c.beginPath(); c.moveTo(-13.6 + dx, -14.6 + dy);
          c.quadraticCurveTo(-18.8 + dx, -18 + dy, -17.8 + dx, -25.4 + dy);
          c.quadraticCurveTo(-11 + dx, -20.4 + dy, -6.4 + dx, -21.2 + dy);
          c.bezierCurveTo(-5.2 + dx, -25.6 + dy, -2.6 + dx, -26.4 + dy, dx, -26.4 + dy);
          c.bezierCurveTo(2.6 + dx, -26.4 + dy, 5.2 + dx, -25.6 + dy, 6.4 + dx, -21.2 + dy);
          c.quadraticCurveTo(11 + dx, -20.4 + dy, 17.8 + dx, -25.4 + dy);
          c.quadraticCurveTo(18.8 + dx, -18 + dy, 13.6 + dx, -14.6 + dy);
          c.quadraticCurveTo(dx, -11.4 + dy, -13.6 + dx, -14.6 + dy); c.closePath();
        };
        var rim = function (dx, dy) {
          c.beginPath(); c.moveTo(-17.8 + dx, -25.4 + dy);
          c.quadraticCurveTo(-11 + dx, -20.4 + dy, -6.4 + dx, -21.2 + dy);
          c.bezierCurveTo(-5.2 + dx, -25.6 + dy, -2.6 + dx, -26.4 + dy, dx, -26.4 + dy);
          c.bezierCurveTo(2.6 + dx, -26.4 + dy, 5.2 + dx, -25.6 + dy, 6.4 + dx, -21.2 + dy);
          c.quadraticCurveTo(11 + dx, -20.4 + dy, 17.8 + dx, -25.4 + dy);
        };
        c.fillStyle = SHD; hat(1.5, 1.9); c.fill();
        var hg = c.createLinearGradient(-12, -26, 10, -12); hg.addColorStop(0, '#3c3f4a'); hg.addColorStop(0.5, '#1d1e25'); hg.addColorStop(1, '#09090c');
        c.fillStyle = hg; hat(0, 0); c.fill();
        c.save(); hat(0, 0); c.clip();
        /* the crown behind the brim, rounder and lit on the left */
        var cg = c.createRadialGradient(-2.4, -24.4, 0.5, 0, -21, 7.6); cg.addColorStop(0, 'rgba(150,156,175,.55)'); cg.addColorStop(1, 'rgba(150,156,175,0)');
        c.fillStyle = cg; c.beginPath(); c.ellipse(0, -21.6, 7, 5.6, 0, 0, 6.2832); c.fill();
        /* the brim's lower edge turning under, and the wings rounding away */
        c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(0, -11.6, 15, 3.6, 0, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(160,166,185,.16)'; c.beginPath(); c.ellipse(-13.4, -21.4, 3, 5.4, -0.5, 0, 6.2832); c.fill();
        c.restore();
        c.strokeStyle = 'rgba(70,46,6,.6)'; c.lineWidth = 1.9; rim(0.3, 0.5); c.stroke();
        c.strokeStyle = '#e0b440'; c.lineWidth = 1.15; rim(0, 0); c.stroke();
        c.strokeStyle = 'rgba(255,242,190,.6)'; c.lineWidth = 0.4; rim(-0.2, -0.35); c.stroke();
        /* the skull and bones */
        var sy = -19.4;
        c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.1;
        c.beginPath(); c.moveTo(-3.2 + 0.5, sy - 1.6 + 0.6); c.lineTo(3.2 + 0.5, sy + 2.8 + 0.6); c.moveTo(3.2 + 0.5, sy - 1.6 + 0.6); c.lineTo(-3.2 + 0.5, sy + 2.8 + 0.6); c.stroke();
        c.strokeStyle = '#f2f0e6'; c.lineWidth = 0.95;
        c.beginPath(); c.moveTo(-3.2, sy - 1.6); c.lineTo(3.2, sy + 2.8); c.moveTo(3.2, sy - 1.6); c.lineTo(-3.2, sy + 2.8); c.stroke();
        c.fillStyle = '#f2f0e6';
        [[-3.2, sy - 1.6], [3.2, sy - 1.6], [-3.2, sy + 2.8], [3.2, sy + 2.8]].forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], 0.65, 0, 6.2832); c.fill(); });
        c.beginPath(); c.arc(0, sy - 0.2, 2, 0, 6.2832); c.fill(); c.fillRect(-1.1, sy + 1.1, 2.2, 1.1);
        c.fillStyle = '#15171d'; c.beginPath(); c.arc(-0.75, sy - 0.3, 0.55, 0, 6.2832); c.arc(0.75, sy - 0.3, 0.55, 0, 6.2832); c.fill();
      } },
    /* Seal — the circus seal: a pleated white ruff round her neck, ringing
       her head from under it (the owner found the first one, a flat ring
       on her shoulders with her body showing through its middle, not on
       her neck), red-tipped; a red clown's nose; and on it the striped ball,
       shaded round, bouncing and spinning as she runs, its shadow falling
       further off the higher it goes */
    circus: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k;
        /* the ruff: round her neck, so it rings her head from under it —
           its inner edge hidden beneath her head (no gap of body between),
           widest behind, tucking under her cheeks in front; two tiers of
           pleats, red pompoms on the outer one, her head's shadow on it */
        var cyR = A.hy + 4, ri = A.hr - 5, ro = A.hr + 6.4, a0 = -0.32, a1 = Math.PI + 0.32, N = 16, st = (a1 - a0) / N;
        var Rout = function (a, tier) {
          var u = Math.min(1, Math.max(0, (a - a0) / (a1 - a0))), e = Math.pow(Math.sin(Math.PI * u), 0.55);
          var r = ri + (ro - ri) * e * (tier ? 0.66 : 1);
          if (run) r += Math.sin(g * 3 + a * 5 + tier) * 0.45 * e;
          return r;
        };
        var P = function (a, r, dx, dy) { return [Math.cos(a) * r + (dx || 0), cyR + Math.sin(a) * r + (dy || 0)]; };
        var ruff = function (dx, dy, tier) {
          var off = tier ? st / 2 : 0, p0 = P(a0, Rout(a0, tier), dx, dy);
          c.beginPath(); c.moveTo(p0[0], p0[1]);
          for (k = 0; k < N; k++) {
            var aa = a0 + off + k * st, ab = Math.min(a1, aa + st), am = (aa + ab) / 2;
            var q = P(am, Rout(am, tier) + 1.7, dx, dy), e2 = P(ab, Rout(ab, tier), dx, dy);
            c.quadraticCurveTo(q[0], q[1], e2[0], e2[1]);
          }
          c.arc(dx, cyR + dy, ri, a1, a0, true); c.closePath();
        };
        var pleats = function (tier) {
          var off = tier ? st / 2 : 0;
          for (k = 0; k < N - (tier ? 1 : 0); k++) {
            var aa = a0 + off + k * st, ab = aa + st, am = (aa + ab) / 2;
            var i0 = P(aa, ri), o0 = P(aa, Rout(aa, tier)), q = P(am, Rout(am, tier) + 1.7), o1 = P(ab, Rout(ab, tier)), i1 = P(ab, ri);
            c.fillStyle = tier ? (k % 2 ? '#ffffff' : '#f3eef9') : (k % 2 ? '#f7f5fb' : '#e6e1f0');
            c.beginPath(); c.moveTo(i0[0], i0[1]); c.lineTo(o0[0], o0[1]); c.quadraticCurveTo(q[0], q[1], o1[0], o1[1]); c.lineTo(i1[0], i1[1]); c.closePath(); c.fill();
            c.strokeStyle = 'rgba(90,86,130,.4)'; c.lineWidth = 0.5;
            c.beginPath(); c.moveTo(i1[0], i1[1]); c.lineTo(o1[0], o1[1]); c.stroke();
          }
        };
        c.save(); c.beginPath(); c.rect(-40, -70, 80, 130); c.ellipse(0, A.hy, A.hr - 1.2, A.hr - 0.6, 0, 0, 6.2832); c.clip('evenodd');
        c.fillStyle = SHD; ruff(1.4, 1.9, 0); c.fill();
        pleats(0);
        c.fillStyle = 'rgba(40,44,80,.22)'; ruff(0.8, 1.1, 1); c.fill();
        pleats(1);
        var rg = c.createLinearGradient(-12, cyR - 10, 12, cyR + 14); rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(1, 'rgba(60,66,110,.24)');
        c.fillStyle = rg; ruff(0, 0, 0); c.fill();
        c.fillStyle = '#e23a3a';
        for (k = 1; k < N; k += 2) {
          var ap = a0 + (k + 0.5) * st, pp = P(ap, Rout(ap, 0) + 1.1);
          c.beginPath(); c.arc(pp[0], pp[1], 1.05, 0, 6.2832); c.fill();
        }
        c.fillStyle = 'rgba(255,220,220,.8)';
        for (k = 1; k < N; k += 2) { var ap2 = a0 + (k + 0.5) * st, pq = P(ap2, Rout(ap2, 0) + 1.1); c.beginPath(); c.arc(pq[0] - 0.35, pq[1] - 0.35, 0.35, 0, 6.2832); c.fill(); }
        /* her head above it, its shadow falling on the pleats */
        ruff(0, 0, 0); c.clip();
        c.fillStyle = 'rgba(25,32,48,.32)'; c.beginPath(); c.ellipse(1.4, A.hy + 1.9, A.hr - 0.6, A.hr, 0, 0, 6.2832); c.fill();
        c.restore();
        /* the clown's nose */
        var ny = A.hy - A.hr + 1.8;
        c.fillStyle = SHD; c.beginPath(); c.arc(1.1, ny + 1.4, 2.5, 0, 6.2832); c.fill();
        var ng = c.createRadialGradient(-0.8, ny - 0.9, 0.3, 0, ny, 2.5); ng.addColorStop(0, '#ff8a80'); ng.addColorStop(0.6, '#e2262a'); ng.addColorStop(1, '#8a0e14');
        c.fillStyle = ng; c.beginPath(); c.arc(0, ny, 2.4, 0, 6.2832); c.fill();
        /* the ball */
        var hop = run ? Math.abs(Math.sin(g * 2)) * 3.4 : 0, spin = run ? g * 1.4 : 0.3, br = 7.6;
        var by = ny - 2.2 - br - hop;
        c.fillStyle = 'rgba(25,32,48,' + (0.3 - hop * 0.035).toFixed(3) + ')';
        c.beginPath(); c.ellipse(1.6 + hop * 0.7, by + 2.1 + hop * 1.1, br, br * 0.96, 0, 0, 6.2832); c.fill();
        var cols = ['#e23a3a', '#f4c62c', '#2f7fe0', '#ffffff', '#2fbf6e', '#f4c62c'];
        for (k = 0; k < 6; k++) { c.fillStyle = cols[k]; c.beginPath(); c.moveTo(0, by); c.arc(0, by, br, k / 6 * 6.2832 + spin, (k + 1) / 6 * 6.2832 + spin); c.closePath(); c.fill(); }
        var bs = c.createRadialGradient(-2.6, by - 2.8, 0.4, 0, by, br);
        bs.addColorStop(0, 'rgba(255,255,255,.55)'); bs.addColorStop(0.45, 'rgba(255,255,255,0)'); bs.addColorStop(1, 'rgba(20,30,60,.38)');
        c.fillStyle = bs; c.beginPath(); c.arc(0, by, br, 0, 6.2832); c.fill();
        c.fillStyle = '#f6f6f2'; c.beginPath(); c.arc(0, by, 1.4, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 0.7; c.beginPath(); c.arc(0, by, br, 0, 6.2832); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-3, by - 3.4, 2, 1, -0.6, 0, 6.2832); c.fill();
      } },
    /* Pika — the little explorer (18 Dec 2026; one golden fish, the one the
       tutorial teaches, the first skin a new player puts on). Redrawn the
       same day at the owner's word: the rucksack did not look fastened to
       him and the goggles sat on his ears; then, from above, the goggles
       did not look fixed to his head; then "check the goggles from
       scratch". So:
       - the rucksack sits close on his back, a dark seam where it presses
         into his fur, its padded shoulder straps going over his shoulders
         and round them out of sight, their webbing coming back along his
         flanks into its sides, a hip belt round his middle; a stitched top flap with
         two buckled straps, side pockets (the pennant's stick in the left,
         a rolled map in the right), the blue sleeping mat rolled across its
         top with ridged foam and two ties, a tin mug on a carabiner
         swinging at the belt;
       - the ski goggles, at last (the owner, 18 Dec 2026, after the
         strap had gone over his crown and then under his chin): over his
         eyes, in their place, bigger, and no strap at all; wide, wrapped
         round the front of his head, their ends back under his ears.
       The parts that never change shape are pictures made once (wornPic:
       the pack with its straps; the goggles), the
       pennant and the mug, which move, are painted each frame. Everything
       bounds with him (the stretch of bodyPika) and throws its shadow to
       the bottom right like everything on the hill. */
    explorer: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, b = pikaBound(o);
        c.save(); c.scale(1 - 0.03 * b, 1 + 0.06 * b);
        c.lineCap = 'round'; c.lineJoin = 'round';
        var RED = '#d8412c', RED_D = '#8c2418', RED_L = '#f2705a', WEB = '#6a1e14', BUCK = '#e3c25a';
        /* the pennant, its stick in the left pocket, leaning back, the flag
           streaming behind with a white mountain on it */
        var fl = run ? Math.sin(g * 6) : 0.3;
        c.strokeStyle = SHD; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-9 + 1, 2 + 1.4); c.lineTo(-11.4 + 1, 17 + 1.4); c.stroke();
        c.strokeStyle = '#7a5530'; c.lineWidth = 0.95; c.beginPath(); c.moveTo(-9, 2); c.lineTo(-11.4, 17); c.stroke();
        var flag = function (dx, dy) {
          c.beginPath(); c.moveTo(-10.5 + dx, 11 + dy);
          c.quadraticCurveTo(-14.2 - fl * 0.8 + dx, 13.8 + dy, -17.6 - fl * 1.6 + dx, 17.8 + dy);
          c.quadraticCurveTo(-14.4 + fl * 0.6 + dx, 16.6 + dy, -11.2 + dx, 15.6 + dy); c.closePath();
        };
        c.fillStyle = SHD; flag(1, 1.4); c.fill();
        var fg = c.createLinearGradient(-10.5, 11, -17.6, 17.8); fg.addColorStop(0, '#ffe066'); fg.addColorStop(1, '#f0a818');
        c.fillStyle = fg; flag(0, 0); c.fill();
        c.strokeStyle = 'rgba(150,100,10,.55)'; c.lineWidth = 0.35; flag(0, 0); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.45; c.beginPath();
        c.moveTo(-11.6, 14.6); c.lineTo(-12.6, 13.4); c.lineTo(-13.4, 14.4); c.lineTo(-14.2, 13.6); c.lineTo(-15, 15.2); c.stroke();
        wornPic(c, 'explorerPack', 0, 0.4, 14, function (c) {
          /* The shoulder straps, made to go round his shoulders (the owner,
             18 Dec 2026: they stood up off them like handles). Each leaves
             the pack's top under the mat and lies along the top of his
             shoulder, out to the side behind his ear (his ears come down
             over his shoulders: a strap run forward lay on them), padded and
             widest there, with stitched edges and two seams across, and
             turns down round it, darker as it turns away, out of sight at
             the edge of his body (cut at his outline, built from the same
             lumps as bodyPika, and round his ears, which stand over it). Lower down its webbing comes
             back from under his arm along his flank, through a ladder lock,
             into the pack's side. */
          var cubic = function (P, t) {
            var u = 1 - t;
            return [u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0],
                    u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1]];
          };
          var bandOf = function (P, hwAt, n) {                    // two edges of a band of varying width along a curve
            var L = [], R = [], q, a, b2, dx, dy, d;
            for (var i = 0; i <= n; i++) {
              q = cubic(P, i / n); a = cubic(P, Math.max(0, i / n - 0.01)); b2 = cubic(P, Math.min(1, i / n + 0.01));
              dx = b2[0] - a[0]; dy = b2[1] - a[1]; d = Math.sqrt(dx * dx + dy * dy) || 1;
              var hw = hwAt(i / n);
              L.push([q[0] + dy / d * hw, q[1] - dx / d * hw]); R.push([q[0] - dy / d * hw, q[1] + dx / d * hw]);
            }
            return { L: L, R: R, n: n };
          };
          var fillBand = function (B, ox, oy) {
            c.beginPath(); c.moveTo(B.L[0][0] + ox, B.L[0][1] + oy);
            for (var i = 1; i <= B.n; i++) c.lineTo(B.L[i][0] + ox, B.L[i][1] + oy);
            for (i = B.n; i >= 0; i--) c.lineTo(B.R[i][0] + ox, B.R[i][1] + oy);
            c.closePath();
          };
          var edgeOf = function (B, f) {                           // a line along the band, f 0 at one edge, 1 at the other
            c.beginPath();
            for (var i = 0; i <= B.n; i++) { var x = B.L[i][0] * (1 - f) + B.R[i][0] * f, y = B.L[i][1] * (1 - f) + B.R[i][1] * f; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
          };
          var across = function (B, i) { c.beginPath(); c.moveTo(B.L[i][0], B.L[i][1]); c.lineTo(B.R[i][0], B.R[i][1]); };
          c.save();
          c.beginPath();                                           // his outline: the straps go out of sight past it
          lump(c, 0, 5.5, 13, 11, 0); lump(c, 0, -2, 12.8, 11.6, 0); lump(c, 0, -9.5, 11, 8.6, 0); lump(c, 0, -15.5, 9.4, 7.8, 0);
          c.clip();
          c.beginPath(); c.rect(-20, -34, 40, 60);                 // and under his ears, which come down over his shoulders
          [-1, 1].forEach(function (k) { var a0 = k * 0.42; c.moveTo(k * 10 + 4.8 * Math.cos(a0), -13 + 4.8 * Math.sin(a0)); c.ellipse(k * 10, -13, 4.8, 6.2, a0, 0, 6.2832); });
          c.clip('evenodd');
          [-1, 1].forEach(function (k) {
            /* the webbing back from under his arm, along his flank, into the pack's side */
            var W = bandOf([[k * 13.4, -3.6], [k * 11.4, -1.2], [k * 9.6, 1.6], [k * 7.4, 3.6]], function () { return 0.55; }, 10);
            c.fillStyle = SHD; fillBand(W, 0.4, 0.6); c.fill();
            c.fillStyle = '#2e3442'; fillBand(W, 0, 0); c.fill();
            c.strokeStyle = 'rgba(200,210,230,.35)'; c.lineWidth = 0.22; edgeOf(W, 0.2); c.stroke();
            var lk = cubic([[k * 13.4, -3.6], [k * 11.4, -1.2], [k * 9.6, 1.6], [k * 7.4, 3.6]], 0.5);   // the ladder lock
            c.save(); c.translate(lk[0], lk[1]); c.rotate(k * 0.95);
            c.fillStyle = SHD; c.fillRect(-0.9 + 0.3, -0.75 + 0.4, 1.8, 1.5);
            c.fillStyle = '#1c2029'; c.fillRect(-0.9, -0.75, 1.8, 1.5);
            c.fillStyle = 'rgba(200,210,230,.45)'; c.fillRect(-0.9, -0.75, 1.8, 0.3); c.fillRect(-0.9, -0.05, 1.8, 0.2);
            c.restore();
            /* the padded strap over his shoulder */
            var P = [[k * 4.6, -4.2], [k * 7, -7.2], [k * 10.4, -7.8], [k * 13.2, -5.6]];
            var B = bandOf(P, function (t) { return 1.05 + 0.35 * Math.sin(Math.min(1, t * 1.4) * Math.PI / 2) - 0.12 * t; }, 22);
            c.fillStyle = 'rgba(40,26,16,.34)'; fillBand(B, 0.5, 0.8); c.fill();            // its shadow, pressed into his fur
            var a0 = cubic(P, 0.5), a1 = cubic(P, 1);
            var sg = c.createLinearGradient(a0[0], a0[1], a1[0], a1[1]);                  // lit on top, darker as it turns down
            sg.addColorStop(0, RED_L); sg.addColorStop(0.5, RED); sg.addColorStop(1, '#6e1c10');
            c.fillStyle = sg; fillBand(B, 0, 0); c.fill();
            var s0 = cubic(P, 0), s1 = cubic(P, 0.45);
            var lg2 = c.createLinearGradient(s0[0], s0[1], s1[0], s1[1]);                 // and in the pack's shade where it leaves it
            lg2.addColorStop(0, 'rgba(60,12,6,.45)'); lg2.addColorStop(1, 'rgba(60,12,6,0)');
            c.fillStyle = lg2; fillBand(B, 0, 0); c.fill();
            c.strokeStyle = WEB; c.lineWidth = 0.35; fillBand(B, 0, 0); c.stroke();
            c.save(); c.setLineDash([0.55, 0.5]); c.strokeStyle = 'rgba(255,215,195,.6)'; c.lineWidth = 0.22;
            edgeOf(B, 0.16); c.stroke(); edgeOf(B, 0.84); c.stroke(); c.restore();             // the stitching down both edges
            c.strokeStyle = 'rgba(80,16,8,.5)'; c.lineWidth = 0.3; across(B, 9); c.stroke(); across(B, 14); c.stroke();   // the padding's seams
            c.strokeStyle = 'rgba(255,225,210,.5)'; c.lineWidth = 0.3; edgeOf(B, k > 0 ? 0.3 : 0.7); c.stroke();          // the light along its top
          });
          c.restore();
          /* the hip belt round his middle, from the pack's lower sides out
             to his flanks and under */
          [-1, 1].forEach(function (k) {
            var belt = function (dx, dy) { c.beginPath(); c.moveTo(k * 7.4 + dx, 6.6 + dy); c.quadraticCurveTo(k * 10.6 + dx, 7.4 + dy, k * 12.9 + dx, 5.4 + dy); };
            c.strokeStyle = SHD; c.lineWidth = 2; belt(0.6, 0.9); c.stroke();
            c.strokeStyle = '#2e3442'; c.lineWidth = 1.7; belt(0, 0); c.stroke();
            c.strokeStyle = 'rgba(200,210,230,.35)'; c.lineWidth = 0.3; belt(0, -0.5); c.stroke();
          });
          /* the side pockets, the map in the right one */
          [-1, 1].forEach(function (k) {
            var pk = function (dx, dy) { c.beginPath(); c.moveTo(k * 7.2 + dx, -0.6 + dy); c.quadraticCurveTo(k * 10 + dx, -0.2 + dy, k * 9.8 + dx, 3.4 + dy); c.quadraticCurveTo(k * 9.6 + dx, 6.2 + dy, k * 7.2 + dx, 6 + dy); c.closePath(); };
            c.fillStyle = SHD; pk(0.6, 0.9); c.fill();
            c.fillStyle = k > 0 ? RED_D : '#a9301f'; pk(0, 0); c.fill();
            c.strokeStyle = 'rgba(60,14,8,.6)'; c.lineWidth = 0.4; pk(0, 0); c.stroke();
            c.strokeStyle = 'rgba(255,200,180,.35)'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(k * 7.6, 0); c.quadraticCurveTo(k * 9.4, 0.4, k * 9.3, 2.4); c.stroke();
          });
          c.save(); c.translate(9.2, -0.4); c.rotate(-0.5);
          c.fillStyle = SHD; c.fillRect(-0.9, -3.8, 2.4, 4.6);
          var mp = c.createLinearGradient(-1.2, 0, 1.2, 0); mp.addColorStop(0, '#fff6dc'); mp.addColorStop(1, '#cdbb8c');
          c.fillStyle = mp; c.fillRect(-1.2, -4.4, 2.4, 4.6);
          c.fillStyle = '#efe2bc'; c.beginPath(); c.ellipse(0, -4.4, 1.2, 0.5, 0, 0, 6.2832); c.fill();
          c.strokeStyle = 'rgba(200,50,40,.8)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(-0.9, -3.2); c.lineTo(-0.2, -2.2); c.lineTo(0.4, -3); c.lineTo(1, -1.6); c.stroke();
          c.restore();
          /* the pack itself: close on his back, as round as he is under
             it, a soft dark seam where it presses into his fur */
          var pack = function (dx, dy) {
            c.beginPath(); c.moveTo(-6.2 + dx, -5 + dy); c.quadraticCurveTo(0 + dx, -6.6 + dy, 6.2 + dx, -5 + dy);
            c.bezierCurveTo(8.4 + dx, -1.6 + dy, 8.6 + dx, 5.6 + dy, 6.8 + dx, 9.4 + dy); c.quadraticCurveTo(0 + dx, 11.6 + dy, -6.8 + dx, 9.4 + dy);
            c.bezierCurveTo(-8.6 + dx, 5.6 + dy, -8.4 + dx, -1.6 + dy, -6.2 + dx, -5 + dy); c.closePath();
          };
          c.fillStyle = 'rgba(40,26,16,.32)'; c.save(); c.scale(1.08, 1.05); pack(0, 0.3); c.fill(); c.restore();
          c.fillStyle = SHD; pack(0.7, 1); c.fill();
          var pg = c.createRadialGradient(-2.4, -0.6, 1, 0, 2.4, 10);
          pg.addColorStop(0, RED_L); pg.addColorStop(0.55, RED); pg.addColorStop(1, RED_D);
          c.fillStyle = pg; pack(0, 0); c.fill();
          c.strokeStyle = 'rgba(80,18,10,.75)'; c.lineWidth = 0.6; pack(0, 0); c.stroke();
          /* its stitched seam round the edge */
          c.save(); c.setLineDash([0.7, 0.7]); c.strokeStyle = 'rgba(255,210,190,.5)'; c.lineWidth = 0.3;
          c.translate(0, 2.2); c.scale(0.86, 0.86); c.translate(0, -2.2); pack(0, 0); c.stroke(); c.restore();
          /* the top flap, its stitching and its two straps with buckles */
          var flap = function (dx, dy) { c.beginPath(); c.moveTo(-6.6 + dx, -4.4 + dy); c.quadraticCurveTo(0 + dx, -6 + dy, 6.6 + dx, -4.4 + dy); c.quadraticCurveTo(7.2 + dx, 0.6 + dy, 5.6 + dx, 2.6 + dy); c.quadraticCurveTo(0 + dx, 4.4 + dy, -5.6 + dx, 2.6 + dy); c.quadraticCurveTo(-7.2 + dx, 0.6 + dy, -6.6 + dx, -4.4 + dy); c.closePath(); };
          c.fillStyle = 'rgba(60,12,6,.35)'; flap(0.3, 0.7); c.fill();
          var fgr = c.createLinearGradient(0, -5.6, 0, 3.6); fgr.addColorStop(0, '#e2523a'); fgr.addColorStop(1, '#a92c1c');
          c.fillStyle = fgr; flap(0, 0); c.fill();
          c.save(); c.setLineDash([0.6, 0.6]); c.strokeStyle = 'rgba(255,220,200,.55)'; c.lineWidth = 0.28;
          c.beginPath(); c.moveTo(-5.4, 1.6); c.quadraticCurveTo(0, 3.2, 5.4, 1.6); c.stroke(); c.restore();
          [-1, 1].forEach(function (k) {
            c.fillStyle = WEB; c.fillRect(k * 3 - 0.6, -4.8, 1.2, 9.4);
            c.fillStyle = 'rgba(255,190,170,.3)'; c.fillRect(k * 3 - 0.6, -4.8, 0.3, 9.4);
            c.fillStyle = 'rgba(25,32,48,.35)'; c.fillRect(k * 3 - 0.9 + 0.4, 3 + 0.5, 1.8, 1.4);
            c.fillStyle = BUCK; c.fillRect(k * 3 - 0.9, 3, 1.8, 1.4);
            c.fillStyle = '#8a6a1c'; c.fillRect(k * 3 - 0.4, 3.3, 0.8, 0.8);
          });
          /* the sleeping mat rolled across the top: ridged foam, two ties */
          c.fillStyle = SHD; c.beginPath(); c.ellipse(0.8, -5.4 + 1.2, 9, 2.3, 0, 0, 6.2832); c.fill();
          var mat = function () { c.beginPath(); c.moveTo(-8, -7.6); c.lineTo(8, -7.6); c.quadraticCurveTo(9.5, -5.5, 8, -3.4); c.lineTo(-8, -3.4); c.quadraticCurveTo(-9.5, -5.5, -8, -7.6); c.closePath(); };
          var mg = c.createLinearGradient(0, -7.6, 0, -3.4); mg.addColorStop(0, '#8cc8ff'); mg.addColorStop(0.45, '#2f7fd0'); mg.addColorStop(1, '#1a4f8c');
          c.fillStyle = mg; mat(); c.fill();
          c.strokeStyle = 'rgba(10,30,70,.55)'; c.lineWidth = 0.45; mat(); c.stroke();
          c.strokeStyle = 'rgba(15,45,95,.45)'; c.lineWidth = 0.3; c.beginPath();
          for (var rx2 = -6.6; rx2 <= 6.8; rx2 += 1.1) { c.moveTo(rx2, -7.3); c.lineTo(rx2, -3.7); }
          c.stroke();
          c.strokeStyle = 'rgba(200,230,255,.6)'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(-7.6, -6.9); c.lineTo(7.6, -6.9); c.stroke();
          [-8, 8].forEach(function (x0) {
            c.strokeStyle = 'rgba(15,45,95,.7)'; c.lineWidth = 0.35; c.beginPath();
            c.ellipse(x0 + (x0 > 0 ? 0.5 : -0.5), -5.5, 0.9, 1.8, 0, 0, 6.2832); c.stroke();
            c.beginPath(); c.ellipse(x0 + (x0 > 0 ? 0.5 : -0.5), -5.5, 0.4, 0.9, 0, 0, 6.2832); c.stroke();
          });
          c.fillStyle = WEB; c.fillRect(-4.6, -8, 1, 5); c.fillRect(3.6, -8, 1, 5);
        });
        /* the tin mug on its carabiner, at the belt on his right, swinging */
        var sw = run ? Math.sin(g * 2 + 0.8) * 0.5 : 0.1;
        c.save(); c.translate(10.4, 7.2); c.rotate(sw);
        c.strokeStyle = '#9aa3b2'; c.lineWidth = 0.55; c.beginPath(); c.ellipse(0, 1.3, 0.75, 1.3, 0, 0, 6.2832); c.stroke();
        c.fillStyle = SHD; c.beginPath(); c.arc(0.7, 4.6, 2.1, 0, 6.2832); c.fill();
        var tg = c.createRadialGradient(-0.6, 3.2, 0.2, 0, 3.8, 2.2); tg.addColorStop(0, '#f2f5f9'); tg.addColorStop(0.6, '#b8c0cc'); tg.addColorStop(1, '#6c7584');
        c.fillStyle = tg; c.beginPath(); c.arc(0, 3.8, 2, 0, 6.2832); c.fill();
        c.fillStyle = '#4a5260'; c.beginPath(); c.arc(0, 3.8, 1.35, 0, 6.2832); c.fill();
        c.strokeStyle = '#8a93a2'; c.lineWidth = 0.5; c.beginPath(); c.arc(2.1, 3.8, 0.8, -1.4, 1.4); c.stroke();
        c.restore();
        wornPic(c, 'explorerGoggles', 0, -18.3, 11.5, function (c) {
          /* ski goggles over his eyes, wrapped round the front of his head:
             a band along a curve through both eyes and over the top of his
             snout, wider at the lenses, narrower at the bridge; one wide
             mirrored lens in a thick frame, a foam rim and a contact
             shadow. No strap (the owner). Their ends go back under his
             ears, which stand over them (cut round the ears, an even-odd
             clip); his whiskers are drawn again where they cross them. */
          var n = 28, L = [], R = [], LL = [], LR = [], i, t, u, x, y, dx, dy, d, hw;
          var A = [-8.8, -16.2], B = [0, -21.8], D = [8.8, -16.2];
          for (i = 0; i <= n; i++) {
            t = i / n; u = 1 - t;
            x = u * u * A[0] + 2 * u * t * B[0] + t * t * D[0]; y = u * u * A[1] + 2 * u * t * B[1] + t * t * D[1];
            dx = 2 * u * (B[0] - A[0]) + 2 * t * (D[0] - B[0]); dy = 2 * u * (B[1] - A[1]) + 2 * t * (D[1] - B[1]);
            d = Math.sqrt(dx * dx + dy * dy) || 1;
            hw = 2.75 - 0.85 * Math.exp(-Math.pow((t - 0.5) / 0.12, 2));
            L.push([x + dy / d * hw, y - dx / d * hw]); R.push([x - dy / d * hw, y + dx / d * hw]);
            var hl = hw - 0.72;
            LL.push([x + dy / d * hl, y - dx / d * hl]); LR.push([x - dy / d * hl, y + dx / d * hl]);
          }
          var band = function (P, Q, ox, oy, a, b) {
            c.beginPath(); c.moveTo(P[a][0] + ox, P[a][1] + oy);
            for (i = a + 1; i <= b; i++) c.lineTo(P[i][0] + ox, P[i][1] + oy);
            for (i = b; i >= a; i--) c.lineTo(Q[i][0] + ox, Q[i][1] + oy);
            c.closePath();
          };
          var along = function (P, Q, f, a, b) {
            c.beginPath();
            for (i = a; i <= b; i++) { var mx = P[i][0] * (1 - f) + Q[i][0] * f, my = P[i][1] * (1 - f) + Q[i][1] * f; if (i > a) c.lineTo(mx, my); else c.moveTo(mx, my); }
          };
          c.save();
          c.beginPath(); c.rect(-20, -34, 40, 40);
          [-1, 1].forEach(function (k) { var a0 = k * 0.42; c.moveTo(k * 10 + 4.8 * Math.cos(a0), -13 + 4.8 * Math.sin(a0)); c.ellipse(k * 10, -13, 4.8, 6.2, a0, 0, 6.2832); });
          c.clip('evenodd');
          c.fillStyle = 'rgba(40,26,16,.42)'; band(L, R, 0.3, 0.55, 0, n); c.fill();         // the contact shadow, close under
          c.fillStyle = '#3a3f4c'; band(L, R, 0, 0.25, 0, n); c.fill();                      // the foam rim on the fur
          var fr = c.createLinearGradient(0, -22, 0, -14); fr.addColorStop(0, '#5a6274'); fr.addColorStop(1, '#14171f');
          c.fillStyle = fr; band(L, R, 0, 0, 0, n); c.fill();                                 // the frame
          var lg = c.createLinearGradient(-9, -20, 9, -15);
          lg.addColorStop(0, '#ffe08a'); lg.addColorStop(0.35, '#ff7a3c'); lg.addColorStop(0.7, '#c2477a'); lg.addColorStop(1, '#5a3ca8');
          c.fillStyle = lg; band(LL, LR, 0, 0, 1, n - 1); c.fill();                           // the mirrored lens
          c.save(); band(LL, LR, 0, 0, 1, n - 1); c.clip();
          c.strokeStyle = 'rgba(255,255,255,.72)'; c.lineWidth = 0.75; along(LL, LR, 0.28, 3, 12); c.stroke();   // the sky in it
          c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 0.4; along(LL, LR, 0.55, 5, 10); c.stroke();
          c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(LL[21][0] * 0.6 + LR[21][0] * 0.4, LL[21][1] * 0.6 + LR[21][1] * 0.4, 0.8, 0.35, 0.5, 0, 6.2832); c.fill();
          c.restore();
          var m = n / 2;                                                                     // the bridge on his snout: a slim bar of the frame
          c.strokeStyle = '#1c2029'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(LL[m][0], LL[m][1]); c.lineTo(LR[m][0], LR[m][1]); c.stroke();
          /* his whiskers over them, drawn again only where they lie */
          c.save(); band(L, R, 0, 0, 0, n); c.clip();
          c.strokeStyle = S.whisker || 'rgba(34,24,16,.7)'; c.lineWidth = 0.55; c.lineCap = 'round';
          c.beginPath();
          [-1, 1].forEach(function (k) {
            c.moveTo(k * 2.6, -23); c.quadraticCurveTo(k * 8, -25.8, k * 13.4, -27);
            c.moveTo(k * 2.8, -22); c.quadraticCurveTo(k * 8.4, -22.6, k * 14, -21.8);
            c.moveTo(k * 2.6, -21.2); c.quadraticCurveTo(k * 7.6, -19.8, k * 12.4, -17.6);
          });
          c.stroke(); c.restore();
          c.restore();
        });
        c.restore();
      }
    },
    /* Lemming — the miner: a yellow hard hat pushed back on his head, a
       lamp on its front whose beam lights the snow ahead (it flickers and
       sways as he runs), a pickaxe slung across his back on a leather
       strap, a bundle of dynamite tucked under the strap on his left with
       its fuse spitting sparks (asked for by the owner, 18 Nov 2026), and
       smudges of coal dust in his fur */
    miner: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0;
        c.save(); c.rotate(lemWobble(o) * 0.06);      // rocking with his body, as bodyLemming does
        [[-5, 3, 3.6], [4.4, 10, 2.8], [-2, -7, 2.4], [6, -2, 2]].forEach(function (b) {
          var sg = c.createRadialGradient(b[0], b[1], 0.2, b[0], b[1], b[2]);
          sg.addColorStop(0, 'rgba(30,24,20,.42)'); sg.addColorStop(1, 'rgba(30,24,20,0)');
          c.fillStyle = sg; c.beginPath(); c.arc(b[0], b[1], b[2], 0, 6.2832); c.fill();
        });
        /* the pickaxe and its strap */
        var bob = run ? Math.sin(g * 2) * 0.6 : 0;
        c.save(); c.translate(0, bob); c.lineCap = 'round';
        c.strokeStyle = SHD; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-6.5 + 1.2, 13 + 1.6); c.lineTo(5.5 + 1.2, -3 + 1.6); c.stroke();
        c.strokeStyle = '#8a5a2c'; c.lineWidth = 1.9; c.beginPath(); c.moveTo(-6.5, 13); c.lineTo(5.5, -3); c.stroke();
        c.strokeStyle = '#c8955c'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-6.9, 12.4); c.lineTo(5, -3.4); c.stroke();
        var pick = function (dx, dy) { c.beginPath(); c.moveTo(1 + dx, -6.5 + dy); c.quadraticCurveTo(6.6 + dx, -4.4 + dy, 10.2 + dx, 0.6 + dy); };
        c.lineWidth = 2.2; c.strokeStyle = SHD; pick(1.2, 1.6); c.stroke();
        c.strokeStyle = '#555a64'; pick(0, 0); c.stroke();
        c.strokeStyle = '#b8bec8'; c.lineWidth = 0.6; pick(-0.4, -0.5); c.stroke();
        /* the dynamite: three red sticks bound with twine, tucked under the
           strap on his left, swinging a little as he runs; the fuse curls
           up from the middle one, its spark spitting */
        c.save(); c.translate(-6.4, -1.2); c.rotate(0.24 + (run ? Math.sin(g * 2 + 0.6) * 0.1 : 0)); c.scale(1.15, 1.15);
        var stick = function (x0, dx, dy) { c.beginPath(); c.moveTo(x0 - 1.2 + dx, 0.6 + dy); c.quadraticCurveTo(x0 + dx, -0.5 + dy, x0 + 1.2 + dx, 0.6 + dy); c.lineTo(x0 + 1.2 + dx, 9.2 + dy); c.quadraticCurveTo(x0 + dx, 10.3 + dy, x0 - 1.2 + dx, 9.2 + dy); c.closePath(); };
        var SX = [-2.5, 0, 2.5];
        c.fillStyle = SHD; SX.forEach(function (x0) { stick(x0, 1.2, 1.6); c.fill(); });
        SX.forEach(function (x0, i) {
          var dg = c.createLinearGradient(x0 - 1.2, 0, x0 + 1.2, 0);
          dg.addColorStop(0, '#ff7a64'); dg.addColorStop(0.45, '#d8302c'); dg.addColorStop(1, '#7c1212');
          c.fillStyle = dg; stick(x0, 0, i === 1 ? -0.7 : 0); c.fill();
          c.fillStyle = 'rgba(60,0,0,.35)'; c.fillRect(x0 - 1.2, (i === 1 ? -0.7 : 0) + 6.4, 2.4, 0.5);
          c.fillStyle = '#f0dcb4'; c.beginPath(); c.ellipse(x0, (i === 1 ? -0.7 : 0) + 0.25, 1.1, 0.5, 0, 0, 6.2832); c.fill();
        });
        c.strokeStyle = SHD; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-3.7 + 0.6, 2.6 + 0.8); c.lineTo(3.7 + 0.6, 2.6 + 0.8); c.moveTo(-3.7 + 0.6, 7.4 + 0.8); c.lineTo(3.7 + 0.6, 7.4 + 0.8); c.stroke();
        c.strokeStyle = '#8a6434'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-3.8, 2.6); c.lineTo(3.8, 2.6); c.moveTo(-3.8, 7.4); c.lineTo(3.8, 7.4); c.stroke();
        c.strokeStyle = 'rgba(255,230,180,.5)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(-3.6, 2.4); c.lineTo(3.6, 2.4); c.stroke();
        /* the fuse and its spark */
        var fe = [-2.6, -4.6];
        c.strokeStyle = SHD; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0.6, -0.1); c.quadraticCurveTo(1.6, -3.2, fe[0] + 1, fe[1] + 1.4); c.stroke();
        c.strokeStyle = '#3a3230'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(0, -0.7); c.quadraticCurveTo(1, -3.8, fe[0], fe[1]); c.stroke();
        var sp = run ? 0.75 + 0.25 * Math.sin(g * 11) : 0.85;
        var sgl = c.createRadialGradient(fe[0], fe[1], 0.2, fe[0], fe[1], 4 * sp);
        sgl.addColorStop(0, 'rgba(255,230,140,.85)'); sgl.addColorStop(1, 'rgba(255,150,40,0)');
        c.fillStyle = sgl; c.beginPath(); c.arc(fe[0], fe[1], 4 * sp, 0, 6.2832); c.fill();
        c.strokeStyle = '#ffb22a'; c.lineWidth = 0.45;
        c.beginPath();
        for (var sk = 0; sk < 7; sk++) {
          var sa = sk / 7 * 6.2832 + (run ? g * 3 : 0.4), sl = run ? 1.3 + 1.1 * Math.abs(Math.sin(g * 9 + sk * 1.7)) : 1.5 + (sk % 2) * 0.6;
          c.moveTo(fe[0] + Math.cos(sa) * 0.6, fe[1] + Math.sin(sa) * 0.6); c.lineTo(fe[0] + Math.cos(sa) * sl, fe[1] + Math.sin(sa) * sl);
        }
        c.stroke();
        c.fillStyle = '#fff8d0'; c.beginPath(); c.arc(fe[0], fe[1], 0.7, 0, 6.2832); c.fill();
        c.restore();
        c.strokeStyle = SHD; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-9.5 + 1, 3 + 1.4); c.quadraticCurveTo(0 + 1, 6.4 + 1.4, 9.5 + 1, 3.6 + 1.4); c.stroke();
        c.strokeStyle = '#6a4220'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-9.5, 3); c.quadraticCurveTo(0, 6.4, 9.5, 3.6); c.stroke();
        c.fillStyle = '#c9a040'; c.fillRect(-1.1, 4, 2.2, 1.6);
        c.restore();
        /* the beam, under the hat */
        var hy = -14.6, sway = run ? Math.sin(g) * 0.06 : 0, fl = run ? 0.06 * Math.sin(g * 7) : 0;
        c.save(); c.translate(0, hy - 6.6); c.rotate(sway);
        var lg = c.createLinearGradient(0, 0, 0, -38);
        lg.addColorStop(0, 'rgba(255,240,170,' + (0.55 + fl).toFixed(3) + ')'); lg.addColorStop(1, 'rgba(255,240,170,0)');
        c.fillStyle = lg; c.beginPath(); c.moveTo(-2.2, 0); c.lineTo(-12, -38); c.lineTo(12, -38); c.lineTo(2.2, 0); c.closePath(); c.fill();
        c.restore();
        /* the hard hat */
        c.fillStyle = SHD; c.beginPath(); c.ellipse(1.3, hy + 1.8, 7.8, 6.6, 0, 0, 6.2832); c.fill();
        c.fillStyle = '#c99a12'; c.beginPath(); c.ellipse(0, hy, 7.6, 6.4, 0, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(255,240,150,.45)'; c.beginPath(); c.ellipse(-1.2, hy - 1.2, 7, 5.6, 0, 3.4, 5.4); c.fill();
        var hg = c.createRadialGradient(-1.8, hy - 2.2, 0.4, 0, hy, 5.6); hg.addColorStop(0, '#fff4b0'); hg.addColorStop(0.55, '#f2c21c'); hg.addColorStop(1, '#b8860c');
        c.fillStyle = hg; c.beginPath(); c.arc(0, hy + 0.3, 5.3, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(150,110,10,.6)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(0.5, hy - 5); c.lineTo(0.5, hy + 5.5); c.stroke();
        c.strokeStyle = 'rgba(255,250,210,.8)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-0.5, hy - 4.8); c.lineTo(-0.5, hy + 5); c.stroke();
        /* the lamp on its front */
        c.fillStyle = SHD; c.fillRect(-2.2, hy - 6.6, 5.6, 3.2);
        c.fillStyle = '#3e4048'; c.fillRect(-2.6, hy - 7.4, 5.2, 3);
        var lgl = c.createRadialGradient(0, hy - 6.4, 0.2, 0, hy - 6.4, 3.4); lgl.addColorStop(0, 'rgba(255,250,210,.9)'); lgl.addColorStop(1, 'rgba(255,250,210,0)');
        c.fillStyle = lgl; c.beginPath(); c.arc(0, hy - 6.4, 3.4, 0, 6.2832); c.fill();
        c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(0, hy - 6.6, 1.5, 0, 6.2832); c.fill();
        c.restore();
      } },
    /* Musk ox — the viking: a red cloak from his shoulders, its hem
       rippling as he runs, a collar of fur across them, a round painted
       shield of planks slung on his back with an iron rim, rivets and
       boss, two bearded axes crossed over it and strapped where they cross
       (asked for by the owner, 18 Nov 2026), and a steel helmet with a
       bronze crest up on his head over the boss, his own horns coming out
       through it, each through a hole with a bronze sleeve (it sat on his
       nape until the owner asked) */
    viking: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k, x;
        /* the cloak, cut as the pirate's: over his shoulders, wider than
           he is at the hem, red with a brown wool lining and a woven band */
        capePaint(c, o, { nx: 8, ny: -17.2, scx: 18, scy: -18, sx: 21.2, sy: -10.6, sdx: 24.6, sdy: 8, hw: 23.4, hy: 27, sag: 6.4, pt: -15.4 },
          { cols: ['#d2404a', '#9a1e28', '#4e0a12'], lining: '#4a3020', light: 'rgba(255,175,165,.14)', dark: 'rgba(40,0,6,.34)',
            far: 'rgba(30,0,4,.3)', near: 'rgba(255,195,185,.14)', braid: ['rgba(50,30,6,.55)', '#d2a03c', 'rgba(255,236,170,.5)'], weave: '#2a4a86' });
        /* the fur collar across his shoulders (one picture on the hill: wornPic) */
        wornPic(c, 'vikingCollar', 0, -17.5, 19, function (c) {
        var k;
        for (k = 0; k <= 12; k++) {
          var t = k / 12, fx2 = -14 + t * 28, fy2 = -16.5 - Math.sin(t * Math.PI) * 3.2;
          c.fillStyle = SHD; c.beginPath(); c.arc(fx2 + 1, fy2 + 1.4, 2.8, 0, 6.2832); c.fill();
        }
        var furBall = function (c, fx3, fy3) {
          var fgr = c.createRadialGradient(fx3 - 0.8, fy3 - 0.9, 0.3, fx3, fy3, 2.8); fgr.addColorStop(0, '#c8b8a0'); fgr.addColorStop(1, '#6a5a46');
          c.fillStyle = fgr; c.beginPath(); c.arc(fx3, fy3, 2.7, 0, 6.2832); c.fill();
        };
        for (k = 0; k <= 12; k++) {
          var t2 = k / 12;
          dab(c, 'vikingFur', -14 + t2 * 28, -16.5 - Math.sin(t2 * Math.PI) * 3.2, 3, furBall);
        }
        });
        /* the shield, swaying as he runs; the shield and the axes over it
           one picture on the hill (wornPic) */
        var sy = 9, sr = 11.5;
        c.save(); c.translate(0, sy); c.rotate(run ? Math.sin(g) * 0.07 : 0);
        wornPic(c, 'vikingShield', 0, 0, 34, function (c) {
        var k, x;
        c.scale(1.2, 1.2);   // shield and axes a fifth bigger (owner, 18 Nov)
        c.fillStyle = SHD; c.beginPath(); c.arc(1.6, 2.2, sr + 0.6, 0, 6.2832); c.fill();
        var wg = c.createRadialGradient(-4, -4, 1, 0, 0, sr); wg.addColorStop(0, '#c8873a'); wg.addColorStop(1, '#6a3e14');
        c.fillStyle = wg; c.beginPath(); c.arc(0, 0, sr, 0, 6.2832); c.fill();
        /* the painted quarters and the planks, with no clip to the shield
           (a clip is dear on a phone's graphics chip): the quarters are
           slices of it already and each plank ends where it meets the rim;
           the quarters in one path, the planks in another */
        c.fillStyle = 'rgba(184,40,46,.9)';
        c.beginPath();
        for (k = 0; k < 4; k++) { c.moveTo(0, 0); c.arc(0, 0, sr, k * Math.PI / 2 + 0.3, k * Math.PI / 2 + Math.PI / 4 + 0.3); c.closePath(); }
        c.fill();
        c.strokeStyle = 'rgba(60,30,8,.45)'; c.lineWidth = 0.5;
        c.beginPath();
        for (x = -sr + 3.3; x < sr; x += 3.3) { var ph = Math.sqrt(sr * sr - x * x); c.moveTo(x, -ph); c.lineTo(x, ph); }
        c.stroke();
        c.strokeStyle = '#5a5e68'; c.lineWidth = 2.2; c.beginPath(); c.arc(0, 0, sr - 0.6, 0, 6.2832); c.stroke();
        c.strokeStyle = 'rgba(230,236,244,.7)'; c.lineWidth = 0.7; c.beginPath(); c.arc(0, 0, sr - 0.9, 3.3, 4.9); c.stroke();
        c.fillStyle = '#d8dce4';
        c.beginPath();
        for (k = 0; k < 10; k++) { var ra = k / 10 * 6.2832, rvx = Math.cos(ra) * (sr - 0.6), rvy = Math.sin(ra) * (sr - 0.6); c.moveTo(rvx + 0.55, rvy); c.arc(rvx, rvy, 0.55, 0, 6.2832); }
        c.fill();
        c.fillStyle = SHD; c.beginPath(); c.arc(1, 1.3, 3.8, 0, 6.2832); c.fill();
        var bg = c.createRadialGradient(-1.2, -1.2, 0.3, 0, 0, 3.8); bg.addColorStop(0, '#f2f5f9'); bg.addColorStop(1, '#5e636e');
        c.fillStyle = bg; c.beginPath(); c.arc(0, 0, 3.6, 0, 6.2832); c.fill();
        /* two axes crossed over the shield, strapped where they cross, the
           bearded blades out past its rim at the top */
        var axe = function (k, sh) {
          c.save(); if (sh) c.translate(1.3, 1.7);
          c.rotate(k * 0.6); c.scale(k, 1);
          var hd = function () { c.beginPath(); c.moveTo(0.6, -17.6); c.quadraticCurveTo(4.2, -18.2, 8.4, -22); c.quadraticCurveTo(11.4, -15, 7.6, -8.2); c.quadraticCurveTo(3.2, -10.6, 0.6, -12.2); c.closePath(); };
          if (sh) {
            c.fillStyle = SHD; c.fillRect(-1.1, -17, 2.2, 34); hd(); c.fill(); c.fillRect(-2.8, -17, 2, 4.4);
            c.restore(); return;
          }
          var wg = c.createLinearGradient(-1, 0, 1, 0); wg.addColorStop(0, '#c8955c'); wg.addColorStop(0.5, '#8a5a2c'); wg.addColorStop(1, '#4e3016');
          c.fillStyle = wg; c.fillRect(-1, -17.4, 2, 34);
          c.fillStyle = '#3a2414'; c.fillRect(-1.15, 9.5, 2.3, 6.5);
          c.strokeStyle = 'rgba(200,150,100,.5)'; c.lineWidth = 0.35;
          c.beginPath();
          for (var gq = 0; gq < 5; gq++) { c.moveTo(-1.1, 10 + gq * 1.3); c.lineTo(1.1, 10.8 + gq * 1.3); }
          c.stroke();
          c.fillStyle = '#5e636e'; c.beginPath(); c.arc(0, 17, 1.3, 0, 6.2832); c.fill();
          var sg2 = c.createLinearGradient(1, -15, 10.6, -15); sg2.addColorStop(0, '#565c66'); sg2.addColorStop(0.55, '#b4bcc6'); sg2.addColorStop(1, '#f2f5f9');
          c.fillStyle = sg2; hd(); c.fill();
          c.strokeStyle = 'rgba(30,34,42,.6)'; c.lineWidth = 0.5; hd(); c.stroke();
          c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(8.2, -21); c.quadraticCurveTo(10.8, -15, 7.6, -9); c.stroke();
          c.fillStyle = '#4a4f58'; c.fillRect(-1.5, -18.2, 3, 6.4);
          c.fillStyle = '#6a707a'; c.fillRect(-2.9, -17, 1.6, 4.2);
          c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-1.3, -18, 0.7, 6);
          c.restore();
        };
        axe(-1, true); axe(1, true);
        axe(-1); axe(1);
        /* the leather tie where they cross */
        c.fillStyle = SHD; c.beginPath(); c.ellipse(0.9, 1.2, 2.2, 1.8, 0, 0, 6.2832); c.fill();
        c.fillStyle = '#5a3a1c'; c.beginPath(); c.ellipse(0, 0, 2.1, 1.7, 0, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(220,170,110,.5)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(-1.6, -0.6); c.lineTo(1.6, 0.6); c.moveTo(-1.6, 0.6); c.lineTo(1.6, -0.6); c.stroke();
        });
        c.restore();
        /* the helmet: up on his head over the boss, so his own horns sweep
           out from under it as a viking's would; the helmet, the horns
           through it and their sleeves one picture on the hill (wornPic) */
        var HK = 1.15, hy = A.hy - 7, hrx = 9, hry = 7.4;               // HK: the owner asked for it bigger (18 Nov)
        wornPic(c, 'vikingHelm', 0, hy, 16, function (c) {
        c.save(); c.translate(0, hy); c.scale(HK, HK); c.translate(0, -hy);
        c.fillStyle = SHD; c.beginPath(); c.ellipse(1.5, hy + 2, hrx + 0.5, hry + 0.5, 0, 0, 6.2832); c.fill();
        var hg = c.createRadialGradient(-3, hy - 3, 0.5, 0, hy, hrx + 0.6); hg.addColorStop(0, '#f6f8fb'); hg.addColorStop(0.45, '#a2a8b2'); hg.addColorStop(1, '#454a53');
        c.fillStyle = hg; c.beginPath(); c.ellipse(0, hy, hrx, hry, 0, 0, 6.2832); c.fill();
        /* the bronze rim and the bands over the crown */
        c.strokeStyle = 'rgba(70,46,14,.6)'; c.lineWidth = 1.9; c.beginPath(); c.ellipse(0.3, hy + 0.4, hrx - 0.5, hry - 0.5, 0, 0, 6.2832); c.stroke();
        c.strokeStyle = '#b07c30'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, hy, hrx - 0.6, hry - 0.6, 0, 0, 6.2832); c.stroke();
        c.strokeStyle = 'rgba(255,226,160,.6)'; c.lineWidth = 0.45; c.beginPath(); c.ellipse(0, hy, hrx - 0.6, hry - 0.6, 0, 3.3, 4.9); c.stroke();
        c.strokeStyle = 'rgba(70,46,14,.55)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-hrx + 1, hy + 0.4); c.quadraticCurveTo(0.3, hy - 1.4, hrx - 1, hy + 0.4); c.stroke();
        c.strokeStyle = '#b8843a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-hrx + 1, hy); c.quadraticCurveTo(0, hy - 1.8, hrx - 1, hy); c.stroke();
        /* the crest, nose to nape */
        c.strokeStyle = 'rgba(70,46,14,.6)'; c.lineWidth = 2.1; c.beginPath(); c.moveTo(0.4, hy - hry - 0.6); c.lineTo(0.4, hy + hry + 0.4); c.stroke();
        c.strokeStyle = '#c0903e'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(0, hy - hry - 1); c.lineTo(0, hy + hry); c.stroke();
        c.strokeStyle = 'rgba(255,232,175,.75)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-0.5, hy - hry - 0.6); c.lineTo(-0.5, hy + hry - 0.4); c.stroke();
        c.fillStyle = '#ead8aa';
        c.beginPath();
        [-5, -2.4, 2.4, 5].forEach(function (ry) { c.moveTo(0.95, hy + ry); c.arc(0.45, hy + ry, 0.5, 0, 6.2832); });
        [-4.6, 4.6].forEach(function (rx) { c.moveTo(rx + 0.45, hy - 0.9); c.arc(rx, hy - 0.9, 0.45, 0, 6.2832); });
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-3.6, hy - 3.4, 2.6, 1.2, -0.5, 0, 6.2832); c.fill();
        c.restore(); hrx *= HK; hry *= HK;
        /* his horns through the helmet: each comes out of a hole in its side
           with a bronze sleeve, over the steel and casting its shadow on it.
           The body's own horn outline (antler) redrawn over the helmet only */
        var keepHorn = hornKind; hornKind = 'ox';
        var hole = 5.2 * HK;
        /* one clip for both horns, the helmet with the holes cut from it in
           a single path (they were two clips a horn): where a hole runs past
           the helmet's edge there is no horn to draw, so it is the same */
        c.save();
        c.beginPath(); c.ellipse(0, hy, hrx + 0.9, hry + 0.9, 0, 0, 6.2832); c.ellipse(0, hy, hole, hry + 3, 0, 0, 6.2832); c.clip('evenodd');
        [-1, 1].forEach(function (k) {
          c.save(); c.translate(1.3, 1.7); c.fillStyle = 'rgba(25,32,48,.38)'; c.beginPath(); antler(c, k); c.fill(); c.restore();
          var hg2 = c.createLinearGradient(k * 1, -41, k * 21, -22);
          hg2.addColorStop(0, '#ece2cb'); hg2.addColorStop(0.45, '#cdb894'); hg2.addColorStop(0.8, '#8a7152'); hg2.addColorStop(1, '#2e241b');
          c.fillStyle = hg2; c.beginPath(); antler(c, k); c.fill();
          c.strokeStyle = 'rgba(60,44,28,.55)'; c.lineWidth = 0.8; c.stroke();
          c.strokeStyle = 'rgba(255,250,235,.6)'; c.lineWidth = 1;
          c.beginPath(); c.moveTo(k * 3, -43); c.quadraticCurveTo(k * 15, -44.5, k * 21.5, -33); c.stroke();
        });
        c.restore();
        [-1, 1].forEach(function (k) {
          /* the sleeve round the horn where it leaves the helmet */
          var sx = k * (hole + 0.6), sy0 = -45.6, sy1 = -36.6, smy = (sy0 + sy1) / 2;
          c.fillStyle = SHD; c.beginPath(); c.ellipse(sx + 1, smy + 1.4, 1.7, (sy1 - sy0) / 2 + 0.3, k * -0.12, 0, 6.2832); c.fill();
          var bz = c.createLinearGradient(sx - 1.6, 0, sx + 1.6, 0); bz.addColorStop(0, '#f0c878'); bz.addColorStop(0.5, '#b8843a'); bz.addColorStop(1, '#6a4a18');
          c.fillStyle = bz; c.beginPath(); c.ellipse(sx, smy, 1.6, (sy1 - sy0) / 2, k * -0.12, 0, 6.2832); c.fill();
          c.strokeStyle = 'rgba(60,40,10,.6)'; c.lineWidth = 0.45; c.stroke();
          c.fillStyle = '#f2e0b0'; c.beginPath(); [-2.8, 0, 2.8].forEach(function (ry) { c.moveTo(sx + 0.42, smy + ry); c.arc(sx, smy + ry, 0.42, 0, 6.2832); }); c.fill();
        });
        hornKind = keepHorn;
        });
      } },
    /* Bubbles — the astronaut: a white space helmet round his whole head
       (asked for by the owner, 18 Nov 2026), a clear visor in front with
       his face behind it (the owner wanted to see it; a gold one hid it), a
       neck ring with the hoses plugged in, a lamp, and an aerial whose red
       light blinks and whose whip sways as he runs; on his back a life-support pack with two tanks, lights that
       blink as he runs and ribbed hoses up to the helmet, a mission patch on
       his shoulder, and two little jets puffing from the pack as he runs */
    astro: { pal: { body: ['#9aa6b8', '#6f7b8e', '#3e4757'], flipper: ['#a6b0c0', '#788396', '#424b5a'] },
      sp: { feet: '#c8d0dc', edge: 'rgba(60,70,90,.7)' },
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k;
        /* his feet in moon boots (the owner asked, 18 Nov 2026): the foot's
           own webbed shape (a boot shape of their own was not liked), white
           with grey toes, a dark sole round the edge and a blue strap;
           kicking in step with the feet and drawn only where they show
           past his body */
        c.save(); c.beginPath(); c.rect(-60, -80, 120, 160); penguinBody(c, true); c.clip('evenodd');
        [-1, 1].forEach(function (kb) {
          var kick = Math.max(0, Math.sin(g + (kb > 0 ? 0 : Math.PI)));
          var at = function (sh) { c.save(); if (sh) c.translate(1.3, 1.7); c.translate(kb * 8.5, 22 + kick * 4.5); c.rotate(kb * (0.25 + 0.35 * kick)); };
          at(true); c.fillStyle = SHD; penguinFoot(c, kb, 0, 0.6); c.fill(); c.restore();
          at(false);
          /* the boot itself one picture on the hill (wornPic): it kicks and
             turns as a whole */
          wornPic(c, 'astroBoot' + kb, 0, 5.5, 10.5, function (c) {
          c.fillStyle = '#3a4252'; penguinFoot(c, kb, 0, 0.9); c.fill();        // the sole, round the edge
          var bgr = c.createLinearGradient(-5 * kb, -2, 6 * kb, 14); bgr.addColorStop(0, '#ffffff'); bgr.addColorStop(0.55, '#dfe4ec'); bgr.addColorStop(1, '#a9b2c0');
          c.fillStyle = bgr; penguinFoot(c, kb); c.fill();
          c.save(); penguinFoot(c, kb); c.clip();
          var tcg = c.createRadialGradient(0, 11, 0.4, 0, 12.4, 6.6); tcg.addColorStop(0, '#c4ccd8'); tcg.addColorStop(1, '#7c8698');
          c.fillStyle = tcg; c.beginPath(); c.ellipse(kb * 0.2, 13.4, 7.4, 4.2, 0, 0, 6.2832); c.fill();
          c.fillStyle = 'rgba(25,32,48,.3)'; c.fillRect(-7, 5, 14, 2.3);
          c.fillStyle = '#2f6fd0'; c.fillRect(-7, 4.3, 14, 2.1);
          c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-7, 4.3, 14, 0.5);
          c.restore();
          c.fillStyle = '#e8edf4'; c.fillRect(kb * 1.6 - 1.1, 3.9, 2.2, 2.9); c.fillStyle = '#5e6878'; c.fillRect(kb * 1.6 - 0.5, 4.6, 1, 1.5);
          c.strokeStyle = 'rgba(60,70,90,.6)'; c.lineWidth = 0.6; penguinFoot(c, kb); c.stroke();
          c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-kb * 1.6, 0.6, 0.9, 2.6, 0.1 * kb, 0, 6.2832); c.fill();
          });
          c.restore();
        });
        c.restore();
        if (run) for (k = -1; k <= 1; k += 2) {
          var pa = 0.35 + 0.25 * Math.sin(g * 9 + k), pr = 1.6 + 0.6 * Math.sin(g * 7 + k * 2);
          var jg = c.createRadialGradient(k * 4.5, 17.5, 0.2, k * 4.5, 18.5, pr * 1.8);
          jg.addColorStop(0, 'rgba(255,255,255,' + pa.toFixed(2) + ')'); jg.addColorStop(1, 'rgba(200,230,255,0)');
          c.fillStyle = jg; c.beginPath(); c.arc(k * 4.5, 18.5, pr * 1.8, 0, 6.2832); c.fill();
        }
        /* the hoses, the pack with its two tanks, the sockets of its lights
           and the mission patch: one picture on the hill (wornPic) */
        c.lineCap = 'round';
        wornPic(c, 'astroPack', 0, 0, 18.5, function (c) {
        var k;
        c.lineCap = 'round';
        [-1, 1].forEach(function (k2) {
          var hose = function (dx, dy) { c.beginPath(); c.moveTo(k2 * 7 + dx, -4 + dy); c.quadraticCurveTo(k2 * 13.5 + dx, -8 + dy, k2 * 9.5 + dx, -15.5 + dy); };
          c.strokeStyle = SHD; c.lineWidth = 2.4; hose(1.2, 1.6); c.stroke();
          c.strokeStyle = '#c4ccd8'; c.lineWidth = 2.2; hose(0, 0); c.stroke();
          c.strokeStyle = 'rgba(70,80,96,.6)'; c.lineWidth = 2.2; c.setLineDash([0.5, 1.1]); hose(0, 0); c.stroke(); c.setLineDash([]);
        });
        /* the pack */
        var pack = function (dx, dy) { c.beginPath(); c.moveTo(-9.5 + 3 + dx, -5 + dy); c.arcTo(9.5 + dx, -5 + dy, 9.5 + dx, 15 + dy, 3); c.arcTo(9.5 + dx, 15 + dy, -9.5 + dx, 15 + dy, 3); c.arcTo(-9.5 + dx, 15 + dy, -9.5 + dx, -5 + dy, 3); c.arcTo(-9.5 + dx, -5 + dy, 9.5 + dx, -5 + dy, 3); c.closePath(); };
        c.fillStyle = SHD; pack(1.5, 2); c.fill();
        var pg = c.createLinearGradient(-9, -5, 9, 15); pg.addColorStop(0, '#f6f8fb'); pg.addColorStop(1, '#b8c0cc');
        c.fillStyle = pg; pack(0, 0); c.fill();
        c.strokeStyle = '#6a7486'; c.lineWidth = 0.7; pack(0, 0); c.stroke();
        /* two tanks, round in section */
        [-5.2, 5.2].forEach(function (tx) {
          var tg = c.createLinearGradient(tx - 2.8, 0, tx + 2.8, 0); tg.addColorStop(0, '#ffffff'); tg.addColorStop(0.5, '#dfe5ee'); tg.addColorStop(1, '#8a94a6');
          c.fillStyle = tg; c.beginPath(); c.moveTo(tx - 2.8, -1.6); c.arc(tx, -1.6, 2.8, Math.PI, 0); c.lineTo(tx + 2.8, 11.6); c.arc(tx, 11.6, 2.8, 0, Math.PI); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(90,100,120,.5)'; c.lineWidth = 0.5; c.stroke();
          c.fillStyle = '#e04a3a'; c.fillRect(tx - 2.8, 6.6, 5.6, 1);
        });
        /* the sockets of the lights between them */
        c.fillStyle = '#2a3040'; c.beginPath();
        for (k = 0; k < 3; k++) { c.moveTo(1.1, -1 + k * 3.4); c.arc(0, -1 + k * 3.4, 1.1, 0, 6.2832); }
        c.fill();
        /* the mission patch */
        c.fillStyle = SHD; c.beginPath(); c.arc(-12.2, -6.4, 2.6, 0, 6.2832); c.fill();
        c.fillStyle = '#1e3a7a'; c.beginPath(); c.arc(-13.2, -7.6, 2.5, 0, 6.2832); c.fill();
        c.strokeStyle = '#e8eef6'; c.lineWidth = 0.5; c.stroke();
        star5(c, -13.2, -7.6, 1.4, '#ffd23a');
        });
        /* the lights, blinking as he runs (the patch is clear of them) */
        var lc = ['#ff4a3a', '#3ad66a', '#ffd23a'];
        for (k = 0; k < 3; k++) {
          var on = run ? (Math.floor(g * 1.5 + k * 1.3) % 2 === 0) : true;
          if (on) {
            var lg = c.createRadialGradient(0, -1 + k * 3.4, 0.1, 0, -1 + k * 3.4, 2.4); lg.addColorStop(0, lc[k]); lg.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = lg; c.beginPath(); c.arc(0, -1 + k * 3.4, 2.4, 0, 6.2832); c.fill();
          }
        }
        /* the helmet: a white shell round his whole head, the gold visor
           in front, a metal ring where it meets the suit with the hoses
           going in, a lamp on the left and an aerial on the right whose
           red light blinks and whose whip sways as he runs */
        var hcx = 0, hcy = A.hy + 0.6, HR = A.hr + 2.1;
        /* the visor is clear glass (the owner wanted to see his face): the
           shell and its shadow leave a window for it */
        var vy = A.ey - 3.4, vrx = 11.6, vry = 9.2;
        /* the shell, its ring and the hoses' plugs, the visor and the lamp:
           one picture on the hill (wornPic) */
        wornPic(c, 'astroHelm', 0, hcy, HR + 4.2, function (c) {
        c.save(); c.beginPath(); c.rect(-40, -70, 80, 130); c.ellipse(0, vy, vrx, vry, 0, 0, 6.2832); c.clip('evenodd');
        c.fillStyle = SHD; c.beginPath(); c.arc(hcx + 1.6, hcy + 2.1, HR + 0.6, 0, 6.2832); c.fill();
        var shg = c.createRadialGradient(hcx - 5.6, hcy - 6.4, 1, hcx, hcy, HR);
        shg.addColorStop(0, '#ffffff'); shg.addColorStop(0.5, '#e2e7ef'); shg.addColorStop(0.84, '#a7b1c1'); shg.addColorStop(1, '#6c768a');
        c.fillStyle = shg; c.beginPath(); c.arc(hcx, hcy, HR, 0, 6.2832); c.fill();
        c.strokeStyle = '#4a5468'; c.lineWidth = 0.8; c.stroke();
        c.restore();
        /* the metal ring round the shell where it seals to the suit: all
           the way round, grey (an arc of blue under his eyes, with his
           face showing, read as a smile) */
        c.strokeStyle = 'rgba(30,36,50,.45)'; c.lineWidth = 2.4; c.beginPath(); c.arc(hcx + 0.3, hcy + 0.4, HR - 0.8, 0, 6.2832); c.stroke();
        c.strokeStyle = '#98a2b4'; c.lineWidth = 1.8; c.beginPath(); c.arc(hcx, hcy, HR - 0.8, 0, 6.2832); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.45; c.beginPath(); c.arc(hcx, hcy, HR - 0.3, 3.3, 5.2); c.stroke();
        c.strokeStyle = 'rgba(40,46,60,.5)'; c.lineWidth = 0.4; c.beginPath(); c.arc(hcx, hcy, HR - 1.7, 0, 6.2832); c.stroke();
        /* where the hoses plug in */
        [-1, 1].forEach(function (k2) {
          var px = k2 * 9.5, py = hcy + Math.sqrt(Math.max(0, (HR - 0.8) * (HR - 0.8) - 90.25));
          c.fillStyle = SHD; c.beginPath(); c.arc(px + 0.8, py + 1.1, 1.9, 0, 6.2832); c.fill();
          var cg2 = c.createRadialGradient(px - 0.6, py - 0.6, 0.2, px, py, 1.9); cg2.addColorStop(0, '#f4f6fa'); cg2.addColorStop(1, '#5e6878');
          c.fillStyle = cg2; c.beginPath(); c.arc(px, py, 1.8, 0, 6.2832); c.fill();
        });
        /* the visor: clear glass with a faint blue tint, darker toward its
           rim, light glancing off it, his face behind; the rim dark */
        c.save(); c.beginPath(); c.ellipse(0, vy, vrx, vry, 0, 0, 6.2832); c.clip();
        var gl = c.createRadialGradient(-2, vy - 2, 1, 0, vy, vrx + 1);
        gl.addColorStop(0, 'rgba(190,225,255,.06)'); gl.addColorStop(0.7, 'rgba(150,200,255,.14)'); gl.addColorStop(1, 'rgba(40,64,110,.4)');
        c.fillStyle = gl; c.fillRect(-vrx, vy - vry, vrx * 2, vry * 2);
        c.strokeStyle = 'rgba(25,32,48,.35)'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(1, vy + 1.3, vrx, vry, 0, 0, 6.2832); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.5)';
        c.beginPath(); c.moveTo(-9.6, vy - 2.2); c.quadraticCurveTo(-8.4, vy - 7.6, -2.4, vy - 8.4); c.quadraticCurveTo(-7, vy - 6.2, -8.4, vy - 1.4); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.32)';
        c.beginPath(); c.ellipse(6.6, vy + 5.6, 2.6, 0.7, -0.6, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(-6.4, vy + 3.8, 0.9, 0, 6.2832); c.fill();
        c.restore();
        c.strokeStyle = 'rgba(30,36,50,.45)'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(0.4, vy + 0.6, vrx + 0.6, vry + 0.6, 0, 0, 6.2832); c.stroke();
        c.strokeStyle = '#3e4757'; c.lineWidth = 1.9; c.beginPath(); c.ellipse(0, vy, vrx + 0.6, vry + 0.6, 0, 0, 6.2832); c.stroke();
        c.strokeStyle = 'rgba(220,180,90,.75)'; c.lineWidth = 0.45; c.beginPath(); c.ellipse(0, vy, vrx - 0.2, vry - 0.2, 0, 0, 6.2832); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.4; c.beginPath(); c.ellipse(0, vy, vrx + 1.3, vry + 1.3, 0, 3.4, 4.8); c.stroke();
        /* the lamp on the left of the shell */
        var lx = -HR + 2.6, ly = hcy - 3.2;
        c.fillStyle = SHD; c.fillRect(lx - 1.4 + 0.8, ly - 1.9 + 1.1, 3, 3.8);
        c.fillStyle = '#5e6878'; c.fillRect(lx - 1.5, ly - 2, 3, 3.8);
        var lmp = c.createRadialGradient(lx, ly - 1.6, 0.2, lx, ly - 1.6, 3.2); lmp.addColorStop(0, 'rgba(255,252,220,.95)'); lmp.addColorStop(1, 'rgba(255,252,220,0)');
        c.fillStyle = lmp; c.beginPath(); c.arc(lx, ly - 1.6, 3.2, 0, 6.2832); c.fill();
        });
        /* the aerial on the right */
        var ax = HR - 4, ay = hcy - 8.6, sw2 = run ? Math.sin(g * 3) * 1.4 : 0.4;
        var tipx = ax + 3 + sw2, tipy = ay - 12.5;
        c.strokeStyle = 'rgba(25,32,48,.22)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(ax + 0.6, ay + 0.8); c.lineTo(ax + 6.4 + sw2 * 0.5, ay + 7.6); c.stroke();
        c.fillStyle = SHD; c.beginPath(); c.ellipse(ax + 0.7, ay + 1, 1.9, 1.3, 0, 0, 6.2832); c.fill();
        c.fillStyle = '#5e6878'; c.beginPath(); c.ellipse(ax, ay, 1.8, 1.2, 0, 0, 6.2832); c.fill();
        c.strokeStyle = '#3a4252'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + 0.6, ay - 7, tipx, tipy); c.stroke();
        c.strokeStyle = 'rgba(230,236,246,.7)'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(ax - 0.3, ay - 0.4); c.quadraticCurveTo(ax + 0.3, ay - 7, tipx - 0.3, tipy + 0.2); c.stroke();
        var lit = run ? (Math.sin(g * 4) > -0.2) : true;
        if (lit) {
          var bgl = c.createRadialGradient(tipx, tipy, 0.2, tipx, tipy, 4); bgl.addColorStop(0, 'rgba(255,90,70,.75)'); bgl.addColorStop(1, 'rgba(255,90,70,0)');
          c.fillStyle = bgl; c.beginPath(); c.arc(tipx, tipy, 4, 0, 6.2832); c.fill();
        }
        c.fillStyle = lit ? '#ff4a3a' : '#8a2a22'; c.beginPath(); c.arc(tipx, tipy, 1.4, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(tipx - 0.45, tipy - 0.45, 0.45, 0, 6.2832); c.fill();
      } },
    /* Sea otter — the lifeguard: a red and white float ring round her
       middle, round and glossy, with its grab rope in loops, bobbing as she
       runs; a red suit with a white cross showing through it; black
       Wayfarer-style sunglasses (a cap and a towel were tried and taken
       off again, 18 Nov 2026); wet from the sea, beads of water on her,
       her fur glossy, drops flung off as she runs; sun cream on her nose; a whistle on a red
       cord, swinging */
    lifeguard: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k;
        var y = 5 + (run ? Math.sin(g * 2) * 0.8 : 0), rx = 16.5, ry = 14.5;
        /* the red lifeguard's suit (owner's pick, 18 Nov 2026), showing
           through the ring and up to her neck, its straps over her
           shoulders and a white cross on her front, inside the ring */
        var suit = function () {
          c.beginPath(); c.moveTo(-15.4, -12.6);
          c.quadraticCurveTo(0, -17.4, 15.4, -12.6);
          c.bezierCurveTo(17.4, -2, 16.4, 16, 9, 23); c.quadraticCurveTo(0, 26, -9, 23);
          c.bezierCurveTo(-16.4, 16, -17.4, -2, -15.4, -12.6); c.closePath();
        };
        var sg = c.createLinearGradient(-12, -14, 12, 22); sg.addColorStop(0, '#d42a32'); sg.addColorStop(0.6, '#a8161f'); sg.addColorStop(1, '#6e0a12');
        c.fillStyle = sg; suit(); c.fill();
        c.save(); suit(); c.clip();
        c.fillStyle = 'rgba(30,0,4,.3)'; c.beginPath(); c.ellipse(14, 6, 6, 20, 0, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(255,190,190,.14)'; c.beginPath(); c.ellipse(-8, -2, 5, 12, 0.1, 0, 6.2832); c.fill();
        c.restore();
        [-1, 1].forEach(function (k2) {
          c.strokeStyle = 'rgba(25,32,48,.3)'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(k2 * 8.2 + 0.8, -14.2 + 1.1); c.lineTo(k2 * 8.8 + 0.8, -20 + 1.1); c.stroke();
          c.strokeStyle = '#c4202a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(k2 * 8.2, -14.2); c.lineTo(k2 * 8.8, -20); c.stroke();
        });
        var cyx = y + 0.4;
        c.fillStyle = 'rgba(40,0,6,.35)'; c.fillRect(-1.5 + 0.7, cyx - 4.6 + 0.9, 3, 9.2); c.fillRect(-4.6 + 0.7, cyx - 1.5 + 0.9, 9.2, 3);
        c.fillStyle = '#fbfaf6'; c.fillRect(-1.5, cyx - 4.6, 3, 9.2); c.fillRect(-4.6, cyx - 1.5, 9.2, 3);
        c.strokeStyle = SHD; c.lineWidth = 7.6; c.beginPath(); c.ellipse(1.5, y + 2, rx, ry, 0, 0, 6.2832); c.stroke();
        c.lineWidth = 7;
        for (k = 0; k < 8; k++) {
          c.strokeStyle = k % 2 ? '#f6f6f2' : '#e0342e';
          c.beginPath(); c.ellipse(0, y, rx, ry, 0, k / 8 * 6.2832 + 0.2, (k + 1) / 8 * 6.2832 + 0.2); c.stroke();
        }
        c.strokeStyle = 'rgba(40,10,20,.22)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0.6, y + 0.8, rx - 2.6, ry - 2.6, 0, 0, 6.2832); c.stroke();
        c.strokeStyle = 'rgba(40,10,20,.25)'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(0, y, rx + 2.6, ry + 2.6, 0, -0.6, 1.9); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(-0.6, y - 0.8, rx + 0.6, ry + 0.6, 0, 3.3, 4.7); c.stroke();
        /* the grab rope, in four loops */
        for (k = 0; k < 4; k++) {
          var a0 = k * Math.PI / 2 + 0.6, a1 = a0 + Math.PI / 2, am = (a0 + a1) / 2;
          var p0 = [Math.cos(a0) * (rx + 3.4), y + Math.sin(a0) * (ry + 3.4)], p1 = [Math.cos(a1) * (rx + 3.4), y + Math.sin(a1) * (ry + 3.4)];
          var cm = [Math.cos(am) * (rx + 7), y + Math.sin(am) * (ry + 7)];
          c.strokeStyle = SHD; c.lineWidth = 1.1; c.beginPath(); c.moveTo(p0[0] + 1, p0[1] + 1.4); c.quadraticCurveTo(cm[0] + 1, cm[1] + 1.4, p1[0] + 1, p1[1] + 1.4); c.stroke();
          c.strokeStyle = '#efe6c8'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(p0[0], p0[1]); c.quadraticCurveTo(cm[0], cm[1], p1[0], p1[1]); c.stroke();
          c.fillStyle = '#d8ccaa'; c.beginPath(); c.arc(p0[0], p0[1], 0.9, 0, 6.2832); c.fill();
        }
        /* the whistle on its cord */
        c.strokeStyle = SHD; c.lineWidth = 1; c.beginPath(); c.ellipse(1, -17.5, 9, 4, 0, 0.1, Math.PI - 0.1); c.stroke();
        c.strokeStyle = '#d62a2a'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(0, -19, 9, 4, 0, 0.1, Math.PI - 0.1); c.stroke();
        c.save(); c.translate(8.6, -17.6); c.rotate(run ? Math.sin(g * 2.2) * 0.5 : 0.3);
        c.fillStyle = SHD; c.beginPath(); c.ellipse(1.1, 3.8, 1.6, 2.6, 0, 0, 6.2832); c.fill();
        var wg = c.createLinearGradient(-1.5, 0, 1.5, 0); wg.addColorStop(0, '#ffffff'); wg.addColorStop(1, '#8a92a0');
        c.fillStyle = wg; c.beginPath(); c.ellipse(0, 2.6, 1.5, 2.4, 0, 0, 6.2832); c.fill();
        c.fillStyle = '#9aa2b0'; c.fillRect(-0.5, 4.4, 1, 1.8);
        c.restore();
        /* wet from the sea (the owner's pick, 18 Nov 2026): beads of water
           on her fur, her suit and the ring, each with its light and its
           shadow; her head's fur wet and glossy; and, as she runs, drops
           flung off her sides that fall behind and fade */
        var drop = function (x0, y0, r) {
          dab(c, 'drop' + r, x0, y0, r * 1.8, function (c, x, yy) {
            c.fillStyle = 'rgba(25,32,48,.22)'; c.beginPath(); c.arc(x + r * 0.45, yy + r * 0.6, r, 0, 6.2832); c.fill();
            var dg = c.createRadialGradient(x - r * 0.35, yy - r * 0.35, r * 0.1, x, yy, r);
            dg.addColorStop(0, 'rgba(255,255,255,.6)'); dg.addColorStop(0.55, 'rgba(190,225,255,.32)'); dg.addColorStop(1, 'rgba(50,90,140,.55)');
            c.fillStyle = dg; c.beginPath(); c.arc(x, yy, r, 0, 6.2832); c.fill();
            c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = Math.max(0.25, r * 0.22); c.beginPath(); c.arc(x, yy, r * 0.62, 0.2, 1.4); c.stroke();
            c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(x - r * 0.38, yy - r * 0.38, r * 0.28, 0, 6.2832); c.fill();
          });
        };
        [[-2.3, 1.7], [0.35, 1.4], [2.05, 1.8], [-0.9, 1.15], [1.2, 1.0]].forEach(function (q) { drop(Math.cos(q[0]) * rx, y + Math.sin(q[0]) * ry, q[1]); });
        drop(6.4, y + 6.6, 1.3); drop(-5.8, y - 4.4, 1.05);
        drop(-4.6, -14.6, 1.1); drop(-5.4, 24.8, 1.15); drop(4.8, 25.6, 0.9);
        /* her head: wet fur, darker, clumped and glossy */
        c.save(); c.beginPath(); c.ellipse(0, -28, 13, 12, 0, 0, 6.2832); c.clip();
        c.fillStyle = 'rgba(70,44,20,.12)'; c.fillRect(-14, -41, 28, 26);
        /* the gloss of wet fur, along the lit upper left of her head (a ring
           of strokes round the lower half read as a beard) */
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(255,255,255,.42)'; c.lineWidth = 1.1; c.beginPath(); c.ellipse(0, -28, 10.6, 9.6, 0, 3.55, 4.45); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.26)'; c.lineWidth = 0.7; c.beginPath(); c.ellipse(0, -28, 8.4, 7.6, 0, 3.75, 4.35); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(0, -28, 11.6, 10.6, 0, 4.75, 5.2); c.stroke();
        c.restore();
        drop(-6.8, -36.9, 1.55); drop(7.8, -36.2, 1.2); drop(11.2, -21.8, 1.1);
        /* sun cream on her nose */
        var ny = A.hy - A.hr + 2.6;
        c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(0, ny, 2.6, 1.5, 0, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(180,200,220,.6)'; c.beginPath(); c.ellipse(0.6, ny + 0.6, 1.6, 0.6, 0, 0, 6.2832); c.fill();
        /* the sunglasses, Ray-Ban Wayfarer style (the owner's pick; no
           logo): a thick black frame, lenses a trapezoid wider at the top,
           the brow line swept up at the outer corners, a heavy bridge,
           silver rivets at the hinges, dark green-grey lenses */
        c.lineCap = 'round'; c.lineJoin = 'round';
        var lens = function (k2, dx, dy, grow) {
          /* a trapezoid with every corner rounded (sharp ones were not liked):
             the top straight and swept up outward, the bottom sagging a little */
          var ox = k2 * A.es + dx, oy = A.ey + dy, gw = grow || 0;
          var P = function (u, v) { return [ox + k2 * u, oy + v]; };
          var TI = P(-3.5 - gw, -2.6 - gw), TO = P(4.5 + gw, -3.4 - gw), BO = P(3.6 + gw, 2.6 + gw), BM = P(0.3, 3.8 + gw), BI = P(-3 - gw, 2.2 + gw);
          var st0 = [(TI[0] + TO[0]) / 2, (TI[1] + TO[1]) / 2];
          c.beginPath(); c.moveTo(st0[0], st0[1]);
          c.arcTo(TO[0], TO[1], BO[0], BO[1], 1.5 + gw);
          c.arcTo(BO[0], BO[1], BM[0], BM[1], 2.4 + gw);
          c.arcTo(BM[0], BM[1], BI[0], BI[1], 6 + gw);
          c.arcTo(BI[0], BI[1], TI[0], TI[1], 2.2 + gw);
          c.arcTo(TI[0], TI[1], TO[0], TO[1], 1.5 + gw);
          c.closePath();
        };
        [-1, 1].forEach(function (k2) {
          /* the temples, back to her ears */
          c.strokeStyle = SHD; c.lineWidth = 1.7; c.beginPath(); c.moveTo(k2 * (A.es + 4.6) + 1.1, A.ey - 2.6 + 1.5); c.lineTo(k2 * 11.6 + 1.1, A.ey + 6 + 1.5); c.stroke();
          c.strokeStyle = '#17181d'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(k2 * (A.es + 4.6), A.ey - 2.6); c.lineTo(k2 * 11.6, A.ey + 6); c.stroke();
          c.fillStyle = SHD; lens(k2, 1.2, 1.6, 1.3); c.fill();
        });
        c.strokeStyle = SHD; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-A.es + 3.2 + 1.1, A.ey - 1.6 + 1.5); c.quadraticCurveTo(1.1, A.ey - 2.8 + 1.5, A.es - 3.2 + 1.1, A.ey - 1.6 + 1.5); c.stroke();
        [-1, 1].forEach(function (k2) {
          c.fillStyle = '#17181d'; lens(k2, 0, 0, 1.3); c.fill();                 // the frame
          var lgr = c.createLinearGradient(k2 * A.es - 3, A.ey - 3, k2 * A.es + 3, A.ey + 3);
          lgr.addColorStop(0, '#4e6458'); lgr.addColorStop(0.5, '#1c2620'); lgr.addColorStop(1, '#070a08');
          c.fillStyle = lgr; lens(k2, 0, 0, 0); c.fill();
          c.save(); lens(k2, 0, 0, 0); c.clip();
          c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(k2 * A.es - 2.6, A.ey - 1.8); c.lineTo(k2 * A.es - 0.6, A.ey - 2.6); c.lineTo(k2 * A.es - 2.4, A.ey + 1.6); c.lineTo(k2 * A.es - 3.2, A.ey + 0.8); c.closePath(); c.fill();
          c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(k2 * A.es + 0.6, A.ey - 3, 1, 6);
          c.restore();
          c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(k2 * A.es - k2 * 4.4, A.ey - 3.5); c.lineTo(k2 * A.es + k2 * 5.3, A.ey - 4.4); c.stroke();
          c.fillStyle = '#d8dde4'; c.beginPath(); c.arc(k2 * (A.es + 4.6), A.ey - 2.9, 0.42, 0, 6.2832); c.fill();
          c.beginPath(); c.arc(k2 * (A.es + 3.4), A.ey - 2.7, 0.32, 0, 6.2832); c.fill();
        });
        /* the bridge */
        c.strokeStyle = '#17181d'; c.lineWidth = 2; c.beginPath(); c.moveTo(-A.es + 3.2, A.ey - 1.6); c.quadraticCurveTo(0, A.ey - 2.8, A.es - 3.2, A.ey - 1.6); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(-A.es + 3.4, A.ey - 2.2); c.quadraticCurveTo(0, A.ey - 3.3, A.es - 3.4, A.ey - 2.2); c.stroke();
        if (run && !GX.SPARE) {                          // looks only: not at low effects
          var BASE = [[14, -28], [16.5, -12], [17.5, 6], [13, 20]];
          for (k = 0; k < 8; k++) {
            var sd = k % 2 ? 1 : -1, b0 = BASE[k >> 1], u = ((g * 0.3 + k * 0.37) % 1 + 1) % 1;
            c.globalAlpha = (1 - u) * 0.9;
            drop(sd * (b0[0] + u * 8), b0[1] + u * 9 + u * u * 3, 1.4 - u * 0.5);
          }
          c.globalAlpha = 1;
        }
      } },
    /* Hare — the magician's rabbit: white, her ear tips light grey; a
       black cape lined in crimson, its corners held up behind her by two
       white doves, wings beating (asked for by the owner, 18 Nov 2026),
       her ears laid back over it; three playing cards circling her, and
       sparkles winking about her head. (A top hat was tried three ways and
       taken off.) */
    magic: {
      /* white, as a magician's rabbit is (the owner, 18 Nov 2026), her ear
         tips a light grey to show them off. A white hare on pale ice was
         once unreadable (skins.js): the black cape now covers most of her
         and a firmer grey outline keeps her head and ears off the ice */
      pal: { body: ['#ffffff', '#e6e8ee', '#b2b7c4'], flipper: ['#fbfbfd', '#e2e5ec', '#aeb3c0'], mark: '#ffffff',
             outline: 'rgba(64,74,96,.62)', earTip: '#b4bbc8' },
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k;
        var str = hareStretch(o), gf = str / hareStretch({ still: true }), ys = function (yy) { return yy * str; };
        /* the magician's cape (asked for by the owner, 18 Nov 2026): black,
           lined in crimson, stretching with her back as she bounds */
        c.save(); c.scale(1, gf);
        var hem = capePaint(c, o, { nx: 5.4, ny: -15.6, scx: 10.6, scy: -16.6, sx: 12.8, sy: -9.4, sdx: 16.8, sdy: 5, hw: 17.2, hy: 15.6, sag: 4, pt: -14 },
          { cols: ['#3c3e4a', '#1d1e26', '#0a0a0e'], lining: '#a3172b', light: 'rgba(170,180,225,.13)', dark: 'rgba(0,0,0,.42)',
            far: 'rgba(0,0,0,.32)', near: 'rgba(200,210,255,.12)', braid: ['rgba(40,20,4,.5)', '#d8b04a', 'rgba(255,240,190,.5)'] });
        /* the corners turned up where the doves hold them, showing the lining */
        [0, hem.length - 1].forEach(function (hi, side) {
          var kk = side ? 1 : -1, p0 = hem[hi];
          var tl = function (dx, dy) { c.beginPath(); c.moveTo(p0[0] + dx, p0[1] + dy); c.lineTo(p0[0] - kk * 4.6 + dx, p0[1] + 1.4 + dy); c.lineTo(p0[0] - kk * 1.2 + dx, p0[1] - 5.2 + dy); c.closePath(); };
          c.fillStyle = 'rgba(0,0,0,.35)'; tl(0.8, 1.1); c.fill();
          var lg = c.createLinearGradient(p0[0], p0[1] - 5, p0[0] - kk * 4, p0[1]); lg.addColorStop(0, '#d8344a'); lg.addColorStop(1, '#7a0e1e');
          c.fillStyle = lg; tl(0, 0); c.fill();
          c.strokeStyle = '#d8b04a'; c.lineWidth = 0.5; tl(0, 0); c.stroke();
        });
        c.restore();
        /* her ears, laid back over the cape as they lie on her back */
        hareEars(c, S, o, HARE_ANG, ys);
        /* two white doves flying behind her, each holding a corner of the
           cape in its beak, wings beating; their shadows fall further off,
           as they are up in the air */
        [0, hem.length - 1].forEach(function (hi, side) {
          var kk = side ? 1 : -1, p0 = hem[hi], bx = p0[0] + kk * 0.8, by = p0[1] * gf + 7.4;
          var fl = run ? 0.5 + 0.5 * Math.sin(g * 7 + side * 1.9) : 0.55, W = 3.6 + 4.2 * fl;
          var dove = function (sh) {
            c.save(); c.translate(bx + (sh ? 4.6 : 0), by + (sh ? 6.4 : 0)); c.rotate(kk * 0.28); c.scale(1.3, 1.3);
            var wing = function (kw) { c.beginPath(); c.moveTo(kw * 1.2, -1.6); c.quadraticCurveTo(kw * (W * 0.6), -3.4 - fl * 1.4, kw * W, -1.2 - fl * 0.8); c.quadraticCurveTo(kw * (W * 0.7), 0.6, kw * 1.4, 1.8); c.closePath(); };
            if (sh) {
              c.fillStyle = 'rgba(25,32,48,.16)';
              c.beginPath(); c.ellipse(0, 0.4, 1.9, 3.6, 0, 0, 6.2832); c.fill(); wing(-1); c.fill(); wing(1); c.fill();
              c.restore(); return;
            }
            c.fillStyle = '#f4f5f8';
            c.beginPath(); c.moveTo(-1.2, 2.6); c.lineTo(-2.2, 6.4); c.quadraticCurveTo(0, 7.2, 2.2, 6.4); c.lineTo(1.2, 2.6); c.closePath(); c.fill();
            c.strokeStyle = 'rgba(120,130,150,.5)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(-0.7, 3.4); c.lineTo(-1.1, 6.4); c.moveTo(0.7, 3.4); c.lineTo(1.1, 6.4); c.stroke();
            [-1, 1].forEach(function (kw) {
              var wg = c.createLinearGradient(kw * 1.2, -2, kw * W, 0); wg.addColorStop(0, '#ffffff'); wg.addColorStop(1, '#c6cede');
              c.fillStyle = wg; wing(kw); c.fill();
              c.strokeStyle = 'rgba(110,120,145,.55)'; c.lineWidth = 0.35; c.stroke();
              c.beginPath(); c.moveTo(kw * (W * 0.55), -1.8 - fl); c.lineTo(kw * (W * 0.62), 0.2); c.moveTo(kw * (W * 0.8), -1.4 - fl * 0.8); c.lineTo(kw * (W * 0.84), -0.2); c.stroke();
            });
            var bdg = c.createRadialGradient(-0.6, -1, 0.3, 0, 0.4, 3.6); bdg.addColorStop(0, '#ffffff'); bdg.addColorStop(1, '#cfd6e4');
            c.fillStyle = bdg; c.beginPath(); c.ellipse(0, 0.4, 1.8, 3.4, 0, 0, 6.2832); c.fill();
            c.beginPath(); c.arc(0, -3.6, 1.45, 0, 6.2832); c.fill();
            c.strokeStyle = 'rgba(110,120,145,.5)'; c.lineWidth = 0.35; c.beginPath(); c.ellipse(0, 0.4, 1.8, 3.4, 0, 0, 6.2832); c.stroke();
            c.fillStyle = '#f0a03a'; c.beginPath(); c.moveTo(-0.5, -4.9); c.lineTo(0, -6.1); c.lineTo(0.5, -4.9); c.closePath(); c.fill();
            c.fillStyle = '#1a1c22'; c.beginPath(); c.arc(-0.75, -3.9, 0.32, 0, 6.2832); c.arc(0.75, -3.9, 0.32, 0, 6.2832); c.fill();
            c.restore();
          };
          dove(true); dove(false);
        });
        /* the cards circling her */
        for (k = 0; k < 3; k++) {
          var an = (run ? g * 0.7 : 5.76) + k * 2.094, px = Math.cos(an) * 17, py = -2 + Math.sin(an) * 21;   // still: none over her face
          c.save(); c.translate(px, py); c.rotate(an + 1.2);
          c.fillStyle = SHD; c.fillRect(-2.2 + 1.1, -3 + 1.5, 4.4, 6);
          c.fillStyle = '#fbfbf6'; c.fillRect(-2.2, -3, 4.4, 6);
          c.strokeStyle = 'rgba(60,60,80,.55)'; c.lineWidth = 0.35; c.strokeRect(-2.2, -3, 4.4, 6);
          c.strokeStyle = 'rgba(200,40,50,.5)'; c.strokeRect(-1.7, -2.5, 3.4, 5);
          if (k === 1) {
            c.fillStyle = '#16181e'; c.beginPath(); c.moveTo(0, -1.5); c.quadraticCurveTo(1.6, 0, 0.6, 0.8); c.quadraticCurveTo(0, 0.4, 0, 0.4); c.quadraticCurveTo(0, 0.4, -0.6, 0.8); c.quadraticCurveTo(-1.6, 0, 0, -1.5); c.fill(); c.fillRect(-0.25, 0.4, 0.5, 1);
          } else {
            c.fillStyle = '#d6202a'; c.beginPath(); c.moveTo(0, 1.3); c.quadraticCurveTo(-1.8, -0.2, -0.9, -1.1); c.quadraticCurveTo(-0.3, -1.5, 0, -0.7); c.quadraticCurveTo(0.3, -1.5, 0.9, -1.1); c.quadraticCurveTo(1.8, -0.2, 0, 1.3); c.fill();
          }
          c.restore();
        }
        /* sparkles winking about her head (the hat she wore is gone, at the
           owner's word) */
        var hb = -19.4;
        var tw = function (q) { return run ? 0.45 + 0.5 * Math.abs(Math.sin(g * 1.7 + q * 1.9)) : 0.85; };
        sparkle(c, 9.4, hb - 6.6, 2.2, tw(0)); sparkle(c, -10, hb - 3.4, 1.6, tw(1)); sparkle(c, 8.6, hb + 6.6, 1.4, tw(2)); sparkle(c, -6.4, hb - 9.4, 1.2, tw(3));
      } },
    /* Snow leopard — the ninja: a black mask across her eyes, knotted at
       the back of her head, its two long tails streaming and rippling
       behind her as she runs; two katanas crossed on her back, hilts over
       her shoulders, black lacquered sheaths with the red cord wound at
       the mouth, gold guards, grips bound in diamonds, tucked under a red
       sash knotted at her waist whose ends stream back (asked for by the owner,
       18 Nov 2026; ninja smoke was tried and taken off);
       a darker coat */
    ninja: { pal: { body: ['#7a7f8c', '#4c505c', '#262932'], flipper: ['#6f7480', '#454954', '#23262e'] },
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k;
        /* her gallop stretches her back and carries her head forward and
           back: the katana and strap stretch with her, the mask rides her head */
        var gf = leopardStretch(o) / leopardStretch({ still: true });
        c.save(); c.scale(1, gf);
        /* two katanas crossed on her back (the owner asked for two), the
           hilts up over her shoulders: black lacquered sheaths, the red
           cord wound at each mouth, a gold guard, the grip bound in white
           and black diamonds, a metal cap on the pommel and on each tip;
           rocking a little as she runs */
        c.save(); c.translate(0, 2); c.rotate(run ? Math.sin(g) * 0.04 : 0); c.translate(0, -2);
        var kat = function (k2, sh) {
          var tx = -k2 * 9.4, ty = 19.6, mx = k2 * 6.2, my = -10.4, hx = k2 * 9.6, hy3 = -17.6;
          var ux = hx - mx, uy = hy3 - my, ul = Math.hypot(ux, uy); ux /= ul; uy /= ul;
          var nx = -uy, ny = ux;
          var dx0 = sh ? 1.3 : 0, dy0 = sh ? 1.7 : 0;
          c.lineCap = 'round';
          if (sh) {
            c.strokeStyle = SHD; c.lineWidth = 3; c.beginPath(); c.moveTo(tx + dx0, ty + dy0); c.lineTo(hx + dx0, hy3 + dy0); c.stroke();
            c.fillStyle = SHD; c.beginPath(); c.ellipse(mx + dx0, my + dy0, 2.8, 1.2, Math.atan2(uy, ux) + Math.PI / 2, 0, 6.2832); c.fill();
            return;
          }
          /* the sheath */
          c.strokeStyle = '#0e0f13'; c.lineWidth = 2.7; c.beginPath(); c.moveTo(tx, ty); c.lineTo(mx, my); c.stroke();
          c.strokeStyle = 'rgba(150,160,185,.55)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(tx + nx * 0.7, ty + ny * 0.7); c.lineTo(mx + nx * 0.7, my + ny * 0.7); c.stroke();
          c.fillStyle = '#5e636e'; c.beginPath(); c.arc(tx, ty, 1.45, 0, 6.2832); c.fill();
          c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(tx - 0.4, ty - 0.4, 0.5, 0, 6.2832); c.fill();
          /* the red cord wound below the mouth, and its loose end */
          c.strokeStyle = '#b8262c'; c.lineWidth = 0.55;
          for (var w = 0; w < 3; w++) {
            var wx = mx - ux * (2 + w * 1.05), wy = my - uy * (2 + w * 1.05);
            c.beginPath(); c.moveTo(wx + nx * 1.4, wy + ny * 1.4); c.lineTo(wx - nx * 1.4 - ux * 0.5, wy - ny * 1.4 - uy * 0.5); c.stroke();
          }
          var lx = mx - ux * 5, ly = my - uy * 5, cw = run ? Math.sin(g * 2.6 + k2) * 0.9 : 0.4;
          c.beginPath(); c.moveTo(lx, ly); c.quadraticCurveTo(lx + k2 * 1.6 + cw, ly + 1.4, lx + k2 * 1 + cw * 1.2, ly + 3.2); c.stroke();
          /* the guard */
          var ga = Math.atan2(uy, ux) + Math.PI / 2;
          c.fillStyle = '#6a5520'; c.beginPath(); c.ellipse(mx, my, 2.9, 1.2, ga, 0, 6.2832); c.fill();
          c.fillStyle = '#d8b04a'; c.beginPath(); c.ellipse(mx - ux * 0.2 - nx * 0.1, my - uy * 0.2 - ny * 0.1, 2.3, 0.7, ga, 0, 6.2832); c.fill();
          /* the grip, bound in diamonds, and the pommel cap */
          c.strokeStyle = '#e8e2d0'; c.lineWidth = 2.1; c.beginPath(); c.moveTo(mx + ux * 0.6, my + uy * 0.6); c.lineTo(hx, hy3); c.stroke();
          c.strokeStyle = '#1a1c22'; c.lineWidth = 0.5;
          for (var q = 0; q < 5; q++) {
            var qx = mx + ux * (1.4 + q * 1.15), qy = my + uy * (1.4 + q * 1.15);
            c.beginPath(); c.moveTo(qx + nx * 1, qy + ny * 1); c.lineTo(qx - nx * 1 + ux * 1.1, qy - ny * 1 + uy * 1.1);
            c.moveTo(qx - nx * 1, qy - ny * 1); c.lineTo(qx + nx * 1 + ux * 1.1, qy + ny * 1 + uy * 1.1); c.stroke();
          }
          c.fillStyle = '#c9a040'; c.beginPath(); c.arc(hx, hy3, 1.2, 0, 6.2832); c.fill();
          c.fillStyle = 'rgba(255,245,200,.7)'; c.beginPath(); c.arc(hx - 0.35, hy3 - 0.35, 0.4, 0, 6.2832); c.fill();
        };
        kat(-1, true); kat(1, true);
        kat(-1, false); kat(1, false);
        c.restore();
        /* the strap across her back */
        c.strokeStyle = SHD; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-10.5 + 1, -6 + 1.4); c.quadraticCurveTo(0 + 1, 2 + 1.4, 10.5 + 1, 6 + 1.4); c.stroke();
        c.strokeStyle = '#2a2420'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-10.5, -6); c.quadraticCurveTo(0, 2, 10.5, 6); c.stroke();
        /* the red sash round her waist (the owner's pick), the scabbards
           tucked under it, knotted on her right with both ends streaming
           back as she runs */
        var sw3 = run ? Math.sin(g * 2.4) : 0.3;
        [[5.6, 6.6, 9.6, 18.2, 0], [4.6, 7, 5.6, 20, 1.3]].forEach(function (e) {
          var rb = ribbon(function (t) {
            var wv = (run ? Math.sin(g * 2.6 - t * 3.6 + e[4]) * 1.8 : Math.sin(1 - t * 2.4 + e[4]) * 0.8) * t;
            return [e[0] + (e[2] - e[0]) * t + wv + sw3 * 0.6 * t, e[1] + (e[3] - e[1]) * t];
          }, 10, function (t) { return 1.45 - t * 0.35; });
          ribbonPaint(c, rb, '#d8343a', '#8e1820', 0.6);
        });
        var sash = function (dx, dy) {
          c.beginPath(); c.moveTo(-9.9 + dx, 3.6 + dy); c.quadraticCurveTo(dx, 4.8 + dy, 9.9 + dx, 3.6 + dy);
          c.lineTo(9.9 + dx, 7.3 + dy); c.quadraticCurveTo(dx, 8.5 + dy, -9.9 + dx, 7.3 + dy); c.closePath();
        };
        c.fillStyle = SHD; sash(1.2, 1.6); c.fill();
        var shg = c.createLinearGradient(-10, 0, 10, 0); shg.addColorStop(0, '#ee4a4a'); shg.addColorStop(0.5, '#b8202a'); shg.addColorStop(1, '#5e0a12');
        c.fillStyle = shg; sash(0, 0); c.fill();
        c.save(); sash(0, 0); c.clip();
        c.strokeStyle = 'rgba(60,0,8,.4)'; c.lineWidth = 0.45;
        [5.1, 6.4].forEach(function (fy) { c.beginPath(); c.moveTo(-9.9, fy); c.quadraticCurveTo(0, fy + 1.2, 9.9, fy); c.stroke(); });
        c.strokeStyle = 'rgba(255,190,180,.4)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(-9.9, 3.95); c.quadraticCurveTo(0, 5.15, 9.9, 3.95); c.stroke();
        c.restore();
        /* the knot */
        c.fillStyle = SHD; c.beginPath(); c.ellipse(6, 7, 2.5, 2.1, 0.3, 0, 6.2832); c.fill();
        var kg = c.createRadialGradient(4.4, 4.8, 0.3, 5, 5.6, 2.6); kg.addColorStop(0, '#f05a56'); kg.addColorStop(1, '#8e1820');
        c.fillStyle = kg; c.beginPath(); c.ellipse(5, 5.6, 2.4, 2, 0.3, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(60,0,8,.5)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(3.8, 4.6); c.quadraticCurveTo(5, 5.8, 6.2, 6.8); c.stroke();
        c.restore();
        c.save(); c.translate(0, -29 * (gf - 1));
        /* the mask, a cloth band tied round her head (made a little more
           real at the owner's word, 18 Nov 2026): across her eyes it curves
           with her head and narrows at the sides where it turns away, runs
           back round the edge of her head to a knot at the back, and the
           two tails stream from the knot; dark cloth, lit from the top
           left, with soft folds, her eyes looking out of slits whose edges
           shade them */
        var ey = A.ey, ky = -21.6, HX = 8.9, HY = 8.3, HC = -29;
        var front = function (dx, dy) {
          c.beginPath(); c.moveTo(-8.8 + dx, ey - 0.8 + dy);
          c.quadraticCurveTo(dx, ey - 6.6 + dy, 8.8 + dx, ey - 0.8 + dy);
          c.quadraticCurveTo(9.8 + dx, ey + 1.4 + dy, 8.6 + dx, ey + 3.6 + dy);
          c.quadraticCurveTo(dx, ey + 1.4 + dy, -8.6 + dx, ey + 3.6 + dy);
          c.quadraticCurveTo(-9.8 + dx, ey + 1.4 + dy, -8.8 + dx, ey - 0.8 + dy); c.closePath();
        };
        /* round the sides of her head to the knot */
        var sides = [-1, 1].map(function (k2) {
          var a0 = Math.atan2((ey + 2 - HC) / HY, 8.7 / HX);
          return ribbon(function (t) {
            var an = a0 + (Math.PI / 2 - a0) * t;
            return [k2 * Math.cos(an) * HX * (1 - 0.06 * t), HC + Math.sin(an) * HY - t * 0.4];
          }, 10, function (t) { return 0.95 - t * 0.2; });
        });
        sides.forEach(function (rb) { c.fillStyle = SHD; rb.path(c, 1.1, 1.5); c.fill(); });
        c.fillStyle = SHD; front(1.2, 1.6); c.fill();
        /* the tails, from the knot */
        [-1, 1].forEach(function (k2) {
          var rb = ribbon(function (t) {
            var wv = (run ? Math.sin(g * 2.4 - t * 4.2 + (k2 > 0 ? 1 : 0)) * 2.8 : Math.sin(1.2 - t * 3) * 1.4) * t;
            return [k2 * (1 + t * 6) + wv, ky + t * 20];
          }, 12, function (t) { return 1.25 - t * 0.6; });
          ribbonPaint(c, rb, '#24272f', '#0a0b0e', 0.6);
        });
        sides.forEach(function (rb) { c.fillStyle = '#121318'; rb.path(c, 0, 0); c.fill(); c.save(); rb.path(c, 0, 0); c.clip(); c.fillStyle = '#2a2d36'; rb.path(c, -0.7, -0.6); c.fill(); c.restore(); });
        var mg = c.createLinearGradient(-8, ey - 4, 8, ey + 4); mg.addColorStop(0, '#41454f'); mg.addColorStop(0.5, '#1f2128'); mg.addColorStop(1, '#0a0b0e');
        c.fillStyle = mg; front(0, 0); c.fill();
        c.save(); front(0, 0); c.clip();
        /* soft folds along the cloth, and a crease where it turns away */
        c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 0.45;
        c.beginPath(); c.moveTo(-8.4, ey + 0.8); c.quadraticCurveTo(0, ey - 3.6, 8.4, ey + 0.8); c.stroke();
        c.beginPath(); c.moveTo(-8, ey + 2.6); c.quadraticCurveTo(0, ey - 0.2, 8, ey + 2.6); c.stroke();
        c.strokeStyle = 'rgba(150,160,185,.22)'; c.lineWidth = 0.4;
        c.beginPath(); c.moveTo(-8.4, ey + 0.4); c.quadraticCurveTo(0, ey - 4, 8.4, ey + 0.4); c.stroke();
        [-1, 1].forEach(function (k2) { c.strokeStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.moveTo(k2 * 7.6, ey - 0.6); c.lineTo(k2 * 8.6, ey + 2.6); c.stroke(); });
        c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse(-3, ey - 3.2, 3.6, 0.6, -0.08, 0, 6.2832); c.fill();
        c.restore();
        /* her eyes in the slits */
        [-1, 1].forEach(function (k2) {
          var ex = k2 * A.es;
          c.fillStyle = '#050608'; c.beginPath(); c.ellipse(ex, ey, 2.1, 1.35, k2 * 0.15, 0, 6.2832); c.fill();
          var eg = c.createLinearGradient(ex, ey - 1.1, ex, ey + 1.1); eg.addColorStop(0, '#9fb0bf'); eg.addColorStop(0.45, '#d8e6f0'); eg.addColorStop(1, '#e8f0f6');
          c.fillStyle = eg; c.beginPath(); c.ellipse(ex, ey + 0.1, 1.7, 1.0, k2 * 0.15, 0, 6.2832); c.fill();
          c.fillStyle = '#16181e'; c.beginPath(); c.arc(ex + 0.2, ey + 0.15, 0.6, 0, 6.2832); c.fill();
          c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(ex - 0.15, ey - 0.15, 0.22, 0, 6.2832); c.fill();
        });
        /* the knot at the back of her head */
        c.fillStyle = SHD; c.beginPath(); c.ellipse(1, ky + 1.4, 2.8, 2.1, 0, 0, 6.2832); c.fill();
        [-1, 1].forEach(function (k2) {
          var lg2 = c.createRadialGradient(k2 * 1.4 - 0.5, ky - 0.6, 0.2, k2 * 1.4, ky, 1.8); lg2.addColorStop(0, '#3e424c'); lg2.addColorStop(1, '#0e0f13');
          c.fillStyle = lg2; c.beginPath(); c.ellipse(k2 * 1.5, ky, 1.7, 1.3, k2 * 0.4, 0, 6.2832); c.fill();
        });
        c.fillStyle = '#1a1c22'; c.beginPath(); c.ellipse(0, ky + 0.1, 1.1, 1.2, 0, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(-0.4, ky - 0.4, 0.5, 0, 6.2832); c.fill();
        c.restore();
        /* her ears, standing up over the band as it passes under them (the
           owner, 18 Nov 2026: it hid them), with a little shadow of their own */
        var lys = function (yy) { return yy * leopardStretch(o); };
        c.save(); c.translate(0.8, 1.1); c.globalAlpha = 0.5;
        var keepB = S.body[2], keepM = S.mark; S.body[2] = 'rgba(25,32,48,.6)'; S.mark = 'rgba(25,32,48,0)';
        leopardEars(c, S, lys); S.body[2] = keepB; S.mark = keepM;
        c.globalAlpha = 1; c.restore();
        leopardEars(c, S, lys);
      } },
    /* Compass — the sea captain, sliding on his belly like any penguin
       (a boat he stood in was tried and given up, 18 Nov 2026): his
       captain's coat, navy, with a gold-edged stand collar, a seam and the
       vent down his back, two gold buttons, gold epaulettes, sleeves on his
       flippers with two gold rings at each cuff; a captain's cap fitted to
       his head, seen from above, the white crown over all of it (his
       pocket compass in his hand was tried and taken off, 18 Nov 2026),
       the navy band and gold cord with the anchor, the
       glossy black peak out over his face, and his beak and pipe coming out
       from under it, the pipe with a red fire and plenty of smoke */
    captain: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k;
        c.lineCap = 'round'; c.lineJoin = 'round';
        var HX = 14.5, HY = 13.6, HC = -26;            // his head, as bodyPenguin draws it (a quarter bigger than life)
        /* his captain's coat (the owner, 18 Nov 2026), navy over his back
           below his head: the stand collar, a seam down the back, two gold
           buttons at the waist and the vent between the tails */
        c.save(); c.beginPath(); penguinBody(c, true); c.ellipse(0, HC, HX, HY, 0, 0, 6.2832); c.clip('evenodd');
        var jg = c.createLinearGradient(-20, -18, 20, 26); jg.addColorStop(0, '#3e5c92'); jg.addColorStop(0.5, '#1d3157'); jg.addColorStop(1, '#0b1630');
        c.fillStyle = jg; c.fillRect(-24, -22, 48, 52);
        c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.ellipse(-9, -2, 5, 16, 0.12, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(15, 6, 6, 20, -0.1, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 0.6;
        c.beginPath(); c.moveTo(0, -12); c.lineTo(0, 13); c.stroke();
        c.beginPath(); c.moveTo(-9, -6); c.quadraticCurveTo(-11, 6, -8, 18); c.moveTo(9, -6); c.quadraticCurveTo(11, 6, 8, 18); c.stroke();
        /* the vent: the tails parting a little at the bottom */
        c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.moveTo(0, 12); c.lineTo(-1.8, 28); c.lineTo(1.8, 28); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(150,175,220,.3)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(-0.6, 12.4); c.lineTo(-2.2, 27); c.stroke();
        /* the stand collar round his neck, gold-edged */
        c.strokeStyle = '#122244'; c.lineWidth = 3.4; c.beginPath(); c.ellipse(0, HC, HX + 1.2, HY + 1.2, 0, 0.55, Math.PI - 0.55); c.stroke();
        c.strokeStyle = '#e0b440'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(0, HC, HX + 2.8, HY + 2.8, 0, 0.6, Math.PI - 0.6); c.stroke();
        c.restore();
        [-1, 1].forEach(function (k2) {
          var bxx = k2 * 3.6, byy = 9.6;
          c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(bxx + 0.5, byy + 0.7, 1.3, 0, 6.2832); c.fill();
          var bgr = c.createRadialGradient(bxx - 0.4, byy - 0.4, 0.1, bxx, byy, 1.3); bgr.addColorStop(0, '#fff2b0'); bgr.addColorStop(1, '#a87818');
          c.fillStyle = bgr; c.beginPath(); c.arc(bxx, byy, 1.2, 0, 6.2832); c.fill();
        });
        /* the sleeves on his flippers, navy down to two gold rings at the cuff,
           going with them as they row; only where they show past his body */
        c.save(); c.beginPath(); c.rect(-60, -80, 120, 160); penguinBody(c, true); c.clip('evenodd');
        [-1, 1].forEach(function (k2) {
          c.save(); penguinFlipperPose(c, k2, o, PENG_ANG);
          penguinFlipperPath(c, k2); c.clip();
          var sg = c.createLinearGradient(0, -6, k2 * 16, 8); sg.addColorStop(0, '#34507e'); sg.addColorStop(1, '#14244a');
          c.fillStyle = sg; c.beginPath(); c.moveTo(-2, -12); c.lineTo(k2 * 14.6, -12); c.lineTo(k2 * 14.6, 14); c.lineTo(-2, 14); c.closePath(); c.fill();
          c.strokeStyle = '#e0b440'; c.lineWidth = 0.9;
          [12.6, 14.2].forEach(function (cx2) { c.beginPath(); c.moveTo(k2 * cx2, -12); c.lineTo(k2 * cx2, 14); c.stroke(); });
          c.restore();
        });
        c.restore();
        /* gold epaulettes on his shoulders */
        [-1, 1].forEach(function (k2) {
          c.save(); c.translate(k2 * 12.4, -10.6); c.rotate(k2 * 0.35);
          var fs = run ? Math.sin(g * 2 + k2) * 0.18 : 0;
          for (var q = 0; q < 9; q++) {
            var a2 = -0.95 + q * 0.24 + fs;
            c.strokeStyle = SHD; c.lineWidth = 0.6; c.beginPath(); c.moveTo(k2 * Math.cos(a2) * 3.8 + 1, Math.sin(a2) * 2.4 + 1.3); c.lineTo(k2 * Math.cos(a2) * 6.6 + 1, Math.sin(a2) * 4 + 1.3); c.stroke();
            c.strokeStyle = q % 2 ? '#f0c43c' : '#c9962a'; c.beginPath(); c.moveTo(k2 * Math.cos(a2) * 3.8, Math.sin(a2) * 2.4); c.lineTo(k2 * Math.cos(a2) * 6.6, Math.sin(a2) * 4); c.stroke();
          }
          c.fillStyle = SHD; c.beginPath(); c.ellipse(1, 1.3, 4.4, 2.8, 0, 0, 6.2832); c.fill();
          var eg = c.createRadialGradient(-1.2, -0.9, 0.3, 0, 0, 4.4); eg.addColorStop(0, '#fff2b0'); eg.addColorStop(0.6, '#e0b440'); eg.addColorStop(1, '#9a6a10');
          c.fillStyle = eg; c.beginPath(); c.ellipse(0, 0, 4.2, 2.7, 0, 0, 6.2832); c.fill();
          c.fillStyle = '#1e2a4a'; c.beginPath(); c.ellipse(0, 0, 2.3, 1.4, 0, 0, 6.2832); c.fill();
          c.restore();
        });
        /* the cap, fitted to his head (the owner: the shape of his head),
           seen from above: the white crown over all of it, the navy band and
           gold cord with the anchor at the front, the glossy black peak out
           over his face, and his beak and pipe coming out from under it */
        var cx = 0, cy = HC, CRX = HX + 0.9, CRY = HY + 0.9, fy = cy - CRY + 1.2;
        c.fillStyle = 'rgba(25,32,48,.34)'; c.beginPath(); c.ellipse(cx + 2, cy + 2.6, CRX, CRY, 0, 0, 6.2832); c.fill();
        var beak = function (dx, dy) { c.beginPath(); c.moveTo(-3.6 + dx, fy + 0.6 + dy); c.quadraticCurveTo(dx, fy - 0.6 + dy, 3.6 + dx, fy + 0.6 + dy); c.quadraticCurveTo(2.2 + dx, fy - 8 + dy, dx, fy - 14.6 + dy); c.quadraticCurveTo(-2.2 + dx, fy - 8 + dy, -3.6 + dx, fy + 0.6 + dy); c.closePath(); };
        var bk = (PENGUIN_SP[S.id] || {}).beak || '#f0541c';
        c.fillStyle = 'rgba(25,32,48,.3)'; beak(1, 1.4); c.fill();
        var bkg = c.createLinearGradient(-3, 0, 3, 0); bkg.addColorStop(0, '#ff8a4a'); bkg.addColorStop(0.5, bk); bkg.addColorStop(1, '#a8360c');
        c.fillStyle = bkg; beak(0, 0); c.fill();
        c.strokeStyle = 'rgba(255,220,190,.55)'; c.lineWidth = 0.45; c.beginPath(); c.moveTo(-1.3, fy - 1); c.quadraticCurveTo(-1.2, fy - 8, -0.2, fy - 13.4); c.stroke();
        c.strokeStyle = 'rgba(120,30,0,.4)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(0, fy - 3.4); c.lineTo(0, fy - 12.8); c.stroke();
        var wtg = c.createRadialGradient(cx - 5.4, cy - 5.2, 1, cx, cy, CRX + 1); wtg.addColorStop(0, '#ffffff'); wtg.addColorStop(0.6, '#e8ecf2'); wtg.addColorStop(1, '#a6afbf');
        c.fillStyle = wtg; c.beginPath(); c.ellipse(cx, cy, CRX, CRY, 0, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(100,110,130,.6)'; c.lineWidth = 0.55; c.stroke();
        c.strokeStyle = 'rgba(130,140,160,.5)'; c.lineWidth = 0.5; c.beginPath(); c.ellipse(cx, cy + 0.6, CRX - 4, CRY - 3.6, 0, 0, 6.2832); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(cx - 5.4, cy - 5.4, 4.8, 2.1, -0.5, 0, 6.2832); c.fill();
        var band = function () { c.beginPath(); c.moveTo(-12, fy + 4.4); c.quadraticCurveTo(cx, fy - 2.2, 12, fy + 4.4); c.quadraticCurveTo(cx, fy + 1.6, -12, fy + 4.4); c.closePath(); };
        c.fillStyle = '#1c3054'; band(); c.fill();
        c.strokeStyle = '#e0b440'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-11.2, fy + 3.8); c.quadraticCurveTo(cx, fy - 1.4, 11.2, fy + 3.8); c.stroke();
        var peak = function (dx, dy) { c.beginPath(); c.moveTo(-11 + dx, fy + 2.8 + dy); c.quadraticCurveTo(dx, fy - 8.4 + dy, 11 + dx, fy + 2.8 + dy); c.quadraticCurveTo(dx, fy - 1 + dy, -11 + dx, fy + 2.8 + dy); c.closePath(); };
        c.fillStyle = 'rgba(25,32,48,.32)'; peak(1, 1.6); c.fill();
        var pkg = c.createLinearGradient(0, fy - 6, 0, fy + 2); pkg.addColorStop(0, '#4c515e'); pkg.addColorStop(1, '#07080b');
        c.fillStyle = pkg; peak(0, 0); c.fill();
        c.strokeStyle = 'rgba(190,200,220,.7)'; c.lineWidth = 0.5; peak(0, 0); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-3.4, fy - 2.8, 3.6, 0.7, -0.08, 0, 6.2832); c.fill();
        var ay = fy + 2.4;
        c.fillStyle = '#e0b440'; c.beginPath(); c.ellipse(cx, ay, 2.6, 2.1, 0, 0, 6.2832); c.fill();
        c.fillStyle = '#1c3054'; c.beginPath(); c.ellipse(cx, ay, 1.9, 1.5, 0, 0, 6.2832); c.fill();
        c.strokeStyle = '#f6d260'; c.lineWidth = 0.42;
        c.beginPath(); c.moveTo(cx, ay - 1.1); c.lineTo(cx, ay + 1); c.moveTo(cx - 0.7, ay - 0.5); c.lineTo(cx + 0.7, ay - 0.5); c.stroke();
        c.beginPath(); c.arc(cx, ay + 0.1, 0.85, 0.3, Math.PI - 0.3); c.stroke();
        /* the pipe at the side of his beak, out in front of the peak: a red
           fire in its bowl with little flames licking up and bent back as he
           slides, and plenty of smoke streaming back from it (the owner
           wanted both) */
        var bx = 9.6, by = fy - 9.2;
        var NS = GX.SPARE ? 5 : 9;
        for (k = NS - 1; k >= 0; k--) {
          var p = ((run ? g * 0.3 : 0.15) + k / NS) % 1;
          var px = bx + 1 + p * 10 + Math.sin(p * 5 + k * 1.7) * 2.4 * p, py = by - 2 + p * 26, r = 1.5 + p * 5;
          var pa = 0.9 * (1 - p) * Math.min(1, 0.35 + p * 8);
          /* grey enough to show on the pale ice: white smoke was lost on it */
          glowAt(c, px, py, r, [[0, '232,235,241', 1], [0.55, '160,168,184', 0.8], [1, '130,138,154', 0]], pa, 0.3);
        }
        c.strokeStyle = SHD; c.lineWidth = 1.4; c.beginPath(); c.moveTo(1.8 + 1, fy - 7.6 + 1.3); c.lineTo(bx - 1 + 1, by + 0.4 + 1.3); c.stroke();
        c.strokeStyle = '#5a3418'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(1.8, fy - 7.6); c.lineTo(bx - 1, by + 0.4); c.stroke();
        c.strokeStyle = 'rgba(200,150,100,.5)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(2, fy - 8.1); c.lineTo(bx - 1.2, by - 0.2); c.stroke();
        c.fillStyle = SHD; c.beginPath(); c.arc(bx + 1, by + 1.4, 2.3, 0, 6.2832); c.fill();
        var pg = c.createRadialGradient(bx - 0.6, by - 0.6, 0.2, bx, by, 2.3); pg.addColorStop(0, '#b07a40'); pg.addColorStop(1, '#4a2810');
        c.fillStyle = pg; c.beginPath(); c.arc(bx, by, 2.2, 0, 6.2832); c.fill();
        /* the fire: a red glow, the coals, the flames */
        var fl = run ? 0.8 + 0.2 * Math.sin(g * 9) : 0.9;
        var glow = c.createRadialGradient(bx, by, 0.3, bx, by, 6 * fl);
        glow.addColorStop(0, 'rgba(255,90,30,' + (0.55 * fl).toFixed(3) + ')'); glow.addColorStop(1, 'rgba(255,60,20,0)');
        c.fillStyle = glow; c.beginPath(); c.arc(bx, by, 6 * fl, 0, 6.2832); c.fill();
        var coal = c.createRadialGradient(bx - 0.3, by - 0.3, 0.1, bx, by, 1.5); coal.addColorStop(0, '#ffe27a'); coal.addColorStop(0.45, '#ff6a1c'); coal.addColorStop(1, '#b8160e');
        c.fillStyle = coal; c.beginPath(); c.arc(bx, by, 1.45, 0, 6.2832); c.fill();
        c.save(); c.translate(bx, by); c.rotate(run ? 2.3 : 0.15);
        [[-0.8, 0.9, 0], [0.7, 0.8, 1.9], [0, 1.25, 3.7]].forEach(function (f) {
          var h = (2.6 + 1.4 * f[1]) * (run ? 0.75 + 0.35 * Math.abs(Math.sin(g * 7 + f[2])) : 1), w = 0.95 * f[1];
          var flame = function (sc) { c.beginPath(); c.moveTo(f[0] - w * sc, -0.4); c.quadraticCurveTo(f[0] - w * sc * 1.1, -h * 0.55 * sc, f[0], -h * sc); c.quadraticCurveTo(f[0] + w * sc * 1.1, -h * 0.55 * sc, f[0] + w * sc, -0.4); c.closePath(); };
          c.fillStyle = '#e8261c'; flame(1); c.fill();
          c.fillStyle = '#ff9a2a'; flame(0.68); c.fill();
          c.fillStyle = '#ffe27a'; flame(0.36); c.fill();
        });
        c.restore();
      } },
    /* Owl — the wizard: her purple hat on her head, the round brim
       covering it, the tall pointed crown rising from it and thrown back over a
       shoulder like the elf's (WIZ_FLING), waving as she runs, shaded and
       creased, a gold band under its foot, a star and a crescent moon on
       it, sparkles circling her, and magic dust left behind her wings as
       she flies */
    wizard: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k;
        /* magic dust left behind her wings as she flies (the owner, 18 Nov
           2026: shed along the wings' back edges, not only off the tips):
           motes of gold and violet and little four-point stars, born all
           along each wing's trailing edge, drifting back, swinging away from
           her turn, twinkling and fading as they go, over a faint violet
           veil. The edge follows the wing's beat as bodyOwl draws it
           (owlWing's trailing points, the hand swept as it sweeps, at 0.8).
           Looks only: not at low effects. No randomness: seeded by index. */
        if (run && !GX.SPARE) {
          var tn2 = clamp((o && o.turn) || 0, -1, 1);
          var fl = Math.sin(g * 0.55) * (0.6 + 0.4 * Math.sin(g * 0.11)), up2 = Math.max(0, fl);
          var span2 = 1 - 0.22 * up2, sw2 = 0.42 * up2, cs2 = Math.cos(sw2), sn2 = Math.sin(sw2);
          /* the trailing edge, wing tip to body, in the wing's own frame */
          var EDGE = [[49.5, 7.5], [46, 8.5], [45.5, 11], [41.5, 11.5], [40, 14], [35, 14.5], [28, 15.5], [20, 16], [12, 14.5], [6.5, 10]].map(function (p) {
            if (p[0] <= 28) return [p[0] * 0.8, p[1] * 0.8];
            var dx = (p[0] - 28) * span2, dy = p[1] + 10.5;
            return [(28 + dx * cs2 - dy * sn2 * 0.25) * 0.8, (-10.5 + dx * sn2 + dy * cs2) * 0.8];
          });
          var edgeAt = function (u) {                 // u 0 at the tip, 1 at the body
            var f = u * (EDGE.length - 1), j = Math.min(EDGE.length - 2, Math.floor(f)), t = f - j;
            return [EDGE[j][0] + (EDGE[j + 1][0] - EDGE[j][0]) * t, EDGE[j][1] + (EDGE[j + 1][1] - EDGE[j][1]) * t];
          };
          /* gold and violet, deep enough to show on snow as well as at night */
          var COLS = ['255,196,40', '168,96,255', '255,226,120', '124,72,230'];
          var star4 = function (x, y, r, col, al) {
            c.fillStyle = 'rgba(' + col + ',' + al.toFixed(3) + ')';
            c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r);
            c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
          };
          var LEN = 55, N = 34;             // well back behind her (the owner: further back)
          [-1, 1].forEach(function (k2) {
            /* the veil: the trailing edge drawn back and fading */
            var gl = c.createLinearGradient(0, 8, 0, 8 + LEN * 0.75);
            gl.addColorStop(0, 'rgba(150,100,255,.15)'); gl.addColorStop(1, 'rgba(150,100,255,0)');
            c.fillStyle = gl; c.beginPath();
            EDGE.forEach(function (p, j) { if (j) c.lineTo(k2 * p[0], p[1]); else c.moveTo(k2 * p[0], p[1]); });
            for (var j = EDGE.length - 1; j >= 0; j--) c.lineTo(k2 * EDGE[j][0] - tn2 * 12, EDGE[j][1] + LEN * 0.7 * (0.6 + 0.4 * (1 - j / (EDGE.length - 1))));
            c.closePath(); c.fill();
            for (var i = 0; i < N; i++) {
              var seed = Math.sin((i + 1) * 12.9898 + (k2 > 0 ? 78.2 : 0)) * 43758.5453; seed -= Math.floor(seed);
              var u = ((i * 0.618 + seed * 0.3) % 1) * 0.92;
              var age = (g * 0.3 + seed + i / N) % 1;
              var e = edgeAt(u);
              var px = k2 * e[0] - tn2 * age * age * 16 + Math.sin(g * 1.3 + i * 2.1) * age * 3.2;
              var py = e[1] + 0.8 + age * LEN * (0.7 + seed * 0.5);
              var al = Math.pow(1 - age, 0.7) * (0.6 + 0.4 * Math.abs(Math.sin(g * 2.2 + i * 1.7)));
              var sz = (1 - age * 0.55) * (0.8 + seed * 1.0);
              var col = COLS[i % COLS.length];
              if (i % 3 === 0) star4(px, py, sz * 2.4, col, al);
              else {
                c.fillStyle = 'rgba(' + col + ',' + (al * 0.3).toFixed(3) + ')';
                c.beginPath(); c.arc(px, py, sz * 1.9, 0, 6.2832); c.fill();
                c.fillStyle = 'rgba(' + col + ',' + al.toFixed(3) + ')';
                c.beginPath(); c.arc(px, py, sz, 0, 6.2832); c.fill();
              }
            }
          });
        }
        var bx = 0, by = A.hy + 8.4;
        /* the hat on her head, its round brim over all of it (the owner,
           18 Nov 2026: smaller on her head it looked strange, then it hung on
           her back by two gold cords; the round brim, 14 by 11, not a flat
           oval, then went back on her head); drawn at its own size, scaled
           about where it sits */
        var HK = 0.9, HYB = A.hy - 1;
        c.save(); c.translate(bx, HYB); c.scale(HK, HK); c.translate(-bx, -by);
        c.fillStyle = SHD; c.beginPath(); c.ellipse(bx + 1.5, by + 2, 14.4, 11.4, 0, 0, 6.2832); c.fill();
        var bg = c.createRadialGradient(-4, by - 3, 1, 0, by, 14); bg.addColorStop(0, '#6a50c8'); bg.addColorStop(1, '#2a1c66');
        c.fillStyle = bg; c.beginPath(); c.ellipse(bx, by, 14, 11, 0, 0, 6.2832); c.fill();
        /* the brim shaded as felt in the sun from the top left (the owner,
           18 Nov 2026: a few shadows on the hat): its edge darker toward the
           bottom right and catching the light at the top left */
        c.save(); c.beginPath(); c.ellipse(bx, by, 14, 11, 0, 0, 6.2832); c.clip();
        c.strokeStyle = 'rgba(14,6,40,.45)'; c.lineWidth = 3.2;
        c.beginPath(); c.ellipse(bx - 1.3, by - 1.5, 14, 11, 0, 0, 6.2832); c.stroke();
        c.strokeStyle = 'rgba(190,170,255,.28)'; c.lineWidth = 1.6;
        c.beginPath(); c.ellipse(bx + 1.1, by + 1.3, 14, 11, 0, 0, 6.2832); c.stroke();
        c.restore();
        c.fillStyle = 'rgba(255,220,120,.85)';
        for (k = 0; k < 9; k++) { var a = k / 9 * 6.2832 + 0.3; c.beginPath(); c.arc(Math.cos(a) * 11.6, by + Math.sin(a) * 9.2, 0.45, 0, 6.2832); c.fill(); }
        /* the point thrown over a shoulder the way the elf's is (the owner,
           18 Nov 2026): to the side away from her turn, easing across and
           staying there while she runs straight, waving more toward the tip */
        var side = 1;
        if (run) {
          var tn = (o && o.turn) || 0;
          if (tn > 0.1) WIZ_AIM = -1; else if (tn < -0.1) WIZ_AIM = 1;
          WIZ_FLING += (WIZ_AIM - WIZ_FLING) * 0.14;
          side = WIZ_FLING;
        }
        var ph = run ? g * 1.7 : 1.1, be = 0.98 * side + (run ? Math.sin(g) * 0.06 : 0), dx0 = Math.sin(be), dy0 = Math.cos(be);
        var rb = ribbon(function (t) {
          var wv = 3.6 * Math.pow(t, 1.3) * Math.sin(ph - t * 3.4), dr = 6 * t * t;
          return [bx + 1.2 * side + dx0 * 22 * t + dy0 * wv, by - 0.6 + dy0 * 22 * t - dx0 * wv + dr];
        }, 14, function (t) { return 7 * Math.pow(1 - t, 0.9) + 0.4; });
        /* the gold band round the crown's foot, laid under the crown so the
           point swinging over it covers it (the owner, 18 Nov 2026: drawn on
           top, it showed over the moving point) */
        c.strokeStyle = '#e0b440'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(bx, by + 0.8, 6.8, 4.8, 0, 0.15, Math.PI - 0.15); c.stroke();
        /* the crown's shadow cast on the brim, toward the bottom right */
        c.save(); c.beginPath(); c.ellipse(bx, by, 14, 11, 0, 0, 6.2832); c.clip();
        c.fillStyle = 'rgba(14,6,40,.4)'; rb.path(c, 2.6, 3.2); c.fill();
        c.restore();
        ribbonPaint(c, rb, '#5a40b0', '#2c1c70', 1.4);
        /* creases across the soft crown where it bends, each a dark fold
           with a little light along its upper edge */
        c.save(); rb.path(c, 0, 0); c.clip();
        [3, 7, 11].forEach(function (i) {
          var m = rb.mid[i], nx = -m[3], ny = m[2], ww = m[4] + 0.6, bw = 1.2;
          c.strokeStyle = 'rgba(14,6,40,.6)'; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(m[0] + nx * ww, m[1] + ny * ww); c.quadraticCurveTo(m[0] + m[2] * bw, m[1] + m[3] * bw, m[0] - nx * ww, m[1] - ny * ww); c.stroke();
          c.strokeStyle = 'rgba(200,180,255,.35)'; c.lineWidth = 0.6;
          c.beginPath(); c.moveTo(m[0] + nx * ww - m[2] * 0.7, m[1] + ny * ww - m[3] * 0.7); c.quadraticCurveTo(m[0] + m[2] * (bw - 0.7), m[1] + m[3] * (bw - 0.7), m[0] - nx * ww - m[2] * 0.7, m[1] - ny * ww - m[3] * 0.7); c.stroke();
        });
        c.restore();
        c.strokeStyle = 'rgba(200,180,255,.35)'; c.lineWidth = 0.8; c.beginPath();
        for (k = 2; k < 11; k++) { var m = rb.mid[k], lx = m[0] - m[3] * m[4] * 0.5, ly = m[1] + m[2] * m[4] * 0.5; if (k === 2) c.moveTo(lx, ly); else c.lineTo(lx, ly); }
        c.stroke();
        var m5 = rb.mid[6]; star5(c, m5[0], m5[1], 1.8, '#ffd23a');
        var m9 = rb.mid[10];
        c.fillStyle = '#ffe48a'; c.beginPath(); c.arc(m9[0], m9[1], 1.4, 0, 6.2832); c.fill();
        c.fillStyle = '#4a33a0'; c.beginPath(); c.arc(m9[0] + 0.6, m9[1] - 0.4, 1.2, 0, 6.2832); c.fill();
        c.restore();
        for (k = 0; k < 4; k++) {
          var sa = (run ? g * 1.2 : 0.4) + k * 1.571;
          sparkle(c, Math.cos(sa) * 17, A.hy + 9 + Math.sin(sa) * 13, 1.7, run ? 0.55 + 0.4 * Math.abs(Math.sin(g * 2 + k)) : 0.9);
        }
      } },
    /* Walrus — the gentleman: a black top hat on the crown of his head,
       seen from above, tipped back so a sliver of its front shows with its
       grey band; a gold monocle on its chain,
       swinging as he runs; his moustache waxed and curled at the ends */
    gent: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k;
        /* the top hat on the crown of his head, seen from straight above as
           the hill sees everything (the owner, 18 Nov 2026: bigger, and a
           cylinder lying down his back looked strange): a round brim, the
           crown's top a smaller circle over it, set a little back because
           the hat is tipped back, so a sliver of its front shows with the
           grey silk band round its foot (a red band read as a mouth under
           the moustache); the tall crown throws a long shadow to the bottom
           right. Clear of the moustache and the eyes. */
        var hx = 0, hy = A.hy + 10, BR = 14, BRY = 11, CR = 8.4, CRY = 7.4, LEAN = 5;
        var crownHull = function (dx, dy) {
          c.beginPath();
          c.ellipse(hx + dx, hy + dy, CR, CRY, 0, Math.PI, 2 * Math.PI);
          c.lineTo(hx + CR + dx, hy + LEAN + dy);
          c.ellipse(hx + dx, hy + LEAN + dy, CR, CRY, 0, 0, Math.PI);
          c.closePath();
        };
        /* the brim's shadow on his head and back */
        c.fillStyle = SHD; c.beginPath(); c.ellipse(hx + 1.6, hy + 2, BR, BRY, 0, 0, 6.2832); c.fill();
        /* the brim: black felt, its edge rolled and catching the light at
           the top left, darker toward the bottom right */
        var brg = c.createRadialGradient(hx - 5, hy - 4, 1, hx, hy, BR);
        brg.addColorStop(0, '#4a4d58'); brg.addColorStop(1, '#16171c');
        c.fillStyle = brg; c.beginPath(); c.ellipse(hx, hy, BR, BRY, 0, 0, 6.2832); c.fill();
        c.save(); c.beginPath(); c.ellipse(hx, hy, BR, BRY, 0, 0, 6.2832); c.clip();
        c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2.4;
        c.beginPath(); c.ellipse(hx - 1, hy - 1.2, BR, BRY, 0, 0, 6.2832); c.stroke();
        c.strokeStyle = 'rgba(200,205,220,.35)'; c.lineWidth = 1.1;
        c.beginPath(); c.ellipse(hx + 0.8, hy + 0.9, BR - 0.4, BRY - 0.4, 0, 3.3, 5.2); c.stroke();
        /* the tall crown's shadow lying across the brim, long, to the bottom right */
        c.fillStyle = 'rgba(0,0,0,.45)'; crownHull(3.4, 4.2); c.fill();
        c.restore();
        /* the crown's front, the sliver that shows: silk, lit at the left */
        var sg = c.createLinearGradient(hx - CR, 0, hx + CR, 0);
        sg.addColorStop(0, '#5a5e6c'); sg.addColorStop(0.35, '#2a2c35'); sg.addColorStop(1, '#0e0f13');
        c.fillStyle = sg; crownHull(0, 0); c.fill();
        /* the grey silk band round its foot, showing on the front */
        c.save(); crownHull(0, 0); c.clip();
        var bdg = c.createLinearGradient(hx - CR, 0, hx + CR, 0);
        bdg.addColorStop(0, '#b4b9c6'); bdg.addColorStop(0.4, '#8a8f9c'); bdg.addColorStop(1, '#4a4e58');
        c.fillStyle = bdg; c.beginPath();
        c.ellipse(hx, hy, CR, CRY, 0, Math.PI, 2 * Math.PI);
        c.lineTo(hx + CR, hy + LEAN * 0.38);
        c.ellipse(hx, hy + LEAN * 0.38, CR, CRY, 0, 0, Math.PI);
        c.closePath(); c.fill();
        c.restore();
        /* the crown's top, black silk with a soft sheen up to the left */
        var tg = c.createRadialGradient(hx - 3, hy + LEAN - 3, 0.4, hx, hy + LEAN, CR);
        tg.addColorStop(0, '#5c606e'); tg.addColorStop(0.55, '#2a2c35'); tg.addColorStop(1, '#15161b');
        c.fillStyle = tg; c.beginPath(); c.ellipse(hx, hy + LEAN, CR, CRY, 0, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 0.9;
        c.beginPath(); c.ellipse(hx, hy + LEAN, CR - 1.6, CRY - 1.6, 0, 3.5, 4.7); c.stroke();
        c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 0.6;
        c.beginPath(); c.ellipse(hx, hy + LEAN, CR - 0.3, CRY - 0.3, 0, 0, 6.2832); c.stroke();
        /* the moustache */
        var my = A.hy - A.hr * 0.55;
        [-1, 1].forEach(function (k2) {
          var mo = function (dx, dy) {
            c.beginPath(); c.moveTo(dx, my - 1.6 + dy);
            c.quadraticCurveTo(k2 * 6 + dx, my - 2.4 + dy, k2 * 10 + dx, my + 0.4 + dy);
            c.quadraticCurveTo(k2 * 6 + dx, my + 3.4 + dy, dx, my + 1.8 + dy); c.closePath();
          };
          c.fillStyle = SHD; mo(1.1, 1.5); c.fill();
          var mg = c.createLinearGradient(0, my - 2, 0, my + 3); mg.addColorStop(0, '#6a4428'); mg.addColorStop(1, '#2e1a0e');
          c.fillStyle = mg; mo(0, 0); c.fill();
          c.strokeStyle = SHD; c.lineWidth = 1.1; c.lineCap = 'round';
          c.beginPath(); c.moveTo(k2 * 9.6 + 1, my + 0.6 + 1.4); c.quadraticCurveTo(k2 * 13.4 + 1, my + 0.2 + 1.4, k2 * 12.6 + 1, my - 3.2 + 1.4); c.quadraticCurveTo(k2 * 11.6 + 1, my - 4.6 + 1.4, k2 * 10.8 + 1, my - 3.4 + 1.4); c.stroke();
          c.strokeStyle = '#3a2416'; c.lineWidth = 1;
          c.beginPath(); c.moveTo(k2 * 9.6, my + 0.6); c.quadraticCurveTo(k2 * 13.4, my + 0.2, k2 * 12.6, my - 3.2); c.quadraticCurveTo(k2 * 11.6, my - 4.6, k2 * 10.8, my - 3.4); c.stroke();
          c.strokeStyle = 'rgba(200,150,110,.45)'; c.lineWidth = 0.4;
          for (var q = 1; q < 5; q++) { c.beginPath(); c.moveTo(k2 * q * 1.8, my - 0.8); c.lineTo(k2 * (q * 1.8 + 1.4), my + 1); c.stroke(); }
        });
        /* the monocle and its chain */
        var ex = A.es, ey = A.ey, sw = run ? Math.sin(g * 2) * 2.6 : 0;
        c.strokeStyle = SHD; c.lineWidth = 0.9; c.setLineDash([0.9, 0.7]);
        c.beginPath(); c.moveTo(ex + 2.4 + 1, ey + 2.6 + 1.4); c.quadraticCurveTo(ex + 6 + sw + 1, ey + 10 + 1.4, ex - 1 + 1, ey + 16 + 1.4); c.stroke();
        c.strokeStyle = '#e0b440'; c.lineWidth = 0.8;
        c.beginPath(); c.moveTo(ex + 2.4, ey + 2.6); c.quadraticCurveTo(ex + 6 + sw, ey + 10, ex - 1, ey + 16); c.stroke();
        c.setLineDash([]);
        c.strokeStyle = SHD; c.lineWidth = 1.4; c.beginPath(); c.arc(ex + 1, ey + 1.4, 3.6, 0, 6.2832); c.stroke();
        c.fillStyle = 'rgba(200,230,255,.3)'; c.beginPath(); c.arc(ex, ey, 3.3, 0, 6.2832); c.fill();
        var rg = c.createLinearGradient(ex - 3, ey - 3, ex + 3, ey + 3); rg.addColorStop(0, '#fff2b0'); rg.addColorStop(0.5, '#e0b440'); rg.addColorStop(1, '#8a5a10');
        c.strokeStyle = rg; c.lineWidth = 1.2; c.beginPath(); c.arc(ex, ey, 3.5, 0, 6.2832); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 0.7; c.beginPath(); c.arc(ex, ey, 2.2, 3.6, 4.5); c.stroke();
      } },

    /* Narwhal — the unicorn: pastel, her tusk become a unicorn's horn
       twisted in rainbow bands, a rainbow spout from her blowhole every so
       often, and sparkles twinkling round her */
    unicorn: { pal: { body: ['#d6a8e6', '#a874c4', '#6a3f8a'], flipper: ['#a8c8f0', '#6c92cc', '#3e5a8c'] },
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k;
        var cols = ['#ff5a5a', '#ffb43a', '#ffe14a', '#5ad06a', '#4aa8ff', '#9a6aff'];
        /* her blow, in the colours of the rainbow (the owner, 18 Nov 2026;
           the rainbow mane down her back was taken off) */
        drawSpout(c, o, true);
        /* the horn over the tusk, in its own frame */
        c.save(); c.translate(-2.2, -41); c.rotate(-0.04);
        var horn = function (dx, dy) { c.beginPath(); c.moveTo(-2.7 + dx, 2 + dy); c.lineTo(2.7 + dx, 2 + dy); c.lineTo(0.7 + dx, -27.5 + dy); c.quadraticCurveTo(dx, -29 + dy, -0.7 + dx, -27.5 + dy); c.closePath(); };
        c.fillStyle = SHD; horn(1.3, 1.6); c.fill();
        c.fillStyle = '#fff6f0'; horn(0, 0); c.fill();
        c.save(); horn(0, 0); c.clip();
        for (k = 0; k < 12; k++) {
          var yy = 2 - k * 2.6;
          c.fillStyle = cols[k % 6]; c.beginPath(); c.moveTo(-4, yy); c.lineTo(4, yy - 2.2); c.lineTo(4, yy - 3.6); c.lineTo(-4, yy - 1.4); c.closePath(); c.fill();
        }
        var hs = c.createLinearGradient(-2.7, 0, 2.7, 0); hs.addColorStop(0, 'rgba(255,255,255,.55)'); hs.addColorStop(0.4, 'rgba(255,255,255,0)'); hs.addColorStop(1, 'rgba(60,20,90,.35)');
        c.fillStyle = hs; c.fillRect(-4, -30, 8, 33);
        c.restore();
        sparkle(c, 0, -29, 2.4, run ? 0.5 + 0.5 * Math.abs(Math.sin(g * 2.5)) : 0.95);
        c.restore();
        /* sparkles round her */
        [[11, -18], [-12, -6], [10, 10], [-9, 20], [13, 24]].forEach(function (p, q) {
          sparkle(c, p[0], p[1], 1.4 + (q % 2) * 0.5, run ? 0.35 + 0.6 * Math.abs(Math.sin(g * 1.3 + q * 1.7)) : 0.8);
        });
      } },
    /* Reindeer — with Father Christmas on his back: red coat and hat with
       its white trim and bobble, his beard, the reins to the antlers, a
       sack of presents behind him; the reindeer's nose glows red */
    santa: {
      /* Father Christmas riding the reindeer, big enough to read at a
         glance (the owner, 17 Nov 2026: he was small, and held the
         reindeer by a string to its nose). From straight above: the hat
         with its fur brim and its tip and bobble flopping back, the beard
         spread over his chest, the red coat with white fur round its hem,
         his arms out holding the reins, which run to the
         antlers and are a string of Christmas-tree lights (the owner's
         idea); his legs astride it, knees bent down its flanks, boots
         toe-ahead; the sack of
         presents on the rump; a collar of bells round its neck and its
         nose glowing. While it runs he bobs with the stride, the bobble and
         the bells swing, the lights twinkle one after another and the
         string tightens and slackens, the sack bounces. A portrait
         (o.still) holds still. */
      paint: function (c, S, A, o) {
        var g = (o && !o.still) ? (o.gait || 0) : 0, run = (o && !o.still) ? 1 : 0;
        var bob = run * Math.sin(g * 2) * 0.9, sway = run * Math.sin(g) * 0.05;
        var swing = run * Math.sin(g * 1.3 + 0.6) * 0.45, sag = 2.8 + run * Math.sin(g * 2 + 1) * 1.6;
        var K = 1.55, sy = -1 + bob, k;
        /* the collar of bells round the neck */
        c.strokeStyle = '#a81c22'; c.lineWidth = 3; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-8.5, -25); c.quadraticCurveTo(0, -20.5, 8.5, -25); c.stroke();
        for (k = -1; k <= 1; k++) {
          var bx = k * 5.6, by = -22.2 - Math.abs(k) * 1.4, ba = run * Math.sin(g * 2.6 + k) * 0.6;
          c.save(); c.translate(bx, by); c.rotate(ba);
          var bg = c.createRadialGradient(-0.6, 0.4, 0.2, 0, 1.2, 2.2); bg.addColorStop(0, '#fff2a0'); bg.addColorStop(1, '#c08a10');
          c.fillStyle = bg; c.beginPath(); c.arc(0, 1.4, 1.9, 0, 6.2832); c.fill();
          c.fillStyle = '#5a3a08'; c.beginPath(); c.arc(0, 2.6, 0.5, 0, 6.2832); c.fill();
          c.restore();
        }
        /* the sack on the rump, bouncing, presents showing at its mouth */
        var sb = 1 + run * Math.sin(g * 2 + 0.7) * 0.05;
        c.save(); c.translate(0, 26 + bob * 0.6); c.scale(sb, 2 - sb);
        dropShadow(c, 0, 0, 10.5, 11);
        /* green, with a gold cord and gold stars, so it stands out from
           the reindeer's brown (the owner: it looked like the reindeer) */
        var sg = c.createRadialGradient(-3.5, -3, 1, 0, 0, 12); sg.addColorStop(0, '#3fb062'); sg.addColorStop(0.6, '#1f7a3e'); sg.addColorStop(1, '#0f4a24');
        c.fillStyle = sg;
        c.beginPath(); c.moveTo(-8, -8); c.quadraticCurveTo(-12, 2, -9, 9); c.quadraticCurveTo(0, 14, 9, 9); c.quadraticCurveTo(12, 2, 8, -8); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(10,40,20,.45)'; c.lineWidth = 0.7;
        c.beginPath(); c.moveTo(-5, -4); c.quadraticCurveTo(-2, 3, -4, 9); c.moveTo(4, -5); c.quadraticCurveTo(6, 2, 4, 9); c.stroke();
        c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(3.5, 4, 6, 6.5, 0, 0, 6.2832); c.fill();
        [[-4.6, 2, 1.6], [3.8, 6.2, 1.3], [-1, 7.4, 1.1], [5.2, -1.4, 1]].forEach(function (st) {
          c.fillStyle = '#f0c43c'; c.beginPath();
          for (var q = 0; q < 10; q++) { var a = q / 10 * 6.2832 - Math.PI / 2, rr = q % 2 ? st[2] * 0.45 : st[2]; c.lineTo(st[0] + Math.cos(a) * rr, st[1] + Math.sin(a) * rr); }
          c.closePath(); c.fill();
        });
        /* the presents showing at its mouth, ribbons and bows */
        [['#e23a3a', '#f0c43c', -6.2, -11, 5.6, 5], ['#2f7fe0', '#e8eef6', 0.6, -12.6, 5.4, 5.2], ['#9a4fe0', '#f0c43c', -2.2, -8.6, 5, 4.2], ['#f6f6f2', '#e23a3a', 3.6, -9.4, 4.4, 4]].forEach(function (b) {
          c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(b[2] + 0.8, b[3] + 0.9, b[4], b[5]);
          c.fillStyle = b[0]; c.fillRect(b[2], b[3], b[4], b[5]);
          c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(b[2], b[3], b[4], 1);
          c.fillStyle = b[1]; c.fillRect(b[2] + b[4] / 2 - 0.6, b[3], 1.2, b[5]); c.fillRect(b[2], b[3] + b[5] / 2 - 0.6, b[4], 1.2);
          c.beginPath(); c.ellipse(b[2] + b[4] / 2 - 1.1, b[3] + b[5] / 2, 1.2, 0.7, 0.5, 0, 6.2832); c.ellipse(b[2] + b[4] / 2 + 1.1, b[3] + b[5] / 2, 1.2, 0.7, -0.5, 0, 6.2832); c.fill();
        });
        c.strokeStyle = '#f0c43c'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-8.4, -6.5); c.quadraticCurveTo(0, -4, 8.4, -6.5); c.stroke();
        c.fillStyle = '#f0c43c'; c.beginPath(); c.arc(6.6, -5.2, 1.2, 0, 6.2832); c.arc(7.6, -3.2, 0.9, 0, 6.2832); c.fill();
        c.restore();
        /* his legs astride the reindeer: red trousers out from under the
           coat over its back, the knees bent down its flanks, black boots
           with a fur cuff, toes pointing ahead; running, his heels tap its
           sides by turns, urging it on (the owner wanted legs again, but
           not the boots that hung straight down before) */
        [-1, 1].forEach(function (k) {
          /* seen from above, a rider's thigh runs FORWARD from the hip to
             the knee, the most forward point; the shin drops from it and
             the boot hangs under the knee, toe ahead (drawn the other way
             round, the knee looked bent backwards) */
          var kick = run * Math.sin(g * 2 + (k > 0 ? 0 : Math.PI)) * 1.2;
          var hip = [k * 8, 7 + bob], knee = [k * 17.5, -5 + bob * 0.7], ank = [k * 19, 1 + kick + bob * 0.5];
          c.lineCap = 'round';
          /* the shin and the boot first: they are lower, under the thigh */
          c.strokeStyle = 'rgba(30,40,60,.26)'; c.lineWidth = 4.8;
          c.beginPath(); c.moveTo(knee[0] + 1.8, knee[1] + 2.4); c.lineTo(ank[0] + 1.8, ank[1] + 2.4); c.stroke();
          c.strokeStyle = '#a81820'; c.lineWidth = 4.1;
          c.beginPath(); c.moveTo(knee[0], knee[1]); c.lineTo(ank[0], ank[1]); c.stroke();
          c.save(); c.translate(ank[0], ank[1]); c.rotate(-k * 0.1); c.scale(1.12, 1.12);
          c.fillStyle = 'rgba(30,40,60,.26)'; c.beginPath(); c.ellipse(1.6, -1.4, 3, 5, 0, 0, 6.2832); c.fill();
          var bg3 = c.createRadialGradient(-k * 0.8, -3, 0.4, 0, -2, 5); bg3.addColorStop(0, '#4a4e5a'); bg3.addColorStop(1, '#0e1016');
          c.fillStyle = bg3;
          c.beginPath(); c.moveTo(-2.5, 1.2); c.quadraticCurveTo(-2.8, -4.6, 0, -6.6); c.quadraticCurveTo(2.8, -4.6, 2.5, 1.2); c.closePath(); c.fill();
          c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-k * 0.9, -3.9, 0.7, 1.6, 0, 0, 6.2832); c.fill();
          c.fillStyle = '#f6f6f2'; c.beginPath(); c.ellipse(0, 1.2, 3.3, 1.6, 0, 0, 6.2832); c.fill();
          c.fillStyle = 'rgba(160,178,200,.45)'; c.beginPath(); c.ellipse(0.6, 1.7, 2, 0.8, 0, 0, 6.2832); c.fill();
          c.restore();
          /* the thigh over it, from under the coat forward to the knee */
          c.strokeStyle = 'rgba(30,40,60,.26)'; c.lineWidth = 5.8;
          c.beginPath(); c.moveTo(hip[0] + 1.8, hip[1] + 2.6); c.lineTo(knee[0] + 1.8, knee[1] + 2.6); c.stroke();
          var tg = c.createLinearGradient(hip[0], hip[1], knee[0], knee[1]); tg.addColorStop(0, '#9a141c'); tg.addColorStop(1, '#e0383a');
          c.strokeStyle = tg; c.lineWidth = 5.3;
          c.beginPath(); c.moveTo(hip[0], hip[1]); c.lineTo(knee[0], knee[1]); c.stroke();
          c.fillStyle = '#e0383a'; c.beginPath(); c.arc(knee[0], knee[1], 2.75, 0, 6.2832); c.fill();
          c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(knee[0] - 0.8, knee[1] - 0.9, 1, 0, 6.2832); c.fill();
          c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(hip[0] - k * 0.4, hip[1] - 2); c.lineTo(knee[0] - k * 0.6, knee[1] - 1.8); c.stroke();
        });
        /* Father Christmas himself */
        var hands = [];
        c.save(); c.translate(0, sy); c.rotate(sway); c.scale(K, K);
        /* shadows, toward the bottom right as from the hill's sun, so his
           shape reads from straight above (the owner, 17 Nov 2026): his
           whole figure on the reindeer's back first */
        c.fillStyle = 'rgba(25,32,48,.32)';
        c.beginPath(); c.ellipse(2.4, 2.4, 9.6, 10.6, 0.08, 0, 6.2832); c.fill();
        c.beginPath(); c.ellipse(2.2, -9.6, 5.6, 6.4, 0, 0, 6.2832); c.fill();
        var cg = c.createRadialGradient(-3.5, -3, 1, 0, 0, 12); cg.addColorStop(0, '#ff6a5e'); cg.addColorStop(0.6, '#d42a2e'); cg.addColorStop(1, '#8a1018');
        c.fillStyle = cg; c.beginPath(); c.ellipse(0, -0.4, 8.4, 9.9, 0, 0, 6.2832); c.fill();
        /* the coat's own roundness: lit top left, falling away bottom right */
        c.save(); c.beginPath(); c.ellipse(0, -0.4, 8.4, 9.9, 0, 0, 6.2832); c.clip();
        c.fillStyle = 'rgba(40,0,6,.28)'; c.beginPath(); c.ellipse(4.6, 5.6, 9, 10.5, 0, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(255,190,180,.22)'; c.beginPath(); c.ellipse(-3.8, -3.2, 4.2, 5.4, -0.4, 0, 6.2832); c.fill();
        c.restore();
        /* white fur along the hem of the coat, behind him, and the belt */
        c.strokeStyle = '#f6f6f2'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(0, -0.4, 7.3, 8.7, 0, 0.35, Math.PI - 0.35); c.stroke();
        /* no belly and no belt: the owner tried them in front of the beard
           and behind it and preferred him without (17 Nov 2026) */
        /* the arms out to the reins, white cuffs, black gloves */
        var pull = run * Math.sin(g * 2 + 0.3) * 0.8;
        [-1, 1].forEach(function (k) {
          var hx = k * 6.4, hy = -12.5 - pull;
          /* each arm's shadow on the coat and the reindeer, then the arm */
          c.strokeStyle = 'rgba(25,32,48,.3)'; c.lineWidth = 3.6; c.lineCap = 'round';
          c.beginPath(); c.moveTo(k * 8.4 + 1.2, -0.4); c.quadraticCurveTo(k * 9.4 + 1.2, -6.4, hx + 1.2, hy + 3.8); c.stroke();
          c.fillStyle = 'rgba(25,32,48,.3)'; c.beginPath(); c.arc(hx + 1.2, hy + 1.6, 1.9, 0, 6.2832); c.fill();
          c.strokeStyle = '#c42026'; c.lineWidth = 3.6; c.lineCap = 'round';
          c.beginPath(); c.moveTo(k * 8.4, -2); c.quadraticCurveTo(k * 9.4, -8, hx, hy + 2.2); c.stroke();
          c.strokeStyle = '#f6f6f2'; c.lineWidth = 3.8; c.beginPath(); c.moveTo(k * 7.3, -9.6); c.lineTo(k * 6.9, -10.8); c.stroke();
          c.fillStyle = '#16181e'; c.beginPath(); c.arc(hx, hy, 1.9, 0, 6.2832); c.fill();
          c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(hx - 0.6, hy - 0.6, 0.6, 0, 6.2832); c.fill();
          c.strokeStyle = 'rgba(40,0,6,.35)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(k * 9.3, -6); c.quadraticCurveTo(k * 9.6, -9, hx + k * 1.2, hy + 2.6); c.stroke();
          hands.push([hx, hy]);
        });
        /* the beard, out in front of his face over his chest, its shadow
           on the coat and the reindeer first */
        c.fillStyle = 'rgba(25,32,48,.3)';
        [[1.4, -8.6, 3.5], [-1.8, -7.8, 2.6], [4.6, -7.8, 2.6], [1.4, -11.2, 2.4]].forEach(function (b) { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 6.2832); c.fill(); });
        c.fillStyle = '#ffffff';
        [[0, -10, 3.5], [-3, -9.2, 2.6], [3, -9.2, 2.6], [-1.4, -12, 2.4], [1.4, -12, 2.4], [0, -13.1, 1.8]].forEach(function (b) { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 6.2832); c.fill(); });
        c.fillStyle = 'rgba(150,168,192,.55)'; [[-1.6, -11, 1.1], [1.8, -9.6, 1], [0, -12.8, 0.8], [2.6, -8.2, 1.4], [3.2, -10.6, 1.1]].forEach(function (b) { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 6.2832); c.fill(); });
        c.fillStyle = '#f2a08a'; c.beginPath(); c.arc(0, -9.6, 1.3, 0, 6.2832); c.fill();
        /* white hair showing round the back of his head, under the hat,
           and the hat's shadow over it */
        c.fillStyle = '#eef2f6'; c.beginPath(); c.ellipse(0, -4.4, 5.6, 5, 0, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(25,32,48,.32)'; c.beginPath(); c.arc(1.5, -4.4, 4.8, 0, 6.2832); c.fill();
        c.save(); c.translate(1.8, -2.6); c.rotate(0.55 + swing);
        c.beginPath(); c.moveTo(-2.6, 0); c.quadraticCurveTo(-0.2, 4.5, 0.4, 8.2); c.lineTo(2.2, 7.6); c.quadraticCurveTo(2.6, 3.4, 2.6, 0); c.closePath(); c.fill();
        c.beginPath(); c.arc(1.4, 8.8, 2.1, 0, 6.2832); c.fill();
        c.restore();
        /* the hat on top: its crown, the fur brim, the tip and bobble
           flopping back over his shoulder */
        var hg = c.createRadialGradient(-1.6, -7.4, 0.5, 0, -6, 5); hg.addColorStop(0, '#ff5a50'); hg.addColorStop(1, '#a8141c');
        c.fillStyle = hg; c.beginPath(); c.arc(0, -6, 4.6, 0, 6.2832); c.fill();
        c.strokeStyle = '#f6f6f2'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, -6, 4.4, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
        c.save(); c.translate(0.6, -4.4); c.rotate(0.55 + swing);
        c.fillStyle = '#b8181e'; c.beginPath(); c.moveTo(-2.6, 0); c.quadraticCurveTo(-0.2, 4.5, 0.4, 8.2); c.lineTo(2.2, 7.6); c.quadraticCurveTo(2.6, 3.4, 2.6, 0); c.closePath(); c.fill();
        c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.moveTo(0.8, 0.5); c.quadraticCurveTo(1.6, 4.5, 2.2, 7.6); c.lineTo(2.6, 0); c.closePath(); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(1.4, 8.8, 2.1, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(160,178,200,.55)'; c.beginPath(); c.arc(2, 9.4, 0.9, 0, 6.2832); c.fill();
        c.restore();
        c.restore();
        c.restore();
        /* the reins: a string of Christmas-tree lights from his gloves to
           the antlers, the bulbs taking turns to shine brighter */
        var cs = Math.cos(sway), sn = Math.sin(sway), LIGHT = ['#ff3b3b', '#ffd23a', '#3bd66a', '#3aa8ff', '#ff7ae0'];
        var tw = (o && !o.still) ? ((o.gait || 0) * 0.9) : 0;
        [-1, 1].forEach(function (k, j) {
          var hx0 = hands[j][0] * K, hy0 = hands[j][1] * K;
          var hx = hx0 * cs - hy0 * sn, hy = sy + hx0 * sn + hy0 * cs;
          var ax = k * 11, ay = -44.5, mx = (hx + ax) / 2 + k * 1.2, my = (hy + ay) / 2 + sag;
          c.strokeStyle = '#1f3a22'; c.lineWidth = 0.9; c.lineCap = 'round';
          c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(mx, my, ax, ay); c.stroke();
          var n = 7, b;
          for (b = 1; b < n; b++) {
            var t = b / n, u = 1 - t;
            var px = u * u * hx + 2 * u * t * mx + t * t * ax, py = u * u * hy + 2 * u * t * my + t * t * ay;
            var col = LIGHT[(b + j * 2) % LIGHT.length];
            var on = run ? 0.55 + 0.45 * Math.max(0, Math.sin(tw - b * 0.9 - j * 1.7)) : 0.85;
            glowAt(c, px, py, 3.6, [[0, hexRgb(mixHex(col, '#ffffff', 0.3)), 1], [0.35, hexRgb(col), 1], [1, '255,255,255', 0]], on * 0.55);
            c.fillStyle = col; c.beginPath(); c.ellipse(px, py, 0.95, 1.35, Math.atan2(my - py, mx - px), 0, 6.2832); c.fill();
            c.fillStyle = 'rgba(255,255,255,' + (0.4 + 0.5 * on).toFixed(2) + ')'; c.beginPath(); c.arc(px - 0.3, py - 0.4, 0.4, 0, 6.2832); c.fill();
          }
          c.fillStyle = '#1f3a22'; c.beginPath(); c.arc(ax, ay, 1.1, 0, 6.2832); c.fill();
        });
        /* the reindeer's nose, glowing red */
        var nr = 5 + run * Math.sin(g * 3) * 0.8, ny = A.hy - A.hr - 2;
        var nose = c.createRadialGradient(0, ny, 0.3, 0, ny, nr);
        nose.addColorStop(0, '#ffb0a0'); nose.addColorStop(0.35, '#ff2a1a'); nose.addColorStop(1, 'rgba(255,40,40,0)');
        c.fillStyle = nose; c.beginPath(); c.arc(0, ny, nr, 0, 6.2832); c.fill();
      } },
    /* Emperor penguin — the king, seen from straight above as the hill sees
       everything (the owner, 18 Nov 2026: the robe and the crown had the
       wrong perspective, a robe hung flat as if he stood facing us and a
       crown seen from the front lying on his neck). A red velvet robe over
       his back, cut and pleated as the pirate's cloak (capePaint), lined
       with ermine, a broad ermine band along its hem with the black tails,
       swinging out behind him in a turn; an ermine collar round his neck;
       and a gold crown on the back of his head behind his eyes seen from
       above: its ring with jewels, pearl-tipped points standing out round
       it, the red velvet cap inside under two crossing gold arches and an
       orb with its cross at the top, throwing a long shadow */
    king: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k, i;
        c.lineCap = 'round'; c.lineJoin = 'round';
        /* the robe */
        var hem = capePaint(c, o, { nx: 8, ny: -16, scx: 18, scy: -17, sx: 21, sy: -10, sdx: 25, sdy: 8, hw: 23.5, hy: 25, sag: 6, pt: -14 },
          { cols: ['#d8303c', '#9a1624', '#5a0a14'], lining: '#f2f2ec', light: 'rgba(255,170,170,.16)', dark: 'rgba(40,0,8,.38)',
            far: 'rgba(30,0,6,.3)', near: 'rgba(255,190,190,.14)', braid: ['rgba(60,38,4,.55)', '#e0b440', 'rgba(255,236,170,.5)'] });
        /* the ermine band along the hem, broad and white, its black tails */
        var hemPath = function (dx, dy) {
          c.beginPath(); c.moveTo(hem[0][0] + dx, hem[0][1] + dy);
          for (i = 1; i < hem.length; i++) { var p0 = hem[i - 1], p1 = hem[i]; c.quadraticCurveTo((p0[0] + p1[0]) / 2 + dx, Math.max(p0[1], p1[1]) + 2.6 + dy, p1[0] + dx, p1[1] + dy); }
        };
        c.strokeStyle = SHD; c.lineWidth = 4.6; hemPath(1.2, 0.6); c.stroke();
        c.strokeStyle = '#f6f6f2'; c.lineWidth = 4.2; hemPath(0, -1.6); c.stroke();
        c.strokeStyle = 'rgba(150,160,180,.45)'; c.lineWidth = 1; hemPath(0.4, -0.2); c.stroke();
        c.fillStyle = '#16181e';
        for (i = 0; i < hem.length - 1; i++) {
          var q0 = hem[i], q1 = hem[i + 1], tx = (q0[0] + q1[0]) / 2, ty = (q0[1] + q1[1]) / 2 + 0.2;
          c.beginPath(); c.ellipse(tx, ty, 0.7, 1.3, 0, 0, 6.2832); c.fill();
        }
        /* the ermine collar round his neck, over the robe's top */
        c.fillStyle = SHD; c.beginPath(); c.ellipse(1.2, -13.4, 14, 4.6, 0, 0, 6.2832); c.fill();
        var eg = c.createLinearGradient(0, -19, 0, -10); eg.addColorStop(0, '#ffffff'); eg.addColorStop(1, '#d6dce6');
        c.fillStyle = eg; c.beginPath(); c.ellipse(0, -14.6, 14, 4.4, 0, 0, 6.2832); c.fill();
        c.fillStyle = '#16181e';
        [[-10.5, -15], [-5.2, -12.4], [5.2, -12.4], [10.5, -15], [0, -11.6]].forEach(function (p) { c.beginPath(); c.ellipse(p[0], p[1], 0.7, 1.3, 0, 0, 6.2832); c.fill(); });
        /* the crown, from above, on the back of his head */
        var cx = 0, cy = A.hy + 5.4, R = 7.4, RY = 6.4, NP = 8;
        var gold = c.createLinearGradient(cx - R, cy - RY, cx + R, cy + RY);
        gold.addColorStop(0, '#fff3b0'); gold.addColorStop(0.5, '#f0c43c'); gold.addColorStop(1, '#a8740c');
        /* its long shadow, to the bottom right: it stands tall */
        c.fillStyle = 'rgba(25,32,48,.34)'; c.beginPath(); c.ellipse(cx + 2.6, cy + 3.4, R + 2.4, RY + 2.4, 0, 0, 6.2832); c.fill();
        /* the points standing out round the ring, each tipped with a pearl */
        for (k = 0; k < NP; k++) {
          var a = k / NP * 6.2832 + Math.PI / NP, ca = Math.cos(a), sa = Math.sin(a);
          var bx = cx + ca * R, by = cy + sa * RY, px = cx + ca * (R + 3.4), py = cy + sa * (RY + 3.2);
          var nx = -sa * 1.7, ny = ca * 1.5;
          c.fillStyle = SHD; c.beginPath(); c.moveTo(bx - nx + 1, by - ny + 1.3); c.lineTo(px + 1, py + 1.3); c.lineTo(bx + nx + 1, by + ny + 1.3); c.closePath(); c.fill();
          c.fillStyle = gold; c.strokeStyle = '#7a520a'; c.lineWidth = 0.35;
          c.beginPath(); c.moveTo(bx - nx, by - ny); c.lineTo(px, py); c.lineTo(bx + nx, by + ny); c.closePath(); c.fill(); c.stroke();
          dab(c, 'kingPearl', px, py, 1.4, function (c, px, py) {
            var pg = c.createRadialGradient(px - 0.35, py - 0.35, 0.1, px, py, 1.1); pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#d8d0c4');
            c.fillStyle = pg; c.beginPath(); c.arc(px, py, 1, 0, 6.2832); c.fill();
          });
        }
        /* the red velvet cap inside the ring, domed */
        var vg = c.createRadialGradient(cx - 2.4, cy - 2.4, 0.4, cx, cy, R);
        vg.addColorStop(0, '#ff6a72'); vg.addColorStop(0.6, '#c01c2c'); vg.addColorStop(1, '#6a0a14');
        c.fillStyle = vg; c.beginPath(); c.ellipse(cx, cy, R - 0.6, RY - 0.6, 0, 0, 6.2832); c.fill();
        /* the two gold arches crossing over it, lit along their top-left edge */
        [[cx - R + 1, cy, cx + R - 1, cy], [cx, cy - RY + 1, cx, cy + RY - 1]].forEach(function (ar) {
          c.strokeStyle = 'rgba(60,20,0,.35)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(ar[0] + 0.5, ar[1] + 0.6); c.lineTo(ar[2] + 0.5, ar[3] + 0.6); c.stroke();
          c.strokeStyle = gold; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ar[0], ar[1]); c.lineTo(ar[2], ar[3]); c.stroke();
          c.strokeStyle = 'rgba(255,250,210,.7)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(ar[0] - 0.4, ar[1] - 0.4); c.lineTo(ar[2] - 0.4, ar[3] - 0.4); c.stroke();
        });
        /* the ring itself, a gold band with jewels between the points */
        c.strokeStyle = 'rgba(80,50,4,.6)'; c.lineWidth = 3.2; c.beginPath(); c.ellipse(cx + 0.3, cy + 0.4, R, RY, 0, 0, 6.2832); c.stroke();
        c.strokeStyle = gold; c.lineWidth = 2.6; c.beginPath(); c.ellipse(cx, cy, R, RY, 0, 0, 6.2832); c.stroke();
        c.strokeStyle = 'rgba(255,250,210,.6)'; c.lineWidth = 0.5; c.beginPath(); c.ellipse(cx, cy, R - 0.6, RY - 0.6, 0, 3.4, 5.0); c.stroke();
        var gems = ['#e2364a', '#2f8be0', '#2fbf6e', '#9a4fe0'];
        for (k = 0; k < NP; k++) {
          var ga = k / NP * 6.2832, gx = cx + Math.cos(ga) * R, gy = cy + Math.sin(ga) * RY;
          c.fillStyle = gems[k % 4]; c.beginPath(); c.arc(gx, gy, 0.85, 0, 6.2832); c.fill();
          c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(gx - 0.3, gy - 0.3, 0.3, 0, 6.2832); c.fill();
        }
        /* the orb at the top where the arches meet, with its little cross */
        c.fillStyle = SHD; c.beginPath(); c.arc(cx + 1, cy + 1.3, 2, 0, 6.2832); c.fill();
        var og = c.createRadialGradient(cx - 0.6, cy - 0.6, 0.2, cx, cy, 2); og.addColorStop(0, '#fff3b0'); og.addColorStop(1, '#b8840c');
        c.fillStyle = og; c.beginPath(); c.arc(cx, cy, 1.9, 0, 6.2832); c.fill();
        c.strokeStyle = '#8a5a08'; c.lineWidth = 0.7;
        c.beginPath(); c.moveTo(cx - 1.3, cy - 0.2); c.lineTo(cx + 1.3, cy - 0.2); c.moveTo(cx, cy - 1.4); c.lineTo(cx, cy + 1); c.stroke();
        /* the pearls glint as he runs */
        if (run) sparkle(c, cx + Math.cos(g) * (R + 3.4), cy + Math.sin(g) * (RY + 3.2), 1.3, 0.5 + 0.5 * Math.abs(Math.sin(g * 1.7)));
      } },
    /* Orca — the robot whale, seen from straight above (the owner, 18 Nov
       2026: reworked): steel plates whose seams bow round her body and end
       at its edges, round rivets along them, scratches and dents in them, a hatch with warning stripes
       and a vent on her tail stock, two vent grilles where an orca's white
       patches are, a dark visor across her eyes with a red light sweeping
       to and fro, an aerial whose bulb blinks,
       and a jet in her tail: a steel nozzle at the end of the stock,
       swinging with the beat, a blue flame and a stream of sparks behind */
    robot: { pal: { body: ['#9aa8b8', '#5c6a7c', '#2c3440'], flipper: ['#8a98aa', '#526072', '#262e3a'], mark: '#6e7c8e' },
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k, i;
        c.lineCap = 'round'; c.lineJoin = 'round';
        /* her outline as bodyOrca builds it: the half-width at y */
        var LUMPS = [[0, -34, 9, 11], [0, -18, 14, 16], [0, 2, 15, 22], [0, 24, 10, 14]];
        var halfW = function (y) {
          var w = 0;
          LUMPS.forEach(function (L) { var u = (y - L[1]) / L[3]; if (u * u < 1) w = Math.max(w, L[2] * Math.sqrt(1 - u * u)); });
          return w;
        };
        /* the seams: rings round her body, bowing back toward the tail as
           a ring round something round does seen from a little behind,
           ending at her edges; each a dark groove with a lit lip */
        var seamAt = function (y) {
          var w = halfW(y) - 0.4, bow = w * 0.22;
          var path = function (dx, dy) { c.beginPath(); c.moveTo(-w + dx, y + dy); c.quadraticCurveTo(dx, y + bow * 2 + dy, w + dx, y + dy); };
          c.strokeStyle = 'rgba(20,28,40,.6)'; c.lineWidth = 0.9; path(0, 0); c.stroke();
          c.strokeStyle = 'rgba(230,240,255,.45)'; c.lineWidth = 0.5; path(0.5, 0.7); c.stroke();
          /* rivets along it, a little in from her edges */
          [-0.62, 0.62].forEach(function (f) {
            var x = w * f, yy = y + 2.2 + bow * 2 * (1 - f * f) * 0.5 * 2 * 0.5;
            dab(c, 'robotRivet', x, yy, 1.9, function (c, x, yy) {
              c.fillStyle = 'rgba(20,28,40,.5)'; c.beginPath(); c.arc(x + 0.4, yy + 0.5, 1, 0, 6.2832); c.fill();
              var rg = c.createRadialGradient(x - 0.3, yy - 0.3, 0.1, x, yy, 1); rg.addColorStop(0, '#ffffff'); rg.addColorStop(1, '#8a96a8');
              c.fillStyle = rg; c.beginPath(); c.arc(x, yy, 0.9, 0, 6.2832); c.fill();
            });
          });
        };
        [-22, -9, 18, 31].forEach(seamAt);
        /* scratches in the steel (the owner, 18 Nov 2026): fine scores, some
           alone and some in little bunches as from one scrape, each a dark
           groove with the bright bare metal beside it, and a couple of
           shallow dents; all within her outline, fixed (seeded by index) */
        var rnd = function (n) { var v = Math.sin(n * 91.345 + 7.13) * 43758.5453; return v - Math.floor(v); };
        for (i = 0; i < 9; i++) {
          var sy0 = -28 + rnd(i) * 58, sw0 = halfW(sy0) * 0.78, sx0 = (rnd(i + 20) * 2 - 1) * sw0;
          var san = -0.6 + rnd(i + 40) * 1.2 + (rnd(i + 60) > 0.5 ? Math.PI / 2 : 0), n2 = rnd(i + 80) > 0.55 ? 3 : 1;
          for (var j = 0; j < n2; j++) {
            var off = (j - (n2 - 1) / 2) * 0.9, sl = 2.4 + rnd(i * 7 + j) * 4.5;
            var ox = sx0 - Math.sin(san) * off, oy = sy0 + Math.cos(san) * off;
            var ex2 = ox + Math.cos(san) * sl, ey2 = oy + Math.sin(san) * sl;
            if (Math.abs(ex2) > halfW(ey2) * 0.9) continue;
            c.strokeStyle = 'rgba(20,26,36,.45)'; c.lineWidth = 0.35;
            c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo((ox + ex2) / 2 + 0.3, (oy + ey2) / 2 + 0.3, ex2, ey2); c.stroke();
            c.strokeStyle = 'rgba(235,242,250,.6)'; c.lineWidth = 0.3;
            c.beginPath(); c.moveTo(ox + 0.25, oy + 0.3); c.quadraticCurveTo((ox + ex2) / 2 + 0.55, (oy + ey2) / 2 + 0.6, ex2 + 0.25, ey2 + 0.3); c.stroke();
          }
        }
        [[-6.5, -15, 1.8], [7, 11, 1.4]].forEach(function (d) {
          var dg = c.createRadialGradient(d[0] + d[2] * 0.4, d[1] + d[2] * 0.4, 0.1, d[0], d[1], d[2]);
          dg.addColorStop(0, 'rgba(20,26,36,.35)'); dg.addColorStop(0.7, 'rgba(20,26,36,.1)'); dg.addColorStop(1, 'rgba(20,26,36,0)');
          c.fillStyle = dg; c.beginPath(); c.arc(d[0], d[1], d[2], 0, 6.2832); c.fill();
          c.strokeStyle = 'rgba(235,242,250,.45)'; c.lineWidth = 0.35; c.beginPath(); c.arc(d[0], d[1], d[2] * 0.85, 0.2, 1.8); c.stroke();
        });
        /* the vent grilles where an orca has her white patches */
        [-1, 1].forEach(function (k2) {
          c.save(); c.translate(k2 * 7, -29); c.rotate(-k2 * 0.18);
          c.fillStyle = SHD; c.beginPath(); c.ellipse(0.6, 0.8, 3.1, 6.9, 0, 0, 6.2832); c.fill();
          var vg = c.createLinearGradient(-3, 0, 3, 0); vg.addColorStop(0, '#4a5464'); vg.addColorStop(1, '#1c222c');
          c.fillStyle = vg; c.beginPath(); c.ellipse(0, 0, 3, 6.8, 0, 0, 6.2832); c.fill();
          c.save(); c.beginPath(); c.ellipse(0, 0, 2.4, 6.1, 0, 0, 6.2832); c.clip();
          for (var s2 = -5; s2 <= 5; s2 += 1.6) {
            c.fillStyle = 'rgba(8,10,14,.85)'; c.fillRect(-3, s2, 6, 0.8);
            c.fillStyle = 'rgba(200,214,232,.4)'; c.fillRect(-3, s2 + 0.8, 6, 0.3);
          }
          c.restore();
          c.strokeStyle = 'rgba(210,222,238,.5)'; c.lineWidth = 0.4; c.beginPath(); c.ellipse(0, 0, 3, 6.8, 0, 3.5, 5.4); c.stroke();
          c.restore();
        });
        /* the hatch, on her tail stock */
        var hx = -4.6, hy = 21.6, hw = 9.2, hh = 7;
        c.fillStyle = SHD; c.fillRect(hx + 1.2, hy + 1.6, hw, hh);
        c.fillStyle = '#e8b81c'; c.fillRect(hx, hy, hw, hh);
        c.save(); c.beginPath(); c.rect(hx, hy, hw, hh); c.clip();
        c.fillStyle = '#1a1c22';
        for (k = -3; k < 7; k++) { c.beginPath(); c.moveTo(hx + k * 2.4, hy); c.lineTo(hx + k * 2.4 + 1.2, hy); c.lineTo(hx + k * 2.4 + 1.2 + hh, hy + hh); c.lineTo(hx + k * 2.4 + hh, hy + hh); c.closePath(); c.fill(); }
        c.restore();
        var pg = c.createLinearGradient(hx, hy, hx + hw, hy + hh); pg.addColorStop(0, '#c8d2de'); pg.addColorStop(1, '#6a7688');
        c.fillStyle = pg; c.fillRect(hx + 1.4, hy + 1.4, hw - 2.8, hh - 2.8);
        c.strokeStyle = 'rgba(20,28,40,.65)'; c.lineWidth = 0.5;
        for (k = 0; k < 3; k++) { c.beginPath(); c.moveTo(hx + 2.4, hy + 2.5 + k * 1.1); c.lineTo(hx + hw - 2.4, hy + 2.5 + k * 1.1); c.stroke(); }
        /* the jet: a steel nozzle at the end of her tail stock, turned with
           the beat as bodyOrca swings the peduncle (tw), a blue flame out of
           it and sparks streaming back; the flame and sparks are looks
           only (not at low effects), the nozzle is part of her */
        var tw = Math.sin(o.gait || 0) * 0.3;
        var nx = tw * 9, ny = 41;
        c.save(); c.translate(nx, ny); c.rotate(-tw);
        if (!GX.SPARE) {
          var fl = (run ? 1 : 0.6) * (0.85 + 0.15 * Math.sin(g * 9));
          var FL = 21 * fl;
          var fgl = c.createRadialGradient(0, 3, 0.5, 0, 3, FL);
          fgl.addColorStop(0, 'rgba(120,200,255,.5)'); fgl.addColorStop(1, 'rgba(80,160,255,0)');
          c.fillStyle = fgl; c.beginPath(); c.arc(0, 3, FL, 0, 6.2832); c.fill();
          var flame = function (w, L, col) {
            c.fillStyle = col; c.beginPath(); c.moveTo(-w, 1.5);
            c.quadraticCurveTo(-w * 0.9, 1.5 + L * 0.5, 0, 1.5 + L); c.quadraticCurveTo(w * 0.9, 1.5 + L * 0.5, w, 1.5); c.closePath(); c.fill();
          };
          flame(3, FL, 'rgba(60,140,255,.75)');
          flame(2, FL * 0.72, 'rgba(140,210,255,.9)');
          flame(1.1, FL * 0.42, 'rgba(255,255,255,.95)');
        }
        /* the nozzle: a steel ring, dark inside, lit at the top left */
        c.fillStyle = SHD; c.beginPath(); c.ellipse(1, 1.4, 3.6, 2.6, 0, 0, 6.2832); c.fill();
        var ng = c.createLinearGradient(-3.4, -2, 3.4, 2); ng.addColorStop(0, '#d8e0ea'); ng.addColorStop(0.5, '#8290a2'); ng.addColorStop(1, '#3a4452');
        c.fillStyle = ng; c.beginPath(); c.ellipse(0, 0, 3.4, 2.5, 0, 0, 6.2832); c.fill();
        c.fillStyle = GX.SPARE ? '#151a22' : 'rgba(150,215,255,.95)'; c.beginPath(); c.ellipse(0, 0.3, 2, 1.4, 0, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(20,28,40,.6)'; c.lineWidth = 0.4; c.beginPath(); c.ellipse(0, 0, 3.4, 2.5, 0, 0, 6.2832); c.stroke();
        c.restore();
        /* the sparks, streaming back from the nozzle and fanning out with
           the tail's swing, cooling from white to blue to orange */
        if (!GX.SPARE && run) {
          for (i = 0; i < 22; i++) {
            var sd = Math.sin((i + 1) * 12.9898) * 43758.5453; sd -= Math.floor(sd);
            var age = (g * 0.35 + i / 22) % 1;
            var tw0 = Math.sin((o.gait || 0) - age * 2.2) * 0.3;             // where the nozzle pointed as it left
            var dist = 8 + age * 34;
            var sx = tw0 * 9 + Math.sin(tw0) * dist + (sd - 0.5) * age * 8 - clamp(o.turn || 0, -1, 1) * age * age * 10;
            var sy = ny + Math.cos(tw0) * dist;
            var al = (1 - age) * (0.6 + 0.4 * Math.abs(Math.sin(g * 3 + i)));
            var col = age < 0.3 ? '255,255,255' : age < 0.6 ? '140,210,255' : '255,170,80';
            c.fillStyle = 'rgba(' + col + ',' + (al * 0.3).toFixed(3) + ')'; c.beginPath(); c.arc(sx, sy, 2.6 * (1 - age * 0.5), 0, 6.2832); c.fill();
            c.fillStyle = 'rgba(' + col + ',' + al.toFixed(3) + ')'; c.beginPath(); c.arc(sx, sy, 1.1 * (1 - age * 0.4) + sd * 0.5, 0, 6.2832); c.fill();
          }
        }
        /* the aerial, tilted back off her head */
        var ab = [0, A.hy + 3], at = [3.2, A.hy + 13 + (run ? Math.sin(g * 2) * 0.8 : 0)];
        c.strokeStyle = SHD; c.lineWidth = 0.9; c.beginPath(); c.moveTo(ab[0] + 1, ab[1] + 1.4); c.lineTo(at[0] + 1, at[1] + 1.4); c.stroke();
        c.strokeStyle = '#3a4250'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(ab[0], ab[1]); c.lineTo(at[0], at[1]); c.stroke();
        var blink = run ? (Math.sin(g * 3) > 0 ? 1 : 0.25) : 1;
        var bl = c.createRadialGradient(at[0], at[1], 0.1, at[0], at[1], 3); bl.addColorStop(0, 'rgba(255,70,60,' + blink + ')'); bl.addColorStop(1, 'rgba(255,70,60,0)');
        c.fillStyle = bl; c.beginPath(); c.arc(at[0], at[1], 3, 0, 6.2832); c.fill();
        c.fillStyle = blink > 0.5 ? '#ff5a4a' : '#8a2a24'; c.beginPath(); c.arc(at[0], at[1], 1.1, 0, 6.2832); c.fill();
        /* the visor and its sweeping light (the owner, 18 Nov 2026: the
           visor across her eyes as it first was; a band wrapping her head
           was tried and given up) */
        c.fillStyle = SHD; c.beginPath(); c.ellipse(1.2, A.ey + 1.6, A.es + 5.2, 3.6, 0, 0, 6.2832); c.fill();
        c.fillStyle = 'rgba(10,16,24,.92)'; c.beginPath(); c.ellipse(0, A.ey, A.es + 5, 3.4, 0, 0, 6.2832); c.fill();
        c.strokeStyle = '#6a7688'; c.lineWidth = 0.6; c.stroke();
        var sx = run ? Math.sin(g * 1.6) * (A.es + 2.6) : 0;
        c.save(); c.beginPath(); c.ellipse(0, A.ey, A.es + 4.4, 2.8, 0, 0, 6.2832); c.clip();
        var sg = c.createRadialGradient(sx, A.ey, 0.2, sx, A.ey, 6); sg.addColorStop(0, 'rgba(255,90,60,.95)'); sg.addColorStop(0.35, 'rgba(255,60,40,.5)'); sg.addColorStop(1, 'rgba(255,60,40,0)');
        c.fillStyle = sg; c.fillRect(-20, A.ey - 4, 40, 8);
        c.restore();
        c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-3, A.ey - 1.8, 4, 0.6, 0, 0, 6.2832); c.fill();
      } },
    /* Aurora — the galaxy: deep space blue and violet; on her back, where
       Aurora has her northern lights, a spiral galaxy turning slowly round
       a bright core (the owner, 18 Nov 2026: it was a nebula over the
       northern lights, too like Aurora herself); a crown of stars in place
       of her ice crystals, twinkling in turn; stars on her; star dust left
       behind her as she runs; a little ringed planet circling her; and now
       and then a shooting star across her back */
    galaxy: { pal: { body: ['#4a3a9a', '#24186a', '#0c0830'], flipper: ['#5a40b0', '#2c1c78', '#100a38'], accessory: 'galaxy',
      trim: '#c8a8ff', trimEdge: 'rgba(90,60,170,.5)' }, sp: { stripe: '#c8a8ff', ear0: '255,140,220', ear1: '180,140,255', neck: '200,160,255' },
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k, t = (o && o.gait) || 0, i;
        var rnd = function (n) { var v = Math.sin(n * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
        /* star dust behind her: white, blue and a little nebula pink, born
           across her back end and drifting back, swinging away from her
           turn, twinkling out. Looks only: not at low effects. */
        if (run && !GX.SPARE) {
          var tn = clamp((o && o.turn) || 0, -1, 1);
          var DC = ['255,255,255', '150,200,255', '255,150,230', '200,180,255'];
          for (i = 0; i < 30; i++) {
            var sd = rnd(i), age = (g * 0.3 + sd + i / 30) % 1;
            var x0 = (rnd(i + 50) * 2 - 1) * 12, y0 = 18 + rnd(i + 90) * 6;
            var dx = x0 * (1 + age * 0.5) - tn * age * age * 14 + Math.sin(g * 1.2 + i * 2.3) * age * 2.5;
            var dy = y0 + age * 46 * (0.7 + sd * 0.5);
            var al = Math.pow(1 - age, 0.8) * (0.55 + 0.45 * Math.abs(Math.sin(g * 2.4 + i * 1.9)));
            var col = DC[i % 4], sz = (1 - age * 0.5) * (0.6 + sd * 0.9);
            if (i % 4 === 0) sparkle(c, dx, dy, sz * 2.6, al);
            else {
              c.fillStyle = 'rgba(' + col + ',' + (al * 0.3).toFixed(3) + ')'; c.beginPath(); c.arc(dx, dy, sz * 2, 0, 6.2832); c.fill();
              c.fillStyle = 'rgba(' + col + ',' + al.toFixed(3) + ')'; c.beginPath(); c.arc(dx, dy, sz, 0, 6.2832); c.fill();
            }
          }
        }
        /* the spiral galaxy across her back, kept inside her body as the
           northern lights were: two arms of light wound out from a bright
           core, each a string of soft glows, blue at their ends and pink
           and violet nearer in, turning slowly; dark dust along the arms'
           inner edges */
        var rot = t * 0.025;
        c.save();
        c.beginPath(); c.ellipse(0, -1, 14.5, 19, 0, 0, 6.2832); c.clip();
        c.globalCompositeOperation = 'lighter';
        for (var arm = 0; arm < 2; arm++) {
          for (i = 0; i < 26; i++) {
            var u = i / 25, th = rot + arm * Math.PI + u * 3.6 * Math.PI / 1.6;
            var rr = 1.5 + 15 * Math.pow(u, 1.1);
            var ax = Math.cos(th) * rr, ay = -1 + Math.sin(th) * rr * 1.2;
            var cc2 = u < 0.35 ? '255,170,235' : u < 0.7 ? '190,150,255' : '130,190,255';
            var gr = 2.2 + 3 * (1 - u), ga = 0.34 * (1 - u * 0.55);
            glowAt(c, ax, ay, gr, [[0, cc2, 1], [1, cc2, 0]], ga);
            if (i % 3 === 1) { c.fillStyle = 'rgba(255,255,255,' + (0.5 * (1 - u * 0.4)).toFixed(3) + ')'; c.beginPath(); c.arc(ax + (rnd(i + arm * 40) - 0.5) * 2, ay + (rnd(i + arm * 40 + 7) - 0.5) * 2, 0.35 + rnd(i) * 0.35, 0, 6.2832); c.fill(); }
          }
        }
        c.globalCompositeOperation = 'source-over';
        c.strokeStyle = 'rgba(8,4,24,.16)'; c.lineWidth = 1.6;
        for (arm = 0; arm < 2; arm++) {
          c.beginPath();
          for (i = 0; i <= 20; i++) {
            var u2 = 0.12 + i / 20 * 0.75, th2 = rot + arm * Math.PI + u2 * 3.6 * Math.PI / 1.6 - 0.35;
            var r2 = 1.5 + 15 * Math.pow(u2, 1.1) - 1.2, X = Math.cos(th2) * r2, Y = -1 + Math.sin(th2) * r2 * 1.2;
            if (i) c.lineTo(X, Y); else c.moveTo(X, Y);
          }
          c.stroke();
        }
        var core = c.createRadialGradient(0, -1, 0, 0, -1, 6);
        core.addColorStop(0, 'rgba(255,250,235,.95)'); core.addColorStop(0.35, 'rgba(255,200,240,.6)'); core.addColorStop(1, 'rgba(200,150,255,0)');
        c.fillStyle = core; c.beginPath(); c.arc(0, -1, 6, 0, 6.2832); c.fill();
        c.restore();
        /* stars on her */
        var st = [[-12, -6], [-6, 10], [3, 2], [10, 12], [-2, -12], [12, -2], [-9, 18], [6, 20], [0, 16], [-14, 4]];
        for (k = 0; k < st.length; k++) sparkle(c, st[k][0], st[k][1], 1.3 + (k % 3) * 0.5, 0.6 + 0.4 * Math.abs(Math.sin(t * 0.2 + k)));
        /* the crown of stars, where Aurora's ice crystals stand: five
           five-pointed stars, gold and white, the middle one biggest,
           each twinkling in its turn */
        [-162, -128, -90, -52, -18].forEach(function (deg, ci) {
          var ca = deg * Math.PI / 180, cx = Math.cos(ca) * 13.4, cy = -26 + Math.sin(ca) * (ci === 2 ? 15.6 : 12.6);
          var big = ci === 2 ? 3.4 : (ci === 1 || ci === 3 ? 2.6 : 2.1);
          var tw = 0.75 + 0.25 * Math.sin(t * 0.35 + ci * 1.3);
          var gl2 = c.createRadialGradient(cx, cy, 0, cx, cy, big * 2.4);
          gl2.addColorStop(0, 'rgba(255,240,180,' + (0.55 * tw).toFixed(3) + ')'); gl2.addColorStop(1, 'rgba(255,240,180,0)');
          c.fillStyle = gl2; c.beginPath(); c.arc(cx, cy, big * 2.4, 0, 6.2832); c.fill();
          c.save(); c.translate(cx, cy); c.rotate(ca + Math.PI / 2);
          star5(c, 0.9, 1.2, big, 'rgba(25,32,48,.35)');
          star5(c, 0, 0, big, ci % 2 ? '#fff6d8' : '#ffd23a');
          star5(c, -big * 0.15, -big * 0.18, big * 0.45, 'rgba(255,255,255,.75)');
          c.restore();
          if (tw > 0.97) sparkle(c, cx, cy, big * 1.3, 0.9);
        });
        /* the shooting star */
        var p = run ? (g * 0.18) % 1 : 0.45;
        if (p < 0.7) {
          var q = p / 0.7, sx = -13 + q * 24, sy = -14 + q * 28, al2 = Math.sin(q * Math.PI);
          var tg = c.createLinearGradient(sx, sy, sx - 7, sy - 8); tg.addColorStop(0, 'rgba(255,255,255,' + al2.toFixed(2) + ')'); tg.addColorStop(1, 'rgba(255,255,255,0)');
          c.strokeStyle = tg; c.lineWidth = 1.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - 7, sy - 8); c.stroke();
          sparkle(c, sx, sy, 1.6, al2);
        }
        /* the planet and its ring */
        var an = run ? g * 0.6 : 0.8, px = Math.cos(an) * 19, py = -2 + Math.sin(an) * 22;
        c.fillStyle = SHD; c.beginPath(); c.arc(px + 1.4, py + 1.9, 3, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(242,226,192,.9)'; c.lineWidth = 0.8;
        c.beginPath(); c.ellipse(px, py, 5.2, 1.5, -0.4, Math.PI, 2 * Math.PI); c.stroke();
        var pl = c.createRadialGradient(px - 1, py - 1, 0.3, px, py, 3); pl.addColorStop(0, '#ffe2a8'); pl.addColorStop(0.6, '#e8964a'); pl.addColorStop(1, '#8a4414');
        c.fillStyle = pl; c.beginPath(); c.arc(px, py, 2.9, 0, 6.2832); c.fill();
        c.beginPath(); c.ellipse(px, py, 5.2, 1.5, -0.4, 0, Math.PI); c.stroke();
      } },
    /* ---- 1.3.14: a skin for each of the five of 1.3.8 (the owner, 14 Dec
       2026, chose them: the husky a pilot, the wolverine a lumberjack, the
       snow monkey a painter, the raven a detective, the polar bear a
       hockey player). Each keeps its own coat; the clothes go over it. ---- */

    /* the husky, an old-time pilot: a brown leather flying jacket with a
       sheepskin collar and a roundel on the back, a white silk scarf whose
       end streams out behind him, a leather helmet behind his eyes with
       the flaps down and the chin straps loose, the goggles pushed up */
    aviator: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k;
        c.save(); c.scale(1, huskyStretch(o));
        wornPic(c, 'aviatorCoat', 0, -6, 20, function (c) {
          var k;
          var coat = function (dx, dy) {
            c.beginPath(); c.moveTo(-8.6 + dx, -19 + dy);
            c.quadraticCurveTo(-12.6 + dx, -18 + dy, -12.4 + dx, -12 + dy);
            c.quadraticCurveTo(-12.6 + dx, -2 + dy, -10.6 + dx, 8 + dy);
            c.quadraticCurveTo(dx, 10.6 + dy, 10.6 + dx, 8 + dy);
            c.quadraticCurveTo(12.6 + dx, -2 + dy, 12.4 + dx, -12 + dy);
            c.quadraticCurveTo(12.6 + dx, -18 + dy, 8.6 + dx, -19 + dy);
            c.quadraticCurveTo(dx, -16.4 + dy, -8.6 + dx, -19 + dy); c.closePath();
          };
          c.fillStyle = SHD; coat(1.4, 1.8); c.fill();
          var jg = c.createLinearGradient(-12, -18, 12, 8); jg.addColorStop(0, '#b07a46'); jg.addColorStop(0.5, '#7c4a24'); jg.addColorStop(1, '#40220e');
          c.fillStyle = jg; coat(0, 0); c.fill();
          c.save(); coat(0, 0); c.clip();
          var hl = c.createRadialGradient(-6, -13, 0.5, -6, -13, 9); hl.addColorStop(0, 'rgba(255,226,190,.4)'); hl.addColorStop(1, 'rgba(255,226,190,0)');
          c.fillStyle = hl; c.fillRect(-14, -22, 16, 16);
          c.strokeStyle = 'rgba(40,18,4,.4)'; c.lineWidth = 0.5; c.beginPath();       // the seams and the creases of the leather
          c.moveTo(0, -16.6); c.lineTo(0, 9.6);
          c.moveTo(-11.6, -9); c.quadraticCurveTo(-7, -7.2, -3.4, -9.6); c.moveTo(11.6, -9); c.quadraticCurveTo(7, -7.2, 3.4, -9.6);
          c.moveTo(-10, 1); c.quadraticCurveTo(-8, 2.4, -6, 1.2); c.moveTo(10, 1.6); c.quadraticCurveTo(8, 3, 6, 1.8);
          c.stroke();
          c.strokeStyle = 'rgba(255,220,180,.2)'; c.lineWidth = 0.45; c.beginPath(); c.moveTo(-0.6, -16.4); c.lineTo(-0.6, 9.4); c.stroke();
          c.fillStyle = '#3a2210'; c.fillRect(-13, 5, 26, 6);                          // the knitted band at the waist
          c.strokeStyle = 'rgba(170,120,80,.4)'; c.lineWidth = 0.4; c.beginPath();
          for (k = -12; k <= 12; k += 1.3) { c.moveTo(k, 5.4); c.lineTo(k, 10.6); }
          c.stroke();
          c.restore();
          /* the roundel on his back */
          c.fillStyle = SHD; c.beginPath(); c.arc(1, -3.6, 4.4, 0, 6.2832); c.fill();
          c.fillStyle = '#f4eee2'; c.beginPath(); c.arc(0, -5, 4.4, 0, 6.2832); c.fill();
          c.fillStyle = '#2c5cab'; c.beginPath(); c.arc(0, -5, 3.5, 0, 6.2832); c.fill();
          star5(c, 0, -5, 2.9, '#ffffff');
          c.fillStyle = '#cc2a3a'; c.beginPath(); c.arc(0, -5, 1, 0, 6.2832); c.fill();
          /* the sheepskin collar round his neck, curly */
          var col = function (dx, dy) {
            c.beginPath(); c.moveTo(-10.4 + dx, -17.6 + dy);
            c.quadraticCurveTo(-9.6 + dx, -23.8 + dy, dx, -23.4 + dy); c.quadraticCurveTo(9.6 + dx, -23.8 + dy, 10.4 + dx, -17.6 + dy);
            c.quadraticCurveTo(5 + dx, -15 + dy, dx, -15.4 + dy); c.quadraticCurveTo(-5 + dx, -15 + dy, -10.4 + dx, -17.6 + dy); c.closePath();
          };
          c.fillStyle = SHD; col(1.2, 1.6); c.fill();
          var cg = c.createLinearGradient(0, -23.4, 0, -15); cg.addColorStop(0, '#fff8ea'); cg.addColorStop(1, '#c9b48e');
          c.fillStyle = cg; col(0, 0); c.fill();
          c.fillStyle = 'rgba(150,118,76,.38)';
          for (k = 0; k < 16; k++) { var t = k / 15; c.beginPath(); c.arc(-9 + t * 18, -18.4 - Math.sin(t * Math.PI) * 3 + (k % 2) * 1.3, 0.75, 0, 6.2832); c.fill(); }
        });
        /* the scarf: round his neck over the collar, knotted at his right,
           its end streaming out behind, flung away from the turn */
        var fl = run ? -clamp(o.turn || 0, -1, 1) : 0.4;
        var sc = ribbon(function (t) {
          var wv = (run ? Math.sin(g * 2.4 - t * 4.2) * 2.4 : Math.sin(1.2 - t * 3) * 1) * t;
          return [6.4 + (7 + fl * 6) * t + wv, -19.4 + 25 * t];
        }, 12, function (t) { return 1.9 - t * 0.5; });
        ribbonPaint(c, sc, '#ffffff', '#c6bfae', 0.7);
        var se = sc.mid[sc.mid.length - 1];
        c.strokeStyle = '#e8e2d4'; c.lineWidth = 0.4; c.beginPath();              // its fringe
        for (k = -2; k <= 2; k++) { var fx = se[0] + se[3] * k * 0.6, fy = se[1] - se[2] * k * 0.6; c.moveTo(fx, fy); c.lineTo(fx + se[2] * 1.6, fy + se[3] * 1.6); }
        c.stroke();
        var wrap = function (dx, dy) {
          c.beginPath(); c.moveTo(-7.8 + dx, -21.8 + dy); c.quadraticCurveTo(dx, -25 + dy, 7.8 + dx, -21.8 + dy);
          c.lineTo(7.6 + dx, -18.8 + dy); c.quadraticCurveTo(dx, -21.8 + dy, -7.6 + dx, -18.8 + dy); c.closePath();
        };
        c.fillStyle = SHD; wrap(1.2, 1.6); c.fill();
        var wg = c.createLinearGradient(-8, 0, 8, 0); wg.addColorStop(0, '#ffffff'); wg.addColorStop(0.6, '#ece7dc'); wg.addColorStop(1, '#b4ac9c');
        c.fillStyle = wg; wrap(0, 0); c.fill();
        c.fillStyle = '#f6f3ec'; c.beginPath(); c.ellipse(6.4, -19.6, 2.3, 1.9, 0.4, 0, 6.2832); c.fill();
        c.strokeStyle = 'rgba(120,110,95,.5)'; c.lineWidth = 0.4; c.stroke();
        /* the helmet behind his eyes, his ears standing up past it */
        var hy = A.hy + 3.6;
        wornPic(c, 'aviatorHelm', 0, hy, 12, function (c) {
          [-1, 1].forEach(function (s) {                                    // the flaps, down
            var fp = function (dx, dy) {
              c.beginPath(); c.moveTo(s * 4.6 + dx, hy + 0.4 + dy); c.quadraticCurveTo(s * 9.4 + dx, hy + 0.6 + dy, s * 8.8 + dx, hy + 5.6 + dy);
              c.quadraticCurveTo(s * 6.8 + dx, hy + 7.4 + dy, s * 4.4 + dx, hy + 4.6 + dy); c.closePath();
            };
            c.fillStyle = SHD; fp(1.2, 1.6); c.fill();
            c.fillStyle = '#6e4020'; fp(0, 0); c.fill();
            c.strokeStyle = 'rgba(240,226,196,.8)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(s * 8.6, hy + 2); c.quadraticCurveTo(s * 8.6, hy + 5, s * 6.8, hy + 6.4); c.stroke();
          });
          var cap = function (dx, dy) { c.beginPath(); c.ellipse(dx, hy + dy, 6.6, 4.6, 0, 0, 6.2832); };
          c.fillStyle = SHD; cap(1.3, 1.7); c.fill();
          var hg = c.createRadialGradient(-2.4, hy - 2.2, 0.4, 0, hy, 7.2); hg.addColorStop(0, '#c48e56'); hg.addColorStop(0.6, '#8c5628'); hg.addColorStop(1, '#4e2a10');
          c.fillStyle = hg; cap(0, 0); c.fill();
          c.strokeStyle = 'rgba(40,18,4,.5)'; c.lineWidth = 0.45; c.beginPath();
          c.moveTo(0, hy - 4.6); c.lineTo(0, hy + 4.6); c.moveTo(-6.4, hy + 0.8); c.quadraticCurveTo(0, hy - 0.8, 6.4, hy + 0.8); c.stroke();
          c.strokeStyle = 'rgba(255,230,190,.55)'; c.lineWidth = 0.3; c.setLineDash([0.6, 0.7]);
          c.beginPath(); c.moveTo(0.7, hy - 4.4); c.lineTo(0.7, hy + 4.4); c.stroke(); c.setLineDash([]);
          c.fillStyle = 'rgba(255,236,204,.38)'; c.beginPath(); c.ellipse(-2.6, hy - 2.2, 2.3, 1.1, -0.5, 0, 6.2832); c.fill();
          /* the goggles, pushed up: the strap round the helmet, two lenses */
          c.strokeStyle = '#2a1a10'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-6.6, hy - 0.4); c.quadraticCurveTo(0, hy - 4.6, 6.6, hy - 0.4); c.stroke();
          [-1, 1].forEach(function (s) {
            var gx = s * 2.9, gy = hy - 2.2;
            c.fillStyle = SHD; c.beginPath(); c.arc(gx + 0.9, gy + 1.2, 2.4, 0, 6.2832); c.fill();
            c.fillStyle = '#b48c3c'; c.beginPath(); c.arc(gx, gy, 2.4, 0, 6.2832); c.fill();
            var lg = c.createLinearGradient(gx - 1.6, gy - 1.6, gx + 1.6, gy + 1.6); lg.addColorStop(0, '#eaf8ff'); lg.addColorStop(0.5, '#7cbae2'); lg.addColorStop(1, '#1e4a72');
            c.fillStyle = lg; c.beginPath(); c.arc(gx, gy, 1.7, 0, 6.2832); c.fill();
            c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(gx - 0.6, gy - 0.6, 0.6, 0.35, -0.6, 0, 6.2832); c.fill();
          });
          c.fillStyle = '#8a6a2a'; c.fillRect(-0.8, hy - 2.8, 1.6, 1.2);
        });
        /* the chin straps, loose, swinging */
        [-1, 1].forEach(function (s) {
          var sw = run ? Math.sin(g * 2 + s) * 1.4 : 0.5 * s;
          c.strokeStyle = '#3e2410'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(s * 7.6, hy + 6); c.quadraticCurveTo(s * 9 + sw * 0.5, hy + 8, s * 8.4 + sw, hy + 10.2); c.stroke();
          c.fillStyle = '#c9a040'; c.beginPath(); c.arc(s * 8.4 + sw, hy + 10.4, 0.65, 0, 6.2832); c.fill();
        });
        c.restore();
      } },

    /* the wolverine, a lumberjack: a red and black checked flannel shirt
       over his back with its collar up, a felling axe slung across it, a
       knitted cap behind his eyes with a turned-up brim and a bobble */
    lumberjack: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0;
        c.save(); c.scale(1, wolverineStretch(o));
        wornPic(c, 'lumberShirt', 0, -3, 22, function (c) {
          var k;
          var shirt = function (dx, dy) {
            c.beginPath(); c.moveTo(-7.4 + dx, -18 + dy);
            c.quadraticCurveTo(-11.8 + dx, -17.4 + dy, -12.2 + dx, -11 + dy);
            c.quadraticCurveTo(-12.8 + dx, -1 + dy, -11.2 + dx, 10.4 + dy);
            c.quadraticCurveTo(dx, 13.8 + dy, 11.2 + dx, 10.4 + dy);
            c.quadraticCurveTo(12.8 + dx, -1 + dy, 12.2 + dx, -11 + dy);
            c.quadraticCurveTo(11.8 + dx, -17.4 + dy, 7.4 + dx, -18 + dy);
            c.quadraticCurveTo(dx, -15.8 + dy, -7.4 + dx, -18 + dy); c.closePath();
          };
          c.fillStyle = SHD; shirt(1.4, 1.8); c.fill();
          c.fillStyle = '#c62c32'; shirt(0, 0); c.fill();
          c.save(); shirt(0, 0); c.clip();
          c.fillStyle = 'rgba(22,6,8,.55)';                                   // the check: dark bands each way
          for (k = -14.2; k < 14; k += 6.4) c.fillRect(k, -20, 3.2, 36);
          for (k = -18.6; k < 15; k += 6.4) c.fillRect(-14, k, 28, 3.2);
          c.strokeStyle = 'rgba(255,190,180,.13)'; c.lineWidth = 0.3; c.beginPath();
          for (k = -14; k < 14; k += 1.6) { c.moveTo(k, -20); c.lineTo(k, 16); }
          c.stroke();
          var sh = c.createLinearGradient(-12, 0, 12, 0); sh.addColorStop(0, 'rgba(255,220,210,.2)'); sh.addColorStop(0.45, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(24,0,0,.38)');
          c.fillStyle = sh; c.fillRect(-14, -20, 28, 36);
          c.strokeStyle = 'rgba(30,4,6,.5)'; c.lineWidth = 0.5; c.beginPath();
          c.moveTo(-11.8, -11); c.quadraticCurveTo(0, -8.2, 11.8, -11); c.moveTo(0, -9.4); c.lineTo(0, 13); c.stroke();
          c.restore();
          [-1, 1].forEach(function (s) {                                       // the collar's two points
            var cl = function (dx, dy) {
              c.beginPath(); c.moveTo(s * 1.2 + dx, -16 + dy); c.quadraticCurveTo(s * 5 + dx, -18.8 + dy, s * 8.2 + dx, -18 + dy);
              c.lineTo(s * 6.8 + dx, -13.4 + dy); c.quadraticCurveTo(s * 3 + dx, -13.8 + dy, s * 1.2 + dx, -16 + dy); c.closePath();
            };
            c.fillStyle = SHD; cl(1, 1.4); c.fill(); c.fillStyle = '#ac242c'; cl(0, 0); c.fill();
            c.save(); cl(0, 0); c.clip(); c.fillStyle = 'rgba(22,6,8,.5)'; c.fillRect(s * 3 - 1.1, -20, 2.2, 8); c.restore();
            c.strokeStyle = 'rgba(30,4,6,.55)'; c.lineWidth = 0.35; cl(0, 0); c.stroke();
          });
        });
        /* the axe across his back: the hickory haft, the head up by his
           left shoulder, painted red with a bright edge; rocking as he runs */
        c.save(); c.translate(0, -2); c.rotate(run ? Math.sin(g) * 0.04 : 0);
        wornPic(c, 'lumberAxe', 0, 0, 21, function (c) {
          c.save(); c.rotate(-0.62);
          c.fillStyle = SHD; c.fillRect(0.2, -13.3, 2.2, 31);
          var hg = c.createLinearGradient(-1.1, 0, 1.1, 0); hg.addColorStop(0, '#e6bc7c'); hg.addColorStop(0.5, '#b07c40'); hg.addColorStop(1, '#6a4418');
          c.fillStyle = hg; c.fillRect(-1.1, -15, 2.2, 31);
          c.strokeStyle = 'rgba(90,50,20,.4)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(-0.4, -14); c.lineTo(-0.3, 15); c.stroke();
          c.fillStyle = '#2a1a10'; c.fillRect(-1.25, 11, 2.5, 5.4);
          var ah = function (dx, dy) {
            c.beginPath(); c.moveTo(-1.7 + dx, -16 + dy); c.lineTo(1.7 + dx, -16 + dy); c.lineTo(2.1 + dx, -14.4 + dy);
            c.quadraticCurveTo(6.6 + dx, -15 + dy, 8.6 + dx, -18.8 + dy); c.quadraticCurveTo(9.9 + dx, -13.6 + dy, 8.6 + dx, -8.4 + dy);
            c.quadraticCurveTo(6.2 + dx, -11.4 + dy, 2.1 + dx, -11.8 + dy); c.lineTo(1.7 + dx, -10.2 + dy); c.lineTo(-1.7 + dx, -10.2 + dy);
            c.lineTo(-3.1 + dx, -13.1 + dy); c.closePath();
          };
          c.fillStyle = SHD; ah(1.3, 1.7); c.fill();
          c.fillStyle = '#c62c32'; ah(0, 0); c.fill();
          c.save(); ah(0, 0); c.clip();
          var eg = c.createLinearGradient(5.4, 0, 9.8, 0); eg.addColorStop(0, 'rgba(200,206,214,0)'); eg.addColorStop(0.35, '#c8ced6'); eg.addColorStop(1, '#f6f8fb');
          c.fillStyle = eg; c.fillRect(5.4, -20, 5, 13);
          c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-3.2, -16, 12, 1.2);
          c.restore();
          c.strokeStyle = 'rgba(40,10,10,.55)'; c.lineWidth = 0.4; ah(0, 0); c.stroke();
          c.restore();
        });
        c.restore();
        /* the knitted cap: ribbed, the brim turned up at the front, the bobble at the back */
        var hy = A.hy + 3.4;
        wornPic(c, 'lumberCap', 0, hy + 1, 10, function (c) {
          var k;
          var cap = function (dx, dy) { c.beginPath(); c.ellipse(dx, hy + dy, 7.6, 5.4, 0, 0, 6.2832); };
          c.fillStyle = SHD; cap(1.3, 1.7); c.fill();
          var cg = c.createRadialGradient(-2.4, hy - 0.6, 0.4, 0, hy + 1, 8.4); cg.addColorStop(0, '#f0b45a'); cg.addColorStop(0.6, '#d0802a'); cg.addColorStop(1, '#8a4a10');
          c.fillStyle = cg; cap(0, 0); c.fill();
          c.save(); cap(0, 0); c.clip();
          /* the knit: rows of stitches across, curving round the crown */
          for (k = 0; k < 4; k++) {
            var ry2 = hy - 0.6 + k * 1.6;
            for (var sx2 = -7.4; sx2 <= 7.4; sx2 += 1.15) {
              var yy = ry2 + (sx2 * sx2) * 0.03;
              c.strokeStyle = 'rgba(110,56,8,.5)'; c.lineWidth = 0.42; c.beginPath(); c.moveTo(sx2 - 0.5, yy - 0.5); c.lineTo(sx2, yy + 0.3); c.lineTo(sx2 + 0.5, yy - 0.5); c.stroke();
            }
          }
          /* the brim turned up at the front: a band of ribs, deeper in colour */
          var brim = function () { c.beginPath(); c.ellipse(0, hy, 7.6, 5.4, 0, Math.PI, 2 * Math.PI); c.ellipse(0, hy - 0.4, 7.6, 2.4, 0, 2 * Math.PI, Math.PI, true); c.closePath(); };
          c.fillStyle = '#a85a14'; brim(); c.fill();
          c.save(); brim(); c.clip();
          c.strokeStyle = 'rgba(255,200,130,.35)'; c.lineWidth = 0.5; c.beginPath();
          for (k = -7.4; k <= 7.4; k += 0.95) { c.moveTo(k, hy - 6); c.lineTo(k * 1.02, hy); }
          c.stroke();
          c.strokeStyle = 'rgba(60,24,2,.5)'; c.lineWidth = 0.4; c.beginPath();
          for (k = -6.95; k <= 7.4; k += 0.95) { c.moveTo(k, hy - 6); c.lineTo(k * 1.02, hy); }
          c.stroke();
          c.restore();
          c.strokeStyle = 'rgba(60,24,2,.6)'; c.lineWidth = 0.5; c.beginPath(); c.ellipse(0, hy - 0.4, 7.6, 2.4, 0, Math.PI * 1.04, Math.PI * 1.96); c.stroke();
          c.restore();
          var bx = 0.6, by = hy + 4.8;                                          // the bobble
          c.fillStyle = SHD; c.beginPath(); c.arc(bx + 1.2, by + 1.6, 2.9, 0, 6.2832); c.fill();
          for (k = 0; k < 9; k++) {
            var a = k / 9 * 6.2832, rr = k ? 1.8 : 0;
            c.fillStyle = k % 2 ? '#e8dcc0' : '#fbf6ea';
            c.beginPath(); c.arc(bx + Math.cos(a) * rr, by + Math.sin(a) * rr, 1.5, 0, 6.2832); c.fill();
          }
          c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(bx - 0.9, by - 0.9, 0.8, 0, 6.2832); c.fill();
        });
        c.restore();
      } },

    /* the snow monkey, a painter: a beret tipped on her crown, a black
       jumper with a rolled neck and her mustard painter's apron over it,
       stained with paint, brushes in its pocket; the palette in her left
       hand and the brush in her right, carried round with each sweep of
       her arms */
    painter: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0, k;
        var M = monkeySweep(o), w = M.w, surge = M.pull > 0 ? Math.sin(M.pull * Math.PI) * 0.07 : 0;
        var th = (150 - 110 * w) * Math.PI / 180, AL = 16.5;
        /* the sleeves of her black jumper, down each arm to the wrist, swept
           round with it (where bodyMonkey puts the arm) */
        [-1, 1].forEach(function (s) {
          var sx = s * 8.6, sy = -10 * (1 + surge);
          var hx = sx + s * Math.sin(th) * AL, hy2 = sy - Math.cos(th) * AL;
          var ux = hx - sx, uy = hy2 - sy, ul = Math.hypot(ux, uy); ux /= ul; uy /= ul;
          var nx = -uy, ny = ux, L = ul * 0.74, ex = sx + ux * L, ey = sy + uy * L;
          var slv = function (dx, dy) {
            c.beginPath(); c.moveTo(sx + nx * 5 + dx, sy + ny * 5 + dy); c.lineTo(ex + nx * 3.7 + dx, ey + ny * 3.7 + dy);
            c.lineTo(ex - nx * 3.7 + dx, ey - ny * 3.7 + dy); c.lineTo(sx - nx * 5 + dx, sy - ny * 5 + dy); c.closePath();
          };
          c.fillStyle = SHD; slv(1.3, 1.7); c.fill();
          var sg = c.createLinearGradient(sx + nx * 5, sy + ny * 5, sx - nx * 5, sy - ny * 5); sg.addColorStop(0, '#4a4a54'); sg.addColorStop(0.5, '#26262e'); sg.addColorStop(1, '#0c0c10');
          c.fillStyle = sg; slv(0, 0); c.fill();
          c.strokeStyle = 'rgba(150,150,170,.18)'; c.lineWidth = 0.4; c.beginPath();
          for (var q = 1; q < 5; q++) { var t = q / 5, px = sx + ux * L * t, py = sy + uy * L * t, ww = 5 - 1.3 * t; c.moveTo(px + nx * ww, py + ny * ww); c.lineTo(px - nx * ww, py - ny * ww); }
          c.stroke();
          c.strokeStyle = '#1a1a20'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(ex + nx * 3.8, ey + ny * 3.8); c.lineTo(ex - nx * 3.8, ey - ny * 3.8); c.stroke();   // the cuff
        });
        c.save(); c.scale(1, 1 + surge);
        /* the jumper over her front, black, ribbed at the hem; over it her
           painter's apron, mustard canvas stained with every colour, its
           strap round her neck, its ties at her waist and brushes standing
           in its pocket (the owner, 14 Dec 2026, chose this over the smock) */
        wornPic(c, 'painterJumper', 0, 1, 18, function (c) {
          var k;
          var jmp = function (dx, dy) {
            c.beginPath(); c.moveTo(-6 + dx, -12.6 + dy);
            c.quadraticCurveTo(-11.8 + dx, -12.2 + dy, -12.2 + dx, -6.6 + dy);
            c.quadraticCurveTo(-12.8 + dx, 4 + dy, -10.8 + dx, 15 + dy);
            c.quadraticCurveTo(dx, 18 + dy, 10.8 + dx, 15 + dy);
            c.quadraticCurveTo(12.8 + dx, 4 + dy, 12.2 + dx, -6.6 + dy);
            c.quadraticCurveTo(11.8 + dx, -12.2 + dy, 6 + dx, -12.6 + dy);
            c.quadraticCurveTo(dx, -11.2 + dy, -6 + dx, -12.6 + dy); c.closePath();
          };
          c.fillStyle = SHD; jmp(1.4, 1.8); c.fill();
          var jg = c.createLinearGradient(-12, -12, 12, 16); jg.addColorStop(0, '#4c4c56'); jg.addColorStop(0.5, '#24242c'); jg.addColorStop(1, '#0a0a0e');
          c.fillStyle = jg; jmp(0, 0); c.fill();
          c.save(); jmp(0, 0); c.clip();
          c.strokeStyle = 'rgba(160,160,180,.14)'; c.lineWidth = 0.45; c.beginPath();
          for (k = -12; k <= 12; k += 1.3) { c.moveTo(k, -13); c.quadraticCurveTo(k * 1.05, 2, k * 0.95, 18); }
          c.stroke();
          c.fillStyle = '#16161c'; c.fillRect(-13, 13, 26, 5);
          c.strokeStyle = 'rgba(160,160,180,.2)'; c.lineWidth = 0.4; c.beginPath(); for (k = -12; k <= 12; k += 1) { c.moveTo(k, 13.2); c.lineTo(k, 17.6); } c.stroke();
          c.restore();
          /* the apron */
          var apr = function (dx, dy) {
            c.beginPath(); c.moveTo(-5 + dx, -7.4 + dy); c.lineTo(5 + dx, -7.4 + dy); c.lineTo(6.2 + dx, 0.6 + dy);
            c.quadraticCurveTo(9.6 + dx, 1.6 + dy, 9.4 + dx, 6 + dy); c.lineTo(8.6 + dx, 15.4 + dy);
            c.quadraticCurveTo(dx, 17.2 + dy, -8.6 + dx, 15.4 + dy); c.lineTo(-9.4 + dx, 6 + dy);
            c.quadraticCurveTo(-9.6 + dx, 1.6 + dy, -6.2 + dx, 0.6 + dy); c.closePath();
          };
          c.strokeStyle = '#a8741c'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-4.4, -7.2); c.quadraticCurveTo(-5.4, -10, -3.6, -11.4); c.moveTo(4.4, -7.2); c.quadraticCurveTo(5.4, -10, 3.6, -11.4); c.stroke();
          c.fillStyle = SHD; apr(1.2, 1.6); c.fill();
          var ag = c.createLinearGradient(-9, -7, 9, 16); ag.addColorStop(0, '#f6cc5c'); ag.addColorStop(0.55, '#e0a830'); ag.addColorStop(1, '#a8741c');
          c.fillStyle = ag; apr(0, 0); c.fill();
          c.save(); apr(0, 0); c.clip();
          c.strokeStyle = 'rgba(120,80,10,.3)'; c.lineWidth = 0.35; c.beginPath(); for (k = -9; k <= 9; k += 0.9) { c.moveTo(k, -8); c.lineTo(k, 17); } c.stroke();
          /* the stains: splashes and drips, every colour she uses */
          [[-4.6, -3.4, 1.5, '#e2443a', 2.6], [3.6, -1.6, 1.2, '#2f74c8', 1.8], [-6, 9.6, 1.3, '#3aa65a', 0], [6.4, 11, 1.1, '#9a4ac8', 1.6],
           [1, 2.6, 0.9, '#ffffff', 0], [-1.6, 13, 1.1, '#e2443a', 0], [5.6, 4.6, 0.8, '#f08a2a', 1.4]].forEach(function (d, i) {
            c.fillStyle = d[3]; c.beginPath();
            for (var q = 0; q < 8; q++) { var a = q / 8 * 6.2832, rr = d[2] * (q % 2 ? 0.65 : 1.2); c.lineTo(d[0] + Math.cos(a) * rr, d[1] + Math.sin(a) * rr); }
            c.closePath(); c.fill();
            if (d[4]) { c.fillRect(d[0] - 0.3, d[1], 0.6, d[4]); c.beginPath(); c.arc(d[0], d[1] + d[4], 0.45, 0, 6.2832); c.fill(); }
          });
          c.restore();
          c.strokeStyle = 'rgba(110,70,8,.55)'; c.lineWidth = 0.4; apr(0, 0); c.stroke();
          [-1, 1].forEach(function (s) { c.strokeStyle = '#b07c20'; c.lineWidth = 1; c.beginPath(); c.moveTo(s * 9.2, 2.4); c.quadraticCurveTo(s * 11.6, 3.4, s * 12.4, 6); c.stroke(); });
          /* the pocket, and the brushes standing in it */
          [[-3, '#c8283a'], [-0.6, '#f2e6c8'], [1.8, '#2a5a9a']].forEach(function (b, i) {
            c.fillStyle = b[1]; c.fillRect(b[0] - 0.45, 1.6 - i * 0.6, 0.9, 5);
            c.fillStyle = '#c8ccd4'; c.fillRect(b[0] - 0.55, 5.4, 1.1, 1);
          });
          c.fillStyle = 'rgba(60,36,4,.3)'; c.fillRect(-5.2, 6.8, 10.4, 1);
          c.fillStyle = '#d29a26'; c.fillRect(-5.2, 6.2, 10.4, 5.4);
          c.strokeStyle = 'rgba(255,240,200,.6)'; c.lineWidth = 0.3; c.setLineDash([0.5, 0.5]); c.strokeRect(-4.8, 6.6, 9.6, 4.6); c.setLineDash([]);
        });
        /* the roll of her jumper's neck, under her chin */
        c.strokeStyle = SHD; c.lineWidth = 2.8; c.beginPath(); c.ellipse(1, -8.4, 6.4, 2, 0, 0.1, Math.PI - 0.1); c.stroke();
        c.strokeStyle = '#1c1c22'; c.lineWidth = 2.8; c.beginPath(); c.ellipse(0, -9.4, 6.4, 2, 0, 0.1, Math.PI - 0.1); c.stroke();
        c.strokeStyle = 'rgba(160,160,180,.3)'; c.lineWidth = 0.4; c.beginPath();
        for (k = 0.3; k < 3; k += 0.32) { var cx3 = Math.cos(k) * 6.4, cy3 = -9.4 + Math.sin(k) * 2; c.moveTo(cx3, cy3 - 1.2); c.lineTo(cx3, cy3 + 1.2); }
        c.stroke();
        c.restore();
        /* the palette and the brush, in her hands: where bodyMonkey puts them */
        [-1, 1].forEach(function (s) {
          var sx = s * 8.6, sy = -10 * (1 + surge);
          var hx = sx + s * Math.sin(th) * AL, hy2 = sy - Math.cos(th) * AL, ang2 = Math.atan2(hx - sx, -(hy2 - sy));
          c.save(); c.translate(hx, hy2); c.rotate(ang2);
          if (s < 0) {                                                          // the palette, its thumb hole, the colours on it
            var pal = function (dx, dy) {
              c.beginPath(); c.moveTo(-1 + dx, -6 + dy); c.quadraticCurveTo(6 + dx, -6.4 + dy, 6.2 + dx, 0 + dy);
              c.quadraticCurveTo(6 + dx, 5 + dy, 0 + dx, 5.2 + dy); c.quadraticCurveTo(-5.6 + dx, 5.2 + dy, -6 + dx, 0 + dy);
              c.quadraticCurveTo(-5.8 + dx, -2.6 + dy, -3.2 + dx, -2.4 + dy); c.quadraticCurveTo(-1.6 + dx, -2.2 + dy, -1 + dx, -6 + dy); c.closePath();
            };
            c.fillStyle = SHD; pal(1.3, 1.7); c.fill();
            var pg = c.createLinearGradient(-6, -6, 6, 5); pg.addColorStop(0, '#e8c48a'); pg.addColorStop(1, '#a8743a');
            c.fillStyle = pg; pal(0, 0); c.fill();
            c.strokeStyle = 'rgba(90,50,16,.5)'; c.lineWidth = 0.4; pal(0, 0); c.stroke();
            [[3.2, -3.2, '#e2443a'], [4.6, 0.6, '#f2c230'], [2.6, 3.4, '#3aa65a'], [-1.4, 3.6, '#2f74c8'], [-4, 1.4, '#ffffff']].forEach(function (d) {
              c.fillStyle = d[2]; c.beginPath(); c.arc(d[0], d[1], 1.05, 0, 6.2832); c.fill();
            });
          } else {                                                              // the brush, out past her hand, its tip wet with red
            c.fillStyle = SHD; c.fillRect(-0.7 + 1, -9 + 1.4, 1.4, 12);
            c.fillStyle = '#2a5a9a'; c.fillRect(-0.6, -3, 1.2, 6.4);
            c.fillStyle = '#c8ccd4'; c.fillRect(-0.75, -5, 1.5, 2.2);
            c.fillStyle = '#5a3a1e'; c.beginPath(); c.moveTo(-0.8, -5); c.quadraticCurveTo(-1, -8, 0, -9.4); c.quadraticCurveTo(1, -8, 0.8, -5); c.closePath(); c.fill();
            c.fillStyle = '#e2443a'; c.beginPath(); c.moveTo(-0.6, -7.6); c.quadraticCurveTo(0, -9.8, 0.6, -7.6); c.quadraticCurveTo(0, -8.4, -0.6, -7.6); c.fill();
          }
          c.restore();
        });
        /* the beret on her crown, tipped to her right, the stalk at its middle */
        var by = A.hy - 6.6;
        c.save(); c.scale(1, 1 + surge);
        wornPic(c, 'painterBeret', 1.4, by, 10, function (c) {
          c.save(); c.translate(1.4, by); c.rotate(0.2);
          c.fillStyle = SHD; c.beginPath(); c.ellipse(1.3, 1.7, 7.6, 4.4, 0, 0, 6.2832); c.fill();
          var bg = c.createRadialGradient(-2.6, -1.6, 0.4, 0, 0, 8); bg.addColorStop(0, '#4a5a86'); bg.addColorStop(0.6, '#26304e'); bg.addColorStop(1, '#10162a');
          c.fillStyle = bg; c.beginPath(); c.ellipse(0, 0, 7.6, 4.4, 0, 0, 6.2832); c.fill();
          c.strokeStyle = 'rgba(160,180,230,.25)'; c.lineWidth = 0.45; c.beginPath(); c.ellipse(0, 0.4, 5.6, 3, 0, 3.4, 5.6); c.stroke();
          c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 0.4; c.beginPath(); c.ellipse(0.4, 0.8, 6, 3.2, 0, 0.2, 2.4); c.stroke();
          c.strokeStyle = '#141a2e'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, 0); c.lineTo(0.6, -1.4); c.stroke();
          c.restore();
        });
        c.restore();
      } },

    /* the raven, a detective: a fedora pulled down over his head, its
       crown pinched and banded; a belted trench coat over his back with
       the collar turned up and straps on the shoulders; a magnifying glass
       hung at his side */
    detective: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0;
        wornPic(c, 'detCoat', 0, 1, 15, function (c) {
          var coat = function (dx, dy) {
            c.beginPath(); c.moveTo(-3.8 + dx, -10.6 + dy);
            c.quadraticCurveTo(-6.8 + dx, -10.2 + dy, -6.9 + dx, -6 + dy);
            c.quadraticCurveTo(-7.6 + dx, 3 + dy, -6 + dx, 11.8 + dy);
            c.quadraticCurveTo(dx, 14 + dy, 6 + dx, 11.8 + dy);
            c.quadraticCurveTo(7.6 + dx, 3 + dy, 6.9 + dx, -6 + dy);
            c.quadraticCurveTo(6.8 + dx, -10.2 + dy, 3.8 + dx, -10.6 + dy);
            c.quadraticCurveTo(dx, -9.2 + dy, -3.8 + dx, -10.6 + dy); c.closePath();
          };
          c.fillStyle = SHD; coat(1.3, 1.7); c.fill();
          var cg = c.createLinearGradient(-7, -10, 7, 12); cg.addColorStop(0, '#e2c896'); cg.addColorStop(0.55, '#bc9a64'); cg.addColorStop(1, '#7a5a30');
          c.fillStyle = cg; coat(0, 0); c.fill();
          c.save(); coat(0, 0); c.clip();
          c.strokeStyle = 'rgba(80,56,24,.5)'; c.lineWidth = 0.45; c.beginPath();
          c.moveTo(-6.8, -5); c.quadraticCurveTo(0, -2.6, 6.8, -5);             // the storm flap across the shoulders
          c.moveTo(0, 6); c.lineTo(0, 14);                                    // the vent
          c.moveTo(-4, 4.6); c.quadraticCurveTo(-4.6, 9, -4.2, 13); c.moveTo(4, 4.6); c.quadraticCurveTo(4.6, 9, 4.2, 13);
          c.stroke();
          c.fillStyle = 'rgba(255,240,210,.25)'; c.beginPath(); c.ellipse(-3, -6, 3, 1.6, -0.3, 0, 6.2832); c.fill();
          c.fillStyle = '#8a6a3a'; c.fillRect(-8, 2, 16, 2);                    // the belt
          c.fillStyle = 'rgba(255,230,190,.3)'; c.fillRect(-8, 2, 16, 0.5);
          c.restore();
          c.strokeStyle = '#4a3418'; c.lineWidth = 0.55; c.strokeRect(-1.3, 1.7, 2.6, 2.6);   // its buckle
          [-1, 1].forEach(function (s) {                                       // the shoulder straps and their buttons
            c.fillStyle = '#a88452'; c.save(); c.translate(s * 5.2, -7.4); c.rotate(s * 0.5); c.fillRect(-0.9, -2.2, 1.8, 4); c.restore();
            c.fillStyle = '#3a2a14'; c.beginPath(); c.arc(s * 4.6, -8.4, 0.45, 0, 6.2832); c.fill();
          });
          [-1, 1].forEach(function (s) {                                       // the collar turned up round his neck
            var cl = function (dx, dy) {
              c.beginPath(); c.moveTo(s * 0.6 + dx, -9.6 + dy); c.quadraticCurveTo(s * 3 + dx, -12.6 + dy, s * 5.6 + dx, -11.6 + dy);
              c.lineTo(s * 5 + dx, -8.4 + dy); c.quadraticCurveTo(s * 2.6 + dx, -8.4 + dy, s * 0.6 + dx, -9.6 + dy); c.closePath();
            };
            c.fillStyle = SHD; cl(0.9, 1.2); c.fill(); c.fillStyle = s < 0 ? '#d4b47e' : '#a8844c'; cl(0, 0); c.fill();
            c.strokeStyle = 'rgba(80,56,24,.55)'; c.lineWidth = 0.35; cl(0, 0); c.stroke();
          });
        });
        /* the magnifying glass, hung from the belt at his side, swinging */
        var mw = run ? Math.sin(g * 1.6) * 0.2 : 0.15;
        c.save(); c.translate(6.8, 3.2); c.rotate(-0.5 + mw);
        c.fillStyle = SHD; c.fillRect(-0.5 + 0.9, 0.9, 1, 5.4); c.beginPath(); c.arc(0.9, 9.2, 2.6, 0, 6.2832); c.fill();
        c.fillStyle = '#3a2414'; c.fillRect(-0.55, 0, 1.1, 5.4);
        c.strokeStyle = '#c9a040'; c.lineWidth = 0.9; c.beginPath(); c.arc(0, 8.2, 2.4, 0, 6.2832); c.stroke();
        var gl = c.createRadialGradient(-0.8, 7.4, 0.2, 0, 8.2, 2.4); gl.addColorStop(0, 'rgba(255,255,255,.9)'); gl.addColorStop(1, 'rgba(160,210,240,.55)');
        c.fillStyle = gl; c.beginPath(); c.arc(0, 8.2, 2, 0, 6.2832); c.fill();
        c.restore();
        /* the fedora */
        var hy = A.hy + 2;
        wornPic(c, 'detHat', 0, hy, 9, function (c) {
          c.fillStyle = SHD; c.beginPath(); c.ellipse(1.2, hy + 1.6, 7, 6.2, 0, 0, 6.2832); c.fill();
          var bg = c.createRadialGradient(-2.6, hy - 2.6, 0.4, 0, hy, 7.4); bg.addColorStop(0, '#9a7a56'); bg.addColorStop(0.6, '#6a4c2e'); bg.addColorStop(1, '#3a2614');
          c.fillStyle = bg; c.beginPath(); c.ellipse(0, hy, 7, 6.2, 0, 0, 6.2832); c.fill();
          c.strokeStyle = 'rgba(30,18,8,.5)'; c.lineWidth = 0.5; c.beginPath(); c.ellipse(0, hy, 6.6, 5.8, 0, 0, 6.2832); c.stroke();
          c.fillStyle = SHD; c.beginPath(); c.ellipse(0.7, hy + 1.2, 4.4, 3.9, 0, 0, 6.2832); c.fill();
          var cg = c.createRadialGradient(-1.6, hy - 1.8, 0.3, 0, hy, 4.6); cg.addColorStop(0, '#b08c64'); cg.addColorStop(1, '#5e4228');
          c.fillStyle = cg; c.beginPath(); c.ellipse(0, hy + 0.3, 4.2, 3.7, 0, 0, 6.2832); c.fill();
          c.strokeStyle = '#1e140c'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, hy + 0.3, 4.2, 3.7, 0, 0, 6.2832); c.stroke();   // the band
          c.strokeStyle = 'rgba(40,24,10,.6)'; c.lineWidth = 0.6; c.beginPath();   // the pinch at the front, the crease along the top
          c.moveTo(0, hy - 2.6); c.lineTo(0, hy + 2.6); c.moveTo(-1.6, hy - 2.6); c.quadraticCurveTo(-1.2, hy - 1.4, -1.9, hy - 0.6);
          c.moveTo(1.6, hy - 2.6); c.quadraticCurveTo(1.2, hy - 1.4, 1.9, hy - 0.6); c.stroke();
          c.fillStyle = 'rgba(255,236,200,.3)'; c.beginPath(); c.ellipse(-1.8, hy - 1.2, 1.2, 1.8, 0.2, 0, 6.2832); c.fill();
          c.fillStyle = '#1e140c'; c.beginPath(); c.ellipse(4, hy + 1.6, 1, 0.7, 0.6, 0, 6.2832); c.fill();   // the bow of the band
        });
      } },

    /* the polar bear, a hockey player: his team's red jersey over his back
       with the stripes at the hem and the sleeves and his number on it, a
       helmet behind his eyes with a clear visor over them, and his stick
       held across him, the taped blade out on the ice past his paw */
    hockey: {
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0;
        wornPic(c, 'hockeyJersey', 0, -3, 24, function (c) {
          var k;
          var jer = function (dx, dy) {
            c.beginPath(); c.moveTo(-6.4 + dx, -21.6 + dy);
            c.quadraticCurveTo(-13.6 + dx, -21.2 + dy, -16.2 + dx, -16.6 + dy);
            c.lineTo(-17 + dx, -10.6 + dy); c.lineTo(-13.8 + dx, -10 + dy);
            c.quadraticCurveTo(-14.8 + dx, 2 + dy, -13.2 + dx, 14.2 + dy);
            c.quadraticCurveTo(dx, 17 + dy, 13.2 + dx, 14.2 + dy);
            c.quadraticCurveTo(14.8 + dx, 2 + dy, 13.8 + dx, -10 + dy);
            c.lineTo(17 + dx, -10.6 + dy); c.lineTo(16.2 + dx, -16.6 + dy);
            c.quadraticCurveTo(13.6 + dx, -21.2 + dy, 6.4 + dx, -21.6 + dy);
            c.quadraticCurveTo(dx, -19 + dy, -6.4 + dx, -21.6 + dy); c.closePath();
          };
          c.fillStyle = SHD; jer(1.5, 2); c.fill();
          var jg = c.createLinearGradient(-14, -20, 14, 14); jg.addColorStop(0, '#ee4a54'); jg.addColorStop(0.55, '#c42634'); jg.addColorStop(1, '#7a101c');
          c.fillStyle = jg; jer(0, 0); c.fill();
          c.save(); jer(0, 0); c.clip();
          c.fillStyle = '#ffffff'; c.fillRect(-18, 7.6, 36, 2.2); c.fillRect(-18, 11.6, 36, 1.4);   // the hem's stripes
          c.fillStyle = '#1c2c66'; c.fillRect(-18, 9.8, 36, 1.8);
          [-1, 1].forEach(function (s) {                                       // and the sleeves'
            c.fillStyle = '#ffffff'; c.fillRect(s < 0 ? -18 : 14.2, -17, 3.8, 1.6);
            c.fillStyle = '#1c2c66'; c.fillRect(s < 0 ? -18 : 14.2, -15.4, 3.8, 1.4);
          });
          var sh = c.createLinearGradient(-14, 0, 14, 0); sh.addColorStop(0, 'rgba(255,220,220,.22)'); sh.addColorStop(0.45, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(30,0,6,.3)');
          c.fillStyle = sh; c.fillRect(-18, -24, 36, 42);
          c.strokeStyle = 'rgba(70,0,10,.35)'; c.lineWidth = 0.5; c.beginPath();
          c.moveTo(-13.6, -10.6); c.quadraticCurveTo(-11, -14, -8.6, -18.6); c.moveTo(13.6, -10.6); c.quadraticCurveTo(11, -14, 8.6, -18.6);
          c.stroke();
          c.restore();
          /* his number on his back: a 7, white edged with navy */
          var seven = function (dx, dy) {
            c.beginPath(); c.moveTo(-4.4 + dx, -12 + dy); c.lineTo(4.6 + dx, -12 + dy); c.lineTo(4.6 + dx, -9.8 + dy);
            c.lineTo(-0.2 + dx, 1.4 + dy); c.lineTo(-3.4 + dx, 1.4 + dy); c.lineTo(1.2 + dx, -9.6 + dy); c.lineTo(-4.4 + dx, -9.6 + dy); c.closePath();
          };
          c.fillStyle = SHD; seven(1, 1.3); c.fill();
          c.strokeStyle = '#1c2c66'; c.lineWidth = 1.6; c.lineJoin = 'round'; seven(0, 0); c.stroke();
          c.fillStyle = '#ffffff'; seven(0, 0); c.fill();
          /* the collar round his neck */
          c.strokeStyle = '#1c2c66'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-6.4, -21.4); c.quadraticCurveTo(0, -18.6, 6.4, -21.4); c.stroke();
          c.strokeStyle = '#ffffff'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-6.2, -20.6); c.quadraticCurveTo(0, -17.8, 6.2, -20.6); c.stroke();
        });
        /* the stick, held across him, rocking a little as he runs */
        c.save(); c.translate(0, -6); c.rotate(run ? Math.sin(g * 0.8) * 0.05 : 0); c.translate(0, 6);
        var x0 = 12.6, y0 = 6.4, x1 = -12.8, y1 = -27.4;
        c.lineCap = 'round';
        c.strokeStyle = SHD; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x0 + 1.4, y0 + 1.8); c.lineTo(x1 + 1.4, y1 + 1.8); c.stroke();
        var blade = function (dx, dy) {
          c.beginPath(); c.moveTo(x1 + 0.6 + dx, y1 - 0.6 + dy); c.quadraticCurveTo(x1 - 4 + dx, y1 - 2.6 + dy, x1 - 8.4 + dx, y1 - 1.8 + dy);
          c.quadraticCurveTo(x1 - 9.4 + dx, y1 + 0.4 + dy, x1 - 8 + dx, y1 + 1.4 + dy); c.quadraticCurveTo(x1 - 3.6 + dx, y1 + 1.2 + dy, x1 - 0.4 + dx, y1 + 1.4 + dy); c.closePath();
        };
        c.fillStyle = SHD; blade(1.4, 1.8); c.fill();
        var sg = c.createLinearGradient(x0, y0 - 1, x0 + 1.6, y0 + 1); sg.addColorStop(0, '#e8c48c'); sg.addColorStop(1, '#a87a40');
        c.strokeStyle = '#c89a5a'; c.lineWidth = 2.1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        c.strokeStyle = 'rgba(255,240,210,.55)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(x0 - 0.6, y0 - 0.4); c.lineTo(x1 - 0.6, y1 - 0.4); c.stroke();
        c.strokeStyle = '#1c2c66'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x0 - 4.4, y0 - 5.8); c.lineTo(x0 - 6.4, y0 - 8.4); c.stroke();   // a sticker on the shaft
        c.strokeStyle = '#f4f4f0'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + 0.6, y0 + 0.8); c.stroke();          // the knob of tape at the top
        c.fillStyle = '#1e2026'; blade(0, 0); c.fill();
        c.strokeStyle = 'rgba(240,240,240,.55)'; c.lineWidth = 0.35; c.beginPath();
        for (var q = 1; q < 5; q++) { var bx = x1 - q * 1.8; c.moveTo(bx, y1 - 1.6 + q * 0.1); c.lineTo(bx - 0.4, y1 + 1.2); }
        c.stroke();
        c.restore();
        /* the helmet, navy with a white stripe and vents, behind his eyes; the visor clear over them */
        var hy = A.hy + 2.8;
        wornPic(c, 'hockeyHelm', 0, hy - 2, 12, function (c) {
          var k;
          c.fillStyle = SHD; c.beginPath(); c.ellipse(1.3, hy + 1.7, 7, 5.6, 0, 0, 6.2832); c.fill();
          var hg = c.createRadialGradient(-2.4, hy - 2.4, 0.4, 0, hy, 7.4); hg.addColorStop(0, '#4a64b2'); hg.addColorStop(0.6, '#20347a'); hg.addColorStop(1, '#0e1a44');
          c.fillStyle = hg; c.beginPath(); c.ellipse(0, hy, 7, 5.6, 0, 0, 6.2832); c.fill();
          c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, hy, 1.1, 5.5, 0, 0, 6.2832); c.fill();
          c.fillStyle = '#0a1230';
          for (k = -1; k <= 1; k += 2) { c.beginPath(); c.ellipse(k * 3.4, hy - 0.6, 0.6, 1.8, k * 0.2, 0, 6.2832); c.fill(); c.beginPath(); c.ellipse(k * 2.4, hy + 3, 0.5, 1.1, k * 0.3, 0, 6.2832); c.fill(); }
          c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-3.2, hy - 2.8, 2, 0.9, -0.5, 0, 6.2832); c.fill();
          /* the visor: clear, over his eyes, its edge and a glint on it */
          var vy = hy - 5.4;
          c.fillStyle = 'rgba(200,230,250,.35)'; c.beginPath(); c.moveTo(-6.4, vy + 1.4); c.quadraticCurveTo(0, vy - 5.6, 6.4, vy + 1.4);
          c.quadraticCurveTo(0, vy - 1.6, -6.4, vy + 1.4); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(235,248,255,.9)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-6.4, vy + 1.4); c.quadraticCurveTo(0, vy - 5.6, 6.4, vy + 1.4); c.stroke();
          c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 0.45; c.beginPath(); c.moveTo(-3.6, vy - 1.6); c.quadraticCurveTo(-1.6, vy - 2.6, 0.4, vy - 2.6); c.stroke();
          c.fillStyle = '#c8ccd6'; [-1, 1].forEach(function (s) { c.beginPath(); c.arc(s * 6.3, vy + 1.6, 0.7, 0, 6.2832); c.fill(); });
        });
      } },

    /* Arctic Fox — the kitsune (22 Dec 2026, the owner chose it of four):
       the fox spirit of the shrines, with nine tails. A white fox mask
       painted in red over his face; round his neck a twisted rope of
       red and white, knotted at his nape, a golden bell hanging from the
       knot and the rope's two tasselled ends streaming back over his
       shoulders; zigzag paper streamers (shide) hanging from it either
       side; two small wisps of blue foxfire floating beside him. He is
       white, and so are the mask and the paper: each is drawn round in
       his slate and throws its shadow, so it reads on his fur. The mask
       and the rope never change shape (wornPic); the streamers, the
       tassels and the fire move, and are painted each frame. Everything
       sways with his head and shoulders (sx, as in bodyFox). */
    kitsune: {
      pal: { whisker: 'rgba(0,0,0,0)', tails: 9, tailArt: 'anime' },   // his whiskers under the mask; nine tails (foxTails, kitTail)
      paint: function (c, S, A, o) {
        var run = (o && !o.still) ? 1 : 0, g = run ? (o.gait || 0) : 0;
        var sw = run ? Math.sin(g) * 0.9 : 0;
        var sx = function (y) { return sw * Math.sin(y * 0.055); };
        c.lineCap = 'round'; c.lineJoin = 'round';
        var RED = '#d6282c', RED_D = '#86121a', INK = 'rgba(36,48,66,.9)';
        /* the foxfire: a wisp by his left shoulder and one by his right
           hip, each a flame trailing back, bobbing on its own time */
        [[-15.6, -9, 0], [14.8, 11, 2.2]].forEach(function (F) {
          var t = (o && o.t) || g, bob = Math.sin(t * 1.3 + F[2]) * 1.3, fx = F[0] + Math.cos(t * 0.9 + F[2]) * 0.6, fy = F[1] + bob;
          var lick = run ? Math.sin(g * 5 + F[2]) * 0.6 : 0;
          glowAt(c, fx, fy + 1, 7, [[0, '120,220,255', 0.55], [1, '120,220,255', 0]], 1);
          /* a round head in front, three tongues licking back from it */
          var fl = function (k) {
            var L = lick * k;
            c.beginPath(); c.moveTo(fx - 2.2 * k, fy);
            c.bezierCurveTo(fx - 2.3 * k, fy - 2.7 * k, fx + 2.3 * k, fy - 2.7 * k, fx + 2.2 * k, fy);
            c.quadraticCurveTo(fx + 2.3 * k, fy + 2.4 * k, fx + (1.9 + L) * k, fy + 4.8 * k);
            c.quadraticCurveTo(fx + 1.1 * k, fy + 3.4 * k, fx + 0.8 * k, fy + 3.6 * k);
            c.quadraticCurveTo(fx + (0.9 - L * 0.5) * k, fy + 5.6 * k, fx + (0.2 - L) * k, fy + 7.6 * k);
            c.quadraticCurveTo(fx - 0.4 * k, fy + 4.6 * k, fx - 0.8 * k, fy + 3.8 * k);
            c.quadraticCurveTo(fx - 1.2 * k, fy + 4.6 * k, fx + (-1.6 + L) * k, fy + 5.8 * k);
            c.quadraticCurveTo(fx - 2.4 * k, fy + 2.8 * k, fx - 2.2 * k, fy); c.closePath();
          };
          var fg = c.createRadialGradient(fx - 0.4, fy - 0.6, 0.2, fx, fy + 1.6, 5.6);
          fg.addColorStop(0, '#e8fcff'); fg.addColorStop(0.4, '#6fd2ff'); fg.addColorStop(0.8, '#2a86e8'); fg.addColorStop(1, '#1a50b8');
          c.fillStyle = fg; fl(1); c.fill();
          c.strokeStyle = 'rgba(20,64,150,.75)'; c.lineWidth = 0.45; fl(1); c.stroke();
          c.fillStyle = 'rgba(240,253,255,.92)'; fl(0.5); c.fill();                // the white heart of it
        });
        /* the streamers: zigzag strips of paper hanging from the rope on
           his shoulders, lying back and out, fluttering as he trots */
        [-1, 1].forEach(function (s) {
          var y0 = -20.6, x0 = sx(y0) + s * 5.4, fl = run ? Math.sin(g * 3 + s) * 0.16 : 0;
          c.save(); c.translate(x0, y0); c.rotate(-s * 0.42 + fl);
          var Z = [[0, 0], [1.2, 1.9], [-0.3, 3.6], [1, 5.5], [-0.4, 7.2], [0.7, 9]];
          var zig = function (dx, dy) { c.beginPath(); c.moveTo(Z[0][0] + dx, Z[0][1] + dy); for (var i = 1; i < Z.length; i++) c.lineTo(Z[i][0] + dx, Z[i][1] + dy); };
          c.lineJoin = 'miter'; c.lineCap = 'butt';
          c.strokeStyle = SHD; c.lineWidth = 2; zig(0.9, 1.2); c.stroke();
          c.strokeStyle = INK; c.lineWidth = 2.1; zig(0, 0); c.stroke();
          c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; zig(0, 0); c.stroke();
          c.strokeStyle = 'rgba(150,164,190,.55)'; c.lineWidth = 0.4; zig(0.35, 0.2); c.stroke();
          c.restore();
        });
        c.lineJoin = 'round'; c.lineCap = 'round';
        /* the rope's two ends from the knot, back over his shoulders, a
           red tassel on each */
        [-1, 1].forEach(function (s) {
          var y0 = -20, x0 = sx(y0), fl = run ? Math.sin(g * 2.4 + s * 1.3) * 0.9 : 0;
          var ex = x0 + s * 2.6 + fl, ey = -13.6;
          c.strokeStyle = SHD; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0 + 0.9, y0 + 1.2); c.quadraticCurveTo(x0 + s * 1.6 + 0.9, -16.6 + 1.2, ex + 0.9, ey + 1.2); c.stroke();
          c.strokeStyle = RED_D; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + s * 1.6, -16.6, ex, ey); c.stroke();
          c.strokeStyle = RED; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + s * 1.6, -16.6, ex, ey); c.stroke();
          var tas = function (dx, dy) { c.beginPath(); c.moveTo(ex - 0.9 + dx, ey + dy); c.lineTo(ex + 0.9 + dx, ey + dy); c.lineTo(ex + 1.5 + fl * 0.3 + dx, ey + 3.4 + dy); c.lineTo(ex - 1.5 + fl * 0.3 + dx, ey + 3.4 + dy); c.closePath(); };
          c.fillStyle = SHD; tas(0.9, 1.2); c.fill();
          var tg = c.createLinearGradient(ex - 1.5, ey, ex + 1.5, ey + 3.4); tg.addColorStop(0, '#ff6a5a'); tg.addColorStop(0.5, RED); tg.addColorStop(1, RED_D);
          c.fillStyle = tg; tas(0, 0); c.fill();
          c.strokeStyle = 'rgba(90,10,14,.6)'; c.lineWidth = 0.3; c.beginPath();
          for (var q = -1; q <= 1; q++) { c.moveTo(ex + q * 0.6, ey + 0.6); c.lineTo(ex + q * 0.9 + fl * 0.3, ey + 3.2); }
          c.stroke();
          c.fillStyle = '#e8b830'; c.fillRect(ex - 1, ey - 0.5, 2, 0.9);          // the gold binding
        });
        /* the rope across his neck, its knot and the bell */
        c.save(); c.translate(sx(-20.8), 0);
        wornPic(c, 'kitRope', 0, -20.2, 10.5, function (c) {
          var rope = function (dx, dy) { c.beginPath(); c.moveTo(-9 + dx, -21.6 + dy); c.quadraticCurveTo(dx, -19.6 + dy, 9 + dx, -21.6 + dy); };
          c.strokeStyle = SHD; c.lineWidth = 2.8; rope(1, 1.3); c.stroke();
          c.strokeStyle = INK; c.lineWidth = 3; rope(0, 0); c.stroke();
          c.strokeStyle = RED; c.lineWidth = 2.2; rope(0, 0); c.stroke();
          /* the twist: white strands wound round the red */
          c.strokeStyle = '#ffffff'; c.lineWidth = 0.75; c.beginPath();
          for (var i = -8; i <= 8; i += 1.6) {
            var t = (i + 9) / 18, y = (1 - t) * (1 - t) * -21.6 + 2 * (1 - t) * t * -19.6 + t * t * -21.6;
            c.moveTo(i - 0.5, y - 0.9); c.lineTo(i + 0.5, y + 0.9);
          }
          c.stroke();
          c.strokeStyle = 'rgba(255,190,180,.55)'; c.lineWidth = 0.4; rope(-0.2, -0.6); c.stroke();
          /* the knot at his nape: two loops and the middle */
          [-1, 1].forEach(function (s) {
            var lp = function (dx, dy) { c.beginPath(); c.ellipse(s * 2.2 + dx, -21.4 + dy, 1.9, 1.2, s * 0.5, 0, 6.2832); };
            c.fillStyle = SHD; lp(0.8, 1.1); c.fill();
            c.fillStyle = RED; lp(0, 0); c.fill(); c.strokeStyle = INK; c.lineWidth = 0.45; lp(0, 0); c.stroke();
            c.fillStyle = 'rgba(80,8,12,.55)'; c.beginPath(); c.ellipse(s * 2.2, -21.4, 0.8, 0.45, s * 0.5, 0, 6.2832); c.fill();
          });
          c.fillStyle = RED_D; c.beginPath(); c.ellipse(0, -20.6, 1.1, 1, 0, 0, 6.2832); c.fill();
          c.strokeStyle = INK; c.lineWidth = 0.4; c.stroke();
          /* the bell, gold, its slit and its round mouth, hung below the knot */
          var by = -17.6;
          c.fillStyle = SHD; c.beginPath(); c.arc(1, by + 1.3, 2.1, 0, 6.2832); c.fill();
          var bg = c.createRadialGradient(-0.7, by - 0.8, 0.2, 0, by, 2.2); bg.addColorStop(0, '#fff6c8'); bg.addColorStop(0.4, '#f2c642'); bg.addColorStop(1, '#9a6a10');
          c.fillStyle = bg; c.beginPath(); c.arc(0, by, 2.1, 0, 6.2832); c.fill();
          c.strokeStyle = '#6a4608'; c.lineWidth = 0.4; c.stroke();
          c.strokeStyle = 'rgba(90,60,8,.8)'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(-2, by); c.lineTo(2, by); c.stroke();
          c.fillStyle = '#3a2606'; c.beginPath(); c.arc(0, by + 1, 0.42, 0, 6.2832); c.fill();
          c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(-0.8, by - 0.9, 0.6, 0.35, -0.6, 0, 6.2832); c.fill();
        });
        c.restore();
        /* the mask, as the owner showed it (22 Dec 2026, a third picture:
           "incearca sa faci asta"): a carved kitsune mask, ivory, inked:
           tall narrow ears red inside laid back over his crown, dark eye
           holes with his eyes glinting in them, a narrow muzzle out to a
           red nose; on its brow a red flame with a round spot either side,
           red round the eyes out to the temples. Fitted to his face from
           past his nose to his brow, nothing of his face shows round it
           (his whiskers are under it, pal). One picture (wornPic). */
        var IV = '#f8f3ea', IVS = '#d6cedc', INK = '#3a1820', RD = '#d6344a', RDD = '#8e1a2c';
        var poly = function (c, pts, col) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); c.fillStyle = col; c.fill(); };
        c.save(); c.translate(sx(-32), 0);
        wornPic(c, 'kitMask', 0, -31, 12, function (c) {
          var HALF = [[0, -41.6], [1.7, -40.6], [2.6, -38.2], [3.9, -35], [5.8, -32.6], [7.6, -30.6], [8.2, -28.4],
                      [8.8, -19.8], [4, -26.2], [0, -26.6]];
          var whole = function (dx, dy) {
            var P = HALF.concat(HALF.slice(1, HALF.length - 1).reverse().map(function (q) { return [-q[0], q[1]]; }));
            var n = P.length, sharp = function (i) { i = (i + n) % n; return i === 7 || i === n - 7; };
            c.beginPath();
            c.moveTo((P[0][0] + P[1][0]) / 2 + dx, (P[0][1] + P[1][1]) / 2 + dy);
            for (var i = 1; i <= n; i++) {
              var q = P[i % n], nx = P[(i + 1) % n];
              if (sharp(i)) { c.lineTo(q[0] + dx, q[1] + dy); c.lineTo((q[0] + nx[0]) / 2 + dx, (q[1] + nx[1]) / 2 + dy); }
              else c.quadraticCurveTo(q[0] + dx, q[1] + dy, (q[0] + nx[0]) / 2 + dx, (q[1] + nx[1]) / 2 + dy);
            }
            c.closePath();
          };
          c.fillStyle = SHD; whole(0.6, 0.9); c.fill();
          c.fillStyle = IV; whole(0, 0); c.fill();
          c.save(); whole(0, 0); c.clip();
          c.strokeStyle = IVS; c.lineWidth = 1.6; whole(0, 0); c.stroke();
          c.fillStyle = IVS; c.beginPath(); c.moveTo(1.4, -42); c.quadraticCurveTo(4.6, -34, 6.6, -29.4); c.lineTo(9.6, -19); c.lineTo(12, -42); c.closePath(); c.fill();
          c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(-0.5, -36.4, 0.45, 2.8, 0, 0, 6.2832); c.fill();
          c.restore();
          [-1, 1].forEach(function (s) {
            /* the ears' insides, red, a darker stroke down them */
            poly(c, [[s * 7.3, -27.8], [s * 8.4, -21.2], [s * 4.9, -26]], RD);
            poly(c, [[s * 6.2, -27.2], [s * 8.4, -21.2], [s * 5.6, -26.4]], RDD);
            /* the red round the eye: over it out to the temple, under it down the cheek */
            poly(c, [[s * 1.6, -30.4], [s * 4, -30.2], [s * 6.4, -29.8], [s * 8, -28.8], [s * 6.2, -29], [s * 4, -29.4], [s * 2.2, -29.6]], RD);
            poly(c, [[s * 2.4, -32.4], [s * 4.4, -32.8], [s * 6.8, -31.8], [s * 5.6, -32.4], [s * 4.2, -33.4], [s * 2.6, -33.2]], RD);
            /* his eye in its dark hole */
            c.save(); c.translate(s * 3.8, -31.4); c.rotate(s * 0.28);
            c.fillStyle = '#22101a'; c.beginPath(); c.moveTo(-2.1, 0.2); c.quadraticCurveTo(0, -1.5, 2.4, 0.1); c.quadraticCurveTo(0, 1.3, -2.1, 0.2); c.closePath(); c.fill();
            c.fillStyle = S.eye || '#c8963a'; c.beginPath(); c.ellipse(0, 0, 0.7, 0.55, 0, 0, 6.2832); c.fill();
            c.fillStyle = '#121216'; c.beginPath(); c.ellipse(0, 0, 0.24, 0.48, 0, 0, 6.2832); c.fill();
            c.restore();
            /* a round spot on its brow */
            c.fillStyle = RD; c.beginPath(); c.ellipse(s * 3, -28.3, 0.85, 0.7, s * 0.3, 0, 6.2832); c.fill();
          });
          /* the flame on its brow, its point toward his crown */
          c.fillStyle = RD; c.beginPath(); c.moveTo(0, -26.9);
          c.bezierCurveTo(0.4, -27.8, 1.4, -28.4, 1.25, -29.2); c.bezierCurveTo(1.1, -30, 0.3, -30.4, 0, -32);
          c.bezierCurveTo(-0.3, -30.4, -1.1, -30, -1.25, -29.2); c.bezierCurveTo(-1.4, -28.4, -0.4, -27.8, 0, -26.9); c.closePath(); c.fill();
          /* the muzzle's carved sides, and its red nose */
          c.strokeStyle = 'rgba(58,24,32,.55)'; c.lineWidth = 0.3; c.beginPath();
          c.moveTo(1.7, -33.2); c.quadraticCurveTo(1.9, -36, 1.2, -38.8); c.moveTo(-1.7, -33.2); c.quadraticCurveTo(-1.9, -36, -1.2, -38.8); c.stroke();
          c.fillStyle = '#d84a5a'; c.beginPath(); c.ellipse(0, -40.4, 1, 0.7, 0, 0, 6.2832); c.fill();
          c.strokeStyle = INK; c.lineWidth = 0.3; c.stroke();
          c.strokeStyle = INK; c.lineWidth = 0.7; whole(0, 0); c.stroke();
        });
        c.restore();
      } }
  };

  var ALTED = {};
  function altSkin(S, alt) {
    var D = ALT_PAINT[alt];
    if (!D || !S) return S;
    var key = S.id + ':' + alt;
    if (ALTED[key]) return ALTED[key];
    var o = {}, k;
    for (k in S) o[k] = S[k];
    if (D.pal) for (k in D.pal) o[k] = D.pal[k];
    if (D.sp) o.spOver = D.sp;
    o.altPaint = D.paint;
    return (ALTED[key] = o);
  }
  var PLAYER_ALT = '';                // the skin the player's animal is in (Game.setLook)

  function paintCreature(c, S, o) {
    if (o.alt) S = altSkin(S, o.alt);
    var ang = o.ang || 0, wag = o.wag || 0, lift = o.lift || 0;
    var gait = o.gait || 0, turn = o.turn || 0;
    c.save();
    /* The body itself: rolling into the lean, riding over the bumps, and
       breathing. Small numbers — at this size anything more looks like a
       wobble rather than an animal. */
    if (!o.still) {
      c.rotate(turn * 0.1 + Math.sin(gait * 0.47) * 0.035);
      c.translate(Math.sin(gait * 0.83) * 0.7, Math.sin(gait) * 0.9);
      c.scale(1 + Math.sin(gait * 0.31) * 0.02, 1 - Math.sin(gait * 0.31) * 0.015);
    }
    /* Height reads as the shadow falling away and shrinking while the animal
       itself grows — the only way to show altitude from straight above. */
    c.fillStyle = 'rgba(70,110,150,' + (0.25 - 0.13 * lift).toFixed(3) + ')';
    c.save();
    c.scale(o.scale, o.scale);
    c.beginPath();
    /* (a comic's animal in the air, or afloat, has its shadow drawn by the
       page, far below it or not at all) */
    /* where the shadow falls, toward the bottom right as from the hill's
       sun. An animal the comic has turned on its page (sunTurn, the turn
       undone) still throws it that way: turned with him, it fell above a
       penguin coming up from the sea, or off a reindeer's rump. */
    function sunward(dx, dy) {
      if (!o.sunTurn) return [dx, dy];
      var cs = Math.cos(o.sunTurn), sn = Math.sin(o.sunTurn);
      return [dx * cs - dy * sn, dx * sn + dy * cs];
    }
    if (o.noShadow) { /* none */ }
    else if (S.shape === 'owl' || S.shape === 'raven') {
      /* the owl is always flying: its shadow lies well off to the side,
         soft, a bird's shape with the wings out */
      var oh = Math.max(lift, 0.55), ob = sunward(7 + oh * 14, 10 + oh * 34), ow = sunward(7 + oh * 14, 6 + oh * 34);
      c.fillStyle = 'rgba(70,110,150,' + (0.2 - 0.08 * oh).toFixed(3) + ')';
      c.ellipse(ob[0], ob[1], 13, 22, 0, 0, 6.2832);
      c.ellipse(ow[0], ow[1], 46 - oh * 10, 9, 0, 0, 6.2832);
    } else {
      /* sized to the body: the slim and the small ones sat on a penguin's
         shadow twice their size */
      var SK = SHADOW_K[S.shape] || SHADOW_K.penguin, so = sunward((7 + lift * 12) * SK[0], 10 + lift * 34);
      c.ellipse(so[0], so[1], (28 - lift * 9) * SK[0], (32 - lift * 11) * SK[1], 0, 0, 6.2832);
    }
    c.fill();
    c.restore();
    c.scale(o.scale * (1 + 0.5 * lift), o.scale * (1 + 0.5 * lift));
    if (o.squash) {                                   // the give as he digs in, springing back
      var sq = Math.sin(o.squash * Math.PI * 1.5) * o.squash;
      c.scale(1 + 0.13 * sq, 1 - 0.11 * sq);
    }

    litBody(c, function (cc) {
      (BODIES[S.shape] || bodyPenguin)(cc, S, ang, wag, o);
      if (S.altPaint) { cc.save(); S.altPaint(cc, S, wearAt(S), o); cc.restore(); }
    });

    if (o.shield >= 0) {
      var r = 48;
      var sg = c.createRadialGradient(-14, -16, 6, 0, 0, r);
      sg.addColorStop(0, 'rgba(255,255,255,.28)');
      sg.addColorStop(0.7, 'rgba(150,225,255,.14)');
      sg.addColorStop(1, 'rgba(120,205,250,.3)');
      c.fillStyle = sg;
      c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.fill();
      c.strokeStyle = 'rgba(200,240,255,' + (0.55 + 0.2 * Math.sin(o.shield * 0.13)).toFixed(2) + ')';
      c.lineWidth = 2.6;
      c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.stroke();
    }
    c.restore();
  }
  return {
    ALT_PAINT: ALT_PAINT,
    altSkin: altSkin,
    comicPic: comicPic,
    glowAt: glowAt,
    paintCreature: paintCreature,
    paintHint: paintHint,
    get CPICS() { return CPICS; }, set CPICS(v) { CPICS = v; },
    get CPIC_PX() { return CPIC_PX; }, set CPIC_PX(v) { CPIC_PX = v; },
    get DETAIL() { return DETAIL; }, set DETAIL(v) { DETAIL = v; },
    get EYE() { return EYE; }, set EYE(v) { EYE = v; },
    get PLAYER_ALT() { return PLAYER_ALT; }, set PLAYER_ALT(v) { PLAYER_ALT = v; }
  };
}
