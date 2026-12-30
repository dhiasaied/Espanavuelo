import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { SHOTS, BEAT, CARD } from './waterfront.mjs';

/**
 * Joins the filmed shots, the sound and the closing card: node tools/port/cut.mjs folder --sound sound.wav --card card.png --out waterfront
 *   --w 3840 --h 2160 --fps 60   what cinema.mjs was given
 *   --draft                      quick and small
 * folder holds the <shot>.mkv of cinema.mjs. Writes <out>-4k.mp4 and <out>-1080p.mp4, or <out>-draft.mp4. A name that is taken is left alone and the tool stops.
 */
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i < 0 ? fallback : args.splice(i, 2)[1];
};
const draft = args.includes('--draft') && !!args.splice(args.indexOf('--draft'), 1);
const w = +option('w', 3840), h = +option('h', 2160), fps = +option('fps', 60);
const sound = option('sound'), card = option('card'), out = path.resolve(option('out', 'waterfront')), [folder] = args;
const length = SHOTS.reduce((sum, shot) => sum + shot.beats, 0) * BEAT;
const files = draft ? [`${out}-draft.mp4`] : [`${out}-4k.mp4`, `${out}-1080p.mp4`];
const taken = files.filter(file => fs.existsSync(file));
if (taken.length && !draft) throw new Error(`Already there: ${taken.join(', ')}. Move it away or choose another --out.`);

/** The dark layer behind the card: strongest in the middle, gone at the edges. */
const shade = path.join(path.resolve(folder), 'shade.png');
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><radialGradient id="g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#050816" stop-opacity=".46"/><stop offset=".55" stop-color="#050816" stop-opacity=".34"/><stop offset="1" stop-color="#050816" stop-opacity="0"/></radialGradient></defs><ellipse cx="${w / 2}" cy="${h * .485}" rx="${w * .5}" ry="${h * .46}" fill="url(#g)"/></svg>`)).png().toFile(shade);

const inputs = [], graph = [];
const still = file => { inputs.push('-loop', '1', '-framerate', `${fps}`, '-t', `${length}`, '-i', file); };
for (const shot of SHOTS) inputs.push('-i', path.join(folder, shot.name + '.mkv'));
still(shade);
still(card);
inputs.push('-i', sound);
SHOTS.forEach((shot, i) => graph.push(`[${i}:v]fps=${fps},trim=start_frame=${Math.round(shot.from * fps)}:end_frame=${Math.round((shot.from + shot.shown) * fps)},settb=1/${fps},setpts=N,format=yuv420p10le[s${i}]`));
let last = 's0', at = SHOTS[0].seconds;
SHOTS.slice(1).forEach((shot, k) => {
  const i = k + 1;
  graph.push(shot.blend ? `[${last}][s${i}]xfade=transition=fade:duration=${shot.blend}:offset=${at.toFixed(4)}[j${i}]` : `[${last}][s${i}]concat=n=2:v=1:a=0,settb=1/${fps}[j${i}]`);
  last = `j${i}`;
  at += shot.seconds;
});
const paint = (i, name) => `[${i}:v]scale=${w}:${h}:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuva444p10le,fade=in:st=${(length - CARD.seconds - CARD.fade).toFixed(3)}:d=${CARD.fade}:alpha=1[${name}]`;
graph.push(paint(SHOTS.length, 'shade'), paint(SHOTS.length + 1, 'card'));
graph.push(`[${last}][shade]overlay=format=yuv420p10:shortest=1[dark]`, `[dark][card]overlay=format=yuv420p10:shortest=1,trim=end_frame=${Math.round(length * fps)},setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709[film]`);

const tags = ['-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv'];
const encoder = spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' }).stdout.includes('aac_at') ? 'aac_at' : 'aac';
const voice = ['-map', `${SHOTS.length + 2}:a`, '-c:a', encoder, '-b:a', '320k', '-ar', '48000', '-ac', '2'];
const picture = (name, crf, rate, preset) => ['-map', `[${name}]`, ...voice, '-c:v', 'libx264', '-profile:v', 'high', '-preset', preset, '-crf', `${crf}`, '-maxrate', `${rate}M`, '-bufsize', `${rate * 2}M`, '-g', `${fps * 2}`, ...tags, '-movflags', '+faststart', '-t', `${length}`];
if (draft) graph.push('[film]null[a]');
else graph.push('[film]split[a][b]', '[b]scale=1920:1080:flags=lanczos+accurate_rnd+full_chroma_int[c]');
const outputs = draft ? [...picture('a', 21, 20, 'veryfast'), files[0]] : [...picture('a', 14, 120, 'slow'), files[0], ...picture('c', 17, 30, 'slow'), files[1]];
const run = spawnSync('ffmpeg', [draft ? '-y' : '-n', '-hide_banner', '-loglevel', 'error', ...inputs, '-filter_complex', graph.join(';'), ...outputs], { stdio: 'inherit' });
if (run.status) throw new Error(`ffmpeg ended with ${run.status}`);
console.log(files.join('\n'));
