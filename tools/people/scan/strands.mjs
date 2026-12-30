/** Finds the hair in the photographed pictures of a person: where it is painted on the head, and which way the single hairs run, so that src/people/head/skin.js can light it as hair and not as skin. */
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Box blur, three times each way: nearly a bell. */
function soften(source, w, h, radius) {
  const v = Float32Array.from(source);
  for (let pass = 0; pass < 3; pass++) for (const [lines, length, step, next] of [[h, w, 1, w], [w, h, w, 1]]) {
    const line = new Float32Array(length);
    for (let j = 0; j < lines; j++) {
      const at = i => j * next + Math.max(0, Math.min(length - 1, i)) * step;
      let sum = 0;
      for (let i = -radius; i <= radius; i++) sum += v[at(i)];
      for (let i = 0; i < length; i++) { line[i] = sum / (2 * radius + 1); sum += v[at(i + radius + 1)] - v[at(i - radius)]; }
      for (let i = 0; i < length; i++) v[at(i)] = line[i];
    }
  }
  return v;
}

const brightness = ({ data, w, h, n }) => Float32Array.from({ length: w * h }, (_, i) => (data[i * n] * .3 + data[i * n + 1] * .59 + data[i * n + 2] * .11) / 255);

/** Way of the strands at every pixel, as the doubled angle against the x axis (a strand has no beginning): { cos, sin }, -1 to 1. A picture with alpha is read only where it is solid. */
export function flow(picture, radius) {
  const { data, w, h, n } = picture, solid = i => n < 4 || data[i * 4 + 3] > 200, light = brightness(picture), across = new Float32Array(w * h), crossed = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (!solid(i) || !solid(i - 2) || !solid(i + 1) || !solid(i - w) || !solid(i + w)) continue;
    const dx = light[i + 1] - light[i - 1], dy = light[i + w] - light[i - w], strength = 1 / (Math.hypot(dx, dy) + .02);
    across[i] = (dy * dy - dx * dx) * strength; crossed[i] = -2 * dx * dy * strength;
  }
  const cos = soften(across, w, h, radius), sin = soften(crossed, w, h, radius);
  for (let i = 0; i < w * h; i++) { const l = Math.hypot(cos[i], sin[i]) || 1; cos[i] /= l; sin[i] /= l; }
  return { cos, sin };
}

/** Where a face can never carry the hair of the head, in the picture that all people of the library share: brows, eyes, beard, ears, neck. */
const free = (u, v) => v > .60 ? u > .46 && v > .60 + 1.3 * Math.max(0, .64 - u) : v < .50 && Math.hypot((u - .5) / .155, (v - .30) / .17) > 1 && !(Math.abs(u - .5) < .225 && v > .25) && Math.hypot((Math.abs(u - .5) - .258) / .036, (v - .362) / .066) > 1;
const SEEDS = [[.12, .10], [.22, .06], [.30, .10], [.70, .10], [.78, .06], [.88, .10], [.10, .24], [.90, .24], [.16, .32], [.84, .32], [.62, .92], [.90, .74], [.74, .80]];

