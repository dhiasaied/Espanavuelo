// The hair of a library person (src/people/head/) for a lens a metre away against a bright sky. The library hangs flat cards round the skull, two centimetres from corner to corner, and their edge is a polygon; at the back of the head there are no cards, only hair painted on the skin.
// tresses(head, o) bends every card into the curve its neighbours ask for, and lays single strands along the way the hair is combed: most lie on it in locks, a few stand off. All of it stands still on the skull.
import * as THREE from 'three';
import { clamp, hash } from '../data.js';
import { curved, spot } from './curved.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), MIDDLE = V(0, .02, .085), CROWN = V(.004, .125, .105), soft = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** The cards, each cut and bulged. Corners that lie in one place share one direction, so nothing opens. The library has every card twice, facing out and in: the inner one, which lies in its own shadow, goes. */
function bend(g) {
  const I = g.index.array, P = g.attributes.position, at = i => V().fromBufferAttribute(P, i), out = new Map(), outer = new Set(), same = t => [0, 1, 2].map(k => spot(at(I[t + k]))).sort().join('|'), inner = [];
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [0, 1, 2].map(k => at(I[t + k])), n = b.clone().sub(a).cross(c.clone().sub(a)); if (n.dot(a.clone().add(b).add(c).divideScalar(3).sub(MIDDLE)) > 0) { outer.add(same(t)); for (let k = 0; k < 3; k++) { const q = spot(at(I[t + k])); if (!out.has(q)) out.set(q, V()); out.get(q).add(n); } } else inner.push(t); }
  for (const n of out.values()) n.normalize(); return curved(g, (_, p) => out.get(spot(p)) || V(), { without: new Set(inner.filter(t => outer.has(same(t)))) });
}
/** Reads one channel of a picture at u, v: 0..1. */
function reader(im, channel) { const c = new OffscreenCanvas(im.width, im.height), pen = c.getContext('2d', { willReadFrequently: true }); pen.drawImage(im, 0, 0); const px = pen.getImageData(0, 0, im.width, im.height).data; return (u, v) => px[(clamp(Math.floor(v * im.height), 0, im.height - 1) * im.width + clamp(Math.floor(u * im.width), 0, im.width - 1)) * 4 + channel] / 255; }
/** The hair painted on the head: { P: points of the skin at rest, I: triangles that lie in hair, on: 0 at the hairline, 1 four points further in }. Brows and beard do not count. */
function painted(h) {
  const { S } = h, mask = reader(h.d.pics.mask, 1), green = new Float32Array(h.rest.length / 3), P = new THREE.BufferAttribute(h.rest, 3), N = S.near, W = S.weld, I = [];
  for (let i = 0; i < S.c.skin; i++) if (P.getZ(i) > .012 || P.getY(i) > .045) green[W[i]] = Math.max(green[W[i]], mask(S.uv[i * 2] / 65535, S.uv[i * 2 + 1] / 65535));
  for (let t = 0; t < N.length; t += 3) if ([0, 1, 2].every(k => green[W[N[t + k]]] > .55)) I.push(N[t], N[t + 1], N[t + 2]);
  const deep = green.map(v => v > .55 ? 1 : 0); for (let ring = 0; ring < 4; ring++) for (let t = 0; t < N.length; t += 3) { const q = [0, 1, 2].map(k => W[N[t + k]]), least = Math.min(...q.map(i => deep[i])) + .25; for (const i of q) if (deep[i] > least) deep[i] = least; } return { P, I, on: i => deep[W[i]] };
}
/** How far the hair stands from the middle of the skull in every direction; 0 where there is none. */
class Shell {
  /** parts: [{ P: points, I: triangles, solid: (triangle, shares of its corners) => is there hair at this place of it? }, ...] */
  constructor(parts) {
    const A = this.A = 180, B = this.B = 90, R = this.R = new Float32Array(A * B); for (const { P, I, solid } of parts)
    for (let t = 0; t < I.length; t += 3) for (let u = 0; u <= 5; u++) for (let v = 0; u + v <= 5; v++) { const k = [u / 5, v / 5, 1 - (u + v) / 5], q = V(); if (solid && !solid(t, k)) continue; k.forEach((x, j) => q.addScaledVector(V().fromBufferAttribute(P, I[t + j]), x)); q.sub(MIDDLE); const r = q.length(), i = this.cell(q.divideScalar(r)); if (r > R[i]) R[i] = r; }
  }
  cell(d) { return Math.min(this.B - 1, Math.floor(Math.acos(clamp(d.y, -1, 1)) / Math.PI * this.B)) * this.A + Math.min(this.A - 1, Math.floor((Math.atan2(d.x, -d.z) / Math.PI / 2 + .5) * this.A)); }
  /** the mean of the cells round about that have hair */
  at(d) { const i = this.cell(d), y = Math.floor(i / this.A), x = i % this.A; if (!this.R[i]) return 0; let s = 0, n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const v = this.R[clamp(y + b, 0, this.B - 1) * this.A + (x + a + this.A) % this.A]; if (v && Math.abs(v - this.R[i]) < .012) { s += v; n++; } } return s / n; }
}
/** Takes the corners off the whole head of hair: where its outside stands further out than round about it goes in, where it lies flat it comes out. All layers in one direction move alike, so none comes through another; at a step, such as the parting or the end of a lock, nothing moves, or it would gape. */
function round(parts, sharp = 2.5, wide = 10) {
  const shell = new Shell(parts), D = [], kind = q => 1 / (1 - Math.cos(q * Math.PI / 180)), a = kind(sharp) * .5, b = kind(wide) * .5, N = 5000;
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), t = i * 2.399963, d = V(Math.cos(t) * r, y, Math.sin(t) * r), far = shell.at(d); if (far) D.push([d.x, d.y, d.z, far]); }
  for (const { P, on } of parts) for (let i = 0; i < P.count; i++) { const much = on ? on(i) : 1; if (!much) continue; const d = V().fromBufferAttribute(P, i).sub(MIDDLE), far = d.length(); d.divideScalar(far); let s0 = 0, w0 = 0, s1 = 0, w1 = 0, step = 0; for (const q of D) { const c = 1 - (d.x * q[0] + d.y * q[1] + d.z * q[2]); if (c > .13) continue; const u = Math.exp(-c * a), v = Math.exp(-c * b); s0 += u * q[3]; w0 += u; step += u * q[3] * q[3]; s1 += v * q[3]; w1 += v; } if (w0 < 1e-6) continue; const here = s0 / w0, even = 1 - soft(.0016, .0040, Math.sqrt(Math.max(0, step / w0 - here * here))); d.multiplyScalar(far + clamp(s1 / w1 - here, -.008, .004) * even * much).add(MIDDLE); P.setXYZ(i, d.x, d.y, d.z); }
}
/** Ribbons that turn to the lens, thinner than a pixel. front 0: they are there only where the head curves away from it, and behind that, for in front the photographed hair is better; 1: everywhere. open: light hair, which src/light/finish.js then gives no shade in corners. */
function look(colour, front, open) {
  const m = new THREE.MeshLambertMaterial({ color: colour, vertexColors: true, side: THREE.DoubleSide }); m.name = 'tresses'; m.customProgramCacheKey = () => `tresses${front} ${open}`;
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 way;').replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); { vec3 along = normalize(mat3(modelViewMatrix) * way.xyz), eye = normalize(mvPosition.xyz); float rim = max(${front.toFixed(3)}, 1. - smoothstep(.22, .58, -dot(normalize(normalMatrix * normal), eye))); mvPosition.xyz += normalize(cross(along, eye) + vec3(1e-6)) * way.w * rim; } gl_Position = projectionMatrix * mvPosition;`); if (open) s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a = -1.;'); }; return m;
}
/** h: a head of mesh.js. o: { colour of the strands, seed, lying: how many lie on the hair, flying: how many stand off, wide: half their thickness in metres, down: how much they fall instead of going out from the crown, front and open: see look(), curl: [how far a strand swings to the side, in radians; waves on its way] } */
export function tresses(h, { colour = 0x46301f, seed = 1, lying = 2600, flying = 620, wide = .00020, down = .9, front = 0, open = 0, curl = [0, 0] } = {}) {
  const mesh = h.parts.hair, g = mesh.geometry = bend(mesh.geometry); h.rest = h.rest.slice(); const alpha = reader(h.d.pics.hair, 3), U = g.attributes.uv, cards = { P: g.attributes.position, I: g.index.array, solid: (t, k) => { let u = 0, v = 0; k.forEach((x, j) => { u += x * U.getX(cards.I[t + j]); v += x * U.getY(cards.I[t + j]); }); return alpha(u, v) > .45; } }, parts = [cards, painted(h)]; round(parts); const shell = new Shell(parts), T = parts.flatMap(({ P, I }) => Array.from({ length: I.length / 3 }, (_, t) => [0, 1, 2].map(k => V().fromBufferAttribute(P, I[t * 3 + k])))), area = [], K = 10, D = { p: [], n: [], w: [], c: [], i: [] }; let all = 0;
  for (const [a0, b0, c0] of T) { const a = a0.clone(), b = b0.clone().sub(a), c = c0.clone().sub(a), n = b.cross(c); all += n.dot(a.sub(MIDDLE)) > 0 ? n.length() : 0; area.push(all); }
  for (let s = 0; s < lying + flying; s++) {
    const r = k => hash(s * 7 + k, seed * 131 + k), free = s >= lying, x = r(1) * all; let lo = 0, hi = area.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (area[m] < x) lo = m + 1; else hi = m; } let u = r(2), v = r(3); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const p = T[lo][0].clone().multiplyScalar(1 - u - v).addScaledVector(T[lo][1], u).addScaledVector(T[lo][2], v), long = free ? .025 + .055 * r(4) ** 1.5 : .022 + .042 * r(4), lock = [Math.floor(p.x * 90), Math.floor((p.y + p.z) * 60)], own = k => hash(lock[0] * 31 + k, lock[1] * 17 + seed), flat = .15 + .85 * soft(.02, .07, p.distanceTo(CROWN)), stand = (free ? .0015 + .013 * r(5) ** 1.8 : .0003 + .0020 * own(1) * r(5)) * flat, turn = (own(2) - .5) * .5 + (r(6) - .5) * (free ? 1.3 : .28), line = [], step = long / (K - 1);
    for (let k = 0; k < K; k++) {
      const q = k / (K - 1), d = p.clone().sub(MIDDLE).normalize(), far = shell.at(d); if (!far) break; const up = free ? stand * q ** 1.4 + .0006 : .0002 + stand * Math.sin(Math.PI * Math.min(1, q * 1.1 + .05)); line.push([MIDDLE.clone().addScaledVector(d, far + up), d]);
      const way = p.clone().sub(CROWN).normalize(); way.y -= down * (1 - soft(.10, .13, p.y) * .8); way.addScaledVector(d, -way.dot(d)).normalize(); way.applyAxisAngle(d, turn + (free ? .9 : .22) * Math.sin(q * 5 + r(7) * 6.3) + curl[0] * Math.sin(q * curl[1] * 6.283 + own(3) * 6.3)); p.copy(MIDDLE).addScaledVector(d, far).addScaledVector(way, step);
    }
    if (line.length < 4) continue; const first = D.p.length / 3, tone = .45 + 1.1 * r(9) ** 2; line.forEach(([q, d], k) => { const way = line[Math.min(line.length - 1, k + 1)][0].clone().sub(line[Math.max(0, k - 1)][0]).normalize(), w = wide * (free ? .8 : 1) * (1 - .8 * (k / (line.length - 1)) ** 2) * (.7 + .6 * r(8)); for (const e of [-1, 1]) { D.p.push(...q); D.n.push(...d); D.w.push(...way, e * w); D.c.push(tone, tone, tone); } if (k) D.i.push(first + 2 * k - 2, first + 2 * k - 1, first + 2 * k, first + 2 * k - 1, first + 2 * k + 1, first + 2 * k); });
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(D.p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(D.n, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(D.c, 3)); o.setAttribute('way', new THREE.Float32BufferAttribute(D.w, 4)); o.setIndex(D.i); const m = new THREE.Mesh(o, look(colour, front, open)); m.name = 'head-tresses'; m.receiveShadow = true; m.frustumCulled = false; h.skull.add(m); return h;
}
