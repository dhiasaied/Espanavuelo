import { LOOK, TEMPLE, caption, lengthOf, round, row, shot } from './table.js';

const id = 'city', { contour, scan, light, colour, ask, streets, plans } = row(id).cues, len = lengthOf(id);
/** A front for each layer, by its seconds in the table. sizes: { layer: [first metres, last metres] }. */
const fronts = sizes => Object.fromEntries(Object.entries(sizes).map(([k, size]) => [k, [...row(id).cues[k], ...size]]));

export default {
  ...shot(id, '01_city'), ...LOOK, time: [[0, 'morning']], sun: { az: 102, el: 25 }, take: 3, sea: 1, cells: { reach: 3400, max: 150 }, centre: [470, -1900], haze: .45,
  layers: {
    focus: [TEMPLE[0], 20, TEMPLE[1], .25], haze: 7000, sky: { light: [light[0] + .4, light[1]], colour: [colour[1] - .7, colour[1] + .2] },
    ...fronts({ contour: [70, 13000], streets: [25, 11000], plans: [22, 3600], scan: [18, 2600], shape: [16, 12000], light: [20, 12000], colour: [22, 12000] }),
    dim: { contour: [streets[0], streets[1], .5], streets: [plans[0], plans[1], .5], plans: [plans[1], plans[1] + 2, .3] },
  },
  words: [caption('First, the lines', 0, scan[0] - .1), caption('Then the shapes', scan[0], colour[0] - .1), caption('Then the colour', colour[0], ask[0] - .05), { kind: 'question', t: ask[0], len: ask[1] - ask[0], text: 'And then?' }],
  cam: { f: 0, hand: .05, keys: [
    { t: 0, p: round(141, 1500, 700), look: [230, 40, -2250], mm: 27 },
    { t: 3.4, p: round(138, 1220, 570), look: [260, 45, -2120], mm: 27 },
    { t: 6, p: round(127, 900, 430), look: [310, 60, -1960], mm: 28 },
    { t: 8.4, p: round(107, 600, 300), look: [352, 95, -1850], mm: 29 },
    { t: len, p: round(88, 430, 225), look: [362, 118, -1837], mm: 30 }], ends: [.6, .8] },
};
