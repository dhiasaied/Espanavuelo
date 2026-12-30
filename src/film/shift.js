import * as THREE from 'three';

/** name: the thing as tools/norrsken/things.mjs calls it; from: about where it stands, [x, z]; to: where it goes. floor: its storey. */
export const shift = (name, from, to, floor = 0) => async ({ house }) => {
  const M = new THREE.Matrix4(),
    P = new THREE.Vector3(),
    back = [];
  let best = null;
  for (const m of house.levels.get(floor).group.children) {
    if (m.name !== name) continue;
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, M);
      P.setFromMatrixPosition(M);
      const far = Math.hypot(P.x - from[0], P.z - from[1]);
      if (far < (best?.far ?? 0.5)) best = { far, m, i, was: M.clone() };
    }
  }
  if (!best) throw new Error(`film: no ${name} near ${from}`);
  const { m, i, was } = best;
  m.setMatrixAt(i, was.clone().setPosition(to[0], was.elements[13], to[1]));
  m.instanceMatrix.needsUpdate = true;
  m.computeBoundingSphere();
  back.push(() => { m.setMatrixAt(i, was); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); });
  return { free: () => back.forEach(f => f()) };
};
