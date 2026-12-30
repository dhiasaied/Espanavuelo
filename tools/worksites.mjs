import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { project } from '../src/city.js';
import { CELL, cellOf, loosen } from '../src/pack.js';
import { Grid } from '../src/grid.js';

globalThis.self = globalThis;
const { unpack } = await import('../src/data.js');
const { Streets } = await import('../src/streets.js');
const { CAT } = await import('../src/models/index.js');
const root = fileURLToPath(new URL('../', import.meta.url));
const source = 'https://opendata-ajuntament.barcelona.cat/data/dataset/fd9f355f-2160-4f89-96a1-6ece3924e3bd/resource/089bcf9e-140e-4ea3-bf93-03c6260ba0f5/download';
const date = process.argv[2] || new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw Error('Expected YYYY-MM-DD');
const records = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3])) : await (await fetch(source)).json();
const projects = new Map();
for (const r of records) {
  if (r.estat !== 'En execució' || !(r.data_inici?.slice(0, 10) <= date && date <= r.data_fi?.slice(0, 10))) continue;
  if (projects.has(r.codi) && projects.get(r.codi).geometria_wgs84 !== r.geometria_wgs84) throw Error(`Conflicting footprints: ${r.codi}`);
  projects.set(r.codi, r);
}
if (!projects.size) throw Error(`No active projects on ${date}`);

const types = { 'Urbanització': 'street', 'Edificació': 'building', 'Infraestructura del transport': 'transit', 'Serveis': 'pipe', 'Espais verds': 'park', 'Clavegueram': 'sewer', 'Pavimentacions': 'paving', 'Mobilitat': 'street', 'Altres': 'repair' };
function siteType(r) {
  const text = (r.titol || r.descripcio || '').toLowerCase();
  if (/grua torre/.test(text)) return 'tower';
  if (/grúas y camiones/.test(text)) return 'lift';
  if (r.tipusobra === 'Edificació' && /façana|rehabilitaci|reforma|restauraci/.test(text)) return 'restoration';
  if (r.tipusobra === 'Infraestructura del transport') {
    if (/metro|línia 9|\bl9\b/.test(text)) return 'metro';
    if (/ferrocarrils|fgc|rodalies|ferrovi|sagrera/.test(text)) return 'rail';
  }
  return types[r.tipusobra] || 'repair';
}

function outline(wkt) {
  const coordinates = wkt.slice(wkt.indexOf('(')).replaceAll('(', '[').replaceAll(')', ']').replace(/([-\d.]+)\s+([-\d.]+)/g, '[$1,$2]');
  const rings = JSON.parse(coordinates);
  return (wkt.startsWith('MULTIPOLYGON') ? rings : [rings]).map(([ring]) => ring.map(([lon, lat]) => project(lat, lon)));
}

const data = file => fs.readFileSync(root + 'public/data/' + file);
const pack = await unpack([data('streets.json')], 'streets.json');
const streets = new Streets(pack, { tile: 256 });
const obstacles = new Grid(6), loaded = new Set();
function avoid(x, z, r) { obstacles.add({ x, z, r }, x - r, z - r, x + r, z + r); }
const bikes = pack.lines('bike'), info = pack.get('bikeinfo');
for (let i = 0; i < bikes.n; i++) {
  const line = bikes.of(i);
  for (let j = 0; j + 3 < line.length; j += 2) {
    const [x, z, u, v] = line.subarray(j, j + 4), n = Math.ceil(Math.hypot(u - x, v - z));
    for (let k = 0; k < n; k++) avoid(x + (u - x) * k / n, z + (v - z) * k / n, info[i * 5 + 3] / 20 + .45);
  }
}

