import { row } from './card.js';
import { over } from './morning.js';
export default {
  id: 'inside', file: '04_inside', beats: row('inside').beats, set: 'temple', time: [[0, 'dawn']], ev: .05, warmth: .2,
  play: { hour: '2026-06-21T09:30:00+01:00' },
  words: [over('inside', 'all', { whole: 'all of this' })],
  cam: { f: 0, fine: 2, hand: .08, keys: [
    { t: 0, p: [43, 1.7, 1.6], look: [14, 11, -1], mm: 18, roll: -3 },
    { t: .6, p: [31, 4.2, 1.1], look: [6, 21, -.6], mm: 18, roll: 0 },
    { t: 1.2, p: [18, 10, .6], look: [0, 42, -.2], mm: 18.5, roll: 4 },
    { t: 1.8, p: [6.5, 20, .2], look: [-.1, 62, 0], mm: 19.5, roll: 10 }], ends: [1, 1] },
};
