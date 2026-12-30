"""The dashboard with its outlet and carbon strip, the centre screen, the steering wheel, the console between the seats, floor and pedals."""
import numpy as np
import cabin_skin as skin
from cabin_kit import *
from cabin_trim import glow, icon
from badges import letters, WORD

HELM, TILT = np.array([-.37, .872, -.355]), -.4
SCREEN = dict(at=(0, .919, -.548), rot=(-.16, 0, 0), w=.341, h=.1932)
END = .786


def lip(x): return -.606 + .062 * (np.abs(x) / .8) ** 2.4


def board(k):
    X = np.linspace(-END, END, 85); a = np.abs(X) / .8; zb = skin.bent(np.abs(X), -1.07); yb = np.minimum(skin.top(np.abs(X), np.maximum(zb, -1.2)) - .022, .972); zl = lip(X); n = len(X); full = lambda v: np.broadcast_to(np.asarray(v, float), (n,))
    def run(mat, rows, fine=5, to=(0, 1.1, .6), ends=None):
        C = np.stack([np.stack([X, full(y), full(z)], 1) for z, y in rows]); P = through(C, np.linspace(0, len(rows) - 1, (len(rows) - 1) * fine + 1)); k.sheet(mat, P, to=to); return P
    crown = -.016 * a ** 2.2; mix = lambda t: zb + (zl - zb) * t
    pad = run('dash_soft', [(zb, yb), (mix(.25), .957 + crown * .7), (mix(.55), .9545 + crown), (mix(.8), .9475 + crown), (zl - .022, .9385 + crown), (zl - .004, .925 + crown * .8), (zl, .911 + crown * .4), (zl - .005, .9), (zl - .02, .8945), (zl - .03, .8945)], 6)
    inner = np.abs(X) < .80
    for j in (23, 25): Q = pad[j][inner]; k.add('fabric', *stitches(Q + (0, .0001, 0), (0, 1, .35)))
    Q = pad[24][inner]; k.solid('gap', tube(Q - (0, .0009, 0), oval(.0011, .0011, 6), caps=False))
    for s in (-1, 1):
        x = np.linspace(.03, .70, 30) * s; z = skin.bent(np.abs(x), -.985); y = np.array([np.interp(q, *(lambda i: (pad[:20, i, 2], pad[:20, i, 1]))(int(np.argmin(np.abs(X - p))))) for p, q in zip(x, z)]); P = np.stack([x, y + .0008, z], 1)
        k.solid('plastic_smooth', tube(P, oval(.012, .0022, 10), caps=True)); k.solid('gap', tube(P + (0, .0012, 0), oval(.0065, .0016, 8)))
    run('gap', [(zl - .026, .8945), (zl - .062, .893), (zl - .07, .878), (zl - .062, .863), (zl - .012, .8615)], 1)
    x = np.linspace(-END, END, 61); k.solid('satin', tube(np.stack([x, np.full(61, .8775), lip(x) - .021], 1), oval(.009, .0016, 10))); V = [put(box(.0014, .029, .03, n=0), (q, .878, lip(q) - .046), (0, .0, 0)) for q in np.arange(-.78, .78, .0205)]; k.solid('plastic_smooth', merge(*V))
    for q in (-.66, -.12, .27, .66): k.solid('satin', put(box(.016, .0075, .016, .002, 1), (q, .8775, lip(q) - .014)))
    run('carbon', [(zl - .014, .8612), (zl - .004, .8595), (zl + .0015, .851), (zl + .003, .832), (zl + .0012, .811), (zl - .004, .8045), (zl - .012, .8035)], 3)
    x = X[np.abs(X) < .826]; k.solid('satin', tube(np.stack([x, np.full(len(x), .8002), lip(x) - .0015], 1), oval(.004, .0026, 10))); glow(k, np.stack([x, np.full(len(x), .7945), lip(x) + .0025], 1), (0, -.25, 1))
    low = run('dash_soft', [(zl - .022, .7955), (zl - .012, .7885), (zl - .0095, .772), (zl - .022, .735), (zl - .055, .672), (zl - .105, .60), (zl - .16, .545), (zl - .21, .52), (zl - .25, .518)], 5)
    k.sheet('plastic_grain', np.stack([np.stack([X, full(y), full(z)], 1) for z, y in ((zl - .24, .519), (zl - .36, .50), (-1.06 + .16 * skin.ss(.58, .70, np.abs(X)), .55), (-1.08 + .17 * skin.ss(.58, .70, np.abs(X)), .80))]), to=(0, .3, -.6))
    outer = np.vstack([pad[:, -1], low[:, -1], [END, .518, -.91]])
    firewall = outer.copy()
    firewall[:, 2] = -.905
    k.sheet('dash_hard', np.stack([outer, firewall]), to=(2, .75, -.64), twin=True)
    face = lambda x, t: np.array([np.interp(x, X, low[int(t)][:, c]) if c != 0 else x for c in range(3)])
    for x0, x1, t0, t1 in ((.21, .765, 7, 29), (-.70, -.12, 13, 29)):
        E = [(x0, t0), (x1, t0), (x1, t1), (x0, t1)]; L = even(np.array(soften(np.array(E) * (1, .012), .022, 6)), 120, True) / (1, .012); G = np.stack([(lambda i, f: np.array([x, *((1 - f) * np.array([np.interp(x, X, low[i][:, c]) for c in (1, 2)]) + f * np.array([np.interp(x, X, low[min(i + 1, 40)][:, c]) for c in (1, 2)]))]))(int(t), t - int(t)) for x, t in L])
        k.solid('gap', tube(G - (0, 0, .0008), oval(.0014, .0014, 6), up=(0, .5, 1), shut=True))
    g = face(.49, 9); k.solid('satin', put(box(.10, .008, .008, .003), g + (0, 0, .003)))


