import numpy as np
import bpy
import cabin
import cabin_dash
import cabin_seats
import plaid_s_form as form
from badges import WORD, letters
from cabin_kit import Kit, box, lathe, oblong, oval, put, slab, soften, stitches, through, tube
from cabin_trim import icon
from plaid_s_trim import hit


EYE = (-.401, 1.158, .205)
HELM = (-.401, .87, -.365)
TILT = -.35
DISPLAY = (.019, .871, -.562)


def curve(points, count=35):
    return through(points, np.linspace(0, len(points) - 1, count))


def panel(k, mat, at, size, rot=(0, 0, 0), uv=(0, 0, 1024, 580)):
    w, h = size
    q = oblong(w, h, min(.006, h * .133), 5)
    vertices = np.vstack([q, [0, 0]])
    faces = [(j, (j + 1) % len(q), len(q)) for j in range(len(q))]
    vertices3, faces = put((np.c_[vertices, np.zeros(len(vertices))], faces), at, rot)
    p = vertices / (w, h) + .5
    if mat == 'screen':
        x, y, width, height = uv
        p[:, 0] = (x + p[:, 0] * width) / 1024
        p[:, 1] = 1 - (y + (1 - p[:, 1]) * height) / 768
    k.add(mat, vertices3, faces, uv=p)


def tablet(k, at, size, tilt, uv=(0, 0, 1024, 580)):
    w, h = size
    rot = (tilt, 0, 0)
    for mat, rim, z, depth in [('satin', .017, -.016, .012), ('frit', .015, -.008, .0076)]:
        plate = slab(oblong(w + rim, h + rim, .011), depth, .0024)
        k.solid(mat, put(put(plate, (0, 0, z)), at, rot))
    panel(k, 'screen', at, size, rot, uv)


def board(k):
    x = np.linspace(-.787, .787, 121)
    edge = (x / .8) ** 2
    cowl = -.669 + .062 * edge
    rise = .093 * form.ss(.257, .124, np.abs(x - HELM[0]))
    crown = .927 - .028 * edge
    def ribbon(mat, stations, target):
        rows = [np.stack(np.broadcast_arrays(x, y, z), 1) for y, z in stations]
        sheet = curve(rows, 5 * len(rows))
        k.sheet(mat, sheet, to=target)
        return sheet
    pad = ribbon('dash_soft', [(.926 - .054 * edge, -1.207 + .199 * edge), (.952 - .04 * edge, -1.065 + .18 * edge), (crown + .005 + .62 * rise, cowl - .217), (crown + rise, cowl - .053), (crown - .006 + rise, cowl - .008), (crown - .012 + rise, cowl), (crown - .021 + rise, cowl - .004), (crown - .023 + rise, cowl - .015)], (0, 1.5, 0))
    for row in (17, 18):
        k.add('fabric', *stitches(pad[row] + [0, .0011, 0], (0, 1, .2)))
    ribbon('gap', [(crown - .023 + rise, cowl - .014), (crown - .028 + rise, cowl - .04), (.841, cowl - .076), (.831, cowl)], (0, 1, .2))
    ribbon('carbon', [(.853 - .015 * edge, cowl - .077), (.839 - .015 * edge, cowl - .032), (.835 - .015 * edge, cowl), (.811 - .015 * edge, cowl + .006)], (0, 1.5, .2))
    for y, z, mat, r in [(.887, -.043, 'plastic_grain', .004), (.818, .008, 'satin', .0048), (.809, .009, 'chrome', .0013)]:
        k.solid(mat, tube(np.c_[x, y - .015 * edge, cowl + z], oval(r, r, 8)))
    ribbon('dash_hard', [(.816 - .015 * edge, cowl), (.796, cowl + .005), (.708, cowl + .011), (.671, cowl - .004), (.65, cowl - .057), (.63, cowl - .22), (.532, -1.031 + edge * .066)], (0, .756, 0))
    k.solid('gap', put(box(1.54, .33, .13, .025), (0, .695, -.903)))
    k.solid('dash_soft', put(box(.214, .18, .119, .018), (0, .817, -.635)))
    tablet(k, DISPLAY, (.376, .225), -.144)
    center = (HELM[0], .92, -.654)
    k.solid('plastic_smooth', put(slab(oblong(.357, .143, .024), .041, .005), (center[0], center[1] - .006, -.697), (-.143, 0, 0)))
    panel(k, 'screen', center, (.329, .114), (-.143, 0, 0), (0, 0, 1024, 360))
    k.solid('leather', put(box(.159, .104, .241, .045, 3), (HELM[0], .815, -.567), (TILT, 0, 0)))
    k.solid('plastic_grain', put(lathe([(.052, -.095), (.055, -.08), (.049, .072), (.042, .092), (0, .092)], 40), (HELM[0], .835, -.458), (np.pi / 2 + TILT, 0, 0)))
    x = np.linspace(.212, .783, 24)
    k.solid('gap', tube(np.c_[x, np.full_like(x, .719), -.658 + .062 * (x / .8) ** 2], oval(.0018, n=6)))


