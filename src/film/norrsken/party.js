import { row, cue } from './card.js';
import { through } from './revolving.js';
import { ANSELMO, LEANDRO } from './remotely.js';
const RAD = Math.PI / 180;
export const FLOOR = 19.5,
  MIDDLE = [20.9, 2.6],
  CHEERS = cue('roof', 'cheers'),
  LIFT = cue('roof', 'lift'),
  LENGTH = row('roof').beats * 0.6,
  /** The second at which the blue hour is there: before the sea under the sun comes into the picture, or its mirror would flare up in the dark. */
  DUSK = LENGTH - 0.35;
/** Bearing from which the lens sees them, told as an angle round the middle. */
const SEEN = -5 * RAD;
const PRINT = Math.atan2(Math.cos(SEEN), Math.sin(SEEN));
/** The mark on the mug looks to the lens, the handle away from the palm. */
const turned = yaw => (Math.cos(PRINT) * -Math.cos(yaw * RAD) - Math.sin(PRINT) * -Math.sin(yaw * RAD) > 0 ? PRINT : PRINT + Math.PI);
/** One of the four in the middle: the angle at which they stand and how far from it. Their mugs meet at CHEERS and go up at LIFT. */
const round = (cast, angle, more = {}) => {
  const { far = 0.7, high = 0, arm = 1.98 } = more, a = angle * RAD, u = [Math.cos(a), Math.sin(a)], at = [MIDDLE[0] + u[0] * far, MIDDLE[1] + u[1] * far], yaw = Math.atan2(-u[0], u[1]) / RAD, r = [Math.cos(yaw * RAD), Math.sin(yaw * RAD)];
  const p = (k, h, s = 0) => [MIDDLE[0] + u[0] * k + r[0] * s, FLOOR + h, MIDDLE[1] + u[1] * k + r[1] * s];
  return { cast, at, yaw, turn: turned(yaw), mug: through([[-0.2, p(far - 0.32, 1.14, 0.1)], [CHEERS - 0.3, p(far - 0.36, 1.24, 0.08)], [CHEERS, p(0.105, 1.37 + high)], [CHEERS + 0.12, p(0.15, 1.38 + high, 0.01)], [CHEERS + 0.42, p(0.3, 1.66 + high, 0.12)], [CHEERS + 0.75, p(far - 0.3, arm - 0.03, 0.18)], [LIFT + 0.6, p(far - 0.26, arm + 0.02, 0.2)], [9, p(far - 0.26, arm + 0.02, 0.2)]]), ...more };
};
/** Somebody further off who lifts theirs a little later. */
const other = (cast, x, z, yaw, late = 0, arm = 1.93) => {
  const a = yaw * RAD, f = [Math.sin(a), -Math.cos(a)], r = [Math.cos(a), Math.sin(a)], p = (h, k, s) => [x + f[0] * k + r[0] * s, FLOOR + h, z + f[1] * k + r[1] * s];
  return { cast, at: [x, z], yaw, turn: turned(yaw), mug: through([[-0.2, p(1.12, 0.3, 0.14)], [CHEERS + 0.05 + late, p(1.18, 0.32, 0.14)], [CHEERS + 0.65 + late, p(arm - 0.07, 0.3, 0.2)], [LIFT + 0.6, p(arm, 0.27, 0.22)], [9, p(arm, 0.27, 0.22)]]) };
};
export const NERINA = round('nerina', 172, { high: 0.012, arm: 1.96 }),
  GUESTS = [
    round(ANSELMO.cast, 121, { far: 0.74, close: ANSELMO.close }), round('ondina', 222, { high: -0.012, arm: 1.84 }), round(LEANDRO.cast, 271, { far: 0.74, close: LEANDRO.close }),
    other('m11', 18.8, 3.15, 96), other('f03', 18.55, 1.95, 84, 0.1, 1.82), other('f15', 17.4, 3.1, 80, 0.2, 1.8), other('sm1', 17.1, 2.15, 95, 0.05), other('m10', 22.25, 5.68, 290, 0.15), other('sf2', 15.9, 2.7, 85, 0.15, 1.8),
  ];
