import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from '../serve.mjs';
import { library } from './things.mjs';
import { house } from './house.mjs';
import { shine } from './light.mjs';
import { AIR, BRIGHT, MOST, SHARE, code, decode, readZipped, writeZipped } from './storage.mjs';
import { vista } from './vista.mjs';
import { albedo } from '../../src/norrsken/finishes.js';
import { DEEP, TIP } from '../../src/norrsken/plan.js';
const args = process.argv.slice(2),
  QUICK = args.includes('--quick'),
  ONLY = args.find(a => a.startsWith('--only='))?.slice(7).split(',').map(Number),
  SMALL = QUICK && !ONLY,
  OUT = path.join(ROOT, 'public/data/norrsken'),
  t0 = Date.now(),
  say = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(6)} s`, ...a);
fs.mkdirSync(OUT, { recursive: true });
/** Dots a metre in the light maps and their width. */
const DOTS = SMALL ? 5 : 8,
  WIDE = SMALL ? 1280 : 2048;
/** Small or thin things that would cost much and shade little. */
const LIGHTWEIGHT =
  /^(laptop|monitor|mug|linelamp|spot|cups|croissant|bun|till|grinder|vine|ledgefern|bulb|globe|dome|sagedome|amber|cone|kettlebell|towels|hanger|tablelamp|tree|bushes|floorbox|branch|cylinder|cube|lantern|grass|bougain|bed|pothos|holepanel)$/;

const L = library(),
  levels = house();
say(
  `${levels.length} levels, ${levels.reduce((n, l) => n + l.things.length, 0)} things of ${Object.keys(L).length} kinds, ${levels.reduce((n, l) => n + l.solid.i.length / 3, 0)} faces`
);
for (const l of levels)
  for (const q of l.things) if (!L[q.name]) throw new Error(`level ${l.id} wants a thing called ${q.name}, which tools/norrsken/things.mjs does not have`);

const signs = levels.flatMap(l => l.signs.map(s => ({ ...s, bag: l.solid }))),
  cells = signs
    .map(s => ({ s, w: Math.min(1020, Math.max(8, Math.ceil((s.wide / 100) * s.h * s.fine))), h: Math.max(8, Math.ceil(s.h * s.fine)) }))
    .sort((a, b) => b.h - a.h);
let sx = 2,
  sy = 2,
  row = 0;
for (const c of cells) {
  if (sx + c.w + 2 > 1024) {
    sx = 2;
    sy += row + 4;
    row = 0;
  }
  c.x = sx;
  c.y = sy;
  sx += c.w + 4;
  row = Math.max(row, c.h);
}
const SH = Math.ceil((sy + row + 4) / 64) * 64;
const pictures = await Promise.all(
  cells.map(async c => ({
    input: await sharp(
      Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${c.w}" height="${c.h}" viewBox="0 0 ${c.s.wide} 100" preserveAspectRatio="none">${c.s.svg}</svg>`)
    )
      .png()
      .toBuffer(),
    left: c.x,
    top: c.y,
  }))
);
await sharp({ create: { width: 1024, height: SH, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 0 } } })
  .composite(pictures)
  .webp({ quality: 90, alphaQuality: 100 })
  .toFile(path.join(OUT, 'signs.webp'));
for (const c of cells) {
  const u = c.s.bag.u;
  for (let i = 0; i < 4; i++) {
    const k = (c.s.first + i) * 2;
    u[k] = (c.x + u[k] * c.w) / 1024;
    u[k + 1] = (c.y + u[k + 1] * c.h) / SH;
  }
}
say(`${signs.length} signs, 1024 x ${SH}`);
if (args.includes('--signs')) process.exit(0);

const dots = { pos: [], nor: [] },
  sheets = [];
