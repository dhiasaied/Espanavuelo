import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { open } from '../chrome.mjs';
import { serve, ROOT } from '../serve.mjs';
import { BRIGHT, MIST, PICTURES } from '../../src/norrsken/mirrors.js';

/** Takes the pictures the mirrors show from the baked house: one column a mirror, by day above, at night below, a little misted. Run it after a bake of a floor that has mirrors. */
const W = 1024,
  H = 320,
  file = path.join(ROOT, 'public/data/norrsken/mirrors.webp'),
  names = Object.keys(PICTURES),
  blank = () => sharp({ create: { width: W * names.length, height: H * 2, channels: 3, background: '#555' } });
if (!fs.existsSync(file)) await blank().webp().toFile(file);
const s = await serve(ROOT),
  g = await open(`http://127.0.0.1:${s.port}/tools/norrsken/look.html`, { w: 640, h: 360 });
await g.p.waitForFunction(() => window.ready, null, { timeout: 90000 });
const cells = [];
for (const [i, name] of names.entries())
  for (const [j, hour] of ['noon', 'night'].entries()) {
    const light = await g.p.evaluate(([m, hour, w, h]) => reflection(m, hour, w, h), [PICTURES[name], hour, W, H]),
      rgb = Buffer.alloc(W * H * 3);
    for (let k = 0; k < W * H; k++) for (let c = 0; c < 3; c++) rgb[k * 3 + c] = Math.round(Math.sqrt(Math.min(1, Math.max(0, light[k * 4 + c]) / BRIGHT)) * 255);
    cells.push({ input: await sharp(rgb, { raw: { width: W, height: H, channels: 3 } }).flip().flop(PICTURES[name].side < 0).blur((MIST.soft * W) / (PICTURES[name].z[1] - PICTURES[name].z[0])).png().toBuffer(), left: i * W, top: j * H });
  }
await blank().composite(cells).webp({ quality: 92, smartSubsample: true }).toFile(`${file}.new`);
fs.renameSync(`${file}.new`, file);
console.log(`mirrors.webp: ${names.join(', ')}, ${(fs.statSync(file).size / 1024).toFixed(0)} KB${g.errors.length ? `, errors: ${g.errors.slice(0, 3)}` : ''}`);
await g.close();
s.close();
process.exit(g.errors.length ? 1 : 0);
