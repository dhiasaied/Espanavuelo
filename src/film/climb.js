import * as THREE from 'three';
import { solve } from '../hero/acts.js';
import { plant, strideOf } from '../play/gait.js';
import { smooth, smoother } from './track.js';

/** falls: [[second, x, y, z], ...], one foot after the other, the left one first: where the ball of the foot comes down. yaw: where she faces, degrees; cycle: seconds between two falls; from, to: seconds of this stretch. Several stretches follow one another; one with `walk`: t -> [x, y, z] instead of falls is on an even floor. */
export const climb = (stretches, name = 'nerina') => async ({ named }) => {
  const p = named.get(name),
    of = t => stretches.findLast(s => t >= s.from) ?? stretches[0],
    stand = 0.62;
  const line = (s, t, k) => {
    const { falls: F, cycle } = s,
      u = (t - F[0][0]) / cycle - 0.42,
      i = Math.min(F.length - 2, Math.max(0, Math.floor(u)));
    return F[i][k] + (F[i + 1][k] - F[i][k]) * (u - i);
  };
  p.where = t => {
    const s = of(t),
      h = 0.02,
      go = s.walk ?? (u => [1, 2, 3].map(k => line(s, u, k))),
      [x, y, z] = go(t),
      a = go(t - h),
      b = go(t + h);
    return { x, y, z, yaw: (s.yaw * Math.PI) / 180, v: Math.hypot(b[0] - a[0], b[2] - a[2]) / 2 / h, s: 0 };
  };
  p.gone = t => { const s = of(t); return s.walk ? ((t - s.from) * p.where(t).v) / strideOf(p.where(t).v) : (t - s.falls[0][0]) / s.cycle / 2 + (s.phase ?? 0.5); };
  function foot(s, k, t, at) {
    const { falls: F, cycle, yaw } = s,
      a = (yaw * Math.PI) / 180,
      mine = F.map((f, i) => [f, i]).filter(([, i]) => i % 2 === k),
      n = Math.max(0, mine.findLastIndex(([f]) => t >= f[0])),
      [down] = mine[n],
      next = mine[n + 1]?.[0],
      u = (t - down[0]) / (2 * cycle),
      up = next ? Math.min(1, Math.max(0, (u - stand) / (1 - stand))) : 0,
      x = next ? down[1] + (next[1] - down[1]) * smooth(up) : down[1],
      z = next ? down[3] + (next[3] - down[3]) * smooth(up) : down[3],
      rise = next ? next[2] - down[2] : 0,
      y = down[2] + rise * smoother(Math.min(1, up * 1.35)) + (next ? 0.09 + 0.04 * Math.abs(rise) : 0) * Math.sin(Math.PI * up) ** 0.8,
      dx = x - at.x,
      dz = z - at.z,
      side = k ? 1 : -1;
    const lift = up > 0 ? 0.75 * (1 - smooth(up * 1.5)) - 0.12 * Math.sin(Math.PI * up) : 0.75 * smooth((u - stand * 0.55) / (stand * 0.45)) - 0.1 * (1 - smooth(u / 0.12));
    return plant(k ? 'R' : 'L', { x: dx * Math.cos(a) + dz * Math.sin(a) + side * (s.wide ?? 0.085), y: y - at.y, z: -(dx * Math.sin(a) - dz * Math.cos(a)), lift, out: 0.05 });
  }
  return {
    tick(t) {
      const s = of(t),
        at = p.where(t),
        P = p.P;
      if (s.walk) return;
      P.footL = foot(s, 0, t, at);
      P.footR = foot(s, 1, t, at);
      P.hip.y += (s.up ?? 0.02) - 0.03 * Math.abs(Math.cos(((t - s.falls[0][0]) / s.cycle) * Math.PI));
      P.hips.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.1, 0, 0)));
      P.chest.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0)));
      solve(p.h.body, P);
      p.root.updateMatrixWorld(true);
    },
  };
};
