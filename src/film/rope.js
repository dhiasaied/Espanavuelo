// The rope behind the bike and all that hangs on it, worked out once from the way of its knot: thousands of small, equal steps, no chance in it, so every run and every sliver of time shows the same rope.
const STEP = 1 / 1920, KEEP = 8, SEG = .075, G = 9.81, LOW = .012, SPIN = 3.2, GRIP = .4; // seconds a step, steps between two kept pictures, metres between two points of the rope, half its thickness, how soon a turning thing calms down, metres a second below which the ground holds a thing
const mul = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const unit = q => { const l = Math.hypot(...q); return q.map(v => v / l); };

/** hitch(t): the knot on the carrier, [x, y, z] in true heights; ground(x, z): height of the ground; wind(t, i): how the air moves at thing i, metres a second.
 *  things: [{ m: kilos, r: radius that others keep away from, mid: its middle, points: [[x, y, z], ...] of its own (x: towards the bike), in: [indices the rope comes to], out: index it leaves from, gap: metres of rope before it }, ...]
 *  lay: [{ p: [x, z], yaw }, ...]: where each stands at the start. keep(t): balls [x, y, z, r] nothing may enter. from, to: seconds; calm: seconds it settles before `from` with a still knot; float: how much of the weight the air carries at full speed */
