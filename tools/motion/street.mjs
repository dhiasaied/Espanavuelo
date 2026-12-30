import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { serve } from '../serve.mjs';
import { open } from '../chrome.mjs';
import { TAKES, platform } from './takes.mjs';
import { slides, jumps } from './slides.mjs';

const [, , dist, out, ...wanted] = process.argv;
const [w, h] = (process.env.SIZE || '640x720').split('x').map(Number);
const views = { side: Math.PI / 2, left: -Math.PI / 2, front: 0, back: Math.PI, over: 2.4, feet: Math.PI / 2 };
fs.mkdirSync(out, { recursive: true });
const server = await serve(path.resolve(dist), 0);
const g = await open('about:blank', { w, h }), { p, errors } = g;
p.setDefaultTimeout(150000);

/** Each captured frame advances the game by 1/60 s. Return queued callbacks to the live clock between takes. */
function clock() {
  const raf = window.requestAnimationFrame.bind(window);
  let pending = [], time = 0;
  window.requestAnimationFrame = f => window.byHand ? pending.push(f) : raf(t => f(time = Math.max(time, t)));
  window.stepFrame = () => {
    time += 1000 / 60;
    for (const f of pending.splice(0)) f(time);
  };
  window.resumeFrames = () => {
    window.byHand = false;
    for (const f of pending.splice(0)) window.requestAnimationFrame(f);
  };
}

function camera() {
  const L = LDN, F = L.foot, fin = L.finish, render = fin.render, B = L.bike.hero.body, V = L.camera.position.constructor;
  const belt = F.belt.bind(F);
  let bx = 0, bz = 0;
  F.belt = dt => {
    const { x, z } = F.pos;
    belt(dt);
    bx += F.pos.x - x;
    bz += F.pos.z - z;
  };
  const feet = ['L', 'R'].map(s => B.bones.find(b => b.name === 'foot' + s));
  window.mark = () => {
    L.bike.hero.root.updateWorldMatrix(true, true);
    const sole = (bone, z) => {
      const a = new V(0, -.096, z).applyMatrix4(bone.matrixWorld);
      if (F.car) a.applyMatrix4(F.car.matrix.clone().invert());
      else { a.x -= bx; a.z -= bz; }
      return a.toArray();
    };
    return {
      feet: feet.map(b => [...sole(b, -.111), ...sole(b, .069)]),
      held: F.feet && ['L', 'R'].map(s => F.feet.f[s].held && !F.feet.f[s].step),
      car: !!F.car, y: F.y - (F.lift || 0), x: F.pos.x, z: F.pos.z, air: F.air, v: F.v, yaw: F.yaw,
      act: F.act?.name || '', g: F.ground(), drop: B.drop, hip: B.p[0].toArray(), eye: L.camera.position.toArray(),
      pts: ['handL', 'handR', 'head', 'shinL', 'shinR', 'footL', 'footR', 'bag'].map(n => B.P(n).toArray()),
    };
  };
  fin.render = function (scene, c, ...args) {
    const v = window.view;
    if (!v) return render.call(this, scene, c, ...args);
    const P = c.position.clone(), Q = c.quaternion.clone(), { fov, near } = c;
    const y = F.eyeY - (F.lift || 0), d = v.feet ? 2.1 : 4.6;
    v.x += (F.pos.x - v.x) * .35; v.z += (F.pos.z - v.z) * .35;
    c.position.set(v.x + Math.sin(v.yaw) * d, y + (v.feet ? .35 : v.over ? 2.1 : 1.15), v.z - Math.cos(v.yaw) * d);
    c.lookAt(v.x, y + (v.feet ? .22 : .95), v.z);
    c.fov = v.feet ? 34 : 30; c.near = Math.max(near, d - 1.5);
    c.updateProjectionMatrix(); c.updateMatrixWorld();
    try { return render.call(this, scene, c, ...args); }
    finally { c.position.copy(P); c.quaternion.copy(Q); c.fov = fov; c.near = near; c.updateProjectionMatrix(); }
  };
}

