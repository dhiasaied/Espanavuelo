import { hash, oblong } from './kit.mjs';
import { word } from './storeys.mjs';
const PI = Math.PI,
  RUST = '#8e4a35',
  TILE = '#8b8275',
  PALE = { color: '#d9d0c1' };
const SIZE = { wide: 0.4, from: 1.1, many: 15, split: 1.15, top: 2.24, deep: 0.55 },
  CABINS = 6,
  FRONT = 1.8,
  LEAF = 0.8,
  /** Which locker and which shower cabin are kept open for whoever changes here. */
  MINE = { locker: 7, cabin: 1 };

/** A shower on the wall behind whoever stands in it: a wide head over the middle, a tap, a drain, a shelf with soap. */
export function rain(L, x, z, yaw, shelf = true) {
  L.solid.at(x, L.y, z, yaw, q => {
    q.rod([0, 2.2, 0.01], [0, 2.2, 0.42], 0.013, 'steel', { sides: 8 });
    q.rod([0, 2.2, 0.42], [0, 2.15, 0.42], 0.013, 'steel', { sides: 8 });
    q.disc(0, 2.155, 0.42, 0.15, 0.015, 'steel', { sides: 26 });
    q.rod([0.22, 1.0, 0.035], [0.22, 1.72, 0.035], 0.009, 'steel', { sides: 8 });
    q.rod([0.22, 1.66, 0.04], [0.22, 1.7, 0.12], 0.022, 'steel', { sides: 10, caps: true });
    q.rod([0, 1.08, 0], [0, 1.08, 0.06], 0.04, 'steel', { sides: 16, caps: true });
    q.box(-0.008, 1.07, 0.06, 0.008, 1.14, 0.075, 'steel', { lit: false });
    q.box(-0.3, 0.003, 0.05, 0.3, 0.007, 0.1, 'steel', { color: '#77797a', lit: false });
    if (!shelf) return;
    q.box(-0.52, 1.16, 0, -0.2, 1.18, 0.11, 'steel', { lit: false });
    for (const [k, c] of [
      [-0.46, '#3c4a45'],
      [-0.37, '#8a6a4a'],
      [-0.28, '#e6e0d4'],
    ])
      q.at(k, 1.18, 0.055, 0, v => v.lathe([[0.027, 0], [0.027, 0.13], [0.01, 0.145], [0.01, 0.17], [1e-6, 0.172]], 'gloss', { color: c, sides: 12 }));
  });
}
/** Frosted glass from a to b that hides from the knees to the shoulders. */
function frosted(L, a, b) {
  for (const [y0, y1, finish] of [
    [0.1, 0.45, 'gloss'],
    [0.45, 1.55, 'frost'],
    [1.55, 2.1, 'gloss'],
  ])
    L.glass.wall(a, b, L.y + y0, L.y + y1, finish, { color: finish === 'frost' ? '#eef3f1' : '#e4efec' });
}

