/* ===========================================================
   effects.js — what lies over and under the hill
   -----------------------------------------------------------
   Moved out of game.js unchanged (17 Dec 2026, SYSTEMS 263): the haze
   over the far hill, the veils and falling snow, the ground and the
   groove behind him, speed streaks, his prints, the avalanche, the
   light, the aurora and the embers, the slow-time and chill tints.

   game.js calls makeEffects() once while it sets itself up; what changes
   while the game runs (the world W, the view, the creature ridden, the
   context) is read through the object it gives at the moment of drawing.
   Load this file before game.js.
   =========================================================== */
function makeEffects(EX) {
  'use strict';
  /* from game.js, as they are there */
  var AIR0 = EX.AIR0, CHUTE = EX.CHUTE, CLEAR_AHEAD = EX.CLEAR_AHEAD, PR = EX.PR,
      REFLEX_FACTOR = EX.REFLEX_FACTOR, bankX = EX.bankX, chuteAt = EX.chuteAt, chuteHere = EX.chuteHere,
      clamp = EX.clamp, hh = EX.hh, nunHalf = EX.nunHalf, pace = EX.pace,
      pal = EX.pal, perk = EX.perk, reflexK = EX.reflexK, runK = EX.runK,
      scrX = EX.scrX, scrY = EX.scrY, seeing = EX.seeing;
  /* read through EX while drawing, as game.js has them then: BEHIND, PLAYER_Y, SPARE, VIEW_H, VIEW_W, W, ctx, skin */
  /* A tall phone shows far more hill than a laptop does. Left alone that
     would hand the phone player several extra seconds of warning, so past a
     fixed budget of clearly-readable hill the distance hazes over: shapes
     still show through, but not sharply enough to plan on. */
  /* Haze over the far end of the hill, above what you can always read
     plainly: clear at CLEAR_AHEAD, 0.82 at the top edge. */
  function hazeA(y, top) {
    if (y >= top) return 0;
    var u = (top - y) / top;
    return u < 0.55 ? 0.5 * u / 0.55 : 0.5 + 0.32 * (u - 0.55) / 0.45;
  }
  /* Night closes the hill in: the far end of the run fades out, so a tap has
     to be committed to before the next row is fully in view. The fog is f
     at the top edge, f·0.28 at 0.65 of the way down to h, clear at h. */
  function fogA(y, h, f) {
    var v = y / h;
    return v < 0.65 ? f * (1 - 0.72 * v / 0.65) : f * 0.28 * (1 - (v - 0.65) / 0.35);
  }
  /* The two lie over the same top of the screen, and painted one over the
     other they were two passes over half its pixels on every frame (twelve
     stretches of fourteen have fog). A veil over a veil is one veil, alpha
     1 − (1 − a)(1 − b) with the colours weighted to match, so they go down
     together in one pass, stopped wherever either has a stop and every
     sixteenth of the way between, since their product is not a straight
     line. */
  function drawVeils() {
    var B = pal(), top = EX.PLAYER_Y - CLEAR_AHEAD, h = EX.PLAYER_Y - 40;
    var haze = top > 8, fog = !!(B.fog && B.fogRGB);
    if (!haze && !fog) return;
    var hr = (B.hazeRGB || '220,238,250').split(','), fr = fog ? B.fogRGB.split(',') : hr;
    var H = fog ? h : top, g = EX.ctx.createLinearGradient(0, 0, 0, H), N = 16, ys = [0, top * 0.45, top, h * 0.65, H], i;
    for (i = 1; i < N; i++) ys.push(H * i / N);
    ys = ys.filter(function (y) { return y >= 0 && y <= H; }).sort(function (p, q) { return p - q; });
    for (i = 0; i < ys.length; i++) {
      var y = ys[i], a = haze ? hazeA(y, top) : 0, b = fog ? fogA(y, h, B.fog) : 0;
      var A = 1 - (1 - a) * (1 - b), wa = A > 0 ? a * (1 - b) / A : 0, wb = 1 - wa;
      g.addColorStop(y / H, 'rgba(' + Math.round(hr[0] * wa + fr[0] * wb) + ',' + Math.round(hr[1] * wa + fr[1] * wb) + ',' +
                                      Math.round(hr[2] * wa + fr[2] * wb) + ',' + A.toFixed(3) + ')');
    }
    EX.ctx.fillStyle = g;
    EX.ctx.fillRect(0, 0, EX.VIEW_W, H);
  }

  var EMBER_N = 6, EMBERS = [[], [], [], [], [], []];
  function drawFlakes() {
    var A = (pal().air) || AIR0, hot = A.hot || 0, f, i, a;
    var lim = Math.round(EX.W.flakes.length * (0.34 + 0.66 * (A.n === undefined ? 0 : A.n)) * (EX.SPARE ? 0.4 : 1));
    if (!hot) {
      /* plain snow is one colour at one strength: one path, one fill */
      EX.ctx.globalAlpha = A.a;
      EX.ctx.fillStyle = 'rgb(' + A.rgb + ')';
      EX.ctx.beginPath();
      for (i = 0; i < lim; i++) {
        f = EX.W.flakes[i];
        EX.ctx.moveTo(f.x + f.r, f.y);
        EX.ctx.arc(f.x, f.y, f.r, 0, 6.2832);
      }
      EX.ctx.fill();
      EX.ctx.globalAlpha = 1;
      return;
    }
    if (hot > 0.02) EX.ctx.globalCompositeOperation = 'lighter';
    /* At low effects (or barely hot) the coals go down as one path for each of EMBER_N strengths, not
       a fill apiece: forty of them were forty draws on a phone already struggling (27 Dec 2026) */
    var grouped = EX.SPARE || hot <= 0.02, rgb = 'rgb(' + A.rgb + ')', core = hot > 0.5 ? '#ffe9b0' : rgb;
    if (grouped) for (i = 0; i < EMBER_N; i++) EMBERS[i].length = 0;
    for (i = 0; i < lim; i++) {
      f = EX.W.flakes[i];
      /* An ember is a coal, not a flake: it pulses as it burns down. */
      var pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(EX.W.t * 0.13 + f.ph));
      if (grouped) { EMBERS[Math.min(EMBER_N - 1, Math.floor(pulse * EMBER_N))].push(f); continue; }
      a = A.a * pulse;
      EX.ctx.globalAlpha = a * 0.3 * hot;               // the heat it throws
      EX.ctx.fillStyle = rgb;
      EX.ctx.beginPath(); EX.ctx.arc(f.x, f.y, f.r * 3.4, 0, 6.2832); EX.ctx.fill();
      EX.ctx.globalAlpha = a;
      EX.ctx.fillStyle = core;
      EX.ctx.beginPath();
      EX.ctx.arc(f.x, f.y, f.r * (0.35 + 1.5 * (f.ph / 6.2832)), 0, 6.2832);
      EX.ctx.fill();
    }
    if (grouped) {
      EX.ctx.fillStyle = core;
      for (i = 0; i < EMBER_N; i++) {
        var G = EMBERS[i];
        if (!G.length) continue;
        EX.ctx.globalAlpha = A.a * (i + 0.5) / EMBER_N;
        EX.ctx.beginPath();
        for (var j = 0; j < G.length; j++) {
          f = G[j]; var rr = f.r * (0.35 + 1.5 * (f.ph / 6.2832));
          EX.ctx.moveTo(f.x + rr, f.y); EX.ctx.arc(f.x, f.y, rr, 0, 6.2832);
        }
        EX.ctx.fill();
      }
    }
    EX.ctx.globalCompositeOperation = 'source-over';
    EX.ctx.globalAlpha = 1;
  }

  /* The bank edge, as drawChute lays it down. Anything that has to sit ON
     the bank has to follow the same wobble or it drifts off the edge. */
  function bankX(d, side) {
    var c = chuteAt(d) - chuteHere();
    var wob = Math.sin(d * 0.011 + side * 2.1) * 9 + Math.sin(d * 0.03) * 4;
    return EX.VIEW_W / 2 + c + side * (CHUTE + wob) * runK(d);
  }
  /* Everything pinned to world distance rather than to the screen, so it
     scrolls past with the hill instead of swimming on top of it. */
  function eachAlong(gap, run, fn) {
    var base = Math.floor(EX.W.dist / gap) * gap;
    for (var i = -1; i < run; i++) {
      var d = base + i * gap, y = scrY(d);
      if (y < -200 || y > EX.VIEW_H + 200) continue;
      fn(d, y, i);
    }
  }

  var SPARK_N = 6;
  function drawGround() {
    var B = pal();
    /* Open lava either side of the line. It is the reason that stretch is
       frightening, so it is drawn bright and it moves. */
    if ((B.lava || 0) > 0.01) {
      var amt = B.lava;
      EX.ctx.save();
      [-1, 1].forEach(function (side) {
        for (var pass = 0; pass < 2; pass++) {
          EX.ctx.beginPath();
          for (var y = -40; y <= EX.VIEW_H + 40; y += 14) {
            var d = EX.W.dist + (EX.PLAYER_Y - y);
            var x = bankX(d, side) + side * (34 + 16 * Math.sin(d * 0.008 + side));
            y === -40 ? EX.ctx.moveTo(x, y) : EX.ctx.lineTo(x, y);
          }
          EX.ctx.lineCap = 'round';
          EX.ctx.lineWidth = pass ? 13 : 36;
          EX.ctx.strokeStyle = pass ? 'rgba(255,214,132,' + (0.85 * amt).toFixed(3) + ')'
                                 : 'rgba(226,74,16,' + (0.42 * amt).toFixed(3) + ')';
          EX.ctx.stroke();
        }
      });
      /* Brighter clots riding down the channel, so it reads as flowing. */
      EX.ctx.globalCompositeOperation = 'lighter';
      eachAlong(150, 8, function (d, y, i) {
        var side = ((i + Math.floor(EX.W.dist / 150)) % 2) ? 1 : -1;
        var bob = Math.sin(EX.W.t * 0.03 + i) * 8;
        var x = bankX(d, side) + side * (34 + 16 * Math.sin(d * 0.008 + side));
        var g = EX.ctx.createRadialGradient(x, y + bob, 0, x, y + bob, 46);
        g.addColorStop(0, 'rgba(255,236,186,' + (0.7 * amt).toFixed(3) + ')');
        g.addColorStop(0.4, 'rgba(255,128,32,' + (0.34 * amt).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(220,60,10,0)');
        EX.ctx.fillStyle = g;
        EX.ctx.beginPath(); EX.ctx.arc(x, y + bob, 46, 0, 6.2832); EX.ctx.fill();
      });
      EX.ctx.restore();
    }

    /* Rowan along the banks: three or four berries to a cluster, half sunk
       in the snow, with the snow dimpled under each one. */
    if ((B.berries || 0) > 0.01) {
      var ba = B.berries;
      /* every berry's dimple, then every berry, then every highlight, one path each: three fills a
         berry were some 120 draws a frame on the jungle stretch (27 Dec 2026) */
      var BX = [];
      eachAlong(58, 16, function (d, y, i) {
        var side = Math.sin(d * 0.021) > 0 ? 1 : -1;
        var off = 30 + ((i * 37) % 46);
        var bx = bankX(d, side) + side * off;
        var n = 4 + ((i * 13) % 3);
        for (var k = 0; k < n; k++) {
          var a = k / n * 6.2832 + d * 0.01;
          BX.push(bx + Math.cos(a) * 9, y + Math.sin(a) * 8);
        }
      });
      var berryPass = function (dx, dy, r, col, al) {
        EX.ctx.globalAlpha = al; EX.ctx.fillStyle = col; EX.ctx.beginPath();
        for (var q = 0; q < BX.length; q += 2) { EX.ctx.moveTo(BX[q] + dx + r, BX[q + 1] + dy); EX.ctx.arc(BX[q] + dx, BX[q + 1] + dy, r, 0, 6.2832); }
        EX.ctx.fill();
      };
      if (BX.length) {
        berryPass(1.5, 2, 4.2, '#7c95ad', 0.22 * ba);
        berryPass(0, 0, 4.6, '#c62f28', ba);
        berryPass(-1.4, -1.5, 1.6, 'rgba(255,190,180,.75)', ba);   // the highlight on each
      }
      EX.ctx.globalAlpha = 1;
    }

    /* Frost catching the moon. Each point has its own clock, so they come
       and go rather than blinking together. */
    if ((B.sparkle || 0) > 0.01) {
      var sa = B.sparkle;
      EX.ctx.save();
      EX.ctx.globalCompositeOperation = 'lighter';
      /* gathered by strength into SPARK_N steps, each step's points one path and its flares another
         (still added over the point, as when each was drawn alone): a fill and two rectangles a point
         were over a hundred draws a frame (27 Dec 2026) */
      var SP = [];
      for (var sq = 0; sq < SPARK_N; sq++) SP.push([]);
      eachAlong(34, 30, function (d, y, i) {
        for (var s3 = 0; s3 < 3; s3++) {
          var seedy = Math.sin(d * 0.0731 + i * 2.7 + s3 * 1.9);
          var x = scrX(seedy * CHUTE * 1.06);
          var yy = y + ((s3 * 11) % 26) - 13;
          var tw = Math.sin(EX.W.t * 0.09 + d * 0.31 + s3 * 2.4);
          if (tw < 0.2) continue;
          var k = (tw - 0.2) / 0.8;
          SP[Math.min(SPARK_N - 1, Math.floor(k * SPARK_N))].push(x, yy);
        }
      });
      EX.ctx.fillStyle = '#ffffff';
      for (sq = 0; sq < SPARK_N; sq++) {
        var L = SP[sq];
        if (!L.length) continue;
        var kq = (sq + 0.5) / SPARK_N, r = 1.4 + 3.0 * kq;
        EX.ctx.globalAlpha = kq * 0.95 * sa;
        EX.ctx.beginPath();
        for (var p = 0; p < L.length; p += 2) { EX.ctx.moveTo(L[p] + r, L[p + 1]); EX.ctx.arc(L[p], L[p + 1], r, 0, 6.2832); }
        EX.ctx.fill();
        EX.ctx.beginPath();
        for (p = 0; p < L.length; p += 2) {                  // the cross-flare
          EX.ctx.rect(L[p] - r * 3.4, L[p + 1] - 0.7, r * 6.8, 1.4);
          EX.ctx.rect(L[p] - 0.7, L[p + 1] - r * 3.4, 1.4, r * 6.8);
        }
        EX.ctx.fill();
      }
      EX.ctx.globalAlpha = 1;
      EX.ctx.restore();
    }
  }

  /* Wind along the sides, and only once he is really moving. Kept off the
     middle third so it never competes with the line he is reading. */
  function drawSpeedStreaks() {
    if (EX.SPARE) return;                 // atmosphere only (low effects)
    /* a perfect tap throws the streaks out as if he had surged */
    var sp = Math.min(1, pace() + (EX.W.perfT > 0 ? 0.45 * EX.W.perfT / 50 : 0));
    if (sp < 0.10) return;
    var k = clamp((sp - 0.10) / 0.45, 0, 1);
    EX.ctx.save();
    EX.ctx.strokeStyle = 'rgba(255,255,255,.85)';
    EX.ctx.lineCap = 'round';
    var step = 150, base = Math.floor((EX.W.dist - 200) / step) * step;
    for (var i = 0; i < 26; i++) {
      var d = base + i * step;
      var y = scrY(d);
      if (y < -260 || y > EX.VIEW_H + 120) continue;
      var h = ((i * 37) % 100) / 100;
      var side = (i % 2) ? 1 : -1;
      /* outside the middle third, hugging the edge of the frame */
      var x = EX.VIEW_W / 2 + side * (EX.VIEW_W * (0.34 + 0.15 * h));
      var len = (90 + 230 * h) * k;
      EX.ctx.globalAlpha = (0.16 + 0.40 * h) * k;
      EX.ctx.lineWidth = 1.6 + 2.8 * h;
      EX.ctx.beginPath();
      EX.ctx.moveTo(x, y);
      EX.ctx.lineTo(x + side * 4, y + len);
      EX.ctx.stroke();
    }
    EX.ctx.globalAlpha = 1;
    EX.ctx.restore();
  }

  /* The fox's moment: the edges of the view go soft and warm, the amber
     of his eyes, while the hill is slowed. Only for looks: the slowing
     itself is what tells (gone at low effects). */
  function drawReflex() {
    if (!(EX.W.reflexT > 0) || EX.SPARE) return;
    var k = Math.min(1, (1 - reflexK()) / (1 - REFLEX_FACTOR));
    if (k <= 0.01) return;
    EX.ctx.save();
    var g = EX.ctx.createRadialGradient(EX.VIEW_W / 2, EX.PLAYER_Y, EX.VIEW_W * 0.14, EX.VIEW_W / 2, EX.PLAYER_Y, EX.VIEW_W * 0.85);
    g.addColorStop(0, 'rgba(255,236,200,0)');
    g.addColorStop(0.5, 'rgba(255,214,150,' + (0.2 * k).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(226,166,84,' + (0.55 * k).toFixed(3) + ')');
    EX.ctx.fillStyle = g;
    EX.ctx.fillRect(0, 0, EX.VIEW_W, EX.VIEW_H);
    EX.ctx.restore();
  }
  /* The frame closes in at speed. Subtle on purpose — it is a pressure you
     feel rather than a frame you notice. */
  function drawChill() {
    if (EX.W.chillT <= 0) return;
    var k = Math.min(1, EX.W.chillT / 40);
    EX.ctx.save();
    /* The first pass was so faint you could not tell it was on. It has to
       be visible enough to explain why the hill suddenly went quiet. */
    var g = EX.ctx.createRadialGradient(EX.VIEW_W / 2, EX.PLAYER_Y, EX.VIEW_W * 0.12,
                                     EX.VIEW_W / 2, EX.PLAYER_Y, EX.VIEW_W * 0.9);
    g.addColorStop(0, 'rgba(186,232,255,0)');
    g.addColorStop(0.55, 'rgba(168,220,250,' + (0.22 * k).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(132,196,238,' + (0.62 * k).toFixed(3) + ')');
    EX.ctx.fillStyle = g;
    EX.ctx.fillRect(0, 0, EX.VIEW_W, EX.VIEW_H);
    /* frost creeping in from the edges */
    EX.ctx.strokeStyle = 'rgba(255,255,255,' + (0.72 * k).toFixed(3) + ')';
    EX.ctx.lineCap = 'round';
    for (var i = 0; i < 26; i++) {
      var side = i % 2 ? 1 : -1, h = ((i * 37) % 100) / 100;
      var x = EX.VIEW_W / 2 + side * EX.VIEW_W * (0.46 - 0.06 * h);
      var y = EX.VIEW_H * h;
      EX.ctx.lineWidth = 2.2 + h * 3.4;
      EX.ctx.beginPath();
      EX.ctx.moveTo(x, y);
      EX.ctx.lineTo(x - side * (18 + 52 * h * k), y + 18 - 36 * h);
      EX.ctx.stroke();
    }
    EX.ctx.restore();
  }

  /* The run he has made: a groove in the ice behind him, a shadowed cut
     with a line of light along one lip, fading as it falls behind. Under a
     snow rush it is cut deeper and catches the light gold. */
  function drawTrail() {
    var tr = EX.W.trail;
    if (!tr || tr.length < 2) return;
    var S = EX.skin || SKINS[0], feet = FEET[S.feet || S.shape];
    if (feet) { drawPrints(tr, feet); return; }
    /* Drawn as unbroken strokes, a few points each, so no two pieces of the
       line overlap: drawn segment by segment with round ends, every joint
       was painted twice and the groove came out as a string of beads.
       Twelve points a stroke (it was six): half the strokes, a draw each, and the fade in steps still
       too fine to see (27 Dec 2026). */
    var BAND = 12;
    EX.ctx.save();
    EX.ctx.lineCap = 'butt'; EX.ctx.lineJoin = 'round';
    for (var pass = 0; pass < 2; pass++) {
      for (var i0 = 0; i0 < tr.length - 1; i0 += BAND) {
        var end = Math.min(tr.length - 1, i0 + BAND);
        var p1 = tr[end];
        var back = clamp((EX.W.dist - tr[i0].d) / (EX.BEHIND + 40), 0, 1), fade = 1 - back;
        var rush = !!tr[end].rush;
        var off = pass ? -PR * 0.32 : 0;
        if (pass === 0) {
          EX.ctx.strokeStyle = rush ? 'rgba(150,110,40,' + (0.22 * fade).toFixed(3) + ')'
                                 : 'rgba(40,96,140,' + (0.24 * fade).toFixed(3) + ')';
          EX.ctx.lineWidth = PR * (rush ? 1.15 : 0.9);
        } else {
          EX.ctx.strokeStyle = rush ? 'rgba(255,224,140,' + (0.5 * fade).toFixed(3) + ')'
                                 : 'rgba(255,255,255,' + (0.55 * fade).toFixed(3) + ')';
          EX.ctx.lineWidth = 1.6;
        }
        EX.ctx.beginPath();
        var open = false;
        for (var i = i0; i <= end; i++) {
          var p = tr[i];
          if (p.x === null) { open = false; continue; }
          var x = scrX(p.x) + off, y = scrY(p.d);
          if (open) EX.ctx.lineTo(x, y); else { EX.ctx.moveTo(x, y); open = true; }
        }
        EX.ctx.stroke();
      }
    }
    EX.ctx.restore();
    /* a penguin's toboggan track is more than the groove: a scuff from
       each foot as it kicks, and the long brush of the flippers when they
       row, either side */
    if (!S.shape || S.shape === 'penguin') drawPrints(tr, PENG_MARKS);
    else if (S.shape === 'monkey') drawPrints(tr, MONKEY_MARKS);
  }

  /* What a running animal leaves on the hill instead of a groove: a print
     where each foot came down. Each foot is listed by its place in the
     stride (on, in radians of the gait, the moment it lands — the same
     clock the body painter moves the legs by), where it lands in the
     drawing's units (x across, y ahead of the body negative), and the
     print it makes. Animals that slide on their bellies have no entry and
     cut the groove. */
  var FEET = {
    /* the gallop in bodyReindeer: a foreleg lands at the front of its
       reach, a hind leg as it comes forward under the body */
    reindeer: [
      { on: 0,           x: -11.6, y: -35, k: 'hoof', r: 2.6 }, { on: -0.45,        x: 11.6, y: -35, k: 'hoof', r: 2.6 },
      { on: Math.PI - 0.15, x: -10.9, y: 26, k: 'hoof', r: 2.7 }, { on: Math.PI - 0.6, x: 10.9, y: 26, k: 'hoof', r: 2.7 }
    ],
    muskox: [
      { on: 0,           x: -12.6, y: -25, k: 'hoof', r: 3.1 }, { on: -0.45,        x: 12.6, y: -25, k: 'hoof', r: 3.1 },
      { on: Math.PI - 0.15, x: -11.9, y: 26, k: 'hoof', r: 3.1 }, { on: Math.PI - 0.6, x: 11.9, y: 26, k: 'hoof', r: 3.1 }
    ],
    /* a hare's track: the two forefeet one behind the other, then the
       long hind feet side by side ahead of them */
    hare: [
      { on: 0.9, x: -6, y: -24.6, k: 'round', r: 1.9 }, { on: 0.9, x: 6, y: -19.4, k: 'round', r: 1.9 },
      { on: Math.PI, x: -15, y: -6, k: 'long', r: 3.4 }, { on: Math.PI, x: 15, y: -6, k: 'long', r: 3.4 }
    ],
    /* a lemming's: tiny prints in pairs, a quick trot (its legs go 1.8
       times the gait's clock) */
    /* a pika's: bounding like a little hare, the forefeet together, then
       the longer hind feet together, each pair the other way (pikaBound) */
    pika: [
      { on: Math.PI / 2, mul: 1.7, x: -8.8, y: -15.2, k: 'round', r: 1.6 }, { on: Math.PI / 2, mul: 1.7, x: 8.8, y: -15.2, k: 'round', r: 1.6 },
      { on: -Math.PI / 2, mul: 1.7, x: -11, y: 7.4, k: 'long', r: 2.4 }, { on: -Math.PI / 2, mul: 1.7, x: 11, y: 7.4, k: 'long', r: 2.4 }
    ],
    lemming: [
      { on: -Math.PI / 2, mul: 1.8, x: -11, y: -18, k: 'round', r: 1.3 }, { on: Math.PI / 2, mul: 1.8, x: 11, y: -18, k: 'round', r: 1.3 },
      { on: Math.PI / 2, mul: 1.8, x: -11.5, y: 11, k: 'round', r: 1.3 }, { on: -Math.PI / 2, mul: 1.8, x: 11.5, y: 11, k: 'round', r: 1.3 }
    ],
    /* a big cat's: round pads with four toes, the forepaws landing at the
       front of their reach, the hind paws close behind them */
    leopard: [
      { on: 0, x: -9.5, y: -39, k: 'pad', r: 3 }, { on: -0.4, x: 9.5, y: -39, k: 'pad', r: 3 },
      { on: Math.PI - 0.15, x: -9, y: 9, k: 'pad', r: 3.2 }, { on: Math.PI - 0.55, x: 9, y: 9, k: 'pad', r: 3.2 }
    ],
    /* the owl flies: it leaves nothing on the ice */
    owl: [],
    raven: [],
    /* a dog's: oval pads with four toes, the gallop of the leopard */
    husky: [
      { on: 0, x: -9, y: -37, k: 'pad', r: 2.8 }, { on: -0.4, x: 9, y: -37, k: 'pad', r: 2.8 },
      { on: Math.PI - 0.15, x: -8.8, y: 9, k: 'pad', r: 3 }, { on: Math.PI - 0.55, x: 8.8, y: 9, k: 'pad', r: 3 }
    ],
    /* the bear's walk (walkLeg: gait * 0.8, diagonal pairs): broad prints
       where each paw comes down at the front of its stride */
    bear: [
      { on: 0, mul: 0.8, x: -12.5, y: -32, k: 'pad', r: 4.2 }, { on: Math.PI, mul: 0.8, x: 12.5, y: -32, k: 'pad', r: 4.2 },
      { on: Math.PI, mul: 0.8, x: -12, y: 20, k: 'pad', r: 4.4 }, { on: 0, mul: 0.8, x: 12, y: 20, k: 'pad', r: 4.4 }
    ],
    wolverine: [
      { on: 0, x: -11, y: -28, k: 'pad', r: 3 }, { on: -0.3, x: 11, y: -28, k: 'pad', r: 3 },
      { on: Math.PI - 0.1, x: -10.5, y: 11, k: 'pad', r: 3.2 }, { on: Math.PI - 0.45, x: 10.5, y: 11, k: 'pad', r: 3.2 }
    ],
    /* (the snow monkey slides on her back: she cuts the groove, with her
       hands' marks in it, MONKEY_MARKS) */
    /* the mammoth's walk (the bear's clock): big round prints */
    mammoth: [
      { on: 0, mul: 0.8, x: -13.2, y: -28, k: 'round', r: 5.2 }, { on: Math.PI, mul: 0.8, x: 13.2, y: -28, k: 'round', r: 5.2 },
      { on: Math.PI, mul: 0.8, x: -12.4, y: 36, k: 'round', r: 5.4 }, { on: 0, mul: 0.8, x: 12.4, y: 36, k: 'round', r: 5.4 }
    ]
  };
  /* bodyPenguin's kick (sin(gait), the left foot half a turn behind) and
     row (sin(gait * 0.55), both together) */
  /* the snow monkey's hands, at each end of her snow angel's sweep
     (monkeySweep: gait * 0.55, arms down at 0, up at MONKEY_UP of the turn) */
  var MONKEY_MARKS = [
    { on: 0, mul: 0.55, x: 17, y: 5, k: 'stroke', r: 2.2 }, { on: 0, mul: 0.55, x: -17, y: 5, k: 'stroke', r: 2.2 },
    { on: 6.2832 * 0.7, mul: 0.55, x: 19.2, y: -23.5, k: 'stroke', r: 2.2 }, { on: 6.2832 * 0.7, mul: 0.55, x: -19.2, y: -23.5, k: 'stroke', r: 2.2 }
  ];
  var PENG_MARKS = [
    { on: Math.PI / 2, x: 9, y: 31, k: 'scuff', r: 2 }, { on: Math.PI * 1.5, x: -9, y: 31, k: 'scuff', r: 2 },
    { on: Math.PI / 2, mul: 0.55, x: 23, y: 8, k: 'stroke', r: 2.4 }, { on: Math.PI / 2, mul: 0.55, x: -23, y: 8, k: 'stroke', r: 2.4 }
  ];
  /* Every print's ovals are gathered (PRINTS) and drawn after, one path a colour: each print was two to
     five fills of its own, with a save, a turn and a restore, and a penguin's track holds dozens of them;
     the trail cost the OPPO 6 to 7 frames a second at a late stretch (27 Dec 2026). Their alphas are
     rounded to a twelfth so prints of near the same fade share a path. */
  var PRINTS = {}, PRINT_KEYS = [];
  function ell(col, al, x, y, A, lx, ly, rx, ry, rot) {
    var q = Math.round(al * 12);
    if (q <= 0) return;
    var key = col + (q / 12).toFixed(3) + ')', L = PRINTS[key];
    if (!L) { L = PRINTS[key] = []; PRINT_KEYS.push(key); }
    var c = Math.cos(A), sn = Math.sin(A);
    L.push(x + lx * c - ly * sn, y + lx * sn + ly * c, rx, ry, A + rot);
  }
  function drawPrints(tr, feet) {
    var TAU = 6.2832, K = 1.45 * ((EX.skin || SKINS[0]).hill || 1);   // the body painter's scale on the hill
    for (var i = 1; i < tr.length; i++) {
      var p0 = tr[i - 1], p1 = tr[i];
      if (p0.x === null || p1.x === null || p1.g === undefined || p0.g === undefined || p1.g <= p0.g) continue;
      for (var f = 0; f < feet.length; f++) {
        var F = feet[f];
        /* the gait's clock passes this foot's landing between the two points */
        var m = F.mul || 1, g0 = p0.g * m, g1 = p1.g * m;
        var n0 = Math.floor((g0 - F.on) / TAU), n1 = Math.floor((g1 - F.on) / TAU);
        if (n1 === n0) continue;
        var t = ((n1 * TAU + F.on) - g0) / (g1 - g0);
        var x = p0.x + (p1.x - p0.x) * t, d = p0.d + (p1.d - p0.d) * t, a = p0.a + (p1.a - p0.a) * t;
        var px = x + (F.x * Math.cos(a) - F.y * Math.sin(a)) * K;
        var pd = d - (F.x * Math.sin(a) + F.y * Math.cos(a)) * K;
        var fade = 1 - clamp((EX.W.dist - pd) / (EX.BEHIND + 40), 0, 1);
        if (fade <= 0) continue;
        stampPrint(scrX(px), scrY(pd), a, F, fade * K, p1.rush);
      }
    }
    /* the light first, the shade over it, as each print was drawn */
    PRINT_KEYS.sort(function (k1, k2) { return (k1.charAt(5) === '2' ? 0 : 1) - (k2.charAt(5) === '2' ? 0 : 1); });
    for (var j = 0; j < PRINT_KEYS.length; j++) {
      var L = PRINTS[PRINT_KEYS[j]];
      EX.ctx.fillStyle = PRINT_KEYS[j];
      EX.ctx.beginPath();
      for (var e = 0; e < L.length; e += 5) {
        var ex = L[e], ey = L[e + 1], rx = L[e + 2], ry = L[e + 3], ro = L[e + 4];
        EX.ctx.moveTo(ex + rx * Math.cos(ro), ey + rx * Math.sin(ro));
        EX.ctx.ellipse(ex, ey, rx, ry, ro, 0, 6.2832);
      }
      EX.ctx.fill();
      delete PRINTS[PRINT_KEYS[j]];
    }
    PRINT_KEYS.length = 0;
  }
  /* One print, pressed into the ice: the hollow in the shade the groove
     has, and the snow it pushed up catching the light on the far side. */
  var LIGHT = 'rgba(255,255,255,';
  function stampPrint(x, y, a, F, k, gold) {
    /* larger than life: a hoof print to scale is a few pixels across on a
       phone, and the eye reads them as specks, not as tracks */
    var r = F.r * k * 1.9, al = clamp(k / 1.45, 0, 1);
    var dark = gold ? 'rgba(150,110,40,' : 'rgba(40,96,140,';
    if (F.k === 'hoof') {
      /* cloven: two toes, a gap between them, pointing ahead */
      for (var s2 = -1; s2 <= 1; s2 += 2) {
        ell(LIGHT, 0.55 * al, x, y, a, s2 * r * 0.5 + 1, 1, r * 0.46, r * 0.86, s2 * 0.12);
        ell(dark, 0.5 * al, x, y, a, s2 * r * 0.5, 0, r * 0.42, r * 0.8, s2 * 0.12);
      }
    } else if (F.k === 'pad') {
      /* a paw: the heel pad and four toes ahead of it (a cat's, a lemming's) */
      ell(dark, 0.34 * al, x, y, a, 0, r * 0.25, r * 0.62, r * 0.5, 0);
      for (var tq = 0; tq < 4; tq++) {
        var ta = -0.75 + tq * 0.5;
        ell(dark, 0.34 * al, x, y, a, Math.sin(ta) * r * 0.85, -r * 0.55 - Math.cos(ta) * r * 0.25, r * 0.24, r * 0.3, ta * 0.5);
      }
    } else if (F.k === 'scuff' || F.k === 'stroke') {
      /* a penguin's: a foot's short scuff, a flipper's long brush swept
         out to its side */
      var st = F.k === 'stroke', sd2 = F.x < 0 ? -1 : 1, A = a + sd2 * (st ? 0.35 : 0.15);
      ell(LIGHT, 0.5 * al, x, y, A, 0.7, 0.5, r * (st ? 0.42 : 0.55), r * (st ? 3.2 : 1.4), 0);
      ell(dark, (st ? 0.36 : 0.45) * al, x, y, A, 0, 0, r * (st ? 0.38 : 0.5), r * (st ? 3 : 1.3), 0);
    } else {
      /* a long foot (a hare's hind foot) or a small round one */
      var long = F.k === 'long';
      ell(LIGHT, 0.4 * al, x, y, a, 0.6, 0.6, r * (long ? 0.55 : 0.6), r * (long ? 1.5 : 0.7), 0);
      ell(dark, 0.34 * al, x, y, a, 0, 0, r * (long ? 0.5 : 0.55), r * (long ? 1.4 : 0.65), 0);
    }
  }

  /* The avalanche: a churning wall of snow coming up from the bottom of
     the screen, its top edge where the snow has got to. Out of sight, a
     cold haze along the bottom edge says it is there and how near. */
  /* In Freeride the avalanche is never seen, only felt: once the hill is
     fast, a cold haze along the bottom edge, thicker the faster he goes,
     and a far-off rumble now and then. It cannot catch anyone here. */
  function freerideSnow() {
    return (EX.W && EX.W.mode === 'free' && !EX.W.course && EX.W.state === 'run')
         ? clamp((pace() - 0.55) / 0.45, 0, 1) : 0;
  }
  function snowHaze(near) {
    var hz = EX.VIEW_H * (0.10 + 0.16 * near);
    var g = EX.ctx.createLinearGradient(0, EX.VIEW_H - hz, 0, EX.VIEW_H);
    g.addColorStop(0, 'rgba(236,246,255,0)');
    g.addColorStop(1, 'rgba(236,246,255,' + (0.35 + 0.45 * near).toFixed(3) + ')');
    EX.ctx.fillStyle = g;
    EX.ctx.fillRect(0, EX.VIEW_H - hz, EX.VIEW_W, hz);
  }
  function drawAvalanche() {
    if (!EX.W) return;
    if (EX.W.mode !== 'avalanche') {
      var fs = freerideSnow();
      if (fs > 0) snowHaze(fs * 0.6);
      return;
    }
    /* the haze tells how near it really is; the snow is drawn where avSeen
       says (avalancheStep), sliding rather than jumping */
    var near = clamp(1 - (EX.PLAYER_Y + EX.W.avGap - EX.VIEW_H) / 420, 0, 1);
    if (near > 0) snowHaze(near);
    var top = EX.PLAYER_Y + (EX.W.avSeen != null ? EX.W.avSeen : EX.W.avGap), t = EX.W.t;
    if (top - 70 > EX.VIEW_H) return;                  // nothing of it reaches the screen yet
    drawAvalancheMass(top, t);
  }

  /* One mass of snow, not a heap of balls, drawn the way the rest of the
     hill is drawn (the owner, 15 Dec 2026, in turn: "zapada arata ca
     cercuri rotunde ... adauga texturi si umbre", then "oricum e ca niste
     cercuri, fa sa arate ca un tot intreg", then, of a soft cloud of
     churning light and shade, "acuma arata prea realist, pastreaza
     structura asta doar ca fa-o mai animata putin in stilul jocului").
     ONE shape, its front the outline of billows (the upper envelope of
     round humps, the whole front heaving and the humps rolling along),
     with a clean outline like the rocks'. Shaded in two flat tones like
     everything else here: each hump's crest white, bulging down under
     its top and leaning to the left as the sun is upper left, the snow
     under it a cool blue, bluer deep down. Alive with what a cartoon
     avalanche does: curls of snow turning inside it, clods tossed up off
     the front and tumbling back, and little puffs of powder popping off
     the edge. Only for looks beyond the mass itself: no curls, clods or
     puffs at low effects. */
  var AV_STEP = 8, avEdge = [], avHump = [];
  function avFront(top, t, n, out, hump) {
    var sp = 80, drift = -t * 0.3;
    for (var i = 0; i < n; i++) {
      var x = -40 + i * AV_STEP, best = 0;
      var j0 = Math.floor((x - drift) / sp) - 2;
      for (var j = j0; j <= j0 + 4; j++) {
        var cx = j * sp + drift + (hh(j, 1) - 0.5) * sp * 0.6;
        var w = sp * (0.6 + hh(j, 7) * 0.55);
        var h = 30 + hh(j, 13) * 34 + Math.sin(t * 0.06 + j * 1.9) * 7;
        var u = (x - cx) / w;
        if (u > -1 && u < 1) { var v = h * Math.sqrt(1 - u * u); if (v > best) best = v; }
      }
      hump[i] = best;
      /* the whole front heaves too, higher here and lower there */
      out[i] = top + Math.sin(x * 0.0061 + t * 0.011) * 22 + Math.sin(x * 0.0137 - t * 0.017 + 2.1) * 11 - best;
    }
  }
  /* Clods of snow, tumbling: each one an oval turned by its angle, with a
     shadow below and a shaded side. Gathered (avClodAt) and then drawn as
     one path a tone (avClods), not three fills and a stroke each. */
  var avClodQ = [];
  function avClodAt(x, y, r, a) { avClodQ.push(x, y, r, a); }
  function avOval(cx, cy, rx, ry, rot) {
    EX.ctx.moveTo(cx + rx * Math.cos(rot), cy + rx * Math.sin(rot));
    EX.ctx.ellipse(cx, cy, rx, ry, rot, 0, 6.2832);
  }
  function avClods() {
    var q = avClodQ, i, x, y, r, a, c, sn;
    if (!q.length) return;
    EX.ctx.fillStyle = '#9fbad3';
    EX.ctx.beginPath();
    for (i = 0; i < q.length; i += 4) {
      x = q[i]; y = q[i + 1]; r = q[i + 2]; a = q[i + 3]; c = Math.cos(a); sn = Math.sin(a);
      avOval(x + (c * 0.22 - sn * 0.3) * r, y + (sn * 0.22 + c * 0.3) * r, r * 1.05, r * 0.82, a);
    }
    EX.ctx.fill();
    EX.ctx.fillStyle = '#ffffff';
    EX.ctx.beginPath();
    for (i = 0; i < q.length; i += 4) avOval(q[i], q[i + 1], q[i + 2], q[i + 2] * 0.78, q[i + 3]);
    EX.ctx.fill();
    EX.ctx.strokeStyle = '#8eaecd'; EX.ctx.lineWidth = 1.6;
    EX.ctx.stroke();
    EX.ctx.fillStyle = '#dbe8f4';
    EX.ctx.beginPath();
    for (i = 0; i < q.length; i += 4) {
      x = q[i]; y = q[i + 1]; r = q[i + 2]; a = q[i + 3]; c = Math.cos(a); sn = Math.sin(a);
      avOval(x + (c * 0.3 - sn * 0.28) * r, y + (sn * 0.3 + c * 0.28) * r, r * 0.52, r * 0.34, a + 0.3);
    }
    EX.ctx.fill();
    q.length = 0;
  }
  /* A puff of powder: three rounds in one path, so it is one little cloud.
     Puffs fading together are gathered into four steps of fading (avPuffAt,
     by how far gone they are) and each step drawn as one path, its shadow
     and then its white (avPuffs): eight fills, not two for every puff. */
  var avPuffQ = [[], [], [], []];
  function avPuffAt(x, y, s, fade) {
    avPuffQ[Math.max(0, Math.min(3, Math.floor(fade * 4)))].push(x, y, s);
  }
  function avPuffPath(x, y, s) {
    EX.ctx.moveTo(x + s, y); EX.ctx.arc(x, y, s, 0, 6.2832);
    EX.ctx.moveTo(x - s * 0.15, y + s * 0.25); EX.ctx.arc(x - s * 0.9, y + s * 0.25, s * 0.75, 0, 6.2832);
    EX.ctx.moveTo(x + s * 1.55, y + s * 0.3); EX.ctx.arc(x + s * 0.85, y + s * 0.3, s * 0.7, 0, 6.2832);
  }
  function avPuffs(alphaAt, dx, dy) {
    for (var b = 0; b < 4; b++) {
      var q = avPuffQ[b], i;
      if (!q.length) continue;
      EX.ctx.globalAlpha = alphaAt((b + 0.5) / 4);
      EX.ctx.fillStyle = '#c3d6e8';
      EX.ctx.beginPath();
      for (i = 0; i < q.length; i += 3) avPuffPath(q[i] + dx, q[i + 1] + dy, q[i + 2]);
      EX.ctx.fill();
      EX.ctx.fillStyle = '#ffffff';
      EX.ctx.beginPath();
      for (i = 0; i < q.length; i += 3) avPuffPath(q[i], q[i + 1], q[i + 2]);
      EX.ctx.fill();
      q.length = 0;
    }
    EX.ctx.globalAlpha = 1;
  }
  function drawAvalancheMass(top, t) {
    var n = Math.ceil((EX.VIEW_W + 80) / AV_STEP) + 1, i, k, x0 = -40, xn = -40 + (n - 1) * AV_STEP;
    var bottom = EX.VIEW_H + 20, E = avEdge, V = avHump;
    E.length = n; V.length = n;
    avFront(top, t, n, E, V);
    /* the mass in its cool blue, deeper down bluer */
    var gr = EX.ctx.createLinearGradient(0, top, 0, Math.max(top + 220, bottom));
    gr.addColorStop(0, '#d7e7f5');
    gr.addColorStop(1, '#a9c3dc');
    EX.ctx.fillStyle = gr;
    EX.ctx.beginPath();
    EX.ctx.moveTo(x0, bottom);
    for (i = 0; i < n; i++) EX.ctx.lineTo(x0 + i * AV_STEP, E[i]);
    EX.ctx.lineTo(xn, bottom);
    EX.ctx.closePath();
    EX.ctx.fill();
    /* each hump's crest, white, as deep as the hump is high, leaning left */
    var lit = EX.ctx.createLinearGradient(0, top - 60, 0, top + 40);
    lit.addColorStop(0, '#ffffff');
    lit.addColorStop(1, '#f1f7fc');
    EX.ctx.fillStyle = lit;
    EX.ctx.beginPath();
    for (i = 0; i < n; i++) EX.ctx[i ? 'lineTo' : 'moveTo'](x0 + i * AV_STEP, E[i]);
    for (i = n - 1; i >= 0; i--) {
      var vh = V[Math.min(n - 1, i + 1)];
      EX.ctx.lineTo(x0 + i * AV_STEP, E[i] + 9 + vh * 0.72);
    }
    EX.ctx.closePath();
    EX.ctx.fill();
    /* its outline, soft blue, like the rocks' */
    EX.ctx.strokeStyle = '#8eaecd';
    EX.ctx.lineWidth = 2.4;
    EX.ctx.lineJoin = 'round';
    EX.ctx.beginPath();
    for (i = 0; i < n; i++) EX.ctx[i ? 'lineTo' : 'moveTo'](x0 + i * AV_STEP, E[i]);
    EX.ctx.stroke();
    if (EX.SPARE) return;
    /* curls of snow turning over inside it */
    EX.ctx.lineCap = 'round';
    EX.ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    EX.ctx.lineWidth = 2.6;
    var nc = Math.ceil((EX.VIEW_W + 100) / 140);
    EX.ctx.beginPath();
    for (k = 0; k < nc; k++) {
      var dir = k % 2 ? 1 : -1;
      var cx = ((k * 140 + (k * 37 % 41) + t * 0.5 * dir) % (EX.VIEW_W + 100) + EX.VIEW_W + 100) % (EX.VIEW_W + 100) - 50;
      var cy = top + 24 + (k % 3) * 26 + Math.sin(t * 0.05 + k) * 5, cr = 10 + (k % 3) * 4;
      if (cy - cr > EX.VIEW_H) continue;
      var a0 = t * 0.09 * dir + k * 1.3;
      for (var m = 0; m <= 14; m++) {
        var an = a0 + m * 0.32 * dir, rr = cr * (1 - m / 19);
        EX.ctx[m ? 'lineTo' : 'moveTo'](cx + Math.cos(an) * rr, cy + Math.sin(an) * rr);
      }
    }
    EX.ctx.stroke();
    /* clods tossed up off the front, tumbling back into it */
    var nk = Math.ceil((EX.VIEW_W + 80) / 110);
    for (k = 0; k < nk; k++) {
      var ph = ((t * (0.011 + (k % 3) * 0.003) + k * 0.37) % 1);
      var kx = ((k * 110 + (k * 53 % 47) + t * (k % 2 ? 0.6 : -0.45)) % (EX.VIEW_W + 80) + EX.VIEW_W + 80) % (EX.VIEW_W + 80) - 40;
      var ki = Math.max(0, Math.min(n - 1, Math.round((kx - x0) / AV_STEP)));
      avClodAt(kx, E[ki] + 6 - Math.sin(ph * Math.PI) * (30 + (k % 3) * 14), 7 + (k % 3) * 2.5, t * 0.12 * (k % 2 ? 1 : -1) + k);
    }
    avClods();
    /* puffs of powder popping off the edge, rising, growing and fading */
    var np = Math.ceil((EX.VIEW_W + 80) / 70);
    for (k = 0; k < np; k++) {
      var pp = ((t * 0.018 + k * 0.29) % 1);
      var px = ((k * 70 + (k * 31 % 29) + t * (k % 2 ? 0.4 : -0.35)) % (EX.VIEW_W + 80) + EX.VIEW_W + 80) % (EX.VIEW_W + 80) - 40;
      var pi = Math.max(0, Math.min(n - 1, Math.round((px - x0) / AV_STEP)));
      avPuffAt(px, E[pi] - 4 - pp * 34, 7 + pp * 13 + (k % 2) * 3, pp);
    }
    avPuffs(avEdgeFade, 2, 3);
  }
  function avEdgeFade(pp) { return Math.max(0, 1 - pp) * 0.95; }

  /* The powder cloud the avalanche throws up ahead of it: little clouds
     drawn like the puffs on its edge, rising, growing and thinning. Drawn
     under him (render, before the penguin), so near the snow he is never
     covered by it. It is the first of the avalanche to come up the bottom
     of the screen, faint and thickening, and the last to leave. Only for
     looks. */
  function drawAvalancheDust() {
    if (!EX.W || EX.W.mode !== 'avalanche' || EX.SPARE) return;
    var top = EX.PLAYER_Y + (EX.W.avSeen != null ? EX.W.avSeen : EX.W.avGap), t = EX.W.t, reach = 230;
    if (top - reach > EX.VIEW_H) return;
    var show = clamp(1 - (top - EX.VIEW_H) / reach, 0, 1), i, x, L, ph;
    avDustShow = show;
    var np = Math.ceil((EX.VIEW_W + 220) / 120);
    for (i = 0; i < np; i++) {
      L = 150 + (i % 3) * 40;
      ph = ((t * (0.55 + (i % 4) * 0.12) + i * 61) % L) / L;
      x = ((i * 120 + (i * 41 % 37) + t * (i % 2 ? 0.35 : -0.3)) % (EX.VIEW_W + 220) + EX.VIEW_W + 220) % (EX.VIEW_W + 220) - 110;
      /* rising, it thickens and then thins: by its fade, 0 at its
         thickest, going to 1 at both ends */
      avPuffAt(x, top - 40 - ph * (90 + (i % 3) * 26), 14 + ph * 18 + (i % 3) * 4, 1 - Math.min(1, Math.sin(ph * Math.PI) * 1.2));
    }
    avPuffs(avDustFade, 3, 4);
  }
  var avDustShow = 1;
  function avDustFade(f) { return (1 - f) * 0.55 * avDustShow; }

  /* The light over the whole picture, the way a camera sees it: the sun's
     warmth spilling in from the upper left, the corners falling off a
     little, and on a crash a flash of white and a ring of snow thrown out
     from where he hit. Cached: the gradients only change with the screen
     size, and two full-screen gradients built every frame are not free. */
  var lightMoon = null;
  function drawLight() {
    var B = pal(), ib = String(B.iceBot || '#8ccbec');
    /* the light itself is a layer over the canvas (index.html #light);
       on a dark stretch it turns to moonlight, cool and fainter */
    var dark = ib.charCodeAt(0) === 35 && ib.length >= 7 &&
      (parseInt(ib.substr(1, 2), 16) * 0.3 + parseInt(ib.substr(3, 2), 16) * 0.59 + parseInt(ib.substr(5, 2), 16) * 0.11) < 120;
    if (dark !== lightMoon && typeof document !== 'undefined') {
      var el = document.getElementById('light');
      if (el && el.classList) el.classList.toggle('moon', dark);
      lightMoon = dark;
    }
    if (EX.W.impact > 0) {
      var im = EX.W.impact;
      EX.ctx.fillStyle = 'rgba(255,255,255,' + (0.5 * im * im).toFixed(3) + ')';
      EX.ctx.fillRect(0, 0, EX.VIEW_W, EX.VIEW_H);
      var cx = scrX(EX.W.px), cy = EX.PLAYER_Y, rad = 30 + (1 - im) * 140;
      EX.ctx.strokeStyle = 'rgba(255,255,255,' + (0.8 * im).toFixed(3) + ')';
      EX.ctx.lineWidth = 3 + 9 * im;
      EX.ctx.beginPath(); EX.ctx.arc(cx, cy, rad, 0, 6.2832); EX.ctx.stroke();
    }
  }

  function drawPaceVignette() {
    var sp = pace();
    if (sp < 0.12 || EX.SPARE) return;
    var k = clamp((sp - 0.12) / 0.6, 0, 1);
    var w = EX.VIEW_W * (0.34 - 0.10 * k);
    var a = 'rgba(22,52,82,' + (0.26 * k).toFixed(3) + ')', clear = 'rgba(22,52,82,0)';
    /* two strips, one down each side: the middle of a gradient across the
       whole screen was clear, and filling it was a pass over every pixel
       for nothing */
    var gl = EX.ctx.createLinearGradient(0, 0, w, 0);
    gl.addColorStop(0, a); gl.addColorStop(1, clear);
    EX.ctx.fillStyle = gl; EX.ctx.fillRect(0, 0, w, EX.VIEW_H);
    var gr = EX.ctx.createLinearGradient(EX.VIEW_W - w, 0, EX.VIEW_W, 0);
    gr.addColorStop(0, clear); gr.addColorStop(1, a);
    EX.ctx.fillStyle = gr; EX.ctx.fillRect(EX.VIEW_W - w, 0, w, EX.VIEW_H);
  }

  /* Where the next few openings are, drawn on the ice. The one find that
     gives you information rather than protection — and the owl carries a
     faint version of it permanently. */
  function drawSightLine() {
    if (!seeing()) return;
    var full = EX.W.sightT > 0;                          // (the lens is gone from the hill: only the owl's line, faint)
    var fade = full ? Math.min(1, EX.W.sightT / 45) : (perk().sightAlpha || 0.42);
    var rows = [], i, far = full ? 3 : (perk().sightRows || 3);
    for (i = 0; i < EX.W.rows.length && rows.length < far; i++)
      if (EX.W.rows[i].d > EX.W.dist + 20) rows.push(EX.W.rows[i]);
    if (!rows.length) return;

    /* A path of light, the way the lens shows it: a smooth curve from him
       through the next openings, gold lights flowing along it towards
       them, smaller and fainter as they go, and a pool of light on the ice
       in each opening. It was a straight green ribbon broken at every
       opening, with a ring drawn round each — a diagram, not a light. */
    var pts = [[scrX(EX.W.px), EX.PLAYER_Y - 18]];
    /* round a fork's spine of rock by the side he is on, not through it */
    var lastD = EX.W.dist;
    for (i = 0; i < rows.length; i++) {
      for (var oi = 0; oi < EX.W.objects.length; oi++) {
        var nu = EX.W.objects[oi];
        if (nu.t !== 'nunatak' || nu.d + nu.span < EX.W.dist || nu.d > rows[i].d) continue;
        var side = EX.W.px < chuteAt(Math.max(nu.d, EX.W.dist)) + nu.rel ? -1 : 1;
        [0.4, 0.82].forEach(function (fr) {          // along its flank, and by its far tip
          var nd = Math.max(nu.d + nu.span * fr, EX.W.dist + 30);
          if (nd <= lastD || nd >= rows[i].d) return;  // once, between the two points it lies between
          pts.push([scrX(chuteAt(nd) + nu.rel + side * (nunHalf(nu, nd) + 30)), scrY(nd)]);
          lastD = nd;
        });
      }
      pts.push([scrX(chuteAt(rows[i].d) + rows[i].gap), scrY(rows[i].d)]);
      lastD = rows[i].d;
    }
    /* sample a Catmull-Rom curve through them */
    var path = [];
    for (i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (var tt = 0; tt < 1; tt += 0.05) {
        var t2 = tt * tt, t3 = t2 * tt;
        path.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * tt + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
                   0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * tt + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
      }
    }
    path.push(pts[pts.length - 1]);
    EX.ctx.save();
    /* the owl, from level 5 (1.3.16): the fish on the way, each in a soft
       ring of the same light, as far as the line reaches */
    if (!full && perk().sightFish) {
      var toD = rows[rows.length - 1].d + 40;
      /* outside the fish's own blue glow, and bright enough to be read
         at a glance (15 inside it was lost, 15 Dec 2026) */
      EX.ctx.strokeStyle = 'rgba(255,190,60,' + Math.min(1, 0.55 + 0.4 * fade).toFixed(3) + ')';
      EX.ctx.lineWidth = 3.5;
      EX.ctx.beginPath();
      for (i = 0; i < EX.W.objects.length; i++) {
        var fo = EX.W.objects[i];
        if ((fo.t !== 'fish' && fo.t !== 'gold') || fo.got || fo.d < EX.W.dist + 20 || fo.d > toD) continue;
        var fx0 = scrX(fo.x), fy0 = scrY(fo.d);
        EX.ctx.moveTo(fx0 + 25, fy0); EX.ctx.arc(fx0, fy0, 25, 0, 6.2832);
      }
      EX.ctx.stroke();
    }
    EX.ctx.lineCap = 'round'; EX.ctx.lineJoin = 'round';
    /* a faint glow under the whole path, so it reads as one line */
    EX.ctx.beginPath();
    path.forEach(function (q, n) { n ? EX.ctx.lineTo(q[0], q[1]) : EX.ctx.moveTo(q[0], q[1]); });
    EX.ctx.strokeStyle = 'rgba(255,200,90,' + (0.2 * fade).toFixed(3) + ')';
    EX.ctx.lineWidth = 12; EX.ctx.stroke();
    /* lights every 16px along it, flowing forward */
    var total = 0, seg = [];
    for (i = 1; i < path.length; i++) {
      var dl = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      seg.push(dl); total += dl;
    }
    var gapPx = 16, off = (EX.W.t * 0.9) % gapPx, at = off, si = 0, acc = 0;
    while (at < total && si < seg.length) {
      while (si < seg.length && acc + seg[si] < at) { acc += seg[si]; si++; }
      if (si >= seg.length) break;
      var f = (at - acc) / seg[si];
      var lx = path[si][0] + (path[si + 1][0] - path[si][0]) * f;
      var ly = path[si][1] + (path[si + 1][1] - path[si][1]) * f;
      var u = at / total, a = fade * (1 - u * 0.65), r = 4.2 - u * 2;
      EX.ctx.fillStyle = 'rgba(255,196,60,' + (0.4 * a).toFixed(3) + ')';            // warm halo
      EX.ctx.beginPath(); EX.ctx.arc(lx, ly, r * 2.1, 0, 6.2832); EX.ctx.fill();
      EX.ctx.fillStyle = 'rgba(255,186,40,' + (0.95 * a).toFixed(3) + ')';           // the light
      EX.ctx.beginPath(); EX.ctx.arc(lx, ly, r, 0, 6.2832); EX.ctx.fill();
      EX.ctx.fillStyle = 'rgba(255,252,230,' + (0.9 * a).toFixed(3) + ')';           // its bright heart
      EX.ctx.beginPath(); EX.ctx.arc(lx - r * 0.25, ly - r * 0.25, r * 0.45, 0, 6.2832); EX.ctx.fill();
      at += gapPx;
    }
    /* a pool of light on the ice in each opening, the nearest strongest */
    for (i = 0; i < rows.length; i++) {
      var rx = pts[i + 1][0], ry = pts[i + 1][1], k = 1 - i * 0.28;
      var pool = EX.ctx.createRadialGradient(rx, ry, 1, rx, ry, 34 * k);
      pool.addColorStop(0, 'rgba(255,206,90,' + (0.6 * fade * k).toFixed(3) + ')');
      pool.addColorStop(1, 'rgba(255,206,90,0)');
      EX.ctx.fillStyle = pool;
      EX.ctx.beginPath(); EX.ctx.ellipse(rx, ry, 34 * k, 15 * k, 0, 0, 6.2832); EX.ctx.fill();
    }
    EX.ctx.restore();
  }

  /* An aurora seen from above is not a curtain in the sky — it is the light
     it lays on the snow. Three slow bands, each on its own drift, so the
     pattern never repeats within a run. */
  function drawAurora() {
    var B = pal(), amt = B.aurora ? (B.auroraA === undefined ? 1 : B.auroraA) : 0;
    if (amt <= 0.01 || EX.SPARE) return;
    EX.ctx.save();
    /* Rotating the whole band is the simple way to lean it. Skewing it with
       a transform put two of the three off the side of the screen. */
    EX.ctx.translate(EX.VIEW_W / 2, EX.VIEW_H / 2);
    var reach = Math.max(EX.VIEW_W, EX.VIEW_H) * 1.6;
    for (var b = 0; b < 3; b++) {
      var ph = EX.W.t * (0.0014 + b * 0.0008) + b * 2.1;
      var cx = EX.VIEW_W * 0.46 * Math.sin(ph);
      var w = EX.VIEW_W * (0.26 + 0.11 * Math.sin(ph * 1.7 + b));
      var tint = b === 1 ? '118,164,240' : B.aurora;   // one band runs colder
      var g = EX.ctx.createLinearGradient(cx - w, 0, cx + w, 0);
      g.addColorStop(0, 'rgba(' + tint + ',0)');
      g.addColorStop(0.42, 'rgba(' + tint + ',' + (0.30 * amt).toFixed(3) + ')');
      g.addColorStop(0.60, 'rgba(' + tint + ',' + (0.42 * amt).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + tint + ',0)');
      EX.ctx.save();
      EX.ctx.rotate(0.26 * Math.sin(ph * 0.6 + b * 1.3));
      EX.ctx.fillStyle = g;
      EX.ctx.fillRect(cx - w, -reach / 2, w * 2, reach);
      EX.ctx.restore();
    }
    EX.ctx.restore();
  }

  /* The lava field lights the run from the edges inward, the way ground
     heat actually shows from above: brightest against the banks. */
  function drawEmberGlow() {
    var B = pal(), amt = B.ember || 0;
    if (amt <= 0.01 || EX.SPARE) return;  // the lava itself (drawGround) stays
    EX.ctx.save();
    EX.ctx.globalCompositeOperation = 'lighter';
    var puls = 0.78 + 0.22 * Math.sin(EX.W.t * 0.021) + 0.08 * Math.sin(EX.W.t * 0.071);
    var g = EX.ctx.createLinearGradient(0, 0, EX.VIEW_W, 0);
    var mid = 'rgba(255,92,24,0)';
    g.addColorStop(0, 'rgba(255,104,28,' + (0.34 * amt * puls).toFixed(3) + ')');
    g.addColorStop(0.18, mid);
    g.addColorStop(0.82, mid);
    g.addColorStop(1, 'rgba(255,104,28,' + (0.34 * amt * puls).toFixed(3) + ')');
    EX.ctx.fillStyle = g;
    EX.ctx.fillRect(0, 0, EX.VIEW_W, EX.VIEW_H);

    /* What is under the ice, showing through it. The vents are pinned to
       world distance, so they slide past with the hill instead of sitting
       on the screen, and each breathes on its own clock. */
    var v = B.vents || 0;
    if (v > 0.01) {
      var base = Math.floor(EX.W.dist / 260) * 260;
      for (var i = -1; i < 6; i++) {
        var vd = base + i * 260;
        var vy = scrY(vd);
        if (vy < -180 || vy > EX.VIEW_H + 180) continue;
        var j = Math.abs(Math.sin(vd * 0.0137));
        var vx = scrX(Math.sin(vd * 0.0041) * CHUTE * 0.72);
        var rad = 70 + j * 110;
        var br = (0.30 + 0.22 * Math.sin(EX.W.t * 0.017 + j * 9)) * v;
        var rg = EX.ctx.createRadialGradient(vx, vy, 0, vx, vy, rad);
        rg.addColorStop(0, 'rgba(255,152,52,' + br.toFixed(3) + ')');
        rg.addColorStop(0.45, 'rgba(226,74,22,' + (br * 0.40).toFixed(3) + ')');
        rg.addColorStop(1, 'rgba(180,40,12,0)');
        EX.ctx.fillStyle = rg;
        EX.ctx.beginPath(); EX.ctx.arc(vx, vy, rad, 0, 6.2832); EX.ctx.fill();
      }
    }
    EX.ctx.restore();
  }
  return {
    drawAurora: drawAurora,
    drawAvalanche: drawAvalanche,
    drawAvalancheDust: drawAvalancheDust,
    drawChill: drawChill,
    drawEmberGlow: drawEmberGlow,
    drawFlakes: drawFlakes,
    drawGround: drawGround,
    drawLight: drawLight,
    drawPaceVignette: drawPaceVignette,
    drawReflex: drawReflex,
    drawSightLine: drawSightLine,
    drawSpeedStreaks: drawSpeedStreaks,
    drawTrail: drawTrail,
    drawVeils: drawVeils,
    freerideSnow: freerideSnow
  };
}
