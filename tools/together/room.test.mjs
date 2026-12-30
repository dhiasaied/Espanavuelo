import { packLook, unpackLook } from '../../src/together/people.js';
// node --test tools/together/room.test.mjs      the room server as Cloudflare runs it, on this computer
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict'; import { local } from './local.mjs'; import { Robot, sleep } from './robot.mjs'; import { BYTES, VERSION } from '../../src/together/wire.js';
let S; before(async () => { S = await local(); }); after(() => S.stop());
const sit = async o => { const r = new Robot({ host: S.host, ...o }); await r.seated; return r; }, until = async (f, ms = 3000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (f()) return true; await sleep(20); } return false; };

test('two riders hear of each other, and where the other is', async () => {
  const a = await sit({ x: 100, z: 100 }), b = await sit({ x: 130, z: 90 }); assert.notEqual(a.slot, b.slot); assert.ok(await until(() => a.others.has(b.slot) && b.others.has(a.slot))); assert.equal(a.others.get(b.slot).name, b.name);
  b.tell({ x: 131.5, z: 88.25, y: 12.3, yaw: 1.2, v: 5.25, way: 'bike', deed: 'bell', count: 3 }); assert.ok(await until(() => a.heard.length)); const h = a.heard.at(-1); assert.equal(h.slot, b.slot); assert.ok(Math.hypot(h.x - 131.5, h.z - 88.25) < .03 && Math.abs(h.y - 12.3) < .02 && Math.abs(h.yaw - 1.2) < .001 && h.v === 5.25 && h.deed === 'bell' && h.count === 3);
  await b.leave(); assert.ok(await until(() => !a.others.has(b.slot))); await a.leave();
});
test('a v2 room gives the server clock and relays the car reservation', async () => {
  const start = Date.now(), a = await sit({ x: 8100 }), b = await sit({ x: 8102 });
  try {
    const greeting = a.words.find(w => w.you === a.slot);
    assert.ok(greeting.now >= start && greeting.now <= Date.now());
    b.tell({ way: 'car', v: 50, flags: 7 });
    assert.ok(await until(() => a.heard.length));
    const h = a.heard[0];
    assert.deepEqual([h.slot, h.way, h.v, h.flags, h.crank], [b.slot, 'car', 50, 7, 0]);
  } finally { await Promise.all([a.leave(), b.leave()]); }
});
test('a name may be no insult, no page of text and no code', async () => {
  const a = await sit({ x: 1000 }), say = async name => { const r = await sit({ x: 1000, hello: { v: VERSION, key: 'k'.repeat(20) + Math.random(), name, look: '////', bike: '<b>' } }); await until(() => a.others.has(r.slot)); const seen = a.others.get(r.slot); await r.leave(); return seen; };
  assert.match((await say(['p', 'u', 't', 'a'].join(''))).name, /^\p{L}+ \d+$/u); assert.equal((await say('Núria')).name, 'Núria'); assert.equal([...(await say('x'.repeat(60))).name].length, 16); const odd = await say('<img src=x>'); assert.ok(!/[<>=]/.test(odd.name)); assert.deepEqual([odd.look, 'bike' in odd], ['AAAA', false]); await a.leave();
});
test('nonsense ends the line', async () => {
  for (const hello of ['', 'hello', '{}', JSON.stringify({ v: 99, key: 'k'.repeat(20) }), 'x'.repeat(5000)]) assert.equal(await new Robot({ host: S.host, x: 2000, hello }).closed, 1008, hello.slice(0, 20));
  const a = await sit({ x: 2000 }); a.ws.send(new Uint8Array(500)); assert.equal(await a.closed, 1008); const b = await sit({ x: 2000 }), wrong = new Uint8Array(BYTES); wrong[15] = 77; b.ws.send(wrong); assert.equal(await b.closed, 1008);
});
test('pages of other hosts and strange patches are turned away', async () => {
  assert.equal(await new Robot({ host: S.host, origin: 'https://example.com' }).open, false); assert.equal((await fetch(`http://${S.host}/room/0_0`)).status, 426); assert.equal((await fetch(`http://${S.host}/room/99_99`, { headers: { upgrade: 'websocket', origin: `http://${S.host}` } }).catch(() => ({ status: 404 }))).status, 404); assert.equal((await fetch(`http://${S.host}/nothing`)).status, 404); assert.match(await (await fetch(`http://${S.host}/`)).text(), /<meta name="rooms">/);
});
test('who talks too fast is slowed down, and shown the door if it goes on', async () => {
  const a = await sit({ x: 3000 }), b = await sit({ x: 3000 }); for (let i = 0; i < 100; i++) b.tell({ x: 3000 + i / 50 }); await sleep(400); assert.equal(b.code, undefined); assert.ok(a.heard.length < 8, 'packets are gathered: ' + a.heard.length); for (let i = 0; i < 400; i++) b.tell({ x: 3000 }); assert.equal(await b.closed, 1008); await a.leave();
});
test('at most so many from one address', async () => { const L = []; for (let i = 0; i < 18; i++) { const r = new Robot({ host: S.host, x: 5000, address: '10.9.9.9' }); L.push(r); await r.open; } assert.equal(L.filter(r => r.ws.readyState === 1).length, 16); await Promise.all(L.map(r => r.leave())); });
test('a full room opens a second one, and a free place is taken again', async () => {
  const L = []; for (let i = 0; i < 31; i++) L.push(await sit({ x: 4000 })); const last = L[30]; assert.equal(last.slot, 0); assert.equal(last.others.size, 0); assert.equal(L[29].others.size, 29); await L[7].leave(); await sleep(200); const next = await sit({ x: 4000 }); assert.equal(next.slot, 7); assert.equal(next.others.size, 29); await Promise.all([...L, next].map(r => r.leave()));
});
test('the same rider twice: the older line gives way', async () => { const key = 'one and the same rider', a = await sit({ x: 6000, key }), b = await sit({ x: 6000, key }); assert.equal(await a.closed, 4000); assert.equal(b.others.size, 0); await b.leave(); });
test('other clothes on the way', async () => { const a = await sit({ x: 7000 }), b = await sit({ x: 7000 }); await until(() => a.others.has(b.slot)); const { id } = a.others.get(b.slot); b.ws.send(JSON.stringify({ ...b.hi, look: packLook({ ...unpackLook(b.hi.look), top: ['tee', 6] }) })); assert.ok(await until(() => String(unpackLook(a.others.get(b.slot).look).top) === 'tee,6')); assert.equal(a.others.get(b.slot).id, id); await a.leave(); await b.leave(); });