/** A changing room. r: its rectangle, door: the middle of its doorway in the wall at r.z0, id: 'women' or 'men'. What an actor needs lies in info.marks.change[id]. */
export function changing(L, r, door, id, name) {
  const S = L.solid,
    y = L.y,
    who = id === 'women' ? 'Women' : 'Men',
    r2 = v => Math.round(v * 100) / 100;
  if (r.x0 > 28) L.wall([r.x0 - 0.1, r.z0], [r.x0 - 0.1, r.z1], { finish: 'paint', ...PALE, back: 'paint' });
  S.slab(oblong(r.x0, r.z0, r.x1, r.z1), y + 0.004, 'stonefloor', { color: '#c9c0b2' });
  S.slab(oblong(r.x0, r.z0, r.x1, r.z1), L.top - 0.004, 'white', { up: false });
  S.wall([r.x0 + 0.01, r.z1], [r.x0 + 0.01, r.z0], y, L.top, 'paint', PALE);
  S.wall([r.x1 - 0.01, r.z0], [r.x1 - 0.01, r.z1], y, L.top, 'paint', PALE);
  const mine = lockers(L, r, id === 'women' ? 100 : 200),
    zed = mine.z + SIZE.wide / 2,
    seat = r2(r.x1 - 1.85);
  for (const [x, long, both] of [
    [seat, 4.4, false],
    [(r.x0 + r.x1) / 2 - 0.4, 4.6, true],
  ]) {
    S.cushion(x, y + 0.36, zed, 0.42, 0.1, long, 'leather', { color: '#a86c36', r: 0.03, puff: 0.12, fine: 6 });
    for (const k of [-1, 0, 1]) S.box(x - 0.14, y, zed + (k * long) / 2.6 - 0.03, x + 0.14, y + 0.36, zed + (k * long) / 2.6 + 0.03, 'black', { color: '#2a2724' });
    L.block(x, zed, 0.21, long / 2, y, y + 0.46);
    for (let i = -2; i <= 2; i++) for (const s of both ? [-1, 1] : [1]) L.seats.push({ x, z: r2(zed + i * 0.95), y: r2(y + 0.46), high: 0.46, yaw: (s * PI) / 2, name: 'bench', cabin: who });
  }
  basins(L, r, id);
  const shower = cabins(L, r);
  for (let i = 0; i < 3; i++) {
    const z = r.z0 + 1.7 + i * 2.5;
    for (const x of [r.x0 + 2.1, r.x1 - 2.6]) {
      S.rod([x - 0.6, L.top - 0.3, z], [x + 0.6, L.top - 0.3, z], 0.032, 'glow', { color: '#fff3e0', sides: 10 });
      for (const s of [-0.45, 0.45]) S.rod([x + s, L.top - 0.28, z], [x + s, L.top, z], 0.005, 'black', { sides: 4 });
      L.lamps.push({ kind: 'area', x, y: L.top - 0.35, z, w: 1.2, d: 0.06, power: 1.9, color: [1, 0.94, 0.86] });
    }
  }
  used(L, r, seat, zed);
  L.sign(word(name, 46, '#fff4e4'), door + 1.55, y + 1.72, r.z0 - 0.17, PI, 1.7, 0.28, { glow: true, fine: 260 });
  L.marks.rooms[id] = { at: [r2(r.x0 + 3), r2(r.z0 + 2.4)], yaw: PI };
  (L.marks.change ||= {})[id] = {
    door: [door, r2(r.z0 - 0.1)],
    locker: {
      stand: [r2(r.x1 - 1.2), r2(zed)],
      yaw: PI / 2,
      leaf: { x: r2(r.x1 - SIZE.deep), z: [r2(mine.z), r2(mine.z + SIZE.wide)], y: [r2(y + 1.16), r2(y + SIZE.top)], hinge: r2(mine.z + SIZE.wide) },
    },
    bench: { at: [seat, r2(zed)], y: r2(y + 0.46), yaw: PI / 2 },
    shower,
  };
}

