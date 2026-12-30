"""The ramp, the ledge and the steps that src/play/course.js sets down. Their tops follow the height profiles of src/play/course-kinds.js, which the ride goes by.
blender -b --factory-startup --python-exit-code 1 -P tools/art/models/course.py -- kinds.json course.glb"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as k

GROUT, STONE, STEEL, WORN = 0x4a4743, 0xffffff, 0x6a6e72, 0x9a9da0


def height(P, s):
    for (a, h), (b, g) in zip(P, P[1:]):
        if a <= s <= b and b - a > 1e-4:
            return h + (g - h) * (s - a) / (b - a)
    return P[-1][1]


def wedge(s0, s1, x0, x1, h0, h1, low, colour, surface, bevel=0., cuts=0):
    """A block from s0 to s1 along the way and x0 to x1 across, from `low` up to h0 at its near end and h1 at its far end."""
    o = k.solid([(x0, low, -s0), (x1, low, -s0), (x1, h0, -s0), (x0, h0, -s0), (x0, low, -s1), (x1, low, -s1), (x1, h1, -s1), (x0, h1, -s1)],
                [(0, 1, 2, 3), (5, 4, 7, 6), (1, 5, 6, 2), (4, 0, 3, 7), (3, 2, 6, 7), (0, 4, 5, 1)], colour, surface)

    def change(bm):
        k.bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if bevel:
            k.bmesh.ops.bevel(bm, geom=[e for e in bm.edges if min(v.co.z for v in e.verts) > low + 1e-4 or abs(e.verts[0].co.z - e.verts[1].co.z) > 1e-3], offset=bevel, segments=2, profile=.5, affect='EDGES', clamp_overlap=True)
        if cuts:
            k.bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .3], cuts=cuts, use_grid_fill=True)
    return k.paint(k.edited(o, change), colour)


def plate(P, w, thick, colour, surface):
    """A sheet that lies on a profile. Its texture runs on over the bend."""
    way = [0.]
    for (a, h), (b, g) in zip(P, P[1:]):
        way.append(way[-1] + math.hypot(b - a, g - h))
    rows, runs = [], []
    for (a, h), (b, g), u, v in zip(P, P[1:], way, way[1:]):
        n = max(1, round((v - u) / .2))
        for i in range(n):
            t = i / n
            rows.append((a + (b - a) * t, h + (g - h) * t))
            runs.append(u + (v - u) * t)
    rows.append(P[-1])
    runs.append(way[-1])
    across = [w * (j / 8 - .5) for j in range(9)]
    top = k.net([[(x, h, -s) for x in across] for s, h in rows], colour, surface=surface, uv=lambda i, j: (across[j], runs[i]))
    under = k.net([[(x, max(h - thick, .001), -s) for x in (-w / 2, w / 2)] for s, h in rows], 0x55585b, surface='bare-steel')
    return [k.facing(top, (0, 1, 0)), k.facing(under, (0, -1, 0))]


def ramp(K):
    P, w, L = K['P'], K['W'], K['L']
    knee, end = P[1], P[-1]
    slope = math.atan2(knee[1] - P[0][1], knee[0] - P[0][0])
    parts = plate(P, w - .02, .008, 0xffffff, 'tread-plate')
    run = math.hypot(knee[0] - P[0][0], knee[1] - P[0][1])
    middle = ((P[0][0] + knee[0]) / 2, (P[0][1] + knee[1]) / 2)
    for side in (-1, 1):
        x = side * (w / 2 - .011)
        parts.append(k.box(.022, .04, run, STEEL, (x, middle[1] - .02 * math.cos(slope) + .002, -middle[0]), (slope, 0, 0), .004, surface='bare-steel'))
        parts.append(k.box(.022, .04, end[0] - knee[0], STEEL, (x, end[1] - .018, -(knee[0] + end[0]) / 2), (0, 0, 0), .004, surface='bare-steel'))
        lean = [(s, height(P, s) - .03) for s in (-1.12, -.6, 0., .6, 1.1, 1.27)]
        skin = side * (w / 2 - .02)
        parts.append(k.facing(k.solid([(skin, .012, -s) for s, _ in lean] + [(skin, max(h, .014), -s) for s, h in lean], [(i, i + 1, i + 7, i + 6) for i in range(5)], 0x8d9194, 'bare-steel'), (side, 0, 0)))
        for s in (-.35, .35, .98):
            h = height(P, s) - .035
            parts.append(k.box(.014, h - .02, .05, STEEL, (side * (w / 2 - .014), .015 + (h - .02) / 2, -s), bevel=.003, segments=1, surface='bare-steel'))
        parts.append(k.box(.03, .03, 2.36, STEEL, (side * (w / 2 - .018), .015, -.11), bevel=.004, segments=1, surface='bare-steel'))
        for i in range(8):
            s = P[0][0] + .16 + i * (run * math.cos(slope) - .26) / 7
            parts.append(k.rod(.012, .011, .005, WORN, 6, (side * (w / 2 - .05), height(P, s) + .002, -s), (slope, .3 * i, 0), .001, 'bare-steel'))
    parts.append(k.box(w - .03, end[1] - .03, .012, 0x8d9194, (0, (end[1] - .03) / 2 + .005, -end[0] + .012), bevel=.002, segments=1, surface='bare-steel'))
    for x in (-w / 2 + .02, 0, w / 2 - .02):
        parts.append(k.box(.04, end[1] - .02, .02, STEEL, (x, (end[1] - .02) / 2, -end[0] + .008), bevel=.004, segments=1, surface='bare-steel'))
    for x in (-w / 4, w / 4):
        parts.append(k.box(.13, .036, .006, 0x101112, (x, end[1] - .16, -end[0] + .0045), bevel=.0025, surface='bare-steel'))
    parts.append(k.box(w, .012, .03, WORN, (0, .006, -P[0][0] - .012), bevel=.004, surface='bare-steel'))
    return k.finished(k.shaded(k.joined(parts, 'ramp'), .3, .7, floor=0.), 30)


def slab(s0, s1, x0, x1, P, low, rnd, drop=0., gap=.004, bevel=.007):
    """One sawn stone with a joint round it, a shade lighter or darker than the next."""
    tone = .9 + rnd.random() * .14
    warm = 1 + (rnd.random() - .5) * .05
    o = wedge(s0 + gap / 2, s1 - gap / 2, x0 + gap / 2, x1 - gap / 2, height(P, s0 + 1e-3) - drop, height(P, s1 - 1e-3) - drop, low, lambda p, n: (tone * warm, tone, tone / warm), 'granite', bevel, 1)
    return k.mapped(o, (rnd.random() * 5, rnd.random() * 5))


def ledge(K):
    P, w, L, rnd = K['P'], K['W'], K['L'], random.Random(4)
    top, parts = P[0][1], []
    parts.append(k.mapped(k.box(w - .07, .06, L - .07, GROUT, (0, .03, 0), surface='granite')))
    cut = [-L / 2 + L * i / 3 for i in range(4)]
    parts += [slab(a, b, -w / 2, w / 2, P, .045, rnd) for a, b in zip(cut, cut[1:])]
    for side in (-1, 1):
        x = side * (w / 2 - .012)
        for a, b in zip(cut, cut[1:]):
            parts.append(k.box(.035, .035, b - a - .003, WORN, (x, top - .012, -(a + b) / 2), bevel=.005, segments=2, surface='bare-steel'))
    return k.finished(k.shaded(k.joined(parts, 'ledge'), .25, .7, floor=0.), 35)


def steps(K):
    P, w, L, rnd = K['P'], K['W'], K['L'], random.Random(9)
    parts = []
    for (a, h), (b, g) in zip(P, P[1:]):
        if b - a > 1e-4:
            parts.append(k.mapped(wedge(a + .004, b - .004, -w / 2 + .012, w / 2 - .012, max(h - .016, .002), max(g - .016, .002), 0., GROUT, 'granite')))
    rows = [(-2.7, -1.97), (-1.97, -1.23), (-1.23, -.5), (-.5, .2), (.2, .9), (.9, 1.6)]
    for r, (a, b) in enumerate(rows):
        n = 4
        shift = (r % 2) * w / n / 2
        cut = [-w / 2, *[-w / 2 + shift + w / n * (i + (0 if shift else 1)) for i in range(n if shift else n - 1)], w / 2]
        for x0, x1 in zip(cut, cut[1:]):
            edge = x0 <= -w / 2 + 1e-6 or x1 >= w / 2 - 1e-6 or b >= 1.6
            low = 0. if edge else max(0., min(height(P, a + 1e-3), height(P, b - 1e-3)) - .08)
            parts.append(slab(a, b, x0, x1, P, low, rnd))
    for a, b in ((1.6, 1.95), (1.95, 2.3), (2.3, 2.7)):
        cut = [-w / 2, -w / 6, w / 6, w / 2]
        parts += [slab(a, b, x0, x1, P, 0., rnd, bevel=.01) for x0, x1 in zip(cut, cut[1:])]
    return k.finished(k.shaded(k.joined(parts, 'steps'), .35, .75, floor=0.), 35)


kinds, out = k.arguments()
kinds = json.load(open(kinds))
k.empty_scene()
k.save([ramp(kinds['ramp']), ledge(kinds['ledge']), steps(kinds['steps'])], out)
