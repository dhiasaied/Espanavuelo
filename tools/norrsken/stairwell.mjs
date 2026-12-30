import { Level } from './level.mjs';
import { oblong } from './kit.mjs';
import { flight, guard, handrail, landing } from './flights.mjs';
import { word } from './storeys.mjs';
import { HEAD, WELL, level } from '../../src/norrsken/plan.js';
const PI = Math.PI,
  Y = [0, 1, 2, 3, 4, 5].map(id => level(id).y),
  SLAB = 0.3,
  W = WELL,
  WEST = (W.x0 + W.gap[0]) / 2,
  EAST = (W.gap[1] + W.x1) / 2,
  WIDE = W.gap[0] - W.x0,
  ROOF = level(5).y,
  TOP = ROOF + level(5).high;

/** The way from the club to the roof: three steps beside the wall, a flight along it, a landing by the window and a flight across to the house on the roof. */
export const CLIMB = {
  n: [3, 9, 10],
  north: 18.4,
  from: 30.3,
  turn: 29.43,
  east: 29.5,
  far: 22.71,
  back: 23.3,
  south: 25,
  start: 29.1,
};

/** The two wings of a door that stands open on the landing, with the bar one pushes in a hurry. */
function doors(L, y) {
  const [a, b] = W.door,
    z = W.z0 + 0.05,
    S = L.solid,
    leaf = (x, yaw) =>
      S.at(x, y, z, yaw, q => {
        q.box(0, 0.01, -0.03, 1.17, 2.15, 0.03, 'paint', { color: '#a9aeae' });
        for (const s of [-1, 1]) {
          q.box(0.14, 0.95, s * 0.03, 1.02, 0.99, s * 0.1, 'gloss', { color: '#a8433a', lit: false });
          for (const k of [0.14, 1.0]) q.box(k - 0.03, 0.88, s * 0.03, k + 0.03, 1.08, s * 0.1, 'black', { lit: false });
        }
      });
  leaf(b - 0.04, PI / 2);
  leaf(a, PI);
}

/** Lamps in the ceiling of a landing: a flat round one, with its light. */
const lamp = (L, x, y, z, power = 2.2) => {
  L.solid.disc(x, y, z, 0.21, 0.05, 'white', { sides: 24 });
  L.solid.disc(x, y - 0.045, z, 0.18, 0.012, 'glow', { color: '#fff4e0', sides: 24 });
  L.lamps.push({ kind: 'area', x, y: y - 0.08, z, w: 0.3, d: 0.3, power, color: [1, 0.93, 0.82] });
};

