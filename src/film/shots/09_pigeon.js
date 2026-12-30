// The pigeon's flight: down a street with its own eyes, a churro out of a hand, one drop, a bald head, and Columbus.
// Each piece is a flight of its own on the story's clock (from second 0, 30, 40); the cuts lead from one to the next, and every one of them falls on the beat.
// The street is Consell de Cent, bearing 225, straight into the low sun. s: metres down it, o: to the right.
const st = (s, o = 0) => [-352 - .7071 * s - .7071 * o, -461 + .7071 * s - .7071 * o], up = (s, o, y) => { const [x, z] = st(s, o); return [x, y, z]; }, B = .6, HEAD = [649.69, 57.045, 1242.56];
const EATER = st(32.4, -.05), BALD = st(96, .2), SIDE = 2 * B, SNAP = 2.3 * B, DROP = 3 * B, SPLAT = 4 * B, LAND = 5 * B;
// people on both sides of the street, out for the evening
const WHO = ['tourist_woman', 'office_man', 'student_f', 'dad', 'shopper_woman', 'old_man', 'student_m', 'hijab_woman', 'suit_man', 'office_woman'], walkers = Array.from({ length: 34 }, (_, i) => { const back = i % 3 === 0, s = 4 + i * 3.9 + (i * 7 % 5) * .6, side = i % 2 ? 1 : -1; return { who: WHO[i * 7 % 10], pal: i, at: st(s, side * (3.1 + (i * 11 % 7) * .42)), yaw: back ? 45 : 225, v: .9 + (i * 3 % 5) * .1 }; });
export default {
  id: 'pigeon', file: '09_pigeon', beats: 6, time: [[0, 'gold']], sun: { az: 226, el: 11 }, ev: [[0, .5], [DROP - .01, .5], [DROP, .85], [SPLAT - .01, .85], [SPLAT, .5], [LAND - .01, .5], [LAND, .25]], take: 3, clear: false, centre: st(50), traffic: .5, dogs: 0, haze: .72,
  empty: [[...st(33), 5, 'people', 1], [...st(96), 7, 'people', 1]],
  build: [['grade', { con: [[0, 1.6], [SPLAT - .01, 1.6], [SPLAT, 1.45], [LAND - .01, 1.45], [LAND, 1.6]], sat: [[0, 1.16], [SPLAT - .01, 1.16], [SPLAT, .92], [LAND - .01, .92], [LAND, 1.14]], cool: 1.4, warm: [[0, .9], [SPLAT - .01, .9], [SPLAT, .4], [LAND - .01, .4], [LAND, .9]], bloom: .05, key: [[0, .4], [LAND - .01, .4], [LAND, .52]] }], ['folk', walkers], ['prune', Array.from({ length: 16 }, (_, i) => [...st(-14 + i * 11), 9])], ['players', [
    { id: 'film-churro', head: 'bf1', seed: 6, at: EATER, yaw: 45, look: [[0, up(28, -.6, 1.35)], [SNAP + .08, up(31.8, -.3, 1.6)], [SNAP + .3, up(32.75, -2.1, 2.45)]], R: [[0, 'bite'], [SNAP + .02, 'empty']], L: [[0, 'hang'], [SNAP + .3, 'open']], holds: { thing: 'churros', side: 'R', to: SNAP, size: 1.5 }, brow: [[SNAP, .1], [SNAP + .12, 1.1]], smile: [[0, .4], [SNAP, .4], [SNAP + .15, 0]], squint: 0, blink: [SNAP + .16], jaw: [[0, .1], [SNAP - .02, .55], [SNAP + .12, .75], [SNAP + .6, .3]] },
    { cast: 'm14', seed: 9, at: BALD, yaw: 225, look: [[0, up(140, 3, 2.2)], [SPLAT + .16, up(97.0, .25, 3.0)], [SPLAT + .62, up(100, 1.2, 1.5)]], mood: [[-1, 'politeSmile', .9], [SPLAT, 'disgust', 1.1, .05, .12, .12], [SPLAT + .18, 'surprise', .8, .12]], do: [[SPLAT, 'start']], arms: [[-9, 'hang']], blink: [SPLAT + .01], splash: SPLAT }]],
    ['drop', { from: [...up(77.3, .2, 41.2)], to: [BALD[0], 1.86 + 26.3, BALD[1]], t0: DROP + .04, t1: SPLAT, size: .065 /* seen from the bird's height */ }]],
  lead: { who: 'pigeon', sea: 1, rate: 6.6, size: [[39.9, 1], [39.99, 1.55]], /* on a head of over a metre he would be a speck */ food: [[0, 0], [SNAP, 0], [SNAP + .001, 1], [30.6, 1], [30.61, 0]],
    flap: [[0, .1], [SNAP - .3, .3], [SNAP - .1, 1], [SNAP + .6, 1], [30, .5], [30.6, .3], [40, .5], [40.12, 1], [40.34, 1], [40.42, 0]], fold: [[0, .5], [.8, .3], [1.1, 0], [30, 0]], brake: [[0, 0], [SNAP - .2, 0], [SNAP, .7], [SNAP + .2, 0], [40, .3], [40.12, 1], [40.3, 1], [40.4, 0]], fan: [[0, 0], [SNAP - .2, 0], [SNAP, .8], [SNAP + .3, .3], [40, .4], [40.15, 1], [40.42, 0]], sits: [[40, 0], [40.36, 0], [40.361, 1]], watch: [[40.3, [0, 0]], [40.5, [0, .1]], [40.62, [-.9, .05]], [41.5, [-.9, .05]]], tall: [[40.4, 0], [40.6, 1]],
    ways: [
      { ground: 1, air: [[0, up(3, -2.5, 10)], [.45, up(14.5, -1.4, 5.4)], [.9, up(25, -.7, 2.5)], [1.2, up(30, -.45, 1.50)], [SNAP, up(31.95, -.24, 1.31)], [1.52, up(32.2, -.72, 1.56)], [1.8, up(32.75, -2.1, 2.35)]] },
      { ground: 1, air: [[30, up(76, .2, 15)], [30.6, up(86, .0, 17)]] },
      { air: [[40, [645.8, 59.1, 1248.2]], [40.16, [647.9, 57.9, 1245.1]], [40.36, HEAD], [41.5, HEAD]], nose: [[40, 32], [40.2, 40], [40.34, 96], [41.5, 96]], tilt: [[40, -8], [40.16, 34], [40.3, 22], [40.4, 0]] }] },
  hud: { gone: { meter: -1 }, way: [[0, 'pigeon']], from: 5346, won: [[SPLAT + .06, 250], [LAND + .14, 1000]], pops: [{ t: SPLAT + .06, len: .54, text: 'PLAF!', pts: 250, y: .72, hold: 1 }, { t: LAND + .1, len: .5, hold: 1, text: 'COLOM SOBRE COLOM', pts: 1000, y: .2 }] },
  cam: { f: 0, close: .012, hand: .5, bank: .9, keys: [{ t: 0, on: 'bars', p: [0, .05, .02], look: [0, .02, 3], mm: 17 }, { t: SIDE, on: 'bars', p: [0, .05, .02], look: [0, .04, 3], mm: 17 }] },
  cuts: [
    { t: SIDE, cam: { f: 2.8, fine: 2, close: .05, hand: .6, keys: [{ t: 0, p: up(30.6, 1.1, 1.32), look: up(32.3, -.06, 1.42), mm: 34 }, { t: .6, p: up(30.5, 1.1, 1.32), look: up(32.4, -.12, 1.52), mm: 34 }] } },
    { t: DROP, from: 30, cam: { f: 0, close: .05, hand: .3, keys: [{ t: 0, on: 'lead', p: [.40, 1.0, -.46], look: [.12, -4, 3.5], mm: 28 }, { t: .6, on: 'lead', p: [.30, .9, -.33], look: [.06, -4, 2.9], mm: 30 }] } },
    { t: SPLAT, from: 30.7, cam: { f: 2.8, fine: 2, close: .05, hand: .5, keys: [{ t: 0, p: up(97.75, .55, 1.52), look: up(96, .12, 1.66), mm: 42 }, { t: .6, p: up(97.6, .5, 1.52), look: up(96, .12, 1.68), mm: 42 }] } },
    { t: LAND, from: 40.24, cam: { sea: 1, f: 8, close: .05, hand: .3, keys: [{ t: 0, p: [644.4, 57.55, 1238.6], look: [650.4, 56.95, 1243.0], mm: 47 }, { t: .6, p: [644.65, 57.53, 1238.78], look: [650.4, 56.95, 1243.0], mm: 47 }] } },
  ],
};
