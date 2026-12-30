import cut from '../../../tools/norrsken.cut.json' with { type: 'json' };
/** The row of a shot in the table. */
export const row = id => cut.shots.find(s => s.id === id);
/** Seconds of a cue from the start of its shot. */
export const cue = (id, name) => row(id).cues[name] * cut.beat;
