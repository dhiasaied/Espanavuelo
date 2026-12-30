import { row } from './card.js';
import { toOwn, toWorld } from '../../norrsken/entrance.js';
import { through } from './revolving.js';
import { DUSK, LENGTH, LIFT, MIDDLE, party } from './party.js';
import end from './16_end.js';
const SUN = [214, 5.2],
  GO = LIFT - 0.35,
  T = LENGTH - GO,
  own = ([x, y, z]) => { const [a, b] = toOwn(x, z); return [a, y, b]; },
  [first] = end.cam.keys,
  GOAL = own(first.p(0)),
  ON = own(first.p(0.1));
/** From 0 to 1 with no speed at the start and slope m at the end. */
const ease = (u, m) => u * u * (3 - 2 * u) + m * (u * u * u - u * u);
/** The place of the lens round the middle of the party: distance, height over the floor, angle; the first two change by ratio, as in the zoom, and all three arrive with the speed at which `end` goes on. */
const polar = ([x, y, z]) => [Math.log(Math.hypot(x - MIDDLE[0], z - MIDDLE[1])), Math.log(y - 19.5), Math.atan2(z - MIDDLE[1], x - MIDDLE[0])];
const START = [23.9, 21.06, 2.3],
  A = polar(START), B = polar(GOAL), C = polar(ON),
  M = B.map((b, i) => ((C[i] - b) / 0.1) * T / (b - A[i]));
const fly = t => { const u = Math.min(1, Math.max(0, (t - GO) / T)), [d, h, a] = A.map((v, i) => v + (B[i] - v) * ease(u, M[i])); return [MIDDLE[0] + Math.exp(d) * Math.cos(a), 19.5 + Math.exp(h), MIDDLE[1] + Math.exp(d) * Math.sin(a)]; };
const gaze = through([[-0.5, [20.7, 20.93, 2.42]], [0.5, [20.7, 20.95, 2.42]], [GO, [20.7, 21.1, 2.42]], [LIFT + 0.55, [20.9, 20.7, 2.8]], [LIFT + 1.15, [24.5, 18.9, 3.6]], [LENGTH, own(first.look(0))], [LENGTH + 0.3, own(end.cam.keys[3].look(0.3))]]);
const world = f => t => { const [x, y, z] = f(t), [a, b] = toWorld(x, z); return [a, y, b]; },
  p = world(fly),
  look = world(gaze);
export default {
  id: 'roof', file: '15_roof', beats: row('roof').beats, time: [[0, 'sunset'], [LIFT, 'sunset'], [DUSK, 'lit']], sun: { az: SUN[0], sun: 0xffb080 }, ev: [[0, 0.1], [LIFT, 0.1], [DUSK, 0.25]], warmth: 0.2, haze: 0.5, take: 6, sea: 1, lights: 1, stars: 0.6, cells: { reach: 3600, max: 150 }, centre: [1570, 1985],
  cam: { f: 0, fine: 2, hand: [[0, 0.3], [GO, 0.2], [LENGTH, 0.04]], close: 0.1, keys: Array.from({ length: 37 }, (_, i) => ({ t: i * 0.1, p, look, mm: i * 0.1 <= GO ? 34 : 25 + 9 * (1 - ease(Math.min(1, (i * 0.1 - GO) / 0.9), 0)) })) },
  build: [party(SUN)],
};
