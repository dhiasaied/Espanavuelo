// People of the library (src/people/head/, docs/HEADS.md) who play a small part in the film: seated at a table or waiting. They live by a score of docs/HEAD-MOTION.md, which is a plain function of the shot's time, so any sliver of a frame can be asked for in any order.
import * as THREE from 'three';
import { LibraryPerson } from '../people/library.js';
import { ARMS, actor } from '../people/head/motion.js';
import { closeup } from './closeup.js';
const RAD = Math.PI / 180, SHUT = [[1.15, 1.45], [1.15, 1.45], [1.15, 1.45], [1.15, 1.45]];
/** A fist beside the head, back and fore: a score that goes from one to the other shakes it. */
ARMS.fistUp = { p: [.09, .20, .24], n: [-.5, 0, -.8], e: [.8, -1, .1], f: [-.1, 1, .05], c: SHUT }; ARMS.fistFore = { p: [.05, .13, .36], n: [-.5, .3, -.8], e: [.8, -1, .1], f: [-.1, .8, .5], c: SHUT };

export class Resident {
  /** q: { cast: name in src/people/head/looks.js, at: [x, z], y: height of the floor, yaw, sit: height of the seat (none: stands), seed, look: [[t, who or place], ...], mood, do, arms, blink: as in a score; energy: how wide the mouth goes; close: for a lens near by, what closeup() takes }. lines: what they say, [{ at, words }], with sound: { secs, loud } of each */
  constructor(q, lines = []) { this.lines = lines; this.q = { y: 0, sit: 0, seed: 1, ...q }; this.face = new THREE.Group(); this.face.position.set(q.at[0], this.q.y, q.at[1]); this.face.rotation.y = -q.yaw * RAD; this.one = new LibraryPerson(q.cast, this.face); this.face.dispose = () => { this.one.dispose(); this.face.removeFromParent(); }; }
  async load(renderer) { await this.one.load(); if (this.q.close) closeup(this.one.h, this.q.close); if (renderer) this.one.paint(renderer); this.one.h.root.traverse(m => { m.frustumCulled = false; }); return this; }
  /** The skin of the head at rest, told from the middle between the eyes: for things that lie on it and hang on h.skull. */
  skin() { const { h } = this.one, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(h.rest.slice(0, h.S.c.skin * 3), 3)); g.setIndex(new THREE.BufferAttribute(h.S.near, 1)); return g; }
  /** spot: where somebody or something is, as in Player: (who or place, t) -> a point of the world */
  set(t, spot) {
    const { q, one: { drive } } = this; this.face.updateWorldMatrix(true, false); if (!this.part) { const places = {}, look = q.look.map(([s, who], i) => { places['p' + i] = { at: drive.toOwn(spot(who, s).toArray()), face: who === 'him' }; return [s, 'p' + i]; }); this.part = actor({ ...drive.score, seed: q.seed, wanders: false, places, look: [[-9, 'p0'], ...look], mood: q.mood || [], do: q.do || [], arms: q.arms || [], blink: q.blink || [], say: this.lines.map(l => ({ at: l.at, text: l.words, lang: 'ca', seconds: l.sound.secs, energy: q.energy ?? 1, loud: u => l.sound.loud[Math.max(0, Math.min(l.sound.loud.length - 1, Math.round(u * 60)))] ?? 0 })) }); }
    drive.show(this.part, t, { seat: q.sit, table: q.sit ? .74 : 0, seed: q.seed });
  }
}
