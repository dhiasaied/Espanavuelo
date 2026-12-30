// WALK, the first picture of `way`: out of the metro at Arc de Triomf, a sole on the next step at every beat, the coat swinging, the low sun over the edge of the stairs.
// r: metres to the right of the flight, f: metres up the way from its foot, as he goes.
const AT = [926, -410], YAW = 206, A = YAW * Math.PI / 180, to = (r, y, f) => [AT[0] + Math.cos(A) * r + Math.sin(A) * f, y, AT[1] + Math.sin(A) * r - Math.cos(A) * f];
export default {
  id: 'way_walk', file: 'way_walk', beats: 4, time: [[0, 'gold']], sun: { az: 229, el: 33 }, ev: .1, take: 3, traffic: .3, centre: AT, empty: [[AT[0], AT[1], 9, 'people', 1]],
  build: [['grade', { con: 1.6, sat: 1.16, cool: 1.4, warm: .9, bloom: .05, key: .4 }], ['mouth', { at: AT, yaw: YAW, T: .6, n: 3, side: -.1, wind: .5 }]],
  cam: { f: 0, close: .05, hand: .25, keys: [{ t: 0, p: to(.36, .50, -.10), look: to(-.06, 1.12, 2), mm: 21 }, { t: 2.4, p: to(.34, .98, .96), look: to(-.06, 1.72, 3.2), mm: 21 }] },
};
