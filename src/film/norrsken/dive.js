const RAD = Math.PI / 180;

/** A curve through the numbers V, one step of u apart, that never swings past them. */
function through(V) {
  const n = V.length - 1, d = V.slice(1).map((v, i) => v - V[i]);
  const slope = i => i === 0 ? d[0] : i === n ? d[n - 1] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return u => { const i = Math.min(n - 1, Math.max(0, Math.floor(u))), s = Math.min(1, Math.max(0, u - i)), a = s * s, b = a * s; return (2 * b - 3 * a + 1) * V[i] + (b - 2 * a + s) * slope(i) + (3 * a - 2 * b) * V[i + 1] + (b - a) * slope(i + 1); };
}

/** stops: [{ t, far, from, high, yaw, down, mm, roll, rest }, ...]: metres to the goal, bearing from the goal to the camera, height above the sea; the look is `yaw` degrees to the right of the goal and `down` degrees under the horizon. rest: how nearly the camera stands still there, 0 to 1. Gives camera keys for a shot with sea: 1. */
export function dive(goal, stops, step = .1) {
  const T = stops.map(s => s.t), n = T.length - 1, curve = (name, f = v => v) => through(stops.map(s => f(s[name] ?? 0)));
  const far = curve('far', Math.log), from = curve('from'), high = curve('high', Math.log), yaw = curve('yaw'), down = curve('down'), mm = curve('mm', Math.log), roll = curve('roll');
  const pace = stops.map((s, i) => { const h = i === 0 ? T[1] - T[0] : i === n ? T[n] - T[n - 1] : (T[i + 1] - T[i - 1]) / 2; return (1 - (s.rest ?? 0)) / h; });
  const along = t => { if (t <= T[0]) return 0; if (t >= T[n]) return n; let i = 0; while (t > T[i + 1]) i++; const h = T[i + 1] - T[i], s = (t - T[i]) / h, a = s * s, b = a * s; return i + (b - 2 * a + s) * h * pace[i] + 3 * a - 2 * b + (b - a) * h * pace[i + 1]; };
  const p = t => { const u = along(t), r = Math.exp(far(u)), a = from(u) * RAD; return [goal[0] + r * Math.sin(a), Math.exp(high(u)), goal[2] - r * Math.cos(a)]; };
  const look = t => { const u = along(t), q = p(t), a = (from(u) + 180 + yaw(u)) * RAD, e = down(u) * RAD, l = Math.hypot(Math.exp(far(u)), q[1] - goal[1]); return [q[0] + l * Math.sin(a) * Math.cos(e), q[1] - l * Math.sin(e), q[2] - l * Math.cos(a) * Math.cos(e)]; };
  const K = Math.round((T[n] - T[0]) / step), keys = [];
  for (let i = 0; i <= K; i++) { const t = T[0] + (T[n] - T[0]) * i / K, u = along(t); keys.push({ t, p, look, mm: Math.exp(mm(u)), roll: roll(u) }); }
  return keys;
}

/** Where a spot of the city stands in the picture at second t, [across, down] from 0 to 1, for camera keys made by dive(). */
export const onto = (keys, spot) => t => {
  const { p, look } = keys[0], i = Math.max(1, keys.findIndex(k => k.t >= t)), a = keys[i - 1], b = keys[i], u = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))), mm = a.mm + (b.mm - a.mm) * u, roll = (a.roll + (b.roll - a.roll) * u) * RAD;
  const o = p(t), q = look(t), f = q.map((v, k) => v - o[k]), l = Math.hypot(...f), n = f.map(v => v / l), h = Math.hypot(n[0], n[2]), right = [-n[2] / h, 0, n[0] / h], up = [-n[1] * n[0] / h, h, -n[1] * n[2] / h], d = spot.map((v, k) => v - o[k]), dot = v => v[0] * d[0] + v[1] * d[1] + v[2] * d[2], z = Math.max(1, dot(n)), x = dot(right) / z * mm, y = dot(up) / z * mm;
  return [.5 + (x * Math.cos(roll) - y * Math.sin(roll)) / 36, .5 - (y * Math.cos(roll) + x * Math.sin(roll)) / 20.25];
};
