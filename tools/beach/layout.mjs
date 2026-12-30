/**
 * Sets out the nine sand beaches of Barcelona: node tools/beach/layout.mjs [overpass.json]
 * Reads the shore and the sand from the cells of the map and writes public/data/beach.json, which src/beach/ loads.
 * overpass.json: the answer of OpenStreetMap to the question in tools/beach/overpass.txt. Without it the places kept in the last beach.json are used again.
 * From the map: lifeguards' towers, showers, volleyball courts. Everything else stands where the photographs show such things, not on a measured spot.
 */
import fs from 'node:fs';
import path from 'node:path';
import { project } from '../../src/city.js';
import { meta as estel } from '../../src/models/estel_ferit.js';
import { cellOf } from '../../src/pack.js';
import { sandOf, off } from '../../src/road/sand.js';
import { Grid } from '../../src/grid.js';
import { DIR, read } from '../port/marina-store.mjs';
import { ROOT } from '../serve.mjs';

const OUT = path.join(ROOT, 'public/data/beach.json');
/** Name on the sign, its first two lines, a point on the beach, how crowded (groups for 100 m of shore), beach bars, courts, and whether a rope runs along the promenade. */
const BEACHES = [
  ['Sant Sebastià', ['Platja de', 'Sant Sebastià'], 41.3715, 2.1896, 42, 2, 0, 0],
  ['Sant Miquel', ['Platja de', 'Sant Miquel'], 41.3755, 2.1912, 50, 2, 1, 0],
  ['Barceloneta', ['Platja de la', 'Barceloneta'], 41.3793, 2.1935, 54, 2, 1, 0],
  ['Somorrostro', ['Platja del', 'Somorrostro'], 41.3835, 2.1968, 48, 2, 1, 0],
  ['Nova Icària', ['Platja de la', 'Nova Icària'], 41.3902, 2.2028, 44, 2, 3, 1],
  ['Bogatell', ['Platja del', 'Bogatell'], 41.394, 2.208, 42, 3, 3, 1],
  ['Mar Bella', ['Platja de la', 'Mar Bella'], 41.3981, 2.2125, 34, 2, 2, 0],
  ['Nova Mar Bella', ['Platja de la', 'Nova Mar Bella'], 41.4017, 2.2155, 34, 1, 1, 0],
  ['Llevant', ['Platja de', 'Llevant'], 41.4043, 2.2185, 28, 1, 2, 0],
];
const hash = (a, b) => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const STEP = 6,
  round = (v) => Math.round(v * 10) / 10,
  compass = (x, z) => Math.atan2(x, -z);

