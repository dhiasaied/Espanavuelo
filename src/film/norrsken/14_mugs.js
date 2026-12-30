import { row, cue } from './card.js';
import { LOOK, MORNING } from './indoors.js';
import { through } from './revolving.js';
import { LAST, MUGS } from './crockery.js';
const { beats } = row('mugs'),
  CLINK = cue('mugs', 'clink'),
  DESK = 0.6,
  NEAR = 1.2,
  LENS = [21.4, 1.52, 10.5],
  NERINA = [25.62, 11.62];
const last = through([
  [CLINK - 0.62, [24.86, 1.0, 9.9]],
  [CLINK - 0.36, [24.72, 1.36, 9.9]],
  [CLINK - 0.12, [24.38, LAST[1] + 0.07, 9.9]],
  [CLINK, LAST.slice(0, 3)],
  [CLINK + 0.2, LAST.slice(0, 3)],
]);
const held = [25.3, 1.2, 11.48];
const guests = async stage => {
  const { guests } = await import('../guests.js'), { mug, mugs } = await import('../mug.js');
  return guests(
    [{ cast: 'f02', at: [25.12, 9.9], yaw: -90, look: [[-1, LENS]], mood: [[-1, 'noComment', 0.25]], do: [[-1, 'upright', 0.6]], arms: [[-1, 'hang'], [CLINK - 0.75, 'grasp', 'R', { seconds: 0.3 }], [CLINK + 0.15, 'hang', 'R', { seconds: 0.4 }]], blink: [], reach: { R: t => { const p = last(t), k = Math.min(1, Math.max(0, (t - CLINK + 0.62) / 0.2)) * (1 - Math.min(1, Math.max(0, (t - CLINK - 0.12) / 0.3))); return [k, [p[0], p[1] + 0.05, p[2] - 0.024], 'palm']; } } }],
    [
      { make: () => mugs(MUGS), at: () => [0, 0, 0] },
      { make: () => mug(), at: last, turn: () => [0, LAST[3], 0], from: CLINK - 0.6 },
      { make: () => mug(), at: () => held, turn: () => [0, -Math.PI / 2 + 0.25, 0] },
    ]
  )(stage);
};
export default {
  id: 'mugs', file: '14_mugs', beats, set: 'house', grain: 0.6, look: LOOK,
  cam: { hand: 0, f: 0, close: 0.05, keys: [{ t: 0, p: [17.1, 1.25, 21.6], look: [21.6, 0.75, 15.0], mm: 26 }] },
  cuts: [
    { t: DESK, cam: { hand: 0, f: 0, close: 0.05, keys: [{ t: 0, p: [19.5, 1.38, 10.0], look: [25, 0.96, 10.55], mm: 31 }] } },
    { t: NEAR, cam: { hand: 0, f: 5.6, close: 0.05, keys: [{ t: 0, p: LENS, look: [25, 1.47, 10.6], mm: 58 }] } },
  ],
  play: {
    hour: MORNING, floor: 0, crowd: { share: 0, staff: 0 }, mirror: [23.4, 1.3, 11], focus: [24.2, 1.1, 10.9],
    doors: { gates: [[0, -3, -3]] },
    players: [{ who: 'nerina', at: NERINA, yaw: -96, look: [[0, [23.0, 0.1, 10.6], 0.2], [CLINK + 0.1, [25.0, 1.5, 9.9], 0.15, 0.25], [CLINK + 0.55, [25.2, 1.1, 11.45], 0.1, 0.3]], pose: { smile: 0, brow: 0.5, wide: 0.3 }, hands: { R: { grip: 'mug', point: [7.5, 4.1, -3.2], at: [[0, [held[0], held[1] + 0.05, held[2]]]], palm: [[0, [0, 0, 1]]], fingers: [[0, [-0.95, 0.15, 0.1]]] } } }],
    build: [async s => (await import('../shift.js')).shift('ficus', [22.1, 11.2], [22.5, 13.7])(s), async s => (await import('../swum.js')).swum()(s), guests, async s => (await import('../steam.js')).lamps([{ at: [22.2, 2.3, 9.2], to: [25.1, 1.5, 9.9], k: 6, angle: 0.3 }, { at: [22.6, 2.2, 11.4], to: [25.6, 1.5, 11.6], k: 3.6, angle: 0.35 }])(s)],
  },
};
