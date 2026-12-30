// The last sun in the office of the interview: it comes in low from the left, lies in warm bands over table and faces and stands in the dust of the air. The room keeps the dark side of a face alive, a small brass lamp warms hands and paper.
import * as THREE from 'three';
import { hash } from '../data.js';
import { lathe } from '../kit.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Where the light comes from, seen from the table. */
export const SUN = V(-6, 1.75, .35);

/** The lamps of the room as the last sun wants them. P: the room with P.sun, P.hemi, P.key, P.rim, P.fill. */
export function lastSun(P, scene) {
  const s = P.sun, c = s.shadow.camera; s.target.position.set(-.1, 1.0, -.8); s.position.copy(s.target.position).add(SUN); s.color.set(0xffac68); s.intensity = 13; Object.assign(c, { left: -3.4, right: 3.4, top: 2.2, bottom: -2.2, near: .5, far: 12 }); c.updateProjectionMatrix(); s.shadow.mapSize.set(4096, 4096); s.shadow.radius = 1; s.shadow.bias = -.0006; s.shadow.normalBias = .004;
  P.hemi.color.set(0x8ba0d4); P.hemi.groundColor.set(0x6a4a3a); P.hemi.intensity = .26; P.key.color.set(0xa9bdf0); P.key.intensity = 2.6; P.fill.intensity = .5; P.fill.color.set(0xa9bdf0); P.rim.color.set(0xffa058); P.rim.intensity = 5;
  // the posts and the rail of the window on the left, of which one sees only the shade
  const dark = P.keep(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })), bar = (w, h, d, x, y, z) => { const m = new THREE.Mesh(P.keep(new THREE.BoxGeometry(w, h, d)), dark); m.position.set(x, y, z); m.castShadow = true; scene.add(m); };
  for (const z of [-3.1, -1.86, -.62, .62]) bar(.05, 3, .10, -3.6, 1.9, z - .22); bar(.05, .07, 7, -3.6, 1.72, -1.3);
}

/** The sun is a disc and not a point: from sliver to sliver of a frame its light comes from another spot of it, so shadows grow soft with distance and the grain of the shadow map is averaged away. i: number of the sliver; the first lies in the middle. */
export function wander(P, i) { const s = P.sun, a = i * 2.39996, r = .075 * Math.sqrt((i % 60) / 60); s.position.copy(s.target.position).add(SUN).add(V(0, Math.sin(a) * r, Math.cos(a) * r)); }

/** A small reading lamp of brass with a dome; its foot is at the origin. */
export function readingLamp(P) {
  const G = new THREE.Group(), keep = x => P.keep(x), brass = keep(new THREE.MeshStandardMaterial({ color: 0xc08a45, metalness: 1, roughness: .26 })), inside = keep(new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffb765, emissiveIntensity: 2.6, side: THREE.BackSide })), add = (g, m, y = 0) => { const o = new THREE.Mesh(keep(g), m); o.position.y = y; o.castShadow = m === brass; o.receiveShadow = true; G.add(o); return o; };
  const dome = [[.079, .206], [.0775, .216], [.072, .234], [.060, .252], [.042, .266], [.020, .2745], [.006, .2765], [0, .2765]]; add(lathe(dome, 0xffffff, 64), brass); add(lathe(dome.map(([r, y]) => [r * .97, y - .0012]), 0xffffff, 48), inside); add(new THREE.CylinderGeometry(.0042, .0042, .20, 20), brass, .11); add(lathe([[0, 0], [.052, 0], [.053, .003], [.051, .0085], [.030, .011], [.007, .016], [.0045, .022]], 0xffffff, 56), brass); add(new THREE.SphereGeometry(.0055, 20, 14), brass, .281);
  const bulb = add(new THREE.SphereGeometry(.018, 20, 14), keep(new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.2, 1.5) })), .218); bulb.castShadow = false; const l = new THREE.PointLight(0xffa04c, .42, 2.4, 2); l.position.set(0, .196, 0); G.add(l); return G;
}

