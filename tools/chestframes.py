#!/usr/bin/env python3
"""The frames found only in chests (the owner, 17 Dec 2026: "rame din
magazin (plus o sa adaugam circa 50 rame care nu v-or fi in magazin) care
le vei putea primi doar din asa chests"). FRAMES in js/skins.js, currency
'chest': never in the Market, 2 in 100 a prize out of any chest (ui.js
rareRoll), worn from My profile once found. Each in a style of its own,
as the golden-fish frames (row 217), drawn here as SVG so it needs no
file.

    python3 tools/chestframes.py          rewrite the block in css/frames.css
    python3 tools/chestframes.py svg ID   one frame's picture, for a look

Units as the other frames: the frame a circle of radius 50 at 50,50; the
ring itself is the element's background (padding 6px round a portrait,
so about radii 43-50 at the card's sizes), the picture lies over it in
::before, the frame's box grown 20% each way (viewBox -20 -20 140 140).
No SVG blur filters but the shared drop shadow (blur drew stray pieces on
the owner's GPU Chrome, fireframes.py)."""
import math, re, sys, os
from urllib.parse import quote

TAU = 2 * math.pi
R_OUT, R_IN = 50.6, 43.4                 # the band the pictures lie on, as the lifebuoy's

def h(i):                                # a fixed pseudo-random in [0, 1)
    x = math.sin(i * 12.9898 + 78.233) * 43758.5453
    return x - math.floor(x)

def f(v):
    s = ('%.2f' % v).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s

def P(x, y): return f(x) + ' ' + f(y)

def at(r, a):                            # a point at radius r, angle a from the top, clockwise
    return 50 + r * math.sin(a), 50 - r * math.cos(a)

def deg(a): return f(math.degrees(a))

def ring(r1, r2):                        # an annulus, even-odd
    return ("M50 %s A%s %s 0 1 1 49.99 %sZ M50 %s A%s %s 0 1 0 50.01 %sZ"
            % (f(50 - r1), f(r1), f(r1), f(50 - r1), f(50 - r2), f(r2), f(r2), f(50 - r2)))

def sector(r1, r2, a0, a1):              # a piece of the band from a0 to a1
    big = 1 if a1 - a0 > math.pi else 0
    return ('M%s A%s %s 0 %d 1 %s L%s A%s %s 0 %d 0 %sZ'
            % (P(*at(r1, a0)), f(r1), f(r1), big, P(*at(r1, a1)), P(*at(r2, a1)), f(r2), f(r2), big, P(*at(r2, a0))))

def circ(x, y, r, fill, extra=''):
    return "<circle cx='%s' cy='%s' r='%s' fill='%s'%s/>" % (f(x), f(y), f(r), fill, extra)

def star4(x, y, r, col='#ffffff', op=1):
    k = r * 0.22
    return "<path d='M%s L%s L%s L%s L%s L%s L%s L%sZ' fill='%s' opacity='%s'/>" % (
        P(x, y - r), P(x + k, y - k), P(x + r, y), P(x + k, y + k), P(x, y + r), P(x - k, y + k), P(x - r, y), P(x - k, y - k), col, f(op))

SHADOW = ("<filter id='s' x='-30%' y='-30%' width='160%' height='160%'><feDropShadow dx='.4' dy='.8' "
          "stdDeviation='.6' flood-color='#001830' flood-opacity='.45'/></filter>")

def lin(id, stops, x2=1, y2=1):
    return ("<linearGradient id='%s' x1='0' y1='0' x2='%s' y2='%s'>" % (id, x2, y2)
            + ''.join("<stop offset='%s' stop-color='%s'/>" % (f(o), c) for o, c in stops) + "</linearGradient>")

def rad(id, stops, r=0.6, cx=0.35, cy=0.35):
    return ("<radialGradient id='%s' cx='%s' cy='%s' r='%s'>" % (id, f(cx), f(cy), f(r))
            + ''.join("<stop offset='%s' stop-color='%s'/>" % (f(o), c) for o, c in stops) + "</radialGradient>")

def band_light(id='bl'):
    """the shine and shade across a round band, as the lifebuoy's: dark at
    the inner edge, a light line just inside the middle, dark outside"""
    return ("<radialGradient id='%s' cx='50' cy='50' r='%s' gradientUnits='userSpaceOnUse'>" % (id, f(R_OUT))
            + "<stop offset='%s' stop-color='#000' stop-opacity='.35'/>" % f(R_IN / R_OUT)
            + "<stop offset='%s' stop-color='#fff' stop-opacity='.45'/>" % f((R_IN + 3.2) / R_OUT)
            + "<stop offset='%s' stop-color='#fff' stop-opacity='0'/>" % f((R_IN + 4.6) / R_OUT)
            + "<stop offset='1' stop-color='#000' stop-opacity='.3'/></radialGradient>")


# ---------------------------------------------------------------- the frames
# Each: (ring background css, extra css on the ring, hero colours, defs, body)

def rope():
    """A sailor's rope: two strands twisted round, a reef knot at the bottom"""
    d = [lin('ra', [(0, '#fff1c8'), (0.5, '#d9b06a'), (1, '#8a6224')]),
         lin('rb', [(0, '#f6dca0'), (0.5, '#c0904a'), (1, '#6e4818')])]
    o = []
    n = 34
    rm, hw = 47, 4.0
    for i in range(n):
        a0 = TAU * i / n
        a1 = TAU * (i + 1.08) / n
        # one twist of the strand: a lozenge leaning across the band
        p = [at(rm + hw, a0), at(rm + hw, a0 + 0.62 * (a1 - a0)), at(rm - hw, a1), at(rm - hw, a1 - 0.62 * (a1 - a0))]
        o.append("<path d='M%s L%s L%s L%sZ' fill='url(#%s)' stroke='#5a3a10' stroke-width='.35' stroke-linejoin='round'/>"
                 % (P(*p[0]), P(*p[1]), P(*p[2]), P(*p[3]), 'ra' if i % 2 else 'rb'))
        # the fibre lines on it
        q0, q1 = at(rm + hw * 0.5, a0 + 0.3 * (a1 - a0)), at(rm - hw * 0.5, a1 - 0.45 * (a1 - a0))
        o.append("<path d='M%s L%s' stroke='#7a5420' stroke-width='.25' opacity='.6'/>" % (P(*q0), P(*q1)))
    # the knot at the bottom: two loops over the rope, the ends hanging
    kx, ky = 50, 97
    o.append("<g stroke='#5a3a10' stroke-width='.5' stroke-linejoin='round'>"
             "<path d='M%s C%s %s %s Z' fill='url(#rb)'/>" % (P(kx - 1, ky - 5), P(kx - 16, ky - 9), P(kx - 16, ky + 9), P(kx - 1, ky + 5))
             + "<path d='M%s C%s %s %s Z' fill='url(#ra)'/>" % (P(kx + 1, ky - 5), P(kx + 16, ky - 9), P(kx + 16, ky + 9), P(kx + 1, ky + 5))
             + "<path d='M%s C%s %s %s' fill='none' stroke-width='3.4' stroke='#b8883e'/>" % (P(kx - 4, ky + 3), P(kx - 6, ky + 8), P(kx - 9, ky + 11), P(kx - 8, ky + 15))
             + "<path d='M%s C%s %s %s' fill='none' stroke-width='3.4' stroke='#c99a50'/>" % (P(kx + 4, ky + 3), P(kx + 6, ky + 8), P(kx + 9, ky + 11), P(kx + 8, ky + 15))
             + "<ellipse cx='%s' cy='%s' rx='5' ry='6.2' fill='url(#ra)'/>" % (f(kx), f(ky))
             + "<path d='M%s L%s M%s L%s' stroke='#7a5420' stroke-width='.4'/>" % (P(kx - 3, ky - 3), P(kx + 3, ky + 3), P(kx - 3, ky + 1), P(kx + 2, ky + 5))
             + "</g>")
    for sx in (-8, 8):                   # frayed ends
        for k in range(3):
            o.append("<path d='M%s L%s' stroke='#8a6224' stroke-width='.4' stroke-linecap='round'/>"
                     % (P(kx + sx + (k - 1) * 0.8 * (1 if sx > 0 else -1), ky + 15), P(kx + sx + (k - 1) * 1.6 * (1 if sx > 0 else -1), ky + 18)))
    return ('#c0904a', '', ('#fbf2de', '#e2c48c', '#3a2408', '#6a4a18', '#8a5a1c'), d, o)

def pearl():
    """A string of pearls on deep blue, a scallop shell at the top"""
    d = [rad('pw', [(0, '#ffffff'), (0.55, '#f2ece4'), (1, '#b8aca4')], 0.65, 0.35, 0.3),
         lin('sh', [(0, '#ffe8ef'), (0.5, '#f4b8c8'), (1, '#c27890')], 0, 1)]
    o = ["<path fill-rule='evenodd' d='%s' fill='#123a6a'/>" % ring(R_OUT - 0.4, R_IN + 0.6),
         "<path fill-rule='evenodd' d='%s' fill='url(#bl)'/>" % ring(R_OUT - 0.4, R_IN + 0.6)]
    n = 30
    for i in range(n):
        a = TAU * (i + 0.5) / n
        if abs(math.atan2(math.sin(a), math.cos(a))) < 0.32: continue      # the shell's place
        x, y = at(47, a)
        r = 4.3 if i % 2 else 3.6
        o.append(circ(x, y, r, 'url(#pw)', " stroke='#8a7c74' stroke-width='.25'"))
        o.append(circ(x - r * 0.3, y - r * 0.35, r * 0.28, '#fff', " opacity='.9'"))
    # the shell: fan ribs from a hinge
    cx, cy = 50, 1
    ribs = 9
    path = 'M%s' % P(cx, cy + 9)
    for k in range(ribs + 1):
        a = math.radians(-70 + 140 * k / ribs)
        path += ' Q%s %s' % (P(cx + 12 * math.sin(a - 0.08), cy + 9 - 13 * math.cos(a - 0.08)),
                              P(cx + 12.5 * math.sin(a), cy + 9 - 12.5 * math.cos(a))) if k else ' L%s' % P(cx + 12.5 * math.sin(a), cy + 9 - 12.5 * math.cos(a))
    path += 'Z'
    o.append("<path d='%s' fill='url(#sh)' stroke='#8a4058' stroke-width='.5' stroke-linejoin='round'/>" % path)
    for k in range(1, ribs):
        a = math.radians(-70 + 140 * k / ribs)
        o.append("<path d='M%s L%s' stroke='#a85a74' stroke-width='.4' opacity='.8'/>" % (P(cx, cy + 9), P(cx + 11.6 * math.sin(a), cy + 9 - 11.6 * math.cos(a))))
    o.append("<path d='M%s L%s L%s L%sZ' fill='#e89ab0' stroke='#8a4058' stroke-width='.5'/>" % (P(cx - 4, cy + 8), P(cx + 4, cy + 8), P(cx + 3, cy + 12), P(cx - 3, cy + 12)))
    o.append(circ(cx, cy + 3.4, 2.6, 'url(#pw)', " stroke='#8a7c74' stroke-width='.25'"))
    o.append(star4(cx + 6, cy - 2, 2))
    return ('#123a6a', '', ('#eef6ff', '#a8c8ea', '#0e2a4e', '#2f5a8a', '#1f4f8c'), [d[0], d[1], band_light()], o)

def treasure():
    """Gold coins heaped round the rim, a ruby at the top"""
    d = [rad('cg', [(0, '#fff6c2'), (0.5, '#f2c544'), (1, '#a87410')], 0.7, 0.38, 0.32),
         rad('rb', [(0, '#ffd0d8'), (0.4, '#e8304a'), (1, '#7a0a1c')], 0.7, 0.35, 0.3)]
    o = ["<path fill-rule='evenodd' d='%s' fill='#8a5a10'/>" % ring(R_OUT - 1.5, R_IN + 0.8)]
    coins = []
    for row, (n, r, sz) in enumerate([(26, 48.6, 4.4), (30, 45.6, 3.4)]):
        for i in range(n):
            a = TAU * (i + 0.5 * row + 0.3 * h(i + 40 * row)) / n
            coins.append((h(i * 3 + row * 11), a, r + 0.8 * h(i * 7 + row), sz * (0.85 + 0.3 * h(i * 5 + row * 9)), row))
    for z, a, r, sz, row in sorted(coins):
        x, y = at(r, a)
        tilt = 0.55 + 0.45 * h(int(a * 100))
        rot = deg(a + (h(int(a * 77)) - 0.5))
        o.append("<g transform='translate(%s) rotate(%s)'><ellipse rx='%s' ry='%s' fill='url(#cg)' stroke='#6a4408' stroke-width='.35'/>"
                 "<ellipse rx='%s' ry='%s' fill='none' stroke='#b8840e' stroke-width='.3'/></g>"
                 % (P(x, y), rot, f(sz), f(sz * tilt), f(sz * 0.68), f(sz * tilt * 0.68)))
    # the ruby at the top, cut
    cx, cy = 50, 0.5
    o.append("<path d='M%s L%s L%s L%s L%s L%sZ' fill='url(#rb)' stroke='#4a0410' stroke-width='.5' stroke-linejoin='round'/>"
             % (P(cx - 7, cy - 2), P(cx - 3.5, cy - 6), P(cx + 3.5, cy - 6), P(cx + 7, cy - 2), P(cx, cy + 7.5), P(cx - 7, cy - 2)))
    o.append("<path d='M%s L%s L%s L%s M%s L%s L%s' fill='none' stroke='#ffb0bc' stroke-width='.35' opacity='.8'/>"
             % (P(cx - 7, cy - 2), P(cx - 3, cy - 2), P(cx, cy + 7.5), P(cx + 3, cy - 2), P(cx - 3, cy - 2), P(cx + 3, cy - 2), P(cx + 7, cy - 2)))
    for a, r, s in [(0.9, 52, 2.2), (2.6, 51, 1.6), (4.1, 52.5, 2), (5.3, 51, 1.4), (0.04, 56, 1.8)]:
        o.append(star4(*at(r, a), r=s))
    return ('#8a5a10', ' box-shadow:0 0 9px rgba(255,200,60,.5);', ('#fff6d8', '#f2cf6a', '#3a2404', '#6a4a10', '#b07a10'), d, o)

RUNES = ['M0 -3 L0 3 M0 -3 L2 -1.5 M0 -1 L2 0.5',           # fehu-like
         'M-1.5 3 L-1.5 -3 L1.5 -1 L1.5 3',
         'M0 -3 L0 3 M0 -2 L1.8 -0.5 L0 1',
         'M-1.6 -3 L1.6 3 M1.6 -3 L-1.6 3',
         'M0 -3 L0 3 M-1.8 -1.5 L1.8 1.5',
         'M-1.6 3 L-1.6 -3 L0 -1 L1.6 -3 L1.6 3',
         'M0 -3 L-1.8 0 L0 3 L1.8 0Z',
         'M0 3 L0 -3 M-1.8 -1 L0 -3 L1.8 -1',
         'M-1.6 -3 L-1.6 3 M1.6 -3 L1.6 3 M-1.6 -1 L1.6 1',
         'M-1.5 -3 L1.5 3 M0 0 L1.8 -2']

def runes():
    """A ring of grey stone, runes cut in it and glowing ice blue"""
    d = [lin('st', [(0, '#b9c0c6'), (0.5, '#7c858c'), (1, '#4a5258')]), band_light()]
    o = []
    seg = 9                               # the ring as dressed stones
    for i in range(seg):
        a0 = TAU * i / seg + 0.02
        a1 = TAU * (i + 1) / seg - 0.02
        o.append("<path d='%s' fill='url(#st)' stroke='#2e3438' stroke-width='.5' stroke-linejoin='round'/>" % sector(R_OUT + 0.6, R_IN, a0, a1))
        for k in range(3):                # pits in the stone
            x, y = at(R_IN + 1.5 + 5 * h(i * 9 + k), a0 + (a1 - a0) * h(i * 13 + k * 5))
            o.append(circ(x, y, 0.35 + 0.3 * h(i + k * 3), '#3e464c', " opacity='.6'"))
    o.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)'/>" % ring(R_OUT + 0.6, R_IN))
    n = 18
    for i in range(n):
        a = TAU * (i + 0.5) / n
        x, y = at(47, a)
        g = RUNES[i % len(RUNES)]
        o.append("<g transform='translate(%s) rotate(%s)'>"
                 "<path d='%s' fill='none' stroke='#9fe4ff' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round' opacity='.35'/>"
                 "<path d='%s' fill='none' stroke='#e8fbff' stroke-width='.75' stroke-linecap='round' stroke-linejoin='round'/></g>"
                 % (P(x, y), deg(a), g, g))
    return ('#5a6268', ' box-shadow:0 0 8px rgba(120,210,255,.45);', ('#e8f2f6', '#a9bcc6', '#1e2a30', '#465862', '#2f8fbf'), d, o)

def paws():
    """A snowy ring, paw prints walking round it, a bone of a fish at the end"""
    d = [lin('sn', [(0, '#ffffff'), (0.6, '#e6f2fa'), (1, '#b6d2e4')]), band_light()]
    o = ["<path fill-rule='evenodd' d='%s' fill='url(#sn)' stroke='#9ab8cc' stroke-width='.4'/>" % ring(R_OUT, R_IN),
         "<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.6'/>" % ring(R_OUT, R_IN)]
    n = 14
    for i in range(n):
        a = TAU * (i + 0.3) / n
        side = 1.3 if i % 2 else -1.3
        x, y = at(47 + side, a)
        o.append("<g transform='translate(%s) rotate(%s) scale(1.35)' fill='#4a6a86'>" % (P(x, y), f(math.degrees(a) + 90))
                 + "<ellipse cx='0' cy='.9' rx='1.7' ry='1.4'/>"
                 + circ(-1.7, -1, .62, '#4a6a86') + circ(-0.6, -1.9, .62, '#4a6a86') + circ(0.6, -1.9, .62, '#4a6a86') + circ(1.7, -1, .62, '#4a6a86')
                 + "</g>")
    # snow lumps on top
    for a, w in [(-0.35, 7), (0.25, 9), (2.1, 6), (3.9, 7)]:
        x, y = at(50.4, a)
        o.append("<g transform='translate(%s) rotate(%s)'><ellipse rx='%s' ry='2.6' fill='#fff' stroke='#b6d2e4' stroke-width='.4'/></g>" % (P(x, y), deg(a), f(w)))
    return ('#cfe4f2', '', ('#ffffff', '#d4e9f6', '#1e3a52', '#4a6a86', '#3f7fb0'), d, o)

def stained():
    """Stained glass: the ring in panes of colour, leaded, light through it"""
    cols = ['#e8394a', '#f2a52a', '#f6d84a', '#3fbf6a', '#2fa8e6', '#5a5ae0', '#b04ad8', '#e85aa8']
    d = [band_light(), rad('gl', [(0, '#ffffff'), (1, '#ffffff')], 0.5)]
    o = []
    n = 24
    for i in range(n):
        a0, a1 = TAU * i / n, TAU * (i + 1) / n
        am = (a0 + a1) / 2
        c1, c2 = cols[i % 8], cols[(i * 3 + 2) % 8]
        o.append("<path d='%s' fill='%s'/>" % (sector(R_OUT, 47, a0, a1), c1))
        o.append("<path d='%s' fill='%s'/>" % (sector(47, R_IN, a0 + (a1 - a0) / 2 * (i % 2), a1 - (a1 - a0) / 2 * (1 - i % 2)), c2))
        o.append("<path d='%s' fill='%s'/>" % (sector(47, R_IN, a0 + (a1 - a0) / 2 * (1 - i % 2), a1 - (a1 - a0) / 2 * (i % 2)), cols[(i + 5) % 8]))
        x, y = at(48.8, am + 0.05)
        o.append("<ellipse cx='%s' cy='%s' rx='1.2' ry='.55' fill='#fff' opacity='.55' transform='rotate(%s %s)'/>" % (f(x), f(y), deg(am), P(x, y)))
    # the lead: the circles and the radial lines
    lead = "stroke='#1e1e28' stroke-linecap='round' fill='none'"
    o.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.7'/>" % ring(R_OUT, R_IN))
    for r, w in [(R_OUT, 1.2), (47, .7), (R_IN, 1.1)]:
        o.append("<circle cx='50' cy='50' r='%s' stroke-width='%s' %s/>" % (f(r), f(w), lead))
    for i in range(n):
        a = TAU * i / n
        o.append("<path d='M%s L%s' stroke-width='.7' %s/>" % (P(*at(R_OUT, a)), P(*at(R_IN, a)), lead))
        o.append("<path d='M%s L%s' stroke-width='.55' %s/>" % (P(*at(47, a + TAU / n / 2)), P(*at(R_IN, a + TAU / n / 2)), lead))
    return ('#5a5ae0', ' box-shadow:0 0 9px rgba(255,220,120,.45);', ('#fff8ee', '#d8d0f2', '#24203a', '#5a4a8a', '#b04ad8'), d, o)

def candy():
    """A candy cane bent round: red and white twisted, a bow at the top"""
    d = [lin('cw', [(0, '#ffffff'), (1, '#e8e2e2')]), band_light(),
         lin('bw', [(0, '#5ad07a'), (1, '#1f8a3a')], 0, 1)]
    o = ["<path fill-rule='evenodd' d='%s' fill='url(#cw)'/>" % ring(R_OUT, R_IN)]
    n = 22
    for i in range(n):
        a0 = TAU * i / n
        a1 = a0 + TAU / n * 0.42
        sk = TAU / n * 0.55                # the stripe leans: a spiral
        p = [at(R_OUT, a0), at(R_OUT, a1), at(R_IN, a1 + sk), at(R_IN, a0 + sk)]
        o.append("<path d='M%s L%s L%s L%sZ' fill='#e0242e'/>" % tuple(P(*q) for q in p))
        q = [at(R_OUT, a1 + 0.02), at(R_OUT, a1 + 0.07), at(R_IN, a1 + sk + 0.07), at(R_IN, a1 + sk + 0.02)]
        o.append("<path d='M%s L%s L%s L%sZ' fill='#3fae5a'/>" % tuple(P(*k) for k in q))
    o.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)'/>" % ring(R_OUT, R_IN))
    o.append("<circle cx='50' cy='50' r='%s' fill='none' stroke='#9a1a20' stroke-width='.5'/>" % f(R_OUT))
    o.append("<circle cx='50' cy='50' r='%s' fill='none' stroke='#9a1a20' stroke-width='.45'/>" % f(R_IN))
    # the bow
    cx, cy = 50, -0.5
    o.append("<g stroke='#0e5a22' stroke-width='.5' stroke-linejoin='round'>"
             + "<path d='M%s C%s %s %s Z' fill='url(#bw)'/>" % (P(cx, cy), P(cx - 13, cy - 9), P(cx - 13, cy + 7), P(cx, cy))
             + "<path d='M%s C%s %s %s Z' fill='url(#bw)'/>" % (P(cx, cy), P(cx + 13, cy - 9), P(cx + 13, cy + 7), P(cx, cy))
             + "<path d='M%s L%s L%s Z' fill='url(#bw)'/>" % (P(cx - 1, cy + 1), P(cx - 7, cy + 12), P(cx - 3, cy + 11))
             + "<path d='M%s L%s L%s Z' fill='url(#bw)'/>" % (P(cx + 1, cy + 1), P(cx + 7, cy + 12), P(cx + 3, cy + 11))
             + "<ellipse cx='%s' cy='%s' rx='2.6' ry='2.2' fill='#3fae5a'/></g>" % (f(cx), f(cy)))
    o.append("<path d='M%s Q%s %s' fill='none' stroke='#fff' stroke-width='.6' opacity='.7' stroke-linecap='round'/>" % (P(cx - 10, cy - 3), P(cx - 7, cy - 6), P(cx - 3, cy - 2)))
    return ('#ffffff', '', ('#fff4f4', '#f2c8c8', '#3a0a0e', '#8a2a30', '#e0242e'), d, o)

def circuit():
    """A circuit board: green ring, gold traces, chips, lights"""
    d = [lin('pc', [(0, '#1f6a4a'), (1, '#0c3a26')]), band_light(),
         lin('ch', [(0, '#3a3a40'), (1, '#121216')])]
    o = ["<path fill-rule='evenodd' d='%s' fill='url(#pc)' stroke='#06200f' stroke-width='.5'/>" % ring(R_OUT, R_IN)]
    tr = "fill='none' stroke='#e8c25a' stroke-width='.55' stroke-linecap='round' stroke-linejoin='round'"
    n = 20
    for i in range(n):
        a = TAU * i / n
        r1 = R_IN + 1.2 + 1.5 * (i % 3)
        a1 = a + TAU / n * (0.5 + 0.3 * h(i))
        r2 = r1 + 2.2 * (1 if i % 2 else -1) if R_IN + 1 < r1 + 2.2 * (1 if i % 2 else -1) < R_OUT - 1 else r1
        p0, p1, p2 = at(r1, a), at(r1, a1), at(r2, a1 + 0.08)
        o.append("<path d='M%s A%s %s 0 0 1 %s L%s' %s/>" % (P(*p0), f(r1), f(r1), P(*p1), P(*p2), tr))
        o.append(circ(p0[0], p0[1], .75, '#e8c25a'))
        o.append(circ(p2[0], p2[1], .6, '#0c3a26', " stroke='#e8c25a' stroke-width='.4'"))
    for k, a in enumerate([0.0, TAU / 3, 2 * TAU / 3]):       # three chips
        x, y = at(47, a)
        o.append("<g transform='translate(%s) rotate(%s)'>" % (P(x, y), deg(a))
                 + ''.join("<rect x='%s' y='-4.4' width='.7' height='8.8' fill='#c9c9c9'/>" % f(-3 + 1.5 * j) for j in range(5))
                 + "<rect x='-4' y='-3' width='8' height='6' rx='.6' fill='url(#ch)' stroke='#000' stroke-width='.3'/>"
                 + circ(-2.8, -1.8, .45, '#555') + "</g>")
    for k, a in enumerate([0.55, 1.6, 2.65, 3.7, 4.75, 5.8]):  # lights
        x, y = at(R_OUT - 2.2, a)
        col = ['#3fff8a', '#ff5a3a', '#3ad8ff'][k % 3]
        o.append(circ(x, y, 1.9, col, " opacity='.35'"))
        o.append(circ(x, y, .9, col))
    o.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.6'/>" % ring(R_OUT, R_IN))
    return ('#0c3a26', ' box-shadow:0 0 8px rgba(60,255,140,.4);', ('#1c3a2c', '#081a10', '#eafff2', '#8ef0b8', '#1f8a4a', 'rgba(255,255,255,.1)'), d, o)

def compass():
    """A navigator's brass ring: degrees, N E S W, the north star"""
    d = [lin('br', [(0, '#fff0b8'), (0.35, '#d8a64a'), (0.6, '#a8761e'), (0.75, '#e8c46a'), (1, '#7a5010')]), band_light(),
         lin('nr', [(0, '#ff6a5a'), (1, '#b0141c')], 0, 1)]
    o = ["<path fill-rule='evenodd' d='%s' fill='url(#br)' stroke='#4a3008' stroke-width='.5'/>" % ring(R_OUT, R_IN),
         "<path fill-rule='evenodd' d='%s' fill='url(#bl)'/>" % ring(R_OUT, R_IN),
         "<circle cx='50' cy='50' r='%s' fill='none' stroke='#4a3008' stroke-width='.35'/>" % f(R_IN + 1.6)]
    for k in range(72):
        a = TAU * k / 72
        L = 3.2 if k % 9 == 0 else 2 if k % 3 == 0 else 1.1
        o.append("<path d='M%s L%s' stroke='#3a2404' stroke-width='%s'/>" % (P(*at(R_OUT - 0.8, a)), P(*at(R_OUT - 0.8 - L, a)), '.5' if k % 9 == 0 else '.3'))
    for k, ch in enumerate('NESW'):
        if k == 0: continue
        a = TAU * k / 4
        x, y = at(R_IN + 2.6, a)
        o.append("<text x='%s' y='%s' font-family='Georgia,serif' font-weight='bold' font-size='4.4' fill='#3a2404' text-anchor='middle' "
                 "dominant-baseline='central' transform='rotate(%s %s)'>%s</text>" % (f(x), f(y), deg(a), P(x, y), ch))
    # the north point standing out of the ring, the star on it
    cx = 50
    o.append("<path d='M%s L%s L%s L%sZ' fill='url(#nr)' stroke='#5a0a0e' stroke-width='.5' stroke-linejoin='round'/>"
             % (P(cx, -11), P(cx + 5, 1), P(cx, 5), P(cx - 5, 1)))
    o.append("<path d='M%s L%s L%sZ' fill='#fff' opacity='.35'/>" % (P(cx, -11), P(cx, 5), P(cx - 5, 1)))
    o.append("<text x='50' y='-.2' font-family='Georgia,serif' font-weight='bold' font-size='4.6' fill='#fff' text-anchor='middle' dominant-baseline='central'>N</text>")
    for a in (TAU / 4, TAU / 2, 3 * TAU / 4):
        o.append("<path d='M%s L%s L%sZ' fill='#3a2404' opacity='.85'/>" % (P(*at(R_OUT + 4.5, a)), P(*at(R_OUT - 0.4, a - 0.06)), P(*at(R_OUT - 0.4, a + 0.06))))
    o.append(star4(cx + 8, -8, 2.6))
    return ('#b8822a', '', ('#f6ecd2', '#d2b27a', '#3a2404', '#6a4a14', '#b0141c'), d, o)

def gems():
    """Ice gems set in silver, cut, catching the light"""
    d = [lin('sv', [(0, '#ffffff'), (0.4, '#c4ccd4'), (0.7, '#8a949e'), (1, '#e6ebef')]), band_light(),
         lin('ga', [(0, '#e8fbff'), (0.5, '#7fd6f5'), (1, '#1f7ab8')]),
         lin('gb', [(0, '#f2e8ff'), (0.5, '#b49af2'), (1, '#5a3ab0')])]
    o = ["<path fill-rule='evenodd' d='%s' fill='url(#sv)' stroke='#4a545e' stroke-width='.5'/>" % ring(R_OUT, R_IN),
         "<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.8'/>" % ring(R_OUT, R_IN)]
    n = 16
    for i in range(n):
        a = TAU * (i + 0.5) / n
        x, y = at(47, a)
        big = i % 2 == 0
        r = 3.5 if big else 2.4
        # the setting: four prongs and a cup
        o.append("<g transform='translate(%s) rotate(%s)'>" % (P(x, y), deg(a))
                 + circ(0, 0, r + 0.9, '#6a747e')
                 + ''.join("<circle cx='%s' cy='%s' r='.55' fill='#f2f4f6' stroke='#5a646e' stroke-width='.2'/>" % (f((r + 0.4) * math.cos(t)), f((r + 0.4) * math.sin(t)))
                           for t in (0.785, 2.356, 3.927, 5.498))
                 + ("<path d='M0 %s L%s %s L%s %s L0 %s L%s %s L%s %s Z' fill='url(#%s)' stroke='#0e3a5a' stroke-width='.3' stroke-linejoin='round'/>"
                    % (f(-r), f(r * 0.87), f(-r * 0.5), f(r * 0.87), f(r * 0.5), f(r), f(-r * 0.87), f(r * 0.5), f(-r * 0.87), f(-r * 0.5), 'ga' if big else 'gb'))
                 + "<path d='M0 %s L%s 0 L0 %s L%s 0Z' fill='#fff' opacity='.35'/>" % (f(-r * 0.5), f(r * 0.45), f(r * 0.5), f(-r * 0.45))
                 + "</g>")
    for a, rr, s in [(0.4, 53, 2.6), (1.9, 52, 1.8), (3.3, 53.5, 2.2), (4.7, 52, 1.5), (5.9, 53, 2)]:
        o.append(star4(*at(rr, a), r=s))
    return ('#9aa6b0', ' box-shadow:0 0 9px rgba(160,220,255,.55);', ('#f2f8fc', '#bcd4e6', '#1e2a36', '#4a5a6a', '#3f8fcf'), d, o)

# ------------------------------------------------------------- the details
# (the owner, 17 Dec 2026: "adauga-le detalii"): each frame gets what the
# golden-fish frames have, a little scene round its ring, some of it
# standing out past the rim (the sakura branch and the lantern, the
# planets and the rocket, the axes, the spider). Each returns
# (defs, under the ring, over the ring).

def leaf(x, y, L, w, a, fill, stroke, vein=True):
    s = ("<g transform='translate(%s) rotate(%s)'><path d='M0 0 Q%s %s 0 %s Q%s %s 0 0Z' fill='%s' stroke='%s' stroke-width='.35' stroke-linejoin='round'/>"
         % (P(x, y), f(a), f(w), f(-L * 0.5), f(-L), f(-w), f(-L * 0.5), fill, stroke))
    if vein: s += "<path d='M0 0 L0 %s' stroke='%s' stroke-width='.3' opacity='.7'/>" % (f(-L * 0.85), stroke)
    return s + '</g>'

