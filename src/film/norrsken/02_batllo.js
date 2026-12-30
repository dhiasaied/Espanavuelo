import { row } from './card.js';
import { morning, grade, over, LOOK } from './morning.js';
/** Metres out of the front, to the right along it, up. */
const at = (out, right, y) => [-421 + .7295 * out - .684 * right, y, -521 - .684 * out - .7295 * right], flat = p => [p[0], p[2]];
export default {
  id: 'batllo', file: '02_batllo', beats: row('batllo').beats, ...LOOK, sun: morning(84, 19), ev: .2, take: 4,
  build: [grade(), ['prune', [[...flat(at(12, 0, 0)), 16], [...flat(at(26, 3, 0)), 14]]]],
  words: [over('batllo', 'you')],
  cam: { f: 0, fine: 2, hand: .08, keys: [
    { t: 0, p: at(6, 4.5, 10.5), look: at(0, -1, 14), mm: 22, roll: -5 },
    { t: .4, p: at(6.8, 4, 17), look: at(0, -1.2, 20.5), mm: 22, roll: -3 },
    { t: .8, p: at(9, 3.4, 25.5), look: at(-1.5, -1.6, 27), mm: 23, roll: 0 },
    { t: 1.2, p: at(12, 2.6, 34), look: at(-4, -2, 29), mm: 25, roll: 3 }], ends: [1, 1] },
};
