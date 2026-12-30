import * as THREE from 'three';
import { ARMS } from '../people/head/motion.js';
import { office as meeting } from '../play/interview/office.js';
import { Place, SEAT, TABLE, THING } from '../play/interview/room.js';
import { view } from '../play/interview/view.js';
import { alone } from './office.js';
import { Sitter } from './sitter.js';
import { mug } from './mug.js';
import { ticket } from './ticket.js';
import { smooth, track } from './track.js';
import { hash } from '../data.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TOP = TABLE.h, SUN = 3.6;

/** Hands on things. Without `on`: the wrist is where the stage says. */
const all = (a, b) => [0, 1, 2, 3].map(() => [a, b]);
ARMS.lay = { p: [-.05, -.24, .50], n: [.05, -1, 0], e: [.8, -.6, -.3], f: [-.15, -.10, 1], c: [[.10, .16], [.10, .18], [.14, .22], [.20, .28]] };
ARMS.tap = { p: [-.05, -.22, .50], n: [-.10, -1, 0], e: [.8, -.6, -.3], f: [-.15, -.10, 1], c: [[.02, .10], [.75, 1.0], [.95, 1.15], [1.0, 1.2]] };
ARMS.cup = { p: [-.05, -.25, .42], n: [-1, 0, .10], e: [.7, -.8, -.3], f: [-.1, .05, 1], c: [[.06, .20], [.08, .24], [.12, .28], [.18, .34]] };
ARMS.warm = { p: [-.12, -.14, .28], n: [-1, .10, .1], e: [.7, -1, .15], f: [-.35, .9, .7], c: [[.32, .52], [.34, .55], [.38, .58], [.42, .62]] };

/** Where the heads are while they sit; every gaze goes there. */
const HEADS = { anselmo: V(.576, 1.343, -.80), leandro: V(-.535, 1.342, -.825), nerina: V(-.02, 1.250, .935) };
for (const p of Object.values(HEADS)) p.face = true;
HEADS.both = HEADS.anselmo.clone().lerp(HEADS.leandro, .5);

/** Nearer to the table than the player's visitors: these reach across it. */
const PLACES = { anselmo: ['b', .56, -.845], leandro: ['a', -.52, -.855], nerina: ['you', 0, .90] };

