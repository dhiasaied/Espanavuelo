import { over, lay, trim, grid } from './garments.mjs';
import { V, clip, normals, relax, clamp, smooth, lerp, fbm, topo } from './geo.mjs';
import { mix, mul, g } from './paint.mjs';

/** The fullest point of the chest on each side, and the width of the hips. */
function build(p) {
  if (p.swim) return p.swim;
  const v = p.v,
    y0 = p.waist + 0.06 * p.k,
    y1 = p.j('armL')[1] - 0.03,
    b = { L: [0, 0, 9], R: [0, 0, 9] },
    S = p.suit;
  let wide = 0;
  for (let i = 0; i < 13380; i++) {
    const x = v[i * 3],
      y = v[i * 3 + 1],
      z = v[i * 3 + 2],
      a = Math.abs(x),
      q = x < 0 ? 'L' : 'R';
    if (y > y0 && y < y1 && a > 0.045 && a < 0.15 && z < b[q][2]) b[q] = [x, y, z];
  }
  for (let i = 0; i < S.P.length / 3; i++)
    if (Math.abs(S.P[i * 3 + 1] - p.hip) < 0.02 && over(p, S, i).a < 0.3) wide = Math.max(wide, Math.abs(S.P[i * 3]));
  return (p.swim = { bust: [(Math.abs(b.L[0]) + Math.abs(b.R[0])) / 2, (b.L[1] + b.R[1]) / 2], wide: wide || 0.17 });
}
/** Brings a point to `gap` metres from everything worn so far, from either side. */
function settle(p, q, gap) {
  const f = p.field,
    h = 0.004;
  q = [...q];
  for (let i = 0; i < 40; i++) {
    const v = f.at(...q) - gap;
    if (Math.abs(v) < 0.0003) break;
    const g = V.norm([
      f.at(q[0] + h, q[1], q[2]) - f.at(q[0] - h, q[1], q[2]),
      f.at(q[0], q[1] + h, q[2]) - f.at(q[0], q[1] - h, q[2]),
      f.at(q[0], q[1], q[2] + h) - f.at(q[0], q[1], q[2] - h),
    ]);
    q = V.add(q, g, -clamp(v, -0.01, 0.01));
  }
  return q;
}
/** The skin seen from in front ('f'), behind ('b') or from the side ('s', with its depth) at a height. */
function meet(p, [x, y, from, z0]) {
  const zc = p.j('chest')[2];
  if (from === 's')
    for (let k = 0.03; k < 0.3; k += 0.002) {
      const q = [Math.sign(x) * k, y, z0 ?? zc];
      if (p.field.at(...q) > 0.001) return q;
    }
  for (let k = 0.34; k > -0.1; k -= 0.003) {
    const q = [x, y, zc + (from === 'f' ? -k : k)];
    if (p.field.at(...q) < 0.003) return q;
  }
  return [x, y, zc];
}
/** A flat strap along places on the body, `wide` metres across. */
function strap(p, places, wide, look) {
  const path = places.map((q) => meet(p, q)),
    P = [];
  for (let i = 1; i < path.length; i++) for (let k = 0; k < 9; k++) P.push(V.mix(path[i - 1], path[i], k / 9));
  P.push(path.at(-1));
  let L = P.map((q) => settle(p, q, 0.002));
  for (let r = 0; r < 14; r++) L = L.map((q, i) => (i && i < L.length - 1 ? settle(p, V.mix(q, V.mix(L[i - 1], L[i + 1], 0.5), 0.7), 0.002) : q));
  const f = p.field,
    h = 0.005,
    out = (q) =>
      V.norm([
        f.at(q[0] + h, q[1], q[2]) - f.at(q[0] - h, q[1], q[2]),
        f.at(q[0], q[1] + h, q[2]) - f.at(q[0], q[1] - h, q[2]),
        f.at(q[0], q[1], q[2] + h) - f.at(q[0], q[1], q[2] - h),
      ]);
  const rows = L.map((q, i) => {
      const t = V.norm(V.sub(L[Math.min(L.length - 1, i + 1)], L[Math.max(0, i - 1)])),
        n = out(q),
        s = V.norm(V.cross(t, n));
      return [-1, -0.6, 0, 0.6, 1].map((u) => V.add(V.add(q, s, (u * wide) / 2), n, Math.abs(u) === 1 ? -0.0014 : 0.0008));
    }),
    m = grid(p, rows, { slot: 'top', kind: 'strap', like: p.suit });
  m.painter = swimcloth(look);
  return m;
}

