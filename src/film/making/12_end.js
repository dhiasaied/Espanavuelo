import { LOOK, TEMPLE, lengthOf, ramp, round, row, shot } from './table.js';

const id = 'end', { card } = row(id).cues, len = lengthOf(id);

export default {
  ...shot(id, '12_end'), ...LOOK, ev: [[0, .12], [2, .12], [3.4, .3]], steady: 1, time: [[0, 'golden'], [.9, 'golden'], [3.4, 'dusk'], [len, 'dusk']], sun: t => ({ az: 286, el: 10 - 8.8 * ramp(t, .9, 3.4) }), take: 3, sea: 1, cells: { reach: 3400, max: 150 }, centre: TEMPLE, haze: .42,
  craft: {},
  words: [{ kind: 'cta', t: card[0], len: len - card[0], hold: 1, credit: ['Map data © OpenStreetMap contributors. Buildings: Dirección General del Catastro.', 'Elevation and laser scan: Institut Cartogràfic i Geològic de Catalunya, CC BY 4.0. Trees and shops: Open Data BCN, CC BY 4.0.'] }],
  cam: { f: 0, hand: .05, keys: [
    { t: 0, p: round(300, 640, 265), look: [380, 120, -1800], mm: 28 },
    { t: len, p: round(312, 820, 330), look: [370, 110, -1800], mm: 28 }], ends: [.8, .5] },
};
