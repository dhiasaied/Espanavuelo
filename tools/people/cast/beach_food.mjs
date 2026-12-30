export default {
  as: 'ped_woman',
  seed: 252,
  tall: 1.62,
  body: {
    male: 0,
    age: 49,
    muscle: 0.45,
    weight: 0.6,
    race: { caucasian: 0.7, african: 0.3 },
    face: { 'eyes/l-eye-height2-decr': 0.6, 'eyes/r-eye-height2-decr': 0.6 },
  },
  skin: { photo: 'middleage_caucasian_female', tone: 0xa8714c, red: 0.5, age: 0.35, lips: 0xa05048 },
  hairC: 0x2a1c16,
  eyes: 0x33221a,
  roots: 1,
  hairline: { recede: 0 },
  sole: 0.026,
  grade: { size: 1024, tris: [13500, 2900, 520] },
  wear: (p, k) => {
    const s = k.sandals(p, { kind: 'strap' }),
      t = k.trousers(p, { crop: 0.16, fit: 0.8, wide: 0.015 }),
      h = k.top(p, { slot: 'top', sleeve: 0.9, fit: 1.05, hemAt: 0.0, neck: 'v', vee: 0.08 }),
      a = k.apron(p, { long: p.knee + 0.12, slot: 'acc2' });
    return [s, t, h, a, ...k.bun(p, { at: 0.02, size: 0.034 }), ...k.hat(p, 'straw', { slot: 'acc', brim: 0.1 })];
  },
};
