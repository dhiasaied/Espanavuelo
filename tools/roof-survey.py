"""Rank Españavuelo building records against ICGC Territorial LiDAR, not landmark meshes."""
import argparse
import base64
import csv
import json
import sys
import zlib
from pathlib import Path

import laspy
import numpy as np
from PIL import Image, ImageDraw
from pyproj import Transformer
from scipy.ndimage import binary_erosion

import land
from city import LAT0, LON0, KX, KZ


DATA = Path(__file__).resolve().parents[1] / 'public/data'
UTM = Transformer.from_crs(4326, 25831, always_xy=True)


def roof_grid(files):
    """Keep the highest classified building return per square metre, including tile seams."""
    bounds = []
    for path in files:
        with laspy.open(path) as src:
            bounds.append((src.header.mins[:2], src.header.maxs[:2]))
    origin = np.floor(np.min(bounds, axis=(0, 1)))
    size = np.ceil(np.max(bounds, axis=(0, 1)) - origin).astype(int) + 1
    grid = np.full(size[::-1], np.nan, np.float32)
    selection = laspy.DecompressionSelection.base().decompress_z().decompress_classification()
    for i, path in enumerate(files, 1):
        with laspy.open(path, decompression_selection=selection) as src:
            for points in src.chunk_iterator(1_000_000):
                roof = np.asarray(points.classification) == 6
                x = (np.asarray(points.x[roof]) - origin[0]).astype(int)
                y = (np.asarray(points.y[roof]) - origin[1]).astype(int)
                np.fmax.at(grid, (y, x), np.asarray(points.z[roof]))
        print(f'{i}/{len(files)} {path.name}', file=sys.stderr, flush=True)
    return origin, grid


def interior(rings, grid):
    """Exclude walls, neighbouring roofs and courtyards. Reject partial coverage."""
    x, y = rings[0].min(axis=0)
    w, h = rings[0].max(axis=0) - [x, y] + 1
    if x < 0 or y < 0 or x + w > grid.shape[1] or y + h > grid.shape[0] or min(w, h) < 4:
        return
    mask = Image.new('L', (w, h))
    draw = ImageDraw.Draw(mask)
    for j, ring in enumerate(rings):
        draw.polygon((ring - [x, y]).ravel().tolist(), fill=int(j == 0))
    inside = binary_erosion(mask, np.ones((3, 3)))
    values = grid[y:y+h, x:x+w][inside]
    hits = values[np.isfinite(values)]
    if hits.size >= 16 and hits.size >= .65 * values.size:
        return hits, hits.size / values.size


def compare(cell, names, terrain, origin, grid):
    head, get = land.pack(cell)
    xy = get('ring.xy').reshape(-1, 2)
    if not len(xy):
        return
    east, north = UTM.transform(LON0 + xy[:, 0].astype(float) / KX, LAT0 - xy[:, 1].astype(float) / KZ)
    pixels = np.floor(np.column_stack([east, north]) - origin).astype(int)
    offsets, rings = get('ring.at'), get('rings')
    ids, heights, labels = get('gid'), get('h'), get('name')
    ground = land.heights(terrain, *xy.T)
    for i in range(head['own']):
        start, end = rings[i:i+2]
        result = interior([pixels[offsets[j]:offsets[j+1]] for j in range(start, end)], grid)
        if result is None:
            continue
        samples, coverage = result
        border = slice(offsets[start], offsets[start+1])
        x, z = xy[border].mean(axis=0)
        low, median, high = np.percentile(samples, [10, 50, 90]) - np.median(ground[border])
        yield (round(float(median - heights[i]), 1), int(ids[i]), round(float(heights[i]), 1),
               round(median, 1), round(high - low, 1), len(samples), round(coverage, 2),
               round(float(x), 1), round(float(z), 1), names[labels[i]-1] if labels[i] else '')


def scan_layer(terrain, origin, grid, path):
    """Sample one surveyed roof metre every four metres. Zero means no usable return."""
    x0, z0, x1, z1 = land.BOX
    step = 4
    x = np.arange(x0, x1, step)
    z = np.arange(z0, z1, step)
    layer = np.zeros((len(z), len(x)), np.uint8)
    for j in range(0, len(z), 64):
        xx, zz = np.meshgrid(x, z[j:j+64])
        east, north = UTM.transform(LON0 + xx / KX, LAT0 - zz / KZ)
        u = np.floor(east - origin[0]).astype(int)
        v = np.floor(north - origin[1]).astype(int)
        inside = (u >= 0) & (v >= 0) & (u < grid.shape[1]) & (v < grid.shape[0])
        y = grid[v[inside], u[inside]] - land.heights(terrain, xx[inside], zz[inside])
        layer[j:j+64][inside] = np.clip(np.rint(np.nan_to_num(y)), 0, 255).astype(np.uint8)
    data = base64.b64encode(zlib.compress(layer.tobytes(), 9)).decode()
    path.write_text(json.dumps(dict(x0=x0, z0=z0, nx=len(x), nz=len(z), step=step, data=data)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--layer', type=Path, help='Write the city map roof samples here')
    parser.add_argument('folder', type=Path, help='ICGC tiles in ETRS89 / UTM zone 31N')
    args = parser.parse_args()
    files = sorted(args.folder.glob('*.laz'))
    if not files:
        parser.error(f'No .laz tiles in {args.folder}')
    origin, grid = roof_grid(files)
    names = land.pack(DATA / 'streets.json')[0]['names']
    terrain = land.load(DATA / 'land.json')
    if args.layer:
        scan_layer(terrain, origin, grid, args.layer)
    rows = []
    for cell in sorted((DATA / 'cells').glob('*_*.json')):
        if not cell.name.endswith('.street.json'):
            rows.extend(compare(cell, names, terrain, origin, grid))
    writer = csv.writer(sys.stdout)
    writer.writerow(['gap_m', 'id', 'model_m', 'survey_m', 'spread_m', 'samples', 'coverage', 'x', 'z', 'name'])
    writer.writerows(sorted(rows, key=lambda row: -abs(row[0])))


if __name__ == '__main__':
    main()