/** The great staircase from the ground to the roof, with all that is seen of it from any storey. */
export function stairwell() {
  const L = new Level(8),
    S = L.solid,
    [g0, g1] = W.gap,
    H = HEAD.hole;
  L.airs = [1.4, 7, 13, 20];

  S.wall([W.x0, W.z1], [W.x0, W.z0], 0, ROOF - SLAB, 'paint', { color: '#eeefea' });
  S.wall([W.x1, W.z0], [W.x1, W.z1], 0, ROOF - SLAB, 'paint', { color: '#eeefea' });
  L.fence([W.x0, W.z0], [W.x0, W.z1], 0, TOP);
  L.fence([W.x1, W.z0], [W.x1, W.z1], 0, ROOF - 0.2);
  L.fence([W.x0, W.z1], [W.x1, W.z1], 0, ROOF);
  landing(L, { x0: W.x0, z0: W.z0, x1: W.x1, z1: W.z1 }, 0, { below: false, id: 0 });

  for (let i = 0; i < 5; i++) {
    const y = Y[i],
      up = Y[i + 1],
      dark = i === 0 || i === 4,
      end = W.x1 + (dark ? 0.1 : 0.19);
    L.wall([end, W.z0 - 0.05], [W.x0 - 0.1, W.z0 - 0.05], {
      y0: y,
      y1: up,
      finish: dark ? 'darkslats' : 'paint',
      color: dark ? '#6d4a31' : '#f1ece2',
      back: 'paint',
      backcolor: '#eeefea',
      holes: [{ from: end - W.door[1], to: end - W.door[0], y1: y + 2.2, trim: 'paint', trimcolor: '#8f857b' }],
    });
    frame(L, y);
    doors(L, y);
    S.box(W.x1 - 0.012, y, W.z0 + 0.02, W.x1, y + 3.4, W.z0 + 2.3, 'paint', { color: '#4b5152', skip: 'Xy' });
    L.sign(word(String(i), 88, '#4b5152'), W.x0 + 0.012, y + 1.72, W.z0 + 1.25, PI / 2 + PI, 1.5, 1.7, { fine: 90, color: '#ffffff' });
    if (i) landing(L, { x0: W.x0, z0: W.z0, x1: W.x1, z1: W.edge }, y, { edges: 's', id: i });
    lamp(L, 30, (i === 4 ? ROOF : up) - SLAB, 18.3);
    if (i === 4) continue;
    const m = (y + up) / 2,
      n = Math.round((up - y) / 0.345);
    landing(L, { x0: W.x0, z0: W.mid, x1: W.x1, z1: W.z1 }, m, { edges: 'n', id: i });
    flight(L, { a: [WEST, W.edge], b: [WEST, W.mid], w: WIDE, y0: y, y1: m, n, cheeks: 'r', id: i });
    flight(L, { a: [EAST, W.mid], b: [EAST, W.edge], w: WIDE, y0: m, y1: up, n, cheeks: 'r', id: i + 1 });
    guard(L, [g0, y, W.edge], [g0, m, W.mid], { from: i ? Infinity : 0 });
    guard(L, [g1, m, W.mid], [g1, up, W.edge], { from: i ? Infinity : m - 0.3 });
    guard(L, [g0, m, W.mid], [g1, m, W.mid], { ends: '' });
    if (i < 3) guard(L, [g0, up, W.edge], [g1, up, W.edge], { ends: '' });
    handrail(L, [W.x0, y, W.edge], [W.x0, m, W.mid], [1, 0]);
    handrail(L, [W.x1, m, W.mid], [W.x1, up, W.edge], [-1, 0]);
    lamp(L, 30, i === 3 ? ROOF - SLAB : (up + Y[i + 2]) / 2 - SLAB, i === 3 ? 26.2 : 25.4, 2.6);
  }
  S.wall([g0, W.mid], [W.x1, W.mid], 0, Y[1] / 2 - SLAB, 'white', { color: '#e8e8e2' });
  S.wall([W.x1, W.mid - 0.02], [g0, W.mid - 0.02], 0, Y[1] / 2 - SLAB, 'paint', { color: '#eeefea' });
  L.fence([g0, W.mid - 0.05], [W.x1, W.mid - 0.05], 0, 1.7);

  climb(L);
  windows(L);

  const rest = [
    { x0: W.x0, z0: W.z0, x1: H.x1, z1: H.z0 },
    { x0: H.x1, z0: W.z0, x1: HEAD.east - 0.1, z1: HEAD.south },
  ];
  landing(L, rest[0], ROOF, { edges: 's', id: 5 });
  landing(L, rest[1], ROOF, { edges: 'w', id: 5, below: false });
  S.slab(oblong(W.x0, H.z1, W.x1, W.z1), ROOF - SLAB, 'white', { up: false });
  S.wall([H.x1, H.z1], [H.x0, H.z1], ROOF - SLAB, ROOF, 'white', { lit: false });
  const e = HEAD.east - 0.1;
  S.wall([W.x0, HEAD.south], [W.x0, W.z0], ROOF - SLAB, TOP, 'paint', { color: '#eeefea' });
  S.wall([e, HEAD.south], [W.x0, HEAD.south], ROOF - SLAB, TOP, 'paint', { color: '#eeefea' });
  L.fence([W.x0, HEAD.south], [e, HEAD.south], ROOF - 0.2, TOP);
  L.wall([e, W.z0 - 0.05], [W.x0 - 0.1, W.z0 - 0.05], {
    y0: ROOF,
    y1: TOP,
    finish: 'paint',
    color: '#eeefea',
    back: 'paint',
    backcolor: '#f1ece2',
    holes: [{ from: e - W.door[1], to: e - W.door[0], y1: ROOF + 2.2, trim: 'paint', trimcolor: '#8f857b' }],
  });
  frame(L, ROOF);
  S.slab(oblong(W.x0, W.z0, e, HEAD.south), TOP, 'white', { up: false });
  lamp(L, 30, TOP, 18.4, 2.6);
  lamp(L, 31, TOP, 23.4, 3);
  guard(L, [H.x0, ROOF, H.z0], [H.x1, ROOF, H.z0], { ends: 'b' });
  guard(L, [H.x1, ROOF, H.z0], [H.x1, ROOF, CLIMB.back], { ends: '' });
  L.sign(word('Roof', 74, '#4b5152'), W.x0 + 0.012, ROOF + 1.5, W.z0 + 2, PI / 2 + PI, 2.2, 0.9, { fine: 110, color: '#ffffff' });
  return L;
}

