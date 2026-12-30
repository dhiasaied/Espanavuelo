import numpy as np
import plaid_s_form as form
from badges import emblem, letters, WORD
from body_make import box_line, crease, drawn, grid, lid, mirrored, placed, turned
from body_skin import ss
from cabin_kit import through, oval


def hit(origin, ray, lo, hi):
    p, ray = np.broadcast_arrays(origin, ray)
    lo, hi = np.full(len(p), lo, float), np.full(len(p), hi, float)
    for _ in range(17):
        d = (lo + hi) / 2
        inside = form.surface(p + ray * d[:, None]) < 0
        lo[inside], hi[~inside] = d[inside], d[~inside]
    return p + ray * lo[:, None]


def end(x, y, sign, depth=0):
    x, y = np.broadcast_arrays(x, y)
    return hit(np.c_[x, y, np.zeros_like(y)], [0, 0, sign], 1.53, 2.58) - [0, 0, sign * depth]


def guide(coords, sign, depth, step=.018):
    q = np.array(coords)
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    t = np.unique(np.r_[l, np.arange(.5 * step, l[-1] - .003, step)])
    a, y = (np.interp(t, l, c) for c in q.T)
    ray = np.c_[np.sin(a), np.zeros_like(y), sign * np.cos(a)]
    return hit(np.c_[np.zeros_like(y), y, np.full_like(y, 1.25 * sign)], ray, .452, 1.52) - ray * depth


def bucket(s, opening, sign, depth, cover):
    p = s.skin.part(opening, least=.004, fit=.00032 if s.fine else .0012)
    if cover:
        s.add('body', cover, p.sheet(.0001))
    v = p.V
    axis = v - [0, 0, 1.25 * sign]
    axis[:, 1] = 0
    back = v - depth * axis / np.linalg.norm(axis, axis=1, keepdims=True)
    a, b = p.edge.T
    n = len(v)
    s.add('body', 'lamp_housing' if cover else 'gap', crease(np.vstack([v, back]), np.vstack([np.c_[a, b, a + n], np.c_[b, b + n, a + n], p.T + n])))


def signal(s, mesh):
    s.car.add('body', 'light_turn_r', mesh)
    s.car.add('body', 'light_turn_l', mirrored(mesh))


def lamps(s):
    bucket(s, form.head, -1, .099, 'lamp_cover')
    bucket(s, form.tail, 1, .058, 'lens_red')
    step = .013 if s.fine else .039
    top = guide([(.384, .638), (.445, .67), (.54, .699), (.647, .724), (.741, .742), (.825, .752), (.858, .751), (.859, .737), (.844, .707), (.825, .68), (.796, .664), (.756, .652), (.707, .642), (.66, .645)], -1, .013, step)
    a = form.angle(top, -1)
    size = np.interp(a, [.384, .503, .76, .86], [.44, .7, .85, 1.09])
    s.add('body', 'light_day', drawn(top, box_line(.012, .018, .003, 1), size=size))
    bottom = guide([(.414, .627), (.487, .631), (.587, .641), (.646, .648)], -1, .021)
    s.add('body', 'satin', drawn(bottom, box_line(.011, .004)))
    for x, y, r in ((.606, .665, .022), (.692, .681, .026), (.757, .693, .026)):
        center = end(x, y, -1, .05)[0]
        for mat, section in [('reflector', [(1.2, -1), (1.21, 0), (1, .04), (.8, -.41), (.62, -.47)]), ('light_head', [(.86, -.46), (.77, -.15), (.45, .05), (0, .13)])]:
            s.add('body', mat, placed(turned(np.array(section) * r, 20 if s.fine else 10), center, (.12, .09, -1)))
    if s.fine:
        signal(s, drawn(guide([(.747, .716), (.799, .728), (.833, .733)], -1, .024), box_line(.012, .01, .003, 1)))
        for i in range(7):
            a = .466 + i * .041
            s.add('body', 'lamp_housing', drawn(guide([(a, .647 + .003 * i), (a + .016, .66 + .005 * i)], -1, .023), box_line(.008, .004), (0, 0, 1)))
    tail = guide([(.37, .842), (.396, .893), (.439, .908), (.533, .921), (.666, .929), (.729, .925), (.767, .914), (.789, .898), (.791, .877), (.782, .857), (.767, .851), (.693, .85), (.549, .85), (.378, .846)], 1, .015, step)
    radial = tail * [1, 0, 1] - [0, 0, 1.25]
    s.add('body', 'light_tail', drawn(tail, box_line(.014, .012, .003, 1), radial, size=np.interp(form.angle(tail, 1), [.36, .691, .794], [.72, 1, 1.32])))
    s.add('body', 'light_brake', drawn(guide([(.425, .881), (.612, .894), (.76, .89)], 1, .025), box_line(.011, .027, .003, 1)))
    s.add('body', 'light_reverse', drawn(guide([(.402, .83), (.53, .831)], 1, .011), box_line(.01, .012)))
    signal(s, drawn(guide([(.554, .83), (.767, .831), (.875, .833), (.958, .839)], 1, .014), box_line(.011, .011, .002, 1)))
    s.add('body', 'light_tail', drawn(guide([(.873, .86), (.922, .857), (.976, .849)], 1, .012), box_line(.01, .009)))
    s.add('body', 'light_brake', drawn([[0, .995, 2.085], [.245, .995, 2.069]], box_line(.012, .013, .003)))


