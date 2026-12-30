import { Level } from './level.mjs';
import { circle, hash, oblong } from './kit.mjs';
import { FONT, LOBBY, SHAFT, lobby, rail, shelves, south, word } from './storeys.mjs';
import { curtain, over, parapet } from './townhall.mjs';
import { COLUMNS, DEEP, FLOORS, LIFTS, OPENING, SETBACK, STAIRS, TIP, endAt } from '../../src/norrsken/plan.js';
const PI = Math.PI,
  OAK = '#c39a6b',
  FLOOR = '#80684f',
  SLATS = '#b27a48',
  FRAME = '#1f1e1d',
  X0 = 23.5,
  Z0 = SETBACK,
  END = [endAt(DEEP), DEEP],
  SOFFIT = 4.7,
  /** The rooms of the club, each with the side its door is on. */
  LIVING = { x0: X0 + 0.1, z0: Z0, x1: 36.6, z1: 8.4 },
  SPEAKEASY = { x0: 36.8, z0: 19.6, x1: 48.6, z1: DEEP },
  KITCHEN = { x0: 56.4, z0: 18.4, x1: 61.2, z1: DEEP },
  RED = { x0: 61.4, z0: 17.6, x1: 73.8, z1: DEEP },
  BLUE = { x0: 80.8, z0: Z0, x1: 92, z1: 8.3 },
  BAR = { x0: 39, x1: 46.6, z0: 13, z1: 16.6 };

/** The whole fourth floor: windows on the beach and on the city, rooms along the walls, the opening of the Town Hall in the middle. */
export function club() {
  const L = new Level(4),
    S = L.solid,
    y = L.y,
    outline = [[X0, Z0], [endAt(Z0), Z0], END, [X0, DEEP]],
    room = r => oblong(r.x0, r.z0 + 0.02, r.x1, Math.min(r.z1, DEEP - 0.01)),
    carpets = [
      [RED, 'redcarpet', '#8a3a2b'],
      [SPEAKEASY, 'rug', '#9c8467'],
      [LIVING, 'rug', '#8b7f70'],
    ];
  S.slab(outline, y, 'oakfloor', { color: FLOOR, holes: [SHAFT, OPENING, ...carpets.map(([r]) => room(r))] });
  for (const [r, finish, color] of carpets) S.slab(room(r), y, finish, { color });
  S.slab(outline, L.top, 'spray', { up: false, holes: [SHAFT] });
  L.tread(X0, Z0, TIP, DEEP, y, 'wood');
  L.hole(SHAFT);

  const far = [endAt(BLUE.z1), BLUE.z1];
  L.facade([X0, Z0], [BLUE.x1, Z0], { shut: () => false, sill: 0.16 });
  L.facade(far, END, { shut: i => i % 4 === 3 });
  rail(L, [BLUE.x1, Z0], [endAt(Z0), Z0], y, { finish: 'steel', color: '#c8cac8' });
  rail(L, [endAt(Z0), Z0], far, y, { finish: 'steel', color: '#c8cac8' });
  L.facade(END, [STAIRS.x1, DEEP], { shut: () => false });
  L.facade([STAIRS.x0, DEEP], [X0, DEEP], { shut: () => false });
  L.facade([X0, DEEP], [X0, Z0], { shut: () => false });
  ledge(L);
  soffits(L);

  lobby(L, '4');
  S.slab(LOBBY, L.top - 0.3, 'paint', { up: false, color: '#b9a184' });
  S.box(36.2, y + 2.72, LIFTS[0].door, 36.5, L.top, STAIRS.z0, 'paint', { color: '#e6dccb' });
  S.wall([STAIRS.x0, STAIRS.z0], [STAIRS.x0, LIFTS[0].door], L.top - 0.3, L.top, 'white', { lit: false });
  L.core({ x0: STAIRS.x1, z0: STAIRS.z0, x1: 36.5, z1: DEEP - 0.12 }, 'darkslats');
  L.core({ x0: 27.7, z0: LIVING.z1, x1: 36.5, z1: 8.6 }, 'wood', { color: '#8a5c3a' });
  L.sign(
    `<text x='50%' y='44' text-anchor='middle' font-size='46' font-weight='700' letter-spacing='1' fill='#8d5c33' stroke='#ffc27a' stroke-width='1.1' paint-order='stroke' ${FONT}>&lt;norrsken&gt;</text><text x='64%' y='88' text-anchor='middle' font-size='46' font-weight='700' letter-spacing='1' fill='#8d5c33' stroke='#ffc27a' stroke-width='1.1' paint-order='stroke' ${FONT}>club</text>`,
    34.4,
    y + 1.85,
    STAIRS.z0 - 0.03,
    PI,
    2.5,
    1,
    { glow: true, fine: 240 }
  );
  for (let i = -1; i <= 1; i++) L.lamps.push({ kind: 'ball', x: 34.4 + i * 0.8, y: y + 1.85, z: STAIRS.z0 - 0.3, r: 0.1, power: 0.7, reach: 5, color: [1, 0.66, 0.34] });
  for (let i = 0; i < 4; i++) L.downlight(29 + i * 2.05, 13.6, 0.6, 0.07, L.top - 0.32);
  for (const c of COLUMNS) {
    const z = c.z < Z0 + 0.4 ? Z0 + 0.7 : c.z,
      shaft = c.z === 9.25 && Math.abs(c.x - 54.45) < 5;
    if (hidden(c.x, z)) continue;
    S.at(c.x, 0, z, 0, q =>
      q.lathe(
        [
          [c.r, shaft ? y - 0.6 : y],
          [c.r, L.top],
        ],
        'white',
        { sides: 24, color: '#e5dccb' }
      )
    );
    L.pillar(c.x, z, c.r);
  }

  parapet(L);
  bar(L);
  living(L);
  speakeasy(L);
  kitchen(L);
  dine(L);
  lounge(L);
  tip(L);
  windowTables(L);
  south(L);
  reading(L);
  for (let x = 37.6; x < 92; x += 2.6)
    for (const z of [6.6, 9.4, 12.2, 15.2, 17.4])
      if (x < endAt(z) - 1.5 && !(x > 76.5 && z < 8.6) && !over(x, z, 0.9) && !(x > BAR.x0 - 0.6 && x < BAR.x1 + 0.8 && z > 12.4 && z < 17.2) && !hidden(x, z)) L.downlight(x, z, 0.75, 0.08);
  return L;
}
/** Whether a place lies inside something solid of this floor. */
const hidden = (x, z) =>
  (x > STAIRS.x0 - 0.3 && x < 36.8 && z > STAIRS.z0 - 0.2) ||
  (x > 27.4 && x < 36.6 && z > 8.2 && z < 11.2) ||
  (x > KITCHEN.x0 - 0.2 && x < KITCHEN.x1 + 0.2 && z > KITCHEN.z0 - 0.2) ||
  FLOORS[3].cores.some(b => b.x0 > 70 && x > b.x0 - 0.35 && x < b.x1 + 0.35 && z > b.z0 - 0.35 && z < b.z1 + 0.35);

