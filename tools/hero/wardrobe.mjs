import { clamp, lerp, sstep, gau, smin, smax, cut, ell, cap, rbox, spline } from './sdf.mjs'; import { LEFT as J } from '../../src/hero/rig.js'; import { skin } from './limbs.mjs';
import { T, tube, armT, legT, trunk, form, ab, slv, trs, lgs, Rarm, Rleg, crease, C, scatter, mid, spring, sole2, cutOf, BROAD } from './wear.mjs';
const who = BROAD ? { male: 1, age: 33, muscle: .6, weight: .5 } : { male: 0, age: 27, muscle: .55, weight: .45 }, once = f => { let v; return () => v ??= f(); };
const armR = once(() => skin(who, 'arm', tube, 29, 25)), legR = once(() => skin(who, 'leg', tube, 43.02, 43.0));
/** How far the skin of the arm stands from the bone: s cm down from the shoulder (elbow at 29), f round it, 0 on the inside. */
export const armSkin = (s, f) => armR()(s, f);
/** Below the ankle the limb goes on as it was, for there the foot begins, which is a shoe. */
const shin = (s, f) => legR()(Math.min(s, 77.5), f);
/** Skin of the arm down to the wrist, where the hand takes over, and of the leg down into the shoe. */
export const arm = (x, y, z) => { armT(x, y, z); const { s, f, r } = T; return smax((r - armR()(Math.min(s, 51.5), f)) * .85, Math.max(s - 56, 6 - s), .6); };
export const leg = (x, y, z) => { legT(x, y, z); const { s, f, r } = T; return smax((r - shin(s, f)) * .85, Math.max((SKIRT ? 12 : 24) - s, 6.5 - y), .6); };
export const SKIRT = globalThis.process?.env.PIECE === 'skirt';
const NZ = y => -2.35 + (y - 148) * .24;
const crew = (d, x, y, z, thick, high) => { const cz = NZ(y); d = smin(d, Math.max(Math.hypot(x, z - cz) - cutOf(5.95, 6.5), y - 147.5, 138 - y), 1.6); d = cut(d, Math.max(Math.hypot(x, z - cz) - cutOf(4.3, 4.85), 144 - y), .3); const rr = Math.hypot(x, z - cz) - cutOf(5.05, 5.6), yy = y - 148.1 + (z - cz) * .05; return smin(d, Math.hypot(Math.max(Math.abs(rr) - thick, 0), Math.max(Math.abs(yy) - high, 0)) - .3, .3); };
export const round = (X, y, z) => Math.atan2(X, z + 2.35) * 6;

export const JHEM = 90.2, JRIB = 95.6;
export function jumper(X, y, z, open) {
  const x = ab(X); let d = trunk(X, y, z); if (d > 9) { const q = sleeveJ(x, y, z, open); return smin(d, q, 3.4) * .8; }
  const g = Math.atan2(x, z) * 16.7; if (d < 4) { d += trs(y + 3, g) * sstep(144, 134, y) * (z > 0 && y > 104 ? .6 : 1); d += .5 * sstep(JRIB + .4, JRIB - 1.6, y) - .5 * gau(y - JRIB - 2.2, 1.9); }
  d = smin(d, sleeveJ(x, y, z, open), 3.6); d = crew(d, x, y, z, .28, 1.0);
  return (open ? d : smax(d, JHEM - y, .4)) * .9;
}
const sleeveJ = (x, y, z, open) => { armT(x, y, z); const { s, r, f } = T, rib = sstep(47.2, 48.6, s), R = lerp(Rarm(s) - .35 + .5 * gau(s - 44.5, 3.2), 4.05, rib); let d = r - R * (1 + .05 * Math.cos(2 * f)) + 1.15 * slv(s, 6 * f) * sstep(1, 6, s) * (1 - rib); return smax(d * .9, open ? -5 - s : Math.max(s - 54.4, -5 - s), .4); };
/** Distance to the nearest seam, for paint and relief. */
export const seamK = (X, y, z) => { const x = Math.abs(X); armT(x, y, z); const { s, f, r } = T, on = s > 1.4 && x > 14; return Math.min(on ? Math.min(Math.abs(s - 48.4), Math.abs(Math.abs(f) - .1) * r) : Math.min(Math.abs(y - JRIB), Math.abs(Math.abs(Math.atan2(X, z) * 16.7) - 25.5) + (y > 128 ? 9 : 0)), x > 10 && y > 126 ? Math.abs(s - 1.8) : 9, y > 145 ? Math.abs(y - 147.0) : 9); };

