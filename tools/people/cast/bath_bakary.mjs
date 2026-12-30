export default {
  as: 'ped_young',
  seed: 207,
  tall: 1.86,
  sole: 0,
  body: {
    male: 1,
    age: 29,
    muscle: 0.78,
    weight: 0.44,
    race: { african: 1 },
    face: { 'eyes/l-eye-height2-decr': 0.6, 'eyes/r-eye-height2-decr': 0.6 },
  },
  skin: { photo: 'young_african_male', tone: 0x563726, red: 0.15, age: 0.05, stubble: 0.3 },
  hairC: 0x120e0c,
  eyes: 0x22150d,
  roots: 1,
  hairline: { recede: 0.1, burn: 0.0 },
  grade: { size: 1024, tris: [13500, 2900, 520] },
  wear: (p, k) => {
    return [
      k.trousers(p, { short: 0.56, fit: 1.0, wide: 0.01, bunch: 0.2, rise: 0.0, stripe: 1 }),
      k.cap(p, { thick: 0.006, side: 0.003, clump: 0.1, curl: 0.004, recede: 0.1, burn: 0.0 }),
    ];
  },
};
