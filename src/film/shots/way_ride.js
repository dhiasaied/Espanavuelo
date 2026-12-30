// RIDE, the second picture of `way`: a leap before the Arc de Triomf, wheels up on beat 1 and down on beat 3. The lens lies on the promenade, the people throw up their arms.
// s: metres down the promenade from the arch, o: to the right of it, as in 06_arc.js.
const A = 139 * Math.PI / 180, at = (s, o) => [887 + Math.sin(A) * s + Math.cos(A) * o, -455 - Math.cos(A) * s + Math.sin(A) * o], up = (s, o, y) => { const [x, z] = at(s, o); return [x, y, z]; };
const UP = .6, DOWN = 1.8, LIP = .62, G = 9.8, V0 = (G / 2 * 1.44 - LIP) / 1.2, way = t => [24.6 + .9 * (t - 1.2), -4.4 * (t - 1.2)], high = t => t < UP ? LIP * Math.max(0, (t - .22) / (UP - .22)) ** 1.25 : t > DOWN ? 0 : LIP + V0 * (t - UP) - G / 2 * (t - UP) ** 2;
const fly = [-.6, 0, .22, .35, .48, .6, .7, .8, .95, 1.1, 1.25, 1.4, 1.55, 1.7, 1.8, 1.95, 2.4].map(t => [t, up(...way(t), high(t))]), see = t => at(...way(t)), P = (who, s, o, x) => ({ who, at: at(s, o), yaw: 139 + (o > 0 ? -40 : 40), see, ...x }), both = { R: 'cheer', L: 'cheer' };
export default {
  id: 'way_ride', file: 'way_ride', beats: 4, time: [[0, 'gold']], sun: { az: 262, el: 13 }, ev: .25, take: 2, clear: false, traffic: .4, empty: [[...at(24, 0), 15, 'people', 1]],
  build: [['grade', { con: 1.66, sat: 1.16, cool: 1.4, warm: .9, bloom: .05, key: .34 }], ['ramp', { from: up(...way(.2), .03), to: up(...way(UP), LIP), wide: 1.3 }], ['folk', [
    P('student_f', 19, 4.6, both), P('dad', 18.2, 3.2, both), P('teen', 17.4, 1.9, { R: 'cheer' }), P('tourist_man', 17.0, .4, { R: 'film', has: ['phone'], L: 'cheer' }), P('biker_woman', 17.3, -1.0, both), P('office_woman', 17.9, -2.4, both), P('student_m', 18.6, -3.7, both), P('tourist_woman', 19.6, -4.9, both), P('chore_man', 20.6, -6.0, { R: 'cheer' })]]],
  lead: { who: 'hidden', wind: .9, tray: ['parcel'], ways: [{ road: 1, air: fly, tilt: [[0, 0], [.22, 0], [.4, 20], [.6, 30], [1.0, 24], [1.35, 6], [1.7, -8], [1.82, 0], [2.4, 0]] }] },
  key: { off: [2.4, .3, 3.0], at: 1.0, k: 16, c: 0xffd6ac, angle: .5, reach: 14 },
  cam: { f: 0, close: .05, hand: .2, keys: [[0, 3.9, 1.5], [.6, 2.4, 1.9], [1.2, .1, 2.45], [1.8, -2.1, 1.45], [2.4, -4.4, 1.2]].map(([t, o, y]) => ({ t, p: up(29.4, -.8, .3), look: up(24.6, o, y), mm: 23 })) },
};
