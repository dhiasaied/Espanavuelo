import numpy as np
from body_skin import Curve, Skin, Table, both, either, outline, shape, soft, spline_loop, ss
from body_make import crease, grid, lid, mirrored


AXLES = (-1.533, 1.426)
RADII = (.35945, .3552)
TRACK = (.845, .850)
ARCH = .398
HINGES = {'f': (.878, .601, -.849), 'r': (.875, .609, .229)}

PROFILE = [(-1.86, .139), (-2.23, .159), (-2.442, .187), (-2.491, .198), (-2.505, .216), (-2.5, .235), (-2.476, .263),
           (-2.46, .309), (-2.465, .364), (-2.481, .384), (-2.489, .409), (-2.492, .453), (-2.506, .527), (-2.506, .568),
           (-2.497, .602), (-2.478, .618), (-2.433, .643), (-2.249, .734), (-2.016, .812), (-1.702, .877), (-1.349, .924),
           (-1.115, .971), (-.820, 1.102), (-.451, 1.264), (-.095, 1.379), (.27, 1.425), (.587, 1.426), (.962, 1.393),
           (1.39, 1.315), (1.858, 1.186), (2.189, 1.083), (2.324, 1.060), (2.413, 1.060), (2.439, 1.041), (2.424, .989),
           (2.423, .936), (2.427, .873), (2.423, .850), (2.419, .832), (2.435, .729), (2.448, .671), (2.486, .616), (2.508, .566),
           (2.497, .506), (2.466, .443), (2.435, .368), (2.358, .292), (2.166, .225), (1.91, .174), (1.29, .137), (0, .13)]
profile = Table(outline(spline_loop(PROFILE, .007)), (-2.69, -.08), (2.69, 1.66), .011)
sweep = Curve([(-2.51, .405), (-2.12, .388), (-1.58, .34), (-1.12, .267), (-.38, .175), (.53, -.011), (1.55, -.122), (2.12, -.214), (2.51, -.298)])
crown = Curve([(-2.5, -.056), (-2.0, -.024), (-1.6, .004), (-1.18, .033), (-.65, .042), (.3, .057), (1.3, .058), (1.9, .044), (2.48, .019)])
plan = Curve([(-2.5, .091), (-2.06, .038), (-1.605, .006), (-.83, .003), (.25, .011), (1.287, -.002), (1.77, .003), (2.38, .081)])
shoulder = Curve([(-2.4, .615), (-1.82, .72), (-1.0, .758), (-.1, .811), (.8, .842), (1.5, .91), (2.2, .936)])
belt = Curve([(-2.2, .817), (-.92, .925), (-.23, .949), (.55, .968), (1.16, 1.007), (1.6, 1.064), (2.22, 1.045)])
radius = Curve([(-2.46, .14), (-2, .117), (-1.52, .108), (-.91, .067), (-.3, .077), (.6, .087), (1.36, .084), (1.88, .106), (2.48, .087)])


def flank(y, z):
    s, b = shoulder(z), belt(z)
    t = ss(-1.38, -.72, z) * ss(1.33, .71, z)
    low = .345 + .032 * z + .018 * np.sin(z * 2)
    waist = .955 - plan(z) - .86 * soft(.258 - y, .056) - .061 * (y - .64) ** 2
    waist -= (.023 * ss(.35, .50, y) * ss(s + .03, s - .16, y) + .011 * ss(low, low + .105, y) * ss(.7, .52, y)) * t
    waist += .010 * np.exp(-((y - low) / .033) ** 2) * t + (.002 + .006 * t) * np.exp(-((y - s) / .031) ** 2)
    waist -= .50 * soft(y - s, .041) - .184 * soft(y - b, .026) + .48 * soft(y - b, .012) ** 2
    for a, h, bulge in zip(AXLES, RADII, (.030, .034)):
        d = np.hypot(z - a, y - h) - ARCH
        waist += bulge * np.exp(-((z - a) / .509) ** 2) * ss(b + .115, s - .027, y)
        waist += .007 * np.exp(-((d - .011) / .039) ** 2) * ss(.17, .37, y)
    return waist


wide = Table(flank, (.055, -2.72), (1.62, 2.72), .012)


