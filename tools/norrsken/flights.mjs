/** What every stair of the house is made of: flights, landings and the rails beside them. */

const along = (a, b) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    r = [-u[1], u[0]];
  return { l, at: (s, t = 0) => [a[0] + u[0] * s + r[0] * t, a[1] + u[1] * s + r[1] * t] };
};

/** A flight of n steps from a up to b, the middles of its two ends, w wide. under: how thick it is, measured down from its edges; cheeks: the sides one sees, l and r of whoever climbs it. id: the storey whoever stands on it belongs to. */
export function flight(L, { a, b, w, y0, y1, n, under = 0.3, cheeks = 'lr', tread = '#565a5a', riser = '#3b3f40', edge = '#c9ccc9', white = '#f0eee8', finish = 'slate', sound = 'stone', id }) {
  const S = L.solid,
    { l, at } = along(a, b),
    k = w / 2,
    go = l / n,
    up = (y1 - y0) / n,
    P = (s, t, y) => {
      const [x, z] = at(s, t);
      return [x, y, z];
    },
    low = s => y0 + ((y1 - y0) * s) / l + up - under;
  for (let i = 0; i < n; i++) {
    const s = i * go,
      e = s + go,
      y = y0 + (i + 1) * up;
    S.quad(P(s + 0.035, -k, y), P(s + 0.035, k, y), P(e, k, y), P(e, -k, y), finish, { color: tread, lit: true });
    S.quad(P(s, -k, y), P(s, k, y), P(s + 0.035, k, y), P(s + 0.035, -k, y), 'white', { color: edge, lit: false });
    S.quad(P(s, -k, y - up), P(s, k, y - up), P(s, k, y - 0.03), P(s, -k, y - 0.03), 'white', { color: riser, lit: true });
    S.quad(P(s, -k, y - 0.03), P(s, k, y - 0.03), P(s, k, y), P(s, -k, y), 'white', { color: edge, lit: false });
    if (cheeks.includes('r')) S.quad(P(s, k, low(s)), P(e, k, low(e)), P(e, k, y), P(s, k, y), 'white', { color: white, lit: false });
    if (cheeks.includes('l')) S.quad(P(e, -k, low(e)), P(s, -k, low(s)), P(s, -k, y), P(e, -k, y), 'white', { color: white, lit: false });
  }
  S.quad(P(0, k, low(0)), P(0, -k, low(0)), P(l, -k, low(l)), P(l, k, low(l)), 'white', { color: white });
  L.steps(a, b, w, y0, y1, sound, { steps: n, id });
}

/** A landing: its floor at y, thick from there down. edges: the sides one sees, as n (beach), e, s (city), w. */
export function landing(L, { x0, z0, x1, z1 }, y, { thick = 0.3, edges = '', finish = 'slate', color, white = '#f0eee8', id, walk = true, below = true, sound = 'stone' } = {}) {
  const S = L.solid,
    ring = [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ];
  S.slab(ring, y, finish, { color });
  if (below) S.slab(ring, y - thick, 'white', { up: false, color: white });
  for (const [side, a, b] of [
    ['n', [x1, z0], [x0, z0]],
    ['e', [x1, z1], [x1, z0]],
    ['s', [x0, z1], [x1, z1]],
    ['w', [x0, z0], [x0, z1]],
  ])
    if (edges.includes(side)) S.wall(a, b, y - thick, y, 'white', { color: white, lit: true });
  if (walk) L.floors.push({ kind: 'flat', x0, z0, x1, z1, y, sound, top: 3, id });
}

/** A rail of white steel from p to q, two feet of it [x, y, z]: posts, a tube to hold and a grid of flat bars that follows the slope. ends: which of the two posts stand. */
export function guard(L, p, q, { high = 1.02, ends = 'ab', color = '#eceae4', bars = '#8f9594', from = Infinity } = {}) {
  const S = L.solid,
    l = Math.hypot(q[0] - p[0], q[2] - p[2]),
    at = (t, h) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + h, p[2] + (q[2] - p[2]) * t];
  for (const [e, t] of [
    ['a', 0],
    ['b', 1],
  ])
    if (ends.includes(e)) {
      const [x, y, z] = at(t, 0);
      S.box(x - 0.035, y - 0.1, z - 0.035, x + 0.035, y + high - 0.08, z + 0.035, 'gloss', { color, lit: false });
    }
  S.rod(at(0, high), at(1, high), 0.024, 'gloss', { color, sides: 8, caps: true });
  if (l > 0.3) for (let i = 0; i < 5; i++) S.rod(at(0, 0.14 + i * 0.165), at(1, 0.14 + i * 0.165), 0.011, 'steel', { color: bars, sides: 4 });
  for (let i = 1, n = Math.round(l / 0.13); i < n; i++) S.rod(at(i / n, 0.1), at(i / n, 0.84), 0.0035, 'steel', { color: bars, sides: 3 });
  const n = Math.max(1, Math.round(Math.abs(q[1] - p[1]) / 0.5));
  for (let i = 0; i < n; i++) {
    const a = at(i / n, 0),
      b = at((i + 1) / n, 0);
    L.fence([a[0], a[2]], [b[0], b[2]], Math.min(from, a[1] - 0.3, b[1] - 0.3), Math.max(a[1], b[1]) + high + 0.1);
  }
}

/** A white tube on brackets along a wall; out: which way the wall faces. */
export function handrail(L, p, q, out, { high = 0.95, color = '#eceae4' } = {}) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
    n = Math.max(1, Math.round(l / 1.3)),
    at = (t, k) => [p[0] + (q[0] - p[0]) * t + out[0] * k, p[1] + (q[1] - p[1]) * t + high, p[2] + (q[2] - p[2]) * t + out[1] * k];
  L.solid.rod(at(0, 0.07), at(1, 0.07), 0.021, 'gloss', { color, sides: 8, caps: true });
  for (let i = 0; i < n; i++) L.solid.rod(at((i + 0.5) / n, 0), at((i + 0.5) / n, 0.07), 0.008, 'gloss', { color, sides: 4 });
}
