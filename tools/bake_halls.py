"""Bake Españavuelo's two surveyed halls from ICGC Territorial LiDAR (CC BY 4.0)."""
import argparse
from math import cos, sin, pi
from pathlib import Path

import numpy as np

import land
from hall_mesh import Mesh, Wall
from hall_roofs import DATA, ROOT, MARKET, STATION, main_roof, profile


IRON = 'paint', 0x343737
SHADE = 'matte', 0x342D29
TRIM = 'stone', 0xE2CEAF
STONE = 'stone', 0xC8AE90
BASE = 'stone', 0x99826C
GLASS = 'window', 0x52636A
BLUE = 'glass', 0x7797A6
TILE = 'roof', 0x986047
ZINC = 'roof', 0x806763


def ribs(face, section, colour):
    for a, b in zip(section, section[1:]):
        face.rail(a, b, .19, colour, .18)
    if face.mesh.near:
        for z in np.arange(section[0, 0] + .55, section[-1, 0], 1.16):
            h = np.interp(z, *section.T)
            face.panel(z - .036, z + .036, 2.8, h, colour, .13)


def doors(face, centres, width, top, depth):
    for z in centres:
        a, b = z - width / 2, z + width / 2
        face.panel(a, b, -2, top, IRON, depth)
        for x in (a + width * .25, b - width * .25):
            face.panel(x - width * .21, x + width * .21, .22, top - .12, GLASS, depth + .02)
            if face.mesh.near:
                face.panel(x - width * .21, x + width * .21, 1.65, 1.74, IRON, depth + .04)
                face.panel(x - width * .05, x + width * .05, .96, 1.34, BASE, depth + .06)


def market_front(end, roof):
    end.panel(-20.3, 18.05, -2, 2.85, SHADE, .05)
    doors(end, np.linspace(-18.1, 16, 8), 3.64, 2.6, .08)
    end.panel(-20.3, 18.05, 2.62, 2.9, IRON, .16)
    end.panel(-11.1, 9.3, 7.24, 7.5, IRON, .16)
    for a, b in zip(roof, roof[1:]):
        if min(a[1], b[1]) > 7.5:
            end.polygon([(a[0], 7.5), a, b, (b[0], 7.5)], SHADE, .065)
            end.rail((a[0], a[1] - .36), (b[0], b[1] - .36), .1, BASE, .125)
    ribs(end, roof, IRON)
    for z in (-20.15, -11.15, -6.1, -1, 4.15, 9.25, 17.9):
        top = 7.55 if -12 < z < 10 else 4.6
        end.pier(z, .34, -2, top, IRON, .24)
        if end.mesh.near:
            end.panel(z - .055, z + .055, -2, top, BASE, .26)
    if not end.mesh.near:
        return
    arc = np.linspace(0, pi, 7)
    for z in np.arange(-10.5, 9, 1.2):
        points = list(zip(z + .59 * np.cos(arc), 6.56 + .59 * np.sin(arc)))
        for a, b in zip(points, points[1:]):
            end.rail(a, b, .065, BASE, .21)
    for h in (3.14, 5.2):
        span = 18.85 if h < 4 else 10.1
        end.panel(-1 - span, -1 + span, h, h + .09, IRON, .15)


def market(points):
    roof = main_roof(points, -20.3, 18.05)
    left, right = -52.6, 52.5

    def bake(mesh):
        mesh.hall(left, right, roof, ('brick', 0x9E664C), TILE, GLASS)
        for z, h in roof[[0, -1]]:
            wall = Wall(mesh, z, np.sign(z), True)
            wall.panel(left, right, -2, 1.2, BASE, .04)
            wall.panel(left, right, 2.1, h - .18, GLASS, .06)
            wall.panel(left, right, h - .19, h, IRON, .1)
            for x in np.linspace(left + .09, right - .09, 25):
                wall.panel(x - .09, x + .09, -2, h, IRON, .11)
        market_front(Wall(mesh, left, -1), roof)
        market_front(Wall(mesh, right, 1), roof)
        for z, h in roof[[0, -1]]:
            mesh.slope(left, right, z - .12, z + .12, h + .1, h + .1, IRON)
    return bake


def bays(wall, start, end, count):
    step = (end - start) / count
    wall.panel(start, end, -.9, 1.3, BASE, .025)
    wall.panel(start, end, 5.45, 5.77, TRIM, .07)
    wall.panel(start, end, 10.57, 10.93, TRIM, .1)
    for i in range(count):
        x = start + (i + .5) * step
        for y in (1.5, 6.48):
            w = step * .24
            wall.panel(x - w, x + w, y, y + 2.95, GLASS, .055)
            if wall.mesh.near:
                wall.panel(x - w - .18, x + w + .18, y - .15, y, TRIM, .14)
                wall.panel(x - w - .18, x + w + .18, y + 2.95, y + 3.16, TRIM, .14)
                wall.panel(x - .05, x + .05, y, y + 2.95, IRON, .08)
                wall.panel(x - w, x + w, y + 2, y + 2.11, IRON, .09)
        if i and i % 3 == 0:
            x -= step / 2
            wall.pier(x, .46, -2, 10.56, TRIM, .21)


