export default {
  as: 'ped_woman',
  seed: 263,
  tall: 1.58,
  body: { male: 0, age: 47, muscle: 0.5, weight: 0.48, race: { asian: 1 }, face: { 'eyes/l-eye-height2-decr': 0.4, 'eyes/r-eye-height2-decr': 0.4 } },
  skin: { photo: 'middleage_asian_female', tone: 0xb98558, red: 0.4, age: 0.3 },
  hairC: 0x17120f,
  eyes: 0x22150d,
  roots: 1,
  hairline: { recede: 0 },
  sole: 0.026,
  grade: { size: 1024, tris: [13500, 2900, 520] },
  wear: (p, k) => {
    return [
      k.sandals(p, { kind: 'slide' }),
      k.trousers(p, { crop: 0.1, fit: 1.1, wide: 0.03 }),
      k.top(p, { slot: 'top', sleeve: 1.8, fit: 1.25, hemAt: -0.04 }),
      ...k.bun(p, { at: 0.02, size: 0.032 }),
      ...k.hat(p, 'straw', { slot: 'acc', brim: 0.125 }),
    ];
  },
};
