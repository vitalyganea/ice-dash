/* ===========================================================
   stall.js — what makes the iPhone stop for 0.4 s (stall.html)
   -----------------------------------------------------------
   The owner (14 Dec 2026): "tii minte problema la ios cu webview? ca
   odata la un timp apar freez-uri?". test.html found them on 24 Nov
   (SYSTEMS 207): 0.4-0.5 s about every 150 s, the same moments every run,
   the time outside the page's script; not the pictures, the canvases, the
   gradients or a reserve of memory. Five short tests, each changing one
   thing, all six minutes (the stops came about every 150 s), every frame over 100 ms listed on the screen:
     blank   no game at all: a square moving on a plain canvas. Stops here
             too, and it is the phone's own, nothing the game can mend.
     game    a real run, every tree, rock, fish and bonus, steered through
             each opening by a bot. It cannot crash (kept invulnerable), so
             the six minutes are one run, getting faster as a real one does.
             (It was the hill behind the menu at first, which clears
             everything but the scenery and holds the speed down: the owner,
             14 Dec 2026, "special le-ai facut fara obstacole?")
     nodraw  the same run worked out but nothing drawn: stops gone, the
             drawing; stops still there, the script engine.
     fps30   the run on every second frame: Safari gets time to itself
             between frames, which its own housekeeping may want.
     lowres  the run at low sharpness: a third of the pixels.
     nohud   test 3 without the score and the words at the top as well. On
             the owner's iPhone (14 Dec 2026) the menu hill had no stops
             drawn or not, the real run had them drawn (2:46, 5:11) and not
             drawn (2:48, 5:22); the menu hill draws no score (drawHud stops
             on the demo), the run draws its text every frame.
   Graphics fixed (not Auto), so the game does not change its own level
   while it is being measured. No sound, no save, nothing sent.
   =========================================================== */
(function () {
  'use strict';
  var MIN = 6, LIMIT = MIN * 60 * 1000, STALL = 100;
  var NODRAW = { chute: 1, ground: 1, ember: 1, neon: 1, trail: 1, objects: 1, sight: 1, streaks: 1, aurora: 1, veils: 1,
                 penguin: 1, gates: 1, close: 1, perfect: 1, chill: 1, vignette: 1, bridges: 1, avalanche: 1 };
  var WHAT = { blank: '1. Pagina goală', game: '2. O cursă adevărată', nodraw: '3. Jocul fără desen',
               fps30: '4. Jocul la 30 de cadre', lowres: '5. Jocul la rezoluție mică', nohud: '6. Fără desen și fără scor' };
  var $ = function (id) { return document.getElementById(id); };
  try { Sfx.sound(false); if (Sfx.music) Sfx.music(false); } catch (e) {}

  var t0 = 0, last = 0, stalls = [], frames = 0, mode = '', over = false;
  /* every frame the browser shows, timed by its own stamp */
  var realRAF = window.requestAnimationFrame.bind(window);
  function tick(t) {
    if (over) return;
    if (!t0) { t0 = last = t; return; }
    if (t <= last) return;                            // more than one callback a frame: timed once
    var dt = t - last; last = t; frames++;
    if (dt > STALL && dt < 5000) {
      stalls.push([Math.round((t - t0) / 1000), Math.round(dt)]);
      var li = document.createElement('li');
      li.textContent = 'la ' + clock(t - t0) + ' — ' + Math.round(dt) + ' ms';
      $('st-list').appendChild(li);
    }
    $('st-time').textContent = clock(t - t0) + ' / ' + MIN + ':00';
    $('st-count').textContent = 'Blocaje peste ' + STALL + ' ms: ' + stalls.length + '   ·   cadre: ' + frames;
    if (t - t0 >= LIMIT) end();
  }
  function clock(ms) { var s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function end() {
    over = true;
    try { Game.stop(); } catch (e) {}
    var big = stalls.filter(function (s) { return s[1] >= 250; });
    $('st-time').textContent = 'Gata';
    $('st-count').textContent = 'Blocaje peste ' + STALL + ' ms: ' + stalls.length + ', din care peste 250 ms: ' + big.length +
      '   ·   cadre: ' + frames + '   ·   ' + navigator.userAgent.replace(/^.*?\(([^)]*)\).*$/, '$1');
  }

  /* the game's frames go through here, timed; at 30 a second only every
     second one is run (the game steps by the time that has passed) */
  var every = 1, n = 0;
  window.requestAnimationFrame = function (cb) {
    return realRAF(function (t) {
      tick(t);
      if (over) return;
      if (++n % every) { window.requestAnimationFrame(cb); return; }
      cb(t);
      if (riding) drive();
    });
  };

  /* the bot (js/bench.js's, at its exact setting): taps when the other way
     reaches the next opening sooner; kept invulnerable, revived if not */
  var riding = false, K = null, coolUntil = 0;
  function miss(W, dir, fr, target) {
    var x = W.px, v = W.vx, tr = Game._turnRate();
    for (var k = 0; k < fr; k++) { v += (dir * K.DRIFT * W.speed - v) * tr; x += v; }
    return Math.abs(x - target);
  }
  function nextRow(W) { for (var i = 0; i < W.rows.length; i++) if (W.rows[i].d > W.dist + 30) return W.rows[i]; return null; }
  function drive() {
    var W = Game.debug(); if (!W) return;
    W.invuln = 1e6; W.grace = 1e6;
    if (W.state !== 'run') { W.lives = 9; Game.revive(); return; }
    if (W.hold) { Game.tap(); return; }
    if (W.t < coolUntil) return;
    var row = nextRow(W); if (!row) return;
    var x = Game._chuteAt(row.d) + row.gap;
    var fr = Math.max(1, Math.min(160, Math.round((row.d - W.dist) / Math.max(0.5, W.speed))));
    if (miss(W, -W.dir, fr, x) < miss(W, W.dir, fr, x) - 6) { Game.tap(); coolUntil = W.t + 8; }
  }

  function blank() {
    var cv = $('blank'); cv.classList.remove('hidden'); $('stage').classList.add('hidden');
    var k = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(innerWidth * k); cv.height = Math.round(innerHeight * k);
    var c = cv.getContext('2d');
    (function f(t) {
      if (over) return;
      c.fillStyle = '#dff1ff'; c.fillRect(0, 0, cv.width, cv.height);
      var x = (Math.sin(t / 700) * 0.4 + 0.5) * cv.width, y = cv.height * 0.6;
      c.fillStyle = '#2a6db5'; c.fillRect(x - 40 * k, y - 40 * k, 80 * k, 80 * k);
      window.requestAnimationFrame(f);
    })(0);
  }
  function hill() {
    if (mode === 'fps30') every = 2;
    Game.quality(mode === 'lowres' ? { res: 2, fx: 0 } : { res: 0, fx: 0 });
    if (mode === 'nodraw' && Game._skip) Game._skip(NODRAW);
    if (mode === 'nohud' && Game._skip) Game._skip(Object.assign({ hud: 1 }, NODRAW));
    Game.start(0, { hud: function () {}, over: function () {} }, 'snowcap', null, 0);
    K = Game._consts();
    riding = true;
  }
  document.getElementById('st-pick').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-m]') : null;
    if (!b) return;
    mode = b.getAttribute('data-m');
    $('st-pick').classList.add('hidden'); $('st-run').classList.remove('hidden');
    $('st-what').textContent = WHAT[mode];
    if (mode === 'blank') blank(); else hill();
    /* the clock starts with the first frame shown */
    (function first(t) { if (!t0) window.requestAnimationFrame(first); })(0);
  });
})();
