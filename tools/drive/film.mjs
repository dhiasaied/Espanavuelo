// A short film of the car: node tools/drive/film.mjs <url> <folder> [seconds]. Plays the scenes below with real keys and keeps every second picture; list.txt there is for ffmpeg -f concat.
import fs from 'node:fs'; import path from 'node:path'; import { start } from './game.mjs';
const [url, folder, only] = process.argv.slice(2), SCENES = {
  street: { at: [41.3925, 2.1618, 135], light: 'golden', keys: [[['KeyW'], 5.2], [['KeyS'], 1.1], [['KeyW', 'KeyD'], .55], [['KeyW'], 1.2]] },
  slide: { at: [41.3754, 2.1492, 60], light: 'noon', keys: [[['KeyW'], 2.6], [['KeyD', 'Space'], .9], [['KeyD', 'KeyW'], .8], [['KeyW'], 1.4], [['KeyA', 'Space'], .8], [['KeyA', 'KeyW'], .7], [['KeyW'], 1.2]] },
  seat: { at: [41.3897, 2.1690, 225], light: 'noon', view: true, keys: [[['KeyW'], 4], [['KeyS'], .8], [['KeyA', 'KeyW'], .7], [['KeyW'], 2.4]] },
  night: { at: [41.3990, 2.1700, 135], light: 'night', keys: [[['KeyW'], 5], [['KeyA', 'KeyW'], .35], [['KeyW'], 2]] },
};
for (const [name, s] of Object.entries(SCENES)) {
  if (only && !only.split(',').includes(name)) continue; const G = await start(url, { at: s.at }), { p } = G, dir = path.join(folder, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  await p.evaluate(l => LDN.A.when(l), s.light); await p.keyboard.press('KeyN'); await G.secs(4); if (s.view) await p.keyboard.press('KeyV'); await G.secs(1.5);
  await p.evaluate(() => { LDN.ui.hint(''); const F = LDN.finish, was = F.render.bind(F); let n = 0; window.FILM = []; F.render = (...a) => { was(...a); if (window.ROLL && n++ % 2 === 0) { const o = new OffscreenCanvas(960, 540); o.getContext('2d').drawImage(LDN.renderer.domElement, 0, 0, 960, 540); FILM.push([performance.now(), o.convertToBlob({ type: 'image/jpeg', quality: .92 })]); } }; window.ROLL = true; });
  await G.secs(.5); for (const [keys, sec] of s.keys) { await G.hold(...keys); await G.secs(sec); } await G.free(); await p.evaluate(() => { window.ROLL = false; }); const times = await p.evaluate(() => FILM.map(f => f[0]));
  for (let i = 0; i < times.length; i += 40) (await p.evaluate(async i => Promise.all(FILM.slice(i, i + 40).map(async ([, b]) => { const u = new Uint8Array(await (await b).arrayBuffer()); let t = ''; for (let q = 0; q < u.length; q += 8192) t += String.fromCharCode(...u.subarray(q, q + 8192)); return btoa(t); })), i)).forEach((b, k) => fs.writeFileSync(path.join(dir, String(i + k).padStart(5, '0') + '.jpg'), Buffer.from(b, 'base64')));
  fs.writeFileSync(path.join(dir, 'list.txt'), times.map((t, i) => `file '${String(i).padStart(5, '0')}.jpg'\nduration ${((times[i + 1] ?? t + 33) - t) / 1000}`).join('\n')); console.log(name, times.length, 'pictures', await G.state(), G.errors()); await G.close();
}
process.exit();
