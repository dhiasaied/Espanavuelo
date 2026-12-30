import * as THREE from 'three';
import { circle } from './kit.mjs';
import { GROUND } from '../../src/norrsken/plan.js';
const PI = Math.PI,
  IRON = '#24282c',
  PAD = '#cbb591',
  DISC = '#1b1d1f';
const beam = (b, x0, y0, z0, x1, y1, z1, color = IRON) => b.box(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), 'black', { color });
/** A square bar from p to q, k thick. */
const strut = (b, p, q, k = 0.035, color = IRON) => b.rod(p, q, k * 1.2, 'black', { sides: 4, color, caps: true });
/** Discs on a bar along x: from x on, outwards by s, with their radii. */
const discs = (b, x, y, z, s, radii, thick = 0.045) =>
  radii.forEach((r, i) => {
    const a = x + s * i * (thick + 0.012);
    b.rod([a, y, z], [a + s * thick, y, z], r, 'gloss', { sides: 26, caps: true, color: DISC });
    b.rod([a - s * 0.002, y, z], [a + s * (thick + 0.004), y, z], r * 0.24, 'steel', { sides: 12, caps: true, color: '#8d9193' });
  });
const tilted = a => new THREE.Matrix4().makeRotationX(a);
const pad = (b, x, y, z, w, h, d, tilt = 0) => b.at(x, y, z, 0, q => q.by(tilted(tilt), k => k.cushion(0, 0, 0, w, h, d, 'leather', { color: PAD, r: 0.03, puff: 0.35, fine: 4 })));

