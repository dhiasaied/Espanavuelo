import { row, cue } from './card.js';
import { LOOK, MORNING } from './indoors.js';
import { revolving, through } from './revolving.js';
const { beats } = row('door'),
  PUSH = cue('door', 'push'),
  door = revolving({ push: PUSH, speed: 204 }),
  HERS = 37,
  OURS = 96,
  her = t0 => door.beside(HERS, 0.9)(t0),
  ours = t0 => door.beside(OURS, 0.86)(t0),
  out = door.when(436, HERS),
  gone = door.when(424, OURS);
/** Nerina: in from beside the lens, a hand on the wing, round with it, and off to the right towards the gates. */
const nerina = through([
  [-0.3, [19.95, 31.15]],
  [0, [19.42, 30.2]],
  [PUSH, [18.42, 28.62]],
  [PUSH + 0.24, her(PUSH + 0.24)],
  [(PUSH + out) / 2 + 0.1, her((PUSH + out) / 2 + 0.1)],
  [out, her(out)],
  [out + 0.3, [18.42, 25.86]],
  [out + 0.6, [19.08, 25.18]],
]);
const lens = through([
    [0, [17.66, 31.8]],
    [0.24, [17.74, 31.1]],
    [0.52, [17.94, 29.75]],
    [0.8, [18.06, 28.62]],
    [0.98, ours(0.98)],
    [1.2, ours(1.2)],
    [gone, ours(gone)],
    [1.8, [17.3, 25.35]],
  ]),
  high = through([[0, 1.62], [0.8, 1.66], [1.8, 1.7]]),
  look = through([
    [0, [17.6, 2.02, 27.6]],
    [0.3, [17.72, 1.86, 27]],
    [0.6, [17.9, 1.66, 25.6]],
    [1, [18.0, 1.6, 24.4]],
    [1.32, [18.2, 1.66, 21.5]],
    [1.8, [21.2, 2.1, 13]],
  ]),
  p = t => { const [x, z] = lens(t); return [x, high(t), z]; };
const until = out - 0.12;
export default {
  id: 'door', file: '08_door', beats, set: 'house', grain: 0.6, look: LOOK, ev: 0.08,
  cam: { hand: [[0, 0.02], [0.35, 0.5]], f: 0, close: 0.04, keys: [{ t: 0, p, look, mm: 24 }, { t: 1, p, look, mm: 23 }, { t: 1.8, p, look, mm: 20 }] },
  play: {
    hour: MORNING, floor: 0, crowd: { share: 1.3, take: 3 },
    doors: { turn: door.turn },
    players: [{ who: 'nerina', way: nerina, look: [[0, [17.8, 1.5, 24]], [out - 0.1, [24.4, 1.4, 13]]], pose: { smile: 0.3 }, hands: { L: { ...door.hand, grip: 'push', lean: 0.05, k: [[0.12, 0], [PUSH - 0.02, 1], [until, 1], [until + 0.24, 0]] } } }],
  },
};
