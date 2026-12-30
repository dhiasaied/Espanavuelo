import numpy as np
from types import SimpleNamespace
import body_form as B
from body_make import Pile, box_line, crease, drawn, grid, lid, mirrored, placed, turned
from body_skin import resample, rounded
from body_trim import mirror


HINGES = {'f': (.861, .626, -.829), 'r': (.858, .635, .459)}


def belt(z):
    return .965 + .018 * z


def opening(g):
    return lambda p: np.maximum(g(p), p[:, 1] - belt(p[:, 2]) - .006)


FRONT, REAR = opening(B.door_f), opening(B.door_r)


class Door:
    def __init__(self, shell, end):
        self.shell, self.end = shell, end
        self.hinge = np.array(HINGES[end])
        for side, sign in (('l', -1), ('r', 1)):
            shell.car.node('door_' + end + side, self.hinge * (sign, 1, 1), 'body')

    def add(self, side, mat, piece):
        v, n, t = piece
        at = self.hinge * (-1 if side == 'l' else 1, 1, 1)
        self.shell.car.add('door_' + self.end + side, mat, (v - at, n, t))

    def pair(self, mat, *pieces):
        for piece in pieces:
            self.add('r', mat, piece)
            self.add('l', mat, mirrored(piece))

    def press(self, outline, grip):
        fine = self.shell.fine
        field = lambda p: np.maximum(outline(p), -grip(p)) if fine else outline(p)
        panel = self.shell.panel('paint', field, .0036 if fine else 0, mount=self)
        if fine:
            self.shell.panel('plastic_smooth', grip, .003, .0014, .009, .0005, mount=self)
        v, edge = panel.V, panel.edge
        rear = self.end == 'r'
        x, y, z = v.T
        lo, hi = (.415, 1.012) if rear else (-.865, .415)
        t = np.clip((z - lo) / (hi - lo), 0, 1)
        lift = .035 - .047 * (y - .318) / (belt(z) - .318)
        back = np.c_[np.full(len(x), .825), y + lift, z + .057 - .116 * t]
        if fine:
            edge = edge[grip(v[edge].mean(1)) > .008]
        a, b = edge.T
        rim = v + panel.out * .0019 - panel.N * .014 if fine else v
        fold = rim + (back - rim) * .68
        fold[:, 0] = np.minimum(rim[:, 0] - .006, .86)
        rows = [rim, fold, back] if fine else [rim, back]
        faces = []
        for i in range(len(rows) - 1):
            c, d = a + len(v), b + len(v)
            faces.extend([np.c_[a, c, b] + i * len(v), np.c_[b, c, d] + i * len(v)])
        self.pair('paint', crease(np.vstack(rows), np.vstack(faces)))
        self.pair('plastic_grain', (back, np.tile([-1., 0, 0], (len(v), 1)), panel.T[:, ::-1]))
        if not fine:
            return
        zc, yc = (1.108, .858) if rear else (.238, .836)
        self.pair('gap', drawn([(.821, yc, zc), (.859, yc, zc)], box_line(.226, .057, .005)))
        latch = (.837, .607, 1.034 if rear else .385)
        self.pair('plastic_smooth', drawn([np.add(latch, (0, 0, -.024)), latch], box_line(.028, .057, .004)))
        self.pair('steel', drawn([latch, np.add(latch, (0, 0, .002))], box_line(.022, .025, .004)))


def mirrors(shell, front):
    parts = Pile()
    parts.node('body')
    mirror(SimpleNamespace(car=parts, fine=shell.fine, pair=lambda mat, *m: parts.both('body', mat, *m)))
    for mat, meshes in parts.nodes['body'].items():
        for piece in meshes:
            v = piece[0]
            if v[:, 2].max() < front.hinge[2]:
                shell.car.add('body', mat, piece)
            else:
                front.add('l' if v[0, 0] < 0 else 'r', mat, piece)


def windows(shell, front, rear):
    fine = shell.fine
    for i, g in enumerate(B.PANES):
        mount = (front, front, rear, shell)[i]
        shell.panel('glass_clear' if fine and i < 2 else 'glass_tinted', lambda p: np.maximum(g(p), B.dlo(p)), -.001, 0, lift=-.004, mount=mount)
    def frit(p):
        return np.maximum.reduce([B.dlo(p), *(-g(p) for g in B.PANES)])
    def moving(p):
        z = p[:, 2]
        return np.maximum(np.minimum(p[:, 1] - belt(z) - .021, z + .474), z - 1.46)
    shell.panel('frit', lambda p: np.maximum(frit(p), -moving(p)), -.001, 0, lift=-.0055)
    for mount, sign in ((front, 1), (rear, -1)):
        shell.panel('frit', lambda p: np.maximum.reduce([frit(p), moving(p), sign * (p[:, 2] - .415)]), -.001, 0, lift=-.0055, mount=mount)
    if not fine:
        return
    loop = resample(rounded(B.SIDE_WINDOW, .035), .024)
    z, y = np.roll(loop, -loop[:, 1].argmax(), 0).T
    p = np.c_[B.wide(y, z), y, z]
    for _ in range(10):
        p[:, 0] -= B.body(p) / .93
    n = shell.skin.normal(p)
    lower = y < belt(z) + .008
    start, stop = np.flatnonzero(lower)[[0, -1]]
    split = np.argmin(np.where(lower, np.abs(z - .415), np.inf))
    for mount, idx in ((shell, np.r_[stop:len(z), :start + 1]), (front, np.arange(split, stop + 1)), (rear, np.arange(start, split + 1))):
        mount.pair('rubber', drawn(p[idx] - .0025 * n[idx], box_line(.015, .009, .003, 1), up=n[idx]))
        mount.pair('plastic_smooth', drawn(p[idx] + .002 * n[idx], box_line(.008, .003), up=n[idx]))