def holly(x, y, L, a):
    """a holly leaf, its edge in points"""
    pts = []
    for k in range(9):
        t = k / 8
        w = 3.1 * math.sin(math.pi * t) * (1.25 if k % 2 else 0.8)
        pts.append((w, -L * t))
    back = [(-p[0], p[1]) for p in reversed(pts)]
    d = 'M' + ' L'.join(P(*p) for p in pts + back) + 'Z'
    return ("<g transform='translate(%s) rotate(%s)'><path d='%s' fill='url(#hl)' stroke='#0e4a1c' stroke-width='.4' stroke-linejoin='round'/>"
            "<path d='M0 0 L0 %s' stroke='#0e4a1c' stroke-width='.35'/></g>" % (P(x, y), f(a), d, f(-L * 0.9)))

def starfish(x, y, r, a, col='#ff9a3c', dk='#b8561a'):
    pts = []
    for k in range(10):
        rr = r if k % 2 == 0 else r * 0.45
        an = a + k * math.pi / 5
        pts.append((x + rr * math.sin(an), y - rr * math.cos(an)))
    d = 'M' + ' L'.join(P(*p) for p in pts) + 'Z'
    s = "<path d='%s' fill='%s' stroke='%s' stroke-width='.45' stroke-linejoin='round'/>" % (d, col, dk)
    for k in range(5):
        an = a + k * 2 * math.pi / 5
        for q in (0.35, 0.6):
            s += circ(x + r * q * math.sin(an), y - r * q * math.cos(an), 0.38, '#ffe2b8')
    return s

def flake(x, y, r, col='#ffffff', edge='#7fb4dc'):
    arms = ''
    for k in range(6):
        an = k * math.pi / 3
        ex, ey = x + r * math.sin(an), y - r * math.cos(an)
        bx, by = x + r * 0.55 * math.sin(an), y - r * 0.55 * math.cos(an)
        arms += 'M%s L%s ' % (P(x, y), P(ex, ey))
        for s2 in (-1, 1):
            arms += 'M%s L%s ' % (P(bx, by), P(bx + r * 0.3 * math.sin(an + s2 * 0.8), by - r * 0.3 * math.cos(an + s2 * 0.8)))
    return ("<path d='%s' stroke='%s' stroke-width='%s' stroke-linecap='round' fill='none'/>" % (arms, edge, f(r * 0.32))
            + "<path d='%s' stroke='%s' stroke-width='%s' stroke-linecap='round' fill='none'/>" % (arms, col, f(r * 0.16)))

def chainlinks(x0, y0, x1, y1, n, col, dk):
    s = ''
    for k in range(n):
        t = (k + 0.5) / n
        x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        s += "<ellipse cx='%s' cy='%s' rx='%s' ry='%s' fill='none' stroke='%s' stroke-width='1.1'/>" % (f(x), f(y), '.9' if k % 2 else '1.5', '1.6', dk)
        s += "<ellipse cx='%s' cy='%s' rx='%s' ry='%s' fill='none' stroke='%s' stroke-width='.55'/>" % (f(x), f(y), '.9' if k % 2 else '1.5', '1.6', col)
    return s

def rope_more():
    d = []
    over = []
    for a in (math.radians(40), math.radians(140 + 180), math.radians(220), math.radians(320 - 180)):
        x, y = at(47, a)
        over.append("<g transform='translate(%s) rotate(%s)'><rect x='-2' y='-5.6' width='4' height='11.2' rx='.8' fill='#3a2a14' stroke='#1e1408' stroke-width='.35'/>"
                    "<path d='M-2 -3 L2 -3 M-2 0 L2 0 M-2 3 L2 3' stroke='#8a6a3a' stroke-width='.5'/></g>" % (P(x, y), deg(a + math.pi / 2)))
    # a starfish on the rope at the left, two gulls over it at the top
    over.append(starfish(*at(50.5, math.radians(250)), r=6.5, a=0.4))
    for gx, gy, s in [(4, -8, 1), (14, -13, 0.7)]:
        over.append("<path d='M%s Q%s %s Q%s %s' fill='none' stroke='#2a3a4a' stroke-width='%s' stroke-linecap='round' stroke-linejoin='round'/>"
                    % (P(gx - 5 * s, gy), P(gx - 2.5 * s, gy - 3.4 * s), P(gx, gy), P(gx + 2.5 * s, gy - 3.4 * s), P(gx + 5 * s, gy), f(1.1 * s)))
    return d, [], over

def pearl_more():
    d = [lin('gd', [(0, '#fff3b0'), (0.5, '#e2b13c'), (1, '#8a5c0e')])]
    under = []
    over = []
    # gold beads between the pearls, a gold rim either side
    over.append("<circle cx='50' cy='50' r='%s' fill='none' stroke='url(#gd)' stroke-width='.9'/>" % f(R_OUT - 0.2))
    over.append("<circle cx='50' cy='50' r='%s' fill='none' stroke='url(#gd)' stroke-width='.8'/>" % f(R_IN + 0.8))
    n = 30
    for i in range(n):
        a = TAU * i / n
        if abs(math.atan2(math.sin(a), math.cos(a))) < 0.3: continue
        x, y = at(47, a)
        over.append(circ(x, y, 1.05, 'url(#gd)', " stroke='#6a4408' stroke-width='.2'"))
    # bubbles going up on the right, a small starfish at the bottom right
    for x, y, r in [(101, 44, 1.6), (105, 34, 2.4), (100, 25, 1.3), (106, 16, 2), (102, 7, 1.1), (108, 2, 1.5)]:
        over.append(circ(x, y, r, '#dff4ff', " fill-opacity='.35' stroke='#ffffff' stroke-width='.45'"))
        over.append(circ(x - r * 0.35, y - r * 0.35, r * 0.25, '#ffffff'))
    over.append(starfish(*at(51, math.radians(150)), r=5.2, a=0.9, col='#ffb04a'))
    return d, under, over

def treasure_more():
    d = [rad('em', [(0, '#c8ffd8'), (0.5, '#2fbf6a'), (1, '#0a5a2a')], 0.7, 0.35, 0.3),
         rad('sa', [(0, '#d0e4ff'), (0.5, '#2f6ae6'), (1, '#0a2a7a')], 0.7, 0.35, 0.3),
         rad('am', [(0, '#f0d8ff'), (0.5, '#a04ad8'), (1, '#4a0e7a')], 0.7, 0.35, 0.3)]
    under = []
    # a heap of coins spilling out at the bottom, behind the ring
    for i, (x, y, r) in enumerate([(30, 104, 4.4), (38, 106, 4.6), (46, 104.5, 4.2), (34, 99, 4), (58, 106, 4.2), (26, 99, 3.8), (52, 101, 3.6), (42, 100, 3.8)]):
        under.append("<g transform='translate(%s) rotate(%s)'><ellipse rx='%s' ry='%s' fill='url(#cg)' stroke='#6a4408' stroke-width='.35'/>"
                     "<ellipse rx='%s' ry='%s' fill='none' stroke='#b8840e' stroke-width='.3'/></g>" % (P(x, y), f(-15 + 30 * h(i + 90)), f(r), f(r * 0.55), f(r * 0.68), f(r * 0.37)))
    over = []
    # gems among the coins
    for a, g, r in [(70, 'em', 3.4), (200, 'sa', 3.6), (295, 'am', 3.2), (118, 'sa', 2.4), (250, 'em', 2.6)]:
        x, y = at(47.5, math.radians(a))
        pts = [(x + r * math.sin(k * math.pi / 3), y - r * math.cos(k * math.pi / 3)) for k in range(6)]
        over.append("<path d='M%sZ' fill='url(#%s)' stroke='#1a1a2a' stroke-width='.4' stroke-linejoin='round'/>" % (' L'.join(P(*p) for p in pts), g))
        over.append("<path d='M%s L%s L%sZ' fill='#fff' opacity='.45'/>" % (P(*pts[5]), P(*pts[0]), P(x, y)))
    for a, r, s in [(0.45, 56, 2.4), (1.25, 57, 1.6), (3.6, 56, 2), (4.6, 58, 1.4), (5.6, 56.5, 2.2), (2.3, 57.5, 1.3)]:
        over.append(star4(*at(r, a), r=s))
    return d, under, over

def runes_more():
    d = [rad('mo', [(0, '#a8d86a'), (1, '#3a6a1a')], 0.7), lin('hm', [(0, '#eef2f5'), (0.5, '#a8b4bc'), (1, '#4e5a62')])]
    under = []
    # the amulet hanging under the stone: a cord and a hammer
    under.append("<path d='M42 98 Q50 103 50 106 M58 98 Q50 103 50 106' fill='none' stroke='#5a3a1a' stroke-width='.9' stroke-linecap='round'/>")
    under.append("<g transform='translate(50 106)' stroke='#2a3036' stroke-width='.5' stroke-linejoin='round'>"
                 "<rect x='-1.4' y='0' width='2.8' height='5.4' fill='#6a4a2a'/>"
                 "<path d='M-6.5 5 L6.5 5 L7.6 11.6 L-7.6 11.6Z' fill='url(#hm)'/>"
                 "<path d='M-4 8.2 L4 8.2' stroke='#9fe4ff' stroke-width='.9' stroke-linecap='round'/>"
                 "<circle cx='0' cy='0' r='1.3' fill='none' stroke='#8a96a0' stroke-width='.7'/></g>")
    over = []
    # cracks in the stones, moss in the joints, frost on the top
    for a, sg in [(0.55, 1), (2.1, -1), (3.9, 1), (5.2, -1)]:
        pts = [at(R_OUT - 0.3 - k * 1.7, a + sg * 0.03 * ((k % 2) * 2 - 1) + k * 0.012) for k in range(5)]
        over.append("<path d='M%s' fill='none' stroke='#262c30' stroke-width='.45' stroke-linejoin='round'/>" % ' L'.join(P(*p) for p in pts))
    for a, n in [(200, 6), (213, 4), (98, 5), (322, 4), (146, 3)]:
        for k in range(n):
            x, y = at(R_OUT + 0.4 - 1.3 * h(a + k), math.radians(a + (k - n / 2) * 1.6))
            over.append(circ(x, y, 0.9 + 0.8 * h(a * 3 + k), 'url(#mo)'))
    for k in range(9):
        a0, a1 = TAU * k / 9 + 0.06, TAU * (k + 1) / 9 - 0.06
        if math.cos((a0 + a1) / 2) < 0.15: continue
        over.append("<path d='M%s A%s %s 0 0 1 %s' fill='none' stroke='#ffffff' stroke-width='1.1' stroke-linecap='round' opacity='.75'/>"
                    % (P(*at(R_OUT + 0.3, a0)), f(R_OUT + 0.3), f(R_OUT + 0.3), P(*at(R_OUT + 0.3, a1))))
    # the knot carved in a round stone at the top, glowing
    over.append(circ(50, -0.5, 8.4, 'url(#st)', " stroke='#2e3438' stroke-width='.6'"))
    over.append(circ(50, -0.5, 6.8, 'none', " stroke='#3e464c' stroke-width='.4'"))
    for k in range(3):
        an = k * TAU / 3
        cx, cy = 50 + 1.9 * math.sin(an), -0.5 - 1.9 * math.cos(an)
        over.append(circ(cx, cy, 3, 'none', " stroke='#9fe4ff' stroke-width='1.6' opacity='.35'"))
        over.append(circ(cx, cy, 3, 'none', " stroke='#e8fbff' stroke-width='.6'"))
    return d, under, over

def paws_more():
    d = [lin('ic', [(0, '#ffffff'), (0.5, '#bfe6fb'), (1, '#6fb8e6')], 0, 1), lin('fs', [(0, '#e4f1fa'), (0.5, '#8ab4d4'), (1, '#4a7aa4')], 0, 1)]
    under = []
    # icicles hanging from the bottom
    for k, (a, L) in enumerate([(152, 5), (160, 9), (168, 6), (176, 11), (184, 7), (192, 10), (200, 5), (208, 7)]):
        an = math.radians(a)
        x, y = at(R_OUT - 0.6, an)
        under.append("<path d='M%s L%s L%sZ' fill='url(#ic)' stroke='#7fb4dc' stroke-width='.3'/>" % (P(x - 1.7, y - 0.4), P(x + 1.7, y - 0.4), P(x + 0.2 * (h(k) - 0.5), y + L)))
    over = []
    # a fish left on the snow at the bottom right
    over.append("<g transform='translate(%s) rotate(-30)' stroke='#2a4a6a' stroke-width='.45' stroke-linejoin='round'>" % P(*at(50, math.radians(128)))
                + "<path d='M-7 0 Q-2 -4.2 4.5 -1 L8.2 -3.6 L7.4 0 L8.2 3.6 L4.5 1 Q-2 4.2 -7 0Z' fill='url(#fs)'/>"
                + circ(-4.6, -0.6, 0.7, '#1e2a36') + "<path d='M-1.5 -2.2 Q0 0 -1.5 2.2' fill='none'/></g>")
    # the trail going off at the bottom left
    for k, (x, y, op) in enumerate([(9, 101, .8), (2, 107, .6), (-5, 111, .42), (-12, 116, .26)]):
        over.append("<g transform='translate(%s) rotate(%s)' fill='#4a6a86' opacity='%s'>" % (P(x, y), f(-130 + 14 * (k % 2)), f(op))
                    + "<ellipse cx='0' cy='.9' rx='1.6' ry='1.3'/>" + circ(-1.6, -1, .56, '#4a6a86') + circ(-0.55, -1.8, .56, '#4a6a86')
                    + circ(0.55, -1.8, .56, '#4a6a86') + circ(1.6, -1, .56, '#4a6a86') + "</g>")
    # snowflakes round it, glints on the snow
    for x, y, r in [(104, 18, 3.4), (96, -6, 2.2), (-6, 26, 2.6), (2, -4, 1.8), (108, 62, 2)]:
        over.append(flake(x, y, r))
    for a in (0.3, 1.0, 1.7, 2.6, 3.4, 4.3, 5.1, 5.8):
        over.append(star4(*at(R_OUT - 1.2, a), r=1.1, col='#ffffff'))
    return d, under, over

