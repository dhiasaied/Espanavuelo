import { BONES, FINGERS, INDEX, handPt } from '../../src/hero/rig.js';
import { bodyRig, wrapSkin } from '../people/gnm.mjs';

const metres = (v, i) => v * (i % 3 === 1 ? .01 : -.01);
const aliases = { pelvis: 'hips', spine1: 'spine', spine2: 'chest', chest: 'chest' };
const at = name => BONES[INDEX[aliases[name] || name]][2].map(metres);
const rig = bodyRig(name => name === 'spine2' ? at('spine').map((x, i) => (x + at('chest')[i]) / 2) : at(name));

for (const [finger, chain] of Object.entries(FINGERS)) {
  const key = `left_hand_${finger === 'little' ? 'pinky' : finger}_`;
  chain.forEach((q, i) => {
    rig[key + (i + 1)] = [handPt(...q).map(metres), i < 3 ? key + (i + 2) : null];
  });
}
rig.left_hand[1] = 'left_hand_middle_1';

/** Fit the exposed half of a garment before mirroring. Keep the hand close enough to wrap the bars. */
export function fitSkin(mesh) {
  const points = mesh.P.map(metres);
  const normals = wrapSkin(points, mesh.ix, { rig }, p => Math.abs(p.x) > .4 ? .0025 : .005);
  for (let i = 0; i < points.length; i++) {
    mesh.P[i] = points[i] * (i % 3 === 1 ? 100 : -100);
    if (i % 3 !== 1) normals[i] *= -1;
  }
  return normals;
}
