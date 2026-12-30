import { Level } from './level.mjs';
import { circle, hash, oblong, within } from './kit.mjs';
import { hollow, openStairs } from './orbit.mjs';
import { curtain, tiers } from './townhall.mjs';
import { BRIDGE, COLUMNS, DEEP, ESCAPE, FIRMS, FLOORS, LIFTS, OPENING, STAIRS, TIERS, TIP, endAt, level } from '../../src/norrsken/plan.js';
const PI = Math.PI,
  OAK = '#c39a6b',
  WEST = 23.5,
  END = [endAt(DEEP), DEEP];
export const FONT = "font-family='Archivo, Helvetica Neue, Arial, sans-serif'";
export const word = (t, size = 60, fill = '#f4ead8', o = '') =>
  `<text x='50%' y='54%' text-anchor='middle' dominant-baseline='middle' font-size='${size}' font-weight='600' fill='${fill}' ${FONT} ${o}>${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
/** The outline of a round-ended room: straight on three sides, a bow towards the city. */
export const bow = (b, k = 0, n = 26) => [
  [b.x0 - k, b.z0 - k],
  ...circle((b.x0 + b.x1) / 2, b.z1, (b.x1 - b.x0) / 2 + k, n, PI, 0, b.end - b.z1 + k),
  [b.x1 + k, b.z0 - k],
];
/** The great staircase as a hole in the floors it passes. */
export const SHAFT = oblong(STAIRS.x0, STAIRS.z0 + 0.1, STAIRS.x1, STAIRS.z1 - 0.01);
/** The planks before the lifts. */
export const LOBBY = oblong(STAIRS.x0, LIFTS[0].door, 36.35, STAIRS.z0 + 0.09);

/** Floor, ceiling and skin; holes: what is open in the floor, open: what is open in the ceiling. */
export function shell(L, { holes = [], open = [], wood = [] }) {
  const S = L.solid,
    out = [[WEST, 0], [TIP, 0], END, [WEST, DEEP]],
    B = BRIDGE;
  const planks = [...wood.map(r => r.map(([x, z]) => [x, Math.max(z, 0.01)])), LOBBY];
  S.slab(out, L.y, 'carpet', { holes: [...holes, ...planks, SHAFT] });
  for (const w of planks) S.slab(w, L.y, 'oakfloor', { color: '#a47c55' });
  S.slab(out, L.top, 'ceiling', { up: false, holes: [...open, SHAFT] });
  L.facade([WEST, 0], [TIP, 0]);
  if (L.id !== 3) L.facade([TIP, 0], END);
  L.facade(END, [STAIRS.x1, DEEP]);
  L.facade([STAIRS.x0, DEEP], [WEST, DEEP]);
  L.facade([WEST, DEEP], [WEST, B.z1], { shut: i => i > 6 });
  L.facade([WEST, B.z0], [WEST, 0], { shut: () => false });
  L.tread(WEST, 0, TIP, DEEP);
  L.hole(SHAFT);
  for (const h of holes) L.hole(h);
  L.tread(17.9, B.z0, WEST, B.z1);
  for (const c of COLUMNS) {
    const dark = (L.id === 3 || hash(c.x * 10, c.z) > 0.7) && !(L.id === 3 && Math.abs(c.x - TIERS.x) < 5 && c.z < 10);
    S.at(c.x, 0, c.z, 0, q =>
      q.lathe(
        [
          [c.r, L.y],
          [c.r, L.top],
        ],
        dark ? 'dark' : 'white',
        { sides: 24 }
      )
    );
    L.pillar(c.x, c.z, c.r);
  }

  for (const x of [33.1, 41.6, 67.2, 75.7, 84.1]) {
    const z1 = Math.min(DEEP, (TIP - x) / 0.729 - 0.3);
    S.box(x - 0.26, L.top - 0.3, 0.05, x + 0.26, L.top, z1, 'ceiling', { skip: 'Y' });
  }
  const gap = { 1: FLOORS[2].void, 3: FLOORS[3].hall }[L.id];
  for (const [z, r] of [
    [12.3, 0.16],
    [15.4, 0.05],
    [15.6, 0.05],
    [3.9, 0.05],
    [21.6, 0.05],
  ]) {
    const from = z > LIFTS[0].door && z < STAIRS.z0 ? LOBBY[1][0] + 0.15 : 27,
      to = endAt(z) - 1,
      y = L.top - 0.42 + r;
    for (const [p, q] of gap && z < gap.end + 0.3 ? [[from, gap.x0 - 0.05], [gap.x1 + 0.05, to]] : [[from, to]]) S.rod([p, y, z], [q, y, z], r, 'ceiling', { sides: r > 0.1 ? 14 : 7 });
  }
}

/** The bridge of a storey between the two courts, with its bar; on the first floor only a glass rail closes it towards them. */
export function bridge(L) {
  const B = BRIDGE,
    low = L.id === 1,
    S = L.solid;
  S.slab(oblong(4.6, B.z0, WEST, B.z1), L.y, 'carpet');
  S.slab(oblong(4.6, B.z0, WEST, B.z1), L.top, 'ceiling', { up: false });
  L.wall([18, B.z1], [18, B.z0], { finish: 'slats' });
  for (const [z, a, b] of [
    [B.z0, 18.05, WEST],
    [B.z1, WEST, 18.05],
  ])
    low ? rail(L, [a, z], [b, z]) : L.facade([a, z], [b, z], { shut: () => false });
  S.box(19.4, L.y + 1.02, B.z0 + 0.12, 22.6, L.y + 1.07, B.z0 + 0.58, 'wood', { color: OAK });
  for (const x of [19.5, 22.5]) S.box(x - 0.03, L.y, B.z0 + 0.15, x + 0.03, L.y + 1.02, B.z0 + 0.55, 'black');
  L.block(21, B.z0 + 0.35, 1.6, 0.24, L.y, L.y + 1.07);
  for (let i = 0; i < 4; i++) L.put('stool', 20.1 + i * 0.62, B.z0 + 0.92, 0);
  for (let i = 0; i < 3; i++) L.downlight(19 + i * 1.9, 13.5, 0.8, 0.12);
}
/** A glass rail with a handrail of oak. */
export function rail(L, a, b, y = L.y, o = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.max(1, Math.round(l / 1.5)),
    ux = (b[0] - a[0]) / l,
    uz = (b[1] - a[1]) / l,
    h = o.h || 1.05;
  L.glass.quad([a[0], y + 0.04, a[1]], [b[0], y + 0.04, b[1]], [b[0], y + h - 0.06, b[1]], [a[0], y + h - 0.06, a[1]], 'gloss', { color: '#e8f4ee' });
  for (let i = 0; i <= n; i++)
    L.solid.rod([a[0] + (ux * l * i) / n, y, a[1] + (uz * l * i) / n], [a[0] + (ux * l * i) / n, y + h, a[1] + (uz * l * i) / n], 0.016, 'white', { color: '#e6e4de' });
  L.solid.rod([a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.032, o.finish || 'wood', { color: o.color || '#a8723f', sides: 10 });
  return L.fence(a, b, y, y + h + 0.1);
}

/** Three lifts opposite the staircase, in a dark timber front or in a white wall, and where one is. */
export function lobby(L, name = String(L.id), dark = true) {
  const S = L.solid,
    x0 = 27.8,
    x1 = 36.35,
    z = LIFTS[0].door,
    holes = LIFTS.map(l => ({ from: l.x - 0.58 - x0, to: l.x + 0.58 - x0, y1: L.y + 2.2, trim: 'steel' }));
  L.wall([x1, z], [x0, z], {
    holes: holes.map(h => ({ ...h, from: x1 - x0 - h.to, to: x1 - x0 - h.from })),
    finish: 'paint',
    back: dark ? 'darkslats' : 'paint',
    backcolor: dark ? undefined : '#f1ece2',
    thick: 0.16,
    solid: false,
  });
  L.wall([x0, z], [x0, 8.5], { back: 'paint' });
  L.wall([x1, 8.5], [x1, z], { back: 'paint' });
  let at = x0;
  for (const h of holes) {
    L.fence([at, z], [x0 + h.from, z]);
    L.fence([x0 + h.from, z], [x0 + h.to, z], L.y, L.top, { lift: LIFTS[holes.indexOf(h)].id });
    at = x0 + h.to;
  }
  L.fence([at, z], [x1, z]);
  for (const l of LIFTS) {
    const a = l.x - l.w / 2,
      b = l.x + l.w / 2,
      c = l.z - l.d / 2,
      y1 = L.y + 2.7;
    S.wall([a, z - 0.09], [a, c], L.y, y1, 'dark', { lit: false });
    S.wall([a, c], [b, c], L.y, y1, 'dark', { lit: false });
    S.wall([b, c], [b, z - 0.09], L.y, y1, 'dark', { lit: false });
    S.slab(
      [
        [a, c],
        [b, c],
        [b, z - 0.09],
        [a, z - 0.09],
      ],
      y1,
      'dark',
      { up: false, lit: false }
    );
    S.box(l.x + 0.74, L.y + 1.02, z + 0.08, l.x + 0.86, L.y + 1.24, z + 0.1, 'steel', { lit: false });
    S.box(l.x - 0.16, L.y + 2.32, z + 0.08, l.x + 0.16, L.y + 2.46, z + 0.1, 'gloss', { lit: false });
    L.sign(word(name, 70, '#8fd0ff'), l.x, L.y + 2.39, z + 0.103, 0, 0.3, 0.13, { glow: true, fine: 400 });
  }
  return L;
}
/** What a work floor has before its lifts: a lower ceiling, a glass front to the lounge on one side, a wide opening to the desks on the other. */
function hallway(L) {
  const S = L.solid,
    x1 = LOBBY[1][0],
    z0 = LIFTS[0].door,
    z1 = STAIRS.z0,
    y = L.top - 0.3;
  lobby(L, String(L.id), false);
  L.wall([x1, 8.55], [STAIRS.x0, 8.55], { finish: 'paint', color: '#f1ece2', back: 'dark' });
  S.slab(LOBBY, y, 'white', { up: false });
  S.box(x1 - 0.15, L.y + 2.72, z0, x1 + 0.15, L.top, z1, 'paint', { color: '#f1ece2' });
  S.wall([STAIRS.x0, z1], [STAIRS.x0, z0], y, L.top, 'white', { lit: false });
  L.screen([STAIRS.x0, z1], [STAIRS.x0, z0], { y1: y, holes: [{ from: 1.2, to: 3, y1: L.y + 2.4 }], color: '#d9d6cf' });
  for (let i = 0; i < 4; i++) L.downlight(29 + i * 2.05, (z0 + z1) / 2, 1, 0.09, y - 0.02);
}

/** The black boards on a column that show the way, one under the other; lines: [arrow, text]. from: the side one reads them from, -1 for whoever walks away from the lifts. */
function boards(L, x, z, lines, from = -1) {
  const n = lines.length,
    w = 1.25,
    h = 0.145,
    X = x + from * 0.33,
    y = L.y + 2.95 - (n * h) / 2,
    row = 100 / n,
    size = row * 0.5;
  L.solid.box(X - 0.012, y - (n * h) / 2 + 0.01, z - w / 2 + 0.01, X + 0.012, y + (n * h) / 2 - 0.01, z + w / 2 - 0.01, 'black', { color: '#17191b', lit: false });
  L.sign(
    lines
      .map(
        ([arrow, text], i) =>
          `<rect x='0' y='${i * row + 0.6}' width='100%' height='${row - 1.2}' fill='#1b1d1f'/><text x='${row * 0.35}' y='${(i + 0.68) * row}' font-size='${size}' fill='#eef0ee' ${FONT}>${arrow}</text><text x='${row * 1.05}' y='${(i + 0.68) * row}' font-size='${size}' fill='#eef0ee' ${FONT}>${text}</text>`
      )
      .join(''),
    X + from * 0.014,
    y,
    z,
    from < 0 ? PI / 2 : -PI / 2,
    w,
    n * h,
    { fine: 230 }
  );
}
const LEFT = '\u2039',
  RIGHT = '\u203a',
  AHEAD = '\u2191';
const WAYS = {
  1: [
    [41.6, 17.75, [[LEFT, 'Meeting Rooms 1. 01-04'], [AHEAD, 'Orbit'], [RIGHT, 'Earthshot']]],
    [58.7, 17.75, [[AHEAD, 'Call Rooms 1. 05-08'], [AHEAD, 'Printing Area'], [RIGHT, 'WC']]],
  ],
  2: [
    [41.6, 17.75, [[LEFT, 'Meeting Rooms 2. 01-03'], [AHEAD, 'Meeting Rooms 2. 05-07'], [AHEAD, 'Studio'], [AHEAD, 'Balcony'], [AHEAD, 'WC']]],
    [58.7, 17.75, [[LEFT, 'Remotely'], [LEFT, 'Alinia AI'], [RIGHT, 'Cooltra'], [AHEAD, 'Meeting Rooms 2. 05-07'], [RIGHT, 'WC']]],
  ],
  3: [
    [41.6, 17.75, [[LEFT, 'Meeting Rooms 3. 01-03'], [AHEAD, 'Town Hall'], [AHEAD, 'Kitchenette']]],
    [58.7, 17.75, [[AHEAD, 'Meeting Rooms 3. 05-10'], [RIGHT, 'Bluestar Library'], [AHEAD, 'Printing Area'], [AHEAD, 'Balcony'], [RIGHT, 'WC']]],
  ],
};

/** Where a lamp under the ceiling may hang: the open floor. */
function lights(L, F, shut) {
  const boxes = [...F.rooms, ...F.cores, ...F.boxes, ...F.booths, STAIRS, { x0: 27.8, x1: 36.6, z0: 8.4, z1: 16.3 }, { x0: 0, x1: 23.4, z0: 0, z1: 30 }];
  for (let x = 24.8; x < 100; x += 2.35)
    for (let z = 1.5; z < 27; z += 2.35)
      if (
        x < endAt(z) - 1 &&
        !boxes.some(b => x > b.x0 - 0.25 && x < b.x1 + 0.25 && z > b.z0 - 0.25 && z < b.z1 + 0.25) &&
        ![F.wash.ring, ESCAPE, ...shut].some(r => within(r, x, z))
      ) {
        if (z > 12.5 && z < 16.5 && x > 36.6) {
          L.pool(x, z);
          if (z < 14) L.put('floorbox', x + 1.1, z + 0.5 + 1.4 * hash(x * 3, 1));
          continue;
        }
        L.put('spot', x, z, 0, { h: L.high - 0.02 });
        L.lamps.push({ kind: 'spot', x, y: L.top - 0.24, z, r: 0.03, power: 1.35, color: [1, 0.91, 0.78] });
      }
}

const cushions = (L, r) => {
  const x = (r.x0 + r.x1) / 2,
    z = (r.z0 + r.z1) / 2;
  L.solid.slab(circle(x, z, 1.05, 30), L.y + 0.012, 'rug', { color: '#b8a58a' });
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + 0.6;
    L.solid.disc(x + Math.sin(a) * 0.62, L.y + 0.13, z + Math.cos(a) * 0.62, 0.27, 0.12, 'fabric', { color: ['#8a4b34', '#c2a679', '#5f6b52', '#a7937b'][i] });
  }
  L.put('snake', r.x1 - 0.35, r.z1 - 0.4);
  L.solid.ball(x, L.y + 0.3, r.z0 + 0.4, 0.16, 'glow', { color: '#ffcf8e' });
  L.lamps.push({ kind: 'ball', x, y: L.y + 0.3, z: r.z0 + 0.4, r: 0.16, power: 1.1, color: [1, 0.7, 0.4] });
};
/** Shelves of oak against a wall from a to b (seen from the right hand). */
export function shelves(L, a, b, y0, y1, o = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    yaw = Math.atan2(b[1] - a[1], b[0] - a[0]),
    n = Math.max(1, Math.round(l / 0.95)),
    rows = Math.max(2, Math.round((y1 - y0) / 0.4)),
    D = 0.32;
  L.solid.at(a[0], 0, a[1], yaw, q => {
    q.box(0, y0, 0, l, y1, 0.02, 'wood', { color: OAK });
    for (let i = 0; i <= n; i++) q.box((l * i) / n - 0.015, y0, 0.02, (l * i) / n + 0.015, y1, D, 'wood', { color: OAK, lit: false });
    for (let j = 0; j <= rows; j++) q.box(0, y0 + ((y1 - y0) * j) / rows - 0.015, 0.02, l, y0 + ((y1 - y0) * j) / rows + 0.015, D, 'wood', { color: OAK, lit: false });
    for (let i = 0; i < n; i++)
      for (let j = 0; j < rows; j++) {
        const k = hash(i * 7 + (o.seed || 0), j),
          x = (l * i) / n + 0.04,
          y = y0 + ((y1 - y0) * j) / rows + 0.015,
          w = l / n - 0.08;
        if (k < 0.62) q.box(x, y, 0.1, x + w * (0.45 + k * 0.85), y + 0.25, 0.27, 'books', { lit: false });
        else if (k < 0.78)
          q.at(x + w * 0.5, y, 0.18, 0, v =>
            v.lathe(
              [
                [0.05, 0],
                [0.085, 0.08],
                [0.04, 0.2],
                [0.045, 0.24],
              ],
              'ceramic',
              { color: ['#e8e0d0', '#a75a3c', '#46515a'][i % 3], sides: 14 }
            )
          );
      }
  });
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return L.fences(
    [
      [0, 0],
      [l, 0],
      [l, D],
      [0, D],
    ].map(([p, r]) => [a[0] + p * c - r * s, a[1] + p * s + r * c]),
    y0,
    y1
  );
}

/** The staircase of the south end, closed, and the washrooms beside it. */
function washrooms(L, F) {
  L.core({ x0: ESCAPE[0][0] + 0.05, z0: ESCAPE[0][1] + 0.4, x1: ESCAPE[3][0], z1: ESCAPE[4][1] }, 'paint');
  const W = F.wash.ring,
    D = F.wash.door;
  W.forEach((p, i) => {
    const q = W[(i + 1) % W.length];
    if (Math.abs(q[1] - DEEP) < 0.4 && Math.abs(p[1] - DEEP) < 0.4) return;
    if (p[0] > endAt(p[1]) - 0.9 && q[0] > endAt(q[1]) - 0.9) return;
    L.wall(p, q, { finish: 'stonetile', back: 'paint' });
  });
  L.solid.box(D[0][0] - 0.1, L.y, D[0][1], D[0][0] - 0.05, L.y + 2.1, D[1][1], 'wood', { color: OAK, lit: false });
  L.sign(`<rect width='100%' height='100%' fill='#1d2022'/>${word('WC', 62, '#f4f3ee')}`, D[0][0] - 0.07, L.y + 1.6, D[1][1] + 0.35, PI / 2, 0.3, 0.16);
}
/** The south end of a floor whose own plan nobody has shown us: built like the third. */
export function south(L) {
  const F = FLOORS[3];
  for (const c of F.cores) if (c.x0 > 70) L.core(c, 'paint', { color: '#e6dccb' });
  washrooms(L, F);
}

/** Everything of one work floor that the plan lists. */
function fit(L, F) {
  for (const c of F.cores) L.core(c);
  for (const d of F.desks) L.desks(d);
  for (const b of F.booths) L.booth(b);
  for (const b of F.boxes) b.kind === 'core' ? L.core(b, 'slats') : L.row(b);
  for (const r of F.rooms) {
    const skip = [r.z0 < 0.15 && 'n', r.z1 > DEEP - 0.4 && 's', r.x0 < WEST + 0.5 && 'w'].filter(Boolean),
      kind = r.kind;
    L.room(r, { skip, finish: kind === 'library' ? 'paint' : kind === 'haven' ? 'cement' : 'paint', color: kind === 'haven' ? '#a89176' : undefined });
    if (kind === 'meet') L.meeting(r);
    if (kind === 'haven') cushions(L, r);
    const w = r.x1 - r.x0,
      d = r.z1 - r.z0;
    if (/office|library|forum/.test(kind)) {
      const nx = Math.max(1, Math.round(w / 2.6)),
        nz = Math.max(1, Math.round(d / 2.6));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) L.downlight(r.x0 + ((i + 0.5) * w) / nx, r.z0 + ((j + 0.5) * d) / nz, 1.1, 0.2);
    }
    const s = r.door[0],
      k = r.door[1],
      at = { n: [r.x0 + k * w, r.z0 - 0.07, 0], s: [r.x0 + k * w, r.z1 + 0.07, PI], w: [r.x0 - 0.07, r.z0 + k * d, PI / 2], e: [r.x1 + 0.07, r.z0 + k * d, -PI / 2] }[s],
      off = k > 0.5 ? -0.95 : 0.95,
      firm = FIRMS.find(q => q.level === L.id && q.room === r.name),
      text = firm?.name || r.name,
      large = firm || r.largeSign;
    if (r.table !== 'duo')
      L.sign(
        `<rect width='100%' height='100%' fill='#1d2022'/>${word(text, text.length > 12 ? 40 : 52, '#f4f3ee')}`,
        at[0] + (s === 'n' || s === 's' ? off : 0),
        L.y + 1.62,
        at[1] + (s === 'e' || s === 'w' ? off : 0),
        at[2] + PI,
        large ? 1.1 : 0.62,
        large ? 0.28 : 0.16,
        { fine: 300 }
      );
  }
  for (const s of F.spots) {
    if (s.kind === 'round') {
      L.put('oaktable', s.x, s.z);
      L.around(s.seats > 4 ? 'armchair' : 'hallchair', s.x, s.z, s.seats > 4 ? 1.15 : 0.85, s.seats, 0.4);
    } else if (s.kind === 'long') {
      L.put('oaklong', s.x, s.z);
      for (let i = 0; i < 5; i++) for (const k of [-1, 1]) L.put('salmonchair', s.x + (i - 2) * 0.48, s.z + k * 0.74, k > 0 ? 0 : PI);
    } else if (s.kind === 'low') {
      L.put('lowround', s.x, s.z);
    } else L.put(s.kind, s.x, s.z, s.yaw + PI);
  }
  for (const w of WAYS[L.id]) boards(L, ...w);
  washrooms(L, F);
  const green = [
      [42.4, 17.1, 'dracaena'],
      [48.2, 1.2, 'ficus'],
      [46.6, 16.4, 'dracaena'],
      [47.4, 24.6, 'philo'],
      [60.6, 16.9, 'ficus'],
      [60.4, 7.6, 'dracaena'],
      [66.6, 15.7, 'ficus'],
      [67.9, 1.1, 'philo'],
      [76.6, 1.2, 'dracaena'],
      [84.9, 1.1, 'ficus'],
      [93.2, 2.3, 'ficus'],
      [73.2, 15.9, 'dracaena'],
      [80.3, 13.2, 'philo'],
      [24.2, 11.2, 'ficus'],
    ],
    solid = [...F.rooms, ...F.booths, ...F.boxes, ...F.cores];
  for (const [x, z, k] of green) if (!solid.some(b => x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3)) L.put(k, x, z, x);
}
/** A counter with cupboards of oak and a coffee machine; its back to the right hand of whoever walks from a to b. */
export function kitchen(L, a, b, o = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    yaw = Math.atan2(b[1] - a[1], b[0] - a[0]),
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    P = (x, z) => [a[0] + x * c - z * s, a[1] + x * s + z * c],
    n = Math.max(1, Math.round(l / 0.6));
  L.solid.at(a[0], L.y, a[1], yaw, q => {
    q.box(0, 0.08, 0, l, 0.88, 0.6, 'wood', { color: '#b97f4c' });
    q.box(0, 0, 0.05, l, 0.08, 0.55, 'black');
    q.box(-0.01, 0.88, 0, l + 0.01, 0.92, 0.63, 'marble', { color: '#cfc7b8' });
    for (let i = 1; i < n; i++) q.box((l * i) / n - 0.004, 0.1, 0.6, (l * i) / n + 0.004, 0.86, 0.603, 'black', { lit: false });
    q.quad([0, 0.92, 0.01], [l, 0.92, 0.01], [l, 1.45, 0.01], [0, 1.45, 0.01], 'terracotta', { color: '#b98a6c' });
    if (o.shelf !== false) {
      q.box(0, 1.5, 0, l, 1.53, 0.3, 'wood', { color: OAK });
      q.box(0, 1.92, 0, l, 1.95, 0.3, 'wood', { color: OAK });
      q.box(0.02, 1.47, 0.24, l - 0.02, 1.495, 0.27, 'glow', { color: '#ffdca6', lit: false });
    }
  });
  if (o.shelf !== false) {
    for (let i = 0; i < l / 0.5 - 1; i++) {
      const [x, z] = P(0.4 + i * 0.5, 0.15);
      L.put('cups', x, z, yaw, { h: i % 2 ? 1.53 : 1.95, scale: 0.7 });
    }
    const m = P(l / 2, 0.25);
    L.lamps.push({ kind: 'area', x: m[0], y: L.y + 1.45, z: m[1], w: Math.abs(c) * l * 0.8 + 0.1, d: Math.abs(s) * l * 0.8 + 0.1, power: 1.6, color: [1, 0.8, 0.54] });
  }
  const e = P(l * 0.3, 0.32),
    g = P(l * 0.3 + 0.75, 0.32);
  L.put('espresso', e[0], e[1], yaw + PI, { h: 0.92, scale: 0.8 });
  L.put('grinder', g[0], g[1], yaw + PI, { h: 0.92 });
  const m = P(l / 2, 0.3);
  return L.block(m[0], m[1], l / 2, 0.33, L.y, L.y + 0.95, yaw);
}

export function first() {
  const L = new Level(1),
    F = FLOORS[1],
    O = F.orbit,
    up = FLOORS[2].void,
    ring = bow(O);
  shell(L, { wood: [ring], open: [hollow()] });
  hallway(L);
  fit(L, F);
  lights(L, F, [bow(up)]);

  const k = O.kitchen,
    s = O.store,
    c = O.collect;
  for (const b of [s, c]) {
    L.solid.box(b.x0, L.y, b.z0, b.x1, L.y + 2.25, b.z1, 'slats', { color: '#c08d5c' });
    L.fences(oblong(b.x0, b.z0, b.x1, b.z1), L.y, L.y + 2.25);
  }
  L.sign(word('Collection point', 46, '#f6ead4'), c.x1 + 0.012, L.y + 1.7, (c.z0 + c.z1) / 2, -PI / 2, 1.5, 0.3, { glow: true });
  L.wall([k.x1, k.z1], [k.x1, k.z0], { finish: 'slats', color: '#c08d5c' });
  L.wall([k.x0, k.z0], [k.x1, k.z0], { finish: 'slats', color: '#c08d5c' });
  L.wall([k.x1, k.z1], [k.x0, k.z1], { finish: 'slats', back: 'slats', color: '#c08d5c' });
  kitchen(L, [k.x1 - 0.08, k.z0 + 0.2], [k.x1 - 0.08, k.z1 - 0.2]);
  for (const [i, t] of O.tables.entries()) {
    L.put('oaktable', t.x, t.z);
    L.around(['loopchair', 'salmonchair', 'bluechair'][i % 3], t.x, t.z, 0.84, 4, 0.7);
    if (t.z > 4) {
      L.put('dome', t.x, t.z, 0, { h: 2.35 });
      L.lamps.push({ kind: 'spot', x: t.x, y: L.y + 2.36, z: t.z, r: 0.07, power: 1.8, color: [1, 0.8, 0.55] });
    }
  }
  L.put('oaklong', O.long.x, O.long.z, PI / 2, { scale: [1.32, 1, 1] });
  for (let i = 0; i < 4; i++)
    for (const e of [-1, 1]) L.put(i % 2 ? 'salmonchair' : 'loopchair', O.long.x + e * 0.74, O.long.z + (i - 1.5) * 0.72, e > 0 ? -PI / 2 : PI / 2);
  for (const e of [-1, 1]) {
    L.put('dome', O.long.x, O.long.z + e * 0.9, 0, { h: 2.35 });
    L.lamps.push({ kind: 'spot', x: O.long.x, y: L.y + 2.36, z: O.long.z + e * 0.9, r: 0.07, power: 1.8, color: [1, 0.8, 0.55] });
  }
  L.solid.box(O.bar.x0, L.y + 1.02, 0.16, O.bar.x1, L.y + 1.07, 0.62, 'wood', { color: OAK });
  L.block((O.bar.x0 + O.bar.x1) / 2, 0.4, (O.bar.x1 - O.bar.x0) / 2, 0.24, L.y, L.y + 1.07);
  for (let i = 0; i < 8; i++) L.put('stool', O.bar.x0 + 0.45 + i * 0.74, 0.98, 0);
  openStairs(L);
  const m = (O.x0 + O.x1) / 2;
  L.put('greensofa', m, 13.35, 0);
  L.put('lady', m - 1.9, 13.7, PI / 2 + 0.3);
  L.put('lady', m + 1.9, 13.7, -PI / 2 - 0.3);
  L.put('ficus', m - 3.1, 13);
  L.put('ficus', m + 3.1, 13);
  L.put('sideboard', O.x0 + 0.4, 10.6, PI / 2);
  L.put('tablelamp', O.x0 + 0.4, 10.2, 0, { h: 0.78 });
  for (const x of [O.x0 + 0.4, O.x1 - 0.4]) for (let i = 0; i < 2; i++) L.put('trough', x, 7.4 + i * 0.5, 0);
  const e = F.rooms.find(r => r.name === 'Earthshot');
  for (let i = 0; i < 5; i++) for (let j = 0; j < 12; j++) L.put('clubchair', e.x0 + 2.3 + i * 0.94, e.z0 + 1.35 + j * 0.6 + (j > 5 ? 0.95 : 0), PI / 2);
  L.solid.box(e.x1 - 0.2, L.y + 0.9, e.z0 + 3.2, e.x1 - 0.12, L.y + 2.6, e.z0 + 6.4, 'black');
  L.solid.quad(
    [e.x1 - 0.203, L.y + 0.95, e.z0 + 3.25],
    [e.x1 - 0.203, L.y + 0.95, e.z0 + 6.35],
    [e.x1 - 0.203, L.y + 2.55, e.z0 + 6.35],
    [e.x1 - 0.203, L.y + 2.55, e.z0 + 3.25],
    'glow',
    { color: '#33505e', lit: false }
  );
  return L;
}
export function second() {
  const L = new Level(2),
    F = FLOORS[2],
    v = F.void,
    H = hollow();
  shell(L, { holes: [H] });
  hallway(L);
  fit(L, F);
  lights(L, F, []);

  const O = FLOORS[1].orbit.stair,
    lo = level(1).y + 3.3;
  for (let i = 0; i < H.length; i++) {
    const a = H[i],
      b = H[(i + 1) % H.length],
      gap = a[0] > O.x1 - 0.6 && b[0] > O.x1 - 0.6 && Math.abs(a[0] - b[0]) < 0.1 && Math.max(a[1], b[1]) > O.z1 && Math.min(a[1], b[1]) < O.z0;
    if (gap) {
      L.solid.wall(b, a, lo, L.y, 'slats');
      continue;
    }
    L.solid.wall(b, a, lo, L.y + 1.06, 'slats');
    L.solid.wall(a, b, L.y, L.y + 1.06, 'slats');
    L.fence(a, b, L.y, L.y + 1.2);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    L.solid.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), q =>
      q.box(-l / 2 - 0.03, L.y + 1.06, -0.07, l / 2 + 0.03, L.y + 1.1, 0.07, 'wood', { color: '#a8723f', lit: false })
    );
  }
  L.put('greensofa', 51.5, 2.2, 0);
  L.put('lady', 53.6, 3.2, -PI / 2);
  L.put('lowtable', 51.5, 3.5);
  L.put('oaktable', 56.6, 2.4);
  L.around('hallchair', 56.6, 2.4, 0.86, 4, 0.3);
  L.put('ficus', 58.6, 3.8);
  L.put('ficus', 49.4, 3.7);

  for (const f of FIRMS.filter(q => q.level === 2 && !q.room)) {
    L.sign(word(f.name, 58, '#fff3df'), f.at.x, L.y + 2.62, 0.55, 0, 2.5, 0.5, { glow: true, fine: 200 });
    L.solid.box(f.at.x - 1.3, L.y + 2.34, 0.5, f.at.x + 1.3, L.y + 2.9, 0.54, 'wood', { color: '#6b4a31', lit: false });
    for (const s of [-1, 1]) L.solid.rod([f.at.x + s * 1.1, L.y + 2.9, 0.52], [f.at.x + s * 1.1, L.top, 0.52], 0.006, 'black', { sides: 4 });
  }
  return L;
}

/** The ceiling of slanting panels over the stage of the Town Hall, the curtains at its sides, lamps and loudspeakers on the columns. */
function stage(L, T) {
  const S = L.solid,
    y = L.top - 0.16,
    z1 = 4.9,
    n = 7,
    w = (T.x1 - T.x0) / n,
    at = (i, far) => T.x0 + Math.max(0, Math.min(n, i + ((i % 2) - 0.5) * (far ? 0.5 : -0.5) * (i > 0 && i < n ? 1 : 0))) * w;
  for (let i = 0; i < n; i++)
    S.slab(
      [
        [at(i), 0.15],
        [at(i + 1), 0.15],
        [at(i + 1, true), z1],
        [at(i, true), z1],
      ],
      y,
      'paint',
      { up: false, color: i % 2 ? '#c9bf9f' : '#f5f2ea' }
    );
  S.wall([T.x0, z1], [T.x1, z1], y, L.top, 'white', { lit: false });
  for (let i = 0; i < 4; i++) L.downlight(T.x0 + 1.4 + i * 2.3, 1.6, 2.6, 0.07, y - 0.01);
  for (const [x, a, b] of [
    [T.x0 + 0.15, 0.5, 2.2],
    [T.x1 - 0.15, 0.5, 3.4],
  ])
    curtain(L, [[x, a], [x, (a + b) / 2], [x, b]], L.y + 0.02, L.top - 0.2, '#c2b394');
  for (const s of [-1, 1]) {
    const x = TIERS.x + s * 4.25;
    S.box(x - 0.13, L.y + 2.35, 8.62, x + 0.13, L.y + 2.75, 8.86, 'white', { color: '#dfe2e4', lit: false });
    S.rod([x - 0.1, L.y + 2.98, 8.8], [x - 0.16, L.y + 2.88, 8.55], 0.075, 'black', { sides: 10, caps: true });
    S.rod([x + 0.14, L.y + 3.02, 8.8], [x + 0.16, L.y + 2.92, 8.55], 0.075, 'black', { sides: 10, caps: true });
    L.lamps.push({ kind: 'spot', x, y: L.y + 2.9, z: 8.3, r: 0.05, power: 1.4, color: [1, 0.92, 0.8] });
  }
}

export function third() {
  const L = new Level(3),
    F = FLOORS[3],
    T = F.hall,
    ring = bow(T),
    S = L.solid;
  shell(L, { wood: [ring], open: [OPENING] });
  hallway(L);
  fit(L, F);
  lights(L, F, [ring]);

  for (const t of T.tables) {
    L.put('oaktable', t.x, t.z);
    L.around('bluechair', t.x, t.z, 0.84, 4, 0.78);
  }
  tiers(L);
  const B = F.bar;
  S.box(B.x0, L.y + 1.02, 0.16, B.x1, L.y + 1.07, 0.6, 'wood', { color: OAK });
  L.block((B.x0 + B.x1) / 2, 0.38, (B.x1 - B.x0) / 2, 0.24, L.y, L.y + 1.07);
  for (let i = 0; i < 9; i++) L.put('stool', B.x0 + 0.5 + i * 0.74, 0.96, 0);
  S.box(T.x1 - 1.9, L.y + 1.0, 0.5, T.x1 - 0.3, L.y + 1.95, 0.56, 'black');
  S.quad([T.x1 - 0.33, L.y + 1.03, 0.565], [T.x1 - 0.33, L.y + 1.92, 0.565], [T.x1 - 1.87, L.y + 1.92, 0.565], [T.x1 - 1.87, L.y + 1.03, 0.565], 'glow', {
    color: '#3c5a6c',
    lit: false,
  });
  stage(L, T);

  const R = F.rooms.find(r => r.name === 'Bluestar Library');
  shelves(L, [R.x1 - 0.06, R.z0 + 4.2], [R.x1 - 0.06, R.z1 - 0.4], L.y, L.y + 2.6, { seed: 3 });
  L.sign(word('Bluestar Library', 50, '#3a3128'), R.x0 + 4.2, L.y + 2.5, R.z0 - 0.02, PI, 2.2, 0.4, { color: '#efe6d3' });
  const Q = F.corner.ring;
  L.wall(Q[6], Q[0], { finish: 'paint', holes: [] });
  L.screen(Q[0], Q[1], { holes: [{ from: 0.3, to: 1.25, leaf: 1 }] });
  L.screen(Q[1], Q[2], {});
  L.facade(Q[2], END);
  const P = F.balcony;
  L.screen(P[3], P[0], { holes: [{ from: 0.5, to: 1.5, leaf: 1 }] });
  rail(L, P[1], P[2], L.y, { finish: 'steel', color: '#c8cac8' });
  for (const [x, z, a] of [
    [95.2, 1.1, 0.6],
    [96.6, 1.1, -0.5],
    [94.6, 3.1, 2.4],
    [96.1, 3, -2.2],
  ])
    L.put('wicker', x, z, a + PI);
  L.put('mosaictable', 95.9, 2.1);
  return L;
}