/** Takes away what the game lays on the table of every interview: here only things lie that have a part. */
function clear(P) {
  const over = (x, y, z) => Math.abs(x) < TABLE.w / 2 + .02 && Math.abs(z - TABLE.z) < TABLE.d / 2 + .02 && y > TOP - .004 && y < 1.15, box = new THREE.Box3(), c = V();
  for (const slot in P.parts) P.parts[slot] = P.parts[slot].filter(g => { g.computeBoundingBox(); box.copy(g.boundingBox).getCenter(c); return !(over(c.x, box.min.y + .001, c.z) && box.max.y < 1.15); });
  for (const m of [...P.g.children]) if (m.isMesh && over(m.position.x, m.position.y, m.position.z)) m.removeFromParent();
}
/** Whose place is whose: a laptop, a notebook, water. */
function lay(P, lid) {
  THING.laptop(P, -.60, -.30, Math.PI + .10, TOP, P.screenTex, lid); THING.paper(P, -.12, -.34, .16, TOP, 2); THING.notebook(P, .66, -.12, -.35, TOP, 0x24364f);
  THING.glassOf(P, -.92, -.10, TOP); THING.glassOf(P, -.36, .34, TOP); THING.jug(P, -.98, .12, TOP);
  P.panel(TABLE.w - .02, TABLE.d - .02, 0, TOP, TABLE.z, 0, { map: P.paint(2048, 1024, oak), rough: .60 }, -Math.PI / 2);
}
/** Oiled oak in boards along the table. */
function oak(c, w, h) {
  const boards = 6; for (let b = 0; b < boards; b++) {
    const y0 = b * h / boards, tall = h / boards, k = .94 + .10 * hash(b, 4); c.fillStyle = `rgb(${[214, 172, 118].map(v => v * k | 0).join()})`; c.fillRect(0, y0, w, tall + 1); c.save(); c.beginPath(); c.rect(0, y0, w, tall); c.clip();
    for (let i = 0; i < 90; i++) { const y = y0 + hash(i, b + 11) * tall, bend = (hash(i, b + 31) - .5) * 22, x = (hash(i, b + 51) - .3) * w; c.strokeStyle = hash(i, b + 7) < .72 ? `rgba(118, 78, 40, ${.05 + .13 * hash(i, b + 3)})` : 'rgba(255, 232, 190, .10)'; c.lineWidth = .8 + 2.4 * hash(i, b + 5) ** 2; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + w * .2, y + bend, x + w * .45, y - bend, x + w * (.4 + .5 * hash(i, b + 9)), y + bend * .4); c.stroke(); }
    c.fillStyle = 'rgba(90, 58, 30, .05)'; for (let i = 0; i < 700; i++) c.fillRect(hash(i, b + 71) * w, y0 + hash(i, b + 91) * tall, 8 + 34 * hash(i, 6), 1); c.restore(); c.fillStyle = 'rgba(70, 44, 22, .28)'; c.fillRect(0, y0, w, 1.4);
  }
}
/** The corner behind the visitor, which the game leaves bare: books, a plant, the poster of the bakery. */
function dress(P) {
  THING.shelf(P, -2.42, 4.13, Math.PI, 1.5, 1.85, 0xb98f5c, 3); THING.plant(P, -3.14, 3.10, 1.45, 1, 0xe6e2d8); P.poster(0, .62, .87, -1.18, 1.72, 4.28, Math.PI, '#c8102e');
  THING.lampHang(P, -1.55, 2.9, 1.92, 2.85, 0xe0793a, .22);
}
/** A clear morning outside: sky and sea shine as much as they do to somebody who sits in a room, and the sun comes in low from the side. */
function morning(P, out, k) {
  const { u } = out; u.uLow.value.set(0xd3e5f0).multiplyScalar(k); u.uMid.value.set(0x9cc6ea).multiplyScalar(k); u.uTop.value.set(0x5b93cc).multiplyScalar(k);
  for (const m of P.g.children) if (m.isMesh && m.position.z < -50) m.material.color.multiplyScalar(k);
  P.sun.position.set(5.2, 4.6, -8.2); P.sun.color.set(0xffe9c9); P.key.color.set(0xfff5ec); P.fill.color.set(0xeaf2ff);
}
/** One picture of the room for all that shines in it. */
function mirror(L, scene, hidden) {
  const pm = new THREE.PMREMGenerator(L.renderer), tone = L.renderer.toneMapping, target = L.renderer.getRenderTarget(); let env = null;
  for (const o of hidden) o.visible = false; L.renderer.toneMapping = THREE.NoToneMapping;
  for (let i = 0; i < 2; i++) { const next = pm.fromScene(scene, .01, .05, 6000, { size: 256, position: V(0, 1.25, .1) }); env?.dispose(); env = next; scene.environment = env.texture; }
  L.renderer.setRenderTarget(target); L.renderer.toneMapping = tone; pm.dispose(); for (const o of hidden) o.visible = true; return env;
}
/** The lamps of a portrait as the game sets them: a large key from the side of the sun and above, a rim from behind, a dim fill. face: whose; lit: { key, rim, fill, sky } measures of it, side: 1 or -1 when the sun shall not decide. Without a face the room's own lamps. */
function lamps(P, face, from, lit = {}) {
  const [key, rim, fill] = P.lamps, { key: k = 1, rim: r = 1, fill: f = 1, sky = 1, wide = 1 } = lit;
  if (!face) { for (const { s, at, to, k: own, a } of P.lamps) { s.position.copy(at); s.target.position.copy(to); s.intensity = own * k; s.angle = a; } P.hemi.intensity = P.skyK * sky; return; }
  const d = from.clone().sub(face).setY(0).normalize(), e = V(-d.z, 0, d.x), sun = lit.side ?? (P.sun.position.clone().setY(0).dot(e) < 0 ? -1 : 1), put = ({ s }, ahead, aside, up, angle, strength) => { s.position.copy(face).addScaledVector(d, ahead).addScaledVector(e, aside * sun).add(V(0, up, 0)); s.target.position.copy(face); s.angle = angle; s.intensity = strength; };
  put(key, .95, 1.25, .85, .42 * wide, key.k * .56 * k); put(rim, -1.25, -.75, .75, .5 * wide, rim.k * .5 * r); put(fill, 1.5, -.9, .12, .5 * wide, key.k * .17 * f); P.hemi.intensity = P.skyK * .62 * sky;
}

