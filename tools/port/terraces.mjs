/**
 * Sets out the restaurant terraces of Passeig de Joan de Borbó and the Moll de la Barceloneta: node tools/port/terraces.mjs
 * Reads the cells of the map (house fronts, trees, street furniture) and writes public/data/port/terraces.json. Every restaurant below stands in OpenStreetMap; the parasols given one by one are measured in the orthophoto of the ICGC.
 */
import fs from 'node:fs';
import path from 'node:path';
import { loosen } from '../../src/pack.js';
import { setOut, STEP } from '../../src/port/terraces/layout.js';
import { toMap } from '../../src/models/_norrsken_draft.js';
import { ROOT } from '../serve.mjs';
import { DIR, read } from './marina-store.mjs';

const CELLS = ['2_1', '2_2', '3_1', '3_2'],
  /** From the house front to the middle of a terrace: between the two rows of plane trees, which stand 6 and 14 m out. */
  OUT = 10.1,
  DEEP = 3.7,
  /** Street corners and zebra crossings along the walk, as z: nothing stands within GAP of them. */
  CROSSINGS = [728, 813, 834, 899, 1008, 1092, 1112, 1181, 1204, 1251],
  GAP = 3.6;
const CREAM = 0xefe8d8,
  WHITE = 0xf4f2ec,
  SAND = 0xd9c7a2,
  NAVY = 0x24405f,
  WINE = 0x7a2430,
  GREEN = 0x36594a,
  OCHRE = 0xc98f3a,
  SLATE = 0x5c6468;
/** Name in OpenStreetMap, z of its door, parasols in a row, canvas, linen, table. */
const RESTAURANTS = [
  ['Brunch & Cake by the sea', 670, 3, WHITE, SAND, 'taula'],
  ['Las Fritas', 744, 2, OCHRE, WHITE, 'taula_negra'],
  ['Trópico Brunch', 757, 3, WHITE, GREEN, 'taula'],
  ['Port Vell', 797, 3, NAVY, WHITE, 'taula'],
  ['The Fastnet', 823, 3, GREEN, OCHRE, 'taula_negra'],
  ['La Pampa', 845, 4, WINE, WHITE, 'taula_negra'],
  ['Reina Margherita', 860, 3, CREAM, WINE, 'taula'],
  ['Monarq', 873, 3, WHITE, NAVY, 'taula'],
  ['Toc de mar', 887, 3, NAVY, WHITE, 'taula'],
  ['els maians', 925, 4, CREAM, NAVY, 'taula'],
  ['Lolita', 959, 4, WINE, CREAM, 'taula_negra'],
  ['El Rey de la Gamba', 1072, 5, CREAM, WINE, 'taula'],
  ['La Mar Salada', 1131, 4, WHITE, NAVY, 'taula'],
  ['Bivio', 1147, 3, GREEN, WHITE, 'taula_negra'],
  ['Puda Can Manel', 1163, 5, CREAM, NAVY, 'taula'],
  ['FOC', 1193, 3, SLATE, OCHRE, 'taula_negra'],
  ['Perlazul', 1224, 4, WHITE, SLATE, 'taula'],
];
/** From metres of Norrsken House to the world. */
const byHouse = L => L.map(p => toMap(p)).map(([x, z]) => [+(1571.5 + x).toFixed(2), +(1957.6 + z).toFixed(2)]);
const SQUARE = [
  { name: 'La Cala', canopy: 'parasol_gran', parasols: [[1495, 1214], [1499.5, 1215.8], [1504, 1217.7], [1511.8, 1220.7], [1516.6, 1222.4]], canvas: WHITE, linen: NAVY },
  { name: 'Dante', canopy: 'parasol', parasols: [[1549.4, 1227.3], [1553, 1228.4], [1549, 1231], [1552.6, 1232], [1558.2, 1229], [1561.9, 1230.4], [1557.3, 1233], [1561, 1234.3]], canvas: WHITE, linen: SAND },
  { name: 'Makamaka', canopy: 'parasol', scale: [0.62, 0.93, 0.62], parasols: Array.from({ length: 8 }, (_, i) => [1545.5 + i * 2.52, 1238.7 + i * 0.52]), canvas: 0xb9854a, linen: OCHRE, table: 'taula_negra' },
  {
    name: 'Desigual',
    canopy: 'parasol_gran',
    scale: [0.62, 0.86, 0.62],
    parasols: byHouse([[28.4, 41.4], [31.1, 39.4], [33.9, 41.6], [31.2, 43], [35.4, 44.6], [52.7, 52.4], [54.9, 50.2], [58, 51], [59.4, 54], [57.8, 57], [54.6, 57.6], [56, 53.9]]),
    tables: byHouse([...[0, 1, 2, 3, 4].map(i => [38.4 + i * 3, 46.9 + i * 2.18]), ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [26 + (i % 5) * 4.4 + Math.floor(i / 5) * 2, 33.9 + Math.floor(i / 5) * 2.7])]),
    canvas: 0xb3261f,
    linen: CREAM,
    table: 'taula_negra',
  },
];

const edges = [],
  blocked = [];
