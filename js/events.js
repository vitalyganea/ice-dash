/* ===========================================================
   events.js — a stretch of days with a goal of its own
   -----------------------------------------------------------
   An event runs until the end of its last day on the player's own clock
   (as the Daily Line does). While it runs, Freeride lays its pickups
   (game.js, `gifts`); what a run collects is added to the event's count
   in the save (`save.ev[id].g`), and each step reached has a prize to
   claim (`save.ev[id].got`, the steps claimed). Claiming stays open after
   the end for any step reached in time.

   The New Year event (asked for by the owner, 19 Nov 2026): from the
   update until 7 January 2027, 2,027 gifts in Freeride (1,000 until 1.3.5) in four steps, the
   last with an exclusive avatar frame, the wreath. Gifts count only here:
   no points, no fish, so the boards and the market are as they were.

   The Thaw (the owner, 2 Dec 2026): the woolly mammoth is frozen in a
   block of ice; until 28 February 2027 little suns lie on the Freeride
   hill, and every one gathered melts the ice a little. It runs from the
   update on, beside the New Year (the owner, 3 Dec 2026: "eventurile sa
   fie active acuma"; it was to begin on 1 February): both are shown, and
   Freeride lays the gifts and the suns together, each at its own pace. Four steps, the frame of thawing ice on the third and on the
   last the mammoth himself, free, and the player's. He is not sold: like
   the dragon, he is won.
   An event may have a first day (`starts`): before it, it is not on and
   not shown. `pick` is what Freeride lays for it (gifts when not said).
   Several may run at once.
   =========================================================== */
var EVENTS = [
  /* 2,027 gifts for 2027 and gifts four times rarer (the owner, 23 Nov
     2026: all 1,000 came in an hour). A step is kept by its place in the
     list (save.ev[id].got), so a step claimed under the old numbers stays
     claimed, the wreath with it. */
  { id: 'ny2027', name: 'ny', ends: [2027, 0, 7], goal: 2027,
    stages: [
      { n: 500,  fish: 500 },
      { n: 1000, fish: 1000 },
      { n: 1500, gold: 20 },
      { n: 2027, fish: 3000, gold: 50, frame: 'wreath' }
    ] },
  /* 1,500 suns: some five hours of Freeride, at the gifts' pace (game.js,
     GIFT_EVERY) */
  { id: 'thaw2027', name: 'thaw', pick: 'sun', ends: [2027, 1, 28], goal: 1500,
    stages: [
      { n: 300,  fish: 500 },
      { n: 700,  gold: 20 },
      { n: 1100, fish: 1000, frame: 'thaw' },
      { n: 1500, skin: 'mammoth' }
    ] },
  /* ANIME (the owner, 10 Dec 2026: "putem face ANIME event ca sa le poti
     deschide pe fiecare pentru ceva anume", then "go A"): five feats, each
     winning a frame of its own that moves on the big card (skins.js,
     `anim`). Not one count but five (`feats`, a stage's `q` names its
     count in save.ev[id].q); every run but the tutorial counts while it
     runs, and the paper lanterns (stars until the owner chose them, 10
     Dec 2026) lie on the Freeride hill as the suns do. The
     goals are about one and a half to two hours each for a casual rider
     (measured 10 Dec: an hour of Freeride brings ~29 snowballs, ~120 fish
     arcs, ~23 PERFECTs; the lanterns come at the suns' pace, ~300 an hour). */
  { id: 'anime2027', name: 'anime', pick: 'lantern', ends: [2027, 2, 31], feats: true,
    stages: [
      { q: 'rush',    n: 50,  frame: 'aura' },      // a snowball: the transformation
      { q: 'lantern', n: 500, frame: 'magical' },   // paper lanterns in Freeride
      { q: 'gate',    n: 200, frame: 'sakura' },    // under fish arcs
      { q: 'perfect', n: 100, frame: 'mecha' },     // precision
      { q: 'day',     n: 7,   frame: 'manga' }      // a page a day
    ] }
];

/* the moment it is over: midnight after its last day, local time */
function eventEnd(ev) { return new Date(ev.ends[0], ev.ends[1], ev.ends[2] + 1).getTime(); }
/* and the moment it begins: midnight before its first day (none: at once) */
function eventStart(ev) { return ev.starts ? new Date(ev.starts[0], ev.starts[1], ev.starts[2]).getTime() : 0; }
function eventOn(ev, now) { now = now === undefined ? Date.now() : now; return now >= eventStart(ev) && now < eventEnd(ev); }
/* what is left, as whole days and hours (rounded down: never promises an
   hour that is not there) */
function eventLeft(ev, now) {
  var ms = Math.max(0, eventEnd(ev) - (now === undefined ? Date.now() : now));
  return { d: Math.floor(ms / 864e5), h: Math.floor((ms % 864e5) / 36e5), ms: ms };
}
/* the events Freeride is laying pickups for now, and the first of them */
function liveEvents(now) { return EVENTS.filter(function (ev) { return eventOn(ev, now); }); }
function liveEvent(now) { return liveEvents(now)[0] || null; }
function eventById(id) {
  for (var i = 0; i < EVENTS.length; i++) if (EVENTS[i].id === id) return EVENTS[i];
  return null;
}
/* a player's standing in it, made if missing */
function eventState(save, ev) {
  if (!save.ev || typeof save.ev !== 'object') save.ev = {};
  var s = save.ev[ev.id];
  if (!s) s = save.ev[ev.id] = { g: 0, got: [] };
  if (ev.feats) {                                      // five counts, and the days ridden
    if (!s.q || typeof s.q !== 'object') s.q = {};
    if (Object.prototype.toString.call(s.days) !== '[object Array]') s.days = [];
  }
  return s;
}
/* how far a step is: the one count, or (feats) its own */
function stageHave(s, st) { return st.q ? Math.max(0, +(s.q && s.q[st.q]) || 0) : s.g; }
/* every prize taken: what is gathered after that is kept apart, to swap
   for fish (the owner, 10 Dec 2026: "dupa ce ai trecut un event ... sa
   poti schimba cadourile pe pesti", "hai 2 pesti per bucata") */
