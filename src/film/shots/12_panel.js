// The golden bells: the lens glides along the rows, the glove hesitates before one company, goes on, and rings at amazon. The pigeon starts and looks into the round eye.
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
const me = cut.shots.find(s => s.id === 'panel'), RING = me.cues.press * cut.beat, END = me.beats * cut.beat;
export default {
  id: 'panel', file: '12_panel', beats: me.beats, set: 'panel', time: [[0, 'gold']], ev: 0,
  look: { con: 1.5, sat: 1.12, cool: .9, warm: .7, bloom: .07, key: .34 },
  play: {
    street: 2.2, sky: .9, shine: 1, sun: { from: [-3.2, 3.0, 3.4], c: 0xffc48a, k: 5.6 }, gap: [.0, .05, .34], turn: [[0, -.5], [END, .25]],
    mirror: [[9, 3.2, 9, 1.6, 5, 1.6, [9, 5.6, 2.6]], [3, 5.5, 11, 7, .7, .4, [5, 3.6, 2]], [-9, 2.6, 7, 1.2, 1.2, 1.2, [34, 19, 8]], [12, 1.4, 3, .4, 2.6, 5, [2.4, 1.5, .8]]],
    push: [[RING - .06, 0], [RING, 1], [RING + .24, 1], [RING + .33, 0]], lit: [[RING - .01, 0], [RING + .03, 1.5], [RING + .16, 1], [END, 1]],
    hand: {
      way: [[0, 'factorial', [-.36, -.30, .30]], [.34, 'factorial', [-.30, -.24, .26]], [.70, 'factorial', [-.004, .001, .026]], [.78, 'factorial', [.001, .002, .020]], [.96, 'factorial', [-.003, -.002, .025]], [1.05, 'factorial', [-.012, -.012, .034]], [1.25, 'amazon', [-.004, .003, .026]], [1.34, 'amazon', [-.003, .002, .028]], [RING - .06, 'amazon', [0, 0, 0]], [RING, 'amazon', [0, 0, -.0052]], [RING + .24, 'amazon', [0, 0, -.0052]], [RING + .42, 'amazon', [-.012, -.006, .026]], [END, 'amazon', [-.020, -.012, .034]]],
      bend: [[0, .2], [.6, .1], [.9, .45], [1.2, 0], [RING - .06, .1], [RING, 1], [RING + .24, 1], [RING + .4, .1]], aim: [[0, [.72, .36, -.60]], [.6, [.80, .15, -.58]], [END, [.80, .15, -.58]]], palm: [[0, [.35, -.8, -.45]]], wrist: [[0, [-.25, .10, 0]], [.6, [.12, .06, 0]], [RING, [.18, .06, 0]], [END, [.10, .06, 0]]],
    },
    bird: { size: .84, z: .050, sits: 1, x: [[0, .0], [RING + .10, .0], [RING + .24, -.082]], yaw: [[0, -100], [RING + .08, -100], [RING + .24, -124]], hop: [[RING + .03, 0], [RING + .10, .014], [RING + .20, 0]], watch: [[0, [-.1, -.35]], [.6, [-.25, -.55]], [1.0, [-.25, -.55]], [1.25, [-.2, -.75]], [RING + .02, [-.2, -.75]], [RING + .10, [.1, .25]], [RING + .24, [.1, .2]], [RING + .46, [.22, -.55]]],
      bow: [[0, .6], [RING + .02, .8], [RING + .08, 0]], tall: [[RING + .02, 0], [RING + .09, .3], [RING + .24, .3], [RING + .4, 0]], open: [[RING + .02, 0], [RING + .09, 1], [RING + .19, .8], [RING + .32, 0]], lean: [[0, .1], [1.0, .1], [1.3, .28], [RING + .02, .28], [RING + .08, -.1], [RING + .26, -.05], [RING + .46, 1.08], [RING + .56, 1.0]], neck: [[0, 0], [RING + .26, 0], [RING + .46, .75], [RING + .56, .7]], tilt: [[RING + .56, 0], [RING + .70, .42]], blink: [[RING + .54, 0], [RING + .58, 1], [RING + .64, 0]] },
  },
  cam: { f: 2.0, fine: 4, close: .03, hand: .12, keys: [{ t: 0, p: [.38, 1.475, .33], look: [.17, 1.488, 0], mm: 32, focus: .39 }, { t: .42, p: [.24, 1.50, .36], look: [.08, 1.505, 0], mm: 32, focus: .39 }, { t: .98, p: [-.42, 1.64, 1.05], look: [-.225, 1.70, 0], mm: 32, focus: 1.05, stop: 1 }, { t: END, p: [-.37, 1.65, .88], look: [-.205, 1.69, 0], mm: 32, focus: .88 }] },
};