/** Rasterize the same ground triangles as cells-worker at half-metre centres. */
function ground(tile, vertices, indices) {
  const surface = new Int8Array(512 * 512).fill(-1);
  const X = i => (vertices[2 * i] - 2000) / 50, Z = i => (vertices[2 * i + 1] - 2000) / 50;
  for (const kind of [1, 2, 3, 4, 0]) {
    const [vo, , start, count] = tile.slice([2, 6, 10, 14, 22][kind]);
    for (let j = start; j < start + count; j += 3) {
      const a = vo + indices[j], b = vo + indices[j + 1], c = vo + indices[j + 2];
      const x = [X(a), X(b), X(c)], z = [Z(a), Z(b), Z(c)];
      const end = Math.min(512, Math.max(...z) - .5);
      for (let row = Math.max(0, Math.ceil(Math.min(...z) - .5)); row < end; row++) {
        const y = row + .5;
        let lo = 512, hi = 0;
        for (let u = 0, v = 2; u < 3; v = u++) if ((z[u] > y) !== (z[v] > y)) {
          const t = x[u] + (x[v] - x[u]) * (y - z[u]) / (z[v] - z[u]);
          lo = Math.min(lo, t); hi = Math.max(hi, t);
        }
        if (hi > lo) surface.fill(kind, row * 512 + Math.max(0, Math.ceil(lo - .5)), row * 512 + Math.min(512, Math.ceil(hi - .5)));
      }
    }
  }
  streets.rasters.set(`${tile[0]},${tile[1]}`, surface);
}

const footprints = new Grid(12);
function footprint(ring) {
  const xs = ring.filter((_, n) => n % 2 === 0), zs = ring.filter((_, n) => n % 2 === 1);
  footprints.add(ring, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
}
for (const { meta } of Object.values(CAT)) {
  if (!meta?.at || !meta.solid?.length) continue;
  const [x, z] = project(...meta.at);
  for (const ring of meta.solid) footprint(ring.flatMap(([u, v]) => [x + u, z + v]));
}

function buildings(pack) {
  const rings = pack.lines('ring'), outer = pack.get('rings'), base = pack.get('mh');
  for (let i = 0; i < base.length; i++) {
    if (base[i] > 2.5) continue;
    footprint(rings.of(outer[i]));
  }
}

function indoors(x, z) {
  for (const ring of footprints.cell(x, z) || []) {
    let inside = false;
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const a = ring[i + 1], b = ring[j + 1];
      if ((a > z) !== (b > z) && x < ring[i] + (z - a) * (ring[j] - ring[i]) / (b - a)) inside = !inside;
    }
    if (inside) return true;
  }
  return false;
}

async function cell(cx, cz) {
  const file = `cells/${cx}_${cz}`;
  if (loaded.has(file)) return;
  loaded.add(file);
  if (!fs.existsSync(root + 'public/data/' + file + '.json')) return;
  const p = await unpack([data(file + '.json')], file);
  for (const tile of p.head.tiles) ground(tile, p.get('v'), p.get('i'));
  buildings(p);
  streets.add({ pack: p, rasters: [] }).next();
  const points = p.get('pts');
  for (let i = 0; i < points.length; i += 6) avoid(points[i + 1], points[i + 2], points[i] === 0 ? .7 : .45);
  const cross = p.get('cross');
  for (let i = 0; i < p.head.cross * 5; i += 5) {
    const [x, z, yaw, width] = cross.subarray(i, i + 4);
    for (const s of [-1, 1]) avoid(x - Math.sin(yaw) * s * width / 2, z + Math.cos(yaw) * s * width / 2, 2.2);
  }
  const { layout } = JSON.parse(data(file + '.street.json'));
  for (const [k, list] of Object.entries({ ...layout, ...layout.things })) {
    if (['rows', 'docks', 'things', 'gutter_litter', 'fallen_leaves'].includes(k)) continue;
    const radius = /terrassa|bus_stop|road_works|works|quiosc|scaffold|skip/.test(k) ? 2.35 : /bench|contenidor|racks|aparcabicis|tanca/.test(k) ? 1.15 : .55;
    for (const q of loosen(list, cx, cz)) avoid(q.x, q.z, radius);
  }
  for (const [, , slots] of layout.docks) for (let i = 0; i < slots.length; i += 2) avoid(slots[i], slots[i + 1], 1.2);
}

function clear(x, z, radius) {
  return !obstacles.near(x, z, radius).some(q => (x - q.x) ** 2 + (z - q.z) ** 2 < (q.r + radius) ** 2);
}
function fits(x, z, yaw, compact) {
  const a = Math.cos(yaw), b = Math.sin(yaw), half = compact ? 1.75 : 2.75;
  const near = compact ? -.5 : -.75, far = compact ? 2 : 2.25;
  for (let along = -half; along <= half; along += .25) {
    for (let depth = near; depth <= far; depth += .25) {
      const X = x + a * along - b * depth, Z = z + b * along + a * depth;
      if (![1, 3].includes(streets.surface(X, Z)) || !clear(X, Z, .36) || indoors(X, Z) || streets.resolve({ x: X, z: Z }, .25)) return false;
      if (depth === near && streets.surface(X + b * .4, Z - a * .4) < 1) return false;
    }
  }
  return true;
}

