import assert from 'node:assert/strict';
import { start } from './game.mjs';
import { RADIUS } from '../../src/drive/body.js';

const [url, out = 'work/smoke', shots = 'burnout:noon:side,drift:golden:rear,brake:night:rear,sand:noon:top,fast:rain:rear', quality = 'high'] = process.argv.slice(2);
const G = await start(url, { out, at: [41.3943, 2.161, 135], traffic: 0 }), { p } = G;

/** Keeps the real drawing and clock. Replaces the driver's input and wheel readings on a straight stretch of Passeig de Gràcia. */
function stage(radius) {
  const L = window.LDN, D = L.drive, c = D.body, b = D.extras[0], watch = D.watch.bind(D), eye = L.camera.position.clone(), f = Math.SQRT1_2, yaw = 3 * Math.PI / 4;
  const angles = { rear: [-8.5, 2.6, 1.7, 0, 0, .8, 46], side: [-1.5, -7.5, .55, -2, 0, .9, 52], top: [-9, 3, 9, -4, 0, 0, 52], marks: [-3.2, -.9, 1.25, -9, -.4, 0, 52], inside: [-4.25, -1.3, .64, -1.3, -.75, .5, 58] };
  document.getElementById('ui')?.style.setProperty('opacity', 0);
  let scene = 'burnout', view, t = 0;
  window.take = (s, v) => { for (const q of b.all) q.ring.clear(); b.own.lift(); scene = s; view = angles[v]; t = 0; };
  D.hands = () => ({ go: 0, hold: false, brake: scene === 'brake' ? 1 : 0, steer: 0 });
  c.drive = dt => {
    t += dt; const drift = scene === 'drift', braking = scene === 'brake', spin = scene === 'burnout';
    const v = spin ? 0 : braking ? Math.max(0, 25 - 10 * t) : scene === 'fast' ? 26 : 15, run = braking ? (625 - v * v) / 20 : v * t, side = drift ? 1.6 * Math.sin(1.1 * t) : 0, slide = drift ? 1.76 * Math.cos(1.1 * t) : 0;
    c.x = -820.7 + f * (run - side); c.z = -994.8 + f * (run + side); c.yaw = yaw + slide * .34 * Math.min(1, t * 3); c.turn(); c.vx = f * (v - slide); c.vz = f * (v + slide); c.spin = -.41 * side;
    c.wheels.forEach((w, i) => {
      const rear = i >= 2, sand = scene === 'sand' && i === 3;
      w.ground = sand ? 4 : 0; w.load = drift ? (i % 2 ? .65 : 1.35) : braking ? (rear ? .6 : 1.4) : 1;
      w.slip = spin && rear ? 14 : drift ? (rear ? 11 : 3.2) : braking ? v : sand ? 2.5 : 0;
      w.rate = (spin && rear ? 14 : drift && rear ? 24 : braking ? 0 : v) / radius; w.turn += dt * w.rate;
    });
  };
  D.watch = (cam, dt, I) => {
    watch(cam, dt, I); if (!view) return;
    const [a, s, h, u, v, k, fov] = view, y = L.scene.getObjectByName('own-car').getWorldPosition(eye).y;
    cam.position.set(c.x + c.fx * a - c.fz * s, y + h, c.z + c.fz * a + c.fx * s); cam.up.set(0, 1, 0); cam.lookAt(c.x + c.fx * u - c.fz * v, y + k, c.z + c.fz * u + c.fx * v); cam.fov = fov; cam.updateProjectionMatrix();
  };
}

try {
  await p.evaluate(k => { LDN.A.quality(k); LDN.traffic.density = 0; LDN.traffic.clear(); }, quality); await p.keyboard.press('KeyN'); await p.waitForFunction(() => LDN.drive.on);
  assert.ok(await p.evaluate(() => LDN.drive.extras[0].all.every(q => LDN.renderer.info.programs.some(program => program.name === q.material.name && program.isReady()))));
  await p.evaluate(() => { LDN.bike.pos.set(-820.7, 0, -994.8); LDN.drive.body.place(-820.7, -994.8, 3 * Math.PI / 4); }); await G.secs(1.5); await p.evaluate(() => LDN.there()); await p.evaluate(stage, RADIUS);
  let last;
  for (const shot of shots.split(',')) {
    const [scene, light, view, seconds] = shot.split(':');
    if (last !== light) { await p.evaluate(k => { LDN.ui.saved.rain = +(k === 'rain'); LDN.A.when(k === 'rain' ? 'noon' : k); LDN.A.weather(); }, light); await G.secs(2.5); last = light; }
    await p.evaluate(([s, v]) => window.take(s, v), [scene, view]); await G.secs(+(seconds || (scene === 'fast' ? 1.4 : 2.4))); await G.shot(`${scene}-${light}-${view}`);
    const result = await p.evaluate(() => { const r = LDN.renderer, b = LDN.drive.extras[0]; return { smoke: b.smoke.ring.used, tracks: b.tracks.ring.used, bits: b.bits.ring.used, wet: LDN.sky.wet, unlinked: r.info.programs.filter(q => q.isReady() && !r.getContext().getProgramParameter(q.program, 35714)).length }; });
    console.log(shot, result); assert.equal(result.unlinked, 0); assert.equal(result.wet > .5, light === 'rain');
    if (scene !== 'fast' || light === 'rain') { assert.ok(result.smoke > 0); if (scene !== 'burnout') assert.ok(result.tracks > 0); }
    if (scene === 'sand' || (scene === 'fast' && light === 'rain')) assert.ok(result.bits > 0);
  }
  assert.deepEqual(G.errors(), []);
} finally { await G.close(); }
