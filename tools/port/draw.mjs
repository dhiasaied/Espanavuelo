import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { lookAt, project, ray, solve } from './lens.mjs';

/**
 * Draws a boat without browser or graphics card, in a second or two, to hold it against photographs and plans.
 *
 *   node tools/port/draw.mjs <id> <out.png> [view ...] [--level close|near|far] [--w 1500]
 *       views: side port top bow stern bow34 stern34 air quay aft, or --cam "x,y,z>x,y,z@fov" (repeatable)
 *   node tools/port/draw.mjs <id> <out.png> --photo <file> --marks <marks.json> [--measure "x=0: px,py px,py"]
 *       marks.json: [{ "at": [x, y, z], "dot": [px, py], "name": "tip of the bow" }, ...], at least five, not all in one plane
 *       --faces: paints faces that show their back in magenta, for the game leaves those out, and says how much of each view they fill
 *       --lens <lens.json>: take this camera, as lookAt() gives it, instead of looking for one
 *       writes the photograph, the model through the camera of the photograph, and the outline of the model in red over the photograph.
 *       --measure gives the metres of dots of the photograph that lie in a plane: x=0 (middle), x=5.2 (side of a house), y=0 (water), z=...
 *
 * Metres of the boat: x to starboard, y up from the waterline, z aft; bow at -length/2. Lettering is left out.
 */
const args = process.argv.slice(2), cams = [];
const option = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
for (let cam; (cam = option('cam')); ) cams.push(cam);
const measures = [];
for (let one; (one = option('measure')); ) measures.push(one);
const level = { close: -1, near: 0, far: 1 }[option('level', 'near')], width = +option('w', 1500), photo = option('photo'), marksFile = option('marks'), lensFile = option('lens'), faces = args.includes('--faces') && !!args.splice(args.indexOf('--faces'), 1);
const [id, out, ...views] = args, SS = 2, SUN = [.45, .78, .43];

const paper = new Proxy({}, { get: (_, key) => key === 'measureText' ? () => ({ width: 100 }) : () => ({ addColorStop() {} }), set: () => true });
globalThis.self = globalThis.window = globalThis;
self.addEventListener ??= () => {};
globalThis.location ??= { href: 'http://x/', search: '' };
globalThis.document = { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => paper }), createElementNS: () => ({}) };
const kit = await import('../../src/kit.js'), model = await import(`../../src/models/${id}.js`), { hull } = model.meta;

/** All triangles of the model in one list: nine numbers of place, nine of normal, nine of colour, and its slot. */
function triangles() {
  const built = model.build(kit, level), list = [];
  let count = 0;
  for (const [slot, shapes] of Object.entries(built.parts)) for (const shape of [shapes].flat(9).filter(Boolean)) {
    const g = shape.index ? shape.toNonIndexed() : shape, { position: P, normal: N, color: C } = g.attributes;
    count += P.count / 3;
    list.push({ slot, P: P.array, N: N?.array, C: C?.array, n: P.count });
  }
  return { list, count };
}
const { list: shapes, count } = triangles();