export const THEM = 88.6, TSLEEVE = 19.5;
const fold = crease([...scatter(9, 61, h => C(8 + h(1) * 9, (h(2) - .5) * 36, .9 + (h(3) - .5) * .9, 4 + h(4) * 4, .7 + h(5) * .4, .18 + h(6) * .22, (h(7) - .5) * .05))], 37.7);
export function tee(X, y, z, open) {
  const x = ab(X); let d = trunk(X, y, z); if (d > 9) return smin(d, sleeveT(x, y, z, open), 3) * .8;
  const g = Math.atan2(x, z) * 16.7; if (d < 4) d += (z > 0 ? .34 : .5) * trs(y + 5, g + 7) * sstep(142, 130, y) - .22 * gau(y - 95, 6) * Math.cos(g * .42) - .16 * gau(y - 110, 9) * Math.cos(g * .23 + 1);
  d = smin(d, sleeveT(x, y, z, open), 3); d = crew(d, x, y, z, .1, .85);
  return (open ? d : smax(d, THEM - y + .25 * Math.sin(g * .33), .3)) * .88;
}
const sleeveT = (x, y, z, open) => { armT(x, y, z); const { s, r, f } = T, own = lerp(Rarm(s) - 1.6, armR()(s, f), sstep(6, 12, s)), R = smax(own + .5 + .75 * sstep(4, TSLEEVE, s), Rarm(s) - 1.15 + .55 * sstep(5, 14, s), 1.2); let d = r - R + fold(s, 6 * f) * sstep(1, 5, s); return smax(d * .9, open ? -5 - s : Math.max(s - TSLEEVE, -5 - s), .28); };
export const seamT = (X, y, z) => { const x = Math.abs(X); armT(x, y, z); const s = T.s, on = s > 1.4 && x > 14; return Math.min(on ? Math.abs(s - TSLEEVE + 1.9) : Math.abs(y - THEM - 2.1), x > 10 && y > 126 ? Math.abs(s - 1.6) : 9, y > 145 ? Math.abs(y - 147.1) : 9); };

