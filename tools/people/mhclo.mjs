import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { NB, ST, clamp, relax, softenWeights, subdivide } from './geo.mjs';
import { lay, over, rideOn } from './garments.mjs';
import { FAB, mul } from './paint.mjs';

function mesh(obj) {
  const corners = new Map(), vt = [], c = [], uv = [], t = [];
  let count = 0;
  for (const line of obj.split('\n')) {
    if (line.startsWith('v ')) count++;
    if (line.startsWith('vt ')) vt.push(line.slice(3).trim().split(/\s+/).map(Number));
    if (!line.startsWith('f ')) continue;
    const face = line.slice(2).trim().split(/\s+/).map(pair => {
      const [i, j] = pair.split('/').map(Number);
      const [u, v] = vt[j - 1], key = `${i}/${u}/${v}`;
      if (!corners.has(key)) {
        corners.set(key, c.length);
        c.push(i - 1);
        uv.push(u, 1 - v);
      }
      return corners.get(key);
    });
    for (let k = 2; k < face.length; k++) t.push(face[0], face[k - 1], face[k]);
  }
  return { count, c, uv, t };
}

function fit(p, source, m) {
  const scale = ['x', 'y', 'z'].map((axis, k) => {
    const [, a, b, d] = source.match(new RegExp(`^${axis}_scale\\s+(\\d+)\\s+(\\d+)\\s+([\\d.]+)`, 'm'));
    return Math.abs(p.v[a * 3 + k] - p.v[b * 3 + k]) / d * (k === 1 ? 1 : -1);
  });
  const P = new Float64Array(m.count * 3), W = new Float32Array(m.count * ST);
  let i = 0;
  for (const row of source.split(/^verts\s+0\s*$/m)[1].split('\n')) {
    if (i === m.count) break;
    if (!/^\s*\d/.test(row)) continue;
    const r = row.trim().split(/\s+/).map(Number);
    if (r.length !== 1 && r.length !== 9) throw new Error(`Invalid fitting row: ${row}`);
    const n = r.length === 1 ? 1 : 3;
    for (let j = 0; j < n; j++) {
      const w = n === 1 ? 1 : r[j + 3];
      for (let k = 0; k < 3; k++) P[i * 3 + k] += p.v[r[j] * 3 + k] * w;
      for (let k = 0; k < NB; k++) W[i * ST + k] += p.W[r[j] * NB + k] * w;
    }
    let total = 0;
    for (let k = 0; k < NB; k++) total += W[i * ST + k] = clamp(W[i * ST + k]);
    if (!(total > 0)) throw new Error(`Missing weights at ${i}`);
    for (let k = 0; k < NB; k++) W[i * ST + k] /= total;
    for (let k = 0; k < 3; k++) {
      W[i * ST + NB + k] = P[i * 3 + k];
      if (n === 3) P[i * 3 + k] += r[k + 6] * scale[k];
    }
    i++;
  }
  if (i !== m.count || !P.every(Number.isFinite)) throw new Error('Incomplete MakeHuman fitting map');
  return { ...m, P, W };
}

async function surface(folder, { original, fab = 'plain' }) {
  const { data, info: { width, height } } = await sharp(folder + 'diffuse.png').removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  return (p, q) => {
    const i = (Math.round(clamp(q.ov) * (height - 1)) * width + Math.round(clamp(q.ou) * (width - 1))) * 3;
    const rgb = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
    const l = Math.max(...rgb), f = FAB[fab](q);
    const c = original ? rgb : rgb.map(v => .47 + .42 * l + .11 * v);
    return { c: mul(c, f.k), h: f.h + l * .00055, fixed: original };
  };
}

/** Fit a checked MakeClothes asset to this person's posed base and add its surface to the collision field for the next layer. */
export async function garment(p, name, slot, options = {}) {
  const folder = `work/wardrobe/${name}/`;
  const obj = mesh(readFileSync(folder + 'source.obj', 'utf8'));
  let m = fit(p, readFileSync(folder + 'source.mhclo', 'utf8'), obj);
  if (m.count < 3100) m = subdivide(m, 1);
  softenWeights(m, 3);
  const gap = options.gap ?? .004;
  for (let pass = 0; pass < 2; pass++) {
    relax(m, .22);
    for (let j = 0; j < m.P.length; j += 3) {
      const q = m.P.subarray(j, j + 3);
      if (p.field.at(...q) < gap) q.set(rideOn(p, q, gap));
    }
  }
  m.kind = slot === 'bottom' ? 'trousers' : 'top';
  m.slot = slot;
  m.sleeve = 0;
  for (let i = 0; i < m.P.length / 3; i++) m.sleeve = Math.max(m.sleeve, over(p, m, i).arm ?? 0);
  m.painter = await surface(folder, options);
  return lay(p, m);
}
