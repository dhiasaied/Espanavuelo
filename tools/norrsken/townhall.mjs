import { circle } from './kit.mjs';
import { FONT, kitchen } from './storeys.mjs';
import { FLOORS, OPENING, TIERS, level, tierHalf } from '../../src/norrsken/plan.js';
const PI = Math.PI,
  T = TIERS,
  LOW = level(3).y,
  CLUB = level(4).y,
  RISE = (CLUB - LOW) / T.rows,
  DEPTH = (T.back - T.from) / (T.rows - 1),
  PARAPET = 1.05,
  SEAT = '#c2b59b',
  OAK = '#b57c4a';
const wide = z => (z < T.bend ? T.half : tierHalf(z));
/** The outline of the rows between two depths, as wide as the walls beside them allow. */
const strip = (z0, z1) => {
  const n = z1 > T.bend ? 5 : 1,
    Z = Array.from({ length: n + 1 }, (_, i) => z0 + ((z1 - z0) * i) / n);
  return [...Z.map(z => [T.x - wide(z), z]), ...Z.reverse().map(z => [T.x + wide(z), z])];
};
/** How high one stands on the rows at a depth. */
const standing = z => LOW + RISE * Math.max(0, Math.min(T.rows, Math.floor((z - T.from) / DEPTH + 1e-6) + 1));

/** The rows of seats from the floor of the Town Hall up to the club, their walls, and the kitchenette under them. */
export function tiers(L) {
  const S = L.solid;
  for (let i = 0; i < T.rows; i++) {
    const z0 = T.from + i * DEPTH,
      last = i === T.rows - 1,
      z1 = last ? T.bend + T.city : z0 + DEPTH,
      y = LOW + (i + 1) * RISE,
      w = wide(z0);
    S.quad([T.x + w, y - RISE, z0], [T.x - w, y - RISE, z0], [T.x - w, y, z0], [T.x + w, y, z0], 'weave', { color: SEAT });
    S.slab(strip(z0, z1), y, last ? 'oakfloor' : 'weave', { color: last ? '#80684f' : SEAT });
    if (last) L.floors.push({ kind: 'flat', x0: T.x - w, z0, x1: T.x + w, z1: z1 + 0.1, y, sound: 'wood', top: 3.3, id: 4 });
    else L.tread(T.x - w, z0, T.x + w, z1, y, 'rubber', 3);
    const k = i === 0 ? 0.8 : T.aisle;
    S.box(T.x - k, y - RISE, z0 - DEPTH / 2, T.x + k, y - RISE / 2, z0, 'wood', { color: '#d8cdb9', skip: 'yZ', lit: true });
    if (last) continue;
    const n = Math.max(1, Math.floor((w - T.aisle - 0.5) / 0.72));
    for (const s of [-1, 1]) for (let q = 0; q < n; q++) L.seats.push({ x: T.x + s * (T.aisle + 0.55 + q * 0.72), z: z0 + 0.16, y, yaw: 0, name: 'step', high: RISE });
    if (i % 2 === 0) for (const s of [-1, 1]) S.box(T.x + s * w * 0.52 - 0.09, y - RISE * 0.55, z0 - 0.012, T.x + s * w * 0.52 + 0.09, y - RISE * 0.55 + 0.07, z0, 'black', { lit: false });
  }
  L.steps([T.x, T.from - DEPTH / 2], [T.x, T.back + DEPTH / 2], T.aisle * 2, LOW, CLUB, 'rubber', { steps: T.rows * 2 });
  sides(L);
  round(L);
  kitchenette(L);
}

/** The low walls beside the first rows: white outside, slats inside, a cap of oak that climbs with the rows. */
function sides(L) {
  const S = L.solid,
    top = z => LOW + 0.82 + ((z - T.from) / DEPTH) * RISE,
    a = T.from - 0.1,
    b = T.bend;
  for (const s of [-1, 1]) {
    const x = T.x + s * T.half,
      out = x + s * 0.1,
      face = (X, p, q, side, finish, color) => {
        const [m, n] = side > 0 ? [p, q] : [q, p];
        S.quad([X, LOW, n], [X, LOW, m], [X, top(m), m], [X, top(n), n], finish, { color });
      };
    face(out, a, b, s, 'white', '#efebe2');
    face(x, a, b, -s, 'slats', OAK);
    S.rod([(x + out) / 2, top(a) + 0.02, a], [(x + out) / 2, top(b) + 0.02, b], 0.065, 'wood', { color: '#a8723f', sides: 4 });
    S.box(Math.min(x, out), LOW, a - 0.02, Math.max(x, out), top(a) + 0.03, a, 'wood', { color: '#a8723f', lit: false });
    for (let i = 0; i < 4; i++) {
      const p = a + ((b - a) * i) / 4,
        q = a + ((b - a) * (i + 1)) / 4;
      L.fence([x, p], [x, q], LOW, top(q) + 0.05);
    }
  }
}

