// Makes a built copy ready for this host: its headers and redirects, and a word in the page that there are rooms and a visitor counter here, without which the game never asks for them. node deploy/stamp.mjs <folder>
import fs from 'node:fs'; import path from 'node:path';
export function stamp(folder) { for (const name of ['headers', 'redirects']) fs.copyFileSync(path.join(import.meta.dirname, `${name}.txt`), path.join(folder, `_${name}`)); const f = path.join(folder, 'index.html'), h = fs.readFileSync(f, 'utf8'); if (!h.includes('<meta name="rooms">')) fs.writeFileSync(f, h.replace('<head>', '<head><meta name="rooms"><meta name="counter">')); }
if (process.argv[1] === import.meta.filename) stamp(path.resolve(process.argv[2]));