def display(k):
    w, h, r, t = SCREEN['w'], SCREEN['h'], .010, .0085
    def on(v): return put(v, SCREEN['at'], SCREEN['rot'])
    Q = even(oblong(w + .011, h + .011, r, 7), 96, True)
    k.solid('plastic_smooth', on(put(slab(Q, t, .0022, 3), (0, 0, -t))))
    k.solid('satin', on(put(slab(Q * (1 + .0016 / w, 1 + .0016 / h), t * .62, .001, 2), (0, 0, -t * 1.14))))
    q = oblong(w, h, r - .004, 6)
    p = np.vstack([q, [0, 0]])
    V, F = on((np.c_[p, np.full(len(p), .0004)], [(j, (j + 1) % len(q), len(q)) for j in range(len(q))]))
    uv = p / (w, h) + .5
    uv[:, 1] = 1 - (1 - uv[:, 1]) * 580 / 768
    k.add('screen', V, F, uv=uv)
    k.solid('plastic_smooth', on(put(box(w * .34, h * .5, .07, .012, 1), (0, -h * .12, -.045))))


def wheel(k):
    """The steering wheel in its own space: middle at 0, z towards the driver."""
    N = 'helm'; R = .184; a = np.linspace(0, 2 * np.pi, 721)[:-1]; P = np.stack([np.sin(a) * R, np.cos(a) * R], 1); low = -.150; P = np.stack([P[:, 0], np.where(P[:, 1] < low, low, P[:, 1])], 1); P = even(P, 180, True)
    for _ in range(5): P = (np.roll(P, 1, 0) + P * 2 + np.roll(P, -1, 0)) / 4
    P = np.concatenate([P, np.zeros((180, 1))], 1); ang = np.degrees(np.arctan2(P[:, 0], P[:, 1])); grip = np.exp(-((np.abs(ang) - 62) / 13) ** 2); size = 1 + .13 * grip
    k.solid('leather', tube(P, oval(.0172, .0148, 18, 2.25), up=np.concatenate([norm(P[:, :2]), np.zeros((180, 1))], 1), shut=True, size=size), node=N)
    for q in (-118, -34, 34, 118):
        i = int(np.argmin(np.abs(ang - q))); r = norm(P[i]); s = size[i] * 1.012; T = norm(P[(i + 1) % 180] - P[i - 1]); C = P[i] + np.stack([np.cos(b) * np.array([0, 0, 1.]) * .0172 * s + np.sin(b) * r * .0148 * s for b in np.arange(28) / 28 * 2 * np.pi]); k.solid('gap', tube(C, oval(.0008, .0008, 5), up=T, shut=True), node=N)
    for lo, hi in ((-32, 32), (36, 116), (-116, -36)):
        m = (ang > lo) & (ang < hi); Q = P[m][np.argsort(ang[m])]; r = norm(Q); s = size[m][np.argsort(ang[m])][:, None]; k.add('fabric', *stitches(Q - r * .0126 * s + np.array([0, 0, 1]) * .0088 * s, -r * .8 + np.array([0, 0, .7]), .0062, .0044, .0012), node=N)
    Q = even(soften([(-.058, -.052), (.058, -.052), (.071, .012), (.062, .046), (-.062, .046), (-.071, .012)], .03, 10), 72, True); L = []
    for s, z in ((1.0, -.022), (1.0, .004), (.99, .0105), (.965, .015), (.93, .0178), (.905, .0188), (.893, .0176), (.881, .0191), (.84, .0208), (.7, .0238), (.5, .0258), (.25, .0268)): L.append(np.concatenate([Q * s + (0, -.004), np.full((72, 1), z)], 1))
    V = np.concatenate(L + [[[0, -.004, .027]]]); m = len(L); k.solid('leather', (V, quads(m, 72, False, True) + [((m - 1) * 72 + j, (m - 1) * 72 + (j + 1) % 72, m * 72) for j in range(72)]), node=N)
    V, _, F = letters(WORD, .0057, .0158, lambda x, y: np.c_[x, y + .002, .0274 - 1.63 * x ** 2])
    k.add('satin', V, F, node=N)
    for s in (-1, 1):
        O = np.array(soften(np.array([(.052, .037), (.10, .029), (.150, .031), (.178, .046), (.1815, -.012), (.150, -.030), (.11, -.040), (.056, -.048)]) * (s, 1), .012, 6)); k.solid('plastic_smooth', put(slab(even(O, 90, True), .020, .006, 4), (0, 0, -.014)), node=N)
        k.solid('satin', tube(through([(s * .058, -.0475, .0005), (s * .105, -.0425, .001), (s * .148, -.031, .001), (s * .172, -.0165, .0)], np.linspace(0, 3, 24)), oval(.0022, .0045, 10), up=(0, .3, 1)), node=N)
        c = (s * .1135, -.003, .0062); k.solid('gap', put(slab(even(oblong(.066, .046, .014), 60, True), .0012, .0004, 1), c), node=N)
        for i, (x, y) in enumerate(((-.0215, .0115), (.0215, .0115), (-.0215, -.0115), (.0215, -.0115))):
            k.solid('plastic_smooth', put(box(.0195, .0205, .005, .0022, 1), (c[0] + x, c[1] + y, .0082)), node=N); icon(k, (4, 5, 8, 9)[i] if s < 0 else (10, 11, 12, 15)[i], (c[0] + x, c[1] + y, .0110), (0, 0, 0), .0125, N)
        k.solid('satin', put(lathe([(0, -.008), (.0062, -.008), (.0070, -.0072), (.0070, .0072), (.0062, .008), (0, .008)], 24), (c[0], c[1], .0068)), node=N)
        k.solid('gap', merge(*[put(box(.0006, .0142, .0007, n=0), (c[0] + np.sin(b) * .0071, c[1], .0068 + np.cos(b) * .0071), (0, b, 0)) for b in np.linspace(-1.3, 1.3, 11)]), node=N)
        k.solid('satin', tube(through([(s * .020, -.050, .002), (s * .025, -.085, -.002), (s * .033, -.120, -.004), (s * .042, -.150, -.001)], np.linspace(0, 3, 22)), oval(.0085, .0052, 14, 2.6), up=(0, 0, 1), size=np.linspace(1, 1.15, 22)), node=N)
    k.solid('plastic_smooth', put(lathe([(0, -.03), (.052, -.03), (.056, -.02), (.056, .004), (0, .004)], 36), (0, -.004, -.012), (np.pi / 2, 0, 0)), node=N)


