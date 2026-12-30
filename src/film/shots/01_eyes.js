// The girl looks up: a dark figure with a helmet stands in her eyes. Made in Blender: tools/blender/girl.py.
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
const me = cut.shots.find(s => s.id === 'eyes');
export default { id: 'eyes', file: '01_eyes', beats: me.beats, set: 'plates', time: [[0, 'two']], play: { plates: [{ src: 'eyes' }] }, cam: { f: 0, hand: 0, keys: [{ t: 0, p: [0, 1, 4], look: [0, 1, 0], mm: 35 }] } };