/** Outside the windows on the beach: the ledge behind the top edge of the green glass front. */
function ledge(L) {
  const S = L.solid,
    y = L.y;
  S.slab(
    [
      [X0, 0],
      [TIP, 0],
      [endAt(Z0), Z0],
      [X0, Z0],
    ],
    y - 0.35,
    'paving',
    { color: '#c9c4b8' }
  );
  S.wall([TIP, 0.08], [X0, 0.08], y - 0.35, y + 0.35, 'white', { color: '#dfe7dd' });
  S.wall([X0, 0.09], [TIP, 0.09], y - 0.35, y + 0.35, 'white', { color: '#dfe7dd' });
  S.slab(oblong(X0, -0.06, TIP - 0.1, 0.1), y + 0.35, 'steel', { color: '#c6cbc8', lit: false });
}
/** The smooth lower ceilings along both rows of windows. */
function soffits(L) {
  const S = L.solid,
    h = L.top - 0.34,
    o = { up: false, color: '#ece4d5' };
  S.slab(
    [
      [X0, Z0],
      [endAt(Z0), Z0],
      [endAt(SOFFIT), SOFFIT],
      [X0, SOFFIT],
    ],
    h,
    'white',
    o
  );
  S.wall([X0, SOFFIT], [endAt(SOFFIT), SOFFIT], h, L.top, 'white', { color: '#ece4d5' });
}
/** A ceiling of panels between bars of wood, as the rooms of the club have it. */
function coffers(L, r, color = '#a9825a') {
  const S = L.solid,
    h = L.top - 0.36,
    nx = Math.round((r.x1 - r.x0) / 1.25),
    nz = Math.round((r.z1 - r.z0) / 1.25);
  S.slab(oblong(r.x0, r.z0, r.x1, r.z1), h, 'paint', { up: false, color });
  for (let i = 1; i < nx; i++) {
    const x = r.x0 + ((r.x1 - r.x0) * i) / nx;
    S.box(x - 0.03, h - 0.05, r.z0, x + 0.03, h, r.z1, 'wood', { color: '#6d452a', skip: 'YzZ', lit: false });
  }
  for (let i = 1; i < nz; i++) {
    const z = r.z0 + ((r.z1 - r.z0) * i) / nz;
    S.box(r.x0, h - 0.05, z - 0.03, r.x1, h, z + 0.03, 'wood', { color: '#6d452a', skip: 'YxX', lit: false });
  }
  return h;
}
/** Dark frames with panes and a curtain behind them, as the rooms of the club are closed. */
function frames(L, a, b, holes = [], { drapes = [], side = 1 } = {}) {
  for (const [p, q] of [
    [a, b],
    [b, a],
  ])
    L.solid.wall(p, q, L.top - 0.35, L.top, 'paint', { color: '#e6dccb', lit: true });
  L.screen(a, b, { holes, bars: 1.3, color: FRAME, y1: L.top - 0.34, thin: 0.03 });
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    at = s => [a[0] + u[0] * s - u[1] * 0.16 * side, a[1] + u[1] * s + u[0] * 0.16 * side];
  for (const h of [0.95, 2.35]) L.solid.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(u[1], u[0]), q => bars(q, l, holes, L.y + h));
  for (const [p, q] of drapes) curtain(L, [at(p), at((p + q) / 2), at(q)], L.y + 0.03, L.top - 0.4, '#cfc6b6');
}
/** The bars that cross the panes, but not the doors. */
function bars(q, l, holes, h) {
  let s = 0;
  for (const o of [...holes, { from: l, to: l }]) {
    if (o.from - s > 0.1) q.box(s - l / 2, h, -0.02, o.from - l / 2, h + 0.03, 0.02, 'black', { color: FRAME, lit: false });
    s = o.to;
  }
}