const mugOf = q => ({ make: async () => (await import('../mug.js')).mug({ coffee: true }), at: t => { const p = q.mug(t); return [p[0], p[1] - 0.05, p[2]]; }, turn: () => [0, q.turn, 0] });
/** The round a mug makes in the hand of the hero. */
const HOLDS = { thumb: [0.3, 0.2, 0.15, 0], index: [0.58, 0.66, 0.36, 0], middle: [0.62, 0.7, 0.4, 0], ring: [0.66, 0.74, 0.42, 0], little: [0.74, 0.82, 0.42, 0] };
/** Where the middle of a hand is that holds a mug: its wall lies in the palm. */
export const beside = ([x, y, z], yaw, k = 0.024) => [x + Math.cos(yaw * RAD) * k, y, z + Math.sin(yaw * RAD) * k];
/** What `terrace` (src/film/terrace.js) takes, for a shot whose first second is second `from` of `roof`. sun: bearing and height, as the shot's own. */
export const party = (sun, from = 0) => {
  const at = f => t => f(t + from),
    shifted = K => K.map(([t, v]) => [t - from, v]),
    a = NERINA.yaw * RAD, r = [Math.cos(a), 0, Math.sin(a)], f = [Math.sin(a), 0, -Math.cos(a)],
    seconds = Array.from({ length: 61 }, (_, i) => i * 0.1);
  return ['terrace', {
    sun,
    light: {
      day: shifted([[0, [0.88, 0.77, 0.77]], [LIFT, [0.88, 0.77, 0.77]], [LIFT + 0.8, [0.46, 0.4, 0.46]], [DUSK, [0.05, 0.055, 0.1]]]),
      lamp: shifted([[0, 0.74], [LIFT, 0.74], [DUSK, 1.5]]),
      sun: shifted([[0, [4.8, 2.8, 1.4]], [LIFT, [4.8, 2.8, 1.4]], [LIFT + 1, [0, 0, 0]]]),
      room: shifted([[0, 0.45], [LIFT, 0.45], [DUSK, 0.12]]),
      glow: 1.2,
    },
    lamps: [{ at: [23.9, 21.9, 1.9], to: [20.7, 20.9, 2.7], color: 0xffcf9c, k: shifted([[0, 11], [LIFT, 11], [LIFT + 1.2, 0]]), angle: 0.6 }],
    lead: { who: 'nerina', at: NERINA.at, y: FLOOR, yaw: NERINA.yaw, look: [[-9, [21.2, 20.95, 2.6], 0.15], [CHEERS + 0.45 - from, [24.5, 21.2, 2.4], 0.15, 0.5]], pose: { smile: 1.15, squint: 0.15, open: 0.25 }, hands: { R: { grip: HOLDS, point: [7.6, 4.7, -3.2], at: seconds.map(t => [t, at(NERINA.mug)(t)]), palm: [[0, [-r[0] + f[0] * 0.1, 0.05, -r[2] + f[2] * 0.1]]], fingers: [[0, [f[0] * 0.95 - r[0] * 0.1, 0.35, f[2] * 0.95 - r[2] * 0.1]]], pole: [[0, [r[0] * 0.8 - f[0] * 0.2, -1, r[2] * 0.8 - f[2] * 0.2]]] } } },
    people: GUESTS.map(q => ({ cast: q.cast, close: q.close, at: q.at, y: FLOOR, yaw: q.yaw, look: [[-9, [MIDDLE[0], 21.0, MIDDLE[1]]], [CHEERS + 0.4 - from, [23.5, 21.3, 2.6]]], mood: [[-9, 'smile', 0.85], [CHEERS - from, 'delight', 0.95]], do: [[-9, 'attentive', 0.6]], arms: [[-9, 'grasp', 'R'], [-9, 'hang', 'L']], reach: { R: t => [1, beside(at(q.mug)(t), q.yaw), 'palm'] } })),
    things: [...GUESTS, NERINA].map(q => mugOf({ ...q, mug: at(q.mug) })),
  }];
};