def yoke(k):
    def add(mat, geo):
        k.solid(mat, geo, node='helm')
    path = curve([(-.171, .084, -.001), (-.185, .046, .003), (-.191, -.008, .008), (-.177, -.063, .011), (-.14, -.086, .011), (-.064, -.091, .009), (0, -.093, .009), (.064, -.091, .009), (.14, -.086, .011), (.177, -.063, .011), (.191, -.008, .008), (.185, .046, .003), (.171, .084, -.001)], 134)
    size = 1.0 + .22 * form.ss(.134, .181, np.abs(path[:, 0]))
    size *= 1 - .25 * form.ss(.075, .085, path[:, 1])
    add('leather', tube(path, oval(.0165, .0185, 18, 2.45), up=(0, 0, 1), size=size))
    k.add('fabric', *stitches(path[3:-3] + [0, 0, .0172] * size[3:-3, None], (0, 0, 1)), node='helm')
    web = [(-.041, .073), (.041, .073), (.117, .067), (.178, .052), (.185, .016), (.114, .012), (.087, .006), (.036, -.089), (-.036, -.089), (-.087, .006), (-.114, .012), (-.185, .016), (-.178, .052), (-.117, .067)]
    add('plastic_grain', put(slab(soften(web, .014), .039, .009, 4), (0, 0, -.031)))
    spoke = curve([(-.17, .018, .013), (-.098, .014, .014), (-.072, .011, .014), (-.038, -.075, .015), (0, -.082, .015), (.038, -.075, .015), (.072, .011, .014), (.098, .014, .014), (.17, .018, .013)], 96)
    add('satin', tube(spoke, oval(.002, .003, 8), up=(0, 0, 1)))
    pad = soften([(-.04, -.042), (.04, -.042), (.074, .063), (.064, .076), (-.064, .076), (-.074, .063)], .018)
    add('leather', put(slab(pad, .043, .014, 5), (0, 0, -.014)))
    v, _, t = letters(WORD, .0057, .015, lambda x, y: np.c_[x, y + .031, np.full_like(y, .0297)])
    k.add('satin', v, t, node='helm')
    for side in (-1, 1):
        rocker = np.array([(.069, .017), (.167, .019), (.162, .045), (.144, .065), (.074, .071)]) * (side, 1)
        add('plastic_smooth', put(slab(soften(rocker, .008), .014, .004, 3), (0, 0, .0005)))
        for i, x, y in [(10 if side < 0 else 8, .14, .035), (11 if side < 0 else 9, .133, .052), (4 if side > 0 else 12, .087, .052)]:
            icon(k, i, (side * x, y, .0153), (0, 0, 0), .011, 'helm')
        at = (side * .11, .044, .014)
        add('gap', put(lathe([(0, -.008), (.011, -.008), (.011, .008), (0, .008)], 24), at))
        for a in np.linspace(-1.17, 1.17, 13):
            add('alloy_dark', put(box(.00095, .014, .001, n=0), at + np.array([.011 * np.sin(a), 0, .011 * np.cos(a)]), (0, a, 0)))