/** Skapa: the counter of blue tiles with the bottles over it, and the great oval table under lamps of amber. */
function bar(L) {
  const S = L.solid,
    y = L.y,
    { x0, x1, z0, z1 } = BAR,
    m = (z0 + z1) / 2,
    turn = k => [[x1, z1 + k], [x0 + 1.5, z1 + k], ...circle(x0 + 1.5, m, 1.5 + k, 16, PI / 2, PI * 1.5, (z1 - z0) / 2 + k), [x1, z0 - k]],
    top = [...turn(0.12), ...turn(-0.5).reverse()],
    stone = { color: '#ded3c0' };
  S.band(turn(0).reverse(), y, y + 1.05, 'bluetile');
  S.slab(top, y + 1.11, 'marble', stone);
  S.slab(top, y + 1.05, 'marble', { up: false, ...stone });
  S.band(turn(0.12).reverse(), y + 1.05, y + 1.11, 'marble', { ...stone, lit: false });
  S.band(turn(-0.5), y, y + 1.05, 'wood', { color: '#5f3f29' });
  S.band(turn(0.02).reverse(), y, y + 0.09, 'brass');
  L.fences(turn(0), y, y + 1.15, true);
  S.box(x1, y, z0 - 0.1, x1 + 0.45, L.top, z1 + 0.1, 'slats', { color: '#8d5c38' });
  L.block(x1 + 0.22, m, 0.24, (z1 - z0) / 2 + 0.1, y, L.top);
  for (let r = 0; r < 3; r++) {
    const h = y + 1.1 + r * 0.52;
    S.box(x1 - 0.3, h, z0 + 0.2, x1, h + 0.03, z1 - 0.2, 'wood', { color: '#8a5a36', lit: false });
    S.box(x1 - 0.03, h + 0.06, z0 + 0.2, x1 - 0.005, h + 0.46, z1 - 0.2, 'glow', { color: '#d98a3c', lit: false });
    bottles(L, x1 - 0.16, h + 0.03, z0 + 0.35, z1 - 0.3, r);
  }
  for (let i = 0; i < 5; i++) L.lamps.push({ kind: 'ball', x: x1 - 0.5, y: y + 2, z: z0 + 0.5 + i * 0.6, r: 0.1, power: 1.1, color: [1, 0.7, 0.4] });
  const rack = turn(-0.12),
    inner = turn(-0.42).reverse();
  for (const h of [0.34, 0.72]) {
    S.slab([...rack, ...inner], L.top - h, 'wood', { color: '#a3703f', lit: false });
    S.slab([...rack, ...inner], L.top - h - 0.035, 'wood', { color: '#a3703f', up: false, lit: false });
    S.band(rack.slice().reverse(), L.top - h - 0.035, L.top - h, 'wood', { color: '#a3703f', lit: false });
  }
  for (const z of [z0 + 0.27, z1 - 0.27]) {
    bottles(L, null, L.top - 0.72, x0 + 1.5, x1 - 0.1, 7, z);
    for (let x = x0 + 1.5; x <= x1; x += 1.2) for (const k of [-0.13, 0.13]) S.rod([x, L.top - 0.75, z + k], [x, L.top, z + k], 0.01, 'black', { sides: 4 });
  }
  for (let i = 0; i < 6; i++) {
    L.put('barstool', x0 + 1.8 + i * 0.82, z1 + 0.5, 0);
    L.put('barstool', x0 + 1.8 + i * 0.82, z0 - 0.5, PI);
  }
  L.put('espresso', x1 - 1.2, z0 + 0.22, 0, { h: 1.11, scale: 0.85 });
  L.put('till', x0 + 2.2, z1 - 0.22, 0, { h: 1.11 });
  L.marks.bar = [x0 + 4.6, m];
  table(L, 45.6, 9.3);
}
/** The oval table on its striped rug, eight chairs, seven lamps of amber. */
function table(L, x, z) {
  L.put('clubtable', x, z);
  L.solid.slab(oblong(x - 2.9, z - 1.9, x + 2.9, z + 1.9), L.y + 0.012, 'rug', { color: '#6f7072' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + 0.39;
    L.put('clubchair', x + Math.cos(a) * 1.95, z + Math.sin(a) * 1.25, a - PI / 2);
  }
  for (const [dx, dz, h] of [
    [-1, 0, 1.95],
    [-0.62, 0.25, 2.35],
    [-0.1, -0.2, 1.8],
    [0.35, 0.15, 2.3],
    [0.8, -0.1, 1.75],
    [1.1, 0.3, 2.45],
    [0.1, 0.42, 2.55],
  ]) {
    L.put('amber', x + dx, z + dz, 0, { h });
    L.lamps.push({ kind: 'ball', x: x + dx, y: L.y + h, z: z + dz, r: 0.15, power: 0.95, color: [1, 0.7, 0.42] });
  }
}
/** Tables by the windows on the beach, a branch of small white lamps over each. */
function windowTables(L) {
  for (const [x, z] of [
    [38.6, 3.1],
    [41.9, 3.1],
    [45.2, 3.1],
    [48.4, 3.1],
  ]) {
    L.put('oaktable', x, z);
    L.around('clubchair', x, z, 0.92, 4, 0.78);
    L.put('branch', x, z, 0, { h: 2.05 });
    L.lamps.push({ kind: 'area', x, y: L.y + 2, z, w: 1, d: 0.1, power: 1, color: [1, 0.86, 0.66] });
  }
  for (const [x, z, k] of [
    [37.2, 1.9, 'ficus'],
    [43.5, 1.95, 'dracaena'],
    [50.4, 1.9, 'ficus'],
    [59.4, 1.9, 'dracaena'],
    [48.7, 16.9, 'philo'],
    [60.9, 14.8, 'ficus'],
  ])
    L.put(k, x, z, x);
  for (const x of [53, 56]) L.put('greensofa', x, 2.1, PI);
  L.put('lowround', 54.5, 3.1);
}

/** The living room at the end by the beach: a plaster wall of circles, a table with cane chairs, sofas. */
function living(L) {
  const S = L.solid,
    y = L.y,
    r = LIVING,
    x = r.x0 + 0.05,
    line = { color: '#f4ecdf', lit: false };
  coffers(L, { ...r, z0: r.z0 + 0.12 });
  L.wall([x, r.z1], [x, r.z0 + 0.1], { finish: 'paint', color: '#ddd2c2', y1: L.top - 0.36 });
  const ring = (z, h, R, a0 = 0, a1 = PI * 2) => {
    const n = Math.round(24 * ((a1 - a0) / (PI * 2)));
    for (let i = 0; i < n; i++) {
      const [p, q] = [i, i + 1].map(k => a0 + ((a1 - a0) * k) / n);
      S.rod([x + 0.055, y + h + Math.sin(p) * R, z - Math.cos(p) * R], [x + 0.055, y + h + Math.sin(q) * R, z - Math.cos(q) * R], 0.014, 'paint', { ...line, sides: 4 });
    }
  };
  ring(6.7, 1.95, 0.72);
  ring(3.4, 1.95, 0.72);
  ring(5, 1.2, 0.62, 0, PI);
  ring(5.1, 2.35, 0.5, PI, PI * 1.5);
  for (const [z, a, b] of [
    [7.6, 0, 2.7],
    [5.65, 0, 2.7],
    [4.3, 0, 1.6],
    [2.5, 0, 2.7],
  ])
    S.rod([x + 0.055, y + a, z], [x + 0.055, y + b, z], 0.012, 'paint', { ...line, sides: 4 });
  frames(L, [r.x1, r.z0], [r.x1, r.z1], [{ from: 3.4, to: 5 }], { drapes: [[0.2, 1.6]], side: 1 });
  frames(L, [27.7, r.z1], [r.x0, r.z1], [{ from: 1.2, to: 2.7 }]);
  L.put('canetable', 25.9, 4.4, PI / 2);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) L.put('canechair', 25.9 + s * 0.78, 3.6 + i * 0.75, (-s * PI) / 2);
  L.put('canechair', 25.9, 2.75, PI);
  L.put('canechair', 25.9, 6.05, 0);
  for (const [dx, dz, h] of [
    [-0.12, -0.32, 1.75],
    [0.1, 0, 1.62],
    [-0.05, 0.34, 1.7],
  ]) {
    L.put('cylinder', 25.9 + dx, 4.4 + dz, 0, { h });
    L.lamps.push({ kind: 'spot', x: 25.9 + dx, y: y + h, z: 4.4 + dz, r: 0.08, power: 1.2, color: [1, 0.82, 0.6] });
  }
  L.put('sofa', 30.6, 7.6, 0);
  L.put('lowtable', 30.6, 5.9);
  L.put('tanlounge', 29.7, 4.4, PI - 0.2);
  L.put('tanlounge', 31.5, 4.4, PI + 0.2);
  L.put('leathersofa', 34, 5, -PI / 2);
  L.put('sideboard', 34.8, 5, PI / 2);
  L.put('tablelamp', 34.8, 4.4, 0, { h: 0.78 });
  L.put('dracaena', 28.3, 2.1, 1, { scale: 1.2 });
  L.put('ficus', 35.8, 7.7, 2);
  L.downlight(30.6, 5, 1, 0.09, L.top - 0.38);
  L.downlight(33.4, 5, 1, 0.09, L.top - 0.38);
  curtain(L, [[24, 1.55], [24.6, 1.55], [25.1, 1.55]], y + 0.03, L.top - 0.4, '#d6ccbd');
  curtain(L, [[35, 1.55], [35.6, 1.55], [36.2, 1.55]], y + 0.03, L.top - 0.4, '#d6ccbd');
}

