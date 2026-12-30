// The inside of the player's car, to be looked at from the driver's seat: a plain dashboard with a strip of oak, one wide screen in the middle, pale seats, a glass roof above.
import * as THREE from 'three'; import * as S from '../../src/shapes.js'; import { clamp, lerp, ss } from './shape.mjs'; import { middle, thin } from './mesh.mjs'; import { cbox, cushion, smooth, unindex } from './bits.mjs';
const PALE = 0xdedbd3, SEAM = 0xc4c0b6, BLACK = 0x17181a, SOFT = 0x232427, OAK = 0xa98c66, ROOF = 0x55565a, DOOR = 0x34363a, FLOOR = 0x101113;
/** Where the wheel and the screen are, for src/models/car_own.js. */
export const HELM = { at: [-.37, .872, -.35], tilt: -.4, r: .178 }, SCREEN = { at: [.015, .962, -.512], w: .352, h: .205, tilt: -.14, turn: -.09 };
const turned = (g, rot, at) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
const both = f => [f(1), f(-1)];

/** A profile [z, y] drawn from side to side across the car; bend(x) moves it in z. */
function across(P, half, hex, bend = () => 0, n = 16) {
  const at = ([z, y], x) => [x, y, z + bend(x)], pos = []; for (let i = 0; i < n; i++) { const a = lerp(-half, half, i / n), b = lerp(-half, half, (i + 1) / n); for (let j = 0; j + 1 < P.length; j++) { const p = at(P[j], a), q = at(P[j], b), r = at(P[j + 1], b), s = at(P[j + 1], a); pos.push(...p, ...r, ...q, ...p, ...s, ...r); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return S.paint(smooth(g, .7), hex);
}
function seat(x, z, y, w = .5, head = true) {
  const L = [cushion(w * .74, .15, .52, PALE, .5, 12, 8).translate(x, y - .035, z - .1), ...both(s => turned(cushion(w * .2, .17, .5, SEAM, .5, 8, 6), [0, 0, -s * .3], [x + s * w * .42, y - .005, z - .09])), turned(cushion(w * .72, .6, .13, PALE, .5, 12, 8).translate(0, .3, 0), [.27, 0, 0], [x, y + .03, z + .19]), ...both(s => turned(cushion(w * .2, .52, .17, SEAM, .5, 8, 6).translate(0, .29, 0), [.27, s * .25, 0], [x + s * w * .42, y + .03, z + .15])), turned(cushion(w * .96, .66, .1, BLACK, .5, 10, 6).translate(0, .31, 0), [.27, 0, 0], [x, y + .02, z + .235])];
  if (head) L.push(turned(cushion(.27, .19, .1, PALE, .5, 10, 6), [.12, 0, 0], [x, y + .735, z + .4])); return L;
}

export function cockpit(s, B, bag, M, MAT, make) {
  const glass = new Set(s.seeThrough.map(n => MAT.indexOf(n))), [a, b] = s.cabin, half = (y, z) => B.wide(y, z), col = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  // the lining: the skin itself, three fingers further in, grey above the windows and darker below them
  const tris = M.T.filter(t => { const c = middle(t, M.P); return !glass.has(t[3]) && c[1] > .27 && c[2] > a && c[2] < b; }).map(t => [t[0], t[1], t[2], 0]), { verts, T } = make(tris, { far: 1 }), low = thin(verts, T, 3600, .004, .03, 0);
  for (const t of low.tris) { const v = t.map(i => low.verts[i]), y = (v[0].p[1] + v[1].p[1] + v[2].p[1]) / 3, z = (v[0].p[2] + v[1].p[2] + v[2].p[2]) / 3, C = col(y > 1.0 + ss(0, 1.4, z) * .1 ? ROOF : SOFT), d = .018, q = v.map(v => [Math.max(0, v.p[0] - v.n[0] * d), v.p[1] - v.n[1] * d, v.p[2] - v.n[2] * d]), n = v.map(v => v.n.map(x => -x)); for (const m of [1, -1]) { const f = ([x, y, z]) => [x * m, y, z]; m > 0 ? bag.tri('root|cloth', q[0], q[2], q[1], C, n[0], n[2], n[1]) : bag.tri('root|cloth', f(q[0]), f(q[1]), f(q[2]), C, f(n[0]), f(n[1]), f(n[2])); } }
  const bend = x => .075 * (x / .8) ** 2, W = .8;
  bag.geo('root|matte', [across([[-1.06, .86], [-1.0, .895], [-.82, .925], [-.67, .918], [-.622, .9], [-.612, .884], [-.63, .872]], W, BLACK, bend), across([[-.63, .872], [-.66, .868], [-.66, .85], [-.628, .846]], W, 0x050506, bend), across([[-.607, .786], [-.622, .77], [-.7, .7], [-.78, .55], [-.86, .4]], W, SOFT, bend)]);
  bag.geo('root|timber', across([[-.628, .846], [-.612, .838], [-.604, .815], [-.607, .786]], W, OAK, bend));
  bag.geo('root|metal', across([[-.6285, .8475], [-.6265, .8445]], W, 0xb9bbbd, bend));
  // the screen: a slab on a foot. Its picture is laid on by car_own.js
  const at = (g, dz = 0) => turned(g.translate(0, 0, dz), [SCREEN.tilt, SCREEN.turn, 0], SCREEN.at); bag.geo('root|matte', [at(cbox(SCREEN.w + .016, SCREEN.h + .016, .014, .006, 0x0a0a0b), -.0095), at(cbox(.1, .09, .05, .02, BLACK), -.045)]); bag.geo('root|metal', at(cbox(SCREEN.w + .02, SCREEN.h + .02, .006, .003, 0x8d9092), -.013));
  // the console between the seats, doors, floor
  bag.geo('root|matte', [cbox(.235, .22, .98, .03, SOFT, 0, .44, -.1), cbox(.2, .02, .5, .008, 0x0c0d0e, 0, .556, -.33), ...[-.045, .045].map(x => S.cyl(.037, .034, .02, 0x050505, 20, x, .562, -.05)), S.box(1.68, .02, b - a, FLOOR, 0, .3, (a + b) / 2), S.box(1.62, .56, .02, FLOOR, 0, .56, -.98), turned(cbox(.08, .13, .03, .01, 0x2c2d2f), [-.5, 0, 0], [-.25, .42, -.86]), turned(cbox(.05, .15, .03, .01, 0x2c2d2f), [-.5, 0, 0], [-.14, .43, -.86])]); bag.geo('root|leather', cbox(.215, .055, .34, .022, PALE, 0, .575, .16));
  for (const m of [1, -1]) { const L = [], D = [], P = [], N = 14, side = (y, z, d) => (half(y, z) - .055 - d) * m; for (let i = 0; i < N; i++) { const z = lerp(-.62, .36, (i + .5) / N), len = 1.02 / N; L.push(cbox(.05, .13, len, .001, DOOR, side(.76, z, .012), .76, z)); D.push(cbox(.1, .045, len, .001, BLACK, side(.665, z, .035), .665, z)); if (i > 4 && i < 9) P.push(cbox(.012, .012, len, .001, 0xb9bbbd, side(.745, z, .045), .845, z)); } bag.geo('root|leather', L); bag.geo('root|matte', D); bag.geo('root|metal', P); bag.geo('root|matte', S.cyl(.062, .062, .012, 0x0c0c0d, 24, side(.52, -.5, .005), .52, -.5, 0, 0, Math.PI / 2)); }
  // the mirror under the roof
  bag.geo('root|matte', [turned(cbox(.245, .062, .022, .01, 0x0b0b0c), [.16, .1, 0], [0, 1.272, -.42]), S.rod([0, 1.29, -.43], [0, 1.345, -.47], .009, 0x0b0b0c)]); bag.geo('root|chrome', turned(cbox(.226, .046, .004, .001, 0xc9ced2), [.16, .1, 0], [.001, 1.272, -.4075]));
  const [sx, sy, sz] = s.seat; bag.geo('root|leather', [...seat(sx, sz, sy), ...seat(-sx, sz, sy), ...[-.42, .42].flatMap(x => seat(x, sz + (s.rearSeat ?? .88), sy - .06, .5)), cushion(.3, .13, .5, PALE, .5, 8, 6).translate(0, sy - .08, sz + .78)]);
  // the wheel: a joint of its own, drawn flat round its middle, with a flattened foot
  const R = HELM.r, ring = Array.from({ length: 44 }, (_, i) => { const a = i / 44 * Math.PI * 2, y = Math.cos(a) * R; return [Math.sin(a) * R * (y < -R * .82 ? .98 : 1), Math.max(y, -R * .86), 0]; });
  bag.geo('helm|leather', S.tube([...ring, ring[0]], .0148, 0x1b1c1e, 88, 12)); bag.geo('helm|matte', [cushion(.15, .1, .05, 0x1e1f22, .55, 14, 10).translate(0, -.012, .012), ...both(s => cbox(.105, .034, .018, .006, 0x26282b, s * .112, .004, -.002)), cbox(.034, .085, .018, .006, 0x26282b, 0, -.1, -.002)]); bag.geo('helm|metal', both(s => S.cyl(.0085, .0085, .012, 0xa8abad, 16, s * .09, .004, .012, Math.PI / 2)));
  bag.geo('root|matte', [turned(S.cyl(.036, .05, .24, BLACK, 18), [Math.PI / 2 + HELM.tilt, 0, 0], [HELM.at[0], HELM.at[1] - .05, HELM.at[2] - .13]), ...both(s => turned(cbox(.12, .016, .022, .007, 0x1a1b1d), [HELM.tilt, 0, s * -.12], [HELM.at[0] + s * .105, HELM.at[1] - .005, HELM.at[2] - .06]))]);
}
