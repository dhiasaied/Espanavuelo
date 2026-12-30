import { row, cue } from './card.js';
import { LOOK, MORNING } from './indoors.js';
const { beats } = row('up'),
  SIGN = cue('up', 'sign'),
  BEAT = 0.6,
  STEP = BEAT / 2,
  MIDDLE = 11.78;
/** The open stairs of the Orbit (tools/norrsken/orbit.mjs): two flights of eleven treads with a landing between them. */
const GO = 0.2723,
  RISE = 0.17273,
  tread = n => (n < 0 ? [50.52 + GO * (n + 0.5), 4.1] : n < 11 ? [50.52 + GO * (n + 0.5), 4.1 + RISE * (n + 1)] : n < 15 ? [53.52 + (n - 10.6) * 0.27, 6.0] : n < 26 ? [54.515 + GO * (n - 14.5), 6.0 + RISE * (n - 14)] : [57.51 + 0.36 * (n - 25.6), 7.9]);
const falls = (from, first, n, by) => Array.from({ length: n }, (_, i) => { const [x, y] = tread(first + i * by); return [from + i * STEP, x - 0.02, y, MIDDLE]; });
const climbing = async s => (await import('../climb.js')).climb([
  { from: -1, yaw: 90, cycle: STEP, falls: falls(-0.6, 3, 7, 2) },
  { from: BEAT, yaw: 90, cycle: STEP, falls: falls(0, 15, 9, 2) },
  { from: SIGN, yaw: 304, walk: t => [74.95 - 0.55 * (t - SIGN), 7.9, 3.42 - 0.37 * (t - SIGN)] },
])(s);
export default {
  id: 'up', file: '11_up', beats, set: 'house', grain: 0.6, look: LOOK,
  words: [{ kind: 'place', t: BEAT, len: SIGN, text: 'REMOTELY.WORKS', size: .023, at: [.5, .86] }],
  cam: { hand: 0.35, f: 0, close: 0.05, keys: [{ t: 0, p: [53.0, 6.52, 13.32], look: [52.02, 5.12, 11.72], mm: 32 }, { t: BEAT, p: [53.85, 7.0, 13.32], look: [53.08, 5.8, 11.72], mm: 32 }] },
  cuts: [
    { t: BEAT, cam: { hand: 0.5, f: 0, close: 0.05, keys: [{ t: 0, p: [59.2, 9.3, 12.1], look: [55.6, 7.75, 11.76], mm: 34 }, { t: BEAT, p: [60.1, 9.42, 12.1], look: [57.4, 9.05, 11.78], mm: 34 }] } },
    { t: SIGN, cam: { hand: 0.4, f: 0, close: 0.05, keys: [{ t: 0, p: [76.3, 9.5, 4.02], look: [71.9, 9.62, 0.6], mm: 25 }, { t: BEAT, p: [75.7, 9.5, 3.72], look: [71.9, 9.66, 0.6], mm: 26 }] } },
  ],
  play: {
    hour: MORNING, floor: 2, floors: [1, 2], crowd: { share: 1.2, take: 2 },
    players: [{ who: 'nerina', at: [52, MIDDLE], floor: 2, yaw: 90, look: [[-1, [62, 9.8, 11.6], 0.1]], pose: { smile: 0.4 } }],
    build: [climbing],
  },
};