def column(k):
    ax = spin(TILT) @ np.array([0, 0, 1.]); P = HELM + np.linspace(-.32, -.036, 12)[:, None] * ax; k.solid('plastic_grain', tube(P - (0, .012, 0), oval(.052, .046, 28, 2.7), up=(0, 1, 0), size=np.linspace(1.15, .96, 12)))
    for s in (-1, 1):
        L = through([(s * .04, -.004, -.062), (s * .09, .004, -.060), (s * .135, .013, -.050), (s * .172, .021, -.042)], np.linspace(0, 3, 24)) @ spin(TILT).T + HELM; w = np.interp(np.linspace(0, 1, 24), (0, .25, .6, .93, 1), (.75, .8, 1.15, 1.25, .9)); k.solid('plastic_smooth', tube(L, oval(.0082, .0046, 14, 2.6), up=spin(TILT) @ np.array([0, .25, 1]), size=w))
        e = L[-2:].mean(0); k.solid('satin', tube(L[-3:-1] + 0, oval(.0106, .0062, 14, 2.6), up=spin(TILT) @ np.array([0, .25, 1])))


def well(k, z0, z1, hole, half, y, depth, floor='rubber', wall='plastic_smooth', ring=True):
    """A stretch of the console's top with a hole in it, the hole's wall and floor."""
    H = even(np.asarray(hole, float), 72, True); c = H.mean(0); t = np.arctan2(H[:, 1] - c[1], H[:, 0] - c[0]); D = np.stack([np.cos(t), np.sin(t)], 1); s = np.minimum(half / np.maximum(np.abs(D[:, 0]), 1e-6), np.where(D[:, 1] > 0, z1 - c[1], c[1] - z0) / np.maximum(np.abs(D[:, 1]), 1e-6)); O = c + D * s[:, None]
    for q in ((half, z0), (half, z1), (-half, z0), (-half, z1)): O[np.argmin(((O - q) ** 2).sum(1))] = q
    lay = lambda Q, h: np.stack([Q[:, 0], np.full(72, h), Q[:, 1]], 1); shut = lambda G: np.concatenate([G, G[:, :1]], 1); k.sheet('plastic_smooth', shut(np.stack([lay(O, y), lay(H + (O - H) * .12, y), lay(H, y - .0012)])), to=(0, 3, 0)); I = c + (H - c) * .985
    k.sheet(wall, shut(np.stack([lay(H, y - .0012), lay(I, y - .004), lay(I, y - depth)])), to=(*c[:1], y + .4, c[1])); V = np.concatenate([lay(I, y - depth), [[c[0], y - depth, c[1]]]]); F = [(j, (j + 1) % 72, 72) for j in range(72)]; _, m = facing(V, F); k.add(floor, V, F if m[:, 1].sum() > 0 else [f[::-1] for f in F])
    if ring: k.solid('satin', tube(lay(H, y + .0002), oval(.0022, .0016, 8), shut=True))


