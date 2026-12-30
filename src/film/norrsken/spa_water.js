import * as THREE from 'three';
import { hash } from '../../data.js';
import { HOUSE } from '../../norrsken/skin.js';
import { NAMES } from '../../norrsken/finishes.js';

/** Height of the still water and of the floor under it, and the two oblongs of the pool: x0, z0, x1, z1. */
export const POOL = { water: -4.42, floor: -5.52, beds: [[43.6, 2.7, 53.4, 7.2], [48.7, 7.2, 53.4, 10.4]] };
const ONLY = 9,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const NOISE = /* glsl */ `
float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y); }
float ns(vec2 p) { vec2 i = floor(p), q = fract(p); q = q * q * (3. - 2. * q); return mix(mix(h1(i), h1(i + vec2(1., 0.)), q.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), q.x), q.y); }
float fb(vec2 p) { return ns(p) * .5 + ns(p * 2.03 + 7.1) * .28 + ns(p * 4.1 + 3.7) * .15 + ns(p * 8.3) * .07; }`;

const WATER = /* glsl */ `
precision highp float;
varying vec2 vU;
uniform sampler2D tRoom, tDeep, tMirror, tMirrorDeep; uniform samplerCube tAbove;
uniform mat4 uBack, uView, uMirrorBack, uMirrorView;
uniform vec3 uEye, uPlunge, uRise; uniform vec4 uBeds[2]; uniform vec2 uAspect, uWide; uniform float uTime, uWater, uFloor, uLens, uPlunged, uRisen, uAir;
${NOISE}
/** Light that small waves gather on whatever lies under them. */
float net(vec2 p, float t) {
  mat2 m = mat2(.80, .60, -.60, .80); vec2 q = p; float a = 1.;
  for (int i = 0; i < 3; i++) { float s = 1. + float(i) * .55, k = t * (.55 + .22 * float(i)); vec2 w = vec2(ns(q * 1.3 + k), ns(q * 1.3 + 9.4 - k)) - .5; q = m * q + 3.1; float r = abs(fb(q * s + w * 1.5 + vec2(k * .4, -k * .3)) - .48) * 2.; a = min(a, r * (1. + float(i) * .25)); }
  return pow(1. - clamp(a * 2.1, 0., 1.), 3.2);
}
float ring(vec2 p, vec3 from, float age, float high) { if (age <= 0.) return 0.; float r = length(p - from.xz), front = age * 1.15 + .05; return high * sin(r * 21. - age * 17.) * exp(-pow((r - front * .72) / (.16 + age * .42), 2.)) * exp(-age * 1.5) * smoothstep(0., .1, r); }
/** How high the water stands above its level. */
float swell(vec2 p) { float t = uTime; return (fb(p * 2.1 + vec2(t * .42, t * .23)) - .48) * .030 + (fb(p * 5.3 + vec2(-t * .5, t * .61)) - .48) * .009 + ring(p, uPlunge, uPlunged + .12, .035) * exp(-uPlunged * 2.) + ring(p, uRise, uRisen - .03, .026); }
vec3 slope(vec2 p, float far) { float e = .012 + far * .004; float h = swell(p), calm = smoothstep(.02, .6, far) / (1. + far * .10); return normalize(vec3((h - swell(p + vec2(e, 0.))) * calm, e, (h - swell(p + vec2(0., e))) * calm)); }
vec3 place(mat4 back, vec2 u, float z) { vec4 q = back * vec4(vec3(u, z) * 2. - 1., 1.); return q.xyz / q.w; }
bool wet(vec2 p) { for (int i = 0; i < 2; i++) { vec4 b = uBeds[i]; if (p.x > b.x && p.x < b.z && p.y > b.y && p.y < b.w) return true; } return false; }
vec2 seen(mat4 view, vec3 p) { vec4 q = view * vec4(p, 1.); return q.xy / q.w * .5 + .5; }

const vec3 DIMS = vec3(.165, .128, .092);
const vec3 HAZE = vec3(.094, .108, .126);
/** What is left of a colour behind so many metres of water. */
vec3 through(vec3 c, float l) { return c * exp(-DIMS * l) + HAZE * (1. - exp(-l * .34)); }
vec3 bathed(vec3 c, vec3 p, float strong) { float d = uWater - p.y; if (d < 0.) return c; float k = net(p.xz * 1.55 + p.y * vec2(.55, .35), uTime * .9), up = smoothstep(0., .18, d), lies = mix(.35, 1., smoothstep(.06, .02, p.y - uFloor)); return c * mix(1., mix(1., .74 + 1.6 * k, lies * strong), up); }
/** More of the room than the picture shows is there, for the water bends the look down. */
vec2 wide(vec2 u) { return clamp((u - .5) / uWide + .5, .002, .998); }
vec4 room(vec2 u) { u = wide(u); return vec4(texture2D(tRoom, u).rgb, texture2D(tDeep, u).r); }

/** Beams under the surface. */
float beams(vec3 from, vec3 d, float l) { float s = 0., n = 14., far = min(l, 5.), off = h1(gl_FragCoord.xy) ; for (float i = 0.; i < n; i++) { vec3 p = from + d * far * (i + off) / n; float down = uWater - p.y; s += pow(net(p.xz * 1.1 + p.y * vec2(.55, .35), uTime * .9), 1.4) * exp(-down * 1.1); } return s / n * far; }

/** The mirrored room at a place of the surface, and which place of it that is. */
vec3 mirror(vec3 s, vec3 n, vec3 d, out vec3 p) { if (abs(uEye.y - uWater) < .04) { vec2 v = seen(uView, s + reflect(d, n) * 4.); p = place(uBack, v, texture2D(tDeep, wide(v)).r); return texture2D(tRoom, wide(v)).rgb; } vec2 u = clamp(seen(uMirrorView, s) + n.xz * vec2(-.20, .30), .002, .998); p = place(uMirrorBack, u, texture2D(tMirrorDeep, u).r); return texture2D(tMirror, u).rgb; }

/** The white of a dive: air torn into the water, which billows, falls apart and drifts up. */
float cloud(vec2 a) { float t = uTime; vec2 w = vec2(fb(a * 2.4 + vec2(1.7, t * 1.1)), fb(a * 2.4 + vec2(8.3, -t * .9))) - .5; vec2 q = a + w * .34; return fb(q * 2.3 + vec2(0., -t * 1.3)) * .60 + fb(q * 6.8 + vec2(t * .3, -t * 2.2)) * .32 + ns(q * 38. + vec2(0., -t * 7.)) * .10; }
/** Bubbles of one size side by side: the bright rim (x) and how much of the picture they take (y). */
vec2 fizz(vec2 a, float many, float drift) { vec2 p = a * many + vec2(drift * .13, -drift), i = floor(p), o = vec2(0.); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = i + vec2(x, y); float n = h1(g + many), r = .16 + .36 * n * n; vec2 d = p - g - .5 - .34 * (vec2(h1(g + 3.1), h1(g + 7.7)) * 2. - 1.); float l = length(d) / r; if (l > 1.) continue; float spark = smoothstep(.30, .08, length(d / r - vec2(-.32, .42))); o = max(o, vec2(smoothstep(.55, .92, l) * smoothstep(1., .94, l) * (.55 + .45 * d.y / r) + spark, 1.)); } return o; }

vec3 look(vec2 u) {
  vec3 d = normalize(place(uBack, u, .9) - uEye), from = uEye + d * uLens; vec4 q = room(u); vec3 P = place(uBack, u, q.a); float L = length(P - uEye);
  float level = uWater + swell(from.xz); bool under = from.y < level && wet(from.xz);
  float s = (uWater - from.y) / d.y; if (under && d.y > 0. && s < 0.) s = .001; if (!under && d.y < 0. && s < 0.) s = .001; vec3 S = from + d * s; bool hit = s > 0. && wet(S.xz) && s < L - uLens;
  if (under) {
    vec3 c; float l = L;
    if (hit) {
      l = s; vec3 n = slope(S.xz, s), out_ = refract(d, -n, 1.333); float f = 1.; vec3 above = vec3(0.);
      if (dot(out_, out_) > .5) { float cs = dot(out_, n); f = .02 + .98 * pow(1. - clamp(cs, 0., 1.), 4.); above = textureCube(tAbove, out_).rgb * 1.25; }
      vec3 at, m = mirror(S, n, d, at); c = mix(above, through(bathed(m, at, 1.), length(at - S)), f);
    } else { vec2 w = (vec2(fb(u * 5. + uTime * .5), fb(u * 5. + 4. - uTime * .5)) - .5) * .006 * smoothstep(.2, 2., L); q = room(u + w); c = bathed(q.rgb, P, 1.); }
    c = through(c, l) + vec3(.62, .80, .86) * beams(from, d, l) * .055;
    if (uAir > .004) {
      vec2 a = (u - .5) * uAspect, e = vec2(-.008, .030); float t = uPlunged, here = cloud(a), k = smoothstep(.74 - uAir * .62, .86 - uAir * .56, here), lit = clamp(.62 + (here - cloud(a + e)) * 4.2, .20, 1.15);
      vec2 f = fizz(a * (1. + t * .7), 9., t * 2.4), g = fizz(a * (1. + t * .5) + 4., 21., t * 5.), m = fizz(a + 9., 47., t * 9.); float rim = f.x * .9 + g.x * .7 + m.x * .5, body = max(f.y * .30, max(g.y * .20, m.y * .12));
      vec3 white = vec3(.82, .95, 1.05) * (lit * (1. - body) + rim * .62); c = mix(c, white * 1.6, k * min(1., uAir * 2.6)); c += vec3(.80, .94, 1.) * (f.x + g.x * .7) * (1. - k) * min(1., uAir * uAir * 1.6) * .55;
    }
    return c;
  }
  if (!hit) return q.rgb;
  vec3 n = slope(S.xz, s), in_ = refract(d, n, 1. / 1.333); float deep = min((L - uLens - s), (uWater - uFloor) / max(-in_.y, .2)); vec2 at = seen(uView, S + in_ * deep); vec4 r = room(at); vec3 B = place(uBack, (wide(at) - .5) * uWide + .5, r.a);
  if (B.y > uWater + .01) { r = q; B = P; }
  vec3 c = through(bathed(r.rgb, B, .55), length(B - S)); float f = .02 + .98 * pow(1. - clamp(-dot(d, n), 0., 1.), 5.); vec3 m; return mix(c, mirror(S, n, d, m), f);
}

float soft(vec2 p) { return ns(p) * .7 + ns(p * 2.1 + 5.3) * .3; }

void main() {
  vec2 u = vU, a = u * uAspect; float film = 0.;
  if (uRisen > -.03 && uRisen < 1.) {
    float age = max(uRisen, 0.), e = .05; vec2 p = a * vec2(2.3, .8) + vec2(0., age * 5.2 - age * age * 3.); vec2 g = vec2(soft(p + vec2(e, 0.)) - soft(p - vec2(e, 0.)), soft(p + vec2(0., e)) - soft(p - vec2(0., e))) / (2. * e);
    float left = 1. - smoothstep(.0, .30, age - .20 * (1. - u.y) - .10 * soft(a * vec2(5., .6) + 3.)); film = left * left * smoothstep(-.03, .0, uRisen); u -= g * film * vec2(.060, .040);
    for (float i = 0.; i < 9.; i++) { float r = .012 + .034 * h1(vec2(i, 5.)) * h1(vec2(i, 6.)), slide = age * age * (.05 + .30 * h1(vec2(i, 9.))); vec2 c = vec2(h1(vec2(i, 3.)), .08 + .95 * h1(vec2(i, 8.)) - slide) * uAspect, w = (a - c) / r; w.y *= w.y > 0. ? .72 : 1.; float in_ = 1. - smoothstep(.55, 1., length(w)); u -= w * r / uAspect * in_ * .8 * smoothstep(.62, .25, age) * smoothstep(.06, .18, age); }
  }
  vec3 c = look(u); c *= 1. + film * .10;
  gl_FragColor = vec4(max(c, 0.), 1.);
}`;

