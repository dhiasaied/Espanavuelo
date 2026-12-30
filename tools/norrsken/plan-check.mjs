import fs from 'node:fs';
import path from 'node:path';
import { COLUMNS, COURTS, DEEP, ESCAPE, FLOORS, LIFTS, STAIRS, TIP, endAt, reach, toOwn, toWorld } from '../../src/norrsken/plan.js';

const out = path.resolve(process.argv[2] || 'work/norrsken/plan');
fs.mkdirSync(out, { recursive: true });
const poly = (ring, style) => `<polygon points="${ring.map(p => p.join(',')).join(' ')}" ${style}/>`;
const rect = (b, style) => `<rect x="${b.x0}" y="${b.z0}" width="${b.x1 - b.x0}" height="${b.z1 - b.z0}" ${style}/>`;
const text = (x, z, t) => `<text x="${x}" y="${z}" font-size=".5" text-anchor="middle">${t}</text>`;

const meet = (a, b, slack = 0.02) => a.x0 < b.x1 - slack && b.x0 < a.x1 - slack && a.z0 < b.z1 - slack && b.z0 < a.z1 - slack;

let wrong = 0;
const [X, Z] = toWorld(40, 10),
  back = toOwn(X, Z);
if (Math.hypot(back[0] - 40, back[1] - 10) > 1e-6) {
  console.log('the frame does not turn back on itself');
  wrong++;
}
for (const F of Object.values(FLOORS)) {
  const solid = [...F.cores, ...F.boxes, ...F.booths],
    tables = F.desks.map(d => ({ ...reach(d), name: d.name }));
  for (const t of tables)
    for (const s of solid)
      if (meet(t, s)) {
        console.log(`floor ${F.id}: desks ${t.name} stand in ${s.name || s.kind}`);
        wrong++;
      }
  for (const b of [...F.boxes, ...F.booths])
    for (const c of F.cores)
      if (b.kind !== 'core' && meet(b, c, 0.12)) {
        console.log(`floor ${F.id}: ${b.name || b.kind} stands in a core`);
        wrong++;
      }
  tables.forEach((a, i) =>
    tables.slice(i + 1).forEach(b => {
      if (meet(a, b)) {
        console.log(`floor ${F.id}: desks ${a.name} and ${b.name} overlap`);
        wrong++;
      }
    })
  );
  for (const t of tables)
    for (const r of F.rooms)
      if (meet(t, r) && (t.x0 < r.x0 - 0.05 || t.x1 > r.x1 + 0.05 || t.z0 < r.z0 - 0.05 || t.z1 > r.z1 + 0.05)) {
        console.log(`floor ${F.id}: desks ${t.name} stand in the wall of ${r.name}`);
        wrong++;
      }
  for (const t of tables)
    if (t.x1 > endAt(t.z1) || t.z0 < 0 || t.z1 > DEEP) {
      console.log(`floor ${F.id}: desks ${t.name} reach through the outer wall`);
      wrong++;
    }
  const seats = F.desks.reduce((n, d) => n + d.rows * (d.one ? 1 : 2), 0),
    line = 'fill="none" stroke="#333" stroke-width=".08"';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 104 30" width="2080" height="600" font-family="sans-serif"><rect x="-1" y="-1" width="104" height="30" fill="#fff"/>${poly(
    [
      [0, 0],
      [TIP, 0],
      [endAt(DEEP), DEEP],
      [0, DEEP],
    ],
    line
  )}${COURTS.map(c => poly(c.ring, 'fill="#cfe6f5"')).join('')}${F.cores.map(b => rect(b, 'fill="#999"')).join('')}${F.boxes.map(b => rect(b, 'fill="#bbb"')).join('')}${F.rooms.map(b => rect(b, 'fill="#eee3cf" stroke="#333" stroke-width=".08"') + text((b.x0 + b.x1) / 2, b.z0 + 0.8, b.name)).join('')}${F.corner ? poly(F.corner.ring, 'fill="#eee3cf" stroke="#333" stroke-width=".08"') + poly(F.balcony, 'fill="#dfeadf"') : ''}${F.booths.map(b => rect(b, 'fill="#d8a05a"')).join('')}${LIFTS.map(l => rect({ x0: l.x - l.w / 2, x1: l.x + l.w / 2, z0: l.z - l.d / 2, z1: l.z + l.d / 2 }, 'fill="#667"')).join('')}${rect(STAIRS, 'fill="#aab"')}${poly(ESCAPE, 'fill="#aab"')}${poly(F.wash.ring, 'fill="#dde6ea"')}${[
    F.orbit,
    F.hall,
    F.void,
  ]
    .filter(Boolean)
    .map(b => `<path d="M${b.x0} ${b.z0}V${b.z1}A${(b.x1 - b.x0) / 2} ${b.end - b.z1} 0 0 0 ${b.x1} ${b.z1}V${b.z0}Z" fill="#f6d9b0" stroke="#333" stroke-width=".08"/>`)
    .join(
      ''
    )}${tables.map(t => rect(t, 'fill="#fff" stroke="#07c" stroke-width=".06"')).join('')}${F.desks.map(d => text(d.x, d.z, d.name)).join('')}${COLUMNS.map(c => `<circle cx="${c.x}" cy="${c.z}" r="${c.r}" fill="#444"/>`).join('')}</svg>`;
  fs.writeFileSync(path.join(out, `floor-${F.id}.svg`), svg);
  console.log(`floor ${F.id}: ${seats} desks, ${F.rooms.length} rooms, ${F.booths.length} booths${F.guess ? ' (worked out, no plan seen)' : ''}`);
}
console.log(wrong ? `${wrong} mistakes` : 'plan is sound');
process.exitCode = wrong ? 1 : 0;
