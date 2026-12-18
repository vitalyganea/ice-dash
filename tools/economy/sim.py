#!/usr/bin/env python3
"""Ice Dasher progression: what each kind of player owns, day by day.

Income per hour of play is measured with the game's own engine (rates.js:
per creature, casual rider; first-timer and good riders as factors; the
upgrades' effect from Snowcap/Seal/Walrus at level 0 and 10). On top:
trophies (fish, when their goal is likely met), today's tasks (250 fish a
day), the 12-hour gift, the frozen finds' prizes, and, in one variant, ads
doubling up to 10 runs' fish a day. Events are left out (they come and go).

The player buys greedily: in each currency the cheapest thing still to
have (fish: creatures, fish frames; golden fish: skins of creatures owned,
gold frames, the next level of an upgrade), and rides the newest creature.
"""
import json, glob, re, sys, os

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..') + os.sep

# ---------- the catalogue, from the game's files ----------
sk = open(os.environ.get('SKINS', G + 'js/skins.js')).read()
CRE = [(m.group(1), int(m.group(2)), m.group(3)) for m in
       re.finditer(r"id: '(\w+)', name: '[^']+', price: (\d+), currency: '(\w+)'", sk)]
FISH_CRE = [(i, p) for i, p, c in CRE if c == 'fish' and p > 0]
ALTS = [(m.group(1), m.group(2), int(m.group(3))) for m in
        re.finditer(r"\{ id: '(\w+)',\s+of: '(\w+)',\s+price: (\d+),\s+currency: 'gold' \}", sk)]
# the starter (the pika, 1.3.19): free, taken after the tutorial and ridden
STARTERS = re.findall(r"id: '(\w+)', name: '[^']+', price: 0, currency: 'fish', starter: true", sk)
BUYABLE = set(['snowcap'] + STARTERS + [i for i, p, c in CRE if c == 'fish' and p > 0])
ALTS = [a for a in ALTS if a[1] in BUYABLE]     # galaxy is Aurora's, a trophy creature: left out
fr = sk[sk.index('var FRAMES'):]
fr = fr[:fr.index('];')]
FRAMES = [(m.group(1), int(m.group(2)), m.group(3)) for m in
          re.finditer(r"\{ id: '(\w+)',\s+price: (\d+),\s+currency: '(\w+)'", fr)]
FISH_FR = [(i, p) for i, p, c in FRAMES if c == 'fish' and p > 0]
GOLD_FR = [(i, p) for i, p, c in FRAMES if c == 'gold']
import math
LV_SHARE = [0.06, 0.07, 0.08, 0.09, 0.11, 0.12, 0.14, 0.16, 0.17]
LV_BASE = {'snowcap': 3000, 'aurora': 30000, 'dragon': 30000, 'mammoth': 30000, 'pika': 10000}
PRICE = {i: p for i, p, c in CRE}
def lv_cost(i, lv):
    base = LV_BASE.get(i) or PRICE[i]
    return max(300, int(math.floor(base * LV_SHARE[lv - 2] / 50 + 0.5)) * 50)
# medallions (js/medals.js, 16 Dec 2026): MAGNET=fish,gold, what the Magnet
# multiplies a rider's fish and golden fish by an hour (rates.js MEDAL=magnet
# against without, Snowcap); unset, no medallions. Its parts: three gifts in
# ten and one find in eighteen (ui.js), while it is still to be made; worn
# from then on by every creature but the two that already reach further.
MAGNET = [float(x) for x in os.environ['MAGNET'].split(',')] if os.environ.get('MAGNET') else None
MAG_OWN_REACH = ('mitten', 'aurora')
POLICY = os.environ.get('POLICY', 'worn')   # worn: levels for the one ridden; cheap: any owned, cheapest first; after: only once every creature is had
ui = open(G + 'js/ui.js').read()
UP_COST = json.loads(re.search(r'UP_COST = (\[[^\]]*\])', ui).group(1))
UP_LINES = len(re.findall(r"\{ id: '[a-z]+', base: \d+ \}", ui))

# ---------- measured rates ----------
R = {}
for f in [D + '/rates.jsonl']:
    for line in open(f):
        line = line.strip()
        if not line.startswith('{'):
            continue
        o = json.loads(line)
        R[(o['who'], o['id'], o['up'])] = o
