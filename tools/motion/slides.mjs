import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Measure heel or ball travel in the floor's frame, not travel with a train or belt. The old build has no contact flags; estimate those intervals from height and speed. */
export function travel(frames, estimate = !frames[0]?.held) {
  const steps = [];
  for (const k of [0, 1]) {
    let distance = 0, count = 0;
    function close() {
      if (count >= (estimate ? 4 : 1)) steps.push(distance * 100);
      distance = count = 0;
    }
    for (let i = 1; i < frames.length; i++) {
      const a = frames[i - 1], b = frames[i], p = a.feet[k], q = b.feet[k];
      const o = q[1] <= q[4] ? 0 : 3, went = Math.hypot(q[o] - p[o], q[o + 2] - p[o + 2]);
      const standing = estimate
        ? !a.air && !b.air && q[o + 1] - b.y <= .01 && p[o + 1] - a.y <= .01 && went * 60 <= Math.max(.5, Math.abs(b.v) * .6)
        : a.held[k] && b.held[k];
      if (!standing || a.act || b.act || a.car !== b.car) { close(); continue; }
      distance += went;
      count++;
    }
    close();
  }
  return steps.sort((a, b) => a - b);
}

export function slides(frames) {
  const d = travel(frames), how = frames[0]?.held ? 'held' : 'estimated';
  return d.length ? `${d.length} ${how} contacts: median ${d[d.length >> 1].toFixed(2)} cm, max ${d.at(-1).toFixed(2)} cm` : 'no contacts';
}

/** Largest second difference of a landmark in the character's own frame, in cm at 60 fps. */
export function jumps(frames) {
  let most = 0, at = 0;
  for (let i = 2; i < frames.length; i++) {
    frames[i].pts?.forEach((p, k) => {
      const a = frames[i - 2].pts[k], b = frames[i - 1].pts[k];
      const d = Math.hypot(...p.map((v, j) => v - 2 * b[j] + a[j])) * 100;
      if (d > most) { most = d; at = i; }
    });
  }
  return `largest change ${most.toFixed(1)} cm at ${(at / 60).toFixed(2)} s`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) for (const file of process.argv.slice(2)) {
  const frames = JSON.parse(fs.readFileSync(file));
  console.log(file.split('/').slice(-2).join('/'), slides(frames), jumps(frames));
}
