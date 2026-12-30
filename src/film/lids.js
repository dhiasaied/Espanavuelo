import * as THREE from 'three';

const CODE = {
  'uniform float uFar, uBare, uStrand;': 'uniform float uFar, uBare, uStrand; uniform vec2 uShut; float gLid = 0.;',
  'gRel = texture2D(tPores, vMapUv);': `{ vec2 at = vec2(abs(vCanon.x), vCanon.y) * 100.; float edge = 3.84 - .20 * pow((at.x - 3.15) / 1.1, 2.), shut = smoothstep(.25, .75, vCanon.x < 0. ? uShut.x : uShut.y);
    gLid = shut * smoothstep(edge, edge + .05, at.y) * smoothstep(4.42, 4.12, at.y) * smoothstep(1.85, 2.15, at.x) * smoothstep(4.65, 4.35, at.x) * step(vCanon.z, -.05); diffuseColor.rgb = mix(diffuseColor.rgb, uThrough * vec3(.93, .84, .80), gLid * .92); } gRel = texture2D(tPores, vMapUv);`,
  'vec2 big = vec2(pn.x, -pn.y) / max(pn.z, .3), fine = (gRel.xy - .50196)': 'vec2 big = vec2(pn.x, -pn.y) / max(pn.z, .3) * (1. - gLid), fine = (1. - gLid) * (gRel.xy - .50196)',
};

/** Closed eyes for a close view. The upper lid is 2 mm of the photograph and is drawn out to 8 mm when it shuts, which shows as stripes; as it closes it takes the skin colour of the person. h: a head of src/people/head/mesh.js that is ready. */
export function lids(h) {
  const { material } = h.parts.skin, compile = material.onBeforeCompile, key = material.customProgramCacheKey(), shut = { value: new THREE.Vector2() };
  material.onBeforeCompile = shader => {
    compile(shader); shader.uniforms.uShut = shut;
    for (const [was, now] of Object.entries(CODE)) { if (!shader.fragmentShader.includes(was)) throw new Error('film: the skin of src/people/head/skin.js has changed, lids.js no longer finds: ' + was); shader.fragmentShader = shader.fragmentShader.replace(was, () => now); }
  };
  material.customProgramCacheKey = () => key + '-lids'; material.needsUpdate = true;
  h.after(() => shut.value.set(h.weightsNow?.eyeBlinkLeft ?? 0, h.weightsNow?.eyeBlinkRight ?? 0));
}
