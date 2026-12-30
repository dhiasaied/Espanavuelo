// How the car drives, without the game: node --test tools/drive/body.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { CarBody, LooseBody, GROUND, RADIUS } from '../../src/drive/body.js'; import { wallTouch, postTouch, carTouch } from '../../src/drive/touch.js'; import { Obstacles } from '../../src/drive/obstacles.js'; import { Grid } from '../../src/grid.js';
const DT = 1 / 60, ROAD = { ground: GROUND[0] };
const run = (c, sec, hands, world = ROAD, each) => { for (let t = 0; t < sec; t += DT) { c.drive(DT, hands, world); if (each?.(t + DT)) return t + DT; } return sec; };
const at = v => { const c = new CarBody(); c.vz = -v; return c; };

test('Model 3 Long Range AWD: 0 to 100 km/h in 4.4 s, 0 to 180 in under 14 s, 201 km/h maximum', () => {
  const c = new CarBody(), quick = run(c, 20, { go: 1 }, ROAD, () => c.v >= 100 / 3.6); assert.ok(Math.abs(quick - 4.4) <= .1, `0-100 in ${quick.toFixed(1)} s`);
  const all = quick + run(c, 20, { go: 1 }, ROAD, () => Math.round(c.v * 3.6) === 180); assert.ok(all < 14, `0-180 in ${all.toFixed(1)} s`); run(c, 20, { go: 1 }); assert.ok(c.v * 3.6 >= 200.9 && c.v * 3.6 <= 201, `${c.v * 3.6} km/h`);
});
test('100 to 0 km/h in 34 to 40 m, straight, no wheel locked for long', () => { const c = at(27.78); let locked = 0; run(c, 8, { brake: 1 }, ROAD, () => { if (c.v > 5 && c.wheels.some(w => w.rate === 0)) locked++; return c.v < .05; }); assert.ok(-c.z > 34 && -c.z < 40, `${-c.z}`); assert.ok(Math.abs(c.x) < .05); assert.ok(locked < 4, `${locked} steps locked`); });
test('held brake at a stop goes backwards, no faster than walking the dog by car', () => { const c = new CarBody(); run(c, 6, { brake: 1 }); assert.ok(c.v < -5 && c.v > -9.1, `${c.v}`); });
test('a street corner of the Eixample at 45 km/h: a quarter turn within 22 m, no spin', () => {
  const c = at(12.5); let most = 0; run(c, 5, { steer: 1, go: .15 }, ROAD, () => { most = Math.max(most, Math.abs(c.slip)); return c.yaw > Math.PI / 2; }); assert.ok(c.yaw > 1.55, `${c.yaw}`); assert.ok(c.x < 22 && -c.z < 22, `${c.x} ${c.z}`); assert.ok(most < .25, `slip ${most}`);
});
test('full lock at 140 km/h does not spin it, and lets it run wide', () => { const c = at(39); run(c, 2.5, { steer: 1, go: 1 }); assert.ok(Math.abs(Math.atan2(c.slide, c.v)) < .5, 'no spin'); assert.ok(c.yaw > .25 && c.yaw < 1.6, `${c.yaw}`); });
test('letting go of the wheel straightens it', () => { const c = at(30); run(c, 1, { steer: 1 }); run(c, 1.5, { go: .5 }); assert.ok(Math.abs(c.spin) < .06, `${c.spin}`); assert.ok(Math.abs(c.slide) < .8, `${c.slide}`); });
test('the handbrake lets the back out, and it is caught again', () => {
  const c = at(19); run(c, .9, { steer: 1, hold: true }); const out = Math.abs(Math.atan2(c.slide, Math.abs(c.v))); assert.ok(out > .3, `slides by ${(out * 57).toFixed(0)} degrees`); assert.ok(c.yaw > .7, `turned ${c.yaw}`); run(c, 1.6, { go: .6 }); assert.ok(Math.abs(Math.atan2(c.slide, Math.abs(c.v))) < .15, 'caught'); });