base = R[('casual', 'snowcap', 0)]
# golden fish are rare (about one a run), so their rate comes from the big
# samples (data/gold-big.jsonl: 200 casual runs, 50 good, 100 first-timer, Snowcap),
# the same for every creature but Seal (her perk: measured 2.5x at level 10)
BIG = {}
for f in [D + '/gold-big.jsonl']:
    for line in open(f):
        if line.startswith('{'):
            o = json.loads(line); w = o['who']
            t = BIG.setdefault(w, [0.0, 0.0, 0.0, 0.0])
            t[0] += o['goldH'] * o['secs'] * o['n']; t[1] += o['secs'] * o['n']
            t[2] += o['fishH'] * o['secs'] * o['n']; t[3] += o['findsH'] * o['secs'] * o['n']
GOLD_H = {w: v[0] / v[1] for w, v in BIG.items()}
SEAL_X = 2.5


def rate(cre, ups, hours_played):
    """fish/h, gold/h, finds/h riding cre, with ups upgrade levels in all"""
    o = R.get(('casual', cre, 0), base)
    fish, gold, finds = o['fishH'], GOLD_H.get('casual', base['goldH']), o['findsH']
    if cre == 'seal': gold *= SEAL_X
    # the upgrades: measured on Snowcap at 0 and 10 in every line
    mx = R.get(('casual', 'snowcap', 10))
    if mx:
        k = ups / (UP_LINES * 10.0)
        fish *= 1 + k * (mx['fishH'] / base['fishH'] - 1)
        gold *= 1 + k * (mx['goldH'] / base['goldH'] - 1)
    # the rider gets better: first-timer the first hour, good past 20 h
    ft, gd = R.get(('first-timer', 'snowcap', 0)), R.get(('good', 'snowcap', 0))
    if hours_played < 1 and ft:
        fish *= ft['fishH'] / base['fishH']; gold *= GOLD_H.get('first-timer', ft['goldH']) / GOLD_H.get('casual', base['goldH'])
    elif hours_played > 20 and gd:
        fish *= gd['fishH'] / base['fishH']; gold *= GOLD_H.get('good', gd['goldH']) / GOLD_H.get('casual', base['goldH'])
    return fish, gold, finds

# find prizes (ui.js FIND_PRIZES): fish 73 a find on average, golden 0.28
FIND_FISH = (32 * 50 + 25 * 100 + 16 * 200) / 100.0
FIND_GOLD = (13 * 1 + 5 * 3) / 100.0
GIFT_FISH, GIFT_GOLD = 0.60 * 85, 0.15

# trophies: fish reward and the play-hour it is most likely won at (a
# guess from what the goal asks; they are 5,140 fish in all, so the timing
# matters only in the first hours)
TROPHY_AT = [  # (hours of play, fish)
    (0.01, 10), (0.05, 25), (0.05, 20), (0.1, 40), (0.15, 30), (0.2, 75), (0.3, 50),  # first, dist500, jump1, runfish30, gold1, find1, fish500
    (0.4, 50), (0.5, 60), (0.7, 60), (0.8, 75), (1, 50), (1, 60), (1, 75), (1, 50),   # revive1, lines1, rush500, av500, dist2000, dry500, spans10, daily1(day)
    (1.5, 75), (2, 150), (2, 80), (2.5, 120), (3, 60), (3, 125), (3, 150), (3, 140),  # saves10, gold25, combo3, clean1000, gates100, rush5, smash50, forks10
    (4, 110), (4, 150), (5, 125), (5, 200), (6, 250), (6, 125), (8, 200), (10, 175),  # clocks50, avrings50, jump50, gold5run, find10, nosnow1500, rush2000, fish3000
    (10, 225), (15, 200), (15, 350), (40, 600)]                                         # av1500, dist5000, linesAll, stars18
# streak3 125 on day 3, streak7 350 on day 7, wear3 50 at 3 creatures, wearAll 250 at all


