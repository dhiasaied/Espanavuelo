import * as THREE from 'three';
import { v } from '../../light/pass.js';

const SEEN = /float seen\(vec3 c[\s\S]*?(?=\n  float forward)/;
/** The sun in the air and the mist of src/light/shafts.js. In the film one picture of the sun holds every shadow (Town.shadow), so the walk along the view asks that one instead of the kept pictures; all the rest is the game's own. */
export function rays(L) {
  const { finish } = L, m = finish.mAir, sun = L.sky.sun.shadow; if (m.uniforms.tSun) return;
  if (!SEEN.test(m.fragmentShader) || !m.fragmentShader.includes('mist * lKeep[0].w')) throw new Error('film: src/light/shafts.js has changed, src/film/making/rays.js no longer fits');
  Object.assign(m.uniforms, { tSun: v(null), sunAt: v(new THREE.Matrix4()) });
  m.fragmentShader = m.fragmentShader.replace('mist * lKeep[0].w', 'mist').replace(SEEN, `uniform highp sampler2DShadow tSun; uniform highp mat4 sunAt;
  float lit(vec3 w, vec3 sway, float j) { highp vec4 q = sunAt * vec4(w, 1.); vec3 c = q.xyz / q.w; if (min(c.x, c.y) < 0. || max(c.x, c.y) > 1. || c.z > 1.) return 1.; return texture(tSun, vec3(c.xy, c.z - .00012)); }`);
  m.onBeforeRender = () => { m.uniforms.tSun.value = sun.map?.depthTexture ?? null; m.uniforms.sunAt.value.copy(sun.matrix); m.uniformsNeedUpdate = true; }; m.needsUpdate = true;
}
