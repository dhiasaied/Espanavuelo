import './craft.js';
import * as THREE from 'three';
import { L } from '../../light/chunks.js';
import { FOCUS, FRONT } from './front.js';

/** Metres from the focus within which things keep their own colour; beyond it they are plain clay in the same light. Endless in every other film. */
export const COLOURED = { value: 1e9 };
Object.assign(L, { uFocus: FOCUS, uColoured: COLOURED });

const C = THREE.ShaderChunk;
const after = (chunk, code) => { C[chunk] += `\n#ifdef LIGHT_PARS\n${code}\n#endif\n`; };

C.fog_pars_fragment = C.fog_pars_fragment.replace('#define LIGHT_PARS', `#define LIGHT_PARS\n${FRONT}\nuniform highp float uColoured;\nfloat clay = 0.;`);
const AMOUNT = 'if (uColoured < 1e6) clay = smoothstep(0., .02 * uColoured + .05, frontAt(cameraPosition - vViewPosition * mat3(viewMatrix)) - uColoured);';
after('lights_physical_fragment', `${AMOUNT}
  material.diffuseColor = mix(material.diffuseColor, vec3(.31), clay); material.diffuseContribution = mix(material.diffuseContribution, vec3(.31), clay); material.metalness *= 1. - clay; roughnessFactor = mix(roughnessFactor, 1., clay); material.roughness = mix(material.roughness, 1., clay);
  material.specularColor = mix(material.specularColor, vec3(.03), clay); material.specularColorBlended = mix(material.specularColorBlended, vec3(.03), clay);
  #ifdef USE_CLEARCOAT
  material.clearcoat *= 1. - clay;
  #endif`);
after('lights_lambert_fragment', `${AMOUNT}\n  material.diffuseColor = mix(material.diffuseColor, vec3(.31), clay);`);
after('lights_fragment_end', 'totalEmissiveRadiance *= 1. - clay;');
