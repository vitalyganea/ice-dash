/* ===========================================================
   ui-events.js — the event's page, the dragon's egg, the Thaw's scene, the feats and the
   leftovers swapped for fish
   -----------------------------------------------------------
   Moved out of ui.js unchanged (17 Dec 2026, SYSTEMS 263; the owner:
   "poti sa separi totul in fisiere aparte sa fie comod pe viitor de
   lucrat"). ui.js calls makeEvents() once where this code used to be,
   handing it what it uses from there: what ui.js changes as it runs
   (the save, the screen that is up, ...) is read through UX when used,
   so it is never a stale copy; what ui.js uses from here comes back on
   the object it returns. Load this file before ui.js.
   =========================================================== */
function makeEvents(UX) {
  'use strict';
  /* from ui.js, as they are there */
  var $ = UX.$, applyLook = UX.applyLook, buzz = UX.buzz, coin = UX.coin,
      freeUnlocked = UX.freeUnlocked, myCard = UX.myCard, num = UX.num, openComic = UX.openComic,
      owns = UX.owns, profileCard = UX.profileCard, refreshModes = UX.refreshModes, save = UX.save,
      screenBurst = UX.screenBurst, show = UX.show, store = UX.store, swapWhat = UX.swapWhat;
  /* read through UX when used, as ui.js has them then: currentScreen */
  /* ---- the event (events.js) ----
     Its page: the picture, what to gather and by when, how many so far,
     and every step with its prize, claimed with its button once reached
     (the owner, 19 Nov 2026). The time left ticks while the page is open. */
  var evTimer = null, evArt = null, evOpen = null;
  /* the event its page is for: the one whose button was tapped, while it
     is still shown; else the first shown */
  function evPage() {
    var all = eventsShown(save), want = evOpen && eventById(evOpen);
    return (want && all.indexOf(want) >= 0) ? want : (all[0] || EVENTS[0]);
  }
  /* ---- the dragon's egg (1.3.4) ---- */
  var rideKoi = false, eggRaf = null;
  function eggPaint(k, wob) {
    var cv = $('egg-art'); if (!cv || !cv.getContext) return;
    var S = 200, d = Math.min(window.devicePixelRatio || 1, 2.5);
    if (cv.width !== Math.round(S * d)) { cv.width = Math.round(S * d); cv.height = Math.round(S * d); cv.style.width = S + 'px'; cv.style.height = S + 'px'; }
    var c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, S, S);
    if (typeof cmDragonEgg !== 'function') return;
    cmEggNest(c, 100, 98, 78, false);
    cmDragonEgg(c, 100 + (wob || 0), 98, 78, k, 0);
    cmEggNest(c, 100, 98, 78, true);
  }
  function buildEgg() {
    var E = dragonState(save), ready = dragonReady(save), today = dragonToday(save);
    $('egg-left').textContent = evLeftText(DRAGON);
    if (E.hatched) {
      if (Game.drawSkinPreview) Game.drawSkinPreview($('egg-art'), 'dragon', 200);
      $('egg-day').textContent = t('egg.hatched');
    } else {
      eggPaint(Math.min(0.85, E.fed / DRAGON.days * 0.85), 0);
      $('egg-day').textContent = ready ? t('egg.ready') : t('egg.day', { n: E.fed, m: DRAGON.days });
    }
    var pips = $('egg-pips'); pips.textContent = '';
    for (var i = 0; i < DRAGON.days; i++) { var p = document.createElement('i'); if (i < E.fed) p.className = 'on'; pips.appendChild(p); }
    $('egg-today').textContent = E.hatched ? t('egg.thanks') : ready ? '' : today >= DRAGON.perDay ? t('egg.doneToday') : t('egg.today', { n: today, m: DRAGON.perDay });
    $('egg-how').classList.toggle('hidden', E.hatched || ready);
    $('egg-hatch').classList.toggle('hidden', !ready);
    $('egg-ride').classList.toggle('hidden', !E.hatched);
    $('egg-story').classList.toggle('hidden', !E.hatched);
    $('egg-play').classList.toggle('hidden', E.hatched || ready || !dragonOn());
  }
  /* ten days fed: the egg rocks, cracks wider and bursts, and the dragon is
     the player's, worn at once */
  function hatchEgg() {
    if (!dragonReady(save)) return;
    var E = dragonState(save);
    E.hatched = true;
    if (!owns('dragon')) save.owned.push('dragon');
    achCheck(save); store();
    $('egg-hatch').classList.add('hidden');
    var t0 = performance.now(), still = matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (Sfx.charge) Sfx.charge(); else Sfx.bubble();
    if (eggRaf) cancelAnimationFrame(eggRaf);
    function frame(now) {
      var f = still ? 1 : Math.min(1, (now - t0) / 1600);
      if (f < 1) {
        eggPaint(0.85 + 0.15 * f, Math.sin(now * 0.05) * 6 * f);
        eggRaf = requestAnimationFrame(frame); return;
      }
      eggRaf = null;
      if (Sfx.boom) Sfx.boom();
      Sfx.gold(); buzz([60, 40, 120]);
      var r = $('egg-art').getBoundingClientRect();
      screenBurst('best', r.left + r.width / 2, r.top + r.height / 2);
      buildEgg();
    }
    eggRaf = requestAnimationFrame(frame);
  }
  /* what the event's words count: gifts, or (with `pick`) its own */
  function evPick(ev) { return ev && ev.pick ? '.' + ev.pick : ''; }
  /* what a Freeride run brought it: gifts, suns or lanterns */
  function evRunCount(ev, res) { return ev.pick === 'sun' ? res.suns : ev.pick === 'lantern' ? res.lanterns : res.gifts; }
  function evLeftText(ev) {
    if (!eventOn(ev)) return t('ev.over');
    var L = eventLeft(ev);
    /* "111 z 5 h" kept together: a line broken before the last "h" left it alone (10 Dec 2026) */
    return t('ev.left', { d: L.d, h: L.h }).replace(/(\d+)\s+(\S+)\s+(\d+)\s+(\S+)\s*$/, '$1\u00a0$2\u00a0$3\u00a0$4');
  }
  function prizeOf(st) {
    var box = document.createElement('span');
    box.className = 'ev-prize';
    [['fish', st.fish], ['gold', st.gold]].forEach(function (c) {
      if (!c[1]) return;
      var it = document.createElement('span'); it.className = 'ev-prize-it';
      it.appendChild(coin(c[0], 16)); it.appendChild(document.createTextNode(num(c[1])));
      box.appendChild(it);
    });
    if (st.skin) {                                     // a creature: his face and his name
      var sp = document.createElement('span'); sp.className = 'ev-prize-it ev-prize-skin';
      var pc = document.createElement('canvas'); pc.className = 'ev-prize-pic'; sp.appendChild(pc);
      if (typeof drawPortrait === 'function') drawPortrait(pc, 22, st.skin);
      sp.appendChild(document.createTextNode(t('skin.' + st.skin + '.name')));
      box.appendChild(sp);
    }
    if (st.frame) {
      var fr = document.createElement('span'); fr.className = 'ev-prize-it';
      var sw = document.createElement('span'); sw.className = 'pf-swatch pf-mini pf-' + st.frame; fr.appendChild(sw);
      fr.appendChild(document.createTextNode(t('prof.f.' + st.frame)));
      box.appendChild(fr);
    }
    return box;
  }
  /* The painting covers the screen as it is really shown: its size and place
     worked out from the event screen's own box, at the painting's shape,
     held to the foot when upright (the board is low) and to the middle on
     its side (the board is central). From the box and not from vh: on an
     iPhone, Safari's bars come and go and vh is not what is seen (the
     owner, 19 Nov 2026, an iPhone 15). Again on every resize. */
  /* the iPhone's home bar, in px (env() is read by CSS only, so through a
     hidden element of the event screen's own) */
  var evSafeEl = null;
  function evSafeBottom() {
    if (!evSafeEl) {
      evSafeEl = document.createElement('div');
      evSafeEl.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;height:0;padding-bottom:env(safe-area-inset-bottom,0px)';
      document.body.appendChild(evSafeEl);
    }
    return parseFloat(getComputedStyle(evSafeEl).paddingBottom) || 0;
  }
  function fitEvent() {
    var sc = $('screen-event'), el = sc && sc.querySelector('.ev-scene');
    if (!el || UX.currentScreen !== 'event') return;
    var W = sc.clientWidth, H = sc.clientHeight; if (!W || !H) return;
    var up = H > W, ar = up ? 768 / 1376 : 1677 / 938, bw = up ? 0.74 : 0.31;
    var w = Math.max(W, H * ar), h = Math.max(H, W / ar);
    /* the board whole across, with a little room: on a very tall, narrow
       screen (9:32) the painting is drawn smaller than the screen is tall,
       the night sky carrying on above it */
    var maxW = (W - 16) / bw;
    if (w > maxW) { w = maxW; h = w / ar; }
    /* On a small screen the painting is brought closer round its board, so
       the table is not a slot to scroll through: the board at least 60% of
       the screen's height or 220 px, while it stays whole on the screen and
       the button still fits under it (the edges, and who stands there, go). */
    var bh = up ? 0.22 : 0.32, want = Math.min(H * 0.6, 220);
    if (h * bh < want) {
      var h2 = want / bh;
      h2 = Math.min(h2, maxW / ar);                                   // whole across
      h2 = up ? Math.min(h2, (H - 4) / 0.375)                          // its top on the screen (held to the foot)
              : Math.min(h2, (H / 2 - 4) / 0.19, (H / 2 - 62) / 0.13); // its top, and the button under it
      if (h2 > h) { h = h2; w = h * ar; }
    }
    var top = up ? H - h : (H - h) / 2;
    el.classList.toggle('ev-up', up);
    el.style.width = w + 'px'; el.style.height = h + 'px';
    el.style.left = ((W - w) / 2) + 'px';
    el.style.top = top + 'px';
    el.style.setProperty('--vis', (H - top) + 'px');   // where the screen ends, in the scene (the button stays above it)
    /* The table in its frame of snow, from the screen and not from the
       painting's board (the owner, 20 Nov 2026: bigger, higher): across
       the screen with a margin, its top a third of the way down (the
       painting's faces above it), down to the button, which goes right
       under it, clear of an iPhone's home bar. On its side, centred and
       half the screen across. At least 300 px tall where there is room. */
    var fr = $('ev-frame'), foot = el.querySelector('.ev-foot');
    if (fr && foot) {
      var pbh = $('ev-play') ? $('ev-play').offsetHeight : 0;          // big letters make the button taller
      var sb = evSafeBottom(), footH = Math.max(64, pbh + 12), gap = 22, snow = 16;
      var bottom = H - sb - footH - gap - 6, fw, fy;
      if (up) {
        fw = Math.min(W - 20, 520);
        /* ANIME has no painting to show above the table, only its manga
           page: the table goes high and is tall (the owner, 10 Dec 2026,
           a phone screenshot: "fa blocul cu ce trebuie de facut oleaca
           mai inalt") */
        fy = Math.max(snow, Math.round(H * (sc.classList.contains('ev-feats') ? 0.07 : 0.3)));
        if (bottom - fy < 300) fy = Math.max(snow, bottom - 300);
      } else {
        fw = Math.max(Math.min(W * 0.5, 640), Math.min(360, W - 20));
        fy = Math.max(snow, Math.round(H * 0.07));
      }
      var fx = (W - fw) / 2, ox = (W - w) / 2;
      fr.style.left = (fx - ox) + 'px'; fr.style.top = (fy - top) + 'px';
      fr.style.width = fw + 'px'; fr.style.height = Math.max(100, bottom - fy) + 'px';
      foot.style.left = (fx - ox) + 'px'; foot.style.width = fw + 'px';
      foot.style.top = (Math.max(fy + 100, bottom) + gap - top) + 'px';
    }
    if (evArt) paintThaw(evArt);
    /* the way to Freeride never under Back (a small phone, upright) */
    var pb = $('ev-play'), bk = $('btn-back');
    if (foot && pb && bk) {
      foot.style.transform = ''; pb.classList.remove('ev-play-small');
      var hits = function () {
        var p = pb.getBoundingClientRect(), q = bk.getBoundingClientRect();
        return q.width && p.left < q.right + 8 && p.right > q.left && p.top < q.bottom && p.bottom > q.top ? [p, q] : null;
      };
      var hh = hits();
      if (hh) foot.style.transform = 'translateX(' + Math.max(0, Math.min(hh[1].right + 8 - hh[0].left, W - 4 - hh[0].right)) + 'px)';
      if (hits()) { pb.classList.add('ev-play-small'); hh = hits();      // big letters on a small phone
                    if (hh) foot.style.transform = 'translateX(' + Math.max(0, Math.min(hh[1].right + 8 - hh[0].left, W - 4 - hh[0].right)) + 'px)'; }
      if ((hh = hits())) foot.style.transform += ' translateY(' + (hh[1].top - 8 - hh[0].bottom) + 'px)';   // else above Back
    }
  }
  window.addEventListener('resize', fitEvent);
  window.addEventListener('orientationchange', function () { setTimeout(fitEvent, 250); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fitEvent);
  /* ---- the Thaw's scene (the owner, 2 Dec 2026) ----
     No picture file: the scene is painted for the screen as it is, round
     the table. Sunrise over the frozen steppe, and on the snow, where the
     table leaves room (above it upright, beside it on its side), the block
     of ice the mammoth sleeps in. Every sun gathered melts it a little: it
     sinks and rounds, it drips and its puddle spreads, and the sun climbs;
     every step reached cracks it further. The last step claimed, the ice
     lies in pieces round him, and he is awake and glad. */
  function thawRnd(seed) { var x = (seed * 2654435761) >>> 0 || 1; return function () { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
  function paintThaw(ev) {
    var sc = $('screen-event'), cv = $('ev-art'), fr = $('ev-frame');
    if (!sc || !cv || !cv.getContext || !fr) return;
    var W = sc.clientWidth, H = sc.clientHeight; if (!W || !H) return;
    var dp = Math.min(window.devicePixelRatio || 1, 2.5);
    if (cv.width !== Math.round(W * dp) || cv.height !== Math.round(H * dp)) { cv.width = Math.round(W * dp); cv.height = Math.round(H * dp); }
    var c = cv.getContext('2d'); if (!c) return;
    c.setTransform(dp, 0, 0, dp, 0, 0); c.clearRect(0, 0, W, H);
    var so = sc.getBoundingClientRect(), fo = fr.getBoundingClientRect();
    var B = { l: fo.left - so.left, t: fo.top - so.top, r: fo.right - so.left, b: fo.bottom - so.top };
    var S = eventState(save, ev), last = ev.stages.length - 1, reached = 0;
    ev.stages.forEach(function (st) { if (S.g >= st.n) reached++; });
    var p = Math.min(1, S.g / ev.goal), freed = S.got.indexOf(last) >= 0, up = H > W;
    /* where the block stands, and where the sun comes up */
    var cx, base, bh0, hz, sunX;
    if (up) {
      base = B.t - 12; hz = Math.round(base * 0.62);
      bh0 = Math.max(40, Math.min(base - 22, W * 0.5));
      cx = W * 0.42; sunX = W * 0.86;
    } else {
      hz = Math.round(H * 0.5); base = Math.min(H * 0.88, H - 76);   // clear of Back, low on the left
      bh0 = Math.max(40, Math.min(H * 0.6, base - 24, (B.l - 16) / 1.3));
      cx = B.l / 2; sunX = B.r + (W - B.r) / 2;
    }
    /* the sky at sunrise, a few stars still out high up */
    var sky = c.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, '#152c66'); sky.addColorStop(0.45, '#4c6cbc'); sky.addColorStop(0.8, '#e49c8e'); sky.addColorStop(1, '#ffd59e');
    c.fillStyle = sky; c.fillRect(0, 0, W, hz + 1);
    var R = thawRnd(7), i, k;
    c.fillStyle = '#ffffff';
    for (i = 0; i < 46; i++) {
      var stx = R() * W, sty = R() * hz * 0.42, sts = 0.5 + R() * 1;
      c.globalAlpha = (0.2 + R() * 0.6) * (1 - sty / (hz * 0.42)) * (1 - p * 0.6);
      c.beginPath(); c.arc(stx, sty, sts, 0, 6.2832); c.fill();
    }
    c.globalAlpha = 1;
    /* the sun, our own little one grown big, climbing as the ice melts */
    var amp = Math.min(hz * 0.5, Math.max(W, H) * 0.12);
    var sr = Math.max(20, Math.min(W, H) * 0.075), sunY = hz - amp * 0.35 - p * (amp * 0.6 + sr);
    var gl = c.createRadialGradient(sunX, sunY, sr * 0.4, sunX, sunY, sr * 6);
    gl.addColorStop(0, 'rgba(255,238,180,.8)'); gl.addColorStop(0.28, 'rgba(255,196,128,.32)'); gl.addColorStop(1, 'rgba(255,170,120,0)');
    c.fillStyle = gl; c.fillRect(0, 0, W, hz + 1);
    var SP = Game.sunPic ? Game.sunPic() : null;
    if (SP) c.drawImage(SP, sunX - sr * 1.6, sunY - sr * 1.6, sr * 3.2, sr * 3.2);
    /* the mountains, far and near, lit pink on the side of the sun */
    function ridge(amp, seed, col, lit) {
      var r = thawRnd(seed), n = Math.max(4, Math.ceil(W / 70)), xs = [], ys = [];
      for (var j = 0; j <= n * 2; j++) { xs.push(W * j / (n * 2) + (r() - 0.5) * W / n * 0.4); ys.push(hz - (j % 2 ? amp * (0.45 + r() * 0.55) : amp * (0.1 + r() * 0.25))); }
      c.fillStyle = col; c.beginPath(); c.moveTo(-4, hz + 2);
      for (j = 0; j < xs.length; j++) c.lineTo(xs[j], ys[j]);
      c.lineTo(W + 4, hz + 2); c.closePath(); c.fill();
      c.fillStyle = lit; c.beginPath();                   // the snow on the peaks, on the sun's side
      for (j = 1; j < xs.length - 1; j += 2) {
        var hx = xs[j], hy = ys[j], dx = (xs[j + 1] - hx) * 0.34, dy = (ys[j + 1] - hy) * 0.34, ex = (xs[j - 1] - hx) * 0.3, ey = (ys[j - 1] - hy) * 0.3;
        c.moveTo(hx, hy); c.lineTo(hx + dx, hy + dy); c.lineTo(hx + dx * 0.4, hy + dy * 0.7 + 2); c.lineTo(hx + ex * 0.5, hy + ey * 0.8 + 1); c.lineTo(hx + ex, hy + ey); c.closePath();
      }
      c.fill();
    }
    ridge(amp, 11, '#8c9bd0', 'rgba(255,214,206,.85)');
    ridge(amp * 0.55, 23, '#b6c3ea', 'rgba(255,236,226,.9)');
    /* the snow, the sunrise warm across it */
    var gr = c.createLinearGradient(0, hz, 0, H);
    gr.addColorStop(0, '#e6edfb'); gr.addColorStop(0.35, '#f5f8ff'); gr.addColorStop(1, '#d4e4f5');
    c.fillStyle = gr; c.fillRect(0, hz, W, H - hz);
    var sh = c.createRadialGradient(sunX, hz, 0, sunX, hz, Math.max(W, H) * 0.7);
    sh.addColorStop(0, 'rgba(255,212,168,.5)'); sh.addColorStop(1, 'rgba(255,212,168,0)');
    c.fillStyle = sh; c.fillRect(0, hz, W, H - hz);
    c.strokeStyle = 'rgba(140,170,215,.35)'; c.lineWidth = 1.2; c.lineCap = 'round';   // the wind's ridges in the snow
    R = thawRnd(31);
    for (i = 0; i < 14; i++) {
      var dxr = R() * W, dyr = hz + 8 + Math.pow(R(), 0.7) * (H - hz), dlr = 20 + R() * 60;
      c.beginPath(); c.moveTo(dxr, dyr); c.quadraticCurveTo(dxr + dlr * 0.5, dyr - 3, dxr + dlr, dyr); c.stroke();
    }
    /* the block, sinking and rounding as it melts */
    /* wider than tall: he stands in it whole, seen from the side (the
       owner, 3 Dec 2026: his bust in the ice looked strange) */
    var bh = bh0 * (1 - 0.12 * p), bw = bh0 * 1.3 * (1 - 0.05 * p), bx = cx - bw / 2, by = base - bh;
    var rad = Math.min(bw, bh) * (0.07 + 0.2 * p);
    var pr = bw * (0.46 + 0.5 * p);
    c.fillStyle = 'rgba(60,96,150,.18)'; c.beginPath(); c.ellipse(cx + bw * 0.08, base + 2, bw * 0.62, bw * 0.08, 0, 0, 6.2832); c.fill();   // its shade on the snow
    var pd = c.createLinearGradient(0, base - pr * 0.16, 0, base + pr * 0.16);           // the puddle
    pd.addColorStop(0, 'rgba(120,180,232,.75)'); pd.addColorStop(1, 'rgba(176,214,244,.7)');
    c.fillStyle = pd; c.beginPath(); c.ellipse(cx + bw * 0.04, base, pr, pr * 0.15, 0, 0, 6.2832); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(cx + bw * 0.04, base, pr * 0.8, pr * 0.1, 0, Math.PI * 1.05, Math.PI * 1.6); c.stroke();
    var MS = SKIN_BY_ID.mammoth, mk = Math.min(bw * 0.86 / 120, bh * 0.86 / 90);
    /* him, whole, his feet on the floor of the ice (or the snow) */
    function mammoth(awake) {
      if (!MS || typeof paintMammothSide !== 'function') return;
      c.save(); c.translate(cx - 60 * mk, base - 3 - 86 * mk); c.scale(mk, mk);
      paintMammothSide(c, MS, { awake: awake });
      c.restore();
    }
    function block() {
      var wob = p * bw * 0.03;                        // the top melting into soft lumps
      c.beginPath(); c.moveTo(bx + rad, by + wob);
      c.quadraticCurveTo(bx + bw * 0.3, by - wob, bx + bw * 0.5, by + wob * 0.6);
      c.quadraticCurveTo(bx + bw * 0.72, by + wob * 1.6, bx + bw - rad, by);
      c.quadraticCurveTo(bx + bw, by, bx + bw, by + rad);
      c.lineTo(bx + bw * 1.01, base - rad * 0.4); c.quadraticCurveTo(bx + bw, base, bx + bw - rad * 0.4, base);
      c.lineTo(bx + rad * 0.4, base); c.quadraticCurveTo(bx, base, bx - bw * 0.01, base - rad * 0.4);
      c.lineTo(bx, by + rad); c.quadraticCurveTo(bx, by + wob, bx + rad, by + wob);
      c.closePath();
    }
    if (!freed) {
      c.save(); block(); c.clip();
      var ice = c.createLinearGradient(bx, by, bx + bw * 0.4, base);
      ice.addColorStop(0, '#d4f0fd'); ice.addColorStop(0.5, '#9fd4f2'); ice.addColorStop(1, '#5d9fd4');
      c.fillStyle = ice; c.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
      /* he sleeps in it, seen through the ice */
      mammoth(false);
      c.fillStyle = 'rgba(170,222,250,' + (0.5 - 0.22 * p) + ')'; c.fillRect(bx - 2, by - 2, bw + 4, bh + 4);   // the ice over him, clearer as it thins
      c.fillStyle = 'rgba(255,255,255,.32)';             // two bands of light across it
      c.beginPath(); c.moveTo(bx, by + bh * 0.62); c.lineTo(bx + bw * 0.62, by); c.lineTo(bx + bw * 0.78, by); c.lineTo(bx, by + bh * 0.8); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(bx + bw * 0.2, base); c.lineTo(bx + bw, by + bh * 0.3); c.lineTo(bx + bw, by + bh * 0.36); c.lineTo(bx + bw * 0.28, base); c.closePath(); c.fill();
      R = thawRnd(5);                                    // bubbles caught in it
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1;
      for (i = 0; i < 16; i++) { c.beginPath(); c.arc(bx + R() * bw, by + R() * bh, 1 + R() * bw * 0.012, 0, 6.2832); c.stroke(); }
      /* the cracks: more with every step reached */
      var sets = Math.min(reached, ev.stages.length);
      for (var cs = 0; cs < sets; cs++) {
        R = thawRnd(101 + cs * 17);
        for (var cr = 0; cr < 2 + cs; cr++) {
          var side = Math.floor(R() * 4), t0 = 0.15 + R() * 0.7;
          var x = side === 0 ? bx + bw * t0 : side === 1 ? bx + bw : side === 2 ? bx + bw * t0 : bx;
          var y = side === 0 ? by : side === 1 ? by + bh * t0 : side === 2 ? base : by + bh * t0;
          var tx = cx + (R() - 0.5) * bw * 0.3, ty = by + bh * (0.35 + R() * 0.3), steps = 4 + Math.floor(R() * 3), P = [[x, y]];
          for (k = 1; k <= steps; k++) { var f = k / steps * (0.55 + cs * 0.12); P.push([x + (tx - x) * f + (R() - 0.5) * bw * 0.09, y + (ty - y) * f + (R() - 0.5) * bh * 0.07]); }
          for (var pass = 0; pass < 2; pass++) {
            c.strokeStyle = pass ? 'rgba(255,255,255,.95)' : 'rgba(30,80,140,.5)'; c.lineWidth = pass ? 1.4 : 2.4; c.lineJoin = 'miter';
            c.beginPath(); c.moveTo(P[0][0] + (pass ? 0 : 0.8), P[0][1] + (pass ? 0 : 0.8));
            for (k = 1; k < P.length; k++) c.lineTo(P[k][0] + (pass ? 0 : 0.8), P[k][1] + (pass ? 0 : 0.8));
            c.stroke();
            var mid = P[Math.floor(P.length / 2)];      // and a branch off it
            c.beginPath(); c.moveTo(mid[0], mid[1]); c.lineTo(mid[0] + (R() - 0.5) * bw * 0.22, mid[1] + (R() - 0.3) * bh * 0.16); c.stroke();
          }
        }
      }
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3; c.lineJoin = 'round'; block(); c.stroke();
      c.strokeStyle = 'rgba(60,120,180,.55)'; c.lineWidth = 1.2; block(); c.stroke();
      /* the drips, more as it thaws */
      R = thawRnd(61);
      var drops = 2 + Math.round(p * 9);
      for (i = 0; i < drops; i++) {
        var onSide = i % 3 === 0, dx = onSide ? (i % 2 ? bx + bw : bx) : bx + rad + R() * (bw - rad * 2), dy = onSide ? by + bh * (0.3 + R() * 0.5) : by + (R() < 0.5 ? 2 : 0);
        var dl = 4 + R() * bw * 0.05;
        if (!onSide) { dy = base - 2; dl *= 0.5; }
        c.fillStyle = 'rgba(160,214,246,.95)'; c.beginPath();
        c.moveTo(dx - 2.2, dy); c.quadraticCurveTo(dx - 2.6, dy + dl, dx, dy + dl + 2.6); c.quadraticCurveTo(dx + 2.6, dy + dl, dx + 2.2, dy); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(dx - 0.6, dy + dl * 0.7, 0.9, 0, 6.2832); c.fill();
      }
    } else {
      /* free: the ice in pieces round him, and he out of it, awake and glad */
      c.fillStyle = 'rgba(60,96,150,.22)'; c.beginPath(); c.ellipse(cx, base - 1, bw * 0.44, bw * 0.05, 0, 0, 6.2832); c.fill();   // his shade on the snow
      mammoth(true);
      R = thawRnd(83);
      for (i = 0; i < 9; i++) {                          // the pieces of the block
        var sd = i % 2 ? 1 : -1, px = cx + sd * bw * (0.36 + R() * 0.16), py = base - R() * bw * 0.04, ps = bw * (0.04 + R() * 0.05), pa = R() * 6.28;
        c.save(); c.translate(px, py); c.rotate(pa);
        c.beginPath(); c.moveTo(-ps, ps * 0.3); c.lineTo(-ps * 0.2, -ps * 0.8); c.lineTo(ps * 0.9, -ps * 0.2); c.lineTo(ps * 0.4, ps * 0.6); c.closePath();
        var sg = c.createLinearGradient(-ps, -ps, ps, ps); sg.addColorStop(0, '#e2f6ff'); sg.addColorStop(1, '#78b6e2');
        c.fillStyle = sg; c.fill(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.4; c.stroke();
        c.restore();
      }
      c.strokeStyle = 'rgba(255,240,180,.95)'; c.lineWidth = 1.6; c.lineCap = 'round';   // sparkles round him
      for (i = 0; i < 7; i++) {
        var ka = i / 7 * 6.2832, kx = cx + Math.cos(ka) * bw * 0.5, ky = by + bh * 0.4 + Math.sin(ka) * bh * 0.46, ks = 3 + (i % 3) * 2;
        c.beginPath(); c.moveTo(kx - ks, ky); c.lineTo(kx + ks, ky); c.moveTo(kx, ky - ks); c.lineTo(kx, ky + ks); c.stroke();
      }
    }
    /* little suns about it: one more for every step reached */
    if (SP) {
      var spots = [[-0.5, 0.06], [0.52, 0.2], [-0.56, 0.5], [0.56, 0.62], [0.02, -0.14]];
      for (i = 0; i < Math.min(spots.length, 1 + reached); i++) {
        var ss = Math.max(14, bw * (0.12 - i * 0.009));
        c.drawImage(SP, cx + spots[i][0] * bw - ss / 2, by + spots[i][1] * bh - ss / 2, ss, ss);
      }
    }
  }
  function buildEvent() {
    var ev = evPage(), S = eventState(save, ev), pk = evPick(ev);
    if (!S.seen) { S.seen = true; store(); }   // NEW goes once the page has been seen
    /* dressed as its own: the New Year's painting, or the Thaw's scene */
    var sc = $('screen-event');
    EVENTS.forEach(function (E) { sc.classList.toggle('ev-' + E.name, E === ev); });
    sc.classList.toggle('ev-feats', !!ev.feats);
    evArt = ev.name === 'thaw' ? ev : null;
    fitEvent(); setTimeout(fitEvent, 60);
    $('ev-title').textContent = t('ev.' + ev.name + '.name');
    if (ev.feats) { buildFeats(ev, S); return; }
    var freedAll = ev.stages[ev.stages.length - 1].skin && S.got.indexOf(ev.stages.length - 1) >= 0;
    $('ev-text').textContent = t('ev.' + ev.name + (freedAll ? '.done' : '.text'));
    $('ev-goal').textContent = t('ev.goal' + pk, { n: ev.goal }).replace(String(ev.goal), num(ev.goal));
    $('ev-left').textContent = evLeftText(ev);
    $('ev-count').textContent = t('ev.have' + pk, { n: num(Math.min(S.g, 99999)) }) + ' / ' + num(ev.goal);
    $('ev-fill').style.width = Math.min(100, S.g / ev.goal * 100) + '%';
    var ticks = $('ev-ticks'); ticks.textContent = '';
    ev.stages.forEach(function (st) {
      var k = document.createElement('i'); k.style.left = Math.min(100, st.n / ev.goal * 100) + '%';
      k.className = S.g >= st.n ? 'on' : ''; ticks.appendChild(k);
    });
    var list = $('ev-stages'); list.textContent = '';
    ev.stages.forEach(function (st, i) {
      var got = S.got.indexOf(i) >= 0, ready = !got && S.g >= st.n;
      var row = document.createElement('div');
      row.className = 'ev-stage st-' + (i % 4) + (got ? ' got' : ready ? ' ready' : '');
      var main = document.createElement('div'); main.className = 'ev-st-main';
      var n = document.createElement('span'); n.className = 'ev-st-n';
      n.textContent = t('ev.stage' + pk, { n: st.n }).replace(String(st.n), num(st.n));
      main.appendChild(n);
      main.appendChild(prizeOf(st));
      row.appendChild(main);
      if (ready) {
        var b = document.createElement('button');
        b.className = 'btn btn-sm btn-gold ev-claim'; b.setAttribute('data-claim', String(i));
        b.textContent = t('ev.claim'); row.appendChild(b);
      } else {
        var tg = document.createElement('span'); tg.className = 'ev-st-tag';
        tg.textContent = got ? '\u2713 ' + t('ev.claimed') : num(Math.min(S.g, st.n)) + ' / ' + num(st.n);
        row.appendChild(tg);
      }
      list.appendChild(row);
    });
    $('ev-play').classList.toggle('hidden', !eventOn(ev));
    evSwapRow(ev);
    /* A new player: Freeride is shut until the first Known Line is
       finished. The page says so, and its button rides that line; it used
       to drop him in the Known Lines list with no word why (the owner,
       19 Nov 2026). */
    var open = freeUnlocked(), first = t('course.' + COURSES[0].id + '.name'), play = $('ev-play');
    play.setAttribute('data-action', open ? 'play' : 'tut-first');
    play.textContent = open ? t('ev.play') : t('tut.done.go', { n: first });
    $('ev-lock').textContent = open ? '' : t('mode.free.locked', { n: first });
    if (evTimer) clearInterval(evTimer);
    evTimer = setInterval(function () { if (UX.currentScreen === 'event') $('ev-left').textContent = evLeftText(ev); }, 30000);
  }
  /* the page's own pile, once every prize is taken: what it is and a swap */
  function evSwapRow(ev) {
    var row = $('ev-swap'); if (!row) return;
    var n = eventSpare(save, ev);
    row.classList.toggle('hidden', !n);
    if (!n) return;
    $('ev-swap-text').textContent = t('swap.page', { what: swapWhat([{ ev: ev, n: n }]) });
    var b = $('ev-swap-btn'), f = n * SWAP_RATE;
    b.textContent = t('swap.page.btn', { n: f }).replace(String(f), num(f));
  }
  /* ANIME's page (events.js `feats`): five rows, each a feat with its
     picture, how far it is, and the frame it wins (moving, as on the big
     card), claimed with its button once done */
  function buildFeats(ev, S) {
    var all = S.got.length === ev.stages.length;
    $('ev-text').textContent = t('ev.' + ev.name + (all ? '.done' : '.text'));
    $('ev-goal').textContent = t('ev.feats.got', { n: S.got.length, m: ev.stages.length });
    $('ev-left').textContent = evLeftText(ev);
    $('ev-count').textContent = '';
    $('ev-fill').style.width = (S.got.length / ev.stages.length * 100) + '%';
    $('ev-ticks').textContent = '';
    var list = $('ev-stages'); list.textContent = '';
    ev.stages.forEach(function (st, i) {
      var have = stageHave(S, st), got = S.got.indexOf(i) >= 0, ready = !got && have >= st.n;
      var row = document.createElement('div');
      row.className = 'ev-stage ev-feat st-' + i + (got ? ' got' : ready ? ' ready' : '');
      /* the thing it counts, big, in a round badge of its own colour (the
         owner, 10 Dec 2026: on the white panel the snowball, the lantern and
         the fish arc could not be made out) */
      var bd = document.createElement('span'); bd.className = 'ev-feat-badge ev-feat-badge-' + st.q; bd.setAttribute('aria-hidden', 'true');
      var ic = document.createElement('canvas'); ic.className = 'ev-feat-ic';
      if (Game.drawHint && st.q !== 'perfect' && st.q !== 'day' && st.q !== 'gate') Game.drawHint(ic, st.q === 'lantern' ? 'lanternbig' : st.q, 40);
      else ic.className += ' ev-feat-' + st.q;
      bd.appendChild(ic); row.appendChild(bd);
      var main = document.createElement('div'); main.className = 'ev-st-main';
      var n = document.createElement('span'); n.className = 'ev-st-n';
      n.textContent = t('ev.feat.' + st.q, { n: st.n }).replace(String(st.n), num(st.n));
      main.appendChild(n);
      var bar = document.createElement('span'); bar.className = 'ev-feat-bar';
      var fill = document.createElement('i'); fill.style.width = Math.min(100, have / st.n * 100) + '%'; bar.appendChild(fill);
      main.appendChild(bar);
      main.appendChild(prizeOf(st));
      row.appendChild(main);
      if (ready) {
        var b = document.createElement('button');
        b.className = 'btn btn-sm btn-gold ev-claim'; b.setAttribute('data-claim', String(i));
        b.textContent = t('ev.claim'); row.appendChild(b);
      } else {
        var tg = document.createElement('span'); tg.className = 'ev-st-tag';
        tg.textContent = got ? '\u2713 ' + t('ev.claimed') : num(Math.min(have, st.n)) + ' / ' + num(st.n);
        row.appendChild(tg);
      }
      list.appendChild(row);
    });
    $('ev-play').classList.toggle('hidden', !eventOn(ev));
    evSwapRow(ev);
    var open = freeUnlocked(), first = t('course.' + COURSES[0].id + '.name'), play = $('ev-play');
    play.setAttribute('data-action', open ? 'play' : 'tut-first');
    play.textContent = open ? t('ev.play') : t('tut.done.go', { n: first });
    $('ev-lock').textContent = open ? '' : t('mode.free.locked', { n: first });
    if (evTimer) clearInterval(evTimer);
    evTimer = setInterval(function () { if (UX.currentScreen === 'event') $('ev-left').textContent = evLeftText(ev); }, 30000);
  }
  $('ev-stages').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-claim]') : null;
    if (!b) return;
    var ev = evPage(), i = parseInt(b.getAttribute('data-claim'), 10), st = ev.stages[i], S = eventState(save, ev);
    if (!st || stageHave(S, st) < st.n || S.got.indexOf(i) >= 0) return;
    S.got.push(i);
    if (st.fish) save.fish += st.fish;
    if (st.gold) save.gold += st.gold;
    /* the frame is put on at once: it is what the whole event was for */
    if (st.frame && save.prof.own.indexOf(st.frame) < 0) { save.prof.own.push(st.frame); save.prof.frame = st.frame; }
    /* and the creature too, out of the ice: worn at once, and his story
       told straight after (it begins with him frozen) */
    var freed = st.skin && SKIN_BY_ID[st.skin] ? st.skin : null;
    if (freed) {
      if (!owns(freed)) save.owned.push(freed);
      save.equipped = freed; applyLook(); achCheck(save);
      if (Sfx.boom) Sfx.boom();
    }
    Sfx.gold(); buzz(freed ? [60, 40, 120] : 28);
    var r = b.getBoundingClientRect();
    screenBurst(st.gold && !st.fish ? 'gold' : 'best', r.left + r.width / 2, r.top + r.height / 2);
    store();
    buildEvent();
    refreshModes();
    /* a frame that moves (ANIME): the player's own card comes up with it on,
       so its entrance is seen at once */
    var FA = st.frame ? FRAMES[idxOf(FRAMES, st.frame)] : null;
    if (FA && FA.anim) setTimeout(function () {
      if (UX.currentScreen !== 'event') return;
      var box = $('sheet-prof-card'); box.textContent = '';
      box.appendChild(profileCard(myCard(), { best: save.best, size: 118, hero: true, mine: true }));
      $('sheet-prof-note').textContent = '';
      $('sheet-prof').classList.remove('hidden');
    }, 650);
    if (freed && comicFor(freed) && !save.comicSeen[freed])
      setTimeout(function () { if (UX.currentScreen === 'event') openComic(freed, function () { show('event'); }); }, 1400);
  });
  return {
    buildEgg: buildEgg,
    buildEvent: buildEvent,
    evLeftText: evLeftText,
    evPick: evPick,
    evRunCount: evRunCount,
    hatchEgg: hatchEgg,
    get evOpen() { return evOpen; }, set evOpen(v) { evOpen = v; },
    get evTimer() { return evTimer; }, set evTimer(v) { evTimer = v; },
    get rideKoi() { return rideKoi; }, set rideKoi(v) { rideKoi = v; }
  };
}
