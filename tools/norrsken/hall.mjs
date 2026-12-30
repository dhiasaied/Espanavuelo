import { Level } from './level.mjs';
import { circle, hash, oblong } from './kit.mjs';
import { FONT, SHAFT, bridge, lobby, rail, word } from './storeys.mjs';
import { BRIDGE, COLUMNS, COURTS, DEEP, GROUND, HALLCOLUMNS, STAIRS, level } from '../../src/norrsken/plan.js';
const PI = Math.PI,
  OAK = '#c39a6b',
  /** Where the ceiling of the two courts lies, under the terrace. */
  LOFT = 19.1,
  [BEACH, CITY] = COURTS.map(c => c.ring);

/** The white trusses that hold the tall glass: posts of tube with a second tube behind, struts between. */
function tall(L, a, b, y1, door) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.round(l / 1.75),
    ux = (b[0] - a[0]) / l,
    uz = (b[1] - a[1]) / l,
    S = L.solid,
    at = (s, k = 0) => [a[0] + ux * s - uz * k, a[1] + uz * s + ux * k];
  for (let i = 0; i <= n; i++) {
    const s = (l * i) / n,
      p = at(s, 0.06),
      q = at(s, 0.48),
      skip = door && Math.abs(s - door.at) < door.w;
    S.rod([p[0], skip ? 2.7 : 0, p[1]], [p[0], y1, p[1]], 0.035, 'white', { sides: 10 });
    if (skip) continue;
    S.rod([q[0], 0, q[1]], [q[0], y1, q[1]], 0.045, 'white', { sides: 10 });
    for (let h = 0.7; h < y1; h += 1.3) S.rod([p[0], h, p[1]], [q[0], h, q[1]], 0.016, 'white', { sides: 4 });
    L.pillar(q[0], q[1], 0.06, 0, 3);
  }
  for (let y = 2.62; y < y1; y += 2.62) {
    const p = at(0, 0.02),
      q = at(l, 0.02);
    S.rod([p[0], y, p[1]], [q[0], y, q[1]], 0.028, 'white', { sides: 6 });
  }
  const g = (s0, s1, y0) => {
    const p = at(s0),
      q = at(s1);
    L.glass.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], 'gloss', { color: '#eef9f3' });
  };
  if (door) {
    g(0, door.at - door.w, 0);
    g(door.at + door.w, l, 0);
    g(door.at - door.w, door.at + door.w, 2.62);
    L.fence(at(0), at(door.at - door.w), 0, 4);
    L.fence(at(door.at + door.w), at(l), 0, 4);
  } else {
    g(0, l, 0);
    L.fence(a, b, 0, 4);
  }
}

/** The drum of the revolving door; its wings turn in the game (src/norrsken/door.js). */
function drum(L) {
  const { x, z, r } = GROUND.revolve,
    S = L.solid;
  L.fence([x - r, z], [x + r, z], 0, 2.6);
  S.at(x, 0, z, 0, q => {
    for (const s of [-1, 1]) {
      const arc = circle(0, 0, r, 10, s > 0 ? -0.62 : PI - 0.62, s > 0 ? 0.62 : PI + 0.62),
        G = arc.map(([a, b]) => [a, b]);
      for (let i = 0; i < G.length - 1; i++)
        L.glass.quad(
          [x + G[i][0], 0.1, z + G[i][1]],
          [x + G[i + 1][0], 0.1, z + G[i + 1][1]],
          [x + G[i + 1][0], 2.28, z + G[i + 1][1]],
          [x + G[i][0], 2.28, z + G[i][1]],
          'gloss',
          { color: '#e6f1ec' }
        );
      for (const e of [arc[0], arc.at(-1)]) q.box(e[0] - 0.04, 0, e[1] - 0.04, e[0] + 0.04, 2.3, e[1] + 0.04, 'steel', { color: '#8f8d88', lit: false });
      L.fences(
        arc.map(([a, b]) => [x + a, z + b]),
        0,
        2.6,
        true
      );
    }
    q.lathe(
      [
        [r + 0.1, 2.28],
        [r + 0.12, 2.32],
        [r + 0.12, 2.6],
        [r + 0.06, 2.66],
        [1e-6, 2.67],
      ],
      'steel',
      { sides: 48, color: '#b3aea4' }
    );
    q.lathe(
      [
        [1e-6, 2.29],
        [r + 0.1, 2.28],
      ],
      'white',
      { sides: 48 }
    );
    q.lathe(
      [
        [r + 0.1, 0.012],
        [1e-6, 0.013],
      ],
      'mat',
      { sides: 48 }
    );
  });
  L.lamps.push({ kind: 'area', x, y: 2.26, z, w: 1.2, d: 1.2, power: 0.8, color: [1, 0.9, 0.75] });
}

