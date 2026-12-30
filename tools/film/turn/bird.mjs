import fs from 'node:fs'; import path from 'node:path';
globalThis.self = globalThis; const THREE = await import('three'), { Model, STAND } = await import('../../../src/pigeon/model.js');
import { FPS, LEN, SCENE, choreography, keys, stances, view } from './story.mjs';
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const scene = new THREE.Scene(), m = new Model(scene), V = (...a) => new THREE.Vector3(...a), TIP = V(0, .1105 - .108, -.171 + .114); m.show(true); m.watch = [0, 0]; m.skin.scale.set(.90, .95, 1); { const a = m.skin.geometry.attributes, S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; for (let i = 0; i < a.aI.count; i++) { const z = a.position.getZ(i); a.aI.setX(i, Math.max(a.aI.getX(i), .55 * S(-.045, -.075, z) * (1 - S(-.112, -.122, z)))); } }
/** The bird on its feet at x, y, z: lean of the body, bend and turn of neck and head. The feet stay where they are. */
function stand(q) {
  m.root.scale.setScalar(SCENE.size); m.pose(10, { mode: 'ground', pos: V(q.x, q.y + STAND * SCENE.size, q.z), pitch: 0, yaw: q.yaw * Math.PI / 180, roll: 0 }, { beat: 0, flap: 0, v: 3, fold: 0, brake: 0, fan: 0, x: 0, paces: 0, walk: 0, peck: 0 }, 0); const [N, H] = [m.bones[1], m.bones[2]];
  const hip = V(0, -.0, .012), a = -q.bow, b = m.body; b.rotation.set(a, 0, 0); b.position.set(0, hip.y - (hip.y * Math.cos(a) - hip.z * Math.sin(a)), hip.z - (hip.y * Math.sin(a) + hip.z * Math.cos(a))); for (const L of m.legs) { L.hip.rotation.x = -a; }
  N.rotation.set(-q.neck, q.side * .45, 0, 'YXZ'); N.position.set(0, .046 + (q.reach || 0) * .004, -.076 - (q.reach || 0) * .012); H.rotation.set(q.nod, q.side * .55, q.tip || 0, 'YXZ'); m.root.updateMatrixWorld(true); return TIP.clone().applyMatrix4(H.matrixWorld);
}
/** The pose near q in which the tip of the beak stands on K: found, not guessed. */
function aim(q, K) {
  const s = { ...q }, f = p => stand(p).distanceTo(K) + .004 * ((p.bow - q.bow) ** 2 + (p.neck - q.neck) ** 2 + (p.nod - q.nod) ** 2); let best = f(s), step = .2;
  while (step > 1e-4) { let won = false; for (const k of ['bow', 'neck', 'nod', 'side', 'reach']) for (const d of [step, -step]) { const p = { ...s, [k]: s[k] + d }, e = f(p); if (e < best) { best = e; Object.assign(s, p); won = true; } } if (!won) step /= 2; } return s;
}
const bird = choreography(stances.map((q, i) => {
  const key = V(...SCENE.keys[i]), strike = aim(q, key), error = stand(strike).distanceTo(key);
  if (error > .0001) throw new Error(`Missed ${'PLAY'[i]} by ${error * 1000} mm`);
  return strike;
}));
const tone = { 'pigeon-body': 0, 'pigeon-feather': 1, 'pigeon-hard': 2 };
/** Every triangle of the bird in the world: place, colour, kind, sheen, place on the feather. */
function bake() {
  const P = [], C = [], I = [], U = [], v = V(), M = new THREE.Matrix4(), c = new THREE.Color(); let base = 0;
  m.root.traverse(o => { if (!o.isMesh || !o.visible || o === m.own || o === m.arm || o === m.F.small || o === m.F.covert || o === m.F.secondary) return; const g = o.geometry, p = g.attributes.position, k = g.attributes.color, uv = g.attributes.uv, ix = g.index?.array, kind = tone[o.material.name] ?? 2, n = o.isInstancedMesh ? o.count : 1; for (let i = 0; i < n; i++) { if (o.isInstancedMesh) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); if (o.instanceColor) o.getColorAt(i, c); else c.setScalar(1); } else { M.copy(o.matrixWorld); c.setScalar(1); } for (let j = 0; j < p.count; j++) { if (o.isSkinnedMesh) { v.fromBufferAttribute(p, j); o.applyBoneTransform(j, v); } else v.fromBufferAttribute(p, j); v.applyMatrix4(M); P.push(v.x, v.y, v.z); C.push(k ? k.getX(j) * c.r : 1, k ? k.getY(j) * c.g : 1, k ? k.getZ(j) * c.b : 1); U.push(uv ? uv.getX(j) : 0, uv ? uv.getY(j) : 0, kind, g.attributes.aI ? g.attributes.aI.getX(j) : 0); } if (ix) for (const q of ix) I.push(base + q); else for (let j = 0; j < p.count; j++) I.push(base + j); base += p.count; } });
  return Buffer.concat([Buffer.from(new Uint32Array([base, I.length / 3]).buffer), ...[P, C, U].map(a => Buffer.from(new Float32Array(a).buffer)), Buffer.from(new Uint32Array(I).buffer)]);
}
const seen = new Map(), frames = [];
for (let f = 0; f < Math.round(LEN * FPS); f++) {
  const t = f / FPS, q = bird(t), v = view(t), k = keys(t).map(a => a.map(x => +x.toFixed(2)));
  const id = JSON.stringify([v, Object.values(q).map(x => +x.toFixed(4)), k]);
  if (!seen.has(id)) {
    const n = seen.size, tip = stand(q);
    if (v && tip.y < .016 && !k.some(([down, light], i) => light && down && tip.distanceTo(V(...SCENE.keys[i])) < .005)) {
      throw new Error(`Beak touched the keyboard between notes at frame ${f}`);
    }
    seen.set(id, n);
    fs.writeFileSync(path.join(out, n + '.bin'), bake());
  }
  frames.push([seen.get(id), v, k]);
}
fs.writeFileSync(path.join(out, 'bird.json'), JSON.stringify({ frames, poses: seen.size })); console.log(seen.size, 'poses for', frames.length, 'frames');
