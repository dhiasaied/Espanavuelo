import numpy as np
from cabin_kit import norm, oblong, soften
from cyberbeast_mesh import APEX, AXLES, HEIGHT, PILLARS, W, X, Y, Z, band, block, cord, crease_y, crown, face, inset, loft, oriented, panel, rail, shoulder, side, skin, stud


FRONT = -2.545
TAIL = 2.78
GLASS = -2.025
CAB = .876
SILL = .431


def belt(z):
    return shoulder(z) + .076


def header(z):
    return crown(z) - .066


def width(z):
    return skin(z, crown(z))[0]


def ridge(z, inset=0, drop=0):
    return np.array([width(z) - inset, crown(z) - drop, z])


def arches(car):
    for i, axle in enumerate(AXLES):
        def line(points, x):
            return np.array([(x, max(.2563, y + .009 * (axle + z + 1.337)), axle + z) for z, y in points])
        clip = [(-.612, .265), (-.612, .606), (-.322, 1.045), (.322, 1.045), (.612, .606), (.612, .265)]
        inner = [(-.526, .265), (-.526, .575), (-.28, .965), (.28, .965), (.526, .575), (.526, .265)]
        if not i:
            clip[0] = (-.582, .298)
            clip[1] = (-.582, .706)
        else:
            clip[-2] = (.607, .69)
        edge = line(clip, W - .004)
        lip = line(inner, 1.094)
        bevel = edge * .12 + lip * .88 + X * .009
        bead = edge * .035 + lip * .965 + X * .002
        inside = line(inner, .565)
        car.pair('plastic_grain', band(edge, bevel, X, False), band(bevel, bead, X, False), band(bead, lip, X, False), band(lip, line(inner, .993), -Y, False))
        car.pair('liner', band(line(inner, .994), inside, -Y, False), face(inside, X))
        if car.fine:
            car.pair('rubber', rail(edge[1:5] + X * .004, .011, .011, X), block((.949, .307, axle + .523), (.275, .101, .012), .003))
            if i == 0:
                corner = [edge[3], edge[3] * .38 + edge[4] * .62, bevel[3]]
                tri = np.array(corner)
                n = norm(np.cross(tri[1] - tri[0], tri[2] - tri[0]))
                if n[0] < 0:
                    n *= -1
                tri = tri * .78 + tri.mean(0) * .22 + n * .003
                p = tri[2] * .44 + tri[0] * .32 + tri[1] * .24
                car.pair('plastic_smooth', panel(tri, n, .009, .002), stud(p + n * .01, n, .015, .012))
                car.pair('frit', stud(p + n * .012, n, .0105, .004))
    car.fixed('plastic_grain', block((0, .332, -.145), (1.9, .1514, 2.572), .012 if car.fine else 0), block((0, .34, -.123), (1.175, .145, 4.888)))
    car.pair('plastic_smooth', panel([(.984, .426, -1.421), (.984, .426, 1.134), (.984, .302, 1.134), (.984, .291, -1.421)], X, .165, .004))
    car.pair('rubber', block((.927, .423, -.135), (.10, .014, 2.537)))
    car.pair('plastic_grain', panel([(.982, .306, -1.415), (.982, .31, 1.12), (.91, .259, 1.12), (.91, .259, -1.415)], -Y, .016))


def quarters(car):
    a, _, b = PILLARS
    for start, end, axle in [(FRONT, a - .0025, AXLES[0]), (b + .0025, TAIL, AXLES[1])]:
        front = start == FRONT
        lo = [(start, .707 if front else crease_y(start))]
        if not front:
            lo.append((axle - .56, crease_y(axle - .56)))
        lo += [(axle + dz, y + .009 * (axle + dz + 1.337)) for dz, y in [(-.30, 1.005), (.30, 1.005)]]
        if front:
            lo += [(axle + .56, crease_y(axle + .56)), (end, crease_y(end))]
        else:
            lo += [(axle + .56, .702), (2.727, .747)]
        car.pair('satin', panel(side(lo + [(end, shoulder(end)), (start, shoulder(start))]), X, .015, .0017))
        l, r = (axle + .56, end) if front else (start, axle - .56)
        car.pair('satin', panel(side([(l, crease_y(l)), (r, crease_y(r)), (r, SILL), (l, SILL)]), X, .012, .0016))
    root = FRONT + .142 / (.342 - .0498)
    car.pair('satin', panel(side([(FRONT, shoulder(FRONT)), (a - .0025, shoulder(a - .0025)), (a - .0025, belt(a - .0025)), (root, belt(root))]), X, .024))
    car.pair('satin', panel(side([(FRONT, shoulder(FRONT)), (APEX, HEIGHT), (APEX, header(APEX)), (root, belt(root))]), X, .028),
             panel(side([(APEX + .0005, HEIGHT), (TAIL, shoulder(TAIL)), (b + .0025, shoulder(b + .0025)), (b + .0025, header(b)), (APEX + .0005, header(APEX))]), X, .027))
    glass = side([(root, belt(root)), (a - .003, belt(a - .003)), (a - .003, header(a))], .009)
    window(car.pair, glass, X, 'glass_clear', .017)
    car.pair('rubber', rail([skin(root, belt(root), .013), skin(a, belt(a), .013)], .018, .013, X))
    for z in PILLARS:
        car.pair('paint_inner', block((.878, .824, z), (.087, .746, .094)))
        path = [skin(z, y, .032) for y in (SILL + .013, crease_y(z), shoulder(z), belt(z) - .014)]
        car.pair('rubber', rail(path, .025, .013, X))


