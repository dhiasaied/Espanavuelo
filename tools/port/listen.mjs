import fs from 'node:fs';
import path from 'node:path';
import { play } from '../game.mjs';
import { loudness } from '../sound.mjs';

/**
 * Hears the shots of a film: node tools/port/listen.mjs folder [shot ...] [--cut waterfront]
 * The camera's ears take the same way as its eye through the running game. Writes folder/<shot>-<part>.wav, 48 kHz in floats, each LEAD seconds longer at the front and TAIL at the end, so that neighbours can be laid over each other.
 */
export const LEAD = 1, TAIL = 1.5;
/** The parts that are recorded apart, by the names of the sounds in src/sound/cook.js. */
const PARTS = {
  sea: '^(waves|river)$',
  rig: '^halyards$',
  life: '^(gull|crowd|terrace|cutlery|clink|laugh|step|coo|blackbird|sparrow|parakeet|wings|leaves)',
  town: '^(hum|petrol|van|bus|scooter|twostroke|motorwhine|asphalt|horn|church|cathedral|siren|train|shipWhistle|bell)',
};
const args = process.argv.slice(2), at = args.indexOf('--cut');
const [cut = 'waterfront'] = at < 0 ? [] : args.splice(at, 2).slice(1);
const [folder = 'work/port/heard', ...wanted] = args, out = path.resolve(folder);
const { SHOTS } = await import(cut.endsWith('.mjs') ? path.resolve(cut) : `./${cut}.mjs`);
fs.mkdirSync(out, { recursive: true });

function save(file, channels, rate) {
  const n = channels[0].length, bytes = Buffer.alloc(44 + n * 8);
  bytes.write('RIFF', 0); bytes.writeUInt32LE(36 + n * 8, 4); bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(3, 20); bytes.writeUInt16LE(2, 22);
  bytes.writeUInt32LE(rate, 24); bytes.writeUInt32LE(rate * 8, 28); bytes.writeUInt16LE(8, 32); bytes.writeUInt16LE(32, 34);
  bytes.write('data', 36); bytes.writeUInt32LE(n * 8, 40);
  for (let i = 0; i < n; i++) for (const c of [0, 1]) bytes.writeFloatLE(channels[c][i], 44 + i * 8 + c * 4);
  fs.writeFileSync(file, bytes);
}

const game = await play({ w: 480, h: 270, wait: 280000 }), { p } = game;
p.setDefaultTimeout(0);
await p.evaluate(async () => {
  const { Reel } = await import('./tools/port/reel.js');
  window.REEL = new Reel({ subs: 1 });
  LDN.sound.volume(1);
  const { sound } = LDN, update = sound.update.bind(sound);
  sound.update = (dt, bike, near, on, siren, wings) => update(dt, bike, near, true, siren, wings, 'ride');
});
for (const shot of SHOTS) {
  if (wanted.length && !wanted.includes(shot.name)) continue;
  await p.evaluate(shot => REEL.stage(shot), shot);
  const heard = [];
  for (const [part, names] of Object.entries(PARTS)) {
    const tape = await p.evaluate(async ([names, seconds, lead]) => {
      const { sound } = LDN;
      sound.only = new RegExp(names);
      LDN.bike.v = 0;
      LDN.clock = REEL.start - lead;
      const { ch } = await sound.tape(seconds, (dt, at) => { REEL.aim(Math.min(1, Math.max(0, (at - lead) / REEL.shot.length))); LDN.step(dt, dt); });
      const pack = samples => { const b = new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
      return ch.map(pack);
    }, [names, shot.length + LEAD + TAIL, LEAD]);
    const channels = tape.map(text => { const b = Buffer.from(text, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); });
    save(path.join(out, `${shot.name}-${part}.wav`), channels, 48000);
    heard.push(`${part} ${loudness(channels).whole.toFixed(1)}`);
  }
  console.log(shot.name.padEnd(12), heard.join('  '), 'LUFS');
}
if (game.errors.length) console.log('page:', [...new Set(game.errors)].slice(0, 6));
await Promise.race([game.close(), new Promise(done => setTimeout(done, 15000))]);
process.exit(0);
