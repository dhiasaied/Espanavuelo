import { LOOK, along, caption, lengthOf, over, shot } from './table.js';

const FILE = '11_small', SHUTTERS = 'Shutters come down at night', DAY = lengthOf('open'), NIGHT = lengthOf('shut'), pavement = along(-262, -1318, -45), born = along(1090, 216, -143), door = along(541 - 5.6, 539 + 5.8, -136);
const quick = (id, text, more, from, to) => ({ ...shot(id, FILE), ...LOOK, craft: { weather: more.wet }, words: [over(id, text)], ...more, cam: { f: 0, hand: .05, close: .03, keys: [{ t: 0, ...from }, { t: lengthOf(id), ...to }], ends: [1, 1] } });

export const flower = quick('flower', 'Flowers in the pavement', { time: [[0, 'morning']], sun: { az: 226, el: 20 }, take: 2 }, { p: [-262, 1.0, -1318], look: [-261.5, .1, -1319], mm: 24 }, { p: [-261.8, .85, -1318.3], look: [-261.3, .1, -1319.3], mm: 24 });
export const parakeets = quick('parakeets', 'Wild parakeets', { time: [[0, 'morning']], sun: { az: 215, el: 48 }, take: 2, centre: [428.5, 769] }, { p: [428.25, .3, 768.75], look: [430, .13, 770.05], mm: 46 }, { p: [428.5, .27, 768.95], look: [430, .13, 770.05], mm: 46 });
export const cat = quick('cat', 'An old town cat', { time: [[0, 'noon']], sun: { az: 118, el: 52 }, take: 2, empty: [[664.6, 595.8, 7, 'people', 1]] }, { p: [662.8, .4, 597.4], look: [664.6, .24, 595.8], mm: 46 }, { p: [663.1, .36, 597.1], look: [664.6, .24, 595.8], mm: 46 });
export const umbrellas = quick('umbrellas', 'Umbrellas when it rains', { time: [[0, 'dusk']], wet: 1, take: 3 }, { p: born(0, 1, 1.3), look: born(12, 3.4, 1.9), mm: 32 }, { p: born(.6, 1.2, 1.3), look: born(12, 3.4, 1.9), mm: 32 });
export const open = quick('open', '', { time: [[0, 'noon']], take: 2, words: [caption(SHUTTERS, 0, DAY + NIGHT)] }, { p: door(.4, 0, 1.55), look: door(3.4, -3.2, 1.7), mm: 24 }, { p: door(.5, 0, 1.55), look: door(3.5, -3.2, 1.7), mm: 24 });
export const shut = quick('shut', '', { time: [[0, 'night']], take: 2, words: [caption(SHUTTERS, -DAY, NIGHT)] }, { p: door(.5, 0, 1.55), look: door(3.5, -3.2, 1.7), mm: 24 }, { p: door(.7, 0, 1.55), look: door(3.7, -3.2, 1.7), mm: 24 });