/** The planter of terracotta tiles in two tiers, a bench running round it, trees in the middle. */
function planter(L, x, z, k = 1) {
  const S = L.solid,
    R = 1.75 * k,
    ringOf = r => circle(x, z, r, 40).concat([[x + r, z]]);
  S.band(ringOf(R + 0.62).reverse(), 0, 0.4, 'terracotta');
  S.slab(circle(x, z, R + 0.62, 40), 0.41, 'fabric', { color: '#d6c9b2', holes: [circle(x, z, R, 40)] });
  S.band(ringOf(R).reverse(), 0.4, 1.02, 'terracotta');
  S.slab(circle(x, z, R, 40), 1.02, 'terracotta', { holes: [circle(x, z, R - 0.16, 40)] });
  S.slab(circle(x, z, R - 0.16, 40), 0.93, 'bark', { color: '#3a2b20' });
  const a = 2.3,
    q = [x + Math.cos(a) * 0.5, z + Math.sin(a) * 0.5];
  S.band(
    circle(q[0], q[1], 0.95 * k, 28)
      .concat([[q[0] + 0.95 * k, q[1]]])
      .reverse(),
    0.9,
    1.6,
    'terracotta'
  );
  S.slab(circle(q[0], q[1], 0.95 * k, 28), 1.6, 'bark', { color: '#3a2b20' });
  L.put('tree', q[0], q[1], 1, { h: 1.55, scale: 0.92 });
  for (let i = 0; i < 9; i++) {
    const b = (i / 9) * PI * 2;
    L.put(i % 3 ? 'bushes' : 'ledgefern', x + Math.cos(b) * (R - 0.5), z + Math.sin(b) * (R - 0.5), b, { h: 0.92, scale: 0.85 });
  }
  for (let i = 0; i < 4; i++) {
    const b = (i * PI) / 2 + 0.5;
    L.put('bushes', q[0] + Math.cos(b) * 0.6, q[1] + Math.sin(b) * 0.6, b, { h: 1.58, scale: 0.7 });
  }
  L.fences(circle(x, z, R + 0.62, 14), 0, 0.42);
  L.fences(circle(x, z, R, 14), 0, 1.6);
  for (let i = 0; i < 12; i++) {
    const b = (i / 12) * PI * 2;
    L.seats.push({ x: x + Math.cos(b) * (R + 0.3), z: z + Math.sin(b) * (R + 0.3), y: 0.41, yaw: b + PI / 2, name: 'bench' });
  }
}

