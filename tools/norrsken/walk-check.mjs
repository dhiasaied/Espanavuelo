import { house } from './house.mjs';
import { library } from './things.mjs';
import { HouseFloors } from '../../src/norrsken/walk.js';
import { CLIMB } from './stairwell.mjs';
import { FIRMS, FLOORS, GROUND, LIFTS, TIERS, WELL, level, toOwn, toWorld } from '../../src/norrsken/plan.js';

const storeys = house(),
  parts = library(),
  floors = new HouseFloors(storeys, 0),
  west = (WELL.x0 + WELL.gap[0]) / 2,
  east = (WELL.gap[1] + WELL.x1) / 2,
  door = (WELL.door[0] + WELL.door[1]) / 2,
  O = FLOORS[1].orbit.stair,
  spa = GROUND.studio.stairs,
  y = n => level(n).y;
let wrong = 0;
const say = t => {
  console.log(t);
  wrong++;
};

/** Walks through points [x, z] as src/play/foot.js moves her, at v metres a second, and tells where she gets stuck, falls or jumps. */
function walk(name, points, from, to, v) {
  let [px, pz] = toWorld(...points[0]),
    h = from,
    top = 0;
  const p = { x: px, z: pz };
  for (const q of points.slice(1)) {
    const [tx, tz] = toWorld(...q);
    let left = (Math.hypot(tx - p.x, tz - p.z) / v) * 60 * 1.7 + 60;
    while (Math.hypot(tx - p.x, tz - p.z) > 0.12) {
      if (left-- < 0) return say(`${name} at ${v} m/s: stuck at ${toOwn(p.x, p.z).map(n => n.toFixed(2))} height ${h.toFixed(2)}, on the way to ${q}`);
      const d = Math.min(v / 60, Math.hypot(tx - p.x, tz - p.z)),
        a = Math.atan2(tz - p.z, tx - p.x),
        ox = p.x,
        oz = p.z;
      p.x += Math.cos(a) * d;
      p.z += Math.sin(a) * d;
      floors.resolve(p, 0.28, h);
      if (floors.height(p.x, p.z, h) === null) {
        if (floors.height(p.x, oz, h) !== null) p.z = oz;
        else if (floors.height(ox, p.z, h) !== null) p.x = ox;
        else [p.x, p.z] = [ox, oz];
      }
      const g = floors.height(p.x, p.z, h) ?? h;
      if (h - g > 0.5) return say(`${name} at ${v} m/s: falls ${(h - g).toFixed(2)} m at ${toOwn(p.x, p.z).map(n => n.toFixed(2))}`);
      top = Math.max(top, Math.abs(g - h));
      h = g;
    }
  }
  if (Math.abs(h - to) > 0.02) return say(`${name} at ${v} m/s: ends at ${h.toFixed(2)} and not at ${to}`);
  return top;
}
/** The same way up and down, at a walk and at a run. */
function both(name, points, from, to) {
  const tops = [];
  for (const v of [1.7, 6.1]) {
    tops.push(walk(name + ' up', points, from, to, v));
    tops.push(walk(name + ' down', points.slice().reverse(), to, from, v));
  }
  if (tops.every(t => t !== undefined)) console.log(`${name}: fine, highest step ${Math.max(...tops).toFixed(3)} m`);
}

for (let n = 0; n < 4; n++)
  both(
    `main stairs ${n} to ${n + 1}`,
    [
      [door, 14],
      [door, 18.6],
      [west, 19.4],
      [west, 24.4],
      [east, 24.6],
      [east, 19],
      [door, 14],
    ],
    y(n),
    y(n + 1)
  );
const z = (CLIMB.north + WELL.edge) / 2,
  zz = (CLIMB.back + CLIMB.south) / 2;