/** The frame round the double door on the side of the lifts, and the sign of the way out over it. */
function frame(L, y) {
  const [a, b] = W.door,
    z = W.z0 - 0.1,
    o = { color: '#8f857b', lit: false };
  L.solid.box(a - 0.16, y, z - 0.03, a, y + 2.36, z, 'paint', o);
  L.solid.box(b, y, z - 0.03, b + 0.14, y + 2.36, z, 'paint', o);
  L.solid.box(a, y + 2.2, z - 0.03, b, y + 2.36, z, 'paint', o);
  L.sign(
    "<rect width='100%' height='100%' fill='#16703f'/><text x='50%' y='42%' text-anchor='middle' font-size='27' font-weight='700' fill='#f4fff6' font-family='Helvetica Neue, Arial, sans-serif'>SALIDA DE</text><text x='50%' y='80%' text-anchor='middle' font-size='27' font-weight='700' fill='#f4fff6' font-family='Helvetica Neue, Arial, sans-serif'>EMERGENCIA</text>",
    (a + b) / 2,
    y + 2.52,
    z - 0.006,
    PI,
    0.34,
    0.17,
    { fine: 420 }
  );
}

function climb(L) {
  const C = CLIMB,
    y = Y[4],
    up = (ROOF - y) / 22,
    y1 = y + 3 * up,
    y2 = y + 12 * up,
    x = (W.x0 + C.east) / 2,
    z = (C.north + W.edge) / 2,
    zz = (C.back + C.south) / 2,
    pale = { tread: '#6a6d6b', riser: '#54585a' };
  flight(L, { a: [C.from, z], b: [C.turn, z], w: W.edge - C.north, y0: y, y1, n: 3, cheeks: 'lr', id: 4, under: 0.18, ...pale });
  L.solid.wall([C.turn, C.north], [W.x0, C.north], y, y1, 'white', { lit: true });
  landing(L, { x0: W.x0, z0: C.north, x1: C.turn, z1: W.edge }, y1, { thick: 0.2, edges: 's', id: 4 });
  flight(L, { a: [x, W.edge], b: [x, C.far], w: C.east - W.x0, y0: y1, y1: y2, n: 9, cheeks: 'r', id: 4, ...pale });
  landing(L, { x0: W.x0, z0: C.far, x1: C.east, z1: C.back }, y2, { thick: 0.22, edges: 'e', id: 4 });
  landing(L, { x0: W.x0, z0: C.back, x1: C.start, z1: C.south }, y2, { thick: 0.22, edges: 's', id: 4 });
  flight(L, { a: [C.start, zz], b: [HEAD.hole.x1, zz], w: C.south - C.back, y0: y2, y1: ROOF, n: 10, cheeks: 'lr', id: 5, ...pale });
  const end = HEAD.hole.x1,
    rise = v => y2 + ((ROOF - y2) * (v - C.start)) / (end - C.start);
  guard(L, [W.x0, y1, C.north + 0.03], [C.turn, y1, C.north + 0.03], { ends: 'b' });
  guard(L, [C.turn, y1, C.north + 0.03], [C.from, y, C.north + 0.03], { ends: 'b' });
  guard(L, [C.from, y, W.edge], [C.east, y1, W.edge], { ends: 'a' });
  guard(L, [C.from, y, W.edge], [g1(), y, W.edge], { ends: '' });
  guard(L, [C.east, y1, W.edge], [C.east, y2, C.far], {});
  guard(L, [C.east, y2, C.far], [C.east, y2, C.back], { ends: '' });
  guard(L, [C.east, rise(C.east), C.back], [end, ROOF, C.back], {});
  guard(L, [W.x0, y2, C.south], [C.start, y2, C.south], { ends: 'b' });
  guard(L, [C.start, y2, C.south], [end, ROOF, C.south], { ends: '' });
  handrail(L, [W.x0, y1, W.edge], [W.x0, y2, C.far], [1, 0]);
}
const g1 = () => W.gap[1];

/** The window towards the city, one tall sheet a storey between bands of white wall. */
function windows(L) {
  const S = L.solid,
    G = L.glass,
    glass = [
      [Y[1] - 0.65, Y[1] + 2.4],
      [Y[2] - 0.65, Y[2] + 2.4],
      [Y[3] - 0.65, Y[3] + 2.4],
      [Y[4] + 0.75, ROOF - SLAB - 0.15],
    ];
  let y = 0;
  for (const [a, b] of [...glass, [ROOF - SLAB, ROOF - SLAB]]) {
    if (a - y > 0.05) S.wall([W.x1, W.z1], [W.x0, W.z1], y, a, 'paint', { color: '#eeefea' });
    y = b;
  }
  for (const [a, b] of glass) {
    G.quad([W.x1, a, W.z1], [W.x0, a, W.z1], [W.x0, b, W.z1], [W.x1, b, W.z1], 'gloss', { color: '#dff3ee' });
    const mid = (W.x0 + W.x1) / 2;
    for (const x of [W.x0 + 0.03, mid, W.x1 - 0.03]) S.box(x - 0.03, a, W.z1 - 0.07, x + 0.03, b, W.z1, 'dark', { color: '#9aa3a2', lit: false });
    for (const h of [a, b - 0.05]) S.box(W.x0, h, W.z1 - 0.09, W.x1, h + 0.05, W.z1, 'dark', { color: '#9aa3a2', lit: false });
  }
}