/** Two rows of numbered lockers along the wall at r.x1. One of the upper ones has no door but an inside. Gives where that one begins. */
function lockers(L, r, first) {
  const S = L.solid,
    y = L.y,
    { wide, many, split, top, deep } = SIZE,
    z0 = r.z0 + SIZE.from,
    z1 = z0 + many * wide,
    x = r.x1 - deep,
    dark = { color: '#4c2a20' },
    m = z0 + MINE.locker * wide,
    face = (a, b, p, q) => S.wall([x, a], [x, b], y + p, y + q, 'wood', dark);
  face(z0, z1, 0, split);
  face(z0, m, split, top + 0.06);
  face(m + wide, z1, split, top + 0.06);
  face(m, m + wide, top, top + 0.06);
  S.box(x, y, z0 - 0.02, r.x1, y + top + 0.06, z0, 'wood', { color: RUST, skip: 'Z' });
  S.box(x, y, z1, r.x1, y + top + 0.06, z1 + 0.02, 'wood', { color: RUST, skip: 'z' });
  S.box(x - 0.02, y + top + 0.06, z0 - 0.02, r.x1, y + top + 0.1, z1 + 0.02, 'wood', { color: RUST });
  S.box(x - 0.02, y + top + 0.1, z0, x + 0.02, y + top + 0.115, z1, 'glow', { color: '#ffe0b4', lit: false });
  for (let z = z0 + 0.5; z < z1; z += 1) L.lamps.push({ kind: 'ball', x: x + 0.05, y: y + top + 0.3, z, r: 0.05, power: 0.6, reach: 5, color: [1, 0.86, 0.66] });
  for (let i = 0; i < many; i++)
    for (const row of [0, 1]) {
      if (row && i === MINE.locker) continue;
      const a = z0 + i * wide + 0.006,
        b = a + wide - 0.012,
        [p, q] = row ? [split + 0.01, top] : [0.07, split - 0.005],
        k = 0.94 + 0.12 * hash(i + first, row),
        tint = '#' + [154, 83, 62].map(v => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0')).join('');
      S.wall([x - 0.02, a], [x - 0.02, b], y + p, y + q, 'wood', { color: tint, lit: true });
      S.box(x - 0.036, y + (p + q) / 2 - 0.05, b - 0.055, x - 0.02, y + (p + q) / 2 + 0.05, b - 0.035, 'steel', { skip: 'X', lit: false });
      L.sign(word(String(first + i * 2 + row + 1), 70, '#f2e4d2'), x - 0.0215, y + q - 0.09, a + 0.075, PI / 2, 0.1, 0.055, { fine: 420 });
    }
  const [a, b, c, d] = [m, m + wide, y + split, y + top],
    inside = { color: '#c9a77c', lit: false };
  S.quad([r.x1 - 0.03, c, a], [r.x1 - 0.03, c, b], [r.x1 - 0.03, d, b], [r.x1 - 0.03, d, a], 'wood', inside);
  S.wall([r.x1, b], [x, b], c, d, 'wood', inside);
  S.wall([x, a], [r.x1, a], c, d, 'wood', inside);
  S.quad([x, c, b], [r.x1, c, b], [r.x1, c, a], [x, c, a], 'wood', inside);
  S.quad([x, d, a], [r.x1, d, a], [r.x1, d, b], [x, d, b], 'wood', inside);
  S.box(x + 0.02, d - 0.27, a, r.x1 - 0.03, d - 0.255, b, 'wood', inside);
  S.rod([r.x1 - 0.03, d - 0.36, (a + b) / 2], [r.x1 - 0.12, d - 0.33, (a + b) / 2], 0.007, 'steel', { sides: 6 });
  S.cushion(x + 0.27, d - 0.255, (a + b) / 2, 0.3, 0.09, 0.26, 'fabric', { color: '#efe9de', r: 0.03, fine: 4 });
  L.block(r.x1 - deep / 2, (z0 + z1) / 2, deep / 2 + 0.02, (z1 - z0) / 2 + 0.02, y, L.top);
  return { z: m };
}

/** Basins in a long top of stone, a lit mirror over each, soap, tissues and a hair dryer in its holder. */
function basins(L, r, id) {
  const S = L.solid,
    r3 = v => Math.round(v * 1000) / 1000,
    y = L.y,
    z0 = r.z0 + 1.9,
    z1 = r.z1 - FRONT - 1.5,
    n = 4,
    step = (z1 - z0) / n,
    x = r.x0;
  S.box(x, y + 0.79, z0, x + 0.55, y + 0.86, z1, 'marble', { color: '#e9e2d6' });
  S.quad([x + 0.02, y + 0.86, z1], [x + 0.02, y + 0.86, z0], [x + 0.02, y + 1.02, z0], [x + 0.02, y + 1.02, z1], 'marble', { color: '#e9e2d6' });
  for (const z of [z0, z1 - 0.5]) S.box(x, y, z, x + 0.5, y + 0.79, z + 0.5, 'wood', { color: RUST });
  S.box(x, y + 0.3, z0 + 0.5, x + 0.42, y + 0.33, z1 - 0.5, 'wood', { color: '#b98a5a' });
  for (let i = 0; i < 4; i++) L.put('towels', x + 0.22, z0 + 1 + i * 0.72, PI / 2, { h: 0.33, scale: 0.85 });
  L.block(x + 0.28, (z0 + z1) / 2, 0.28, (z1 - z0) / 2, y, y + 0.9);
  for (let i = 0; i < n; i++) {
    const z = z0 + (i + 0.5) * step;
    S.at(x + 0.29, y + 0.86, z, 0, q => {
      q.lathe([[0.14, 0], [0.185, 0.05], [0.2, 0.125], [0.188, 0.125], [0.172, 0.055], [0.12, 0.018], [1e-6, 0.014]], 'ceramic', { sides: 30 });
      q.disc(0, 0.02, 0, 0.02, 0.006, 'steel', { sides: 10 });
    });
    S.pipe([[x + 0.06, y + 0.86, z], [x + 0.06, y + 1.12, z], [x + 0.2, y + 1.12, z], [x + 0.2, y + 1.08, z]], 0.012, 'steel', { sides: 8 });
    S.box(x + 0.012, y + 1.14, z - 0.36, x + 0.03, y + 2.06, z + 0.36, 'steel', { color: '#9aa1a1', skip: 'X', lit: false });
    (L.marks.mirrors ||= []).push({ name: `${id} ${i + 1}`, picture: 'basins', x: r3(x + 0.03), side: 1, z: [r3(z - 0.36), r3(z + 0.36)], y: [r3(y + 1.14), r3(y + 2.06)] });
    for (const s of [-1, 1]) S.box(x + 0.02, y + 1.14, z + s * 0.38 - 0.018, x + 0.05, y + 2.06, z + s * 0.38 + 0.018, 'glow', { color: '#fff4e4', lit: false });
    for (const s of [-0.38, 0.38]) L.lamps.push({ kind: 'ball', x: x + 0.12, y: y + 1.6, z: z + s, r: 0.1, power: 0.42, reach: 5, color: [1, 0.94, 0.85] });
    S.at(x + 0.12, y + 0.86, z + 0.3, 0, q => q.lathe([[0.03, 0], [0.03, 0.13], [0.01, 0.15], [0.01, 0.185], [1e-6, 0.187]], 'gloss', { color: '#5a4332', sides: 12 }));
    if (i % 2) {
      const h = z + step / 2;
      S.rod([x + 0.02, y + 1.42, h], [x + 0.13, y + 1.42, h], 0.034, 'black', { sides: 14, caps: true });
      S.rod([x + 0.1, y + 1.4, h], [x + 0.11, y + 1.24, h], 0.019, 'black', { sides: 10, caps: true });
      S.pipe([[x + 0.11, y + 1.24, h], [x + 0.13, y + 1.06, h + 0.03], [x + 0.04, y + 1.1, h + 0.06], [x + 0.02, y + 1.3, h + 0.05]], 0.005, 'black', { sides: 5 });
    } else S.box(x + 0.07, y + 0.86, z - 0.42, x + 0.19, y + 0.94, z - 0.28, 'white', { color: '#f3f0ea', lit: false });
  }
}

/** Shower cabins of stone at the far end, closed by doors of frosted glass; one door is left out for whoever hangs and turns it. */
function cabins(L, r) {
  const S = L.solid,
    y = L.y,
    z = r.z1 - FRONT,
    w = (r.x1 - r.x0) / CABINS,
    stone = { color: TILE },
    r2 = v => Math.round(v * 100) / 100;
  S.wall([r.x1, r.z1 - 0.02], [r.x0, r.z1 - 0.02], y, L.top, 'mosaic', stone);
  S.wall([r.x0 + 0.015, r.z1], [r.x0 + 0.015, z], y, y + 2.3, 'mosaic', stone);
  S.wall([r.x1 - 0.015, z], [r.x1 - 0.015, r.z1], y, y + 2.3, 'mosaic', stone);
  S.slab(oblong(r.x0, z, r.x1, r.z1), y + 0.006, 'mosaic', { color: '#6f685e' });
  let made;
  for (let i = 0; i < CABINS; i++) {
    const a = r.x0 + i * w,
      c = a + w / 2,
      [d0, d1] = [c - LEAF / 2, c + LEAF / 2],
      mine = i === MINE.cabin;
    if (i) {
      S.box(a - 0.05, y, z, a + 0.05, y + 2.3, r.z1, 'mosaic', { ...stone, skip: 'y' });
      L.block(a, (z + r.z1) / 2, 0.05, FRONT / 2, y, y + 2.3);
    }
    rain(L, c, r.z1 - 0.03, PI);
    for (const [p, q] of [
      [a + 0.05, d0],
      [d1, a + w - 0.05],
    ]) {
      S.box(p, y, z - 0.03, q, y + 2.3, z + 0.03, 'mosaic', { ...stone, skip: 'y' });
      L.fence([p, z], [q, z], y, y + 2.3);
    }
    S.box(a + 0.05, y + 2.12, z - 0.03, a + w - 0.05, y + 2.3, z + 0.03, 'mosaic', stone);
    if (!mine) {
      frosted(L, [d0, z], [d1, z]);
      S.box(d0 + 0.06, y + 0.95, z - 0.05, d0 + 0.085, y + 1.2, z - 0.03, 'steel', { lit: false });
      for (const h of [0.3, 1.9]) S.box(d1 - 0.05, y + h, z - 0.015, d1, y + h + 0.08, z + 0.015, 'steel', { lit: false });
      L.fence([d0, z], [d1, z], y, y + 2.1);
    } else
      made = {
        front: [r2(c), r2(z - 0.8)],
        stand: [r2(c), r2(r.z1 - 0.75)],
        yaw: 0,
        head: { x: r2(c), z: r2(r.z1 - 0.45), y: r2(y + 2.14) },
        leaf: { z: r2(z), x: [r2(d0), r2(d1)], y: [r2(y + 0.1), r2(y + 2.1)], hinge: r2(d1) },
      };
    S.rod([d1 + 0.16, y + 1.72, z - 0.03], [d1 + 0.16, y + 1.74, z - 0.1], 0.009, 'steel', { sides: 6, caps: true });
    if (i % 3 !== 2) S.at(d1 + 0.16, y + 1.02, z - 0.085, 0, q => q.cushion(0, 0, 0, 0.2, 0.7, 0.05, 'fabric', { color: i % 2 ? '#efe9de' : '#b9a48a', r: 0.02, puff: 0.3, fine: 4 }));
    L.downlight(c, r.z1 - 0.85, 1.1, 0.07);
    L.lamps.push({ kind: 'spot', x: c, y: y + 2.9, z: z - 0.4, r: 0.05, power: 0.8, color: [1, 0.92, 0.8] });
  }
  return made;
}

/** What people have left: a bag under the bench, shoes, a towel over the leather, a basket for the used ones. */
function used(L, r, seat, zed) {
  const S = L.solid,
    y = L.y;
  S.cushion(seat, y + 0.46, zed - 1.4, 0.3, 0.05, 0.44, 'fabric', { color: '#efe9de', r: 0.02, fine: 4 });
  S.cushion(seat - 0.55, y, zed + 1.2, 0.28, 0.26, 0.5, 'fabric', { color: '#33424c', r: 0.08, fine: 5 });
  S.pipe([[seat - 0.55, y + 0.24, zed + 1.05], [seat - 0.55, y + 0.36, zed + 1.2], [seat - 0.55, y + 0.24, zed + 1.35]], 0.012, 'fabric', { color: '#1f282e', sides: 6 });
  for (const s of [0, 0.13]) S.cushion(seat + 0.02 + s - 0.06, y, zed - 0.6, 0.095, 0.08, 0.27, 'fabric', { color: '#d8d4cb', r: 0.035, fine: 4 });
  const [x, z] = [r.x1 - 0.55, r.z1 - FRONT - 0.75];
  S.at(x, y, z, 0, q => {
    q.lathe([[0.2, 0], [0.24, 0.55], [0.225, 0.55], [0.19, 0.03]], 'rattan', { sides: 22 });
    q.cushion(0, 0.38, 0, 0.36, 0.2, 0.36, 'fabric', { color: '#e6dfd1', r: 0.09, puff: 1, fine: 5 });
  });
  L.pillar(x, z, 0.23, y, y + 0.6);
  L.put('snake', r.x0 + 0.45, r.z0 + 1.2, 0);
}
