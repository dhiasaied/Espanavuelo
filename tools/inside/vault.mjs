// The vaults: hyperboloids round every lamp, and hyperboloids that rise like palm leaves from the columns. Where the two meet there is an edge.
import { BAY, HEIGHT } from './plan.mjs';
const { PI, sqrt, hypot, atan2, cos, sin, max, min, abs } = Math, TAU = PI * 2, half = BAY / 2;
/** Measures of a vault: a, c of the opening; b, e of the palm; deep: from the opening down to the palm's foot; fold, leaf: depth of the pleats round the opening and of the palm; points, drop: teeth of the star round the opening and how far it hangs below the rest. */
export const VAULT = {
  aisle: { H: HEIGHT.aisle, a: .8, c: .5, b: .62, e: 1.12, deep: 7, fold: .22, points: 16, drop: .36 }, nave: { H: HEIGHT.nave, a: .95, c: .62, b: .62, e: 1.42, deep: 9, fold: .2, points: 20, drop: .5 }, near: { H: HEIGHT.nave, a: .95, c: .7, b: .62, e: 1.42, deep: 9, fold: .3, points: 12, drop: .5 },
  ambulatory: { H: HEIGHT.ambulatory, a: .8, c: .5, b: .5, e: .75, deep: 5.5, fold: .1, leaf: 0, points: 16, drop: .24 }, crossing: { H: HEIGHT.crossing, a: 2.2, c: 1.5, b: .95, e: 1.75, deep: 12, fold: .5, points: 24, drop: .7 },
};
const pleat = (a, n) => abs(((a / TAU * n) % 1 + 1) % 1 * 2 - 1);
const funnel = (V, r, a, end = 0) => V.H - V.c * sqrt(max(0, (r / V.a) ** 2 - 1)) - V.fold * pleat(a, V.points) * min(1, max(0, (r - V.a) / (V.a * 1.6))) * (end ? max(0, 1 - (r / end) ** 4) : 1);
const palm = (V, d, a) => V.H - V.deep + V.e * sqrt(max(0, (d / V.b) ** 2 - 1)) + (V.leaf || 0) * pleat(a, 16) * min(1, max(0, (d - V.b) / 1.6));
const corners = (feet, h) => [[h, h], [-h, h], [-h, -h], [h, -h]].filter((_, i) => feet[i]);
/** Height of the stone at x, z from the middle of a lamp whose palms rise from the posts; end: how far its field reaches that way. */
const field = (V, x, z, posts, end) => { let y = funnel(V, hypot(x, z), atan2(z, x), end), leaf = false; for (const [X, Z] of posts) { const p = palm(V, hypot(X - x, Z - z), atan2(z - Z, x - X)); if (p < y) { y = p; leaf = true; } } return { y, leaf }; };
/** The same in a square cell. feet: which of its corners (+x+z, -x+z, -x-z, +x-z) stand on a column; h: half its width. */
export const stone = (V, x, z, feet, h = half) => field(V, x, z, corners(feet, h));
/** The part of a rectangle that lies nearer to 0, 0 than to any of the others: the field of one lamp. */
export function region(others, x0, x1, z0, z1) { let P = [[x1, z0], [x1, z1], [x0, z1], [x0, z0]]; for (const [X, Z] of others) { const side = ([x, z]) => x * X + z * Z - (X * X + Z * Z) / 2, Q = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = side(p), b = side(q); if (a <= 0) Q.push(p); if (a * b < 0) { const t = a / (a - b); Q.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); P = Q; } return P; }
/** How far the edge of a field lies from its lamp in the direction c, s; 0 where it has none. */
const reach = (P, c, s) => { let best = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], ex = q[0] - p[0], ez = q[1] - p[1], D = c * ez - s * ex; if (abs(D) < 1e-9) return; const t = (p[0] * ez - p[1] * ex) / D, u = (p[0] * s - p[1] * c) / D; if (t > 1e-6 && u >= -1e-6 && u <= 1 + 1e-6) best = max(best, t); }); return best; };
/** Draws the field of one lamp: a star with teeth round the opening, hanging a little below the palms, and the palms to the rim. feet: corners of a square cell with columns, or with `poly` (outline of the field) the places of the posts. from, till: the angles it covers, in turns. bend(x, y, z) puts the cell into its place; ink(star) is called before each part. */
export function cell(b, V, feet, { h = half, poly = null, from = 0, till = 1, rays = 96, inner = 5, outer = 5, to = (x, y, z) => [x, y, z], collar = .5, ink = () => 0 } = {}) {
  const posts = poly ? feet : corners(feet, h), E = (c, s) => poly ? reach(poly, c, s) : h / max(abs(c), abs(s)), high = (x, z) => { const r = hypot(x, z); return field(V, x, z, posts, poly && r > 1e-6 ? E(x / r, z / r) : 0).y; }, e = 2e-3;
  const dir = Array.from({ length: rays + 1 }, (_, i) => { const a = (from + (till - from) * i / rays) * TAU, c = cos(a), s = sin(a), R = max(E(c, s), V.a * 1.05), leaf = m => field(V, c * m, s * m, posts, poly ? R : 0).leaf; let lo = V.a, hi = R; if (leaf(R * .9999)) { for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (leaf(m)) hi = m; else lo = m; } } else lo = R; return { c, s, R, k: min(R * .975, V.a + (lo - V.a) * (.66 + .5 * pleat(a, V.points))) }; });
  const low = (x, z) => { const r = hypot(x, z), t = ((atan2(z, x) / TAU - from) % 1 + 1) % 1, i = min(rays - 1e-6, (till - from < 1 && t > (till - from + 1) / 2 ? 0 : t / (till - from)) * rays), j = Math.floor(i), k = dir[j].k + (dir[j + 1].k - dir[j].k) * (i - j); return high(x, z) - V.drop * min(1, max(0, (r - V.a) / (k - V.a))) ** .7; };
  const norm = (at, x, z, mx, mz) => { const X = x + (mx - x) * .12, Z = z + (mz - z) * .12, g = (at(X + e, Z) - at(X - e, Z)) / (2 * e), k = (at(X, Z + e) - at(X, Z - e)) / (2 * e), l = hypot(g, 1, k); return [g / l, -1 / l, k / l]; };
  const tri = (at, p, q, r) => { const mx = (p[0] + q[0] + r[0]) / 3, mz = (p[1] + q[1] + r[1]) / 3, w = [p, q, r].map(v => to(v[0], at(...v), v[1])), m = to(mx, at(mx, mz) + 2, mz); b.tri(...w, m, ...[p, q, r].map(v => turn(to, v, norm(at, ...v, mx, mz)))); };
  const sheet = (at, n, rad) => { const P = (i, j) => { const d = dir[i], r = rad(d, j / n); return [d.c * r, d.s * r]; }; for (let i = 0; i < rays; i++) for (let j = 0; j < n; j++) { const p = P(i, j), q = P(i + 1, j), r = P(i + 1, j + 1), s = P(i, j + 1); if (dir[i + 1].k < dir[i].k) { tri(at, p, q, s); tri(at, q, r, s); } else { tri(at, p, q, r); tri(at, p, r, s); } } };
  ink(true); sheet(low, inner, (d, t) => V.a + (d.k - V.a) * t ** 1.3); ink(false); sheet(high, outer, (d, t) => d.k + (d.R - d.k) * t);
  for (let i = 0; i < rays; i++) { const p = dir[i], q = dir[i + 1], F = d => [d.c * d.k, d.s * d.k], A = F(p), B = F(q); b.quad(to(A[0], low(...A), A[1]), to(B[0], low(...B), B[1]), to(B[0], high(...B), B[1]), to(A[0], high(...A), A[1]), to(A[0] * .5, V.H, A[1] * .5)); const o = d => [d.c * V.a, d.s * V.a], C = o(p), D = o(q); b.quad(to(C[0], V.H, C[1]), to(D[0], V.H, D[1]), to(D[0], V.H + collar, D[1]), to(C[0], V.H + collar, C[1]), to(C[0] * 2, V.H + .5, C[1] * 2)); }
}
/** Bends a normal as `to` bends the cell. */
function turn(to, [x, z], n) { const e = .01, o = to(x, 0, z), u = to(x + e, 0, z), w = to(x, 0, z + e), ux = (u[0] - o[0]) / e, uz = (u[2] - o[2]) / e, wx = (w[0] - o[0]) / e, wz = (w[2] - o[2]) / e, d = ux * wz - uz * wx || 1; return [(n[0] * wz - n[2] * uz) / d, n[1], (n[2] * ux - n[0] * wx) / d]; }
/** The lower rim of a room's vault along one side of a cell, t from -h to h. feet: is there a column at its two ends. */
export const rim = (V, t, feet = [true, true], h = half) => stone(V, t, h, [feet[1], feet[0], false, false], h).y;
/** The high vault of nave and transept, bay by bay: a large lamp in the middle of the bay, a small one between the columns, a dark one on each side. Places from the lamp itself; a bay is 7.5 m long (x) and 15 m wide (z). */
export const SIDE_LAMP = 4.1;
export const NAVE = {
  large: { poly: region([[half, 0], [-half, 0], [0, SIDE_LAMP], [0, -SIDE_LAMP]], -half, half, -BAY, BAY), posts: [[half, BAY], [-half, BAY], [-half, -BAY], [half, -BAY]] },
  small: { poly: region([[half, 0], [-half, 0], ...[1, -1].flatMap(s => [1, -1].map(t => [s * half, t * SIDE_LAMP]))], -half, half, -BAY, BAY), posts: [[0, BAY], [0, -BAY]] },
  side: { poly: region([[0, -SIDE_LAMP], [half, -SIDE_LAMP], [-half, -SIDE_LAMP]], -half, half, -SIDE_LAMP, BAY - SIDE_LAMP), posts: [[half, BAY - SIDE_LAMP], [-half, BAY - SIDE_LAMP]] },
};
/** Height of the high vault over the line between two columns, z from its middle. */
export const seam = z => { const V = VAULT.nave, at = (x, Z) => funnel(V, hypot(x, z - Z), 0, 1e-6); return min(max(at(0, 0), at(half, SIDE_LAMP), at(half, -SIDE_LAMP)), palm(V, BAY - abs(z), 0)); };
