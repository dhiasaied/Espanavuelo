import { Bag, circle, hash } from './kit.mjs';
import { MACHINES } from './machines.mjs';
import { numberOf, rgb } from '../../src/norrsken/finishes.js';
const PI = Math.PI,
  OAK = '#c39a6b',
  PALE = '#d9bd94',
  WALNUT = '#7c4c2c',
  TEAK = '#9a6038',
  CREAM = '#d9cfbd',
  BLACK = '#1f2021',
  RUST = '#9a4426';

const legs = (b, w, d, h, r, finish, color, splay = 0) => {
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) b.rod([sx * (w / 2 + splay), 0, sz * (d / 2 + splay)], [(sx * w) / 2, h, (sz * d) / 2], r * 0.8, finish, { r2: r, color });
};
/** A curved back rest or shell: from angle a0 to a1 round the sitter (0 is behind), radius r, between two heights; drop: how much lower its top is at both ends. */
const shell = (b, r, a0, a1, y0, y1, thick, finish, color, lean = 0, rz = r, drop = 0) => {
  const n = 12,
    f = numberOf(finish),
    c = rgb(color),
    side = k =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n,
          a = a0 + (a1 - a0) * t,
          top = y1 - drop * Math.abs(2 * t - 1) ** 3,
          m = Math.hypot(Math.sin(a) / r, Math.cos(a) / rz);
        return { x: Math.sin(a) * (r + k), z: Math.cos(a) * (rz + k), top, n: [Math.sin(a) / r / m, 0, Math.cos(a) / rz / m], u: a * r };
      }),
    skin = (S, s) => {
      const P = S.map(q => [b.point([q.x, y0, q.z], q.n.map(v => v * s), q.u, y0, f, c), b.point([q.x, q.top, q.z + lean], q.n.map(v => v * s), q.u, q.top, f, c)]);
      for (let i = 0; i < n; i++) {
        const [p, q] = s < 0 ? [P[i], P[i + 1]] : [P[i + 1], P[i]];
        b.i.push(p[0], q[0], q[1], p[0], q[1], p[1]);
      }
    },
    I = side(0),
    O = side(thick);
  skin(I, -1);
  skin(O, 1);
  for (let i = 0; i < n; i++)
    b.quad([I[i].x, I[i].top, I[i].z + lean], [I[i + 1].x, I[i + 1].top, I[i + 1].z + lean], [O[i + 1].x, O[i + 1].top, O[i + 1].z + lean], [O[i].x, O[i].top, O[i].z + lean], finish, { color });
  for (const [p, q] of [
    [O[0], I[0]],
    [I[n], O[n]],
  ])
    b.quad([p.x, y0, p.z], [q.x, y0, q.z], [q.x, q.top, q.z + lean], [p.x, p.top, p.z + lean], finish, { color });
};
/** A form with the outline P ([depth, height], from the front over the top to the back) drawn along a bow of radius r from angle a0 to a1, closed at both ends. */
const drawn = (b, P, r, a0, a1, finish, color) => {
  const n = 18,
    f = numberOf(finish),
    c = rgb(color),
    at = (i, [d, h]) => {
      const a = a0 + ((a1 - a0) * i) / n;
      return [Math.sin(a) * (r + d), h, Math.cos(a) * (r + d) - r];
    },
    N = P.map((_, k) => {
      const [p, q] = [P[Math.max(0, k - 1)], P[Math.min(P.length - 1, k + 1)]],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
    }),
    rows = Array.from({ length: n + 1 }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / n;
      return P.map((q, k) => b.point(at(i, q), [Math.sin(a) * N[k][0], N[k][1], Math.cos(a) * N[k][0]], a * r, q[1] + q[0], f, c));
    });
  for (let i = 0; i < n; i++) for (let k = 1; k < P.length; k++) b.i.push(rows[i][k - 1], rows[i + 1][k - 1], rows[i + 1][k], rows[i][k - 1], rows[i + 1][k], rows[i][k]);
  for (const [i, s] of [
    [0, -1],
    [n, 1],
  ]) {
    const a = i ? a1 : a0,
      m = b.point(at(i, [0.05, 0.3]), [Math.cos(a) * s, 0, -Math.sin(a) * s], 0, 0, f, c),
      R = P.map(q => b.point(at(i, q), [Math.cos(a) * s, 0, -Math.sin(a) * s], q[0], q[1], f, c));
    for (let k = 1; k < R.length; k++) s > 0 ? b.i.push(m, R[k], R[k - 1]) : b.i.push(m, R[k - 1], R[k]);
  }
};
const star = (b, r, y, color = BLACK) => {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2 + 0.3,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r;
    b.rod([0, y + 0.05, 0], [x, y, z], 0.022, 'black', { r2: 0.014, color });
    b.ball(x, 0.03, z, 0.03, 'black', { sides: 8, rings: 4, color: BLACK });
  }
};
const pot = (b, r, h, finish = 'ceramic', color = '#ded3bf', lip = 0.02) => {
  b.lathe(
    [
      [r * 0.62, 0],
      [r * 0.86, h * 0.25],
      [r, h * 0.7],
      [r * 0.93, h * 0.93],
      [r * 0.93 + lip, h * 0.95],
      [r * 0.93 + lip, h],
      [r * 0.86, h],
      [r * 0.84, h * 0.9],
    ],
    finish,
    { color, sides: 20 }
  );
  b.disc(0, h * 0.9, 0, r * 0.85, 0.02, 'bark', { color: '#3a2b20' });
};
const green = (i, base = 0) => ['#3e6b34', '#4c7a3a', '#2f5a31', '#5b8742', '#416f3f'][Math.floor(hash(i, base) * 5)];
/** Leaves out of one point, arching over. */
const tuft = (b, y, n, l, w, up, droop, seed, tone) => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + hash(i, seed),
      e = up * (0.35 + 0.9 * hash(i, seed + 1));
    b.leaf(
      [Math.sin(a) * 0.02, y, Math.cos(a) * 0.02],
      [Math.sin(a), e, Math.cos(a)],
      l * (0.7 + 0.5 * hash(i, seed + 2)),
      w,
      droop * (0.7 + 0.6 * hash(i, seed + 3)),
      tone || green(i, seed)
    );
  }
};
const stem = (b, x, y, z, h, r, seed, fn) => {
  let p = [x, y, z];
  const n = 5;
  for (let i = 1; i <= n; i++) {
    const q = [x + (hash(i, seed) - 0.5) * 0.09 * i, y + (h * i) / n, z + (hash(i, seed + 5) - 0.5) * 0.09 * i];
    b.rod(p, q, r * (1 - 0.1 * i), 'bark', { r2: r * (1 - 0.1 * (i + 1)) });
    fn?.(q, i / n);
    p = q;
  }
  return p;
};
const plate = (b, x, y, z, w, h, d, finish, o) => b.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, finish, o);

