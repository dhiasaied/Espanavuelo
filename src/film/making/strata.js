import * as THREE from 'three';
import { FACE } from '../../light/chunks.js';
import { H } from '../../land.js';
import { Painter, pass, v, v2 } from '../../light/pass.js';
import { smooth } from '../track.js';
import { COLOURED } from './clay.js';
import { finishing, scatter } from './craft.js';
import { FOCUS, FRONT, radius } from './front.js';
import { contours, plans, roads } from './ground.js';
import { scan } from './scan.js';

const HALF = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
/** How far a thing has come between two seconds; a number stands for itself. */
const share = (span, t) => Array.isArray(span) ? smooth((t - span[0]) / (span[1] - span[0])) : span ?? 0;

/** Lays the stages of the city over one another: map and scan, bare shapes, light, colour. Shapes are worked out from the depth and the faces that the game draws anyway, so whatever stands in the city is in them. */
const blend = () => pass({ tC: v(null), tF: v(null), tA: v(null), tD: v(null), tM: v(null), tMD: v(null), size: v2(), nf: v2(), inv: v(new THREE.Matrix4()), turn: v(new THREE.Matrix4()), eye: v(new THREE.Vector3()), uFocus: FOCUS, shape: v(0), light: v(0), colour: v(0), sky: v2(), haze: v(5000) }, `
  uniform sampler2D tC, tF, tA, tM; uniform highp sampler2D tD, tMD; uniform vec2 size, nf, sky; uniform highp mat4 inv, turn; uniform highp vec3 eye; uniform float shape, light, colour, haze;
  ${FRONT}\n${FACE}
  float metres(float d) { d = d * 2. - 1.; return 2. * nf.x * nf.y / (nf.y + nf.x - d * (nf.y - nf.x)); }
  highp vec3 place(vec2 q) { highp vec4 p = inv * vec4(vec3(q, texture2D(tD, q).r) * 2. - 1., 1.); return p.xyz / p.w; }
  vec3 across(vec2 e, highp vec3 at) { vec3 a = place(u + e) - at, b = at - place(u - e); return dot(a, a) < dot(b, b) ? a : b; }
  vec3 clayOf(highp vec3 at, float away) {
    vec4 f = texture2D(tF, u); vec2 e = 1. / size; vec3 n = f.b > .005 ? normalize(mat3(turn) * unocta(f.xy)) : normalize(cross(across(vec2(e.x, 0.), at), across(vec2(0., e.y), at)));
    vec3 see = normalize(eye - at); if (dot(n, see) < 0.) n = -n; vec3 key = normalize(mat3(turn) * vec3(-.55, .45, .7)); float open = texture2D(tA, u).r;
    return vec3(.96, .98, 1.) * (.20 + .36 * (n.y * .5 + .5) + .36 * max(dot(n, key), 0.)) * mix(.35, 1., open * open) * exp(-away / haze); }
  vec3 mapped() { vec4 m = texture2D(tM, u); float z = metres(texture2D(tMD, u).r), s = 0.; if (m.a > 1.5) { for (int i = 0; i < 8; i++) { float a = float(i) * .7854; vec2 o = vec2(cos(a), sin(a)) * (i % 2 == 0 ? 1.4 : 2.8) / size; s += clamp(log2(z / metres(texture2D(tMD, u + o).r)), 0., .12); } } return m.rgb * exp(-s * 2.6); }
  void main() {
    vec3 c = texture2D(tC, u).rgb, base = mapped(); float grey = dot(c, vec3(.3, .59, .11)); vec3 lit = grey * vec3(1.02, 1., .965);
    if (texture2D(tD, u).r >= .99999) { gl_FragColor = vec4(mix(base, mix(lit, c, sky.y), sky.x), 1.); return; }
    highp vec3 at = place(u); float d = frontAt(at), soft = min(fwidth(d), .03 * d) + .001; vec3 o = base;
    if (shape > 0. && d < shape + soft) o = mix(o, clayOf(at, distance(at, eye)) + .30 * rimAt(d, shape), smoothstep(soft, -soft, d - shape));
    if (light > 0. && d < light + soft) o = mix(o, lit + .10 * rimAt(d, light), smoothstep(soft, -soft, d - light));
    if (colour > 0. && d < colour + soft) o = mix(o, c + .10 * rimAt(d, colour), smoothstep(soft, -soft, d - colour));
    gl_FragColor = vec4(o, 1.);
  }`);