/** The bar of FIKA: fluted clay tiles, a top of red terrazzo, a coffered canopy full of lamps, the menu on the wall behind. */
function fika(L) {
  const F = GROUND.fika,
    S = L.solid,
    turn = (k, n = 14) => [
      [F.x1, F.front - k],
      [F.x0 + 1.9, F.front - k],
      ...circle(F.x0 + 1.9, F.back - 0.35, 1.9 + k, n, -PI / 2, -PI, F.back - 0.35 - F.front + k).slice(1),
    ],
    line = turn(0),
    over = turn(0.06),
    inner = turn(-0.62);
  S.band(line, 0.1, 0.98, 'clay');
  S.band(turn(-0.05), 0, 0.1, 'black');
  S.slab([...over, ...inner.slice().reverse()], 1.05, 'terrazzo');
  S.slab([...over, ...inner.slice().reverse()], 0.98, 'terrazzo', { up: false });
  S.band(over, 0.98, 1.05, 'terrazzo', { lit: false });
  S.band(inner.slice().reverse(), 0, 1.05, 'wood', { color: '#6f4a30' });
  L.fences(line, 0, 1.1, true);
  L.fence([F.x1, F.front], [F.x1, F.back], 0, 1.2);
  S.box(F.x1 - 0.04, 0, F.front, F.x1, 1.05, F.back, 'wood', { color: '#6f4a30' });

  const G = '#4f6a5c';
  S.wall([F.x1, F.back], [F.x0 + 0.3, F.back], 0, 2.35, 'wood', { color: '#b88a5a' });
  S.wall([F.x1, F.back], [F.x0 + 0.3, F.back], 2.35, L.top, 'paint');
  S.quad([F.x0 + 9.4, 0.95, F.back - 0.012], [F.x0 + 2.8, 0.95, F.back - 0.012], [F.x0 + 2.8, 2.35, F.back - 0.012], [F.x0 + 9.4, 2.35, F.back - 0.012], 'terrazzo', {
    color: '#9a5a48',
  });
  for (let x = F.x0 + 0.3; x <= F.x1 + 0.01; x += (F.x1 - F.x0 - 0.3) / 10) {
    S.box(x - 0.03, 0, F.back - 0.05, x + 0.03, L.top, F.back - 0.01, 'gloss', { color: G, lit: false });
  }
  for (const y of [2.33, 2.78]) S.box(F.x0 + 0.3, y, F.back - 0.05, F.x1, y + 0.05, F.back - 0.01, 'gloss', { color: G, lit: false });
  S.quad([F.x1, 2.4, F.back - 0.02], [F.x0 + 0.3, 2.4, F.back - 0.02], [F.x0 + 0.3, 2.76, F.back - 0.02], [F.x1, 2.76, F.back - 0.02], 'glow', {
    color: '#8d9a92',
    lit: false,
  });
  L.fence([F.x0, F.back], [F.x1, F.back]);
  S.box(F.x0 + 2.2, 0, F.back - 0.62, F.x1 - 0.1, 0.9, F.back - 0.02, 'wood', { color: '#6f4a30', skip: 'Zy' });
  S.box(F.x0 + 2.2, 0.9, F.back - 0.66, F.x1 - 0.1, 0.94, F.back - 0.02, 'steel');
  L.block((F.x0 + F.x1) / 2 + 1, F.back - 0.33, (F.x1 - F.x0) / 2 - 1.1, 0.32, 0, 1);

  const C = turn(0.12, 18),
    y0 = 2.55,
    y1 = 3.12,
    poly = [...C, [F.x0 - 0.1, F.back], [F.x1, F.back]];
  S.band(C, y0, y1, 'wood', { color: '#8a5f3c' });
  S.slab(poly, y1, 'wood', { color: '#5b3d29', up: false });
  S.slab(poly, y1 + 0.02, 'wood', { color: '#5b3d29' });
  const inside = (x, z) =>
    z < F.back && z > F.front - 0.1 && (x > F.x0 + 1.9 || ((x - F.x0 - 1.9) / 2) ** 2 + ((z - F.back + 0.35) / (F.back - 0.25 - F.front)) ** 2 < 1);
  const step = 0.82;
  for (let i = 0; i * step < F.x1 - F.x0 + 3; i++)
    for (const s of [1, -1]) {
      const x = F.x0 - 1.4 + i * step,
        a = [x, s > 0 ? F.front - 0.1 : F.back],
        b = [x + (F.back - F.front + 0.1), s > 0 ? F.back : F.front - 0.1],
        n = 14;
      let run = null;
      for (let k = 0; k <= n; k++) {
        const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n],
          ok = inside(...p) && p[0] < F.x1 - 0.02;
        if (ok && !run) run = p;
        if ((!ok || k === n) && run) {
          const e = ok ? p : [a[0] + ((b[0] - a[0]) * (k - 1)) / n, a[1] + ((b[1] - a[1]) * (k - 1)) / n];
          if (Math.hypot(e[0] - run[0], e[1] - run[1]) > 0.3) {
            S.wall(run, e, y0 + 0.08, y1, 'wood', { color: '#a26f42', lit: false });
            S.wall(e, run, y0 + 0.08, y1, 'wood', { color: '#a26f42', lit: false });
          }
          run = null;
        }
      }
    }
  for (let i = 0; i < 17; i++)
    for (let j = 0; j < 4; j++) {
      const x = F.x0 + 0.35 + i * step + ((j % 2) * step) / 2,
        z = F.front + 0.28 + j * 0.6;
      if (!inside(x, z) || x > F.x1 - 0.2) continue;
      S.ball(x, y1 - 0.2, z, 0.12, 'glow', { color: '#ffd592', sides: 12, rings: 8 });
      L.lamps.push({ kind: 'spot', x, y: y1 - 0.34, z, r: 0.12, power: 0.75, color: [1, 0.78, 0.48] });
    }
  L.sign(
    `<text x='0' y='78' font-size='100' font-weight='700' letter-spacing='4' fill='#fffaf0' ${FONT}>FIKA</text><text x='262' y='78' font-size='50' font-weight='500' letter-spacing='5' fill='#fffaf0' ${FONT}>COFFEE</text>`,
    (F.x0 + F.x1) / 2 + 0.4,
    2.83,
    F.front - 0.15,
    PI,
    2.6,
    0.5,
    { glow: true, fine: 240 }
  );
  const menu = (title, rows) =>
    `<rect width='100%' height='100%' fill='#b88a5a'/><text x='7' y='9' font-size='6.4' font-weight='700' fill='#fff8ea' ${FONT}>${title}</text>${rows.map(([n, p], i) => `<text x='7' y='${19 + i * 7.4}' font-size='4.6' fill='#fff8ea' ${FONT}>${n}</text><text x='58' y='${19 + i * 7.4}' text-anchor='end' font-size='4.6' fill='#fff8ea' ${FONT}>${p}</text>`).join('')}`;
  L.sign(
    menu('HOT COFFEE', [
      ['Espresso', '2.00'],
      ['Double espresso', '2.50'],
      ['Cortado', '2.20'],
      ['Flat white', '3.00'],
      ['Latte', '3.20'],
      ['Cappuccino', '3.00'],
      ['Americano', '2.50'],
      ['Batch brew', '3.00'],
      ['Matcha latte', '4.00'],
      ['Hot chocolate', '3.50'],
    ]),
    F.x0 + 1.55,
    1.62,
    F.back - 0.02,
    PI,
    0.86,
    1.32,
    { fine: 420 }
  );
  L.sign(
    menu('ICED &amp; TO EAT', [
      ['Iced espresso', '2.50'],
      ['Iced latte', '3.50'],
      ['Cold brew', '3.70'],
      ['Espresso tonic', '4.00'],
      ['Croissant', '2.40'],
      ['Cinnamon bun', '3.20'],
      ['Bagel', '6.50'],
      ['Turkey sandwich', '7.50'],
      ['Granola bowl', '6.00'],
      ['Banana bread', '3.00'],
    ]),
    F.x0 + 2.5,
    1.62,
    F.back - 0.02,
    PI,
    0.86,
    1.32,
    { fine: 420 }
  );
  L.put('espresso', F.x0 + 9.4, F.front + 0.3, 0, { h: 1.05 });
  L.put('grinder', F.x0 + 8.55, F.front + 0.32, 0, { h: 1.05 });
  L.put('grinder', F.x0 + 8.3, F.front + 0.32, 0, { h: 1.05 });
  L.put('cups', F.x0 + 10.4, F.front + 0.3, 0, { h: 1.05 });
  L.put('cups', F.x0 + 10.9, F.front + 0.3, 0, { h: 1.05 });
  for (const x of [4.6, 5.4]) L.put('till', F.x0 + x, F.front + 0.28, 0, { h: 1.05 });
  for (let i = 0; i < 7; i++) L.put('cups', F.x0 + 3.4 + i * 1.1, F.back - 0.3, i, { h: 0.94 });
  L.put('grinder', F.x0 + 7.4, F.back - 0.3, PI, { h: 0.94 });

  const V = circle(F.x0 + 1.9, F.back - 0.35, 1.86, 12, -PI * 0.56, -PI * 0.98, F.back - 0.4 - F.front),
    W = circle(F.x0 + 1.9, F.back - 0.35, 1.4, 12, -PI * 0.56, -PI * 0.98, F.back - 0.86 - F.front);
  for (let i = 0; i < V.length - 1; i++) {
    L.glass.quad([V[i][0], 1.06, V[i][1]], [V[i + 1][0], 1.06, V[i + 1][1]], [V[i + 1][0], 1.42, V[i + 1][1]], [V[i][0], 1.42, V[i][1]], 'gloss', { color: '#e2f3ec' });
    L.glass.quad([V[i][0], 1.42, V[i][1]], [V[i + 1][0], 1.42, V[i + 1][1]], [W[i + 1][0], 1.42, W[i + 1][1]], [W[i][0], 1.42, W[i][1]], 'gloss', { color: '#e2f3ec' });
    for (let k = 0; k < 3; k++) {
      const t = 0.2 + k * 0.3,
        x = V[i][0] + (W[i][0] - V[i][0]) * t,
        z = V[i][1] + (W[i][1] - V[i][1]) * t;
      L.put(i < 6 ? 'croissant' : 'bun', x, z, i * 0.9 + k, { h: 1.1 });
    }
  }
  S.slab([...V, ...W.slice().reverse()], 1.09, 'black', { lit: false, color: '#2b2a28' });
  for (const [x, z] of [
    [25.6, 1.3],
    [27.4, 1.3],
    [29.2, 1.3],
    [33.4, 1.3],
    [35.2, 1.3],
    [26.5, 3.1],
    [28.3, 3.2],
    [34.3, 3.1],
  ]) {
    L.put('cafetable', x, z);
    for (const s of [-1, 1]) L.put('hallchair', x + s * 0.58, z + (hash(x * 9, s) - 0.5) * 0.2, (-s * PI) / 2 + (hash(x * 3, s) - 0.5) * 0.4);
  }
  for (const x of [24.6, 30.1, 32.3, 36.4]) L.put(x > 32 ? 'dracaena' : 'ficus', x, 0.75, x);
}

