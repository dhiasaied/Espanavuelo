// The interview. A glass room over the city in the last sun; two people across a table read the CV of somebody of whom we see a shoulder and a glove. The player picks the answer from the game's own list.
// Words and their times come from tools/score2.cut.json, as do the list, the key, the glove, the bite and the stamp: sound, lips, words and picture follow one table.
// 'Alone?' is said 2.7 s after the line begins, 'Eleven months' 1.1 s after the other.
import cut from '../../../tools/score2.cut.json' with { type: 'json' };
const me = cut.shots.find(s => s.id === 'interview'), sec = k => ((me.cues[k] < 0 ? me.beats : 0) + me.cues[k]) * cut.beat, beat = n => n * cut.beat, [LIST, PICK, GLOVE, BITE, STAMP] = ['list', 'pick', 'cookie', 'bite', 'stamp'].map(sec), [night, help, gap, year, weak] = me.lines.map(l => l.at), GRAB = GLOVE + .46, ALONE = night + 2.7, MONTHS = gap + 1.1, ORIOL = beat(7), CV = beat(9), ASKS = beat(14), DOWN = STAMP - .14;
const key = (t, p, look, mm, focus) => ({ t, p, look, mm, focus });
export default {
  id: 'interview', file: '16_interview', beats: me.beats, set: 'office', time: [[0, 'gold']], ev: .2, halation: .5,
  look: { con: 1.62, sat: 1.05, cool: 1.0, warm: .45, bloom: .09, key: .25 },
  play: {
    lines: me.lines, bite: BITE, stamp: STAMP, down: DOWN, wide: LIST,
    isaura: { meet: 1, turn: [[0, .84], [BITE - .01, .84], [BITE, .70]], swing: .42,
      look: [[0, 'cv'], [ALONE - .34, 'guest'], [help + .16, 'garcelan'], [gap - .4, 'cv'], [MONTHS - .16, 'guest'], [ASKS - .05, 'garcelan'], [ASKS + .4, 'guest'], [GLOVE + .1, 'glove'], [BITE + .32, 'garcelan'], [DOWN - .02, 'cv']],
      moods: [[0, 'reading'], [ALONE - .16, 'oneBrow', .6, .30], [help + .2, 'noComment', .8, .4], [gap - .4, 'reading', 1, .3], [MONTHS - .1, 'doubt', .75, .3], [year + .22, 'oneBrow', .45, .3], [year + .32, 'heldSmile', 1, .36], [GLOVE, 'crime', 1, .25], [BITE + .56, 'givesUp', 1, .4]],
      moves: [[0, 'upright'], [.95, 'smallNod', .6], [ALONE - .22, 'askance', 1, .5], [gap - .4, 'upright', 1, .5], [MONTHS - .05, 'leanIn', .7, .5], [year + .5, 'leanBack', .6, .6], [GLOVE, 'upright'], [DOWN - .02, 'overTheTable', 1.25, .01]],
      L: [[0, 'paper'], [DOWN, 'desk', .01]], R: [[0, 'paper'], [DOWN, 'stamp', .01]], blink: [1.42, ALONE - .36, help + .14, gap + .04, MONTHS - .18, year + .30, BITE + .30] },
    garcelan: { meet: 1, turn: [[0, .80], [BITE - .01, .80], [BITE, .72]], swing: .42, chin: [[0, 1], [ORIOL + 1.18, 1], [ORIOL + 1.21, 0]],
      look: [[0, 'isaura'], [1.25, 'plate'], [ALONE + .1, 'guest'], [ORIOL + .30, 'plate'], [ASKS - .4, 'guest'], [ASKS + .47, 'plate'], [GLOVE + .1, 'glove'], [BITE + .13, 'isaura']],
      moods: [[0, 'tired'], [1.2, 'longing', .7, .4], [help, 'listening', 1, .3], [ORIOL + .36, 'longing', 1, .45], [ASKS - .4, 'tired', 1, .2], [ASKS + .5, 'longing', .8, .2], [GLOVE + .2, 'loss', .7, .25], [BITE - .02, 'loss', 1, .2], [BITE + .28, 'didYouSee', 1, .25]],
      moves: [[0, 'overTheTable', .35], [help, 'overTheTable', .6, .6], [ORIOL + .3, 'overTheTable', .95, .7], [ASKS - .5, 'leanIn', .6, .3], [BITE + .02, 'start', .8]],
      L: [[0, 'crossed']], R: [[0, 'prop'], [ORIOL + 1.21, 'pen', .01]], blink: [.5, 1.22, ORIOL + .28, ASKS + .45, BITE + .12] },
    guest: { grab: GRAB, cuff: [[0, 0], [GRAB - .10, 0], [GRAB + .12, 1], [BITE, 1]], reach: [[0, 0], [GLOVE - .06, .25], [GRAB - .04, 1], [GRAB + .10, 1], [GRAB + .30, 1.24], [BITE, 2]] },
  },
  words: [
    ...me.lines.flatMap(l => l.id === 'i1' ? [{ t: night, len: LIST - night, words: 'One night. Two billion deliveries.' }, { t: ALONE - .05, len: PICK - ALONE, words: 'Alone?' }].map(q => ({ ...q, who: l.who })) : [{ t: l.at, len: l.most, who: l.who, words: l.words }]).map(q => ({ t: q.t, len: q.len, kind: 'ask', who: q.who === 'Voice' ? 'You' : q.who, text: [q.words] })),
    { t: LIST, len: ORIOL - LIST, live: 9, kind: 'answers', pick: PICK - LIST, list: [['I have help.', 'honest'], ['I have done it before. Every year.', 'bold'], ['It is mostly downhill.', 'funny'], ['I am a team player.', 'safe']] },
    { t: LIST, len: CV - .3 - LIST, live: 9, kind: 'gauges', at: PICK - LIST + .10, list: [['Craft', 50, 58], ['Nerve', 50, 56]] },
    { t: STAMP + .26, len: 1, kind: 'passed', text: 'MISSION PASSED', hold: 1 },
  ],
  cam: { f: 2.4, fine: 5, close: .05, hand: .12, keys: [key(0, [.60, 1.40, 1.94], [-.03, 1.10, -.95], 40, 2.84), key(LIST, [.53, 1.39, 1.80], [-.03, 1.12, -.95], 41, 2.70)] },
  cuts: [
    { t: LIST, cam: { f: 2.8, fine: 5, close: .05, hand: .1, keys: [key(0, [-.05, 1.23, .36], [-.335, 1.150, -.95], 53, 1.275), key(1.8, [-.08, 1.23, .27], [-.345, 1.155, -.95], 54, 1.185)] } },
    { t: ORIOL, cam: { f: 4, fine: 3, alone: 1, close: .05, hand: .08, keys: [key(0, [.19, .935, .80], [.40, .915, -.80], 36, 1.50), key(1.2, [.20, .93, .74], [.40, .91, -.80], 37, 1.44)] } },
    { t: CV, cam: { f: 2.4, fine: 5, close: .05, hand: .1, keys: [key(0, [-.10, 1.20, .30], [-.475, 1.165, -.95], 57, 1.20), key(3, [-.13, 1.20, .18], [-.485, 1.175, -.95], 58, 1.075)] } },
    { t: ASKS, cam: { f: 2.4, fine: 5, close: .05, hand: .1, keys: [key(0, [.12, 1.21, .22], [.55, 1.205, -.95], 58, 1.133), key(.6, [.13, 1.21, .19], [.55, 1.205, -.95], 58, 1.10)] } },
    { t: GLOVE, cam: { f: 4, fine: 2, close: .03, hand: .06, keys: [key(0, [.47, .93, .43], [.07, .775, .05], 50), key(1.2, [.455, .92, .41], [.07, .775, .05], 50)] } },
    { t: BITE, cam: { f: 2.8, fine: 5, alone: 1, close: .05, hand: .1, keys: [key(0, [.05, 1.27, 1.16], [.03, 1.14, -.95], 45, 2.03), key(1.1, [.05, 1.26, 1.04], [.03, 1.145, -.95], 46, 1.91)] } },
    { t: DOWN, cam: { f: 5.6, close: .03, hand: [[0, .1], [.13, .1], [.15, 2.2], [.42, .1]], keys: [key(0, [-.31, 1.10, .04], [-.395, .775, -.32], 38), key(.26, [-.31, 1.10, .04], [-.395, .775, -.32], 38), key(.52, [-.31, 1.12, .07], [-.40, .74, -.255], 37), key(1.1, [-.31, 1.115, .06], [-.40, .74, -.255], 38)] } },
  ],
};
