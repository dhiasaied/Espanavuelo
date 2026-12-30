import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { OUTFITS, outfitFile } from '../../src/people/wardrobe.js';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const ids = process.argv.slice(2).filter(a => !a.startsWith('-'));
const all = fs.readdirSync(path.join(HERE, 'cast')).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4));
const list = !ids.length || ids[0] === 'all' ? all : ids;
const jobs = list.flatMap(id => id.includes(':') || id.startsWith('film-') ? [id] : Array.from({ length: OUTFITS }, (_, i) => `${id}:${i}`));
if (process.env.DEBUG) fs.mkdirSync(path.join(ROOT, 'work/people'), { recursive: true });

async function run() {
  const bad = [];
  async function worker() {
    while (jobs.length) {
      const name = jobs.shift(), t = Date.now();
      let output = '';
      const code = await new Promise(resolve => {
        const c = spawn(process.execPath, [fileURLToPath(import.meta.url), name, ...process.argv.slice(2).filter(a => a.startsWith('-'))], { cwd: ROOT });
        c.stdout.on('data', d => output += d);
        c.stderr.on('data', d => output += d);
        c.on('close', resolve);
      });
      console.log(name, code ? 'FAILED ' + output.slice(-1200) : output.trim().split('\n').slice(process.env.DEBUG ? -7 : -1).join('\n'), Math.round((Date.now() - t) / 1000) + ' s');
      if (code) bad.push(name);
    }
  }
  await Promise.all(Array.from({ length: +(process.env.JOBS || 4) }, worker));
  if (bad.length) throw new Error('Failed builds: ' + bad.join(' '));
}

async function build(job) {
  const [id, number = '0'] = job.split(':'), index = Number(number);
  if (!all.includes(id) || !Number.isInteger(index) || index < 0 || index >= OUTFITS) throw new Error(`Unknown outfit ${job}`);
  const spec = (await import(pathToFileURL(path.join(HERE, 'cast', id + '.mjs')))).default;
  spec.id = id;
  const portrait = { office_woman: 'young_caucasian_female', office_man: 'middleage_caucasian_male', student_m: 'young_asian_male', mum: 'young_african_female', chore_man: 'young_caucasian_male2' }[id];
  if (portrait) spec.skin = { ...spec.skin, portrait };
  const out = {
    file: path.join(ROOT, 'public/data/people', outfitFile(id, index) + '.json'),
    debug: process.env.DEBUG && path.join(ROOT, 'work/people', id + (index ? '-' + index : '')),
  };
  if (spec.fine) {
    const { fine } = await import('./fine.mjs');
    return fine(spec, { ...out, faceOnly: process.argv.includes('--face') });
  }
  const G = await import('./garments.mjs'), H = await import('./hair.mjs'), X = await import('./extras.mjs'), W = await import('./swimwear.mjs');
  const { bake } = await import('./bake.mjs');
  const { subdivide, Field, smooth } = await import('./geo.mjs');
  const { bodyRig, wrapSkin, faceLimit } = await import('./gnm.mjs');
  const { dress } = await import('./outfits.mjs');
  const p = G.person(spec);
  const { eye, l, r, lips, chin, top, nose } = H.face(p);
  const face = { eye, span: r[0] - l[0], mouth: lips[0], chin: chin[1], top: top[1], nose };
  const head = portrait ? v => .005 * smooth(face.chin - .002, face.chin - .02, v.y) : faceLimit(face);
  const skin = p.skin = subdivide(p.skin, 1);
  wrapSkin(skin.P, skin.t.map(i => skin.c[i]), { face, rig: bodyRig(p.j), seed: p.seed },
    v => v.y > face.chin - .02 ? head(v) : .005);
  p.field = new Field([-.62, -.03, -.42], [.62, p.top + .12, .42]).add(skin);
  const kit = { ...G, ...H, ...X, ...W };
  const pieces = id.startsWith('film-') ? spec.wear(p, kit) : await dress(p, kit, index);
  await bake(p, spec, pieces, out, { log: console.log, size: 1024, ...spec.grade, tris: [24000, 3400, spec.grade?.tris[2] ?? 360] });
}

if (jobs.length === 1) await build(jobs[0]);
else await run();
