import { execFileSync } from 'node:child_process';
import { RATE } from './listen.mjs';

globalThis.self ??= globalThis;
const { RECIPES } = await import('../../src/sound/cook.js');
const [source, output, start, wet, inside] = process.argv.slice(2);
const green = Number(start), rain = Number(wet), seat = Number(inside);
if (!source || !output || !(green > 3 && green < rain && rain < seat)) throw Error('Use: node tools/drive/dub.mjs motor.mp4 film.mp4 greenSeconds rainSeconds seatSeconds');
const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', source]));
if (!(seat < duration)) throw Error('The rainy cabin cut must be inside the film');
const track = new Float32Array(2 * Math.round(duration * RATE));

function layer(name, from, to, gain, fade, pan = 0) {
  const recipe = RECIPES[name]();
  let step = recipe.next();
  while (!step.done) step = recipe.next();
  const { sr, ch, loop } = step.value, length = ch[0].length;
  for (let i = Math.round(from * RATE); i < Math.round(to * RATE); i++) {
    const t = i / RATE, p = Math.max(0, t - from) * sr, index = Math.floor(p), f = p - index;
    if (!loop && index >= length) break;
    const level = gain * Math.min(1, (t - from) / fade, (to - t) / fade);
    for (let k = 0; k < 2; k++) {
      const a = ch[k % ch.length], sample = (1 - f) * a[index % length] + f * a[(index + 1) % length];
      track[2 * i + k] += sample * level * Math.sqrt(1 + (k ? pan : -pan));
    }
  }
}

function signal(at, frequency, seconds) {
  for (let i = 0; i < seconds * RATE; i++) {
    const t = i / RATE, phase = 2 * Math.PI * frequency * t;
    const sound = .18 * Math.min(1, t / .006, (seconds - t) / .04) * (Math.sin(phase) + .17 * Math.sin(2 * phase));
    const j = 2 * (Math.round(at * RATE) + i);
    track[j] += sound; track[j + 1] += sound;
  }
}

layer('hum', 0, duration, .22, .06);
layer('crowd', 0, green + .7, .52, .12, .25);
layer('motorwhine', 0, green + .4, .44, .1, -.28);
layer('horn', .18, .85, .58, .01, -.52);
for (let i = 3; i > 0; i--) signal(green - i, 740, .13);
signal(green, 1110, .34);
layer('rain', rain, seat + .18, .69, .18);
layer('spray', rain, seat + .18, .42, .18, -.35);
layer('rain', seat, duration, .35, .18);
layer('brolly', seat, duration, .56, .22);

const mix = `[0:a]aresample=${RATE},highpass=f=40,equalizer=f=1550:t=q:w=0.8:g=3,acompressor=threshold=0.1:ratio=3:attack=10:release=150:makeup=1.65[car];` +
  `[car][1:a]amix=inputs=2:duration=first:normalize=0,afade=t=out:st=${duration - .32}:d=0.32,alimiter=limit=0.79:level=false:latency=true[sound]`;
execFileSync('ffmpeg', ['-v', 'error', '-n', '-i', source, '-f', 'f32le', '-ar', String(RATE), '-ac', '2', '-i', 'pipe:0', '-filter_complex', mix,
  '-map', '0:v:0', '-map', '[sound]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-disposition:a:0', 'default', '-movflags', '+faststart', output], { input: track });
