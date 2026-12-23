/* EXPERIMENT 1 (branch exp-grafica): real textures with no library.
   Photographed textures (Poly Haven, CC0) laid over what the game paints:
   - the snow banks: the snow's own relief, lit from the game's sun (upper left),
     worked out once from the photo's normal map (exp/tex/snow_shade.png);
   - the ice: the same relief, faint and larger, as frost under the glaze;
   - a stone: grey rock photographed from above, on the stone's body only;
   - a ramp: real planks.
   Everything is a pattern or a picture made once; a frame only fills two
   shapes with a pattern. ?tex=0 turns it all off, for a picture to set beside. */
(function () {
  var Q = new URLSearchParams(location.search);
  var ON = Q.get('tex') !== '0';
  var STR = { bank: +(Q.get('bank') || 0.7), ice: +(Q.get('ice') || 0.24), stone: +(Q.get('stone') || 1), wood: +(Q.get('wood') || 0.8) };
  var IMG = {}, READY = 0, NEED = 0;
  function load(name, src) {
    NEED++;
    var im = new Image();
    im.onload = function () { IMG[name] = im; READY++; };
    im.src = src;
  }
  load('shade', 'exp/tex/snow_shade.png');
  load('shadow', 'exp/tex/snow_shadow.jpg');
  load('snow', 'exp/tex/snow_02_diff_1k.jpg');
  load('stone', 'exp/tex/stone_cold.jpg');
  load('wood', 'exp/tex/wood_planks_diff_1k.jpg');
  window.__expReady = function () { return READY === NEED; };
  window.__expSet = function (k, v) { if (k === 'on') ON = !!v; else STR[k] = v; };

  var pats = {};
  function pat(ctx, name) {
    var key = name;
    if (!pats[key] && IMG[name]) pats[key] = ctx.createPattern(IMG[name], 'repeat');
    return pats[key];
  }
  /* the relief's shaded side as an alpha mask (made once), then tinted per colour (made once each) */
  var MASK = null, TINT = {};
  function shadowPat(ctx, col) {
    if (TINT[col]) return TINT[col];
    if (!IMG.shade) return null;
    if (!MASK) {
      MASK = document.createElement('canvas'); MASK.width = IMG.shade.width; MASK.height = IMG.shade.height;
      var mx = MASK.getContext('2d'); mx.drawImage(IMG.shade, 0, 0);
      var id = mx.getImageData(0, 0, MASK.width, MASK.height), d = id.data;
      for (var i = 0; i < d.length; i += 4) { var t = Math.max(0, Math.min(1, (128 - d[i]) / 128 * 1.8)); d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = Math.round(t * 255); }
      mx.putImageData(id, 0, 0);
    }
    var c = document.createElement('canvas'); c.width = MASK.width; c.height = MASK.height;
    var cx = c.getContext('2d'); cx.fillStyle = col; cx.fillRect(0, 0, c.width, c.height);
    cx.globalCompositeOperation = 'destination-in'; cx.drawImage(MASK, 0, 0);
    return (TINT[col] = ctx.createPattern(c, 'repeat'));
  }
  function polyFill(ctx, pts) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); ctx.fill();
  }

  /* the ground: called at the end of drawChute, before anything stands on it */
  window.__expGround = function (ctx, G) {
    if (!ON || !IMG.shade) return;
    var P = pat(ctx, 'shade'); if (!P) return;
    var y, left = [], right = [], ice = [], step = 16;
    for (y = -40; y <= G.H + 40; y += step) { left.push([G.bank(y, -1), y]); right.push([G.bank(y, 1), y]); }
    // the banks: from the screen's edge to the bank's edge
    var L = [[-60, -40]].concat(left).concat([[-60, G.H + 40]]);
    var R = [[G.W + 60, -40]].concat(right).concat([[G.W + 60, G.H + 40]]);
    for (y = -40; y <= G.H + 40; y += step) ice.push([G.ice(y, -1), y]);
    for (y = G.H + 40; y >= -40; y -= step) ice.push([G.ice(y, 1), y]);
    /* fixed to the hill: it scrolls with the snow and swings with the bends */
    var S = 0.42;                                    // 1024 texture px over 430 units of hill
    var ox = G.W / 2 - G.here, oy = G.dist;
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    P.setTransform(new DOMMatrix().translateSelf(ox, oy % (1024 * S)).scaleSelf(S));
    ctx.fillStyle = P;
    /* white snow is not changed by overlay: its relief goes on as blue shadow, multiplied */
    /* in the stretch's own shadow colour (warm on Rocky Pass, blue on the Harbour) */
    var PS = shadowPat(ctx, G.shade || '#8aaad4');
    if (PS) {
      ctx.globalCompositeOperation = 'source-over';
      PS.setTransform(new DOMMatrix().translateSelf(ox, oy % (1024 * S)).scaleSelf(S));
      ctx.fillStyle = PS; ctx.globalAlpha = STR.bank; polyFill(ctx, L); polyFill(ctx, R);
      ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = P;
    }
    /* the ice: the same relief, twice as big and faint, as frost seen through the glaze */
    var S2 = 0.9;
    P.setTransform(new DOMMatrix().translateSelf(ox + 137, oy % (1024 * S2)).scaleSelf(S2));
    ctx.globalAlpha = STR.ice; polyFill(ctx, ice);
    ctx.restore();
  };

  /* a picture of a thing, made once: texture its body */
  window.__expTexSprite = function (spr, kind, paintBody, PX, r) {
    if (!ON) return;
    var wood = /^ramp:/.test(kind);
    var name = /^(stone|moss|split|banded)$/.test(kind) ? 'stone' : (wood || kind === 'crate' || kind === 'barrel') ? 'wood' : null;
    if (kind === 'crate' || kind === 'barrel') wood = false;   // a crate's body is painted alone, like a stone's
    if (!name || !IMG[name]) return;
    if (wood && kind === 'ramp:swell') return;       // the snow swell is snow
    var cv = document.createElement('canvas'); cv.width = spr.pw; cv.height = spr.ph;
    var cx = cv.getContext('2d');
    if (!wood) {
      // the body alone, painted again without its shadow
      cx.save(); cx.setTransform(spr.pw / spr.w, 0, 0, spr.ph / spr.h, 0, 0);
      var keep = PX.ctx; PX.ctx = cx;
      try { paintBody(-spr.x0, -spr.y0); } finally { PX.ctx = keep; cx.restore(); }
    } else {
      // the ramp: what is solid in its picture (its shadow is faint)
      cx.drawImage(spr.cv, 0, 0);
      var id = cx.getImageData(0, 0, cv.width, cv.height), d = id.data;
      for (var i = 3; i < d.length; i += 4) d[i] = d[i] > 200 ? 255 : 0;
      cx.putImageData(id, 0, 0);
    }
    // the texture, cut to the body
    cx.globalCompositeOperation = 'source-in';
    var k = spr.pw / spr.w, sc = (name === 'wood' ? 0.16 : 0.10) * k * Math.max(0.6, (r || 20) / 30);
    var p = cx.createPattern(IMG[name], 'repeat');
    p.setTransform(new DOMMatrix().translateSelf(Math.random() * 400, Math.random() * 400).scaleSelf(sc));
    cx.fillStyle = p; cx.fillRect(0, 0, cv.width, cv.height);
    // laid over the painted body: its light and colour stay, the photo gives the grain
    var sx = spr.cv.getContext('2d');
    sx.save(); sx.setTransform(1, 0, 0, 1, 0, 0);
    sx.globalCompositeOperation = name === 'wood' ? 'multiply' : 'overlay';
    sx.globalAlpha = name === 'wood' ? STR.wood : STR.stone;
    sx.drawImage(cv, 0, 0);
    if (name === 'stone') { sx.globalCompositeOperation = 'multiply'; sx.globalAlpha = 0.35 * STR.stone; sx.drawImage(cv, 0, 0); }
    sx.restore();
  };
})();