/** Cuts, smooths and hems one piece. inside(x, y, z, arm) > 0 where there is cloth, in metres to its edge. */
function sew(p, inside, { slot, thick = 0.0022, hemY, look }) {
  let m = clip(p.suit, (i, x, y, z) => {
    const q = over(p, p.suit, i);
    return q.a > 0.3 ? 1 : -inside(x, y, z);
  });
  for (let k = 0; k < 2; k++) relax(m, 0.25, (i) => (p.field.at(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]) > 0.02 ? 1 : 0));
  const N = normals(m),
    { border } = topo(m);
  for (let i = 0; i < N.length / 3; i++) {
    let d = p.field.at(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]);
    const k = Math.max(0, thick - d) + (border[i] ? -0.0008 : 0);
    for (let a = 0; a < 3; a++) m.P[i * 3 + a] += N[i * 3 + a] * k;
  }
  trim(m, 7, 2);
  m.slot = slot;
  m.kind = 'top';
  Object.assign(m, { hemY: hemY ?? -9, buttons: [], open: 0, o: {}, painter: swimcloth(look) });
  return lay(p, m, 0.001);
}
/** Stretch cloth: a fine rib, small pulls, and what look(b) says: { stripe, dots, dark }. */
const swimcloth = (look) => (p, q) => {
  const [x, y, z] = q.b,
    w = fbm(x * 22 + p.seed, y * 40, z * 22, 2) - 0.5,
    rib = Math.sin(q.u * 5200) * 0.5 + 0.5;
  let c = g(clamp(0.95 + w * 0.06 + rib * 0.02));
  const l = look?.(x, y, z, p) ?? 0;
  if (l) c = mix(c, Array.isArray(l) ? l : mul(c, 1 - l), 1);
  const e = smooth(0.006, 0.0, q.edge ?? 1);
  return { c: mul(c, 1 - e * 0.1), h: w * 0.0016 + rib * 0.00006 };
};

/** What the bottoms of a bikini or a pair of briefs cover: high at the hips in front, fuller behind. */
function bottoms(p, { rise = 0.045, leg = 0.5, full = 0.55 } = {}) {
  const { wide } = build(p),
    top = p.hip + rise * p.k,
    c = p.crotch,
    zc = p.j('pelvis')[2];
  return (x, y, z) => {
    const a = Math.abs(x),
      back = smooth(zc - 0.03, zc + 0.05, z),
      k = lerp(leg, full * 0.55, back),
      low = c - 0.012 + Math.max(0, a - lerp(0.026, 0.05, back)) * ((p.hip + rise * p.k * 0.6 - c) / (wide - 0.03)) * lerp(1.35, 0.85, k),
      belt = top + 0.012 * smooth(0.05, wide, a) * (1 - back) + 0.01 * back;
    return Math.min(y - low, belt - y);
  };
}
export const bikiniBottom = (p, o = {}) => sew(p, bottoms(p, o), { slot: 'bottom', look: o.look });
export const briefs = (p, o = {}) =>
  sew(p, bottoms(p, { rise: 0.075, leg: 0.1, full: 1.3, ...o }), {
    slot: 'bottom',
    thick: 0.003,
    look: o.look ?? ((x, y, z, q) => (Math.abs(Math.abs(x) - 0.105) < 0.006 && y > q.hip - 0.05 ? 0.5 : 0)),
  });