/** Does the point lie inside the outline [[x, y], ...]? */
const inside = (line, x, y) => { let odd = false; for (let i = 0, j = line.length - 1; i < line.length; j = i++) { const [a, b] = line[i], [c, d] = line[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) odd = !odd; } return odd; };
/** 0..1 for every pixel: is this hair of the head? tone: the person's cheek, 0..255. It is what is darker, of another colour or more finely striped than skin, and hangs together with the crown. bare: the outline of face, ears and neck, in 2048ths of the picture, for a person whose fair hair is too much like the skin to be told apart; it counts for the upper part of the picture, where the head is. */
export function hairMask(picture, tone, bare) {
  const { data, w, h, n } = picture, light = brightness(picture), cheek = (tone[0] * .3 + tone[1] * .59 + tone[2] * .11) / 255, green = tone[1] / tone[0], blue = tone[2] / tone[0], unit = w / 512;
  const channel = k => soften(Float32Array.from({ length: w * h }, (_, i) => data[i * n + k]), w, h, Math.round(1.5 * unit)), [red, mid, low] = [0, 1, 2].map(channel);
  const fine = soften(light, w, h, Math.round(unit)), stripes = soften(light.map((l, i) => Math.abs(l - fine[i]) / (fine[i] + .06)), w, h, Math.round(4 * unit));
  const like = light.map((l, i) => {
    if (red[i] + mid[i] + low[i] < 9) return 0;
    const other = Math.hypot(mid[i] / red[i] - green, low[i] / red[i] - blue);
    return Math.max(smooth(.62, .42, fine[i] / cheek), Math.min(1, smooth(.05, .11, other) * .75 + smooth(.012, .032, stripes[i]) * .55));
  });
  const near = soften(like, w, h, Math.round(2 * unit)), seen = new Uint8Array(w * h), stack = SEEDS.map(([u, v]) => Math.floor(v * h) * w + Math.floor(u * w));
  while (stack.length) {
    const i = stack.pop(), x = i % w, y = Math.floor(i / w);
    if (seen[i] || near[i] < .45 || !free(x / w, y / h)) continue;
    seen[i] = 1;
    if (x) stack.push(i - 1); if (x < w - 1) stack.push(i + 1); if (y) stack.push(i - w); if (y < h - 1) stack.push(i + w);
  }
  if (seen.reduce((sum, k) => sum + k, 0) < .06 * w * h) return new Float32Array(w * h);
  const closed = soften(seen, w, h, Math.round(5 * unit)), whole = soften(Float32Array.from(seen, (k, i) => k || closed[i] > .5 ? 1 : 0), w, h, Math.round(2 * unit));
  const found = whole.map((k, i) => smooth(.25, .75, k) * Math.min(1, .3 + like[i] + smooth(.7, 1, k)));
  if (!bare) return found;
  const drawn = soften(Float32Array.from({ length: w * h }, (_, i) => inside(bare, (i % w + .5) / w * 2048, (Math.floor(i / w) + .5) / h * 2048) ? 0 : 1), w, h, Math.round(2 * unit));
  return found.map((k, i) => i < .6 * w * h ? drawn[i] : k);
}

/** Cards are cut out by their alpha; what lies beside the hair in the picture is rubbish that would shine through from afar. It gets the colour of the nearest hair. */
export function bleed({ data, w, h, n }) {
  const solid = Float32Array.from({ length: w * h }, (_, i) => data[i * n + 3] > 170 ? 1 : 0), radius = Math.round(w / 90), share = soften(solid, w, h, radius);
  for (let k = 0; k < 3; k++) {
    let sum = 0, count = 0; const own = solid.map((q, i) => { if (q) { sum += data[i * n + k]; count++; } return q * data[i * n + k]; }), near = soften(own, w, h, radius), mean = sum / (count || 1);
    for (let i = 0; i < w * h; i++) if (!solid[i]) data[i * n + k] = share[i] > .004 ? near[i] / share[i] : mean;
  }
}

/** How bright the hair is against the cheek, both in linear light. */
export function hairShade({ data, w, h, n }, mask, tone) {
  const light = (r, g, b) => .3 * (r / 255) ** 2.2 + .59 * (g / 255) ** 2.2 + .11 * (b / 255) ** 2.2; let sum = 0, count = 0;
  for (let i = 0; i < w * h; i++) if (mask[i] > .9) { sum += light(data[i * n], data[i * n + 1], data[i * n + 2]); count++; }
  return count ? +(sum / count / light(...tone)).toFixed(3) : 0;
}
/** Four sheets in one: gloss, hair, and the way of the strands (cos, sin of the doubled angle). gloss: a function of the pixel, 0..255. bare: see hairMask. */
export function strandSheet(picture, tone, gloss, bare) {
  const { w, h } = picture, mask = hairMask(picture, tone, bare), { cos, sin } = flow(picture, Math.round(5 * w / 512)), out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) { out[i * 4] = gloss(i); out[i * 4 + 1] = mask[i] * 255; out[i * 4 + 2] = 128 + 127 * cos[i]; out[i * 4 + 3] = 160 + 95 * sin[i]; }
  return { sheet: out, shade: hairShade(picture, mask, tone) };
}
