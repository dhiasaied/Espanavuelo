import { LOOK, along, caption, lengthOf, row, shot } from './table.js';

const { sun, sky, bounce } = row('street').cues, { glow } = row('leaves').cues, ferran = along(541, 539, -136), plane = along(-406.3, -535.6, 110);
/** Every part of the light is away but the colours of things, which then get the same light from all sides. */
const BARE = { sun: 0, sky: 0, bounce: 0, mirrors: 0, haze: 0, rays: 0, even: 2.4 };

export const street = {
  ...shot('street', '02_street'), ...LOOK, time: [[0, 'noon']], sun: { az: 245, el: 40 }, take: 6,
  craft: { start: BARE, steps: [{ t: sun, to: { sun: 1, even: .3 } }, { t: sky, to: { sky: 1, even: 0 } }, { t: bounce, to: { bounce: 1 } }] },
  words: [caption('Only colours, no light', 0, sun[0]), caption('Sunlight and shadows', sun[0], sky[0]), caption('Light from the sky', sky[0], bounce[0]), caption('Light bounces off walls', bounce[0], lengthOf('street'))],
  cam: { f: 0, hand: .05, keys: [
    { t: 0, p: ferran(-1, .2, 1.65), look: ferran(29, .6, 5.6), mm: 21 },
    { t: lengthOf('street'), p: ferran(6.5, .5, 1.6), look: ferran(36, .4, 5.2), mm: 22 }], ends: [1, 1] },
};
/** Up into the crown of a plane tree on Passeig de Gracia, with the sun behind it. */
export const leaves = {
  ...shot('leaves', '02_street'), ...LOOK, time: [[0, 'morning']], sun: { az: 112, el: 20 }, take: 1, shadow: 45,
  craft: { start: { glow: 0 }, steps: [{ t: glow, to: { glow: 1 } }] },
  words: [caption('Leaves glow against the sun', glow[0], lengthOf('leaves'))],
  cam: { f: 0, hand: .05, close: .02, keys: [
    { t: 0, p: plane(-5.4, 1.35, 1.6), look: plane(0, -.8, 6.15), mm: 45 },
    { t: lengthOf('leaves'), p: plane(-4.75, 1.0, 1.7), look: plane(0, -.72, 6.3), mm: 45 }], ends: [1, 1] },
};