for (const l of levels) {
  const C = l.charts.map((c, i) => {
    const f = c.fine || DOTS;
    return { c, i, w: Math.max(2, Math.min(WIDE - 2, Math.ceil(c.w * f))), h: Math.max(2, Math.ceil(c.h * f)) };
  });
  for (const q of C)
    if (q.h > q.w && q.h > 300) {
      q.turned = true;
      [q.w, q.h] = [q.h, q.w];
    }
  C.sort((a, b) => b.h - a.h || b.w - a.w);
  let x = 1,
    y = 1,
    r = 0;
  for (const q of C) {
    if (x + q.w + 1 > WIDE) {
      x = 1;
      y += r + 2;
      r = 0;
    }
    q.x = x;
    q.y = y;
    x += q.w + 2;
    r = Math.max(r, q.h);
  }
  const H = Math.ceil((y + r + 1) / 16) * 16,
    index = new Int32Array(WIDE * H).fill(-1),
    at = [];
  for (const q of C) {
    at[q.i] = q;
    for (let j = 0; j < q.h; j++)
      for (let i = 0; i < q.w; i++) {
        const a = (i + 0.5) / q.w,
          b = (j + 0.5) / q.h,
          [s, t] = q.turned ? [b, a] : [a, b];
        if (q.c.inside && !q.c.inside(s, t)) continue;
        const [p, n] = q.c.spot(s, t);
        index[(q.y + j) * WIDE + q.x + i] = dots.pos.length / 3;
        dots.pos.push(...p);
        dots.nor.push(...n);
      }
  }
  l.sheet = { w: WIDE, h: H, at };
  sheets.push({ w: WIDE, h: H, index });
}
/** Where a corner of a face lies in its light map, in dots. */
const place = (l, k) => {
  const [c, s, t] = [l.solid.l[k * 3], l.solid.l[k * 3 + 1], l.solid.l[k * 3 + 2]];
  if (c < 0) return null;
  const q = l.sheet.at[c],
    [a, b] = q.turned ? [t, s] : [s, t];
  return [q.x + a * q.w, q.y + b * q.h];
};

const grids = [],
  points = [];
for (const l of levels) {
  const dx = 1.2,
    dz = 1.2,
    nx = Math.ceil(TIP / dx) + 1,
    nz = Math.ceil(DEEP / dz) + 1,
    ys = (l.airs || [0.3, 1.2, 2.2, 3.05]).map(v => l.y + v),
    G = { id: l.id, x0: 0.3, z0: 0.4, dx, dz, nx, nz, ys, first: points.length / 3, low: l.y - 0.3, high: l.airs ? l.y + l.airs.at(-1) + 1 : l.top + 0.3 };
  for (const y of ys) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) points.push(G.x0 + i * dx, y, G.z0 + j * dz);
  grids.push(G);
}

const pos = [],
  color = [],
  where = [],
  sheet = [];