/** Draws the model through a camera: colour, distance and normal for every dot. */
function draw(lens, w, h) {
  const W = w * SS, H = h * SS, depth = new Float32Array(W * H).fill(Infinity), colour = new Float32Array(W * H * 3), normal = new Float32Array(W * H * 3);
  for (const { slot, P, N, C, n } of shapes) {
    const glassy = /^(pane|glass|window|clear)$/.test(slot), lamp = /^(glow|signal)$/.test(slot);
    for (let i = 0; i < n; i += 3) {
      const at = [0, 1, 2].map(k => project(lens, [P[(i + k) * 3], P[(i + k) * 3 + 1], P[(i + k) * 3 + 2]], W, H));
      if (at.some(a => a[2] < .05)) continue;
      const [a, b, c] = at, area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0]))), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const u = x + .5, v = y + .5, p = ((b[0] - u) * (c[1] - v) - (c[0] - u) * (b[1] - v)) / area, q = ((c[0] - u) * (a[1] - v) - (a[0] - u) * (c[1] - v)) / area, r = 1 - p - q;
        if (p < 0 || q < 0 || r < 0) continue;
        const d = lens.flat ? p * a[2] + q * b[2] + r * c[2] : 1 / (p / a[2] + q / b[2] + r / c[2]), o = y * W + x, back = faces && area > 0 && !/^(clear|leaf)$/.test(slot) ? .004 : 0;
        if (d + back >= depth[o]) continue;
        depth[o] = d + back;
        let m = [0, 1, 2].map(k => N ? N[i * 3 + k] * p + N[i * 3 + 3 + k] * q + N[i * 3 + 6 + k] * r : k === 1 ? 1 : 0);
        const l = Math.hypot(...m) || 1;
        m = m.map(k => k / l);
        const sight = ray(lens, u, v, W, H).to, facing = m[0] * sight[0] + m[1] * sight[1] + m[2] * sight[2];
        if (facing > 0) m = m.map(k => -k);
        const sun = Math.max(0, m[0] * SUN[0] + m[1] * SUN[1] + m[2] * SUN[2]), sky = .5 + .5 * m[1], light = lamp ? 1 : .34 + .3 * sky + .5 * sun, edge = glassy ? (1 - Math.abs(facing)) ** 3 * .5 : 0;
        for (let k = 0; k < 3; k++) {
          const own = C ? C[i * 3 + k] * p + C[i * 3 + 3 + k] * q + C[i * 3 + 6 + k] * r : .8;
          colour[o * 3 + k] = back ? [1, 0, 1][k] : own * light + edge * [.5, .6, .7][k] + (glassy ? .012 : 0);
          normal[o * 3 + k] = m[k];
        }
      }
    }
  }
  const line = new Uint8Array(W * H), image = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, { from, to } = ray(lens, x + .5, y + .5, W, H), t = to[1] < -1e-6 ? -from[1] / to[1] : Infinity, sea = lens.flat ? (to[1] < -1e-6 ? t : Infinity) : t * (to[0] * lens.ahead[0] + to[1] * lens.ahead[1] + to[2] * lens.ahead[2]);
    const wet = sea < depth[o] || (lens.flat && Math.abs(to[1]) < 1e-6 && from[1] < 0), empty = depth[o] === Infinity;
    const rgb = wet ? [.10, .24, .29] : empty ? [.62, .74, .86] : [0, 1, 2].map(k => colour[o * 3 + k]);
    for (let k = 0; k < 3; k++) image[o * 3 + k] = Math.min(255, Math.max(0, Math.pow(wet || empty ? rgb[k] ** 2.2 : rgb[k], 1 / 2.2) * 255));
    if (wet || !x || !y) continue;
    for (const p of [o - 1, o - W]) {
      const far = Math.max(depth[o], depth[p]), gap = Math.abs(depth[o] - depth[p]) > (lens.flat ? .12 : .004 * far + .08) || (depth[o] === Infinity) !== (depth[p] === Infinity);
      const bend = !empty && normal[o * 3] * normal[p * 3] + normal[o * 3 + 1] * normal[p * 3 + 1] + normal[o * 3 + 2] * normal[p * 3 + 2] < .82;
      if (gap || bend) line[o] = gap ? 255 : 130;
    }
  }
  let shown = 0, wrong = 0;
  if (faces) for (let o = 0; o < W * H; o++) if (depth[o] < Infinity) { shown++; if (colour[o * 3] === 1 && colour[o * 3 + 1] === 0 && colour[o * 3 + 2] === 1) wrong++; }
  return { image, line, W, H, wrong: shown ? wrong / shown : 0 };
}
const png = ({ image, W, H }, w, h) => sharp(image, { raw: { width: W, height: H, channels: 3 } }).resize(w, h).png().toBuffer();
const label = (text, w) => Buffer.from(`<svg width="${w}" height="26"><rect width="100%" height="100%" fill="#0009"/><text x="8" y="18" font-size="15" fill="#fff" font-family="Helvetica">${text}</text></svg>`);

