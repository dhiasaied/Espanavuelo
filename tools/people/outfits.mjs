import { finishCloth } from './textiles.mjs';
import { garment } from './mhclo.mjs';
import { collection } from './collection.mjs';
import { cut } from './patterns.mjs';

async function lower(p, k, name) {
  if (!name) return [];
  if (name === 'brief') return k.bikiniBottom(p, { rise: .105, full: .9 });
  if (name === 'pencil') return k.skirt(p, { long: p.knee + .02, flare: .05, fab: 'wool' });
  if (name === 'pleats') return k.skirt(p, { long: p.knee - .045, flare: .145, wave: .014 });
  const block = cut(name, 'bottom');
  if (block) return k.trousers(p, block);
  const jeans = ['denim', 'washed', 'cutoffs', 'embroidered'].includes(name);
  return garment(p, name, 'bottom', { original: jeans, fab: jeans ? 'denim' : 'plain' });
}

function layers(p, k, name) {
  const vest = name === 'vest', casual = name === 'overshirt';
  const inner = k.top(p, { sleeve: casual ? .7 : 1.79, shirt: !casual, fit: .75, hemAt: .12 });
  const outer = k.top(p, { slot: 'jacket', open: 1, sleeveless: vest, hemAt: vest ? .075 : .06, layer: .005,
    fit: 1.05, lapel: casual || vest ? 0 : .065, vfront: vest ? .09 : .065, pockets: 'flap',
    buttons: [p.waist + .1, p.waist], fab: casual ? 'denim' : 'wool' });
  return [inner, casual ? null : k.collar(p, inner, { gap: .27 }), outer, vest ? null : k.collar(p, outer, { gap: casual ? .32 : .8, slot: 'jacket' })];
}

function uniform(p, k, name) {
  const hivis = p.spec.id === 'builder' ? [.98, .5, .08] : [.84, .96, .18];
  const vest = name === 'safetyVest', zip = name === 'safetyZip';
  const shirt = k.top(p, { fit: 1.04, sleeve: vest ? 1.48 : zip ? .68 : name === 'safetyTee' ? .66 : 1.94,
    shirt: vest, slot: vest || zip ? 'top' : 'jacket', hivis: vest || zip ? null : hivis, hemAt: .07 });
  if (!vest && !zip) return [shirt, k.collar(p, shirt, { stand: .016, gap: .22, slot: 'jacket' })];
  return [shirt, k.top(p, { slot: 'jacket', open: 1, layer: .007, fit: 1.18, sleeveless: vest, sleeve: 1.98,
    neck: vest ? 'v' : 'crew', vee: .15, zip: 1, hivis, hemAt: vest ? .095 : .02, buttons: [p.waist + .2] })];
}

async function upper(p, k, name) {
  if (!name) return [];
  if (name === 'wrap') return [k.bikiniBottom(p, { rise: .14, full: .95 }), k.bikiniTop(p, { kind: 'band' })];
  if (name === 'racer') return k.swimsuit(p, { leg: .48, full: .88, back: .12 });
  if (name.startsWith('safety')) return uniform(p, k, name);
  if (['overshirt', 'blazer', 'vest'].includes(name)) return layers(p, k, name);
  if (['maxi', 'coat', 'tunic'].includes(name)) {
    const long = name === 'maxi' ? p.ankle + .13 : name === 'coat' ? p.knee - .09 : p.crotch - .15;
    return k.top(p, { slot: 'jacket', long, sleeve: 1.96, flare: name === 'maxi' ? .16 : .08, fit: 1.3, shirt: name === 'coat' });
  }
  const block = cut(name, 'top');
  if (block) {
    const top = k.top(p, block), style = name.split('/')[0];
    if (top.o.shirt) return [top, k.collar(p, top, { gap: style === 'camp' ? .46 : .25 })];
    if (style === 'hoodie' || style === 'wind') return [top, k.hood(p, top)];
    return top;
  }
  const original = ['tie', 'double', 'tailored', 'sundress', 'cami', 'keyhole', 'midi'].includes(name);
  return garment(p, name, 'top', { original, gap: ['pool', 'scoop'].includes(name) ? .0028 : .004 });
}

const skip = () => [];
const replaced = { top: skip, trousers: skip, skirt: skip, shoes: skip, sandals: skip, collar: skip,
  swimsuit: skip, bikiniBottom: skip, bikiniTop: skip, briefs: skip };

async function change(p, k, index) {
  const [shirt, pants, shoes, print] = collection[p.spec.id][index - 1];
  const feet = !shoes ? [] : ['slide', 'strap'].includes(shoes) ? k.sandals(p, { kind: shoes }) :
    k.shoes(p, shoes === 'high' ? { kind: 'trainer', high: .047 } : { kind: shoes });
  const bottom = await lower(p, k, pants), top = await upper(p, k, shirt);
  for (const piece of [shirt ? top : bottom].flat(9)) if (piece) piece.print = print;
  const accessories = p.spec.wear(p, { ...k, ...replaced });
  return [feet, bottom, top, accessories];
}

const signature = {
  bath_soraya: 'diamonds', bath_wiliria: 'confetti', bath_lisandro: 'chevron', bath_perovic: 'racing',
  beach_beer: 'breton', beach_food: 'windowpane', beach_masseuse: 'cabana', beach_woman: 'tide',
  biker_woman: 'piping', boss_woman: 'windowpane', linen_woman: 'cabana', office_man: 'windowpane',
  office_woman: 'confetti', runner_man: 'chevron', runner_woman: 'piping', skater: 'diamonds',
  student_f: 'petals', student_m: 'breton',
};

export async function dress(p, k, index) {
  const { id } = p.spec;
  const sport = id.startsWith('bath_') || id.startsWith('runner_');
  const pieces = index ? await change(p, k, index) : p.spec.wear(p, k);
  for (const piece of pieces.flat(9)) {
    if (!piece || !['top', 'trousers', 'skirt'].includes(piece.kind)) continue;
    const print = !index && (piece.slot !== 'bottom' || id.startsWith('bath_')) ? signature[id] : piece.print;
    finishCloth(piece, print, sport);
  }
  return pieces;
}
