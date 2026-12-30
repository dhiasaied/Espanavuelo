import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { FINISH, NAMES, albedo } from '../../src/norrsken/finishes.js';
import { DEEP, WINDOW, revolve } from '../../src/norrsken/plan.js';
/** What the light front draws in its own way: the rest is plain. */
export const LOOKS = { plain: 0, planks: 1, mixed: 1, deck: 1, slats: 2, glow: 3, leaf: 4, sisal: 5 };
const MOST = 6,
  RAYS = 4.4e6,
  STEP = 1 / 512,
  EDGE = 1.6,
  /** How many of those rays a face must catch to be worth its place: of a leaf, of a thing, of the house itself. */
  LEAF = 3,
  THING = 3,
  WALL = 4,
  /** And all faces of a thing together. */
  WHOLE = 350;
let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** The hall as one sees it from the street through the glass of the front, made of the same faces and the same light as the house itself, but only those that an eye outside can see, with their light in the corners instead of in pictures.
 * levels, library: as the bake has them. lightOf(level, corners, weights): day and lamp on a lit face; airOf(level, place, normal): the same in the air.
 * Gives { corners, faces, file }: four numbers, then 18 bytes a corner (place, kind, day, lamp, pattern), then the faces. */
export function vista({ levels, library, lightOf, airOf, tell = {} }) {
  const from = [],
    pos = [],
    door = (x, y, z) => Math.hypot(x - revolve.x, z - revolve.z) < revolve.r + 0.3 && y < 2.75;
  levels.forEach((l, a) => {
    if (![0, 1, 2, 3, 9].includes(l.id)) return;
    const B = l.solid;
    for (let i = 0; i < B.i.length; i += 3) {
      const T = [B.i[i], B.i[i + 1], B.i[i + 2]],
        P = T.map(k => [B.p[k * 3], B.p[k * 3 + 1], B.p[k * 3 + 2]]);
      if (P.every(p => p[0] > 40) || P.every(p => p[1] > 15.7) || P.every(p => door(...p))) continue;
      pos.push(...P.flat());
      from.push([a, i, null]);
    }
    for (const q of l.things) {
      if (q.x > 34 || q.y > 14) continue;
      const T = library[q.name],
        c = Math.cos(q.yaw),
        s = Math.sin(q.yaw);
      for (let i = 0; i < T.i.length; i += 3) {
        for (let k = 0; k < 3; k++) {
          const v = T.i[i + k] * 3,
            [x, y, z] = [T.p[v] * q.scale[0], T.p[v + 1] * q.scale[1], T.p[v + 2] * q.scale[2]];
          pos.push(q.x + x * c - z * s, q.y + y, q.z + x * s + z * c);
        }
        from.push([a, i, q]);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  const bvh = new MeshBVH(g, { indirect: true }),
    hits = new Float32Array(from.length),
    ray = new THREE.Ray(),
    [w0, h0, w1, h1] = WINDOW.span;
  for (let i = 0; i < RAYS; i++) {
    const x = w0 + rnd() * (w1 - w0),
      y = h0 + rnd() * (h1 - h0),
      out = 1.2 + 34 * rnd() ** 2,
      ex = x + (rnd() - 0.5) * 2.4 * out,
      ey = rnd() < 0.75 ? 1.2 + rnd() * 1.1 : 1 + rnd() * 9;
    ray.origin.set(x, y, DEEP - 0.012);
    ray.direction.set(x - ex, y - ey, -out).normalize();
    const h = bvh.raycastFirst(ray, THREE.DoubleSide);
    if (h) hits[h.faceIndex] += 1;
  }
  const whole = new Map();
  from.forEach(([, , q], f) => q && whole.set(q, (whole.get(q) || 0) + hits[f]));
  const corners = [],
    faces = [],
    known = new Map(),
    code = v => Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.max(0, v) / MOST) * 255)));
  const corner = (p, day, lamp, u, kind) => {
    const c = [...p.map(v => Math.round((v + 4) / STEP)), kind, ...day.map(code), ...lamp.map(code), ...u.map(v => Math.max(-32767, Math.min(32767, Math.round(v * 256))))],
      k = c.join();
    if (!known.has(k)) {
      known.set(k, corners.length);
      corners.push(c);
    }
    return known.get(k);
  };
  from.forEach(([a, i, q], f) => {
    const l = levels[a],
      B = q ? library[q.name] : l.solid,
      T = [B.i[i], B.i[i + 1], B.i[i + 2]],
      P = [0, 1, 2].map(k => pos.slice(f * 9 + k * 3, f * 9 + k * 3 + 3)),
      kind = LOOKS[FINISH[NAMES[B.f[T[0]]]].kind] ?? 0,
      thin = q && kind === LOOKS.leaf;
    if (hits[f] < (thin ? LEAF : q ? THING : WALL) || (q && whole.get(q) < WHOLE)) return;
    const count = faces.length;
    const c = albedo(B.c.slice(T[0] * 3, T[0] * 3 + 3)),
      N = T.map(k => {
        const [x, y, z] = [B.n[k * 3], B.n[k * 3 + 1], B.n[k * 3 + 2]];
        return q ? [x * Math.cos(q.yaw) - z * Math.sin(q.yaw), y, x * Math.sin(q.yaw) + z * Math.cos(q.yaw)] : [x, y, z];
      }),
      lit = !q && B.l[T[0] * 3] >= 0,
      split = (W, deep) => {
        const at = W.map(w => [0, 1, 2].map(k => P[0][k] * w[0] + P[1][k] * w[1] + P[2][k] * w[2])),
          L = [0, 1, 2].map(k => Math.hypot(...at[k].map((x, j) => x - at[(k + 1) % 3][j]))),
          far = L.indexOf(Math.max(...L));
        if (lit && L[far] > EDGE && deep < 14) {
          const m = [0, 1, 2].map(k => (W[far][k] + W[(far + 1) % 3][k]) / 2),
            o = (far + 2) % 3;
          split([W[far], m, W[o]], deep + 1);
          split([m, W[(far + 1) % 3], W[o]], deep + 1);
          return;
        }
        faces.push(
          ...W.map((w, k) => {
            let day, lamp;
            if (kind === LOOKS.glow) {
              const glow = 0.4 + 2.6 * Math.max(...c);
              [day, lamp] = [[0, 0, 0], c.map(x => x * glow)];
            } else {
              [day, lamp] = lit ? lightOf(a, T, w) : airOf(a, at[k], [0, 1, 2].map(j => N[0][j] * w[0] + N[1][j] * w[1] + N[2][j] * w[2]));
              [day, lamp] = [day, lamp].map(E => E.map((x, j) => x * c[j]));
            }
            const u = [0, 1].map(j => B.u[T[0] * 2 + j] * w[0] + B.u[T[1] * 2 + j] * w[1] + B.u[T[2] * 2 + j] * w[2]);
            return corner(at[k], day, lamp, u, kind);
          })
        );
      };
    if (/^(signs|neon)$/.test(NAMES[B.f[T[0]]])) return;
    split(
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      0
    );
    const name = q ? q.name : `walls of ${l.id}`;
    tell[name] = (tell[name] || 0) + (faces.length - count) / 3;
  });
  const V = Buffer.alloc(corners.length * 18);
  corners.forEach((c, i) => {
    for (let k = 0; k < 3; k++) V.writeUInt16LE(Math.max(0, Math.min(65535, c[k])), i * 18 + k * 2);
    V.writeUInt8(c[3], i * 18 + 6);
    for (let k = 0; k < 6; k++) V.writeUInt8(c[4 + k], i * 18 + 8 + k);
    for (let k = 0; k < 2; k++) V.writeInt16LE(c[10 + k], i * 18 + 14 + k * 2);
  });
  const wide = corners.length > 65535,
    I = Buffer.from(new (wide ? Uint32Array : Uint16Array)(faces).buffer),
    top = Buffer.from(new Uint32Array([corners.length, faces.length, wide ? 1 : 0, 0]).buffer),
    pad = Buffer.alloc((4 - (V.length % 4)) % 4);
  return { corners: corners.length, faces: faces.length / 3, file: Buffer.concat([top, V, pad, I]) };
}