/** What stands in the gym and in the room of the bikes. Whoever uses a thing looks towards -z. */
export const MACHINES = {
  halfrack(b) {
    for (const x of [-0.6, 0.6]) {
      for (const z of [0, 0.78]) beam(b, x - 0.038, 0, z - 0.038, x + 0.038, 2.42, z + 0.038);
      beam(b, x - 0.038, 0.02, -0.42, x + 0.038, 0.1, 0.98);
      beam(b, x - 0.034, 2.34, 0, x + 0.034, 2.42, 0.78);
      beam(b, x - 0.03, 1.1, 0.04, x + 0.03, 1.16, 0.74);
      beam(b, x - 0.034, 0.74, -0.62, x + 0.034, 0.83, -0.04, '#34393d');
      strut(b, [x, 0.4, -0.05], [x, 0.74, -0.42], 0.025);
      beam(b, x - 0.05, 1.28, -0.12, x + 0.05, 1.36, 0.05, '#3c4246');
      for (let i = 0; i < 9; i++) b.box(x - 0.012, 0.5 + i * 0.2, -0.0395, x + 0.012, 0.524 + i * 0.2, -0.038, 'black', { color: '#0c0d0e' });
      const s = Math.sign(x);
      for (const [y, r] of [
        [0.4, [0.225, 0.225]],
        [0.92, [0.225, 0.225]],
        [1.42, [0.2]],
        [1.88, [0.17, 0.14]],
      ]) {
        b.rod([x, y, 0.78], [x + s * 0.3, y, 0.78], 0.02, 'steel', { sides: 10, caps: true });
        discs(b, x + s * 0.05, y, 0.78, s, r);
      }
    }
    beam(b, -0.6, 2.24, 0.75, 0.6, 2.42, 0.8, '#2f4a57');
    beam(b, -0.6, 0.1, 0.75, 0.6, 0.17, 0.81);
    b.pipe([[-0.6, 2.36, 0], [-0.42, 2.42, -0.14], [0.42, 2.42, -0.14], [0.6, 2.36, 0]], 0.017, 'black', { sides: 8 });
    b.rod([-1.1, 1.385, -0.04], [1.1, 1.385, -0.04], 0.0145, 'steel', { sides: 10, caps: true, color: '#b9bcbd' });
    for (const s of [-1, 1]) b.rod([s * 0.72, 1.385, -0.04], [s * 1.1, 1.385, -0.04], 0.025, 'steel', { sides: 12, caps: true });
  },
  platform(b) {
    b.box(-1.3, 0, -1.25, 1.3, 0.05, 1.25, 'black', { color: '#1c1d1e', skip: 'y' });
    b.quad([-0.62, 0.052, 1.23], [0.62, 0.052, 1.23], [0.62, 0.052, -1.23], [-0.62, 0.052, -1.23], 'oakfloor', { color: '#d9a35c', turn: true });
    for (const s of [-1, 1]) b.quad([s * 0.955 - 0.325, 0.052, 1.23], [s * 0.955 + 0.325, 0.052, 1.23], [s * 0.955 + 0.325, 0.052, -1.23], [s * 0.955 - 0.325, 0.052, -1.23], 'gymrubber', {});
    const C = circle(0, -0.55, 0.13, 26),
      D = circle(0, -0.55, 0.095, 26);
    C.forEach((p, i) => {
      const n = (i + 1) % 26;
      b.quad([p[0], 0.0535, p[1]], [D[i][0], 0.0535, D[i][1]], [D[n][0], 0.0535, D[n][1]], [C[n][0], 0.0535, C[n][1]], 'black', { color: '#2a2320' });
    });
  },
  adjbench(b) {
    strut(b, [0, 0.12, -0.55], [0, 0.12, 0.6], 0.035);
    beam(b, -0.3, 0.03, 0.55, 0.3, 0.09, 0.62);
    beam(b, -0.22, 0.03, -0.62, 0.22, 0.09, -0.55);
    strut(b, [0, 0.12, 0.42], [0, 0.4, 0.12], 0.032);
    strut(b, [0, 0.12, -0.42], [0, 0.38, -0.3], 0.032);
    beam(b, -0.05, 0.36, -0.56, 0.05, 0.4, 0.66);
    for (const s of [-1, 1]) b.rod([s * 0.2, 0.05, 0.64], [s * 0.26, 0.05, 0.64], 0.05, 'rubber', { sides: 12, caps: true, color: DISC });
    pad(b, 0, 0.4, -0.4, 0.29, 0.075, 0.36);
    pad(b, 0, 0.4, 0.27, 0.3, 0.075, 0.9);
  },
  smith(b) {
    for (const s of [-1, 1]) {
      const x = s * 0.82;
      beam(b, x - 0.06, 0, -0.62, x + 0.06, 0.08, 0.75);
      strut(b, [x, 0.05, 0.55], [x, 2.3, 0.2], 0.05);
      strut(b, [x, 0.05, -0.45], [x, 2.3, 0.08], 0.035);
      b.rod([x - s * 0.13, 0.12, -0.12], [x - s * 0.13, 2.24, 0.1], 0.018, 'steel', { sides: 10 });
      b.rod([x - s * 0.13, 1.22, -0.005], [x - s * 0.13, 1.36, 0.01], 0.04, 'black', { sides: 12, caps: true });
      for (const y of [0.45, 0.92, 1.38, 1.8]) {
        b.rod([x, y, 0.5 - y * 0.14], [x + s * 0.24, y, 0.5 - y * 0.14], 0.02, 'steel', { sides: 8, caps: true });
        discs(b, x + s * 0.07, y, 0.5 - y * 0.14, s, y < 1 ? [0.2, 0.2] : [0.15]);
      }
      discs(b, s * 0.98, 1.29, 0, s, [0.225, 0.2]);
    }
    beam(b, -0.86, 2.22, 0.08, 0.86, 2.34, 0.24);
    b.rod([-1.12, 1.29, 0], [1.12, 1.29, 0], 0.0145, 'steel', { sides: 10, caps: true });
  },
  legpress(b) {
    for (const s of [-1, 1]) {
      const x = s * 0.36;
      beam(b, x - 0.045, 0, -1.3, x + 0.045, 0.08, 1.05);
      strut(b, [x, 0.22, 0.42], [x, 1.36, -1.2], 0.045);
      strut(b, [x, 0.05, -1.22], [x, 1.42, -1.22], 0.05);
      b.rod([x * 0.72, 0.36, 0.3], [x * 0.72, 1.44, -1.12], 0.02, 'steel', { sides: 8 });
      discs(b, s * 0.5, 0.98, -0.72, s, [0.225, 0.225, 0.2], 0.05);
      b.rod([s * 0.3, 0.98, -0.72], [s * 0.86, 0.98, -0.72], 0.022, 'steel', { sides: 10, caps: true });
      for (const y of [0.45, 0.95]) discs(b, x + s * 0.09, y, -1.22, s, [0.225, 0.19]);
      strut(b, [s * 0.34, 0.3, 0.36], [s * 0.34, 0.52, 0.2], 0.018, '#4a5054');
    }
    b.at(0, 1.06, -0.6, 0, q => q.by(tilted(-0.72), k => k.box(-0.42, -0.36, -0.03, 0.42, 0.36, 0.03, 'black', { color: '#2f3336' })));
    beam(b, -0.4, 0.05, 0.96, 0.4, 0.12, 1.05);
    b.at(0, 0.3, 0.42, 0, q => q.by(tilted(0.12), k => k.cushion(0, 0, 0, 0.44, 0.09, 0.4, 'leather', { color: PAD, r: 0.035, fine: 4 })));
    b.at(0, 0.36, 0.98, 0, q => q.by(tilted(-0.56), k => k.cushion(0, 0, -0.1, 0.46, 0.09, 0.86, 'leather', { color: PAD, r: 0.035, fine: 4 })));
    strut(b, [0, 0.1, 1], [0, 0.66, 1.16], 0.035);
  },
  curvetread(b) {
    const P = Array.from({ length: 13 }, (_, i) => {
      const t = (i / 12) * 2 - 1;
      return [0.2 + 0.2 * t * t + (t < 0 ? 0.03 : 0), t * 0.86];
    });
    for (let i = 1; i < P.length; i++) {
      const [p, q] = [P[i - 1], P[i]];
      b.quad([-0.24, q[0], q[1]], [0.24, q[0], q[1]], [0.24, p[0], p[1]], [-0.24, p[0], p[1]], 'rubber', { color: '#2f3234' });
      b.box(-0.24, p[0] + 0.001, p[1], 0.24, p[0] + 0.004, p[1] + 0.012, 'black', { color: '#0f1011' });
      for (const s of [-1, 1]) {
        const [a, c] = s > 0 ? [p, q] : [q, p];
        b.quad([s * 0.34, 0.08, c[1]], [s * 0.34, 0.08, a[1]], [s * 0.34, a[0] + 0.04, a[1]], [s * 0.34, c[0] + 0.04, c[1]], 'gloss', { color: '#1f2225' });
        b.quad([Math.max(s * 0.24, s * 0.34), p[0] + 0.04, p[1]], [Math.min(s * 0.24, s * 0.34), p[0] + 0.04, p[1]], [Math.min(s * 0.24, s * 0.34), q[0] + 0.04, q[1]], [Math.max(s * 0.24, s * 0.34), q[0] + 0.04, q[1]], 'gloss', { color: '#2a2e31' });
      }
    }
    for (const s of [-1, 1]) {
      b.pipe([[s * 0.35, 0.3, -0.5], [s * 0.35, 1.02, -0.62], [s * 0.35, 1.06, -0.2], [s * 0.35, 1.05, 0.28]], 0.03, 'black', { sides: 8 });
      beam(b, s * 0.36 - 0.03, 0, -0.8, s * 0.36 + 0.03, 0.08, 0.86);
    }
    b.pipe([[-0.35, 1.02, -0.62], [-0.3, 1.34, -0.66], [0.3, 1.34, -0.66], [0.35, 1.02, -0.62]], 0.026, 'black', { sides: 8 });
    b.box(-0.13, 1.24, -0.67, 0.13, 1.42, -0.63, 'black');
    b.quad([0.12, 1.25, -0.628], [-0.12, 1.25, -0.628], [-0.12, 1.41, -0.628], [0.12, 1.41, -0.628], 'glow', { color: '#6f8f9e' });
  },
  airbike(b) {
    const w = 0.36;
    b.at(0, w + 0.06, -0.42, 0, q => {
      for (const s of [-1, 1]) {
        for (const r of [w, w * 0.72, w * 0.42]) {
          const C = circle(0, 0, r, 22);
          C.forEach((p, i) => q.rod([s * 0.09, p[1], p[0]], [s * 0.09, C[(i + 1) % 22][1], C[(i + 1) % 22][0]], 0.006, 'black', { sides: 4 }));
        }
        q.rod([s * 0.06, 0, 0], [s * 0.12, 0, 0], 0.08, 'gloss', { sides: 16, caps: true });
      }
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * PI * 2;
        q.quad([-0.06, Math.sin(a) * 0.09, Math.cos(a) * 0.09], [0.06, Math.sin(a) * 0.09, Math.cos(a) * 0.09], [0.06, Math.sin(a + 0.16) * w * 0.94, Math.cos(a + 0.16) * w * 0.94], [-0.06, Math.sin(a + 0.16) * w * 0.94, Math.cos(a + 0.16) * w * 0.94], 'steel', { color: '#4a4f53' });
      }
    });
    beam(b, -0.27, 0, -0.76, 0.27, 0.06, -0.68);
    beam(b, -0.27, 0, 0.5, 0.27, 0.06, 0.58);
    strut(b, [0, 0.06, -0.72], [0, 0.42, -0.42], 0.03);
    strut(b, [0, 0.42, -0.42], [0, 0.2, 0.52], 0.035);
    strut(b, [0, 0.3, 0.1], [0, 0.9, 0.26], 0.028);
    b.cushion(0, 0.9, 0.27, 0.24, 0.08, 0.27, 'leather', { color: '#1d1d1f', r: 0.035 });
    for (const s of [-1, 1]) {
      b.pipe([[s * 0.17, 0.3, -0.16], [s * 0.2, 0.86, -0.3], [s * 0.24, 1.2, -0.28], [s * 0.2, 1.24, -0.12]], 0.018, 'black', { sides: 8 });
      b.rod([s * 0.1, 0.3, -0.06], [s * 0.15, 0.3 + s * 0.15, -0.02], 0.014, 'steel', { sides: 6 });
      beam(b, s * 0.2 - 0.05, 0.28 + s * 0.15, -0.07, s * 0.2 + 0.05, 0.31 + s * 0.15, 0.04);
    }
    b.box(-0.1, 1.06, -0.46, 0.1, 1.24, -0.42, 'black');
  },
  cablerow(b) {
    for (const s of [-1, 1]) beam(b, s * 0.34 - 0.04, 0, -1.05, s * 0.34 + 0.04, 2.25, -0.97);
    beam(b, -0.38, 2.17, -1.06, 0.38, 2.27, -0.96);
    beam(b, -0.38, 0, -1.1, 0.38, 0.08, -0.5);
    for (let i = 0; i < 15; i++) b.box(-0.17, 0.14 + i * 0.062, -1.09, 0.17, 0.196 + i * 0.062, -0.93, 'steel', { color: i > 9 ? '#6d7276' : '#3c4145' });
    for (const s of [-1, 1]) b.rod([s * 0.12, 0.1, -1.01], [s * 0.12, 2.17, -1.01], 0.012, 'steel', { sides: 8 });
    b.rod([-0.04, 0.62, -0.86], [0.04, 0.62, -0.86], 0.1, 'black', { sides: 18, caps: true });
    b.rod([0, 0.62, -0.78], [0, 0.56, -0.1], 0.005, 'black', { sides: 4 });
    b.rod([-0.16, 0.56, -0.08], [0.16, 0.56, -0.08], 0.013, 'steel', { sides: 8, caps: true });
    b.at(0, 0.32, -0.5, 0, q => q.by(tilted(-0.5), k => k.box(-0.26, -0.18, -0.02, 0.26, 0.2, 0.02, 'steel', { color: '#5b6063' })));
    beam(b, -0.05, 0.16, -0.5, 0.05, 0.24, 1.02);
    beam(b, -0.24, 0, 0.92, 0.24, 0.06, 1);
    strut(b, [0, 0.04, 0.95], [0, 0.32, 0.95], 0.03);
    pad(b, 0, 0.32, 0.4, 0.34, 0.09, 1.2);
  },
  cabletower(b) {
    for (const s of [-1, 1]) {
      const x = s * 1.05;
      beam(b, x - 0.17, 0, -0.42, x + 0.17, 0.07, 0.42);
      for (const z of [-0.14, 0.14]) b.rod([x, 0.07, z], [x, 2.28, z], 0.03, 'steel', { sides: 10, color: '#7b8185' });
      beam(b, x - 0.12, 0.16, -0.1, x + 0.12, 1.2, 0.1, '#343a3f');
      for (let i = 0; i < 14; i++) b.box(x - 0.125, 0.18 + i * 0.07, -0.105, x + 0.125, 0.186 + i * 0.07, 0.105, 'steel', { color: '#7f8589' });
      beam(b, x - 0.09, 1.52, -0.22, x + 0.09, 1.7, -0.1);
      b.rod([x - s * 0.02, 1.6, -0.26], [x - s * 0.06, 1.28, -0.3], 0.006, 'black', { sides: 4 });
      b.rod([x - s * 0.06, 1.26, -0.37], [x - s * 0.06, 1.26, -0.23], 0.014, 'black', { sides: 8, caps: true });
    }
    beam(b, -1.1, 2.2, -0.06, 1.1, 2.32, 0.06);
    b.pipe([[-0.55, 2.2, 0], [-0.5, 2.1, -0.1], [0.5, 2.1, -0.1], [0.55, 2.2, 0]], 0.016, 'black', { sides: 8 });
  },
  handweights(b) {
    for (const [y, z] of [
      [0.3, -0.14],
      [0.66, 0.02],
      [1.02, 0.18],
    ]) {
      b.at(0, y, z, 0, q => q.by(tilted(0.26), k => k.box(-1.12, -0.03, -0.15, 1.12, 0, 0.15, 'black', { color: IRON })));
      for (let i = 0; i < 9; i++) {
        const x = -0.98 + i * 0.245,
          r = 0.052 + (1.02 - y) * 0.04 + i * 0.0025;
        for (const k of [-0.115, 0.115]) b.rod([x, y + r + k * -0.27, z + k - 0.04], [x, y + r + k * -0.27, z + k + 0.04], r, 'gloss', { sides: 14, caps: true, color: DISC });
        b.rod([x, y + r, z - 0.09], [x, y + r, z + 0.09], 0.016, 'steel', { sides: 8 });
      }
    }
    for (const s of [-1, 1]) {
      strut(b, [s * 1.06, 0.03, -0.24], [s * 1.06, 1.12, 0.26], 0.04);
      beam(b, s * 1.06 - 0.04, 0, -0.32, s * 1.06 + 0.04, 0.06, 0.34);
    }
  },
  platetree(b) {
    strut(b, [0, 0.05, 0], [0, 1.4, 0], 0.045);
    beam(b, -0.28, 0, -0.3, 0.28, 0.07, 0.3);
    for (const [y, r] of [
      [0.36, [0.225, 0.225]],
      [0.82, [0.19, 0.19]],
      [1.2, [0.14, 0.11]],
    ])
      for (const s of [-1, 1]) {
        b.rod([0, y, 0], [s * 0.26, y, 0], 0.02, 'steel', { sides: 8, caps: true });
        discs(b, s * 0.06, y, 0, s, r);
      }
  },
  medballs(b) {
    for (const y of [0.05, 0.55, 1.05, 1.55]) {
      b.box(-0.75, y, -0.2, 0.75, y + 0.03, 0.2, 'black', { color: IRON });
      for (let i = 0; i < 4; i++) {
        const r = y > 1 ? 0.12 : 0.16;
        if (y === 0.55) b.box(-0.68 + i * 0.36, y + 0.03, -0.15, -0.4 + i * 0.36, y + 0.03 + 0.06 * (i % 3) + 0.08, 0.15, 'fabric', { color: ['#5b6a72', '#8a7a64', '#39434a', '#6f7d78'][i] });
        else b.ball(-0.54 + i * 0.36, y + 0.03 + r, 0, r, 'leather', { color: ['#a3262b', '#24272a', '#3a4d59', '#24272a'][(i + (y > 1 ? 1 : 0)) % 4], sides: 16, rings: 10 });
      }
    }
    for (const s of [-1, 1]) for (const z of [-0.18, 0.18]) beam(b, s * 0.74 - 0.018, 0, z - 0.018, s * 0.74 + 0.018, 2, z + 0.018);
  },
  spotdark(b) {
    b.rod([0, 0, 0], [0, -0.06, 0], 0.012, 'black', { sides: 6 });
    b.rod([0, -0.05, 0], [0, -0.23, 0], 0.042, 'black', { sides: 14, caps: true, color: '#141516' });
    b.disc(0, -0.229, 0, 0.034, 0.003, 'glow', { color: '#ffe9cc', sides: 12 });
  },
  cyclebike(b) {
    for (const z of [-0.52, 0.5]) beam(b, -0.27, 0, z - 0.04, 0.27, 0.05, z + 0.04);
    strut(b, [0, 0.05, -0.5], [0, 0.18, 0.48], 0.03);
    b.rod([-0.03, 0.33, -0.36], [0.03, 0.33, -0.36], 0.245, 'gloss', { sides: 30, caps: true, color: '#17191b' });
    b.rod([-0.034, 0.33, -0.36], [0.034, 0.33, -0.36], 0.2, 'gloss', { sides: 30, caps: true, color: '#23272a' });
    for (const s of [-1, 1]) {
      const [y, z] = [[0.1, 0.02], [0.52, 0.12], [0.78, -0.44], [0.5, -0.5], [0.12, -0.3]].reduce((a, p) => [[...a[0], p[0]], [...a[1], p[1]]], [[], []]);
      for (let i = 1; i < 4; i++) {
        const T = s > 0 ? [0, i + 1, i] : [0, i, i + 1];
        b.quad(...[T[0], T[1], T[2], T[2]].map(k => [s * 0.055, y[k], z[k]]), 'gloss', { color: '#1b1e20' });
      }
      b.rod([s * 0.06, 0.3, -0.05], [s * 0.1, 0.3 + s * 0.16, -0.05], 0.014, 'steel', { sides: 8 });
      beam(b, s * 0.17 - 0.05, 0.29 + s * 0.16, -0.12, s * 0.17 + 0.05, 0.32 + s * 0.16, 0.04);
      b.pipe([[s * 0.05, 1.02, -0.44], [s * 0.21, 1.04, -0.46], [s * 0.22, 1.09, -0.66], [s * 0.1, 1.12, -0.7]], 0.015, 'black', { sides: 8 });
    }
    strut(b, [0, 0.42, 0.04], [0, 0.92, 0.2], 0.026);
    strut(b, [0, 0.62, -0.38], [0, 1.03, -0.46], 0.026);
    b.box(-0.05, 0.5, -0.3, 0.05, 0.76, -0.42, 'gloss', { color: '#1b1e20' });
    b.cushion(0, 0.92, 0.22, 0.17, 0.06, 0.27, 'leather', { color: '#17181a', r: 0.028 });
    b.box(-0.07, 1.07, -0.57, 0.07, 1.17, -0.55, 'black');
    b.quad([0.06, 1.08, -0.549], [-0.06, 1.08, -0.549], [-0.06, 1.16, -0.549], [0.06, 1.16, -0.549], 'glow', { color: '#2c4048' });
    b.rod([-0.05, 0.22, -0.16], [0.05, 0.22, -0.16], 0.03, 'steel', { sides: 10, caps: true });
  },
  platepress(b) {
    for (const s of [-1, 1]) {
      beam(b, s * 0.4 - 0.04, 0, -0.62, s * 0.4 + 0.04, 0.08, 0.72);
      strut(b, [s * 0.4, 0.06, 0.62], [s * 0.4, 1.62, 0.5], 0.045);
      strut(b, [s * 0.4, 0.06, -0.5], [s * 0.14, 0.42, -0.1], 0.032);
      b.pipe([[s * 0.46, 1.56, 0.5], [s * 0.5, 1.34, 0.02], [s * 0.46, 1.06, -0.34], [s * 0.26, 1.04, -0.36]], 0.027, 'black', { sides: 8 });
      b.rod([s * 0.26, 1.04, -0.36], [s * 0.42, 1.05, -0.355], 0.036, 'rubber', { sides: 10, caps: true, color: DISC });
      b.rod([s * 0.5, 1.34, 0.02], [s * 0.82, 1.34, 0.02], 0.022, 'steel', { sides: 10, caps: true });
      discs(b, s * 0.56, 1.34, 0.02, s, [0.225, 0.2], 0.05);
      for (const y of [0.42, 0.86]) {
        b.rod([s * 0.4, y, 0.6], [s * 0.7, y, 0.6], 0.02, 'steel', { sides: 8, caps: true });
        discs(b, s * 0.48, y, 0.6, s, [0.225, 0.19]);
      }
    }
    beam(b, -0.44, 1.52, 0.44, 0.44, 1.62, 0.56);
    beam(b, -0.44, 0, 0.62, 0.44, 0.08, 0.72);
    beam(b, -0.05, 0.3, -0.2, 0.05, 0.4, 0.55);
    pad(b, 0, 0.4, -0.04, 0.4, 0.09, 0.42);
    b.at(0, 0.5, 0.26, 0, q => q.by(tilted(0.2), k => k.cushion(0, 0, 0, 0.34, 0.84, 0.09, 'leather', { color: PAD, r: 0.035, fine: 4 })));
  },
  holepanel(b) {
    b.box(-0.6, 0, -0.012, 0.6, 1.2, 0.012, 'wood', { color: '#c9ad82', skip: 'z' });
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) {
        const C = circle(-0.5 + i * 0.2, 0.1 + j * 0.2, 0.043, 8);
        for (let k = 0; k < 3; k++) b.quad([C[0][0], C[0][1], 0.0135], [C[k * 2 + 1][0], C[k * 2 + 1][1], 0.0135], [C[k * 2 + 2][0], C[k * 2 + 2][1], 0.0135], [C[Math.min(7, k * 2 + 3)][0], C[Math.min(7, k * 2 + 3)][1], 0.0135], 'black', { color: '#3a2d22' });
      }
  },
  /** A gate of the hall without what moves: a round post of brushed steel, a rail on it with a round end, a foot, the drive and two struts that show through the smoked glass (src/norrsken/gates.js). Whoever comes in walks towards -z. */
  gate(b) {
    const { r, high, post, hinge, end } = GROUND.gates,
      steel = { color: '#c9c7c2' },
      dim = { color: '#7d8786' },
      part = (a0, y0, a1, y1, w, o, finish = 'steel') => b.box(-w, y0, -a1, w, y1, -a0, finish, o),
      rail = (y0, y1, w, o, finish) => {
        const P = [[w, -end], ...circle(0, -post, w, 14, 0, PI), [-w, -end]];
        for (let i = 0; i < P.length; i++) {
          const p = P[i],
            q = P[(i + 1) % P.length];
          b.quad([q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], finish, o);
          if (i && i < P.length - 1) {
            b.quad([P[0][0], y1, P[0][1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [p[0], y1, p[1]], finish, o);
            b.quad([P[0][0], y0, P[0][1]], [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y0, q[1]], finish, o);
          }
        }
      };
    b.at(0, 0, -post, 0, q => q.lathe([[r, 0], [r, high - 0.046]], 'steel', { sides: 36, ...steel }));
    rail(high - 0.041, high, r + 0.002, steel, 'steel');
    rail(high - 0.05, high - 0.041, r - 0.012, { color: '#0c0d0e' }, 'black');
    part(post + 0.04, 0, end, 0.065, r - 0.006, steel);
    part(end - 0.045, 0.065, end, high - 0.04, r - 0.004, steel);
    part(hinge - 0.055, 0.065, hinge + 0.055, high - 0.05, 0.05, dim);
    for (const a of [-0.24, 0.38]) part(a - 0.012, 0.065, a + 0.012, high - 0.05, 0.012, dim);
    for (const s of [-1, 1]) b.rod([s * (r + 0.006), 0.09, -hinge], [s * (r + 0.006), 0.93, -hinge], 0.011, 'steel', { sides: 10, ...steel });
  },
  /** The black reader on the rail of a gate, with the three bows of a card that is held to it. */
  reader(b) {
    b.box(-0.05, 0, -0.05, 0.05, 0.022, 0.05, 'gloss', { color: '#070809', skip: 'y' });
    for (const r of [0.0086, 0.016, 0.0234])
      for (let i = 0; i < 6; i++) {
        const P = t => [Math.sin(-0.72 + 0.24 * t) * r, Math.cos(-0.72 + 0.24 * t) * -r + 0.01],
          [p, q] = [P(i), P(i + 1)];
        b.rod([p[0], 0.0222, p[1]], [q[0], 0.0222, q[1]], 0.0013, 'white', { sides: 4, color: '#d9dde0' });
      }
  },
  fridge(b) {
    b.box(-0.34, 0, -0.33, 0.34, 2, 0.33, 'black', { color: '#1c1d1f', skip: 'z' });
    b.quad([0.3, 0.12, -0.31], [-0.3, 0.12, -0.31], [-0.3, 1.94, -0.31], [0.3, 1.94, -0.31], 'glow', { color: '#c7d4d8' });
    for (let r = 0; r < 5; r++) {
      const y = 0.2 + r * 0.35;
      b.box(-0.3, y - 0.012, -0.33, 0.3, y, -0.31, 'steel');
      for (let i = 0; i < 8; i++) b.rod([-0.26 + i * 0.074, y, -0.325], [-0.26 + i * 0.074, y + 0.2, -0.325], 0.028, 'gloss', { sides: 8, caps: true, color: ['#c9482f', '#e7e4da', '#3e6d8a', '#7fa24a', '#e0a23a'][(i + r * 2) % 5] });
    }
  },
};
