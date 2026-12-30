import { row } from './card.js';
import { morning, aloft, over, LOOK } from './morning.js';
/** Gulls: place at second 0, bearing, metres a second. They fly as fast as the lens, and the first crosses it at the cue. */
const GULLS = [[2190.4, 3.1, 2345.1, -22.37, 277.2, 0], [2193.1, 4.6, 2337.8, -23.43, 278.8, 0], [2178.8, 6.6, 2333.5, -23.86, 280.7, 0], [2192.7, 9.4, 2316, -26.32, 282.4, 0]];
export default {
  id: 'sea', file: '01_sea', beats: row('sea').beats, ...LOOK, sun: morning(), ev: .2, take: 3, sea: 1, cells: { reach: 3600, max: 150 },
  build: [aloft(), ['openSea'], ['gulls', GULLS]],
  words: [over('sea', 'Every morning', { t: .3 })],
  cam: { f: 0, fine: 2, hand: .1, keys: [
    { t: 0, p: [2196, 2.4, 2345], look: [1500, 72, 1000], mm: 34, roll: -3 },
    { t: .6, p: [2118, 5.5, 2180], look: [1390, 66, 700], mm: 31, roll: -1 },
    { t: 1.2, p: [1960, 42, 1830], look: [1040, 42, -260], mm: 28, roll: 3 },
    { t: 1.8, p: [1690, 135, 1280], look: [690, 20, -1100], mm: 27, roll: 2 }], ends: [1, 1] },
};
