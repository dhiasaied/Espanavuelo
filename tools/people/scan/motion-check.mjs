/** Does the mesh of a baked person bear what motion.js asks of it? Measures lips that pass through each other and lids that do not meet, for every mood, every pair of moods, and p, b, m spoken in every mood.
 *   node tools/people/scan/motion-check.mjs [Female_Adult_05 ...] [--raw]     --raw: without the limits of fit() */
import fs from 'node:fs';
import { MOODS, blend } from '../../../src/people/head/moods.js';
import { fit, still } from '../../../src/people/head/shapes.js';
import { speech, speak } from '../../../src/people/head/speech.js';

const args = process.argv.slice(2), raw = args.includes('--raw'), people = args.filter(a => !a.startsWith('--')), DIR = 'work/faces-lab/out/motion/';
const mean = a => a.reduce((s, v) => s + v, 0) / a.length, add = (a, b) => { const o = { ...a }; for (const q in b) o[q] = (o[q] || 0) + b[q]; return o; };
let failed = 0;
for (const who of people.length ? people : ['Female_Adult_05', 'Medical_Male_01']) {
  const info = JSON.parse(fs.readFileSync(`${DIR}${who}.json`)), file = fs.readFileSync(`${DIR}${who}.bin`), bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.length), n = info.points;
  let at = n * (12 + 8 + 4 + 16 + 4 + 4) + info.triangles.reduce((s, v) => s + v, 0) * 4;
  const P = new Float32Array(bytes, 0, n * 3), shapes = Object.fromEntries(info.shapes.map(name => { const a = new Float32Array(bytes, at, n * 3); at += n * 12; return [name, a]; })), eye = (info.eyes[0][1] + info.eyes[1][1]) / 2;
  const size = (a, i) => Math.hypot(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]), moved = (i, face, k) => { let v = P[i * 3 + k]; for (const name in face) if (face[name] && shapes[name]) v += shapes[name][i * 3 + k] * face[name]; return v; };
  const pairs = (A, B, face, near) => A.map(a => { let best = null, d = near; for (const b of B) { const e = Math.hypot(...[0, 1, 2].map(k => moved(a, face, k) - moved(b, face, k))); if (e < d) { d = e; best = b; } } return best == null ? null : [a, best, moved(a, face, 1) - moved(best, face, 1)]; }).filter(Boolean);
  const all = Array.from({ length: n }, (_, i) => i), mouth = all.filter(i => Math.abs(P[i * 3]) < .022 && P[i * 3 + 1] < eye - .04 && size(shapes.mouthClose, i) + size(shapes.mouthRollUpper, i) + size(shapes.mouthRollLower, i) > .001), jaw = i => -shapes.jawOpen[i * 3 + 1];
  const lips = pairs(mouth.filter(i => jaw(i) < .006), mouth.filter(i => jaw(i) > .018), {}, .004);
  const lids = ['_L', '_R'].map(side => pairs(all.filter(i => -shapes['eyeBlink' + side][i * 3 + 1] > .004), all.filter(i => size(shapes['eyeBlink' + side], i) < .003 && size(shapes['eyeSquint' + side], i) > .0002), { ['eyeBlink' + side]: 1 }, .0025));
  const measure = (face, shut = 0) => { const f = raw ? { ...still(), ...face, mouthClose: 0 } : fit({ ...still(), ...face }, shut, info.gaps), gap = list => mean(list.map(([a, b, g]) => moved(a, f, 1) - moved(b, f, 1) - g)) * 1000; return { lips: gap(lips), lids: lids.map(gap) }; };
  const names = Object.keys(MOODS), cross = [], blinks = [], shuts = [], plan = speech('Buy me a map, Bob. Five very big problems.');
  for (const a of names) for (const b of names) if (a <= b) { const face = a === b ? blend(a) : add(blend(a), blend(b)); cross.push([a + '+' + b, measure(face).lips]); blinks.push([a + '+' + b, ...measure(add(face, { eyeBlink_L: 1, eyeBlink_R: 1, eyeLookDown_L: .3, eyeLookDown_R: .3 })).lids]); }
  for (const name of names) for (const s of plan.sounds) if ('pbm'.includes(s.s)) { const said = speak(plan, (s.from + s.to) / 2, { visemes: true }); shuts.push([`${name} [${s.s}]`, measure(add(blend(name), said.face), said.shut).lips]); }
  console.log(`${who}: ${lips.length} pairs of points on the lips, ${lids.map(l => l.length).join(' and ')} on the lids`);
  for (const [title, rows, bad] of [['lips pass through each other', cross, r => r[1] < -1.5], ['lids do not meet in a blink, or cross', blinks, r => r.slice(1).some(v => v > .4 || v < -1.6)], ['lips apart on p, b, m, or crossed', shuts, r => r[1] > .6 || r[1] < -1.8]]) {
    const wrong = rows.filter(bad), worst = rows.toSorted((p, q) => Math.max(...q.slice(1).map(Math.abs)) - Math.max(...p.slice(1).map(Math.abs)))[0];
    failed += wrong.length;
    console.log(`  ${title}: ${wrong.length} of ${rows.length}; farthest ${worst[0]} ${worst.slice(1).map(v => v.toFixed(1)).join(', ')} mm`);
  }
}
process.exitCode = failed && !raw ? 1 : 0;
