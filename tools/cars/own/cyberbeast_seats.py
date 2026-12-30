import numpy as np
from cabin_kit import oblong
from cyberbeast_mesh import HELM, TILT, X, Y, Z, block, cord, loft, move, rail, stud
from cyberbeast_cabin import DISPLAY


def seat(car, x, rear, centre=False):
    add = car.fixed if centre else car.pair
    width = .358 if centre else .538 if rear else .542
    z = .698 if rear else -.407
    base = .665 if rear else .682
    h = .562 if rear else .638
    depth = .489 if rear else .541
    lean = .21 if rear else .317
    def thigh(t, u):
        side = 0 if centre else max(0, 1 - abs(abs(u) - .81) / .31)
        high = .039 * t - .028 * np.sin(t * np.pi) + (.034 if rear else .054) * side
        return np.array([x + u * width / 2 * (.938 + .054 * t), base + high, z - depth * t])
    cushion = []
    for t, lift, scale in [(1.063, -.039, .923), (1.055, -.015, .962), (1.031, -.004, .994), (1, 0, 1), (.924, .003, 1), (.693, .002, 1), (.37, 0, 1), (.15, 0, 1), (0, -.006, .96), (-.044, -.028, .87)]:
        p = [thigh(t, u * scale) + lift * Y for u in (-.96, -.914, -.81, -.68, -.574, -.556, -.526, -.3, 0, .3, .526, .556, .574, .68, .81, .914, .96)]
        for s in (1, -1):
            edge = [np.array([x + s * width / 2 * u * scale, base + dy + lift * .3, z - depth * t]) for u, dy in [(1, -.014), (1, -.091), (.964, -.116), (.879, -.127)]]
            p.extend(edge if s == 1 else edge[::-1])
        cushion.append(p)
    add('leather', loft(cushion, Z, 62))
    for s in (-1, 1):
        add('fabric', cord([thigh(t, s * .806) + Y * .002 for t in np.linspace(.139, 1.019, 18)], .00135, Y))
        add('gap', cord([thigh(t, s * .56) + Y * .001 for t in np.linspace(.061, 1.017, 18)], .0017, Y))
    def spine(t, u):
        w = np.interp(t, [0, .18, .58, .77, 1], [.9, .995, .951, .903, .687])
        depth = np.interp(t, [0, .22, .45, .64, .713, .782, .94, 1], [.083, .115, .097, .097, .083, .105, .093, .074])
        support = max(0, 1 - abs(abs(u) - .811) / .27) * (.023 if rear else .078) * np.interp(t, [0, .35, .84, 1], [.76, 1, .48, .18])
        return np.array([x + width * w * u / 2, base + h * t, z + h * t * lean - depth - (0 if centre else support)])
    backrest = []
    ts = [-.087, 0, .119, .222, .332, .481, .606, .676, .705, .716, .748, .783, .859, .932, .985, 1.015]
    for t in ts:
        p = [spine(t, u) for u in (-.96, -.903, -.84, -.802, -.726, -.622, -.58, -.56, -.54, -.35, 0, .35, .54, .56, .58, .622, .726, .802, .84, .903, .96)]
        w = abs(p[0][0] - x)
        for s in (1, -1):
            edge = [[x + s * w * u, base + h * t, z + h * t * lean + dz] for u, dz in [(1.034, -.064), (1.022, .002), (.98, .03), (.851, .061), (.657, .068)]]
            p.extend(edge if s == 1 else edge[::-1])
        backrest.append(p)
    add('leather', loft(backrest, Y, 58))
    for s in (-1, 1):
        for u, mat, r in [(.803, 'fabric', .0012), (.56, 'gap', .00155)]:
            add(mat, cord([spine(t, u * s) - .0006 * Z for t in ts[1:]], r, Z))
    add('dash_soft', cord([spine(.705, u) - .001 * Z for u in np.linspace(-.55, .55, 17)], .002, Z))
    if not rear:
        add('dash_hard', block((x, .966, z + .147), (.371, .487, .081), .039, (lean, 0, 0), 6))
        add('leather', block((x, .894, z + .167), (.337, .223, .076), .028, (lean, 0, 0)))
        add('gap', rail([(x - .144, 1.008, z + .235), (x + .144, 1.008, z + .235)], .009, .004))
    top = base + h
    height = .14 if centre else .223 if rear else .246
    head = []
    for t, scale, thick in [(-.109, .823, .74), (-.075, .969, .91), (0, 1, 1), (.181, 1, 1), (.821, .789, .87), (.957, .716, .774), (1, .62, .68)]:
        c = z + h * lean + t * .026 - .054
        profile = oblong((.218 if centre else .258) * scale, .162 * thick, .038, 7)
        head.append([(x + u, top + t * height, c + v) for u, v in profile])
    add('leather', loft(head, Y, 56))
    for s in (-1, 1):
        add('dash_hard', cord([q[12 if s == 1 else 26] for q in head], .0014, X))
    if not rear:
        add('plastic_grain', block((x, .549, z - .219), (.512, .116, .472), .03))
        for s in (-1, 1):
            add('alloy_dark', block((x + s * .169, .467, z - .226), (.059, .067, .648), .01))
        add('dash_hard', block((x + .252, .562, z - .209), (.038, .112, .31), .018))
        add('satin', block((x + .274, .561, z - .244), (.016, .024, .077), .007), block((x + .274, .58, z - .158), (.015, .06, .021), .006, (-.28, 0, 0)), stud((x + .28, .557, z - .104), X, .019, .01, 20))
    if not centre:
        add('plastic_smooth', block((x - .257, base + .007, z - .155), (.045, .106, .069), .008, (-.32, 0, 0)))
        add('light_tail', block((x - .257, base + .06, z - .172), (.032, .009, .048), .003, (-.32, 0, 0)))


