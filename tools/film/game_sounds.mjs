import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

globalThis.self ??= globalThis;
const { RECIPES } = await import('../../src/sound/cook.js'), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** One sound of the game as a file of 32 bit numbers, one or two channels. Loops join up at their ends. */
function wav(file, rate, channels) {
  const n = channels[0].length, k = channels.length, b = Buffer.alloc(44 + n * k * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * k * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(k, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * k * 4, 28); b.writeUInt16LE(k * 4, 32); b.writeUInt16LE(32, 34); b.write('data', 36); b.writeUInt32LE(n * k * 4, 40);
  for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) b.writeFloatLE(channels[c][i], 44 + (i * k + c) * 4);
  fs.writeFileSync(file, b);
}

/** node tools/film/game_sounds.mjs <folder> <name> ...: works out sounds of src/sound/cook.js and writes them as <folder>/<name>.wav, for the soundtrack of a film. */
const [folder, ...names] = process.argv.slice(2), out = path.resolve(root, folder); fs.mkdirSync(out, { recursive: true });
for (const name of names) {
  const make = RECIPES[name]; if (!make) throw new Error(`no sound "${name}" in src/sound/cook.js`); const work = make(); let q; do q = work.next(); while (!q.done);
  const { sr, ch } = q.value; wav(path.join(out, name + '.wav'), sr, ch); console.log(name, sr, ch.length, (ch[0].length / sr).toFixed(2) + ' s');
}