/** Beside the stairs on the city side: green booths against a wall of oak. */
function reading(L) {
  const S = L.solid,
    y = L.y,
    x = STAIRS.x0 - 0.06;
  L.wall([x, STAIRS.z0], [x, DEEP - 0.1], { finish: 'wood', color: '#b98450' });
  for (let i = 0; i < 4; i++) {
    const z = 17.6 + i * 2.5,
      green = { color: '#59633c' };
    S.box(x - 0.62, y, z - 1.1, x - 0.05, y + 0.42, z + 1.1, 'velvet', green);
    S.box(x - 0.2, y + 0.42, z - 1.1, x - 0.05, y + 1.05, z + 1.1, 'velvet', green);
    L.block(x - 0.33, z, 0.29, 1.1, y, y + 0.8);
    for (const s of [-0.5, 0.5]) L.seats.push({ x: x - 0.42, z: z + s, y: y + 0.42, yaw: -PI / 2, name: 'booth' });
    L.put('cafetable', x - 1, z, 0, { scale: [1, 1, 1.2] });
    L.put('woodchair', x - 1.85, z, PI / 2, { scale: 0.9 });
    if (i < 3) L.put('tablelamp', x - 0.18, z + 1.25, 0, { h: 1.05, free: true });
  }
  L.put('lady', 24.5, 12.2, PI / 2);
  L.put('lady', 26.6, 10.4, PI + 0.5);
  L.put('lowround', 25.6, 12);
  L.put('ficus', 24.3, 9.4, 1);
  L.put('dracaena', 24.3, 26.4, 2);
  for (const z of [10.4, 13, 17.6, 20.1, 22.6, 25.1]) L.downlight(25.6, z, 0.8, 0.09);
}

