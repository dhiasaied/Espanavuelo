import * as THREE from 'three';
import { hash } from '../data.js';
import { GROUND } from '../norrsken/plan.js';
import { drawn } from './house_things.js';

const { gates: AT } = GROUND,
  STEP = 1.18,
  FIRST = AT.z0 + 0.1,
  /** Radius of the round post, height of the rail's top, places along the machine: post, reader, wings, end. */
  R = 0.085,
  TOP = 0.985,
  POST = -0.66,
  READER = -0.47,
  HINGE = 0.06,
  END = 0.7;
/** Where a card is held to open a lane: the middle of the reader's face. */
export const reader = lane => [AT.x + READER, TOP + 0.024, FIRST + STEP * (lane + 1)];

/** Clear glass for a lens close to it: nothing but what it mirrors, laid over what stands behind it. */
export const clearGlass = (o = {}) =>
  new THREE.MeshPhysicalMaterial({ color: 0, ior: 1.9, roughness: 0.03, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...o });

/** Fine scratches along the sheet; they draw lamps out into streaks. */
function brushed(w, h, n) {
  const t = drawn(
    w,
    h,
    (g, a, b) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, a, b);
      for (let i = 0; i < n; i++) {
        const v = hash(i, 1) > 0.5 ? 255 : 0;
        g.fillStyle = `rgba(${v},${v},${v},${0.02 + 0.06 * hash(i, 2)})`;
        g.fillRect(hash(i, 5) * a - a * 0.3, hash(i, 3) * b, a * (0.3 + 0.7 * hash(i, 6)), 0.6 + 1.1 * hash(i, 4));
      }
    },
    false
  );
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const stadium = (r, x0, x1) => {
  const s = new THREE.Shape(),
    c = 0.012;
  s.moveTo(x0, -r);
  s.lineTo(x1 - c, -r);
  s.quadraticCurveTo(x1, -r, x1, -r + c);
  s.lineTo(x1, r - c);
  s.quadraticCurveTo(x1, r, x1 - c, r);
  s.lineTo(x0, r);
  s.absarc(x0, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  return s;
};
const laid = (shape, y, depth, bevel = 0.0025) => new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 40 }).translate(0, 0, bevel).rotateX(-Math.PI / 2).translate(0, y, 0);
const LAMP = { wait: [3.1, 1.25, 0.28], yes: [0.12, 3.1, 0.75] };

