// The display of the game, laid over a shot of the film: hire meter, points, the name of the trick, the small map, the ways to go and the speed.
// Type, colours and shapes are those of src/play/hud.js, src/style.css, src/play/gps.css and src/pigeon/ui.js; the map is the game's own MiniMap. All of it is a plain function of the shot's time, drawn at the size of the picture.
// A shot asks for it with hud: {
//   on      { meter, points, map, ways, speed }: the second at which each springs up; left out, it is there from the first frame       off  the second from which it goes
//   gone    { meter: 1.2 }: the second at which that piece goes for good, while the others stay; -1: it is not there at all. Where the meter was, the points move up
//   way     [[t, 'bike' | 'walk' | 'pigeon'], ...]: the white mark jumps there; the first is where it stands when the shot begins
//   time    [from, to]: minutes of the hire         from   points at the start
//   won     [[t, points], ...]: the counter runs up      pops   [{ t, len, text, pts, x, y, hold: 1 }]: DE POC! +10; hold: it stays to the cut
//   chain   { t, len, text: [[t, name], ...], sum: [[t, points], ...], times: [[t, n], ...], pay: t, x, y }: the trick that is running; at `pay` its sum flies into the counter
//   at      t => [x, z, bearing, metres a second]: on a stage of its own, the place in that stage       plate  [street, quarter] }
import { MiniMap } from '../play/minimap.js';
import { Blips, ICONS } from '../play/blips.js';
import { hours, fare } from '../play/fare.js';
import { num } from '../play/hud.js';
import { BIKE, FEET, BIRD, CAR } from '../pigeon/ui.js';
import { SANS } from '../type.js';
import { clamp, lerp } from '../data.js';
import { track, smooth } from './track.js';
const SIZE = 1.5, SHEET = 3; // the game's pixels on a picture 1920 wide; dots of the map to one of them, enough for 4K
const WAYS = { bike: BIKE, walk: FEET, pigeon: BIRD, car: CAR }, SIGNS = new Set(['dock', 'sight', 'house', 'metro', 'fgc', 'hiring']), NEAR = 700, STRIDE = 16;
/** 0 to 1 with a small swing past the end, in d seconds. */
const spring = (t, d = .38) => { const u = clamp(t / d, 0, 1); return u >= 1 ? 1 : 1 - Math.exp(-5.2 * u) * Math.cos(7.2 * u) * (1 - u); };
/** Names of streets that would run across each other or under the rider's arrow are left out: of two the first, the bigger street, stays. way: where the rider is, [[x, z], ...] */
const apart = (list, k, way) => { const dots = n => [-1, -.6, -.2, .2, .6, 1].map(u => u * n.text.length * 2.7 / k).map(d => [n.x + Math.cos(n.turn) * d, n.z + Math.sin(n.turn) * d]), kept = []; for (const n of list) { const D = dots(n); if (![{ D: way }, ...kept].some(q => q.D.some(a => D.some(b => Math.hypot(a[0] - b[0], a[1] - b[1]) < 17 / k)))) kept.push({ n, D }); } return kept.map(q => q.n); };
const last = (list, t, none) => list?.findLast(k => k[0] <= t + 1e-6)?.[1] ?? none, rest = ms => new Promise(r => setTimeout(r, ms));
/** A drawing of the game as a picture in one colour. */
const drawn = (svg, colour, eye) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="408" height="408" ').replaceAll('currentColor', colour).replace('fill="#fff"', `fill="${eye}"`)); });

