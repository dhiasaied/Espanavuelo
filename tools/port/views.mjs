import fs from 'node:fs';
import path from 'node:path';
import { play } from '../game.mjs';
import { unproject } from '../../src/city.js';

/** The ten places from which the port is judged: eye and target in world metres (x east, y up, z south), field of view in degrees. */
export const VIEWS = {
  borbo: [[1441, 1.75, 1092], [1395, 4, 1190], 62],
  palau: [[1236, 1.75, 838], [1330, 9, 690], 58],
  pontoons: [[1372, 1.75, 872], [1330, 2, 930], 62],
  yacht: [[1400, 1.75, 1010], [1245, 9, 1040], 50],
  sailing: [[985, 1.75, 1035], [900, 4, 1120], 60],
  vela: [[1604, 3.2, 2265], [1480, 4, 2480], 62],
  rooftop: [[1573, 22, 2026], [1490, 0, 2420], 58],
  mouth: [[1335, 7, 2790], [1600, 30, 2130], 52],
  aerial: [[1640, 300, 1900], [1190, 0, 1010], 52],
  overhead: [[1230, 1500, 1390], [1230, 0, 1389], 46],
};
const HOURS = { day: 'noon', golden: 'golden', night: 'night' };

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i < 0 ? fallback : args.splice(i, 2)[1];
};
const width = +option('w', 1600), height = +option('h', 900), out = option('out', 'work/port');
const hours = option('time', 'day').split(',');
const extra = [];
for (let camera; (camera = option('cam')); ) {
  const [places, fov = 60] = camera.split('@');
  extra.push([...places.split('>').map(place => place.split(',').map(Number)), +fov]);
}
/** Latitude, longitude, height, bearing, pitch and field of view, as LDN.shot wants them. */
const aim = ([[x, y, z], [a, b, c], fov]) => [...unproject(x, z), y, Math.atan2(a - x, z - c) * 180 / Math.PI, Math.atan2(b - y, Math.hypot(a - x, c - z)), fov];
const [tag = 'now', ...wanted] = args;
const views = extra.length
  ? Object.fromEntries(extra.map((view, i) => ['cam' + (i + 1), view]))
  : Object.fromEntries(Object.entries(VIEWS).filter(([name]) => !wanted.length || wanted.includes(name)));

const folder = path.join(path.resolve(out), tag);
fs.mkdirSync(folder, { recursive: true });
const game = await play({ w: width, h: height, wait: 280000 });
await game.p.evaluate(() => {
  LDN.A.quality('high');
  document.getElementById('ui').style.display = 'none';
});
for (const hour of hours) {
  await game.p.evaluate(time => {
    LDN.ui.saved.time = time;
    LDN.ui.saved.rain = 0;
    LDN.A.weather();
  }, HOURS[hour] ?? hour);
  for (const [name, view] of Object.entries(views)) {
    const cost = await game.p.evaluate(async ([lat, lon, y, bearing, pitch, fov]) => {
      LDN.shot(lat, lon, y, bearing, pitch, fov);
      await LDN.there();
      LDN.shot(lat, lon, y, bearing, pitch, fov);
      await new Promise(done => setTimeout(done, 2500));
      const { calls, triangles } = LDN.renderer.info.render;
      return `${calls} draws, ${(triangles / 1e6).toFixed(2)}M triangles`;
    }, aim(view));
    const file = path.join(folder, `${name}-${hour}.png`);
    await game.p.screenshot({ path: file });
    console.log(file, cost);
  }
}
if (game.errors.length) console.log('ERRORS', [...new Set(game.errors)].slice(0, 8));
await game.close();
