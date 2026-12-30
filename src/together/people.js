export const PEOPLE = [
  { id: 'nerina', is: 'Short brown hair', cut: '', top: ['jacket', 0], bottom: ['jeans', 0], shoes: ['trainers', 0], helmet: 0 },
  { id: 'm12', is: 'Close-cropped hair', cut: 'm', top: ['jumper', 3], bottom: ['wide', 3], shoes: ['boots', 6], helmet: 0, ease: { browInnerUp: .3, browDownLeft: -.4, browDownRight: -.4, mouthSmileLeft: .3, mouthSmileRight: .25 } },
  { id: 'fp2', is: 'Big curls and earrings', cut: '', skin: 0xbf7f58, top: ['tee', 1], bottom: ['jeans', 1], shoes: ['hightops', 1], helmet: 0 },
  { id: 'hilario', is: 'Glasses and a short beard', cut: 'm', top: ['jacket', 4], bottom: ['jeans', 2], shoes: ['trainers', 0], helmet: 1 },
  { id: 'sf2', is: 'Brown hair, tied', cut: '', top: ['stripes', 3], bottom: ['wide', 4], shoes: ['trainers', 0], helmet: 0 },
  { id: 'sm3', is: 'Dreadlocks', cut: 'm', skin: 0xa66e4a, top: ['tee', 0], bottom: ['shorts', 4], shoes: ['hightops', 2], helmet: 0 },
  { id: 'bf1', is: 'Dark hair, pinned up', cut: '', skin: 0xa86f48, top: ['jumper', 6], bottom: ['jeans', 1], shoes: ['trainers', 7], helmet: 0 },
  { id: 'm05', is: 'Grey beard', cut: 'm', top: ['jacket', 2], bottom: ['wide', 6], shoes: ['boots', 1], helmet: 1 },
  { id: 'f12', is: 'Fringe and ponytail', cut: '', top: ['stripes', 1], bottom: ['jeans', 2], shoes: ['boots', 1], helmet: 0 },
  { id: 'm10', is: 'Dark hair, swept up', cut: 'm', top: ['stripes', 7], bottom: ['shorts', 0], shoes: ['trainers', 3], helmet: 0 },
  { id: 'f02', is: 'Long ponytail', cut: '', top: ['jacket', 3], bottom: ['wide', 3], shoes: ['hightops', 0], helmet: 4 },
  { id: 'bm6', is: 'Short dark hair', cut: 'm', top: ['tee', 5], bottom: ['jeans', 0], shoes: ['trainers', 1], helmet: 0 },
];
export const TOPS = [['jacket', 'Jacket'], ['jumper', 'Jumper'], ['stripes', 'Striped jumper'], ['tee', 'T-shirt'], ['raincoat', 'Raincoat']];
export const BOTTOMS = [['jeans', 'Jeans'], ['wide', 'Wide trousers'], ['shorts', 'Shorts'], ['skirt', 'Skirt']];
export const SHOES = [['trainers', 'Trainers'], ['hightops', 'High-tops'], ['boots', 'Boots'], ['espadrilles', 'Espadrilles']];
export const TOP_COLOURS = [['Lagoon', 0x1f8279], ['Ochre', 0xb98a2e], ['Brick', 0x8a3f3a], ['Violet', 0x5a4a8c], ['Slate blue', 0x4a7f9c], ['Cream', 0xeae0c6], ['Rose', 0xc98a94], ['Plum', 0x2f2433]];
export const BOTTOM_COLOURS = [['Aubergine', 0x41355c], ['Lavender', 0x9a8fc0], ['Plum', 0x2b2530], ['Teal', 0x3f7f78], ['Clay', 0x7a4a42], ['Ochre', 0x94742f], ['Mauve', 0x8f8494], ['Cream', 0xe0d6bb]];
export const SHOE_COLOURS = [['Cream', 0xeae2cc], ['Plum', 0x2a242d], ['Ochre', 0xb98a2e], ['Violet', 0x5a4a8c], ['Brick', 0x7d3d38], ['Lagoon', 0x1f8279], ['Slate', 0x5c6f7d], ['Rose', 0xc98a94]];
export const CLOTHES = [['top', 'Top', TOPS, TOP_COLOURS], ['bottom', 'Bottoms', BOTTOMS, BOTTOM_COLOURS], ['shoes', 'Shoes', SHOES, SHOE_COLOURS]];
/** Is this a thing to wear? pair: [style, place of the colour]; key as in CLOTHES. */
export const wearable = (key, pair) => { const c = CLOTHES.find(q => q[0] === key); return Array.isArray(pair) && c[2].some(q => q[0] === pair[0]) && Number.isInteger(pair[1]) && pair[1] >= 0 && pair[1] < c[3].length; };
/** The first is none at all. */
export const HELMETS = [['No helmet', null], ['Cream', 0xeee6d0], ['Plum', 0x2c2630], ['Ochre', 0xc2902f], ['Violet', 0x65539a], ['Lagoon', 0x2a9186], ['Rose', 0xd7a0a8]];
export const personOf = id => PEOPLE.find(p => p.id === id) || PEOPLE[0];

export function packLook({ person, helmet, top, bottom, shoes }) {
  const part = (styles, [id, colour]) => (styles.findIndex(([s]) => s === id) << 3) | colour;
  const bits = PEOPLE.findIndex(p => p.id === person) | helmet << 4 | part(TOPS, top) << 7 | part(BOTTOMS, bottom) << 13 | part(SHOES, shoes) << 18;
  return btoa(String.fromCharCode(bits & 255, bits >> 8 & 255, bits >> 16));
}

export function unpackLook(code) {
  if (typeof code !== 'string' || !/^[a-zA-Z0-9+/]{4}$/.test(code)) return null;
  const data = atob(code), bits = data.charCodeAt(0) | data.charCodeAt(1) << 8 | data.charCodeAt(2) << 16;
  const person = PEOPLE[bits & 15]?.id, helmet = bits >> 4 & 7, top = TOPS[bits >> 10 & 7], bottom = BOTTOMS[bits >> 16 & 3], shoes = SHOES[bits >> 21];
  if (!person || !HELMETS[helmet] || !top || !bottom || !shoes) return null;
  return { person, helmet, top: [top[0], bits >> 7 & 7], bottom: [bottom[0], bits >> 13 & 7], shoes: [shoes[0], bits >> 18 & 7] };
}
