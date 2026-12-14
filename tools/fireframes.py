#!/usr/bin/env python3
"""Two frames drawn here, redrawn 14 Dec 2026 each as one whole, not a
ring with flames stuck on (the owner, of Aura, "focul albastru parca e
lipit de cerc", and then "refa si fire frame sa arate tot ca un tot
intreg"): Fire (for golden fish, still), a real fire, and Aura (ANIME, it
moves on the big card), an anime power-up aura, kept apart in style (the
owner: "exista impresia ca aura este copia la fire"): flat tones, an ink
line, spikes shooting up, flickering drawing by drawing.

Fire: every layer of flame is one closed shape, the ring band and its
tongues together, coloured by one radial gradient centred on the portrait,
so the root of each flame is the ring itself and the colour runs from
white-hot at the portrait's edge out to nothing at the tips. The tongues
lean upward, tallest at the top. Aura: the same idea in three flat tones. No SVG filters (blur filters drew stray pieces on the
owner's GPU Chrome).

    python3 tools/fireframes.py aura     the four CSS rules of Aura
    python3 tools/fireframes.py fire     the two CSS rules of Fire
They stand in css/frames.css in place of the old ones.

Units: the frame is a circle of radius 50 at 50,50; ::before is the
frame's box grown 20% each way (viewBox -20 -20 140 140), the moving layer
.pfx 45% (viewBox -45 -45 190 190)."""
import math, sys
from urllib.parse import quote

def h(i):        # a fixed pseudo-random in [0, 1)
    x = math.sin(i * 12.9898 + 78.233) * 43758.5453
    return x - math.floor(x)

def f(v):
    s = ('%.1f' % v).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s

def P(x, y): return f(x) + ' ' + f(y)

def at(r, a):    # a point at radius r, angle a from the top, clockwise
    return 50 + r * math.sin(a), 50 - r * math.cos(a)

class Fire:
    def __init__(self, **k):
        self.__dict__.update(k)

    def path(self, scale, phase, var, lift, seed=0):
        """one layer's outline: the inner circle (cut out), then the outer
        edge tongue by tongue. var 0 is the still shape, 1.. its flickers"""
        R_IN, R_V, N = self.r_in, self.r_v, self.n
        d = ['M%s A%s %s 0 1 0 %s A%s %s 0 1 0 %s Z' % (P(50, 50 - R_IN), f(R_IN), f(R_IN), P(50, 50 + R_IN), f(R_IN), f(R_IN), P(50, 50 - R_IN))]
        step = 2 * math.pi / N
        pts = []
        for i in range(N):
            a0 = (i + phase) * step
            a1 = a0 + step
            am = a0 + step / 2
            top = (1 + math.cos(am)) / 2               # 1 at the top, 0 at the bottom
            L = scale * (self.low + self.high * top ** self.curve)
            q = i * 7 + seed * 101
            L *= 0.62 + 0.5 * h(q + 1) if i % 2 else 0.9 + 0.25 * h(q + 2)
            if var:
                L *= 0.74 + 0.5 * h(i * 13 + var * 31 + seed * 7)
            nx, ny = math.sin(am), -math.cos(am)
            k = lift * (0.35 + 0.65 * (1 - top))       # the sides lean most
            dx, dy = nx, ny - k
            dl = math.hypot(dx, dy); dx /= dl; dy /= dl
            sway = (h(i * 5 + var * 17 + seed * 3) - 0.5) * 0.55 if var else 0
            dx, dy = dx * math.cos(sway) - dy * math.sin(sway), dx * math.sin(sway) + dy * math.cos(sway)
            bx, by = at(R_V, am)
            T = (bx + dx * L, by + dy * L)
            pts.append((at(R_V, a0), T, at(R_V, a1), (nx, ny), (dx, dy), L))
        d.append('M' + P(*pts[0][0]))
        for vl, T, vr, n, dd, L in pts:
            c1 = (vl[0] + n[0] * L * 0.42, vl[1] + n[1] * L * 0.42)
            c2 = (T[0] - dd[0] * L * 0.42 - n[1] * L * 0.10, T[1] - dd[1] * L * 0.42 + n[0] * L * 0.10)
            d.append('C%s %s %s' % (P(*c1), P(*c2), P(*T)))
            c3 = (T[0] - dd[0] * L * 0.30 - n[1] * L * 0.28, T[1] - dd[1] * L * 0.30 + n[0] * L * 0.28)
            c4 = (vr[0] + n[0] * L * 0.30, vr[1] + n[1] * L * 0.30)
            d.append('C%s %s %s' % (P(*c3), P(*c4), P(*vr)))
        d.append('Z')
        return ''.join(d)

    def defs(self):
        out = []
        for gid, stops in self.grads.items():
            out.append("<radialGradient id='%s' gradientUnits='userSpaceOnUse' cx='50' cy='50' r='72'>" % gid
                       + ''.join("<stop offset='%s' stop-color='%s' stop-opacity='%s'/>" % (f(o), c, f(a)) for o, c, a in stops)
                       + '</radialGradient>')
        return '<defs>' + ''.join(out) + '</defs>'

    def layers(self, var=None, shrink=1.0, dur=None):
        body = ''
        for j, (gid, sc, ph, lift) in enumerate(self.layers_):
            if var is None:
                body += "<path fill-rule='evenodd' fill='url(#%s)' d='%s'/>" % (gid, self.path(sc * shrink, ph, 0, lift, j))
            else:
                v = [self.path(sc, ph, k, lift, j) for k in (0, 1, 2, 3)]
                body += ("<path fill-rule='evenodd' fill='url(#%s)' d='%s'><animate attributeName='d' dur='%ss' repeatCount='indefinite' calcMode='spline' keySplines='.45 0 .55 1;.45 0 .55 1;.45 0 .55 1;.45 0 .55 1' values='%s'/></path>"
                         % (gid, v[0], f(dur[j]), ';'.join([v[0], v[1], v[2], v[3], v[0]])))
        return body

