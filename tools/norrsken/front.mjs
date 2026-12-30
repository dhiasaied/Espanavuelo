import { AIR, BRIGHT, SHARE, decode, readZipped, writeZipped } from './storage.mjs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from '../serve.mjs';
import { vista } from './vista.mjs';

const DIR = path.join(ROOT, 'public/data/norrsken'),
  file = readZipped(path.join(DIR, 'house.bin')),
  [headed, corners] = [file.readUInt32LE(0), file.readUInt32LE(4)],
  head = JSON.parse(file.subarray(12, 12 + headed).toString()),
  V = 12 + headed,
  I = V + corners;

/** One body of house.bin as the bake holds it. l: chart (0 or -1) and the place in the light map, 0 to 1. */
function body({ v0, vn, i0, in: count, wide }) {
  const B = { p: [], n: [], f: [], c: [], u: [], l: [], i: [] };
  for (let k = 0; k < vn; k++) {
    const o = V + (v0 + k) * 24;
    for (let q = 0; q < 3; q++) {
      B.p.push(file.readUInt16LE(o + q * 2) * head.step + head.low);
      B.n.push(file.readInt8(o + 8 + q) / 127);
      B.c.push(file.readUInt8(o + 12 + q));
    }
    B.f.push(file.readUInt8(o + 11));
    for (let q = 0; q < 2; q++) B.u.push(file.readInt16LE(o + 16 + q * 2) * head.unit);
    B.l.push(file.readUInt16LE(o + 6) ? 0 : -1, file.readUInt16LE(o + 20) / 65535, file.readUInt16LE(o + 22) / 65535);
  }
  for (let k = 0; k < count; k++) B.i.push(wide ? file.readUInt32LE(I + i0 + k * 4) : file.readUInt16LE(I + i0 + k * 2));
  return B;
}
async function pixels(name) {
  const { data, info } = await sharp(path.join(DIR, name)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, data };
}

async function surface({ id, tops }) {
  const [{ w, h, data }, tone] = await Promise.all([pixels(`light${id}.webp`), pixels(`tone${id}.webp`)]);
  if (tone.w !== w || tone.h !== h) throw new Error(`Mismatched light and tone maps on floor ${id}`);
  function at(x, y) {
    const offset = (y * w + x) * 3, bright = decode(data[offset + 1], tops[x < w / 2 ? 0 : 1], BRIGHT);
    return [0, 1, 2].map(c => bright * decode(tone.data[offset + c], 1, SHARE));
  }
  return { w, h, at };
}

async function ambient(id) {
  const { w, data } = await pixels(`air${id}.webp`);
  return { at: (x, y) => [0, 1, 2].map(c => decode(data[(y * w + x) * 3 + c], head.most, AIR)) };
}

const library = Object.fromEntries(Object.entries(head.library).map(([name, q]) => [name, body(q)])),
  levels = [],
  maps = [],
  airs = [];
for (const l of head.levels) {
  if (![0, 1, 2, 3, 9].includes(l.id)) continue;
  const things = Object.entries(l.things).flatMap(([name, L]) => L.map(([x, y, z, yaw, ...scale]) => ({ name, x, y, z, yaw, scale })));
  levels.push({ id: l.id, solid: body(l.solid), things });
  maps.push(await surface(l));
  airs.push({ ...l.air, picture: await ambient(l.id) });
}
const inside = (v, n) => Math.max(0, Math.min(n - 1, v)),
  mean = L => [0, 1, 2].map(c => L.reduce((s, q) => s + q[c], 0) / L.length);

const lightOf = (a, T, w) => {
  const { l } = levels[a].solid,
    { w: wide, h, at } = maps[a],
    half = wide / 2,
    [x, y] = [1, 2].map(k => T.reduce((s, v, i) => s + l[v * 3 + k] * w[i], 0)),
    near = shift => [-1, 0, 1].flatMap(v => [-1, 0, 1].map(u => at(shift + inside(Math.floor(x * half) + u, half), inside(Math.floor(y * h) + v, h))));
  return [mean(near(0)), mean(near(half))];
};
const airOf = (a, p, n) => {
  const G = airs[a],
    half = G.nz * G.ys.length,
    i = inside(Math.round((p[0] - G.x0) / G.dx), G.nx),
    j = inside(Math.round((p[2] - G.z0) / G.dz), G.nz),
    k = G.ys.reduce((b, y, q) => (Math.abs(y - p[1]) < Math.abs(G.ys[b] - p[1]) ? q : b), 0);
  return [0, half].map(low => {
    const sum = [0, 0, 0];
    n.forEach((v, q) => G.picture.at((q * 2 + (v > 0 ? 0 : 1)) * G.nx + i, low + k * G.nz + j).forEach((e, c) => (sum[c] += e * v * v)));
    return sum;
  });
};
const out = vista({ levels, library, lightOf, airOf });
writeZipped(path.join(DIR, 'front.bin'), out.file);
console.log(`front.bin: ${out.faces} faces, ${out.corners} corners, ${(out.file.length / 1024).toFixed(0)} KB`);