export class Display {
  constructor(L) { this.L = L; }
  async load(S, len) {
    this.o = S.hud; this.S = S; if (!S.hud) return; const L = this.L, gps = L.gps; this.len = len;
    await gps.loading;
    this.icons ??= Object.fromEntries(await Promise.all(Object.entries(WAYS).map(async ([k, s]) => [k, { off: await drawn(s, '#ffffff', '#14161a'), on: await drawn(s, '#14161a', '#ffffff') }])));
    if (!this.map) { this.signs = new Blips(); const m = this.map = new MiniMap({ tiles: gps.tiles, blips: this.signs, night: false, way: null, shown: () => true, top: b => ICONS[b.icon].top }), k = SHEET / m.d; for (const c of [m.sheet, m.flat, m.signs]) { c.width *= k; c.height *= k; } m.d = SHEET; m.asked = Infinity; /* names are asked for here, once a cut, so that none comes or goes */ gps.tiles.keep = 900; }
    this.cuts = [0, ...(S.cuts || []).map(c => Math.round(c.t * 30) / 30)]; this.scenes = []; for (const [i, t0] of this.cuts.entries()) this.scenes.push(await this.scene(t0, this.cuts[i + 1] ?? len, this.scenes[i - 1])); this.map.at = null;
  }
  /** Where the player is, which way they look, and how fast they are: metres a second. */
  spot(t) { return this.o.at ? this.L.film.set.world(this.o.at(t)) : this.L.film.pose(t); }
  /** What stays the same between two cuts: scale and names of the map, the plate, the signs near by; and over a cut too, if the story goes on close to where it was. Waits until every tile of the way is there. */
  async scene(a, b, was) {
    const L = this.L, m = this.map, T = m.gps.tiles, q = this.spot((a + b) / 2), foot = last(this.o.way, a, 'bike') === 'walk', stays = was?.foot === foot && Math.hypot(q.x - was.x, q.z - was.z) < 90, k = stays ? was.k : foot ? 1.5 : Math.max(.7, 1.2 - .03 * Math.abs(q.v || 0)), W = L.streets.where(q.x, q.z, Math.sin(q.yaw), -Math.cos(q.yaw)), r = 210 / k;
    const names = stays ? was.names : apart(await T.ask('names', { box: [q.x - r, q.z - r, q.x + r, q.z + r], k: k * SHEET, most: 7, big: 5 }), k, [a, (a + b) / 2, b - .02].map(t => this.spot(t)).map(p => [p.x, p.z])), signs = [...L.gps.blips.all.values()].filter(s => SIGNS.has(s.icon) && !s.live && Math.hypot(s.x - q.x, s.z - q.z) < NEAR), half = m.sheet.width / 2, t0 = performance.now();
    for (let t = a; t < b; t += .1) { const p = this.anchor(this.spot(t)); while (!T.draw(m.g, p.x, p.z, k * SHEET, half, half, half * 2, half * 2, false) && performance.now() - t0 < 20000) await rest(15); }
    return stays ? was : { x: q.x, z: q.z, k, foot, names, signs, plate: this.o.plate ?? (W.street ? [W.street, W.hood] : [W.hood, '']) };
  }
  anchor(p) { return { x: Math.round(p.x / STRIDE) * STRIDE, z: Math.round(p.z / STRIDE) * STRIDE }; }
  /** The game's map at second t. Its own habits (thinning out frames, easing the scale, copying the city now and then) are set aside: every frame must come out the same whenever it is drawn. */
  chart(t) {
    const m = this.map, S = this.scenes[Math.max(0, this.cuts.findLastIndex(c => c <= t + 1e-6))], q = this.spot(t), at = this.anchor(q); m.k = S.k; m.names = S.names; this.signs.all.clear(); for (const s of S.signs) this.signs.all.set(s.id, { ...s, count: s.icon === 'hiring' ? s.count : undefined, logo: undefined });
    if (!m.at || m.at.x !== at.x || m.at.z !== at.z || m.at.k !== S.k) m.copy(at, false); Object.assign(m, { age: -1e9, wait: 0, odd: true, t: t - 1 }); m.gps.foot = S.foot; m.update(1, q, q.yaw, (1.2 - S.k) / .055, S.foot); return S;
  }
  /** Draws it into g for a picture w dots wide and h high. */
  draw(g, t, w, h) {
    const o = this.o, P = SIZE * w / 1920, W = w / P, H = h / P, gone = o.off === undefined ? 1 : 1 - smooth((t - o.off) / .15); if (gone <= 0) return; const born = k => o.on ? t - (o.on[k] ?? 0) : 9; g.scale(P, P); g.lineJoin = 'round'; g.globalAlpha = gone; const since = k => t - (o.gone?.[k] ?? 1e9), up = UP * smooth((since('meter') - .12) / .38);
    const shade = (c, blur, y = 2) => { g.shadowColor = c; g.shadowBlur = blur * P; g.shadowOffsetY = y * P; }, bare = () => { g.shadowColor = 'transparent'; };
    /** One piece of the display: springs up round x, y. */
    const piece = (k, x, y, f) => { const u = born(k), left = 1 - smooth(since(k) / .3); if (u < 0 || !left) return; g.save(); const s = lerp(.55, 1, spring(u)); g.globalAlpha *= clamp(u / .08, 0, 1) * left; g.translate(x, y); g.scale(s, s); g.translate(-x, -y); f(u); g.restore(); };
    /** Words with a soft shadow, as over the game: twice, so that they stand out from bright paving too. */
    const say = (s, x, y, size, colour, { weight = 700, align = 'left', soft = 8 } = {}) => { g.font = `${weight} ${size}px ${SANS}`; g.textAlign = align; g.fillStyle = colour; for (const [c, blur, down] of soft ? [['#000b', soft * 1.5, 2], ['#000', 3, 0]] : [['transparent', 0, 0]]) { shade(c, blur, down); g.fillText(s, x, y); } bare(); return g.measureText(s).width; };

    // the meter: 0.40 for the first half hour
    const min = lerp(...(o.time || [4, 4]), clamp(t / this.len, 0, 1)); piece('meter', 22, 20, () => { shade('#0007', 16, 4); g.fillStyle = '#2b2d31'; g.beginPath(); g.roundRect(22, 20, 186, 80, 8); g.fill(); bare(); g.fillStyle = '#0c0d0f'; g.beginPath(); g.roundRect(24, 22, 182, 76, 6); g.fill(); g.save(); g.shadowColor = '#ff8a0066'; g.shadowBlur = 10 * P; g.font = `700 36px ${SANS}`; g.letterSpacing = '-1.26px'; g.fillStyle = '#ffb21e'; g.fillText(fare(min).toFixed(2), 36, 62); g.restore(); say('€', 193, 62, 19, '#b98a3a', { align: 'right', soft: 0 }); say(hours(min) + ' h', 37, 86, 17, '#8fd6a4', { soft: 0 }); });
    // the points: they run up to what has been won
    let shown = o.from ?? 0, bump = 0; for (const [a, n] of o.won || []) if (t >= a) { const left = n * Math.exp(-10 * (t - a)); shown += left < 1 ? n : n - left; bump = Math.max(bump, Math.exp(-6 * (t - a))); }
    piece('points', 26, 128 - up, () => { const s = 1 + .16 * bump; g.translate(26, 138 - up); g.scale(s, s); const k = say(num(shown), 0, 0, 32, bump > .12 ? '#ffd23a' : '#ffffff'); say('points', k + 9, 0, 19, '#ffffffd9'); });

    // the small map under its nameplate
    const my = H - 22 - 164; piece('map', 22, H - 22, () => {
      const S = this.chart(t);      shade('#0006', 12, 3); g.fillStyle = '#f7f5ee'; g.beginPath(); g.roundRect(19, my - 3 - 8 - 32, 256, 32, 9); g.fill(); bare(); const y = my - 20.5; g.save(); g.beginPath(); g.rect(19, my - 43, 245, 32); g.clip(); const k = say(S.plate[0], 30, y, 16, '#17181b', { soft: 0 }); g.font = `600 13px ${SANS}`; if (S.plate[1] && k + 14 + g.measureText(S.plate[1]).width < 234) say(S.plate[1], 264, y, 13, '#6a675f', { weight: 600, align: 'right', soft: 0 }); g.restore();
      shade('#0007', 18, 4); g.fillStyle = '#f7f5ee'; g.beginPath(); g.roundRect(19, my - 3, 256, 170, 16); g.fill(); bare(); g.save(); g.beginPath(); g.roundRect(22, my, 250, 164, 13); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(this.map.signs, 22, my, 250, 164); const l = g.createLinearGradient(0, my, 0, my + 43); l.addColorStop(0, '#ffffff38'); l.addColorStop(1, '#ffffff00'); g.fillStyle = l; g.fillRect(22, my, 250, 43); shade('#0006', 14, 0); g.strokeStyle = '#f7f5ee'; g.lineWidth = 3; g.beginPath(); g.roundRect(20.5, my - 1.5, 253, 167, 14.5); g.stroke(); bare(); g.restore();
    });

    // the ways to go: the white disc jumps from one to the other
    const list = Object.keys(WAYS), x = i => W - 26 - 26 - (list.length - 1 - i) * 60, cy = H - 48, way = o.way || [[0, 'bike']], n = Math.max(0, way.findLastIndex(k => k[0] <= t + 1e-6)), to = list.indexOf(way[n][1]), from = n ? list.indexOf(way[n - 1][1]) : to, go = n ? spring(t - way[n][0], .42) : 1, X = lerp(x(from), x(to), go);
    piece('ways', W - 142, cy, () => { for (const [i, k] of list.entries()) { g.fillStyle = '#14161ab8'; g.beginPath(); g.arc(x(i), cy, 26, 0, 7); g.fill(); g.drawImage(this.icons[k].off, x(i) - 17, cy - 17, 34, 34); } const hop = 26 * (1 + .14 * Math.sin(Math.PI * clamp(go, 0, 1))); g.beginPath(); g.arc(X, cy, hop, 0, 7); g.fillStyle = '#ffffff'; shade('#0006', 8); g.fill(); bare(); g.save(); g.clip(); for (const [i, k] of list.entries()) g.drawImage(this.icons[k].on, x(i) - 17, cy - 17, 34, 34); g.restore(); });
    const v = Math.abs(this.spot(Math.floor(t * 10 + 1e-6) / 10).v || 0) * 3.6; piece('speed', W - 26, H - 103, () => { const k = say('km/h', W - 26, H - 93, 20, '#ffffff', { weight: 600, align: 'right', soft: 10 }); say(String(Math.round(v)), W - 26 - k - 6, H - 93, 60, '#ffffff', { align: 'right', soft: 10 }); });

    // what has just happened, and the trick that is running
    for (const q of o.pops || []) { const u = t - q.t, len = q.len ?? 1.2; if (u < 0 || u >= len) continue; const s = 1 + .5 * (1 - spring(u, .24)), size = 35, out = q.hold ? 0 : smooth((u - len + .2) / .2), y = H * (q.y ?? .60) - 14 * out; g.save(); g.globalAlpha *= clamp(u / .05, 0, 1) * (1 - out); g.translate(W * (q.x ?? .5), y); g.scale(s, s); g.font = `700 ${size}px ${SANS}`; const add = q.pts ? `+${num(q.pts)}` : '', a = g.measureText(q.text).width, b = add ? g.measureText(add).width + 11 : 0, x0 = -(a + b) / 2; say(q.text, x0, 0, size, '#ffffff'); if (add) say(add, x0 + a + 11, 0, size, '#ffd23a'); g.restore(); }
    const c = o.chain, u = c ? t - c.t : -1; if (!c || u < 0 || t >= c.t + (c.len ?? 99)) return; const names = c.text.filter(k => k[0] <= t + 1e-6).map(k => k[1]), sum = Math.round(track(c.sum)(t)), times = last(c.times, t, 1), paid = c.pay === undefined ? -1 : t - c.pay, x0 = W * (c.x ?? .5), y0 = H * (c.y ?? .80);
    if (paid < 0) { const fresh = Math.min(...c.text.filter(k => k[0] <= t + 1e-6).map(k => t - k[0])), s = 1 + .22 * (1 - spring(fresh, .24)); g.save(); g.globalAlpha *= clamp((u + (c.held ? 1 : 0)) / .06, 0, 1); g.translate(x0, y0); g.save(); g.scale(s, s); say(names.join(' + '), 0, 0, 28, '#ffffff', { align: 'center' }); g.restore(); const beat = c.times ? Math.max(0, 1 - spring(t - (c.times.findLast(k => k[0] <= t + 1e-6)?.[0] ?? -9), .24)) : 0, a = num(sum), b = times > 1 ? ` × ${times}` : ''; g.font = `700 44px ${SANS}`; const wa = g.measureText(a).width, wb = g.measureText(b).width, left = -(wa + wb) / 2; say(a, left, 45, 44, '#ffffff'); if (b) { g.translate(left + wa + wb / 2, 30); g.scale(1 + .5 * beat, 1 + .5 * beat); say(b, -wb / 2, 15, 44, '#ffb21e'); } g.restore(); }
    else if (paid < PAID) { const k = smooth((paid - .20) / (PAID - .20)), s = (1 + .3 * (1 - spring(paid, .26))) * lerp(1, .5, k); g.save(); g.globalAlpha *= 1 - smooth((k - .75) / .25); g.translate(lerp(x0, 70, k), lerp(y0 + 40, 130 - up, k) - 60 * Math.sin(Math.PI * k)); g.scale(s, s); say(`+${num(sum * times)}`, 0, 0, 60, '#ffd23a', { align: 'center' }); g.restore(); }
  }
}
/** So long after the pay the sum has reached the counter. */
const PAID = .5;
/** How far the points move up when the meter goes, in the game's pixels, so that they stand where it stood. */
const UP = 90;
