"""Fit long hall roofs to ICGC Territorial LiDAR in the local frame of each building."""
from dataclasses import dataclass
from math import cos, radians, sin
from pathlib import Path

import laspy
import numpy as np
from pyproj import Transformer
from scipy.stats import binned_statistic, binned_statistic_2d

import land
from city import KX, KZ, project


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'public/data'


@dataclass(frozen=True)
class Hall:
    id: str
    at: tuple
    angle: float
    offset: tuple
    tiles: tuple

    def rotate(self, x, z):
        a = radians(self.angle)
        u, v = x + self.offset[0], z + self.offset[1]
        return u * cos(a) - v * sin(a), u * sin(a) + v * cos(a)

    def survey(self, folder, terrain):
        """Return metres along the hall, across it and above Españavuelo's ground at the landmark origin."""
        lat, lon = self.at
        x0, z0 = project(lat, lon)
        ground = land.heights(terrain, [x0], [z0])[0]
        e, n = Transformer.from_crs(4326, 25831).transform(lat, lon)
        inv = Transformer.from_crs(25831, 4326)
        a = radians(self.angle)
        points = []
        for tile in self.tiles:
            with laspy.open(folder / f'{tile}.laz') as src:
                for chunk in src.chunk_iterator(2_000_000):
                    x, y = np.asarray(chunk.x), np.asarray(chunk.y)
                    keep = (abs(x - e) < 120) & (abs(y - n) < 120) & (np.asarray(chunk.classification) != 7)
                    if not keep.any():
                        continue
                    north, east = inv.transform(x[keep], y[keep])
                    dx, dz = (east - lon) * KX, (lat - north) * KZ
                    u = dx * cos(a) + dz * sin(a) - self.offset[0]
                    v = dz * cos(a) - dx * sin(a) - self.offset[1]
                    points.append(np.array([u, v, np.asarray(chunk.z)[keep] - ground]))
        if not points:
            raise ValueError(f'{self.id}: no LiDAR returns at {self.at}')
        return np.concatenate(points, axis=1)


MARKET = Hall('mercat_concepcio', (41.39583, 2.16861), 44.9, (-2.2, -2.4), (430582, 430583))
STATION = Hall('estacio_nord', (41.394, 2.1828), -45.3, (1, 4.7), (431582,))


def profile(points, centre, start, end, tolerance=.18):
    """Fit a four-metre strip to within tolerance metres. Every half-metre bin must contain roof returns."""
    u, v, y = points
    strip = (abs(u - centre) < 2) & (v >= start) & (v < end)
    bins = np.linspace(start, end, round((end - start) * 2) + 1)
    if not strip.any():
        raise ValueError(f'No roof returns at {centre}: {start} to {end}')
    h = binned_statistic(v[strip], y[strip], 'median', bins)[0]
    if not np.all(np.isfinite(h)) or h.min() < 2:
        raise ValueError(f'Incomplete roof at {centre}: {start} to {end}')
    x = (bins[1:] + bins[:-1]) / 2
    x[0], x[-1] = start, end
    knots = [0, len(x) - 1]
    while True:
        error = abs(h - np.interp(x, x[knots], h[knots]))
        i = int(np.argmax(error))
        if error[i] <= tolerance:
            break
        knots.append(i)
        knots.sort()
    return np.column_stack((x[knots], h[knots])).round(3)


def main_roof(points, start, end):
    """Reject non-repeating halls before the bake. Check the other 76 metres, outside the fitted strip."""
    u, v, y = points
    roof = profile(points, 0, start, end)
    scan = binned_statistic_2d(u, v, y, 'median', bins=(80, 36), range=((-40, 40), (-18, 18)))[0]
    predicted = np.interp(np.arange(-17.5, 18), *roof.T)
    error = abs(np.delete(scan, np.s_[38:42], axis=0) - predicted)
    p90 = np.percentile(error, 90)
    if not np.isfinite(p90) or p90 > .5:
        raise ValueError(f'Incomplete or irregular main roof: 90th percentile error {p90:.2f} m')
    print(f'{len(roof) - 1} main roof planes, {error.size} check cells, 90th percentile error {p90:.2f} m')
    return roof
