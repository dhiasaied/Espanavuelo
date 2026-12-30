/**
 * Pictures of the port in the real game, without the signs of the game: node tools/port/marina-shots.mjs <folder> <name:x,z,height above the street,bearing,pitch,field of view> [...]
 * A name that ends in -night or -golden is taken at that hour, all others at noon.
 */
import fs from 'node:fs';
import path from 'node:path';
import { play } from '../game.mjs';
import { unproject } from '../../src/city.js';

const [folder, ...views] = process.argv.slice(2);
let time = '';
fs.mkdirSync(folder, { recursive: true });
const g = await play({ w: 1500, h: 940 });
const hour = t =>
  g.p.evaluate(t => {
    LDN.ui.saved.time = t;
    LDN.A.weather();
  }, t);
await g.p.evaluate(() => (document.getElementById('ui').style.display = 'none'));
for (const view of views) {
  const [name, numbers] = view.split(':'),
    [x, z, y, yaw, pitch, fov] = numbers.split(',').map(Number),
    [lat, lon] = unproject(x, z),
    wanted = name.match(/-(night|golden)$/)?.[1] || 'noon';
  if (wanted !== time) await hour((time = wanted));
  await g.p.evaluate(async v => {
    LDN.shot(v[0], v[1], v[2], v[3], (v[4] * Math.PI) / 180, v[5]);
    await LDN.there();
  }, [lat, lon, y, yaw, pitch, fov]);
  await g.p.waitForTimeout(1800);
  const file = path.join(folder, name + '.png');
  await g.p.screenshot({ path: file });
  console.log(file, JSON.stringify(await g.p.evaluate(() => ({ calls: LDN.renderer.info.render.calls, triangles: LDN.renderer.info.render.triangles }))));
}
if (g.errors.length) console.log('ERRORS', [...new Set(g.errors)].slice(0, 8));
await g.close();
