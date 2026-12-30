export default {
  as: 'ped_young',
  seed: 274,
  tall: 1.79,
  sole: 0,
  body: { male: 1, age: 26, muscle: 0.74, weight: 0.44, race: { caucasian: 1 } },
  skin: { photo: 'young_caucasian_male2', tone: 0xa8704a, red: 0.5, age: 0.05, stubble: 0.3 },
  hairC: 0x5a4026,
  eyes: 0x4a3a28,
  roots: 0.9,
  hairline: { recede: 0.1 },
  grade: { size: 1024, tris: [13500, 2900, 520] },
  wear: (p, k) => {
    return [
      k.trousers(p, { short: 0.58, fit: 1.0, wide: 0.012, bunch: 0.2 }),
      k.top(p, {
        slot: 'top',
        sleeveless: 'vest',
        nk: -0.03,
        neck: 'v',
        vee: 0.04,
        fit: 0.95,
        hemAt: 0.05,
        print: (u, v) =>
          Math.abs(v) < 0.16 && Math.abs(u) < 0.75 ? (Math.abs(v) < 0.1 && Math.abs(u) < 0.68 && Math.sin(u * 42) > -0.55 ? [1, 1, 1] : null) : null,
      }),
      k.cap(p, { thick: 0.012, side: 0.007, recede: 0.1 }),
      ...k.hat(p, 'cap', { slot: 'acc' }),
      ...k.glasses(p, { dark: true, round: 0.2 }),
    ];
  },
};