async function place(r) {
  const polygons = outline(r.geometria_wgs84);
  const edges = polygons.flatMap(poly => poly.slice(1).map(([x, z], i) => {
    const [a, b] = poly[i];
    return { x, z, a, b, d: Math.hypot(x - a, z - b) };
  }));
  const step = Math.max(2, edges.reduce((n, e) => n + e.d, 0) / 160);
  const candidates = new Map();
  for (const e of edges) {
    const n = Math.ceil(e.d / step);
    for (let i = 0; i < n; i++) {
      const x = e.a + (e.x - e.a) * i / n, z = e.b + (e.z - e.b) * i / n;
      const q = streets.nearest(x, z, 45, 8);
      if (!q) continue;
      for (const side of [-1, 1]) {
        const d = (streets.w[q.e] / 2 + .98) * side;
        const X = q.x - q.dz * d, Z = q.z + q.dx * d, yaw = Math.atan2(q.dz * side, q.dx * side);
        const key = `${Math.round(X)},${Math.round(Z)}`;
        const distance = Math.hypot(X - x, Z - z);
        if (distance < (candidates.get(key)?.distance ?? Infinity)) candidates.set(key, { x: X, z: Z, yaw, distance });
      }
    }
  }
  let best, score = 35;
  for (const q of [...candidates.values()].sort((a, b) => a.distance - b.distance)) {
    if (q.distance > score + 5) break;
    const a = Math.cos(q.yaw), b = Math.sin(q.yaw);
    for (const [along, depth] of [[0, 0], [0, .4], [0, .85], [0, 1.3], [-3, 0], [3, 0], [0, 2.5], [-3, 1], [3, 1], [-6, .6], [6, .6], [-10, .6], [10, .6], [-16, .6], [16, .6]]) {
      const dist = q.distance + Math.hypot(along, depth);
      if (dist >= score) continue;
      const x = +(q.x + a * along - b * depth).toFixed(2), z = +(q.z + b * along + a * depth).toFixed(2), yaw = +q.yaw.toFixed(5);
      await cell(cellOf(x), cellOf(z));
      if (Math.abs(x % CELL) < 5 || Math.abs(z % CELL) < 5 || Math.abs(x % CELL) > CELL - 5 || Math.abs(z % CELL) > CELL - 5) {
        for (const u of [-5, 5]) for (const v of [-5, 5]) await cell(cellOf(x + u), cellOf(z + v));
      }
      for (const compact of [false, true]) {
        const cost = dist + (compact ? 5 : 0);
        if (cost < score && fits(x, z, yaw, compact)) {
          score = cost;
          best = { x, z, yaw, ...(compact && { compact }), distance: +dist.toFixed(1) };
        }
      }
    }
  }
  if (best) avoid(best.x, best.z, 3.8);
  return best;
}

const sites = [], missing = [];
for (const [id, r] of [...projects].sort(([a], [b]) => a.localeCompare(b))) {
  if (!r.geometria_wgs84) continue;
  const pos = await place(r);
  if (!pos) { missing.push([id, r.ubicacio?.slice(0, 50)]); continue; }
  const location = (r.ubicacio || r.titol || 'Barcelona').trim().replace(/\s+/g, ' ').replace(/^https?:.*/, 'Barcelona');
  sites.push({ id, type: siteType(r), location, end: r.data_fi.slice(0, 10), ...pos });
}
console.log({ date, projects: projects.size, placed: sites.length, compact: sites.filter(q => q.compact).length, missing });
if (!sites.length) throw Error('No safe placements');
fs.mkdirSync(root + 'src/worksites', { recursive: true });
fs.writeFileSync(root + 'src/worksites/active.json', `{"date":"${date}","sites":[\n${sites.map(q => JSON.stringify(q)).join(',\n')}\n]}\n`);
