// The stairs of a metro mouth, and the man who climbs them, for the picture WALK of the shot `way`. The flight stands on the square as a ramp of steps, so that the lens at its foot looks up into the real trees, fronts and sky.
import * as THREE from 'three';
import { clamp, hash, lerp } from '../data.js';
import { whole } from '../land.js';
import { FONT } from '../kit.js';
import { box, rod, merge } from '../shapes.js';
import { SIDE, turn, RELAX } from '../hero/body.js';
import { walk } from '../hero/acts.js';
import { sole } from '../play/moves.js';
import { Guest } from './metro.js';
import { smooth } from './track.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), E = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
export const RISE = .155, DEEP = .34, STEPS = 16, HALF = 1.5;

/** Up the steps, one foot on each, T seconds a step; a sole comes down at 0, T, 2T ... n: the step it comes down on at second 0. */
export function climb(t, n, T) {
  const P = walk(0, () => [0, 0, 0], .5), here = n + t / T, zOf = k => -k * DEEP - .19, yOf = k => k * RISE;
  for (const s of ['L', 'R']) { const ph = (s === 'L' ? 0 : 1) ^ (n & 1), i = Math.floor((t / T - ph) / 2), u = t / T - ph - i * 2, a = n + ph + i * 2, w = clamp((u - 1.1) / .9, 0, 1), up = smooth(w / .62), on = smooth((w - .12) / .88), heel = w > 0 ? lerp(.80, .04, smooth(w / .85)) : .80 * smooth((u - .55) / .55);
    P['foot' + s] = { ...sole(s, (s === 'L' ? -1 : 1) * .115, lerp(yOf(a), yOf(a + 2), up) + .055 * Math.sin(Math.PI * w), lerp(zOf(a), zOf(a + 2), on), heel), pole: V(s === 'L' ? -.16 : .16, .1, -1) }; }
  const c = Math.cos(t / T * Math.PI) * (n & 1 ? -1 : 1), push = Math.sin(t / T * 2 * Math.PI); P.hip = V(-.035 * c, yOf(here - .62) + .885 + .016 * push, zOf(here - .60) + .02); P.hips = E(-.10, .07 * c, -.035 * c); P.chest = E(-.10, -.12 * c, .02 * c); P.head = E(.06, .05 * c, 0);
  for (const [s, m] of [['L', -1], ['R', 1]]) { const q = c * m * .24; P['hand' + s] = { p: P.hip.clone().add(V(m * .345, .02 + .10 * Math.abs(q), -.06 + q)), q: turn(SIDE[s].d, SIDE[s].n, V(m * .05, -1, -.25 + q).normalize(), V(-m, 0, .1).normalize()), pole: V(m * .35, -.1, 1), grip: RELAX, lift: 0 }; } return P;
}

const picture = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };
/** Speckled granite, a metre square; also its relief. */
const granite = () => picture(1024, 1024, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, a = hash(x, y), b = hash(x >> 1, (y >> 1) + 777), c = hash(x >> 4, (y >> 4) + 99), v = 168 + (b > .86 ? -74 : b < .12 ? 34 : 0) + (a - .5) * 34 + (c - .5) * 16; d.data[i] = v; d.data[i + 1] = v * .985; d.data[i + 2] = v * .955; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); });
/** Glazed tiles of dark plum, sixteen by eight. */
const tiles = () => picture(2048, 1024, (g, w, h) => { g.fillStyle = '#1c1318'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = 0; c < 16; c++) { const k = .86 + .28 * hash(r, c); g.fillStyle = `rgb(${92 * k}, ${46 * k}, ${66 * k})`; g.beginPath(); g.roundRect(c * 128 + 3, r * 128 + 3, 122, 122, 5); g.fill(); } });
/** A box whose picture keeps its scale on every side: one picture to `m` metres. */
function slab(w, h, d, x, y, z, m = 1) { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)) > .5 ? [p.getZ(i), p.getY(i)] : Math.abs(n.getY(i)) > .5 ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)]; u.setXY(i, a[0] / m + y * 1.7, a[1] / m + z * .37); } return g; }

