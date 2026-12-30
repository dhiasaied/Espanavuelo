import { row, cue } from './card.js';
const { beats } = row('spa'),
  [COUCH, HUM, EYE] = ['couch', 'hum', 'eye'].map(name => cue('spa', name)),
  FLOOR = -4.3,
  WATER = -4.42,
  LEDGE = FLOOR + 1.15,
  BED = [55.3, FLOOR + 0.4, 12.95],
  FACE = [55.3, -3.32, 13.52],
  OUT = 1.0,
  SCREEN = HUM - 0.3,
  LAST = EYE - 0.2;
/** How high the eye is: down with the splash, a while over the stone, up through the water. */
const DIVE = [
  [0, [51.3, WATER - 0.03, 6.9], [48.3, WATER - 0.55, 4.3]],
  [0.28, [51.15, WATER - 0.5, 6.7], [47.2, WATER - 0.85, 2.8]],
  [0.62, [51.0, WATER - 0.52, 6.45], [46.4, WATER - 0.75, 1.9]],
  [OUT, [50.85, WATER, 6.2], [45.9, WATER + 0.12, 1.2]],
  [1.3, [50.75, WATER + 0.54, 6.05], [45.7, WATER + 0.5, 1.0]],
  [COUCH, [50.65, WATER + 0.7, 5.95], [45.6, WATER + 0.6, 1.0]],
];
const part = (name, ...a) => async ctx => (await import('./spa_rest.js'))[name](...a)(ctx);

export default {
  id: 'spa', file: '13_spa', beats, set: 'house', grain: 0.6,
  words: [{ kind: 'place', t: .36, len: COUCH - .36, text: 'INNER FLOW', size: .023, at: [.5, .86] }],
  ev: [[0, 0.75], [0.12, 0.5], [0.42, 0]],
  look: { con: 1.42, sat: 1.12, warm: 0.12, bloom: 0.09, key: 0.3, open: 0.6 },
  cam: { hand: 0.25, f: 0, close: 0.03, keys: DIVE.map(([t, p, look]) => ({ t, p, look, mm: 22 })) },
  cuts: [
    { t: COUCH, cam: { hand: 0.12, f: 5.6, fine: 2, close: 0.05, keys: [
      { t: 0, p: [55.52, -2.6, 12.62], look: [55.41, -3.25, 13.62], mm: 37, focus: 1.11 },
      { t: SCREEN - COUCH, p: [55.5, -2.63, 12.67], look: [55.41, -3.25, 13.62], mm: 37, focus: 1.05 },
    ] } },
    { t: SCREEN, cam: { hand: 0.08, f: 4, fine: 2, close: 0.03, keys: [
      { t: 0, p: [55.425, -2.74, 13.46], look: [55.418, -3.14, 13.8], mm: 52 },
      { t: LAST - SCREEN, p: [55.42, -2.76, 13.48], look: [55.415, -3.14, 13.802], mm: 52 },
    ] } },
    { t: LAST, cam: { hand: 0.08, f: 5.6, fine: 2, close: 0.05, keys: [{ t: 0, p: [55.42, -2.86, 13.1], look: [55.33, -3.36, 13.54], mm: 46, focus: 0.585 }] } },
  ],
  play: {
    hour: 'night', floor: -1, floors: [-1], mirror: [55.4, -2.9, 12.6], focus: FACE,
    build: [
      part('nerina', { at: BED, floor: FLOOR, lean: 34, head: { turn: -0.2, nod: 0.12, tip: 0.05 }, wakes: EYE, sees: [55.6, -2.95, 13.3] }),
      part('towel', { at: [55.3, FLOOR + 0.795, 13.6], size: [0.5, 0.15, 0.29], lean: -7, yaw: 3, dent: [0, -0.03, 0.1, 0.018] }),
      part('cup', { at: [55.52, LEDGE, 13.82], yaw: 12 }),
      part('phone', { at: [55.385, LEDGE, 13.81], to: [55.412, LEDGE, 13.812], yaw: 180, bright: 0.55, hum: HUM, seconds: 0.9 }),
      part('swimmer', { at: [46.1, -5.74, 3.7], yaw: 205, from: OUT + 0.012, to: COUCH }),
      part('lamps', [
        { p: [56.5, -2.0, 12.4], at: FACE, colour: 0xffdcb6, k: 2.3, angle: 0.5, shade: 1 },
        { p: [54.6, -2.7, 13.9], at: FACE, colour: 0xffc98f, k: 1.2, angle: 0.6 },
        { p: [54.5, -2.6, 12.7], at: FACE, colour: 0xffcfa0, k: 0.5, angle: 0.6 },
      ]),
      async ctx => (await import('./spa_water.js')).water(ctx, {
        from: -1, to: COUCH, plunge: { t: 0, at: [50.9, WATER, 6.5] }, rise: { t: OUT, at: [50.85, WATER, 6.2] },
        breath: [[0.3, 50.85, -5.1, 6.2], [0.6, 50.65, -5.1, 5.95, 18]],
      }),
    ],
  },
};
