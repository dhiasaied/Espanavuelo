// Inside the Sagrada Familia: low along the nave through the coloured light, and up between the columns to the vault of the crossing. From its light the next shot goes on climbing, outside.
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
const me = cut.shots.find(s => s.id === 'inside');
export default {
  id: 'inside', file: '02_inside', beats: me.beats, set: 'temple', time: [[0, 'dawn']], ev: 0, warmth: .2,
  play: { hour: '2026-12-24T15:40:00+01:00' },
  cam: { f: 0, fine: 2, hand: .08, keys: [
    { t: 0, p: [45, 1.5, 2.2], look: [14, 8, -1], mm: 18, roll: -3 },
    { t: .7, p: [31, 3.4, 1.2], look: [4, 15, -.6], mm: 18, roll: 0 },
    { t: 1.45, p: [15, 9, .5], look: [0, 40, 0], mm: 18.5, roll: 8 },
    { t: 2.1, p: [3.4, 21, .1], look: [-.1, 62, 0], mm: 19.5, roll: 27 },
    { t: 2.4, p: [.9, 31, 0], look: [-.1, 62, 0], mm: 21, roll: 40 }], ends: [1, 1] },
};
