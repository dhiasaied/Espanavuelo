import { MORNING } from './02_sea.js';
// The fall: from 400 metres over the Passeig de Gracia down between its roofs, to a Bicing station, and dead still beside a gloved hand on the handlebar and the lamp of the dock. On the fourth beat the lock clicks, the lamp turns green, and the bike rolls back out of its dock.
const B = [-555.44, -696.02], YAW = .82, on = (ahead, right = 0) => [B[0] + Math.sin(YAW) * ahead + Math.cos(YAW) * right, B[1] - Math.cos(YAW) * ahead + Math.sin(YAW) * right], at = (ahead, right, y) => { const [x, z] = on(ahead, right); return [x, y, z]; };
export default {
  id: 'fall', file: '04_fall', beats: 5, time: [[0, 'dawn']], sun: MORNING, ev: [[0, .3], [1.1, .3], [1.7, .25]], warmth: .2, take: 8, haze: .12, free: B, lock: 2.4, cells: { reach: 1500 }, clear: false,
  build: [['grade', { con: 1.62, sat: 1.3, cool: 1.2, warm: .4, bloom: .05, key: [[0, .52], [1.5, .48], [1.9, .46]] }], ['prune', [[...on(3, 3), 9], [...on(12, 12), 11], [...on(20, 26), 12], [...on(6, -7), 6], [...on(0, -7), 8], [...on(1, -18), 11]]]],
  lead: { who: 'hidden', ride: { pts: [on(-9), on(-4), on(0), on(1)], speed: [[0, 0], [2.42, 0], [2.7, -.55], [3, -.7]], start: 9 }, tray: ['parcel', 'pigeon'], wind: .1, coast: 0 },
  key: { p: [2.2, 2.6, -1.2], at: [.2, 1, .3], k: [[0, 0], [1.4, 0], [1.8, 26]], c: 0xffd9ae, angle: .5, reach: 9 },
  hud: { on: { meter: 2.4, points: 9, map: 9, ways: 9, speed: 9 }, time: [0, 1] },
  cam: { f: 4, fine: 2, close: .05, log: 1, hand: .12, keys: [
    { t: 0, p: at(20, -190, 420), look: at(2, -12, 0), mm: 24, focus: 400, roll: 8 },
    { t: .95, p: at(9, -56, 118), look: at(1, -3, 0), mm: 24, focus: 120, roll: -6 },
    { t: 1.5, p: at(.2, -4.4, 8), look: at(.4, 0, .9), mm: 25, focus: 8, roll: -2 },
    { t: 1.8, p: at(.10, -.62, 1.72), look: at(.60, -.07, .93), mm: 25, focus: 1.05, roll: 0, stop: 1 },
    { t: 2.35, p: at(.20, -.58, 1.60), look: at(.65, -.08, .85), mm: 26, focus: .95, roll: 0 },
    { t: 3, p: at(.34, -.48, 1.34), look: at(.72, -.10, .74), mm: 28, focus: .8, roll: 0 }], ends: [1, 0] },
};
