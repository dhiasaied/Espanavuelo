import bpy
import numpy as np
import cabin_dash as dash
import cabin_seats as seats
import cabin_trim as trim
from badges import emblem
from cabin import mesh
from cabin_kit import Kit, box, even, oblong, oval, put, quads, slab, soften, tube
from body_skin import gradient, ss, unit
import performance_y_form as f


EYE = (-.37, 1.30, .16)
DASH_RISE = .104
HELM = dash.HELM + (0, DASH_RISE, 0)


def helm(k):
    n = 140
    angle = np.arange(n) * np.pi * 2 / n
    rad = np.c_[np.sin(angle), np.cos(angle), np.zeros(n)]
    path = .181 * rad
    path[:, 1] += .017 * ss(-.121, -.18, path[:, 1])
    grip = 1 + .176 * np.exp(-((np.cos(angle) - .22) / .252) ** 2)
    k.solid('leather', tube(path, oval(.0175, .015, 16, 2.24), up=rad, shut=True, size=grip), node='helm')
    for i in (17, 47, 93, 123):
        a = np.arange(20) * np.pi * .1
        p = path[i] + np.outer(.0153 * np.sin(a), rad[i]) + np.outer(.0179 * np.cos(a), [0, 0, 1])
        k.solid('gap', tube(p, oval(.00088, .00088, 5), shut=True, up=rad[i - 1] - rad[i + 1]), node='helm')
    pad = even(soften([(-.087, .035), (-.047, .057), (0, .063), (.047, .057), (.087, .035), (.042, -.061), (.026, -.077), (-.026, -.077), (-.042, -.061)], .027, 9), 72, True)[::-1]
    sections = [(1, -.036), (1, .003), (.99, .012), (.96, .017), (.92, .021), (.823, .026), (.644, .03), (.387, .033), (.206, .034)]
    body = np.concatenate([np.c_[pad * s, np.full(len(pad), z)] for s, z in sections] + [[[0, 0, .0343]]])
    faces = quads(len(sections), len(pad), False, True)
    last = len(body) - len(pad) - 1
    faces += [(last + i, last + (i + 1) % len(pad), len(body) - 1) for i in range(len(pad))]
    k.solid('leather', (body, faces), node='helm')
    v, _, triangles = emblem(.049, lambda x, y, h: np.c_[x, y + .009, .0349 + h - 1.7 * x * x - (y + .009) ** 2])
    k.add('chrome', v, triangles, node='helm')
    lower = soften([(-.057, -.046), (-.023, -.167), (.023, -.167), (.057, -.046)], .011, 5)
    k.solid('plastic_smooth', put(slab(lower, .028, .006, 3), (0, 0, -.024)), node='helm')
    k.solid('satin', put(slab(lower * (.958, .952), .003, .001, 1), (0, -.004, .003)), node='helm')
    k.solid('plastic_grain', put(slab(lower * (.826, .909), .004, .001, 1), (0, -.007, .005)), node='helm')
    wing = soften([(.043, -.04), (.117, -.032), (.167, -.022), (.18, .043), (.114, .031), (.042, .042)], .016, 6)
    k.solid('plastic_grain', put(slab(wing, .034, .009, 3), (0, 0, -.024)), twin=True, node='helm')
    k.solid('gap', put(slab(oblong(.028, .024, .011), .003, .001, 1), (.113, .006, .01)), twin=True, node='helm')
    for i in range(9):
        x = i * .002 - .008
        k.solid('plastic_smooth', put(box(.0022, .016, .004, .0009, 1), (.113 + x, .006, .018 - x * x * 59)), twin=True, node='helm')
    k.solid('satin', tube([[.069, -.035, .006], [.122, -.029, .006], [.174, -.018, .003]], oval(.0019, .0022, 8), (0, 0, 1)), twin=True, node='helm')


def dashboard(k):
    dash.board(k)
    k.m.pop(('body', 'screen'), None)
    dash.display(k)
    dash.column(k)
    dash.middle(k)
    dash.floor(k)
    k.solid('plastic_grain', put(box(.048, .307, .291, .021, 3), (.785, .789, -.739)), twin=True)
    k.solid('plastic_smooth', put(box(.008, .076, .149, .003, 1), (.81, .759, -.739)), twin=True)
    k.solid('rubber', put(box(.009, .029, .104, .004, 1), (.814, .763, -.739)), twin=True)
    k.solid('dash_hard', put(box(.242, .364, .123, .032, 3), (0, .427, .474)))
    k.solid('gap', put(box(.189, .058, .012, .012, 2), (0, .535, .534)))
    for y in (.52, .541):
        k.solid('plastic_smooth', put(box(.181, .006, .012, .002, 2), (0, y, .542)))
    for x in (.035, .075):
        k.solid('gap', put(box(.016, .008, .015, .003, 1), (x, .445, .537)), twin=True)


