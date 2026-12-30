import * as THREE from 'three';
import { recorded } from './recorded.js';
import { Resident } from './resident.js';
import { lids } from './lids.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SIDES = ['L', 'R'];

/** A person of the library at a table, close to the lens, whose hands can lie on things. Everything of Resident, and:
 * lang and phrases of a line: its language, and [[from, to, words], ...] when it is spoken with pauses or not as it is written ("one hundred and forty four"): seconds from its start;
 * lids: 1 when the closed eyes of this person show stripes (lids.js); blink: seconds, at least 1.9 apart, or the later one falls out;
 * reach: { L, R }: functions of time -> [how far 0..1, place in the world, part of the hand that is to be there: 'wrist', 'palm' (where a hand holds things), 'tip' (of the index) or 'tips' (between index and ring finger)].
 * thumbs: { L, R }: functions of time -> [yaw, pitch, roll] of the thumb from its rest, as bend() of a head takes them.
 * An arm of the score without `on` keeps that place exactly, one with `on` is drawn to the table. */
export class Sitter extends Resident {
  async load(renderer) { await super.load(renderer); if (this.q.lids) lids(this.one.h); return this; }
  /** spot: (who or place, t) -> a point of the world; a point with `face: true` is somebody's face, and the eyes wander over it. */
  set(t, spot) {
    const { drive } = this.one, { q } = this, about = { seat: q.sit, table: q.sit ? .74 : 0, seed: q.seed };
    this.face.updateWorldMatrix(true, false); this.part ||= this.study(spot, about); for (const k of SIDES) if (q.thumbs?.[k]) this.one.h.bend(`${k} Finger0`, ...q.thumbs[k](t)); drive.show(this.part, t, about);
    const far = SIDES.map(k => q.reach?.[k]?.(t)); if (!far.some(r => r?.[0])) return;
    const free = far.map((_, i) => this.wrist(i)), goal = far.map(r => r?.[0] ? V(...drive.toOwn(r[1].toArray())) : null);
    for (let round = 0; round < 4; round++) drive.show(this.part, t, { ...about, more: { at: goal.map((g, i) => g && free[i].clone().lerp(this.wrist(i).add(g).sub(this.place(i, far[i][2])), far[i][0]).toArray()) } });
  }
  /** Where a part of the hand is now, in the person's own space. */
  place(i, part = 'wrist') { const own = p => V(...this.one.drive.toOwn(p.toArray())), k = SIDES[i]; return part === 'wrist' ? this.wrist(i) : own(part === 'palm' ? this.palm(k) : part === 'tip' ? this.tip(k, 1) : this.tip(k, 1).add(this.tip(k, 2)).add(this.tip(k, 3)).divideScalar(3)); }
  /** The score, told from where the eyes are while sitting: heads turn too far down when they are thought to be those of somebody who stands. */
  study(spot, about) {
    const { drive } = this.one, { q } = this, places = {}, look = q.look.map(([s, who, ...more], i) => { const p = spot(who, s); places['p' + i] = { at: drive.toOwn(p.toArray()), face: !!p.face }; return [s, 'p' + i, ...more]; });
    const score = { ...drive.score, seed: q.seed, wanders: false, places, look: [[-9, 'p0'], ...look], mood: q.mood || [], do: q.do || [], arms: q.arms || [], blink: q.blink || [], laugh: q.laugh || [], energy: q.energy ?? 1 };
    drive.show(recorded(score, this.lines), 0, about); const [a, b] = drive.score.eyes, M = drive.M, from = [0, 1, 2].map(r => [0, 1, 2].reduce((s, k) => s + M[60 + r * 4 + k] * (a[k] + b[k]) / 2, M[60 + r * 4 + 3]));
    return recorded({ ...score, from }, this.lines);
  }
  /** The wrist (0 left, 1 right) in the person's own space. */
  wrist(i) { const { M, body } = this.one.drive, h = i ? 13 : 9, j = body.J[h], o = h * 12; return V(...[0, 1, 2].map(r => M[o + r * 4] * j[0] + M[o + r * 4 + 1] * j[1] + M[o + r * 4 + 2] * j[2] + M[o + r * 4 + 3])); }
  /** The middle of the palm, where a hand holds things, in the world. */
  palm(side) { const { M } = this.one.drive, o = (side === 'R' ? 22 : 23) * 12; return this.face.localToWorld(V(M[o + 3], M[o + 7], M[o + 11])); }
  /** The tip of a finger in the world: 0 thumb, 1 index ... 4 little. */
  tip(side, finger) { const b = this.one.h.bones, last = b[`${side} Finger${finger}2`], before = b[`${side} Finger${finger}1`], a = V().setFromMatrixPosition(before.matrixWorld), c = V().setFromMatrixPosition(last.matrixWorld); return c.add(c.clone().sub(a).setLength(finger ? .020 : .026)); }
  /** Between the eyes, in the world. */
  middle() { return this.one.h.middle(); }
}
