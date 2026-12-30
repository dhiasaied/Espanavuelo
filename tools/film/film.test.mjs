import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import * as THREE from 'three';

globalThis.self ??= globalThis;
globalThis.location ??= { search: '' };
globalThis.navigator ??= {};
const { Cuts, fovOf } = await import('../../src/film/camera.js');
const { Part } = await import('../../src/film/lead.js');
const { SHOTS, BEAT, LENGTH } = await import('../../src/film/shots/index.js');
const { BONES } = await import('../../src/hero/rig.js');
const land = await import('../../src/land.js');
const root = new URL('../../', import.meta.url);
const data = file => fs.readFileSync(new URL('public/data/' + file, root));
const near = (a, b, tolerance = 1e-3) => assert.ok(Math.abs(a - b) < tolerance, `${a} is not ${b}`);
const still = { keys: [{ t: 0, p: [0, 1, 0], look: [0, 1, -5], mm: 24 }], hand: 0 };

test('shot files, cuts and total duration agree', () => {
  const { shots } = JSON.parse(fs.readFileSync(new URL('tools/score2.cut.json', root)));
  let at = 0;
  for (const shot of SHOTS) {
    const id = shot.id === 'wish' ? 'bonnadal' : shot.id;
    assert.equal(shots.find(s => s.id === id)?.beats, shot.beats, shot.id);
    assert.ok(Number.isInteger(shot.beats), shot.id);
    assert.equal(shot.at, at * BEAT);
    assert.ok(fs.existsSync(new URL(`src/film/shots/${shot.file}.js`, root)), shot.file);
    at += shot.beats;
  }
  assert.equal(LENGTH, at * BEAT);
});

test('a snap zoom changes the field of view only during its interval', () => {
  const cuts = new Cuts({ cam: { ...still, snap: [[1, 85, .15]] } }, () => null);
  const camera = new THREE.PerspectiveCamera();
  assert.equal(cuts.mm(.99), 24);
  assert.ok(cuts.mm(1.08) > 40);
  near(cuts.mm(1.5), 85, 1e-6);
  cuts.at(1.5, camera);
  near(camera.fov, fovOf(85), 1e-6);
});

test('a cut resets camera time and can jump in the story', () => {
  const keys = [{ t: 0, p: [9, 1, 0], look: [0, 1, 0], mm: 50 }, { t: 1, p: [19, 1, 0], look: [0, 1, 0], mm: 50 }];
  const cuts = new Cuts({ cam: still, cuts: [{ t: 1.2, from: 5, cam: { ...still, keys } }] }, () => null);
  const camera = new THREE.PerspectiveCamera();
  assert.equal(cuts.at(1.19, camera).position.x, 0);
  assert.equal(cuts.at(1.2, camera).position.x, 9);
  assert.equal(cuts.at(2.2, camera).position.x, 19);
  assert.equal(cuts.story(1), 1);
  near(cuts.story(1.7), 5.5, 1e-9);
});

test('the camera does not overshoot a stop', () => {
  const keys = [400, 1.5, 1.4].map((y, t) => ({ t, p: [0, y, 0], look: [0, 0, -1], mm: 24, stop: t === 1 }));
  const cuts = new Cuts({ cam: { hand: 0, log: 1, keys } }, () => null);
  const camera = new THREE.PerspectiveCamera();
  const y = t => cuts.at(t, camera).position.y;
  near(y(1), 1.5);
  for (let t = 1; t <= 2; t += .05) assert.ok(y(t) <= 1.5001 && y(t) >= 1.3999, `${t}: ${y(t)}`);
});

test('riders, flights and cameras use the slope on land but not at sea', t => {
  const n = 41, h = Float32Array.from({ length: n * n }, (_, i) => .2 * (-160 + (i % n) * 8));
  land.set({ x0: -160, z0: -160, step: 8, nx: n, nz: n, h });
  t.after(resetGround);
  const camera = new THREE.PerspectiveCamera();
  const cam = { hand: 0, keys: [{ t: 0, p: [50, 2, 0], look: [100, 2, 0], mm: 35 }] };
  new Cuts({ cam }, () => null).at(0, camera);
  near(camera.position.y + camera.userData.hold, 2 + land.H(50, 0));
  assert.ok(camera.getWorldDirection(new THREE.Vector3()).y > .19);
  new Cuts({ cam, sea: 1 }, () => null).at(0, camera);
  near(camera.position.y + camera.userData.hold, 2);
  const rider = new Part({ ride: { pts: [[0, 0], [100, 0]], speed: 5, start: 30 } }, () => 0).at(1);
  near(rider.slope, Math.atan(.2));
  near(rider.out([0, 1, 0])[1], 1 + land.H(rider.x, rider.z));
  near(rider.out([0, 0, 1], true)[1] - land.H(rider.x, rider.z), Math.sin(rider.slope));
  const air = [[0, [0, 9, 0]], [2, [20, 9, 0]]];
  const flight = new Part({ air }, () => 0).at(1), sea = new Part({ air, sea: 1 }, () => 0).at(1);
  near(flight.y, 9, .02);
  near(sea.y + land.H(sea.x, sea.z), 9);
  assert.ok(flight.pitch > .1);
  near(sea.pitch, 0);
});