/** The curved wall round the upper rows, slats all the way up to the rail of the club. */
function round(L) {
  const S = L.solid,
    Z = [T.bend];
  for (let i = 0; i < T.rows; i++) {
    const z = T.from + i * DEPTH;
    if (z > T.bend + 0.1) Z.push(z);
  }
  const arc = (z0, z1, s) => Array.from({ length: 7 }, (_, i) => z0 + ((z1 - z0) * i) / 6).map(z => [T.x + s * tierHalf(z), z]);
  for (let i = 0; i < Z.length - 1; i++)
    for (const s of [-1, 1]) {
      const line = arc(Z[i], Z[i + 1], s),
        low = standing((Z[i] + Z[i + 1]) / 2) - 0.02;
      S.band(s < 0 ? line.slice().reverse() : line, low, CLUB, 'slats', { color: OAK });
      L.fences(line, Z[i] > FLOORS[3].hall.to - 0.5 ? low - 0.25 : LOW, CLUB - 0.05, true);
    }
}

/** Under the upper rows: the little kitchen, open to both sides through the curved wall. */
function kitchenette(L) {
  const S = L.solid,
    H = FLOORS[3].hall,
    back = H.to + 0.06,
    line = circle(T.x, H.z1, (H.x1 - H.x0) / 2, 30, PI, 0, H.end - H.z1),
    slope = RISE / DEPTH,
    under = z => Math.min(L.top, LOW + 2.18 + (z - back) * slope),
    door = i => (i >= 5 && i < 8) || (i >= 22 && i < 25);
  let run = [];
  const wall = R => {
    if (R.length < 2) return;
    S.band(R, LOW, L.top, 'white');
    S.band(R.map(([x, z]) => [x + (T.x - x) * 0.025, z - (z - H.z1) * 0.035]).reverse(), LOW, L.top, 'paint', { color: '#cfc1ad' });
    L.fences(R, LOW, L.top, true);
  };
  line.forEach((p, i) => {
    run.push(p);
    if (!door(i)) return;
    wall(run);
    S.band([p, line[i + 1]], LOW + 2.25, L.top, 'white', { lit: false });
    S.band([line[i + 1], p], LOW + 2.25, L.top, 'paint', { color: '#cfc1ad', lit: false });
    run = [];
  });
  wall(run);
  const w = wide(back) + 0.05;
  S.wall([T.x - w, back], [T.x + w, back], LOW, under(back), 'terracotta', { color: '#b98a6c' });
  L.fence([T.x - w, back], [T.x + w, back], LOW, LOW + 2.1);
  const Z = Array.from({ length: 9 }, (_, i) => back + ((13.6 - back) * i) / 8);
  for (let i = 0; i < 8; i++) {
    const [p, q] = [Z[i], Z[i + 1]],
      [m, n] = [tierHalf(p) + 0.1, tierHalf(q) + 0.1];
    S.quad([T.x - m, under(p), p], [T.x + m, under(p), p], [T.x + n, under(q), q], [T.x - n, under(q), q], 'white', { color: '#e9e4da' });
  }
  S.slab(strip(13.58, T.bend + T.city), L.top - 0.002, 'white', { up: false });
  kitchen(L, [H.x0 + 1.6, back + 0.02], [H.x1 - 1.6, back + 0.02]);
}

