// Park Guell: along the winding bench, a hand's breadth off the broken tiles, and all the city down to the sea behind it.
// The bench is written in metres from the park's own origin; TOP is the height of the terrace above the sea.
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
import { MORNING } from './02_sea.js';
const me = cut.shots.find(s => s.id === 'guell');
const TOP = 130.9 + 17.55, at = (x, z, y) => [-1415 + x, TOP + y, -2942 + z];
const who = (id, x, z, yaw, o) => ({ who: id, at: [-1415 + x, -2942 + z], sea: TOP, yaw, ...o });
export default {
  id: 'guell', file: '02_guell', beats: me.beats, time: [[0, 'dawn']], sun: { ...MORNING, az: 232, el: 24 }, ev: .55, warmth: .2, take: 7, leaves: 0, sea: 1, haze: .5, marks: { reach: 4200 }, centre: [-1440, -2990],
  build: [['folk', [
    who('tourist_man', -30.6, -36.5, 128, { R: 'film', has: ['phone'] }), who('tourist_woman', -31.6, -35.6, 134, { L: 'point' }), who('dad', -41, -36.2, 160, {}), who('teen', -42, -35.6, 172, { R: 'film', has: ['phone'] }), who('old_woman', -46, -47, 60, { v: .7 }), who('old_man', -46.7, -46.2, 60, { v: .7 }), who('student_f', -52, -40, 100, { v: 1.1 })]], ['grade', { con: 1.5, sat: 1.32, cool: 1.2, warm: .4, bloom: .06, key: .60 }], ['prune', [[-1427, -2988, 14], [-1412, -2968, 16], [-1395, -2985, 22], [-1400, -3010, 18]]]],
  cam: { f: 4, fine: 2, close: .04, hand: .08, keys: [
    { t: 0, p: at(-28.2, -58.5, 1.0), look: at(-22, -46, .9), mm: 20, roll: -3, focus: 3 },
    { t: .6, p: at(-28.4, -52.8, 1.3), look: at(-19.5, -40, 1.1), mm: 20, roll: 0, focus: 5 },
    { t: 1.2, p: at(-28.8, -47, 2.6), look: at(-14, -30, 1.5), mm: 21, roll: 2, focus: 9 },
    { t: 1.8, p: at(-28, -41, 5), look: at(-8, -18, 1.2), mm: 23, roll: 3, focus: 16 }], ends: [1, 1] },
};
