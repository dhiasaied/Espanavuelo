// Other clothes for a person of the library: another person's body under the same head (all men share one skeleton, all women another), and colours woven into the clothes' own picture, so that its folds stay as light and shade.
import { normals } from './measure.mjs'; import { shape, evenSkin, frayRoots } from './groom.mjs';
import { comb } from './locks.mjs';
const soft = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lum = (r, g, b) => r * .3 + g * .59 + b * .11, hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
/** Paints anew what `mask(r, g, b, u, v)` (0..1) picks; pattern(x, y) gives the colour, x and y in parts of the picture; depth: how strongly the light and shade of the old cloth stay. */
const repaint = (mask, pattern, depth = 1.25) => p => { const { w, h, n, data } = p, at = (x, y) => { const o = (y * w + x) * n; return mask(data[o], data[o + 1], data[o + 2], x / w, y / h); }; let s = 0, c = 0; for (let i = 0; i < w * h; i += 7) { const o = i * n; if (at(i % w, Math.floor(i / w)) > .9) { s += lum(data[o], data[o + 1], data[o + 2]); c++; } } const mean = s / (c || 1); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * n, m = at(x, y); if (!m) continue; const q = pattern(x / w, y / h, x, y), l = (lum(data[o], data[o + 1], data[o + 2]) / mean) ** depth; for (let k = 0; k < 3; k++) data[o + k] = Math.max(0, Math.min(255, data[o + k] * (1 - m) + q[k] * l * m)); } return p; };
const BLUE = (r, g, b) => soft(1.08, 1.22, b / (r + 1)) * soft(58, 95, lum(r, g, b));
/** The two pieces of Nerina's outfit in the picture of Female_Adult_04: khaki trousers in the lower corners, a brown leather jacket with a hood everywhere else. */
const corner = u => Math.min(u, 1 - u), LEGS = (r, g, b, u, v) => v > .55 && v < .90 && corner(u) < .312 ? soft(14, 26, lum(r, g, b)) : 0, JACKET = (r, g, b, u, v) => LEGS(200, 200, 200, u, v) || v < .26 && corner(u) < .215 ? 0 : soft(1.06, 1.22, r / (g + 1)) * soft(9, 18, lum(r, g, b)) * Math.max(soft(140, 112, lum(r, g, b)), soft(1.42, 1.60, r / (g + 1)));
/** Flannel: two kinds of stripes both ways, crossing as woven threads do. size: share of the picture for one repeat */
const plaid = ({ ground, dark, line, size = .052 }) => { const G = hex(ground), D = hex(dark), L = hex(line), at = t => { const f = t / size - Math.floor(t / size); return [soft(.02, .05, f) * soft(.47, .44, f), soft(.70, .71, f) * soft(.745, .735, f)]; }; return (x, y, px, py) => { const [a, b] = at(x), [c, d] = at(y + .013), over = (px + py) % 6 < 3 ? 1 : 0, warp = over ? a : c, weft = over ? c : a, dim = .62 * warp + .30 * weft, thin = Math.max(over ? b : 0, over ? 0 : d) * .75, grain = 1 + .05 * (((px * 7 + py * 13) % 5) / 2 - 1); return [0, 1, 2].map(k => ((G[k] * (1 - dim) + D[k] * dim) * (1 - thin) + L[k] * thin) * grain); }; };
/** A photographed beard of one man on the face of another: all heads of the library are unrolled alike, so the same spot is the same place. What is darker or lighter than the first man's cheek darkens or lightens the second one's skin; lips and nose stay his own. */
export function graft(p, q, much = 1) {
  const spot = (u, v) => (Math.min(q.h - 1, Math.floor(v * q.h)) * q.w + Math.min(q.w - 1, Math.floor(u * q.w))) * q.n, skin = [0, 0, 0]; let count = 0;
  for (let v = .300; v < .330; v += .003) for (const u0 of [.37, .59]) for (let u = u0; u < u0 + .04; u += .004) { const o = spot(u, v); for (let k = 0; k < 3; k++) skin[k] += q.data[o + k]; count++; }
  for (let k = 0; k < 3; k++) skin[k] /= count;
  const bright = lum(...skin), side = x => Math.abs(x - .5);
  for (let y = Math.floor(.26 * p.h); y < .62 * p.h; y++) for (let x = Math.floor(.24 * p.w); x < .76 * p.w; x++) {
    const u = x / p.w, v = y / p.h, cheek = soft(.335, .375, v + .35 * Math.max(0, side(u) - .10)), jaw = soft(.245, .215, side(u)) * soft(.61, .55, v), lips = soft(.85, 1.25, Math.hypot((u - .5) / .047, (v - .410) / .017)), nose = Math.max(soft(.366, .372, v), soft(.05, .06, side(u))), where = cheek * jaw * lips * nose * much;
    if (where < .01) continue;
    const s = spot(u, v), d = (y * p.w + x) * p.n, m = where * soft(.97, .80, lum(q.data[s], q.data[s + 1], q.data[s + 2]) / bright);
    for (let k = 0; k < 3; k++) p.data[d + k] *= 1 - m + m * Math.max(.06, Math.min(1.3, q.data[s + k] / skin[k]));
  }
  return p;
}
/** Face, ears and neck of Female_Adult_13 as they lie in her picture, seen from the parting round her left ear, the neck and her right ear, in 2048ths. */
const NERINA_SKIN = [[1135, 302], [1275, 315], [1295, 380], [1340, 470], [1390, 580], [1415, 650], [1435, 740], [1470, 740], [1495, 660], [1540, 635], [1600, 640], [1655, 670], [1660, 720], [1630, 790], [1580, 890], [1620, 936], [2048, 936], [2048, 1300], [0, 1300], [0, 936], [370, 936], [400, 890], [390, 790], [430, 670], [460, 660], [550, 695], [590, 695], [630, 630], [645, 590], [670, 535], [700, 480], [715, 410], [740, 330], [770, 300], [820, 280], [905, 240], [1020, 215], [1060, 218]];
const plain = colour => repaint(BLUE, () => hex(colour));
/** Jeans become plain dark sports trousers, whose folds are softer; where: their place in the picture. */
const trousers = (where, colour) => repaint((r, g, b, u, v) => where(u, v) * soft(24, 44, lum(r, g, b)), () => hex(colour), .45), shirt = (where, colour) => repaint((r, g, b, u, v) => where(u, v) * soft(1.04, 1.16, Math.max(r, g, b) / (Math.min(r, g, b) + 1)) * soft(20, 45, lum(r, g, b)), () => hex(colour));
export const OUTFITS = {
  hilario: { body: 'Male_Adult_08', paint: repaint(BLUE, plaid({ ground: 0xb04a2e, dark: 0x2a1815, line: 0xd8b48a })) },
  nerina: { body: 'Female_Adult_04', paint: p => repaint(LEGS, () => hex(0x2c3b58), .9)(repaint(JACKET, () => hex(0xc9820f), .55)(p)), ownEars: true, shape, skin: evenSkin(), cards: frayRoots, bareSkin: NERINA_SKIN },
  f03: { body: 'Female_Adult_17' }, fp1: { body: 'Female_Adult_15' }, sf1: { body: 'Female_Adult_07' }, sf2: { body: 'Female_Adult_08' }, mf3: { body: 'Medical_Female_02' },
  f07t: { body: 'Female_Adult_17', paint: p => shirt((u, v) => (corner(u) > .28 ? 1 : 0), 0x3c6f78)(trousers((u, v) => (v > .54 && corner(u) < .345 ? 1 : 0), 0x25272d)(p)) }, m20t: { body: 'Male_Adult_16', paint: p => shirt((u, v) => (corner(u) > .3 ? 1 : 0), 0x7d8f6c)(trousers((u, v) => (v < .43 && corner(u) < .32 ? 1 : 0), 0x25272d)(p)) },
  mm2: { body: 'Medical_Male_01' }, sm1: { body: 'Male_Adult_08', paint: plain(0x5f6f58) }, sm2: { body: 'Male_Adult_16', paint: plain(0x3f4a52) }, sm3: { body: 'Male_Adult_04' }, pm6: { body: 'Male_Adult_13' }, sm4: { body: 'Male_Adult_08', paint: plain(0xd9d4ca) }, m16: { paint: plain(0x8c3f36) }, f15: { paint: plain(0x5a6a72) },
  bm5b: { beard: ['Male_Adult_04', .8] },
};
/** The skin of the neck and chest goes on below the collar. Under another person's clothes it can stand out: where cloth lies less than three centimetres behind the skin, the skin goes four millimetres behind the cloth. */
function tuck(P, skin, cloth) {
  const N = normals(P, skin), top = Math.max(...cloth.map(i => P[i * 3 + 1])) + .01, at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], minus = (a, b) => a.map((x, k) => x - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sheets = Array.from({ length: cloth.length / 3 }, (_, t) => { const a = at(cloth[t * 3]), e = minus(at(cloth[t * 3 + 1]), a), f = minus(at(cloth[t * 3 + 2]), a); return { a, e, f, low: a[1] + Math.min(0, e[1], f[1]) - .03, high: a[1] + Math.max(0, e[1], f[1]) + .03 }; });
  for (const i of new Set(skin)) {
    const p = at(i); if (p[1] > top) continue;
    const way = [0, 1, 2].map(k => -N[i * 3 + k]); let deep = 0;
    for (const { a, e, f, low, high } of sheets) {
      if (p[1] < low || p[1] > high) continue;
      const h = cross(way, f), d = dot(e, h); if (Math.abs(d) < 1e-9) continue;
      const s = minus(p, a), u = dot(s, h) / d; if (u < 0 || u > 1) continue;
      const q = cross(s, e), v = dot(way, q) / d; if (v < 0 || u + v > 1) continue;
      const far = dot(f, q) / d; if (far > -.002 && far < .03) deep = Math.max(deep, far + .004);
    }
    for (let k = 0; k < 3; k++) P[i * 3 + k] += way[k] * deep;
  }
}
/** A neck that ended in a tight collar goes on downwards and outwards, in the colours of its edge, so that an open shirt shows skin and no hole. */
function longer(S, rings = 4, step = .026) {
  const V = S.P.length / 3, hd = S.slots.indexOf('head'), edges = new Map(), heads = [...S.mat.keys()].filter(t => S.mat[t] === hd), y = i => S.P[i * 3 + 1], eye = Math.max(...S.bones.filter(b => / [LR]Eye$/.test(b.name)).map(b => b.m[11]));
  for (const t of heads) for (let k = 0; k < 3; k++) { const a = S.loop[t * 3 + k], b = S.loop[t * 3 + (k + 1) % 3], key = Math.min(a, b) * 65536 + Math.max(a, b); edges.set(key, edges.has(key) ? null : { a, b, ua: [S.uv[(t * 3 + k) * 2], S.uv[(t * 3 + k) * 2 + 1]], ub: [S.uv[(t * 3 + (k + 1) % 3) * 2], S.uv[(t * 3 + (k + 1) % 3) * 2 + 1]] }); }
  const rim = [...edges.values()].filter(e => e && y(e.a) < eye - .13 && y(e.b) < eye - .13), points = [...new Set(rim.flatMap(e => [e.a, e.b]))], middle = points.reduce((sum, i) => sum + S.P[i * 3 + 2], 0) / points.length, at = new Map(points.map((i, n) => [i, n])), P = [], skin = [], loop = [], uv = [];
  for (let r = 1; r <= rings; r++) for (const i of points) { const x = S.P[i * 3], z = S.P[i * 3 + 2] - middle, l = Math.hypot(x, z) || 1, wide = .42 * r * step; P.push(x + x / l * wide, y(i) - r * step, middle + z + z / l * wide); skin.push(...S.skin.slice(i * 8, i * 8 + 8)); }
  const point = (i, r) => r ? V + (r - 1) * points.length + at.get(i) : i;
  for (const { a, b, ua, ub } of rim) for (let r = 0; r < rings; r++) { loop.push(point(b, r), point(a, r), point(a, r + 1), point(b, r), point(a, r + 1), point(b, r + 1)); uv.push(...ub, ...ua, ...ua, ...ub, ...ua, ...ub); }
  const more = (A, L) => { const q = new A.constructor(A.length + L.length); q.set(A); q.set(L, A.length); return q; }; return { ...S, P: more(S.P, P), skin: more(S.skin, skin), loop: more(S.loop, loop), uv: more(S.uv, uv), mat: more(S.mat, new Array(loop.length / 3).fill(hd)), keys: S.keys.map(([k, d]) => [k, more(d, new Array(P.length).fill(0))]) };
}
/** Leaves out what a body wears in its ears: whatever of it lies as high as the jaw. */
const unringed = B => { const top = B.bones.find(b => b.name.endsWith(' Head')).m[11] - .035, keep = [...B.mat.keys()].filter(t => ![0, 1, 2].every(k => B.P[B.loop[t * 3 + k] * 3 + 1] > top)), pick = (A, n) => { const q = new A.constructor(keep.length * n); keep.forEach((t, i) => { for (let k = 0; k < n; k++) q[i * n + k] = A[t * n + k]; }); return q; }; return { ...B, loop: pick(B.loop, 3), uv: pick(B.uv, 6), mat: pick(B.mat, 1) }; };
/** S: what build.mjs read of a person; read: the same for another one. */
export function dressed(S, id, read) {
  const o = OUTFITS[id]; if (!o) return S;
  if (o.shape) S = { ...S, P: o.shape(S) };
  if (o.locks) S = comb(S, o.locks);
  const more = { paint: o.paint, skinPaint: o.skin, cards: o.cards, bareSkin: o.bareSkin, beard: o.beard && [read(o.beard[0]).dir, o.beard[1]] }; if (!o.body) return { ...S, ...more }; S = longer(S); const B = o.ownEars ? unringed(read(o.body)) : read(o.body), V = S.P.length / 3, b = S.slots.indexOf('body'), bb = B.slots.indexOf('body'), keep = [...S.mat.keys()].filter(i => S.mat[i] !== b), add = [...B.mat.keys()].filter(i => B.mat[i] === bb), same = B.bones.map(q => S.bones.findIndex(x => x.name === q.name)); if (same.includes(-1)) throw new Error('another skeleton: ' + o.body); const far = Math.max(...B.bones.map((q, i) => Math.hypot(...[3, 7, 11].map(k => q.m[k] - S.bones[same[i]].m[k])))); if (far > .004) console.log(id, 'and the body of', o.body, 'differ by', (far * 1000).toFixed(1), 'mm at a joint');
  const join = (A, C) => { const q = new A.constructor(A.length + C.length); q.set(A); q.set(C, A.length); return q; }, pick = (A, L, n) => { const q = new A.constructor(L.length * n); L.forEach((t, i) => { for (let k = 0; k < n; k++) q[i * n + k] = A[t * n + k]; }); return q; }, skin = B.skin.slice(); for (let i = 0; i < skin.length; i += 8) for (let k = 0; k < 4; k++) skin[i + k] = same[skin[i + k]];
  const P = join(S.P, B.P), of = (L, loop, more) => L.flatMap(t => [0, 1, 2].map(k => loop[t * 3 + k] + more)), hd = S.slots.indexOf('head'); tuck(P, of(keep.filter(t => S.mat[t] === hd), S.loop, 0), of(add, B.loop, V));
  return { ...S, P, skin: join(S.skin, skin), loop: join(pick(S.loop, keep, 3), pick(B.loop, add, 3).map(v => v + V)), uv: join(pick(S.uv, keep, 6), pick(B.uv, add, 6)), mat: join(pick(S.mat, keep, 1), pick(B.mat, add, 1).fill(b)), keys: S.keys.map(([k, d]) => [k, join(d, new d.constructor(B.P.length))]), bodyDir: B.dir, ...more };
}