def console(k):
    z = np.linspace(-.767, .466, 67)
    top = .548 + .05 * form.ss(-.235, -.589, z)
    x = .124 + .016 * form.ss(.021, -.605, z)
    shell = np.stack([np.stack(np.broadcast_arrays(x * scale, y, z), 1) for scale, y in [(1, .262), (1.016, .34), (1.01, top - .095), (1, top - .03), (.95, top - .006), (.864, top), (.797, top)]])
    k.sheet('leather', shell, to=(.5, .68, 0), twin=True)
    k.solid('satin', tube(shell[-2], oval(.003, .003, 9)), twin=True)
    k.solid('plastic_grain', put(box(.209, .225, 1.142, .032), (0, .374, -.133)))
    k.solid('carbon', put(box(.215, .026, .287, .011), (0, .547, -.346), (.139, 0, 0)))
    k.solid('satin', put(box(.172, .009, .008, .003), (0, .55, -.232)))
    for z in (-.166, -.068):
        circle = oval(.0395, .0395, 52) + [0, z]
        cabin_dash.well(k, z - .049, z + .049, circle, .105, .549, .056)
    mat = (.0, .598, -.498)
    charging = (-1.023, 0, 0)
    k.solid('plastic_smooth', put(slab(oblong(.255, .198, .021), .024, .012), mat, charging))
    for side in (-1, 1):
        k.solid('fabric', put(put(slab(oblong(.112, .176, .01), .002, .0008), (side * .058, 0, .024)), mat, charging))
    k.solid('leather', put(box(.233, .09, .48, .043, 4), (0, .571, .218)))
    k.solid('plastic_grain', put(box(.241, .22, .051, .022), (0, .424, .446), (-.27, 0, 0)))
    tablet(k, (0, .45, .491), (.194, .113), -.31, (302, 0, 722, 448))
    for y in (.337, .348, .359):
        k.solid('alloy_dark', put(box(.182, .007, .01, .003), (0, y, .487)))


def seats(k):
    for fn, dx, dy, dz in [(cabin_seats.front, 1.084, .987, -.082), (cabin_seats.rear, 1.03, .971, -.047)]:
        seats = Kit()
        fn(seats)
        for (node, mat), part in seats.m.items():
            v = np.concatenate(part['v']) * (dx, dy, 1) + (0, 0, dz)
            if fn == cabin_seats.front:
                x, y, z = v.T
                bolster = form.ss(.118, .225, np.abs(np.abs(x) - .401)) * form.ss(.55, .77, y) * form.ss(1.096, .924, y)
                z -= .036 * bolster
            k.add(mat, v, part['f'], node)
    k.solid('leather', put(box(.205, .139, .094, .039, 3), (0, 1.014, 1.425), (.3, 0, 0)))
    for s in (-1, 1):
        for y, z, x in [(.47, .114, .143), (.481, 1.061, .197)]:
            k.solid('plastic_smooth', put(box(.037, .067, .055, .008), (s * x, y, z)))
            k.solid('caliper_red', put(box(.029, .006, .023, .003), (s * x, y + .034, z - .006)))
        k.solid('fabric', tube(curve([(s * .628, .448, 1.088), (s * .631, .766, 1.189), (s * .601, .966, 1.319), (s * .611, 1.007, 1.466)]), oval(.023, .0025, 8, 4), up=(0, 0, 1)))
        k.solid('plastic_smooth', put(box(.026, .329, .068, .011), (s * .612, .446, 1.158), (.19, 0, 0)))


