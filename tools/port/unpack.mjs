import fs from 'node:fs';

const TYPES = { float32: Float32Array, uint32: Uint32Array, int32: Int32Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array };

/** Reads a pack of the city's data outside the browser: its head, and its number lists by name. */
export function unpack(file) {
  const bytes = Buffer.concat(JSON.parse(fs.readFileSync(file, 'utf8')).map(part => Buffer.from(part, 'base64')));
  const start = 8 + bytes.readUInt32LE(4), { sections, ...head } = JSON.parse(bytes.subarray(8, start).toString());
  const get = name => {
    const [type, at, count] = sections[name], Type = TYPES[type], from = bytes.byteOffset + start + at;
    return new Type(bytes.buffer.slice(from, from + count * Type.BYTES_PER_ELEMENT));
  };
  return { head, get, names: Object.keys(sections) };
}