def straight(x, z):
    return z - sweep(z) * (np.abs(x) / .99) ** (2 + .74 * ss(-1.04, -2.42, z) + .93 * ss(1.62, 2.43, z))


def surface(p):
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    u = straight(x, z)
    nose = ss(-1.65, -2.07, z)
    ridge = x - (.466 + .217 * (z + 2.43))
    relief = .027 * np.exp(-(ridge / .095) ** 2) * ss(-2.495, -2.13, z) * ss(-.85, -1.46, z)
    lift = (crown(z) * x ** 2.25 - relief) * ss(.44, .68, y)
    u -= nose * x ** 2 * (.067 * ss(.387, .205, y) + .013)
    lift -= nose * x ** 2 * ss(.211, .354, y) * ss(.62, .416, y) * .096
    u += .049 * ss(2, 2.28, z) * ss(.525, .415, x - .26 * (y - .8)) * ss(.629, .722, y) * ss(.885, .824, y)
    a = profile(u, y + lift)
    b = (x - wide(y, z) + .039 * nose * ss(.545, .18, y)) * .92
    r = .083 + (radius(z) - .083) * ss(.39, .73, y)
    return np.minimum(-r, np.maximum(a, b)) + (np.maximum(a + r, 0) ** 2.45 + np.maximum(b + r, 0) ** 2.45 + 1e-32) ** (1 / 2.45)


def cut(*conditions):
    return lambda p: both(*(g(p) for g in conditions), r=.003)


def no(g):
    return lambda p: -g(p)


def side(points, r=.02):
    f = shape(points, r, .004)
    return lambda p: np.maximum(.55 - p[:, 0], f(p[:, 2], p[:, 1]))


def angle(p, sign):
    return np.arctan2(p[:, 0], sign * p[:, 2] - 1.25)


def end(points, sign=-1):
    f = shape(points, .008, .003)
    return lambda p: f(angle(p, sign), p[:, 1])


def arch(p):
    return either(*(np.maximum(.445 - p[:, 0], np.hypot(p[:, 2] - a, p[:, 1] - h) - ARCH) for a, h in zip(AXLES, RADII)))


def floor(p):
    return p[:, 1] - (.181 + .065 * ss(1.79, 2.49, p[:, 2]) + .023 * ss(-1.82, -2.46, p[:, 2]))


def roof(a, b, more=0):
    def panel(p):
        x, y, z = p.T
        u = straight(x, z)
        margin = .061 + .055 * ss(1.08, 2.18, z) + more
        return both(a - u, u - b, x - wide(y, z) + margin, .748 - y, r=.042)
    return panel


roofline = roof(-1.195, 2.21)
bonnet = shape([(-.45, -2.463), (.15, -2.463, 1), (.412, -2.416, .26), (.56, -2.276, .49), (.709, -2.01, .62), (.768, -1.691, 1), (.79, -1.15), (.795, -.805), (-.44, -.805)], .02, .006)
hood = lambda p: both(bonnet(p[:, 0], p[:, 2]), .589 - p[:, 1], straight(p[:, 0], p[:, 2]) + 1.195, r=.005)
front = lambda p: both(angle(p, -1) - 1.03 - .25 * ss(.705, .56, p[:, 1]), p[:, 1] - .586 - .255 * ss(1.28, .96, angle(p, -1)), r=.025)
rear = lambda p: both(1.69 - p[:, 2], p[:, 1] - .654 + .023 * ss(.83, .94, p[:, 0]))
hatch = lambda p: both(1.381 - p[:, 2], p[:, 0] - .68 + .125 * (p[:, 1] - .876), .656 - p[:, 1], r=.049)
sill = lambda p: both(p[:, 1] - .262, np.abs(p[:, 2] + .05) - 1.43)
DOORS = {'f': side([(-.87, .262, .026), (-.893, .592, 1.6), (-.874, .871, .68), (-.817, .973, .04), (.211, .989), (.211, .262, .014)]),
         'r': side([(.211, .262, .014), (.211, .989), (.825, 1.061), (1.271, 1.075), (1.298, .974, .122), (1.22, .824, .51), (.978, .529, 1.05), (.817, .262, .045)])}
