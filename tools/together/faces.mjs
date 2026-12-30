// The small round pictures to choose from: node tools/together/faces.mjs writes public/cover/people.webp, everybody of src/together/people.js in a row, each in the jacket they come in.
import path from 'node:path'; import sharp from 'sharp'; import { stage } from '../hero.mjs'; import { ROOT } from '../serve.mjs'; import { PEOPLE, CLOTHES } from '../../src/together/people.js';
const S = 512, TILE = 144, g = await stage('play'), T = [];
await g.p.evaluate(() => { ST.time('morning'); ST.ground.visible = ST.wall.visible = false; });
for (const p of PEOPLE) {
  await g.p.evaluate(async o => { await ST.become(o); ST.smile(.72, { look: [-.12, 0] }); }, { person: p.id, ...Object.fromEntries(CLOTHES.map(([k, , , colours]) => [k, [p[k][0], colours[p[k][1]][1]]])), helmet: null });
  const big = p.id === 'fp2' || p.id === 'sm3', d = big ? 1.42 : 1.16, y = big ? 1.655 : 1.645, a = -.34, shot = v => g.p.evaluate(v => ST.view(v), v), v = { from: [Math.sin(a) * d, y - .10, -Math.cos(a) * d], to: [0, y, -.01], fov: 15.5, w: S, h: S, sun: -.95 }; await shot(v); T.push(await sharp(Buffer.from((await shot(v)).split(',')[1], 'base64')).resize(TILE, TILE, { kernel: 'lanczos3' }).toBuffer());
}
const f = path.join(ROOT, 'public/cover/people.webp'), o = await sharp({ create: { width: TILE * T.length, height: TILE, channels: 3, background: '#cfdbe2' } }).composite(T.map((input, i) => ({ input, left: i * TILE, top: 0 }))).webp({ quality: 82, effort: 6, smartSubsample: true }).toFile(f); console.log(path.relative(ROOT, f), o.width, (o.size / 1024).toFixed(0) + ' kB'); if (g.errors.length) console.log(g.errors.slice(0, 3)); await g.close(); process.exit();
