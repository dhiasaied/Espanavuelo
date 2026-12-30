import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { house } from './house.mjs';
import { NAMES } from '../../src/norrsken/finishes.js';
import { HouseFloors } from '../../src/norrsken/walk.js';
import { LEVELS, LIFTS, toWorld } from '../../src/norrsken/plan.js';

/** Faces of the house are drawn from one side only. This looks round from every place one can walk to and tells where an eye meets the back of a wall first, and so sees through it. The windows of the upper floors towards the courts are meant to be seen from the court alone and do not count. */
const MOST = 0.0015,
  LOOKS = 160,
  STEP = 0.6;
const storeys = house(),
  floors = new HouseFloors(storeys, 0),
  corners = [],
  from = [];
for (const l of storeys) {
  const B = l.solid;
  for (let i = 0; i < B.i.length; i += 3) {
    for (let k = 0; k < 3; k++) corners.push(...B.p.slice(B.i[i + k] * 3, B.i[i + k] * 3 + 3));
    from.push({ id: l.id, finish: NAMES[B.f[B.i[i]]], out: new THREE.Vector3(...B.n.slice(B.i[i] * 3, B.i[i] * 3 + 3)) });
  }
}
const shape = new THREE.BufferGeometry();
shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(corners), 3));
const tree = new MeshBVH(shape, { indirect: true }),
  ray = new THREE.Ray();
let seed = 9,
  looks = 0,
  through = 0;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  places = new Map();
for (const l of LEVELS) {
  if (l.hidden) continue;
  const free = (x, z) => {
      const [X, Z] = toWorld(x + 0.013, z + 0.017);
      return floors.height(X, Z, l.y) === l.y && !floors.resolve({ x: X, z: Z }, 0.2, l.y);
    },
    seen = new Set(),
    queue = (l.id === 0 ? [[31.2, 13.2], [22, 13.2], [48.6, 14]] : [[LIFTS[1].x, 13.2]]).map(p => p.map(v => Math.round(v / STEP)));
  while (queue.length) {
    const [i, j] = queue.pop(),
      key = `${i},${j}`;
    if (seen.has(key) || !free(i * STEP, j * STEP)) continue;
    seen.add(key);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if ([1, 2, 3].every(k => free((i + (a * k) / 3) * STEP, (j + (b * k) / 3) * STEP))) queue.push([i + a, j + b]);
    for (let r = 0; r < LOOKS; r++) {
      const up = rnd() * 2 - 1,
        a = rnd() * Math.PI * 2,
        s = Math.sqrt(1 - up * up);
      ray.origin.set(i * STEP, l.y + 1.62, j * STEP);
      ray.direction.set(Math.cos(a) * s, up, Math.sin(a) * s);
      looks++;
      const hit = tree.raycastFirst(ray, THREE.DoubleSide),
        face = hit && from[hit.faceIndex];
      if (!hit || face.id === 9 || /signs|neon/.test(face.finish) || ray.direction.dot(face.out) < 0.02) continue;
      const front = tree.raycastFirst(ray, THREE.FrontSide);
      if (front && front.distance < hit.distance + 0.35) continue;
      through++;
      const where = `from floor ${l.id}: ${face.finish} of ${face.id} near ${Math.round(hit.point.x)}, ${Math.round(hit.point.z)}`;
      places.set(where, (places.get(where) || 0) + 1);
    }
  }
}
for (const [where, n] of [...places].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(`${n} looks ${where}`);
console.log(`${looks} looks, ${through} through the back of a wall (${((through / looks) * 100).toFixed(2)} %)`);
process.exitCode = through / looks > MOST ? 1 : 0;
