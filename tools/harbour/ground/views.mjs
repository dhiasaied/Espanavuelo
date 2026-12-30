import path from 'node:path';
import { play } from '../../game.mjs';
import { unproject } from '../../../src/city.js';

const views = {
  wtc: [802, 1730, 2, 119, -9],
  adossat: [776, 3020, 2, 205, -9],
  ponent: [646, 2488, 3.2, 292, -13],
  costa: [368, 2622, 11, 34, -22],
  escullera: [340, 4461, 2.2, 189, -7],
  armour: [423, 4350, 18, 194, -18],
  tip: [210, 7708, 3.2, 165, -6],
  morrot: [228, 2325, 2.4, 210, -7],
  yard: [84, 2791, 23, 24, -23],
  sud: [-26, 3936, 2, 26, -8],
  tunis: [-3975, 4995, 9, 69, -11],
  energia: [-1436, 5630, 12, 208, -18],
  princep: [-1662, 5180, 20, 7, -18],
  prat: [-1380, 7660, 128, 208, -13],
  apron: [777, 3020, 1.65, 205.93, -14],
  lots: [-1660, 5238, 11, 349, -13],
  bank: [1054, 2250, 47, 207, -9],
  bankClose: [1034, 2405, 16, 160, -11],
  crossing: [135, 2796, 3, 224, -8],
  gates: [348, 2520, 3, 29, -7],
};
const [dir, ...shots] = process.argv.slice(2);
const g = await play({ w: 1080, h: 630 });
try {
  await g.p.evaluate(async () => {
    const { createGround } = await import('/src/harbour/ground/index.js');
    const layout = await (await fetch('/data/harbour/layout.json')).json();
    window.portGround = createGround({ layout, scene: LDN.scene, streets: LDN.streets });
    const style = document.createElement('style');
    LDN.renderer.domElement.classList.add('ground-capture');
    style.textContent = 'body * {visibility:hidden!important} body canvas.ground-capture {visibility:visible!important}';
    document.head.append(style);
  });
  for (const name of shots) {
    const [x, z, y, yaw, pitch] = views[name];
    const probe = await g.p.evaluate(async ([x, z, lat, lon, y, yaw, pitch]) => {
      LDN.shot(lat, lon, y, yaw, pitch * Math.PI / 180, 62);
      for (let i = 0; i < 90; i++) portGround.update({ x, z });
      await LDN.there();
      const route = [], b = yaw * Math.PI / 180;
      for (let d = 0; d < 40; d++) {
        const p = { x: x + Math.sin(b) * d, z: z - Math.cos(b) * d };
        if (LDN.streets.resolve(p, 1)) route.push(d);
      }
      return route.length;
    }, [x, z, ...unproject(x, z), y, yaw, pitch]);
    await g.p.waitForTimeout(740);
    await g.p.screenshot({ path: path.join(dir, name + '.jpg'), quality: 90 });
    console.log(name, probe, 'wall hits / 40 m', await g.p.evaluate(() => LDN.scene.getObjectByName('Harbour ground').children.reduce((n, o) => n + o.count, 0)), 'instances');
  }
  await g.p.evaluate(() => portGround.dispose());
  if (g.errors.length) console.log(g.errors.slice(0, 3));
} finally { await g.close(); }