/** All sand and the water's edges of the map. */
function map() {
  const G = new Grid(16),
    shore = [];
  for (const f of fs.readdirSync(DIR).filter((f) => /^-?\d+_-?\d+\.json$/.test(f))) {
    const [cx, cz] = f.slice(0, -5).split('_').map(Number),
      q = read(path.join(DIR, f)),
      { v, I } = sandOf({ head: q.head, get: (k) => q.S[k] }),
      s = q.S.shore ?? [];
    for (let i = 0; i < I.length; i += 3) {
      const t = [0, 1, 2].flatMap((k) => [v[I[i + k] * 2], v[I[i + k] * 2 + 1]]);
      G.add(t, Math.min(t[0], t[2], t[4]), Math.min(t[1], t[3], t[5]), Math.max(t[0], t[2], t[4]), Math.max(t[1], t[3], t[5]));
    }
    for (let i = 0; i < s.length; i += 4)
      if (cellOf((s[i] + s[i + 2]) / 2) === cx && cellOf((s[i + 1] + s[i + 3]) / 2) === cz) shore.push([...s.subarray(i, i + 4)]);
  }
  const side = (x, z, a, b, c, d) => (c - a) * (z - b) - (d - b) * (x - a);
  const sand = (x, z) =>
    [...G.near(x, z, 0.1)].some((q) => {
      const a = side(x, z, q[0], q[1], q[2], q[3]),
        b = side(x, z, q[2], q[3], q[4], q[5]),
        c = side(x, z, q[4], q[5], q[0], q[1]);
      return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0);
    });
  return { sand, shore };
}
/** Joins the pieces of the water's edge into lines of points. */
function lines(shore) {
  const key = (x, z) => `${Math.round(x * 5)},${Math.round(z * 5)}`,
    at = new Map(),
    used = new Set(),
    out = [];
  shore.forEach((s, i) => {
    for (const k of [key(s[0], s[1]), key(s[2], s[3])]) at.set(k, [...(at.get(k) ?? []), i]);
  });
  const grow = (from, line, front) => {
    for (let k = from; ;) {
      const i = at.get(k)?.find((i) => !used.has(i));
      if (i === undefined) return;
      used.add(i);
      const s = shore[i],
        next = key(s[0], s[1]) === k ? [s[2], s[3]] : [s[0], s[1]];
      front ? line.unshift(next) : line.push(next);
      k = key(...next);
    }
  };
  shore.forEach((s, i) => {
    if (used.has(i)) return;
    used.add(i);
    const line = [
      [s[0], s[1]],
      [s[2], s[3]],
    ];
    grow(key(s[2], s[3]), line, false);
    grow(key(s[0], s[1]), line, true);
    out.push(line);
  });
  return out;
}
/** Stations along a line: { x, z, nx, nz (towards the land), w (metres of sand) }. */
function stations(line, sand) {
  const P = [];
  let left = STEP / 2;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1],
      [bx, bz] = line[i],
      L = Math.hypot(bx - ax, bz - az);
    for (; left <= L; left += STEP) P.push([ax + ((bx - ax) * left) / L, az + ((bz - az) * left) / L]);
    left -= L;
  }
  return P.map(([x, z], i) => {
    const a = P[Math.max(0, i - 3)],
      b = P[Math.min(P.length - 1, i + 3)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let nx = -(b[1] - a[1]) / l,
      nz = (b[0] - a[0]) / l;
    if (!sand(x + nx * 5, z + nz * 5)) [nx, nz] = [-nx, -nz];
    let w = 0;
    for (let d = 1, gap = 0; d < 150 && gap < 4; d++) sand(x + nx * d, z + nz * d) ? ((w = d), (gap = 0)) : gap++;
    return { x, z, nx, nz, w };
  });
}

/**
 * The shortest walk over open ground from a to b, both [x, z]: squares of half a metre, then pulled straight.
 * open(x, z) says whether a person fits there. Returns the corners after a, the last of them b, or null if there is no way.
 */
function walk(a, b, open) {
  const C = 0.5,
    wide = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / C) + 24,
    key = (i, j) => i * 4096 + j,
    place = (i, j) => [a[0] + i * C, a[1] + j * C],
    left = (i, j) => Math.hypot(a[0] + i * C - b[0], a[1] + j * C - b[1]),
    known = new Map(),
    clear = (i, j) => {
      const k = key(i, j);
      if (!known.has(k)) known.set(k, open(...place(i, j)));
      return known.get(k);
    };
  const from = new Map([[key(0, 0), null]]),
    cost = new Map([[key(0, 0), 0]]),
    rim = [[left(0, 0), 0, 0]];
  let end = null;
  while (rim.length && !end) {
    let least = 0;
    for (let k = 1; k < rim.length; k++) if (rim[k][0] < rim[least][0]) least = k;
    const [, i, j] = rim[least];
    rim[least] = rim[rim.length - 1];
    rim.pop();
    if (left(i, j) < C) {
      end = [i, j];
      break;
    }
    for (let u = -1; u <= 1; u++)
      for (let v = -1; v <= 1; v++) {
        const p = i + u,
          q = j + v,
          c = cost.get(key(i, j)) + Math.hypot(u, v) * C;
        if ((!u && !v) || Math.abs(p) > wide || Math.abs(q) > wide || c >= (cost.get(key(p, q)) ?? Infinity) || !clear(p, q)) continue;
        cost.set(key(p, q), c);
        from.set(key(p, q), [i, j]);
        rim.push([c + left(p, q), p, q]);
      }
  }
  if (!end) return null;
  const trail = [b];
  for (let q = end; q; q = from.get(key(...q))) trail.unshift(place(...q));
  const straight = (p, q) => {
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.2);
    for (let k = 1; k < n; k++) if (!open(p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n)) return false;
    return true;
  };
  const corners = [];
  for (let at = 0; at < trail.length - 1;) {
    let next = trail.length - 1;
    while (next > at + 1 && !straight(trail[at], trail[next])) next--;
    corners.push(trail[next]);
    at = next;
  }
  return corners;
}

