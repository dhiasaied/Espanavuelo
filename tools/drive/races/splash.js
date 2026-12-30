import * as THREE from 'three';
import { whole } from '/src/land.js';
import { Bits, DROP } from '/src/drive/bits.js';
import { Smoke, MIST } from '/src/drive/smoke.js';

const DROPS = 60000, PUFFS = 3000, FOAM = 1024;
const spread = w => (Math.random() - .5) * w, one = () => Math.random();

/** White water seen from above: patches with holes, thinner towards the edge. */
function foam() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = FOAM; const M = FOAM / 2;
  for (let i = 0; i < 5200; i++) { const a = one() * 6.283, d = Math.sqrt(one()), r = (3 + one() ** 3 * 30) * (1.1 - d * .5); g.fillStyle = `rgba(255,255,255,${(.10 + .5 * one()) * (1 - d * d * .8)})`; g.beginPath(); g.ellipse(M + Math.cos(a) * d * M * .92, M + Math.sin(a) * d * M * .92, r, r * (.4 + .6 * one()), a, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { const a = one() * 6.283, d = Math.sqrt(one()), r = 2 + one() ** 2 * 17 * (.5 + d); g.fillStyle = `rgba(0,0,0,${.4 + .6 * one()})`; g.beginPath(); g.ellipse(M + Math.cos(a) * d * M, M + Math.sin(a) * d * M, r, r * (.5 + .5 * one()), a, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; return t;
}

/** A car goes into the water. level: how high the water stands above the street there, in metres (below: less than nothing). */
export class Splash {
  constructor(scene) {
    this.scene = scene; this.drops = new Bits(DROPS); this.mist = new Smoke(PUFFS); this.level = { value: 0 }; this.queue = [];
    const change = (q, L) => { const m = q.material; for (const [was, now] of L) { if (!m.vertexShader.includes(was)) throw new Error('The shader of src/drive has changed: no ' + was); m.vertexShader = m.vertexShader.replace(was, now); } m.vertexShader = m.vertexShader.replace('void main() {', 'uniform float uLevel;\nvoid main() {'); m.uniforms.uLevel = this.level; m.name += ' film'; };
    change(this.drops, [['vec3 at = p + vec3(0., landAt(p.xz), 0.);', 'vec3 at = p + vec3(0., landAt(p.xz) + uLevel, 0.);'], ['col = sun * (.35 + 2.6 * pow(into, 5.)) + all * .9;', 'col = vec3(dot(sun, vec3(.3, .59, .11))) * vec3(.92, 1., 1.08) * (.16 + .5 * pow(into, 5.)) + all * .8;']]);
    change(this.mist, [['float land = landAt(p.xz);', 'float land = landAt(p.xz) + uLevel;'], ['vec3 s1, s2, a1, a2;', 'vec3 s1, s2, a1, a2; const vec3 G = vec3(.3, .59, .11), COOL = vec3(.90, 1., 1.10);'], ['vSunC = mix(s1, s2, .65) * (1. + 1.7 * pow(into, 7.));', 'vSunC = vec3(dot(mix(s1, s2, .65), G)) * COOL * (.30 + .2 * pow(into, 7.));'], ['vTint = tint.rgb * mix(vec3(1.), vec3(1.13, .97, .8), lowSun);', 'vTint = tint.rgb;']]);
    const map = foam(), make = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, alphaMap: map, map, transparent: true, depthWrite: false, roughness: .9, opacity: 0 })); m.renderOrder = 3; m.visible = false; return m; };
    this.sheets = [make(), make(), make()]; this.home = whole(new THREE.Group()); this.home.add(...this.sheets); this.group = new THREE.Group(); this.group.add(this.drops.mesh, this.mist.mesh);
  }
  async load(prepare) { await prepare(this.home); await prepare(this.group); this.scene.add(this.home, this.group); return this; }
  clear() { this.drops.ring.clear(); this.mist.ring.clear(); this.queue.length = 0; this.age = -1; for (const s of this.sheets) s.visible = false; }

  /** x, z: where; way: [x, z] the direction it came from, of length 1; hard: 0 to 1. All heights count from the water. */
  hit(x, z, way, hard = 1) {
    this.age = 0; this.at = [x, z]; this.way = way; this.home.position.set(x, this.level.value + .012, z);
    for (let k = 0; k < 7; k++) this.queue.push([k * .035, () => this.crown(hard * (1 - k * .11), k)]);
    for (let k = 0; k < 10; k++) this.queue.push([.30 + k * .09, () => this.crown(.34 * hard * (1 - k * .08), 9)]);
  }
  /** Water thrown up round the bonnet: tongues that tear into drops, and the white water between them. */
  crown(hard, k) {
    const { drops, mist, way: [wx, wz], at: [X, Z] } = this, tongues = Math.round(230 * hard);
    for (let i = 0; i < tongues; i++) {
      const a = one() * 6.283, ahead = Math.cos(a), side = Math.sin(a), px = ahead * 1.5 + .7, pz = side * 1.15, x = X + wx * px - wz * pz, z = Z + wz * px + wx * pz, out = (1.6 + 4.6 * one() ** 1.4) * hard, up = (3.6 + 7.4 * one() ** 1.7) * Math.sqrt(hard) * (1 - .22 * Math.abs(ahead)), vf = ahead * out + 2.6 * hard, vs = side * out * 1.25, vx = wx * vf - wz * vs, vz = wz * vf + wx * vs, n = 8 + Math.floor(26 * one() * hard), curl = spread(1.4);
      for (let j = 0; j < n; j++) { const u = j / n, v = .5 + .5 * u + spread(.10), fat = (.007 + .020 * (1 - u) ** 1.5 * one() + .010 * one() ** 3) * (.6 + .5 * hard); drops.add(DROP, x + spread(.12), .02 + one() * .1, z + spread(.12), vx * v + spread(.35) + curl * u * -wz, up * v + spread(.4), vz * v + spread(.35) + curl * u * wx, fat, 3); }
    }
    for (let i = 0; i < 60 * hard; i++) { const a = one() * 6.283, d = .5 + one() * 1.5, x = X + wx * .8 + Math.cos(a) * d, z = Z + wz * .8 + Math.sin(a) * d, r = .8 + one() * 2.8 * hard; mist.add(MIST, x, .1 + one() * .3, z, Math.cos(a) * r + wx * 1.8 * hard, (2.2 + one() * 6.4) * hard, Math.sin(a) * r + wz * 1.8 * hard, .14 + one() * .22, .05 + .12 * hard, .9 + one() * 1.2, .8 + one() * .7, -1.2 - one() * 1.2, .95, .97, 1); }
  }
  /** Water that runs off a car standing in it. box: gives a random point of its body in the world, its height above the water. */
  drip(dt, box, much) { this.owed = (this.owed || 0) + dt * much; for (; this.owed > 1; this.owed--) { const [x, y, z] = box(); this.drops.add(DROP, x, y, z, spread(.25), -.1, spread(.25), .004 + one() * .005, 1.4); } }
  step(dt) {
    if (this.age >= 0) { this.age += dt; this.queue = this.queue.filter(([at, f]) => at > this.age || (f(), false)); this.sheets.forEach((s, i) => { const t = this.age - i * .16; s.visible = t > 0; if (t <= 0) return; const w = 2.6 + (5.4 + i * 1.7) * (1 - Math.exp(-t * (2.1 - i * .35))); s.scale.set(w, 1, w * .9); s.rotation.y = i * 2.1 + t * .05; s.position.y = i * .004; s.material.opacity = Math.min(1, t * 9) * (.95 - i * .16) * Math.exp(-Math.max(0, t - .5) * .42); }); }
    this.drops.step(); this.mist.step();
  }
}
