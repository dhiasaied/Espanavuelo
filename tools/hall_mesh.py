"""Bake coloured roof and wall faces into the packed scan format read by src/kit.js."""
import base64
import json
from collections import defaultdict
from math import hypot

import numpy as np


def encoded(values, dtype):
    return base64.b64encode(np.asarray(values, dtype=dtype).tobytes()).decode('ascii')


def pack(tag, faces, site):
    vertices, indices = [], []
    for points, _ in faces:
        i = len(vertices)
        vertices.extend(points)
        indices.extend((i, i + 1, i + 2, i, i + 2, i + 3))
    xyz = np.array(vertices, dtype=float)
    xyz[:, 0], xyz[:, 2] = site.rotate(xyz[:, 0], xyz[:, 2])
    lo, hi = xyz.min(axis=0), xyz.max(axis=0)
    pos = np.rint(65535 * (xyz - lo) / np.maximum(hi - lo, 1e-6))
    a, b, _, d = xyz.reshape(-1, 4, 3).transpose(1, 0, 2)
    normal = np.cross(b - a, d - a)
    lengths = np.linalg.norm(normal, axis=1, keepdims=True)
    if np.any(lengths < 1e-7):
        raise ValueError(f'{site.id}: degenerate {tag} face')
    normal = np.rint(127 * normal / lengths).repeat(4, axis=0)
    colours = np.array([colour for _, colour in faces])[:, None]
    rgb = ((colours >> [16, 8, 0]) & 255) / 255
    linear = np.where(rgb <= .04045, rgb / 12.92, ((rgb + .055) / 1.055) ** 2.4)
    return dict(tag=tag, min=lo.round(5).tolist(), max=hi.round(5).tolist(),
                pos=encoded(pos, '<u2'), nrm=encoded(normal, 'i1'),
                col=encoded(np.rint(linear * 255).repeat(4, axis=0), 'u1'),
                ix=encoded(indices, '<u2' if len(vertices) <= 65535 else '<u4'))


class Mesh:
    def __init__(self, near):
        self.near = near
        self.faces = defaultdict(list)

    def quad(self, material, points):
        tag, colour = material
        self.faces[tag].append((points, colour))

    def save(self, site, path):
        parts = [pack(tag, quads, site) for tag, quads in self.faces.items()]
        path.write_text(json.dumps({'parts': parts}, separators=(',', ':')))
        print(f'{path.name}: {sum(len(f) for f in self.faces.values()) * 2} triangles, {path.stat().st_size:,} bytes')

    def slope(self, left, right, z0, z1, y0, y1, material):
        self.quad(material, [(left, y0, z0), (left, y1, z1), (right, y1, z1), (right, y0, z0)])

    def hall(self, left, right, roof, wall, top, end=None):
        """Sweep the measured section along x. Steep steps between roof levels are clerestory windows."""
        low, high = roof[0], roof[-1]
        Wall(self, low[0], -1, True).panel(left, right, -2, low[1], wall)
        Wall(self, high[0], 1, True).panel(left, right, -2, high[1], wall)
        for (z0, y0), (z1, y1) in zip(roof, roof[1:]):
            steep = abs(y1 - y0) > z1 - z0
            self.slope(left, right, z0, z1, y0, y1, ('window', 0x414D50) if steep else top)
            if steep and self.near:
                for x in np.arange(left + .2, right - .1, 3.6):
                    self.slope(x, x + .1, z0, z1, y0 + .07, y1 + .07, ('paint', 0x363534))
            for x, sign in ((left, -1), (right, 1)):
                face = Wall(self, x, sign)
                face.polygon([(z0, -2), (z0, y0), (z1, y1), (z1, -2)], end or wall)


class Wall:
    """A vertical face. Coordinates are distance along x (side) or z (end), height and outward relief."""
    def __init__(self, mesh, plane, sign, side=False):
        self.mesh, self.plane, self.sign, self.side = mesh, plane, sign, side

    def polygon(self, corners, material, depth=0):
        p = self.plane + self.sign * depth
        points = [(u, h, p) if self.side else (p, h, u) for u, h in corners]
        if self.sign == (1 if self.side else -1):
            points.reverse()
        self.mesh.quad(material, points)

    def panel(self, left, right, bottom, top, material, depth=0):
        self.polygon([(left, bottom), (left, top), (right, top), (right, bottom)], material, depth)

    def pier(self, centre, width, bottom, top, material, depth):
        a, b = centre - width / 2, centre + width / 2
        self.panel(a, b, bottom, top, material, depth)
        if self.mesh.near:
            lo, hi = sorted((self.plane, self.plane + self.sign * depth))
            for edge, sign in ((a, -1), (b, 1)):
                Wall(self.mesh, edge, sign, not self.side).panel(lo, hi, bottom, top, material)
            x0, x1, z0, z1 = (a, b, lo, hi) if self.side else (lo, hi, a, b)
            self.mesh.slope(x0, x1, z0, z1, top, top, material)

    def rail(self, start, end, width, material, depth):
        u, y = start
        v, h = end
        scale = width / (2 * hypot(h - y, v - u))
        a, b = (y - h) * scale, (v - u) * scale
        self.polygon([(u - a, y - b), (u + a, y + b), (v + a, h + b), (v - a, h - b)], material, depth)
