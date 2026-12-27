/* ===========================================================
   ui-medals.js — the medallions' window under a creature (the parts are in medals.js)
   -----------------------------------------------------------
   Moved out of ui.js unchanged (17 Dec 2026, SYSTEMS 263; the owner:
   "poti sa separi totul in fisiere aparte sa fie comod pe viitor de
   lucrat"). ui.js calls makeMedalsUi() once where this code used to be,
   handing it what it uses from there: what ui.js changes as it runs
   (the save, the screen that is up, ...) is read through UX when used,
   so it is never a stale copy; what ui.js uses from here comes back on
   the object it returns. Load this file before ui.js.
   =========================================================== */
function makeMedalsUi(UX) {
  'use strict';
  /* from ui.js, as they are there */
  var $ = UX.$, buzz = UX.buzz, owns = UX.owns, save = UX.save,
      store = UX.store;
  /* read through UX when used, as ui.js has them then: stillMotion */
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
    var a = UX.stillMotion() ? 0 : (2.5 + sw.kick * Math.exp(-(now - sw.kt) / 1600)) *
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
    if (!medSwayRaf && !UX.stillMotion()) medSwayRaf = requestAnimationFrame(medSwayLoop);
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
  return {
    closeMedals: closeMedals,
    medBtn: medBtn,
    medCount: medCount,
    medDo: medDo,
    medWorn: medWorn,
    openMedals: openMedals
  };
}
