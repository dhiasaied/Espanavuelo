// Hears the car without the game: drives src/drive/body.js by a script, listens with gauge.js and synth.js, writes WAV files, spectrograms and a page to compare the characters.
//   node tools/drive/listen.mjs [folder work/car-sound] [scene,scene|all] [calm,sport,race]
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { CarBody, RADIUS } from '../../src/drive/body.js'; import { Gauge, SETTS } from '../../src/drive/gauge.js'; import { CarSynth, CHARACTERS } from '../../src/drive/synth.js'; import { wallTouch } from '../../src/drive/touch.js';
export const RATE = 48000; const DT = 1 / 60, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pavement = { kind: (x, z) => z < -18 && z > -56 ? 1 : 0, height: (x, z, kind) => .12 * kind, rough: () => 0 };
const surfaces = [0, 1, SETTS, 3, 2, 4].map(kind => ({ under: { kind: () => kind === SETTS ? 0 : kind, height: () => 0, rough: () => 0 }, stone: kind === SETTS ? 'setts' : null }));
/** v: speed at the start; sec; hands(t, car); about(t, car): what the gauge is told besides; world(t, car): the ground; also(t, car, gauge): walls, blows, other cars. */
export const SCENES = {
  start: { say: 'Hard start: held at the light with the pedal down, then off', sec: 7, about: t => ({ revs: t > .6 && t < 2.4 ? 1 : 0 }), hands: t => t < 2.4 ? { hold: true } : { go: 1 } },
  steady: { say: 'Steady 50 km/h', sec: 8, v: 13.9, hands: (t, c) => ({ go: clamp((13.95 - c.v) * .5, 0, .22) }) },
  run: { say: '0 to 160 km/h, then off the pedal, then the brakes', sec: 21, hands: (t, c) => t < .5 ? {} : t < 12.5 ? { go: 1 } : t < 15.5 ? {} : { brake: .8 } },
  corner: { say: 'Corners taken too fast', sec: 8, v: 21, hands: t => ({ go: t > 2.6 ? .8 : .2, steer: t > .8 && t < 2.4 ? 1 : t > 4 && t < 5.6 ? -1 : 0 }) },
  handbrake: { say: 'Handbrake turn, then away', sec: 7, v: 18, hands: t => ({ go: t > 2.5 ? 1 : 0, steer: t > .7 && t < 2.3 ? 1 : 0, hold: t > .8 && t < 2.1 }) },
  kerb: { say: 'Up a kerb, along the pavement, down again', sec: 6, v: 11, hands: () => ({ go: .25 }), world: () => ({ under: pavement }) },
  wall: { say: 'Along a wall, then into one, a lamp post, a parked car', sec: 10, v: 22, hands: t => ({ go: t < 4.4 ? .6 : .3, steer: t < 4 ? .12 : 0 }), also: (t, c, g, m) => {
    if (t < DT) { c.yaw = .06; c.turn(); c.vx = 22 * c.fx; c.vz = 22 * c.fz; } if (t < 4.4) { const w = wallTouch(c, 3.5, 90, 3.5, -900); if (w) { const blow = c.hit(w); g.touch(c, w); if (blow > .4) g.blow(c, w, blow, 'wall'); } }
    [[5, 'wall', 11], [6.6, 'post', 7], [8.2, 'car', 9]].forEach(([at, kind, blow]) => { if (t >= at && t - DT < at) { const o = { x: c.x + c.fx * c.hl, z: c.z + c.fz * c.hl, nx: -c.fx, nz: -c.fz }; g.blow(c, o, blow, kind); c.vx *= .4; c.vz *= .4; } }); } },
  wet: { say: 'Wet road: 50, pull away, brake hard', sec: 9, v: 13.9, about: () => ({ wet: 1 }), hands: t => t < 2.5 ? { go: .15 } : t < 5.5 ? { go: 1 } : { brake: 1, steer: .4 }, world: () => ({ wet: 1 }) },
  inside: { say: 'From the driver’s seat: pull away, 50, a corner', sec: 12, about: () => ({ inside: true }), hands: (t, c) => t < .5 ? {} : t < 4 ? { go: 1 } : t < 7 ? { go: .1 } : { go: .5, steer: t < 8.6 ? 1 : 0 } },
  ground: { say: 'Asphalt, pavement, setts, gravel, grass and sand at 40 km/h, two seconds each', sec: 12, v: 11, hands: () => ({ go: .3 }), hold: 11, world: t => surfaces[Math.min(5, t / 2 | 0)] },
  street: { say: 'Past houses, trees and parked cars at 80 km/h', sec: 6, v: 22, hold: 22, hands: () => ({ go: .3 }), about: (t, c) => { const s = -c.z; return { right: s % 95 < 60 ? .3 + .6 * Math.abs(Math.sin(Math.PI * s / 5)) : .05, left: s % 11 < 1.4 ? .75 : .12 }; } },
  rivals: { say: 'Standing still while three rivals pass at 110, 90 and 130', sec: 8, hands: () => ({ hold: true }), also: (t, c, g) => [[30, 60, 3, 1], [25, 85, -4, .3], [36, 190, 3.5, 1]].forEach(([v, from, x, pull], i) => { const z = from - v * t, d = Math.hypot(x, z), b = new CarBody(); for (const w of b.wheels) w.rate = v / RADIUS; b.push2 = pull * 7; const f = clamp((140 - d) / 49, 0, 1); g.rival(i, { gain: 5 / (5 + Math.max(0, d - 2.5)) * f * f * (3 - 2 * f), low: 15000 * Math.exp(-d / 55), pan: x / d * .86, pitch: 1 / (1 - v * z / d * 1.25 / 343) }, b); }) },
};
export function tape(name, character = 'sport', { rate = RATE } = {}) {
  const s = SCENES[name], c = new CarBody(), g = new Gauge(), synth = new CarSynth(rate, character), n = Math.round(s.sec * rate), L = new Float32Array(n), Rt = new Float32Array(n), a = new Float32Array(128), b = new Float32Array(128); c.vz = -(s.v || 0); c.rest(); for (const w of c.wheels) w.rate = c.v / RADIUS; let next = 0, cost = 0;
  for (let i = 0; i < n; i += 128) {
    const t = i / rate; if (t >= next) {
      next += DT; const h = s.hands(t, c), world = s.world?.(t, c) || {}; if (s.hold) { c.vx = c.fx * s.hold; c.vz = c.fz * s.hold; } c.drive(DT, h, world); s.also?.(t, c, g);
      synth.tell(g.read(DT, c, { throttle: h.go || 0, on: t < s.sec - .3, stone: world.stone, ...s.about?.(t, c) })); for (const q of g.blows.splice(0)) synth.strike(...q);
    }
    const t0 = performance.now(); synth.render(a, b); cost += performance.now() - t0; L.set(a.subarray(0, Math.min(128, n - i)), i); Rt.set(b.subarray(0, Math.min(128, n - i)), i);
  }
  return { ch: [L, Rt], cost: cost / (s.sec * 1000), car: c };
}
export const wav = (file, ch, rate = RATE) => { const n = ch[0].length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40); for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) b.writeInt16LE(Math.round(clamp(ch[k][i], -1, 1) * 32767), 44 + i * 4 + k * 2); fs.writeFileSync(file, b); };
const PAGE = (names, kinds) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ESPAÑAVUELO: how the car sounds</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:1180px;margin:40px auto;padding:0 20px;background:#14171a;color:#eee}h1{font-size:26px}h2{font-size:18px;margin:36px 0 8px}.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}figure{margin:0;background:#1f2428;border-radius:8px;padding:12px}audio{width:100%}img{width:100%;border-radius:4px;display:block}figcaption{font-weight:600;margin-bottom:6px}</style><h1>How the car sounds</h1><p>The same drives with each character. Everything is calculated; there are no recordings. <b>calm</b> is close to a real electric car, <b>sport</b> is the one in the game now, <b>race</b> is the rawest. To choose another one: <code>CHARACTER</code> in <code>src/drive/motor.js</code>.</p>${names.map(n => `<h2>${SCENES[n].say}</h2><div class="row">${kinds.map(k => `<figure><figcaption>${k}</figcaption><audio controls preload="none" src="${n}-${k}.wav"></audio><img loading="lazy" src="${n}-${k}.png" alt="Spectrogram, ${k}"></figure>`).join('')}</div>`).join('')}<script>addEventListener('play',e=>document.querySelectorAll('audio').forEach(a=>a!==e.target&&a.pause()),true)</script></html>`;

