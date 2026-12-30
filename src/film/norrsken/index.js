// The second film, for the people who work in Norrsken House: monuments, one long zoom, their own day. Order here, lengths and cues in tools/norrsken.cut.json. `CUT=norrsken node tools/film.mjs preview`, in a browser ?film&cut=norrsken.
import sea from './01_sea.js';
import batllo from './02_batllo.js';
import guell from './03_guell.js';
import inside from './04_inside.js';
import pedrera from './05_pedrera.js';
import sagrada from './06_sagrada.js';
import zoom from './07_zoom.js';
import door from './08_door.js';
import card from './09_card.js';
import fika from './10_fika.js';
import up from './11_up.js';
import interview from './12_interview.js';
import spa from './13_spa.js';
import mugs from './14_mugs.js';
import roof from './15_roof.js';
import end from './16_end.js';
import { BPM, BEAT } from '../shots/index.js';
export { BPM, BEAT };
export const KEYART = [], PARTS = [], SHOTS = [sea, batllo, guell, inside, pedrera, sagrada, zoom, door, card, fika, up, interview, spa, mugs, roof, end];
let at = 0; for (const s of SHOTS) { s.at = at * BEAT; at += s.beats; }
export const LENGTH = at * BEAT;
