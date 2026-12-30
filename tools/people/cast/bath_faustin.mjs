export default {
  as: 'ped_man',
  seed: 185,
  tall: 1.76,
  sole: 0,
  body: { male: 1, age: 46, muscle: 0.5, weight: 0.78, race: { caucasian: 1 } },
  skin: { photo: 'middleage_caucasian_male', tone: 0xc08c69, red: 0.8, age: 0.35, stubble: 0.3 },
  hairC: 0x3a2c22,
  grey: 0.12,
  eyes: 0x3a2818,
  roots: 0.8,
  hairline: { recede: 0.6, burn: 0.0 },
  grade: { size: 1024, tris: [13500, 2900, 520] },
  wear: (p, k) => {
    return [
      k.trousers(p, { short: 0.66, fit: 1.1, wide: 0.014, bunch: 0.25, rise: -0.02, pat: { kind: 'flower', c: 0.45, size: 0.07 } }),
      k.cap(p, { thick: 0.011, side: 0.007, clump: 0.3, recede: 0.6, burn: 0.0 }),
      k.beard(p, { thick: 0.009 }),
      ...k.glasses(p, { dark: true, round: 0.3 }),
    ];
  },
};
