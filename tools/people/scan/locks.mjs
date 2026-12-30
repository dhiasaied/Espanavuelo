const patch = { left: .009, top: .69, width: .124, height: .296 };
const clamp = t => Math.max(0, Math.min(1, t));

/** Paint a tapered lock into the unused eyelash corner of the hair sheet. The game supplies its own eyelashes. */
export function strands(picture, colour) {
  const sheet = picture ?? { w: 512, h: 512, n: 4, data: Buffer.alloc(512 * 512 * 4) };
  const { data, w, h } = sheet, left = Math.round(w * patch.left), top = Math.round(h * patch.top);
  const cols = Math.round(w * patch.width), rows = Math.round(h * patch.height);
  let seed = 193;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  for (let y = 0; y < rows; y++) data.fill(0, ((top + y) * w + left) * 4, ((top + y) * w + left + cols) * 4);
  for (let j = 0; j < 76; j++) {
    const root = (random() + random() - 1) * .37, tip = root * .65 + (random() - .5) * .32;
    const wave = random() * 6.28, length = .48 + .5 * random(), tone = .5 + .93 * random();
    for (let y = 1; y < rows * length; y++) {
      const t = y / rows, a = clamp((length - t) * 4) * clamp(t * 5);
      const x = cols * (.5 + root * (1 - t) + tip * t + .082 * Math.sin(t * 8 + wave) + .022 * Math.sin(t * 19 + wave));
      const light = tone * (.88 + .21 * Math.sin(9 * t + wave * .32));
      for (let c = Math.floor(x) - 1; c <= Math.floor(x) + 1; c++) {
        const alpha = clamp(cols / 210 + .25 - Math.abs(c - x)) * a * .72;
        if (alpha <= 0 || c <= 0 || c >= cols - 1) continue;
        const i = ((top + y) * w + left + c) * 4;
        for (let k = 0; k < 3; k++) data[i + k] = Math.min(255, colour[k] * light);
        data[i + 3] += (255 - data[i + 3]) * alpha;
      }
    }
  }
  return sheet;
}

/** Each lock follows a cubic curve in millimetres from the eyes. Attach it to the head bone, outside the facial blend shapes. */
export function comb(person, locks) {
  const eye = person.bones.find(b => b.name.endsWith(' LEye')).m, head = person.bones.findIndex(b => b.name.endsWith(' Head'));
  const slots = [...person.slots];
  if (!slots.includes('opacity')) slots.push('opacity');
  const P = [], skin = [], loop = [], uv = [], mat = [], steps = 10;
  const corner = (index, edge, step) => {
    loop.push(index + edge);
    uv.push(patch.left + edge * patch.width, 1 - patch.top - step / steps * patch.height);
  };
  for (const [width, start, bend, crest, end] of locks) {
    const at = t => start.map((x, i) => (1 - t) ** 3 * x + 3 * (1 - t) ** 2 * t * bend[i] + 3 * (1 - t) * t ** 2 * crest[i] + t ** 3 * end[i]);
    for (let step = 0; step <= steps; step++) {
      const index = (person.P.length + P.length) / 3, t = step / steps, [x, y, z] = at(t);
      const before = at(t - .01), after = at(t + .01), dx = after[0] - before[0], dy = after[1] - before[1];
      const scale = width / (2 * Math.max(.25, Math.hypot(dx, dy)));
      for (const edge of [-scale, scale]) {
        P.push((x + edge * dy) / 1000, eye[11] + (y - edge * dx) / 1000, eye[7] + (z + edge * dy * x / 100) / 1000);
        skin.push(head, 0, 0, 0, 1, 0, 0, 0);
      }
      if (!step) continue;
      corner(index - 2, 0, step - 1); corner(index - 2, 1, step - 1); corner(index, 0, step);
      corner(index, 0, step); corner(index - 2, 1, step - 1); corner(index, 1, step);
      mat.push(slots.indexOf('opacity'), slots.indexOf('opacity'));
    }
  }
  const append = (a, b) => { const out = new a.constructor(a.length + b.length); out.set(a); out.set(b, a.length); return out; };
  const still = new Float32Array(P.length);
  return { ...person, slots, P: append(person.P, P), loop: append(person.loop, loop), mat: append(person.mat, mat), uv: append(person.uv, uv), skin: append(person.skin, skin), keys: person.keys.map(([k, d]) => [k, append(d, still)]) };
}
