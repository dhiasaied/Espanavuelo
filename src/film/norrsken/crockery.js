const HIGH = 0.0952,
  WIDE = 0.0885,
  WEST = -Math.PI / 2;
const odd = (i, k) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v) - 0.5;
};
/** n mugs in a row from a to b on the height y; look: where their print looks, radians; loose: how far they are off the line. */
const row = (a, b, n, y, look = WEST, loose = 0) => Array.from({ length: n }, (_, i) => { const t = n === 1 ? 0 : i / (n - 1), s = i + a[0] * 7 + a[1] * 13; return [a[0] + (b[0] - a[0]) * t + odd(s, 1) * loose, y, a[1] + (b[1] - a[1]) * t + odd(s, 2) * loose, look + odd(s, 3) * (0.12 + loose * 9)]; });
/** One on the other. */
const tower = (x, z, y, n, look = WEST) => Array.from({ length: n }, (_, i) => [x + odd(i, x) * 0.009, y + i * HIGH, z + odd(i, z) * 0.009, look + odd(i + z, 5) * 0.9]);
/** Rows of base, base - 1, ... along z, the last `less` of them left out. */
const pyramid = (x, z, y, base, less = 0, look = WEST) => { const L = []; for (let r = 0; r < base; r++) for (let i = 0; i < base - r; i++) L.push([x + odd(r * 5 + i, 4) * 0.004, y + r * HIGH, z + (i - (base - r - 1) / 2) * WIDE, look + odd(r * 9 + i, 6) * 0.22]); return L.slice(0, L.length - less); };

export const DESK = 1.071,
  /** Where the last one goes: on the top of the small pyramid before the receptionist. */
  LAST = [24.3, DESK + 2 * HIGH, 9.9, WEST - 0.08];
const desk = [...row([23.98, 8.85], [23.98, 9.62], 9, DESK), ...row([23.98, 10.18], [23.98, 10.86], 8, DESK), ...pyramid(LAST[0], LAST[2], DESK, 3, 1), ...pyramid(24.2, 10.32, DESK, 4), ...tower(24.12, 9.45, DESK, 6), ...tower(24.13, 9.56, DESK, 4), ...tower(24.42, 10.86, DESK, 5)],
  gates = [...row([23.93, 11.4], [23.93, 11.4], 1, 1.009), ...row([24.12, 11.4], [24.72, 11.4], 4, 0.986), ...row([23.93, 12.58], [23.93, 12.58], 1, 1.009), ...row([24.12, 12.58], [24.95, 12.58], 6, 0.986), ...tower(23.93, 13.76, 1.009, 3), ...row([24.12, 13.76], [24.95, 13.76], 3, 0.986)],
  floor = [0, 1, 2, 3].flatMap(i => row([23.42 - i * 0.44, 9.02], [23.42 - i * 0.44, 11.5], 8, 0.0015, WEST, i === 0 ? 0 : 0.012)).concat(row([23.42, 11.95], [23.42, 12.4], 2, 0.0015), row([24.42, 11.75], [24.42, 12.22], 2, 0.012)),
  bar = row([25.02, 7.86], [25.5, 7.96], 3, 1.056, WEST),
  lounge = [...row([20.12, 18.35], [20.12, 20.0], 9, 0.462, WEST), ...row([20.72, 18.5], [20.72, 19.9], 5, 0.862, WEST), ...pyramid(18.4, 20.2, 0.362, 5, 0, Math.PI * 0.86), ...row([18.75, 20.08], [19.1, 20.4], 4, 0.362, 0.2, 0.02), ...row([17.0, 18.38], [18.3, 18.38], 6, 0.462, 0)];
/** All but the last. */
export const MUGS = [...desk, ...gates, ...floor, ...bar, ...lounge];
