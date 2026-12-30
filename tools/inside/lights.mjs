// The shapes of the windows: every light is an opening of its own in the stone, as in the real walls. Outlines in metres, u to the right as seen from inside, v up; laid out after the drawing of a bay in booklet 9 of the temple.
const { PI, cos, sin } = Math, TAU = PI * 2, signs = [-1, 1];
/** A slender light with a round head: c its middle, y its sill, w wide, h high. */
export const lancet = (c, y, w, h, n = 6) => [[c - w / 2, y], [c + w / 2, y], ...Array.from({ length: n + 1 }, (_, i) => [c + cos(i / n * PI) * w / 2, y + h - w / 2 + sin(i / n * PI) * w / 2])];
/** A round or upright oval light. */
export const disc = (c, y, r, s = r, n = r > .8 ? 24 : r > .35 ? 16 : 10) => Array.from({ length: n }, (_, i) => [c + cos(i / n * TAU) * r, y + sin(i / n * TAU) * s]);
/** One petal of a rose: from r0 to r1 along the angle a, narrow at the heart, round at the end. */
export const petal = (c, y, a, r0, r1, w0, w1, n = 5) => { const e = r1 - w1 / 2, at = (r, s) => [c + cos(a) * r - sin(a) * s, y + sin(a) * r + cos(a) * s]; return [at(r0, -w0 / 2), at(e, -w1 / 2), ...Array.from({ length: n - 1 }, (_, i) => { const t = -PI / 2 + (i + 1) / n * PI; return at(e + cos(t) * w1 / 2, sin(t) * w1 / 2); }), at(e, w1 / 2), at(r0, w0 / 2)]; };
/** A rose of n petals round a disc; beads: a crown of small discs outside them. */
export const rose = (c, y, R, n = 12, { heart = .23, from = .4, narrow = .1, wide = .24, beads = 0 } = {}) => ({ heart: [disc(c, y, R * heart)], petal: Array.from({ length: n }, (_, i) => petal(c, y, (i + .5) / n * TAU, R * from, R * (beads ? .78 : 1), R * narrow, R * wide)), disc: beads ? Array.from({ length: n }, (_, i) => disc(c + cos((i + .5) / n * TAU) * R * .9, y + sin((i + .5) / n * TAU) * R * .9, R * beads)) : [] });
/** Three discs, one above two. */
export const trefoil = (c, y, r, d = r * 1.38) => [disc(c - d, y, r), disc(c + d, y, r), disc(c, y + d * 1.65, r)];
/** A tall window of the old school: tiers of two lights under two discs, crowned by a trefoil; w wide, from y up h metres. */
export function gothic(c, w, y, h, tiers = 3) {
  const out = { lancet: [], disc: [] }, r = w * .165, head = r * 5.4, t = (h - head) / tiers, l = w * .36, q = w * .13; for (let i = 0; i < tiers; i++) for (const s of signs) { out.lancet.push(lancet(c + s * w * .25, y + i * t, l, t - q * 3.6)); out.disc.push(disc(c + s * w * .25, y + (i + 1) * t - q * 1.9, q)); }
  out.disc.push(...trefoil(c, y + h - head + r * 1.7, r, r * 1.5)); return out;
}
/** Puts several sets of lights together, row by row. */
export const join = (...sets) => { const out = {}; for (const s of sets) for (const k in s) if (s[k].length) (out[k] ||= []).push(...s[k]); return out; };

