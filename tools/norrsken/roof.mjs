import { Level } from './level.mjs';
import { hash, oblong } from './kit.mjs';
import { LOBBY, lobby, rail } from './storeys.mjs';
import { DEEP, HEAD, LIFTS, SETBACK, STAIRS, TIP, endAt } from '../../src/norrsken/plan.js';
const PI = Math.PI,
  X0 = 1.2,
  Z0 = SETBACK,
  Z1 = DEEP - 0.8,
  WALK = 2.8,
  TIMBER = '#b0702f',
  STEELWORK = '#7c4a35',
  WEATHERED = '#80776a',
  RIBBED = '#e6e3da',
  /** The parts of the terrace: sofas under timber, red tables under steel, the walled plant, the far end. */
  SOFAS = { x0: 6.4, x1: 27, z0: 3.8, z1: 8.2 },
  TABLES = { x0: 37.2, x1: 47.6, z0: 3.6, z1: 25 },
  PLANT = { x0: 49.2, x1: 76.4, z0: 8.5, z1: 24.4 },
  FAR = { x0: 81.6, x1: 92.6, z0: 2.9, z1: 10.6 };

/** The rooftop, a storey of its own over the club. */
export function rooftop() {
  const L = new Level(5),
    S = L.solid,
    y = L.y,
    outline = [
      [X0, Z0],
      [endAt(Z0), Z0],
      [endAt(Z1), Z1],
      [X0, Z1],
    ],
    lifts = oblong(HEAD.x0, HEAD.z0, HEAD.x1, HEAD.z1 - 0.01),
    stairs = oblong(HEAD.x0, HEAD.z1, HEAD.east, HEAD.south),
    deck = oblong(SOFAS.x0, WALK, SOFAS.x1, HEAD.z0 - 0.02);
  S.slab(outline, y, 'slabs', { holes: [lifts, stairs, deck, oblong(PLANT.x0, PLANT.z0, PLANT.x1, PLANT.z1)] });
  S.slab(deck, y, 'deck', { turn: true, color: '#765039' });
  L.tread(X0, Z0, TIP, Z1, y, 'stone', 9);
  L.hole(oblong(HEAD.x0, HEAD.z1, HEAD.east - 0.1, HEAD.south));
  for (const [a, b] of [
    [SOFAS.x1 + 0.1, PLANT.x1],
    [PLANT.x1 + 1, FAR.x1],
  ])
    S.slab(oblong(a, WALK, b, WALK + 0.32), y + 0.006, 'gravel');
  edge(L);
  head(L);
  sofas(L);
  tables(L);
  plant(L);
  far(L);
  L.marks.terrace = [41, 10];
  return L;
}

/** The kerb and the glass rail round the whole roof, and the screens that close it towards the neighbours. */
function edge(L) {
  const S = L.solid,
    y = L.y,
    P = [
      [X0, Z0],
      [endAt(Z0), Z0],
      [endAt(Z1), Z1],
      [X0, Z1],
    ];
  for (let i = 0; i < 3; i++) {
    const [a, b] = [P[i], P[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
    S.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, yaw, q => {
      q.box(-l / 2, y - 0.6, -0.12, l / 2, y + 0.16, 0.05, 'white', { color: '#d4d6d1', skip: 'yxX' });
    });
    const n = Math.ceil(l / 24);
    for (let k = 0; k < n; k++) {
      const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      rail(L, at(k / n), at((k + 1) / n), y + 0.1, { h: 1.05, finish: 'steel', color: '#b9bdbd' });
    }
  }
  bamboo(L, [X0, Z1], [X0, Z0], 2.3);
}
/** A screen of split cane between posts. */
function bamboo(L, a, b, h) {
  L.wall(a, b, { y1: L.y + h, finish: 'cane', back: 'cane', thick: 0.06 });
}
const post = (L, x, z, h, r, finish, color) => {
  L.solid.box(x - r, L.y, z - r, x + r, L.y + h, z + r, finish, { color, lit: false });
  L.block(x, z, r, r, L.y, L.y + h);
};
/** A string of bulbs from a to b, hanging through a little. */
function bulbs(L, a, b, n, h) {
  let was = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      p = [a[0] + (b[0] - a[0]) * t, L.y + h - Math.sin(t * PI) * 0.22, a[1] + (b[1] - a[1]) * t];
    if (was) L.solid.rod(was, p, 0.005, 'black', { sides: 3 });
    was = p;
    if (i % 2 === 0) continue;
    L.put('bulb', p[0], p[2], 0, { h: p[1] - L.y - 0.12 });
    L.lamps.push({ kind: 'ball', x: p[0], y: p[1] - 0.14, z: p[2], r: 0.05, power: 0.5, reach: 5.5, color: [1, 0.72, 0.4] });
  }
}