/** Marks every five metres along a flat view, numbers every ten. */
function ruler(lens, w, h, axis) {
  const marks = [];
  for (let m = -80; m <= 80; m += 5) {
    const [x] = project(lens, axis === 'z' ? [0, 0, m] : [m, 0, 0], w, h), up = axis === 'z' && project(lens, [0, m, 0], w, h)[1];
    if (x > 0 && x < w) marks.push(`<path d="M${x} ${h} v${m % 10 ? -7 : -14}" stroke="#fff"/>${m % 10 ? '' : `<text x="${x + 3}" y="${h - 5}" font-size="12" fill="#fff" font-family="Helvetica">${m}</text>`}`);
    if (up !== false && m >= 0 && up > 26 && up < h) marks.push(`<path d="M0 ${up} h${m % 10 ? 7 : 14}" stroke="#fff"/><text x="17" y="${up + 4}" font-size="12" fill="#fff" font-family="Helvetica">${m}</text>`);
  }
  return Buffer.from(`<svg width="${w}" height="${h}">${marks.join('')}</svg>`);
}

const L = hull.length, B = hull.beam, H = hull.height, tall = H > L * .75, mid = H * .45, deck = Math.min(H * .3, L * .12);
const flat = (from, to, high) => lookAt(from, to, { flat: high });
const VIEWS = {
  side: w => ({ h: Math.round(w * (H * 1.12) / (L * 1.06)), lens: h => flat([200, mid, 0], [0, mid, 0], L * 1.06 * h / w), axis: 'z' }),
  port: w => ({ h: Math.round(w * (H * 1.12) / (L * 1.06)), lens: h => flat([-200, mid, 0], [0, mid, 0], L * 1.06 * h / w), axis: 'z' }),
  top: w => ({ h: Math.round(w * (B * 1.25) / (L * 1.06)), lens: h => ({ ...flat([0, 200, 0], [0, 0, 0], L * 1.06 * h / w), side: [0, 0, -1], up: [-1, 0, 0], ahead: [0, -1, 0] }) }),
  bow: w => ({ h: Math.round(w * .62), lens: h => flat([0, mid, -200], [0, mid, 0], H * 1.15), axis: 'x' }),
  stern: w => ({ h: Math.round(w * .62), lens: h => flat([0, mid, 200], [0, mid, 0], H * 1.15), axis: 'x' }),
  bow34: w => ({ h: Math.round(w * .56), lens: () => lookAt([-L * .55, deck + L * .06, -L * .95], [0, tall ? H * .3 : deck, -L * .05], { fov: tall ? 56 : 34 }) }),
  stern34: w => ({ h: Math.round(w * .56), lens: () => lookAt([L * .5, deck + L * .06, L * .95], [0, tall ? H * .3 : deck, L * .05], { fov: tall ? 56 : 34 }) }),
  air: w => ({ h: Math.round(w * .56), lens: () => lookAt([L * .5, L * .55, L * .6], [0, 0, 0], { fov: 44 }) }),
  quay: w => ({ h: Math.round(w * .6), lens: () => lookAt([B * .45, 3.5, L / 2 + Math.max(7, B * .95)], [0, Math.max(1.2, deck * .8), L * .35], { fov: 66 }) }),
  aft: w => ({ h: Math.round(w * .6), lens: () => lookAt([-B * .7, deck + B * .75, L / 2 + B * .35], [0, deck * .8, L * .28], { fov: 58 }) }),
};