export const WHEM = 5.6;
const wid = crease([...scatter(8, 71, (h, i) => C(-1 + i * 2.2 + h(1), -7 + h(2) * 9, Math.PI / 2 - .35 - h(3) * .3, 6 + h(4) * 4, .5, .12 + h(6) * .1, .02)), ...scatter(10, 72, h => C(20 + h(1) * 60, (h(2) - .5) * 60, (h(3) - .5) * .5, 12 + h(4) * 10, 1.3 + h(5) * .8, .3 + h(6) * .35, 0))], 62);
const RW = spline([[-10, 10.4], [0, 10.2], [12, 9.9], [26, 9.2], [42, 8.5], [56, 9.9], [70, 11.5], [90, 12.8]]);
/** Seat and waist, the same under every top. */
const seat = (x, y, z) => { const a = lerp(cutOf(15, 15), cutOf(18, 17.2), sstep(70, 90, y)), b = lerp(9, 11.5, sstep(70, 90, y)), q = Math.hypot(x / a, (z + 1.2) / b), l = Math.hypot(x, z + 1.2); let h = l < .5 ? -10 : (1 - 1 / q) * l; h = smax(h * .93, 86 - y, 5); h = smin(h, ell(x, y, z, 7.9, 92.5, -5.6, 8.3, 8.8, 7.1), 4); return smax(h, y - 106, .6); };
const under = (d, x, y, z) => y > 84 ? smax(d, form(x, Math.max(y, 91), z) + 1.25 - .55 * Math.max(0, 91.5 - y), 1.2) : d;
const apart = (d, x, y) => smax(d, -x + (y < 84 ? .55 : -1), .5 + 1.5 * sstep(80, 88, y));
export function wide(X, y, z, open) {
  const x = ab(X); legT(x, y, z); const { s, r, f } = T, k = sstep(30, 80, s), g = f * 9; let d = (r - RW(s) * (1 + .05 * Math.cos(2 * f)) - .45 * k * Math.cos(f * 5 + 1)) * .92; d = smax(d, y - 100, 5); d += wid(s, g) - .16 * gau(f, .03) * sstep(8, 30, s); if (y > 74) d = smin(d, seat(x, y, z), 4.4);
  d = apart(d, x, y); if (!open) d = smax(d, WHEM - y, .3); return under(d, x, y, z) * .88;
}
export const slash = (X, y, z) => { if (y < 78 || y > 96 || z < -2) return 9; const x = Math.abs(X), u = (x - 14.6) * .93 + (y - 88) * .3; return Math.abs(y - 88) < 8 ? Math.abs(u) : 9; };
export const seamW = (X, y, z) => { legT(Math.abs(X), y, z); const { r, f } = T; return Math.min(Math.abs(f - 1.62) * r, Math.abs(f + 1.62) * r, slash(X, y, z), y < WHEM + 6 ? Math.abs(y - WHEM - 3.4) : 9); };

export const SHEM = SKIRT ? 65 : 61.5;
const sho = crease([...scatter(8, 81, (h, i) => C(-1 + i * 2.4 + h(1), -7 + h(2) * 9, Math.PI / 2 - .35 - h(3) * .3, 6 + h(4) * 4, .5, .16 + h(6) * .12, .02)), ...scatter(9, 82, h => C(12 + h(1) * 20, (h(2) - .5) * 40, (h(3) - .5) * .8, 7 + h(4) * 6, .8 + h(5) * .5, .12 + h(6) * .18, 0))], 41);
export function shorts(X, y, z) {
  const x = ab(X); legT(x, y, z); const { s, r, f } = T, own = legR()(s, f), R = smax(Rleg(Math.min(s, 30)) + .5 + .5 * sstep(10, 36, s), own + .8 + .5 * sstep(20, 34, s), 3); let d = (r - R) * .9; d = smax(d, y - 100, 5); d += sho(s, f * 6.5); if (y > 74) d = smin(d, seat(x, y, z), 4.4);
  if (SKIRT) d = smax(d + .55, skirt(x, y, z, true) + 1.65, .5);
  d = apart(d, x, y); d = smax(d, SHEM - y - .8 * Math.cos(f), .3); d = smax(d, own - .35 - r - Math.max(0, y - SHEM - 1) * 4, .18); return under(d, x, y, z) * .88;
}
export const seamS = (X, y, z) => { legT(Math.abs(X), y, z); const { r, f } = T; return Math.min(Math.abs(f - 1.62) * r, Math.abs(f + 1.62) * r, slash(X, y, z), y < SHEM + 7 ? Math.abs(y + .8 * Math.cos(f) - SHEM - 2.6) : 9); };