/** No lamp is a point: from sliver to sliver of a frame its light comes from another spot of it, so shadows grow soft with distance. */
function widen(P, i) { const a = i * 2.39996, r = Math.sqrt((i % 48) / 48), x = Math.cos(a) * r, y = Math.sin(a) * r; for (const [lamp, size] of [[P.key, .10], [P.rim, .06], [P.fill, .10]]) lamp.position.add(V(x * size, y * size, -x * size)); P.sun.position.set(5.2 + .16 * x, 4.6 + .16 * y, -8.2 + .10 * x); }

/** The meeting room of Remotely, second floor of Norrsken House, as the game builds it. S.play: { people: { anselmo, leandro, nerina }: as in Sitter, lines,
 * ticket: { from, to, lay, rest }: places and seconds, tap: the second a finger comes down on it, mug: { stand, from, to, push, free, stop, take, held, low, sink }: places (where it stands before he takes it, and the way it goes); seconds of the push, the release, the end of its glide, and from when the visitor has it in both hands, `sink` lower from `low` on }. A camera of the shot may say `lit`: { face: for whom the lamps stand (`both`: the two who ask), wide: of their cones, key, rim, fill, sky, sun: measures of their strength, side } and `without`: who is not there, for the lens stands in their place. */
export async function remotely(L, S) {
  const back = alone(), scene = new THREE.Scene(), q = S.play, [firms, sound] = await Promise.all(['companies', 'film-voices-norrsken'].map(n => fetch(`./data/${n}.json`).then(r => r.json()))), firm = firms.find(c => c.id === 'remotely'), P = new Place('film-remotely');
  const was = structuredClone(SEAT); for (const [k, x, z] of Object.values(PLACES)) [SEAT[k][0], SEAT[k][1]] = [x, z]; try { meeting(P, { look: firm.look, name: firm.name, color: firm.color, people: 2, posters: ['Drafts only', 'Ask about the range', 'Who has the keys?'], boardTitle: 'Breakfast for 12', logo: `./data/logos/${firm.logo}`, level: firm.level }, firm.room); } finally { Object.assign(SEAT, was); }
  clear(P); lay(P); dress(P); P.done(); for (const [lamp, size] of [[P.sun, 4096], [P.key, 2048], [P.rim, 2048]]) { lamp.shadow.mapSize.set(size, size); lamp.shadow.radius = 1.4; } scene.add(P.g); const out = await view(scene, false); out.show(P.out); morning(P, out, q.bright ?? 1);
  const cup = await mug(), slip = await ticket(); scene.add(cup, slip);
  const ways = hands(q), people = Object.fromEntries(await Promise.all(Object.entries(q.people).map(async ([id, score], i) => { const [k, x, z] = PLACES[id], yaw = SEAT[k][2]; return [id, await new Sitter({ at: [x, z], yaw, sit: SEAT.h, seed: 5 + i * 4, ...score, reach: ways[id], thumbs: ways.thumbs[id] }, q.lines.filter(l => l.who === score.voice).map(l => ({ ...l, sound: sound[l.id] }))).load(L.renderer)]; })));
  for (const p of Object.values(people)) scene.add(p.face);
  const env = mirror(L, scene, Object.values(people).map(p => p.face)); scene.environmentIntensity = q.env ?? .32;
  const places = { ticket: () => V(ways.slip(9).x, TOP, ways.slip(9).z + .01), mug: t => ways.cup(t).add(V(0, .05, 0)), table: () => V(.1, TOP, -.2), nowhere: () => V(-.6, .9, .1) }, spot = (n, t) => Array.isArray(n) ? V(...n) : HEADS[n] ?? places[n](t);
  return { scene, people, P, dispose() { back(); L.finish.sliver = 0; out.dispose(); P.dispose(); env.dispose(); for (const p of Object.values(people)) p.face.dispose(); scene.clear(); },
    arrange(t, cam, sliver = 0) {
      L.finish.sliver = sliver % 32;
      const { lit, without = [] } = L.film.eye.cam(t); for (const [id, p] of Object.entries(people)) { p.face.visible = !without.includes(id); if (p.face.visible) p.set(t, spot); }
      lamps(P, lit?.face ? HEADS[lit.face] : null, cam.position, lit); widen(P, sliver); P.sun.intensity = SUN * (lit?.sun ?? 1); out.update(cam); slip.position.copy(ways.slip(t)); slip.rotation.set(ways.tip(t), ways.turn(t), 0, 'YXZ'); cup.position.copy(ways.cup(t)); cup.rotation.y = t >= q.mug.take ? Math.PI - .34 : -.28;
    } };
}

