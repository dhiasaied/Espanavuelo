import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { lookAt, project } from './lens.mjs';

/**
 * Finds surfaces of boats that are built inside out. The game draws a surface from its front only, so such a one is missing there, although nothing else shows it.
 *   node tools/port/faces.mjs [id ...]     names the calls of sheet() that only ever show their back, for these boats or all; ends with 1 if there are any
 *   node tools/port/faces.mjs --turn       turns the third argument of those calls round
 */
const ROOT = path.resolve(import.meta.dirname, '../..'), MODELS = path.join(ROOT, 'src/models'), LINES = 'src/port/boats/lines.js';
const WIDE = 1100, HIGH = 680, LEAST = 40;
const args = process.argv.slice(2), turn = args.includes('--turn'), wanted = args.filter(a => !a.startsWith('--'));

const paper = new Proxy({}, { get: (_, key) => key === 'measureText' ? () => ({ width: 100 }) : () => ({ addColorStop() {} }), set: () => true });
globalThis.self = globalThis.window = globalThis;
self.addEventListener ??= () => {};
globalThis.location ??= { href: 'http://x/', search: '' };
globalThis.document = { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => paper }), createElementNS: () => ({}) };

const calls = [null], numbers = new Map();
/** The number of the line of code that asked for the surface being made. */
globalThis.CALLER = () => {
  const from = new Error().stack.split('\n').slice(2).find(line => !line.includes(LINES)) ?? '', found = /src\/((?:port\/boats|models)\/[\w-]+\.js:\d+:\d+)/.exec(from)?.[1];
  if (!found) return 0;
  if (!numbers.has(found)) numbers.set(found, calls.push(found) - 1);
  return numbers.get(found);
};
Error.stackTraceLimit = 12;
registerHooks({
  load(url, context, next) {
    const loaded = next(url, context);
    if (!url.endsWith(LINES)) return loaded;
    const source = loaded.source.toString(), start = source.indexOf('export function sheet'), last = '  return geometry(P, N, hex);\n', at = source.indexOf(last, start);
    return { ...loaded, source: `${source.slice(0, at)}  const made = geometry(P, N, hex);\n  made.attributes.uv.array.fill(globalThis.CALLER());\n  return made;\n${source.slice(at + last.length)}` };
  },
});
const kit = await import('../../src/kit.js');

/** Eyes all round: from the water, from a roof, from the air, and from below for overhangs. */
const EYES = [];
for (let round = 0; round < 360; round += 30) EYES.push([round, .1]);
for (const round of [20, 110, 200, 290]) EYES.push([round, .75], [round, 1.25]);
for (let round = 15; round < 360; round += 45) EYES.push([round, -.22]);

const front = [], back = [], boats = [];

function look(id, { length, height }, shapes, [round, rise]) {
  const a = round * Math.PI / 180, far = length * 3, y = height * .25;
  const lens = lookAt([Math.sin(a) * Math.cos(rise) * far, y + Math.sin(rise) * far, Math.cos(a) * Math.cos(rise) * far], [0, y, 0], { flat: Math.max(length * .7, height * .9) });
  const depth = new Float32Array(WIDE * HIGH).fill(Infinity), who = new Int32Array(WIDE * HIGH);
  for (const { places, tags } of shapes) for (let i = 0; i < places.length; i += 9) {
    if (places[i + 1] + places[i + 4] + places[i + 7] < .6) continue;
    const [p, q, r] = [0, 3, 6].map(k => project(lens, [places[i + k], places[i + k + 1], places[i + k + 2]], WIDE, HIGH)), area = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
    if (Math.abs(area) < 1e-9) continue;
    const tag = (tags ? Math.round(tags[i / 3 * 2]) : 0) * (area > 0 ? -1 : 1), behind = area > 0 ? .004 : 0, xs = [p[0], q[0], r[0]], ys = [p[1], q[1], r[1]];
    for (let v = Math.max(0, Math.ceil(Math.min(...ys) - .5)); v <= Math.min(HIGH - 1, Math.floor(Math.max(...ys) - .5)); v++) for (let u = Math.max(0, Math.ceil(Math.min(...xs) - .5)); u <= Math.min(WIDE - 1, Math.floor(Math.max(...xs) - .5)); u++) {
      const x = u + .5, w = v + .5, s = ((q[0] - x) * (r[1] - w) - (r[0] - x) * (q[1] - w)) / area, t = ((r[0] - x) * (p[1] - w) - (p[0] - x) * (r[1] - w)) / area;
      if (s < 0 || t < 0 || s + t > 1) continue;
      const d = s * p[2] + t * q[2] + (1 - s - t) * r[2] + behind, dot = v * WIDE + u;
      if (d < depth[dot]) { depth[dot] = d; who[dot] = tag; }
    }
  }
  for (const tag of who) {
    if (tag > 0) front[tag] = (front[tag] ?? 0) + 1;
    else if (tag < 0) { back[-tag] = (back[-tag] ?? 0) + 1; (boats[-tag] ??= new Set()).add(id); }
  }
}

