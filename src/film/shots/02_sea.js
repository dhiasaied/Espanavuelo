// Morning, the first picture of the film. Low and fast over the water behind a gull that slips across the lens, past the sail of the W, up over the roofs of the Barceloneta until the grid of the Eixample opens and the Sagrada Familia stands in the sun.
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
const SEA = -1.7, boat = (x, z, yaw, id = 'sailing_boat', scale = 1) => [id, [x, z], yaw, { y: SEA, scale }], me = cut.shots.find(s => s.id === 'sea');
/** The one sun and sky of the three shots over the city. */
export const MORNING = { az: 98, el: 11, amb: 1.3, si: 7, pg: [1.7, 1.35, 1.4] };
export default {
  id: 'sea', file: '02_sea', beats: me.beats, time: [[0, 'dawn']], sun: MORNING, ev: .3, warmth: .2, take: 3, sea: 1, haze: .14, cells: { reach: 3600, max: 150 },
  dress: [boat(1900, 2255, 300), boat(1868, 2170, 322), boat(1960, 2240, 285), boat(1840, 2090, 330), boat(1985, 2330, 310), boat(980, 1010, 335, 'harbour_boat')],
  build: [['grade', { con: [[0, 1.8], [.9, 1.66]], sat: [[0, 1.4], [.9, 1.34]], cool: 1.2, warm: .45, bloom: .07, key: [[0, .64], [.7, .58], [2.4, .52]] }], ['gulls', [[1992.8, 2.74, 2415.3, 327.02, 541.9, 0], [1840, 26, 2160, 300, 9, .2], [1800, 34, 2100, 310, 8, 0], [1852, 40, 2080, 330, 8, .1]]]],
  cam: { f: 0, fine: 2, hand: .12, keys: [
    { t: 0, p: [1995, 1.7, 2420], look: [1652, 62, 1960], mm: 31, roll: -4 },
    { t: .35, p: [1893, 3, 2258], look: [1560, 66, 1780], mm: 23, roll: 0 },
    { t: .75, p: [1764, 22, 2012], look: [1330, 74, 1220], mm: 22, roll: 5 },
    { t: 1.5, p: [1190, 215, 700], look: [650, 60, -640], mm: 23, roll: 2 },
    { t: 2.4, p: [478, 282, -1050], look: [366, 122, -1846], mm: 36, roll: 0 }], ends: [1, 1] },
};
