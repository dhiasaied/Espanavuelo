import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../serve.mjs';
import { project } from '../../src/city.js';
import { models, outline, touch } from './hulls.mjs';
import { waterOf } from './water.mjs';
import { heading, lie } from '../../src/port/moor.js';

/** Puts a boat into every berth that has one: node tools/port/place.mjs. Named yachts first, where they were seen; then boats of the size and kind the orthophoto shows; then a believable rest. */
const DATA = path.join(ROOT, 'public/data/port');
const STRETCH = .07, FILLED = .86;

const read = name => JSON.parse(fs.readFileSync(path.join(DATA, name), 'utf8'));
const chance = (text, salt = 0) => {
  let h = 2166136261 ^ salt;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

const KINDS = [[/^sail|sloop|ketch|schooner/, 'sail'], [/^catamaran/, 'catamaran'], [/llagut|trawler|seiner|fishing/, 'fishing'], [/^harbour_boat|^golondrina/, 'excursion'], [/tender/, 'tender']];
const kindOf = meta => KINDS.find(([name]) => name.test(meta.id))?.[1] ?? 'motor';
/** How badly a kind of boat goes with what the orthophoto shows there. A traditional boat may lie among motorboats of a club now and then, fishing boats keep to their own quay, and so do the Golondrines, the excursion boats of the harbour. */
const strange = (meta, berth) => {
  const kind = kindOf(meta), type = berth.seen?.type, swallows = berth.marina === 'golondrines';
  if (kind === 'excursion' || swallows) return kind === 'excursion' && swallows ? 0 : 5;
  if (kind === 'fishing') return berth.marina === 'pescadors' ? 0 : type === 'motor' && /llagut|llaut/.test(meta.id) ? .85 : 4;
  return !type || kind === type || type === 'tender' && kind === 'motor' ? 0 : 2.4;
};

const catalogue = await models();
const { berths } = read('berths.json');
const fleet = fs.existsSync(path.join(DATA, 'fleet.json')) ? read('fleet.json').vessels : [];
const common = [...catalogue.values()].filter(meta => !meta.vessel);
const portraits = new Map([...catalogue.values()].filter(meta => meta.vessel).map(meta => [meta.vessel, meta]));

/** A colour out of those that suit the model, for hull or canvas. */
const coat = (meta, id) => meta.tints ? { color: parseInt(meta.tints[Math.floor(chance(id, 4) * meta.tints.length)].slice(1), 16) } : {};

const placed = [], notes = [], water = await waterOf(ROOT);

/** Does a hull float freely, stem to stern? */
const afloat = (at, length, beam) => outline(at, length, beam, -.1).every(([x, z]) => water(x, z));

let why = null;
const fail = reason => { why = reason; return false; };

function put(berth, meta, scale, extra) {
  const length = meta.hull.length * scale, beam = meta.hull.beam * scale, at = lie(berth, length, beam), ring = outline(at, length, beam);
  if (!afloat(at, length, beam)) return fail('ashore');
  if (placed.some(p => Math.hypot(p.at.x - at.x, p.at.z - at.z) < (p.length + length) / 2 + 2 && touch(p.ring, ring))) return fail('crowded');
  placed.push({ at, ring, length, berth: berth.id, model: meta.id, entry: {
    id: berth.id, model: meta.id, x: +at.x.toFixed(2), z: +at.z.toFixed(2), bearing: +at.bearing.toFixed(1), scale: +scale.toFixed(3),
    edge: [+berth.x.toFixed(2), +berth.z.toFixed(2)], deck: berth.deck, mooring: berth.mooring, ...(berth.side && { side: berth.side }), ...(berth.bowIn && { bowIn: true }), ...extra,
  } });
  return true;
}

const turnBetween = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);

