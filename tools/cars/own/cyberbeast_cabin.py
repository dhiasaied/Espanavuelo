import numpy as np
from body_make import drawn, turned
from cabin_kit import norm, oblong, oval, soften, spin
from cyberbeast_mesh import APEX, HELM, PILLARS, TILT, X, Y, Z, block, cord, crown, face, loft, move, panel, rail, side, stud
from cyberbeast_shell import belt, header, window


DISPLAY = (0, 1.132, -1.074)
SCREEN = (.409, .2317)


def screen_uv(v):
    p = (v - DISPLAY) @ spin(-.142)
    u, t = (p[:, :2] / SCREEN + .5).T
    return np.c_[u, 1 - (1 - t) * 580 / 768].astype('f')


def door_cards(car):
    for row, start, end in zip('fr', PILLARS, PILLARS[1:]):
        def add(mat, *pieces):
            car.doors(row, mat, *pieces)
        a, b = start + .082, end - .075
        dot = (a + b) / 2
        def card(points, x, depth=.035, edge=.003, mat='dash_hard'):
            add(mat, panel([(x, y, z) for z, y in points], -X, depth, edge))
        card([(a, .552), (a + .034, .504), (b - .06, .504), (b, .585), (b, belt(b) - .023), (a, belt(a) - .023)], .846, .044, .008, 'plastic_grain')
        card([(a, belt(a) - .029), (b, belt(b) - .029), (b, belt(b) - .109), (a, belt(a) - .109)], .799, .079, .008, 'leather')
        top = [(z, belt(z) - .11) for z in (a, b)]
        card(top + [(b, .906), (b - .296, .913), (a + .088, .949), (a, 1.026)], .817, .042, .003, 'headliner')
        add('satin', rail([(.814, y, z) for z, y in top], .003, .005, X))
        add('leather', block((.791, .869, dot + .033), (.133, .079, b - a - .061), .014))
        add('dash_soft', block((.789, .883, b - .191), (.124, .073, .369), .014))
        add('gap', block((.777, .91, dot - .065), (.077, .012, .296), .005))
        add('plastic_smooth', block((.775, .917, dot - .169), (.061, .01, .066), .003), block((.777, .917, dot + .053), (.061, .01, .04), .003))
        for z in (dot - .18, dot - .154):
            add('alloy_dark', block((.78, .924, z), (.04, .009, .019), .002))
        add('satin', block((.776, .923, dot + .055), (.014, .0014, .005)))
        card([(a + .045, .599), (a + .069, .818), (b - .04, .811), (b - .04, .588)], .839, .018, .003, 'gap')
        card([(a + .045, .547), (a + .045, .744), (dot - .138, .742), (dot - .028, .65), (b - .051, .64), (b - .062, .547)], .739, .036, .005)
        add('plastic_grain', block((.797, .547, dot), (.12, .043, b - a - .109), .009), block((.793, .63, a + .055), (.107, .184, .024), .005), block((.791, .593, b - .061), (.108, .122, .018), .005))
        card([(a + .076, .585), (a + .069, .715), (dot - .15, .715), (dot - .054, .641), (dot - .08, .585)], .737, .006, .002, 'fabric')
        for z in np.arange(a + .088, dot - .126, .012):
            add('liner', rail([(.735, .59, z), (.735, .697, z - .008)], .002, .002, X))
        add('light_tail', block((.81, .584, b + .004), (.036, .019, .008), .003))


