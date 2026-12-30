import { CLOSED, cycle, gym } from './gym.mjs';
import { circle, oblong } from './kit.mjs';
import { FONT, word } from './storeys.mjs';
import { COLUMNS, DEEP, GROUND, TIP, endAt, WINDOW, level } from '../../src/norrsken/plan.js';
const PI = Math.PI,
  OAK = '#c39a6b',
  G = GROUND.studio,
  X = G.x0,
  FAR = 84;
const logo = (sub, fill = '#fff') =>
  `<text x='50%' y='58' text-anchor='middle' font-size='62' fill='${fill}' ${FONT}><tspan font-weight='300'>inner </tspan><tspan font-weight='700'>Flow</tspan></text><text x='50%' y='92' text-anchor='middle' font-size='22' font-weight='400' letter-spacing='3' fill='${fill}' ${FONT}>${sub}</text>`;
/** A round room from outside and inside, with a doorway. at: where the doorway is, radians (0 is +x, a quarter turn the city). */
function round(L, x, z, r, at, wide, out, inner, o = {}) {
  const g = wide / r / 2,
    line = (k, n = 48) => circle(x, z, r + k, n, at + g, at + PI * 2 - g),
    y1 = o.y1 ?? L.top;
  L.solid.band(line(0), L.y, y1, inner, o.in);
  L.solid.band(line(0.14).reverse(), L.y, y1, out, o.out);
  L.fences(line(0.07, 26), L.y, y1, true);
  const a = [line(0)[0], line(0.14)[0]],
    b = [line(0).at(-1), line(0.14).at(-1)];
  L.solid.wall(a[1], a[0], L.y, y1, 'wood', { color: OAK, lit: false });
  L.solid.wall(b[0], b[1], L.y, y1, 'wood', { color: OAK, lit: false });
  L.solid.wall(b[0], a[0], L.y + 2.25, y1, inner, { ...o.in, lit: false });
  L.solid.wall(a[1], b[1], L.y + 2.25, y1, out, { ...o.out, lit: false });
}
/** The desk of the studio: white with a front of slats, a long lamp of glass tubes over it, a fridge, and the name on a lit pane behind. */
function reception(L) {
  const S = L.solid,
    D = G.desk,
    [x, z] = [D.x, D.z],
    [from, to] = [12.25, z + 1.9],
    ring = [[x + 0.42, from], [x + 0.42, to], ...circle(x + 0.12, to - 0.52, 0.52, 8, PI / 2, PI), ...circle(x + 0.12, from + 0.52, 0.52, 8, PI, PI * 1.5)],
    grown = k => ring.map(([a, b]) => [a < x ? a - k : a, b > to - 0.5 ? b + k : b < from + 0.5 ? b - k : b]);
  S.band([...ring, ring[0]].reverse(), 0.06, 1.04, 'white', { color: '#f4f1ea' });
  S.slab(grown(0.03), 1.08, 'marble', { color: '#f4f1ea' });
  S.slab(grown(0.03), 1.04, 'marble', { color: '#f4f1ea', up: false });
  S.band([...grown(0.03), grown(0.03)[0]].reverse(), 1.04, 1.08, 'marble', { color: '#f4f1ea', lit: false });
  S.box(x - 0.42, 0.08, from + 0.55, x - 0.395, 1.0, z + 0.75, 'slats', { color: '#a87547' });
  S.box(x - 0.4, 0.015, from + 0.3, x - 0.34, 0.05, to - 0.3, 'glow', { color: '#ffdca8', lit: false });
  L.fences(ring, 0, 1.1);
  L.put('monitor', x + 0.12, z - 0.6, -PI / 2, { h: 1.08 });
  L.put('philo', x, z + 1.35, 1, { h: 1.08, scale: 0.55, free: true });
  L.put('towels', x + 0.05, z + 0.55, 0, { h: 1.08 });
  L.marks.studio = [x + 0.95, z];
  for (let i = 0; i < 7; i++) {
    const a = from + 0.35 + i * 0.4;
    S.rod([x, 2.36, a], [x, 2.36, a + 0.36], 0.035, 'glow', { color: '#fff0d6', sides: 10 });
    S.rod([x, 2.36, a + 0.36], [x, 2.36, a + 0.4], 0.038, 'black', { sides: 10 });
  }
  for (const a of [from + 0.7, from + 2.8]) S.rod([x, 2.39, a], [x, L.top, a], 0.008, 'black', { sides: 4 });
  L.lamps.push({ kind: 'area', x, y: 2.3, z, w: 0.08, d: 3, power: 3, color: [1, 0.92, 0.78] });
  S.box(x + 2.1, 0, 12.02, x + 2.2, L.top, z + 1.9, 'white', { color: '#ece9e1' });
  L.fence([x + 2.15, 12.02], [x + 2.15, z + 1.9]);
  S.box(x + 2.06, 1.45, z - 1.35, x + 2.1, 2.55, z + 1.35, 'glow', { color: '#dfe9e7', lit: false });
  L.sign(
    `<text x='50%' y='52' text-anchor='middle' font-size='46' fill='#39423f' ${FONT}><tspan font-weight='300'>inner </tspan><tspan font-weight='600'>Flow</tspan></text><rect x='34' y='60' width='182' height='1.4' fill='#39423f'/><text x='82%' y='88' text-anchor='end' font-size='22' fill='#39423f' ${FONT}>Studio</text>`,
    x + 2.055,
    2.0,
    z,
    PI / 2,
    2.5,
    1,
    { fine: 260 }
  );
  L.lamps.push({ kind: 'area', x: x + 1.7, y: 2.6, z, w: 0.2, d: 2.4, power: 1.6, color: [0.95, 1, 0.97] });
  L.put('fridge', X + 0.45, 17.6, PI / 2 + PI);
  L.block(X + 0.45, 17.6, 0.36, 0.36, 0, 2);
  L.lamps.push({ kind: 'ball', x: X + 1, y: 1.2, z: 17.6, r: 0.1, power: 0.7, reach: 4, color: [0.85, 0.95, 1] });
}
/** The round yoga room: a wall of terracotta lattice with light behind it, brown boards, a quiet pale ceiling with three dark grooves. */
function shala(L, H) {
  const S = L.solid,
    at = PI * 0.62,
    wide = 1.7,
    g = wide / H.r / 2,
    line = (k, n = 48) => circle(H.x, H.z, H.r + k, n, at + g, at + PI * 2 - g);
  round(L, H.x, H.z, H.r, at, wide, 'slats', 'paint', { in: { color: '#f4e6cf' }, out: { color: '#b98450' } });
  S.band(line(-0.24), 0.35, 2.75, 'lattice', { color: '#b08560' });
  S.band(line(-0.3), 0, 0.35, 'wood', { color: '#7c4d2b' });
  S.band(line(-0.3), 2.75, L.top - 0.3, 'paint', { color: '#d9cdb8' });
  L.fences(line(-0.3, 26), 0, L.top, true);
  for (const [k, h] of [
    [-0.12, 0.42],
    [-0.12, 2.7],
  ]) {
    const R = line(k);
    for (let i = 1; i < R.length; i++) S.rod([R[i - 1][0], h, R[i - 1][1]], [R[i][0], h, R[i][1]], 0.018, 'glow', { color: '#ffd59a', sides: 5 });
  }
  const R = line(-0.12, 40);
  for (const h of [0.6, 1.6, 2.6]) for (let i = 0; i < R.length; i++) L.lamps.push({ kind: 'ball', x: R[i][0], y: h, z: R[i][1], r: 0.05, power: 0.4, reach: 2.5, color: [1, 0.92, 0.78] });
  S.slab(circle(H.x, H.z, H.r - 0.3, 48), L.top - 0.3, 'paint', { up: false, color: '#e6dfd0' });
  for (const k of [-2.4, 0, 2.4]) {
    const half = Math.sqrt((H.r - 0.5) ** 2 - k * k);
    S.box(H.x + k - 0.05, L.top - 0.306, H.z - half, H.x + k + 0.05, L.top - 0.3, H.z + half, 'black', { lit: false, skip: 'Y' });
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI * 2 + 0.3;
    L.downlight(H.x + Math.cos(a) * 4.6, H.z + Math.sin(a) * 4.6, 2, 0.08, L.top - 0.32);
  }
  for (const a of [0.6, 2.4, 4.2]) S.box(H.x + Math.cos(a) * 6 - 0.16, L.top - 0.72, H.z + Math.sin(a) * 6 - 0.13, H.x + Math.cos(a) * 6 + 0.16, L.top - 0.36, H.z + Math.sin(a) * 6 + 0.13, 'white', { color: '#e6e1d6', lit: false });
  for (let i = 0; i < 4; i++) {
    const a = -PI * 0.62 + i * PI * 0.16;
    L.put('mat', H.x + Math.cos(a) * 4.4, H.z + Math.sin(a) * 4.4, a + PI / 2);
  }
  L.put('mat', H.x + 0.3, H.z + 1.6, at);
  for (let i = 0; i < 4; i++) S.rod([H.x + 5.1, 0.07 + i * 0.13, H.z + 2.4], [H.x + 5.4, 0.07 + i * 0.13, H.z + 2.95], 0.065, 'rubber', { sides: 14, caps: true, color: ['#5d6d66', '#7a5a49', '#3f4d58', '#5d6d66'][i] });
  L.marks.shala = [H.x, H.z];
  L.sign(word('The Shala', 56, '#fff0cf'), H.x + Math.cos(at) * (H.r + 0.2) + 1.35, 2.55, H.z + Math.sin(at) * (H.r + 0.2) - 0.1, 0, 1.5, 0.34, { glow: true });
}
/** The quiet round room: tall panels of grey felt, a pale carpet, one column, daylight from a great round lamp in a ring. */
function zendo(L, Z) {
  const S = L.solid,
    at = -PI / 2 - 0.3,
    wide = 1.3,
    felt = '#b2a797';
  round(L, Z.x, Z.z, Z.r, at, wide, 'paint', 'paint', { in: { color: '#d8d0c2' }, out: { color: '#d8cdb9' } });
  const g = wide / Z.r / 2 + 0.04,
    n = 22,
    a0 = at + g,
    da = (PI * 2 - 2 * g) / n;
  for (let i = 0; i < n; i++) {
    const P = circle(Z.x, Z.z, Z.r - 0.07, 3, a0 + i * da + 0.006, a0 + (i + 1) * da - 0.006),
      Q = circle(Z.x, Z.z, Z.r, 3, a0 + i * da + 0.006, a0 + (i + 1) * da - 0.006);
    S.band(P, 0.16, 2.72, 'fabric', { color: felt });
    for (let k = 1; k < P.length; k++) S.quad([P[k - 1][0], 2.72, P[k - 1][1]], [P[k][0], 2.72, P[k][1]], [Q[k][0], 2.72, Q[k][1]], [Q[k - 1][0], 2.72, Q[k - 1][1]], 'fabric', { color: felt, lit: false });
  }
  const top = L.top - 0.24,
    c = [Z.x - 0.4, Z.z - 0.4],
    ring = circle(c[0], c[1], 1.5, 44);
  S.slab(circle(Z.x, Z.z, Z.r, 48), top, 'paint', { up: false, color: '#ded7ca', holes: [ring] });
  S.band([...ring, ring[0]], top, L.top, 'white', { color: '#f2eee6' });
  S.disc(c[0], L.top - 0.03, c[1], 1.42, 0.05, 'glow', { color: '#fff8ea', sides: 48 });
  L.lamps.push({ kind: 'area', x: c[0], y: L.top - 0.1, z: c[1], w: 2, d: 2, power: 7.5, color: [1, 0.97, 0.9] });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + 0.4;
    S.disc(Z.x + Math.cos(a) * 2, 0.13, Z.z + Math.sin(a) * 2, 0.28, 0.12, 'fabric', { color: i % 2 ? '#8a7a64' : '#8d5a48' });
    L.seats.push({ x: Z.x + Math.cos(a) * 2, z: Z.z + Math.sin(a) * 2, y: 0.14, yaw: a - PI / 2, name: 'cushion' });
  }
  L.sign(word('Zendō', 56, '#fff0cf'), Z.x + 0.4, 2.55, Z.z - Z.r - 0.22, PI, 1.1, 0.34, { glow: true });
}

