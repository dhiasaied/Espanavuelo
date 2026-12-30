"""Build layout.json from the local OpenStreetMap railway survey and city street pack.

Run python -I tools/harbour/ground/layout.py osmrail.pkl at the repository root.
The survey is (ways, platforms, stops, routes); ways map ids to (tags, [(node, lon, lat)]).
Quay measurements follow the city bank lines, ICGC ortofoto_color_vigent and the
Port de Barcelona Plànol Guia A3, May 2025. Berth capacities are simulation limits.
"""
import base64
import json
import math
import pickle
import struct
import sys
from collections import Counter
from pathlib import Path

import numpy as np
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from city import project


class Survey(pickle.Unpickler):
    def find_class(self, module, name):
        raise ValueError('Expected only plain OSM data')


def streets():
    chunks = json.loads(Path('public/data/streets.json').read_text())
    data = b''.join(map(base64.b64decode, chunks))
    n = struct.unpack('<I', data[4:8])[0]
    sections = json.loads(data[8:8+n])['sections']

    def get(key):
        dtype, offset, count = sections[key]
        return np.frombuffer(data, dtype, count, 8+n+offset)

    at = get('edge.at')
    xy = get('edge.xy').reshape(-1, 2)
    widths = get('edges').reshape(-1, 8)[:, 5] / 10
    for i, layer in enumerate(get('layer')):
        a, b = at[i:i+2]
        if layer == 0 and b-a >= 2 and widths[i] >= 3 and -4800 < xy[a, 0] < 1300 and xy[a, 1] > 1960:
            yield i, LineString(xy[a:b]), float(widths[i])


def bearing(a, b):
    return round(math.degrees(math.atan2(b[0]-a[0], a[1]-b[1])) % 360, 3)


def rounded(p):
    return [round(float(c), 2) for c in p]


