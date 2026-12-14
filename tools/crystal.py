#!/usr/bin/env python3
"""The Crystal frame, redrawn 14 Dec 2026 as one whole (the owner: after
Aura and Fire, "fa actualizari si pentru crystal frame"; it was a purple
ring with crystals stood on it here and there). Now the ring is crystal
itself: a mass of amethyst points all round in two rows (the back one longer
and in shadow, the front one lit), longest in two great clusters, their
roots in a band of agate, with a fringe of tiny crystals glittering round
the portrait. (A geode with a stone crust was tried first: heavy, and its
crystals still read as needles stuck on.) Flat SVG, no filters.

    python3 tools/crystal.py        the two CSS rules that stand in css/frames.css

Units: the frame is a circle of radius 50 at 50,50; ::before is the
frame's box grown 20% each way (viewBox -20 -20 140 140)."""
import math, sys
from urllib.parse import quote

def h(i):
    x = math.sin(i * 12.9898 + 78.233) * 43758.5453
    return x - math.floor(x)

def f(v):
    s = ('%.2f' % v).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s

def P(x, y): return f(x) + ' ' + f(y)

def at(r, a): return 50 + r * math.sin(a), 50 - r * math.cos(a)

def wob(a):      # the geode is not quite round
    return 0.9 * math.sin(3 * a + 1.1) + 0.6 * math.sin(5 * a + 0.3) + 0.35 * math.sin(9 * a + 2.0)

def loop(rf, n=120):
    pts = [at(rf(2 * math.pi * k / n), 2 * math.pi * k / n) for k in range(n)]
    return 'M' + ' L'.join(P(*p) for p in pts) + 'Z'

def band(r1, r2):    # the ring between two wobbling radii (evenodd)
    return loop(r1) + loop(r2)

R_IN = 43.6

def prism(x, y, ang, L, w, i, shade=False):
    """one amethyst point, rooted at x,y, growing along ang (from the top,
    clockwise): two faces, light and dark, the ridge between, the tip cut"""
    ux, uy = math.sin(ang), -math.cos(ang)
    px, py = -uy, ux                         # across it
    tipL = L - w * 1.1
    def pt(s, t): return P(x + ux * t + px * s, y + uy * t + py * s)
    hw = w / 2
    left = 'M%s L%s L%s L%sZ' % (pt(-hw, 0), pt(-hw, tipL), pt(0, L), pt(0, 0))
    right = 'M%s L%s L%s L%sZ' % (pt(0, 0), pt(0, L), pt(hw, tipL), pt(hw, 0))
    lit = ('#b9a0f0' if i % 2 else '#a88ae8') if shade else ('#f1e9ff' if i % 2 else '#dccdff')
    dark = ('#4e2fa0' if i % 3 else '#43278e') if shade else ('#8a68dc' if i % 3 else '#7451cc')
    return ("<path d='%s' fill='%s'/>" % (left, lit)
            + "<path d='%s' fill='%s'/>" % (right, dark)
            + "<path d='M%s L%s L%s L%s L%sZ' fill='none' stroke='#2e1a66' stroke-width='.45' stroke-linejoin='round'/>" % (pt(-hw, 0), pt(-hw, tipL), pt(0, L), pt(hw, tipL), pt(hw, 0))
            + "<path d='M%s L%s M%s L%s' stroke='#ffffff' stroke-width='.35' stroke-linecap='round' opacity='.8'/>" % (pt(0, 0.6), pt(0, L - 0.4), pt(-hw * 0.5, 0.8), pt(-hw * 0.5, tipL - 0.4))
            + "<path d='M%s L%s L%s' fill='none' stroke='#2e1a66' stroke-width='.3' opacity='.6'/>" % (pt(-hw, tipL), pt(0, tipL + w * 0.25), pt(hw, tipL)))

def star(x, y, r):
    k = r * 0.22
    return "<path d='M%s L%s L%s L%s L%s L%s L%s L%sZ' fill='#ffffff'/>" % (
        P(x, y - r), P(x + k, y - k), P(x + r, y), P(x + k, y + k), P(x, y + r), P(x - k, y + k), P(x - r, y), P(x - k, y - k))

