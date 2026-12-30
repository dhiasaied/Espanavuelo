import { play } from '../game.mjs';
import { unproject } from '../../src/city.js';

const routes = {
  centre: [0, -180, 2, 135, 0, 58, 60, 60],
  castle: [-255, 2682, 23, 135, -9, 43, -12, 14, 52],
  adossat: [653, 3288, 1.65, 213, 18, 68, -28, 57],
  sud: [-6, 3790, 40, 176, -6, 51, -29, 59],
};
const game = await play({ w: 1440, h: 810, saved: { quality: 'high', clock: 'noon', blur: 0 } });
try {
  for (const [name, [x, z, y, yaw, pitch, fov, dx, dz, pan = 0]] of Object.entries(routes)) {
    const result = await game.p.evaluate(async ({ shot, dx, dz, pan }) => {
      const L = LDN, clock = await import('/src/transit/clock.js');
      L.A.quality('high');
      clock.hold();
      clock.at('20261227', 45000);
      L.play.day.look(true);
      L.sky.set(L.play.day.key, 0);
      L.shot(...shot);
      await L.there();
      const frame = () => new Promise(requestAnimationFrame);
      for (let i = 0; i < 10; i++) await frame();
      await L.harbour?.ready;
      for (let i = 0; i < 45; i++) await frame();
      const { camera } = L, start = camera.position.clone(), yaw = camera.rotation.y;
      const ms = [], draws = [], tris = [];
      let previous = await frame();
      for (let i = 0; i < 180; i++) {
        const t = i / 179;
        camera.position.x = start.x + t * dx;
        camera.position.z = start.z + t * dz;
        camera.rotation.y = yaw - t * pan * Math.PI / 180;
        const now = await frame();
        ms.push(now - previous);
        previous = now;
        draws.push(L.renderer.info.render.calls);
        tris.push(L.renderer.info.render.triangles);
      }
      const mean = values => +(values.reduce((sum, v) => sum + v) / values.length).toFixed(2);
      ms.sort((a, b) => a - b);
      return { samples: ms.length, ms: mean(ms), p95: +ms[171].toFixed(2), over20: ms.filter(t => t > 20).length, calls: mean(draws), triangles: mean(tris), maxTriangles: Math.max(...tris) };
    }, { shot: [...unproject(x, z), y, yaw, pitch * Math.PI / 180, fov], dx, dz, pan });
    console.log(name, JSON.stringify(result));
  }
  if (game.errors.length) throw Error(game.errors.join('\n'));
} finally {
  await game.close();
}
