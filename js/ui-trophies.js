/* ===========================================================
   ui-trophies.js — the trophies and the day's tasks: their screen, what was won, a prize claimed
   -----------------------------------------------------------
   Moved out of ui.js unchanged (17 Dec 2026, SYSTEMS 263; the owner:
   "poti sa separi totul in fisiere aparte sa fie comod pe viitor de
   lucrat"). ui.js calls makeTrophies() once where this code used to be,
   handing it what it uses from there: what ui.js changes as it runs
   (the save, the screen that is up, ...) is read through UX when used,
   so it is never a stale copy; what ui.js uses from here comes back on
   the object it returns. Load this file before ui.js.
   =========================================================== */
function makeTrophies(UX) {
  'use strict';
  /* from ui.js, as they are there */
  var $ = UX.$, PLAT = UX.PLAT, applyLook = UX.applyLook, buzz = UX.buzz, freeUnlocked = UX.freeUnlocked,
      marketWait = UX.marketWait, owns = UX.owns, ride = UX.ride, runUnlocked = UX.runUnlocked,
      save = UX.save, screenBurst = UX.screenBurst, show = UX.show, store = UX.store;
  /* read through UX when used, as ui.js has them then: currentScreen, shopBack */
  /* -------------------------- trophies ----------------------- */
  function showWon(won, tasks, stories, parts, have) {
    var box = $('over-won');
    tasks = tasks || []; stories = stories || [];
    box.textContent = '';
    box.classList.toggle('hidden', !won.length && !tasks.length && !stories.length && !(parts > 0));
    if (parts > 0) box.appendChild(partRow(parts, have || 0));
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
  /* A medallion part won on the hill (a rolling boulder broken by the
     snowball): its own row, first, with the six places and how many are
     filled now, what it was for and how far to a medallion (the owner,
     24 Dec 2026: "adauga la sfarsit de cursa iconita + text sa fie mai pe
     inteles"; it had been "medallion parts: +1" at the end of the line of
     fish and gold, and was missed) */
  function partRow(parts, have) {
    var row = document.createElement('div');
    row.className = 'won-row won-part';
    var cv = document.createElement('canvas'), S = 52;
    cv.setAttribute('aria-hidden', 'true');
    if (cv.getContext && typeof paintParts === 'function') {
      var k = Math.min(window.devicePixelRatio || 1, 2.5);
      cv.width = cv.height = Math.round(S * k);
      var c = cv.getContext('2d');
      var paint = function (n) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(k, 0, 0, k, 0, 0); paintParts(c, S, Math.min(6, n)); };
      /* the places as they were, then the new part(s) put in */
      var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      paint(still ? have : have - parts);
      if (!still) setTimeout(function () { paint(have); cv.classList.add('bump'); }, 550);
    }
    var tx = document.createElement('div'), b = document.createElement('b'),
        why = document.createElement('span'), far = document.createElement('span');
    b.textContent = t('over.part.got', { n: parts });
    why.textContent = t('over.part.why');
    far.className = 'far';
    far.textContent = have >= 6 ? t('over.part.ready') : t('over.part.have', { n: have });
    tx.appendChild(b); tx.appendChild(why); tx.appendChild(far);
    row.appendChild(cv); row.appendChild(tx);
    return row;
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
    /* the same trophies in Play Games / Game Center (native.js), once there is a board */
    $('ach-store').classList.toggle('hidden', !(PLAT.achShow && PLAT.boardReady && PLAT.boardReady()));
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
      if (Game.isRunning() && Game.isPaused()) { UX.shopBack = null; show('title'); marketWait(); return; }   // 1.3.6: not while a run waits
      UX.shopBack = UX.currentScreen; show('shop'); return;
    }
    if (where === 'lines' || where === 'stars' || !freeUnlocked()) {
      var id = lineToRide(where === 'stars');
      if (id) ride(id); else { UX.shopBack = UX.currentScreen; show('runs'); }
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
  $('ach-store').addEventListener('click', function () { if (PLAT.achShow) PLAT.achShow(); });
  window.addEventListener('icedash-board', function () { if (UX.currentScreen === 'ach') buildAch(); });
  $('ach-claim-all').addEventListener('click', function () {
    var paid = 0;
    achUnclaimed(save).forEach(function (a) { paid += achClaim(save, a.id); });
    claimFx(this, paid);
  });
  return {
    achDone: achDone,
    buildAch: buildAch,
    buildTasks: buildTasks,
    goEarn: goEarn,
    showWon: showWon,
    todaysDone: todaysDone,
    trophySkin: trophySkin,
    trophyWaiting: trophyWaiting
  };
}
