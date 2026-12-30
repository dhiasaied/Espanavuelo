// node --test tools/people/scan/motion.test.mjs       the motion of a head without a picture: sounds, lips, eyes, blinks, hands, and every act of the interviews
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sound } from '../../../src/people/head/sounds.js';
import { speech, speak } from '../../../src/people/head/speech.js';
import { MOODS, mood } from '../../../src/people/head/moods.js';
import { SHAPES, fit, still, GAPS } from '../../../src/people/head/shapes.js';
import { angles, blink, blinks, gaze } from '../../../src/people/head/gaze.js';
import { actor, addClips, clipNames, DO, embody, HAND_BONES, KINDS, listen, react, TONES, verdict } from '../../../src/people/head/motion.js';
import { DOES, TONES as SPOKEN } from '../../../src/play/interview/rules.js';

const gestures = JSON.parse(fs.readFileSync(new URL('../../../public/data/heads/gestures.json', import.meta.url)));
const EYES = [[-.03, 1.61, -.03], [.03, 1.61, -.03]], YOU = { you: { at: [0, 1.6, -1.6], face: true }, mate: { at: [.8, 1.6, -.4], face: true }, paper: { at: [0, .75, -.5] }, phone: { at: [.1, .95, -.3] }, board: { at: [-2.5, 1.5, -1] } };
const J = [[0, .92, 0], [0, 1.04, 0], [0, 1.17, 0], [0, 1.29, .02], [0, 1.45, .07], [0, 1.52, .056], [-.08, 1.4, .056], [-.17, 1.38, .06], [-.225, 1.14, .06], [-.255, .93, .01], [.08, 1.4, .056], [.17, 1.38, .06], [.225, 1.14, .06], [.255, .93, .01], [-.09, .92, 0], [-.1, .5, .03], [-.12, .1, .06], [-.15, 0, -.07], [.09, .92, 0], [.1, .5, .03], [.12, .1, .06], [.15, 0, -.07]];
const hand = sg => ({ axis: [0, 0, -sg], fingers: [0, 1, 2, 3].map(f => [[sg * .26, .84, -.03 + f * .02], [sg * .26, .80, -.03 + f * .02]]) }), HANDS = [hand(-1), hand(1)], BODY = { J, H: 1.74, eyes: EYES, fing: HANDS.map(h => [h.fingers[1][0], h.fingers[1][1], h.axis]) };

