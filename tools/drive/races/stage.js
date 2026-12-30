import { MOOD } from '/src/light/finish.js';
import { pass, v } from '/src/light/pass.js';
import { Driver, RivalCar, SEATS } from './cast.js';
import { Lamps } from './lamps.js';
import { Splash } from './splash.js';

/** Who the film is about: at the wheel of our car, and the rival with their place among the rivals of the race. */
const CAST = { ours: 'nerina', rival: 'm10', car: 'car_hatch', number: 4 };
const RATE = 48000, FRAME = 1000 / 60, SAY = .25;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), ease = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const tremble = (x, k) => Math.sin(x * 2.1 + k) * .5 + Math.sin(x * 5.3 + k * 2.7) * .3 + Math.sin(x * 11.9 + k * 4.1) * .2;
const TAP = `registerProcessor('tap', class extends AudioWorkletProcessor { process(inputs, [out]) { inputs.forEach((p, i) => { for (let k = 0; k < 2; k++) { const from = p[k] || p[0]; if (from) out[2 * i + k].set(from); } }); return true; } })`;

/** Plays one shot after another in the running game, picture by picture. Needs the clock of clock.js. The fields of a shot are explained in shots.js. */
export class Stage {
  constructor(L) {
    Object.assign(this, { L, D: L.drive, R: L.drive.races, S: L.sound, shot: null, cam: null, pilot: null, tape: null, t: 0, blows: [] });
    const { D } = this, look = L.bike.camera, hands = D.hands, struck = D.struck;
    this.draw = L.finish.render; this.sharp = null;
    L.finish.mFocus = pass({ tZ: v(null), old: v(null), k: v(1), at: v(1) }, 'uniform sampler2D tZ, old; uniform float k, at; void main() { gl_FragColor = vec4(at, texture2D(old, vec2(.5)).r * k * 0., texture2D(tZ, u).r * 0., 1.); }');
    { const m = L.finish.mLens, put = (a, b) => { if (m.fragmentShader.includes(b)) return; if (!m.fragmentShader.includes(a)) throw new Error('The lens of src/light has changed: no ' + a); m.fragmentShader = m.fragmentShader.replaceAll(a, b); }; put('vec3 s = c.rgb', 'vec3 s = min(c.rgb, vec3(3.))'); put('texture2D(tC, q).rgb * k', 'min(texture2D(tC, q).rgb, vec3(3.)) * k'); put('const int N = 48', 'const int N = 110'); m.needsUpdate = true; }
    Object.defineProperty(L.finish, 'camera', { get: () => !!this.sharp, set() {}, configurable: true });
    L.finish.shutter = () => clamp((L.finish.look.shutter || 8) * .045, 0, .62);
    L.bike.camera = (camera, dt, keys) => { look(camera, dt, keys); this.film(camera, dt); };
    D.hands = keys => this.hands(hands.call(D, keys));
    D.struck = (blow, at, what) => { this.blows.push([+blow.toFixed(2), what === 'wall' ? 'wall' : 'car']); struck.call(D, blow, at, what); };
  }