const ring = (x, y, z, w, d, cz, n = 2.35) => { const zz = z - cz, q = ((x / w) ** n + (Math.abs(zz) / d) ** n) ** (1 / n), l = Math.hypot(x, zz); return (l < .5 ? -Math.min(w, d) : (1 - 1 / q) * l) * .9; };
export const KHEM = 55.5;
export function skirt(X, y, z, open) {
  const x = ab(X), t = clamp((96 - y) / 40, 0, 1), g = Math.atan2(x, z), k = sstep(.05, .9, t);
  const back = 5.8 * sstep(.12, .8, t) * sstep(0, -9, z) * (1 - .45 * sstep(5, 19, x));
  let d = ring(x, y, z, lerp(cutOf(17.4, open ? 16.9 : 18.1), 24.5, t ** .9), lerp(12.4, 14.8, t ** .9) + back, lerp(-1.4, .45, t)) - k * (.85 * Math.cos(g * 7 + .6) + .4 * Math.cos(g * 13));
  d = smin(d, ell(x, y, z, 7.9, 92.5, -5.6, 8.3, 8.8, 7.1), 4);
  d = smax(d, y - 104, .6); if (!open) d = smax(d, KHEM - y, .3); return under(d, x, y, z) * .85;
}
export const seamR = (X, y, z) => Math.min(Math.abs(y - KHEM - 2.6), Math.abs(Math.abs(X) - .01) + (z < 0 && y > 74 ? 0 : 9));

export const RHEM = 65;
const RIP = (y) => clamp((101 - y) / 36, 0, 1);
export function raincoat(X, y, z, open) {
  const x = ab(X); let d = trunk(X, y, z) + 4 * sstep(100, 86, y); const t = RIP(y), g = Math.atan2(x, z); if (y < 116) { const slim = 4.2 * sstep(97, 112, y); let q = ring(x, y, z, lerp(20.4, 26.2, t) - slim, lerp(15.2, 19.8, t) - slim, lerp(-.8, .8, t), 2.5) - sstep(.05, .8, t) * (.6 * Math.cos(g * 5 + .9) + .25 * Math.cos(g * 11)); d = smin(d, smax(q, y - 114, 2), 2.5); }
  if (d > 9) return smin(d, sleeveR(x, y, z, open), 3.6) * .8; if (d < 4 && y > 96) d += .8 * trs(y - 2, g * 16.7) * sstep(142, 130, y) * sstep(96, 104, y);
  if (z > 0 && d < 4) d -= .2 * (1 - sstep(2.5, 2.75, Math.abs(X - 1.1))) * sstep(149, 146, y); { const e = flap(X, y, z); d -= .22 * sstep(.12, -.05, e); }
  d = smin(d, sleeveR(x, y, z, open), 3.6);
  const cz = NZ(y), rr = Math.hypot(x, z - cz); d = smax(d, y - 150.5, .8); d = smin(d, Math.hypot(Math.max(Math.abs(rr - cutOf(6.9, 7.4) - .05 * (y - 148)) - .22, 0), Math.max(Math.abs(y - 149.6) - 3.2, 0)) - .22, .6); d = cut(d, Math.max(rr - cutOf(6.4, 6.9), 145.5 - y), .3);
  return (open ? d : smax(d, RHEM - y, .3)) * .88;
}
const sleeveR = (x, y, z, open) => { armT(x, y, z); const { s, r, f } = T; let d = r - lerp(Rarm(s) + .55, 5.7, sstep(30, 50, s)) * (1 + .04 * Math.cos(2 * f)) + .9 * slv(s, 6 * f) * sstep(1, 6, s) * sstep(53, 47, s); return smax(d * .9, open ? -5 - s : Math.max(s - 53.4, -5 - s), .35); };
/** The flap of a pocket: distance from its edge, minus inside. */
export const flap = (X, y, z) => z < 0 || y > 100 || y < 80 ? 9 : Math.max(Math.abs(Math.abs(X) - 12.2) - 5.6, Math.abs(y - 90.5) - 2.6);
/** One of the studs down the front: distance from its middle. */
export const stud = (X, y) => Math.hypot(X - 1.1, ((y - 78) / 10.5 % 1 + 1.5) % 1 * 10.5 - 5.25);
export const seamO = (X, y, z) => { const x = Math.abs(X); armT(x, y, z); const { s, f, r } = T, on = s > 1.4 && x > 14 && r < 8; return Math.min(on ? Math.abs(s - 50.6) : Math.abs(y - RHEM - 2.6), x > 10 && y > 126 ? Math.abs(s - 1.8) : 9, !on && z > 0 ? Math.min(Math.abs(X + 1.35), Math.abs(X - 3.55)) : 9, Math.abs(flap(X, y, z)) + .02, z < 0 && !on ? Math.abs(y - 133) : 9); };

