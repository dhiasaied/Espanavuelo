import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { play } from '../game.mjs';
import { unproject } from '../../src/city.js';

const shots = {
  skyline: [84, 45000, 4, [-255, 2682, 23, 144, -8, 41], [-255, 2682, 23, 159, -10, 39]],
  adossat: [76, 45310, 4, [96, 4845, 1.68, 201, 15, 65], [94, 4857, 1.68, 214, 27, 62]],
  crossing: [110, 43227, 85, [81, 2829, 3, 304, -3, 57], [78, 2831, 3, 298, -2, 55]],
  lift: [120, 43211, 120, [-6, 3790, 40, 176, -6, 51], [0, 3796, 42, 180, -5, 50]],
  sail: [96, 63234, 79, [1061, 2233, 64, 207, -11, 46], [1042, 2242, 58, 206, -10, 43]],
  lights: [72, 79200, 5, [-255, 2682, 23, 146, -7, 35], [-255, 2682, 23, 157, -6, 33]],
  shunt: [181, 43154, 600, [88, 3002, 105, 350, -24, 55], [88, 3002, 105, 350, -24, 55]],
};
const dir = 'work/harbour/film';
fs.mkdirSync(dir, { recursive: true });
const ids = process.argv.slice(2);
const movie = id => path.join(dir, id + '.mp4');
function encode(...args) {
  const r = spawnSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
  if (r.status !== 0) throw r.error ?? Error(`ffmpeg exited ${r.status}`);
}
if (ids[0] === 'join') {
  const list = path.join(dir, 'clips.txt');
  fs.writeFileSync(list, Object.keys(shots).filter(k => k !== 'shunt').map(k => `file '${k}.mp4'`).join('\n'));
  encode('-f', 'concat', '-i', list, '-c', 'copy', '-movflags', '+faststart', path.join(dir, 'Barcelona.mp4'));
  fs.unlinkSync(list);
} else {
  const game = await play({ w: 1280, h: 720, saved: { quality: 'high', clock: 'noon', blur: 0 } });
  try {
    const { p } = game;
    await p.evaluate(async () => {
      LDN.A.quality('high');
      LDN.fly = null;
      window.clock = await import('/src/transit/clock.js');
      window.clock.hold();
    });
    for (const id of ids) {
      const [count, from, span, start, end] = shots[id];
      const frames = path.join(dir, id);
      fs.mkdirSync(frames, { recursive: true });
      await p.evaluate(async ({ shot, from }) => {
        const L = LDN;
        L.hold(false);
        L.play.day.on = true;
        window.clock.at('20261227', from);
        L.play.day.look(true);
        L.sky.set(L.play.day.key, 0);
        L.shot(...shot);
        await L.there();
        for (let i = 0; i < 32; ++i) await new Promise(requestAnimationFrame);
        await L.harbour.ready;
        L.hold(true);
        L.play.day.on = false;
      }, { shot: [...unproject(...start), start[2], start[3], start[4] * Math.PI / 180, start[5]], from });
      for (let i = 0; i < count; ++i) {
        const t = i / (count - 1);
        const image = await p.evaluate(({ seconds, view }) => {
          const L = LDN, [x, z, y, yaw, pitch, fov] = view;
          window.clock.at('20261227', seconds);
          L.camera.position.set(x, y, z);
          L.camera.rotation.set(pitch * Math.PI / 180, -yaw * Math.PI / 180, 0, 'YXZ');
          L.camera.fov = fov;
          L.camera.updateProjectionMatrix();
          L.step(1 / 24, 1 / 24);
          L.finish.render(L.scene, L.camera, L.sky.exposure * (L.scene.userData.horizon.lift || 1));
          return L.renderer.domElement.toDataURL('image/jpeg', .94).split(',')[1];
        }, { seconds: from + t * span, view: start.map((v, j) => v + (end[j] - v) * t) });
        fs.writeFileSync(path.join(frames, `${String(i).padStart(3, '0')}.jpg`), Buffer.from(image, 'base64'));
      }
      if (game.errors.length) throw Error(game.errors.slice(0, 2).join('\n'));
      encode('-framerate', '24', '-i', path.join(frames, '%03d.jpg'), '-frames:v', String(count), '-vcodec', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', movie(id));
      console.log(id, count, from, from + span);
    }
  } finally { await game.close(); }
}
