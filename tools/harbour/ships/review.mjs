import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { build } from 'vite';
import { open } from '../../chrome.mjs';

const [out, views = 'bow', ...ids] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const result = await build({ configFile: false, logLevel: 'error', build: { write: false, lib: { entry: 'tools/harbour/ships/camera.js', name: 'review', formats: ['iife'] } } });
const { p, close, errors } = await open('about:blank');
try {
  await p.addScriptTag({ content: [result].flat()[0].output.find(chunk => chunk.type === 'chunk').code });
  const names = ids.length ? ids : await p.evaluate(() => review.names);
  for (const mode of views.split(',')) {
    const frames = [];
    for (const id of names) {
      const data = await p.evaluate(([name, view]) => review.picture(name, view === 'stern' ? .74 : view === 'side' ? 0 : -.5, view === 'side' ? .03 : view === 'stern' ? .35 : .19, view === 'night', view === 'far'), [id, mode]);
      const frame = sharp(Buffer.from(data, 'base64'));
      await frame.clone().webp({ quality: 94 }).toFile(join(out, `${id}-${mode}.webp`));
      frames.push({ input: await frame.resize(720).png().toBuffer(), top: Math.floor(frames.length / 2) * 310, left: frames.length % 2 * 720 });
    }
    await sharp({ create: { width: 1440, height: 310 * Math.ceil(names.length / 2), channels: 3, background: '#14283b' } }).composite(frames).webp({ quality: 92 }).toFile(join(out, `${mode}.webp`));
    console.log(mode, names.length, 'ships');
  }
  if (errors.length) throw Error(errors.slice(0, 3).join('\n'));
} finally {
  await close();
}