/** The way of ticket, mug and the hands that move them, all from the same numbers, so that nothing floats. */
function hands({ ticket: k, tap, tap2, mug: m }) {
  const slide = track([[k.lay, 0], [k.rest, 1]]), fall = t => smooth((k.lay - t) / .5), from = V(...k.from), to = V(...k.to), slip = t => from.clone().lerp(to, slide(t)).add(V(.03 * fall(t), TOP + .0008 + .10 * fall(t), -.05 * fall(t)));
  const a = V(...m.from), b = V(...m.to), go = m.free - m.push, glide = m.stop - m.free, top = 2 / (go + glide), u = t => { const x = Math.min(Math.max(t - m.push, 0), go + glide); return x < go ? top * x * x / go / 2 : top * (x - go / 2 - (x - go) ** 2 / glide / 2); };
  const held = t => V(...m.held).add(V(0, .004 * Math.sin(t * 1.7) - m.sink * smooth((t - m.low) / .5), 0)), cup = t => t >= m.take ? held(t) : t < m.push - 1 ? V(...m.stand).setY(TOP) : a.clone().lerp(b, u(t)).setY(TOP), press = (t, on, off, s = .22) => smooth((t - on + s) / s) * (1 - smooth((t - off) / s));
  const beat = t => 1 - press(t, tap, tap + .06, .10) - press(t, tap2, tap2 + .06, .10);
  const anselmo = t => t < k.rest + .12 ? [press(t, -1, k.rest, .12), slip(t).add(V(.012, .008, -.040)), 'tips'] : t < m.push - 1 ? [press(t, tap - .12, tap2 + .1, .25), slip(9).add(V(.004, .009 + .030 * beat(t), -.012)), 'tip'] : [press(t, -1, m.free + .01, .3), cup(t < m.free ? t : m.free).add(V(-.048, .046, -.020)), 'palm'];
  const round = side => t => t < m.take ? [0] : [1, held(t).add(V(side * .012, .050, .010)), 'palm'];
  const thumb = t => t > m.push - 1 ? [-.55, .25, 0] : [0, 0, 0];
  return { slip, cup, thumbs: { anselmo: { R: thumb } }, tip: t => .5 * fall(t), turn: t => .10 + .25 * (1 - slide(t)), anselmo: { R: anselmo }, nerina: { L: round(-1), R: round(1) } };
}