const head = Buffer.concat(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/streets.json'), 'utf8')).map(s => Buffer.from(s, 'base64'))),
  { kinds } = JSON.parse(head.subarray(8, 8 + head.readUInt32LE(4)).toString()),
  ROOM = { tree: 0.7, lamp: 0.5, busstop: 2.2, bench: 1.1, signal: 0.5, dock: 1.5, terrassa: 3.4, terrassa_petita: 1.6, row: 2, aparcabicis: 1.2 };
for (const cell of CELLS) {
  const { S } = read(path.join(DIR, `${cell}.json`)),
    [cx, cz] = cell.split('_').map(Number),
    at = S['ring.at'],
    xy = S['ring.xy'];
  for (let i = 0; i + 1 < S.rings.length; i++) {
    const [from, to] = [at[S.rings[i]], at[S.rings[i] + 1]];
    for (let j = from; j < to; j++) {
      const k = j + 1 < to ? j + 1 : from;
      edges.push([xy[j * 2], xy[j * 2 + 1], xy[k * 2], xy[k * 2 + 1]]);
    }
  }
  for (let i = 0; i < S.pts.length; i += 6) blocked.push([S.pts[i + 1], S.pts[i + 2], ROOM[kinds[S.pts[i]]] ?? 0.5, kinds[S.pts[i]]]);
  const { things } = JSON.parse(fs.readFileSync(path.join(DIR, `${cell}.street.json`))).layout;
  for (const [kind, packed] of Object.entries(things)) if (!/leaves|litter|wall|highbox|cone/.test(kind)) for (const o of loosen(packed, cx, cz)) blocked.push([o.x, o.z, ROOM[kind] ?? 0.9, kind]);
}
/** The west side of the first houses at this z: the least x of a wall there. */
const FRONT = [[700, 1450.6], [820, 1486.3], [940, 1522], [1060, 1557.6], [1180, 1593.5], [1240, 1611.5]];
const guide = z => {
    const i = Math.max(1, Math.min(FRONT.length - 1, FRONT.findIndex(p => p[0] >= z))),
      [a, b] = [FRONT[i - 1], FRONT[i]];
    return a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0]);
  },
  frontAt = z => {
    const near = edges.filter(([, z0, , z1]) => Math.min(z0, z1) <= z && Math.max(z0, z1) >= z && z0 !== z1).map(([x0, z0, x1, z1]) => x0 + ((x1 - x0) * (z - z0)) / (z1 - z0)).filter(x => Math.abs(x - guide(z)) < 5);
    return near.length ? Math.min(...near) : guide(z);
  };
const DIRECTION = Math.atan2(35.8, 120),
  AWAY = [-Math.cos(DIRECTION), Math.sin(DIRECTION)],
  YAW = Math.PI / 2 - DIRECTION;

const terraces = [],
  report = [];
const hits = items => blocked.filter(([x, z, r]) => items.some(q => Math.hypot(q.x - x, q.z - z) < r + (/taula|olivera/.test(q.kind) ? 0.9 : 0.35)));
for (const [name, door, wanted, canvas, linen, table] of RESTAURANTS) {
  let best = null;
  for (const long of [wanted, wanted - 1, wanted - 2].filter(n => n > 1).map(n => +(n * STEP).toFixed(1)))
    for (let shift = 0; shift <= 9 && !best; shift += 0.5)
      for (const z of shift ? [door - shift, door + shift] : [door])
        for (const out of [OUT, OUT - 0.4, OUT + 0.4]) {
          if (best) break;
          const reach = (long / 2) * Math.cos(DIRECTION);
          if (CROSSINGS.some(c => Math.abs(c - z) < reach + GAP)) continue;
          const x = frontAt(z);
          const terrace = { name, at: [+(x + AWAY[0] * out).toFixed(2), +(z + AWAY[1] * out).toFixed(2)], yaw: +YAW.toFixed(4), long, deep: DEEP, canvas, linen, table };
          if (terraces.some(t => t.long && Math.hypot(t.at[0] - terrace.at[0], t.at[1] - terrace.at[1]) < (t.long + long) / 2 + 1.6)) continue;
          if (hits(setOut(terrace)).length) continue;
          best = terrace;
        }
  if (best) terraces.push(best);
  report.push(`${name}: ${best ? `${best.long} m at ${best.at}` : 'no room'}`);
}
for (const { parasols, ...rest } of SQUARE) {
  const terrace = { ...rest, at: parasols[0], yaw: +(Math.PI + 0.37).toFixed(4), parasols, screens: false },
    struck = hits(setOut(terrace));
  terraces.push(terrace);
  report.push(`${rest.name}: ${parasols.length} parasols${struck.length ? ', too close to ' + struck.map(([x, z, , kind]) => `${kind} ${x.toFixed(1)},${z.toFixed(1)}`).join(' ') : ''}`);
}
fs.writeFileSync(path.join(ROOT, 'public/data/port/terraces.json'), JSON.stringify({ made: '2026-12-27', sources: ['https://www.openstreetmap.org (restaurants, ODbL)', 'ICGC orthophoto 2025 (parasols)'], estimated: ['long', 'canvas', 'linen', 'table'], terraces }, null, 1) + '\n');
const all = terraces.flatMap(setOut),
  count = {};
for (const q of all) count[q.kind] = (count[q.kind] ?? 0) + 1;
console.log(report.join('\n'), '\n', count);
