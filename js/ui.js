/* ===========================================================
   ui.js — menus, best score, Playables lifecycle
   =========================================================== */
(function () {
  'use strict';

  var SAVE_KEY = 'icedash-save-v1';
  /* The game used to be called Pine Rush. Anyone who played it then still
     has their fish under the old key, so read it once if the new one is
     empty. */
  var OLD_KEYS = ['pinerush-save-v1'];

  /* -------------------------- saving ------------------------- */
  /* Declared above adopt(), which clamps a loaded save against the cap. */
  var LIFE_PRICE = 250, LIFE_CAP = 5;
  var AD_DOUBLES = 10;                 // a day's runs whose fish an ad can double (doublesLeft)
  /* the timed pickups the Market upgrades (1.3.4), their seconds at level 0,
     and what each next level costs in golden fish */
  var UPGRADES = [{ id: 'rush', base: 6 }, { id: 'chill', base: 3 }, { id: 'twin', base: 8 },
                  { id: 'call', base: 5 }, { id: 'clock', base: 3 }];
  /* 1.3.5 (the owner, 22 Nov 2026: a player of one week bought every
     upgrade and had golden fish left over): 260 golden fish for one upgrade
     to the top, 1300 for all five, where it was 55 and 275. With a third
     fewer golden fish on the hill, about 45 an hour, that is some four weeks
     at an hour a day (test/economy.js). The first level stays cheap. Levels
     already bought are kept. */
  var UP_MAX = 10, UP_COST = [3, 6, 10, 14, 19, 25, 32, 40, 50, 61];
  /* What comes out of a frozen find, by weight. Fish most of the time; the
     spare life is the thing worth chasing, and it is rare enough that it
     never becomes the way you stock up — the market is. */
  var FIND_PRIZES = [
    { w: 32, kind: 'fish', n: 50 },
    { w: 25, kind: 'fish', n: 100 },
    { w: 16, kind: 'fish', n: 200 },
    { w: 13, kind: 'gold', n: 1 },
    { w: 9,  kind: 'life', n: 1 },
    { w: 5,  kind: 'gold', n: 3 }
  ];
  /* and a medallion's part (16 Dec 2026): about one find in eighteen, some
     0.7 an hour for a casual rider; always, a medallion made or six parts
     had, kept for the next medallion (the owner, 17 Dec 2026: "sa poti
     stranga mai departe parti de medalion chiar daca deja ai unul strans
     sau ai deja 6 parti ... la next medalion adaugat") */
  var FIND_PART = { w: 6, kind: 'part', n: 1 };

  function medFresh() { return typeof medalFresh === 'function' ? medalFresh() : { parts: 0, own: {} }; }
  function defaults() {
    return { best: 0, boardBest: 0, cardSent: 0, runs: 0, sfx: true, music: true,
             fish: 0, gold: 0, owned: ['snowcap'], equipped: 'snowcap', up: {},
             lang: detectLang(),
             /* Trophy progress is kept as running totals rather than being
                worked out from history, so a goal can show how far along you
                are at any moment and not only when it ticks over. */
             ach: [], claimed: [], totFish: 0, totGold: 0, totGates: 0, totJumps: 0, totTaps: 0,
             since: 0,      // when he first played (ms), for a years-played badge to come
             totSaves: 0, bestDist: 0, bestRunFish: 0,
             /* spare lives bought at the market, and unopened finds */
             lives: 0, finds: 0, totRevives: 0,
             totFinds: 0, totRushes: 0, totSmashed: 0, totForks: 0,
             /* the 1.3.5 trophies: one run's best clean stretches (metres),
                golden fish and catches in a row, and the spans crossed */
             bestDry: 0, bestClean: 0, bestNoSnow: 0, bestRunGold: 0, bestCombo: 0, totSpans: 0,
             /* stars earned per marked run, by id */
             courses: {},
             /* the first-run tutorial has been finished or skipped */
             tutDone: false,
             /* Time Rush keeps its own best, in metres, and the clocks taken */
             bestRush: 0, totClocks: 0,
             /* Avalanche: its own best in metres, and the rings that held it back */
             bestAv: 0, totAvRings: 0,
             /* the Daily Line: today's stars, and the run of days finished */
             daily: { key: '', stars: 0 }, dailyLast: '', dailyStreak: 0,
             dailyBest: 0, dailyDays: 0,
             /* today's three tasks and which are done */
             tasks: { key: '', done: [] },
             /* a short buzz on a phone for the big moments */
             vibrate: true,
             /* the pause button on the left in a run (Settings, 17 Dec 2026) */
             pauseLeft: false,
             /* Graphics, as chosen in Settings: effects and sharpness, each
                'auto' (left to the device) or 0 high, 1 medium, 2 low;
                until then the platform's default (gfxDefault) */
             gfx: gfxDefault(),
             /* What the badges have already shown: the creatures seen on the
                shelf while affordable, and the day More modes was last opened.
                A badge says something new, and looking at it puts it out. */
             marketSeen: [], modesSeen: '',
             /* per creature: running totals and how many of its three
                stories are open (album.js) */
             album: {},
             /* the creatures whose comic has been read through (or skipped) */
             comicSeen: {},
             /* each creature's own skin: the ones bought, and which
                creatures are in theirs: { own: [ids], on: { creature: id } } */
             alts: { own: [], on: {} },
             /* the profile card: frames bought, and the frame and title on it */
             prof: { own: ['ice'], frame: 'ice', title: 'rookie', medals: [] },
             /* events (events.js): { id: { g: gifts gathered, got: [steps claimed] } } */
             ev: {},
             /* when the free gift beside the Market was last opened (ms; 0
                never): it comes back GIFT_EVERY later (1.3.3) */
             gift: 0,
             /* the run's fish doubled for an ad, today: { key: dayKey, n } */
             adDbl: { key: '', n: 0 },
             /* medallions (medals.js, 16 Dec 2026): parts in hand, and each
                one made with the creature it is on ('' on no one) */
             med: medFresh() };
  }
  /* Switches a platform's adapter may set before the game loads (only
     crazygames.js does). Unset, everything behaves as it always has. */
  var PLAT = window.ICEDASH_PLATFORM || {};
  var save = defaults();
  var canSave = false;

  /* the earliest believable first-play time: before the game was out */
  var SINCE_MIN = Date.UTC(2026, 8, 1);
  function adopt(raw) {
    if (!raw) return;
    try {
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return;
      save.best  = Math.max(0, parseInt(o.best, 10) || 0);
      /* the highest score the board has taken; a save from before it was
         kept had sent its best with every save, so that is taken */
      save.boardBest = o.boardBest === undefined ? save.best : Math.max(0, parseInt(o.boardBest, 10) || 0);
      save.cardSent = Math.max(0, parseInt(o.cardSent, 10) || 0);   // the card the cards board last took (1.3.1)
      save.runs  = Math.max(0, parseInt(o.runs, 10) || 0);
      save.sfx   = o.sfx !== false;
      save.music = o.music !== false;
      save.vibrate = o.vibrate !== false;
      save.pauseLeft = o.pauseLeft === true;
      save.gfx = o.gfx && typeof o.gfx === 'object' ? { fx: gfxLvl(o.gfx.fx, true), res: gfxLvl(o.gfx.res) } : gfxDefault();
      save.fish  = Math.max(0, parseInt(o.fish, 10) || 0);
      save.gold  = Math.max(0, parseInt(o.gold, 10) || 0);
      /* Only ids this build actually knows about survive the load, so a save
         written by a later version cannot equip a skin that is not here. */
      save.owned = ['snowcap'];
      if (Object.prototype.toString.call(o.owned) === '[object Array]')
        for (var i = 0; i < o.owned.length; i++)
          if (SKIN_BY_ID[o.owned[i]] && save.owned.indexOf(o.owned[i]) < 0)
            save.owned.push(o.owned[i]);
      save.equipped = (SKIN_BY_ID[o.equipped] && save.owned.indexOf(o.equipped) >= 0)
                    ? o.equipped : 'snowcap';
      if (o.lang) save.lang = o.lang;                // unknown ids fall back inside setLang
      ['totFish','totGold','totGates','totJumps','totTaps','totSaves','bestDist','bestRunFish',
       'totRevives','totFinds','totRushes','totSmashed','totForks','bestRush','totClocks','bestAv','totAvRings',
       'dailyStreak','dailyBest','dailyDays',
       'bestDry','bestClean','bestNoSnow','bestRunGold','bestCombo','totSpans']
        .forEach(function (k) { save[k] = Math.max(0, parseInt(o[k], 10) || 0); });
      /* Both are capped on load as well as on purchase: a hand-edited save
         should not be able to hand out a hundred lives. */
      save.lives = Math.max(0, Math.min(LIFE_CAP, parseInt(o.lives, 10) || 0));
      /* the Market's upgrades (1.3.4): a level 0-10 for each timed pickup */
      save.up = {};
      UPGRADES.forEach(function (U) {
        var lv = o.up && typeof o.up === 'object' ? parseInt(o.up[U.id], 10) || 0 : 0;
        if (lv > 0) save.up[U.id] = Math.min(UP_MAX, lv);
      });
      /* every creature's level, 1-10 (1.3.14): only those past 1 are kept */
      save.lv = {};
      if (o.lv && typeof o.lv === 'object') SKINS.forEach(function (S) {
        var n = parseInt(o.lv[S.id], 10) || 0;
        if (n > 1) save.lv[S.id] = Math.min(LV_MAX, n);
      });
      save.tutDone = o.tutDone === true;
      save.dailyLast = typeof o.dailyLast === 'string' ? o.dailyLast : '';
      save.marketSeen = Object.prototype.toString.call(o.marketSeen) === '[object Array]'
                      ? o.marketSeen.filter(function (id) { return !!SKIN_BY_ID[id]; }) : [];
      save.modesSeen = typeof o.modesSeen === 'string' ? o.modesSeen : '';
      save.comicSeen = {};
      if (o.comicSeen && typeof o.comicSeen === 'object')
        for (var cid2 in o.comicSeen) if (SKIN_BY_ID[cid2] && o.comicSeen[cid2]) save.comicSeen[cid2] = true;
      save.album = {};
      if (o.album && typeof o.album === 'object')
        for (var aid in o.album) {
          if (!SKIN_BY_ID[aid] || !o.album[aid] || typeof o.album[aid] !== 'object') continue;
          var src = o.album[aid], dst = albumOf(save, aid);
          for (var ak in dst) dst[ak] = Math.max(0, parseInt(src[ak], 10) || 0);
          dst.got = Math.min(3, dst.got);
        }
      save.tasks = (o.tasks && typeof o.tasks.key === 'string' && o.tasks.done && o.tasks.done.length !== undefined)
                 ? { key: o.tasks.key, done: o.tasks.done.filter(function (x) { return typeof x === 'string'; }).slice(0, 3) }
                 : { key: '', done: [] };
      save.daily = (o.daily && typeof o.daily.key === 'string')
                 ? { key: o.daily.key, stars: Math.max(0, Math.min(3, parseInt(o.daily.stars, 10) || 0)) }
                 : { key: '', stars: 0 };
      save.finds = Math.max(0, Math.min(99, parseInt(o.finds, 10) || 0));
      save.med = typeof medalAdopt === 'function'
               ? medalAdopt(o.med, function (id) { return !!SKIN_BY_ID[id]; }) : medFresh();
      /* a time ahead of the clock (the clock put back) counts from now */
      save.gift = Math.min(Date.now(), Math.max(0, parseInt(o.gift, 10) || 0));
      /* when he first played (the owner, 11 Dec 2026: "sa salvam cand a intrat
         prima data jucatorul in joaca ca sa facem badge cati ani are jucati");
         only a moment between the game's first days and now is believed */
      var since = parseInt(o.since, 10) || 0;
      save.since = since >= SINCE_MIN && since <= Date.now() ? since : 0;
      /* when a transfer code last brought this save to a phone (1.3.15):
         the newest such save wins over the cloud's, see cloudTake */
      var xf = parseInt(o.xfer, 10) || 0;
      save.xfer = xf >= SINCE_MIN && xf <= Date.now() ? xf : 0;
      save.adDbl = (o.adDbl && typeof o.adDbl.key === 'string')
                 ? { key: o.adDbl.key, n: Math.max(0, Math.min(AD_DOUBLES, parseInt(o.adDbl.n, 10) || 0)) }
                 : { key: '', n: 0 };
      save.courses = {};
      if (o.courses && typeof o.courses === 'object')
        for (var cid in o.courses)
          if (courseById(cid))
            save.courses[cid] = Math.max(0, Math.min(3, parseInt(o.courses[cid], 10) || 0));
      /* skins and the profile (1.3.0): only ids this build knows */
      save.alts = { own: [], on: {} };
      if (o.alts && typeof o.alts === 'object') {
        if (Object.prototype.toString.call(o.alts.own) === '[object Array]')
          o.alts.own.forEach(function (id) { if (ALT_BY_ID[id] && save.alts.own.indexOf(id) < 0) save.alts.own.push(id); });
        if (o.alts.on && typeof o.alts.on === 'object')
          for (var ak2 in o.alts.on) {
            var aid2 = o.alts.on[ak2];
            if (SKIN_BY_ID[ak2] && ALT_BY_ID[aid2] && ALT_BY_ID[aid2].of === ak2 && save.alts.own.indexOf(aid2) >= 0) save.alts.on[ak2] = aid2;
          }
      }
      /* the events: a count and the steps claimed, for events this build knows */
      /* the dragon's egg (1.3.4) */
      var eg = o.egg && typeof o.egg === 'object' ? o.egg : {};
      save.egg = { day: typeof eg.day === 'string' ? eg.day : '', today: Math.max(0, Math.min(DRAGON.perDay, parseInt(eg.today, 10) || 0)),
                   fed: Math.max(0, Math.min(10, parseInt(eg.fed, 10) || 0)), hatched: eg.hatched === true };
      save.boardName = typeof o.boardName === 'string' ? o.boardName.slice(0, 24) : '';
      save.ev = {};
      if (o.ev && typeof o.ev === 'object' && typeof eventById === 'function')
        for (var evid in o.ev) {
          var EVk = eventById(evid), eo = o.ev[evid], egot = [];
          if (!EVk || !eo || typeof eo !== 'object') continue;
          if (Object.prototype.toString.call(eo.got) === '[object Array]')
            eo.got.forEach(function (i) { i = parseInt(i, 10); if (i >= 0 && i < EVk.stages.length && egot.indexOf(i) < 0) egot.push(i); });
          save.ev[evid] = { g: Math.max(0, parseInt(eo.g, 10) || 0), got: egot, seen: !!eo.seen };
          if (parseInt(eo.spare, 10) > 0) save.ev[evid].spare = parseInt(eo.spare, 10);   // the pile to swap
          /* ANIME's five counts and the days ridden (events.js `feats`) */
          if (EVk.feats) {
            var eq = {}, edays = [];
            if (eo.q && typeof eo.q === 'object')
              EVk.stages.forEach(function (st) { if (st.q) eq[st.q] = Math.max(0, parseInt(eo.q[st.q], 10) || 0); });
            if (Object.prototype.toString.call(eo.days) === '[object Array]')
              eo.days.forEach(function (k) { if (typeof k === 'string' && k.length < 12 && edays.indexOf(k) < 0) edays.push(k); });
            save.ev[evid].q = eq; save.ev[evid].days = edays.slice(-40);
          }
        }
      save.prof = { own: ['ice'], frame: 'ice', title: 'rookie', medals: [] };
      if (o.prof && typeof o.prof === 'object') {
        if (Object.prototype.toString.call(o.prof.own) === '[object Array]')
          o.prof.own.forEach(function (id) { if (idxOf(FRAMES, id) >= 0 && save.prof.own.indexOf(id) < 0) save.prof.own.push(id); });
        if (save.prof.own.indexOf(o.prof.frame) >= 0) save.prof.frame = o.prof.frame;
        if (idxOf(TITLES, o.prof.title) >= 0) save.prof.title = o.prof.title;   // checked against the trophies once they are read
        /* the avatar: a known creature, and its own skin or none; whether
           they are still owned is asked each time it is shown (avatarOf) */
        if (o.prof.av && typeof o.prof.av === 'object' && SKIN_BY_ID[o.prof.av.skin])
          save.prof.av = { skin: o.prof.av.skin,
                           alt: ALT_BY_ID[o.prof.av.alt] && ALT_BY_ID[o.prof.av.alt].of === o.prof.av.skin ? o.prof.av.alt : '' };
      }
      save.ach = [];
      if (Object.prototype.toString.call(o.ach) === '[object Array]')
        for (var j = 0; j < o.ach.length; j++)
          for (var q = 0; q < ACHIEVEMENTS.length; q++)
            if (ACHIEVEMENTS[q].id === o.ach[j] && save.ach.indexOf(o.ach[j]) < 0)
              save.ach.push(o.ach[j]);
      /* Trophies were paid the moment they were earned until claiming came
         in, so a save from before it has been paid for every one it holds. */
      save.claimed = Object.prototype.toString.call(o.claimed) === '[object Array]'
                   ? o.claimed.filter(function (id) { return save.ach.indexOf(id) >= 0; })
                   : save.ach.slice();
      if (!titleWon(save, TITLES[idxOf(TITLES, save.prof.title)])) save.prof.title = 'rookie';
      /* the medals shown: none to three trophies, each one earned */
      if (o.prof && Object.prototype.toString.call(o.prof.medals) === '[object Array]')
        o.prof.medals.forEach(function (id) {
          if (save.prof.medals.length < MEDAL_MAX && save.ach.indexOf(id) >= 0 && save.prof.medals.indexOf(id) < 0) save.prof.medals.push(id);
        });
    } catch (e) { /* a corrupt save just falls back to the defaults */ }
  }
  function loadSave() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      for (var i = 0; !raw && i < OLD_KEYS.length; i++) raw = localStorage.getItem(OLD_KEYS[i]);
      adopt(raw);
    } catch (e) {}
    if (!PLAT.cloudLoad) return Promise.resolve();
    /* A save with runs in it starts at once and hears from the cloud later.
       A new one waits a moment for it, so a player who has installed the
       game again is not shown the tutorial over a save that is coming. */
    var asked = PLAT.cloudLoad(), answered = false;
    if (save.runs) { asked.then(cloudLate); return Promise.resolve(); }
    return Promise.race([
      asked.then(function (r) { answered = true; cloudTake(r); }),
      new Promise(function (r) { setTimeout(r, CLOUD_WAIT); })
    ]).then(function () { if (!answered) asked.then(cloudLate); });
  }

  /* ---- the save in the cloud (the Android app: Play Games saved games) ----
     The whole save also lives in the player's Play Games account, so
     installing the game again, or a new phone, brings everything back.
     Of two saves the one with more in it wins: more runs, then more fish
     caught. Nothing is written to the cloud before it has answered, so a
     phone that could not reach it, or a new one still waiting, never puts
     an empty save over a full one. The graphics stay this phone's own. */
  var CLOUD_WAIT = 5000;
  var cloudKnown = false;
  /* the next save goes to the cloud even where the cloud holds more: one
     brought by a transfer code (1.3.15), which the player chose */
  var cloudForce = false;
  function cloudProgress(o) {
    if (!o) return -1;
    return Math.max(0, parseInt(o.runs, 10) || 0) * 100000 + Math.max(0, parseInt(o.totFish, 10) || 0);
  }
  /* the cloud's answer; true when its save had more in it and was taken */
  function cloudTake(r) {
    if (!r || !r.ok) return false;
    cloudKnown = true;
    var o = null;
    try { o = r.data ? JSON.parse(r.data) : null; } catch (e) {}
    /* whichever save wins, the earlier first day is kept: two phones of one
       player started apart */
    var oSince = o && parseInt(o.since, 10) || 0;
    /* A save brought by a transfer code wins over one the cloud kept from
       before it (an old phone's, with more runs), and the newest transfer
       over an older one; otherwise the one with more in it. */
    var oX = o && typeof o === 'object' ? parseInt(o.xfer, 10) || 0 : 0, mX = save.xfer || 0;
    var theirs = !!o && typeof o === 'object' && (oX !== mX ? oX > mX : cloudProgress(o) > cloudProgress(save));
    if (!theirs) {
      if (oSince >= SINCE_MIN && oSince <= Date.now() && (!save.since || oSince < save.since)) save.since = oSince;
      if (mX > oX) cloudForce = true;
      return false;
    }
    var gfx = save.gfx, since0 = save.since;
    adopt(r.data);
    save.gfx = gfx;
    if (since0 && (!save.since || since0 < save.since)) save.since = since0;
    return true;
  }
  function pushCloud(data) {
    if (!cloudKnown || !PLAT.cloudSave) return;
    PLAT.cloudSave(data || JSON.stringify(save), cloudProgress(save), cloudForce);
    cloudForce = false;
  }
  /* an answer that came after the game had started */
  function cloudLate(r) {
    if (cloudTake(r)) { settle(); store(); }
    else pushCloud();
  }
  /* What a loaded save sets going: its language, its trophies, its
     switches, its graphics, its sound and its best on the board. At the
     start (first) the caller then picks the screen; when the cloud's save
     comes in later the screen in view is drawn again, unless a run is on. */
  function settle(first) {
    applyLook();
    setLang(save.lang);           // the cloud save may disagree with the device
    applyI18n();
    achCheck(save);               // anything the loaded save already earned
    syncToggles();
    applyGfx();                   // the save's own choice; the device's tier stays
    Sfx.sound(save.sfx);
    if (!first && currentScreen !== 'game') show(currentScreen);
    pushScore();
  }
  /* The player's card, to the cards board whenever it is not the one the
     board last took (native.js PLAT.cardSend): a new avatar, frame, title or
     trophy is seen by everyone at once (the owner, 19 Nov 2026). A moment
     after the change, so a few taps make one send. */
  var cardT = null;
  function cardSoon() {
    if (!PLAT.cardSend) return;
    if (cardT) clearTimeout(cardT);
    cardT = setTimeout(function () {
      cardT = null;
      var c = profileCode(myCard());
      if (c > 0 && c !== save.cardSent) PLAT.cardSend(c);
      else if (PLAT.tapsSend) PLAT.tapsSend();          // the taps, for the card others open (native.js)
    }, 1200);
  }
  PLAT.cardSent = function (c) { if (c !== save.cardSent) { save.cardSent = c; store(); } };
  function store() {
    if (!canSave) return;
    cardSoon();
    var data = JSON.stringify(save);
    try { localStorage.setItem(SAVE_KEY, data); } catch (e) {}
    pushScore(); pushCloud(data);
  }
  function pushScore() {
    /* A best the board has never taken (made with no network, or before
       signing in) goes up with a save until it has; one it has taken is not
       sent again, or it lands on the day's and the week's boards as well */
    if (PLAT.boardScore && save.best > (save.boardBest || 0)) PLAT.boardScore(save.best);
    /* the shared board (1.3.5) takes the save's best once, as its start */
    if (PLAT.boardBestIs && save.best > 0) PLAT.boardBestIs(save.best);
  }

  /* ------------------------- elements ------------------------ */
  var $ = function (id) { return document.getElementById(id); };
  var screens = { title: $('screen-title'), profile: $('screen-profile'), help: $('screen-help'),
                  pause: $('screen-pause'), over: $('screen-over'),
                  shop: $('screen-shop'), settings: $('screen-settings'),
                  ach: $('screen-ach'), runs: $('screen-runs'), modes: $('screen-modes'), comic: $('screen-comic'),
                  revive: $('screen-revive'), tutdone: $('screen-tutdone'), board: $('screen-board'),
                  event: $('screen-event'), dragon: $('screen-dragon') };
  var hud = $('hud');
  var currentScreen = 'title';

  /* The screens that carry the always-visible back arrow. Every one of
     them already has a Back button; on the long ones it is a scroll away. */
  var BACKABLE = { help: 1, shop: 1, runs: 1, ach: 1, settings: 1, modes: 1, board: 1, profile: 1, event: 1, dragon: 1 };
  var justOpened = false;
  /* A spare life with all five already carried (1.3.4): offered for
     LIFE_PRICE fish, and sold anyway if the window goes without an answer,
     so it is never simply lost. */
  var lifeSale = '';
  function sellButton(id) {
    var b = $(id);
    if (!b) return;
    var on = lifeSale && id.indexOf(lifeSale) === 0;
    b.classList.toggle('hidden', !on);
    if (on) { b.disabled = false; b.textContent = t('life.sell', { n: LIFE_PRICE }); }
  }
  function settleLifeSale() {
    if (!lifeSale) return false;
    lifeSale = '';
    save.fish += LIFE_PRICE; store();
    ['find-sell', 'gift-sell'].forEach(function (id) { var b = $(id); if (b) b.classList.add('hidden'); });
    return true;
  }
  function sellLife(btn) {
    var where = lifeSale;
    if (!settleLifeSale()) return;
    Sfx.gold(); buzz(20);
    var msgEl = $(where === 'find' ? 'find-prize' : 'gift-prize');
    if (msgEl) msgEl.textContent = t('life.sold', { n: LIFE_PRICE });
    if (where === 'find') { paid.findFish += LIFE_PRICE; showEarned(); }     // sold from a find: on the results' line too
    var r = btn.getBoundingClientRect();
    screenBurst('fish', r.left + r.width / 2, r.top + r.height / 2);
    if (typeof wallet === 'function') wallet();
  }
  function show(name) {
    settleLifeSale();
    closeSheet();
    currentScreen = name;
    for (var k in screens) screens[k].classList.toggle('hidden', k !== name);
    /* The pause button belongs to play and nothing else. This used to be
       written the other way round, so show('game') hid it — which happened
       whenever a run started before loadData() came back, taking away the
       only way to pause for the rest of that run. */
    hud.classList.toggle('hidden', name !== 'game');
    if (name === 'game') pauseSide();
    /* The hill behind the title is alive; behind any other menu it holds
       still. Those menus lie over the whole screen through a blur, and a
       hill moving under a blur is the blur worked out again on every frame:
       a phone grew warm while somebody read the Market. */
    if (name !== 'title' && name !== 'game' && Game.isDemo() && !Game.isPaused()) Game.pause();
    $('btn-back').classList.toggle('hidden', !BACKABLE[name]);
    tutChrome();
    if (name === 'tutdone')
      $('tutdone-go').textContent = t('tut.done.go', { n: t('course.' + COURSES[0].id + '.name') });
    if (name === 'help') buildHints();
    if (name === 'profile') buildProfile();
    if (name === 'event') buildEvent();
    if (name === 'dragon') buildEgg();
    if (evTimer && name !== 'event') { clearInterval(evTimer); evTimer = null; }
    /* it opens on the creatures; while the daily chest waits, yellow dots
       lead to it: the Market's button, the Extras tab, the chest's card
       (the owner, 17 Dec 2026: "conducem utilizatorul pana la free chest") */
    if (name === 'shop') { shopTabTo('cr'); buildShop(); seeMarket(); }
    if (name === 'settings') buildSettings();
    if (name === 'ach') { buildTasks(); buildAch(); }
    if (name === 'runs') buildRuns();
    if (name === 'board') buildBoard();
    if (name === 'modes') {
      if (save.modesSeen !== dailyKey()) { save.modesSeen = dailyKey(); store(); }
      refreshModes();
    }
    if (name === 'title' || name === 'shop') tourSoon();
    if (name === 'title') {
      profileBtn();
      /* the hill comes alive behind the menu (unless a run is only paused) */
      if (!Game.isRunning()) Game.attract(save.equipped);
      if (Game.isDemo() && Game.isPaused()) Game.resume();
      refreshModes();
      marketBadge();
      $('ach-badge').classList.toggle('hidden', !achUnclaimed(save).length);
      /* today's tasks, as a line on the title that opens the list */
      var tchip = $('title-tasks'), nd = todaysDone().length;
      tchip.classList.toggle('hidden', !freeUnlocked());
      tchip.textContent = nd >= 3 ? t('tasks.chip.all') : t('tasks.chip', { a: nd, b: 3 });
      tchip.classList.toggle('all-done', nd >= 3);
      /* The first time the modes open, they say so on the title too. */
      if (justOpened) {
        justOpened = false;
        ['btn-free', 'btn-more'].forEach(function (id) {
          var b = $(id); if (!b) return;
          b.classList.remove('just-opened'); void b.offsetWidth; b.classList.add('just-opened');
          setTimeout(function () { b.classList.remove('just-opened'); }, 4200);
        });
      }
      bestPlaque();
      boardRank();
    }
    fitScreen();
  }
  /* The screens that are one panel and nothing to scroll for: on a short
     phone (an Oppo A9 in the app is about 360x730) the title was a few
     pixels taller than the window and slid up and down under a thumb. The
     lists — Market, trophies, settings — still scroll; they are meant to.
     A panel that does not fit first changes shape, and is scaled only for
     what is left: scaled alone, on a phone held sideways it went to half
     size, with 23px buttons and 5px words. In order: on a screen wider than
     tall, the panel's two groups side by side; then without what it can
     spare (both in css/style.css, .fit-wide and .fit-tight); then scaled,
     but not below MIN_ZOOM — past that the screen scrolls. */
  var FIT = { title: 1, pause: 1, over: 1, tutdone: 1, revive: 1, modes: 1 };
  var TWO = { title: 1, over: 1 };                 // panels built as two groups
  var MIN_ZOOM = 0.8;
  function fitScreen() {
    var scr = screens[currentScreen], panel = scr && scr.querySelector('.panel');
    if (!panel) return;
    panel.style.zoom = '';
    scr.classList.remove('fit-wide', 'fit-tight');
    if (!FIT[currentScreen] || !scr.clientHeight) return;
    function room() {
      var cs = getComputedStyle(scr);
      return scr.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
             - 8;                                  // the panel's own thick edge below it
    }
    if (panel.offsetHeight <= room()) return;
    var steps = TWO[currentScreen] && scr.clientWidth >= scr.clientHeight * 1.25
      ? [['fit-wide'], ['fit-wide', 'fit-tight']] : [['fit-tight']];
    for (var i = 0; i < steps.length; i++) {
      scr.classList.remove('fit-wide', 'fit-tight');
      for (var j = 0; j < steps[i].length; j++) scr.classList.add(steps[i][j]);
      if (panel.offsetHeight <= room()) return;
    }
    var k = room() / panel.offsetHeight;
    panel.style.zoom = Math.max(MIN_ZOOM, k).toFixed(3);
  }
  window.addEventListener('resize', fitScreen);
  /* The pictures in How to play: the actual objects off the hill, painted
     by the game's own painters into a canvas on each line. Built when the
     panel opens rather than at boot, for two reasons — a hidden panel has
     no layout, so there is nothing to measure the canvas against, and
     applyI18n writes innerHTML over these same elements on every language
     change, which would throw the canvases away. */
  function buildHints() {
    if (!window.Game || !Game.drawHint) return;
    var els = document.querySelectorAll('#screen-help li[data-hint]');
    for (var i = 0; i < els.length; i++) {
      var li = els[i], kind = li.getAttribute('data-hint');
      if (li.firstChild && li.firstChild.className === 'hint-ico') continue;
      var txt = document.createElement('span');
      txt.className = 'hint-txt';
      txt.innerHTML = li.innerHTML;
      var cv = document.createElement('canvas');
      cv.className = 'hint-ico';
      cv.setAttribute('aria-hidden', 'true');
      li.textContent = '';
      li.appendChild(cv);
      li.appendChild(txt);
      /* Sized by the stylesheet, which knows about small screens; read
         back rather than guessed at. */
      var box = Math.round(cv.getBoundingClientRect().width) || 50;
      if (kind === 'skin') Game.drawSkinPreview(cv, save.equipped, box);
      else Game.drawHint(cv, kind, box);
    }
  }

  function showGame() { show('game'); }

  /* --------------------------- game -------------------------- */
  var lastCourse = null, lastMode = null, rideEvs = [];
  function ride(courseId, mode) {
    /* a run left paused behind the menu is banked, quietly, before another
       one replaces it */
    var left = (Game.isPaused && Game.isPaused() && Game.giveUp) ? Game.giveUp() : null;
    if (left && left.course !== 'tutorial') commitRun(left, true);
    pendingRes = null;
    adLifeUsed = false;
    if (tickT) { clearInterval(tickT); tickT = null; }
    lastCourse = courseId || null;
    lastMode = (!courseId && mode) || null;
    showGame();
    Sfx.unlock();
    hideLesson(); waitingFor = null;
    /* Each mode is measured against its own best: Time Rush in metres. */
    /* an event's gifts are on the Freeride hill only (events.js) */
    rideEvs = (!lastCourse && !lastMode && typeof liveEvents === 'function') ? liveEvents() : [];
    rideKoi = !lastMode && !!lastCourse && !!(courseById(lastCourse) || {}).koi && typeof dragonOn === 'function' && dragonOn();
    if (Game.setBoosts) Game.setBoosts(save.up);
    if (Game.setLevels) Game.setLevels(save.lv);
    if (Game.setMedal) Game.setMedal(medWorn(save.equipped));
    if (Game.setLook) Game.setLook(altOf(save.equipped));
    Game.start(lastMode === 'rush' ? save.bestRush : lastMode === 'avalanche' ? save.bestAv : save.best,
               { hud: function () {}, over: onOver, lesson: onLesson, fx: onFx },
               save.equipped, lastCourse, save.lives || 0, { mode: lastMode, gifts: rideEvs.some(function (E) { return !E.pick; }), suns: rideEvs.some(function (E) { return E.pick === 'sun'; }), lanterns: rideEvs.some(function (E) { return E.pick === 'lantern'; }), koi: rideKoi });
    tutChrome();
  }

  /* ------------------------ the tutorial ---------------------- */
  /* A brand-new player is dropped straight into it; anyone can ride it
     again from How to play. The engine says what to teach and when; this
     only puts the words on screen. */
  function inTutorial() { return lastCourse === 'tutorial' && Game.hasRun(); }
  function tutChrome() {
    var on = currentScreen === 'game' && inTutorial();
    $('tut-skip').classList.toggle('hidden', !on);
    if (!on) $('tut').classList.add('hidden');
    /* Back from the pause screen with the hill still waiting for a tap:
       the line that asked for it has to come back too, or the player is
       left looking at a frozen hill with no idea why. */
    else if (waitingFor) onLesson(waitingFor);
  }
  var tutHideT = null, waitingFor = null;
  function hideLesson() {
    if (tutHideT) { clearTimeout(tutHideT); tutHideT = null; }
    $('tut').classList.add('hidden');
  }
  /* With a mouse and no touch screen, a platform that asks for it
     (deskWords) gets the lines that say click or Space instead of tap. */
  function lessonKey(key) {
    if (!PLAT.deskWords || !STRINGS[key + '.desk']) return key;
    var coarse = window.matchMedia && window.matchMedia('(any-pointer: coarse)').matches;
    return coarse ? key : key + '.desk';
  }
  function onLesson(m) {
    waitingFor = (m && m.wait) ? m : null;
    if (!m || !m.key) { hideLesson(); return; }
    if (tutHideT) { clearTimeout(tutHideT); tutHideT = null; }
    var box = $('tut'), card = $('tut-card'), ico = $('tut-ico'), tap = $('tut-tap');
    $('tut-text').innerHTML = t(lessonKey(m.key)); // our own strings, some with <b>
    var hint = m.hint && Game.drawHint;
    ico.classList.toggle('hidden', !hint);
    if (hint) Game.drawHint(ico, m.hint, 52);
    card.classList.toggle('tut-ok', !!m.ok);
    /* The hand only while the hill is waiting for a tap, with an arrow the
       way the tap will send him. */
    tap.classList.toggle('hidden', !m.wait);
    tap.classList.toggle('to-left', m.want < 0);
    tap.classList.toggle('to-right', m.want > 0);
    box.classList.remove('hidden');
    card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
    if (!m.wait) tutHideT = setTimeout(hideLesson, m.ok ? 1200 : m.key === 'tut.oops' ? 1800 : 4200);
  }
  /* Done is done, finished or skipped: it is never forced on anyone twice. */
  function endTutorial() {
    save.tutDone = true;
    waitingFor = null;
    hideLesson();
    store();
  }
  function finishTutorial(res) {
    /* The fish he picked up on the way are his, and his taps (My profile,
       11 Dec 2026). Nothing else is counted: a lesson is not a run, so no
       best, no trophies, no stars. */
    save.fish += res.coins || 0;
    save.totTaps += res.taps || 0;
    save.gold += res.gold || 0;
    endTutorial();
    var bits = [];
    if (res.coins) bits.push('+' + res.coins + '\u00a0' + t('cur.fish', { n: res.coins }));
    if (res.gold)  bits.push('+' + res.gold + '\u00a0' + t('cur.gold', { n: res.gold }));
    $('tutdone-earned').textContent = bits.join('   ');
    $('tutdone-earned').classList.toggle('hidden', !bits.length);
    Game.stop();
    lastCourse = null;
    show('tutdone');
  }
  function skipTutorial() {
    Game.stop();
    lastCourse = null;
    endTutorial();
    show('title');
  }

  /* A crash with a life in hand is not the end of the run, so nothing may be
     banked yet: the result is held until the player picks. Committing here
     and rolling back afterwards would double-count fish and trophies. */
  var pendingRes = null;
  function onOver(res) {
    if (res.course === 'tutorial') { finishTutorial(res); return; }
    if (res.canRevive) { pendingRes = res; showRevive(false); return; }
    /* With no life in hand, the Android app can offer a short ad instead —
       once a run, and only when one is loaded and ready to play. */
    if ((res.rescuable || res.crashed) && !adLifeUsed && adReady()) { pendingRes = res; showRevive(true); return; }
    commitRun(res);
  }

  /* ---- rewarded ads (the Android app only) ----
     PLAT.adReady / PLAT.showAd come from js/native.js. Everywhere else they
     are missing and none of this is ever shown. */
  var adLifeUsed = false, adWaiting = false;
  function adReady() { return !adWaiting && !!(PLAT.adReady && PLAT.adReady()); }
  /* A day's doubles have an end (the economy audit, 25 Nov 2026: with an
     ad after every run the Market was bought in ten days instead of
     sixteen; the owner, 30 Nov: ten a day). Counted by the phone's own
     day, as the gift and the dragon's egg are; the button is simply not
     offered once they are used, and comes back the next day. */
  function doublesLeft() {
    return save.adDbl.key === dayKey() ? Math.max(0, AD_DOUBLES - save.adDbl.n) : AD_DOUBLES;
  }
  function canDouble() { return doublesLeft() > 0 && adReady(); }
  function playAd(done) {
    adWaiting = true;
    PLAT.showAd(function (earned) { adWaiting = false; done(!!earned); });
  }

  function showRevive(ad) {
    /* the run's own lives: those it set out with, less those spent; one
       bought while it was paused waits for the next run */
    var n = ad ? 0 : Math.min(save.lives || 0, (pendingRes && pendingRes.lives) || 0);
    /* What the life buys: carrying on from the fall, ten more seconds when
       Time Rush's clock has run out, or the snow pushed back in Avalanche. */
    var r = pendingRes || {}, why = r.crashed ? '' : r.mode === 'rush' ? '.time' : r.caught ? '.snow' : '';
    var sub = $('revive-sub'), key = (ad ? 'revive.adsub' : 'revive.sub') + why;
    sub.setAttribute('data-i18n', key);
    sub.textContent = t(key);
    var head = document.querySelector('#screen-revive .panel-title-text');
    var hk = why === '.time' ? 'over.timeup' : why === '.snow' ? 'over.caught' : 'revive.title';
    head.setAttribute('data-i18n', hk);
    head.textContent = t(hk);
    $('revive-count').classList.toggle('hidden', ad);
    document.querySelector('#revive-buttons [data-action="use-life"]').classList.toggle('hidden', ad);
    document.querySelector('#revive-buttons [data-action="ad-life"]').classList.toggle('hidden', !ad);
    $('revive-count').textContent = t('revive.left', { n: n });
    var hs = $('revive-hearts');
    hs.textContent = '';
    for (var i = 0; i < Math.min(5, n); i++) {
      var h = document.createElement('span');
      h.className = 'heart';
      hs.appendChild(h);
    }
    reviveScore(r);
    $('revive-tick').classList.add('hidden');
    $('revive-buttons').classList.remove('hidden');
    Game.pause();
    show('revive');
  }

  /* What the run has so far and how far it is from the best, measured as the
     run will be when it ends (points in Freeride and the Daily Line, metres
     in Time Rush and Avalanche; a Known Line has stars, so only its points),
     so the player can tell whether a life is worth spending (the owner,
     18 Nov 2026). */
  function reviveScore(r) {
    var cd = r.course ? courseById(r.course) : null;
    var rush = r.mode === 'rush', av = r.mode === 'avalanche', metres = rush || av;
    var val = metres ? (r.dist || 0) : (r.score || 0);
    var best = cd ? 0 : rush ? (save.bestRush || 0) : av ? (save.bestAv || 0) : (save.best || 0);
    $('revive-num').textContent = num(val);
    $('revive-unit').textContent = metres ? t('unit.m') : t('title.best.unit', { n: val });
    var gap = $('revive-gap'), beat = best > 0 && val > best;
    gap.classList.toggle('beat', beat);
    var d = best - val;                  // the plural picked on the number, then the number spaced
    gap.textContent = !best ? '' : beat ? t('over.newbest')
      : t(metres ? 'goal.bestm' : 'goal.best', { n: d }).replace(String(d), num(d));
  }

  /* Back into a paused run, with what it set out with and nothing more
     (1.3.5, the owner: pausing to buy lives, put on another creature or
     buy an upgrade, then carrying on, was a way to cheat). Whatever was
     bought while it waited is in the purse for the next run. */
  function carryOn() {
    showGame();
    Game.resume();
  }

  var tickT = null;
  function useLife() {
    var r = pendingRes || {};
    if ((save.lives || 0) <= 0 || !(r.lives > 0)) { noLife(); return; }
    countIn(function () {
      save.lives = Math.max(0, (save.lives || 0) - 1);
      store();
      return Game.revive();
    });
  }
  /* The ad is played first; only an ad watched to the end pays. Closed
     early, or none to play after all, the choice is put back as it was —
     minus the ad button if there is no other ad ready behind it. */
  function adLife() {
    var r = pendingRes;
    if (!r || !adReady()) return;
    $('revive-buttons').classList.add('hidden');
    playAd(function (earned) {
      if (pendingRes !== r) return;            // the run was ended meanwhile
      if (earned) { adLifeUsed = true; countIn(function () { return Game.reviveFree(); }); return; }
      $('revive-buttons').classList.remove('hidden');
      if (!adReady()) {
        document.querySelector('#revive-buttons [data-action="ad-life"]').classList.add('hidden');
        $('revive-sub').textContent = t('ad.none');
      }
    });
  }
  /* Three, two, one, and back on the hill; `spend` pays for it and says
     whether the revive happened. */
  function countIn(spend) {
    $('revive-buttons').classList.add('hidden');
    var el = $('revive-tick');
    el.classList.remove('hidden');
    var n = 3;
    el.textContent = String(n);
    Sfx.click();
    if (tickT) clearInterval(tickT);
    tickT = setInterval(function () {
      n--;
      if (n > 0) { el.textContent = String(n); Sfx.click(); return; }
      clearInterval(tickT); tickT = null;
      el.textContent = t('revive.go');
      var r = pendingRes;
      pendingRes = null;
      if (spend()) { showGame(); Game.resume(); }
      else { commitRun(r || { score: 0, dist: 0, fish: 0, gold: 0 }); }
    }, 800);
  }
  function noLife() {
    if (tickT) { clearInterval(tickT); tickT = null; }
    var r = pendingRes; pendingRes = null;
    commitRun(r || { score: 0, dist: 0, fish: 0, gold: 0, coins: 0 });
  }

  /* What the run paid, as the results show it. Kept, because a rewarded ad
     can double the fish after the screen is up. */
  /* findFish, findGold: what the frozen finds opened on this screen paid
     (1.3.5, the owner: they were banked, but the line under the score
     never moved while the prize flew into it, so they seemed lost) */
  var paid = { coins: 0, starPay: 0, gold: 0, doubled: false, findFish: 0, findGold: 0 };
  var overBits = null;                 // the results' detail line, its fish kept in step with the earned line
  function showEarned() {
    var earned = $('over-earned');
    if (overBits) {
      overBits[1] = t('unit.fish') + ': ' + (paid.coins + (paid.findFish || 0));
      $('over-detail').textContent = overBits.join('  ·  ');
    }
    var bits = [];
    var fish = paid.coins + (paid.findFish || 0), gold = paid.gold + (paid.findGold || 0);
    if (fish) bits.push('+' + fish + '\u00a0' + t('cur.fish', { n: fish }));
    if (paid.starPay) bits.push(t('over.starpay', { n: paid.starPay }));
    if (gold)  bits.push('+' + gold + '\u00a0' + t('cur.gold', { n: gold }));
    if (paid.parts) bits.push(t('over.parts', { n: paid.parts }));
    earned.textContent = bits.join('   ');
    earned.classList.toggle('hidden', !bits.length);
  }
  /* The run's fish once more, for an ad watched to the end. Once a run:
     the button goes for good the moment it pays. */
  function adDouble() {
    var n = paid.coins, row = $('over-double');
    if (!n || paid.doubled || !canDouble()) return;
    row.classList.add('hidden');
    playAd(function (earned) {
      if (!earned) { row.classList.toggle('hidden', !canDouble()); return; }
      var k = dayKey();
      if (save.adDbl.key !== k) save.adDbl = { key: k, n: 0 };
      save.adDbl.n++;
      save.fish += n;
      paid.coins += n;
      paid.doubled = true;
      store();
      showEarned();
      var el = $('over-earned'), r = el.getBoundingClientRect();
      el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
      screenBurst('fish', r.left + r.width / 2, r.top + r.height / 2);
      Sfx.gold();
    });
  }

  /* ---- the Freeride board (the Android app only) ---- */
  function boardReady() { return !!(PLAT.boardReady && PLAT.boardReady()); }
  /* The best on the title, a plaque of gold. Where there is a board it is
     the way to it as well (there is no other button for it on the title),
     and once Google has said, it carries the player's own place, "#101".
     The place is kept on the device (outside the save, like the graphics
     tier), so the title shows it at once and asks Google again only now
     and then. */
  var RANK_KEY = 'icedash-rank', RANK_EVERY = 5 * 60000;
  var myRank = 0, rankAt = 0, rankFor = -1, rankBusy = false;
  if (PLAT.boardMine) {
    try {
      var rc = JSON.parse(localStorage.getItem(RANK_KEY) || 'null');
      if (rc && rc.rank > 0) { myRank = rc.rank | 0; rankAt = +rc.at || 0; rankFor = +rc.best || -1; }
    } catch (e) {}
  }
  function bestPlaque() {
    var el = $('title-best'), go = boardReady();
    $('bp-lab').textContent = t('title.best.lab');
    $('bp-num').textContent = num(save.best);
    $('bp-unit').textContent = t('title.best.unit', { n: save.best });
    $('bp-rank-num').textContent = myRank ? t('title.rank.num', { n: num(myRank) }) : '';
    $('bp-rank-num').classList.toggle('hidden', !myRank);
    $('bp-rank-lab').textContent = t('btn.board');      // until Google has said
    $('bp-rank-lab').classList.toggle('hidden', !!myRank);
    $('bp-rank').classList.toggle('hidden', !go);
    el.classList.toggle('to-board', go);
    if (go) {
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('data-action', 'board');
    } else {
      el.setAttribute('role', 'status');
      el.removeAttribute('tabindex');
      el.removeAttribute('data-action');
    }
    el.setAttribute('aria-label', t('title.best', { n: save.best }) +
      (go && myRank ? '. ' + t('title.rank.lab') + ' ' + num(myRank) : '') + (go ? '. ' + t('btn.board') : ''));
    el.classList.toggle('hidden', save.best <= 0);
    /* Two numbers on a narrow phone: when the place would go down under
       the best (#10 000 on a phone 320 px across), the word "points" goes
       instead, and only then. */
    el.classList.remove('tight');
    var me = el.parentNode && el.parentNode.classList.contains('title-me') ? el.parentNode : null;
    if (me) me.classList.remove('stack');
    var words = el.querySelector('.bp-text'), place = $('bp-rank');
    function under() { return go && words.offsetHeight && place.offsetTop - words.offsetTop > 10; }
    /* or when "points" would run past the plaque's own edge (Romanian "de
       puncte" on a phone on its side, 640 x 360; 10 Dec 2026) */
    var unit = $('bp-unit');
    function spills() { if (!unit || !unit.offsetWidth) return false; var a = unit.getBoundingClientRect(), b = el.getBoundingClientRect(); return a.right > b.right - 6; }
    if (under() || spills()) el.classList.add('tight');
    /* still two lines beside My profile's avatar: the avatar goes above
       the plaque, and the plaque has the whole row (1.3.3) */
    if (me && under()) { me.classList.add('stack'); el.classList.remove('tight'); if (under() || spills()) el.classList.add('tight'); }
  }
  /* Asked of Google when the title comes up: once every five minutes, or
     at once when the best has changed since. The answer comes in behind
     the place already shown. */
  function boardRank() {
    if (!PLAT.boardMine || !boardReady() || rankBusy || save.best <= 0) return;
    if (rankFor === save.best && Date.now() - rankAt < RANK_EVERY) return;
    rankBusy = true;
    var want = save.best;
    PLAT.boardMine().then(function (r) {
      rankBusy = false;
      if (!r || !(r.rank > 0)) return;
      myRank = r.rank; rankAt = Date.now(); rankFor = want;
      try { localStorage.setItem(RANK_KEY, JSON.stringify({ rank: myRank, best: want, at: rankAt })); } catch (e) {}
      if (currentScreen === 'title') bestPlaque();
    }, function () { rankBusy = false; });
  }
  $('title-best').addEventListener('keydown', function (e) {
    if (!boardReady() || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    act('board');
  });
  /* native.js finds out whether there is a board after the page is up,
     and says so with this event. */
  function boardButtons() {
    bestPlaque();
    boardRank();
    if (!boardReady()) $('over-board').classList.add('hidden');
  }
  window.addEventListener('icedash-board', boardButtons);
  /* the shared board (1.3.5, native.js) has come through after the panel
     or the place on the title was shown from the platform's own board:
     both again, from it */
  window.addEventListener('icedash-board-fresh', function () {
    rankAt = 0;
    if (currentScreen === 'board') buildBoard();
    else if (currentScreen === 'title') boardRank();
  });
  boardButtons();

  /* The board's own panel. Google keeps the scores and native.js fetches
     them; laid out here like the rest of the game: places 1 to 100 in a
     list that scrolls inside the panel, a cup for each of the first three,
     the place on a disc after that, the Play Games name and the score. The
     player's own row is edged in green; further down than 100, it comes
     after the hundredth, with the player's real place on it. */
  var boardSpan = 'all', boardAsk = 0;
  var CUP = [['#ffd84a', '#b97f00'], ['#e8eef4', '#7f8f9e'], ['#eba56b', '#9a531e']];
  function cupSvg(place) {
    var c = CUP[place - 1];
    return '<svg viewBox="0 0 40 40" role="img" aria-label="' + place + '">' +
      '<path d="M10.5 10H5.5c0 5.5 2.5 8.5 7 9.2M29.5 10h5c0 5.5-2.5 8.5-7 9.2" fill="none" stroke="' + c[1] +
        '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M10 5.5h20v8c0 6.8-4.4 11.3-10 11.3S10 20.3 10 13.5z" fill="' + c[0] + '" stroke="' + c[1] +
        '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M13.6 8.5v5c0 2.6 1 4.8 2.6 6.3" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>' +
      '<rect x="17.6" y="24.6" width="4.8" height="5" fill="' + c[1] + '"/>' +
      '<rect x="11.5" y="29.4" width="17" height="5.6" rx="2" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="2.2"/>' +
      '<text x="20" y="18.2" text-anchor="middle" font-size="10.5" font-weight="900" fill="' + c[1] + '">' + place + '</text>' +
      '</svg>';
  }
  /* A row's card: the player's own as it is now; anyone else's as it went
     up with a score (a Play Games tag, a Game Center context), or none.
     Play Games and Game Center keep only the card of a board's best score,
     so on the all-time board a card stays as it was when the best was set:
     a player who chose an avatar afterwards was shown the old one, or none
     if the best came from before 1.3.0 (reported by the owner, 19 Nov 2026).
     The day's and the week's boards get every run since 1.3.0 (row 177), so
     their cards are newer: a row takes the freshest card seen for that
     player (by name, all a row has), today's, then this week's, then its
     own. The fresher boards are fetched alongside (fetchFresh). */
  var freshCards = { cards: {}, day: {}, week: {} };
  /* A Play Games tag is base 36 (a string, profileFrom parses it so); a
     Game Center context comes back as a decimal string and must be a number,
     or profileFrom reads it as base 36 and every iPhone card is lost. */
  function cardCode(x) {
    if (!x) return 0;
    if (x.tag) return x.tag;
    var n = +x.ctx;
    return n > 0 && isFinite(n) ? n : 0;
  }
  function noteCards(span, rows) {
    if (!freshCards[span]) return;
    (rows || []).forEach(function (x) { var c = cardCode(x); if (x && x.name && c) freshCards[span][x.name] = c; });
  }
  function rowCard(x) {
    if (x.me) return myCard();
    var c = freshCards.cards[x.name] || (boardSpan !== 'day' && freshCards.day[x.name]) || (boardSpan === 'all' && freshCards.week[x.name]) || cardCode(x);
    return profileFrom(c || 0);
  }
  /* the fresher boards' cards, quietly, then the avatars painted again: the
     cards board (1.3.1: each player's card as it is now, the hundred newest),
     and today's and this week's */
  function fetchFresh(list, ask) {
    var spans = (PLAT.cardTop ? ['cards'] : []).concat(boardSpan === 'all' ? ['day', 'week'] : boardSpan === 'week' ? ['day'] : []);
    spans.forEach(function (sp) {
      (sp === 'cards' ? PLAT.cardTop() : PLAT.boardTop(sp)).then(function (r) {
        noteCards(sp, r && r.rows);
        if (ask !== boardAsk || currentScreen !== 'board') return;
        Array.prototype.forEach.call(list.querySelectorAll('.board-row'), function (row) {
          var card = rowCard(row.boardRow), av = row.querySelector('.board-av');
          if (!av) return;
          av.className = 'board-av pf-' + ((card && card.frame) || 'ice') + (card ? '' : ' none');
          av.textContent = '';
        });
        paintAvatars(list);
      }, function () {});
    });
  }
  function boardRow(x) {
    var row = document.createElement('button');
    row.className = 'board-row' + (x.me ? ' me' : '');
    row.boardRow = x;
    var place = document.createElement('span');
    place.className = 'board-place';
    if (x.rank >= 1 && x.rank <= 3) place.innerHTML = cupSvg(x.rank);
    else { place.classList.add('num'); place.textContent = x.rank > 0 ? x.rank : '–'; }
    var name = document.createElement('span');
    name.className = 'board-name';
    var who = document.createElement('span');
    who.className = 'board-who';
    who.textContent = x.name || '—';
    name.appendChild(who);
    if (x.me) {
      var you = document.createElement('small');
      you.textContent = t('board.you');
      name.appendChild(you);
    }
    var score = document.createElement('span');
    score.className = 'board-score';
    score.textContent = num(x.score || 0);
    /* the card's picture, small, in its frame; painted a few rows a frame
       after the list is up (paintAvatars), a hundred at once held it up */
    var av = document.createElement('span');
    var card = rowCard(x);
    av.className = 'board-av pf-' + ((card && card.frame) || 'ice') + (card ? '' : ' none');
    row.appendChild(place); row.appendChild(av); row.appendChild(name); row.appendChild(score);
    return row;
  }
  /* The face on a row is the player's avatar as My profile shows it (the
     portrait), not the creature as it rides the hill (the owner, 20 Nov
     2026). Each creature and skin is painted once and copied to every row
     that wears it. */
  var avatarJob = 0, rowFaces = {};
  function rowFace(skin, alt) {
    var key = skin + ':' + alt, f = rowFaces[key];
    if (!f) {
      f = document.createElement('canvas');
      if (typeof drawPortrait === 'function') drawPortrait(f, 34, skin, alt);
      else Game.drawSkinPreview(f, skin, 34, alt);
      rowFaces[key] = f;
    }
    var cv = document.createElement('canvas');
    cv.width = f.width; cv.height = f.height;
    cv.getContext('2d').drawImage(f, 0, 0);
    return cv;
  }
  function paintAvatars(list) {
    var job = ++avatarJob, rows = Array.prototype.slice.call(list.querySelectorAll('.board-row')), i = 0;
    (function some() {
      if (job !== avatarJob) return;
      for (var n = 0; n < 8 && i < rows.length; n++, i++) {
        var card = rowCard(rows[i].boardRow), av = rows[i].querySelector('.board-av');
        if (!card || !av) continue;
        av.appendChild(rowFace(card.skin, card.alt || ''));
      }
      if (i < rows.length) requestAnimationFrame(some);
    })();
  }
  /* A tap on a row: that player's card */
  $('board-list').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.board-row') : null;
    if (!b || !b.boardRow) return;
    var x = b.boardRow, card = rowCard(x);
    Sfx.click();
    var box = $('sheet-prof-card');
    box.textContent = '';
    /* the taps (the owner, 12 Dec 2026): the player's own from the save,
       anyone else's from the shared board, none from Play Games or Game
       Center or an older app */
    box.appendChild(profileCard(card || { skin: 'snowcap', frame: 'ice', title: 'rookie', trophies: 0 },
                                { name: x.me ? t('prof.you') : (x.name || '—'), best: x.score, rank: x.rank, size: 118, hero: true,
                                  taps: x.me ? (save.totTaps || 0) : x.taps > 0 ? x.taps : null }));
    $('sheet-prof-note').textContent = card ? '' : t('prof.nocard');
    $('sheet-prof').classList.remove('hidden');
  });
  function syncBoardSpan() {
    Array.prototype.forEach.call(document.querySelectorAll('.q-opt[data-span]'), function (b) {
      var on = b.getAttribute('data-span') === boardSpan;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }
  var BOARD_WAIT = 12000;
  function buildBoard() {
    syncBoardSpan();
    var list = $('board-list'), note = $('board-note'), ask = ++boardAsk;
    function say(key) { note.textContent = key ? t(key) : ''; note.classList.toggle('hidden', !key); }
    list.innerHTML = '';
    say('');
    if (!PLAT.boardTop) { say('board.off'); return; }
    /* Google takes a moment: a wheel turns where the rows will be, the list
       as tall as it will be, so the panel does not jump when they come. */
    var wait = document.createElement('div');
    wait.className = 'board-loading';
    wait.setAttribute('role', 'status');
    var wheel = document.createElement('span');
    wheel.className = 'board-wheel';
    wheel.setAttribute('aria-hidden', 'true');
    wait.appendChild(wheel);
    wait.appendChild(document.createTextNode(t('board.loading')));
    list.appendChild(wait);
    /* With no network Play Games may not answer at all: the wheel does not
       turn for ever. A list that still comes later is shown all the same. */
    setTimeout(function () {
      if (ask === boardAsk && currentScreen === 'board' && wait.parentNode === list) { list.innerHTML = ''; say('board.off'); }
    }, BOARD_WAIT);
    PLAT.boardTop(boardSpan).then(function (r) {
      /* a slow answer for a span since left, or a panel since closed */
      if (ask !== boardAsk || currentScreen !== 'board') return;
      list.innerHTML = '';
      var rows = (r && r.rows) || [], me = r && r.me;
      /* the player's own name on the board, kept for the dragon's comic */
      if (me && me.name && String(me.name).slice(0, 24) !== save.boardName) { save.boardName = String(me.name).slice(0, 24); store(); }
      noteCards(boardSpan, rows);
      var mine = null;
      rows.forEach(function (x) { var el = boardRow(x); if (x.me) mine = el; list.appendChild(el); });
      if (me && me.rank > 0 && !mine) {
        me.me = true;
        list.appendChild(mine = boardRow(me));
      }
      /* A best in the save (sent to the board at every start, so on today's
         and this week's too) and no row of the player's own: Play Games
         lists only public profiles, and a new one is private. Without a word
         the player takes the best for lost. */
      say(!mine && save.best > 0 ? 'board.private' : rows.length ? '' : 'board.empty');
      paintAvatars(list);
      fetchFresh(list, ask);
      /* the list opens at the top, or with the player's own row in view */
      list.scrollTop = 0;
      if (mine && mine.offsetTop + mine.offsetHeight > list.clientHeight)
        list.scrollTop = mine.offsetTop - list.clientHeight / 2 + mine.offsetHeight / 2;
    }, function () {
      if (ask === boardAsk && currentScreen === 'board') { list.innerHTML = ''; say('board.off'); }
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('.q-opt[data-span]'), function (b) {
    b.addEventListener('click', function () {
      Sfx.click();
      boardSpan = b.getAttribute('data-span');
      buildBoard();
    });
  });

  function commitRun(res, quiet) {
    var wasOpen = freeUnlocked();
    save.runs++;
    /* Snowcap's level: a little more for every fish (1.3.14), in the run's
       own fish so every line and an ad's double count it */
    var lvRide = res.skin || save.equipped, lvFp = perkAt(lvRide, lvOf(save, lvRide)).fishPay || 1;
    lvExtra = lvFp > 1 ? Math.round((res.coins || 0) * (lvFp - 1)) : 0;
    res.coins = (res.coins || 0) + lvExtra;
    /* A marked run has its own scoreboard: stars, not distance. The freeride
       best must not be moved by a course, or a short course would look like
       a bad run forever. */
    var cd = res.course ? courseById(res.course) : null;
    var stars = cd ? courseStars(cd, res) : 0;
    /* The Daily Line keeps its own stars, for today only, and a streak of
       days finished; it never touches the marked lines' board. */
    var streakNow = 0, starPay = 0, threeNow = false;
    if (cd && cd.daily) {
      starPay = dailyStarPay(save.equipped, stars, res.finished, lvOf(save, save.equipped));
      save.fish += starPay;
      var today = dailyKey();
      if (!save.daily || save.daily.key !== today) save.daily = { key: today, stars: 0 };
      if (stars > save.daily.stars) save.daily.stars = stars;
      if (res.finished && save.dailyLast !== today) {
        save.dailyStreak = save.dailyLast === dailyPrevKey(today) ? (save.dailyStreak || 0) + 1 : 1;
        save.dailyLast = today;
        save.dailyDays = (save.dailyDays || 0) + 1;
        save.dailyBest = Math.max(save.dailyBest || 0, save.dailyStreak);
      }
      streakNow = save.dailyLast === today ? save.dailyStreak : 0;
    } else if (cd) {
      threeNow = stars === 3 && (save.courses[cd.id] || 0) < 3;
      if (stars > (save.courses[cd.id] || 0)) save.courses[cd.id] = stars;
    }
    var rushRun = res.mode === 'rush', avRun = res.mode === 'avalanche';
    var mRun = rushRun || avRun;                     // scored in metres
    var beat = !cd && !mRun && res.score > save.best;
    if (beat) save.best = res.score;
    /* every Freeride run goes to the board: its day, its week and its best
       are the board's to keep (it was handed the best of all time) */
    if (!cd && !mRun && res.score > 0 && PLAT.boardScore) PLAT.boardScore(res.score, res);   // the run itself: the shared board checks its metres and seconds
    /* Time Rush is scored in metres, on a board of its own. */
    if (rushRun) {
      beat = res.dist > (save.bestRush || 0);
      if (beat) save.bestRush = res.dist;
      save.totClocks = (save.totClocks || 0) + (res.clocks || 0);
    }
    /* So is Avalanche, on another. */
    if (avRun) {
      beat = res.dist > (save.bestAv || 0);
      if (beat) save.bestAv = res.dist;
      save.totAvRings = (save.totAvRings || 0) + (res.gates || 0);
    }
    save.fish += res.coins || 0;
    save.gold += res.gold || 0;
    /* each event's gifts (or suns), counted in even if it ended while he rode */
    rideEvs.forEach(function (E) { if (E.feats) return; eventAdd(save, E, evRunCount(E, res)); });
    /* ANIME's five feats (events.js): from every run but the tutorial, in
       any mode, while it runs; its stars only lie on the Freeride hill,
       and once its five frames are won they go to the pile to swap */
    if (typeof liveEvents === 'function') liveEvents().forEach(function (E) { if (E.feats) { eventFeats(save, E, res); if (rideEvs.indexOf(E) >= 0) eventAdd(save, E, res.lanterns); } });
    var koiFed = (res.kois > 0 && rideKoi) ? dragonFeed(save, res.kois) : null;
    save.totFish  += res.fish  || 0;
    save.totGold  += res.gold  || 0;
    save.totGates += res.gates || 0;
    save.totJumps += res.jumps || 0;
    /* every tap that turned him, in every run (the owner, 11 Dec 2026: "numarul
       de tap-uri total ... sa fie legata de cont"): in the save, so it goes
       with the save to the player's Play Games or iCloud account */
    save.totTaps += res.taps || 0;
    save.totSaves += res.saved || 0;
    save.bestDist    = Math.max(save.bestDist, res.dist || 0);
    save.bestRunFish = Math.max(save.bestRunFish, res.fish || 0);
    save.finds = Math.min(99, (save.finds || 0) + (res.finds || 0));
    save.totRevives += res.revives || 0;
    save.totRushes  += res.rushes  || 0;
    save.totSmashed += res.smashed || 0;
    save.totForks   += res.forks   || 0;
    /* a rolling boulder broken by the snowball: a medallion's part each,
       three a run at most, kept for the next medallion if none is to make */
    var runParts = res.rollBroken > 0 ? Math.min(3, res.rollBroken) : 0;
    save.med.parts += runParts;
    if (res.course !== 'tutorial') {
      save.bestDry     = Math.max(save.bestDry || 0, res.dry || 0);
      save.bestClean   = Math.max(save.bestClean || 0, res.clean || 0);
      save.bestNoSnow  = Math.max(save.bestNoSnow || 0, res.noSnow || 0);
      save.bestRunGold = Math.max(save.bestRunGold || 0, res.gold || 0);
      save.bestCombo   = Math.max(save.bestCombo || 0, res.comboBest || 0);
      save.totSpans    = (save.totSpans || 0) + (res.spans || 0);
    }
    var taskWon = (res.course === 'tutorial') ? [] : tasksCheck(save, res, dailyKey());
    var rode = (res.skin && SKIN_BY_ID[res.skin]) ? res.skin : save.equipped;
    albumAdd(save, rode, res);                       // the creature that rode it, not one put on since
    var storyWon = albumCheck(save, rode);           // pays its chapters' fish
    var won = achCheck(save);
    store();
    showWon(won, taskWon, storyWon);
    paid = { coins: res.coins || 0, starPay: starPay, gold: res.gold || 0, doubled: false, findFish: 0, findGold: 0, parts: runParts };
    overBits = null;                   // this run's detail line is written below
    showEarned();
    $('over-double').classList.toggle('hidden', !(paid.coins > 0 && canDouble()));
    $('over-board').classList.toggle('hidden', !(boardReady() && !cd && !mRun));
    $('new-best').classList.toggle('hidden', !beat);
    /* What you are carrying into the next one. Spare lives were invisible
       everywhere except the market and the moment you spent one. */
    var lv = $('over-lives'), nLives = save.lives || 0;
    lv.classList.toggle('hidden', nLives <= 0);
    if (nLives > 0) {
      lv.textContent = '';
      for (var li = 0; li < Math.min(5, nLives); li++) {
        var hh = document.createElement('span');
        hh.className = 'heart';
        lv.appendChild(hh);
      }
      var lab = document.createElement('span');
      lab.className = 'over-lives-txt';
      lab.textContent = t('over.lives', { n: nLives });
      lv.appendChild(lab);
    }
    document.querySelector('#screen-over .panel-title-text').textContent =
      t(rushRun ? 'over.timeup' : res.caught ? 'over.caught' : res.finished ? 'over.finish' : 'over.title');
    var st = $('over-stars');
    st.classList.toggle('hidden', !cd);
    if (cd) st.textContent = '★★★☆☆☆'.slice(3 - stars, 6 - stars);
    /* Retry re-runs the same course; on freeride it is a fresh hill. */
    var again = document.querySelector('#screen-over [data-action="play"], #screen-over [data-action="retry"]');
    again.setAttribute('data-action', (cd || mRun) ? 'retry' : 'play');
    again.textContent = t(cd ? 'btn.retry' : 'btn.again');
    /* A line finished: the next one is a tap away, not a trip through the
       menu (asked for by the owner, 17 Nov 2026). It leads, and running
       this one again steps back to a plain button beside it. */
    var ci = -1;
    if (cd && res.finished) for (var cj = 0; cj < COURSES.length; cj++) if (COURSES[cj].id === cd.id) ci = cj;
    var nextLine = ci >= 0 && ci + 1 < COURSES.length && runUnlocked(ci + 1) ? COURSES[ci + 1] : null;
    $('over-next-row').classList.toggle('hidden', !nextLine);
    if (nextLine) {
      $('over-next').setAttribute('data-run', nextLine.id);
      $('over-next-name').textContent = t('course.' + nextLine.id + '.name');
    }
    again.classList.toggle('btn-big', !nextLine);
    again.classList.toggle('btn-green', !nextLine);
    again.classList.toggle('btn-blue', !!nextLine);
    $('over-score').textContent = mRun ? res.dist + '\u00a0' + t('unit.m')
                                          : t('over.points', { n: res.score });
    /* the fish as the purse takes them, the number the HUD showed through
       the run and the line under it says: the early catches paying double
       and the arcs paying too made "fish: 92" stand over "+122 fish" (the
       owner, 23 Nov 2026: one number). The finds opened here and an ad's
       double go into it as well (showEarned). */
    var bits = [res.dist + '\u00a0' + t('unit.m'), t('unit.fish') + ': ' + (res.coins || 0)];
    if (res.gold)  bits.push(t('unit.golden') + ': ' + res.gold);
    if (res.gates) bits.push(t('unit.gates') + ': ' + res.gates);
    if (res.saved) bits.push(t('unit.saves') + ': ' + res.saved);
    if (!cd && !mRun) rideEvs.forEach(function (E) { bits.push(t(E.pick ? 'unit.' + E.pick + 's' : 'unit.gifts') + ': ' + (evRunCount(E, res) || 0)); });
    if (rideKoi && !mRun) bits.push(t('unit.koi') + ': ' + (res.kois || 0));
    if (koiFed && koiFed.dayDone) bits.push(t('egg.fed', { n: dragonState(save).fed, m: DRAGON.days }));
    if (rushRun) bits[0] = t('unit.clocks') + ': ' + (res.clocks || 0);
    if (avRun) bits[0] = t('unit.avrings') + ': ' + (res.gates || 0);
    if (streakNow) bits.push(t('unit.streak', { n: streakNow }));
    $('over-detail').textContent = bits.join('  ·  ');
    overBits = bits;
    lvLine(res, starPay);
    buildFinds(true);
    buildSwap();
    /* Opening the modes is the biggest thing that happens to a new player
       after the tutorial, and it used to be silent: three buttons quietly
       changed colour behind the results. */
    var opened = !wasOpen && freeUnlocked();
    $('over-unlock').classList.toggle('hidden', !opened);
    if (opened) { $('over-unlock').textContent = t('over.unlocked.modes'); justOpened = true; }
    buildGoals(res, cd, stars, beat, mRun, avRun ? save.bestAv : rushRun ? save.bestRush : save.best);
    if (quiet) return;                 // banked on the way to another run: no results
    if (beat) setTimeout(function () {
      celebrateBest($('over-score'), mRun ? res.dist : res.score, mRun ? t('unit.m') : null);
    }, 350);
    Game.pause();
    show('over');
    /* A high point, for the app to ask for a review (native.js). */
    if ((beat || threeNow) && PLAT.goodMoment) PLAT.goodMoment(save.runs);
  }

  /* ------------------------ bursts ---------------------------- */
  /* One canvas over the whole window for the big moments. Each burst runs
     on its own short animation and clears itself when done. */
  var BURST_TONE = { fish: ['#bfe8ff', '#4fb0ea', '150,215,255'],
                     gold: ['#fff1a8', '#f0b020', '255,210,90'],
                     life: ['#ffd0dc', '#ff5a8a', '255,120,170'],
                     part: ['#e4f3fc', '#7fb4dc', '190,225,250'],
                     best: ['#fff1a8', '#ff6b8a', '255,220,120'],
                     skin: ['#f0dcff', '#a35ee8', '200,150,255'],
                     frame: ['#f0dcff', '#a35ee8', '200,150,255'],
                     /* a frame out of a chest, in the colour of how rare it is (17 Dec 2026) */
                     'rar-common':    ['#eef4f8', '#9fb2c0', '205,220,232'],
                     'rar-rare':      ['#d6ecff', '#2f8fe6', '120,190,255'],
                     'rar-epic':      ['#f0dcff', '#a35ee8', '200,150,255'],
                     'rar-legendary': ['#fff1b8', '#ff9f1a', '255,200,90'] };
  var burstRaf = null;
  function screenBurst(kind, x, y) {
    var cv = $('fx-burst'); if (!cv || !cv.getContext) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = window.innerHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var tone = BURST_TONE[kind] || BURST_TONE.fish;
    var confetti = kind !== 'fish';                     // gold, a life and a best throw colour too
    var cols = kind === 'best' ? ['#ffd84a', '#ff6b8a', '#55bdf0', '#45d3a2', '#9a86f4']
                               : [tone[0], tone[1], '#ffffff'];
    var parts = [], i, n = kind === 'best' ? 110 : kind === 'life' ? 90 : 60;
    for (i = 0; i < n; i++) {
      var a = Math.random() * 6.2832, sp = 4 + Math.random() * 9;
      var fromTop = kind === 'best';
      parts.push({ x: fromTop ? Math.random() * w : x, y: fromTop ? -20 - Math.random() * 120 : y,
                   vx: fromTop ? (Math.random() - 0.5) * 3 : Math.cos(a) * sp,
                   vy: fromTop ? 2 + Math.random() * 4 : Math.sin(a) * sp - 3,
                   r: 3 + Math.random() * 5, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
                   col: cols[i % cols.length], shard: !confetti || i % 3 === 0 });
    }
    var T = 0, DUR = kind === 'best' ? 150 : 80;
    if (burstRaf) cancelAnimationFrame(burstRaf);
    (function frame() {
      T++;
      c.clearRect(0, 0, w, h);
      if (kind !== 'best' && T < 40) {                  // rays out of the find
        c.save(); c.translate(x, y); c.rotate(T * 0.03);
        var ra = 0.4 * (1 - T / 40), L = Math.max(w, h);
        for (var k = 0; k < 14; k++) {
          c.rotate(6.2832 / 14);
          c.fillStyle = 'rgba(' + tone[2] + ',' + (ra * (k % 2 ? 0.5 : 1)).toFixed(3) + ')';
          c.beginPath(); c.moveTo(0, 0); c.lineTo(-24, -L); c.lineTo(24, -L); c.closePath(); c.fill();
        }
        c.restore();
      }
      for (var j = 0; j < parts.length; j++) {
        var p = parts[j];
        p.x += p.vx; p.y += p.vy; p.vy += 0.28; p.vx *= 0.985; p.rot += p.vr;
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
        c.globalAlpha = Math.max(0, 1 - T / DUR);
        c.fillStyle = p.col;
        if (p.shard) { c.beginPath(); c.moveTo(-p.r, p.r * 0.5); c.lineTo(0, -p.r * 1.2); c.lineTo(p.r, p.r * 0.4); c.closePath(); c.fill(); }
        else c.fillRect(-p.r, -p.r * 0.4, p.r * 2, p.r * 0.8);
        c.restore();
      }
      if (T < DUR) burstRaf = requestAnimationFrame(frame);
      else { c.clearRect(0, 0, w, h); burstRaf = null; }
    })();
  }
  /* What came out of the find flies into the purse line on the card. */
  function flyPrize(kind) {
    var from = $('find-art'), to = $('over-earned');
    if (!from || !to || to.classList.contains('hidden')) to = $('find-prize');
    if (!from || !to) return;
    var a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    var tone = BURST_TONE[kind] || BURST_TONE.fish, n = kind === 'fish' ? 8 : 5;
    for (var i = 0; i < n; i++) (function (i) {
      var d = document.createElement('div');
      d.className = 'fly-dot';
      d.style.left = (a.left + a.width / 2 + (Math.random() - 0.5) * 40) + 'px';
      d.style.top = (a.top + a.height / 2 + (Math.random() - 0.5) * 40) + 'px';
      d.style.background = 'radial-gradient(circle at 35% 30%, #fff, ' + tone[1] + ')';
      document.body.appendChild(d);
      setTimeout(function () {
        d.style.transform = 'translate(' + (b.left + b.width / 2 - parseFloat(d.style.left)) + 'px,' +
                            (b.top + b.height / 2 - parseFloat(d.style.top)) + 'px) scale(.5)';
        d.style.opacity = '0.2';
      }, 30 + i * 60);
      setTimeout(function () { d.remove(); }, 900 + i * 60);
    })(i);
    setTimeout(function () { to.classList.remove('bump'); void to.offsetWidth; to.classList.add('bump'); }, 760);
  }
  /* A new best: confetti down the whole screen and the number counting up. */
  function celebrateBest(el, value, unit) {
    screenBurst('best', 0, 0);
    if (Sfx.fanfare) Sfx.fanfare();
    buzz([40, 40, 40, 40, 90]);
    var T = 0, DUR = 48;
    (function tick() {
      T++;
      var v = Math.round(value * (1 - Math.pow(1 - T / DUR, 3)));
      el.textContent = unit ? v + ' ' + unit : t('over.points', { n: v });
      if (T < DUR) requestAnimationFrame(tick);
    })();
  }

  /* ------------------------ what is next ---------------------- */
  /* One or two things to go back for, with how close you are: the best you
     did not beat, the star you did not get, the creature you are saving
     for. A results card that only says what happened gives no reason to
     press Ride again. */
  function buildGoals(res, cd, stars, beat, rushRun, bestOf) {
    var box = $('over-goals'), goals = [];
    if (cd && stars < 3 && res.fishTotal) {
      var need = Math.round(res.fishTotal * (stars < 2 ? 0.40 : 0.75));
      if (!res.finished) goals.push({ txt: t('goal.finish'), p: 0 });
      else if (need > res.fish) goals.push({ txt: t('goal.star', { n: need - res.fish }), p: res.fish / need });
    } else if (!cd && !beat) {
      var bestV = bestOf || 0, cur = rushRun ? res.dist : res.score;
      if (bestV > 0 && cur < bestV)
        goals.push({ txt: t(rushRun ? 'goal.bestm' : 'goal.best', { n: bestV - cur }), p: cur / bestV });
    }
    var sk = nextSkin();
    if (sk) {
      var have = sk.currency === 'gold' ? save.gold : save.fish;
      var nm = t('skin.' + sk.id + '.name', null, sk.name);
      if (have >= sk.price) goals.push({ txt: t('goal.canbuy', { s: nm }), p: 1, buy: true });
      else goals.push({ txt: t(sk.currency === 'gold' ? 'goal.skingold' : 'goal.skin',
                               { n: sk.price - have, s: nm }), p: have / sk.price });
    }
    box.textContent = '';
    box.classList.toggle('hidden', !goals.length);
    goals.slice(0, 2).forEach(function (g) {
      var row = document.createElement('div');
      row.className = 'goal' + (g.buy ? ' goal-buy' : '');
      var tx = document.createElement('div'); tx.className = 'goal-txt'; tx.textContent = g.txt;
      var bar = document.createElement('div'); bar.className = 'goal-bar';
      var fill = document.createElement('i');
      fill.style.width = Math.round(Math.max(0.04, Math.min(1, g.p)) * 100) + '%';
      bar.appendChild(fill);
      row.appendChild(tx); row.appendChild(bar);
      box.appendChild(row);
    });
  }

  /* ---- an event's leftovers, swapped for fish (events.js swapOffer) ----
     Every prize of an event taken, what Freeride still lays for it goes to
     a pile; after the run the results ask (the owner, 10 Dec 2026: "sa iti
     zica 'ai 40 de cadouri - vrei sa le schimbi pe x pesti?'"). Left, the
     pile waits for the next run or the event's page. */
  function swapWhat(list) {
    var parts = list.map(function (it) { return t('ev.stage' + evPick(it.ev), { n: it.n }).replace(String(it.n), num(it.n)); });
    return parts.length > 1 ? parts.slice(0, -1).join(', ') + t('swap.and') + parts[parts.length - 1] : parts[0] || '';
  }
  function buildSwap() {
    var box = $('over-swap'); if (!box) return;
    var o = typeof swapOffer === 'function' ? swapOffer(save) : { fish: 0, list: [] };
    box.classList.toggle('hidden', !o.fish);
    if (!o.fish) return;
    var sb = box.querySelector('[data-action="swap"]'); if (sb) sb.classList.remove('hidden');
    $('swap-text').textContent = t('swap.ask', { what: swapWhat(o.list), n: o.fish }).replace(String(o.fish), num(o.fish));
  }
  function doSwap(el) {
    var got = swapAll(save);
    if (!got) return;
    store(); Sfx.gold(); buzz(28);
    var r = el.getBoundingClientRect();
    screenBurst('best', r.left + r.width / 2, r.top + r.height / 2);
    /* on the results the box says what it gave, its button gone */
    if (currentScreen === 'over') { $('swap-text').textContent = t('swap.done', { n: got }).replace(String(got), num(got)); el.classList.add('hidden'); }
    if (currentScreen === 'event') buildEvent();
    refreshModes();
  }

  /* ------------------------ frozen finds --------------------- */
  function buildFinds(reset) {
    var box = $('over-finds'), n = save.finds || 0, prize = $('find-prize');
    if (reset) { prize.classList.add('hidden'); findBroken = false; }
    /* Opening the last find empties the stock, and the box used to go with
       it — on the very frame the prize was written into it, so the player
       saw the ice break and never learned what was inside. It stays while
       a prize is showing; only the count and the button go. */
    var showing = !prize.classList.contains('hidden');
    box.classList.toggle('hidden', n <= 0 && !showing);
    if (n <= 0 && !showing) return;
    $('find-count').classList.toggle('hidden', n <= 0);
    $('find-count').textContent = t('find.have', { n: n });
    var btn = box.querySelector('[data-action="open-find"]');
    btn.classList.toggle('hidden', n <= 0);
    btn.textContent = t(opening ? 'find.skip' : reset ? 'find.open' : 'find.again');
    /* It was disabled for the length of the opening (and once never turned
       back on, so the second could not be opened); since 14 Dec 2026 it
       says Skip then instead, and skips. */
    btn.disabled = false;
    /* with none left, the broken one stays as it fell */
    /* and while one lies broken with its prize, the next waits off stage
       (1.3.4: drawn at once in its place, the prize seemed to come out of
       the next one); it drops in when it is asked for */
    if (n > 0 && Game.drawFindPreview && !findBroken) Game.drawFindPreview($('find-art'), 200);
  }

  var opening = false, findBroken = false, findAnim = null, findDrop = null, findSkipAt = 0;
  /* While one is being cracked open its button says Skip, and skips (the
     owner, 14 Dec 2026). */
  function findBtnSkip() {
    var b = $('over-finds').querySelector('[data-action="open-find"]');
    if (b) { b.textContent = t('find.skip'); b.disabled = false; }
  }
  function openFind() {
    if (opening) { skipFind(); return; }
    if ((save.finds || 0) <= 0) return;
    /* a second tap just after a skip is the same hurry, not a wish for the
       next one: the prize is read first */
    if (Date.now() - findSkipAt < 450) return;
    if (findBroken) {                                 // the next one drops into the place of the broken one first
      findBroken = false; opening = true;
      findBtnSkip();
      var art = $('find-art');
      $('find-prize').classList.add('hidden'); sellButton('find-sell');
      if (Game.drawFindPreview) Game.drawFindPreview(art, 200);
      art.classList.remove('find-drop'); void art.offsetWidth; art.classList.add('find-drop');
      Sfx.click();
      findDrop = setTimeout(function () { findDrop = null; opening = false; openFind(); }, 460);
      return;
    }
    save.finds--;
    /* Counted when it is cracked open, not when it is picked up: the
       trophy is for opening them. */
    save.totFinds = (save.totFinds || 0) + 1;
    var total = 0, i;
    /* a medallion's part now and then, always (FIND_PART) */
    var prizes = FIND_PRIZES.concat([FIND_PART]);
    for (i = 0; i < prizes.length; i++) total += prizes[i].w;
    var roll = Math.random() * total, pick = prizes[0];
    for (i = 0; i < prizes.length; i++) {
      roll -= prizes[i].w;
      if (roll <= 0) { pick = prizes[i]; break; }
    }
    var msg;
    if (pick.kind === 'part') { save.med.parts++; msg = t('find.part', { n: medCount(save.med.parts) }); }
    else if (pick.kind === 'fish') { save.fish += pick.n; paid.findFish += pick.n; msg = t('find.fish', { n: pick.n }); }
    else if (pick.kind === 'gold') { save.gold += pick.n; paid.findGold += pick.n; msg = t('find.gold', { n: pick.n }); }
    else {
      /* A life you cannot carry is offered for sale (1.3.4, the owner) */
      if ((save.lives || 0) < LIFE_CAP) { save.lives = (save.lives || 0) + 1; msg = t('find.life'); }
      else { lifeSale = 'find'; msg = t('life.full', { m: LIFE_CAP }); }
    }
    /* The prize is decided here and banked here; the engine only plays the
       opening. Hold the words back until the shell actually breaks — the
       whole point is the moment, and text that appears on the click gives
       the answer away before anything happens. */
    var p = $('find-prize'), btn = $('over-finds').querySelector('[data-action="open-find"]');
    p.classList.add('hidden');
    opening = true;
    findBtnSkip();
    achCheck(save);
    store();
    var kind = pick.kind;
    if (Sfx.charge) Sfx.charge(); else Sfx.bubble();
    buzz(20);
    function onBreak() {
      if (Sfx.boom) Sfx.boom();
      Sfx.gold();
      buzz(kind === 'life' ? [60, 40, 60, 40, 120] : kind === 'gold' ? [50, 30, 90] : [40, 30, 50]);
      var r = $('find-art').getBoundingClientRect();
      screenBurst(kind, r.left + r.width / 2, r.top + r.height / 2);
      var fb = $('over-finds'); fb.classList.remove('find-shake'); void fb.offsetWidth; fb.classList.add('find-shake');
    }
    if (Game.playFindOpen) {
      findAnim = Game.playFindOpen($('find-art'), 200, kind, function () { finish(); }, onBreak, { n: pick.n, part: save.med.parts });
    } else { onBreak(); finish(); }

    function finish() {
      opening = false; findBroken = true; findAnim = null;
      p.textContent = msg;
      p.classList.remove('hidden');
      sellButton('find-sell');
      /* restart the reveal even when the same prize comes up twice */
      p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
      buildFinds(false);
      /* the prize is a line more than the panel was measured with */
      fitScreen();
      flyPrize(kind);
      /* and the line under the score takes it as the prize lands there */
      if (kind !== 'life') setTimeout(showEarned, 760);
    }
  }

  /* Skip, or a tap on the results while one is being cracked open, goes
     straight to what was inside (the owner, 14 Dec 2026). The tap is taken
     anywhere but on a button, which has its own say. One still dropping
     into place is cracked at once. */
  function skipFind() {
    if (!opening) return;
    if (findDrop) {
      clearTimeout(findDrop); findDrop = null; opening = false;
      $('find-art').classList.remove('find-drop');
      openFind();
    }
    if (findAnim && findAnim.skip) findAnim.skip();
    findSkipAt = Date.now();
  }
  $('screen-over').addEventListener('pointerdown', function (e) {
    if (opening && !(e.target.closest && e.target.closest('button, a'))) skipFind();
  });

  /* -------------------------- actions ------------------------ */
  function act(name, el) {
    switch (name) {
      case 'play':
        /* "Give up and start over" from the pause screen starts over the
           thing you were riding. It always started Freeride, so giving up
           on First Light dropped you onto a different hill — and in the
           tutorial, with Freeride still shut, into the Known Lines list
           with the lesson left hanging behind it. */
        /* given up: the run is banked and its results shown, as an end
           (1.3.4: it used to be thrown away, the best with it) */
        if (currentScreen === 'pause') {
          var gu = Game.giveUp ? Game.giveUp() : null;
          if (gu && gu.course !== 'tutorial') { Sfx.click(); commitRun(gu); break; }
          if (lastCourse || lastMode) { Sfx.click(); ride(lastCourse, lastMode); break; }
        }
        if (!freeUnlocked()) { Sfx.click(); show('runs'); break; }
        Sfx.click(); ride(null); break;
      case 'use-life':   useLife(); break;
      case 'ad-life':    Sfx.click(); adLife(); break;
      case 'ad-double':  Sfx.click(); adDouble(); break;
      case 'board':
        Sfx.click();
        if (PLAT.boardFresh) PLAT.boardFresh();         // opened: everything on it fetched afresh
        if (PLAT.boardTop) { shopBack = currentScreen; show('board'); }
        else if (PLAT.boardShow) PLAT.boardShow();
        break;
      case 'open-find':  openFind(); break;
      case 'no-life':    Sfx.click(); noLife(); break;
      case 'help':       Sfx.click(); show('help'); break;
      case 'tutorial':   Sfx.click(); ride('tutorial'); break;
      case 'daily':
        if (!freeUnlocked()) { Sfx.click(); show('runs'); break; }
        Sfx.click(); ride('daily'); break;
      case 'rush':
        if (!freeUnlocked()) { Sfx.click(); show('runs'); break; }
        Sfx.click(); ride(null, 'rush'); break;
      case 'avalanche':
        if (!freeUnlocked()) { Sfx.click(); show('runs'); break; }
        Sfx.click(); ride(null, 'avalanche'); break;
      case 'tut-skip':   Sfx.click(); skipTutorial(); break;
      case 'tut-first':  Sfx.click(); ride(COURSES[0].id); break;
      case 'shop':
        /* 1.3.6 (the owner): no Market while a run waits behind the title.
           What was bought there could not reach the run anyway (1.3.5,
           carryOn), and buying a life that then did not show up looked
           like a bug; now it says why and stays shut. */
        if (Game.isRunning() && Game.isPaused()) { Sfx.click(); marketWait(); break; }
        Sfx.click(); shopBack = currentScreen; show('shop'); break;
      case 'settings':   Sfx.click(); shopBack = currentScreen; show('settings'); break;
      case 'profile':    Sfx.click(); show('profile'); fitScreen(); break;
      case 'trophies':   Sfx.click(); shopBack = currentScreen; show('ach'); break;
      case 'runs':       Sfx.click(); shopBack = currentScreen; show('runs'); break;
      case 'modes':      Sfx.click(); show('modes'); break;
      case 'event':      Sfx.click(); evOpen = el && el.getAttribute('data-ev') || null; show('event'); break;
      case 'dragon':     Sfx.click(); show('dragon'); break;
      case 'hatch':      hatchEgg(); break;
      case 'egg-ride':   Sfx.click(); save.equipped = 'dragon'; applyLook(); store(); ride(null); break;
      case 'egg-go':     Sfx.click(); ride('sakura'); break;
      case 'egg-story':  Sfx.click(); openComic('dragon', function () { show('dragon'); }); break;
      case 'retry':      Sfx.click(); ride(lastCourse, lastMode); break;
      case 'next-line':  Sfx.click(); ride($('over-next').getAttribute('data-run')); break;
      case 'close-sheet': Sfx.click(); closeSheet(); break;
      case 'gift-step':  giftNext(); break;
      case 'medals':      Sfx.click(); if (sheetSkin) openMedals(sheetSkin); break;
      case 'med-make':    medDo('make', el); break;
      case 'med-put':     medDo('put', el); break;
      case 'med-off':     medDo('off', el); break;
      case 'xfer-out':   Sfx.click(); xferOut(); break;
      case 'xfer-in':    Sfx.click(); xferIn(); break;
      case 'gift':       openGift(); break;
      case 'sell-life':  if (el) sellLife(el); break;
      case 'swap':       if (el) doSwap(el); break;
      case 'lang':       Sfx.click(); buildLangs(); $('sheet-lang').classList.remove('hidden'); break;
      case 'back-title':
        Sfx.click();
        if (currentScreen === 'comic') { finishComic(); break; }   // the arrow and Esc leave a comic
        /* The back arrow and Esc close an open window before they leave
           the screen under it. */
        if (closeSheet()) break;
        if (currentScreen === 'event' || currentScreen === 'dragon') { show('modes'); break; }   // an event is opened from the modes
        /* Leaving the market puts you back where you opened it from, so
           browsing between runs does not throw away the end card. */
        if ((currentScreen === 'shop' || currentScreen === 'settings' ||
             currentScreen === 'ach' || currentScreen === 'runs' || currentScreen === 'board') &&
            (shopBack === 'over' || shopBack === 'pause' ||
             (shopBack === 'shop' && currentScreen === 'ach'))) {   // Trophies opened from Aurora's window
          var back = shopBack; shopBack = null; show(back); break;
        }
        /* A paused run is never thrown away by walking around the menus.
           The market is where lives and animals come from, so pausing in
           order to go shopping has to be a normal thing to do — and the
           first version of this guard only checked the pause screen, so
           pause -> Menu -> Market -> Back still destroyed the run.
           Nothing ends a run but finishing it, crashing out of it, or
           starting another. */
        if (Game.isRunning() && Game.isPaused()) {
          shopBack = null; show('title'); break;
        }
        shopBack = null; Game.stop(); show('title'); break;
      case 'resume':     Sfx.click(); carryOn(); break;
      case 'continue':
        if (!Game.isRunning()) { show('title'); break; }
        Sfx.click(); carryOn(); break;
    }
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-action]') : null;
    if (t) act(t.getAttribute('data-action'), t);
  });
  $('btn-menu').addEventListener('click', function (e) {
    e.stopPropagation();
    if (!Game.isRunning() || Game.isPaused()) return;
    Sfx.click(); Game.pause(); show('pause');
  });

  /* ----------------------- audio toggles --------------------- */
  /* ---- graphics ----
     What the player chose for effects and sharpness is in the save, like
     the sound. What auto settled on is the device's own and stays on it,
     in localStorage outside the save (never inside Playables, where the SDK
     is the only store; there auto starts over each time): the tier the
     picture came down to on this device, and when. */
  var Q_KEY = 'icedash-quality', WEEK = 7 * 864e5;
  /* 0 high, 1 medium, 2 low, and for effects 3, Off */
  function gfxLvl(v, fx) { return v === 0 || v === 1 || v === 2 || (fx && v === 3) ? v : 'auto'; }
  /* Where nothing has been chosen yet: the Android app starts every phone at
     the lowest level (the owner's choice, 28 Oct 2026; native.js says so
     through PLAT.gfxDefault), the web and Playables at Auto. A level chosen
     in Settings is kept, and so is a save that already has one. Read
     straight from window: the save is built before PLAT is. */
  function gfxDefault() {
    var d = (window.ICEDASH_PLATFORM || {}).gfxDefault;
    return { fx: d ? gfxLvl(d.fx, true) : 'auto', res: d ? gfxLvl(d.res) : 'auto' };
  }
  function qKeep(tier) {
    try { localStorage.setItem(Q_KEY, JSON.stringify({ tier: tier, t: Date.now() })); } catch (e) {}
  }
  function qRecord() {
    try {
      var r = JSON.parse(localStorage.getItem(Q_KEY) || 'null');
      if (!r || typeof r.tier !== 'number') return 0;
      var tier = Math.max(0, r.tier | 0);
      /* A week on, one tier up again, to see: a phone that was only hot or
         busy that day is not held down for good. Too much still, and it
         comes back down in two seconds. */
      if (tier > 0 && !(Date.now() - (r.t || 0) < WEEK)) { tier--; qKeep(tier); }
      return tier;
    } catch (e) { return 0; }
  }
  /* The two lists show what is chosen; with Auto chosen, its line says the
     level Auto is using now, "Auto · Medium". */
  var Q_NAMES = ['q.high', 'q.mid', 'q.low', 'q.off'];
  function syncQuality() {
    var now = Game.qualityNow();
    Array.prototype.forEach.call(document.querySelectorAll('.q-sel[data-q]'), function (sel) {
      var q = sel.getAttribute('data-q'), want = save.gfx[q];
      sel.value = String(want);
      var auto = sel.querySelector('option[value="auto"]');
      auto.textContent = want === 'auto' ? t('q.auto') + ' · ' + t(Q_NAMES[now[q]]) : t('q.auto');
    });
  }
  function applyGfx(tier) { Game.quality(save.gfx, tier); syncQuality(); }
  Game.onQualityStep(function (tier) { qKeep(tier); syncQuality(); });
  Array.prototype.forEach.call(document.querySelectorAll('.q-sel[data-q]'), function (sel) {
    sel.addEventListener('change', function () {
      var v = sel.value;
      save.gfx[sel.getAttribute('data-q')] = v === 'auto' ? 'auto' : +v;
      store(); Sfx.click(); applyGfx();
    });
  });
  /* The pause button on the right, or on the left for a left thumb (the
     owner, 17 Dec 2026: "persoana joaca cu mana stanga sau dreapta"). Set
     on the button each time a run's HUD comes up, so a save taken from the
     cloud later is followed too. */
  function pauseSide() { $('btn-menu').classList.toggle('pause-left', !!save.pauseLeft); }
  $('set-pause').addEventListener('change', function () {
    save.pauseLeft = this.value === 'left';
    store(); Sfx.click(); pauseSide();
  });

  function syncToggles() {
    [['t-sfx', 't-sfx2', save.sfx], ['t-music', 't-music2', save.music],
     ['t-vib', 't-vib2', save.vibrate]].forEach(function (g) {
      [$(g[0]), $(g[1])].forEach(function (el) {
        if (!el) return;
        el.classList.toggle('on', g[2]);
        el.setAttribute('aria-pressed', g[2] ? 'true' : 'false');
      });
    });
  }
  function toggleSfx()  { save.sfx = !save.sfx; store(); Sfx.sound(save.sfx); syncToggles(); if (save.sfx) Sfx.click(); }
  function toggleMusic(){ save.music = !save.music; store(); Sfx.unlock(); Sfx.music(save.music); syncToggles(); }
  ['t-sfx','t-sfx2'].forEach(function (id) { var e = $(id); if (e) e.addEventListener('click', toggleSfx); });
  ['t-music','t-music2'].forEach(function (id) { var e = $(id); if (e) e.addEventListener('click', toggleMusic); });
  function toggleVib() { save.vibrate = !save.vibrate; store(); syncToggles(); if (save.vibrate) buzz(30); }
  var tv = $('t-vib');
  if (tv) {
    tv.addEventListener('click', toggleVib);
    /* No vibration motor to drive (an iPhone, a desktop without one): no
       switch for it either, rather than a switch that does nothing. */
    if (!canBuzz()) tv.classList.add('hidden');
  }

  /* ------------------------- vibration ----------------------- */
  function canBuzz() { return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'; }
  var lastBuzz = 0;
  function buzz(pattern) {
    if (!save.vibrate || !canBuzz()) return;
    var now = Date.now();
    if (now - lastBuzz < 70) return;              // never a continuous rattle
    lastBuzz = now;
    try { navigator.vibrate(pattern); } catch (e) {}
  }
  /* What each moment feels like: a crash is the heaviest, a ring the
     lightest. Short on purpose — a tap game is held for minutes. */
  var BUZZ = { crash: [60, 40, 90], caught: [90, 50, 140], perfect: [12, 30, 18], /* no buzz on a golden fish (the owner, 22 Nov 2026) */ find: [20, 30, 20], rush: [30, 20, 30],
               clock: 16, ring: 12, save: [40, 30, 40], land: 24, close: 18, razor: [10, 24, 16],
               finish: [30, 40, 60], timeup: [80] };
  function onFx(e) { if (BUZZ[e] !== undefined) buzz(BUZZ[e]); }

  /* ---------------------------- shop ------------------------- */
  var shopBack = null;

  /* The purse: two pills, each the currency's own fish and the amount.
     As one line of text the two sums ran together into one number. */
  function wallet() {
    [['wallet-fish', 'fish', save.fish], ['wallet-gold', 'gold', save.gold]].forEach(function (w) {
      var el = $(w[0]);
      el.textContent = '';
      el.appendChild(coin(w[1], 30));
      var b = document.createElement('b');
      b.textContent = num(w[2]);
      el.appendChild(b);
      el.setAttribute('aria-label', w[2] + ' ' + t('cur.' + w[1], { n: w[2] }));
    });
    purseSnow();
  }
  /* ---- the game's snow (the owner, 20 Nov 2026) ----
     First made for the Market's purse, then put on everything that wears
     snow: the coloured buttons, the purse and the event's table. Drawn for
     each thing as it is, in one piece: down each rounded corner it follows
     the rim, thin low down and thicker over the top; along the top a row of
     round lumps like small snowballs pressed together; under it a softer,
     packed layer, a little bluer, with a wavy seam; rounded scallops and a
     few drops on its lower edge and small icicles of clear ice; a quiet
     grain, glints and crystals; a soft shadow. Sized from the thing's
     height (a small button gets thinner snow), drawn once a size and kept,
     and drawn again when the thing changes size. */
  var snowPics = {};
  function snowPic(W, Hc, rad) {
    var k = Math.max(0.5, Math.min(1.15, Hc / 56)), r = Math.max(4, Math.min(rad, Hc / 2));
    var key = W + 'x' + Hc + 'x' + Math.round(r) + 'x' + k.toFixed(2);
    if (snowPics[key]) return snowPics[key];
    var T = Math.round(10 * k), ox = 4, VW = W + ox * 2, n = Math.max(60, Math.min(420, Math.round(W * 0.9)));
    var icMax = Math.min(7.5 * k, Hc * 0.13), VH = T + r + 4 + icMax;
    var arc = Math.PI * r * 0.36, flat = W - 2 * r, L = 2 * arc + flat, out = [], inn = [];
    function rim(d) {                           // a point on the top edge, d along it from the left end
      var a;
      if (d < arc) { a = Math.PI * (1.2 + 0.3 * d / arc); return [ox + r + Math.cos(a) * r, T + r + Math.sin(a) * r, a]; }
      if (d > arc + flat) { a = Math.PI * (1.5 + 0.3 * (d - arc - flat) / arc); return [ox + W - r + Math.cos(a) * r, T + r + Math.sin(a) * r, a]; }
      return [ox + r + (d - arc), T, Math.PI * 1.5];
    }
    var bumps = Math.max(5, Math.round(L / (9 * k))), sc = Math.max(6, Math.round(L / (6.5 * k)));
    for (var i = 0; i <= n; i++) {
      var u = i / n, d = u * L, p = rim(d), nx = Math.cos(p[2]), ny = Math.sin(p[2]);
      var edge = Math.min(1, Math.min(d, L - d) / (arc + 10 * k));            // thin at the ends
      var bf = u * bumps, bi = Math.floor(bf), fr = bf - bi;
      var bs = 0.75 + 0.5 * Math.abs(Math.sin(bi * 2.39 + 0.5));
      var lump = 2.6 * k * bs * Math.sqrt(Math.max(0, 1 - Math.pow(2 * fr - 1, 2)));
      var th = 1.5 * k + 5 * k * edge + lump * (0.45 + 0.55 * edge);
      out.push([p[0] + nx * th, p[1] + ny * th]);
      var sf = u * sc + 0.5, sfr = sf - Math.floor(sf);
      var scallop = 1.3 * k * Math.sqrt(Math.max(0, 1 - Math.pow(2 * sfr - 1, 2)));
      var drop = Math.pow(Math.max(0, Math.sin(d / k * 0.19 + 1.3)), 10) * 3.8 * k;
      var drip = edge * (0.8 * k + scallop + drop);
      inn.push([p[0] - nx * (1.2 * k + drip), p[1] - ny * (1.2 * k + drip)]);
    }
    function f1(v) { return v.toFixed(1); }
    function smooth(pts, move) {               // a smooth line through the points
      var dd = (move ? 'M' : 'L') + f1(pts[0][0]) + ' ' + f1(pts[0][1]);
      for (var j = 1; j < pts.length - 1; j++)
        dd += 'Q' + f1(pts[j][0]) + ' ' + f1(pts[j][1]) + ' ' + f1((pts[j][0] + pts[j + 1][0]) / 2) + ' ' + f1((pts[j][1] + pts[j + 1][1]) / 2);
      var q = pts[pts.length - 1]; return dd + 'L' + f1(q[0]) + ' ' + f1(q[1]);
    }
    var shape = smooth(out, true) + smooth(inn.slice().reverse(), false) + 'Z';
    var e0 = Math.round(n * 0.1), e1 = n - e0;
    var crest = smooth(out.slice(e0, e1).map(function (q) { return [q[0], q[1] + 1.6 * k]; }), true);
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var seam = out.map(function (q, m) {
      var r2 = inn[m], w2 = 0.5 + 0.06 * Math.sin(m / n * L / 20 + 0.8);
      return [q[0] + (r2[0] - q[0]) * w2, q[1] + (r2[1] - q[1]) * w2];
    });
    var s0 = Math.round(n * 0.06), s1 = n - s0;
    var tex = "<path d='" + smooth(seam, true) + smooth(inn.slice().reverse(), false) + "Z' fill='rgba(150,192,228,.24)'/>" +
      "<path d='" + smooth(seam.slice(s0, s1), true) + "' fill='none' stroke='rgba(120,165,205,.35)' stroke-width='" + f1(0.7 * k) + "'/>" +
      "<path d='" + smooth(seam.slice(s0, s1).map(function (q) { return [q[0], q[1] - 0.9 * k]; }), true) + "' fill='none' stroke='%23fff' stroke-width='" + f1(0.8 * k) + "' opacity='.85'/>";
    var step = Math.max(1, Math.round(n / bumps));
    for (var lk = 0; lk < n; lk += step) {
      var lq = out[lk], lr = inn[lk];
      tex += "<ellipse cx='" + f1((lq[0] + lr[0]) / 2 - k) + "' cy='" + f1(lq[1] + 2.4 * k) + "' rx='" + f1((2.6 + rnd() * 2) * k) +
             "' ry='" + f1(1.3 * k) + "' fill='%23fff' opacity='" + (0.45 + rnd() * 0.3).toFixed(2) + "'/>";
    }
    for (var gk = 0; gk < L / 3; gk++) {
      var gi = Math.min(n, Math.round(rnd() * n)), gt = 0.25 + rnd() * 0.6;
      var gx = out[gi][0] + (inn[gi][0] - out[gi][0]) * gt + (rnd() - 0.5) * 2, gy = out[gi][1] + (inn[gi][1] - out[gi][1]) * gt;
      tex += "<circle cx='" + f1(gx) + "' cy='" + f1(gy) + "' r='" + ((0.25 + rnd() * 0.45) * k).toFixed(2) + "' fill='" + (rnd() < 0.55 ? "rgba(120,165,205,.45)" : "%23fff") + "'/>";
    }
    var crys = Math.max(2, Math.round(L / 50));
    for (var ck = 0; ck < crys; ck++) {
      var cq = out[Math.round((0.1 + 0.8 * (ck + 0.3 + rnd() * 0.4) / crys) * n)], cx2 = cq[0], cy2 = cq[1] + 3 * k, cs = (1.3 + rnd() * 0.6) * k;
      tex += "<path d='M" + f1(cx2) + ' ' + f1(cy2 - cs) + 'Q' + f1(cx2) + ' ' + f1(cy2) + ' ' + f1(cx2 + cs) + ' ' + f1(cy2) + 'Q' + f1(cx2) + ' ' + f1(cy2) + ' ' + f1(cx2) + ' ' + f1(cy2 + cs) +
             'Q' + f1(cx2) + ' ' + f1(cy2) + ' ' + f1(cx2 - cs) + ' ' + f1(cy2) + 'Q' + f1(cx2) + ' ' + f1(cy2) + ' ' + f1(cx2) + ' ' + f1(cy2 - cs) + "Z' fill='%23fff' opacity='.9'/>";
    }
    var ice = '', ni = Math.max(2, Math.round(L / 34));
    for (var ik = 0; ik < ni; ik++) {
      var q = inn[Math.round((0.14 + 0.72 * (ik + 0.5) / ni + (rnd() - 0.5) * 0.04) * n)];
      var iw = (1.6 + (ik % 3) * 0.4) * k, ih = Math.min(icMax, (5.5 + ((ik * 7) % 5) * 1.1) * k);
      ice += "<path d='M" + f1(q[0] - iw) + ' ' + f1(q[1] - 0.6 * k) + 'Q' + f1(q[0]) + ' ' + f1(q[1] + ih * 0.5) + ' ' + f1(q[0]) + ' ' + f1(q[1] + ih) +
             'Q' + f1(q[0]) + ' ' + f1(q[1] + ih * 0.5) + ' ' + f1(q[0] + iw) + ' ' + f1(q[1] - 0.6 * k) + "Z' fill='url(%23ic)' stroke='rgba(90,140,185,.35)' stroke-width='" + f1(0.4 * k) + "'/>";
    }
    var glints = '';
    [0.3, 0.62, 0.81].forEach(function (g, m) { var q2 = out[Math.round(g * n)]; glints += "<circle cx='" + f1(q2[0] + 2 * k) + "' cy='" + f1(q2[1] + 3.2 * k) + "' r='" + f1((m ? 0.7 : 0.9) * k) + "' fill='%23d6ecfb'/>"; });
    /* its shadow, drawn here in the picture with no filter of any kind (10
       Dec 2026): as a CSS drop-shadow Chrome drew bits of it out of place,
       and as an SVG blur it drew it in square blocks on a 3x phone (the
       owner's screenshot). Three copies of the shape, lower and fainter,
       make the soft edge. */
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + VW + ' ' + f1(VH) + "'>" +
      "<linearGradient id='g' x2='0' y2='1'><stop offset='0' stop-color='%23fff'/><stop offset='.55' stop-color='%23eef7fd'/><stop offset='1' stop-color='%23bcd6ea'/></linearGradient>" +
      "<linearGradient id='ic' x2='0' y2='1'><stop offset='0' stop-color='%23f4fbff'/><stop offset='1' stop-color='rgba(170,215,245,.55)'/></linearGradient>" +
      "<path d='" + shape + "' fill='rgba(0,30,80,.06)' transform='translate(0 " + f1(4.4 * k) + ")'/>" +
      "<path d='" + shape + "' fill='rgba(0,30,80,.09)' transform='translate(0 " + f1(3.3 * k) + ")'/>" +
      "<path d='" + shape + "' fill='rgba(0,40,90,.22)' transform='translate(0 " + f1(2.2 * k) + ")'/>" +
      "<path d='" + shape + "' fill='url(%23g)' stroke='rgba(70,110,150,.4)' stroke-width='" + f1(0.8 * k) + "' stroke-linejoin='round'/>" +
      "<clipPath id='c'><path d='" + shape + "'/></clipPath><g clip-path='url(%23c)'>" + tex + '</g>' + ice +
      "<path d='" + crest + "' fill='none' stroke='%23fff' stroke-width='" + f1(1.4 * k) + "' stroke-linecap='round' opacity='.95'/>" + glints + '</svg>';
    return (snowPics[key] = { url: 'url("data:image/svg+xml,' + svg.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/"/g, "'") + '")',
                              w: VW, h: VH, x: ox, y: T });
  }
  function snowOn(el) {
    var W = Math.round(el.offsetWidth), Hc = Math.round(el.offsetHeight);
    if (!W || !Hc) return;
    var cs = getComputedStyle(el), rad = parseFloat(cs.borderTopLeftRadius) || 0;
    var P = snowPic(W, Hc, rad), bl = parseFloat(cs.borderLeftWidth) || 0, bt = parseFloat(cs.borderTopWidth) || 0;
    el.style.setProperty('--sc', P.url);
    el.style.setProperty('--sc-w', P.w + 'px');
    el.style.setProperty('--sc-h', P.h.toFixed(1) + 'px');
    el.style.setProperty('--sc-x', (-P.x - bl) + 'px');
    el.style.setProperty('--sc-y', (-P.y - bt) + 'px');
  }
  var SNOWY = '.btn, #screen-shop .wallet, .ev-frame, .pcard.hero';
  var snowRO = window.ResizeObserver ? new ResizeObserver(function (es) { es.forEach(function (e) { snowOn(e.target); }); }) : null;
  function snowWatch(el) {
    if (el.__snow) return;
    el.__snow = 1;
    if (snowRO) snowRO.observe(el); else snowOn(el);
  }
  function snowAll(root) {
    if (root.matches && root.matches(SNOWY)) snowWatch(root);
    if (root.querySelectorAll) Array.prototype.forEach.call(root.querySelectorAll(SNOWY), snowWatch);
  }
  snowAll(document);
  if (window.MutationObserver) new MutationObserver(function (ms) {
    ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (nd) { if (nd.nodeType === 1) snowAll(nd); }); });
  }).observe(document.body, { childList: true, subtree: true });
  function purseSnow() { var el = document.querySelector('#screen-shop .wallet'); if (el) snowOn(el); }

  function owns(id) { return save.owned.indexOf(id) >= 0; }

  /* ---- medallions (medals.js; the owner, 16 Dec 2026) ----
     Under an owned creature's picture in its window: the place for a
     medallion, its outline dashed with a + while it has none, the
     medallion itself once one is on. A tap opens Medallions: the parts in
     hand, each medallion to make, and the one there put on this creature,
     moved here from another, or taken off. Never seen on the hill. */
  /* parts as the player reads them: 4 / 6, and past six the full six with
     what is over, 6 / 6 +2 (enough for one, and a start on the next) */
  function medCount(n) { return n > MEDAL_PARTS ? MEDAL_PARTS + ' / ' + MEDAL_PARTS + ' +' + (n - MEDAL_PARTS) : n + ' / ' + MEDAL_PARTS; }
  function medWorn(id) {
    var m = typeof medalOn === 'function' ? medalOn(save.med, id) : '';
    return m ? medalById(m) : null;
  }
  function medPic(cv, S, paint) {
    if (!cv || !cv.getContext) return;
    var k = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.width = cv.height = Math.round(S * k); cv.style.width = cv.style.height = S + 'px';
    var c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, S, S);
    paint(c, S);
  }
  function medBtn(id) {
    var b = $('sheet-skin-med');
    if (!b) return;
    var on = typeof medalOn === 'function' && owns(id) ? medalOn(save.med, id) : null;
    b.classList.toggle('hidden', on === null);
    if (on === null) return;
    medPic(b.querySelector('canvas'), 64, function (c, S) { if (on) paintMedal(c, S, on, true); else paintMedalEmpty(c, S); });
    b.setAttribute('aria-label', on ? t('med.' + on + '.name') : t('med.slot'));
  }
  var medFor = null;                                  // the creature whose window opened Medallions
  function openMedals(id) {
    medFor = id;
    $('sheet-medal').classList.remove('hidden');
    buildMedals();
  }
  function closeMedals() {
    $('sheet-medal').classList.add('hidden');
    if (medFor) medBtn(medFor);
    medFor = null;
  }
  /* Each medallion hangs from its peg by its chain (medals.js paintPendant;
     the owner chose it, 17 Dec 2026) and sways a little; a tap swings it
     harder and it settles. Painted once, then only turned about its peg,
     while Medallions are open; held still for reduced motion. */
  var HANG = { w: 104, h: 132, px: 52, py: 12, r: 27 };
  var medSway = [], medSwayRaf = 0;
  function medHang(id, made) {
    var k = Math.min(window.devicePixelRatio || 1, 2.5);
    var pic = document.createElement('canvas');
    pic.width = Math.round(HANG.w * k); pic.height = Math.round(HANG.h * k);
    var pc = pic.getContext('2d'); pc.setTransform(k, 0, 0, k, 0, 0);
    if (typeof paintPendant === 'function') paintPendant(pc, HANG.px, HANG.py, HANG.r, id, made);
    var cv = document.createElement('canvas');
    cv.className = 'med-hang'; cv.width = pic.width; cv.height = pic.height; cv.setAttribute('aria-hidden', 'true');
    var sw = { cv: cv, pic: pic, k: k, ph: Math.random() * 6, kick: 0, kt: 0 };
    cv.addEventListener('pointerdown', function () { sw.kick = 16; sw.kt = performance.now(); });
    medSway.push(sw);
    medSwayDraw(sw, performance.now());
    return cv;
  }
  function medSwayDraw(sw, now) {
    var a = stillMotion() ? 0 : (2.5 + sw.kick * Math.exp(-(now - sw.kt) / 1600)) *
            Math.sin(now / 1000 * Math.PI * 2 / 2.2 + sw.ph) * Math.PI / 180;
    var c = sw.cv.getContext('2d'), px = HANG.px * sw.k, py = HANG.py * sw.k;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, sw.cv.width, sw.cv.height);
    c.translate(px, py); c.rotate(a); c.translate(-px, -py);
    c.drawImage(sw.pic, 0, 0);
  }
  function medSwayLoop(now) {
    medSwayRaf = 0;
    if ($('sheet-medal').classList.contains('hidden')) { medSway = []; return; }
    medSway.forEach(function (sw) { medSwayDraw(sw, now); });
    medSwayRaf = requestAnimationFrame(medSwayLoop);
  }
  function buildMedals() {
    medSway = [];
    var n = save.med.parts;
    medPic($('med-parts-pic'), 88, function (c, S) { paintParts(c, S, n); });
    $('med-parts-n').textContent = medCount(n);
    var list = $('med-list');
    list.textContent = '';
    MEDALS.forEach(function (M) {
      var row = document.createElement('div'); row.className = 'med-row';
      row.appendChild(medHang(M.id, medalMade(save.med, M.id)));
      var body = document.createElement('div'); body.className = 'med-body';
      var h = document.createElement('h4'); h.textContent = t('med.' + M.id + '.name'); body.appendChild(h);
      var p = document.createElement('p'); p.textContent = t('med.' + M.id + '.text'); body.appendChild(p);
      var b = document.createElement('button'); b.className = 'btn btn-sm';
      b.setAttribute('data-med', M.id);
      if (!medalMade(save.med, M.id)) {
        b.textContent = t('med.make', { n: MEDAL_PARTS }); b.className += ' btn-green';
        b.setAttribute('data-action', 'med-make'); b.disabled = n < MEDAL_PARTS;
      } else {
        var on = save.med.own[M.id];
        if (on === medFor) {
          var tag = document.createElement('span'); tag.className = 'chosen-tag med-tag'; tag.textContent = t('med.wearing');
          body.appendChild(tag);
          b.textContent = t('med.off'); b.setAttribute('data-action', 'med-off');
        } else {
          if (on) {
            var w = document.createElement('p'); w.className = 'med-on';
            w.textContent = t('med.on', { name: t('skin.' + on + '.name', null, (SKIN_BY_ID[on] || {}).name) });
            body.appendChild(w);
          }
          b.textContent = t(on ? 'med.move' : 'med.put'); b.className += ' btn-blue';
          b.setAttribute('data-action', 'med-put');
        }
      }
      body.appendChild(b);
      row.appendChild(body);
      list.appendChild(row);
    });
    if (!medSwayRaf && !stillMotion()) medSwayRaf = requestAnimationFrame(medSwayLoop);
  }
  function medDo(what, el) {
    var id = el && el.getAttribute('data-med');
    var done = what === 'make' ? medalMake(save.med, id)
             : what === 'put' ? medalPut(save.med, id, medFor)
             : medalOff(save.med, id);
    if (!done) { Sfx.click(); return; }
    store();
    if (what === 'off') Sfx.click(); else { Sfx.gold(); buzz(30); }
    buildMedals();
    if (medFor) medBtn(medFor);
  }
  function balance(cur) { return cur === 'gold' ? save.gold : save.fish; }

  /* Supplies sit above the animals: they are consumable, everything below
     is permanent, and mixing them in one grid made the shop read as if you
     could "wear" a life. */
  function buildSupply() {
    var box = $('shop-supply');
    if (!box) return;
    box.textContent = '';
    var n = save.lives || 0, full = n >= LIFE_CAP, broke = save.fish < LIFE_PRICE;
    if (canSave) { box.appendChild(chestCard()); box.appendChild(chestShop()); }   // the daily chest, then the three for sale
    var dot = $('tab-ex-dot');
    if (dot) dot.classList.toggle('hidden', !chestReady());

    var card = document.createElement('div');
    card.className = 'supply-card';

    var art = document.createElement('div');
    art.className = 'supply-art';
    for (var i = 0; i < LIFE_CAP; i++) {
      var h = document.createElement('span');
      h.className = 'heart' + (i < n ? '' : ' spent');
      art.appendChild(h);
    }
    card.appendChild(art);

    var mid = document.createElement('div');
    mid.className = 'supply-mid';
    var nm = document.createElement('div');
    nm.className = 'nm'; nm.textContent = t('shop.life');
    mid.appendChild(nm);
    var ds = document.createElement('div');
    ds.className = 'pk'; ds.textContent = t('shop.life.desc');
    mid.appendChild(ds);
    var hv = document.createElement('div');
    hv.className = 'pk'; hv.textContent = t('shop.life.have', { n: n, m: LIFE_CAP });
    mid.appendChild(hv);
    card.appendChild(mid);

    var buy = document.createElement('button');
    buy.className = 'btn ' + (full || broke ? 'btn-ghost' : 'btn-green');
    buy.setAttribute('data-buy-life', '1');
    buy.disabled = full || broke;
    buy.textContent = full ? t('shop.life.full')
                           : t('shop.buy') + '  ' + LIFE_PRICE + '\u00a0' + t('cur.fish', { n: LIFE_PRICE });
    card.appendChild(buy);

    box.appendChild(card);
  }

  /* ================= looks and the profile (1.3.0) =================
     The Market has three tabs (asked for by the owner, 17 Nov 2026):
     the creatures as before, Looks (colours and things to wear, bought
     once and put on any creature, each creature keeping its own) and the
     Profile (a frame bought, a title won with a trophy). The catalogue and
     the card's code are in skins.js. */
  function altOf(id) { return save.alts.on[id] || ''; }
  /* a run keeps the look it set out in: one put on while it is paused is
     worn from the next */
  function applyLook() { if (Game.setLook && !Game.isRunning()) Game.setLook(altOf(save.equipped)); }
  function ownsAlt(id) { return save.alts.own.indexOf(id) >= 0; }
  /* The face on the card: the avatar picked in My profile while its creature
     (and its skin) are still owned, otherwise the creature being ridden */
  function avatarOf() {
    var a = save.prof.av;
    if (a && SKIN_BY_ID[a.skin] && save.owned.indexOf(a.skin) >= 0)
      return { skin: a.skin, alt: a.alt && ALT_BY_ID[a.alt] && ALT_BY_ID[a.alt].of === a.skin && ownsAlt(a.alt) ? a.alt : '' };
    return { skin: save.equipped, alt: altOf(save.equipped) };
  }
  function myCard() {
    var av = avatarOf();
    return { skin: av.skin, alt: av.alt, frame: save.prof.frame,
             title: save.prof.title, trophies: achDone(),
             medals: (save.prof.medals || []).filter(function (id) { return save.ach.indexOf(id) >= 0; }) };
  }
  /* what native.js sends up with a best (a tag on Play Games, the context
     on Game Center) */
  PLAT.boardCard = function () { return profileCode(myCard()); };
  PLAT.boardTaps = function () { return save.totTaps || 0; };
  /* how the player's economy stands, a few whole numbers sent with the
     scores to the shared board, never shown to anyone (the owner, 14 Dec
     2026: to know how the economy goes for real players). Nothing about the
     player but their game: runs, fish and golden fish earned all their life
     and in the purse now, what they own, the days since their first run. */
  PLAT.boardStats = function () {
    var ups = 0;
    Object.keys(save.up || {}).forEach(function (k) { ups += save.up[k] || 0; });
    return { runs: save.runs || 0, tfish: save.totFish || 0, tgold: save.totGold || 0,
             fish: save.fish || 0, gold: save.gold || 0, owned: save.owned.length,
             alts: (save.alts && save.alts.own || []).length, frames: save.prof.own.length, ups: ups,
             ach: save.ach.length, days: save.since ? Math.floor((Date.now() - save.since) / 864e5) : 0 };
  };
  PLAT.boardSent = function (n) { if (n > (save.boardBest || 0)) { save.boardBest = n; store(); } };

  /* The Market is the creatures; the profile has a screen of its own, My
     profile, off the title (the owner, 18 Nov 2026) */
  var sheetLook = null;
  function buildShop() {
    wallet();
    buildCreatures();
    buildShopFrames();
    buildUps();
  }
  /* The upgrades (1.3.4): every pickup that lasts a while lasts 10% longer
     a level, up to ten, for golden fish. */
  function upSecs(n) {
    var s = (Math.round(n * 10) / 10).toFixed(1);
    return LANG === 'en' ? s : s.replace('.', ',');
  }
  function buildUps() {
    var box = $('shop-ups');
    if (!box) return;
    box.textContent = '';
    UPGRADES.forEach(function (U) {
      var lv = save.up[U.id] || 0, row = document.createElement('div');
      row.className = 'up-row' + (lv >= UP_MAX ? ' maxed' : '');
      var cv = document.createElement('canvas'); cv.className = 'up-ico'; cv.setAttribute('aria-hidden', 'true');
      if (Game.drawHint) Game.drawHint(cv, U.id, 46);
      row.appendChild(cv);
      var mid = document.createElement('div'); mid.className = 'up-mid';
      var nm = document.createElement('div'); nm.className = 'up-name'; nm.textContent = t('up.' + U.id);
      var sc = document.createElement('div'); sc.className = 'up-secs';
      sc.textContent = lv >= UP_MAX ? upSecs(U.base * 2) + '\u00a0' + t('up.s')
        : t('up.from', { a: upSecs(U.base * (1 + lv / 10)), b: upSecs(U.base * (1 + (lv + 1) / 10)) });
      var pips = document.createElement('div'); pips.className = 'up-pips';
      pips.setAttribute('aria-label', t('up.level', { n: lv, m: UP_MAX }));
      for (var i = 0; i < UP_MAX; i++) { var d = document.createElement('i'); if (i < lv) d.className = 'on'; pips.appendChild(d); }
      mid.appendChild(nm); mid.appendChild(sc); mid.appendChild(pips);
      row.appendChild(mid);
      if (lv >= UP_MAX) {
        var mx = document.createElement('span'); mx.className = 'up-max'; mx.textContent = t('up.max'); row.appendChild(mx);
      } else {
        var b = document.createElement('button'); b.setAttribute('data-up', U.id);
        buyButton(b, { currency: 'gold', price: UP_COST[lv] });
        b.removeChild(b.firstChild);                 // just the coin and the price: the row says what it buys
        b.classList.add('up-buy');
        b.setAttribute('aria-label', t('shop.buy') + ' ' + t('up.' + U.id) + ', ' + UP_COST[lv]);
        row.appendChild(b);
      }
      box.appendChild(row);
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('#shop-ups [data-up]') : null;
    if (!b || b.disabled) return;
    var id = b.getAttribute('data-up'), lv = save.up[id] || 0;
    if (lv >= UP_MAX || !pay({ currency: 'gold', price: UP_COST[lv] })) return;
    save.up[id] = lv + 1;
    if (Game.setBoosts && !Game.isRunning()) Game.setBoosts(save.up);   // a paused run keeps the levels it set out with
    Sfx.gold(); store(); wallet(); buildUps();
    var r0 = b.getBoundingClientRect();
    screenBurst('gold', r0.left + r0.width / 2, r0.top + r0.height / 2);
  });
  /* The frames for the card, in the Market (1.3.3): bought here, worn from
     My profile, which shows only what the player has. The event's frame is
     won, not bought, and is not here. A tap on one opens the player's own
     card in it, with Buy, or Choose if it is had (the owner, 14 Dec 2026:
     openLookSheet). */
  function buildShopFrames() {
    var fr = $('shop-frames');
    if (!fr) return;
    fr.textContent = '';
    FRAMES.forEach(function (F) {
      if (F.currency === 'event' || F.currency === 'chest') return;      // won, or found only in a chest
      var own = save.prof.own.indexOf(F.id) >= 0;
      var el = document.createElement('button');
      el.className = 'look-tile frame-tile' + (own ? ' owned' : '') + (save.prof.frame === F.id ? ' on' : '');
      el.setAttribute('data-frame', F.id);
      var sw = document.createElement('span'); sw.className = 'pf-swatch pf-' + F.id; el.appendChild(sw);
      var nm = document.createElement('span'); nm.className = 'look-name'; nm.textContent = t('prof.f.' + F.id); el.appendChild(nm);
      el.appendChild(rarChip(F.id));
      if (own) { var w = document.createElement('span'); w.className = 'skin-tag tag-worn'; w.textContent = '✓'; el.appendChild(w); }
      else el.appendChild(priceTag(F, 'skin-tag tag-price'));
      fr.appendChild(el);
    });
  }
  /* how rare a frame is, on its tile and in its window (skins.js FRAME_RAR) */
  function rarChip(id) {
    var R = frameRar(id), c = document.createElement('span');
    c.className = 'rar-chip rar-' + R; c.textContent = t('rar.' + R);
    return c;
  }
  /* The window a frame or an avatar opens (14 Dec 2026, the owner: in the
     Market a tap should show the frame on the player's own card, and in My
     profile a tap chose at once; first show it, then let it be chosen).
     look: { frame: id } or { av: { skin, alt } }. */
  function openLookSheet(look) {
    var card = myCard(), name, own = true, on, F = null;
    if (look.frame) {
      F = FRAMES[idxOf(FRAMES, look.frame)];
      if (!F) return;
      card.frame = look.frame; name = t('prof.f.' + look.frame);
      own = save.prof.own.indexOf(look.frame) >= 0; on = save.prof.frame === look.frame;
    } else {
      var S = SKIN_BY_ID[look.av.skin], cur = avatarOf();
      if (!S) return;
      card.skin = look.av.skin; card.alt = look.av.alt || '';
      name = card.alt ? t('alt.' + card.alt, null, card.alt) : t('skin.' + S.id + '.name', null, S.name);
      on = cur.skin === card.skin && cur.alt === card.alt;
    }
    sheetLook = look;
    $('sheet-frame-name').textContent = name;
    var rc = $('sheet-frame-rar');
    rc.textContent = '';
    rc.classList.toggle('hidden', !look.frame);
    if (look.frame) rc.appendChild(rarChip(look.frame));
    var box = $('sheet-frame-card');
    box.textContent = '';
    box.appendChild(profileCard(card, { best: save.best, size: 118, hero: true, mine: true }));
    var b = $('sheet-frame-btn'), tag = $('sheet-frame-tag');
    tag.textContent = t('shop.wearing');
    tag.classList.toggle('hidden', !on);
    if (!own) buyButton(b, F);
    else { b.textContent = t('shop.wear'); b.disabled = false; b.className = 'btn btn-green'; }
    /* after the class is set: buyButton and the line above write the whole
       className, which took 'hidden' off, and Choose stood beside Worn */
    b.classList.toggle('hidden', on);
    $('sheet-frame').classList.remove('hidden');
  }

  /* a price: the currency's fish and the sum */
  function priceTag(item, cls) {
    var p = document.createElement('span');
    p.className = cls + (item.currency === 'gold' ? ' gold' : '') + (balance(item.currency) >= item.price ? ' can' : '');
    p.appendChild(coin(item.currency, 15));
    p.appendChild(document.createTextNode(num(item.price)));
    return p;
  }
  function buyButton(btn, item) {
    var afford = balance(item.currency) >= item.price;
    btn.textContent = '';
    btn.disabled = !afford;
    btn.className = 'btn ' + (afford ? 'btn-green' : 'btn-ghost');
    btn.appendChild(document.createTextNode(t('shop.buy') + '  '));
    btn.appendChild(coin(item.currency, 18));
    btn.appendChild(document.createTextNode(num(item.price)));
  }
  function pay(item) {
    if (balance(item.currency) < item.price) return false;
    if (item.currency === 'gold') save.gold -= item.price; else save.fish -= item.price;
    return true;
  }

  /* ---- a creature's skins, in its window: its own coat and its skin ----
     Shown for every creature; bought only once the creature is owned. A
     tap on the skin not bought tries it on in the big picture and offers
     it; on one owned, the creature is put in it. */
  var altPick = '';
  function buildAlts(id) {
    var A = ALT_OF[id], box = $('sheet-alts'), bar = $('sheet-alt-buy');
    if (!box) return;
    box.textContent = '';
    $('sheet-alts-wrap').classList.toggle('hidden', !A);
    if (!A) return;
    var own = owns(id), on = altOf(id);
    ['', A.id].forEach(function (aid) {
      var el = document.createElement('button');
      el.className = 'look-tile' + (on === aid ? ' on' : '') + (altPick === aid && aid ? ' picked' : '');
      el.setAttribute('data-alt', aid);
      /* a creature not yet bought: its skin cannot be tried or bought (the
         owner, 20 Nov 2026), the note under the tiles says why */
      if (aid && !own) { el.disabled = true; el.classList.add('locked'); }
      var cv = document.createElement('canvas');
      cv.className = 'look-pic';
      Game.drawSkinPreview(cv, id, 64, aid);
      cv.style.width = cv.style.height = '';
      el.appendChild(cv);
      var nm = document.createElement('span');
      nm.className = 'look-name'; nm.textContent = t(aid ? 'alt.' + aid : 'alt.classic');
      el.appendChild(nm);
      if (own && on === aid) { var w = document.createElement('span'); w.className = 'skin-tag tag-worn'; w.textContent = '✓'; el.appendChild(w); }
      else if (aid && !ownsAlt(aid)) el.appendChild(priceTag(A, 'skin-tag tag-price'));
      box.appendChild(el);
    });
    $('sheet-alt-note').classList.toggle('hidden', own);
    bar.classList.toggle('hidden', !(own && altPick && !ownsAlt(altPick)));
    if (own && altPick && !ownsAlt(altPick)) buyButton($('sheet-alt-btn'), A);
  }
  function altPicture() {
    if (!sheetSkin) return;
    Game.drawSkinPreview($('sheet-skin-pic'), sheetSkin, 140, altPick || altOf(sheetSkin));
  }
  $('sheet-alts').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-alt]') : null;
    if (!b || !sheetSkin || b.disabled) return;
    var aid = b.getAttribute('data-alt');
    Sfx.click();
    if (owns(sheetSkin) && (!aid || ownsAlt(aid))) {
      altPick = '';
      if (aid) save.alts.on[sheetSkin] = aid; else delete save.alts.on[sheetSkin];
      if (sheetSkin === save.equipped) applyLook();
      store();
      buildCreatures();
    } else altPick = altPick === aid ? '' : aid;     // tried on, with its price
    altPicture();
    buildAlts(sheetSkin);
  });
  $('sheet-alt-btn').addEventListener('click', function () {
    var A = ALT_BY_ID[altPick];
    if (!A || !owns(A.of) || ownsAlt(A.id) || !pay(A)) return;
    save.alts.own.push(A.id);
    save.alts.on[A.of] = A.id;
    altPick = '';
    if (A.of === save.equipped) applyLook();
    Sfx.gold(); buzz(28);
    var r = this.getBoundingClientRect();
    screenBurst('gold', r.left + r.width / 2, r.top + r.height / 2);
    store();
    wallet(); buildCreatures();
    altPicture(); buildAlts(A.of);
  });

  /* ---- Profile: the card the board shows ---- */
  function profileCard(p, o) {
    o = o || {};
    var el = document.createElement('div');
    /* hero: My profile's own card, big, in its frame's colours (1.3.3) */
    el.className = 'pcard' + (o.hero ? ' hero hero-' + (p.frame || 'ice') : '');
    var av = document.createElement('div');
    av.className = 'pcard-av pf-' + (p.frame || 'ice');
    /* its face: the creature's portrait (portraits.js), head and shoulders
       from the front, its skin's if it wears one */
    var cv = document.createElement('canvas');
    if (typeof drawPortrait === 'function') drawPortrait(cv, o.size || 92, p.skin, p.alt || '');
    else Game.drawSkinPreview(cv, p.skin, o.size || 92, p.alt || '');
    av.appendChild(cv);
    /* an ANIME frame moves on the big card, every time it is opened (the
       owner, 10 Dec 2026): three layers drawn in style.css (.pfx-a the
       entrance, .pfx-c what follows it, .pfx-b what keeps going) */
    var FR = FRAMES[idxOf(FRAMES, p.frame || 'ice')];
    if (o.hero && FR && FR.anim) av.classList.add('pfx-on');     // the chest frames' still picture gives way to the layers (frames.css)
    if (o.hero && FR && FR.anim)
      ['a', 'c', 'b'].forEach(function (k) { var fx = document.createElement('i'); fx.className = 'pfx pfx-' + k; fx.setAttribute('aria-hidden', 'true'); av.appendChild(fx); });
    el.appendChild(av);
    var mid = document.createElement('div');
    mid.className = 'pcard-mid';
    var nm = document.createElement('div');
    nm.className = 'pcard-name'; nm.textContent = o.name || t('prof.you');
    mid.appendChild(nm);
    var ti = document.createElement('div');
    ti.className = 'pcard-title';
    /* its icon before the words (1.3.3) */
    var tic = document.createElement('canvas'); tic.className = 'pcard-tico';
    if (typeof drawTitleIcon === 'function') drawTitleIcon(tic, o.hero ? 16 : 18, p.title || 'rookie', o.hero ? '#fff' : false);
    ti.appendChild(tic);
    ti.appendChild(document.createTextNode(t('prof.t.' + (p.title || 'rookie'))));
    mid.appendChild(ti);
    /* the medals the player picked to show, none to three (1.3.3) */
    if (p.medals && p.medals.length && typeof drawMedal === 'function') {
      var md = document.createElement('div'); md.className = 'pcard-medals';
      p.medals.forEach(function (id) {
        var mc = document.createElement('canvas');
        mc.setAttribute('role', 'img'); mc.setAttribute('aria-label', t('ach.' + id + '.name'));
        mc.title = t('ach.' + id + '.name');
        drawMedal(mc, o.hero ? 40 : 34, id);
        md.appendChild(mc);
      });
      mid.appendChild(md);
    }
    var st = document.createElement('div');
    st.className = 'pcard-stats';
    function stat(label, val) {
      var sp = document.createElement('span');
      if (o.hero) { var b = document.createElement('b'); b.textContent = val; var sm = document.createElement('small'); sm.textContent = label; sp.appendChild(b); sp.appendChild(sm); }
      else sp.textContent = label + ' ' + val;
      st.appendChild(sp);
    }
    /* the hero card on the board (the owner, 20 Nov 2026: as in My
       profile): the place is a pill of its own, in place of the creatures,
       which the board does not know for anyone else */
    if (o.rank && !o.hero) { var rk = document.createElement('span'); rk.textContent = t('title.rank.num', { n: o.rank }); st.appendChild(rk); }
    if (o.rank && o.hero) stat(t('prof.place'), t('title.rank.num', { n: o.rank }));
    stat(t('prof.best'), num(o.best || 0));
    stat(t('prof.trophies'), o.hero && typeof ACHIEVEMENTS !== 'undefined' ? (p.trophies || 0) + '/' + ACHIEVEMENTS.length : String(p.trophies || 0));
    if (o.hero && o.mine) stat(t('prof.creatures'), save.owned.length + '/' + SKINS.length);
    var taps = o.mine ? (save.totTaps || 0) : o.taps;
    if (o.hero && taps != null) stat(t('prof.taps'), shortNum(taps));
    st.classList.toggle('four', st.children.length === 4);
    mid.appendChild(st);
    el.appendChild(mid);
    return el;
  }
  function buildProfile() {
    var box = $('prof-preview');
    box.textContent = '';
    var shown = myCard();
    box.appendChild(profileCard(shown, { best: save.best, size: 118, hero: true, mine: true }));
    /* the avatars: every creature owned, and its skin if that is owned too */
    var ag = $('prof-avatars'), cur = avatarOf();
    ag.textContent = '';
    SKINS.forEach(function (S) {
      if (save.owned.indexOf(S.id) < 0) return;
      var alts = [''];
      if (ALT_OF[S.id] && ownsAlt(ALT_OF[S.id].id)) alts.push(ALT_OF[S.id].id);
      alts.forEach(function (alt) {
        var el = document.createElement('button');
        el.className = 'av-tile' + (cur.skin === S.id && cur.alt === alt ? ' on' : '');
        el.setAttribute('data-av', S.id + ':' + alt);
        el.setAttribute('aria-label', alt ? t('alt.' + alt, null, alt) : t('skin.' + S.id + '.name', null, S.name));
        var pc = document.createElement('canvas');
        if (typeof drawPortrait === 'function') drawPortrait(pc, 60, S.id, alt);
        el.appendChild(pc);
        ag.appendChild(el);
      });
    });
    var fr = $('prof-frames');
    fr.textContent = '';
    FRAMES.forEach(function (F) {
      var on = save.prof.frame === F.id, own = save.prof.own.indexOf(F.id) >= 0;
      if (!own) return;                    // only what the player has (the owner, 20 Nov 2026)
      var el = document.createElement('button');
      el.className = 'look-tile frame-tile' + (on ? ' on' : '');
      el.setAttribute('data-frame', F.id);
      var sw = document.createElement('span'); sw.className = 'pf-swatch pf-' + F.id; el.appendChild(sw);
      var nm = document.createElement('span'); nm.className = 'look-name'; nm.textContent = t('prof.f.' + F.id); el.appendChild(nm);
      el.appendChild(rarChip(F.id));
      if (on) { var w = document.createElement('span'); w.className = 'skin-tag tag-worn'; w.textContent = '✓'; el.appendChild(w); }
      fr.appendChild(el);
    });
    var tl = $('prof-titles');
    tl.textContent = '';
    TITLES.forEach(function (T) {
      var won = titleWon(save, T), on = save.prof.title === T.id;
      if (!won) return;                    // only what the player has
      var el = document.createElement('button');
      el.className = 'title-row' + (on ? ' on' : '');
      el.setAttribute('data-title', T.id);
      var ic = document.createElement('canvas'); ic.className = 'title-ico';
      if (typeof drawTitleIcon === 'function') drawTitleIcon(ic, 34, T.id);
      el.appendChild(ic);
      var nm = document.createElement('span'); nm.className = 'title-name'; nm.textContent = t('prof.t.' + T.id); el.appendChild(nm);
      var ds = document.createElement('span'); ds.className = 'title-need';
      if (on) ds.textContent = '✓';
      el.appendChild(ds);
      tl.appendChild(el);
    });
    /* the medals: every trophy earned, a tap puts it on the card or takes
       it off; none to three (the owner, 20 Nov 2026) */
    var mg = $('prof-medals'), mine = save.prof.medals;
    mg.textContent = '';
    $('prof-medal-note').textContent = t('prof.medalNote', { a: mine.length, b: MEDAL_MAX });
    ACHIEVEMENTS.forEach(function (A) {
      if (save.ach.indexOf(A.id) < 0) return;
      var on = mine.indexOf(A.id) >= 0;
      var el = document.createElement('button');
      el.className = 'medal-tile' + (on ? ' on' : '') + (!on && mine.length >= MEDAL_MAX ? ' full' : '');
      el.setAttribute('data-medal', A.id);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
      var mc = document.createElement('canvas');
      if (typeof drawMedal === 'function') drawMedal(mc, 52, A.id);
      el.appendChild(mc);
      var nm = document.createElement('span'); nm.className = 'look-name'; nm.textContent = t('ach.' + A.id + '.name'); el.appendChild(nm);
      if (on) { var w = document.createElement('span'); w.className = 'medal-num'; w.textContent = String(mine.indexOf(A.id) + 1); el.appendChild(w); }
      mg.appendChild(el);
    });
    if (!mg.children.length) {
      var em = document.createElement('p'); em.className = 'shop-note'; em.textContent = t('prof.medalNone'); mg.appendChild(em);
    }
  }
  /* The title's My profile button: the player's avatar in the frame they
     wear, round, no words (the owner, 20 Nov 2026: minimal, no snow) */
  function profileBtn() {
    var b = $('btn-profile');
    if (!b) return;
    var c = myCard();
    b.className = 'prof-orb pf-' + (c.frame || 'ice');
    b.setAttribute('aria-label', t('btn.profile'));
    b.textContent = '';
    var cv = document.createElement('canvas');
    if (typeof drawPortrait === 'function') drawPortrait(cv, 36, c.skin, c.alt || '');
    b.appendChild(cv);
  }
  /* The free gift (the owner, 20 Nov 2026): every twelve hours fish, a
     golden fish, a life or a medallion's part. It was a box beside the
     Market; it is the daily chest in the Market now (the owner, 17 Dec
     2026: "sa mutam daily chest in magazin, sa fie free si de fiecare data
     cand apare unul nou daily sa adaugam punct galben de parca ar fi ceva
     nou in magazin, conducem utilizatorul pana la free chest, dupa ce il
     deschide sa scrie peste cate ore va fi next in loc de cuvantul free si
     sa ramana vizual deschis"; "el sa nu mai fie in meniul principal"):
     the first card in the Market, Free while it waits, with a yellow dot
     on it and on the Market's button; opened, it stands open and its
     button says how long until the next. */
  var GIFT_EVERY = 12 * 3600 * 1000;
  function giftReady() { return Date.now() - (save.gift || 0) >= GIFT_EVERY; }
  /* the chest waits: the free gift's twelve hours are up, or the
     medallions' first part is still to be given */
  function chestReady() { return canSave && (giftReady() || medGiftDue()); }
  /* the Market's badge: the yellow dot while the chest waits, else the red
     ! for a creature newly within reach */
  function marketBadge() {
    var b = $('market-badge');
    if (!b) return;
    var chest = chestReady(), news = !chest && marketNews().length > 0;
    b.classList.toggle('hidden', !chest && !news);
    b.classList.toggle('badge-dot', chest);
    b.textContent = chest ? '' : '!';
  }
  function chestWait() {
    var m = Math.max(1, Math.ceil((GIFT_EVERY - (Date.now() - (save.gift || 0))) / 60000)), h = Math.floor(m / 60);
    m -= h * 60;
    return t('chest.in', { t: h ? (m ? t('chest.hm', { h: h, m: m }) : t('chest.h', { h: h })) : t('chest.m', { m: m }) });
  }
  /* a chest's picture, S css pixels square */
  function chestPic(S, mode, lv) {
    var pic = document.createElement('span');
    pic.className = 'chest-pic';
    pic.style.width = pic.style.height = S + 'px';
    var cv = document.createElement('canvas'), k = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.setAttribute('aria-hidden', 'true');
    cv.width = Math.round(S * k); cv.height = Math.round(S * k);
    var c = cv.getContext && cv.getContext('2d');
    if (c && typeof paintChest === 'function') { c.scale(k, k); paintChest(c, S, mode, lv, true); }
    pic.appendChild(cv);
    return pic;
  }
  function chestCard() {
    var ready = chestReady();
    var card = document.createElement('div');
    card.className = 'supply-card chest-card' + (ready ? ' ready' : '');
    /* opened, it stays as it opened: the lid thrown right back, lit from
       inside (the owner, 17 Dec 2026: "sa ramana full deschis cum l-ai
       deschis initial") */
    var pic = chestPic(104, ready ? 'closed' : 'open', 0);
    if (ready) pic.setAttribute('data-action', 'gift');
    card.appendChild(pic);
    var mid = document.createElement('div');
    mid.className = 'supply-mid';
    var nm = document.createElement('div');
    nm.className = 'nm'; nm.textContent = t('chest.name');
    var ds = document.createElement('div');
    ds.className = 'pk'; ds.textContent = t('chest.desc');
    mid.appendChild(nm); mid.appendChild(ds);
    card.appendChild(mid);
    var b = document.createElement('button');
    b.className = 'btn ' + (ready ? 'btn-green chest-open' : 'btn-ghost chest-wait');
    b.disabled = !ready;
    if (ready) b.setAttribute('data-action', 'gift');
    b.textContent = ready ? t('chest.free') : chestWait();
    card.appendChild(b);
    if (ready) {
      var dot = document.createElement('span');
      dot.className = 'badge badge-dot'; dot.setAttribute('aria-hidden', 'true');
      card.appendChild(dot);
    }
    return card;
  }
  /* The Market's three chests (the owner, 17 Dec 2026: "1 va fi ca cadoul
     zilnic, cel mai ieftin primesti un singur premiu din el, next vei
     primi 2 premii, inca unul cu 5 premii"; "adauga si restul"): bought
     with fish, each less worn than the last (chest.js lv 1-3). Each prize
     is a catch of 250-500 fish, 3-5 golden fish, a spare life, a
     medallion's part or, rarely, a look, each by its own chance
     (PRIZE_ODDS, below; SYSTEMS 262). Prices after the owner's audit
     (17 Dec 2026, "da, go"; SYSTEMS 261): 350 / 700 / 1,500, about 0.91,
     0.91 and 1.06 of their price back in fish, golden fish (88 fish of play
     each) and lives, the biggest the best buy at all of it
     (node tools/economy/chests.js). */
  var CHESTS = [{ lv: 1, n: 1, price: 350 }, { lv: 2, n: 2, price: 700 }, { lv: 3, n: 5, price: 1500 }];
  function chestGold() { return { kind: 'gold', n: 3 + Math.floor(Math.random() * 3) }; }
  /* Now and then a look out of a chest (the owner, 17 Dec 2026: "in
     cazuri foarte rare sa nimereasca skin-uri la personajele care le ai +
     rame din magazin (plus o sa adaugam circa 50 rame care nu v-or fi in
     magazin) care le vei putea primi doar din asa chests"): in every chest,
     the daily one too, each prize 1 in 100 a skin for a creature the player
     has, not had yet; 2 in 100 a frame not had, the Market's or one of the
     chests' own (currency 'chest', never in the Market). taken: ids already
     in this chest, so one chest never gives the same look twice. */
  var RARE_SKIN = 0.01, RARE_FRAME = 0.03;
  /* Every prize of every chest by its own chance, the daily chest too (the
     owner, 17 Dec 2026: "eu vreau sa fie in procentaje, sa fie rar partea
     pentru medalion. gen ~5% rama sa fie ~3% (in dependenta cat e de rara)
     inima sa fie vrio 15-20% pesti albastri mai des si pesti galbeni mai rar
     ca cei albastri"): out of 100 prizes a skin 1 and a frame 3 (rareRoll;
     Common the most often, Legendary the least), then a medallion's part 5,
     a life 18, golden fish 20 and fish 53. A look there is none left to have
     is drawn again among the rest. No set prizes in any chest. */
  var PRIZE_ODDS = [['part', 5], ['life', 18], ['gold', 20], ['fish', 53]];
  function prizeKind() {
    var tot = 0, i;
    for (i = 0; i < PRIZE_ODDS.length; i++) tot += PRIZE_ODDS[i][1];
    var x = Math.random() * tot;
    for (i = 0; i < PRIZE_ODDS.length; i++) { x -= PRIZE_ODDS[i][1]; if (x < 0) return PRIZE_ODDS[i][0]; }
    return 'fish';
  }
  /* a frame from a chest: Common the most often, Legendary the least
     (the owner, 17 Dec 2026; skins.js FRAME_RAR) */
  var RAR_WEIGHT = { common: 45, rare: 30, epic: 18, legendary: 7 };
  function rareRoll(taken) {
    taken = taken || [];
    var r = Math.random(), pool, kind;
    if (r < RARE_SKIN) {
      kind = 'skin';
      pool = ALT_SKINS.filter(function (A) { return owns(A.of) && !ownsAlt(A.id) && taken.indexOf(A.id) < 0; });
    } else if (r < RARE_SKIN + RARE_FRAME) {
      kind = 'frame';
      var all = FRAMES.filter(function (F) {
        return (F.currency === 'fish' || F.currency === 'gold' || F.currency === 'chest') && save.prof.own.indexOf(F.id) < 0 && taken.indexOf(F.id) < 0;
      });
      /* first how rare (RAR_WEIGHT, among the kinds still to be had), then which */
      var tiers = RARITIES.filter(function (R) { return all.some(function (F) { return frameRar(F.id) === R; }); });
      if (tiers.length) {
        var tw = 0, x, tier = tiers[tiers.length - 1];
        tiers.forEach(function (R) { tw += RAR_WEIGHT[R]; });
        x = Math.random() * tw;
        for (var ti = 0; ti < tiers.length; ti++) { x -= RAR_WEIGHT[tiers[ti]]; if (x < 0) { tier = tiers[ti]; break; } }
        pool = all.filter(function (F) { return frameRar(F.id) === tier; });
      }
    }
    if (!pool || !pool.length) return null;
    return { kind: kind, id: pool[Math.floor(Math.random() * pool.length)].id, n: 1 };
  }
  function isLook(p) { return p.kind === 'skin' || p.kind === 'frame'; }
  /* how rare a frame out of a chest is, over its words (skins.js FRAME_RAR) */
  function giftRar(p) {
    var el = $('gift-rar'), R = p && p.kind === 'frame' ? frameRar(p.id) : '';
    if (!el) return;
    el.className = 'rar-chip' + (R ? ' rar-' + R : ' hidden');
    el.textContent = R ? t('rar.' + R) : '';
  }
  function giveLook(p) {
    if (p.kind === 'skin') { if (!ownsAlt(p.id)) save.alts.own.push(p.id); }
    else if (save.prof.own.indexOf(p.id) < 0) save.prof.own.push(p.id);
  }
  function lookWords(p) {
    if (p.kind === 'skin') return t('find.skin', { skin: t('alt.' + p.id, null, p.id), who: t('skin.' + ALT_BY_ID[p.id].of + '.name') });
    return t('find.frame', { f: t('prof.f.' + p.id, null, p.id) });
  }
  /* the looks won, on the player's own face: a skin on its creature, a
     frame round the face on the player's card; side by side when a chest
     gave more than one */
  function giftLook(list) {
    var box = $('gift-look');
    if (!box) return;
    box.textContent = '';
    box.classList.toggle('hidden', !list.length);
    var size = list.length > 1 ? 64 : 84;
    list.forEach(function (p) {
      var av = avatarOf(), skin = av.skin, alt = av.alt || '', frame = save.prof.frame || 'ice';
      if (p.kind === 'skin') { skin = ALT_BY_ID[p.id].of; alt = p.id; } else frame = p.id;
      var ring = document.createElement('div');
      ring.className = 'pcard-av pf-' + frame;
      var cv = document.createElement('canvas');
      if (typeof drawPortrait === 'function') drawPortrait(cv, size, skin, alt);
      else Game.drawSkinPreview(cv, skin, size, alt);
      ring.appendChild(cv);
      /* a frame that moves comes out still: it moves, for ever, only on a
         profile opened, the player's own or anyone's (the owner, 17 Dec 2026:
         "ele trebuie sa fie animate infinit doar cand deschizi profilul cuiva
         sau al tau"; profileCard with hero) */
      box.appendChild(ring);
    });
  }
  function chestRoll(taken) {
    var rare = rareRoll(taken);
    if (rare) return rare;
    var k = prizeKind();
    if (k === 'part') return { kind: 'part', n: 1 };
    if (k === 'life') return { kind: 'life', n: 1 };
    if (k === 'gold') return chestGold();
    return { kind: 'fish', n: 250 + 50 * Math.floor(Math.random() * 6) };    // 250 to 500
  }
  function chestShop() {
    var wrap = document.createElement('div');
    wrap.className = 'chest-shop';
    var row = document.createElement('div');
    row.className = 'chest-row';
    CHESTS.forEach(function (ch) {
      var tile = document.createElement('div');
      tile.className = 'chest-tile';
      tile.appendChild(chestPic(76, 'closed', ch.lv));
      var nm = document.createElement('div');
      nm.className = 'chest-nm'; nm.textContent = t('chest.' + ch.lv);
      tile.appendChild(nm);
      var n = document.createElement('div');
      n.className = 'chest-n'; n.textContent = t('chest.prizes', { n: ch.n });
      tile.appendChild(n);
      /* the price on a tag of its own and Buy under it, the whole tile wide
         (the owner, 17 Dec 2026: the words and the fish looked crammed
         into the button) */
      var afford = save.fish >= ch.price;
      var pr = document.createElement('div');
      pr.className = 'chest-price' + (afford ? '' : ' short');
      pr.appendChild(coin('fish', 20));
      pr.appendChild(document.createTextNode(num(ch.price)));
      tile.appendChild(pr);
      var b = document.createElement('button');
      b.className = 'btn chest-buy ' + (afford ? 'btn-green' : 'btn-ghost');
      b.disabled = !afford;
      b.setAttribute('data-buy-chest', String(ch.lv));
      b.setAttribute('aria-label', t('chest.' + ch.lv) + ': ' + t('shop.buy') + ' ' + ch.price + ' ' + t('cur.fish', { n: ch.price }));
      b.textContent = t('shop.buy');
      tile.appendChild(b);
      row.appendChild(tile);
    });
    wrap.appendChild(row);
    var note = document.createElement('p');
    note.className = 'shop-note chest-note'; note.textContent = t('chest.shop.desc');
    wrap.appendChild(note);
    return wrap;
  }
  function buyChest(lv) {
    var ch = CHESTS.filter(function (C) { return C.lv === lv; })[0];
    if (!ch || !canSave || save.fish < ch.price) { Sfx.click(); return; }
    save.fish -= ch.price;
    var list = [];
    /* every prize by chance, the treasure chest's five too (PRIZE_ODDS) */
    while (list.length < ch.n) list.push(chestRoll(list.filter(isLook).map(function (L) { return L.id; })));
    list.forEach(function (p) {
      if (isLook(p)) giveLook(p);
      else if (p.kind === 'part') save.med.parts++;
      else if (p.kind === 'gold') save.gold += p.n;
      else if (p.kind === 'life' && (save.lives || 0) < LIFE_CAP) save.lives = (save.lives || 0) + 1;
      else if (p.kind === 'life') { save.fish += LIFE_PRICE; p.sold = LIFE_PRICE; }    // no room: its price in fish
      else save.fish += p.n;
      p.info = { n: p.n, part: save.med.parts, id: p.id };
    });
    store();                                          // all of it had at once: closing halfway loses nothing
    Sfx.click(); buzz(15);
    lifeSale = ''; sellButton('gift-sell');
    $('gift-title').textContent = t('chest.' + lv);
    $('gift-next').classList.add('hidden');
    buildShop();                                      // the purse, and what it can still buy
    /* One prize at a time, Next to the last (the owner, 17 Dec 2026:
       "pentru chesturile unde primesti 2-3-5 cadouri vreau sa facem ca sa
       apara fiecare cadou aparte si sa apesi next, next next pana la
       ultimul"): the best kept for the end, a rare look last of all; the
       chest opens once and each prize comes up out of it on its own. */
    list.sort(function (a, b) { return (PRIZE_RANK[a.kind] || 0) - (PRIZE_RANK[b.kind] || 0); });
    giftSteps = { list: list, at: 0, lv: lv };
    var sh = $('sheet-gift');
    sh.classList.remove('hidden');
    giftStep(false);
  }
  /* what one prize of a bought chest says (as the daily chest's words) */
  function stepWords(p) {
    if (isLook(p)) return lookWords(p);
    if (p.kind === 'part') return t('find.part', { n: medCount(p.info.part) });
    if (p.kind === 'gold') return t('find.gold', { n: p.n });
    if (p.kind === 'life') return p.sold ? t('find.lifefull', { n: p.sold }) : t('find.life');
    return t('find.fish', { n: p.n });
  }
  var giftSteps = null;
  function giftStep(opened) {
    var G = giftSteps, p = G.list[G.at], n = G.list.length, last = G.at === n - 1;
    giftLook(isLook(p) ? [p] : []);
    giftRar(p);
    $('gift-prize').textContent = stepWords(p);
    $('gift-prize').className = 'gift-prize gp-' + p.kind;
    var cnt = $('gift-count');
    cnt.textContent = (G.at + 1) + ' / ' + n;
    cnt.classList.toggle('hidden', n < 2);
    $('gift-step').classList.toggle('hidden', last);
    $('gift-ok').classList.toggle('hidden', !last);
    $('sheet-gift').classList.remove('gift-done');
    giftStage([{ kind: p.kind, info: p.info }], G.lv, opened);
  }
  function giftNext() {
    if (!giftSteps || giftSteps.at >= giftSteps.list.length - 1) return;
    Sfx.click();
    giftSteps.at++;
    giftStep(true);
  }
  /* the daily chest: one prize, no count, Great! */
  function giftOne() {
    giftSteps = null;
    $('gift-count').classList.add('hidden');
    $('gift-step').classList.add('hidden');
    $('gift-ok').classList.remove('hidden');
  }
  /* the dot comes while the title is up, the minutes go down in the Market */
  setInterval(function () {
    if (currentScreen === 'title') marketBadge();
    else if (currentScreen === 'shop') buildSupply();
  }, 30000);
  function giftRoll() {
    var rare = rareRoll();
    if (rare) return rare;
    /* the same chances as a bought chest (PRIZE_ODDS), smaller prizes */
    var k = prizeKind();
    if (k === 'part') return { kind: 'part', n: 1 };
    if (k === 'life') return { kind: 'life', n: 1 };     // with all five, offered for sale
    if (k === 'gold') return { kind: 'gold', n: 1 };
    return { kind: 'fish', n: 50 + 10 * Math.floor(Math.random() * 8) };   // 50 to 120
  }
  function openGift() {
    var first = medGiftDue();                         // the medallions' first part: once, on no clock
    if (!first && !giftReady()) { buildSupply(); return; }
    var p = first ? { kind: 'part', n: 1 } : giftRoll(), msg;
    if (isLook(p)) { giveLook(p); msg = lookWords(p); }
    else if (p.kind === 'part') { save.med.parts++; msg = t('find.part', { n: medCount(save.med.parts) }); }
    else if (p.kind === 'gold') { save.gold += p.n; msg = t('find.gold', { n: p.n }); }
    else if (p.kind === 'life' && (save.lives || 0) < LIFE_CAP) { save.lives = (save.lives || 0) + 1; msg = t('find.life'); }
    else if (p.kind === 'life') { lifeSale = 'gift'; msg = t('life.full', { m: LIFE_CAP }); }
    else { save.fish += p.n; msg = t('find.fish', { n: p.n }); }
    /* One gift at a time (the owner, 17 Dec 2026: "fa sa fie un singur
       cadou si sa contina partea de medalion. doar la prima deschidere dupa
       update, apoi sa lucreze asa cum lucra pana acuma"): with the free
       gift ready, the first part takes its place and its 12 hours start;
       with it opened already, the part comes besides and leaves its clock
       alone (it was "whether or not today's was opened"). */
    var wasReady = giftReady();
    if (first) save.med.intro = 1;
    if (!first || wasReady) save.gift = Date.now();
    store();
    $('gift-next').classList.toggle('hidden', first && !wasReady);
    Sfx.click(); buzz(15);
    $('gift-title').textContent = t('gift.title');   // a bought chest puts its own name there
    giftOne();
    giftLook(isLook(p) ? [p] : []);
    giftRar(p);
    $('gift-prize').textContent = msg;
    $('gift-prize').className = 'gift-prize gp-' + p.kind;
    sellButton('gift-sell');
    buildShop();                                      // the purse, and the chest under the window: open, and the time to the next
    var sh = $('sheet-gift');
    sh.classList.remove('gift-done');
    sh.classList.remove('hidden');
    giftStage([{ kind: p.kind, info: { n: p.n, part: save.med.parts, id: p.id } }], 0);
  }
  /* ---- The medallions' first part, and the way to them (the owner,
     17 Dec 2026: "cand jucatorul intra in joaca sa aiba daily gift
     (indiferent daca l-a deschis azi deja) si cand il deschide - obligatoriu
     sa primeasca prima parte a medalionului si sa faci un tutorial unde sa
     dea tap ca sa vada functionalul la medalion. asta va fi o singura
     data"). Once for every player, old or new (save.med.intro, medals.js):
     a gift beside the Market that waits for no clock, past the first-run
     tutorial (or with runs from before it), and always holds a part (and
     is the free gift itself when that is ready: one gift, see openGift); then a hand shows the way one tap at
     a time: the Market, the creature being ridden, its medallion's place,
     and Medallions say what parts are for, with Got it. While the hand
     shows the way the rest of the screen is shut (a tap in its ring is
     passed on to what it rings); Back and Esc still work, and the hand
     finds the way again from wherever the player is: the title or the
     Market, any window of the creature's. Another window over it (the
     gift's, a new version's) puts it away until that is closed. Left
     halfway, it starts again at the next title. ---- */
  /* past the first-run tutorial, or a player from before it (runs, never a tutorial) */
  function medGiftDue() { return !!(save.med && save.med.intro === 0 && (save.tutDone || save.runs > 0) && canSave); }
  /* the hand is the playable ad's (playable/playable.js HAND, the owner's
     drawing, 4 Dec 2026) */
  var TOUR_HAND = '<svg viewBox="-2 -4 64 84" aria-hidden="true">' +
    '<g fill="none" stroke="#1ea27c" stroke-width="3" stroke-linecap="round" class="mt-wave">' +
    '<path d="M13.84 10 A10 10 0 0 1 31.16 10"></path><path d="M8.64 7 A16 16 0 0 1 36.36 7"></path></g>' +
    '<g stroke="#163a6b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' +
    '<rect x="19.5" y="68.5" width="30" height="8" rx="3" fill="#bfe3f7"></rect>' +
    '<path fill="#fff" d="M16.5 44.3 V15 a6 6 0 0 1 12 0 V30 a5 5 0 0 1 10 0 V33 a5 5 0 0 1 10 0' +
    ' V37 a4 4 0 0 1 8 0 V54 C56.5 61 51 65.5 47.5 68.5 H22 C17.5 64.5 13 59 11.5 53.9' +
    ' L3.7 44.75 A5 5 0 0 1 11.3 38.25 L16.5 44.3 z"></path>' +
    '<path fill="none" d="M28.5 30 V47 M38.5 33 V47 M48.5 37 V47"></path>' +
    '</g></svg>';
  var tour = { el: null, timer: 0, at: '' };
  function tourEl() {
    if (tour.el) return tour.el;
    var o = document.createElement('div');
    o.id = 'med-tour'; o.className = 'med-tour hidden';
    o.innerHTML = '<div class="mt-ring"></div><div class="mt-hand">' + TOUR_HAND + '</div>' +
      '<div class="mt-say" role="status"><p class="mt-text"></p><button class="btn btn-green mt-ok hidden"></button></div>';
    document.body.appendChild(o);
    o.addEventListener('click', tourTap);
    tour.el = o;
    return o;
  }
  function isShown(el) { return !!el && !el.classList.contains('hidden'); }
  /* where the player is, and what the hand points at there */
  function tourWhere() {
    if (!save.med || save.med.intro !== 1) return null;
    var med = $('sheet-medal'), skin = $('sheet-skin'), other = false;
    Array.prototype.forEach.call(document.querySelectorAll('.sheet'), function (sh) {
      if (sh !== med && sh !== skin && isShown(sh)) other = true;
    });
    if (other) return null;
    if (isShown(med)) return { at: 'medal', els: [med.querySelector('.med-parts'), $('med-list')], say: 'medtour.text', ok: true };
    if (isShown(skin)) return isShown($('sheet-skin-med')) ? { at: 'slot', els: [$('sheet-skin-med')], say: 'medtour.slot' } : null;
    if (currentScreen === 'shop')
      return { at: 'shop', els: [document.querySelector('#shop-grid [data-pick="' + save.equipped + '"]')], say: 'medtour.creature' };
    if (currentScreen === 'title' && !(Game.isRunning() && Game.isPaused()))
      return { at: 'title', els: [document.querySelector('#screen-title .market-btn[data-action="shop"]')], say: 'medtour.market' };
    return null;
  }
  function tourRect(els) {
    var r = null;
    els.forEach(function (el) {
      if (!el) return;
      var b = el.getBoundingClientRect();
      if (!b.width || !b.height) return;
      r = r ? { left: Math.min(r.left, b.left), top: Math.min(r.top, b.top), right: Math.max(r.right, b.right), bottom: Math.max(r.bottom, b.bottom) }
            : { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
    });
    return r;
  }
  function tourStep() {
    var o = tourEl(), w = tourWhere();
    if (w && w.at === 'shop') {                       // the creatures, not the frames or the upgrades
      var tab = document.querySelector('#screen-shop [data-stab="cr"]');
      if (tab && !tab.classList.contains('on')) shopTabTo('cr');
    }
    var r = w ? tourRect(w.els) : null;
    if (!r) {
      o.classList.add('hidden'); tour.at = '';
      if (!save.med || save.med.intro !== 1 || (currentScreen !== 'title' && currentScreen !== 'shop')) tourStop();
      return;
    }
    if (w.at !== tour.at) {
      tour.at = w.at;
      if (w.at === 'shop' && w.els[0].scrollIntoView) { w.els[0].scrollIntoView({ block: 'center' }); r = tourRect(w.els); }
      o.querySelector('.mt-text').textContent = t(w.say);
      var ok = o.querySelector('.mt-ok');
      ok.textContent = t('medtour.ok');
      ok.classList.toggle('hidden', !w.ok);
      o.classList.toggle('mt-last', !!w.ok);
      o.querySelector('.mt-ring').style.borderRadius = w.ok ? '18px' : getComputedStyle(w.els[0]).borderRadius;
    }
    o.classList.remove('hidden');
    var pad = 6, vw = window.innerWidth, vh = window.innerHeight;
    var ring = o.querySelector('.mt-ring');
    ring.style.left = (r.left - pad) + 'px'; ring.style.top = (r.top - pad) + 'px';
    ring.style.width = (r.right - r.left + pad * 2) + 'px'; ring.style.height = (r.bottom - r.top + pad * 2) + 'px';
    /* the forefinger's tip on the middle of what it shows, a little low */
    var hand = o.querySelector('.mt-hand'), HW = 56, HH = 73.5;
    var tx = (r.left + r.right) / 2, ty = r.top + (r.bottom - r.top) * 0.6;
    hand.style.left = (tx - HW * 0.383) + 'px'; hand.style.top = (ty - HH * 0.155) + 'px';
    /* the words under the hand; with no room there, above what it shows;
       then beside it (a phone on its side: Medallions fill its height) */
    var say = o.querySelector('.mt-say');
    say.style.maxWidth = '';
    var sw = say.offsetWidth, sh = say.offsetHeight, top, left = tx - sw / 2;
    var below = w.ok ? r.bottom + pad + 12 : ty + HH * 0.85 + 8, above = r.top - pad - 12 - sh;
    var rRoom = vw - r.right - pad - 24, lRoom = r.left - pad - 24;
    if (below + sh <= vh - 12) top = below;
    else if (above >= 12) top = above;
    else if (Math.max(rRoom, lRoom) >= 180) {
      say.style.maxWidth = Math.min(320, Math.max(rRoom, lRoom)) + 'px';
      sw = say.offsetWidth; sh = say.offsetHeight;
      left = rRoom >= lRoom ? r.right + pad + 12 : r.left - pad - 12 - sw;
      top = Math.max(12, Math.min(vh - sh - 12, (r.top + r.bottom) / 2 - sh / 2));
    } else top = Math.max(12, vh - sh - 12);
    say.style.top = top + 'px';
    say.style.left = Math.max(12, Math.min(vw - sw - 12, left)) + 'px';
  }
  function tourTap(e) {
    if (e.target.closest && e.target.closest('.mt-ok')) {
      save.med.intro = 2; store();
      Sfx.click(); tourStop();
      return;
    }
    var w = tourWhere(), r = w && !w.ok ? tourRect(w.els) : null;
    if (r && e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6)
      w.els[0].click();
    setTimeout(tourStep, 0);
  }
  function tourSoon() {
    if (!save.med || save.med.intro !== 1 || tour.timer) return;
    tour.timer = setInterval(tourStep, 200);
    setTimeout(tourStep, 0);
  }
  function tourStop() {
    if (tour.timer) clearInterval(tour.timer);
    tour.timer = 0; tour.at = '';
    if (tour.el) tour.el.classList.add('hidden');
  }
  /* The gift opened as a little scene (the owner, 20 Nov 2026: more to
     it): the chest (17 Dec 2026; a box until then) shakes harder and
     harder and sparkles, a flash, the lock springs and the lid jumps, and
     the prize comes up out of it, lit from inside, over turning rays in its
     colour, with confetti; the chest stays open under it; then the words
     and the button. Without motion, the end at once. */
  var GIFT_RAYS = { fish: ['#bfe8ff', '#4fb0ea'], gold: ['#fff1a8', '#f0b020'], life: ['#ffd0dc', '#ff5a8a'], part: ['#e4f3fc', '#7fb4dc'],
                    skin: ['#f0dcff', '#a35ee8'], frame: ['#f0dcff', '#a35ee8'],
                    'rar-common': ['#eef4f8', '#9fb2c0'], 'rar-rare': ['#d6ecff', '#2f8fe6'],
                    'rar-epic': ['#f0dcff', '#a35ee8'], 'rar-legendary': ['#fff1b8', '#ff9f1a'] };
  var giftRaf = null, giftSkip = null;
  /* a tap on the card while the box shakes opens it at once (the owner,
     14 Dec 2026), and the words come with it */
  document.querySelector('#sheet-gift .gift-card').addEventListener('pointerdown', function () { if (giftSkip) giftSkip(); });
  var PRIZE_RANK = { skin: 6, frame: 5, part: 4, gold: 3, life: 2, fish: 1 };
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
    var CL = chestPic('closed'), LI = chestPic('lift'), OP = chestPic('open');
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
    /* a frame in the colour of how rare it is (17 Dec 2026) */
    var tone = kind === 'frame' && info.id ? 'rar-' + frameRar(info.id) : kind;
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
        c.restore();
        if (Math.random() < 0.15 + f * 0.6) spark(cx + (Math.random() - 0.5) * 130, MOUTH + 10 + (Math.random() - 0.5) * 60, 0.6 + f * 1.4, 500, false);
      } else {
        var o = tt - OPEN;
        if (!popped) {
          popped = true;
          for (var n = 0; n < 40; n++) spark(cx, MOUTH, 2 + Math.random() * 4, 900 + Math.random() * 500, true);
          var r = cv.getBoundingClientRect();
          if (!still) screenBurst(tone, r.left + r.width / 2, r.top + r.height / 2);
          if (Sfx.boom) Sfx.boom();
          Sfx.gold(); buzz(kind === 'fish' ? [40, 30, 60] : [60, 30, 100]);
          setTimeout(function () { sh.classList.add('gift-done'); }, still || skipped ? 0 : 450);
        }
        /* the chest: the lock springs and the lid jumps, then it stands
           open, lit from inside, and stays so */
        c.save(); c.translate(cx, BY);
        if (o < 170) { var pop = 1 + 0.05 * Math.sin(o / 170 * Math.PI); c.scale(pop, pop); c.drawImage(LI, -GS / 2, -GS * 0.94, GS, GS); }
        else c.drawImage(OP, -GS / 2, -GS * 0.94, GS, GS);
        c.restore();
        /* the prizes, up out of the chest to above it, with a bounce,
           drawn by what each is (game.js prizeFx: fish out of a splash,
           gold turning over, a heart beating, a part flying into its place) */
        var pe = elastic(Math.min(1, o / 700)), py = MOUTH + (PY - MOUTH) * ease(Math.min(1, o / 500)), bob = Math.sin(o * 0.004) * 3;
        if (Game.prizeFx) items.forEach(function (it, i) {
          var oi = o - i * 110, sp = spots[i];
          if (oi < 0) return;
          var e = ease(Math.min(1, oi / 500));
          if (isLook(it)) rareStar(c, cx + (sp.x - cx) * e, MOUTH + (sp.y - MOUTH) * e, sp.r, oi / 1000, it.kind === 'frame' && it.info.id ? BURST_TONE['rar-' + frameRar(it.info.id)] : null);
          else Game.prizeFx(c, it.kind, it.info, oi / 1000, cx + (sp.x - cx) * e, MOUTH + (sp.y - MOUTH) * e, sp.r, (BURST_TONE[it.kind] || BURST_TONE.fish)[2]);
        });
        else {
          c.save(); c.translate(cx, py + bob); c.scale(pe * 1.75, pe * 1.75); c.rotate(Math.sin(o * 0.003) * 0.06);
          c.drawImage(P, -48, -48, 96, 96); c.restore();
        }
        /* the flash */
        if (o < 380) { c.fillStyle = 'rgba(255,255,255,' + (0.9 * (1 - o / 380)) + ')'; c.beginPath(); c.arc(cx, cy, S * 0.5, 0, 7); c.fill(); }
        /* now and then a twinkle round the prize */
        if (Math.random() < 0.12) spark(cx + (Math.random() - 0.5) * (SW - 100), PY + (Math.random() - 0.5) * 100, 0.3, 700, false);
      }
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
  /* The Market's two tabs: the creatures, and the frames for the card */
  function shopTabTo(id) {
    Array.prototype.forEach.call(document.querySelectorAll('#screen-shop [data-stab]'), function (b) {
      var on = b.getAttribute('data-stab') === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('#screen-shop .shop-pane'), function (p) {
      p.classList.toggle('hidden', p.getAttribute('data-spane') !== id);
    });
  }
  document.querySelector('#screen-shop .shop-tabs').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-stab]') : null;
    if (!b || b.classList.contains('on')) return;
    Sfx.click(); shopTabTo(b.getAttribute('data-stab'));
  });
  /* My profile's three tabs: Avatar, Frames, Titles (1.3.3) */
  var profTab = 'av';
  function profTabTo(id) {
    profTab = id;
    Array.prototype.forEach.call(document.querySelectorAll('#screen-profile .prof-tab'), function (b) {
      var on = b.getAttribute('data-ptab') === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('#screen-profile .prof-pane'), function (p) {
      p.classList.toggle('hidden', p.getAttribute('data-pane') !== id);
    });
  }
  document.querySelector('#screen-profile .prof-tabs').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-ptab]') : null;
    if (!b || b.getAttribute('data-ptab') === profTab) return;
    Sfx.click(); profTabTo(b.getAttribute('data-ptab'));
  });
  /* My profile's avatars and frames: a tap shows it on the card first, in
     the window, and Choose there puts it on (the owner, 14 Dec 2026: a tap
     chose at once) */
  $('prof-avatars').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-av]') : null;
    if (!b) return;
    var v = b.getAttribute('data-av').split(':');
    Sfx.click();
    openLookSheet({ av: { skin: v[0], alt: v[1] || '' } });
  });
  $('prof-frames').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-frame]') : null;
    if (!b) return;
    var id = b.getAttribute('data-frame');
    if (save.prof.own.indexOf(id) < 0) return;
    Sfx.click();
    openLookSheet({ frame: id });
  });
  /* the Market's frames: a tap on one opens the player's card in it; Buy
     pays and puts it on, Choose puts on one had */
  $('shop-frames').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-frame]') : null;
    if (!b) return;
    Sfx.click();
    openLookSheet({ frame: b.getAttribute('data-frame') });
  });
  $('sheet-frame-btn').addEventListener('click', function () {
    var L = sheetLook;
    if (!L) return;
    if (L.frame) {
      var F = FRAMES[idxOf(FRAMES, L.frame)];
      if (!F) return;
      if (save.prof.own.indexOf(F.id) < 0) {
        if (!pay(F)) return;
        save.prof.own.push(F.id);
        Sfx.gold(); buzz(28);
        var r = this.getBoundingClientRect();
        screenBurst('gold', r.left + r.width / 2, r.top + r.height / 2);
      } else Sfx.click();
      save.prof.frame = F.id;
    } else {
      if (save.owned.indexOf(L.av.skin) < 0 || (L.av.alt && !ownsAlt(L.av.alt))) return;
      Sfx.click();
      save.prof.av = { skin: L.av.skin, alt: L.av.alt || '' };
    }
    store();
    if (!$('screen-shop').classList.contains('hidden')) buildShop();
    if (!$('screen-profile').classList.contains('hidden')) buildProfile();
    openLookSheet(L);
  });
  $('prof-medals').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-medal]') : null;
    if (!b) return;
    var id = b.getAttribute('data-medal'), m = save.prof.medals, i = m.indexOf(id);
    if (i >= 0) m.splice(i, 1);
    else if (m.length >= MEDAL_MAX || save.ach.indexOf(id) < 0) { Sfx.click(); buzz(12); return; }
    else m.push(id);
    Sfx.click(); store(); buildProfile();
  });
  $('prof-titles').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-title]') : null;
    if (!b) return;
    var T = TITLES[idxOf(TITLES, b.getAttribute('data-title'))];
    if (!T) return;
    if (titleWon(save, T)) { Sfx.click(); save.prof.title = T.id; store(); buildProfile(); return; }
    /* not won yet: to where its trophy is earned */
    var A = null;
    for (var i = 0; i < ACHIEVEMENTS.length; i++) if (ACHIEVEMENTS[i].id === T.ach) A = ACHIEVEMENTS[i];
    if (A) goEarn(A.go || 'free'); else { Sfx.click(); shopBack = currentScreen; show('ach'); }
  });

  function buildCreatures() {
    buildSupply();
    var grid = $('shop-grid');
    grid.textContent = '';
    /* Cheapest first, so the next thing you can afford is the next thing
       you see. Prices in different currencies cannot be compared, so the
       gold ones go last however small the number on them looks. */
    var list = SKINS.slice().sort(function (a, b) {
      var ga = a.currency === 'gold' ? 1 : a.currency === 'trophy' ? 2 : 0,
          gb = b.currency === 'gold' ? 1 : b.currency === 'trophy' ? 2 : 0;
      return ga !== gb ? ga - gb : a.price - b.price;
    });
    for (var i = 0; i < list.length; i++) grid.appendChild(card(list[i]));
  }

  /* The shelf is pictures. Each creature is a tile with its portrait and,
     until it is bought, its price; the name, the perk and the button are in
     the window a tap on the tile opens. Eleven-plus cards of text were a
     wall to scroll past before you saw what was on offer. */
  function card(sk) {
    var el = document.createElement('button');
    el.className = 'skin-card' + (save.equipped === sk.id ? ' worn' : '')
                               + (owns(sk.id) ? ' owned' : '');
    el.setAttribute('data-pick', sk.id);
    el.setAttribute('aria-label', t('skin.' + sk.id + '.name', null, sk.name));
    var cv = document.createElement('canvas');
    cv.className = 'skin-pic';
    el.appendChild(cv);
    Game.drawSkinPreview(cv, sk.id, 80, altOf(sk.id));
    /* the drawing sets an inline 80px; the shelf's CSS sizes the tile
       instead, or three to a row overflow a narrow phone */
    cv.style.width = cv.style.height = '';
    if (save.equipped === sk.id) {
      var w = document.createElement('span');
      w.className = 'skin-tag tag-worn'; w.textContent = '✓';
      el.appendChild(w);
    } else if (!owns(sk.id) && sk.currency === 'event') {
      var ep = document.createElement('span');
      ep.className = 'skin-tag tag-trophy'; ep.textContent = t('egg.tag');
      el.appendChild(ep);
    } else if (!owns(sk.id) && sk.currency === 'trophy') {
      /* the trophy creature: how many trophies there are to go */
      var tp = document.createElement('span'), open = trophySkinOpen(save);
      tp.className = 'skin-tag tag-trophy' + (open ? ' can' : '');
      tp.textContent = '★ ' + (open ? t('shop.trophyfree') : achDone() + '/' + ACHIEVEMENTS.length);
      el.appendChild(tp);
      el.classList.add('trophy-card');
    } else if (!owns(sk.id)) {
      var p = document.createElement('span');
      var afford = balance(sk.currency) >= sk.price;
      p.className = 'skin-tag tag-price' + (sk.currency === 'gold' ? ' gold' : '') + (afford ? ' can' : '');
      p.appendChild(coin(sk.currency, 16));
      p.appendChild(document.createTextNode(num(sk.price)));
      el.appendChild(p);
    }
    return el;
  }
  /* The game's own fish, small, as the mark of a currency. */
  function coin(cur, size) {
    var cv = document.createElement('canvas');
    cv.className = 'coin';
    cv.setAttribute('aria-hidden', 'true');
    if (Game.drawHint) Game.drawHint(cv, cur === 'gold' ? 'gold' : 'fish', size);
    return cv;
  }
  /* thousands apart by a narrow space that does not break: with a thin space
     "4 200" could end one line and start the next */
  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f'); }
  /* short: 100, 1.2k, 15k, 1.2m (the owner, 11 Dec 2026, for the taps on
     My profile: "100 atingeri, 1k atingeri, 10k, 1m"); a decimal under ten,
     cut and not rounded (999 is never shown as 1k), the comma where the
     language writes one */
  function shortNum(n) {
    n = Math.max(0, Math.floor(n || 0));
    if (n < 1000) return String(n);
    var big = n < 1e6 ? [n / 1e3, 'k'] : [n / 1e6, 'm'], v = big[0];
    var s = v < 10 ? (Math.floor(v * 10) / 10).toFixed(1).replace(/\.0$/, '') : String(Math.floor(v));
    return (getLang() === 'en' ? s : s.replace('.', ',')) + big[1];
  }

  /* ---- every creature grows (1.3.14) ----
     In its window, once it is had: its level, what grows from this level to
     the next (every number that changes, "now -> next"), the ten pips and
     the next level for fish. At the top, the numbers it has. */
  var lvExtra = 0;
  /* how a growing number is said: kind, then what it is out of */
  var LV_SAY = {
    fishPay: 'pct', reach: 'x', comboKeep: 'n', comboEvery: 'n', goldRate: 'x', goldReach: 'x',
    dailyStar: 'n', bogScore: 'n', grace: 'grace', shieldBack: 'times', shieldAfter: 'm',
    clockGain: 'clock', slowRamp: 'less', closeBonus: 'x', closeWide: 'x', shoal: 'x',
    sightRows: 'n', sightAlpha: 'share', gateBonus: 'x', gateWide: 'x', rampWide: 'x',
    grip: 'x', slim: 'less', comboStart: 'tox3', rampBoost: 'x', soarLen: 'secs',
    avSlow: 'less', findRate: 'x', geyserLong: 'x', geyserWide: 'x', glideLen: 'pct',
    spanWide: 'x', smashMore: 'add',
    /* the nine made to be felt (1.3.16) */
    rampShare: 'share', spanShare: 'share', comboFloor: 'n', startShield: 'n', geyserMore: 'share',
    spineGlide: 'every', smashTree: 'share', sightFish: 'flag', crevMore: 'share', geyserFar: 'x', graze: 'share',
    /* the arctic fox (1.3.16): how much the moment slows the hill, and how
       long after it came before it can again ('wait': fewer seconds is better) */
    reflexSlow: 'less', reflexEvery: 'wait'
  };
  function lvDec(v) {
    var s = String(Math.round(v * 100) / 100);
    return getLang() === 'en' ? s : s.replace('.', ',');
  }
  function lvSay(k, v) {
    switch (LV_SAY[k]) {
      case 'x':     return lvDec(v) + '\u00d7';
      case 'pct':   return '+' + Math.round((v - 1) * 100) + '%';
      case 'add':   return '+' + Math.round(v * 100) + '%';
      case 'less':  return '\u2212' + Math.round((1 - v) * 100) + '%';
      case 'share': return Math.round(v * 100) + '%';
      case 'grace': return lvDec(Math.round(80 * v / 6) / 10) + '\u00a0' + t('up.s');
      case 'clock': return lvDec(Math.round(3 * v * 10) / 10) + '\u00a0' + t('up.s');
      case 'secs': case 'wait': return lvDec(Math.round(v / 6) / 10) + '\u00a0' + t('up.s');
      case 'm':     return Math.round(v / 8) + '\u00a0' + t('unit.m');
      case 'tox3':  return String(Math.max(0, 20 - v));
      case 'times': return t('lv.times', { n: v });
      case 'every': return Math.round(60 / v) + '\u00a0' + t('up.s');   // (so many a minute: once every so many seconds)
      case 'flag':  return '\u2713';
      default:      return String(v);
    }
  }
  function lvBox(id) {
    var box = $('sheet-skin-lv');
    if (!box) return;
    box.textContent = '';
    var L = typeof LEVELS !== 'undefined' ? LEVELS[id] : null;
    box.classList.toggle('hidden', !L || !owns(id));
    if (!L || !owns(id)) return;
    var lv = lvOf(save, id), top = lv >= LV_MAX, now = perkAt(id, lv), next = top ? now : perkAt(id, lv + 1);
    var row = document.createElement('div');
    row.className = 'up-row lv-row' + (top ? ' maxed' : '');
    var mid = document.createElement('div'); mid.className = 'up-mid';
    var nm = document.createElement('div'); nm.className = 'up-name'; nm.id = 'sheet-lv-name';
    nm.textContent = t('up.level', { n: lv, m: LV_MAX });
    mid.appendChild(nm);
    var pips = document.createElement('div'); pips.className = 'up-pips';
    pips.setAttribute('aria-label', t('up.level', { n: lv, m: LV_MAX }));
    for (var i = 0; i < LV_MAX; i++) { var d = document.createElement('i'); if (i < lv) d.className = 'on'; pips.appendChild(d); }
    mid.appendChild(pips);
    row.appendChild(mid);
    if (top) {
      var mx = document.createElement('span'); mx.className = 'up-max'; mx.textContent = t('up.max'); row.appendChild(mx);
    } else {
      var b = document.createElement('button'); b.setAttribute('data-lv', id);
      buyButton(b, { currency: 'fish', price: lvCost(id, lv + 1) });
      b.removeChild(b.firstChild);                 // the coin and the price: the row says what it buys
      b.classList.add('up-buy');
      b.setAttribute('aria-label', t('lv.up', { n: lv + 1 }) + ', ' + lvCost(id, lv + 1));
      row.appendChild(b);
    }
    box.appendChild(row);
    /* What the next level changes, so it can be read (the owner, 14 Dec
       2026: "un indicator ... ca persoana sa poata citi ce anume se
       schimba la upgrade"): "At level 4:", then each thing that grows with
       how much in a chip (+3%, +1, NEW) and the plain numbers under it.
       At the top, what it has at the last level. */
    var what = document.createElement('div'); what.className = 'lv-what';
    var head = document.createElement('div'); head.className = 'lv-head';
    head.textContent = t('lv.next', { n: top ? lv : lv + 1 });   // at the top the row already says Max
    what.appendChild(head);
    Object.keys(L).forEach(function (k) {
      /* the bubble's way back says nothing until there is one */
      if (k === 'shieldAfter' && !(next.shieldBack > 0)) return;
      var a = now[k], b = next[k];
      if (!top && a === b) return;                   // only what this level changes
      var st = document.createElement('div'); st.className = 'lv-stat';
      var nmk = document.createElement('span'); nmk.className = 'lv-st-name'; nmk.textContent = t('lv.' + k);
      st.appendChild(nmk);
      /* something new (the bubble's way back, the bog's points) and where the
         bubble grows back the first time: only the new value, no "0 →" */
      var first = (k === 'shieldAfter' && !a) || lvFresh(k, a, b, id);
      if (!top && !(k === 'shieldAfter' && !a)) {
        var chip = document.createElement('span'), fresh = lvFresh(k, a, b, id);
        chip.className = 'lv-chip' + (fresh ? ' new' : '');
        chip.textContent = fresh ? t('lv.new') : lvStep(k, a, b);
        st.appendChild(chip);
      }
      var nums = document.createElement('span'); nums.className = 'lv-st-num';
      nums.textContent = top ? lvSay(k, a) : first ? lvSay(k, b) : lvSay(k, a) + ' \u2192 ' + lvSay(k, b);
      st.appendChild(nums);
      what.appendChild(st);
    });
    box.appendChild(what);
  }
  /* something it did not do at all before this level */
  function lvFresh(k, a, b, id) {
    return ((k === 'shieldBack' || k === 'bogScore' || k === 'spineGlide' || k === 'smashTree' || k === 'sightFish' || k === 'graze') && !a && b > 0) ||
           (k === 'goldReach' && id === 'mitten' && a === 1 && b > 1);   // Mitten's golden fish, from level 5
  }
  /* how much one level adds, said the way it reads best */
  function lvStep(k, a, b) {
    var kind = LV_SAY[k], d;
    if (kind === 'x') { d = (b / a - 1) * 100; return '+' + (d < 1 ? lvDec(Math.round(d * 10) / 10) : Math.round(d)) + '%'; }
    if (kind === 'pct' || kind === 'add' || kind === 'share') return '+' + Math.round((b - a) * 100) + '%';
    if (kind === 'less') return '\u2212' + Math.round((a - b) * 100) + '%';
    if (kind === 'grace') return '+' + lvDec(Math.round(80 * (b - a) / 6) / 10) + '\u00a0' + t('up.s');
    if (kind === 'clock') return '+' + lvDec(Math.round(3 * (b - a) * 10) / 10) + '\u00a0' + t('up.s');
    if (kind === 'secs') return '+' + lvDec(Math.round((b - a) / 6) / 10) + '\u00a0' + t('up.s');
    if (kind === 'wait') return '\u2212' + lvDec(Math.round((a - b) / 6) / 10) + '\u00a0' + t('up.s');
    if (kind === 'm') return '\u2212' + Math.round((a - b) / 8) + '\u00a0' + t('unit.m');
    if (kind === 'tox3') return '\u2212' + (b - a);
    if (kind === 'times') return '+' + (b - a);
    if (kind === 'every') return '\u2212' + (Math.round(60 / a) - Math.round(60 / b)) + '\u00a0' + t('up.s');
    d = b - a; return (d > 0 ? '+' : '\u2212') + Math.abs(d);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('#sheet-skin-lv [data-lv]') : null;
    if (!b || b.disabled) return;
    var id = b.getAttribute('data-lv'), lv = lvOf(save, id);
    if (lv >= LV_MAX || !owns(id) || !pay({ currency: 'fish', price: lvCost(id, lv + 1) })) return;
    save.lv[id] = lv + 1;
    if (Game.setLevels && !Game.isRunning()) Game.setLevels(save.lv);   // a paused run keeps the levels it set out with
    Sfx.gold(); store(); wallet(); lvBox(id);
    var r0 = b.getBoundingClientRect();
    screenBurst('fish', r0.left + r0.width / 2, r0.top + r0.height / 2);
    /* the new level said, with a pop */
    var nm = $('sheet-lv-name');
    if (nm) { nm.textContent = t('lv.reached', { n: lv + 1 }); nm.classList.add('lv-pop'); }
  });
  /* The results: what the creature's own thing gave this run, with its
     level, so a level bought is a level seen (the owner, 14 Dec 2026:
     "upgrade-urile intradevar sa fie simtite"). Nothing to say, no line. */
  function lvGot(res, starPay) {
    var id = res.skin || save.equipped;
    switch (id) {
      case 'snowcap':   return lvExtra;
      case 'mitten': case 'aurora': case 'puffin': case 'muskox': case 'leopard': case 'walrus': return res.lvGain || 0;
      case 'otter':     return Math.round((res.lvGain || 0) / 60);
      case 'seal':      return res.gold || 0;
      case 'lemming':   return starPay || 0;
      case 'bubbles':   return res.saved || 0;
      case 'dragon':    return res.soars || 0;
      case 'wolverine': return res.finds || 0;
      case 'raven':     return res.glides || 0;
      case 'mammoth':   return res.boulders || 0;
      case 'fox':       return res.reflexes || 0;
      case 'monkey':    return res.geysers || 0;
      case 'bear':      return res.spans || 0;
      case 'orca': case 'narwhal': return res.jumps || 0;
      default:          return 0;
    }
  }
  function lvLine(res, starPay) {
    var el = $('over-lv');
    if (!el) return;
    var id = res.skin || save.equipped, n = lvGot(res, starPay);
    el.classList.toggle('hidden', !n || res.course === 'tutorial');
    if (!n) return;
    el.textContent = t('lv.ride', { c: t('skin.' + id + '.name', null, SKIN_BY_ID[id] ? SKIN_BY_ID[id].name : id), l: lvOf(save, id) })
                   + '  ·  ' + t('lvg.' + id, { n: n });
  }

  var sheetSkin = null;
  function openSheet(id) {
    var sk = SKIN_BY_ID[id];
    if (!sk) return;
    sheetSkin = id; altPick = '';
    var sh = $('sheet-skin');
    sh.classList.remove('hidden');
    Game.drawSkinPreview($('sheet-skin-pic'), sk.id, 140, altOf(sk.id));
    medBtn(sk.id);
    buildAlts(sk.id);
    $('sheet-skin-name').textContent = t('skin.' + sk.id + '.name', null, sk.name);
    $('sheet-skin-perk').textContent = t('skin.' + sk.id + '.perk', null, sk.perkText);
    $('sheet-skin-comic-row').classList.toggle('hidden', !(comicFor(sk.id) && owns(sk.id)));
    buildAlbum(sk.id);
    lvBox(sk.id);
    var b = $('sheet-skin-btn'), need = $('sheet-skin-need'), tag = $('sheet-skin-tag');
    b.textContent = ''; b.disabled = false; b.className = 'btn'; b.removeAttribute('data-go');
    need.classList.add('hidden');
    /* The one being ridden gets a plain tag, not a button: a "Chosen" that
       looked pressable and did nothing was a dead end. */
    tag.classList.toggle('hidden', save.equipped !== sk.id);
    b.classList.toggle('hidden', save.equipped === sk.id);
    if (save.equipped === sk.id) {
      tag.textContent = t('shop.wearing');
    } else if (owns(sk.id)) {
      b.textContent = t('shop.wear'); b.className += ' btn-green';
    } else if (sk.currency === 'event' && sk.event) {
      /* won in an event (the mammoth, in the Thaw): its page while it is
         shown, and before it begins, the day it does */
      var evW = typeof eventById === 'function' ? eventById(sk.event) : null;
      if (evW && eventsShown(save).indexOf(evW) >= 0) {
        b.textContent = t('ev.' + evW.name + '.name') + '  ›'; b.className += ' btn-blue'; b.setAttribute('data-go', 'event'); b.setAttribute('data-ev', evW.id);
      } else {
        b.classList.add('hidden');
        need.textContent = t('ev.' + (evW ? evW.name : 'thaw') + '.missed');
        need.classList.remove('hidden');
      }
    } else if (sk.currency === 'event') {
      b.textContent = t('egg.name') + '  ›'; b.className += ' btn-blue'; b.setAttribute('data-go', 'dragon');
    } else if (sk.currency === 'trophy') {
      if (trophySkinOpen(save)) { b.textContent = t('shop.trophytake'); b.className += ' btn-gold'; }
      else {
        /* not yet hers: the button leads to the trophies still to win */
        b.textContent = t('shop.trophyneed', { a: achDone(), b: ACHIEVEMENTS.length }) + '  ›';
        b.className += ' btn-blue'; b.setAttribute('data-go', 'trophies');
      }
    } else {
      var canAfford = balance(sk.currency) >= sk.price;
      b.appendChild(document.createTextNode(t('shop.buy') + '  '));
      b.appendChild(coin(sk.currency, 22));
      b.appendChild(document.createTextNode(num(sk.price)));
      b.className += canAfford ? ' btn-blue' : ' btn-ghost';
      b.disabled = !canAfford;
      if (!canAfford) {
        need.textContent = t('shop.needmore', { n: num(sk.price - balance(sk.currency)) });
        need.classList.remove('hidden');
      }
    }
    if (!b.classList.contains('hidden')) b.focus({ preventScroll: true });
  }
  /* Closes whichever window is open; says whether one was. */
  /* ------------------------ the comic ------------------------- */
  /* A comic is read a panel at a time: each tap shows the next panel of the
     page, and once all three are up the next page. The panels move a little
     as they come in, so they are drawn on an animation frame of their own
     while the comic is open. */
  var comic = null;
  /* The dragon's comic names the player who saved him: their name on the
     board (Play Games, Game Center), kept once known so it is there offline
     too; fetched once, quietly, if it is not known yet and the board can be
     asked. Without one, the captions speak to "you". */
  function heroName() { return save.boardName || ''; }
  function withHeroName(cb) {
    if (save.boardName || !PLAT.boardTop || (typeof navigator !== 'undefined' && navigator.onLine === false)) { cb(); return; }
    var fin = false, go = function () { if (!fin) { fin = true; cb(); } };
    setTimeout(go, 1500);
    try {
      PLAT.boardTop('all').then(function (r) { if (r && r.me && r.me.name) { save.boardName = String(r.me.name).slice(0, 24); store(); } go(); },
                               function () { go(); });
    } catch (e) { go(); }
  }
  function capText(p) {
    if (!p.who) return t(p.cap);
    var nm = heroName();
    return nm ? t(p.cap, { name: nm }) : t(p.cap + '.you');
  }
  function openComic(id, done) {
    if (id === 'dragon' && !openComic.named) { openComic.named = true; withHeroName(function () { openComic(id, done); openComic.named = false; }); return; }
    var pages = comicFor(id);
    if (!pages) { if (done) done(); return; }
    comic = { id: id, pages: pages, page: 0, shown: 0, done: done, raf: null, starts: [],
              deep: !!pages.deep, cam: [], mouse: null, turning: false, f: 0 };
    $('screen-comic').querySelector('.comic-page').classList.toggle('deep', comic.deep);
    show('comic');
    buildComicPage();
    /* and again once the display face is in, should it come late */
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (comic) fitComic(); });
    (function tick() {
      if (!comic) return;
      drawComic();
      comic.raf = requestAnimationFrame(tick);
    })();
  }
  function buildComicPage() {
    var box = $('comic-panels');
    box.textContent = '';
    $('screen-comic').scrollTop = 0;      // a page begins at its top, wherever the last one was left
    comic.shown = 0; comic.starts = []; comic.cam = [];
    comic.pages[comic.page].forEach(function (p) {
      var cell = document.createElement('div');
      cell.className = 'comic-panel';
      var cv = document.createElement('canvas');
      cv.className = 'comic-art';
      cell.appendChild(cv);
      var cap = document.createElement('div');
      cap.className = 'comic-cap'; cap.textContent = capText(p);
      cell.appendChild(cap);
      box.appendChild(cell);
    });
    revealPanel();
    $('comic-pageno').textContent = (comic.page + 1) + ' / ' + comic.pages.length;
    fitComic();
  }
  /* Size the page to this screen. The panels take whatever height is left
     after the captions, the buttons and the margins, and their width
     follows from the picture's shape — so a tall phone, a short phone and
     a desktop each get a page that fits exactly, without scrolling. The
     captions wrap to the new width and change height, so it settles over
     a couple of passes. */
  function fitComic() {
    if (!comic) return;
    var scr = $('screen-comic'), page = scr.querySelector('.comic-page'), box = $('comic-panels');
    var cells = box.children, n = cells.length;
    if (!n) return;
    /* not up yet (the screen comes in a moment after it is asked for): try
       again next frame. Measured with no height it was never sized, and on
       a 320-wide phone Next ran off the first page. */
    if (!scr.clientHeight) {
      if (!comic.fitWait) { comic.fitWait = true; requestAnimationFrame(function () { if (comic) { comic.fitWait = false; fitComic(); } }); }
      return;
    }
    var px = function (el, k) { return parseFloat(getComputedStyle(el)[k]) || 0; };
    var row = getComputedStyle(box).display === 'grid';
    var gap = px(box, 'rowGap') || 10;
    var availH = scr.clientHeight - px(scr, 'paddingTop') - px(scr, 'paddingBottom');
    var availW = scr.clientWidth - px(scr, 'paddingLeft') - px(scr, 'paddingRight');
    var padX = px(page, 'paddingLeft') + px(page, 'paddingRight') + px(page, 'borderLeftWidth') + px(page, 'borderRightWidth');
    var padY = px(page, 'paddingTop') + px(page, 'paddingBottom') + px(page, 'borderTopWidth') + px(page, 'borderBottomWidth');
    var foot = page.querySelector('.comic-foot');
    var pageMax = Math.min(row ? 1400 : 560, availW);
    var cellMax = (pageMax - padX - (row ? gap * 2 : 0)) / (row ? 3 : 1);
    function size() {
      var footH = foot.offsetHeight + px(foot, 'marginTop') + 12;      // and the panel's own drop shadow
      var w = cellMax;
      for (var pass = 0; pass < 4; pass++) {
        /* the caption's type follows the panel down on a small screen, or a
           narrow panel wraps it onto line after line and squeezes itself */
        var fs = Math.max(11, Math.min(15.5, w * 0.05));
        for (var i = 0; i < n; i++) { cells[i].style.width = w + 'px'; cells[i].querySelector('.comic-cap').style.fontSize = fs + 'px'; }
        var caps = 0, edge = 0;
        for (i = 0; i < n; i++) {
          var ch = cells[i].querySelector('.comic-cap').offsetHeight;
          edge = cells[i].offsetHeight - cells[i].clientHeight + 4;   // border and shadow
          caps = row ? Math.max(caps, ch) : caps + ch;
        }
        var room = availH - padY - footH - caps - (row ? edge : edge * n + gap * (n - 1));
        var artH = row ? room : room / n;
        var fit = Math.max(120, Math.min(cellMax, artH * COMIC_W / COMIC_H + 6));
        if (Math.abs(fit - w) < 1) break;
        w = fit;
      }
      /* never narrower than its buttons need: on a short phone the panels
         shrink, and the page stays wide enough for Skip, 1 / 3 and Next */
      var pw = Math.min(availW, Math.max(300, (row ? w * 3 + gap * 2 : w) + padX));
      page.style.width = pw + 'px';
      return pw;
    }
    /* Skip, the count and Next share a row while they fit in it. The words
       are the language's, so whether they fit is measured, not assumed: if
       not, the count moves above the buttons and the page is sized again
       around the taller row. */
    foot.classList.remove('tight', 'stack');
    var pw = size(), cg = px(foot, 'columnGap');
    /* measured to the fraction of a pixel, with a little to spare: rounded
       widths that summed to exactly the row's said "fits", and the
       fractions then wrapped Next under Skip, flush left, into its snow */
    /* (taken back out of the screen's own scale: measured while it pops in,
       the buttons came out a fifth narrower than they are, the row seemed
       to fit, and Next ran off a 320-wide phone) */
    var popK = page.offsetWidth / (page.getBoundingClientRect().width || page.offsetWidth) || 1;
    var wOf = function (id) { return $(id).getBoundingClientRect().width * popK; }, SPARE_PX = 4;
    var skipW = wOf('comic-skip'), nextW = wOf('comic-next'), countW = wOf('comic-pageno');
    if (skipW + countW + nextW + cg * 2 + SPARE_PX > pw - padX) {
      foot.classList.add(skipW + nextW + cg + SPARE_PX > pw - padX ? 'stack' : 'tight');
      if (foot.classList.contains('stack')) foot.classList.add('tight');
      pw = size();
      /* the taller row leaves the panels less room, the page comes out
         narrower, and the two buttons may no longer sit side by side after
         all */
      if (!foot.classList.contains('stack') && wOf('comic-skip') + wOf('comic-next') + cg + SPARE_PX > pw - padX) {
        foot.classList.add('stack');
        size();
      }
    }
    foot.classList.toggle('over', scr.scrollHeight > scr.clientHeight + 1);
  }
  window.addEventListener('resize', function () { if (comic) fitComic(); });
  function revealPanel() {
    var cells = $('comic-panels').children;
    if (comic.shown < cells.length) {
      cells[comic.shown].classList.add('shown');
      if (comic.deep) (function (cell) { setTimeout(function () { cell.classList.add('settled'); }, 650); })(cells[comic.shown]);
      comic.starts[comic.shown] = 0;
      comic.shown++;
    }
    var last = comic.page === comic.pages.length - 1 && comic.shown === cells.length;
    $('comic-next').textContent = last ? t('comic.go') : t('comic.next') + '  \u203a';
    if (last) fitComic();
    /* on a phone too short for the whole page a panel opens under the
       buttons; the page scrolls it up above them */
    var cell = cells[comic.shown - 1], foot = $('screen-comic').querySelector('.comic-foot');
    if (cell && foot.classList.contains('over')) {
      var d = cell.getBoundingClientRect().bottom - foot.getBoundingClientRect().top + 6;
      if (d > 0) $('screen-comic').scrollBy({ top: d, behavior: 'smooth' });
    }
  }
  function nextComic() {
    if (!comic || comic.turning) return;
    Sfx.click();
    if (comic.shown < comic.pages[comic.page].length) { revealPanel(); return; }
    if (comic.page < comic.pages.length - 1) {
      /* a deep comic turns its page: the panels swing away on their left
         edges, one after another, and the next page's swing in */
      if (comic.deep && !stillMotion()) {
        var was = comic;
        comic.turning = true;
        $('comic-panels').classList.add('turn');
        setTimeout(function () {
          if (comic !== was) return;                 // skipped while it turned
          $('comic-panels').classList.remove('turn');
          comic.turning = false;
          comic.page++; buildComicPage();
        }, 430);
        return;
      }
      comic.page++; buildComicPage(); return;
    }
    finishComic();
  }
  function stillMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  /* where the mouse is over a deep comic, for its panels to lean toward;
     a finger is not followed (it only taps), the panels sway by themselves */
  $('screen-comic').addEventListener('pointermove', function (e) {
    if (comic && comic.deep && e.pointerType === 'mouse') comic.mouse = { x: e.clientX, y: e.clientY, at: comic.f };
  });
  $('screen-comic').addEventListener('pointerleave', function () { if (comic) comic.mouse = null; });
  function finishComic() {
    if (!comic) return;
    if (comic.raf != null) cancelAnimationFrame(comic.raf);
    save.comicSeen[comic.id] = true;
    store();
    var done = comic.done;
    comic = null;
    if (Game.comicForget) Game.comicForget();           // the pictures of its animals
    $('comic-panels').classList.remove('turn');
    if (done) done(); else show('title');
  }
  function drawComic() {
    var cells = $('comic-panels').children;
    var k = Math.min(window.devicePixelRatio || 1, 2.5);
    comic.f++;
    var still = comic.deep && stillMotion();
    /* low effects keep the planes and the sway but not the blur and the
       shadow, the two that cost */
    var soft = comic.deep && !(Game.qualityNow && Game.qualityNow().fx >= 2);
    for (var i = 0; i < comic.shown; i++) {
      var cv = cells[i].querySelector('canvas');
      var w = cv.clientWidth || 300, h = Math.round(w * COMIC_H / COMIC_W);
      if (cv.width !== Math.round(w * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); }
      var c = cv.getContext('2d');
      c.setTransform(k * w / COMIC_W, 0, 0, k * w / COMIC_W, 0, 0);
      c.clearRect(0, 0, COMIC_W, COMIC_H);
      c.lineJoin = 'round'; c.lineCap = 'round';
      c.save();
      c.beginPath(); c.rect(0, 0, COMIC_W, COMIC_H); c.clip();
      var p = comic.pages[comic.page][i];
      if (comic.deep) {
        var cam = comicCam(i, cells[i], still);
        cmPaint(c, p, comic.starts[i]++, { px: k * w / COMIC_W, k: k, cam: cam, still: still, soft: soft });
      } else p.draw(c, comic.starts[i]++);
      c.restore();
    }
  }
  /* A deep panel's camera: toward the mouse while it moves over the page,
     otherwise a slow sway of its own (each panel out of step with the
     next), eased either way. The card leans with it, a few degrees. */
  function comicCam(i, cell, still) {
    var cam = comic.cam[i] || (comic.cam[i] = { x: 0, y: 0 });
    var tx = 0, ty = 0;
    if (!still) {
      var m = comic.mouse;
      if (m && comic.f - m.at < 240) {
        var r = cell.getBoundingClientRect();
        tx = Math.max(-1, Math.min(1, (m.x - (r.left + r.width / 2)) / (r.width * 0.75)));
        ty = Math.max(-1, Math.min(1, (m.y - (r.top + r.height / 2)) / (r.height * 0.75)));
      } else {
        var s = comic.f / 60;
        tx = Math.sin(s * 0.55 + i * 1.9) * 0.55;
        ty = Math.cos(s * 0.41 + i * 1.3) * 0.4;
      }
    }
    cam.x += (tx - cam.x) * 0.06; cam.y += (ty - cam.y) * 0.06;
    cell.style.setProperty('--ry', (cam.x * 5).toFixed(2) + 'deg');
    cell.style.setProperty('--rx', (-cam.y * 4).toFixed(2) + 'deg');
    return cam;
  }
  $('comic-next').addEventListener('click', nextComic);
  $('comic-panels').addEventListener('click', nextComic);
  $('comic-skip').addEventListener('click', function () { Sfx.click(); finishComic(); });
  $('sheet-skin-comic').addEventListener('click', function () {
    var id = sheetSkin;
    closeSheet();
    openComic(id, function () { show('shop'); });
  });

  /* The creature's three stories, under its perk in its window: an open
     chapter reads as its story; a closed one says what opens it and how
     far along it is. */
  function buildAlbum(id) {
    var box = $('sheet-skin-album');
    box.textContent = '';
    var h = document.createElement('div');
    h.className = 'album-head'; h.textContent = t('album.title');
    box.appendChild(h);
    for (var i = 0; i < 3; i++) {
      var p = albumProgress(save, id, i);
      var row = document.createElement('div');
      row.className = 'album-row' + (p.open ? ' open' : '');
      var lab = document.createElement('div');
      lab.className = 'album-ch';
      lab.textContent = t('album.chapter', { n: i + 1 }) + (p.open ? '' : '  ·  +' + ALBUM_PAY[i]);
      row.appendChild(lab);
      var txt = document.createElement('div');
      txt.className = 'album-txt';
      txt.textContent = p.open ? t('story.' + id + '.' + (i + 1)) : t('album.g.' + p.stat, { n: num(p.n) });
      row.appendChild(txt);
      if (!p.open) {
        var bar = document.createElement('div');
        bar.className = 'ach-bar';
        var fill = document.createElement('i');
        fill.style.width = Math.round(p.cur / p.n * 100) + '%';
        bar.appendChild(fill);
        row.appendChild(bar);
      }
      box.appendChild(row);
    }
  }
  /* ---- the transfer code (1.3.15): Android to iPhone and back ----
     The owner (11 Nov 2026): a code, no account. Out: this phone's save goes
     to the server (native.js) and its code is shown big. In: the code is
     typed, what it holds is shown, and only Replace takes it in, keeping
     this phone's graphics and the earlier first day; the board then takes
     its best and card afresh, as a new platform's player, and the cloud of
     this phone's own account is given it even where it holds more. */
  var xferCode = '', xferRaw = '', xferBusy = false;
  function xferPart(part, title) {
    ['xfer-outbox', 'xfer-inbox', 'xfer-sure'].forEach(function (id) { $(id).classList.toggle('hidden', id !== part); });
    $('xfer-title').textContent = t(title);
    xferSay('');
    $('sheet-xfer').classList.remove('hidden');
  }
  function xferSay(key, bad) {
    var m = $('xfer-msg');
    m.textContent = key ? t(key) : '';
    m.classList.toggle('bad', !!bad);
  }
  function xferFail(e) { xferSay(e === 'code' ? 'xfer.badcode' : e === 'busy' ? 'xfer.busy' : 'xfer.net', true); }
  function xferOut() {
    if (xferBusy || !PLAT.transferOut) return;
    xferPart('xfer-outbox', 'xfer.out');
    $('xfer-code').textContent = '';
    xferSay('xfer.making');
    xferBusy = true;
    store();
    PLAT.transferOut(JSON.stringify(save)).then(function (r) {
      xferBusy = false;
      $('xfer-code').textContent = r.code;
      xferSay('');
    }, function (e) { xferBusy = false; xferFail(e); });
  }
  function xferIn() {
    if (!PLAT.transferIn) return;
    xferCode = ''; xferRaw = '';
    xferPart('xfer-inbox', 'xfer.in');
    var inp = $('xfer-input');
    inp.value = '';
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 50);
  }
  function xferCheck() {
    var code = $('xfer-input').value.toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (xferBusy) return;
    if (code.length !== 7) { xferSay('xfer.badcode', true); return; }
    xferSay('xfer.looking');
    xferBusy = true;
    PLAT.transferIn(code).then(function (raw) {
      xferBusy = false;
      var o = null;
      try { o = JSON.parse(raw); } catch (e) {}
      if (!o || typeof o !== 'object') { xferSay('xfer.badcode', true); return; }
      xferCode = code; xferRaw = raw;
      var n = 0;
      if (Object.prototype.toString.call(o.owned) === '[object Array]')
        o.owned.forEach(function (id) { if (SKIN_BY_ID[id]) n++; });
      xferPart('xfer-sure', 'xfer.found');
      $('xfer-holds').textContent = t('xfer.holds', { best: num(Math.max(0, parseInt(o.best, 10) || 0)),
        fish: num(Math.max(0, parseInt(o.fish, 10) || 0)), gold: num(Math.max(0, parseInt(o.gold, 10) || 0)),
        n: Math.max(1, n), runs: num(Math.max(0, parseInt(o.runs, 10) || 0)) });
    }, function (e) { xferBusy = false; xferFail(e); });
  }
  function xferTake() {
    if (!xferRaw || Game.isRunning()) return;
    var gfx = save.gfx, since0 = save.since, code = xferCode;
    adopt(xferRaw);
    save.gfx = gfx;
    if (since0 && (!save.since || since0 < save.since)) save.since = since0;
    save.xfer = Date.now();
    /* a new platform's board and cards: the best and the card go up afresh */
    save.boardBest = 0; save.cardSent = 0;
    xferRaw = ''; xferCode = '';
    cloudForce = true;
    settle();
    store();
    if (PLAT.transferDone) PLAT.transferDone(code);
    Sfx.click();
    xferPart('', 'xfer.done');
    xferSay('xfer.doneline');
  }
  $('xfer-check').addEventListener('click', function () { Sfx.click(); xferCheck(); });
  $('xfer-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); xferCheck(); } });
  $('xfer-take').addEventListener('click', xferTake);

  function closeSheet() {
    var med = $('sheet-medal');
    if (med && !med.classList.contains('hidden')) { closeMedals(); return true; }
    settleLifeSale();
    /* the update's window put away (Later, the cross, Back, a tap beside
       it): only now does it count as seen; leaving the game with it up
       shows it again next time (the owner, 15 Dec 2026) */
    var upd = $('sheet-update');
    if (updShown && !upd.classList.contains('hidden') && !upd.classList.contains('upd-must')) {
      try { localStorage.setItem(UPD_SEEN, updShown + '|' + Date.now()); } catch (e) {}
      updShown = '';
    }
    var open = false, gift = isShown($('sheet-gift'));
    Array.prototype.forEach.call(document.querySelectorAll('.sheet'), function (sh) {
      if (sh.classList.contains('upd-must') && !sh.classList.contains('hidden')) { open = true; return; }   // too old to play on: it stays
      if (!sh.classList.contains('hidden')) { open = true; sh.classList.add('hidden'); }
    });
    sheetSkin = null;
    if (gift) tourSoon();                             // the medallions' first part: now the way to them
    return open;
  }

  /* A newer version in the store (the apps only, native.js; asked for by
     the owner, 20 Nov 2026). Shown on the title only, never over a run or
     another sheet; it waits there for the title as long as it takes.
     Asked a moment after the app starts, and again each time it comes back
     to the front if the last ask is ten minutes old (11 Dec 2026, the
     owner: on the iPhone the update's button never came up; an iPhone
     wakes a game from the background for days without starting it again,
     and the ask was only made at a start, then gave up after two minutes
     away from the title). Once put away (Later, the cross, Back: closeSheet),
     the same version waits a day before it is shown again (it was never
     again); merely shown, it comes back (the owner, 15 Dec 2026: seen and
     the game left, it never came again). A version older than the store's
     "min" gets it every time, with no way to put it away. No version
     number on it (the owner, the same day: players do not care to read
     it); the sheet keeps it in data-ver for the checks. Each note may be
     "Title: one plain sentence", the title shown above in bold. */
  var UPD_SEEN = 'icedash-update-seen', UPD_AGAIN = 24 * 3600000, UPD_GAP = 10 * 60000;
  var updInfo = null, updTimer = 0, updAskedAt = 0, updShown = '';
  function updSeen(v) {               // shown less than a day ago, this version?
    var s = '';
    try { s = localStorage.getItem(UPD_SEEN) || ''; } catch (e) {}
    var bar = s.indexOf('|'), ver = bar < 0 ? s : s.slice(0, bar), at = bar < 0 ? 0 : +s.slice(bar + 1) || 0;
    return ver === v && Date.now() - at < UPD_AGAIN;
  }
  function updShow() {
    updTimer = 0;
    if (!updInfo) return;
    if (currentScreen !== 'title' || document.querySelector('.sheet:not(.hidden)') || Game.isRunning()) {
      updTimer = setTimeout(updShow, 2000);   // until the title is in front, however long the run
      return;
    }
    var I = updInfo, sh = $('sheet-update');
    updInfo = null;
    sh.classList.toggle('upd-must', I.force);
    $('sheet-update-must').classList.toggle('hidden', !I.force);
    sh.setAttribute('data-ver', I.version);
    var lines = I.notes[getLang()] || I.notes.en || [], ul = $('sheet-update-notes');
    ul.textContent = '';
    (Array.isArray(lines) ? lines : [String(lines)]).slice(0, 8).forEach(function (l) {
      var s = String(l).replace(/^[•\-\s]+/, ''), cut = s.indexOf(': ');
      var li = document.createElement('li');
      if (cut > 0 && cut <= 40) {
        var b = document.createElement('b'); b.className = 'upd-what'; b.textContent = s.slice(0, cut);
        var p = document.createElement('span'); p.textContent = s.slice(cut + 2);
        li.appendChild(b); li.appendChild(p);
      } else li.textContent = s;
      ul.appendChild(li);
    });
    ul.parentNode.querySelector('.upd-head').classList.toggle('hidden', !ul.children.length);
    sh.classList.remove('hidden');
    updShown = I.force ? '' : I.version;
  }
  function updAsk() {
    updAskedAt = Date.now();
    PLAT.updateCheck().then(function (I) {
      if (!I || (!I.force && updSeen(I.version))) return;
      if (!$('sheet-update').classList.contains('hidden')) return;   // already up
      updInfo = I;
      if (!updTimer) updShow();
    }, function () {});
  }
  /* A link from a store's event card (native.js, icedasher://event/<id>):
     that event's page, once the title is in front (not over a run or a
     sheet; a new player gets there after the comic and the tutorial); an
     event that is not shown any more (over, nothing left to claim) is
     ignored. */
  var linkEv = null, linkTimer = 0;
  function linkShow() {
    linkTimer = 0;
    if (!linkEv) return;
    if (currentScreen !== 'title' || document.querySelector('.sheet:not(.hidden)') || Game.isRunning()) {
      linkTimer = setTimeout(linkShow, 1000);
      return;
    }
    var id = linkEv; linkEv = null;
    var shown = typeof eventsShown === 'function' ? eventsShown(save) : [];
    if (!shown.some(function (E) { return E.id === id; })) return;
    evOpen = id; show('event');
  }
  PLAT.openEvent = function (id) { linkEv = id; if (!linkTimer) linkShow(); };
  if (PLAT.linkEvent) { PLAT.openEvent(PLAT.linkEvent); PLAT.linkEvent = null; }

  if (PLAT.updateCheck) {
    setTimeout(updAsk, 2500);
    if (PLAT.onForeground) PLAT.onForeground(function () {
      if (Date.now() - updAskedAt >= UPD_GAP) setTimeout(updAsk, 1500);
    });
    $('sheet-update-go').addEventListener('click', function () {
      Sfx.click();
      if (PLAT.updateGo) PLAT.updateGo();
    });
  }

  $('shop-grid').addEventListener('click', function (e) {
    var c = e.target.closest ? e.target.closest('[data-pick]') : null;
    if (!c) return;
    Sfx.click();
    openSheet(c.getAttribute('data-pick'));
  });

  $('sheet-skin-btn').addEventListener('click', function () {
    var sk = SKIN_BY_ID[sheetSkin];
    if (!sk || this.disabled) return;
    if (this.getAttribute('data-go') === 'dragon') { closeSheet(); show('dragon'); return; }   // the dragon: from the egg
    if (this.getAttribute('data-go') === 'event') { evOpen = this.getAttribute('data-ev'); closeSheet(); show('event'); return; }   // the mammoth: from the Thaw
    if (this.getAttribute('data-go') === 'trophies') {   // Aurora, still out of reach
      closeSheet(); act('trophies'); return;
    }
    var bought = !owns(sk.id);
    if (!owns(sk.id) && sk.currency === 'trophy') {
      if (!trophySkinOpen(save)) return;
      save.owned.push(sk.id);
      Sfx.gold();
      var r0 = this.getBoundingClientRect();
      screenBurst('best', r0.left + r0.width / 2, r0.top + r0.height / 2);
    } else if (!owns(sk.id)) {
      if (balance(sk.currency) < sk.price) return;
      if (sk.currency === 'gold') save.gold -= sk.price; else save.fish -= sk.price;
      save.owned.push(sk.id);
      Sfx.gold();
    } else {
      Sfx.click();
    }
    save.equipped = sk.id;          // buying it puts it on straight away
    applyLook();
    achCheck(save);                 // owning things is a goal in its own right
    store();
    /* Chosen, the window has done its job: it closes, and the creature's
       tile takes the tick with a little pop so the change is seen. */
    closeSheet();
    buildShop();
    var tile = document.querySelector('#shop-grid [data-pick="' + sk.id + '"]');
    if (tile) tile.classList.add('just-chosen');
    /* bought, and it has a comic: its story opens straight away */
    if (bought && comicFor(sk.id) && !save.comicSeen[sk.id])
      openComic(sk.id, function () { show('shop'); });
  });
  /* A tap on the dimmed ground around a window closes it. */
  Array.prototype.forEach.call(document.querySelectorAll('.sheet'), function (sh) {
    sh.addEventListener('click', function (e) {
      if (e.target === this) { Sfx.click(); closeSheet(); }
    });
  });

  $('shop-supply').addEventListener('click', function (e) {
    var cb = e.target.closest ? e.target.closest('[data-buy-chest]') : null;
    if (cb) { if (!cb.disabled) buyChest(parseInt(cb.getAttribute('data-buy-chest'), 10)); return; }
    var b = e.target.closest ? e.target.closest('[data-buy-life]') : null;
    if (!b || b.disabled) return;
    if (save.fish < LIFE_PRICE || (save.lives || 0) >= LIFE_CAP) { Sfx.click(); return; }
    save.fish -= LIFE_PRICE;
    save.lives = (save.lives || 0) + 1;
    Sfx.gold();
    store();
    buildShop();
  });

  /* ------------------------ marked runs ---------------------- */
  function runUnlocked(i) {
    if (i === 0) return true;                        // the first is always open
    if (COURSES[i].event) return true;               // the Sakura Garden, open to all (1.3.4)
    return (save.courses[COURSES[i - 1].id] || 0) > 0;
  }

  /* Freeride is where the fish are, so it cannot be held back far: locking
     it behind all six lines would also lock a beginner out of the shop, and
     they clear the sixth roughly never. One line is enough — it is the run
     that teaches you what a tap does, and it is passed in a few attempts. */
  function freeUnlocked() { return !!PLAT.freeOpen || (save.courses[COURSES[0].id] || 0) > 0; }

  var marketWaitT = null;
  function marketWait() {
    var n = $('market-wait'); if (!n) return;
    n.classList.remove('hidden');
    if (marketWaitT) clearTimeout(marketWaitT);
    marketWaitT = setTimeout(function () { marketWaitT = null; n.classList.add('hidden'); }, 3200);
  }
  function refreshModes() {
    /* The .hidden class, not the hidden attribute: .btn-row sets
       display:flex, which beats the browser's own [hidden] rule, so the
       attribute did nothing and Continue sat there permanently. Everything
       else in this file hides things the same way. */
    var row = $('resume-row');
    var waits = Game.isRunning() && Game.isPaused();
    if (row) row.classList.toggle('hidden', !waits);
    Array.prototype.forEach.call(document.querySelectorAll('#screen-title [data-action="shop"]'), function (b) {
      b.classList.toggle('market-off', waits);
      b.setAttribute('aria-disabled', waits ? 'true' : 'false');
    });
    if (!waits && $('market-wait')) $('market-wait').classList.add('hidden');
    /* Every mode but the marked lines opens with the first of them: one
       line is what teaches you what a tap does. */
    var open = freeUnlocked();
    [['btn-free', 'free-sub', 'mode.free.sub'],
     ['btn-rush', 'rush-sub', 'mode.rush.sub'],
     ['btn-av', 'av-sub', 'mode.av.sub'],
     ['btn-daily', 'daily-sub', 'mode.daily.sub']].forEach(function (m) {
      var b = $(m[0]), sub = $(m[1]);
      if (!b || !sub) return;
      b.disabled = !open;
      b.classList.toggle('locked', !open);
      if (open) { sub.setAttribute('data-i18n', m[2]); sub.textContent = t(m[2]); }
      else {
        sub.removeAttribute('data-i18n');
        sub.textContent = t('mode.free.locked', { n: t('course.' + COURSES[0].id + '.name') });
      }
    });
    refreshDaily();
    /* More modes names what is behind it. Its badge is the day's new
       Daily Line: lit once a day until the list is opened (or the line is
       finished first). Inside, the Daily Line keeps a quiet mark until it
       is finished, so the reason to come back is not lost once seen. */
    var more = $('more-sub');
    var evAll = typeof eventsShown === 'function' ? eventsShown(save) : [], evOwed = 0, evNew = false;
    if (more) more.textContent = evAll.map(function (E) { return t('ev.' + E.name + '.short'); }).concat([t('mode.daily'), t('mode.rush'), t('mode.av')]).join(' · ');
    /* the events, first in the list while they run (or while a prize one
       gave waits): two buttons, each dressed as its prize */
    ['', '2', '3'].forEach(function (k, i) {
      var eb = $('btn-event' + k), evS = evAll[i] || null;
      if (!eb) return;
      eb.classList.toggle('hidden', !evS);
      if (!evS) return;
      var owed = eventOwed(save, evS).length, St = eventState(save, evS);
      evOwed += owed; if (!St.seen && eventOn(evS)) evNew = true;
      eb.setAttribute('data-ev', evS.id);
      eb.classList.toggle('btn-wreath', evS.name !== 'thaw' && evS.name !== 'anime');
      eb.classList.toggle('btn-thaw', evS.name === 'thaw');
      eb.classList.toggle('btn-anime', evS.name === 'anime');
      $('event' + k + '-name').textContent = t('ev.' + evS.name + '.name');
      $('event' + k + '-sub').textContent = (owed ? t('ev.claim')
                                            : evS.feats ? t('ev.feats.got', { n: St.got.length, m: evS.stages.length })
                                            : t('ev.have' + evPick(evS), { n: num(St.g) }) + ' / ' + num(evS.goal)) +
                                            ' · ' + evLeftText(evS);
      $('event' + k + '-badge').classList.toggle('hidden', !owed);
      $('event' + k + '-new').classList.toggle('hidden', !!St.seen || !eventOn(evS));
    });
    /* the dragon's egg, while it can be fed (or hatched) */
    /* shown to the event's end, hatched or not (hatched, it thanks the player) */
    var db = $('btn-dragon'), dShown = typeof dragonShown === 'function' && dragonShown(save);
    if (db) {
      db.classList.toggle('hidden', !dShown);
      if (dShown) {
        var DE = dragonState(save);
        $('dragon-sub').textContent = DE.hatched ? t('egg.done') : dragonReady(save) ? t('egg.ready')
          : t('egg.sub', { a: DE.fed, b: DRAGON.days, c: dragonToday(save), d: DRAGON.perDay }) + ' · ' + evLeftText(DRAGON);
        $('dragon-badge').classList.toggle('hidden', !dragonReady(save));
      }
    }
    var today = dailyKey(), dailyOpen = open && save.dailyLast !== today;
    /* A mode not yet ridden wears the same gold dot as an unfinished Daily
       Line: just opened, it is the newest thing on the screen. Ridden once,
       it has a best of its own, and that is how it is known. */
    var untried = { 'btn-free': open && !(save.best > 0),
                    'btn-rush': open && !(save.bestRush > 0),
                    'btn-av':   open && !(save.bestAv > 0),
                    'btn-daily': dailyOpen };
    for (var id in untried) { var mbtn = $(id); if (mbtn) mbtn.classList.toggle('todo', untried[id]); }
    var inside = untried['btn-daily'] || untried['btn-rush'] || untried['btn-av'];
    var mb = $('more-badge');
    /* the badge: something new inside, until the list has been opened today; or an event's prize waiting */
    if (mb) mb.classList.toggle('hidden', !(((inside || evNew) && save.modesSeen !== today) || evOwed));
  }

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
    if (!el || currentScreen !== 'event') return;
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
    evTimer = setInterval(function () { if (currentScreen === 'event') $('ev-left').textContent = evLeftText(ev); }, 30000);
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
    evTimer = setInterval(function () { if (currentScreen === 'event') $('ev-left').textContent = evLeftText(ev); }, 30000);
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
      if (currentScreen !== 'event') return;
      var box = $('sheet-prof-card'); box.textContent = '';
      box.appendChild(profileCard(myCard(), { best: save.best, size: 118, hero: true, mine: true }));
      $('sheet-prof-note').textContent = '';
      $('sheet-prof').classList.remove('hidden');
    }, 650);
    if (freed && comicFor(freed) && !save.comicSeen[freed])
      setTimeout(function () { if (currentScreen === 'event') openComic(freed, function () { show('event'); }); }, 1400);
  });

  /* The creature the purse is saving towards: the cheapest one not owned
     yet, in the money it is priced in. */
  function nextSkin() {
    var best = null;
    for (var i = 0; i < SKINS.length; i++) {
      var s = SKINS[i];
      if (!s.price || save.owned.indexOf(s.id) >= 0) continue;
      if (!best || (s.currency === 'fish' && (best.currency !== 'fish' || s.price < best.price))) best = s;
    }
    return best;
  }
  /* The creatures the Market badge is for: affordable now (or, for Aurora,
     ready to take) and not yet seen on the shelf that way. Opening the
     Market sees them all. The badge used to be lit whenever anything at all
     could be bought, which with a full purse meant always, and a badge that
     never goes out stops being read. */
  function affordableNow() {
    var out = [];
    var tsk = trophySkin();
    if (tsk && trophyWaiting()) out.push(tsk.id);
    for (var i = 0; i < SKINS.length; i++) {
      var s = SKINS[i];
      if (!s.price || save.owned.indexOf(s.id) >= 0) continue;
      if ((s.currency === 'gold' ? save.gold : save.fish) >= s.price) out.push(s.id);
    }
    return out;
  }
  function marketNews() {
    return affordableNow().filter(function (id) { return save.marketSeen.indexOf(id) < 0; });
  }
  function seeMarket() {
    var news = marketNews();
    if (!news.length) return;
    save.marketSeen = save.marketSeen.concat(news);
    store();
  }
  /* The Daily Line's button says how today is going and how long the
     streak is, so the reason to come back is on the title screen. */
  function refreshDaily() {
    var sub = $('daily-sub');
    if (!sub || !freeUnlocked()) return;
    var today = dailyKey(), st = save.daily && save.daily.key === today ? save.daily.stars : 0;
    /* A streak only counts if it reaches yesterday or today. */
    var streak = (save.dailyLast === today || save.dailyLast === dailyPrevKey(today))
               ? (save.dailyStreak || 0) : 0;
    sub.removeAttribute('data-i18n');
    sub.textContent = st
      ? t('mode.daily.today', { s: '★★★☆☆☆'.slice(3 - st, 6 - st), n: streak })
      : (streak ? t('mode.daily.wait', { n: streak }) : t('mode.daily.sub'));
  }

  function buildRuns() {
    var total = 0;
    for (var k = 0; k < COURSES.length; k++) total += (save.courses[COURSES[k].id] || 0);
    $('runs-count').textContent = t('runs.count', { a: total, b: COURSES.length * 3, n: COURSES.length * 3 });

    var list = $('runs-list');
    list.textContent = '';
    COURSES.forEach(function (cd, i) {
      var stars = save.courses[cd.id] || 0;
      var open = runUnlocked(i);

      var row = document.createElement('button');
      row.className = 'run-row' + (stars ? ' done' : '') + (open ? '' : ' locked');
      row.setAttribute('data-run', cd.id);
      if (!open) row.disabled = true;

      var no = document.createElement('div');
      no.className = 'run-no'; no.textContent = i + 1;
      row.appendChild(no);

      var mid = document.createElement('div');
      mid.className = 'run-mid';
      var nm = document.createElement('div');
      nm.className = 'run-name'; nm.textContent = t('course.' + cd.id + '.name');
      mid.appendChild(nm);
      var sub = document.createElement('div');
      sub.className = 'run-sub';
      /* Only the next one says HOW to open it. Five rows all repeating
         "Finish the one before" was five lines of the same sentence, and
         the one that mattered did not stand out among them. */
      /* The next one up is the locked line whose predecessor is OPEN. This
         used to test that the predecessor was finished — which is the very
         thing that unlocks this one — so it could never be true, and every
         locked row said "Locked". It now names the line to finish. */
      var nextUp = !open && i > 0 && runUnlocked(i - 1);
      sub.textContent = open
        ? t('biome.' + cd.biome) + '  ·  ' +
          t('runs.len', { n: Math.round(parseCourse(cd, 300).length * cd.step / 8) })
        : (nextUp ? t('runs.locked', { n: t('course.' + COURSES[i - 1].id + '.name') })
                  : t('runs.shut'));
      if (!open && !nextUp) sub.classList.add('run-shut');
      mid.appendChild(sub);
      row.appendChild(mid);

      var st = document.createElement('div');
      st.className = 'run-stars';
      st.textContent = open ? '★★★☆☆☆'.slice(3 - stars, 6 - stars) : '';
      row.appendChild(st);

      list.appendChild(row);
    });
  }

  $('runs-list').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-run]') : null;
    if (!b || b.disabled) return;
    Sfx.click();
    ride(b.getAttribute('data-run'));
  });

  /* -------------------------- trophies ----------------------- */
  function showWon(won, tasks, stories) {
    var box = $('over-won');
    tasks = tasks || []; stories = stories || [];
    box.textContent = '';
    box.classList.toggle('hidden', !won.length && !tasks.length && !stories.length);
    stories.forEach(function (st) {
      var row = document.createElement('div');
      row.className = 'won-row won-story';
      var sk = SKIN_BY_ID[st.id];
      row.textContent = t('album.won', { s: t('skin.' + st.id + '.name', null, sk ? sk.name : st.id), n: st.pay });
      box.appendChild(row);
    });
    tasks.forEach(function (tk) {
      var row = document.createElement('div');
      row.className = 'won-row won-task';
      row.textContent = t('tasks.done', { s: taskText(tk) }) + '   +' + TASK_PAY + '\u00a0' + t('cur.fish', { n: TASK_PAY });
      box.appendChild(row);
    });
    if (tasks.length && save.tasks.done.length === 3) {
      var all = document.createElement('div');
      all.className = 'won-row won-task';
      all.textContent = t('tasks.all') + '   +' + TASK_BONUS + '\u00a0' + t('cur.fish', { n: TASK_BONUS });
      box.appendChild(all);
    }
    won.forEach(function (a) {
      var row = document.createElement('div');
      row.className = 'won-row';
      row.textContent = t('ach.' + a.id + '.name') + ' — ' + t('ach.toclaim', { n: a.reward });
      box.appendChild(row);
    });
  }
  function taskText(tk) { return t('task.' + tk.id, { n: tk.n }); }
  function todaysDone() {
    return (save.tasks && save.tasks.key === dailyKey()) ? save.tasks.done : [];
  }
  function buildTasks() {
    var list = $('tasks-list'), done = todaysDone();
    list.textContent = '';
    tasksFor(dailyKey()).forEach(function (tk) {
      var got = done.indexOf(tk.id) >= 0;
      var row = document.createElement(got ? 'div' : 'button');
      row.className = 'task-row' + (got ? ' got' : ' go');
      if (!got) row.setAttribute('data-go', tk.go || 'free');
      var tick = document.createElement('span'); tick.className = 'task-tick'; tick.textContent = got ? '✓' : '';
      var tx = document.createElement('span'); tx.className = 'task-txt'; tx.textContent = taskText(tk);
      var pay = document.createElement('span'); pay.className = 'task-pay'; pay.textContent = '+' + TASK_PAY;
      row.appendChild(tick); row.appendChild(tx); row.appendChild(pay);
      if (!got) row.appendChild(goMark());
      list.appendChild(row);
    });
    $('tasks-note').textContent = t('tasks.note', { n: TASK_BONUS });
  }

  function buildAch() {
    /* Sweep before drawing. A goal can be satisfied by a route that never
       passes through the end-of-run check — an older save, a rule that
       changed, a target that moved — and without this it would sit there
       reading 30 / 30 and locked. */
    if (achCheck(save).length) store();
    var done = achDone();
    $('ach-count').textContent = t('ach.count', { a: done, b: ACHIEVEMENTS.length });
    buildPrize(done);

    /* More than one waiting: one tap takes the lot. */
    var owedAll = achUnclaimed(save), ca = $('ach-claim-all');
    ca.classList.toggle('hidden', owedAll.length < 2);
    if (owedAll.length >= 2) {
      var sum = 0; owedAll.forEach(function (a) { sum += a.reward; });
      ca.textContent = t('ach.claimall', { n: sum });
    }

    var list = $('ach-list');
    list.textContent = '';
    /* the ones waiting to be paid come first, where they are seen; then the
       ones still to earn; the ones earned and paid go last (the owner,
       18 Nov 2026: what is left to do above what is done) */
    var order = owedAll.concat(
      ACHIEVEMENTS.filter(function (a) { return owedAll.indexOf(a) < 0 && save.ach.indexOf(a.id) < 0; }),
      ACHIEVEMENTS.filter(function (a) { return owedAll.indexOf(a) < 0 && save.ach.indexOf(a.id) >= 0; }));
    order.forEach(function (a) {
      var p = achProgress(a, save);
      var got = save.ach.indexOf(a.id) >= 0;

      /* one not yet earned is a button to where it is earned (a.go) */
      var row = document.createElement(got ? 'div' : 'button');
      row.className = 'ach-row' + (got ? ' got' : ' go');
      if (!got) row.setAttribute('data-go', a.go || 'free');

      var ico = document.createElement('div');
      ico.className = 'ach-ico' + (got ? ' got' : '');
      row.appendChild(ico);

      var mid = document.createElement('div');
      mid.className = 'ach-mid';
      var nm = document.createElement('div');
      nm.className = 'ach-name'; nm.textContent = t('ach.' + a.id + '.name');
      mid.appendChild(nm);
      var ds = document.createElement('div');
      ds.className = 'ach-desc'; ds.textContent = t('ach.' + a.id + '.desc');
      mid.appendChild(ds);

      var bar = document.createElement('div');
      bar.className = 'ach-bar';
      var fill = document.createElement('i');
      fill.style.width = Math.round(p.cur / Math.max(1, p.goal) * 100) + '%';
      bar.appendChild(fill);
      mid.appendChild(bar);
      row.appendChild(mid);

      var right = document.createElement('div');
      right.className = 'ach-right';
      var owed = got && save.claimed.indexOf(a.id) < 0;
      if (owed) {
        /* earned, and the fish are waiting for a tap */
        row.classList.add('owed');
        var cb = document.createElement('button');
        cb.className = 'btn btn-sm btn-gold ach-claim';
        cb.setAttribute('data-claim', a.id);
        cb.appendChild(document.createTextNode(t('ach.claim') + ' +' + a.reward));
        right.appendChild(cb);
      } else {
        right.textContent = got ? ('✓ ' + t('ach.earned'))
                                : (p.cur + ' / ' + p.goal);
        var rew = document.createElement('small');
        rew.textContent = '+' + a.reward + '\u00a0' + t('cur.fish', { n: a.reward });
        right.appendChild(rew);
      }
      row.appendChild(right);
      if (!got) row.appendChild(goMark());

      list.appendChild(row);
    });
  }

  function achDone() {
    var n = 0;
    for (var i = 0; i < ACHIEVEMENTS.length; i++) if (save.ach.indexOf(ACHIEVEMENTS[i].id) >= 0) n++;
    return n;
  }
  function trophySkin() {
    for (var i = 0; i < SKINS.length; i++) if (SKINS[i].currency === 'trophy') return SKINS[i];
    return null;
  }
  /* every trophy earned, and she has not been taken yet */
  function trophyWaiting() { var sk = trophySkin(); return !!sk && !owns(sk.id) && trophySkinOpen(save); }
  /* The prize at the top of Trophies: the creature every trophy opens,
     with how far there is to go — the reason to finish the board. */
  function buildPrize(done) {
    var sk = trophySkin(), box = $('ach-prize');
    if (!sk || !box) return;
    box.textContent = '';
    var cv = document.createElement('canvas');
    cv.className = 'skin-pic prize-pic';
    box.appendChild(cv);
    Game.drawSkinPreview(cv, sk.id, 72);
    var mid = document.createElement('div');
    mid.className = 'prize-mid';
    var h = document.createElement('div');
    h.className = 'prize-name'; h.textContent = t('skin.' + sk.id + '.name', null, sk.name);
    mid.appendChild(h);
    var d = document.createElement('div');
    d.className = 'prize-desc';
    d.textContent = owns(sk.id) ? t('ach.prize.yours') : t('ach.prize.desc');
    mid.appendChild(d);
    if (!owns(sk.id)) {
      var bar = document.createElement('div');
      bar.className = 'ach-bar';
      var fill = document.createElement('i');
      fill.style.width = Math.round(done / ACHIEVEMENTS.length * 100) + '%';
      bar.appendChild(fill);
      mid.appendChild(bar);
    }
    box.appendChild(mid);
    if (trophyWaiting()) {
      var b = document.createElement('button');
      b.className = 'btn btn-sm btn-gold prize-take';
      b.id = 'prize-take';
      b.textContent = t('shop.trophytake');
      box.appendChild(b);
    } else if (!owns(sk.id)) {
      var c = document.createElement('div');
      c.className = 'prize-count'; c.textContent = done + ' / ' + ACHIEVEMENTS.length;
      box.appendChild(c);
    }
    box.classList.toggle('won', owns(sk.id));
  }

  /* Claiming: the fish go into the purse with a burst from the button. */
  function claimFx(el, paid) {
    if (!paid) return;
    Sfx.gold(); buzz(28);
    var r = el.getBoundingClientRect();
    screenBurst('gold', r.left + r.width / 2, r.top + r.height / 2);
    store();
    buildAch();
  }
  $('ach-list').addEventListener('click', function (e) {
    var g = e.target.closest ? e.target.closest('[data-go]') : null;
    if (g) { goEarn(g.getAttribute('data-go')); return; }
    var b = e.target.closest ? e.target.closest('[data-claim]') : null;
    if (!b) return;
    claimFx(b, achClaim(save, b.getAttribute('data-claim')));
  });
  $('tasks-list').addEventListener('click', function (e) {
    var g = e.target.closest ? e.target.closest('[data-go]') : null;
    if (g) goEarn(g.getAttribute('data-go'));
  });

  /* A trophy or a task not yet earned, tapped: straight to where it is
     earned (asked for by the owner, 17 Nov 2026). Its `go` (see
     achievements.js) names the place. Freeride and the modes open only
     after First Light, so until then everything leads to the lines. */
  function goMark() {
    var m = document.createElement('span');
    m.className = 'go-mark';
    m.setAttribute('aria-hidden', 'true');
    m.textContent = '\u203a';
    return m;
  }
  function lineToRide(wantThree) {
    for (var i = 0; i < COURSES.length; i++) {
      if (!runUnlocked(i)) break;
      var st = save.courses[COURSES[i].id] || 0;
      if (wantThree ? st < 3 : st === 0) return COURSES[i].id;
    }
    return null;
  }
  function goEarn(where) {
    Sfx.click();
    if (where === 'shop') {
      if (Game.isRunning() && Game.isPaused()) { shopBack = null; show('title'); marketWait(); return; }   // 1.3.6: not while a run waits
      shopBack = currentScreen; show('shop'); return;
    }
    if (where === 'lines' || where === 'stars' || !freeUnlocked()) {
      var id = lineToRide(where === 'stars');
      if (id) ride(id); else { shopBack = currentScreen; show('runs'); }
      return;
    }
    if (where === 'rush' || where === 'avalanche') { ride(null, where); return; }
    if (where === 'daily') { ride('daily'); return; }
    ride(null);
  }
  $('ach-prize').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.prize-take') : null;
    var sk = trophySkin();
    if (!b || !sk || !trophyWaiting()) return;
    save.owned.push(sk.id);
    save.equipped = sk.id;          // taken, and put on straight away
    applyLook();
    achCheck(save);
    Sfx.gold(); buzz([30, 40, 60]);
    var r = b.getBoundingClientRect();
    screenBurst('best', r.left + r.width / 2, r.top + r.height / 2);
    store();
    buildAch();
  });
  $('ach-claim-all').addEventListener('click', function () {
    var paid = 0;
    achUnclaimed(save).forEach(function (a) { paid += achClaim(save, a.id); });
    claimFx(this, paid);
  });

  /* -------------------------- settings ----------------------- */
  /* Flags drawn as inline SVG: no image files, and emoji flags do not
     exist on Windows. The Union Jack's diagonals need a clip path, and a
     page may hold two of it at once, so every copy gets its own id. */
  var flagN = 0;
  function flag(id) {
    var f;
    if (id === 'ru') f = '<rect width="60" height="10" fill="#ffffff"/><rect y="10" width="60" height="10" fill="#0039a6"/>' +
                         '<rect y="20" width="60" height="10" fill="#d52b1e"/>';
    else if (id === 'ro') f = '<rect width="20" height="30" fill="#002b7f"/><rect x="20" width="20" height="30" fill="#fcd116"/>' +
                              '<rect x="40" width="20" height="30" fill="#ce1126"/>';
    else if (id === 'es') f = '<rect width="60" height="30" fill="#aa151b"/><rect y="7.5" width="60" height="15" fill="#f1bf00"/>';
    else if (id === 'de') f = '<rect width="60" height="10" fill="#000000"/><rect y="10" width="60" height="10" fill="#dd0000"/>' +
                              '<rect y="20" width="60" height="10" fill="#ffce00"/>';
    else if (id === 'pt') f = '<rect width="60" height="30" fill="#009c3b"/>' +           // Brazilian Portuguese: Brazil's flag
                              '<path d="M30,3 L56,15 L30,27 L4,15 Z" fill="#ffdf00"/>' +
                              '<circle cx="30" cy="15" r="7" fill="#002776"/>' +
                              '<path d="M23.4,13.6 Q30,12 36.6,16.6" stroke="#ffffff" stroke-width="1.2" fill="none"/>';
    else {
      var c = 'uj' + (++flagN);
      f = '<clipPath id="' + c + '"><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath>' +
          '<rect width="60" height="30" fill="#012169"/>' +
          '<path d="M0,0 60,30M60,0 0,30" stroke="#ffffff" stroke-width="6"/>' +
          '<path d="M0,0 60,30M60,0 0,30" clip-path="url(#' + c + ')" stroke="#c8102e" stroke-width="4"/>' +
          '<path d="M30,0v30M0,15h60" stroke="#ffffff" stroke-width="10"/>' +
          '<path d="M30,0v30M0,15h60" stroke="#c8102e" stroke-width="6"/>';
    }
    var w = document.createElement('span');
    w.className = 'flag';
    w.setAttribute('aria-hidden', 'true');
    w.innerHTML = '<svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice">' + f + '</svg>';
    return w;
  }
  function langLabel(id) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].id === id) return LANGS[i].label;
    return id;
  }

  function buildSettings() {
    /* the transfer code: the apps only, and not while a run waits behind
       the pause (a save brought in would land under it) */
    $('set-xfer').classList.toggle('hidden', !PLAT.transferOut || Game.isRunning());
    var open = $('lang-open');
    open.textContent = '';
    open.appendChild(flag(getLang()));
    var nm = document.createElement('span');
    nm.className = 'lang-name'; nm.textContent = langLabel(getLang());
    open.appendChild(nm);
    open.setAttribute('aria-label', t('set.language') + ': ' + langLabel(getLang()));
    syncToggles();
    syncQuality();
    $('set-pause').value = save.pauseLeft ? 'left' : 'right';
  }
  function buildLangs() {
    var row = $('lang-row');
    row.textContent = '';
    LANGS.forEach(function (L) {
      var on = getLang() === L.id;
      var b = document.createElement('button');
      b.className = 'lang-row' + (on ? ' on' : '');
      b.setAttribute('data-lang', L.id);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.appendChild(flag(L.id));
      var nm = document.createElement('span');
      nm.className = 'lang-name'; nm.textContent = L.label;
      b.appendChild(nm);
      row.appendChild(b);
    });
  }

  $('lang-row').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-lang]') : null;
    if (!b) return;
    var id = b.getAttribute('data-lang');
    /* the language already in use: nothing to switch, the list just closes */
    if (id === getLang()) { Sfx.click(); closeSheet(); return; }
    setLang(id);
    save.lang = getLang();
    store();
    Sfx.click();
    /* Everything already on the page is re-read, and the two screens that
       build themselves are rebuilt, so nothing is left in the old language. */
    applyI18n();
    buildSettings();
    buildShop();
    closeSheet();                   // picked: the list has done its job
    if (currentScreen === 'title') show('title');
  });

  /* --------------------------- tapping ----------------------- */
  /* The control has to answer anywhere on the screen. Binding it to the
     canvas meant that on a tall phone the parts of the display outside the
     drawing surface — including where a thumb naturally rests — swallowed
     every tap. Two fingers landing together count as one tap, or the
     direction would flip twice and nothing would appear to happen. */
  var lastTap = -1e9;
  window.addEventListener('pointerdown', function (e) {
    if (currentScreen !== 'game' || Game.isPaused()) return;
    if (e.target && e.target.closest && e.target.closest('button, [data-action]')) return;
    /* Every finger that lands steers. A second finger down while the first
       was still on the glass used to pause, and playing fast, both thumbs
       or a quick double tap, paused the run (the owner, 18 Nov 2026). The
       button in the corner pauses. */
    var now = e.timeStamp || Date.now();
    if (now - lastTap < 45) return;
    lastTap = now;
    Game.tap();
  });
  document.addEventListener('contextmenu', function (e) {
    if (currentScreen === 'game') e.preventDefault();
  });
  /* and no selection starts anywhere, a held tap included (there are no
     fields to type in) */
  document.addEventListener('selectstart', function (e) { e.preventDefault(); });

  /* ------------------------- keyboard ------------------------ */
  /* Esc is never swallowed: Design req. 2 forbids preventDefault() on it. */
  window.addEventListener('keydown', function (e) {
    /* typing a transfer code: its W and space are letters, not taps */
    if (e.target && e.target.tagName === 'INPUT' && e.key !== 'Escape') return;
    if (e.key === 'Escape') {
      if (closeSheet()) { Sfx.click(); return; }
      /* the comic has its own Skip where the back arrow would sit */
      if (currentScreen === 'comic') { Sfx.click(); finishComic(); return; }
      if (BACKABLE[currentScreen]) { act('back-title'); }
      else if (currentScreen === 'pause') act('resume');
      /* Esc also leaves fullscreen; a platform that keeps it out of play
         (noEscPause) pauses only by P or the button. */
      else if (Game.isRunning() && !Game.isPaused() && !PLAT.noEscPause) { Game.pause(); show('pause'); }
      return;
    }
    if (e.key === ' ' || e.key === 'Spacebar' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      if (currentScreen === 'game' && !Game.isPaused()) Game.tap();
      return;
    }
    if (!Game.hasRun()) return;
    if (e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      if (Game.isPaused()) { if (currentScreen === 'pause') act('resume'); }
      else if (Game.isRunning()) { Game.pause(); show('pause'); }
    }
  });

  function firstGesture() {
    Sfx.unlock(); Sfx.sound(save.sfx); Sfx.music(save.music);
    window.removeEventListener('pointerdown', firstGesture);
    window.removeEventListener('keydown', firstGesture);
  }
  window.addEventListener('pointerdown', firstGesture);
  window.addEventListener('keydown', firstGesture);

  /* --------------------------- boot -------------------------- */
  setLang(save.lang);
  applyI18n();
  Sfx.sound(save.sfx);
  syncToggles();
  applyGfx(qRecord());
  show('title');
  /* the title was measured in the fallback font; measure it again in its own */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitScreen);

  requestAnimationFrame(function () {
    loadSave().then(function () {
      canSave = true;
      /* a new player's first day is today; one from before 1.3.12 had none
         kept and counts from the day of the update */
      if (!save.since) { save.since = Date.now(); store(); }
      settle(true);
      if (cloudKnown) store();      // the cloud's save kept here, or this one given to it
      /* Someone who has never ridden at all goes straight into the
         tutorial instead of a menu of things they have no words for yet.
         An existing save with runs in it never sees it unasked. */
      if (!save.tutDone && !save.runs && currentScreen === 'title') {
        /* and before that, Snowcap's three pages: who he is and what the
           hill asks of him, so the first tap has a story behind it */
        if (!save.comicSeen.snowcap) openComic('snowcap', function () { ride('tutorial'); });
        else ride('tutorial');
      }
      else show(currentScreen === 'title' ? 'title' : currentScreen);
    });
  });
})();