def simulate(mins_a_day, days, ads=False, gifts_a_day=None, log=False):
    if gifts_a_day is None:
        gifts_a_day = 1 if mins_a_day < 45 else 2
    fish = gold = 0.0
    parts = 0.0; magnet = False
    owned = ['snowcap'] + STARTERS; wearing = STARTERS[0] if STARTERS else 'snowcap'; alts = set(); frames = set(); ups = [0] * UP_LINES
    lv = {i: 1 for i, p, c in CRE}
    hrs = 0.0; buys = []           # (hours played, day, what)
    troph = sorted(TROPHY_AT); ti = 0; wear3 = wearAll = False
    step = 1 / 60.0                 # a minute of play
    for day in range(1, days + 1):
        # the day's first open: the gift, and the streak trophies
        if MAGNET and not magnet:   # three gifts in ten a part, in place of fish
            fish += (GIFT_FISH - 0.30 * 85) * gifts_a_day; parts += 0.30 * gifts_a_day
        else:
            fish += GIFT_FISH * gifts_a_day
        gold += GIFT_GOLD * gifts_a_day
        if day == 3: fish += 125
        if day == 7: fish += 350
        tasks_paid = False
        for m in range(int(mins_a_day)):
            f, g, fd = rate(wearing, sum(ups), hrs)
            if MAGNET and magnet:
                if wearing not in MAG_OWN_REACH: f *= MAGNET[0]
                g *= MAGNET[1]
            if MAGNET and not magnet:   # a part in one find of 106 by weight
                fish += fd * FIND_FISH * 100 / 106.0 * step; gold += (g + fd * FIND_GOLD * 100 / 106.0) * step
                fish += f * step; parts += fd * 6 / 106.0 * step
                if parts >= 6: magnet = (day, hrs)
            else:
                fish += (f + fd * FIND_FISH) * step; gold += (g + fd * FIND_GOLD) * step
            hrs += step
            if ads and m * 60 / base['secs'] < 10:      # the day's first ten runs doubled
                fish += f * step
            if not tasks_paid and m >= min(15, mins_a_day - 1):
                fish += 250; tasks_paid = True
            while ti < len(troph) and troph[ti][0] <= hrs:
                fish += troph[ti][1]; ti += 1
            # buy, fish: cheapest of creatures and fish frames
            while True:
                c = [(p, 'cre', i) for i, p in FISH_CRE if i not in owned] + \
                    [(p, 'frame', i) for i, p in FISH_FR if i not in frames]
                if POLICY == 'cheap': lvc = [i for i in owned if lv[i] < 10]
                elif POLICY == 'after': lvc = [i for i in owned if lv[i] < 10] if not [1 for i, p in FISH_CRE if i not in owned] else []
                else: lvc = [wearing] if lv[wearing] < 10 else [i for i in owned if lv[i] < 10][:1] if not [1 for i, p in FISH_CRE if i not in owned] else []
                c += [(lv_cost(i, lv[i] + 1), 'lv', i) for i in lvc]
                if not c: break
                p, kind, i = min(c)
                if p > fish: break
                fish -= p
                if kind == 'cre': owned.append(i); wearing = i
                elif kind == 'lv': lv[i] += 1
                else: frames.add(i)
                buys.append((hrs, day, kind + ':' + i, p, 'fish'))
                if not wear3 and len(owned) >= 3: fish += 50; wear3 = True
                if not wearAll and all(i in owned for i, _ in FISH_CRE): fish += 250; wearAll = True
            # buy, golden fish: cheapest of skins (creature owned), gold frames, the next upgrade level
            while True:
                c = [(p, 'alt', i) for i, of, p in ALTS if i not in alts and of in owned] + \
                    [(p, 'frame', i) for i, p in GOLD_FR if i not in frames] + \
                    [(UP_COST[ups[k]], 'up', str(k)) for k in range(UP_LINES) if ups[k] < len(UP_COST)]
                if not c: break
                p, kind, i = min(c)
                if p > gold: break
                gold -= p
                if kind == 'alt': alts.add(i)
                elif kind == 'frame': frames.add(i)
                else: ups[int(i)] += 1
                buys.append((hrs, day, kind + ':' + i, p, 'gold'))
    return dict(magnet=magnet, buys=buys, hrs=hrs, fish=fish, gold=gold, owned=owned, alts=alts, frames=frames, ups=ups, lv=lv)


N_CRE, N_ALT = len(FISH_CRE), len(ALTS)
N_FR = len(FISH_FR) + len(GOLD_FR)
N_UP = UP_LINES * len(UP_COST)


