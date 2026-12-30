import { row, cue } from './card.js';
import { dive } from './dive.js';
const at = name => cue('zoom', name);
/** The middle of the revolving door, on the glass, at the height of the eyes. The last key is the first of shot door (08_door.js) and arrives there at the pace of a walk, as that shot goes on. */
export const DOOR = [1555.6, 1.9, 1986];
export const WAY = dive(DOOR, [
  { t: 0, far: 4075, from: -17.2, high: 214, yaw: 0, down: 11, mm: 27, rest: .85 },
  { t: at('rush'), far: 3950, from: -16.8, high: 290, yaw: -2, down: 28, mm: 25, roll: 2 },
  { t: at('stop1'), far: 3100, from: -14, high: 700, yaw: -3, down: 24, mm: 24, rest: .8 },
  { t: at('stop2'), far: 1190, from: 1, high: 205, yaw: -6, down: 13, mm: 24, rest: .8 },
  { t: 3.62, far: 232, from: -24, high: 58, yaw: 0, down: 12, mm: 24, roll: -3 },
  { t: at('stop3'), far: 42, from: -74, high: 8.5, yaw: 0, down: 7, mm: 24, rest: .55 },
  { t: row('zoom').beats * .6, far: 4.43, from: -118.55, high: 1.78, yaw: -.26, down: -5.44, mm: 24, rest: .83 }]);
