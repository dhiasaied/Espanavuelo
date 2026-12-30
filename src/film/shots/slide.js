// How pictures slide in beside one another, for the shots `way` and `offices`.
/** From 0 to 1 from second a on: fast, a small swing past the end, rest. */
export const land = (t, a, d = .30) => { const u = Math.max(0, Math.min(1, (t - a) / d)); return u >= 1 ? 1 : 1 - Math.exp(-5.2 * u) * Math.cos(5.6 * u) * (1 - u); };
/** From 0 to 1, soft at both ends. */
export const ease = (t, a, d) => { const u = Math.max(0, Math.min(1, (t - a) / d)); return u * u * u * (u * (u * 6 - 15) + 10); };
export const mix = (a, b, k) => a + (b - a) * k;
/** The way of a picture whose middle shall stand between two borders. */
export const middle = (l, r) => (l + r) / 2 - .5;
