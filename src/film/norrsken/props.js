import * as THREE from 'three';
import { houseFront } from '../../norrsken/front.js';
const BLEND = 'smoothstep(2200., 4000.';

/** Lane city. */
export const CITY = {
  /** The sea near by goes on to `near` metres from the lens and only then, up to `far`, turns into the plain sheet of the horizon. In the game that happens much closer, and from the air one sees where the cells of the city end. */
  openSea(L, near = 7000, far = 11000) {
    const m = L.scene.userData.horizon.mSea, build = m.onBeforeCompile, key = m.customProgramCacheKey, o = new THREE.Object3D();
    m.onBeforeCompile = function (s, r) { build.call(this, s, r); if (!s.fragmentShader.includes(BLEND)) throw new Error(`film: the sea of the horizon no longer blends with ${BLEND}; look at mSea in src/horizon.js`); s.fragmentShader = s.fragmentShader.replace(BLEND, `smoothstep(${near.toFixed(1)}, ${far.toFixed(1)}`); };
    m.customProgramCacheKey = () => `${key.call(m)} film ${near} ${far}`; m.needsUpdate = true;
    o.dispose = () => { m.onBeforeCompile = build; m.customProgramCacheKey = key; m.needsUpdate = true; }; return o;
  },
  /** Holds the wings of the revolving door of Norrsken House, seen from the street, at this angle in degrees: the one at which shot door takes over. */
  wings(L, angle) {
    const o = new THREE.Object3D(), { rotor } = houseFront(L.streets); o.userData.tick = () => { rotor.rotation.y = angle * Math.PI / 180; }; return o;
  },
};
