import cut from '../../../tools/making.cut.json' with { type: 'json' };

export const BEAT = cut.beat;
export const row = id => { const r = cut.shots.find(s => s.id === id); if (!r) throw new Error(`film: no shot ${id} in tools/making.cut.json`); return r; };
export const lengthOf = id => row(id).beats * BEAT;
/** What every shot of a page says about itself. */
export const shot = (id, file) => ({ id, file, beats: row(id).beats });
/** 0 before a, 1 after b, eased between; here too because node reads the pages and cannot load track.js. */
export const ramp = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
/** Words of two to five for as long as they are true: from a second to a second. */
export const caption = (text, from, to) => ({ kind: 'label', t: from, len: to - from, text });
/** The caption of a whole shot. */
export const over = (id, text) => caption(text, 0, lengthOf(id));
/** The game's own light at an hour of src/light/hours.js, with a print a little brighter for small screens. */
export const LOOK = { warmth: .15, halation: .15, leaves: 0, ev: .12 };

const RAD = Math.PI / 180;
export const TEMPLE = [362, -1837];
/** Seen from this compass bearing, so many metres from the axis of the Sagrada Familia, this high. */
export const round = (bearing, far, y) => [TEMPLE[0] + far * Math.sin(bearing * RAD), y, TEMPLE[1] - far * Math.cos(bearing * RAD)];
/** Metres out of the front of Casa Batllo, to the right along it, up. */
export const front = (out, right, y) => [-421 + .7295 * out - .684 * right, y, -521 - .684 * out - .7295 * right];
/** A way from x, z in a compass direction: metres along it, to its right, up. */
export const along = (x, z, bearing) => { const s = Math.sin(bearing * RAD), c = Math.cos(bearing * RAD); return (ahead, right, y) => [x + s * ahead + c * right, y, z - c * ahead + s * right]; };
