import { row, cue } from './card.js';
import { LOOK, MORNING } from './indoors.js';
import { through } from './revolving.js';
const { beats, lines } = row('fika'),
  at = name => cue('fika', name),
  CUP = at('cup'),
  TURN = at('turn'),
  WHO = 0.7,
  RIM = 3.9,
  RAD = Math.PI / 180,
  [LINE] = lines;
const phrases = [
  [0, .66, 'Got a minute', [.18, .30]],
  [1.1, 2.8, 'We’re trying to work out how a bakery', [.20, .38, .52, .76, .94, 1.12, 1.26]],
  [2.8, 4.62, 'ordered a month’s worth of croissants', [.36, .54, .94, 1.1, 1.26]],
];
const HERE = [27.0, 5.52],
  ONDINA = [28.15, 4.15],
  yaw = through([[-0.2, 128], [0.35, 172], [TURN - 0.1, 176], [TURN + 0.5, 48], [6, 46]]),
  walk = through([[-0.4, [26.15, 4.55]], [0, [26.52, 4.95]], [0.32, [26.9, 5.4]], [0.5, HERE], [6, HERE]]);
/** A place and a direction told from Nerina: to her right, up, ahead. */
const dir = (t, [r, u, f]) => { const a = yaw(t) * RAD; return [Math.cos(a) * r + Math.sin(a) * f, u, Math.sin(a) * r - Math.cos(a) * f]; },
  place = (t, v) => { const [x, y, z] = dir(t, v), [px, pz] = walk(t); return [px + x, y, pz + z]; },
  mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k),
  ease = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
/** The middle of the cup: over the counter in the barista's hand, then in hers, before her chest and up to her lips. */
const given = through([[-0.4, [27.56, 1.2, 6.55]], [0, [27.44, 1.22, 6.38]], [CUP - 0.05, [27.17, 1.25, 6.06]], [CUP + 0.1, [27.14, 1.255, 6.03]], [CUP + 0.5, [27.08, 1.25, 5.95]]]),
  hers = through([[CUP + 0.1, [-0.1, 1.255, 0.5]], [1.3, [0.07, 1.2, 0.36]], [RIM - 0.9, [0.06, 1.22, 0.34]], [RIM - 0.05, [0.035, 1.528, 0.2]], [4.45, [0.035, 1.535, 0.2]], [4.75, [0.022, 1.55, 0.206]], [5.4, [0.022, 1.549, 0.206]]]),
  cup = t => mix(given(t), place(t, hers(t)), ease((t - CUP - 0.05) / 0.4)),
  sip = through([[RIM - 0.4, 0], [RIM, 0.42], [4.4, 0.4], [4.75, 0.24], [5.4, 0.23]]);
