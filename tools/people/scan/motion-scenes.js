/** Scores for the bench of motion.js: expressions, a sentence, a reaction, gestures, eyes, and a small film. */
import * as THREE from 'three';
import { actor, join, later, react, listen, exchange, clipNames } from '/src/people/head/motion.js';

const YOU = [0, 1.20, .93], RAD = Math.PI / 180;
export const TWELVE = ['rest', 'politeSmile', 'smile', 'heldSmile', 'laugh', 'oneBrow', 'surprise', 'worry', 'thinking', 'annoyed', 'sympathy', 'disgust'];

/** Places around a person at the table, in the space of this person. */
function around(person, more = {}) {
  person.show(actor({ seed: 1, eyes: person.body.eyes }), 0);
  const from = person.toOwn(person.eyesAt().toArray());
  const places = { you: { at: person.toOwn(YOU), face: true }, paper: { at: person.toOwn([person.position.x * .7, .75, -.42]) }, phone: { at: person.toOwn([person.position.x * .8, .95, -.60]) }, board: { at: person.toOwn([-3.5, 1.5, -.25]) } };
  for (const [name, at] of Object.entries(more)) places[name] = { at: person.toOwn(at), face: true };
  return { eyes: person.body.eyes, gaps: person.info.gaps, visemes: true, from, places };
}
/** A camera `far` metres from the eyes, `turn` degrees round the head; person at rest, so that the camera stands still. */
function lens(at, far, { turn = 0, up = .02, down = -.035, fov = 24, side = 0 } = {}) {
  const way = Math.atan2(YOU[0] - at[0], YOU[2] - at[2]) + turn * RAD;
  return { from: [at[0] + Math.sin(way) * far + side, at[1] + up, at[2] + Math.cos(way) * far], to: [at[0] + side, at[1] + down, at[2] - .03], fov };
}

