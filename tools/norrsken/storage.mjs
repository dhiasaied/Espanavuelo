import fs from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';

/** How the light of the house is written, for the bake and for whatever reads its files again. Air maps hold the fourth root of each colour, 1 being MOST, the brightest light a map can hold; light maps the cube root of how bright the strongest colour is, 1 being the brightest light of that level by day and by lamps (tops in house.bin); beside them, in tone maps, the square root of each colour's share of it. So a step is small where a wall is dim. src/norrsken/skin.js reads the same. */
export const MOST = 6,
  AIR = 4,
  BRIGHT = 3,
  SHARE = 2;
export const code = (v, top, root) => Math.max(0, Math.min(255, Math.round((Math.max(0, v) / top) ** (1 / root) * 255)));
export const decode = (v, top, root) => (v / 255) ** root * top;
/** The .bin files lie zipped. */
export const readZipped = file => gunzipSync(fs.readFileSync(file));
export const writeZipped = (file, bytes) => fs.writeFileSync(file, gzipSync(bytes, { level: 9 }));
