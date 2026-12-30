import * as THREE from 'three';
import { pass, v, Painter } from '../../light/pass.js';
import { smoother } from '../track.js';
import { craft, finishing, scatter } from './craft.js';
import { glowing } from './leaves.js';
import { rays } from './rays.js';
import { mirrorWater } from './water.js';
import { softRain } from './weather.js';

const HALF = { type: THREE.HalfFloatType, depthBuffer: false };
/** Seconds that one sliver of time lasts in the finished film: half of a sixtieth, cut in twelve. */
const SLIVER = 1 / 1440;
/** Lays the picture with the new part (tB) over the one without it (tA), as far as a bright line has come. line: 0 at the left of the picture, 1 at its right. way: how far it runs in one sliver; the line is at least as soft as that, or a fast one would fall apart into stripes. */
const over = () => pass({ tA: v(null), tB: v(null), line: v(0), way: v(0) }, `uniform sampler2D tA, tB; uniform float line, way;
  void main() { float d = (line + (u.y - .5) * .12 - u.x) * 16. / 9., soft = max(.0012, way * 16. / 9.); vec3 c = mix(texture2D(tA, u).rgb, texture2D(tB, u).rgb, smoothstep(-soft, soft, d)); gl_FragColor = vec4(c + exp(-d * d / (2. * soft * soft)) * .9 + exp(-abs(d) * 60.) * .05, 1.); }`);

/** One view in which parts of the light come one after another.
 *  `craft` of a shot: { start: the parts as in craft.js, steps: [{ t: [from, to], to: the parts that change }, ...], water: 1 for a true mirror on the largest water in sight, weather: 1 if it rains }. */
export class Change {
  constructor(L, o) { this.L = L; this.o = o; this.painter = new Painter(L.renderer); this.mix = over(); this.copy = pass({ t: v(null) }, 'uniform sampler2D t; void main() { gl_FragColor = texture2D(t, u); }'); }
  async load() { finishing(this.L.finish); rays(this.L); if ('glow' in (this.o.start || {})) glowing(this.L); if (this.o.weather) this.dry = softRain(this.L.film); return this; }
  /** Puts the parts where they are at second t. */
  set(t, sliver) {
    scatter(this.L.finish, sliver); const { start = {}, steps = [] } = this.o; this.step = null; this.parts = start;
    for (const { t: [from, to], to: parts } of steps) { if (t <= from) break; const was = this.parts; this.parts = { ...was, ...parts }; if (t < to) { const at = x => -.12 + 1.24 * smoother((x - from) / (to - from)); this.step = { was, line: at(t), way: at(t + SLIVER) - at(t) }; } }
    craft(this.step ? this.step.was : this.parts);
  }
  size(w, h) { if (this.w === w && this.h === h) return; this.free(); this.a = new THREE.WebGLRenderTarget(w, h, HALF); this.out = new THREE.WebGLRenderTarget(w, h, HALF); this.w = w; this.h = h; }
  free() { this.a?.dispose(); this.out?.dispose(); this.w = 0; }
  /** Before a sliver is drawn: while a part is on its way, the picture without it is drawn first and kept. */
  before(from, scene, cam, draw) {
    const { step } = this, mirrored = parts => { if (this.o.water) mirrorWater(this.L, parts.water ?? 1); };
    if (step) { mirrored(step.was); draw(); this.size(from.width, from.height); this.painter.draw(this.copy, this.a, { t: from.texture }); this.L.ground.road.update(); craft(this.parts); }
    mirrored(this.parts);
  }
  /** Answers the target that holds the finished sliver. */
  join(from) { if (!this.step) return from; this.painter.draw(this.mix, this.out, { tA: this.a.texture, tB: from.texture, line: this.step.line, way: this.step.way }); return this.out; }
  dispose() { scatter(this.L.finish, 0); this.dry?.(); craft(); this.free(); this.mix.dispose(); this.copy.dispose(); }
}