/** The house where stairs and lifts come out: ribbed white metal outside, and the great panels on their frame above it. */
function head(L) {
  const S = L.solid,
    y = L.y,
    H = HEAD,
    o = { color: RIBBED, lit: true },
    low = y + 2.95,
    wall = (a, b, y1 = low) => S.wall(a, b, y, y1, 'ribbed', o);
  S.slab(LOBBY, y, 'oakfloor', { color: '#8f6540' });
  lobby(L, '5', false);
  S.slab(LOBBY, L.top, 'white', { up: false });
  for (let i = 0; i < 4; i++) L.downlight(29 + i * 2.05, 13.6, 1.6, 0.09, L.top - 0.02);
  L.wall([STAIRS.x0, STAIRS.z0], [STAIRS.x0, LIFTS[0].door], { finish: 'paint', color: '#f1ece2' });
  L.wall([36.4, LIFTS[0].door], [36.4, STAIRS.z0], { finish: 'paint', color: '#f1ece2', back: 'paint', holes: [{ from: 1.2, to: 3.6, y1: y + 2.3, trim: 'steel' }] });
  L.wall([36.4, STAIRS.z0 + 0.05], [HEAD.east - 0.1, STAIRS.z0 + 0.05], { finish: 'paint', color: '#f1ece2' });
  for (const s of [0, 1]) L.leaf([36.55, LIFTS[0].door + (s ? 3.6 : 1.2)], s ? PI / 2 : -PI / 2, 1.05, y, y + 2.28, '#b9bdbd');
  wall([H.x1, H.z0], [H.x0, H.z0]);
  wall([H.x1, LIFTS[0].door + 1.2], [H.x1, H.z0]);
  wall([H.x1, H.z1], [H.x1, LIFTS[0].door + 3.6]);
  S.wall([H.x1, LIFTS[0].door + 3.6], [H.x1, LIFTS[0].door + 1.2], y + 2.3, low, 'ribbed', o);
  wall([H.east, H.z1], [H.x1, H.z1]);
  const door = [21.8, 23.7],
    sill = { color: '#b7b9ba' };
  S.slab(oblong(H.east - 0.1, door[0], H.east, door[1]), y, 'steel', sill);
  S.slab(oblong(36.35, LIFTS[0].door + 1.2, H.x1, LIFTS[0].door + 3.6), y, 'steel', sill);
  wall([H.east, door[0]], [H.east, H.z1]);
  wall([H.east, H.south], [H.east, door[1]]);
  S.wall([H.east, door[1]], [H.east, door[0]], y + 2.3, low, 'ribbed', o);
  L.wall([H.east - 0.05, H.south], [H.east - 0.05, H.z1], { finish: 'paint', color: '#eeefea', y1: L.top, holes: [{ from: H.south - door[1], to: H.south - door[0], y1: y + 2.3, trim: 'steel' }] });
  L.leaf([H.east + 0.06, door[0]], -PI / 2, 0.95, y, y + 2.28, '#b9bdbd');
  wall([H.x0, H.south], [H.east, H.south]);
  wall([H.x0, H.z0], [H.x0, H.south]);
  L.fences(
    [
      [H.east, H.south],
      [H.x0, H.south],
      [H.x0, H.z0],
      [H.x1, H.z0],
    ],
    y,
    low,
    true
  );
  const top = [
    [H.x0 - 0.1, H.z0 - 0.1],
    [H.x1 + 0.1, H.z0 - 0.1],
    [H.x1 + 0.1, H.z1 + 0.1],
    [H.east + 0.1, H.z1 + 0.1],
    [H.east + 0.1, H.south + 0.1],
    [H.x0 - 0.1, H.south + 0.1],
  ];
  S.slab(top, low, 'cement', { color: '#b4b0a6' });
  canopy(L, 0.6, 34.4, 8.6, 19.2, 3.75);
  for (const [x, z, k] of [
    [27.9, 7.7, 'jar'],
    [28.9, 7.6, 'jar'],
    [30, 7.8, 'clayplant'],
    [31, 7.8, 'clayplant'],
    [35.9, 7.7, 'clayplant'],
    [5.6, 4.4, 'jar'],
    [5.5, 5.6, 'jar'],
    [5.6, 6.8, 'clayplant'],
  ])
    L.put(k, x, z, x);
  L.put('sling', 32.2, 7.1, 0.2);
  L.put('slingred', 33.4, 7.1, -0.1);
  L.put('sling', 34.7, 7.1, -0.25);
  L.put('whitestool', 32.8, 6.6, 0, { noseat: true });
}
/** Solar panels in rows on a frame of steel, with the pierced metal under them. */
function canopy(L, x0, x1, z0, z1, h) {
  const S = L.solid,
    y = L.y + h,
    grey = { color: '#aeb2b1', lit: false };
  S.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], 'ribbed', { color: '#b4b8b7' });
  S.quad([x1, y + 0.01, z0], [x0, y + 0.01, z0], [x0, y + 0.01, z1], [x1, y + 0.01, z1], 'steel', grey);
  for (const z of [z0 + 0.7, z1 - 1.4]) {
    S.box(x0, y + 0.02, z - 0.08, x1, y + 0.26, z + 0.08, 'steel', grey);
    for (let x = x0 + 2.4; x < x1; x += 8.5)
      if (!(x > HEAD.x0 - 0.5 && x < HEAD.x1 + 0.5)) {
        S.at(x, 0, z, 0, q => q.lathe([[0.27, L.y], [0.27, y + 0.02]], 'cement', { color: '#cfc9bd', sides: 20 }));
        L.pillar(x, z, 0.27, L.y, y);
      }
  }
  const n = Math.round((x1 - x0) / 2.15);
  for (let i = 0; i <= n; i++) S.box(x0 + ((x1 - x0) * i) / n - 0.03, y, z0 - 0.35, x0 + ((x1 - x0) * i) / n + 0.03, y + 0.1, z1 + 0.35, 'steel', grey);
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n + 0.08,
      b = x0 + ((x1 - x0) * (i + 1)) / n - 0.08;
    for (let z = z0 + 0.1; z < z1 - 1.4; z += 1.75) {
      S.quad([a, y + 0.2, z + 1.55], [b, y + 0.2, z + 1.55], [b, y + 0.62, z], [a, y + 0.62, z], 'gloss', { color: '#1f2c42', lit: false });
      S.quad([b, y + 0.18, z + 1.55], [a, y + 0.18, z + 1.55], [a, y + 0.6, z], [b, y + 0.6, z], 'steel', { color: '#8f9493', lit: false });
    }
  }
}