/** kind: 'triangle' (tied at the neck) or 'band' (a straight band with two straps). */
export function bikiniTop(p, { kind = 'triangle', look } = {}) {
  const {
      bust: [bx, by],
    } = build(p),
    k = p.k,
    zc = p.j('chest')[2],
    neck = p.neck[1],
    sy = p.j('armL')[1],
    base = by - 0.066 * k,
    tall = 0.15 * k;
  const cups =
    kind === 'triangle'
      ? (x, y, z) => {
          const a = Math.abs(x);
          if (z > zc) return -1;
          const t = clamp((y - base) / tall),
            half = lerp(0.086, 0.01, t ** 1.1) * k,
            mid = lerp(bx + 0.004, bx - 0.012, t);
          return Math.min(half - Math.abs(a - mid), y - base, base + tall - y);
        }
      : (x, y, z) => {
          const a = Math.abs(x),
            back = smooth(zc - 0.02, zc + 0.04, z),
            high = lerp(0.112 * k - 0.024 * smooth(0.055, 0, a), 0.042, back);
          return Math.min(y - base, base + high - y);
        };
  const m = sew(p, cups, { slot: 'top', look }),
    S = [];
  for (const s of [-1, 1]) {
    S.push(
      kind === 'triangle'
        ? strap(
            p,
            [
              [s * (bx - 0.012), base + tall - 0.008, 'f'],
              [s * 0.068, sy + 0.005, 'f'],
              [s * 0.066, neck + 0.012, 's', zc - 0.03],
              [s * 0.05, neck + 0.03, 'b'],
              [0, neck + 0.02, 'b'],
            ],
            0.008,
            look
          )
        : strap(
            p,
            [
              [s * bx * 0.98, base + 0.1 * k, 'f'],
              [s * 0.09, sy - 0.01, 'f'],
              [s * 0.094, sy + 0.05, 'f'],
              [s * 0.09, sy + 0.01, 'b'],
              [s * 0.075, base + 0.03, 'b'],
            ],
            0.014,
            look
          )
    );
    if (kind === 'triangle')
      S.push(
        strap(
          p,
          [
            [s * (bx + 0.074 * k), base + 0.006, 'f'],
            [s * 0.16, base + 0.01, 's', zc - 0.02],
            [s * 0.1, base + 0.012, 'b'],
            [0, base + 0.01, 'b'],
          ],
          0.009,
          look
        )
      );
  }
  if (kind === 'triangle')
    S.push(
      strap(
        p,
        [
          [-(bx - 0.07 * k), base + 0.004, 'f'],
          [0, base + 0.003, 'f'],
          [bx - 0.07 * k, base + 0.004, 'f'],
        ],
        0.008,
        look
      )
    );
  return [m, ...S];
}
/** A swimsuit in one piece: scooped neck, straps over the shoulders, an open back. */
export function swimsuit(p, { scoop = 0.075, back = 0.2, leg = 0.35, full = 0.8, look } = {}) {
  const {
      bust: [, by],
    } = build(p),
    k = p.k,
    low = bottoms(p, { rise: 0.09, leg, full });
  const zc = p.j('chest')[2],
    sy = p.j('armL')[1],
    ax = Math.abs(p.j('armL')[0]);
  return sew(
    p,
    (x, y, z) => {
      if (y < p.hip) return low(x, y, z);
      const a = Math.abs(x),
        behind = smooth(zc - 0.02, zc + 0.045, z);
      const neck = lerp(by + scoop * k, sy - back * k, behind);
      const outer = lerp(ax + 0.03, 0.112 * k, smooth(by + 0.02, sy, y)) - a;
      const inner = Math.max(neck - y + 0.045 * smooth(0, 0.068, a), a - 0.065 * k);
      return Math.min(outer, inner, sy + 0.09 - y);
    },
    { slot: 'top', thick: 0.004, look }
  );
}