levels.forEach((l, a) => {
  const B = l.solid;
  for (let i = 0; i < B.i.length; i += 3) {
    const T = [B.i[i], B.i[i + 1], B.i[i + 2]];
    for (const k of T) pos.push(B.p[k * 3], B.p[k * 3 + 1], B.p[k * 3 + 2]);
    const c = albedo(B.c.slice(T[0] * 3, T[0] * 3 + 3));
    color.push(...c);
    const P = T.map(k => place(l, k));
    sheet.push(P[0] ? a : -1);
    for (const p of P) where.push(...(p || [0, 0]));
  }
  for (const q of l.things) {
    if (LIGHTWEIGHT.test(q.name)) continue;
    const T = L[q.name],
      c = Math.cos(q.yaw),
      s = Math.sin(q.yaw),
      [ax, ay, az] = q.scale;
    for (let i = 0; i < T.i.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const v = T.i[i + k] * 3,
          x = T.p[v] * ax,
          y = T.p[v + 1] * ay,
          z = T.p[v + 2] * az;
        pos.push(q.x + x * c - z * s, q.y + y, q.z + x * s + z * c);
      }
      const v = T.i[i] * 3;
      color.push(...albedo(T.c.slice(v, v + 3)));
      sheet.push(-1);
      where.push(0, 0, 0, 0, 0, 0);
    }
  }
});
/** With --only=-1,0 just these levels are lit anew. The others keep the light of the last bake, which must have had the same geometry there: their pictures are read back and shine on into the rooms that are worked out. */
async function earlier() {
  const n = dots.pos.length / 3,
    m = points.length / 3,
    K = { day: new Float32Array(n * 3), lamp: new Float32Array(n * 3), fixed: new Uint8Array(n), pday: new Float32Array(m * 18), plamp: new Float32Array(m * 18), still: new Uint8Array(m) };
  const last = readZipped(path.join(OUT, 'house.bin')),
    { levels: written } = JSON.parse(last.toString('utf8', 12, 12 + last.readUInt32LE(0)));
  for (const [a, l] of levels.entries()) {
    if (ONLY.includes(l.id)) continue;
    const { w, h, index } = sheets[a],
      [{ data, info }, { data: tone }] = await Promise.all(['light', 'tone'].map(k => sharp(path.join(OUT, `${k}${l.id}.webp`)).removeAlpha().raw().toBuffer({ resolveWithObject: true })));
    l.tops = written.find(q => q.id === l.id).tops;
    if (info.width !== w * 2 || info.height !== h) throw new Error(`light${l.id}.webp is ${info.width} x ${info.height} and not ${w * 2} x ${h}: that level has changed, bake it too`);
    for (let i = 0; i < index.length; i++) {
      const d = index[i];
      if (d < 0) continue;
      const x = i % w,
        y = (i - x) / w;
      K.fixed[d] = 1;
      for (const [k, light] of [K.day, K.lamp].entries()) {
        const at = (y * w * 2 + k * w + x) * 3,
          bright = decode(data[at + 1], l.tops[k], BRIGHT);
        for (let c = 0; c < 3; c++) light[d * 3 + c] = bright * decode(tone[at + c], 1, SHARE);
      }
    }
    const G = grids[a];
    K.still.fill(1, G.first, G.first + G.nx * G.nz * G.ys.length);
    const air = await sharp(path.join(OUT, `air${l.id}.webp`)).removeAlpha().raw().toBuffer(),
      W = G.nx * 6,
      H = G.nz * G.ys.length;
    for (let row = 0; row < H; row++)
      for (let i = 0; i < G.nx; i++)
        for (let q = 0; q < 6; q++)
          for (let c = 0; c < 3; c++) {
            const p = (G.first + row * G.nx + i) * 18 + q * 3 + c,
              at = (row * W + q * G.nx + i) * 3 + c;
            K.pday[p] = decode(air[at], MOST, AIR);
            K.plamp[p] = decode(air[H * W * 3 + at], MOST, AIR);
          }
  }
  return K;
}
const lamps = levels.flatMap(l => l.lamps),
  kept = ONLY ? await earlier() : null,
  E = await shine({ tris: { pos, color, at: where, sheet }, dots, sheets, probes: { pos: points }, lamps, grids, rays: QUICK ? 24 : 96, passes: QUICK ? 3 : 4, kept, say: t => say(t) });

/** Evens out the noise of the rays: over each patch of a light map, four times in growing steps, but not over the edge of a shadow. */
function calm(light, { w, index }, chart) {
  const line = QUICK ? 0.34 : 0.17,
    was = new Float32Array(chart.w * chart.h * 3),
    at = (x, y) => index[(chart.y + y) * w + chart.x + x];
  for (const step of [1, 2, 4, 8]) {
    if (step * 3 > Math.max(chart.w, chart.h)) break;
    for (let y = 0; y < chart.h; y++)
      for (let x = 0; x < chart.w; x++) {
        const d = at(x, y);
        if (d < 0) continue;
        const own = [0, 1, 2].map(c => light[d * 3 + c]),
          bright = own[0] + own[1] + own[2] + 0.02,
          sum = [0, 0, 0];
        let all = 0;
        for (let v = -2; v <= 2; v++)
          for (let u = -2; u <= 2; u++) {
            const X = x + u * step,
              Y = y + v * step;
            if (X < 0 || Y < 0 || X >= chart.w || Y >= chart.h) continue;
            const e = at(X, Y);
            if (e < 0) continue;
            const other = light[e * 3] + light[e * 3 + 1] + light[e * 3 + 2] + 0.02,
              far = Math.log(other / bright) / line,
              g = Math.exp(-(u * u + v * v) * 0.35 - far * far);
            all += g;
            for (let c = 0; c < 3; c++) sum[c] += light[e * 3 + c] * g;
          }
        for (let c = 0; c < 3; c++) was[(y * chart.w + x) * 3 + c] = sum[c] / all;
      }
    for (let y = 0; y < chart.h; y++) for (let x = 0; x < chart.w; x++) if (at(x, y) >= 0) for (let c = 0; c < 3; c++) light[at(x, y) * 3 + c] = was[(y * chart.w + x) * 3 + c];
  }
}
for (const [a, l] of levels.entries()) if (!ONLY || ONLY.includes(l.id)) for (const q of l.sheet.at) for (const light of [E.day, E.lamp]) calm(light, sheets[a], q);
say('light evened out');