/** Green sofas face to face along the deck, tables of cane and teak behind them, a hedge before a screen of cane. */
function sofas(L) {
  const S = L.solid,
    y = L.y,
    { x0, x1, z0, z1 } = SOFAS,
    bays = 6,
    w = (x1 - x0) / bays,
    h = 2.72,
    beam = { color: TIMBER, lit: false };
  for (let i = 0; i <= bays; i++) {
    const x = x0 + i * w;
    post(L, x, z0 + 0.1, h, 0.1, 'wood', TIMBER);
    post(L, x, z1 - 0.1, h, 0.1, 'wood', TIMBER);
    S.box(x - 0.08, y + h, z0 - 0.35, x + 0.08, y + h + 0.24, z1 + 0.1, 'wood', beam);
  }
  for (const z of [z0 + 0.1, z1 - 0.1]) S.box(x0 - 0.3, y + h - 0.24, z - 0.07, x1 + 0.3, y + h, z + 0.07, 'wood', beam);
  S.box(x0 - 0.3, y + h + 0.02, z0 - 0.45, x1 + 0.3, y + h + 0.3, z0 - 0.33, 'wood', beam);
  S.quad([x0, y + h + 0.27, z1], [x1, y + h + 0.27, z1], [x1, y + h + 0.27, z0 - 0.3], [x0, y + h + 0.27, z0 - 0.3], 'fabric', { color: '#d8c7a6' });
  S.quad([x1, y + h + 0.26, z1], [x0, y + h + 0.26, z1], [x0, y + h + 0.26, z0 - 0.3], [x1, y + h + 0.26, z0 - 0.3], 'fabric', { color: '#cdb891' });
  for (let i = 0; i < bays; i++) {
    const m = x0 + (i + 0.5) * w;
    L.put('roofsofa', m - 1.12, z0 + 0.75, PI / 2, { scale: [0.86, 1, 1] });
    L.put('roofsofa', m + 1.12, z0 + 0.75, -PI / 2, { scale: [0.86, 1, 1] });
    L.put('blocktable', m, z0 + 0.8, PI / 2, { scale: [0.92, 1, 0.9] });
    if (i % 2) {
      L.put('teaktable', m, z1 - 1.75);
      for (const d of [-0.6, 0, 0.6]) for (const s of [-1, 1]) L.put(s > 0 ? 'greenchair' : 'wicker', m + d, z1 - 1.75 + s * 0.72, s > 0 ? 0 : PI);
    } else {
      L.put('whitetable', m, z1 - 1.75);
      L.around('wicker', m, z1 - 1.75, 0.95, 4, 0.6);
    }
    for (const [dx, dz, k] of [
      [-0.7, 1.1, 2.12],
      [0.75, 1.9, 2.2],
      [0, 3.3, 2.1],
    ]) {
      L.put('lantern', m + dx, z0 + dz, 0, { h: k });
      L.lamps.push({ kind: 'ball', x: m + dx, y: y + k - 0.08, z: z0 + dz, r: 0.07, power: 0.8, reach: 6, color: [1, 0.76, 0.46] });
    }
    bulbs(L, [m - w / 2, z0 + 0.1], [m + w / 2, z0 + 0.1], 6, h - 0.28);
  }
  S.box(x0, y, z1 - 0.42, x1, y + 0.8, z1 - 0.12, 'oldwood', { color: '#9a5f3d', skip: 'yZ' });
  L.fence([x0, z1 - 0.44], [x1, z1 - 0.44], y, y + 1.2);
  for (let i = 0; i < 20; i++) L.put('bed', x0 + 0.52 + i * 1.03, z1 - 0.26, i % 2 ? 0 : PI, { h: 0.78, scale: [1.05, 1, 0.6] });
  bamboo(L, [x1, z1], [x0, z1], 2.05);
}

