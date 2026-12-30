"""Build the ESPAÑAVUELO fastback exterior. blender -b --factory-startup -P tools/cars/own/body.py -- OUT.glb [--mid]"""
import sys
from pathlib import Path
from time import monotonic
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import body_form as B
import body_wheel as W
from body_skin import Skin, both, either
from body_lamps import lamps
from badges import badges
from body_trim import inlet, wipers
from body_make import Pile, box_line, drawn, grid, join, lid
import body_doors as D
from performance import spoiler


def cut(*conditions, r=.003):
    return lambda p: both(*(g(p) for g in conditions), r=r)


def outside(g):
    return lambda p: -g(p)


def region(g, low, high):
    return lambda p: np.maximum(g(p), np.maximum(low - p[:, 1], p[:, 1] - high))


def surface(h):
    return Skin(B.body).net((-.1, .05, -2.6), (1.1, 1.65, 2.6), h)


class Shell:
    def __init__(self, car, fine):
        self.car, self.fine = car, fine
        self.skin = surface(.050 if fine else .12)
        self.skin.refine(bend=2 if fine else 7.5, off=.0004 if fine else .004, least=.006 if fine else .0145, most=.085 if fine else .18)
        if fine:
            self.skin.refine(bend=.65, most=.05, where=lambda p: (p[:, 0] > .73) & (np.abs(p[:, 2]) < 1.45) & (p[:, 1] < 1.03))
            self.skin.refine(most=.016, where=lambda p: either(B.grip_r(p), B.grip_f(p), B.reflex(p)) < .023)
        self.inner = surface(.095) if fine else self.skin
        self.front, self.rear = D.Door(self, 'f'), D.Door(self, 'r')

    def pair(self, mat, *pieces):
        self.car.both('body', mat, *pieces)

    def panel(self, mat, g, w=.0036, edge=.0019, deep=.014, lift=0, coarse=False, mount=None):
        s = self.inner if coarse else self.skin
        detailed = self.fine and not coarse
        p = s.part(g, w=w, least=.004 if detailed else .012, fit=.00020 if detailed else .0012)
        (mount or self).pair(mat, p.solid(edge, deep, steps=1, lift=lift) if detailed and edge else p.sheet(lift))
        return p

    def press(self):
        no = outside
        top, hood = region(B.top_all, .7, 2), region(B.hood, .54, 2)
        above = no(B.sill_line)
        fr, side = B.front_part, B.dlo
        if self.fine:
            splitter = lambda p: np.maximum(B.NOSE(p)[0] - .596, p[:, 1] - .244)
            panels = [cut(hood, fr, no(top)),
                      cut(B.nose_part, no(hood), no(B.lamp), no(B.arch), no(B.floor), no(B.intake), no(splitter)),
                      cut(fr, no(D.FRONT), no(hood), no(B.nose_part), no(B.lamp), no(B.arch), above, no(top)),
                      cut(no(fr), no(D.FRONT), no(D.REAR), no(side), no(top), no(B.arch), no(B.boot), no(B.tail_part), no(B.tail_lamp), above),
                      cut(B.boot, no(B.tail_lamp)),
                      cut(B.tail_part, no(B.arch), no(B.floor), no(B.diffuser), no(B.reflex)),
                      cut(B.sill_line, no(B.floor), no(B.arch), lambda p: np.abs(p[:, 2]) - 1.2)]
            for g in panels: self.panel('paint', g)
        else:
            self.panel('paint', cut(no(top), no(side), no(D.FRONT), no(D.REAR), no(B.arch), no(B.floor), no(cut(B.lamp, no(hood))), no(B.tail_lamp), no(B.diffuser), no(B.intake)), 0)
        self.front.press(cut(D.FRONT, no(side), no(top)), B.grip_f)
        self.rear.press(cut(D.REAR, no(side), no(top)), B.grip_r)
        D.jambs(self)
        self.panel('plastic_grain', cut(B.floor, no(B.arch)), 0, 0, coarse=True)
        self.panel('plastic_smooth', cut(B.diffuser, B.tail_part, no(B.floor), no(B.arch)), 0, 0)
        if self.fine:
            clear = cut(no(B.arch), no(side), no(top), no(D.FRONT), no(D.REAR), no(B.lamp), no(B.tail_lamp), no(B.intake))
            self.panel('gap', clear, 0, 0, lift=-.045, coarse=True)
        for axle in B.AXLES:
            a = np.linspace(-.45, np.pi + .45, 53 if self.fine else 19)
            yz = np.c_[B.HUB + (B.ARCH + .001) * np.sin(a), axle + (B.ARCH + .001) * np.cos(a)]
            rim = B.wide(*yz.T) - .009 - np.maximum(0, .225 - yz[:, 0]) * 2.4
            slices = [np.c_[x, yz] for x in (rim, np.full(len(a), .419))]
            self.pair('plastic_grain', grid(slices), lid(slices[1], (1, 0, 0)))

    def windows(self):
        roof = region(B.top_glass, .72, 2)
        self.panel('plastic_smooth', cut(region(B.cowl, .7, 2), outside(roof)), .0002, 0, lift=-.004)
        D.windows(self, self.front, self.rear)
        if not self.fine:
            self.panel('plastic_grain', B.intake, -.002, 0, lift=-.003)
            self.panel('glass_roof', roof, 0, 0)
            return
        panes = [cut(region(B.between(a + .032, b - .032, .027), .7, 2), roof) for a, b in (B.SCREEN, B.ROOF, B.REAR)]
        for g, mat in zip(panes, ('glass_clear', 'glass_roof', 'glass_tinted')):
            self.panel(mat, g, -.001, 0)
        self.panel('frit', cut(roof, *(outside(g) for g in panes)), -.001, 0, lift=-.0018)
        wipers(self)

    def lamps(self):
        lamps(self, cut(B.lamp, outside(B.hood)))


