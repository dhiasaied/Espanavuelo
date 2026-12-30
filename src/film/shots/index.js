// The cut: shots in order. Each lasts a whole number of beats, so every cut falls on the music.
// A new page is added by importing it here, in its place. `id` names the shot, `file` its page.
import eyes from './01_eyes.js'; import sea from './02_sea.js'; import batllo from './02_batllo.js'; import guell from './02_guell.js'; import inside from './02_inside.js'; import sagrada from './03_sagrada.js'; import fall from './04_fall.js'; import rambla from './05_rambla.js'; import arc from './06_arc.js'; import macba from './07_macba.js';
import way from './08_way.js'; import pigeon from './09_pigeon.js'; import metro from './10_metro.js'; import panel from './12_panel.js'; import phone from './13_phone.js'; import stairs from './14_stairs.js';
import offices, { fourthOffice } from './15_offices.js'; import interview from './16_interview.js'; import carmel from './17_carmel.js'; import coat from './18_coat.js'; import flight from './19_flight.js'; import turn from './20_turn.js';
// Pictures for the first screen of the game: single stills, not in the cut. `node tools/film.mjs still key_bike@1.5` draws them; docs/FILM.md, "Key art".
import keyBike from './key_bike.js'; import keyPigeon from './key_pigeon.js'; import keyWalk from './key_walk.js'; import keyStreet from './key_street.js';
export const KEYART = [keyBike, keyPigeon, keyWalk, keyStreet]; for (const s of KEYART) s.at = 0;
// Parts: pictures laid into a shot with set: 'plates'. `node tools/film.mjs plates way_walk` films them into work/plates/way_walk.
import wayWalk from './way_walk.js'; import wayRide from './way_ride.js'; import wayFly, { BIRD } from './way_fly.js'; import officeSupersonik from './office_supersonik.js'; import officeFactorial from './office_factorial.js'; import officePerk from './office_perk.js';
export const PARTS = [wayWalk, wayRide, wayFly, BIRD, officeSupersonik, officeFactorial, officePerk, fourthOffice]; for (const s of PARTS) s.at = 0;
export const BPM = 100, BEAT = 60 / BPM, SHOTS = [sea, batllo, guell, inside, sagrada, fall, rambla, arc, macba, way, pigeon, metro, eyes, panel, phone, stairs, offices, interview, carmel, coat, flight, turn];
let at = 0; for (const s of SHOTS) { s.at = at * BEAT; at += s.beats; }
export const LENGTH = at * BEAT;