def svg(fr, vb, body):
    return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='%s'>%s%s</svg>" % (vb, fr.defs(), body)

def url(s):
    return 'url("data:image/svg+xml,' + quote(s, safe=" =:/'.,-") + '")'

# ---------------------------------------------------------------- Aura ----
# Not a fire but an anime power-up aura (the owner, 14 Dec 2026: Aura looked
# like Fire's copy with more effects): drawn as a cel is, flat tones with hard
# edges and an ink line round the outside, no soft gradients; a teardrop
# round the avatar, tight at the bottom, its sharp spikes shooting straight
# up, the tallest high over the head. On the big card it flickers drawing by
# drawing, as an aura does in a cartoon, with bolts and rising streaks.
A_IN = 43.4                     # the portrait's edge
A_TONES = [                      # outside in: ink, deep blue, cyan, the white core
    ('#2340d8', 1.0, 0.0), ('#39b8ff', 0.68, 0.5), ('#e8fbff', 0.32, 0.25)]
A_INK = '#0a145a'

def a_path(scale, phase, var, seed, tall):
    """one tone's outline: the portrait cut out, then the spikes. var 0 the
    still drawing, 1.. the others; tall: how high the top spikes may reach"""
    N = 20
    d = ['M%s A%s %s 0 1 0 %s A%s %s 0 1 0 %s Z' % (P(50, 50 - A_IN), f(A_IN), f(A_IN), P(50, 50 + A_IN), f(A_IN), f(A_IN), P(50, 50 - A_IN))]
    step = 2 * math.pi / N
    pts = []
    for i in range(N):
        a0 = (i + phase) * step
        am = a0 + step / 2
        cs = math.cos(am)
        top = (1 + cs) / 2
        q = i * 7 + seed * 101
        L = scale * (3.2 + tall * top ** 1.6)
        L *= (0.55 + 0.45 * h(q + 1)) if i % 2 else (0.92 + 0.2 * h(q + 2))
        if var:
            L *= 0.8 + 0.4 * h(i * 13 + var * 31)
        nx, ny = math.sin(am), -cs
        k = 2.4 * max(0.0, min(1.0, (cs + 0.55) / 0.9))      # up on the top and sides, out at the bottom
        dx, dy = nx, ny - k
        dl = math.hypot(dx, dy); dx /= dl; dy /= dl
        if var:
            sw = (h(i * 5 + var * 17) - 0.5) * 0.3
            dx, dy = dx * math.cos(sw) - dy * math.sin(sw), dx * math.sin(sw) + dy * math.cos(sw)
        rv = 50.4 + scale * 1.2
        bx, by = at(rv, am)
        pts.append((at(rv, a0), (bx + dx * L, by + dy * L), (nx, ny), L))
    d.append('M' + P(*pts[0][0]))
    for k2, (v, T, n, L) in enumerate(pts):
        vn = pts[(k2 + 1) % N][0]
        # the spike: up one side to the point and down the other, each side a
        # little hollow, so the point is sharp
        m1 = ((v[0] + T[0]) / 2 + n[0] * 0.3 * L * 0.25, (v[1] + T[1]) / 2 + n[1] * 0.3 * L * 0.25)
        m2 = ((vn[0] + T[0]) / 2 + n[0] * 0.3 * L * 0.25, (vn[1] + T[1]) / 2 + n[1] * 0.3 * L * 0.25)
        c1 = ((m1[0] * 2 + v[0]) / 3 - (T[0] - v[0]) * 0.06, (m1[1] * 2 + v[1]) / 3 - (T[1] - v[1]) * 0.06)
        c2 = ((m2[0] * 2 + vn[0]) / 3 - (T[0] - vn[0]) * 0.06, (m2[1] * 2 + vn[1]) / 3 - (T[1] - vn[1]) * 0.06)
        d.append('Q%s %sQ%s %s' % (P(*c1), P(*T), P(*c2), P(*vn)))
    d.append('Z')
    return ''.join(d)

