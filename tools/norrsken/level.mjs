import { Bag, circle, hash, oblong } from './kit.mjs';
import { DESK, level } from '../../src/norrsken/plan.js';
const PI = Math.PI,
  SIDE = { n: 0, e: PI / 2, s: PI, w: -PI / 2 },
  OAK = '#c39a6b';

/** How much ground a thing takes: [half width, half depth, height, how far its middle lies behind its origin], or a radius and a height for what is round. Whatever is not listed can be walked through. */
const TAKES = {
  taskchair: [0.2, 1],
  meetchair: [0.2, 0.9],
  hallchair: [0.22, 0.8],
  barnchair: [0.22, 0.8],
  rustchair: [0.22, 0.85],
  loopchair: [0.22, 0.8],
  salmonchair: [0.22, 0.8],
  bluechair: [0.22, 0.8],
  stool: [0.19, 1],
  pouf: [0.2, 0.46],
  lady: [0.44, 0.4, 0.85],
  armchair: [0.42, 0.4, 0.75],
  sofa: [1.24, 0.5, 0.8],
  greensofa: [1.02, 0.48, 0.8],
  leathersofa: [1.1, 0.46, 0.8],
  woodchair: [0.34, 0.38, 0.8],
  tanlounge: [0.34, 0.38, 0.8],
  clubchair: [0.27, 0.78],
  cafetable: [0.32, 0.75],
  oaktable: [0.56, 0.75],
  oaklong: [1.25, 0.45, 0.75],
  hugewhite: [2.6, 0.42, 0.76],
  meettable: [1.5, 0.55, 0.75],
  meetround: [0.54, 0.75],
  clubtable: [1.5, 0.8, 0.76],
  lowtable: [0.6, 0.4, 0.36],
  lowround: [0.44, 0.38],
  sideboard: [0.9, 0.24, 0.78],
  pothos: [0.68, 0.18, 1.1],
  couch: [0.34, 0.96, 0.6],
  halfrack: [0.92, 0.7, 2.4, 0.18],
  adjbench: [0.28, 0.64, 0.5],
  smith: [1.12, 0.68, 2.3, 0.06],
  legpress: [0.84, 1.24, 1.5, -0.1],
  platepress: [0.78, 0.68, 1.6, 0.06],
  curvetread: [0.4, 0.88, 1.3],
  airbike: [0.28, 0.68, 1.2, -0.08],
  cablerow: [0.38, 1.06, 2.2, -0.04],
  cabletower: [1.22, 0.42, 2.3],
  handweights: [1.12, 0.33, 1.1],
  platetree: [0.32, 0.31, 1.4],
  medballs: [0.76, 0.21, 2],
  cyclebike: [0.25, 0.54, 1.1],
  pod: [0.87, 0.46, 1.35],
  swivel: [0.3, 0.75],
  trough: [0.25, 0.25, 1.2],
  locker: [0.4, 0.26, 2.05],
  cabinet: [0.4, 0.25, 2.05],
  hanger: [0.8, 0.25, 1.7],
  printer: [0.32, 0.32, 1.1],
  ficus: [0.3, 1.5],
  dracaena: [0.26, 1.2],
  fern: [0.22, 0.6],
  philo: [0.24, 0.7],
  snake: [0.2, 0.8],
  cactus: [0.32, 1.9],
  olive: [0.28, 1],
  gate: [0.09, 0.68, 1.02],
  kettlebell: [0.11, 0.25],
  gymball: [0.18, 0.36],
  stones: [0.36, 0.26, 0.85],
  redchair: [0.26, 0.8],
  wicker: [0.28, 0.78],
  roofsofa: [1.1, 0.44, 0.7],
  mosaictable: [0.36, 0.36, 0.75],
  deskone: [0.55, 0.35, 0.74],
  barstool: [0.2, 1],
  canechair: [0.23, 0.86],
  blackchair: [0.27, 0.8],
  tanchair: [0.25, 0.8],
  plychair: [0.27, 0.72],
  tuftsofa: [1.3, 0.55, 0.7],
  canetable: [1.15, 0.42, 0.74],
  longtable: [3, 0.55, 0.75],
  dinner: [0.8, 0.4, 0.75],
  blocktable: [0.6, 0.32, 0.36],
  whitetable: [0.55, 0.75],
  whitestool: [0.2, 0.45],
  teaktable: [0.95, 0.45, 0.74],
  roundred: [0.48, 0.75],
  orangechair: [0.26, 0.8],
  greenchair: [0.26, 0.8],
  sling: [0.32, 0.6],
  slingred: [0.32, 0.6],
  jar: [0.38, 1.1],
  clayplant: [0.3, 0.6],
};
/** Where one sits in them: height of the seat, and how far before the middle. */
const SEATS = {
  taskchair: 0.46,
  meetchair: 0.46,
  hallchair: 0.46,
  barnchair: 0.46,
  rustchair: 0.47,
  loopchair: 0.45,
  salmonchair: 0.45,
  bluechair: 0.45,
  stool: 0.77,
  pouf: 0.45,
  lady: 0.4,
  armchair: 0.4,
  woodchair: 0.4,
  tanlounge: 0.4,
  clubchair: 0.47,
  redchair: 0.45,
  wicker: 0.46,
  cyclebike: 0.95,
  barstool: 0.76,
  swivel: 0.45,
  canechair: 0.48,
  blackchair: 0.48,
  tanchair: 0.46,
  plychair: 0.4,
  whitestool: 0.45,
  orangechair: 0.45,
  greenchair: 0.45,
  sling: 0.26,
  slingred: 0.26,
};
const BENCHES = {
  sofa: [
    [-0.53, 0.42],
    [0.53, 0.42],
  ],
  greensofa: [
    [-0.43, 0.41],
    [0.43, 0.41],
  ],
  leathersofa: [
    [-0.5, 0.43],
    [0.5, 0.43],
  ],
  tuftsofa: [
    [-0.8, 0.42],
    [0, 0.42],
    [0.8, 0.42],
  ],
  roofsofa: [
    [-0.5, 0.44],
    [0.5, 0.44],
  ],
  pod: [
    [-0.37, 0.45],
    [0.37, 0.45],
  ],
  curvesofa: [
    [-0.7, 0.4],
    [0, 0.4],
    [0.7, 0.4],
  ],
};

