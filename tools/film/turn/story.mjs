import cut from '../../score2.cut.json' with { type: 'json' };
const me = cut.shots.find(s => s.id === 'turn'), sec = beats => beats * cut.beat;
export const FPS = 60, LEN = sec(me.beats), TAPS = me.taps.map(sec), PLAY = sec(me.cues.play);
const POSE = { bow: 0, neck: 0, nod: 0, side: 0, reach: 0, tip: 0, x: 0, y: 0, z: 0, yaw: 0 };
export const SCENE = { size: .84, keys: [[.0699, .0151, -.002], [.0556, .0151, .017], [-.0965, .0151, .017], [-.0062, .0151, -.002]] };
const afar = { ...POSE, x: -.222, y: -.0012, z: -.038, yaw: 106 }, rest = { ...POSE, y: .0133 };
const feet = [{ x: -.082, z: .004, yaw: 93 }, { x: -.082, z: .004, yaw: 97 }, { x: -.240, y: -.0012, z: .026, yaw: 86 }, { x: -.176, y: -.0012, z: .026, yaw: 81 }];
export const stances = feet.map((p, i) => ({ ...rest, bow: i === 3 ? .78 : .66, neck: .95, nod: .34, reach: i === 3 ? 1.6 : 1, ...p }));
const ready = feet.map(p => ({ ...rest, bow: .53, neck: .75, nod: .4, reach: .5, ...p }));
const [P, L, A, Y] = TAPS, CUT = L + .15;
export const view = t => t < CUT - 1e-6 ? 1 : t < PLAY - 1e-6 ? 2 : 0;
const held = [4, 2, 2, 6].map(frames => frames / FPS);
const smooth = u => u * u * (3 - 2 * u);
const descend = u => u * u * (2 - u);
const lead = { nod: .55, side: .55, neck: -.35, bow: -.35 };
const swing = u => u >= 1 ? 1 : 1 - Math.exp(-5 * u) * Math.cos(4.6 * u) * (1 - u ** 3);

export function choreography(strikes) {
  const stroke = (i, down, up, back) => [
    [TAPS[i] - down / FPS, down / FPS, strikes[i], descend],
    [TAPS[i] + held[i], up / FPS, back, smooth],
  ];
  const y = { ...strikes[3], bow: strikes[3].bow - .10, neck: strikes[3].neck - .12, nod: strikes[3].nod + .09, reach: strikes[3].reach - .36 };
  const typing = [proud, [
    [-9, .1, { ...ready[0], bow: .55, side: .10, tip: .26 }],
    [P - .28, .10, ready[0]],
    ...stroke(0, 8, 8, ready[0]),
    [P + .30, .10, { ...ready[1], tip: -.16 }],
    ...stroke(1, 7, 6, ready[1]),
  ], [
    [-9, .1, ready[2]],
    ...stroke(2, 7, 5, ready[2]),
    [A + 4 / FPS, 9 / FPS, y, smooth],
    ...stroke(3, 6, 8, y),
    [Y + .33, .10, { ...y, bow: y.bow - .035, neck: y.neck - .05, side: .30, tip: .16 }],
  ]];
  return t => {
    const v = view(t), q = { ...(v ? rest : afar) };
    for (const [start, duration, to, peck] of typing[v]) {
      const u = Math.min(1, (t - start) / duration);
      if (u <= 0) break;
      for (const f in q) {
        const k = peck ? peck(u + (lead[f] ?? 0) * u * (1 - u)) : swing((t - start) / (1.6 * duration));
        q[f] += (to[f] - q[f]) * k;
      }
    }
    return q;
  };
}

const proud = [
  [-9, .1, { side: .10, bow: .02, neck: .34, nod: .02 }],
  [.34, .10, { side: .50, bow: -.24, neck: -.05, nod: .26, reach: .5 }],
  [.92, .09, { side: .38, bow: -.21, neck: .04, nod: .18, tip: -.20 }],
  [1.62, .11, { side: -.60, bow: -.20, neck: .02, nod: .20, tip: .10 }],
  [2.42, .09, { side: -.70, bow: -.20, neck: 0, nod: .18, tip: -.12 }],
  [3.10, .10, { side: .30, bow: -.22, neck: 0, nod: .20, tip: 0 }],
].map(([t, d, to]) => [t + PLAY - .3, d, { ...afar, ...to }]);
export const keys = t => TAPS.map((tap, i) => {
  const phase = (from, duration) => smooth(Math.min(1, Math.max(0, (t - tap - from) / duration)));
  return [phase(-1 / FPS, 1 / FPS) - phase(held[i], .06), t < tap - 1e-6 ? 0 : 1 - .40 * phase(.08, .20)];
});