/** Beams of light in the air, and dust that floats in them. tick(t) moves both. */
export function sunlitAir() {
  const G = new THREE.Group(), way = V(6, -2.1, .35).normalize(), P = [], A = [], B = [], I = []; const beams = [[2.95, -3.9, .10, 1], [2.72, -3.7, .05, .8], [2.58, -3.8, .13, .9], [2.30, -3.5, .06, 1], [2.12, -3.7, .10, .7], [1.88, -3.4, .04, .8], [2.84, -2.6, .16, .35], [2.40, -2.4, .09, .4], [1.70, -3.6, .08, .5]];
  beams.forEach(([y, z, w, k], b) => { for (let i = 0; i <= 12; i++) for (const e of [-1, 1]) { P.push(-3.7, y, z); A.push(i / 12, e); B.push(w, k, b); } for (let i = 0; i < 12; i++) { const a = b * 26 + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(A, 2)); g.setAttribute('b', new THREE.Float32BufferAttribute(B, 3)); g.setIndex(I); const u = { way: { value: way }, t: { value: 0 }, c: { value: new THREE.Color(1, .50, .18).multiplyScalar(.30) } }, soft = { transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending };
  const shafts = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...soft, side: THREE.DoubleSide, uniforms: u, vertexShader: 'attribute vec2 a; attribute vec3 b; uniform vec3 way; varying vec2 q; varying vec2 w; void main() { vec3 p = position + way * a.x * 6.2, s = normalize(cross(way, p - cameraPosition)); q = a; w = b.yz; gl_Position = projectionMatrix * viewMatrix * vec4(p + s * a.y * b.x * (1. + .5 * a.x), 1.); }', fragmentShader: 'varying vec2 q, w; uniform vec3 c; uniform float t; void main() { float e = 1. - q.y * q.y; gl_FragColor = vec4(c * w.x * e * e * smoothstep(0., .08, q.x) * pow(1. - q.x, 1.6) * (.9 + .1 * sin(t * .5 + w.y * 2.1)), 1.); }' })); shafts.frustumCulled = false; shafts.renderOrder = 6; G.add(shafts);
  const n = 260, D = [], S = []; for (let i = 0; i < n; i++) { D.push(-2.6 + 3.6 * hash(i, 1), .8 + 1.5 * hash(i, 2), -2.9 + 3.4 * hash(i, 3)); S.push(.5 + 1.1 * hash(i, 4) ** 4, hash(i, 5) * 6.28); } const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.Float32BufferAttribute(D, 3)); d.setAttribute('a', new THREE.Float32BufferAttribute(S, 2));
  const h = { value: 1 }, dust = new THREE.Points(d, new THREE.ShaderMaterial({ ...soft, uniforms: { t: u.t, h, c: { value: new THREE.Color(1, .60, .28).multiplyScalar(1.1) } }, vertexShader: 'attribute vec2 a; uniform float t, h; varying float v; void main() { vec3 p = position + vec3(.05 * sin(t * .23 + a.y), .04 * sin(t * .31 + a.y * 2.) - .012 * t, .05 * cos(t * .19 + a.y * 3.)); vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; float s = .0016 * a.x * projectionMatrix[1][1] * h / -q.z; gl_PointSize = max(s, 1.5); v = min(1., s * s / 2.25) * smoothstep(.35, .9, -q.z) * (.55 + .45 * sin(t * .7 + a.y * 5.)) * smoothstep(1.2, -1.4, p.x); }', fragmentShader: 'uniform vec3 c; varying float v; void main() { float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c * v * smoothstep(1., .2, r), 1.); }' })); dust.frustumCulled = false; dust.renderOrder = 7; dust.onBeforeRender = r => { const s = r.getRenderTarget(); h.value = s ? s.height : r.domElement.height; }; G.add(dust);
  G.userData.tick = t => { u.t.value = t; }; G.userData.dispose = () => { for (const m of [shafts, dust]) { m.geometry.dispose(); m.material.dispose(); } }; return G;
}

/** The town outside a little later in the evening than the game shows it: dark roofs, first lights, the glow only where the sun goes down. out: view() of src/play/interview/view.js */
export function duskOutside(out) { const u = out.u; u.uSun.value.set(-.56, .085, -.82).normalize(); u.uSunC.value.set(0xff8a3c).multiplyScalar(1.05); u.uLow.value.set(0xb8704e); u.uMid.value.set(0x6d5876); u.uTop.value.set(0x27305a); u.uAmb.value.set(0x4f4a6c); u.uHaze.value.set(0x8a5f62); u.uThick.value = .00022; }
