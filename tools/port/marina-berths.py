"""Finds the small boats in the orthophoto and writes public/data/port/berths.json from them and from tools/port/marina-plan.mjs.

node tools/port/marina-plan.mjs plan.json, then marina-berths.py <folder with a25_<x>_<z>.png: 200 m tiles of 5 dots a metre in world metres> <plan.json> <cells.json> <berths.json> <fingers.json>
Needs pillow, numpy, scipy, shapely.
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d, map_coordinates
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

photos, plan_file, cells_file, out_file, fingers_file = sys.argv[1:6]
plan = json.load(open(plan_file))
DOTS = 5
DECK = plan["DECK"]
QUAY, FLOAT = DECK["quay"], DECK["float"]


def rectangle(a, b, width):
    dx, dz = b[0] - a[0], b[1] - a[1]
    length = math.hypot(dx, dz)
    nx, nz = -dz / length * width / 2, dx / length * width / 2
    return Polygon([(a[0] + nx, a[1] + nz), (b[0] + nx, b[1] + nz), (b[0] - nx, b[1] - nz), (a[0] - nx, a[1] - nz)])


triangles = [Polygon(list(zip(t[::2], t[1::2]))) for c in json.load(open(cells_file)).values() for t in zip(*[iter(c["river"])] * 6)]
harbour = Polygon([(600, 650), (1700, 650), (1700, 2620), (600, 2620)])
sea = unary_union([t.buffer(0.02) for t in triangles if t.area > 1e-4 and t.intersects(harbour)])
decks = [(rectangle(a, b, p["width"]), DECK[p["kind"]]) for p in plan["PONTOONS"] for a, b in zip(p["line"], p["line"][1:])]
water = sea.difference(unary_union([d[0] for d in decks]))


def photo(x0, z0, x1, z1):
    out = Image.new("RGB", (round((x1 - x0) * DOTS), round((z1 - z0) * DOTS)))
    for x in range(int(x0 // 200 * 200), int(x1) + 1, 200):
        for z in range(int(z0 // 200 * 200), int(z1) + 1, 200):
            name = os.path.join(photos, f"a25_{x}_{z}.png")
            if os.path.exists(name):
                out.paste(Image.open(name), (round((x - x0) * DOTS), round((z - z0) * DOTS)))
    return np.asarray(out).astype(float)


def edge_behind(stern, direction):
    """The first edge met when going back from the stern, and the height of the deck there."""
    way = LineString([(stern[0] + direction[0] * 1.5, stern[1] + direction[1] * 1.5), (stern[0] - direction[0] * 14, stern[1] - direction[1] * 14)])
    dry = way.difference(water)
    hit = dry.distance(Point(way.coords[0]))
    x, z = way.coords[0][0] - direction[0] * hit, way.coords[0][1] - direction[1] * hit
    return x, z, height_at(x - direction[0] * 0.3, z - direction[1] * 0.3)


def height_at(x, z):
    return next((h for shape, h in decks if shape.distance(Point(x, z)) < 0.35), QUAY)


def bearing(d):
    return round(math.degrees(math.atan2(d[0], -d[1])) % 360, 1)


berths, fingers = [], []


def add(marina, pontoon, x, z, course, length, beam, deck, mooring, side=None, **more):
    n = sum(b["marina"] == marina and b["pontoon"] == pontoon for b in berths) + 1
    berths.append({"id": f"{marina}-{pontoon}-{n:02d}", "marina": marina, "pontoon": pontoon, "x": round(x, 2), "z": round(z, 2), "bearing": course,
                   "length": round(length, 1), "beam": round(beam, 1), "deck": deck, "mooring": mooring, "side": side, **more})


def alongside(marina, pontoon, bow, stern, beam, **more):
    length = math.dist(bow, stern)
    d = ((bow[0] - stern[0]) / length, (bow[1] - stern[1]) / length)
    mid = ((bow[0] + stern[0]) / 2, (bow[1] + stern[1]) / 2)
    best = None
    for side, across in (("starboard", (-d[1], d[0])), ("port", (d[1], -d[0]))):
        way = LineString([mid, (mid[0] + across[0] * 40, mid[1] + across[1] * 40)])
        dry = way.difference(water)
        gap = dry.distance(Point(mid)) if dry.length > 0.01 else 1000
        if best is None or gap < best[0]:
            best = (gap, side, across)
    gap, side, across = best
    gap = max(gap, beam / 2 - 1)
    x, z = mid[0] + across[0] * gap, mid[1] + across[1] * gap
    add(marina, pontoon, x, z, bearing(d), length + 3, beam + 1, height_at(x + across[0] * 0.3, z + across[1] * 0.3), "alongside", side, **more)


for marina, pontoon, bow, stern, beam, kind, mooring in plan["BOATS"]:
    length = math.dist(bow, stern)
    seen = {"length": round(length, 1), "beam": round(beam * 0.95, 1), "type": kind}
    if mooring == "alongside":
        alongside(marina, pontoon, bow, stern, beam, seen=seen, confidence="high")
        continue
    d = ((bow[0] - stern[0]) / length, (bow[1] - stern[1]) / length)
    x, z, deck = edge_behind(stern, d)
    add(marina, pontoon, x, z, bearing(d), length * 1.06 + 1, beam + 0.8, deck, mooring, seen=seen, confidence="high")

for marina, pontoon, a, b, half, longest, has_fingers, side in plan["ROWS"]:
    span = math.dist(a, b)
    along = ((b[0] - a[0]) / span, (b[1] - a[1]) / span)
    out = (-along[1] * side, along[0] * side)
    corners = [(a[0] + along[0] * u + out[0] * v, a[1] + along[1] * u + out[1] * v) for u in (0, span) for v in (0, 24)]
    x0, z0 = min(p[0] for p in corners) - 3, min(p[1] for p in corners) - 3
    picture = photo(x0, z0, max(p[0] for p in corners) + 3, max(p[1] for p in corners) + 3)
    step = 0.1
    us, vs = np.arange(0, span, step), np.arange(half, half + longest + 2, step)
    U, V = np.meshgrid(us, vs)
    X, Z = a[0] + along[0] * U + out[0] * V, a[1] + along[1] * U + out[1] * V
    rgb = np.stack([map_coordinates(picture[..., k], [(Z - z0) * DOTS - 0.5, (X - x0) * DOTS - 0.5], order=1, mode="nearest") for k in range(3)], -1)
    bright = np.clip((rgb.max(-1) - 95) / 75, 0, 1)
    sheltered = bright[(vs > half + 2.6) & (vs < half + 8)].mean(0)
    smooth = gaussian_filter1d(sheltered, 0.5 / step)
    cuts = [0] + [i for i in range(1, len(us) - 1) if smooth[i] <= smooth[i - 1] and smooth[i] < smooth[i + 1] and smooth[i] < 0.62] + [len(us) - 1]
    spans = [[p, q] for p, q in zip(cuts, cuts[1:])]
    boats, empty_from, row_start = [], 0.0, len(berths)
    for p, q in spans:
        inside = np.nonzero(smooth[p:q] > max(0.3, smooth[p:q].max() * 0.5))[0]
        if smooth[p:q].max() < 0.45 or not len(inside):
            continue
        lo, hi = us[p + inside[0]] - 0.15, us[p + inside[-1]] + 0.25
        wide = hi - lo
        if wide < 1.3:
            continue
        parts = max(1, round(wide / 3.6)) if wide > 5.6 else 1
        for k in range(parts):
            boats.append((lo + wide * k / parts, lo + wide * (k + 1) / parts))
    for lo, hi in boats:
        if lo - empty_from > 4.4:
            count = int((lo - empty_from) // 4.1)
            for k in range(count):
                u = empty_from + (k + 0.5) * (lo - empty_from) / count
                add(marina, pontoon, a[0] + along[0] * u + out[0] * half, a[1] + along[1] * u + out[1] * half, bearing(out), longest * 0.8, 3.8,
                    FLOAT, "finger" if has_fingers else "stern-to", seen=None, confidence="medium")
        middle, beam = (lo + hi) / 2, min(hi - lo, 5.4)
        core = bright[:, max(0, int((middle - 0.35) / step)):int((middle + 0.35) / step) + 1].mean(1)
        lit = np.nonzero(core > 0.35)[0]
        near = lit[0] if len(lit) else 0
        far = near
        for i in lit:
            if i - far > 1.3 / step:
                break
            far = i
        length = min(max((far - near) * step + 0.2, beam * 2.2), longest)
        columns = slice(max(0, int(lo / step)), int(hi / step) + 1)
        rows = lambda f: bright[near + int((far - near) * f):near + int((far - near) * (f + 0.16)) + 1, columns].mean()
        add(marina, pontoon, a[0] + along[0] * middle + out[0] * half, a[1] + along[1] * middle + out[1] * half, bearing(out), max(length * 1.08, 7.5), beam + 0.5,
            FLOAT, "finger" if has_fingers else "stern-to", bowIn=bool(rows(0.02) < rows(0.8)),
            seen={"length": round(length, 1), "beam": round(beam, 1), "type": "sail" if beam < length * 0.36 else "motor"}, gap=round(near * step, 1), confidence="medium")
        empty_from = hi
    if has_fingers and longest > 10:
        across = sorted((b["x"] - a[0]) * along[0] + (b["z"] - a[1]) * along[1] for b in berths[row_start:])
        for k in range(1, len(across) - 1, 2):
            u = (across[k] + across[k + 1]) / 2
            fingers.append([round(a[0] + along[0] * u + out[0] * half, 2), round(a[1] + along[1] * u + out[1] * half, 2), bearing(out), min(8, round(longest * 0.55, 1))])

for marina, pontoon, a, b, places, length, beam, mooring, side in plan["FREE"]:
    span = math.dist(a, b)
    along = ((b[0] - a[0]) / span, (b[1] - a[1]) / span)
    out = (-along[1] * side, along[0] * side)
    for k in range(places):
        u = (k + 0.5) / places * span
        start = (a[0] + along[0] * u + out[0] * 3, a[1] + along[1] * u + out[1] * 3)
        x, z, deck = edge_behind(start, out)
        if mooring == "alongside":
            add(marina, pontoon, x, z, bearing(along), length, beam, deck, mooring, "starboard" if side < 0 else "port", seen=None, confidence="medium")
        else:
            add(marina, pontoon, x, z, bearing(out), length, beam, deck, mooring, seen=None, confidence="medium")



def footprint(b, slack=0.0):
    r = math.radians(b["bearing"])
    d, right = (math.sin(r), -math.cos(r)), (math.cos(r), math.sin(r))
    length, beam = (b["seen"]["length"], b["seen"]["beam"]) if b["seen"] else (b["length"], b["beam"])
    if b["mooring"] == "alongside":
        away = (1 if b["side"] == "port" else -1) * beam / 2
        middle = (b["x"] + right[0] * away, b["z"] + right[1] * away)
        ends = [(middle[0] + d[0] * length * k, middle[1] + d[1] * length * k) for k in (-0.5, 0.5)]
    else:
        ends = [(b["x"] + d[0] * k, b["z"] + d[1] * k) for k in (0.2, length)]
    return rectangle(*ends, max(0.4, beam - slack))


taken, kept = [], []
for b in sorted(berths, key=lambda b: b["seen"] is None):
    shape = footprint(b, 0.6)
    if b["seen"] is None and any(shape.intersection(other).area > 1.5 for other in taken):
        continue
    taken.append(shape)
    kept.append(b)
berths = kept

NAMES = {"port-vell": "Marina Port Vell", "vela": "Marina Vela", "reial-club-maritim": "Reial Club Marítim de Barcelona", "reial-club-nautic": "Reial Club Nàutic de Barcelona",
         "pescadors": "Moll dels Pescadors", "golondrines": "Las Golondrinas", "moll-bosch-i-alsina": "Moll de Bosch i Alsina"}
OUTLINES = {"port-vell": [[1141, 720], [1224, 697], [1330, 760], [1392, 830], [1446, 1050], [1410, 1240], [1230, 1334], [1240, 1140]],
            "vela": [[1500, 2190], [1614, 2262], [1455, 2600], [1350, 2512]],
            "reial-club-nautic": [[1030, 830], [1110, 1050], [1045, 1160], [925, 1086]],
            "reial-club-maritim": [[925, 1100], [1045, 1160], [972, 1290], [850, 1230]],
            "pescadors": [[1190, 1360], [1272, 1330], [1330, 1384], [1394, 1352], [1464, 1384], [1462, 1630], [1250, 1600]],
            "golondrines": [[668, 1428], [768, 1255], [800, 1240], [780, 1330]],
            "moll-bosch-i-alsina": [[1029, 824], [1040, 836], [812, 1206], [796, 1195]]}
json.dump(fingers, open(fingers_file, "w"))
with open(out_file, "w") as f:
    head = {"made": "2026-12-27", "source": "Measured in orthophotos of the Institut Cartogràfic i Geològic de Catalunya (2025, 25 cm; 2020, 10 cm), CC BY 4.0",
            "marinas": [{"id": i, "name": n, "outline": OUTLINES[i]} for i, n in NAMES.items()]}
    f.write(json.dumps(head, ensure_ascii=False)[:-1] + ', "berths": [\n' + ",\n".join(json.dumps(b, ensure_ascii=False) for b in berths) + "\n]}\n")
print(len(berths), "berths,", sum(bool(b["seen"]) for b in berths), "with a boat")
for name in NAMES:
    print(name, sum(b["marina"] == name for b in berths))
