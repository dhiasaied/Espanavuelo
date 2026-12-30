import { Level } from './level.mjs';
import { changing, rain } from './changing.mjs';
import { circle, oblong } from './kit.mjs';
import { FONT, lobby, word } from './storeys.mjs';
import { COLUMNS, GROUND, LIFTS } from '../../src/norrsken/plan.js';
const PI = Math.PI,
  OAK = '#a8693c',
  WALL = '#6d6559',
  SEA = '#655d52',
  WARM = [1, 0.86, 0.66],
  PALE = '#fff0d6',
  FLOOR = '#524a41',
  X0 = 27.4,
  X1 = 72,
  Z0 = 1,
  Z1 = 27.2,
  /** Between the wet rooms and the way along them. */
  WET = 14,
  WAY = 16.5,
  DEEP = 1.22,
  WATER = 0.12,
  ST = GROUND.studio.stairs,
  /** The pools: outline, colour of the water, and where one goes in: the middle of the first step at the edge, the way down it points (0 is towards the beach), how wide. */
  POOLS = [
    {
      name: 'circuit',
      title: 'Hydrothermal circuit',
      ring: [
        [43.6, 2.7],
        [53.4, 2.7],
        [53.4, 10.4],
        [48.7, 10.4],
        [48.7, 7.2],
        [43.6, 7.2],
      ],
      beds: [
        [43.6, 2.7, 53.4, 7.2],
        [48.7, 7.2, 53.4, 10.4],
      ],
      water: '#bfd9dc',
      steps: [
        { at: [43.6, 4.9], yaw: PI / 2, wide: 1.4 },
        { at: [52.2, 10.4], yaw: 0, wide: 1.3 },
      ],
    },
    { name: 'jets', title: 'Jet pool', ring: oblong(57.4, 2.7, 66, 5.9), beds: [[57.4, 2.7, 66, 5.9]], water: '#e4ecea', steps: [{ at: [57.4, 4.3], yaw: PI / 2, wide: 1.4 }] },
    {
      name: 'skylight',
      title: 'Warm pool',
      ring: [
        [60.7, 12.5],
        [60.7, 10.9],
        [62.9, 9.2],
        [65.7, 9.2],
        [65.7, 12.5],
      ],
      beds: [[60.7, 9.2, 65.7, 12.5]],
      water: '#c2dfd0',
      steps: [{ at: [65.7, 11.2], yaw: -PI / 2, wide: 1.3 }],
    },
    { name: 'cold', title: 'Cold plunge', ring: oblong(37.7, 9.7, 39.9, 12.6), beds: [[37.7, 9.7, 39.9, 12.6]], water: '#aecbdc', steps: [{ at: [39.2, 9.7], yaw: PI, wide: 1.1 }] },
  ];

/** The spa under the house: from the lifts and the stairs along a way of wood to the changing rooms, across to the showers and the four pools, the sauna with the red room beside it, the steam room and a place to rest. */
export function spa() {
  const L = new Level(-1),
    S = L.solid,
    y = L.y,
    out = oblong(X0, Z0, X1, Z1);
  L.airs = [0.3, 1.2, 2.2, 3];
  L.marks.pools = {};
  L.marks.beds = {};
  L.marks.rooms = {};
  S.slab(out, y, 'spatile', { color: FLOOR, holes: [...POOLS.map(p => p.ring), oblong(...LOBBY)] });
  S.slab(oblong(...LOBBY), y, 'spatile', { color: '#a89a86' });
  S.slab(out, L.top, 'cement', { up: false, color: '#77736a', holes: [oblong(ST.x0, ST.z0, ST.x1, ST.z1), oblong(28.6, 11.4, 35.6, 15.8), SKY] });
  L.tread(X0, Z0, X1, Z1, y, 'stone');
  out.forEach((p, i) => {
    const q = out[(i + 1) % 4];
    S.wall(p, q, y, L.top, 'cement', { color: WALL });
    L.fence(p, q);
  });
  for (const c of COLUMNS)
    if (c.x > 41 && c.x < 71 && c.z > 1 && !(c.x > 51.6 && c.z > 14)) {
      S.at(c.x, 0, c.z, 0, q =>
        q.lathe(
          [
            [c.r + 0.1, y - DEEP],
            [c.r + 0.1, L.top],
          ],
          'cement',
          { color: '#4a463f', sides: 28 }
        )
      );
      L.pillar(c.x, c.z, c.r + 0.1, y - DEEP);
    }
  arrive(L);
  way(L);
  changing(L, { x0: X0, z0: WAY + 0.2, x1: 36.4, z1: Z1 }, 29.6, 'women', 'Vestuario · Women');
  changing(L, { x0: 36.6, z0: WAY + 0.2, x1: 45.5, z1: Z1 }, 38.7, 'men', 'Vestuario · Men');
  care(L);
  for (const p of POOLS) pool(L, p);
  heat(L);
  steam(L);
  wet(L);
  return L;
}
const LOBBY = [27.8, LIFTS[0].door, 36.35, WAY],
  SKY = [
    [61.9, 12],
    [61.9, 11.1],
    [63.2, 10],
    [65, 10],
    [65, 12],
  ];

