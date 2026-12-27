/* ===========================================================
   ui-gift.js — a prize opened as a little scene: the chest shakes, the lid jumps, the
   prize comes up over turning rays
   -----------------------------------------------------------
   Moved out of ui.js unchanged (17 Dec 2026, SYSTEMS 263; the owner:
   "poti sa separi totul in fisiere aparte sa fie comod pe viitor de
   lucrat"). ui.js calls makeGiftStage() once where this code used to be,
   handing it what it uses from there: what ui.js changes as it runs
   (the save, the screen that is up, ...) is read through UX when used,
   so it is never a stale copy; what ui.js uses from here comes back on
   the object it returns. Load this file before ui.js.
   =========================================================== */
function makeGiftStage(UX) {
  'use strict';
  /* from ui.js, as they are there */
  var $ = UX.$, BURST_TONE = UX.BURST_TONE, buzz = UX.buzz, isLook = UX.isLook,
      screenBurst = UX.screenBurst;
  /* The gift opened as a little scene (the owner, 20 Nov 2026: more to
     it): the chest (17 Dec 2026; a box until then) shakes harder and
     harder and sparkles, a flash, the lock springs and the lid jumps, and
     the prize comes up out of it, lit from inside, over turning rays in its
     colour, with confetti; the chest stays open under it; then the words
     and the button. Without motion, the end at once. */
  var GIFT_RAYS = { fish: ['#bfe8ff', '#4fb0ea'], gold: ['#fff1a8', '#f0b020'], life: ['#ffd0dc', '#ff5a8a'], part: ['#e4f3fc', '#7fb4dc'],
                    skin: ['#f0dcff', '#a35ee8'], frame: ['#f0dcff', '#a35ee8'], rib: ['#f0dcff', '#a35ee8'],
                    'rar-common': ['#eef4f8', '#9fb2c0'], 'rar-rare': ['#d6ecff', '#2f8fe6'],
                    'rar-epic': ['#f0dcff', '#a35ee8'], 'rar-legendary': ['#fff1b8', '#ff9f1a'] };
  var giftRaf = null, giftSkip = null;
  /* a tap on the card while the box shakes opens it at once (the owner,
     14 Dec 2026), and the words come with it */
  document.querySelector('#sheet-gift .gift-card').addEventListener('pointerdown', function () { if (giftSkip) giftSkip(); });
  var PRIZE_RANK = { skin: 6, frame: 5, rib: 5, part: 4, gold: 3, life: 2, fish: 1 };
  /* a rare look in the scene: a star in violet light (the look itself is
     shown under it, on the player's own face: giftLook) */
  function rareStar(c, x, y, r, s, tone) {
    tone = tone || BURST_TONE.skin;                    // a skin violet; a frame the colour of how rare it is
    var pop = Math.min(1, s / 0.42), e = Math.max(0.2, 1 - Math.pow(1 - pop, 3));
    var g = c.createRadialGradient(x, y, 0, x, y, r * 1.6 * e);
    g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.4, 'rgba(' + tone[2] + ',.6)'); g.addColorStop(1, 'rgba(' + tone[2] + ',0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.6 * e, 0, 7); c.fill();
    c.save(); c.translate(x, y); c.rotate(s * 0.6); c.scale(e, e);
    var sg = c.createLinearGradient(-r, -r, r, r); sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.5, tone[0]); sg.addColorStop(1, tone[1]);
    c.fillStyle = sg; c.beginPath();
    for (var q = 0; q < 8; q++) { var rr = q % 2 ? r * 0.3 : r * 0.85, an = q * Math.PI / 4 - Math.PI / 2; c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(90,30,150,.6)'; c.lineWidth = 1; c.stroke();
    c.restore();
  }
  /* opened: the chest already stands open (a bought chest's next prize):
     no shake, no lock; the prize comes straight up out of it */
  function giftStage(items, lv, opened) {
    /* one picture for each kind of prize, the best first and in the
       middle's colour: two parts are one part over its count, the fish
       together one catch (at most four, side by side) */
    var groups = [];
    items.forEach(function (it) {
      var g = groups.filter(function (G) { return G.kind === it.kind; })[0];
      if (g) g.info = { n: g.info.n + (it.info.n || 0), part: it.info.part, id: g.info.id };
      else groups.push({ kind: it.kind, info: { n: it.info.n || 0, part: it.info.part, id: it.info.id } });
    });
    groups.sort(function (a, b) { return (PRIZE_RANK[b.kind] || 0) - (PRIZE_RANK[a.kind] || 0); });
    items = groups;
    var kind = items[0].kind, info = items[0].info, NP = items.length;
    var cv = $('gift-art'), S = 220;
    if (!cv.getContext) return;
    /* wider for more than one, as far as the card allows */
    var room = cv.parentElement ? cv.parentElement.clientWidth - 24 : S;
    var SW = NP > 1 ? Math.max(S, Math.min(NP > 2 ? 320 : 280, room)) : S;
    var k = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.width = Math.round(SW * k); cv.height = Math.round(S * k);
    cv.style.width = SW + 'px'; cv.style.height = S + 'px';
    var c = cv.getContext('2d');
    /* the chest in its three moments, and the prize, painted once */
    var GS = 150, BY = S - 6, PY = S / 2 - 40, MOUTH = BY - 70;   // the chest's width, where it stands, where the prize ends, its mouth
    function chestPic(mode) {
      var g = document.createElement('canvas'); g.width = g.height = Math.round(GS * k);
      var gc = g.getContext('2d');
      if (gc && typeof paintChest === 'function') { gc.scale(k, k); paintChest(gc, GS, mode, lv || 0, false); }
      return g;
    }
    var CL = chestPic(typeof paintChestSnow === 'function' ? 'bare' : 'closed'), LI = chestPic('lift'), OP = chestPic('open');
    /* the snow heaped on it, its own picture: it shivers as the chest
       shakes, crumbs falling off it, and when the lock springs it jumps
       off in lumps, a puff of powder with them (the owner, 21 Dec 2026:
       "la deschidere sa fie animatie de parca zapada ar sari de pe ele") */
    var SN = null;
    if (typeof paintChestSnow === 'function' && !opened) {
      SN = document.createElement('canvas'); SN.width = SN.height = Math.round(GS * k);
      var snc = SN.getContext('2d'); if (snc) { snc.scale(k, k); paintChestSnow(snc, GS, lv || 0, false); }
    }
    var lumps = [], crumbs = [];
    /* where each prize ends: one in the middle; two side by side; more in a
       shallow arc, smaller, each a beat after the last */
    var spots = items.map(function (it, i) {
      if (NP === 1) return { x: SW / 2, y: PY, r: 62 };
      var m = (NP - 1) / 2, r = NP === 2 ? 40 : NP === 3 ? 32 : 27, dx = Math.min(r * 3.1, (SW - r * 3) / (NP - 1));
      return { x: SW / 2 + (i - m) * dx, y: PY + 2 + Math.abs(i - m) * 14, r: r };
    });
    var P = document.createElement('canvas');
    if (kind === 'part' && typeof paintPart === 'function') {
      P.width = P.height = Math.round(96 * k);
      var ppc = P.getContext('2d'); ppc.scale(k, k); paintPart(ppc, 96);
    } else if (Game.drawHint) Game.drawHint(P, kind === 'life' ? 'heart' : kind, 96);
    /* the golden fish's own glow runs to the icon's edges: faded out in a
       circle, so no square shows round it */
    if (P.width) {
      var pc = P.getContext('2d'), pw = P.width;
      pc.setTransform(1, 0, 0, 1, 0, 0); pc.globalCompositeOperation = 'destination-in';
      var pm = pc.createRadialGradient(pw / 2, pw / 2, pw * 0.3, pw / 2, pw / 2, pw * 0.5);
      pm.addColorStop(0, '#000'); pm.addColorStop(1, 'rgba(0,0,0,0)');
      pc.fillStyle = pm; pc.fillRect(0, 0, pw, pw); pc.globalCompositeOperation = 'source-over';
    }
    /* a frame, or a ribbon (24 Dec 2026), in the colour of how rare it is (17 Dec 2026) */
    var tone = prizeRar(kind, info.id) ? 'rar-' + prizeRar(kind, info.id) : kind;
    var col = GIFT_RAYS[tone] || GIFT_RAYS[kind] || GIFT_RAYS.fish;
    var sparks = [], t0 = performance.now(), popped = false, still = matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var OPEN = 1150, skipped = false;
    giftSkip = function () { if (popped || still) return; skipped = true; t0 = performance.now() - OPEN - 20; };
    if (opened) t0 = performance.now() - OPEN - 170;
    function spark(x, y, sp, life, big) {
      var a = Math.random() * 6.283;
      sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - sp * 0.3, life: life, t: life, r: big ? 3 + Math.random() * 3 : 1.5 + Math.random() * 2,
                    col: Math.random() < 0.5 ? '#ffffff' : col[0] });
    }
    function star(x, y, r, a) {
      c.beginPath();
      for (var q = 0; q < 8; q++) { var rr = q % 2 ? r * 0.35 : r, an = a + q * Math.PI / 4; c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
      c.closePath(); c.fill();
    }
    function ease(x) { return 1 - Math.pow(1 - x, 3); }
    function elastic(x) { return x >= 1 ? 1 : 1 - Math.pow(2, -9 * x) * Math.cos(x * 9.5); }
    if (giftRaf) cancelAnimationFrame(giftRaf);
    /* the snow coming off in lumps, behind the prizes, before the chest's light */
    function drawLumps(tt, front) {
      if (!lumps.length || tt <= OPEN) return;
      {
        var ls = (tt - OPEN) / 16, sgs = SN.width;
        lumps.forEach(function (L) {
          if (!!L.at !== !!front) return;
          /* coming at the player: bigger, and falling less across the card */
          var mx = SW / 2, z = 1 + L.vz * ls, x = mx + (L.x - mx + L.vx * ls) * (1 + (z - 1) * 0.5), y = L.y + L.vy * ls + 0.26 * ls * ls / z;
          var al = Math.max(0, Math.min(1, ((L.at ? 24 : 50) - ls) / (L.at ? 8 : 14)));
          if (al <= 0 || y > S + 80) return;
          c.save(); c.globalAlpha = al; c.translate(x, y + GS * 0.36); c.rotate(L.va * ls * 0.1); c.scale(z, z);
          /* each lump a rounded clod, not a slice: its own broken outline */
          var lw = L.sw * GS * 0.62, lh = GS * 0.12;
          c.beginPath();
          for (var q = 0; q < L.bl.length; q++) { var qa = q / L.bl.length * 6.2832; c.lineTo(Math.cos(qa) * lw * L.bl[q], Math.sin(qa) * lh * L.bl[q]); }
          c.closePath(); c.clip();
          c.drawImage(SN, L.sx * sgs - L.sw * sgs * 0.25, 0, L.sw * sgs * 1.5, sgs * 0.55, -L.sw * GS * 0.75, -GS * 0.36, L.sw * GS * 1.5, GS * 0.55);
          c.restore();
        });
        c.globalAlpha = 1;
        if (ls > 52) lumps = [];
      }
    }
    function frame(now) {
      var sh = $('sheet-gift');
      if (sh.classList.contains('hidden')) { giftRaf = null; return; }
      var tt = still ? OPEN + 2000 : now - t0, cx = SW / 2, cy = S / 2;
      c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, SW, S);
      /* behind: the rays, once open, turning */
      if (tt > OPEN) {
        var ra = Math.min(1, (tt - OPEN) / 350);
        c.save(); c.translate(cx, PY); c.rotate(tt * 0.0004);
        /* rays in the prize's own deeper colour, fading out to the edge */
        var gr = c.createRadialGradient(0, 0, 14, 0, 0, S * 0.47);
        gr.addColorStop(0, col[1]); gr.addColorStop(.55, col[0]); gr.addColorStop(1, 'rgba(255,255,255,0)');
        c.globalAlpha = 0.55 * ra; c.fillStyle = gr;
        for (var q = 0; q < 12; q++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, S * 0.47, q * Math.PI / 6, q * Math.PI / 6 + Math.PI / 12); c.closePath(); c.fill(); }
        /* and a second, finer set turning the other way */
        c.rotate(-tt * 0.0009); c.globalAlpha = 0.3 * ra;
        for (var q2 = 0; q2 < 18; q2++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, S * 0.44, q2 * Math.PI / 9, q2 * Math.PI / 9 + Math.PI / 40); c.closePath(); c.fill(); }
        c.globalAlpha = ra;
        var gl = c.createRadialGradient(0, 0, 0, 0, 0, S * 0.3);
        gl.addColorStop(0, 'rgba(255,255,255,.95)'); gl.addColorStop(.5, col[0]); gl.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = gl; c.beginPath(); c.arc(0, 0, S * 0.3, 0, 7); c.fill();
        c.restore(); c.globalAlpha = 1;
      }
      if (tt < OPEN) {
        /* the shake: harder as it goes, with a hop near the end */
        var f = tt / OPEN, amp = 0.02 + 0.13 * f * f, ang = Math.sin(tt * (0.025 + f * 0.03)) * amp;
        var hop = f > 0.7 ? -Math.abs(Math.sin((f - 0.7) * 30)) * 8 * f : 0, sc = 1 + 0.05 * f + 0.02 * Math.sin(tt * 0.04);
        c.save(); c.translate(cx, BY + hop); c.rotate(ang); c.scale(sc, sc);
        c.drawImage(CL, -GS / 2, -GS * 0.94, GS, GS);
        if (SN) {
          /* the snow lags the shake a little, settling */
          var lag = Math.sin(tt * (0.025 + f * 0.03) - 0.9) * amp * 0.6;
          c.rotate(lag - ang * 0.3); c.drawImage(SN, -GS / 2, -GS * 0.94 + f * f * 1.5, GS, GS);
        }
        c.restore();
        /* crumbs shaken off its edges, more as it shakes harder */
        if (SN && Math.random() < 0.1 + f * 0.8) {
          var side = Math.random() < 0.5 ? -1 : 1;
          crumbs.push({ x: cx + side * GS * (0.3 + Math.random() * 0.12), y: BY + hop - GS * (0.6 + Math.random() * 0.1),
                        vx: side * (0.2 + Math.random() * 0.8), vy: -0.4 - Math.random() * 0.8, r: 1 + Math.random() * 1.8, t: 900 });
        }
        if (Math.random() < 0.15 + f * 0.6) spark(cx + (Math.random() - 0.5) * 130, MOUTH + 10 + (Math.random() - 0.5) * 60, 0.6 + f * 1.4, 500, false);
      } else {
        var o = tt - OPEN;
        if (!popped) {
          popped = true;
          if (SN && !still) {
            /* the blanket breaks into lumps along its length, each leaping up
               and away from the middle, turning, and falling past the chest */
            /* the outer ones flung hard out to the sides; the middle ones at
               the player, growing as they come, over everything (the owner,
               21 Dec 2026: "sa sara prin parti sau spre jucator") */
            var NL = 9, x0 = 0.09, x1 = 0.91;
            for (var L = 0; L < NL; L++) {
              var u0 = x0 + (x1 - x0) * L / NL, u1 = x0 + (x1 - x0) * (L + 1) / NL, um = (u0 + u1) / 2 - 0.5;
              var bl = [];                                  // its broken outline, round
              for (var q = 0; q < 11; q++) bl.push(0.7 + Math.random() * 0.45);
              var at = Math.abs(um) < 0.2 || Math.random() < 0.2;
              lumps.push({ sx: u0, sw: u1 - u0, x: cx + um * GS, y: BY - GS * 0.94, bl: bl, at: at,
                           vx: at ? um * 14 + (um < 0 ? -1 : 1) * (2 + Math.random() * 3) : um * 16 + (um < 0 ? -1 : 1) * (2 + Math.random() * 3),
                           vy: at ? -2 - Math.random() * 1.4 : -4.4 - Math.random() * 2.6,
                           vz: at ? 0.09 + Math.random() * 0.05 : 0.004 + Math.random() * 0.008,
                           va: (um + (Math.random() - 0.5) * 0.5) * 0.5 });
            }
            for (var pn = 0; pn < 60; pn++) {                 // the powder
              var pa = Math.random() * Math.PI, ps = 1 + Math.random() * 3.2;
              crumbs.push({ x: cx + (Math.random() - 0.5) * GS * 0.75, y: BY - GS * (0.6 + Math.random() * 0.12),
                            vx: Math.cos(pa) * ps * 1.6, vy: -Math.sin(pa) * ps * 1.3 - 0.6, r: 1.8 + Math.random() * 4.2, t: 700 + Math.random() * 600, puff: true });
            }
            for (var gn = 0; gn < 26; gn++) {                 // and grains thrown wide
              var ga = Math.random() * Math.PI, gs2 = 3 + Math.random() * 5;
              crumbs.push({ x: cx + (Math.random() - 0.5) * GS * 0.6, y: BY - GS * 0.66,
                            vx: Math.cos(ga) * gs2, vy: -Math.sin(ga) * gs2, r: 0.9 + Math.random() * 1.6, t: 900 });
            }
          }
          for (var n = 0; n < 40; n++) spark(cx, MOUTH, 2 + Math.random() * 4, 900 + Math.random() * 500, true);
          var r = cv.getBoundingClientRect();
          if (!still) screenBurst(tone, r.left + r.width / 2, r.top + r.height / 2);
          if (Sfx.boom) Sfx.boom();
          if (SN && Sfx.snowOff) Sfx.snowOff();
          /* how rare the best of it is: its own sound, and a harder buzz */
          var rar = prizeRar(kind, info.id);
          var tier = kind === 'fish' ? 1 : kind === 'gold' || kind === 'life' ? 2 : kind === 'skin' || rar === 'epic' ? 4 : rar === 'legendary' ? 5 : 3;
          if (Sfx.chest) Sfx.chest(tier); else Sfx.gold();
          buzz([[40, 30, 60], [60, 30, 100], [60, 30, 120], [80, 40, 80, 40, 140], [100, 40, 100, 40, 200]][tier - 1]);
          setTimeout(function () { sh.classList.add('gift-done'); }, still || skipped ? 0 : 450);
        }
        /* the chest: the lock springs and the lid jumps, then it stands
           open, lit from inside, and stays so */
        c.save(); c.translate(cx, BY);
        if (o < 170) { var pop = 1 + 0.05 * Math.sin(o / 170 * Math.PI); c.scale(pop, pop); c.drawImage(LI, -GS / 2, -GS * 0.94, GS, GS); }
        else c.drawImage(OP, -GS / 2, -GS * 0.94, GS, GS);
        c.restore();
        drawLumps(tt, false);
        /* the prizes, up out of the chest to above it, with a bounce,
           drawn by what each is (game.js prizeFx: fish out of a splash,
           gold turning over, a heart beating, a part flying into its place) */
        var pe = elastic(Math.min(1, o / 700)), py = MOUTH + (PY - MOUTH) * ease(Math.min(1, o / 500)), bob = Math.sin(o * 0.004) * 3;
        if (Game.prizeFx) items.forEach(function (it, i) {
          var oi = o - i * 110, sp = spots[i];
          if (oi < 0) return;
          var e = ease(Math.min(1, oi / 500));
          if (isLook(it)) rareStar(c, cx + (sp.x - cx) * e, MOUTH + (sp.y - MOUTH) * e, sp.r, oi / 1000, prizeRar(it.kind, it.info.id) ? BURST_TONE['rar-' + prizeRar(it.kind, it.info.id)] : null);
          else Game.prizeFx(c, it.kind, it.info, oi / 1000, cx + (sp.x - cx) * e, MOUTH + (sp.y - MOUTH) * e, sp.r, (BURST_TONE[it.kind] || BURST_TONE.fish)[2]);
        });
        else {
          c.save(); c.translate(cx, py + bob); c.scale(pe * 1.75, pe * 1.75); c.rotate(Math.sin(o * 0.003) * 0.06);
          c.drawImage(P, -48, -48, 96, 96); c.restore();
        }
        drawLumps(tt, true);
        /* the flash */
        if (o < 380) { c.fillStyle = 'rgba(255,255,255,' + (0.9 * (1 - o / 380)) + ')'; c.beginPath(); c.arc(cx, cy, S * 0.5, 0, 7); c.fill(); }
        /* now and then a twinkle round the prize */
        if (Math.random() < 0.12) spark(cx + (Math.random() - 0.5) * (SW - 100), PY + (Math.random() - 0.5) * 100, 0.3, 700, false);
      }
      /* the snow's crumbs and powder */
      for (var ci = crumbs.length - 1; ci >= 0; ci--) {
        var cr = crumbs[ci]; cr.t -= 16;
        if (cr.t <= 0) { crumbs.splice(ci, 1); continue; }
        cr.x += cr.vx; cr.y += cr.vy; cr.vy += cr.puff ? 0.06 : 0.16; cr.vx *= cr.puff ? 0.95 : 0.99;
        if (cr.puff) { cr.r *= 1.012; c.globalAlpha = Math.min(1, cr.t / 500) * 0.8; }
        else c.globalAlpha = Math.min(1, cr.t / 300);
        c.fillStyle = cr.puff ? '#f4f9fd' : '#ffffff';
        c.beginPath(); c.arc(cr.x, cr.y, cr.r, 0, 7); c.fill();
      }
      c.globalAlpha = 1;
      /* the sparks */
      var dt = 16;
      for (var i = sparks.length - 1; i >= 0; i--) {
        var p = sparks[i]; p.t -= dt;
        if (p.t <= 0) { sparks.splice(i, 1); continue; }
        p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.vx *= 0.98;
        c.globalAlpha = Math.min(1, p.t / p.life * 1.6); c.fillStyle = p.col;
        star(p.x, p.y, p.r * 1.6, tt * 0.004 + i);
      }
      c.globalAlpha = 1;
      giftRaf = still ? null : requestAnimationFrame(frame);
    }
    giftRaf = requestAnimationFrame(frame);
  }
  return {
    PRIZE_RANK: PRIZE_RANK,
    giftStage: giftStage
  };
}