test('the same at 25, 60 and 144 pictures a second', () => { const go = f => { const c = at(15), dt = 1 / f; for (let i = 0; i < 2 * f; i++) c.drive(dt, { go: .6, steer: i < f ? .7 : -.4 }, ROAD); return c; }, [a, b, c] = [25, 60, 144].map(go); for (const q of [a, c]) assert.ok(Math.hypot(q.x - b.x, q.z - b.z) < .6, `${q.x - b.x} ${q.z - b.z}`); });
test('grass holds less than the road, wet less than dry', () => { const far = w => { const c = at(25); run(c, 9, { brake: 1 }, w, () => c.v < .05); return -c.z; }; assert.ok(far({ ground: GROUND[2] }) > far(ROAD) * 1.25); assert.ok(far({ ground: GROUND[0], wet: 1 }) > far(ROAD) * 1.02); });
test('stands still on a slope with nobody at the pedals', () => { const c = new CarBody(); run(c, 5, {}, { ground: GROUND[0], climb: .1 }); assert.ok(Math.hypot(c.x, c.z) < .05, `${c.x} ${c.z}`); });

test('head on into a wall: stops, bounces a little, is not inside', () => { const c = at(20), wall = [-10, -30, 10, -30]; let blow = 0; run(c, 3, {}, ROAD, () => { const t = wallTouch(c, ...wall); if (t) blow = Math.max(blow, c.hit(t)); }); assert.ok(blow > 15, `${blow}`); assert.ok(c.z - c.hl > -30.02, `${c.z}`); assert.ok(c.speed < 4); });
test('along a wall at a flat angle: scrapes on and loses little', () => { const c = at(25); c.yaw = .12; c.turn(); c.vx = 25 * c.fx; c.vz = 25 * c.fz; const wall = [2, 50, 2, -300]; run(c, 1.5, { go: .4 }, ROAD, () => { const t = wallTouch(c, ...wall); if (t) c.hit(t); }); assert.ok(c.v > 17, `${c.v}`); assert.ok(c.x + c.hw < 2.3, `${c.x}`); });
test('wall, post and car push out the right way', () => {
  const o = { x: 0, z: 0, fx: 0, fz: -1, hl: 2.35, hw: .925 }; let t = wallTouch(o, 5, -2.2, -5, -2.2); assert.ok(t.nz > .99 && Math.abs(t.depth - .15) < 1e-6, JSON.stringify(t)); t = wallTouch(o, .8, 9, .8, -9); assert.ok(t.nx < -.99 && Math.abs(t.depth - .125) < 1e-6);
  t = wallTouch(o, .85, -1, 6, -1); assert.ok(t.nx < -.99 && Math.abs(t.depth - .075) < 1e-6, 'the end of a wall beside the door'); assert.equal(wallTouch(o, 1.2, 9, 1.2, -9), null); assert.equal(wallTouch(o, -4, -2.4, 4, -2.4), null);
  t = postTouch(o, 1, 0, .2); assert.ok(t.nx < -.99 && Math.abs(t.depth - .125) < 1e-6); t = postTouch(o, 0, -2.5, .2); assert.ok(t.nz > .99 && Math.abs(t.depth - .05) < 1e-6); assert.equal(postTouch(o, 1.05, -2.47, .1), null);
  t = carTouch(o, { x: 1.7, z: 1, fx: 0, fz: -1, hl: 2, hw: .9 }); assert.ok(t.nx < -.99 && Math.abs(t.depth - .125) < 1e-6); t = carTouch(o, { x: 0, z: -4.2, fx: 1, fz: 0, hl: 2, hw: .9 }); assert.equal(t, null); t = carTouch(o, { x: 0, z: -3.2, fx: 1, fz: 0, hl: 2, hw: .9 }); assert.ok(t.nz > .99 && Math.abs(t.depth - .05) < 1e-6);
});
test('a parked van is shoved, a bus hardly, and nothing gains speed', () => { for (const [mass, least, most] of [[1500, 5, 13], [12000, .5, 4]]) { const c = at(15), o = new LooseBody(mass, 2.2, .9); o.z = -6; o.yaw = .3; o.turn(); let push = 0; run(c, 1, {}, ROAD, () => { const t = carTouch(c, o); if (t) c.hit(t, o); o.coast(DT); push = Math.max(push, o.speed); }); assert.ok(push > least && push < most, `${mass}: ${push}`); assert.ok(c.speed < 15); assert.equal(carTouch(c, o), null); } });

