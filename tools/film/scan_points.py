"""The laser scan of the city as points for the film: python tools/film/scan_points.py <folder with .laz> <out.bin>
Source: "LiDAR Territorial" of the Institut Cartografic i Geologic de Catalunya (2021 to 2023), CC BY 4.0.
Each point takes 8 bytes: x, y, z as uint16 in steps of 6 cm from the corner in the header, its kind (0 ground, 1 building, 2 green), its brightness.
Points stand close together at the Sagrada Familia and thin out with distance; they are written nearest first."""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor

import laspy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from woods_scan import frame

FOCUS = (362.0, -1837.0)
STEP = .06
CORNER = (FOCUS[0] - 1960, -10.0, FOCUS[1] - 1960)
DENSITY = [(0, 16), (110, 16), (220, 5), (500, 2.2), (1000, .9), (1900, .45)]
SCANNED = 22.0
GROUND, BUILDING, GREEN = 0, 1, 2


def kinds(c, height):
    """The scan leaves overlaps and monuments unnamed (1, 12): there near infrared tells leaves, and height tells walls."""
    k = np.asarray(c.classification)
    red, nir = np.asarray(c.red).astype(np.float32), np.asarray(c.nir).astype(np.float32)
    leaf = (nir - red) / (nir + red + 1) > .16
    guess = np.where(height < 1.6, GROUND, np.where(leaf & (height < 26), GREEN, BUILDING))
    return np.select([np.isin(k, (3, 4, 5)), np.isin(k, (6, 77)), np.isin(k, (2, 8))], [GREEN, BUILDING, GROUND], guess)


def one(job):
    folder, tile = job
    e, n = int(tile[:3]) * 1000, 4000000 + int(tile[3:]) * 1000
    fx, fz = frame(e, n)
    rng, parts = np.random.default_rng(int(tile)), []
    with laspy.open(os.path.join(folder, tile + '.laz')) as f:
        for c in f.chunk_iterator(4_000_000):
            east, north, y = np.asarray(c.x) - e, np.asarray(c.y) - n, np.asarray(c.z)
            x, z = fx[0] * east + fx[1] * north + fx[2], fz[0] * east + fz[1] * north + fz[2]
            far = np.hypot(x - FOCUS[0], z - FOCUS[1])
            keep = rng.random(len(x)) < np.interp(far, *zip(*DENSITY)) / SCANNED
            keep &= (far < 1950) & ~np.isin(np.asarray(c.classification), (7, 18))
            c = c[keep]
            x, y, z, far = x[keep], y[keep], z[keep], far[keep]
            cell = (np.floor(x / 24).astype(int) * 100003 + np.floor(z / 24).astype(int))
            _, at = np.unique(cell, return_inverse=True)
            low = np.full(at.max() + 1 if len(at) else 0, 1e9)
            np.minimum.at(low, at, y)
            light = np.sqrt(np.clip((np.asarray(c.red) * .3 + np.asarray(c.green) * .59 + np.asarray(c.blue) * .11) / 65535, 0, 1))
            parts.append(np.stack([x, y, z, kinds(c, y - low[at]), light * 255, far], 1).astype(np.float32))
    return tile, np.concatenate(parts)


if __name__ == '__main__':
    folder, out = sys.argv[1:3]
    tiles = [f'{e}{n}' for e in range(429, 434) for n in range(581, 587)]
    tiles = [t for t in tiles if os.path.exists(os.path.join(folder, t + '.laz'))]
    with ProcessPoolExecutor(5) as pool:
        P = np.concatenate([p for t, p in pool.map(one, [(folder, t) for t in tiles]) if print(t, len(p), flush=True) is None])
    P = P[np.argsort(P[:, 5])]
    place = np.round((P[:, :3] - np.array(CORNER)) / STEP)
    ok = ((place >= 0) & (place < 65536)).all(1)
    data = np.zeros(ok.sum(), np.dtype([('at', '<u2', 3), ('kind', 'u1'), ('light', 'u1')]))
    data['at'], data['kind'], data['light'] = place[ok], P[ok, 3], P[ok, 4]
    head = json.dumps({'n': int(ok.sum()), 'step': STEP, 'corner': CORNER, 'tiles': tiles}).encode()
    head += b' ' * (-len(head) % 8)
    with open(out, 'wb') as f:
        f.write(np.array([len(head), 0], '<u4').tobytes() + head + data.tobytes())
    print(ok.sum(), 'points', np.bincount(data['kind']))
