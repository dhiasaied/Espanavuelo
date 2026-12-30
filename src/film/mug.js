import * as THREE from 'three';
import { SANS } from '../type.js';

/** Metres: how high the mug is, how far its wall and its handle stand from the middle. */
export const MUG = { high: .096, wide: .0415, handle: .071 };
const GLAZE = '#f6f3ec', INK = '#17171f', BLANK = [.01, .02];

/** The mark of the house, one unit across, with its middle at 0, 0. */
function mark(c) {
  c.fillStyle = INK; c.beginPath(); c.arc(0, 0, .5, 0, Math.PI * 2); c.fill();
  c.strokeStyle = GLAZE; c.lineWidth = .034; c.lineJoin = c.lineCap = 'round';
  c.beginPath(); c.moveTo(-.140, .188); c.lineTo(-.140, -.186); c.lineTo(.028, -.186); c.arc(.028, -.070, .116, -Math.PI / 2, Math.PI / 2); c.lineTo(-.140, .046);
  c.moveTo(-.140, -.186); c.lineTo(.142, .188); c.lineTo(-.140, .188); c.stroke();
}

/** What the wall wears, unrolled: the mark over the name, once on each side of the handle. */
function print(wide) {
  const canvas = document.createElement('canvas'), high = Math.round(wide * MUG.high / (Math.PI * 2 * MUG.wide)), c = canvas.getContext('2d'), metre = high / MUG.high;
  canvas.width = wide; canvas.height = high; c.fillStyle = GLAZE; c.fillRect(0, 0, wide, high); c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const middle of [.25, .75]) {
    c.save(); c.translate(middle * wide, high * .40); c.scale(.036 * metre, .036 * metre); mark(c); c.restore();
    c.font = `700 ${.0142 * metre}px ${SANS}`; c.fillStyle = INK; c.fillText('Remotely', middle * wide, high * .715);
  }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; map.wrapS = THREE.RepeatWrapping; return map;
}

/** Foot, wall, lip, inside: [from the middle, height] from below the foot to the middle of the floor inside. */
const WALL = [[0, .0024], [.0290, .0024], [.0300, 0], [.0335, 0], [.0372, .0020], [.0401, .0065], [.0413, .0130], [.0415, .0220], [.0415, .0480], [.0415, .0740], [.0413, .0900], [.0408, .0942], [.0396, .0958], [.0384, .0944], [.0378, .0900], [.0376, .0500], [.0372, .0160], [.0340, .0085], [.0250, .0060], [0, .0055]];
const PLAIN = [0, 2, 5, 8, 11, 12, 13, 16, 19], COFFEE = .080;

/** One shape for everything: x is the side of the handle, the print looks to +z and to -z, the foot stands on y 0. */
function shape(round, plain) {
  const P = [], U = [], I = [], rows = plain ? PLAIN.map(i => WALL[i]) : WALL, inside = plain ? 5 : 12;
  rows.forEach(([r, y], j) => { for (let i = 0; i <= round; i++) { const a = i / round * Math.PI * 2; P.push(Math.cos(a) * r, y, -Math.sin(a) * r); if (j > 1 && j < inside) U.push(i / round, y / MUG.high); else U.push(...BLANK); } });
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < round; i++) { const a = j * (round + 1) + i, b = a + round + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
  const way = new THREE.CatmullRomCurve3([[.0385, .0765], [.0500, .0785], [.0640, .0745], [.0705, .0600], [.0680, .0420], [.0570, .0280], [.0390, .0215]].map(([x, y]) => new THREE.Vector3(x, y, 0))), long = plain ? 8 : 40, across = plain ? 5 : 16, first = P.length / 3, side = new THREE.Vector3(0, 0, 1);
  for (let j = 0; j <= long; j++) { const at = way.getPointAt(j / long), out = way.getTangentAt(j / long).cross(side), flare = 1 + .28 * Math.abs(j / long * 2 - 1) ** 6; for (let i = 0; i <= across; i++) { const a = i / across * Math.PI * 2, x = Math.cos(a) * .0040 * flare, z = Math.sin(a) * .0066 * flare; P.push(at.x + out.x * x, at.y + out.y * x, z); U.push(...BLANK); } }
  for (let j = 0; j < long; j++) for (let i = 0; i < across; i++) { const a = first + j * (across + 1) + i, b = a + across + 1; I.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); seam(g, rows.length, round); return g;
}
/** The first and the last point of each ring are the same place: they share their normal, or a line would run down the wall. */
function seam(g, rows, round) {
  const N = g.attributes.normal; for (let j = 0; j < rows; j++) { const a = j * (round + 1), b = a + round, n = [0, 1, 2].map(k => N.getComponent(a, k) + N.getComponent(b, k)), l = Math.hypot(...n) || 1; for (const i of [a, b]) N.setXYZ(i, n[0] / l, n[1] / l, n[2] / l); }
}

const made = new Map();
/** Shape and glaze, made once for near and once for many. */
async function parts(fine) {
  if (!made.has(fine)) made.set(fine, (async () => {
    const map = print(fine ? 4096 : 1024), glaze = new THREE.MeshPhysicalMaterial({ map, roughness: .34, clearcoat: fine ? .7 : 0, clearcoatRoughness: .12 }), coffee = new THREE.MeshStandardMaterial({ color: 0x24130a, roughness: .12 }), drink = new THREE.CircleGeometry(.0378, fine ? 64 : 20).rotateX(-Math.PI / 2).translate(0, COFFEE, 0);
    return { wall: shape(fine ? 120 : 26, !fine), glaze, drink, coffee };
  })());
  return made.get(fine);
}

/** One mug for a close view, 11,000 triangles. The origin is under its foot, the handle at +x, the print on +z and -z. coffee: it is full. */
export async function mug({ coffee = false } = {}) {
  const { wall, glaze, drink, coffee: dark } = await parts(true), G = new THREE.Group(), body = new THREE.Mesh(wall, glaze); body.castShadow = body.receiveShadow = true; G.add(body);
  if (coffee) { const top = new THREE.Mesh(drink, dark); top.receiveShadow = true; G.add(top); }
  return G;
}

/** Many mugs in one draw call (two with coffee), 500 triangles each. places: [[x, y, z, yaw in radians, tilt about x], ...]; they are read once, a later move is setMatrixAt() on every child. */
export async function mugs(places, { coffee = false } = {}) {
  const { wall, glaze, drink, coffee: dark } = await parts(false), G = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
  for (const [shape, look] of [[wall, glaze], ...(coffee ? [[drink, dark]] : [])]) { const all = new THREE.InstancedMesh(shape, look, places.length); places.forEach(([x, y, z, yaw = 0, tilt = 0], i) => all.setMatrixAt(i, M.compose(at.set(x, y, z), Q.setFromEuler(E.set(tilt, yaw, 0)), one))); all.castShadow = shape === wall; all.receiveShadow = true; all.computeBoundingSphere(); G.add(all); }
  return G;
}
