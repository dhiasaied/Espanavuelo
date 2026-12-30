export async function platform([x, y, z, turn]) {
  const S = await LDN.below.enter({ station: 'test' });
  if (z === null) {
    const open = () => S.car.doors[0].open;
    for (let i = 0; i < 32 && open(); i++) LDN.step(.25, 1 / 60);
    for (let i = 0; i < 40 && !open(); i++) LDN.step(.25, 1 / 60);
    const e = S.car.matrix.elements;
    z = (e[14] - S.frame.z) * Math.cos(S.frame.yaw) - (e[12] - S.frame.x) * Math.sin(S.frame.yaw);
    if (!open() || Math.abs(z) > 5) throw Error(`No car at the platform: z=${z}`);
  }
  const w = S.world(x, y, z, turn);
  LDN.foot.land(S.floors, w.x, w.z, w.y, w.yaw);
}
export const TAKES = {
  up: { len: 6, wait: 1500, platform: [-4.8, 0, -2.5, 0], keys: [[0, 'w', true]] },
  uprun: { len: 3.5, wait: 1500, platform: [-4.8, 0, -1.5, 0], keys: [[0, 'Shift', true], [0, 'w', true]] },
  down: { len: 6, wait: 1500, platform: [-4.8, 3, -10, Math.PI], keys: [[0, 'w', true]] },
  escalator: { len: 6, wait: 100, platform: [-1, 0, -2.2, 0], keys: [[0, 'w', true], [.7, 'w', false]] },
  hill: { len: 4, at: [41.41222, 2.15345, 330], keys: [[0, 'w', true]] },
  hillrun: { len: 3.5, at: [41.41222, 2.15345, 330], keys: [[0, 'Shift', true], [0, 'w', true]] },
  kerb: { len: 5, setup: async () => { LDN.go(41.39005, 2.16405, 45); await LDN.there(); LDN.foot.land(null, -474.8, -362.6, .12, .2); }, keys: [[0, 'w', true]] },
  walk: { len: 4, keys: [[0, 'w', true]] },
  run: { len: 4, keys: [[0, 'Shift', true], [0, 'w', true]] },
  jog: { len: 4, keys: [[0, 'c'], [0, 'w', true], [3.95, 'c']] },
  temple: { len: 4, setup: async () => { await LDN.below.temple.visit('nativity'); LDN.below.temple.stand(19.5, 0, -Math.PI / 2); }, keys: [[0, 'w', true]] },
  stop: { len: 4.5, keys: [[0, 'Shift', true], [0, 'w', true], [2, 'w', false], [2, 'Shift', false]] },
  stand: { len: 6, keys: [] },
  hop: { len: 2.6, keys: [[.6, 'Space']] },
  leap: { len: 3.4, keys: [[0, 'Shift', true], [0, 'w', true], [1.5, 'Space']] },
  stroll: { len: 3.6, keys: [[0, 'w', true], [1.4, 'Space']] },
  spin: { len: 4, keys: [[.4, 'd', true], [1.6, 'd', false], [2.4, 'a', true], [3, 'a', false]] },
  bend: { len: 4.5, keys: [[0, 'Shift', true], [0, 'w', true], [1.6, 'd', true], [2.6, 'd', false], [3, 'a', true], [3.8, 'a', false]] },
  back: { len: 3.5, keys: [[.2, 's', true], [2.6, 's', false]] },
  tackle: { len: 5, keys: [[0, 'Shift', true], [0, 'w', true], [2.2, 'w', false], [2.2, 'Shift', false]], acts: [[1.5, () => { LDN.foot.play('tackle'); }]] },
  sit: { len: 5, keys: [[0, 'w', true], [1, 'w', false]], acts: [[1.6, () => { LDN.foot.play('sit', { high: .42 }); }], [3.4, () => { LDN.foot.play('rise'); }]] },
  off: { len: 6.5, wait: 2500, setup: () => { LDN.walk.go('bike'); LDN.go(41.3901, 2.18172, 139.7); }, keys: [[3.1, 'w', true], [3.4, 'w', false]], acts: [[.4, () => { LDN.foot.leave('drop'); }], [4, () => { if (!LDN.foot.mount()) throw Error('Could not get back on the bike'); }]] },
  train: { len: 8, wait: 100, platform: [4.4, 0, null, Math.PI / 2], keys: [[.3, 'w', true], [1.5, 'w', false], [6, 'a', true], [6.5, 'a', false], [6.5, 'w', true], [7.2, 'w', false]] },
  puffed: { len: 5, setup: () => { LDN.go(41.3901, 2.18172, 139.7); LDN.foot.wind = 0; }, keys: [] },
  show: { len: 13, keys: [[1, 'w', true], [3.6, 'Shift', true], [6.4, 'Space'], [8.6, 'w', false], [8.6, 'Shift', false], [10.2, 'Space']] },
};
