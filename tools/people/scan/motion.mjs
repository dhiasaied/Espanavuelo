/** Pictures and film of src/people/head/motion.js in clay.
 *   node tools/people/scan/motion.mjs moods|speech|reaction|gestures|eyes|film [--out folder] [--who mathilda] [--text "..."] [--lang ca] [--kind funny] [--plain: without the head of mesh.js] [--silent] [--at 1,2.5: pictures of the film at these seconds]
 * Needs the people of work/faces-lab/out/motion: tools/people/scan/motion-people.py */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import sharp from 'sharp';
import { serve } from '../../serve.mjs';
import { open } from '../../chrome.mjs';

const [what = 'moods', ...rest] = process.argv.slice(2), option = (name, or) => { const i = rest.indexOf('--' + name); return i < 0 ? or : rest[i + 1]; };
const out = path.resolve(option('out', 'work/faces-lab/new')), server = await serve(), page = await open(`http://127.0.0.1:${server.port}/tools/people/scan/motion.html`, { w: 1280, h: 720 }), p = page.p;
fs.mkdirSync(out, { recursive: true });

/** Pictures of a scene of motion-scenes.js side by side with their names. */
async function sheet(name, scene, args, { w = 460, h = 520, cols = 4 } = {}) {
  const shots = await p.evaluate(async ([scene, args, w, h]) => { const S = await import('/tools/people/scan/motion-scenes.js'); return S.pictures(window.BENCH, scene, args, w, h); }, [scene, args, w, h]);
  const tiles = shots.flatMap(({ label, url }, i) => {
    const left = (i % cols) * w, top = Math.floor(i / cols) * h, text = Buffer.from(`<svg width="${w}" height="30"><rect width="${w}" height="30" fill="#000" fill-opacity=".45"/><text x="10" y="21" font-family="Helvetica" font-size="17" fill="#fff">${label.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></svg>`);
    return [{ input: Buffer.from(url.split(',')[1], 'base64'), left, top }, { input: text, left, top: top + h - 30 }];
  });
  const file = path.join(out, `motion-${name}.png`);
  await sharp({ create: { width: cols * w, height: Math.ceil(shots.length / cols) * h, channels: 3, background: '#111' } }).composite(tiles).png().toFile(file);
  console.log(file, shots.length, 'pictures');
}

/** Voices of this computer for the lines of the film, only to judge lips by: { seconds, loud: 50 values a second, file }. */
function voices(lines) {
  const folder = path.resolve('work/faces-lab/out/motion');
  return lines.map((line, i) => {
    const file = path.join(folder, `line-${i}.aiff`);
    execFileSync('say', ['-v', { hilario: 'Daniel', mathilda: 'Samantha' }[line.who], '-r', '178', '-o', file, line.text.replace(/\*/g, '')]);
    const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], { maxBuffer: 1e8 }), a = new Int16Array(raw.buffer, raw.byteOffset, raw.length >> 1), loud = [];
    for (let k = 0; k < a.length; k += 320) { let e = 0; for (let j = k; j < Math.min(a.length, k + 320); j++) e += a[j] * a[j]; loud.push(Math.sqrt(e / 320)); }
    const top = Math.max(...loud), first = loud.findIndex(v => v > top * .06), last = loud.findLastIndex(v => v > top * .06);
    return { file, lead: first / 50, seconds: (last - first) / 50, loud: loud.slice(first, last + 1).map(v => Math.min(1, v / top * 1.6)) };
  });
}