/** A camera found elsewhere (see lookAt() in lens.mjs), and how far the marks fall from their dots through it. */
function given(lens, marks, w, h) { const each = marks.map(m => { const p = project(lens, m.at, w, h); return Math.hypot(p[0] - m.dot[0], p[1] - m.dot[1]); }); return { lens, each, error: each.reduce((s, v) => s + v, 0) / each.length }; }
if (photo) {
  const marks = JSON.parse(fs.readFileSync(marksFile, 'utf8')), base = sharp(photo).rotate(), real = await base.clone().metadata(), rw = real.autoOrient?.width ?? real.width, rh = real.autoOrient?.height ?? real.height;
  const { lens, error, each } = lensFile ? given(JSON.parse(fs.readFileSync(lensFile, 'utf8')), marks, rw, rh) : solve(marks, rw, rh), w = width, h = Math.round(width * rh / rw), dotMetres = Math.hypot(...marks[0].at.map((v, i) => v - lens.eye[i])) / (lens.focal * rh);
  console.log(`camera at ${lens.eye.map(v => v.toFixed(1)).join(', ')} m; mean miss ${error.toFixed(1)} dots = ${(error * dotMetres).toFixed(2)} m`);
  marks.forEach((m, i) => console.log(`  ${each[i].toFixed(1).padStart(6)} dots ${(each[i] * dotMetres).toFixed(2).padStart(6)} m  ${m.name ?? m.at.join(',')}`));
  for (const text of measures) {
    const [plane, dots] = text.split(':'), [axis, value] = plane.trim().split('='), k = 'xyz'.indexOf(axis);
    for (const pair of dots.trim().split(/\s+/)) {
      const { from, to } = ray(lens, ...pair.split(',').map(Number), rw, rh), t = (+value - from[k]) / to[k];
      console.log(`  ${pair} on ${plane.trim()} -> x ${(from[0] + to[0] * t).toFixed(2)}  y ${(from[1] + to[1] * t).toFixed(2)}  z ${(from[2] + to[2] * t).toFixed(2)}`);
    }
  }
  const drawn = draw(lens, w, h), under = await base.clone().resize(w, h).removeAlpha().toBuffer(), red = Buffer.alloc(drawn.W * drawn.H * 4);
  for (let i = 0; i < drawn.line.length; i++) if (drawn.line[i]) { red[i * 4] = 255; red[i * 4 + 1] = 30; red[i * 4 + 2] = 60; red[i * 4 + 3] = drawn.line[i]; }
  const over = await sharp(under).composite([{ input: await sharp(red, { raw: { width: drawn.W, height: drawn.H, channels: 4 } }).resize(w, h).png().toBuffer() }]).toBuffer();
  await sharp({ create: { width: w, height: h * 3, channels: 3, background: '#111' } }).composite([{ input: under, left: 0, top: 0 }, { input: await png(drawn, w, h), left: 0, top: h }, { input: over, left: 0, top: h * 2 }]).png().toFile(out);
} else {
  const wanted = views.length || cams.length ? views : Object.keys(VIEWS), tiles = [];
  let top = 0;
  for (const name of wanted) {
    if (!VIEWS[name]) throw new Error(`no view "${name}"; there are ${Object.keys(VIEWS).join(' ')}`);
    const { h, lens, axis } = VIEWS[name](width), eye = lens(h);
    const drawn = draw(eye, width, h);
    if (faces) console.log(`${id} ${name}: ${(drawn.wrong * 100).toFixed(2)} % backs`);
    tiles.push({ input: await sharp(await png(drawn, width, h)).composite([...(axis ? [{ input: ruler(eye, width, h, axis) }] : []), { input: label(`${id}  ${name}`, width), left: 0, top: 0 }]).toBuffer(), left: 0, top });
    top += h;
  }
  for (const cam of cams) {
    const [places, fov = 40] = cam.split('@'), [from, to] = places.split('>').map(p => p.split(',').map(Number)), h = Math.round(width * .6);
    tiles.push({ input: await png(draw(lookAt(from, to, { fov: +fov }), width, h), width, h), left: 0, top });
    top += h;
  }
  await sharp({ create: { width, height: top, channels: 3, background: '#111' } }).composite(tiles).png().toFile(out);
}
console.log(`${path.resolve(out)}  ${Math.round(count)} triangles, ${Object.keys(model.build(kit, level).parts).length} slots`);
process.exit(0);
