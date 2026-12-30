import * as THREE from 'three';
import { angleTo, clamp, hash, lerp } from '../data.js';
import { Hero } from '../hero.js';
import { solve, lookTo } from '../hero/acts.js';
import { SIDE, turn, RELAX, FLAT, FIST, mixGrip } from '../hero/body.js';
import { INDEX } from '../hero/rig.js';
import { fabric } from '../hero/skin.js';
import { Feet } from '../play/feet.js';
import { draft, finish, gait, strideOf } from '../play/gait.js';
import { sit } from '../play/moves.js';
import { ARMS } from '../people/acting.js';
import { HOLD, GRIP, solve as crowdPose, stride } from '../people/pose.js';
import { things } from '../people/things.js';
import { HELD } from '../pigeon/held.js';
import { merge } from '../shapes.js';
import { Line, Player } from './player.js';
import { Resident } from './resident.js';
import { strike } from './keyart.js';
import { Ride, smooth, smoother, track } from './track.js';
import { mug, pass } from './house_things.js';

const RAD = Math.PI / 180,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  UP = V(0, 1, 0);

for (const k of ['coffee', 'sip', 'phone', 'call', 'folded', 'pocket', 'hip', 'strap', 'tray', 'table', 'lap']) ARMS[k] ??= { ...HOLD[k], g: GRIP[k] ?? GRIP.coffee };
ARMS.mug = { ...ARMS.coffee, g: [0.13, 0.46] };
/** Where a mug sits in the hand of somebody of the fine grade: its rim over the thumb, its handle away from the palm. m: 1 for the right hand, -1 for the left. */
const CUPPED = m => ({ by: [-0.014 * m, 0.03, -0.01], turn: [0, (-Math.PI / 2) * m, 0] });

/** The middle of a card between her thumb and the bent forefinger of the grip `card`, in the hand's own centimetres. */
export const PINCHED = [13.5, 3.47, -3.95];
/** How Nerina's fingers can close: angles of the three joints of each finger. */
export const GRIPS = {
  relax: RELAX,
  flat: FLAT,
  fist: FIST,
  push: mixGrip(FLAT, RELAX, 0.35),
  pinch: { thumb: [0.3, 0.28, 0.12, 0], index: [0.62, 0.3, 0.12, 0], middle: [0.7, 0.36, 0.16, 0], ring: [0.95, 0.8, 0.4, 0], little: [1.05, 0.9, 0.5, 0] },
  card: { thumb: [-0.1, -0.15, 0.1, 0.42], index: [0.62, 1.15, 0.45, 0], middle: [0.78, 1.2, 0.5, 0], ring: [0.95, 1.25, 0.5, 0], little: [1.05, 1.25, 0.5, 0] },
  mug: { thumb: [0.35, 0.3, 0.2, 0], index: [0.75, 0.85, 0.5, 0], middle: [0.8, 0.9, 0.55, 0], ring: [0.85, 0.95, 0.55, 0], little: [0.9, 1, 0.55, 0] },
};

/** Where somebody is at any second, from `at` and `yaw` or along `way`: { pts: [[x, z], ...], speed: a number or [[t, metres a second], ...], start: metres along it at second 0, from: the second they set off }, or a function of the second that gives [x, z]; with `yaw` as well, that is where they look while they stand. y: the floor, a number or a function of the second. */
export function standing(q, floor) {
  const y = typeof q.y === 'function' ? q.y : () => q.y ?? floor;
  if (!q.way) return t => ({ x: q.at[0], y: y(t), z: q.at[1], yaw: (q.yaw || 0) * RAD, v: 0, s: 0 });
  /** Whoever hardly moves goes on facing `yaw`, if the shot gives one: a drift of a centimetre must not turn them round. */
  const facing = (yaw, v) => {
    if (q.yaw === undefined) return yaw;
    const own = q.yaw * RAD,
      off = Math.atan2(Math.sin(yaw - own), Math.cos(yaw - own));
    return own + off * smooth((v - 0.25) / 0.5);
  };
  if (typeof q.way === 'function') {
    const h = 0.05;
    return t => {
      const [x, z] = q.way(t),
        [a, b] = q.way(t - h),
        [c, d] = q.way(t + h),
        v = Math.hypot(c - a, d - b) / 2 / h;
      return { x, y: y(t), z, yaw: facing(Math.atan2(c - a, b - d), v), v, s: 0 };
    };
  }
  const R = new Ride(q.way.pts, q.way.speed, null, { flat: 0.45, ...q.way }),
    from = q.way.from ?? 0;
  return t => {
    const u = t - from,
      s = u >= 0 ? R.dist(u) : R.dist(0) + R.v(0) * u,
      p = R.on(s),
      v = Math.max(0, R.v(Math.max(0, u)));
    return { x: p.x, y: y(t), z: p.z, yaw: facing(p.yaw, v), v, s };
  };
}

