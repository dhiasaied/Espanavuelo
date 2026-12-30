import numpy as np
import performance_y_form as f
from badges import DUAL, emblem, letters
from body_lamps import housing, turn
from body_make import box_line, drawn, lid, placed, turned
from body_skin import resample, ss, unit
from performance_y_shell import side_path


def trace(start, ray, low, high):
    lo, hi = np.full(len(start), low), np.full(len(start), high)
    for _ in range(17):
        d = (lo + hi) / 2
        inside = f.body(start + d[:, None] * ray) < 0
        lo[inside], hi[~inside] = d[inside], d[~inside]
    return start + lo[:, None] * ray


def end(x, y, sign, depth=0.):
    x, y = np.broadcast_arrays(x, y)
    return trace(np.c_[x.ravel(), y.ravel(), np.zeros(x.size)], np.array([0, 0, sign]), 1.4, 2.45) - [0, 0, depth * sign]


def bonnet(x, v, h):
    start = np.c_[-x, np.zeros(len(x)), v - 2.161]
    return trace(start, np.array([0, 1, 0]), .62, .99) + [0, .0013 + h, 0]


def guide(shell, points, sign, depth, step=.013):
    a, y = resample(np.array(points), step if shell.fine else step * 3, False).T
    ray = np.c_[np.sin(a), np.zeros_like(y), sign * np.cos(a)]
    center = np.c_[np.zeros_like(y), y, np.full_like(y, 1.25 * sign)]
    path = trace(center, ray, .39, 1.49)
    return path - depth * shell.skin.normal(path)


def front(shell):
    cover = shell.panel('lamp_cover', f.head, .0003, 0)
    offset = np.tile([-.03, -.027, .117], (len(cover.V), 1))
    offset[:, 2] *= ss(-1.663, -2.104, cover.V[:, 2]) + .12
    if shell.fine:
        housing(shell, cover, offset)
    else:
        shell.pair('lamp_housing', cover.sheet(-.034))
    drl = guide(shell, [(.578, .811), (.668, .837), (.758, .861), (.854, .879), (.949, .896), (1.0, .906)], -1, .013)
    scale = np.interp(np.linspace(0, 1, len(drl)), [0, .28, .71, .91, 1], [.17, 1.05, 1.29, .57, .15])
    shell.pair('light_day', drawn(drl, box_line(.029, .019, .005, 1), size=scale))
    lower = [(.464, .765), (.528, .758), (.606, .761), (.757, .775), (.864, .794), (.928, .818)]
    led = guide(shell, lower, -1, .011)
    shell.pair('reflector', drawn(led, box_line(.019, .008, .003, 1)))
    if shell.fine:
        shell.pair('chrome', drawn(drl + [0, -.01, .01], box_line(.029, .011, .004, 1), size=scale))
        shell.pair('lens_clear', drawn(led - [0, .006, -.004], box_line(.015, .009, .004, 1)))
        shell.pair('satin', drawn(led + [0, .009, .008], box_line(.025, .004)))
        path = guide(shell, [(.543, .782), (.654, .797), (.745, .812), (.839, .831)], -1, .046, .063)
        for p in path:
            shell.pair('reflector', placed(turned([(.024, -.03), (.025, .004), (.021, .002), (.016, -.008), (.009, -.019), (0, -.023)], 16), p, (.33, .193, -1)))
            shell.pair('light_head', placed(turned([(.014, -.013), (.011, -.002), (.006, .001), (0, .002)], 16), p, (.33, .193, -1)))
        path = guide(shell, [(.65, .791), (.677, .799), (.8, .822), (.912, .855)], -1, .028, .031)
        for p in path:
            shell.pair('chrome', drawn([p + [-.004, -.018, 0], p + [.009, .018, .003]], box_line(.004, .015), (0, 0, 1)))
        shell.pair('lens_clear', drawn(path, box_line(.01, .037, .004)))
    else:
        shell.pair('light_head', drawn(guide(shell, [(.533, .779), (.746, .814), (.876, .842)], -1, .032), box_line(.022, .031)))
    cover = shell.panel('lamp_cover', f.fog, -.001, 0)
    shell.pair('lamp_housing', cover.sheet(-.029))
    turn(shell, drawn(guide(shell, [(.627, .452), (.692, .443), (.726, .442)], -1, .012), box_line(.018, .018, .004, 1)))
    fog = guide(shell, [(.73, .446), (.81, .446), (.924, .457)], -1, .017)
    shell.pair('light_head', drawn(fog, box_line(.019, .009, .003, 1)))
    if shell.fine:
        shell.pair('chrome', drawn(fog - [0, .005, 0], box_line(.02, .003)))
        for p in fog[-5:]:
            shell.pair('reflector', placed(turned([(.012, -.01), (.012, .008), (.01, .006), (.006, -.006), (0, -.009)], 12), p, (.693, 0, -1)))
        a = np.linspace(0, 2 * np.pi, 40, endpoint=False)
        port = end(-.464 + .03 * np.cos(a), .498 + .029 * np.sin(a), -1, -.0009)
        shell.car.add('body', 'gap', drawn(port, box_line(.0016, .0016), (0, 0, -1), closed=True))
    p = shell.panel('gap', f.intake, -.001, 0, lift=-.065 if shell.fine else -.004)
    if shell.fine:
        housing(shell, p, -.066 * p.N)
        for y, stop in ((.309, .608), (.331, .589), (.355, .565), (.376, .534)):
            slat = guide(shell, [(0, y), (stop, y)], -1, .025, .038)
            shell.pair('plastic_grain', drawn(slat, box_line(.021, .004, .001, 1), caps=False))
        for x in np.arange(.018, .602, .04):
            path = end(x, np.linspace(.295, .392 - max(0, x - .48) ** 2 * 4.7, 5), -1, .045)
            shell.pair('plastic_grain', drawn(path, box_line(.004, .016), (0, 0, 1)))
    z = np.linspace(-1.165, -.994, 14)
    path = side_path(z, .855 + (z + 1.165) * .155, -.003)
    shell.pair('plastic_smooth', drawn(path, box_line(.023, .06, .009), size=[.62, .934, 1, .95, .879, .78, .695, .562, .438, .335, .246, .171, .115, .069]))
    turn(shell, drawn(path[1:-2] + [.011, .014, 0], box_line(.005, .006, .001), size=np.linspace(1, .33, 11)))
    if shell.fine:
        shell.pair('lamp_housing', placed(turned([(.017, -.009), (.015, .005), (.012, .007), (0, .007)], 16), path[3], (.85, -.16, .6)))