const BUBBLES = {
  vertex: /* glsl */ `
attribute vec4 aAt, aHow; uniform float uPlunged, uWater, uFloor; uniform vec3 uPlunge; varying vec2 vQ; varying float vFar, vShow; varying vec3 vP;
void main() {
  float born = aHow.x, size = aHow.y, seed = aHow.z, stir = aHow.w, t = uPlunged - born; float up = .16 + .20 * smoothstep(.0, .007, size); vec3 p = aAt.xyz; float gone = (1. - exp(-5.5 * max(t, 0.))) / 5.5;
  p += (aAt.xyz - uPlunge) * gone * stir * 2.2; p.y -= gone * stir * 1.3; p.y += up * max(t, 0.) - up * gone * step(.01, stir); float w = t * (7. + 5. * fract(seed * 7.)) + seed * 40.; p.xz += vec2(sin(w), cos(w * .83)) * (.004 + size * .9);
  vShow = step(0., t) * smoothstep(0., .05, t + stir) * smoothstep(-.004, -.02, p.y - uWater) * smoothstep(-.01, .02, p.y - uFloor);
  vec4 v = viewMatrix * vec4(p, 1.); vQ = position.xy; vFar = length(v.xyz); vP = p; float flat_ = 1. + .22 * sin(w * 1.7) * smoothstep(.002, .008, size); v.xy += position.xy * size * vec2(flat_, 1. / flat_); vShow *= smoothstep(.07, .13, vFar); gl_Position = projectionMatrix * v;
}`,
  fragment: /* glsl */ `
varying vec2 vQ; varying float vFar, vShow; varying vec3 vP; uniform samplerCube tAbove; uniform vec3 uEye;
void main() {
  float r = length(vQ); if (r > 1. || vShow < .01) discard; float z = sqrt(1. - r * r), rim = smoothstep(.62, .98, r), up = vQ.y; vec3 sky = textureCube(tAbove, vec3(vQ.x * .4, 1., vQ.y * .2)).rgb;
  vec3 c = mix(vec3(.05, .075, .085), vec3(.42, .52, .55) + sky * .7, smoothstep(-.55, .75, up)); float spark = smoothstep(.20, .05, length(vQ - vec2(-.30, .46))) + .5 * smoothstep(.16, .04, length(vQ - vec2(.34, -.48)));
  c += spark * vec3(.95, 1., 1.) * 1.1; float a = clamp(rim * .80 + .07 + spark, 0., 1.) * (1. - smoothstep(.93, 1., r)) * vShow; float fog = exp(-vFar * .34); gl_FragColor = vec4(mix(vec3(.10, .14, .155), c, fog), a * mix(.25, 1., fog));
}`,
};