/** The city from lines to colour. `layers` of a shot: focus [x, metres over the ground, z, share of a metre of height], and for each layer (contour, streets, plans, scan, shape, light, colour) a front as in front.js.
 *  sky: { light, colour }: the seconds between which the sky comes. haze: metres at which bare shapes fade. dim: { layer: [from, to, share] }. */
export class Strata {
  constructor(L, o) { this.L = L; this.o = o; this.r = L.renderer; this.painter = new Painter(L.renderer); this.mix = blend(); this.scene = new THREE.Scene(); this.parts = {}; }
  async load() {
    const { o, L } = this, [x, y, z, w = 1] = o.focus; finishing(L.finish); FOCUS.value.set(x, y + H(x, z), z, w);
    const built = await plans(L.cells.all, x, z), laser = await scan(); console.info(`film: ${built.count} plans of houses, ${laser.count} points of the scan`);
    this.parts = { contour: [contours()], streets: [roads(L.streets, x, z)], plans: built.parts, scan: [laser.points] }; for (const p of Object.values(this.parts).flat()) this.scene.add(p); return this;
  }
  /** Puts every front where it is at second t of the shot. Call it before the game draws, for the clay is mixed in its own shaders. */
  set(t, sliver) {
    scatter(this.L.finish, sliver); const { o } = this, u = this.mix.uniforms;
    for (const [k, list] of Object.entries(this.parts)) { const at = radius(o[k], t), [a, b, to] = o.dim?.[k] || [0, 1, 1], dim = 1 + (to - 1) * share([a, b], t); for (const m of list) { m.visible = at > 0 && dim > .004; m.material.uniforms.uFront.value = at; m.material.uniforms.uDim.value = dim; } }
    for (const k of ['shape', 'light', 'colour']) u[k].value = radius(o[k], t); u.sky.value.set(share(o.sky?.light, t), share(o.sky?.colour, t)); u.haze.value = o.haze ?? 5000; COLOURED.value = u.colour.value < 1e6 ? u.colour.value : 1e9;
  }
  size(w, h) { if (this.out?.width === w && this.out.height === h) return; this.free(); this.out = new THREE.WebGLRenderTarget(w, h, { ...HALF, depthBuffer: false }); this.map = new THREE.WebGLRenderTarget(w, h, { ...HALF, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); this.w = w; this.h = h; }
  free() { this.out?.dispose(); this.map?.dispose(); }
  before() {}
  /** Lays the layers over one finished sliver (`from`), with the lens where it was drawn; answers the target that holds the result. */
  join(from, scene, cam) {
    const { r, mix, L } = this, u = mix.uniforms, F = L.finish, pixel = 2 * Math.tan(cam.fov * Math.PI / 360) / from.height; if (u.colour.value > 1e6 && u.sky.value.y >= 1) return from; this.size(from.width, from.height);
    for (const p of this.scene.children) if (p.material.uniforms.uPixel) p.material.uniforms.uPixel.value = pixel; r.setRenderTarget(this.map); r.setClearColor(0x030405, 1); r.clear(); if (u.sky.value.x < 1 || u.shape.value < 1e6) r.render(this.scene, cam); r.setClearColor(0, 0);
    this.painter.draw(mix, this.out, { tC: from.texture, tF: F.rt.textures[1], tA: F.a2.texture, tD: F.rt.depthTexture, tM: this.map.texture, tMD: this.map.depthTexture, size: u.size.value.set(this.w, this.h), nf: u.nf.value.set(cam.near, cam.far), eye: u.eye.value.setFromMatrixPosition(cam.matrixWorld), turn: u.turn.value.copy(cam.matrixWorld), inv: u.inv.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert() });
    return this.out;
  }
  dispose() { scatter(this.L.finish, 0); COLOURED.value = 1e9; this.free(); for (const p of this.scene.children) { p.geometry.dispose(); p.material.dispose(); } this.scene.clear(); }
}
