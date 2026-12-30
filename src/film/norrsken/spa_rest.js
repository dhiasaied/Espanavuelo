import * as THREE from 'three';
import { SANS } from '../../type.js';
import { hash } from '../../data.js';
import { Hero } from '../../hero.js';
import { carry, solve } from '../../hero/acts.js';
import { Face } from '../../hero/face.js';
import { fabric } from '../../hero/skin.js';
import { colours, swimwear } from '../../norrsken/swimwear.js';
import { gait } from '../../play/gait.js';
import { rbox } from '../../shapes.js';
import { drawn } from '../house_things.js';
import { mug } from '../mug.js';
import { smooth } from '../track.js';

const RAD = Math.PI / 180,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));

/** Somebody of the game in the swimwear of the game. */
async function bather(L, person, colour) {
  const hero = new Hero(null, { person }, fabric());
  hero.face = await new Face(hero, person).load();
  const suit = await swimwear(hero, undefined, colours[colour]);
  suit.wear(true);
  hero.face.renderer = L.renderer;
  return {
    hero,
    suit,
    free() {
      suit.dispose();
      hero.face.dispose();
      hero.skel.dispose();
      hero.root.removeFromParent();
      const { body } = hero.fabric;
      for (const x of [body.map, body.normalMap, body]) x?.dispose();
    },
  };
}

