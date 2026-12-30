"""What a pigeon eats: seven things that lie about (origin on the ground) and seven that people hold (origin in the hand, upright).
Names, sizes and places in the hand are those that src/pigeon/food.js and src/pigeon/held.js count on.
blender -b --factory-startup --python-exit-code 1 -P tools/art/models/food.py -- food.glb"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as k
from mathutils import Vector, noise

SHADES = 20
BREAD, CRUST, CRUMB, FRIED = 0xc98a45, 0x9a5a26, 0xf0dcae, 0xb9793a


def strewn(n, r, seed):
    """n places within r metres of the middle, each with a number from 0 to 1 of its own."""
    rnd = random.Random(seed)
    for i in range(n):
        a, d = rnd.random() * math.tau, math.sqrt(rnd.random()) * r
        yield i, math.cos(a) * d, math.sin(a) * d, rnd.random()


def baked(pale, dark, lean=.5):
    """Browner on top and along the ridges, paler below."""
    a, b = k.linear(pale), k.linear(dark)
    return lambda p, n: k.mixed(a, b, min(1, max(0, lean + .55 * n.y + .5 * noise.noise(p * 70))))


def star(points, deep):
    return lambda a: 1 - deep * (.5 - .5 * math.cos(a * points))


def lying(parts, name, most, reach=.03, sharp=50):
    return k.finished(k.shaded(k.thinned(k.joined(parts, name), most), reach, .7, floor=0.), sharp)


def held(parts, name, most, reach=.03, sharp=50):
    return k.finished(k.flat(k.shaded(k.thinned(k.joined(parts, name), most), reach, .7), SHADES), sharp)


def crumbs():
    parts = []
    for i, x, z, t in strewn(16, .125, 3):
        s = .0045 + t * .0075
        o = k.roughened(k.ball(1, CRUMB, detail=2 if i % 4 == 0 else 1), .5, .8, i)
        parts.append(k.paint(k.moved(o, (x, s * .62, z), (0, t * 6, 0), (s, s * .72, s * (.8 + t * .5))), baked(CRUMB, BREAD if i % 3 else CRUST, .35), .3))
    return lying(parts, 'crumbs', 900, .012)


def chips():
    parts = []
    for i, x, z, t in strewn(9, .095, 13):
        long = .05 + t * .03
        o = k.box(long, .0105, .0105, 0xe9bd52, bevel=.002, segments=1, cuts=4)
        for v in o.data.vertices:
            v.co.z += (v.co.x / long) ** 2 * (t - .3) * .02
        k.paint(k.roughened(o, .0012, .008, i), lambda p, n, long=long: k.mixed(k.linear(0xeec25a), k.linear(0xa86a1c), min(1, max(0, (abs(p.x) / long * 2 - .72) * 2.4 + .25 * noise.noise(p * 160)))), .18)
        parts.append(k.moved(o, (x, .007 + i % 3 * .0082, z), (0, t * 6, (i % 3) * .06)))
    return lying(parts, 'chips', 1300, .02)


def churro_stick(points, r, n=16, steps=4):
    o = k.tube(points, lambda u: r * (.72 + .28 * min(1, min(u, 1 - u) * 14)), FRIED, n, steps, section=star(8, .24))
    return k.paint(o, baked(0xc98a45, 0x8f5524, .3), .25)


def sugar(places, size):
    return [k.box(size, size * .8, size, 0xfaf6ea, p, (t * 3, t * 9, 0)) for p, t in places]


def churro():
    parts = [churro_stick([(-.07, .012, .01), (-.02, .013, -.014), (.03, .012, .006), (.07, .013, -.01)], .0125), churro_stick([(-.03, .012, .05), (.01, .012, .055), (.04, .012, .04)], .0115)]
    parts += sugar([((x, .0015, z), t) for _, x, z, t in strewn(16, .085, 23)], .0035)
    parts += sugar([((x, .0245, -.0135 + .3 * abs(x + .02) - .15 * max(0, x)), t) for x, t in ((-.045, .2), (-.028, .7), (-.012, .4), (.006, .9))], .003)
    return lying(parts, 'churro', 1300, .015, 60)


def croissant():
    """The half that somebody left: ridges of rolled dough towards one horn, and the torn middle."""
    rows, m, n = [], 26, 16
    for i in range(m):
        u = i / (m - 1)
        a = -1.3 + u * 1.45
        fat = .008 + .0195 * math.sin((u * .6 + .06) * math.pi) ** 1.1
        step = u * 4.2 % 1
        fat *= 1 + .16 * (1 - step) ** 2 - .05
        mid, out = Vector((math.sin(a) * .058, fat * .82, .05 - math.cos(a) * .058)), Vector((math.sin(a), 0, -math.cos(a)))
        rows.append([mid + (out * math.cos(b) * 1.08 + Vector((0, math.sin(b), 0))) * fat * (1 if math.sin(b) > -.4 else .9) for b in (j / n * math.tau for j in range(n))])
    skin = k.net(rows, BREAD, around=True, caps=True)
    k.edited(skin, lambda bm: k.bmesh.ops.recalc_face_normals(bm, faces=bm.faces))
    end = Vector(rows[-1][0]).lerp(Vector(rows[-1][n // 2]), .5)
    k.paint(skin, lambda p, at: k.mixed(k.linear(0xe0a552), k.linear(0x8a4a18), min(1, max(0, .15 + .5 * at.y + .6 * noise.noise(p * 60)))), .16)
    torn = k.roughened(k.ball(.0235, CRUMB, end - Vector((.002, 0, 0)), (.32, .92, 1), (0, -.15, 0), 3), .007, .008, 4)
    k.paint(torn, lambda p, at: k.mixed(k.linear(0xf6e8c2), k.linear(0xd9b674), .5 + .5 * noise.noise(p * 220)), .2)
    flakes = [k.paint(k.moved(k.roughened(k.ball(1, BREAD, detail=1), .6, .7, i), (x + .01, .0015, z + .01), (0, t * 6, 0), (.004 + t * .004, .0012, .004)), baked(0xd9a050, CRUST), .2) for i, x, z, t in strewn(7, .05, 31)]
    return lying([skin, torn, *flakes], 'croissant', 1300, .03, 60)


def seeds():
    parts = []
    for i, x, z, t in strewn(34, .24, 33):
        kind = i % 3
        colour = (0xd9a93c, 0xc8b27a, 0x3f3229)[kind]
        o = k.ball(1, colour, detail=1)
        for v in o.data.vertices:
            v.co.x *= 1 - .45 * v.co.y
            v.co.z *= 1 - .3 * v.co.y
        size = ((.0042, .003, .0048), (.0026, .0024, .0046), (.0032, .002, .0062))[kind]
        k.moved(o, (x, size[1] * .8, z), (0, t * 6, 0), size)
        parts.append(k.paint(o, colour, .25))
    return lying(parts, 'seeds', 720, .01, 80)


def surface(rx, rz, y, rows, lumps, scale, seed, square=False):
    """The top of something soft in a dish."""
    P = []
    for i in range(rows + 1):
        r = i / rows
        ring = []
        for j in range(rows * 3):
            a = j / (rows * 3) * math.tau
            c, s = math.cos(a), math.sin(a)
            f = 1 / max(abs(c), abs(s)) ** .8 if square else 1
            x, z = c * r * rx * f, s * r * rz * f
            ring.append((x, y + lumps * noise.noise(Vector((x / scale, seed, z / scale))) * (1 - r ** 6), z))
        P.append(ring)
    o = k.net(P, 0xffffff, around=True)
    k.edited(o, lambda bm: k.bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6))
    return k.facing(o, (0, 1, 0))


def curry():
    def tray(w, d, h, r):
        corner = [(math.cos(a), math.sin(a)) for a in (i / 24 * math.tau for i in range(24))]
        return [((w / 2 - r) * (1 if c > 0 else -1) + c * r, h, (d / 2 - r) * (1 if s > 0 else -1) + s * r) for c, s in corner]
    foil = k.net([tray(.115, .08, .002, .012), tray(.145, .105, .03, .016), tray(.15, .11, .034, .018), tray(.168, .128, .0345, .02), tray(.17, .13, .032, .02), tray(.15, .11, .031, .018), tray(.117, .082, .0, .012)], 0xc4c8cc, around=True)
    k.edited(foil, lambda bm: k.bmesh.ops.recalc_face_normals(bm, faces=bm.faces))
    for i, v in enumerate(foil.data.vertices):
        if 24 <= i < 120:
            v.co.z += .0016 * (1 if i % 2 else -1)
    k.paint(foil, 0xc4c8cc, .2)
    sauce = surface(.071, .051, .0305, 12, .009, .016, 2, True)
    k.paint(sauce, lambda p, n: k.mixed(k.linear(0xa8540c), k.linear(0xe59a1e), min(1, max(0, .5 + (p.y - .0305) * 90))), .2)
    lumps = [k.paint(k.roughened(k.ball(.007 + t * .007, 0xd9a35c, (x * 1.25, .0335, z * .85), (1, .7, .85), (0, t * 6, 0), 2), .004, .008, i), 0xeec98a if i % 3 else 0xa9551c, .25) for i, x, z, t in strewn(11, .045, 43)]
    rice = [k.ball(1, 0xf4ecd8, (x * .5 - .035, .037 + t * .004, z * .5 + .02), (.0016, .0016, .005), (t, t * 9, t * 2), 1) for _, x, z, t in strewn(26, .04, 47)]
    spilt = [k.paint(k.roughened(k.ball(1, 0xd98a16, (x * .7 + .13, .002, z), (.008 + t * .005, .0028, .007), (0, t * 6, 0), 1), .002, .01, i), 0xe0a02c, .2) for i, x, z, t in strewn(8, .05, 44)]
    return lying([foil, sauce, *lumps, *rice, *spilt], 'curry', 3000, .04, 40)


def prawn(at, turn):
    path = [(-.02, .004, .004), (-.012, .008, -.009), (.004, .01, -.012), (.016, .008, -.002), (.014, .005, .012)]
    body = k.tube(path, lambda u: .0078 * (1 - .62 * u) * (1 + .1 * math.cos(u * 44)), 0xe8744a, 9, 6)
    k.paint(body, lambda p, n: k.mixed(k.linear(0xf0a07a), k.linear(0xd8481e), .5 + .5 * math.cos(p.x * 900)), .15)
    tail = [k.ball(1, 0xd8481e, (.013 + s * .004, .004, .018), (.0032, .0011, .007), (0, s * .5, 0), 1) for s in (-1, 1)]
    feelers = [k.tube([(-.021, .005, .005), (-.026, .012, .014 * s), (-.018, .015, .028 * s)], .0006, 0xc4401a, 3, 3) for s in (-1, 1)]
    return [k.moved(o, at, (0, turn, 0)) for o in (body, *tail, *feelers)]


def mussel(at, turn):
    parts = []
    for s in (-1, 1):
        o = k.ball(1, 0x1c2030, detail=2)
        for v in o.data.vertices:
            v.co.x *= 1 - .35 * v.co.y
        parts.append(k.paint(k.moved(o, (at[0], at[1] + .004, at[2] + s * .004), (s * .55, turn, 0), (.0085, .0035, .017)), lambda p, n: k.linear(0x20263a), .4))
    parts.append(k.ball(1, 0xe08a2c, (at[0], at[1] + .0055, at[2]), (.006, .0035, .011), (0, turn, 0), 1))
    return parts


def paella():
    pan = k.turned([(.02, .001), (.148, .002), (.172, .034), (.1755, .034), (.1755, .031), (.1665, .032), (.146, .012), (.02, .012)], 0x2c2d30, 32)
    k.paint(pan, lambda p, n: k.linear(0x77797c) if p.y > .03 else k.linear(0x2a2b2e), .25)
    handles = [k.tube([(s * .17, .029, -.026), (s * .2, .035, -.019), (s * .206, .036, 0), (s * .2, .035, .019), (s * .17, .029, .026)], .0045, 0xb03a26, 7, 4) for s in (-1, 1)]
    rice = surface(.1545, .1545, .0235, 22, .006, .011, 5)
    k.paint(rice, lambda p, n: k.mixed(k.linear(0xc9820f), k.linear(0xf2c24a), min(1, max(0, .5 + (p.y - .0235) * 130 + .5 * noise.noise(p * 420)))), .22)
    grains = [k.paint(k.ball(1, 0xf3cf6a, (x, .026 + .002 * t, z), (.0019, .0018, .0046), (t * .6, t * 20, 0), 1), 0xf3cf6a, .2) for _, x, z, t in strewn(48, .14, 53)]
    peas = [k.ball(.0042, 0x5d8a3a, (x, .0275, z), detail=1) for _, x, z, _ in strewn(11, .13, 58)]
    strips = [k.tube([(x, .027, z), (x + math.cos(t * 9) * .014, .0305, z + math.sin(t * 9) * .014), (x + math.cos(t * 9 + .4) * .03, .027, z + math.sin(t * 9 + .4) * .03)], .0032, 0xc8261c, 5, 3, flat=.45) for _, x, z, t in strewn(5, .09, 61)]
    prawns = [o for i in range(5) for o in prawn((math.cos(i * 1.257 + .3) * .092, .025, math.sin(i * 1.257 + .3) * .092), -i * 1.257 + 1)]
    shells = [o for i in range(4) for o in mussel((math.cos(i * 1.57 + 1) * (.05 if i % 2 else .122), .026, math.sin(i * 1.57 + 1) * (.05 if i % 2 else .122)), i * 2.1)]
    rind = k.paint(k.ball(1, 0xf0d048, (-.03, .03, .02), (.0125, .0105, .021), (0, .6, .5), 2), lambda p, n: k.linear(0xf3da5c), .1)
    spoon = [k.tube([(.05, .03, .018), (.1, .044, .055), (.152, .064, .1)], .0048, 0xb98d5a, 7, 4, flat=.6), k.ball(1, 0xb98d5a, (.036, .0285, .008), (.021, .005, .014), (0, -.63, .1), 2)]
    return lying([pan, *handles, rice, *grains, *peas, *strips, *prawns, *shells, rind, *spoon], 'paella', 5800, .05, 45)


def icecream(name, low, high):
    """Two scoops in a waffle cone, with a wafer stuck in the top."""
    cone = k.turned([(.002, -.105), (.0115, -.09), (.031, .028), (.0338, .034), (.0312, .036), (.0285, .03)], 0xd49a52, 20)
    k.paint(cone, baked(0xd9a35c, 0xb0743a, .3), .2)
    parts = [cone]
    for way in (-1, 1):
        for i in range(4):
            line = [(math.cos(a) * r, y, math.sin(a) * r) for a, r, y in ((way * t * 2.6 + i * math.tau / 4, .0122 + .0192 * t, -.087 + .114 * t) for t in (j / 6 for j in range(7)))]
            parts.append(k.tube(line, .0013, 0xb87a3c, 3, 1))

    def scoop(r, colour, at, seed):
        o = k.ball(r, colour, detail=3)
        for v in o.data.vertices:
            p = k.to_game(v.co) / r
            skirt = max(0, 1 - abs(p.y + .42) / .3)
            push = 1 + .16 * skirt * (.65 + .5 * noise.noise(Vector((p.x * 3, seed, p.z * 3)))) + .05 * noise.noise(p * 5 + Vector((seed, 0, 0))) + .025 * noise.noise(p * 13)
            v.co *= push
        deep = [c * .72 for c in k.linear(colour)]
        k.paint(o, lambda p, n: k.mixed(deep, k.linear(colour), min(1, max(0, .75 + noise.noise(p / r * 6)))), .1)
        return k.moved(o, at)
    parts += [scoop(.0355, low, (0, .056, 0), 1), scoop(.0305, high, (.003, .1, .002), 2)]
    parts.append(k.paint(k.box(.0125, .062, .0035, 0xc48a48, (.022, .135, .016), (.25, .5, -.32), .0012, 1, 3), baked(0xd9a35c, 0xa9713a), .2))
    if name == 'icecreamMint':
        parts += [k.box(.005, .003, .004, 0x2a170e, (.003 + math.sin(a) * math.cos(b) * .0365, .056 + math.sin(b) * .0365, math.cos(a) * math.cos(b) * .0365), (a, b, a), .0008, 1) for a, b in ((i * 2.4, -.2 + i % 4 * .22) for i in range(12))]
    return held(parts, name, 2400, .03, 60)


def sandwich():
    """A short baguette of fried squid rings, half in its paper. It points away from the hand."""
    def loaf(y, high, colour):
        rows = []
        for i in range(15):
            t = i / 14
            z = -.115 + t * .2
            w = .031 * min(1, (math.sin(min(t, 1 - t) * math.pi) * 3.2 + .12)) ** .5
            rows.append([(math.cos(a) * w, y + math.sin(a) * high * (w / .031) * (1 if math.sin(a) > 0 else .35), z) for a in (j / 14 * math.tau for j in range(14))])
        o = k.net(rows, colour, around=True, caps=True)
        k.edited(o, lambda bm: k.bmesh.ops.recalc_face_normals(bm, faces=bm.faces))
        return k.roughened(o, .002, .02, y * 90)
    top = k.paint(loaf(.031, .02, BREAD), lambda p, n: k.linear(0xf0dcae) if n.y < -.3 else k.mixed(k.linear(0xd9a055), k.linear(0x96551f), min(1, max(0, .2 + .5 * n.y + (.5 if abs((p.z * 24 + p.x * 9) % 1 - .5) > .14 else -.5)))), .15)
    base = k.paint(k.moved(loaf(0, .016, BREAD), (0, .007, 0), (0, 0, math.pi)), lambda p, n: k.linear(0xf0dcae) if n.y > .3 else k.linear(0xc08440), .15)
    rings = [k.paint(k.ring(.0125 + .002 * (i % 3), .0042, 0xd9a040, ((-.017, .017, 0)[i % 3], .0195 + .002 * (i % 2), -.104 + i * .013), (.15 * (i % 3 - 1), 0, .3 * (i % 3 - 1)), 9, 5), baked(0xe8b75a, 0xb87a26, .2), .25) for i in range(13)]
    leaf = [[(s * (.03 + .006 * t + .003 * math.sin(i * 2.3 + s)), .013 + .003 * math.sin(i * 1.9 + t * 3), -.102 + i * .0105) for t in (0, 1)] for s in (-1, 1) for i in range(11)]
    salad = [k.net(leaf[:11], 0x7fae3f), k.net(leaf[11:], 0x7fae3f)]
    for o in salad:
        m = o.modifiers.new('thick', 'SOLIDIFY')
        m.thickness, m.offset = .0012, 0
        k.bpy.context.view_layer.objects.active = o
        k.bpy.ops.object.modifier_apply(modifier='thick')
        k.paint(o, 0x7fae3f, .4)
    rows = [[(math.cos(a) * .039 * f, .0185 + math.sin(a) * .034 * f, z) for a in (j / 20 * math.tau for j in range(20))] for z, f in ((-.004, 1.04), (.0, 1.0), (.04, .98), (.085, .99), (.098, .8), (.101, .03))]
    for i, p in enumerate(rows[0]):
        rows[0][i] = (p[0], p[1], p[2] + (.006 if i % 2 else -.004))
    paper = k.net(rows, 0xf1ede2, around=True)
    k.edited(paper, lambda bm: (k.bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .03], cuts=2, use_grid_fill=True), k.bmesh.ops.recalc_face_normals(bm, faces=bm.faces)))
    k.paint(k.roughened(paper, .0035, .014, 6), lambda p, n: k.linear(0x2f5d9a) if .018 < p.z < .03 or .062 < p.z < .068 else k.linear(0xf1ede2), .08)
    return held([top, base, *rings, *salad, paper], 'sandwich', 3200, .03, 50)


def crisps():
    """An open bag, blown up, with a crimped seam below and three crisps that look out."""
    rows, n = [], 28
    heights = sorted([-.0625 + i / 13 * .155 for i in range(14)] + [-.0205, -.02, .044, .0445])
    for i, y in enumerate(heights):
        t = (y + .0625) / .155
        fat = .019 * max(0, math.sin(min(1, t * 1.12) * math.pi * .94)) ** .6 + .0012 + (.013 * max(0, t - .72) / .28)
        ring = []
        for j in range(n):
            a = j / n * math.tau
            c, s = math.cos(a), math.sin(a)
            x = .0575 * (1 if c > 0 else -1) * abs(c) ** .45 * (1 - .05 * math.sin(t * math.pi))
            crease = .0022 * noise.noise(Vector((x * 60, y * 22, s * 2))) * (1 + 2 * abs(t - .5))
            ring.append((x, y + (.003 * math.sin(j * 2.1) if i == 17 else 0), (1 if s > 0 else -1) * abs(s) ** .8 * fat + crease))
        rows.append(ring)
    bag = k.net(rows, 0xd8a41e, around=True)
    k.edited(bag, lambda bm: k.bmesh.ops.recalc_face_normals(bm, faces=bm.faces))
    red, gold, foil, labels = k.linear(0xb3261e), k.linear(0xd8a41e), k.linear(0xc9ccd2), []
    k.paint(bag, lambda p, at: foil if p.y > .084 or p.y < -.056 else red if -.0202 < p.y < .0442 else gold, .08)
    for s in (-1, 1):
        disc = [[(math.cos(a) * r, .012 + math.sin(a) * r, 0) for a in (j / 24 * math.tau for j in range(24))] for r in (.0005, .014, .029)]
        skin = [(k.to_game(v.co), v.co) for v in bag.data.vertices if (k.to_game(v.co).z > 0) == (s > 0)]
        for ring in disc:
            for j, q in enumerate(ring):
                near = sorted(skin, key=lambda e: math.hypot(e[0].x - q[0], e[0].y - q[1]))[:3]
                ring[j] = (q[0], q[1], sum(e[0].z for e in near) / 3 + s * .0012)
        label = k.net(disc, 0xf3e7c6, around=True)
        labels.append(k.facing(label, (0, 0, s)))
    logo = [k.paint(k.ball(1, 0xefc763, (x, .012 + y, s * .0212), (.012, .009, .002), (0, 0, .5), 2), 0xe0a93a, .2) for s in (-1, 1) for x, y in ((-.006, .003), (.008, -.004))]
    chips = []
    for i, (x, y, z) in enumerate(((-.03, .101, .004), (.008, .11, -.004), (.034, .1, .003), (-.01, .097, .006))):
        o = k.rod(.0205, .0205, .0016, 0xefc763, 14)
        k.edited(o, lambda bm: k.bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=1, use_grid_fill=True))
        for v in o.data.vertices:
            v.co.z += (v.co.x ** 2 - v.co.y ** 2) * 14 + .001 * noise.noise(v.co * 200)
        k.moved(o, (x, y, z), (1.2 + i * .3, i, .3))
        chips.append(k.paint(o, baked(0xf2cf6c, 0xc98a2c, .2), .3))
    return held([bag, *labels, *logo, *chips], 'crisps', 1900, .03, 60)


def pizza():
    """A slice that points away and hangs a little at its tip."""
    def droop(z):
        t = (z + .165) / .225
        return .031 - .016 * max(0, 1 - t) ** 2.2
    rows, under, m, n = [], [], 20, 11
    for i in range(m):
        t = i / (m - 1)
        z = -.165 + t * .228
        w = .004 + .07 * t
        rows.append([((j / (n - 1) * 2 - 1) * w * (1 + .035 * math.sin(i * 1.7 + j)), droop(z) + .005 + .0025 * noise.noise(Vector((j * .8, 3, i * .7))) - (.003 if j in (0, n - 1) else 0), z) for j in range(n)])
        under.append([((j / (n - 1) * 2 - 1) * w, droop(z) - .002, z) for j in range(n)])
    cheese = k.net([a + b[::-1] for a, b in zip(rows, under)], 0xe5b04a, around=True, caps=True)
    k.edited(cheese, lambda bm: k.bmesh.ops.recalc_face_normals(bm, faces=bm.faces))
    k.paint(cheese, lambda p, at: k.linear(0xd9a45c) if at.y < .2 else k.mixed(k.linear(0xf2cf74), k.linear(0xc8501c), min(1, max(0, .32 + 1.1 * noise.noise(p * 46) + (.5 if abs(p.x) > .062 * (p.z + .17) / .225 else 0)))), .18)
    crust = k.tube([(-.073, .034, .06), (-.036, .037, .07), (0, .038, .073), (.036, .037, .07), (.073, .034, .06)], .0135, BREAD, 11, 5)
    k.paint(k.roughened(crust, .005, .013, 2), baked(0xdba75c, 0x8a4c1c, .15), .3)
    salami = []
    for x, z in ((-.022, -.018), (.026, .014), (.002, -.075), (-.034, .03)):
        o = k.rod(.0165, .0155, .0035, 0xa8301f, 16, (x, droop(z) + .009, z), (.05, 0, .04), .001)
        salami.append(k.paint(o, lambda p, at, x=x, z=z: k.linear(0x86200f) if math.hypot(p.x - x, p.z - z) > .0135 else k.linear(0xb8402a), .5))
    olives = [k.ring(.0045, .0022, 0x24221e, (x, droop(z) + .0095, z), (.1, 0, .1), 9, 5) for x, z in ((.012, -.036), (-.012, .042), (.036, .036))]
    basil = [k.paint(k.ball(1, 0x3f7a2c, (x, droop(z) + .011, z), (.0065, .0016, .012), (.2, a, .25), 2), 0x3f7a2c, .4) for x, z, a in ((.012, .036, .8), (-.006, -.046, 2.2))]
    paper = k.box(.12, .0012, .15, 0xf4f1e8, (0, .0205, -.004), bevel=.0004, segments=1, cuts=6)
    return held([cheese, crust, *salami, *olives, *basil, paper], 'pizza', 2300, .025, 50)


def churros():
    """Four in a paper cone, dusted with sugar."""
    rows = [[(math.cos(a) * r, y + (.006 * math.sin(a) if i == 10 else 0), math.sin(a) * r) for a in (j / 20 * math.tau for j in range(20))] for i, (y, r) in enumerate(((-.1, .002), (-.07, .0125), (.0055, .0319), (.006, .032), (.019, .0353), (.0195, .0354), (.024, .0365), (.0245, .0366), (.028, .0374), (.0285, .0375), (.05, .0425)))]
    paper = k.net(rows, 0xf2efe6, around=True)
    k.edited(paper, lambda bm: k.bmesh.ops.recalc_face_normals(bm, faces=bm.faces))
    m = paper.modifiers.new('thick', 'SOLIDIFY')
    m.thickness = .0015
    k.bpy.context.view_layer.objects.active = paper
    k.bpy.ops.object.modifier_apply(modifier='thick')
    k.paint(paper, lambda p, n: k.linear(0xb3261e) if .0057 < p.y < .0193 or .0243 < p.y < .0283 else k.linear(0xf2efe6), .06)
    sticks, grains = [], []
    for s, (x, z, h) in enumerate(((-.016, 0, .1), (.015, .01, .12), (.002, -.018, .135), (.008, .02, .09))):
        sticks.append(churro_stick([(x * .5, -.03, z * .5), (x, .05, z), (x * 1.5, h, z * 1.5)], .0098, 14, 4))
        grains += sugar([((x * (1 + .5 * t) + math.cos(a) * .0088, .05 + (h - .055) * t, z * (1 + .5 * t) + math.sin(a) * .0088), t) for t, a in ((i / 7, i * 2.4 + s) for i in range(7))], .0026)
    return held([paper, *sticks, *grains], 'churros', 2000, .025, 60)


out, = k.arguments()
k.empty_scene()
k.save([crumbs(), chips(), churro(), croissant(), seeds(), curry(), paella(), icecream('icecreamCherry', 0xc22d4e, 0xf2c5cc), icecream('icecreamCoffee', 0x9a6a3e, 0xeadcc0), icecream('icecreamMint', 0x8fcba6, 0x4a2c1c), sandwich(), crisps(), pizza(), churros()], out)