/** What the opening is in the club: a rail of slats all round but for the way down, the name in light over the stage, and the curtain that closes it. */
export function parapet(L) {
  const S = L.solid,
    top = CLUB + PARAPET,
    gate = p => p[1] > T.bend && Math.abs(p[0] - T.x) < T.gate,
    ring = OPENING.concat([OPENING[0]]),
    grown = k => ring.map(([x, z]) => [T.x + (x - T.x) * (1 + k / T.half), T.bend + (z - T.bend) * (1 + k / T.half)]);
  const cut = (R, from, to) => R.filter((_, i) => i >= from && i <= to),
    first = ring.findIndex((p, i) => i > 0 && !gate(p)),
    last = ring.length - 1 - first,
    west = ring.findIndex(p => p[0] < T.x && p[1] <= T.bend + 0.01),
    east = ring.length - 1 - west,
    end = (R, i, side) => {
      const x = T.x + side * T.gate,
        z = T.bend + T.city * Math.sqrt(1 - (T.gate / T.half) ** 2);
      return i === 0 ? [x, z] : [T.x + side * T.gate * 1.02, z + 0.11];
    },
    IN = ring,
    OUT = grown(0.11),
    inner = [end(IN, 0, -1), ...cut(IN, first, last), end(IN, 0, 1)],
    outer = [end(OUT, 1, -1), ...cut(OUT, first, last), end(OUT, 1, 1)];
  const seaIn = cut(IN, west, east);
  S.band(seaIn, level(3).y + level(3).high - 0.06, top, 'slats', { color: OAK });
  for (const line of [inner.slice(0, west - first + 2), inner.slice(east - first + 1)]) S.band(line, CLUB, top, 'slats', { color: OAK });
  S.band(outer.slice().reverse(), CLUB, top, 'slats', { color: OAK });
  for (let i = 1; i < inner.length; i++)
    S.quad(
      [inner[i][0], top, inner[i][1]],
      [outer[i][0], top, outer[i][1]],
      [outer[i - 1][0], top, outer[i - 1][1]],
      [inner[i - 1][0], top, inner[i - 1][1]],
      'wood',
      { color: '#8a5a36', lit: false }
    );
  for (const [p, q] of [
    [outer[0], inner[0]],
    [inner.at(-1), outer.at(-1)],
  ])
    S.wall(p, q, CLUB, top, 'wood', { color: '#8a5a36', lit: false });
  L.fences(inner, CLUB - 0.6, top + 0.05, true);
  L.hole(OPENING);
  L.sign(
    `<text x='50%' y='76' text-anchor='middle' font-size='92' font-weight='700' letter-spacing='3' fill='#8d5c33' stroke='#ffc27a' stroke-width='1.9' paint-order='stroke' ${FONT}>&lt;norrsken&gt;</text>`,
    T.x,
    CLUB + 0.34,
    T.bend - T.sea + 0.3,
    0,
    2.9,
    0.6,
    { glow: true, fine: 240 }
  );
  for (let i = -2; i <= 2; i++) L.lamps.push({ kind: 'ball', x: T.x + i * 0.6, y: CLUB + 0.3, z: T.bend - T.sea + 0.5, r: 0.1, power: 0.35, reach: 5, color: [1, 0.62, 0.3] });
  for (const x of [-2, 2])
    for (const z of [6.6, 9.2, 11.8]) {
      L.downlight(T.x + x, z, 3, 0.09);
      L.lamps.at(-1).reach = 10;
    }
  const rail = grown(0.45);
  for (let i = 1; i < rail.length; i++) S.rod([rail[i - 1][0], L.top - 0.06, rail[i - 1][1]], [rail[i][0], L.top - 0.06, rail[i][1]], 0.014, 'black', { sides: 4 });
  for (const [a, b] of [
    [10, 16],
    [21, 25],
    [47, 51],
    [56, 62],
  ])
    curtain(L, cut(rail, a, b), CLUB + 0.02, L.top - 0.07);
}
/** A curtain in soft folds along a line of points. */
export function curtain(L, line, y0, y1, color = '#a5947a') {
  const P = [],
    step = 0.07;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / step));
    for (let k = 0; k < n; k++) {
      const f = Math.sin((P.length * PI) / 2) * 0.045,
        t = k / n;
      P.push([a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / l) * f, a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / l) * f]);
    }
  }
  for (const R of [P, P.slice().reverse()]) L.solid.band(R, y0, y1, 'fabric', { color, lit: false });
}
/** Whether a place lies over the opening. */
export const over = (x, z, slack = 0.4) => Math.hypot((x - T.x) / (T.half + slack), (z - T.bend) / (z < T.bend ? T.sea + slack : T.city + slack)) < 1;
