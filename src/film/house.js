import * as THREE from 'three';
import { U } from '../data.js';
import { L as LIT } from '../light/chunks.js';
import { load } from '../norrsken/load.js';
import { Daylight, hours } from '../norrsken/daylight.js';
import { movingDoors } from '../norrsken/doors.js';
import { houseFront, pane } from '../norrsken/front.js';
import { DEEP, GROUND, LEVELS, LIFTS, level, revolve, toWorld, turned } from '../norrsken/plan.js';
import { inSight } from '../norrsken/sight.js';
import { mood } from '../norrsken/mood.js';
import { HOUSE } from '../norrsken/skin.js';
import { HouseFloors } from '../norrsken/walk.js';
import { alone } from './office.js';
import { Contact, RoomLight, Shadows, mirrorOf } from './house_light.js';
import { Extras, Fine, Lead, seatNear, thing } from './house_people.js';
import { clearGlass, gates as fineGates } from './house_gate.js';
import { pavement } from './house_things.js';
import { smooth, track } from './track.js';

const RAD = Math.PI / 180,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  STOREYS = LEVELS.filter(l => !l.hidden);
/** The storey an eye or a person at height y belongs to. */
export const storeyAt = y => (STOREYS.findLast(l => l.y <= y + 0.05) ?? STOREYS[0]).id;

let kept = null;
/** The house itself is read once, however many shots are filmed in it. */
const building = renderer =>
  (kept ??= load().then(house => {
    const floors = new HouseFloors(house.head.levels, 0),
      daylight = new Daylight(house),
      doors = movingDoors(house, floors);
    const shadows = new Shadows(renderer),
      hall = house.levels.get(0).group,
      { x, z0, z1 } = GROUND.gates,
      clear = clearGlass();
    for (const o of hall.children) if (o.name === 'gate' || o.name === 'reader' || (!o.isInstancedMesh && !o.material?.isShaderMaterial && Math.abs(o.position.x - x) < 0.6 && o.position.y < 1.3 && o.position.z > z0 - 0.1 && o.position.z < z1 + 0.1)) o.visible = false;
    doors.rotor.traverse(o => {
      if (o.material === pane) o.material = clear;
    });
    daylight.depth.dispose();
    daylight.depth = shadows.empty;
    house.shade = shadows.empty.depthTexture;
    house.group.add(daylight.sky);
    return { house, floors, daylight, doors, shadows };
  }));

/** The front towards the street belongs to the town: it is borrowed with its walls, its lettering and its glass, and given back. The hall itself stands behind it here, so the small hall it brings along stays dark. */
function borrowFront(L, scene) {
  const { group } = houseFront(L.streets),
    home = group.parent,
    was = [group.position.clone(), group.rotation.y],
    [wall, door, sign, glass, view] = group.children;
  group.position.set(revolve.x, 0, revolve.z);
  group.rotation.y = 0;
  scene.add(group);
  for (const o of [door, view, glass]) o.visible = false;
  return {
    group,
    wall,
    sign,
    back() {
      for (const o of [door, view, glass]) o.visible = true;
      group.position.copy(was[0]);
      group.rotation.y = was[1];
      home?.add(group);
      group.updateMatrixWorld(true);
    },
  };
}