/** A ledge along a wall with a line of light behind it that washes the wall above; seen from the right hand of whoever walks from a to b. */
function glow(L, a, b, h, { power = 1.9, deep = 0.22, color = WARM, line = PALE, seat = false } = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    ux = (b[0] - a[0]) / l,
    uz = (b[1] - a[1]) / l;
  L.solid.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(uz, ux), q => {
    q.box(-l / 2, seat ? L.y : L.y + h - 0.08, 0, l / 2, L.y + h, deep, 'cement', { color: '#575248', lit: seat });
    q.box(-l / 2, L.y + h, 0.015, l / 2, L.y + h + 0.022, 0.045, 'glow', { color: line, lit: false });
  });
  const n = Math.max(1, Math.round(l / 0.8)),
    long = l / n;
  for (let i = 0; i < n; i++)
    L.lamps.push({ kind: 'up', x: a[0] + ux * (i + 0.5) * long - uz * 0.17, y: L.y + h + 0.03, z: a[1] + uz * (i + 0.5) * long + ux * 0.17, r: 0.03, w: Math.abs(ux) * long + 0.02, d: Math.abs(uz) * long + 0.02, power: power * 2.4, reach: 6, color });
}
/** A wall of terracotta blocks with triangular openings from floor to ceiling, one sees through it. */
function lattice(L, a, b, y1 = L.top - 0.45) {
  L.wall(a, b, { y1, finish: 'lattice', back: 'lattice', thick: 0.1 });
  L.wall(a, b, { y0: y1, finish: 'cement', color: SEA, back: 'cement', backcolor: SEA, thick: 0.24, solid: false });
}

/** What one sees out of the lift: the name on a lit pane in a wall of sand. */
function arrive(L) {
  const S = L.solid,
    y = L.y,
    [a, , b] = LOBBY,
    sand = { color: '#cbb79c' };
  lobby(L, '-1');
  S.slab(oblong(28.6, 11.4, 35.6, 15.8), L.top - 0.002, 'white', { up: false, color: '#d9cdb9' });
  S.wall([a, WAY], [a, LIFTS[0].door], y, L.top, 'paint', sand);
  L.core({ x0: X0, z0: 8.3, x1: a - 0.02, z1: WAY }, 'cement', { color: WALL });
  S.box(30.4, y + 1.35, WAY - 0.02, 34.6, y + 2.55, WAY + 0.06, 'glow', { color: '#d5dcd6', lit: false });
  L.sign(
    `<text x='50%' y='50' text-anchor='middle' font-size='46' fill='#39423f' ${FONT}><tspan font-weight='300'>inner </tspan><tspan font-weight='700'>Flow</tspan></text><text x='50%' y='82' text-anchor='middle' font-size='17' letter-spacing='4' fill='#39423f' ${FONT}>FUNCTIONAL SPA</text>`,
    32.5,
    y + 1.95,
    WAY - 0.035,
    PI,
    3.4,
    1,
    { fine: 240 }
  );
  L.lamps.push({ kind: 'area', x: 32.5, y: y + 2.6, z: WAY - 0.5, w: 3.6, d: 0.2, power: 2.4, color: [0.95, 1, 0.96] });
  S.box(30.6, y, WAY - 0.42, 34.4, y + 0.46, WAY, 'wood', { color: OAK });
  L.block(32.5, WAY - 0.21, 1.9, 0.22, y, y + 0.46);
  for (const x of [31.3, 32.5, 33.7]) L.seats.push({ x, z: WAY - 0.24, y: y + 0.46, yaw: 0, name: 'bench' });
  L.put('grass', 30.2, WAY - 0.35, 0, { free: true, scale: 1.2 });
  L.put('grass', 34.9, WAY - 0.35, 1, { free: true, scale: 1.2 });
  for (let x = 29; x < 36; x += 2.2) L.downlight(x, 13.7, 1.2, 0.08);
  L.marks.spa = [33.4, 13.4];
  L.marks.rooms.lobby = { at: [33.4, 13.4], yaw: PI };
  S.wall([b + 0.1, LIFTS[0].door], [b + 0.1, WET], y, L.top, 'paint', sand);
}