const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT)) : {},
  answer = process.argv[2] && JSON.parse(fs.readFileSync(process.argv[2])).elements,
  middle = (e) =>
    project(e.lat ?? e.center?.lat ?? (e.bounds.minlat + e.bounds.maxlat) / 2, e.lon ?? e.center?.lon ?? (e.bounds.minlon + e.bounds.maxlon) / 2),
  known = answer
    ? {
        towers: answer
          .filter((e) => e.tags?.emergency === 'lifeguard')
          .map(middle)
          .map((q) => q.map(round)),
        showers: answer
          .filter((e) => e.tags?.amenity === 'shower')
          .map(middle)
          .map((q) => q.map(round)),
        courts: answer
          .filter((e) => /beachvolleyball/.test(e.tags?.sport ?? ''))
          .map(middle)
          .map((q) => q.map(round)),
      }
    : old.known;
if (!known) throw new Error('No places yet: ask OpenStreetMap the question in tools/beach/overpass.txt and give this tool the answer.');

const { sand, shore } = map(),
  edge = new Grid(16);
for (const s of shore) edge.add(s, s[0], s[1], s[2], s[3]);
const toWater = (x, z) => Math.min(200, ...[...edge.near(x, z, 90)].map((s) => off(x, z, s))),
  cells = {},
  busy = new Grid(8),
  beaches = [],
  count = {};
const free = (x, z, r) => [...busy.near(x, z, r + 0.1)].every((q) => Math.hypot(q[0] - x, q[1] - z) >= q[2] + r),
  hold = (x, z, r) => busy.add([x, z, r], x - r, z - r, x + r, z + r);
const put = (kind, x, z, yaw, more = []) => {
  const key = `${cellOf(x)}_${cellOf(z)}`;
  ((cells[key] ??= {})[kind] ??= []).push(round(x), round(z), Math.round(((yaw % (2 * Math.PI)) * 180) / Math.PI), ...more);
  count[kind] = (count[kind] ?? 0) + 1;
};

hold(...project(...estel.at), 4.5);
const rounds = [];
const all = lines(shore)
  .map((line) => stations(line, sand))
  .filter((S) => S.length > 10);
