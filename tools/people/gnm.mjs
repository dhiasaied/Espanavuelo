import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { BufferAttribute, BufferGeometry, Vector3, MathUtils } from 'three';
import { MeshBVH } from 'three-mesh-bvh';

const baker = fileURLToPath(new URL('./gnm.py', import.meta.url));
const vertices = 37105;

function surface(request) {
  const data = execFileSync(process.env.GNM_PYTHON || 'python3', [baker], {
    input: JSON.stringify(request), maxBuffer: 2 ** 22
  });
  const positions = new Float32Array(data.buffer, data.byteOffset, vertices * 3);
  const start = positions.byteLength;
  const triangles = new Uint32Array(data.buffer, data.byteOffset + start, (data.length - start) / 4);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setIndex(new BufferAttribute(triangles, 1));
  return new MeshBVH(geometry);
}

/** Retarget GNM's skin to the UV and animation mesh in place. Positions and limits are in metres.
 * Smooth the displacement, not the skin, so seams and small features keep their shape. */
export function wrapSkin(points, indices, request, limit, smoothing = 3) {
  const source = surface(request), geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(points, 3));
  geometry.setIndex(new BufferAttribute(Uint32Array.from(indices), 1));
  geometry.computeVertexNormals();
  const normal = geometry.getAttribute('normal'), pos = new Vector3(), n = new Vector3();
  const hit = { point: new Vector3() }, offset = new Float32Array(points.length);
  const count = new Uint32Array(points.length / 3);
  for (const i of indices) count[i]++;
  for (let i = 0; i < count.length; i++) {
    if (!count[i]) continue;
    pos.fromArray(points, i * 3);
    n.fromBufferAttribute(normal, i);
    const max = limit(pos, n);
    if (!max || !source.closestPointToPoint(pos, hit, 0, max * 5)) continue;
    const delta = hit.point.sub(pos);
    const d = n.dot(delta);
    const confidence = 1 - MathUtils.smoothstep(hit.distance, max * 1.5, max * 5);
    n.multiplyScalar(MathUtils.clamp(d, -max, max) * confidence).toArray(offset, i * 3);
  }
  const sum = new Float32Array(points.length);
  for (let pass = 0; pass < smoothing; pass++) {
    sum.fill(0);
    for (let i = 0; i < indices.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const a = indices[i + k] * 3, b = indices[i + (k + 1) % 3] * 3;
        for (let j = 0; j < 3; j++) {
          sum[a + j] += offset[b + j];
          sum[b + j] += offset[a + j];
        }
      }
    }
    for (let i = 0; i < count.length; i++) if (count[i]) {
      for (let j = i * 3; j < i * 3 + 3; j++) offset[j] = .45 * offset[j] + .55 * sum[j] / (2 * count[i]);
    }
  }
  for (let i = 0; i < points.length; i++) points[i] += offset[i];
  geometry.computeVertexNormals();
  return normal.array;
}

/** Both ends of each chain must be in the character's rest pose. */
export function bodyRig(at) {
  const rig = {};
  function chain(names, bones) {
    names.forEach((name, i) => { rig[name] = [at(bones[i]), names[i + 1]]; });
  }
  chain(['hips', 'spine_1', 'spine_2', 'spine_3', 'neck', 'head'], ['pelvis', 'spine1', 'spine2', 'chest', 'neck', 'head']);
  for (const [prefix, s] of [['left_', 'L'], ['right_', 'R']]) {
    chain(['shoulder', 'arm', 'elbow', 'hand'].map(k => prefix + k), ['clav', 'arm', 'fore', 'hand'].map(k => k + s));
    chain(['leg', 'knee', 'foot', 'toe_base'].map(k => prefix + k), ['thigh', 'shin', 'foot', 'toe'].map(k => k + s));
  }
  return rig;
}

/** Hold the lash and lip contact lines, scalp, neck seam and hair roots in the animation rig. */
export function faceLimit(face) {
  const { eye, mouth, span, top, chin } = face;
  const { smoothstep } = MathUtils;
  return ({ x, y, z }) => {
    const front = smoothstep(eye[2] - z, -.035, .006);
    const lid = Math.hypot(Math.abs(x - eye[0]) - span / 2, (y - eye[1]) * 2);
    const lip = Math.hypot(x - eye[0], (y - mouth) * 3);
    return .0045 * front * smoothstep(lid, .013, .023) * smoothstep(lip, .024, .044)
      * smoothstep(y, chin - .005, chin + .018) * (1 - smoothstep(y, eye[1] + .04, top - .015));
  };
}
