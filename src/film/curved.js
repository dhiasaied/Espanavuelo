import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Name of a place: corners that lie within a hundredth of a millimetre share it. */
export const spot = v => [v.x, v.y, v.z].map(q => Math.round(q * 1e5)).join();

/** A skinned mesh with every triangle cut into parts x parts and bulged (curved PN triangles, Vlachos 2001). way(i, place): the direction in which the surface looks at corner i, the same for all corners at one place, or nothing opens; a direction of length 0 keeps the edges there straight. A corner follows its four strongest bones; between equally strong ones the lower number wins, so that neighbours choose alike and no gap opens. without: first index of each triangle that goes. */
export function curved(g, way, { parts = 4, without = new Set() } = {}) {
  const I = g.index.array, { position: P, normal: N, uv: U, skinIndex: B, skinWeight: W } = g.attributes, at = i => V().fromBufferAttribute(P, i), D = { p: [], n: [], u: [], b: [], w: [] }, list = [];
  for (let t = 0; t < I.length; t += 3) {
    if (without.has(t)) continue;
    const i = [I[t], I[t + 1], I[t + 2]], p = i.map(at), n = i.map((q, k) => way(q, p[k])), first = D.p.length / 3;
    const pull = (a, b) => p[a].clone().multiplyScalar(2).add(p[b]).addScaledVector(n[a], -p[b].clone().sub(p[a]).dot(n[a])).divideScalar(3), e = { 210: pull(0, 1), 120: pull(1, 0), '021': pull(1, 2), '012': pull(2, 1), 102: pull(2, 0), 201: pull(0, 2) };
    const sum = Object.values(e).reduce((s, v) => s.add(v), V()).divideScalar(6), heart = sum.clone().add(sum.clone().sub(p[0].clone().add(p[1]).add(p[2]).divideScalar(3)).multiplyScalar(.5));
    for (let r = 0; r <= parts; r++) for (let s = 0; s <= parts - r; s++) {
      const v = r / parts, w = s / parts, u = 1 - v - w, k = [u, v, w], mix = (A, f) => k.reduce((q, x, j) => q + x * A[f](i[j]), 0);
      const q = V().addScaledVector(p[0], u ** 3).addScaledVector(p[1], v ** 3).addScaledVector(p[2], w ** 3).addScaledVector(e[210], 3 * u * u * v).addScaledVector(e[120], 3 * u * v * v).addScaledVector(e['021'], 3 * v * v * w).addScaledVector(e['012'], 3 * v * w * w).addScaledVector(e[102], 3 * u * w * w).addScaledVector(e[201], 3 * u * u * w).addScaledVector(heart, 6 * u * v * w);
      const bones = new Map(); k.forEach((x, j) => { for (let c = 0; c < 4; c++) { const y = W.getComponent(i[j], c) * x; if (y > 0) { const b = B.getComponent(i[j], c); bones.set(b, (bones.get(b) || 0) + y); } } });
      const most = [...bones].map(([b, y]) => [b, Math.round(y * 4096)]).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 4), all = most.reduce((a, b) => a + b[1], 0); while (most.length < 4) most.push([0, 0]);
      D.p.push(...q); D.n.push(...V(mix(N, 'getX'), mix(N, 'getY'), mix(N, 'getZ')).normalize()); D.u.push(mix(U, 'getX'), mix(U, 'getY')); D.b.push(...most.map(q => q[0])); D.w.push(...most.map(q => q[1] / all));
    }
    const row = r => first + r * (parts + 1) - r * (r - 1) / 2;
    for (let r = 0; r < parts; r++) for (let s = 0; s < parts - r; s++) { list.push(row(r) + s, row(r + 1) + s, row(r) + s + 1); if (s < parts - r - 1) list.push(row(r + 1) + s, row(r + 1) + s + 1, row(r) + s + 1); }
  }
  const o = new THREE.BufferGeometry(), put = (name, a, k) => o.setAttribute(name, new THREE.Float32BufferAttribute(a, k));
  put('position', D.p, 3); put('normal', D.n, 3); put('uv', D.u, 2); put('skinWeight', D.w, 4); o.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(D.b, 4)); o.setIndex(list); return o;
}