for (const file of fs.readdirSync(MODELS).filter(name => name.endsWith('.js') && /port\/boats/.test(fs.readFileSync(path.join(MODELS, name), 'utf8')))) {
  const model = await import(path.join(MODELS, file)), { id, hull } = model.meta ?? {};
  if (!hull || (wanted.length && !wanted.includes(id))) continue;
  for (const level of [-1, 1]) {
    const shapes = [];
    for (const [slot, list] of Object.entries(model.build(kit, level).parts)) if (slot !== 'clear' && slot !== 'leaf') for (const shape of [list].flat(9).filter(Boolean)) {
      const { position, uv } = (shape.index ? shape.toNonIndexed() : shape).attributes;
      shapes.push({ places: position.array, tags: uv?.array });
    }
    for (const eye of EYES) look(id, hull, shapes, eye);
  }
}

const wrong = calls.map((call, n) => ({ call, back: back[n] ?? 0, front: front[n] ?? 0, boats: boats[n] })).filter(c => c.call && c.back > LEAST && c.back > 5 * c.front).sort((a, b) => b.back - a.back);
for (const { call, boats: seen } of wrong) console.log(`src/${call} shows only its back: ${[...seen].join(', ')}`);

/** Turns the third argument of the call of sheet() that begins at a place in a line. */
function turned(line, column) {
  const start = column - 1;
  if (!line.startsWith('sheet(', start)) return null;
  const commas = [];
  let depth = 0, end = start + 5, quote = '';
  for (; end < line.length; end++) {
    const c = line[end];
    if (quote) quote = c === quote ? '' : quote;
    else if ('\'"`'.includes(c)) quote = c;
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c) && !--depth) break;
    else if (c === ',' && depth === 1) commas.push(end);
  }
  if (end === line.length) return null;
  if (commas.length < 2) return `${line.slice(0, end)}, true${line.slice(end)}`;
  const stop = commas[2] ?? end, now = line.slice(commas[1] + 1, stop).trim(), other = { true: 'false', false: 'true' }[now] ?? (/^!\w+$/.test(now) ? now.slice(1) : `!(${now})`);
  return `${line.slice(0, commas[1])}, ${other}${line.slice(stop)}`;
}

if (turn) for (const { call } of wrong.map(c => ({ ...c, at: c.call.split(':').slice(1).map(Number) })).sort((a, b) => b.at[0] - a.at[0] || b.at[1] - a.at[1])) {
  const [name, line, column] = call.split(':'), file = path.join(ROOT, 'src', name), text = fs.readFileSync(file, 'utf8').split('\n'), better = turned(text[line - 1], +column);
  if (!better) { console.log(`src/${call} is not a plain call: turn it by hand`); continue; }
  text[line - 1] = better;
  fs.writeFileSync(file, text.join('\n'));
}
console.log(wrong.length ? `${wrong.length} surfaces ${turn ? 'turned round' : 'are missing in the game'}` : 'every surface shows its front');
process.exit(wrong.length && !turn ? 1 : 0);