def grow(a):     # how long the crystals grow here: two great clusters and a small one
    g = 0.0
    for c, w, k in [(-0.8, 0.55, 1.0), (2.45, 0.5, 0.8), (4.3, 0.35, 0.45)]:
        d = math.atan2(math.sin(a - c), math.cos(a - c))
        g += k * math.exp(-(d / w) ** 2)
    return g

def svg():
    o = []
    # the crystals: two rows round the ring, the back one longer and in
    # shadow, the front one shorter and lit; their roots under the agate
    for row, (n, base, var, shade) in enumerate([(40, 6.5, 13.0, True), (46, 4.0, 7.5, False)]):
        for i in range(n):
            a = 2 * math.pi * (i + 0.5 * row + 0.35 * h(i * 3 + row * 97)) / n
            L = base + var * grow(a) + 2.2 * h(i * 5 + row * 31)
            d = (h(i * 7 + row * 13) - 0.5) * 0.75
            w = 3.8 + 2.4 * h(i * 11 + row * 17) + 1.6 * grow(a)
            x, y = at(47.2 + 0.5 * wob(a), a)
            o.append(prism(x, y, a + d, L + 3.2, w, i + row * 50, shade))
    # the agate the crystals grow from, band by band, the outside rough
    o.append("<path fill-rule='evenodd' fill='#3d2478' d='%s'/>" % band(lambda a: 50.6 + 0.6 * wob(a) + 0.35 * math.sin(29 * a), lambda a: 49.8 + 0.5 * wob(a)))
    bands = [(49.8, 49.0, '#c9b8f4'), (49.0, 48.5, '#ffffff'), (48.5, 47.5, '#7d5bd0'),
             (47.5, 46.8, '#e4dbff'), (46.8, 45.9, '#5a3aa8'), (45.9, 45.2, '#b49cf0')]
    for r1, r2, col in bands:
        o.append("<path fill-rule='evenodd' fill='%s' d='%s'/>" % (col, band(lambda a, r=r1: r + 0.5 * wob(a) * (r - R_IN) / 7.4,
                                                                             lambda a, r=r2: r + 0.5 * wob(a) * (r - R_IN) / 7.4)))
    # the fringe of tiny crystals round the portrait
    n = 64
    for i in range(n):
        a0 = 2 * math.pi * i / n
        a1 = 2 * math.pi * (i + 1) / n
        am = (a0 + a1) / 2
        L = 1.4 + 1.3 * h(i + 500)
        base = 45.4
        A, B, T = at(base, a0), at(base, a1), at(base - L, am)
        o.append("<path d='M%s L%s L%sZ' fill='%s'/>" % (P(*A), P(*T), P(*B), '#f4eeff' if i % 2 else '#a88ae8'))
    o.append("<circle cx='50' cy='50' r='%s' fill='none' stroke='#2e1a66' stroke-width='.5' opacity='.6'/>" % f(R_IN + 0.2))
    # glints on the crystals
    for a, r, sz in [(-0.8, 62, 2.6), (-0.55, 57, 1.6), (2.45, 60, 2.2), (2.7, 55.5, 1.4), (4.3, 56, 1.5), (1.1, 54.5, 1.2), (5.6, 54, 1.1)]:
        x, y = at(r, a)
        o.append(star(x, y, sz))
    return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='-20 -20 140 140'>%s</svg>" % ''.join(o)

def url(s):
    return 'url("data:image/svg+xml,' + quote(s, safe=" =:/'.,-") + '")'

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'svg':
        print(svg())
    else:
        print(".pf-crystal{ background:#d8ccff; position:relative; box-shadow:0 0 9px rgba(170,150,255,.6); }")
        print(".pf-crystal::before{ content:''; position:absolute; inset:-20%; z-index:1; pointer-events:none; background:" + url(svg()) + " 0 0 / 100% 100% no-repeat; }")
