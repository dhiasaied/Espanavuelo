/** Movements that the library's shapes do badly, made with the bones it also has in every face: a smile that comes from the corners of the mouth and lifts the cheeks. */

/** Millimetres each bone goes: outwards, up, back into the head. `side` bones have an L and an R before their name, `middle` ones none. */
const PULLS = {
  smile: {
    side: { MouthCorner: [8.5, 7.5, 5.5], Upperlip: [3.4, 2.6, 1.4], Caninus: [2.6, 3.4, .4], MouthBottom: [4.6, 2.2, 1.6], Cheek: [1.8, 5.0, -2.6], Masseter: [1.5, .8, 0], EyeBlinkBottom: [0, 1.0, -.2] },
    middle: { MUpperLip: [0, .9, 1.3], MBottomLip: [0, .8, 1.5] },
  },
};
const clamp = x => Math.max(0, Math.min(1, x));

/** S: what build.mjs read of a person: P points, skin 4 bones and 4 weights a point, bones. -> [[name + 'Left' | 'Right', shifts], ...] like S.keys */
export function muscles(S) {
  const n = S.P.length / 3, index = name => S.bones.findIndex(b => b.name === 'Bip01 ' + name);
  return Object.entries(PULLS).flatMap(([name, { side, middle }]) => [['Left', 'L', -1], ['Right', 'R', 1]].map(([end, letter, out]) => {
    const pulls = new Map(Object.entries(side).map(([bone, d]) => [index(letter + bone), d])), shared = new Map(Object.entries(middle).map(([bone, d]) => [index(bone), d])), shift = new Float32Array(n * 3);
    if (pulls.has(-1) || shared.has(-1)) throw new Error('muscles: a bone of the face is missing');
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
      const bone = S.skin[i * 8 + k], weight = S.skin[i * 8 + 4 + k], half = shared.has(bone) ? clamp(.5 + out * S.P[i * 3] / .024) : 1, d = pulls.get(bone) || shared.get(bone);
      if (!d || !weight) continue;
      shift[i * 3] += out * d[0] * weight * half / 1000; shift[i * 3 + 1] += d[1] * weight * half / 1000; shift[i * 3 + 2] += d[2] * weight * half / 1000;
    }
    return [name + end, shift];
  }));
}
