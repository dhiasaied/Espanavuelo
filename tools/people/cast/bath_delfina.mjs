export default {
  as: 'ped_woman',
  seed: 218,
  tall: 1.7,
  sole: 0,
  body: { male: 0, age: 36, muscle: 0.62, weight: 0.46, race: { caucasian: 1 }, cup: 0.48 },
  skin: { photo: 'young_caucasian_female2', tone: 0xd6a586, red: 0.9, age: 0.12, freckles: 0.6 },
  hairC: 0xa8824e,
  browC: 0x7a5630,
  eyes: 0x5a7486,
  roots: 1,
  hairline: { recede: 0, burn: 0.02 },
  grade: { size: 1024, tris: [13500, 2900, 520] },
  wear: (p, k) => {
    return [
      k.swimsuit(p, { leg: 0.45, full: 0.75, back: 0.22, look: (x, y, z, q) => (Math.abs(Math.abs(x) - 0.1) < 0.012 ? 0.55 : 0) }),
      ...k.tail(p, { at: 0.06, len: 0.25, fat: 0.024, burn: 0.02 }),
      ...k.glasses(p, { dark: true, round: 0.8, w: 0.025, h: 0.021 }),
    ];
  },
};
