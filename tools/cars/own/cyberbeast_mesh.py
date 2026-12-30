import numpy as np
from mathutils import Vector, geometry
from body_make import Pile, box_line, drawn, grid, join, mirrored, placed, turned
from cabin_kit import norm, oval, spin

X, Y, Z = np.eye(3)
W = 1.0159
APEX = -.49
HEIGHT = 1.7958
AXLES = (-1.96315, 1.67185)
RADIUS = .4445
PILLARS = (-1.337, -.225, .775)
EYE = (-.429, 1.458, -.565)
HELM = (-.429, 1.122, -.965)
TILT = -.335


def crown(z):
    return HEIGHT + (.342 if z < APEX else -.134) * (z - APEX)


def shoulder(z):
    return 1.093 + .0498 * (z + 2.545)


def crease_y(z):
    return .606 + .009 * (z + 1.337)


def skin(z, y, inset=0):
    return np.array([W - .523 * max(y - shoulder(z), 0) - .394 * max(crease_y(z) - y, 0) - inset, y, z])


def side(points, inset=0):
    return np.array([skin(z, y, inset) for z, y in points])


def oriented(points, toward):
    p = np.array(points, float)
    n = norm(np.cross(p, np.roll(p, -1, 0)).sum(0))
    return (p, n) if n @ toward > 0 else (p[::-1], -n)


def flat(p, n):
    t = np.array(geometry.tessellate_polygon([[Vector(v) for v in p]]), int)
    v = p[t]
    flip = np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]) @ n < 0
    t[flip] = t[flip, ::-1]
    return p, np.tile(n, (len(p), 1)), t


def face(points, toward):
    return flat(*oriented(points, toward))


def inset(p, n, margin):
    a = norm(np.cross(n, np.roll(p, -1, 0) - p))
    b = np.roll(a, 1, 0)
    return p + (a + b) * (margin / np.maximum(.09, 1 + np.sum(a * b, axis=1)))[:, None]


def band(p, q, toward, closed=True, sharp=20):
    a, b = np.array(p), np.array(q)
    cross = np.cross(b - a, np.roll(b, -1, 0) - a)
    i = np.argmax(abs(cross @ toward)) if closed else np.argmax(abs(cross[:-1] @ toward))
    return grid([a, b], around=closed, flip=cross[i] @ toward < 0, sharp=sharp)


def panel(points, toward, depth=.01, edge=.0015, back=True):
    p, n = oriented(points, toward)
    if not depth:
        return flat(p, n)
    edge = min(edge, depth * .49)
    outer = inset(p, n, edge) if edge else p
    rings = [outer, p - n * edge, p - n * depth] if edge else [p, p - n * depth]
    pieces = [flat(outer, n), grid(rings, around=True, sharp=14)]
    if back:
        pieces.append(flat(rings[-1], -n))
    return join(*pieces)


def loft(sections, toward, sharp=25):
    rings = np.array(sections, float)
    if np.cross(rings[-1], np.roll(rings[-1], -1, 0)).sum(0) @ toward < 0:
        rings = rings[:, ::-1]
    return join(grid(rings, around=True, flip=True, sharp=sharp), face(rings[0], -toward), face(rings[-1], toward))


def block(at, dims, r=0, rot=(0, 0, 0), steps=3):
    w, h, d = dims
    r = min(r, w * .49, h * .49, d * .49)
    q = box_line(w, h, r, steps)
    if not r:
        rings = [np.c_[q, np.full(len(q), z)] for z in (-d / 2, d / 2)]
    else:
        inner = np.sign(q) * (w / 2 - r, h / 2 - r)
        rings = [np.c_[inner + (q - inner) * max(.012, np.cos(a)), np.full(len(q), s * (d / 2 - r + r * np.sin(a)))]
                 for s in (-1, 1) for a in np.linspace(0, np.pi / 2, steps + 1)[::s]]
    return move(loft(rings, Z, sharp=63), at, rot)


def move(piece, at=(0, 0, 0), rot=(0, 0, 0)):
    v, n, t = piece
    mat = spin(*rot).T
    return v @ mat + at, n @ mat, t


def rail(points, w, h, up=Y, r=0, closed=False):
    return drawn(points, box_line(w, h, r), up=up, closed=closed)


def cord(points, r, up=Y, closed=False, steps=8):
    return drawn(points, oval(r, n=steps), up=up, closed=closed, sharp=65)


def stud(at, normal, radius, depth, count=16):
    return placed(turned([(0, -depth), (radius, -depth), (radius, 0), (0, 0)], count), at, normal, X if abs(normal[1]) > .9 else Y)


class Truck(Pile):
    def __init__(self, fine):
        super().__init__()
        self.fine = fine
        self.node('body')

    def fixed(self, mat, *pieces):
        self.add('body', mat, *pieces)

    def pair(self, mat, *pieces):
        self.both('body', mat, *pieces)

    def doors(self, row, mat, *pieces):
        for suffix, reflect in [('l', True), ('r', False)]:
            name = 'door_' + row + suffix
            for piece in pieces:
                v, n, t = mirrored(piece) if reflect else piece
                self.add(name, mat.replace('$', suffix), (v - self.where[name][0], n, t))
