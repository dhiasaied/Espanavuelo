import { bow } from './storeys.mjs';
import { FLOORS, level } from '../../src/norrsken/plan.js';
const WOOD = '#9c5433',
  STEEL = '#f1efe9',
  CARPET = '#b9ab97',
  V = FLOORS[2].void,
  EDGE = V.x1 - 2.1,
  STEPS = 11,
  REST = 1;

/** The opening in the second floor over the Orbit; its corner where the stairs arrive stays closed. */
export function hollow() {
  const ring = bow(V);
  return [[V.x0, V.z0], ...ring.slice(1).filter(p => p[0] < EDGE), [EDGE, 12.75], [EDGE, 10.75], [V.x1, 10.75], [V.x1, V.z0]];
}

/** The open stairs of the Orbit: treads wrapped in carpet between plates of white steel, a landing half way where the flight gets narrower, glass and a rail of red wood, the upper half hung on white rods. */
export function openStairs(L) {
  const S = L.solid,
    b = FLOORS[1].orbit.stair,
    z = (b.z0 + b.z1) / 2,
    low = L.y,
    high = level(2).y,
    mid = (low + high) / 2,
    rise = (mid - low) / STEPS,
    go = (EDGE - b.x0 - REST) / (STEPS * 2),
    xa = b.x0 + go * STEPS,
    xb = xa + REST,
    wide = (b.z1 - b.z0) / 2,
    slim = wide - 0.17,
    carpet = { color: CARPET, lit: false },
    white = { color: STEEL, lit: false };
  const flight = (x0, x1, y0, half) => {
    for (let i = 0; i < STEPS; i++) {
      const x = x0 + go * i,
        y = y0 + rise * (i + 1);
      S.box(x - 0.03, y - 0.07, z - half + 0.03, x + go + 0.02, y, z + half - 0.03, 'carpet', carpet);
    }
    for (const s of [-1, 1]) {
      const p = z + s * half,
        q = p - s * 0.035,
        y1 = y0 + rise * STEPS,
        [m, n] = s > 0 ? [p, q] : [q, p];
      S.quad([x0, y0, m], [x1, y1 - 0.12, m], [x1, y1 + 0.1, m], [x0, y0 + 0.24, m], 'gloss', white);
      S.quad([x1, y1 - 0.12, n], [x0, y0, n], [x0, y0 + 0.24, n], [x1, y1 + 0.1, n], 'gloss', white);
      S.quad([x0, y0 + 0.24, m], [x1, y1 + 0.1, m], [x1, y1 + 0.1, n], [x0, y0 + 0.24, n], 'gloss', white);
      S.quad([x0, y0, n], [x1, y1 - 0.12, n], [x1, y1 - 0.12, m], [x0, y0, m], 'gloss', white);
    }
  };
  flight(b.x0, xa, low, wide);
  flight(xb, EDGE, mid, slim);
  S.box(xa - 0.03, mid - 0.07, z - wide + 0.03, xb + 0.02, mid, z + wide - 0.03, 'carpet', carpet);
  for (const s of [-1, 1]) {
    const p = z + s * wide,
      q = p - s * 0.035;
    S.box(xa, mid - 0.13, Math.min(p, q), xb + 0.05, mid + 0.1, Math.max(p, q), 'gloss', white);
    S.box(xb, mid - 0.13, Math.min(p, z + s * slim), xb + 0.05, mid + 0.1, Math.max(p, z + s * slim), 'gloss', white);
    const side = [
      [b.x0 - 0.04, low + 0.96, z + s * (wide + 0.03)],
      [xa, mid + 0.98, z + s * (wide + 0.03)],
      [xb, mid + 0.98, z + s * (wide + 0.03)],
      [xb + 0.06, mid + 1.02, z + s * (slim + 0.03)],
      [EDGE, high + 0.98, z + s * (slim + 0.03)],
    ];
    const foot = [low + 0.02, mid - 0.1, mid - 0.1, mid - 0.06, high - 0.12];
    for (let i = 1; i < side.length; i++) {
      const [a, c] = [side[i - 1], side[i]];
      L.glass.quad([a[0], foot[i - 1], a[2]], [c[0], foot[i], c[2]], [c[0], c[1], c[2]], [a[0], a[1], a[2]], 'gloss', { color: '#d9ece4' });
      S.rod(a, c, 0.05, 'wood', { color: WOOD, sides: 4, caps: true });
      const parts = Math.max(1, Math.round((c[0] - a[0]) / 0.6));
      for (let k = 0; k < parts; k++) {
        const at = t => [a[0] + (c[0] - a[0]) * t, a[2] + (c[2] - a[2]) * t],
          h = t => a[1] + (c[1] - a[1]) * t;
        L.fence(at(k / parts), at((k + 1) / parts), i === 1 ? low : h(k / parts) - 1.3, h((k + 1) / parts) + 0.1);
      }
    }
    S.box(b.x0 - 0.05, low, side[0][2] - 0.012, b.x0 - 0.03, low + 0.95, side[0][2] + 0.012, 'black', { lit: false });
    for (let i = 0; i < 6; i++) {
      const x = xa + 0.12 + i * 0.68,
        k = x < xb ? wide : slim,
        y = x < xb ? mid : mid + ((x - xb) / (EDGE - xb)) * (high - mid);
      S.rod([x, y - 0.06, z + s * (k + 0.055)], [x, high + level(2).high, z + s * (k + 0.055)], 0.013, 'gloss', { color: STEEL, sides: 6 });
      S.box(x - 0.03, y - 0.08, z + s * k - 0.02 + (s > 0 ? 0.02 : -0.06), x + 0.03, y + 0.08, z + s * k + 0.02 + (s > 0 ? 0.06 : -0.02), 'gloss', white);
    }
  }
  L.steps([b.x0, z], [xa, z], wide * 2, low, mid, 'rubber', { steps: STEPS });
  L.floors.push({ kind: 'flat', x0: xa, x1: xb, z0: z - wide, z1: z + wide, y: mid, sound: 'rubber', top: 3, id: 1 });
  L.steps([xb, z], [EDGE, z], wide * 2, mid, high, 'rubber', { steps: STEPS, id: 2 });
  L.fence([xa - 0.35, z - wide], [xa - 0.35, z + wide], low, low + 1.2);
}