def pillars(car):
    for i, z in enumerate(PILLARS):
        w = (.09, .118, .135)[i]
        bottom = .411
        y = belt(z)
        low, high = z - w / 2, z + w / 2
        car.pair('dash_hard', block((.822, (y + bottom) / 2, z), (.125, y - bottom, w), .015))
        car.pair('plastic_grain', panel(side([(low, y - .11), (high, y - .11), (high, header(high) + .023), (low, header(low) + .023)], .049), X, .072, .006))
        car.pair('rubber', panel(side([(z - w * .51, y - .052), (z + w * .51, y - .049), (z + w * .51, header(z + w * .51)), (z - w * .51, header(z - w * .51))], .023), X, .04, .002))
        if i:
            car.pair('steel', rail([(.894, .887, z - .035), (.917, .887, z - .035), (.917, .910, z - .035), (.894, .910, z - .035)], .006, .007, Z))
        if i < 2:
            for level in (.608, 1.047):
                car.pair('alloy_dark', block((.918, level, z + .021), (.062, .049, .064), .004), stud((.946, level + .031, z + .027), Y, .008, .064, 10))
    for a, b in zip(PILLARS, PILLARS[1:]):
        upper = [(z, header(z) - .01) for z in [a + .054, APEX, b - .061] if a < z < b]
        line = [(a + .054, .474), (a + .054, 1.172)] + upper + [(b - .061, 1.188), (b - .061, .474)]
        path = soften(side(line, .053), .061, 6)
        path[:, 0] = np.minimum(.874, path[:, 0])
        car.pair('rubber', cord(path, .013, X, True), cord(path - X * .016, .006, X, True))
        car.pair('dash_hard', block((.864, .431, (a + b) / 2), (.15, .067, b - a), .01))
        car.pair('satin', block((.873, .465, (a + b) / 2), (.074, .008, b - a - .277), .003))
        for shift in (-.026, .026):
            car.pair('alloy_dark', rail([(.873 + shift, .469, a + .155), (.873 + shift, .469, b - .155)], .002, .001))
    car.pair('liner', panel(side([(z, h) for z, h in [(-2.024, header(-2.024)), (APEX, header(APEX)), (APEX, crown(APEX)), (-2.024, crown(-2.024))]], .048), X, .038))
    car.pair('dash_hard', panel([( .823, .409, -1.339), (.823, .409, -1.536), (.823, 1.169, -1.652), (.823, 1.173, -1.339)], -X, .128))
    car.fixed('carpet', block((0, .391, -.255), (1.684, .062, 2.25)), block((0, .897, .829), (1.716, .964, .083)))
    car.fixed('liner', block((0, 1.599, .827), (1.618, .07, .083)))
    window(car.fixed, [(-.692, 1.376, .825), (.692, 1.376, .825), (.68, 1.564, .825), (-.68, 1.564, .825)], -Z, 'glass_tinted', .018)
    car.pair('plastic_grain', block((.728, 1.462, .818), (.139, .219, .069)))


def floor(car):
    car.fixed('carpet', panel([(-.84, .419, -1.27), (.84, .419, -1.27), (.84, .762, -1.56), (-.84, .762, -1.56)], Y, .042))
    for z, depth in ((-1.026, .6), (.025, .49)):
        car.pair('rubber', block((.437, .431, z), (.631, .018, depth), .008))
        for i in np.arange(-.277, .285, .019):
            x = .437 + i
            car.pair('plastic_grain', rail([(x, .44, z - depth * .45), (x, .44, z + depth * .45)], .006, .005))
    for x, y, z, w, h, tilt in [(-.548, .556, -1.258, .114, .078, -.363), (-.351, .552, -1.265, .053, .133, -.298), (-.715, .541, -1.346, .099, .18, -.654)]:
        car.fixed('rubber', block((x, y, z), (w + .008, h + .008, .024), .005, (tilt, 0, 0)))
        car.fixed('satin', move(block((0, 0, .013), (w, h, .005), .002), (x, y, z), (tilt, 0, 0)))
        for dx in np.arange(-w / 2 + .009, w / 2 - .004, .014):
            car.fixed('rubber', move(block((dx, 0, .016), (.006, h - .014, .004), .001), (x, y, z), (tilt, 0, 0)))
        car.fixed('dash_hard', rail([(x, y, z - .018), (x, .777, -1.341)], .02, .021, X))