/** Red chairs under an awning between frames of brown steel, and the wide timber steps with white stools. */
function tables(L) {
  const S = L.solid,
    y = L.y,
    { x0, x1, z0, z1 } = TABLES,
    h = 2.9,
    paint = { color: STEELWORK, lit: false },
    X = [x0, (x0 + x1) / 2, x1],
    Z = [z0, z0 + 5.8, z0 + 11.6, z0 + 17.6];
  for (const x of X) {
    for (const z of Z) post(L, x, z, h, 0.055, 'gloss', STEELWORK);
    S.box(x - 0.05, y + h, Z[0] - 0.1, x + 0.05, y + h + 0.16, Z[3] + 0.1, 'gloss', paint);
  }
  for (const z of Z) S.box(x0 - 0.05, y + h, z - 0.05, x1 + 0.05, y + h + 0.16, z + 0.05, 'gloss', paint);
  for (let i = 1; i < 9; i++) S.box(x0, y + h + 0.05, Z[0] + (i * (Z[3] - Z[0])) / 9 - 0.03, x1, y + h + 0.13, Z[0] + (i * (Z[3] - Z[0])) / 9 + 0.03, 'gloss', paint);
  const awning = (a, b, c, d) => {
    for (let x = a; x < b - 0.01; x += (b - a) / 12) {
      const e = x + (b - a) / 12,
        m = (x + e) / 2;
      for (const [p, q, u, v] of [
        [x, m, 0, 0.06],
        [m, e, 0.06, 0],
      ]) {
        S.quad([p, y + h + 0.2 + u, d], [q, y + h + 0.2 + v, d], [q, y + h + 0.2 + v, c], [p, y + h + 0.2 + u, c], 'fabric', { color: '#d9cbb2', lit: false });
        S.quad([q, y + h + 0.195 + v, d], [p, y + h + 0.195 + u, d], [p, y + h + 0.195 + u, c], [q, y + h + 0.195 + v, c], 'fabric', { color: '#a98f72', lit: false });
      }
    }
  };
  awning(X[0], X[1] - 0.4, Z[0], Z[2]);
  awning(X[1] + 0.4, X[2], Z[0] + 1.6, Z[3]);
  for (let i = 0; i < 9; i++) bulbs(L, [X[0], Z[0] + 1 + i * 2], [X[2], Z[0] + 1.6 + i * 2], 16, h - 0.05);
  for (const [x, z, k, n] of [
    [38.8, 6.2, 'orangechair', 4],
    [41.4, 7.4, 'orangechair', 4],
    [44.4, 6, 'redchair', 4],
    [39, 9.8, 'redchair', 4],
    [44.8, 10, 'orangechair', 4],
    [39.2, 14.4, 'orangechair', 4],
    [42.4, 12.6, 'redchair', 4],
    [44.8, 15.6, 'redchair', 4],
    [40.2, 18.2, 'redchair', 4],
    [44, 19, 'orangechair', 4],
  ]) {
    L.put('roundred', x, z);
    L.around(k, x, z, 0.78, n, x);
  }
  const from = 21.4,
    deep = 1.15,
    up = 0.42;
  for (let i = 0; i < 3; i++) {
    const a = from + i * deep,
      top = y + (i + 1) * up;
    S.quad([x1, top - up, a], [x0, top - up, a], [x0, top, a], [x1, top, a], 'oldwood', { color: WEATHERED });
    S.slab(oblong(x0, a, x1, i === 2 ? z1 : a + deep), top, 'oldwood', { color: WEATHERED });
    L.tread(x0, a, x1, i === 2 ? z1 : a + deep, top, 'wood', 6);
    for (let k = 0; k < 7; k++) {
      const x = x0 + 0.9 + k * 1.42 + 0.3 * hash(k, i);
      if (hash(k, i + 5) > 0.3) {
        L.put('whitestool', x, a + 0.62, 0, { h: (i + 1) * up });
        if (hash(k, i + 9) > 0.45) L.put('whitestool', x + 0.52, a + 0.7, 0, { h: (i + 1) * up, scale: [1.25, 0.62, 1.25], noseat: true });
      }
      else L.seats.push({ x, z: a + 0.18, y: top, yaw: 0, name: 'step', high: up });
    }
  }
  for (const x of [x0, x1]) {
    S.wall([x, x === x0 ? from : z1], [x, x === x0 ? z1 : from], y, y + 1.26, 'oldwood', { color: WEATHERED });
    S.wall([x, x === x0 ? z1 : from], [x, x === x0 ? from : z1], y, y + 1.26, 'oldwood', { color: WEATHERED });
    L.fence([x, from], [x, z1], y, y + 2.6);
  }
  L.glass.quad([x0, y + 1.26, z1], [x1, y + 1.26, z1], [x1, y + 2.9, z1], [x0, y + 2.9, z1], 'gloss', { color: '#dcefe9' });
  for (let i = 0; i <= 5; i++) S.rod([x0 + ((x1 - x0) * i) / 5, y, z1], [x0 + ((x1 - x0) * i) / 5, y + 2.9, z1], 0.025, 'steel', { sides: 6 });
  S.wall([x0, z1 + 0.02], [x1, z1 + 0.02], y, y + 1.28, 'oldwood', { color: WEATHERED });
  L.fence([x0, z1], [x1, z1], y, y + 3);
  bamboo(L, [x1 + 0.1, 25], [x1 + 0.1, 18.4], 2.3);
  S.box(x1 - 0.2, y, 8.2, x1 + 0.75, y + 0.7, 17.6, 'oldwood', { color: '#8c5b3f' });
  L.block(x1 + 0.27, 12.9, 0.48, 4.7, y, y + 1.4);
  for (let i = 0; i < 11; i++) L.put(i % 4 === 3 ? 'ledgefern' : 'bed', x1 + 0.28, 8.7 + i * 0.85, PI / 2, { h: 0.66, scale: [1, 1.3, 1.6] });
}