def when_all(buys, pred, n):
    got = [b for b in buys if pred(b[2])]
    return got[n - 1][1] if len(got) >= n else None


def report(label, mins, days, ads=False):
    r = simulate(mins, days, ads)
    b = r['buys']
    first = b[0][0] * 60 if b else None
    in30 = sum(1 for x in b if x[0] <= 0.5); in60 = sum(1 for x in b if x[0] <= 1)
    # the longest stretch of play with nothing bought, over the first 20 hours and over all
    t = [0] + [x[0] for x in b]
    gaps20 = [t[i + 1] - t[i] for i in range(len(t) - 1) if t[i + 1] <= 20]
    cre_day = when_all(b, lambda s: s.startswith('cre:'), N_CRE)
    alt_day = when_all(b, lambda s: s.startswith('alt:'), N_ALT)
    fr_day = when_all(b, lambda s: s.startswith('frame:'), N_FR)
    up_day = when_all(b, lambda s: s.startswith('up:'), N_UP)
    def owned_at(d):
        return sum(1 for x in b if x[1] <= d)
    tot = N_CRE + N_ALT + N_FR + N_UP
    print('%-26s first buy %4.1f min | %d in 30 min, %d in the 1st hour | longest wait in the first 20 h: %4.1f h' %
          (label, first or -1, in30, in60, max(gaps20) if gaps20 else -1))
    print('%-26s all creatures day %s, all skins day %s, all frames day %s, all upgrades day %s' %
          ('', cre_day, alt_day, fr_day, up_day))
    if MAGNET:
        print('%-26s the Magnet made on day %s (%.1f h of play)' % ('', r['magnet'][0] if r['magnet'] else None, r['magnet'][1] if r['magnet'] else -1))
    lv_all = when_all(b, lambda s: s.startswith('lv:'), sum(9 for i, p, c in CRE if c == 'fish' or i == 'snowcap'))
    lv_n = lambda d: sum(1 for x in b if x[1] <= d and x[2].startswith('lv:'))
    print('%-26s levels bought: day 7 %d, day 30 %d, day 90 %d, day 180 %d (of %d); every level of every bought creature by day %s' %
          ('', lv_n(7), lv_n(30), lv_n(90), lv_n(180), 9 * (N_CRE + 1), lv_all))
    allday = max([d for d in (cre_day, alt_day, fr_day, up_day)] or [0]) if None not in (cre_day, alt_day, fr_day, up_day) else None
    print('%-26s everything by day %s; fish with nothing to buy from day %s to day %s (%s days)' %
          ('', allday, cre_day, allday, (allday - cre_day) if allday and cre_day else '-'))
    print('%-26s owned (of %d): day 1 %d, day 3 %d, day 7 %d, day 14 %d, day 30 %d, day 60 %d, day 90 %d' %
          ('', tot, owned_at(1), owned_at(3), owned_at(7), owned_at(14), owned_at(30), owned_at(60), owned_at(90)))
    return r


if __name__ == '__main__':
    print('catalogue: %d creatures (%d fish), %d skins (%d golden), %d frames to buy (fish %d, golden %d), %d upgrade levels (%d golden)' %
          (N_CRE, sum(p for _, p in FISH_CRE), N_ALT, sum(p for _, _, p in ALTS), N_FR,
           sum(p for _, p in FISH_FR), sum(p for _, p in GOLD_FR), N_UP, UP_LINES * sum(UP_COST)))
    print('measured, casual on Snowcap: %d fish/h, %.1f finds/h, runs of %d s; golden fish/h (big samples): %s\n' %
          (base['fishH'], base['findsH'], base['secs'], ', '.join('%s %.1f' % kv for kv in sorted(GOLD_H.items()))))
    for mins, lab in [(10, '10 min a day'), (20, '20 min a day'), (30, '30 min a day'), (60, '1 h a day'),
                      (120, '2 h a day'), (180, '3 h a day')]:
        report(lab, mins, 180)
        print()
    report('1 h a day, with ads', 60, 180, ads=True)
    if '-v' in sys.argv:
        r = simulate(60, 180)
        for h, d, what, p, cur in r['buys'][:40]:
            print('  %5.2f h  day %3d  %-22s %6d %s' % (h, d, what, p, cur))
