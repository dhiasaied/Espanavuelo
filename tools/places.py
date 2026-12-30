"""Where the city's furniture, art and protected buildings really are, from the public records.
usage: uv run --with osmium --with pyshp --with shapely --with pyproj python tools/places.py <raw>
<raw> holds cataluna-latest.osm.pbf and objects/ with terrasses-comercos-vigents.csv, bike_anchors.json and heritage_shp.zip.
Writes public/data/extras.json, read by tools/bake.mjs only, and public/data/plaques.json and map-places.json, read by the game.
"""
import collections, csv, io, json, math, re, sys, zipfile, zlib
from pathlib import Path

import osmium
import shapefile
from pyproj import Transformer
from shapely import Point, Polygon, STRtree, prepare
from shapely.geometry import shape

sys.path.insert(0, str(Path(__file__).resolve().parent))
import city

DATA = Path(__file__).resolve().parents[1] / 'public/data'
AREA = Polygon(json.load(open(DATA / 'outline.json'))['ring'])
prepare(AREA)
STREAM = {'waste': 0, 'glass': 1, 'glass_bottles': 1, 'paper': 2, 'paper_packaging': 2, 'magazines': 2, 'newspaper': 2, 'cartons': 2, 'cardboard': 2, 'plastic': 3, 'plastic_packaging': 3, 'plastic_bottles': 3, 'PET': 3, 'cans': 3, 'beverage_cartons': 3, 'organic': 4, 'green_waste': 4}
SMALL = {'a', 'al', 'als', 'amb', 'at', 'de', 'del', 'dels', 'el', 'els', 'en', 'i', 'la', 'les', 'los', 'o', 'per', 'sa', 'y'}


class Places(osmium.SimpleHandler):
    """Collects every node and way that is street furniture or art: (tags, x, z, width, depth)."""

    def __init__(self):
        super().__init__()
        self.found = []

    def wanted(self, tags):
        return tags.get('amenity') in ('recycling', 'waste_disposal', 'drinking_water', 'fountain', 'bicycle_parking', 'motorcycle_parking', 'taxi', 'post_box') \
            or tags.get('shop') in ('kiosk', 'lottery') or tags.get('building') == 'kiosk' or tags.get('emergency') == 'fire_hydrant' or tags.get('highway') == 'bus_stop' \
            or tags.get('tourism') == 'artwork' or tags.get('historic') in ('monument', 'memorial')

    def keep(self, tags, points):
        if not self.wanted(tags) or tags.get('indoor') == 'yes' or tags.get('location') in ('indoor', 'underground') or not points:
            return
        P = [city.project(la, lo) for la, lo in points]
        x0, x1, z0, z1 = min(p[0] for p in P), max(p[0] for p in P), min(p[1] for p in P), max(p[1] for p in P)
        x, z = (x0 + x1) / 2, (z0 + z1) / 2
        if AREA.contains(Point(x, z)):
            self.found.append((dict((t.k, t.v) for t in tags), x, z, x1 - x0, z1 - z0))

    def node(self, n):
        if len(n.tags):
            self.keep(n.tags, [(n.location.lat, n.location.lon)])

    def way(self, w):
        if self.wanted(w.tags):
            self.keep(w.tags, [(n.location.lat, n.location.lon) for n in w.nodes if n.location.valid()])


def number(text, otherwise=0):
    m = re.match(r'\s*(\d+(?:[.,]\d+)?)', str(text or ''))
    return float(m[1].replace(',', '.')) if m else otherwise


