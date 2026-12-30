// Several number lists in one squeezed file; src/people/head/mesh.js reads them.
import zlib from 'node:zlib';
const KIND = { Uint8Array: 'u8', Int8Array: 'i8', Uint16Array: 'u16', Int16Array: 'i16', Uint32Array: 'u32', Float32Array: 'f32' };
export function pack(meta, lists) { const head = { ...meta, lists: [] }, body = []; let at = 0; for (const [name, a] of Object.entries(lists)) { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4; head.lists.push([name, KIND[a.constructor.name], at, a.length]); body.push(b, Buffer.alloc(pad)); at += b.length + pad; } let h = Buffer.from(JSON.stringify(head)); h = Buffer.concat([h, Buffer.alloc((4 - h.length % 4) % 4, 32)]); const n = Buffer.alloc(4); n.writeUInt32LE(h.length); return zlib.deflateRawSync(Buffer.concat([n, h, ...body]), { level: 9 }); }
/** 16 bit numbers as two layers of bytes, which squeeze better */
export const layers = a => { const n = a.length, o = new Uint8Array(n * 2); for (let i = 0; i < n; i++) { const z = (a[i] << 1) ^ (a[i] >> 31); o[i] = z & 255; o[n + i] = z >> 8 & 255; } return o; };
