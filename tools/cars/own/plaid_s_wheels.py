import numpy as np
import body_wheel as wheel
from badges import emblem
from body_make import grid, join, lid, turned
from plaid_s_form import AXLES, RADII, TRACK


def tyre(radius, width, fine):
    z = width / 2
    side = [(.265, z - .016), (.272, z - .005), (.277, z - .002), (.282, z - .002), (.292, z), (.318, z), (radius - .022, z - .003), (radius - .012, z - .008), (radius - .006, z - .016)]
    if not fine:
        side = side[::2]
    tread = [(radius - .002, -.78 * z)]
    if fine:
        for f in (-.58, -.21, .21, .58):
            c = f * z
            r = radius - .002 * f ** 2
            tread.extend([(r, c - .0055), (r - .007, c - .004), (r - .007, c + .004), (r, c + .0055)])
    tread.append((radius - .002, .78 * z))
    profile = [(r, -w) for r, w in side] + tread + side[::-1]
    parts = [turned(profile, 84 if fine else 32, sharp=44)]
    if fine:
        for r in (.287, .32):
            parts.append(turned([(r + .0013, z - .001), (r, z + .0009), (r - .0013, z - .001)], 80))
        for k in range(5):
            for i in range(6):
                a = k * 2 * np.pi / 5 + i * .031
                r = np.array([.293, .304, .315])[:, None]
                theta = a + (r - .304) * 2.4 + [-.006, -.004, .004, .006]
                parts.append(grid(np.stack([r * np.cos(theta), r * np.sin(theta), np.full_like(theta, z) + [-.0004, .0008, .0008, -.0004]], -1)))
    return join(*parts)


def blade(angle, sign, depth, fine):
    stations = [(.048, .057, .018, -.035), (.079, .163, .014, -.028), (.123, .299, .015, -.013), (.19, .387, .02, -.004), (.252, .429, .026, 0), (.265, .441, .028, -.002)]
    section = [(-1, -.035), (-1, -.006), (-.91, 0), (-.43, .002), (.88, -.007), (1, -.012), (.97, -.037)]
    if not fine:
        stations, section = stations[::2], [section[i] for i in (0, 2, 4, 6)]
    row = []
    for r, arc, half, dz in stations:
        t, d = np.array(section).T
        a = angle + sign * arc + t * half / r + .042 * r
        row.append(np.c_[r * np.cos(a), r * np.sin(a), depth + dz + d])
    return join(grid(row, around=True, sharp=36), lid(row[-1], [np.cos(angle), np.sin(angle), 0]))


def arachnid(depth, fine):
    n = 72 if fine else 30
    lip = np.array([(.246, -.21), (.246, -.076), (.25, -.024), (.254, -.011), (.256, -.002), (.259, .002), (.268, .002), (.273, -.003), (.273, -.021)])
    hub = np.array([(0, -.089), (.071, -.082), (.079, -.049), (.077, -.035), (.053, -.028), (.043, -.025), (0, -.025)])
    dark = [turned(lip[::-1] + [0, depth], n), turned(hub + [0, depth], n // 2)]
    bright = []
    for k in range(5):
        a = np.pi * (.5 + k * .4)
        dark.extend(blade(a, s, depth, fine) for s in (-1, 1))
        if fine:
            r = np.linspace(.253, .2675, 5)
            angle = a + np.linspace(.433, .838, 6)[:, None]
            z = depth - .005 * (1 - ((r - .264) / .012) ** 2)
            dark.append(grid(np.stack([r * np.cos(angle), r * np.sin(angle), np.broadcast_to(z, (6, 5))], -1), flip=True))
            x, y = .059 * np.cos(a + .628), .059 * np.sin(a + .628)
            v, normals, triangles = turned([(.013, -.035), (.013, -.026), (.0115, -.024), (.01, -.026), (.01, -.030), (0, -.03)], 14)
            dark.append((v + [x, y, depth], normals, triangles))
            v, normals, triangles = turned([(.009, -.03), (.009, -.025), (.007, -.023), (0, -.023)], 6)
            bright.append((v + [x, y, depth], normals, triangles))
    dark.append(turned([(.044, depth - .031), (.042, depth - .021), (.036, depth - .020), (0, depth - .020)], 36 if fine else 16))
    bright.append(emblem(.049, lambda x, y, h: np.c_[x, y, depth - .018 + np.broadcast_to(h, x.shape)]))
    return join(*dark), join(*bright)


def build(car, fine):
    for i, z in enumerate(AXLES):
        casing = tyre(RADII[i], (.265, .295)[i], fine)
        dark, bright = arachnid((.119, .132)[i], fine)
        scale = (1.145, 1.095)[i]
        v, n, t = wheel.disc(fine)
        disc = v * [scale, scale, 1] + [0, 0, .023], n, t
        brakes = wheel.brakes(fine, i == 1)
        for side, suffix in ((1, 'r'), (-1, 'l')):
            corner = 'fr'[i] + suffix
            hub, spin = 'hub_' + corner, 'spin_' + corner
            car.node(hub, (TRACK[i] * side, RADII[i], z))
            car.node(spin, parent=hub)
            for mat, mesh in [('tyre', casing), ('alloy_dark', dark), ('satin', bright), ('disc', disc)]:
                car.add(spin, mat, wheel.facing(mesh, side))
            rot = (1.49 if not i else -1.50) * side
            for mat, (v, n, t) in brakes.items():
                part = v * [scale, scale, 1] + [0, 0, .023], n, t
                car.add(hub, mat, wheel.facing(wheel.leaning(part, rot), side))
