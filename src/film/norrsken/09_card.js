import { row, cue } from './card.js';
import { LOOK, MORNING } from './indoors.js';
import { through } from './revolving.js';
const { beats } = row('card'),
  at = name => cue('card', name),
  BEEP = at('beep'),
  LANE = 2,
  READER = [23.93, 1.009, 14.94],
  MIDDLE = 14.42;
/** Nerina: a last half step to the gate, the card on the reader, and through as soon as the wings give way. */
const nerina = through([
  [-0.6, [22.95, MIDDLE]],
  [0, [23.3, MIDDLE]],
  [0.4, [23.4, MIDDLE]],
  [0.9, [23.46, MIDDLE]],
  [at('open') + 0.02, [23.51, MIDDLE]],
  [at('open') + 0.45, [24.0, MIDDLE - 0.05]],
  [2.4, [25.2, MIDDLE - 0.2]],
]);
export default {
  id: 'card', file: '09_card', beats, set: 'house', grain: 0.6, look: LOOK, ev: 0.28,
  cam: { hand: 0.35, f: 3.2, fine: 4, close: 0.04, keys: [
    { t: 0, p: [23.3, 1.4, 15.7], look: [23.86, 1.06, 14.88], mm: 44, focus: 1.0 },
    { t: BEEP, p: [23.34, 1.36, 15.62], look: [23.95, 1.03, 14.84], mm: 46, focus: 0.97 },
    { t: 1.7, p: [23.36, 1.35, 15.58], look: [24.12, 1.05, 14.7], mm: 42, focus: 1.1 },
    { t: 2.4, p: [23.34, 1.38, 15.54], look: [24.9, 1.18, 14.05], mm: 36, focus: 2.2 },
  ] },
  words: [{ kind: 'hint', t: at('hint'), len: BEEP - at('hint'), key: 'E', text: 'Tap NFC card' }],
  play: {
    hour: MORNING, floor: 0, crowd: { share: 1.3, take: 3 },
    steel: [BEEP, 23.75, 1.3, 14.95], mirror: [23.7, 1.3, 14.6],
    doors: { gates: [[LANE, BEEP, at('open')]], lifts: [[0, 1, 1.9]] },
    players: [{
      who: 'nerina', way: nerina, yaw: 90, look: [[0, READER, 0.25], [BEEP + 0.05, [29.5, 1.5, 11.4], 0.3]], pose: { smile: 0.35 },
      holds: { thing: 'card', pinched: 1 },
      hands: { R: {
        point: 'card', grip: 'card',
        at: [[0, [23.46, 1.1, 14.83]], [0.34, [23.67, 1.16, 14.94]], [at('hand') + 0.3, [23.74, 1.15, 14.95]], [BEEP, [23.945, 1.036, 14.935]], [BEEP + 0.17, [23.945, 1.036, 14.935]], [BEEP + 0.45, [24.12, 1.13, 14.8]], [2.4, [25.2, 1.0, 14.75]]],
        fingers: [[0, [0.95, 0.12, 0.1]], [at('hand') + 0.3, [0.97, 0.05, 0.12]], [BEEP, [0.9, -0.4, 0.1]], [BEEP + 0.17, [0.9, -0.4, 0.1]], [BEEP + 0.45, [0.95, 0, 0]]],
        palm: [[0, [0, 0.72, -0.7]], [at('hand') + 0.3, [0, 0.74, -0.68]], [BEEP, [0.29, 0.43, -0.84]], [BEEP + 0.45, [0, 0.1, -1]]],
        pole: [[0, [-0.6, -0.9, 0.35]]],
        k: [[0, 1], [BEEP + 0.35, 1], [BEEP + 0.9, 0]],
      } },
    }],
  },
};
