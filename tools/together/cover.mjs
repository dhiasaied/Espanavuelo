import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp'; import { serve, ROOT } from '../serve.mjs'; import { open } from '../chrome.mjs'; import { PEOPLE, CLOTHES } from '../../src/together/people.js';
import { BRANDS } from '../../src/hire/brands.js';
export const WAYS = { bike: { shot: 'key_bike', at: 1.5, box: [812, 130, 676, 900] }, walk: { shot: 'key_street', at: 1.1, box: [1060, 280, 440, 800] } };
async function rig() {
  process.env.DATA = path.join(ROOT, 'work/hero/data'); const s = await serve(), b = await open('about:blank', { w: 1280, h: 720 }); b.p.setDefaultTimeout(400000);
  await b.c.addInitScript(() => { let s = 1; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await b.p.goto(`http://127.0.0.1:${s.port}/index.html?film=render`); await b.p.waitForFunction(() => window.FILM || document.querySelector('.err')); await b.p.waitForLoadState('networkidle').catch(() => {}); return { ...b, close: async () => { await b.close(); s.close(); } };
}
const RAW = path.join(ROOT, 'work/together/layers'), OUT = path.join(ROOT, 'public/cover/who');
const [what, ways = 'bike,walk'] = process.argv.slice(2);
const layers = way => [
  { id: 'empty' },
  ...(way === 'bike' ? Object.entries(BRANDS).map(([id, { bike }]) => ({ id, part: 'bike', bike })) : []),
  ...CLOTHES.flatMap(([part, , styles]) => part === 'shoes' && way === 'walk' ? [] : styles.flatMap(([style]) =>
    (part === 'shoes' ? [''] : ['', '-m']).map(cut => ({ id: style + cut, part, style, person: cut ? 'm12' : 'nerina' })))),
  ...PEOPLE.flatMap(({ id: person }) => [false, true].map(helmet => ({ id: person + (helmet ? '-hat' : ''), part: 'head', person, helmet })))
];
async function capture({ layer, at, box: [x, y, w, h] }) {
  const { part, person = 'nerina', style, helmet, bike } = layer, F = window.FILM, star = F.lead, hero = star.h;
  const { DYE } = await import('/src/hero/skin.js'), THREE = await import('three'), { lift, lower } = await import('/src/land.js');
  const [{ model }, { single }] = await Promise.all([import('/src/world.js'), import('/src/kit.js')]);
  star.bike.removeFromParent(); star.bike = single(await model(bike || 'bicing_bike', -2, false)); F.L.scene.add(star.bike);
  const tick = star.bike.tick.bind(star.bike), kickstandUp = { ride: 1 };
  star.bike.tick = (time, state) => tick(time, { ...state, ...kickstandUp });
  const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), ridden = [];
  if (!bike) star.bike.traverse(o => { if (o.isMesh) { ridden.push([o, o.material, o.onBeforeRender]); o.material = ghost; o.onBeforeRender = () => {}; } });
  const white = 0xffffff, look = { person, top: ['jacket', white], bottom: ['jeans', white], shoes: ['trainers', white], helmet: helmet ? white : null };
  if (style) look[part][0] = style;
  await hero.become(look);
  const skin = DYE.uSkin.value.toArray();
  DYE.uSkin.value.setRGB(1, 1, 1);
  const mesh = hero.L.film[0], geometry = mesh.geometry, uv = geometry.attributes.uv, index = geometry.index;
  const which = i => uv.getX(i) < 2 / 3 ? 'top' : uv.getY(i) < .5 ? 'bottom' : 'shoes';
  let first = index.count, end = 0;
  if (style) for (let i = 0; i < index.count; i += 3) if (which(index.getX(i)) === part) { first = Math.min(first, i); end = i + 3; }
  geometry.setDrawRange(first, Math.max(0, end - first));
  const set = star.set;
  star.set = function (...args) { set.apply(this, args); if (part !== 'head') hero.face.show(false); };
  const rgba = new Uint8Array(1920 * 1080 * 4);
  const region = () => {
    const out = new Uint8Array(w * h * 3);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let k = 0; k < 3; k++) out[(j * w + i) * 3 + k] = rgba[((1079 - y - j) * 1920 + x + i) * 4 + k];
    let b = '';
    for (let i = 0; i < out.length; i += 32768) b += String.fromCharCode(...out.subarray(i, i + 32768));
    return btoa(b);
  };
  const draw = () => {
    F.draw(Math.round(at * 240), { w: 1920, h: 1080, fps: 240, subs: 10, ss: 1.5, msaa: 4 });
    F.print.read(rgba);
    return region();
  };
  const result = { light: draw() };
  if (style || helmet) {
    for (const dye of Object.values(DYE)) dye.value.setRGB(0, 0, 0);
    if (helmet) hero.hat.material.color.set(0);
    result.dark = draw();
  }
  if (part) {
    const { renderer: r, camera: cam } = F.L, target = new THREE.WebGLRenderTarget(1920, 1080), old = r.getRenderTarget(), bg = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha(), auto = r.shadowMap.autoUpdate;
    const mask = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    mask.onBeforeCompile = shader => {
      shader.vertexShader = 'varying float exposed;\n' + (style ? 'attribute float kind;\n' : '') + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nexposed = ' + (style ? 'float(kind == 1.)' : '0.') + ';');
      shader.fragmentShader = 'varying float exposed;\n' + shader.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor = vec4(clamp((1. / gl_FragCoord.w - 1.) / 4., .004, 1.), exposed, 1., 1.);');
    };
    mask.customProgramCacheKey = () => 'layer-' + !!style;
    const meshes = [];
    (bike ? star.bike : hero.root).traverseVisible(o => { if (o.isMesh) { meshes.push([o, o.material, o.onBeforeRender, o.onAfterRender]); o.material = mask; o.onBeforeRender = o.onAfterRender = () => {}; } });
    const up = lift(cam);
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(target); r.setClearColor(0, 0); r.clear(); r.render(bike ? star.bike : hero.root, cam);
    r.readRenderTargetPixels(target, 0, 0, 1920, 1080, rgba);
    r.setRenderTarget(old); r.setClearColor(bg, alpha); r.shadowMap.autoUpdate = auto;
    lower(cam, up); target.dispose(); mask.dispose();
    for (const [o, material, onBeforeRender, onAfterRender] of meshes) Object.assign(o, { material, onBeforeRender, onAfterRender });
    result.mask = region();
  }
  star.set = set;
  for (const [o, material, onBeforeRender] of ridden) Object.assign(o, { material, onBeforeRender });
  geometry.setDrawRange(0, Infinity);
  return { result, skin };
}
if (what === 'draw') {
  fs.mkdirSync(RAW, { recursive: true });
  const g = await rig(), start = Date.now();
  try {
    for (const way of ways.split(',')) {
      const W = WAYS[way], [,, width, height] = W.box;
      console.log(way, "loading");
      await g.p.evaluate(id => FILM.stage(id), W.shot);
      for (const layer of layers(way)) {
        const base = path.join(RAW, way + '-' + layer.id);
        if (fs.existsSync(base + '.json')) continue;
        const { result, skin } = await g.p.evaluate(capture, { ...W, layer });
        if (g.errors.length) throw Error(g.errors.slice(0, 3).join('\n'));
        for (const [name, data] of Object.entries(result)) await sharp(Buffer.from(data, 'base64'), { raw: { width, height, channels: 3 } }).png().toFile(base + '-' + name + '.png');
        fs.writeFileSync(base + '.json', JSON.stringify(skin));
        console.log(Math.round((Date.now() - start) / 1000), way, layer.id);
      }
    }
  } finally { await g.close(); }
}

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
function grade(x, y) {
  const t = clamp((x / 1920 * .62 + y / 1080 * .22) / (.62 ** 2 + .22 ** 2), 0, 1);
  const a = .15 * (1 + Math.cos(Math.PI * t));
  return [28, 50, 112].map(c => 1 - a + a * c / 255);
}

