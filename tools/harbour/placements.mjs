import fs from 'node:fs';
import { fleet } from '../../src/harbour/ships/fleet.js';

const path = 'public/data/harbour/';
const { berths } = JSON.parse(fs.readFileSync(path + 'layout.json'));
const { made, vessels } = JSON.parse(fs.readFileSync(path + 'fleet.json'));
const calls = [
  ['wtc-sud', 'cruise-luxury'], ['wtc-est', 'mooring-launch'],
  ['sant-bertran-1', 'ferry-balearic'], ['ponent-nord', 'ferry-italy'],
  ['costa', 'ferry-italy'],
  ['adossat-a', 'cruise-large'], ['adossat-b', 'cruise-luxury'],
  ['adossat-d', 'cruise-large'], ['adossat-e', 'costa-toscana'],
  ['adossat-f', 'hypatia-de-alejandria'], ['adossat-h', 'msc-world-europa'],
  ['contradic', 'bulk-carrier'], ['alvarez', 'container-feeder'],
  ['sud-1', 'container-feeder'], ['sud-2', 'container-300'], ['sud-3', 'container-300'],
  ['alvarez-bulk', 'bulk-carrier'], ['princep-1', 'car-carrier'], ['princep-3', 'car-carrier'],
  ['energia-oest', 'product-tanker'], ['energia-nord', 'bunker-barge'], ['energia-est', 'gas-carrier'],
  ['prat-1', 'container-300'], ['prat-2', 'msc-sixin'], ['prat-4', 'container-300'],
];
const round = v => Math.round(v * 100) / 100;
const placements = calls.map(([id, model]) => {
  const b = berths.find(q => q.id === id);
  const [, use, length, beam, draught, height] = fleet.find(q => q[0] === model);
  const loaded = Math.min(draught, b.depth - .8);
  if (b.use !== use || length > b.length || beam > b.beam || loaded <= 0) throw Error(`${id}: ${model} does not fit`);
  const angle = b.bearing * Math.PI / 180;
  const across = (beam / 2 + (length > 100 ? 1.65 : .55)) * (b.side === 'port' ? 1 : -1);
  const x = round(b.x + across * Math.cos(angle));
  const z = round(b.z + across * Math.sin(angle));
  const ship = vessels.find(v => v.id === model);
  if (ship && (ship.berth !== id || !ship.observed || !ship.sources.length)) throw Error(`${id}: unsupported placement for ${ship.name}`);
  return { id, berth: id, model, verified: !!ship, observation: ship?.observed ?? null, x, z, bearing: b.bearing, length, beam, draught: round(loaded), height, use, side: b.side };
});
fs.writeFileSync(path + 'placements.json', JSON.stringify({ snapshot: made, placements }, null, 2) + '\n');
