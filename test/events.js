/* ===========================================================
   events.js — an event's days, its gifts and its steps
   -----------------------------------------------------------
   The New Year event (js/events.js; the owner, 19 Nov 2026): Freeride
   lays gifts while it runs and nowhere else; they cost the hill nothing
   (the same hill with them or without); since 1.3.5 (the owner, 23 Nov
   2026: the 1,000 came in an hour) about 5 are gathered on a run of
   1,500 m, and the goal is 2,027; the event ends at midnight after its
   last day, local time.
   =========================================================== */
var fs = require('fs');
var H = require('./harness.js'); var G = global.Game;
eval(fs.readFileSync(__dirname + '/../js/events.js', 'utf8'));
var fail = 0;
function ok(c, m) { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fail++; }

console.log('the days');
var NY = eventById('ny2027');
ok(!!NY && NY.goal === 2027 && NY.stages.length === 4 && NY.stages[3].n === 2027 && NY.stages[3].frame === 'wreath',
   'the New Year event: 2,027 gifts in four steps, the wreath on the last');
ok(NY.stages.every(function (st, i) { return i === 0 || st.n > NY.stages[i - 1].n; }), 'its steps climb');
var lastDay = new Date(2027, 0, 7, 23, 59).getTime(), after = new Date(2027, 0, 8, 0, 1).getTime();
ok(eventOn(NY, lastDay) && !eventOn(NY, after), 'on all of 7 January, over a minute after midnight');
var L = eventLeft(NY, new Date(2027, 0, 5, 12, 30).getTime());
ok(L.d === 2 && L.h === 11, 'left on 5 January at 12:30: 2 d 11 h (' + L.d + ' d ' + L.h + ' h)');
ok(liveEvents(after).indexOf(NY) < 0 && liveEvent(lastDay) === NY, 'it is not live after it (first while it is)');
var sv = { ev: {} };
eventState(sv, NY).g = 1520; eventState(sv, NY).got = [0];
ok(JSON.stringify(eventOwed(sv, NY)) === '[1,2]', 'reached and not claimed: the 1,000 and the 1,500 (' + JSON.stringify(eventOwed(sv, NY)) + ')');
/* a save from before 1.3.5 that had claimed the wreath at 1,000 keeps it claimed */
var old = { ev: { ny2027: { g: 1000, got: [0, 1, 2, 3] } } };
ok(eventOwed(old, NY).length === 0, 'a step claimed under the old numbers stays claimed (the wreath with it)');
ok(eventsShown(sv, after).indexOf(NY) >= 0 && eventsShown({ ev: {} }, after).indexOf(NY) < 0, 'after the end it stays only while a prize waits');

console.log('the Thaw (from the update to 28 February 2027, beside the New Year)');
var TH = eventById('thaw2027');
ok(!!TH && TH.pick === 'sun' && TH.goal === 1500 && TH.stages.length === 4 && TH.stages[3].skin === 'mammoth' && TH.stages[2].frame === 'thaw',
   'the Thaw: 1,500 suns in four steps, the frame of thawing ice on the third, the mammoth on the last');
ok(TH.stages.every(function (st, i) { return i === 0 || st.n > TH.stages[i - 1].n; }) && TH.stages[3].n === TH.goal, 'its steps climb to the goal');
var jan20 = new Date(2027, 0, 20).getTime(), jan31 = new Date(2027, 0, 31, 23, 59).getTime(), feb1 = new Date(2027, 1, 1, 0, 1).getTime(),
    feb28 = new Date(2027, 1, 28, 23, 59).getTime(), mar1 = new Date(2027, 2, 1, 0, 1).getTime();
var dec3 = new Date(2026, 11, 3, 12).getTime();
ok(!TH.starts && eventOn(TH, dec3) && eventOn(TH, jan31) && eventOn(TH, feb28) && !eventOn(TH, mar1), 'on from the update (3 December already) to the last minute of 28 February');
var AN = eventById('anime2027'), apr1 = new Date(2027, 3, 1, 0, 1).getTime();
var live = liveEvents(new Date(2026, 11, 20).getTime());
ok(live.length === 3 && live[0] === NY && live[1] === TH && live[2] === AN && liveEvents(jan20).join() === [TH, AN].join(),
   'in December all three run, the New Year first, ANIME last; from 8 January the Thaw and ANIME');