if (process.argv[1]?.endsWith('drive/listen.mjs')) {
  const { loudness } = await import('../sound.mjs'), [, , dir = 'work/car-sound', which = 'all', kind] = process.argv, names = which === 'all' ? Object.keys(SCENES) : which.split(','), kinds = kind ? kind.split(',') : Object.keys(CHARACTERS); fs.mkdirSync(dir, { recursive: true });
  for (const n of names) for (const k of kinds) {
    const { ch, cost } = tape(n, k), f = path.join(dir, `${n}-${k}`), l = loudness(ch), pk = 20 * Math.log10(Math.max(...ch.map(d => d.reduce((m, v) => Math.max(m, Math.abs(v)), 0)))); wav(f + '.wav', ch);
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', f + '.wav', '-lavfi', 'showspectrumpic=s=900x420:scale=log:fscale=log:legend=1:start=30:stop=14000:drange=90', f + '.png']); console.log(`${n.padEnd(10)} ${k.padEnd(6)} ${l.whole.toFixed(1)} LUFS, loudest ${l.most.toFixed(1)}, quietest ${l.least.toFixed(1)}, peak ${pk.toFixed(1)} dB, ${(cost * 100).toFixed(2)} % of a core`);
  }
  if (which === 'all') fs.writeFileSync(path.join(dir, 'index.html'), PAGE(names, kinds));
}