for (const [index, [name, sign, lat, lon, crowd, bars, courts, rope]] of BEACHES.entries()) {
  const nearest = (x, z) =>
    BEACHES.map((b) => Math.hypot(project(b[2], b[3])[0] - x, project(b[2], b[3])[1] - z)).reduce((a, d, i, L) => (d < L[a] ? i : a), 0);
  const S = all.map((L) => L.filter((q) => q.w > 14 && nearest(q.x, q.z) === index)).sort((a, b) => b.length - a.length)[0];
  if (!S || S.length < 8) {
    console.warn(`${name}: no shore of its own near ${lat}, ${lon}`);
    continue;
  }
  const n = S.length,
    rnd = (i, k) => hash(Math.round(i + index * 1000), Math.round(k * 10)),
    at = (i, d, along = 0) => {
      const q = S[Math.max(0, Math.min(n - 1, Math.round(i)))];
      return [q.x + q.nx * d - q.nz * along, q.z + q.nz * d + q.nx * along];
    },
    sea = (i) => {
      const q = S[Math.max(0, Math.min(n - 1, Math.round(i)))];
      return compass(-q.nx, -q.nz);
    };
  const mine = (L) => L.filter(([x, z]) => S.some((q) => Math.hypot(q.x - x, q.z - z) < q.w + 14 && Math.hypot(q.x - x, q.z - z) > 4)),
    by = (x, z) => S.reduce((b, q, i) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(S[b].x - x, S[b].z - z) ? i : b), 0);
  for (const [x, z] of mine(known.towers)) {
    if (!sand(x, z) || toWater(x, z) <= 12) continue;
    const i = by(x, z),
      { nx, nz } = S[i];
    const [ex, ez] = project(...estel.at);
    const shift = Math.hypot(x - ex, z - ez) < 7.5 ? 10 : 0;
    const u = x - shift * nx,
      v = z - shift * nz;
    if (!free(u, v, 3) || !sand(u, v)) continue;
    put('platja_torre', u, v, sea(i));
    hold(u, v, 4.4);
    hold(...at(i, toWater(u, v) - 6), 2.5);
  }
  for (const [x, z] of mine(known.showers))
    if (free(x, z, 1.5)) {
      put('platja_dutxa', x, z, sea(by(x, z)) + 0.02);
      hold(x, z, 2.3);
    }

  const ways = Math.max(2, Math.round((n * STEP) / 135));
  for (let k = 0; k < ways; k++) {
    const i = Math.round(((k + 0.5) * n) / ways + (rnd(k, 1) - 0.5) * 5),
      q = S[Math.min(n - 1, i)],
      yaw = sea(i),
      stop = Math.max(13, q.w * 0.3);
    put('platja_retol', ...at(i, q.w + 1.4, 3), yaw + Math.PI, [index, k + 1]);
    hold(...at(i, q.w + 1.4, 3), 1);
    for (let d = q.w - 0.6; d > stop; d -= 2) {
      const p = at(i, d);
      if (sand(...p)) put('platja_passera', ...p, yaw);
      hold(...p, 1.25);
    }
    for (const [d, a] of [
      [q.w * 0.72, 2.4],
      [q.w * 0.42, -2.4],
    ]) {
      const p = at(i, d, a);
      if (free(...p, 0.8) && sand(...p)) {
        put('platja_papereres', ...p, yaw + 1.57 * Math.sign(a));
        hold(...p, 1.3);
      }
    }
  }
  for (let i = 5; i < n - 4; i += 9) {
    const p = at(i, S[i].w * (0.45 + 0.25 * rnd(i, 3)));
    if (free(...p, 0.9) && sand(...p)) {
      put('platja_papereres', ...p, sea(i) + (rnd(i, 4) - 0.5) * 0.5);
      hold(...p, 1.3);
    }
  }

  for (let k = 0; k < bars; k++) {
    let best = null;
    for (let i = 3; i < n - 3; i++) {
      const w = S[i].w,
        p = at(i, w - 6.5),
        clear = [-7, -3.5, 0, 3.5, 7].every((a) => free(...at(i, w - 6.5, a), 3.6) && sand(...at(i, w - 9, a))),
        miss = Math.abs(i - ((k + 0.5) * n) / bars);
      if (clear && w > 26 && (!best || miss < best.miss)) best = { i, w, p, miss };
    }
    if (!best) continue;
    const { i, w, p } = best;
    put('platja_guingueta', ...p, sea(i) + Math.PI);
    for (const a of [-7, -3.5, 0, 3.5, 7]) hold(...at(i, w - 6.5, a), 4.3);
    const rows = Math.min(3, Math.floor((w - 24) / 5));
    for (let r = 0; r < rows; r++)
      for (let c = -3; c <= 3; c++) {
        const [x, z] = at(i, 13.5 + r * 5, c * 3.5);
        if (!sand(x, z) || !free(x, z, 1.5)) continue;
        const yaw = sea(i),
          s = Math.sin(yaw),
          q = Math.cos(yaw);
        put('platja_parasol', x, z, yaw);
        for (const e of [-1, 1])
          put(
            'platja_gandula',
            x + q * e * 0.92 + (rnd(r * 9 + c, e + 5) - 0.5) * 0.2,
            z + s * e * 0.92 + (rnd(r * 9 + c, e + 7) - 0.5) * 0.2,
            yaw + (rnd(r * 9 + c, e + 9) - 0.5) * 0.12,
            [index * 4 + k]
          );
        hold(x, z, 1.75);
      }
  }
  const spots = mine(known.courts).map(([x, z]) => [x, z, by(x, z)]);
  for (let i = 8; i < n - 6 && spots.length < courts; i += 3) spots.push([...at(i, S[i].w * 0.62), i]);
  let laid = 0;
  for (const [x, z, i] of spots) {
    const q = S[i];
    if (
      laid >= Math.max(courts, 1) ||
      q.w < 40 ||
      [
        [0, 0],
        [0, 5],
        [0, -5],
        [4, 8],
        [-4, 8],
        [4, -8],
        [-4, -8],
      ].some(([a, b]) => {
        const u = x - q.nz * a + q.nx * b,
          v = z + q.nx * a + q.nz * b;
        return !free(u, v, 2.6) || !sand(u, v) || toWater(u, v) < 14;
      })
    )
      continue;
    put('platja_volei', x, z, sea(i));
    for (const b of [-6, 0, 6]) hold(x + q.nx * b, z + q.nz * b, 6.6);
    laid++;
  }
  if (rope)
    for (let i = 0; i < n; i++)
      for (const a of [-1.5, 1.5]) {
        const p = at(i, S[i].w - 0.7, a);
        if (S[i].w > 20 && free(...p, 1.9)) put('platja_corda', ...p, compass(-S[i].nz, S[i].nx) - Math.PI / 2);
      }

  const camps = [],
    want = Math.round(((n * STEP) / 100) * crowd);
  for (let k = 0, set = 0; k < want * 14 && set < want; k++) {
    const i = Math.floor(rnd(k, 21) * n),
      w = S[i].w,
      d = 8.6 + (Math.min(w - 5, 46) - 8.6) * rnd(k, 22) ** 1.75,
      [x, z] = at(i, d, (rnd(k, 23) - 0.5) * STEP),
      size = 1 + Math.floor(rnd(k, 24) * 3.4),
      r = 1.05 + size * 0.32;
    if (d > w - 4 || !sand(x, z) || toWater(x, z) < 8 || !free(x, z, r + 0.25)) continue;
    put('camps', x, z, sea(i) + (rnd(k, 25) - 0.5) * 1.1, [size, k % 997]);
    hold(x, z, r);
    camps.push({ x, z, r, i, d });
    set++;
  }

  for (let i = 0; i < n; i++)
    for (const a of [-2, 0.2, 2.2]) {
      const h = 0.5 + 0.5 * Math.sin(i * 0.31 + index) * Math.sin(i * 0.083 + 2);
      if (rnd(i, 31 + a) < h * 0.85)
        put('platja_algues', ...at(i, 5.9 + 1.7 * rnd(i, 33 + a) + 0.8 * Math.sin(i * 0.5), a + rnd(i, 35 + a) - 0.5), rnd(i, 37 + a) * 6.28);
    }
  for (let i = 2; i < n; i += 5) {
    const p = at(i, -170);
    if (toWater(...p) > 80) put('platja_boia', ...p, rnd(i, 41) * 6.28);
  }
  const beats = [],
    taken = new Set(),
    open = (x, z) => free(x, z, 0.5) && sand(x, z) && toWater(x, z) > 4;
  rounds.push(() => {
    for (let c = 8; c < n - 5; c += 5) {
      const stops = [];
      for (let k = -4; k <= 4; k++) {
        const i = Math.max(1, Math.min(n - 2, c + k * 2)),
          deep = k % 2 ? 10 : Math.min(30, S[i].w * 0.55),
          far = (q) => Math.abs(q.i - i) * STEP + Math.abs(q.d - deep) * 0.8;
        for (const q of camps.filter((q) => !taken.has(q) && far(q) < 14).sort((a, b) => far(a) - far(b))) {
          const spots = Array.from({ length: 16 }, (_, a) => [
            q.x + (q.r + 0.7) * Math.cos((a * Math.PI) / 8),
            q.z + (q.r + 0.7) * Math.sin((a * Math.PI) / 8),
          ]).filter((p) => open(...p));
          if (!spots.length) continue;
          const last = stops.at(-1)?.spot ?? at(c - 8, deep),
            spot = spots.sort((a, b) => Math.hypot(a[0] - last[0], a[1] - last[1]) - Math.hypot(b[0] - last[0], b[1] - last[1]))[0],
            way = stops.length ? walk(last, spot, open) : [spot];
          if (!way) continue;
          taken.add(q);
          stops.push({ spot, way, face: Math.round((compass(q.x - spot[0], q.z - spot[1]) * 180) / Math.PI + 360) % 360 });
          break;
        }
      }
      if (stops.length > 2)
        beats.push(stops.flatMap(({ way, face }) => way.flatMap(([x, z], k) => [round(x), round(z), k === way.length - 1 ? face : -1])));
    }
    count.beats = (count.beats ?? 0) + beats.length;
  });
  beaches.push({ name, sign, crowd, beats, line: S.flatMap((q) => [round(q.x), round(q.z), +q.nx.toFixed(3), +q.nz.toFixed(3), q.w]) });
  console.log(`${name}: ${n * STEP} m of shore, ${Math.min(...S.map((q) => q.w))} to ${Math.max(...S.map((q) => q.w))} m of sand`);
}
for (const plan of rounds) plan();
fs.writeFileSync(
  OUT,
  JSON.stringify({
    made: 'tools/beach/layout.mjs',
    sources: ['https://www.openstreetmap.org (towers, showers, courts; ODbL)'],
    known,
    beaches,
    cells,
  })
);
console.log(count, Math.round(fs.statSync(OUT).size / 1024), 'KB');
