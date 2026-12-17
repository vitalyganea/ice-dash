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
@keyframes cfxSpinR{ to{ transform:rotate(-360deg); } }
@keyframes cfxRipple{ 0%{ opacity:.9; transform:scale(.96); } 100%{ opacity:0; transform:scale(1.1); } }
@keyframes cfxBlink{ 0%, 100%{ opacity:0; } 45%, 55%{ opacity:1; } }
@keyframes cfxRise{ 0%{ opacity:0; transform:translateY(5%); } 20%{ opacity:1; } 80%{ opacity:1; } 100%{ opacity:0; transform:translateY(-5%); } }
@keyframes cfxStorm{ 0%, 100%{ opacity:0; } 3%{ opacity:1; } 6%{ opacity:.1; } 9%{ opacity:1; } 15%{ opacity:0; } 60%{ opacity:0; } 62%{ opacity:.9; } 66%{ opacity:0; } }
@keyframes cfxRain{ 0%{ opacity:.9; transform:translateY(-2.5%); } 100%{ opacity:.9; transform:translateY(2.5%); } }
@keyframes cfxBeat{ 0%, 45%, 100%{ transform:scale(1); } 12%{ transform:scale(1.06); } 28%{ transform:scale(1.03); } }
@keyframes cfxTick{ to{ transform:rotate(360deg); } }"""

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
