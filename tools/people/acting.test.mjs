// node --test tools/people/acting.test.mjs : the acting library without a browser
import test from 'node:test'; import assert from 'node:assert/strict';
import { ARMS, GESTURES, MOODS, act, blinks, gesture, mood } from '../../src/people/acting.js'; import { GRIP, HOLD } from '../../src/people/pose.js';
const numbers = o => Object.values(o).flat();
/** The largest change from one sixtieth of a second to the next. */
const jump = (f, from, to) => { let most = 0, last = numbers(f(from)); for (let t = from; t < to; t += 1 / 60) { const now = numbers(f(t)); now.forEach((v, i) => { most = Math.max(most, Math.abs(v - last[i])); }); last = now; } return most; };

test('every mood is reached, and no face jumps on the way there', () => {
  for (const name of Object.keys(MOODS)) { const f = t => mood([[0, 'rest'], [.5, name]], t), there = f(3), want = MOODS[name]; for (const k in want) assert.deepEqual([there[k]].flat().map(v => +v.toFixed(4)), (Array.isArray(want[k]) || k === 'brow' || k === 'smile' ? [want[k]].flat().concat(want[k]).slice(0, 2) : [want[k]]), `${name}.${k}`); assert.ok(jump(f, 0, 2) < .2, `${name} jumps`); }
});
test('one raised brow is one: the other stays where it was', () => { const [a, b] = mood([[0, 'rest'], [.2, 'oneBrow']], 2).brow; assert.ok(b - a > 1.4); });
test('gestures that come and go leave nothing behind, the others stay', () => {
  for (const g of GESTURES) { const f = t => gesture([[0, 'upright'], [.5, g]], t), end = f(6), start = f(.4), stays = numbers(end).some((v, i) => Math.abs(v - numbers(start)[i]) > 1e-6); assert.ok(jump(f, 0, 3) < .06, `${g} jumps`); assert.equal(stays, !['nod', 'smallNod', 'no', 'sigh', 'start', 'chew', 'upright'].includes(g), g); }
});
test('a blink shuts the eye once and opens it again', () => { assert.equal(blinks([1], 1.07), 1); assert.equal(blinks([1], .99), 0); assert.equal(blinks([1], 1.3), 0); });
test('the same second gives the same face, in whatever order it is asked for', () => { const f = t => act([[0, 'reading'], [1, 'doubt'], [1.2, 'heldSmile']], [[0, 'leanIn'], [1, 'nod']], t, [1.1]), a = JSON.stringify(f(1.15)); f(5); f(.1); assert.equal(JSON.stringify(f(1.15)), a); });
test('the arms are known to the poses of the game', () => { for (const k in ARMS) { assert.equal(HOLD['act_' + k], ARMS[k]); assert.equal(GRIP['act_' + k].length, 2); } });
test('an unknown name is told, not swallowed', () => { assert.throws(() => mood([[0, 'grumpy']], 0), /grumpy/); assert.throws(() => gesture([[0, 'dance']], 0), /dance/); });
