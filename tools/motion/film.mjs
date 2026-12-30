import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { serve, ROOT } from '../serve.mjs'; import { open } from '../chrome.mjs';
const [, , name, scene, seconds = 4, view = 'side', slow = 1, W = 480, H = 600] = process.argv, OUT = path.join(ROOT, 'work/motion-lab/out'); fs.mkdirSync(OUT, { recursive: true });
const s = await serve(), g = await open('about:blank', { w: 600, h: 600 }), { p, errors } = g;
try {
  await p.goto(`http://127.0.0.1:${s.port}/tools/hero/stage.html`); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 60000 }); await p.evaluate(() => ST.load('play')); await p.evaluate(() => ST.time('morning')); const who = process.env.WHO; if (who) await p.evaluate(w => ST.become({ person: w }), who); await p.evaluate(o => Object.assign(window, o), { CUT: process.env.CUT || '', SPEED: process.env.SPEED });
  await p.evaluate(async scene => {
    const { THREE } = ST, c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.fillStyle = '#8d8a82'; q.fillRect(0, 0, 256, 256); q.fillStyle = '#7b7971'; q.fillRect(0, 0, 128, 128); q.fillRect(128, 128, 128, 128); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(600, 600); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; ST.ground.material.map = t; ST.ground.material.color.set(0xffffff); ST.ground.material.needsUpdate = true; ST.wall.visible = false;
    const cv = document.getElementById('view'), was = cv.toDataURL.bind(cv); cv.toDataURL = () => was('image/jpeg', .9);
    const [acts, gait, moves, made] = await Promise.all(['/src/hero/acts.js', '/src/play/gait.js', '/src/play/moves.js', scene].map(u => import(u))); window.SCENE = made.make({ THREE, gait, moves }); window.solve = acts.solve;
  }, '/' + path.relative(ROOT, path.resolve(scene)));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '60', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, name + '.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] }), n = Math.round(seconds * 60 / slow), end = new Promise(r => ff.on('close', r));
  for (let i = 0; i < n; i++) {
    const u = await p.evaluate(([t, view, W, H]) => {
      const f = SCENE(t), r = ST.hero.root; r.position.set(f.x || 0, f.y || 0, f.z || 0); r.rotation.set(0, -(f.yaw || 0), 0); solve(ST.hero.body, f.pose); const at = [f.eye?.x ?? f.x ?? 0, .92, f.eye?.z ?? f.z ?? 0], az = { side: 1.57, front: 0, back: 3.14, 'three-quarter': .8, over: 2.6 }[view], d = 6.2;
      return ST.view({ from: [at[0] + Math.sin(az) * d, 1.15, at[2] - Math.cos(az) * d], to: at, fov: 22, w: W, h: H, sun: .9 });
    }, [i / 60 * slow, view, +W, +H]); if (!ff.stdin.write(Buffer.from(u.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await end; console.log(path.relative(ROOT, path.join(OUT, name + '.mp4')), n, 'pictures', [...new Set(errors)].slice(0, 3));
} catch (e) { console.log('failed', e.message.slice(0, 600), [...new Set(errors)].slice(0, 4)); } finally { await Promise.race([g.close(), new Promise(r => setTimeout(r, 3000))]); s.close(); process.exit(); }