/** The place at a quay that agrees best with where a yacht said it lies: the berth, moved along its edge to the yacht. Null when none is near. */
function placeFor(seen, length, beam) {
  const [x, z] = project(seen.lat, seen.lon), exact = seen.position === 'hull-centre';
  const options = berths.filter(b => b.mooring !== 'finger' && Math.hypot(b.x - x, b.z - z) < 130).map(b => {
    const { ahead, right } = heading(b.bearing), dx = x - b.x, dz = z - b.z;
    const forward = dx * ahead[0] + dz * ahead[1], across = dx * right[0] + dz * right[1];
    const turned = seen.bearing != null && turnBetween(seen.bearing, b.bearing) > 90;
    if (b.mooring === 'alongside') {
      const away = across * (b.side === 'starboard' ? -1 : 1), off = Math.abs(away - beam / 2) + Math.max(0, Math.abs(forward) - b.length / 2);
      const flipped = b.side === 'starboard' ? 'port' : 'starboard';
      return { off, berth: { ...b, x: b.x + ahead[0] * forward, z: b.z + ahead[1] * forward, bearing: (b.bearing + (turned ? 180 : 0)) % 360, side: turned ? flipped : b.side } };
    }
    const off = Math.max(0, Math.abs(across) - b.beam / 2) + .4 * Math.abs(forward - lie(b, length, beam).out) + (b.length < length * .55 ? 8 : 0), shift = exact ? across : 0;
    return { off, berth: { ...b, x: b.x + right[0] * shift, z: b.z + right[1] * shift, bowIn: turned || undefined, gap: undefined } };
  }).sort((a, b) => a.off - b.off);
  return options[0]?.off < 24 ? options[0].berth : null;
}

/** A place along the quay wall nearest to where a ship was seen, for quays without measured berths. Without a heading of its own she takes that of her neighbour. */
function alongWall(vessel, length, beam) {
  const seen = vessel.observed, [x0, z0] = project(seen.lat, seen.lon), bearing = seen.bearing ?? fleet.find(v => v.observed?.marina === seen.marina && v.observed.bearing != null)?.observed.bearing;
  if (bearing == null) return null;
  const { ahead, right } = heading(bearing), tries = [];
  for (const [side, sign] of [['starboard', 1], ['port', -1]]) for (let shift = -14; shift <= 14; shift += 2) for (let out = -18; out <= 18; out += .25) {
    const x = x0 + ahead[0] * shift + right[0] * out, z = z0 + ahead[1] * shift + right[1] * out;
    if (!water(x, z) || water(x + right[0] * sign * .3, z + right[1] * sign * .3)) continue;
    const berth = { id: vessel.id, x, z, bearing, side, mooring: 'alongside', deck: .12, length, beam };
    if (afloat(lie(berth, length, beam), length, beam)) tries.push([Math.hypot(lie(berth, length, beam).x - x0, lie(berth, length, beam).z - z0), berth]);
  }
  return tries.sort((a, b) => a[0] - b[0])[0]?.[1] ?? null;
}

/** The common model that is most like a named yacht of which there is no portrait. None for old ships and working boats: they are known by their own looks. */
function likeness(vessel) {
  if (vessel.observed.marina === 'golondrines') return vessel.type !== 'motor' ? null : { meta: catalogue.get('harbour_boat'), scale: Math.min(1.16, Math.max(.86, vessel.length / 19)) };
  if (vessel.year && vessel.year < 1980 || !['motor', 'sail', 'catamaran'].includes(vessel.type)) return null;
  const fits = common.map(meta => {
    const scale = Math.min(1.16, Math.max(.86, vessel.length / meta.hull.length));
    return { meta, scale, cost: Math.abs(meta.hull.length * scale - vessel.length) / vessel.length * 5 + (kindOf(meta) === vessel.type ? 0 : 3) + chance(vessel.id + meta.id) * .25 };
  }).sort((a, b) => a.cost - b.cost);
  const [best] = fits;
  return best?.cost < 2 && Math.abs(best.meta.hull.length * best.scale - vessel.length) < vessel.length * .1 ? best : null;
}