def stained_more():
    cols = ['#e8394a', '#f2a52a', '#f6d84a', '#3fbf6a', '#2fa8e6', '#5a5ae0', '#b04ad8', '#e85aa8']
    d = [lin('gl2', [(0, '#fff3b0'), (0.5, '#d8a630'), (1, '#8a5c0e')])]
    over = []
    lead = "stroke='#1e1e28' fill='none'"
    # the rose window at the top
    cx, cy, R = 50, -1.5, 9.5
    over.append(circ(cx, cy, R + 1.2, 'url(#gl2)', " stroke='#5a3a06' stroke-width='.5'"))
    over.append(circ(cx, cy, R, '#2fa8e6'))
    for k in range(8):
        a0, a1 = k * TAU / 8, (k + 1) * TAU / 8
        x0, y0 = cx + R * math.sin(a0), cy - R * math.cos(a0)
        x1, y1 = cx + R * math.sin(a1), cy - R * math.cos(a1)
        over.append("<path d='M%s L%s A%s %s 0 0 1 %sZ' fill='%s'/>" % (P(cx, cy), P(x0, y0), f(R), f(R), P(x1, y1), cols[k]))
        mx, my = cx + R * 0.62 * math.sin((a0 + a1) / 2), cy - R * 0.62 * math.cos((a0 + a1) / 2)
        over.append(circ(mx, my, 1.9, cols[(k + 3) % 8], " stroke='#1e1e28' stroke-width='.55'"))
        over.append("<path d='M%s L%s' stroke-width='.7' %s/>" % (P(cx, cy), P(x0, y0), lead))
    over.append(circ(cx, cy, 2.6, '#f6d84a', " stroke='#1e1e28' stroke-width='.7'"))
    over.append(circ(cx, cy, R, 'none', " stroke='#1e1e28' stroke-width='.9'"))
    over.append("<ellipse cx='%s' cy='%s' rx='3' ry='1.2' fill='#fff' opacity='.5' transform='rotate(-30 %s)'/>" % (f(cx - 4), f(cy - 4.5), P(cx - 4, cy - 4.5)))
    # quatrefoils at the sides
    for a in (90, 270):
        x, y = at(R_OUT + 0.5, math.radians(a))
        g = "<g transform='translate(%s)'>" % P(x, y)
        for k in range(4):
            an = k * math.pi / 2
            g += circ(2.6 * math.sin(an), -2.6 * math.cos(an), 2.7, cols[(k * 2 + (a // 90)) % 8], " stroke='#1e1e28' stroke-width='.7'")
        g += circ(0, 0, 2, '#f6d84a', " stroke='#1e1e28' stroke-width='.6'") + '</g>'
        over.append(g)
    # a gold fleur at the bottom
    over.append("<g transform='translate(50 101.5)' fill='url(#gl2)' stroke='#5a3a06' stroke-width='.45' stroke-linejoin='round'>"
                "<path d='M0 -2 Q3 3 0 9 Q-3 3 0 -2Z'/><path d='M-1 4 Q-6 1 -7 5 Q-6 8.5 -1.5 6.5Z'/><path d='M1 4 Q6 1 7 5 Q6 8.5 1.5 6.5Z'/>"
                "<rect x='-4' y='5' width='8' height='1.8' rx='.6'/></g>")
    for x, y, s in [(14, -6, 2.4), (88, -4, 1.8), (110, 30, 1.6), (-10, 70, 2)]:
        over.append(star4(x, y, s, '#fff6c8'))
    return d, [], over

def candy_more():
    d = [lin('hl', [(0, '#5ad07a'), (1, '#16702c')]), rad('mb', [(0, '#ffffff'), (1, '#e8e2e2')], 0.7),
         lin('jb', [(0, '#fff3b0'), (0.5, '#e2b13c'), (1, '#8a5c0e')])]
    over = []
    # holly by the bow
    for x, y, a in [(42, 3, -70), (58, 3, 70), (40, 6, -110), (60, 6, 110)]:
        over.append(holly(x, y, 10, a))
    for x, y in [(48.2, 5.6), (51.8, 5.6), (50, 7.8)]:
        over.append(circ(x, y, 1.7, '#d81a28', " stroke='#7a0a10' stroke-width='.35'"))
        over.append(circ(x - 0.5, y - 0.5, 0.45, '#fff'))
    # peppermints in their wrappers at the bottom left and right
    for a in (225, 135):
        x, y = at(50.5, math.radians(a))
        g = "<g transform='translate(%s) rotate(%s)'>" % (P(x, y), f(a))
        for s2 in (-1, 1):
            g += "<path d='M%s L%s L%sZ' fill='#e8f6ff' fill-opacity='.75' stroke='#9ac4dc' stroke-width='.35'/>" % (P(s2 * 5, 0), P(s2 * 10, -3.5), P(s2 * 10, 3.5))
        g += circ(0, 0, 6, 'url(#mb)', " stroke='#9a1a20' stroke-width='.45'")
        for k in range(8):
            a0, a1 = k * TAU / 8, k * TAU / 8 + TAU / 16
            if k % 2: continue
            g += "<path d='M0 0 L%s Q%s %s Z' fill='#e0242e'/>" % (P(6 * math.sin(a0), -6 * math.cos(a0)), P(7 * math.sin((a0 + a1) / 2 + 0.3), -7 * math.cos((a0 + a1) / 2 + 0.3)), P(6 * math.sin(a1 + 0.35), -6 * math.cos(a1 + 0.35)))
        g += circ(-2, -2.2, 1.4, '#fff', " opacity='.7'") + '</g>'
        over.append(g)
    # a jingle bell at the bottom on a red ribbon
    over.append("<path d='M46 98 Q50 101 54 98' fill='none' stroke='#c8141e' stroke-width='1.6' stroke-linecap='round'/>")
    over.append("<g transform='translate(50 104.5)' stroke='#6a4408' stroke-width='.45'>" + circ(0, 0, 4.6, 'url(#jb)')
                + "<path d='M-3.4 1 L3.4 1' stroke-width='.7'/>" + circ(0, 2.4, 0.9, '#3a2404') + circ(-1.6, -1.8, 1, '#fff', " stroke='none' opacity='.7'") + "</g>")
    for x, y, s in [(104, 30, 2), (-6, 40, 1.6), (100, 74, 1.4), (6, -2, 1.8), (96, 2, 1.5)]:
        over.append(star4(x, y, s))
    return d, [], over

def circuit_more():
    d = [lin('cp', [(0, '#4a4a54'), (1, '#16161c')]), lin('mt', [(0, '#f2f4f6'), (0.5, '#a8b0b8'), (1, '#5a646e')])]
    under = []
    over = []
    # the chip at the top, bigger than the ring, its core lit
    cx, cy = 50, -0.5
    over.append("<g transform='translate(%s)'>" % P(cx, cy)
                + ''.join("<rect x='%s' y='-9.4' width='1' height='18.8' fill='url(#mt)'/>" % f(-6.5 + 1.9 * j) for j in range(8))
                + ''.join("<rect x='-9.4' y='%s' width='18.8' height='1' fill='url(#mt)'/>" % f(-6.5 + 1.9 * j) for j in range(8))
                + "<rect x='-7.6' y='-7.6' width='15.2' height='15.2' rx='1.2' fill='url(#cp)' stroke='#000' stroke-width='.4'/>"
                + "<rect x='-4' y='-4' width='8' height='8' rx='.6' fill='#0c3a26' stroke='#3fff8a' stroke-width='.5'/>"
                + circ(0, 0, 3.2, '#3fff8a', " opacity='.3'") + circ(0, 0, 1.6, '#c8ffe0')
                + circ(-5.6, -5.6, .6, '#888') + "</g>")
    # capacitors and resistors on the board
    for a in (62, 250, 300):
        x, y = at(47, math.radians(a))
        over.append("<g transform='translate(%s) rotate(%s)'><rect x='-1.9' y='-3.2' width='3.8' height='6.4' rx='1.6' fill='#2a5ad8' stroke='#0a1a5a' stroke-width='.35'/>"
                    "<rect x='-1.9' y='-3.2' width='3.8' height='1.4' rx='.7' fill='#c8d4e4'/><path d='M-1 -1 L-1 2.4' stroke='#fff' stroke-width='.4' opacity='.6'/></g>" % (P(x, y), deg(math.radians(a))))
    for a in (100, 200, 330):
        x, y = at(47, math.radians(a))
        over.append("<g transform='translate(%s) rotate(%s)'><path d='M-4.4 0 L4.4 0' stroke='#c9c9c9' stroke-width='.5'/>"
                    "<rect x='-2.6' y='-1.1' width='5.2' height='2.2' rx='1' fill='#e8c89a' stroke='#6a4a1a' stroke-width='.3'/>"
                    "<path d='M-1.4 -1.1 L-1.4 1.1 M0 -1.1 L0 1.1 M1.2 -1.1 L1.2 1.1' stroke-width='.55' stroke='#c8141e'/></g>" % (P(x, y), deg(math.radians(a) + math.pi / 2)))
    # sparks of current off the ring
    for x, y, col in [(108, 40, '#3ad8ff'), (-8, 62, '#3fff8a'), (104, 82, '#3fff8a')]:
        bolt = 'M%s l-2.2 4.2 l2.4 -.6 l-1.6 4.4 l4 -5.6 l-2.5 .6 l1.7 -3Z' % P(x + 0.6, y - 4)
        over.append("<path d='%s' fill='%s' opacity='.35' stroke='%s' stroke-width='1.4' stroke-linejoin='round'/>" % (bolt, col, col))
        over.append("<path d='%s' fill='#ffffff' stroke='%s' stroke-width='.4' stroke-linejoin='round'/>" % (bolt, col))
    return d, under, over

def compass_more():
    d = []
    under = []
    over = []
    # rivets round the ring, numbers on the inner rim
    for k in range(16):
        a = TAU * (k + 0.5) / 16
        x, y = at(R_IN + 1.0, a)
        over.append(circ(x, y, 0.55, '#fff0b8', " stroke='#4a3008' stroke-width='.25'"))
    for k in range(1, 12):
        if k % 3 == 0: continue
        a = TAU * k / 12
        x, y = at(R_OUT - 4.6, a)
        over.append("<text x='%s' y='%s' font-family='Georgia,serif' font-size='2.3' fill='#3a2404' text-anchor='middle' dominant-baseline='central' transform='rotate(%s %s)'>%d</text>"
                    % (f(x), f(y), deg(a), P(x, y), k * 30))
    # a small compass rose standing out at the bottom right
    cx, cy = 92, 92
    over.append(circ(cx, cy, 8.6, 'url(#br)', " stroke='#4a3008' stroke-width='.5'"))
    over.append(circ(cx, cy, 7, '#f6ecd2', " stroke='#4a3008' stroke-width='.35'"))
    for k in range(8):
        an = k * math.pi / 4
        L = 6.4 if k % 2 == 0 else 4
        tip = (cx + L * math.sin(an), cy - L * math.cos(an))
        l = (cx + 1.4 * math.sin(an - math.pi / 2), cy - 1.4 * math.cos(an - math.pi / 2))
        r = (cx + 1.4 * math.sin(an + math.pi / 2), cy - 1.4 * math.cos(an + math.pi / 2))
        over.append("<path d='M%s L%s L%sZ' fill='%s'/>" % (P(cx, cy), P(*tip), P(*l), '#b0141c' if k == 0 else '#3a2404'))
        over.append("<path d='M%s L%s L%sZ' fill='%s'/>" % (P(cx, cy), P(*tip), P(*r), '#ff6a5a' if k == 0 else '#c9a46a'))
    over.append(circ(cx, cy, 1, '#e8c46a', " stroke='#3a2404' stroke-width='.3'"))
    return d, under, over

def gems_more():
    d = [rad('gc', [(0, '#ffffff'), (0.4, '#9fe4ff'), (1, '#1f6ab0')], 0.7, 0.4, 0.3)]
    under = []
    # a drop on a short chain at the bottom
    under.append(chainlinks(50, 99.5, 50, 107.5, 3, '#e6ebef', '#5a646e'))
    under.append("<path d='M50 107.5 Q56 114 50 120 Q44 114 50 107.5Z' fill='url(#gc)' stroke='#0e3a5a' stroke-width='.45' stroke-linejoin='round'/>")
    under.append("<path d='M50 109.5 Q53 113.5 50 117 Z' fill='#fff' opacity='.4'/>")
    over = []
    # filigree between the gems
    n = 16
    for i in range(n):
        a = TAU * i / n
        p0, p1 = at(48.6, a - 0.08), at(45.6, a + 0.08)
        m = at(47.1, a)
        over.append("<path d='M%s Q%s %s' fill='none' stroke='#4a545e' stroke-width='.45' stroke-linecap='round'/>" % (P(*p0), P(m[0] + 1.2 * math.cos(a), m[1] + 1.2 * math.sin(a)), P(*p1)))
        over.append(circ(*at(48.9, a - 0.09), r=0.45, fill='#f2f4f6'))
        over.append(circ(*at(45.3, a + 0.09), r=0.45, fill='#f2f4f6'))
    # the great stone at the top, in a crown of prongs and small pearls
    cx, cy = 50, -0.8
    for k in range(12):
        an = k * TAU / 12
        over.append(circ(cx + 8.4 * math.sin(an), cy - 8.4 * math.cos(an), 1.05, '#f6f8fa', " stroke='#6a747e' stroke-width='.25'"))
    over.append(circ(cx, cy, 7.4, '#6a747e'))
    pts = [(cx + 6.4 * math.sin(k * math.pi / 4 + math.pi / 8), cy - 6.4 * math.cos(k * math.pi / 4 + math.pi / 8)) for k in range(8)]
    over.append("<path d='M%sZ' fill='url(#gc)' stroke='#0e3a5a' stroke-width='.45' stroke-linejoin='round'/>" % ' L'.join(P(*p) for p in pts))
    inner = [(cx + 3.4 * math.sin(k * math.pi / 4 + math.pi / 8), cy - 3.4 * math.cos(k * math.pi / 4 + math.pi / 8)) for k in range(8)]
    over.append("<path d='M%sZ' fill='none' stroke='#e8fbff' stroke-width='.4' opacity='.85'/>" % ' L'.join(P(*p) for p in inner))
    for k in range(8):
        over.append("<path d='M%s L%s' stroke='#e8fbff' stroke-width='.3' opacity='.7'/>" % (P(*inner[k]), P(*pts[k])))
    over.append("<path d='M%s L%s L%sZ' fill='#fff' opacity='.5'/>" % (P(*pts[6]), P(*pts[7]), P(cx, cy)))
    over.append(star4(cx + 7, cy - 6, 3))
    return d, under, over

def more(fn, ex):
    def g():
        bg, extra, hero, d, o = fn()
        d2, under, over = ex()
        return bg, extra, hero, d + d2, under + o + over
    return g

FRAMES = [('rope', more(rope, rope_more)), ('pearl', more(pearl, pearl_more)), ('treasure', more(treasure, treasure_more)),
          ('runes', more(runes, runes_more)), ('paws', more(paws, paws_more)), ('stained', more(stained, stained_more)),
          ('candy', more(candy, candy_more)), ('circuit', more(circuit, circuit_more)), ('compass', more(compass, compass_more)),
          ('gems', more(gems, gems_more))]


# ------------------------------------------------------- the frames that move
# (the owner, 17 Dec 2026: "next 10 animate"): found only in chests, all
# Legendary (skins.js frameRar). Still everywhere, as the ANIME frames
# (::before); on the big card and as they come out of a chest three layers
# move (ui.js profileCard, giftLook: .pfx-a the entrance, .pfx-c and .pfx-b
# what keeps going). A layer's box is the frame's grown 45% each way
# (viewBox -45 -45 190 190), the same units. Only transform and opacity
# move, the loops small.

def heart(x, y, s, fill, stroke='none', sw=0.4):
    return ("<path d='M%s C%s %s %s C%s %s %s C%s %s %s C%s %s %sZ' fill='%s' stroke='%s' stroke-width='%s' stroke-linejoin='round'/>"
            % (P(x, y + 3.2 * s), P(x - 1.2 * s, y + 2 * s), P(x - 4 * s, y + 0.4 * s), P(x - 4 * s, y - 1.4 * s),
               P(x - 4 * s, y - 3.6 * s), P(x - 1 * s, y - 4 * s), P(x, y - 1.8 * s),
               P(x + 1 * s, y - 4 * s), P(x + 4 * s, y - 3.6 * s), P(x + 4 * s, y - 1.4 * s),
               P(x + 4 * s, y + 0.4 * s), P(x + 1.2 * s, y + 2 * s), P(x, y + 3.2 * s), fill, stroke, f(sw)))

def bolt(x, y, s, fill, edge):
    pts = [(0.6, -4.4), (-2.2, 0.4), (0, 0.2), (-1.4, 4.6), (2.6, -1), (0.4, -0.8), (2, -4.4)]
    d = 'M' + ' L'.join(P(x + px * s, y + py * s) for px, py in pts) + 'Z'
    return "<path d='%s' fill='%s' stroke='%s' stroke-width='%s' stroke-linejoin='round'/>" % (d, fill, edge, f(0.45 * s))

def koi(s, body, spot):
    """a koi along x, its head at +x, nose at 0"""
    return ("<path d='M0 0 Q-3 -3 -8 -2.2 Q-11 -1.2 -13 0 Q-11 1.2 -8 2.2 Q-3 3 0 0Z' fill='%s' stroke='#7a2a08' stroke-width='.35'/>" % body
            + "<path d='M-12.4 0 L-17 -3.6 Q-15.6 0 -17 3.6Z' fill='%s' stroke='#7a2a08' stroke-width='.3'/>" % body
            + "<path d='M-6 -2.4 L-8.6 -4.6 L-9 -2Z M-6 2.4 L-8.6 4.6 L-9 2Z' fill='%s' opacity='.8'/>" % body
            + "<ellipse cx='-5.5' cy='-.4' rx='2' ry='1.2' fill='%s'/><ellipse cx='-9.6' cy='.4' rx='1.4' ry='.9' fill='%s'/>" % (spot, spot)
            + circ(-1.6, -0.9, 0.45, '#1e1e1e'))

def gear_ring(r1, r2, n, fill, stroke):
    """a toothed ring, the teeth outward, from r1 to r2"""
    d = ''
    for k in range(n):
        a0 = TAU * k / n
        w = TAU / n
        pts = [at(r1, a0), at(r1, a0 + w * 0.18), at(r2, a0 + w * 0.3), at(r2, a0 + w * 0.7), at(r1, a0 + w * 0.82)]
        d += ('M' if k == 0 else ' L') + ' L'.join(P(*p) for p in pts)
    d += 'Z M50 %s A%s %s 0 1 0 50.01 %sZ' % (f(50 - (r1 - 3)), f(r1 - 3), f(r1 - 3), f(50 - (r1 - 3)))
    return "<path fill-rule='evenodd' d='%s' fill='%s' stroke='%s' stroke-width='.5' stroke-linejoin='round'/>" % (d, fill, stroke)

def northern():
    d = [lin('nn', [(0, '#0e1a3a'), (1, '#050a1e')]), band_light(),
         lin('ag', [(0, '#7dffc8'), (0.5, '#2fe08a'), (1, '#2fe08a')], 0, 1)]
    st = ["<path fill-rule='evenodd' d='%s' fill='url(#nn)' stroke='#02040e' stroke-width='.5'/>" % ring(R_OUT, R_IN)]
    for k in range(26):
        x, y = at(R_IN + 1 + 6 * h(k + 7), TAU * h(k * 3 + 1))
        st.append(circ(x, y, 0.3 + 0.35 * h(k + 50), '#ffffff', " opacity='%s'" % f(0.5 + 0.5 * h(k + 9))))
    # the green light low on the ring, the hills of snow at the bottom
    st.append("<path d='%s' fill='#2fe08a' opacity='.35'/>" % sector(R_OUT, R_IN + 3, math.radians(-70), math.radians(70)))
    st.append("<path d='%s' fill='#e8f4ff'/>" % sector(R_OUT, R_IN, math.radians(130), math.radians(230)))
    for a in (140, 165, 195, 220):
        x, y = at(R_OUT, math.radians(a))
        st.append("<ellipse cx='%s' cy='%s' rx='5' ry='2.6' fill='#ffffff' stroke='#b6d2e4' stroke-width='.3'/>" % (f(x), f(y)))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.6'/>" % ring(R_OUT, R_IN))
    def curtain(gid, r0, spread, k0, L0, n=46):
        """a curtain of light: thin rays fading outward (a radial gradient
        as their paint), their lengths in slow waves along it"""
        o = ''
        for k in range(n):
            t = k / (n - 1)
            a = math.radians(-spread + 2 * spread * t)
            L = L0 * (0.55 + 0.45 * math.sin(t * 7 + k0) ** 2) * (0.6 + 0.4 * math.sin(math.pi * t))
            x0, y0 = at(r0, a)
            x1, y1 = at(r0 + L, a + 0.05 * math.sin(t * 5 + k0))
            o += "<path d='M%s L%s' stroke='url(#%s)' stroke-width='%s' stroke-linecap='round'/>" % (P(x0, y0), P(x1, y1), gid, f(1.1 + 0.9 * h(k + k0 * 10)))
        return o
    def rg(gid, col):
        return ("<radialGradient id='%s' cx='50' cy='50' r='76' gradientUnits='userSpaceOnUse'><stop offset='.62' stop-color='%s' stop-opacity='.85'/>"
                "<stop offset='.8' stop-color='%s' stop-opacity='.4'/><stop offset='1' stop-color='%s' stop-opacity='0'/></radialGradient>" % (gid, col, col, col))
    BD = rg('ga', '#4dffa8') + rg('gb', '#b8ffe2')
    CD = rg('gc', '#b07aff') + rg('gd', '#ff7ad8')
    B = curtain('ga', 50.5, 85, 0, 20) + curtain('gb', 51, 55, 2, 14, 30)
    C = curtain('gc', 51, 75, 4, 17) + curtain('gd', 52, 40, 1, 12, 24)
    A = ''.join(star4(*at(56 + 14 * h(k), TAU * k / 12), r=1.6 + 1.6 * h(k + 3)) for k in range(12))
    return dict(bg='#0a1430', extra=' box-shadow:0 0 10px rgba(60,255,170,.5);', hero=('#16244e', '#060c22', '#ffffff', '#b8ffe0', '#1fae6a', 'rgba(255,255,255,.12)'),
                defs=d + [BD], still=st, rest=["<g opacity='.75'>" + B + '</g>'],
                a=('', A, 'pfxBloom .9s ease-out both'),
                c=(CD, C, 'pfxIn .8s .5s both, cfxSway 5.2s .5s ease-in-out infinite alternate-reverse'),
                b=(BD, B, 'pfxIn .8s .3s both, cfxSway 4s .3s ease-in-out infinite alternate'),
                enter='pfxPop .55s .15s cubic-bezier(.3,1.6,.5,1) both')

def blizzard():
    d = [lin('bz', [(0, '#ffffff'), (0.5, '#d4ecfa'), (1, '#8ec4e6')]), band_light()]
    st = ["<path fill-rule='evenodd' d='%s' fill='url(#bz)' stroke='#7fb4dc' stroke-width='.5'/>" % ring(R_OUT, R_IN),
          "<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.7'/>" % ring(R_OUT, R_IN)]
    for k in range(40):                    # the ice crust: shards round the outside
        a0 = TAU * k / 40
        L = 1.5 + 2.6 * h(k + 3)
        st.append("<path d='M%s L%s L%sZ' fill='#ffffff' stroke='#9ac8e6' stroke-width='.25'/>" % (P(*at(R_OUT - 0.5, a0)), P(*at(R_OUT + L, a0 + 0.04)), P(*at(R_OUT - 0.5, a0 + 0.1))))
    for k in range(8):
        st.append(flake(*at(47, TAU * (k + 0.5) / 8), r=2.2))
    B = ''.join(flake(*at(57 + 3 * (k % 2), TAU * k / 12), r=3.2 - 1.2 * (k % 2)) for k in range(12))
    C = ''.join(flake(*at(64 + 4 * h(k), TAU * (k + 0.5) / 9), r=1.8 + 0.8 * h(k + 4), col='#ffffff', edge='#a8d0ec') for k in range(9))
    A = ''.join(flake(*at(40 + 40 * h(k + 2), TAU * h(k * 5)), r=2 + 2 * h(k)) for k in range(14))
    return dict(bg='#b6dcf2', extra=' box-shadow:0 0 10px rgba(170,220,255,.7);', hero=('#ffffff', '#cfe8f8', '#16324a', '#3f6a8a', '#3f8fcf'),
                defs=d, still=st, rest=[B],
                a=('', A, 'pfxSwirl 1.3s ease-out both'),
                c=('', C, 'pfxIn .6s .6s both, cfxSpinR 22s .6s linear infinite'),
                b=('', B, 'pfxIn .6s .4s both, pfxSpin 14s .4s linear infinite'),
                enter='pfxPop .55s .2s cubic-bezier(.3,1.6,.5,1) both')

def koipond():
    d = [lin('wt', [(0, '#5fd0e0'), (1, '#1a7a9a')]), band_light(), lin('lp', [(0, '#7ad05a'), (1, '#2f7a2a')])]
    st = ["<path fill-rule='evenodd' d='%s' fill='url(#wt)' stroke='#0e4a5e' stroke-width='.5'/>" % ring(R_OUT, R_IN)]
    for k in range(10):
        a = TAU * (k + 0.3) / 10
        st.append("<path d='M%s A%s %s 0 0 1 %s' fill='none' stroke='#c8f4ff' stroke-width='.45' opacity='.7'/>" % (P(*at(47 + 1.8 * (k % 2), a)), f(47), f(47), P(*at(47 + 1.8 * (k % 2), a + 0.25))))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.6'/>" % ring(R_OUT, R_IN))
    for a, r in [(205, 6.2), (40, 4.6)]:     # lily pads, a flower on one
        x, y = at(50.5, math.radians(a))
        st.append("<path d='M%s A%s %s 0 1 1 %s L%sZ' fill='url(#lp)' stroke='#1e4a1a' stroke-width='.4'/>" % (P(x + r * 0.2, y - r * 0.98), f(r), f(r), P(x + r * 0.98, y - r * 0.2), P(x, y)))
    x, y = at(50.5, math.radians(205))
    for k in range(6):
        st.append(leaf(x, y, 5, 1.8, k * 60, '#ffd0e4', '#c25a8a', vein=False))
    st.append(circ(x, y, 1.3, '#ffd23f'))
    B = ''
    for k, (body, spot) in enumerate([('#ff7a2a', '#ffffff'), ('#ffffff', '#ff5a1a')]):
        a = math.radians(70 + 180 * k)
        x, y = at(47, a)
        B += "<g transform='translate(%s) rotate(%s) scale(1.45)'>%s</g>" % (P(x, y), deg(a), koi(1, body, spot))
    C = ''.join("<circle cx='50' cy='50' r='%s' fill='none' stroke='#dff8ff' stroke-width='.6' opacity='%s'/>" % (f(r), f(op)) for r, op in [(55, .7), (59, .45), (63, .25)])
    A = ''.join(circ(*at(54 + 10 * h(k), TAU * h(k * 7 + 1)), r=0.8 + 1.4 * h(k + 2), fill='#dff8ff', extra=" opacity='.9'") for k in range(18))
    return dict(bg='#1a7a9a', extra=' box-shadow:0 0 9px rgba(90,220,240,.55);', hero=('#e2fbff', '#8fdcea', '#0e3a4a', '#2a6a7a', '#ff7a2a'),
                defs=d, still=st, rest=[B],
                a=('', A, 'pfxBloom .8s ease-out both'),
                c=('', C, 'cfxRipple 2.6s .4s ease-out infinite'),
                b=('', B, 'pfxIn .5s .3s both, pfxSpin 10s .3s linear infinite'),
                enter='pfxPop .55s .15s cubic-bezier(.3,1.6,.5,1) both')

def firefly():
    d = [lin('fm', [(0, '#3a6a2a'), (1, '#142a10')]), band_light(), rad('ff', [(0, '#ffffd0'), (0.4, '#e8ff5a'), (1, '#e8ff5a00')], 0.5, 0.5, 0.5)]
    st = ["<path fill-rule='evenodd' d='%s' fill='url(#fm)' stroke='#0a1a06' stroke-width='.5'/>" % ring(R_OUT, R_IN)]
    for k in range(22):
        a = TAU * (k + 0.5 * h(k)) / 22
        x, y = at(R_OUT - 0.5, a)
        st.append(leaf(x, y, 5 + 3 * h(k + 1), 2, math.degrees(a) + (h(k + 5) - 0.5) * 60, '#4a8a2a' if k % 2 else '#2f6a1e', '#123a0a'))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.5'/>" % ring(R_OUT, R_IN))
    for k in range(5):                     # a few lit even when still
        x, y = at(55, TAU * (k + 0.2) / 5)
        st.append(circ(x, y, 1, '#f4ff8a'))
    def flies(seed, n):
        o = ''
        for k in range(n):
            x, y = at(54 + 14 * h(k + seed), TAU * h(k * 3 + seed))
            o += circ(x, y, 4.2, 'url(#ff)') + circ(x, y, 1.1, '#ffffe0')
        return o
    defs_l = rad('ff', [(0, '#ffffd0'), (0.4, '#e8ff5a'), (1, '#e8ff5a00')], 0.5, 0.5, 0.5)
    return dict(bg='#1e3a14', extra=' box-shadow:0 0 9px rgba(220,255,90,.45);', hero=('#1e3a1a', '#0a1608', '#f4ffe0', '#d8f28a', '#7aa02a', 'rgba(255,255,255,.1)'),
                defs=d, still=st, rest=[flies(200, 9)],
                a=(defs_l, flies(300, 16), 'pfxFlash .9s ease-out both'),
                c=(defs_l, flies(100, 9), 'cfxBlink 2.4s 1.2s ease-in-out infinite'),
                b=(defs_l, flies(200, 9), 'cfxBlink 2.4s .4s ease-in-out infinite'),
                enter='pfxPop .55s .2s cubic-bezier(.3,1.6,.5,1) both')

def clockwork():
    d = [lin('cb', [(0, '#fff0b8'), (0.35, '#d8a64a'), (0.6, '#a8761e'), (0.75, '#e8c46a'), (1, '#7a5010')]), band_light()]
    st = ["<path fill-rule='evenodd' d='%s' fill='#f6ecd2' stroke='#4a3008' stroke-width='.5'/>" % ring(R_OUT, R_IN),
          "<path fill-rule='evenodd' d='%s' fill='url(#cb)'/>" % ring(R_OUT, R_OUT - 2.2),
          "<path fill-rule='evenodd' d='%s' fill='url(#cb)'/>" % ring(R_IN + 1.6, R_IN)]
    nums = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
    for k in range(12):
        a = TAU * k / 12
        x, y = at(47, a)
        st.append("<text x='%s' y='%s' font-family='Georgia,serif' font-weight='bold' font-size='%s' fill='#3a2404' text-anchor='middle' dominant-baseline='central' transform='rotate(%s %s)'>%s</text>"
                  % (f(x), f(y), '3' if len(nums[k]) < 3 else '2.4', deg(a), P(x, y), nums[k]))
    for k in range(60):
        if k % 5 == 0: continue
        a = TAU * k / 60
        st.append("<path d='M%s L%s' stroke='#3a2404' stroke-width='.25'/>" % (P(*at(R_IN + 2, a)), P(*at(R_IN + 2.9, a))))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.5'/>" % ring(R_OUT, R_IN))
    gd = lin('cg2', [(0, '#e8c46a'), (1, '#7a5010')])
    C = gear_ring(53, 57.5, 36, 'url(#cg2)', '#3a2404')
    B = ("<path d='M50 -5.5 L52.4 -.6 L47.6 -.6Z' fill='#b0141c' stroke='#5a0a0e' stroke-width='.4' stroke-linejoin='round'/>"
         + circ(50, -6.8, 1.6, '#e8c46a', " stroke='#3a2404' stroke-width='.4'"))
    A = ''.join(star4(*at(58 + 8 * h(k), TAU * k / 10), r=1.6 + 1.2 * h(k), col='#fff3c0') for k in range(10))
    return dict(bg='#b8822a', extra='', hero=('#f6ecd2', '#d2b27a', '#3a2404', '#6a4a14', '#7a5218'),
                defs=d + [gd], still=st, rest=[C, B],
                a=('', A, 'pfxBloom .8s ease-out both'),
                c=(gd, C, 'pfxIn .6s .3s both, pfxSpin 30s .3s linear infinite'),
                b=('', B, 'pfxIn .4s .5s both, cfxTick 12s .5s steps(60) infinite'),
                enter='pfxPop .55s .1s cubic-bezier(.3,1.6,.5,1) both')

def bubbles():
    d = [lin('dw', [(0, '#3fa8e6'), (1, '#0e3a7a')]), band_light(), lin('sw', [(0, '#5ad07a'), (1, '#1e6a2a')], 0, 1)]
    st = ["<path fill-rule='evenodd' d='%s' fill='url(#dw)' stroke='#081e44' stroke-width='.5'/>" % ring(R_OUT, R_IN),
          "<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.6'/>" % ring(R_OUT, R_IN)]
    for k, a in enumerate([150, 162, 176, 190, 204, 216]):   # weed at the bottom
        x, y = at(R_IN + 1, math.radians(a))
        L = 9 + 6 * h(k)
        st.append("<path d='M%s q%s %s %s %s q%s %s %s %s' fill='none' stroke='url(#sw)' stroke-width='1.8' stroke-linecap='round'/>"
                  % (P(x, y), f(-2), f(L * 0.3), f(0), f(L * 0.55), f(2), f(L * 0.25), f(0), f(L * 0.45)))
    for k in range(10):
        x, y = at(47 + 2 * h(k), TAU * (k + 0.5) / 10)
        st.append(circ(x, y, 0.9 + 0.7 * h(k + 3), '#dff4ff', " fill-opacity='.4' stroke='#ffffff' stroke-width='.3'"))
    def bub(seed):
        o = ''
        for k in range(14):
            side = -1 if k % 2 else 1
            x = 50 + side * (54 + 10 * h(k + seed))
            y = 10 + 80 * h(k * 3 + seed)
            r = 1 + 2.2 * h(k + seed * 2)
            o += circ(x, y, r, '#dff4ff', " fill-opacity='.3' stroke='#ffffff' stroke-width='.45'") + circ(x - r * 0.35, y - r * 0.35, r * 0.28, '#ffffff')
        return o
    A = ''.join(circ(*at(52 + 16 * h(k), TAU * h(k * 5 + 2)), r=1 + 2 * h(k), fill='#dff4ff', extra=" fill-opacity='.5' stroke='#fff' stroke-width='.4'") for k in range(16))
    return dict(bg='#1a5aa0', extra=' box-shadow:0 0 9px rgba(90,180,255,.5);', hero=('#e2f4ff', '#8ac8f0', '#0e2a4a', '#2a5a8a', '#1f6fb8'),
                defs=d, still=st, rest=[bub(10)],
                a=('', A, 'pfxBloom .8s ease-out both'),
                c=('', bub(40), 'cfxRise 3.4s 1.7s linear infinite'),
                b=('', bub(10), 'cfxRise 3.4s .2s linear infinite'),
                enter='pfxPop .55s .15s cubic-bezier(.3,1.6,.5,1) both')

def storm():
    d = [lin('sc', [(0, '#8a96a8'), (1, '#3a4252')]), band_light()]
    st = ["<path fill-rule='evenodd' d='%s' fill='#4a5262' stroke='#1e2430' stroke-width='.5'/>" % ring(R_OUT, R_IN)]
    for k in range(30):                    # the clouds: puffs round the ring
        a = TAU * (k + 0.3 * h(k)) / 30
        x, y = at(R_OUT - 1 + 2 * h(k + 4), a)
        st.append(circ(x, y, 3.2 + 2 * h(k + 9), 'url(#sc)', " stroke='#2a303c' stroke-width='.3'"))
    for k in range(30):
        a = TAU * (k + 0.5) / 30
        x, y = at(R_OUT - 0.4, a)
        st.append(circ(x - 0.8, y - 0.9, 1.4 + 0.8 * h(k), '#b4bcc8', " opacity='.7'"))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.4'/>" % ring(R_OUT, R_IN))
    B = (bolt(*at(62, math.radians(35)), s=2.2, fill='#fff9c0', edge='#ffd23f') + bolt(*at(64, math.radians(220)), s=1.8, fill='#fff9c0', edge='#ffd23f')
         + bolt(*at(61, math.radians(300)), s=1.4, fill='#ffffff', edge='#9fe4ff'))
    rain = ''
    for k in range(26):
        x, y = at(55 + 14 * h(k + 3), TAU * h(k * 7 + 2))
        rain += "<path d='M%s l-1 3.4' stroke='#bfe6ff' stroke-width='.55' stroke-linecap='round' opacity='.8'/>" % P(x, y)
    A = "<circle cx='50' cy='50' r='62' fill='#ffffff' opacity='.55'/>"
    return dict(bg='#4a5262', extra=' box-shadow:0 0 9px rgba(160,190,255,.45);', hero=('#3a4252', '#141a24', '#ffffff', '#d4dcec', '#e8b020', 'rgba(255,255,255,.12)'),
                defs=d, still=st, rest=[bolt(*at(62, math.radians(35)), s=2.2, fill='#fff9c0', edge='#ffd23f')],
                a=('', A, 'pfxFlash .5s ease-out both'),
                c=('', rain, 'cfxRain .7s linear infinite'),
                b=('', B, 'cfxStorm 3.4s .4s linear infinite'),
                enter='pfxPop .45s .1s ease-out both')

def comet():
    d = [lin('cn', [(0, '#1a1f5a'), (1, '#070a26')]), band_light()]
    st = ["<path fill-rule='evenodd' d='%s' fill='url(#cn)' stroke='#03051a' stroke-width='.5'/>" % ring(R_OUT, R_IN)]
    for k in range(30):
        x, y = at(R_IN + 1 + 6 * h(k + 2), TAU * h(k * 5 + 3))
        st.append(circ(x, y, 0.3 + 0.4 * h(k + 7), '#ffffff' if k % 4 else '#ffe08a', " opacity='%s'" % f(0.5 + 0.5 * h(k))))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.6'/>" % ring(R_OUT, R_IN))
    st.append(circ(*at(54, math.radians(130)), r=3.2, fill='#d2552a', extra=" stroke='#7a2a10' stroke-width='.4'"))
    st.append("<ellipse cx='%s' cy='%s' rx='5.6' ry='1.3' fill='none' stroke='#ffd8a8' stroke-width='.6' transform='rotate(-20 %s)'/>" % (f(at(54, math.radians(130))[0]), f(at(54, math.radians(130))[1]), P(*at(54, math.radians(130)))))
    tail = ''
    for k in range(16):                    # the tail: a fading arc behind the head (the head at the top, going clockwise)
        a0, a1 = -0.06 * (k + 1), -0.06 * k
        tail += "<path d='M%s A%s %s 0 0 1 %s' fill='none' stroke='%s' stroke-width='%s' stroke-linecap='round' opacity='%s'/>" % (
            P(*at(56, a0)), f(56), f(56), P(*at(56, a1)), '#bfe6ff' if k > 4 else '#ffffff', f(3.4 - 0.18 * k), f(max(0.05, 0.9 - 0.055 * k)))
    tail += circ(*at(56, 0.01), r=3.4, fill='#ffffff', extra=" stroke='#bfe6ff' stroke-width='1.2'") + star4(*at(56, 0.01), r=6)
    C = ''.join(star4(*at(60 + 12 * h(k), TAU * h(k * 3 + 9)), r=1.2 + 1.4 * h(k + 2)) for k in range(10))
    A = "<circle cx='50' cy='50' r='60' fill='none' stroke='#ffffff' stroke-width='3' opacity='.8'/>"
    return dict(bg='#0e1238', extra=' box-shadow:0 0 9px rgba(150,190,255,.5);', hero=('#1e2460', '#070a26', '#ffffff', '#c9d4ff', '#2f7bff', 'rgba(255,255,255,.12)'),
                defs=d, still=st, rest=[tail],
                a=('', A, 'pfxFlash .7s ease-out both'),
                c=('', C, 'cfxBlink 3s .8s ease-in-out infinite'),
                b=('', tail, 'pfxIn .4s .3s both, pfxSpin 4s .3s linear infinite'),
                enter='pfxPop .55s .1s cubic-bezier(.3,1.6,.5,1) both')

def heartbeat():
    d = [lin('hp', [(0, '#ffb0c8'), (1, '#e8306a')]), band_light(), lin('hr', [(0, '#ff6a8a'), (1, '#b8103a')])]
    st = ["<path fill-rule='evenodd' d='%s' fill='url(#hp)' stroke='#8a0a2a' stroke-width='.5'/>" % ring(R_OUT, R_IN),
          "<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.6'/>" % ring(R_OUT, R_IN)]
    for k in range(14):
        x, y = at(47, TAU * (k + 0.5) / 14)
        st.append(heart(x, y, 0.62, '#ffffff' if k % 2 else '#ffd0dc', '#b8103a', 0.3))
    st.append(heart(50, -0.5, 2.1, 'url(#hr)', '#7a0a20', 0.5))
    st.append("<ellipse cx='47.4' cy='-3' rx='1.6' ry='1' fill='#fff' opacity='.6' transform='rotate(-30 47.4 -3)'/>")
    B = heart(50, -0.5, 2.1, 'url(#hr2)', '#7a0a20', 0.5) + "<circle cx='50' cy='50' r='52' fill='none' stroke='#ff7aa0' stroke-width='1.4' opacity='.6'/>"
    bd = lin('hr2', [(0, '#ff6a8a'), (1, '#b8103a')])
    C = ''
    for k in range(10):
        x = 50 + (h(k + 1) - 0.5) * 120
        y = 20 + 80 * h(k * 3 + 2)
        if abs(x - 50) < 54 and abs(y - 50) < 54 and math.hypot(x - 50, y - 50) < 54: x = 50 + math.copysign(58, x - 50)
        C += heart(x, y, 0.6 + 0.5 * h(k + 4), '#ff7aa0' if k % 2 else '#ffffff', '#b8103a', 0.3)
    A = ''.join(heart(*at(58 + 10 * h(k), TAU * k / 12), s=0.7 + 0.5 * h(k + 2), fill='#ff4a7a', stroke='#ffffff', sw=0.3) for k in range(12))
    return dict(bg='#ff8aa8', extra=' box-shadow:0 0 10px rgba(255,90,140,.55);', hero=('#fff0f4', '#ffc4d4', '#5a0a20', '#a02a4a', '#e0306a'),
                defs=d, still=st, rest=[C],
                a=('', A, 'pfxBurst .9s ease-out both'),
                c=('', C, 'cfxRise 3s .9s ease-in-out infinite'),
                b=(bd, B, 'pfxIn .3s .4s both, cfxBeat 1.2s .4s ease-in-out infinite'),
                enter='pfxPop .55s .2s cubic-bezier(.3,1.6,.5,1) both')

def prism():
    cols = ['#ff4a5a', '#ff9a2a', '#ffe03a', '#4ad86a', '#2fb0ff', '#5a6aff', '#c25aff']
    d = [lin('pg', [(0, '#ffffff'), (0.5, '#dcefff'), (1, '#a8c8f0')]), band_light()]
    st = ["<path fill-rule='evenodd' d='%s' fill='url(#pg)' stroke='#6a8ab0' stroke-width='.5'/>" % ring(R_OUT, R_IN)]
    for k in range(28):                    # facets
        a0, a1 = TAU * k / 28, TAU * (k + 1) / 28
        st.append("<path d='M%s L%s L%sZ' fill='%s' opacity='.35'/>" % (P(*at(R_OUT, a0)), P(*at(R_IN, (a0 + a1) / 2)), P(*at(R_OUT, a1)), cols[k % 7]))
        st.append("<path d='M%s L%s' stroke='#ffffff' stroke-width='.35' opacity='.8'/>" % (P(*at(R_OUT, a0)), P(*at(R_IN, a0))))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.5'/>" % ring(R_OUT, R_IN))
    B = ''
    n = 42
    for k in range(n):
        a0, a1 = TAU * k / n, TAU * (k + 1) / n + 0.01
        B += "<path d='%s' fill='%s' opacity='.55'/>" % (sector(R_OUT + 3.2, R_OUT + 0.6, a0, a1), cols[int(k * 7 / n)])
    C = ''.join(star4(*at(R_OUT + 1.9, TAU * k / 6), r=3.2) for k in range(6))
    A = "<circle cx='50' cy='50' r='60' fill='#ffffff' opacity='.7'/>"
    return dict(bg='#cfe4f8', extra=' box-shadow:0 0 10px rgba(200,170,255,.6);', hero=('#ffffff', '#e2e8ff', '#24204a', '#5a4a9a', '#7a5ce0'),
                defs=d, still=st, rest=[B],
                a=('', A, 'pfxFlash .6s ease-out both'),
                c=('', C, 'pfxIn .5s .5s both, cfxSpinR 9s .5s linear infinite'),
                b=('', B, 'pfxIn .5s .3s both, pfxSpin 6s .3s linear infinite'),
                enter='pfxPop .55s .15s cubic-bezier(.3,1.6,.5,1) both')

ANIM = [('northern', northern), ('blizzard', blizzard), ('koipond', koipond), ('firefly', firefly), ('clockwork', clockwork),
        ('deepsea', bubbles), ('storm', storm), ('comet', comet), ('heartbeat', heartbeat), ('prism', prism)]

ANIM_KEYS = """@keyframes cfxSway{ 0%{ opacity:.7; transform:rotate(-5deg); } 100%{ opacity:1; transform:rotate(5deg); } }
@keyframes cfxSpinR{ from{ transform:rotate(0); } to{ transform:rotate(-360deg); } }
@keyframes cfxRipple{ 0%{ opacity:.9; transform:scale(.96); } 100%{ opacity:0; transform:scale(1.1); } }
@keyframes cfxBlink{ 0%, 100%{ opacity:0; } 45%, 55%{ opacity:1; } }
@keyframes cfxRise{ 0%{ opacity:0; transform:translateY(5%); } 20%{ opacity:1; } 80%{ opacity:1; } 100%{ opacity:0; transform:translateY(-5%); } }
@keyframes cfxStorm{ 0%, 100%{ opacity:0; } 3%{ opacity:1; } 6%{ opacity:.1; } 9%{ opacity:1; } 15%{ opacity:0; } 60%{ opacity:0; } 62%{ opacity:.9; } 66%{ opacity:0; } }
@keyframes cfxRain{ 0%{ opacity:.9; transform:translateY(-2.5%); } 100%{ opacity:.9; transform:translateY(2.5%); } }
@keyframes cfxBeat{ 0%, 45%, 100%{ transform:scale(1); } 12%{ transform:scale(1.06); } 28%{ transform:scale(1.03); } }
@keyframes cfxTick{ from{ transform:rotate(0); } to{ transform:rotate(360deg); } }"""

def lsvg(defs, body):
    return ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='-45 -45 190 190'>%s%s</svg>"
            % ('<defs>%s</defs>' % defs if defs else '', body))

def anim_css():
    out = ['/* the chest frames that move (17 Dec 2026): still everywhere, on the big card and out of a chest three layers move */']
    for k, fn in ANIM:
        F = fn()
        def pic(extra):
            return ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='-20 -20 140 140'><defs>%s%s</defs><g filter='url(#s)'>%s</g></svg>"
                    % (SHADOW, ''.join(F['defs']), ''.join(F['still'] + extra)))
        # still, with what moves shown at rest; moving (.pfx-on), without it: the layers bring it
        out.append('.pf-%s{ background:%s; position:relative;%s }' % (k, F['bg'], F['extra']))
        out.append(".pf-%s::before{ content:''; position:absolute; inset:-20%%; z-index:1; pointer-events:none; background:%s 0 0 / 100%% 100%% no-repeat; }" % (k, url(pic(F['rest']))))
        out.append('.pf-%s.pfx-on::before{ background-image:%s; }' % (k, url(pic([]))))
        for L in ('a', 'c', 'b'):
            dfs, body, an = F[L]
            out.append('.pf-%s > .pfx-%s{ background-image:%s; animation:%s; }' % (k, L, url(lsvg(dfs, body)), an))
        out.append('.pf-%s.pfx-on::before{ animation:%s; }' % (k, F['enter']))
    ids = [k for k, _ in ANIM]
    out.append(', '.join('.pcard-av.pf-' + k for k in ids) + '{ margin:10px; }')
    out.append(', '.join('.pcard.hero .pcard-av.pf-' + k for k in ids) + '{ margin:14px; }')
    for k, fn in ANIM:
        hero = fn()['hero']
        v = '--hc1:%s; --hc2:%s; --hink:%s; --hsoft:%s; --hrib:%s;' % hero[:5]
        if len(hero) > 5: v += ' --hpill:%s;' % hero[5]
        out.append('.pcard.hero.hero-%s{ %s }' % (k, v))
    out.append(ANIM_KEYS)
    return '\n'.join(out)


def svg(fn):
    bg, extra, hero, defs, body = fn()
    return ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='-20 -20 140 140'><defs>%s%s</defs><g filter='url(#s)'>%s</g></svg>"
            % (SHADOW, ''.join(defs), ''.join(body)))

def url(s):
    return 'url("data:image/svg+xml,' + quote(s, safe=" =:/'.,-()") + '")'

def css():
    out = ['/* the frames found only in chests (17 Dec 2026, SYSTEMS 258): made by tools/chestframes.py; run it again, do not edit here */']
    ids = [k for k, _ in FRAMES]
    for k, fn in FRAMES:
        bg, extra, hero, defs, body = fn()
        out.append('.pf-%s{ background:%s; position:relative;%s }' % (k, bg, extra))
        out.append(".pf-%s::before{ content:''; position:absolute; inset:-20%%; z-index:1; pointer-events:none; background:%s 0 0 / 100%% 100%% no-repeat; }" % (k, url(svg(fn))))
    # what hangs under the ring (the hammer, the drop, the bell) needs
    # room below it, as the icicles do
    out.append(', '.join('.pcard-av.pf-' + k for k in ids) + '{ margin:10px 10px 16px; }')
    out.append(', '.join('.pcard.hero .pcard-av.pf-' + k for k in ids) + '{ margin:14px 14px 22px; }')
    for k, fn in FRAMES:
        hero = fn()[2]
        v = '--hc1:%s; --hc2:%s; --hink:%s; --hsoft:%s; --hrib:%s;' % hero[:5]
        if len(hero) > 5: v += ' --hpill:%s;' % hero[5]
        out.append('.pcard.hero.hero-%s{ %s }' % (k, v))
    out.append(anim_css())
    out.append('/* chest frames end */')
    return '\n'.join(out)


# ------------------------------------------------ thirty more (17 Dec 2026)
# (the owner: "20 rame din 50, fa-le restul"): twenty still, Epic, and ten
# that move, Legendary; each a style of its own (an igloo, knitting,
# bamboo, a honeycomb, sushi, a mosaic, Celtic knots, origami, chess,
# music, toadstools, lace, Egypt, an anchor's chain, butterflies, art
# deco, a hockey rink, gingerbread, a castle, the moon's phases;
# fireworks, a snow globe, a carousel, a disco ball, marching penguins,
# candles, radar, jellyfish, balloons, lava), never a colour of another.

XL = " xmlns:xlink='http://www.w3.org/1999/xlink'"

def use(id, x, y, a=0):
    return "<use xlink:href='#%s' transform='translate(%s) rotate(%s)'/>" % (id, P(x, y), f(a))

def base(fill, stroke='none', sw=0.5):
    return "<path fill-rule='evenodd' d='%s' fill='%s' stroke='%s' stroke-width='%s'/>" % (ring(R_OUT, R_IN), fill, stroke, f(sw))

def shade(op=0.7):
    return "<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='%s'/>" % (ring(R_OUT, R_IN), f(op))

def g(x, y, a=0, s=1):
    return "<g transform='translate(%s) rotate(%s) scale(%s)'>" % (P(x, y), f(a), f(s))

def arc(r, a0, a1, stroke, sw, extra=''):
    big = 1 if a1 - a0 > math.pi else 0
    return "<path d='M%s A%s %s 0 %d 1 %s' fill='none' stroke='%s' stroke-width='%s'%s/>" % (P(*at(r, a0)), f(r), f(r), big, P(*at(r, a1)), stroke, f(sw), extra)

def quad(r1, r2, a, w1, w2=None):
    """a little block across the band at angle a, w1 wide (in units) at r1, w2 at r2"""
    w2 = w1 if w2 is None else w2
    return [at(r1, a - w1 / 2 / r1), at(r1, a + w1 / 2 / r1), at(r2, a + w2 / 2 / r2), at(r2, a - w2 / 2 / r2)]

def pathp(pts, close=True):
    return 'M' + ' L'.join(P(*p) for p in pts) + ('Z' if close else '')

def hexa(x, y, r, a=0):
    return pathp([(x + r * math.cos(a + k * math.pi / 3), y + r * math.sin(a + k * math.pi / 3)) for k in range(6)])

def flake_bits(n, seed, r0, r1, size=(1.4, 2.6)):
    return ''.join(flake(*at(r0 + (r1 - r0) * h(k + seed), TAU * h(k * 7 + seed)), r=size[0] + (size[1] - size[0]) * h(k + seed + 3)) for k in range(n))


def igloo():
    """Snow bricks laid round like an igloo's, its door at the bottom, a flag on top"""
    d = [lin('ib', [(0, '#ffffff'), (0.6, '#e6f2fa'), (1, '#b4d2e8')]), band_light()]
    o = [base('#8fb4cc', '#6a90ae')]
    for r1, r2, n, off in [(R_IN, 47.0, 16, 0.0), (47.0, R_OUT, 18, 0.5)]:
        for i in range(n):
            a0 = TAU * (i + off) / n + 0.014
            a1 = TAU * (i + 1 + off) / n - 0.014
            o.append("<path d='%s' fill='url(#ib)' stroke='#8fb4cc' stroke-width='.3'/>" % sector(r2 - 0.2, r1 + 0.2, a0, a1))
            o.append(arc(r2 - 0.65, a0 + 0.03, a1 - 0.03, '#ffffff', 0.45, " stroke-linecap='round' opacity='.95'"))
            if h(i + 30 * off) > 0.6:   # a crack or a chip in one
                x, y = at((r1 + r2) / 2, (a0 + a1) / 2)
                o.append("<path d='M%s L%s L%s' fill='none' stroke='#9cbcd4' stroke-width='.3'/>" % (P(x - 1, y - 0.4), P(x, y + 0.3), P(x + 0.9, y - 0.2)))
    o.append(shade(0.4))
    # the door: a tunnel of bricks, dark inside
    o.append("<ellipse cx='50' cy='106' rx='17' ry='2.8' fill='#ffffff' stroke='#b6d2e4' stroke-width='.3'/>")
    o.append("<path d='M37.5 106 L37.5 99 Q37.5 90.5 50 90.5 Q62.5 90.5 62.5 99 L62.5 106Z' fill='url(#ib)' stroke='#7fa6c4' stroke-width='.5'/>")
    o.append("<path d='M43 106 L43 100.6 Q43 95.2 50 95.2 Q57 95.2 57 100.6 L57 106Z' fill='#1e3a56' stroke='#0e2238' stroke-width='.4'/>")
    o.append("<path d='M44.6 106 L44.6 101.2 Q44.6 97 50 97 Q55.4 97 55.4 101.2 L55.4 106' fill='none' stroke='#2f5274' stroke-width='.4'/>")
    o.append("<path d='M37.5 101.4 L43 101.4 M57 101.4 L62.5 101.4 M40 96 L43.6 97.4 M60 96 L56.4 97.4 M50 90.6 L50 95.2 M40.2 101.4 L40.2 106 M59.8 101.4 L59.8 106' stroke='#9cbcd4' stroke-width='.35'/>")
    # the flag on a heap of snow on top
    o.append("<path d='M50 1 L50 -13' stroke='#5a4a3a' stroke-width='.8' stroke-linecap='round'/>")
    o.append("<path d='M50.3 -13 Q55 -12.4 58.6 -10.6 Q54.6 -9.6 50.3 -8.4Z' fill='#e8404a' stroke='#8a1420' stroke-width='.35'/>")
    o.append("<ellipse cx='50' cy='0.2' rx='7' ry='2.4' fill='#ffffff' stroke='#b6d2e4' stroke-width='.3'/>")
    o.append(flake(8, 6, 2.2) + flake(93, 14, 1.8) + flake(97, 70, 1.4) + flake(4, 80, 1.6))
    return ('#a8c8de', ' box-shadow:0 0 8px rgba(180,220,255,.6);', ('#f4faff', '#cfe4f2', '#16324a', '#4a6f8c', '#5f97c4'), d, o)


def knit():
    """A knitted scarf's wool, red and white stitches, a pom-pom on top"""
    def stitch(id, col, dk):
        return "<g id='%s'>" % id + ''.join("<ellipse cx='%d' rx='1.15' ry='1.55' transform='rotate(%d %d 0)' fill='%s' stroke='%s' stroke-width='.22'/>" % (s, 30 * s, s, col, dk) for s in (-1, 1)) + '</g>'
    d = [band_light(), rad('pp', [(0, '#ffffff'), (0.7, '#f2eaec'), (1, '#cdbcc2')], 0.62, 0.4, 0.35),
         stitch('kr', '#d8323e', '#86121c'), stitch('kw', '#f8f2ea', '#b8aca4')]
    o = [base('#7a121c', '#4a060e'), '<g%s>' % XL]
    for ri, r in enumerate([44.8, 47.0, 49.2]):
        n = int(TAU * r / 4.4)
        for i in range(n):
            a = TAU * (i + 0.5 * ri) / n
            o.append(use('kw' if ri == 1 and i % 5 else 'kr', *at(r, a), a=math.degrees(a)))
    o.append('</g>')
    o.append(shade(0.45))
    # the pom-pom, fluffy, on a little band of ribbing
    o.append("<path d='M44 3 L56 3 L55 -1 L45 -1Z' fill='#d8323e' stroke='#86121c' stroke-width='.35'/>")
    o.append("<path d='M46 3 L46 -1 M48 3 L48 -1 M50 3 L50 -1 M52 3 L52 -1 M54 3 L54 -1' stroke='#86121c' stroke-width='.35'/>")
    o.append(circ(50, -7, 7.2, 'url(#pp)', " stroke='#b8a8ae' stroke-width='.3'"))
    for k in range(46):
        a = TAU * k / 46 + 0.3 * h(k)
        r0, L = 4.6 + 2 * h(k + 5), 1.6 + 1.4 * h(k + 9)
        x0, y0 = 50 + r0 * math.sin(a), -7 - r0 * math.cos(a)
        o.append("<path d='M%s L%s' stroke='%s' stroke-width='.45' stroke-linecap='round'/>" % (P(x0, y0), P(x0 + L * math.sin(a + 0.3), y0 - L * math.cos(a + 0.3)), '#ffffff' if k % 3 else '#d4c4ca'))
    return ('#a8202c', ' box-shadow:0 0 8px rgba(255,120,120,.45);', ('#fff4f2', '#f2c8c8', '#4a0a12', '#8a3a40', '#c8303a'), d, o)


def bamboo():
    """Bamboo canes, their knots and their streaks, tied with twine, leaves"""
    d = ["<radialGradient id='bb' cx='50' cy='50' r='%s' gradientUnits='userSpaceOnUse'><stop offset='%s' stop-color='#4a7a20'/>"
         "<stop offset='%s' stop-color='#c8e68a'/><stop offset='%s' stop-color='#88bc46'/><stop offset='1' stop-color='#3f6a18'/></radialGradient>"
         % (f(R_OUT), f(R_IN / R_OUT), f((R_IN + 2.4) / R_OUT), f((R_IN + 4.6) / R_OUT))]
    o = [base('url(#bb)', '#2a4a0e')]
    n = 12
    for i in range(n):
        a = TAU * i / n + 0.13
        for q in (45.0, 48.8):
            o.append(arc(q, a + 0.06, a + TAU / n * 0.6, '#3f6a18', 0.25, " opacity='.55'"))
        o.append("<path d='M%s L%s' stroke='#2a4a0e' stroke-width='1.6' stroke-linecap='round'/>" % (P(*at(R_IN + 0.3, a)), P(*at(R_OUT - 0.3, a))))
        o.append("<path d='M%s L%s' stroke='#e0f4b0' stroke-width='.5' stroke-linecap='round'/>" % (P(*at(R_IN + 0.6, a + 0.016)), P(*at(R_OUT - 0.6, a + 0.016))))
    for A in (45, 135, 225, 315):           # the twine
        a = math.radians(A)
        for k in range(4):
            da = (k - 1.5) * 0.028
            p0, p1 = at(R_OUT + 0.4, a + da - 0.02), at(R_IN - 0.4, a + da + 0.02)
            o.append("<path d='M%s L%s' stroke='#5a3a12' stroke-width='1.05' stroke-linecap='round'/>" % (P(*p0), P(*p1)))
            o.append("<path d='M%s L%s' stroke='#d8b070' stroke-width='.55' stroke-linecap='round'/>" % (P(*p0), P(*p1)))
    for A, spread in [(312, (-48, -18, 14)), (138, (-30, 6, 36)), (228, (-20, 12))]:
        a = math.radians(A)
        x, y = at(R_OUT - 1, a)
        for k, off in enumerate(spread):
            o.append(leaf(x, y, 13 - 2 * k, 2.3, A + off, '#5aa02a' if k % 2 else '#4a8a22', '#1e4a0a'))
    return ('#88bc46', ' box-shadow:0 0 8px rgba(160,220,90,.45);', ('#f2fae6', '#cfe8a8', '#1e3a0a', '#4a6a2a', '#5a8a2a'), d, o)


def bee(x, y, s, a):
    return (g(x, y, a, s)
            + "<ellipse cx='-.6' cy='-2' rx='1.9' ry='1.1' transform='rotate(-25 -.6 -2)' fill='#e8f6ff' stroke='#7aa0c0' stroke-width='.25' opacity='.9'/>"
            + "<ellipse cx='.9' cy='-1.9' rx='1.6' ry='.95' transform='rotate(20 .9 -1.9)' fill='#e8f6ff' stroke='#7aa0c0' stroke-width='.25' opacity='.9'/>"
            + "<ellipse cx='0' cy='0' rx='2.7' ry='1.8' fill='#ffcc2a' stroke='#3a2a04' stroke-width='.35'/>"
            + "<ellipse cx='-.5' cy='0' rx='.45' ry='1.72' fill='#2a1e04'/><ellipse cx='.9' cy='0' rx='.45' ry='1.62' fill='#2a1e04'/>"
            + "<path d='M-2.7 0 L-3.8 .2 L-2.6 .6Z' fill='#2a1e04'/>"
            + circ(2.8, -0.2, 1.05, '#2a1e04') + circ(3.1, -0.5, 0.25, '#ffffff') + '</g>')

def honey():
    """A honeycomb, full cells and capped ones, honey dripping, two bees"""
    d = [lin('hy', [(0, '#ffe07a'), (0.5, '#f4b02a'), (1, '#c87a0a')]), lin('hc', [(0, '#fff4c8'), (1, '#e8cc80')]), band_light()]
    o = [base('#8a5208', '#5a3404')]
    for row, (r, n) in enumerate([(45.3, 34), (48.7, 38)]):
        for i in range(n):
            a = TAU * (i + 0.5 * row) / n
            x, y = at(r, a)
            fill = 'url(#hc)' if h(i * 3 + row * 17) > 0.72 else 'url(#hy)'
            o.append("<path d='%s' fill='%s' stroke='#7a4806' stroke-width='.35'/>" % (hexa(x, y, 2.05, a), fill))
            if fill == 'url(#hy)':
                o.append(circ(x - 0.5, y - 0.6, 0.45, '#fff6d0', " opacity='.8'"))
    o.append(shade(0.4))
    o.append("<path d='M44.2 99 C44.2 103.6 47.4 103.2 47.9 106.6 C48.3 110.6 51.7 110.6 52.1 106.6 C52.6 103.2 55.8 103.6 55.8 99Z' fill='url(#hy)' stroke='#8a5208' stroke-width='.4'/>")
    o.append("<ellipse cx='49.2' cy='106' rx='.6' ry='1.3' fill='#fff6d0' opacity='.85'/>")
    o.append("<path d='M76 -2 C84 -8 92 -2 86 4 C82 8 78 2 84 -1' fill='none' stroke='#6a4a10' stroke-width='.4' stroke-dasharray='1 1.2' opacity='.7'/>")
    o.append(bee(90, -6, 1.15, 15) + bee(8, 24, 0.95, -160))
    return ('#c87a0a', ' box-shadow:0 0 8px rgba(255,200,60,.5);', ('#fff8e0', '#ffd870', '#3a2404', '#7a5410', '#d88a10'), d, o)


def maki(x, y, r, fill, dk, a):
    s = circ(x, y, r, '#17231a', " stroke='#060a06' stroke-width='.35'")
    s += circ(x, y, r * 0.8, '#fbfaf4', " stroke='#d4cfbc' stroke-width='.25'")
    for k in range(8):
        an = a + k * TAU / 8
        gx, gy = x + r * 0.58 * math.cos(an), y + r * 0.58 * math.sin(an)
        s += "<ellipse cx='%s' cy='%s' rx='.55' ry='.3' transform='rotate(%s %s %s)' fill='#e6e1cf'/>" % (f(gx), f(gy), f(math.degrees(an) + 90), f(gx), f(gy))
    s += circ(x, y, r * 0.38, fill, " stroke='%s' stroke-width='.3'" % dk)
    s += circ(x - r * 0.12, y - r * 0.12, r * 0.12, '#ffffff', " opacity='.55'")
    return s

def sushi():
    """Rolls of sushi on a bamboo mat, a slice of salmon on top, chopsticks"""
    d = [lin('sm', [(0, '#ffb890'), (1, '#f0703a')]), band_light()]
    o = [base('#d8c08a', '#8a6a3a')]
    for k in range(64):
        a = TAU * k / 64
        o.append("<path d='M%s L%s' stroke='#a88a50' stroke-width='.4'/>" % (P(*at(R_IN + 0.2, a)), P(*at(R_OUT - 0.2, a))))
    o.append(shade(0.5))
    fills = [('#ff8a5a', '#b8502a'), ('#d8304a', '#7a1024'), ('#7ac85a', '#2f6a1e'), ('#ffd84a', '#a88010')]
    for k in range(9):
        a = math.radians(32 + k * 37)
        if 160 < math.degrees(a) % 360 < 200: continue
        fc, dk = fills[k % 4]
        o.append(maki(*at(47, a), r=4.5, fill=fc, dk=dk, a=a))
    # the nigiri on top: rice, salmon striped, a band of seaweed
    o.append("<ellipse cx='50' cy='1.6' rx='8.4' ry='3.4' fill='#fbfaf4' stroke='#c8c2ac' stroke-width='.35'/>")
    o.append("<path d='M41 -0.6 Q42 -5.2 50 -5.4 Q58.4 -5.2 59.6 -1 Q58 1.6 50 1.4 Q42.4 1.4 41 -0.6Z' fill='url(#sm)' stroke='#a8481e' stroke-width='.4'/>")
    for x in (44, 47.4, 51, 54.6):
        o.append("<path d='M%s Q%s %s' fill='none' stroke='#ffe8d8' stroke-width='.55' opacity='.9'/>" % (P(x, -4.6), P(x + 2, -2), P(x + 1, 1)))
    o.append("<path d='M48 -5.6 L52 -5.6 L52.4 2.6 L47.6 2.6Z' fill='#17231a' stroke='#060a06' stroke-width='.3'/>")
    # chopsticks, lacquered, across the bottom
    for dy, col in ((0, '#c8282a'), (2.6, '#a81e20')):
        o.append(g(50, 103 + dy, -12) + "<path d='M-22 -.9 L20 -.45 L20 .45 L-22 .9Z' fill='%s' stroke='#4a0808' stroke-width='.3'/>"
                 "<path d='M12 -.55 L20 -.45 L20 .45 L12 .55Z' fill='#f2e2c0'/><path d='M-22 -.5 L4 -.3' stroke='#ffb0a8' stroke-width='.3' opacity='.7'/></g>" % col)
    return ('#d8c08a', '', ('#fffaf0', '#f4dcc0', '#2a1a0a', '#6a4a2a', '#e8603a'), d, o)


def mosaic():
    """Little stone tiles set in mortar, a wave running round, a rosette on top"""
    TC = {'mb': '#2a5a8a', 'ml': '#3a6aa0', 'mc': '#efe4c8', 'mt': '#b8502a', 'mo': '#d8a040'}
    d = [band_light()] + ["<rect id='%s' x='-1' y='-1' width='2' height='2' rx='.25' fill='%s' stroke='#7a6a4a' stroke-width='.15'/>" % kv for kv in TC.items()]
    o = [base('#cbbd9a', '#6a5a3a'), '<g%s>' % XL]
    for ri, r in enumerate([44.6, 47.0, 49.4]):
        n = int(TAU * r / 2.35)
        for i in range(n):
            a = TAU * (i + 0.3 * h(i + ri * 50)) / n
            if ri == 1:
                t = ['mb', 'ml', 'mc'][0 if (i % 6) < 2 else 1 if (i % 6) == 2 else 2]
            else:
                t = 'mt' if i % 2 else 'mo'
            o.append(use(t, *at(r, a), a=math.degrees(a) + 8 * (h(i + 99 * ri) - 0.5)))
    o.append('</g>')
    o.append(shade(0.4))
    o.append(circ(50, -1, 7.6, '#cbbd9a', " stroke='#6a5a3a' stroke-width='.45'"))
    for k in range(12):
        a = TAU * k / 12
        x, y = 50 + 5.6 * math.sin(a), -1 - 5.6 * math.cos(a)
        o.append("<rect x='-1' y='-1' width='2' height='2' rx='.25' transform='translate(%s) rotate(%s)' fill='%s'/>" % (P(x, y), deg(a), '#efe4c8' if k % 2 else '#d8a040'))
    for k in range(6):
        a = TAU * k / 6
        x, y = 50 + 2.9 * math.sin(a), -1 - 2.9 * math.cos(a)
        o.append("<rect x='-.95' y='-.95' width='1.9' height='1.9' rx='.25' transform='translate(%s) rotate(%s)' fill='#2a5a8a'/>" % (P(x, y), deg(a)))
    o.append(circ(50, -1, 1.2, '#b8502a'))
    return ('#cbbd9a', '', ('#f8f0de', '#e8d4a8', '#3a2410', '#7a5a3a', '#b8502a'), d, o)


def celtic():
    """Two silver strands woven over and under round a green band, a knot on top"""
    d = [lin('cs', [(0, '#ffffff'), (0.5, '#c8d0d8'), (1, '#7a8692')]), band_light()]
    o = [base('#1e4a32', '#0a2416'), shade(0.5)]
    def strand(sign, a0=0.0, a1=TAU, steps=240):
        pts = []
        for k in range(steps + 1):
            a = a0 + (a1 - a0) * k / steps
            pts.append(at(47 + sign * 2.3 * math.sin(12 * a), a))
        return "M" + " L".join(P(*p) for p in pts)
    def draw(dd):
        return ("<path d='%s' fill='none' stroke='#0e1410' stroke-width='2.3' stroke-linejoin='round'/>" % dd
                + "<path d='%s' fill='none' stroke='url(#cs)' stroke-width='1.45' stroke-linejoin='round'/>" % dd
                + "<path d='%s' fill='none' stroke='#ffffff' stroke-width='.35' opacity='.55'/>" % dd)
    o.append(draw(strand(-1)))
    o.append(draw(strand(1)))
    for k in range(1, 24, 2):              # every other crossing, the second strand over
        a = k * math.pi / 12
        o.append(draw(strand(-1, a - 0.08, a + 0.08, 16)).replace("stroke-linejoin='round'", "stroke-linecap='butt'"))
    o.append("<path fill-rule='evenodd' d='%s' fill='none' stroke='#c8d0d8' stroke-width='.4'/>" % ring(R_OUT - 0.2, R_IN + 0.2))
    # the knot on top: three loops through a ring
    cx, cy, R = 50, -3, 6.2
    T = [(cx + R * math.sin(math.radians(120 * k)), cy - R * math.cos(math.radians(120 * k))) for k in range(3)]
    kd = ''.join("M%s A%s %s 0 0 1 %s A%s %s 0 0 1 %s " % (P(*T[k]), f(R), f(R), P(*T[(k + 1) % 3]), f(R), f(R), P(*T[k])) for k in range(3))
    o.append(circ(cx, cy, 8.4, '#1e4a32', " stroke='#0e1410' stroke-width='.5'"))
    o.append("<path d='%s' fill='none' stroke='#0e1410' stroke-width='2'/>" % kd)
    o.append("<path d='%s' fill='none' stroke='url(#cs)' stroke-width='1.1'/>" % kd)
    o.append(circ(cx, cy, 3.6, 'none', " stroke='#0e1410' stroke-width='1.8'") + circ(cx, cy, 3.6, 'none', " stroke='#c8d0d8' stroke-width='.9'"))
    for A in (90, 270):
        x, y = at(R_OUT + 0.6, math.radians(A))
        o.append(circ(x, y, 2.4, '#c8d0d8', " stroke='#0e1410' stroke-width='.4'") + circ(x, y, 1.6, '#2fb86a', " stroke='#0a5a2a' stroke-width='.3'") + circ(x - 0.5, y - 0.5, 0.5, '#d8ffe8'))
    return ('#1e4a32', ' box-shadow:0 0 8px rgba(120,220,160,.35);', ('#eef6f0', '#b8d8c4', '#0e2a1a', '#3a5a4a', '#2f7a50'), d, o)


def origami():
    """Folded paper, each fold lit and shaded, a paper crane on top, a boat below"""
    pal = [('#ffc4d2', '#ea8ca4'), ('#ffe596', '#e8b850'), ('#b4dcff', '#6aa6e0'), ('#c2eebc', '#78c070')]
    d = []
    o = [base('#ffffff', '#8a7a8a')]
    n = 24
    for i in range(n):
        a0, a1 = TAU * i / n, TAU * (i + 1) / n
        lt, dk = pal[i % 4]
        o.append("<path d='%s' fill='%s'/>" % (pathp([at(R_OUT, a0), at(R_OUT, a1), at(R_IN, a0)]), lt))
        o.append("<path d='%s' fill='%s'/>" % (pathp([at(R_IN, a0), at(R_IN, a1), at(R_OUT, a1)]), dk))
        o.append("<path d='M%s L%s' stroke='#ffffff' stroke-width='.3' opacity='.8'/>" % (P(*at(R_IN, a0)), P(*at(R_OUT, a1))))
    o.append("<path fill-rule='evenodd' d='%s' fill='none' stroke='#8a7a8a' stroke-width='.45'/>" % ring(R_OUT, R_IN))
    # the crane
    C = [("M-4 2 L0 -1 L4 2 L0 3.2Z", '#c8303a'), ("M-1 0 L-10.5 -8.5 L-3 1.4Z", '#e8505a'), ("M1 0 L10 -7 L3 1.4Z", '#b8202a'),
         ("M-3.6 1.6 L-8.8 -4.6 L-7.8 -4.8 L-2.6 1Z", '#e8505a'), ("M-8.8 -4.6 L-11 -3.8 L-7.8 -4.8Z", '#b8202a'),
         ("M3.6 1.6 L9.4 -3 L8.4 -3.4 L2.6 1Z", '#c8303a')]
    o.append(g(50, -4.5, 0, 1.05) + ''.join("<path d='%s' fill='%s' stroke='#6a0a14' stroke-width='.3' stroke-linejoin='round'/>" % c for c in C)
             + "<path d='M-1 0 L-6 -4.6 M1 0 L6 -4' stroke='#ffffff' stroke-width='.25' opacity='.6'/></g>")
    # the boat
    o.append(g(50, 103.5) + "<path d='M-8 -1 L8 -1 L5.6 2.6 L-5.6 2.6Z' fill='#6aa6e0' stroke='#2a5a8a' stroke-width='.35'/>"
             "<path d='M0 -1 L0 -8.6 L5.4 -1Z' fill='#b4dcff' stroke='#2a5a8a' stroke-width='.35'/><path d='M0 -1 L0 -8.6 L-4.4 -1Z' fill='#8cc0f0' stroke='#2a5a8a' stroke-width='.35'/></g>")
    for x, y, c in [(8, 12, '#ffe596'), (93, 30, '#ffc4d2'), (90, 84, '#c2eebc')]:
        o.append(g(x, y, 15) + "<path d='M0 -2.6 L.8 -.8 L2.6 0 L.8 .8 L0 2.6 L-.8 .8 L-2.6 0 L-.8 -.8Z' fill='%s' stroke='#8a7a8a' stroke-width='.25'/></g>" % c)
    return ('#ffffff', '', ('#fffaf2', '#ffe4ec', '#3a2a3a', '#7a6a7a', '#e8404a'), d, o)


def chess():
    """A chessboard round the face, a knight on top, a pawn below"""
    d = [lin('iv', [(0, '#fffaf0'), (1, '#e2d4b8')]), lin('eb', [(0, '#4a3e36'), (1, '#1a1410')]),
         lin('gd', [(0, '#fff0b0'), (0.5, '#d4a640'), (1, '#8a6010')])]
    o = [base('#1a1410')]
    n = 32
    for row, (r1, r2) in enumerate([(R_IN, 47.0), (47.0, R_OUT)]):
        for i in range(n):
            a0, a1 = TAU * i / n, TAU * (i + 1) / n
            o.append("<path d='%s' fill='%s'/>" % (sector(r2, r1, a0, a1), 'url(#iv)' if (i + row) % 2 else 'url(#eb)'))
    for r in (R_OUT, R_IN):
        o.append("<circle cx='50' cy='50' r='%s' fill='none' stroke='url(#gd)' stroke-width='.9'/>" % f(r))
    o.append(circ(50, 50, 47, 'none', " stroke='#8a6010' stroke-width='.25'"))
    knight = ("M-4.8 0 L4.8 0 L4.2 -1.8 L-4.2 -1.8Z M-3.4 -1.8 C-3.6 -4 -2 -5.6 -2.4 -7.4 C-3.6 -7.6 -5.2 -8.2 -5.2 -9.6 "
              "C-5.2 -11 -3 -13.4 -0.6 -14 L0 -15.8 L1.2 -14 C3.8 -13.4 4.6 -10 4 -6.6 C3.6 -4.4 3.6 -3 3.6 -1.8Z")
    o.append(g(50, 2.4) + "<path d='%s' fill='url(#iv)' stroke='#2a1e14' stroke-width='.55' stroke-linejoin='round'/>" % knight
             + circ(-1.2, -11.6, 0.55, '#2a1e14') + "<path d='M1.4 -13 Q3.4 -10 2.6 -6 M-4.2 -9.6 L-3.2 -9.4' fill='none' stroke='#8a7a60' stroke-width='.4'/></g>")
    pawn = "M-3.6 0 L3.6 0 L3 -1.6 L1.4 -2.4 L1 -5.4 L2 -6 L-2 -6 L-1 -5.4 L-1.4 -2.4 L-3 -1.6Z"
    o.append(g(50, 107) + "<path d='%s' fill='url(#eb)' stroke='#d4a640' stroke-width='.45' stroke-linejoin='round'/>" % pawn
             + circ(0, -7.6, 2, 'url(#eb)', " stroke='#d4a640' stroke-width='.45'") + circ(-0.6, -8.2, 0.5, '#8a7a6a') + '</g>')
    return ('#1a1410', ' box-shadow:0 0 6px rgba(255,230,170,.35);', ('#f8f4ec', '#d8ccb8', '#1e1814', '#5a4e44', '#2a221c'), d, o)


def music():
    """A stave round the face, notes on it, a pair of notes in gold on top"""
    d = [lin('mg', [(0, '#fff0b0'), (0.5, '#e0b040'), (1, '#8a6010')])]
    o = [base('#fbf4e2', '#3a2a1a')]
    L = [44.3 + 1.45 * k for k in range(5)]
    for r in L:
        o.append(circ(50, 50, r, 'none', " stroke='#3a2a1a' stroke-width='.25'"))
    for k in range(15):
        a = math.radians(30 + k * 20.5)
        r = L[0] + 0.725 * int(h(k * 5) * 7)
        x, y = at(r, a)
        stem = "<path d='M1 -.2 L1 -4.2' stroke='#1e140a' stroke-width='.35'/>"
        flag = "<path d='M1 -4.2 Q2.6 -3 2.2 -1.6' fill='none' stroke='#1e140a' stroke-width='.45'/>" if k % 3 == 1 else ''
        head = "fill='#1e140a'" if k % 4 else "fill='#fbf4e2' stroke='#1e140a' stroke-width='.35'"
        o.append(g(x, y, math.degrees(a), 1.25) + "<ellipse rx='1.1' ry='.78' transform='rotate(-22)' %s/>%s%s</g>" % (head, stem, flag))
    o.append(g(50, -1) + "<ellipse cx='-3.6' cy='2.6' rx='2.2' ry='1.5' transform='rotate(-22 -3.6 2.6)' fill='url(#mg)' stroke='#4a3008' stroke-width='.4'/>"
             "<ellipse cx='4' cy='.8' rx='2.2' ry='1.5' transform='rotate(-22 4 .8)' fill='url(#mg)' stroke='#4a3008' stroke-width='.4'/>"
             "<path d='M-1.6 2 L-1.6 -9.4 M6 .2 L6 -11.2' stroke='#4a3008' stroke-width='.7'/>"
             "<path d='M-1.95 -9.2 L6.35 -11 L6.35 -8.8 L-1.95 -7Z' fill='url(#mg)' stroke='#4a3008' stroke-width='.35'/></g>")
    for x, y, s, op in [(90, 8, 0.9, 0.8), (95, 20, 0.7, 0.6), (8, 86, 0.8, 0.7)]:
        o.append(g(x, y, 12, s) + "<ellipse rx='1.3' ry='.9' transform='rotate(-22)' fill='#3a2a1a' opacity='%s'/>"
                 "<path d='M1.2 -.2 L1.2 -5 Q3 -3.6 2.6 -2' fill='none' stroke='#3a2a1a' stroke-width='.45' opacity='%s'/></g>" % (f(op), f(op)))
    return ('#fbf4e2', '', ('#fffaf0', '#f0e2c0', '#2a1a0a', '#6a5a3a', '#3a2a1a'), d, o)


def toad(x, y, s, a, cap='url(#tc)'):
    spots = ''.join(circ(px, py, pr, '#ffffff', " opacity='.95'") for px, py, pr in [(-2.6, -7.2, 0.8), (0.6, -8.8, 0.95), (3, -6.6, 0.7), (-0.6, -6.2, 0.55), (-3.6, -5.6, 0.5)])
    return (g(x, y, a, s) + "<path d='M-1.5 .4 L-1.1 -5 L1.1 -5 L1.5 .4Z' fill='#f6eedc' stroke='#a8987a' stroke-width='.3'/>"
            "<path d='M-1.6 -2.6 Q0 -1.8 1.6 -2.6 L1.4 -3.6 Q0 -2.8 -1.4 -3.6Z' fill='#ffffff' stroke='#a8987a' stroke-width='.25'/>"
            "<path d='M-5.2 -4.6 Q-5.2 -10.6 0 -10.6 Q5.2 -10.6 5.2 -4.6 Q0 -3.4 -5.2 -4.6Z' fill='%s' stroke='#6a0a0a' stroke-width='.4'/>" % cap
            + spots + '</g>')

def mushroom():
    """Bark and moss, red toadstools with white spots, little brown ones"""
    d = [lin('bk', [(0, '#8a6038'), (1, '#4a2e16')], 1, 1), lin('tc', [(0, '#ff6a5a'), (0.6, '#d8202a'), (1, '#8a0a10')], 0, 1), band_light()]
    o = [base('url(#bk)', '#2a1808')]
    for k in range(70):
        a = TAU * k / 70 + 0.02 * h(k)
        r0 = R_IN + 0.6 + 2 * h(k + 3)
        o.append("<path d='M%s Q%s %s' fill='none' stroke='#2a1808' stroke-width='.35' opacity='.7'/>" % (P(*at(r0, a)), P(*at(r0 + 1.6, a + 0.02)), P(*at(r0 + 3 + 1.4 * h(k), a - 0.01))))
    o.append(shade(0.45))
    for k in range(60):                    # moss
        a = math.radians(190 + 140 * h(k * 3)) if k < 40 else math.radians(-40 + 70 * h(k * 5))
        x, y = at(R_OUT - 0.4 + 1.2 * h(k + 7), a)
        o.append(circ(x, y, 0.7 + 0.8 * h(k + 11), '#6aa83a' if k % 3 else '#4a8a2a'))
    for A, s in [(214, 1.35), (146, 1.05), (32, 0.8)]:
        a = math.radians(A)
        x, y = at(R_OUT - 0.6, a)
        o.append(toad(x, y, s, A))
        for k in range(4):
            gx, gy = at(R_OUT - 0.4, a + (k - 1.5) * 0.09)
            o.append("<path d='M%s L%s' stroke='#4a8a2a' stroke-width='.45' stroke-linecap='round'/>" % (P(gx, gy), P(*at(R_OUT + 2.4 + h(k) * 1.4, a + (k - 1.5) * 0.11))))
    for A, s in [(296, 0.55), (306, 0.45)]:
        a = math.radians(A)
        o.append(toad(*at(R_OUT - 0.6, a), s=s, a=A, cap='#a8743a'))
    return ('#6a4626', '', ('#f6f2e6', '#e0d4b0', '#2a1a08', '#5a4a2a', '#c8282a'), d, o)


def lace():
    """White lace: scalloped edge, flowers and holes, a pink bow on top"""
    d = [lin('rb2', [(0, '#ffc4d6'), (1, '#e0608a')], 0, 1)]
    o = []
    n = 30
    for i in range(n):
        a = TAU * (i + 0.5) / n
        x, y = at(R_OUT - 0.2, a)
        o.append(circ(x, y, 2.7, '#fffafb', " stroke='#d0aebb' stroke-width='.35'"))
        o.append(circ(*at(R_OUT + 1.2, a), r=0.55, fill='#e8c4d0'))
    o.append(base('#fffafb', '#d0aebb', 0.4))
    for i in range(24):
        a = TAU * i / 24
        x, y = at(47, a)
        if i % 2:
            o.append(circ(x, y, 1.05, '#f2d0dc', " stroke='#d0aebb' stroke-width='.3'"))
        else:
            o.append(g(x, y, math.degrees(a)) + ''.join("<ellipse cx='0' cy='-1.05' rx='.7' ry='1.05' transform='rotate(%d)' fill='#ffffff' stroke='#d0aebb' stroke-width='.25'/>" % (k * 72) for k in range(5))
                     + circ(0, 0, 0.5, '#f2b8cc') + '</g>')
        o.append(arc(47, a + 0.06, a + TAU / 24 - 0.06, '#d8b8c6', 0.25))
        o.append(arc(44.6, a, a + TAU / 48, '#d8b8c6', 0.25))
    for i in range(48):
        o.append(circ(*at(R_IN + 0.3, TAU * i / 48), r=0.42, fill='#ffffff', extra=" stroke='#d0aebb' stroke-width='.2'"))
    o.append(g(50, -1) + "<path d='M0 0 C-3 -6 -10 -6 -9.6 -1.4 C-9.4 2 -4 2 0 0Z' fill='url(#rb2)' stroke='#a83a62' stroke-width='.4'/>"
             "<path d='M0 0 C3 -6 10 -6 9.6 -1.4 C9.4 2 4 2 0 0Z' fill='url(#rb2)' stroke='#a83a62' stroke-width='.4'/>"
             "<path d='M-1 .6 L-5 8.6 L-3 7.8 L-2.4 9.6 L.2 1.2Z M1 .6 L5 8.6 L3 7.8 L2.4 9.6 L-.2 1.2Z' fill='url(#rb2)' stroke='#a83a62' stroke-width='.35'/>"
             "<ellipse rx='1.8' ry='2' fill='#f48aa8' stroke='#a83a62' stroke-width='.4'/>"
             "<path d='M-6.6 -3 Q-4 -2.2 -1.6 -.6 M6.6 -3 Q4 -2.2 1.6 -.6' fill='none' stroke='#ffe4ec' stroke-width='.4'/></g>")
    return ('#fffafb', ' box-shadow:0 0 6px rgba(255,190,210,.5);', ('#fffafc', '#fbe0ea', '#4a1a2a', '#8a5a6a', '#f48aa8'), d, o)


def egypt():
    """A broad collar: gold, lapis and carnelian, beads hanging, a scarab on top"""
    d = [lin('eg', [(0, '#fff2b0'), (0.5, '#e0b03a'), (1, '#8a5e0a')]), band_light()]
    o = [base('#1f3f8f', '#0a1a4a')]
    o.append("<path fill-rule='evenodd' d='%s' fill='url(#eg)'/>" % ring(R_OUT, R_OUT - 1.3))
    o.append("<path fill-rule='evenodd' d='%s' fill='#c0402a'/>" % ring(R_IN + 2.1, R_IN + 0.9))
    o.append("<path fill-rule='evenodd' d='%s' fill='url(#eg)'/>" % ring(R_IN + 0.9, R_IN))
    for k in range(36):
        a = TAU * k / 36
        o.append("<path d='%s' fill='url(#eg)'/>" % pathp(quad(R_IN + 2.1, R_OUT - 1.3, a, 0.8)))
        o.append(circ(*at(R_IN + 4.2, a + TAU / 72), r=0.6, fill='#2ab8b0'))
    o.append(shade(0.4))
    for k in range(17):                    # beads hanging round the bottom
        a = math.radians(98 + k * 10.3)
        x, y = at(R_OUT + 2.6, a)
        col = '#2ab8b0' if k % 2 else '#c0402a'
        o.append(g(x, y, math.degrees(a)) + "<path d='M0 -2.4 C1.6 -1 1.4 2 0 2.8 C-1.4 2 -1.6 -1 0 -2.4Z' transform='rotate(180)' fill='%s' stroke='#5a3a06' stroke-width='.3'/></g>" % col)
    # the scarab under a red sun, wings spread
    o.append(circ(50, -12, 2.8, '#d8302a', " stroke='#8a5e0a' stroke-width='.5'"))
    for s in (-1, 1):
        w = "M%s C%s %s %s L%s C%s %s %sZ" % (P(s * 2, -2), P(s * 6, -7), P(s * 12, -6), P(s * 15, -3.4), P(s * 14, -1.6), P(s * 10, -2.4), P(s * 6, -0.6), P(s * 2, 0.6))
        o.append(g(50, -1) + "<path d='%s' fill='url(#eg)' stroke='#5a3a06' stroke-width='.4'/>" % w
                 + "<path d='M%s C%s %s %s M%s C%s %s %s' fill='none' stroke='#1f3f8f' stroke-width='.8'/></g>"
                 % (P(s * 3, -1.6), P(s * 6.6, -4.8), P(s * 10.6, -4.6), P(s * 13.6, -2.8), P(s * 3, -0.4), P(s * 6.6, -2.4), P(s * 10, -2.6), P(s * 13, -1.8)))
    o.append("<ellipse cx='50' cy='0' rx='3.6' ry='4.4' fill='#1a5a6a' stroke='url(#eg)' stroke-width='.7'/>"
             "<path d='M50 -4 L50 4.2' stroke='#8a5e0a' stroke-width='.4'/>" + circ(50, -5, 1.8, '#1a5a6a', " stroke='#8a5e0a' stroke-width='.5'"))
    return ('#1f3f8f', ' box-shadow:0 0 8px rgba(255,210,90,.45);', ('#fbf4dc', '#e8d08a', '#1a2a4a', '#4a5a7a', '#1f3f8f'), d, o)


def anchor():
    """A ship's iron chain round the face, its anchor hanging below"""
    d = [lin('fe', [(0, '#eef2f6'), (0.45, '#a8b2bc'), (1, '#4a545e')]), band_light()]
    o = [base('#0e2238', '#050e1a'), shade(0.6)]
    n = 20
    for k in range(n):
        a = TAU * k / n
        x, y = at(47, a)
        if k % 2 == 0:
            o.append(g(x, y, math.degrees(a)) + "<ellipse rx='4.6' ry='2.9' fill='none' stroke='#0a0e12' stroke-width='2.6'/>"
                     "<ellipse rx='4.6' ry='2.9' fill='none' stroke='url(#fe)' stroke-width='1.7'/>"
                     "<path d='M-3.2 -2.5 Q0 -3.5 3.2 -2.5' fill='none' stroke='#ffffff' stroke-width='.5' opacity='.85'/>"
                     "<path d='M-3.2 2.4 Q0 3.3 3.2 2.4' fill='none' stroke='#2a323a' stroke-width='.5'/></g>")
        else:
            o.append(g(x, y, math.degrees(a)) + "<rect x='-5' y='-1.1' width='10' height='2.2' rx='1.1' fill='url(#fe)' stroke='#0a0e12' stroke-width='.6'/>"
                     "<path d='M-3.8 -.45 L3.8 -.45' stroke='#ffffff' stroke-width='.4' opacity='.8'/></g>")
    A = ("<circle cx='0' cy='-9.6' r='1.7' fill='none' stroke='#1e242a' stroke-width='1.5'/><circle cx='0' cy='-9.6' r='1.7' fill='none' stroke='url(#fe)' stroke-width='.8'/>"
         "<rect x='-5.4' y='-6.2' width='10.8' height='1.5' rx='.6' fill='url(#fe)' stroke='#1e242a' stroke-width='.4'/>"
         + circ(-5.6, -5.45, 1, 'url(#fe)', " stroke='#1e242a' stroke-width='.35'") + circ(5.6, -5.45, 1, 'url(#fe)', " stroke='#1e242a' stroke-width='.35'")
         + "<rect x='-.95' y='-7.9' width='1.9' height='15' fill='url(#fe)' stroke='#1e242a' stroke-width='.4'/>"
         "<path d='M-7.4 1.6 Q-6.6 7.8 0 8.4 Q6.6 7.8 7.4 1.6' fill='none' stroke='#1e242a' stroke-width='2.2'/>"
         "<path d='M-7.4 1.6 Q-6.6 7.8 0 8.4 Q6.6 7.8 7.4 1.6' fill='none' stroke='url(#fe)' stroke-width='1.3'/>"
         "<path d='M-9.4 3.4 L-7.4 -0.6 L-5.2 3.2Z M9.4 3.4 L7.4 -0.6 L5.2 3.2Z M-1.6 7.6 L0 10.6 L1.6 7.6Z' fill='url(#fe)' stroke='#1e242a' stroke-width='.4' stroke-linejoin='round'/>")
    o.append(g(50, 106.4, 0, 1.2) + A + '</g>')
    return ('#16304c', ' box-shadow:0 0 6px rgba(160,200,240,.35);', ('#eef4fa', '#b8cce0', '#0e1e30', '#3a5068', '#16304c'), d, o)


def bfly(x, y, s, a, c1, c2):
    gid = 'bw' + c1[1:]
    up = "M0 0 C-1.6 -5 -8.4 -7.6 -8.6 -2.6 C-8.8 .6 -3.4 1 0 0Z"
    lo = "M0 0 C-1.6 1 -6.2 1.6 -5.6 5 C-4.8 7.2 -1 4.6 0 0Z"
    wings = ''.join("<path d='%s' fill='url(#%s)' stroke='%s' stroke-width='.4' transform='scale(%d 1)'/>" % (p, gid, c2, sx) for p in (up, lo) for sx in (-1, 1))
    spots = ''.join(circ(sx * px, py, pr, '#ffffff', " opacity='.85'") for sx in (-1, 1) for px, py, pr in [(6.4, -3.2, 0.6), (4.4, 3.4, 0.45)])
    return (g(x, y, a, s) + wings + spots + "<ellipse rx='.75' ry='3.4' cy='.6' fill='#1e1410'/>"
            "<path d='M-.3 -2.6 Q-1.6 -5 -2.6 -5.6 M.3 -2.6 Q1.6 -5 2.6 -5.6' fill='none' stroke='#1e1410' stroke-width='.35'/></g>")

def butterfly():
    """A green vine round the face, butterflies on it, each of its own kind"""
    kinds = [('#3ab0ff', '#0a3a8a', '#a8e0ff'), ('#ff9a2a', '#2a1a0a', '#ffd08a'), ('#ffe04a', '#8a6a10', '#fff4b0'),
             ('#ff8ad0', '#8a2a6a', '#ffd0ec'), ('#b48aff', '#4a2a8a', '#e0d0ff')]
    d = [lin('mw', [(0, '#c8f0a8'), (1, '#7ac05a')]), band_light()]
    d += [rad('bw' + c1[1:], [(0, c3), (0.6, c1), (1, c2)], 0.9, 0.7, 0.5) for c1, c2, c3 in kinds]
    o = [base('url(#mw)', '#3a6a2a'), shade(0.5)]
    vine = 'M' + ' L'.join(P(*at(47 + 1.3 * math.sin(9 * a), a)) for a in [TAU * k / 200 for k in range(201)])
    o.append("<path d='%s' fill='none' stroke='#2f6a1e' stroke-width='.9'/>" % vine)
    for k in range(18):
        a = TAU * (k + 0.3) / 18
        x, y = at(47 + 1.3 * math.sin(9 * a), a)
        o.append(leaf(x, y, 3.6, 1.4, math.degrees(a) + (60 if k % 2 else -60), '#4a9a2a', '#1e4a0a', vein=False))
    for k in range(10):
        x, y = at(45 + 4 * h(k + 3), TAU * (k + 0.6) / 10)
        o.append(''.join(circ(x + 0.9 * math.sin(q * 1.257), y - 0.9 * math.cos(q * 1.257), 0.6, '#ffffff') for q in range(5)) + circ(x, y, 0.5, '#ffd23f'))
    for (x, y, s, a), (c1, c2, c3) in zip([(50, -3, 1.05, 0), (91, 15, 0.9, 30), (3, 50, 0.85, -70), (86, 91, 0.8, 140), (13, 88, 0.7, -140)], kinds):
        o.append(bfly(x, y, s, a, c1, c2))
    return ('#a8d88a', '', ('#f4fbee', '#cdeab8', '#1e3a10', '#4a6a3a', '#3ab0ff'), d, o)


def artdeco():
    """Black and gold: fans round the face, a stepped crown with an emerald on top"""
    d = [lin('ad', [(0, '#fff4c0'), (0.45, '#d4af37'), (1, '#8a6a10')])]
    o = [base('#121212', '#000000')]
    for r in (R_OUT - 0.5, R_IN + 0.5):
        o.append(circ(50, 50, r, 'none', " stroke='url(#ad)' stroke-width='.9'"))
    o.append(circ(50, 50, R_OUT - 1.8, 'none', " stroke='url(#ad)' stroke-width='.3'"))
    for k in range(16):
        a = TAU * k / 16
        x, y = at(R_IN + 0.9, a)
        rays = ''.join("<path d='M0 0 L%s' stroke='url(#ad)' stroke-width='.35'/>" % P(5.0 * math.sin(math.radians(t)), -5.0 * math.cos(math.radians(t))) for t in range(-60, 61, 20))
        o.append(g(x, y, math.degrees(a)) + "<path d='M-4.3 -2.5 A5 5 0 0 1 4.3 -2.5' fill='none' stroke='url(#ad)' stroke-width='.45'/>"
                 "<path d='M-2.6 -1.5 A3 3 0 0 1 2.6 -1.5' fill='none' stroke='url(#ad)' stroke-width='.35'/>" + rays + '</g>')
        x2, y2 = at(R_OUT - 1.1, a + TAU / 32)
        o.append(g(x2, y2, math.degrees(a)) + "<path d='M0 -1 L.8 0 L0 1 L-.8 0Z' fill='url(#ad)'/></g>")
    crown = ("<path d='M-10 2 L10 2 L10 0 L7 0 L7 -2.4 L4 -2.4 L4 -4.8 L-4 -4.8 L-4 -2.4 L-7 -2.4 L-7 0 L-10 0Z' fill='#121212' stroke='url(#ad)' stroke-width='.7'/>"
             "<path d='M-8 -6 A8 8 0 0 1 8 -6Z' transform='translate(0 1.2)' fill='#121212' stroke='url(#ad)' stroke-width='.6'/>"
             + ''.join("<path d='M0 -4.8 L%s' stroke='url(#ad)' stroke-width='.45'/>" % P(7.4 * math.sin(math.radians(t)), -4.8 - 7.4 * math.cos(math.radians(t))) for t in range(-75, 76, 15))
             + "<path d='M-1.5 -3.8 L1.5 -3.8 L2.2 -1.2 L-2.2 -1.2Z' fill='#1aa86a' stroke='url(#ad)' stroke-width='.4'/>"
             "<path d='M-1 -3.4 L.2 -3.4 L-.4 -1.6Z' fill='#b8ffe0' opacity='.8'/>")
    o.append(g(50, -0.4) + crown + '</g>')
    o.append(g(50, 100.6, 180, 0.7) + crown + '</g>')
    return ('#121212', ' box-shadow:0 0 8px rgba(212,175,55,.5);', ('#1e1e1e', '#0a0a0a', '#f6e6b0', '#c8b07a', '#d4af37', 'rgba(255,255,255,.1)'), d, o)


def rink():
    """A hockey rink's boards and ice, a net on top, crossed sticks and a puck below"""
    d = [lin('ri', [(0, '#ffffff'), (1, '#d8ecf8')]), lin('wd', [(0, '#e8b878'), (1, '#a86a2a')]), band_light()]
    o = [base('url(#ri)', '#5a7a98')]
    o.append("<path fill-rule='evenodd' d='%s' fill='#ffd23f'/>" % ring(R_OUT, R_OUT - 1.1))
    o.append(circ(50, 50, 47, 'none', " stroke='#d8202a' stroke-width='.9'"))
    for A in (45, 135, 225, 315):
        o.append("<path d='%s' fill='#2a5ad8'/>" % pathp(quad(R_IN + 0.2, R_OUT - 1.1, math.radians(A), 1.3)))
    for A in (22, 68, 112, 158, 202, 248, 292, 338):
        o.append(circ(*at(45.3, math.radians(A)), r=0.75, fill='#d8202a'))
    for k in range(14):
        a = TAU * h(k * 3 + 1)
        o.append(arc(R_IN + 1 + 4 * h(k + 2), a, a + 0.25 + 0.2 * h(k), '#a8c8e0', 0.2, " opacity='.8'"))
    o.append(shade(0.35))
    o.append(g(50, 1.4) + "<path d='M-7 2 L-7 -4 Q-7 -7 -4 -7 L4 -7 Q7 -7 7 -4 L7 2' fill='#f4f8fb' stroke='#d8202a' stroke-width='1.1'/>"
             + ''.join("<path d='M%s -6.4 L%s 2' stroke='#a8b8c8' stroke-width='.25'/>" % (f(x), f(x)) for x in range(-5, 6, 2))
             + ''.join("<path d='M-6.4 %s L6.4 %s' stroke='#a8b8c8' stroke-width='.25'/>" % (f(y), f(y)) for y in (-4.6, -2.4, -0.2))
             + "<path d='M-9 2 L9 2' stroke='#d8202a' stroke-width='.8'/></g>")
    for s in (-1, 1):
        # a stick leaning across, its blade turned out at the bottom, taped
        stick = ("<path d='M-1.1 -11 L1.1 -11 L1.1 7 L-1.1 7Z' fill='url(#wd)' stroke='#4a2a0a' stroke-width='.4'/>"
                 "<path d='M-1.1 -11 L1.1 -11 L1.1 -8 L-1.1 -8Z' fill='#1e1e24'/>"
                 "<path d='M-1.1 6 L-1.1 9.6 Q-1.1 11 .6 11 L8.4 11 Q9.4 11 9.2 9.8 L9 8.6 L1.1 8.6 L1.1 6Z' fill='url(#wd)' stroke='#4a2a0a' stroke-width='.4'/>"
                 "<path d='M2.6 8.6 L2.6 11 M4.4 8.6 L4.4 11 M6.2 8.6 L6.2 11' stroke='#ffffff' stroke-width='.9'/>"
                 "<path d='M2 8.6 L8.8 8.6 L8.8 11 L2 11Z' fill='none' stroke='#4a2a0a' stroke-width='.3'/>")
        o.append(g(50 - s * 7, 101) + "<g transform='rotate(%s) scale(%d 1)'>%s</g></g>" % (f(-s * 30), -s, stick))
    o.append("<ellipse cx='50' cy='113.2' rx='4.2' ry='1.6' fill='#0a0a0c'/><rect x='45.8' y='110.8' width='8.4' height='2.4' fill='#1e1e22'/>"
             "<ellipse cx='50' cy='110.8' rx='4.2' ry='1.6' fill='#34343a' stroke='#000' stroke-width='.3'/><ellipse cx='49' cy='110.5' rx='1.6' ry='.5' fill='#5a5a64'/>")
    return ('#e8f4fb', ' box-shadow:0 0 6px rgba(200,230,255,.6);', ('#f4fbff', '#cfe4f4', '#0e1e3a', '#3a4e6a', '#d8202a'), d, o)


def gingerbread():
    """Gingerbread with white icing and gumdrops, a gingerbread man on top"""
    d = [lin('gb', [(0, '#d8945a'), (0.5, '#b8743a'), (1, '#7a4618')]), band_light()]
    o = [base('url(#gb)', '#4a2808'), shade(0.55)]
    zig = 'M' + ' L'.join(P(*at(47 + (1.6 if k % 2 else -1.6), TAU * k / 72)) for k in range(73))
    o.append("<path d='%s' fill='none' stroke='#ffffff' stroke-width='.9' stroke-linejoin='round' stroke-linecap='round'/>" % zig)
    for k in range(36):
        o.append(circ(*at(R_OUT - 0.9, TAU * (k + 0.5) / 36), r=0.55, fill='#ffffff'))
        o.append(circ(*at(R_IN + 0.8, TAU * k / 36), r=0.42, fill='#ffffff'))
    cols = ['#e8304a', '#3ab04a', '#ffcc2a', '#3a8ae8']
    for k in range(9):
        a = math.radians(38 + k * 35.5)
        x, y = at(47, a)
        c = cols[k % 4]
        o.append(g(x, y, math.degrees(a)) + "<path d='M-1.8 1.1 Q-1.9 -1.6 0 -1.8 Q1.9 -1.6 1.8 1.1Z' fill='%s' stroke='#4a2808' stroke-width='.3'/>" % c
                 + circ(-0.6, -0.8, 0.35, '#ffffff', " opacity='.8'") + circ(0.6, 0, 0.22, '#ffffff', " opacity='.7'") + '</g>')
    man = ("<g stroke='#4a2808' stroke-linecap='round' fill='none'>"
           "<path d='M-6 -1 L6 -1 M0 0 L-3.8 6.4 M0 0 L3.8 6.4' stroke-width='4.2'/><path d='M-6 -1 L6 -1 M0 0 L-3.8 6.4 M0 0 L3.8 6.4' stroke='url(#gb)' stroke-width='3.4'/></g>"
           "<ellipse cx='0' cy='1' rx='3.2' ry='3.8' fill='url(#gb)' stroke='#4a2808' stroke-width='.4'/>"
           + circ(0, -6.6, 3.7, 'url(#gb)', " stroke='#4a2808' stroke-width='.4'")
           + circ(-1.3, -7.2, 0.5, '#2a1404') + circ(1.3, -7.2, 0.5, '#2a1404')
           + "<path d='M-1.6 -5.4 Q0 -4 1.6 -5.4' fill='none' stroke='#ffffff' stroke-width='.45' stroke-linecap='round'/>"
           "<path d='M-6.6 -2.2 Q-6 -1 -6.6 .2 M6.6 -2.2 Q6 -1 6.6 .2 M-4.6 5.4 Q-3.4 6.2 -2.6 5.4 M4.6 5.4 Q3.4 6.2 2.6 5.4' fill='none' stroke='#ffffff' stroke-width='.45' stroke-linecap='round'/>"
           + circ(0, -0.6, 0.65, '#e8304a') + circ(0, 1.6, 0.65, '#3ab04a'))
    o.append(g(50, -7.6) + man + '</g>')
    return ('#b8743a', '', ('#fff4e6', '#f0d0a8', '#3a1e08', '#7a4a20', '#b8743a'), d, o)


def castle():
    """A stone wall with battlements round the face, a tower and flag on top, the gate below"""
    d = [lin('st', [(0, '#c8ccd2'), (1, '#7a8088')]), band_light()]
    o = [base('#5a5e66', '#2a2e34')]
    for r1, r2, n, off in [(R_IN, 47.0, 20, 0.0), (47.0, R_OUT, 22, 0.5)]:
        for i in range(n):
            a0 = TAU * (i + off) / n + 0.01
            a1 = TAU * (i + 1 + off) / n - 0.01
            v = 0.8 + 0.4 * h(i * 5 + int(off * 10))
            o.append("<path d='%s' fill='url(#st)' opacity='%s' stroke='#3a3e44' stroke-width='.3'/>" % (sector(r2 - 0.15, r1 + 0.15, a0, a1), f(min(1, v))))
    o.append(shade(0.45))
    for k in range(24):
        a = TAU * (k + 0.5) / 24
        A = math.degrees(a) % 360
        if A < 22 or A > 338 or 160 < A < 200: continue
        o.append("<path d='%s' fill='url(#st)' stroke='#2a2e34' stroke-width='.4'/>" % pathp(quad(R_OUT - 0.3, R_OUT + 3.4, a, 3.6, 3.4)))
    # the tower (a little lower, its flag inside the picture)
    tw = []
    tw.append("<path d='M42.6 4 L42.6 -10 L57.4 -10 L57.4 4Z' fill='url(#st)' stroke='#2a2e34' stroke-width='.45'/>")
    tw.append("<path d='M41.6 -10 L58.4 -10 L58.4 -13 L56 -13 L56 -11.4 L53.2 -11.4 L53.2 -13 L46.8 -13 L46.8 -11.4 L44 -11.4 L44 -13 L41.6 -13Z' fill='url(#st)' stroke='#2a2e34' stroke-width='.45'/>")
    tw.append("<path d='M42.6 -5 L57.4 -5 M42.6 0 L57.4 0 M47 -10 L47 -5 M53 -5 L53 0 M48 0 L48 4' stroke='#3a3e44' stroke-width='.3'/>")
    tw.append("<path d='M49 -1.6 L49 -6.4 Q50 -7.6 51 -6.4 L51 -1.6Z' fill='#1e1e24'/>")
    tw.append("<path d='M50 -13 L50 -22' stroke='#4a3a2a' stroke-width='.7' stroke-linecap='round'/>")
    tw.append("<path d='M50.3 -22 Q54 -21.6 57.4 -20 Q54 -18.4 50.3 -17.6Z' fill='#b8202a' stroke='#5a0a10' stroke-width='.35'/>"
             "<path d='M51.4 -21 L53.6 -19.6' stroke='#ffd23f' stroke-width='.5'/>")
    o.append("<g transform='translate(0 3.5)'>" + ''.join(tw) + '</g>')
    # the gate: an arch, its portcullis half up
    o.append("<path d='M41.6 103 L41.6 96 Q41.6 88.6 50 88.6 Q58.4 88.6 58.4 96 L58.4 103Z' fill='url(#st)' stroke='#2a2e34' stroke-width='.45'/>")
    o.append("<path d='M44.4 103 L44.4 96.4 Q44.4 91.6 50 91.6 Q55.6 91.6 55.6 96.4 L55.6 103Z' fill='#141418'/>")
    o.append("<path d='M46.2 92.6 L46.2 98.6 M48.1 91.8 L48.1 99 M50 91.6 L50 99.2 M51.9 91.8 L51.9 99 M53.8 92.6 L53.8 98.6 M44.6 95 L55.4 95 M44.4 97.6 L55.6 97.6' stroke='#8a7a5a' stroke-width='.45'/>")
    return ('#6a6e76', '', ('#f2f2f0', '#cfd2d6', '#1e2228', '#4a5058', '#7a1a2a'), d, o)


def moon():
    """The moon's phases round a night sky, a sleeping crescent on top"""
    d = [lin('ny', [(0, '#2a2e6a'), (1, '#12143a')]), band_light(),
         rad('mo', [(0, '#fffdf0'), (0.7, '#f4ecc8'), (1, '#d8cc98')], 0.7, 0.4, 0.35),
         "<mask id='cm' maskUnits='userSpaceOnUse' x='30' y='-30' width='40' height='40'><rect x='30' y='-30' width='40' height='40' fill='#000'/>"
         "<circle cx='50' cy='-6' r='8.4' fill='#fff'/><circle cx='54.4' cy='-8.6' r='7.4' fill='#000'/></mask>"]
    o = [base('url(#ny)', '#080a24')]
    for k in range(34):
        o.append(circ(*at(R_IN + 0.8 + 5.6 * h(k + 3), TAU * h(k * 7 + 2)), r=0.2 + 0.3 * h(k + 9), fill='#ffffff', extra=" opacity='%s'" % f(0.5 + 0.5 * h(k))))
    o.append(shade(0.45))
    offs = [None, 1.5, 1.0, 0.55, 0, -0.55, -1.0, -1.5]
    for k, off in enumerate(offs):
        a = math.radians(22.5 + 45 * k)
        x, y = at(47, a)
        r = 2.7
        s = g(x, y, math.degrees(a)) + circ(0, 0, r, 'url(#mo)', " stroke='#b8ac78' stroke-width='.25'")
        s += circ(-0.9, -0.6, 0.6, '#e0d6aa') + circ(0.8, 0.9, 0.45, '#e0d6aa') + circ(0.6, -1.3, 0.35, '#e0d6aa')
        if off is not None:
            s += "<circle cx='%s' cy='0' r='%s' fill='#1c1f50' opacity='.93'/>" % (f(off * r), f(r * 1.02))
        o.append(s + '</g>')
    o.append("<g mask='url(#cm)'><circle cx='50' cy='-6' r='8.4' fill='url(#mo)' stroke='#b8ac78' stroke-width='.5'/></g>")
    o.append("<path d='M44.2 -6.4 Q45.6 -5 47 -6.4' fill='none' stroke='#6a5a2a' stroke-width='.5' stroke-linecap='round'/>"
             "<path d='M44.4 -2.6 Q46 -1.6 47.4 -2.8' fill='none' stroke='#6a5a2a' stroke-width='.45' stroke-linecap='round'/>")
    o.append(circ(44.6, -4.2, 0.9, '#ffb0a0', " opacity='.6'"))
    for x, y, s in [(60, -13, 1.3), (63.6, -16, 1.0), (66.8, -18.4, 0.7)]:
        o.append("<path d='M%s L%s L%s L%s' fill='none' stroke='#e8e4ff' stroke-width='%s' stroke-linejoin='round'/>"
                 % (P(x - s, y - s), P(x + s, y - s), P(x - s, y + s), P(x + s, y + s), f(0.45 * s)))
    o.append(star4(14, 6, 1.8) + star4(90, 20, 1.4) + star4(92, 80, 1.6))
    return ('#1a1e4a', ' box-shadow:0 0 8px rgba(160,160,255,.45);', ('#1e2454', '#0c0f2a', '#fff6d8', '#c8c0f0', '#ffe9a0', 'rgba(255,255,255,.12)'), d, o)


FRAMES += [('igloo', igloo), ('knit', knit), ('bamboo', bamboo), ('honey', honey), ('sushi', sushi),
           ('mosaic', mosaic), ('celtic', celtic), ('origami', origami), ('chess', chess), ('music', music),
           ('mushroom', mushroom), ('lace', lace), ('egypt', egypt), ('anchor', anchor), ('butterfly', butterfly),
           ('artdeco', artdeco), ('rink', rink), ('gingerbread', gingerbread), ('castle', castle), ('moon', moon)]


# ------------------------------------------------------ ten more that move

ANIM_KEYS += """
@keyframes cfxFlicker{ 0%{ opacity:.7; transform:scale(.985); } 100%{ opacity:1; transform:scale(1.015); } }
@keyframes cfxGlow{ 0%{ opacity:.35; } 100%{ opacity:.95; } }
@keyframes cfxBurst{ 0%{ opacity:0; transform:scale(.7); } 25%{ opacity:1; } 70%{ opacity:1; transform:scale(1.04); } 100%{ opacity:0; transform:scale(1.1); } }
@keyframes cfxFlame{ 0%, 100%{ opacity:.55; transform:scale(.99); } 20%{ opacity:1; transform:scale(1.012); } 45%{ opacity:.7; transform:scale(1); } 70%{ opacity:1; transform:scale(1.008); } }
@keyframes cfxBob{ 0%{ opacity:1; transform:translateY(-1.3%); } 100%{ opacity:1; transform:translateY(1.3%); } }
@keyframes cfxChase{ 0%{ opacity:1; transform:none; } 100%{ opacity:1; transform:rotate(22.5deg); } }
@keyframes cfxFall{ 0%{ opacity:0; transform:translate(-.6%,-3.2%); } 22%{ opacity:1; } 50%{ transform:translate(.6%,0); } 78%{ opacity:1; } 100%{ opacity:0; transform:translate(-.3%,3.2%); } }
@keyframes cfxWaddle{ 0%{ opacity:1; transform:rotate(0); } 100%{ opacity:1; transform:rotate(360deg); } }"""

ENTER = 'pfxPop .55s .15s cubic-bezier(.3,1.6,.5,1) both'

def burst(x, y, r, col, n=14):
    o = ''
    for k in range(n):
        a = TAU * k / n
        x1, y1 = x + r * math.sin(a), y - r * math.cos(a)
        o += "<path d='M%s L%s' stroke='%s' stroke-width='.7' stroke-linecap='round'/>" % (P(x + 0.35 * r * math.sin(a), y - 0.35 * r * math.cos(a)), P(x1, y1), col)
        o += circ(x1, y1, 0.75, '#ffffff')
    return circ(x, y, r * 0.5, col, " opacity='.25'") + o + circ(x, y, 1, '#ffffff')

def fireworks():
    d = [lin('fw', [(0, '#1c2050'), (1, '#070918')]), band_light()]
    st = ["<path fill-rule='evenodd' d='%s' fill='url(#fw)' stroke='#02030e' stroke-width='.5'/>" % ring(R_OUT, R_IN)]
    for k in range(30):
        st.append(circ(*at(R_IN + 1 + 6 * h(k + 4), TAU * h(k * 5 + 3)), r=0.25 + 0.3 * h(k), fill='#ffffff', extra=" opacity='%s'" % f(0.4 + 0.6 * h(k + 8))))
    for k, col in enumerate(['#ff5a7a', '#ffd23f', '#5ad0ff', '#7aff8a', '#c07aff', '#ff9a3a']):
        a = TAU * (k + 0.5) / 6
        st.append("<path d='M%s L%s' stroke='%s' stroke-width='.5' stroke-dasharray='.8 .8' opacity='.8'/>" % (P(*at(R_IN + 0.8, a)), P(*at(R_OUT - 0.8, a + 0.08)), col))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.5'/>" % ring(R_OUT, R_IN))
    B = burst(*at(62, math.radians(30)), r=7, col='#ff5a7a') + burst(*at(64, math.radians(150)), r=6, col='#5ad0ff') + burst(*at(62, math.radians(260)), r=6.5, col='#ffd23f')
    C = burst(*at(63, math.radians(330)), r=6.4, col='#7aff8a') + burst(*at(62, math.radians(95)), r=5.6, col='#c07aff') + burst(*at(64, math.radians(205)), r=6, col='#ff9a3a')
    A = burst(50, 50, 30, '#ffe680', 24)
    return dict(bg='#0e1030', extra=' box-shadow:0 0 10px rgba(255,120,200,.45);', hero=('#1a1e4a', '#070918', '#ffffff', '#ffd8f0', '#ff5a7a', 'rgba(255,255,255,.12)'),
                defs=d, still=st, rest=[B],
                a=('', A, 'pfxFlash .9s ease-out both'),
                c=('', C, 'cfxBurst 2.8s 1.6s ease-out infinite'),
                b=('', B, 'cfxBurst 2.8s .2s ease-out infinite'),
                enter=ENTER)

def snowglobe():
    d = [rad('gl', [(0, '#ffffff'), (0.7, '#d4ecfb'), (1, '#8cc4e8')], 0.8, 0.35, 0.3), band_light(), lin('wb', [(0, '#a8703a'), (1, '#5a3412')], 0, 1),
         lin('gp', [(0, '#fff0b0'), (1, '#b8841a')], 0, 1)]
    st = ["<path fill-rule='evenodd' d='%s' fill='url(#gl)' opacity='.92' stroke='#6a9ac0' stroke-width='.5'/>" % ring(R_OUT, R_IN)]
    st.append(arc(48.6, math.radians(-70), math.radians(-15), '#ffffff', 1.3, " stroke-linecap='round' opacity='.9'"))
    st.append(arc(48.6, math.radians(-8), math.radians(2), '#ffffff', 1.3, " stroke-linecap='round' opacity='.9'"))
    st.append(arc(45, math.radians(110), math.radians(150), '#ffffff', 0.7, " stroke-linecap='round' opacity='.7'"))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.45'/>" % ring(R_OUT, R_IN))
    st.append("<path d='M33 97 L67 97 L71 108 L29 108Z' fill='url(#wb)' stroke='#3a200a' stroke-width='.5'/>"
              "<path d='M29 108 L71 108 L71 110.4 L29 110.4Z' fill='#4a2a0e'/><rect x='43' y='100.6' width='14' height='4.2' rx='.8' fill='url(#gp)' stroke='#6a4a0a' stroke-width='.35'/>"
              "<path d='M45 102.7 L55 102.7' stroke='#8a6010' stroke-width='.4'/>")
    def snow(seed, n):
        return ''.join(circ(*at(R_IN + 1 + 5.6 * h(k + seed), TAU * h(k * 3 + seed)), r=0.45 + 0.55 * h(k + seed + 5), fill='#ffffff', extra=" stroke='#b8d8ee' stroke-width='.15'") for k in range(n))
    B = snow(10, 30)
    def fall(seed, n):                     # inside the glass: still in it 6 above and 6 below
        o, k, j = [], 0, 0
        while len(o) < n and j < 400:
            x, y = 12 + 76 * h(j * 3 + seed), 14 + 72 * h(j * 5 + seed + 1)
            j += 1
            if math.hypot(x - 50, y - 6 - 50) > R_IN - 2.4 or math.hypot(x - 50, y + 6 - 50) > R_IN - 2.4: continue
            r = 0.8 + 0.9 * h(j + seed + 7)
            if len(o) % 4 == 0:
                o.append(flake(x, y, r=r * 1.5))
            else:
                o.append(circ(x, y, r, '#ffffff', " stroke='#8fb4d0' stroke-width='.25' opacity='.95'"))
        return ''.join(o)
    FA, FB = fall(11, 20), fall(77, 20)
    A = flake_bits(16, 5, 40, 75, (1.6, 3))
    return dict(bg='#a8d4f0', extra=' box-shadow:0 0 10px rgba(200,235,255,.7);', hero=('#f4fbff', '#cfe8f8', '#16324a', '#4a6f8c', '#7fb4dc'),
                defs=d, still=st, rest=[B],
                a=('', A, 'pfxSwirl 1.3s ease-out both'),
                c=('', FB, 'cfxFall 3.2s 1.6s linear infinite'),
                b=('', FA, 'cfxFall 3.2s linear infinite'),
                enter=ENTER)

def horse(x, y, s, flip=1):
    return (g(x, y, 0, s) + "<g transform='scale(%d 1)'>" % flip
            + "<path d='M0 -9 L0 9' stroke='url(#gp2)' stroke-width='.8'/><path d='M0 -9 L0 -3 M0 3 L0 9' stroke='#fff0b0' stroke-width='.35' stroke-dasharray='.8 .8'/>"
            "<path d='M-4 0.6 Q-4.4 -2 -1 -2.4 L2.4 -2.4 Q3.2 -4.6 3.6 -6.4 L5.6 -6.6 Q6.6 -5.6 5.6 -4.6 L4.8 -4.4 Q4.6 -1.6 3.8 0.4 Q3 1.8 0 1.8 L-2.6 1.8 Q-4 1.8 -4 0.6Z' fill='#ffffff' stroke='#4a2a4a' stroke-width='.35'/>"
            "<path d='M-3.2 1.6 L-4.4 4.4 M-1.6 1.8 L-1.4 4.6 M2 1.6 L3.6 3.8 M3.2 1 L5 2.6' stroke='#4a2a4a' stroke-width='.6' stroke-linecap='round'/>"
            "<path d='M3.4 -6.2 Q2.4 -5.4 2 -3.2 Q1.6 -4.6 2.6 -6.4Z M-4 0 Q-6 0 -6.2 2.4' fill='none' stroke='#ff7aa8' stroke-width='.7' stroke-linecap='round'/>"
            "<path d='M-1.6 -2.4 L1.6 -2.4 L1.2 -.6 L-1.2 -.6Z' fill='#3a8ae8'/>" + circ(4.6, -5.6, 0.3, '#1e1e24') + '</g></g>')

def carousel():
    d = [band_light(), lin('gp2', [(0, '#fff0b0'), (1, '#b8841a')]), lin('cn', [(0, '#ff6a7a'), (1, '#b81e30')], 0, 1)]
    st = []
    n = 24
    for i in range(n):
        st.append("<path d='%s' fill='%s'/>" % (sector(R_OUT, R_IN, TAU * i / n, TAU * (i + 1) / n), '#e8304a' if i % 2 else '#fff6ea'))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.5' stroke='#8a1020' stroke-width='.5'/>" % ring(R_OUT, R_IN))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#gp2)'/>" % ring(R_OUT, R_OUT - 1))
    # the canopy on top
    st.append("<path d='M36 4 L50 -10 L64 4Z' fill='url(#cn)' stroke='#6a0a14' stroke-width='.45'/>"
              "<path d='M50 -10 L45 4 M50 -10 L55 4' stroke='#fff6ea' stroke-width='1.6'/>"
              + ''.join("<path d='M%s 4 Q%s 6.6 %s 4' fill='%s' stroke='#6a0a14' stroke-width='.3'/>" % (f(x), f(x + 1.75), f(x + 3.5), '#e8304a' if k % 2 else '#fff6ea') for k, x in enumerate([36 + 3.5 * j for j in range(8)]))
              + "<path d='M50 -10 L50 -15' stroke='#8a6010' stroke-width='.5'/><path d='M50.2 -15 L54 -13.8 L50.2 -12.6Z' fill='#3a8ae8'/>")
    horses = ''.join(horse(x, y, 1.05, fl) for x, y, fl in [(5, 50, 1), (95, 50, -1), (18, 86, 1), (82, 86, -1)])
    def bulbs(par):
        return ''.join(circ(*at(R_OUT - 0.5, TAU * (k + 0.25) / 32), r=0.95, fill='#fff2a0', extra=" stroke='#b8841a' stroke-width='.25'") for k in range(32) if k % 2 == par)
    glow = rad('bg2', [(0, '#fff6c0'), (1, '#fff6c000')], 0.5, 0.5, 0.5)
    def glows(par):
        return ''.join(circ(*at(R_OUT - 0.5, TAU * (k + 0.25) / 32), r=2.4, fill='url(#bg2)') for k in range(32) if k % 2 == par) + bulbs(par)
    A = ''.join(("<rect x='-.8' y='-.4' width='1.6' height='.8' transform='translate(%s) rotate(%s)' fill='%s'/>" % (P(*at(50 + 30 * h(k), TAU * h(k * 3))), f(360 * h(k + 5)), ['#ff5a7a', '#ffd23f', '#5ad0ff', '#7aff8a'][k % 4])) for k in range(30))
    return dict(bg='#e8304a', extra=' box-shadow:0 0 9px rgba(255,210,120,.55);', hero=('#fff6ea', '#ffd0d6', '#4a0a14', '#8a3a44', '#e8304a'),
                defs=d, still=st + [bulbs(0), bulbs(1)], rest=[horses],
                a=('', A, 'pfxBloom 1s ease-out both'),
                c=(glow, glows(1), 'cfxChase .9s steps(2) infinite'),
                b=(lin('gp2', [(0, '#fff0b0'), (1, '#b8841a')]), horses, 'cfxBob .8s ease-in-out infinite alternate'),
                enter=ENTER)

def disco():
    d = [band_light(), rad('db', [(0, '#ffffff'), (0.6, '#b8c0cc'), (1, '#5a6270')], 0.7, 0.35, 0.3)]
    TS = ['#ffffff', '#e0e6ee', '#b8c2ce', '#8c96a4', '#d0d8e2']
    d += ["<rect id='t%d' x='-1' y='-1' width='2' height='2' fill='%s' stroke='#3a404a' stroke-width='.18'/>" % (k, c) for k, c in enumerate(TS)]
    st = ["<path fill-rule='evenodd' d='%s' fill='#4a5260' stroke='#1e222a' stroke-width='.5'/>" % ring(R_OUT, R_IN), '<g%s>' % XL]
    for row, r in enumerate([44.6, 47, 49.4]):
        n = int(TAU * r / 2.4)
        for i in range(n):
            v = h(i * 7 + row * 31)
            a = TAU * (i + 0.5 * row) / n
            st.append(use('t0' if v > 0.85 else 't%d' % (1 + int(v * 4) % 4), *at(r, a), a=math.degrees(a)))
    st.append('</g>')
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.45'/>" % ring(R_OUT, R_IN))
    st.append("<path d='M50 -14 L50 -3' stroke='#8a929e' stroke-width='.5'/>")
    st.append(circ(50, 1.6, 5.6, 'url(#db)', " stroke='#2a2e36' stroke-width='.4'"))
    st.append("<g opacity='.55' stroke='#3a404a' stroke-width='.25' fill='none'>" + ''.join("<ellipse cx='50' cy='1.6' rx='%s' ry='5.6'/>" % f(rx) for rx in (1.6, 3.4, 4.8)) + ''.join("<path d='M%s L%s'/>" % (P(50 - math.sqrt(max(0, 5.6 ** 2 - (y - 1.6) ** 2)), y), P(50 + math.sqrt(max(0, 5.6 ** 2 - (y - 1.6) ** 2)), y)) for y in (-2.4, 0, 1.6, 3.2, 5.2)) + '</g>')
    st.append(star4(48, -0.6, 1.6))
    cols = ['#ff5ad0', '#5ad0ff', '#7aff8a', '#ffd23f', '#c07aff', '#ff7a5a']
    def spots(seed, n, rr=(56, 68)):
        return ''.join(circ(*at(rr[0] + (rr[1] - rr[0]) * h(k + seed), TAU * (k + h(k + seed)) / n), r=1.1 + 0.9 * h(k + seed + 4), fill=cols[k % 6], extra=" opacity='.85'") for k in range(n))
    sparks = ''.join(star4(*at(R_IN + 1 + 5 * h(k + 3), TAU * (k + 0.3) / 10), r=1.6) for k in range(10))
    def throw(seed, n):                    # spots of light all over, the portrait too
        return ''.join(circ(*at(10 + 66 * h(k + seed), TAU * (k + h(k + seed + 2)) / n), r=1.5 + 1.5 * h(k + seed + 4), fill=cols[k % 6], extra=" opacity='.62'") for k in range(n))
    return dict(bg='#6a7280', extra=' box-shadow:0 0 10px rgba(255,120,220,.5);', hero=('#2a2236', '#0e0a16', '#ffffff', '#ffd0f4', '#ff5ad0', 'rgba(255,255,255,.12)'),
                defs=d, still=st + [sparks], rest=[spots(3, 12)],
                a=('', spots(40, 24, (45, 80)), 'pfxFlash 1s ease-out both'),
                c=('', throw(21, 26), 'pfxIn .5s .4s both, pfxSpin 7s .4s linear infinite'),
                b=('', throw(3, 26), 'pfxIn .5s .3s both, cfxSpinR 5s .3s linear infinite'),
                enter=ENTER)

def penguin(x, y, a, s=1):
    return (g(x, y, a, s) + "<ellipse cx='0' cy='-3.4' rx='2.5' ry='3.6' fill='#1e2430' stroke='#0a0e14' stroke-width='.3'/>"
            "<ellipse cx='0' cy='-2.8' rx='1.6' ry='2.8' fill='#ffffff'/>" + circ(0, -6.4, 1.9, '#1e2430')
            + "<ellipse cx='0' cy='-6' rx='1.2' ry='1' fill='#ffffff'/>" + circ(-0.5, -6.6, 0.3, '#0a0e14') + circ(0.5, -6.6, 0.3, '#0a0e14')
            + "<path d='M-.6 -5.8 L0 -4.9 L.6 -5.8Z' fill='#ff9a2a'/><path d='M-1.6 .1 L-.4 .1 L-1 -.6Z M1.6 .1 L.4 .1 L1 -.6Z' fill='#ff9a2a'/>"
            "<path d='M-2.4 -4.6 Q-3.4 -2.6 -2.6 -1.4 M2.4 -4.6 Q3.4 -2.6 2.6 -1.4' fill='none' stroke='#1e2430' stroke-width='.8' stroke-linecap='round'/></g>")

def penguins():
    d = [lin('pi', [(0, '#ffffff'), (1, '#c4e0f2')]), band_light()]
    st = ["<path fill-rule='evenodd' d='%s' fill='url(#pi)' stroke='#7fa6c4' stroke-width='.5'/>" % ring(R_OUT, R_IN),
          "<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.55'/>" % ring(R_OUT, R_IN)]
    for k in range(18):
        a = TAU * k / 18
        st.append("<path d='M%s L%s L%sZ' fill='#ffffff' stroke='#a8c8e0' stroke-width='.25'/>" % (P(*at(R_IN + 0.4, a)), P(*at(R_IN - 2.2, a + 0.04)), P(*at(R_IN + 0.4, a + 0.08))))
    for k in range(24):
        a = TAU * (k + 0.5) / 24
        st.append("<ellipse cx='0' cy='0' rx='.5' ry='.75' transform='translate(%s) rotate(%s)' fill='#9cc0d8' opacity='.6'/>" % (P(*at(47 + (0.8 if k % 2 else -0.8), a)), deg(a + math.pi / 2)))
    P8 = ''.join(penguin(*at(R_OUT - 0.4, TAU * k / 7 + 0.2), a=math.degrees(TAU * k / 7 + 0.2), s=1.55) for k in range(7))
    C = flake_bits(12, 21, 58, 70, (1, 1.8))
    A = ''.join(penguin(*at(R_OUT - 0.4, TAU * k / 7 + 0.2), a=math.degrees(TAU * k / 7 + 0.2), s=2.1) for k in range(7))
    return dict(bg='#c4e0f2', extra=' box-shadow:0 0 8px rgba(180,220,255,.6);', hero=('#f4faff', '#cfe4f2', '#16324a', '#4a6f8c', '#ff9a2a'),
                defs=d, still=st, rest=[P8],
                a=('', A, 'pfxBurst .8s ease-out both'),
                c=('', C, 'pfxIn .6s .5s both, cfxSpinR 9s .5s linear infinite'),
                b=('', P8, 'pfxIn .4s .3s both, cfxWaddle 12s .3s steps(96) infinite'),
                enter=ENTER)

def candles():
    d = [lin('cw', [(0, '#fffaf0'), (1, '#e8dcc0')]), lin('hl', [(0, '#3aa04a'), (1, '#0e5a1c')]), band_light(),
         lin('fl', [(0, '#fff8c0'), (0.5, '#ffc83a'), (1, '#ff6a1a')], 0, 1)]
    st = ["<path fill-rule='evenodd' d='%s' fill='#1e3a24' stroke='#0a1a0e' stroke-width='.5'/>" % ring(R_OUT, R_IN)]
    for k in range(20):
        a = TAU * (k + 0.5) / 20
        st.append(holly(*at(R_IN + 0.6, a), L=6.4, a=math.degrees(a) + 70))
    for k in range(10):
        st.append(circ(*at(47.4, TAU * k / 10 + 0.15), r=0.9, fill='#d8202a', extra=" stroke='#6a0a0a' stroke-width='.25'"))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.45'/>" % ring(R_OUT, R_IN))
    tips = []
    for k in range(8):
        a = TAU * k / 8
        x, y = at(R_OUT - 1, a)
        hgt = 7.6 if k % 2 else 9.6
        st.append(g(x, y, math.degrees(a)) + "<rect x='-2.1' y='-%s' width='4.2' height='%s' rx='.6' fill='url(#cw)' stroke='#a89878' stroke-width='.35'/>" % (f(hgt), f(hgt))
                  + "<path d='M-2.1 -%s Q-2.1 -%s -1.2 -%s Q-.6 -%s -.3 -%s' fill='none' stroke='#fffdf6' stroke-width='.8'/>" % (f(hgt - 0.2), f(hgt - 1.8), f(hgt - 2.8), f(hgt - 1.4), f(hgt - 0.2))
                  + "<path d='M0 -%s L0 -%s' stroke='#2a1a0a' stroke-width='.35'/></g>" % (f(hgt), f(hgt + 0.9)))
        tips.append((a, R_OUT - 1 + hgt + 0.9))
    def flames(s=1.5):
        return ''.join(g(*at(r, a), math.degrees(a), s) + "<path d='M0 0 C-1.4 -1 -1.2 -3 0 -4.6 C1.2 -3 1.4 -1 0 0Z' fill='url(#fl)'/>"
                       "<path d='M0 -.4 C-.5 -1 -.4 -2 0 -2.6 C.4 -2 .5 -1 0 -.4Z' fill='#ffffff' opacity='.9'/></g>" for a, r in tips)
    halo = rad('hal', [(0, '#ffd870'), (1, '#ffd87000')], 0.5, 0.5, 0.5)
    H = ''.join(circ(*at(r + 3.2, a), r=6.4, fill='url(#hal)') for a, r in tips)
    fdef = lin('fl', [(0, '#fff8c0'), (0.5, '#ffc83a'), (1, '#ff6a1a')], 0, 1)
    sparks = ''.join(star4(*at(54 + 18 * h(k), TAU * h(k * 3 + 1)), r=1 + 1.4 * h(k + 2), col='#fff2b0') for k in range(16))
    return dict(bg='#1e3a24', extra=' box-shadow:0 0 10px rgba(255,200,90,.55);', hero=('#fff8ea', '#f2dcb0', '#2a1a08', '#6a4a20', '#d8202a'),
                defs=d, still=st, rest=[flames()],
                a=('', sparks, 'pfxBloom .9s ease-out both'),
                c=(halo, H, 'cfxGlow 1s ease-in-out infinite alternate'),
                b=(fdef, flames(), 'cfxFlame .7s linear infinite'),
                enter=ENTER)

def radar():
    d = [rad('rs', [(0, '#0e5a2a'), (1, '#03200c')], 0.7, 0.5, 0.5), band_light(), lin('bz2', [(0, '#e8ecf0'), (0.5, '#8a929a'), (1, '#3a4048')])]
    st = ["<path fill-rule='evenodd' d='%s' fill='#04240e' stroke='#010a04' stroke-width='.5'/>" % ring(R_OUT, R_IN)]
    st.append(circ(50, 50, 47, 'none', " stroke='#2aff7a' stroke-width='.25' opacity='.5'"))
    for k in range(12):
        st.append("<path d='M%s L%s' stroke='#2aff7a' stroke-width='.22' opacity='.45'/>" % (P(*at(R_IN + 0.6, TAU * k / 12)), P(*at(R_OUT - 1.2, TAU * k / 12))))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bz2)'/>" % ring(R_OUT, R_OUT - 1.2))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bz2)'/>" % ring(R_IN + 0.8, R_IN))
    for k in range(4):
        st.append(circ(*at(R_OUT - 0.6, TAU * k / 4 + math.pi / 4), r=0.55, fill='#3a4048'))
    sweep = ''.join("<path d='%s' fill='#2aff7a' opacity='%s'/>" % (sector(R_OUT - 1.2, R_IN + 0.8, -0.05 * (j + 1), -0.05 * j), f(0.7 * (1 - j / 12) ** 1.6)) for j in range(12))
    sweep += "<path d='M%s L%s' stroke='#b8ffd0' stroke-width='.5'/>" % (P(*at(R_IN + 0.8, 0)), P(*at(R_OUT - 1.2, 0)))
    blipdef = rad('bp', [(0, '#d8ffe4'), (0.4, '#2aff7a'), (1, '#2aff7a00')], 0.5, 0.5, 0.5)
    blips = ''.join(circ(*at(R_IN + 1.6 + 4 * h(k + 4), TAU * h(k * 5 + 2)), r=2, fill='url(#bp)') for k in range(5))
    pings = ''.join(circ(50, 50, r, 'none', " stroke='#2aff7a' stroke-width='.6' opacity='%s'" % f(op)) for r, op in [(56, .8), (62, .5), (68, .3)])
    return dict(bg='#04240e', extra=' box-shadow:0 0 10px rgba(40,255,120,.45);', hero=('#0e2a18', '#03120a', '#d8ffe4', '#7aeaa0', '#2aff7a', 'rgba(255,255,255,.1)'),
                defs=d, still=st + [sweep], rest=[],
                a=('', pings, 'pfxFlash 1s ease-out both'),
                c=(blipdef, blips, 'cfxBlink 3s .8s ease-in-out infinite'),
                b=('', sweep, 'pfxRadar 3s linear infinite'),
                enter=ENTER)

