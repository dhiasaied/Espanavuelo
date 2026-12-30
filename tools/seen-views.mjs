import { open } from './chrome.mjs';

const [url, ...ids] = process.argv.slice(2);
if (!url) throw new Error('Pass the URL of the running game');
const places = [
  ['Sagrada Familia', 41.4036, 2.1764, 45],
  ['Rambla', 41.38174, 2.17255, 147],
  ['Passeig de Gracia', 41.3935, 2.1637, 135],
  ['Gotic lane', 41.3839, 2.1764, 60],
  ['Placa Catalunya', 41.387, 2.17, 30],
  ['Arago', 41.3925, 2.165, 225],
  ['Diagonal', 41.3955, 2.161, 290],
  ['Gran Via', 41.3868, 2.1665, 45],
  ['Gracia Placa del Sol', 41.4013, 2.1567, 0],
  ['Placa Vila Gracia', 41.3998, 2.1577, 90],
  ['Park Guell', 41.4136, 2.1527, 180],
  ['Carmel hill', 41.419, 2.157, 120],
  ['Sants', 41.3757, 2.136, 60],
  ['Placa Espanya', 41.375, 2.149, 135],
  ['Montjuic castle road', 41.3655, 2.164, 300],
  ['Montjuic MNAC', 41.3683, 2.1535, 330],
  ['Poble-sec', 41.375, 2.163, 150],
  ['Raval', 41.3796, 2.1686, 100],
  ['Born', 41.385, 2.1826, 200],
  ['Ciutadella', 41.388, 2.186, 90],
  ['Barceloneta lane', 41.38, 2.1895, 210],
  ['Barceloneta beach', 41.379, 2.192, 180],
  ['Port Vell', 41.3765, 2.18, 100],
  ['Hotel Arts', 41.3865, 2.1965, 220],
  ['Poblenou', 41.4, 2.201, 45],
  ['Glories', 41.4035, 2.187, 225],
  ['Diagonal Mar', 41.409, 2.216, 300],
  ['Forum', 41.411, 2.221, 250],
  ['Sant Andreu', 41.435, 2.19, 20],
  ['Nou Barris', 41.44, 2.177, 60],
  ['Horta', 41.43, 2.16, 310],
  ['Vall Hebron', 41.428, 2.145, 250],
  ['Sarria', 41.4, 2.122, 280],
  ['Pedralbes', 41.395, 2.113, 330],
  ['Camp Nou', 41.3809, 2.1228, 60],
  ['Les Corts', 41.385, 2.132, 90],
  ['Sant Gervasi', 41.404, 2.14, 200],
  ['Tibidabo avenue', 41.412, 2.133, 330],
  ['Hospital Clinic', 41.3891, 2.1516, 45],
  ['Sant Pau', 41.4115, 2.1744, 0],
  ['Clot', 41.41, 2.187, 135],
  ['Bogatell', 41.3945, 2.206, 230],
];

const { p, close, errors } = await open('about:blank', { w: 1280, h: 720, args: process.env.BROWSER_AGENT ? ['--user-agent=' + process.env.BROWSER_AGENT] : [] });
try {
  p.setDefaultTimeout(280000);
  p.on('pageerror', e => console.error(e.message));
  await p.goto(url);
  await p.waitForFunction(() => window.LDN);
  await p.keyboard.press('Enter');
  await p.evaluate(() => { LDN.ride(); LDN.fly = null; LDN.A.quality('high'); LDN.A.when('noon'); });
  await p.waitForTimeout(6000);
  await p.evaluate(() => {
    const L = LDN, R = L.renderer, F = L.finish, C = L.camera, S = L.cells.seen, gl = R.getContext(), info = R.info;
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, a = new Uint32Array(w * h), b = new Uint32Array(w * h);
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const draw = () => { F.fresh = true; F.render(L.scene, C, L.sky.exposure); };
    const picture = F.picture;
    const shot = pixels => {
      info.reset(); F.fresh = true; picture.call(F, L.scene, C, L.sky.exposure); R.setRenderTarget(null);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(pixels.buffer));
      return [info.render.calls, info.render.triangles];
    };
    const compare = F.rt.clone();
    if (compare.depthTexture === F.rt.depthTexture) throw new Error('The previous depth buffer must stay fixed');
    window.arriveHere = async ([, lat, lon, yaw]) => {
      L.hold(false); L.pigeon.fly = null; L.walk.go('bike'); L.pigeon.fly = null;
      L.hold(true); L.go(lat, lon, yaw); await L.there(); L.step(.45);
      L.hold(false); await wait(550); L.hold(true);
      for (let i = 0; i < 5; i++) { draw(); await wait(35); }
    };
    window.testView = async ([way, view]) => {
      L.hold(false); L.walk.go(way); L.hold(true); L.step(way === 'pigeon' ? 2.9 : 1.55);
      if (way === 'bike') { L.bike.setView(view); L.step(.5); }
      if (L.walk.way !== way) throw new Error('Cannot enter ' + way);
      const q = C.quaternion.clone(), yaw = q.clone(), out = [], shadow = R.shadowMap.autoUpdate, reset = info.autoReset, previous = F.rt;
      try {
        R.shadowMap.autoUpdate = true; S.on = true;
        for (let i = 0; i < 100; i++) {
          draw(); await wait(35);
          if (i > 2 && S.holds(S.answer, S.was) && !S.busy && !S.dirty && !S.more) break;
        }
        R.shadowMap.autoUpdate = false; info.autoReset = false;
        for (let i = 0; i < 8; i++) {
          yaw.set(0, Math.sin(i * Math.PI / 8), 0, Math.cos(i * Math.PI / 8));
          C.quaternion.copy(q).premultiply(yaw);
          F.rt = previous; S.on = true; draw(); draw();
          F.rt = compare; draw();
          let on, off, covered;
          F.picture = () => {
            const { frames, blind } = S.stats;
            on = shot(a);
            covered = S.stats.frames > frames && S.stats.blind === blind;
            S.on = false;
            off = shot(b);
          };
          try { draw(); } finally { F.picture = picture; }
          let changed = 0;
          for (let j = 0; j < a.length; j++) if (a[j] !== b[j]) changed++;
          out.push({ on, off, changed, covered });
        }
        return out;
      } finally {
        S.on = true; F.rt = previous; C.quaternion.copy(q);
        R.shadowMap.autoUpdate = shadow; info.autoReset = reset;
      }
    };
  });

  for (const id of ids.length ? ids.map(Number) : places.keys()) {
    await p.evaluate(place => arriveHere(place), places[id]);
    for (const way of ['bike', 'walk', 'pigeon']) {
      const views = await p.evaluate(args => testView(args), [way, id % 2]);
      if (views.some(v => v.changed || !v.covered)) process.exitCode = 1;
      console.log(JSON.stringify({ id, place: places[id][0], way, views }));
    }
  }
  if (errors.length) throw new Error(errors.slice(0, 3).join('\n'));
} finally {
  await close();
}