async function film(name, fps = 30, w = 1280, h = 720) {
  const lines = await p.evaluate(async () => (await import('/tools/people/scan/motion-scenes.js')).LINES), spoken = rest.includes('--silent') ? [] : voices(lines);
  const seconds = await p.evaluate(async v => { const S = await import('/tools/people/scan/motion-scenes.js'); return window.FILM = await S.film(window.BENCH, v), window.FILM.seconds; }, spoken.map(({ seconds, loud }) => ({ seconds, loud })));
  const only = option('at', null);
  if (only) { const times = only.split(',').map(Number), tiles = []; for (const t of times) tiles.push(Buffer.from((await p.evaluate(([t, w, h]) => window.FILM.frame(t, w, h).toDataURL('image/png'), [t, 640, 360])).split(',')[1], 'base64')); await sharp({ create: { width: 1920, height: 360 * Math.ceil(times.length / 3), channels: 3, background: '#111' } }).composite(tiles.map((input, i) => ({ input, left: i % 3 * 640, top: Math.floor(i / 3) * 360 }))).png().toFile(path.join(out, 'motion-film.png')); return console.log(path.join(out, 'motion-film.png')); }
  const file = path.join(out, `${name}.mp4`), inputs = spoken.flatMap(v => ['-i', v.file]), delays = spoken.map((v, i) => `[${i + 1}]adelay=${Math.max(0, Math.round((lines[i].at - v.lead) * 1000))}:all=1[v${i}]`), mixed = spoken.length ? ['-filter_complex', `${delays.join(';')};${spoken.map((_, i) => `[v${i}]`).join('')}amix=inputs=${spoken.length}:normalize=0,apad[a]`, '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '128k', '-t', String(seconds)] : [];
  const f = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', ...inputs, ...mixed, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] }), done = new Promise((ok, no) => f.on('close', c => c ? no(new Error('ffmpeg ' + c)) : ok()));
  const total = Math.round(seconds * fps), t0 = Date.now();
  for (let i = 0; i < total; i += 10) {
    const frames = await p.evaluate(([i, n, fps, w, h]) => Array.from({ length: n }, (_, k) => window.FILM.frame((i + k) / fps, w, h).toDataURL('image/jpeg', .94)), [i, Math.min(10, total - i), fps, w, h]);
    for (const u of frames) if (!f.stdin.write(Buffer.from(u.split(',')[1], 'base64'))) await new Promise(r => f.stdin.once('drain', r));
  }
  f.stdin.end();
  await done;
  console.log(file, total, 'frames', ((Date.now() - t0) / 1000).toFixed(0), 's');
}

try {
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 });
  const who = option('who', 'mathilda');
  await p.evaluate(plain => { window.BENCH.plain = plain; }, rest.includes('--plain') || what === 'shapes');
  if (what === 'moods') await sheet('expressions', 'moods', { who, names: option('names', '').split(',').filter(Boolean) });
  else if (what === 'shapes') await sheet('shapes', 'shapes', { who, k: +option('k', 1), names: option('names', '').split(',').filter(Boolean) }, option('names', '') ? { w: 480, h: 420, cols: 4 } : { w: 300, h: 330, cols: 8 });
  else if (what === 'speech') await sheet('speech', 'speech', { who, text: option('text', 'Tell me about a problem you found, and how you fixed it.'), lang: option('lang', 'en') }, { w: 400, h: 400 });
  else if (what === 'reaction') await sheet('reaction', 'reaction', { who: option('who', 'hilario'), kind: option('kind', 'funny'), seed: +option('seed', 3) });
  else if (what === 'gestures') await sheet('gestures', 'gestures', { who }, { w: 520, h: 520 });
  else if (what === 'clips') await sheet('clips', 'clips', { who, shift: [0, .12, .16] }, { w: 300, h: 300, cols: 8 });
  else if (what === 'eyes') await sheet('eyes', 'eyes', { who }, { w: 560, h: 260, cols: 3 });
  else if (what === 'mouth') await sheet('mouth', 'mouth', { who, names: option('names', 'laugh,surprise,disgust').split(',') }, { w: 600, h: 520, cols: 2 });
  else if (what === 'views') await sheet('views', 'views', { who, mood: option('mood', 'smile') }, { w: 700, h: 800, cols: 3 });
  else if (what === 'film') await film('motion');
  else throw new Error('no such picture: ' + what);
  if (page.errors.length) console.log('errors', page.errors.slice(0, 5));
} finally { await page.close(); server.close(); }
