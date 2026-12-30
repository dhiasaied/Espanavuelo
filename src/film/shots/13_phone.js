// What they see upstairs: a helmet far too near, a pigeon nearer still, and a finger that lets them in. Cues and the line "Qui és?" come from tools/score2.cut.json.
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
const me = cut.shots.find(s => s.id === 'phone'), BIRD = me.cues.bird * cut.beat, OPEN = me.cues.open * cut.beat, END = me.beats * cut.beat;
export default {
  id: 'phone', file: '13_phone', beats: me.beats, set: 'phone', time: [[0, 'gold']], ev: 0,
  look: { con: 1.45, sat: 1.1, cool: 1, warm: .6, bloom: .06, key: .34 },
  play: {
    wall: [-.232, .236], sun: { from: [-2.2, 2.55, 2.3], k: 5, bars: [[.27, 0, .05, 1.8], [0, .235, 1.8, .04]] },
    lens: { p: [0, 1.685, -.45], look: [.0, 1.665, 0], fov: 104, bend: 1 }, gain: 1.6, on: [[0, 0], [.03, .15], [.10, .12], [.24, 1]], push: [[OPEN - .05, 0], [OPEN, 1], [OPEN + .22, 1], [OPEN + .32, 0]], lit: [[OPEN - .01, 0], [OPEN + .03, 1.4], [OPEN + .16, 1]], open: [[OPEN, 0], [OPEN + .10, 1]], up: [[OPEN + .06, 0], [OPEN + .22, 1]],
    hand: { way: [[0, [.13, -.16, .20]], [.35, [.07, -.075, .10]], [.9, [.040, -.040, .060]], [BIRD + .1, [.040, -.040, .060]], [BIRD + .34, [.062, -.060, .085]], [OPEN - .42, [.060, -.058, .083]], [OPEN - .05, [0, 0, 0]], [OPEN, [0, 0, -.003]], [OPEN + .22, [0, 0, -.003]], [OPEN + .42, [.020, -.018, .032]], [END, [.026, -.024, .040]]], bend: [[0, .3], [OPEN - .05, .1], [OPEN, 1], [OPEN + .22, 1], [OPEN + .4, .2]], slack: [[0, .5], [.9, .28], [BIRD + .1, .28], [BIRD + .34, .55], [OPEN - .42, .5], [OPEN - .1, 0]], aim: [[0, [-.80, .16, -.57]], [END, [-.80, .16, -.57]]], palm: [[0, [-.25, -.85, -.30]]], wrist: [[0, [.10, 0, 0]], [OPEN, [.22, 0, 0]]] },
    man: { at: [[0, [.10, .34]], [.95, [.055, .06]], [BIRD, [.05, .05]], [BIRD + .5, [.085, .085]], [END, [.085, .08]]], yaw: [[0, 0]], bow: [[0, .02], [.95, .26], [BIRD, .28], [BIRD + .5, .18]], nod: [[0, .02], [.45, -.06], [.95, .16], [BIRD, .14], [BIRD + .5, .05]], turn: [[0, .22], [.4, -.18], [.9, .05], [BIRD + .12, .05], [BIRD + .40, -.42], [OPEN - .3, -.1], [OPEN + .12, -.1], [OPEN + .34, -.62], [END, -.6]], roll: [[0, 0], [.95, .10], [BIRD + .4, -.04], [OPEN + .35, -.12]] },
    bird: { sits: 1, size: 1.25, at: [[BIRD - .10, [-.75, 1.80, -.20]], [BIRD + .20, [-.050, 1.688, -.385]], [BIRD + .32, [-.062, 1.684, -.376]], [BIRD + .56, [-.012, 1.688, -.4275]], [OPEN + .10, [-.012, 1.688, -.4275]], [OPEN + .34, [-.055, 1.690, -.375]]], yaw: [[BIRD, 104], [BIRD + .3, 66], [BIRD + .56, 74], [OPEN + .10, 74], [OPEN + .34, 118]], watch: [[0, [0, 0]]], roll: [[0, .35], [BIRD + .22, .12], [BIRD + .66, 0], [BIRD + .80, -.46], [OPEN + .10, -.46], [OPEN + .32, .05]], blink: [[BIRD + 1.0, 0], [BIRD + 1.04, 1], [BIRD + 1.11, 0]] },
  },
  words: me.lines.map(l => ({ t: l.at, len: 1.15, kind: 'say', text: l.words, under: l.english })),
  cam: { f: 2, fine: 4, close: .03, hand: .12, keys: [{ t: 0, p: [.085, 1.525, .82], look: [.060, 1.518, 0], mm: 38, focus: .79 }, { t: END, p: [.070, 1.530, .75], look: [.052, 1.522, 0], mm: 38, focus: .72 }] },
};
