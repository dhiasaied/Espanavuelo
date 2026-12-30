import { V3 } from '../../src/hero/rig.js';
export const WR = [32.85, 114.65, -4.75], EL = [37.4, 122.0, 18.6], SH = [20.5, 145, 42], PIV = [0, 31, -55], AX = [0, Math.cos(.25), Math.sin(.25)];
/** Turns a point with the bars, by an angle. */
export const turn = (p, a) => { const v = V3.sub(p, PIV), c = Math.cos(a), s = Math.sin(a), k = V3.cross(AX, v), d = V3.dot(AX, v) * (1 - c); return [0, 1, 2].map(i => PIV[i] + v[i] * c + k[i] * s + AX[i] * d); };
export const STEER = .32;
/** The line of the arm from the wrist over the elbow, rounded there, to the shoulder. */
export const path3 = (W, E, S) => { const P = []; for (let i = 0; i <= 200; i++) { const t = i / 200, c = .47, b = .16; let q; const L = (A, B, u) => A.map((v, k) => v + (B[k] - v) * u); if (t < c - b) q = L(W, E, t / c); else if (t > c + b) q = L(E, S, (t - c) / (1 - c)); else { const u = (t - c + b) / (2 * b), A = L(W, E, (c - b) / c), B = L(E, S, b / (1 - c)); q = L(L(A, E, u), L(E, B, u), u); } P.push(q); } const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(...V3.sub(P[i], P[i - 1]))); return { P, D, len: D.at(-1), at(s) { let i = 1; while (i < P.length - 1 && D[i] < s) i++; const u = (s - D[i - 1]) / (D[i] - D[i - 1]); return P[i - 1].map((v, k) => v + (P[i][k] - v) * u); } }; };
/** The cross section at s centimetres: middle, along, outwards, up. */
export const frame = (C, s) => { const e = .2, T = V3.norm(V3.sub(C.at(Math.min(C.len, s + e)), C.at(Math.max(0, s - e)))), X = V3.norm(V3.add([1, 0, 0], T, -T[0])), Y = V3.cross(T, X); return { p: C.at(s), T, X, Y }; };
export const W2 = turn(WR, -STEER); export const E2 = (() => { const mid = W2.map((v, k) => v + (SH[k] - v) * .46), d = V3.norm(V3.sub(EL, WR.map((v, k) => v + (SH[k] - v) * .46))), h = Math.hypot(...V3.sub(W2, SH)); const l = 26, a = Math.sqrt(Math.max(9, l * l - h * h / 4 * .92)); return mid.map((v, k) => v + d[k] * a * .8); })();
