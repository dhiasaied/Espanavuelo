import cut from '../../../tools/score2.cut.json' with { type: 'json' };
import { BRAND } from '../amazon.js';
import { ease } from './slide.js';
import interview from './16_interview.js';

const { beats, cues } = cut.shots.find(s => s.id === 'offices');
const at = cue => cues[cue] * cut.beat, length = beats * cut.beat;
const preRoll = length - at('four'), opening = interview.cam.keys[0];
export const fourthOffice = {
  ...interview, id: 'office_amazon', beats: beats - cues.four, words: [], cuts: [],
  play: { ...interview.play, preRoll },
  cam: { ...interview.cam, hand: 0, keys: [{ ...opening, mm: 36 }, { ...opening, t: preRoll }] },
};

const jobs = [
  ['office_supersonik', 'Supersonik', 'Software Engineer'],
  ['office_factorial', 'Factorial', 'Director of Global SEO'],
  ['office_perk', 'Perk', 'Senior Data Analyst'],
  [fourthOffice.id, BRAND === 'amazon' ? 'Amazon  ·  Night shift' : 'Nit de Reis Logistics  ·  Night shift', 'Logistics Scheduler'],
];

function layout(t) {
  const split = cue => 1 - .5 * ease(t, at(cue), .24);
  const zoom = ease(t, at('zoom'), length - at('zoom'));
  const header = .12 * (1 - zoom), x = u => 1 - (1 - u) * (1 + zoom), y = v => 1 - (1 - v) * (1 + zoom) * (1 - header);
  const left = x(0), mid = x(split('two')), top = y(0), first = y(split('three')), second = y(split('four'));
  return {
    header, zoom, selected: ease(t, at('select') - .06, .18),
    boxes: [[left, mid, top, first], [mid, 1, top, second], [left, mid, first, 1], [mid, 1, second, 1]],
  };
}

const plates = jobs.map(([src], i) => {
  const mask = t => layout(t).boxes[i];
  return {
    src, mask, from: src === fourthOffice.id ? 1 - Math.round(at('four') * 60) : 1,
    pan(t) {
      const [l, r, top, bottom] = mask(t), scale = Math.max(r - l, bottom - top);
      return [(l + r - 1) / 2, (top + scale / 2 - .5) * 9 / 16, scale];
    },
  };
});

export default {
  id: 'offices', file: '15_offices', beats, set: 'plates', time: [[0, 'two']],
  play: { plates },
  words: [{ kind: 'jobs', t: 0, len: length, live: length, hold: 1, jobs, layout,
    text: 'Practice interviews for ', accent: 'real jobs at real companies' }],
  cam: { f: 0, hand: 0, keys: [{ t: 0, p: [0, 1, 4], look: [0, 1, 0], mm: 35 }] },
};
