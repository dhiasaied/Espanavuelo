/**
 * Gives the small sky pictures back the range of light that eight bits cannot hold.
 *   node tools/hdri.mjs <folder>      <folder>/<noon|morning|golden|night|rain>/<same>.hdr, the 1k files of the skies named in src/credits/sky-*.json -> public/data/sky-*-hdr.webp
 * A file holds, for every spot of the sky, how many times brighter the real sky is there than public/data/sky-*.webp says: 0 to 8 stops in 256 steps. The disc of the sun is left out, for the game has a sun of its own; the glow round it is in.
 */
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp';
import { TIMES } from '../src/light/hours.js';

const W = 512, H = 128, PAD = 16 / 4096, STOPS = 8, DISC = 2.2, SKIES = ['morning', 'noon', 'golden', 'night', 'rain'];

/** Reads a Radiance picture of 32-bit run-length coded dots into linear light. */
function radiance(file) {
  const b = fs.readFileSync(file); let at = 0; const line = () => { const e = b.indexOf(10, at), s = b.toString('latin1', at, e); at = e + 1; return s; };
  if (!line().startsWith('#?')) throw new Error(`${file}: not a Radiance picture`); while (line() !== ''); const [, h, w] = line().match(/^-Y (\d+) \+X (\d+)$/).map(Number), out = new Float32Array(w * h * 3), row = new Uint8Array(w * 4);
  for (let y = 0; y < h; y++) {
    if (b[at] !== 2 || b[at + 1] !== 2 || (b[at + 2] << 8 | b[at + 3]) !== w) throw new Error(`${file}: row ${y} is coded in another way`); at += 4;
    for (let c = 0; c < 4; c++) for (let x = 0; x < w;) { let n = b[at++]; if (n > 128) { n -= 128; row.fill(b[at++], c * w + x, c * w + x + n); } else { row.set(b.subarray(at, at + n), c * w + x); at += n; } x += n; }
    for (let x = 0; x < w; x++) { const e = row[w * 3 + x]; if (e) for (let c = 0; c < 3; c++) out[(y * w + x) * 3 + c] = row[c * w + x] * 2 ** (e - 136); }
  }
  return { w, h, light: (x, y) => { const i = (Math.min(h - 1, Math.max(0, y)) * w + (x % w + w) % w) * 3; return out[i] * .3 + out[i + 1] * .59 + out[i + 2] * .11; } };
}
/** The brightest place of the upper half: [column, degrees above the horizon]. */
function sunOf(P) { let best = 0, at = [0, 0]; for (let y = 2; y < P.h / 2 - 2; y++) for (let x = 0; x < P.w; x++) { let s = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) s += P.light(x + i, y + j); if (s > best) { best = s; at = [x + .5, 90 - (y + .5) / P.h * 180]; } } return at; }
/** Mean light of the dots of P round a direction. */
function around(P, column, high) { const y = (90 - high) / 180 * P.h, n = P.w / W / 2; let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += P.light(Math.floor(column + i * n * .8), Math.min(P.h / 2 - 1, Math.floor(y + j * n * .8))); return s / 9; }
const like = (a, b) => { const n = a.length, m = q => q.reduce((s, v) => s + v, 0) / n, x = m(a), y = m(b); let xy = 0, xx = 0, yy = 0; for (let i = 0; i < n; i++) { xy += (a[i] - x) * (b[i] - y); xx += (a[i] - x) ** 2; yy += (b[i] - y) ** 2; } return xy / Math.sqrt(xx * yy); };

const from = process.argv[2]; if (!from) { console.error('node tools/hdri.mjs <folder with the .hdr files>'); process.exit(2); }
for (const id of SKIES) {
  const P = radiance(path.join(from, id, id + '.hdr')), [column, high] = sunOf(P), sunny = id !== 'rain' && id !== 'night', small = `public/data/sky-${id}.webp`;
  const { data } = await sharp(small).removeAlpha().resize(W, H, { fit: 'fill', kernel: 'linear' }).raw().toBuffer({ resolveWithObject: true }), said = i => ((data[i * 3] * .3 + data[i * 3 + 1] * .59 + data[i * 3 + 2] * .11) / 255) ** 2 * 1.8, spots = [];
  const raised = sunny ? TIMES[id].el : high, sky = (turn, side) => { const out = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (((x + .5) / W - PAD) / (1 - 2 * PAD) - .5) * 360, e = (1 - (y + .5) / H) * 90, s = e < raised ? e * high / raised : high + (e - raised) * (90 - high) / (90 - raised); out.push(around(P, turn + side * a / 360 * P.w, s)); if (spots.length < W * H) spots.push([a, e]); } return out; };
  const said_ = Array.from({ length: W * H }, (_, i) => Math.log(said(i) + .002)), tries = []; for (const side of [1, -1]) for (let k = 0; k < (sunny ? 1 : 32); k++) { const L = sky(sunny ? column : k * P.w / 32, side); tries.push({ side, L, fit: like(said_, L.map(v => Math.log(v + 1e-4))) }); }
  const { L, fit, side } = tries.sort((a, b) => b.fit - a.fit)[0], off = i => { const [a, e] = spots[i], r = Math.PI / 180, c = Math.sin(e * r) * Math.sin(raised * r) + Math.cos(e * r) * Math.cos(raised * r) * Math.cos(a * r); return Math.acos(Math.min(1, c)) / r; };
  const ratio = []; for (let i = 0; i < W * H; i++) if ((!sunny || off(i) > 35) && said(i) > .02 && said(i) < 1.1) ratio.push(said(i) / Math.max(L[i], 1e-6)); ratio.sort((a, b) => a - b); const scale = ratio[ratio.length >> 1];
  const rim = sunny ? (() => { const near = []; for (let i = 0; i < W * H; i++) if (off(i) > DISC && off(i) < DISC + 1.5) near.push(L[i]); return near.reduce((s, v) => s + v, 0) / near.length; })() : Infinity, out = Buffer.alloc(W * H); let most = 0, mean = 0, was = 0;
  for (let i = 0; i < W * H; i++) { const real = (sunny && off(i) < DISC ? Math.min(L[i], rim) : L[i]) * scale, stops = Math.min(STOPS, Math.max(0, Math.log2(real / Math.max(said(i), .004)))); out[i] = Math.round(stops / STOPS * 255); const k = Math.sin(spots[i][1] * Math.PI / 180) * Math.cos(spots[i][1] * Math.PI / 180); most = Math.max(most, said(i) * 2 ** stops); mean += said(i) * 2 ** stops * k; was += said(i) * k; }
  const file = `public/data/sky-${id}-hdr.webp`; await sharp(out, { raw: { width: W, height: H, channels: 1 } }).blur(.6).webp({ lossless: true, effort: 6 }).toFile(file);
  console.log(`${id}: sun at ${high.toFixed(1)}° in the photograph, ${raised.toFixed(1)}° in the game; alike ${fit.toFixed(2)}${side < 0 ? ', mirrored' : ''}; brightest spot ${most.toFixed(1)} instead of 1.8; light from the whole sky x ${(mean / was).toFixed(2)}; ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}
