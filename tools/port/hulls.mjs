import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../serve.mjs';
import { heading } from '../../src/port/moor.js';

globalThis.self ??= globalThis;
const MODELS = path.join(ROOT, 'src/models');

/** Every boat model with `meta.hull`, by id. */
export async function models() {
  const found = new Map();
  for (const file of fs.readdirSync(MODELS)) {
    if (!file.endsWith('.js') || file.startsWith('_') || file === 'index.js') continue;
    if (!/kind: 'boat'|port\/boats/.test(fs.readFileSync(path.join(MODELS, file), 'utf8'))) continue;
    const { meta } = await import(path.join(MODELS, file));
    if (meta?.kind === 'boat' && meta.hull) found.set(meta.id, meta);
  }
  return found;
}

/** The outline of a hull seen from above, a box that narrows to the bow, with some room round it, in metres. */
export function outline({ x, z, bearing }, length, beam, spare = .07) {
  const { ahead, right } = heading(bearing), b = beam / 2 + spare, l = length / 2 + spare;
  return [[-b * .88, l], [b * .88, l], [b, l * .4], [b, -l * .1], [b * .72, -l * .55], [b * .16, -l], [-b * .16, -l], [-b * .72, -l * .55], [-b, -l * .1], [-b, l * .4]]
    .map(([across, aft]) => [x + right[0] * across - ahead[0] * aft, z + right[1] * across - ahead[1] * aft]);
}

/** Do two convex outlines overlap? */
export function touch(a, b) {
  for (const [ring, other] of [[a, b], [b, a]]) {
    for (let i = 0; i < ring.length; i++) {
      const [x1, z1] = ring[i], [x2, z2] = ring[(i + 1) % ring.length], nx = z2 - z1, nz = x1 - x2;
      const reach = list => list.map(([x, z]) => x * nx + z * nz), p = reach(ring), q = reach(other);
      if (Math.max(...p) <= Math.min(...q) || Math.max(...q) <= Math.min(...p)) return false;
    }
  }
  return true;
}
