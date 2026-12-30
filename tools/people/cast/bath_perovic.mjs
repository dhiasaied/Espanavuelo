export default {
  as: 'ped_man',
  seed: 196,
  tall: 1.7,
  sole: 0,
  body: {
    male: 1,
    age: 72,
    muscle: 0.5,
    weight: 0.52,
    race: { caucasian: 1 },
    face: { 'eyes/l-eye-height2-decr': 0.8, 'eyes/r-eye-height2-decr': 0.8 },
  },
  skin: { photo: 'old_caucasian_male', tone: 0x9a6240, red: 0.5, age: 0.8, stubble: 0.25 },
  hairC: 0xcfcac2,
  beardC: 0xb8b2aa,
  browC: 0x8a827a,
  eyes: 0x5a6a70,
  roots: 0.3,
  hairline: { front: 0.1, recede: 1.6, burn: 0.0 },
  grade: { size: 1024, tris: [13500, 2900, 520] },
  wear: (p, k) => {
    return [k.briefs(p), k.cap(p, { thick: 0.008, side: 0.008, clump: 0.3, front: 0.1, recede: 1.6, burn: 0.0 })];
  },
};
