// He goes to the interview by the yellow line: Urquinaona, as it stands. A glimpse of the steps, a tap of the card, the train rushes in along the platform of 1926, its doors open. The display of the game goes with them.
// Places are those of the station (src/transit/special/urquinaona/plan.js): x across, + the side of track 1, y above the platform, z along it, + towards the sea. The cues come from tools/score2.cut.json.
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
const me = cut.shots.find(s => s.id === 'metro'), sec = k => me.cues[k] * cut.beat, TAP = sec('tap'), TRAIN = sec('train'), DOORS = sec('doors'), GATE = TAP / 2;
const key = (t, p, look, mm, more) => ({ t, p, look, mm, ...more });
const STOP = -39.5, CAR = STOP + 42.45, DOOR = CAR + 2.1; // where the front stands, the middle of the third car, and the door before which he waits
export default {
  id: 'metro', file: '10_metro', beats: me.beats, set: 'metro', time: [[0, 'gold']], warmth: .25, ev: [[0, .5], [GATE - .01, .5], [GATE, .25], [TRAIN - .01, .25], [TRAIN, -.05], [DOORS - .01, -.05], [DOORS, .15]],
  look: { con: 1.5, sat: 1.02, cool: .3, warm: .15, bloom: .06, key: .36 },
  hud: { way: [[-1, 'pigeon'], [0, 'walk']], gone: { meter: -1 }, from: 6596, off: DOORS, plate: ['Urquinaona', 'L1 · L4'], at: t => t < GATE ? [28.1, -91.4 + 1 * t, 180, 1.3] : t < TRAIN ? [29.48, -82.5, 180, 0] : [4.22, 27.05, -90, 0] },
  play: {
    parts: [[0, 'steps'], [GATE, 'gate'], [TRAIN, 'platform'], [DOORS, 'doors']], tap: TAP, open: DOORS - .28, wind: TRAIN + .35,
    steps: { n: 7, T: .3 }, gate: { at: 1, x: 29.48, z: -82.50, from: [.36, 1.21, -.34], hand: [.41, 1.02, -.51], fingers: [[.05, .50, -.86], [-.05, .52, -.85]], palm: [[.75, -.55, -.35], [.42, -.76, -.48]], held: [15.2, 1.0, -2.0], light: [1.2, 2.4, -1.3], k: 3.0 },
    train: { in: TRAIN - .30, v: 19, stop: STOP, lamps: 130 }, wait: [4.22, 0, 27.05, -Math.PI / 2], helmet: 1, enter: { at: DOORS - .20, from: .2, v: 1.5, T: .46, x: 3.90, z: DOOR },
    others: [ // far down the platforms: people of the library
      { cast: 'bf2', at: [-4.7, 37.2], yaw: 62, look: [[0, [-1.6, 1.4, 52]], [TRAIN + .7, [1.6, 1.4, 30]]], arms: [[-9, 'hang']], blink: [2.2] }, { cast: 'm10', at: [-4.45, 41.0], yaw: 95, look: [[0, [-3.4, .9, 40.9]]], arms: [[-9, 'phone', 'R']], blink: [2.6] },
      { cast: 'f03', at: [4.75, 42.4], yaw: -70, look: [[0, [1.6, 1.2, 50]], [TRAIN + .5, [1.6, 1.4, 36]]], arms: [[-9, 'hang']], blink: [1.4] }, { cast: 'm13', at: [-4.9, 31.8], yaw: 80, look: [[0, [0, 1.5, 44]], [TRAIN + .9, [1.6, 1.5, 28]]], arms: [[-9, 'hang']], blink: [2.0] }],
  },
  cam: { f: 4, close: .05, hand: .25, keys: [key(0, [28.86, 10.80, -88.75], [28.10, 11.05, -91.3], 35), key(GATE, [28.82, 10.62, -88.65], [28.10, 10.78, -90.6], 34)] },
  cuts: [
    { t: GATE, cam: { f: 5.6, fine: 2, close: .03, hand: .12, keys: [key(0, [29.90, 11.19, -82.02], [29.10, 10.86, -81.72], 28.5), key(TRAIN - GATE, [29.93, 11.18, -82.01], [29.12, 10.90, -81.66], 28.5)] } },
    { t: TRAIN, cam: { f: 0, close: .03, hand: 0, keys: [key(0, [3.40, .30, 26.0], [2.2, 1.35, 46], 19), key(DOORS - TRAIN, [3.40, .30, 26.4], [2.2, 1.35, 46], 19)] } },
    { t: DOORS, cam: { f: 2.8, fine: 2, close: .03, hand: .15, keys: [key(0, [5.3, 1.12, DOOR - 3.3], [3.2, .98, DOOR - .5], 34, { focus: 3.2 }), key(.6, [5.0, 1.15, DOOR - 3.5], [3.1, 1.06, DOOR - 1.3], 36, { focus: 2.8 })] } },
  ],
};