ok(eventsShown({ ev: {} }, dec3).length === 3 && eventsShown({ ev: {} }, mar1).join() === [AN].join() && eventsShown({ ev: {} }, apr1).length === 0,
   'all three shown together; in March ANIME alone; nothing after them with no prize waiting');
var both = { ev: { ny2027: { g: 600, got: [] } } };
ok(eventsShown(both, jan20).join() === [NY, TH, AN].join() && eventsShown(both, mar1)[0] === NY,
   'a New Year prize still waiting: shown beside the others, and still after it');
var later = { id: 'later', name: 'later', starts: [2027, 5, 1], ends: [2027, 5, 30], goal: 10, stages: [{ n: 10, fish: 1 }] };
ok(!eventOn(later, new Date(2027, 4, 31, 23, 59).getTime()) && eventOn(later, new Date(2027, 5, 1, 0, 1).getTime()), 'an event with a first day is not on before it');
var thawed = { ev: { thaw2027: { g: 1500, got: [0, 1] } } };
ok(eventShown(thawed, mar1) === TH && JSON.stringify(eventOwed(thawed, TH)) === '[2,3]', 'after it, the frame and the mammoth reached in time wait to be claimed');
ok(eventFor('skin', 'mammoth') === TH && eventFor('frame', 'thaw') === TH && eventFor('frame', 'wreath') === NY && eventFor('skin', 'snowcap') === null,
   'the mammoth and the frame of thawing ice are won in the Thaw');
var CAT = new Function(fs.readFileSync(__dirname + '/../js/skins.js', 'utf8') + '\n;return { SKINS: SKINS, FRAMES: FRAMES };')();
{
  var MM = CAT.SKINS.filter(function (k) { return k.id === 'mammoth'; })[0], TF = CAT.FRAMES.filter(function (f) { return f.id === 'thaw'; })[0], FRAMES = CAT.FRAMES;
  ok(MM && MM.currency === 'event' && MM.event === 'thaw2027' && !MM.price && TF && TF.currency === 'event' && TF.event === 'thaw2027' && FRAMES.indexOf(TF) === 6,
     'not sold: the mammoth and the frame are the Thaw\'s (the frame keeps its place, 7th in the list, as profileCode wants: new frames go after it)');
}

console.log('ANIME (from the update to 31 March 2027: five feats, five frames)');
ok(!!AN && AN.feats && AN.pick === 'lantern' && AN.stages.length === 5 && !AN.starts && eventOn(AN, dec3) && eventOn(AN, new Date(2027, 2, 31, 23, 59).getTime()) && !eventOn(AN, apr1),
   'five feats, its lanterns in Freeride, on from the update to the last minute of 31 March');
ok(AN.stages.map(function (st) { return st.q + ':' + st.frame; }).join() === 'rush:aura,lantern:magical,gate:sakura,perfect:mecha,day:manga',
   'each feat its frame: snowballs Aura, lanterns Magical girl, fish arcs Sakura, PERFECTs Mecha, days Manga');
{
  var F2 = CAT.FRAMES;
  ok(AN.stages.every(function (st) { var F = F2.filter(function (x) { return x.id === st.frame; })[0]; return F && F.currency === 'event' && F.event === 'anime' && F.anim === true; }),
     'its five frames are won, not sold, and move on the big card');
  ok(AN.stages.every(function (st) { return eventFor('frame', st.frame) === AN; }), 'and each is known to be ANIME\'s');
}
var d1 = new Date(2026, 11, 20, 10).getTime(), d1b = new Date(2026, 11, 20, 22).getTime(), d2 = new Date(2026, 11, 21, 9).getTime();
var asv = { ev: {} };
eventFeats(asv, AN, { rushes: 3, lanterns: 7, gates: 12, perfects: 4, gifts: 9 }, d1);
eventFeats(asv, AN, { rushes: 1, lanterns: 0, gates: 5, perfects: 2 }, d1b);
var aq = eventState(asv, AN).q;
ok(aq.rush === 4 && aq.lantern === 7 && aq.gate === 17 && aq.perfect === 6 && aq.day === 1, 'two runs on one day: their snowballs, lanterns, arcs and PERFECTs add up, one day (' + JSON.stringify(aq) + ')');
eventFeats(asv, AN, { rushes: 0 }, d2);
ok(eventState(asv, AN).q.day === 2 && eventState(asv, AN).g === 0, 'a run the next day is a second day; the one count is left alone');
eventFeats(asv, AN, { rushes: 50, lanterns: 999 }, apr1);
ok(eventState(asv, AN).q.rush === 4, 'nothing counts once it is over');
eventState(asv, AN).q.lantern = 500; eventState(asv, AN).q.day = 7;
ok(JSON.stringify(eventOwed(asv, AN)) === '[1,4]', 'reached: the lanterns and the days wait to be claimed (' + JSON.stringify(eventOwed(asv, AN)) + ')');
eventState(asv, AN).got = [1];
ok(JSON.stringify(eventOwed(asv, AN)) === '[4]' && stageHave(eventState(asv, AN), AN.stages[2]) === 17, 'claimed is claimed; each step reads its own count');

