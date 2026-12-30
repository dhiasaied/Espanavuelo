export const roofs = [
  [-1890.49, 1536.08, 4.5, 32.7],
  [238.59, -1025.16, 4.5, 24.4],
  [1239.8, -1332.21, 17.4, 24.7, [1225, -1332]],
  [1325.35, -1245.9, 4.5, 24.4],
  [1294.48, -1459.99, 20.35, 37.4],
  [-423.98, 810.53, 8.15, 24.2],
  [-801.94, -545.54, 4.5, 20.6],
];

/** Returns a copy with surveyed roof heights. A changed footprint or estimate needs a fresh review. */
export function surveyedHeights(buildings) {
  const h = buildings.get('h').slice(), rings = buildings.get('rings'), ring = buildings.lines('ring');
  const key = (x, z) => `${Math.round(x)},${Math.round(z)}`;
  const byCentre = new Map(roofs.map(row => [key(row[0], row[1]), row]));
  for (let i = 0; i < h.length; i++) {
    const p = ring.of(rings[i]);
    let x = 0, z = 0;
    for (let j = 0; j < p.length; j += 2) { x += p[j]; z += p[j + 1]; }
    x /= p.length / 2; z /= p.length / 2;
    const row = byCentre.get(key(x, z));
    if (row && Math.hypot(x - row[0], z - row[1]) < .02 && Math.abs(h[i] - row[2]) < .01) h[i] = row[3];
  }
  return h;
}