def window(add, points, toward, mat, margin):
    p, normal = oriented(points, toward)
    inner = inset(p, normal, margin)
    add(mat, face(inner, normal))
    add('frit', band(p, inner, normal), band(p - normal * .005, inner - normal * .005, -normal))


def canopy(car):
    for start, end, mat, margin in [(GLASS, APEX, 'glass_clear', .052), (APEX + .003, CAB, 'glass_roof', .071)]:
        p = np.array([ridge(start, .022), ridge(end, .022), ridge(end, .022) * [-1, 1, 1], ridge(start, .022) * [-1, 1, 1]])
        window(car.fixed, p, Y, mat, margin)
        car.pair('plastic_smooth', panel([ridge(start), ridge(end), ridge(end, .024), ridge(start, .024)], Y, .026, .002))
        car.pair('liner', panel([ridge(start, .022, .007), ridge(end, .022, .007), ridge(end, margin + .016, .007), ridge(start, margin + .016, .007)], Y, .041, .004))
        car.pair('dash_soft', panel(side([(start, crown(start)), (end, crown(end)), (end, header(end)), (start, header(start))], .026), X, .044, .005))
    car.fixed('liner', block((0, 1.744, APEX + .012), (1.41, .063, .105), .009 if car.fine else 0))
    car.fixed('rubber', block((0, 1.79, APEX), (1.392, .01, .006)))
    def arm(z, x, lift):
        return ridge(z, width(z) - x, -lift) * [-1, 1, 1]
    low = arm(-1.955, .86, .027)
    high = arm(-.713, .701, .032)
    car.fixed('plastic_smooth', rail([low, low + (.017, .015, .09), high], .045, .021, X, .004), stud(low, norm(Y - .342 * Z), .032, .041))
    car.fixed('rubber', rail([arm(-1.87, .83, .009), arm(-.585, .669, .009)], .016, .018, X))
    if car.fine:
        car.fixed('alloy_dark', rail([arm(-1.81, .835, .042), arm(-.86, .714, .044)], .003, .011, X))
        for z in (-1.68, -1.64, -1.12, -1.08):
            car.fixed('gap', rail([arm(z, .86 - (z + 1.955) * .128, .042), arm(z + .024, .86 - (z + 1.979) * .128, .042)], .009, .006, X))


def mirrors(car):
    car.doors('f', 'mirror', rail([(.947, 1.213, -1.307), (1.026, 1.229, -1.279), (1.102, 1.236, -1.237)], .092, .039, Y, .005))
    shape = soften([(-.105, -.078), (.105, -.078), (.105, -.005), (-.104, .122)], .017, 5 if car.fine else 2)
    normal = norm(Z - .319 * X)
    def outline(scale, dz):
        return np.array([1.10165, 1.307, -1.204] + np.c_[shape, shape[:, 0] * .319] * scale + Z * dz)
    car.doors('f', 'mirror', loft([outline(.72, -.104), outline(.99, -.037), outline(1, -.014), outline(1, 0)], normal))
    car.doors('f', 'plastic_smooth', panel(outline(.971, .003), normal, .007))
    car.doors('f', 'mirror_glass_$' if car.fine else 'alloy_dark', face(outline(.899, .005), normal))
    if car.fine:
        car.doors('f', 'rubber', cord(outline(.915, .006), .0025, normal, True))
        car.doors('f', 'plastic_grain', rail([(1.008, 1.243, -1.237), (1.201, 1.243, -1.171)], .027, .005))


