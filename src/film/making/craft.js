import * as THREE from 'three';
import { L } from '../../light/chunks.js';

/** The parts of the light that this film switches on one after another: 1 is the game as it is, 0 is without. water: all that water mirrors but the sky. glow: sunlight that comes through leaves (leaves.js). even: the same light on every face, which stands in for a part that has not come yet. */
const WHOLE = { sun: 1, sky: 1, bounce: 1, mirrors: 1, haze: 1, rays: 1, water: 1, glow: 1, even: 0 };
export const GLOW = { value: 1 };
const first = { value: new THREE.Vector4(1, 1, 1, 1) }, second = { value: new THREE.Vector4(1, 0, 1, 1) }, stir = { value: 0 };

const C = THREE.ShaderChunk;
/** Changes a text block of the lit shaders for this film. Fails when the game's own block has changed, for then the switch would do nothing. */
const swap = (block, from, to) => { if (!C[block].includes(from)) throw new Error(`film: ${block} has changed, src/film/making/craft.js no longer fits`); C[block] = C[block].replaceAll(from, to); };
Object.assign(L, { uCraft: first, uCraftB: second, uStir: stir });
swap('fog_pars_fragment', '#define LIGHT_PARS', '#define LIGHT_PARS\nuniform vec4 uCraft, uCraftB; uniform float uStir;');
swap('fog_pars_fragment', '#define lDot (gl_FragCoord.xy + lTick)', '#define lDot (gl_FragCoord.xy + lTick + uStir)');
swap('lights_fragment_maps', 'irradiance = irradiance * mix(.3, 1., lV) + getIBLIrradiance(geometryNormal) * lV + ', 'irradiance = (irradiance * mix(.3, 1., lV) + getIBLIrradiance(geometryNormal) * lV) * uCraft.y + uCraftB.y * vec3(.97, 1., 1.05) + uCraft.z * (');
swap('lights_fragment_maps', '* (1. - .45 * max(lN.y, 0.));', '* (1. - .45 * max(lN.y, 0.)));');
C.lights_fragment_end += `
#ifdef LIGHT_PARS
reflectedLight.directDiffuse *= uCraft.x; reflectedLight.directSpecular *= uCraft.x * uCraft.w; reflectedLight.indirectSpecular *= uCraft.w;
#ifdef USE_CLEARCOAT
clearcoatSpecularDirect *= uCraft.x * uCraft.w; clearcoatSpecularIndirect *= uCraft.w;
#endif
#endif`;
swap('fog_fragment', 'float hm = hazeDepth(hv, cameraPosition.y, 1., max(lAir.x, 1.))', 'float hm = uCraftB.x * hazeDepth(hv, cameraPosition.y, 1., max(lAir.x, 1.))');

/** Sets some of the parts; those that are not named become whole. */
export function craft(parts = {}) { const q = { ...WHOLE, ...parts }; first.value.set(q.sun, q.sky, q.bounce, q.mirrors); second.value.set(q.haze, q.even, q.rays, q.water); GLOW.value = q.glow; }
/** The number of the sliver of time that is drawn next. The scatter in soft shadows, corner shade, mirrors and sunbeams is another one in each, so that it evens out in their sum. */
export function scatter(finish, sliver) { finish.sliver = sliver % 32; stir.value = 5.588238 * finish.sliver; }
/** The finishing pass takes part: corner shade belongs to the light of the sky, contact shadows to the sun, reflections found in the picture to the mirrors. */
export function finishing(finish) {
  const m = finish.mJoin; if (m.fragmentShader.includes('uCraft')) return;
  const put = (from, to) => { if (!m.fragmentShader.includes(from)) throw new Error('film: the finishing pass has changed, src/film/making/craft.js no longer fits'); m.fragmentShader = m.fragmentShader.replace(from, to); };
  Object.assign(m.uniforms, { uCraft: first, uCraftB: second }); put('uniform float kept;', 'uniform float kept; uniform vec4 uCraft, uCraftB;');
  put('float open = pow(s.x, 2.1 + night * .7)', 's.y = mix(1., s.y, uCraft.x); float open = mix(1., pow(s.x, 2.1 + night * .7), uCraft.y)');
  put('clamp(max(f.a, soaked), 0., .92)', 'uCraft.w * uCraftB.w * clamp(max(f.a, soaked), 0., .92)');
  put('if (air > .5) c = c * hung.a + hung.rgb;', 'if (air > .5) c = mix(c, c * hung.a + hung.rgb, uCraftB.z);'); m.needsUpdate = true;
}