test('how far to the side it would have to go is told with every touch', () => { const o = { x: 0, z: 0, fx: 0, fz: -1, hl: 2.35, hw: .925 }; assert.ok(Math.abs(wallTouch(o, .7, -2.2, 6, -2.2).side + .225) < 1e-6); assert.ok(Math.abs(postTouch(o, -.9, -2.4, .2).side - .225) < 1e-6); assert.ok(Math.abs(carTouch(o, { x: 1.65, z: -4.2, fx: 0, fz: -1, hl: 2, hw: .925 }).side + .2) < 1e-6); });

/** A street with nothing in it but these posts [x, z, r]. */
const street = posts => { const P = new Grid(12), none = { near: () => [] }; for (const q of posts) P.add(q, q[0] - q[2], q[1] - q[2], q[0] + q[2], q[1] + q[2]); return new Obstacles({ streets: { posts: P, solid: none, sw: [], parking: { boxes: none } }, traffic: { v: [], loose: [], racers: [], types: [] } }); };
test('a gap narrower than the car does not swallow it, however long one pushes', () => { for (const wide of [1.5, 1.7, 1.8]) { const c = at(8), O = street([[-wide / 2 - .1, -8, .1], [wide / 2 + .1, -8, .1], [-wide / 2 - .1, -9, .1], [wide / 2 + .1, -9, .1]]); let run_ = 0, worst = 0; for (let t = 0; t < 8; t += DT) { c.drive(DT, { go: 1, steer: Math.sin(t) }, ROAD); O.settle(c, () => {}); const deep = Math.max(0, ...[...O.still(c)].map(q => Math.min(q.depth, Math.abs(q.side)))); run_ = deep > .06 ? run_ + 1 : 0; worst = Math.max(worst, run_); } assert.ok(worst <= 6, `${wide} m: ${worst} steps inside`); } });
test('solid signs, bins and lamps: the edge scrapes past, a direct hit stops the car until the driver pushes on', () => {
  for (const radius of [.1, .24, .3]) {
    const go = (x, sec, gas) => {
      const c = at(14), O = street([[x, -10, radius]]); let slow = 99;
      run(c, sec, { go: gas }, ROAD, () => {
        O.settle(c, () => {}); slow = Math.min(slow, c.speed);
        for (const t of O.still(c)) assert.ok(t.depth < .02, `${t.depth} m into a post of radius ${radius}`);
      });
      return { c, slow };
    };
    assert.ok(-go(.65 + radius, 2.5, .5).c.z > 14); const hit = go(0, 1, .5); assert.ok(hit.slow < 1.5 && -hit.c.z < 8, `${hit.slow} ${hit.c.z}`);
    const on = go(0, 5, 1).c; assert.ok(-on.z > 12, `${on.z}`); assert.ok(Math.abs(on.yaw) < .9, `${on.yaw}`); assert.ok(-go(0, 5, 0).c.z < 8, 'nobody at the pedals: it stays');
  }
});