def doors(car):
    for row, start, end in zip('fr', PILLARS, PILLARS[1:]):
        for suffix, sign in [('l', -1), ('r', 1)]:
            car.node('door_' + row + suffix, (.956 * sign, .834, start + .026), 'body')
        a, b = start + .0026, end - .0026
        def add(mat, *pieces):
            car.doors(row, mat, *pieces)
        for lower, upper in [(lambda z: SILL + .002, crease_y), (crease_y, shoulder), (shoulder, belt)]:
            add('satin', panel(side([(a, lower(a)), (b, lower(b)), (b, upper(b)), (a, upper(a))]), X, .012, .00165))
        add('rubber', rail([skin(a, belt(a), .024), skin(b, belt(b), .024)], .018, .046, X, .003))
        top = [(z, header(z) - .005) for z in [a, APEX, b] if a <= z <= b]
        pane = side([(b, belt(b)), (a, belt(a))] + top, .011)
        window(add, pane, X, 'glass_clear' if row == 'f' else 'glass_tinted', .009)
        add('rubber', rail(pane[2:], .007, .005, X))
        l, r = (b - .076, b) if row == 'f' else (a, a + .09)
        for x, y in [(l, r)] + ([(b - .076, b)] if row == 'r' else []):
            add('frit', panel(side([(x, belt(x)), (y, belt(y)), (y, header(y) - .004), (x, header(x) - .004)], .006), X, .009, .0008))
        q = b - .039
        add('plastic_smooth', panel(side([(q - .036, belt(q) + .019), (q + .036, belt(q) + .022), (q + .036, belt(q) + .047), (q - .036, belt(q) + .044)], .004), X, .004, .001))
        add('chrome', stud(skin(q, belt(q) + .033, .002), norm(X + .52 * Y), .0034, .005, 10))
        if car.fine:
            sections = []
            for z in (a + .006, b - .006):
                sections.append([skin(z, y, .011) for y in (SILL + .01, crease_y(z), shoulder(z), belt(z) - .008)] + [(.87, belt(z) - .013, z), (.87, .495, z), (.922, .446, z)])
            add('steel', loft(sections, Z))
            add('rubber', rail([(.914, .47, a + .015), (.912, .46, b - .02), (.904, .493, b - .007), (.904, belt(b) - .024, b - .007)], .013, .013, X, .003))
            add('gap', block((.937, .892, b), (.053, .033, .018), .006))
            for y in (.844, .94):
                add('alloy_dark', stud((.938, y, b - .003), Z, .009, .01, 8))
        else:
            add('leather', block((.915, .843, (a + b) / 2), (.123, .709, b - a - .024)))
    mirrors(car)