def jelly(x, y, s, col, a=0):
    return (g(x, y, a, s) + "<path d='M-4 0 Q-4 -6 0 -6 Q4 -6 4 0 Q3 .8 2 0 Q1 .8 0 0 Q-1 .8 -2 0 Q-3 .8 -4 0Z' fill='%s' opacity='.82' stroke='#ffffff' stroke-width='.3'/>" % col
            + "<path d='M-2.4 -3.6 Q-1.4 -5 0 -5.2' fill='none' stroke='#ffffff' stroke-width='.5' opacity='.8'/>"
            + ''.join("<path d='M%s .2 Q%s 2.6 %s 4.4 Q%s 6.4 %s 8' fill='none' stroke='%s' stroke-width='.4' opacity='.8'/>" % (f(tx), f(tx + 0.9), f(tx), f(tx - 0.9), f(tx), col) for tx in (-2.6, -0.9, 0.9, 2.6))
            + '</g>')

def jellyfish():
    d = [lin('oc', [(0, '#0e3a7a'), (1, '#031030')], 0, 1), band_light()]
    st = ["<path fill-rule='evenodd' d='%s' fill='url(#oc)' stroke='#010820' stroke-width='.5'/>" % ring(R_OUT, R_IN)]
    for k in range(20):
        st.append(circ(*at(R_IN + 1 + 5.6 * h(k + 2), TAU * h(k * 3 + 7)), r=0.3 + 0.4 * h(k), fill='none', extra=" stroke='#a8e0ff' stroke-width='.2' opacity='.7'"))
    for k in range(10):
        a = math.radians(140 + 8 * k)
        st.append("<path d='M%s Q%s %s' fill='none' stroke='#2a8a6a' stroke-width='.6' stroke-linecap='round'/>" % (P(*at(R_IN + 0.5, a)), P(*at(47.5, a + 0.05)), P(*at(R_OUT + 1.5, a - 0.02))))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.5'/>" % ring(R_OUT, R_IN))
    B = jelly(*at(63, math.radians(40)), s=1.6, col='#ff8ad8') + jelly(*at(64, math.radians(230)), s=1.35, col='#8ad8ff')
    C = jelly(*at(63, math.radians(320)), s=1.5, col='#c0a0ff') + jelly(*at(65, math.radians(130)), s=1.3, col='#7affd8')
    bub = ''.join(circ(*at(55 + 20 * h(k + 3), TAU * h(k * 7)), r=0.6 + 1.2 * h(k + 1), fill='none', extra=" stroke='#c8f0ff' stroke-width='.35'") for k in range(18))
    return dict(bg='#082a5a', extra=' box-shadow:0 0 10px rgba(140,200,255,.5);', hero=('#0e2a5a', '#031030', '#e8f6ff', '#a8d8ff', '#ff8ad8', 'rgba(255,255,255,.12)'),
                defs=d, still=st, rest=[B, C],
                a=('', bub, 'pfxBloom 1s ease-out both'),
                c=('', C, 'cfxRise 4.4s 2.2s ease-in-out infinite'),
                b=('', B, 'cfxRise 4.4s .2s ease-in-out infinite'),
                enter=ENTER)