for (const [a, l] of levels.entries()) {
  if (ONLY && !ONLY.includes(l.id)) continue;
  const { w, h, index } = sheets[a],
    even = new Float32Array(w * h * 6),
    peaks = [[], []],
    mine = new Int32Array(w * h).fill(-1);
  l.sheet.at.forEach((q, i) => {
    for (let y = q.y - 1; y <= q.y + q.h; y++) for (let x = q.x - 1; x <= q.x + q.w; x++) if (x >= 0 && y >= 0 && x < w && y < h) mine[y * w + x] = i;
  });
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (mine[i] < 0) continue;
      let k = 0;
      for (let R = 1; R < 5 && !k; R++)
        for (let v = -R; v <= R; v++)
          for (let u = -R; u <= R; u++) {
            const X = x + u,
              Y = y + v;
            if (X < 0 || Y < 0 || X >= w || Y >= h || mine[Y * w + X] !== mine[i]) continue;
            const d = index[Y * w + X];
            if (d < 0) continue;
            const g = Math.exp(-(u * u + v * v) * 0.7);
            k += g;
            for (let c = 0; c < 3; c++) {
              even[i * 6 + c] += E.day[d * 3 + c] * g;
              even[i * 6 + 3 + c] += E.lamp[d * 3 + c] * g;
            }
          }
      if (!k) continue;
      for (let c = 0; c < 6; c++) even[i * 6 + c] /= k;
      for (const half of [0, 1]) peaks[half].push(Math.max(...even.subarray(i * 6 + half * 3, i * 6 + half * 3 + 3)));
    }
  l.tops = peaks.map(P => Math.min(MOST, Math.max(0.05, Float32Array.from(P).sort()[Math.floor((P.length - 1) * 0.9999)])));
  const pictures = { light: [Buffer.alloc(w * 2 * h * 3), 97], tone: [Buffer.alloc(w * 2 * h * 3), 90] };
  for (let i = 0; i < w * h; i++) {
    if (mine[i] < 0) continue;
    for (const half of [0, 1]) {
      const own = even.subarray(i * 6 + half * 3, i * 6 + half * 3 + 3),
        most = Math.max(...own, 1e-5),
        at = (Math.floor(i / w) * w * 2 + half * w + (i % w)) * 3;
      for (let c = 0; c < 3; c++) {
        pictures.light[0][at + c] = code(most, l.tops[half], BRIGHT);
        pictures.tone[0][at + c] = code(own[c], most, SHARE);
      }
    }
  }
  let size = 0;
  for (const [name, [buf, quality]] of Object.entries(pictures)) {
    const f = path.join(OUT, `${name}${l.id}.webp`);
    await sharp(buf, { raw: { width: w * 2, height: h, channels: 3 } })
      .webp({ quality, smartSubsample: true })
      .toFile(f);
    size += fs.statSync(f).size;
  }
  say(`light map ${l.id}: ${w} x ${h}, ${(size / 1024).toFixed(0)} KB, brightest ${l.tops.map(v => v.toFixed(2)).join(' by day, ')} by lamps`);
}

for (const [a, l] of levels.entries()) {
  if (ONLY && !ONLY.includes(l.id)) continue;
  const G = grids[a],
    { nx, nz, ys } = G,
    W = nx * 6,
    H = nz * ys.length,
    buf = Buffer.alloc(W * H * 2 * 3),
    good = p => !E.blind[p];
  for (let k = 0; k < ys.length; k++)
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const list = [];
        for (let R = 0; R < 4 && !list.length; R++)
          for (let v = -R; v <= R; v++)
            for (let u = -R; u <= R; u++) {
              if (i + u < 0 || j + v < 0 || i + u >= nx || j + v >= nz) continue;
              const p = G.first + (k * nz + j + v) * nx + i + u;
              if (good(p)) list.push(p);
            }
        if (!list.length) continue;
        for (let q = 0; q < 6; q++)
          for (let c = 0; c < 3; c++)
            for (const [half, D] of [
              [0, E.pday],
              [1, E.plamp],
            ]) {
              let s = 0;
              for (const p of list) s += D[p * 18 + q * 3 + c];
              buf[((half * H + k * nz + j) * W + q * nx + i) * 3 + c] = code(s / list.length, MOST, AIR);
            }
      }
  await sharp(buf, { raw: { width: W, height: H * 2, channels: 3 } })
    .webp({ lossless: true })
    .toFile(path.join(OUT, `air${l.id}.webp`));
}