/** How many double steps somebody has gone at second t; far: metres of such a step at a speed. */
function steps(where, far) {
  const list = [0],
    h = 1 / 60;
  return t => {
    const k = Math.max(0, t) / h,
      i = Math.floor(k);
    while (list.length <= i + 1) {
      const v = where(list.length * h).v;
      list.push(list.at(-1) + (v > 0.05 ? (v * h) / far(v) : 0));
    }
    return list[i] + (list[i + 1] - list[i]) * (k - i);
  };
}

/** The way of somebody over the floors of the house, walked once in advance by the feet of the game (src/play/feet.js), which plant every sole on the ground or on its step. They go forward in time only; what they did is kept, so any moment can be asked for in any order. height(x, z, y): the floor under a place, nearest below somebody at y. Gives { y, D } at a second: the height she stands at and the draft for finish(). */
function trodden(where, height, until, seed) {
  const h = 1 / 120,
    from = -1.2,
    feet = new Feet(),
    rows = [];
  let p = where(from),
    y = p.y,
    cycle = 0;
  for (let t = from; t <= until + 2 * h; t += h) {
    const was = p.yaw;
    p = where(t);
    y = height(p.x, p.z, y) ?? y;
    if (p.v > 0.05) cycle += (p.v * h) / strideOf(p.v);
    const stand = y,
      D = draft({ t: t + seed, cycle, v: p.v });
    feet.settle(D, { x: p.x, z: p.z, yaw: p.yaw, y, v: p.v, spin: angleTo(was, p.yaw) / h, ground: (a, b) => height(a, b, stand) ?? stand }, h);
    rows.push({ y, D });
  }
  return t => {
    const k = clamp((t - from) / h, 0, rows.length - 1.001),
      i = Math.floor(k),
      u = k - i,
      { y, D: a } = rows[i],
      { y: to, D: b } = rows[i + 1],
      rise = to - y,
      body = a.body.map((v, j) => lerp(v, b.body[j] + (j === 1 ? rise : 0), u)),
      foot = s => ({ ...a.feet[s], ...Object.fromEntries(['x', 'y', 'z', 'lift', 'out', 'bend', 'slope'].map(n => [n, lerp(a.feet[s][n] ?? 0, (b.feet[s][n] ?? 0) + (n === 'y' ? rise : 0), u)])) });
    return { y, D: { ...a, body, feet: { L: foot('L'), R: foot('R') } } };
  };
}

const flat = g => (g.index ? g.toNonIndexed() : g),
  painted = g => {
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
    m.castShadow = m.receiveShadow = true;
    return m;
  };
/** A thing to hold or to put down: `mug`, `card`, anything of src/people/things.js or src/pigeon/held.js, or a function that makes a mesh. */
export function thing(name, q = {}) {
  if (typeof name === 'function') return name(THREE);
  if (name === 'mug') return mug(q);
  if (name === 'card') return pass();
  const known = things().find(o => o.id === name);
  if (!known && !HELD[name]) throw new Error('film house: nothing called ' + name);
  return painted(known ? known.geo : merge(HELD[name].parts().map(flat)));
}
const list = q => (q ? [].concat(q) : []);

