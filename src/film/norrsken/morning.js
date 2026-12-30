import { row } from './card.js';
/** A low sun over the sea in clear air; `az` and `el` may differ by a little, as the front of a house asks for it. */
export const morning = (az = 110, el = 13) => ({ az, el, amb: 1.2, si: 7.6, pg: [1.22, 1.25, 1.58] });
export const grade = more => ['grade', { con: 1.55, sat: 1.3, cool: 1.2, warm: .4, bloom: .06, key: .52, ...more }];
/** The same with more bite, for what is seen from high up through much air. */
export const aloft = more => grade({ con: 1.72, sat: 1.4, cool: 1.32, warm: .36, ...more });
export const LOOK = { time: [[0, 'dawn']], warmth: .15, haze: .15, halation: .5, leaves: 0 };
/** The words over a shot. kept: letters that stood there before the cut; whole: the line they grow into. until: the second at which they go; left out, they stay to the last picture. */
export const over = (id, text, { t = 0, kept = 0, whole, until } = {}) => { const end = row(id).beats * .6; return { kind: 'dusk', t, len: (until ?? end) - t, hold: until ? 0 : 1, text, kept, whole, size: id === 'sea' ? .048 : id === 'zoom' ? .061 : .068, at: [.5, .90] }; };
