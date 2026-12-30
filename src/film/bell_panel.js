// Shot 12: the golden bells of a house in the last sun. The panel and the hand are the game's own (src/play/interview); here are the portal, the light, the street and who moves when.
import * as THREE from 'three';
import { hash, lerp } from '../data.js';
import { rbox, rod, tube, ball, box } from '../kit.js';
import { panel as brass } from '../play/interview/bell-panel.js';
import { Hand, GRIPS, between } from '../play/interview/hand.js';
import { Pigeon } from './pigeon.js';
import { alone } from './office.js';
import { mark } from './amazon.js';
import { track, drift } from './track.js';
import { V, picture, plate, surround, spot, ashlar, gesture, perch, disc } from './bell_kit.js';
const FIRMS = [['supersonik', 'Supersonik'], ['preply', 'Preply'], ['happy-scribe', 'Happy Scribe'], ['housfy', 'Housfy'], ['factorial', 'Factorial'], ['glovo', 'Glovo'], ['sequra', 'SeQura'], ['cooltra', 'Cooltra'], ['amazon', 'Amazon'], ['wallapop', 'Wallapop'], ['paack', 'Paack'], ['lodgify', 'Lodgify'], ['perk', 'Perk'], ['amenitiz', 'Amenitiz'], ['red-points', 'Red Points'], ['kings-league', 'Kings League'], ['typeform', 'Typeform'], ['payfit', 'PayFit'], ['heura-foods', 'Heura'], ['goodnews', 'GoodNews'], ['holded', 'Holded'], ['papernest', 'papernest'], ['social-point', 'Social Point'], ['adevinta', 'Adevinta'], ['vicio', 'Vicio'], ['titan-os', 'Titan OS'], ['freightos', 'Freightos'], ['exoticca', 'Exoticca']];
export const HOUSE = FIRMS.map(([id, name]) => id === 'amazon' ? { id, name, draw: (g, w, h) => mark(g, 'amazon', w / 2, h * .58, w * .70, '#18202a', '#ff9a1f') } : { id, name, logo: id + '.webp' });
const PX = 0, PY = 1.5, EDGE = -.415; // the middle of the panel; where the stone ends and the gate begins

/** The jamb of the portal: blocks of stone, a roll at the edge. */
function portal(scene) { const m = ashlar(), wall = (w, h, d, r, x, y, z) => { const q = new THREE.Mesh(rbox(w, h, d, r, 0xffffff), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; scene.add(q); }; wall(2.4, 3.6, .5, .016, EDGE + 1.2, 1.6, -.25); wall(.05, 3.6, .5, .018, EDGE - .022, 1.6, -.30); }
/** One leaf of the gate, wrought iron, standing open into the hall: bars, collars and pairs of scrolls. */
function gate(scene) {
  const G = new THREE.Group(), iron = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: .42, metalness: .75 }), L = [], volute = (x, y, r, s, k) => { const P = []; for (let i = 0; i <= 34; i++) { const u = i / 34, a = u * 8.2, q = r * (1 - u) ** .75 + .004; P.push([x + s * Math.cos(a) * q, y + k * Math.sin(a) * q, 0]); } return tube(P, .0065, 0xffffff, 90, 8); }; for (let i = 0; i < 7; i++) L.push(rod([i * .13, 0, 0], [i * .13, 3.2, 0], .0095, 0xffffff, .0095, 10)); for (const y of [.2, 1.12, 1.98, 2.9]) L.push(box(.84, .026, .022, 0xffffff, .39, y, 0));
  for (let i = 0; i < 6; i++) { const x = i * .13 + .065; for (const y of [1.30, 1.55, 1.80]) L.push(volute(x - .026, y - .035, .032, 1, 1), volute(x + .026, y + .035, .032, -1, -1)); L.push(ball(.016, 0xffffff, i * .13, 1.42, 0), ball(.016, 0xffffff, i * .13, 1.68, 0)); } for (const g of L) { const q = new THREE.Mesh(g, iron); q.castShadow = true; G.add(q); } G.position.set(EDGE - .055, 0, -.07); G.rotation.y = Math.PI - 1.02; scene.add(G);
}
/** People who go by, far out of focus. */
function passers(scene) { const L = [[-7.6, -19, .9, 0x1c2438, 0], [-3.0, -21, -1.05, 0x3a2420, .4], [-9.5, -24, 1.2, 0x6d6250, .2], [-4.4, -17, -1.3, 0x14171d, .7]].map(([x, z, v, hex, ph]) => { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: hex }), skin = new THREE.MeshLambertMaterial({ color: 0x7a5540 }), part = (geo, mat, y) => { const q = new THREE.Mesh(geo, mat); q.position.y = y; g.add(q); return q; }; part(new THREE.LatheGeometry([[.30, -.62], [.23, -.1], [.25, .22], [.20, .36], [.07, .44], [0, .45]].map(q => new THREE.Vector2(...q)), 18).scale(1, 1, .7), m, 1.10); part(new THREE.SphereGeometry(.11, 14, 10), skin, 1.67); const legs = [-1, 1].map(() => part(new THREE.CapsuleGeometry(.075, .72, 4, 10).translate(0, -.40, 0), new THREE.MeshLambertMaterial({ color: 0x1b1d24 }), .90)); g.position.set(x, 0, z); scene.add(g); return { g, legs, x, v, ph }; }); return t => { for (const { g, legs, x, v, ph } of L) { g.position.x = x + v * t; legs.forEach((l, i) => { l.rotation.z = .2 * Math.sin((t * 1.75 + ph + i / 2) * 6.2832); }); } }; }
/** Leaves of a plane tree between the low sun and the wall: their shade moves over stone and brass. gap: [across, up, radius] kept free. */
function leaves(scene, to, from) {
  const leaf = new THREE.Shape(); for (let i = 0; i < 44; i++) { const a = i / 44 * 6.2832, r = (.80 + .13 * Math.cos(a * 5) + .07 * Math.cos(a * 11 + 1)) * (1 + .22 * Math.cos(a)); i ? leaf.lineTo(Math.cos(a) * r, Math.sin(a) * r) : leaf.moveTo(r, 0); } const n = 420, m = new THREE.InstancedMesh(new THREE.ShapeGeometry(leaf), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false }), n), dir = from.clone().sub(to).normalize(), side = V().crossVectors(V(0, 1, 0), dir).normalize(), up = V().crossVectors(dir, side), M = new THREE.Matrix4(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir), e = new THREE.Quaternion(), own = new THREE.Quaternion(), p = V(), z = V(0, 0, 1), sc = V(); m.castShadow = true; m.frustumCulled = false; scene.add(m);
  const twig = Array.from({ length: n }, (_, i) => { const b = Math.floor(i / 14), r = .22 * Math.sqrt(hash(i, 1)), a = hash(i, 2) * 6.2832; return [(hash(b, 11) - .5) * 3.2 + Math.cos(a) * r * 1.6, (hash(b, 12) - .5) * 2.4 + Math.sin(a) * r, 1.7 + .8 * hash(b, 13), .022 + .024 * hash(i, 3), b]; });
  return (t, gap) => { twig.forEach(([a, b, far, r, k], i) => { const sway = .06 * drift(t * 1.5 + hash(k, 4) * .6, 3), near = Math.hypot(a - gap[0], b - gap[1]) < gap[2]; m.setMatrixAt(i, M.compose(p.copy(to).addScaledVector(dir, far).addScaledVector(side, a + sway).addScaledVector(up, b + sway * .4), e.copy(q).multiply(own.setFromAxisAngle(z, i + .25 * Math.sin(t * 5 + i))), sc.setScalar(near ? .001 : r))); }); m.instanceMatrix.needsUpdate = true; };
}