/** o: { at: [x, z], yaw: the way up in degrees, T: seconds a step, n: the step under his foot at second 0, side: how far he walks from the middle, wind } */
export async function mouth(L, { at, yaw, T, n, side = 0, wind = .5 }) {
  const G = new THREE.Group(), top = STEPS * RISE, long = STEPS * DEEP, mats = [], M = o => { const m = new THREE.MeshStandardMaterial(o); mats.push(m); return m; }, put = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; G.add(o); return o; };
  const stone = granite(), step = [], edge = [], dark = []; for (let i = -3; i < STEPS; i++) { const y = i * RISE, z = -i * DEEP; step.push(slab(HALF * 2, .035, DEEP + .02, 0, y - .0175, z - DEEP / 2 + .01)); dark.push(slab(HALF * 2, RISE, .03, 0, y - RISE / 2 - .03, z - .02)); edge.push(slab(HALF * 2, .004, .042, 0, y + .001, z - .030)); }
  put(merge(step), M({ map: stone, bumpMap: stone, bumpScale: .5, color: 0x9a958e, roughness: .62 })); put(merge(dark), M({ map: stone, color: 0x4b484a, roughness: .8 })); put(merge(edge), M({ color: 0xd8d2c4, roughness: .7 }));
  const wall = top + .02, back = 2.6, run = long + back, zm = -long + run / 2; put(merge([slab(.2, wall + 1, run, -HALF - .1, wall / 2 - .5, zm, 2.4), slab(.2, wall + 1, run, HALF + .1, wall / 2 - .5, zm, 2.4)]), M({ map: tiles(), roughness: .22, metalness: 0 })); put(merge([slab(.34, .12, run + .1, -HALF - .1, wall + .06, zm), slab(.34, .12, run + .1, HALF + .1, wall + .06, zm), slab(HALF * 2 + .6, .3, 2.4, 0, top - .17, -long - 1.2)]), M({ map: stone, bumpMap: stone, bumpScale: .4, color: 0xb4aea4, roughness: .7 }));
  const steel = [], line = (x, up) => { const a = V(x, up - .02, .9), b = V(x, up + top + RISE * .5, -long - .15); steel.push(rod(a.toArray(), [x, up, 0], .024, 0xffffff, .024, 20), rod([x, up, 0], b.toArray(), .024, 0xffffff, .024, 20)); }; for (const s of [-1, 1]) { line(s * (HALF - .10), .92); line(s * (HALF - .10), .62); for (let i = 0; i <= 5; i++) { const z = -i * long / 5, y = i * top / 5; steel.push(rod([s * (HALF - .10), y - .02, z], [s * (HALF - .10), y + .93, z], .019, 0xffffff, .019, 16)); } }
  const over = []; for (const s of [-1, 1]) { for (let i = 0; i <= 4; i++) { const z = back - .1 - i * run / 4.2; steel.push(rod([s * (HALF + .1), wall + .1, z], [s * (HALF + .1), wall + 1.05, z], .02, 0xffffff, .02, 16)); } steel.push(rod([s * (HALF + .1), wall + 1.05, back], [s * (HALF + .1), wall + 1.05, -long], .026, 0xffffff, .026, 20)); over.push(slab(.014, .74, run - .2, s * (HALF + .1), wall + .57, zm)); }
  put(merge(steel), M({ color: 0xc9ccd0, roughness: .24, metalness: .95 })); put(merge(over), M({ color: 0xcfe0dc, roughness: .06, transparent: true, opacity: .16 })).castShadow = false;
  const sign = picture(512, 512, g => { g.fillStyle = '#c3141b'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(256, 32); g.lineTo(480, 256); g.lineTo(256, 480); g.lineTo(32, 256); g.fill(); g.fillStyle = '#c3141b'; g.font = `700 232px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', 256, 270); }); put(box(.05, .74, .74, 0x7a1014, -HALF + .025, 2.02, -1.72), M({ color: 0x3a0c0f, roughness: .5 })); { const s = put(new THREE.PlaneGeometry(.70, .70).rotateY(Math.PI / 2), M({ map: sign, roughness: .35, emissive: 0xffffff, emissiveMap: sign, emissiveIntensity: .16 })); s.position.set(-HALF + .052, 2.02, -1.72); s.castShadow = false; }
  const rad = yaw * Math.PI / 180; G.position.set(at[0], 0, at[1]); G.rotation.y = -rad; whole(G); G.updateMatrixWorld(true);
  const man = new Guest(); await man.load(L.scene); man.role({ who: 'hidden', wind, tray: [], cuff: 0 }); const x = at[0] + Math.cos(rad) * side, z = at[1] + Math.sin(rad) * side;
  G.userData.tick = t => { man.H = L.film.print.H; man.fov = L.camera.fov; const c = Math.cos(t / T * Math.PI); man.place(climb(t, n, T), x, 0, z, rad, t, wind * (.75 + .35 * Math.sin(t / T * 2 * Math.PI - .6)) + .05 * c); man.M.helmet.visible = true; };
  G.dispose = () => { man.hide(); man.root.removeFromParent(); man.bike.removeFromParent(); for (const m of mats) { for (const k of ['map', 'bumpMap', 'emissiveMap']) m[k]?.dispose(); m.dispose(); } }; return G;
}