def jambs(shell):
    sections = np.array([
        [.275, -.855, -.708, .298, .531, .913, 1.015],
        [.318, -.855, -.708, .298, .531, .913, 1.015],
        [.358, -.878, -.739, .312, .518, .922, 1.024],
        [.414, -.882, -.781, .333, .498, .938, 1.042],
        [.512, -.89, -.795, .346, .489, .964, 1.066],
        [.62, -.896, -.797, .349, .486, 1.011, 1.123],
        [.732, -.894, -.774, .35, .485, 1.114, 1.235],
        [.817, -.883, -.748, .35, .485, 1.165, 1.34],
        [.89, -.874, -.729, .352, .483, 1.172, 1.425],
        [.951, -.844, -.709, .355, .48, 1.173, 1.49],
        [.984, -.785, -.657, .362, .47, 1.173, 1.507]])
    y, a, af, bf, br, cr, c = sections.T
    def strip(rows):
        return np.stack([np.c_[np.broadcast_to(x, y.shape), y, z] for x, z in rows], 1)
    for rows in ([(.896, a), (.851, a + .028), (.836, af - .025), (.825, af), (.743, af)],
                 [(.743, bf), (.825, bf), (.846, bf + .026), (.852, br - .026), (.824, br), (.743, br)],
                 [(.743, cr), (.825, cr), (.844, cr + .021), (.85, c - .03), (.901, c)]):
        panel = strip(rows)
        panel[-1, :, 0] = np.minimum(panel[-1, :, 0], .81)
        panel[-2, :, 0] = np.minimum(panel[-2, :, 0], .84)
        shell.pair('paint', grid(panel, sharp=47))
        backing = panel[:, [0, -1]].copy()
        backing[:, :, 0] = .743
        shell.pair('plastic_grain', grid(backing, flip=True))
        shell.pair('rubber', lid(panel[-1], (0, 1, 0)))
    sill = [(.895, .309), (.886, .32), (.852, .324), (.823, .337), (.804, .338), (.767, .303), (.748, .263), (.748, .23)]
    shell.pair('paint', grid([[(x, h, z) for x, h in sill] for z in (-.875, 1.019)], flip=True))
    if not shell.fine:
        return
    for left, right in ((af, bf), (br, cr)):
        path = np.c_[np.full(len(y), .807), y, left][2:][::-1]
        path = np.vstack([path, [.807, .339, left[2] + .036], [.807, .339, right[2] - .036], np.c_[np.full(len(y), .807), y, right][2:]])
        shell.pair('rubber', drawn(path, box_line(.019, .025, .009), up=(1, 0, 0)))
        p = np.array([.83, .606, np.interp(.606, y, right)])
        shell.pair('steel', drawn(p + [[0, .015, .014], [0, .015, -.01], [0, -.015, -.01], [0, -.015, .014]], box_line(.006, .006, .002), up=(1, 0, 0)))
        shell.pair('satin', drawn(p + [[0, 0, -.003], [0, 0, .014]], box_line(.033, .061, .008)))
        for dy in (-.022, .022):
            shell.pair('steel', placed(turned([(.004, -.002), (.004, .002), (0, .002)], 8), p + [0, dy, -.003], (0, 0, -1)))
    shell.pair('plastic_grain', drawn([(.795, .925, .415), (.795, .984, .415)], box_line(.124, .106, .012), up=(0, 0, 1)))
    for h in (.496, .712):
        shell.pair('headliner', drawn([(.852, h, .39), (.853, h, .39)], box_line(.038, .082, .002)))
        for dy in (-.03, -.018, -.009, .004, .011, .018, .029):
            width = .024 if dy > 0 else .03
            shell.pair('rubber', drawn([(.853, h + dy, .39), (.8534, h + dy, .39)], box_line(width, .0025)))
    for x, _, z in HINGES.values():
        for h in (.449, .786):
            shell.pair('paint', drawn([(x - .032, h, z - .02), (x, h, z)], box_line(.034, .049, .004)))
            shell.pair('steel', placed(turned([(.009, -.03), (.009, .03), (0, .03)], 10), (x, h, z), (0, 1, 0), (0, 0, 1)))
        shell.pair('rubber', drawn([(x - .026, .66, z - .018), (x - .012, .666, z), (x, .661, z + .022)], box_line(.023, .034, .01)))