export async function pictures(bench, scene, args, w, h) {
  const person = await bench.person(args.who), base = around(person), at = person.eyesAt().toArray(), out = [];
  for (const p of Object.values(bench.people)) p.visible = p === person;
  bench.aim(person.position.x);
  const shoot = (a, t, label, shot) => { person.show(a, t); out.push({ label, url: bench.draw(shot, w, h, new THREE.Vector3(...shot.from).distanceTo(person.eyesAt())).toDataURL('image/png') }); };
  if (scene === 'shapes') for (const name of args.names.length ? args.names : person.info.shapes.filter(q => !q.endsWith('_R') && !q.startsWith('eyeLook') && q !== 'viseme_Sil')) { const raw = {}; for (const part of name.split('+')) { const [q, k = args.k] = part.split(':'); raw[q] = +k; if (q.endsWith('_L')) raw[q.replace(/_L$/, '_R')] = +k; } person.show(actor({ ...base, seed: 3, wanders: false, blink: [-.5] }), 1, { raw }); out.push({ label: name.replace(/[A-Z]{2}_\d+_/g, ''), url: bench.draw(lens(at, .55, { turn: args.names.length ? 24 : 12, down: args.names.length ? -.055 : -.03, fov: args.names.length ? 14 : 22 }), w, h).toDataURL('image/png') }); }
  if (scene === 'moods') for (const name of args.names.length ? args.names : TWELVE) {
    const mixed = name.includes('+') ? Object.fromEntries(name.split('+').map(q => [q, .6])) : name;
    shoot(actor({ ...base, seed: 3, wanders: false, mood: [[-1, 'rest'], [0, mixed]], laugh: name === 'laugh' ? [[.6, 2]] : [], look: name === 'thinking' ? [[-3, 'you'], [.4, 'thinking']] : [], do: name === 'oneBrow' ? [[0, 'askance', .8]] : name === 'sympathy' ? [[0, 'headTilt']] : name === 'surprise' ? [[0, 'leanBack', .6]] : [] }), 1.08, name, lens(at, .85, { turn: 16 }));
  }
  if (scene === 'speech') {
    const a = actor({ ...base, seed: 4, wanders: false, mood: [[-1, 'listening']], say: [{ at: 0, text: args.text, lang: args.lang }] }), plan = a.plans[0].plan, spoken = plan.sounds.filter(s => s.s !== ' ');
    for (let i = 0; i < 16; i++) { const s = spoken[Math.round(i * (spoken.length - 1) / 15)], t = (s.from + s.to) / 2, word = plan.words.find(q => t >= q.from && t <= q.to); shoot(a, t, `${t.toFixed(2)} s   ${word?.text}   [${s.s}]`, lens(at, .60, { turn: 16, down: -.045 })); }
  }
  if (scene === 'reaction') {
    const mate = around(person, { mate: [person.position.x > 0 ? -.52 : .56, 1.2, -1.0] }), a = actor(join({ ...mate, seed: args.seed, arms: [[-2, 'folded']] }, react(args.kind, { seed: args.seed })));
    for (let i = 0; i < 12; i++) { const t = -.1 + i * .33; shoot(a, t, `${args.kind}   ${t.toFixed(2)} s`, lens(at, 1.25, { turn: 10, down: -.10 })); }
  }
  if (scene === 'gestures') for (const [name, t, side] of [['folded', 1], ['open', 1, 'R'], ['openHands', 1], ['point', 1, 'R'], ['count', .5, 'R'], ['count', 1.4, 'R'], ['count', 2.4, 'R'], ['chin', 1.6, 'R'], ['heart', 1.2, 'R'], ['crossed', 1.4], ['writing', 1], ['tableCalm', 2]])
    shoot(actor({ ...base, seed: 3, wanders: false, mood: [[-1, 'listening']], arms: [[-2, 'rest'], [0, name, side]] }), t + .4, name + (name === 'count' ? ' ' + Math.ceil(t) : ''), { from: [at[0] + .30, at[1] + .30, at[2] + 1.55], to: [at[0], at[1] - .18, at[2] + .05], fov: 30 });
  if (scene === 'clips') for (const name of clipNames()) for (const t of [1, 2.5, 4, 6]) shoot(actor({ ...base, seed: 3, wanders: false, arms: [[-2, 'rest'], [0, name, 'both', { shift: name.startsWith('talk') ? args.shift : null }]] }), t, `${name} ${t} s`, { from: [at[0] + .30, at[1] + .30, at[2] + 1.55], to: [at[0], at[1] - .18, at[2] + .05], fov: 30 });
  if (scene === 'eyes') for (const [name, where, u] of [['at you', 'you', 0], ['up, to the left', [-.5, .35], 0], ['to the right', [.6, 0], 0], ['down', [0, -.55], 0], ['something at .3 m', [0, 0, .3], 0], ['blink, .04 s', 'you', .04], ['blink, .08 s', 'you', .08], ['blink, .16 s', 'you', .16], ['smile and blink', 'you', .08]]) {
    const to = Array.isArray(where) ? [base.from[0] + where[0], base.from[1] + where[1], base.from[2] - (where[2] || 1.3)] : where;
    shoot(actor({ ...base, seed: 3, wanders: false, mood: [[-1, name.startsWith('smile') ? 'smile' : 'listening']], look: [[-3, to, { share: 0 }]], blink: u ? [1 - u] : [] }), 1, name, lens(at, .55, { turn: 8, down: 0, up: 0, fov: 12 }));
  }
  if (scene === 'mouth') for (const name of args.names) for (const turn of [0, 40]) shoot(actor({ ...base, seed: 3, wanders: false, mood: [[-1, name]], laugh: name === 'laugh' ? [[.3, 2]] : [] }), 1, name, lens(at, .55, { turn, down: -.065, up: -.05, fov: 14 }));
  if (scene === 'views') for (const [label, turn] of [['front', 0], ['three quarters', 38], ['profile', 86]]) shoot(actor({ ...base, seed: 3, wanders: false, mood: [[-1, args.mood]] }), 1, `${args.mood}, ${label}`, lens(at, .75, { turn }));
  return out;
}

