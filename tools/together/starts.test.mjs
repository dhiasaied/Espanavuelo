import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Quaternion, Vector3 } from 'three';
import { opening, Starts } from '../../src/together/starts.js';
import { STARTS } from '../../src/places.js';

globalThis.self = globalThis;
const { unpack, project } = await import('../../src/data.js');
const { Streets } = await import('../../src/streets.js');
const { Parking } = await import('../../src/parking.js');
const data = file => readFileSync(new URL('../../public/data/' + file, import.meta.url));
const streets = new Streets(await unpack([data('streets.json')], 'streets.json'), {});
streets.parking = new Parking(streets, null, null, JSON.parse(data('parked.json')).rows);
streets.surface = () => 0;
const G = { streets, traffic: { v: [] } };
const [, lat, lon, heading] = STARTS[0], road = streets.nearest(...project(lat, lon), 80, 5);
const origin = { x: road.x, z: road.z, y: 0, yaw: heading * Math.PI / 180, way: 'bike' };
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('the original start stays put alone and 30 arrivals fit on the right, facing traffic', () => {
  assert.equal(opening(G, origin, []), undefined);
  const known = [origin];
  for (let i = 1; i < 30; i++) {
    const p = opening(G, origin, known);
    assert.ok(p && distance(p, origin) <= 60);
    assert.ok(known.every(q => distance(p, q) >= 3));
    const g = streets.nearest(p.x, p.z), fx = Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    assert.ok((p.z - g.z) * fx - (p.x - g.x) * fz > 0);
    if (streets.one[g.e]) assert.ok(fx * g.dx + fz * g.dz > .95);
    assert.equal(streets.nobike[g.e], 0);
    known.push(p);
  }
  for (let i = 1; i < 30; i++) assert.deepEqual(opening(G, origin, [origin], i - 1), known[i]);
});

test('both parked and approaching vehicles disqualify an otherwise open spot', () => {
  const first = opening(G, origin, [origin]);
  const fx = Math.sin(first.yaw), fz = -Math.cos(first.yaw);
  const car = { x: first.x - fx * 5, z: first.z - fz * 5, v: 10 };
  const traffic = { v: [car], box: c => [c.x, c.z, fx, fz, 2.4, .9] };
  assert.ok(distance(first, opening({ streets, traffic }, origin, [origin])) > 3);
  const parking = new Parking(streets, null, null, []);
  parking.boxes.add([first.x, first.z, fx, fz, 2.4, .9, 1], first.x - 3, first.z - 3, first.x + 3, first.z + 3);
  const S = Object.assign(Object.create(streets), { parking });
  assert.ok(distance(first, opening({ streets: S, traffic: G.traffic }, origin, [origin])) > 3);
});

test('a walker returning from an interview stays on connected pavement near the door', () => {
  const at = { ...origin, way: 'foot' }, S = Object.assign(Object.create(streets), { surface: x => x > at.x ? 1 : 0 });
  const result = opening({ streets: S, traffic: G.traffic }, at, [origin]);
  assert.ok(result.x > at.x && distance(result, at) >= 3 && distance(result, at) < 4);
  assert.equal(opening({ streets: S, traffic: G.traffic }, at, [result]), undefined);
});

test('the first announced position waits for earlier arrivals and the flight retargets continuously', () => {
  const bike = { pos: { ...origin }, yaw: origin.yaw, v: 0, place(x, z, yaw) { this.pos = { x, z }; this.yaw = yaw; } };
  const track = { L: [], out: {} }, person = { track, via: new Set([1]) };
  const rooms = { now: () => 0, people: new Map([[4, person]]), lines: new Map() };
  const starts = new Starts({ ...G, bike }, rooms);
  starts.enter();
  rooms.lines.set(starts.pending.key, { ready: true, prior: [4] });
  assert.ok(starts.waiting());
  const fly = { t: .2, d: 6.5 };
  const camera = x => ({ p: new Vector3(x, 0, 0), q: new Quaternion() });
  starts.aim(fly, camera(0));
  track.L.push(origin);
  assert.equal(starts.waiting(), false);
  assert.ok(distance(bike.pos, origin) >= 3);
  const first = camera(50);
  starts.aim(fly, first);
  assert.equal(first.p.x, 0);
  fly.t += .15;
  const last = camera(50);
  starts.aim(fly, last);
  assert.equal(last.p.x, 50);
});
