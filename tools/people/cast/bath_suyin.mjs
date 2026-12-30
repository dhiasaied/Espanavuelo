export default {
  as: 'ped_young',
  seed: 229,
  tall: 1.62,
  sole: 0,
  body: {
    male: 0,
    age: 27,
    muscle: 0.42,
    weight: 0.38,
    race: { asian: 1 },
    cup: 0.4,
    face: { 'eyes/l-eye-height2-decr': 0.4, 'eyes/r-eye-height2-decr': 0.4 },
  },
  skin: { photo: 'young_asian_female', tone: 0xd9ab86, red: 0.5, age: 0, lash: 0.0018 },
  hairC: 0x15110f,
  eyes: 0x2a1a12,
  roots: 1,
  hairline: { recede: 0 },
  grade: { size: 1024, tris: [13500, 2900, 520] },
  wear: (p, k) => {
    return [
      k.bikiniBottom(p, { rise: 0.13, leg: 0.3, full: 0.8 }),
      ...k.bikiniTop(p, { kind: 'band', look: (x, y) => ((((y / 0.022) % 1) + 1) % 1 < 0.4 ? 0.5 : 0) }),
      k.long(p, { to: 0.26, wave: 0.004, part: 0.0, body: 0.012 }),
    ];
  },
};