/** The way from the lifts past the stairs: panels of wood on the dry side, sand on the other, a line of light in the floor. */
function way(L) {
  const S = L.solid,
    y = L.y,
    wood = { back: 'wood', backcolor: OAK, finish: 'paint', color: '#d5cbbb' },
    door = (x, w = 1.05) => ({ from: x - w / 2, to: x + w / 2, y1: y + 2.25, trim: 'wood', trimcolor: '#7a4626' }),
    on = (x0, list) => list.map(h => ({ ...h, from: h.from - x0, to: h.to - x0 }));
  L.wall([X0, WAY + 0.1], [45.5, WAY + 0.1], { ...wood, back: 'paint', backcolor: '#cbb79c', holes: on(X0, [door(29.6), door(38.7)]) });
  L.wall([51.8, WAY + 0.1], [61.4, WAY + 0.1], { ...wood, holes: on(51.8, [door(54.2), door(59.1)]) });
  L.wall([61.4, WET + 0.1], [61.4, WAY + 0.1], { finish: 'paint', color: '#cbb79c' });
  L.wall([61.4, WET], [36.45, WET], { finish: 'cement', color: SEA, back: 'wood', backcolor: OAK, holes: [{ from: 61.4 - 44, to: 61.4 - 42.3, y1: y + 2.3, trim: 'cement', trimcolor: '#4a463f' }] });
  L.core({ x0: 51.8, z0: 22.3, x1: X1, z1: Z1 }, 'cement', { color: WALL });
  L.core({ x0: 61.5, z0: WET + 0.1, x1: X1, z1: 22.3 }, 'cement', { color: WALL });
  for (const [a, b] of [
    [36.6, 42.2],
    [44.1, 61.3],
  ])
    S.box(a, y + 0.02, WET + 0.06, b, y + 0.05, WET + 0.09, 'glow', { color: PALE, lit: false });
  for (let x = 37.6; x < 61; x += 1.9) L.lamps.push({ kind: 'ball', x, y: y + 0.12, z: WET + 0.25, r: 0.05, power: 0.45, reach: 4, color: WARM });
  for (let x = 38; x < 61; x += 2.4) L.downlight(x, 15.3, 1, 0.07);
  S.at(61.33, y + 1.65, 15.3, PI / 2, q => {
    const C = circle(0, 0, 0.42, 36);
    for (const [k, r0, r1, d, c] of [
      [0, 0, 0.72, 0.05, '#f3e6d2'],
      [1, 0.86, 1, 0.02, '#8d7455'],
    ])
      C.forEach((p, i) => {
        const e = C[(i + 1) % 36];
        q.quad([p[0] * r0, p[1] * r0, d], [p[0] * r1, p[1] * r1, d], [e[0] * r1, e[1] * r1, d], [e[0] * r0, e[1] * r0, d], k ? 'paint' : 'glow', { color: c, lit: false });
      });
  });
  L.lamps.push({ kind: 'area', x: 60.9, y: y + 2.7, z: 15.3, w: 0.3, d: 0.6, power: 1.4, color: WARM });
  shoes(L);
  stairhall(L);
}
/** A bench with places for shoes under it, and what the wall says to those who come from the gym. */
function shoes(L) {
  const S = L.solid,
    y = L.y,
    a = 40.4,
    b = 45.2,
    z = WAY;
  S.box(a, y + 0.42, z - 0.36, b, y + 0.47, z, 'wood', { color: '#b97a48' });
  for (let i = 0; i <= 8; i++) S.box(a + ((b - a) * i) / 8 - 0.012, y, z - 0.34, a + ((b - a) * i) / 8 + 0.012, y + 0.42, z, 'black', { lit: false });
  S.box(a, y + 0.2, z - 0.34, b, y + 0.22, z, 'black', { lit: false });
  L.block((a + b) / 2, z - 0.18, (b - a) / 2, 0.18, y, y + 0.47);
  for (let i = 0; i < 4; i++) L.seats.push({ x: a + 0.6 + i * 1.2, z: z - 0.2, y: y + 0.47, yaw: 0, name: 'bench' });
  L.sign(word('Sweat now, shine later.', 40, '#fff4e4'), (a + b) / 2, y + 1.75, z - 0.02, PI, 2.6, 0.4, { glow: true, fine: 260 });
}
/** Where the stairs from the studio arrive: a landing at their foot and a way past them on both sides. */
function stairhall(L) {
  const S = L.solid,
    y = L.y,
    sand = { color: '#cbb79c' };
  S.wall([45.6, Z1], [45.6, WAY + 0.1], y, L.top, 'paint', sand);
  S.wall([51.7, WAY + 0.1], [51.7, 22.3], y, L.top, 'lattice', {});
  S.wall([51.7, 22.3], [51.7, Z1], y, L.top, 'lattice', {});
  S.wall([51.7, Z1 - 0.01], [45.6, Z1 - 0.01], y, L.top, 'paint', sand);
  L.fence([45.55, WAY + 0.1], [45.55, Z1]);
  L.fence([51.75, WAY + 0.1], [51.75, Z1]);
  L.sign(word('↑  Studio · Shala · Gym', 46, '#fff4e4'), 48.2, y + 2.35, Z1 - 0.03, PI, 2.4, 0.32, { glow: true });
  for (const [x, z] of [
    [48.2, 25.9],
    [46.3, 18.6],
    [46.3, 22],
    [51.1, 20.6],
  ])
    L.downlight(x, z, 2.6, 0.1);
  for (const z of [18.4, 20.2, 22, 23.8]) L.lamps.push({ kind: 'ball', x: 51.4, y: y + 0.4, z, r: 0.1, power: 0.8, reach: 6, color: WARM });
  S.box(51.56, y + 0.02, WAY + 0.2, 51.6, y + 0.05, Z1 - 0.1, 'glow', { color: PALE, lit: false });
  L.marks.rooms.stairs = { at: [48.2, 25.6], yaw: 0 };
}