def fascia(s):
    bucket(s, form.inlet, -1, .072, None)
    bucket(s, form.corner, -1, .033, None)
    s.add('body', 'plastic_smooth', drawn(guide([(.797, .274), (.801, .341), (.805, .405)], -1, .009), box_line(.021, .015, .003), (1, 0, 0)))
    path = guide([(.59, .391), (.675, .4), (.733, .406)], -1, .013)
    s.add('body', 'light_day', drawn(path, box_line(.012, .012, .002, 1), size=np.linspace(.35, 1.2, len(path))))
    signal(s, drawn(guide([(.657, .411), (.768, .425)], -1, .012), box_line(.01, .008)))
    if s.fine:
        for y in np.linspace(.253, .337, 5):
            path = guide([(0, y), (.238, y), (.49 - (y - .236) * .81, y)], -1, .042, .046)
            s.add('body', 'plastic_grain', drawn(path, box_line(.025, .006)))
        for x in np.linspace(.046, .49, 6):
            s.add('body', 'plastic_grain', drawn(end(x, [.239, .351 - .23 * max(x - .41, 0)], -1, .04), box_line(.04, .009), (1, 0, 0)))
        for x, y in ((.36, .433), (.763, .521)):
            p = end(x, y, -1)[0]
            s.add('body', 'plastic_smooth', placed(turned([(.01, -.003), (.01, .0003), (.008, .0003)], 16), p, (.65 * x, -.07, -1)))
    splitter = guide([(0, .203), (.522, .203), (.701, .191), (.8, .203), (.837, .23)], -1, -.002, .023)
    s.add('body', 'plastic_smooth', drawn(splitter, box_line(.047, .013, .004), size=np.interp(form.angle(splitter, -1), [0, .5, .76, .84], [.67, .74, 1, .12])))
    rear = guide([(0, .339), (.307, .334), (.433, .295), (.615, .276)], 1, -.002, .031)
    s.add('body', 'plastic_smooth', drawn(rear, box_line(.029, .028, .009)))
    s.add('body', 'light_tail', drawn(guide([(.454, .393), (.554, .392), (.64, .37)], 1, -.002), box_line(.009, .012, .003)))
    x = np.linspace(0, .706, 39 if s.fine else 18)
    blade = np.c_[x, 1.068 - .024 * x ** 2, 2.404 - .238 * x ** 3]
    s.add('body', 'carbon', drawn(blade, [(-.043, -.012), (.049, -.018), (.072, .011), (.064, .018), (.021, .005), (-.046, -.006)], size=1 - .93 * ss(.578, .715, x), caps=False))


def badges(s):
    x = np.linspace(0, .442, 52 if s.fine else 15)
    lower = .594 + .006 * x - .065 * np.exp(-(x / .051) ** 2) + .008 * ss(.38, .447, x)
    upper = .637 - .03 * (x / .442) ** 2.2
    s.add('body', 'frit', grid([end(x, (1 - t) * lower + t * upper, -1, -.004) for t in np.linspace(0, 1, 8 if s.fine else 3)]))
    s.car.add('body', 'chrome', emblem(.083, lambda x, y, h: end(-x, .578 + y, -1, -.007) - np.array([0, 0, h])))
    x = np.linspace(0, .431, 23)
    s.add('body', 'frit', grid([end(x, y, 1, -.004) for y in (.844, .862, .876, .891)], flip=True))
    if s.fine:
        s.car.add('body', 'chrome', letters(WORD, .021, .094, lambda x, y: end(x, .867 + y, 1, -.008)))
        s.car.add('body', 'frit', drawn(end(np.linspace(.453, .568, 11), .759, 1, -.005), box_line(.011, .053, .004)))
        for i, mat in enumerate(['satin', 'caliper_red', 'alloy', 'steel']):
            for k in (-1, 1):
                x = np.linspace(.46, .562, 17)
                y = .759 + k * (.002 + np.abs(x - .511) * .34) * (1 - i * .24)
                s.car.add('body', mat, drawn(end(x, y, 1, -.012), box_line(.003, .0022)))