/** Daylight and lamps on a lit face at weights w of its corners, evened over the dots round it. */
const lightOf = (a, T, w) => {
  const P = T.map(k => place(levels[a], k)),
    x = P.reduce((s, p, k) => s + p[0] * w[k], 0),
    y = P.reduce((s, p, k) => s + p[1] * w[k], 0),
    { index, w: wide, h } = sheets[a],
    sum = [0, 0, 0, 0, 0, 0];
  let n = 0;
  for (let R = 2; R < 7 && !n; R += 2)
    for (let v = -R; v <= R; v++)
      for (let u = -R; u <= R; u++) {
        const X = Math.floor(x + u),
          Y = Math.floor(y + v),
          d = X < 0 || Y < 0 || X >= wide || Y >= h ? -1 : index[Y * wide + X];
        if (d < 0) continue;
        n++;
        for (let c = 0; c < 3; c++) {
          sum[c] += E.day[d * 3 + c];
          sum[3 + c] += E.lamp[d * 3 + c];
        }
      }
  return [sum.slice(0, 3).map(v => v / (n || 1)), sum.slice(3).map(v => v / (n || 1))];
};
/** The same from the points in the air of a level, for something that looks along n. */
const airOf = (a, p, n) => {
  const G = grids[a],
    i0 = Math.round((p[0] - G.x0) / G.dx),
    j0 = Math.round((p[2] - G.z0) / G.dz),
    k0 = G.ys.reduce((b, y, k) => (Math.abs(y - p[1]) < Math.abs(G.ys[b] - p[1]) ? k : b), 0),
    sides = n.map((v, k) => [k * 2 + (v > 0 ? 0 : 1), v * v]);
  const day = [0, 0, 0],
    lamp = [0, 0, 0];
  for (let R = 0; R < 5; R++) {
    let many = 0;
    for (let v = -R; v <= R; v++)
      for (let u = -R; u <= R; u++) {
        if (i0 + u < 0 || j0 + v < 0 || i0 + u >= G.nx || j0 + v >= G.nz) continue;
        const q = G.first + (k0 * G.nz + j0 + v) * G.nx + i0 + u;
        if (E.blind[q]) continue;
        many++;
        for (const [side, w] of sides)
          for (let c = 0; c < 3; c++) {
            day[c] += E.pday[q * 18 + side * 3 + c] * w;
            lamp[c] += E.plamp[q * 18 + side * 3 + c] * w;
          }
      }
    if (many) return [day.map(v => v / many), lamp.map(v => v / many)];
  }
  return [day, lamp];
};
const outside = vista({ levels, library: L, lightOf, airOf });
writeZipped(path.join(OUT, 'front.bin'), outside.file);
say(`front.bin: ${outside.faces} faces, ${outside.corners} corners, ${(outside.file.length / 1024).toFixed(0)} KB`);

const parts = [],
  bin = { v: [], i: [], n: 0 },
  STEP = 0.002,
  U = 0.004,
  low = -20;
