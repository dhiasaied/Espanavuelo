import * as THREE from 'three';
import { DentCrowd } from '/src/drive/dents.js';
import { tuned } from '/src/drive/race/tuners.js';
import { RIVALS } from '/src/drive/race/places.js';
import { whole } from '/src/land.js';
import { LibraryPerson } from '/src/people/library.js';
import { ARMS, actor } from '/src/people/head/motion.js';
import { dress } from './wardrobe.js';

const FIST = [[.95, 1.25], [.98, 1.3], [1.0, 1.32], [1.05, 1.35]];
ARMS.wheel = { p: [-.02, -.14, .42], n: [-.85, -.45, .1], e: [.55, -1, -.3], f: [-.12, .42, .9], c: FIST };

const HUE = .61, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), RATIO = 5, GRIPS = [2.75, .39];
/** Where the eyes are in a car, metres to the right, up and back, and its steering wheel: the middle and its radius. */
export const SEATS = { own: { eyes: [-.37, 1.13, .2], wheel: [-.37, .872, -.355, .17] }, car_hatch: { eyes: [-.36, 1.2, .12], wheel: [-.36, .96, -.32, .18] } };

/** Somebody of src/people/head/looks.js at the wheel of a car. seat: one of SEATS. */
export class Driver {
  constructor(id, seat, scene) { Object.assign(this, { id, scene, at: seat }); this.car = whole(new THREE.Group()); this.car.name = 'driver ' + id; this.car.rotation.order = 'YXZ'; this.seat = new THREE.Group(); this.car.add(this.seat); this.one = new LibraryPerson(id, this.seat); }
  async load(renderer, prepare) { await this.one.load(); dress(this.one.h); this.one.paint(renderer); this.one.h.root.traverse(m => { m.frustumCulled = false; }); await prepare(this.car); this.scene.add(this.car); this.car.visible = false; return this; }
  /** Gives the part for one shot: a score of docs/HEAD-MOTION.md whose places are points of the car; `road` is always there. move: metres the eyes are elsewhere than usual. hands: 'wheel', or a function of the second that gives both wrists. */
  play({ places = {}, move = [0, 0, 0], hands = 'wheel', recline = .16, high = .36, seed = 1, ...score } = {}) {
    const eyes = this.at.eyes.map((v, i) => v + move[i]); Object.assign(this, { hands, high, seed, lean: recline, score: { look: [[-9, 'road']], ...score, places: { road: [eyes[0], eyes[1] - .05, -30], ...places } } });
    this.part = null; this.seat.position.set(0, 0, 0); this.seat.rotation.set(recline, 0, 0); this.show(0, 0); const p = this.car.worldToLocal(this.one.h.middle()); this.home = eyes.map((v, i) => v - p.getComponent(i)); this.seat.position.set(...this.home); this.part = null; return this;
  }
  own(p) { return this.one.drive.toOwn(this.car.localToWorld(new THREE.Vector3(...p)).toArray()); }
  wrists(t, steer) { if (typeof this.hands === 'function') return this.hands(t); const [x, y, z, r] = this.at.wheel, turn = clamp(steer * RATIO, -1.3, 1.3); return GRIPS.map(a => { const c = Math.cos(a - turn), q = Math.sin(a - turn); return [x + (r + .04) * c, y + r * q - .05, z + .065 - r * .4 * q]; }); }
  show(t, steer) {
    const { drive } = this.one; this.car.updateWorldMatrix(true, false); this.seat.updateWorldMatrix(true, false);
    if (!this.part) { const { places, ...score } = this.score; this.part = actor({ ...drive.score, seed: this.seed, wanders: false, arms: [[-9, 'wheel']], ...score, places: Object.fromEntries(Object.entries(places).map(([k, p]) => [k, { at: this.own(p), face: k !== 'road' }])) }); }
    drive.show(this.part, t, { seat: this.high, table: 0, seed: this.seed, more: { at: this.wrists(t, steer).map(p => this.own(p)) } });
  }
  /** Each picture. car: { x, y, z, yaw, pitch, roll } as it is drawn; body: its CarBody, whose forces sway the driver. */
  sit(t, car, body) {
    this.car.visible = true; this.car.position.set(car.x, car.y || 0, car.z); this.car.rotation.set(car.pitch || 0, -car.yaw, car.roll || 0); const side = clamp(body.side2 || 0, -11, 11), push = clamp(body.push2 || 0, -11, 9);
    this.seat.rotation.set(this.lean + push * .006, 0, side * .010); this.seat.position.set(this.home[0] - side * .004, this.home[1], this.home[2] + push * .003); this.car.updateMatrixWorld(true); this.show(t, body.wheels[0].steer);
  }
  dispose() { this.one.dispose(); this.car.removeFromParent(); }
}

