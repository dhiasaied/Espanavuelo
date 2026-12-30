import { V, NB, ST, clamp, smooth, lerp, hash, normals, topo } from './geo.mjs';
import { above, azim } from './hair.mjs';

const variants = 16, across = 56, down = 192;
export const lockHeight = down + 8;

export function lockUV(k, u, v) {
  return [(k * (across + 8) + 4 + u * across) / 1024, 1 - (down + 4 - v * down) / 1024];
}

const fibers = Array.from({ length: variants }, (_, k) => {
  const count = k < 7 ? 22 : k < 13 ? 13 : 5;
  return Array.from({ length: count }, (_, n) => {
    const random = i => hash(k, n, i + 41);
    const x = (n + .25 + .5 * random(1)) / count - .5;
    return { x, spread: random(5) - .5, start: random(6) * .22, length: .57 + .42 * random(7) - .15 * Math.abs(x),
      width: (.012 + .011 * random(2)) * (k < 7 ? 1 : k < 13 ? .85 : .72),
      value: .65 + .29 * random(3), phase: random(4) * Math.PI * 2 };
  });
});

export function lockPixel(k, u, v) {
  let a = 0, c = 0, weight = 0;
  const shift = .078 * Math.sin(v * 3.8 + k) * v, spread = smooth(.12, .94, v);
  for (const f of fibers[k]) {
    if (v >= f.length || v < f.start) continue;
    const end = smooth(.31, f.length, v), width = f.width * (1 - .87 * end) * smooth(f.start, f.start + .18, v);
    const x = .5 + shift + f.x * (.82 - spread * .49) + f.spread * (.045 + .26 * spread)
      + .019 * Math.sin(v * 6 + f.phase) + .04 * Math.sin(17 * f.x + k) * spread;
    const w = 1 - smooth(width - .005, width + .005, Math.abs(x - u));
    a += w * (1 - a);
    c += f.value * w;
    weight += w;
  }
  const shade = (weight ? c / weight : .79) * lerp(.92, 1.07, smooth(0, .8, v));
  return { c: [shade, shade, shade], a: a * smooth(0, .12, v), h: (shade - .7) * .00014 };
}

export function comb(m, q, n) {
  const { F, o = {}, style } = m;
  const up = smooth(F.eye[1] + .006, F.top[1] - .015, q[1]);
  const part = o.part ?? .012, side = Math.tanh((q[0] - part) * 145);
  let d;
  if (style === 'pulled') d = V.sub([0, F.eye[1] + o.at, F.back + .01], q);
  else if (style === 'bun') d = V.cross(n, [0, .55, 1]);
  else if (style === 'beard') d = [Math.sign(q[0]) * .72 * smooth(F.chin[1], F.m[1], q[1]), -1, .24];
  else if (o.quiff < 0) d = [-.34 + up * .17, -.85, -.8 * up];
  else {
    const lift = o.quiff > 0 ? smooth(F.c[2], F.eye[2], q[2]) * up : 0;
    d = [side * up * 1.22, -1 + up * .86 + lift * .76, .12 + .45 * up + lift * .59];
  }
  d = V.add(d, n, -V.dot(d, n));
  return V.len(d) < .001 ? [0, -1, 0] : V.norm(d);
}

export function lockDirection(m, i) {
  const j = m.c[i], point = k => Array.from(m.P.subarray(3 * k, 3 * k + 3));
  if (!m.card) return comb(m, point(j), m.N.subarray(j * 3, j * 3 + 3));
  const row = i - i % 2, next = m.uv[i * 2 + 1] < 1 ? row + 2 : row;
  const center = k => V.mix(point(m.c[k]), point(m.c[k + 1]), .5);
  return V.norm(V.sub(center(next), center(next - 2)));
}

