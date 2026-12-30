import * as THREE from 'three';
import { clamp } from '../data.js';
import { curved, spot } from './curved.js';
import { tresses } from './tresses.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), soft = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** CREASE: cosine from which two faces that meet count as a crease and stay one. STRETCHED: share of the usual dots of the picture on a piece of skin below which it is the bib. MARGIN: how far above the end of the picture the skin stops to read it, in parts of the picture. TUCK: metres. */
const CREASE = .82, STRETCHED = .25, MARGIN = .02, TUCK = .007;

/** Rounds hands, sleeves and shoulders, which are made of flat pieces up to two centimetres wide. */
function rounded(body) {
  const g = body.geometry, { position: P, normal: N } = g.attributes, all = new Map();
  for (const i of new Set(g.index.array)) { const k = spot(V().fromBufferAttribute(P, i)); if (!all.has(k)) all.set(k, []); all.get(k).push(V().fromBufferAttribute(N, i).normalize()); }
  for (const [k, L] of all) all.set(k, L.every(n => n.dot(L[0]) > CREASE) ? L.reduce((s, n) => s.add(n), V()).normalize() : V());
  body.geometry = curved(g, (_, p) => all.get(spot(p)));
}

/** The skin under the collar. The picture of the face ends at the foot of the neck; from there a bib without a picture of its own runs down behind the clothes. The skin no longer reads the edge of the picture, which shows as a line, and the bib goes back so far that it does not come through a shirt. */
function collar(h) {
  const { S } = h, { near: I, weld: W } = S, P = h.rest = h.rest.slice(), U = S.uv.slice(), low = new Set(), high = new Set(), dots = [];
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map(k => V().fromArray(P, I[t + k] * 3)), [u, v, w] = [0, 1, 2].map(k => [U[I[t + k] * 2] / 65535, U[I[t + k] * 2 + 1] / 65535]);
    dots.push(Math.abs((v[0] - u[0]) * (w[1] - u[1]) - (w[0] - u[0]) * (v[1] - u[1])) / b.sub(a).cross(c.sub(a)).length());
  }
  const usual = [...dots].sort((a, b) => a - b)[dots.length >> 1], under = i => P[i * 3 + 1] < -.09;
  dots.forEach((d, t) => { for (let k = 0; k < 3; k++) { const i = I[t * 3 + k]; if (under(i)) (d < usual * STRETCHED ? low : high).add(W[i]); } });
  const seam = [...low].filter(i => high.has(i)), ends = seam.map(i => [U[i * 2] / 65535, U[i * 2 + 1] / 65535]).sort((a, b) => a[0] - b[0]); if (ends.length < 8) return;
  const end = u => { const k = clamp(ends.findIndex(q => q[0] >= u), 1, ends.length - 1), [a, b] = [ends[k - 1], ends[k]]; return a[1] + (b[1] - a[1]) * clamp((u - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1); };
  for (const i of new Set(I)) if (under(i)) { const last = end(U[i * 2] / 65535) - MARGIN, v = U[i * 2 + 1] / 65535; if (v > last) U[i * 2 + 1] = Math.round(65535 * (last + (v - last) * .12)); }
  for (const i of new Set(I)) if (low.has(W[i]) && !high.has(W[i])) { const far = Math.min(...seam.map(s => Math.hypot(P[i * 3] - P[s * 3], P[i * 3 + 1] - P[s * 3 + 1], P[i * 3 + 2] - P[s * 3 + 2]))); P[i * 3 + 2] += TUCK * soft(0, .02, far); }
  for (const g of [h.near, h.far]) g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true));
}

/** The dots of a picture drawn size x size: red, green, blue, alpha in turn. */
const dots = (im, size) => { const c = new OffscreenCanvas(size, size), pen = c.getContext('2d', { willReadFrequently: true }); pen.drawImage(im, 0, 0, size, size); return pen.getImageData(0, 0, size, size).data; };
/** Combs single hairs into the photographed cards, which are smooth between their locks: a grain drawn out along the way the hair runs, `much` of its brightness deep, and the colour itself evened along the same way. Shape and colour of the hair stay. */
function combed(h, much) {
  const size = 2048, reach = 16, { hair, hairFlow } = h.d.pics, C = dots(hair, size), F = dots(hairFlow, size), out = new Uint8Array(size * size * 4), grain = new Float32Array(size * size); let seed = 7;
  for (let i = 0; i < grain.length; i++) { seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6d2b79f5 | 0; grain[i] = ((seed ^ seed >>> 14) >>> 0) / 4294967296 - .5; }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const o = (y * size + x) * 4; out[o + 3] = C[o + 3]; if (!C[o + 3]) continue; let r = 0, g = 0, b = 0, w = 0, n = 0, all = 0;
    for (const side of [1, -1]) {
      let px = x, py = y, dx = 0, dy = 0;
      for (let k = side < 0 ? 1 : 0; k <= reach; k++) {
        const i = Math.round(py) * size + Math.round(px), q = i * 4, a = C[q + 3]; n += grain[i]; all++; if (k < 8) { r += C[q] * a; g += C[q + 1] * a; b += C[q + 2] * a; w += a; }
        const turn = Math.atan2(F[q + 1] - 128, F[q] - 128) / 2; let ux = Math.cos(turn), uy = Math.sin(turn); if (dx || dy ? ux * dx + uy * dy < 0 : side < 0) { ux = -ux; uy = -uy; }
        dx = ux; dy = uy; px += ux; py += uy; if (px < 0 || py < 0 || px > size - 1 || py > size - 1) break;
      }
    }
    const k = Math.max(.35, 1 + much * n / Math.sqrt(all / 12)); out[o] = Math.min(255, r / w * k); out[o + 1] = Math.min(255, g / w * k); out[o + 2] = Math.min(255, b / w * k);
  }
  const m = h.parts.hair.material, was = m.map, t = new THREE.DataTexture(out, size, size); t.colorSpace = was.colorSpace; t.flipY = was.flipY; t.wrapS = was.wrapS; t.wrapT = was.wrapT; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; m.map = t;
}

/** Makes a person of the library (src/people/head/) fit for a lens a metre away in 4K: round hands and sleeves, a clean neck, and finer hair, by what suits it. strands: what tresses() takes, for smooth hair; comb: depth of the single hairs in the photographed cards, for curls, whose outline is good as it is. */
export function closeup(h, { strands, comb } = {}) { rounded(h.parts.body); collar(h); if (comb) combed(h, comb); if (strands) tresses(h, strands); h.fresh = true; return h; }
