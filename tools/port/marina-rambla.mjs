/**
 * The Rambla de Mar stands on piles: node tools/port/marina-rambla.mjs
 * Its outline keeps one from falling into the water, but no longer shows as a stone quay, and the water runs on below the boards. The map knows it as land; src/models/rambla_de_mar.js draws it.
 */
import path from 'node:path';
import { ShapeUtils, Vector2 } from 'three';
import { DIR, read, write } from './marina-store.mjs';

const OPEN = 1,
  same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.12,
  /** Corners between which a bank line belongs to the walk, in the direction of the line; null: from its start or to its end. */
  PARTS = {
    '1_2': [
      [[797.1, 1251.6], null],
      [null, [799.6, 1242.6]],
      [[1006.1, 1368.8], null],
      [null, null, [929.7, 1334.6]],
    ],
    '2_2': [[null, [1051.4, 1391.6]]],
  };

for (const [key, parts] of Object.entries(PARTS)) {
  const file = path.join(DIR, key + '.json'),
    { head, S } = read(file);
  if (head.rambla) {
    console.log(key, 'is done already');
    continue;
  }
  const lines = [],
    at = S['bank.at'],
    open = [];
  for (let i = 0; i < at.length - 1; i++) {
    const p = Array.from({ length: at[i + 1] - at[i] }, (_, k) => [S['bank.xy'][(at[i] + k) * 2], S['bank.xy'][(at[i] + k) * 2 + 1]]),
      find = q => p.findIndex(r => same(r, q));
    const part = parts.find(([a, b, only]) => (a && find(a) >= 0) || (b && find(b) >= 0) || (only && find(only) >= 0));
    if (!part) {
      lines.push([p, S.bankkind[i]]);
      continue;
    }
    const from = part[0] ? find(part[0]) : 0,
      to = part[1] ? find(part[1]) : p.length - 1;
    if (from > 0) lines.push([p.slice(0, from + 1), S.bankkind[i]]);
    lines.push([p.slice(from, to + 1), OPEN]);
    open.push(p.slice(from, to + 1));
    if (to < p.length - 1) lines.push([p.slice(to), S.bankkind[i]]);
  }
  if (open.length !== parts.length) throw new Error(`${key}: ${open.length} of ${parts.length} parts of the walk found`);
  const rails = S['parapet.at'];
  for (let i = 0; key === '1_2' && i < rails.length - 1; i++) lines.push([Array.from({ length: rails[i + 1] - rails[i] }, (_, k) => [S['parapet.xy'][(rails[i] + k) * 2], S['parapet.xy'][(rails[i] + k) * 2 + 1]]), OPEN]);
  if (key === '1_2') {
    S['parapet.at'] = new Uint32Array([0]);
    S['parapet.xy'] = new Float32Array(0);
    S['bridge.v'] = new Float32Array(0);
    S['bridge.i'] = new Uint32Array(0);
  }
  const rings = key === '1_2' ? [[...open[0], ...open[1]], [...open[2], ...open[3], [1024, 1376.6]], [...open[0].slice(-1), ...open[3].slice(0, 1), ...open[2].slice(-1), ...open[1].slice(0, 1)]] : [[...open[0], [1024, 1376.6]]],
    v = [...S['river.v']],
    ix = [...S['river.i']];
  for (const ring of rings) {
    const first = v.length / 2;
    v.push(...ring.flat());
    for (const t of ShapeUtils.triangulateShape(ring.map(p => new Vector2(...p)), [])) {
      const [a, b, c] = t.map(i => ring[i]),
        up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0;
      ix.push(first + t[0], first + t[up ? 1 : 2], first + t[up ? 2 : 1]);
    }
  }
  S['river.v'] = new Float32Array(v);
  S['river.i'] = new Uint32Array(ix);
  S['bank.at'] = new Uint32Array(lines.reduce((a, [p]) => [...a, a.at(-1) + p.length], [0]));
  S['bank.xy'] = new Float32Array(lines.flatMap(([p]) => p.flat()));
  S.bankkind = new Uint8Array(lines.map(l => l[1]));
  head.rambla = true;
  write(file, head, S);
  console.log(key, lines.length, 'bank lines,', open.length, 'of the walk,', rings.length, 'stretches of water');
}
