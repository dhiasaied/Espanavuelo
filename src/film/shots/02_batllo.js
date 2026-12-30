// Casa Batllo: up its front in the morning sun, past the balconies like masks and the skin of broken glass, over the scales of the dragon's back to the cross.
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
import { MORNING } from './02_sea.js';
const me = cut.shots.find(s => s.id === 'batllo'), at = (out, right, y) => [-421 + .7295 * out - .684 * right, y, -521 - .684 * out - .7295 * right], flat = p => p.filter((_, i) => i !== 1); // metres out of the front, to the right along it, up
export default {
  id: 'batllo', file: '02_batllo', beats: me.beats, time: [[0, 'dawn']], sun: { ...MORNING, az: 74, el: 21 }, ev: .18, warmth: .2, take: 4, leaves: 0, haze: .45,
  build: [['grade', { con: 1.5, sat: 1.3, cool: 1.2, warm: .4, bloom: .06, key: .52 }], ['prune', [[...flat(at(12, 0, 0)), 16], [...flat(at(26, 3, 0)), 14]]]],
  cam: { f: 0, fine: 2, hand: .1, keys: [
    { t: 0, p: at(12.5, -7.5, 5), look: at(0, .5, 9.5), mm: 21, roll: -7 },
    { t: .6, p: at(14, -6, 13), look: at(0, 0, 17.5), mm: 21, roll: -4 },
    { t: 1.2, p: at(15.5, -1.5, 23.5), look: at(0, -.5, 24.5), mm: 22, roll: 1 },
    { t: 1.8, p: at(14.5, 4.5, 33), look: at(-2.5, -1.5, 27.5), mm: 23, roll: 5 }], ends: [1, 1] },
};
