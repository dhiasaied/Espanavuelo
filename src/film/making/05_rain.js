import { LOOK, along, caption, lengthOf, row, shot } from './table.js';

const id = 'rain', { rain, mirror } = row(id).cues, square = along(443, 792, 0);

export default {
  ...shot(id, '05_rain'), ...LOOK, time: [[0, 'night']], take: 4, ev: .2,
  wet: [[0, 0], [rain[0], 0], [mirror[1], 1], [lengthOf(id), 1]],
  craft: { weather: 1 },
  words: [caption('Then it rains', rain[0], mirror[0]), caption('Wet stone mirrors the lamps', mirror[0], lengthOf(id))],
  cam: { f: 0, hand: .05, keys: [
    { t: 0, p: square(-1, -4.5, 1.5), look: square(29, -2, 5.6), mm: 19 },
    { t: lengthOf(id), p: square(5, -3.2, .8), look: square(29, .5, 3.6), mm: 20 }], ends: [1, .7] },
};