def railways(path):
    area = Polygon([(390, 2120), (600, 3090), (0, 4350), (-850, 5300), (-900, 7300),
                    (-2350, 9500), (-3200, 9100), (-3450, 7260), (-3810, 6400),
                    (-4540, 5360), (-4530, 4570), (-3040, 4320), (-1340, 3690), (-300, 2900), (150, 2100)])
    ways = Survey(open(path, 'rb')).load()[0]
    tracks, crossings, network = [], [], Counter()
    roads = list(streets())
    index = STRtree([road for _, road, _ in roads])
    for key, (tags, nodes) in ways.items():
        if tags.get('railway') not in ('rail', 'narrow_gauge') or tags.get('tunnel', 'no') != 'no':
            continue
        line = [rounded(project(lat, lon)) for _, lon, lat in nodes]
        if not area.contains(Point(line[len(line)//2])):
            continue
        gauges = tags.get('gauge', '1668').split(';')
        gauge = 'mixed' if len(gauges) > 1 else {'1668': 'iberian', '1435': 'standard', '1000': 'metric'}[gauges[0]]
        track = dict(id=f'rail-{key}', line=line, gauge=gauge, electrified=tags.get('electrified') == 'contact_line')
        if gauge == 'mixed' and '1000' in gauges:
            track.update(metric=True, standard='1435' in gauges)
        tracks.append(track)
        network.update(map(tuple, line[1:]))
        network.update(map(tuple, line[:-1]))
        if tags.get('bridge', 'no') != 'no':
            track['viaduct'] = True
            continue
        rail = LineString(line)
        for i in sorted(index.query(rail, predicate='crosses')):
            edge, road, width = roads[i]
            point = road.intersection(rail)
            if point.geom_type != 'Point':
                continue
            s = road.project(point)
            direction = bearing(road.interpolate(max(0, s-3)).coords[0], road.interpolate(s+3).coords[0])
            x, z = rounded(point.coords[0])
            crossings.append(dict(id=f'pn-{key}-{edge}', x=x, z=z, bearing=direction, track=track['id'], width=width, edge=edge))
    for t in tracks:
        t['switches'] = [p for p in t['line'] if network[tuple(p)] > 2]
        t['buffers'] = [p for p in t['line'] if network[tuple(p)] == 1 and area.boundary.distance(Point(p)) > 60]
    return tracks, crossings


quays, berths, crane_rails, slots = [], [], [], []


class Quay:
    def __init__(self, key, a, b):
        self.key = key
        self.a = a
        self.length = math.dist(a, b)
        self.angle = bearing(a, b)
        self.dx, self.dz = ((v-u)/self.length for u, v in zip(a, b))
        quays.append(dict(id=key, line=[a, b]))

    def point(self, along, inland=0):
        return rounded((self.a[0]+self.dx*along+self.dz*inland, self.a[1]+self.dz*along-self.dx*inland))

    def berth(self, key, use, along, length, beam, depth, reverse=False):
        x, z = self.point(along)
        berths.append(dict(id=key, x=x, z=z, bearing=round((self.angle+180*reverse) % 360, 3), length=length,
                           beam=beam, depth=depth, deck=.12, use=use, side='starboard' if reverse else 'port',
                           mooring='alongside', quay=self.key))

    def cranes(self, berth, gauge, setback):
        line = [self.point(d, setback+gauge/2) for d in (6, self.length-6)]
        crane_rails.append(dict(id=self.key, berth=berth, line=line, gauge=gauge, min=20, max=round(self.length-32, 2)))

    def stack(self, along, inland, rows, bays, tiers, turn=0):
        x, z = self.point(along, inland)
        slots.append(dict(id=f'{self.key}-{along}-{inland}', x=x, z=z, bearing=round((self.angle+turn) % 360, 3),
                          rows=rows, bays=bays, tiers=tiers))


Quay('wtc-sud', [636.32, 1626.6], [1004.18, 1847.13]).berth('wtc-sud', 'cruise', 251, 310, 38, 11)
Quay('wtc-est', [1013, 1844], [1091, 1712]).berth('wtc-est', 'service', 79, 110, 23, 8)
Quay('sant-bertran-1', [565, 1904], [593, 1650]).berth('sant-bertran-1', 'ferry', 123, 221, 32, 10, True)
Quay('sant-bertran-2', [535, 2174], [559, 1957]).berth('sant-bertran-2', 'ferry', 109, 211, 31, 10, True)
Quay('ponent-nord', [811, 2336], [546, 2206]).berth('ponent-nord', 'ferry', 145, 246, 34, 11)
Quay('ponent', [501, 2407], [776, 2541]).berth('ponent', 'ferry', 151, 240, 33, 11)
Quay('costa', [291.44, 2772.18], [501, 2407.17]).berth('costa', 'ferry', 196, 260, 38, 12, True)
adossat = Quay('adossat', [1024.92, 2496.64], [202.68, 4188.25])
for letter, centre, length in [('a', 250, 320), ('b', 590, 342), ('c', 940, 332), ('d', 1303, 370), ('e', 1689, 363)]:
    adossat.berth('adossat-'+letter, 'cruise', centre, length, 52, 12, letter in 'bd')
outer = Quay('adossat-sud', [185.68, 4241.32], [2.09, 5372.55])
outer.berth('adossat-f', 'ferry', 241, 238, 35, 11)
outer.berth('adossat-h', 'cruise', 719, 375, 53, 14, True)
Quay('contradic-nord', [516, 2916], [310, 2815]).berth('contradic-nord', 'bulk', 110, 176, 30, 11)
Quay('contradic-est', [458, 3150], [564, 2937]).berth('contradic-est', 'bulk', 119, 190, 33, 12)
Quay('contradic', [78, 2971], [449, 3153]).berth('contradic', 'bulk', 233, 255, 39, 13)
Quay('oest', [-8, 3149], [78, 2971]).berth('oest', 'tanker', 100, 147, 24, 10)
alvarez = Quay('alvarez', [255.51, 3385.66], [-8.27, 3148.85])
alvarez.berth('alvarez', 'container', 161, 255, 36, 12)
alvarez.cranes('alvarez', 18, 4)
sud = Quay('sud', [-258.77, 4426.45], [255.51, 3385.66])
for i, (centre, length) in enumerate([(199, 361), (591, 397), (977, 338)], 1):
    sud.berth('sud-'+str(i), 'container', centre, length, 62, 16)
sud.cranes('sud-2', 30.48, 5)
for i in range(9):
    for j in range(13):
        if i == 8 and j < 3 or i == 0 and j < 4 or i >= 7 and j > 10:
            continue
        sud.stack(148+113*i, 69+24*j, 7, 6, 4)
Quay('sud-cap', [-538.21, 4287.48], [-258.77, 4426.45]).berth('sud-cap', 'bulk', 141, 230, 34, 14)
Quay('ponent-alvarez', [-1395, 4921], [-1028, 4645]).berth('alvarez-bulk', 'bulk', 259, 254, 44, 14)
Quay('alvarez-sud', [-1031, 4642], [-566, 4290])
princep = Quay('princep', [-1708.94, 5589], [-1596.22, 4499.61])
for i in range(3):
    princep.berth(f'princep-{i+1}', 'car', 167+330*i, 283, 40, 13)
Quay('interior', [-2040, 5603], [-1709, 5589]).berth('interior', 'car', 161, 225, 36, 11)
Quay('darsena-sud', [-2151, 5803], [-2065, 5617]).berth('darsena-sud', 'car', 99, 185, 33, 10)
Quay('energia-oest', [-1532, 5756], [-1674, 6061]).berth('energia-oest', 'tanker', 171, 202, 34, 12)
Quay('energia-nord', [-737, 4932], [-880, 4859]).berth('energia-nord', 'service', 78, 109, 21, 9)
Quay('energia-est', [-434, 5650], [-350, 5250]).berth('energia-est', 'gas', 208, 330, 54, 15)
prat = Quay('prat', [-2180, 9190], [-1264, 7967])
for i in range(4):
    prat.berth('prat-'+str(i+1), 'container', [180, 573, 968, 1345][i], [350, 406, 350, 353][i], 62, 16.5)
prat.cranes('prat-2', 30.48, 5)
for i in range(34):
    prat.stack(55+38*i, 280, 10, 28, 5, 90)

tracks, crossings = railways(sys.argv[1])
layout = dict(berths=berths, craneRails=crane_rails, tracks=tracks, crossings=crossings, slots=slots, quays=quays)
Path('public/data/harbour/layout.json').write_text(json.dumps(layout, separators=(',', ':'))+'\n')
print({k: len(v) for k, v in layout.items()})