def balloon(x, y, s, col, dk):
    return (g(x, y, 0, s) + "<path d='M0 4.6 Q-1 6.8 .6 8.6 Q1.8 10.4 .4 12.4' fill='none' stroke='#6a6a7a' stroke-width='.3'/>"
            "<path d='M0 4.6 C-4.6 3.6 -4.6 -5.6 0 -5.6 C4.6 -5.6 4.6 3.6 0 4.6Z' fill='%s' stroke='%s' stroke-width='.35'/>" % (col, dk)
            + "<path d='M-.7 4.4 L.7 4.4 L0 5.4Z' fill='%s'/>" % dk
            + "<ellipse cx='-1.4' cy='-2.6' rx='.8' ry='1.5' transform='rotate(25 -1.4 -2.6)' fill='#ffffff' opacity='.6'/></g>")

def balloons():
    d = [lin('sk', [(0, '#bfe6ff'), (1, '#6ab8ee')], 0, 1), band_light()]
    st = ["<path fill-rule='evenodd' d='%s' fill='url(#sk)' stroke='#3a7aaa' stroke-width='.5'/>" % ring(R_OUT, R_IN)]
    for k in range(7):
        a = TAU * (k + 0.3) / 7
        x, y = at(47, a)
        st.append(g(x, y, math.degrees(a)) + ''.join(circ(cx, cy, r, '#ffffff', " opacity='.95'") for cx, cy, r in [(-2, 0.6, 1.6), (0, -0.2, 2.1), (2.2, 0.6, 1.5), (0.4, 1.2, 1.6)]) + '</g>')
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.45'/>" % ring(R_OUT, R_IN))
    cols = [('#ff5a6a', '#a81a2a'), ('#ffd23f', '#a8841a'), ('#5ab0ff', '#1a5aa8'), ('#7ae07a', '#2a8a2a'), ('#c07aff', '#6a2aa8'), ('#ff9a3a', '#a8541a')]
    B = ''.join(balloon(*at(R_OUT + 11, math.radians(A)), s=1.6, col=c[0], dk=c[1]) for A, c in zip([20, 140, 250], cols[:3]))
    C = ''.join(balloon(*at(R_OUT + 12, math.radians(A)), s=1.5, col=c[0], dk=c[1]) for A, c in zip([75, 200, 315], cols[3:]))
    A = ''.join(("<rect x='-.8' y='-.4' width='1.6' height='.8' transform='translate(%s) rotate(%s)' fill='%s'/>" % (P(*at(50 + 28 * h(k), TAU * h(k * 3 + 2))), f(360 * h(k + 5)), cols[k % 6][0])) for k in range(30))
    return dict(bg='#8ccaf2', extra=' box-shadow:0 0 8px rgba(160,210,255,.6);', hero=('#f2faff', '#cfe8fb', '#12304a', '#4a6a8a', '#ff5a6a'),
                defs=d, still=st, rest=[B, C],
                a=('', A, 'pfxBloom 1s ease-out both'),
                c=('', C, 'cfxRise 5s 2.5s ease-in-out infinite'),
                b=('', B, 'cfxRise 5s 0s ease-in-out infinite'),
                enter=ENTER)

