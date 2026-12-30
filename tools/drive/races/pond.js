const soft = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

/** The Plaça dels Voluntaris, where the road bends round a pond and straight on lies its moat. Places here are metres to the right of and along the last straight bit, seen from { x, z, yaw }; LEVEL: how far the water stands below the street. */
export const POND = { x: 2195.1, z: -43.9, yaw: 42.6 / 57.2958 }, LEVEL = -.79;
const WAY = { from: [-2, 34], edge: [-8.52, 61.44], pace: 12.6, hop: 1.7, air: .56 }, KERB = .12;

/** The way of a car that does not take the bend: over the kerb, through the air, into the water, where it bobs. start: second of the world at which it is at `from`, on the road; pace: metres a second; early: seconds before start at which it is taken out of the hands of its pilot. Gives `flight` for a shot, and `place(second)`. */
export function plunge(start, { from = WAY.from, pace = WAY.pace, early = 0 } = {}) {
  const { hop, air } = WAY, edge = Math.hypot(WAY.edge[0] - from[0], WAY.edge[1] - from[1]), DIR = [(WAY.edge[0] - from[0]) / edge, (WAY.edge[1] - from[1]) / edge], leaves = start + edge / pace, wet = leaves + air, down = KERB + hop * air - 4.905 * air * air, rest = LEVEL - .30, fall = (hop - 9.81 * air) * .07; let done = false;
  function place(w) {
    const t = w - leaves, u = w - wet, calm = Math.exp(-Math.max(0, u) * 1.5), m = u < 0 ? (w - start) * pace : edge + air * pace + 1.3 * (1 - Math.exp(-u * 4.2));
    const y = t < 0 ? KERB * soft(-.12, -.02, t) : u < 0 ? KERB + hop * t - 4.905 * t * t : rest + (down - rest) * calm * Math.cos(u * 5.2) + fall * calm * Math.sin(u * 5.2);
    const pitch = t < -.1 ? 0 : u < 0 ? .10 * soft(-.1, .06, t) - .52 * soft(.08, air, t) : -.10 - (.32 * Math.cos(u * 4.1) + .05 * Math.sin(u * 4.1)) * calm - .012 * Math.sin(u * 1.7), roll = u < 0 ? .05 * soft(0, air, t) : .035 + .10 * calm * Math.cos(u * 3.3 + .6) + .014 * Math.sin(u * 1.3), turn = u < 0 ? 0 : .22 * (1 - Math.exp(-u * 1.6));
    const r = from[0] + DIR[0] * m, f = from[1] + DIR[1] * m, fx = Math.sin(POND.yaw), fz = -Math.cos(POND.yaw); return { x: POND.x + fx * f - fz * r, z: POND.z + fz * f + fx * r, y: y + (u > 0 ? .018 * Math.sin(u * 2.1) : 0), pitch, roll, yaw: POND.yaw + Math.atan2(DIR[0], DIR[1]) + turn };
  }
  function flight(stage) {
    const w = stage.world, { splash } = stage; if (w < wet) done = false; if (w < start - early) return null; const q = place(w), s = Math.sin(q.yaw), c = -Math.cos(q.yaw); splash.level.value = LEVEL;
    if (w >= wet && !done) { done = true; const e = place(wet); splash.hit(e.x + s * 1.1, e.z + c * 1.1, [s, c]); }
    if (w > wet + .4) splash.drip(1 / 60, () => { const a = (Math.random() - .5) * 3.6, b = (Math.random() < .5 ? -1 : 1) * .84; return [q.x + s * a - c * b, .55 + Math.random() * .5, q.z + c * a + s * b]; }, 260 * Math.exp(-(w - wet) * .7) + 14);
    return q;
  }
  return { leaves, wet, place, flight };
}