def plates(car):
    for label, y, z, sign, slope in [('front', .465, -2.516, -1, -.115), ('rear', .758, 2.391, 1, -.147)]:
        normal = np.array([0, -slope * sign, sign]) / np.hypot(slope, 1)
        center = np.array([0, y, z])
        up = np.array([0, sign * normal[2], -sign * normal[1]])
        car.node('plate_' + label, parent='body')
        car.add('body', 'plastic_smooth', drawn([center - normal * .045, center], box_line(.53, .121, .008)))
        a, b = box_line(.520, .111).T
        car.add('plate_' + label, 'plate', lid(center + normal * .001 + np.outer(a, [sign, 0, 0]) + np.outer(b, up), normal))


def plate_uv(v):
    rear = v[:, 2] > 0
    u = (np.where(rear, 1, -1) * v[:, 0] / .520 * .9985 + .5 + rear) / 2
    return np.c_[u, (v[:, 1].max() - v[:, 1]) / np.ptp(v[:, 1])].astype('f')


def mirrors(s):
    n = 36 if s.fine else 16
    angle = np.arange(n) * 2 * np.pi / n
    def oval(v):
        return np.sign(v) * np.abs(v) ** .68
    x, y = oval(np.cos(angle)), oval(np.sin(angle))
    def cap(section):
        rings = [np.c_[.103 * x * r, (.059 * y * (1 - .184 * x) - .009 * x) * r, np.full(n, d)] for r, d in section]
        return placed(grid(rings, around=True, flip=True, sharp=51), (.995, .993, -.498), (-.31, .052, 1))
    s.add('f', 'paint', cap([(0, -.127), (.36, -.119), (.67, -.101), (.83, -.082), (.95, -.05), (1, -.015)]))
    s.add('f', 'plastic_smooth', cap([(1, -.015), (1.013, -.004), (.989, .006), (.939, .008), (.899, -.003)]))
    s.add('f', 'plastic_smooth', drawn([(.833, .936, -.668), (.881, .934, -.639), (.928, .946, -.606), (.959, .958, -.584)], box_line(.091, .037, .016), size=[1.29, .89, .93, 1.34]))
    v, nrm, tri = cap([(.914, -.003), (.53, -.0009), (0, .0005)])
    glass = v - form.HINGES['f'], nrm, tri
    s.car.add('door_fr', 'mirror_glass_r', glass)
    s.car.add('door_fl', 'mirror_glass_l', mirrored(glass))
    z = np.linspace(-1.238, -1.032, 15)
    y = .748 + .162 * (z + 1.238)
    path = np.c_[form.wide(y, z) + .002, y, z]
    s.add('body', 'frit', drawn(path, box_line(.02, .057, .008), size=np.interp(z, [-1.238, -1.192, -1.169, -1.036], [.16, 1.08, .908, .07])))
    signal(s, drawn(path[5:-2] + [.011, .002, 0], box_line(.005, .006, .001)))
    s.add('body', 'mirror', placed(turned([(.012, -.006), (.012, .002), (0, .003)], 16), path[4] + [.012, 0, 0], (.91, .21, .53)))


def wipers(s):
    for x1, x2, offset in [(-.67, .064, .035), (-.021, .66, .006)]:
        x = np.linspace(x1, x2, 27)
        z = -1.146 + offset + .331 * x ** 2
        p = hit(np.c_[x, np.zeros_like(x), z], [0, 1, 0], .72, 1.2)
        s.car.add('body', 'rubber', drawn(p + [0, .006, 0], box_line(.014, .012, .004)))
        s.car.add('body', 'plastic_smooth', drawn(p[4:25] + [0, .013, 0], box_line(.016, .009, .003), size=np.linspace(.38, 1, 21)))


