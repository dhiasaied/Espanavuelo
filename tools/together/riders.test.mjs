import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Body, REST } from '../../src/hero/body.js';
import { solve } from '../../src/hero/acts.js';
import { PEOPLE, CLOTHES } from '../../src/together/people.js';
import { advance, pose } from '../../src/together/motion.js';
import { yieldToRiders, closesOnRider, approaching, detour } from '../../src/together/give-way.js';
import { FLAGS } from '../../src/together/wire.js';

const rider = o => {
  const r = { way: 'bike', x: 0, y: 0, z: 0, v: 5, yaw: 0, crank: .8, flags: FLAGS.pedal, deeds: [], lean: 0, steer: 0, looks: { person: 'nerina' }, ...o };
  advance(r, 1 / 60);
  return r;
};

test('both cuts can pedal, push, signal, sit, run and jump from the fields in the room', () => {
  const b = new Body();
  for (const person of ['sm3', 'fp2']) for (const [way, flags] of [
    ['bike', FLAGS.pedal], ['bike', FLAGS.wheel], ['bike', FLAGS.push], ['bike', 0],
    ['foot', FLAGS.run], ['foot', FLAGS.sit], ['foot', FLAGS.air], ['foot', FLAGS.run | FLAGS.air]
  ]) for (const deeds of [[], ['finger'], ['bell'], ['trick']]) {
    const r = rider({ looks: { person }, way, flags, deeds, v: flags === FLAGS.sit || !flags ? 0 : 6 });
    r.deeds = []; advance(r, .22);
    solve(b, pose(r));
    for (let j = 0; j < REST.length; j++) {
      assert.ok(b.p[j].toArray().every(Number.isFinite));
      assert.ok(Math.abs(b.q[j].length() - 1) < .001);
    }
  }
});

test('each public head, cut and style has a complete distant mesh and UVs', () => {
  const data = JSON.parse(readFileSync(new URL('../../public/data/companions.json', import.meta.url)));
  const check = id => {
    const f = data[id], g = data[f.base] || f;
    assert.ok(g.v && g.t);
    assert.equal(Buffer.from(f.uv, 'base64').length, g.v * 4);
    assert.equal(Buffer.from(g.pos, 'base64').length, g.v * 6);
    assert.equal(Buffer.from(g.ix, 'base64').length, g.t * 6);
    assert.equal(Buffer.from(g.nrm, 'base64').length, g.v * 3);
    if (g.si) assert.ok(Buffer.from(g.si, 'base64').every(i => i < REST.length));
  };
  for (const p of PEOPLE) check(p.id);
  for (const [part, , styles] of CLOTHES) for (const [id] of styles) {
    check(id);
    if (part !== 'shoes') check(id + '-m');
  }
});

test('street traffic follows or waits for a crossing, excluding riders on other levels', async () => {
  globalThis.self = globalThis;
  const { Traffic } = await import('../../src/traffic.js');
  const car = { t: 0, x: 0, z: 0, yaw: 0, n: 9, P: [0, .7, 1.5, 2.4, 3.5, 4.8, 6.3, 8, 10].flatMap(d => [0, -d, 0, -1]) };
  const traffic = Object.assign(Object.create(Traffic.prototype), { types: [{ w: .95, L: 4 }] });
  car.B = traffic.box(car);
  traffic.riders = [rider({ z: -9, v: 3 })];
  assert.ok(yieldToRiders(traffic, car, 99) < 4);
  assert.equal(car.riderSpeed, 3);
  traffic.riders = [rider({ x: -5, z: -8, yaw: Math.PI / 2 })];
  assert.ok(yieldToRiders(traffic, car, 99) < 6);
  assert.equal(car.riderSpeed, 0);
  traffic.riders = [rider({ x: -5, z: -8, yaw: -Math.PI / 2 })];
  assert.equal(yieldToRiders(traffic, car, 99), 99);
  for (const o of [{ way: 'wing' }, { way: 'below' }, { way: 'inside' }, { y: 12 }, { alpha: .1 }]) assert.equal(rider(o).ground, false);
});

test('a stopped local car stays clear, and riders can move away from contact', () => {
  const r = rider({ x: .1, z: -3 }), car = { x: 0, z: -3, v: 0, B: [0, -3, 0, -1, 2, .95] };
  for (let i = 0; i < 30; i++) { r.x = .1; detour(r, [car], 1 / 60); }
  assert.ok(r.x > 1.4 && r.x < 1.5);
  const old = [0, 0, 0, -1, 2, .95], next = [0, -1, 0, -1, 2, .95];
  const depth = (b, a) => Math.max(0, b[4] + a[4] - Math.abs(a[1] - b[1]));
  const list = [rider({ z: -3 })];
  assert.equal(closesOnRider(list, old, next, depth), true);
  assert.equal(closesOnRider(list, next, old, depth), false);
});

test('pedestrians react first to the rider reaching them soonest', () => {
  const fast = rider({ v: 8, z: 5 }), slow = rider({ v: 2, z: 3 });
  assert.equal(approaching([slow, fast], 0, 0), fast);
  assert.equal(approaching([fast], 2, 0), null);
  assert.equal(approaching([fast], 2, 0, true), fast);
  assert.equal(approaching([fast], 0, 6), null);
});
