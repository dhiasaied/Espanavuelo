import { GLOW } from './craft.js';

const GLOWS = '* back * thin * 1.05', FIRST = 'float gWild = 0.;', FADES = 'a = t.a * smoothstep(.12, .5, edge);', RELIEF = 'gTilt = vec3(dFdx(t.a), dFdy(t.a), 1.);';
/** For a shot that looks into a crown. Gives all leaves a switch for the sunlight that comes through them: `back` in LIGHT of src/green/mat.js, for a leaf whose far side the sun shines on. Sprays seen edge-on fade out by a scatter that is another one in each sliver of time (scatter in craft.js); the game leaves that to its memory of earlier pictures, which the film does not have. The relief of the bark is measured for every dot by itself: worked out for four dots together, as in the game, it shows as dotted seams at this size. */
export function glowing({ scene }) {
  const all = new Set(); scene.traverse(o => { for (const m of [].concat(o.material || [])) if (/^green/.test(m.name) && !m.userData.glow) all.add(m); });
  for (const m of all) {
    const build = m.onBeforeCompile, key = m.customProgramCacheKey; m.userData.glow = true; m.needsUpdate = true;
    m.onBeforeCompile = function (s, r) {
      build.call(this, s, r); const near = m.name === 'green', f = s.fragmentShader; if (!f.includes(GLOWS) || !f.includes(FIRST) || near && !(f.includes(FADES) && f.includes(RELIEF))) throw new Error('film: the light of the leaves has changed, src/film/making/leaves.js no longer fits');
      s.uniforms.uGlow = GLOW; s.fragmentShader = f.replace(FIRST, 'uniform float uGlow; ' + FIRST).replace(GLOWS, GLOWS + ' * uGlow').replace(FADES, 'a = t.a; { vec2 dots = vMapUv * vec2(textureSize(map, 0)) * .05; float turned = .22 + .02 * sin(dots.x) * sin(dots.y); if (smoothstep(turned - .025, turned + .025, edge) < lGrain(lDot + 17.)) discard; }').replace(RELIEF, 'vec2 along = dFdx(vB) * .5, up = dFdy(vB) * .5; float layer = vKind - 1.; gTilt = vec3(texture(tBark, vec3(vB + along, layer)).a - texture(tBark, vec3(vB - along, layer)).a, texture(tBark, vec3(vB + up, layer)).a - texture(tBark, vec3(vB - up, layer)).a, 1.);');
    };
    m.customProgramCacheKey = function () { return key.call(this) + ' film glow'; };
  }
}
