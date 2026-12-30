import * as THREE from 'three';
import { INDEX } from '../hero/rig.js';
import { drawn } from './house_things.js';
import { hash } from '../data.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Terry cloth: small loops, and two green stripes near each end. */
const terry = () => {
  const loops = drawn(256, 256, (g, w) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { const v = 70 + 150 * hash(i, 1); g.fillStyle = `rgba(${v},${v},${v},.55)`; g.beginPath(); g.arc(hash(i, 2) * w, hash(i, 3) * w, 1.1 + hash(i, 4), 0, 7); g.fill(); } }, false);
  loops.wrapS = loops.wrapT = THREE.RepeatWrapping;
  loops.repeat.set(3, 22);
  const map = drawn(64, 2048, (g, w, h) => { g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f7a56'; for (const y of [0.045, 0.062, 0.938, 0.955]) g.fillRect(0, y * h, w, 0.008 * h); });
  return new THREE.MeshStandardMaterial({ map, bumpMap: loops, bumpScale: 1.6, roughness: 0.96, side: THREE.DoubleSide });
};
/** A folded towel along a way: [[place, which way its upper side looks, half its width], ...]; both ends hang. */
function cloth(way) {
  const n = 72, m = 10, thick = 0.011, P = [], U = [], I = [],
    at = new THREE.CatmullRomCurve3(way.map(w => V(...w[0]))), out = new THREE.CatmullRomCurve3(way.map(w => V(...w[1]))), wide = new THREE.CatmullRomCurve3(way.map(w => V(w[2], 0, 0)));
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = at.getPoint(t), d = at.getTangent(t), o = out.getPoint(t).normalize(), s = d.clone().cross(o).normalize(), u = s.clone().cross(d).normalize(), w = wide.getPoint(t).x;
    for (let k = 0; k <= 2 * m + 1; k++) {
      const back = k > m, a = (back ? 2 * m + 1 - k : k) / m * 2 - 1, round = Math.sqrt(Math.max(0, 1 - a ** 6)), wave = 0.004 * Math.sin(a * 5 + t * 9) + 0.003 * Math.sin(t * 40 + a * 2);
      const q = p.clone().addScaledVector(s, a * w).addScaledVector(u, (back ? -1 : 1) * thick * round + wave - 0.02 * a * a);
      P.push(q.x, q.y, q.z);
      U.push((a + 1) / 2, t);
    }
  }
  const row = 2 * m + 2;
  for (let i = 0; i < n; i++) for (let k = 0; k < row; k++) { const a = i * row + k, b = i * row + (k + 1) % row; I.push(a, a + row, b, b, a + row, b + row); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
/** In metres from the ground between her feet, at rest: down the left of her chest, behind the neck over the hood, down the right. */
const WAY = [
  [[-0.125, 1.09, -0.155], [-0.25, 0, -1], 0.07],
  [[-0.12, 1.24, -0.178], [-0.25, 0.05, -1], 0.07],
  [[-0.112, 1.38, -0.17], [-0.35, 0.35, -1], 0.066],
  [[-0.108, 1.505, -0.075], [-0.6, 1, -0.5], 0.064],
  [[-0.088, 1.562, 0.035], [-0.6, 1, 0.25], 0.055],
  [[0, 1.555, 0.105], [0, 1, 0.8], 0.055],
  [[0.088, 1.562, 0.035], [0.6, 1, 0.25], 0.055],
  [[0.108, 1.505, -0.075], [0.6, 1, -0.5], 0.064],
  [[0.112, 1.38, -0.17], [0.35, 0.35, -1], 0.066],
  [[0.12, 1.22, -0.178], [0.25, 0.05, -1], 0.07],
  [[0.13, 1.0, -0.15], [0.25, 0, -1], 0.07],
];
export const swum = (name = 'nerina') => async ({ named, room }) => {
  const h = named.get(name).h,
    chest = h.body.bones[INDEX.chest],
    towel = new THREE.Mesh(cloth(WAY), room.lit(terry())),
    back = [];
  towel.castShadow = towel.receiveShadow = true;
  towel.geometry.applyMatrix4(h.skel.boneInverses[INDEX.chest]);
  chest.add(towel);
  h.root.traverse(o => { const m = o.material; if (!m?.color || !/hair/i.test(`${o.name} ${m.name}`)) return; const c = m.color.clone(), r = m.roughness; m.color.multiplyScalar(0.62); m.roughness = 0.34; back.push(() => { m.color.copy(c); m.roughness = r; }); });
  return { hair: back.length, free() { towel.removeFromParent(); towel.geometry.dispose(); for (const f of back) f(); } };
};