def door_fittings(s, node):
    front = node == 'f'
    y0, z0 = (.856, .007) if front else (.912, 1.028)
    t = np.linspace(-1, 1, 19 if s.fine else 6)
    y, z = y0 + .009 * t, z0 + .112 * t
    path = np.c_[form.wide(y, z) + .002, y, z]
    taper = np.interp(t, [-1, -.88, -.53, .87, 1], [.25, .79, 1, 1, .41])
    s.add(node, 'gap', drawn(path, box_line(.008, .041, .003), size=taper))
    s.add(node, 'alloy_dark', drawn(path[1:-1] + [.004, 0, .001], box_line(.007, .031, .003), size=taper[1:-1]))
    if not s.fine:
        return
    z1, z2, height = (-.809, .179, .919) if front else (.242, 1.206, .951)
    z = np.linspace(z1, z2, 31)
    y = height + (z - z1) * (.036 if front else .054)
    s.add(node, 'rubber', drawn(np.c_[form.wide(y, z) - .021, y, z], box_line(.038, .017, .006)))
    for mat, w, h, x, dy in [('dash_soft', .078, .08, .793, -.059), ('carbon', .058, .047, .787, -.115), ('satin', .023, .004, .758, -.137)]:
        s.add(node, mat, drawn(np.c_[x - .018 * np.sin(np.linspace(0, np.pi, len(z))), y + dy, z], box_line(w, h, min(w, h) * .32), size=.745 + .255 * np.sin(np.linspace(0, np.pi, len(z)))))
    width = .832 if front else .641
    z = np.linspace(z1 + .075, z1 + width, 16)
    panel = np.c_[.794 - .02 * np.sin(np.linspace(0, np.pi, len(z))), .633 + .03 * (z - z1), z]
    s.add(node, 'fabric', drawn(panel, box_line(.065, .277, .032), size=.61 + .39 * np.sin(np.linspace(0, np.pi, len(z)))))
    dy = height - .92
    pull = np.array([(.788, .686, .166), (.75, .698, .19), (.725, .655, .237), (.706, .576, .376), (.711, .563, .478), (.712, .567, width - .121), (.785, .592, width)])
    pull[:, 2] += z1
    pull[:, 1] += dy
    path = through(pull, np.linspace(0, len(pull) - 1, 40))
    s.add(node, 'leather', drawn(path, oval(.047, .031, 14, 3.2), up=(1, 0, 0)))
    s.add(node, 'fabric', drawn(path[5:-4] - [.031, 0, 0], oval(.0015, n=5), up=(1, 0, 0)))
    switch = [(.691, .616 + dy, z1 + x) for x in (.438, .618)]
    s.add(node, 'plastic_smooth', drawn(switch, box_line(.042, .018, .006)))
    for z in ((.462, .499, .536, .573) if front else (.491,)):
        s.add(node, 'satin', drawn([(.69, .626 + dy, z1 + z), (.69, .628 + dy, z1 + z + .021)], box_line(.021, .005, .002)))
    storage = np.array([(.81, .398, .077), (.762, .388, .113), (.737, .386, .207), (.744, .392, width - .086), (.811, .422, width)])
    storage[:, 2] += z1
    s.add(node, 'plastic_grain', drawn(storage, box_line(.029, .085, .014)))
    s.add(node, 'rubber', drawn(storage[1:-1] + [.024, .023, 0], box_line(.039, .026, .011)))
    s.add(node, 'frit', placed(turned([(.059, 0), (.061, .003), (.056, .008), (0, .01)], 29), (.774, .505, z1 + .138), (-1, 0, 0)))
    s.add(node, 'satin', placed(turned([(.06, .005), (.057, .008), (.055, .007)], 29), (.774, .505, z1 + .138), (-1, 0, 0)))
    edge = .209 if front else 1.043
    lock = [[x, .612, edge + .003] for x in (.833, .902)]
    s.add(node, 'plastic_grain', drawn(lock, box_line(.012, .082, .004)))
    s.add(node, 'gap', drawn([(.834, .612, edge + .01), (.875, .612, edge + .01)], box_line(.009, .034, .004)))
    s.add(node, 'steel', drawn([(.847, .606, edge + .017), (.869, .619, edge + .017)], box_line(.006, .008, .002)))
    for y in (.582, .642):
        s.add(node, 'satin', placed(turned([(.004, -.003), (.004, .001), (0, .001)], 10), (.888, y, edge + .01), (0, 0, 1)))


def build(s):
    lamps(s)
    fascia(s)
    badges(s)
    plates(s.car)
    mirrors(s)
    for k in ('f', 'r'):
        door_fittings(s, k)
    if s.fine:
        wipers(s)