async function take(spec) {
  const [name, view = 'side', slow = '1'] = spec.split(':'), T = TAKES[name];
  if (!T || !(view in views || ['eyes', 'game'].includes(view))) throw Error(`Unknown take: ${spec}`);
  const file = path.join(out, `${name}-${view}${+slow === 1 ? '' : '-slow'}`);
  await p.evaluate(name => {
    resumeFrames(); window.view = null;
    if (name !== 'off' && !LDN.foot.active) LDN.walk.begin(true);
  }, name);
  if (T.platform) await p.waitForFunction(() => window.LDN?.below);
  if (name === 'temple') await p.waitForFunction(() => window.LDN?.below?.temple);
  if (T.platform) await p.evaluate(platform, T.platform);
  else if (T.setup) await p.evaluate(T.setup);
  else await p.evaluate(async at => { LDN.go(...at); await LDN.there(); }, T.at || [41.3901, 2.18172, 139.7]);
  if (!T.platform && !T.setup) await p.waitForFunction(() => {
    const F = LDN.foot;
    return F.active && Math.abs(F.y - F.ground()) < .001 && Math.abs(F.eyeY - F.y) < .01;
  });
  await p.waitForTimeout(T.wait || 2500);
  await p.evaluate(([name, view, az]) => {
    const F = LDN.foot;
    if (F.active !== (name !== 'off')) throw Error(`Wrong travel mode for ${name}`);
    F.view = view === 'eyes' ? 0 : 1;
    if (!F.active) LDN.bike.setView(F.view);
    window.view = az == null ? null : { x: F.pos.x, z: F.pos.z, yaw: F.yaw + az, feet: view === 'feet', over: view === 'over' };
    window.byHand = true;
  }, [name, view, views[view]]);
  await p.waitForTimeout(120);
  for (let i = 0; i < 30; i++) await p.evaluate(() => stepFrame());
  console.log('Recording', spec);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(60 * +slow), '-c:v', 'mjpeg', '-i', '-', '-r', '60', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file + '.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
  const end = once(ff, 'close'), marks = [], down = new Set();
  try {
    for (let i = 0; i < Math.round(T.len * 60); i++) {
      for (const [t, k, on] of T.keys) if (Math.round(t * 60) === i) {
        if (on === undefined) await p.keyboard.press(k, { delay: 5 });
        else if (on) { await p.keyboard.down(k); down.add(k); }
        else { await p.keyboard.up(k); down.delete(k); }
      }
      for (const [t, act] of T.acts || []) if (Math.round(t * 60) === i) await p.evaluate(act);
      const [u, m] = await p.evaluate(() => { stepFrame(); return [LDN.renderer.domElement.toDataURL('image/jpeg', .94), mark()]; });
      if (!m.pts.flat().every(Number.isFinite)) throw Error(`Invalid pose at frame ${i}`);
      marks.push(m);
      if (!ff.stdin.write(Buffer.from(u.split(',')[1], 'base64'))) await once(ff.stdin, 'drain');
    }
  } finally {
    ff.stdin.end();
    for (const k of down) await p.keyboard.up(k);
  }
  if ((await end)[0] !== 0) throw Error(`Encoding failed: ${file}`);
  fs.writeFileSync(file + '.json', JSON.stringify(marks));
  console.log(spec, marks.length, slides(marks), jumps(marks));
  if (name === 'off' && await p.evaluate(() => LDN.foot.active)) throw Error('Did not remount');
  if (name === 'train' && !marks.some(m => m.car)) throw Error('Did not board the train');
  if (name === 'kerb' && Math.abs(marks[0].g - marks.at(-1).g) < .1) throw Error('Did not cross the kerb');
  const distance = Math.hypot(marks[0].x - marks.at(-1).x, marks[0].z - marks.at(-1).z);
  if (name === 'temple' && (distance < 5 || !(await p.evaluate(() => LDN.below.temple.on && LDN.foot.away)))) throw Error(`Temple walk: ${distance.toFixed(2)} m`);
}

try {
  await p.addInitScript(clock);
  await p.goto(`http://127.0.0.1:${server.port}/?as=${process.env.WHO || 'nerina'}`);
  await p.waitForFunction(() => window.LDN);
  await p.waitForTimeout(5000); await p.keyboard.press('Enter'); await p.waitForTimeout(1000);
  await p.evaluate(() => { LDN.ride(); LDN.fly = null; LDN.A.when('noon'); LDN.go(41.3901, 2.18172, 139.7); });
  await p.waitForTimeout(5000); await p.keyboard.press('z'); await p.waitForTimeout(3000); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  await p.evaluate(camera);
  for (const spec of wanted) await take(spec);
  console.log('errors', [...new Set(errors)].slice(0, 4));
} catch (e) { console.error(e); process.exitCode = 1; }
finally { await Promise.race([g.close(), new Promise(r => setTimeout(r, 3000))]); server.close(); }
process.exit(process.exitCode || 0);
