/**
 * Everybody in the house with a name or a voice of their own. face: in src/people/head/looks.js; gym: the same person dressed to train; body: the figure of the crowd they are seen as from afar; wear: its colours, so that figure and face are the same person.
 * Only fictional people. Their voices: tools/interview-cast.json, `norrsken`.
 */
export const cast = {
  remotely: { name: 'Ondina', sex: 'f', age: 39, face: 'ondina', body: 'mum' },
  'alinia-ai': { name: 'Celina', sex: 'f', age: 37, face: 'f14', body: 'mum', wear: { hair: 0x35271a, top: 0x769492, bottom: 0x41374d, shoes: 0x2c4140 } },
  cooltra: { name: 'Elian', sex: 'm', age: 26, face: 'm11', body: 'office_man' },
  'delfos-energy': { name: 'Romane', sex: 'f', age: 27, face: 'f04', body: 'mum' },
  delfina: { name: 'Delfina', sex: 'f', age: 26, face: 'f03', body: 'student_f', wear: { hair: 0x2a1f17, top: 0x913c3b, bottom: 0xa18bbd, shoes: 0x465757 } },
  filipa: { name: 'Filipa', sex: 'f', age: 36, face: 'f07', gym: 'f07t', body: 'linen_woman', wear: { hair: 0x4a3020, top: 0x283938, bottom: 0x63576e, shoes: 0x1b2b2a } },
  tirza: { name: 'Tirza', sex: 'f', age: 29, face: 'f15', body: 'linen_woman', wear: { hair: 0x2d180e, top: 0x675b71, bottom: 0x1e1820, shoes: 0x151117 } },
  lisandro: { name: 'Lisandro', sex: 'm', age: 28, face: 'm16', body: 'office_man', wear: { hair: 0x5a4226, top: 0x866b3c, bottom: 0x756787, shoes: 0x251f27 } },
  orfeo: { name: 'Orfeo', sex: 'm', age: 34, face: 'm20', gym: 'm20t', body: 'office_man', wear: { hair: 0x201210, top: 0x213130, bottom: 0x322c3a, shoes: 0x947e9c } },
  casimir: { name: 'Casimir', sex: 'm', age: 26, face: 'm01', body: 'student_m', wear: { hair: 0x221815, top: 0xe4f1f0, bottom: 0x7fb2af, shoes: 0x4e4354 } },
  reception: { name: 'Reception', sex: 'f', age: 30, face: 'mathilda', body: 'linen_woman', wear: { hair: 0x271b15, top: 0xd8c199, bottom: 0x6e5987, shoes: 0x2c5553 } },
  barista: { name: 'Barista', sex: 'm', age: 32, face: 'm09', body: 'waiter', wear: { hair: 0x2c2018, top: 0x252029, bottom: 0x62576e, shoes: 0x2c242f, acc2: 0x2d2634 } },
  barista2: { name: 'Barista', sex: 'f', age: 30, face: 'f11', body: 'mum', wear: { hair: 0x191310, top: 0x302833, bottom: 0x27222a, shoes: 0x1f1a21 } },
  studio: { name: 'Studio guide', sex: 'f', age: 30, face: 'sf1', body: 'runner_woman', wear: { hair: 0x261610, jacket: 0x66546d, bottom: 0x392f3d, shoes: 0xede7da, acc: 0x332a37 } },
  spa: { name: 'Inner Flow', sex: 'f', age: 25, face: 'sf2', body: 'linen_woman', wear: { hair: 0x251b16, top: 0x98839f, bottom: 0x584372, shoes: 0x2e5654 } },
  bar: { name: 'Club bar', sex: 'm', age: 49, face: 'm13', body: 'waiter', wear: { hair: 0x362c26, top: 0x423646, bottom: 0x473c54, shoes: 0x26242a, acc2: 0x252129 } },
  perpetua: { name: 'Perpetua', sex: 'f', age: 30 },
  octavi: { name: 'Octavi', sex: 'm', age: 36 },
};

const companions = { f: ['delfina', 'filipa', 'tirza'], m: ['lisandro', 'orfeo', 'casimir'] };
/** Which companion somebody in a chair is; n: their number on the storey. */
export const companion = (sex, n) => companions[sex][n % 3];
/** What somebody in a chair starts to talk about: it depends on where they sit, elsewhere on who they are. */
export const topic = (storey, z, n) => (storey >= 4 ? 'pitch' : storey === 0 ? 'lobby' : z < 4 ? 'view' : ['coffee', 'gym', 'view'][n % 3]);