/** Her fingers round a cup of 83 mm: the joints of each. */
const HOLDS = { thumb: [0.3, 0.2, 0.15, 0], index: [0.58, 0.66, 0.36, 0], middle: [0.62, 0.7, 0.4, 0], ring: [0.66, 0.74, 0.42, 0], little: [0.74, 0.82, 0.42, 0] };
/** Her eyes are on the coffee until she has understood what was said. */
const down = t => ease((t - RIM + 0.4) / 0.3) * (1 - ease((t - 4.5) / 0.1));
const guests = async stage => (await import('../guests.js')).guests(
  [
    { cast: 'dm1', at: [27.6, 6.86], yaw: -30, look: [[-1, [27.3, 1.2, 6.1]], [CUP - 0.2, [27, 1.6, 5.4]]], mood: [[-1, 'politeSmile', 0.8]], do: [[-1, 'overTheTable', 0.75], [CUP + 0.15, 'attentive', 1, 0.6]], arms: [[-1, 'grasp', 'R'], [-1, 'hang', 'L'], [CUP + 0.2, 'hang', 'R']], reach: { R: t => [1 - ease((t - CUP - 0.12) / 0.4), given(Math.min(t, CUP + 0.12)), 'palm'] } },
    { cast: 'ondina', voice: 'Ondina', at: ONDINA, yaw: 222, from: WHO - 0.02, look: [[-1, [27.05, 1.5, 5.4]]], mood: [[-1, 'listening', 0.6], [LINE.at + 1.2, 'worry', 0.35]], do: [[-1, 'upright'], [LINE.at + 1.3, 'headTilt', 0.5]], arms: [[-1, 'hang'], [LINE.at + 1, 'open', 'R']], energy: 1.2, lines: [{ ...LINE, phrases }] },
  ],
  [{ make: async () => (await import('../house_things.js')).mug({ color: 0x24544a }), at: cup, turn: t => [sip(t), -yaw(t) * RAD, 0] }]
)(stage);
/** She turns on the spot: her feet are not in the picture. */
const turning = ({ named }) => { const p = named.get('nerina'), was = p.where; p.where = t => ({ ...was(t), yaw: yaw(t) * RAD }); };
export default {
  id: 'fika', file: '10_fika', beats, set: 'house', grain: 0.6, look: LOOK,
  cam: { hand: 0.35, f: 4, close: 0.05, keys: [{ t: 0, p: [29.3, 1.52, 7.5], look: [26.85, 1.27, 5.25], mm: 33 }, { t: WHO, p: [29.15, 1.5, 7.35], look: [26.85, 1.29, 5.3], mm: 36 }] },
  cuts: [
    { t: WHO, cam: { hand: 0.15, f: 3.5, fine: 3, close: 0.05, keys: [{ t: 0, p: [27.44, 1.56, 5.9], look: [28.15, 1.51, 4.15], mm: 65 }, { t: RIM - WHO, p: [27.5, 1.56, 5.74], look: [28.15, 1.52, 4.15], mm: 69 }] } },
    { t: RIM, cam: { hand: 0.15, f: 4, fine: 4, close: 0.05, keys: [{ t: 0, p: [26.64, 1.58, 6.46], look: [28.10, 1.49, 4.15], mm: 68 }, { t: 1.5, p: [26.69, 1.58, 6.37], look: [28.10, 1.49, 4.15], mm: 70 }] } },
  ],
  words: [
    { kind: 'place', t: 0, len: WHO, text: 'FIKA', size: .025, at: [.5, .14] },
    { kind: 'line', who: 'Ondina', t: LINE.at, len: 1.0, text: 'Got a minute?' },
    { kind: 'line', who: 'Ondina', t: LINE.at + 1.1, len: 1.7, text: 'We’re trying to work out how a bakery' },
    { kind: 'line', who: 'Ondina', t: LINE.at + 2.8, len: beats * 0.6 - LINE.at - 2.8, hold: 1, text: 'ordered a month’s worth of croissants.' },
  ],
  play: {
    hour: MORNING, floor: 0, crowd: { share: 1.3, take: 3, staff: 0, keep: [[27.6, 7, 1], [28.15, 4.1, 1.0]] }, mirror: [27.3, 1.5, 5],
    players: [{
      who: 'nerina', way: walk, look: [[0, [27.5, 1.35, 6.7], 0.2], [LINE.at + 0.3, [28.2, 1.6, 4.2], 0.2]], pose: t => ({ smile: t < WHO ? 0.35 : 0.02, brow: ease((t - 4.7) / 0.25) * 0.75, wide: ease((t - 4.72) / 0.2) * 0.55, squint: 0.05, blink: Math.max(0.02, 0.3 * down(t), 1 - Math.abs(t - 4.5) / 0.09), eyes: [0, -0.3 * down(t)] }),
      hands: { R: { grip: HOLDS, point: [7.6, 4.7, -3.2], at: cup, palm: t => dir(t, [-1, 0.05, 0.1 - 0.5 * sip(t)]), fingers: t => dir(t, [-0.1, 0.35, 0.95]), pole: t => dir(t, [0.7, -1, -0.2]), k: [[CUP - 0.4, 0], [CUP - 0.02, 1]] } },
    }],
    build: [
      turning,
      guests,
      async s => (await import('../steam.js')).steam({ at: t => { const [x, y, z] = cup(t); return [x, y + 0.03, z]; }, high: 0.2, wide: 0.12, k: t => 1.1 - 0.78 * ease((t - RIM + 0.3) / 0.3) })(s),
      async s => (await import('../steam.js')).lamps([
        { at: [27.0, 2.3, 6.6], to: [28.15, 1.5, 4.15], k: 5.5, from: WHO, until: beats * 0.6 },
        { at: [28.9, 2.1, 4.1], to: [27.05, 1.55, 5.4], k: 2.2, from: RIM },
      ])(s),
    ],
  },
};
