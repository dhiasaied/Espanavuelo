"""Seats: each a cushion and a back drawn through a few sections, with side supports, channels across the middle, seams and stitches."""
import numpy as np
from cabin_kit import *

LEAN = .30


def dents(P, S, lines, deep, width):
    """Presses grooves into a grid of points; lines: places along S (metres, one value a row or column of the grid)."""
    return sum(deep * np.exp(-((S - c) / width) ** 2) for c in lines)


def body(k, stations, section, place, n=(44, 44), seam=5.2, insert_stop=None, flute=.18, first=.18, twin=False, tol=.0008, hood=False):
    """stations: [(along, out, width, how much of the side support), ...]; section: [(x, out, 1 where it belongs to the support), ...] from the middle to behind the side; place(x, along, out) says where a point lies in the car."""
    S, C = np.array(stations, float), np.array(section, float); c0 = len(C) - 1; full = np.concatenate([C[:0:-1] * (-1, 1, 1), C]); t = seams(n[0], c0 - seam, c0 + seam, c0, width=.05, lo=0, hi=len(full) - 1); v = np.linspace(0, len(S) - 1, n[1] * 3); st = through(S, v); Q = through(full, t); g = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(st[:, :2], axis=0).T))])
    lines = np.arange(first, g[-1] - .02, flute); G = seams(n[1], *lines, width=.0038, lo=0, hi=g[-1]); st = np.stack([np.interp(G, g, st[:, j]) for j in range(4)], 1)
    X = Q[None, :, 0] * st[:, None, 2]; O = st[:, None, 1] + Q[None, :, 1] * np.where(Q[None, :, 1] > 0, st[:, None, 3], np.clip((G[-1] - G) / .09, .12, 1)[:, None] if hood else 1); L = np.broadcast_to(st[:, None, 0], X.shape); P = place(X, L, O); N = normals(P); mid = P[len(P) // 2, len(t) // 2]; face = place(np.array(0.), st[len(st) // 2, 0], st[len(st) // 2, 1] + .1) - place(np.array(0.), st[len(st) // 2, 0], st[len(st) // 2, 1]); N = N * np.sign((N[len(P) // 2, len(t) // 2] * face).sum())
    inside = np.abs(t - c0) < seam; soft = (dents(P, G[:, None], lines, .0052, .0045) - .0035 * np.abs(np.sin((G[:, None] - first) / flute * np.pi))) * np.clip((seam - np.abs(t - c0)) / .5, 0, 1); edge = .0065 * np.exp(-((np.abs(t - c0) - seam) / .055) ** 2); P = P - N * (soft + edge)[..., None]
    cut = [int(np.argmin(np.abs(t - c0 + seam))), int(np.argmin(np.abs(t - c0 - seam)))]; eye = mid + face * 40
    top = len(P) - 1 if insert_stop is None else int(np.argmin(np.abs(st[:, 0] - insert_stop)))
    for mat, a, b in (('leather', 0, cut[0]), ('fabric', cut[0], cut[1]), ('leather', cut[1], len(t) - 1)):
        k.sheet(mat, P[:top + 1, a:b + 1], to=eye, twin=twin, tol=tol)
    if insert_stop is not None:
        k.sheet('leather', P[top:], to=eye, twin=twin, tol=tol)
        for i in cut:
            k.solid('gap', tube(P[2:top, i], oval(.0019, .0019, 6), up=(0, 0, 1)), twin=twin)
    for i, s in ((cut[0], -1), (cut[1], 1)):
        j = i + s * 3; m = slice(int(len(P) * .10), int(len(P) * .93)); k.add('fabric', *stitches(P[m, j], N[m, j]), twin=twin)
    return P


def pillow(k, at, w, h, d, tip, twin):
    u, v = np.linspace(-np.pi, np.pi, 29), np.linspace(-np.pi / 2, np.pi / 2, 15); f = lambda q, e: np.sign(q) * np.abs(q) ** e; P = np.stack([w / 2 * f(np.cos(v), .42)[:, None] * f(np.cos(u), .5), h / 2 * f(np.sin(v), .5)[:, None] * np.ones(len(u)), d / 2 * f(np.cos(v), .42)[:, None] * f(np.sin(u), .72)], -1); P[..., 2] += .016 * (P[..., 0] / (w / 2)) ** 2 - .006
    n = len(u); V, F = weld(P.reshape(-1, 3), quads(len(v), n)); k.solid('leather', put((V, F), at, (tip, 0, 0)), twin=twin)
    r = np.stack([P[:, np.argmin(np.abs(u - q))] for q in (0., -np.pi)], 0)
    for q in r: k.solid('gap', put(tube(q[3:-3], oval(.0011, .0011, 5), up=(0, 0, 1)), at, (tip, 0, 0)), twin=twin)
    for s in (-1, 1): k.solid('steel', put(tube(np.array([(s * w * .24, -h * .45, .0), (s * w * .24, -h * 1.05, .0)]), oval(.0055, .0055, 10), up=(0, 0, 1)), at, (tip, 0, 0)), twin=twin)


def crest(k, back):
    outline = [(-.107, .474), (-.093, .506), (-.055, .512), (.055, .512), (.093, .506), (.107, .474)]
    v, f = slab(np.array(soften(outline, .011, 5)) * (1.027, 1.08) - (0, .04), .003, .001, 2)
    badge = lambda x, y, d: back(x, y, .022 + d - .07 * x ** 2)
    k.solid('satin', (badge(v[:, 0], v[:, 1], v[:, 2]), f), twin=True)
    v, f = slab(soften(outline, .011, 5), .0045, .001, 2)
    k.solid('plastic_smooth', (badge(v[:, 0], v[:, 1], v[:, 2]), f), twin=True)
    for i, a in enumerate(np.arange(36) * np.pi / 18):
        u, v = np.cos(a) * .096, np.sin(a) * .016
        t = np.array([.055 + .08 * (i % 3), 1 - .11 * (i % 2)])
        p = badge(t * u, .492 + v * t, .005)
        k.solid('satin', tube(p, oval(.00053, .00042, 4), up=(0, 0, 1)), twin=True)


def front(k):
    x0, y0, z0 = .37, .500, .10; cushion = lambda X, L, O: np.stack(np.broadcast_arrays(x0 + X, y0 + O, z0 + L), -1); c, s = np.cos(LEAN), np.sin(LEAN); back = lambda X, L, O: np.stack(np.broadcast_arrays(x0 + X, y0 + L * c + O * s, z0 + .235 + L * s - O * c), -1)
    seat = [(0, -.004, 0), (.045, -.003, 0), (.09, 0, 0), (.13, .004, 0), (.160, .010, 0), (.182, .043, 1), (.209, .072, 1), (.235, .07, 1), (.258, .025, 1), (.266, -.04, 1), (.262, -.12, 1), (.25, -.17, 1)]
    body(k, [(-.318, -.115, .93, 0), (-.338, -.060, .95, .05), (-.330, -.012, .965, .12), (-.300, .014, .975, .3), (-.24, .022, .99, .65), (-.13, .014, 1, 1), (.0, .0, 1, 1), (.12, -.012, .99, 1), (.24, -.02, .96, .9)], seat, cushion, (46, 40), 4.55, twin=True)
    side = [(0, -.006, 0), (.045, -.004, 0), (.09, 0, 0), (.122, .005, 0), (.135, .012, 0), (.157, .046, 1), (.189, .102, 1), (.219, .115, 1), (.241, .086, 1), (.254, -.018, 1), (.243, -.068, 1), (.218, -.081, 1)]
    profile = [(-.06, 0, .90, .28), (.02, .012, .95, .65), (.12, .023, .99, 1.04), (.23, .017, 1, 1), (.326, .012, .924, .70), (.403, .013, .923, .38), (.483, .016, .97, .27), (.545, .018, .89, .21), (.604, .023, .68, .10), (.659, .036, .58, .032), (.735, .046, .535, 0), (.784, .038, .49, 0), (.804, .011, .43, 0), (.807, -.023, .395, 0)]
    face = body(k, profile, side, back, (46, 70), 4.25, insert_stop=.476, first=.33, flute=.5, twin=True, hood=True)
    crest(k, back)
    x = np.linspace(-1, 1, 17); ends = face[:, [0, -1]]
    P = ends[:, :1] + (ends[:, 1:] - ends[:, :1]) * (.5 + .5 * x[None, :, None])
    P += (1 - x ** 4)[None, :, None] * np.array([0, -.009, .029]); P[-1] = even(face[-1], len(x))
    k.sheet('plastic_grain', P, to=(x0, .9, 2.5), twin=True, tol=.001)
    u = np.linspace(-1, 1, 23)
    opening = .252 - .022 * np.cos(u * 1.5)
    pocket = np.stack([back(.176 * u, opening * t, -.08 - .04 * t * (1 - u ** 4)) for t in (0, .29, .79, 1)])
    k.sheet('leather', pocket, to=(x0, .7, 2.5), twin=True)
    k.solid('leather', tube(pocket[-1], oval(.006, .004, 8), up=(0, 0, 1)), twin=True)
    k.solid('plastic_grain', put(box(.50, .14, .50, .03, 1), (x0, .375, z0 - .02)), twin=True); k.solid('plastic_smooth', put(box(.018, .045, .24, .008, 1), (x0 + .268, .425, z0 - .02)), twin=True); k.solid('satin', put(box(.006, .012, .09, .003, 1), (x0 + .279, .432, z0 - .06)), twin=True)
    for rail in (-.19, .19): k.solid('steel', put(box(.03, .025, .62, .004, 1), (x0 + rail, .29, z0 + .02)), twin=True)
    pad = through([(.582, .039, .017), (.605, .071, .036), (.649, .086, .055), (.735, .087, .069), (.775, .072, .052), (.795, .045, .025)], np.linspace(0, 5, 20))
    rest = np.stack([back(width * u, h, out - .018 * u ** 4) for h, width, out in pad])
    k.sheet('leather', rest, to=(x0, 1.3, -1), twin=True, tol=.00035)
    for i in (0, -1):
        k.solid('gap', tube(rest[:, i], oval(.00125, .00125, 5), up=(0, 0, 1)), twin=True)


def rear(k):
    y0, z0 = .47, 1.0; c, s = np.cos(.42), np.sin(.42); cushion = lambda X, L, O: np.stack(np.broadcast_arrays(.3225 + X * .90, y0 + O, z0 + L), -1); back = lambda X, L, O: np.stack(np.broadcast_arrays(.3225 + X * .90, y0 + L * c + O * s, z0 + .19 + L * s - O * c), -1)
    sect = [(0, -.004, 0), (.05, -.003, 0), (.10, 0, 0), (.15, .003, 0), (.20, .009, 0), (.24, .022, 1), (.275, .034, 1), (.305, .034, 1), (.330, .022, 1), (.352, .012, 1), (.356, -.05, 1), (.352, -.10, 1)]
    bench = body(k, [(-.31, -.13, .985, 0), (-.325, -.06, .99, .05), (-.315, -.01, 1, .15), (-.28, .012, 1, .4), (-.16, .012, 1, .9), (.0, -.004, 1, 1), (.2, -.03, 1, 1)], sect, cushion, (40, 30), 4.6, twin=True, tol=.0016)
    bottom = bench[:, -1].copy()
    bottom[:, 1] = .253
    k.sheet('carpet', np.stack([bench[:, -1], bottom]), to=(2, .4, .9), twin=True)
    body(k, [(-.05, .0, 1, .4), (.06, .018, 1, .8), (.2, .016, 1, 1), (.36, .006, 1, 1), (.47, .004, 1, .6), (.525, -.008, .995, .2), (.548, -.04, .99, 0), (.55, -.10, .985, 0)], sect, back, (40, 40), 4.6, twin=True, tol=.0016, hood=True)
    k.sheet('carpet', np.stack([np.stack([np.linspace(-.72, .72, 9), np.full(9, y), np.full(9, z)], 1) for y, z in ((.24, .72), (.40, .715), (.44, .74))]), to=(0, .4, -1)); pillow(k, back(np.array(.0), np.array(.62), np.array(-.03)), .26, .135, .10, .30, True)

    k.sheet('carpet', np.stack([np.stack([np.linspace(-.83, .83, 9), np.full(9, y), np.full(9, z)], 1) for y, z in ((.26, 1.18), (.74, 1.39), (.946, 1.42))]), to=(0, .9, 0))
    a = np.linspace(np.radians(4), np.radians(100), 12); z, y = np.concatenate([[1.066, 1.066], 1.475 - np.cos(a) * .412]), np.concatenate([[.25, .33], .345 + np.sin(a) * .412]); k.sheet('carpet', np.stack([np.stack([np.full(14, x), y, z], 1) for x in (.640, .70, .80, .845)]), to=(.7, 1.2, 0), twin=True); k.sheet('carpet', np.stack([np.stack([np.full(14, .641), y, z], 1), np.stack([np.full(14, .641), y, np.full(14, 1.50)], 1)]), to=(0, .5, 1.2), twin=True)
    L, x = np.linspace(.30, .54, 7), np.array([.56, .63, .66, .70, .76, .84]); k.sheet('leather', np.stack([np.stack([x, np.full(6, y0 + l * c), z0 + .19 + l * s - np.array([.0, .012, .032, .034, .026, -.02]) + .03], 1) for l in L]), to=(.4, .9, 0), twin=True)


def build(k):
    front(k); rear(k)
