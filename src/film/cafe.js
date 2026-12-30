// The last shot: a cafe table over the night city, a laptop, his glove, and the pigeon that types PLAY and so starts the game. First the keyboard from near, whole pictures; then the table. Table and bird are pictures made in Blender (tools/film/turn, folder work/plates/turn); city, screen and title are laid together here.
// The stage is flat: one unit is a hundred pixels of the settled picture (1920 x 1080), the table hangs at z = 0 and the city behind it, so that both move against each other when the camera draws back. Everything lies in Print.fine: no grain, glow or curve touches it a second time.
import * as THREE from 'three';
import { clamp, lerp } from '../data.js';
import { smooth, smoother } from './track.js';
import { WIDE, loadLogo, logo } from './tile.js';
import { SANS } from '../type.js';
const DIR = './work/plates/turn/', FOV = 30, FAR = 5.4 / Math.tan(FOV * Math.PI / 360), SKY = -6, FPS = 60, RIDE = 30, v = value => ({ value }), ROUND = "Cabin, 'Gill Sans', Optima, sans-serif";
/** A place of the settled picture on the stage; at depth z it is moved so that it still stands there when the camera has settled. */
const at = (x, y, z = 0) => { const k = (FAR - z) / FAR / 100; return [(x - 960) * k, (540 - y) * k, z]; };
const VERT = 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const layer = (uniforms, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...o });
/** A picture, laid over what is behind it; soft: how much of its edge melts away (left, top, right, bottom). */
const PICTURE = 'varying vec2 u; uniform sampler2D map; uniform vec4 soft; uniform float k; void main() { vec4 p = texture2D(map, u); vec4 e = clamp(vec4(u, 1. - u) / max(soft, 1e-5), 0., 1.); gl_FragColor = vec4(pow(p.rgb, vec3(2.2)) * p.a, p.a) * e.x * e.y * e.z * e.w * k; }';
/** A flat piece from left, top to right, bottom of the settled picture. */
function sheet(l, t, r, b, material, order, z = 0) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...at(l, t, z), ...at(r, t, z), ...at(r, b, z), ...at(l, b, z)], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 3, 1, 1, 3, 2]); const m = new THREE.Mesh(g, material); m.renderOrder = order; m.frustumCulled = false; return m; }
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; };

