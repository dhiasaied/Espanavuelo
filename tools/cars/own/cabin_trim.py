"""What lines the shell from inside: roof, pillars, window seals, sun visors, light console, mirror, door cards, belts, rear shelf."""
import numpy as np
import cabin_skin as skin
from cabin_kit import *

PANES = [(-.655, .974), (-.3, 1.166), (0, 1.323), (.37, 1.336), (.95, 1.297), (1.39, 1.163), (1.525, 1.09), (1.43, 1.012), (.42, .988)]
SILL = .966


def strip(A, B, rows):
    """A panel on the skin between two lines; rows: [(share of the way from A to B, metres inside the skin), ...]."""
    return np.stack([skin.inset(A + (B - A) * t, d) for t, d in rows], 1)


def bulge(d, edge=.012, n=9):
    """The section of a padded panel: turned in at both edges, d deep in the middle."""
    t = np.linspace(0, 1, n); return [(0, .001), (0, edge * .7), (.025, edge)] + [(.04 + .92 * k, edge + (d - edge) * (1 - abs(2 * k - 1) ** 2.6)) for k in t] + [(.975, edge), (1, edge * .7), (1, .001)]


def lines():
    dlo = even(soften(skin.DLO, .035), 400, True); side = skin.flank(dlo); up = [i for i in range(400) if dlo[i, 1] > np.interp(dlo[i, 0], (-.76, 1.6), (.965, 1.1))]
    zy = dlo[up]; order = np.argsort(zy[:, 0]); return side, side[up][order]


def roof(k):
    side, upper = lines(); z = upper[:, 2]; piece = lambda a, b, n: even(upper[(z >= a) & (z <= b)], n)
    front, back = skin.across(-.285, .07), skin.across(1.04, .125); hole = lambda P: skin.inset(np.stack([P[:, 0], skin.top(P[:, 0], P[:, 1]), P[:, 1]], 1))
    ring = even(np.array(soften([(0, -.2), (.515, -.2), (.495, .955), (0, .955)], .07, 8, False)), 400); corner = lambda x, z: int(np.argmin(np.hypot(ring[:, 0] - x, ring[:, 1] - z))); a, b = corner(.515, -.2), corner(.495, .955)
    inner = hole(np.concatenate([even(ring[:a + 1], 24), even(ring[a:b + 1], 60)[1:], even(ring[b:], 24)[1:]]))
    mid = np.concatenate([front[-1:], piece(-.03, 1.22, 200), back[-1:]]); outer = np.concatenate([even(front, 24), even(soften(np.concatenate([mid[:1], mid[1:-1:12], mid[-1:]]), .05, 6, False), 60)[1:], even(back[::-1], 24)[1:]])
    k.sheet('headliner', strip(inner, outer, bulge(.03, .016, 13)), twin=True)
    k.solid('rubber', tube(skin.inset(inner, .012), oval(.005, .005, 8), up=(0, 1, 0), caps=False), twin=True)
    A = skin.pillar(-1.05, -.224, .073, 60); low = upper[z < .062]
    low = np.concatenate([side[np.argmin(np.hypot(side[:, 2] + .75, side[:, 1] - .955))][None] + (0, -.03, -.02), low])
    k.sheet('headliner', strip(even(A, 44), even(low, 44), bulge(.034, .020, 11)), twin=True)
    for edge in (A, low): k.solid('rubber', tube(skin.inset(edge, .012), oval(.007, .009, 10), up=skin.grad(edge)[0]), twin=True)
    C = skin.pillar(1.02, 1.99, .12, 90); edge = upper[(upper[:, 2] > 1.13)]; end = skin.flank(even(soften([(edge[-1, 2], edge[-1, 1]), (1.635, 1.07), (1.655, 1.0), (1.97, .985)], .03, 6, False), 40)); k.sheet('headliner', strip(even(C, 54), even(np.concatenate([edge, end[1:]]), 54), bulge(.034, .012)), twin=True)
    y = np.linspace(.976, 1.38, 24)
    post = lambda z: skin.flank(np.stack([np.full(24, z), y], 1))
    k.sheet('headliner', strip(post(.362), post(.468), bulge(.04, .014)), twin=True)
    seal = even(upper, 120)
    k.solid('rubber', tube(skin.inset(seal, .014), oval(.009, .008, 8), up=skin.grad(seal)[0]), twin=True)
    Z = np.linspace(-.68, .01, 36); Y = .974 + (Z + .655) * .528
    join = lambda dy: skin.flank(np.stack([Z, Y + dy], 1))
    k.sheet('rubber', strip(join(-.008), join(.027), [(0, .006), (.08, .018), (.4, .024), (.9, .022), (1, .014)]), twin=True)
    q = lambda z: skin.flank(np.stack([np.full(8, z), np.linspace(.985, 1.24, 8)], 1))
    k.sheet('rubber', strip(q(1.157), q(1.198), [(0, .002), (0, .012), (.2, .015), (.8, .015), (1, .012), (1, .002)]), twin=True)