/** Norrsken House as a stage of the film: the baked house of the game (src/norrsken) without the game's clock and player. Places are metres of the house as in tools/norrsken/views.mjs: x along the building, z = 0 the sea side, z = 27.4 the front door, y = 0 the floor of the hall. S.play: { hour, wet, floors, floor, players, props, crowd, doors, mirror, focus, build }: see docs/FILM.md. */
export async function house(L, S) {
  const q = S.play ?? {},
    back = alone(),
    keep = [U.uNight, U.uWet, U.uDay].map(u => [u, u.value]),
    { house, floors, daylight, doors, shadows } = await building(L.renderer),
    scene = new THREE.Scene(),
    film = L.film,
    len = film.len;
  U.uNight.value = U.uWet.value = 0;
  U.uDay.value = 1;
  LIT.lSh.value = new THREE.Vector4(0.5 / 3, 1 / 24, 1, 0);

  const cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 900),
    eyes = Array.from({ length: 49 }, (_, i) => {
      const t = (i / 48) * len;
      film.eye.at(t, cam);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      return { t, p: cam.position.clone(), view: new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)) };
    }),
    home = q.floor ?? storeyAt(eyes[0].p.y),
    shown = new Set(q.floors ?? eyes.flatMap(e => [...inSight(q.floor ?? storeyAt(e.p.y), e.p, e.view)]));

  const { like = q.hour ?? 'morning', ...own } = typeof q.hour === 'object' ? q.hour : {};
  hours.film = { ...hours[like], ...own };
  scene.add(house.group);
  house.group.updateMatrixWorld(true);
  for (const [id, l] of house.levels) l.group.visible = shown.has(id);
  daylight.sun(L.renderer, 'film');
  daylight.set(eyes[0].p, 'film', q.wet ?? 0);
  shadows.aim();
  Object.assign(L.finish.look, mood(home, eyes[0].p.x, eyes[0].p.z));

  const sky = daylight.sky.material.uniforms.sky,
    lights = new Map(),
    roomOf = id => {
      if (!lights.has(id)) lights.set(id, new RoomLight(house, id, sky));
      return lights.get(id);
    },
    undo = [],
    sun = new THREE.DirectionalLight(0xffffff, 1),
    shadow = sun.shadow;
  sun.castShadow = true;
  shadow.mapSize.set(2048, 2048);
  shadow.camera.left = shadow.camera.bottom = -3;
  shadow.camera.right = shadow.camera.top = 3;
  shadow.camera.near = 0.5;
  shadow.camera.far = 24.5;
  shadow.bias = -0.0005;
  shadow.normalBias = 0.012;
  shadow.camera.updateProjectionMatrix();
  scene.add(sun, sun.target);
  for (const [id, l] of house.levels) for (const o of l.group.children) if (!o.isInstancedMesh && !o.material?.isShaderMaterial) undo.push(roomOf(level(id).hidden ? home : id).dress(o));

  const machines = shown.has(0) ? fineGates() : null;
  if (machines) {
    scene.add(machines.root);
    undo.push(roomOf(0).dress(machines.root));
  }

  const before = eyes.some(e => e.p.z > DEEP) || q.front ? borrowFront(L, scene) : null;
  if (before) {
    undo.push(roomOf(0).dress(before.wall), before.back);
    const ground = pavement(2, DEEP + 0.1, 46, DEEP + 26);
    undo.push(roomOf(0).dress(ground));
    scene.add(ground);
  }

  const Q = (q.players || []).map(p => {
      const floor = p.floor ?? home,
        { info } = house.levels.get(floor),
        s = p.seat && seatNear(info, p.seat),
        f = s?.name === 'sofa' ? 0.3 : 0;
      return { floor, q: s ? { ...p, at: [s.x + f * Math.sin(s.yaw), s.z - f * Math.cos(s.yaw)], yaw: s.yaw / RAD, sit: s.y - info.y } : p };
    }),
    height = (x, z, y) => floors.height(...toWorld(x, z), y),
    sound = Q.some(p => p.q.lines) ? await (await fetch('./data/film-voices-norrsken.json')).json() : {},
    players = await Promise.all(Q.map(p => new (p.q.who === 'nerina' ? Lead : Fine)(p.q, level(p.floor).y, height, len).load(L, sound)));
  players.forEach((p, i) => {
    undo.push(roomOf(Q[i].floor).dress(p.root));
    scene.add(p.root);
  });
  const named = new Map(players.map(p => [p.name, p])),
    lens = V();
  /** A place of the house, somebody by their name (their eyes), or the lens. */
  const spot = (who, t) => {
    if (typeof who === 'function') return spot(who(t), t);
    if (Array.isArray(who)) return V(...who);
    if (who === 'lens') return lens;
    const p = named.get(who);
    if (!p) throw new Error('film house: nobody called ' + who);
    return p.eyes();
  };

  const props = (q.props || []).map(o => {
    const mesh = thing(o.thing, o),
      at = Array.isArray(o.at?.[0]) ? o.at : null,
      m = at ? new THREE.InstancedMesh(mesh.geometry, mesh.material, at.length) : mesh;
    if (at) {
      const M = new THREE.Matrix4();
      at.forEach(([x, y, z, yaw = 0], i) => m.setMatrixAt(i, M.makeRotationY(-yaw * RAD).setPosition(x, y, z)));
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
    } else if (typeof o.at !== 'function') {
      m.position.set(...o.at);
      m.rotation.set(...(o.turn ?? [0, -(o.yaw ?? 0) * RAD, 0]), 'YXZ');
    }
    if (o.size) m.scale.setScalar(o.size);
    const y = typeof o.at === 'function' ? o.at(0)[1] : at ? at[0][1] : o.at[1];
    undo.push(roomOf(o.floor ?? storeyAt(y)).dress(m));
    scene.add(m);
    return { o, m };
  });
  const parts = await Promise.all((q.build || []).map(f => f({ L, scene, house, room: roomOf(home), roomOf, players, named, THREE })));
  for (const p of parts) if (p?.root) scene.add(p.root);

  const spots = players.map(p => p.where),
    clear = (x, z, y) => !eyes.some(e => Math.abs(e.p.y - y - 1.2) < 1.4 && Math.hypot(e.p.x - x, e.p.z - z) < 1) && !spots.some(w => [0, 0.25, 0.5, 0.75, 1].some(k => { const p = w(k * len); return Math.abs(p.y - y) < 1 && Math.hypot(p.x - x, p.z - z) < 0.85; })) && !(q.crowd?.keep || []).some(([a, b, r]) => Math.hypot(a - x, b - z) < r),
    people = L.traffic.people,
    extras = q.crowd && people?.crowd ? new Extras(people, house, [...shown].filter(id => id < 8), q.crowd === 1 ? {} : q.crowd, clear, eyes.map(e => e.p)) : null;
  if (extras) {
    scene.add(extras.crowd);
    undo.push(roomOf(home).dress(extras.crowd), () => extras.free());
  }
  const contact = new Contact();
  scene.add(contact);
  for (const o of [sun, sun.target, ...players.map(p => p.root), ...props.map(p => p.m), ...(extras ? [extras.crowd] : [])]) shadows.add(o);

  const D = q.doors ?? {},
    turnOf = typeof D.turn === 'function' ? D.turn : track(D.turn ?? [[0, 20], [len, 20 + 26 * len]], [1, 1]),
    gates = (D.gates ?? []).map(([lane, tap, open = tap + 0.15, shut = 1e9]) => ({ g: floors.gates[lane], tap, open, shut })),
    lifts = (D.lifts ?? []).map(([id, n, open, shut = 1e9]) => ({ id, lift: LIFTS[n - 1], open, shut }));
  const openAt = (t, a, b, d) => smooth((t - a) / d) * (1 - smooth((t - b) / d));

  const colour = V();
  function arrange(t, c) {
    lens.copy(c.position);
    HOUSE.uTime.value = t;
    daylight.show(c.position);
    for (const p of players) p.set(t, spot, lens);
    for (const p of players) p.set(t, spot, lens);
    extras?.set(t);
    for (const { o, m } of props) {
      if (typeof o.at === 'function') {
        const [x, y, z, yaw = 0] = o.at(t);
        m.position.set(x, y, z);
        m.rotation.y = -yaw * RAD;
      }
      m.visible = t >= (o.from ?? -9) && t < (o.to ?? 1e9);
    }
    for (const g of floors.gates) g.want = g.open = 0;
    for (const { g, tap, open, shut } of gates) {
      g.want = t >= tap && t < shut ? 1 : 0;
      g.open = openAt(t, open, shut, 0.36);
    }
    doors.update();
    machines?.set(
      floors.gates.map(g => {
        const own = gates.find(o => o.g === g && g.want);
        return { want: g.want, open: g.open, since: own ? t - own.tap : 9 };
      }),
      D.gates?.[0]?.[0] ?? 2
    );
    doors.rotor.rotation.y = turnOf(t) * RAD;
    for (const { id, lift, open, shut } of lifts) doors.open(id, lift, openAt(t, open, shut, 0.7));
    contact.count = 0;
    HOUSE.uBody.value.forEach((b, i) => {
      const p = players[i]?.where(t);
      if (p && players[i].root.visible) b.set(p.x, p.y, p.z, 1);
      else b.w = 0;
    });
    for (const p of players) p.tread(contact);
    for (const { o, m } of props) if (o.contact && m.visible) contact.put(m.position.x, m.position.y - o.contact[1], m.position.z, 0, o.contact[0], o.contact[0], 0.6);
    contact.done();
    for (const p of parts) p?.tick?.(t, c);
    const f = q.focus ? spot(q.focus, t) : players[0] ? spots[0](t) : c.position,
      y = q.focus ? f.y : players[0] ? f.y + 1 : f.y;
    sun.target.position.set(f.x, y, f.z);
    sun.position.set(f.x, y, f.z).addScaledVector(HOUSE.uSun.value, 12);
    sun.color.setRGB(...colour.copy(HOUSE.uSunC.value).multiplyScalar(Math.PI).toArray());
    shadows.draw(scene);
  }

  arrange(0, eyesAt(film, cam, 0));
  const first = players[0] ? spots[0](0) : null,
    place = q.mirror ?? (first ? [first.x, first.y + 1.5, first.z] : cam.position.toArray());
  for (const p of players) p.root.visible = false;
  scene.updateMatrixWorld(true);
  const env = mirrorOf(L.renderer, scene, place);
  scene.environment = env.texture;
  scene.environmentIntensity = 1;
  let steel = null;
  if (machines && q.steel) {
    const [t, ...at] = q.steel;
    arrange(t, eyesAt(film, cam, t));
    scene.updateMatrixWorld(true);
    machines.root.visible = false;
    for (const p of players) p.root.visible = false;
    steel = mirrorOf(L.renderer, scene, at, 512);
    machines.root.visible = true;
    machines.mirror(steel.texture);
  }

  return {
    scene,
    open: 1.15,
    players: named,
    floors,
    /** A place and a bearing of the house as the map of the city has them. */
    world: ([x, z, yaw = 0, v = 0]) => {
      const [a, b] = toWorld(x, z);
      return { x: a, z: b, yaw: turned(yaw * RAD), v };
    },
    arrange,
    check: () => faults({ film, cam, floors, players, len, gates, turning: !!D.turn }),
    dispose() {
      for (const p of parts) p?.free?.();
      for (const f of undo.reverse()) f();
      for (const p of players) p.free();
      for (const g of floors.gates) g.want = g.open = 0;
      doors.update();
      for (const { id, lift } of lifts) doors.open(id, lift, 0);
      for (const b of HOUSE.uBody.value) b.w = 0;
      env.dispose();
      steel?.dispose();
      shadow.dispose();
      for (const [u, v] of keep) u.value = v;
      scene.clear();
      back();
    },
  };
}
const eyesAt = (film, cam, t) => {
  film.eye.at(t, cam);
  cam.updateMatrixWorld(true);
  return cam;
};