def apart(points, least):
    """The points that keep this distance from all the ones before them."""
    grid, out = collections.defaultdict(list), []
    for p in points:
        i, j = int(p[0] // least), int(p[1] // least)
        if any(math.hypot(q[0] - p[0], q[1] - p[1]) < least for a in (-1, 0, 1) for b in (-1, 0, 1) for q in grid[i + a, j + b]):
            continue
        grid[i, j].append(p)
        out.append(p)
    return out


def clusters(points, reach):
    """Groups of points, each within reach of another one of its group."""
    tree, seen = STRtree([Point(p[0], p[1]) for p in points]), set()
    for i in range(len(points)):
        if i in seen:
            continue
        group, todo = [], [i]
        seen.add(i)
        while todo:
            a = todo.pop()
            group.append(points[a])
            for b in tree.query(Point(points[a][0], points[a][1]), 'dwithin', reach):
                if b not in seen:
                    seen.add(b)
                    todo.append(b)
        yield group


def containers(found):
    """Bins that stand together: [x, z, streams], 0 rest, 1 glass, 2 paper, 3 packaging, 4 organic, at most seven in a row."""
    single = []
    for t, x, z, *_ in found:
        if t.get('amenity') == 'waste_disposal' or t.get('amenity') == 'recycling' and t.get('recycling_type') == 'container':
            single.append((x, z, sorted({STREAM[k[10:]] for k, v in t.items() if v == 'yes' and k[:10] == 'recycling:' and k[10:] in STREAM}) or [0]))
    out = []
    for g in clusters(single, 9):
        n = collections.Counter(s for q in g for s in q[2])
        row = [s for s in range(5) for _ in range(min(2, n[s]))]
        while len(row) > 7:
            row.remove(next(s for s in (1, 2, 3, 4, 0) if row.count(s) > 1))
        out.append([sum(q[0] for q in g) / len(g), sum(q[1] for q in g) / len(g), row])
    return out


def terraces(path):
    """[x, z, tables] for each licence on public ground."""
    for r in csv.DictReader(open(path, encoding='utf-8-sig'), delimiter=';'):
        if number(r['LATITUD']):
            x, z = city.project(number(r['LATITUD']), number(r['LONGITUD']))
            if AREA.contains(Point(x, z)) and number(r['TAULES']):
                yield [x, z, round(number(r['TAULES']))]


def racks(path, found):
    """[x, z, places, 1 on the road or 0 on the pavement]: the city's own list, then what only the map knows."""
    own = []
    for f in json.load(open(path))['features']:
        lon, lat = f['geometry']['coordinates'][:2]
        x, z = city.project(lat, lon)
        if AREA.contains(Point(x, z)):
            own.append([x, z, int(number(f['properties'].get('NUM_PLACES'), 6)), int('cal' in (f['properties'].get('TIPUS') or '').lower())])
    tree = STRtree([Point(q[0], q[1]) for q in own])
    more = [[x, z, int(number(t.get('capacity'), 6)), 0] for t, x, z, *_ in found if t.get('amenity') == 'bicycle_parking' and t.get('bicycle_parking') not in ('building', 'shed', 'lockers') and t.get('covered') != 'yes' and not len(tree.query(Point(x, z), 'dwithin', 18))]
    return own + apart(more, 6)


def art(found):
    """[x, z, model, name, artist, year]. Murals, plaques and what is a building itself stay out: they need a wall, or stand already."""
    for t, x, z, *_ in found:
        kind, memorial, name = t.get('artwork_type') or '', t.get('memorial') or '', t.get('name') or ''
        if not (t.get('tourism') == 'artwork' or t.get('historic') in ('monument', 'memorial')) or t.get('building') or t.get('amenity') == 'fountain' or t.get('man_made') == 'tower':
            continue
        if kind in ('mural', 'graffiti', 'azulejo', 'tilework', 'painting', 'photo', 'relief', 'mosaic', 'architecture', 'poema') or memorial in ('plaque', 'stolperstein', 'photo', 'photography', 'blue_plaque', 'building'):
            continue
        if not name and kind not in ('statue', 'sculpture', 'bust') and memorial not in ('statue', 'bust', 'sculpture', 'stele', 'obelisk'):
            continue
        yield [x, z, likeness(kind, memorial, t.get('historic') or '', name), name, t.get('artist_name') or '', year(t.get('start_date'))]


def likeness(kind, memorial, historic, name):
    """The model that comes nearest to a work we have no model of: by what the map calls it, else always the same one for the same name."""
    said, pick = f'{kind} {memorial}', lambda *L: L[zlib.crc32(name.encode()) % len(L)]
    has = lambda words: re.search(rf'\b({words})\b', name, re.I)
    if 'bust' in said:
        return 'bust_bronze'
    if has('nens?|nena|noiet|infants?|marinada|granota|caputxeta|efeb'):
        return 'estatua_nen'
    if has('mare|maternitat|família|familia'):
        return 'estatua_mare'
    if has('noia|dona|dones|nua|nu|nimfa|venus|tors|repòs|serenitat|deessa|joventut|banyista|puntaire|primavera'):
        return pick('estatua_nua', 'estatua_asseguda', 'estatua_togada')
    if re.search('stele|stone|obelisk|cross|war_memorial', said) or has('làpida|creu|monòlit|víctimes|memorial|placa|record|commemoració'):
        return 'estela'
    if has('columna|pilar|obelisc|torre|tòtem|pal'):
        return 'escultura_columna'
    if has('cercles?|anelles?|esfera|bola|onades|ritme|línia|sol'):
        return 'escultura_anells'
    if 'statue' in said or name.startswith(('A ', 'Al ', 'Monument a', 'Barcelona a ')):
        return pick('estatua_abric', 'estatua_abric', 'estatua_togada')
    if 'sculpture' in said or 'installation' in said or historic not in ('memorial', 'monument'):
        return pick('escultura_corten', 'escultura_blocs', 'escultura_anells', 'escultura_columna', 'escultura_corten')
    return 'estela'


def year(text):
    m = re.search(r'1\d{3}|20\d\d', text or '')
    return m[0] if m else ''


def plain(name):
    """THE NAME IN CAPITALS as one would write it."""
    if name.upper() != name:
        return name.strip()
    words = re.sub(r'\s+', ' ', name.strip()).lower().split(' ')
    big = lambda w: re.sub(r"^(\W*(?:[dl]['’])?)(\w)", lambda m: m[1] + m[2].upper(), w)
    return re.sub(r"^(\W*)(\w)", lambda m: m[1] + m[2].upper(), ' '.join(w if w in SMALL else big(w) for w in words)).replace("'", '’')


def heritage(path):
    """[x, z, level, name, author, year]: A national, B local, C planning interest, E a shop with its old fittings."""
    z = zipfile.ZipFile(path)
    part = lambda n, *ends: shapefile.Reader(**{e: io.BytesIO(z.read(f'0703060100_BCN_Patrimoni_Arqui_{n}.{e}')) for e in ends}, encoding='utf-8', encodingErrors='replace')
    geographic = Transformer.from_crs(25831, 4326, always_xy=True)
    told, out = {}, []
    for s in part('PUNTS_V', 'shp', 'dbf', 'shx').iterShapeRecords():
        d = s.record.as_dict()
        if d.get('DENOMIN'):
            told.setdefault(d['IDENTIFICA'], d)
            if d['ID_SUBCONJ'] == '01090105':
                out.append((s.shape.points[0], 'E', d))
    for s in part('POLIGONS_V', 'shp', 'dbf', 'shx').iterShapeRecords():
        d = s.record.as_dict()
        level = {'01090101': 'A', '01090102': 'B', '01090103': 'C'}.get(d['ID_SUBCONJ'])
        if level and d['IDENTIFICA'] in told:
            c = shape(s.shape.__geo_interface__).buffer(0).representative_point()
            out.append(((c.x, c.y), level, told[d['IDENTIFICA']]))
    seen = set()
    for (x, y), level, d in out:
        lon, lat = geographic.transform(x, y)
        x, z = city.project(lat, lon)
        name, by = plain(d['DENOMIN']), re.sub(r',?\s*(arquitectes?|mestres? d.obres|enginyers?|escultors?)\b.*', '', re.sub(r'\s+', ' ', d.get('AUTOR') or '')).strip(' .,')
        key = (name, round(x / 8), round(z / 8))
        if key in seen or not AREA.contains(Point(x, z)):
            continue
        seen.add(key)
        yield [round(x), round(z), level, name[:90], by[:70], year(d.get('EPOCA'))]


def back(points):
    """Game metres as [lat, lon, ...], the way the bake reads its lists."""
    return [[round(city.LAT0 - p[1] / city.KZ, 6), round(city.LON0 + p[0] / city.KX, 6), *p[2:]] for p in points]


def main(raw):
    h = Places()
    h.apply_file(str(raw / 'cataluna-latest.osm.pbf'), locations=True)
    F = h.found
    pick = lambda f: [[x, z] for t, x, z, *_ in F if f(t)]
    once = lambda t: re.search('once', f"{t.get('operator', '')} {t.get('brand', '')} {t.get('name', '')}".lower())
    kiosk = lambda t: t.get('shop') == 'kiosk' or t.get('building') == 'kiosk'
    net = json.load(open(DATA / 'transit/net.json'))
    mapped = pick(lambda t: t.get('highway') == 'bus_stop')
    tree = STRtree([Point(p) for p in mapped])
    timetable = [[s[2], s[3], s[1].split(' - Final')[0]] for s in net['stops'] if len(s) < 7 or not s[6]]
    works = list(art(F))
    models = collections.defaultdict(list)
    for w in works:
        models[w[2]].append(w[:2])
    lists = dict(
        rank=apart(pick(lambda t: t.get('amenity') == 'taxi'), 30),
        contenidors=containers(F),
        aparcabicis=racks(raw / 'objects/bike_anchors.json', F),
        motos=[[x, z, round(number(t.get('capacity')) or max(w, d) / .95 or 8)] for t, x, z, w, d in F if t.get('amenity') == 'motorcycle_parking' and t.get('parking') not in ('underground', 'multi-storey')],
        terrassa=list(terraces(raw / 'objects/terrasses-comercos-vigents.csv')),
        quiosc=apart(pick(lambda t: kiosk(t) and not once(t)), 6),
        quiosc_once=apart(pick(lambda t: (kiosk(t) or t.get('shop') == 'lottery') and once(t)), 6),
        font_ferro=apart(pick(lambda t: t.get('amenity') == 'drinking_water'), 3),
        bustia=apart(pick(lambda t: t.get('amenity') == 'post_box'), 4),
        hidrant=apart(pick(lambda t: t.get('emergency') == 'fire_hydrant' and t.get('fire_hydrant:type') != 'pillar'), 2),
        hidrant_dret=apart(pick(lambda t: t.get('emergency') == 'fire_hydrant' and t.get('fire_hydrant:type') == 'pillar'), 2),
        parada=[p for p in timetable if AREA.contains(Point(p[0], p[1])) and not len(tree.query(Point(p[0], p[1]), 'dwithin', 28))],
        brollador=[[x, z, round(max(w, d), 1), t.get('name') or ''] for t, x, z, w, d in F if t.get('amenity') == 'fountain'],
        **models,
    )
    out = {k: back(v) for k, v in lists.items()}
    json.dump(out, open(DATA / 'extras.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print({k: len(v) for k, v in lists.items()})
    flat = lambda L, count: [v for q in L for v in (round(q[0]), round(q[1]), count(q))]
    small = dict(water=flat(lists['font_ferro'], lambda q: 1), rack=flat(lists['aparcabicis'], lambda q: q[2]), terrace=flat(lists['terrassa'], lambda q: q[2]), kiosk=flat(lists['quiosc'] + lists['quiosc_once'], lambda q: 1), bins=flat(lists['contenidors'], lambda q: len(q[2])))
    json.dump(small, open(DATA / 'map-places.json', 'w'), separators=(',', ':'))
    sites = list(heritage(raw / 'objects/heritage_shp.zip'))
    sites += [[round(x), round(z), 'M', name, by, when] for x, z, _, name, by, when in works if name]
    sites += [[round(x), round(z), 'F', t['name'], t.get('artist_name') or '', year(t.get('start_date'))] for t, x, z, *_ in F if t.get('amenity') == 'fountain' and t.get('name')]
    json.dump(sites, open(DATA / 'plaques.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print('plaques', len(sites), collections.Counter(s[2] for s in sites))


if __name__ == '__main__':
    main(Path(sys.argv[1]))
