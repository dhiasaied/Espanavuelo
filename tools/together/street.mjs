import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { open } from '../chrome.mjs';
import { local } from './local.mjs';
import { Robot } from './robot.mjs';
import { PEOPLE, packLook } from '../../src/together/people.js';
import { VERSION } from '../../src/together/wire.js';

const output = 'work/together/street', assets = process.argv[2] || 'dist-public';
mkdirSync(output, { recursive: true });
const room = await local({ assets }), robots = [];
let timer, browser;
try {
  browser = await open('about:blank', { w: 1280, h: 720 });
  const { p } = browser;
  p.setDefaultTimeout(90000);
  await p.addInitScript(() => localStorage.setItem('espanavuelo-me', JSON.stringify({ name: 'Anna', person: 'nerina', top: ['jacket', 0], bottom: ['jeans', 0], shoes: ['trainers', 0], helmet: 0 })));
  await p.goto('http://' + room.host + '/?ride', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.LDN?.together && LDN.bike.hero.ready);
  await p.keyboard.press('Enter');
  await p.evaluate(() => {
    LDN.ride(); LDN.A.when('noon'); LDN.go(41.39086, 2.16795, 315); LDN.fly = null;
    LDN.bike.setView(1); LDN.play.lesson.end?.(true);
  });
  await p.waitForTimeout(3500);
  const { x, y, z, yaw } = await p.evaluate(() => LDN.together.self());
  const dx = Math.sin(yaw), dz = -Math.cos(yaw);
  const names = 'Joan Marta Carme Nil Jordi Laia Pau Ada Àlex Pol Lluís Ona Júlia Max Mar Biel Josep Mia Leo Aina Marc Eva Otto Lola Maria Enric Clara Joanet Alba'.split(' ');
  const join = async i => {
    const col = i ? ((i - 1) % 4 - 1.5) * 1.45 : 1.35;
    const row = i ? (Math.floor((i - 1) / 4) + 1) * 3.1 + (i % 2) * .6 : 1.4;
    const person = PEOPLE[(i + 5) % PEOPLE.length], look = packLook({ ...person, person: person.id, top: [person.top[0], (i + 3) % 8] });
    const loc = { x: x + row * dx - col * dz, z: z + row * dz + col * dx };
    const r = new Robot({ host: room.host, ...loc, hello: { v: VERSION, key: crypto.randomUUID(), name: names[i], look } });
    r.start = { ...loc, y, yaw, v: 0, crank: i * .77, way: i ? 'bike' : 'car' };
    robots.push(r);
    await r.seated;
  };
  let start = Infinity;
  timer = setInterval(() => {
    const now = performance.now() / 1000, d = Math.min(9, Math.max(0, (now - start) * 3)), moving = d > 0 && d < 9;
    for (const r of robots) {
      const a = r.start;
      r.tell({ ...a, x: a.x + dx * d, z: a.z + dz * d, v: moving ? 3 : 0, flags: moving ? 2 : 0, crank: a.crank + d, steer: .015 * Math.cos(now * 2 + r.i) });
    }
  }, 100);
  const shot = async name => {
    const image = await p.evaluate(() => new Promise(resolve => {
      const f = LDN.finish, original = f.render;
      f.render = function (...args) {
        f.render = original;
        original.apply(this, args);
        resolve(LDN.renderer.domElement.toDataURL('image/jpeg', .95));
      };
    }));
    writeFileSync(output + '/' + name + '.jpg', Buffer.from(image.split(',')[1], 'base64'));
  };
  await join(0);
  await p.waitForFunction(() => LDN.together.list?.[0]?.way === 'car');
  assert.ok(await p.evaluate(() => !LDN.together.loading && !LDN.together.riders));
  robots[0].start.way = 'bike';
  await p.waitForFunction(() => LDN.together.riders?.active.size === 1);
  await p.waitForTimeout(500);
  await shot('two');
  await Promise.all(names.slice(1).map((_, i) => join(i + 1)));
  await p.waitForFunction(() => LDN.together.riders.visible.length === 29 && LDN.together.riders.active.size === 4);
  await p.waitForFunction(() => LDN.traffic.riders.length === 30 && LDN.traffic.riders[0] === LDN.traffic.bike);
  const first = robots[0].bytes, t = performance.now();
  await p.waitForTimeout(3000);
  console.log('KB/s received by a rider', (robots[0].bytes - first) / (performance.now() - t));
  start = performance.now() / 1000;
  await p.waitForTimeout(750);
  await shot('thirty');
  const results = await p.evaluate(() => {
    const { renderer, scene, camera, sky, together, finish } = LDN;
    const A = together.riders, gl = renderer.getContext(), px = new Uint8Array(4);
    const objects = [A.far.mesh, A.names.mesh, A.bikes, ...Array.from(A.active, r => r.near.hero.root)];
    const flush = () => { renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    const render = () => { renderer.shadowMap.needsUpdate = true; finish.render(scene, camera, sky.exposure); };
    const sample = on => {
      for (const o of objects) o.visible = on;
      render(); flush(); renderer.info.reset(); render();
      const { calls, triangles } = renderer.info.render;
      flush();
      const t = performance.now();
      for (let i = 0; i < 24; i++) render();
      const cpu = (performance.now() - t) / 24;
      flush();
      return { calls, triangles, cpu, ms: (performance.now() - t) / 24 };
    };
    const samples = [false, true, true, false].map(sample);
    for (const o of objects) o.visible = true;
    const t = performance.now();
    for (let i = 0; i < 60; i++) A.step(together.figures, 1 / 60);
    return { samples, update: (performance.now() - t) / 60, far: A.far.mesh.geometry.drawRange.count / 3, gl: gl.getError() };
  });
  console.log(results);
  assert.equal(results.gl, 0);
  assert.ok(results.far > 0);
  clearInterval(timer);
  await Promise.all(robots.map(r => r.leave()));
  await p.waitForFunction(() => {
    const a = LDN.together.riders;
    return LDN.traffic.riders.length === 1 && !a.active.size && !a.visible.length && !a.map.length && !a.street.length && !a.far.mesh.visible && !a.names.mesh.visible && a.fleet.meshes.every(m => !m.visible);
  });
  assert.deepEqual(browser.errors, []);
} finally {
  clearInterval(timer);
  for (const r of robots) if (r.ws.readyState < 2) r.leave();
  await browser?.close();
  room.stop();
}
