import numpy as np
import performance_y_form as f
from body_make import box_line, drawn, grid, lid, mirrored, placed, turned
from body_skin import Skin, both, gradient, resample, rounded, ss, unit


def cut(*conditions, r=.003):
    return lambda p: both(*(g(p) for g in conditions), r=r)


def exclude(condition):
    return lambda p: -condition(p)


def side_path(z, y, depth=0.):
    z, y = np.broadcast_arrays(z, y)
    p = np.c_[f.wide(y, z), y, z]
    for _ in range(10):
        p[:, 0] -= f.body(p) / .94
    p[:, 0] -= depth
    return p


def inset(piece):
    v, n, t = piece
    for _ in range(3):
        d = f.body(v)
        high = d > -.011
        if not high.any():
            break
        v[high] -= unit(gradient(f.body, v[high])) * (d[high] + .012)[:, None]
    return v, n, t


def local(piece, origin):
    v, n, t = piece
    return v - origin, n, t


class Shell:
    def __init__(self, car, fine):
        self.car, self.fine = car, fine
        self.skin = Skin(f.body).net((-.1, .074, -2.63), (1.14, 1.77, 2.63), .051 if fine else .119)
        self.skin.refine(bend=2.24 if fine else 9.5, off=.00052 if fine else .0055, least=.006 if fine else .021, most=.088 if fine else .191)
        if fine:
            self.skin.refine(bend=.65, most=.05, where=lambda p: (p[:, 0] > .73) & (np.abs(p[:, 2]) < 1.45) & (p[:, 1] < 1.13))
            self.skin.refine(most=.023, where=lambda p: (p[:, 1] > 1.16) & (np.abs(p[:, 2] - f.bend(p[:, 0], p[:, 2]) - 1.981) < .053))
        self.backing = Skin(f.body).net((-.1, .074, -2.63), (1.14, 1.77, 2.63), .092) if fine else self.skin
        self.door = None
        self.roof = f.roof(-1.11, 2.009)
        self.top = f.roof(-1.191, 2.009)
        self.window = cut(f.window, exclude(self.top))
        for i, hinge in enumerate(f.HINGES):
            car.node('door_' + 'fr'[i] + 'r', hinge, 'body')
            car.node('door_' + 'fr'[i] + 'l', (-hinge[0], *hinge[1:]), 'body')

    def pair(self, mat, *pieces):
        if self.door is None:
            self.car.both('body', mat, *pieces)
            return
        node = 'door_' + 'fr'[self.door]
        for q in pieces:
            mesh = local(q, f.HINGES[self.door])
            self.car.add(node + 'r', mat.replace('@', 'r'), mesh)
            self.car.add(node + 'l', mat.replace('@', 'l'), mirrored(mesh))

    def panel(self, mat, shape, w=.0035, edge=.0017, deep=.017, lift=.0, coarse=False, back=False):
        high = self.fine and not coarse
        skin = self.backing if coarse else self.skin
        p = skin.part(shape, w=w, least=.004 if high else .012, fit=.00023 if high else .0012)
        piece = p.solid(edge, deep, steps=1, lift=lift) if high and edge else p.sheet(lift, back)
        self.pair(mat, piece)
        return p

    def press(self):
        no = exclude
        hood = cut(f.hood, lambda p: .685 - p[:, 1], lambda p: p[:, 2] + 1., no(self.top))
        paint = cut(no(self.top), no(self.window), no(f.fender), no(f.cladding), no(f.openings), no(f.intake), no(f.fog), no(f.head), no(f.tail), no(f.diffuser))
        if self.fine:
            for section in (hood, cut(f.nose, no(hood)), cut(f.hatch, no(self.top)), cut(f.rear, no(f.hatch)), cut(no(hood), no(f.nose), no(f.hatch), no(f.rear))):
                self.panel('paint', cut(paint, section))
        else:
            self.panel('paint', paint, .0005, 0)
        self.panel('plastic_grain', cut(f.cladding, no(f.arch)), .0, 0, coarse=True)
        self.panel('plastic_smooth', cut(f.diffuser, no(f.cladding)), .001, 0)
        self.panel('plastic_grain', cut(f.fender, no(f.arch), no(f.cladding)), .0, .0027, .009, .0045)
        if self.fine:
            gap = cut(no(self.top), no(self.window), no(f.openings), no(f.arch), no(f.intake), no(f.head), no(f.tail), no(f.fog))
            skin = self.backing.part(gap, w=-.008, least=.012, fit=.0012)
            v, n, t = skin.sheet(-.019)
            v[:, 2] -= .046 * ss(1.735, 2.084, v[:, 2]) * ss(.753, .926, v[:, 1])
            self.pair('gap', (v, n, t))
            inside = cut(no(self.top), no(self.window), no(f.openings), lambda p: .917 - p[:, 1], lambda p: .532 - p[:, 0])
            self.panel('headliner', inside, -.009, 0, lift=-.031, coarse=True, back=True)
        for z, r, _, a in f.AXLES:
            u = np.linspace(-.51, np.pi + .51, 61 if self.fine else 23)
            y = r + a * np.sin(u)
            path = side_path(z + a * np.cos(u), y, -.004)
            path[:, 0] -= .098 * ss(.234, .12, y)
            inside = path.copy()
            inside[:, 0] = .503
            self.pair('liner', grid([path, inside]), lid(inside, (1, 0, 0)))
            if self.fine:
                self.pair('plastic_grain', drawn(path, box_line(.009, .014, .003, 1), up=(1, 0, 0)))

    def glass(self):
        self.panel('frit', cut(self.top, exclude(self.roof)), -.002, 0, lift=-.002)
        panes = [f.roof(a, b, d) for a, b, d in ((-1.071, -.248, .031), (-.174, 1.109, .032), (1.194, 1.956, .038))]
        for g, mat in zip(panes, ('glass_clear', 'glass_roof', 'glass_tinted')):
            self.panel(mat, g, -.001, 0)
        self.panel('frit', cut(self.roof, *(exclude(g) for g in panes)), -.001, 0, lift=-.0015)
        fixed = cut(self.window, lambda p: .011 - f.quarter(p))
        self.panel('glass_tinted', f.quarter_glass, -.001, 0, lift=-.004)
        self.panel('frit', cut(fixed, exclude(f.quarter_glass)), -.002, 0, lift=-.006)
        self.panel('frit', cut(self.window, lambda p: np.abs(f.split(p)) - .045), -.001, 0, lift=-.012)
        z, y = resample(rounded(f.SIDE, .022), .021 if self.fine else .066).T
        upper = (z > 1.184) | (y > f.belt(z) + .008)
        path = side_path(z[upper], y[upper])
        n = self.skin.normal(path)
        if self.fine:
            self.pair('rubber', drawn(path - .0025 * n, box_line(.025, .014, .003, 1), n))
            self.pair('plastic_smooth', drawn(path + .0045 * n, box_line(.019, .004), n))
            self.pair('headliner', drawn(path - .041 * n, box_line(.048, .052, .017), n))
            self.wipers()

    def wipers(self):
        for x0, x1, z in ((-.626, .091, -1.087), (.098, .716, -1.098)):
            x = np.linspace(x0, x1, 24)
            p = np.c_[x, np.ones(24), np.full(24, z)]
            for _ in range(7):
                p[:, 2] = z + f.bend(x, p[:, 2]) + .025 * (x - x0)
                p[:, 1] -= f.body(p)
            p += .006 * self.skin.normal(p)
            self.car.add('body', 'rubber', drawn(p, box_line(.015, .01)))
            self.car.add('body', 'plastic_smooth', drawn(p + [0, .009, 0], box_line(.018, .008), size=.41 + .59 * np.sin(np.linspace(0, np.pi, len(x)))), drawn(p[:13] + np.linspace([-.04, 0., -.046], [0, .015, 0], 13), box_line(.014, .011)))

    def pillar(self):
        y = np.linspace(.29, 1.555, 28 if self.fine else 8)
        z = -f.split(np.c_[y, y, 0 * y])
        path = side_path(z, y, .094)
        scale = np.interp(y, [.29, .41, .81, 1.08, 1.53], [1.71, 1.25, 1.04, .94, .94])
        self.pair('plastic_grain', drawn(path, box_line(.117, .088, .02 if self.fine else 0), up=(1, 0, 0), size=scale))
        if not self.fine:
            return
        self.pair('rubber', drawn(path + [.048, .0, .0], box_line(.094, .026, .012), up=(1, 0, 0), size=scale))
        self.pair('headliner', drawn(path[y > 1.] - [.045, .0, .0], box_line(.109, .022, .009), up=(1, 0, 0)))
        for i, (z0, z1) in enumerate(((-.949, .24), (.238, .946))):
            z = np.linspace(z0, z1, 15)
            p = side_path(z, .275, .086)
            self.pair('paint', drawn(p, box_line(.153, .066, .015)))
            self.pair('rubber', drawn(p + [-.033, .031, 0], box_line(.022, .024, .009)))
            self.pair('plastic_grain', drawn(p + [-.091, -.01, 0], box_line(.081, .092, .019)))
            for y in (.491, .849):
                x, _, zh = f.HINGES[i]
                x -= .027
                self.pair('steel', drawn([[x - .046, y, zh - .044], [x, y, zh], [x - .006, y, zh + .028]], box_line(.034, .049, .004)), placed(turned([(.01, -.032), (.01, .032), (0, .032)], 10), (x, y, zh), (0, 1, 0), (1, 0, 0)))
        for points, center in (([(-.952, .32), (-.974, .47), (-.978, .79), (-.959, 1.008), (-.929, 1.036)], 1), ([(.935, .316), (.956, .55), (1.018, .65), (1.24, .837), (1.299, .983), (1.251, 1.141), (1.187, 1.182), (1.141, 1.409)], -1)):
            z, y = resample(np.array(points), .032, False).T
            path = side_path(z, y, .092)
            self.pair('plastic_smooth', inset(drawn(path + [-.019, 0, -.031 * center], box_line(.077, .164, .017), (1, 0, 0))))
            self.pair('plastic_grain', inset(drawn(path + [-.082, 0, -.035 * center], box_line(.108, .081, .021), (1, 0, 0))))
            self.pair('rubber', inset(drawn(path + [-.033, 0, .022 * center], box_line(.021, .034, .01), (1, 0, 0))))

    def doors(self):
        self.pillar()
        for i, shape in enumerate((f.front_door, f.rear_door)):
            self.door = i
            q = self.panel('paint', shape, .0035, .0017)
            glass = (f.front_glass, f.rear_glass)[i]
            self.panel(('glass_clear', 'glass_tinted')[i], glass, -.001, 0, lift=-.004)
            portion = (lambda p: f.split(p) + .041) if not i else cut(lambda p: .041 - f.split(p), f.quarter)
            frame = cut(self.window, portion, exclude(glass), lambda p: f.window(p) + .011, lambda p: -f.lower(p) + .002)
            self.panel('frit', frame, -.001, 0, lift=-.006)
            z = np.linspace(.279, 1.254, 21) if i else np.linspace(-.935, .275, 23)
            base = side_path(z, f.belt(z) + .003)
            if self.fine:
                self.pair('plastic_smooth', drawn(base + [.002, .003, 0], box_line(.019, .026, .005)))
            if self.fine:
                self.card(i, q)
            self.handle(i)
            if not i:
                self.mirror()
        self.door = None

    def card(self, i, q):
        v, n, t = q.V, q.N, q.T
        a, b = q.edge.T
        center = np.array([0, .686, .771 if i else -.355])
        inner = v - [.102, 0, 0] - (v - center) * [0, .106, .127]
        inner[:, 0] = .801 - .014 * np.cos((v[:, 1] - .735) * 9)
        outer = v - n * .014
        rim = outer - [.048, 0, 0] - (v - center) * [0, .036, .064]
        for mat, start, end in (('paint', outer, rim), ('dash_soft', rim, inner)):
            edge_n = unit(q.out + ([0, 0, 0] if mat == 'paint' else [-.4, 0, 0]))
            self.pair(mat, (np.vstack([start, end]), np.tile(edge_n, (2, 1)), np.vstack([np.c_[a, a + len(v), b], np.c_[b, a + len(v), b + len(v)]])))
        self.pair('dash_soft', (inner, np.tile([-1, 0, 0], (len(v), 1)), t[:, ::-1]))
        start, end = (.341, 1.188) if i else (-.864, .17)
        z = np.linspace(start, end, 28)
        y = f.belt(z) - .107
        path = np.c_[np.full(len(z), .785), y, z]
        self.pair('leather', drawn(path + [0, .039, .0], box_line(.06, .081, .022)))
        self.pair('wood' if not i else 'fabric', drawn(path - [.009, .019, 0], box_line(.046, .044, .008)))
        self.pair('satin', drawn(path - [.029, .042, 0], box_line(.008, .005, .002)))
        z0, z1 = start + .109, end - (.163 if i else .059)
        arm = np.array([[.778, .844, z0], [.756, .827, z0 + .052], [.736, .753, z0 + .14], [.728, .714, z0 + .187], [.728, .696, z0 + .227], [.728, .692, z1 - .073], [.751, .693, z1]])
        self.pair('leather', drawn(arm, box_line(.104, .071, .032, 3), size=[.62, .68, .69, .79, .95, 1, .71]))
        self.pair('satin', drawn(arm - [.035, .012, 0], box_line(.01, .008, .004), size=[.51, .77, 1, .73, .5, .28, .1]))
        self.pair('plastic_smooth', drawn(arm[4:6] + [0, .035, 0], box_line(.058, .009, .004)))
        for j in range(2 if i else 4):
            p = arm[4] + [0, .048, .029 + .041 * j]
            self.pair('plastic_grain', drawn([p, p + [0, .001, .026]], box_line(.029, .011, .005)))
        base = np.array([[.785, .53, start + .08], [.75, .465, start + .13], [.745, .461, z1 - .137], [.775, .494, z1 - .081]])
        self.pair('plastic_grain', drawn(base, box_line(.096, .154, .031), size=[.38, .95, 1, .76]))
        z = 1.041 if i else .190
        lock = side_path([z], [.688], .042)[0]
        self.pair('gap', placed(turned([(.017, -.034), (.016, .016), (0, .016)], 14), lock, (0, 0, 1)))
        self.pair('gap', drawn(base[1:3] + [0, .075, 0], box_line(.066, .015, .007)))
        self.pair('fabric', placed(turned([(.071, -.018), (.082, .0), (.077, .005), (.038, .008), (0, .01)], 29), (.783, .562, start + .102), (-1, 0, 0)))

    def handle(self, i):
        z0, y0 = (1.065, .997) if i else (.054, .935)
        p = rounded([(-.106, -.008), (-.106, .008), (.104, .018), (.112, .01), (.08, -.018), (.049, -.018), (.038, -.008)], .005)
        p *= .91
        y = y0 + p[:, 1] + p[:, 0] * (.111 if i else .058)
        outline = side_path(p[:, 0] + z0, y, -.006)
        self.pair('plastic_smooth', lid(outline, (1, .08, .03)), grid([outline - [.009, 0, 0], outline], around=True))
        if self.fine:
            self.pair('gap', drawn(outline, box_line(.0045, .003), up=(1, 0, 0), closed=True))

    def mirror(self):
        a = np.arange(36 if self.fine else 14) * 2 * np.pi / (36 if self.fine else 14)
        oval = lambda x: np.sign(x) * np.abs(x) ** .68
        x, y = oval(np.cos(a)), oval(np.sin(a))
        def housing(rows):
            rings = [np.c_[.099 * x * r, .063 * y * r * (1 - .17 * x) + .011 * x * r, np.full(len(a), z)] for r, z in rows]
            return placed(grid(rings, around=True, flip=True, sharp=50), (.954, 1.112, -.532), (-.37, .042, 1))
        self.pair('paint', housing([(0, -.133), (.32, -.128), (.59, -.115), (.78, -.098), (.93, -.071), (1, -.033), (1, -.019)]))
        self.pair('plastic_smooth', housing([(1, -.019), (1.017, -.009), (1, .001), (.97, .005), (.931, .005), (.9, -.005)]))
        self.pair('mirror_glass_@', housing([(.918, -.004), (.51, -.002), (0, -.001)]))
        neck = [[.85, 1.06, -.69], [.889, 1.058, -.66], [.921, 1.059, -.632], [.945, 1.073, -.611], [.96, 1.095, -.594]]
        self.pair('plastic_smooth', drawn(neck, box_line(.083, .042, .019), size=[1.36, 1.17, .85, .91, 1.13]))
        if self.fine:
            self.pair('rubber', drawn(neck[:2], box_line(.111, .062, .026), size=[1., .73]))