export const THINGS = {
  desk(b) {
    for (const s of [-1, 1]) {
      plate(b, 0, 0.715, s * 0.362, 1.1, 0.022, 0.7, 'white', { color: '#f3efe6' });
      plate(b, 0, 0.7, s * 0.362, 1.08, 0.016, 0.68, 'wood', { color: PALE });
    }
    for (const x of [-0.5, 0.5]) {
      b.rod([x * 1.02, 0, -0.62], [x * 0.96, 0.7, -0.5], 0.02, 'white', { r2: 0.026, color: '#eae4d8' });
      b.rod([x * 1.02, 0, 0.62], [x * 0.96, 0.7, 0.5], 0.02, 'white', { r2: 0.026, color: '#eae4d8' });
      plate(b, x * 0.96, 0.655, 0, 0.05, 0.045, 1.1, 'white', { color: '#eae4d8' });
    }
    plate(b, 0, 0.6, 0, 0.9, 0.06, 0.16, 'white');
    plate(b, 0, 0.737, 0, 0.34, 0.006, 0.06, 'black', { color: '#55585a' });
  },
  deskone(b) {
    plate(b, 0, 0.715, 0, 1.1, 0.022, 0.7, 'white', { color: '#f3efe6' });
    plate(b, 0, 0.7, 0, 1.08, 0.016, 0.68, 'wood', { color: PALE });
    legs(b, 0.96, 0.56, 0.7, 0.024, 'white', '#eae4d8', 0.02);
  },
  taskchair(b) {
    star(b, 0.31, 0.055);
    b.rod([0, 0.09, 0], [0, 0.42, 0], 0.025, 'black');
    b.cushion(0, 0.42, -0.02, 0.49, 0.07, 0.47, 'fabric', { color: '#4a3b2e', r: 0.03, fine: 4 });
    b.rod([0, 0.43, 0.16], [0, 0.56, 0.29], 0.022, 'black');
    b.rod([0, 0.56, 0.29], [0, 0.98, 0.3], 0.016, 'black');
    shell(b, 0.46, -0.5, 0.5, 0.56, 1.02, 0.012, 'net', '#26282a', 0.05, 0.27);
    b.pipe(
      [
        [-0.22, 0.56, 0.24],
        [-0.235, 0.8, 0.25],
        [-0.2, 1.02, 0.29],
        [0.2, 1.02, 0.29],
        [0.235, 0.8, 0.25],
        [0.22, 0.56, 0.24],
        [-0.22, 0.56, 0.24],
      ],
      0.012,
      'black'
    );
    for (const s of [-1, 1]) {
      b.pipe(
        [
          [s * 0.2, 0.44, 0.06],
          [s * 0.3, 0.5, 0.06],
          [s * 0.3, 0.64, 0.02],
        ],
        0.014,
        'black'
      );
      plate(b, s * 0.3, 0.64, -0.03, 0.07, 0.025, 0.24, 'black');
    }
  },
  meetchair(b) {
    star(b, 0.3, 0.06, '#b9b9b6');
    b.rod([0, 0.1, 0], [0, 0.43, 0], 0.026, 'steel');
    b.cushion(0, 0.42, -0.02, 0.5, 0.075, 0.48, 'fabric', { color: '#b7a88f', r: 0.035 });
    shell(b, 0.3, -1, 1, 0.47, 0.86, 0.035, 'fabric', '#b7a88f', 0.06, 0.24);
    for (const s of [-1, 1])
      b.pipe(
        [
          [s * 0.24, 0.45, 0.05],
          [s * 0.29, 0.62, 0.05],
          [s * 0.29, 0.62, -0.18],
        ],
        0.012,
        'steel'
      );
  },
  laptop(b) {
    plate(b, 0, 0, 0, 0.31, 0.012, 0.215, 'steel', { color: '#9da0a2' });
    b.quad([-0.15, 0.014, 0.1], [0.15, 0.014, 0.1], [0.15, 0.2, 0.165], [-0.15, 0.2, 0.165], 'black');
    b.quad([0.143, 0.025, 0.1], [-0.143, 0.025, 0.1], [-0.143, 0.193, 0.158], [0.143, 0.193, 0.158], 'glow', { color: '#8fa9c4' });
    b.quad([-0.135, 0.016, 0.02], [0.135, 0.016, 0.02], [0.135, 0.016, -0.05], [-0.135, 0.016, -0.05], 'black', { color: '#2c2d2f' });
  },
  monitor(b) {
    b.disc(0, 0.01, 0.09, 0.1, 0.01, 'black');
    b.rod([0, 0.01, 0.1], [0, 0.3, 0.1], 0.016, 'black');
    b.box(-0.3, 0.15, 0.06, 0.3, 0.5, 0.085, 'black');
    b.quad([-0.29, 0.16, 0.056], [-0.29, 0.49, 0.056], [0.29, 0.49, 0.056], [0.29, 0.16, 0.056], 'glow', { color: '#7d95ad' });
    plate(b, 0, 0, -0.16, 0.4, 0.014, 0.13, 'white', { color: '#d9d7d2' });
  },
  mug(b) {
    b.lathe(
      [
        [1e-6, 0.004],
        [0.036, 0],
        [0.041, 0.02],
        [0.041, 0.09],
        [0.037, 0.09],
        [0.036, 0.03],
        [1e-6, 0.02],
      ],
      'ceramic',
      { sides: 14 }
    );
    b.disc(0, 0.078, 0, 0.037, 0.002, 'wood', { color: '#4a2c18' });
    b.pipe(
      [
        [0.04, 0.07, 0],
        [0.066, 0.066, 0],
        [0.066, 0.03, 0],
        [0.04, 0.024, 0],
      ],
      0.006,
      'ceramic',
      { sides: 5 }
    );
  },
  spot(b) {
    b.rod([0, 0, 0], [0, -0.07, 0], 0.012, 'white');
    b.lathe(
      [
        [1e-6, -0.2],
        [0.032, -0.2],
        [0.036, -0.19],
        [0.036, -0.07],
        [1e-6, -0.065],
      ],
      'white',
      { sides: 12 }
    );
    b.disc(0, -0.199, 0, 0.028, 0.003, 'glow', { color: '#ffe9cc' });
  },
  trough(b) {
    b.box(-0.24, 0, -0.24, 0.24, 0.8, 0.24, 'wood', { color: OAK });
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4;
      b.leaf([Math.sin(a) * 0.1, 0.78, Math.cos(a) * 0.1], [Math.sin(a) * 0.25, 1, Math.cos(a) * 0.25], 0.5 + 0.3 * hash(i, 8), 0.06, 0.1, i % 2 ? '#4a6c3c' : '#7b9152');
    }
  },
  booth(b) {
    const W = 0.52,
      D = 0.52,
      H = 2.2;
    b.box(-W, 0, D - 0.05, W, H, D, 'wood', { color: OAK });
    for (const s of [-1, 1]) {
      b.box(s * W - 0.03, 0, -D, s * W + 0.03, H, D, 'wood', { color: OAK });
      b.quad(
        [s * (W - 0.035), 0.08, s > 0 ? -D : D - 0.06],
        [s * (W - 0.035), 0.08, s > 0 ? D - 0.06 : -D],
        [s * (W - 0.035), H - 0.08, s > 0 ? D - 0.06 : -D],
        [s * (W - 0.035), H - 0.08, s > 0 ? -D : D - 0.06],
        'fabric',
        { color: '#4c524f' }
      );
    }
    b.box(-W, H - 0.07, -D, W, H, D, 'wood', { color: OAK });
    b.box(-W, 0, -D, W, 0.06, D, 'wood', { color: OAK });
    b.quad([W - 0.04, 0.08, D - 0.055], [-W + 0.04, 0.08, D - 0.055], [-W + 0.04, H - 0.08, D - 0.055], [W - 0.04, H - 0.08, D - 0.055], 'fabric', { color: '#59605c' });
    b.box(-W + 0.04, 0.98, D - 0.4, W - 0.04, 1.01, D - 0.06, 'wood', { color: PALE });
    b.box(-0.16, H - 0.085, -0.16, 0.16, H - 0.07, 0.16, 'glow', { color: '#fff0d6' });
    b.box(W - 0.1, 1.0, -D - 0.04, W - 0.08, 1.32, -D - 0.02, 'wood', { color: PALE });
  },
  niche(b) {
    const W = 0.93,
      D = 0.62,
      H = 2.25,
      F = { color: '#4a5049' };
    b.quad([W, 0, D], [-W, 0, D], [-W, H, D], [W, H, D], 'fabric', F);
    b.quad([-W, 0, D], [-W, 0, -D], [-W, H, -D], [-W, H, D], 'fabric', F);
    b.quad([W, 0, -D], [W, 0, D], [W, H, D], [W, H, -D], 'fabric', F);
    b.quad([-W, H, -D], [W, H, -D], [W, H, D], [-W, H, D], 'fabric', { color: '#5b6159' });
    for (const s of [-1, 1]) b.box(s * (W + 0.03) - 0.035, 0, -D - 0.03, s * (W + 0.03) + 0.035, H + 0.1, D, 'wood', { color: OAK });
    b.box(-W - 0.06, H, -D - 0.03, W + 0.06, H + 0.1, D, 'wood', { color: OAK });
    b.box(-W, 0, -D - 0.03, W, 0.05, D, 'wood', { color: OAK });
    b.box(-0.5, 0.72, -0.24, 0.28, 0.75, D - 0.02, 'wood', { color: OAK });
    b.rod([-0.1, 0.05, 0.15], [-0.1, 0.72, 0.15], 0.025, 'black');
    b.box(0.42, 0.4, -0.4, 0.8, 0.45, 0.5, 'wood', { color: OAK });
    for (const z of [-0.3, 0.4]) for (const x of [0.47, 0.75]) b.rod([x, 0.05, z], [x, 0.4, z], 0.018, 'wood', { color: OAK });
    b.box(-0.3, H - 0.02, -0.1, 0.3, H - 0.005, 0.1, 'glow', { color: '#ffedcf' });
    const fold = Array.from({ length: 25 }, (_, i) => [-W + 0.02 + i * 0.021, -D + 0.03 + Math.sin(i * 1.7) * 0.035]);
    b.band(fold, 0.06, H - 0.02, 'fabric', { color: '#a99f8a' });
    b.band(fold.slice().reverse(), 0.06, H - 0.02, 'fabric', { color: '#a99f8a' });
  },
  hanger(b) {
    for (const x of [-0.7, 0.7]) {
      b.rod([x, 0, -0.2], [x, 1.65, 0], 0.016, 'black');
      b.rod([x, 0, 0.2], [x, 1.65, 0], 0.016, 'black');
    }
    b.rod([-0.8, 1.65, 0], [0.8, 1.65, 0], 0.016, 'wood', { color: OAK });
    ['#39485c', '#a5937a', '#5c6149', '#2b2b2d'].forEach((c, i) => b.cushion(-0.45 + i * 0.27, 0.75, 0, 0.1, 0.84, 0.46, 'fabric', { color: c, r: 0.05, fine: 3 }));
  },
  printer(b) {
    b.box(-0.32, 0, -0.3, 0.32, 0.55, 0.3, 'white', { color: '#d5d4cf' });
    b.box(-0.32, 0.56, -0.3, 0.32, 0.95, 0.3, 'dark', { color: '#5a5e61' });
    b.box(-0.3, 0.97, -0.28, 0.3, 1.08, 0.3, 'white', { color: '#dedcd6' });
    b.box(-0.12, 0.96, -0.33, 0.12, 0.99, -0.3, 'glow', { color: '#7fa4c8' });
  },

  hallchair(b) {
    legs(b, 0.4, 0.4, 0.43, 0.017, 'wood', PALE, 0.03);
    b.cushion(0, 0.43, -0.01, 0.45, 0.05, 0.43, 'leather', { color: '#a5694e', r: 0.024 });
    for (const s of [-1, 1])
      b.pipe(
        [
          [s * 0.23, 0, -0.22],
          [s * 0.235, 0.45, -0.2],
          [s * 0.25, 0.66, -0.14],
          [s * 0.27, 0.69, 0.02],
          [s * 0.24, 0.71, 0.2],
        ],
        0.016,
        'wood',
        { color: PALE }
      );
    shell(b, 0.27, -1.1, 1.1, 0.64, 0.83, 0.02, 'wood', PALE, 0.03, 0.24);
  },
  barnchair(b) {
    legs(b, 0.4, 0.38, 0.44, 0.018, 'wood', '#7d5535', 0.02);
    b.cushion(0, 0.44, 0, 0.46, 0.045, 0.42, 'leather', { color: '#93664c', r: 0.02 });
    for (const s of [-1, 1]) b.rod([s * 0.2, 0.44, 0.19], [s * 0.2, 0.8, 0.24], 0.015, 'wood', { color: '#7d5535' });
    shell(b, 0.34, -0.75, 0.75, 0.68, 0.8, 0.022, 'wood', '#7d5535', 0.01, 0.24);
  },
  rustchair(b) {
    for (const s of [-1, 1]) {
      b.rod([s * 0.2, 0, -0.22], [s * 0.18, 0.44, -0.16], 0.011, 'black');
      b.rod([s * 0.21, 0, 0.24], [s * 0.18, 0.86, 0.22], 0.011, 'black');
    }
    b.cushion(0, 0.43, -0.01, 0.45, 0.07, 0.43, 'leather', { color: RUST, r: 0.035 });
    b.at(0, 0.54, 0.2, 0, q => q.cushion(0, 0, 0, 0.43, 0.34, 0.06, 'leather', { color: RUST, r: 0.03 }));
  },
  loopchair(b, tube = '#7fb39a') {
    for (const s of [-1, 1])
      b.pipe(
        [
          [s * 0.21, 0.43, 0.2],
          [s * 0.22, 0.43, -0.2],
          [s * 0.22, 0.02, -0.22],
          [s * 0.22, 0.012, 0.22],
        ],
        0.012,
        'gloss',
        { color: tube }
      );
    b.rod([-0.22, 0.012, 0.22], [0.22, 0.012, 0.22], 0.012, 'gloss', { color: tube });
    b.cushion(0, 0.43, -0.01, 0.44, 0.022, 0.42, 'wood', { color: '#d29a58', r: 0.01, puff: 0 });
    for (const s of [-1, 1]) b.rod([s * 0.21, 0.43, 0.2], [s * 0.2, 0.74, 0.25], 0.011, 'gloss', { color: tube });
    shell(b, 0.33, -0.72, 0.72, 0.62, 0.8, 0.014, 'wood', '#d29a58', 0.02, 0.23);
  },
  salmonchair(b) {
    THINGS.loopchair(b, '#d98d74');
  },
  bluechair(b) {
    THINGS.loopchair(b, '#39a5cf');
  },
  stool(b) {
    legs(b, 0.3, 0.3, 0.74, 0.016, 'wood', OAK, 0.06);
    b.cushion(0, 0.74, 0, 0.4, 0.035, 0.36, 'wood', { color: OAK, r: 0.015, puff: 0.1 });
    for (const [a, c] of [
      [
        [-0.2, 0.26, -0.2],
        [0.2, 0.26, -0.2],
      ],
      [
        [-0.2, 0.32, 0.2],
        [0.2, 0.32, 0.2],
      ],
      [
        [-0.2, 0.29, -0.2],
        [-0.2, 0.29, 0.2],
      ],
      [
        [0.2, 0.29, -0.2],
        [0.2, 0.29, 0.2],
      ],
    ])
      b.rod(a, c, 0.011, 'wood', { color: OAK });
    for (const s of [-1, 1]) b.rod([s * 0.15, 0.75, 0.15], [s * 0.19, 1.0, 0.18], 0.014, 'wood', { color: OAK });
    shell(b, 0.2, -1.35, 1.35, 0.96, 1.03, 0.025, 'wood', OAK, 0, 0.19);
  },
  pouf(b) {
    b.lathe(
      [
        [1e-6, 0],
        [0.2, 0],
        [0.225, 0.03],
        [0.23, 0.4],
        [0.2, 0.45],
        [1e-6, 0.46],
      ],
      'velvet',
      { color: '#24375c', sides: 20 }
    );
  },
  lady(b) {
    legs(b, 0.52, 0.46, 0.16, 0.013, 'black', BLACK, 0.03);
    b.cushion(0, 0.16, -0.03, 0.62, 0.26, 0.66, 'fabric', { color: CREAM, r: 0.1 });
    b.at(0, 0.36, 0.28, 0, q => q.cushion(0, 0, 0, 0.62, 0.5, 0.2, 'fabric', { color: CREAM, r: 0.09, puff: 0.9 }));
    for (const s of [-1, 1]) b.cushion(s * 0.37, 0.2, -0.06, 0.19, 0.4, 0.78, 'fabric', { color: CREAM, r: 0.09, puff: 0.9 });
  },
  armchair(b) {
    legs(b, 0.5, 0.46, 0.16, 0.016, 'wood', WALNUT, 0.02);
    b.cushion(0, 0.16, 0, 0.72, 0.24, 0.7, 'fabric', { color: '#b9ae9b', r: 0.08 });
    shell(b, 0.33, -1.75, 1.75, 0.3, 0.74, 0.1, 'fabric', '#b9ae9b', 0.03, 0.3);
  },
  sofa(b) {
    b.box(-1.2, 0.08, -0.42, 1.2, 0.2, 0.42, 'fabric', { color: '#bfb29d' });
    for (const s of [-1, 1]) {
      b.cushion(s * 0.53, 0.2, -0.06, 1.04, 0.24, 0.8, 'fabric', { color: CREAM, r: 0.09, puff: 0.9 });
      b.cushion(s * 0.53, 0.42, 0.28, 1.02, 0.42, 0.24, 'fabric', { color: CREAM, r: 0.1, puff: 1 });
      b.cushion(s * 1.14, 0.1, 0, 0.22, 0.52, 0.92, 'fabric', { color: CREAM, r: 0.08 });
      b.at(s * 0.82, 0.46, 0.06, s * 0.3, q => q.cushion(0, 0, 0, 0.42, 0.4, 0.14, 'fabric', { color: '#e5dccb', r: 0.06, puff: 1 }));
    }
    b.cushion(0, 0.1, 0.44, 2.44, 0.56, 0.2, 'fabric', { color: CREAM, r: 0.08 });
  },
  greensofa(b) {
    b.box(-0.95, 0.06, -0.4, 0.95, 0.18, 0.4, 'velvet', { color: '#4c5538' });
    for (const s of [-1, 1]) {
      b.cushion(s * 0.43, 0.18, -0.05, 0.84, 0.24, 0.78, 'velvet', { color: '#69734c', r: 0.07 });
      b.cushion(s * 0.43, 0.4, 0.26, 0.84, 0.4, 0.22, 'velvet', { color: '#69734c', r: 0.09, puff: 1 });
      b.cushion(s * 0.93, 0.08, 0, 0.18, 0.54, 0.88, 'velvet', { color: '#626c47', r: 0.06 });
    }
    b.cushion(0, 0.08, 0.42, 2.02, 0.56, 0.18, 'velvet', { color: '#626c47', r: 0.06 });
  },
  curvesofa(b) {
    const P = [
      [-0.5, 0.05],
      [-0.55, 0.12],
      [-0.55, 0.32],
      [-0.5, 0.41],
      [-0.4, 0.44],
      [-0.1, 0.44],
      [0.02, 0.46],
      [0.08, 0.56],
      [0.13, 0.7],
      [0.22, 0.76],
      [0.34, 0.75],
      [0.42, 0.66],
      [0.45, 0.4],
      [0.43, 0.12],
      [0.38, 0.05],
    ];
    for (const [p, q] of [
      [-0.95, -0.325],
      [-0.315, 0.315],
      [0.325, 0.95],
    ])
      drawn(b, P, 1.7, p, q, 'fabric', '#d8b48d');
  },
  leathersofa(b) {
    b.box(-1.05, 0.1, -0.4, 1.05, 0.22, 0.4, 'wood', { color: WALNUT });
    for (const s of [-1, 1]) {
      b.cushion(s * 0.5, 0.22, -0.04, 0.98, 0.22, 0.78, 'leather', { color: '#b0713f', r: 0.06 });
      b.cushion(s * 0.5, 0.42, 0.29, 0.98, 0.38, 0.18, 'leather', { color: '#b0713f', r: 0.08, puff: 0.9 });
      b.cushion(s * 1.03, 0.12, 0.02, 0.16, 0.48, 0.84, 'leather', { color: '#a5683a', r: 0.06 });
    }
  },
  woodchair(b, cover = '#2a2523') {
    for (const s of [-1, 1]) {
      b.rod([s * 0.31, 0, -0.3], [s * 0.3, 0.56, -0.32], 0.017, 'wood', { color: '#8d5630' });
      b.rod([s * 0.31, 0, 0.34], [s * 0.29, 0.8, 0.3], 0.016, 'wood', { color: '#8d5630' });
      b.pipe(
        [
          [s * 0.32, 0.56, -0.36],
          [s * 0.33, 0.55, 0],
          [s * 0.3, 0.52, 0.3],
        ],
        0.022,
        'wood',
        { color: '#8d5630' }
      );
    }
    b.at(0, 0.3, 0, 0, q => q.cushion(0, 0, -0.02, 0.56, 0.1, 0.56, cover === '#2a2523' ? 'leather' : 'fabric', { color: cover, r: 0.04 }));
    b.at(0, 0.42, 0.27, 0, q => q.cushion(0, 0, 0, 0.56, 0.42, 0.09, cover === '#2a2523' ? 'leather' : 'fabric', { color: cover, r: 0.04 }));
  },
  tanlounge(b) {
    THINGS.woodchair(b, '#a59b85');
  },
  clubchair(b) {
    legs(b, 0.4, 0.4, 0.42, 0.018, 'wood', '#a87447', 0.05);
    b.cushion(0, 0.42, -0.01, 0.5, 0.07, 0.47, 'fabric', { color: '#e6ddcb', r: 0.035 });
    shell(b, 0.27, -1.5, 1.5, 0.62, 0.77, 0.045, 'fabric', '#e6ddcb', 0.02, 0.25);
    for (const s of [-1, 1]) b.rod([s * 0.22, 0.44, 0.16], [s * 0.25, 0.66, 0.14], 0.014, 'wood', { color: '#a87447' });
  },

  cafetable(b) {
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + 0.78;
      b.rod([0, 0.05, 0], [Math.sin(a) * 0.28, 0.012, Math.cos(a) * 0.28], 0.018, 'black', { r2: 0.012 });
    }
    b.rod([0, 0.03, 0], [0, 0.72, 0], 0.024, 'black');
    b.disc(0, 0.74, 0, 0.36, 0.025, 'marble');
  },
  oaktable(b) {
    for (let i = 0; i < 3; i++) {
      const a = (i * PI * 2) / 3;
      b.rod([Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42], [Math.sin(a) * 0.3, 0.7, Math.cos(a) * 0.3], 0.025, 'wood', { color: PALE });
    }
    b.disc(0, 0.74, 0, 0.6, 0.035, 'wood', { color: '#d6a467', sides: 36 });
  },
  oaklong(b) {
    b.box(-1.25, 0.7, -0.45, 1.25, 0.74, 0.45, 'wood', { color: '#d6a467' });
    legs(b, 2.2, 0.7, 0.7, 0.028, 'white', '#eee7d8', 0.03);
  },
  hugewhite(b) {
    b.box(-2.6, 0.7, -0.42, 2.6, 0.76, 0.42, 'marble', { color: '#e7e0d3' });
    for (const x of [-2, 0, 2]) b.box(x - 0.09, 0, -0.26, x + 0.09, 0.7, 0.26, 'cement', { color: '#ded7ca' });
  },
  meettable(b) {
    b.box(-1.5, 0.71, -0.55, 1.5, 0.745, 0.55, 'wood', { color: '#d8bc93' });
    for (const s of [-1, 1]) {
      b.box(s * 1.0 - 0.03, 0, -0.35, s * 1.0 + 0.03, 0.71, 0.35, 'white', { color: '#e5dfd2' });
    }
    b.box(-0.2, 0.746, -0.06, 0.2, 0.752, 0.06, 'black', { color: '#4b4d4f' });
  },
  meetround(b) {
    b.disc(0, 0.74, 0, 0.56, 0.03, 'white', { color: '#f0ece2', sides: 32 });
    b.rod([0, 0.03, 0], [0, 0.71, 0], 0.045, 'white');
    b.disc(0, 0.025, 0, 0.32, 0.025, 'white');
  },
  clubtable(b) {
    const top = k => circle(0, 0, 1.58 * k, 48, 0, PI * 2, 0.84 * k);
    b.slab(top(1), 0.755, 'wood', { color: '#5f4326' });
    b.slab(top(0.97), 0.7, 'wood', { color: '#5a3820', up: false });
    b.band([...top(1), top(1)[0]].reverse(), 0.725, 0.755, 'wood', { color: '#5a3820' });
    const [low, high] = [top(0.97), top(1)];
    for (let i = 0; i < 48; i++) {
      const j = (i + 1) % 48;
      b.quad([low[j][0], 0.7, low[j][1]], [low[i][0], 0.7, low[i][1]], [high[i][0], 0.725, high[i][1]], [high[j][0], 0.725, high[j][1]], 'wood', { color: '#4e301b' });
    }
    b.at(
      0,
      0,
      0,
      0,
      q =>
        q.lathe(
          [
            [0.44, 0],
            [0.44, 0.7],
          ],
          'slats',
          { color: '#80532f', sides: 28 }
        ),
      [1.5, 1, 0.8]
    );
  },
  lowtable(b) {
    b.box(-0.6, 0.3, -0.4, 0.6, 0.36, 0.4, 'wood', { color: '#c98d50' });
    for (const x of [-0.53, 0.53]) for (const z of [-0.33, 0.33]) b.box(x - 0.035, 0, z - 0.035, x + 0.035, 0.3, z + 0.035, 'wood', { color: '#c98d50' });
  },
  lowround(b) {
    legs(b, 0.5, 0.5, 0.34, 0.02, 'wood', WALNUT, 0.05);
    b.disc(0, 0.38, 0, 0.45, 0.035, 'wood', { color: '#8d5630', sides: 32 });
  },
  sideboard(b) {
    b.box(-0.9, 0.2, -0.23, 0.9, 0.78, 0.23, 'wood', { color: TEAK });
    for (let i = 0; i < 4; i++) {
      const y = 0.23 + i * 0.135;
      b.box(-0.87, y, -0.245, -0.02, y + 0.125, -0.23, 'wood', { color: '#a3683d' });
      b.quad([-0.2, y + 0.095, -0.262], [-0.7, y + 0.095, -0.262], [-0.62, y + 0.122, -0.246], [-0.28, y + 0.122, -0.246], 'wood', { color: '#7d4a28' });
    }
    b.box(0.02, 0.23, -0.245, 0.87, 0.75, -0.23, 'wood', { color: '#a3683d' });
    for (const x of [-0.7, 0.7]) for (const z of [-0.15, 0.15]) b.rod([x, 0, z], [x * 1.0, 0.2, z], 0.02, 'wood', { r2: 0.035, color: '#a0561f' });
  },
  tablelamp(b) {
    for (let i = 0; i < 3; i++) {
      const a = (i * PI * 2) / 3;
      b.rod([Math.sin(a) * 0.1, 0, Math.cos(a) * 0.1], [Math.sin(a) * 0.06, 0.42, Math.cos(a) * 0.06], 0.009, 'wood', { color: WALNUT });
    }
    b.lathe(
      [
        [0.07, 0.12],
        [0.075, 0.2],
        [0.075, 0.38],
        [0.07, 0.42],
      ],
      'glow',
      { color: '#ffe2b0', sides: 16 }
    );
  },

  globe(b) {
    b.lathe(
      Array.from({ length: 13 }, (_, i) => {
        const a = -PI * 0.44 + (i / 12) * PI * 0.94;
        return [Math.max(0.02, Math.cos(a) * 0.46), Math.sin(a) * 0.44];
      }),
      'rattan',
      { sides: 28 }
    );
    b.ball(0, -0.02, 0, 0.1, 'glow', { color: '#ffd9a0' });
    b.rod([0, 0.43, 0], [0, 13, 0], 0.004, 'black', { sides: 3 });
  },
  dome(b) {
    const R = 0.43;
    b.lathe(
      Array.from({ length: 8 }, (_, i) => {
        const a = ((i / 7) * PI) / 2;
        return [Math.max(0.03, Math.cos(a) * R), Math.sin(a) * R * 0.72];
      }),
      'velvet',
      { color: '#2e3430', sides: 32, wave: a => 1 + 0.018 * Math.cos(a * 16) }
    );
    b.lathe(
      Array.from({ length: 8 }, (_, i) => {
        const a = PI / 2 - ((i / 7) * PI) / 2;
        return [Math.max(0.02, Math.cos(a) * R * 0.97), Math.sin(a) * R * 0.7];
      }),
      'white',
      { color: '#e8d7b6', sides: 32 }
    );
    b.ball(0, 0.08, 0, 0.07, 'glow', { color: '#ffe0b0' });
    b.rod([0, 0.3, 0], [0, 2.4, 0], 0.004, 'black', { sides: 3 });
  },
  sagedome(b) {
    b.lathe(
      [
        [0.34, 0],
        [0.33, 0.12],
        [0.26, 0.27],
        [0.1, 0.33],
        [0.02, 0.34],
      ],
      'gloss',
      { color: '#8b957d', sides: 28 }
    );
    b.lathe(
      [
        [0.02, 0.32],
        [0.24, 0.25],
        [0.32, 0.1],
        [0.33, 0],
      ],
      'white',
      { color: '#f1e8d2', sides: 28 }
    );
    b.ball(0, 0.1, 0, 0.07, 'glow', { color: '#ffe2b8' });
    b.rod([0, 0.34, 0], [0, 2, 0], 0.004, 'black', { sides: 3 });
  },
  amber(b) {
    b.ball(0, 0, 0, 0.15, 'glow', { color: '#ee8a22', sides: 18, rings: 12 });
    b.lathe(
      [
        [0.152, 0.0],
        [0.14, 0.06],
        [0.09, 0.125],
        [0.03, 0.152],
      ],
      'glow',
      { sides: 18, color: '#c4561a' }
    );
    b.rod([0, 0.15, 0], [0, 1.6, 0], 0.004, 'black', { sides: 3 });
  },
  cone(b) {
    b.lathe(
      [
        [0.62, 0],
        [0.12, 0.36],
        [0.02, 0.37],
      ],
      'fabric',
      { color: '#ead9b4', sides: 32 }
    );
    b.lathe(
      [
        [0.02, 0.355],
        [0.11, 0.35],
        [0.6, 0],
      ],
      'glow',
      { color: '#ffdfa6', sides: 32 }
    );
    b.rod([0, 0.37, 0], [0, 1.6, 0], 0.004, 'black', { sides: 3 });
  },
  bulb(b) {
    b.ball(0, 0, 0, 0.042, 'glow', { color: '#ffd9a0', sides: 10, rings: 6 });
    b.rod([0, 0.04, 0], [0, 0.12, 0], 0.02, 'black', { sides: 6 });
  },

  ficus(b) {
    pot(b, 0.3, 0.46, 'ceramic', '#d8cdb8');
    stem(b, 0, 0.4, 0, 1.6, 0.028, 3, (q, t) => {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + t * 9,
          e = 0.35 + 0.5 * hash(i, (t * 50) | 0);
        if (t < 0.35) continue;
        b.leaf(q, [Math.sin(a), e, Math.cos(a)], 0.36 + 0.12 * hash(i, 7), 0.24, 0.5, i % 4 ? '#3f6b33' : '#5b863f');
      }
    });
    stem(b, 0.06, 0.4, 0.04, 1.25, 0.022, 11, (q, t) => {
      for (let i = 0; i < 6; i++) {
        const a = i * 2.4 + t * 5;
        if (t > 0.3) b.leaf(q, [Math.sin(a), 0.4, Math.cos(a)], 0.36, 0.22, 0.55, i % 3 ? '#3a6430' : '#527d3b');
      }
    });
  },
  dracaena(b) {
    pot(b, 0.26, 0.42, 'ceramic', '#b9785a');
    for (const [x, z, h, s] of [
      [0, 0, 1.15, 2],
      [0.08, 0.05, 0.8, 7],
      [-0.07, 0.03, 0.5, 5],
    ]) {
      const q = stem(b, x, 0.38, z, h, 0.02, s);
      b.at(q[0], q[1], q[2], 0, k => tuft(k, 0, 24, 0.52, 0.045, 0.9, 0.75, s));
    }
  },
  fern(b) {
    pot(b, 0.22, 0.34, 'ceramic', '#e4dccb');
    tuft(b, 0.32, 46, 0.56, 0.07, 0.9, 1.1, 21);
  },
  philo(b) {
    pot(b, 0.24, 0.36, 'ceramic', '#e9e1d0');
    tuft(b, 0.34, 18, 0.46, 0.2, 1.1, 0.6, 33, '#4c7436');
    tuft(b, 0.34, 6, 0.34, 0.17, 1.2, 0.4, 35, '#8c5a45');
  },
  snake(b) {
    pot(b, 0.2, 0.32, 'ceramic', '#c98f6d');
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4;
      b.leaf(
        [Math.sin(a) * 0.08, 0.3, Math.cos(a) * 0.08],
        [Math.sin(a) * 0.16, 1, Math.cos(a) * 0.16],
        0.5 + 0.4 * hash(i, 2),
        0.07,
        0.04,
        i % 2 ? '#54713f' : '#87995a'
      );
    }
  },
  cactus(b) {
    pot(b, 0.32, 0.4, 'ceramic', '#c1552f');
    for (const [x, z, h, a] of [
      [0, 0, 2.0, 0],
      [0.14, 0.02, 1.5, 1],
      [-0.13, 0.05, 1.7, 2],
      [0.02, -0.13, 1.25, 3],
      [-0.06, 0.15, 0.9, 4],
    ])
      b.at(x, 0.34, z, a, q =>
        q.lathe(
          [
            [0.05, 0],
            [0.07, h * 0.3],
            [0.075, h * 0.8],
            [0.055, h * 0.96],
            [1e-6, h],
          ],
          'leaf',
          { color: '#567a48', sides: 20, wave: g => 1 + 0.16 * Math.cos(g * 5) }
        )
      );
  },
  vine(b) {
    for (let k = 0; k < 4; k++) {
      let p = [(k - 1.5) * 0.16, 0, 0];
      for (let i = 0; i < 9 + k * 2; i++) {
        const q = [p[0] + (hash(i, k) - 0.5) * 0.05, p[1] - 0.13, p[2] + (hash(i, k + 9) - 0.5) * 0.05];
        b.rod(p, q, 0.004, 'bark', { sides: 3 });
        b.leaf(q, [hash(i, k + 3) - 0.5, -0.35, hash(i, k + 4) - 0.5], 0.12, 0.085, 0.5, hash(i, k + 5) > 0.72 ? '#a8703c' : '#5c7d3c');
        p = q;
      }
    }
  },
  ledgefern(b) {
    tuft(b, 0, 34, 0.5, 0.075, 0.7, 1.35, 41, null);
  },
  tree(b) {
    for (const [x, z, h, s] of [
      [0, 0, 3.4, 13],
      [0.35, 0.2, 2.9, 17],
      [-0.32, 0.15, 3.1, 19],
      [0.05, -0.36, 2.6, 23],
    ])
      stem(b, x, 0, z, h, 0.05, s, (q, t) => {
        if (t < 0.35) return;
        for (let i = 0; i < 15; i++) {
          const a = i * 2.4 + t * 7 + s,
            r = 0.5 + 0.6 * hash(i, s),
            d = [Math.sin(a), 0.25 + 0.5 * hash(i, s + 1), Math.cos(a)],
            e = [q[0] + d[0] * r, q[1] + d[1] * r * 0.6, q[2] + d[2] * r];
          b.rod(q, e, 0.008, 'bark', { sides: 3 });
          for (let j = 0; j < 9; j++) {
            const g = j / 8,
              w = a + (j % 2 ? 1 : -1) * 1.1;
            b.leaf(
              [q[0] + (e[0] - q[0]) * g, q[1] + (e[1] - q[1]) * g, q[2] + (e[2] - q[2]) * g],
              [Math.sin(w), -0.1, Math.cos(w)],
              0.2,
              0.055,
              0.9,
              j % 3 ? '#38602f' : '#4e7a3c'
            );
          }
        }
      });
  },
  bushes(b) {
    for (let k = 0; k < 7; k++)
      b.at((hash(k, 1) - 0.5) * 1.1, 0, (hash(k, 2) - 0.5) * 0.6, k, q => tuft(q, 0, 16, 0.4, k % 3 ? 0.1 : 0.16, 1, 0.9, k * 7, k % 4 === 1 ? '#6b4a4e' : null));
  },
  olive(b) {
    b.lathe(
      [
        [0.2, 0],
        [0.26, 0.12],
        [0.29, 0.34],
        [0.24, 0.48],
        [0.27, 0.52],
        [0.23, 0.52],
        [0.22, 0.46],
      ],
      'ceramic',
      { color: ['#c79a72', '#365044'][0], sides: 20 }
    );
    stem(b, 0, 0.46, 0, 0.7, 0.022, 51, (q, t) => {
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4 + t * 9;
        b.rod(q, [q[0] + Math.sin(a) * 0.26, q[1] + 0.2, q[2] + Math.cos(a) * 0.26], 0.004, 'bark', { sides: 3 });
        for (let j = 1; j < 4; j++)
          b.leaf([q[0] + Math.sin(a) * 0.09 * j, q[1] + 0.07 * j, q[2] + Math.cos(a) * 0.09 * j], [Math.sin(a + j), 0.6, Math.cos(a + j)], 0.1, 0.022, 0.2, '#7f9070');
      }
    });
  },

  espresso(b) {
    b.box(-0.5, 0, -0.28, 0.5, 0.1, 0.28, 'steel');
    b.box(-0.5, 0.1, 0.02, 0.5, 0.46, 0.28, 'gloss');
    b.box(-0.52, 0.4, -0.24, 0.52, 0.5, 0.28, 'gloss');
    for (const x of [-0.3, 0, 0.3]) {
      b.rod([x, 0.4, -0.13], [x, 0.32, -0.13], 0.036, 'steel', { sides: 12, caps: true });
      b.rod([x, 0.335, -0.13], [x, 0.325, -0.33], 0.014, 'black');
    }
    for (const s of [-1, 1])
      b.pipe(
        [
          [s * 0.46, 0.4, -0.2],
          [s * 0.48, 0.22, -0.24],
          [s * 0.46, 0.14, -0.24],
        ],
        0.008,
        'steel'
      );
    for (let i = 0; i < 9; i++)
      for (const z of [-0.1, 0, 0.1])
        b.at(-0.42 + i * 0.105, 0.5, z, 0, q =>
          q.lathe(
            [
              [0.026, 0],
              [0.038, 0.06],
              [0.034, 0.06],
              [0.024, 0.01],
            ],
            'ceramic',
            { sides: 10 }
          )
        );
  },
  grinder(b) {
    b.box(-0.09, 0, -0.14, 0.09, 0.4, 0.1, 'gloss');
    b.lathe(
      [
        [0.05, 0.4],
        [0.09, 0.6],
        [0.085, 0.62],
        [1e-6, 0.62],
      ],
      'gloss',
      { color: '#4a3a2c', sides: 16 }
    );
    b.box(-0.05, 0.3, -0.15, 0.05, 0.37, -0.14, 'glow', { color: '#bfe0ff' });
  },
  till(b) {
    b.box(-0.1, 0, -0.08, 0.1, 0.02, 0.08, 'black');
    b.rod([0, 0.02, 0], [0, 0.2, 0.02], 0.014, 'black');
    b.quad([-0.14, 0.16, -0.03], [-0.14, 0.34, 0.05], [0.14, 0.34, 0.05], [0.14, 0.16, -0.03], 'black');
    b.quad([0.13, 0.17, -0.035], [-0.13, 0.17, -0.035], [-0.13, 0.33, 0.036], [0.13, 0.33, 0.036], 'glow', { color: '#a9c4d8' });
  },
  cups(b) {
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 2; k++)
        b.at(-0.15 + i * 0.1, 0, k * 0.1, 0, q =>
          q.lathe(
            [
              [0.03, 0],
              [0.042, 0.11],
              [0.045, 0.11],
              [0.045, 0.32 - 0.04 * ((i + k) % 3)],
              [1e-6, 0.32 - 0.04 * ((i + k) % 3)],
            ],
            'ceramic',
            { color: i % 2 ? '#ece6da' : '#b08a62', sides: 12 }
          )
        );
  },
  croissant(b) {
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.3,
        r = 0.042 * (1 - Math.abs(i) * 0.16);
      b.ball(Math.sin(a) * 0.085, r * 0.9, Math.cos(a) * 0.085 - 0.085, [r * 0.8, r, r], 'wood', { color: i % 2 ? '#c07a34' : '#d8974c', sides: 8, rings: 5 });
    }
  },
  bun(b) {
    b.ball(0, 0.025, 0, [0.05, 0.032, 0.05], 'wood', { color: '#cf9148', sides: 10, rings: 5 });
  },


  kettlebell(b) {
    b.ball(0, 0.11, 0, 0.1, 'rubber', { sides: 12, color: '#232426' });
    b.pipe(
      [
        [-0.055, 0.17, 0],
        [-0.06, 0.25, 0],
        [0.06, 0.25, 0],
        [0.055, 0.17, 0],
      ],
      0.015,
      'steel'
    );
  },
  gymball(b) {
    b.ball(0, 0.18, 0, 0.18, 'rubber', { color: '#2c2d2f', sides: 18, rings: 12 });
  },
  mat(b) {
    b.box(-0.31, 0, -0.9, 0.31, 0.012, 0.9, 'rubber', { color: '#5d6d66' });
  },
  towels(b) {
    for (let i = 0; i < 4; i++)
      b.rod([-0.2, 0.06 + (i > 2 ? 0.1 : 0), i > 2 ? 0 : (i - 1) * 0.12], [0.2, 0.06 + (i > 2 ? 0.1 : 0), i > 2 ? 0 : (i - 1) * 0.12], 0.058, 'fabric', {
        sides: 12,
        caps: true,
        color: '#e6dfd1',
      });
  },
  stones(b) {
    b.box(-0.35, 0, -0.25, 0.35, 0.75, 0.25, 'black');
    for (let i = 0; i < 26; i++)
      b.ball(-0.28 + 0.56 * hash(i, 1), 0.78 + 0.06 * hash(i, 3), -0.18 + 0.36 * hash(i, 2), 0.06 + 0.03 * hash(i, 4), 'cement', {
        color: '#5a5550',
        sides: 7,
        rings: 5,
      });
  },

  redchair(b, paint = '#c8331f') {
    for (const s of [-1, 1]) {
      b.pipe(
        [
          [s * 0.25, 0, -0.23],
          [s * 0.25, 0.64, -0.22],
          [s * 0.25, 0.64, 0.2],
          [s * 0.24, 0, 0.26],
        ],
        0.012,
        'gloss',
        { color: paint }
      );
    }
    b.box(-0.24, 0.43, -0.22, 0.24, 0.45, 0.22, 'gloss', { color: paint });
    for (let i = 0; i < 9; i++) b.rod([-0.22 + i * 0.055, 0.45, 0.21], [-0.24 + i * 0.06, 0.8, 0.27], 0.006, 'gloss', { color: paint, sides: 4 });
    b.rod([-0.25, 0.81, 0.27], [0.25, 0.81, 0.27], 0.013, 'gloss', { color: paint });
  },
  wicker(b) {
    legs(b, 0.42, 0.42, 0.42, 0.018, 'rattan', '#d0a565', 0.05);
    b.disc(0, 0.45, 0, 0.26, 0.04, 'rattan', { color: '#d6ab6c' });
    shell(b, 0.27, -1.75, 1.75, 0.45, 0.78, 0.02, 'rattan', '#d0a565', 0.04, 0.27);
  },
  mosaictable(b) {
    b.box(-0.35, 0.72, -0.35, 0.35, 0.75, 0.35, 'terrazzo', { color: '#b9a08c' });
    legs(b, 0.5, 0.5, 0.72, 0.02, 'white', '#e9e3d6');
  },

  barstool(b) {
    const W = '#6f3f22';
    legs(b, 0.34, 0.34, 0.72, 0.015, 'wood', W, 0.06);
    b.cushion(0, 0.72, 0, 0.42, 0.06, 0.4, 'leather', { color: '#5a3a28', r: 0.03 });
    for (const z of [-0.2, 0.2]) b.rod([-0.21, 0.26, z], [0.21, 0.26, z], 0.01, 'wood', { color: W });
    for (const s of [-1, 1]) b.rod([s * 0.17, 0.74, 0.17], [s * 0.18, 1.02, 0.21], 0.014, 'wood', { color: W });
    shell(b, 0.24, -0.95, 0.95, 0.94, 1.1, 0.02, 'wood', W, 0.01, 0.21);
  },
  canechair(b) {
    for (const s of [-1, 1])
      b.pipe(
        [
          [s * 0.22, 0.86, 0.26],
          [s * 0.22, 0.46, 0.2],
          [s * 0.22, 0.46, -0.22],
          [s * 0.22, 0.013, -0.22],
          [s * 0.22, 0.013, 0.24],
        ],
        0.0125,
        'steel',
        { color: '#c9cccd' }
      );
    b.rod([-0.22, 0.013, 0.24], [0.22, 0.013, 0.24], 0.0125, 'steel', { color: '#c9cccd' });
    b.box(-0.23, 0.45, -0.23, 0.23, 0.48, 0.21, 'wood', { color: '#221d1a' });
    b.quad([-0.19, 0.483, 0.17], [0.19, 0.483, 0.17], [0.19, 0.483, -0.19], [-0.19, 0.483, -0.19], 'rattan', { color: '#d9b67e' });
    b.box(-0.23, 0.62, 0.225, 0.23, 0.9, 0.25, 'wood', { color: '#221d1a', skip: 'zZ' });
    for (const [y0, y1] of [
      [0.62, 0.65],
      [0.87, 0.9],
    ])
      b.box(-0.23, y0, 0.225, 0.23, y1, 0.25, 'wood', { color: '#221d1a' });
    b.quad([-0.22, 0.65, 0.238], [0.22, 0.65, 0.238], [0.22, 0.87, 0.238], [-0.22, 0.87, 0.238], 'rattan', { color: '#d9b67e' });
  },
  blackchair(b) {
    legs(b, 0.42, 0.4, 0.42, 0.018, 'wood', '#2b211c', 0.05);
    b.cushion(0, 0.4, -0.02, 0.52, 0.1, 0.5, 'velvet', { color: '#2b2e2d', r: 0.045 });
    shell(b, 0.27, -1.5, 1.5, 0.44, 0.84, 0.035, 'velvet', '#2b2e2d', 0.05, 0.25, 0.24);
  },
  tanchair(b) {
    for (const a of [0.78, 2.36, 3.93, 5.5]) b.rod([0, 0.4, 0], [Math.sin(a) * 0.33, 0, Math.cos(a) * 0.33], 0.02, 'wood', { r2: 0.014, color: '#1f1d1b' });
    b.cushion(0, 0.4, -0.02, 0.48, 0.07, 0.46, 'leather', { color: '#9b5a2c', r: 0.03 });
    shell(b, 0.25, -1.25, 1.25, 0.43, 0.82, 0.02, 'leather', '#9b5a2c', 0.07, 0.24, 0.2);
  },
  plychair(b) {
    const W = '#7a3b1c';
    for (const s of [-1, 1]) {
      b.pipe(
        [
          [s * 0.24, 0, -0.26],
          [s * 0.22, 0.36, -0.2],
          [s * 0.2, 0.37, 0.1],
          [s * 0.25, 0, 0.26],
        ],
        0.018,
        'wood',
        { color: W, sides: 5 }
      );
    }
    b.cushion(0, 0.37, -0.03, 0.55, 0.022, 0.5, 'wood', { color: W, r: 0.01, puff: 0.2 });
    b.rod([0, 0.37, 0.1], [0, 0.55, 0.28], 0.024, 'wood', { color: W });
    b.at(0, 0.5, 0.27, 0, q => q.cushion(0, 0, 0, 0.54, 0.27, 0.022, 'wood', { color: W, r: 0.01, puff: 0.3 }));
  },
  tuftsofa(b) {
    const G = '#6a7424';
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.21;
      b.at(Math.sin(a) * 1.9, 0, Math.cos(a) * 1.9 - 1.9, -a, q => {
        q.cushion(0, 0.05, -0.12, 0.4, 0.37, 0.88, 'velvet', { color: G, r: 0.13, puff: 1 });
        q.cushion(0, 0.36, 0.26, 0.4, 0.38, 0.32, 'velvet', { color: '#747f2a', r: 0.15, puff: 1 });
      });
    }
  },
  canetable(b) {
    b.at(0, 0, 0, 0, q => {
      q.box(-1.15, 0.71, -0.42, 1.15, 0.745, 0.42, 'wood', { color: '#c79a63' });
      for (const s of [-1, 1]) q.at(s * 0.62, 0, 0, 0, k => k.lathe([[0.22, 0], [0.22, 0.71]], 'slats', { color: '#b98a54', sides: 18 }));
    });
  },
  longtable(b) {
    b.box(-3, 0.71, -0.55, 3, 0.75, 0.55, 'wood', { color: '#8d5630' });
    for (const x of [-1.9, 1.9])
      b.at(x, 0, 0, 0, q =>
        q.lathe(
          [
            [0.36, 0],
            [0.24, 0.71],
          ],
          'cement',
          { color: '#cfc4b4', sides: 24 }
        )
      );
  },
  dinner(b) {
    b.box(-0.8, 0.72, -0.4, 0.8, 0.75, 0.4, 'wood', { color: '#7b4a2b' });
    for (const x of [-0.42, 0.42]) {
      b.disc(x, 0.02, 0, 0.24, 0.02, 'steel', { color: '#8c8f90', sides: 24 });
      b.rod([x, 0.02, 0], [x, 0.72, 0], 0.045, 'black', { sides: 12 });
    }
  },
  branch(b) {
    b.rod([-0.62, 0.06, 0], [0.62, 0.06, 0], 0.008, 'white', { sides: 5 });
    for (let i = 0; i < 5; i++) {
      const x = -0.56 + i * 0.28;
      b.at(x, 0, 0, 0, q => {
        q.lathe(
          [
            [0.03, 0],
            [0.03, 0.12],
            [0.004, 0.125],
          ],
          'white',
          { sides: 10 }
        );
        q.disc(0, 0.004, 0, 0.026, 0.003, 'glow', { color: '#ffe9c8', sides: 10 });
      });
    }
    for (const x of [-0.4, 0.4]) b.rod([x, 0.06, 0], [0, 0.72, 0], 0.003, 'black', { sides: 3 });
    b.rod([0, 0.72, 0], [0, 0.92, 0], 0.012, 'white', { sides: 5 });
  },
  cylinder(b) {
    b.lathe(
      [
        [0.125, 0],
        [0.125, 0.52],
        [0.02, 0.525],
      ],
      'fabric',
      { color: '#efe7d8', sides: 24 }
    );
    b.disc(0, 0.03, 0, 0.118, 0.004, 'glow', { color: '#ffe2b6', sides: 20 });
    b.rod([0, 0.52, 0], [0, 1.3, 0], 0.004, 'black', { sides: 3 });
  },
  cube(b) {
    b.box(-0.07, 0, -0.07, 0.07, 0.15, 0.07, 'glow', { color: '#ffd79a' });
    for (const y of [-0.004, 0.147]) b.box(-0.074, y, -0.074, 0.074, y + 0.008, 0.074, 'wood', { color: '#c8a06a' });
    b.rod([0, 0.15, 0], [0, 1.1, 0], 0.003, 'black', { sides: 3 });
  },
  rings(b) {
    for (const [r, y, h, c] of [
      [0.52, 0.26, 0.11, '#1c1210'],
      [0.6, 0.12, 0.12, '#2a1512'],
      [0.46, 0.02, 0.1, '#a5281a'],
    ]) {
      b.at(0, y, 0, 0, q => q.lathe([[r * 0.97, 0], [r, h * 0.3], [r, h * 0.8], [r * 0.95, h]], 'gloss', { color: c, sides: 36 }));
      b.disc(0, y + h * 0.9, 0, r * 0.96, 0.01, 'gloss', { color: c, sides: 36 });
    }
    b.disc(0, 0.035, 0, 0.44, 0.012, 'glow', { color: '#ff6a3c', sides: 30 });
    b.rod([0, 0.37, 0], [0, 1.45, 0], 0.01, 'black', { sides: 5 });
  },

  blocktable(b) {
    b.box(-0.6, 0.02, -0.32, 0.6, 0.36, 0.32, 'white', { color: '#f1efea' });
  },
  whitetable(b) {
    b.lathe(
      [
        [0.34, 0],
        [0.24, 0.16],
        [0.2, 0.5],
        [0.3, 0.7],
      ],
      'white',
      { color: '#efede7', sides: 28 }
    );
    b.disc(0, 0.75, 0, 0.62, 0.05, 'white', { color: '#f4f2ec', sides: 36 });
  },
  whitestool(b) {
    b.lathe(
      [
        [0.19, 0],
        [0.2, 0.02],
        [0.2, 0.43],
        [0.185, 0.45],
        [1e-6, 0.45],
      ],
      'white',
      { color: '#ece9e2', sides: 20 }
    );
    b.box(-0.05, 0.33, -0.204, 0.05, 0.355, -0.196, 'black', { color: '#3a3936' });
  },
  teaktable(b) {
    b.box(-0.95, 0.7, -0.45, 0.95, 0.74, 0.45, 'wood', { color: '#c79558' });
    legs(b, 1.7, 0.74, 0.7, 0.028, 'wood', '#c08c50', 0.02);
  },
  roundred(b) {
    b.disc(0, 0.75, 0, 0.5, 0.03, 'marble', { color: '#d9d4c9', sides: 32 });
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + 0.78;
      b.rod([0, 0.36, 0], [Math.sin(a) * 0.36, 0, Math.cos(a) * 0.36], 0.022, 'wood', { color: '#b7793f' });
    }
    b.rod([0, 0.3, 0], [0, 0.73, 0], 0.028, 'wood', { color: '#b7793f' });
  },
  orangechair(b) {
    THINGS.redchair(b, '#d8702f');
  },
  greenchair(b) {
    THINGS.redchair(b, '#4c6a55');
  },
  sling(b, cloth = '#4f8272') {
    const W = '#9a5a30';
    for (const s of [-1, 1]) {
      b.rod([s * 0.29, 0.02, -0.42], [s * 0.29, 0.62, 0.44], 0.016, 'wood', { color: W });
      b.rod([s * 0.26, 0.3, -0.46], [s * 0.26, 0.02, 0.34], 0.016, 'wood', { color: W });
      b.rod([s * 0.31, 0.44, -0.32], [s * 0.31, 0.46, 0.24], 0.018, 'wood', { color: W });
    }
    const P = [
      [0.34, -0.44],
      [0.25, -0.2],
      [0.22, 0],
      [0.34, 0.2],
      [0.78, 0.46],
    ];
    for (let i = 1; i < P.length; i++) {
      const [a, c] = [P[i - 1], P[i]];
      b.quad([-0.25, a[0], a[1]], [-0.25, c[0], c[1]], [0.25, c[0], c[1]], [0.25, a[0], a[1]], 'fabric', { color: cloth });
      b.quad([0.25, a[0] - 0.008, a[1]], [0.25, c[0] - 0.008, c[1]], [-0.25, c[0] - 0.008, c[1]], [-0.25, a[0] - 0.008, a[1]], 'fabric', { color: cloth });
    }
  },
  slingred(b) {
    THINGS.sling(b, '#cf4a24');
  },
  jar(b) {
    b.lathe(
      [
        [0.16, 0],
        [0.3, 0.3],
        [0.38, 0.68],
        [0.34, 0.95],
        [0.21, 1.1],
        [0.26, 1.15],
        [0.26, 1.2],
        [0.2, 1.2],
        [0.17, 1.08],
      ],
      'ceramic',
      { color: '#c99a6d', sides: 24 }
    );
    b.disc(0, 1.12, 0, 0.18, 0.02, 'bark', { color: '#3a2b20' });
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4;
      b.leaf([Math.sin(a) * 0.06, 1.12, Math.cos(a) * 0.06], [Math.sin(a) * 0.4, 1, Math.cos(a) * 0.4], 0.34 + 0.2 * hash(i, 4), 0.05, 0.3, i % 2 ? '#8b9a6a' : '#6f8150');
    }
  },
  clayplant(b) {
    b.lathe(
      [
        [0.18, 0],
        [0.27, 0.42],
        [0.3, 0.43],
        [0.3, 0.5],
        [0.26, 0.5],
      ],
      'ceramic',
      { color: '#bb6a3e', sides: 20 }
    );
    b.disc(0, 0.46, 0, 0.26, 0.02, 'bark', { color: '#3a2b20' });
    tuft(b, 0.44, 34, 0.6, 0.05, 1, 0.7, 63);
  },
  lantern(b) {
    b.rod([0, 0.26, 0], [0, 0.72, 0], 0.005, 'black', { sides: 4 });
    b.lathe(
      [
        [0.1, 0.02],
        [0.13, 0.05],
        [0.07, 0.12],
        [0.08, 0.2],
        [0.03, 0.27],
      ],
      'steel',
      { color: '#9fa19f', sides: 16 }
    );
    b.ball(0, 0, 0, [0.075, 0.07, 0.075], 'glow', { color: '#ffe3b4', sides: 12, rings: 6 });
  },
  grass(b) {
    tuft(b, 0, 40, 0.75, 0.025, 1.1, 0.8, 71, '#8d9a5a');
  },
  bougain(b) {
    for (let k = 0; k < 9; k++)
      b.at((hash(k, 1) - 0.5) * 1.5, (hash(k, 2) - 0.5) * 0.9, -0.06 - hash(k, 3) * 0.16, k, q => tuft(q, 0, 13, 0.3, 0.11, 0.7, 1, k * 5, ['#a02a6e', '#b63c82', '#4c6b35', '#8a2360'][k % 4]));
  },
  locker(b) {
    b.box(-0.4, 0, -0.235, 0.4, 2.05, 0.24, 'dark', { color: '#3d4041' });
    for (const x of [-0.4, 0])
      for (let r = 0; r < 5; r++) {
        const y = 0.07 + r * 0.394;
        b.box(x + 0.004, y, -0.25, x + 0.396, y + 0.387, -0.235, 'dark', { color: '#55585a', skip: 'Z' });
        b.box(x + 0.315, y + 0.17, -0.266, x + 0.345, y + 0.2, -0.25, 'black', { color: '#111213', skip: 'Z' });
        b.box(x + 0.02, y + 0.345, -0.253, x + 0.075, y + 0.37, -0.25, 'white', { color: '#e9e9e4', skip: 'Z' });
      }
  },
  cabinet(b) {
    b.box(-0.4, 0, -0.22, 0.4, 2.05, 0.24, 'wood', { color: OAK });
    for (const x of [-0.4, 0])
      for (const [y0, y1] of [
        [0.08, 1.0],
        [1.01, 1.98],
      ]) {
        b.box(x + 0.004, y0, -0.24, x + 0.396, y1, -0.22, 'dark', { color: '#69726d', skip: 'Z' });
        b.box(x + (x ? 0.03 : 0.345), (y0 + y1) / 2, -0.256, x + (x ? 0.055 : 0.37), (y0 + y1) / 2 + 0.025, -0.24, 'black', { skip: 'Z' });
      }
  },
  pod(b) {
    const C = '#ddd5c6';
    for (const x of [-0.78, 0.78]) for (const z of [-0.36, 0.36]) b.rod([x, 0, z], [x, 0.14, z], 0.013, 'steel', { sides: 6 });
    b.box(-0.85, 0.13, -0.42, 0.85, 0.2, 0.44, 'steel', { color: '#b9bcbc' });
    for (const s of [-1, 1]) b.cushion(s * 0.37, 0.2, -0.04, 0.72, 0.26, 0.74, 'fabric', { color: C, r: 0.07, puff: 0.8 });
    for (let i = 0; i < 6; i++) {
      const y = 0.24 + i * 0.185;
      b.cushion(0, y, 0.39, 1.72, 0.18, 0.1, 'fabric', { color: C, r: 0.045, fine: 3 });
      for (const s of [-1, 1]) b.at(s * 0.81, y, 0, PI / 2, q => q.cushion(0, 0, 0, 0.84, 0.18, 0.1, 'fabric', { color: C, r: 0.045, fine: 3 }));
    }
  },
  swivel(b) {
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + 0.78;
      b.rod([0, 0.07, 0], [Math.sin(a) * 0.32, 0.015, Math.cos(a) * 0.32], 0.018, 'steel', { r2: 0.011 });
    }
    b.rod([0, 0.05, 0], [0, 0.38, 0], 0.024, 'steel');
    b.cushion(0, 0.38, -0.02, 0.56, 0.08, 0.52, 'fabric', { color: '#d8cfbd', r: 0.035 });
    shell(b, 0.31, -1.5, 1.5, 0.42, 0.72, 0.03, 'white', '#efeae0', 0.05, 0.28);
    shell(b, 0.34, -1.6, 1.6, 0.68, 0.76, 0.05, 'white', '#efeae0', 0.02, 0.31);
  },
  floorbox(b) {
    b.disc(0, 0.012, 0, 0.16, 0.012, 'steel', { color: '#8f9292', sides: 20 });
    for (const r of [0.05, 0.09, 0.13]) b.disc(0, 0.0135, 0, r, 0.002, 'steel', { color: r === 0.09 ? '#6f7272' : '#9b9e9e', sides: 16 });
  },
  pothos(b) {
    b.box(-0.68, 0, -0.17, 0.68, 0.84, 0.17, 'white', { color: '#e4ddcf' });
    b.box(-0.64, 0.8, -0.13, 0.64, 0.845, 0.13, 'bark', { color: '#3a2b20' });
    for (let i = 0; i < 74; i++) {
      const x = -0.62 + 1.24 * hash(i, 1),
        z = (hash(i, 2) - 0.5) * 0.26,
        a = hash(i, 3) * 6.28,
        out = hash(i, 5) > 0.72;
      b.leaf([x, 0.84 + 0.12 * hash(i, 6) * (out ? 0 : 1), z], [Math.sin(a) * (out ? 1 : 0.7), out ? 0.3 : 0.9, Math.cos(a) * (out ? 1 : 0.7)], 0.2 + 0.16 * hash(i, 4), 0.12, out ? 1.7 : 0.7, ['#4f7a34', '#5f8c3d', '#3f6a2d', '#7ba04c'][i % 4]);
    }
  },
  bed(b) {
    for (let i = 0; i < 96; i++) {
      const x = -0.5 + hash(i, 1),
        z = (hash(i, 2) - 0.5) * 0.34,
        a = hash(i, 3) * 6.28;
      b.leaf([x, 0, z], [Math.sin(a) * 0.45, 1, Math.cos(a) * 0.45], 0.34 + 0.34 * hash(i, 4), 0.045, 0.7, ['#3a5f2c', '#4b7237', '#2f5226', '#66863f'][i % 4]);
    }
  },
  linelamp(b) {
    b.rod([0, 0, 0], [0, 0.7, 0], 0.013, 'gloss', { color: '#f2efe8', sides: 8 });
    b.disc(0, 0.012, 0, 0.09, 0.012, 'gloss', { color: '#f2efe8', sides: 20 });
    b.box(-0.66, 0.7, -0.05, 0.66, 0.73, 0.05, 'gloss', { color: '#f2efe8' });
    for (const s of [-1, 1]) b.box(s > 0 ? 0.64 : -0.68, 0.655, -0.05, s > 0 ? 0.68 : -0.64, 0.73, 0.05, 'gloss', { color: '#f2efe8' });
    b.quad([-0.62, 0.698, -0.04], [0.62, 0.698, -0.04], [0.62, 0.698, 0.04], [-0.62, 0.698, 0.04], 'glow', { color: '#fff3df' });
  },
  roofsofa(b) {
    const W = '#e7e3d8',
      G = '#99a57e';
    legs(b, 1.96, 0.66, 0.24, 0.018, 'white', W, 0.04);
    b.box(-1.08, 0.24, -0.4, 1.08, 0.28, 0.42, 'white', { color: W });
    for (const s of [-1, 1]) {
      b.cushion(s * 0.51, 0.28, -0.04, 1, 0.17, 0.76, 'fabric', { color: G, r: 0.06, puff: 0.8 });
      b.at(s * 0.51, 0.42, 0.25, 0, q => q.cushion(0, 0, 0, 0.98, 0.4, 0.2, 'fabric', { color: G, r: 0.09, puff: 1 }));
      b.rod([s * 1.08, 0.26, -0.4], [s * 1.1, 0.62, -0.36], 0.014, 'white', { color: W });
      b.rod([s * 1.1, 0.62, -0.36], [s * 1.1, 0.64, 0.42], 0.014, 'white', { color: W });
      for (let i = 0; i < 12; i++) b.rod([s * 1.08, 0.28, -0.32 + i * 0.063], [s * 1.1, 0.63, -0.3 + i * 0.063], 0.009, 'white', { color: W, sides: 4 });
      b.at(s * 0.86, 0.44, 0.02, s * 0.5, q => q.cushion(0, 0, 0, 0.42, 0.36, 0.13, 'fabric', { color: '#a7b18e', r: 0.055, puff: 1 }));
    }
    b.rod([-1.1, 0.68, 0.44], [1.1, 0.68, 0.44], 0.015, 'white', { color: W });
    for (let i = 0; i <= 34; i++) b.rod([-1.08 + i * 0.0635, 0.27, 0.42], [-1.08 + i * 0.0635, 0.68, 0.44], 0.009, 'white', { color: W, sides: 4 });
  },
  couch(b) {
    const P = [
      [0.42, -0.95],
      [0.42, -0.55],
      [0.5, -0.2],
      [0.4, 0.2],
      [0.48, 0.45],
      [0.82, 0.95],
    ];
    for (let i = 1; i < P.length; i++) {
      const [p, q] = [P[i - 1], P[i]];
      b.quad([-0.32, p[0], p[1]], [-0.32, q[0], q[1]], [0.32, q[0], q[1]], [0.32, p[0], p[1]], 'mosaic', { color: '#8c8272' });
      for (const s of [-1, 1]) {
        const e = [
          [s * 0.32, 0.06, p[1]],
          [s * 0.32, 0.06, q[1]],
          [s * 0.32, q[0], q[1]],
          [s * 0.32, p[0], p[1]],
        ];
        b.quad(...(s > 0 ? e.slice().reverse() : e), 'cement', { color: '#6f675b' });
      }
    }
    b.quad([0.32, 0.06, -0.95], [-0.32, 0.06, -0.95], [-0.32, 0.42, -0.95], [0.32, 0.42, -0.95], 'cement', { color: '#6f675b' });
    b.quad([-0.32, 0.06, 0.95], [0.32, 0.06, 0.95], [0.32, 0.82, 0.95], [-0.32, 0.82, 0.95], 'cement', { color: '#6f675b' });
    b.box(-0.3, 0.02, -0.93, 0.3, 0.05, 0.93, 'glow', { color: '#ffd9a4' });
    b.cushion(0, 0.76, 0.86, 0.42, 0.09, 0.2, 'fabric', { color: '#e8e0d0', r: 0.04 });
  },
};

/** Builds every thing once: { name: Bag }. */
export function library() {
  const L = {};
  for (const [name, make] of Object.entries({ ...THINGS, ...MACHINES })) {
    const b = new Bag();
    make(b);
    L[name] = b;
  }
  return L;
}
