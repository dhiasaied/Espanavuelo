import { LOOK, caption, lengthOf, row, shot } from './table.js';

const id = 'harbour', { mirror } = row(id).cues;

export default {
  ...shot(id, '09_harbour'), ...LOOK, time: [[0, 'golden']], sun: { az: 285, el: 9 }, take: 2,
  craft: { water: 1, start: { water: 0 }, steps: [{ t: mirror, to: { water: 1 } }] },
  build: [['moored', 1374, 1149]],
  words: [caption('Water mirrors the harbour', mirror[0], lengthOf(id))],
  cam: { f: 0, hand: .05, keys: [
    { t: 0, p: [1372, .9, 1149], look: [1392, 4.6, 1189], mm: 20 },
    { t: lengthOf(id), p: [1376.5, 1.05, 1148.6], look: [1393.5, 4.5, 1189], mm: 20 }], ends: [1, 1] },
};