def lava():
    d = [lin('bs', [(0, '#3a3236'), (1, '#141014')]), band_light(), rad('lv', [(0, '#fff2a0'), (0.4, '#ff8a1a'), (1, '#c8200a')], 0.7, 0.5, 0.4)]
    st = ["<path fill-rule='evenodd' d='%s' fill='url(#bs)' stroke='#000000' stroke-width='.5'/>" % ring(R_OUT, R_IN)]
    cracks = []
    for k in range(16):
        a = TAU * (k + 0.4 * h(k)) / 16
        pts = [at(R_IN + 0.3, a)]
        for j in range(1, 5):
            pts.append(at(R_IN + 0.3 + j * 1.75, a + 0.04 * (h(k * 5 + j) - 0.5) * 3))
        dd = pathp(pts, close=False)
        cracks.append(dd)
        st.append("<path d='%s' fill='none' stroke='#ff6a1a' stroke-width='.9' stroke-linejoin='round'/><path d='%s' fill='none' stroke='#ffe08a' stroke-width='.35'/>" % (dd, dd))
    st.append(arc(47, 0.2, 1.4, '#ff6a1a', 0.7) + arc(46, 3.4, 4.4, '#ff6a1a', 0.7))
    st.append("<path fill-rule='evenodd' d='%s' fill='url(#bl)' opacity='.4'/>" % ring(R_OUT, R_IN))
    st.append("<path d='M38 99 Q42 104 46 101 Q50 108 54 101 Q58 104 62 99Z' fill='url(#lv)' stroke='#8a1a08' stroke-width='.4'/>")
    glowdef = "<radialGradient id='lg' cx='50' cy='50' r='72' gradientUnits='userSpaceOnUse'><stop offset='.58' stop-color='#ff6a1a' stop-opacity='0'/><stop offset='.68' stop-color='#ff6a1a' stop-opacity='.55'/><stop offset='.85' stop-color='#ff3a0a' stop-opacity='0'/></radialGradient>"
    G = circ(50, 50, 72, 'url(#lg)')
    lvdef = rad('lv', [(0, '#fff2a0'), (0.4, '#ff8a1a'), (1, '#c8200a')], 0.7, 0.5, 0.4)
    blobs = ''.join(circ(*at(R_OUT + 4 + 8 * h(k + 2), TAU * (k + 0.5 * h(k)) / 9), r=1 + 1.3 * h(k + 6), fill='url(#lv)') for k in range(9))
    sparks = ''.join(circ(*at(54 + 22 * h(k + 1), TAU * h(k * 5)), r=0.5 + 0.8 * h(k + 3), fill='#ffd86a') for k in range(22))
    return dict(bg='#241c20', extra=' box-shadow:0 0 12px rgba(255,100,20,.6);', hero=('#2a1a14', '#0e0806', '#fff0d8', '#ffb87a', '#ff6a1a', 'rgba(255,255,255,.1)'),
                defs=d, still=st, rest=[blobs],
                a=('', sparks, 'pfxFlash .9s ease-out both'),
                c=(glowdef, G, 'cfxGlow 1.8s ease-in-out infinite alternate'),
                b=(lvdef, blobs, 'cfxRise 3s ease-in-out infinite'),
                enter=ENTER)


ANIM += [('fireworks', fireworks), ('snowglobe', snowglobe), ('carousel', carousel), ('disco', disco), ('penguins', penguins),
         ('candles', candles), ('radar', radar), ('jellyfish', jellyfish), ('balloons', balloons), ('lava', lava)]



# ------------------------------------- more detail on the thirty (17 Dec 2026)
# (the owner: "fa-le mai detalizate"): each its own things added on top
# (under, the main drawing, over), as the first twenty's *_more.

def anim_more(fn, ex):
    def built():
        F = dict(fn())
        d2, under, over = ex()
        F['defs'] = F['defs'] + d2
        F['still'] = under + F['still'] + over
        return F
    return built

def glow_def(id, col):
    return rad(id, [(0, col), (1, col + '00')], 0.5, 0.5, 0.5)

def ladybug(x, y, a, s=1):
    return (g(x, y, a, s) + "<ellipse cx='0' cy='0' rx='2' ry='2.4' fill='#e8202a' stroke='#3a0404' stroke-width='.3'/>"
            "<path d='M0 -2.4 L0 2.4' stroke='#1a0a0a' stroke-width='.3'/>" + circ(0, -2.5, 1, '#1a0a0a')
            + ''.join(circ(px, py, 0.45, '#1a0a0a') for px, py in [(-1, -0.8), (1, -0.8), (-1.1, 1), (1.1, 1), (0, 0.2)])
            + circ(-0.7, -1.4, 0.35, '#ffffff', " opacity='.7'") + '</g>')

