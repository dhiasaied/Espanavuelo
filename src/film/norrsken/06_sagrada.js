import { row, cue } from './card.js';
import { morning, aloft, over, LOOK } from './morning.js';
import { WAY } from './way.js';
/** Bearing and metres from the axis of the temple, height above the sea. */
const at = (from, far, y) => [362 + far * Math.sin(from * Math.PI / 180), y, -1837 - far * Math.cos(from * Math.PI / 180)], beats = row('sagrada').beats, { p, look, mm } = WAY[0];
/** The first look of the zoom, at a spot as near as the cross. */
const first = p(0), ahead = look(0).map((v, i) => first[i] + (v - first[i]) * 62 / Math.hypot(...look(0).map((w, k) => w - first[k])));
export default {
  id: 'sagrada', file: '06_sagrada', beats, ...LOOK, sun: morning(), ev: .2, take: 2, sea: 1, cells: { reach: 3600, max: 150 }, centre: [1520, 1990],
  build: [aloft(), ['openSea']],
  words: [over('sagrada', 'all of this', { kept: 7, until: cue('sagrada', 'cross') })],
  cam: { f: 0, fine: 2, hand: .06, keys: [
    { t: 0, p: at(50, 64, 82), look: [366, 150, -1846], mm: 19, roll: 5 },
    { t: .4, p: at(47, 55, 112), look: [366, 180, -1846], mm: 19, roll: 4 },
    { t: .8, p: at(38, 54, 154), look: [366, 197, -1846], mm: 21, roll: 1 },
    { t: cue('sagrada', 'cross'), p: at(16, 58, 192), look: [366, 202, -1846], mm: 24.5, roll: -1 },
    { t: beats * .6, p: first, look: ahead, mm, roll: 0 }], ends: [1, .1] },
};
