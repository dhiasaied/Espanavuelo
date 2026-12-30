import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { PEOPLE, HELMETS, CLOTHES, TOPS, BOTTOMS, SHOES, packLook, unpackLook } from '../../src/together/people.js';
import { shape } from '../../src/hero/clothes.js';
import { BONES } from '../../src/hero/rig.js';
import FIRST from '../../src/first.js';

const defaults = { person: 'nerina', top: ['jacket', 0], bottom: ['jeans', 0], shoes: ['trainers', 0], helmet: 0 };
test('a face, helmet and three dyed pieces round trip in three bytes', () => {
  for (const { id: person } of PEOPLE) for (let helmet = 0; helmet < HELMETS.length; helmet++) {
    for (const [part, , styles, colours] of CLOTHES) for (const [style] of styles) for (let i = 0; i < colours.length; i++) {
      const look = { ...defaults, person, helmet, [part]: [style, i] }, code = packLook(look);
      assert.equal(atob(code).length, 3);
      assert.deepEqual(unpackLook(code), look);
    }
  }
  assert.deepEqual(unpackLook('AAAA'), defaults);
  for (const input of ['////', '!!!!', 1345, null, '', 'AAABx', 'DgAA', 'cAAA', 'ABwA', 'AACg']) assert.equal(unpackLook(input), null);
});

test('each cut has a playable and a distant mesh, and only the selected outfit is requested', async () => {
  globalThis.ME = { ...defaults };
  const { me, forMe } = await import('../../src/together/me.js');
  const data = f => new URL('../../public/data/' + f, import.meta.url);
  for (const person of ['nerina', 'm12']) for (const [part, , styles] of CLOTHES) for (const [style] of styles) {
    Object.assign(me, defaults, { person, [part]: [style, 7] });
    const files = forMe(FIRST).filter(f => f.startsWith('wear/'));
    assert.equal(new Set(files).size, 9);
    const cut = person === 'm12' && part !== 'shoes' ? '-m' : '';
    assert.ok(files.includes('wear/' + style + cut + '.webp'));
    for (const f of files) assert.ok(existsSync(data(f)), f);
    const key = (style === 'stripes' ? 'jumper' : style) + cut;
    const mesh = JSON.parse(readFileSync(data('wear/' + key + '.json')));
    assert.ok(mesh.far.t > 0 && mesh.play.t > mesh.far.t, key);
  }
  delete globalThis.ME;
});

test('every combination fits the rider skeleton at both distances', async t => {
  const files = new Map();
  t.mock.method(globalThis, 'fetch', async path => {
    if (!files.has(path)) files.set(path, JSON.parse(readFileSync(new URL('../../public/' + path, import.meta.url))));
    return { ok: true, json: () => files.get(path) };
  });
  for (const cut of ['', '-m']) for (const [top] of TOPS) for (const [bottom] of BOTTOMS) for (const [shoes] of SHOES) {
    const outfit = { top, bottom, shoes };
    const [near, far] = await Promise.all(['play', 'far'].map(level => shape(outfit, cut, level)));
    assert.ok(near.index.count > far.index.count && far.index.count > 0);
    for (const mesh of [near, far]) {
      const { position, skinIndex, skinWeight } = mesh.attributes;
      for (const attr of Object.values(mesh.attributes)) assert.equal(attr.count, position.count);
      assert.ok(mesh.index.array.every(v => v < position.count));
      assert.ok(position.array.every(Number.isFinite));
      assert.ok(skinIndex.array.every(v => v < BONES.length));
      const w = skinWeight.array;
      for (let i = 0; i < w.length; i += 4) assert.equal(w[i] + w[i + 1] + w[i + 2] + w[i + 3], 255);
      mesh.dispose();
    }
  }
});

test('old jacket colours carry over and invalid items revert to the chosen person', async () => {
  const saved = { name: 'Marta', person: 'm12', coat: 6, helmet: 3, bike: 'gold', bottom: ['missing', 0], shoes: ['boots', 90] };
  globalThis.location = { search: '' };
  globalThis.localStorage = { getItem: () => JSON.stringify(saved) };
  const { me } = await import('../../src/together/me.js?legacy');
  assert.deepEqual(me, { person: 'm12', name: 'Marta', own: false, top: ['jacket', 6], bottom: ['wide', 3], shoes: ['boots', 6], helmet: 3 });
  delete globalThis.location;
  delete globalThis.localStorage;
});