def board(car):
    def fascia(points, mat, w=.85):
        car.fixed(mat, loft([[(x, y, z) for y, z in points] for x in (-w, w)], X, 16))
    fascia([(.72, -1.55), (.703, -1.261), (.948, -1.153), (1.133, -1.153), (1.156, -1.657)], 'dash_hard')
    fascia([(1.026, -1.175), (.99, -1.153), (1.123, -1.121), (1.166, -1.138), (1.178, -1.179), (1.113, -1.236)], 'headliner')
    fascia([(1.171, -1.178), (1.168, -1.144), (1.207, -1.13), (1.206, -1.213)], 'gap')
    fascia([(1.194, -1.999), (1.2, -1.14), (1.209, -1.122), (1.226, -1.123), (1.232, -1.137), (1.214, -1.992)], 'dash_soft', .882)
    car.pair('dash_hard', panel(side([(-1.991, 1.19), (-1.991, 1.228), (-1.329, 1.235), (-1.329, 1.19)], .052), X, .1))
    car.fixed('satin', rail([(-.839, 1.173, -1.139), (.839, 1.173, -1.139)], .007, .003))
    car.fixed('leather', block((0, 1.194, -1.171), (1.674, .012, .06), .005))
    for x in np.linspace(-.82, .82, 86):
        car.fixed('plastic_smooth', block((x, 1.187, -1.162), (.002, .024, .029)))
    car.pair('gap', block((.439, 1.22, -1.807), (.628, .004, .033), .001))
    for i in range(3):
        car.pair('plastic_grain', block((.439, 1.223, -1.82 + .011 * i), (.602, .003, .003)))
    car.fixed('fabric', rail([(-.844, 1.23, -1.151), (.844, 1.23, -1.151)], .0024, .0016))
    car.fixed('gap', rail([(.257, .977, -1.143), (.255, .848, -1.193), (.273, .812, -1.21), (.764, .812, -1.21), (.786, .847, -1.193), (.786, .977, -1.143)], .003, .003, Z))
    car.fixed('dash_hard', block((0, 1.091, -1.154), (.19, .112, .152), .016))
    for mat, w, h, d, z in [('satin', .424, .246, .011, -.012), ('plastic_smooth', .422, .244, .013, -.007)]:
        q = oblong(w, h, .009, 7)
        car.fixed(mat, move(panel(np.c_[q, np.full(len(q), z + d / 2)], Z, d, .0016), DISPLAY, (-.142, 0, 0)))
    q = oblong(*SCREEN, .005, 6)
    car.fixed('screen', move(face(np.c_[q, np.zeros(len(q))], Z), DISPLAY, (-.142, 0, 0)))


def helm(car):
    car.node('helm', HELM, 'body')
    def add(mat, *pieces):
        car.add('helm', mat, *pieces)
    path = soften([(-.126, -.121), (.126, -.121), (.18, -.082), (.177, .048), (.122, .118), (-.122, .118), (-.177, .048), (-.18, -.082)], .061, 14)
    grips = np.abs(path[:, 0]) / .18
    ring = np.c_[path, -.011 * grips ** 4]
    add('leather', drawn(ring, oval(.0167, .019, 22, 2.25), Z, True, size=.91 + .23 * grips ** 4, sharp=61))
    inside = ring.copy()
    inside[:, :2] -= .0153 * norm(ring[:, :2] * [1, 1.42])
    add('dash_hard', cord(inside + Z * .006, .0013, Z, True))
    for s in (-1, 1):
        p = soften([(s * .063, .056), (s * .142, .052), (s * .169, .026), (s * .15, -.006), (s * .05, -.018)], .011, 6)
        def button(mat, q, z, thickness, edge):
            add(mat, panel(np.c_[q, np.full(len(q), z)], Z, thickness, edge))
        button('dash_hard', p, .008, .039, .004)
        button('alloy_dark', p * [.975, .942], .012, .011, .0016)
        button('plastic_smooth', (p - [s * .115, .022]) * .903 + [s * .115, .022], .013, .008, .001)
        at = np.array([s * .112, .024, .014])
        add('gap', stud(at, Z, .0142, .006, 24))
        add('rubber', move(turned([(0, -.006), (.010, -.006), (.011, -.003), (.011, .003), (.01, .006), (0, .006)], 28), at, (0, np.pi / 2, 0)))
        for dx in np.arange(-.004, .005, .002):
            add('alloy_dark', move(turned([(.0108, dx - .0003), (.0114, dx), (.0108, dx + .0003)], 20), at, (0, np.pi / 2, 0)))
        for y in (.013, .034):
            x = s * .138
            add('headliner', rail([(x - .004, y, .0136), (x + .004, y, .0136)], .0009, .0009))
            if s < 0:
                dx = .004 if y < .02 else -.004
                add('headliner', cord([(x, y + .002, .0136), (x + dx, y, .0136), (x, y - .002, .0136)], .00045, Z))
            else:
                add('headliner', cord([(x + .006 * np.cos(a), y + .003 * np.sin(a), .0136) for a in np.linspace(0, np.pi, 9)], .0005, Z))
    bridge = soften([(-.052, -.055, .004), (-.038, -.109, .004), (.038, -.109, .004), (.052, -.055, .004)], .01, 6, False)
    add('satin', rail(bridge, .004, .032, Z, .001))
    q = soften([(-.088, .066), (.088, .066), (.046, -.077), (-.046, -.077)], .017, 8)
    rings = [np.c_[q * scale, np.full(len(q), z)] for scale, z in [(.77, -.083), (.99, -.016), (1, .018), (.964, .035), (.925, .039)]]
    add('leather', loft(rings, Z, 52))
    for mat, scale, z in [('gap', .764, .0405), ('dash_soft', .736, .0425)]:
        add(mat, panel(np.c_[q * scale + (0, .008), np.full(len(q), z)], Z, .008, .002))
    add('alloy_dark', rail([(-.026, .02, .043), (-.007, .026, .043), (.03, .019, .043), (.007, .02, .043), (-.007, .0215, .043), (-.026, .02, .043)], .0014, .0016, Z))
    add('plastic_grain', stud((0, 0, -.066), Z, .045, .037, 32))
    car.fixed('dash_hard', move(turned([(0, -.306), (.082, -.306), (.068, -.159), (.059, -.092), (.053, -.084), (.04, -.081), (0, -.081)], 40), HELM, (TILT, 0, 0)))