def hung(V, zf, d):
    """Bends a flat thing (x, back, down) round the roof: it hangs d metres under the skin with its middle zf from the front."""
    V = np.asarray(V, float); z = skin.bent(V[:, 0], zf) + V[:, 1]; return skin.inset(np.stack([V[:, 0], skin.top(V[:, 0], z), z], 1), d + V[:, 2])


def visors(k):
    for s in (-1, 1):
        at = (s * .352, 0, 0); hang = lambda VF, zf=-.228, d=.031: (hung(VF[0], zf, d), VF[1]); k.solid('headliner', hang(put(slab(even(oblong(.345, .098, .022, 7), 88, True), .015, .006, 4), at)))
        k.solid('gap', hang(put(tube(np.concatenate([even(oblong(.150, .058, .010, 8), 68, True), np.full((68, 1), .0168)], 1), oval(.0009, .0009, 5), up=(0, 0, 1), shut=True), at))); k.solid('plastic_smooth', hang(put(box(.030, .006, .003, .0014, 1), (s * .352, .0255, .0167))))
        x = s * np.linspace(.165, .545, 16); k.solid('plastic_smooth', hang(tube(np.stack([x, np.full(16, -.040), np.full(16, .002)], 1), oval(.0042, .0042, 10), up=(0, 0, 1))))
        for e in (.172, .538): k.solid('plastic_smooth', hang(put(box(.016, .018, .022, .005, 1), (s * e, -.038, -.004))))


def console_above(k):
    """The light console over the mirror: two lamps, their keys, and a small lens for the alarm."""
    hang = lambda VF, x=0, y=0, h=0.: (hung(np.asarray(VF[0]) + (x, y, h), -.236, .016), VF[1]); Q = even(soften([(-.082, -.046), (.082, -.046), (.105, .046), (-.105, .046)], .024, 8), 88, True); k.solid('plastic_grain', hang(slab(Q, .036, .013, 5)))
    for s in (-1, 1):
        k.solid('gap', hang(slab(even(oblong(.058, .050, .013), 44, True), .0010, .0003, 1), s * .056, .006, .0355)); k.solid('lens_clear', hang(slab(even(oblong(.054, .046, .011), 44, True), .0028, .0014, 2), s * .056, .006, .0355))
        k.solid('plastic_smooth', hang(box(.021, .016, .006, .002, 1), s * .0125, .022, .036))
    k.solid('plastic_smooth', hang(box(.046, .018, .006, .002, 1), 0, -.002, .036)); k.solid('lens_red', hang(box(.006, .003, .002, .0008, 1), 0, -.018, .0365))


MIRROR, FACE = np.array([0, 1.222, -.352]), (.10, -.34, 0)