const NUDGES = [0, ...Array.from({ length: 20 }, (_, i) => [i + 1, -i - 1]).flat()];
for (const vessel of [...fleet].sort((a, b) => b.length - a.length)) {
  const seen = vessel.observed, portrait = portraits.get(vessel.id);
  if (!seen || seen.confidence === 'low' || (seen.lat == null && seen.marina !== 'golondrines')) continue;
  const { meta, scale } = portrait ? { meta: portrait, scale: 1 } : likeness(vessel) ?? {};
  if (!meta) { notes.push(`${vessel.name} (${vessel.length} m, ${seen.marina}): waits for a model of its own`); continue; }
  const length = meta.hull.length * scale, beam = meta.hull.beam * scale;
  const facts = { verified: true, vessel: vessel.id, name: vessel.name, likeness: portrait ? 'portrait' : 'class', known: seen.position ?? 'home quay', observed: seen.date, confidence: seen.confidence, ...(portrait ? {} : vessel.hull && vessel.type !== 'sail' ? { color: parseInt(vessel.hull.slice(1), 16) } : coat(meta, vessel.id)) };
  if (seen.lat == null) {
    const home = berths.filter(b => b.marina === seen.marina && b.length > length * .97 && !placed.some(p => p.berth === b.id)).sort((a, b) => a.length - b.length);
    if (!home.some(b => put(b, meta, scale, facts))) notes.push(`${vessel.name} (${vessel.length} m, ${seen.marina}): no free berth at the home quay`);
    continue;
  }
  const berth = placeFor(seen, length, beam);
  const quay = berth && NUDGES.some(step => {
    const { ahead, right } = heading(berth.bearing), way = berth.mooring === 'alongside' ? ahead : right;
    return put({ ...berth, id: vessel.id, x: berth.x + way[0] * step, z: berth.z + way[1] * step }, meta, scale, facts);
  });
  if (quay) continue;
  const wall = (portrait || seen.position === 'hull-centre') && alongWall(vessel, length, beam);
  if (wall && put(wall, meta, scale, facts)) continue;
  if (seen.position === 'hull-centre' && seen.bearing != null) {
    const [x, z] = project(seen.lat, seen.lon);
    if (afloat({ x, z, bearing: seen.bearing }, length, beam) && put({ id: vessel.id, x, z, bearing: seen.bearing, mooring: 'free', deck: 0 }, meta, scale, facts)) continue;
  }
  notes.push(`${vessel.name} (${vessel.length} m, ${seen.marina}): no place in the water where it was seen`);
}

let empty = 0;
const left = {};
for (const berth of [...berths].sort((a, b) => b.length - a.length)) {
  if (berth.seen === null || (berth.seen === undefined && chance(berth.id, 1) > FILLED)) { empty++; continue; }
  const want = berth.seen?.length ?? berth.length * (.72 + .24 * chance(berth.id, 2));
  const beside = placed.filter(p => Math.hypot(p.entry.edge[0] - berth.x, p.entry.edge[1] - berth.z) < 26).map(p => p.model);
  const choice = common.map(meta => {
    const { length, beam } = meta.hull, most = Math.min((berth.length + .6) / length, (berth.beam - .2) / beam);
    const scale = Math.min(most, Math.max(1 - STRETCH, Math.min(1 + STRETCH, want / length)));
    if (scale < 1 - STRETCH) return null;
    const off = Math.abs(length * scale - want) / want, repeats = beside.filter(id => id === meta.id).length;
    return { meta, scale, cost: off * 6 + strange(meta, berth) + repeats * .32 + chance(berth.id + meta.id, 3) * .9 };
  }).filter(Boolean).sort((a, b) => a.cost - b.cost);
  if (!choice.some(({ meta, scale }) => put(berth, meta, scale, { verified: false, ...coat(meta, berth.id) }))) {
    empty++;
    const reason = choice.length ? why : want > 24 ? 'no big model yet' : 'no model fits';
    (left[reason] ??= []).push(berth.id);
  }
}

const boats = placed.map(p => p.entry).sort((a, b) => a.id < b.id ? -1 : 1);
const missing = fleet.filter(v => !boats.some(b => b.vessel === v.id)).map(v => v.id);
fs.writeFileSync(path.join(DATA, 'placements.json'), JSON.stringify({ made: new Date().toISOString().slice(0, 10), about: 'verified: a named vessel with a dated source in fleet.json. See known for position evidence, not an exact berth. Other boats are simulated.', boats }) + '\n');
console.log(`${boats.length} boats, ${boats.filter(b => b.verified).length} of them named; ${empty} berths left empty by the simulation; ${new Set(boats.map(b => b.model)).size} of ${catalogue.size} models used`);
for (const [id, n] of Object.entries(boats.reduce((all, b) => ({ ...all, [b.model]: (all[b.model] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1])) console.log(String(n).padStart(5), id);
for (const [reason, ids] of Object.entries(left)) console.log(`empty, ${reason}: ${ids.length}, for example ${ids.slice(0, 6).join(', ')}`);
for (const note of notes) console.log('note:', note);
if (missing.length) console.log('in the inventory but not placed:', missing.join(', '));