/** Hair out of the pool: darker, in heavier strands and closer to the head; and lids that are skin, not the painted lashes of an open eye drawn out over them. The answer: how far the left and the right eye are shut. */
function damp(hero) {
  const { skin, hair } = hero.face.h.parts,
    lids = { value: new THREE.Vector2(1, 1) },
    close = /* glsl */ `
vec3 heavy(vec3 p) { const vec3 c = vec3(0., .033, .094); vec3 d = p - c; float low = .018 - p.z * .16 - p.y, l = length(d / vec3(.100, .104, .122)); if (low > 0.) l = max(1., length(d.xz / vec2(.095, .115)) / (1. + low * 7.)); return c + d / max(1., mix(1., l, .72)); }`,
    wrap = (m, key, vertex, fragment) => {
      const was = m.onBeforeCompile;
      m.customProgramCacheKey = () => key;
      m.onBeforeCompile = (s, r) => {
        was.call(m, s, r);
        s.uniforms.uLids = lids;
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>${close}`).replace('#include <skinning_vertex>', `${vertex}\n#include <skinning_vertex>`);
        s.fragmentShader = `uniform vec2 uLids;\n${s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n${fragment}`)}`;
      };
      m.needsUpdate = true;
    },
    dark = k => `{ float grey = dot(diffuseColor.rgb, vec3(.3, .59, .11)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(grey), pow(max(diffuseColor.rgb, 0.), vec3(1.12, 1.16, 1.20)), .82) * .66, ${k}); }`;
  if (hair) wrap(hair.material, 'spaCards', 'transformed = heavy(transformed);', dark('1.'));
  wrap(skin.material, 'spaSkin', 'transformed = heavy(transformed);', `${dark('smoothstep(.05, .4, texture2D(tMask, vMapUv).g)')}
    { vec2 e = vec2(abs(vCanon.x) - .0315, vCanon.y - .0375) / vec2(.0185, .0088); float k = smoothstep(1.15, .55, length(e)) * (vCanon.x < 0. ? uLids.x : uLids.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.46, .245, .175), k * .8); }`);
  return lids.value;
}

/** Flat on the back of the couch, which leans by so many degrees; high: the seat above the floor. Everything as in spa.js of the game, but still. */
function lying(t, high, lean, { turn = 0, nod = 0, tip = 0 } = {}) {
  const breath = Math.sin(t * 1.35),
    pose = carry(gait({ t: 1 }), new THREE.Matrix4().makeRotationX((90 - lean) * RAD));
  pose.hip.set(0, high + 0.15, 0);
  pose.chest.multiply(E(0.006 * breath, 0, 0));
  pose.head = pose.chest.clone().multiply(E(nod, turn, tip));
  for (const [s, m] of [['L', -1], ['R', 1]]) {
    const foot = pose['foot' + s],
      hand = pose['hand' + s];
    foot.p.set(m * 0.105, high + 0.1, -0.79);
    foot.pole.set(m * 0.12, 1, -0.2);
    hand.p.set(m * 0.23, high + 0.16, -0.09);
    hand.pole.set(m * 0.5, -0.2, 0.4);
    hand.q = null;
  }
  return pose;
}

/** Nerina asleep in the warmth. q: { at: [x, y, z] of the couch's hip, lean, head: { turn, nod, tip }, wakes: the second in which one eye opens, colour }. */
export const nerina = q => async ({ L, room }) => {
  const { hero, suit, free } = await bather(L, 'nerina', q.colour ?? 'Cobalt'),
    { root } = hero,
    lids = damp(hero),
    undress = room.dress(root),
    { h } = hero.face,
    ahead = V();
  root.position.set(q.at[0], q.floor, q.at[2]);
  root.updateMatrixWorld(true);
  const high = (q.at[1] - q.floor) / root.scale.y;
  return {
    root,
    tick(t) {
      const open = smooth((t - q.wakes) / 0.13),
        pose = lying(t, high, q.lean, q.head);
      pose.face = { smile: q.smile ?? 0.42, crook: 0.05, brow: 0.12 * open, squint: 0, blink: 1, blinkR: 1 - open, look: [0, 0] };
      solve(hero.body, pose);
      ahead.set(0, -0.25, -3).applyMatrix4(h.skull.matrixWorld);
      lids.set(1, 1 - open);
      h.set({ eyeBlinkLeft: 1.04, eyeBlinkRight: 1.04 - 1.0 * open, eyeWideLeft: -0.24, eyeWideRight: -0.24 + 0.3 * open });
      h.look(ahead, open > 0 && q.sees ? ahead.clone().lerp(V(...q.sees), smooth((t - q.wakes - 0.1) / 0.1)) : ahead).tick();
    },
    free() {
      undress();
      free();
      suit.mesh.removeFromParent();
    },
  };
};

/** Somebody standing in the water a long way off. */
export const swimmer = q => async ({ L, room }) => {
  const { hero, free } = await bather(L, q.who ?? 'fp2', q.colour ?? 'Onyx'),
    undress = room.dress(hero.root);
  hero.root.position.set(...q.at);
  hero.root.rotation.y = -q.yaw * RAD;
  return {
    root: hero.root,
    tick(t) {
      hero.root.visible = t >= q.from && t < q.to;
      const pose = gait({ t: t * 0.6 + 2 });
      hero.kit.relax(pose, 0);
      pose.face = { ...pose.face, smile: 0.2 };
      solve(hero.body, pose);
    },
    free() {
      undress();
      free();
    },
  };
};

const W = 0.0665,
  H = 0.1375;
/** The face of the phone: the hour of the house in the dark, and the message as the game puts one on the screen. */
function message(c, w, h) {
  c.fillStyle = '#050608';
  c.fillRect(0, 0, w, h);
  c.beginPath();
  c.roundRect(w * 0.012, w * 0.012, w * 0.976, h - w * 0.024, w * 0.12);
  c.clip();
  const night = c.createLinearGradient(0, 0, 0, h);
  night.addColorStop(0, '#1b2740');
  night.addColorStop(1, '#0b1020');
  c.fillStyle = night;
  c.fillRect(0, 0, w, h);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#142f60';
  c.fillRect(w * 0.045, h * 0.24, w * 0.91, h * 0.5);
  c.fillStyle = '#ffffff';
  c.font = `500 ${w * 0.135}px ${SANS}`;
  c.fillText('Reception:', w / 2, h * 0.335);
  c.font = `700 ${w * 0.194}px ${SANS}`;
  c.fillText('144 mugs', w / 2, h * 0.485);
  c.fillText('for you.', w / 2, h * 0.61);
}

/** Her phone, face up, dark until it hums. q: { at, yaw, hum: second, to: the place it creeps to, in how many seconds }. */
export const phone = q => async ({ room }) => {
  const root = new THREE.Group(),
    body = new THREE.Mesh(rbox(0.0725, 0.1435, 0.0082, 0.0105, 0x17181c).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x24262b, roughness: 0.32, metalness: 0.6 })),
    map = drawn(1024, Math.round((1024 * H) / W), message),
    glass = new THREE.MeshPhysicalMaterial({ color: 0x050608, roughness: 0.3, specularIntensity: 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0 }),
    face = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), glass),
    glow = new THREE.PointLight(0x9fb8ff, 0, 0.7, 2);
  body.position.y = 0.0041;
  face.position.y = 0.00855;
  glow.position.y = 0.05;
  body.castShadow = body.receiveShadow = true;
  root.add(body, face, glow);
  const undress = room.dress(root),
    lit = face.material,
    from = V(...q.at),
    to = V(...q.to);
  /** Two long hums with a breath between them. */
  const hums = t => {
    const u = t - q.hum;
    return u < 0 ? 0 : u % 0.72 < 0.46 ? smooth((u % 0.72) / 0.03) * smooth((0.46 - (u % 0.72)) / 0.04) : 0;
  };
  const way = t => {
    let s = 0;
    for (let u = 0; u < Math.min(t - q.hum, q.seconds); u += 1 / 120) s += hums(q.hum + u) / 120;
    return Math.min(1, s / (q.seconds * 0.62));
  };
  return {
    root,
    tick(t) {
      const k = hums(t),
        i = Math.floor(t * 60);
      root.position.copy(from).lerp(to, way(t));
      root.position.x += k * (hash(i, 3) - 0.5) * 0.0011;
      root.position.z += k * (hash(i, 7) - 0.5) * 0.0011;
      root.rotation.y = -(q.yaw + way(t) * (q.turns ?? 0) + k * (hash(i, 5) - 0.5) * 0.9) * RAD;
      const on = smooth((t - q.hum) / 0.09);
      lit.emissiveIntensity = on * (q.bright ?? 1);
      glow.intensity = on * (q.glow ?? 0.012);
    },
    free() {
      undress();
      root.traverse(o => o.geometry?.dispose());
      map.dispose();
      glow.dispose();
    },
  };
};

/** A folded towel, soft and thick, with the hollow of a head in it. q: { at: its middle, size: [x, y, z], lean: degrees, dent: [x, z, how wide, how deep] }. */
export const towel = q => async ({ room }) => {
  const [w, h, d] = q.size,
    g = new THREE.SphereGeometry(1, 120, 80),
    P = g.attributes.position,
    p = V(),
    round = (v, k) => Math.sign(v) * Math.abs(v) ** k;
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i);
    const x = round(p.x, 0.36),
      z = round(p.z, 0.42),
      y = round(p.y, 0.62),
      layer = 1 - 0.03 * Math.abs(Math.cos(y * Math.PI * 1.5)) ** 6,
      [dx, dz, wide, deep] = q.dent,
      sag = y > 0 ? deep * Math.exp(-(((x * w) / 2 - dx) ** 2 + ((z * d) / 2 - dz) ** 2) / wide ** 2) : 0,
      fold = 0.0032 * Math.sin(x * 9 + Math.sin(z * 5) * 1.4) * (1 - Math.abs(y)) + 0.0022 * Math.sin(z * 21 + x * 3) * Math.abs(y);
    P.setXYZ(i, ((x * w) / 2) * layer + fold, (y * h) / 2 - sag + fold, ((z * d) / 2) * layer + fold);
  }
  g.computeVertexNormals();
  const loops = drawn(256, 256, (c, a) => {
      c.fillStyle = '#808080';
      c.fillRect(0, 0, a, a);
      for (let i = 0; i < 9000; i++) {
        c.fillStyle = hash(i, 1) < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.35)';
        c.beginPath();
        c.arc(hash(i, 2) * a, hash(i, 3) * a, 0.8 + 1.4 * hash(i, 4), 0, 7);
        c.fill();
      }
    }, false),
    m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0xe9e4da, roughness: 0.96, bumpMap: loops, bumpScale: 2.2, sheen: 0.5, sheenRoughness: 0.7, sheenColor: 0xfff4e4 }));
  loops.wrapS = loops.wrapT = THREE.RepeatWrapping;
  loops.repeat.set(14, 8);
  m.position.set(...q.at);
  m.rotation.set((q.lean ?? 0) * RAD, (q.yaw ?? 0) * RAD, 0);
  m.castShadow = m.receiveShadow = true;
  const undress = room.dress(m);
  return {
    root: m,
    free() {
      undress();
      loops.dispose();
    },
  };
};

/** The mug of Remotely on its foot. */
export const cup = q => async ({ room }) => {
  const root = await mug({ coffee: true });
  root.position.set(...q.at);
  root.rotation.y = q.yaw * RAD;
  return { root, free: room.dress(root) };
};

/** Lamps of the film beside the light of the bake: [{ p, at, colour, k, angle, reach, soft }]. */
export const lamps = list => async ({ THREE }) => {
  const root = new THREE.Group();
  for (const { p, at, colour = 0xffffff, k = 1, angle = 0.5, reach = 6, soft = 0.8, shade = 0 } of list) {
    const s = new THREE.SpotLight(colour, k, reach, angle, soft, 2);
    s.position.set(...p);
    s.target.position.set(...at);
    if (shade) {
      s.castShadow = true;
      s.shadow.mapSize.set(1024, 1024);
      s.shadow.camera.near = 0.1;
      s.shadow.bias = -0.0008;
      s.shadow.normalBias = 0.006;
      s.shadow.radius = 5;
    }
    root.add(s, s.target);
  }
  return { root, free: () => root.traverse(o => o.dispose?.()) };
};
