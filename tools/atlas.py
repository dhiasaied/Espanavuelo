"""Build the optional 3D city map from local public data. See docs/GPS.md."""
import argparse
import base64
import csv
import io
import json
import sqlite3
import zipfile
import zlib
from collections import defaultdict
from pathlib import Path

import numpy as np
import shapely
from PIL import Image, ImageDraw

import cadastre
import city
import land

DATA = Path(__file__).resolve().parents[1] / 'public/data'
X, Z, EAST, SOUTH = land.BOX


def save(out, name, **entries):
    out.mkdir(exist_ok=True, parents=True)
    for key, value in entries.items():
        if isinstance(value, np.ndarray):
            entries[key] = base64.b64encode(zlib.compress(value.tobytes(), 8)).decode()
    target = out / (name + '.json')
    target.write_text(json.dumps(entries, separators=(',', ':'), ensure_ascii=False))
    print(target.name, target.stat().st_size, flush=True)


def grid(step):
    return dict(x0=X, z0=Z, step=step, nx=(EAST-X)//step, nz=(SOUTH-Z)//step)


def coordinates(step, batch=128):
    for z in range(Z, SOUTH, step*batch):
        x, y = np.meshgrid(np.arange(X, EAST, step), np.arange(z, min(SOUTH, z+step*batch), step))
        i = (z-Z)//step
        yield slice(i, i+len(x)), x + step/2, y + step/2


def buildings():
    for path in sorted((DATA/'cells').glob('*_*[0-9].json')):
        head, get = land.pack(path)
        offsets, xy, rings = get('ring.at'), get('ring.xy').reshape(-1, 2), get('rings')
        ids, heights, shop = get('gid'), get('h'), get('use')
        for i in range(head['own']):
            loops = [xy[offsets[j]:offsets[j+1]] for j in range(rings[i], rings[i+1])]
            yield int(ids[i]), loops, heights[i], shop[i] == 1


def uses(src, out):
    classes = {'1_residential': 1, '4_1_office': 3, '4_2_retail': 4, '3_industrial': 5,
               '4_3_publicServices': 6, '2_agriculture': 7}
    parcels, labels = [], []
    with zipfile.ZipFile(src/'buildings.zip') as archive:
        gml = next(f for f in archive.namelist() if f.endswith('.building.gml'))
        for record in cadastre.features(archive, gml, cadastre.EXT+'Building'):
            label = classes.get(record.findtext(cadastre.EXT+'currentUse'))
            if label:
                for polygon in cadastre.rings(record):
                    parcels.append(cadastre.polygon(polygon))
                    labels.append(label)
    ids, parts, shops = [], [], []
    for i, loops, _, shop in buildings():
        ids.append(i)
        parts.append(cadastre.polygon(loops))
        shops.append(shop)
    parts, parcels = np.array(parts), np.array(parcels)
    block, parcel = shapely.STRtree(parcels).query(shapely.point_on_surface(parts), predicate='within')
    accepted = shapely.area(shapely.intersection(parts[block], parcels[parcel])) >= .55 * shapely.area(parts[block])
    block = block[accepted]
    result = np.zeros(max(ids)+1, np.uint8)
    selection = np.array(labels)[parcel[accepted]]
    selection[(selection == 1) & np.array(shops)[block]] = 2
    result[np.array(ids)[block]] = selection
    print('Building parts', len(parts), 'by use', np.bincount(result))
    save(out, 'use', values=result)


def trees(src, out):
    species, cells = {}, defaultdict(list)
    with (src/'OD_Arbrat_Viari_BCN.csv').open(encoding='utf-8-sig') as file:
        for row in csv.DictReader(file):
            name = row['cat_nom_cientific'].strip()
            if not name or not row['latitud'] or not row['longitud']:
                continue
            x, z = city.project(float(row['latitud']), float(row['longitud']))
            a, b = int(x//512), int(z//512)
            ident = species.setdefault((name, row['cat_nom_catala'].split(';')[0]), len(species))
            cells[f'{a}_{b}'].extend([round((x-512*a)*10), round((z-512*b)*10), ident])
    print('Street trees', sum(map(len, cells.values()))//3, 'taxa', len(species))
    rows = {k: base64.b64encode(np.asarray(v, '<u2').tobytes()).decode() for k, v in cells.items()}
    save(out, 'trees', species=list(species), cells=rows)


def noise(src, out):
    info = grid(4)
    for period in ('day', 'night'):
        db = sqlite3.connect(f'file:{src/period}.gpkg?mode=ro', uri=True)
        name, left, bottom, right, top, crs = db.execute('select table_name,min_x,min_y,max_x,max_y,srs_id from gpkg_contents where data_type="2d-gridded-coverage"').fetchone()
        zoom, size, pixel = db.execute('select zoom_level,tile_width,pixel_x_size from gpkg_tile_matrix order by zoom_level desc limit 1').fetchone()
        if crs != 25831 or pixel != 2 or size != 256 or name not in ('2022_Raster_Total_Dia_Mapa_Estrategic_Soroll_BCN', '2022_Raster_Total_Nit_Mapa_Estrategic_Soroll_BCN'):
            raise ValueError(f'Unexpected noise map {name}')
        image = np.zeros((int(np.ceil((top-bottom)/512))*256, int(np.ceil((right-left)/512))*256), np.uint8)
        for col, row, data in db.execute(f'select tile_column,tile_row,tile_data from "{name}" where zoom_level=?', (zoom,)):
            tile = np.asarray(Image.open(io.BytesIO(data)))
            image[row*size:(row+1)*size, col*size:(col+1)*size] = np.rint(np.clip(tile, 0, 255))
        db.close()
        result = np.zeros((info['nz'], info['nx']), np.uint8)
        for rows, x, z in coordinates(info['step']):
            e, n = cadastre.FROM_MAP.transform(city.LON0 + x/city.KX, city.LAT0 - z/city.KZ)
            i, j = ((e-left)//pixel).astype(int), ((top-n)//pixel).astype(int)
            keep = (i >= 0) & (j >= 0) & (i < image.shape[1]) & (j < image.shape[0])
            result[rows][keep] = image[j[keep], i[keep]]
        print(period, np.count_nonzero(result), 'outdoor samples', result.max(), 'dB maximum')
        save(out, period, **info, values=result)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('--out', type=Path, default=DATA/'atlas')
    parser.add_argument('layers', nargs='+', choices=['use', 'trees', 'noise', 'sun', 'flood', 'walk'])
    args = parser.parse_args()
    for key in args.layers:
        if key == 'sun':
            from atlas_sun import sunlight
            sunlight(args.source, args.out)
        elif key == 'flood':
            from atlas_flood import floods
            floods(args.source, args.out)
        elif key == 'walk':
            from atlas_walk import walks
            walks(args.source, args.out)
        else:
            {'use': uses, 'trees': trees, 'noise': noise}[key](args.source, args.out)