/** The machines behind ribbed walls, bougainvillea on them, beds of green towards the beach. */
function plant(L) {
  const S = L.solid,
    y = L.y,
    { x0, x1, z0, z1 } = PLANT,
    P = oblong(x0, z0, x1, z1),
    h = 2.35;
  P.forEach((a, i) => {
    const b = P[(i + 1) % 4];
    S.wall(b, a, y, y + h, 'ribbed', { color: '#c9c8c1' });
    S.wall(a, b, y, y + h, 'ribbed', { color: '#b7b6af' });
    L.fence(a, b, y, y + h);
  });
  S.slab(P, y + 0.02, 'gravel');
  for (const [x, z] of [
    [52, 12],
    [52, 16],
    [79, 21.6],
  ])
    if (x < x1) {
      S.box(x - 1.2, y, z - 1.4, x + 1.2, y + 1.9, z + 1.4, 'steel', { color: '#cfd1cd' });
      for (const s of [-0.6, 0.6]) S.disc(x + s, y + 1.94, z, 0.45, 0.05, 'black', { sides: 20 });
    }
  canopy(L, 55, 74, 9, 19, 3.6);
  for (let i = 0; i < 15; i++) {
    const x = x0 + 1 + i * 1.86;
    if (i % 4 === 2) continue;
    L.put('bougain', x, z0 - 0.14, 0, { h: 1.1 + 0.8 * hash(i, 2), scale: 0.9 + 0.5 * hash(i, 3), free: true });
  }
  for (const [a, b] of [
    [50.2, 60],
    [62, 72],
  ]) {
    S.box(a, y, 5, b, y + 0.55, 6.6, 'oldwood', { color: '#8c5b3f' });
    L.block((a + b) / 2, 5.8, (b - a) / 2, 0.8, y, y + 1.3);
    for (let i = 0; i < (b - a) / 0.95 - 1; i++) L.put(['bed', 'ledgefern', 'bed', 'grass'][i % 4], a + 0.7 + i * 0.95, 5.8 + (i % 2 ? 0.25 : -0.25), i, { h: 0.52, scale: [1.1, 1.2, 2] });
  }
  L.put('olive', 61, 5.7, 1, { scale: 1.8 });
  L.put('olive', 74.2, 5.7, 2, { scale: 1.8 });
  for (const x of [64, 67.5, 71]) {
    L.put('sling', x, 7.4, 0.1);
    L.put('slingred', x + 1.2, 7.4, -0.1);
  }
}

