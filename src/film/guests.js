import * as THREE from 'three';
import { Contact } from './house_light.js';
import { ARMS } from '../people/head/motion.js';
import { Sitter } from './sitter.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  RAD = Math.PI / 180,
  CASTS = 5;

/** A hand round a mug of 83 mm: as `mug`, but the fingers close no further than its wall. */
ARMS.grasp = { ...ARMS.mug, on: undefined, c: [0, 1, 2, 3].map(i => [0.17 + 0.03 * i, 0.47 + 0.03 * i]) };

/** Where a group of people stands whose places are not those of the world: at: a place of theirs -> one of the world, yaw: how far they are turned, radians. */
const HERE = { at: p => p, yaw: 0 };

/** People and things that move by the second of the shot.
 *  list: [{ cast, at: [x, z], yaw, y, sit, look, mood, do, arms, blink, energy, lines, voice, reach, thumbs, from, to }, ...], as in Sitter: `look` takes places, 'lens', or functions of the second; reach: { L, R }: t -> [how far 0 to 1, [x, y, z], 'wrist' | 'palm' | 'tip' | 'tips'].
 *  things: [{ make: async () => object, at: t => [x, y, z], turn: t => [x, y, z] radians, from, to, shade: [radius, height over what it stands on] }, ...]. */
export async function troupe(list, things, { renderer, scene, named, frame = HERE }) {
  const root = new THREE.Group(),
    lens = V(),
    contact = new Contact(8 + list.length * 2 + things.length),
    sound = list.some(q => q.lines) ? await (await fetch('./data/film-voices-norrsken.json')).json() : {};
  const spot = (who, t) => {
    if (typeof who === 'function') return spot(who(t), t);
    if (who === 'lens') return Object.assign(lens.clone(), { face: true });
    if (Array.isArray(who)) return V(...frame.at(who));
    if (named?.get(who)) return Object.assign(named.get(who).eyes(), { face: true });
    throw new Error('film guests: nobody called ' + who);
  };
  const people = await Promise.all(
    list.map(async (q, i) => {
      const reach = q.reach && Object.fromEntries(Object.entries(q.reach).map(([k, f]) => [k, t => { const [far, at, part] = f(t); return far ? [far, V(...frame.at(at)), part] : [0]; }])),
        [x, y, z] = frame.at([q.at[0], q.y ?? 0, q.at[1]]),
        p = await new Sitter({ seed: 3 + i * 5, ...q, at: [x, z], y, yaw: q.yaw + frame.yaw / RAD, reach }, (q.lines || []).map(l => ({ ...l, sound: sound[l.id] }))).load(renderer);
      root.add(p.face);
      return { q, p, x, y, z };
    })
  );
  const goods = await Promise.all(things.map(async o => { const m = await o.make(); m.rotation.order = 'YXZ'; root.add(m); return { o, m }; }));
  root.traverse(o => { if (o.isInstancedMesh) o.userData.film = true; });
  contact.userData.film = true;
  scene.add(contact);
  return {
    root,
    people: people.map(o => o.p),
    /** eye: the place of the lens in the world. */
    tick(t, eye) {
      if (eye) lens.copy(eye);
      contact.count = 0;
      for (const { q, p, x, y, z } of people) {
        p.face.visible = t >= (q.from ?? -9) && t < (q.to ?? 1e9);
        if (!p.face.visible) continue;
        p.set(t, spot);
        if (q.sit) continue;
        const a = q.yaw * RAD + frame.yaw;
        for (const s of [-1, 1]) contact.put(x + Math.cos(a) * 0.1 * s, y, z + Math.sin(a) * 0.1 * s, a, 0.09, 0.2, 0.75);
      }
      for (const { o, m } of goods) {
        m.visible = t >= (o.from ?? -9) && t < (o.to ?? 1e9);
        m.position.set(...frame.at(o.at(t)));
        const [a, b, c] = o.turn?.(t) ?? [0, 0, 0];
        m.rotation.set(a, b - frame.yaw, c);
        if (o.shade && m.visible) contact.put(m.position.x, m.position.y - o.shade[1], m.position.z, 0, o.shade[0], o.shade[0], 0.6);
      }
      contact.done();
    },
    free() {
      contact.removeFromParent();
      contact.dispose();
      for (const { p } of people) p.face.dispose();
    },
  };
}

/** A troupe in the stage `house`, lit by the room round it: for a shot's `build`. */
export const guests = (list, things = []) => async ({ L, scene, room, named }) => {
  const T = await troupe(list, things, { renderer: L.renderer, scene, named }),
    undress = room.dress(T.root);
  T.root.traverse(o => o.layers.enable(CASTS));
  return { ...T, tick: (t, camera) => T.tick(t, camera?.position), free() { undress(); T.free(); } };
};
