import { LOOK, along, lengthOf, over, shot } from './table.js';

const id = 'beach', shore = along(1902, 985, 6);

export default {
  ...shot(id, '10_beach'), ...LOOK, time: [[0, 'noon']], sun: { az: 238, el: 38 }, take: 2, clock: 41,
  craft: {},
  build: [['full'], ['without', ['hz-wall']], ['footprints', Array.from({ length: 22 }, (_, i) => [...shore(-1.9 + i * .66, Math.sin(i * .5) * .1, 0).filter((_, k) => k !== 1), 6, i % 2 ? 1 : -1])]],
  words: [over(id, 'Waves wash away footprints')],
  cam: { f: 0, hand: .04, keys: [
    { t: 0, p: shore(-1.9, -.72, .62), look: shore(1.0, .0, -.52), mm: 21 },
    { t: lengthOf(id), p: shore(-1.5, -.8, .8), look: shore(2.4, .15, -.3), mm: 21 }], ends: [1, 1] },
};
