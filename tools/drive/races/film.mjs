/**
 * Films the races of the game, picture by picture, with the sound the game makes to each of them, at any size.
 *   node tools/drive/races/film.mjs shoot <tiny|draft|full> [ids]    takes into work/races/<size>/<id>: the picture, the display over it, the sound, a log
 *   node tools/drive/races/film.mjs join <size>                                        where each take begins, for sound.py too
 *   node tools/drive/races/film.mjs cook                                               the sounds of the game that sound.py uses by themselves
 *   node tools/drive/races/film.mjs join <size> <new.mp4> [sound.wav] [card.png]       the takes in the order of cut.json, with their words; the card fades in over the last shot
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ROOT } from '../../serve.mjs';
import { captions } from './captions.mjs';
import { start, PAGE, SIZES } from './rig.mjs';
import { SHOTS } from './shots.js';

const HERE = path.dirname(fileURLToPath(import.meta.url)), FPS = 60, TAIL = 24, DRAWN = 40, FEW = 30;
const folder = (size, id = '') => path.join(ROOT, 'work/races', size, id);
const ffmpeg = (args, o = {}) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: ['ignore', 'inherit', 'inherit'], ...o });
const nearly = size => ['-c:v', 'libx264rgb', '-preset', size === 'full' ? 'veryfast' : 'ultrafast', '-crf', size === 'full' ? '5' : '12', '-pix_fmt', 'rgb24'];

async function take(G, s, size) {
  const { p, cdp } = G, [W, H] = SIZES[size], dir = folder(size, s.id), N = Math.round(s.sec * FPS), warm = Math.round((s.warm || 0) * FPS), cold = Math.max(0, warm - DRAWN), [w, h] = PAGE, rows = [], files = []; let sound, t0;
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(path.join(dir, 'display'), { recursive: true });
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: W / w, mobile: false }); await p.waitForTimeout(300);
  await p.evaluate(([id, frames]) => stage.set(shots.find(s => s.id === id), frames), [s.id, warm + N + TAIL]);
  const picture = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-vf', 'vflip', ...nearly(size), path.join(dir, 'picture.mkv')], { stdio: ['pipe', 'inherit', 'inherit'] }), written = new Promise((ok, no) => picture.on('close', c => c ? no(new Error(`The picture of ${s.id} was not written: ffmpeg ${c}`)) : ok()));
  const dots = G.sink(async b => { if (!picture.stdin.write(b)) await new Promise(r => picture.stdin.once('drain', r)); }), tape = G.sink(b => { sound = b; });
  const unseen = n => p.evaluate(async n => { for (let i = 0; i < n; i++) { await stage.step(false); if (i % 6 === 0) await stage.rest(1); } }, n);
  for (let i = 0; i < cold; i += FEW) await unseen(Math.min(FEW, cold - i));
  for (let i = cold; i < warm; i++) await p.evaluate(() => stage.step(true));
  if (s.hud) await p.evaluate(() => document.body.classList.add('film'));
  t0 = Date.now();
  for (let i = 0; i < N; i++) {
    rows.push(await p.evaluate(u => stage.step(true, u), dots)); if (!s.hud) continue;
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true }); files.push(fs.promises.writeFile(path.join(dir, 'display', String(i).padStart(4, '0') + '.png'), Buffer.from(data, 'base64'))); if (files.length > 8) await files.shift();
  }
  const ms = (Date.now() - t0) / N; await p.evaluate(() => document.body.classList.remove('film')); await unseen(TAIL); await p.evaluate(u => stage.end(u), tape); picture.stdin.end(); await written; await Promise.all(files);
  if (new Float32Array(sound.buffer, sound.byteOffset, sound.length >> 2).some(v => !Number.isFinite(v))) throw new Error(`The sound of ${s.id} is broken: film it again`);
  fs.writeFileSync(path.join(dir, 'sound.f32'), sound);
  const display = ['-framerate', String(FPS), '-i', path.join(dir, 'display/%04d.png')];
  if (s.hud) ffmpeg(['-i', path.join(dir, 'picture.mkv'), ...display, '-filter_complex', `[1]scale=${W}:${H}:flags=lanczos[h];[0][h]overlay=format=rgb`, ...nearly(size), path.join(dir, 'take.mkv')]);
  else fs.renameSync(path.join(dir, 'picture.mkv'), path.join(dir, 'take.mkv'));
  fs.writeFileSync(path.join(dir, 'log.json'), JSON.stringify({ warm, frames: N, tail: TAIL, rows })); console.log(`${s.id.padEnd(8)} ${N} pictures, ${ms.toFixed(0)} ms each, up to ${Math.max(...rows.map(r => r.kmh))} km/h`, G.errors().slice(0, 3));
}

/** Where each shot of cut.json begins in its take. mark: [what, beat]: the beat on which the light turns green ('go'), the line is crossed ('done') or something is hit hard ('blow'). */
function plan(size) {
  const C = JSON.parse(fs.readFileSync(path.join(HERE, 'cut.json')));
  return { ...C, shots: C.shots.map((s, i) => {
    const { warm, rows } = JSON.parse(fs.readFileSync(path.join(folder(size, s.id), 'log.json'))), frames = ((C.shots[i + 1]?.at ?? C.end) - s.at) * C.beat; let from = Math.round((s.in || 0) * FPS);
    if (s.mark) { const [what, beat] = s.mark, k = rows.findIndex((r, i) => what === 'blow' ? r.blows.some(b => b[0] > 15) : i && r.state === what && rows[i - 1].state !== what); if (k < 0) throw new Error(`${s.id} has no ${what}`); from = k - (beat - s.at) * C.beat; }
    if (from < 0 || from + frames > rows.length) throw new Error(`${s.id} is too short: the cut wants pictures ${from} to ${from + frames} of ${rows.length}`);
    const says = ['ours', 'theirs'].flatMap(who => SHOTS.find(q => q.id === s.id)[who]?.say || []).map(q => ({ id: q.id, at: (s.at * C.beat + q.at * FPS - from) / FPS, seconds: q.seconds }));
    return { ...s, from, frames, start: s.at * C.beat, warm, says };
  }) };
}