/** One bay of the side naves: three tiers of saints, trefoils, the rose; above the loft small lights and a tall oval in the middle. */
export const navePattern = () => {
  const L = [], D = []; for (const s of signs) for (const i of [-1, 0, 1]) { const c = s * 1.41 + i * .7; L.push(lancet(c, 3.7, .48, 1.35), lancet(c, 6.16, .48, 1.61), lancet(c, 8.89, .48, i ? 1.85 : 2.09)); D.push(disc(c, 5.52, .22), disc(c, 8.24, .22), disc(c, i ? 11.2 : 11.42, .22)); }
  return join({ lancet: L, disc: D }, { disc: signs.flatMap(s => trefoil(s * 1.41, 12.6, .39, .54)) }, rose(0, 15.8, 1.89), { small: [-2, -.82, .82, 2].map(c => lancet(c, 20, .5, 1.8)), oval: signs.flatMap(s => [disc(s * 1.95, 23.4, .34, .27), disc(s * 1.4, 25.4, .22, .18)]), tall: [disc(0, 24.4, .72, 1.3)] });
};
/** The single lights between two bays. */
export const naveEdge = () => ({ lancet: [lancet(0, 6.3, .4, 1.5), lancet(0, 8.95, .4, 1.7), lancet(0, 12.1, .4, 1.9)], disc: [disc(0, 8.2, .2), disc(0, 11.1, .2), disc(0, 14.4, .2)], small: [lancet(0, 20, .5, 1.8)] });
/** The end of the transept on the Nativity side: a rose in a crown of discs over two roundels and four twin lights. */
export const nativityPattern = () => join(rose(0, 32.5, 3.1, 16, { heart: .2, from: .31, narrow: .07, wide: .2, beads: .085 }), ...signs.map(s => ({ heart: [disc(s * 2.05, 27.75, .42)], disc: Array.from({ length: 8 }, (_, i) => disc(s * 2.05 + cos(i / 8 * TAU) * .84, 27.75 + sin(i / 8 * TAU) * .84, .23)) })), { lancet: signs.flatMap(s => signs.flatMap(t => signs.map(q => lancet(s * 2.05 + t * .95 + q * .27, 22.7, .4, 2.35)))), disc: signs.flatMap(s => signs.map(t => disc(s * 2.05 + t * .95, 25.72, .36))) });
/** The window in the niche behind Joseph. */
export const josephPattern = () => join(rose(0, 15.4, 1.2, 6, { wide: .4, narrow: .16 }), { disc: signs.map(s => disc(s * 1.4, 13.1, .52)), lancet: signs.flatMap(s => signs.map(t => lancet(s * 1.4 + t * .34, 9.7, .5, 2.6))) });
/** The end on the Passion side: a tall oval over two rows of four lights, with small ovals between. */
export const passionPattern = () => ({ tall: [disc(0, 37.4, 1.15, 1.85)], oval: [...signs.map(s => disc(s * 1.75, 35, .55, .42)), disc(0, 29.5, .4, .32), ...signs.flatMap(s => [disc(s * 1.8, 29.7, .28, .24), disc(s * 1.8, 34.2 - .1, .26, .2)])], lancet: [-2.7, -.9, .9, 2.7].flatMap(c => [lancet(c, 25.2, .98, Math.abs(c) > 1 ? 3.4 : 3.8), lancet(c, 30.4, .98, Math.abs(c) > 1 ? 2.7 : 3.2)]) });
export const maryPattern = () => ({ disc: signs.map(s => disc(s * 2.1, 14.1, .36)), lancet: signs.map(s => lancet(s * 1.7, 10.2, .7, 1.6)) });
const hipped = (w, y0, y1, k = .5) => [[-w / 2, y0], [w / 2, y0], [w / 2, y1 - w * .32], [w * k / 2, y1], [-w * k / 2, y1], [-w / 2, y1 - w * .32]], pane = (c, w, y0, y1) => [[c - w / 2, y0], [c + w / 2, y0], [c + w / 2, y1], [c - w / 2, y1]];
/** The Glory end: plain grids of pale glass one over the other, and the front of glass round the bronze door. */
export const gloryPattern = () => ({ grid: [hipped(5.4, 30.6, 41.2), hipped(6.4, 17.2, 28.2), pane(0, 6.8, 9.7, 13.9), pane(-3.5, 1.15, .25, 5.3), pane(3.5, 1.15, .25, 5.3), arch(0, 8, 5.75, 6.6, 1.5)], slit: signs.flatMap(s => [11.4, 18.6].flatMap(c => [3.6, 11.6].map(y => pane(s * c, .8, y + 2, y + 3.2)))) });
function arch(c, w, y, spring, rise, n = 12) { return [[c - w / 2, y], [c + w / 2, y], ...Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [c + w / 2 - w * t, spring + rise * (1 - (2 * t - 1) ** 2)]; })]; }
/** A chapel of the apse, and the bay beside it: old windows below, twin lights with a disc above. */
const twins = (c, y, w = .55) => ({ lancet: signs.map(s => lancet(c + s * w * .66, y, w, 2.6)), disc: [disc(c, y + 3.2, w * .8)] });
export const chapelPattern = () => join(...[-2.85, 0, 2.85].flatMap(c => [gothic(c, 1.8, 3.2, 10.6), twins(c, 16.3)]));
export const choirPattern = () => join(gothic(0, 2.3, 3.2, 11), twins(-1.6, 16.3), twins(1.6, 16.3));
export const transeptPattern = () => join(gothic(0, 3.2, 2.6, 13.4), rose(0, 18.6, 1.7), twins(-1.9, 21.6), twins(1.9, 21.6));
/** The golden lights above the presbytery, in a bay w wide. */
export const apsePattern = w => ({ small: [-1, 0, 1].map(i => lancet(i * w * .25, 31.2, w * .16, 2.2)), tall: [disc(0, 36.3, Math.min(.72, w * .2), 1.25)], lancet: signs.map(s => lancet(s * w * .16, 39.6, w * .17, 2.7)) });
