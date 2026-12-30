import fs from 'node:fs';
import path from 'node:path';
import { play } from '../game.mjs';
import { unproject } from '../../src/city.js';

const views = {
  city: [0, -180, 2, 135, 0, 58],
  castle: [-255, 2682, 23, 154, -9, 43],
  lookout: [-271, 2752, 8, 113, -10, 39],
  adossat: [653, 3288, 1.65, 213, 18, 68],
  helix: [367, 3876, 1.68, 214, 17, 67],
  msc: [96, 4845, 1.68, 201, 19, 65],
  approach: [853, 2408, 22.1, 115.75, 0, 62],
  channel: [1033, 2267, 5, 204, 3, 50],
  panorama: [-317, 4660, 167, 26, -13, 39],
  wtc: [632, 1600, 5, 107, 3, 54],
  bridge: [1054, 2250, 47, 207, -9, 43],
  barceloneta: [1824, 1994, 3, 224, 0, 28],
  hotel: [1642, 2070, 80, 219, -4, 27],
  rooftop: [1526.4, 1926.1, 21.3, 213, -1, 26],
  sud: [130, 3613, 2, 192, 16, 68],
  morrot: [-58, 2829, 4, 238, -3, 58, 43200],
  crossing: [81, 2829, 3, 304, -3, 57, 43244],
  barrier: [135, 2796, 2, 240, 0, 55, 43256],
  potash: [-1425, 4466, 5, 306, -3, 53, 43200],
  autometro: [-2398, 5929, 6, 233, -4, 60, 43200],
  canTunis: [-2430, 4397, 8, 303, -6, 45, 43200],
  boom: [-33, 3862, 2, 136, 35, 75, 43237],
  apm: [41, 3720, 112, 195, -14, 51, 43237],
  aprons: [-82, 4124, 78, 3, -9, 52, 43211],
  floodlit: [-33, 3862, 2, 136, 35, 75, 79237],
  ferry: [528, 2115, 7, 33, 2, 63],
  aerial: [-600, 5250, 7361.22, 0, -90, 60],
  landing: [600, 1653, 4.5, 171, 10, 65],
  ramp: [649, 1661, 13, 226, -6, 60],
  terminal: [498, 2363, 10, 209, 1, 53],
  best: [-2011, 8305, 187, 163, -16, 49],
  south: [-1220, 6070, 155, 194, -11, 48],
  transit: [792, 2382, 33, 115, -3, 33, 63275],
  north: [750, 2650, 2165, 0, -90, 60],
  depart: [1248, 1936, 53, 221, -6, 49, 63085],
  wtcBay: [1073, 1986, 50, 322, -11, 45],
  sunset: [-230, 2682, 20, 118, -9, 40, 61080],
  opening: [1054, 2250, 47, 207, -9, 43, 63275],
  night: [-255, 2682, 23, 154, -9, 43, 79200],
  balconies: [96, 4845, 1.68, 201, 19, 65, 79200],
  princep: [-1718, 5196, 12, 334, -9, 54],
  forklift: [-1772, 5404, 2.1, 219, -4, 53, 43224],
  winch: [-6, 3790, 40, 176, -6, 51, 43237],
  queue: [68, 2803, 1.72, 224, 2, 63, 43244],
  shunter: [95, 2836, 2.4, 321, 1, 53, 43252],
  under: [1, 3854, 1.65, 218, 27, 72, 43247],
  viewAPM: [-202, 4523, 143, 17, -14, 44],
  commuter: [854, 2409, 22.1, 115.75, 0, 62, 63275],
};

const [tag, ...names] = process.argv.slice(2);
const out = path.resolve('work/harbour', tag);
fs.mkdirSync(out, { recursive: true });
const game = await play({ w: 1440, h: 810, saved: { quality: 'high', clock: 'noon', blur: 0 } });
try {
  const { p } = game;
  await p.evaluate(async () => {
    document.getElementById('ui').style.display = 'none';
    const clock = await import('/src/transit/clock.js');
    clock.hold();
    window.hourAt = seconds => {
      clock.at('20261227', seconds);
      LDN.play.day.look(true);
      LDN.sky.set(LDN.play.day.key, 0);
    };
    LDN.A.quality('high');
  });
  for (const name of names.length ? names : Object.keys(views)) {
    const [x, z, y, yaw, pitch, fov, time = 45000] = views[name];
    const stats = await p.evaluate(async ({ shot, time, name }) => {
      const L = LDN;
      window.hourAt(time);
      L.shot(...shot);
      await L.there();
      const frame = () => new Promise(requestAnimationFrame);
      for (let i = 0; i < 16; ++i) await frame();
      await L.harbour?.ready;
      const intervals = [];
      let previous = await frame();
      const count = ['castle', 'city', 'adossat', 'sud'].includes(name) ? 75 : 12;
      for (let i = 0; i < count; ++i) {
        L.camera.position.x = shot[2] > 1000 ? L.camera.position.x : L.camera.position.x + Math.cos(i * Math.PI * 2 / count) * .075;
        const t = await frame();
        intervals.push(t - previous);
        previous = t;
      }
      intervals.sort((a, b) => a - b);
      const { calls, triangles } = L.renderer.info.render;
      return { calls, triangles, frames: count, mean: +(intervals.reduce((a, b) => a + b) / count).toFixed(2), median: +intervals[count >> 1].toFixed(2), p95: +intervals[Math.floor(count * .95)].toFixed(2) };
    }, { shot: [...unproject(x, z), y, yaw, pitch * Math.PI / 180, fov], time, name });
    await p.screenshot({ path: path.join(out, `${name}.png`) });
    fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify(stats));
    console.log(name, JSON.stringify(stats));
  }
  if (game.errors.length) {
    console.error([...new Set(game.errors)].slice(0, 6));
    process.exitCode = 1;
  }
} finally {
  await game.close();
}
