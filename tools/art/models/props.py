"""What the rider wins and the thieves carry: the barretina, a handbag and a phone.
blender -b --factory-startup --python-exit-code 1 -P tools/art/models/props.py -- props.glb"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as k
from mathutils import Vector, noise

LEATHER, DARK, BRASS, THREAD = 0x9a4a2c, 0x5a2a18, 0xc9a24a, 0xc98a5c


def barretina():
    """A soft bag of red wool that goes up, tips over and hangs down in front, in a black ribbed band. The origin is the middle of the band."""
    way = k.smooth_path([(0, 0, 0), (0, .055, .004), (0, .1, -.012), (0, .118, -.062), (0, .088, -.118), (0, .04, -.142)], 7)
    red, deep, rows, n = k.linear(0xb3121d), k.linear(0x7d0a14), [], 30
    for i, c in enumerate(way):
        u = i / (len(way) - 1)
        wide = .1 + .006 * math.sin(u / .4 * math.pi) if u < .4 else .1 * max(0, math.cos((u - .4) / .6 * 1.5)) ** .75 + .004
        along = (way[min(i + 1, len(way) - 1)] - way[max(i - 1, 0)]).normalized()
        out = Vector((1, 0, 0)).cross(along)
        row = []
        for j in range(n):
            a = j / n * math.tau
            inside = max(0, -math.sin(a)) if u < .8 else 0
            fold = 1 + .025 * math.sin(a * 5 + u * 9) * u - .055 * inside * math.exp(-((u - .5) / .16) ** 2) * (.5 + .5 * math.sin(u * 75)) + .018 * noise.noise(Vector((math.cos(a) * 1.6, math.sin(a) * 1.6, u * 5)))
            row.append(c + Vector((math.cos(a) * wide * .95 * fold, 0, 0)) + out * math.sin(a) * wide * (1.17 - .3 * u) * fold)
        rows.append(row)
    bag = k.net(rows, 0xb3121d, around=True, surface='wool')
    if k.to_game(bag.data.polygons[len(bag.data.polygons) // 4].normal).dot(k.to_game(bag.data.polygons[len(bag.data.polygons) // 4].center) - Vector((0, .05, 0))) < 0:
        bag.data.flip_normals()
    k.paint(bag, lambda p, at: k.mixed(deep, red, min(1, .62 + .38 * at.y + 5 * max(0, p.y - .03))), .1)
    ribs, rib_rows = 36, []
    for i in range(ribs * 2 + 1):
        a = i / (ribs * 2) * math.tau
        thick = .0165 if i % 2 else .0145
        rib_rows.append([((.1 + thick * math.cos(b)) * math.cos(a) * .95, thick * math.sin(b) * 1.5, (.1 + thick * math.cos(b)) * math.sin(a) * 1.17) for b in (j / 6 * math.tau for j in range(6))])
    band = k.net(rib_rows, 0x17171a, around=True, surface='wool')
    k.edited(band, lambda bm: (k.bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6), k.bmesh.ops.recalc_face_normals(bm, faces=bm.faces)))
    k.paint(band, 0x1c1c20, .12)
    return k.finished(k.shaded(k.joined([bag, band], 'barretina'), .05, .55), 60)


def bag():
    """A leather handbag, clasp to +z, with its strap up to .33 m."""
    parts = [k.paint(k.roughened(k.box(.27, .19, .088, LEATHER, bevel=.022, segments=3, cuts=5), .0025, .05), LEATHER, .16)]
    flap = [[(x, y, z) for x in [(j / 12 - .5) * .276 for j in range(13)]] for y, z in ((.088, -.036), (.0985, -.022), (.1005, 0), (.0985, .026), (.088, .0445), (.06, .0482), (.03, .0486))]
    low = [(x, -.012 - .03 * math.cos(x / .276 * math.pi) ** .6, .0482) for x in [(j / 12 - .5) * .275 for j in range(13)]]
    skin = k.net([*flap, low], DARK)
    k.facing(skin, (0, 1, .5))
    thick = skin.modifiers.new('thick', 'SOLIDIFY')
    thick.thickness, thick.offset = .004, 1
    k.bpy.context.view_layer.objects.active = skin
    k.bpy.ops.object.modifier_apply(modifier='thick')
    parts.append(k.paint(skin, DARK, .16))
    hem = [(x * .95, y + .007, z + .0045) for x, y, z in low]
    for a, b in zip(hem, hem[1:]):
        for t in (.15, .65):
            p, q = Vector(a).lerp(Vector(b), t), Vector(a).lerp(Vector(b), t + .32)
            parts.append(k.box((q - p).length, .0016, .0012, THREAD, (p + q) / 2, (0, 0, math.atan2(q.y - p.y, q.x - p.x))))
    parts.append(k.box(.036, .03, .007, BRASS, (0, -.022, .0545), bevel=.0025))
    parts.append(k.box(.006, .02, .008, 0xe6c778, (0, -.022, .06), bevel=.002, segments=1))
    for side in (-1, 1):
        parts.append(k.ring(.011, .0022, BRASS, (side * .131, .086, 0), (math.pi / 2, 0, 0), 14, 6))
        parts.append(k.box(.012, .03, .03, DARK, (side * .134, .066, 0), bevel=.003, segments=1))
        parts.append(k.box(.0165, .02, .018, BRASS, (side * .112, .2, .006), (0, 0, side * -.12), .003, 1))
    parts.append(k.tube([(-.131, .092, 0), (-.112, .25, .01), (0, .33, .02), (.112, .25, .01), (.131, .092, 0)], .011, DARK, 8, 7, flat=.3))
    return k.finished(k.shaded(k.joined(parts, 'bag'), .05, .65), 40)


def phone():
    """A phone, its lit screen to +z: a picture, the clock and a row of signs."""
    black, w, h = 0x17181b, .074, .152
    parts = [k.box(w, h, .0088, black, bevel=.0032, segments=3)]
    top, low, sun = k.linear(0x3f74c8), k.linear(0xf2b48a), k.linear(0xffe9c4)
    rows = [[(x, y, .0046) for x in [(j / 14 - .5) * (w - .007) for j in range(15)]] for y in [(i / 28 - .5) * (h - .007) for i in range(29)]]
    screen = k.net(rows, 0xffffff)
    k.facing(screen, (0, 0, 1))
    parts.append(k.paint(screen, lambda p, at: k.mixed(k.mixed(low, top, min(1, max(0, p.y / h + .5))), sun, max(0, 1 - math.hypot(p.x - .012, p.y + .012) / .022))))
    parts.append(k.box(.016, .004, .0004, black, (0, h / 2 - .009, .0049), bevel=.0001, segments=1))
    for i, x in enumerate((-.017, -.0085, .0045, .013)):
        parts.append(k.box(.006, .0115, .0003, 0xffffff, (x, .042, .0049)))
    for i in range(4):
        parts.append(k.box(.0115, .0115, .0004, (0x35c46a, 0xffffff, 0xf0493e, 0x2f8df0)[i], (-.0235 + i * .0157, -.0625, .0049), bevel=.0001, segments=1))
    parts.append(k.box(.03, .032, .0024, 0x2c2e33, (-.0185, .055, -.0052), bevel=.001))
    for x, y in ((-.026, .0625), (-.026, .0475), (-.0112, .055)):
        parts.append(k.rod(.0056, .0056, .0014, 0x08090b, 14, (x, y, -.0068), (math.pi / 2, 0, 0), .0004))
        parts.append(k.rod(.0026, .0026, .0016, 0x33415e, 10, (x, y, -.0069), (math.pi / 2, 0, 0)))
    parts.append(k.box(.0012, .014, .003, 0x3a3c42, (w / 2 + .0002, .03, 0), bevel=.0005, segments=1))
    return k.finished(k.shaded(k.joined(parts, 'phone'), .01, .4), 40)


out, = k.arguments()
k.empty_scene()
k.save([barretina(), bag(), phone()], out)