DLO = side([(-.82, .921, .009), (-.69, 1.009, 1.4), (-.35, 1.190, 1.1), (-.105, 1.287, 1), (.15, 1.349, 1), (.414, 1.367, 1.9), (.76, 1.352, 2.3), (1.05, 1.303, 1.8), (1.315, 1.225, 1.42), (1.483, 1.159, .013), (1.383, 1.099, .17), (1.199, 1.046, .85), (.844, .992, 2), (.212, .953, 3), (-.37, .927, 3)])
post = lambda p: p[:, 2] - .211 - .273 * np.maximum(0, p[:, 1] - .947)
quarter = lambda p: p[:, 2] - 1.066 + .52 * (p[:, 1] - 1.04)
pillar = lambda p: np.abs(post(p)) - .055
vent = lambda p: p[:, 2] + .579 + .19 * (p[:, 1] - .94)
GLASS = {'f': cut(DLO, post), 'r': cut(DLO, no(post), quarter), 'q': cut(DLO, no(quarter))}
head = end([(.356, .632, .005), (.423, .673, .34), (.557, .716, .59), (.735, .755, .89), (.918, .776, .006), (.864, .69, .13), (.806, .657, .086), (.707, .627, .22), (.645, .638, .041), (.447, .62, .45)])
tail = end([(.342, .827), (.388, .903, .088), (.502, .935, .478), (.711, .946, .557), (.834, .935, .32), (.964, .878, .359), (1.015, .841, .016), (.971, .813, .045), (.686, .811, 1), (.515, .814, 1)], 1)
inlet = end([(-.24, .231), (-.24, .363), (.264, .36, .67), (.413, .35, .076), (.512, .245, .014), (.498, .231), (.265, .232, .8)])
corner = end([(.56, .384, .009), (.651, .423, .23), (.826, .447), (.813, .272, .015), (.784, .244), (.782, .379), (.718, .38, .54)])
diffuser = end([(-.38, .131), (-.38, .408), (.45, .411, .42), (.562, .403, .165), (.672, .287, .056), (1.15, .252), (1.15, .112)], 1)