def front_seats(k):
    def cushion(x, z, y):
        return np.stack(np.broadcast_arrays(.37 + x, .5 + y, .10 + z), -1)
    def back(x, h, out):
        y = .5 + h * np.cos(.294) + out * np.sin(.294)
        z = .335 + h * np.sin(.294) - out * np.cos(.294)
        return np.stack(np.broadcast_arrays(.37 + x, y, z), -1)
    seat = [(0, -.006, 0), (.07, -.002, 0), (.112, .002, 0), (.146, .005, 0), (.161, .009, 0), (.19, .035, 1), (.216, .043, 1), (.247, .039, 1), (.263, .013, 1), (.265, -.06, 1), (.249, -.145, 1)]
    seats.body(k, [(-.307, -.127, .919, 0), (-.329, -.054, .95, .09), (-.321, .001, .962, .19), (-.292, .021, .987, .37), (-.2, .024, 1, .92), (-.106, .012, 1, .98), (.029, -.005, 1, 1), (.22, -.016, .93, .86)], seat, cushion, (45, 37), 4.12, first=.227, flute=.25, twin=True)
    side = [(0, .003, 0), (.063, .004, 0), (.102, .0, 0), (.136, -.004, 0), (.149, .002, 0), (.172, .032, 1), (.199, .064, 1), (.224, .071, 1), (.248, .05, 1), (.259, .008, 1), (.253, -.059, 1), (.229, -.09, 1)]
    profile = [(-.052, -.006, .928, .48), (.034, .01, .969, .7), (.142, .023, .997, 1.01), (.264, .013, 1, 1), (.385, .012, .96, .59), (.481, .019, .922, .28), (.556, .012, .866, .132), (.596, -.013, .791, .05), (.612, -.053, .728, 0), (.606, -.076, .715, 0)]
    face = seats.body(k, profile, side, back, (46, 58), 4.26, insert_stop=.458, first=.321, flute=.56, twin=True, hood=True)
    t = np.linspace(0, 1, 19)[None, :, None]
    shell = (1 - t) * face[:, :1] + t * face[:, -1:]
    shell += (1 - (2 * t - 1) ** 4) * np.array([0, -.008, .029])
    shell[-1] = even(face[-1], 19)
    k.sheet('plastic_grain', shell, to=(.37, .82, 2.4), twin=True, tol=.0012)
    u = np.linspace(-1, 1, 27)
    pocket = np.stack([back(.176 * u, (.253 + .012 * u ** 2) * q, -.093 - .041 * q * (1 - u ** 4)) for q in (0, .35, .9, 1)])
    k.sheet('leather', pocket, to=(.37, .7, 2.3), twin=True)
    k.solid('leather', tube(pocket[-1], oval(.006, .004, 8), up=(0, 0, 1)), twin=True)
    seats.pillow(k, back(.0, .697, .009), .261, .206, .114, .178, True)
    k.solid('plastic_grain', put(box(.51, .142, .509, .039, 2), (.37, .373, .074)), twin=True)
    k.solid('satin', put(box(.017, .015, .096, .006, 2), (.627, .423, -.009)), twin=True)
    for x in (.184, .556):
        k.solid('steel', put(box(.035, .031, .646, .006, 1), (x, .235, .089)), twin=True)


def seating(k):
    front_seats(k)
    seats.rear(k)
    seats.pillow(k, [0, 1.008, 1.465], .231, .119, .105, .29, False)
    k.solid('plastic_grain', put(box(.47, .12, .485, .021, 2), (.37, .249, .082)), twin=True)
    k.solid('carpet', put(box(1.34, .135, .532, .032, 2), (0, .298, .985)))
    for x in (.124, .533):
        k.solid('gap', tube([[x, .499, 1.175], [x, .695, 1.245], [x, .922, 1.35]], oval(.002, .003, 5), up=(1, 0, 0)), twin=True)


def headliner(k):
    trim.mirror(k)
    k.solid('plastic_smooth', tube([(.0, 1.224, -.371), (.0, 1.257, -.395), (.0, 1.29, -.431), (.0, 1.33, -.44)], oval(.009, .011, 14), (1, 0, 0)))
    trim.visors(k)
    trim.console_above(k)
    x = np.linspace(-.639, .639, 36)
    k.solid('headliner', tube(np.c_[x, 1.349 - .04 * x ** 2, -.22 + .143 * x ** 2], oblong(.123, .039, .015), (0, 1, 0)))
    k.solid('headliner', tube(np.c_[x, 1.358 - .047 * x ** 2, 1.135 - .079 * x ** 2], oblong(.084, .041, .017), (0, 1, 0)))
    for y, z, x in ((1.24, .33, .71), (1.13, 1.34, .769)):
        k.solid('plastic_grain', put(box(.043, .091, .062, .015), (x + .016, y, z)), twin=True)
        k.solid('fabric', tube([[x, y, z], [x, y - .127, z - .039], [.725, .643, z - .069], [.712, .308 if z < 1 else .518, z - .051]], oblong(.048, .003, .001), (1, 0, 0)), twin=True)
    k.solid('leather', put(box(.037, .103, .049, .008), (.138, .524, .218), (.21, 0, 0)), twin=True)
    k.solid('caliper_red', put(box(.026, .007, .029, .002), (.138, .574, .228), (.21, 0, 0)), twin=True)