export function locks(p, m, hats) {
  const { F, style, P, o = {} } = m;
  if (!F || !P.length || o.thick < .006) return null;
  const N = normals(m), { nb, border } = topo(m), seed = p.seed * 163;
  const at = i => Array.from(P.subarray(i * 3, i * 3 + 3)), normal = i => Array.from(N.subarray(i * 3, i * 3 + 3));
  const beard = style === 'beard', hanging = style === 'long' || style === 'wavy', pulled = style === 'pulled';
  const hairline = above(F, m.roots ?? o), underHat = q => hats.some(h => !h.at || q[1] > h.at(azim(F, q)) - .008);
  const mesh = { P: [], W: [], c: [], uv: [], t: [], slot: m.slot, kind: 'hair', style: 'card', F, card: 0 };
  const used = [], count = beard ? 88 : style === 'bun' ? 45 : pulled ? 128 : hanging ? 212 : 192;
  const priority = atIndex => {
    const q = at(atIndex);
    const rim = !beard && azim(F, q) < 1.28 && Math.abs(hairline(q)) < .012;
    return hash(atIndex, seed, 87) - (rim ? 1 : 0);
  };
  const scores = Array.from(nb.keys(), priority);
  const order = Array.from(nb.keys()).sort((a, b) => scores[a] - scores[b]);
  for (const i of order) {
    if (mesh.card >= count) break;
    const rand = k => hash(i, seed, k), root = at(i), side = azim(F, root), edge = hairline(root);
    const front = !beard && side < .94 && root[1] > F.eye[1] + .012;
    const rim = border[i] || (front && edge < .014), fine = rim || rand(2) < .34;
    const loose = !beard && rand(3) < (rim ? .24 : .13);
    const gap = beard ? .0045 : rim ? .003 : fine ? .009 : .012;
    if (underHat(root) || used.some(q => V.len(V.sub(q, root)) < gap)) continue;
    if (beard && root[1] < F.chin[1] - .01) continue;
    const fringe = front && o.quiff < 0;
    if (fringe && edge < .004) continue;
    if (!beard && !hanging && side > .87 && root[1] < F.eye[1] + .019) continue;
    const length = (beard ? .011 : pulled ? .043 : hanging ? .074 : fringe ? .024 : .038) * (.66 + rand(4) * .63);
    const width = (beard ? .0035 : fringe ? .008 : loose ? .0022 : fine ? .0036 : .0065) * (.7 + rand(5) * .54);
    const lift = (fringe ? .0012 : loose ? .004 : beard || pulled ? .00095 : .00165) * (.5 + rand(6));
    const variant = fringe ? Math.floor(rand(7) * 7) : loose ? 13 + Math.floor(rand(7) * 3) : fine ? 7 + Math.floor(rand(7) * 6) : Math.floor(rand(7) * 7);
    const bend = (rand(8) - .5) * (loose ? .7 : .37);
    const line = [];
    let q = root, k = i, dir;
    for (let r = 0; r <= 4; r++) {
      const t = r / 4;
      for (let step = 0; step < 14; step++) {
        let best = k, dist = V.len(V.sub(at(k), q));
        for (const j of nb[k]) {
          const d = V.len(V.sub(at(j), q));
          if (d < dist) { best = j; dist = d; }
        }
        if (best === k) break;
        k = best;
      }
      const n = normal(k), delta = V.sub(q, at(k)), free = V.len(delta) > .009;
      if (!free) q = V.add(q, n, -V.dot(n, delta));
      const flow = comb(m, q, n);
      dir = dir ? V.norm(V.mix(dir, flow, free ? .09 : .61)) : flow;
      dir = V.norm(V.add(dir, V.cross(dir, n), bend * (t - .22)));
      const height = lerp(rim ? .0001 : -.00035, lift, Math.sin(t * 2.45));
      const center = V.add(q, n, height);
      line.push({ center, n, dir, k });
      q = V.add(q, dir, length * .25);
    }
    if (fringe && line.some(({center: a}) => hairline(a) < -.013)) continue;
    if (!beard && !hanging && line.some(({center: a}) => azim(F, a) > .86 && a[1] < F.eye[1] + .004 && a[2] < F.c[2] + .015)) continue;
    if (!fringe && front && !loose && line.some(({center: a}) => hairline(a) < -.004)) continue;
    if (line.some(({ center: a }) => underHat(a) || (!beard && a[2] < F.c[2] && Math.abs(a[0]) < .058 && a[1] < F.eye[1] + (fringe ? .022 : .042)))) continue;
    if (beard && line.some(({center: a}) => Math.hypot(a[0] / (F.lips[2] + .001), (a[1] - F.lips[0]) / (F.lips[1] + .001)) < 1)) continue;
    used.push(root);
    const base = mesh.c.length;
    for (const [r, { center, n, dir, k }] of line.entries()) {
      const axis = V.norm(V.cross(dir, n)), half = width * .5 * (1 - .42 * (r / 4) ** 2);
      for (const u of [0, 1]) {
        mesh.c.push(mesh.P.length / 3);
        mesh.P.push(...V.add(center, axis, (2 * u - 1) * half));
        mesh.W.push(...m.W.subarray(k * ST, k * ST + NB), ...n);
        mesh.uv.push(variant * 10 + u, r / 4);
      }
      const a = base + r * 2;
      if (r < 4) mesh.t.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
    mesh.card++;
  }
  return mesh.card ? { ...mesh, P: Float64Array.from(mesh.P), W: Float32Array.from(mesh.W) } : null;
}