class Shell:
    def __init__(self, car, fine):
        self.car, self.fine = car, fine
        car.node('body')
        for axle, at in HINGES.items():
            for s, suffix in ((1, 'r'), (-1, 'l')):
                car.node('door_' + axle + suffix, np.array(at) * [s, 1, 1], 'body')
        self.skin = Skin(surface).net((-.1, .018, -2.72), (1.2, 1.68, 2.72), .055 if fine else .115, rounds=7)
        self.skin.refine(bend=2.7 if fine else 9.5, off=.00057 if fine else .005, least=.006 if fine else .017, most=.084 if fine else .185)
        if fine:
            self.skin.refine(bend=.65, most=.05, where=lambda p: (p[:, 0] > .73) & (np.abs(p[:, 2]) < 1.45) & (p[:, 1] < 1.03))
            self.skin.refine(most=.023, where=lambda p: np.minimum(corner(p), np.abs(DLO(p))) < .028)
            self.skin.refine(most=.012, where=lambda p: (p[:, 2] < -2.18) & (np.abs(p[:, 1] - .222) < .034))
        self.inner = Skin(surface).net((-.1, .018, -2.72), (1.2, 1.68, 2.72), .089, rounds=5) if fine else self.skin
        print('Surface', fine, len(self.skin.T), flush=True)

    def add(self, node, mat, *meshes):
        if node == 'body':
            self.car.both('body', mat, *meshes)
            return
        for v, n, t in meshes:
            mesh = v - HINGES[node], n, t
            self.car.add('door_' + node + 'r', mat, mesh)
            self.car.add('door_' + node + 'l', mat, mirrored(mesh))

    def panel(self, mat, g, node='body', edge=0, gap=0, lift=0):
        skin = self.inner if mat in ('gap', 'plastic_grain') else self.skin
        p = skin.part(g, w=gap, least=.0048 if self.fine else .013, fit=.00032 if self.fine else .0012)
        self.add(node, mat, p.solid(edge, .013, 1, lift=lift) if edge else p.sheet(lift))
        return p

    def paint(self):
        fixed = cut(no(arch), no(floor), no(DOORS['f']), no(DOORS['r']), no(roofline), no(DLO), no(head), no(tail), no(inlet), no(corner), no(diffuser))
        if self.fine:
            panels = [hood, cut(front, no(hood)), cut(hatch, no(rear)), rear, sill,
                      cut(no(hood), no(front), no(hatch), no(rear), no(sill))]
            for g in panels:
                self.panel('paint', cut(fixed, g), edge=.00165, gap=.0032)
            self.panel('gap', fixed, lift=-.015, gap=-.002)
        else:
            self.panel('paint', fixed)
        self.panel('plastic_grain', cut(floor, no(arch)))
        self.panel('plastic_smooth', cut(diffuser, no(floor)), gap=-.001)
        for a, h in zip(AXLES, RADII):
            t = np.linspace(-.58, np.pi + .58, 49 if self.fine else 21)
            yz = np.c_[h + ARCH * np.sin(t), a + ARCH * np.cos(t)]
            x = wide(*yz.T) - .009 - 1.35 * np.maximum(0, .222 - yz[:, 0])
            back = np.c_[np.full(len(t), .443), yz]
            self.add('body', 'liner', grid([np.c_[x, yz], back]), lid(back, (1, 0, 0)))
            self.add('body', 'liner', lid([[.641, y, a + z] for y, z in [(.181, -.24), (.096, -.176), (.096, .176), (.181, .24)]], (1, 0, 0)))
        print('Shell', self.fine, flush=True)

    def windows(self):
        sections = [roof(a, b, .023) for a, b in ((-1.132, -.247), (-.187, .961), (1.018, 2.162))]
        for pane, mat in zip(sections, ('glass_clear', 'glass_roof', 'glass_tinted')):
            self.panel(mat, pane, gap=-.001)
        self.panel('frit', cut(roofline, *(no(pane) for pane in sections)), gap=-.001, lift=-.002)
        for k, shape_ in GLASS.items():
            node = k if k != 'q' else 'body'
            pane = cut(lambda p: DLO(p) + .019, no(pillar), lambda p: np.abs(quarter(p)) * -1 + .012, shape_)
            self.panel('glass_clear' if k == 'f' else 'glass_tinted', pane, node, lift=-.004, gap=-.001)
            self.panel('frit', cut(shape_, no(pane)), node, lift=-.005, gap=-.001)
            if self.fine:
                self.panel('plastic_smooth', cut(shape_, lambda p: -DLO(p) - .012), node, lift=.0006)
        if self.fine:
            self.panel('rubber', cut(DLO, lambda p: np.abs(vent(p)) - .009), 'f')
        print('Glass', self.fine, flush=True)

    def doors(self):
        for k, boundary in DOORS.items():
            panel = self.panel('paint', cut(boundary, no(DLO)), k, .0018, .0037)
            v, n, t = panel.sheet()
            y, z = v[:, 1], v[:, 2]
            inner = v.copy()
            inner[:, 0] = .809 + .011 * ss(.63, .302, y) - .019 * ss(.65, .953, y) + .008 * z
            a, b = panel.edge.T
            m = len(v)
            self.add(k, 'paint_inner', crease(np.vstack([v - n * .008, inner]), np.vstack([np.c_[a, a + m, b], np.c_[b, a + m, b + m]])))
            self.add(k, 'leather', (inner, np.tile([-1., 0, 0], (m, 1)), t[:, ::-1]))
            if self.fine:
                outer = v - n * .019 + panel.out * .012
                inner[:, 0] -= .015
                jamb = inner + panel.out * .018
                rim = np.flatnonzero((DLO(v)[a] > .01) & (DLO(v)[b] > .01))
                i, j = a[rim], b[rim]
                self.add('body', 'paint_inner', crease(np.vstack([outer, jamb]), np.vstack([np.c_[i, j, i + m], np.c_[j, j + m, i + m]])))
                lip = inner - panel.out * .011
                self.add('body', 'rubber', crease(np.vstack([jamb, lip]), np.vstack([np.c_[i, j, i + m], np.c_[j, j + m, i + m]])))
        print('Doors', self.fine, flush=True)
