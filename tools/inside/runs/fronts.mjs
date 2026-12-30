// The two fronts from the street, before anything is built: what one can reach.
export default async t => {
  const r = {};
  for (const [n, z, yaw] of [['nativity', -60, Math.PI], ['passion', 58, 0]]) { await t.street(0, z, yaw); await t.sleep(5000); r[n] = await t.run(async () => { const P = await import('/src/inside/plan.js'), F = LDN.foot, S = LDN.streets, o = P.toOwn(F.pos.x, F.pos.z); return { o, y: F.y, H: F.s.height(F.pos.x, F.pos.z) }; }); await t.pic('front-' + n); await t.run(() => { LDN.hold(true); }); await t.step(14, { go: true }); r[n].walked = await t.run(async () => { const P = await import('/src/inside/plan.js'), F = LDN.foot; return P.toOwn(F.pos.x, F.pos.z); }); await t.run(() => { LDN.bike.camPitch = .3; LDN.I.looking = true; }); await t.pic('front-' + n + '-near'); }
  return r;
};