console.log('swapping what is gathered after every prize (2 fish a piece)');
{
  var w = { fish: 100, ev: { ny2027: { g: 1990, got: [0, 1, 2] } } };
  eventAdd(w, NY, 40);
  ok(w.ev.ny2027.g === 2030 && !(w.ev.ny2027.spare > 0), 'with a prize still to claim, gifts only count (' + w.ev.ny2027.g + ')');
  w.ev.ny2027.got.push(3);
  eventAdd(w, NY, 40); eventAdd(w, NY, 7);
  ok(eventSpare(w, NY) === 47 && w.ev.ny2027.g === 2077, 'every prize taken: the next gifts go to the pile as well (' + eventSpare(w, NY) + ')');
  w.ev.thaw2027 = { g: 1500, got: [0, 1, 2, 3] }; eventAdd(w, TH, 25);
  var o = swapOffer(w);
  ok(o.fish === (47 + 25) * SWAP_RATE && SWAP_RATE === 2 && o.list.length === 2 && o.list[0].ev === NY && o.list[1].ev === TH,
     'the offer: both piles at 2 fish a piece (' + o.fish + ' fish)');
  ok(eventsShown(w, apr1).indexOf(NY) >= 0 && eventsShown(w, apr1).indexOf(TH) >= 0, 'after the events end, their pages stay while a pile waits');
  var got = swapAll(w);
  ok(got === 144 && w.fish === 244 && eventSpare(w, NY) === 0 && eventSpare(w, TH) === 0 && swapOffer(w).fish === 0, 'swapped: 144 fish in the purse, the piles empty');
  ok(eventsShown(w, apr1).length === 0, 'and then nothing is left to show');
  var a2 = { ev: { anime2027: { g: 0, got: [0, 1, 2, 3, 4], q: {}, days: [] } } };
  eventAdd(a2, AN, 30);
  ok(eventSpare(a2, AN) === 30 && a2.ev.anime2027.g === 0, 'ANIME with its five frames won: its lanterns go to the pile (no one count)');
}

console.log('the gifts on the hill');
var K = (H.setSeed(1), G.start(0, {}), G._consts()); G.stop();
function steer(W) {
  var row = null; for (var i = 0; i < W.rows.length; i++) if (W.rows[i].d > W.dist + 30) { row = W.rows[i]; break; }
  if (!row) return;
  var target = G._chuteAt(row.d) + row.gap, fr = Math.max(1, Math.round((row.d - W.dist) / W.speed));
  function miss(dir) { var x = W.px, vx = W.vx; for (var k = 0; k < fr; k++) { vx += (dir * K.DRIFT * W.speed - vx) * K.TURN; x += vx; } return Math.abs(x - target); }
  if (miss(-W.dir) < miss(W.dir) - 6) G.tap();
}
/* a run to `m` metres: what was laid, and (with `take`) what a rider who
   leans for the nearest gift in the next opening picked up */
