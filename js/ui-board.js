/* ===========================================================
   ui-board.js — the Freeride board: the rows, the players' cards, the player's place
   -----------------------------------------------------------
   Moved out of ui.js unchanged (17 Dec 2026, SYSTEMS 263; the owner:
   "poti sa separi totul in fisiere aparte sa fie comod pe viitor de
   lucrat"). ui.js calls makeBoard() once where this code used to be,
   handing it what it uses from there: what ui.js changes as it runs
   (the save, the screen that is up, ...) is read through UX when used,
   so it is never a stale copy; what ui.js uses from here comes back on
   the object it returns. Load this file before ui.js.
   =========================================================== */
function makeBoard(UX) {
  'use strict';
  /* from ui.js, as they are there */
  var $ = UX.$, PLAT = UX.PLAT, act = UX.act, num = UX.num,
      save = UX.save, store = UX.store;
  /* read through UX when used, as ui.js has them then: currentScreen, myCard, profileCard */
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
      if (UX.currentScreen === 'title') bestPlaque();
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
    if (UX.currentScreen === 'board') buildBoard();
    else if (UX.currentScreen === 'title') boardRank();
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
    if (x.me) return UX.myCard();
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
        if (ask !== boardAsk || UX.currentScreen !== 'board') return;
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
    box.appendChild(UX.profileCard(card || { skin: 'snowcap', frame: 'ice', title: 'rookie', trophies: 0 },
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
      if (ask === boardAsk && UX.currentScreen === 'board' && wait.parentNode === list) { list.innerHTML = ''; say('board.off'); }
    }, BOARD_WAIT);
    PLAT.boardTop(boardSpan).then(function (r) {
      /* a slow answer for a span since left, or a panel since closed */
      if (ask !== boardAsk || UX.currentScreen !== 'board') return;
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
      if (ask === boardAsk && UX.currentScreen === 'board') { list.innerHTML = ''; say('board.off'); }
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('.q-opt[data-span]'), function (b) {
    b.addEventListener('click', function () {
      Sfx.click();
      boardSpan = b.getAttribute('data-span');
      buildBoard();
    });
  });
  return {
    bestPlaque: bestPlaque,
    boardRank: boardRank,
    boardReady: boardReady,
    buildBoard: buildBoard
  };
}
