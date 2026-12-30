// From the street door up the round stairwell to the lit door, in one take.
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
import { WELL, at, body, footfalls } from '../../play/interview/stairway.js';
const me = cut.shots.find(s => s.id === 'stairs'), LIGHT = me.cues.light * .6, S = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/** Footfalls a second: calm, a rush, calm again. */
const PACE = [[0, 2.3], [.35, 2.6], [.95, 9.9], [1.65, 9.9], [2.35, 2.4], [3, 1.5]], rate = t => { let i = 0; while (i < PACE.length - 2 && PACE[i + 1][0] <= t) i++; const [a, u] = PACE[i], [b, v] = PACE[i + 1]; return u + (v - u) * S(a, b, t); };
const FINE = 480, gone = [1.2]; for (let i = 0; i < 3.5 * FINE; i++) gone.push(gone[i] + rate((i + .5) / FINE) / FINE);
export const STEPS = footfalls({ before: 5 });
/** What the set needs to know of the shot's time: footfalls so far, how fast they come (0..1), the door, the light. */
export const WAY = { steps: STEPS, falls(t) { const u = Math.max(0, Math.min(gone.length - 2, t * FINE)), i = Math.floor(u); return gone[i] + (gone[i + 1] - gone[i]) * (u - i) + Math.min(0, t) * PACE[0][1]; }, rush: t => S(2.6, 8, rate(t)), door(t) { const u = Math.max(0, t - LIGHT); return 1 - Math.exp(-7 * u) * Math.cos(7 * u); }, light: t => S(LIGHT, LIGHT + .22, t), gold: t => S(LIGHT + .22, 3, t), white: t => S(2.66, 3.0, t) };
const TAU = Math.PI * 2, him = t => { const f = WAY.falls(t), b = body(STEPS, f), c = f < 8 && b.z < 0 ? b.z / WELL.line : (Math.atan2(b.z, b.x) + TAU) % TAU; return [c, b.y, b.x, b.z]; }, soft = (t, w = .17) => { let q = [0, 0, 0, 0], n = 0; for (let i = -6; i <= 6; i++) { const k = Math.exp(-((i / 3.4) ** 2)); n += k; him(t + i / 6 * w).forEach((v, j) => q[j] += v * k); } return q.map(v => v / n); };
const back = t => 1.12 + (.62 - 1.12) * S(1.9, 2.9, t);
/** The camera: through the door behind him, into the eye of the stair, round the lift and up, over the rail into the light. */
const eye = t => { const [a, y] = soft(t), hall = [1.72 - .1 * t, 1.12, -5.5 + 1.6 * t + 1.5 * t * t], up = .05 + .25 * S(1.3, 1.9, t) + 1.32 * S(1.75, 2.75, t) + .7 * (1 - S(.7, 1.3, t)), r = 1.08 + .62 * S(2.45, 3.1, t); return mix(hall, at(a - back(t), r, y + up), S(.38, 1.28, t)); };
const aim = t => { const [, y, x, z] = soft(t, .10), k = S(2.0, 2.75, t), d = at(WELL.door, WELL.ro, WELL.h + 1.35); return mix([x, y + 1.05 + (.32 * S(.5, 1.2, t) + .95 * S(.7, 1.08, t) * (1 - S(1.1, 1.6, t))) * (1 - k), z], d, k * .72); };
export { eye, aim };
const key = (t, mm) => ({ t, p: eye, look: aim, mm });
export default { id: 'stairs', file: '14_stairs', beats: me.beats, set: 'well', time: [[0, 'wish']], ev: [[0, .32], [LIGHT, .32], [3, .4]], halation: .45, look: { con: 1.42, sat: 1.05, cool: 1, warm: .55, bloom: .10, key: .30 }, cam: { f: 0, fine: 2, hand: .12, close: .05, keys: [key(0, 23), key(.7, 21), key(1.12, 13.5), key(1.6, 18), key(2.3, 19), key(3, 23)] } };