export function hall() {
  const L = new Level(0),
    S = L.solid,
    G = GROUND,
    X = G.studio.x0,
    west = 1.2;
  L.airs = [0.3, 1.4, 3, 6];
  const floor = [
      [west, 0],
      [X, 0],
      [X, DEEP],
      [west, DEEP],
    ],
    RUG = [
      [15.4, 17.2],
      [23, 17.2],
      [23, 23.3],
      [16.4, 23.3],
    ],
    MAT = [
      [15.3, 23.5],
      [21.6, 23.5],
      [21.6, 27.1],
      [15.3, 27.1],
    ];
  S.slab(floor, 0, 'hallfloor', { holes: [SHAFT] });
  L.hole(SHAFT);
  S.slab(RUG, 0.012, 'rug');
  S.slab(MAT, 0.012, 'mat');
  S.slab(oblong(24, 11, X, 16.2), 0.008, 'carpet', { color: '#4a433c' });
  S.slab(floor, L.top, 'white', { up: false, holes: [BEACH.map(([x, z]) => [x, Math.max(z, 0.02)]), CITY.map(([x, z]) => [x, Math.min(z, DEEP - 0.02)]), SHAFT] });
  L.tread(west, 0, X, DEEP, 0, 'wood', 7.5);

  L.facade([west, 0], BEACH[0], { shut: () => false });
  L.facade([BEACH[1][0], 0], [G.terrace.x - G.terrace.w / 2, 0], { shut: () => false });
  L.facade([G.terrace.x + G.terrace.w / 2, 0], [X, 0], { shut: () => false });
  S.box(G.terrace.x - G.terrace.w / 2, 2.35, 0, G.terrace.x + G.terrace.w / 2, L.top, 0.08, 'white');
  for (const s of [-1, 1]) {
    S.box(G.terrace.x + (s * G.terrace.w) / 2 - 0.05, 0, -0.02, G.terrace.x + (s * G.terrace.w) / 2 + 0.05, 2.35, 0.1, 'black', { lit: false });
    L.leaf([G.terrace.x + s * (G.terrace.w / 2 - 0.06), 0.1], PI / 2, 0.95, 0, 2.3);
  }
  L.wall([west, DEEP], [west, 0], { finish: 'slats', color: '#b98a5c' });
  L.facade([X, DEEP], [STAIRS.x1, DEEP], { shut: () => true });
  L.facade([STAIRS.x0, DEEP], [CITY[2][0], DEEP], { shut: () => true });
  L.facade([CITY[3][0], DEEP], [west, DEEP], { shut: () => false });
  drum(L);
  for (const c of [...COLUMNS.filter(c => c.x < X), ...HALLCOLUMNS]) {
    S.at(c.x, 0, c.z, 0, q =>
      q.lathe(
        [
          [c.r, 0],
          [c.r, L.top],
        ],
        'white',
        { sides: 24 }
      )
    );
    L.pillar(c.x, c.z, c.r, 0, 4);
  }

  const W = G.sign;
  S.wall([W.x, W.z0], [W.x, W.z1], 0, 3.2, 'slats', { color: '#d79758', fine: 12 });
  S.wall([W.x + 0.25, W.z0], [W.x + 0.25, W.z1], 3.2, L.top, 'white');
  S.box(W.x + 0.02, 3.12, W.z0, W.x + 0.1, 3.18, W.z1, 'glow', { color: '#ffcf8a', lit: false });
  for (let z = W.z0 + 0.4; z < W.z1; z += 0.8) L.lamps.push({ kind: 'area', x: W.x - 0.12, y: 3.24, z, w: 0.1, d: 0.7, power: 1.5, color: [1, 0.72, 0.42] });
  L.fence([W.x, W.z1], [W.x, W.z0]);
  L.sign(word('<norrsken>', 78, '#fff0cf', "letter-spacing='1'"), W.x - 0.03, 2.05, 20.6, PI / 2, 3.1, 0.62, { glow: true, fine: 220 });
  S.box(W.x - 0.5, 0, W.z0 + 0.5, W.x - 0.02, 0.44, W.z1 - 0.4, 'wood', { color: '#c08d5c' });
  S.box(W.x - 0.52, 0.44, W.z0 + 0.5, W.x - 0.02, 0.54, W.z1 - 0.4, 'fabric', { color: '#d9ceba' });
  S.box(W.x - 0.16, 0.56, W.z0 + 0.5, W.x - 0.02, 0.96, W.z1 - 0.4, 'fabric', { color: '#d9ceba' });
  L.block(W.x - 0.26, (W.z0 + W.z1) / 2, 0.26, (W.z1 - W.z0) / 2 - 0.4, 0, 0.9);
  for (let i = 0; i < 5; i++) {
    const z = W.z0 + 1.3 + i * 1.75;
    S.box(W.x - 1.15, 0.72, z - 0.34, W.x - 0.5, 0.755, z + 0.34, 'wood', { color: '#c98d50', lit: false });
    S.rod([W.x - 0.82, 0, z], [W.x - 0.82, 0.72, z], 0.05, 'wood', { color: '#a87447' });
    L.block(W.x - 0.82, z, 0.33, 0.34, 0, 0.75);
    for (const k of [-0.24, 0.24]) L.put('rustchair', W.x - 1.42, z + k * 1.15, PI / 2 + k * 0.3);
    L.seats.push({ x: W.x - 0.34, z, y: 0.54, yaw: -PI / 2, name: 'bench' });
  }
  for (const [a, b] of [
    [W.x + 0.12, STAIRS.x0],
    [STAIRS.x1, X - 0.12],
  ])
    L.core({ x0: a, z0: 16.2, x1: b, z1: DEEP - 0.12 }, 'darkslats');
  L.fence([W.x, 16.2], [W.x, DEEP]);

  lobby(L, '0');
  S.slab(oblong(24, 11, X, 16.2), L.top - 0.35, 'darkslats', { up: false });
  S.wall([24, 11], [24, 16.2], L.top - 0.35, L.top, 'white');
  for (let i = 0; i <= G.gates.lanes; i++) {
    const z = G.gates.z0 + 0.1 + i * G.gates.step;
    L.put('gate', G.gates.x, z, PI / 2);
    if (!i) continue;
    L.put('reader', G.gates.x + G.gates.reader, z, PI / 2, { h: G.gates.high });
    L.put('reader', G.gates.x + 0.44, z, -PI / 2, { h: G.gates.high });
  }
  for (let i = 0; i < 6; i++) L.downlight(25.6 + i * 2.3, 13.6, 1, 0.14, L.top - 0.37);
  for (let i = 0; i < 4; i++) L.marks['lane' + i] = [G.gates.x, G.gates.z0 + 0.69 + i * 1.18];
  const D = [23.9, 24.75, 8.75, 10.95];
  S.box(D[0], 0, D[2], D[1], 1.02, D[3], 'marble', { color: '#ece7dc' });
  S.box(D[0] - 0.04, 1.02, D[2] - 0.04, D[1], 1.07, D[3] + 0.04, 'wood', { color: OAK });
  L.block((D[0] + D[1]) / 2, (D[2] + D[3]) / 2, (D[1] - D[0]) / 2, (D[3] - D[2]) / 2, 0, 1.1);
  L.put('monitor', 24.5, 9.4, -PI / 2, { h: 1.07 });
  L.put('monitor', 24.5, 10.4, -PI / 2, { h: 1.07 });
  L.put('philo', 24.2, 10.75, 1, { h: 1.07, scale: 0.6, free: true });
  S.wall([27.74, 8.4], [27.74, 11], 0, L.top, 'slats');
  S.wall([24.7, 8.45], [27.75, 8.45], 0, L.top, 'slats');
  S.wall([27.75, 8.44], [24.7, 8.44], 0, L.top, 'slats');
  L.fence([24.7, 8.42], [38.4, 8.42]);
  L.fence([27.75, 8.42], [27.75, 11]);
  L.fence([24.4, 10.94], [27.8, 10.94]);
  L.sign(word('Reception', 60, '#fff0cf'), 26.2, 2.1, 8.47, 0, 1.5, 0.34, { glow: true });
  L.lamps.push({ kind: 'area', x: 25.6, y: 3.4, z: 9.7, w: 1.5, d: 0.3, power: 2.4, color: [1, 0.82, 0.58] });
  L.fence([24.75, 8.42], [24.75, 8.8]);
  L.marks.reception = [25.3, 9.9];
  L.marks.barista = [G.fika.x0 + 5.3, G.fika.front + 1.15];
  L.marks.barista2 = [G.fika.x0 + 9.2, G.fika.front + 1.15];
  fika(L);

  L.put('sofa', 20.4, 19.2, -PI / 2);
  L.put('sofa', 17.8, 18.1, PI);
  L.put('greensofa', 17.7, 22.2, 0);
  L.put('lowtable', 18.4, 20.2, 0, { scale: [1.3, 1, 1.2] });
  L.put('lowtable', 21.8, 21.7, 0, { scale: 0.8 });
  L.put('lady', 20.6, 22.3, -0.35);
  L.put('lady', 21.7, 20.3, -PI / 2 - 0.5);
  L.put('sideboard', 17.7, 22.98, PI);
  L.put('tablelamp', 17.3, 22.98, 0, { h: 0.78 });
  L.put('sideboard', 14.8, 18.6, -PI / 2);
  L.put('tablelamp', 14.8, 18.1, 0, { h: 0.78 });
  L.put('sofa', 13.6, 20.4, PI / 2);
  L.put('armchair', 15.2, 21.4, -PI / 2 + 0.3);
  for (const [k, x, z, s] of [
    ['ficus', 22.4, 17.6, 1.25],
    ['ficus', 16, 17.7, 1.2],
    ['ficus', 22.3, 26.4, 1.15],
    ['cactus', 21.9, 24.6, 1.25],
    ['philo', 19.4, 23.1, 1],
    ['fern', 20.2, 23.2, 1.1],
    ['ficus', 14.7, 24.6, 1.2],
    ['dracaena', 23.1, 16.4, 1.1],
    ['ficus', 12.6, 16.2, 1.2],
    ['philo', 14.9, 25.6, 1],
    ['snake', 15, 26.4, 1],
    ['ficus', 22.1, 11.2, 1.15],
    ['ficus', 9.6, 10.8, 1.2],
    ['dracaena', 21.9, 1.4, 1.2],
    ['cactus', 9.6, 1.3, 1.1],
  ])
    L.put(k, x, z, x * 3, { scale: s });

  planter(L, 15.6, 4.7);
  L.put('hugewhite', 15.8, 9.9);
  L.put('hugewhite', 13.8, 13.4);
  for (const [tx, tz] of [
    [15.8, 9.9],
    [13.8, 13.4],
  ])
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) L.put('barnchair', tx - 2.05 + i * 0.82, tz + s * 0.7, (s > 0 ? 0 : PI) + (hash(i, s + tx) - 0.5) * 0.5);
  for (const [x, z] of [
    [11.9, 2.4],
    [11.6, 5.2],
    [12.2, 7.6],
    [19.3, 2.4],
    [20.4, 4.9],
    [19.7, 7.5],
  ]) {
    L.put('cafetable', x, z);
    L.put('hallchair', x + (x < 15 ? -0.6 : 0.6), z, x < 15 ? PI / 2 : -PI / 2);
    L.put('hallchair', x, z + 0.62, 0);
  }
  for (let i = 0; i < 4; i++) L.put('hallchair', 7.2, 15 + i * 2.4, (PI / 2) * (i % 2 ? 1 : -1));
  L.put('sofa', 4.2, 20, PI / 2);
  L.put('sofa', 4.2, 6, PI / 2);
  L.put('lowtable', 5.6, 20);
  L.put('lowtable', 5.6, 6);
  L.put('ficus', 2.2, 12);
  L.put('ficus', 2.2, 17);

  for (const [x, z, h, s] of [
    [17.2, 18.4, 4.1, 1.15],
    [19.8, 20.6, 5, 1],
    [21.6, 18.6, 5.7, 0.8],
    [16.2, 21.6, 5.5, 0.9],
    [18.8, 23.6, 4.4, 0.8],
    [21.4, 23, 4, 1],
    [13.2, 4.6, 4.6, 1],
    [18.6, 3.2, 5.1, 0.9],
    [16.4, 7.8, 4.2, 1.1],
    [20.8, 6.8, 5.4, 0.85],
    [12.6, 8.8, 5.6, 0.8],
    [15.2, 2.2, 5.7, 0.75],
  ]) {
    L.put('globe', x, z, x, { h, scale: s });
    L.lamps.push({ kind: 'ball', x, y: h, z, r: 0.4, power: 2.2, reach: 9, color: [1, 0.74, 0.44] });
  }
  for (let x = 3; x < X; x += 2.6) for (const z of [12.6, 14.4]) if (x < 23.5) L.downlight(x, z, 0.9, 0.12);
  for (let x = 24.9; x < X; x += 2.3) for (const z of [1.6, 3.9]) L.downlight(x, z, 0.9, 0.12);
  for (const z of [2.5, 6, 9.4, 17.5, 20.5, 23.5, 26]) for (const x of [3, 6.2]) L.downlight(x, z, 0.9, 0.12);
  L.marks.enter = [G.revolve.x, 25];
  L.marks.terrace = [G.terrace.x, 1.3];
  return L;
}

