import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './serve.mjs';
import { lamps, lawns, palms } from '../src/green/seafront.js';

const DIR = path.join(ROOT, 'public/data/cells'),
  CELL = 512,
  GRASS = 10,
  OWN = 9e6,
  /** What mirrors and shade should know of the two houses that a landmark stands in for: height in metres and colour of the walls, by their number in the map. */
  HOUSES = {
    48580: [35, 0x6f8791],
    48581: [35, 0x6f8791],
    48582: [19.5, 0x9fb8a6],
    48583: [19.5, 0x9fb8a6],
    48584: [19.5, 0x9fb8a6],
    48585: [19.5, 0x9fb8a6],
  },
  TYPES = { float32: Float32Array, uint32: Uint32Array, int32: Int32Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array },
  typeOf = a => Object.keys(TYPES).find(k => a instanceof TYPES[k]);

/** The kinds of points a map knows, in its own order. */
const KINDS = (() => {
  const b = Buffer.concat(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/streets.json'), 'utf8')).map(s => Buffer.from(s, 'base64')));
  return JSON.parse(b.subarray(8, 8 + b.readUInt32LE(4)).toString()).kinds;
})();
function read(file) {
  const b = Buffer.concat(JSON.parse(fs.readFileSync(file, 'utf8')).map(s => Buffer.from(s, 'base64'))),
    from = 8 + b.readUInt32LE(4),
    { sections, ...head } = JSON.parse(b.subarray(8, from).toString()),
    S = {};
  for (const [k, [type, at, n]] of Object.entries(sections)) {
    const start = b.byteOffset + from + at;
    S[k] = new TYPES[type](b.buffer.slice(start, start + n * TYPES[type].BYTES_PER_ELEMENT));
  }
  return { head, S };
}
function write(file, head, S) {
  const sections = {},
    parts = [];
  let n = 0;
  for (const [k, a] of Object.entries(S)) {
    const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength),
      pad = -b.length & 3;
    sections[k] = [typeOf(a), n, a.length];
    parts.push(b, Buffer.alloc(pad));
    n += b.length + pad;
  }
  let h = JSON.stringify({ ...head, sections });
  while ((8 + Buffer.byteLength(h)) % 8) h += ' ';
  const top = Buffer.alloc(8);
  top.write('LDN1', 0, 'latin1');
  top.writeUInt32LE(Buffer.byteLength(h), 4);
  fs.writeFileSync(file, JSON.stringify([Buffer.concat([top, Buffer.from(h), ...parts]).toString('base64')]));
}
/** A convex outline cut to a box. */
function clip(ring, x0, z0, x1, z1) {
  let out = ring;
  for (const [axis, limit, sign] of [
    [0, x0, 1],
    [0, x1, -1],
    [1, z0, 1],
    [1, z1, -1],
  ]) {
    const inside = p => (p[axis] - limit) * sign >= 0,
      next = [];
    out.forEach((p, i) => {
      const q = out[(i + 1) % out.length];
      if (inside(p)) next.push(p);
      if (inside(p) !== inside(q)) {
        const t = (limit - p[axis]) / (q[axis] - p[axis]);
        next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    });
    out = next;
  }
  return out;
}
const within = (tri, x, z) => {
  const d = tri.map((p, i) => {
    const q = tri[(i + 1) % 3];
    return (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]);
  });
  return d.every(v => v >= 0) || d.every(v => v <= 0);
};

const points = [...palms().map(q => ({ ...q, kind: 'tree' })), ...lamps().map(q => ({ ...q, kind: 'lamp' }))],
  grass = lawns(),
  touched = new Set([...points.map(q => [q.x, q.z]), ...grass.flat()].map(([x, z]) => `${Math.floor(x / CELL)}_${Math.floor(z / CELL)}`));
for (const key of touched) {
  const file = path.join(DIR, key + '.json');
  if (!fs.existsSync(file)) {
    console.log(key, 'is no cell of the map');
    continue;
  }
  const { head, S } = read(file),
    T = head.tile,
    [cx, cz] = key.split('_').map(Number);
  let v = [...S.v],
    ix = [...S.i],
    laid = 0;
  const added = head.seafront || {};
  for (const t of head.tiles) {
    const name = `${t[0]}_${t[1]}`,
      old = added[name];
    if (old) [t[GRASS], t[GRASS + 1], t[GRASS + 2], t[GRASS + 3]] = old;
  }
  const keep = head.whole || [v.length, ix.length];
  v = v.slice(0, keep[0]);
  ix = ix.slice(0, keep[1]);
  head.whole = keep;
  head.seafront = {};
  for (const t of head.tiles) {
    const ox = t[0] * T,
      oz = t[1] * T,
      [vo, vn, io, n] = t.slice(GRASS, GRASS + 4),
      at = i => [(v[(vo + i) * 2] - 2000) / 100 + ox, (v[(vo + i) * 2 + 1] - 2000) / 100 + oz],
      has = Array.from({ length: n / 3 }, (_, k) => [0, 1, 2].map(q => at(ix[io + k * 3 + q]))),
      free = grass
        .map(ring => clip(ring, ox, oz, ox + T, oz + T))
        .filter(r => r.length > 2)
        .filter(r => {
          const [x, z] = [0, 1].map(k => r.reduce((s, p) => s + p[k], 0) / r.length);
          return !has.some(tri => within(tri, x, z));
        });
    if (!free.length) continue;
    head.seafront[`${t[0]}_${t[1]}`] = [vo, vn, io, n];
    const V = v.slice(vo * 2, (vo + vn) * 2),
      I = ix.slice(io, io + n);
    for (const r of free) {
      const first = V.length / 2;
      for (const [x, z] of r) V.push(Math.round((x - ox) * 100) + 2000, Math.round((z - oz) * 100) + 2000);
      for (let i = 1; i < r.length - 1; i++) I.push(first, first + i + 1, first + i);
      laid++;
    }
    [t[GRASS], t[GRASS + 1], t[GRASS + 2], t[GRASS + 3]] = [v.length / 2, V.length / 2, ix.length, I.length];
    v.push(...V);
    ix.push(...I);
  }
  S.v = new Uint16Array(v);
  S.i = new Uint32Array(ix);
  const mine = points.map((q, i) => ({ ...q, id: OWN + i })).filter(q => Math.floor(q.x / CELL) === cx && Math.floor(q.z / CELL) === cz),
    old = [...S.pid.keys()].filter(i => S.pid[i] < OWN);
  S.pts = new Float32Array([...old.flatMap(i => [...S.pts.subarray(i * 6, i * 6 + 6)]), ...mine.flatMap(q => [KINDS.indexOf(q.kind), q.x, q.z, q.yaw ?? 0, 0, q.v ?? 0])]);
  S.pid = new Uint32Array([...old.map(i => S.pid[i]), ...mine.map(q => q.id)]);
  S.gid.forEach((id, i) => HOUSES[id] && ([S.h[i], S.col[i]] = HOUSES[id]));
  write(file, head, S);
  console.log(key, laid, 'lawns,', mine.length, 'palms and lamps');
}
