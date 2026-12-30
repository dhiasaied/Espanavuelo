// Nobody falls out: three minutes on random ways, running, jumping, and then into every corner; and where the camera stands all the while.
export default async t => {
  await t.run(async () => { await LDN.below.temple.visit(); LDN.walk.at = -1; }); await t.sleep(800);
  return t.run(async () => {
    const P = await import('/src/inside/plan.js'), I = LDN.below.temple, F = LDN.foot, pl = I.room.plan, R = { seconds: 0, metres: 0, outside: 0, stone: 0, lost: 0, high: 0, camera: 0, corners: 0, reached: 0, bays: 0, where: [] }, bays = new Set(), K = LDN.K; let last = I.own();
    const look = () => { const o = I.own(), c = LDN.camera.position, q = P.toOwn(c.x, c.z); R.metres += Math.hypot(o[0] - last[0], o[1] - last[1]); last = o; bays.add(Math.round(o[0] / 7.5) + ',' + Math.round(o[1] / 7.5)); if (!I.on) R.lost++; if (!P.within(pl.outline, ...o)) R.outside++; if (pl.columns.some(k => Math.hypot(k.x - o[0], k.z - o[1]) < k.r)) R.stone++; if (Math.abs(F.y - I.y - P.rise(pl, ...o)) > 1.6) R.high++; if (!P.within(pl.outline, ...q) || pl.columns.some(k => Math.hypot(k.x - q[0], k.z - q[1]) < k.r + .04)) { R.camera++; if (R.where.length < 6) R.where.push([...o, ...q].map(v => +v.toFixed(2)).join()); } };
    LDN.hold(true); for (let s = 0; s < 180 / .5; s++) { K.go = Math.random() < .92; K.sprint = Math.random() < .5; K.left = Math.random() < .25; K.right = !K.left && Math.random() < .3; K.brake = !K.go; K.gaze = Math.random() < .12; F.view = Math.random() < .2 ? 0 : 1; if (Math.random() < .1) LDN.act('hop'); for (let i = 0; i < 5; i++) { LDN.step(.1, 1 / 60); look(); } R.seconds += .5; }
    // into every corner of the outline, and against every column
    for (const [x, z] of [...pl.outline, ...pl.columns.map(c => [c.x, c.z])]) { for (const k in K) K[k] = false; const cx = x * .8, cz = z * .8, s = P.free(pl, cx, cz, .4) ? [cx, cz] : [0, 0]; I.stand(...s, Math.atan2(x - s[0], -(z - s[1]))); last = I.own(); K.go = K.sprint = true; for (let i = 0; i < 40; i++) { const o = I.own(); F.yaw = P.turned(Math.atan2(x - o[0], -(z - o[1]))); LDN.step(.1, 1 / 60); look(); } R.corners++; if (Math.hypot(I.own()[0] - x, I.own()[1] - z) < 2.4) R.reached++; }
    for (const k in K) K[k] = false; F.view = 1; LDN.hold(false); R.bays = bays.size; R.metres = Math.round(R.metres); return R;
  });
};
