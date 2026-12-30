// The plan of the inside of the Sagrada Família: columns, walls, windows, doors, vaults and what may be walked on. No three.js here.
// Frame of src/models/sagrada_familia.js: +x to the Glory front, -z Nativity, +z Passion, 0,0 under the tower of Jesus, y 0 the floor; metres.
import { navePattern, naveEdge, nativityPattern, josephPattern, passionPattern, maryPattern, gloryPattern, chapelPattern, choirPattern, transeptPattern, apsePattern } from './lights.mjs';
const { PI, cos, sin, sqrt } = Math, TAU = PI * 2;
export const BAY = 7.5, WALL = 22.4, END = 30, GLORY = 52.5, SIDE = 15, APSE = { x: -25, wall: 19.4, r: Math.hypot(2.5, 19.4), from: -PI / 2 - Math.atan(2.5 / 19.4), to: PI / 2 + Math.atan(2.5 / 19.4), bays: 7 };
export const HEIGHT = { aisle: 30, nave: 45, crossing: 60, ambulatory: 27, apse: 75, loft: 15 };
/** Four stones, one rule: with n points a column is 2 n metres high with its knot (base n/10, shaft 1.75 n) and 0.175 n thick between the hollows of its star; radius is that of the points. */
export const STONES = { sandstone: { n: 6, colour: 0xccbfa4 }, granite: { n: 8, colour: 0xb7b8b4 }, basalt: { n: 10, colour: 0x7b8080 }, porphyry: { n: 12, colour: 0x88746f } };
for (const s of Object.values(STONES)) Object.assign(s, { radius: +(.103 * s.n).toFixed(3), knot: +(1.925 * s.n).toFixed(3) });

const signs = [-1, 1], round = a => a.map(v => +v.toFixed(3));
/** A point of the apse: a = 0 looks to -x, r from the middle of the apse. */
export const apse = (a, r) => [APSE.x - cos(a) * r, sin(a) * r];
/** The columns round the presbytery and those before the chapels, from the straight part to the head, on the Passion side; measured on the plan of booklet 9. */
const INNER = [[-19.2, 8.5], [-23.5, 8.8], [-27.3, 7.9], [-30.3, 5.5], [-32.1, 2]], RING = [[-19.2, 14.7], [-23.5, 15], [-30, 13.5], [-35.3, 9.4], [-38.2, 3.4]];

function columns() {
  const L = [], put = (kind, x, z, yaw, tree) => L.push({ id: `${kind[0]}${L.length}`, kind, tree, x: +x.toFixed(3), z: +z.toFixed(3), yaw: +yaw.toFixed(4), radius: STONES[kind].radius, foot: +(STONES[kind].radius * 1.2).toFixed(3), knot: STONES[kind].knot });
  // yaw turns the tree of branches: its +x looks to the higher room
  for (const x of signs) for (const z of signs) put('porphyry', x * BAY, z * BAY, Math.atan2(z, -x), 'crossing');
  for (const x of signs) for (const z of signs) { put('basalt', x * SIDE, z * BAY, z * PI / 2, 'basalt'); put('basalt', x * BAY, z * SIDE, x > 0 ? PI : 0, 'basalt'); }
  for (const z of signs) for (const x of [22.5, 30, 37.5, 45]) put('granite', x, z * BAY, z * PI / 2, 'nave');
  for (const x of signs) for (const z of signs) put('granite', x * BAY, z * WALL, x > 0 ? PI : 0, 'nave');
  for (const z of signs) { for (const x of signs) put('granite', x * SIDE, z * SIDE, z * PI / 2, 'corner'); for (const x of [22.5, 30, 37.5]) put('sandstone', x, z * SIDE, z * PI / 2, 'aisle'); }
  for (const t of signs) { INNER.forEach(([x, z], i) => put('granite', x, t * z, i ? Math.atan2(t * z, APSE.x - x) : t * PI / 2, 'apse')); RING.forEach(([x, z], i) => put('sandstone', x, t * z, i ? Math.atan2(t * z, APSE.x - x) : t * PI / 2, 'ring')); }
  return L;
}

