import { row, cue } from './card.js';
import { ANSELMO, LEANDRO } from './remotely.js';

const me = row('interview'), at = name => cue('interview', name), END = me.beats * .6;
const [ORDER, DIAGNOSIS, REPLY, IN] = me.lines.map(l => l.at);
const [LAY, TAP, LIST, PICK, HIRED, PUSH, STOP] = ['ticket', 'tap', 'list', 'pick', 'hired', 'mug', 'stop'].map(at);
const frame = t => Math.round(t * 30) / 30;
const SLIP = frame(1.27), WAIT = 1.80, GLANCE = frame(DIAGNOSIS + 3.77), QUESTION = frame(DIAGNOSIS + 4.10);
const OFFER = frame(REPLY + 1.63), SLIDE = frame(PUSH - .18), TAKE = frame(STOP + .03);
const PHRASES = {
  n1: [[0, 1.14, 'One dozen croissants', [.22, .48]], [1.67, 3.14, 'Our test kitchen got a ticket for', [.15, .37, .67, .85, .97, 1.19]], [3.14, 4.55, 'one hundred and forty four', [.20, .58, .77, 1.14]]],
  n2: [[0, 2.45, 'Your code changed one to twelve', [.20, .52, 1.04, 1.53, 1.72]], [2.52, 3.77, 'but kept dozen', [.24, .65]],
    [4.1, 6.50, 'You didn’t use the same code for the mugs did you', [.16, .37, .58, .73, .98, 1.2, 1.36, 1.49, 1.99, 2.17]]],
  n3: [[.04, 1.55, 'I ordered a dozen for the team', [.14, .44, .6, .86, 1.06, 1.2]]],
  n4: [[0, .52, 'You’re in', [.26]]],
};
const key = (t, p, look, mm, focus) => ({ t, p, look, mm, focus });
const said = (who, t, to, text, more) => ({ kind: 'line', who, t, len: to - t, text, ...more });