def a_tones(tall, var=None, ink=True):
    body = ''
    for j, (col, sc, ph) in enumerate(A_TONES):
        stroke = " stroke='%s' stroke-width='1.3' stroke-linejoin='round'" % A_INK if (ink and j == 0) else ''
        if var is None:
            body += "<path fill-rule='evenodd' fill='%s'%s d='%s'/>" % (col, stroke, a_path(sc, ph, 0, j, tall))
        else:   # drawing by drawing, all three tones together, as one cel
            v = [a_path(sc, ph, k, j, tall) for k in (0, 1, 2, 3)]
            body += ("<path fill-rule='evenodd' fill='%s'%s d='%s'><animate attributeName='d' dur='.44s' repeatCount='indefinite' calcMode='discrete' values='%s'/></path>"
                     % (col, stroke, v[0], ';'.join(v)))
    return body

def a_rim():     # the ring of light at the portrait's edge, inked inside
    return ("<circle cx='50' cy='50' r='44.6' fill='none' stroke='#ffffff' stroke-width='1.8'/>"
            "<circle cx='50' cy='50' r='43.6' fill='none' stroke='%s' stroke-width='.6' opacity='.55'/>" % A_INK)

def a_streaks(n, anim, seed=0):
    """straight streaks of light inside the aura, the lines an anime aura has"""
    out = ''
    for i in range(n):
        a = (h(i + 70 + seed) - 0.5) * 2 * 1.25
        r = 51.5 + 3 * h(i + 71 + seed)
        x, y = at(r, a)
        top = (1 + math.cos(a)) / 2
        ln = 3 + 9 * top * (0.5 + 0.5 * h(i + 72 + seed))
        col = '#ffffff' if i % 3 else '#bff4ff'
        if anim:
            dur = 0.7 + 0.6 * h(i + 73); beg = -h(i + 74) * 1.3
            out += ("<line x1='%s' y1='%s' x2='%s' y2='%s' stroke='%s' stroke-width='.7' stroke-linecap='round' opacity='0'>"
                    "<animateTransform attributeName='transform' type='translate' values='0 4;0 -18' dur='%ss' begin='%ss' repeatCount='indefinite'/>"
                    "<animate attributeName='opacity' values='0;1;0' dur='%ss' begin='%ss' repeatCount='indefinite'/></line>"
                    % (f(x), f(y - ln), f(x), f(y), col, f(dur), f(beg), f(dur), f(beg)))
        else:
            out += "<line x1='%s' y1='%s' x2='%s' y2='%s' stroke='%s' stroke-width='.6' stroke-linecap='round' opacity='.9'/>" % (f(x), f(y - ln), f(x), f(y), col)
    return out

