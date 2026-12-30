import bpy
import numpy as np
from body_make import crease, join, placed, turned
from cyberbeast_mesh import AXLES, RADIUS, X, Z, block, loft, move, panel


def repeated(piece, count, phase=0):
    return join(*(move(piece, rot=(0, 0, a)) for a in phase + np.arange(count) * (2 * np.pi / count)))


def tread():
    pieces = []
    for i, (start, end) in enumerate([(-.127, -.08), (-.078, -.028), (-.025, .025), (.028, .078), (.08, .127)]):
        for step in (0, 1):
            offset = (.004 if step else -.004) * (1 if i < 2 else -1)
            if i == 2:
                offset *= 1.6
            outline = [(-.017, start), (.017, start), (.017 + offset, (start + end) / 2), (.017 + offset * 1.6, end - .005),
                       (.010 + offset * 1.6, end), (-.017 + offset * 1.6, end), (-.017 + offset, (start + end) / 2)]
            def course(under):
                radius = lambda z: RADIUS - max(0, abs(z) - .066) ** 2 * 2.5 - under
                return [(radius(z) * np.cos(x / RADIUS), radius(z) * np.sin(x / RADIUS), z) for x, z in outline]
            tile = loft([course(.012), course(0)], X)
            pieces.append(move(tile, rot=(0, 0, (i * .27 + step) * np.pi / 35)))
    return repeated(join(*pieces), 35)


def sidewall(text, sector, width):
    letters = bpy.data.curves.new('Sidewall', 'FONT')
    letters.body = text
    letters.align_x = 'CENTER'
    letters.align_y = 'CENTER'
    letters.resolution_u = 3
    letters.extrude = .031
    obj = bpy.data.objects.new('Sidewall', letters)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.update()
    mesh = obj.to_mesh()
    mesh.calc_loop_triangles()
    vertices = np.array([v.co[:] for v in mesh.vertices])
    triangles = np.array([t.vertices[:] for t in mesh.loop_triangles])
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(letters)
    x, y, z = (vertices * (width / np.ptp(vertices[:, 0]))).T
    angle = (sector + .5) * 2 * np.pi / 7 - x / .318
    radius = .318 + y
    return crease(np.c_[radius * np.cos(angle), radius * np.sin(angle), .1385 + .18 * y + z], triangles, sharp=38)


def rubber(fine):
    line = [(.251, .112), (.258, .123), (.268, .127), (.278, .129), (.318, .138), (.355, .142), (.378, .1425), (.392, .139), (.411, .132), (.423, .121), (.432, .101), (.435, .067), (.435, .022)]
    if not fine:
        line = [(.25, .119), (.35, .1425), (.40, .14), (.437, .113), (RADIUS, .07)]
    shell = turned([(r, -z) for r, z in line] + line[::-1], 96 if fine else 32, sharp=50)
    if not fine:
        return shell
    ribs = [turned([(r - .001, h), (r, h + .0013), (r + .001, h)], 96) for r, h in ((.272, .128), (.279, .129), (.35, .142), (.39, .14))]
    lug = panel([(.382, -.014, .145), (.382, .009, .145), (.402, .012, .139), (.419, .009, .134), (.417, -.015, .134), (.398, -.010, .14)], Z, .009, .0009, False)
    scuff = panel([(.362, -.013, .144), (.362, .010, .144), (.378, .013, .144), (.378, -.010, .144)], Z, .003, .0004, False)
    lettering = [sidewall(text, sector, width) for sector, text, width in [(0, 'GOODYEAR', .168), (1, 'LT285/65R20', .131), (2, 'TERRITORY RT', .144), (4, 'WRANGLER', .17), (5, 'M+S', .052), (6, 'ALL TERRAIN', .137)]]
    return join(shell, tread(), repeated(lug, 70), repeated(scuff, 70, .021), *ribs, *lettering)


def cover(fine):
    sector = 2 * np.pi / 7
    def polygon(radius, z, angle=0, count=7):
        a = np.arange(count) * 2 * np.pi / count + angle
        return np.c_[radius * np.cos(a), radius * np.sin(a), np.full(count, z)]
    centre = loft([polygon(r, z, sector / 2) for r, z in ((.092, .124), (.09, .148), (.079, .16), (.066, .16))], Z)
    cap = panel(polygon(.061, .164, sector / 2), Z, .009, .002)
    plate = loft([polygon(.263, .119), polygon(.263, .137), polygon(.239, .147)], Z)
    wedge = np.array([(.090, .035, .159), (.258, .046, .148), (.261, -.046, .148), (.09, -.035, .159)])
    blade = loft([wedge * (1, 1.16, 1) - .018 * Z, wedge - .005 * Z, wedge * (1, .84, 1)], Z)
    edge = np.array([(.094, .046, .153), (.245, .057, .148)])
    reflect = np.array([[np.cos(sector), np.sin(sector), 0], [np.sin(sector), -np.cos(sector), 0], [0, 0, 1]])
    fin = panel(np.vstack((edge, edge[::-1] @ reflect)), Z, .013, .003)
    tab = panel([(.258, .041, .147), (.27, .046, .149), (.328, .044, .154), (.328, -.044, .154), (.27, -.046, .149), (.258, -.041, .147)], Z, .026, .004)
    dark = [centre, repeated(join(blade, fin), 7)]
    black = [plate, cap, repeated(tab, 7)]
    if fine:
        black.append(repeated(panel([(.060, -.009, .163), (.067, -.009, .163), (.067, .009, .163), (.060, .009, .163)], Z, .01, .001), 7))
        dark.append(repeated(panel([(.273, .033, .150), (.315, .033, .154), (.315, -.033, .154), (.273, -.033, .150)], Z, .004, .0015), 7))
        dark.append(turned([(.248, .12), (.254, .119), (.254, -.115), (.241, -.119), (.238, -.114), (.238, .094), (.244, .119)], 56, flip=True))
        dark.append(repeated(panel([(.034, -.021, .049), (.228, -.035, .086), (.237, .03, .086), (.05, .025, .049)], Z, .021, .003), 14))
        dark.append(turned([(0, -.076), (.079, -.076), (.088, -.06), (.088, .067), (0, .068)], 36))
    return {'plastic_smooth': join(*black), 'alloy_dark': join(*dark)}


def wheels(truck):
    fine = truck.fine
    parts = {**cover(fine), 'tyre': rubber(fine)}
    if fine:
        parts['disc'] = turned([(0, -.018), (.168, -.018), (.181, -.012), (.181, .016), (.177, .018), (0, .018)], 56)
    brake = block((.151, 0, .007), (.077, .182, .095), .023 if fine else 0)
    same = {}
    for row, axle in zip('fr', AXLES):
        for suffix, sign in [('l', -1), ('r', 1)]:
            hub, rotor = 'hub_' + row + suffix, 'spin_' + row + suffix
            truck.node(hub, (sign * .886, RADIUS, axle))
            truck.node(rotor, parent=hub)
            def facing(piece):
                return placed(piece, (0, 0, 0), X * sign)
            truck.add(hub, 'caliper', facing(move(brake, rot=(0, 0, np.pi if row == 'f' else 0))))
            if row == 'r':
                same[rotor] = 'spin_f' + suffix
            else:
                for mat, piece in parts.items():
                    truck.add(rotor, mat, facing(piece))
    return same