export default {
  id: 'interview', file: '12_interview', beats: me.beats, set: 'remotely', time: [[0, 'dawn']], ev: .8, halation: .35,
  look: { con: 1.5, sat: 1.07, cool: .2, warm: .22, bloom: .06, key: .42 },
  play: {
    lines: me.lines.map(l => ({ ...l, phrases: PHRASES[l.id] })), env: .5, bright: 1.6,
    ticket: { from: [.24, 0, -.28], to: [.055, 0, -.150], lay: LAY, rest: .86 }, tap: TAP, tap2: at('tap2'),
    mug: { stand: [.45, 0, -.33], from: [.28, 0, -.43], to: [.185, 0, .22], push: PUSH, free: PUSH + .44, stop: STOP, take: TAKE, held: [-.05, 1.05, .68], low: TAKE + .32, sink: .018 },
    people: {
      anselmo: { ...ANSELMO, voice: 'Anselmo', energy: 1.15,
        look: [[0, 'ticket'], [TAP - .35, 'ticket'], [WAIT - .2, 'nerina'], [QUESTION + 1, 'mug'], [REPLY - .12, 'nerina'], [OFFER - .2, 'leandro'], [PUSH - .4, 'mug'], [PUSH + .75, 'nerina']],
        mood: [[-1, 'listening', .7], [WAIT, 'didYouSee', .35], [DIAGNOSIS, 'listening', .6], [GLANCE, 'heldSmile', .4], [REPLY - .35, 'worry', .45], [REPLY + .8, 'noComment', .5], [IN + .45, 'politeSmile', .55]],
        do: [[-1, 'overTheTable', 1.25], [SLIP - .18, 'overTheTable', 1.8, .2], [WAIT - .12, 'attentive', 1, .8], [GLANCE, 'smallNod', .5], [REPLY + .75, 'shrug', .35], [PUSH - 1, 'overTheTable', 1.45, .2], [PUSH + .5, 'attentive', 1, .8]],
        arms: [[-9, 'desk', 'L'], [-9, 'lay', 'R'], [SLIP - .3, 'tap', 'R', { seconds: .25 }], [WAIT, 'foldLow', 'L', { seconds: .8 }], [WAIT - .05, 'foldHigh', 'R', { seconds: .7 }], [PUSH - 1, 'desk', 'L', { seconds: .1 }], [PUSH - 1, 'cup', 'R', { seconds: .1 }], [PUSH + .75, 'foldHigh', 'R'], [PUSH + .70, 'foldLow', 'L']],
        blink: [.92, WAIT + .35, DIAGNOSIS - .28, GLANCE + .25, REPLY - .45, PUSH + .45] },
      leandro: { ...LEANDRO, voice: 'Leandro', energy: 1.1,
        look: [[0, 'nerina'], [.5, 'ticket'], [WAIT + .1, 'nerina'], [REPLY, 'anselmo'], [IN - .23, 'nerina'], [PUSH + .55, 'mug']],
        mood: [[-1, 'listening', .5], [DIAGNOSIS + .9, 'oneBrow', .35, .4], [REPLY, 'noComment', .55, .4], [IN - .3, 'heldSmile', .45, .4], [IN + .45, 'politeSmile', .7, .5]],
        do: [[-1, 'upright'], [WAIT, 'attentive', .8], [REPLY, 'upright'], [IN - .10, 'smallNod', .9], [IN + .3, 'attentive']], arms: [[-9, ['tableCalm', 'folded'], 'both', { from: 2 }]],
        blink: [1.1, WAIT + .8, DIAGNOSIS - .6, GLANCE + .25, IN + .75] },
      nerina: { cast: 'nerina', voice: 'you', energy: 1.05, lids: 1,
        look: [[0, 'ticket'], [WAIT, 'anselmo'], [LIST, 'ticket'], [DIAGNOSIS - .28, 'anselmo'], [GLANCE - .35, 'mug'], [QUESTION + .08, 'anselmo'], [IN - .15, 'leandro'], [PUSH, 'mug'], [TAKE + .28, 'anselmo']],
        mood: [[-1, 'listening', .4], [LIST, 'thinking', .35], [DIAGNOSIS, 'didYouSee', .32], [GLANCE - .35, 'thinking', .6], [QUESTION, 'oneBrow', .65], [QUESTION + 1.7, 'worry', .44], [IN, 'smile', .5], [TAKE, { noComment: .65, worry: .50 }, 1, .25]],
        do: [[-1, 'upright'], [DIAGNOSIS - .4, 'attentive', 1.1], [DIAGNOSIS + .2, 'chinUp', .3], [QUESTION + 1.48, 'headTilt', .5, .5], [TAKE - 1, 'upright']], arms: [[-9, 'lap'], [TAKE - 1, 'warm', 'both', { seconds: .1 }]],
        blink: [.45, SLIP + .3, DIAGNOSIS - .65, DIAGNOSIS + 1.52, GLANCE, REPLY, IN + .3] },
    },
  },
  words: [
    said('Anselmo', ORDER, ORDER + 1.25, 'One dozen croissants.'), said('Anselmo', ORDER + 1.67, LIST, 'Our test kitchen got a ticket for 144.'),
    said('Order log', LIST, DIAGNOSIS, 'quantity: 12   ·   unit: dozen', { aside: 1 }),
    { kind: 'choice', t: LIST, pick: PICK - LIST, len: DIAGNOSIS - LIST, hold: 1, live: 9, steps: [at('move') - LIST, at('move2') - LIST], list: [['Restart the printer.', 'safe'], ['Blame the AI.', 'bluff'], ['Check the units.', 'bold']] },
    said('You', DIAGNOSIS, DIAGNOSIS + 2.5, 'Your code changed “one” to “twelve”'), said('You', DIAGNOSIS + 2.5, GLANCE, 'but kept “dozen”.'),
    said('You', QUESTION, QUESTION + 1.48, 'You didn’t use the same code'), said('You', QUESTION + 1.48, REPLY, 'for the mugs, did you?'),
    said('Anselmo', REPLY, OFFER, 'I ordered a dozen for the team.'), said('Leandro', IN, IN + .6, 'You’re in.'),
    { kind: 'mission', t: HIRED, len: SLIDE - HIRED, hold: 1, live: 9, y: .72, text: 'Mission passed', under: 'Respect +75' },
  ],
  cam: { f: 3.2, fine: 3, focus: [[0, 1.59], [1, 1.515], [SLIP, 1.45]], hand: .10, close: .05, without: ['nerina'], lit: { face: 'anselmo', rim: .12 }, keys: [key(0, [.30, 1.33, 1.03], [.55, 1.19, -.80], 59), key(SLIP, [.31, 1.33, .95], [.55, 1.20, -.80], 64)] },
  cuts: [
    { t: SLIP, cam: { f: 8, fine: 2, focus: [[0, .478], [.5, .47]], close: .05, hand: .06, without: ['nerina'], lit: { key: .8, sun: .6 }, keys: [key(0, [-.04, .975, .26], [.055, .755, -.128], 55), key(1.5, [-.03, .965, .23], [.055, .755, -.128], 55)] } },
    { t: WAIT, cam: { f: 2.8, fine: 3, focus: [[0, 1.51], [.2, 1.55], [.4, 1.615], [.6, 1.73], [.8, 1.79], [LIST - WAIT, 1.77]], close: .05, hand: .10, without: ['nerina'], lit: { face: 'anselmo', rim: .12 }, keys: [key(0, [.30, 1.33, 1.03], [.57, 1.285, -.80], 72), key(LIST - WAIT, [.31, 1.33, .95], [.57, 1.285, -.80], 72)] } },
    { t: LIST, cam: { f: 3.2, close: .05, hand: .10, without: ['nerina'], keys: [key(0, [.56, 1.40, 2.00], [.53, 1.12, -.82], 42), key(1.5, [.56, 1.40, 1.90], [.53, 1.12, -.82], 43)] } },
    { t: DIAGNOSIS, cam: { f: 2.4, fine: 3, close: .05, hand: .10, without: ['anselmo', 'leandro'], lit: { face: 'nerina' }, keys: [key(0, [.80, 1.27, -.68], [0, 1.195, .935], 72), key(GLANCE - DIAGNOSIS, [.77, 1.27, -.60], [0, 1.195, .935], 75)] } },
    { t: GLANCE, cam: { f: 3.5, fine: 3, focus: [[0, .668], [QUESTION - GLANCE, .64]], close: .03, hand: .04, without: ['nerina'], keys: [key(0, [.23, 1.01, .30], [.45, .79, -.33], 70), key(QUESTION - GLANCE, [.24, 1.01, .27], [.45, .79, -.33], 70)] } },
    { t: QUESTION, cam: { f: 2.4, fine: 3, close: .05, hand: .10, without: ['anselmo', 'leandro'], lit: { face: 'nerina' }, keys: [key(0, [.57, 1.30, -.56], [0, 1.21, .94], 79), key(REPLY - QUESTION, [.54, 1.30, -.49], [0, 1.21, .94], 80)] } },
    { t: REPLY, cam: { f: 2.8, fine: 3, close: .05, hand: .10, without: ['nerina'], lit: { face: 'anselmo', rim: .12 }, keys: [key(0, [.14, 1.37, 1.27], [.56, 1.26, -.82], 70), key(OFFER - REPLY, [.16, 1.37, 1.20], [.56, 1.26, -.82], 72)] } },
    { t: OFFER, cam: { f: 2.4, fine: 3, close: .05, hand: .10, without: ['nerina'], lit: { face: 'leandro' }, keys: [key(0, [.18, 1.34, .80], [-.52, 1.225, -.825], 60), key(SLIDE - OFFER, [.16, 1.34, .72], [-.52, 1.225, -.825], 60)] } },
    { t: SLIDE, cam: { f: 6, fine: 3, close: .03, hand: .08, without: ['nerina'], lit: { face: 'anselmo', rim: .12 }, keys: [key(0, [-.16, 1.26, 1.31], [.39, 1.02, -.68], 42), key(TAKE - SLIDE, [-.11, 1.26, 1.23], [.28, .91, -.32], 42)] } },
    { t: TAKE, cam: { f: 4, fine: 3, focus: [[0, 1.62], [END - TAKE, 1.46]], close: .05, hand: .10, without: ['anselmo', 'leandro'], lit: { face: 'nerina' }, keys: [key(0, [.72, 1.27, -.64], [-.07, 1.145, .89], 56), key(END - TAKE, [.64, 1.27, -.46], [-.07, 1.145, .89], 56)] } },
  ],
};
