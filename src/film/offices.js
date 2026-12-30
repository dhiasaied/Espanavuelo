// The offices of the shot `offices`: a meeting room of the game (src/play/interview/office.js) with the people of its interview, lit for the film. In each of them sits the same man in the same place, moved by the same numbers:
// only the room and the people change. A stage of its own (SETS in src/film.js); everything on it is a plain function of the shot's time.
import * as THREE from 'three';
import { H } from '../land.js';
import { office as meeting } from '../play/interview/office.js';
import { Place, SEAT } from '../play/interview/room.js';
import { view } from '../play/interview/view.js';
import { SIDE, turn, RELAX } from '../hero/body.js';
import { INDEX } from '../hero/rig.js';
import { clamp } from '../data.js';
import { walk } from '../hero/acts.js';
import { alone } from './office.js';
import { Guest } from './metro.js';
import { Pigeon } from './pigeon.js';
import { Resident } from './resident.js';
import { drift } from './track.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), E = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), RAD = Math.PI / 180;
/** Metres of the man and of his chair before the middle of the table, and where the bird stands on his left shoulder, seen from the joint of his arm. */
const MAN = 1.10, CHAIR = 1.27, PERCH = [-.012, .132, .085];

/** Upright on the chair, hands on his knees, and he waits. */
function patient(t) {
  const P = walk(0, () => [0, 0, 0], .5), breath = .006 * Math.sin(t * 1.7); P.hip = V(0, .60, .05); P.hips = E(0, 0, 0); P.chest = E(-.03 + breath, 0, 0); P.head = E(-.02 + breath, .03 * drift(t * .5, 3), 0);
  for (const [s, m] of [['L', -1], ['R', 1]]) { P['foot' + s] = { p: V(m * .15, .096, -.34), q: E(0, -m * .12, 0), toe: 0, pole: V(m * .25, .4, -1) }; P['hand' + s] = { p: V(m * .17, .705, -.27), q: turn(SIDE[s].d, SIDE[s].n, V(-m * .30, -.2, -.9).normalize(), V(-m * .1, -1, 0)), pole: V(m * .8, -.6, .5), grip: RELAX, lift: 0 }; } return P;
}
/** A small picture of a mark in two flat colours, drawn large with clean edges: nothing about its shape or colours changes. */
function clean(im, c, w, h) {
  const k = document.createElement('canvas'), S = Math.round(1024 / 96 * im.naturalWidth); k.width = S; k.height = Math.round(S * im.naturalHeight / im.naturalWidth); const g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.filter = 'blur(3px)'; g.drawImage(im, 0, 0, k.width, k.height); const D = g.getImageData(0, 0, k.width, k.height), d = D.data, one = document.createElement('canvas'); one.width = im.naturalWidth; one.height = im.naturalHeight; const o = one.getContext('2d'); o.drawImage(im, 0, 0); const q = o.getImageData(0, 0, one.width, one.height).data, many = new Map(); for (let i = 0; i < q.length; i += 4) if (q[i + 3] > 250) { const n = `${q[i]},${q[i + 1]},${q[i + 2]}`; many.set(n, (many.get(n) || 0) + 1); }
  const [A, ...rest] = [...many].sort((a, b) => b[1] - a[1]).map(([n]) => n.split(',').map(Number)), far = p => Math.hypot(...p.map((v, i) => v - A[i])), B = rest.filter(p => many.get(p.join()) > 3).sort((a, b) => far(b) - far(a))[0] || A, two = far(B) > 60, L = far(B) ** 2, edge = v => { const u = clamp((v - .4) / .2, 0, 1); return u * u * (3 - 2 * u); };
  for (let i = 0; i < d.length; i += 4) { const u = two ? edge(((d[i] - A[0]) * (B[0] - A[0]) + (d[i + 1] - A[1]) * (B[1] - A[1]) + (d[i + 2] - A[2]) * (B[2] - A[2])) / L) : 0; for (let j = 0; j < 3; j++) d[i + j] = A[j] + (B[j] - A[j]) * u; d[i + 3] = 255 * edge(d[i + 3] / 255); } g.filter = 'none'; g.putImageData(D, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(k, 0, 0, w, h);
}
const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('no ' + src)); i.src = src; });

