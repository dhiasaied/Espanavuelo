// Walk, ride, fly: one movement through three pictures. The boots climb out of the metro, a second later the bike is in the air before the Arc de Triomf, and then the pigeon spreads its wings, flies over the line and takes the whole picture along: the next shot is its own.
// The pictures are parts, filmed by themselves (way_walk, way_ride, way_fly, way_bird): node tools/film.mjs plates way_walk way_ride way_fly way_bird
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
import { land, ease, mix, middle } from './slide.js';
const me = cut.shots.find(s => s.id === 'way'), RIDE = me.cues.ride * cut.beat, FLY = me.cues.fly * cut.beat, WIDE = 3 * cut.beat;
// the borders between the pictures at half height, 0 to 1 across: `one` between walk and ride, `two` between ride and fly
const OUT = 1.13, one = t => mix(mix(OUT, .52, land(t, RIDE - .06)), .335, land(t, FLY - .06)) - .50 * ease(t, WIDE - .04, .5), two = t => mix(mix(OUT + .5, OUT, land(t, RIDE - .06)), .665, land(t, FLY - .06)) - .86 * ease(t, WIDE - .04, .5);
const wide = t => ease(t, WIDE - .04, .5);
/** A word at the foot of a picture, on the middle of what is seen of it down there. */
const say = (word, at, t0) => ({ say: word, size: .032, at: t => [at(t) - .21 * .33, .83], k: t => ease(t, t0, .16) * (1 - ease(t, WIDE - .06, .16)) });
export default {
  id: 'way', file: '08_way', beats: me.beats, set: 'plates', time: [[0, 'gold']],
  hud: { gone: { meter: -1 }, on: { points: -1, map: 99, ways: -1, speed: 99 }, way: [[-1, 'bike'], [0, 'walk'], [RIDE, 'bike'], [FLY, 'pigeon']], from: 5346 },
  play: { slant: .21, line: .0042, plates: [
    { src: 'way_walk', mask: t => [-.3, one(t)], pan: t => [mix(0, middle(-.09, .335) + .08, land(t, RIDE - .06) * .55 + land(t, FLY - .06) * .45) - .1 * wide(t), 0, 1], text: say('Walk', t => mix(.18, middle(0, one(t)) + .5 + .06, land(t, RIDE - .06)), .10) },
    { src: 'way_ride', mask: t => [one(t), two(t)], pan: t => [middle(one(t), Math.min(two(t), OUT + .02)), 0, 1], text: say('Ride', t => middle(one(t), Math.min(two(t), OUT)) + .5, RIDE + .10) },
    { src: 'way_fly', over: 'way_bird', mask: t => [two(t), 1.4], pan: t => [mix(middle(two(t), 1), 0, wide(t)), 0, 1], text: say('Fly', t => middle(two(t), 1.09) + .5, FLY + .10) }] },
  cam: { f: 0, hand: 0, keys: [{ t: 0, p: [0, 1, 4], look: [0, 1, 0], mm: 35 }] },
};
