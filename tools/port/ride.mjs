import { play } from '../game.mjs';
import { ROOT } from '../serve.mjs';
import { unproject } from '../../src/city.js';
import { waterOf } from './water.mjs';

/** Rides and drives along the waterfront in the real game: node tools/port/ride.mjs. Every way is followed with the game's own keys, by bicycle and by car; then both steer at the water, where they must be stopped. Ends with 1 when a way is barred or somebody gets wet. */
const WAYS = {
  'promenade Joan de Borbó': [[1423.3, 870], [1453, 939.7], [1455.5, 985.6], [1458.5, 1049.7], [1440.5, 1189.4]],
  'harbour road of Marina Vela': [[1504.8, 2183.4], [1587.5, 2223.2], [1614, 2252], [1615.5, 2268.1], [1600, 2300], [1530.4, 2443.2]],
  'west mole of Marina Vela': [[1488.8, 2206.8], [1365.9, 2476.4]],
  'Moll d’Espanya along the big yachts': [[1157.1, 790.9], [1177.1, 857.9], [1189.7, 906.2], [1224.1, 1024.5]],
  'Moll de la Fusta along the water': [[1010.4, 848.3], [956.7, 936.1], [903.8, 1026.4], [845.9, 1121.8]],
};
const EDGES = { 'Moll de la Fusta': [[905, 992], [936, 1010.6]], 'Moll d’Espanya': [[1217.5, 1010], [1238, 1004]], 'Marina Vela': [[1599, 2312.5], [1570, 2298.5]] };
const LOST = 9, WIDE = { bicycle: 5, car: 7 };

const water = await waterOf(ROOT), game = await play({ w: 640, h: 400 }), { p } = game, wrong = [];
await p.evaluate(() => { LDN.A.quality('low'); LDN.A.traffic(0); LDN.traffic.clear(); LDN.traffic.people.clear?.(); });

async function go(vehicle, points, seconds, blind = false) {
  const [[x, z], next] = points, [lat, lon] = unproject(x, z);
  return p.evaluate(async ({ vehicle, points, lat, lon, yaw, seconds, wide, lost, blind }) => {
    LDN.go(lat, lon, yaw * 180 / Math.PI);
    LDN.fly = null;
    await LDN.there();
    const B = LDN.bike, K = LDN.K, body = LDN.drive.body, [x, z] = points[0];
    if (vehicle === 'car') LDN.drive.stand(x, z, yaw); else B.place(x, z, yaw);
    let k = 1, time = 0, off = 0, still = 0, far = 0;
    const last = [x, z];
    while (time < seconds && k < points.length) {
      const [a, b] = points[k], dx = a - B.pos.x, dz = b - B.pos.z, away = Math.hypot(dx, dz);
      if (away < wide) { k++; continue; }
      const [c, d] = points[k - 1], long = Math.hypot(a - c, b - d);
      const back = Math.max(0, away - 10) / long, aim = Math.atan2(dx - back * (a - c), back * (b - d) - dz);
      const error = aim - B.yaw - (vehicle === 'car' ? body.spin * .18 : 0), turn = Math.atan2(Math.sin(error), Math.cos(error)), speed = Math.abs(B.v);
      Object.assign(K, { go: speed < (Math.abs(turn) > .3 ? 3 : 6), brake: speed > 7.5, left: !blind && turn < -.025, right: !blind && turn > .025 });
      LDN.step(.1);
      time += .1;
      off = Math.max(off, Math.abs((B.pos.x - c) * (b - d) - (B.pos.z - d) * (a - c)) / long);
      still = Math.hypot(B.pos.x - last[0], B.pos.z - last[1]) < .02 ? still + .1 : 0;
      far += Math.hypot(B.pos.x - last[0], B.pos.z - last[1]);
      [last[0], last[1]] = [B.pos.x, B.pos.z];
      if (still > 4 || off > lost) break;
    }
    for (const key of ['go', 'brake', 'left', 'right']) K[key] = false;
    return { reached: k === points.length, at: [+B.pos.x.toFixed(1), +B.pos.z.toFixed(1)], time: +time.toFixed(0), off: +off.toFixed(1), far: +far.toFixed(0), driving: LDN.drive.on };
  }, { vehicle, points, lat, lon, yaw: Math.atan2(next[0] - x, z - next[1]), seconds, wide: WIDE[vehicle], lost: LOST, blind });
}

for (const vehicle of ['bicycle', 'car']) {
  if (vehicle === 'car') {
    await p.keyboard.press('KeyN');
    await p.waitForFunction(() => LDN.drive.on, null, { timeout: 60000 });
  }
  for (const [name, points] of Object.entries(WAYS)) {
    const r = await go(vehicle, points, 120), ok = r.reached && r.driving === (vehicle === 'car');
    console.log(ok ? 'ok ' : 'BAD', vehicle.padEnd(8), name, JSON.stringify(r));
    if (!ok) wrong.push(`${vehicle}: ${name}`);
  }
  for (const [name, points] of Object.entries(EDGES)) {
    const r = await go(vehicle, points, 12, true), [x, z] = r.at, [[a, b], [c, d]] = points;
    const near = 4 / Math.hypot(c - a, d - b);
    const ok = r.driving === (vehicle === 'car') && !r.reached && r.far >= 4 && !water(x, z) && water(x + (c - a) * near, z + (d - b) * near);
    console.log(ok ? 'ok ' : 'BAD', vehicle.padEnd(8), `stopped at the water, ${name}`, JSON.stringify(r));
    if (!ok) wrong.push(`${vehicle}: did not stop at the edge of ${name}`);
  }
}
if (game.errors.length) wrong.push(...new Set(game.errors.slice(0, 3)));
console.log(wrong.length ? `BAD\n${wrong.join('\n')}` : 'the waterfront is open by bicycle and by car, and the water is not');
await game.close();
process.exit(wrong.length ? 1 : 0);
