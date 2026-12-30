/**
 * Puts the trees of the port that the city's list lacks into the cells of the map: node tools/port/marina-cells.mjs
 * They come from tools/port/marina-trees.json, [x, z, species group * 10 + size] each. It may run again at any time; after tools/seafront.mjs it must.
 * Then node tools/bake.mjs with the names it prints works out how each of them grows.
 */
import fs from 'node:fs';
import path from 'node:path';
import { CELL, DIR, read, write } from './marina-store.mjs';

const FIRST = 9100000,
  LAST = 9200000,
  TREE = 0;

const trees = JSON.parse(fs.readFileSync(new URL('./marina-trees.json', import.meta.url), 'utf8')).map(([x, z, v], i) => ({ x, z, v, id: FIRST + i })),
  keyOf = t => `${Math.floor(t.x / CELL)}_${Math.floor(t.z / CELL)}`,
  touched = [...new Set(trees.map(keyOf))].sort();
for (const key of touched) {
  const file = path.join(DIR, key + '.json'),
    { head, S } = read(file),
    old = [...S.pid.keys()].filter(i => S.pid[i] < FIRST || S.pid[i] >= LAST),
    near = (x, z) => old.some(i => S.pts[i * 6] === TREE && Math.hypot(S.pts[i * 6 + 1] - x, S.pts[i * 6 + 2] - z) < 2),
    mine = trees.filter(t => keyOf(t) === key && !near(t.x, t.z));
  S.pts = new Float32Array([...old.flatMap(i => [...S.pts.subarray(i * 6, i * 6 + 6)]), ...mine.flatMap(t => [TREE, t.x, t.z, 0, 0, t.v])]);
  S.pid = new Uint32Array([...old.map(i => S.pid[i]), ...mine.map(t => t.id)]);
  write(file, head, S);
}
console.log(touched.join(' '));