def belts(car):
    for path in [[(.727, 1.375, -.223), (.744, 1.211, -.229), (.733, .954, -.256), (.732, .563, -.323)],
                 [(.614, 1.284, .704), (.667, 1.06, .589), (.689, .929, .565), (.739, .655, .508)]]:
        car.pair('fabric', rail(path, .003, .047, X))
        x, y, z = path[0]
        car.pair('plastic_grain', block((x, y, z), (.079, .095, .063), .018))
        x, y, z = path[2]
        car.pair('alloy_dark', block((x, y, z), (.064, .052, .017), .005), block((x, y, z - .016), (.043, .014, .02), .003))
        car.pair('satin', block((x, y - .035, z - .019), (.022, .055, .004), .0015))
    car.fixed('fabric', rail([(.164, 1.257, .688), (.17, 1.042, .655), (.183, .8, .588), (.185, .67, .562)], .003, .042, X))


def seats(car):
    seat(car, .429, False)
    seat(car, .447, True)
    seat(car, 0, True, True)
    car.fixed('plastic_grain', block((0, .484, .489), (1.407, .142, .409), .018))
    belts(car)


def far(car):
    car.node('cabin_far', parent='body')
    def add(mat, *pieces):
        car.add('cabin_far', mat, *pieces)
    add('plastic_grain', block((0, .401, -.247), (1.69, .064, 2.21)), block((0, .856, .811), (1.66, 1.09, .074)), block((0, .887, -1.392), (1.697, .57, .461)), block((0, .619, -.517), (.325, .392, .842)), block((0, 1.207, -1.563), (1.735, .04, .85)), block(DISPLAY, (.418, .238, .014), rot=(-.142, 0, 0)))
    add('headliner', block((0, 1.078, -1.143), (1.677, .16, .046)))
    for s in (-1, 1):
        add('leather', block((s * .429, .622, -.624), (.544, .185, .552), .041, steps=1), block((s * .429, 1.006, -.322), (.47, .679, .166), .06, (.299, 0, 0), 1), block((s * .429, 1.434, -.257), (.228, .24, .167), .035, steps=1), block((s * .442, 1.315, .735), (.234, .242, .139), .044, steps=1))
        add('dash_hard', block((s * .824, .853, -.225), (.112, .818, .122)))
    add('leather', block((0, .583, .459), (1.432, .186, .515), .047, steps=1), block((0, .955, .689), (1.421, .61, .177), .043, (.211, 0, 0), 1))
    path = oblong(.35, .237, .067, 6)
    add('dash_hard', move(cord(np.c_[path, np.zeros(len(path))], .018, Z, True, 6), HELM, (TILT, 0, 0)), block(HELM, (.281, .082, .067)))