/** The two courts from the first floor to the ceiling under the terrace: the galleries of the other half of the house, parapets with ferns, the bridges as one sees them from below, and the windows of the upper floors as they look from outside. */
export function courts() {
  const L = new Level(9),
    S = L.solid,
    [b0, b1, b2, b3] = BEACH,
    [c0, c1, c2, c3] = CITY,
    under = id => (id === 1 ? level(0).high : level(id).y - 0.5);
  L.airs = [2, 7, 12, 17];
  /** The edge of a floor towards a court, with ferns on it and a rail. */
  const edge = (id, a, b, o = {}) => {
    const y = level(id).y,
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / 1.9)),
      ux = (b[0] - a[0]) / l,
      uz = (b[1] - a[1]) / l;
    S.wall(a, b, under(id), y + 0.32, 'white');
    S.wall(b, a, y, y + 0.32, 'white');
    for (let i = 0; i < n; i++) {
      const s = (l * (i + 0.5)) / n,
        x = a[0] + ux * s - uz * 0.02,
        z = a[1] + uz * s + ux * 0.02,
        yaw = Math.atan2(uz, ux);
      if (id === 1)
        S.at(x, under(1) + 0.3, z, yaw, q => {
          const C = circle(0, 0, 0.15, 18);
          for (let k = 0; k < 18; k++) {
            const p = C[k],
              r = C[(k + 1) % 18];
            q.quad([p[0] * 0.5, p[1] * 0.5, -0.03], [p[0], p[1], 0.03], [r[0], r[1], 0.03], [r[0] * 0.5, r[1] * 0.5, -0.03], 'white', { lit: false });
            q.quad([0, 0, 0.004], [p[0] * 0.52, p[1] * 0.52, 0.004], [r[0] * 0.52, r[1] * 0.52, 0.004], [0, 0, 0.004], 'gloss', { lit: false });
          }
        });
      if (id > 1 && i % 2) continue;
      const g = [x - ux * 0.4 + uz * 0.24, z - uz * 0.4 - ux * 0.24];
      L.put('ledgefern', g[0], g[1], i * 2.1, { h: y + 0.3, scale: 0.95 });
      if ((i + (o.k || 0)) % 2 || id === 2) L.put('vine', x - uz * 0.06, z + ux * 0.06, yaw, { h: y + 0.26, scale: 0.8 + 0.5 * hash(i, 4 + id) });
    }
    if (!o.norail) rail(L, a, b, y + 0.32, { h: 0.78 });
  };
  tall(L, b0, b1, LOFT, null);
  tall(L, c2, c3, LOFT, { at: c2[0] - GROUND.revolve.x, w: GROUND.revolve.r + 0.15 });
  for (const id of [1, 2, 3]) bridge(L.storey(id));
  edge(1, b1, b2, { norail: true });
  edge(1, c1, c2, { norail: true, k: 1 });
  const decks = [[1.2, 0], b0, b3, [4.6, b3[1]], [4.6, c0[1]], c0, c3, [1.2, DEEP]];
  for (const id of [1, 2, 3, 4]) {
    const y = level(id).y;
    edge(id, b3, b0, { k: 1 });
    edge(id, c3, c0);
    for (const [p, q] of [
      [b2, b3],
      [c0, c1],
    ])
      S.wall(p, q, under(id), y + 0.04, 'white');
    S.slab(decks, y, 'carpet');
    S.slab(decks, under(id), 'white', { up: false });
    if (id > 1) S.slab(oblong(4.6, BRIDGE.z0, b1[0], BRIDGE.z1), under(id), 'white', { up: false });
    if (id === 4) S.slab(oblong(4.6, BRIDGE.z0, b1[0], BRIDGE.z1), y, 'gravel');
    const top = id === 4 ? LOFT : under(id + 1);
    for (const [p, q, k] of [
      [[b3[0] - 1.6, b3[1]], [b0[0] - 1.6, 0], 0],
      [[c3[0] - 1.6, DEEP], [c0[0] - 1.6, c0[1]], 5],
    ])
      front(L, p, q, y, top, id * 3 + k, false);
    for (const [p, q, k] of [
      [b1, b2, 2],
      [c1, c2, 9],
    ])
      if (id > 1) {
        S.wall(p, q, under(id), y + 0.1, 'white');
        front(L, [23.42, p[1]], [23.42, q[1]], y + 0.1, top, id * 5 + k, true);
        const ledge = oblong(p[0], Math.min(p[1], q[1]), 23.5, Math.max(p[1], q[1]));
        S.slab(ledge, y + 0.1, 'white');
        S.slab(ledge, under(id), 'white', { up: false });
      }
  }
  S.slab(oblong(1.2, 0, b1[0], DEEP), LOFT, 'white', { up: false });
  for (const [x0, x1, z] of [
    [9.4, 23, 3],
    [10.4, 23, 8.6],
    [13, 23, 18],
    [15, 23, 23.6],
  ])
    for (let x = x0 + 1.4; x < x1; x += 2.9) L.downlight(x, z, 3, 0.22, LOFT - 0.02);
  return L;
}
/** The windows of a storey as they look from a court: panes between white posts, a curtain drawn behind most of them. One sees them from the court only. */
function front(L, a, b, y0, y1, seed, drawn) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.max(1, Math.round(l / 1.72)),
    at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (let i = 0; i < n; i++) {
    const shut = hash(i, seed) < (drawn ? 0.7 : 0.35);
    L.solid.wall(at((i + 0.03) / n), at((i + 0.97) / n), y0 + 0.08, y1 - 0.12, shut ? 'fabric' : 'gloss', { color: shut ? '#cfc4b0' : '#5f7c80' });
    L.solid.wall(at((i - 0.03) / n), at((i + 0.03) / n), y0, y1, 'white', { lit: false });
  }
  L.solid.wall(a, b, y1 - 0.12, y1, 'white', { lit: false });
  L.solid.wall(a, b, y0, y0 + 0.08, 'white', { lit: false });
}
