/**
 * Compares the files in public/data/art with src/art/manifest.js and with the numbers the game rides by. Needs no Blender and no browser.
 *   node tools/art/check.mjs
 * A model of the course must be as high as its profile in src/play/course-kinds.js wherever a wheel can stand, or the bike would float or sink in.
 */
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp'; import * as THREE from 'three';
globalThis.self ??= globalThis;
const { ROOT } = await import('../serve.mjs'), { KITS, BUDGET, SURFACES, SHEETS } = await import('../../src/art/manifest.js'), { KINDS, heightOf } = await import('../../src/play/course-kinds.js'), { LYING } = await import('../../src/pigeon/food.js'), { HELD } = await import('../../src/pigeon/held.js'), { things } = await import('../../src/people/things.js'), { loadArt, pieces } = await import('../../src/art/library.js');

const ART = path.join(ROOT, 'public/data/art'), NEAR = .012, bad = [], cm = v => (v * 100).toFixed(1) + ' cm';
await loadArt(async f => { const b = fs.readFileSync(path.join(ROOT, 'public', f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); });

const box = parts => parts.reduce((b, p) => { p.geometry.computeBoundingBox(); return b.union(p.geometry.boundingBox); }, new THREE.Box3());
for (const [kit, names] of Object.entries(KITS)) for (const name of names) {
  const parts = pieces(kit, name), n = parts.reduce((s, p) => s + p.geometry.index.count / 3, 0); if (n > BUDGET[kit]) bad.push(`${kit}/${name}: ${n} triangles, at most ${BUDGET[kit]}`);
  for (const p of parts) if (!SURFACES[p.surface]) bad.push(`${kit}/${name}: no surface "${p.surface}" in the manifest`);
}

/** Height of the topmost triangle over x, z. */
function top(meshes, x, z) { const ray = new THREE.Raycaster(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0)), hit = ray.intersectObjects(meshes)[0]; return hit ? hit.point.y : null; }
for (const [name, { L, W, P }] of Object.entries(KINDS)) {
  const parts = pieces('course', name), meshes = parts.map(p => new THREE.Mesh(p.geometry)), b = box(parts); let n = 0, off = 0, worst = 0;
  if (Math.abs(b.max.z - b.min.z - L) > .06 || Math.abs(b.max.x - b.min.x - W) > .06) bad.push(`course/${name}: ${cm(b.max.z - b.min.z)} x ${cm(b.max.x - b.min.x)}, but the ride counts on ${cm(L)} x ${cm(W)}`);
  for (let i = 0; i < 160; i++) for (let j = 0; j < 24; j++) {
    const s = ((i + .5) / 160 - .5) * L, x = ((j + .5) / 24 - .5) * W; if (P.some(([a], k) => k && P[k - 1][0] === a && Math.abs(s - a) < .03)) continue;
    const h = top(meshes, x, -s), gap = h === null ? Infinity : Math.abs(h - heightOf(P, s)); n++; if (gap > NEAR) off++; if (gap < 1) worst = Math.max(worst, gap); else bad.push(`course/${name}: a hole at ${s.toFixed(2)}, ${x.toFixed(2)}`);
  }
  console.log(`course/${name}: ${n} places, ${off} further than ${cm(NEAR)} from the profile, at most ${cm(worst)}`); if (off > n * .03) bad.push(`course/${name}: ${off} of ${n} places do not follow the height profile`);
}

for (const id of Object.keys(LYING)) { const b = box(pieces('food', id)); if (Math.abs(b.min.y) > .006) bad.push(`food/${id}: its lowest point is ${cm(b.min.y)} above the ground`); }
for (const id of Object.keys(HELD)) { const b = box(pieces('food', id)); if (!b.clone().expandByScalar(.02).containsPoint(new THREE.Vector3())) bad.push(`food/${id}: the hand at the origin does not touch it`); if (b.getSize(new THREE.Vector3()).length() > .35) bad.push(`food/${id}: too big for a hand`); }

const PATCHES = 256;
/** The crowd takes the colours of everything people hold from 256 flat patches, one for a whole triangle (src/people/crowd.js). One colour too many would repaint somebody else's phone. */
function heldColours() {
  const colours = new Set(); let mixed = 0;
  for (const t of things()) { const C = t.geo.attributes.color.array, I = t.geo.index.array, at = i => [0, 1, 2].map(k => Math.round(C[i * 3 + k] * 255)).join() + t.tint(i); for (let i = 0; i < I.length; i += 3) { const a = at(I[i]); colours.add(a); if (at(I[i + 1]) !== a || at(I[i + 2]) !== a) mixed++; } }
  return { count: colours.size, mixed };
}
const held = heldColours(); console.log(`what people hold: ${held.count} colours of ${PATCHES}`);
if (held.count > PATCHES) bad.push(`what people hold needs ${held.count} colours, the crowd has room for ${PATCHES}: lower SHADES in tools/art/models/food.py`); if (held.mixed) bad.push(`what people hold has ${held.mixed} triangles of more than one colour`);

const picture = async (file, w, h) => { const f = path.join(ART, file); if (!fs.existsSync(f)) return bad.push(`${file} is missing`); const m = await sharp(f).metadata(); if (m.width !== w || m.height !== h) bad.push(`${file}: ${m.width} x ${m.height} dots, the manifest says ${w} x ${h}`); };
for (const [name, s] of Object.entries(SURFACES)) for (const map of s.maps) await picture(`textures/${name}/${map}.webp`, s.size, s.size);
for (const [name, s] of Object.entries(SHEETS)) await picture(`sprites/${name}.webp`, s.cols * s.size, s.rows * s.size);

const kb = fs.readdirSync(ART, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).reduce((s, e) => s + fs.statSync(path.join(e.parentPath, e.name)).size, 0) / 1024;
console.log(`${Object.values(KITS).flat().length} models, ${Object.values(SURFACES).filter(s => s.maps.length).length} textured surfaces, ${Object.keys(SHEETS).length} sprite sheets, ${Math.round(kb)} KB`);
if (bad.length) { console.error('\n' + bad.join('\n')); process.exit(1); } console.log('all well');