/** The speakeasy: grey panels, amber shelves behind a long counter, a curved sofa by the window, an oval table under a lamp of black and red rings. */
function speakeasy(L) {
  const S = L.solid,
    y = L.y,
    r = SPEAKEASY,
    PANEL = '#8f9184',
    h = coffers(L, r, '#9a7048');
  L.wall([r.x1, r.z0], [r.x0, r.z0], { finish: 'slats', color: SLATS, back: 'paint', backcolor: PANEL, y1: L.top, holes: [{ from: 1, to: 2.3, y1: y + 2.35, trim: 'wood', trimcolor: '#4b2f1c' }] });
  L.wall([r.x0, r.z0], [r.x0, DEEP - 0.1], { finish: 'darkslats', back: 'paint', backcolor: PANEL });
  L.wall([r.x1, DEEP - 0.1], [r.x1, r.z0], { finish: 'slats', color: SLATS, back: 'paint', backcolor: PANEL });
  for (let z = r.z0 + 1.2; z < DEEP - 0.6; z += 1.2) for (const x of [r.x0 + 0.055, r.x1 - 0.065]) S.box(x, y, z, x + 0.012, h, z + 0.03, 'paint', { color: '#7c7e72', lit: false });
  const bx = r.x0 + 1.9;
  S.box(bx - 0.6, y, r.z0 + 1.4, bx, y + 1.04, DEEP - 1.6, 'wood', { color: '#7b4a2c' });
  S.box(bx - 0.66, y + 1.04, r.z0 + 1.34, bx + 0.12, y + 1.1, DEEP - 1.54, 'marble', { color: '#e8e0d2' });
  L.block(bx - 0.28, (r.z0 + DEEP) / 2 - 0.1, 0.4, (DEEP - r.z0) / 2 - 1.5, y, y + 1.1);
  for (let i = 0; i < 6; i++) L.put('barstool', bx + 0.45, r.z0 + 1.9 + i * 0.82, PI / 2 + PI);
  for (let i = 0; i < 7; i++) {
    const z = r.z0 + 1.8 + i * 0.74;
    L.put('cube', bx - 0.2, z, 0, { h: 1.95 });
    L.lamps.push({ kind: 'ball', x: bx - 0.2, y: y + 1.9, z, r: 0.08, power: 0.5, reach: 5, color: [1, 0.76, 0.46] });
  }
  const shelf = (x, z, wide, side) => {
    for (let k = 0; k < 3; k++) {
      const b = y + 1.35 + k * 0.42,
        [p, q] = side === 'w' ? [x + 0.05, x + 0.28] : [z, z + wide];
      if (side === 'w') {
        S.box(p, b - 0.02, z, q, b, z + wide, 'wood', { color: '#8a5a36', lit: false });
        S.box(p, b, z, p + 0.01, b + 0.4, z + wide, 'glow', { color: '#dc8a36', lit: false });
        bottles(L, x + 0.17, b, z + 0.06, z + wide - 0.05, k + z);
      } else {
        S.box(x, b - 0.02, z + 0.06, x + wide, b, z + 0.28, 'wood', { color: '#8a5a36', lit: false });
        S.box(x, b, z + 0.055, x + wide, b + 0.4, z + 0.065, 'glow', { color: '#dc8a36', lit: false });
        bottles(L, null, b, x + 0.06, x + wide - 0.05, k + x, z + 0.17);
      }
    }
  };
  shelf(r.x0, r.z0 + 2, 4, 'w');
  shelf(r.x1 - 6.2, r.z0, 1.5);
  shelf(r.x1 - 4.2, r.z0, 1.5);
  for (const z of [21.6, 23, 24.4, 25.4]) L.lamps.push({ kind: 'ball', x: r.x0 + 0.5, y: y + 1.9, z, r: 0.15, power: 1.1, color: [1, 0.68, 0.38] });
  for (const x of [r.x1 - 5.4, r.x1 - 3.4]) L.lamps.push({ kind: 'ball', x, y: y + 1.9, z: r.z0 + 0.5, r: 0.15, power: 1.1, color: [1, 0.68, 0.38] });
  const tx = 45.4,
    tz = 22.7;
  L.put('clubtable', tx, tz, 0, { scale: [0.95, 1, 0.95] });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + 0.39;
    L.put('blackchair', tx + Math.cos(a) * 1.9, tz + Math.sin(a) * 1.3, a - PI / 2);
  }
  L.put('rings', tx, tz, 0, { h: 1.85 });
  L.lamps.push({ kind: 'area', x: tx, y: y + 1.84, z: tz, w: 0.8, d: 0.8, power: 3.2, color: [1, 0.74, 0.52] });
  for (const x of [42.8, 44.65])
    S.at(x, y + 1.95, r.z0 + 0.09, 0, q => {
      const C = circle(0, 0, 0.17, 28);
      C.forEach((p, i) => {
        const g = C[(i + 1) % 28];
        q.quad([p[0] * 0.55, p[1] * 0.55, 0.03], [p[0], p[1], 0], [g[0], g[1], 0], [g[0] * 0.55, g[1] * 0.55, 0.03], 'white', { color: '#f2ede2', lit: false });
        q.quad([0, 0, 0.028], [p[0] * 0.55, p[1] * 0.55, 0.028], [g[0] * 0.55, g[1] * 0.55, 0.028], [0, 0, 0.028], 'glow', { color: '#ffcf98', lit: false });
      });
    });
  L.put('curvesofa', 41.9, 25.4, 0, { scale: 0.95 });
  L.block(41.9, 25.6, 1.6, 0.5, y, y + 0.75);
  L.put('lowround', 41.9, 23.9);
  L.put('plychair', 40.9, 22.6, PI - 0.4);
  L.put('plychair', 42.8, 22.5, PI + 0.4);
  L.put('ficus', 47.9, 26.4, 1);
  curtain(L, [[37.2, DEEP - 0.3], [38, DEEP - 0.3], [38.8, DEEP - 0.3]], y + 0.03, h - 0.05, '#cfc6b6');
  curtain(L, [[47, DEEP - 0.3], [47.7, DEEP - 0.3], [48.4, DEEP - 0.3]], y + 0.03, h - 0.05, '#cfc6b6');
  L.sign(word('Speakeasy', 54, '#ffd9a0'), r.x1 - 4, y + 2.3, r.z0 - 0.07, PI, 1.7, 0.32, { glow: true });
}