/** S.play: { firm: a company of public/data/companies.json, sign: { at: [x, y, z], ink, plate: a colour behind it }, look: words of the room that the film changes, light: { sun, k, key }, people: [as in Resident, ...] } */
export async function offices(L, S) {
  const back = alone(), scene = new THREE.Scene(), q = S.play, firm = (await (await fetch('./data/companies.json')).json()).find(c => c.id === q.firm), script = await (await fetch(`./data/interviews/${q.firm}.json`)).json(), P = new Place('film-' + q.firm), look = { ...firm.look, sign: null, ...q.look }, was = structuredClone(SEAT);
  SEAT.you[1] = CHAIR - .02; ['a', 'b'].forEach((k, i) => { [SEAT[k][0], SEAT[k][1]] = q.people[i].at; }); try { meeting(P, { look, name: firm.name, color: firm.color, people: q.people.length, posters: script.posters, level: 9 }, firm.room); } finally { Object.assign(SEAT, was); }
  { // the mark of the house as it is, whole and upright, and the name under it
    const im = await picture(`./data/logos/${firm.logo}`), r = im.naturalWidth / im.naturalHeight, [x, y, z] = q.sign.at; await document.fonts.load('700 40px Cabin');
    const W = 1.3, map = P.paint(1664, 1024, (c, a, b) => { const u = a / W, mark = .40 * u; c.clearRect(0, 0, a, b); if (q.sign.plate) { c.fillStyle = q.sign.plate; c.beginPath(); c.roundRect(0, 0, a, b, .02 * u); c.fill(); } c.save(); c.translate((a - mark * r) / 2, .07 * u); clean(im, c, mark * r, mark); c.restore(); c.font = `700 ${.225 * u}px Cabin, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = q.sign.ink ?? '#fff'; c.fillText(firm.name, a / 2, .63 * u); }), m = P.panel(W, .8, x, y, z, 0, { map, clear: true, rough: .5 }); m.castShadow = false; m.material.emissive.set(0xffffff); m.material.emissiveMap = map; m.material.emissiveIntensity = .4; }
  P.done(); scene.add(P.g); const out = await view(scene, true); out.show(P.out || { kind: 'day', height: 38 });
  const people = await Promise.all(q.people.map((o, i) => new Resident({ sit: .475, seed: 4 + i * 5, ...o }).load(L.renderer))); for (const p of people) scene.add(p.face);
  const man = new Guest(); await man.load(scene); man.role({ who: 'hidden', wind: 0, tray: [], cuff: 0 }); const bird = new Pigeon(scene); bird.role({ sits: 1, watch: q.watch ?? [0, 0], tall: .5 });
  // what shines in eyes, varnish and leather is this very room with its window
  const pm = new THREE.PMREMGenerator(L.renderer), hidden = [man.root, bird.m.root, ...people.map(p => p.face)], tone = L.renderer.toneMapping, rt = L.renderer.getRenderTarget(); for (const o of hidden) o.visible = false; L.renderer.toneMapping = THREE.NoToneMapping; let env = null; for (let i = 0; i < 2; i++) { const e = pm.fromScene(scene, .01, .05, 6000, { size: 256, position: V(0, 1.3, .1) }); env?.dispose(); env = e; scene.environment = env.texture; } scene.environmentIntensity = q.light?.env ?? .8; L.renderer.setRenderTarget(rt); L.renderer.toneMapping = tone; pm.dispose(); for (const o of hidden) o.visible = true;
  const spots = { him: () => V(0, 1.46, .98), bird: () => V(-.26, 1.46, 1.08) }, spot = n => Array.isArray(n) ? V(...n) : spots[n](), at = V();
  return { scene, dispose() { back(); out.dispose(); P.dispose(); env.dispose(); bird.hide(); for (const p of people) p.face.dispose(); scene.clear(); },
    arrange(t, cam) {
      for (const p of people) p.set(t, spot); man.H = L.film.print.H; man.fov = cam.fov; man.place(patient(t), 0, 0, MAN, 0, t, 0); man.M.helmet.visible = true; for (const n of ['scarf', '~scarf']) if (man.M[n]) man.M[n].visible = false; /* from behind only its loose end would lie on his back */
      man.body.bones[INDEX.armL].getWorldPosition(at); bird.set({ x: at.x + PERCH[0], y: at.y + PERCH[1] - H(at.x, at.z), z: at.z + PERCH[2], yaw: .25, pitch: 0, lean: 0, v: 0, t }); out.update(cam);
    } };
}
