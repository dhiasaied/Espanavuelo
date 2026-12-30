import { LOOK, caption, lengthOf, row, shot } from './table.js';

const id = 'air', { haze } = row(id).cues;

export default {
  ...shot(id, '03_air'), ...LOOK, time: [[0, 'morning']], sun: { az: 96, el: 26 }, haze: .62, take: 2, sea: 1, cells: { reach: 3400, max: 150 },
  craft: { start: { haze: 0 }, steps: [{ t: haze, to: { haze: 1 } }] },
  words: [caption('Haze softens the distance', haze[0], lengthOf(id))],
  cam: { f: 0, hand: .04, keys: [
    { t: 0, p: [150, 292, -3990], look: [300, 76, -1700], mm: 32 },
    { t: lengthOf(id), p: [190, 272, -3800], look: [312, 72, -1700], mm: 32 }], ends: [1, 1] },
};
