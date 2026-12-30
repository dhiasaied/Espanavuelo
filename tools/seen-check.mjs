import assert from 'node:assert/strict';

let answer;
globalThis.self = { postMessage: m => { answer = m; } };
await import('../src/seen-worker.js');
const send = data => self.onmessage({ data });
const land = { nx: 3, nz: 3, step: 200, x0: -200, z0: -200, h: new Float32Array(9) };
send({ land });
const roof = [10, -38, 28, -38, 28, 38, 10, 38];
const building = raisedFloors => send({
  id: 0, matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  p: new Float32Array([10, 18, -38, 28, 18, -38, 28, 18, 38, 10, 18, 38]),
  base: new Float32Array(8), ix: new Uint16Array([0, 2, 1, 0, 3, 2]), raisedFloors,
});
const cell = { key: '0_0', stand: [0] };
let turn = 0;
function view(y = 2, places = [[0, y, 0]]) {
  const eye = { x: 0, y, z: 0, near: .2, places, reach: .5, spare: places.length === 1 ? 0 : 6 };
  do send({ eye, turn: ++turn, count: 6 }); while (answer.more);
  return answer.sight;
}

building([]);
send({ id: 1, box: [45, 0, -2, 48, 3, 2] });
send({ id: 2, box: [-47, 0, -2, -43, 3, 2] });
send({ id: 3, box: [45, 0, -2, 48, 100, 2] });
send({ id: 4, spots: new Float32Array([45, 3, 0, 2, -45, 3, 0, 2]) });
assert.notEqual(view()[1], 0);
send(cell);
const sight = view();
assert.equal(sight[1], 0);
assert.notEqual(sight[2], 0);
assert.notEqual(sight[3], 0);
assert.notEqual(sight[4] & sight[2], 0);
assert.equal(sight[5], -1);
assert.notEqual(view(28)[1], 0);
assert.equal(view(2, [[0, 2, -6], [0, 2, 6]])[1], 0);
send({ key: cell.key, leave: [0] });
assert.notEqual(view()[1], 0);
send(cell);
assert.equal(view()[1], 0);
send({ forget: 0 });
assert.notEqual(view()[1], 0);
building([[5, roof]]);
send(cell);
assert.notEqual(view()[1], 0);
console.log('Visibility checks passed');