/** Two small rooms on the dry side: a couch for massage, and the tank one floats in. */
function care(L) {
  const S = L.solid,
    y = L.y,
    z0 = WAY + 0.2,
    z1 = 22.3,
    sand = { color: '#a98a6b' };
  L.wall([56.6, z0], [56.6, z1], { finish: 'paint', color: '#a98a6b', back: 'paint', backcolor: '#4f6a78' });
  S.wall([51.8, z1], [51.8, z0], y, L.top, 'terracotta', { color: '#b48a62' });
  S.wall([56.5, z1 - 0.01], [51.8, z1 - 0.01], y, L.top, 'paint', sand);
  S.box(52.6, y + 0.62, 19.2, 53.4, y + 0.78, 21.1, 'fabric', { color: '#ece4d6' });
  S.box(52.75, y, 19.5, 53.25, y + 0.62, 20.8, 'wood', { color: OAK });
  S.rod([52.8, y + 0.84, 19.45], [53.2, y + 0.84, 19.45], 0.07, 'fabric', { color: '#7b4a42', sides: 12, caps: true });
  L.block(53, 20.15, 0.42, 0.98, y, y + 0.8);
  L.marks.beds.massage = { x: 53, z: 20.2, y: +(y + 0.78).toFixed(2), yaw: 0, back: 0, long: 1.9 };
  S.box(55.95, y + 0.86, 18.4, 56.5, y + 0.92, 21.8, 'marble', { color: '#e3d9c8' });
  S.box(55.98, y, 18.45, 56.5, y + 0.86, 21.75, 'wood', { color: '#8a5430' });
  L.block(56.22, 20.1, 0.28, 1.7, y, y + 0.92);
  S.disc(56.2, y + 1.03, 19.2, 0.18, 0.11, 'ceramic', { sides: 24 });
  S.at(56.52, y + 1.65, 19.2, -PI / 2, q => q.at(0, 0, 0, 0, k => circle(0, 0, 0.34, 28).forEach((p, i, C) => k.quad([0, 0, 0.02], [p[0], p[1], 0.02], [C[(i + 1) % 28][0], C[(i + 1) % 28][1], 0.02], [0, 0, 0.02], 'steel', { color: '#a9a49a', lit: false }))));
  L.put('towels', 56.2, 20.6, PI / 2, { h: 0.92 });
  L.lamps.push({ kind: 'area', x: 54.2, y: y + 2.9, z: 19.6, w: 1, d: 1, power: 1.6, color: [1, 0.74, 0.48] });
  S.box(51.82, y + 2.72, z0, 51.95, y + 2.75, z1, 'glow', { color: '#ffd9a4', lit: false });
  L.sign(word('Holistic Therapies', 44, '#fff4e4'), 56, y + 1.72, WAY - 0.03 + 0.03, PI, 1.5, 0.28, { glow: true });

  S.wall([61.4, z0], [61.4, z1], y, L.top, 'paint', { color: '#4f6a78' });
  S.wall([61.4, z1 - 0.01], [56.7, z1 - 0.01], y, L.top, 'paint', { color: '#4f6a78' });
  S.cushion(59.1, y, 20.3, 1.7, 1.25, 2.6, 'white', { color: '#eef2f3', r: 0.45, puff: 0.6, fine: 8 });
  S.box(58.55, y + 0.62, 18.96, 59.65, y + 1.2, 19.02, 'glow', { color: '#8fc4ff', lit: false });
  L.block(59.1, 20.3, 0.88, 1.32, y, y + 1.3);
  L.marks.beds.float = { x: 59.1, z: 20.4, y: +(y + 0.45).toFixed(2), yaw: 0, back: 0, long: 2.2 };
  L.lamps.push({ kind: 'ball', x: 59.1, y: y + 1.6, z: 18.6, r: 0.2, power: 2.4, reach: 6, color: [0.45, 0.68, 1] });
  rain(L, 57.2, z1 - 0.03, PI, false);
  L.sign(word('Float', 50, '#fff4e4'), 60.6, y + 1.72, WAY, PI, 0.8, 0.28, { glow: true });
}

