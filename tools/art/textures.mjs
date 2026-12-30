/**
 * Makes the PBR textures of src/art/manifest.js from CC0 scans.
 *   node tools/art/textures.mjs [name ...]    -> public/data/art/textures/<name>/{colour,normal,orm,relief}.webp
 * A scan that is not in work/art/scans yet is fetched from ambientCG or Poly Haven. What is fetched is only ever read as pictures.
 */
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import sharp from 'sharp';
import { ROOT } from '../serve.mjs'; import { SURFACES } from '../../src/art/manifest.js';
import { matsynth } from './matsynth.mjs';

const SCANS = path.join(ROOT, 'work/art/scans'), KINDS = { colour: /_Color\.jpg$|_diff_.*\.jpg$/, normal: /_NormalGL\.jpg$|_nor_gl_.*\.jpg$/, rough: /_Roughness\.jpg$|_rough_.*\.jpg$/, metal: /_Metalness\.jpg$|_metal_.*\.jpg$/, shade: /_AmbientOcclusion\.jpg$|_ao_.*\.jpg$/, height: /_Displacement\.jpg$|_disp_.*\.jpg$/ };

async function get(url) {
  const r = await fetch(url, { headers: { 'user-agent': 'espanavuelo-art-pipeline' } }); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

/** Fetches a scan into a folder of its own. ambientCG names start with a capital, those of Poly Haven do not. */
async function fetchScan(id, dir) {
  const part = dir + '.part'; fs.rmSync(part, { recursive: true, force: true }); fs.mkdirSync(part, { recursive: true });
  if (/^[A-Z]/.test(id)) {
    const zip = part + '.zip'; fs.writeFileSync(zip, await get(`https://ambientcg.com/get?file=${id}_2K-JPG.zip`)); execFileSync('unzip', ['-qo', zip, '*.jpg', '-d', part]); fs.rmSync(zip);
  } else {
    const files = JSON.parse(await get(`https://api.polyhaven.com/files/${id}`));
    for (const kind of ['Diffuse', 'nor_gl', 'Rough', 'AO', 'Displacement']) { const f = files[kind]?.['2k']?.jpg; if (f) fs.writeFileSync(path.join(part, path.basename(new URL(f.url).pathname)), await get(f.url)); }
  }
  fs.renameSync(part, dir);
}

async function scanFiles(id) {
  const dir = path.join(SCANS, id);
  if (!fs.existsSync(dir)) await fetchScan(id, dir);
  const files = fs.readdirSync(dir), maps = {};
  for (const [kind, pattern] of Object.entries(KINDS)) {
    const file = files.find(f => pattern.test(f));
    if (file) maps[kind] = path.join(dir, file);
  }
  return maps;
}

const bright = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, dots = v => Math.round(255 * Math.min(1, Math.max(0, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)));
/** Brings a picture to a mean colour and takes some of its own colours away. */
async function toned(picture, { size: N, tone, pale }) {
  const raw = await picture.toColourspace('srgb').raw().toBuffer(), v = Float32Array.from(raw, bright), sum = [0, 0, 0];
  for (let i = 0; i < v.length; i += 3) { const grey = v[i] * .2126 + v[i + 1] * .7152 + v[i + 2] * .0722; for (let k = 0; k < 3; k++) sum[k] += v[i + k] = grey + (v[i + k] - grey) * pale; }
  const gain = sum.map((q, k) => bright(tone >> 16 - k * 8 & 255) / (q / N / N));
  return sharp(Buffer.from(Uint8Array.from(v, (q, i) => dots(q * gain[i % 3]))), { raw: { width: N, height: N, channels: 3 } });
}

const only = process.argv.slice(2), names = Object.keys(SURFACES).filter(n => SURFACES[n].maps.length && (!only.length || only.includes(n)));
for (const name of names) {
  const s = SURFACES[name], out = path.join(ROOT, 'public/data/art/textures', name);
  const maps = s.matsynth ? await matsynth(s.matsynth, s) : await scanFiles(s.from);
  const scan = kind => maps[kind], N = s.size, square = f => sharp(f).resize(N, N, { kernel: 'lanczos3', fit: 'fill' }).removeAlpha();
  const grey = async (kind, otherwise) => { const f = scan(kind); return f ? square(f).extractChannel(0).raw().toBuffer() : Buffer.alloc(N * N, otherwise); };
  const relief = async () => { const [n, h] = await Promise.all([square(scan('normal')).raw().toBuffer(), grey('height', 128)]), rgb = Buffer.alloc(N * N * 3), low = h.reduce((a, b) => Math.min(a, b), 255), high = h.reduce((a, b) => Math.max(a, b), 0); for (let i = 0; i < N * N; i++) { rgb[i * 3] = n[i * 3]; rgb[i * 3 + 1] = n[i * 3 + 1]; rgb[i * 3 + 2] = 255 * (h[i] - low) / (high - low || 1); } return sharp(rgb, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 90, smartSubsample: true }); };
  const make = { relief, colour: async () => (await toned(square(scan('colour')), s)).webp({ quality: 86 }), normal: async () => square(scan('normal')).webp({ quality: 90, smartSubsample: true }), orm: async () => { const [o, r, m] = await Promise.all([grey('shade', 255), grey('rough', 255 * s.roughness), grey('metal', 255 * s.metalness)]), rgb = Buffer.alloc(N * N * 3); for (let i = 0; i < N * N; i++) { rgb[i * 3] = o[i]; rgb[i * 3 + 1] = r[i]; rgb[i * 3 + 2] = m[i]; } return sharp(rgb, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 88, smartSubsample: true }); } };
  fs.mkdirSync(out, { recursive: true });
  for (const map of s.maps) { const f = path.join(out, map + '.webp'); await (await make[map]()).toFile(f); console.log(path.relative(ROOT, f), Math.round(fs.statSync(f).size / 1024), 'KB'); }
}