def cabin_sides(k):
    x = np.linspace(-.836, .836, 29)
    k.sheet('carpet', np.stack([np.c_[x, np.full(len(x), y), np.full(len(x), z)] for y, z in ((.893, 1.265), (1.011, 1.353), (1.018, 1.664), (1.044, 2.128))]), to=(0, 3., 1.61))
    k.solid('plastic_grain', put(box(1.622, .137, .183, .041, 2), (0, 1.06, 2.114)))
    k.solid('carpet', put(box(.148, .32, .72, .038, 2), (.768, .909, 1.539)), twin=True)
    k.solid('dash_hard', put(box(.138, .562, .216, .043), (.743, .667, -.994)), twin=True)
    k.solid('carpet', put(box(.113, .053, 1.922, .014), (.777, .331, -.031)), twin=True)
    k.solid('carpet', put(box(1.502, .083, 2.052, .017), (0, .297, .111)))
    k.solid('satin', put(box(.043, .005, .492, .002), (.808, .359, -.33)), twin=True)
    k.solid('satin', put(box(.043, .005, .312, .002), (.808, .359, .609)), twin=True)


def far(k):
    def cushion(size, at, tilt=.0, twin=False):
        k.solid('plastic_grain', put(box(*size, min(size) * .405, 1), at, (tilt, 0, 0)), twin=twin, node='cabin_far')
    cushion((.511, .195, .521), (.37, .573, .041), twin=True)
    cushion((.489, .657, .176), (.37, .941, .353), .3, True)
    cushion((.253, .166, .125), (.37, 1.321, .465), .2, True)
    cushion((1.333, .246, .516), (0, .476, .923))
    cushion((1.334, .533, .123), (0, .853, 1.268), .41)
    for x in (-.341, 0., .341):
        cushion((.24, .145, .103), (x, 1.169, 1.414), .3)
    cushion((1.56, .215, .436), (0, .945, -.786))
    cushion((.347, .2, .022), (0, 1.023, -.548), -.16)
    cushion((1.6, .067, 2.27), (0, .33, .131))
    cushion((1.48, .091, .646), (0, .958, 1.664))
    a = np.arange(28) * 2 * np.pi / 28
    k.solid('plastic_grain', put(tube(np.c_[np.sin(a) * .184, np.cos(a) * .184, a * 0], oval(.015, .015, 6), up=(0, 0, 1), shut=True), HELM, (dash.TILT, 0, 0)), node='cabin_far')


def fit(v, part):
    x, y, z = v.T
    if part is dashboard:
        y += DASH_RISE - .036 * ss(.48, .261, y)
        x *= 1 - .093 * ss(.623, .879, np.abs(x))
    if part is seating:
        y += .143
        z -= .067
    if part is headliner:
        y += .147
        x *= 1 - .051 * ss(.543, .704, np.abs(x))
    for z0, r, _, a in f.AXLES:
        near = np.hypot(z - z0, y - r) - a
        encroach = ss(.085, .01, near) * ss(.472, .613, np.abs(x))
        x -= np.sign(x) * np.maximum(.0, np.abs(x) - .491) * encroach
    for _ in range(3):
        d = f.body(v)
        outside = d > -.012
        if not outside.any():
            break
        v[outside] -= (d[outside] + .013)[:, None] * unit(gradient(f.body, v[outside]))
    return v


def cabin(folder):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats, nodes = {}, {}
    for name in ('body', 'helm', 'cabin_far'):
        obj = bpy.data.objects.new(name, None)
        bpy.context.collection.objects.link(obj)
        nodes[name] = obj
    nodes['helm'].location = HELM[0], -HELM[2], HELM[1]
    nodes['helm'].rotation_euler.x = dash.TILT
    for part in (dashboard, seating, helm, headliner, cabin_sides, far):
        kit = Kit()
        part(kit)
        for (node, mat), q in kit.m.items():
            v = np.concatenate(q['v'])
            if node == 'body':
                fit(v, part)
            if part is dashboard and mat == 'carbon':
                mat = 'wood'
            if mat not in mats:
                mats[mat] = bpy.data.materials.new(mat)
            uv = np.concatenate(q['uv']) if mat in ('screen', 'mirror_glass_in') else None
            obj = mesh(part.__name__ + '_' + mat, v, q['f'], uv)
            obj.data.materials.append(mats[mat])
            obj.parent = nodes[node]
    bpy.context.view_layer.update()
    print('cabin.glb', sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == 'MESH'), 'triangles')
    bpy.ops.export_scene.gltf(filepath=str(folder / 'cabin.glb'), export_format='GLB', export_yup=True, export_animations=False, export_skins=False, export_morph=False)