def station_front(mesh, vault):
    wall = Wall(mesh, -69.6, -1)
    ribs(wall, vault, IRON)
    wall.panel(-17.8, 17.8, -2, 6.25, STONE, .16)
    wall.panel(-17.8, 17.8, 5.75, 6.37, TRIM, .19)
    doors(wall, np.linspace(-16, 16, 9), 2.6, 4.45, .2)
    mesh.slope(-74, -69.6, -17.8, 17.8, 4.55, 4.55, ('roof', 0x708786))
    Wall(mesh, -74, -1).panel(-17.8, 17.8, 4.4, 4.55, IRON)
    mesh.quad(IRON, [(-74, 4.4, -17.8), (-69.6, 4.4, -17.8), (-69.6, 4.4, 17.8), (-74, 4.4, 17.8)])
    if not mesh.near:
        return
    for z in np.linspace(-17, 17, 10):
        h = np.interp(z, *vault.T)
        wall.pier(z, .26, 6.23, h + .26, BASE, .26)
        wall.pier(z, .55, 5.5, 6.86, TRIM, .31)
    for z in np.linspace(-15.1, 15.1, 9):
        h = np.interp(z, *vault.T) - 1.4
        diamond = [(z, h), (z + .54, h - 1.1), (z, h - 2.2), (z - .54, h - 1.1), (z, h)]
        for a, b in zip(diamond, diamond[1:]):
            wall.rail(a, b, .1, IRON, .19)
    rise = vault[:vault[:, 1].argmax() + 1]
    for h in np.arange(7, 19, 1.3):
        w = np.interp(h, *rise[:, ::-1].T)
        wall.panel(w, -w, h, h + .07, IRON, .12)
    wall.pier(0, 3.86, 5.4, 8.84, STONE, .35)
    for i in range(32):
        a, b = i * pi / 16, (i + 1) * pi / 16
        wall.rail((.84 * cos(a), 7.47 + .84 * sin(a)), (.84 * cos(b), 7.47 + .84 * sin(b)), .15, IRON, .38)
    for tip in [(-.42, 7.86), (.28, 8.1)]:
        wall.rail((0, 7.47), tip, .1, IRON, .4)
    for z in np.linspace(-17.7, 17.7, 19):
        mesh.slope(-74, -69.6, z - .05, z + .05, 4.61, 4.61, IRON)


def station(points):
    nave = main_roof(points, -17.8, 17.8)
    vault = profile(points, -60, -17.8, 17.8)
    wings = [(-76.5, -51.6, -62, -33.5, -17.8), (-76.2, -51.6, -62, 17.8, 34),
             (-51.6, 49.2, -25, -33, -17.8), (-51.6, -7, -25, 17.8, 34.8),
             (-7, 5.8, -1, 17.8, 40), (5.8, 49.2, 31, 17.8, 34.6)]
    sections = [(a, b, profile(points, u, v, w, .22)) for a, b, u, v, w in wings]

    def bake(mesh):
        mesh.hall(-69.6, -51.6, vault, STONE, ZINC, BLUE)
        mesh.hall(-51.6, 92.4, nave, STONE, ZINC)
        station_front(mesh, vault)
        for (z0, h0), (z1, h1) in zip(nave, nave[1:]):
            if max(abs(z0), abs(z1)) < 6.1 and min(h0, h1) > 16:
                mesh.slope(-41, 86.8, z0, z1, h0 + .045, h1 + .045, ('roof', 0xC5CFCE))
                if mesh.near:
                    for x in np.linspace(-41, 86.7, 44):
                        mesh.slope(x, x + .085, z0, z1, h0 + .09, h1 + .09, IRON)
        for a, b, roof in sections:
            mesh.hall(a, b, roof, STONE, TILE)
            sign = np.sign(roof[0, 0])
            z = roof[-1 if sign > 0 else 0, 0]
            bays(Wall(mesh, z, sign, True), a, b, round((b - a) / 4))
            if a < -70:
                bays(Wall(mesh, a, -1), roof[0, 0], roof[-1, 0], 4)
            if b > 49:
                bays(Wall(mesh, b, 1), roof[0, 0], roof[-1, 0], 4)
        for sign in (-1, 1):
            bays(Wall(mesh, 17.8 * sign, sign, True), 49.2, 92.4, 12)
            bays(Wall(mesh, 17.8 * sign, -sign, True), -76.2, -69.6, 2)
        bays(Wall(mesh, 92.4, 1), -17.8, 17.8, 9)
        for a, b, z0, z1, h in [(-51.6, 49.2, -40, -33, 5.45), (-51.6, -7, 34.8, 39.6, 5.2),
                                 (5.8, 49.2, 34.6, 39.6, 5.2), (49.2, 92.4, -30.4, -17.8, 5.8)]:
            mesh.hall(a, b, [(z0, h), (z1, h)], GLASS, ('roof', 0xAFB9B7))
            side = Wall(mesh, z0 if z0 < 0 else z1, np.sign(z0), True)
            for x in np.arange(a + .14, b, 4.3):
                side.panel(x - .13, x + .13, -2, h, IRON, .08)
    return bake


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path, nargs='?', default=ROOT / 'work/monuments/laz')
    options = parser.parse_args()
    terrain = land.load(DATA / 'land.json')
    for site, design in [(MARKET, market), (STATION, station)]:
        print(site.id)
        bake = design(site.survey(options.folder, terrain))
        for suffix in ('_far', ''):
            mesh = Mesh(near=not suffix)
            bake(mesh)
            mesh.save(site, DATA / f'm/{site.id}{suffix}.json')


if __name__ == '__main__':
    main()
