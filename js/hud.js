/* ===========================================================
   hud.js — the score, the fish and the rest written over the hill
   -----------------------------------------------------------
   Moved out of game.js unchanged (17 Dec 2026, SYSTEMS 263): the HUD's
   readouts laid out in CSS pixels, its words and numbers kept as small
   pictures (SYSTEMS 242: the iPhone's stops), the hearts.

   game.js calls makeHud() once while it sets itself up; what changes
   while the game runs (the world W, the context, the screen's size and
   insets) is read through the object it gives at the moment of drawing.
   Load this file before game.js.
   =========================================================== */
function makeHud(HX) {
  'use strict';
  /* from game.js, as they are there */
  var CALL_FRAMES = HX.CALL_FRAMES, CHILL_FRAMES = HX.CHILL_FRAMES, CRASH_COST = HX.CRASH_COST, RUSH_FRAMES = HX.RUSH_FRAMES,
      SOAR_FRAMES = HX.SOAR_FRAMES, TWIN_FRAMES = HX.TWIN_FRAMES, biome = HX.biome, comboMult = HX.comboMult,
      drawHeart = HX.drawHeart, drawKoi = HX.drawKoi, giftPic = HX.giftPic, lanternPic = HX.lanternPic,
      lasts = HX.lasts, paintGift = HX.paintGift, paintLantern = HX.paintLantern, paintSunFace = HX.paintSunFace,
      paintSunRays = HX.paintSunRays, realFish = HX.realFish, rr = HX.rr, sunPic = HX.sunPic,
      tr = HX.tr, zoneB = HX.zoneB;
  /* read through HX while drawing, as game.js has them then: CSS_H, CSS_W, INSET_L, INSET_T, W, ctx, hudK */
  /* The readouts, laid out in CSS pixels so they are the same physical size
     on every device. Everything below is measured off `u`, which is tied to
     the shorter edge of the screen — that keeps them chunky on a phone and
     stops them swelling to billboards on a desktop. */
  /* ---- the HUD's words and numbers, from pictures (14 Dec 2026) ----
     The iPhone stopped for 0.2-0.7 s about every 150 s of a run (SYSTEMS
     207), the time outside the game's script. stall.html on the owner's
     iPhone, six minutes each: a blank page, and the hill behind the menu
     drawn or not (it draws no HUD), never stopped; a real run with
     nothing drawn but the HUD stopped at 2:48 and 5:22; the same run with
     the HUD left out too, never. The HUD wrote its numbers as text every
     frame, and the score is a new number nearly every frame: Safari keeps
     something for each new string it lays out and, every couple of
     minutes, clears the lot in one go. Now each digit, and each word
     between digits, is laid out once per size and colour into a small
     picture, and the HUD only places pictures: after the first seconds
     of a run it draws no text at all. Until the game's font is in, the
     words are written as before (a picture then would keep the stand-in
     font for good). */
  var HUDPIC = {}, hudPicN = 0, HUDST = {}, hudFontOk = false;
  var HUD_FONT = 'px "Baloo 2", "Comic Sans MS", system-ui, sans-serif';
  function hudStyle(fill, stroke, ow, drop) {
    var k = fill + '|' + (stroke || '') + '|' + (ow ? Math.round(ow * 100) / 100 : 0) + '|' + (drop || '');
    return HUDST[k] || (HUDST[k] = { k: k, fill: fill, stroke: stroke, ow: ow || 0, drop: drop || null });
  }
  /* the outlined words: a drop under them, the deep blue edge, the fill */
  function hudOut(fill, ow) { return hudStyle(fill, '#062a78', ow, 'rgba(2,18,52,.35)'); }
  function hudPic(tok, px, st) {
    var key = tok + '|' + px + '|' + st.k + '|' + HX.hudK, p = HUDPIC[key];
    if (p) return p;
    if (hudPicN > 600) { for (var k in HUDPIC) { if (HUDPIC[k].under) HUDPIC[k].under.width = 0; HUDPIC[k].fill.width = 0; } HUDPIC = {}; hudPicN = 0; }
    var font = '800 ' + px + HUD_FONT;
    HX.ctx.save(); HX.ctx.font = font; var w = HX.ctx.measureText(tok).width; HX.ctx.restore();
    /* room for a capital's accent above (Ă, Ü) and a ș or a g below */
    var pad = Math.ceil(st.ow / 2 + px * 0.12 + 2), base = Math.ceil(px * 1.2) + pad;
    var cw = Math.max(1, Math.ceil((Math.ceil(w) + pad * 2) * HX.hudK)), ch = Math.max(1, Math.ceil((base + Math.ceil(px * 0.45) + pad) * HX.hudK));
    function layer(paint) {
      var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      var c = cv.getContext('2d');
      c.setTransform(HX.hudK, 0, 0, HX.hudK, 0, 0);
      c.font = font; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.miterLimit = 2;
      paint(c); return cv;
    }
    p = { w: w, pad: pad, base: base, W: cw / HX.hudK, H: ch / HX.hudK, under: null, fill: null };
    if (st.ow) p.under = layer(function (c) {
      c.lineWidth = st.ow;
      if (st.drop) { c.strokeStyle = st.drop; c.strokeText(tok, pad, base + px * 0.07); }
      c.strokeStyle = st.stroke; c.strokeText(tok, pad, base);
    });
    p.fill = layer(function (c) { c.fillStyle = st.fill; c.fillText(tok, pad, base); });
    HUDPIC[key] = p; hudPicN++;
    return p;
  }
  var HUD_TOK = /[0-9]|[^0-9]+/g, hudPics = [];
  /* one line of the HUD at (x, y), its baseline; align 'left' or 'center' */
  function hudText(txt, x, y, px, st, align) {
    txt = String(txt);
    if (!txt) return;
    if (!hudFontOk) hudFontOk = !document.fonts || !document.fonts.check || document.fonts.check('800 ' + px + 'px "Baloo 2"');
    if (!hudFontOk || !HX.ctx.drawImage) {             // as it was: written, not placed
      HX.ctx.save();
      HX.ctx.font = '800 ' + px + HUD_FONT; HX.ctx.textAlign = align || 'left'; HX.ctx.textBaseline = 'alphabetic';
      HX.ctx.lineJoin = 'round'; HX.ctx.miterLimit = 2;
      if (st.ow) {
        HX.ctx.lineWidth = st.ow;
        if (st.drop) { HX.ctx.strokeStyle = st.drop; HX.ctx.strokeText(txt, x, y + px * 0.07); }
        HX.ctx.strokeStyle = st.stroke; HX.ctx.strokeText(txt, x, y);
      }
      HX.ctx.fillStyle = st.fill; HX.ctx.fillText(txt, x, y);
      HX.ctx.restore();
      return;
    }
    HUD_TOK.lastIndex = 0;
    var m, n = 0, tw = 0, i, q, xx;
    while ((m = HUD_TOK.exec(txt))) { q = hudPic(m[0], px, st); hudPics[n++] = q; tw += q.w; }
    var x0 = align === 'center' ? x - tw / 2 : x;
    /* every edge first, then every fill, as one string was drawn: the
       next digit's edge must not lie over this one's face */
    if (st.ow) for (i = 0, xx = x0; i < n; i++) {
      q = hudPics[i];
      HX.ctx.drawImage(q.under, Math.round((xx - q.pad) * HX.hudK) / HX.hudK, Math.round((y - q.base) * HX.hudK) / HX.hudK, q.W, q.H);
      xx += q.w;
    }
    for (i = 0, xx = x0; i < n; i++) {
      q = hudPics[i];
      HX.ctx.drawImage(q.fill, Math.round((xx - q.pad) * HX.hudK) / HX.hudK, Math.round((y - q.base) * HX.hudK) / HX.hudK, q.W, q.H);
      xx += q.w;
    }
    hudPics.length = 0;
  }

  function drawHud() {
    if (HX.W.demo) return;
    HX.ctx.save();
    HX.ctx.setTransform(HX.hudK, 0, 0, HX.hudK, 0, 0);

    var u = Math.max(13, Math.min(22, Math.min(HX.CSS_W, HX.CSS_H) / 26));
    var padL = 12 + HX.INSET_L, padT = 12 + HX.INSET_T;
    var FONT = 'px "Baloo 2", "Comic Sans MS", system-ui, sans-serif';

    /* ---- everything you are reading, in one place ----
       Score, metres, the catch, spare lives and the best used to be three
       separate things: a dark score card, a BEST pill of another style
       that collided with it on a phone, and the lives on a chip of their
       own. They are one slab of the same ice as the menus now, sized to
       what it holds, so nothing can run into anything else. */
    /* ---- what you are reading, as a game shows it ----
       It was one white slab of menu ice in the corner — tidy, and exactly
       what a form looks like. Now the score stands on the hill by itself,
       big, white, outlined in the deep blue of the buttons and lifted by
       a shadow, readable over snow and over a night run alike; and the
       metres, the catch and the spare lives each sit in a small dark pill
       with its own picture, the way a game's counters do. */
    var gap = u * 0.45;
    var fS = Math.round(u * 1.95), fM = Math.round(u * 0.98), fB = Math.round(u * 0.74), fL = Math.round(u * 0.6);
    /* Time Rush reads the clock where the score would be: it is the thing
       you are racing, and the score there is the distance underneath. */
    var timed = HX.W.mode === 'rush';
    /* Avalanche reads the lead on the snow there instead, in metres. */
    var aval = HX.W.mode === 'avalanche', lead = Math.floor(HX.W.avGap / 8);
    var score = timed ? (HX.W.timeT / 60).toFixed(1)
              : aval ? lead + ' ' + tr('hud.m', 'M') : String(Math.floor(HX.W.score));
    var scoreLab = timed ? tr('hud.time', 'TIME') : aval ? tr('hud.av', 'AVALANCHE') : tr('hud.score', 'SCORE');
    var distTxt = String(Math.floor(HX.W.dist / 8)) + ' ' + tr('hud.m', 'M');
    /* The catch as the purse counts it — the same number the results card
       adds to your fish — and not the count of fish swallowed, which a
       creature's perk makes a different number. */
    var fishTxt = String(HX.W.coins);
    var lifeTxt = (HX.W.lives > 0 && !timed && !aval) ? String(HX.W.lives) : '';
    /* The best is a Freeride number. On a marked run it is another game's
       score, so it is not shown there at all. */
    var bestTxt = (HX.W.best > 0 && !HX.W.course)
                ? tr('hud.best', 'BEST') + '  ' + HX.W.best + ((timed || aval) ? ' ' + tr('hud.m', 'M') : '') : '';

    var mult = comboMult();
    /* Widths are taken as if every digit were the widest one. The font's
       digits are proportional — a 1 is narrower than an 8 — so measured as
       they stood, everything after the metres shuffled a pixel or two every
       frame as the numbers ticked over. Now the layout only moves when a
       number gains a digit. */
    function tab(t2) { return String(t2).replace(/[0-9]/g, '8'); }
    function outlined(txt, x, y, px, fill, ow) { hudText(txt, x, y, px, hudOut(fill, ow)); }
    var WHITE = hudStyle('#ffffff');
    function pill(x, y, w2, h2) {
      HX.ctx.fillStyle = 'rgba(6,30,74,.5)';
      rr(HX.ctx, x, y, w2, h2, h2 / 2); HX.ctx.fill();
      HX.ctx.strokeStyle = 'rgba(255,255,255,.22)'; HX.ctx.lineWidth = Math.max(1, u * 0.07);
      rr(HX.ctx, x + 0.5, y + 0.5, w2 - 1, h2 - 1, h2 / 2); HX.ctx.stroke();
    }
    var x0 = padL + u * 0.15;
    HX.ctx.textAlign = 'left';
    HX.ctx.textBaseline = 'alphabetic';

    /* the label over the score, then the score, the big one */
    var yL = padT + fL * 0.9;
    outlined(scoreLab, x0 + u * 0.1, yL, fL, 'rgba(255,255,255,.92)', Math.max(2, u * 0.22));
    var y1 = yL + u * 0.15 + fS * 0.86;
    var secs = HX.W.timeT / 60;
    var sFill = aval ? (lead < 15 ? '#ff6b7d' : lead < 30 ? '#ffb24d' : '#ffffff')
              : !timed ? '#ffffff' : secs < 5 ? '#ff6b7d' : secs < 8 ? '#ffb24d' : '#ffffff';
    if ((timed && secs < 5) || (aval && lead < 15)) HX.ctx.globalAlpha = 0.65 + 0.35 * Math.abs(Math.sin(HX.W.t * 0.15));
    outlined(score, x0, y1, fS, sFill, Math.max(4, u * 0.36));
    HX.ctx.globalAlpha = 1;
    var after = x0 + measureAt(tab(score), fS) + u * 0.5;
    /* the run of catches, as a multiplier on points */
    if (mult > 1) {
      var mx = after;
      /* a rise pops the pill */
      var pop = (HX.W.multT > 55 && HX.W.multUp) ? 1 + 0.35 * (HX.W.multT - 55) / 20 : 1;
      if (pop > 1) {
        HX.ctx.save();
        HX.ctx.translate(mx + u * 1.05, y1 - u * 0.6); HX.ctx.scale(pop, pop); HX.ctx.translate(-(mx + u * 1.05), -(y1 - u * 0.6));
      }
      /* the puffin's shrug: the pill flashes white, kept */
      if (HX.W.keepT > 0) {
        HX.ctx.save(); HX.ctx.globalAlpha = Math.min(1, HX.W.keepT / 15) * (0.5 + 0.5 * Math.abs(Math.sin(HX.W.t * 0.4)));
        HX.ctx.fillStyle = '#ffffff';
        rr(HX.ctx, mx - u * 0.3, y1 - u * 1.55, u * 2.7, u * 1.9, u * 0.95); HX.ctx.fill();
        HX.ctx.restore();
      }
      HX.ctx.fillStyle = '#ffcd3a';
      rr(HX.ctx, mx, y1 - u * 1.25, u * 2.1, u * 1.3, u * 0.65); HX.ctx.fill();
      HX.ctx.strokeStyle = '#062a78'; HX.ctx.lineWidth = Math.max(2, u * 0.14);
      rr(HX.ctx, mx, y1 - u * 1.25, u * 2.1, u * 1.3, u * 0.65); HX.ctx.stroke();
      hudText('x' + mult, mx + u * 1.05, y1 - u * 0.28, Math.round(u * 0.9), hudStyle('#7a4a00'), 'center');
      /* how far to the next step: ten catches in a row each */
      if (mult < 3) {
        var cp = (HX.W.combo % 10) / 10;
        HX.ctx.fillStyle = 'rgba(6,42,120,.22)';
        rr(HX.ctx, mx + u * 0.35, y1 + u * 0.22, u * 1.4, u * 0.22, u * 0.11); HX.ctx.fill();
        if (cp > 0) { HX.ctx.fillStyle = '#ffcd3a';
          rr(HX.ctx, mx + u * 0.35, y1 + u * 0.22, u * 1.4 * cp, u * 0.22, u * 0.11); HX.ctx.fill(); }
      }
      if (pop > 1) HX.ctx.restore();
      after += u * 2.5;
    }
    /* the multiplier said in words, beside where its pill is (or was) */
    if (HX.W.multT > 0) {
      HX.ctx.globalAlpha = Math.min(1, HX.W.multT / 18);
      if (HX.W.multUp) outlined(tr('hud.combo', 'COMBO') + ' x' + HX.W.multUp, after, y1 - u * 0.2, Math.round(u * 1.0), '#ffe066', Math.max(3, u * 0.22));
      else outlined(tr('hud.comboLost', 'COMBO LOST'), after, y1 - u * 0.2, Math.round(u * 0.9), '#ff9aa8', Math.max(3, u * 0.22));
      HX.ctx.globalAlpha = 1;
    }
    /* what the last ring won back from the snow, for a moment */
    if (aval && HX.W.avPush > 0) {
      HX.ctx.globalAlpha = Math.min(1, HX.W.avPush / 20);
      outlined('+' + Math.round(HX.W.avPushN / 8) + ' ' + tr('hud.m', 'M'), after, y1 - u * 0.2, Math.round(u * 1.0), '#8dffb8', Math.max(3, u * 0.22));
      HX.ctx.globalAlpha = 1;
    }
    /* what the last crash cost, for a moment */
    if (timed && HX.W.penT > 0) {
      HX.ctx.globalAlpha = Math.min(1, HX.W.penT / 20);
      outlined('-' + Math.round(CRASH_COST / 60) + tr('hud.s', 's'), after, y1 - u * 0.2, Math.round(u * 1.0), '#ff6b7d', Math.max(3, u * 0.22));
      HX.ctx.globalAlpha = 1;
    }

    /* metres · the catch · spare lives, each in its own pill */
    var ph = Math.round(fM * 1.45), py = y1 + gap + u * 0.25, pp = u * 0.5, ic = u * 1.15;
    var wDist = ic + measureAt(tab(distTxt), fM), wFish = ic * 1.08 + measureAt(tab(fishTxt), fM);
    var wLife = lifeTxt ? ic + measureAt(tab(lifeTxt), fM) : 0;
    var tY = py + ph / 2 + fM * 0.34;
    HX.ctx.font = '800 ' + fM + FONT;
    var px1 = x0;
    pill(px1, py, wDist + pp * 2, ph);
    /* a little flag on a pole: how far down the hill */
    var flx = px1 + pp + ic * 0.32, fly = py + ph * 0.24;
    HX.ctx.strokeStyle = '#e8f6ff'; HX.ctx.lineWidth = Math.max(1.5, u * 0.1);
    HX.ctx.beginPath(); HX.ctx.moveTo(flx, fly); HX.ctx.lineTo(flx, py + ph * 0.78); HX.ctx.stroke();
    HX.ctx.fillStyle = '#ff6b5e';
    HX.ctx.beginPath(); HX.ctx.moveTo(flx, fly); HX.ctx.lineTo(flx + ic * 0.5, fly + ph * 0.13); HX.ctx.lineTo(flx, fly + ph * 0.26); HX.ctx.closePath(); HX.ctx.fill();
    hudText(distTxt, px1 + pp + ic, tY, fM, WHITE);
    var fx = px1 + wDist + pp * 2 + u * 0.35;
    pill(fx, py, wFish + pp * 2, ph);
    /* it jumps when you catch one */
    if (hudCoinsSeen >= 0 && HX.W.coins > hudCoinsSeen) hudBump = 1;
    hudCoinsSeen = HX.W.coins;
    if (hudBump > 0) hudBump = Math.max(0, hudBump - 0.06);
    hudFish(fx + pp + ic * 0.48, py + ph / 2, u * 0.47, hudBump > 0 ? 1 - hudBump : 0);
    hudText(fishTxt, fx + pp + ic * 1.08, tY, fM, WHITE);
    var w = fx + wFish + pp * 2 - x0;
    if (lifeTxt) {
      var lx = fx + wFish + pp * 2 + u * 0.35;
      pill(lx, py, wLife + pp * 2, ph);
      drawHeart(lx + pp + ic * 0.4, py + ph / 2 + u * 0.02, u * 0.46);
      hudText(lifeTxt, lx + pp + ic, tY, fM, WHITE);
      w = lx + wLife + pp * 2 - x0;
    }
    /* an event's gifts this run, and the Thaw's suns, each in a pill of
       its own after the rest. With three events on, a narrow phone and a
       long run, the row would run off the screen (10 Dec 2026, 320 px:
       the stars' pill half off): a pill that would not fit goes to a row
       of its own under the first. */
    var rowY = py, rowW = w, rowTY = tY;
    function slot(wP) {
      if (x0 + rowW + u * 0.35 + wP > HX.CSS_W - padL && rowW > 0) { rowY += ph + u * 0.3; rowW = 0; rowTY = rowY + ph / 2 + fM * 0.34; return x0; }
      return x0 + rowW + u * 0.35;
    }
    [['gift', HX.W.giftsOn, HX.W.gifts], ['sun', HX.W.sunsOn, HX.W.suns], ['lantern', HX.W.lanternsOn, HX.W.lanterns]].forEach(function (E) {
      if (!E[1]) return;
      var sunny = E[0] === 'sun', starry = E[0] === 'lantern', gTxt = String(E[2]), wG = ic * 1.08 + measureAt(tab(gTxt), fM), gx = slot(wG + pp * 2);
      pill(gx, rowY, wG + pp * 2, ph);
      var gp = sunny ? sunPic('all') : starry ? lanternPic() : giftPic(0), gcx = gx + pp + ic * 0.48, gcy = rowY + ph / 2;
      if (gp && HX.ctx.drawImage) { var gk = (ph * (sunny ? 1.1 : starry ? 1.15 : 0.95)) / 192; HX.ctx.drawImage(gp, gcx - 96 * gk, gcy - (sunny || starry ? 96 : 104) * gk, 192 * gk, 192 * gk); }
      else if (sunny) { HX.ctx.save(); HX.ctx.translate(gcx, gcy); paintSunRays(HX.ctx, ph * 0.34); paintSunFace(HX.ctx, ph * 0.34); HX.ctx.restore(); }
      else if (starry) { HX.ctx.save(); HX.ctx.translate(gcx, gcy); paintLantern(HX.ctx, ph * 0.4); HX.ctx.restore(); }
      else paintGift(HX.ctx, gcx, gcy, ph * 0.3, 0);
      hudText(gTxt, gx + pp + ic * 1.08, rowTY, fM, WHITE);
      rowW = gx + wG + pp * 2 - x0; w = Math.max(w, rowW);
    });
    /* the koi this run, while the dragon's event runs */
    if (HX.W.koiOn) {
      var kTxt = String(HX.W.kois), wK = ic * 1.08 + measureAt(tab(kTxt), fM), kx = slot(wK + pp * 2);
      pill(kx, rowY, wK + pp * 2, ph);
      drawKoi(HX.ctx, kx + pp + ic * 0.48, rowY + ph / 2, ph * 0.4, 0.6, 0, true);
      hudText(kTxt, kx + pp + ic * 1.08, rowTY, fM, WHITE);
      rowW = kx + wK + pp * 2 - x0; w = Math.max(w, rowW);
    }
    hudLayout = { w: Math.round(w), fx: Math.round(fx), rows: rowY > py ? 2 : 1, right: Math.round(x0 + w), screen: Math.round(HX.CSS_W - padL), digits: score.length + '|' + distTxt.length + '|' + fishTxt.length };

    /* and the best, small, in gold underneath */
    if (bestTxt) {
      var y3 = rowY + ph + gap + fB * 0.95;
      outlined(bestTxt, x0 + u * 0.1, y3, fB, '#ffd96a', Math.max(2, u * 0.22));
    }

    /* The right-hand corner holds the timed things. In the tutorial the
       Skip button lives there, so they sit below it. */
    var rY = padT + ((HX.W.course && HX.W.course.tut) ? 56 : 0);

    /* Everything that runs out, each in its own pill: what it is (its
       picture), how long it has left in seconds, and a bar emptying under
       it; the last two seconds blink, so nothing simply stops. The rush
       ball had the only clock; the magnet, the cold snap and the lens ran
       out with no warning at all. */
    function timerPill(left, max, kind) {
      var txt = (left / 60).toFixed(1) + tr('hud.s', 'S');
      HX.ctx.font = '800 ' + Math.round(u * 0.95) + FONT;
      var tw = measureAt(tab(txt), Math.round(u * 0.95));
      var ph2 = u * 1.8, pw = tw + u * 2.9, px2 = HX.CSS_W - padL - pw;
      var warn = left < 120 ? 0.45 + 0.55 * Math.abs(Math.sin(HX.W.t * 0.3)) : 1;
      HX.ctx.save();
      HX.ctx.globalAlpha = warn;
      HX.ctx.fillStyle = 'rgba(255,255,255,.93)';
      rr(HX.ctx, px2, rY, pw, ph2, ph2 / 2); HX.ctx.fill();
      HX.ctx.strokeStyle = '#062a78'; HX.ctx.lineWidth = Math.max(2, u * 0.12);
      rr(HX.ctx, px2, rY, pw, ph2, ph2 / 2); HX.ctx.stroke();
      /* the bar, emptying along the bottom */
      var bw = (pw - ph2) * Math.max(0, left / max);
      HX.ctx.fillStyle = kind === 'call' ? '#e2453c' : kind === 'twin' ? '#f0b429' : kind === 'chill' ? '#55b8f0' : kind === 'soar' ? '#c42a1e' : '#3f93cc';
      rr(HX.ctx, px2 + ph2 / 2, rY + ph2 - u * 0.42, bw, u * 0.22, u * 0.11); HX.ctx.fill();
      /* its picture */
      var ix = px2 + u * 0.95, iy = rY + ph2 * 0.46, ir = u * 0.48;
      HX.ctx.lineCap = 'round'; HX.ctx.lineJoin = 'round';
      if (kind === 'call') {                         // a horseshoe magnet, red with silver tips
        HX.ctx.lineWidth = ir * 0.62; HX.ctx.strokeStyle = '#e2453c';
        HX.ctx.beginPath(); HX.ctx.arc(ix, iy + ir * 0.1, ir * 0.62, Math.PI * 0.05, Math.PI * 0.95, false); HX.ctx.stroke();
        HX.ctx.beginPath(); HX.ctx.moveTo(ix - ir * 0.62, iy + ir * 0.1); HX.ctx.lineTo(ix - ir * 0.62, iy - ir * 0.55);
        HX.ctx.moveTo(ix + ir * 0.62, iy + ir * 0.1); HX.ctx.lineTo(ix + ir * 0.62, iy - ir * 0.55); HX.ctx.stroke();
        HX.ctx.strokeStyle = '#dfe6ee'; HX.ctx.lineCap = 'butt';
        HX.ctx.beginPath(); HX.ctx.moveTo(ix - ir * 0.62, iy - ir * 0.45); HX.ctx.lineTo(ix - ir * 0.62, iy - ir * 0.85);
        HX.ctx.moveTo(ix + ir * 0.62, iy - ir * 0.45); HX.ctx.lineTo(ix + ir * 0.62, iy - ir * 0.85); HX.ctx.stroke();
      } else if (kind === 'chill') {                 // a snowflake
        HX.ctx.strokeStyle = '#2f8fd0'; HX.ctx.lineWidth = Math.max(1.4, ir * 0.2);
        for (var sf = 0; sf < 3; sf++) {
          var sa3 = sf * Math.PI / 3;
          HX.ctx.beginPath(); HX.ctx.moveTo(ix - Math.cos(sa3) * ir, iy - Math.sin(sa3) * ir); HX.ctx.lineTo(ix + Math.cos(sa3) * ir, iy + Math.sin(sa3) * ir); HX.ctx.stroke();
        }
      } else if (kind === 'twin') {                  // two fish, crossed
        [-1, 1].forEach(function (sg) {
          HX.ctx.save(); HX.ctx.translate(ix, iy); HX.ctx.rotate(sg * 0.62);
          realFish(HX.ctx, ir * 0.95, ir * 0.38, 0.6, sg > 0, 0.4);
          HX.ctx.restore();
        });
      } else if (kind === 'soar') {                  // the dragon's flight: a bat wing, spread
        HX.ctx.fillStyle = '#c42a1e'; HX.ctx.strokeStyle = '#3a0806'; HX.ctx.lineWidth = Math.max(1, ir * 0.12);
        HX.ctx.beginPath(); HX.ctx.moveTo(ix - ir * 0.95, iy + ir * 0.35);
        HX.ctx.quadraticCurveTo(ix - ir * 0.2, iy - ir * 1.05, ix + ir * 0.95, iy - ir * 0.75);
        HX.ctx.quadraticCurveTo(ix + ir * 0.7, iy - ir * 0.1, ix + ir * 0.8, iy + ir * 0.2);
        HX.ctx.quadraticCurveTo(ix + ir * 0.35, iy - ir * 0.05, ix + ir * 0.3, iy + ir * 0.5);
        HX.ctx.quadraticCurveTo(ix - ir * 0.1, iy + ir * 0.1, ix - ir * 0.25, iy + ir * 0.65);
        HX.ctx.quadraticCurveTo(ix - ir * 0.55, iy + ir * 0.25, ix - ir * 0.95, iy + ir * 0.35);
        HX.ctx.closePath(); HX.ctx.fill(); HX.ctx.stroke();
        HX.ctx.beginPath(); HX.ctx.moveTo(ix - ir * 0.95, iy + ir * 0.35); HX.ctx.lineTo(ix + ir * 0.95, iy - ir * 0.75);
        HX.ctx.moveTo(ix - ir * 0.2, iy - ir * 0.3); HX.ctx.lineTo(ix + ir * 0.3, iy + ir * 0.5);
        HX.ctx.moveTo(ix + ir * 0.35, iy - ir * 0.5); HX.ctx.lineTo(ix + ir * 0.8, iy + ir * 0.2); HX.ctx.stroke();
      } else {                                       // the rush: a ball of packed powder
        var bgr = HX.ctx.createRadialGradient(ix - ir * 0.3, iy - ir * 0.3, 1, ix, iy, ir);
        bgr.addColorStop(0, '#ffffff'); bgr.addColorStop(1, '#a9d8f2');
        HX.ctx.fillStyle = bgr; HX.ctx.strokeStyle = '#3f93cc'; HX.ctx.lineWidth = Math.max(1.2, ir * 0.16);
        HX.ctx.beginPath(); HX.ctx.arc(ix, iy, ir * 0.8, 0, 6.2832); HX.ctx.fill(); HX.ctx.stroke();
      }
      hudText(txt, px2 + u * 1.75, rY + ph2 * 0.66, Math.round(u * 0.95), hudStyle('#0b3d7a'));
      HX.ctx.restore();
      rY += ph2 + u * 0.45;
    }
    if (HX.W.rushT > 0)  timerPill(HX.W.rushT, lasts('rush', RUSH_FRAMES), 'rush');
    if (HX.W.callT > 0)  timerPill(HX.W.callT, lasts('call', CALL_FRAMES), 'call');
    if (HX.W.chillT > 0) timerPill(HX.W.chillT, lasts('chill', CHILL_FRAMES), 'chill');
    if (HX.W.twinT > 0)  timerPill(HX.W.twinT, lasts('twin', TWIN_FRAMES), 'twin');
    if (HX.W.soarT > 0)  timerPill(HX.W.soarT, HX.W.soarLen || SOAR_FRAMES, 'soar');      // the dragon in flight (1.3.4)

    /* one for each bubble he carries (the orca starts with two from level
       5, 1.3.16), side by side */
    for (var shn = 0; shn < Math.min(2, HX.W.shield | 0); shn++) {
      HX.ctx.save();
      HX.ctx.translate(HX.CSS_W - padL - u * 1.0 - shn * u * 1.95, rY + u * 1.0);
      var g = HX.ctx.createRadialGradient(-u * 0.22, -u * 0.26, 1, 0, 0, u * 0.85);
      g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(140,220,255,.35)');
      HX.ctx.fillStyle = g;
      HX.ctx.beginPath(); HX.ctx.arc(0, 0, u * 0.85, 0, 6.2832); HX.ctx.fill();
      HX.ctx.strokeStyle = 'rgba(210,245,255,.95)'; HX.ctx.lineWidth = u * 0.12;
      HX.ctx.beginPath(); HX.ctx.arc(0, 0, u * 0.85, 0, 6.2832); HX.ctx.stroke();
      HX.ctx.restore();
    }

    /* Its own clock. It used to ride on tapFlash — the flash every tap and
       every pickup sets — gated on being near the start of a zone; a marked
       run never leaves its first zone, so on every course the name came
       back on every single tap. */
    if (HX.W.zoneT > 0) {
      HX.ctx.save();
      HX.ctx.globalAlpha = Math.min(1, HX.W.zoneT / 20);
      var zone = tr('biome.' + zoneB(HX.W.biome), biome().name);
      hudText(zone, HX.CSS_W / 2, HX.CSS_H * 0.2, Math.round(u * 1.5), hudStyle('#12496f', 'rgba(255,255,255,.92)', u * 0.34), 'center');
      HX.ctx.restore();
    }
    HX.ctx.restore();
  }

  var hudLayout = null;

  /* The fish on the readout: still, and drawn for its size. The swimming
     fish off the hill, shrunk into the panel, flicked its tail and bobbed
     beside a number that was trying to be read. */
  /* Drawn as a game's icon now: a plump fish with a pale belly, a forked
     tail and fins, fine scales, a gloss along its back and an eye with a
     light in it, outlined in the buttons' deep blue. `bump` (0..1) is the
     little jump it gives when you catch one. */
  /* The catch's fish, painted once into a picture of its own at the HUD's resolution and copied from
     then on (the score's digits are, hudPic): drawn fresh it was some nine fills and strokes, a gradient
     and a clip on every frame (27 Dec 2026). The box holds the tail's tip to the snout, fin to belly. */
  var FISHPIC = { key: '', cv: null }, FISH_X0 = -1.62, FISH_Y0 = -1.24, FISH_W = 2.9, FISH_H = 2.2;
  function hudFish(x, y, r, bump) {
    var key = r + '|' + HX.hudK;
    if (FISHPIC.key !== key && typeof document !== 'undefined') {
      var cv = FISHPIC.cv || document.createElement('canvas'), k = HX.hudK;
      cv.width = Math.max(1, Math.ceil(FISH_W * r * k)); cv.height = Math.max(1, Math.ceil(FISH_H * r * k));
      var c = cv.getContext && cv.getContext('2d');
      if (c) {
        c.setTransform(k, 0, 0, k, -FISH_X0 * r * k, -FISH_Y0 * r * k);
        paintHudFish(r, c);
        FISHPIC.cv = cv; FISHPIC.key = key;
      }
    }
    HX.ctx.save();
    HX.ctx.translate(x, y);
    if (bump) { var bs = 1 + 0.35 * Math.sin(bump * Math.PI); HX.ctx.scale(bs, bs); HX.ctx.rotate(-0.25 * Math.sin(bump * Math.PI)); }
    if (FISHPIC.key === key) HX.ctx.drawImage(FISHPIC.cv, FISH_X0 * r, FISH_Y0 * r, FISHPIC.cv.width / HX.hudK, FISHPIC.cv.height / HX.hudK);
    else paintHudFish(r, HX.ctx);
    HX.ctx.restore();
  }
  function paintHudFish(r, c) {
    c.save();
    var ow = Math.max(1, r * 0.12);
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = '#062a78'; c.lineWidth = ow;
    /* forked tail */
    c.beginPath();
    c.moveTo(-r * 0.72, 0);
    c.quadraticCurveTo(-r * 1.1, -r * 0.2, -r * 1.42, -r * 0.72);
    c.quadraticCurveTo(-r * 1.2, -r * 0.05, -r * 1.3, 0);
    c.quadraticCurveTo(-r * 1.2, r * 0.05, -r * 1.42, r * 0.72);
    c.quadraticCurveTo(-r * 1.1, r * 0.2, -r * 0.72, 0);
    c.closePath();
    c.fillStyle = '#2a86cc'; c.fill(); c.stroke();
    /* dorsal fin */
    c.beginPath();
    c.moveTo(-r * 0.35, -r * 0.55); c.quadraticCurveTo(-r * 0.05, -r * 1.05, r * 0.3, -r * 0.6); c.closePath();
    c.fillStyle = '#2a86cc'; c.fill(); c.stroke();
    /* body */
    c.beginPath(); c.ellipse(0, 0, r * 1.02, r * 0.7, 0, 0, 6.2832);
    var g = c.createLinearGradient(0, -r * 0.7, 0, r * 0.7);
    g.addColorStop(0, '#4fb2f0'); g.addColorStop(0.55, '#7fcdf8'); g.addColorStop(1, '#d9f3ff');
    c.fillStyle = g; c.fill(); c.stroke();
    c.save(); c.clip();
    c.strokeStyle = 'rgba(20,90,160,.3)'; c.lineWidth = Math.max(0.7, r * 0.08);   // scales
    for (var sc = 0; sc < 3; sc++) {
      c.beginPath(); c.arc(-r * 0.45 + sc * r * 0.32, -r * 0.08, r * 0.22, -1.2, 1.2); c.stroke();
    }
    c.fillStyle = 'rgba(255,255,255,.55)';                                             // gloss
    c.beginPath(); c.ellipse(-r * 0.1, -r * 0.38, r * 0.55, r * 0.14, -0.08, 0, 6.2832); c.fill();
    c.restore();
    /* pectoral fin */
    c.beginPath();
    c.moveTo(r * 0.05, r * 0.12); c.quadraticCurveTo(-r * 0.1, r * 0.5, -r * 0.4, r * 0.38); c.closePath();
    c.fillStyle = '#3c9ee0'; c.fill();
    c.lineWidth = ow * 0.7; c.stroke();
    /* the eye, with a light in it, and a smile */
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(r * 0.5, -r * 0.12, r * 0.24, 0, 6.2832); c.fill();
    c.lineWidth = ow * 0.6; c.stroke();
    c.fillStyle = '#062a78';
    c.beginPath(); c.arc(r * 0.56, -r * 0.1, r * 0.12, 0, 6.2832); c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(r * 0.6, -r * 0.15, r * 0.045, 0, 6.2832); c.fill();
    c.strokeStyle = '#062a78'; c.lineWidth = ow * 0.55;
    c.beginPath(); c.arc(r * 0.72, r * 0.18, r * 0.14, 0.4, 1.9); c.stroke();
    c.restore();
  }
  var hudCoinsSeen = -1, hudBump = 0;

  /* Measuring at a size other than the one currently set, without leaving
     the font changed behind us. */
  /* Widths kept, once the game's font is in (see hudText): the HUD
     measures the same few strings every frame (its numbers with every
     digit an 8), and every measuring is text laid out by Safari. */
  var MEASURED = {}, measuredN = 0;
  function measureAt(txt, px) {
    var key = txt + '|' + px, wd = hudFontOk ? MEASURED[key] : undefined;
    if (wd !== undefined) return wd;
    var keep = HX.ctx.font;
    HX.ctx.font = '800 ' + px + 'px "Baloo 2", "Comic Sans MS", system-ui, sans-serif';
    wd = HX.ctx.measureText(txt).width;
    HX.ctx.font = keep;
    if (hudFontOk) { if (measuredN > 400) { MEASURED = {}; measuredN = 0; } MEASURED[key] = wd; measuredN++; }
    return wd;
  }
  return {
    drawHud: drawHud,
    get hudLayout() { return hudLayout; }, set hudLayout(v) { hudLayout = v; }
  };
}
