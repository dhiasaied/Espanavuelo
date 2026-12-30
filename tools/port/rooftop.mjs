import fs from 'node:fs';
import path from 'node:path';
import { play } from '../game.mjs';
import { toWorld } from '../../src/norrsken/entrance.js';
import { revolve } from '../../src/norrsken/plan.js';

/** The port as she sees it who stands in Norrsken House: floor, x and z in metres of the house, bearing in its frame (130 looks at the marina), pitch, in degrees. */
const VIEWS = { marina: [5, 62, 25.6, 130, -6], port: [5, 62, 25.6, 161, -5], hotel: [5, 87, 16, 43, 29], sea: [5, 44, 3, 0, -4], club: [4, 43, 25.6, 142, -4], office: [2, 44, 24, 143, -4] };

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i < 0 ? fallback : args.splice(i, 2)[1];
};
const out = option('out', 'work/port'), hours = option('time', 'noon').split(',');
const [tag = 'rooftop', ...wanted] = args, folder = path.join(path.resolve(out), tag);
fs.mkdirSync(folder, { recursive: true });
const game = await play({ w: 1600, h: 900, wait: 280000 }), { p } = game;
await p.waitForFunction(() => LDN.below?.norrsken, null, { timeout: 90000 });
const [x, z] = toWorld(revolve.x, revolve.z + 2.45);
await p.evaluate(async ([x, z]) => {
  LDN.A.quality('high');
  document.getElementById('ui').style.display = 'none';
  await LDN.A.to(x, z, 0);
  LDN.fly = null;
  if (!LDN.foot.active) LDN.foot.leave('drop');
  await LDN.there();
}, [x, z]);
await p.waitForFunction(([x, z]) => {
  const house = LDN.below.norrsken;
  if (!house.on && !house.busy) {
    LDN.foot.pos.x = x;
    LDN.foot.pos.z = z;
    house.enter();
  }
  return house.on;
}, [x, z], { timeout: 90000, polling: 700 });
for (const hour of hours) {
  await p.evaluate(hour => LDN.sky.set(hour, 0), hour);
  for (const [name, [floor, x, z, bearing, pitch]] of Object.entries(VIEWS).filter(([name]) => !wanted.length || wanted.includes(name))) {
    await p.evaluate(([floor, x, z, yaw, pitch, firstPerson]) => {
      const house = LDN.below.norrsken;
      house.stand(floor, x, z, yaw);
      LDN.foot.view = firstPerson ? 0 : 1;
      LDN.I.looking = true;
      LDN.bike.camPitch = (pitch + (firstPerson ? .04 : .14)) / .8;
    }, [floor, x, z, bearing * Math.PI / 180, pitch * Math.PI / 180, floor !== 5 || name === 'hotel']);
    await p.waitForTimeout(3000);
    const file = path.join(folder, `${name}-${hour}.png`);
    await p.screenshot({ path: file });
    console.log(file, await p.evaluate(() => `${LDN.renderer.info.render.calls} draws, ${(LDN.renderer.info.render.triangles / 1e6).toFixed(2)}M triangles, floor ${LDN.below.norrsken.id}`));
  }
}
if (game.errors.length) console.log('ERRORS', [...new Set(game.errors)].slice(0, 8));
await game.close();