/** Writes a few recipes of src/sound/cook.js as WAV files. */
async function cook() {
  globalThis.self ??= globalThis; const { RECIPES } = await import('../../../src/sound/cook.js'), { wav } = await import('../listen.mjs'), dir = path.join(ROOT, 'work/races/cooked'); fs.mkdirSync(dir, { recursive: true });
  for (const name of ['crowd', 'waves', 'gull0', 'gull1', 'gull2', 'petrol', 'petrolRun']) { const recipe = RECIPES[name](); let q = recipe.next(); while (!q.done) q = recipe.next(); const { sr, ch } = q.value; wav(path.join(dir, name + '.wav'), [ch[0], ch[1] || ch[0]], sr); }
}

/** What is laid over the film: the dark behind the card, the card, and the words. */
async function join(size, out, sound, card) {
  const C = plan(size), [W, H] = SIZES[size], n = C.shots.length, full = size === 'full', sec = b => b * C.beat / FPS, [at, soft] = C.card.map(sec), end = sec(C.end), dir = folder(size);
  fs.writeFileSync(path.join(dir, 'cut.json'), JSON.stringify({ end: C.end * C.beat, shots: C.shots })); if (!out) return console.log(C.shots.map(s => `${s.id.padEnd(8)} ${sec(s.at).toFixed(1).padStart(5)} s, ${s.frames} pictures from ${s.from}`).join('\n'));
  const over = (await captions(path.join(dir, 'words'), [W, H], [...C.shots.flatMap(s => s.says.map(q => ({ line: q.id, from: q.at - .05, to: q.at + q.seconds + .12 }))), ...C.titles.map(([text, a, b]) => ({ title: text, from: sec(a), to: sec(b) }))])).map(q => ({ ...q, soft: .08 }));
  if (card) {
    const [shade, front] = ['shade', 'card'].map(k => path.join(dir, k + '.png'));
    await sharp(Buffer.from(`<svg width="${W}" height="${H}" viewBox="0 0 1920 1080"><defs><radialGradient id="g"><stop offset="0" stop-color="#070a18" stop-opacity=".78"/><stop offset=".55" stop-color="#070a18" stop-opacity=".62"/><stop offset="1" stop-color="#070a18" stop-opacity="0"/></radialGradient></defs><rect width="1920" height="1080" fill="#070a18" fill-opacity=".22"/><ellipse cx="960" cy="530" rx="1250" ry="620" fill="url(#g)"/></svg>`)).png().toFile(shade);
    await sharp(card).resize(W, H).png().toFile(front); over.push({ file: shade, from: at - .15, to: end, soft: soft + .1, stays: true }, { file: front, from: at, to: end, soft, stays: true });
  }
  const graph = [...C.shots.map((s, i) => `[${i}:v]trim=start_frame=${s.from}:end_frame=${s.from + s.frames},setpts=PTS-STARTPTS,format=gbrp${s.grade ? ',' + s.grade : ''}[v${i}]`), C.shots.map((_, i) => `[v${i}]`).join('') + `concat=n=${n}[w0]`, ...over.flatMap((q, i) => [`[${n + i}:v]format=gbrap,fade=t=in:st=0:d=${q.soft}:alpha=1${q.stays ? '' : `,fade=t=out:st=${(q.to - q.from - q.soft).toFixed(3)}:d=${q.soft}:alpha=1`},setpts=PTS+${q.from.toFixed(4)}/TB[o${i}]`, `[w${i}][o${i}]overlay=format=gbrp:eof_action=pass:enable='between(t,${q.from.toFixed(4)},${q.to.toFixed(4)})'[w${i + 1}]`]), `[w${over.length}]scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709[out]`].join(';');
  ffmpeg([...C.shots.flatMap(s => ['-i', path.join(folder(size, s.id), 'take.mkv')]), ...over.flatMap(q => ['-loop', '1', '-framerate', String(FPS), '-t', (q.to - q.from + .1).toFixed(3), '-i', q.file]), ...sound ? ['-i', sound] : [], '-filter_complex', graph, '-map', '[out]', ...sound ? ['-map', `${n + over.length}:a`, '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2'] : [], '-r', String(FPS), '-frames:v', String(C.end * C.beat), '-c:v', 'libx264', '-profile:v', 'high', ...full ? ['-level', '5.2', '-preset', 'slow', '-crf', '17', '-maxrate', '90M', '-bufsize', '120M'] : ['-preset', 'veryfast', '-crf', '18'], '-g', '120', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', out]);
  console.log(out, `${end} s`);
}

const [what, size, ...rest] = process.argv.slice(2);
if (what !== 'cook' && !(SIZES[size] && ['shoot', 'join'].includes(what))) throw new Error('Use: node tools/drive/races/film.mjs cook, or shoot|join tiny|draft|full');
if (what === 'cook') await cook();
else if (what === 'join') await join(size, ...rest);
else {
  const ids = rest[0]?.split(',') || SHOTS.map(s => s.id), G = await start(SIZES[size]);
  try { for (const id of ids) { const s = SHOTS.find(s => s.id === id); if (!s) throw new Error('No shot ' + id); await take(G, s, size); } } finally { await G.close(); }
  process.exit();
}