def middle(k):
    Z = np.linspace(-.80, .47, 50); rise = .045 * skin.ss(-.36, -.70, Z); sect = through([(.120, .27), (.122, .36), (.121, .44), (.117, .505), (.110, .535), (.100, .5445), (.0935, .5425)], np.linspace(0, 6, 25)); G = np.stack([np.stack([np.full(50, x), y + (rise * skin.ss(.3, .5, y)), Z], 1) for x, y in sect], 1); k.sheet('dash_soft', G, to=(2, .8, 0), twin=True)
    k.sheet('plastic_grain', np.stack([np.stack([x, y, np.full(9, .47 + b)], 1) for x, y, b in ((np.linspace(-.120, .120, 9), np.full(9, .27), 0), (np.linspace(-.120, .120, 9), np.full(9, .40), .004), (np.linspace(-.112, .112, 9), np.full(9, .54), 0))]), to=(0, .5, 3))
    for s in (-1, 1): k.solid('satin', tube(np.stack([np.full(40, s * .1005), np.interp(np.linspace(-.72, .02, 40), Z, .5452 + rise), np.linspace(-.72, .02, 40)], 1), oval(.0022, .0016, 8)))
    y = .5425; k.sheet('plastic_smooth', np.stack([np.stack([np.linspace(-.094, .094, 5), np.full(5, y + r), np.full(5, z)], 1) for z, r in zip(np.linspace(-.80, -.40, 12), .045 * skin.ss(-.36, -.70, np.linspace(-.80, -.40, 12)))]), to=(0, 3, 0))
    well(k, -.40, -.225, oblong(.156, .145, .024, 8) + (0, -.312), .094, y, .020); circle = lambda z: np.stack([np.cos(q := np.arange(72) / 72 * 2 * np.pi) * .0385, np.sin(q) * .0385 + z], 1)
    for z in (-.177, -.083): well(k, z - .048, z + .046, circle(z), .094, y, .058)
    U = np.linspace(-1, 1, 25); V = np.linspace(-1, 1, 41); e = lambda t, n: (1 - np.abs(t) ** n) ** (1 / n); top = np.stack([np.stack([U * .106 * (.93 + .07 * e(v, 5)), np.full(25, 0) + .578 + .040 * (e(U, 5) * e(v, 9)) + .004 * (1 - U ** 2), np.full(25, .218 + v * .245)], 1) for v in V]); k.sheet('leather', top, to=(0, 3, 0)); edge = np.concatenate([top[0], top[1:, -1], top[-1, ::-1][1:], top[::-1, 0][1:-1]]); k.sheet('leather', (lambda E: np.concatenate([E, E[:, :1]], 1))(np.stack([edge, edge - (0, .012, 0), (edge - (0, 0, .218)) * (.96, 1, .985) + (0, -.030, .218)])), to=(0, .56, .218), reverse=True)
    for j in (4, 20): k.add('fabric', *stitches(top[3:-3, j], (0, 1, 0)))
    k.solid('dash_hard', put(box(.201, .126, .026, .012, 2), (0, .508, .483), (.16, 0, 0)))
    k.solid('plastic_smooth', put(box(.188, .113, .008, .004, 2), (0, .508, .499), (.16, 0, 0)))
    k.solid('gap', put(box(.168, .045, .009, .004, 2), (0, .406, .479)))
    for y in (.396, .407, .418):
        k.solid('plastic_grain', put(box(.161, .003, .007, n=0), (0, y, .484)))


