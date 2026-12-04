/* ===========================================================
   playable.js — Ice Dasher's playable ad (Google Ads App campaigns)
   -----------------------------------------------------------
   The real hill (js/game.js), ridden for RIDE_MS: it waits for the first
   tap with a hand and one line, then the player slides and catches fish
   with the clock running at the top and a small Install button in the
   corner. A crash or the clock's end brings the end card: the logo, the
   fish caught, a few of the creatures, Install, and Try again.
   Nothing is kept (Google allows no localStorage) and nothing is fetched;
   the store is reached only through the network's own exit, on a tap.
   =========================================================== */
(function () {
  var RIDE_MS = 25000;
  var CREW = ['husky', 'bear', 'snowcap', 'monkey', 'orca'];
  /* Google's build (build.js) sets PA_NET = 'google' and leaves the store's
     addresses out: there the network's ExitApi is the only way out. */
  var NET = typeof PA_NET === 'string' ? PA_NET : 'dev';
  var STORE = '';
  /*STORE{*/
  STORE = /iPhone|iPad|iPod/.test(navigator.userAgent || '') ? 'https://apps.apple.com/app/id6830137061'
        : 'https://play.google.com/store/apps/details?id=com.veetalea.icedash';
  /*}STORE*/

  /* the words, in the game's six languages; the phone's language picks */
  var WORDS = {
    en: { hint: '<b>Tap anywhere</b> to turn. Catch the fish, miss the trees!',
          get: 'Install', play: 'Play free', again: 'Try again',
          crash: 'Ouch! So close.', done: 'Great ride!',
          fish: { one: '{n} fish caught', other: '{n} fish caught' },
          sub: '25 snow creatures, an endless mountain, no internet needed' },
    ro: { hint: '<b>Atinge oriunde</b> ca să cotești. Prinde peștii, ferește-te de copaci!',
          get: 'Instalează', play: 'Joacă gratis', again: 'Încă o dată',
          crash: 'Au! Ai fost aproape.', done: 'Ce coborâre!',
          fish: { one: 'Ai prins {n} pește', few: 'Ai prins {n} pești', other: 'Ai prins {n} de pești' },
          sub: '25 de creaturi, un munte fără sfârșit, merge fără internet' },
    ru: { hint: '<b>Коснись где угодно</b>, чтобы повернуть. Лови рыбу, объезжай деревья!',
          get: 'Установить', play: 'Играть бесплатно', again: 'Ещё раз',
          crash: 'Ой! Почти получилось.', done: 'Отличный заезд!',
          fish: { one: 'Поймана {n} рыба', few: 'Поймано {n} рыбы', other: 'Поймано {n} рыб' },
          sub: '25 снежных существ, бесконечная гора, без интернета' },
    es: { hint: '<b>Toca en cualquier sitio</b> para girar. ¡Atrapa los peces y esquiva los árboles!',
          get: 'Instalar', play: 'Jugar gratis', again: 'Otra vez',
          crash: '¡Ay! Casi.', done: '¡Gran bajada!',
          fish: { one: '{n} pez atrapado', other: '{n} peces atrapados' },
          sub: '25 criaturas de la nieve, una montaña sin fin, sin internet' },
    pt: { hint: '<b>Toque em qualquer lugar</b> para virar. Pegue os peixes, desvie das árvores!',
          get: 'Instalar', play: 'Jogar grátis', again: 'De novo',
          crash: 'Ai! Foi quase.', done: 'Que descida!',
          fish: { one: '{n} peixe pego', other: '{n} peixes pegos' },
          sub: '25 criaturas da neve, uma montanha sem fim, sem internet' },
    de: { hint: '<b>Tippe irgendwohin</b>, um zu wenden. Fang die Fische, weich den Bäumen aus!',
          get: 'Installieren', play: 'Gratis spielen', again: 'Noch mal',
          crash: 'Autsch! Knapp daneben.', done: 'Tolle Abfahrt!',
          fish: { one: '{n} Fisch gefangen', other: '{n} Fische gefangen' },
          sub: '25 Schneetiere, ein endloser Berg, ohne Internet' }
  };
  var LANG = (function () {
    var want = [].concat(navigator.languages || [], navigator.language || []);
    for (var i = 0; i < want.length; i++) {
      var id = String(want[i]).toLowerCase().slice(0, 2);
      if (WORDS[id]) return id;
    }
    return 'en';
  })();
  /* a ?lang= on the page wins, for the pictures and the checks */
  var qs = /[?&]lang=([a-z]{2})/.exec(location.search || '');
  if (qs && WORDS[qs[1]]) LANG = qs[1];
  var Wd = WORDS[LANG];
  function plural(n) {
    var f = Wd.fish, k = 'other';
    if (LANG === 'ru') {
      var m10 = n % 10, m100 = n % 100;
      k = m10 === 1 && m100 !== 11 ? 'one' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'few' : 'other';
    } else if (LANG === 'ro') {
      k = n === 1 ? 'one' : (n === 0 || (n % 100 >= 1 && n % 100 <= 19)) ? 'few' : 'other';
    } else k = n === 1 ? 'one' : 'other';
    return (f[k] || f.other).replace('{n}', n);
  }
  /* the canvas's own words (the counters, a stretch's name) in the same language */
  if (typeof setLang === 'function') setLang(LANG);

  function $(id) { return document.getElementById(id); }
  document.documentElement.lang = LANG;

  /* the hand: our own drawing (the owner's manner, 4 Dec 2026: an outline
     icon with the forefinger up, the other three folded with round tops,
     the thumb, a cuff, and two waves over the fingertip), in the game's
     colours: white, the deep navy line, ice blue, and the green of Install.
     Inline, so the waves can come with each press. */
  /* One line width for all of it (3: the owner asked first for one width,
     then for a thinner one), the straight lines on half units, so at one,
     two or three screen pixels to a CSS pixel their edges fall on whole
     pixels. The thumb stands out to the left, its own round tip (the
     owner: it was hidden in the palm). The cuff sits under the middle of
     the wrist, a little left of the palm's own middle (the owner). */
  var HAND = '<svg viewBox="-2 -4 64 84" aria-hidden="true">' +
    '<g fill="none" stroke="#1ea27c" stroke-width="3" stroke-linecap="round" class="pa-wave">' +
    '<path d="M13.84 10 A10 10 0 0 1 31.16 10"></path><path d="M8.64 7 A16 16 0 0 1 36.36 7"></path></g>' +
    '<g stroke="#163a6b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' +
    '<rect x="19.5" y="68.5" width="30" height="8" rx="3" fill="#bfe3f7"></rect>' +
    '<path fill="#fff" d="M16.5 44.3 V15 a6 6 0 0 1 12 0 V30 a5 5 0 0 1 10 0 V33 a5 5 0 0 1 10 0' +
    ' V37 a4 4 0 0 1 8 0 V54 C56.5 61 51 65.5 47.5 68.5 H22 C17.5 64.5 13 59 11.5 53.9' +
    ' L3.7 44.75 A5 5 0 0 1 11.3 38.25 L16.5 44.3 z"></path>' +
    '<path fill="none" d="M28.5 30 V47 M38.5 33 V47 M48.5 37 V47"></path>' +
    '</g></svg>';
  document.querySelector('.pa-hand').innerHTML = HAND;

  $('pa-hint-text').innerHTML = Wd.hint;
  $('pa-get-mini').textContent = Wd.get;
  $('pa-get').textContent = Wd.play;
  $('pa-again').textContent = Wd.again;
  $('pa-end-sub').textContent = Wd.sub;

  /* the store, the network's own way */
  function install() {
    try { if (window.Sfx && Sfx.click) Sfx.click(); } catch (e) {}
    if (window.ExitApi && ExitApi.exit) { ExitApi.exit(); return; }
    if (NET === 'google' || !STORE) return;
    if (window.mraid && mraid.open) { mraid.open(STORE); return; }
    if (window.FbPlayableAd && FbPlayableAd.onCTAClick) { FbPlayableAd.onCTAClick(); return; }
    window.open(STORE, '_blank');
  }
  $('pa-get-mini').addEventListener('click', install);
  $('pa-get').addEventListener('click', install);

  var state = 'wait', t0 = 0, raf = null, lastFish = 0;
  function onOver(res) { end(false, res); }
  function begin() {
    state = 'wait';
    $('pa-end').classList.add('hidden');
    $('pa-top').classList.add('hidden');
    $('pa-get-mini').classList.add('hidden');
    Game.start(0, { hud: function () {}, over: onOver, lesson: function () {} }, 'snowcap', null, 0, {});
    var W = Game.debug();
    if (W) { W.hold = true; W.zoneT = 0; }   // the hill waits for the first tap; no stretch's name over the hand
    $('pa-hint').classList.remove('hidden');
  }
  function go() {
    state = 'ride'; t0 = performance.now();
    $('pa-hint').classList.add('hidden');
    $('pa-top').classList.remove('hidden');
    $('pa-get-mini').classList.remove('hidden');
    tick();
  }
  function tick() {
    if (state !== 'ride') return;
    var k = Math.min(1, (performance.now() - t0) / RIDE_MS);
    $('pa-time-fill').style.transform = 'scaleX(' + (1 - k).toFixed(4) + ')';
    var W = Game.debug();
    if (W) lastFish = W.coins | 0;
    if (k >= 1) { end(true); return; }
    raf = requestAnimationFrame(tick);
  }
  function end(timeUp, res) {
    if (state === 'end') return;
    state = 'end';
    if (raf) cancelAnimationFrame(raf);
    var W = Game.debug();
    /* the fish the counter at the top shows (an early catch pays two) */
    var fish = (res && res.coins != null) ? res.coins : (W ? W.coins | 0 : lastFish);
    if (timeUp) Game.pause();
    $('pa-top').classList.add('hidden');
    $('pa-get-mini').classList.add('hidden');
    $('pa-hint').classList.add('hidden');
    $('pa-end-head').textContent = timeUp ? Wd.done : Wd.crash;
    $('pa-end-fish').textContent = fish > 0 ? plural(fish) : '';
    $('pa-end-fish').classList.toggle('hidden', !(fish > 0));
    $('pa-end').classList.remove('hidden');
  }
  $('pa-again').addEventListener('click', function (e) {
    e.stopPropagation();
    try { if (window.Sfx && Sfx.click) Sfx.click(); } catch (er) {}
    Game.stop(); begin();
  });

  /* the creatures on the end card, drawn by the game itself */
  var crew = $('pa-crew');
  CREW.forEach(function (id) {
    var cv = document.createElement('canvas');
    crew.appendChild(cv);
    try { drawPortrait(cv, 56, id); } catch (e) {}
  });

  /* every finger that lands steers; the first one lets the hill go and
     the sound start (no sound before a tap: Google's rule) */
  var lastTap = -1e9;
  window.addEventListener('pointerdown', function (e) {
    if (e.target && e.target.closest && e.target.closest('button')) return;
    if (state === 'end') return;
    var now = e.timeStamp || Date.now();
    if (now - lastTap < 45) return;
    lastTap = now;
    try { if (window.Sfx && Sfx.unlock) Sfx.unlock(); } catch (er) {}
    Game.tap();
    if (state === 'wait') go();
  });
  window.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* for the pictures and the checks */
  window.__pa = { state: function () { return state; }, end: end, go: go, lang: LANG, net: NET };
  begin();
})();
