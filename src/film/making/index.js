/** The film about how the game is made: CUT=making node tools/film.mjs preview; in a browser ?film&cut=making. Lengths and cues in tools/making.cut.json. */
import city from './01_city.js';
import { street, leaves } from './02_street.js';
import air from './03_air.js';
import day from './04_day.js';
import rain from './05_rain.js';
import { cobbles, paint, stone, tile, bark } from './06_near.js';
import nave from './07_nave.js';
import woods from './08_woods.js';
import harbour from './09_harbour.js';
import beach from './10_beach.js';
import { flower, parakeets, cat, umbrellas, open, shut } from './11_small.js';
import end from './12_end.js';
import { BEAT } from './table.js';
export { BEAT };
export const BPM = 60 / BEAT, KEYART = [], PARTS = [], SHOTS = [city, street, leaves, air, day, rain, cobbles, paint, stone, tile, bark, nave, woods, harbour, beach, flower, parakeets, cat, umbrellas, open, shut, end];
let at = 0; for (const s of SHOTS) { s.at = at * BEAT; at += s.beats; }
export const LENGTH = at * BEAT;
