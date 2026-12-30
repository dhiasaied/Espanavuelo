"""Finds the trees of the port that the city's tree list lacks: marina-trees.py <folder of a25_ tiles> <pts.json: points the cells have> <trees.json>.

Every crown is a green patch in the photo of August 2025; a patch wider than one crown gives several trees. Rough dots inside a crown mean a palm.
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, maximum_filter

photos, points_file, out_file = sys.argv[1:4]
DOTS = 5
ZONES = {
    "promenade": [[1382, 752], [1410, 700], [1424, 735], [1460, 860], [1478, 920], [1568, 1210], [1556, 1236], [1428, 1213], [1450, 1080], [1458, 1046], [1384, 780]],
    "fusta": [[1027, 822], [1050, 790], [1098, 728], [1080, 705], [1040, 716], [986, 772], [778, 1118], [808, 1180]],
    "espanya": [[1118, 712], [1136, 712], [1236, 1080], [1252, 1138], [1150, 1290], [1096, 1398], [1050, 1384], [1064, 1360], [1190, 1190], [1160, 1120], [1096, 1190], [1084, 1180], [1108, 1090], [1050, 846], [1062, 826], [1180, 890]],
    "drassanes": [[700, 1262], [745, 1238], [770, 1262], [700, 1350]],
    "vela": [[1448, 1870], [1490, 1860], [1508, 1960], [1500, 2040], [1490, 2150], [1440, 2160]],
    "moll-vela": [[1500, 2188], [1452, 2300], [1380, 2460], [1360, 2452], [1470, 2210]],
}


def photo(x0, z0, x1, z1):
    out = Image.new("RGB", (round((x1 - x0) * DOTS), round((z1 - z0) * DOTS)))
    for x in range(int(x0 // 200 * 200), int(x1) + 1, 200):
        for z in range(int(z0 // 200 * 200), int(z1) + 1, 200):
            name = os.path.join(photos, f"a25_{x}_{z}.png")
            if os.path.exists(name):
                out.paste(Image.open(name), (round((x - x0) * DOTS), round((z - z0) * DOTS)))
    return out


known = [(x, z) for kind, x, z, *_ in json.load(open(points_file)) if kind == "tree"]
trees = []
for zone, ring in ZONES.items():
    x0, z0 = min(p[0] for p in ring) - 6, min(p[1] for p in ring) - 6
    x1, z1 = max(p[0] for p in ring) + 6, max(p[1] for p in ring) + 6
    picture = photo(x0, z0, x1, z1)
    inside = Image.new("L", picture.size)
    ImageDraw.Draw(inside).polygon([((x - x0) * DOTS, (z - z0) * DOTS) for x, z in ring], fill=1)
    a = np.asarray(picture).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    light = a.mean(-1)
    green = gaussian_filter(((g - r > -7) & (g - b > 8) & (light < 150) & (light > 30)).astype(float), 1.5) > 0.45
    crown = distance_transform_edt(green) / DOTS
    smooth = gaussian_filter(crown, 2.5)
    peaks = (smooth >= maximum_filter(smooth, size=2 * int(1.7 * DOTS) + 1) - 1e-6) & (crown > 0.8) & (np.asarray(inside) > 0)
    rough = gaussian_filter((light - gaussian_filter(light, 4)) ** 2, 6) ** 0.5
    found = sorted(((crown[j, i], x0 + i / DOTS, z0 + j / DOTS, rough[j, i], light[j, i]) for j, i in zip(*np.nonzero(peaks))), reverse=True)
    kept = []
    for size, x, z, texture, tone in found:
        if any(math.hypot(x - u, z - w) < max(3.2, 0.8 * (size + s)) for s, u, w, *_ in kept) or any(math.hypot(x - u, z - w) < 3 for u, w in known):
            continue
        kept.append((size, x, z, texture, tone))
    trees += [{"zone": zone, "x": round(x, 1), "z": round(z, 1), "r": round(s, 1), "rough": round(t, 1), "tone": round(q)} for s, x, z, t, q in kept]
    print(zone, len(kept))
json.dump(trees, open(out_file, "w"))