/** Twenty seconds at the interview table. Lines: who says what when; the runner gives them voices, and seconds and loudness of these. */
export const LINES = [
  { who: 'hilario', at: .55, text: 'Tell me about something you built. And please, something that *broke*.' },
  { who: 'mathilda', at: 14.0, text: 'I like that. So, three things: what broke, who noticed, and what you did *next*.' },
];
const SECONDS = 20.4;
export async function film(bench, voices = []) {
  const hilario = await bench.person('hilario', 'b'), mathilda = await bench.person('mathilda', 'a');
  const [r, b] = [hilario, mathilda].map(p => { p.show(actor({ seed: 1, eyes: p.body.eyes }), 0); return p.eyesAt().toArray(); });
  const say = LINES.map((l, i) => { const v = voices[i]; return { ...l, seconds: v?.seconds, loud: v && (t => v.loud[Math.max(0, Math.min(v.loud.length - 1, Math.round(t * 50)))]) }; }), end = say[1].at + (say[1].seconds || 5);
  const listening = later(listen(5.5, { seed: 6, ends: [1.3, 3.2, 4.6] }), 4.8), hears = later(listen(5.5, { seed: 11, ends: [.9, 2.4, 4.3], mate: true }), 4.6), [looksFirst, looksBack] = exchange(12.2);
  const asks = { mood: [[0, 'politeSmile', .8], [2.3, 'listening'], [3.3, 'oneBrow', .75]], do: [[0, 'attentive'], [.6, 'leanIn', .8], [3.4, 'headTilt', .7]], look: [[0, 'mate'], [.35, 'you']], arms: [[0, 'folded'], [.5, 'open', 'R'], [2.55, 'point', 'R'], [4.4, 'folded']], say: [say[0]] };
  const waits = { mood: [[0, 'politeSmile', .7]], do: [[0, 'upright']], look: [[0, 'mate'], [1.7, 'you'], [2.9, 'mate'], [3.9, 'you']], arms: [[0, 'pen', 'R'], [0, 'desk', 'L'], [5.2, 'writing'], [8.6, 'folded']], blink: [1.72] };
  const speaks = { mood: [[13.7, 'smile', .7], [15.2, 'listening'], [end, 'politeSmile']], do: [[13.7, 'leanIn', .7], [14.1, 'smallNod']], look: [[13.6, 'you']], arms: [[13.8, 'open', 'R'], [13.8, 'desk', 'L'], [15.15, 'count', 'R', { numbers: [.75, 1.55, 2.5] }], [end + .1, 'folded']], say: [say[1]] };
  const hearsHer = { mood: [[14.2, 'listening'], [end - .3, 'heldSmile', .7]], look: [[14.15, 'mate'], [16.6, 'you'], [18.2, 'mate'], [end - .2, 'you']], do: [[15.4, 'smallNod'], [end + .1, 'nod']], arms: [[14.6, ['tableDoubt', 'chin'], 'both', { from: 1.2 }], [end - .3, 'folded']] };
  const first = actor(join({ ...around(hilario, { mate: b }), seed: 5 }, asks, listening, later(react('funny', { seed: 2 }), 9.6), looksBack, hearsHer));
  const second = actor(join({ ...around(mathilda, { mate: r }), seed: 8 }, waits, hears, later(react('funny', { seed: 3 }), 9.5), looksFirst, speaks));
  const both = [(r[0] + b[0]) / 2, (r[1] + b[1]) / 2, (r[2] + b[2]) / 2], drift = (shot, t, k) => ({ ...shot, from: shot.from.map((v, i) => v + (shot.to[i] - v) * k * t) });
  const shots = [[0, () => lens(r, 1.15, { turn: 12, down: -.13, up: .05, fov: 30 }), hilario], [4.55, () => lens(both, 1.70, { down: -.25, up: .22, fov: 38 }), null], [9.35, () => lens(b, .95, { turn: 10, down: -.07, fov: 27 }), mathilda], [11.7, () => lens(both, 1.55, { down: -.20, up: .16, fov: 37 }), null], [13.75, () => lens(b, 1.10, { turn: -14, down: -.15, up: .04, fov: 31 }), mathilda], [end + .1, () => lens(both, 1.62, { down: -.24, up: .20, fov: 38 }), null]];
  for (const p of Object.values(bench.people)) p.visible = true;
  return { seconds: SECONDS, frame(t, w, h) {
    const [at, shot, whom] = shots.findLast(s => s[0] <= t);
    hilario.show(first, t, { seed: 5 }); mathilda.show(second, t, { seed: 8 });
    bench.aim(whom ? whom.position.x : 0);
    const s = drift(shot(), t - at, .008), focus = whom ? new THREE.Vector3(...s.from).distanceTo(whom.eyesAt()) : new THREE.Vector3(...s.from).distanceTo(hilario.eyesAt());
    return bench.draw(s, w, h, focus);
  } };
}
