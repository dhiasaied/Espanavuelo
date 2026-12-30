import { LOOK, lengthOf, over, ramp, round, shot } from './table.js';

const id = 'day', len = lengthOf(id), RAD = Math.PI / 180, LATITUDE = 41.4 * RAD, TILT = 20 * RAD, DARK = 5.9;
/** Where the sun of late May stands over Barcelona at an hour of true solar time, as a bearing and a height in degrees. */
function sunAt(hour) {
  const turn = (hour - 12) * 15 * RAD, high = Math.asin(Math.sin(LATITUDE) * Math.sin(TILT) + Math.cos(LATITUDE) * Math.cos(TILT) * Math.cos(turn));
  return { az: 180 + Math.atan2(Math.sin(turn), Math.cos(turn) * Math.sin(LATITUDE) - Math.tan(TILT) * Math.cos(LATITUDE)) / RAD, el: high / RAD };
}
/** The sun's whole way in one shot. Once it is down, the moon of the game's night rises where it went, for the photograph of the sky turns with them and must not jump. */
const sun = t => { const q = sunAt(5.0 + 14.3 * Math.min(1, t / DARK)); return { az: q.az, el: q.el + (36 - q.el) * ramp(t, DARK, DARK + .7) }; };

export default {
  ...shot(id, '04_day'), ...LOOK, sun, steady: 1, haze: .62, take: 5, sea: 1, shadow: 220, cells: { reach: 3000, max: 120 }, traffic: .6,
  time: [[0, 'dawn'], [.9, 'morning'], [2.6, 'noon'], [4.3, 'golden'], [5.1, 'sunset'], [5.75, 'dusk'], [6.5, 'night'], [len, 'night']],
  craft: {},
  words: [over(id, 'One day, dawn to night')],
  cam: { f: 0, hand: .04, keys: [
    { t: 0, p: round(212, 262, 84), look: round(225, 8, 116), mm: 24 },
    { t: len, p: round(232, 240, 92), look: round(225, 8, 117), mm: 24 }], ends: [1, .8] },
};