/** The kitchen: a block of slats with a pass of green tiles, glass cupboards lit from behind, booths before it. */
function kitchen(L) {
  const S = L.solid,
    y = L.y,
    k = KITCHEN,
    slat = { color: SLATS },
    p = [57.3, 60.3];
  S.wall([k.x0, k.z0], [k.x0, DEEP - 0.1], y, L.top, 'slats', slat);
  S.wall([k.x1, DEEP - 0.1], [k.x1, k.z0], y, L.top, 'slats', slat);
  L.wall([k.x1, k.z0 + 0.05], [k.x0, k.z0 + 0.05], { finish: 'slats', ...slat, holes: [{ from: k.x1 - p[1], to: k.x1 - p[0], y0: y + 1.08, y1: y + 1.95, trim: 'wood', trimcolor: '#8a5a36' }] });
  L.fences(oblong(k.x0, k.z0, k.x1, DEEP - 0.1), y, L.top);
  S.wall([p[1] + 0.3, k.z0 + 1.6], [p[0] - 0.3, k.z0 + 1.6], y + 0.9, y + 2.5, 'bluetile', { color: '#1f4a35' });
  S.wall([p[0] - 0.3, k.z0 + 1.6], [p[0] - 0.3, k.z0 + 0.1], y + 0.9, y + 2.5, 'bluetile', { color: '#1f4a35' });
  S.wall([p[1] + 0.3, k.z0 + 0.1], [p[1] + 0.3, k.z0 + 1.6], y + 0.9, y + 2.5, 'bluetile', { color: '#1f4a35' });
  S.slab(oblong(p[0] - 0.3, k.z0 + 0.1, p[1] + 0.3, k.z0 + 1.6), y + 1.06, 'steel');
  S.slab(oblong(p[0] - 0.3, k.z0 + 0.1, p[1] + 0.3, k.z0 + 1.6), y + 2.5, 'dark', { up: false });
  for (let i = 0; i < 3; i++) {
    const x = p[0] + 0.4 + i * 1.1;
    L.put('sagedome', x, k.z0 + 0.5, 0, { h: 1.62, scale: [0.4, 0.5, 0.4] });
    L.lamps.push({ kind: 'spot', x, y: y + 1.62, z: k.z0 + 0.5, r: 0.05, power: 1.2, color: [1, 0.76, 0.44] });
  }
  for (const z of [19.1, 20, 20.9, 21.8]) {
    S.box(k.x0 - 0.05, y + 0.95, z, k.x0, y + 2.45, z + 0.82, 'wood', { color: '#a8703c', lit: false });
    S.box(k.x0 - 0.06, y + 1.05, z + 0.12, k.x0 - 0.05, y + 2.35, z + 0.7, 'glow', { color: '#d99a45', lit: false });
    for (let i = 1; i < 5; i++) S.box(k.x0 - 0.07, y + 1.05 + i * 0.26, z + 0.12, k.x0 - 0.06, y + 1.07 + i * 0.26, z + 0.7, 'wood', { color: '#8a5a36', lit: false });
    S.box(k.x0 - 0.05, y + 0.05, z, k.x0, y + 0.9, z + 0.82, 'wood', { color: '#a8703c', lit: false });
  }
  booth(L, 56.6, 61, k.z0 - 0.75);
  for (const [x, z] of [
    [50.6, 25],
    [54, 25],
    [50.4, 20.8],
  ]) {
    L.put('oaktable', x, z);
    L.around('clubchair', x, z, 0.92, 4, 0.78);
    L.put('branch', x, z, 0, { h: 2.05 });
    L.lamps.push({ kind: 'area', x, y: y + 2, z, w: 1, d: 0.1, power: 1, color: [1, 0.88, 0.7] });
  }
  L.put('dracaena', 49.4, 26.5, 1);
  L.put('ficus', 55.6, 26.4, 2);
}
/** A long upholstered bench with its back to a low wall topped with ribbed glass, small tables before it. */
function booth(L, x0, x1, z) {
  const S = L.solid,
    y = L.y,
    grey = { color: '#9a9b93' };
  S.box(x0, y, z, x1, y + 0.98, z + 0.12, 'wood', { color: '#b07a45' });
  S.box(x0 + 0.05, y + 0.98, z + 0.03, x1 - 0.05, y + 1.26, z + 0.09, 'glow', { color: '#5c5f58', lit: false });
  S.box(x0, y + 1.26, z, x1, y + 1.3, z + 0.12, 'wood', { color: '#b07a45', lit: false });
  S.box(x0 + 0.08, y, z - 0.6, x1 - 0.08, y + 0.44, z, 'fabric', grey);
  S.box(x0 + 0.08, y + 0.44, z - 0.16, x1 - 0.08, y + 0.92, z, 'fabric', grey);
  for (const x of [x0, x1 - 0.08]) S.box(x, y, z - 0.62, x + 0.08, y + 0.7, z, 'wood', { color: '#b07a45' });
  L.block((x0 + x1) / 2, z - 0.24, (x1 - x0) / 2, 0.36, y, y + 0.9);
  const n = Math.round((x1 - x0) / 1.7);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / n;
    L.put('cafetable', x, z - 0.95, 0, { scale: [1.1, 1, 1] });
    L.put('barnchair', x, z - 1.65, PI);
    L.seats.push({ x, z: z - 0.42, y: y + 0.44, yaw: 0, name: 'booth' });
  }
}