/** Somebody of the fine grade (player.js) or of the library (resident.js, with `cast`), standing, walking a way or sitting, with things in their hands. */
export class Fine {
  constructor(q, floor) {
    this.q = { yaw: 0, look: [[0, [q.at?.[0] ?? 0, floor + 1.5, -50]]], ...q };
    this.where = standing(this.q, floor);
    this.name = q.name ?? q.cast ?? q.id;
  }
  async load(L, sound) {
    const { q } = this,
      p = this.where(0),
      at = { ...q, at: [p.x, p.z], y: p.y, yaw: p.yaw / RAD };
    if (q.cast) this.one = await new Resident(at, (q.lines || []).map(l => ({ ...l, sound: sound[l.id] }))).load(L.renderer);
    else {
      this.one = await new Player(at, (q.lines || []).map(l => new Line(l, sound[l.id]))).load();
      if (q.head) await (await import('../people/rocket.js')).crown(this.one.face, q.head, { renderer: L.renderer, ...q.crown });
      this.gone = steps(this.where, v => stride(v, this.one.face.d.b.H));
    }
    this.undress = q.outfit?.(this.one.face);
    this.root = this.one.face;
    this.held = list(q.holds).map(o => {
      const h = o.thing === 'mug' ? { ...CUPPED(o.side === 'L' ? -1 : 1), ...o } : o,
        mesh = thing(h.thing, h);
      mesh.matrixAutoUpdate = false;
      this.root.add(mesh);
      return { h, mesh };
    });
    return this;
  }
  eyes() {
    return this.q.cast ? this.root.position.clone().add(V(0, this.q.sit ? 1.2 : 1.6, 0)) : this.one.eye.clone();
  }
  set(t, spot) {
    const p = this.where(t),
      { q, one, root } = this;
    root.visible = t >= (q.from ?? -9) && t < (q.to ?? 1e9);
    root.position.set(p.x, p.y, p.z);
    root.rotation.y = -p.yaw;
    root.updateMatrixWorld(true);
    if (!q.cast) {
      one.q.yaw = p.yaw / RAD;
      one.face.eyes(one.eye);
      const go = smoother((p.v - 0.1) / 0.6);
      Object.assign(one.face.s, { go, v: p.v, run: p.v > 2.1 ? 1 : 0, ph: this.gone(t) % 1 });
    }
    one.set(t, spot);
    for (const { h, mesh } of this.held) {
      mesh.visible = root.visible && t >= (h.from ?? -9) && t < (h.to ?? 1e9);
      const o = (h.side === 'L' ? 23 : 22) * 12,
        m = one.face.M;
      mesh.matrix.set(m[o], m[o + 1], m[o + 2], m[o + 3], m[o + 4], m[o + 5], m[o + 6], m[o + 7], m[o + 8], m[o + 9], m[o + 10], m[o + 11], 0, 0, 0, 1);
      if (h.turn || h.by) mesh.matrix.multiply(new THREE.Matrix4().compose(V(...(h.by || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(h.turn || [0, 0, 0]), 'YXZ')), V(1, 1, 1)));
    }
  }
  /** The dark under both soles. */
  tread(contact) {
    if (this.q.cast || !this.root.visible) return;
    const { M, d } = this.root,
      y = this.root.position.y;
    for (const i of [16, 20]) {
      const at = k => V(...[0, 4, 8].map(r => M[k * 12 + r] * d.b.J[k][0] + M[k * 12 + r + 1] * d.b.J[k][1] + M[k * 12 + r + 2] * d.b.J[k][2] + M[k * 12 + r + 3])).applyMatrix4(this.root.matrixWorld),
        a = at(i),
        b = at(i + 1);
      sole(contact, a, b, y, Math.min(a.y - d.b.J[i][1], b.y - d.b.J[i + 1][1]) - y);
    }
  }
  free() {
    for (const { mesh } of this.held) mesh.removeFromParent();
    this.undress?.();
    this.one.face.dispose();
  }
}
/** One sole on the floor: a its ankle, b the joint of its toes, up how far it is lifted. */
function sole(contact, a, b, y, up) {
  const m = a.clone().lerp(b, 0.62),
    l = Math.max(0, up);
  contact.put(m.x, y, m.z, Math.atan2(b.x - a.x, a.z - b.z), 0.08 + l * 0.35, 0.19 + l * 0.3, 0.8 / (1 + l * 16) ** 2);
}