def flower5(x, y, r, petal, core, edge):
    return (''.join("<ellipse cx='%s' cy='%s' rx='%s' ry='%s' transform='rotate(%s %s %s)' fill='%s' stroke='%s' stroke-width='.25'/>"
                    % (f(x + r * 0.62 * math.sin(k * 1.2566)), f(y - r * 0.62 * math.cos(k * 1.2566)), f(r * 0.42), f(r * 0.62),
                       f(k * 72), f(x + r * 0.62 * math.sin(k * 1.2566)), f(y - r * 0.62 * math.cos(k * 1.2566)), petal, edge) for k in range(5))
            + circ(x, y, r * 0.36, core, " stroke='%s' stroke-width='.2'" % edge))

def igloo_more():
    d = [glow_def('lw', '#ffc85a')]
    over = []
    # warm light in the doorway, a lantern on a post beside it
    over.append("<ellipse cx='50' cy='104.6' rx='5.2' ry='2' fill='#ffb84a' opacity='.6'/><path d='M45.4 104.4 Q50 99.6 54.6 104.4' fill='none' stroke='#ffd27a' stroke-width='.4' opacity='.7'/>")
    over.append(circ(33.6, 98.6, 5, 'url(#lw)') + "<path d='M31.6 106 L31.6 96.4 L34.4 96.4' fill='none' stroke='#4a3a2a' stroke-width='.6' stroke-linecap='round'/>"
                "<rect x='32.6' y='97' width='2.4' height='3.2' rx='.4' fill='#ffd27a' stroke='#4a3a2a' stroke-width='.35'/><path d='M32.4 97 L35.2 97 L33.8 95.8Z' fill='#4a3a2a'/>")
    # drifts heaped on the ring, sparkles on the ice, small icicles under it
    for A, w in [(128, 7), (232, 8), (300, 5)]:
        a = math.radians(A)
        x, y = at(R_OUT + 0.6, a)
        over.append(g(x, y, A) + "<path d='M-%s 1 Q-%s -2.6 0 -2.8 Q%s -2.6 %s 1Z' fill='#ffffff' stroke='#b6d2e4' stroke-width='.3'/>"
                    "<path d='M-%s -.4 Q0 -1.6 %s -.6' fill='none' stroke='#d6e8f4' stroke-width='.4'/></g>" % (f(w), f(w * 0.6), f(w * 0.6), f(w), f(w * 0.6), f(w * 0.6)))
    for A in (35, 75, 160, 250, 330):
        over.append(star4(*at(48.4, math.radians(A)), r=1.3))
    for A in (60, 110, 250, 290):
        a = math.radians(A)
        p0, p1, p2 = at(R_IN + 0.3, a - 0.03), at(R_IN - 2.6, a), at(R_IN + 0.3, a + 0.03)
        over.append("<path d='M%s L%s L%sZ' fill='#eef8ff' stroke='#9cc4de' stroke-width='.25'/>" % (P(*p0), P(*p1), P(*p2)))
    # footprints in the snow, to the door
    for k, (x, y) in enumerate([(73, 113), (69.4, 111.6), (65.6, 110.6), (61.8, 109.2)]):
        over.append("<ellipse cx='%s' cy='%s' rx='.8' ry='1.2' transform='rotate(-60 %s %s)' fill='#a8c8de' opacity='.8'/>" % (f(x), f(y + (k % 2) * 1.4), f(x), f(y + (k % 2) * 1.4)))
    return d, [], over

def knit_more():
    d = [rad('yb', [(0, '#ff6a72'), (0.6, '#d8323e'), (1, '#86121c')], 0.7, 0.38, 0.35), lin('nd', [(0, '#f0c890'), (1, '#a8743a')])]
    under, over = [], []
    for k in range(70):                    # loose fibres along the outside
        a = TAU * k / 70 + 0.03 * h(k)
        x, y = at(R_OUT - 0.2, a)
        x1, y1 = at(R_OUT + 0.9 + 0.8 * h(k + 3), a + 0.03 * (h(k + 7) - 0.5))
        under.append("<path d='M%s L%s' stroke='%s' stroke-width='.3' stroke-linecap='round'/>" % (P(x, y), P(x1, y1), '#ff8a90' if k % 3 else '#ffffff'))
    for k in range(8):                     # red snowflakes knitted into the white row
        over.append(flake(*at(47, TAU * (k + 0.5) / 8), r=1.35, col='#d8323e', edge='#86121c'))
    # a ball of the same wool, two needles through it, the strand running to the ring
    bx, by = 84, 92
    over.append("<path d='M%s Q%s %s' fill='none' stroke='#d8323e' stroke-width='.9' stroke-linecap='round'/>" % (P(bx - 4, by - 3), P(bx - 9, by - 8), P(*at(R_OUT - 1, math.radians(125)))))
    for s, (x0, y0, x1, y1) in enumerate([(bx - 9, by + 6, bx + 7, by - 8), (bx - 7, by - 7, bx + 9, by + 5)]):
        over.append("<path d='M%s L%s' stroke='#6a4012' stroke-width='1.3' stroke-linecap='round'/><path d='M%s L%s' stroke='url(#nd)' stroke-width='.8' stroke-linecap='round'/>" % (P(x0, y0), P(x1, y1), P(x0, y0), P(x1, y1)))
        over.append(circ(x0, y0, 1.2, '#e8404a' if s else '#3a8ae8', " stroke='#3a1a0a' stroke-width='.3'"))
    over.append(circ(bx, by, 6, 'url(#yb)', " stroke='#6a0a14' stroke-width='.4'"))
    for k, (rx, ry, rot) in enumerate([(5.4, 2.4, 20), (5.4, 2, -40), (4.6, 1.6, 75), (3.6, 1.2, -10)]):
        over.append("<ellipse cx='%s' cy='%s' rx='%s' ry='%s' transform='rotate(%s %s %s)' fill='none' stroke='#86121c' stroke-width='.35'/>" % (f(bx), f(by), f(rx), f(ry), f(rot), f(bx), f(by)))
    over.append("<path d='M%s L%s' stroke='url(#nd)' stroke-width='.8' stroke-linecap='round'/>" % (P(bx - 7, by - 7), P(bx - 2.4, by - 3)))
    return d, under, over

def bamboo_more():
    d = []
    under, over = [], []
    for k in range(26):                    # weathered spots on the canes
        a = TAU * h(k * 3 + 2)
        x, y = at(45.4 + 3.6 * h(k + 5), a)
        over.append("<ellipse cx='%s' cy='%s' rx='%s' ry='.5' transform='rotate(%s %s %s)' fill='#3a5a12' opacity='.3'/>" % (f(x), f(y), f(0.8 + 1.2 * h(k)), deg(a + math.pi / 2), f(x), f(y)))
    for i in range(12):                    # bud scars by every knot
        a = TAU * i / 12 + 0.13
        over.append(circ(*at(46.2, a + 0.04), r=0.45, fill='#2a4a0e') + circ(*at(48.4, a - 0.04), r=0.35, fill='#2a4a0e'))
    for A in (20, 100, 200, 260):          # small leaves out of a few knots
        a = math.radians(A) + 0.13
        x, y = at(R_OUT - 0.4, a)
        over.append(leaf(x, y, 5.6, 1.4, A + 30, '#6ab83a', '#1e4a0a') + leaf(x, y, 4.4, 1.2, A - 25, '#5aa02a', '#1e4a0a'))
    for A in (70, 170, 290):               # dew
        x, y = at(47.8, math.radians(A))
        over.append(circ(x, y, 0.8, '#e8fbff', " opacity='.85' stroke='#8ac0d8' stroke-width='.2'") + circ(x - 0.25, y - 0.25, 0.25, '#ffffff'))
    over.append(ladybug(*at(R_OUT - 0.6, math.radians(58)), a=58, s=0.9))
    # a dragonfly over the top right
    wing = "<ellipse cx='%s' cy='%s' rx='%s' ry='1.3' transform='rotate(%s %s %s)' fill='#d8f2ff' stroke='#4a86b8' stroke-width='.35' opacity='.92'/>"
    df = ''.join(wing % (f(sx * 4.2), f(cy), f(rx), f(sx * rot), f(sx * 4.2), f(cy)) for sx in (-1, 1) for cy, rx, rot in ((-1.2, 4.4, -12), (1, 3.8, 14)))
    df += ''.join("<path d='M%s %s L%s %s' stroke='#4a86b8' stroke-width='.2' opacity='.8'/>" % (f(sx * 0.8), f(cy), f(sx * 8), f(cy - 0.6 * sx * 0)) for sx in (-1, 1) for cy in (-1.2, 1))
    df += ("<path d='M0 0 L0 11' stroke='#0e3a7a' stroke-width='1.6' stroke-linecap='round'/><path d='M0 0 L0 11' stroke='#2a8ad8' stroke-width='1' stroke-linecap='round'/>"
           + ''.join("<path d='M-.8 %s L.8 %s' stroke='#0e3a7a' stroke-width='.3'/>" % (f(y), f(y)) for y in (3, 5, 7, 9))
           + "<ellipse cx='0' cy='-.2' rx='1.2' ry='1.5' fill='#1a6ab8'/>" + circ(-0.9, -1.8, 0.9, '#3ac8a8') + circ(0.9, -1.8, 0.9, '#3ac8a8'))
    over.append(g(85, 3, -35, 0.95) + df + '</g>')
    return d, under, over

def honey_more():
    d = [lin('dp', [(0, '#e8b878'), (1, '#9a6230')])]
    over = []
    over.append(arc(48.6, math.radians(-80), math.radians(40), '#ffffff', 0.8, " stroke-linecap='round' opacity='.35'"))
    for A in (60, 205, 300):               # small drips from the inner edge
        x, y = at(R_IN + 0.2, math.radians(A))
        over.append(g(x, y, A + 180) + "<path d='M-.9 0 Q-.9 1.6 0 2.4 Q.9 1.6 .9 0Z' fill='url(#hy)' stroke='#8a5208' stroke-width='.25'/></g>")
    # a daisy at the top left, a bee on it
    over.append(flower5(14, 7, 4.6, '#ffffff', '#ffc83a', '#c8b8a0') + "<path d='M14 11 Q12 15 13 18' fill='none' stroke='#4a8a2a' stroke-width='.6'/>")
    over.append(bee(15.4, 4.4, 0.7, -20))
    # a honey dipper at the bottom right, honey running off it
    over.append(g(82, 96, -50) + "<rect x='-.9' y='-16' width='1.8' height='12' rx='.8' fill='url(#dp)' stroke='#5a3410' stroke-width='.3'/>"
                + ''.join("<ellipse cx='0' cy='%s' rx='3' ry='1.2' fill='url(#dp)' stroke='#5a3410' stroke-width='.3'/>" % f(y) for y in (-4, -2.4, -0.8, 0.8))
                + "<path d='M-2.4 1.4 Q-2 4 -1 4.4 Q0 6.6 1 4.4 Q2 4 2.4 1.4Z' fill='url(#hy)' stroke='#8a5208' stroke-width='.3'/></g>")
    over.append(bee(26, 101, 0.75, 200))
    return d, [], over

def sushi_more():
    d = [lin('sh2', [(0, '#7ad05a'), (1, '#2f7a2a')])]
    under, over = [], []
    # a shiso leaf peeking out behind the nigiri
    under.append(g(50, 0) + "<path d='M0 4 C-9 2 -12 -6 0 -10 C12 -6 9 2 0 4Z' fill='url(#sh2)' stroke='#1e4a0a' stroke-width='.4'/>"
                 + ''.join("<path d='M0 %s L%s %s' stroke='#1e4a0a' stroke-width='.3'/>" % (f(y), f(sx * (4 - y * 0.15)), f(y - 2)) for y in (-6, -3, 0) for sx in (-1, 1)) + "<path d='M0 3 L0 -9' stroke='#1e4a0a' stroke-width='.35'/></g>")
    # the mat's strings across its slats
    for r in (44.2, 49.8):
        over.append(circ(50, 50, r, 'none', " stroke='#5a4020' stroke-width='.3' opacity='.55'"))
    # sesame on every roll
    for k in range(9):
        a = math.radians(32 + k * 37)
        if 160 < math.degrees(a) % 360 < 200: continue
        x, y = at(47, a)
        for j in range(5):
            an = a + j * 1.25
            sx, sy = x + 3.1 * math.cos(an), y + 3.1 * math.sin(an)
            over.append("<ellipse cx='%s' cy='%s' rx='.38' ry='.2' transform='rotate(%s %s %s)' fill='%s'/>" % (f(sx), f(sy), f(math.degrees(an)), f(sx), f(sy), '#2a1e14' if j % 2 else '#f6e8c8'))
    # wasabi and ginger beside the nigiri
    over.append("<path d='M63 1.6 Q62 -1.6 64.4 -2.6 Q66.6 -2.2 66.4 .2 Q66 2 63 1.6Z' fill='#9ad04a' stroke='#4a7a1a' stroke-width='.35'/>" + circ(64.2, -1.4, 0.4, '#d8f0a0'))
    for k in range(3):
        over.append(g(35 + k * 0.8, 0.6 - k * 0.6, -30 + k * 25) + "<path d='M0 0 Q-2.4 -2 0 -4.4 Q2.4 -2 0 0Z' fill='#ffc4c8' stroke='#d8808a' stroke-width='.3' opacity='.95'/></g>")
    # a dish of soy sauce at the bottom left, a little fish-shaped bottle by it
    over.append("<ellipse cx='16' cy='98' rx='7' ry='3.2' fill='#ffffff' stroke='#2a5a8a' stroke-width='.6'/><ellipse cx='16' cy='97.8' rx='5' ry='2' fill='#3a1a08'/>"
                "<ellipse cx='14.6' cy='97.2' rx='1.6' ry='.5' fill='#8a5a3a' opacity='.8'/>")
    over.append(g(28, 104, -10) + "<path d='M-4 0 Q-1 -2.4 3 -1 L5.4 -2.4 L5 0 L5.4 2.4 L3 1 Q-1 2.4 -4 0Z' fill='#c8e8f8' stroke='#4a7a9a' stroke-width='.3' opacity='.9'/>"
                "<path d='M-3.6 0 Q-1 -1.4 2.4 -.4 L2.4 .4 Q-1 1.4 -3.6 0Z' fill='#3a1a08' opacity='.85'/>" + circ(-4.4, 0, 0.9, '#e8303a') + circ(-1.8, -0.6, 0.25, '#1a1a1a') + '</g>')
    return d, under, over

def mosaic_more():
    d = []
    over = []
    for r in (R_IN + 0.15, R_OUT - 0.15):
        over.append(circ(50, 50, r, 'none', " stroke='#4a3a1a' stroke-width='.45'"))
    for k in range(12):                    # gold glass among the stones
        a = TAU * (k + 0.37) / 12
        x, y = at(49.4 if k % 2 else 44.6, a)
        over.append("<rect x='-1' y='-1' width='2' height='2' rx='.25' transform='translate(%s) rotate(%s)' fill='#f0c84a' stroke='#8a6010' stroke-width='.2'/>" % (P(x, y), deg(a)))
        over.append(star4(x - 0.4, y - 0.4, 0.9))
    for k in range(3):                     # where a tile is missing
        x, y = at(47, TAU * (k * 0.31 + 0.12))
        over.append("<rect x='-1' y='-1' width='2' height='2' transform='translate(%s) rotate(%s)' fill='#8a7a5a' opacity='.85'/>" % (P(x, y), f(40 * k)))
    # a fish laid in tiles on a round panel at the bottom
    over.append(circ(50, 102, 8.2, '#efe4c8', " stroke='#6a5a3a' stroke-width='.5'"))
    for k in range(16):
        a = TAU * k / 16
        over.append("<rect x='-.75' y='-.75' width='1.5' height='1.5' transform='translate(%s) rotate(%s)' fill='%s'/>" % (P(50 + 7.1 * math.sin(a), 102 - 7.1 * math.cos(a)), deg(a), '#b8502a' if k % 2 else '#d8a040'))
    for i in range(-5, 6):
        for j in range(-3, 4):
            x, y = 50 + i * 1.1 - 0.8, 102 + j * 1.1
            if ((x - 49.2) / 4.4) ** 2 + ((y - 102) / 2.6) ** 2 <= 1 or (x > 53 and x < 56.4 and abs(y - 102) < (x - 53) * 0.9 + 0.2):
                over.append("<rect x='-.5' y='-.5' width='1' height='1' transform='translate(%s)' fill='%s'/>" % (P(x, y), '#2a5a8a' if j < 1 else '#3a7ab0'))
    over.append(circ(46.4, 101.4, 0.55, '#1a1a1a'))
    return d, [], over

def celtic_more():
    d = [lin('cs2', [(0, '#ffffff'), (0.5, '#c8d0d8'), (1, '#7a8692')])]
    over = []
    for k in range(48):                    # engraved dots along both edges
        a = TAU * (k + 0.5) / 48
        over.append(circ(*at(R_IN + 0.75, a), r=0.3, fill='#7ac096') + circ(*at(R_OUT - 0.75, a), r=0.3, fill='#7ac096'))
    for A in (45, 135, 225, 315):          # a small knot at each corner
        x, y = at(R_OUT + 1.2, math.radians(A))
        over.append(circ(x, y, 3.2, '#1e4a32', " stroke='#0e1410' stroke-width='.4'"))
        for rot in (0, 90):
            over.append("<ellipse cx='%s' cy='%s' rx='2.2' ry='1' transform='rotate(%s %s %s)' fill='none' stroke='#0e1410' stroke-width='1'/>"
                        "<ellipse cx='%s' cy='%s' rx='2.2' ry='1' transform='rotate(%s %s %s)' fill='none' stroke='url(#cs2)' stroke-width='.5'/>" % (f(x), f(y), f(A + rot), f(x), f(y), f(x), f(y), f(A + rot), f(x), f(y)))
    over.append(circ(50, -3, 1.3, '#2fb86a', " stroke='#0a5a2a' stroke-width='.3'") + circ(49.6, -3.4, 0.4, '#d8ffe8'))
    # a tassel at the bottom
    over.append("<path d='M50 100 L50 103' stroke='#c8d0d8' stroke-width='.6'/>" + circ(50, 104, 1.6, 'url(#cs2)', " stroke='#0e1410' stroke-width='.35'")
                + ''.join("<path d='M%s 105.4 Q%s 109 %s 112' fill='none' stroke='%s' stroke-width='.45' stroke-linecap='round'/>" % (f(50 + dx * 0.5), f(50 + dx * 0.8), f(50 + dx), '#2f7a50' if i % 2 else '#4ab070') for i, dx in enumerate([-2, -1.2, -0.4, 0.4, 1.2, 2])))
    return d, [], over

def origami_more():
    d = []
    over = [circ(50, 50, 47, 'none', " stroke='#ffffff' stroke-width='.35' stroke-dasharray='.9 .9' opacity='.8'")]
    # a paper frog on the left
    frog = [("M-4 2 L0 -3 L4 2 L0 4Z", '#5ac05a'), ("M-4 2 L-6.4 4.6 L-3 3.4Z", '#3a9a3a'), ("M4 2 L6.4 4.6 L3 3.4Z", '#3a9a3a'),
            ("M-2.6 -1.4 L-3.4 -3.6 L-1.4 -2.4Z", '#7ad07a'), ("M2.6 -1.4 L3.4 -3.6 L1.4 -2.4Z", '#7ad07a')]
    over.append(g(2, 64, -80, 1.05) + ''.join("<path d='%s' fill='%s' stroke='#1e5a1e' stroke-width='.3' stroke-linejoin='round'/>" % c for c in frog)
                + circ(-2.8, -3, 0.35, '#1a1a1a') + circ(2.8, -3, 0.35, '#1a1a1a') + '</g>')
    # paper butterflies
    for x, y, a, c1, c2 in [(95, 60, 20, '#b4dcff', '#6aa6e0'), (84, 96, -20, '#ffe596', '#e8b850')]:
        over.append(g(x, y, a) + "<path d='M0 0 L-4.4 -3.6 L-3.6 1Z' fill='%s'/><path d='M0 0 L-3.6 1 L-2.4 3.4Z' fill='%s'/>"
                    "<path d='M0 0 L4.4 -3.6 L3.6 1Z' fill='%s'/><path d='M0 0 L3.6 1 L2.4 3.4Z' fill='%s'/>"
                    "<path d='M0 -1.6 L0 2.6' stroke='#4a3a4a' stroke-width='.5'/></g>" % (c1, c2, c2, c1))
    # puffy paper stars, a string of them hanging
    over.append("<path d='M18 2 Q16 8 18 14' fill='none' stroke='#b8a8b8' stroke-width='.3'/>")
    for k, c in enumerate(['#ffc4d2', '#b4dcff', '#c2eebc']):
        x, y = 18 - 0.6 * k, 4 + 5 * k
        over.append(g(x, y, k * 20) + "<path d='M0 -2 L.6 -.6 L2 -.6 L.9 .4 L1.3 1.8 L0 1 L-1.3 1.8 L-.9 .4 L-2 -.6 L-.6 -.6Z' fill='%s' stroke='#8a7a8a' stroke-width='.25'/></g>" % c)
    return d, [], over

def piece_rook(x, y, a, s, fill, edge):
    return (g(x, y, a, s) + "<path d='M-4 0 L4 0 L3.6 -1.6 L2.6 -2 L2.2 -7.4 L3.4 -8.4 L3.4 -10.6 L2 -10.6 L2 -9.4 L.7 -9.4 L.7 -10.6 L-.7 -10.6 L-.7 -9.4 L-2 -9.4 L-2 -10.6 L-3.4 -10.6 L-3.4 -8.4 L-2.2 -7.4 L-2.6 -2 L-3.6 -1.6Z' fill='%s' stroke='%s' stroke-width='.45' stroke-linejoin='round'/></g>" % (fill, edge))

def piece_bishop(x, y, a, s, fill, edge):
    return (g(x, y, a, s) + "<path d='M-4 0 L4 0 L3.4 -1.6 L1.8 -2.2 L1.6 -4.6 L2.6 -5.2 L2.6 -6 L1.4 -6.2 C3 -8 2.6 -10.4 0 -12 C-2.6 -10.4 -3 -8 -1.4 -6.2 L-2.6 -6 L-2.6 -5.2 L-1.6 -4.6 L-1.8 -2.2 L-3.4 -1.6Z' fill='%s' stroke='%s' stroke-width='.45' stroke-linejoin='round'/>" % (fill, edge)
            + circ(0, -12.6, 0.8, fill, " stroke='%s' stroke-width='.35'" % edge) + "<path d='M.9 -10 L-.9 -7.6' stroke='%s' stroke-width='.45'/></g>" % edge)

def chess_more():
    d = []
    over = [arc(48.6, math.radians(290), math.radians(345), '#ffffff', 1.1, " stroke-linecap='round' opacity='.35'")]
    for A in (45, 135, 225, 315):
        x, y = at(R_OUT, math.radians(A))
        over.append(circ(x, y, 1.3, 'url(#gd)', " stroke='#5a4008' stroke-width='.3'") + circ(x - 0.35, y - 0.35, 0.35, '#fff6d0'))
    over.append(piece_rook(37.4, 108.6, 0, 0.72, 'url(#iv)', '#2a1e14'))       # standing by the pawn
    over.append(piece_bishop(62.6, 108.6, 0, 0.72, 'url(#eb)', '#d4a640'))
    # the knight's mane and a crown over it
    over.append(g(50, 2.4) + "<path d='M.6 -14.4 Q3.6 -12.4 3.8 -8 M1.6 -13.2 L3 -12.8 M2.4 -11.4 L3.8 -11.2 M2.8 -9.6 L4.2 -9.6' fill='none' stroke='#8a7a60' stroke-width='.4'/></g>")
    for k in range(10):                    # the grain of the light squares
        a = TAU * h(k * 5 + 1)
        over.append(arc(45.2 + 3.4 * h(k + 2), a, a + 0.05, '#c8b898', 0.2))
    return d, [], over

def music_more():
    d = []
    over = [circ(50, 50, R_OUT - 0.3, 'none', " stroke='url(#mg)' stroke-width='.7'"), circ(50, 50, R_IN + 0.3, 'none', " stroke='url(#mg)' stroke-width='.7'")]
    for k in range(9):                     # bar lines
        a = math.radians(25 + k * 40)
        over.append("<path d='M%s L%s' stroke='#1e140a' stroke-width='.35'/>" % (P(*at(44.3, a)), P(*at(50.1, a))))
    a = math.radians(345)
    over.append("<path d='M%s L%s M%s L%s' stroke='#1e140a' stroke-width='.35'/>" % (P(*at(44.3, a)), P(*at(50.1, a)), P(*at(44.3, a + 0.025)), P(*at(50.1, a + 0.025))))
    over.append("<path d='M%s L%s' stroke='#1e140a' stroke-width='.9'/>" % (P(*at(44.3, a + 0.045)), P(*at(50.1, a + 0.045))))
    # the treble clef, at the start of the stave
    clef = ("M.4 6.6 Q-1.6 7 -1.5 5.6 Q-1.3 4.6 -.1 4.9 L.7 -6.6 Q.9 -9 2.1 -8.4 Q2.8 -7 .9 -5.2 L-1.6 -2.6 Q-3 -.8 -2 1 "
            "Q-.8 2.8 1.4 2.2 Q3 1.6 2.6 0 Q2.2 -1.4 .6 -1 Q-.6 -.6 -.2 .6")
    over.append(g(*at(47.2, math.radians(352)), a=352, s=0.62) + "<path d='%s' fill='none' stroke='#1e140a' stroke-width='.9' stroke-linecap='round' stroke-linejoin='round'/></g>" % clef)
    # a sharp, a rest, two pairs of beamed notes
    over.append(g(*at(47, math.radians(8)), a=8, s=0.5) + "<path d='M-.8 -3 L-.8 3.4 M.8 -3.4 L.8 3 M-2 -.6 L2 -1.6 M-2 1.6 L2 .6' stroke='#1e140a' stroke-width='.6'/></g>")
    over.append(g(*at(47, math.radians(200)), a=200, s=0.55) + "<path d='M-.6 -3.6 L.8 -2 L-.6 -.4 L.8 1.2 Q-.8 .8 -.2 2.6' fill='none' stroke='#1e140a' stroke-width='.8' stroke-linejoin='round'/></g>")
    for A in (122, 282):
        a = math.radians(A)
        x0, y0 = at(45.8, a)
        x1, y1 = at(47.2, a + 0.07)
        for (x, y) in ((x0, y0), (x1, y1)):
            over.append(g(x, y, A) + "<ellipse rx='1.3' ry='.9' transform='rotate(-22)' fill='#1e140a'/><path d='M1.2 -.2 L1.2 -4.6' stroke='#1e140a' stroke-width='.4'/></g>")
        over.append("<path d='M%s L%s' stroke='#1e140a' stroke-width='1'/>" % (P(*at(50.4, a + 0.024)), P(*at(51.8, a + 0.094))))
    # a little golden lyre hanging below
    over.append(g(50, 104.4, 0, 0.9) + "<path d='M-4.6 -4 Q-6 2 -2.6 4.6 L2.6 4.6 Q6 2 4.6 -4 Q3.6 -5.4 2.6 -3.6 Q3.6 1 1.6 3 L-1.6 3 Q-3.6 1 -2.6 -3.6 Q-3.6 -5.4 -4.6 -4Z' fill='url(#mg)' stroke='#4a3008' stroke-width='.4'/>"
                "<path d='M-3.6 -2.4 L3.6 -2.4' stroke='url(#mg)' stroke-width='1' stroke-linecap='round'/><path d='M-1.2 -2.4 L-1.2 3 M0 -2.4 L0 3 M1.2 -2.4 L1.2 3' stroke='#4a3008' stroke-width='.25'/></g>")
    return d, [], over

def mushroom_more():
    d = []
    over = []
    for k, (A, col) in enumerate([(84, '#e8902a'), (118, '#d8b02a'), (262, '#c8602a'), (338, '#e8a83a')]):
        x, y = at(46.6 + 2 * h(k), math.radians(A))
        over.append(leaf(x, y, 4.4, 1.9, A + 60 + 40 * h(k + 4), col, '#7a3a0a'))
    # a snail on the bark
    sx, sy = at(R_OUT - 0.2, math.radians(70))
    over.append(g(sx, sy, 70) + "<path d='M-5 0 Q-5.6 -1.4 -4 -1.4 L3.2 -1.4 Q4.4 -1.6 4.8 -3.6 L5.4 -3.4 Q5.2 -.2 3.6 0Z' fill='#d8cab0' stroke='#7a6a50' stroke-width='.4'/>"
                "<path d='M5 -3.4 L5.6 -5.2 M4.4 -2.8 L3.8 -4.6' stroke='#7a6a50' stroke-width='.35'/>"
                + circ(5.6, -5.3, 0.4, '#2a2018') + circ(3.8, -4.7, 0.4, '#2a2018')
                + circ(-0.6, -3.6, 3.2, '#b8783a', " stroke='#5a3410' stroke-width='.4'") + "<path d='M-.6 -3.6 m-2 0 a2 2 0 1 1 2 2 a1.2 1.2 0 1 1 -1 -1.4' fill='none' stroke='#5a3410' stroke-width='.4'/></g>")
    over.append(ladybug(*at(R_OUT - 0.8, math.radians(328)), a=328, s=0.75))
    # a fern on the left, two acorns
    fx, fy = at(R_OUT - 0.4, math.radians(252))
    fern = "<path d='M0 0 Q1 -6 0 -12' fill='none' stroke='#3a7a2a' stroke-width='.5'/>" + ''.join(
        leaf(0.4 * math.sin(t), -t * 1.1, 2.6 - t * 0.15, 0.8, s * 70, '#5aa83a', '#1e4a0a', vein=False) for t in range(1, 11) for s in (-1, 1))
    over.append(g(fx, fy, 252) + fern + '</g>')
    for k, A in enumerate((96, 104)):
        x, y = at(R_OUT + 0.6, math.radians(A))
        over.append(g(x, y, A + 20 * k) + "<ellipse cx='0' cy='-1.6' rx='1.3' ry='1.7' fill='#b8783a' stroke='#5a3410' stroke-width='.3'/>"
                    "<path d='M-1.6 -2.4 Q0 -4.4 1.6 -2.4Z' fill='#7a5a30' stroke='#3a2410' stroke-width='.3'/><path d='M0 -4 L0 -4.8' stroke='#3a2410' stroke-width='.35'/></g>")
    return d, [], over

def lace_more():
    d = [rad('pw2', [(0, '#ffffff'), (0.6, '#f4eef0'), (1, '#c8b8c0')], 0.65, 0.35, 0.3), lin('gc2', [(0, '#fff0b0'), (1, '#b8841a')])]
    over = []
    for i in range(0, 30, 2):              # pearls on the scallops
        x, y = at(R_OUT + 2.4, TAU * (i + 0.5) / 30)
        over.append(circ(x, y, 0.75, 'url(#pw2)', " stroke='#b8a8b0' stroke-width='.2'"))
    for A in (45, 135, 225, 315):          # embroidered rosebuds
        x, y = at(47, math.radians(A))
        over.append(leaf(x, y, 3, 1.1, A + 120, '#7ac07a', '#3a7a3a', vein=False) + leaf(x, y, 3, 1.1, A - 120, '#7ac07a', '#3a7a3a', vein=False)
                    + circ(x, y, 1.5, '#f48aa8', " stroke='#c04a6a' stroke-width='.3'") + "<path d='M%s a.8 .8 0 1 1 .8 .8' fill='none' stroke='#c04a6a' stroke-width='.3'/>" % P(x - 0.6, y))
    for i in range(36):                    # picot loops on the inside
        a = TAU * i / 36
        x, y = at(R_IN - 0.2, a)
        over.append(g(x, y, math.degrees(a)) + "<path d='M-.7 0 Q0 1.6 .7 0' fill='none' stroke='#d0aebb' stroke-width='.25'/></g>")
    # a cameo on a ribbon at the bottom
    over.append("<path d='M47.6 99.6 L46 106 L50 104 L54 106 L52.4 99.6Z' fill='url(#rb2)' stroke='#a83a62' stroke-width='.35'/>")
    over.append("<ellipse cx='50' cy='106.6' rx='4.4' ry='5.4' fill='url(#gc2)' stroke='#6a4a0a' stroke-width='.4'/><ellipse cx='50' cy='106.6' rx='3.4' ry='4.4' fill='#f2b8a8'/>"
                + flower5(50, 106.4, 2.2, '#ffffff', '#ffe8e0', '#e8c8c0')
                + ''.join(circ(50 + 4.4 * math.sin(k * 0.785), 106.6 - 5.4 * math.cos(k * 0.785), 0.45, 'url(#pw2)') for k in range(8)))
    return d, [], over

