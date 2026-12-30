import fs from 'node:fs';
import path from 'node:path';

const CELL = 32;

/** Tells whether a place [x, z] in world metres is water on the city's own map: `await waterOf(root)` gives the test. */
export async function waterOf(root) {
  globalThis.self ??= globalThis;
  const { unpack } = await import('./unpack.mjs'), map = unpack(path.join(root, 'public/data/streets.json'));
  const corners = map.get('river.v'), faces = map.get('river.i'), grid = new Map();
  for (let i = 0; i < faces.length; i += 3) {
    const t = [0, 1, 2].flatMap(k => [corners[faces[i + k] * 2], corners[faces[i + k] * 2 + 1]]);
    const [x0, x1] = [Math.min(t[0], t[2], t[4]), Math.max(t[0], t[2], t[4])], [z0, z1] = [Math.min(t[1], t[3], t[5]), Math.max(t[1], t[3], t[5])];
    for (let a = Math.floor(x0 / CELL); a <= Math.floor(x1 / CELL); a++) for (let b = Math.floor(z0 / CELL); b <= Math.floor(z1 / CELL); b++) {
      const key = a + '_' + b;
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(t);
    }
  }
  const side = (x, z, ax, az, bx, bz) => (x - bx) * (az - bz) - (ax - bx) * (z - bz);
  return (x, z) => (grid.get(Math.floor(x / CELL) + '_' + Math.floor(z / CELL)) ?? []).some(t => {
    const a = side(x, z, t[0], t[1], t[2], t[3]), b = side(x, z, t[2], t[3], t[4], t[5]), c = side(x, z, t[4], t[5], t[0], t[1]);
    return !((a < 0 || b < 0 || c < 0) && (a > 0 || b > 0 || c > 0));
  });
}