export class Level {
  constructor(id) {
    const L = level(id);
    this.id = id;
    this.y = L.y;
    this.high = L.high;
    this.top = L.y + L.high;
    this.charts = [];
    this.solid = new Bag(this.charts);
    this.glass = new Bag();
    this.things = [];
    this.floors = [];
    this.walls = [];
    this.seats = [];
    this.signs = [];
    this.marks = {};
    this.solid.lamps = this.lamps = [];
  }

  /** The same bag of things at the height of another storey, for what a group holds of several. */
  storey(id) {
    const { y, high } = level(id);
    return Object.assign(Object.create(this), { id, y, high, top: y + high });
  }

  /** Sets a thing of the library down: h metres above the floor. o.scale: one number or three; o.free: she can walk through it; o.color tints it. */
  put(name, x, z, yaw = 0, o = {}) {
    const y = this.y + (o.h || 0),
      s = o.scale || 1,
      k = Array.isArray(s) ? s : [s, s, s];
    this.things.push({ name, x, y, z, yaw, scale: k, tint: o.tint || null });
    const T = TAKES[name];
    if (T && !o.free && (o.h || 0) < 1.6)
      T.length === 2 ? this.pillar(x, z, T[0] * k[0], y, y + T[1] * k[1]) : this.block(x - Math.sin(yaw) * (T[3] || 0) * k[2], z + Math.cos(yaw) * (T[3] || 0) * k[2], T[0] * k[0], T[1] * k[2], y, y + T[2] * k[1], yaw);
    const seat = SEATS[name],
      at = (dx, dz) => [x + dx * Math.cos(yaw) - dz * Math.sin(yaw), z + dx * Math.sin(yaw) + dz * Math.cos(yaw)];
    if (seat && !o.noseat) this.seats.push({ x, z, y: y + seat * k[1], yaw, name });
    for (const [dx, h] of BENCHES[name] || []) {
      const [a, b] = at(dx * k[0], 0);
      this.seats.push({ x: a, z: b, y: y + h, yaw, name });
    }
    return this;
  }
  /** Many of one kind round a point, all looking at it. */
  around(name, x, z, r, n, a0 = 0, o) {
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * PI * 2;
      this.put(name, x + Math.sin(a) * r, z - Math.cos(a) * r, a + PI, o);
    }
    return this;
  }

  /** A level floor for her feet. */
  tread(x0, z0, x1, z1, y = this.y, sound = 'stone', top = this.high) {
    this.floors.push({ kind: 'flat', x0, z0, x1, z1, y, sound, top });
    return this;
  }
  /** Steps from a to b, the middles of their two ends. o.steps: how many; o.id: the storey they belong to if it is not this one. */
  steps(a, b, w, y0, y1, sound = 'wood', o = {}) {
    this.floors.push({ kind: 'stair', a, b, w, y0, y1, sound, ...o });
    return this;
  }
  /** An opening in the floor of this level: its level floors do not carry anybody there. */
  hole(ring) {
    this.floors.push({ kind: 'hole', ring });
    return this;
  }
  fence(a, b, y0 = this.y, y1 = this.top, o = {}) {
    this.walls.push({ a, b, y0, y1, ...o });
    return this;
  }
  fences(ring, y0, y1, open = false) {
    ring.forEach((p, i) => {
      if (!open || i < ring.length - 1) this.fence(p, ring[(i + 1) % ring.length], y0, y1);
    });
    return this;
  }
  pillar(x, z, r, y0 = this.y, y1 = this.top) {
    return this.fences(circle(x, z, r * 1.08, 6), y0, y1);
  }
  block(x, z, w, d, y0, y1, yaw = 0) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    return this.fences(
      [
        [-w, -d],
        [w, -d],
        [w, d],
        [-w, d],
      ].map(([a, b]) => [x + a * c - b * s, z + a * s + b * c]),
      y0,
      y1
    );
  }

  /** A wall with two faces, its middle on the line from a to b, with openings [{ from, to, y0, y1 }] in metres along it. */
  wall(a, b, o = {}) {
    const { y0 = this.y, y1 = this.top, thick = 0.1, finish = 'paint', back = finish, holes = [], color, solid = true } = o,
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      ux = (b[0] - a[0]) / l,
      uz = (b[1] - a[1]) / l,
      t = thick / 2,
      at = (s, k) => [a[0] + ux * s - uz * k, a[1] + uz * s + ux * k],
      B = this.solid,
      H = holes.slice().sort((p, q) => p.from - q.from),
      part = (s0, s1, h0, h1) => {
        if (s1 - s0 < 0.01 || h1 - h0 < 0.01) return;
        B.wall(at(s0, t), at(s1, t), h0, h1, finish, { color });
        B.wall(at(s1, -t), at(s0, -t), h0, h1, back, { color: o.backcolor ?? color });
      };
    let s = 0;
    for (const h of H) {
      const lo = h.y0 ?? y0,
        hi = h.y1 ?? y0 + 2.2;
      part(s, h.from, y0, y1);
      part(h.from, h.to, y0, lo);
      part(h.from, h.to, hi, y1);
      for (const [q, k] of [
        [h.from, 1],
        [h.to, -1],
      ])
        k > 0
          ? B.wall(at(q, t), at(q, -t), lo, hi, h.trim || finish, { color: h.trimcolor ?? color, lit: false })
          : B.wall(at(q, -t), at(q, t), lo, hi, h.trim || finish, { color: h.trimcolor ?? color, lit: false });
      const p = [at(h.from, t), at(h.to, t), at(h.to, -t), at(h.from, -t)];
      B.quad(...p.map(q => [q[0], hi, q[1]]).reverse(), h.trim || finish, { color: h.trimcolor ?? color, lit: false });
      if (lo > y0 + 0.02) B.quad(...p.map(q => [q[0], lo, q[1]]), h.trim || finish, { color: h.trimcolor ?? color, lit: false });
      s = h.to;
    }
    part(s, l, y0, y1);
    B.wall(at(0, -t), at(0, t), y0, y1, finish, { color, lit: false });
    B.wall(at(l, t), at(l, -t), y0, y1, finish, { color, lit: false });
    if (solid) {
      let q = 0;
      for (const h of H)
        if ((h.y0 ?? y0) < y0 + 0.3) {
          if (h.from > q + 0.02) this.fence(at(q, 0), at(h.from, 0), y0, y1);
          q = h.to;
        }
      if (l > q + 0.02) this.fence(at(q, 0), at(l, 0), y0, y1);
    }
    return this;
  }
  /** Panes in frames along a line, with a door left open. frame: colour of the bars; bars: metres between them. */
  screen(a, b, o = {}) {
    const { y0 = this.y, y1 = this.top, bars = 1.15, color = '#4a4238', finish = 'black', holes = [], solid = true, thin = 0.035 } = o,
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      ux = (b[0] - a[0]) / l,
      uz = (b[1] - a[1]) / l,
      at = s => [a[0] + ux * s, a[1] + uz * s],
      yaw = Math.atan2(uz, ux),
      B = this.solid,
      G = this.glass,
      bar = (s0, s1, h0, h1, t = thin) => {
        const m = at((s0 + s1) / 2);
        B.at(m[0], 0, m[1], yaw, q => q.box(-(s1 - s0) / 2, h0, -t, (s1 - s0) / 2, h1, t, finish, { color, lit: false }));
      };
    const edges = [0, ...holes.flatMap(h => [h.from, h.to]), l];
    for (let i = 0; i < edges.length; i += 2) {
      const p = edges[i],
        q = edges[i + 1];
      if (q - p < 0.05) continue;
      const n = Math.max(1, Math.round((q - p) / bars));
      for (let k = 0; k <= n; k++) bar(p + ((q - p) * k) / n - 0.018, p + ((q - p) * k) / n + 0.018, y0, y1);
      bar(p, q, y0, y0 + 0.06);
      bar(p, q, y1 - 0.05, y1);
      const A = at(p),
        C = at(q);
      G.quad([A[0], y0 + 0.06, A[1]], [C[0], y0 + 0.06, C[1]], [C[0], y1 - 0.05, C[1]], [A[0], y1 - 0.05, A[1]], 'gloss', { color: o.glass || '#ffffff' });
      if (solid) this.fence(A, C, y0, y1);
    }
    for (const h of holes) {
      const hi = h.y1 ?? y0 + 2.3;
      if (hi < y1 - 0.1) {
        bar(h.from, h.to, hi, hi + 0.05);
        const A = at(h.from),
          C = at(h.to);
        G.quad([A[0], hi + 0.05, A[1]], [C[0], hi + 0.05, C[1]], [C[0], y1 - 0.05, C[1]], [A[0], y1 - 0.05, A[1]], 'gloss', { color: '#ffffff' });
        bar(h.from, h.to, y1 - 0.05, y1);
      }
      if (h.leaf) this.leaf(at(h.leaf > 0 ? h.from : h.to), yaw + (h.leaf > 0 ? 1 : -1) * (h.swing ?? 1.45) + (h.leaf > 0 ? 0 : PI), h.to - h.from - 0.04, y0, hi, color);
    }
    return this;
  }
  /** A glass door that stands open: hinge, the way it points (0 is +x). */
  leaf(hinge, turn, w, y0, y1, color = '#4a4238') {
    const to = [hinge[0] + Math.cos(turn) * w, hinge[1] + Math.sin(turn) * w];
    this.glass.quad([hinge[0], y0 + 0.02, hinge[1]], [to[0], y0 + 0.02, to[1]], [to[0], y1, to[1]], [hinge[0], y1, hinge[1]], 'gloss', { color: '#ffffff' });
    this.solid.at(hinge[0], 0, hinge[1], turn, q => {
      for (const [p, r] of [
        [0, 0.04],
        [w - 0.04, w],
      ])
        q.box(p, y0 + 0.02, -0.018, r, y1, 0.018, 'black', { color, lit: false });
      q.box(0, y0 + 0.02, -0.018, w, y0 + 0.1, 0.018, 'black', { color, lit: false });
      q.box(0, y1 - 0.05, -0.018, w, y1, 0.018, 'black', { color, lit: false });
      q.box(w - 0.1, y0 + 0.9, -0.05, w - 0.07, y0 + 1.3, 0.05, 'steel', { lit: false });
    });
    return this.fence(hinge, to, y0, y1);
  }

  /** A walled room of the plan: { x0, z0, x1, z1, door: [side, 0..1], glass: 'ns..' }. hinge: at which end of the opening the door hangs, 1 the first, -1 the last, if not the nearer wall. */
  room(r, o = {}) {
    const { x0, z0, x1, z1 } = r,
      D = o.wide || 0.95,
      S = {
        n: [
          [x0, z0],
          [x1, z0],
        ],
        e: [
          [x1, z0],
          [x1, z1],
        ],
        s: [
          [x1, z1],
          [x0, z1],
        ],
        w: [
          [x0, z1],
          [x0, z0],
        ],
      };
    for (const [side, [a, b]] of Object.entries(S)) {
      if (o.skip?.includes(side)) continue;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        k = r.door?.[0] === side ? r.door[1] : null,
        c = k === null ? 0 : Math.max(D / 2 + 0.08, Math.min(l - D / 2 - 0.08, (side === 's' || side === 'w' ? 1 - k : k) * l)),
        holes = k === null ? [] : [{ from: c - D / 2, to: c + D / 2, leaf: r.hinge || (k > 0.5 === (side === 'n' || side === 'e') ? -1 : 1), trim: 'wood', trimcolor: OAK }];
      if (r.glass?.includes(side)) this.screen(a, b, { holes: holes.map(h => ({ ...h, swing: -1.45 })), color: o.frame });
      else this.wall(a, b, { holes, finish: o.finish || 'paint', back: o.back || o.finish || 'paint', color: o.color, backcolor: o.backcolor });
    }
    return this;
  }
  /** Something solid from floor to ceiling. */
  core(b, finish = 'paint', o = {}) {
    this.solid.box(b.x0, this.y, b.z0, b.x1, this.top, b.z1, finish, { skip: 'yY', ...o });
    return this.fences(oblong(b.x0, b.z0, b.x1, b.z1), this.y, this.top);
  }

  /** The outer skin from a to b, seen from inside: sheets of glass between slim posts, here and there one that is closed. o.shut(i): is sheet i closed? */
  facade(a, b, o = {}) {
    const { y0 = this.y, y1 = this.top, module = 1.72, sill = 0.1, head = y1 - 0.28, shut = i => hash(i, this.id + 40) > 0.74, color = '#5d625f' } = o,
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / module)),
      w = l / n,
      ux = (b[0] - a[0]) / l,
      uz = (b[1] - a[1]) / l,
      at = s => [a[0] + ux * s, a[1] + uz * s],
      B = this.solid,
      G = this.glass,
      yaw = Math.atan2(uz, ux);
    B.wall(a, b, y0, y0 + sill, 'white');
    B.wall(a, b, head, y1, 'white');
    for (let i = 0; i < n; i++) {
      const p = at(i * w),
        q = at((i + 1) * w);
      if (shut(i)) {
        B.wall(p, q, y0 + sill, head, 'white', { color: '#dfe6dd' });
        continue;
      }
      G.quad([p[0], y0 + sill, p[1]], [q[0], y0 + sill, q[1]], [q[0], head, q[1]], [p[0], head, p[1]], 'gloss', { color: '#eaf6f0' });
    }
    for (let i = 0; i <= n; i++) {
      const p = at(i * w);
      B.at(p[0], 0, p[1], yaw, q => q.box(-0.03, y0 + sill, -0.02, 0.03, head, 0.1, 'dark', { color, lit: false }));
    }
    const m = at(l / 2);
    B.at(m[0], 0, m[1], yaw, q => {
      q.box(-l / 2, y0 + sill - 0.02, -0.02, l / 2, y0 + sill + 0.04, 0.12, 'dark', { color, lit: false });
      q.box(-l / 2, head - 0.04, -0.02, l / 2, head + 0.02, 0.12, 'dark', { color, lit: false });
    });
    return this.fence(at(0), at(l), y0, y1);
  }

  /** A group of desks as the plan has it. sit: chairs; what stands on the desks follows from its number. */
  desks(d) {
    for (let i = 0; i < d.rows; i++) {
      const k = (i - (d.rows - 1) / 2) * DESK.wide,
        x = d.x + (d.turn ? k : 0),
        z = d.z + (d.turn ? 0 : k),
        yaw = d.turn ? 0 : PI / 2,
        side = d.one ? [d.one] : [-1, 1];
      if (d.one) this.put('deskone', x, z, d.one > 0 ? -PI / 2 : PI / 2);
      else this.put('desk', x, z, yaw);
      if (i % 2 === 0) {
        this.put('linelamp', x, z, yaw, { h: 0.738 });
        this.lamps.push({ kind: 'area', x, y: this.y + 1.43, z, w: d.turn ? 1.2 : 0.06, d: d.turn ? 0.06 : 1.2, power: 0.5, color: [1, 0.93, 0.82] });
        this.lamps.push({ kind: 'up', x, y: this.y + 1.5, z, w: d.turn ? 1.2 : 0.06, d: d.turn ? 0.06 : 1.2, power: 0.9, reach: 5, color: [1, 0.95, 0.87] });
      }
      for (const s of side) {
        const seed = Math.round(d.x * 31 + d.z * 17) + i * 5 + s,
          off = d.one ? 0.62 : 0.98,
          wob = (hash(seed, 1) - 0.5) * 0.5,
          away = off + hash(seed, 2) * 0.12,
          cx = d.turn ? x + (hash(seed, 3) - 0.5) * 0.16 : x + s * away,
          cz = d.turn ? z + s * away : z + (hash(seed, 3) - 0.5) * 0.16,
          look = d.turn ? (s > 0 ? 0 : PI) : s > 0 ? -PI / 2 : PI / 2;
        this.put('taskchair', cx, cz, look + wob);
        const reach = d.one ? 0.05 : 0.36,
          tx = d.turn ? x : x + s * reach,
          tz = d.turn ? z + s * reach : z,
          what = hash(seed, 6);
        if (what < 0.34) this.put('laptop', tx, tz, look, { h: 0.738 });
        else if (what < 0.56) this.put('monitor', tx, tz, look, { h: 0.738 });
        if (hash(seed, 8) < 0.22) this.put('mug', tx + Math.cos(look) * 0.36, tz + Math.sin(look) * 0.36, 0, { h: 0.738 });
      }
    }
    if (d.hedge) {
      const k = d.hedge * ((d.rows * DESK.wide) / 2 + 0.18);
      this.put('pothos', d.x + (d.turn ? k : 0), d.z + (d.turn ? 0 : k), d.turn ? PI / 2 : 0);
    }
    if (!d.one) this.block(d.x, d.z, d.turn ? (d.rows * DESK.wide) / 2 : DESK.deep, d.turn ? DESK.deep : (d.rows * DESK.wide) / 2, this.y, this.y + 0.74);
    return this;
  }
  /** Table and chairs of a meeting room, a screen on its wall. */
  meeting(r) {
    const x = (r.x0 + r.x1) / 2,
      z = (r.z0 + r.z1) / 2,
      w = r.x1 - r.x0,
      d = r.z1 - r.z0,
      chair = { long: 'meetchair', round: 'meetchair', duo: 'meetchair' }[r.table];
    if (r.table === 'long') {
      const n = Math.floor((r.seats - 2) / 2),
        long = n * 0.72 + 0.3,
        yaw = r.turn ? PI / 2 : 0,
        P = (a, b) => (r.turn ? [x - b, z + a] : [x + a, z + b]);
      this.put('meettable', x, z, yaw, { scale: [long / 3, 1, 1] });
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) this.put(chair, ...P((i - (n - 1) / 2) * 0.72, s * 0.86), yaw + (s > 0 ? 0 : PI));
      for (const s of [-1, 1]) this.put(chair, ...P(s * (long / 2 + 0.36), 0), yaw - (s * PI) / 2);
    }
    if (r.table === 'round') {
      const s = r.seats > 5 ? 1.35 : 1;
      this.put('meetround', x, z, 0, { scale: [s, 1, s] });
      this.around(chair, x, z, 0.8 * (s > 1 ? 1.2 : 1), r.seats, 0.5);
    }
    if (r.table === 'duo') {
      this.put('deskone', x + w / 2 - 0.42, z, -PI / 2, { scale: [0.9, 1, 0.8] });
      this.put(chair, x - 0.12, z, PI / 2);
    }
    if (r.table === 'sofa') {
      this.put('meettable', x, z, PI / 2, { scale: [0.4, 1, 0.9] });
      this.put('greensofa', x, r.z0 + 0.5, PI, { scale: [0.9, 1, 0.8] });
      this.put('greensofa', x, r.z1 - 0.5, 0, { scale: [0.9, 1, 0.8] });
    }
    if (r.table !== 'duo' && r.table !== 'sofa') {
      const west = !r.glass?.includes('w') && r.door[0] !== 'w',
        sx = west ? r.x0 + 0.07 : r.x1 - 0.07;
      this.solid.box(sx - 0.03, this.y + 1.05, z - 0.62, sx + 0.03, this.y + 1.78, z + 0.62, 'black', { lit: false });
      this.solid.quad(
        ...(west
          ? [
              [sx + 0.032, this.y + 1.08, z + 0.6],
              [sx + 0.032, this.y + 1.08, z - 0.6],
              [sx + 0.032, this.y + 1.75, z - 0.6],
              [sx + 0.032, this.y + 1.75, z + 0.6],
            ]
          : [
              [sx - 0.032, this.y + 1.08, z - 0.6],
              [sx - 0.032, this.y + 1.08, z + 0.6],
              [sx - 0.032, this.y + 1.75, z + 0.6],
              [sx - 0.032, this.y + 1.75, z - 0.6],
            ]),
        'glow',
        { color: '#2c3d4a', lit: false }
      );
    }
    this.downlight(x, z, 1.6, 0.24);
    return this;
  }
  /** A round lamp under the ceiling. */
  downlight(x, z, power = 1, r = 0.2, y = this.top - 0.02) {
    this.solid.disc(x, y, z, r, 0.04, 'white', { sides: 24 });
    this.solid.at(x, y - 0.05, z, 0, q =>
      q.quad([-r * 0.66, 0, -r * 0.66], [r * 0.66, 0, -r * 0.66], [r * 0.66, 0, r * 0.66], [-r * 0.66, 0, r * 0.66], 'glow', { color: '#fff1da', lit: false })
    );
    this.lamps.push({ kind: 'area', x, y: y - 0.05, z, w: r * 1.4, d: r * 1.4, power, color: [1, 0.9, 0.76] });
    return this;
  }
  /** A narrow lamp that throws a pool of light on the floor below it. */
  pool(x, z, power = 3.4, color = [1, 0.92, 0.8]) {
    this.put('spot', x, z, 0, { h: this.high - 0.02 });
    this.lamps.push({ kind: 'beam', x, y: this.top - 0.24, z, r: 0.03, power, color });
    return this;
  }
  /** Lamps on a rail under the ceiling. */
  rail(a, b, step = 1.9, power = 0.7) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.floor(l / step)),
      y = this.top - 0.03,
      yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
    this.solid.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, yaw, q => q.box(-l / 2, y, -0.018, l / 2, y + 0.03, 0.018, 'white', { lit: false }));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        x = a[0] + (b[0] - a[0]) * t,
        z = a[1] + (b[1] - a[1]) * t;
      this.put('spot', x, z, 0, { h: y - this.y });
      this.lamps.push({ kind: 'spot', x, y: y - 0.21, z, r: 0.03, power, color: [1, 0.84, 0.64] });
    }
    return this;
  }
  /** Something written or drawn, w by h metres, its middle at x, y, z, read by whoever looks along yaw. svg: what fills a box 100 high; o.glow: it shines by itself. */
  sign(svg, x, y, z, yaw, w, h, o = {}) {
    const n = this.solid.count,
      c = Math.cos(yaw),
      s = Math.sin(yaw),
      P = (a, b) => [x + a * c, y + b, z + a * s];
    this.solid.quad(P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2), o.glow ? 'neon' : 'signs', {
      lit: false,
      color: o.color || '#ffffff',
      uv: [
        [0, 1],
        [1, 1],
        [1, 0],
        [0, 0],
      ],
    });
    this.signs.push({ svg, wide: (w / h) * 100, first: n, fine: o.fine || 260, h });
    return this;
  }
  /** A booth of the plan. */
  booth(b) {
    const x = (b.x0 + b.x1) / 2,
      z = (b.z0 + b.z1) / 2,
      yaw = SIDE[b.door],
      turn = b.door === 'e' || b.door === 'w',
      w = turn ? b.z1 - b.z0 : b.x1 - b.x0,
      d = turn ? b.x1 - b.x0 : b.z1 - b.z0;
    if (b.curtain) {
      this.put('niche', x, z, yaw, { scale: [w / 1.96, 1, d / 1.3] });
      this.lamps.push({ kind: 'area', x, y: this.y + 2.2, z, w: 0.4, d: 0.15, power: 0.5, color: [1, 0.84, 0.62] });
    } else {
      this.put('booth', x, z, yaw, { scale: [w / 1.1, 1, d / 1.06] });
      this.put('stool', x, z, yaw + PI, { scale: [0.8, 0.85, 0.8], free: true, noseat: true });
      this.lamps.push({ kind: 'area', x, y: this.y + 2.08, z, w: 0.25, d: 0.25, power: 0.3, color: [1, 0.86, 0.66] });
      const p = (a, c) => [x + a * Math.cos(yaw) - c * Math.sin(yaw), z + a * Math.sin(yaw) + c * Math.cos(yaw)],
        A = p(-w / 2 + 0.05, -d / 2 + 0.01),
        C = p(w / 2 - 0.05, -d / 2 + 0.01);
      this.glass.quad([A[0], this.y + 0.06, A[1]], [C[0], this.y + 0.06, C[1]], [C[0], this.y + 2.13, C[1]], [A[0], this.y + 2.13, A[1]], 'gloss', { color: '#c9d6d4' });
    }
    return this.fences(oblong(b.x0, b.z0, b.x1, b.z1), this.y, this.y + 2.3);
  }
  /** Lockers, cabinets, coats, printers: as many as fit into the box of the plan. */
  row(b) {
    const w = b.x1 - b.x0,
      d = b.z1 - b.z0,
      turn = d > w,
      long = turn ? d : w,
      deep = turn ? w : d,
      name = { lockers: 'locker', storage: 'cabinet', hangers: 'hanger', print: 'printer' }[b.kind],
      one = { locker: 0.8, cabinet: 0.8, hanger: 1.6, printer: 0.9 }[name],
      n = Math.max(1, Math.round(long / one)),
      two = deep > 0.8 && name !== 'printer',
      s = long / n / one;
    for (let i = 0; i < n; i++)
      for (const k of two ? [-1, 1] : [1]) {
        const a = (turn ? b.z0 : b.x0) + ((i + 0.5) * long) / n,
          c = (turn ? b.x0 + b.x1 : b.z0 + b.z1) / 2 + (two ? k * 0.25 : 0);
        this.put(name, turn ? c : a, turn ? a : c, (turn ? PI / 2 : 0) + (k < 0 ? 0 : PI), { scale: [s, 1, Math.min(1.1, deep / (two ? 1.0 : 0.5))] });
      }
    if (name === 'locker' || name === 'cabinet') {
      const oak = { color: '#c39a6b', lit: false },
        [m, e] = [(turn ? b.x0 + b.x1 : b.z0 + b.z1) / 2, (two ? 0.52 : 0.26) * Math.min(1.1, deep / (two ? 1.0 : 0.5))];
      for (const [p, q] of [
        [turn ? b.z0 : b.x0, -0.03],
        [turn ? b.z1 : b.x1, 0.03],
      ])
        turn
          ? this.solid.box(m - e, this.y, Math.min(p, p + q), m + e, this.y + 2.1, Math.max(p, p + q), 'wood', oak)
          : this.solid.box(Math.min(p, p + q), this.y, m - e, Math.max(p, p + q), this.y + 2.1, m + e, 'wood', oak);
      turn ? this.solid.box(m - e, this.y + 2.05, b.z0, m + e, this.y + 2.1, b.z1, 'wood', oak) : this.solid.box(b.x0, this.y + 2.05, m - e, b.x1, this.y + 2.1, m + e, 'wood', oak);
    }
    return this;
  }
}
