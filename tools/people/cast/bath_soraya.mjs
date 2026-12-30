export default {
  as: 'ped_young',
  seed: 174,
  tall: 1.72,
  sole: 0,
  body: {
    male: 0,
    age: 26,
    muscle: 0.56,
    weight: 0.42,
    race: { african: 1 },
    cup: 0.5,
    face: { 'eyes/l-eye-height2-decr': 0.6, 'eyes/r-eye-height2-decr': 0.6 },
  },
  skin: { photo: 'young_african_female', tone: 0x6d4630, red: 0.2, age: 0, lash: 0.002 },
  hairC: 0x17110e,
  eyes: 0x2a1a10,
  roots: 1,
  hairline: { recede: 0, burn: 0.012 },
  grade: { size: 1024, tris: [13500, 2900, 520] },
  wear: (p, k) => {
    return [k.bikiniBottom(p, { rise: 0.06 }), ...k.bikiniTop(p, { kind: 'band' }), ...k.bun(p, { at: 0.095, size: 0.062, burn: 0.012 })];
  },
};