export class Rope {
  constructor({ hitch, ground, wind = () => [0, 0, 0], things, lay, stream, keep = () => [], from, to, calm = 1.5, float = .78 }) {
    this.start = from - calm; this.things = things; const P = this.P = [], M = this.M = [], add = (p, m) => { P.push(...p); M.push(m); return M.length - 1; }, start = from - calm, h0 = hitch(lay ? from : start); add(h0, 0);
    this.B = things.map((o, i) => { // each thing: some points that keep their shape
      const c = [0, 0, 0]; for (const p of o.points) for (let k = 0; k < 3; k++) c[k] += p[k] / o.points.length; const L = lay?.[i], yaw = L ? L.yaw : stream.yaw, s = Math.sin(yaw), a = Math.cos(yaw), low = Math.min(...o.points.map(p => p[1])), q = unit([0, Math.sin(Math.PI / 4 - yaw / 2), 0, Math.cos(Math.PI / 4 - yaw / 2)]);
      const at = L ? [L.p[0], ground(L.p[0], L.p[1]) - low + .004, L.p[1]] : [h0[0] - s * stream.s[i], h0[1] - stream.drop, h0[2] + a * stream.s[i]]; return { o, c, q, rest: o.points.map(p => p.map((v, k) => v - c[k])), id: o.points.map(p => { const w = mul(q, p); return add([at[0] + w[0], at[1] + w[1], at[2] + w[2]], o.m / o.points.length); }) };
    });
    const pt = i => P.slice(i * 3, i * 3 + 3), mid = L => [0, 1, 2].map(k => L.reduce((a, i) => a + P[i * 3 + k], 0) / L.length);
    this.C = things.map((o, i) => { // the pieces of rope between them
      const a = i ? this.B[i - 1].id[things[i - 1].out] : 0, ends = o.in.map(j => this.B[i].id[j]), yoke = ends.length > 1 ? o.yoke : 0, n = Math.round((o.gap - yoke) / SEG), A = pt(a), Z = mid(ends), d = Math.hypot(Z[0] - A[0], Z[2] - A[2]) || 1, len = (o.gap - yoke) / n, loose = Math.sqrt(Math.max(0, o.gap ** 2 - d * d)) * .42, id = [a];
      for (let k = 1; k < n + (yoke ? 1 : 0); k++) { const u = k / n * (1 - yoke / o.gap), w = Math.sin(u * Math.PI * 2) * loose, x = A[0] + (Z[0] - A[0]) * u - (Z[2] - A[2]) / d * w, z = A[2] + (Z[2] - A[2]) * u + (Z[0] - A[0]) / d * w; id.push(add([x, lay ? Math.max(ground(x, z) + LOW, (A[1] + (Z[1] - A[1]) * u) * (1 - Math.min(1, loose * 3)) + ground(x, z) * Math.min(1, loose * 3)) : A[1] + (Z[1] - A[1]) * u, z], .03)); }
      if (!yoke) id.push(ends[0]); return { a, id, len, ends, yoke, gap: o.gap };
    });
    this.X = Float64Array.from(P); this.O = this.X.slice(); this.n = M.length; this.frames = []; this.run({ float, hitch, ground, wind, keep, start, to, from, still: calm > 0 && !!lay });
    delete this.P; delete this.O; delete this.X;
  }
  run({ float, hitch, ground, wind, keep, start, to, from, still }) {
    const { X, O, B, C, n } = this, W = Float64Array.from(this.M.map(m => m ? 1 / m : 0)), F = new Float64Array(n).fill(-1), thing = new Int16Array(n).fill(-1), knot = new Uint8Array(n); B.forEach((b, i) => { for (const j of b.id) thing[j] = i; for (const j of [...b.o.in, b.o.out]) knot[b.id[j]] = 1; }); C.forEach((c, i) => c.id.forEach(j => { if (thing[j] < 0) thing[j] = -2 - i; }));
    const pull = (a, b, len) => { const x = X[b * 3] - X[a * 3], y = X[b * 3 + 1] - X[a * 3 + 1], z = X[b * 3 + 2] - X[a * 3 + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-9, w = W[a] + W[b]; if (!w || l <= len) return; const k = (l - len) / l / w; for (const [i, s] of [[a, W[a]], [b, -W[b]]]) { X[i * 3] += x * k * s; X[i * 3 + 1] += y * k * s; X[i * 3 + 2] += z * k * s; } };
    const steps = Math.round((to - start) / STEP), count = B.map(b => b.id.length), fly = B.map(() => 0), H = new Float64Array(n), air = B.map(() => [0, 0, 0]);
    for (let s = 0; s <= steps; s++) {
      const t = start + s * STEP, now = still ? Math.max(from, t) : t; if (s % KEEP === 0) this.frames.push(this.picture()); if (s === steps) break;
      if (s % 16 === 0) { for (let i = 0; i < n; i++) H[i] = ground(X[i * 3], X[i * 3 + 2]); B.forEach((b, i) => { const w = wind(now, i), j = b.id[b.o.out]; air[i] = w; const v = Math.hypot(...[0, 1, 2].map(k => (X[j * 3 + k] - O[j * 3 + k]) / STEP - w[k])); fly[i] += (Math.min(1, Math.max(0, (v - 1.5) / 5)) - fly[i]) * .06; }); this.balls = keep(now); } // the air carries what flies
      const h = hitch(still && t < from ? from : t + STEP), rest = still && t < start + .8 ? .97 : 1;
      for (const b of B) { const m = b.id.length, e = Math.exp(-SPIN * STEP), v = [0, 0, 0]; for (const i of b.id) for (let k = 0; k < 3; k++) v[k] += (X[i * 3 + k] - O[i * 3 + k]) / m; for (const i of b.id) for (let k = 0; k < 3; k++) O[i * 3 + k] = X[i * 3 + k] - v[k] - (X[i * 3 + k] - O[i * 3 + k] - v[k]) * e; } // the air slows what turns
      for (let i = 1; i < n; i++) { const a = i * 3, b = thing[i], j = b >= 0 ? b : -2 - b, w = air[j], c = b < 0 ? 1.1 : knot[i] ? 1.5 : .12, up = b < 0 ? fly[j] * float * G : knot[i] ? fly[j] * float * G * count[j] / (B[j].o.in.length + 1) : 0, d = Math.exp(-c * STEP); for (let k = 0; k < 3; k++) { const v = (X[a + k] - O[a + k]) / STEP * rest, u = w[k] + (v - w[k]) * d + (k === 1 ? (up - G) * STEP : 0); O[a + k] = X[a + k]; X[a + k] += u * STEP; } }
      for (let k = 0; k < 3; k++) { O[k] = X[k]; X[k] = h[k]; }
      for (let e = 0; e < 3; e++) {
        for (const c of C) { for (let i = 1; i < c.id.length; i++) pull(c.id[i - 1], c.id[i], c.len); if (c.yoke) for (const q of c.ends) pull(c.id.at(-1), q, c.yoke); for (const q of c.ends) pull(c.a, q, c.gap); }
        for (const b of B) this.shape(b);
      }
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) this.apart(B[i], B[j]); for (const b of B) for (const q of this.balls) this.out(b, q); for (let i = 1; i < n; i++) if (thing[i] < 0) for (const q of this.balls) if (q[4]) this.push(i, q, q[3]);
      for (let i = 1; i < n; i++) { const a = i * 3, y = H[i] + (thing[i] < 0 ? LOW : 0); if (X[a + 1] < y) { const deep = y - X[a + 1]; X[a + 1] = y; const slip = Math.hypot(X[a] - O[a], X[a + 2] - O[a + 2]), g = slip < GRIP * STEP ? 1 : Math.min(1, deep * 900 + .02); X[a] -= (X[a] - O[a]) * g; X[a + 2] -= (X[a + 2] - O[a + 2]) * g; if (O[a + 1] < y) O[a + 1] = Math.min(y, O[a + 1] + deep); } } // rubs on the ground
    }
  }
  /** The points of a thing go back to its shape, turned as they are now (Mueller: shape matching). */
  shape(b) {
    const { X } = this, n = b.id.length; let cx = 0, cy = 0, cz = 0; for (const i of b.id) { cx += X[i * 3] / n; cy += X[i * 3 + 1] / n; cz += X[i * 3 + 2] / n; } let q = b.q;
    for (let e = 0; e < 2; e++) { let x = 0, y = 0, z = 0, d = 0; for (let j = 0; j < n; j++) { const r = mul(q, b.rest[j]), i = b.id[j] * 3, px = X[i] - cx, py = X[i + 1] - cy, pz = X[i + 2] - cz; x += r[1] * pz - r[2] * py; y += r[2] * px - r[0] * pz; z += r[0] * py - r[1] * px; d += r[0] * px + r[1] * py + r[2] * pz; } const k = 1 / (Math.abs(d) + 1e-9), a = Math.hypot(x, y, z) * k; if (a < 1e-12) break; const s = Math.sin(a / 2) / (a / k), w = Math.cos(a / 2), ax = x * s, ay = y * s, az = z * s, [bx, by, bz, bw] = q; q = unit([w * bx + ax * bw + ay * bz - az * by, w * by - ax * bz + ay * bw + az * bx, w * bz + ax * by - ay * bx + az * bw, w * bw - ax * bx - ay * by - az * bz]); }
    b.q = q; b.p = [cx, cy, cz]; for (let j = 0; j < n; j++) { const r = mul(q, b.rest[j]), i = b.id[j] * 3; X[i] = cx + r[0]; X[i + 1] = cy + r[1]; X[i + 2] = cz + r[2]; }
  }
  middle(b) { const m = mul(b.q, b.o.mid.map((v, k) => v - b.c[k])); return [b.p[0] + m[0], b.p[1] + m[1], b.p[2] + m[2]]; }
  /** Moves a thing along d. still: its speed does not change by it. */
  shift(b, d, k, still) { for (const i of b.id) for (let j = 0; j < 3; j++) { this.X[i * 3 + j] += d[j] * k; if (still) this.O[i * 3 + j] += d[j] * k; } }
  drift(b, d) { let v = 0; for (const i of b.id) for (let j = 0; j < 3; j++) v += (this.X[i * 3 + j] - this.O[i * 3 + j]) * d[j] / b.id.length; return v; }
  /** Two things too near: they part slowly, and what brought them together stops. */
  apart(a, b) { const p = this.middle(a), q = this.middle(b), d = q.map((v, k) => v - p[k]), l = Math.hypot(...d) || 1e-9, r = a.o.r + b.o.r; if (l >= r) return; for (let k = 0; k < 3; k++) d[k] /= l; const w = a.o.m + b.o.m, g = (r - l) * .006, v = Math.min(0, this.drift(b, d) - this.drift(a, d)); this.shift(a, d, -g * b.o.m / w, true); this.shift(b, d, g * a.o.m / w, true); this.shift(a, d, v * b.o.m / w); this.shift(b, d, -v * a.o.m / w); }
  out(b, q) { const p = this.middle(b), d = p.map((v, k) => v - q[k]), l = Math.hypot(...d) || 1e-9, r = b.o.r + q[3]; if (l >= r) return; for (let k = 0; k < 3; k++) d[k] /= l; this.shift(b, d, (r - l) * .012, true); this.shift(b, d, -Math.min(0, this.drift(b, d))); }
  push(i, q, r) { const { X, O } = this, a = i * 3, d = [X[a] - q[0], X[a + 1] - q[1], X[a + 2] - q[2]], l = Math.hypot(...d) || 1e-9; if (l < r) for (let k = 0; k < 3; k++) { const m = d[k] * (r - l) / l * .1; X[a + k] += m; O[a + k] += m; } }
  picture() { const { X, B, C } = this; for (const b of B) if (!b.p) this.shape(b); return { rope: C.map(c => Float64Array.from([...c.id].flatMap(i => [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]]))), things: B.map(b => { const o = mul(b.q, b.c); return [b.p[0] - o[0], b.p[1] - o[1], b.p[2] - o[2], ...b.q]; }) }; }
  /** Rope and things at second t: { rope: [points of each piece, x y z x y z ...], things: [[x, y, z, turn x, y, z, w], ...] } */
  at(t) {
    const F = this.frames, u = Math.min(F.length - 1.0001, Math.max(0, (t - this.start) / STEP / KEEP)), i = Math.floor(u), k = u - i, a = F[i], b = F[i + 1], mix = (p, q) => p.map((v, j) => v + (q[j] - v) * k);
    return { rope: a.rope.map((r, j) => mix(r, b.rope[j])), things: a.things.map((p, j) => { const q = b.things[j], m = p[3] * q[3] + p[4] * q[4] + p[5] * q[5] + p[6] * q[6] < 0 ? -1 : 1, r = p.map((v, e) => v + (q[e] * (e > 2 ? m : 1) - v) * k); return [...r.slice(0, 3), ...unit(r.slice(3))]; }) };
  }
}
