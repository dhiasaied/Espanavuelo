import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { play } from '../game.mjs';

/**
 * Films shots in the real game, one frame after the other: node tools/port/cinema.mjs folder [shot ...]
 *   --cut waterfront|shots   the list of shots: a file beside this one, or the path of another .mjs
 *   --w 1920 --h 1080 --fps 60 --subs 4 --shutter .5   subs: slivers of time in a frame, each with its own sharpened picture
 *   --first 24                only so many frames of each shot, to see how long one takes
 *   --stills 0,.5,1          pictures at these parts of each shot, and a sheet of them, instead of films
 * Writes folder/<shot>.mkv, nearly without loss. Every shot has a browser of its own, so that a long film does not fill the memory. Needs ffmpeg.
 */
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i < 0 ? fallback : args.splice(i, 2)[1];
};
const width = +option('w', 1920), height = +option('h', 1080), fps = +option('fps', 60);
const subs = +option('subs', 4), shutter = +option('shutter', .5), cut = option('cut', 'waterfront');
const first = +option('first', Infinity), stills = option('stills', '').split(',').filter(Boolean).map(Number);
const [folder = 'work/port/film', ...wanted] = args, out = path.resolve(folder);
const { SHOTS } = await import(cut.endsWith('.mjs') ? path.resolve(cut) : `./${cut}.mjs`);
const unknown = wanted.filter(name => !SHOTS.some(shot => shot.name === name));
if (unknown.length) throw new Error(`No shot named ${unknown.join(', ')} in ${cut}`);
const shots = SHOTS.filter(shot => !wanted.length || wanted.includes(shot.name));
fs.mkdirSync(out, { recursive: true });

/** Takes the pictures that the page posts to /<number> and hands them on in their order. */
async function inbox() {
  let use, next = 0;
  const early = new Map();
  const server = http.createServer((request, reply) => {
    const parts = [];
    request.on('data', part => parts.push(part));
    request.on('end', () => {
      early.set(+request.url.slice(1), [Buffer.concat(parts), reply]);
      pump();
    });
  });
  let busy = false;
  async function pump() {
    if (busy) return;
    busy = true;
    for (let one; (one = early.get(next)); next++) {
      early.delete(next);
      await use(one[0], next);
      one[1].end();
    }
    busy = false;
  }
  await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  return { url: `http://127.0.0.1:${server.address().port}`, start(f) { use = f; next = 0; } };
}

/** A browser with the game in it. It loads in a small window: there it draws many pictures of its own, one for each material it makes ready. */
async function studio() {
  const game = await play({ w: 640, h: 360, wait: 280000 });
  game.p.setDefaultTimeout(0);
  await game.p.setViewportSize({ width, height });
  await game.p.evaluate(async options => {
    const { Reel } = await import('./tools/port/reel.js');
    window.REEL = new Reel(options);
  }, { subs, fps, shutter });
  return game;
}

/** Closes a browser, but does not wait for ever for one that hangs. */
const shut = game => Promise.race([game.close(), new Promise(done => setTimeout(done, 15000))]);

const box = await inbox(), sheet = [];
let game = await studio();
for (const [i, shot] of shots.entries()) {
  if (i && !stills.length) { await shut(game); game = await studio(); }
  const count = Math.round((shot.length ?? shot.seconds) * fps), from = Date.now();
  const about = await game.p.evaluate(shot => REEL.stage(shot), shot), staged = Date.now() - from;
  const [w, h] = await game.p.evaluate(() => REEL.dots);
  if (w !== width || h !== height) throw new Error(`The game draws ${w} x ${h}, not ${width} x ${height}`);
  const frames = stills.length ? stills.map(t => Math.min(count - 1, Math.round(t * count))) : Array.from({ length: Math.min(count, first) }, (_, n) => n);
  let film, done;
  if (stills.length) box.start(async (pixels, n) => {
    const file = path.join(out, `${shot.name}-${stills[n]}.png`);
    await sharp(pixels, { raw: { width, height, channels: 4 } }).flip().removeAlpha().png({ compressionLevel: 4 }).toFile(file);
    sheet.push(file);
  });
  else {
    const file = path.join(out, shot.name + '.mkv');
    film = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', `${fps}`, '-i', '-', '-vf', 'vflip,scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '8', '-pix_fmt', 'yuv420p10le', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', file + '.part.mkv'], { stdio: ['pipe', 'inherit', 'inherit'] });
    done = new Promise((ok, no) => film.on('close', code => code ? no(new Error(`ffmpeg ended with ${code}`)) : ok(fs.renameSync(file + '.part.mkv', file))));
    box.start(pixels => film.stdin.write(pixels) ? null : new Promise(ok => film.stdin.once('drain', ok)));
  }
  const begun = Date.now();
  const result = await game.p.evaluate(([url, frames, still]) => REEL.roll(url, frames, still), [box.url, frames, !!stills.length]);
  film?.stdin.end();
  await done;
  console.log(shot.name, JSON.stringify({ frames: frames.length, stage: Math.round(staged / 1000), each: Math.round((Date.now() - begun) / frames.length), ...about, ...result }));
  if (game.errors.length) console.log('page:', [...new Set(game.errors.splice(0))].slice(0, 6));
}
await shut(game);
if (sheet.length > 1) execFileSync('node', ['tools/grid.mjs', path.join(out, '_sheet.png'), String(stills.length > 2 ? stills.length : 2), '640', ...sheet]);
process.exit(0);
