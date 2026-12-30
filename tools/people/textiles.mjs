import { noise, smooth } from './geo.mjs';
import { cloth, mix, mul } from './paint.mjs';

const repeat = t => t - Math.floor(t) - .5;
const prints = {
  breton: (x, y) => Math.abs(repeat(y * 18)) < .16,
  windowpane: (x, y) => Math.min(Math.abs(repeat(x * 16)), Math.abs(repeat(y * 16))) < .035,
  cabana: x => Math.abs(repeat(x * 15)) < .23,
  petals(x, y) {
    const u = repeat(x * 14 + Math.floor(y * 14) * .5), v = repeat(y * 14);
    const r = Math.hypot(u, v);
    return r > .06 && r < .21 + .08 * Math.cos(5 * Math.atan2(v, u));
  },
  tide: (x, y) => Math.abs(repeat(y * 22 + .24 * Math.sin(x * 45))) < .12,
  diamonds: (x, y) => Math.abs(repeat(x * 16) ** 2 - repeat(y * 12) ** 2) < .022,
  piping: (x, y, z) => Math.abs(Math.abs(x) - .115 + .2 * z) < .008,
  racing: (x, y, z) => Math.abs(z + .035) < .013 && Math.abs(x) > .13,
  chevron: (x, y) => Math.abs(repeat((y - Math.abs(x) * .46) * 11)) < .14,
  confetti: (x, y) => Math.hypot(repeat(x * 22 + Math.floor(y * 22) * .5), repeat(y * 22)) < .135,
};

export function finishCloth(m, pattern, sport) {
  const base = m.painter ?? cloth;
  const ink = prints[pattern];
  if (pattern && !ink) throw new Error(`Unknown print: ${pattern}`);
  m.binding = true;
  m.painter = (p, q, piece) => {
    const r = base(p, q, piece);
    const [x, y, z] = q.b;
    const spun = noise(q.u * 540, q.v * 16, 3) + noise(q.u * 24, q.v * 510, 9) - 1;
    if (!r.fixed && ink?.(x + z * .42, y, z)) {
      r.c = mix(r.c, [.97, .94, .84], .85);
      r.fixed = 1;
    }
    const trim = smooth(.012, .008, q.edge), stitch = smooth(.0028, .0005, Math.abs(q.edge - .007));
    const rib = sport ? .5 * Math.cos((q.u + q.v) * 810) : spun;
    r.c = mul(r.c, 1 + .095 * rib - .17 * trim + stitch * .22);
    r.h = (r.h ?? 0) + rib * .00035 + trim * .0014 - stitch * .0006;
    return r;
  };
}
