// La Rambla through the rider's eyes, in quick cuts on the beat: an old man shouts, a taxi stops a hand's breadth away, a bag thief runs before the front wheel and falls over it. The display of the game comes on piece by piece and counts along.
// Down the promenade, bearing 147.4, towards the sea and into the sun, over the one street that crosses it (Carrer de la Unió side, where the taxi comes from the right). s: metres down, o: to the right.
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
import { ramblaOutfit } from '../ramblaOutfit.js';
const me = cut.shots.find(q => q.id === 'rambla'), B = cut.beat, [line, warning] = me.lines, HORN = me.cues.horn * B, THIEF = me.cues.thief * B, DOWN = me.cues.down * B, CAUGHT = DOWN + .08, REWARD = 1000;
const S0 = 146, r = (s, o) => [300 + .538 * (S0 + s) - .843 * o, 708 + .843 * (S0 + s) + .538 * o], cross = o => r(11.8 + .353 * o, o), up = (s, o, y) => { const [x, z] = r(s, o); return [x, y, z]; }, YAW = 147.4, PACE = [[0, 4.2], [THIEF, 4.6], [THIEF + .3, 6], [DOWN - .06, 6], [DOWN + .12, .8], [DOWN + .6, 0], [9, 0]], v = t => { const i = PACE.findLastIndex(k => k[0] <= t), [a, p] = PACE[i], [b, q] = PACE[i + 1]; return p + (q - p) * (t - a) / (b - a); };
// where the bike is at a second, so that the others can keep out of its way, or not
const SPEED = Array.from({ length: 101 }, (_, i) => [i * .05, v(i * .05)]), WAY = [0]; for (let i = 0; i < 300; i++) WAY.push(WAY[i] + v(i * .02) * .02); const bike = t => WAY[Math.min(300, Math.max(0, Math.round(t * 50)))], HIT = bike(DOWN) + 1.02;
const runs = t => {
  const u = Math.min(t - DOWN, .82), skid = Math.max(0, u - .4);
  return HIT + 3.7 * u - Math.max(0, u) ** 2 - (3.7 - 2 * .82) * skid ** 2 / .84;
};
const WHO = ['tourist_woman', 'office_man', 'student_f', 'dad', 'shopper_woman', 'old_man', 'student_m', 'hijab_woman', 'suit_man', 'tourist_man', 'linen_woman', 'polo_man'], strollers = Array.from({ length: 30 }, (_, i) => ({ who: WHO[i * 5 % 12], pal: i, at: r(3 + i * 1.9, -5.4 - (i * 7 % 9) * .8), yaw: i % 3 ? YAW : YAW + 180, v: .8 + (i * 3 % 5) * .12 })), kerb = Array.from({ length: 9 }, (_, i) => ({ who: WHO[(i * 7 + 3) % 12], pal: i + 4, at: r(6 + i * 4.3, 4.6 + (i % 3) * .5), yaw: i % 2 ? YAW : YAW + 180, v: .9 })).filter((_, i) => i < 1 || i > 5); // nobody before the taxi
export default {
  id: 'rambla', file: '05_rambla', beats: me.beats, time: [[0, 'late']], sun: { az: 150, el: 33 }, ev: 1.05, halation: .35, take: 6, traffic: .5, gap: 40, empty: [[...r(12, 0), 30, 'cars', 1], [...cross(5), 8, 'people', 1], [...r(13, .7), 3.5, 'people', 1]],
  build: [['cobbles', [r(5.6, -4.6), r(16.4, -4.6), r(18.2, 4.8), r(7.2, 4.8)], YAW], ['prune', [[...r(9, -3), 4], [...r(20, -4), 5], [...r(33, -4), 5], [...r(46, -4), 5]]], ['grade', { con: 1.5, sat: 1.16, cool: 1.2, warm: .8, bloom: .05, key: .44 }], ['folk', [...strollers, ...kerb, { who: 'shopper_woman', at: r(HIT - 9, -3.6), yaw: YAW + 10, R: 'point', L: 'up', see: r(HIT, 0) }]], ['players', [
    { cast: 'bm7', seed: 3, at: r(7.4, -1.75), yaw: YAW + 180, lines: [line], energy: 1.5, look: [[0, up(0, .5, 1.5)], [1.2, up(5.5, .6, 1.5)]], mood: [[-1, 'frown'], [line.at - .2, 'annoyed', 1.2, .15]], do: [[line.at - .1, 'leanIn']], arms: [[-9, 'hang'], [line.at - .32, 'fistUp', 'R', { seconds: .34 }], ...Array.from({ length: 9 }, (_, i) => [line.at + .02 + i * .16, i % 2 ? 'fistUp' : 'fistFore', 'R', { seconds: .16 }]), [line.at + .35, 'open', 'L']], blink: [.2] },
    { id: 'film-lladre', outfit: ramblaOutfit, seed: 8, y: .135, at: r(0, .62), yaw: YAW, v: runs, side: t => { const u = Math.min(1, Math.max(0, (t - THIEF + .1) / .75)); return -2.9 * (1 - u * u * (3 - 2 * u)); }, from: THIEF - .02, fall: DOWN,
      lean: [[DOWN, 0], [DOWN + .2, .14], [DOWN + .5, -.14], [DOWN + .69, -.08]], twist: [[THIEF, 0], [THIEF + .73, -.31], [DOWN, 0], [DOWN + .58, .12]], turn: .94, look: [[0, up(60, .6, 1.4)], [THIEF + .55, up(9, 1.2, 1.5)], [THIEF + .95, up(60, .6, 1.4)]], R: [[0, 'clutch'], [DOWN + .03, 'dive', .31], [DOWN + .43, 'brace', .29]], L: [[0, 'run'], [DOWN, 'dive', .26], [DOWN + .41, 'brace', .25]], holds: { thing: 'carrier', side: 'R', to: DOWN + .03 } }]],
    ['slip', { thing: 'carrier', from: up(HIT + .5, .5, 1.05), t: DOWN + .03, way: YAW + 25, roll: 3.2 }]],
  cues: [{ kind: 'taxi_bcn', pts: [cross(34), cross(22), cross(10), cross(0)], speed: [[0, 9], [HORN - .25, 9], [HORN + .22, 0]], start: 12.4 }],
  lead: { who: 'hidden', ride: { pts: [r(-20, .75), r(0, .75), r(60, .7)], speed: SPEED, start: 20 }, tray: ['parcel'], wind: .5 },
  words: [{ t: line.at, len: 1.5, kind: 'say', text: line.english },
    { t: warning.at, len: 1.05, kind: 'say', text: warning.english }],
  hud: { on: { meter: -1, points: .06, map: .18, ways: .32, speed: .44 }, gone: { meter: 1.2 }, time: [1, 4], from: 0, won: [[HORN + .12, 10], [CAUGHT, REWARD]],
    pops: [{ t: HORN, len: THIEF - HORN, text: 'DE POC!', pts: 10, y: .31 }, { t: CAUGHT, len: me.beats * B - CAUGHT, text: 'ATRAPA UN LLADRE!', pts: REWARD, x: .53, y: .90, hold: 1 }] },
  cam: { f: 0, close: .06, hand: .8, keys: [{ t: 0, on: 'bars', p: [0, 1.70, -.42], look: [-.1, .92, 4], mm: 16 }, { t: .5, on: 'bars', p: [0, 1.70, -.42], look: [-.9, 1.02, 4], mm: 17 }, { t: 1.15, on: 'bars', p: [0, 1.70, -.42], look: [-2.4, 1.22, 3.4], mm: 19 }, { t: 1.8, on: 'bars', p: [0, 1.70, -.42], look: [-3.4, 1.3, 1.9], mm: 20 }] },
  cuts: [
    { t: 3 * B, cam: { f: 0, close: .06, hand: 1.1, keys: [{ t: 0, on: 'bars', p: [0, 1.70, -.42], look: [2.9, .95, 4.6], mm: 20 }, { t: .6, on: 'bars', p: [0, 1.70, -.42], look: [2.3, .85, 3.4], mm: 20 }] } },
    { t: THIEF, cam: { f: 3.2, close: .06, hand: .55, ends: [1, 1], keys: [
      { t: 0, p: up(runs(THIEF) + 2.4, -.52, 1.38), look: up(runs(THIEF), -2.14, 1.28), mm: 34 },
      { t: .3, p: up(runs(THIEF + .3) + 2.5, .99, 1.31), look: up(runs(THIEF + .3), -.65, 1.26), mm: 35 },
      { t: B, p: up(runs(THIEF + B) + 2.45, 1.94, 1.29), look: up(runs(THIEF + B), .60, 1.22), mm: 34 }] } },
    { t: THIEF + B, cam: { f: 0, close: .06, hand: 1, keys: [{ t: 0, on: 'bars', p: [0, 1.69, -.40], look: [-.17, .86, 3.5], mm: 17 }, { t: B, on: 'bars', p: [0, 1.68, -.38], look: [0, .74, 3], mm: 17 }] } },
    { t: DOWN, cam: { f: 4, close: .05, hand: .8, keys: [
      { t: 0, p: up(HIT + .9, 2.84, .55), look: up(HIT + .1, .7, .82), mm: 21 },
      { t: .31, p: up(HIT + 1.48, 3.06, .55), look: up(HIT + .94, .7, .79), mm: 20 },
      { t: .62, p: up(HIT + 2.02, 3.32, .55), look: up(HIT + 1.56, .7, .53), mm: 21 },
      { t: 1.2, p: up(HIT + 2.34, 3.26, .49), look: up(HIT + 1.82, .76, .45), mm: 22 }] } },
  ],
};