both(
  'main stairs 4 to the roof and out',
  [
    [door, 14],
    [30.9, 17.6],
    [30.6, z],
    [28.7, z],
    [28.7, 22.4],
    [28.5, zz],
    [32.8, zz],
    [33.2, 22.7],
    [35.6, 22.7],
    [36.1, 19.8],
    [41, 20],
    [41, 12],
  ],
  y(4),
  y(5)
);
both(
  'roof, from the lifts out to the sofas and round',
  [
    [LIFTS[1].x, 12.2],
    [35.2, 13.3],
    [38, 13.3],
    [37.9, 2.2],
    [16.5, 2.2],
    [16.5, 2.9],
  ],
  y(5),
  y(5)
);
both('Orbit stairs', [[O.x0 - 1, (O.z0 + O.z1) / 2], [O.x1 + 1.2, (O.z0 + O.z1) / 2]], y(1), y(2));
both('Town Hall, the steps in the middle', [[TIERS.x, 1.5], [TIERS.x, 16]], y(3), y(4));
both('Town Hall, over the seats', [[TIERS.x - 1.7, 6.2], [TIERS.x - 2.4, 13], [TIERS.x, 13.9], [TIERS.x, 16]], y(3), y(4));
const down = (spa.x0 + spa.x1) / 2;
both('stairs to the spa and to the lifts', [[down, spa.z0 - 1], [down, spa.z1 + 0.6], [46.3, spa.z1 + 0.6], [46.3, 16.2], [45, 15.2], [36.6, 15.2], [33, 13.8]], 0, y(-1));
both('stairs to the spa, past the other side', [[down, spa.z0 - 1], [down, spa.z1 + 0.7], [51.1, spa.z1 + 0.3], [51.1, 16.4], [51.1, 15]], 0, y(-1));
const marks = storeys.find(l => l.id === -1).marks,
  start = [43.15, 13.3];
for (const [name, p] of Object.entries(marks.pools))
  for (const [i, s] of p.steps.entries()) both(`pool ${name}, steps ${i + 1}`, [s.top, s.foot], y(-1), p.floor);
both('round the pool of the circuit', [start, [42.4, 9.4], [42.4, 1.95], [54.3, 1.95], [54.3, 11.2], [47.7, 11.4], [47.7, 8], [42.4, 8]], y(-1), y(-1));
both('round the pool of the jets', [start, [50, 11.4], [54.3, 11], [54.3, 4.3], [56.3, 4.3], [56.3, 2], [66.9, 2], [66.9, 6.7], [56.3, 6.7], [56.3, 4.3]], y(-1), y(-1));
both('round the pool under the skylight', [start, [50, 11.4], [58, 11], [60, 11], [60, 13.3], [66.3, 13.3], [66.3, 8.4], [61.2, 8.4], [60, 9.9], [60, 11]], y(-1), y(-1));
both('round the cold pool', [start, [40.8, 13.2], [37.1, 13.2], [37.1, 9], [40.7, 9], [40.7, 13]], y(-1), y(-1));
/** Every place one can walk to from the lifts, on a grid of a quarter metre. */
const open = new Set(),
  queue = [[33, 13.5]];
while (queue.length) {
  const [a, b] = queue.pop(),
    key = `${Math.round(a * 4)},${Math.round(b * 4)}`,
    [X, Z] = toWorld(a, b),
    p = { x: X, z: Z };
  if (open.has(key) || floors.height(X, Z, y(-1)) !== y(-1) || floors.resolve(p, 0.26, y(-1))) continue;
  open.add(key);
  for (const [u, v] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) queue.push([a + u, b + v]);
}
const reached = ([a, b]) => [-1, 0, 1].some(u => [-1, 0, 1].some(v => open.has(`${Math.round(a * 4) + u},${Math.round(b * 4) + v}`)));
for (const [name, r] of Object.entries(marks.rooms)) for (const at of [r.at, r.door].filter(Boolean)) if (!reached(at)) say(`spa: nobody gets to ${name} at ${at}`);
for (const [name, c] of Object.entries(marks.change))
  for (const at of [c.locker.stand, c.shower.front, c.shower.stand]) if (!reached(at)) say(`${name}, changing: nobody gets to ${at}`);