def mirror(k):
    """The mirror hangs from a foot on the windscreen; its glass is a sheet with a picture of its own (src/drive/cabin.js)."""
    on = lambda VF: put(VF, MIRROR, FACE); Q = even(soften([(-.112, -.027), (.112, -.027), (.120, .000), (.110, .032), (-.110, .032), (-.120, .000)], .024, 8), 84, True)
    k.solid('plastic_smooth', on(slab(Q, .010, .0045, 4, False))); G = np.stack([np.concatenate([Q * (1 - .42 * (1 - np.cos(a))), np.full((84, 1), -.030 * np.sin(a))], 1) for a in np.linspace(0, np.pi / 2, 7)]); k.solid('plastic_grain', on((np.concatenate([G.reshape(-1, 3), [[0, 0, -.030]]]), quads(7, 84, False, True) + [(6 * 84 + (j + 1) % 84, 6 * 84 + j, 7 * 84) for j in range(84)])))
    q = Q * (.962, .87); V, F = on((np.concatenate([np.concatenate([q, np.full((84, 1), .01035)], 1), [[0, 0, .01035]]]), [(j, (j + 1) % 84, 84) for j in range(84)])); uv = np.concatenate([q, [[0, 0]]]); k.add('mirror_glass_in', V, F, uv=(uv - q.min(0)) / np.ptp(q, 0))
    glass = lambda x, z, d: skin.inset(np.stack([x, skin.top(x, z), z], -1), d); V, F = slab(even(oblong(.062, .115, .026, 8), 48, True), .026, .013, 5); z = -.452 + V[:, 1]; k.solid('plastic_grain', (glass(V[:, 0] * (1 - 1.6 * (V[:, 1] + .0575)), z, .008 + V[:, 2]), F))
    foot = glass(np.array([0.]), np.array([-.425]), .026)[0]; back = MIRROR + spin(*FACE) @ np.array([0, .004, -.024]); P = through([foot, foot + (0, -.022, .010), back + (0, .006, -.016), back], np.linspace(0, 3, 14)); k.solid('plastic_grain', tube(P, oval(.0085, .0085, 14), up=(0, .3, 1), size=np.linspace(1.35, .95, 14)))
    k.solid('plastic_smooth', on(put(box(.013, .010, .010, .003, 2), (0, -.030, .001))))


X0 = lambda y: skin.wide(y, .2)


class Liner(Kit):
    def __init__(self, cabin, front):
        self.cabin = cabin
        self.part = 'door_f' if front else 'door_r'

    def add(self, mat, V, F, node='body', twin=False, uv=None):
        V = np.asarray(V, float)
        side = 'l' if V[0, 0] < 0 else 'r'
        self.cabin.add(mat, V, F, self.part + side, uv=uv)
        if twin:
            self.cabin.add(mat, V * (-1, 1, 1), [f[::-1] for f in F], self.part + 'l', uv=uv)


def card(k, rows, mat, z0, z1, n, arm=lambda z: 1., tuck=.014, rise=lambda z: 0., fine=5):
    """A panel of the door. rows: [(y, metres inside the skin, the same where there is an armrest), ...]."""
    Z = np.linspace(z0, z1, n); R = np.array([(r[0], r[1], r[-1]) for r in rows], float); L = through(R, np.linspace(0, len(R) - 1, (len(R) - 1) * fine + 1)); L = np.concatenate([[L[0] - (0, tuck, tuck)], L, [L[-1] - (0, tuck, tuck)]])
    a = np.array([arm(z) for z in Z]); up = np.array([rise(z) for z in Z]); D = L[:, 1] + (L[:, 2] - L[:, 1]) * a[:, None]; Y = L[:, 0] + up[:, None]
    back = np.broadcast_to(Z[:, None], Y.shape)
    if z0 > 0:
        limit = np.interp(Y, [.36, .44, .54, .62, .75, .87, .96], [.92, .932, .958, .998, 1.112, 1.226, 1.312])
        back = z0 + (back - z0) * np.minimum(1, (limit - z0) / (z1 - z0))
    P = np.stack([.902 - D, Y, back], -1)
    ends = [P[:1].copy(), P, P[-1:].copy()]
    ends[0][:, :, 0] = ends[2][:, :, 0] = .826
    k.sheet(mat, np.concatenate(ends), twin=True)
    return P


