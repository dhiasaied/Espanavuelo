import fs from 'node:fs';
import path from 'node:path';

/**
 * Writes sounds of the game as files: node tools/port/cooked.mjs folder waves gull0 ...
 * Every sound of src/sound/cook.js is made in code, so nothing is loaded. Files are 32 bit floats at the sound's own rate.
 */
globalThis.self = globalThis;
const { RECIPES } = await import('../../src/sound/cook.js');
const [folder, ...names] = process.argv.slice(2);
fs.mkdirSync(folder, { recursive: true });
for (const name of names) {
  const recipe = RECIPES[name]();
  let step;
  do step = recipe.next(); while (!step.done);
  const { ch, sr } = step.value, count = ch[0].length, width = ch.length, bytes = Buffer.alloc(44 + count * width * 4);
  bytes.write('RIFF', 0); bytes.writeUInt32LE(36 + count * width * 4, 4); bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(3, 20); bytes.writeUInt16LE(width, 22);
  bytes.writeUInt32LE(sr, 24); bytes.writeUInt32LE(sr * width * 4, 28); bytes.writeUInt16LE(width * 4, 32); bytes.writeUInt16LE(32, 34);
  bytes.write('data', 36); bytes.writeUInt32LE(count * width * 4, 40);
  for (let i = 0; i < count; i++) for (let c = 0; c < width; c++) bytes.writeFloatLE(ch[c][i], 44 + (i * width + c) * 4);
  fs.writeFileSync(path.join(folder, name + '.wav'), bytes);
}
