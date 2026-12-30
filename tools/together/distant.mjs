import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { CLOTHES, PEOPLE } from '../../src/together/people.js';
import { open, join } from '../../src/people/head/files.js';
import { INDEX } from '../../src/hero/rig.js';

const root = new URL('../../public/data/', import.meta.url);
const read = f => readFileSync(new URL(f, root));
const bytes = x => Buffer.from(x.buffer, x.byteOffset, x.byteLength).toString('base64');
const out = {};
const atlas = [], tiles = 8, side = 128;
async function tile(file) {
  const i = atlas.length;
  const input = await sharp(file).resize(side, side, { fit: 'fill' }).png().toBuffer();
  atlas.push({ input, left: i % tiles * side, top: Math.floor(i / tiles) * side });
  return i;
}
function uvOf(u, i, t) {
  return Math.round((65535 * ((i % 2 ? Math.floor(t / tiles) : t % tiles) + .5 / side) + u * (1 - 1 / side)) / tiles);
}
for (const [part, , styles] of CLOTHES) for (const [name] of styles) for (const cut of part === 'shoes' ? [''] : ['', '-m']) {
  const key = name + cut, base = key.replace('stripes', 'jumper');
  const { uv, ...mesh } = JSON.parse(read('wear/' + base + '.json')).far;
  const u = Buffer.from(uv, 'base64');
  const t = await tile(read('wear/' + key + '.webp'));
  const coords = Uint16Array.from(new Uint16Array(u.buffer, u.byteOffset, u.length / 2), (v, i) => uvOf(v, i, t));
  out[key] = { ...(key === base ? mesh : { base }), uv: bytes(coords) };
}

await MeshoptSimplifier.ready;
globalThis.fetch = async path => new Response(read(path));
for (const { id } of PEOPLE) {
  const f = await open('heads/' + id + '.bin'), { mid, tone } = f.meta;
  const p = Float32Array.from(join(f.pos), (x, i) => (x * .00003 + (i % 3 === 1 ? 1 : 0) - mid[i % 3]) * 1.035 + [0, 1.664, -.085][i % 3]);
  const uv = join(f.uv);
  for (let i = 2; i < uv.length; i++) uv[i] += uv[i - 2];
  const coords = new Uint16Array(uv.buffer);
  for (let i = 1; i < coords.length; i += 2) coords[i] = 65535 - coords[i];
  const skin = await tile(f.pic_color), hair = f.pic_hair && await tile(f.pic_hair);
  const pos = [], nrm = [], mapped = [], ix = [];
  function add(indices, texture, limit) {
    const faces = [];
    for (let i = 0; i < indices.length; i += 3) {
      const t = indices.subarray(i, i + 3);
      if (t.some(v => p[3 * v + 1] > 1.51)) faces.push(...t);
    }
    if (!faces.length) return;
    const [reduced] = MeshoptSimplifier.simplify(new Uint32Array(faces), p, 3, Math.min(faces.length, limit * 3), 1, ['Prune']);
    const seen = new Map();
    for (const v of reduced) {
      if (!seen.has(v)) {
        seen.set(v, pos.length / 3);
        for (let j = 0; j < 3; j++) {
          pos.push(p[3 * v + j]); nrm.push(f.normal[3 * v + j]);
        }
        mapped.push(uvOf(coords[2 * v], 0, texture), uvOf(coords[2 * v + 1], 1, texture));
      }
      ix.push(seen.get(v));
    }
  }
  add(f.farI, skin, 540);
  if (hair) add(f.hair, hair, 280);
  const min = [-.35, 1.25, -.4], max = [.35, 1.98, .4];
  out[id] = { tone, min, max, v: pos.length / 3, t: ix.length / 3, pos: bytes(Uint16Array.from(pos, (x, i) => Math.round(65535 * Math.max(0, Math.min(1, (x - min[i % 3]) / (max[i % 3] - min[i % 3])))))), nrm: bytes(new Int8Array(nrm)), uv: bytes(new Uint16Array(mapped)), ix: bytes(new Uint16Array(ix)), bone: INDEX.head };
}
writeFileSync(new URL('companions.json', root), JSON.stringify(out));
await sharp({ create: { width: side * tiles, height: side * tiles, channels: 4, background: '#ffffff00' } }).composite([...atlas, { input: { create: { width: side, height: side, channels: 4, background: '#fff' } }, left: side * 7, top: side * 7 }]).webp({ quality: 89 }).toFile(new URL('companions.webp', root).pathname);
