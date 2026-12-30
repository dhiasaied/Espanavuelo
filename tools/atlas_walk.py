"""Nearest rail access along Españavuelo streets, sampled every eight metres."""
import json
from collections import defaultdict

import numpy as np
import osmium
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra, connected_components
from scipy.spatial import cKDTree

import city
import land
from atlas import DATA, coordinates, grid, save


RODALIES = {
    'La Sagrera-Meridiana': [4605559565, 2876034422],
    'El Clot': [4341391437, 4287694293, 4258771236, 1297490054, 401882327, 13147500491],
    'Arc de Triomf': [10620621284, 10620621285, 4444242719, 772984597],
    'Plaça de Catalunya': [1400468983, 1400468977, 4508721786, 1400468988, 6444804610, 1400468986, 3141961383],
    'Passeig de Gràcia': [1238021396, 1238021397, 1238021398, 4682095290, 3140188360, 3933246417, 4682094267],
    'Sants': [12201080702, 12201080716, 12201080719, 12200067934, 12200067937],
    'Estació de França': [1829033471], 'Sant Andreu': [10257943547],
    'Fabra i Puig': [1297710576], 'Torre Baró': [14148559834],
}
FGC = {'Catalunya': [2927944588, 4508722585, 4582874448], 'Espanya': [14011269529, 14011269536],
       'Plaça Molina': [12535101702, 6356084186], 'Peu del Funicular': [6095817643]}


def entrances(path):
    net = json.loads((DATA/'transit/net.json').read_text())
    groups = {op: defaultdict(list) for op in ('Metro', 'FGC', 'Rodalies')}
    lines = {line['id']: line['op'] for line in net['lines'] if line['kind'] in ('metro', 'rail')}
    for station in net['stations']:
        if not station['inside']:
            continue
        ops = {lines.get(k) for k in station['lines']}
        op = 'Metro' if 'tmb' in ops else 'FGC' if 'fgc' in ops else None
        if op:
            for e in net['entrances']:
                if e['station'] == station['id']:
                    groups[op][station['name']].append([e['x'], e['z']])
    extra = {i: (op, name) for op, stations in [('Rodalies', RODALIES), ('FGC', FGC)] for name, ids in stations.items() for i in ids}
    for n in osmium.FileProcessor(str(path), osmium.osm.NODE).with_filter(osmium.filter.IdFilter(list(extra))):
        op, name = extra.pop(n.id)
        x, z = city.project(n.location.lat, n.location.lon)
        groups[op][name].append([round(x, 1), round(z, 1)])
    if extra:
        raise ValueError(f'Check missing OSM entrance nodes: {list(extra)}')
    return groups


def network():
    """Split each walkable edge at four-metre intervals, preserving actual junctions."""
    streets = land.Streets(DATA/'streets.json')
    nodes = land.pack(DATA/'streets.json')[1]('nodes').reshape(-1, 2)
    points, pairs, lengths = [nodes], [], []
    size = len(nodes)
    for e, (a, b, _, rank, *rest) in enumerate(streets.E):
        if rank == 0:
            continue
        line = streets.line(e, 4)
        if line is None:
            continue
        x, z, metres = line[:3]
        indices = np.r_[a, size:size+len(x)-2, b]
        points.append(np.column_stack([x[1:-1], z[1:-1]]))
        size += len(x)-2
        pairs.append(np.array([indices[:-1], indices[1:]]))
        lengths.append(np.diff(metres))
    graph = coo_matrix((np.concatenate(lengths), np.hstack(pairs)), shape=(size, size)).tocsr()
    _, ids = connected_components(graph, directed=False)
    keep = np.flatnonzero(ids == np.bincount(ids).argmax())
    connected = graph[keep][:, keep]
    return connected.maximum(connected.T), cKDTree(np.vstack(points)[keep])


def walks(src, out):
    info = grid(8)
    graph, points = network()
    for op, stations in entrances(src/'cat.pbf').items():
        gates = [(x, z, i) for i, group in enumerate(stations.values(), 1) for x, z in group]
        offsets, snaps = points.query(np.array(gates)[:, :2], k=18)
        if offsets[:, 0].max() > 120:
            raise ValueError(f'Check disconnected entrance in {op}')
        rows, cols = np.nonzero(offsets <= offsets[:, :1] + 10)
        starts = np.arange(points.n, points.n + len(gates))
        edges = graph.tocoo()
        whole = coo_matrix((np.r_[edges.data, offsets[rows, cols]], (np.r_[edges.row, starts[rows]], np.r_[edges.col, snaps[rows, cols]])), shape=(points.n+len(gates),)*2).tocsr()
        distances, _, sources = dijkstra(whole, directed=True, indices=starts, min_only=True, return_predecessors=True)
        labels = np.array([g[2] for g in gates], np.uint8)
        station = np.zeros((info['nz'], info['nx']), np.uint8)
        metres = np.zeros_like(station, dtype='<u2')
        for section, x, z in coordinates(info['step'], batch=32):
            gaps, ids = points.query(np.column_stack([x.ravel(), z.ravel()]), k=18, workers=4)
            cost = gaps + distances[ids]
            cost[gaps > gaps[:, :1]+10] = np.inf
            best = np.arange(len(cost)), cost.argmin(axis=1)
            valid = (gaps[:, 0] <= 90) & np.isfinite(cost[best])
            station[section].flat[valid] = labels[sources[ids[best][valid]] - points.n]
            metres[section].flat[valid] = np.rint(cost[best][valid]/5)
        print(op, len(stations), 'stations,', len(gates), 'entrances, represented', len(np.unique(station))-1)
        save(out, op.lower(), **info, stations=list(stations), gates=gates, values=metres, station=station)
