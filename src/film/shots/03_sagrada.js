// The Sagrada Familia: up a bell tower of the Nativity front in clear morning light, round the cross of Jesus, and behind it, huge in the sky, stands the name. The red panot turns once and locks in; then the camera tips over the word and falls.
// Heights are above the sea: the floor of the temple lies at 35 m, the middle of the cross at 203 m, the feet of the letters at 226 m.
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
import { MORNING } from './02_sea.js';
const me = cut.shots.find(s => s.id === 'sagrada'), turn = me.cues.turn * .6;
export default {
  id: 'sagrada', file: '03_sagrada', beats: me.beats, time: [[0, 'morning']], sun: { ...MORNING, az: 98.01, pg: [1.45, 1.15, 1.25] }, ev: .28, take: 2, warmth: .45, haze: .25, far: 1, sea: 1, cells: { reach: 3600, max: 150 },
  build: [['grade', { con: 1.55, sat: 1.25, cool: 1.2, warm: .4, bloom: .06, key: [[0, .47], [1.7, .51]] }], ['letters', { at: [177, 226, -1534], faces: 33, h: 94, deep: 26, turn, tint: [1.55, 1.72, 2.05] }]],
  words: [{ kind: 'title', t: 1.5, len: 1.8, text: 'All of Barcelona, playable in your browser', y: .9, size: .042 }],
  cam: { f: 0, fine: 2, hand: .1, keys: [
    { t: 0, p: [446, 66, -1838], look: [402, 112, -1858], mm: 24, roll: 6 },
    { t: .72, p: [440, 150, -1836], look: [376, 190, -1858], mm: 26, roll: 4 },
    { t: 1.22, p: [430, 180, -1880], look: [352, 208, -1832], mm: 29, roll: -5 },
    { t: 1.75, p: [446, 176, -1978], look: [214, 230, -1575], mm: 34, roll: -1 },
    { t: 2.3, p: [452, 171, -2004], look: [205, 226, -1551], mm: 35, roll: 0 },
    { t: 3, p: [447, 170, -2012], look: [203, 226, -1551], mm: 35.5, roll: 0 },
    { t: 3.07, p: [446.500, 171.500, -2012], look: [203, 226.300, -1551], mm: 35.5, roll: 0 },
    { t: 3.3, p: [390, 300, -1920], look: [190, 262, -1551], mm: 30, roll: 1 },
    { t: 3.6, p: [215, 450, -1600], look: [105, 200, -1410], mm: 24, roll: 5 }], ends: [1, 1] },
};