// ---- openings: outlines in metres, u to the right as seen from inside, v up
const over = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)), RISE = { point: t => sqrt(Math.max(0, 4 - (1 + Math.abs(2 * t - 1)) ** 2)) / sqrt(3), round: t => sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)), para: t => 1 - (2 * t - 1) ** 2, tent: t => 1 - Math.abs(2 * t - 1) };
export const arched = (kind, c, w, y, spring, rise, n = 14) => [[c - w / 2, y], [c + w / 2, y], ...over(kind === 'tent' ? 2 : n, t => [c + w / 2 - w * t, spring + rise * RISE[kind](t)])];
export const oval = (c, y, rx, ry, n = 24) => Array.from({ length: n }, (_, i) => [c + cos(i / n * TAU) * rx, y + sin(i / n * TAU) * ry]);
export const rect = (c, w, y0, y1) => [[c - w / 2, y0], [c + w / 2, y0], [c + w / 2, y1], [c - w / 2, y1]];

/** Kinds of wall panels: how wide, from where to where, and which lights are cut into them, row by row; edge: lights that stand on the seam to the next panel; niche: a deep opening and the lights in its back. Every panel stands many times in the room. */
const long = 2 * APSE.r * sin((APSE.to - APSE.from) / APSE.bays / 2);
export const PANELS = {
  nave: { w: BAY, y0: 0, y1: 30, holes: navePattern(), edge: naveEdge() },
  high: { w: BAY, y0: 30, y1: 45, holes: { high: [arched('para', 0, 4.2, 34.6, 38.2, 3.6)] } },
  transept: { w: BAY, y0: 0, y1: 30, holes: transeptPattern() },
  chapel: { w: long, y0: 0, y1: 27, holes: chapelPattern() }, choir: { w: BAY, y0: 0, y1: 27, holes: choirPattern() },
  nativity: { w: 2 * SIDE, y0: 0, y1: 45, holes: nativityPattern(), niche: { ring: arched('point', 0, 6.4, 8.7, 14.2, 3), deep: 1.7, holes: josephPattern() } },
  passion: { w: 2 * SIDE, y0: 0, y1: 45, holes: passionPattern(), niche: { ring: arched('para', 0, 8.6, 9.3, 15.8, 2.2), deep: 2.4, holes: maryPattern() } },
  glory: { w: 2 * WALL, y0: 0, y1: 45, holes: gloryPattern() },
};
/** Windows of the walls that stand on arches: round the crossing, and in the bays above the presbytery (w: width of the bay). */
export const DRUM = [-3.6, 0, 3.6].map(c => arched('para', c, 1.9, 45.6, 48.6, 2.2)), lantern = apsePattern;
/** Where the ambulatory is cut into bays: places on its inner side, on its outer wall and at the columns between, from the Nativity side round to the Passion side. */
export const RAYS = (() => { const half = t => [[[-SIDE, t * BAY], [-SIDE, t * APSE.wall], [-SIDE, t * SIDE]], [[INNER[0][0], t * INNER[0][1]], [-18.75, t * APSE.wall], [RING[0][0], t * RING[0][1]]], ...[1, 2, 3, 4].map(i => [[INNER[i][0], t * INNER[i][1]], apse(t * (APSE.to - (i - 1) * (APSE.to - APSE.from) / APSE.bays), APSE.r), [RING[i][0], t * RING[i][1]]])]; return [...half(-1), ...half(1).reverse()]; })();
/** The walls between the chapels: [x, z] of their corners. */
export const SCREENS = RAYS.slice(2, -2).map(r => { const [a, b] = [r[2], r[1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (t, s) => [a[0] + u[0] * t - u[1] * s, a[1] + u[1] * t + u[0] * s]; return [at(.4, -.28), at(l + .3, -.28), at(l + .3, .28), at(.4, .28)]; });
/** The bays above the presbytery, like panels(). */
export const upper = () => RAYS.slice(1).map((r, i) => { const p = RAYS[i][0], q = r[0]; return { kind: 'presbytery', x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, w: Math.hypot(q[0] - p[0], q[1] - p[1]), yaw: PI - Math.atan2(q[1] - p[1], q[0] - p[0]), side: 'apse', bay: i }; });
export const drums = () => [[0, -BAY, 0, 'nativity'], [0, BAY, PI, 'passion'], [-BAY, 0, PI / 2, 'apse'], [BAY, 0, -PI / 2, 'glory']].map(([x, z, yaw, side], bay) => ({ kind: 'drum', x, z, yaw, side, bay }));
/** Who has which corner of the crossing: as their towers stand outside. */
export const SIGNS = [['John', 1, -1], ['Matthew', 1, 1], ['Luke', -1, -1], ['Mark', -1, 1]].map(([who, x, z]) => ({ who, x: x * BAY, z: z * BAY }));
/** Doors: in which panel, middle, width, height, arch. */
const SX = 11.7;
export const DOORS = [
  ...signs.map(s => ({ id: 'nativity' + (s < 0 ? '1' : '2'), panel: 'nativity', c: s * 1.95, w: 2.8, h: 6.9, name: 'Charity', open: true })), ...signs.map(s => ({ id: 'nativity' + (s < 0 ? 'E' : 'W'), panel: 'nativity', c: s * SX, w: 2.4, h: 6.1, name: s < 0 ? 'Hope' : 'Faith' })),
  ...signs.map(s => ({ id: 'passion' + (s < 0 ? 'A' : 'B'), panel: 'passion', c: s * 1.85, w: 2.9, h: 6.4, name: 'Passion', open: true })), ...signs.map(s => ({ id: 'passion' + (s < 0 ? '1' : '2'), panel: 'passion', c: s * 13.1, w: 1.3, h: 4.4, name: 'Gethsemane' })),
  { id: 'glory', panel: 'glory', c: 0, w: 5, h: 5.3, name: 'Glory' }, ...[-3, -2, -1, 1, 2, 3].map(i => ({ id: 'glory' + (i + 4), panel: 'glory', c: i * 6.1, w: 1.9, h: 3.4, name: 'Glory' })),
];
/** Winding stairs: two large ones beside the choir, down to the crypt and up to the towers, and two in the corners of the Glory end that carry the vault there. */
export const STAIRS = signs.flatMap(s => [{ x: -17.3, z: s * 17.3, r: 2.1, h: 21, core: .32 }, { x: 45, z: s * SIDE, r: 1.9, h: 23, core: .55 }]);
/** The walkway of stone before the lights of the side naves: how high, how deep. */
export const WALKWAY = { y: 2.7, d: 1.35 };
/** The outline of a door in its panel. */
export const doorway = d => d.id === 'glory' ? rect(d.c, d.w, 0, d.h) : arched('round', d.c, d.w, 0, d.h - d.w * .32, d.w * .32, 10);

/** Where each panel stands: the middle of its foot, and yaw; its own +x runs to the right as seen from inside, its +z into the room. */
export function panels() {
  const L = [], put = (kind, x, z, yaw, side, bay) => L.push({ kind, x: +x.toFixed(4), z: +z.toFixed(4), yaw: +yaw.toFixed(5), side, bay }), name = s => s < 0 ? 'nativity' : 'passion', in_ = s => s < 0 ? 0 : PI;
  for (const s of signs) { for (let i = 0; i < 5; i++) put('nave', 18.75 + i * BAY, s * WALL, in_(s), name(s), i); for (const [i, x] of [-11.25, 11.25, 18.75, 26.25, 33.75, 41.25, 48.75].entries()) put('high', x, s * BAY, in_(s), name(s), i);
    for (const t of signs) { put('transept', t * SIDE, s * 26.25, t < 0 ? PI / 2 : -PI / 2, name(s), t < 0 ? 0 : 1); for (let i = 0; i < 3; i++) put('high', t * BAY, s * (11.25 + i * BAY), t < 0 ? PI / 2 : -PI / 2, name(s), (t < 0 ? 10 : 13) + i); } put('choir', -18.75, s * APSE.wall, in_(s), 'apse', s < 0 ? 0 : 10); }
  put('nativity', 0, -END, 0, 'nativity', 0); put('passion', 0, END, PI, 'passion', 0); put('glory', GLORY, 0, -PI / 2, 'glory', 0);
  const d = (APSE.to - APSE.from) / APSE.bays; for (let i = 0; i < APSE.bays; i++) { const a = APSE.from + d * (i + .5), [x, z] = apse(a, APSE.r * cos(d / 2)); put('chapel', x, z, PI / 2 + a, 'apse', i + 1); }
  return L;
}
/** u, v of a panel and w metres into the room, in the room. */
export const place = (p, u, v, w = 0) => [p.x + cos(p.yaw) * u + sin(p.yaw) * w, v, p.z - sin(p.yaw) * u + cos(p.yaw) * w];
export const REVEAL = .3;

function windows() {
  const L = [], add = (p, row, rings, deep, off = 0, name = p.kind) => rings.forEach((ring, i) => { const U = ring.map(q => q[0]), V = ring.map(q => q[1]), c = (Math.min(...U) + Math.max(...U)) / 2, y = Math.min(...V); L.push({ id: `${name}-${p.side}-${p.bay}-${row}-${i}`, panel: p.kind, row, side: p.side, bay: p.bay, i, at: round(place(p, c + off, y, -deep)), right: round([cos(p.yaw), 0, -sin(p.yaw)]), into: round([sin(p.yaw), 0, cos(p.yaw)]), w: +(Math.max(...U) - Math.min(...U)).toFixed(2), h: +(Math.max(...V) - y).toFixed(2), ring: ring.map(([u, v]) => [+(u - c).toFixed(2), +(v - y).toFixed(2)]) }); });
  const all = (p, holes, deep, off, name) => { for (const [row, rings] of Object.entries(holes)) add(p, row, rings, deep, off, name); };
  for (const p of panels()) { const { holes, edge, niche, w } = PANELS[p.kind]; all(p, holes, REVEAL); if (edge && (p.side === 'nativity' ? p.bay < 4 : p.bay > 0)) all(p, edge, REVEAL, w / 2, 'edge'); if (niche) all(p, niche.holes, REVEAL + niche.deep, 0, 'niche'); }
  for (const p of drums()) add(p, 'drum', DRUM, .55); for (const p of upper()) all(p, lantern(p.w), .45, 0, 'apse'); return L;
}

/** Cells of the plain vaults, each 7.5 m square with one dark disc in its middle: the side naves, and the high vault next to the crossing. */
export function cells() {
  const L = [], put = (room, x, z) => L.push({ room, x, z, y: room === 'aisle' ? HEIGHT.aisle : HEIGHT.nave }), Z = [11.25, 18.75, 26.25];
  for (const s of signs) { for (const x of [-11.25, 11.25]) put('near', x, s * 3.75); for (const t of signs) { put('near', t * 3.75, s * 11.25); for (const z of Z) put('aisle', t * 11.25, s * z); } for (let i = 0; i < 5; i++) for (const z of [11.25, 18.75]) put('aisle', 18.75 + i * BAY, s * z); }
  return L;
}
/** The lamps in the high vault: on the axis of nave and transept, a large one in each bay, a small one between two bays. */
export const vaultLamps = () => [...[18.75, 26.25, 33.75, 41.25, 48.75].map(x => [x, 0, 1]), ...[22.5, 30, 37.5, 45].map(x => [x, 0, .55]), ...signs.flatMap(s => [[0, s * 18.75, 1], [0, s * 26.25, 1], [0, s * 22.5, .55]])].map(([x, z, power]) => ({ x, y: HEIGHT.nave - .4, z, power }));

/** Furniture that stands on the floor. Benches look to the altar (-x). */
export const ALTAR = { x: -15.3, z: 0, w: 2.72, d: .95, h: 1 }, CHOIR = { step: 2, front: 1.66, steps: 9, rise: .166, run: .39, x: -6.63, half: 5.93, cut: 2.35, chair: -27.2 }, BALDACHIN = { x: -15.3, z: 0, y: 9.85, r: 2.5, sides: 7 };
/** What rises to the altar, lowest first: outline and height of each tread; the front of the platform; two low steps; the presbytery between its columns. */
export function choirSteps() {
  const back = [...INNER, ...INNER.toReversed().map(([x, z]) => [x, -z])], half = x => [[x + .001, 7.5 - .001], [-SIDE, BAY], ...back, [-SIDE, -BAY], [x + .001, -7.5 + .001]], out = [];
  for (let k = 0; k < CHOIR.steps; k++) { const x = CHOIR.x - CHOIR.run * k, w = CHOIR.half - CHOIR.run * k, c = Math.max(.1, CHOIR.cut - .228 * k); out.push({ y: +((k + 1) * CHOIR.rise).toFixed(3), ring: [[-12, w], [-12, -w], [x - c, -w], [x, -w + c], [x, w - c], [x - c, w]].map(round) }); }
  out.push({ y: CHOIR.front, ring: [...half(-13.1), [-9.94, -4.4], [-9.94, -2.6], [-10.5, -2.05], [-10.5, 2.05], [-9.94, 2.6], [-9.94, 4.4]].map(round) });
  out.push({ y: 1.83, ring: [...half(-13.91), [-13.91, -2.46], [-13.11, -1.6], [-13.11, 1.6], [-13.91, 2.46]].map(round) }, { y: CHOIR.step, ring: [...half(-14.3), [-14.3, -2.3], [-13.5, -1.45], [-13.5, 1.45], [-14.3, 2.3]].map(round) }); return out;
}
/** Cords on posts before the altar steps, with a way left open in the middle: [x, z] of the posts. */
export const CORDS = signs.map(s => [1.5, 3.1, 4.7, 6.3].map(z => [CHOIR.x + 1.3, s * z]));
const ORGAN = signs.map(s => ({ x: -26.4, z: s * 4.3, yaw: PI / 2 + s * .3 })), SHELLS = signs.flatMap(s => signs.map(t => ({ x: t * 4.6, z: s * 27.4 }))), CANDLES = [{ x: -42.4, z: -2.6, yaw: PI / 2 }, { x: -42.4, z: 2.6, yaw: PI / 2 }, { x: -13.6, z: -24.5, yaw: PI / 2 }, { x: -13.6, z: 24.5, yaw: PI / 2 }];
const rows = (x, n) => Array.from({ length: n }, (_, i) => +(x + i * 1.12).toFixed(2));
export const STALLS = signs.flatMap(s => [5.35, 4.35].map(z => ({ x: -20.6, z: s * z, w: 5.4, d: .62 })));
/** Two blocks on each side of the way to the altar, with a cross way between them. */
const benches = () => [...rows(10.6, 9), ...rows(24.4, 12)].flatMap(x => signs.map(s => ({ x, z: s * 3.75, w: 4.6, d: .62 })));

export function plan() {
  const porch = (name, z) => DOORS.filter(d => d.panel === name && d.open).sort((a, b) => z * (a.c - b.c)).flatMap(d => [[d.c - z * d.w / 2, z * END], [d.c - z * d.w / 2, z * (END + 3)], [d.c + z * d.w / 2, z * (END + 3)], [d.c + z * d.w / 2, z * END]]);
  const outline = [[GLORY, -WALL], [SIDE, -WALL], [SIDE, -END], ...porch('nativity', -1), [-SIDE, -END], [-SIDE, -APSE.wall], apse(APSE.from, APSE.r)]; const d = (APSE.to - APSE.from) / APSE.bays; for (let i = 1; i < APSE.bays; i++) outline.push(apse(APSE.from + d * i, APSE.r)); outline.push(apse(APSE.to, APSE.r), [-SIDE, APSE.wall], [-SIDE, END], ...porch('passion', 1), [SIDE, END], [SIDE, WALL], [GLORY, WALL]);
  const cols = columns(), P = panels(), doors = DOORS.map(o => { const p = P.find(q => q.kind === o.panel); return { ...o, at: round(place(p, o.c, 0)), into: round([sin(p.yaw), 0, cos(p.yaw)]), right: round([cos(p.yaw), 0, -sin(p.yaw)]), deep: o.open ? 3 : 1.1 }; });
  const seats = benches(), obstacles = [...cols.map(c => ({ id: c.id, kind: 'column', x: c.x, z: c.z, r: c.foot })), ...seats.map(b => ({ kind: 'bench', x: b.x, z: b.z, w: b.yaw ? b.w : b.d, d: b.yaw ? b.d : b.w, h: .9 })), { kind: 'altar', x: ALTAR.x, z: 0, w: ALTAR.d, d: ALTAR.w, h: CHOIR.step + ALTAR.h }, { kind: 'chair', x: CHOIR.chair, z: 0, w: 1.6, d: 2, h: 4 }, { kind: 'desk', x: -12.2, z: 4.6, w: .7, d: .7, h: 3 }, ...STALLS.map(o => ({ kind: 'stall', ...o, h: 3 })), ...ORGAN.map(o => ({ kind: 'organ', x: o.x, z: o.z, r: 1.5, h: 7 })), ...SCREENS.map(R => ({ kind: 'screen', x: R.reduce((a, q) => a + q[0], 0) / 4, z: R.reduce((a, q) => a + q[1], 0) / 4, ring: R.map(round), h: 24 })), ...CORDS.map(P => ({ kind: 'cord', x: P[0][0], z: (P[0][1] + P[3][1]) / 2, w: .16, d: Math.abs(P[3][1] - P[0][1]) + .2, h: .95 })), ...STAIRS.map(({ x, z, r }) => ({ kind: 'stair', x, z, r: r + .1 })), ...signs.map(s => ({ kind: 'walkway', x: (SIDE + GLORY) / 2, z: s * (WALL - WALKWAY.d / 2), w: GLORY - SIDE, d: WALKWAY.d, h: WALKWAY.y })), ...SHELLS.map(o => ({ kind: 'shell', ...o, r: .6 })), ...CANDLES.map(o => ({ kind: 'candles', x: o.x, z: o.z, r: .8 }))];
  return { frame: '+x Glory, -z Nativity, +z Passion, 0,0 under the tower of Jesus, y 0 the floor, metres', bay: BAY, heights: HEIGHT, stones: STONES, columns: cols, walls: outline.map((p, i) => [...round(p), ...round(outline[(i + 1) % outline.length])]), outline: outline.map(round), doors, windows: windows(), skylights: [{ x: 0, z: 0, y: HEIGHT.crossing, r: 2.2 }, { x: -23, z: 0, y: HEIGHT.apse, r: 1.9 }], lamps: vaultLamps(), signs: SIGNS.map(o => ({ ...o, y: STONES.porphyry.knot })), knots: cols.map(c => ({ column: c.id, kind: c.kind, x: c.x, y: c.knot, z: c.z, r: +(c.radius * 1.35).toFixed(3) })), benches: seats, altar: ALTAR, baldachin: BALDACHIN, choir: { ...CHOIR, treads: choirSteps() }, levels: [{ ring: choirSteps().at(-1).ring, y: CHOIR.step, steps: [{ from: [CHOIR.x, 0], to: [CHOIR.x - CHOIR.run * CHOIR.steps, 0], w: 2 * (CHOIR.half - CHOIR.cut), y0: 0, y1: CHOIR.front }] }], cords: CORDS, organ: ORGAN, stalls: STALLS, shells: SHELLS, candles: CANDLES, lofts: [{ side: 'both', y: HEIGHT.loft, z0: WALL - 7.2, z1: WALL - 1.2 }, { side: 'glory', y: HEIGHT.loft, x0: GLORY - 5.4, x1: GLORY }], obstacles };
}
