/* ===========================================================
   ui-tour.js — the medallions' first part and the way to them, shown once to every
   player (the hand that points the way)
   -----------------------------------------------------------
   Moved out of ui.js unchanged (17 Dec 2026, SYSTEMS 263; the owner:
   "poti sa separi totul in fisiere aparte sa fie comod pe viitor de
   lucrat"). ui.js calls makeTour() once where this code used to be,
   handing it what it uses from there: what ui.js changes as it runs
   (the save, the screen that is up, ...) is read through UX when used,
   so it is never a stale copy; what ui.js uses from here comes back on
   the object it returns. Load this file before ui.js.
   =========================================================== */
function makeTour(UX) {
  'use strict';
  /* from ui.js, as they are there */
  var $ = UX.$, save = UX.save, shopTabTo = UX.shopTabTo, store = UX.store;
  /* read through UX when used, as ui.js has them then: canSave, currentScreen */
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
  /* Only until 20 Jan 2027, the end of the day where the phone is (the
     owner, 21 Dec 2026: "sa arate tutorialul doar pentru urmatoarele 30 de
     zile, caci pe viitor asta va ramane un feature simplu"). Past it no
     gift waits with the first part and no hand shows the way, also for one
     left halfway; the medallions stay, found the ordinary way, parts out
     of the chests. */
  var MED_TOUR_UNTIL = new Date(2027, 0, 21).getTime();
  function medTourTime() { return Date.now() < MED_TOUR_UNTIL; }
  function medTourOn() { return !!(save.med && save.med.intro === 1) && medTourTime(); }
  /* past the first-run tutorial, or a player from before it (runs, never a tutorial) */
  function medGiftDue() { return !!(save.med && save.med.intro === 0 && (save.tutDone || save.runs > 0) && UX.canSave && !starterOn() && medTourTime()); }
  /* ---- The first friend (1.3.19; the owner, 18 Dec 2026: after the
     tutorial, show the new player how to take a creature, the free pika,
     and put on its skin, free with it). Only for a save that starts with
     the tutorial (save.starter: 1 while it runs, 2 done; 0, an older
     player, never). The same hand, one tap at a time: the Market, the
     pika, Take, the explorer skin, then Play. It comes before the
     medallions' tour, which waits for it. ---- */
  var STARTER = 'pika', STARTER_ALT = 'explorer';
  function starterOn() { return save.starter === 1; }
  function starterWhere() {
    var skin = $('sheet-skin'), other = false;
    Array.prototype.forEach.call(document.querySelectorAll('.sheet'), function (sh) {
      if (sh !== skin && isShown(sh)) other = true;
    });
    if (other) return null;
    var owned = save.owned.indexOf(STARTER) >= 0, worn = owned && save.alts.on[STARTER] === STARTER_ALT;
    if (isShown(skin)) {
      if (UX.sheetSkin !== STARTER) return null;
      if (!owned) return { at: 's-take', els: [$('sheet-skin-btn')], say: 'stour.take' };
      if (!worn) return { at: 's-alt', els: [document.querySelector('#sheet-alts [data-alt="' + STARTER_ALT + '"]')], say: 'stour.skin' };
      return { at: 's-done', els: [$('sheet-skin-pic')], say: 'stour.done', ok: 'stour.play' };
    }
    if (UX.currentScreen === 'shop')
      return { at: 'shop', els: [document.querySelector('#shop-grid [data-pick="' + STARTER + '"]')], say: 'stour.pika' };
    if (UX.currentScreen === 'title' && !(Game.isRunning() && Game.isPaused()))
      return { at: 'title', els: [document.querySelector('#screen-title .market-btn[data-action="shop"]')], say: 'stour.market' };
    return null;
  }
  function tourOn() { return starterOn() || medTourOn(); }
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
    if (starterOn()) return starterWhere();
    if (!medTourOn()) return null;
    var med = $('sheet-medal'), skin = $('sheet-skin'), other = false;
    Array.prototype.forEach.call(document.querySelectorAll('.sheet'), function (sh) {
      if (sh !== med && sh !== skin && isShown(sh)) other = true;
    });
    if (other) return null;
    if (isShown(med)) return { at: 'medal', els: [med.querySelector('.med-parts'), $('med-list')], say: 'medtour.text', ok: true };
    if (isShown(skin)) return isShown($('sheet-skin-med')) ? { at: 'slot', els: [$('sheet-skin-med')], say: 'medtour.slot' } : null;
    if (UX.currentScreen === 'shop')
      return { at: 'shop', els: [document.querySelector('#shop-grid [data-pick="' + save.equipped + '"]')], say: 'medtour.creature' };
    if (UX.currentScreen === 'title' && !(Game.isRunning() && Game.isPaused()))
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
      if (!tourOn() || (UX.currentScreen !== 'title' && UX.currentScreen !== 'shop')) tourStop();
      return;
    }
    if (w.at !== tour.at) {
      tour.at = w.at;
      if (w.at === 'shop' && w.els[0].scrollIntoView) { w.els[0].scrollIntoView({ block: 'center' }); r = tourRect(w.els); }
      o.querySelector('.mt-text').textContent = t(w.say);
      var ok = o.querySelector('.mt-ok');
      ok.textContent = t(typeof w.ok === 'string' ? w.ok : 'medtour.ok');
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
      if (starterOn()) {                              // the first friend chosen and dressed: off to ride
        save.starter = 2; store();
        Sfx.click(); tourStop();
        UX.closeSheet(); UX.rideFirst();               // First Light, as the ready card's button did
        return;
      }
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
    if (!tourOn() || tour.timer) return;
    tour.timer = setInterval(tourStep, 200);
    setTimeout(tourStep, 0);
  }
  function tourStop() {
    if (tour.timer) clearInterval(tour.timer);
    tour.timer = 0; tour.at = '';
    if (tour.el) tour.el.classList.add('hidden');
  }
  return {
    isShown: isShown,
    medGiftDue: medGiftDue,
    starterOn: starterOn,
    tourSoon: tourSoon
  };
}