/** A basin of tiles with its water, lamps under it, steps to walk down with a rail on both sides, and the ground one walks on in it. */
function pool(L, { name, title, ring, beds, water, steps }) {
  const S = L.solid,
    y = L.y,
    low = y - DEEP,
    tile = { color: '#c3cfd0' },
    n = ring.length,
    cx = ring.reduce((s, p) => s + p[0], 0) / n,
    cz = ring.reduce((s, p) => s + p[1], 0) / n,
    grown = k =>
      ring.map((p, i) => {
        const a = ring[(i + n - 1) % n],
          b = ring[(i + 1) % n],
          u = [p[0] - a[0], p[1] - a[1]],
          v = [b[0] - p[0], b[1] - p[1]],
          lu = Math.hypot(...u),
          lv = Math.hypot(...v),
          nu = [u[1] / lu, -u[0] / lu],
          nv = [v[1] / lv, -v[0] / lv],
          c = 1 + nu[0] * nv[0] + nu[1] * nv[1],
          s = AREA(ring) > 0 ? 1 : -1;
        return [p[0] + (s * k * (nu[0] + nv[0])) / c, p[1] + (s * k * (nu[1] + nv[1])) / c];
      });
  S.slab(ring, low, 'pooltile', tile);
  S.slab(grown(0.32), y + 0.006, 'spatile', { color: '#6f665a', holes: [ring] });
  const wise = AREA(ring) > 0 ? ring : ring.slice().reverse();
  wise.forEach((p, i) => S.wall(p, wise[(i + 1) % n], low, y, 'pooltile', { color: '#a9b8ba' }));
  L.glass.slab(ring, y - WATER, 'water', { color: water, lit: false });
  L.hole(ring);
  for (const [a, b, c, d] of beds) L.floors.push({ kind: 'flat', x0: a, z0: b, x1: c, z1: d, y: low, sound: 'stone', top: 3, id: -1 });
  const run = 0.3,
    count = 7,
    ways = steps.map(({ at, yaw, wide }) => {
      const go = [Math.sin(yaw), -Math.cos(yaw)],
        side = [-go[1], go[0]],
        end = [at[0] + go[0] * run * count, at[1] + go[1] * run * count],
        P = (s, t) => [at[0] + go[0] * s + side[0] * t, at[1] + go[1] * s + side[1] * t],
        up = DEEP / count,
        half = wide / 2;
      for (let i = 0; i < count; i++) {
        const a = P(i * run, -half),
          b = P((i + 1) * run, half),
          top = y - up * (i + 1);
        if (i < count - 1) S.box(Math.min(a[0], b[0]), low, Math.min(a[1], b[1]), Math.max(a[0], b[0]), top, Math.max(a[1], b[1]), 'pooltile', { color: '#dfe6e6', skip: 'y', lit: true });
      }
      L.steps(at, end, wide, y, low, 'stone', { steps: count });
      for (const t of [-half, half]) {
        const p = P(-0.32, t),
          q = P(0.12, t),
          e = P(run * count - 0.1, t),
          bar = { color: '#6a5642', sides: 8 };
        S.pipe(
          [
            [p[0], y + 0.92, p[1]],
            [q[0], y + 0.92, q[1]],
            [e[0], low + 0.98, e[1]],
          ],
          0.026,
          'brass',
          bar
        );
        S.rod([p[0], y, p[1]], [p[0], y + 0.92, p[1]], 0.02, 'steel', { color: '#8d8b86', sides: 8 });
        S.rod([e[0], low, e[1]], [e[0], low + 0.98, e[1]], 0.02, 'steel', { color: '#8d8b86', sides: 8 });
        L.fence(P(0, t), P(run * count * 0.5, t), low, y + 0.9);
        L.fence(P(run * count * 0.5, t), P(run * count - 0.1, t), low, low + 1.1);
      }
      return { top: P(-0.55, 0).map(v => +v.toFixed(2)), foot: P(run * count + 0.45, 0).map(v => +v.toFixed(2)), yaw };
    });
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % n],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      at = s => [p[0] + ((q[0] - p[0]) * s) / l, p[1] + ((q[1] - p[1]) * s) / l];
    let from = 0;
    const gaps = steps
      .map(({ at: g, wide }) => [((g[0] - p[0]) * (q[0] - p[0]) + (g[1] - p[1]) * (q[1] - p[1])) / l, Math.abs((g[0] - p[0]) * (q[1] - p[1]) - (g[1] - p[1]) * (q[0] - p[0])) / l, wide / 2])
      .filter(([s, off]) => off < 0.05 && s > 0 && s < l)
      .sort((a, b) => a[0] - b[0]);
    for (const [s, , h] of [...gaps, [l, 0, 0]]) {
      if (s - h > from + 0.02) L.fence(at(from), at(s - h), low, y - 0.03);
      from = s + h;
    }
    const lights = Math.max(1, Math.floor(l / 1.5));
    for (let k = 0; k < lights; k++) {
      const [x, z] = at(((k + 0.5) * l) / lights),
        d = Math.hypot(cx - x, cz - z);
      L.lamps.push({ kind: 'ball', x: x + ((cx - x) / d) * 0.2, y: y - 0.4, z: z + ((cz - z) / d) * 0.2, r: 0.08, power: 1.9, reach: 5, color: name === 'skylight' ? [0.7, 1, 0.9] : [0.74, 0.9, 1] });
    }
  });
  L.marks.pools[name] = { ring, water: +(y - WATER).toFixed(2), floor: +low.toFixed(2), steps: ways };
  L.floors.push({ kind: 'basin', name: title, ring, y, deep: DEEP, water: +(y - WATER).toFixed(2), entry: ways[0].top, soak: ways[0].foot, yaw: ways[0].yaw, ways });
}
const AREA = R => R.reduce((s, p, i) => s + p[0] * R[(i + 1) % R.length][1] - R[(i + 1) % R.length][0] * p[1], 0);

/** Two rows of planks to sit on along a line of points, the upper one against the wall; light under both. */
function benches(L, line, { finish = 'deck', color = '#a5673c', line: tone = '#ffd9e4', tint = [1, 0.62, 0.78], power = 1.1, name }) {
  const S = L.solid,
    y = L.y;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      yaw = Math.atan2(b[1] - a[1], b[0] - a[0]),
      c = Math.cos(yaw),
      s = Math.sin(yaw),
      P = (u, v) => [a[0] + u * c - v * s, a[1] + u * s + v * c],
      solid = finish !== 'deck';
    S.at(a[0], 0, a[1], yaw, q => {
      for (const [v0, v1, h] of [
        [0, 0.62, 0.9],
        [0.62, 1.2, 0.46],
      ]) {
        q.box(0, y + h - (solid ? h : 0.07), v0, l, y + h, v1, finish, { color, lit: true, turn: false });
        q.box(0.05, y + h - 0.1, solid ? v1 : v1 - 0.09, l - 0.05, y + h - 0.075, solid ? v1 + 0.006 : v1 - 0.06, 'glow', { color: tone, lit: false });
        if (!solid) for (let k = 0.5; k < l; k += 1.4) q.box(k - 0.04, y, v1 - 0.16, k + 0.04, y + h - 0.07, v1 - 0.1, 'wood', { color: '#8a5230', lit: false });
      }
    });
    for (let u = 0.45; u < l; u += 0.9) {
      const [x, z] = P(u, 1.1);
      L.lamps.push({ kind: 'ball', x, y: y + 0.3, z, r: 0.05, power, reach: 4.5, color: tint });
    }
    for (const [v, h] of [
      [0.31, 0.9],
      [0.91, 0.46],
    ]) {
      const m = P(l / 2, v);
      L.block(m[0], m[1], l / 2, 0.3, y, y + h, yaw);
    }
    const n = Math.max(1, Math.floor((l - 0.4) / 0.85));
    for (let k = 0; k < n; k++)
      for (const [v, h, part] of [
        [0.4, 0.9, 'high'],
        [0.98, 0.46, 'low'],
      ]) {
        const [x, z] = P(((k + 0.5) * l) / n, v);
        if (part === 'high' && i > 1 && k === 0) continue;
        L.seats.push({ x, z, y: y + h, high: h, yaw: yaw + PI, name: 'bench', cabin: name });
      }
  }
}

