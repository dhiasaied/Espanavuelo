// The Barcelona Passport without a browser: stamps, visits, routes, and what its data must hold. node --test tools/carnet/book.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Book, KEY, ROUTES, RODE, VISIT, WAYS, near, wayOf } from '../../src/carnet/book.js';
import { step } from '../../src/play/focus.js';
import { FACTS, QUARTERS } from './facts.mjs';
const data = f => JSON.parse(fs.readFileSync(new URL(`../../public/data/${f}`, import.meta.url), 'utf8')), LIST = data('carnet.json'), T = Date.UTC(2026, 11, 30, 12);
const shelf = (o = {}) => ({ o, getItem: k => o[k] ?? null, setItem(k, v) { o[k] = String(v); } }), visit = (at = T, more) => ({ at, hour: '12:00', night: false, rain: false, by: 'foot', ...more });

test('the first picture gives a stamp, the next one soon after belongs to the same visit', () => {
  const s = shelf(), B = new Book(s), a = B.stamp('colom', visit()); assert.equal(a.first, true); const b = B.stamp('colom', visit(T + VISIT - 1, { hour: '12:40' }));
  assert.equal(b.first, false); assert.equal(b.visit.at, T); assert.equal(B.visits('colom').length, 1); assert.equal(B.visits('colom')[0].hour, '12:40');
});
test('later, or in another way, light or weather, it is a visit of its own', () => {
  for (const [at, more] of [[T + VISIT, {}], [T + 1, { by: 'bike' }], [T + 1, { night: true }], [T + 1, { rain: true }]]) { const B = new Book(shelf()); B.stamp('colom', visit()); B.stamp('colom', visit(at, more)); assert.equal(B.visits('colom').length, 2); }
});
test('everything about a visit is there again after a reload', () => {
  const s = shelf(), v = visit(T, { hour: '23:15', night: true, rain: true, by: 'pigeon' }); new Book(s).stamp('colom', v); assert.deepEqual(new Book(s).visits('colom'), [v]);
});
test('two tabs do not take stamps from each other', () => { const s = shelf(), A = new Book(s), B = new Book(s); A.stamp('colom', visit()); B.stamp('casa_mila', visit()); assert.deepEqual(Object.keys(new Book(s).stamps).sort(), ['casa_mila', 'colom']); });
test('a damaged save does not stop the game, and what is sound in it stays', () => {
  for (const bad of ['', '{', 'null', '7', '[]', '{"stamps":[],"routes":4}']) assert.deepEqual(new Book(shelf({ [KEY]: bad })).stamps, {});
  const B = new Book(shelf({ [KEY]: JSON.stringify({ stamps: { colom: [visit(), null, { at: 'x' }, visit(T, { by: 'balloon' })], casa_mila: 3 } }) })); assert.equal(B.visits('colom').length, 1); assert.equal(B.has('casa_mila'), false);
});
test('a browser that keeps nothing still has a book until the page closes', () => { const B = new Book({ getItem: () => null, setItem() { throw new Error('full'); } }); B.stamp('colom', visit()); B.stamp('casa_mila', visit()); assert.equal(B.kept, false); assert.ok(B.has('colom') && B.has('casa_mila')); });
test('a route ends once, with its last stop', () => {
  for (const r of ROUTES) { const B = new Book(shelf()), v = visit(T, { night: true }); let ends = 0; for (const [i, id] of r.stops.entries()) { const f = B.stamp(id, v).finished.includes(r); assert.equal(f, i === r.stops.length - 1, `${r.id} ${id}`); ends += f; } assert.equal(ends, 1); assert.equal(B.stamp(r.stops[0], visit(T + 2 * VISIT, { night: true })).finished.length, 0); }
});
test('by day nothing counts for the night route', () => {
  const r = ROUTES.find(r => r.night), B = new Book(shelf()); for (const id of r.stops) B.stamp(id, visit()); assert.equal(B.done(r), 0); assert.equal(B.routes[r.id], undefined); for (const id of r.stops) B.stamp(id, visit(T + 1, { night: true })); assert.equal(B.done(r), r.stops.length); assert.ok(B.routes[r.id]);
});
test('how one came', () => {
  const ride = { by: 'metro', at: T }; assert.equal(wayOf({ pigeon: true, car: true, foot: true }, T), 'pigeon'); assert.equal(wayOf({ car: true }, T), 'car'); assert.equal(wayOf({}, T), 'bike'); assert.equal(wayOf({ foot: true }, T), 'foot');
  assert.equal(wayOf({ foot: true, ride }, T + RODE - 1), 'metro'); assert.equal(wayOf({ foot: true, ride: { by: 'bus', at: T } }, T), 'bus'); assert.equal(wayOf({ foot: true, ride }, T + RODE), 'foot'); assert.equal(wayOf({ ride }, T), 'bike');
});
test('near is beside the walls, or at the place of the ghost picture', () => { const m = { x: 0, z: 0, r: 40 }; assert.ok(near(m, null, 99, 0)); assert.ok(!near(m, null, 101, 0)); assert.ok(near(m, [300, 0], 280, 0)); assert.ok(!near(m, [300, 0], 200, 0)); });
test('progress by quarter, and the nearest one still open', () => {
  const B = new Book(shelf()), Q = B.quarters(LIST); assert.equal(Q.reduce((n, q) => n + q.all.length, 0), LIST.length); assert.equal(new Set(Q.map(q => q.quarter)).size, Q.length); assert.ok(Q.every(q => q.done === 0));
  const c = LIST.find(m => m.id === 'colom'); assert.equal(B.next(LIST, c.x, c.z).id, 'colom'); B.stamp('colom', visit()); assert.notEqual(B.next(LIST, c.x, c.z).id, 'colom'); assert.equal(B.quarters(LIST).find(q => q.quarter === c.quarter).done, 1);
});
test('every monument has a quarter, a text, a record and a place to stand', () => {
  const ghosts = data('ghosts.json'); assert.deepEqual(LIST.map(m => m.id).sort(), Object.keys(FACTS).sort()); const known = new Set(Object.values(QUARTERS));
  for (const m of LIST) { assert.ok(known.has(m.quarter), m.id); assert.match(m.item, /^Q\d+$/, m.id); assert.ok(m.text.length > 8 && m.text.length < 260 && m.text.endsWith('.') && !/undefined|null|NaN/.test(m.text), `${m.id}: ${m.text}`); assert.ok(Number.isFinite(m.x + m.z), m.id); assert.equal(ghosts[m.id]?.length, 4, m.id); if (/heritage catalogue/.test(m.text)) assert.ok(m.city, `${m.id} does not name the city’s record`); }
});
test('every stop of a route is in the Passport, and every prize is a hat of its own', () => {
  const ids = new Set(LIST.map(m => m.id)), hats = fs.readFileSync(new URL('../../src/play/hats.js', import.meta.url), 'utf8'), helmet = fs.readFileSync(new URL('../../src/hero/helmet.js', import.meta.url), 'utf8'); assert.equal(new Set(ROUTES.map(r => r.hat)).size, ROUTES.length);
  for (const r of ROUTES) { assert.equal(new Set(r.stops).size, r.stops.length); for (const id of r.stops) assert.ok(ids.has(id), `${r.id}: ${id}`); assert.ok(hats.includes(`['${r.hat}', `), r.hat); assert.ok(helmet.includes(`  ${r.hat}(g, n) {`), r.hat); }
});
test('every way has words', () => { for (const w of ['foot', 'bike', 'car', 'metro', 'bus', 'pigeon']) assert.ok(WAYS[w]); });
test('arrows and the stick go to the nearest button on that side', () => {
  const box = (left, top) => ({ left, right: left + 100, top, bottom: top + 40 }), a = box(200, 200); assert.equal(step(a, box(0, 200), 1, 0), null); assert.ok(step(a, box(310, 200), 1, 0) < step(a, box(420, 200), 1, 0)); assert.equal(step(a, box(310, 300), 1, 0), null); assert.ok(step(a, box(200, 250), 0, 1) < step(a, box(310, 250), 0, 1)); assert.equal(step(a, box(200, 100), 0, 1), null);
});