/** Where everything of the splash is: a cloud that the dive tears down with it, and the breath that follows. from: where the lens goes in; breath: [[second, x, y, z], ...]. Each bubble: place, and second of its birth, radius, a number of its own, how much the dive moves it. */
function bubbles(from, breath) {
  const at = [],
    how = [],
    r = (i, k) => hash(i, k);
  for (let i = 0; i < 3000; i++) {
    const a = r(i, 1) * Math.PI * 2,
      d = 0.05 + 1.15 * r(i, 2) ** 1.2;
    at.push(from.x + Math.cos(a) * d, from.y - 0.02 - 0.62 * r(i, 3) ** 1.5, from.z + Math.sin(a) * d, 0);
    how.push(-0.3, 0.0015 + 0.0150 * r(i, 4) ** 4.5, r(i, 5), 0.35 + 0.65 * r(i, 6));
  }
  breath.forEach(([t, x, y, z, n = 26], b) => {
    for (let i = 0; i < n; i++) {
      const k = b * 100 + i;
      at.push(x + (r(k, 11) - 0.5) * 0.05, y + (r(k, 12) - 0.5) * 0.03, z + (r(k, 13) - 0.5) * 0.05, 0);
      how.push(t + 0.28 * r(k, 14), 0.0012 + 0.0062 * r(k, 15) ** 3, r(k, 16), 0);
    }
  });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4));
  g.setAttribute('aHow', new THREE.InstancedBufferAttribute(new Float32Array(how), 4));
  g.instanceCount = how.length / 4;
  return g;
}