/** Nerina, the lead, as in the first film (src/hero.js), but on her feet: she walks a way with her soles on the floor and on the steps of every stair, stands or sits. She keeps her clothes for herself, so that the street's own Nerina is never lit like a room. */
export class Lead {
  constructor(q, floor, height, len) {
    const where = standing(q, floor),
      way = q.way && q.y === undefined && q.sit === undefined ? trodden(where, height, len, q.seed ?? 0) : null;
    this.q = { ...q };
    this.name = q.name ?? 'nerina';
    this.where = way ? t => ({ ...where(t), y: way(t).y }) : where;
    this.way = way;
    this.height = way && height;
    this.gone = steps(where, strideOf);
    this.pose = typeof q.pose === 'function' ? q.pose : () => q.pose;
    this.seated = q.sit === undefined ? null : track(q.seated ?? 1);
    this.hands = Object.fromEntries(Object.entries(q.hands || {}).map(([s, h]) => [s, Object.fromEntries(Object.entries(h).map(([k, v]) => [k, typeof v === 'function' || k === 'grip' || k === 'point' || k === 'lean' ? v : track(v)]))]));
  }
  async load() {
    Lead.star ??= new Hero(null, undefined, fabric()).load('film');
    this.h = await Lead.star;
    this.root = this.h.root;
    this.h.show(true);
    this.held = list(this.q.holds).map(h => {
      const mesh = thing(h.thing, h);
      if (h.pinched) this.h.body.bones[INDEX['hand' + (h.side || 'R')]].add(mesh);
      else this.root.add(mesh);
      return { h, mesh };
    });
    return this;
  }
  eyes() {
    return this.h.eye();
  }
  /** The place of the palm of a hand in the world. */
  palm(s) {
    const H = SIDE[s],
      b = this.h.body.bones[INDEX['hand' + s]];
    return H.pt(6.3, 0.1, -3).sub(H.pt(0, 0, 0)).applyMatrix4(b.matrixWorld);
  }
  set(t, spot, lens) {
    const { q, h, root } = this,
      p = this.where(t);
    root.visible = t >= (q.from ?? -9) && t < (q.to ?? 1e9);
    root.position.set(p.x, p.y, p.z);
    root.rotation.set(0, -p.yaw, 0);
    const u = t + (q.seed ?? 0),
      P = this.seated ? sit(u, this.seated(t), q.sit) : this.way ? finish(this.way(t).D) : gait({ t: u, cycle: this.gone(t), v: p.v });
    root.updateMatrixWorld(true);
    const own = v => root.worldToLocal(v),
      way = v => V(...v).applyQuaternion(root.quaternion.clone().invert());
    const pose = this.pose(t);
    if (pose) strike(P, pose, own(lens.clone()), lookTo);
    let first = true;
    for (const [a, who, body = 0.3, d = 0.4] of q.look || []) {
      const k = first ? 1 : smoother((t - a) / d);
      if (k > 0) lookTo(P, own(spot(who, t).clone()), k, body);
      first = false;
    }
    for (const [s, m] of [['L', -1], ['R', 1]]) {
      const a = this.hands[s];
      if (!a) continue;
      const k = a.k ? smooth(a.k(t)) : 1,
        H = SIDE[s],
        rest = P['hand' + s];
      if (k <= 0) continue;
      const lies = turn(H.d, H.n, way(a.fingers(t)).normalize(), way(a.palm(t))),
        off = a.point ? H.pt(...(a.point === 'card' ? PINCHED : a.point)).sub(H.pt(0, 0, 0)).applyQuaternion(lies) : V(),
        to = { p: own(V(...a.at(t))).sub(off), q: lies, pole: a.pole ? way(a.pole(t)) : V(m * 0.6, -0.8, 0.5).applyQuaternion(P.chest), grip: GRIPS[a.grip] ?? a.grip ?? RELAX, lift: 0 };
      const joint = V(m * 0.17, 0.46, 0).applyQuaternion(P.chest).add(P.hip),
        arm = to.p.clone().sub(joint).clampLength(0, 0.98 * (H.la + H.lf) + (a.lean ?? 0.12));
      to.p.copy(joint).add(arm);
      if (k >= 1) P['hand' + s] = to;
      else P['hand' + s] = { ...to, p: rest.p.clone().lerp(to.p, k), q: k > 0.35 ? to.q : null, pole: rest.pole.clone().lerp(to.pole, k), grip: mixGrip(rest.grip || RELAX, to.grip, k) };
    }
    h.wind(t, (q.wind ?? 0.15) * 11);
    solve(h.body, P);
    root.updateMatrixWorld(true);
    this.P = P;
    for (const { h: o, mesh } of this.held) {
      mesh.visible = root.visible && t >= (o.from ?? -9) && t < (o.to ?? 1e9);
      const s = o.side || 'R',
        H = SIDE[s];
      if (o.pinched) {
        mesh.position.copy(H.pt(...PINCHED)).sub(H.pt(0, 0, 0));
        mesh.quaternion.copy(turn(V(1, 0, 0), UP, H.d, H.t));
      } else {
        mesh.position.copy(own(this.palm(s))).add(way(o.by || [0, 0, 0]));
        mesh.rotation.set(...(o.turn || [0, 0, 0]), 'YXZ');
      }
    }
  }
  tread(contact) {
    if (!this.root.visible) return;
    for (const s of ['L', 'R']) {
      const at = n => V().setFromMatrixPosition(this.h.body.bones[INDEX[n + s]].matrixWorld),
        a = at('foot'),
        b = at('toe');
      const floor = this.height?.(b.x, b.z, this.root.position.y) ?? this.root.position.y;
      sole(contact, a, b, floor, Math.min(a.y - 0.096, b.y - 0.03) - floor);
    }
  }
  free() {
    for (const { mesh } of this.held) mesh.removeFromParent();
    this.root.removeFromParent();
  }
}

