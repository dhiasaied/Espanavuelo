// Writes public/data/carnet.json, the monuments of the Barcelona Passport, from tools/carnet/facts.mjs. No key or account is needed.
//   node tools/carnet/build.mjs            checks every fact against its record, asks Wikidata, and writes the file
//   node tools/carnet/build.mjs --check    the same, without writing
// A fact that its record does not say stops the tool.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { FACTS, QUARTERS } from './facts.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), data = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', f), 'utf8'));
globalThis.self ??= globalThis; // src/net.js expects a browser or a worker
const { CAT } = await import('../../src/models/index.js'), { project } = await import('../../src/city.js'), { district, districtsReady } = await import('../../src/district.js');
await districtsReady;
const ghosts = data('ghosts.json'), plaques = data('plaques.json'), bad = [], plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Do all these people stand in the record? Spellings differ, so each is known by one of their names from the second on. */
const LINK = new Set(['the', 'count', 'maria', 'josep', 'lluis', 'joan', 'antoni', 'van', 'der']);
const named = (by, record) => { const R = plain(record).replace(/[^a-z]+/g, ' '); return by.split(/, | and | & /).every(p => { const W = plain(p).split(/[^a-z]+/), L = (W.length > 1 ? W.slice(1) : W).filter(w => w.length > 2 && !LINK.has(w)); return L.some(w => R.includes(w)); }); };

async function wikidata(items) {
  const props = { P84: 'by', P170: 'by', P571: 'dated', P1619: 'opened', P1435: 'heritage', P2048: 'tall', P31: 'is' }, out = Object.fromEntries(items.map(q => [q, { by: [], dated: [], opened: [], heritage: [], tall: [], is: [] }]));
  const ask = async part => {
    const query = `SELECT ?i ?p ?v ?vLabel WHERE { VALUES ?i {${part.map(q => 'wd:' + q).join(' ')}} VALUES (?p ?ps) {${Object.keys(props).map(p => `(p:${p} ps:${p})`).join(' ')}} ?i ?p ?s . ?s ?ps ?v ; wikibase:rank ?r . FILTER(?r != wikibase:DeprecatedRank) SERVICE wikibase:label { bd:serviceParam wikibase:language "en,ca,es,mul" } }`;
    const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/sparql-results+json', 'user-agent': 'carnet-build/1.0' }, body: 'query=' + encodeURIComponent(query), signal: AbortSignal.timeout(55000) });
    if (!r.ok) throw new Error(`Wikidata answers ${r.status}`); for (const b of (await r.json()).results.bindings) out[b.i.value.split('/').pop()][props[b.p.value.split('/').pop()]].push(/^-?\d{4}-/.test(b.v.value) ? b.v.value.slice(0, 4) : b.vLabel.value);
  };
  const n = Math.ceil(items.length / 4); await Promise.all([0, 1, 2, 3].map(i => ask(items.slice(i * n, i * n + n)))); return out;
}

const W = await wikidata([...new Set(Object.values(FACTS).map(f => f[0]))]), LEVEL = { A: 'It is protected as a national monument.', B: 'It is protected as local heritage.', C: 'It is on the city’s heritage list.' }, rows = [];
for (const [id, [item, what, by, year, record, more = {}]] of Object.entries(FACTS)) {
  const meta = CAT[id]?.meta, wd = W[item], say = why => bad.push(`${id}: ${why}`); if (!meta?.at) { say('is no landmark of the game'); continue; } if (!ghosts[id]) say('has no place to stand (public/data/ghosts.json)');
  const [x, z] = project(...meta.at), from = (more.by ?? (record === 'city' ? 'city' : 'wikidata')), near = plaques.map(p => ({ p, d: Math.hypot(p[0] - x, p[1] - z) })).filter(o => o.d < (more.near ?? 110)).sort((a, b) => a.d - b.d);
  const city = near.find(({ p }) => (record !== 'city' || !year || p[5] === String(year)) && (!by || from !== 'city' || named(by, p[4])))?.p; // the city's record that bears this out
  if ((record === 'city' || from === 'city' && by) && !city) say(`the city has no record of ${[by, record === 'city' && year].filter(Boolean).join(', ')} there: ${near.slice(0, 4).map(o => o.p.slice(2).join(' / ')).join(' | ')}`);
  if (by && from === 'wikidata' && !named(by, wd.by.join(', '))) say(`Wikidata names ${wd.by.join(', ') || 'nobody'}, not ${by}`);
  if (year && record !== 'city' && !wd[record].includes(String(year))) say(`Wikidata has ${record} ${wd[record].join(', ') || 'nothing'}, not ${year}`);
  if (more.tall && !wd.tall.some(t => +t === more.tall)) say(`Wikidata has ${wd.tall.join(', ') || 'no height'}, not ${more.tall} m`);
  if (!wd.is.length) say('Wikidata does not know what it is');
  const uses = { city: record === 'city' || by && from === 'city', wikidata: true }, unesco = wd.heritage.some(h => /UNESCO World Heritage/.test(h));
  const text = [`${what}${by ? `${/, now /.test(what) ? ',' : ''} by ${by}` : ''}${year && record !== 'city' ? `, ${record === 'opened' ? 'opened in' : 'dated'} ${year}` : ''}.`, year && record === 'city' ? `The city’s heritage catalogue dates it to ${year}.` : '', more.tall ? `It is ${Math.round(more.tall)} metres tall.` : '', uses.city && LEVEL[city?.[2]] || (wd.heritage.some(h => /National Interest|bien de interés cultural/i.test(h)) ? LEVEL.A : ''), unesco ? 'It is part of a UNESCO World Heritage Site.' : ''].filter(Boolean).join(' ');
  const quarter = QUARTERS[district(x, z)]; if (!quarter) say(`lies in no known quarter: ${district(x, z)}`);
  rows.push({ id, name: meta.name, quarter, x: Math.round(x), z: Math.round(z), text, city: uses.city ? city?.[3] : undefined, item });
}
if (bad.length) { console.error(bad.join('\n')); console.error(`${bad.length} facts without a record`); process.exit(1); }
rows.sort((a, b) => a.quarter.localeCompare(b.quarter, 'ca') || a.name.localeCompare(b.name, 'ca'));
const file = path.join(ROOT, 'public/data/carnet.json'), body = '[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]\n';
if (!process.argv.includes('--check')) fs.writeFileSync(file, body); console.log(`${rows.length} monuments in ${new Set(rows.map(r => r.quarter)).size} quarters, every fact found in its record, ${(body.length / 1024).toFixed(0)} kB`);
