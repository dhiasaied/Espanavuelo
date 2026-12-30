import { open } from '../chrome.mjs';
import { serve, ROOT } from '../serve.mjs';
import { house } from './house.mjs';
import { CLIMB } from './stairwell.mjs';
import { HouseFloors } from '../../src/norrsken/walk.js';
import { FLOORS, GROUND, LEVELS, LIFTS, TIERS, WELL, toWorld } from '../../src/norrsken/plan.js';

const floors = new HouseFloors(house(), 0),
  west = (WELL.x0 + WELL.gap[0]) / 2,
  east = (WELL.gap[1] + WELL.x1) / 2,
  O = FLOORS[1].orbit.stair,
  spa = GROUND.studio.stairs,
  eyes = [];
/** Eyes along a way over the real floors, every 0.7 m. */
const along = (name, points, y) => {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]],
      n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.7);
    for (let k = 0; k < n; k++) {
      const [x, z] = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
      for (let s = 0; s < 14; s++) {
        const [X, Z] = toWorld(a[0] + ((b[0] - a[0]) * (k + s / 14)) / n, a[1] + ((b[1] - a[1]) * (k + s / 14)) / n);
        y = floors.height(X, Z, y) ?? y;
        if (!s) eyes.push({ name, x, z, y, id: floors.storey({ pos: { x: X, z: Z }, y }) });
      }
    }
  }
  return y;
};
let y = 0;
for (let n = 0; n < 4; n++) y = along('main stairs', [[30.75, 13], [30.75, 18.6], [west, 19.4], [west, 24.4], [east, 24.6], [east, 19]], y);
const z = (CLIMB.north + WELL.edge) / 2,
  zz = (CLIMB.back + CLIMB.south) / 2;
along('main stairs', [[30.75, 14], [30.9, 17.6], [30.6, z], [28.7, z], [28.7, 22.4], [28.5, zz], [32.8, zz], [33.2, 22.7], [36.1, 22.7]], y);
along('Town Hall', [[TIERS.x, 1.5], [TIERS.x, 17]], LEVELS.find(l => l.id === 3).y);
along('Orbit', [[O.x0 - 2, 11.8], [O.x1 + 2, 11.8]], LEVELS.find(l => l.id === 1).y);
along('spa stairs', [[48.7, 16.5], [48.7, spa.z1 - 0.8]], 0);
/** Every place of a storey one can walk to from its lifts, on a grid of 0.6 m; one in forty of them gets an eye. */
for (const l of LEVELS) {
  if (l.hidden) continue;
  const step = 0.6,
    key = (i, j) => `${i},${j}`,
    free = (x, z) => {
      const [X, Z] = toWorld(x + 0.013, z + 0.017);
      return floors.height(X, Z, l.y) === l.y && !floors.resolve({ x: X, z: Z }, 0.2, l.y);
    },
    starts = l.id === 0 ? [[31.2, 13.2], [22, 13.2], [48.6, 14]] : [[LIFTS[1].x, 13.2]],
    seen = new Set(),
    queue = starts.map(([x, z]) => [Math.round(x / step), Math.round(z / step)]);
  while (queue.length) {
    const [i, j] = queue.pop();
    if (seen.has(key(i, j)) || !free(i * step, j * step)) continue;
    seen.add(key(i, j));
    if ((i * 7 + j * 13) % 40 === 0) eyes.push({ name: `floor ${l.id}`, x: i * step, z: j * step, y: l.y, id: l.id });
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if ([1, 2, 3].every(k => free((i + (a * k) / 3) * step, (j + (b * k) / 3) * step))) queue.push([i + a, j + b]);
  }
}

const s = await serve(ROOT),
  g = await open(`http://127.0.0.1:${s.port}/tools/norrsken/look.html`, { w: 640, h: 360 });
await g.p.waitForFunction(() => window.ready, null, { timeout: 90000 });
const bad = await g.p.evaluate(async eyes => {
  const out = [];
  for (const [i, e] of eyes.entries()) {
    for (let k = 0; k < 8; k++)
      for (const pitch of [-0.35, 0.25]) {
        const r = missing({ from: [e.x, e.y + 1.62, e.z], yaw: (k * Math.PI) / 4, pitch, id: e.id });
        if (r.share > 0.002) out.push({ ...e, yaw: k * 45, pitch, ...r });
      }
    if (i % 20 === 0) await new Promise(q => setTimeout(q));
  }
  return out;
}, eyes);
bad.sort((a, b) => b.share - a.share);
for (const b of bad.slice(0, 24)) console.log(`${b.name}: at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}, height ${b.y.toFixed(1)} (${b.id}), looking ${b.yaw} degrees and ${b.pitch > 0 ? 'up' : 'down'}: ${(b.share * 100).toFixed(1)} % missing, of ${b.lost}`);
if (process.argv[2]) (await import('node:fs')).writeFileSync(process.argv[2], JSON.stringify(bad));
const by = {};
for (const b of bad) (by[`${b.name} lacks ${b.lost}`] ||= []).push(b.share);
for (const [k, L] of Object.entries(by).sort((a, b) => b[1].length - a[1].length)) console.log(k, L.length, 'views, at most', (Math.max(...L) * 100).toFixed(1), '%');
console.log(`${eyes.length * 16} views, ${bad.length} with something missing`);
await g.close();
s.close();
process.exit(bad.length ? 1 : 0);
