// A laptop on a cafe table high over the city by night, beside it his glove. The pigeon plays four notes on the keys P, L, A and Y, the game starts, the camera draws back, and the name and the address stand in the free sky.
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
const me = cut.shots.find(s => s.id === 'turn'), at = cue => me.cues[cue] * .6;
/** Where the game is played: in the browser's bar on the laptop, and large in the last picture. */
export const ADDRESS = 'tourbarcelona.live';
export default {
  id: 'turn', file: '20_turn', beats: me.beats, set: 'cafe', time: [[0, 'wish']], ev: 0, look: { con: 1, sat: 1, cool: 0, warm: 0, bloom: 0, key: .26 }, halation: 0, grain: 0,
  play: { address: ADDRESS, say: 'Play it free on your computer', typed: me.taps.at(-1) * .6, play: at('play'), title: at('title') },
  cam: { f: 0, hand: 0, keys: [{ t: 0, p: [0, 0, 20], look: [0, 0, 0], mm: 38 }] },
};
