import * as THREE from 'three';
import { HOUSE } from '../norrsken/skin.js';
import { DEEP, level } from '../norrsken/plan.js';

const ROOM = /* glsl */ `
uniform sampler2D hAir; uniform bool hFourthRoot; uniform vec4 hGrid[2], hHigh; uniform vec2 hGain; uniform float hMost, hLamp, hShadeOn, hShine; uniform vec3 hDay, hSky; uniform highp sampler2D hShade; uniform mat4 hShadeAt;
vec3 hCell(vec2 g, float k, float side, float lamps) { vec2 n = hGrid[1].xy, q = clamp(g, vec2(0.), n - 1.) + .5; float rows = n.y * hGrid[1].z; vec3 c = textureLod(hAir, vec2((side * n.x + q.x) / (n.x * 6.), (lamps * rows + k * n.y + q.y) / (rows * 2.)), 0.).rgb; c *= c; return (hFourthRoot ? c * c : c) * hMost; }
vec3 hRoom(vec3 p, vec3 n) {
  vec2 g = (p.xz - hGrid[0].xy) / hGrid[0].zw; float k = p.y < hHigh.y ? clamp((p.y - hHigh.x) / (hHigh.y - hHigh.x), 0., 1.) : p.y < hHigh.z ? 1. + (p.y - hHigh.y) / (hHigh.z - hHigh.y) : 2. + clamp((p.y - hHigh.z) / (hHigh.w - hHigh.z), 0., 1.), k0 = min(floor(k), 2.), f = k - k0;
  vec3 w = n * n, s = vec3(n.x > 0. ? 0. : 1., n.y > 0. ? 2. : 3., n.z > 0. ? 4. : 5.), day = vec3(0.), lamp = vec3(0.);
  for (int i = 0; i < 3; i++) { day += w[i] * mix(hCell(g, k0, s[i], 0.), hCell(g, k0 + 1., s[i], 0.), f); lamp += w[i] * mix(hCell(g, k0, s[i], 1.), hCell(g, k0 + 1., s[i], 1.), f); }
  vec3 inside = day * hDay * hGain.x + lamp * hLamp * hGain.y, outside = hSky * (.62 + .38 * n.y); return mix(inside, outside, smoothstep(${(DEEP - 0.2).toFixed(1)}, ${(DEEP + 1.3).toFixed(1)}, p.z)); }
float hSun(vec3 p, vec3 n) { if (hShadeOn < .5) return 0.; vec3 q = (hShadeAt * vec4(p + n * .05, 1.)).xyz; vec2 e = abs(q.xy - .5); if (max(e.x, e.y) > .497) return 0.; vec2 m = vec2(textureSize(hShade, 0)), c = q.xy * m - .5, f = fract(c); ivec2 b = ivec2(floor(c)); float s = 0., z = q.z - .0009; for (int y = -1; y < 3; y++) for (int x = -1; x < 3; x++) { vec2 k = vec2(x < 0 ? 1. - f.x : x > 1 ? f.x : 1., y < 0 ? 1. - f.y : y > 1 ? f.y : 1.); s += k.x * k.y * step(z, texelFetch(hShade, b + ivec2(x, y), 0).r); } return s / 9.; }`;

const MAPS = /* glsl */ `
#if defined( RE_IndirectDiffuse )
  irradiance = hRoom(lW, lN) * PI;
#endif
#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( RE_IndirectSpecular )
  radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * hShine;
  #ifdef USE_CLEARCOAT
    clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness ) * hShine;
  #endif
#endif`;

/** The sun of the house stands behind its walls, whatever a material makes of its own shadow. */
const walled = s => {
  const a = s.indexOf('? sunShade('),
    b = s.indexOf(': 1.0', a);
  if (a < 0 || b < 0) throw new Error('film house: the sun of src/light/chunks.js has changed');
  return `${s.slice(0, a)}? hSun( lW, lN ) * ${s.slice(a + 2, b)}: hSun( lW, lN )${s.slice(b + 5)}`;
};
const swap = (s, a, b) => {
  if (!s.includes(a)) throw new Error('film house: a material without ' + a);
  return s.replace(a, () => b);
};

const SOURCE = new WeakMap();
/** The light of one storey as uniforms for materials of three.js: the light in the air of its bake, daylight, lamps, sun and sky of the hour. `at(id)` moves it to another storey. */
export class RoomLight {
  constructor(house, id, sky) {
    this.house = house;
    const v = value => ({ value });
    this.u = { hAir: v(null), hFourthRoot: v(false), hGrid: v([new THREE.Vector4(), new THREE.Vector4()]), hHigh: v(new THREE.Vector4()), hGain: v(new THREE.Vector2()), hMost: v(house.head.most), hLamp: HOUSE.uLamp, hDay: HOUSE.uDay, hShade: v(house.shade), hShadeAt: HOUSE.uShade, hShadeOn: HOUSE.uShadeOn, hShine: v(1), hSky: sky };
    this.at(id);
  }
  at(id) {
    if (this.id === id) return this;
    this.id = id;
    const { info, skin } = this.house.levels.get(id),
      A = info.air;
    this.u.hAir.value = skin.solid.uniforms.tAir.value;
    this.u.hFourthRoot.value = Boolean(info.tops);
    this.u.hGrid.value[0].set(A.x0, A.z0, A.dx, A.dz);
    this.u.hGrid.value[1].set(A.nx, A.nz, A.ys.length, 0);
    this.u.hHigh.value.set(...A.ys);
    this.u.hGain.value.set(...level(id).light);
    return this;
  }
  /** A copy of a material of three.js that stands in this light; anything else comes back as it is. */
  lit(from) {
    if (!from.isMeshStandardMaterial) return from;
    const m = SOURCE.get(from) ?? from,
      q = m.clone(),
      was = m.onBeforeCompile,
      key = m.customProgramCacheKey;
    for (const k of ['uniforms', 'landKind']) if (m[k] !== undefined) q[k] = m[k];
    q.onBeforeCompile = (s, r) => {
      was.call(m, s, r);
      Object.assign(s.uniforms, this.u);
      const f = s.fragmentShader.replace('#include <lights_fragment_begin>', () => THREE.ShaderChunk.lights_fragment_begin);
      s.fragmentShader = swap(swap(walled(f), 'void main() {', `${ROOM}\nvoid main() {`), '#include <lights_fragment_maps>', MAPS);
    };
    q.customProgramCacheKey = () => key.call(m) + '-house';
    SOURCE.set(q, m);
    return q;
  }
  /** Puts everything under a root into this light; the answer brings back the materials it had. */
  dress(root) {
    const made = new Map(),
      had = [],
      of = m => {
        if (!made.has(m)) made.set(m, this.lit(m));
        return made.get(m);
      };
    root.traverse(o => {
      if (!o.material) return;
      had.push([o, o.material]);
      o.material = Array.isArray(o.material) ? o.material.map(of) : of(o.material);
    });
    return () => {
      for (const [o, m] of had) o.material = m;
      for (const [m, q] of made) if (q !== m) q.dispose();
    };
  }
}

