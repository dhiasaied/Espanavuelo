import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../serve.mjs';

export const DIR = path.join(ROOT, 'public/data/cells'),
  CELL = 512;
const TYPES = { float32: Float32Array, uint32: Uint32Array, int32: Int32Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array };

/** A cell of the map as { head, S }: S holds its sections by name, as typed arrays. */
export function read(file) {
  const b = Buffer.concat(JSON.parse(fs.readFileSync(file, 'utf8')).map(s => Buffer.from(s, 'base64'))),
    from = 8 + b.readUInt32LE(4),
    { sections, ...head } = JSON.parse(b.subarray(8, from).toString()),
    S = {};
  for (const [k, [type, at, n]] of Object.entries(sections)) {
    const start = b.byteOffset + from + at;
    S[k] = new TYPES[type](b.buffer.slice(start, start + n * TYPES[type].BYTES_PER_ELEMENT));
  }
  return { head, S };
}
/** Writes a cell back in the format of tools/build_map.py. */
export function write(file, head, S) {
  const sections = {},
    parts = [];
  let n = 0;
  for (const [k, a] of Object.entries(S)) {
    const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength),
      pad = -b.length & 3;
    sections[k] = [Object.keys(TYPES).find(t => a instanceof TYPES[t]), n, a.length];
    parts.push(b, Buffer.alloc(pad));
    n += b.length + pad;
  }
  let h = JSON.stringify({ ...head, sections });
  while ((8 + Buffer.byteLength(h)) % 8) h += ' ';
  const top = Buffer.alloc(8);
  top.write('LDN1', 0, 'latin1');
  top.writeUInt32LE(Buffer.byteLength(h), 4);
  fs.writeFileSync(file, JSON.stringify([Buffer.concat([top, Buffer.from(h), ...parts]).toString('base64')]));
}
