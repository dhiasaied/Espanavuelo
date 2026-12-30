import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * How long a frame takes, at the port and elsewhere: node tools/port/pace.mjs out.json [--tree folder]
 * Each frame is drawn to the end before the next begins, so the time holds both the processor's and the graphics card's part.
 * --tree measures the game of another checkout, to compare before and after.
 */
const PLACES = {
  'Passeig de Joan de Borbó': [41.37800, 2.18800, 1.7, 240, -2, 62], 'Palau de Mar': [41.38010, 2.18560, 1.7, 200, -2, 62],
  'Moll d\'Espanya': [41.37665, 2.18330, 1.7, 80, -2, 58], 'Marina Vela': [41.36700, 2.18830, 1.7, 215, -2, 62], 'Harbour mouth': [41.36480, 2.18760, 6, 350, -2, 60],
  'Port from the air': [41.36800, 2.19050, 300, 330, -25, 55], 'Eixample': [41.4036, 2.1764, 1.7, 45, 0, 62], 'La Rambla': [41.38174, 2.17255, 1.7, 147, 0, 62], 'Carmel': [41.4193, 2.1617, 1.7, 145, 0, 62],
};
const args = process.argv.slice(2), at = args.indexOf('--tree'), tree = at < 0 ? path.resolve(import.meta.dirname, '../..') : path.resolve(args.splice(at, 2)[1]);
const [out = 'work/port/pace.json'] = args;
const { play } = await import(pathToFileURL(path.join(tree, 'tools/game.mjs')));
const game = await play({ w: 1600, h: 900, wait: 280000 }), { p } = game;
const results = {};
await p.evaluate(() => { LDN.A.quality('high'); LDN.renderer.info.autoReset = false; });
for (const [name, view] of Object.entries(PLACES)) {
  results[name] = await p.evaluate(async ([lat, lon, y, bearing, pitch, fov]) => {
    const look = () => LDN.shot(lat, lon, y, bearing, pitch * Math.PI / 180, fov), wait = ms => new Promise(done => setTimeout(done, ms));
    look();
    await LDN.there();
    look();
    await wait(6000);
    LDN.hold(true);
    await wait(200);
    const { renderer, finish, scene, camera, sky } = LDN, gl = renderer.getContext(), dot = new Uint8Array(4), times = [];
    const draw = () => {
      renderer.info.reset();
      finish.render(scene, camera, sky.exposure);
      renderer.setRenderTarget(null);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
    };
    for (let i = 0; i < 70; i++) {
      const start = performance.now();
      draw();
      if (i >= 10) times.push(performance.now() - start);
    }
    const { calls, triangles } = renderer.info.render;
    LDN.hold(false);
    times.sort((a, b) => a - b);
    return { ms: +times[30].toFixed(2), slow: +times[56].toFixed(2), draws: calls, triangles };
  }, view);
  console.log(name.padEnd(26), JSON.stringify(results[name]));
}
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ tree: path.basename(tree), made: new Date().toISOString(), results }, null, 1));
if (game.errors.length) console.log('ERRORS', [...new Set(game.errors)].slice(0, 6));
await game.close();