function resetGround() {
  land.set({ x0: -16, z0: -16, step: 16, nx: 3, nz: 3, h: new Float32Array(9) });
}

test('packed meshes reference valid faces and bones with normalized weights', () => {
  const hand = JSON.parse(data('film-hand.json'));
  assert.equal(hand.W.length, hand.P.length / 3);
  assert.equal(hand.joints.length, 22);
  assert.ok(hand.F.every(i => i >= 0 && i < hand.W.length));
  for (const weights of hand.W) {
    let total = 0;
    for (let i = 0; i < weights.length; i += 2) {
      assert.ok(weights[i] >= 0 && weights[i] < 17);
      total += weights[i + 1];
    }
    near(total, 1, .01);
  }
  const { parts, strands } = JSON.parse(data('film-santa.json'));
  const bytes = zlib.gunzipSync(data('film-santa.bin.gz'));
  for (const [name, part] of Object.entries(parts)) {
    assert.ok(part.faces + part.f * 3 * (part.wide ? 4 : 2) <= bytes.length, name);
    for (let i = 0; i < part.n; i++) {
      let total = 0;
      for (let k = 0; k < 4; k++) {
        assert.ok(bytes[part.ids + i * 4 + k] < BONES.length, name);
        total += bytes[part.w + i * 4 + k];
      }
      assert.equal(total, 255, name);
    }
  }
  for (const [name, part] of Object.entries(strands)) assert.ok(part.look + part.n * 8 <= bytes.length, name);
});

test('rope lengths and separation hold on real terrain and replay is deterministic', async t => {
  const { unpack } = await import('../../src/land-grid.js');
  land.set(await unpack(JSON.parse(data('land.json'))));
  t.after(resetGround);
  const { ropeFor, GOODS } = await import('../../src/film/string.js');
  const shot = SHOTS.find(s => s.id === 'flight');
  const part = new Part({ sea: shot.sea, ...shot.lead }, () => 0);
  const { ways } = shot.build.find(b => b[0] === 'haul')[1];
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (const way of ways) {
    const replay = ropeFor(part, way);
    for (let time = way.from; time < Math.min(shot.beats * BEAT, way.seen[1]); time += .05) {
      const { rope, things } = replay.at(time);
      const mid = things.map(([x, y, z], i) => [x, y + GOODS[i].mid[1], z]);
      for (let i = 1; i < mid.length; i++) for (let j = 0; j < i; j++) {
        assert.ok(gap(mid[i], mid[j]) > GOODS[i].r + GOODS[j].r - .08, `${GOODS[j].id} and ${GOODS[i].id} at ${time}`);
      }
      rope.forEach((points, i) => {
        let length = 0;
        for (let j = 3; j < points.length; j += 3) length += gap(points.subarray(j - 3), points.subarray(j));
        assert.ok(length < (GOODS[i].gap - (GOODS[i].yoke ?? 0)) * 1.04, `rope ${i}: ${length} m`);
      });
    }
  }
  assert.deepEqual(ropeFor(part, ways[0]).at(1.234), ropeFor(part, ways[0]).at(1.234));
});

test('the display carries the score over between shots', () => {
  let total = 0;
  for (const { id, hud } of SHOTS) {
    if (hud?.from === undefined) continue;
    assert.equal(hud.from, total, id);
    for (const [, points] of hud.won || []) total += points;
    for (const pop of hud.pops || []) assert.ok(hud.won.some(w => w[1] === pop.pts), `${id}: ${pop.text}`);
    if (hud.chain?.pay) assert.ok(hud.won.some(w => w[1] === hud.chain.sum.at(-1)[1] * hud.chain.times.at(-1)[1]), id);
  }
  assert.ok(total > 0);
});