const slipOf = c => Math.atan2(c.slide, Math.max(1, Math.abs(c.v)));
/** A road that ends at a kerb 12 cm high, z0 metres along. */
const kerb = z0 => ({ kind: (x, z) => z < z0 ? 1 : 0, height: (x, z) => z < z0 ? .12 : z - z0 < RADIUS ? Math.max(0, .12 + Math.sqrt(RADIUS ** 2 - (z - z0) ** 2) - RADIUS) : 0, rough: () => 0 });
test('holds .95 to 1.15 g in a dry corner, less in the wet and less on grass', () => {
  const hold = (v, world) => { const c = at(v); let g = 0, n = 0; for (let t = 0; t < 6; t += DT) { c.drive(DT, { steer: 1, go: c.speed < v ? 1 : .3 }, world); if (t > 3) { g += Math.abs(c.spin * c.speed) / 9.81; n++; } } return g / n; };
  for (const v of [12, 20, 30]) { const g = hold(v, ROAD); assert.ok(g > .95 && g < 1.15, `${v} m/s: ${g.toFixed(2)} g`); } assert.ok(hold(20, { ground: GROUND[0], wet: 1 }) < .92); assert.ok(hold(20, { ground: GROUND[2] }) < .7);
});
test('the outer wheels carry the corner, the front ones the braking, and all four the weight', () => {
  const c = at(22); run(c, 1.5, { steer: 1, go: .4 }); const [a, b, d, e] = c.wheels; assert.ok(a.load > b.load + .5 && d.load > e.load + .5, `${c.wheels.map(w => w.load.toFixed(2))}`); assert.ok(c.lean < -.03 && c.lean > -.09, `leans out by ${c.lean}`);
  assert.ok(Math.abs(c.wheels.reduce((s, w) => s + w.n, 0) / (c.mass * 9.81) - 1) < .06); const s = at(28); run(s, .8, { brake: 1 }); assert.ok(s.wheels[0].load > s.wheels[2].load + .4); assert.ok(s.pitch < -.01, `dives by ${s.pitch}`);
});
test('lifting in a fast corner tightens it a little and does not spin the car', () => { const c = at(25); run(c, 1.5, { steer: 1, go: .6 }); let most = 0; run(c, 2, { steer: 1 }, ROAD, () => { most = Math.max(most, Math.abs(slipOf(c))); }); assert.ok(most < .24, `slides by ${(most * 57.3).toFixed(0)} degrees`); assert.ok(c.speed > 12); });
test('a right angle at the handbrake from 65 km/h, caught by letting go of the keys', () => {
  for (const side of [-1, 1]) {
    const c = at(18); let most = 0, locked = 0;
    for (let i = 0; i < 210; i++) {
      const t = i * DT; c.drive(DT, { steer: t < 2.15 ? side : 0, hold: t > .25 && t < .95, go: t > 1.05 ? 1 : 0 }, ROAD);
      most = Math.max(most, Math.abs(slipOf(c)));
      if (c.wheels[2].rate === 0 && c.wheels[3].rate === 0) { locked += DT; assert.ok(c.wheels[2].slip > 8 && c.wheels[3].slip > 8); }
    }
    assert.ok(locked > .5 && locked < .8); assert.ok(most > .4 && most < 1.2, `${(most * 57.3).toFixed(0)} degrees`);
    assert.ok(Math.abs(slipOf(c)) < .05 && Math.abs(c.spin) < .05, 'straight again'); assert.ok(Math.abs(c.yaw * side - Math.PI / 2) < .1, `turned by ${(c.yaw * 57.3).toFixed(0)} degrees`); assert.ok(c.v > 15, 'and away');
  }
});
test('up a kerb at 50 km/h: the wheels take it one axle after the other, the body follows, and it settles 12 cm higher', () => {
  const c = at(50 / 3.6), under = kerb(-8); let push = 0, air = 0, late = 0, split = 0;
  run(c, 3, { go: .1 }, { ground: GROUND[0], under }, t => {
    if (c.wheels[0].ground === 1 && c.wheels[2].ground === 0) split += DT;
    push = Math.max(push, ...c.wheels.map(w => w.up)); air = Math.max(air, c.y - .12); if (t > 2.2) late = Math.max(late, Math.abs(c.heave), Math.abs(c.pitch));
  });
  assert.ok(split > .17 && split < .23); assert.deepEqual(c.wheels.map(w => w.ground), [1, 1, 1, 1]);
  assert.ok(push > .04 && push < .14, `spring in by ${push}`); assert.ok(air < .12, `hops ${air} m`); assert.ok(late < .01, `still swings by ${late}`); assert.ok(Math.abs(c.y - .12) < .01 && Math.abs(c.yaw) < .02 && c.v > 11, `${c.y} ${c.yaw} ${c.v}`);
});
test('off a kerb: each axle unloads, the wheels land and the body settles', () => {
  const c = at(50 / 3.6), edge = kerb(-8), under = { kind: (x, z) => edge.kind(x, -16 - z), height: (x, z) => edge.height(x, -16 - z), rough: edge.rough };
  const air = new Set();
  run(c, 3, { go: .1 }, { under }, () => {
    for (const w of c.wheels) if (!w.load) { air.add(w); assert.equal(w.slip, 0); }
  });
  assert.equal(air.size, 4); assert.ok(c.wheels.every(w => Math.abs(w.load - 1) < .1 && Math.abs(w.up) < .01)); assert.ok(Math.abs(c.heave) < .01);
});
test('each wheel reports its own surface, and a single kind still works on level ground', () => {
  const c = at(12), under = { kind: (x, z) => (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0), height: () => 0, rough: () => 0 };
  c.drive(DT, {}, { under }); assert.deepEqual(c.wheels.map(w => w.ground), [0, 1, 2, 3]);
  c.drive(DT, {}, { kind: 4, ground: GROUND[4] }); assert.deepEqual(c.wheels.map(w => w.ground), [4, 4, 4, 4]);
});
test('no force from nowhere: with no pedal pressed it never gains speed, whatever the wheel and the road do', () => {
  const under = kerb(-30); for (const hold of [false, true]) { const c = at(30); let last = 1e9; for (let t = 0; t < 6; t += DT) { c.drive(DT, { steer: Math.sin(t * 5), hold }, { ground: GROUND[0], under }); const e = c.speed ** 2 / 2 + c.spin ** 2 * c.inertia / c.mass / 2; assert.ok(e < last + .12, `${t}: ${last} to ${e}`); last = Math.min(last, e); } }
});
test('odd steps, none, long ones and tiny ones: always numbers, always on the road', () => {
  const c = new CarBody(), under = kerb(-40); for (let i = 0; i < 4000; i++) { c.drive([0, 1e-5, .003, .0167, .05, .2][i % 6], { go: i % 7 > 2 ? 1 : 0, brake: i % 11 > 8 ? 1 : 0, steer: Math.sin(i * .7), hold: i % 50 > 40 }, { ground: GROUND[0], under, wet: i % 2 }); if (i % 97 === 0) c.kick(9000, -7000, c.x + 2, c.z); }
  for (const q of [c.x, c.z, c.yaw, c.v, c.slide, c.spin, c.pitch, c.lean, c.heave, ...c.wheels.flatMap(w => [w.turn, w.rate, w.load, w.slip, w.up, w.steer])]) assert.ok(Number.isFinite(q)); assert.ok(Math.abs(c.heave) < .2 && Math.abs(c.pitch) < .2 && Math.abs(c.lean) < .2, `${c.heave} ${c.pitch} ${c.lean}`);
});
test('the same steps give the same drive', () => { const go = () => { const c = at(20); run(c, 4, { go: 1, steer: .6 }, { ground: GROUND[0], under: kerb(-25) }); return [c.x, c.z, c.yaw, c.pitch, ...c.wheels.map(w => w.turn)]; }; assert.deepEqual(go(), go()); });