def front(car):
    z0 = -2.795
    nose = [(.0, z0), (.38, -2.786), (.68, -2.749), (W, FRONT)]
    hood = [(x, crown(z), z) for x, z in nose[1:]]
    hood = [(-x, y, z) for x, y, z in hood[::-1]] + [(0, crown(z0), z0)] + hood
    car.fixed('satin', panel(hood + [ridge(GLASS - .002), ridge(GLASS - .002) * [-1, 1, 1]], Y, .013, .0018))
    def strip(i, f, g, offset, mat, depth=.01, edge=.001):
        coords = nose[i:i + 2]
        points = [(x, h(z), z + offset) for h, row in ((f, coords), (g, coords[::-1])) for x, z in row]
        car.pair(mat, panel(points, -Z, depth, edge))
    for i in range(3):
        strip(i, lambda z: crown(z) - .003, lambda z: crown(z) - .058, .002, 'lamp_housing', .037)
        strip(i, lambda z: crown(z) - .009, lambda z: crown(z) - .044, -.001, 'light_day', .005, .0008)
        strip(i, lambda z: crown(z) - .057, lambda z: .704, 0, 'satin', .023, .0017)
        strip(i, lambda z: .704, lambda z: .64, .019, 'gap', .12)
        if i:
            strip(i, lambda z: .702, lambda z: .657, .016, 'lamp_housing', .015)
            strip(i, lambda z: .696, lambda z: .671, .012, 'light_day' if i == 2 else 'light_head')
            if car.fine:
                strip(i, lambda z: .699, lambda z: .659, .008, 'lamp_cover', 0)
        x0, base = nose[i]
        x1, tip = nose[i + 1]
        def across(t, y, dz):
            return (x0 + t * (x1 - x0), y, base + t * (tip - base) + dz)
        if i == 2:
            p = [across(t, y, .004) for t, y in ((.89, .699), (.995, .699), (.995, .657), (.89, .657))]
            car.fixed('light_turn_r', panel(p, -Z, .006))
            car.fixed('light_turn_l', panel(np.array(p) * [-1, 1, 1], -Z, .006))
        if car.fine and i == 1:
            for j in range(6):
                p = [across(t, y, .011) for t, y in ((j / 6, .699), (j / 6 + .009, .699), (j / 6 + .009, .663), (j / 6, .663))]
                car.pair('reflector', panel(p, -Z, .003, .0003))
    car.fixed('plastic_smooth', block((0, .764, -2.15), (1.122, .428, .81)), block((0, 1.032, -1.84), (1.86, .054, 1.016)))
    car.fixed('plastic_grain', block((0, .601, -2.743), (1.425, .103, .191), .005 if car.fine else 0), block((0, .373, -2.647), (1.489, .067, .28), .005 if car.fine else 0))
    car.fixed('gap', block((0, .477, -2.691), (1.46, .21, .149)))
    for y in (.433, .476, .52):
        car.fixed('plastic_smooth', block((0, y, -2.781), (1.37, .008, .053)))
    if car.fine:
        for x in np.linspace(.035, .66, 12):
            car.pair('plastic_grain', block((x, .476, -2.774), (.005, .146, .025)))
        car.fixed('mirror', stud((0, .678, -2.797), -Z, .015, .027), block((0, .678, -2.778), (.062, .037, .031), .006))
    car.pair('plastic_grain', loft([[(x, y, z) for y, z in line] for x, line in ((.694, [(.653, -2.84), (.529, -2.833), (.337, -2.773), (.308, -2.49), (.652, -2.49)]), (1.049, [(.652, -2.614), (.541, -2.593), (.382, -2.576), (.296, -2.492), (.653, -2.49)]))], X, 10))
    car.pair('rubber', panel([(.693, .347, -2.77), (1.048, .383, -2.575), (1.048, .269, -2.506), (.897, .267, -2.533)], -Z, .022))
    car.fixed('plastic_grain', block((0, .34, -2.332), (1.165, .124, .572)))
    car.fixed('liner', block((0, .87, -1.854), (1.166, .511, 1.031)))


def bed(car):
    z1 = TAIL - .149
    rail_x = .701
    car.fixed('gap', panel([(x, crown(z) - .034, z) for x, z in [(-rail_x, CAB), (rail_x, CAB), (rail_x, z1), (-rail_x, z1)]], Y, .02))
    car.pair('plastic_smooth', panel([ridge(CAB), ridge(TAIL), (rail_x, crown(TAIL), TAIL), (rail_x, crown(CAB), CAB)], Y, .063, .002),
             panel([(rail_x, crown(z) - d, z) for z, d in ((CAB, .041), (CAB, .008), (z1, .008), (z1, .041))], -X, .03))
    car.fixed('plastic_smooth', panel([(x, crown(z), z) for x, z in [(-rail_x, CAB), (rail_x, CAB), (rail_x, CAB + .065), (-rail_x, CAB + .065)]], Y, .052, .002))
    if car.fine:
        slats = np.linspace(CAB + .064, z1, 32)
        for start, end in zip(slats, slats[1:]):
            car.fixed('plastic_grain', panel([(x, crown(z) - .025, z) for x, z in [(-.693, start), (.693, start), (.693, end - .002), (-.693, end - .002)]], Y, .016, .001))
        for z in (1.046, 1.783, 2.397):
            x = .5 * (rail_x + width(z))
            car.pair('rubber', panel([(x + dx, crown(z + dz) + .001, z + dz) for dx, dz in [(-.025, -.052), (.025, -.052), (.025, .052), (-.025, .052)]], Y, .005))
        for z in (2.51, 2.55, 2.59):
            car.fixed('alloy_dark', block((-.842, crown(z), z), (.059, .008, .036), .002, (.133, 0, 0)))
        car.fixed('liner', block((0, .818, 1.7791), (1.321, .064, 1.8522)), block((0, 1.076, .876), (1.364, .464, .035)), block((0, 1.079, 2.706), (1.403, .477, .02)))
        for x in np.linspace(-.608, .608, 27):
            car.fixed('plastic_grain', block((x, .851, 1.782), (.023, .008, 1.775), .002, steps=1))
        car.pair('liner', panel([(.6477, y, z) for y, z in ((.84, .85), (.84, 2.713), (1.302, 2.713), (1.56, .85))], -X, .089))
        car.pair('alloy_dark', rail([(.644, 1.26, .9), (.644, 1.26, 2.646)], .022, .035, X))
    car.fixed('plastic_smooth', block((0, .561, 1.769), (1.183, .475, 1.67)))
    car.pair('plastic_grain', block((.811, 1.076, 1.769), (.245, .085, 1.648)))


