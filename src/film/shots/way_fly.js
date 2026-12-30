// FLY, the third picture of `way`: the pigeon spreads its wings before the towers of the Sagrada Familia. It goes on where the next shot begins.
const B = .6;
export const FLY = {
  id: 'way_fly', file: 'way_fly', beats: 4, sea: 1, time: [[0, 'gold']], sun: { az: 226, el: 13 }, ev: .25, take: 3, clear: false, traffic: .5, haze: .62,
  build: [['grade', { con: 1.6, sat: 1.18, cool: 1.4, warm: .9, bloom: .05, key: .36 }]],
  lead: { who: 'pigeon', sea: 1, rate: 2 / B, size: 1, flap: [[0, .8], [2.4, 1]],
    ways: [{ air: [[0, [422, 92, -1696]], [1.2, [415, 95, -1710]], [2.4, [405, 101, -1725]]] }] },
  cam: { sea: 1, f: 0, close: .05, hand: .15, keys: [{ t: 0, on: 'lead', p: [.44, .24, -1.32], look: [-.04, .12, 1.4], mm: 27 }, { t: 1.7, on: 'lead', p: [.36, .18, -1.18], look: [-.04, .12, 1.4], mm: 27 }, { t: 2.4, on: 'lead', p: [.22, .34, -.98], look: [-.10, .16, 2.4], mm: 24 }] },
};
/** The same flight, the pigeon white on black: the mask with which it crosses the line of its panel. */
export const BIRD = { ...FLY, id: 'way_bird', ev: 0, build: [['grade', { con: 1, sat: 1, cool: 0, warm: 0, bloom: 0, key: 1 }], ['matte']] };
export default FLY;
