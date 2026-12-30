/**
 * Joins scanned surfaces into the two pictures that every material of src/kit.js reads close up.
 *   node tools/surfaces.mjs <folder>     -> public/data/surfaces.webp (slope to the right, slope upwards, roughness), public/data/surfaces-h.webp (height)
 * The folder holds one folder for each name in SURFACES of src/surfaces.js, with the maps of that surface (1k JPG) as ambientCG or Poly Haven hand them out.
 * Every map is brought to the same mean and the same spread, so that a recipe in kit.js says how strong a surface shows and not how its photographer saw it.
 */
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp';
import { SURFACES, SIZE as N } from '../src/surfaces.js';

const from = process.argv[2]; if (!from) { console.error('node tools/surfaces.mjs <folder with the maps>'); process.exit(2); }
const SPREAD = .125, KINDS = { normal: /NormalGL\.jpg$|nor_gl.*\.jpg$/, rough: /Roughness\.jpg$|rough.*\.jpg$/, height: /Displacement\.jpg$|disp.*\.jpg$/ };
const files = dir => fs.readdirSync(dir, { recursive: true }).map(f => path.join(dir, String(f)));
const grey = async f => { const d = await sharp(f).greyscale().resize(N, N, { kernel: 'lanczos3' }).raw().toBuffer(), n = d.length / N / N; return Float32Array.from({ length: N * N }, (_, i) => d[i * n] / 255); };
/** Mean 0, spread 1; what lies far outside is cut off. Large blotches are taken out first, for they would show the repeat. */
function even(a, broad = 0) {
  if (broad) { const S = N / broad, sums = new Float32Array(broad * broad); for (let i = 0; i < a.length; i++) sums[Math.floor((i / N | 0) / S) * broad + Math.floor(i % N / S)] += a[i] / S / S; const at = (x, y) => sums[(y + broad) % broad * broad + (x + broad) % broad]; a = a.map((v, i) => { const u = i % N / S - .5, w = (i / N | 0) / S - .5, x = Math.floor(u), y = Math.floor(w), p = u - x, q = w - y; return v - ((at(x, y) * (1 - p) + at(x + 1, y) * p) * (1 - q) + (at(x, y + 1) * (1 - p) + at(x + 1, y + 1) * p) * q); }); }
  const mean = a.reduce((s, v) => s + v, 0) / a.length, sd = Math.sqrt(a.reduce((s, v) => s + (v - mean) ** 2, 0) / a.length) || 1; return a.map(v => Math.max(-4, Math.min(4, (v - mean) / sd)));
}
const byte = v => Math.round(Math.max(0, Math.min(1, .5 + v * SPREAD)) * 255), H = N * SURFACES.length, colour = Buffer.alloc(N * H * 3), high = Buffer.alloc(N * H);
for (const [k, { from: name }] of SURFACES.entries()) {
  const L = files(path.join(from, name)), map = kind => L.find(f => KINDS[kind].test(f)), rough = even(await grey(map('rough')), 4), height = map('height') ? even(await grey(map('height')), 8) : rough.map(v => -v);
  const d = await sharp(map('normal')).removeAlpha().resize(N, N, { kernel: 'lanczos3' }).raw().toBuffer(), slope = c => Float32Array.from({ length: N * N }, (_, i) => -(d[i * 3 + c] / 127.5 - 1) / Math.max(.2, d[i * 3 + 2] / 127.5 - 1)); let x = slope(0), y = slope(1); const flat = [x, y].every(a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length) < .012);
  if (flat) { const g = (i, j) => height[(j + N) % N * N + (i + N) % N]; x = Float32Array.from({ length: N * N }, (_, i) => g(i % N + 1, i / N | 0) - g(i % N - 1, i / N | 0)); y = Float32Array.from({ length: N * N }, (_, i) => g(i % N, (i / N | 0) - 1) - g(i % N, (i / N | 0) + 1)); }
  x = even(x); y = even(y); for (let i = 0, o = k * N * N; i < N * N; i++, o++) { colour[o * 3] = byte(x[i]); colour[o * 3 + 1] = byte(y[i]); colour[o * 3 + 2] = byte(rough[i]); high[o] = byte(height[i]); }
  console.log(name, flat ? 'slopes taken from the height' : 'slopes of the scan');
}
const out = async (b, channels, file, quality) => { await sharp(b, { raw: { width: N, height: H, channels } }).webp({ quality, effort: 6, smartSubsample: true }).toFile(file); console.log(file, Math.round(fs.statSync(file).size / 1024) + ' KB'); };
await out(colour, 3, 'public/data/surfaces.webp', 58); await out(high, 1, 'public/data/surfaces-h.webp', 45);