/** top: how high; thick: how far it stands from the skin. */
export const sockOf = (top, thick) => (x, y, z) => { legT(x, y, z); const { s, f, r } = T, a = f; return smax((r - shin(s, f) - thick - .05 * Math.cos(a * 40)) * .8, Math.max(y - top, 5 - y), .35); };
export const SOCKHIGH = 21.5, SOCKWOOL = 23.4, sockHigh = sockOf(SOCKHIGH, .22), sockWool = sockOf(SOCKWOOL, .34);
const foot = (x, yy, z, m, big) => { let u = ell(x, yy, z, m, 2.2, -2.6, 3.75 + big, 7.6, 5.0 + big); u = smin(u, cap(x, yy, z, m, 7.0, 1.0, m, 4.0, 11, 3.15 + big, 2.7 + big), 2.2); u = smin(u, ell(x, yy, z, m, 3.2, 3.2, 3.95 + big, 4.4 + big, 5.5), 1.5); u = smin(u, ell(x, yy, z, m, 2.4, 11.2, 4.75, 3.6 + big, 7.0), 2.0); return smin(u, ell(x, yy, z, m - .1, 2.4, 14.6, 4.2, 3.05 + big, 5.5), 1.2); };
/** The part round the ankle, so far from the skin. */
const shaft = (x, y, z, top, off) => { legT(x, y, z); return smax((T.r - shin(T.s, T.f) - off) * .85, Math.max(y - top, 6 - y), .4); };
/** Laces lying on the canvas: up is the distance from it, u across, t along the instep and up the ankle. */
const laces = (up, u, t) => { let d = up; for (let i = 0; i < 7; i++) { const lt = -5 + i * 1.65, h = i & 1 ? 1 : -1; if (Math.abs(t - lt) < 1.6) d = smin(d, Math.min(cap(u, up, t, -2.1, .02, lt - h * .4, 0, .24, lt, .2), cap(u, up, t, 0, .24, lt, 2.1, .02, lt + h * .4, .2)), .08); } return d; };
const along = (yy, z) => Math.max(0, z - 2.4) * 1.15 - Math.max(0, yy - 9.6);
/** Is this point of the high-top a lace? */
export const laced = (x, y, z) => { const m = mid(z), yy = y - spring(z); return z > 1.4 && laces(canvas(x, y, z), x - m, along(yy, z)) < canvas(x, y, z) - .04; };
export const HTOP = 15.6;
/** The upper without laces: closed below by the sole, open above, with a tongue between two edges. */
const canvas = (x, y, z) => {
  const m = mid(z), u = x - m, yy = y - spring(z), t = along(yy, z); let up = smin(foot(x, yy, z, m, 0), shaft(x, y, z, HTOP, .8), 2.4); up = smax(up, Math.max(sole2(x, z) + .1 + .05 * Math.max(0, yy - 3) - 3 * sstep(2.5, 10, yy), .6 - yy), 1.4);
  const gap = sstep(1.6, 1.35, Math.abs(u) + .04 * t) * sstep(6.6, 5.8, t) * sstep(.6, 1.6, z); up += .28 * gap; return smin(up, Math.max(shaft(x, y, z, HTOP + 1.1, .62), Math.abs(u) - 1.7, 1.2 - z), .15);
};
export function hightop(x, y, z) {
  const m = mid(z), u = x - m, yy = y - spring(z), th = 2.55; let so = smax(sole2(x, z) - .12, Math.max(yy - th, -yy), .4); so += .06 * gau(yy - .75, .1) + .05 * gau(yy - th + .55, .09);
  let up = canvas(x, y, z); if (z > 1.4) up = laces(up, u, along(yy, z));
  up -= .16 * sstep(13.2, 13.7, z - .05 * u * u) * sstep(6, 5, yy); return smin(so, up, .12) * .78;
}
export const BTOP = 18.4;
export function boot(x, y, z) {
  const m = mid(z), u = x - m, yy = y - spring(z) * .8, heel = sstep(1.2, .4, z), th = lerp(2.5, 3.5, heel); let so = smax(sole2(x, z) - .42, Math.max(yy - th, -yy + (heel > .5 ? 0 : 1.15 * sstep(6, 2.5, z) * sstep(.6, 1.6, z))), .3); so += .1 * gau(yy - th + .4, .1);
  let up = smin(foot(x, yy, z, m, .3), shaft(x, y, z, BTOP, .85), 2.8); up = smax(up, Math.max(sole2(x, z) - .1 + .04 * Math.max(0, yy - 3) - 4 * sstep(4.5, 9.5, yy), 1 - yy), 1.1); up += .12 * gau(yy - 8.6 - .3 * z, .5) * sstep(-3, 2, z) + .1 * gau(yy - 10.2 - .3 * z, .45) * sstep(-3, 2, z);
  up = smax(up, y - BTOP + .7 * gau(z + 1.2, 1.8), .35);
  up += .13 * sstep(.15, -.15, gusset(x, y, z)); up = smin(up, rbox(x - 10.1, y - BTOP - .1, z + 6.12, .85, 1.3, .16, .14), .1); return smin(so, up, .1) * .8;
}
/** The elastic at the sides of the ankle: distance from its edge, minus inside. */
export const gusset = (x, y, z) => y < 9 ? 9 : Math.max(Math.abs(z + 1.2) - 1.1 - .16 * (y - 9), 9.8 - y);