  /** Brings the people of the film. Needs a clock that runs. */
  async hire() {
    const { L } = this, ready = o => L.world.prepare(o);
    this.ours = await new Driver(CAST.ours, SEATS.own, L.scene).load(L.renderer, ready); this.theirs = await new Driver(CAST.rival, SEATS[CAST.car], L.scene).load(L.renderer, ready); this.rival = await new RivalCar(this, CAST.car).load(ready); this.lamps = new Lamps(L.scene); this.splash = await new Splash(L.scene).load(ready);
    const { J } = this.D.looks.own; this.glass = []; J.body.traverse(o => { if (o.name.startsWith('glass_clear')) this.glass.push(o); }); return this;
  }
  /** Everybody in their seats, after the cars have been posed. */
  seated() {
    const { L, shot, D, R, ours, theirs, rival, t } = this, r = R.rivals[CAST.number]; if (!shot || !ours || !r) return;
    const { position: p, rotation: q } = D.looks.root, c = D.body; ours.sit(t, { x: c.x, y: p.y, z: c.z, yaw: c.yaw, pitch: q.x, roll: q.z }, c); ours.car.visible = !D.view.inside || !!this.cam;
    rival.window = typeof shot.window === 'function' ? shot.window(t) : shot.window || 0; if (shot.flight) this.carry(r, shot.flight(this)); rival.door = shot.door || 0; rival.bare = !!shot.bare; rival.step(t, r); theirs.sit(t, r.item, r.body); for (const o of this.glass) o.layers.set(shot.open ? 9 : 0);
    const real = D.boost.pace / 60; this.world += real; this.splash.step(real); this.lamps.step(1 / 60, L.clock, shot.signal?.(t)); this.glow(shot.glow);
  }
  /** Puts a rival where q says, and lets nothing else move or harm it. */
  carry(r, q) { if (!q) return; const b = r.body; Object.assign(r.item, q); b.place(q.x, q.z, q.yaw); b.damage?.mend(b); r.pilot.still = r.pilot.lost = 0; }
  /** The lamp that the game lends to the car as its headlamps, as light of any colour from any place: { from, to: metres to the right, up and ahead of the car, power, color }, or a function of the second that gives it. */
  glow(q) {
    const l = this.D.looks.lamp; if (typeof q === 'function') q = q(this.t); if (!l) return; const own = this.lent;
    if (!q) { if (own) { l.position.copy(own.position); l.target.position.copy(own.target); l.color.copy(own.color); Object.assign(l, own.beam); this.lent = null; } return; }
    this.lent ??= { position: l.position.clone(), target: l.target.position.clone(), color: l.color.clone(), beam: { intensity: l.intensity, angle: l.angle, distance: l.distance, decay: l.decay } };
    l.position.set(q.from[0], q.from[1], -q.from[2]); l.target.position.set(q.to[0], q.to[1], -q.to[2]); l.color.set(q.color); l.intensity = q.power; l.angle = q.angle || .5; l.distance = 40; l.decay = 1.2;
  }

  /** A place on the course: metres along the way, metres to the right of the line. */
  on(m, s = 0) {
    const Q = this.R.line, at = Q.findIndex(q => q.way >= m), i = clamp(at < 0 ? Q.length - 1 : at, 1, Q.length - 1), a = Q[i - 1], b = Q[i], k = clamp((m - a.way) / Math.max(.01, b.way - a.way), 0, 1), dx = mix(a.dx, b.dx, k), dz = mix(a.dz, b.dz, k);
    return { i, x: mix(a.x, b.x, k) - dz * s, z: mix(a.z, b.z, k) + dx * s, yaw: Math.atan2(dx, -dz) };
  }
  put(body, m, s, kmh) { const q = this.on(m, s); body.place(q.x, q.z, q.yaw); body.vx = body.fx * kmh / 3.6; body.vz = body.fz * kmh / 3.6; return q; }
  /** What the player's hands do to stay s metres to the right of the line, whoever is in the way. far: metres the eyes look ahead, and share: seconds more. */
  aim(s = 0, far = 7, share = .42) { const c = this.D.body, w = this.on(this.R.line[this.pilot.i].way + far + Math.max(0, c.v) * share, s), dx = w.x - c.x, dz = w.z - c.z, d = Math.hypot(dx, dz) || 1, side = dz * c.fx - dx * c.fz; return { steer: clamp(Math.atan2(2 * c.length * side / d, d) / c.lockAt(Math.max(0, c.v)), -1, 1), stick: true }; }

  hands(own) {
    const { shot, pilot, R, D } = this;
    if (!shot || !pilot) return own;
    if (R.state === 'done') return { ...own, go: 0, steer: pilot.hands(1 / 60, D.body, R.outlines).steer, stick: true, brake: D.body.v > 1 ? 1 : 0, hold: D.body.v <= 1 };
    if (R.state !== 'go') return { ...own, ...shot.hands?.(this.t, own, this) };
    const h = pilot.hands(1 / 60, D.body, R.outlines);
    return { ...own, ...h, boost: false, ...shot.hands?.(this.t, h, this) };
  }

