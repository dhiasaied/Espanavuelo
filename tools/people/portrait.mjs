import { compact, subdivide, take, V } from './geo.mjs';
import { lockDirection } from './locks.mjs';

export function eyeballs(p) {
  return ['helper-l-eye', 'helper-r-eye'].map(name => {
    const mesh = take(p.v, p.W, name);
    const pivot = [0, 1, 2].map(j => {
      const a = mesh.P.filter((_, i) => i % 3 === j);
      return (Math.min(...a) + Math.max(...a)) / 2;
    });
    const eye = subdivide(subdivide(mesh, 0), 0);
    for (let i = 0; i < eye.P.length; i += 3) {
      const d = V.sub(eye.P.subarray(i, i + 3), pivot);
      const scale = 1 / Math.hypot(d[0] / .01525, d[1] / .01525, d[2] / .01635);
      eye.P.set(V.add(pivot, d, scale), i);
    }
    return { ...eye, slot: 'skin', kind: 'eye', pivot, page: true };
  });
}

export function neckline(m, height) {
  if (m.part !== 'head') return [m];
  const groups = [[], []], sides = new Uint8Array(m.P.length / 3);
  for (let i = 0; i < m.t.length; i += 3) {
    const tri = m.t.slice(i, i + 3), page = Number(tri.every(c => m.P[m.c[c] * 3 + 1] >= height));
    groups[page].push(...tri);
    for (const c of tri) sides[m.c[c]] |= 1 << page;
  }
  return groups.flatMap((t, page) => {
    if (!t.length) return [];
    const part = compact({ ...m, t }), points = [...new Set(t.map(c => m.c[c]))];
    part.page = Boolean(page);
    part.part = page ? 'head' : 'limb';
    part.N = Float64Array.from(points.flatMap(i => Array.from(m.N.subarray(3 * i, 3 * i + 3))));
    for (const key of ['ao', 'hol', 'op_']) part[key] = Float32Array.from(points, i => m[key][i]);
    part.pins = Uint8Array.from(part.c, i => Number(sides[points[i]] === 3));
    return [part];
  });
}

export function portraitBytes(m, i) {
  if (m.kind !== 'hair') return [m.kind === 'eye' ? 2 : Number(!!m.page), 0];
  const d = lockDirection(m, i), norm = Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) || 1;
  let x = d[0] / norm, y = d[1] / norm;
  if (d[2] < 0) [x, y] = [(1 - Math.abs(y)) * Math.sign(x || 1), (1 - Math.abs(x)) * Math.sign(y || 1)];
  return [(m.card ? 128 : 1) + Math.round((x + 1) * 63), Math.round((y + 1) * 127.5)];
}
