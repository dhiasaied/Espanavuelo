import * as THREE from 'three';
import { track, ramp } from './track.js';
import { lies } from '../land.js';

const pitch = track([[0, 0], [.12, .17], [.27, .59], [.4, 1.12], [.48, 1.46], [.57, 1.38], [.73, 1.445], [1.2, 1.42]]);
const shin = track([[0, -.26], [.24, -.35], [.48, -.67], [.63, -.93], [.91, -.25], [1.17, -.32]]);

function legs(face, t) {
  const { M, skeleton, d: { b: { J } } } = face, bones = skeleton.boneMatrices;
  const transform = new THREE.Matrix4(), current = new THREE.Quaternion(), to = new THREE.Quaternion();
  const joint = new THREE.Vector3(), origin = new THREE.Vector3(), angles = new THREE.Euler();
  for (const [first, side] of [[14, -1], [18, 1]]) {
    const left = first === 14, catchStep = 1 - ramp(t, .14, .39);
    const knee = left ? shin(t - .025) : shin(t) * .48 - .74 * catchStep;
    const foot = -.94 + knee * .42 + .94 * catchStep;
    const bend = [.21 + (left ? .045 : -.035) * Math.sin(6 * t), knee, foot, foot];
    const blend = ramp(t, 0, left ? .40 : .18);
    for (let k = 0; k < 4; k++) {
      const i = first + k, off = i * 16;
      if (!k) transform.fromArray(bones, off);
      origin.fromArray(J[i]); joint.copy(origin).applyMatrix4(transform);
      current.setFromRotationMatrix(transform.fromArray(bones, off));
      to.setFromEuler(angles.set(bend[k], -side * (k < 2 ? .05 : .32), side * .14, 'YXZ'));
      transform.makeRotationFromQuaternion(current.slerp(to, blend));
      transform.setPosition(joint.sub(origin.applyMatrix4(transform)));
      transform.toArray(bones, off);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) M[i * 12 + r * 4 + c] = transform.elements[c * 4 + r];
    }
  }
  face.fresh = true;
}

function support(face) {
  const surfaces = face.children.filter(m => m.visible && m.isSkinnedMesh).map(mesh => {
    lies(mesh.material);
    const { attributes, index } = mesh.geometry;
    return { ...attributes, vertices: index ? [...new Set(index.array)] : Array.from({ length: attributes.position.count }, (_, i) => i) };
  });
  const height = new Float32Array(face.M.length / 3);
  return (cos, sin) => {
    for (let i = 0; i < height.length; i += 4) {
      for (let k = 0; k < 4; k++) height[i + k] = cos * face.M[i * 3 + 4 + k] + sin * face.M[i * 3 + 8 + k];
    }
    let lowest = Infinity;
    for (const { vertices, position, skinIndex, skinWeight } of surfaces) {
      for (const i of vertices) {
        const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
        let h = 0;
        for (let j = 0; j < 4; j++) {
          const w = skinWeight.getComponent(i, j);
          if (!w) continue;
          const b = skinIndex.getComponent(i, j) * 4;
          h += w * (height[b] * x + height[b + 1] * y + height[b + 2] * z + height[b + 3]);
        }
        lowest = Math.min(lowest, h);
      }
    }
    return lowest;
  };
}

export function stumble(face, floor) {
  face.s.feet = [{ on: 1 }, { on: 1 }];
  face.s.drop = .056;
  const lowest = support(face);
  return t => {
    const angle = pitch(t), c = Math.cos(angle), s = Math.sin(angle);
    face.rotation.order = 'YXZ'; face.rotation.x = -angle;
    if (t > 0) {
      legs(face, t);
      const pivot = .91 * s;
      face.position.x += Math.sin(face.rotation.y) * pivot;
      face.position.z += Math.cos(face.rotation.y) * pivot;
    }
    const flight = t > 0 ? .9 * (1 - c) - .18 * t - 4.905 * t * t : 0;
    face.position.y = floor + Math.max(flight, -lowest(c, s));
  };
}