def console(car):
    sections = [(.454, -1.001), (.456, -.135), (.588, -.066), (.812, -.108), (.87, -.206), (.873, -.598), (.815, -.664), (.79, -1.013), (.752, -1.043), (.683, -.993), (.597, -.762)]
    car.fixed('dash_hard', loft([[(x, y, z) for y, z in sections] for x in (-.148, .148)], X, 17))
    car.fixed('leather', block((0, .894, -.371), (.32, .073, .484), .023, steps=6))
    car.fixed('plastic_smooth', block((0, .854, -.39), (.313, .031, .461), .011))
    car.pair('fabric', cord([(.14, .929, -.177), (.14, .929, -.563)], .0009))
    car.pair('satin', rail([(.148, .835, -.151), (.148, .852, -.603), (.148, .79, -.668), (.148, .774, -.993)], .005, .007, X))
    car.fixed('alloy_dark', block((0, .801, -.814), (.29, .022, .338), .01))
    car.fixed('rubber', block((0, .814, -.878), (.269, .009, .172), .004))
    for x in [-.071, .071]:
        car.fixed('gap', stud((x, .816, -.734), Y, .058, .009, 36))
        car.fixed('plastic_smooth', move(turned([(.051, 0), (.055, .008), (.061, .009), (.065, 0)], 40, flip=True), (x, .812, -.734), (-np.pi / 2, 0, 0)))
        car.fixed('leather', block((x, .853, -.986), (.127, .029, .171), .01, (.483, 0, 0)))
        car.fixed('rubber', block((x, .866, -.981), (.113, .016, .152), .007, (.483, 0, 0)))
    car.fixed('plastic_smooth', block((0, .738, -.076), (.245, .168, .037), .011, (-.186, 0, 0)))
    car.fixed('frit', block((0, .738, -.055), (.218, .127, .007), .003, (-.186, 0, 0)))
    car.fixed('alloy_dark', block((0, .635, -.051), (.201, .038, .034), .005))
    for x in (-.043, .043):
        car.fixed('gap', block((x, .636, -.033), (.017, .007, .005), .002))


def roof_console(car):
    car.fixed('liner', loft([[(x, 1.754, -.494), (x, 1.673, -.725), (x, 1.635, -.715), (x, 1.679, -.509)] for x in (-.185, .185)], X))
    car.fixed('plastic_smooth', loft([[(s * w, y, z) for s, y in [(-1, lo), (1, lo), (1, hi), (-1, hi)]] for w, z, lo, hi in [(.119, -.833, 1.626, 1.667), (.057, -.684, 1.61, 1.711)]], Z))
    car.fixed('dash_hard', rail([(0, 1.66, -.683), (0, 1.572, -.658)], .033, .027, X, .006))
    car.fixed('plastic_smooth', block((0, 1.574, -.645), (.239, .071, .023), .011, (-.037, -.17, 0), 5))
    q = oblong(.228, .059, .008, 6)
    car.fixed('mirror_glass_in', move(face(np.c_[q, np.full(len(q), .012)], Z), (0, 1.574, -.645), (-.037, -.17, 0)))
    car.pair('dash_soft', block((.415, 1.684, -.627), (.413, .035, .162), .015, (-.303, 0, 0)))
    car.pair('gap', block((.41, 1.665, -.619), (.195, .009, .086), .004, (-.303, 0, 0)))
    car.pair('plastic_smooth', block((.41, 1.663, -.619), (.186, .009, .08), .004, (-.303, 0, 0)))
    car.pair('lens_clear', block((.097, 1.662, -.622), (.066, .012, .037), .005, (-.303, 0, 0)))


def cabin(car):
    pillars(car)
    floor(car)
    board(car)
    helm(car)
    console(car)
    roof_console(car)