/** The outer edge of every floor of the house, from the ceiling below it to the boards above. One sees it from outside only, but it keeps the sun from shining in between two storeys. */
function edges(L) {
  for (let id = 0; id < 4; id++) {
    const [y0, y1] = [level(id).y + level(id).high - 0.02, level(id + 1).y + 0.02];
    for (const [a, b] of [
      [[TIP, -0.01], [WINDOW.span[2], -0.01]],
      [[WINDOW.span[2], DEEP + 0.01], [endAt(DEEP), DEEP + 0.01]],
      [[endAt(DEEP) + 0.01, DEEP], [TIP + 0.01, 0]],
    ])
      L.solid.wall(a, b, y0, y1, 'white', { lit: false });
  }
}

export function studio(L) {
  const S = L.solid,
    out = [
      [X, 0],
      [TIP, 0],
      [endAt(DEEP), DEEP],
      [X, DEEP],
    ],
    Y = G.gym,
    C = G.cycle,
    H = G.shala,
    Z = G.zendo,
    D = G.desk,
    stairs = G.stairs,
    hole = oblong(stairs.x0, stairs.z0, stairs.x1, stairs.z1);
  S.slab(out, 0, 'oakfloor', {
    color: '#8f6a48',
    holes: [hole, circle(H.x, H.z, H.r, 48), circle(Z.x, Z.z, Z.r, 40), oblong(Y.x0, 0.02, Y.x1, Y.z1), oblong(C.x0, 0.02, C.x1, C.z1)],
  });
  S.slab(circle(H.x, H.z, H.r, 48), 0, 'oakfloor', { color: '#74502f' });
  S.slab(circle(Z.x, Z.z, Z.r, 40), 0, 'carpet', { color: '#c4b298' });
  S.slab(out, L.top, 'ceiling', { up: false, color: '#f1ede4' });
  for (const [a, b, c, d] of [
    [X, 0, stairs.x0, DEEP],
    [stairs.x0, 0, stairs.x1, stairs.z0],
    [stairs.x1, 0, FAR, DEEP],
    [stairs.x0, stairs.z1, stairs.x1, DEEP],
  ])
    L.tread(a, b, c, d, 0, 'wood', 3.5);
  L.facade([X, 0], [FAR, 0], { shut: i => i % 7 === 6 || CLOSED.includes(i), sill: 0.9 });
  L.facade([FAR, DEEP], [X, DEEP], { shut: i => i % 3 !== 1 });
  L.wall([FAR, 0], [FAR, DEEP], { finish: 'paint' });
  for (const c of COLUMNS)
    if (c.x > X && c.x < FAR && !(Math.hypot(c.x - Z.x, c.z - Z.z) > Z.r - 0.5 && Math.hypot(c.x - Z.x, c.z - Z.z) < Z.r + 0.4)) {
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
      L.pillar(c.x, c.z, c.r);
    }

  L.screen([X, 10.9], [X, 16.3], { holes: [{ from: 1.9, to: 3.3, leaf: 1 }] });
  L.wall([X, 0], [X, 10.9], { finish: 'paint' });
  L.wall([X, 16.3], [X, DEEP], { finish: 'paint' });
  L.sign(logo('STUDIO', '#fff0cf'), X - 0.06, 2.75, 13.6, PI / 2, 1.9, 0.62, { glow: true, fine: 240 });
  reception(L);
  L.put('curvesofa', 41.6, 24.8, 0, { scale: 0.9 });
  L.block(41.6, 25, 1.5, 0.5, 0, 0.8);
  L.put('lowround', 41.6, 23.4);
  L.put('ficus', 39.2, 25.9);
  L.put('dracaena', 45.4, 25.8);
  L.put('ficus', 45.9, 18.3);

  gym(L, Y);
  edges(L);

  shala(L, H);

  cycle(L, C);

  zendo(L, Z);

  const n = 24,
    y1 = -4.3,
    run = stairs.z1 - stairs.z0;
  for (let i = 0; i < n; i++) {
    const a = stairs.z0 + (run * i) / n,
      y = (y1 * i) / n,
      h = y1 / n;
    S.quad([stairs.x0, y + h, a + run / n], [stairs.x1, y + h, a + run / n], [stairs.x1, y + h, a], [stairs.x0, y + h, a], 'spatile', { color: '#a89a86' });
    S.quad([stairs.x0, y + h, a], [stairs.x1, y + h, a], [stairs.x1, y, a], [stairs.x0, y, a], 'spatile', { color: '#8d8070', lit: false });
    if (i % 3 === 1) S.box(stairs.x0 + 0.02, y + h + 0.22, a, stairs.x0 + 0.05, y + h + 0.26, a + 0.16, 'glow', { color: '#ffc885', lit: false });
  }
  S.wall([stairs.x0, stairs.z1], [stairs.x0, stairs.z0], y1, 0, 'paint', { color: '#d6c4ab' });
  S.wall([stairs.x1, stairs.z0], [stairs.x1, stairs.z1], y1, 0, 'paint', { color: '#d6c4ab' });
  for (const [a, b] of [
    [[stairs.x0, stairs.z0], [stairs.x0, stairs.z1]],
    [[stairs.x1, stairs.z1], [stairs.x1, stairs.z0]],
    [[stairs.x1, stairs.z0], [stairs.x0, stairs.z0]],
  ])
    S.wall(a, b, y1, -1, 'paint', { color: '#cbb79c' });
  S.wall([stairs.x1, stairs.z1], [stairs.x0, stairs.z1], -1.02, 0, 'paint', { color: '#d6c4ab' });
  L.steps([(stairs.x0 + stairs.x1) / 2, stairs.z0], [(stairs.x0 + stairs.x1) / 2, stairs.z1], stairs.x1 - stairs.x0, 0, y1, 'stone', { steps: n });
  L.fence([stairs.x0, stairs.z0], [stairs.x0, stairs.z1], y1, 1.1);
  L.fence([stairs.x1, stairs.z0], [stairs.x1, stairs.z1], y1, 1.1);
  L.fence([stairs.x0, stairs.z1], [stairs.x1, stairs.z1], -1.9, 1.1);
  L.fence([stairs.x0, stairs.z0], [stairs.x1, stairs.z0], y1, -2.4);
  S.wall([stairs.x0, stairs.z0], [stairs.x1, stairs.z0], y1, 0, 'cement');
  for (const [a, b] of [
    [
      [stairs.x0, stairs.z0],
      [stairs.x0, stairs.z1],
    ],
    [
      [stairs.x0, stairs.z1],
      [stairs.x1, stairs.z1],
    ],
    [
      [stairs.x1, stairs.z1],
      [stairs.x1, stairs.z0],
    ],
  ]) {
    L.glass.wall(a, b, 0.05, 1, 'gloss', { color: '#e8f4ee' });
    S.rod([a[0], 1.05, a[1]], [b[0], 1.05, b[1]], 0.03, 'wood', { color: '#a8723f' });
  }
  for (let i = 0; i < 4; i++) L.lamps.push({ kind: 'spot', x: stairs.x0 + 1.3, y: 2.9, z: stairs.z0 + 1 + i * 1.7, r: 0.05, power: 1.6, color: [1, 0.78, 0.5] });
  L.sign(word('Functional Spa  ↓', 54, '#fff0cf'), (stairs.x0 + stairs.x1) / 2, 2.5, stairs.z0 - 0.1, PI, 2.4, 0.34, { glow: true });
  for (let i = 0; i < 8; i++) L.put('locker', 52.9, 17.2 + i * 0.82, -PI / 2, { scale: [1.02, 1, 1] });
  L.core({ x0: 64.2, z0: 18.4, x1: FAR, z1: DEEP }, 'slats', { color: '#b98f62' });
  L.sign(word('Bio Lab', 56, '#fff0cf'), 68, 2.3, 18.38, PI, 1.2, 0.34, { glow: true });
  for (const x of [66, 71, 76]) S.box(x, 0, 18.33, x + 1, 2.15, 18.4, 'wood', { color: '#8d6844', lit: false });
  for (const [x, z, k] of [
    [63.4, 26.2, 'ficus'],
    [71, 16.9, 'dracaena'],
    [80.6, 16.6, 'ficus'],
    [83, 10.4, 'ficus'],
    [70.6, 1.2, 'dracaena'],
  ])
    L.put(k, x, z, x);
  L.put('greensofa', 76.4, 16.9, 0);
  L.put('lowround', 76.4, 15.3);
  for (let x = 40; x < FAR - 1; x += 2.5)
    for (const z of [13.6, 16, 18.4, 21.4, 24.6])
      if (
        Math.hypot(x - H.x, z - H.z) > H.r + 0.3 &&
        Math.hypot(x - Z.x, z - Z.z) > Z.r + 0.3 &&
        !(x > 63.6 && z > 17.6) &&
        !(x > stairs.x0 - 0.3 && x < stairs.x1 + 0.3 && z > stairs.z0 - 0.3)
      )
        L.downlight(x, z, 1, 0.13);
  return L;
}