/** The end over the point of the house: orange chairs under a white awning, deck chairs before the ribbed wall. */
function far(L) {
  const S = L.solid,
    y = L.y,
    { x0, x1, z0, z1 } = FAR,
    h = 2.85,
    paint = { color: STEELWORK, lit: false },
    X = [x0, x0 + 3.7, x0 + 7.4, x1],
    Z = [z0 + 0.7, z1];
  for (const x of X) {
    for (const z of Z) if (x < endAt(z) - 1) post(L, x, z, h, 0.055, 'gloss', STEELWORK);
    S.box(x - 0.05, y + h, Z[0] - 0.1, x + 0.05, y + h + 0.16, Math.min(Z[1], (TIP - x) / 0.729 - 1) + 0.1, 'gloss', paint);
  }
  for (const z of Z) S.box(x0 - 0.05, y + h, z - 0.05, Math.min(x1, endAt(z) - 1) + 0.05, y + h + 0.16, z + 0.05, 'gloss', paint);
  for (let i = 0; i < 2; i++) {
    const a = X[i] + 0.15,
      b = X[i + 1] - 0.15;
    S.quad([a, y + h + 0.2, Z[1]], [b, y + h + 0.2, Z[1]], [b, y + h + 0.2, Z[0]], [a, y + h + 0.2, Z[0]], 'fabric', { color: '#e9e2d3', lit: false });
    S.quad([b, y + h + 0.195, Z[1]], [a, y + h + 0.195, Z[1]], [a, y + h + 0.195, Z[0]], [b, y + h + 0.195, Z[0]], 'fabric', { color: '#c9bba2', lit: false });
  }
  for (let i = 0; i < 4; i++) bulbs(L, [x0, Z[0] + 0.8 + i * 1.8], [x1 - i * 0.6, Z[0] + 1.2 + i * 1.7], 14, h - 0.05);
  for (const [x, z, k] of [
    [83.2, 5.2, 'orangechair'],
    [86.4, 4.9, 'redchair'],
    [89.6, 5.3, 'orangechair'],
    [83.4, 8.4, 'redchair'],
    [87, 8.2, 'orangechair'],
    [90.4, 8.3, 'redchair'],
    [94.2, 4.4, 'orangechair'],
  ]) {
    L.put('roundred', x, z);
    L.around(k, x, z, 0.78, 4, x);
  }
  for (let i = 0; i < 3; i++) {
    L.put(i % 2 ? 'slingred' : 'sling', 77.9, 9.6 + i * 1.5, PI / 2 + 0.1 * i);
    if (i < 2) L.put('whitestool', 77.9, 10.4 + i * 1.5, 0, { noseat: true });
  }
  const box = { x0: 81, z0: 11.6, x1: 87.6, z1: 17.8 };
  S.box(box.x0, y, box.z0, box.x1, y + 2.7, box.z1, 'ribbed', { color: RIBBED, skip: 'y' });
  L.block((box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2, (box.x1 - box.x0) / 2, (box.z1 - box.z0) / 2, y, y + 2.7);
  S.box(box.x0 - 0.04, y, 14, box.x0, y + 2.1, 15, 'paint', { color: '#9aa3a2', lit: false });
  for (const [x, z, k] of [
    [81, 3.7, 'clayplant'],
    [92.9, 9.8, 'clayplant'],
    [80, 20, 'olive'],
    [78.4, 23.6, 'olive'],
    [88.6, 11.4, 'jar'],
  ])
    L.put(k, x, z, x, k === 'olive' ? { scale: 1.7 } : {});
}