export async function panel(L, S) {
  const Q = S.play, back = alone(), scene = new THREE.Scene(); scene.background = new THREE.Color(.10, .07, .05); const [street, B, glove] = await Promise.all([picture('./data/film-street.webp'), brass(HOUSE, 'amazon', { fine: 2 }), Hand.load({ side: 'R', skin: 'glove', sleeve: 'coat', rounds: 2 })]);
  scene.add(plate(street, 33, 22, Q.far ?? -4.8, 4.2, -25, { k: Q.street ?? 1.5, lamp: 7 })); portal(scene); gate(scene); const walk = passers(scene); B.group.position.set(PX, PY, .001); scene.add(B.group, glove.root);
  // the last sun, low from the left, through leaves; the sky; what the brass throws back on the glove
  const from = V(...Q.sun.from), to = V(PX - .1, PY + .05, 0), sun = new THREE.DirectionalLight(Q.sun.c, Q.sun.k); sun.position.copy(from); sun.target.position.copy(to); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -.95, right: .95, top: .8, bottom: -.8, near: .1, far: 9 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .004; sun.shadow.radius = 1.5; scene.add(sun, sun.target); const round = disc(sun, .010); const shade = leaves(scene, to, from);
  scene.add(new THREE.HemisphereLight(0xb4bcd8, 0xb08a60, Q.sky ?? .9)); spot(scene, 0xffd2a0, Q.glove ?? 5, [-1.1, 2.25, .75], [-.38, 1.44, .08], .20, 0, .9); const ring = new THREE.PointLight(0x3dff94, 0, .45, 2); ring.position.copy(B.bell()).add(V(PX, PY, .03)); scene.add(ring);
  const env = await surround(L.renderer, street, Q.mirror); scene.environment = env.texture; scene.environmentIntensity = Q.shine ?? 1;
  const bird = new Pigeon(scene); bird.role(Q.bird); const at = V(), bells = Object.fromEntries(HOUSE.map(q => [q.id, B.bell(q.id).add(B.group.position)])), way = track(Q.hand.way.map(([t, id, off]) => [t, (bells[id] || V()).clone().add(V(...off)).toArray()])), bend = track(Q.hand.bend), push = track(Q.push), aim = track(Q.hand.aim), palm = track(Q.hand.palm), wrist = track(Q.hand.wrist), lit = track(Q.lit), turn = track(Q.turn ?? 0);
  const T = Object.fromEntries(['x', 'yaw', 'lean', 'neck', 'tilt', 'open', 'hop'].map(k => [k, track(Q.bird[k] ?? 0)]));
  return { scene, hand: glove, panel: B, dispose() { back(); env.dispose(); B.dispose(); glove.dispose(); scene.clear(); }, arrange(t) {
    walk(t); round(t, L.film.multi); shade(t, Q.gap); scene.environmentRotation.y = turn(t); const p = push(t), k = lit(t); B.press(p); B.light([lerp(1.5, .03, k), lerp(.66, 1.4, k), lerp(.15, .22, k)]); ring.intensity = .05 * k;
    glove.pose(between(GRIPS.point, GRIPS.press, bend(t)), wrist(t)); at.fromArray(way(t)); at.x += .0016 * drift(t * 1.3, 5); at.y += .0016 * drift(t * 1.3, 8); glove.point(at, V(...aim(t)), V(...palm(t)));
    const y = PY + B.top; bird.set({ x: T.x(t), y, z: Q.bird.z, yaw: T.yaw(t) * Math.PI / 180, pitch: 0, lean: 0, v: 0, t }); gesture(bird, { lean: T.lean(t), neck: T.neck(t), tilt: T.tilt(t), open: T.open(t) }); perch(bird, T.x(t), y + T.hop(t), Q.bird.z);
  } };
}
