import { lengthOf, over, shot } from './table.js';

const id = 'nave';

export default {
  ...shot(id, '07_nave'), set: 'temple', ev: .08, warmth: .15, halation: .2,
  play: { hour: '2026-05-20T08:10:00+02:00', to: '2026-05-20T19:10:00+02:00' },
  words: [over(id, 'Sun through stained glass')],
  cam: { f: 0, hand: .04, keys: [
    { t: 0, p: [46, 1.6, 2.4], look: [14, 9, -1.5], mm: 18 },
    { t: lengthOf(id), p: [40, 2.3, 1.6], look: [10, 11, -.8], mm: 18.5 }], ends: [1, .8] },
};
