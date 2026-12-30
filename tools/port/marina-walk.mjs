/**
 * Walks through the port in the real game and says where a public way is barred or a wall is missing: node tools/port/marina-walk.mjs
 * Every way is a list of [x, z]; a body as wide as a cyclist is pushed along it in steps of 10 cm and may not stray more than 1 m.
 */
import { play } from '../game.mjs';
import { unproject } from '../../src/city.js';

const WAYS = {
  'quay of the Moll de la Barceloneta to the head of pontoon P': [[1424, 900], [1404, 872], [1391.8, 867], [1385, 869.1], [1264, 905.4]],
  'pontoon C of the Club Marítim': [[1052, 1164], [1044.2, 1159.1], [1036.8, 1154.5], [930, 1087.4]],
  'pontoons F and H of the Club Nàutic': [[990, 1253.8], [980.4, 1248], [965, 1238.8], [997, 1177.6]],
  'pontoon A of Marina Vela': [[1470, 2240], [1477.2, 2243.3], [1483.6, 2246.3], [1550, 2277.6]],
  'pontoon B of Marina Vela': [[1440, 2309.6], [1452.4, 2315.2], [1507, 2340.6]],
  'pontoon C of Marina Vela': [[1397, 2404.7], [1409.2, 2410.1], [1440, 2424], [1446, 2425]],
  'Mirador Vela and the roof of the mole': [[1742, 1972.6], [1748, 1972.6], [1754, 1973.3], [1759.2, 1974], [1763, 1976.5], [1762.2, 1984.7], [1761.1, 1991], [1762.8, 1994.8], [1759.5, 2001.5], [1749.5, 2020], [1739.5, 2048], [1723, 2083], [1703, 2126], [1689.5, 2161.5], [1674.8, 2174], [1642.9, 2239.7], [1469.8, 2594.7]],
  'square above the car park': [[1666, 2184], [1650, 2184], [1630, 2168], [1598, 2200]],
  'promenade Joan de Borbó': [[1392, 765], [1440, 900], [1462, 985], [1462, 1050], [1444, 1200]],
  'Rambla de Mar': [[798, 1246], [828, 1265], [856, 1292], [880, 1304], [912.1, 1322.3], [928.7, 1331.3], [945, 1341], [1000, 1373], [1030, 1390]],
  'Moll d’Espanya along the big yachts': [[1140, 730], [1226, 1024], [1249, 1106]],
  'quay in the north': [[1146, 716], [1224, 695], [1320, 754]],
  'fishing pier 2': [[1280, 1389.6], [1268, 1387.2], [1219, 1377.2]],
  'harbour road of Marina Vela': [[1503, 2187], [1585, 2227.5], [1612, 2250], [1598, 2300], [1459.5, 2592]],
  'west mole of Marina Vela': [[1487, 2206], [1362, 2482], [1350, 2518], [1389, 2534]],
  'square to the beach by Hotel W': [[1662, 2140], [1722, 2050], [1738, 1974]],
  'Moll de la Fusta along the water': [[1016, 838], [900, 1024], [806, 1174]],
};
/** Places one must not reach: from the first point straight to the second, which lies in the water. */
const BARS = { 'off pontoon P': [[1330, 885.6], [1326, 872]], 'off pontoon C': [[990, 1125], [985, 1134]], 'off the roof of the mole': [[1564, 2398], [1548, 2390]], 'off the quay': [[1400, 893], [1385, 897]], 'into the blocks': [[1564, 2398], [1590, 2411]] };

const g = await play({ w: 640, h: 400 }),
  problems = [];
const visit = async (x, z) => {
  const [lat, lon] = unproject(x, z);
  await g.p.evaluate(async ([a, b]) => {
    LDN.shot(a, b, 2, 0, 0, 60);
    await LDN.there();
  }, [lat, lon]);
};
const push = points =>
  g.p.evaluate(points => {
    const S = LDN.streets,
      p = { x: points[0][0], z: points[0][1] },
      heights = [];
    let stray = null;
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i],
        from = [p.x, p.z],
        L = Math.hypot(x - from[0], z - from[1]);
      for (let s = 0; s <= L * 1.5 + 6 && Math.hypot(x - p.x, z - p.z) > 0.3; s += 0.1) {
        const d = Math.hypot(x - p.x, z - p.z) || 1;
        p.x += ((x - p.x) / d) * 0.1;
        p.z += ((z - p.z) / d) * 0.1;
        S.resolve(p, 0.42);
        S.bumpPosts(p, 0.3);
        heights.push(S.height(p.x, p.z));
      }
      const left = Math.hypot(x - p.x, z - p.z);
      const round = r => [...S.solid.near(p.x, p.z, r)].map(i => S.side(i)).filter(([a, b, c, d]) => {
          const t = Math.max(0, Math.min(1, ((p.x - a) * (c - a) + (p.z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)));
          return Math.hypot(a + (c - a) * t - p.x, b + (d - b) * t - p.z) < r;
        });
      if (left > 1 && !stray) stray = { walls: round(0.6).map(w => w.map(v => +v.toFixed(1))), posts: S.posts.near(p.x, p.z, 1).filter(q => Math.hypot(q[0] - p.x, q[1] - p.z) < q[2] + 0.5).map(q => q.map(v => +v.toFixed(1))), at: [+p.x.toFixed(1), +p.z.toFixed(1)], towards: points[i], left: +left.toFixed(1) };
    }
    return { stray, end: [+p.x.toFixed(1), +p.z.toFixed(1)], low: Math.min(...heights), high: Math.max(...heights), jump: Math.max(...heights.map((h, i) => (i ? Math.abs(h - heights[i - 1]) : 0))) };
  }, points);
for (const [name, points] of Object.entries(WAYS)) {
  await visit(...points[0]);
  const r = await push(points);
  console.log(r.stray ? 'BARRED' : 'open  ', name, JSON.stringify(r));
  if (r.stray) problems.push(name);
}
for (const [name, [from, to]] of Object.entries(BARS)) {
  await visit(...from);
  const r = await push([from, to]);
  console.log(r.stray ? 'closed' : 'LEAK  ', name, JSON.stringify(r));
  if (!r.stray) problems.push(name);
}
if (g.errors.length) console.log('ERRORS', [...new Set(g.errors)].slice(0, 6));
await g.close();
process.exit(problems.length ? 1 : 0);
