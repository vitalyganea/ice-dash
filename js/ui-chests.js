/* ===========================================================
   ui-chests.js — the daily chest and the Market's chests: their prices (CHESTS), every
   prize's chance (PRIZE_ODDS), the rare looks, what a chest gives
   -----------------------------------------------------------
   Moved out of ui.js unchanged (17 Dec 2026, SYSTEMS 263; the owner:
   "poti sa separi totul in fisiere aparte sa fie comod pe viitor de
   lucrat"). ui.js calls makeChests() once where this code used to be,
   handing it what it uses from there: what ui.js changes as it runs
   (the save, the screen that is up, ...) is read through UX when used,
   so it is never a stale copy; what ui.js uses from here comes back on
   the object it returns. Load this file before ui.js.
   =========================================================== */
function makeChests(UX) {
  'use strict';
  /* from ui.js, as they are there */
  var $ = UX.$, LIFE_CAP = UX.LIFE_CAP, LIFE_PRICE = UX.LIFE_PRICE, avatarOf = UX.avatarOf,
      buildShop = UX.buildShop, buildSupply = UX.buildSupply, buzz = UX.buzz, coin = UX.coin,
      marketNews = UX.marketNews, medCount = UX.medCount, num = UX.num, owns = UX.owns,
      ownsAlt = UX.ownsAlt, save = UX.save, sellButton = UX.sellButton, store = UX.store;
  /* read through UX when used, as ui.js has them then: PRIZE_RANK, canSave, currentScreen, giftStage, lifeSale, medGiftDue */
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
  function chestReady() { return UX.canSave && (giftReady() || UX.medGiftDue()); }
  function chestsWaiting() { return UX.canSave ? (giftReady() ? 1 : 0) + (UX.medGiftDue() ? 1 : 0) : 0; }
  /* the Market's badge: the yellow dot while the chest waits, else the red
     ! for a creature newly within reach */
  function marketBadge() {
    var b = $('market-badge');
    if (!b) return;
    var chest = chestReady(), news = !chest && marketNews().length > 0;
    b.classList.toggle('hidden', !chest && !news);
    b.classList.toggle('badge-dot', chest);                      // (a mark for the tests: it is the chest's)
    b.textContent = chest ? String(chestsWaiting()) : '!';      // the chests waiting, counted; a creature in reach, !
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
      dot.className = 'badge badge-dot'; dot.setAttribute('aria-hidden', 'true'); dot.textContent = '1';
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
     in this chest, so one chest never gives the same look twice.
     Ribbons too since 24 Dec 2026, and more often (the owner: "hai sa
     adaugam si panglici sa pice din cufar, deasemenea marim procentele
     frame: 5% panglica 7%"; then "acuma schimba pentru skin la 3%"): out
     of 100 prizes a skin 3, a frame 5, a ribbon 7, one of the Market's
     twelve not had yet (skins.js TITLES rib; Epic more often than
     Legendary, as the frames). Never one already had (the owner: "o
     regula, sa nu pice deja ceea ce ai in inventar"). */
  var RARE_SKIN = 0.03, RARE_FRAME = 0.05, RARE_RIB = 0.07;
  /* Every prize of every chest by its own chance, the daily chest too (the
     owner, 17 Dec 2026: "eu vreau sa fie in procentaje, sa fie rar partea
     pentru medalion. gen ~5% rama sa fie ~3% (in dependenta cat e de rara)
     inima sa fie vrio 15-20% pesti albastri mai des si pesti galbeni mai rar
     ca cei albastri"): out of 100 prizes a skin 3, a frame 5 and a ribbon
     7 (rareRoll, above; Common the most often, Legendary the least), then
     the other 85 shared as a medallion's part 5, a life 18, golden fish 20
     and fish 53. A look there is none left to have is drawn again among the
     rest. No set prizes in any chest. */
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
  /* first how rare (RAR_WEIGHT, among the kinds still to be had), then which */
  function byRarity(all, rarOf) {
    var tiers = RARITIES.filter(function (R) { return all.some(function (L) { return rarOf(L) === R; }); });
    if (!tiers.length) return null;
    var tw = 0, x, tier = tiers[tiers.length - 1];
    tiers.forEach(function (R) { tw += RAR_WEIGHT[R]; });
    x = Math.random() * tw;
    for (var ti = 0; ti < tiers.length; ti++) { x -= RAR_WEIGHT[tiers[ti]]; if (x < 0) { tier = tiers[ti]; break; } }
    return all.filter(function (L) { return rarOf(L) === tier; });
  }
  function rareRoll(taken) {
    taken = taken || [];
    var r = Math.random(), pool, kind;
    if (r < RARE_SKIN) {
      kind = 'skin';
      pool = ALT_SKINS.filter(function (A) { return owns(A.of) && !ownsAlt(A.id) && taken.indexOf(A.id) < 0; });
    } else if (r < RARE_SKIN + RARE_FRAME) {
      kind = 'frame';
      pool = byRarity(FRAMES.filter(function (F) {
        return (F.currency === 'fish' || F.currency === 'gold' || F.currency === 'chest') && save.prof.own.indexOf(F.id) < 0 && taken.indexOf(F.id) < 0;
      }), function (F) { return frameRar(F.id); });
    } else if (r < RARE_SKIN + RARE_FRAME + RARE_RIB) {
      kind = 'rib';
      pool = byRarity(TITLES.filter(function (T) {
        return T.rib && save.prof.ribs.indexOf(T.id) < 0 && taken.indexOf(T.id) < 0;
      }), ribbonRar);
    }
    if (!pool || !pool.length) return null;
    return { kind: kind, id: pool[Math.floor(Math.random() * pool.length)].id, n: 1 };
  }
  function isLook(p) { return p.kind === 'skin' || p.kind === 'frame' || p.kind === 'rib'; }
  /* how rare a frame or a ribbon out of a chest is, over its words (skins.js prizeRar) */
  function giftRar(p) {
    var el = $('gift-rar'), R = p ? prizeRar(p.kind, p.id) : '';
    if (!el) return;
    el.className = 'rar-chip' + (R ? ' rar-' + R : ' hidden');
    el.textContent = R ? t('rar.' + R) : '';
  }
  function giveLook(p) {
    if (p.kind === 'skin') { if (!ownsAlt(p.id)) save.alts.own.push(p.id); }
    else if (p.kind === 'rib') { if (save.prof.ribs.indexOf(p.id) < 0) save.prof.ribs.push(p.id); }
    else if (save.prof.own.indexOf(p.id) < 0) save.prof.own.push(p.id);
  }
  function lookWords(p) {
    if (p.kind === 'skin') return t('find.skin', { skin: t('alt.' + p.id, null, p.id), who: t('skin.' + ALT_BY_ID[p.id].of + '.name') });
    if (p.kind === 'rib') return t('find.rib', { r: t('prof.t.' + p.id, null, p.id) });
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
      /* a ribbon: the ribbon itself, its words on it (ui-profile.js ribbonEl) */
      if (p.kind === 'rib') {
        var rw = document.createElement('div'); rw.className = 'gift-rib';
        rw.appendChild(UX.ribbonEl(p.id)); box.appendChild(rw);
        return;
      }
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
    if (!ch || !UX.canSave || save.fish < ch.price) { Sfx.click(); return; }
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
    UX.lifeSale = ''; sellButton('gift-sell');
    $('gift-title').textContent = t('chest.' + lv);
    $('gift-next').classList.add('hidden');
    buildShop();                                      // the purse, and what it can still buy
    /* One prize at a time, Next to the last (the owner, 17 Dec 2026:
       "pentru chesturile unde primesti 2-3-5 cadouri vreau sa facem ca sa
       apara fiecare cadou aparte si sa apesi next, next next pana la
       ultimul"): the best kept for the end, a rare look last of all; the
       chest opens once and each prize comes up out of it on its own. */
    list.sort(function (a, b) { return (UX.PRIZE_RANK[a.kind] || 0) - (UX.PRIZE_RANK[b.kind] || 0); });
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
    /* Next on the last too: it leads to the list of all of it (giftSum) */
    $('gift-step').classList.remove('hidden');
    $('gift-ok').classList.add('hidden');
    sumOff();
    $('sheet-gift').classList.remove('gift-done');
    UX.giftStage([{ kind: p.kind, info: p.info }], G.lv, opened);
  }
  function giftNext() {
    if (!giftSteps || giftSteps.sum) return;
    Sfx.click();
    if (giftSteps.at >= giftSteps.list.length - 1) { giftSum(); return; }
    giftSteps.at++;
    giftStep(true);
  }
  /* the daily chest: one prize, no count, Next to the list */
  function giftOne(p) {
    giftSteps = { list: [p], at: 0, lv: 0 };
    $('gift-count').classList.add('hidden');
    $('gift-step').classList.remove('hidden');
    $('gift-ok').classList.add('hidden');
    sumOff();
  }
  /* At the end, everything the chest gave on one page (the owner, 26 Dec
     2026: "dupa ce deschizi cufarul as vrea ca la urma sa fie afisat toate
     castigurile din cufar, chiar daca este un singur castig sau cufarul cu
     5 castiguri"): after the last prize Next brings the list, Great! under
     it. One row for each kind of prize, the fish together (a life there was
     no room for is the fish it was sold for), each look a row of its own;
     the best first, as the scene puts them. */
  function sumOff() {
    $('sheet-gift').classList.remove('gift-sum-on');
    $('gift-sum').classList.add('hidden');
  }
  function sumIcon(kind, S) {
    var cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    if (kind === 'part' && typeof paintPart === 'function') {
      var k = Math.min(window.devicePixelRatio || 1, 2.5);
      cv.width = cv.height = Math.round(S * k); cv.style.width = cv.style.height = S + 'px';
      var c = cv.getContext && cv.getContext('2d');
      if (c) { c.scale(k, k); paintPart(c, S); }
    } else if (Game.drawHint) {
      Game.drawHint(cv, kind === 'life' ? 'heart' : kind, S);
      /* the golden fish's glow runs to the icon's edges: faded out in a
         circle, so no square shows round it (as the scene does, ui-gift.js) */
      var pc = cv.width && cv.getContext('2d'), pw = cv.width;
      if (pc) {
        pc.setTransform(1, 0, 0, 1, 0, 0); pc.globalCompositeOperation = 'destination-in';
        var pm = pc.createRadialGradient(pw / 2, pw / 2, pw * 0.3, pw / 2, pw / 2, pw * 0.5);
        pm.addColorStop(0, '#000'); pm.addColorStop(1, 'rgba(0,0,0,0)');
        pc.fillStyle = pm; pc.fillRect(0, 0, pw, pw); pc.globalCompositeOperation = 'source-over';
      }
    }
    return cv;
  }
  function sumLook(p) {
    if (p.kind === 'rib') return UX.ribbonEl(p.id);
    var av = avatarOf(), skin = av.skin, alt = av.alt || '', frame = save.prof.frame || 'ice';
    if (p.kind === 'skin') { skin = ALT_BY_ID[p.id].of; alt = p.id; } else frame = p.id;
    var ring = document.createElement('span');
    ring.className = 'pcard-av pf-' + frame;
    var cv = document.createElement('canvas');
    if (typeof drawPortrait === 'function') drawPortrait(cv, 34, skin, alt);
    else Game.drawSkinPreview(cv, skin, 34, alt);
    ring.appendChild(cv);
    return ring;
  }
  function sumWords(p) {
    if (p.kind === 'skin') return t('sum.skin', { skin: t('alt.' + p.id, null, p.id), who: t('skin.' + ALT_BY_ID[p.id].of + '.name') });
    if (p.kind === 'rib') return t('sum.rib', { r: t('prof.t.' + p.id, null, p.id) });
    if (p.kind === 'frame') return t('sum.frame', { f: t('prof.f.' + p.id, null, p.id) });
    return t('sum.' + p.kind, { n: p.n });
  }
  function giftSum() {
    var G = giftSteps, rows = [], by = {};
    G.sum = true;
    G.list.forEach(function (p) {
      if (isLook(p)) { rows.push(p); return; }
      var kind = p.kind, n = p.n || 1;
      if (kind === 'life' && (p.sold || p.sale)) { kind = 'fish'; n = p.sold || LIFE_PRICE; }
      if (!by[kind]) rows.push(by[kind] = { kind: kind, n: 0 });
      by[kind].n += n;
    });
    rows.sort(function (a, b) { return (UX.PRIZE_RANK[b.kind] || 0) - (UX.PRIZE_RANK[a.kind] || 0); });
    var ul = $('gift-sum');
    ul.textContent = '';
    rows.forEach(function (p) {
      var li = document.createElement('li');
      li.className = 'sum-row sum-' + p.kind;
      var ic = document.createElement('span');
      ic.className = 'sum-ic';
      ic.appendChild(isLook(p) ? sumLook(p) : sumIcon(p.kind, 36));
      li.appendChild(ic);
      /* the words, and under them how rare it is */
      var w = document.createElement('span');
      w.className = 'sum-w';
      var nm = document.createElement('span');
      nm.className = 'sum-nm'; nm.textContent = sumWords(p);
      w.appendChild(nm);
      var R = isLook(p) ? prizeRar(p.kind, p.id) : '';
      if (R) { var chip = document.createElement('span'); chip.className = 'rar-chip rar-' + R; chip.textContent = t('rar.' + R); w.appendChild(chip); }
      li.appendChild(w);
      ul.appendChild(li);
    });
    giftLook([]);
    giftRar(null);
    $('gift-count').classList.add('hidden');
    $('gift-prize').textContent = t('sum.title');
    $('gift-prize').className = 'gift-prize gp-sum';
    $('gift-step').classList.add('hidden');
    $('gift-ok').classList.remove('hidden');
    ul.classList.remove('hidden');
    var sh = $('sheet-gift');
    sh.classList.add('gift-sum-on');
    sh.classList.add('gift-done');
  }
  /* the dot comes while the title is up, the minutes go down in the Market */
  setInterval(function () {
    if (UX.currentScreen === 'title') marketBadge();
    else if (UX.currentScreen === 'shop') buildSupply();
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
    var first = UX.medGiftDue();                         // the medallions' first part: once, on no clock
    if (!first && !giftReady()) { buildSupply(); return; }
    var p = first ? { kind: 'part', n: 1 } : giftRoll(), msg;
    if (isLook(p)) { giveLook(p); msg = lookWords(p); }
    else if (p.kind === 'part') { save.med.parts++; msg = t('find.part', { n: medCount(save.med.parts) }); }
    else if (p.kind === 'gold') { save.gold += p.n; msg = t('find.gold', { n: p.n }); }
    else if (p.kind === 'life' && (save.lives || 0) < LIFE_CAP) { save.lives = (save.lives || 0) + 1; msg = t('find.life'); }
    else if (p.kind === 'life') { UX.lifeSale = 'gift'; p.sale = true; msg = t('life.full', { m: LIFE_CAP }); }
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
    giftOne(p);
    giftLook(isLook(p) ? [p] : []);
    giftRar(p);
    $('gift-prize').textContent = msg;
    $('gift-prize').className = 'gift-prize gp-' + p.kind;
    sellButton('gift-sell');
    buildShop();                                      // the purse, and the chest under the window: open, and the time to the next
    var sh = $('sheet-gift');
    sh.classList.remove('gift-done');
    sh.classList.remove('hidden');
    UX.giftStage([{ kind: p.kind, info: { n: p.n, part: save.med.parts, id: p.id } }], 0);
  }
  return {
    buyChest: buyChest,
    chestCard: chestCard,
    chestReady: chestReady,
    chestsWaiting: chestsWaiting,
    chestShop: chestShop,
    giftNext: giftNext,
    isLook: isLook,
    marketBadge: marketBadge,
    openGift: openGift
  };
}