def bolt(cx, cy, ang, size, i):
    """a little lightning bolt: a zigzag, a wide pale stroke under a thin white one"""
    pts = [(0, -1.0), (0.34, -0.38), (-0.18, -0.1), (0.3, 0.42), (-0.06, 0.62), (0.16, 1.0)]
    j = [(x + (h(i * 9 + k) - 0.5) * 0.25, y) for k, (x, y) in enumerate(pts)]
    c, s = math.cos(ang), math.sin(ang)
    pp = ' L'.join(P(cx + (x * c - y * s) * size, cy + (x * s + y * c) * size) for x, y in j)
    return ("<path d='M%s' fill='none' stroke='%s' stroke-width='2' stroke-linejoin='round' stroke-linecap='round'/>"
            "<path d='M%s' fill='none' stroke='#ffffff' stroke-width='.8' stroke-linejoin='round' stroke-linecap='round'/>") % (pp, A_INK, pp)

BOLTS = [(0.95, 62, 6.4), (1.95, 60, 5.6), (2.75, 57, 5.0), (3.6, 57.5, 5.2), (4.35, 60, 5.8), (5.35, 62, 6.2), (0.25, 70, 5.6)]

def a_still():
    body = a_tones(15.5) + a_rim() + a_streaks(9, False)
    for i, (a, r, s) in enumerate(BOLTS[:3]):
        x, y = at(r, a)
        body += bolt(x, y, a + 0.5, s * 0.8, i)
    return svg(Fire(grads={}), '-20 -20 140 140', body)

def a_base():    # the big card, before the aura flares: the ring of light
    return svg(Fire(grads={}), '-20 -20 140 140', a_tones(3, ink=True) + a_rim())

def a_moving():
    """the big card: the aura alive, flickering drawing by drawing, streaks
    rising, bolts cracking (rings of power going out were tried: fading, they
    read as grey circles)"""
    body = ''
    body += a_tones(30, var=True) + a_rim() + a_streaks(16, True)
    for i, (a, r, s) in enumerate(BOLTS):
        x, y = at(r, a)
        dur = 1.2 + 1.3 * h(i + 50); beg = -h(i + 51) * 2.5
        body += ("<g opacity='0'><animate attributeName='opacity' values='0;1;0;1;0;0' keyTimes='0;.06;.12;.18;.26;1' dur='%ss' begin='%ss' repeatCount='indefinite'/>%s</g>"
                 % (f(dur), f(beg), bolt(x, y, a + 0.5 + (h(i + 52) - 0.5), s, i)))
    for i in range(10):                                   # specks going up
        a = (h(i + 30) - 0.5) * 2.4
        x, y = at(58 + 8 * h(i + 31), a)
        dur = 1.1 + h(i + 32); beg = -h(i + 33) * 2
        body += ("<circle cx='%s' cy='%s' r='%s' fill='#ffffff'><animateTransform attributeName='transform' type='translate' values='0 0;0 -16' dur='%ss' begin='%ss' repeatCount='indefinite'/><animate attributeName='opacity' values='0;1;0' dur='%ss' begin='%ss' repeatCount='indefinite'/></circle>"
                 % (f(x), f(y), f(0.5 + 0.4 * h(i + 34)), f(dur), f(beg), f(dur), f(beg)))
    return svg(Fire(grads={}), '-45 -45 190 190', body)