/** The top of the browser: three lamps, arrows, and the address, large. */
function bar(address) {
  return canvas(2304, 112, g => {
    g.scale(2, 2); g.fillStyle = '#2b2f3a'; g.fillRect(0, 0, 1152, 56); ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(30 + i * 25, 28, 7.5, 0, 7); g.fill(); });
    g.strokeStyle = '#cfd3dc'; g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round'; const line = (...p) => { g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); }; line([136, 28], [118, 28]); line([125, 20], [117, 28], [125, 36]); g.globalAlpha = .45; line([158, 28], [176, 28]); line([169, 20], [177, 28], [169, 36]); g.globalAlpha = 1; g.beginPath(); g.arc(211, 28, 8.5, -.6, 4.6); g.stroke(); line([212, 15], [219, 21.5], [211, 26]);
    g.fillStyle = '#171a22'; g.beginPath(); g.roundRect(246, 7, 800, 42, 21); g.fill(); g.fillStyle = '#cfd3dc'; g.beginPath(); g.roundRect(270, 25, 17, 13, 3); g.fill(); g.lineWidth = 2.4; g.beginPath(); g.arc(278.5, 24, 5.4, Math.PI, 0); g.stroke(); g.font = `600 30px ${ROUND}`; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(address, 302, 28.5); for (const y of [19, 28, 37]) { g.beginPath(); g.arc(1112, y, 2.6, 0, 7); g.fill(); }
  });
}
/** The four keys she has struck, as the game draws its keys. */
const typed = () => canvas(2304, 1328, g => { g.scale(2, 2); g.font = `700 132px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; [...'PLAY'].forEach((c, i) => { const x = 392 + i * 186; g.shadowColor = 'rgba(8, 8, 28, .55)'; g.shadowBlur = 34; g.shadowOffsetY = 8; g.fillStyle = '#f7f3ea'; g.beginPath(); g.roundRect(x - 80, 196, 160, 172, 26); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = '#171a22'; g.fillText(c, x, 290); }); });
/** The laptop's screen, seen as it leans: corners are [x, y, distance from the lens] in the settled picture. */
function screen(corners, top, uniforms) {
  const P = [], Q = [], cx = corners.reduce((a, c) => a + c[0] / 4, 0), cy = corners.reduce((a, c) => a + c[1] / 4, 0); corners.forEach(([x, y, d], i) => { P.push(...at(cx + (x - cx) * 1.004, cy + (y - cy) * 1.004)); Q.push([0, 1, 1, 0][i] / d, [0, 0, 1, 1][i] / d, 1 / d); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex([0, 3, 1, 1, 3, 2]);
  const m = new THREE.Mesh(g, layer({ ...uniforms, top: v(top) }, `varying vec3 w; uniform sampler2D map, top, word; uniform float said; void main() { vec2 u = w.xy / w.z; float b = 56. / 720.; vec3 c = u.y < b ? texture2D(top, vec2(u.x, u.y / b)).rgb : texture2D(map, vec2(u.x, (u.y - b) / (1. - b))).rgb; vec4 p = texture2D(word, vec2(u.x, (u.y - b) / (1. - b))); if (u.y > b) c = mix(c, p.rgb, p.a * said); c = pow(c, vec3(2.2)); c = c * 1.06 + vec3(.010, .008, .012) * smoothstep(1.3, 0., u.x + u.y); /* the room, faint in the glass */ gl_FragColor = vec4(c, 1.); }`, { vertexShader: 'attribute vec3 q; varying vec3 w; void main() { w = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }' })); m.renderOrder = 10; m.frustumCulled = false; return m;
}
/** The logo, and under it what to do and where. */
function title(o, r) {
  const G = new THREE.Group(), K = o.wide / WIDE, high = K * 100, x0 = o.x - o.wide / 2, parts = [], tex = c => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; t.anisotropy = 16; r.initTexture(t); return t; };
  const words = (l, t, w, h, from, draw) => { const m = sheet(l, t, l + w, t + h, layer({ map: v(tex(canvas(w * 2, h * 2, g => { g.scale(2, 2); g.translate(-l, -t); g.shadowColor = 'rgba(8, 8, 28, .75)'; g.shadowBlur = 22; draw(g); }))), soft: v(new THREE.Vector4(0, 0, 0, 0)), k: v(0) }, PICTURE), 40); parts.push([m, from]); G.add(m); };
  words(x0 - 40, o.top - 30, o.wide + 80, high + 60, 0, g => logo(g, o.x, o.top, high));
  const line = (text, y, size, color, weight, space, from) => words(o.x - 600, y - size, 1200, size * 1.5, from, g => { g.font = `${weight} ${size}px ${ROUND}`; g.letterSpacing = `${space}px`; g.textAlign = 'center'; g.fillStyle = color; g.fillText(text, o.x, y); }); line(o.say, o.sayAt, o.saySize, '#ffdc96', 600, .6, .04); line(o.address, o.addressAt, o.addressSize, '#fff', 700, .8, .08);
  return { G, set(t) { const s = t - o.t; for (const [m, from] of parts) { const k = smooth((s - from) / .18); m.material.uniforms.k.value = k; m.position.y = -.16 * (1 - smoother((s - from) / .34)); m.visible = k > 0; } } };
}

/** Pictures of which only those on show are kept in memory: together they would not fit at the size of a 4K film. */
class Reel {
  constructor(load) { this.load = load; this.tex = new Map(); }
  async show(list) { const need = new Set(list); await Promise.all([...need].filter(n => !this.tex.has(n)).map(async n => this.tex.set(n, await this.load(n)))); for (const [n, t] of this.tex) if (!need.has(n)) { t.dispose(); this.tex.delete(n); } }
  at(n) { const t = this.tex.get(n); if (!t) throw new Error(`film: picture ${n} of the last shot is not ready`); return t; }
  clear() { for (const t of this.tex.values()) t.dispose(); this.tex.clear(); }
}

/** S.play: { address, say, typed, play, title } the last three in seconds of the shot: the last key is struck, the game starts, the name appears. */
export async function cafe(L, S) {
  const o = S.play, r = L.renderer, fine = L.film.print.fine, G = new THREE.Group(), scene = new THREE.Scene(), made = []; scene.background = new THREE.Color(0); fine.add(G);
  const load = async (f, mip = true) => { const q = await fetch(DIR + f); if (!q.ok) throw new Error(`film: ${DIR + f} is missing; tools/film/turn/make.sh draws it`); const im = await createImageBitmap(await q.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; r.initTexture(t); im.close(); return t; };
  const [places, story] = await Promise.all(['places.json', 'bird.json'].map(f => fetch(DIR + f).then(q => q.json()))); await loadLogo(); await Promise.all(['600 40px Cabin', '700 40px Cabin'].map(f => document.fonts.load(f))); const [city, room, glow] = await Promise.all(['city.webp', 'room.webp', 'glow.webp'].map(f => load(f))), near = new Set(story.frames.filter(f => f[1]).map(f => f[0]));
  const birds = new Reel(i => load(`${near.has(i) ? 'near' : 'bird'}/${i}.webp`, !near.has(i))), ride = new Reel(i => load(`ride/${i}.webp`));
  const poseAt = t => story.frames[clamp(Math.floor(t * FPS + 1e-6), 0, story.frames.length - 1)], rideAt = t => clamp(Math.floor((t - o.play) * RIDE + 1e-6), 0, story.ride - 1);
  await birds.show([poseAt(0)[0]]); await ride.show([0]);
  made.push(city, room, glow);
  const picture = (map, soft = [0, 0, 0, 0]) => layer({ map: v(map), soft: v(new THREE.Vector4(...soft)), k: v(1) }, PICTURE), add = m => { G.add(m); return m; };
  add(sheet(960 - 1056, 433 - 594, 960 + 1056, 433 + 594, picture(city), 0, SKY));
  const shade = layer({ k: v(0) }, 'varying vec2 u; uniform float k; void main() { vec2 q = (u - .5) * 2.; float a = k * exp(-dot(q, q) * 2.4) * smoothstep(1., .75, abs(q.x)) * smoothstep(1., .75, abs(q.y)); gl_FragColor = vec4(vec3(.006, .007, .028) * a, a); }'); add(sheet(-240, -120, 1280, 660, shade, 1, SKY));
  const shown = v(ride.at(0)), top = new THREE.CanvasTexture(bar(o.address)); top.flipY = false; top.colorSpace = THREE.NoColorSpace; top.anisotropy = 16; made.push(top); const word = new THREE.CanvasTexture(typed()), said = v(0); word.flipY = false; word.colorSpace = THREE.NoColorSpace; word.premultiplyAlpha = false; word.anisotropy = 8; made.push(word); add(screen(places.screen, top, { map: shown, word: v(word), said })); add(sheet(0, 0, 1920, 1080, picture(room), 12)); const bird = add(sheet(...places.bird, picture(birds.at(poseAt(0)[0]), [.05, .05, .05, 0]), 14));
  const shine = add(sheet(0, 0, 1920, 1080, layer({ map: v(glow), k: v(1) }, 'varying vec2 u; uniform sampler2D map; uniform float k; void main() { gl_FragColor = vec4(pow(texture2D(map, u).rgb, vec3(2.2)) * k, 0.); }'), 20)), steam = layer({ t: v(0) }, `varying vec2 u; uniform float t; float h(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
    void main() { float y = 1. - u.y, x = (u.x - .5) * 2. + (n(vec2(3., y * 2.4 - t * .55)) - .5) * 1.3 * y, w = .22 + .5 * y, s = n(vec2(x * 2.6, y * 3.2 - t * .8)) * n(vec2(x * 5. + 9., y * 5. - t * 1.2)); gl_FragColor = vec4(vec3(.62, .60, .62) * exp(-x * x / w / w) * smoothstep(.06, .5, s) * smoothstep(0., .18, y) * smoothstep(1., .35, y) * .15, 0.); }`); add(sheet(272, 452, 408, 560, steam, 21));
  const keys = add(sheet(0, 0, 1920, 1080, picture(birds.at(poseAt(0)[0])), 50)); const T = title({ t: o.title, x: 522, wide: 410, top: 20, say: o.say, sayAt: 338, saySize: 50, address: o.address, addressAt: 446, addressSize: 102 }, r); G.add(T.G);
  /** Where the picture is held: slowly closer to the keys until the last one is struck; then near the pigeon and the running game, and drawn back until the sky has room for the words. */
  const view = t => { if (t < o.play) return [960, 540, 1.005 + .055 * smooth(t / o.typed)]; const u = smoother((t - o.play) / (o.title - o.play - .05)), z = Math.exp(Math.log(1.33) * (1 - u)), k = (1 - 1 / z) / (1 - 1 / 1.33); return [lerp(960, 1140, k), lerp(540, 672, k), z]; };
  return {
    scene, dispose() { fine.remove(G); G.traverse(q => { q.geometry?.dispose(); for (const m of [q.material].flat()) m?.dispose(); }); for (const t of made) t.dispose(); birds.clear(); ride.clear(); },
    /** Loads the pictures that the frame at second t shows, and lets go of all others. */
    async ready(t, fps = FPS) { const T = [0, .25, .5].map(a => t + a / fps); await Promise.all([birds.show(T.map(u => poseAt(u)[0])), ride.show(T.map(rideAt))]); },
    arrange(t, C) {
      const [x, y, z] = view(t); C.fov = FOV; C.position.set((x - 960) / 100, (540 - y) / 100, FAR / z); C.quaternion.identity(); C.updateProjectionMatrix(); C.updateMatrixWorld(true);
      const [n, near] = poseAt(t); keys.visible = near > 0; bird.visible = !near; (near ? keys : bird).material.uniforms.map.value = birds.at(n); said.value = smooth((t - o.play) / .06) * (1 - smooth((t - o.play - .62) / .3)); shown.value = ride.at(rideAt(t)); shine.material.uniforms.k.value = 1 + .05 * Math.sin(t * 7.3) * Math.sin(t * 11.9 + 1) ; steam.uniforms.t.value = t; shade.uniforms.k.value = .5 * smooth((t - o.title + .5) / .7);
      T.set(t);
    },
  };
}
