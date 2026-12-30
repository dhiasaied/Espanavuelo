import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { privateHeads, privateNames, publicPortraits } from './open.mjs';
const D = path.resolve(process.argv[2] || 'dist'), names = await privateNames();
const missingNames = new Set([...publicPortraits.values()].map(p => p.name)), missingHeads = new Set(publicPortraits.keys());
const bad = [/100\.95\.236\.104/, /tail[0-9a-f]{4,}\.ts\.net/, /jans-(agent|mac)/i, /sk_[a-f0-9]{20,}/, /ELEVENLABS_API/, /fonts\.(googleapis|gstatic)/]; let n = 0, big = 0, sum = 0; const hits = [];
for (const f of fs.readdirSync(D, { recursive: true })) { const p = path.join(D, f), st = fs.statSync(p); if (!st.isFile()) continue; n++; sum += st.size; big = Math.max(big, st.size); if (privateHeads.some(c => path.basename(f).startsWith(c + '.'))) hits.push(f + ': a private portrait');
  if (st.size && path.basename(path.dirname(f)) === 'heads' && f.endsWith('.bin')) missingHeads.delete(path.basename(f, '.bin'));
  let b = fs.readFileSync(p); if (b[0] === 0x1f && b[1] === 0x8b) b = zlib.gunzipSync(b); if (!/\.(z|js|css|html|json|txt|svg)$/.test(f)) continue; const t = b.toString('utf8');
  if (f.endsWith('.js')) for (const name of missingNames) if (t.includes(name)) missingNames.delete(name);
  for (const w of names) if (t.includes(w)) hits.push(`${f}: ${w}`); for (const r of bad) { const m = r.exec(t); if (m) hits.push(`${f}: ${t.slice(Math.max(0, m.index - 40), m.index + 60).replace(/\s+/g, ' ')}`); } }
for (const name of missingNames) hits.push(`Missing public interviewer: ${name}`);
for (const id of missingHeads) hits.push(`Missing public portrait: ${id}.bin`);
console.log(n, 'files,', (sum / 1e6).toFixed(0), 'MB, largest', (big / 1e6).toFixed(1), 'MB;', names.size, 'private names checked;', hits.length, 'hits'); for (const h of hits.slice(0, 30)) console.log('  ', h.slice(0, 220)); process.exit(hits.length ? 1 : 0);
