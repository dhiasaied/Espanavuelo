import { actor } from '../people/head/motion.js';

/** Sample the 60 Hz recording a little ahead of the sound, including the silence on either side. */
function level(samples, seconds) {
  const x = seconds * 60, i = Math.floor(x), u = x - i;
  const at = k => samples[k] ?? 0;
  return (at(i - 1) * (1 - u) + at(i) * (2 - u) + at(i + 1) * (1 + u) + at(i + 2) * u) / 4;
}

function align(plan, ends) {
  if (ends.length + 1 !== plan.words.length) throw new Error(`Check recorded word times for ${plan.text}`);
  const times = [0, ...ends, plan.seconds];
  let cursor = 0;
  for (const [i, word] of plan.words.entries()) {
    const from = times[i], to = times[i + 1];
    if (!(to > from)) throw new Error(`Invalid word boundary in ${plan.text}`);
    const time = t => from + (to - from) * (t - word.from) / (word.to - word.from);
    while (cursor < plan.sounds.length && plan.sounds[cursor].from < word.to) {
      const sound = plan.sounds[cursor++];
      sound.from = time(sound.from);
      sound.to = time(sound.to);
    }
    word.from = from;
    word.to = to;
  }
}

/** Timings are seconds in the recorded take. Word boundaries within a phrase are relative to that phrase. */
export function recorded(score, lines) {
  if (!lines.length) return actor(score);
  const say = lines.flatMap(line => {
    const { sound, id, at, clip, skip, keep } = line;
    if (sound?.from !== 'recording' || sound.clip !== clip || sound.skip !== skip || sound.keep !== keep || sound.source !== line.sha256 || !sound.loud?.length) throw new Error(`Missing or stale take ${id}: run CUT=norrsken tools/film/mouths.py`);
    return line.phrases.map(([from, to, text, ends]) => ({
      at: at + from, text, ends, lang: 'en', seconds: to - from, energy: score.energy,
      loud: t => level(sound.loud, from + t),
    }));
  });
  const part = actor({ ...score, say });
  for (const { plan, ends } of part.plans) align(plan, ends);
  const lips = score.gaps.lips;
  return { ...part, at(t) {
    const pose = part.at(t), face = pose.face;
    const phrase = say.find(p => t >= p.at - .05 && t < p.at + p.seconds + .05);
    if (!phrase) return pose;
    const free = 1 - Math.max(pose.shut, face.viseme_FF ?? 0);
    let gap = 0;
    for (const name in lips) gap += lips[name] * (face[name] ?? 0);
    const target = Math.min(11, 7.5 + .55 * gap) * Math.sqrt(phrase.loud(t - phrase.at)) * free;
    face.jawOpen += Math.max(0, target - gap) / lips.jawOpen;
    return pose;
  } };
}
