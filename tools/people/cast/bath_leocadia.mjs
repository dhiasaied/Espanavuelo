export default {
  as: 'ped_woman',
  seed: 163,
  tall: 1.6,
  sole: 0,
  body: {
    male: 0,
    age: 62,
    muscle: 0.42,
    weight: 0.7,
    race: { caucasian: 1 },
    cup: 0.62,
    firm: 0.3,
    face: { 'eyes/l-eye-height2-decr': 0.7, 'eyes/r-eye-height2-decr': 0.7 },
  },
  skin: { photo: 'middleage_caucasian_female', tone: 0xb67e5a, red: 0.7, age: 0.55 },
  hairC: 0x9a8f86,
  grey: 0.4,
  eyes: 0x4a3a2c,
  roots: 0.6,
  hairline: { recede: 0, burn: 0.01 },
  grade: { size: 1024, tris: [13500, 2900, 520] },
  wear: (p, k) => {
    return [
      k.swimsuit(p, {
        leg: 0.2,
        full: 1.1,
        back: 0.16,
        look: (x, y, z) => (Math.sin(x * 60 + Math.sin(y * 31) * 2) * Math.sin(y * 52 + x * 20) > 0.72 ? 0.4 : 0),
      }),
      k.cap(p, { thick: 0.018, side: 0.014, clump: 0.4, burn: 0.01 }),
      ...k.hat(p, 'straw', { slot: 'acc', brim: 0.095 }),
      ...k.glasses(p, { dark: true, round: 0.7, w: 0.024, h: 0.021 }),
    ];
  },
};
