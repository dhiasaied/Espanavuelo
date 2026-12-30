import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VERSION, BYTES, WAYS, CAR_FLAGS, PATCH, get, put, sound } from '../../src/together/wire.js';
import { wanted } from '../../src/together/rooms.js';
import { Track } from '../../src/together/track.js';
import { riderBox, yieldToRiders, approaching } from '../../src/together/give-way.js';

test('v2 reserves car at 5 and keeps every other way byte-compatible', () => {
  assert.equal(VERSION, 2);
  assert.equal(BYTES, 18);
  assert.deepEqual(WAYS, ['bike', 'foot', 'wing', 'below', 'inside', 'car']);
  assert.deepEqual(CAR_FLAGS, { brake: 1, flash: 2, slide: 4 });
  const d = new DataView(new ArrayBuffer(3 + BYTES));
  const s = { t: 1, x: 0, y: 0, z: 0, yaw: 0, crank: Math.PI, flags: 63, v: 5.25 };
  for (const [i, way] of WAYS.entries()) {
    put(d, 3, { ...s, way }, 0, 0);
    assert.equal(d.getUint8(18), i);
    assert.ok(sound(d, 3));
    if (way === 'car') continue;
    assert.equal(d.getInt8(13), 21);
    assert.equal(d.getUint8(17), 128);
    assert.equal(get(d, 3, 0, 0).v, s.v);
  }
  for (const v of [-50, -.5, 0, 14.5, 50, 63.5]) {
    put(d, 3, { ...s, way: 'car', v }, 0, 0);
    const q = get(d, 3, 0, 0);
    assert.equal(d.getInt8(13), v * 2);
    assert.deepEqual([q.way, q.v, q.crank, q.flags], ['car', v, 0, 63]);
    assert.ok(sound(d, 3));
  }
  d.setUint8(19, 64);
  assert.equal(sound(d, 3), false);
  d.setUint8(19, 0);
  d.setUint8(18, 6);
  assert.equal(sound(d, 3), false);
  assert.equal(get(d, 3, 0, 0).way, undefined);
});

test('only cars subscribe earlier and retain the neighbouring room longer', () => {
  const have = new Set(['1_0']);
  for (const [distance, joined, kept] of [[219, true, true], [220, false, true], [254, false, true], [255, false, false]]) {
    assert.equal(wanted(PATCH - distance, 380, undefined, 'car').includes('1_0'), joined);
    assert.equal(wanted(PATCH - distance, 380, have, 'car').includes('1_0'), kept);
    assert.equal(wanted(PATCH - distance, 380, have, 'bike').includes('1_0'), false);
  }
  const track = new Track();
  for (const t of [0, 1500]) track.push({ t, x: t / 20, y: 0, z: 0, way: 'car', yaw: Math.PI / 2, v: 50, crank: 0 }, t);
  assert.equal(track.L.at(-1).jump, false);
});

test('unhandled ways skip the street, registered drawers receive only their group and clear it on exit', async () => {
  globalThis.ME = {};
  globalThis.addEventListener = () => {};
  const { Together } = await import('../../src/together/index.js');
  const bike = {}, G = { traffic: { riders: [bike] } }, net = new Together(G);
  clearInterval(net.clock);
  const a = { way: 'car' }, b = { way: 'bike' }, c = { way: undefined };
  let incoming = [a, c];
  net.rooms.people.set(1, {});
  net.see = out => { out.length = 0; out.push(...incoming); return out; };
  net.step(.1);
  assert.equal(net.loading, undefined);
  const calls = [], groups = [];
  net.riders = { street: [], step(rows) { groups.push([...rows]); } };
  const off = net.register('car', (rows, dt, street) => {
    calls.push([...rows]);
    if (rows.length) street.push(rows[0]);
  });
  incoming = [a, b, c, { way: 'below' }, { way: 'inside' }];
  net.step(.1);
  assert.deepEqual(groups.at(-1), [b]);
  assert.deepEqual(calls.at(-1), [a]);
  assert.deepEqual(G.traffic.riders, [bike, a]);
  net.away = 'inside';
  net.step(.1);
  assert.deepEqual(calls.at(-1), []);
  assert.deepEqual(groups.at(-1), []);
  assert.deepEqual(G.traffic.riders, [bike]);
  net.away = null;
  net.step(.1);
  incoming = [];
  net.rooms.people.clear();
  net.step(.1);
  assert.deepEqual(calls.at(-1), []);
  assert.deepEqual(G.traffic.riders, [bike]);
  off();
  assert.equal(net.drawers.size, 0);
});

test('offline traffic uses the local vehicle dimensions, keeps remote riders and restores the bike', async () => {
  globalThis.self = globalThis;
  const { Traffic } = await import('../../src/traffic.js');
  const traffic = new Traffic(null, {});
  traffic.bf = [0, -1]; traffic.bv = 5;
  const here = { x: 0, z: -9 };
  traffic.drive(.016, here, 0);
  assert.deepEqual(riderBox(traffic.riders[0]), [0, -9, 0, -1, .9, .35]);
  const driver = { x: 0, z: 0, B: [0, 0, 0, -1, 2, .95], n: 9, P: [0, .7, 1.5, 2.4, 3.5, 4.8, 6.3, 8, 10].flatMap(d => [0, -d, 0, -1]), t: 0 };
  traffic.types[0] = { w: .95, L: 4 };
  const initialGap = yieldToRiders(traffic, driver, 99);
  const player = { ...here, fx: 0, fz: -1, hl: 2.3, hw: 1, v: 5 };
  traffic.riders[0] = player;
  traffic.drive(.016, { x: 100, z: 50 }, 0);
  assert.equal(traffic.riders[0], player);
  assert.ok(yieldToRiders(traffic, driver, 99) < initialGap);
  assert.equal(approaching(traffic.riders, 1.7, -13), player);
  const remote = { ...player, z: -5, v: 2 };
  traffic.riders.push(remote);
  traffic.riders[0] = traffic.bike;
  traffic.drive(.016, here, 0);
  assert.equal(traffic.riders[1], remote);
  assert.ok(yieldToRiders(traffic, driver, 99) < initialGap);
  assert.equal(driver.riderSpeed, 2);
});
