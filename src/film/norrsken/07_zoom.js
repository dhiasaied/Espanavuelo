import { row, cue } from './card.js';
import { onto } from './dive.js';
import { WAY } from './way.js';
import { morning, aloft, over, LOOK } from './morning.js';
import { revolving } from './revolving.js';
const at = name => cue('zoom', name), name = (stop, before, len, text, size, spot, more) => ({ kind: 'place', t: at(stop) - before, len, live: 9, text, size, at: spot ? onto(WAY, spot) : [.5, .76], ...more });
/** Before the house the colours of the clear air turn into those of the shots inside. */
const last = row('zoom').beats * .6, to = (far, near) => [[at('stop3') - .6, far], [last, near]], NEAR = { con: to(1.72, 1.36), sat: to(1.4, 1.12), cool: to(1.32, 1.05), warm: to(.36, .2), bloom: to(.06, .08) };
export default {
  id: 'zoom', file: '07_zoom', beats: row('zoom').beats, ...LOOK, sun: morning(), ev: to(.2, .32), take: 2, sea: 1, cells: { reach: 3600, max: 150 }, centre: [1520, 1990],
  build: [aloft(NEAR), ['openSea'], ['wings', revolving({ push: cue('door', 'push'), speed: 204 }).turn(0)]],
  words: [name('stop1', .3, .9, 'BARCELONA', .028), name('stop2', .3, .75, 'LA BARCELONETA', .024), name('stop3', .7, .5, 'NORRSKEN HOUSE', .023, [1556, 18, 1985], { dot: 1 }), over('zoom', 'to get here.', { t: at('stop3') - .3, until: row('zoom').beats * .6 })],
  cam: { f: 0, fine: 2, hand: [[0, .06], [4, .05], [4.8, .02]], keys: WAY },
};
