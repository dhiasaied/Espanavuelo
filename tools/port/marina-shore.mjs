/**
 * Moves quay edges of the map to where the orthophoto of 2025 shows them: node tools/port/marina-shore.mjs
 * Water, bank line and ground share the corners on such an edge, so all of them move together. An edge that has been moved is no longer found: it may run again at any time.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DIR, read, write } from './marina-store.mjs';

const NEAR = 0.04;
/** An edge of the map as two points [x, z], and how far each end is off, in metres [x, z]. */
const EDGES = [
  { of: [[1608.56, 2268.51], [1470.08, 2560]], by: [[0, 0], [-2.6, -1.24]] },
  { of: [[1470.08, 2560], [1450.3, 2601.7]], by: [[-2.6, -1.24], [-2.9, -1.4]] },
  { of: [[1376.88, 816.68], [1390.41, 866.04]], by: [[0, 0], [-0.26, 0.08]] },
  { of: [[1390.41, 866.04], [1437.83, 1024]], by: [[-0.26, 0.08], [-0.52, 0.16]] },
  { of: [[1437.83, 1024], [1445.27, 1048.78]], by: [[-0.52, 0.16], [-0.6, 0.18]] },
  { of: [[1438.42, 1085.87], [1413.15, 1220.59]], by: [[-0.55, -0.1], [-1.18, -0.22]] },
];
const spans = EDGES.map(({ of: [a, b], by }) => ({ a, by, dx: b[0] - a[0], dz: b[1] - a[1], length: Math.hypot(b[0] - a[0], b[1] - a[1]) }));
/** Where a corner belongs, or null when it lies on none of the edges. */
function moved(x, z) {
  for (const { a, by, dx, dz, length } of spans) {
    const t = ((x - a[0]) * dx + (z - a[1]) * dz) / length ** 2,
      off = Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / length;
    if (off > NEAR || t < -NEAR / length || t > 1 + NEAR / length) continue;
    const u = by[0][0] + (by[1][0] - by[0][0]) * t,
      w = by[0][1] + (by[1][1] - by[0][1]) * t;
    return Math.hypot(u, w) > 0.02 ? [x + u, z + w] : null;
  }
  return null;
}
const LAYERS = [2, 6, 10, 14, 22];

for (const key of ['2_1', '2_2', '2_4', '2_5', '3_4']) {
  const file = path.join(DIR, key + '.json');
  if (!fs.existsSync(file)) continue;
  const { head, S } = read(file),
    T = head.tile;
  let n = 0;
  for (const name of ['river.v', 'bank.xy']) {
    const v = S[name];
    for (let i = 0; i < v.length; i += 2) {
      const p = moved(v[i], v[i + 1]);
      if (p) [v[i], v[i + 1], n] = [...p, n + 1];
    }
  }
  for (const t of head.tiles)
    for (const layer of LAYERS)
      for (let i = t[layer]; i < t[layer] + (t[layer + 1] || 0); i++) {
        const p = moved((S.v[i * 2] - 2000) / 100 + t[0] * T, (S.v[i * 2 + 1] - 2000) / 100 + t[1] * T);
        if (p) [S.v[i * 2], S.v[i * 2 + 1], n] = [Math.round((p[0] - t[0] * T) * 100) + 2000, Math.round((p[1] - t[1] * T) * 100) + 2000, n + 1];
      }
  if (n) write(file, head, S);
  console.log(key, n, 'corners moved');
}
