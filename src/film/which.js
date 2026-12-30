// Which film is on: the first one, or another by its name (CUT=norrsken in the tools, &cut=norrsken in the address). A film is a folder with an index.js like shots/.
import * as first from './shots/index.js';
import * as norrsken from './norrsken/index.js';
import * as making from './making/index.js';
const FILMS = { norrsken, making }, name = globalThis.process?.env?.CUT || new URLSearchParams(globalThis.location?.search || '').get('cut') || '';
export const CUT = FILMS[name] ? name : '', PAGES = `src/film/${CUT || 'shots'}`;
export const { SHOTS, KEYART, PARTS, BEAT, LENGTH } = FILMS[CUT] || first;
