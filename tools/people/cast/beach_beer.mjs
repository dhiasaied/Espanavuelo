export default {
  as: 'ped_man',
  seed: 241,
  tall: 1.73,
  body: {
    male: 1,
    age: 37,
    muscle: 0.5,
    weight: 0.48,
    race: { asian: 0.5, caucasian: 0.5 },
    face: { 'eyes/l-eye-height2-decr': 0.6, 'eyes/r-eye-height2-decr': 0.6 },
  },
  skin: { photo: 'young_asian_male', tone: 0x80522f, red: 0.3, age: 0.3, stubble: 0.7 },
  hairC: 0x15100d,
  eyes: 0x22150d,
  roots: 1,
  hairline: { recede: 0.2 },
  sole: 0.026,
  grade: { size: 1024, tris: [13500, 2900, 520] },
  wear: (p, k) => {
    return [
      k.sandals(p, { kind: 'slide' }),
      k.trousers(p, { short: 0.86, fit: 1.05, wide: 0.02, bunch: 0.5 }),
      k.top(p, { slot: 'top', sleeve: 0.95, fit: 1.1, hemAt: 0.0 }),
      k.cap(p, { thick: 0.012, side: 0.006, recede: 0.2 }),
      ...k.hat(p, 'cap', { slot: 'acc' }),
    ];
  },
};