  body(who) { return who === 'me' ? this.D.body : this.R.rivals[who].body; }
  /** Beside the road at m, s and `up`: turns after a car, `lead` seconds ahead of it. */
  side({ m, s, up = .7, lens, who = 'me', lead = 0, lag = 9, high = .7, shake = 0 }) {
    const q = this.on(m, s); let at = null;
    return (t, dt) => {
      const c = this.body(who), want = [c.x + c.vx * lead, high, c.z + c.vz * lead], fresh = !at, n = shake * clamp(14 / (Math.hypot(c.x - q.x, c.z - q.z) + 4), 0, 1.4);
      at = fresh ? want : mix3(at, want, 1 - Math.exp(-dt * lag));
      return { eye: [q.x + tremble(t * 9, 1) * n, up + tremble(t * 11, 2) * n, q.z + tremble(t * 9, 3) * n], at, lens: mix(...lens, ease(0, this.shot.sec, t)), fresh };
    };
  }
  /** Goes with a car: eye and at are [right, up, ahead] of it, each at the start and at the end of the shot. */
  with({ eye, at, lens, who = 'me', shake = .012, loose = 14, level = false }) {
    let yaw = null;
    return (t, dt) => {
      const c = this.body(who), fresh = yaw === null, k = ease(0, this.shot.sec, t), v = shake * clamp(c.speed / 40, 0, 1.2);
      yaw = fresh ? c.yaw : yaw + Math.atan2(Math.sin(c.yaw - yaw), Math.cos(c.yaw - yaw)) * (1 - Math.exp(-dt * loose));
      const fx = Math.sin(yaw), fz = -Math.cos(yaw), place = ([r, u, f]) => [c.x + fx * f - fz * r, u, c.z + fz * f + fx * r], e = place(mix3(...eye, k));
      return { eye: [e[0] + tremble(t * 13, 1) * v, e[1] + tremble(t * 17, 2) * v, e[2] + tremble(t * 13, 3) * v], at: place(mix3(...at, k)), lens: mix(...lens, k), fresh, roll: level ? 0 : clamp(-(c.side2 || 0) * .0022, -.05, .05) };
    };
  }
  /** How far away it is sharp, in metres, or whose eyes are; without it everything is. */
  focus(at) { const metres = typeof at === 'function' ? at(this.t, this) : at === 'ours' || at === 'theirs' ? this.depth(this[at].one.h.middle()) : at; this.sharp = metres || null; if (metres) this.L.finish.mFocus.uniforms.at.value = 1 / metres; }
  /** A camera that knows nothing of cars. frame: { x, z, yaw }; eye and at are [right, up, ahead] of it, at the start and at the end of the shot, or functions of the second. */
  still({ frame, post, eye, at, lens, shake = 0 }) {
    frame ??= this.on(post); let fresh = true; const fx = Math.sin(frame.yaw), fz = -Math.cos(frame.yaw), place = ([r, u, f]) => [frame.x + fx * f - fz * r, u, frame.z + fz * f + fx * r], now = (q, t, k) => typeof q === 'function' ? q(t) : mix3(...q, k);
    return t => { const k = ease(0, this.shot.sec, t), e = place(now(eye, t, k)), out = { eye: [e[0] + tremble(t * 11, 1) * shake, e[1] + tremble(t * 13, 2) * shake, e[2] + tremble(t * 11, 3) * shake], at: place(now(at, t, k)), lens: typeof lens === 'function' ? lens(t) : mix(...lens, k), fresh }; fresh = false; return out; };
  }
  /** Beside Tristan's car wherever it floats: eye and at are [right, up, back] in it, and do not rock with it. */
  beside({ eye, at, lens }) { let fresh = true; return t => { const q = this.R.rivals[CAST.number].item, k = ease(0, this.shot.sec, t), s = Math.sin(q.yaw), c = -Math.cos(q.yaw), base = q.y * .8, place = ([r, u, b]) => [q.x - s * b - c * r, u + base, q.z - c * b + s * r], o = { eye: place(mix3(...eye, k)), at: place(mix3(...at, k)), lens: mix(...lens, k), fresh }; fresh = false; return o; }; }
  /** Straight at one lamp of the traffic light. Eye and target give [right, height, distance from the lens] in metres in the tilted housing. */
  lamp({ eye, at, lens }) {
    let fresh = true;
    return t => { const q = { eye: this.lamps.point(eye(t)), at: this.lamps.point(at(t)), lens: lens(t), fresh }; fresh = false; return q; };
  }
  depth(p) { const e = this.L.camera.matrixWorldInverse.elements; return Math.max(.3, -(e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14])); }
  /** Puts the eye where the shot wants it, with the means of src/drive/shots.js, which knows slopes and kerbs. */
  film(camera, dt) {
    this.focus(this.shot?.focus); this.seated();
    if (this.shot?.plain) MOOD.y = 0;
    const q = this.cam?.(this.t, dt); if (!q) return;
    const c = this.D.body, s = this.D.shots, fits = s.fits, seen = ([x, y, z]) => { const p = [-(x - c.x) * c.fz + (z - c.z) * c.fx, y, (x - c.x) * c.fx + (z - c.z) * c.fz]; return [p, p]; };
    s.fits = () => true; s.now = { eye: seen(q.eye), at: seen(q.at), lens: [q.lens, q.lens], side: 1, ahead: 0, high: true, sec: 9 }; s.cut = false;
    s.put(camera, 0); s.now = null; s.fits = fits; this.D.looks.seat(false);
    if (q.roll) camera.rotation.z = q.roll;
    if (q.fresh) camera.userData.cut = true;
  }

  /** Lets the game play into a tape instead of a speaker. The tape has four pairs of tracks: all together, the cars of the race, the town, and the signals, which carry the town too once the echo of src/transit/echo.js is up. */
  async listen(frames) {
    const { S, D, L } = this, quantum = 128 / RATE, tape = new OfflineAudioContext(8, Math.ceil((frames + 3) / 60 * RATE), RATE); await S.cooked;
    S.c = tape; S.taping = true; S.open(tape); S.ears.update(.03, L.bike, true, 'ride'); S.m.out.gain.value = S.m.out.gain.was = 1;
    D.motor.on = true; D.motor.plug(S.m); for (let i = 0; i < 400 && !D.motor.desks.get(S.m)?.node; i++) await this.rest(10);
    const desk = D.motor.desks.get(S.m); if (!desk?.node) throw new Error('The car has no sound: src/drive/speaker.js did not start');
    desk.character = null;
    const code = URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' })); await tape.audioWorklet.addModule(code); URL.revokeObjectURL(code);
    const tap = new AudioWorkletNode(tape, 'tap', { numberOfInputs: 4, numberOfOutputs: 1, outputChannelCount: [8], channelCount: 2, channelCountMode: 'explicit' });
    S.m.out.disconnect(); [S.m.out, desk.node, S.m.town, S.m.ui].forEach((n, i) => n.connect(tap, 0, i)); tape.destination.channelCount = 8; tape.destination.channelInterpretation = 'discrete'; tap.connect(tape.destination);
    let n = 0, all = null;
    this.tape = {
      next() { const p = tape.suspend(Math.round(++n / 60 / quantum) * quantum); if (all) tape.resume(); else all = tape.startRendering(); return p; },
      async end() { tape.resume(); const b = await all, a = new Float32Array(Math.round(frames / 60 * RATE) * 8); for (let k = 0; k < 8; k++) { const d = b.getChannelData(k); for (let i = 0; i * 8 < a.length; i++) a[i * 8 + k] = d[i]; } return a; },
    };
  }

  /** Hands bytes to the tool. As a blob: Chrome takes thirty times as long over a bare array the size of a 4K picture. It keeps every blob until the page is cleared up, which needs Chrome started with --expose-gc. */
  async post(url, bytes) {
    const body = new Blob([bytes]), send = () => fetch(url, { method: 'POST', mode: 'no-cors', body });
    this.posts = (this.posts || 0) + 1; if (this.posts % 12 === 0) globalThis.gc?.();
    return send().catch(async () => { globalThis.gc?.(); await this.rest(300); return send(); });
  }
  rest(ms) { return new Promise(r => TIME.later(r, ms)); }
  /** Whatever counts on from shot to shot begins anew, so that a shot does not depend on the one before it. */
  forget() { const T = this.L.traffic; for (const q of [T, T.people, this.L.street, this.L.life]) q.k = 1; if (T.buses) Object.assign(T.buses, { cur: 0, age: 9, runs: [], rails: [], was: undefined }); T.loose.length = 0; T.clear(); }

  /** Builds the place, puts everybody where the shot begins and stops the clock, `warm` seconds before the first picture. frames: how long the tape is. */
  async set(s, frames) {
    const { L, D, R } = this;
    if (TIME.on) TIME.run();
    this.shot = this.cam = this.pilot = null; L.finish.render = this.draw;
    if (R.on) R.giveUp();
    R.close(); L.play.dares.wait = 1e9; L.play.dares.now = null; L.ui.saved.rain = 0; L.A.when(s.light || 'golden'); L.A.weather(); D.mine.damage?.mend(D.mine); D.view.choose('behind'); D.shots.end(); D.shots.skip = null; R.turn = 3; L.traffic.density = s.traffic ?? .7;
    if (s.race) { await R.begin(s.race); for (let i = 0; i < 600 && (R.state !== 'red' || D.busy()); i++) await this.rest(20); if (R.state !== 'red') throw new Error('No race to film: ' + s.race); }
    if (s.at !== undefined) { const q = this.on(s.at, s.s); D.stand(q.x, q.z, q.yaw); await this.rest(120); await L.cells.whole(q.x, q.z, 2); L.city.relief.fill(q.x, q.z); }
    await this.rest(1200); await this.listen(frames); await TIME.stop(11);
    L.clock = 40; this.forget(); this.ours?.play(s.ours); this.theirs?.play(s.theirs); L.ui.hint(''); L.ui.toastEl?.classList.add('off'); D.boost.gas = D.boost.focus = 1; D.motor.gauge.forget(); L.finish.render = () => {}; this.t = this.world = -(s.warm || 0); this.splash?.clear();
    if (s.red === undefined) this.race(s); else this.line(s);
    if (s.view) D.view.choose(s.view);
    this.lamps.group.visible = !!s.lamps;
    if (s.lamps) { const c = D.body, near = [...new Set(L.props.sigGrid.near(c.x, c.z, 30))].map(o => [Math.hypot(o.x - c.x, o.z - c.z), o]).sort((a, b) => a[0] - b[0])[0]; this.lamps.at(near[1]); }
    D.gps().saved.line = s.band !== false; this.shot = s;
  }
  /** Somebody for the wheel of the player's car, who makes no mistakes. */
  drive(s, i) { const { R } = this, P = R.rivals[0].pilot.constructor, p = this.pilot = new P(R.line, s.skill ?? 1.03, 13); p.start(i); for (const q of [this, ...R.rivals]) q.pilot.calm = 1e9; return p; }
  /** In the middle of a race: s.at metres along the way at s.kmh. s.cars: each rival as [metres ahead, metres right of the line, km/h, skill]. */
  race(s) {
    const { D, R } = this, gate = m => { const k = R.gates.findIndex(g => g.m > m + 20); return k < 0 ? R.gates.length - 1 : k; };
    R.t = -.0001; TIME.step(FRAME); R.board.start(null); D.view.off = 0;
    const q = this.put(D.body, s.at, s.s, s.kmh), p = this.drive(s, q.i); p.aside = p.want = s.s || 0; if (s.prefer !== undefined) p.prefer = s.prefer;
    D.view.reset(D.body.yaw); D.looks.park(D.body); D.tell(); R.t = R.time = s.time ?? s.at / 30; R.gate = gate(s.at); R.mark(); R.guide.pilot.start(q.i);
    R.rivals.forEach((r, i) => { const [ahead, side, kmh, skill] = s.cars?.[i] || [-260 - 30 * i, 0, 90], w = this.put(r.body, Math.max(2, s.at + ahead), side, kmh); r.pilot.start(w.i); r.pilot.aside = r.pilot.want = side; if (s.cars?.[i]) r.pilot.prefer = side; if (i === CAST.number && s.nil) this.lead(r, s.nil); if (skill) r.pilot.skill = skill; r.gate = gate(s.at + ahead); });
    this.forget();
  }
  /** Lets f have a last word on what the hands of a rival do. */
  lead(r, f) { const p = r.pilot, own = p.hands; p.hands = (...a) => { const h = own.apply(p, a); return { ...h, ...f(this.t, h, this) }; }; }
  /** At a red light somewhere on the course: the player s.at metres along the way, the rivals round it as in race(), everybody standing. */
  line(s) {
    const { D, R } = this, q = this.put(D.body, s.at, s.s, 0); R.start = { x: q.x, z: q.z, yaw: q.yaw, at: q.i }; R.t = s.red - (s.warm || 0); D.shots.skip = D.shots.seen = R.start; D.shots.end();
    R.rivals.forEach((r, i) => { const [ahead, side] = s.cars?.[i] || [-60 - 9 * i, 0], w = this.put(r.body, s.at + ahead, side, 0); r.pilot.start(w.i); r.pilot.aside = r.pilot.want = r.pilot.prefer = side; if (i === CAST.number && s.nil) this.lead(r, s.nil); r.tell(0); });
    D.view.reset(D.body.yaw); D.looks.park(D.body); D.tell(); R.guide.pilot.start(q.i); this.drive(s, q.i); R.near = R.count(D.body, { gate: 0 }); this.forget();
  }

  /** One sixtieth of a second. shown: whether a picture is drawn. url: where its dots go, bottom row first. Gives what there was to see. */
  async step(shown, url) {
    const { L, shot } = this, here = at => Math.abs(this.t - at) < 1 / 120;
    L.finish.render = shown ? this.draw : () => {};
    if (here(-SAY) && shot.cam) this.cam = this[shot.cam[0]](shot.cam[1]);
    for (const [at, f] of shot.cues || []) if (here(at)) f(this);
    shot.each?.(this.t, this); TIME.step(FRAME);
    const sent = url && this.post(url, this.dots()), seen = this.seen();
    await this.tape.next(); this.t += 1 / 60; await sent; return seen;
  }
  dots() { const { renderer } = this.L, gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, all = this.all?.length === w * h * 4 ? this.all : this.all = new Uint8Array(w * h * 4); renderer.setRenderTarget(null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, all); return all; }
  seen() { const { L, D, R } = this, c = D.body, e = L.camera.position, k = R.line?.[R.closest(c)]; return { t: +this.t.toFixed(3), state: R.state, way: k && Math.round(k.way), kmh: Math.round(c.speed * 3.6), place: R.on ? R.order().findIndex(q => q.me) + 1 : 0, x: +c.x.toFixed(2), z: +c.z.toFixed(2), wear: +(c.damage?.wear || 0).toFixed(3), eye: [e.x, e.y, e.z].map(v => +v.toFixed(2)), turn: +L.camera.rotation.y.toFixed(4), d: +Math.hypot(e.x - c.x, e.z - c.z).toFixed(2), wet: this.splash?.age >= 0 ? 1 : 0, blows: this.blows.splice(0) }; }
  async end(url) {
    const a = await this.tape.end(); await this.post(url, a);
    if (this.shot.map) { this.D.gps().big.leave(); for (const e of document.querySelectorAll('#mapstyle, #arrow, .pulse')) e.remove(); }
    this.S.taping = false; this.tape = this.cam = this.shot = this.pilot = null; TIME.run(); this.L.finish.render = this.draw;
  }
}
