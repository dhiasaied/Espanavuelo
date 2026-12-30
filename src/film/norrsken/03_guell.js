import { row } from './card.js';
import { morning, grade, over, LOOK } from './morning.js';
const TOP = 130.9 + 17.55, at = (x, z, y) => [-1415 + x, TOP + y, -2942 + z], who = (id, x, z, yaw, o) => ({ who: id, at: [-1415 + x, -2942 + z], sea: TOP, yaw, ...o });
export default {
  id: 'guell', file: '03_guell', beats: row('guell').beats, ...LOOK, sun: morning(112, 16), ev: .3, take: 7, sea: 1, marks: { reach: 4200 }, centre: [-1440, -2990],
  build: [grade({ key: .55 }), ['folk', [who('tourist_woman', -31.6, -35.6, 134, { L: 'point' }), who('dad', -41, -36.2, 160, {}), who('old_woman', -46, -47, 60, { v: .7 }), who('old_man', -46.7, -46.2, 60, { v: .7 })]], ['prune', [[-1427, -2988, 14], [-1412, -2968, 16], [-1395, -2985, 22], [-1400, -3010, 18]]]],
  words: [over('guell', 'cross')],
  cam: { f: 0, fine: 2, close: .04, hand: .08, keys: [
    { t: 0, p: at(-28.3, -55.2, 1.15), look: at(-20.6, -43, 1), mm: 20, roll: -3 },
    { t: .4, p: at(-28.6, -51, 1.9), look: at(-17, -36, 1.2), mm: 20.5, roll: -1 },
    { t: .8, p: at(-28.9, -46.4, 4), look: at(-11, -26, 1.2), mm: 21.5, roll: 1 },
    { t: 1.2, p: at(-28.6, -41, 7.6), look: at(-6, -14, 1), mm: 23, roll: 3 }], ends: [1, 1] },
};