/** Lays the water over the pictures between two seconds. o: { from, to: seconds in which the lens is near the pool, plunge: second and place where it goes in, rise: second and place where it comes out, breath }. */
export function water({ L, scene, house, room }, o) {
  const r = L.renderer,
    glass = house.levels.get(-1).group.children.find(m => m.name === 'glass'),
    was = glass.material,
    dry = was.clone(),
    target = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }),
    straight = target(),
    mirrored = target(),
    above = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }),
    v = value => ({ value });
  dry.uniforms = was.uniforms;
  dry.landKind = was.landKind;
  dry.fragmentShader = was.fragmentShader.replace(`if (vF == ${NAMES.indexOf('water')}) {`, s => `${s} if (vP.x > 43. && vP.x < 54. && vP.z < 11.) discard;`);
  if (dry.fragmentShader === was.fragmentShader) throw new Error('film spa: the water of src/norrsken/skin.js has changed');

  const uniforms = {
      tRoom: v(straight.texture), tDeep: v(straight.depthTexture), tMirror: v(mirrored.texture), tMirrorDeep: v(mirrored.depthTexture), tAbove: v(above.texture),
      uBack: v(new THREE.Matrix4()), uView: v(new THREE.Matrix4()), uMirrorBack: v(new THREE.Matrix4()), uMirrorView: v(new THREE.Matrix4()),
      uEye: v(V()), uPlunge: v(V(...o.plunge.at)), uRise: v(V(...o.rise.at)), uBeds: v(POOL.beds.map(b => new THREE.Vector4(...b))), uAspect: v(new THREE.Vector2(16 / 9, 1)), uWide: v(new THREE.Vector2(1.15, 2.7)),
      uTime: v(0), uWater: v(POOL.water), uFloor: v(POOL.floor), uLens: v(0.07), uPlunged: v(0), uRisen: v(-1), uAir: v(0),
    },
    plane = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)),
    sheet = new THREE.Mesh(plane, new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 vU; void main() { vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: WATER, depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending })),
    foam = new THREE.Mesh(bubbles(V(...o.plunge.at), o.breath ?? []), new THREE.ShaderMaterial({ uniforms, vertexShader: BUBBLES.vertex, fragmentShader: BUBBLES.fragment, transparent: true, depthWrite: false })),
    root = new THREE.Group();
  for (const m of [sheet, foam]) {
    m.material.landKind = 3;
    m.frustumCulled = false;
    m.layers.set(ONLY);
    root.add(m);
  }
  sheet.renderOrder = 900;
  foam.renderOrder = 901;

  const other = Object.assign(new THREE.PerspectiveCamera(), { matrixWorldAutoUpdate: false }),
    layers = L.camera.layers.mask,
    cube = new THREE.CubeCamera(0.05, 80, above),
    clip = new THREE.Vector4(),
    q = new THREE.Vector4();
  let taken = false;
  /** Draws the dry room for some other lens and puts everything back. */
  function dryly(work) {
    const to = r.getRenderTarget(),
      auto = r.shadowMap.autoUpdate,
      clear = r.autoClear,
      eye = HOUSE.uEye.value.clone();
    glass.material = dry;
    r.shadowMap.autoUpdate = false;
    r.autoClear = true;
    try {
      work();
    } finally {
      glass.material = was;
      r.shadowMap.autoUpdate = auto;
      r.autoClear = clear;
      HOUSE.uEye.value.copy(eye);
      r.setRenderTarget(to);
    }
  }
  /** The lens under the mirror of the water, which sees nothing of what lies on its own side of it. */
  function turnedOver(camera, up) {
    const e = camera.matrixWorld.elements,
      p = V(e[12], 2 * POOL.water - e[13], e[14]),
      ahead = V(-e[8], e[9], -e[10]);
    other.up.set(e[4], -e[5], e[6]);
    other.position.copy(p);
    other.lookAt(p.clone().add(ahead));
    other.updateMatrix();
    other.matrixWorld.copy(other.matrix);
    other.matrixWorldInverse.copy(other.matrix).invert();
    other.projectionMatrix.copy(camera.projectionMatrix);
    uniforms.uMirrorView.value.multiplyMatrices(other.projectionMatrix, other.matrixWorldInverse);
    const cut = new THREE.Plane(V(0, up, 0), -up * POOL.water + 0.004).applyMatrix4(other.matrixWorldInverse),
      P = other.projectionMatrix.elements;
    clip.set(cut.normal.x, cut.normal.y, cut.normal.z, cut.constant);
    q.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    P[2] = clip.x;
    P[6] = clip.y;
    P[10] = clip.z + 1;
    P[14] = clip.w;
    other.projectionMatrixInverse.copy(other.projectionMatrix).invert();
    uniforms.uMirrorBack.value.multiplyMatrices(other.matrixWorld, other.projectionMatrixInverse);
  }
  const size = new THREE.Vector2(),
    wide = uniforms.uWide.value;
  sheet.onBeforeRender = (_, __, camera) => {
    const to = r.getRenderTarget(),
      w = to?.width ?? size.x,
      h = to?.height ?? size.y;
    if (mirrored.width !== w || mirrored.height !== h) {
      straight.samples = mirrored.samples = w > 2000 ? 0 : 4;
      straight.setSize(Math.ceil(w * wide.x), Math.ceil(h * wide.y * 0.8));
      mirrored.setSize(w, h);
    }
    const eye = V().setFromMatrixPosition(camera.matrixWorld);
    uniforms.uEye.value.copy(eye);
    uniforms.uAspect.value.set(w / h, 1);
    uniforms.uView.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    uniforms.uBack.value.copy(uniforms.uView.value).invert();
    turnedOver(camera, eye.y > POOL.water ? 1 : -1);
    dryly(() => {
      const bare = new THREE.PerspectiveCamera();
      bare.matrixAutoUpdate = bare.matrixWorldAutoUpdate = false;
      bare.matrixWorld.copy(camera.matrixWorld);
      bare.matrixWorldInverse.copy(camera.matrixWorldInverse);
      bare.projectionMatrix.copy(camera.projectionMatrix);
      for (const [i, k] of [[0, wide.x], [8, wide.x], [5, wide.y], [9, wide.y]]) bare.projectionMatrix.elements[i] /= k;
      bare.projectionMatrixInverse.copy(bare.projectionMatrix).invert();
      r.setRenderTarget(straight);
      r.render(scene, bare);
      HOUSE.uEye.value.copy(other.position);
      r.setRenderTarget(mirrored);
      r.render(scene, other);
    });
  };

  return {
    root,
    tick(t, c) {
      const on = t >= o.from && t < o.to;
      root.visible = on;
      if (c !== L.camera) return;
      if (on) c.layers.set(ONLY);
      else c.layers.mask = layers;
      if (!on) return;
      if (!taken) {
        taken = true;
        cube.position.set(o.rise.at[0], POOL.water + 0.25, o.rise.at[2]);
        dryly(() => {
          HOUSE.uEye.value.copy(cube.position);
          cube.update(r, scene);
        });
      }
      uniforms.uTime.value = t + 3;
      uniforms.uPlunged.value = t - o.plunge.t;
      uniforms.uRisen.value = t - o.rise.t;
      uniforms.uAir.value = Math.exp(-Math.max(0, t - o.plunge.t) * 5.2) * 1.05;
      foam.visible = c.position.y < POOL.water - 0.02;
    },
    free() {
      L.camera.layers.mask = layers;
      glass.material = was;
      for (const x of [dry, straight, mirrored, above, plane, sheet.material, foam.geometry, foam.material]) x.dispose();
    },
  };
}