# ---------------------------------------------------------------- Fire ----
FIRE = Fire(r_in=43.4, r_v=50.4, n=22, low=4.6, high=17.5, curve=1.1,
            grads={
                'fd': [(0.60, '#c2260c', 0.95), (0.74, '#a8160a', 0.85), (0.88, '#6a0a06', 0.4), (1.0, '#3a0604', 0)],
                'fo': [(0.60, '#ff8a1a', 1), (0.70, '#ff5a12', 0.95), (0.82, '#e0300e', 0.55), (0.94, '#b01a0a', 0)],
                'fy': [(0.60, '#ffd84a', 1), (0.635, '#ffb41e', 0.9), (0.71, '#ff7a14', 0.5), (0.80, '#ff5a12', 0)],
                'fw': [(0.60, '#fffbe6', 1), (0.612, '#fff2a8', 0.9), (0.635, '#ffd84a', 0.5), (0.67, '#ffb41e', 0)],
                'gl': [(0.0, '#ff9a3a', 0), (0.60, '#ff9a3a', 0), (0.64, '#ffb45a', 0.5), (0.78, '#ff5a12', 0.22), (1.0, '#c2260c', 0)],
                'sm': [(0.0, '#5a504c', 0.45), (1.0, '#5a504c', 0)],
            },
            layers_=[('fd', 1.0, 0.0, 1.25), ('fo', 0.82, 0.5, 1.15), ('fy', 0.58, 0.25, 1.0), ('fw', 0.3, 0.75, 0.8)])

def fire_still():
    body = "<circle cx='50' cy='50' r='72' fill='url(#gl)'/>"
    # smoke, curling up off the tallest tips, behind the flames
    for i, (x0, y0) in enumerate([(41, -9.5), (55, -11), (66, -6.5), (31, -4.6)]):
        w = 2.6 + 1.2 * h(i + 90)
        d = 'M%s C%s %s %s C%s %s %s' % (P(x0, y0), P(x0 - w, y0 - 3), P(x0 + w, y0 - 6), P(x0, y0 - 9),
                                          P(x0 - w, y0 - 11.5), P(x0 + w * 0.8, y0 - 13.5), P(x0 + 0.6, y0 - 16))
        body += "<path d='%s' fill='none' stroke='#6e625c' stroke-width='%s' stroke-linecap='round' opacity='%s'/>" % (d, f(1.6 - 0.3 * i % 2), f(0.42 - 0.06 * i))
    body += FIRE.layers()
    body += ("<circle cx='50' cy='50' r='43.9' fill='none' stroke='#fff6c8' stroke-width='1.1'/>"
             "<circle cx='50' cy='50' r='45' fill='none' stroke='#ffd84a' stroke-width='.5' opacity='.7'/>")
    # sparks thrown up out of the fire
    for i in range(16):
        a = (i / 16.0) * 2 * math.pi + h(i + 20) * 0.35
        top = (1 + math.cos(a)) / 2
        if top < 0.2: continue
        x, y = at(57 + 12 * top * h(i + 21), a)
        r = 0.4 + 0.45 * h(i + 22)
        body += "<circle cx='%s' cy='%s' r='%s' fill='%s'/>" % (f(x), f(y), f(r), '#ffe9a0' if i % 2 else '#ffb45a')
        if i % 3 == 0:                                      # one with its streak
            body += "<line x1='%s' y1='%s' x2='%s' y2='%s' stroke='#ffd84a' stroke-width='.35' stroke-linecap='round' opacity='.7'/>" % (f(x), f(y + 0.6), f(x - 0.4), f(y + 3.4))
    return svg(FIRE, '-20 -20 140 140', body)

if __name__ == '__main__':
    which = sys.argv[1] if len(sys.argv) > 1 else 'aura'
    if which == 'aura':
        print(".pf-aura{ background:#e8fbff; position:relative; box-shadow:0 0 10px rgba(110,210,255,.6); }")
        print(".pf-aura::before{ content:''; position:absolute; inset:-20%; z-index:1; pointer-events:none; background:" + url(a_still()) + " 0 0 / 100% 100% no-repeat; }")
        print(".pcard.hero .pf-aura::before{ background-image:" + url(a_base()) + "; }")
        print(".pf-aura > .pfx-b{ background-image:" + url(a_moving()) + "; animation:pfxIn .6s .45s both; }")
    elif which == 'fire':
        print(".pf-fire{ background:#fff0c8; position:relative; box-shadow:0 0 14px rgba(255,120,30,.7); }")
        print(".pf-fire::before{ content:''; position:absolute; inset:-20%; z-index:1; pointer-events:none; background:" + url(fire_still()) + " 0 0 / 100% 100% no-repeat; }")
    else:
        print({'a_still': a_still, 'a_base': a_base, 'a_moving': a_moving, 'fire': fire_still}[which]())
