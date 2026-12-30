import fs from 'node:fs'; import path from 'node:path'; import { start } from './game.mjs';
const [url, folder, which = 'all', view = 0, light = 'noon'] = process.argv.slice(2), key = (...L) => L.map(([sec, h]) => ({ sec, h }));
const SCENES = {
  straight: { race: 'granvia', sec: 13, top: 44.5, stop: 10.6 },
  corners: { race: 'sagrada', sec: 15, top: 16.7 },
  second: { race: 'sagrada', sec: 10, top: 16.7, bend: 2 },
  slide: { at: [41.3754, 2.1492, 60], keys: key([2.6, { go: 1 }], [.9, { steer: 1, hold: 1 }], [.8, { steer: 1, go: 1 }], [1.4, { go: 1 }], [.8, { steer: -1, hold: 1 }], [.7, { steer: -1, go: 1 }], [1.2, { go: 1 }]) },
  narrow: { at: [41.3829, 2.1789, 45], street: 7, sec: 9 },
  hit: { at: [41.3893, 2.1640, 135], keys: key([2.2, { go: 1 }], [1.6, { go: .6, steer: 1 }], [1.6, { brake: .3 }]) },
  back: { at: [41.3893, 2.1640, 135], keys: key([1.4, { go: 1 }], [1.6, { brake: 1 }], [2.2, { brake: 1 }], [1.6, { brake: 1, steer: 1 }], [1.6, { go: 1, steer: -1 }]) },
};
const names = which === 'all' ? Object.keys(SCENES) : which.split(',');
if (!folder || names.some(name => !Object.hasOwn(SCENES, name))) throw Error('node tools/drive/camera.mjs URL NEW_FOLDER [scene,...|all] [V presses] [light]');
fs.mkdirSync(folder, { recursive: true });
for (const name of names) fs.mkdirSync(path.join(folder, name));
const G = await start(url, { traffic: 0 }), { p } = G, all = {};
try {
await p.evaluate(l => { LDN.A.when(l); LDN.gps.tiles.ready; LDN.traffic.density = 0; }, light); await p.keyboard.press('KeyN'); await G.secs(5); for (let i = 0; i < +view; i++) await p.keyboard.press('KeyV');
for (const name of names) {
  const s = SCENES[name], dir = path.join(folder, name);
  if (s.race) { await p.evaluate(id => LDN.drive.races.begin(id), s.race); await p.waitForFunction(() => LDN.drive.races.state === 'red' && LDN.drive.races.rivals.length, null, { timeout: 90000 }); await p.evaluate(bend => { const R = LDN.drive.races; window.LINE = R.line; window.PILOT = R.rivals[0].pilot.constructor; let q = R.start;
    if (bend) { let a = LINE[q.at]; for (const b of LINE.slice(q.at)) { if (b.dx * a.dx + b.dz * a.dz > .25) continue; if (!--bend) { const i = LINE.findLastIndex(o => o.m <= b.m - 85), o = LINE[i]; q = { x: o.x, z: o.z, yaw: Math.atan2(o.dx, -o.dz), at: i }; break; } a = b; } }
    R.giveUp(); LDN.drive.stand(q.x, q.z, q.yaw); window.FROM = q.at; }, s.bend); } else { await p.evaluate(at => { LDN.go(...at); LDN.fly = null; }, s.at); }
  await p.evaluate(() => LDN.there()); await G.secs(3.5);
  const r = await p.evaluate(async s => {
    const L = LDN, D = L.drive, S = L.streets, c = D.body, cam = L.camera, own = D.hands, P = cam.position.clone(), pictures = [], log = [], shutter = L.finish.shutter; let t = 0, h = {}, pilot = null, was = null;
    const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), full = q => ({ go: 0, brake: 0, steer: 0, hold: 0, ...q }), sec = s.sec || s.keys.reduce((a, k) => a + k.sec, 0); L.hold(true); L.ui.hint(''); D.hands = () => full(h); L.finish.shutter = () => { shutter.call(L.finish); return Math.min(.85, (L.finish.look.shutter || 8) / 16.67); };
    if (s.race) { pilot = new PILOT(LINE, 1, 0); pilot.start(FROM); pilot.calm = 1e9; }
    let lane = null; if (s.street) { const e = S.nearest(c.x, c.z, 60, s.street).e, o = {}; S.at(e, 2, o); D.stand(o.x, o.z, Math.atan2(o.dx, -o.dz)); lane = { e, o }; }
    const drive = () => {
      if (pilot) { h = pilot.hands(1 / 60, c, []); if (c.v > s.top) { h.go = 0; if (c.v > s.top + .6) h.brake = .5; } if (s.stop && t > s.stop) h = { brake: 1 }; }
      else if (lane) { const q = S.nearest(c.x, c.z, 30, s.street), along = Math.sin(c.yaw) * q.dx - Math.cos(c.yaw) * q.dz < 0 ? -1 : 1, x = q.x + q.dx * along * 7 - c.x, z = q.z + q.dz * along * 7 - c.z; h = { go: c.v < 8 ? .5 : 0, steer: Math.max(-1, Math.min(1, angle(c.yaw, Math.atan2(x, -z)) * 2.4)) }; }
      else { let u = t; for (const k of s.keys) { if (u < k.sec) { h = k.h; return; } u -= k.sec; } h = {}; }
    };
    const walls = () => { let d = 9; for (const i of S.solid.near(cam.position.x, cam.position.z, 4)) { const [a, b, x, z] = S.side(i), ex = x - a, ez = z - b, k = Math.max(0, Math.min(1, ((cam.position.x - a) * ex + (cam.position.z - b) * ez) / (ex * ex + ez * ez || 1))); d = Math.min(d, Math.hypot(cam.position.x - a - ex * k, cam.position.z - b - ez * k)); } return d; };
    for (; t < sec; t += 1 / 60) {
      drive(); L.step(1 / 60, 1 / 60); cam.updateMatrixWorld(); L.finish.render(L.scene, cam, L.sky.exposure);
      const f = cam.getWorldDirection(P.clone()), yaw = Math.atan2(f.x, -f.z), pitch = Math.asin(f.y), at = D.looks.root.position.clone(); at.y += .7; const far = Math.hypot(at.x - cam.position.x, at.z - cam.position.z); at.project(cam);
      const now = { t, v: c.v * 3.6, yaw, pitch, fov: cam.fov, far, x: at.x, y: at.y, roll: Math.asin(Math.max(-1, Math.min(1, P.set(1, 0, 0).applyQuaternion(cam.quaternion).y))), up: cam.position.y - D.looks.root.position.y, wall: walls(), slip: Math.atan2(c.slide, Math.abs(c.v) + .1), spin: c.spin };
      if (was) { now.turn = angle(was.yaw, yaw) * 60; now.nod = (pitch - was.pitch) * 60; } was = now; log.push(now);
      if (t + 1e-6 >= pictures.length / 8) { const o = new OffscreenCanvas(960, 540); o.getContext('2d').drawImage(L.renderer.domElement, 0, 0, 960, 540); pictures.push(o.convertToBlob({ type: 'image/jpeg', quality: .9 })); await new Promise(r => setTimeout(r, 0)); }
    }
    const gl = L.renderer.getContext(), unlinked = L.renderer.info.programs.filter(q => q.isReady() && !gl.getProgramParameter(q.program, gl.LINK_STATUS)).map(q => q.name);
    D.hands = own; L.finish.shutter = shutter; L.hold(false); window.PICTURES = pictures; return { log, n: pictures.length, unlinked };
  }, s);
  for (let i = 0; i < r.n; i += 20) (await p.evaluate(async i => Promise.all(PICTURES.slice(i, i + 20).map(async b => { const u = new Uint8Array(await (await b).arrayBuffer()); let t = ''; for (let q = 0; q < u.length; q += 8192) t += String.fromCharCode(...u.subarray(q, q + 8192)); return btoa(t); })), i)).forEach((b, k) => fs.writeFileSync(path.join(dir, String(i + k).padStart(3, '0') + '.jpg'), Buffer.from(b, 'base64')));
  fs.writeFileSync(path.join(dir, 'log.json'), JSON.stringify(r.log)); const Q = r.log.slice(1), D = 57.296, sort = f => Q.map(f).sort((a, b) => a - b), at = (L, k) => L[Math.min(L.length - 1, Math.floor(L.length * k))], span = k => { const L = sort(q => q[k]); return [L[0], at(L, .5), L.at(-1)].map(v => +v.toFixed(2)); };
  const turn = sort(q => Math.abs(q.turn) * D), nod = sort(q => Math.abs(q.nod) * D), jerk = Q.slice(1).map((q, i) => Math.abs(q.turn - Q[i].turn) * 60 * D).sort((a, b) => a - b);
  all[name] = { kmh: span('v'), 'car across': span('x'), 'car up': span('y'), metres: span('far'), height: span('up'), lens: span('fov'), 'turns deg/s 95%, most': [at(turn, .95), turn.at(-1)].map(v => +v.toFixed(0)), 'nods 95%, most': [at(nod, .95), nod.at(-1)].map(v => +v.toFixed(0)), 'turning changes deg/s2 95%': +at(jerk, .95).toFixed(0), 'tilt deg': +(Math.max(...Q.map(q => Math.abs(q.roll))) * D).toFixed(1), 'nearest wall': +Math.min(...Q.map(q => q.wall)).toFixed(2) };
  all[name].unlinked = r.unlinked.length; console.log(name, JSON.stringify(all[name]));
  if (r.unlinked.length) throw Error(`Unlinked shaders: ${r.unlinked.join(', ')}`);
}
fs.writeFileSync(path.join(folder, 'numbers.json'), JSON.stringify(all, null, 1));
const bad = G.errors(); if (bad.length) throw Error(bad.join('\n'));
} finally { await G.close(); }
