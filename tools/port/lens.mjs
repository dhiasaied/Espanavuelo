/** Cameras for tools/port/draw.mjs: made up, or worked out from a photograph. All points are in metres of the boat: x to starboard, y up from the waterline, z aft. */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

/** Looks from one point at another. fov is the height of the view in degrees; `flat` gives a view without perspective that is that many metres high. */
export function lookAt(from, to, { fov = 40, flat = 0, roll = 0 } = {}) {
  const ahead = unit(sub(to, from)), side0 = unit(cross(ahead, Math.abs(ahead[1]) > .999 ? [0, 0, -1] : [0, 1, 0])), up0 = cross(side0, ahead), c = Math.cos(roll), s = Math.sin(roll);
  const side = side0.map((v, i) => v * c + up0[i] * s), up = up0.map((v, i) => v * c - side0[i] * s);
  return { eye: from, side, up, ahead, flat, focal: flat ? 1 / flat : .5 / Math.tan(fov * Math.PI / 360) };
}

/** Where a point falls in a picture w wide and h high, in dots from the top left, and how far away it is. */
export function project(lens, p, w, h) {
  const d = sub(p, lens.eye), depth = dot(d, lens.ahead), k = lens.focal * h / (lens.flat ? 1 : depth);
  return [w / 2 + dot(d, lens.side) * k, h / 2 - dot(d, lens.up) * k, depth];
}

/** The line of sight through a dot of the picture: where it starts and where it leads. */
export function ray(lens, px, py, w, h) {
  const a = (px - w / 2) / (lens.focal * h), b = (h / 2 - py) / (lens.focal * h);
  if (lens.flat) return { from: lens.eye.map((v, i) => v + lens.side[i] * a + lens.up[i] * b), to: lens.ahead };
  return { from: lens.eye, to: unit(lens.ahead.map((v, i) => v + lens.side[i] * a + lens.up[i] * b)) };
}

/**
 * Finds the camera of a photograph from points whose place on the boat is known.
 * @param {{at: number[], dot: number[]}[]} marks at least five: [x, y, z] in metres and [px, py] in dots, not all in one plane
 * @returns {{lens: object, error: number, each: number[]}} the camera, the mean miss in dots, and the miss of every mark
 */
export function solve(marks, w, h) {
  const span = Math.max(...marks.flatMap(a => marks.map(b => Math.hypot(...sub(a.at, b.at))))), middle = [0, 1, 2].map(i => marks.reduce((s, m) => s + m.at[i], 0) / marks.length);
  const lensOf = q => lookAt([middle[0] + Math.sin(q[0]) * Math.cos(q[1]) * Math.exp(q[2]), middle[1] + Math.sin(q[1]) * Math.exp(q[2]), middle[2] - Math.cos(q[0]) * Math.cos(q[1]) * Math.exp(q[2])], [middle[0] + q[4], middle[1] + q[5], middle[2] + q[6]], { fov: Math.exp(q[3]), roll: q[7] });
  const miss = q => { const lens = lensOf(q); return marks.flatMap(m => { const [x, y, d] = project(lens, m.at, w, h); return d > .1 ? [x - m.dot[0], y - m.dot[1]] : [1e4, 1e4]; }).concat([(q[3] - 3.2) * .6, q[7] * 40, q[4] * .02, q[5] * .02, q[6] * .02]); };
  const cost = r => r.reduce((s, v) => s + v * v, 0);
  let best = null;
  for (let turn = 0; turn < 24; turn++) for (const rise of [.03, .5, 1.2]) {
    let q = [turn / 24 * Math.PI * 2, rise, Math.log(span * 3), 3.2, 0, 0, 0, 0], r = miss(q), damp = 1;
    for (let step = 0; step < 90; step++) {
      const J = q.map((v, i) => { const e = 1e-5 * (1 + Math.abs(v)), p = [...q]; p[i] += e; const s = miss(p); return s.map((x, k) => (x - r[k]) / e); });
      const A = J.map((a, i) => J.map((b, j) => a.reduce((s, v, k) => s + v * b[k], 0) * (i === j ? 1 + damp : 1))), g = J.map(a => -a.reduce((s, v, k) => s + v * r[k], 0));
      const move = gauss(A, g), next = q.map((v, i) => v + Math.max(-1.2, Math.min(1.2, move[i]))), s = miss(next);
      if (cost(s) < cost(r)) { const gain = 1 - cost(s) / cost(r); q = next; r = s; damp = Math.max(1e-7, damp * .3); if (gain < 1e-9) break; } else if ((damp *= 5) > 1e9) break;
    }
    if (!best || cost(r) < best.cost) best = { cost: cost(r), q, r };
  }
  const each = marks.map((_, i) => Math.hypot(best.r[i * 2], best.r[i * 2 + 1]));
  return { lens: lensOf(best.q), each, error: each.reduce((a, b) => a + b, 0) / each.length };
}

function gauss(A, b) {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    [M[i], M[p]] = [M[p], M[i]];
    const pivot = M[i][i] || 1e-12;
    for (let k = i + 1; k < n; k++) { const f = M[k][i] / pivot; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
  }
  const x = Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) x[i] = (M[i][n] - M[i].slice(i + 1, n).reduce((s, v, k) => s + v * x[i + 1 + k], 0)) / (M[i][i] || 1e-12);
  return x;
}