async function pack(way, { id, part, helmet }) {
  const [x0, y0, w, h] = WAYS[way].box, base = path.join(RAW, way + '-' + id);
  const read = suffix => sharp(base + '-' + suffix + '.png').raw().toBuffer();
  const light = await read('light'), dark = helmet || (part && part !== 'head' && part !== 'bike') ? await read('dark') : light;
  const mask = part && await read('mask');
  let left = w, top = h, right = 0, bottom = 0;
  if (mask) {
    for (let i = 0; i < w * h; i++) if (mask[i * 3 + 2]) {
      const x = i % w, y = Math.floor(i / w);
      left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
    }
    if (left > right) throw Error('Empty layer ' + base);
  } else { left = 0; top = 0; right = w - 1; bottom = h - 1; }
  const pad = part === 'head' || part === 'bike' ? 12 : 5;
  left = Math.max(left - pad, 0); top = Math.max(top - pad, 0);
  const width = Math.min(right + 1 + pad, w) - left, height = Math.min(bottom + 1 + pad, h) - top;
  const stride = mask ? width * 2 : width, data = Buffer.alloc(stride * height * 4);
  const edge = mask && await sharp(mask, { raw: { width: w, height: h, channels: 3 } }).extractChannel(2).blur(pad / 3).raw().toBuffer();
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const x = left + i, y = top + j, p = y * w + x, u = p * 3, q = (j * stride + i) * 4;
    const gain = grade(x + x0, y + y0);
    for (let k = 0; k < 3; k++) data[q + k] = Math.round(light[u + k] * gain[k]);
    if (!mask) {
      data[q + 3] = Math.round(255 * clamp(Math.min(x, w - 1 - x, y, way === 'walk' ? h : h - 1 - y) / 18, 0, 1));
      continue;
    }
    data[q + 3] = Math.max(mask[u + 2], Math.min(255, edge[p] * 2));
    const a = q + width * 4, luminance = m => m[u] + 2 * m[u + 1] + m[u + 2];
    const share = 1 - luminance(dark) / Math.max(1, luminance(light));
    data[a] = data[a + 1] = data[a + 2] = share > .035 ? Math.round(255 * share) : 0;
    data[a + 3] = mask[u + 2] ? clamp(mask[u], 1, 126) + (mask[u + 1] ? 128 : 0) : 127;
  }
  await sharp(data, { raw: { width: stride, height, channels: 4 } }).webp({ quality: 91, alphaQuality: 100, effort: 5, smartSubsample: true }).toFile(path.join(OUT, way + '-' + id + '.webp'));
  return [left, top];
}
if (what === 'pack') {
  fs.mkdirSync(OUT, { recursive: true });
  const { WHO: result } = await import('../../src/cover/who.js');
  for (const way of ways.split(',')) {
    const { box } = WAYS[way], pos = {}, skin = {};
    for (const layer of layers(way)) {
      const { id, part } = layer;
      pos[id] = await pack(way, layer);
      if (part === 'head' && !layer.helmet) {
        const rgb = JSON.parse(fs.readFileSync(path.join(RAW, way + '-' + id + '.json')));
        skin[id] = rgb.map(x => +(x ** .47).toFixed(3));
      }
    }
    result[way] = { box, pos, skin };
  }
  fs.writeFileSync(path.join(ROOT, 'src/cover/who.js'), 'export const WHO = ' + JSON.stringify(result, null, 2) + ';\n');
}