def egypt_more():
    d = [lin('eg2', [(0, '#fff2b0'), (0.5, '#e0b03a'), (1, '#8a5e0a')])]
    over = []
    for k in range(24):                    # rivets on the gold rim
        over.append(circ(*at(R_OUT - 0.65, TAU * (k + 0.5) / 24), r=0.35, fill='#fff6d0', extra=" stroke='#8a5e0a' stroke-width='.15'"))
    for A in (90, 270):                    # a lotus on each side
        x, y = at(R_OUT + 0.4, math.radians(A))
        over.append(g(x, y, A) + "<path d='M0 0 Q-3.6 -3 -2.6 -6.4 Q-1 -4.6 0 -2.6 Q1 -4.6 2.6 -6.4 Q3.6 -3 0 0Z' fill='#2ab8b0' stroke='#0e5a5a' stroke-width='.35'/>"
                    "<path d='M0 0 Q-1.2 -4 0 -7.6 Q1.2 -4 0 0Z' fill='#7ae0d8' stroke='#0e5a5a' stroke-width='.35'/>"
                    "<path d='M-3 0 L3 0' stroke='url(#eg2)' stroke-width='1' stroke-linecap='round'/></g>")
    # the eye, on a lapis disc hanging under the beads
    over.append("<path d='M50 100.6 L50 104' stroke='url(#eg2)' stroke-width='.8'/>" + circ(50, 109, 5.4, '#1f3f8f', " stroke='url(#eg2)' stroke-width='1'"))
    over.append(g(50, 109) + "<path d='M-3.6 0 Q0 -3 3.6 0 Q0 2 -3.6 0Z' fill='#fbf4dc' stroke='#e0b03a' stroke-width='.45'/>" + circ(0, -0.2, 1.1, '#1a1a1a')
                + "<path d='M-3.8 -1.6 Q0 -4.4 3.8 -1.6 M-.6 1.2 L-1.2 3.6 M.8 1.2 Q2 3.4 3.4 2.6' fill='none' stroke='#e0b03a' stroke-width='.5' stroke-linecap='round'/></g>")
    return d, [], over

def anchor_more():
    d = [lin('rp', [(0, '#f0d8a0'), (1, '#a8803e')]), lin('bl2', [(0, '#fff0b0'), (0.5, '#e0b040'), (1, '#8a6010')])]
    under, over = [], []
    for k in range(20):                    # rust and barnacles on the chain
        x, y = at(45 + 4 * h(k + 3), TAU * h(k * 7 + 1))
        over.append(circ(x, y, 0.4 + 0.4 * h(k), '#a8542a', " opacity='.6'"))
    for A in (150, 205):
        for j in range(3):
            x, y = at(47 + 1.6 * (j - 1), math.radians(A + 3 * j))
            over.append(circ(x, y, 0.6, '#d8d4c8', " stroke='#7a766a' stroke-width='.2'"))
    # seaweed hanging from the chain
    for A, L in [(160, 12), (196, 9), (226, 7)]:
        x, y = at(R_OUT, math.radians(A))
        over.append("<path d='M%s q-1.6 %s 0 %s q1.6 %s 0 %s' fill='none' stroke='#2f8a4a' stroke-width='1' stroke-linecap='round'/>" % (P(x, y), f(L * 0.25), f(L * 0.5), f(L * 0.25), f(L * 0.5)))
    # rope wound round the anchor's shank, a starfish on its arm
    rope = ''
    for k in range(5):
        y0 = 98.4 + k * 2.2
        rope += "<path d='M48.4 %s Q50 %s 51.6 %s' fill='none' stroke='#5a3a10' stroke-width='1.5' stroke-linecap='round'/><path d='M48.4 %s Q50 %s 51.6 %s' fill='none' stroke='url(#rp)' stroke-width='.9' stroke-linecap='round'/>" % (f(y0), f(y0 + 1.6), f(y0 + 0.4), f(y0), f(y0 + 1.6), f(y0 + 0.4))
    over.append(rope + "<path d='M51.6 107.6 Q56 109 54 113' fill='none' stroke='#5a3a10' stroke-width='1.5' stroke-linecap='round'/><path d='M51.6 107.6 Q56 109 54 113' fill='none' stroke='url(#rp)' stroke-width='.9' stroke-linecap='round'/>")
    over.append(starfish(42, 113.4, 2.6, 0.4))
    # a ship's bell at the top
    over.append("<path d='M50 0 L50 -3' stroke='#1e242a' stroke-width='.8'/>" + g(50, -3)
                + "<path d='M-1 0 L1 0 L1.2 -1.2 L-1.2 -1.2Z' fill='url(#bl2)'/><path d='M-3.6 6.4 Q-3.4 .4 0 0 Q3.4 .4 3.6 6.4 Q0 7.2 -3.6 6.4Z' fill='url(#bl2)' stroke='#5a4008' stroke-width='.4'/>"
                "<path d='M-3.8 6.4 L3.8 6.4' stroke='#5a4008' stroke-width='.8' stroke-linecap='round'/>" + circ(0, 7.6, 0.8, '#5a4008') + "<path d='M-1.8 1.8 Q-2.4 4 -2.2 5.6' fill='none' stroke='#fff6d0' stroke-width='.4' opacity='.8'/></g>")
    return d, under, over

def butterfly_more():
    d = []
    over = []
    for A, petal, core in [(62, '#ffb8d8', '#ffd23f'), (158, '#ffffff', '#ffb02a'), (252, '#ffe86a', '#e8802a'), (322, '#d8b8ff', '#ffd23f')]:
        x, y = at(47.6, math.radians(A))
        over.append(flower5(x, y, 2.6, petal, core, '#8a7a6a'))
    for A in (40, 120, 290):               # dew on the leaves
        x, y = at(46, math.radians(A))
        over.append(circ(x, y, 0.6, '#e8fbff', " opacity='.9' stroke='#8ac0d8' stroke-width='.2'") + circ(x - 0.2, y - 0.2, 0.2, '#ffffff'))
    # a caterpillar on the vine
    cx, cy = at(R_OUT - 0.4, math.radians(200))
    over.append(g(cx, cy, 200) + ''.join(circ(-4 + k * 1.5, -0.4 * math.sin(k), 1, '#7ad04a' if k % 2 else '#5ab03a', " stroke='#2a6a1a' stroke-width='.25'") for k in range(6))
                + circ(4.4, -1, 1.2, '#7ad04a', " stroke='#2a6a1a' stroke-width='.25'") + circ(4.8, -1.4, 0.3, '#1a1a1a')
                + "<path d='M4.4 -2.2 L4 -3.4 M5 -2 L5.6 -3.2' stroke='#2a6a1a' stroke-width='.3'/></g>")
    return d, [], over

def artdeco_more():
    d = []
    over = []
    for k in range(32):                    # stepped tops round the outside, like towers
        a = TAU * (k + 0.5) / 32
        if abs(math.degrees(a) % 360 - 0) < 16 or abs(math.degrees(a) % 360 - 360) < 16 or abs(math.degrees(a) % 360 - 180) < 16: continue
        x, y = at(R_OUT, a)
        over.append(g(x, y, math.degrees(a)) + "<path d='M-1.4 .2 L-1.4 -.8 L-.7 -.8 L-.7 -1.6 L.7 -1.6 L.7 -.8 L1.4 -.8 L1.4 .2Z' fill='url(#ad)'/></g>")
    for A in (45, 135, 225, 315):          # emerald baguettes at the corners
        x, y = at(R_OUT - 2.4, math.radians(A))
        over.append(g(x, y, A) + "<rect x='-1.1' y='-2' width='2.2' height='4' fill='#1aa86a' stroke='url(#ad)' stroke-width='.5'/><path d='M-.6 -1.4 L.2 -1.4 L-.2 1Z' fill='#b8ffe0' opacity='.7'/></g>")
    for k in range(16):                    # gold lines between the fans
        a = TAU * (k + 0.5) / 16
        over.append("<path d='M%s L%s' stroke='url(#ad)' stroke-width='.3'/>" % (P(*at(R_IN + 0.6, a)), P(*at(R_OUT - 2.2, a))))
    for s in (-1, 1):                      # pearl drops under the crown
        for j in range(4):
            over.append(circ(50 + s * (5 + j * 1.3), 1.6 + j * 0.9, 0.45, '#fffaf0', " stroke='#c8b07a' stroke-width='.15'"))
    return d, [], over

def rink_more():
    d = []
    over = []
    for A in (22, 158, 202, 338):          # face-off circles
        x, y = at(46.4, math.radians(A))
        over.append(g(x, y, A) + "<circle r='2.3' fill='none' stroke='#d8202a' stroke-width='.4'/>" + circ(0, 0, 0.6, '#d8202a')
                    + "<path d='M-2.3 -.6 L-3.2 -.6 M-2.3 .6 L-3.2 .6 M2.3 -.6 L3.2 -.6 M2.3 .6 L3.2 .6' stroke='#d8202a' stroke-width='.3'/></g>")
    for k in range(3):                     # light on the glass
        a = math.radians(300 + k * 8)
        over.append("<path d='M%s L%s' stroke='#ffffff' stroke-width='.6' opacity='.7' stroke-linecap='round'/>" % (P(*at(R_IN + 1.2, a)), P(*at(R_OUT - 1.6, a + 0.05))))
    # snow sprayed up by the sticks, the puck sliding
    for k in range(12):
        over.append(circ(44 + 12 * h(k + 3), 107 + 4 * h(k + 9), 0.3 + 0.4 * h(k), '#ffffff', " stroke='#a8c8e0' stroke-width='.1'"))
    over.append("<path d='M40 110.6 L44.6 110.6 M41 112.4 L45 112.4 M42 108.8 L45.4 109.4' stroke='#8a98a8' stroke-width='.4' stroke-linecap='round' opacity='.8'/>")
    # a skate hung on the right
    over.append(g(*at(R_OUT + 1, math.radians(108)), a=18) + "<path d='M0 0 L0 3' stroke='#7a6a5a' stroke-width='.3'/>"
                "<path d='M-3 3 L1.6 3 L1.6 6.4 Q3.8 6.6 4 8 L-3 8Z' fill='#1e1e24' stroke='#000' stroke-width='.25'/>"
                "<path d='M-3.4 9 L4.6 9' stroke='#c8d0d8' stroke-width='.7' stroke-linecap='round'/><path d='M-2.6 8 L-2.6 9 M3 8 L3 9' stroke='#8a929a' stroke-width='.4'/>"
                "<path d='M-1 3.6 L1 4.2 M-1 4.8 L1 5.4' stroke='#ffffff' stroke-width='.3'/></g>")
    return d, [], over

def gingerbread_more():
    d = []
    over = []
    cols = ['#e8304a', '#3ab04a', '#ffcc2a', '#3a8ae8', '#ff8ad0']
    for k in range(40):                    # sprinkles
        a = TAU * h(k * 3 + 7)
        x, y = at(45 + 4 * h(k + 2), a)
        over.append("<rect x='-.6' y='-.18' width='1.2' height='.36' rx='.18' transform='translate(%s) rotate(%s)' fill='%s'/>" % (P(x, y), f(360 * h(k + 5)), cols[k % 5]))
    for k in range(18):                    # icing running off the outer edge
        a = TAU * (k + 0.25) / 18
        x, y = at(R_OUT - 0.4, a)
        over.append(g(x, y, math.degrees(a) + 180) + "<path d='M-1 0 Q-1 %s 0 %s Q1 %s 1 0Z' fill='#ffffff'/></g>" % (f(-1.4 - 1.2 * h(k)), f(-2.2 - 1.2 * h(k)), f(-1.4 - 1.2 * h(k))))
    over.append(g(50, -7.6) + "<path d='M-1.4 -2.4 L0 -1.8 L-1.4 -1.2Z M1.4 -2.4 L0 -1.8 L1.4 -1.2Z' fill='#e8304a' stroke='#8a0a1a' stroke-width='.2'/>"
                + circ(0, 3.8, 0.65, '#ffcc2a') + '</g>')
    # a gingerbread heart at the bottom, iced, a red bow
    over.append("<path d='M50 110 C44 105.6 43 101.6 46 100.2 C48 99.4 49.4 100.6 50 102 C50.6 100.6 52 99.4 54 100.2 C57 101.6 56 105.6 50 110Z' fill='url(#gb)' stroke='#4a2808' stroke-width='.4'/>"
                "<path d='M50 108.4 C45.6 105 45 102.4 46.6 101.6 C48 101 49.2 102 50 103.4 C50.8 102 52 101 53.4 101.6 C55 102.4 54.4 105 50 108.4Z' fill='none' stroke='#ffffff' stroke-width='.45' stroke-dasharray='.7 .5'/>"
                "<path d='M50 101.4 L47.6 99.8 L47.6 102.6Z M50 101.4 L52.4 99.8 L52.4 102.6Z' fill='#e8304a' stroke='#8a0a1a' stroke-width='.25'/>" + circ(50, 101.4, 0.6, '#c8202a'))
    return d, [], over

def castle_more():
    d = [glow_def('tg', '#ffb84a')]
    over = []
    for A in (40, 80, 120, 240, 280, 320):  # arrow slits
        x, y = at(47.6, math.radians(A))
        over.append(g(x, y, A) + "<rect x='-.35' y='-1.6' width='.7' height='3.2' fill='#1e1e24'/><rect x='-1' y='-.3' width='2' height='.6' fill='#1e1e24'/></g>")
    # ivy up the left side
    ivy = 'M' + ' L'.join(P(*at(R_OUT - 0.4 + 0.8 * math.sin(k * 0.9), math.radians(200 + k * 3))) for k in range(26))
    over.append("<path d='%s' fill='none' stroke='#2f5a1e' stroke-width='.45'/>" % ivy)
    for k in range(13):
        x, y = at(R_OUT - 0.4 + 0.8 * math.sin(k * 1.8), math.radians(200 + k * 6))
        over.append(leaf(x, y, 2.4, 1.3, 200 + k * 6 + (70 if k % 2 else -70), '#4a8a2a', '#1e4a0a', vein=False))
    # banners hanging on either side
    for x, s in ((1.6, -1), (98.4, 1)):
        over.append(g(x, 40, 0) + "<path d='M-2.6 -4 L2.6 -4 L2.6 6 L0 4 L-2.6 6Z' fill='#b8202a' stroke='#5a0a10' stroke-width='.35'/>"
                    "<path d='M-2.6 -4 L2.6 -4' stroke='#8a6010' stroke-width='.8' stroke-linecap='round'/>"
                    "<path d='M0 -1.6 L1.2 .4 L0 2.4 L-1.2 .4Z' fill='#ffd23f'/><path d='M-2.2 -2.6 L2.2 -2.6 M-2.2 5 L-.4 3.8 M2.2 5 L.4 3.8' stroke='#ffd23f' stroke-width='.3'/></g>")
    # torches by the gate, the moat under it
    for x in (38.2, 61.8):
        over.append(circ(x, 93.2, 3.6, 'url(#tg)') + "<path d='M%s 98 L%s 95' stroke='#4a3a2a' stroke-width='.8' stroke-linecap='round'/>" % (f(x), f(x))
                    + "<path d='M%s 95 Q%s 92.6 %s 90.8 Q%s 92.6 %s 95Z' fill='#ffb84a' stroke='#e8602a' stroke-width='.3'/>" % (f(x - 1), f(x - 1.2), f(x), f(x + 1.2), f(x + 1)))
    over.append("<path d='M34 104.6 Q50 102.6 66 104.6 L64 108 Q50 109.6 36 108Z' fill='#3a7ab8' stroke='#1e4a7a' stroke-width='.4'/>"
                "<path d='M40 105.8 Q43 105 46 105.8 M52 106.2 Q55 105.4 58 106.2' fill='none' stroke='#b8e0ff' stroke-width='.4'/>")
    for k in range(5):                     # cracks in the stone
        a = TAU * h(k * 5 + 3)
        x, y = at(46 + 3 * h(k), a)
        over.append("<path d='M%s l.6 .9 l-.4 .8 l.7 .7' fill='none' stroke='#2a2e34' stroke-width='.3'/>" % P(x, y))
    return d, [], over

def moon_more():
    d = []
    over = []
    # a nightcap on the crescent's horn, a cloud under the ring
    over.append(g(44, -12.4, -38) + "<path d='M-3 1 Q0 -1 3 1 L1 -6 Q-.6 -8 -2.6 -6.6Z' fill='#3a5ad8' stroke='#1a2a6a' stroke-width='.35'/>"
                "<path d='M-3.2 1 Q0 -.6 3.2 1' fill='none' stroke='#ffffff' stroke-width='1.1' stroke-linecap='round'/>" + circ(-2.8, -7, 1.1, '#ffffff') + '</g>')
    over.append(''.join(circ(x, y, r, '#eae6ff', " stroke='#b8b0e8' stroke-width='.3'") for x, y, r in [(43, 104, 3.4), (48.6, 102.2, 4.2), (54.4, 103.6, 3.6), (58.6, 105.2, 2.6), (39.4, 105.6, 2.4)])
                + "<path d='M38 107 L61 107' stroke='#eae6ff' stroke-width='2.4' stroke-linecap='round'/>")
    # a constellation at the bottom right, a shooting star at the top left
    pts = [(86, 84), (90, 90), (95.6, 88.4), (93, 95), (87.4, 97.6)]
    over.append("<path d='M%s' fill='none' stroke='#c8c0f0' stroke-width='.3' opacity='.8'/>" % ' L'.join(P(*p) for p in pts))
    over.append(''.join(star4(x, y, 1.1 + 0.4 * (k % 2), '#fff6d8') for k, (x, y) in enumerate(pts)))
    over.append("<path d='M4 18 L14 10' stroke='#ffffff' stroke-width='.5' stroke-linecap='round' opacity='.7'/>" + star4(14.6, 9.6, 1.6, '#fff6d8'))
    return d, [], over

MORE30 = {'igloo': igloo_more, 'knit': knit_more, 'bamboo': bamboo_more, 'honey': honey_more, 'sushi': sushi_more, 'mosaic': mosaic_more,
          'celtic': celtic_more, 'origami': origami_more, 'chess': chess_more, 'music': music_more, 'mushroom': mushroom_more,
          'lace': lace_more, 'egypt': egypt_more, 'anchor': anchor_more, 'butterfly': butterfly_more, 'artdeco': artdeco_more,
          'rink': rink_more, 'gingerbread': gingerbread_more, 'castle': castle_more, 'moon': moon_more}
FRAMES = [(k, more(fn, MORE30[k]) if k in MORE30 else fn) for k, fn in FRAMES]


# the ten that move: more in their still picture
def fireworks_more():
    over = []
    # a town's roofs at the bottom, their windows lit
    town = [(30, 6), (35, 9), (40, 5), (45, 11), (51, 7), (56, 10), (61, 6), (66, 8)]
    x0 = 28
    for x, hh in town:
        over.append("<path d='M%s 106 L%s %s L%s %s L%s 106Z' fill='#0a0c1e' stroke='#1e2250' stroke-width='.25'/>" % (f(x0), f(x0), f(106 - hh), f(x + 0.4), f(106 - hh), f(x + 0.4)))
        for j in range(int(hh // 3)):
            over.append("<rect x='%s' y='%s' width='.9' height='.9' fill='%s'/>" % (f(x0 + 1.2), f(106 - hh + 1.4 + j * 2.6), '#ffd86a' if (j + int(x)) % 3 else '#2a2e5a'))
        x0 = x + 0.4
    over.append("<path d='M%s 106 L%s %s L%s 106Z' fill='#0a0c1e'/>" % (f(45), f(47.4), f(92), f(49.8)))
    # rockets rising, their trails
    for x, y, L in [(20, 96, 10), (80, 94, 12)]:
        over.append("<path d='M%s %s L%s %s' stroke='#ffd86a' stroke-width='.5' stroke-dasharray='.6 .9' opacity='.8'/>" % (f(x), f(y), f(x + 2), f(y - L)) + circ(x + 2, y - L, 0.8, '#fff2b0'))
    return [], [], over

def snowglobe_more():
    d = [lin('ft', [(0, '#4a9a4a'), (1, '#1e5a2a')], 0, 1)]
    over = []
    # snow banked at the bottom of the glass, firs and a cottage in it
    over.append("<path d='%s' fill='#ffffff' opacity='.95'/>" % sector(R_OUT - 0.6, R_IN + 0.4, math.radians(150), math.radians(210)))
    for A, s in [(160, 1), (170, 0.8), (195, 0.9), (204, 0.7)]:
        x, y = at(47, math.radians(A))
        over.append(g(x, y, A + 180, s) + "<path d='M0 -4 L2.2 0 L1 0 L2.8 3 L-2.8 3 L-1 0 L-2.2 0Z' fill='url(#ft)' stroke='#0e3a14' stroke-width='.25'/>"
                    "<path d='M-1.4 .6 L1.4 .6' stroke='#ffffff' stroke-width='.5'/></g>")
    x, y = at(46.8, math.radians(182))
    over.append(g(x, y, 2) + "<path d='M-2.2 1.6 L-2.2 -.6 L0 -2.4 L2.2 -.6 L2.2 1.6Z' fill='#c8603a' stroke='#5a2410' stroke-width='.25'/>"
                "<path d='M-2.8 -.4 L0 -2.8 L2.8 -.4' fill='none' stroke='#ffffff' stroke-width='.7' stroke-linecap='round'/><rect x='-.5' y='-.2' width='1' height='1' fill='#ffd86a'/></g>")
    # the base's gold trim and its wind-up key
    over.append("<path d='M31.6 101 L68.4 101' stroke='url(#gp)' stroke-width='.7'/><path d='M30.4 105 L69.6 105' stroke='url(#gp)' stroke-width='.5'/>")
    over.append("<path d='M71 104 L75 104' stroke='url(#gp)' stroke-width='.9'/>" + circ(76.6, 102.6, 1.6, 'none', " stroke='url(#gp)' stroke-width='.9'") + circ(76.6, 105.4, 1.6, 'none', " stroke='url(#gp)' stroke-width='.9'"))
    return d, [], over

def carousel_more():
    d = []
    over = []
    # mirrors on the canopy's edge, bunting out to either side
    for k in range(4):
        over.append("<ellipse cx='%s' cy='1.4' rx='.7' ry='1' fill='#a8dcff' stroke='url(#gp2)' stroke-width='.35'/>" % f(40.4 + k * 6.4))
    for s in (-1, 1):
        x1, y1 = at(R_OUT + 1, math.radians(s * 60))
        over.append("<path d='M%s Q%s %s' fill='none' stroke='#8a6010' stroke-width='.3'/>" % (P(50 + s * 13, 2), P(50 + s * 22, 6), P(x1, y1)))
        for k in range(5):
            t = (k + 0.5) / 5
            bx = (1 - t) ** 2 * (50 + s * 13) + 2 * (1 - t) * t * (50 + s * 22) + t ** 2 * x1
            by = (1 - t) ** 2 * 2 + 2 * (1 - t) * t * 6 + t ** 2 * y1
            over.append("<path d='M%s L%s L%sZ' fill='%s'/>" % (P(bx - 1, by), P(bx + 1, by), P(bx, by + 2.2), ['#3a8ae8', '#ffd23f', '#e8304a', '#3ab04a', '#ff8ad0'][k]))
    return d, [], over

def disco_more():
    d = []
    under = []
    cols = ['#ff5ad0', '#5ad0ff', '#7aff8a', '#ffd23f', '#c07aff', '#ff7a5a']
    for k in range(10):                    # beams from the ball
        a = math.radians(-70 + k * 15.5)
        under.append("<path d='M50 1.6 L%s L%sZ' fill='%s' opacity='.18'/>" % (P(50 + 22 * math.sin(a - 0.05), 1.6 - 22 * math.cos(a - 0.05)), P(50 + 22 * math.sin(a + 0.05), 1.6 - 22 * math.cos(a + 0.05)), cols[k % 6]))
    over = []
    # a lit dance floor under the ring
    for i in range(6):
        for j in range(2):
            x = 35 + i * 5 - j * 1.4
            over.append("<path d='M%s %s L%s %s L%s %s L%s %sZ' fill='%s' stroke='#1e222a' stroke-width='.25' opacity='.9'/>"
                        % (f(x + j * 0.6), f(103 + j * 3), f(x + 5 + j * 0.6), f(103 + j * 3), f(x + 5 + 1.4 + j * 0.6), f(106 + j * 3), f(x + 1.4 + j * 0.6), f(106 + j * 3), cols[(i + j * 3) % 6]))
    over.append(star4(36, 2, 1.6) + star4(64, 4, 1.2) + star4(8, 30, 1.4) + star4(92, 70, 1.4))
    return d, under, over

def penguins_more():
    d = []
    over = []
    for k in range(10):                    # cracks in the floe
        a = TAU * h(k * 3 + 5)
        x, y = at(45.6 + 3 * h(k + 2), a)
        over.append("<path d='M%s l1 .6 l.4 1.2 l1 .4' fill='none' stroke='#8ab4d0' stroke-width='.3'/>" % P(x, y))
    # a fishing hole at the bottom, a fish beside it
    over.append("<ellipse cx='50' cy='106' rx='6' ry='2.4' fill='#1e5a8a' stroke='#ffffff' stroke-width='.9'/><path d='M46 106 Q50 105 54 106' fill='none' stroke='#8ad0f0' stroke-width='.4'/>")
    over.append(g(60, 108, -10) + "<path d='M-3 0 Q0 -1.6 3 0 Q0 1.6 -3 0Z M3 0 L5 -1.4 L5 1.4Z' fill='#7ab8e0' stroke='#2a5a8a' stroke-width='.3'/>" + circ(-1.8, -0.3, 0.3, '#1a1a1a') + '</g>')
    for A in (40, 140, 220, 320):
        over.append(star4(*at(47, math.radians(A)), r=1.2))
    return d, [], over

def candles_more():
    d = [lin('pc', [(0, '#a8743a'), (1, '#5a3410')])]
    over = []
    for k in range(8):                     # wax running down each candle
        a = TAU * k / 8
        hgt = 7.6 if k % 2 else 9.6
        x, y = at(R_OUT - 1, a)
        over.append(g(x, y, math.degrees(a)) + "<path d='M-2.1 -%s Q-2.6 -%s -2.1 -%s M1.6 -%s Q2.4 -%s 2.1 -%s' fill='none' stroke='#fffaf0' stroke-width='.7' stroke-linecap='round'/></g>"
                    % (f(hgt - 0.4), f(hgt - 2), f(hgt - 3.2), f(hgt - 0.3), f(hgt - 1.4), f(hgt - 2.4)))
    for k in range(8):                     # pine cones and red bows between them
        a = TAU * (k + 0.5) / 8
        x, y = at(R_OUT + 0.6, a)
        if k % 2:
            over.append(g(x, y, math.degrees(a)) + "<ellipse cx='0' cy='-1.6' rx='1.5' ry='2.2' fill='url(#pc)' stroke='#3a200a' stroke-width='.3'/>"
                        "<path d='M-1.2 -2.4 L1.2 -1.6 M-1.3 -1 L1.3 -.2 M-1 -3.4 L1 -2.8' stroke='#3a200a' stroke-width='.3'/></g>")
        else:
            over.append(g(x, y, math.degrees(a)) + "<path d='M0 -1 L-2.4 -2.6 L-2.4 .6Z M0 -1 L2.4 -2.6 L2.4 .6Z M-.4 -1 L-1.4 1.8 M.4 -1 L1.4 1.8' fill='#d8202a' stroke='#6a0a0a' stroke-width='.3'/>" + circ(0, -1, 0.6, '#b8101a') + '</g>')
    return d, [], over

def radar_more():
    d = []
    over = []
    for k in range(36):                    # degree ticks on the bezel
        a = TAU * k / 36
        over.append("<path d='M%s L%s' stroke='#1e242a' stroke-width='%s'/>" % (P(*at(R_OUT - 0.1, a)), P(*at(R_OUT - (1.1 if k % 3 == 0 else 0.6), a)), '.35' if k % 3 == 0 else '.2'))
    for r in (45.4, 48):
        over.append(circ(50, 50, r, 'none', " stroke='#2aff7a' stroke-width='.2' opacity='.4' stroke-dasharray='.5 .8'"))
    # the dish on top
    over.append("<path d='M50 0 L50 -4' stroke='#8a929a' stroke-width='.9'/><path d='M44 -8 Q50 -3 56 -8 Q50 -5 44 -8Z' fill='url(#bz2)' stroke='#3a4048' stroke-width='.35'/>"
                "<path d='M50 -6.2 L50 -10' stroke='#3a4048' stroke-width='.4'/>" + circ(50, -10.2, 0.6, '#ff4a4a'))
    return d, [], over

def jellyfish_more():
    d = []
    over = []
    # coral at the bottom, a starfish on the ring, two small fish
    for x, s, col in [(40, 1, '#ff7a6a'), (58, 0.85, '#ffb04a')]:
        over.append(g(x, 104, 0, s) + "<path d='M0 4 L0 -2 M0 0 L-3 -4 M0 -1 L3 -5 M-3 -4 L-4 -7 M-3 -4 L-1.4 -6.6 M3 -5 L4.4 -7.4 M3 -5 L1.6 -7.6' fill='none' stroke='%s' stroke-width='1.3' stroke-linecap='round'/></g>" % col)
    over.append(starfish(*at(R_OUT - 1, math.radians(58)), r=3, a=0.3))
    for x, y, a in [(12, 22, 20), (88, 76, -160)]:
        over.append(g(x, y, a) + "<path d='M-3 0 Q0 -1.8 3 0 Q0 1.8 -3 0Z M-3 0 L-5 -1.4 L-5 1.4Z' fill='#ffd23f' stroke='#a87a0a' stroke-width='.3'/>"
                    "<path d='M-.6 -1.3 L-.6 1.3' stroke='#2a2a2a' stroke-width='.5'/>" + circ(1.8, -0.3, 0.3, '#1a1a1a') + '</g>')
    return d, [], over

def balloons_more():
    d = [lin('hb', [(0, '#ff8a5a'), (1, '#d8402a')])]
    over = []
    # a hot-air balloon at the top, birds
    over.append(g(50, -9) + "<path d='M0 -8 C6 -8 7 -2 4 2 L1.6 4.4 L-1.6 4.4 L-4 2 C-7 -2 -6 -8 0 -8Z' fill='url(#hb)' stroke='#7a1a0a' stroke-width='.4'/>"
                "<path d='M0 -8 C2.4 -6 2.4 0 1.6 4.4 M0 -8 C-2.4 -6 -2.4 0 -1.6 4.4' fill='none' stroke='#ffd23f' stroke-width='.7'/>"
                "<path d='M-1.6 4.4 L-1.2 6.4 M1.6 4.4 L1.2 6.4' stroke='#5a3410' stroke-width='.3'/><rect x='-1.4' y='6.4' width='2.8' height='2' rx='.3' fill='#a8743a' stroke='#5a3410' stroke-width='.3'/></g>")
    for x, y, s in [(14, 12, 1), (20, 8, 0.7), (86, 30, 0.8)]:
        over.append("<path d='M%s Q%s %s Q%s %s' fill='none' stroke='#2a4a6a' stroke-width='%s' stroke-linecap='round'/>" % (P(x - 2.4 * s, y), P(x - 1.2 * s, y - 1.6 * s), P(x, y), P(x + 1.2 * s, y - 1.6 * s), P(x + 2.4 * s, y), f(0.5 * s)))
    return d, [], over

def lava_more():
    d = [lin('vc', [(0, '#5a4a4e'), (1, '#1e1618')], 0, 1)]
    under, over = [], []
    # a volcano on top, glowing, smoke over it
    under.append("<path d='M36 4 L45 -8 L55 -8 L64 4Z' fill='url(#vc)' stroke='#000' stroke-width='.4'/><path d='M45 -8 Q50 -6 55 -8 Q50 -9.6 45 -8Z' fill='#ff8a1a'/>"
                 "<path d='M47 -7.4 Q46 -3 47.6 1 M52.6 -7.4 Q54 -2 52 2' fill='none' stroke='#ff6a1a' stroke-width='.8' stroke-linecap='round'/>")
    under.append(''.join(circ(x, y, r, '#5a5458', " opacity='.75'") for x, y, r in [(49, -11, 2.4), (52, -13.4, 2), (48.6, -15.6, 1.6), (51.4, -17.4, 1.2)]))
    for k in range(8):                     # obsidian shards on the ring
        a = TAU * (k + 0.3) / 8
        x, y = at(R_OUT - 0.2, a)
        over.append(g(x, y, math.degrees(a)) + "<path d='M-1.2 .4 L-.4 -2.6 L.6 -3.4 L1.2 .4Z' fill='#141014' stroke='#4a3a44' stroke-width='.25'/><path d='M-.3 -2.2 L.3 -2.8' stroke='#8a7a90' stroke-width='.25'/></g>")
    for k in range(6):                     # cracks branching off
        a = TAU * (k + 0.4 * h(k)) / 16 * 2.7
        x, y = at(47.4, a)
        over.append("<path d='M%s l1.2 -.6 l.8 .8' fill='none' stroke='#ff8a1a' stroke-width='.4'/>" % P(x, y))
    return d, under, over

AMORE = {'fireworks': fireworks_more, 'snowglobe': snowglobe_more, 'carousel': carousel_more, 'disco': disco_more, 'penguins': penguins_more,
         'candles': candles_more, 'radar': radar_more, 'jellyfish': jellyfish_more, 'balloons': balloons_more, 'lava': lava_more}
ANIM = [(k, anim_more(fn, AMORE[k]) if k in AMORE else fn) for k, fn in ANIM]


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'svg':
        print(svg(dict(FRAMES)[sys.argv[2]]))
        sys.exit()
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'css', 'frames.css')
    s = open(path).read()
    block = css()
    m = re.search(r'/\* the frames found only in chests .*?/\* chest frames end \*/', s, re.S)
    s = s[:m.start()] + block + s[m.end():] if m else s.rstrip('\n') + '\n' + block + '\n'
    open(path, 'w').write(s)
    print('css/frames.css: %d chest frames, %d that move' % (len(FRAMES), len(ANIM)))
