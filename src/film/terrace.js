import * as THREE from 'three';
import { H } from '../land.js';
import { load } from '../norrsken/load.js';
import { Daylight, hours } from '../norrsken/daylight.js';
import { FRAME, toOwn, toWorld } from '../norrsken/plan.js';
import { HOUSE } from '../norrsken/skin.js';
import { troupe } from './guests.js';
import { Lead } from './house_people.js';
import { track } from './track.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  RAD = Math.PI / 180;

let kept = null;
const roof = () => (kept ??= load().then(house => ({ house, daylight: new Daylight(house) })));

/** The house in the town has a plain roof of its own (src/models/_norrsken_roof.js) with the same things at the same places. While a shot shows this one, a hole the size of a box is cut there into the materials of that house; its other half keeps its roof. ground: the height of the house in the town. Gives back what undoes it. */
function hole(L, ground) {
  const [c, s] = [Math.cos(FRAME.yaw), Math.sin(FRAME.yaw)],
    side = (nx, nz, x, z) => { const [a, b] = toWorld(x, z); return new THREE.Plane().setFromNormalAndCoplanarPoint(V(nx * c - nz * s, 0, nx * s + nz * c), V(a, 0, b)); },
    planes = [side(-1, 0, 1.1, 0), side(1, 0, 101, 0), side(0, -1, 0, -0.5), side(0, 1, 0, 27.6), new THREE.Plane(V(0, -1, 0), ground + 19.505), new THREE.Plane(V(0, 1, 0), -ground - 25)],
    had = new Map(),
    was = L.renderer.localClippingEnabled,
    mark = L.world.marks.find(m => m.id === 'norrsken_house');
  if (!mark?.near) throw new Error('film terrace: the house does not stand in the town; let the camera see it, or raise marks.max');
  mark.near.traverse(o => {
    for (const m of [].concat(o.material ?? [])) {
      if (m.isShaderMaterial || had.has(m)) continue;
      had.set(m, [m.clippingPlanes, m.clipIntersection, m.clipShadows]);
      Object.assign(m, { clippingPlanes: planes, clipIntersection: true, clipShadows: true });
    }
  });
  L.renderer.localClippingEnabled = true;
  return () => {
    for (const [m, [a, b, d]] of had) Object.assign(m, { clippingPlanes: a, clipIntersection: b, clipShadows: d });
    L.renderer.localClippingEnabled = was;
  };
}

/** o: { sun: [bearing, height] in degrees, as the shot's own; light: { day, lamp, sun, glow, room }: how bright, each a value or [[t, value], ...]; people, things: as in guests.js; lamps: [{ at, to, k: how strong, a value or [[t, value], ...], angle, color }, ...], film lamps for the faces; lead: Nerina, as in the stage `house` }. */
export async function terrace(L, o) {
  const { house, daylight } = await roof(),
    root = new THREE.Group(),
    [ox, oz] = [FRAME.x, FRAME.z],
    /** Up: a hair over the bare roof of the house in the town, which lies at the same height. */
    ground = H(ox, oz) + L.streets.height(ox, oz),
    up = ground + 0.015,
    mend = hole(L, ground),
    was = Object.fromEntries(['uDay', 'uLamp', 'uGlow', 'uRoom', 'uSunC', 'uSun', 'uShadeOn', 'tShade', 'uTime'].map(k => [k, HOUSE[k].value?.clone && k !== 'tShade' ? HOUSE[k].value.clone() : HOUSE[k].value]));
  const [az, el] = o.sun.map(v => v * RAD),
    d = V(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)),
    [c, s] = [Math.cos(FRAME.yaw), Math.sin(FRAME.yaw)];
  hours.terrace = { ...hours.golden, dir: [d.x * c + d.z * s, d.y, d.z * c - d.x * s] };
  house.group.position.set(0, 0, 0);
  house.group.rotation.set(0, 0, 0);
  daylight.beach.visible = false;
  daylight.sun(L.renderer, 'terrace');
  HOUSE.uShadeOn.value = 1;
  house.group.position.set(ox, up, oz);
  house.group.rotation.y = -FRAME.yaw;
  for (const [id, l] of house.levels) l.group.visible = id === 5 || id === 8;
  root.add(house.group);
  house.group.updateMatrixWorld(true);

  /** The game lifts what stands on the ground by the height of the land under it; a place here is told without that. */
  const frame = { at: ([x, y, z]) => { const [a, b] = toWorld(x, z); return [a, y + up - H(a, b), b]; }, yaw: FRAME.yaw },
    named = new Map(),
    lead = o.lead ? await new Lead(own(o.lead, frame), 0).load() : null;
  if (lead) { root.add(lead.root); named.set('nerina', lead); }
  const T = await troupe(o.people ?? [], o.things ?? [], { renderer: L.renderer, scene: root, named, frame });
  root.add(T.root);
  const lamps = (o.lamps ?? []).map(q => {
    const s = new THREE.SpotLight(q.color ?? 0xffd9b0, 1, 0, q.angle ?? 0.5, 1, 2);
    root.add(s, s.target);
    s.position.set(...frame.at(q.at));
    s.target.position.set(...frame.at(q.to));
    for (const v of [s.position, s.target.position]) v.y += H(v.x, v.z);
    return { s, k: track(q.k) };
  });
  const light = Object.fromEntries(Object.entries({ day: [1, 0.9, 0.85], lamp: 1, sun: [5, 3, 1.4], glow: 1.1, room: 0.5, ...o.light }).map(([k, v]) => [k, track(v)])),
    eye = new THREE.PerspectiveCamera(),
    spot = who => (Array.isArray(who) ? V(...frame.at(who)) : V(...frame.at([0, 0, 0])));
  root.userData.tick = t => {
    L.film.eye.at(t, eye);
    const [x, z] = toOwn(eye.position.x, eye.position.z);
    HOUSE.uEye.value.set(x, eye.position.y + (eye.userData.hold ?? 0) - up, z);
    HOUSE.uTime.value = t;
    HOUSE.uDay.value.fromArray(light.day(t));
    HOUSE.uSunC.value.fromArray(light.sun(t));
    HOUSE.uLamp.value = light.lamp(t);
    HOUSE.uGlow.value = light.glow(t);
    HOUSE.uRoom.value = light.room(t);
    for (const { s, k } of lamps) s.intensity = k(t);
    lead?.set(t, spot, eye.position);
    T.tick(t, eye.position);
  };
  root.dispose = () => {
    mend();
    T.free();
    lead?.free();
    house.group.removeFromParent();
    for (const [k, v] of Object.entries(was)) HOUSE[k].value = v;
  };
  return root;
}
/** What is written in metres of the house, in those of the world. */
function own(q, frame) {
  const at = v => t => frame.at(v(t)),
    way = v => t => { const [x, y, z] = v(t), [c, s] = [Math.cos(frame.yaw), Math.sin(frame.yaw)]; return [x * c - z * s, y, x * s + z * c]; },
    [x, y, z] = frame.at([q.at[0], q.y, q.at[1]]);
  return { ...q, at: [x, z], y, yaw: q.yaw + frame.yaw / RAD, hands: Object.fromEntries(Object.entries(q.hands ?? {}).map(([side, h]) => [side, { ...h, at: at(track(h.at)), palm: way(track(h.palm)), fingers: way(track(h.fingers)), ...(h.pole ? { pole: way(track(h.pole)) } : {}) }])) };
}
