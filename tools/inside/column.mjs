// Gaudí's columns. The section is a star with n soft points. Two such stars climb the shaft, one turning left, one right, and only what both cover is stone: so n flutes
// become 2n, 4n, 8n, and the shaft ends almost round. The heights halve with every doubling: 8, 4, 2 metres for a column of eight.
const { PI, cos, sin, min, max, abs, hypot } = Math, TAU = PI * 2;
/** Radius of the star, 1 at the points: a parabola bulges at each point and meets the next in a sharp valley. */
const star = (a, n) => { const t = abs(((a / TAU * n) % 1 + 1.5) % 1 - .5) * 2; return 1 - .17 * t ** 1.8; };
/** Radius of the shaft at height y above its base, over the angle a. */
export function shaft(n, a, y) { let turns = [0], h = n, at = 0, m = n; for (let k = 0; k < 3; k++) { const w = PI / (2 * m) * min(1, max(0, (y - at) / h)); if (w > 0) turns = turns.flatMap(t => [t - w, t + w]); at += h; h /= 2; m *= 2; } let r = 9; for (const t of turns) r = min(r, star(a + t, n)); return r; }
/** The trunk from the floor to its knot: base, shaft, knot. tall: height of the knot's middle. */
export function trunk(b, { n, radius }, { seg = n * 8, rows = 14 } = {}) {
  const foot = .1 * n, top = 1.88 * n, f = (a, v) => { const y = foot + (top - foot) * v; return [cos(a) * radius * shaft(n, a, y - foot), y, sin(a) * radius * shaft(n, a, y - foot)]; };
  const e = 1e-3, norm = (a, v, ma, mv) => { const A = a + (ma - a) * .2, V = v + (mv - v) * .2, p = f(A - e, V), q = f(A + e, V), r = f(A, V - e), t = f(A, V + e), x = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], y = [t[0] - r[0], t[1] - r[1], t[2] - r[2]]; return [x[2] * y[1] - x[1] * y[2], x[0] * y[2] - x[2] * y[0], x[1] * y[0] - x[0] * y[1]]; };
  const tri = (...P) => { const ma = (P[0][0] + P[1][0] + P[2][0]) / 3, mv = (P[0][1] + P[1][1] + P[2][1]) / 3; b.tri(...P.map(p => f(...p)), [0, f(0, mv)[1], 0], ...P.map(p => norm(...p, ma, mv))); };
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, v0 = j / rows, v1 = (j + 1) / rows; tri([a0, v0], [a1, v0], [a1, v1]); tri([a0, v0], [a1, v1], [a0, v1]); }
  const base = [[1.2, 0], [1.2, .16], [1.14, .2], [1.14, .45], [1.05, .7], [1.0, 1]]; for (let j = 0; j < base.length - 1; j++) b.grid((u, v) => { const a = u * TAU, [r0, y0] = base[j], [r1, y1] = base[j + 1], r = r0 + (r1 - r0) * v, s = star(a, n), k = .35 + .65 * (j + v) / 5; return [cos(a) * radius * r * (1 + (s - 1) * k), foot * (y0 + (y1 - y0) * v), sin(a) * radius * r * (1 + (s - 1) * k)]; }, n * 6, 1, [0, foot * (base[j][1] + base[j + 1][1]) / 2 - (base[j][1] === base[j + 1][1] ? .2 : 0), 0], { closeU: true });
}
/** The knot in which a trunk opens into branches: an egg of stone. */
export function knot(b, { n, radius, knot }, r = radius * 1.38, fine = 1) { const m = 6; b.grid((u, v) => { const a = u * TAU, p = v * PI, s = sin(p), R = r * (s ** .8) + radius * .5 * (1 - s); return [cos(a) * R, knot - cos(p) * r * 1.3, sin(a) * R]; }, m * (fine ? 6 : 3), fine ? 10 : 6, [0, knot, 0], { closeU: true }); }
/** The other kind of knot: a crown cut in flat scales, wider than the shaft. */
export function crown(b, { n, radius, knot }) { const N = n * 2, rows = [[.98, -.125], [1.2, -.06], [1.46, .02], [1.4, .075], [.86, .15]], pt = (i, j) => { const a = (i + (j % 2) / 2) / n * TAU, [r, y] = rows[j]; return [cos(a) * radius * r, knot + y * n, sin(a) * radius * r]; }; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const s = j % 2, c = [0, knot - .02 * n, 0]; b.tri(pt(i, j), pt(i + 1, j), pt(s ? i + 1 : i, j + 1), c); b.tri(pt(s ? i : i, j), pt(s ? i : i - 1, j + 1), pt(s ? i + 1 : i, j + 1), c); } b.lathe([[radius * .9, knot + .14 * n], [0, knot + .19 * n]], N); }
/** A leaning branch from a to b: an n-sided star that turns once on its way and grows thinner; its foot swells into the knot, its tip may open like a bud into the vault. */
export function branch(b, A, B, r0, r1, n = 6, { rows = 5, seg = n * 3, swell = .35, bloom = 0 } = {}) {
  const d = [0, 1, 2].map(k => B[k] - A[k]), L = hypot(...d), w = d.map(v => v / L), u = (() => { const v = [w[1], -w[0], 0], l = hypot(...v) || 1; return l > 1e-4 ? v.map(q => q / l) : [1, 0, 0]; })(), v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  b.grid((s, k) => { const t = bloom ? 1 - (1 - k) ** 1.7 : k, a = s * TAU, q = (r0 + (r1 - r0) * t) * (1 + swell * Math.exp(-t * L / .55) + bloom * Math.exp(-(1 - t) * L / .42)) * min(star(a + t * PI / n, n), star(a - t * PI / n, n)); return [0, 1, 2].map(k => A[k] + d[k] * t + (u[k] * cos(a) + v[k] * sin(a)) * q); }, seg, rows, (s, k) => { const t = bloom ? 1 - (1 - k) ** 1.7 : k; return [0, 1, 2].map(i => A[i] + d[i] * t); }, { closeU: true });
}
