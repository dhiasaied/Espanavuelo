/**
 * Makes the art of the game: what src/art/manifest.js lists, into public/data/art. Needs Blender 5.3 or later (BLENDER=path if it is not on the PATH).
 *   node tools/art/build.mjs                  everything
 *   node tools/art/build.mjs course smoke     only these kits, surfaces and sprite sheets
 * Then look at it (tools/art/look.py) and run tools/art/check.mjs.
 */
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawnSync } from 'node:child_process'; import sharp from 'sharp';
import { Logger, NodeIO, Verbosity } from '@gltf-transform/core'; import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'; import { dedup, meshopt, prune, quantize, weld } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { ROOT } from '../serve.mjs'; import { KITS, SHEETS, SURFACES } from '../../src/art/manifest.js'; import { KINDS } from '../../src/play/course-kinds.js';

const HERE = import.meta.dirname, OUT = path.join(ROOT, 'public/data/art'), RAW = path.join(ROOT, 'work/art/raw'), kb = f => `${path.relative(ROOT, f)} ${Math.round(fs.statSync(f).size / 1024)} KB`;
const SCRIPTS = { smoke: 'puffs', shards: 'shards', feathers: 'feathers' }, painted = Object.keys(SURFACES).filter(n => SURFACES[n].maps.length), all = [...Object.keys(KITS), ...painted, ...Object.keys(SHEETS)];
const asked = process.argv.slice(2), wanted = asked.length ? asked : all, strange = asked.filter(n => !all.includes(n)); if (strange.length) { console.error(`Not in src/art/manifest.js: ${strange.join(', ')}. There is: ${all.join(', ')}.`); process.exit(2); }

/** Runs a script of tools/art inside Blender and passes on what it says about its work. */
function blender(script, ...args) {
  const r = spawnSync(process.env.BLENDER || 'blender', ['-b', '--factory-startup', '--python-exit-code', '1', '-P', path.join(HERE, script), '--', ...args], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.error || r.status) { console.error(`tools/art/${script} failed in Blender: ${r.error?.message || r.stderr.trim()}`); process.exit(1); }
  for (const l of r.stdout.split('\n')) if (/^(model|sheet) /.test(l)) console.log(' ', l);
}

await MeshoptEncoder.ready; await MeshoptDecoder.ready; fs.mkdirSync(RAW, { recursive: true });
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

for (const kit of Object.keys(KITS).filter(k => wanted.includes(k))) {
  const raw = path.join(RAW, kit + '.glb'), kinds = path.join(RAW, 'kinds.json'), out = path.join(OUT, 'models', kit + '.glb'); fs.writeFileSync(kinds, JSON.stringify(KINDS)); fs.mkdirSync(path.dirname(out), { recursive: true });
  blender(`models/${kit}.py`, ...(kit === 'course' ? [kinds] : []), raw);
  const doc = await io.read(raw); for (const p of doc.getRoot().listMeshes().flatMap(m => m.listPrimitives())) if (!painted.includes(p.getMaterial().getName())) p.setAttribute('TEXCOORD_0', null);
  const bits = { quantizePosition: 14, quantizeTexcoord: 14, quantizeColor: 8, quantizeNormal: 8 }; doc.setLogger(new Logger(Verbosity.ERROR)); await doc.transform(dedup({ keepUniqueNames: true }), quantize(bits), weld(), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'high', ...bits })); await io.write(out, doc); console.log(kb(out));
}
const scans = painted.filter(n => wanted.includes(n)); if (scans.length) execFileSync(process.execPath, [path.join(HERE, 'textures.mjs'), ...scans], { stdio: 'inherit' });
for (const name of Object.keys(SHEETS).filter(n => wanted.includes(n))) {
  const raw = path.join(RAW, name + '.png'), out = path.join(OUT, 'sprites', name + '.webp'), s = SHEETS[name]; fs.mkdirSync(path.dirname(out), { recursive: true });
  blender(`sprites/${SCRIPTS[name]}.py`, raw, String(s.size));
  const { width, height } = await sharp(raw).metadata(); if (width !== s.cols * s.size || height !== s.rows * s.size) throw new Error(`${name}: ${width} x ${height} dots, but src/art/manifest.js says ${s.cols * s.size} x ${s.rows * s.size}`);
  await sharp(raw).webp({ quality: 90, alphaQuality: 95, smartSubsample: true, exact: true }).toFile(out); console.log(kb(out));
}
