import numpy as np
import body_wheel as wheel
from badges import emblem, letters, WORD
from body_make import grid, join, placed, turned
from body_skin import unit
from performance_y_form import AXLES


def tire(fine, radius, width):
    v, n, t = join(wheel.tyre(True), wheel.raised_ribs()) if fine else wheel.tyre(False)
    r = np.linalg.norm(v[:, :2], axis=1)
    bead = r.min()
    slope = (radius - .269) / (r.max() - bead)
    radial = .269 + (r - bead) * slope
    lateral = width / v[:, 2].max()
    v[:, :2] *= (radial / r)[:, None]
    v[:, 2] *= lateral
    n[:, :2] /= slope
    n[:, 2] /= lateral
    return v, unit(n), t


def turbine(fine, width):
    spokes = []
    section = [(-1., -.021), (-1., -.003), (-.94, -.0009), (-.81, .0), (-.1, .0012), (.58, .0013), (.88, .0002), (.98, -.001), (1., -.003), (.95, -.027), (.6, -.037), (-.6, -.037)]
    radii = [(.061, .003, .307, .074), (.069, 0, .224, .076), (.078, .006, .148, .077),
             (.103, .023, .149, .085), (.139, .04, .154, .102), (.174, .069, .159, .118),
             (.205, .119, .173, .126), (.231, .172, .185, .129), (.251, .252, .211, .13), (.265, .301, .246, .129)]
    if not fine:
        section = [section[i] for i in (0, 2, 5, 8, 9)]
        radii = [radii[i] for i in (0, 2, 4, 6, 8, 9)]
    u, depth = np.array(section).T
    for a in np.arange(10) * np.pi * .2:
        rows = []
        for r, bend, half, h in radii:
            angle = a + bend + half * u
            z = width / .1275 * h + depth - (u + 1.) * .013 * np.clip((r - .114) / .123, 0, 1) ** 2
            rows.append(np.c_[r * np.cos(angle), r * np.sin(angle), z])
        spokes.append(grid(rows, around=True, sharp=53))
    return join(*spokes)


def wheel_face(fine, width):
    if not fine:
        lip = turned([(.275, -width), (.279, width), (.261, width), (.251, -width)], 32)
        hub = turned([(.072, .029), (.074, .076), (0, .094)], 20)
        return join(lip, hub, turbine(False, width))
    count = 80
    lip = turned([(.275, -width * .951), (.278, -width * .978), (.28, -width * .978), (.279, -width * .948), (.272, -width * .913), (.2715, width * .83), (.278, width * .945), (.279, width), (.277, width * 1.014), (.263, width * 1.014), (.259, width), (.258, width * .951), (.256, width * .38), (.251, width * .26), (.251, -width * .926), (.262, -width * .962)], count, sharp=46)
    hub = turned([(.070, .022), (.076, .059), (.074, .076), (.069, .077), (.062, .077), (.061, .075), (.060, .078), (.056, .079), (.053, .088), (.032, .09), (.024, .093), (0, .094)], count)
    pieces = [lip, hub, turbine(True, width)]
    for a in np.arange(12) * np.pi / 6:
        ring = np.linspace(a - .176, a + .176, 5)
        pieces.append(grid([np.c_[r * np.cos(ring), r * np.sin(ring), np.full(5, z)] for r, z in ((.034, .089), (.04, .0912), (.054, .0895), (.056, .078))]))
    valve = turned([(.007, -.018), (.0062, .006), (.0048, .009), (0, .009)], 12)
    pieces.append(placed(valve, (.211, .128, width * .645), (-.4, -.21, 1)))
    return join(*pieces)


def wheels(car, fine):
    for i, (z, r, track, _) in enumerate(AXLES):
        width = .1275 + i * .01
        pieces = {'tyre': tire(fine, r, width), 'alloy_dark': wheel_face(fine, width), 'disc': wheel.disc(fine)}
        if fine:
            pieces['satin'] = emblem(.034, lambda x, y, h: np.c_[x, y, .0946 + h - 1.2 * (x * x + y * y)])
        for s in (-1, 1):
            key = 'fr'[i] + ('l' if s < 0 else 'r')
            hub, rotor = 'hub_' + key, 'spin_' + key
            car.node(hub, (s * track, r, z))
            car.node(rotor, parent=hub)
            for mat, mesh in pieces.items():
                car.add(rotor, mat, wheel.facing(mesh, s))
            angle = s * (1.45 if not i else -1.35)
            car.add(hub, 'caliper_red', wheel.facing(wheel.leaning(wheel.caliper(fine, rear=bool(i)), angle), s))
            if fine:
                script = letters(WORD, .0076, .024, lambda x, y: np.c_[x, y + .158, .0436 - 1.4 * x * x])
                car.add(hub, 'chrome', wheel.facing(wheel.leaning(script, angle), s))