def rear(shell):
    cover = shell.panel('lamp_cover', f.tail, .0006, 0)
    if shell.fine:
        housing(shell, cover, -.05 * cover.N)
    else:
        shell.pair('lamp_housing', cover.sheet(-.029))
    path = guide(shell, [(.378, 1.001), (.442, 1.06), (.481, 1.078), (.534, 1.088), (.744, 1.112), (.81, 1.108), (.836, 1.086), (.852, 1.048), (.874, .994), (.876, .985), (.837, .98), (.744, .981), (.71, .983)], 1, .015)
    n = np.c_[path[:, 0], np.zeros(len(path)), path[:, 2] - 1.25]
    thickness = np.interp(np.linspace(0, 1, len(path)), [0, .28, .64, .75, .81, 1], [.39, .741, .91, 1.61, 1.525, 1.03])
    shell.pair('light_tail', drawn(path, box_line(.019, .012, .003, 1), n, size=thickness))
    if shell.fine:
        shell.pair('lens_red', drawn(path, box_line(.023, .017, .004, 1), n, size=thickness))
        shelf = guide(shell, [(.413, 1.011), (.471, 1.035), (.684, 1.045), (.797, 1.045)], 1, .023)
        shell.pair('chrome', drawn(shelf, box_line(.021, .02, .004)), drawn(shelf + [0, -.019, 0], box_line(.015, .003)))
        shell.pair('lens_clear', drawn(shelf + [.007, 0, .006], box_line(.018, .021, .005)))
        shell.pair('gap', drawn(guide(shell, [(.661, .981), (.677, 1.054), (.693, 1.124)], 1, .001), box_line(.009, .05), (0, 0, 1)))
    turn(shell, drawn(guide(shell, [(.695, 1.045), (.817, 1.048)], 1, .014), box_line(.016, .01)))
    shell.pair('light_reverse', drawn(guide(shell, [(.493, 1.033), (.649, 1.045)], 1, .014), box_line(.011, .011)))
    shell.pair('light_brake', drawn(guide(shell, [(.747, 1.093), (.786, 1.094), (.824, 1.078)], 1, .023), box_line(.013, .016)))
    side = guide(shell, [(.918, 1.044), (.96, 1.048), (1.039, 1.065)], 1, .015)
    shell.pair('light_brake', drawn(side, box_line(.02, .042), size=np.linspace(1, .27, len(side))))
    reflect = guide(shell, [(.414, .475), (.557, .469), (.635, .453), (.696, .437)], 1, -.004)
    shell.pair('light_brake', drawn(reflect, box_line(.01, .023, .004, 1)))
    shell.pair('lens_red', drawn(reflect, box_line(.014, .026, .004, 1)))
    x = np.linspace(0, .204, 12)
    shell.pair('light_brake', drawn(end(x, 1.29, 1, .028), box_line(.015, .012), caps=False))
    x = np.linspace(0, .811, 36 if shell.fine else 14)
    h = ss(.535, .822, x)
    z = 2.266 - .15 * x ** 2 - .135 * h
    p = trace(np.c_[x, np.zeros(len(x)), z], (0., 1., 0.), .86, 1.338)
    section = [(-.041, -.003), (-.036, .007), (.013, .026), (.062, .038), (.078, .041), (.083, .039), (.079, .032), (.059, .019), (.012, -.001)]
    shell.pair('carbon', drawn(p, section, size=1 - .957 * h, caps=False))


def fittings(car, fine):
    car.add('body', 'chrome', emblem(.104, bonnet), emblem(.093, lambda x, y, h: end(x, 1.118 + y, 1, -.0017 - h)))
    if fine:
        car.add('body', 'chrome', letters(DUAL, .012, .018, lambda x, y: end(.499 + x, .783 + y, 1, -.0016)))
        x = np.linspace(.409, .588, 13)
        car.add('body', 'caliper_red', drawn(end(x, .771, 1, -.0017), box_line(.002, .003)))
    for key, y, z, sign, tilt in (('front', .534, -2.366, -1, -.104), ('rear', .86, 2.246, 1, -.33)):
        normal = unit(np.array([[0, -tilt * sign, sign]]))[0]
        up = np.array([0, sign * normal[2], -sign * normal[1]])
        centre = np.array([0, y, z])
        car.node('plate_' + key, parent='body')
        car.add('body', 'plastic_smooth', drawn([centre - normal * .071, centre], box_line(.319, .166, .012)))
        a, b = box_line(.3048, .1524, .005).T
        car.add('plate_' + key, 'plate', lid(centre + normal * .001 + np.outer(a, [sign, 0, 0]) + np.outer(b, up), normal))


def plate_uv(v):
    back = v[:, 2] > 0
    u = (np.where(back, 1, -1) * v[:, 0] / .3048 * .9985 + .5 + back) / 2
    return np.c_[u, (v[:, 1].max() - v[:, 1]) / np.ptp(v[:, 1])].astype('f')