/** One of the tiled couches as a place to lie: x, z at the hip, y the seat there, yaw the way the feet point, back how far its back is raised in degrees. */
function lie(L, name, cabin, x, z, yaw) {
  const hip = { x: +(x - Math.sin(yaw) * 0.2).toFixed(2), z: +(z + Math.cos(yaw) * 0.2).toFixed(2), y: +(L.y + 0.4).toFixed(2), yaw, back: 34, long: 1.9 };
  L.marks.beds[name] = hip;
  L.seats.push({ ...hip, name: 'lounger', cabin });
}

/** The dry sauna and, through a wall of glass, the red room with its couches. */
function heat(L) {
  const S = L.solid,
    y = L.y,
    x0 = 27.7,
    mid = 32.3,
    x1 = 36.4,
    z1 = 8.25,
    low = y + 2.42,
    wood = { color: '#a4663b' };
  S.slab(oblong(x0, Z0, mid, z1), y + 0.004, 'stonefloor', { color: '#8d877c' });
  S.wall([x0 + 0.02, z1], [x0 + 0.02, Z0 + 0.02], y, low, 'slats', { color: '#a4663b' });
  S.wall([x0, Z0 + 0.02], [mid, Z0 + 0.02], y, low, 'slats', { color: '#a4663b' });
  S.slab(oblong(x0, Z0, mid, z1), low, 'deck', { up: false, ...wood });
  S.wall([mid, z1 - 0.02], [x0, z1 - 0.02], y, low, 'slats', { color: '#a4663b' });
  L.fence([x0, z1], [x1, z1]);
  L.fence([x0, Z0], [x0, z1]);
  benches(L, [[x0 + 0.03, 7.9], [x0 + 0.03, Z0 + 0.03]], { name: 'Sauna' });
  benches(L, [[x0 + 1.24, Z0 + 0.03], [mid - 0.3, Z0 + 0.03]], { name: 'Sauna' });
  for (const [a, b] of [
    [[x0 + 0.04, 7.9], [x0 + 0.04, Z0 + 0.1]],
    [[x0 + 0.1, Z0 + 0.04], [mid - 0.3, Z0 + 0.04]],
  ]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    S.at(a[0], 0, a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), q => {
      q.box(0, y + 1.38, 0, l, y + 1.44, 0.16, 'wood', wood);
      q.box(0, y + 1.445, 0.02, l, y + 1.46, 0.05, 'glow', { color: '#f1ecff', lit: false });
    });
    for (let i = 0.5; i < l; i += 1.1) L.lamps.push({ kind: 'ball', x: a[0] + ((b[0] - a[0]) * i) / l + (a[0] === b[0] ? 0.12 : 0), y: y + 1.6, z: a[1] + ((b[1] - a[1]) * i) / l + (a[1] === b[1] ? 0.12 : 0), r: 0.05, power: 0.75, reach: 5, color: [1, 0.36, 0.2] });
  }
  S.box(mid - 1.25, y, 5, mid - 0.25, y + 0.72, 6, 'slats', { color: '#8f5631' });
  L.put('stones', mid - 0.75, 5.5, 0, { h: 0.08, scale: [1.1, 1, 1.5] });
  L.screen([mid, Z0], [mid, z1], { bars: 1.9, color: '#8a5230', finish: 'wood', holes: [{ from: 5.5, to: 6.5, y1: y + 2.1, leaf: 1, swing: 1.45 }], y1: low, thin: 0.03 });
  for (const s of [-1, 1]) S.wall(s > 0 ? [mid + 0.03, z1] : [mid - 0.03, Z0], s > 0 ? [mid + 0.03, Z0] : [mid - 0.03, z1], low, L.top, 'cement', { color: '#4a463f', lit: false });
  L.marks.rooms.sauna = { at: [30.6, 7.2], yaw: 0, door: [mid + 0.7, 7] };

  const red = { color: '#8c3a26' };
  S.slab(oblong(mid, Z0, x1, z1), y + 0.004, 'stonefloor', { color: '#6d5148' });
  L.wall([mid + 0.05, Z0 + 0.06], [x1, Z0 + 0.06], { finish: 'lattice', back: 'lattice', solid: false });
  S.wall([x1, z1 - 0.02], [mid, z1 - 0.02], y, L.top, 'slats', red);
  S.slab(oblong(mid, Z0, x1, z1), L.top - 0.004, 'cement', { up: false, color: '#5c463c' });
  L.wall([x1 + 0.05, Z0], [x1 + 0.05, z1], {
    finish: 'cement',
    color: '#5c463c',
    back: 'cement',
    backcolor: SEA,
    holes: [{ from: 4.6, to: 5.7, y1: y + 2.2, trim: 'cement', trimcolor: '#3c332d' }],
  });
  for (let i = 0; i < 3; i++) {
    const x = mid + 0.85 + i * 1.2;
    L.put('couch', x, 2.35, PI, {});
    lie(L, 'infrared' + (i + 1), 'Infrared', x, 2.35, PI);
    S.box(x - 0.2, y + 0.9, Z0 + 0.12, x + 0.2, y + 2.1, Z0 + 0.16, 'glow', { color: '#d5240f', lit: false });
    L.lamps.push({ kind: 'ball', x, y: y + 1.5, z: Z0 + 0.5, r: 0.2, power: 2, reach: 7, color: [1, 0.13, 0.07] });
  }
  S.box(mid + 0.1, y + 0.03, z1 - 0.06, x1 - 0.05, y + 0.06, z1 - 0.03, 'glow', { color: '#ff7a4a', lit: false });
  L.lamps.push({ kind: 'ball', x: 34.4, y: y + 0.3, z: z1 - 0.4, r: 0.1, power: 1.2, reach: 6, color: [1, 0.3, 0.16] });
  L.marks.rooms.infrared = { at: [34.2, 5], yaw: 0, door: [x1 + 0.8, 6.15] };
  L.sign(word('Sauna · Infrared', 46, '#fff4e4'), x1 + 0.12, y + 2.5, 6.15, -PI / 2, 1.7, 0.28, { glow: true });
}