def floor(k):
    x = np.linspace(-.83, .83, 41); z = np.concatenate([np.linspace(-1.06, -.72, 12), np.linspace(-.66, 1.15, 24)]); Y = np.array([[.262 + .30 * float(skin.ss(-.74, -1.10, b)) + .03 * float(skin.ss(.74, .83, abs(a))) for a in x] for b in z]); k.sheet('carpet', np.stack([np.stack([x, Y[i], np.full(41, b)], 1) for i, b in enumerate(z)]), to=(0, 3, 0), tol=.002)
    for s in (-1, 1):
        for z0, z1, w in ((-.74, -.20, .46), (.42, .80, .42)):
            Q = oblong(w, z1 - z0, .05, 8); k.solid('carpet', put(slab(Q, .008, .003, 2, False), (s * .43, .2625, (z0 + z1) / 2), (-np.pi / 2, 0, 0))); k.solid('fabric', put(tube(np.concatenate([even(Q, 80, True), np.zeros((80, 1))], 1), oval(.0035, .003, 5), up=(0, 0, 1), shut=True, tol=.0008), (s * .43, .2700, (z0 + z1) / 2), (-np.pi / 2, 0, 0)))
    for x, y, w, h, t in ((-.245, .425, .056, .135, -.62), (-.375, .455, .088, .070, -.52), (-.62, .39, .080, .16, -.72)):
        on = lambda V, dx=0, dy=0, dz=0: put(put(V, (dx, dy, dz)), (x, y, -.80 if w < .085 else -.79 if h < .1 else -.86), (t, 0, 0)); k.solid('steel', on(slab(oblong(w, h, .012), .006, .002, 2))); m = int(h / .014); k.solid('rubber', merge(*[on(box(w * .76, .0055, .004, n=0), 0, (i - (m - 1) / 2) * .0135, .0065) for i in range(m)]))
        if x > -.5: k.solid('steel', tube(np.array([(x, y, -.812), (x, y + .08, -.86), (x, y + .17, -.88)]), oval(.007, .005, 8), up=(1, 0, 0)))


def build(k):
    board(k); display(k); wheel(k); column(k); middle(k); floor(k)