def doors(cabin):
    for front, z0, z1, n in ((True, -.728, .329, 44), (False, .50, 1.31, 32)):
        k = Liner(cabin, front)
        if front:
            front_edge = skin.flank(np.stack([np.linspace(-.704, -.51, 22), np.linspace(.959, 1.068, 22)], 1))
            base = skin.flank(np.stack([np.linspace(-.704, -.51, 22), np.full(22, .951)], 1))
            k.sheet('plastic_grain', strip(base, front_edge, [(a, d + .006) for a, d in bulge(.042, .027, 5)]), twin=True)
        rise = lambda z: .018 * z
        P = card(k, [(SILL, .069), (SILL - .002, .082), (.95, .094), (.93, .107), (.889, .113), (.88, .111)], 'dash_soft', z0, z1, n, rise=rise)
        k.add('fabric', *stitches(P[1:-1, 9], (-1, .5, 0)), twin=True)
        edge = P[:, -2]
        k.solid('satin', tube(edge, oval(.003, .0024, 8)), twin=True)
        glow(k, edge + (-.0015, -.004, 0), (-1, -.35, 0), twin=True)
        card(k, [(.873, .107), (.863, .11), (.79, .102), (.711, .098), (.64, .094), (.61, .095)], 'fabric', z0, z1, n, rise=rise)
        card(k, [(.61, .102), (.57, .099), (.508, .09), (.47, .099), (.454, .132), (.436, .14), (.392, .133), (.37, .114), (.363, .074)], 'plastic_grain', z0, z1, n, rise=rise)
        arm_start, arm_end = (-.315, .314) if front else (.787, .988)
        arm = lambda z: skin.ss(arm_start - .05, arm_start + .09, z) * skin.ss(arm_end + .03, arm_end - .055, z)
        A = card(k, [(.654, .092), (.651, .116, .147), (.647, .129, .172), (.634, .131, .181), (.601, .123, .174), (.589, .11, .131), (.586, .092)], 'leather', arm_start, arm_end, n, arm=arm, fine=4)
        k.add('fabric', *stitches(A[2:-2, 13], (-1, .6, 0)), twin=True)
        zs = -.513 if front else .593; r = .049; ys = .716
        k.solid('satin', put(lathe([(r, -.006), (r + .004, .002), (r + .001, .0055), (r - .003, .004), (r - .003, -.002)], 48), (.8, ys, zs), (0, 0, np.pi / 2)), twin=True)
        k.solid('plastic_smooth', put(lathe([(0, .0045), (r * .5, .004), (r - .002, .001), (r - .002, -.004)], 48), (.8, ys, zs), (0, 0, np.pi / 2)), twin=True); V, F = [], []
        for i in range(1, 7):
            for j in range(6 * i):
                a, q = j / (6 * i) * 2 * np.pi, i / 6.6 * r; F.append(tuple(range(len(V), len(V) + 6))); V += [(.7953 + .003 * (q / r) ** 2, ys + np.sin(a) * q + np.sin(b) * .0024, zs + np.cos(a) * q + np.cos(b) * .0024) for b in np.arange(6) * np.pi / 3]
        c, m = facing(V, F); k.add('gap', V, F if (m[:, 0] < 0).all() else [f[::-1] for f in F], twin=True)
        zh = -.42 if front else .68
        path = through([(.804, .791, zh), (.777, .788, zh + .01), (.752, .724, zh + .073), (.756, .639, arm_start + .028), (.763, .623, arm_start + .088)], np.linspace(0, 4, 22))
        k.solid('leather', tube(path, oval(.021, .025, 12, 3), up=(-1, 0, 0)), twin=True)
        k.solid('plastic_smooth', put(box(.008, .025, .04, .003, 1), (.751, .775, zh + .023), (.68, 0, 0)), twin=True)
        middle = -.158 if front else .894
        k.solid('plastic_smooth', put(box(.057, .009, .116 if front else .058, .004, 1), (.762, .652, middle)), twin=True)
        switches = [(.750, -.184), (.774, -.184), (.75, -.15), (.774, -.15), (.762, -.119)] if front else [(.762, middle)]
        for q, (x, z) in enumerate(switches):
            k.solid('plastic_grain', put(box(.018, .007, .024, .0025, 1), (x, .66, z), (.16, 0, 0)), twin=True)
            icon(k, 2 if q < 4 else 1, (x, .664, z - .001), (-np.pi / 2 + .16, 0, 0), .009, twin=True)
    for a, b in ((-.682, .268), (.546, .91)):
        cabin.solid('plastic_grain', put(box(.059, .019, b - a, .009, 2), (.775, .312, (a + b) / 2), (0, 0, .5)), twin=True)
        cabin.solid('satin', put(box(.026, .004, b - a - .08, .002, 1), (.77, .322, (a + b) / 2), (0, 0, .5)), twin=True)


