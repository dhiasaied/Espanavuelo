import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../serve.mjs';
import { project } from '../../src/city.js';
import { aboard, gangway, ropes } from '../../src/port/moor.js';
import { models, outline, touch } from './hulls.mjs';
import { waterOf } from './water.mjs';

/** Checks where the boats of the port lie, without a browser: node tools/port/check.mjs. Ends with 1 when something is wrong. */
const DATA = path.join(ROOT, 'public/data/port'), WATER = -1.7;
const read = name => JSON.parse(fs.readFileSync(path.join(DATA, name), 'utf8'));
/** The way of the harbour boats from Columbus to the harbour mouth, as src/life.js sails it, and half the width that must stay free. */
const CHANNEL = [[41.37415, 2.18030], [41.37281, 2.18313], [41.37249, 2.18370], [41.37215, 2.18405], [41.37175, 2.18419], [41.36853, 2.18402], [41.36815, 2.18424], [41.36789, 2.18469], [41.36776, 2.18556]].map(place => project(...place));
const HALF = 9;

const { boats } = read('placements.json'), fleet = new Map(read('fleet.json').vessels.map(v => [v.id, v]));
const catalogue = await models(), water = await waterOf(ROOT), wrong = [], seen = new Set();
const say = (boat, what) => wrong.push(`${boat.name ?? boat.id} (${boat.model}): ${what}`);

const off = ([px, pz], [ax, az], [bx, bz]) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
};

const hulls = boats.map(boat => {
  const hull = catalogue.get(boat.model)?.hull;
  if (!hull) return say(boat, 'its model has no meta.hull'), null;
  const length = hull.length * boat.scale, beam = hull.beam * boat.scale;
  return { boat, hull, length, beam, ring: outline(boat, length, beam, -.1) };
}).filter(Boolean);

for (const { boat, hull, length, beam, ring } of hulls) {
  if (seen.has(boat.id)) say(boat, 'its id is used twice');
  seen.add(boat.id);
  if (!ring.every(([x, z]) => water(x, z))) say(boat, 'part of the hull is ashore');
  if (boat.verified) {
    const vessel = fleet.get(boat.vessel);
    if (!vessel) say(boat, 'called verified, but not in fleet.json');
    else {
      if (vessel.observed.date !== boat.observed) say(boat, 'its date is not that of fleet.json');
      if (boat.likeness === 'portrait' && Math.abs(length - vessel.length) > 1) say(boat, `${length.toFixed(1)} m long, the real one is ${vessel.length} m`);
      const [x, z] = vessel.observed.lat == null ? [boat.x, boat.z] : project(vessel.observed.lat, vessel.observed.lon), away = Math.hypot(boat.x - x, boat.z - z);
      if (vessel.observed.position === 'hull-centre' && away > 45) say(boat, `${away.toFixed(0)} m from where it was seen`);
    }
  } else if (boat.name || boat.vessel) say(boat, 'has a real name, but is not verified');
  for (const { cleat, to } of ropes(boat, hull, WATER)) {
    const [x, y, z] = aboard(boat, cleat, WATER), pull = Math.hypot(to[0] - x, to[1] - y, to[2] - z);
    if (pull > 16 + length * .35) say(boat, `a rope of ${pull.toFixed(0)} m`);
  }
  const bridge = gangway(boat, hull, WATER);
  if (bridge) {
    const [x, y, z] = aboard(boat, bridge.from, WATER), reach = Math.hypot(bridge.to[0] - x, bridge.to[2] - z);
    if (reach > 9 || Math.abs(bridge.to[1] - y) > reach) say(boat, `a gangway ${reach.toFixed(1)} m long that climbs ${(bridge.to[1] - y).toFixed(1)} m`);
  }
  for (let i = 1; i < CHANNEL.length; i++) if (ring.some(corner => off(corner, CHANNEL[i - 1], CHANNEL[i]) < HALF)) say(boat, 'lies in the channel of the harbour boats');
}
for (let i = 0; i < hulls.length; i++) for (let j = i + 1; j < hulls.length; j++) {
  const a = hulls[i], b = hulls[j];
  if (Math.hypot(a.boat.x - b.boat.x, a.boat.z - b.boat.z) < (a.length + b.length) / 2 && touch(a.ring, b.ring)) say(a.boat, `runs into ${b.boat.name ?? b.boat.id}`);
}

console.log(`${boats.length} boats, ${boats.filter(b => b.verified).length} verified, ${boats.filter(b => b.likeness === 'portrait').length} of them portraits`);
console.log(wrong.length ? `BAD\n${wrong.join('\n')}` : 'every hull floats free, every rope and gangway reaches, every name is backed by the inventory');
process.exit(wrong.length ? 1 : 0);
