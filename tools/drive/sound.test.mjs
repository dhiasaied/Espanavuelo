// What the car sounds like, without a speaker: node --test tools/drive/sound.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { CarBody, RADIUS } from '../../src/drive/body.js'; import { Gauge, AT, W, SETTS } from '../../src/drive/gauge.js'; import { CarSynth, CHARACTERS } from '../../src/drive/synth.js'; import { tape, SCENES, RATE } from './listen.mjs';
const loud = (d, a = 0, b = d.length / RATE) => { let s = 0; const q = d.subarray(a * RATE, b * RATE); for (const v of q) s += v * v; return 10 * Math.log10(s / q.length + 1e-12); };
/** Seconds of sound for a row that stays as set(row, t) leaves it. */
const hold = (sec, set, { every = 1 / 60, before } = {}) => { const s = new CarSynth(RATE), row = new Float32Array(new Gauge().row.length), a = new Float32Array(128), b = new Float32Array(128), L = new Float32Array(sec * RATE); let next = 0; row[AT.on] = 1; for (let i = 0; i < 4; i++) row[AT.wheel + 4 * i + W.load] = 1; before?.(s); for (let i = 0; i + 128 <= L.length; i += 128) { const t = i / RATE; if (t >= next) { next += every; if (set(row, t, s) !== false) s.tell(row); } s.render(a, b); L.set(a, i); } return L; };
const roll = (row, v, slip = 0) => { row[AT.speed] = v; for (let i = 0; i < 4; i++) { row[AT.wheel + 4 * i + W.rate] = v / RADIUS; row[AT.wheel + 4 * i + W.slip] = slip; } };

test('every drive in every character: whole numbers, never clipped, silent at the end', () => { for (const n of Object.keys(SCENES)) for (const k of Object.keys(CHARACTERS)) { const { ch } = tape(n, k, { rate: 24000 }); for (const d of ch) { let most = 0; for (const v of d) { assert.ok(Number.isFinite(v), `${n} ${k}`); most = Math.max(most, Math.abs(v)); } assert.ok(most < .93 && most > .01, `${n} ${k}: ${most}`); } } });
test('nothing is heard before one gets in, and nothing after: no work is done either', () => { const d = hold(3, (r, t) => { r[AT.on] = t > .5 && t < 1.5 ? 1 : 0; roll(r, 14); }); assert.equal(Math.max(...d.subarray(0, .4 * RATE)), 0); assert.ok(loud(d, 1, 1.4) > -45); assert.equal(Math.max(...d.subarray(2.8 * RATE)), 0); });
test('getting in and out makes no click', () => { const d = hold(3, (r, t) => { r[AT.on] = t > .5 && t < 1.5 ? 1 : 0; roll(r, 14); r[AT.pull] = .5; }), step = (a, b) => { let m = 0; for (let i = a * RATE | 0; i < b * RATE; i++) m = Math.max(m, Math.abs(d[i] - d[i - 1])); return m; }, usual = step(1, 1.4); assert.ok(step(.45, .6) <= usual * 1.2 && step(1.45, 1.7) <= usual * 1.2, `${step(.45, .6)} ${step(1.45, 1.7)} ${usual}`); });
test('falls silent by itself when the game stops telling', () => { const d = hold(3, (r, t) => { roll(r, 20); return t < 1; }); assert.ok(loud(d, .5, 1) > -40); assert.equal(Math.max(...d.subarray(2.8 * RATE)), 0); });
test('full throttle is much louder than rolling, and race louder than sport louder than calm', () => { const at = (k, t) => loud(tape('run', k).ch[0], t, t + 1), [c, s, r] = ['calm', 'sport', 'race'].map(k => at(k, 5)); assert.ok(c < s - 2 && s < r - 1, `${c} ${s} ${r}`); assert.ok(s > loud(tape('steady', 'sport').ch[0], 2, 7) + 9); });
test('tyres sing when they slip, not while they hold, and less in the wet', () => { const at = (slip, wet) => loud(hold(1.5, r => { roll(r, 14, slip); r[AT.wet] = wet; }), .5, 1.4), quiet = at(0, 0); assert.ok(at(3.5, 0) > quiet + 9, `${at(3.5, 0)} ${quiet}`); assert.ok(at(3.5, 1) < at(3.5, 0) - 4); });
test('setts are louder than asphalt', () => { const at = g => loud(hold(1.5, r => { roll(r, 11); for (let i = 0; i < 4; i++) r[AT.wheel + 4 * i + W.ground] = g; }), .5, 1.4); assert.ok(at(SETTS) > at(0) + 3, `${at(SETTS)} ${at(0)}`); });
test('a harder blow is louder', () => { const at = f => loud(hold(1, (r, t, s) => { if (t > .4 && !s.done) { s.done = true; s.strike(2, f); } }), .4, .7); assert.ok(at(.9) > at(.2) + 6); });
test('the gauge: a kerb is felt once an axle, a jump to another street not at all', () => {
  const c = new CarBody(), g = new Gauge(), road = SCENES.kerb.world(), hits = [];
  const go = () => { c.drive(1 / 60, { go: 1 }, road); g.read(1 / 60, c); for (const [kind] of g.blows.splice(0)) hits.push([kind, ...c.wheels.map(w => w.ground)]); };
  for (let i = 0; i < 180; i++) go();
  assert.deepEqual(hits, [[1, 1, 1, 0, 0], [1, 1, 1, 1, 1]]);
  c.z -= 500; go(); assert.equal(hits.length, 2);
});
test('the gauge: pulling and braking are told apart', () => { const c = new CarBody(), g = new Gauge(); c.vz = -14; c.push2 = 7; assert.ok(g.read(1 / 60, c, { throttle: 1 })[AT.pull] > .8); c.push2 = -4; const q = g.read(1 / 60, c); assert.ok(q[AT.regen] > .8 && q[AT.pull] === 0); });