def glow(k, P, to, twin=False, high=.0035):
    """A thin line of light: a ribbon on the part of the screen's picture that is one colour."""
    n = len(P); S, _ = frame(P, to); G = np.stack([P + S * high / 2, P - S * high / 2], 1); V, F = G.reshape(-1, 3), quads(n, 2); c, m = facing(V, F); k.add('screen', V, F if (m @ np.asarray(to)).sum() > 0 else [f[::-1] for f in F], twin=twin, uv=np.tile([[.8, 1 - 754 / 768]], (2 * n, 1)))


def icon(k, i, at, rot, size, node='body', twin=False):
    """A sign from the small signs in the picture of the screen (src/drive/screen.js), eight in a row."""
    c, r = i % 8, i // 8; u = lambda a, b: ((622 + 50 * (c + a)) / 1024, 1 - (582 + 50 * (r + b)) / 768); s = size / 2; V, F = put(([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [(0, 1, 2, 3)]), at, rot); uv = [u(.04, .96), u(.96, .96), u(.96, .04), u(.04, .04)]
    if not twin: return k.add('screen', V, F, node, uv=uv)
    k.add('screen', V, F, node, uv=uv); k.add('screen', V * (-1, 1, 1), [(3, 2, 1, 0)], node, uv=[uv[1], uv[0], uv[3], uv[2]])


def belts(k):
    """Belts at rest: from the ring on the pillar down to the floor, and the buckles beside the seats."""
    for z, back in ((.415, False), (1.32, True)):
        y0 = 1.17 if not back else 1.03; x = float(X0(y0)) - (.052 if not back else .13); y = np.linspace(y0, .36 if not back else .62, 22); X = np.interp(y, (.36, .62, .95, y0), (.785, .79, .775, x - .012)); P = np.stack([X, y, z - .02 * np.sin((y - y0) * 4)], 1)
        k.solid('fabric', tube(P, [(-.0235, 0), (-.022, .0008), (.022, .0008), (.0235, 0), (.022, -.0008), (-.022, -.0008)], up=(-1, .2, 0)), twin=True)
        k.solid('plastic_smooth', put(slab(oblong(.075, .05, .02), .014, .005, 3), (x + .008, y0 + .012, z), (0, -np.pi / 2, .2)), twin=True); k.solid('gap', put(slab(oblong(.05, .008, .003), .0008, .0002, 1), (x - .0065, y0 + .004, z), (0, -np.pi / 2, .2)), twin=True)
        k.solid('steel', put(slab(oblong(.05, .036, .008), .003, .001, 1), (float(np.interp(.70, y[::-1], X[::-1])) - .003, .70, z), (0, -np.pi / 2, 0)), twin=True); k.solid('plastic_smooth', put(slab(oblong(.052, .024, .006), .010, .003, 2), (float(np.interp(.72, y[::-1], X[::-1])) - .001, .728, z), (0, -np.pi / 2, 0)), twin=True)
    for x, z in ((.128, .27), (.13, 1.02), (.62, 1.02)):
        k.solid('plastic_smooth', put(box(.026, .085, .05, .008, 1), (x, .575 if z < .5 else .535, z), (.25, 0, 0)), twin=True); k.solid('lens_red', put(box(.014, .004, .026, .0015, 1), (x, .6165 if z < .5 else .5765, z + .0105), (.25, 0, 0)), twin=True)


def shelf(k):
    x = np.linspace(-.80, .80, 33); rows = [(1.33, .90), (1.345, .935), (1.37, .95), (1.5, .962), (1.7, .972), (1.93, .98)]; k.sheet('carpet', np.stack([np.stack([x, np.full(33, y) + (z > 1.4) * .012 * (1 - (x / .8) ** 2), z - .06 * (np.abs(x) / .8) ** 2 * (z > 1.4)], 1) for z, y in rows], 1), to=(0, 3, 1.6))
    z = np.linspace(1.24, 1.98, 12); y = np.linspace(.74, 1.012, 8); k.sheet('plastic_grain', np.stack([np.stack([skin.wide(y, np.full(8, q)) - .05 - .04 * skin.ss(.99, .9, y), y, np.full(8, q)], 1) for q in z]), twin=True)


def build(k):
    roof(k); visors(k); console_above(k); mirror(k); doors(k); belts(k); shelf(k)