/** The steam room: stone to the vault, a vault of small dark tiles, two rows to sit in lines of light. */
function steam(L) {
  const S = L.solid,
    y = L.y,
    x0 = 37.4,
    x1 = 41.3,
    z1 = 4.9,
    m = (x0 + x1) / 2,
    low = y + 2.05,
    stone = { color: '#867c6c' };
  S.wall([x0, z1], [x0, Z0 + 0.02], y, low, 'stonefloor', stone);
  S.wall([x0, Z0 + 0.02], [x1, Z0 + 0.02], y, low + 0.6, 'stonefloor', stone);
  S.wall([x1, Z0 + 0.02], [x1, z1], y, low, 'stonefloor', stone);
  for (const z of [1.9, 2.5, 3.1, 3.7, 4.3]) L.glass.wall([x0, z], [x1, z], y, low + 0.5, 'haze', { color: '#dfe3e2', uv: [[0, 0], [1, 0], [1, 1], [0, 1]] });
  const A = Array.from({ length: 15 }, (_, i) => {
    const t = (i / 14) * 2 - 1;
    return [m + (t * (x1 - x0)) / 2, low + 0.55 * Math.sqrt(Math.max(0, 1 - t * t))];
  });
  for (let i = 1; i < A.length; i++) S.quad([A[i - 1][0], A[i - 1][1], Z0], [A[i][0], A[i][1], Z0], [A[i][0], A[i][1], z1], [A[i - 1][0], A[i - 1][1], z1], 'mosaic', { color: '#4a4843' });
  S.wall([x1 + 0.1, z1 + 0.05], [x1 + 0.1, Z0], y, L.top, 'cement', { color: SEA });
  S.wall([x0 - 0.1, Z0], [x0 - 0.1, z1 + 0.05], y, L.top, 'cement', { color: SEA });
  S.wall([x0 - 0.1, z1 + 0.05], [x1 + 0.1, z1 + 0.05], y + 2.15, L.top, 'cement', { color: SEA });
  S.wall([x1, z1], [x0, z1], y + 2.15, L.top, 'mosaic', { color: '#3f4a4a', lit: false });
  L.fence([x0 - 0.05, Z0], [x0 - 0.05, z1]);
  L.fence([x1 + 0.05, Z0], [x1 + 0.05, z1]);
  L.screen([x0 - 0.1, z1], [x1 + 0.1, z1], { bars: 1.6, holes: [{ from: 2.7, to: 3.65, y1: y + 2.1, leaf: 1 }], y1: y + 2.16, color: '#3a3d3c' });
  benches(L, [[x0 + 0.02, z1 - 0.3], [x0 + 0.02, Z0 + 0.03]], { name: 'Steam', finish: 'stonefloor', color: '#8d8373', line: '#fff6e6', tint: [1, 0.92, 0.78], power: 2.6 });
  benches(L, [[x0 + 1.24, Z0 + 0.03], [x1 - 0.05, Z0 + 0.03]], { name: 'Steam', finish: 'stonefloor', color: '#8d8373', line: '#fff6e6', tint: [1, 0.92, 0.78], power: 2.6 });
  for (const [x, z] of [[39, 2.6], [40.4, 3.4]]) L.lamps.push({ kind: 'ball', x, y: y + 1.7, z, r: 0.3, power: 0.75, reach: 5, color: [1, 0.93, 0.82] });
  L.marks.rooms.steam = { at: [40, 3.9], yaw: 0, door: [40.4, 5.7] };
  L.sign(word('Steam', 50, '#fff4e4'), 38.6, y + 2.5, z1 + 0.07, 0, 0.9, 0.28, { glow: true });
}