/** What steel, glass and eyes mirror: the house itself, filmed once from a place in it. */
export function mirrorOf(renderer, scene, place, size = 256) {
  const pm = new THREE.PMREMGenerator(renderer),
    tone = renderer.toneMapping,
    target = renderer.getRenderTarget(),
    eye = HOUSE.uEye.value.clone();
  renderer.toneMapping = THREE.NoToneMapping;
  HOUSE.uEye.value.set(...place);
  try {
    return pm.fromScene(scene, 0, 0.05, 400, { size, position: new THREE.Vector3(...place) });
  } finally {
    HOUSE.uEye.value.copy(eye);
    renderer.setRenderTarget(target);
    renderer.toneMapping = tone;
    pm.dispose();
  }
}

/** The dark under shoes and cups: soft ovals on the floor, one drawing for all. */
export class Contact extends THREE.InstancedMesh {
  constructor(max = 96) {
    const m = new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 hQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nhQ = position.xz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 hQ;')
        .replace('#include <opaque_fragment>', 'float hD = max(0., 1. - length(hQ)); diffuseColor.a = vColor.r * hD * hD * (3. - 2. * hD); outgoingLight = vec3(0.);\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'house-contact';
    super(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), m, max);
    this.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.max = max;
    this.count = 0;
    this.frustumCulled = false;
    this.renderOrder = 1;
    this.m4 = new THREE.Matrix4();
    this.q = new THREE.Quaternion();
    this.up = new THREE.Vector3(0, 1, 0);
  }
  /** An oval round x, z on a floor at y: half as wide as a, half as long as b along the bearing yaw (radians), k as dark in its middle. */
  put(x, y, z, yaw, a, b, k) {
    if (this.count >= this.max || k < 0.02) return;
    this.setMatrixAt(this.count, this.m4.compose(new THREE.Vector3(x, y + 0.002, z), this.q.setFromAxisAngle(this.up, -yaw), new THREE.Vector3(a, 1, b)));
    this.instanceColor.setXYZ(this.count++, k, k, k);
  }
  done() {
    this.instanceMatrix.needsUpdate = this.instanceColor.needsUpdate = true;
  }
}

const CASTS = 5;
/** The shadows of people and things in the sun of the house. The game's picture of the sun holds the empty house; here it is laid down first and whoever moves is drawn into a copy of it at every moment, so floors, stairs and tables all take their shadow. They themselves read the picture without them: their own folds come from the finer shadow of three.js. */
export class Shadows {
  constructor(renderer, size = 4096) {
    this.r = renderer;
    const target = () => new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(size, size, THREE.FloatType) });
    this.empty = target();
    this.live = target();
    this.size = size;
    this.camera = new THREE.OrthographicCamera(-60, 60, 60, -60, 1, 260);
    this.camera.layers.set(CASTS);
  }
  /** Everything under a root throws a shadow; lamps must be told too, or their materials would be built twice. */
  add(root) {
    root.traverse(o => o.layers.enable(CASTS));
  }
  /** The sun stands where daylight.js puts it. */
  aim() {
    const c = this.camera;
    c.position.set(50, 5, 14).addScaledVector(HOUSE.uSun.value, 120);
    c.lookAt(50, 5, 14);
    c.updateMatrixWorld();
    this.r.initRenderTarget(this.live);
  }
  draw(scene) {
    if (HOUSE.uShadeOn.value < 0.5) return;
    const { r, size } = this,
      gl = r.getContext(),
      of = t => r.properties.get(t).__webglFramebuffer,
      was = r.getRenderTarget(),
      auto = r.autoClear,
      shadows = r.shadowMap.autoUpdate;
    r.setRenderTarget(this.live);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, of(this.empty));
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, of(this.live));
    gl.blitFramebuffer(0, 0, size, size, 0, 0, size, size, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    r.state.reset();
    r.setRenderTarget(this.live);
    r.autoClear = r.shadowMap.autoUpdate = false;
    try {
      r.render(scene, this.camera);
    } finally {
      r.autoClear = auto;
      r.shadowMap.autoUpdate = shadows;
      r.setRenderTarget(was);
    }
    HOUSE.tShade.value = this.live.depthTexture;
  }
}
