/* ===========================================================
   ui-transfer.js — the transfer code (1.3.15): a player's progress from Android to the
   iPhone and back
   -----------------------------------------------------------
   Moved out of ui.js unchanged (17 Dec 2026, SYSTEMS 263; the owner:
   "poti sa separi totul in fisiere aparte sa fie comod pe viitor de
   lucrat"). ui.js calls makeTransfer() once where this code used to be,
   handing it what it uses from there: what ui.js changes as it runs
   (the save, the screen that is up, ...) is read through UX when used,
   so it is never a stale copy; what ui.js uses from here comes back on
   the object it returns. Load this file before ui.js.
   =========================================================== */
function makeTransfer(UX) {
  'use strict';
  /* from ui.js, as they are there */
  var $ = UX.$, LIFE_CAP = UX.LIFE_CAP, LIFE_PRICE = UX.LIFE_PRICE, PLAT = UX.PLAT,
      act = UX.act, adopt = UX.adopt, applyLook = UX.applyLook, balance = UX.balance,
      buildShop = UX.buildShop, buyChest = UX.buyChest, closeMedals = UX.closeMedals, isShown = UX.isShown,
      num = UX.num, openComic = UX.openComic, openSheet = UX.openSheet, owns = UX.owns,
      save = UX.save, screenBurst = UX.screenBurst, settle = UX.settle, settleLifeSale = UX.settleLifeSale,
      show = UX.show, store = UX.store, tourSoon = UX.tourSoon;
  /* read through UX when used, as ui.js has them then: EVT, cloudForce, currentScreen, sheetSkin */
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
    UX.cloudForce = true;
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
    UX.sheetSkin = null;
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
    if (UX.currentScreen !== 'title' || document.querySelector('.sheet:not(.hidden)') || Game.isRunning()) {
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
    if (UX.currentScreen !== 'title' || document.querySelector('.sheet:not(.hidden)') || Game.isRunning()) {
      linkTimer = setTimeout(linkShow, 1000);
      return;
    }
    var id = linkEv; linkEv = null;
    var shown = typeof eventsShown === 'function' ? eventsShown(save) : [];
    if (!shown.some(function (E) { return E.id === id; })) return;
    UX.EVT.evOpen = id; show('event');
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
    var sk = SKIN_BY_ID[UX.sheetSkin];
    if (!sk || this.disabled) return;
    if (this.getAttribute('data-go') === 'dragon') { closeSheet(); show('dragon'); return; }   // the dragon: from the egg
    if (this.getAttribute('data-go') === 'event') { UX.EVT.evOpen = this.getAttribute('data-ev'); closeSheet(); show('event'); return; }   // the mammoth: from the Thaw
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
      giveWithSkins(save);          // the pika's explorer comes with him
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
    /* bought, and it has a comic: its story opens straight away. Not the
       pika's in the first friend's tour (save.starter 1): since his comic came
       (22 Dec 2026) it opened halfway through the tour, a second comic in a
       new player's first minutes, and the hand lost its way; it waits in
       his window (Read the comic) instead */
    if (bought && comicFor(sk.id) && !save.comicSeen[sk.id] && save.starter !== 1)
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
  return {
    closeSheet: closeSheet,
    xferIn: xferIn,
    xferOut: xferOut
  };
}