export function espadrille(x, y, z) {
  const m = mid(z), u = x - m, yy = y - spring(z), th = 2.3; let so = smax(sole2(x, z) - .1, Math.max(yy - th, -yy), .7); so -= .07 * Math.abs(Math.sin(yy * 4.1)) * sstep(.3, 0, Math.abs(so));
  let up = foot(x, yy, z, m, -.1); up = smax(up, Math.max(sole2(x, z) + .05 + .06 * Math.max(0, yy - 3), 1 - yy), .9); up = smax(up, yy - lerp(6.6, 4.4, sstep(-6, 1, z)) - 9 * sstep(6.5, 9.5, z), .35);
  let r = Math.max(shaft(x, y, z, 30, .16), Math.min(Math.abs(y - 11.2 - .22 * (z + 1)), Math.abs(y - 13.1 + .20 * (z + 1))) - .5); { const f = foot(x, yy, z, m, .12), q = Math.min(Math.abs(u - .42 * (z - 9)), Math.abs(u + .42 * (z - 9))); r = Math.min(r, Math.max(f, q - .45, Math.abs(z - 5.2) - 3.6, 5 - yy)); } return Math.min(smin(so, up, .12), r) * .72;
}
/** The bare foot in it, from the instep up into the leg. */
export const instep = (x, y, z) => { const yy = y - spring(z); return smax(smin(foot(x, yy, z, mid(z), -.28), shaft(x, y, z, 24, -.1), 2.6), Math.max(sole2(x, z) + .2 + .08 * Math.max(0, yy - 3) - 3 * sstep(2.5, 10, yy), 2 - yy), 1.4) * .8; };
const part = globalThis.process?.env.PART, all = { arm, leg, jumper, tee, raincoat, wide, shorts, skirt, hightop, boot, espadrille, instep }; export const clay = all[part] || tee;
export const views = [[0, 0, 80, 0, 80, 0], [40, 5, 80, 0, 80, 0], [90, 0, 80, 0, 80, 0], [180, 5, 80, 0, 80, 0]];