test('words become sounds in three languages', () => {
  for (const [word, lang, want] of [['people', 'en', 'pip@l'], ['fixed', 'en', 'fIkst'], ['changed', 'en', 'CeInJd'], ['Barcelona', 'ca', 'b@Rs@lon@'], ['passeig', 'ca', 'p@sEC'], ['trabajo', 'es', 'tRabaxo'], ['mañana', 'es', 'maYana']]) assert.equal(sound(word, lang).sounds, want, word);
});
test('a Catalan word inside an English line is said in Catalan', () => assert.equal(sound('gràcies', 'en').sounds, sound('gràcies', 'ca').sounds));
test('the plan lasts as long as the voice, sounds follow each other without holes', () => {
  const plan = speech('Tell me about a bug you shipped. Was it really your fault?', { seconds: 4.2 });
  assert.ok(Math.abs(plan.seconds - 4.2) < 1e-9);
  plan.sounds.forEach((s, i) => { assert.ok(s.to > s.from); if (i) assert.ok(Math.abs(s.from - plan.sounds[i - 1].to) < 1e-6); });
  assert.equal(plan.phrases.length, 2);
});
test('lips touch on p, b and m, are apart on open vowels, and rest in pauses', () => {
  const plan = speech('Maybe Bob, papa.');
  for (const s of plan.sounds) { const now = speak(plan, (s.from + s.to) / 2, { visemes: true }); if ('pbm'.includes(s.s)) assert.ok(now.shut > .95, s.s); if (s.s === 'a') assert.ok(now.shut < .3); }
  const pause = plan.sounds.find(s => s.s === ' ');
  assert.ok(speak(plan, (pause.from + pause.to) / 2).talk < .5);
});
test('the rounding of "you" is on the lips before the y is over', () => {
  const plan = speech('see you'), y = plan.sounds.find(s => s.s === 'j'), i = plan.sounds.find(s => s.s === 'i');
  assert.ok(speak(plan, y.to).face.mouthPucker > speak(plan, i.from).face.mouthPucker + .15);
});
test('every mood is known to fit(), and no pair of moods breaks lips or lids', () => {
  const open = (table, face, side) => Object.entries(table).reduce((s, [name, mm]) => s + (side && /_[LR]$/.test(name) && !name.endsWith(side) ? 0 : mm * (face[name] || 0)), 0);
  for (const a in MOODS) for (const b in MOODS) {
    const face = fit(mood([[0, { [a]: 1, [b]: 1 }]], 5));
    for (const name of SHAPES) assert.ok(face[name] >= 0 && face[name] <= 1.5, `${a}+${b} ${name} ${face[name]}`);
    assert.ok(open(GAPS.lips, face) > -.75, `${a}+${b} lips`);
    const shut = fit({ ...mood([[0, { [a]: 1, [b]: 1 }]], 5), eyeBlink_L: 1, eyeBlink_R: 1 });
    for (const side of ['_L', '_R']) assert.ok(Math.abs(GAPS.open + open(GAPS.lids, shut, side)) < .9, `${a}+${b} lids`);
  }
});
test('a feeling comes, stays, and gives way to the one before it', () => {
  const score = [[0, 'rest'], [1, 'smile', 1, .4, 1, .5]], smile = t => mood(score, t).mouthSmile_R;
  assert.ok(smile(.9) < .25 && smile(1.8) > .7 && smile(4) < .25);
});
test('both eyes meet in one point, and stay within what eyes can do', () => {
  const point = [.1, 1.5, -.5], { eyes } = gaze(EYES, point);
  eyes.forEach((e, k) => { const want = angles(point.map((v, i) => v - EYES[k][i])); assert.ok(Math.abs(e.yaw - want.yaw) < .01 && Math.abs(e.pitch - want.pitch) < .01); });
  assert.ok(Math.abs(gaze(EYES, [5, 1.6, 0]).middle.yaw) <= 32 * Math.PI / 180 + 1e-9);
});
test('a blink shuts in .07 s and is over in .3 s; blinks never keep a constant pace', () => {
  assert.ok(blink(.07) > .99 && blink(.3) === 0);
  const starts = []; for (let t = 0, was = 0; t < 90; t += .01) { const b = blinks(4, t); if (b > .5 && was <= .5) starts.push(t); was = b; }
  const gaps = starts.slice(1).map((t, i) => t - starts[i]);
  assert.ok(starts.length > 15 && starts.length < 45, String(starts.length));
  assert.ok(Math.max(...gaps) - Math.min(...gaps) > 1.5);
});
test('whoever speaks blinks at some commas, not at every one', () => {
  for (const seed of [2, 5, 8]) {
    const a = actor({ seed, eyes: EYES, places: YOU, say: [{ at: 0, text: 'So, three things: what broke, who noticed, what you did, when, and why, and what you would do now, if you could.' }] }), end = a.plans[0].plan.seconds, starts = [];
    for (let t = 0, was = 0; t < end; t += .01) { const b = a.at(t).blink; if (b > .5 && was <= .5) starts.push(t); was = b; }
    assert.ok(starts.length <= Math.ceil(end / 1.6), `${starts.length} blinks in ${end.toFixed(1)} s`);
  }
});
test('the same second gives the same picture, in any order', () => {
  const a = actor({ seed: 5, eyes: EYES, places: YOU, say: [{ at: 1, text: 'Show me.' }], look: [[2, 'thinking'], [3, 'you']] }), first = JSON.stringify(a.at(2.4));
  a.at(9); a.at(.1);
  assert.equal(JSON.stringify(a.at(2.4)), first);
});
test('without the file of recordings the scores fall back to postures of their own, with it they play them', () => {
  const hands = () => { const now = actor({ seed: 1, eyes: EYES, places: YOU, arms: [[0, ['tableDoubt', 'crossed']]] }).at(4); return now.pose.arms.map(a => a.p); }, before = hands();
  assert.equal(clipNames().length, 0);
  addClips(gestures);
  assert.ok(clipNames().length >= 11);
  assert.notDeepEqual(hands(), before);
});
test('nothing jumps: face, head and hands move less in a hundredth of a second than a body can', context => {
  let fastest = 0;
  for (const kind of KINDS) for (const seed of [1, 3]) {
    const a = actor({ seed, eyes: EYES, places: YOU, ...react(kind, { seed }) }), M = new Float32Array(HAND_BONES * 12);
    let last = null;
    for (let t = -.2; t < 6; t += .01) {
      const now = a.at(t);
      embody(BODY, HANDS, now.pose, M, { seat: .475, table: .74, t });
      const wrists = [9, 13].map(b => [0, 1, 2].map(r => M[b * 12 + r * 4] * J[b][0] + M[b * 12 + r * 4 + 1] * J[b][1] + M[b * 12 + r * 4 + 2] * J[b][2] + M[b * 12 + r * 4 + 3]));
      if (last) {
        for (const q of ['look', 'nod', 'tilt', 'lean', 'twist']) assert.ok(Math.abs(now.pose[q] - last.pose[q]) < .09, `${kind} ${t.toFixed(2)} ${q}`);
        wrists.forEach((w, k) => { const way = Math.hypot(...w.map((v, i) => v - last.wrists[k][i])); fastest = Math.max(fastest, way); assert.ok(way < .025, `${kind} ${seed} ${t.toFixed(2)} hand ${k} ${way.toFixed(3)}`); });
      }
      last = { ...now, wrists };
    }
  }
  context.diagnostic(`fastest hand ${(fastest * 100).toFixed(1)} m/s`);
});
test('every act, tone and mark of the interviews has a face and hands', () => {
  for (const name of [...DOES, 'rest', 'board', 'type']) assert.ok(DO[name], name);
  for (const tone of SPOKEN) assert.ok(TONES[tone], tone);
  for (const piece of [...Object.values(DO), ...Object.values(TONES), listen(8, { mate: true })]) { const a = actor({ seed: 2, eyes: EYES, places: YOU, ...piece }); for (const t of [0, .5, 2, 7]) { const now = a.at(t); for (const v of Object.values(now.face)) assert.ok(Number.isFinite(v)); } }
  for (const points of [-20, -6, 0, 6, 20]) for (const tone of [...SPOKEN, 'silence', null]) for (const mark of ['good', 'ok', 'bad', null]) assert.ok(KINDS.includes(verdict(points, { tone, mark })));
});
test('an unknown posture is an error that names it', () => assert.throws(() => actor({ eyes: EYES, arms: [[0, 'nosuch']] }).at(1), /no arm nosuch/));
