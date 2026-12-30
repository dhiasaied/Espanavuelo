import { row } from './card.js';
import { morning, grade, over, LOOK } from './morning.js';
const at = (x, z, y) => [-677.5 + x, 38.7 + y, -921.8 + z];
export default {
  id: 'pedrera', file: '05_pedrera', beats: row('pedrera').beats, ...LOOK, sun: morning(106, 13), ev: .2, take: 5, sea: 1, marks: { reach: 4200 },
  build: [grade()],
  words: [over('pedrera', 'all of', { kept: 4, whole: 'all of this' })],
  cam: { f: 0, fine: 2, hand: .08, keys: [
    { t: 0, p: at(-28.4, 7, 33.2), look: at(-4, -10, 36.3), mm: 23, roll: -4 },
    { t: .4, p: at(-28.6, 7.8, 34.7), look: at(20, -30, 38), mm: 25, roll: -2 },
    { t: .8, p: at(-29, 8.8, 36.6), look: at(200, -190, 56), mm: 29, roll: 0 },
    { t: 1.2, p: at(-29.6, 10, 39), look: at(500, -460, 82), mm: 36, roll: 2 }], ends: [1, 1] },
};