const SEATED = /^(taskchair|hallchair|barnchair|clubchair|redchair|orangechair|canechair|tanchair|sofa|wicker)$/,
  MEMBERS = ['student_f', 'office_man', 'polo_man', 'office_woman', 'student_m', 'boss_woman', 'linen_woman'],
  STAFF = [
    ['reception', 'office_woman', -90],
    ['barista', 'waiter', 0],
    ['barista2', 'student_f', 0],
    ['studio', 'runner_woman', -90],
    ['bar', 'waiter', 180],
  ];
/** The seat of the house nearest to a place on a storey: { x, y, z, yaw, name }. */
export const seatNear = (info, [x, z]) => info.seats.reduce((a, s) => (Math.hypot(s.x - x, s.z - z) < Math.hypot(a.x - x, a.z - z) ? s : a));

/** Simple people of the crowd in the background: those who sit at the tables as in the game, those who work there, and a list of the shot's own. Everything they do is a function of the second. */
export class Extras {
  /** o: { share: how much of the game's fourth of the seats is taken, staff: 0 leaves the counters empty, take, list: [{ id, at, yaw, seat, floor, L, R, has, way, gest }, ...] }; free(x, y, z): whether somebody may be there; eye: places of the lens over the shot */
  constructor(people, house, ids, o, free, eyes) {
    this.people = people;
    this.crowd = people.crowd;
    const street = { p: people.p, k: people.k, last: people.last };
    people.p = [];
    people.k = 1 + (o.take ?? 1) * 977;
    this.p = [];
    const add = (id, q, floor) => {
      const p = people.make({ id, x: q.at[0], z: q.at[1], y: floor.y, yaw: (q.yaw || 0) * RAD, mode: q.sit ? 'sit' : 'stand', sit: q.sit || 0, how: 'inside', home: [...q.at, 0] });
      if (!p) return;
      p.has = q.has || [];
      p.L = p.s0.L = q.L ?? null;
      p.R = p.s0.R = q.R ?? null;
      p.gest = q.gest ?? 0;
      p.nodding = q.nod ?? 0;
      p.where = standing(q, floor.y);
      p.gone = steps(p.where, v => stride(v, p.body.H));
      p.lod = Math.min(...eyes.map(e => Math.hypot(e.x - p.x, e.y - floor.y - 1.2, e.z - p.z)));
      this.p.push(p);
    };
    const seat = s => {
      const f = s.name === 'sofa' ? 0.3 : 0;
      return { at: [s.x + f * Math.sin(s.yaw), s.z - f * Math.cos(s.yaw)], yaw: s.yaw / RAD };
    };
    for (const id of ids) {
      const { info } = house.levels.get(id);
      if (o.staff !== 0) for (const [mark, who, yaw] of STAFF) if (info.marks[mark] && free(...info.marks[mark], info.y)) add(who, { at: info.marks[mark], yaw }, info);
      const chairs = info.seats.filter(s => SEATED.test(s.name)),
        n = Math.min(Math.floor((chairs.length / 4) * (o.share ?? 1)), 60);
      for (let i = 0; i < n; i++) {
        const s = chairs[Math.floor(((i + 0.45) * chairs.length) / n)],
          cup = s.name === 'hallchair';
        if (free(s.x, s.z, info.y)) add(MEMBERS[(i + id + 7) % MEMBERS.length], { ...seat(s), sit: s.y - info.y, L: cup ? 'coffee' : 'lap', R: 'lap', has: cup ? ['coffeeL'] : [], nod: s.name === 'taskchair' ? 0.24 : 0 }, info);
      }
    }
    for (const q of o.list || []) {
      const { info } = house.levels.get(q.floor ?? ids[0]),
        s = q.seat && seatNear(info, q.seat);
      add(q.id, s ? { L: 'lap', R: 'lap', ...q, ...seat(s), sit: s.y - info.y } : { ...q, at: q.at ?? q.way.pts[0] }, info);
    }
    Object.assign(people, street);
    this.home = this.crowd.parent;
    this.seen = this.crowd.visible;
    this.crowd.visible = true;
  }
  set(t) {
    const C = this.crowd;
    C.begin();
    for (const p of this.p) {
      const w = p.where(t),
        s = p.seed,
        k = t + 40 + s * 7,
        q = p.s0,
        glance = Math.sin(k * 0.31 + s) * Math.sin(k * 0.17 + s * 2),
        lod = p.lod < 9 ? 0 : p.lod < 30 ? 1 : 2;
      Object.assign(q, { ph: (p.gone(t) + hash(p.row, 3)) % 1, v: w.v, go: smooth((w.v - 0.1) / 0.5), t: k, look: 0.55 * glance, nod: p.nodding + 0.05 * Math.sin(k * 0.6), eye: 0.25 * Math.sin(k * 0.9 + s), eyeUp: 0, up: 1, gest: p.gest, twist: 0.1 * glance, sip: p.L === 'coffee' || p.R === 'coffee' ? smooth((Math.sin(k * 0.45 + s * 3) - 0.78) / 0.1) : 0, run: w.v > 2.1 ? 1 : 0, skew: 0, sit: p.sit, lean: p.C.lean || 0 });
      crowdPose(p.body, q, C.bonesOf(p.row));
      C.place(p.row, w.x, w.y, w.z, w.yaw, p.scale, p.wide, p.body.layer);
      C.add(C.main, p.body.lods[lod], p.row);
      C.add(C.dark, p.body.lods[lod ? 2 : 1], p.row);
      for (const h of p.has) {
        C.add(C.main, C.items[h], p.row);
        C.add(C.dark, C.items[h], p.row);
      }
      C.stand(p.row, p.body, clamp((34 - p.lod) / 10, 0, 1), p.sit, false);
    }
    C.end();
  }
  free() {
    for (const p of this.p) this.people.free.push(p.row);
    this.home?.add(this.crowd);
    this.crowd.visible = this.seen;
  }
}
