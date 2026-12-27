/* ===========================================================
   ui-levels.js — a creature's levels in its window (1.3.14): what the next level gives,
   the price, the step up
   -----------------------------------------------------------
   Moved out of ui.js unchanged (17 Dec 2026, SYSTEMS 263; the owner:
   "poti sa separi totul in fisiere aparte sa fie comod pe viitor de
   lucrat"). ui.js calls makeLevelsUi() once where this code used to be,
   handing it what it uses from there: what ui.js changes as it runs
   (the save, the screen that is up, ...) is read through UX when used,
   so it is never a stale copy; what ui.js uses from here comes back on
   the object it returns. Load this file before ui.js.
   =========================================================== */
function makeLevelsUi(UX) {
  'use strict';
  /* from ui.js, as they are there */
  var $ = UX.$, buyButton = UX.buyButton, owns = UX.owns, pay = UX.pay,
      save = UX.save, screenBurst = UX.screenBurst, store = UX.store, wallet = UX.wallet;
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
    reflexSlow: 'less', reflexEvery: 'wait',
    /* the pika (1.3.19): how many of a run's first fish pay three */
    tripleFirst: 'n'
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
      case 'pika':      return res.triples || 0;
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
  return {
    lvBox: lvBox,
    lvLine: lvLine,
    get lvExtra() { return lvExtra; }, set lvExtra(v) { lvExtra = v; }
  };
}
