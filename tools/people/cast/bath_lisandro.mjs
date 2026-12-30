export default {
  as: 'ped_man',
  seed: 152,
  tall: 1.8,
  sole: 0,
  body: {
    male: 1,
    age: 27,
    muscle: 0.72,
    weight: 0.46,
    race: { caucasian: 1 },
    face: { 'eyes/l-eye-height2-decr': 0.6, 'eyes/r-eye-height2-decr': 0.6 },
  },
  skin: { photo: 'young_caucasian_male', tone: 0xbd8661, red: 0.5, age: 0.05, stubble: 0.4 },
  hairC: 0x2a1c14,
  eyes: 0x3a2818,
  roots: 0.9,
  hairline: { recede: 0.15, burn: 0.004 },
  grade: { size: 1024, tris: [13500, 2900, 520] },
  wear: (p, k) => {
    return [
      k.trousers(p, { short: 0.52, fit: 1.05, wide: 0.012, bunch: 0.2, rise: 0.0 }),
      k.cap(p, { thick: 0.024, side: 0.009, quiff: 0.012, clump: 0.5, recede: 0.15, burn: 0.004 }),
    ];
  },
};
