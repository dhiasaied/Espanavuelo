import numpy as np
from badges import WORD, emblem, letters
from body_make import grid, join, lid, placed, turned


R = .3353
RIM = .254
PITCH = 2 * np.pi / 5


def polar(r, a, z):
    return np.stack(np.broadcast_arrays(r * np.sin(a), r * np.cos(a), z), -1)


def wheel_face(r):
    return .063 + .043 * np.clip((r - .044) / .209, 0, 1) ** .82


def fork(r):
    return np.interp(r, [.042, .054, .069, .089, .125, .19, .254], [.21, .19, .225, .273, .298, .306, .314])


def warp(fine):
    n = 80 if fine else 36
    ring = [(RIM + .011, .094), (.265, .102), (.263, .106), (RIM, .107), (.247, .103), (.238, .071), (.227, .046), (.225, -.057), (.235, -.100), (.262, -.098)]
    centre = [(.064, .034), (.063, .056), (.053, .065), (.036, .066), (.031, .064), (.029, .066), (.024, .068), (0, .068)]
    metal = [turned(ring if fine else ring[::2] + ring[-1:], n), turned(centre if fine else centre[::2] + centre[-1:], n // 2)]
    trim = [turned([(.262, .105), (.261, .107), (.255, .108), (.253, .107)], n)]
    covers = []
    for i in range(5):
        base = i * PITCH - PITCH / 4
        r = np.array([.043, .055, .068, .089, .125, .19, .233, .246, .257] if fine else [.043, .083, .154, .256])[:, None]
        width = np.interp(r, [.043, .068, .098, .233, .257], [.018, .012, .008, .0057, .0085])
        for sign in (-1, 1):
            a = base + sign * fork(r)
            section = np.array([[-1.2, -.026], [-1, -.004], [-.72, 0], [.72, 0], [1, -.004], [1.2, -.026]])
            if not fine: section = section[[0, 2, 3, 5]]
            x, z = section.T
            metal.append(grid(polar(r, a + width * x / r, wheel_face(r) + z), around=True, flip=True, sharp=28))
            highlight = .0038 / r * np.array([-.87, .87])
            trim.append(grid(polar(r, a + highlight, wheel_face(r) + .0005), flip=True))
        t = np.linspace(-1, 1, 12 if fine else 5)
        for outer in (False, True):
            inner = .204 - .028 * t if outer else .069 + .094 * ((t + 1) * .5) ** 3
            rows = np.array([0, .035, .12, .34, .64, .93, 1] if fine else [0, .32, 1])[:, None]
            radius = inner + (.252 - inner) * rows
            arc = PITCH * .5 - fork(radius) if outer else fork(radius)
            angle = base + (PITCH / 2 if outer else 0) + t * (arc - .004 / radius)
            scoop = (.023 if outer else .026) * (1 - rows) ** 2 * (.83 + .17 * t)
            height = wheel_face(radius) - .0025 - scoop - .003 * t ** 8 + .004 * rows * (1 - t ** 4)
            if fine: height[0] -= .009
            covers.append(grid(polar(radius, angle, height), flip=True))
    if fine:
        trim.append(emblem(.033, lambda x, y, h: np.c_[x, y, np.full_like(x, .0688 + h)]))
        covers.append(placed(turned([(.006, 0), (.004, .005), (.004, .023), (.005, .024), (.004, .032), (0, .033)], 10), (0, -.24, .056), (0, .72, .70), (1, 0, 0)))
    return {'alloy_dark': join(*metal), 'caliper': join(*trim), 'plastic_smooth': join(*covers), 'disc': disc(fine)}


SIDEWALL = [(.259, .095), (.264, .103), (.269, .108), (.271, .111), (.273, .111), (.275, .110), (.288, .116), (.301, .1175), (.303, .1165), (.312, .115), (.32, .109)]


def tyre(fine, rear=False):
    width = 275 / 235 if rear else 1
    side = SIDEWALL
    if not fine:
        wall = [(r, z * width) for r, z in side[::3] + [side[-1], (.3335, .086)]]
        return turned([(r, -z) for r, z in wall] + [(R, 0)] + wall[::-1], 32, sharp=60)
    crown = lambda z: R - .0016 * (z / .086) ** 2
    pitch = 48
    step = 2 * np.pi / pitch
    slot = .0017 / R
    a = (np.arange(pitch)[:, None] * step + [-slot - .0035, -slot, slot, slot + .0035]).ravel()
    deep = np.tile([0, 1, 1, 0], pitch)
    pieces = []
    for sign in (1, -1):
        wall = side[::-1] if sign > 0 else side[::3] + side[-1:]
        pieces.append(turned([(r, sign * z * width) for r, z in wall], pitch * 2 if sign > 0 else pitch, sharp=50))
        shoulder = [side[-1], (.3281, .1008), (.3321, .092), (crown(.0665), .0665), (crown(.0653), .0653)]
        rows = [polar(r - cut * deep, a + sign * lean, z * width * sign) for (r, z), cut, lean in zip(shoulder, [0, .005, .006, .006, .006], [0, .0014, .004, .0105, .011])]
        pieces.append(grid(rows, around=True, flip=sign > 0, sharp=42))
    lines = [(crown(.0653), .0653)]
    for z, w in ((.060, .0045), (.021, .0055), (-.021, .0055), (-.060, .0045)):
        lines += [(crown(z), z + w), (crown(z) - .007, z + w - .0016), (crown(z) - .007, z - w + .0016), (crown(z), z - w)]
    lines += [(crown(.0653), -.0653)]
    pieces.append(turned([(r, z * width) for r, z in lines[::-1]], pitch * 2, sharp=30))
    return join(*pieces)


def raised_ribs(rear=False):
    pieces = []
    width = 275 / 235 if rear else 1
    r = np.array([.278, .288, .300])
    z = np.interp(r, *np.array(SIDEWALL).T)
    for i in range(6):
        for j in range(7):
            a = i * np.pi / 3 + .024 * j + (r[:, None] - .288) * 2.8 + [-.006, -.003, .003, .006]
            pieces.append(grid(polar(r[:, None], a, z[:, None] * width + [-.0003, .0009, .0009, -.0003]), flip=True))
    return join(*pieces)


def disc(fine):
    section = [(0, .036), (.074, .036), (.082, .029), (.085, .004), (.098, .004), (.098, .006), (.166, .006), (.166, -.002), (.163, -.002), (.163, -.012), (.166, -.012), (.166, -.02), (.09, -.02)]
    return turned((section if fine else [section[i] for i in (0, 1, 3, 6, 11)])[::-1], 64 if fine else 24)


def caliper(fine, rear=False):
    section = np.array([(.124, .034), (.13, .0395), (.156, .0425), (.184, .038), (.1985, .027), (.204, .012), (.204, -.042), (.198, -.05), (.13, -.05), (.124, -.044)])
    if not fine: section = section[[0, 2, 5, 6, 8]]
    arc = np.radians([-36, -34, -28, -22, -20, -12, 0, 12, 20, 22, 28, 34, 36] if fine else [-36, 0, 36])
    scale = np.interp(np.abs(arc), np.radians([0, 20, 22, 33, 36]), [.93, .93, 1, 1, .82])
    mid = section.mean(0)
    rows = []
    for angle, k in zip(arc, scale):
        radius, z = (mid + (section - mid) * k).T
        rows.append(polar(radius, angle * (.76 if rear else 1), z))
    casting = [grid(rows, around=True, sharp=28), lid(rows[0], (-1, -.6, 0)), lid(rows[-1], (1, -.6, 0))]
    if not fine: return join(*casting)
    for sign in (-1, 1):
        c = polar(.15, sign * (.36 if rear else .48), .04)
        v, n, t = turned([(.009, -.006), (.009, .002), (.007, .003), (.005, .003), (.005, .004), (0, .004)], 12)
        casting.append((v + c, n, t))
    return join(*casting)


def brakes(fine, rear):
    pieces = {'caliper_red': caliper(fine, rear)}
    if fine:
        pieces['chrome'] = letters(WORD, .009, .020, lambda x, y: np.c_[x, .154 + y, np.full_like(x, .042)])
    return pieces


def facing(mesh, side, rear=False):
    v, n, t = mesh
    q = np.array([[0, 0, -side], [0, 1, 0], [side, 0, 0]])
    if rear:
        v = v * (1, 1, 1.17)
        n = n / (1, 1, 1.17)
        n = n / np.linalg.norm(n, axis=1)[:, None]
    return v @ q, n @ q, t


def leaning(mesh, angle):
    v, n, t = mesh
    c, s = np.cos(angle), np.sin(angle)
    q = np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])
    return v @ q, n @ q, t