def frame(k, skin):
    lower = lambda p: .911 - p[:, 1] + .076 * form.ss(.21, 1.22, p[:, 2])
    ends = lambda p: np.abs(p[:, 2] - .478) - 1.442
    lining = skin.part(form.cut(form.no(form.roofline), form.no(form.DLO), form.no(form.DOORS['f']), form.no(form.DOORS['r']), lower, ends), w=-.003, fit=.0011)
    v, _, t = lining.sheet(-.035, True)
    k.add('dash_soft', v, t, twin=True)
    a, b = lining.edge.T
    count = len(v)
    k.add('rubber', np.vstack([v, lining.V - lining.N * .002]), np.vstack([np.c_[a, b, a + count], np.c_[b, b + count, a + count]]), twin=True)
    for z, w in [(-.215, .066), (.987, .075)]:
        x = np.linspace(-.625, .625, 42)
        path = hit(np.c_[x, np.zeros_like(x), z + x * x * (.19 if z < 0 else -.063)], [0, 1, 0], 1, 1.58)
        k.solid('dash_soft', tube(path - [0, .023, 0], oval(w * .5, .024, 10, 3.2)))
    pillar = curve([(.763, .263, .212), (.766, .456, .212), (.749, .86, .221), (.748, .975, .226), (.696, 1.164, .273), (.60, 1.334, .316)])
    k.solid('plastic_grain', tube(pillar, oval(.061, .041, 16, 3.1), up=(1, 0, 0), size=np.interp(pillar[:, 1], [.25, .6, 1, 1.3], [1.32, 1, .87, .78])), twin=True)
    k.solid('plastic_smooth', tube(pillar + [.036, 0, 0], oval(.053, .02, 12, 3.6), up=(1, 0, 0)), twin=True)
    for sign in (-1, 1):
        k.solid('rubber', tube(pillar + [.028, 0, sign * .052], oval(.007, .01, 8), up=(1, 0, 0)), twin=True)
    k.solid('fabric', tube(curve([(.71, .316, .195), (.709, .639, .187), (.686, 1.1, .221), (.66, 1.173, .26)]), oval(.022, .003, 8, 4), up=(1, 0, 0)), twin=True)
    k.solid('plastic_smooth', put(box(.032, .077, .081, .012), (.664, 1.129, .235), (.153, 0, .38)), twin=True)
    k.solid('satin', put(box(.039, .011, .058, .004), (.65, 1.126, .235)), twin=True)
    k.solid('plastic_grain', put(box(.135, .089, 1.848, .024), (.769, .247, -.023)), twin=True)
    for z, length in [(-.317, .847), (.51, .444)]:
        k.solid('alloy_dark', put(box(.044, .006, length, .003), (.806, .293, z)), twin=True)
        v, _, t = letters(WORD, .01, .033, lambda x, y: np.c_[x, y, np.zeros_like(y)])
        k.add('satin', v[:, [1, 2, 0]] + [.809, .2966, z], t, twin=True)
    k.solid('carpet', put(box(.109, .56, .202, .031), (.769, .533, -.922)), twin=True)
    k.solid('dash_soft', put(box(.105, .421, .58, .048), (.733, .77, 1.445), (-.362, 0, 0)), twin=True)
    k.solid('carpet', put(box(1.55, .087, .76, .036), (0, .917, 1.785)))
    k.solid('fabric', put(slab(oblong(.281, .141, .035), .006), (.413, .959, 1.716), (-np.pi / 2, 0, 0)), twin=True)
    for s in (-1, 1):
        k.solid('dash_soft', put(box(.365, .026, .132, .012), (.341 * s, 1.298, -.202), (.212, 0, -.091 * s)))
        k.solid('plastic_smooth', put(box(.176, .008, .084, .004), (.354 * s, 1.284, -.205), (.212, 0, -.091 * s)))
    k.solid('plastic_grain', put(box(.201, .057, .224, .024), (0, 1.307, -.284), (.24, 0, 0)))
    k.solid('frit', tube(np.array([[0, 1.318, -.349], [0, 1.259, -.426], [0, 1.225, -.412]]), oval(.023, .022), up=(1, 0, 0)))
    k.solid('plastic_smooth', put(slab(oblong(.244, .077, .021), .032, .009), (0, 1.206, -.442), (-.042, -.176, 0)))
    panel(k, 'mirror_glass_in', (-.006, 1.2075, -.409), (.232, .066), (-.042, -.176, 0))


def build(skin, dest):
    k = Kit()
    cabin_dash.floor(k)
    frame(k, skin)
    seats(k)
    console(k)
    board(k)
    yoke(k)
    cabin.far(k)
    bpy.ops.object.select_all(action='DESELECT')
    nodes = {}
    for key, name, at, tilt in [('body', 'cabin', (0, 0, 0), 0), ('helm', 'helm', HELM, TILT), ('cabin_far', 'cabin_far', (0, 0, 0), 0)]:
        node = nodes[key] = bpy.data.objects.new(name, None)
        bpy.context.collection.objects.link(node)
        node.location, node.rotation_euler = (at[0], -at[2], at[1]), (tilt, 0, 0)
        node.select_set(True)
    for (node, mat), part in k.m.items():
        v = np.concatenate(part['v'])
        if node == 'helm':
            v[:, 0] *= .912
        if node == 'body':
            near = form.surface(v) > -.003
            if near.any():
                sign = np.where(v[near, 0] < 0, -1, 1)
                p = v[near]
                p[:, 0] *= sign
                p = skin.on(p)
                p -= .004 * skin.normal(p)
                p[:, 0] *= sign
                v[near] = p
        uv = np.concatenate(part['uv']) if mat in ('screen', 'mirror_glass_in') else None
        o = cabin.mesh('interior_' + node + '_' + mat, v, part['f'], uv)
        o.data.materials.append(bpy.data.materials.get(mat) or bpy.data.materials.new(mat))
        o.parent = nodes[node]
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(dest), export_format='GLB', use_selection=True, export_animations=False, export_yup=True, export_materials='EXPORT')
    for child in list(nodes['cabin_far'].children) + [nodes['cabin_far']]:
        bpy.data.objects.remove(child, do_unlink=True)
    nodes['body'].parent = bpy.data.objects['body']
    nodes['helm'].parent = nodes['body']