/** The dining room: red carpet, dark frames, tables for four, books in a shelf of plaster. */
function dine(L) {
  const S = L.solid,
    y = L.y,
    r = RED,
    h = coffers(L, r, '#a07452');
  frames(L, [r.x0, r.z0], [r.x1, r.z0], [{ from: 2.4, to: 3.9 }], { drapes: [[4.4, 7.2], [0.3, 1.9], [8.6, 12]], side: 1 });
  frames(L, [r.x0, DEEP - 0.1], [r.x0, r.z0], [], { drapes: [[0.4, 3], [6.2, 9.2]], side: 1 });
  L.wall([r.x1, r.z0], [r.x1, DEEP - 0.1], { finish: 'paint', color: '#d9b9a2', back: 'paint', backcolor: '#e4d8c6', y1: L.top });
  S.box(r.x1 - 0.16, y, r.z0 + 0.4, r.x1 - 0.05, y + 1.05, DEEP - 0.6, 'paint', { color: '#b9705a' });
  S.box(r.x1 - 0.3, y + 1.4, r.z0 + 0.6, r.x1 - 0.05, y + 1.44, DEEP - 0.8, 'wood', { color: OAK, lit: false });
  for (let i = 0; i < 9; i++) if (i % 3 !== 1) S.box(r.x1 - 0.27, y + 1.44, r.z0 + 0.8 + i * 0.95, r.x1 - 0.08, y + 1.7, r.z0 + 1.25 + i * 0.95, 'books', { lit: false });
  for (const x of [64.4, 68, 71.4])
    for (const z of [20.4, 24.6]) {
      if (x < 65 && z < 21) continue;
      L.put('dinner', x, z);
      for (const [dx, dz, a] of [
        [-0.35, -0.72, PI],
        [0.35, -0.72, PI],
        [-0.35, 0.72, 0],
        [0.35, 0.72, 0],
      ])
        L.put('barnchair', x + dx, z + dz, a);
      L.downlight(x, z, 2, 0.36, h - 0.01);
    }
  L.put('ficus', 62.2, 26.6, 1);
  L.put('dracaena', 73, 26.6, 2);
  L.sign(word('Dining room', 50, '#fff0cf'), r.x0 + 6, y + 2.75, r.z0 - 0.06, PI, 1.8, 0.3, { glow: true });
}