/** The gates of the house for a lens at arm's length, after the photographs of the hall: a round post of brushed steel, a rail on it, smoked glass under the rail, black readers, two clear wings a lane that swing out of the way. They stand in the places of the game's own boxes, which hide. */
export function gates() {
  const root = new THREE.Group(),
    scratch = brushed(512, 512, 5200),
    along = scratch.clone();
  scratch.repeat.set(1, 3);
  along.repeat.set(1.4, 9);
  along.needsUpdate = true;
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xc9c7c2, metalness: 1, roughness: 0.42, roughnessMap: scratch, bumpMap: scratch, bumpScale: 0.12 }),
    rail = new THREE.MeshPhysicalMaterial({ color: 0xc4bfb6, metalness: 1, roughness: 0.4, roughnessMap: along, bumpMap: along, bumpScale: 0.1 }),
    inner = new THREE.MeshStandardMaterial({ color: 0x8f9a99, metalness: 0.8, roughness: 0.4 }),
    dark = new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: 0.6 }),
    smoked = new THREE.MeshPhysicalMaterial({ color: 0x0a0d0d, roughness: 0.04, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }),
    black = new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04 }),
    clear = clearGlass(),
    edge = new THREE.MeshStandardMaterial({ color: 0xb9dccf, roughness: 0.18, transparent: true, opacity: 0.8 }),
    M = new THREE.Matrix4(),
    five = [0, 1, 2, 3, 4],
    each = (g, m, places = five, order = 0) => {
      const o = new THREE.InstancedMesh(g, m, places.length);
      places.forEach((i, k) => o.setMatrixAt(k, M.makeTranslation(AT.x, 0, FIRST + STEP * i)));
      o.castShadow = o.receiveShadow = true;
      o.renderOrder = order;
      o.frustumCulled = false;
      root.add(o);
      return o;
    },
    box = (x0, y0, z0, x1, y1, z1) => new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  each(new THREE.CylinderGeometry(R, R, TOP - 0.046, 96, 1, true).translate(POST, (TOP - 0.046) / 2, 0), steel);
  each(new THREE.CylinderGeometry(R - 0.004, R - 0.004, 0.006, 64, 1, true).translate(POST, TOP - 0.044, 0), dark);
  each(laid(stadium(R + 0.002, POST, END), TOP - 0.041, 0.041), rail);
  each(laid(stadium(R - 0.012, POST, END - 0.01), TOP - 0.05, 0.012, 0.001), dark);
  each(box(POST + 0.04, 0, -R + 0.006, END, 0.065, R - 0.006), rail);
  each(box(END - 0.045, 0.065, -R + 0.004, END, TOP - 0.04, R - 0.004), rail);
  for (const z of [-1, 1]) each(box(POST + 0.08, 0.065, z * (R - 0.014) - 0.004, END - 0.045, TOP - 0.05, z * (R - 0.014) + 0.004), smoked, five, 6);
  each(box(HINGE - 0.055, 0.065, -0.05, HINGE + 0.055, TOP - 0.05, 0.05), inner);
  for (const x of [-0.24, 0.38]) each(box(x - 0.012, 0.065, -0.012, x + 0.012, TOP - 0.05, 0.012), inner);
  for (const z of [-1, 1]) each(new THREE.CylinderGeometry(0.011, 0.011, 0.84, 20).translate(HINGE, 0.51, z * (R + 0.006)), rail);

  const face = drawn(512, 512, (g, w) => {
      g.fillStyle = '#070809';
      g.fillRect(0, 0, w, w);
      g.strokeStyle = '#d9dde0';
      g.lineCap = 'round';
      g.lineWidth = 15;
      for (const r of [44, 82, 120]) {
        g.beginPath();
        g.arc(w * 0.4, w / 2, r, -0.72, 0.72);
        g.stroke();
      }
    }),
    top = new THREE.MeshPhysicalMaterial({ map: face, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.03 }),
    plate = new THREE.Shape(),
    [w, c] = [0.05, 0.016];
  plate.moveTo(-w + c, -w);
  plate.lineTo(w - c, -w);
  plate.absarc(w - c, -w + c, c, -Math.PI / 2, 0);
  plate.lineTo(w, w - c);
  plate.absarc(w - c, w - c, c, 0, Math.PI / 2);
  plate.lineTo(-w + c, w);
  plate.absarc(-w + c, w - c, c, Math.PI / 2, Math.PI);
  plate.lineTo(-w, -w + c);
  plate.absarc(-w + c, -w + c, c, Math.PI, Math.PI * 1.5);
  const readers = five.slice(1);
  each(laid(plate, TOP, 0.022, 0.003).translate(READER, 0, 0), black, readers);
  each(new THREE.PlaneGeometry(0.05, 0.05).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(READER, TOP + 0.0224, 0), top, readers).castShadow = false;
  each(laid(plate, TOP, 0.022, 0.003).translate(0.44, 0, 0), black, readers);

  const lanes = [0, 1, 2, 3].map(i => {
    const lamp = new THREE.MeshBasicMaterial(),
      ring = new THREE.Mesh(new THREE.TorusGeometry(0.0375, 0.0021, 12, 96).rotateX(Math.PI / 2), lamp);
    ring.position.set(...reader(i)).y = TOP + 0.0222;
    root.add(ring);
    const wings = [-1, 1].map(side => {
      const long = (STEP - 2 * R) / 2 - 0.022,
        s = new THREE.Shape(),
        hinge = new THREE.Group();
      s.moveTo(0, 0.14);
      s.lineTo(long - 0.1, 0.14);
      s.bezierCurveTo(long - 0.01, 0.16, long, 0.3, long, 0.53);
      s.bezierCurveTo(long, 0.76, long - 0.01, 0.9, long - 0.1, 0.92);
      s.lineTo(0, 0.92);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelOffset: -0.001, bevelSegments: 2, curveSegments: 28 }).translate(0, 0, -0.004),
        leaf = new THREE.Mesh(g, [clear, edge]);
      leaf.renderOrder = 7;
      leaf.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2;
      hinge.position.set(AT.x + HINGE, 0, FIRST + STEP * (i + (side < 0 ? 0 : 1)) - side * (R + 0.006));
      hinge.add(leaf);
      root.add(hinge);
      return { hinge, side };
    });
    return { lamp, wings };
  });
  const glow = new THREE.PointLight(0xffffff, 0, 0.45, 1);
  root.add(glow);
  return {
    root,
    glow,
    /** states: for each lane { want, open, since }: is the lamp green, how far are the wings, seconds since it turned. near: the lane whose reader lights up what is round it. */
    set(states, near) {
      lanes.forEach(({ lamp, wings }, i) => {
        const { want, open, since = 9 } = states[i],
          k = want ? 1 + 1.4 * Math.exp(-since * 9) : 0.75;
        lamp.color.setRGB(...LAMP[want ? 'yes' : 'wait']).multiplyScalar(k);
        for (const { hinge, side } of wings) hinge.rotation.y = -side * open * 1.52;
        if (i !== near) return;
        glow.position.set(...reader(i)).y += 0.05;
        glow.color.copy(lamp.color);
        glow.intensity = (want ? 0.022 : 0.01) * k;
      });
    },
    mirror(env) {
      root.traverse(o => {
        for (const m of [].concat(o.material ?? [])) if (m.isMeshStandardMaterial) m.envMap = env;
      });
    },
  };
}
