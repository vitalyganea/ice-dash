/* ===========================================================
   ui-comic.js — the comic's screen: read a panel at a time (the pages are in comic.js)
   -----------------------------------------------------------
   Moved out of ui.js unchanged (17 Dec 2026, SYSTEMS 263; the owner:
   "poti sa separi totul in fisiere aparte sa fie comod pe viitor de
   lucrat"). ui.js calls makeComicUi() once where this code used to be,
   handing it what it uses from there: what ui.js changes as it runs
   (the save, the screen that is up, ...) is read through UX when used,
   so it is never a stale copy; what ui.js uses from here comes back on
   the object it returns. Load this file before ui.js.
   =========================================================== */
function makeComicUi(UX) {
  'use strict';
  /* from ui.js, as they are there */
  var $ = UX.$, PLAT = UX.PLAT, num = UX.num, save = UX.save,
      show = UX.show, store = UX.store;
  /* read through UX when used, as ui.js has them then: closeSheet, sheetSkin */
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
    var id = UX.sheetSkin;
    UX.closeSheet();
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
  return {
    buildAlbum: buildAlbum,
    finishComic: finishComic,
    openComic: openComic,
    stillMotion: stillMotion
  };
}
