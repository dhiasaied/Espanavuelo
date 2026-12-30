const RAD = Math.PI / 180,
  AXLE = [17.6, 27.4],
  REST = 330;

/** A smooth curve through [[t, value], ...]; a value is a number or a list. */
export function through(K) {
  const list = v => (Array.isArray(v) ? v : [v]),
    T = K.map(k => k[0]),
    V = K.map(k => list(k[1])),
    n = K.length - 1,
    slope = (i, j) => (i === 0 ? (V[1][j] - V[0][j]) / (T[1] - T[0]) : i === n ? (V[n][j] - V[n - 1][j]) / (T[n] - T[n - 1]) : (V[i + 1][j] - V[i - 1][j]) / (T[i + 1] - T[i - 1]));
  return t => {
    const u = Math.min(T[n], Math.max(T[0], t));
    let i = 0;
    while (i < n - 1 && u > T[i + 1]) i++;
    const h = T[i + 1] - T[i],
      s = (u - T[i]) / h,
      a = s * s,
      b = a * s,
      r = V[i].map((v, j) => (2 * b - 3 * a + 1) * v + (b - 2 * a + s) * h * slope(i, j) + (3 * a - 2 * b) * V[i + 1][j] + (b - a) * h * slope(i + 1, j));
    return Array.isArray(K[0][1]) ? r : r[0];
  };
}
const round = (angle, r) => [AXLE[0] + r * Math.cos(angle * RAD), AXLE[1] - r * Math.sin(angle * RAD)];

/** Through the revolving door of the house behind somebody who pushes it. Angles in degrees round its axle, 0 towards +x, growing the way the door turns: 270 is the street, 360 the right-hand glass, 450 the hall. push: the second at which the hand meets the wing; speed: degrees a second once it goes. */
export function revolving({ push, speed }) {
  const GET = 0.18,
    turn = t => {
      const u = Math.max(0, t - push);
      return REST + speed * (u < GET ? (u * u) / (2 * GET) : u - GET / 2);
    };
  /** The place of whoever walks `back` degrees behind the wing, on radius r. */
  const beside = (back, r) => t => round(turn(t) - back, r);
  return {
    turn,
    beside,
    /** The second at which somebody `back` degrees behind the wing passes an angle. */
    when: (angle, back) => push + GET / 2 + (angle + back - REST) / speed,
    /** The hand on the wing: the middle of the palm lies on the glass, first near the outer edge and then closer to the axle; where it presses, where the fingers point. */
    hand: {
      point: [6.3, 0.1, -2.2],
      at: t => {
        const a = turn(t) * RAD,
          near = Math.min(1, Math.max(0, (t - push) / 0.4)),
          [x, z] = round(turn(t), 1.14 - 0.42 * near * near * (3 - 2 * near));
        return [x + 0.02 * Math.sin(a), 1.32, z + 0.02 * Math.cos(a)];
      },
      palm: t => [-Math.sin(turn(t) * RAD), 0, -Math.cos(turn(t) * RAD)],
      fingers: t => [0.25 * Math.cos(turn(t) * RAD), 1, -0.25 * Math.sin(turn(t) * RAD)],
    },
  };
}