/** Whether the way from a to b on the plan cuts the wall w. */
const cuts = (a, b, w) => {
  const side = (px, pz, qx, qz, x, z) => (qx - px) * (z - pz) - (qz - pz) * (x - px);
  return side(w.ax, w.az, w.bx, w.bz, ...a) * side(w.ax, w.az, w.bx, w.bz, ...b) < 0 && side(...a, ...b, w.ax, w.az) * side(...a, ...b, w.bx, w.bz) < 0;
};
/** What a viewer would notice: the lens or somebody through a wall, people inside one another, a lens in somebody's body. The wings of the revolving door let everybody through who turns with them. */
function faults({ film, cam, floors, players, len, gates, turning }) {
  const out = [],
    told = new Set(),
    say = (key, t, text) => {
      if (told.has(key)) return;
      told.add(key);
      out.push(`${t.toFixed(2)}s ${text}`);
    },
    [rx, rz] = toWorld(revolve.x, revolve.z),
    drum = w => turning && Math.hypot(w.ax - rx, w.az - rz) < 1.7 && Math.hypot(w.bx - rx, w.bz - rz) < 1.7,
    open = (w, t) => w.gate && gates.some(g => g.g === w && t > g.open + 0.1 && t < g.shut);
  let lens = null, take = null;
  const was = [];
  for (let i = 0; i <= len * 30; i++) {
    const t = i / 30,
      piece = film.eye.piece(t),
      p = eyesAt(film, cam, t).position,
      at = toWorld(p.x, p.z);
    if (piece !== take) {
      take = piece;
      lens = null;
      was.length = 0;
    }
    if (lens) for (const w of floors.walls) if (w.y0 < p.y && w.y1 > p.y && !drum(w) && !open(w, t) && cuts(lens, at, w)) say('lens', t, `the lens goes through a wall at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
    lens = at;
    const now = players.map(q => q.where(t));
    now.forEach((a, k) => {
      const q = players[k],
        name = q.name,
        b = toWorld(a.x, a.z),
        old = was[k];
      if (t < (q.q.from ?? -9) || t >= (q.q.to ?? 1e9)) return;
      if (Math.hypot(a.x - p.x, a.z - p.z) < 0.3 && p.y > a.y && p.y < a.y + 1.75) say('in' + k, t, `the lens stands in ${name}`);
      if (old) for (const w of floors.walls) if (w.y0 < a.y + 1 && w.y1 > a.y + 0.4 && !drum(w) && !open(w, t) && cuts(old, b, w)) say('wall' + k, t, `${name} goes through a wall at ${a.x.toFixed(1)}, ${a.z.toFixed(1)}`);
      was[k] = b;
      for (let j = 0; j < k; j++) if (Math.abs(now[j].y - a.y) < 1 && Math.hypot(now[j].x - a.x, now[j].z - a.z) < 0.38) say(`${j}-${k}`, t, `${name} and ${players[j].name} stand in one another`);
    });
  }
  return out;
}
