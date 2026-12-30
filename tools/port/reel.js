import * as THREE from 'three';
import { Town } from '/src/film/town.js';
import { TIMES, blend } from '/src/sky.js';
import { unproject } from '/src/city.js';
import { SIGHT } from '/src/beach/sight.js';

const L = window.LDN;
const pause = ms => new Promise(done => setTimeout(done, ms));
const smooth = t => t * t * (3 - 2 * t);

/** A film shows a whole beach at once, the game only what is near. Read when the first beach is built. */
Object.assign(SIGHT, { people: 420, things: 900, reach: 4, high: 400, rows: 1100, pieces: 6000, triangles: 4e6 });

/** The blue hour: the sun is just gone and the lamps are lit. The game goes straight from golden to night. */
TIMES.blue = {
  ...blend(TIMES.golden, TIMES.night, .8),
  name: 'Blue hour', az: 292, el: 1, sun: 0xff8a55, si: .25, zen: 0x172a58, hor: 0x6a5a72, glow: 0xb06a50,
  amb: 1.15, exp: 1.7, night: .9, fog: .00015, pg: [.24, .27, .46], eg: .62,
  look: { ...TIMES.night.look, con: 1.7, sat: 1.16, cool: 1.2, warm: .5, bloom: .1, key: .27, air: 1, mist: .5, open: 1 },
};
/** Where the waves stand when a shot begins, unless it says so itself. */
const CLOCK = 312;
/** Metres round the camera that no vendor without a part may cross, and the chance to be there that people.js gives every vendor. */
const CLEAR = 16, ROUND = .17;
/** Hours that borrow the photograph of another. */
const PICTURE = { blue: 'golden' };

/** A smooth way through points at an even pace: from a part of it, 0 to 1, to the place there. */
function way(points) {
  if (points.length === 1) return () => new THREE.Vector3(...points[0]);
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'centripetal');
  curve.arcLengthDivisions = 600;
  return t => curve.getPointAt(Math.min(1, Math.max(0, t)));
}
/** The value at the part t of a list of numbers, 0 to 1. */
const between = (list, t) => {
  const s = Math.min(.999999, Math.max(0, t)) * (list.length - 1), i = Math.floor(s);
  return list.length === 1 ? list[0] : THREE.MathUtils.lerp(list[i], list[i + 1], smooth(s - i));
};