var SWAP_RATE = 2;
function eventDone(save, ev) { return eventState(save, ev).got.length >= ev.stages.length; }
function eventSpare(save, ev) { var s = save.ev && save.ev[ev.id]; return s ? Math.max(0, +s.spare || 0) : 0; }
/* a run's gifts, suns or lanterns into its count; once every prize is taken,
   into the pile to swap as well (ANIME has no one count: only the pile) */
function eventAdd(save, ev, n) {
  if (!(n > 0)) return;
  var s = eventState(save, ev);
  if (!ev.feats) s.g += n;
  if (eventDone(save, ev)) s.spare = (+s.spare || 0) + n;
}
/* every pile, at SWAP_RATE fish a piece: [{ ev, n }] and the fish */
function swapOffer(save) {
  var list = [], fish = 0;
  EVENTS.forEach(function (ev) { var n = eventSpare(save, ev); if (n > 0) { list.push({ ev: ev, n: n }); fish += n * SWAP_RATE; } });
  return { list: list, fish: fish };
}
/* swapped: the fish in the purse, the piles empty; what it gave */
function swapAll(save) {
  var o = swapOffer(save);
  if (!o.fish) return 0;
  o.list.forEach(function (it) { eventState(save, it.ev).spare = 0; });
  save.fish = (save.fish || 0) + o.fish;
  return o.fish;
}
/* steps reached and not yet claimed */
function eventOwed(save, ev) {
  var s = eventState(save, ev), out = [];
  ev.stages.forEach(function (st, i) { if (stageHave(s, st) >= st.n && s.got.indexOf(i) < 0) out.push(i); });
  return out;
}
/* A run's part in a feats event (ANIME): its snowballs, lanterns, fish arcs
   and PERFECTs, and the day it was ridden on. Only while it runs. */
function eventFeats(save, ev, res, now) {
  if (!ev.feats || !res || !eventOn(ev, now)) return;
  var s = eventState(save, ev), q = s.q;
  [['rush', res.rushes], ['lantern', res.lanterns], ['gate', res.gates], ['perfect', res.perfects]].forEach(function (c) {
    if (c[1] > 0) q[c[0]] = (+q[c[0]] || 0) + c[1]; });
  var k = dayKey(now);
  if (s.days.indexOf(k) < 0) { s.days.push(k); if (s.days.length > 40) s.days = s.days.slice(-40); }
  q.day = Math.max(+q.day || 0, s.days.length);
}
/* shown in More modes and events: while it runs, and after it only while
   a prize reached in time waits to be claimed (or a pile to swap); every
   one so, in the list's order */
function eventsShown(save, now) {
  var t = now === undefined ? Date.now() : now;
  return EVENTS.filter(function (ev) { return eventOn(ev, t) || (t >= eventStart(ev) && (eventOwed(save, ev).length > 0 || eventSpare(save, ev) > 0)); });
}
function eventShown(save, now) { return eventsShown(save, now)[0] || null; }
/* the event that wins a creature or a frame, if any */
function eventFor(kind, id) {
  for (var i = 0; i < EVENTS.length; i++)
    for (var k = 0; k < EVENTS[i].stages.length; k++) if (EVENTS[i].stages[k][kind] === id) return EVENTS[i];
  return null;
}

/* ---- The dragon's egg (1.3.4, asked for by the owner) ----
   Alongside the New Year: a Sakura Garden is the second stretch of every
   Freeride, and koi swim in it. Each day the first KOI_DAY koi caught feed
   the egg once; ten days fed and it hatches the dragon. A day missed is
   only a day later, never a step back. Feeding stays open until the end
   of its last day; hatching, for an egg fed in time, stays open after. */
var DRAGON = { id: 'dragon', ends: [2027, 0, 31], days: 10, perDay: 15 };
function dragonOn(now) { return eventOn(DRAGON, now); }
function dayKey(now) {
  var d = new Date(now === undefined ? Date.now() : now);
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
function dragonState(save) {
  if (!save.egg || typeof save.egg !== 'object') save.egg = { day: '', today: 0, fed: 0, hatched: false };
  return save.egg;
}
/* koi caught on a run: how many fed today, and whether today was finished
   by them (and so a day of the ten) */
function dragonFeed(save, n, now) {
  var E = dragonState(save), k = dayKey(now);
  if (E.hatched || E.fed >= DRAGON.days || !(n > 0)) return { add: 0, dayDone: false };
  if (E.day !== k) { E.day = k; E.today = 0; }
  var was = E.today, add = Math.min(n, DRAGON.perDay - was);
  if (add <= 0) return { add: 0, dayDone: false };
  E.today = was + add;
  var done = was < DRAGON.perDay && E.today >= DRAGON.perDay;
  if (done) E.fed++;
  return { add: add, dayDone: done };
}
/* today's koi so far (0 on a new day) */
function dragonToday(save, now) { var E = dragonState(save); return E.day === dayKey(now) ? E.today : 0; }
function dragonReady(save) { var E = dragonState(save); return !E.hatched && E.fed >= DRAGON.days; }
/* shown while it runs, and after it only while an egg fed in time waits to hatch */
function dragonShown(save, now) { return dragonOn(now) || dragonReady(save); }
