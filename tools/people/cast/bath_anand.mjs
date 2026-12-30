export default {
  as: 'ped_young',
  seed: 230,
  tall: 1.74,
  sole: 0,
  body: {
    male: 1,
    age: 33,
    muscle: 0.48,
    weight: 0.42,
    race: { asian: 0.6, caucasian: 0.4 },
    face: { 'eyes/l-eye-height2-decr': 0.5, 'eyes/r-eye-height2-decr': 0.5 },
  },
  skin: { photo: 'young_asian_male', tone: 0x94633f, red: 0.3, age: 0.1, stubble: 0.8 },
  hairC: 0x15100d,
  eyes: 0x22150d,
  roots: 1,
  hairline: { recede: 0.2, burn: 0.0 },
  grade: { size: 1024, tris: [13500, 2900, 520] },
  wear: (p, k) => {
    return [
      k.trousers(p, { short: 0.48, fit: 1.05, wide: 0.012, bunch: 0.25, rise: 0.0, pat: { kind: 'stripe', c: 0.5, size: 0.07 } }),
      k.cap(p, { thick: 0.03, side: 0.012, clump: 0.6, wave: 1, recede: 0.2, burn: 0.0 }),
      k.beard(p, { thick: 0.004 }),
    ];
  },
};