def badge(car):
    outline = [(0, .014), (.009, .017), (.014, .014), (.021, .034), (.029, .023), (.047, .022), (.063, .016), (.079, .016), (.073, .006), (.06, .001), (.062, .007), (.054, .007), (.043, -.004), (.044, -.015), (.052, -.015), (.046, -.021), (.036, -.021), (.026, -.009), (.021, -.02), (.018, -.017), (.012, -.034), (.006, -.035), (0, -.042)]
    for sign in (-1, 1):
        def emblem(points, dz=0):
            return face([(.755 + sign * x, .844 + y, 2.7378 + .087 * y + dz) for x, y in points], Z)
        car.fixed('alloy_dark', emblem(outline))
        car.fixed('steel', emblem([(0, -.012), (.012, -.007), (.007, -.019), (.006, -.029), (0, -.032)], .0007), emblem([(.004, .002), (.016, .008), (.011, .002)], .0007), emblem([(.041, .018), (.053, .016), (.048, .013)], .0007))


def rear(car):
    roof = shoulder(TAIL)
    car.fixed('satin', panel([(x, y, z) for x, y, z in [(-W, .747, 2.727), (W, .747, 2.727), (W, roof - .109, 2.771), (-W, roof - .109, 2.771)]], Z, .028, .002))
    car.fixed('frit', block((0, roof - .058, 2.721), (2 * W - .012, .103, .119), .002 if car.fine else 0))
    car.fixed('plastic_smooth', panel([(x, crown(z), z) for x, z in [(-.703, 2.63), (.703, 2.63), (.703, TAIL), (-.703, TAIL)]], Y, .045))
    car.fixed('light_tail', block((0, roof - .038, 2.782), (1.782, .021, .005)))
    for sign, suffix in [(-1, 'l'), (1, 'r')]:
        car.fixed('light_brake', block((sign * .953, roof - .038, 2.782), (.114, .021, .005)))
        car.fixed('light_turn_' + suffix, block((sign * .951, roof - .06, 2.782), (.107, .008, .005)))
        car.fixed('gap', block((sign * .898, roof - .058, 2.782), (.007, .106, .005)))
    car.fixed('light_brake', block((0, roof - .058, 2.782), (.475, .011, .004)))
    if car.fine:
        car.fixed('lens_red', face([(-1.012, roof - .078, 2.785), (1.012, roof - .078, 2.785), (1.012, roof - .018, 2.785), (-1.012, roof - .018, 2.785)], Z))
        car.fixed('mirror', stud((0, roof - .081, 2.789), Z, .014, .012))
        badge(car)
    car.fixed('gap', block((0, .709, 2.563), (2.014, .089, .279)))
    car.pair('light_tail', block((.895, .712, 2.708), (.145, .03, .014)), block((1.008, .712, 2.62), (.012, .028, .1)))
    car.pair('light_reverse', block((.501, .711, 2.707), (.12, .02, .014)))
    car.fixed('plastic_grain', block((0, .555, 2.628), (2.102, .226, .35), .005 if car.fine else 0), block((0, .378, 2.543), (1.604, .115, .403)))
    car.pair('plastic_smooth', loft([[(x, .68, 2.84145), (x, .524, 2.81), (x, .395, 2.755), (x, .319, 2.215), (x, .65, 2.215)] for x in (.287, 1.055)], X, 15))
    car.fixed('plastic_grain', block((0, .436, 2.737), (.684, .081, .173)))
    car.fixed('gap', block((0, .382, 2.773), (.31, .092, .021)))
    car.fixed('alloy_dark', block((0, .379, 2.792), (.087, .069, .058), .005 if car.fine else 0))
    car.fixed('gap', block((0, .379, 2.818), (.063, .048, .009)))


def plates(car):
    for name, y, z, sign in [('front', .596, -2.84145, -1), ('rear', .573, 2.819, 1)]:
        node = 'plate_' + name
        car.node(node, parent='body')
        car.fixed('plastic_smooth', block((0, y, z - sign * .019), (.536, .126, .036), .004 if car.fine else 0))
        car.add(node, 'plate', face([(x, y + h, z) for x, h in oblong(.52, .111, .005, 4)], sign * Z))


def shell(car):
    arches(car)
    quarters(car)
    canopy(car)
    doors(car)
    front(car)
    bed(car)
    rear(car)
    plates(car)
