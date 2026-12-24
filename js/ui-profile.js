/* ===========================================================
   ui-profile.js — looks and the profile: the Market's lists, the upgrades, the frames, a
   creature's skins, My profile and the card the board shows
   -----------------------------------------------------------
   Moved out of ui.js unchanged (17 Dec 2026, SYSTEMS 263; the owner:
   "poti sa separi totul in fisiere aparte sa fie comod pe viitor de
   lucrat"). ui.js calls makeProfile() once where this code used to be,
   handing it what it uses from there: what ui.js changes as it runs
   (the save, the screen that is up, ...) is read through UX when used,
   so it is never a stale copy; what ui.js uses from here comes back on
   the object it returns. Load this file before ui.js.
   =========================================================== */
function makeProfile(UX) {
  'use strict';
  /* from ui.js, as they are there */
  var $ = UX.$, PLAT = UX.PLAT, UPGRADES = UX.UPGRADES, UP_COST = UX.UP_COST,
      UP_MAX = UX.UP_MAX, balance = UX.balance, buildCreatures = UX.buildCreatures, buzz = UX.buzz,
      coin = UX.coin, num = UX.num, owns = UX.owns, save = UX.save,
      screenBurst = UX.screenBurst, shortNum = UX.shortNum, store = UX.store, wallet = UX.wallet;
  /* read through UX when used, as ui.js has them then: achDone, sheetSkin */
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
             title: save.prof.title, trophies: UX.achDone(),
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
             alts: (save.alts && save.alts.own || []).length, frames: save.prof.own.length, ribs: (save.prof.ribs || []).length, ups: ups,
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
    buildShopRibbons();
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
  /* A ribbon (1.3.20, css/ribbons.css): its words fixed, in the player's
     language; the tails and the picture behind the words are elements of
     their own so each ribbon can draw on its ::before and ::after. */
  function ribbonEl(id) {
    var el = document.createElement('div');
    el.className = 'rb rb-' + id;
    ['rb-l', 'rb-d'].forEach(function (c) { var i = document.createElement('i'); i.className = c; i.setAttribute('aria-hidden', 'true'); el.appendChild(i); });
    var w = document.createElement('span'); w.className = 'rb-t'; w.textContent = t('prof.t.' + id); el.appendChild(w);
    var r = document.createElement('i'); r.className = 'rb-r'; r.setAttribute('aria-hidden', 'true'); el.appendChild(r);
    return el;
  }
  /* The ribbons in the Market's Ornamente, under the frames (the owner, 24
     Dec 2026: one list, "Rame" above, "Panglici" below): each as it looks,
     how rare, and its price or a tick. A tap shows it on the player's own
     card, with Buy (openLookSheet). */
  function buildShopRibbons() {
    var box = $('shop-ribbons');
    if (!box) return;
    box.textContent = '';
    TITLES.forEach(function (T) {
      if (!T.rib || T.currency === 'chest') return;       // the chests' own are never for sale (24 Dec 2026)
      var own = save.prof.ribs.indexOf(T.id) >= 0;
      var el = document.createElement('button');
      el.className = 'rib-tile' + (own ? ' owned' : '') + (save.prof.title === T.id ? ' on' : '');
      el.setAttribute('data-title', T.id);
      el.setAttribute('aria-label', t('prof.t.' + T.id));
      var pic = document.createElement('span'); pic.className = 'rib-pic'; pic.appendChild(ribbonEl(T.id)); el.appendChild(pic);
      var foot = document.createElement('span'); foot.className = 'rib-foot';
      var c = document.createElement('span'); c.className = 'rar-chip rar-' + ribbonRar(T); c.textContent = t('rar.' + ribbonRar(T)); foot.appendChild(c);
      if (own) { var w = document.createElement('span'); w.className = 'skin-tag tag-worn'; w.textContent = '✓'; foot.appendChild(w); }
      else foot.appendChild(priceTag(T, 'skin-tag tag-price'));
      el.appendChild(foot);
      box.appendChild(el);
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
    var card = myCard(), name, own = true, on, F = null, RT = null;
    if (look.title) {
      RT = TITLES[idxOf(TITLES, look.title)];
      if (!RT || !RT.rib || (RT.currency === 'chest' && save.prof.ribs.indexOf(RT.id) < 0)) return;   // a chest's own: never for sale
      card.title = RT.id; name = t('prof.t.' + RT.id);
      own = save.prof.ribs.indexOf(RT.id) >= 0; on = save.prof.title === RT.id;
    } else if (look.frame) {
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
    rc.classList.toggle('hidden', !look.frame && !RT);
    if (look.frame) rc.appendChild(rarChip(look.frame));
    if (RT) { var rch = document.createElement('span'); rch.className = 'rar-chip rar-' + ribbonRar(RT); rch.textContent = t('rar.' + ribbonRar(RT)); rc.appendChild(rch); }
    var box = $('sheet-frame-card');
    box.textContent = '';
    box.appendChild(profileCard(card, { best: save.best, size: 118, hero: true, mine: true }));
    var b = $('sheet-frame-btn'), tag = $('sheet-frame-tag');
    tag.textContent = t('shop.wearing');
    tag.classList.toggle('hidden', !on);
    if (!own) buyButton(b, F || RT);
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
      else if (aid && !ownsAlt(aid) && A.withSkin) {   // the pika's: free with him (1.3.19)
        var fr = document.createElement('span'); fr.className = 'skin-tag tag-price can'; fr.textContent = t('shop.free'); el.appendChild(fr);
      }
      else if (aid && !ownsAlt(aid)) el.appendChild(priceTag(A, 'skin-tag tag-price'));
      box.appendChild(el);
    });
    $('sheet-alt-note').classList.toggle('hidden', own);
    bar.classList.toggle('hidden', !(own && altPick && !ownsAlt(altPick)));
    if (own && altPick && !ownsAlt(altPick)) buyButton($('sheet-alt-btn'), A);
  }
  function altPicture() {
    if (!UX.sheetSkin) return;
    Game.drawSkinPreview($('sheet-skin-pic'), UX.sheetSkin, 140, altPick || altOf(UX.sheetSkin));
  }
  $('sheet-alts').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-alt]') : null;
    if (!b || !UX.sheetSkin || b.disabled) return;
    var aid = b.getAttribute('data-alt');
    Sfx.click();
    if (owns(UX.sheetSkin) && (!aid || ownsAlt(aid))) {
      altPick = '';
      if (aid) save.alts.on[UX.sheetSkin] = aid; else delete save.alts.on[UX.sheetSkin];
      if (UX.sheetSkin === save.equipped) applyLook();
      store();
      buildCreatures();
    } else altPick = altPick === aid ? '' : aid;     // tried on, with its price
    altPicture();
    buildAlts(UX.sheetSkin);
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
    var TT = TITLES[idxOf(TITLES, p.title || 'rookie')];
    if (TT && TT.rib && o.hero) {
      /* a ribbon (1.3.20): its own picture in place of the card's blue
         one, in a box of its own, clear of the hero card's title rules */
      var rw = document.createElement('div'); rw.className = 'pcard-rib';
      rw.appendChild(ribbonEl(TT.id));
      mid.appendChild(rw);
    } else {
      var ti = document.createElement('div');
      ti.className = 'pcard-title';
      /* its icon before the words (1.3.3) */
      var tic = document.createElement('canvas'); tic.className = 'pcard-tico';
      if (typeof drawTitleIcon === 'function' && !(TT && TT.rib)) drawTitleIcon(tic, o.hero ? 16 : 18, p.title || 'rookie', o.hero ? '#fff' : false);
      if (!(TT && TT.rib)) ti.appendChild(tic);
      ti.appendChild(document.createTextNode(t('prof.t.' + (p.title || 'rookie'))));
      mid.appendChild(ti);
    }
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
    /* The season badge the player shows (1.3.20, seasons.js), in the card's
       corner: anyone's as their row brought it; on the player's own card in
       My profile it is the way to their badges (o.badgeSlot), and while
       none is shown and there are some to show, a dashed place with a +. */
    var bd = o.badge ? badgeParse(o.badge) : null;
    if ((bd || o.badgeSlot) && typeof badgeSvg === 'function') {
      var bx = document.createElement(o.badgeSlot ? 'button' : 'div');
      bx.className = 'pcard-badge' + (bd ? '' : ' empty') + (o.hero ? '' : ' small');
      if (bd) {
        bx.innerHTML = badgeSvg(bd, o.hero ? 62 : 46);
        var said = t('badge.of', { s: bd.s, p: num(bd.p), of: num(bd.of) });
        bx.setAttribute('aria-label', said); bx.title = said;
        if (!o.badgeSlot) bx.setAttribute('role', 'img');
      } else bx.setAttribute('aria-label', t('prof.badges'));
      if (o.badgeSlot) bx.setAttribute('data-action', 'badges');
      el.appendChild(bx);
    }
    return el;
  }
  /* ---- the season badges (1.3.20) ----
     Every place the player has had, as the server sent it last (kept on the
     device by native.js), in a window opened from the badge's place on
     their card. A tap shows one on the card; the shown one again, none. */
  function badgesKept() { return PLAT.seasonKept ? PLAT.seasonKept() : null; }
  function monthName(s) {
    var m = SEASON_ONE + s - 1, d = Date.UTC(Math.floor(m / 12), m % 12, 15);
    try { return new Intl.DateTimeFormat(getLang(), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d); } catch (e) { return ''; }
  }
  function buildBadges(note) {
    var box = $('sheet-badges-list'), kept = badgesKept(), list = kept ? kept.badges : [];
    box.textContent = '';
    $('sheet-badges-note').textContent = note ? t(note) : t(list.length ? 'prof.badgeNote' : 'prof.badgeNone');
    list.forEach(function (b) {
      if (!b || !(b.s >= 1) || !(b.p >= 1)) return;
      var key = badgeKey(b), on = kept.badge === key;
      var el = document.createElement('button');
      el.className = 'badge-tile' + (on ? ' on' : '');
      el.setAttribute('data-badge', key);
      el.innerHTML = badgeSvg(b, 74);
      var tx = document.createElement('span'); tx.className = 'badge-what';
      var a = document.createElement('b'); a.textContent = t('season.name', { n: b.s });
      var mn = document.createElement('small'); mn.textContent = monthName(b.s);
      var pl = document.createElement('span'); pl.textContent = t('badge.place', { p: num(b.p), of: num(b.of) });
      tx.appendChild(a); tx.appendChild(mn); tx.appendChild(pl);
      el.appendChild(tx);
      if (on) { var w = document.createElement('i'); w.className = 'badge-on'; w.textContent = '✓'; w.setAttribute('aria-hidden', 'true'); el.appendChild(w); }
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
      box.appendChild(el);
    });
  }
  function openBadges() {
    buildBadges();
    $('sheet-badges').classList.remove('hidden');
    /* and asked of the server again, in case a season closed since */
    if (PLAT.seasonMe) PLAT.seasonMe(true).then(function () { if (!$('sheet-badges').classList.contains('hidden')) buildBadges(); }, function () {});
  }
  var badgeBusy = false;
  $('sheet-badges-list').addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-badge]') : null;
    if (!el || badgeBusy || !PLAT.badgeSet) return;
    var b = badgeParse(el.getAttribute('data-badge')), kept = badgesKept();
    if (!b) return;
    Sfx.click();
    badgeBusy = true;
    el.classList.add('busy');
    PLAT.badgeSet(kept && kept.badge === badgeKey(b) ? null : b).then(function () {
      badgeBusy = false;
      buildBadges();
      if (UX.currentScreen === 'profile') buildProfile();
    }, function () { badgeBusy = false; buildBadges('prof.badgeOff'); });
  });
  window.addEventListener('icedash-badge', function () { if (UX.currentScreen === 'profile') buildProfile(); });
  function buildProfile() {
    var box = $('prof-preview');
    box.textContent = '';
    var shown = myCard();
    var kept = badgesKept();
    box.appendChild(profileCard(shown, { best: save.best, size: 118, hero: true, mine: true,
                                         badge: kept && kept.badge, badgeSlot: !!(kept && kept.badges && kept.badges.length) }));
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
      if (T.rib) {
        /* a ribbon bought (1.3.20): the ribbon itself, its words on it */
        el.classList.add('rib-row');
        var rp = document.createElement('span'); rp.className = 'title-name rib-pic'; rp.appendChild(ribbonEl(T.id)); el.appendChild(rp);
      } else {
        var ic = document.createElement('canvas'); ic.className = 'title-ico';
        if (typeof drawTitleIcon === 'function') drawTitleIcon(ic, 34, T.id);
        el.appendChild(ic);
        var nm = document.createElement('span'); nm.className = 'title-name'; nm.textContent = t('prof.t.' + T.id); el.appendChild(nm);
      }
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
  return {
    altOf: altOf,
    applyLook: applyLook,
    avatarOf: avatarOf,
    buildAlts: buildAlts,
    buildProfile: buildProfile,
    buildShop: buildShop,
    buyButton: buyButton,
    myCard: myCard,
    openBadges: openBadges,
    openLookSheet: openLookSheet,
    ownsAlt: ownsAlt,
    pay: pay,
    profileBtn: profileBtn,
    profileCard: profileCard,
    ribbonEl: ribbonEl,
    get altPick() { return altPick; }, set altPick(v) { altPick = v; },
    get sheetLook() { return sheetLook; }, set sheetLook(v) { sheetLook = v; }
  };
}