const pack = (B, l) => {
  const n = B.count,
    v = Buffer.alloc(n * 24),
    signs = new Set((l?.signs || []).flatMap(s => [0, 1, 2, 3].map(k => s.first + k)));
  for (let k = 0; k < n; k++) {
    const o = k * 24;
    for (let c = 0; c < 3; c++) v.writeUInt16LE(Math.max(0, Math.min(65535, Math.round((B.p[k * 3 + c] - low) / STEP))), o + c * 2);
    const p = l && B === l.solid ? place(l, k) : null;
    v.writeUInt16LE(p ? 1 : 0, o + 6);
    for (let c = 0; c < 3; c++) v.writeInt8(Math.max(-127, Math.min(127, Math.round(B.n[k * 3 + c] * 127))), o + 8 + c);
    v.writeUInt8(B.f[k], o + 11);
    for (let c = 0; c < 3; c++) v.writeUInt8(B.c[k * 3 + c], o + 12 + c);
    const u = signs.has(k) ? 1 / 32000 : U;
    for (let c = 0; c < 2; c++) v.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(B.u[k * 2 + c] / u))), o + 16 + c * 2);
    v.writeUInt16LE(p ? Math.round((p[0] / l.sheet.w) * 65535) : 0, o + 20);
    v.writeUInt16LE(p ? Math.round((p[1] / l.sheet.h) * 65535) : 0, o + 22);
  }
  const F = Array.from({ length: B.i.length / 3 }, (_, i) => i),
    mid = i => (B.p[B.i[i * 3] * 3] + B.p[B.i[i * 3 + 1] * 3] + B.p[B.i[i * 3 + 2] * 3]) / 3,
    bin1 = i => (l ? Math.floor(mid(i) / 17) : 0);
  F.sort((a, b) => bin1(a) - bin1(b));
  const wide = n > 65535,
    idx = new (wide ? Uint32Array : Uint16Array)(B.i.length),
    chunks = [];
  F.forEach((f, i) => {
    const b = bin1(f);
    if (!chunks.length || chunks.at(-1).b !== b) chunks.push({ b, i0: i * 3, n: 0 });
    chunks.at(-1).n += 3;
    for (let c = 0; c < 3; c++) idx[i * 3 + c] = B.i[f * 3 + c];
  });
  const r = { v0: bin.v.reduce((s, b) => s + b.length, 0) / 24, vn: n, i0: bin.n, in: idx.length, wide: wide || undefined, chunks: l ? chunks.map(c => [c.i0, c.n]) : undefined };
  bin.v.push(v);
  const bytes = Buffer.alloc(Math.ceil(idx.byteLength / 4) * 4);
  Buffer.from(idx.buffer).copy(bytes);
  bin.i.push(bytes);
  bin.n += bytes.length;
  parts.push(r);
  return r;
};
const r2 = v => Math.round(v * 100) / 100,
  r3 = v => Math.round(v * 1000) / 1000,
  head = {
    step: STEP,
    unit: U,
    low,
    most: MOST,
    signs: [1024, SH],
    library: Object.fromEntries(Object.entries(L).map(([k, b]) => [k, pack(b)])),
    levels: levels.map((l, a) => {
      const by = {};
      for (const q of l.things) (by[q.name] ||= []).push([r3(q.x), r3(q.y), r3(q.z), r3(q.yaw), ...q.scale.map(r3)]);
      const G = grids[a];
      return {
        id: l.id,
        y: l.y,
        high: l.high,
        tops: l.tops,
        solid: pack(l.solid, l),
        glass: pack(l.glass, l),
        things: by,
        air: { x0: G.x0, z0: G.z0, dx: G.dx, dz: G.dz, nx: G.nx, nz: G.nz, ys: G.ys },
        floors: l.floors,
        walls: l.walls.map(w => ({ ...w, a: w.a.map(r2), b: w.b.map(r2), y0: r2(w.y0), y1: r2(w.y1) })),
        seats: l.seats.map(s => ({ ...s, x: r2(s.x), y: r2(s.y), z: r2(s.z), yaw: r2(s.yaw) })),
        marks: l.marks || {},
      };
    }),
  };
const json = Buffer.from(JSON.stringify(head)),
  pad = Buffer.alloc((4 - (json.length % 4)) % 4, 32),
  V = Buffer.concat(bin.v),
  I = Buffer.concat(bin.i),
  top = Buffer.alloc(12);
top.writeUInt32LE(json.length + pad.length, 0);
top.writeUInt32LE(V.length, 4);
top.writeUInt32LE(I.length, 8);
writeZipped(path.join(OUT, 'house.bin'), Buffer.concat([top, json, pad, V, I]));
say(`house.bin ${((json.length + V.length + I.length) / 1e6).toFixed(1)} MB, zipped ${(fs.statSync(path.join(OUT, 'house.bin')).size / 1e6).toFixed(1)}; all files ${(fs.readdirSync(OUT).reduce((n, f) => n + fs.statSync(path.join(OUT, f)).size, 0) / 1e6).toFixed(1)} MB`);
process.exit(0);
