// node --test tools/counter.test.mjs      the visitor counter in the real server, on this computer
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict';
import { local } from './together/local.mjs'; import { COUNT } from './count.mjs';

const PASSWORD = 'only-for-this-test'; let server, at, guest = 0;
before(async () => { server = await local({ vars: { STATS_PASSWORD: PASSWORD } }); at = `http://${server.host}`; }); after(() => server.stop());
/** Sends a message as the page of this origin does, each time from another address unless one is given. */
const send = async (message, { origin = at, ip = `10.9.${guest >> 8}.${guest++ & 255}` } = {}) => (await fetch(at + '/count', { method: 'POST', headers: { 'cf-connecting-ip': ip, ...(origin && { origin }) }, body: typeof message === 'string' ? message : JSON.stringify(message) })).status;
const look = password => fetch(at + '/count', { headers: password ? { authorization: 'Basic ' + btoa('me:' + password) } : {} });

test('counts visits and rides of our own page, and shows them behind the password', async () => {
  assert.equal(await send({ e: 'visit', d: 'computer' }), 204); assert.equal(await send({ e: 'visit', d: 'phone' }), 204);
  for (const s of [11.4, 130, undefined]) assert.equal(await send({ e: 'ride', d: 'computer', s }), 204);
  assert.equal((await look()).status, 401); assert.equal((await look('nope')).status, 401);
  const answer = await look(PASSWORD), html = await answer.text(); assert.equal(answer.status, 200); assert.equal(answer.headers.get('cache-control'), 'no-store');
  assert.match(html, /<b>2<\/b>/); assert.match(html, /1 on computers, 1 on phones/); assert.match(html, /3 rides started/);
});
test('refuses what is not a visit, and what comes from another site', async () => {
  for (const origin of ['https://example.com', 'https://borisbikes.terminum.ai', '']) assert.equal(await send({ e: 'visit', d: 'computer' }, { origin }), 403);
  for (const m of [{ e: "x'; drop table tally", d: 'computer' }, { e: 'visit', d: '<b>' }, 'hello', 'null']) assert.equal(await send(m), 400);
  assert.equal(await send('x'.repeat(5000)), 413); assert.equal((await fetch(at + '/count', { method: 'DELETE' })).status, 405);
  assert.match(await (await look(PASSWORD)).text(), /<b>2<\/b>/);
});
test('loses no visit when many come at once, and holds back a flood', async () => {
  const many = await Promise.all(Array.from({ length: 150 }, () => send({ e: 'visit', d: 'computer' }))); assert.equal(many.filter(s => s === 204).length, 150);
  assert.match(await (await look(PASSWORD)).text(), /<b>152<\/b>/);
  const flood = await Promise.all(Array.from({ length: 200 }, () => send({ e: 'visit', d: 'phone' }, { ip: '10.8.0.1' }))); assert.ok(flood.includes(429));
});
test('the page keeps still on every other host', () => {
  const run = (hostname, stamped) => { const sent = []; new Function('self', 'location', 'document', 'navigator', 'matchMedia', 'screen', 'performance', 'fetch', COUNT)({ COUNT: null }, { hostname }, { hidden: false, addEventListener() {}, querySelector: () => stamped || null }, {}, () => ({ matches: false }), { width: 1440, height: 900 }, { now: () => 5000, getEntriesByType: () => [{ type: 'navigate' }] }, (...a) => { sent.push(a); return Promise.resolve(); }); return sent; };
  assert.equal(run('example.com', false).length, 0); assert.equal(run('localhost', true).length, 0); assert.equal(run('127.0.0.1', true).length, 0);
  const [[url, { body }]] = run('tourbarcelona.live', true); assert.equal(url, '/count'); assert.deepEqual(JSON.parse(body), { e: 'visit', d: 'computer' });
});
