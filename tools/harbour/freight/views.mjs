import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { serve } from '../../serve.mjs';
import { open } from '../../chrome.mjs';

const layout = JSON.parse(fs.readFileSync(process.argv[2] || 'public/data/harbour/layout.json'));
const out = process.argv[3] || 'work/freight';
fs.mkdirSync(out, { recursive: true });
const server = await serve();
const browser = await open('about:blank');
try {
  await browser.p.route('**/src/workshop.js', route => route.fulfill({ contentType: 'text/javascript', body: '' }));
  await browser.p.goto(`http://127.0.0.1:${server.port}/workshop.html`);
  const views = await browser.p.evaluate(async layout => {
    const T = await import('/node_modules/three/build/three.module.js');
    const { createFreight } = await import('/src/harbour/freight/index.js');
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(33, 1.8, .12, 1500);
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(900, 500);
    renderer.shadowMap.enabled = true;
    scene.background = new T.Color(0xc3deeb);
    scene.fog = new T.FogExp2(0xc3deeb, .0025);
    scene.add(new T.HemisphereLight(0xfffaf4, 0xddd0c2, 1.68));
    const sun = new T.DirectionalLight(0xfff6df, 2.24);
    scene.add(sun, sun.target);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -45, right: 45, bottom: -45, top: 45, near: .5, far: 220 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = .045;
    const base = new T.Mesh(new T.PlaneGeometry(20000, 20000), new T.MeshLambertMaterial({ color: 0x938e83 }));
    base.receiveShadow = true;
    base.rotation.x = -Math.PI / 2;
    scene.add(base);
    const freight = createFreight({ scene, layout });
    const frames = [];
    function frame(name, seconds, eye, aim) {
      camera.position.fromArray(eye);
      camera.lookAt(...aim);
      camera.updateMatrixWorld();
      sun.target.position.fromArray(aim);
      sun.position.copy(sun.target.position).add(new T.Vector3(42, 75, 38));
      freight.update({ x: eye[0], z: eye[2], seconds });
      renderer.render(scene, camera);
      frames.push({ name, image: renderer.domElement.toDataURL('image/jpeg', .91), stats: { ...renderer.info.render } });
    }
    const stock = [['Morrot', 0, 7, 11], ['Contradic', 44, 5, 10], ['APM', 0, 7, 20], ['ICL', 0, 6, 12],
      ['Autometro', 0, 40, 16], ['Can Tunis', 0, 42, 16, 'coils'], ['Energia', 0, 34, 24],
      ['Morrot siding', 0, 39, 20], ['Can Tunis', 42, 6, 10]];
    for (const [name, offset, behind, side, title] of stock) {
      const train = freight.trains.find(t => t.name === name), p = {}, q = {};
      const d = train.head(43200 + offset) - behind;
      train.path.sample(d, p);
      train.path.sample(d - 1, q);
      const dx = p.x - q.x, dz = p.z - q.z;
      frame(title || name, 43200 + offset, [p.x + dx * 14 - dz * side, 5.6, p.z + dz * 14 + dx * side], [p.x, 2, p.z]);
    }
    frame('stacks', 43200, [-250, 33, 4218], [-376, 1, 4152]);
    frame('coaches', 43200, [974, 3, 2731], [990, 1.6, 2743]);
    frame('trucks', 43200, [-350, 5, 4255], [-380, 2, 4250]);
    freight.dispose();
    renderer.dispose();
    return frames;
  }, layout);
  const tiles = [];
  for (const [i, v] of views.entries()) {
    const data = Buffer.from(v.image.split(',')[1], 'base64');
    const stats = await sharp(data).stats();
    if (stats.channels.every(c => c.stdev < 1)) throw Error('Empty frame: ' + v.name);
    fs.writeFileSync(path.join(out, v.name + '.jpg'), data);
    tiles.push({ input: await sharp(data).resize(504).toBuffer(), left: 504 * (i % 2), top: 280 * Math.floor(i / 2) });
    console.log(v.name, v.stats.triangles, v.stats.calls);
  }
  await sharp({ create: { width: 1008, height: 280 * Math.ceil(views.length / 2), channels: 3, background: '#222' } }).composite(tiles).jpeg({ quality: 90 }).toFile(path.join(out, 'sheet.jpg'));
  const peak = await browser.p.evaluate(async layout => {
    const { RECIPES } = await import('/src/sound/cook.js');
    const { Ears } = await import('/src/sound/ears.js');
    const { Mixer } = await import('/src/sound/mixer.js');
    const { trains } = await import('/src/harbour/freight/rail.js');
    const { freightSound } = await import('/src/harbour/freight/sound.js');
    const context = new OfflineAudioContext(2, 24000, 48000), bank = {};
    for (const id of ['train', 'bus', 'bell']) {
      const recipe = RECIPES[id]();
      let q = recipe.next();
      while (!q.done) q = recipe.next();
      bank[id] = q.value;
    }
    const m = new Mixer(context, bank), ears = new Ears(m, {});
    Object.assign(ears, { x: 70, z: 2819, rx: 1, rz: 0, fx: 0, fz: -1 });
    m.town.gain.value = 1;
    const audio = freightSound({ m, ears }), train = trains(layout).find(t => t.name === 'Contradic');
    const { fleet } = await import('/src/harbour/freight/shapes.js');
    const { Group } = await import('/node_modules/three/build/three.module.js');
    const batch = fleet(new Group());
    train.draw(batch, ears.x, ears.z, 43244);
    audio.update(43244, true, [train], [], []);
    const buffer = await context.startRendering();
    return [0, 1].map(i => Math.max(...buffer.getChannelData(i).map(Math.abs)));
  }, layout);
  console.log('Contradic stereo peaks', peak);
  if (browser.errors.length) throw Error(browser.errors.slice(0, 3).join('\n'));
} finally {
  await browser.close();
  server.close();
}