function run(seed, opts, m, course, take) {
  H.setSeed(seed);
  G.start(0, {}, 'snowcap', course || null, 0, opts);
  var laid = new Set(), solids = [], kinds = new Set(), giftsLaid = new Set();
  for (var f = 0; f < 200000; f++) {
    var W = G.debug(); if (!W || W.state !== 'run') { if (W && W.state === 'crash') { W.lives = 9; try { G.revive(); } catch (e) {} continue; } break; }
    W.invuln = 30;
    if (take) {
      var g = null; W.objects.forEach(function (o) { if (o.t === 'gift' && !o.got && o.d > W.dist && o.d < W.dist + 260 && (!g || o.d < g.d)) g = o; });
      if (g) { var fr = Math.max(1, Math.round((g.d - W.dist) / W.speed)), x = W.px, vx = W.vx;
               for (var k = 0; k < fr; k++) { vx += (W.dir * K.DRIFT * W.speed - vx) * K.TURN; x += vx; }
               if ((g.x - x) * W.dir < -10) G.tap(); }
      else steer(W);
    } else steer(W);
    H.frames(1);
    W = G.debug(); if (!W) break;
    W.objects.forEach(function (o) { if (o.t === 'gift') { laid.add(o); kinds.add(typeof o.k === 'string' ? o.k : 'gift'); if (typeof o.k !== 'string') giftsLaid.add(o); } if ((o.t === 'rock' || o.t === 'tree') && !o._seen) { o._seen = 1; solids.push(Math.round(o.x) + ',' + Math.round(o.d)); } });
    if (W.state === 'finish' || W.dist >= m * 8) break;
  }
  var res = { laid: laid.size, got: G.debug() ? G.debug().gifts : 0, solids: solids.join(';'), m: Math.round((G.debug() || {}).dist / 8), kinds: Array.from(kinds).sort().join(','), gifts: giftsLaid.size, suns: G.debug() ? G.debug().suns : 0, lanterns: G.debug() ? G.debug().lanterns : 0 };
  G.stop();
  return res;
}
var on = run(31, { gifts: true }, 3000), off = run(31, {}, 3000);
ok(on.laid > 0 && off.laid === 0, 'gifts in Freeride only with the event on (' + on.laid + ' laid in ' + on.m + ' m; none without)');
ok(on.solids === off.solids, 'the same hill with the gifts or without (boulders and trees in the very same places)');
var sun = run(31, { suns: true }, 3000), two = run(31, { gifts: true, suns: true }, 3000);
ok(on.kinds === 'gift' && sun.kinds === 'sun' && Math.abs(sun.laid - on.laid) <= 2 && sun.solids === off.solids,
   'the Thaw alone lays suns at the gifts\' pace (' + sun.laid + ' against ' + on.laid + '), on the very same hill');
ok(two.kinds === 'gift,sun' && two.gifts === on.laid && two.laid - two.gifts >= on.laid - 3 && two.solids === off.solids,
   'both together: the gifts just where they were (' + two.gifts + '), the suns between them (' + (two.laid - two.gifts) + '), the same hill');
var sunGot = run(42, { gifts: true, suns: true }, 1500, null, true);
ok(sunGot.suns > 0 && sunGot.got > 0, 'and both are gathered, each in its own count (' + sunGot.got + ' gifts, ' + sunGot.suns + ' suns on 1,500 m)');
var star = run(31, { lanterns: true }, 3000), three = run(31, { gifts: true, suns: true, lanterns: true }, 3000);
ok(star.kinds === 'lantern' && Math.abs(star.laid - on.laid) <= 2 && star.solids === off.solids,
   'ANIME alone lays its lanterns at the gifts\' pace (' + star.laid + ' against ' + on.laid + '), on the very same hill');
ok(three.kinds === 'gift,lantern,sun' && three.gifts === on.laid && three.solids === off.solids,
   'all three together: the gifts just where they were (' + three.gifts + '), the suns and lanterns between (' + (three.laid - three.gifts) + '), the same hill');
var starGot = run(42, { lanterns: true }, 1500, null, true);
ok(starGot.lanterns > 0 && starGot.got === 0, 'and the lanterns are gathered in a count of their own (' + starGot.lanterns + ' on 1,500 m)');
['rush', 'avalanche'].forEach(function (md) { ok(run(31, { gifts: true, mode: md }, 1500).laid === 0, 'none in ' + md); });
ok(run(31, { gifts: true }, 1500, 'firstlight').laid === 0 && run(31, { gifts: true }, 1500, 'daily').laid === 0, 'none on a Known Line or the Daily Line');
/* the pace: about 5 on a run of 1,500 m for a rider who goes for them
   (1.3.5; was about 25) */
var tot = 0, laidTot = 0;
[41, 42, 43, 44].forEach(function (sd) { var r = run(sd, { gifts: true }, 1500, null, true); tot += r.got; laidTot += r.laid; });
var per = tot / 4;
ok(per >= 3.5 && per <= 8, 'a rider who goes for them gathers ' + per.toFixed(1) + ' on 1,500 m (of ' + (laidTot / 4).toFixed(1) + ' laid): the 2,027 in about ' + Math.round(2027 / per) + ' runs');

console.log(fail ? fail + ' FAILURE(S)' : 'event checks passed');
process.exit(fail ? 1 : 0);