/** The wet side: showers by the way in, warm couches, the room of the jets behind its lattice, the room under the skylight. */
function wet(L) {
  const S = L.solid,
    y = L.y;
  S.wall([36.5, WET], [36.5, 8.3], y, L.top, 'cement', { color: SEA });
  L.fence([36.45, 8.25], [36.45, WET]);
  glow(L, [41.4, Z0], [55.2, Z0], 1, { seat: true, deep: 0.5 });
  L.block(48.3, 1.25, 6.9, 0.26, y, y + 1);
  for (let i = 0; i < 4; i++) {
    const x = 45.1 + i * 1.15;
    rain(L, x, WET - 0.06, PI, false);
    S.box(x + 0.54, y, WET - 1.1, x + 0.6, y + 2.1, WET - 0.05, 'mosaic', { color: '#5f665f' });
    L.block(x + 0.57, WET - 0.58, 0.04, 0.53, y, y + 2.1);
    L.downlight(x, WET - 0.6, 0.7, 0.06);
  }
  L.marks.rooms.showers = { at: [45.1, 12.6], yaw: PI };
  for (let i = 0; i < 4; i++) {
    const x = 54.1 + i * 1.2;
    L.put('couch', x, 12.75, 0, {});
    lie(L, 'warm' + (i + 1), 'Heated couch', x, 12.75, 0);
  }
  glow(L, [58.9, WET - 0.05], [53.2, WET - 0.05], 1.15, { power: 1.1 });
  L.put('towels', 53, 13.4, 0, { h: 0.5, free: true });
  S.box(52.6, y, 13.1, 53.35, y + 0.5, 13.8, 'wood', { color: OAK });
  L.block(52.98, 13.45, 0.38, 0.36, y, y + 0.5);

  L.wall([55.2, 6.2], [55.2, 7.4], { finish: 'cement', color: SEA });
  L.wall([55.2, Z0], [55.2, 2.4], { finish: 'cement', color: SEA });
  S.wall([55.24, 2.4], [55.24, 6.2], y + 2.4, L.top, 'cement', { color: SEA, lit: false });
  S.wall([55.16, 6.2], [55.16, 2.4], y + 2.4, L.top, 'cement', { color: SEA, lit: false });
  lattice(L, [55.2, 7.4], [59.4, 7.4]);
  L.wall([59.4, 7.4], [68, 7.4], { finish: 'cement', color: SEA, back: 'lattice' });
  glow(L, [55.3, Z0], [68, Z0], 0.85, { power: 1.8, seat: true, deep: 0.42 });
  L.block(61.65, 1.2, 6.35, 0.22, y, y + 0.85);
  L.core({ x0: 68, z0: Z0, x1: X1, z1: 7.5 }, 'cement', { color: SEA });
  L.marks.rooms.jets = { at: [56.2, 4.3], yaw: PI / 2 };

  L.wall([59.4, 7.4], [59.4, 10.3], { finish: 'cement', color: '#6a6157', back: 'cement', backcolor: SEA });
  L.wall([59.4, 11.7], [59.4, WET], { finish: 'cement', color: '#6a6157', back: 'cement', backcolor: SEA });
  for (const s of [-1, 1]) S.wall(s > 0 ? [59.45, 10.3] : [59.35, 11.7], s > 0 ? [59.45, 11.7] : [59.35, 10.3], y + 2.3, L.top, 'cement', { color: SEA, lit: false });
  S.wall([70.6, 7.46], [70.6, WET], y, L.top, 'cement', { color: '#6a6157' });
  L.core({ x0: 70.6, z0: 7.5, x1: X1, z1: WET }, 'cement', { color: '#6a6157' });
  L.wall([X1, WET], [61.4, WET], { finish: 'cement', color: SEA, back: 'cement', backcolor: '#6a6157' });
  glow(L, [70.55, 7.6], [70.55, 13.9], 0.5, { power: 0.9, seat: true, deep: 0.45 });
  L.block(70.32, 10.7, 0.24, 3.2, y, y + 0.5);
  for (const z of [8.8, 10, 12.6]) L.seats.push({ x: 70.2, z, y: y + 0.5, yaw: -PI / 2, name: 'bench' });
  skylight(L);
  L.marks.rooms.skylight = { at: [66.9, 12.7], yaw: -PI / 2 };
  L.marks.pool = [42.4, 4.9];
  for (const [x, z] of [
    [38.2, 7.4],
    [42.6, 9.6],
    [46, 9.4],
    [42.6, 12.2],
    [50.6, 12],
    [54.4, 5],
    [56.6, 9.6],
    [62, 6.6],
  ])
    L.downlight(x, z, 0.55, 0.06);
}
/** Four steps of pale stone that narrow towards the light above the last pool. */
function skylight(L) {
  const S = L.solid,
    c = [63.4, 11],
    at = k => SKY.map(([x, z]) => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]),
    wise = AREA(SKY) > 0;
  let h = L.top;
  for (let i = 0; i < 4; i++) {
    const R = at(1 - i * 0.2),
      next = at(1 - (i + 1) * 0.2),
      up = h + 0.2;
    const W = wise ? R : R.slice().reverse();
    W.forEach((p, k) => S.wall(p, W[(k + 1) % 5], h, up, 'glow', { color: '#cfeee2', lit: false }));
    S.slab(R, up, 'white', { up: false, color: '#b9cdc3', holes: i < 3 ? [next] : [], lit: false });
    h = up;
  }
  L.lamps.push({ kind: 'area', x: c[0], y: L.top - 0.02, z: c[1], w: 2.6, d: 1.6, power: 10, reach: 9, color: [0.84, 1, 0.97] });
}