/** Between the opening and the end of the house: a long table before shelves by the beach, green sofas and an oval table under a great shade behind them. */
function lounge(L) {
  const S = L.solid,
    y = L.y,
    a = 62.6,
    b = 75.6,
    z = 9;
  L.wall([a, z + 0.05], [b, z + 0.05], { finish: 'slats', color: '#a9845c', back: 'wood', backcolor: '#b08050' });
  shelves(L, [b, z], [a, z], y + 0.9, y + 2.7, { seed: 11 });
  S.box(a, y, z - 0.42, b, y + 0.9, z, 'wood', { color: '#c6975f' });
  L.block((a + b) / 2, z - 0.2, (b - a) / 2, 0.24, y, L.top);
  L.put('longtable', 69, 5.6);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) L.put('tanchair', 69 + (i - 2.5) * 0.92, 5.6 + s * 0.86, s > 0 ? 0 : PI);
  for (const x of [67.4, 70.6]) {
    L.put('tablelamp', x, 5.6, 0, { h: 0.75, scale: 0.7 });
    L.lamps.push({ kind: 'ball', x, y: y + 1.15, z: 5.6, r: 0.08, power: 0.5, reach: 4, color: [1, 0.76, 0.46] });
  }
  for (let x = a + 1; x < b; x += 2.2) L.lamps.push({ kind: 'spot', x, y: L.top - 0.1, z: z - 1, r: 0.05, power: 2, color: [1, 0.8, 0.54] });
  L.put('tuftsofa', 63.6, 11.4, PI);
  L.put('tuftsofa', 63.8, 14.4, 0);
  L.put('pouf', 65.6, 12.4, 0, { scale: 1.3 });
  L.put('lowround', 63.7, 12.9);
  S.slab(oblong(61.9, 10.2, 66.4, 15.4), y + 0.012, 'rug', { color: '#b9a78a' });
  const x = 71.4,
    t = 13.2;
  S.slab(oblong(x - 2.7, t - 1.9, x + 2.7, t + 1.9), y + 0.012, 'rug', { color: '#b98a68' });
  L.put('clubtable', x, t, 0, { scale: [1.05, 1, 1.05] });
  for (let i = 0; i < 8; i++) {
    const g = (i / 8) * PI * 2 + 0.39;
    L.put('clubchair', x + Math.cos(g) * 2, t + Math.sin(g) * 1.3, g - PI / 2);
  }
  L.put('cone', x, t, 0, { h: 1.9, scale: 1.25 });
  L.lamps.push({ kind: 'area', x, y: y + 1.9, z: t, w: 0.9, d: 0.9, power: 2.2, color: [1, 0.78, 0.5] });
  L.put('sofa', 67.8, 15.9, PI);
  L.put('sideboard', 67.8, 16.7, 0);
  L.put('tablelamp', 67.1, 16.7, 0, { h: 0.78 });
  for (const [px, pz, k] of [
    [61.9, 8.4, 'dracaena'],
    [76.4, 12, 'ficus'],
    [75.6, 16.6, 'dracaena'],
    [76.6, 2.1, 'ficus'],
  ])
    L.put(k, px, pz, px);
}

/** The table for twelve at the end of the house, on a blue rug, with the balcony behind it. */
function tip(L) {
  const S = L.solid,
    y = L.y,
    r = BLUE,
    x = (r.x0 + r.x1) / 2 - 0.6,
    z = 4.8,
    o = [endAt(r.z1), r.z1],
    n = [endAt(Z0), Z0];
  coffers(L, { ...r, z0: r.z0 + 0.12 }, '#a9825a');
  frames(L, [r.x0, r.z0], [r.x0, r.z1], [{ from: 3.2, to: 4.8 }], { drapes: [[0.3, 1.3]], side: -1 });
  L.wall([r.x1, r.z1 + 0.05], [r.x0, r.z1 + 0.05], { finish: 'paint', color: '#e6dccb', back: 'paint', backcolor: '#e6dccb' });
  L.screen([r.x1, r.z0], [r.x1, r.z1], { bars: 1.6, holes: [{ from: 4.9, to: 6.1, leaf: 1, swing: -1.45 }], y1: L.top - 0.34 });
  S.slab(oblong(x - 2.9, z - 2, x + 2.9, z + 2), y + 0.012, 'rug', { color: '#24425f' });
  L.put('clubtable', x, z, 0, { scale: [1.3, 1, 1.1] });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI * 2 + 0.3;
    L.put('barnchair', x + Math.cos(a) * 2.45, z + Math.sin(a) * 1.4, a - PI / 2);
  }
  for (const s of [-1, 0, 1]) {
    L.put('cone', x + s, z, 0, { h: 1.75, scale: 0.62 });
    L.lamps.push({ kind: 'area', x: x + s, y: y + 1.74, z, w: 0.5, d: 0.5, power: 1.6, color: [1, 0.72, 0.4] });
  }
  curtain(L, [[r.x1 - 0.2, 2.2], [r.x1 - 0.2, 3.4], [r.x1 - 0.2, 5.6]], y + 0.03, L.top - 0.4, '#d6ccbd');
  L.put('philo', r.x0 + 0.8, 7.6, 1, { scale: 1.2 });
  L.wall([o[0], r.z1 + 0.05], [r.x1, r.z1 + 0.05], { finish: 'paint', color: '#a9835c', back: 'paint' });
  S.slab([[r.x1, r.z0], n, o, [r.x1, r.z1]], y + 0.006, 'deck', { color: '#8a6a4e' });
  L.put('wicker', 94.6, 3, 0.6 + PI);
  L.put('wicker', 96, 3.4, PI - 0.7);
  L.put('mosaictable', 95.3, 4.4);
  L.put('olive', 98, 2.2, 1);
}
/** A row of bottles along z (or along x at depth z). */
function bottles(L, x, y, a, b, seed, z) {
  const T = ['#2f4a35', '#6b3a1c', '#c9b27a', '#3a2a22', '#8fa3a0', '#7a1f1c'];
  for (let i = 0; i * 0.11 < b - a; i++) {
    const t = a + i * 0.11,
      k = hash(i, seed),
      h = 0.22 + 0.1 * k;
    if (k < 0.12) continue;
    L.solid.at(x ?? t, y, x === null ? z : t, 0, q =>
      q.lathe(
        [
          [0.032, 0],
          [0.034, h * 0.6],
          [0.013, h * 0.78],
          [0.013, h],
        ],
        'gloss',
        { color: T[Math.floor(k * 6)], sides: 7 }
      )
    );
  }
}