/** Takes the triangles whose middle lies in a box out of a shape: [the rest, those]. */
function cut(g, [low, high]) {
  const whole = g.index ? g.toNonIndexed() : g, P = whole.attributes.position, lists = [[], []];
  for (let i = 0; i < P.count; i += 3) { const m = [0, 1, 2].map(k => (P.array[i * 3 + k] + P.array[i * 3 + 3 + k] + P.array[i * 3 + 6 + k]) / 3); lists[+m.every((v, k) => v > low[k] && v < high[k])].push(i, i + 1, i + 2); }
  return lists.map(L => { const o = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(whole.attributes)) { const d = new a.array.constructor(L.length * a.itemSize); L.forEach((v, i) => { for (let k = 0; k < a.itemSize; k++) d[i * a.itemSize + k] = a.array[v * a.itemSize + k]; }); o.setAttribute(n, new THREE.BufferAttribute(d, a.itemSize, a.normalized)); } o.computeBoundingBox(); o.computeBoundingSphere(); return o; });
}
/** How far a pane goes down, and where the front ones are: the neighbour's and the driver's. */
const SILL = .42, PANES = { pane: [[.45, .85, -.75], [1.2, 1.5, .42]], door: [[-1.2, .85, -.75], [-.45, 1.5, .42]] };
/** The car of one rival, drawn by itself, with room for a Driver. `window`, `door`: how far the pane of the neighbour and that of the driver are let down, 0 to 1; `bare`: without the rest of its glass. */
export class RivalCar {
  constructor(stage, id) { this.stage = stage; this.id = id; this.window = this.door = 0; this.bare = false; }
  async load(prepare) {
    const T = this.stage.L.traffic.types.find(t => t.id === this.id), c = await tuned(T, RIVALS[2].kit), i = c.list.findIndex(p => p.slot === 'clear'), glass = c.list[i], move = c.animate; let rest = glass.geo;
    for (const [n, box] of Object.entries(PANES)) { let pane; [rest, pane] = cut(rest, box); c.list.push({ ...glass, geo: pane, joint: n }); c.joints[n] = { at: [0, 0, 0], parent: 'root' }; }
    c.list[i] = { ...glass, geo: rest, joint: 'glass' }; c.joints.glass = { at: [0, 0, 0], parent: 'root' }; c.animate = (J, t, s) => { move(J, t, s); J.pane.position.y = -SILL * this.window; J.door.position.y = -SILL * this.door; J.glass.position.y = this.bare ? -99 : 0; };
    this.home = new THREE.Group(); this.home.name = 'rival'; this.crowd = new DentCrowd(this.home, c, 1, T.L / 2, T.w); for (const m of this.crowd.meshes) { m.frustumCulled = false; if (m.tinted) m.setColorAt(0, this.crowd.col.set(0xffffff)); }
    await prepare(this.home); this.home.visible = false; this.stage.L.scene.add(this.home); return this;
  }
  /** Takes the place of the car that the traffic would draw. HUE chooses its number plate, the same in every shot. */
  step(t, { item, body }) { item.hidden = true; item.hue = HUE; item.state.empty = 1; item.dents = body.damage?.dents || null; this.home.visible = true; this.crowd.items = [item]; this.crowd.pose(t, true); }
}