/** Slivers of time, summed as light, then printed with a trace of grain that keeps skies from banding. */
class Print {
  constructor(renderer) {
    this.r = renderer;
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene = new THREE.Scene();
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.sheet = new THREE.Mesh(shape);
    this.sheet.frustumCulled = false;
    this.scene.add(this.sheet);
    const pass = (uniforms, fragmentShader, more) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: 'varying vec2 u; void main() { u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader, ...more });
    this.add = pass({ t: { value: null }, k: { value: 1 } }, 'varying vec2 u; uniform sampler2D t; uniform float k; void main() { gl_FragColor = vec4(pow(texture2D(t, u).rgb, vec3(2.2)) * k, k); }', { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.out = pass({ t: { value: null }, f: { value: 0 } }, `varying vec2 u; uniform sampler2D t; uniform float f;
      float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33 + f * .137); return fract((q.x + q.y) * q.z); }
      void main() { vec3 c = pow(max(texture2D(t, u).rgb, 0.), vec3(1. / 2.2)); gl_FragColor = vec4(c + (h(gl_FragCoord.xy) + h(gl_FragCoord.xy + 17.3) - 1.) * .0065, 1.); }`);
    const target = renderer.setRenderTarget.bind(renderer);
    this.target = target;
    this.taking = false;
    renderer.setRenderTarget = (t, ...rest) => target(t === null && this.taking ? this.sliver : t, ...rest);
  }
  size(w, h) {
    const make = type => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    Object.assign(this, { w, h, sliver: make(THREE.HalfFloatType), sum: make(THREE.FloatType), print: make(THREE.UnsignedByteType) });
  }
  draw(material, to) {
    this.sheet.material = material;
    this.target(to);
    this.r.render(this.scene, this.camera);
  }
  /** Runs render() with the canvas swapped for a sliver and lays it over the ones before. */
  take(render, i, n) {
    this.taking = true;
    try { render(); } finally { this.taking = false; }
    if (!i) { this.target(this.sum); this.r.setClearColor(0, 0); this.r.clear(); }
    this.add.uniforms.t.value = this.sliver.texture;
    this.add.uniforms.k.value = 1 / n;
    this.draw(this.add, this.sum);
  }
  /** The finished picture, bottom row first. */
  async read(buffer, number) {
    this.out.uniforms.t.value = this.sum.texture;
    this.out.uniforms.f.value = number % 1009;
    this.draw(this.out, this.print);
    this.target(null);
    return this.r.readRenderTargetPixelsAsync(this.print, 0, 0, this.w, this.h, buffer);
  }
}

/** The camera, the light and the players of a shot in the running game, for cinema.mjs and listen.mjs. subs: slivers of time in a frame. shutter: the part of a frame that it stays open. It takes the game over for good: reload the page to play. */
export class Reel {
  constructor({ subs = 4, fps = 60, shutter = .5 } = {}) {
    Object.assign(this, { subs, fps, shutter });
    L.hold(true);
    L.fly = null;
    L.A.quality('ultra');
    L.finish.streaks = false;
    L.traffic.density = 1;
    L.cells.seen.stop();
    L.scene.userData.horizon.walls.layers.set(31);
    L.sky.u.stars.value = 0;
    document.getElementById('ui').style.display = 'none';
    this.print = new Print(L.renderer);
    this.print.size(L.renderer.domElement.width, L.renderer.domElement.height);
    this.town = Object.assign(Object.create(Town.prototype), { L, c: { x: 0, z: 0 } });
    for (const mark of L.world.marks) { mark.reach0 = mark.reach; mark.sight = Infinity; }
    this.moment = null;
    const real = performance.now.bind(performance);
    performance.now = () => this.moment ?? real();
  }
  get dots() { return [this.print.w, this.print.h]; }
  /** Puts the camera where it is at the part t of the shot. */
  aim(t) {
    const { camera } = L, { eye, target, shot } = this, k = shot.settle ? 1 - (1 - t) ** (1 + shot.settle) : t;
    const p = eye(k), q = target(k);
    camera.position.copy(p);
    camera.rotation.set(Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)), Math.atan2(p.x - q.x, p.z - q.z), 0, 'YXZ');
    camera.fov = between(shot.fov, k);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return camera;
  }
  /** Moves the world on by dt seconds of film. */
  step(dt) { if (dt > 0) L.step(dt, dt); }
  /** Draws the world as it is now. The mirror in the water is told to look round for every picture: otherwise a boat that changes to a finer model is missing from it for some frames. */
  picture(dt) {
    const { finish, scene, camera, sky, waterMirror } = L, before = this.moment;
    this.now = (this.now ?? 1e6) + dt * 1000;
    camera.updateMatrixWorld();
    waterMirror.wait = 0;
    waterMirror.step(dt);
    finish.look.near = 0;
    this.moment = this.now;
    finish.then = this.now - dt * 1000;
    try { finish.render(scene, camera, sky.exposure * (scene.userData.horizon?.lift || 1)); } finally { this.moment = before; }
  }
  /** Sets the hour and waits for its photograph of the sky. */
  async light(hour) {
    const { sky } = L, picture = PICTURE[hour] ?? hour;
    for (const key of new Set([picture, hour])) {
      if (key !== picture) sky.pics.set(key, sky.pics.get(picture));
      sky.set(key, 0);
      for (let i = 0; i < 400 && !(sky.pics.get(key)?.isTexture && sky.show); i++) { L.step(.001, .001); await pause(25); }
      sky.show = 1;
      sky.u.pic.value = 1;
    }
  }
  /** Lets the town finish whatever it is building; a picture now and then hands the shapes to the graphics card. */
  async settle(seconds = 40) {
    const { cells, world, city, waiting } = L, until = Date.now() + seconds * 1000;
    for (let calm = 0; calm < 25 && Date.now() < until;) {
      this.step(1 / 60);
      this.picture(1 / 60);
      const stirring = cells.busy || world.busy || waiting.size || city.relief.busy;
      calm = stirring ? 0 : calm + 1;
      await pause(30);
    }
  }
  /** Builds what the shot sees from any place of its way, lets the town live for some seconds, and ends with the first picture ready. */
  async stage(shot) {
    this.shot = shot = { ...shot, length: shot.length ?? shot.seconds };
    this.eye = way(shot.eye);
    this.target = way(shot.target);
    this.at = 0;
    this.players = null;
    const [x, y, z] = shot.eye[0], views = [];
    L.shot(...unproject(x, z), y, 0, 0, 50);
    for (let i = 0; i <= 10; i++) { const c = this.aim(i / 10).clone(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); views.push(c); }
    const near = views.map(c => [c.position.x, c.position.z]);
    await this.light(shot.hour);
    await this.town.stand(views, near, { reach: shot.reach ?? 2600, max: shot.cells ?? 46 });
    await this.town.landmarks(views, near, { reach: shot.reach ?? 2600, max: 40 });
    this.aim(0);
    for (const [px, pz] of near) L.city.relief.fill(px, pz);
    L.traffic.clear();
    L.clock = shot.clock ?? CLOCK;
    await this.settle();
    for (const t of [1, .5, 0]) { this.aim(t); await this.settle(12); }
    L.traffic.clear();
    this.sail();
    this.cast();
    for (let i = 0; i < 30 * (shot.warm ?? 12); i++) { this.aim(0); this.step(1 / 30); }
    this.start = shot.clock ?? CLOCK;
    L.clock = this.start - 2;
    for (let i = 0; i < 120; i++) this.step(1 / 60);
    L.clock = this.start;
    this.sail();
    this.cast();
    this.warm(0);
    return { cells: this.town.cellCount, near: this.town.near.length, bathers: L.streets.beaches.people?.rows.length ?? 0 };
  }
  /** Draws the same moment until the eye, the mirror and the memory of the pictures before have settled. */
  warm(t, pictures = 48) {
    for (let i = 0; i < pictures; i++) {
      this.aim(t);
      L.finish.fresh = i < pictures - 4;
      this.step(1e-5);
      this.picture(1 / 60);
    }
  }
  /** Sailing boats that cross the picture: each from a place towards another, v metres a second. */
  sail() {
    for (const [i, { way, v = 2.6 }] of (this.shot.sails ?? []).entries()) Object.assign(L.life.yachts[i], { L: way, s: 0, v });
  }
  /** Vendors who have a part walk where the shot wants them, and call out on their cue. Others whose round comes close to the camera stay at home: one of them once walked right through the picture. */
  cast() {
    const beach = L.streets.beaches, { shot } = this;
    beach.vendors.next = Infinity;
    this.players = (shot.vendors ?? []).map(part => {
      const all = [...beach.live.values()].flatMap(c => c.items).filter(p => p.role === part.role && p.beat && !this.players?.some(q => q.p === p && q.part !== part));
      const [x, z] = part.beat[0];
      const p = this.players?.find(q => q.part === part)?.p ?? all.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
      const [ax, az] = part.beat[1];
      Object.assign(p, { x, z, beat: part.beat.flatMap(([a, b, face = -1]) => [a, b, face]), leg: 1, way: 1, halt: 0, speed: 1.1, yaw: Math.atan2(ax - x, z - az), chance: 0, hail: null });
      return { p, part };
    });
    const eyes = Array.from({ length: 9 }, (_, i) => this.eye(i / 8));
    for (const { items } of beach.live.values()) for (const p of items) {
      if (!p.beat || this.players.some(q => q.p === p)) continue;
      const round = Array.from({ length: p.beat.length / 3 }, (_, i) => new THREE.Vector3(p.beat[i * 3], 0, p.beat[i * 3 + 1])), nearest = new THREE.Vector3();
      const away = Math.min(...round.slice(1).flatMap((to, i) => eyes.map(eye => new THREE.Line3(round[i], to).closestPointToPoint(new THREE.Vector3(eye.x, 0, eye.z), true, nearest).distanceTo(new THREE.Vector3(eye.x, 0, eye.z)))));
      p.chance = away < CLEAR ? Infinity : ROUND;
    }
  }
  /** What happens at second s of the shot. */
  cue(s) {
    const { x, z } = L.camera.position;
    for (const { p, part } of this.players) for (const [from, sec] of part.calls ?? []) if (s >= from && s < from + sec) p.hail = { from: L.clock - (s - from), till: L.clock + from + sec - s, x, z };
  }
  /** Runs the world to frame n without pictures, for a still. */
  skip(n) {
    const { length } = this.shot;
    for (; this.at < n; this.at++) { const s = this.at / this.fps; this.aim(s / length); this.cue(s); this.step(1 / this.fps); }
    this.warm(n / this.fps / length, 30);
  }
  /** Draws the next frame. */
  frame() {
    const { fps, subs, shutter, shot, at } = this, dt = shutter / fps / subs;
    for (let i = 0; i < subs; i++) {
      const s = (at + (i + .5) / subs * shutter) / fps;
      this.aim(s / shot.length);
      this.cue(s);
      this.step(i ? dt : 1 / fps - dt * (subs - 1));
      this.print.take(() => this.picture(i ? dt : 1 / fps - dt * (subs - 1)), i, subs);
    }
    this.at++;
  }
  /** Films the given frames and posts each, raw, to url/number. */
  async roll(url, frames, still) {
    const { w, h } = this.print, sent = [], times = [];
    for (const [i, n] of frames.entries()) {
      const start = Date.now();
      if (still) this.skip(n);
      this.frame();
      const pixels = await this.print.read(new Uint8Array(w * h * 4), n);
      if (sent.length > 2) await sent.shift();
      sent.push(fetch(`${url}/${i}`, { method: 'POST', mode: 'no-cors', body: pixels }));
      times.push(Date.now() - start);
      if (i % 20 === 0) await pause(0);
    }
    await Promise.all(sent);
    times.sort((a, b) => a - b);
    return { ms: times[times.length >> 1], worst: times.at(-1), bathers: L.streets.beaches.people?.rows.length ?? 0, exposure: L.sky.exposure };
  }
}
