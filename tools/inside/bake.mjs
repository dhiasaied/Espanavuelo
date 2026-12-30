// Builds the stone of the inside of the Sagrada Família and writes public/data/inside/room.bin and plan.json.
//   node tools/inside/bake.mjs [--grey]       --grey: without the shading of nooks
import fs from 'node:fs'; import path from 'node:path'; import * as THREE from 'three'; import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { Bench, ready, weld, shade, pack } from '../sagrada_mesh.mjs'; import { plan } from './plan.mjs'; import { modules } from './stone.mjs';
const OUT = path.join(import.meta.dirname, '../../public/data/inside'), grey = process.argv.includes('--grey'); await ready; const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);

/** Halves every edge longer than `most`, so that shading has corners to sit on; both sides of an edge are cut at the same point. */
function cut(o, most) {
  if (!most) return o; const out = { p: [], n: [], c: [], k: [] }, go = (t, deep) => { const [A, B, C] = t, l = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]), e = [l(A, B), l(B, C), l(C, A)], m = Math.max(...e); if (m <= most || deep > 16) { for (const v of t) { out.p.push(...v.p); out.n.push(...v.n); out.c.push(...v.c); out.k.push(v.k); } return; } const i = e.indexOf(m), P = t[i], Q = t[(i + 1) % 3], R = t[(i + 2) % 3], M = { p: P.p.map((x, k) => (x + Q.p[k]) / 2), n: P.n.map((x, k) => (x + Q.n[k]) / 2), c: P.c, k: P.k }; go([P, M, R], deep + 1); go([M, Q, R], deep + 1); };
  for (let i = 0; i < o.k.length; i += 3) go([0, 1, 2].map(j => ({ p: o.p.slice((i + j) * 3, (i + j) * 3 + 3), n: o.n.slice((i + j) * 3, (i + j) * 3 + 3), c: o.c.slice((i + j) * 3, (i + j) * 3 + 3), k: o.k[i + j] })), 0); return out;
}
const placed = (g, [x, y, z, yaw]) => { const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), v = new THREE.Vector3(), p = new Float32Array(g.p.length), n = new Float32Array(g.n.length); for (let i = 0; i < p.length; i += 3) { v.fromArray(g.p, i).applyMatrix4(m).toArray(p, i); v.fromArray(g.n, i).transformDirection(m).toArray(n, i); } return { ...g, p, n }; };

const serif = new FontLoader().parse(JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../sagrada_letters.json'))).serif), PRAYER = ['PARE NOSTRE', 'EL NOSTRE PA', 'DE CADA DIA', 'DONEU NOS', 'PERDONEU', 'LES NOSTRES', 'CULPES'];
/** The prayer in raised letters across both wings of the Glory door. */
const letters = (b, d) => { b.ink(0xc79a45, 6); PRAYER.forEach((s, i) => { const h = i ? .34 : .46, w = serif.generateShapes(s, h).flatMap(q => q.extractPoints(1).shape.map(p => p.x)), wide = Math.max(...w); b.on(-wide / 2, d.h * .74 - i * .62, .1, 0, () => { for (const q of serif.generateShapes(s, h)) { const P = q.extractPoints(1); b.plate(P.shape.slice(0, -1).map(p => [p.x, p.y]), .05, P.holes.map(o => o.slice(0, -1).map(p => [p.x, p.y]))); } }); }); };
const M = modules(letters), T = g => g.i.length / 3, made = {}, places = {}; let all = 0;
for (const m of M) { const b = new Bench(); m.build(b); const g = weld(cut(b.o, m.max)); if (!g.i.length) { say('empty: ' + m.name); continue; } made[m.name] = g; places[m.name] = m.places.map(p => p.map(v => +v.toFixed(5))); all += T(g) * m.places.length; }
say('built', Object.entries(made).map(([n, g]) => [n, T(g), places[n].length]).sort((a, b) => b[1] * b[2] - a[1] * a[2]).map(q => q.join(' ')).join(', '), '| drawn', all);
if (!grey) { const cast = Object.entries(made).flatMap(([n, g]) => places[n].map(p => placed(g, p))), rep = Object.entries(made).map(([n, g]) => placed(g, places[n][Math.floor(places[n].length / 2)])); await shade(rep, cast); Object.values(made).forEach((g, i) => { g.a = rep[i].a; }); say('shaded'); }
fs.mkdirSync(OUT, { recursive: true }); const a = pack(made); fs.writeFileSync(path.join(OUT, 'room.bin'), a); fs.writeFileSync(path.join(OUT, 'plan.json'), JSON.stringify({ ...plan(), places })); say('written', Math.round(a.length / 1024), 'KB'); process.exit();
