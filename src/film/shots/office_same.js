import cut from '../../../tools/score2.cut.json' with { type: 'json' };
const { beats } = cut.shots.find(s => s.id === 'offices');
export const OFFICE = (firm, play) => ({
  id: 'office_' + firm, file: 'office_' + firm, beats, set: 'offices', time: [[0, 'two']], ev: play.ev ?? .6, look: { con: 1.42, sat: 1.16, cool: .6, warm: .5, bloom: .05, key: .3, ...play.look }, warmth: .3,
  play: { firm, ...play },
  cam: { f: 0, hand: 0, close: .05, keys: [{ t: 0, p: [1.30, 1.98, 4.05], look: [.10, 1.06, 0], mm: 27.5 }] },
});
