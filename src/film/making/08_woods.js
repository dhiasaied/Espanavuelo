import { LOOK, along, caption, lengthOf, row, shot } from './table.js';

const id = 'woods', { rays } = row(id).cues, clearing = along(-5820, -860, 97);

export default {
  ...shot(id, '08_woods'), ...LOOK, time: [[0, 'morning']], sun: { az: 103, el: 16 }, take: 2,
  craft: { start: { rays: 0 }, steps: [{ t: rays, to: { rays: 1 } }] },
  words: [caption('Sunbeams fade into mist', rays[0], lengthOf(id))],
  cam: { f: 0, hand: .05, keys: [
    { t: 0, p: clearing(-.6, -.6, 1.7), look: clearing(20, .2, 4.2), mm: 21 },
    { t: lengthOf(id), p: clearing(1.6, .5, 1.75), look: clearing(20, .9, 4.0), mm: 22 }], ends: [1, 1] },
};
