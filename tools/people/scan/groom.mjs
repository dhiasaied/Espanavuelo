/** Small kindnesses to one person of the library, used by dress.mjs: softer lines of the face, an even skin, hair whose roots end in single strands. */
import { flow } from './strands.mjs';
const soft = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, bell = (x, w) => Math.exp(-(x * x) / (w * w));

/** S: what build.mjs read of a person. Returns the points with the face changed by `much` (0..1): a slimmer jaw, neck and nose, fuller lips, corners of the mouth and brows a millimetre higher. The eyes and all movements stay as they are. */
export function shape(S, much = 1) {
  const eyes = ['LEye', 'REye'].map(name => S.bones.find(b => b.name.endsWith(' ' + name)).m), mid = [0, (eyes[0][11] + eyes[1][11]) / 2, (eyes[0][7] + eyes[1][7]) / 2], P = S.P.slice();
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i] * 100, X = Math.abs(x), y = (P[i + 1] - mid[1]) * 100, z = (P[i + 2] - mid[2]) * 100, front = soft(1, -3, z);
    if (y > 5 || y < -22) continue;
    const jaw = soft(-3.5, -7.5, y) * soft(-13.5, -10.5, y) * soft(1.5, 4.5, X), chin = soft(-8, -10, y) * soft(-13, -11, y) * front, neck = soft(-9.5, -12.5, y) * soft(-22, -17, y), nose = bell(X, 1.9) * bell(y + 3.1, 1.3) * front, mouth = bell(y + 6.75, 1) * front;
    P[i] += much * x * (-.075 * jaw - .05 * chin - .09 * neck - .11 * nose + .016 * bell(X - 5.4, 1.4) * bell(y + 2.4, 1.6)) / 100;
    P[i + 1] += much * (.10 * nose + .13 * mouth * bell(X - 2.6, .9) + .13 * (y + 6.75) * mouth * bell(X, 2.2) + .10 * bell(X - 3.9, 1.6) * bell(y - 2.3, .8) * front + .12 * chin * bell(X, 3)) / 100;
    P[i + 2] += much * (-.05 * mouth * bell(X, 2) + .05 * nose - .09 * neck * z) / 100;
  }
  return P;
}

/** The picture in little, blurred: a function of u and v that gives the colour round about. */
function around({ data, w, h, n }, side, radius) {
  const small = new Float32Array(side * side * 3), count = new Float32Array(side * side);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = Math.floor(y / h * side) * side + Math.floor(x / w * side); count[o]++; for (let k = 0; k < 3; k++) small[o * 3 + k] += data[(y * w + x) * n + k]; }
  for (let o = 0; o < side * side; o++) for (let k = 0; k < 3; k++) small[o * 3 + k] /= count[o] || 1;
  const wide = new Float32Array(small.length), at = v => Math.max(0, Math.min(side - 1, v));
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) for (let k = 0; k < 3; k++) { let s = 0, m = 0; for (let j = -radius; j <= radius; j++) for (let i = -radius; i <= radius; i++) { const q = bell(Math.hypot(i, j), radius * .7); s += q * small[(at(y + j) * side + at(x + i)) * 3 + k]; m += q; } wide[(y * side + x) * 3 + k] = s / m; }
  return (u, v, k) => { const x = at(u * side - .5), y = at(v * side - .5), a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, q = (i, j) => wide[(at(b + j) * side + at(a + i)) * 3 + k]; return (q(0, 0) * (1 - f) + q(1, 0) * f) * (1 - g) + (q(0, 1) * (1 - f) + q(1, 1) * f) * g; };
}
/** Places of the shared picture where colour lies too thick: painted blush, the shade beside the corners of the mouth, the shade under the jaw. [u, v, width, height, how much is taken away]; the left half, the right one is its mirror. */
const PATCHES = [[.409, .362, .052, .050, .72], [.447, .416, .016, .022, .62], [.5, .455, .050, .012, .30], [.40, .505, .16, .040, .50]];
/** Evens the skin and makes it a little fairer. tint: how much of red, green and blue. Beside the chest, where the picture is black, skin goes on, for clothes that show more of it. */
export const evenSkin = (tint = [1.02, 1.055, 1.10]) => p => {
  const { data, w, h, n } = p, near = around(p, 256, 4), tone = [0, 1, 2].map(k => (near(.44, .345, k) + near(.56, .345, k) + near(.46, .47, k) + near(.54, .47, k)) / 4);
  for (let y = Math.floor(.12 * h); y < .94 * h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h, o = (y * w + x) * n, side = Math.min(u, 1 - u); let less = 0;
    if (v > .60 && side > .36 && data[o] + data[o + 1] + data[o + 2] < 190) { for (let k = 0; k < 3; k++) data[o + k] = tone[k] * .94; continue; }
    if (v > .86) continue;
    for (const [a, b, wide, high, much] of PATCHES) less = Math.max(less, much * bell(side - a, wide) * bell(v - b, high));
    if (less > .01) for (let k = 0; k < 3; k++) data[o + k] = Math.max(0, Math.min(255, data[o + k] + less * (tone[k] - near(u, v, k))));
    const skin = soft(1.10, 1.22, data[o] / (data[o + 1] + 1)) * soft(60, 110, data[o]) * (v > .60 && u < .34 ? 0 : 1);
    for (let k = 0; k < 3; k++) data[o + k] = Math.min(255, data[o + k] * (1 + (tint[k] - 1) * skin));
  }
  return p;
};

/** Where a card of hair was cut straight across, its strands fade out one by one, so that no edge lies on the hair below. */
export function frayRoots(p) {
  const { data, w, h, n } = p, F = flow(p, Math.round(w / 128)), alpha = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : data[(Math.round(y) * w + Math.round(x)) * n + 3], unit = w / 1024, cut = new Uint8Array(w * h), way = i => { const a = Math.atan2(F.sin[i], F.cos[i]) / 2; return [Math.cos(a), Math.sin(a)]; };
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const i = y * w + x; if (data[i * n + 3] < 200) continue;
    const [a, b] = way(i);
    for (const s of [-1, 1]) if (alpha(x + s * a * 3 * unit, y + s * b * 3 * unit) < 40 && [3, 6, 9, 12].every(d => alpha(x - s * a * d * unit, y - s * b * d * unit) > 200) && [-4, -2, 2, 4].every(d => alpha(x - b * d * unit - s * a * 4 * unit, y + a * d * unit - s * b * 4 * unit) > 180)) cut[i] = 1;
  }
  const out = new Uint8Array(w * h), reach = Math.round(34 * unit);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; out[i] = data[i * n + 3]; if (!out[i]) continue;
    const [a, b] = way(i); let far = reach;
    for (const s of [-1, 1]) for (let d = 0; d < far; d++) { const X = Math.round(x + s * a * d), Y = Math.round(y + s * b * d); if (X < 0 || Y < 0 || X >= w || Y >= h) break; if (cut[Y * w + X]) { far = d; break; } }
    if (far < reach) { const strand = Math.floor((x * -b + y * a) / (1.6 * unit)), own = Math.abs(Math.sin(strand * 127.1 + 3.7) * 43758.5453) % 1; out[i] = Math.round(out[i] * soft(own * .7, own * .7 + .3, far / reach)); }
  }
  for (let i = 0; i < w * h; i++) data[i * n + 3] = out[i];
  return p;
}