def plates(car):
    for name, y, z, sign, slope in [('front', .514, -2.371, -1, -.21), ('rear', .72, 2.287, 1, -.32)]:
        normal = np.array([0, -slope * sign, sign]); normal /= np.linalg.norm(normal)
        centre = np.array([0, y, z]); up = np.array([0, sign * normal[2], -sign * normal[1]])
        car.node('plate_' + name, parent='body')
        car.add('body', 'plastic_smooth', drawn([centre - normal * (.062 if sign < 0 else .030), centre], box_line(.53, .121, .008)))
        a, b = box_line(.520, .111).T
        car.add('plate_' + name, 'plate', lid(centre + normal * .001 + np.outer(a, [sign, 0, 0]) + np.outer(b, up), normal))


def plate_uv(V):
    """The two halves of the existing plate atlas. Blender reverses v on export; the canvas material wants v = 1 at the top."""
    back = V[:, 2] > 0
    u = (np.where(back, 1, -1) * V[:, 0] / .520 * .9985 + .5 + back) / 2
    v = (V[:, 1].max() - V[:, 1]) / np.ptp(V[:, 1])
    return np.c_[u, v].astype('f')


def wheels(car, fine):
    spin = W.warp(fine)
    for i, axle in enumerate(B.AXLES):
        brake = W.brakes(fine, i)
        tyre = W.tyre(fine, i)
        if fine: tyre = join(tyre, W.raised_ribs(i))
        for side in (-1, 1):
            key = 'fr'[i] + ('l' if side < 0 else 'r')
            hub, rotor = 'hub_' + key, 'spin_' + key
            car.node(hub, (side * (.792 if not i else .775), B.HUB, axle))
            car.node(rotor, parent=hub)
            for mat, mesh in brake.items():
                car.add(hub, mat, W.facing(W.leaning(mesh, side * (1.47 if not i else -1.47)), side, i))
            for mat, mesh in spin.items(): car.add(rotor, mat, W.facing(mesh, side, i))
            car.add(rotor, 'tyre', W.facing(tyre, side))


def build(path, fine):
    start = monotonic()
    car = Pile()
    car.node('body')
    shell = Shell(car, fine)
    shell.press()
    shell.windows()
    shell.lamps()
    D.mirrors(shell, shell.front)
    spoiler(shell)
    if fine:
        inlet(shell)
        badges(car)
    plates(car)
    wheels(car, fine)
    per_node = car.count().values()
    triangles = sum(sum(node.values()) for node in per_node)
    meshes = sum(len(node) for node in per_node)
    limit, groups = (340000, 98) if fine else (52000, 70)
    if triangles > limit or meshes > groups:
        raise ValueError(f'Exterior exceeds its budget: {triangles}/{limit} triangles, {meshes}/{groups} meshes')
    print(f'{triangles} triangles before welding, {meshes} mesh instances', flush=True)
    car.write(str(Path(path).resolve()), uv={'plate': plate_uv})
    print('Wrote', path, round(monotonic() - start, 1), flush=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    build(next(a for a in args if a != '--mid'), '--mid' not in args)