for (const [name, b] of Object.entries(marks.beds)) if (![0, 1, 2, 3, 4, 5, 6, 7].some(k => reached([b.x + Math.cos((k * Math.PI) / 4) * 1.05, b.z + Math.sin((k * Math.PI) / 4) * 1.4]))) say(`spa: nobody gets to the couch ${name}`);
/** Room for one who stands there, and a clear line between two places on one storey. */
const stands = (id, [x, z], who) => {
  const [X, Z] = toWorld(x, z);
  if (floors.height(X, Z, y(id)) !== y(id) || floors.resolve({ x: X, z: Z }, 0.3, y(id))) say(`${who}: no room to stand at ${x}, ${z}`);
};
const sees = (id, a, b, who) => {
  const [p, q] = [toWorld(...a), toWorld(...b)],
    l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  if (floors.room(p[0], y(id) + 1.5, p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, l) < l - 0.25) say(`${who}: something stands between ${a} and ${b}`);
};
for (const f of FIRMS) {
  const [a, b] = [f.at, f.host].map(q => [q.x, q.z]);
  stands(f.level, a, f.name);
  stands(f.level, b, `${f.name}, host`);
  sees(f.level, a, b, f.name);
}
for (const [a, b, who] of [
  [[30.9, 4.65], [32.15, 4.55], 'FIKA'],
  [[45, 7.6], [46.6, 7.15], 'gym'],
]) {
  stands(0, a, who);
  stands(0, b, who);
  sees(0, a, b, who);
}
/** Every place of the ground floor one gets to from the reception of the studio, and the rooms, machines and marks one must be able to walk up to. */
const walked = new Set(),
  next = [[41.2, 15.4]];
while (next.length) {
  const [a, b] = next.pop(),
    key = `${Math.round(a * 5)},${Math.round(b * 5)}`,
    [X, Z] = toWorld(a, b),
    h = floors.height(X, Z, 0);
  if (walked.has(key) || h === null || h < 0 || h > 0.06 || floors.resolve({ x: X, z: Z }, 0.28, h)) continue;
  walked.add(key);
  for (const [u, v] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) next.push([a + u, b + v]);
}
/** The eye behind whoever stretches or turns to a friend must not have a machine before it. */
sees(0, [45, 7.6], [42.1, 8.4], 'stretch, the eye behind');
sees(0, [45, 7.6], [43.9, 10.4], 'stretch, the eye behind');
const near = ([a, b], r) => [...walked].some(k => Math.hypot(k.split(',')[0] / 5 - a, k.split(',')[1] / 5 - b) < r),
  ground = storeys.find(l => l.id === 0);
for (const q of ground.things) if (/^(halfrack|smith|legpress|platepress|curvetread|airbike|cablerow|cabletower|handweights|medballs|adjbench|cyclebike)$/.test(q.name) && q.y < 0.1 && !near([q.x, q.z], 1.9)) say(`nobody gets to the ${q.name} at ${q.x}, ${q.z}`);
for (const [name, at, r] of [['treadmill', ground.marks.treadmill, 1.3], ['bench', ground.marks.bench, 1], ['stretch', [45, 7.6], 0.3], ['stretch, friend', [46.6, 7.15], 0.3], ['Shala', ground.marks.shala, 0.3], ['Zendo', [GROUND.studio.zendo.x, GROUND.studio.zendo.z], 0.5], ['bikes', ground.marks.cycle, 1]]) if (!near(at, r)) say(`nobody gets to ${name} at ${at}`);
/** Nothing one can bump into may stand in a room without a body. */
for (const l of storeys)
  for (const q of l.things) {
    const T = parts[q.name],
      tall = Math.max(...T.p.filter((_, i) => i % 3 === 1)) * q.scale[1];
    if (q.y - l.y > 0.3 || tall < 0.42 || /^(mat|tree|bushes|bed|grass|holepanel|niche|booth|desk|curvesofa|tablelamp|fridge|ledgefern|clubtable|meetround)$/.test(q.name)) continue;
    const [X, Z] = toWorld(q.x, q.z);
    if (!floors.resolve({ x: X, z: Z }, 1.45, q.y)) say(`floor ${l.id}: one walks through the ${q.name} at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`);
  }
for (let n = -1; n < 6; n++)
  for (const l of LIFTS) {
    const at = toWorld(l.x, l.door + 1.27),
      h = floors.height(...at, y(n)),
      p = { x: at[0], z: at[1] };
    if (h !== y(n) || floors.resolve(p, 0.28, y(n))) say(`lift ${l.id} on ${n}: the landing is not free`);
  }
console.log(wrong ? `${wrong} ways are not sound` : 'every way is sound');
process.exitCode = wrong ? 1 : 0;
