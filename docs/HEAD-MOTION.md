# Motion of the new heads

`src/people/head/motion.js` turns a score into everything that moves at second `t`. No renderer, no game: the same second always gives the same picture. Made and judged on the Rocketbox people (`Female_Adult_05`, `Medical_Male_01`).

```js
import { actor, embody, addClips, react, later, join, listen, verdict, DO, TONES, HAND_BONES } from './people/head/motion.js';
addClips(await (await fetch('./data/heads/gestures.json')).json());          // recorded gestures; without them the scores use postures of their own

const ana = actor({ seed: 3, eyes: body.eyes, gaps: file.gaps, visemes: true, places: { you: { at: [0, 1.2, -1.5], face: true }, mate: {...}, paper: {...} },
  mood: [[0, 'listening'], [2, 'smile']],                                    // second, name or { doubt: .6, smile: .4 }, how much, seconds to arrive, to stay, to go
  do: [[0, 'attentive'], [2.1, 'nod']], look: [[0, 'you'], [3, 'thinking'], [4, 'you']], arms: [[0, 'folded'], [1, 'open', 'R']], laugh: [[2, 1.9]],
  say: [{ at: 1, text: 'Tell me *more*.', lang: 'en', seconds, loud }] });    // seconds and loud(t) 0..1 from the voice file, if there is one

const now = ana.at(t);
embody(body, hands, now.pose, M, { seat: .475, table: .74, t, seed });       // M: Float32Array(HAND_BONES * 12), the bones of pose.js and 16 of the fingers
const { face, eyes } = ana.see(now, M);                                      // face: weights; eyes: [{ yaw, pitch } left, right] in the head
now.holds                                                                    // 'pen', 'mug', 'phone' or null: what to put in the right hand
```

Points are in the space of the person: metres, y up, facing -z, the person's left at -x.

| File | One thing |
|---|---|
| `motion.js` | the score played; everything else is exported from here |
| `moods.js` | 27 feelings, how one becomes the next, small life at rest, the beat of a laugh |
| `shapes.js` | names of the 53 movements; `fit()`: what the mesh can bear |
| `sounds.js`, `speech.js` | spelling to sounds (English, Catalan, Spanish); sounds to visemes, stress to brows and nods |
| `gaze.js` | both eyes on one point, darts, looking away, blinks |
| `body.js`, `hands.js`, `clips.js` | trunk, head, arms; each finger by itself; recorded gestures |
| `react.js` | the interviews: `DO` (every `do` of the scripts), `TONES`, `react(kind)`, `verdict(points, { tone, mark })`, `listen()`, `exchange()` (a look between colleagues) |

**In an interview.** `src/play/interview/acting.js` keeps one score a person and goes on writing it while it is played: `do(name)` of the scripts, `tone(name)` of an answer, `react(kind, role)`, `listen(seconds)`, `say(text, seconds, loud)`, `feel(mood)`. `play(piece)` puts any piece of a score in from now on: what was planned for later is dropped, what has begun goes on, so nothing jumps. `attend('you' | 'mate', point)` says whom they look at. The words of the script for a person (`voice.mood`: "loud, generous") set how readily they smile and how much their hands talk (`temper`). `!`, `?` and `...` in a line pass over the face.

**A head from Rocketbox.** The library's shapes are uneven: `EyeLookDown` opens the lids, `EyeLookUp` throws the eyeballs 66 mm away, `MouthStretch` pulls the corners down, `MouthSmile` hardly smiles. So each movement is a recipe of library shapes in `tools/people/scan/rocketbox-moves.json`, split into a left and a right half when baked. Eyeballs are never moved by shapes, only turned. The bake also measures `gaps`: by how many millimetres each shape opens or shuts lips and lids of this very head. `fit()` adds them up, so a blink shuts in any grimace and lips meet on p, b, m. Keep both when a head is baked: recipe and `gaps` (`tools/people/scan/motion-people.py` does it).

    Blender -b -P tools/people/scan/motion-people.py -- Female_Adult_05     bakes a person for the bench into work/faces-lab/out/motion
    Blender -b -P tools/people/scan/motion-clips.py                         recorded gestures -> public/data/heads/gestures.json
    node tools/people/scan/motion.mjs moods|speech|reaction|gestures|clips|eyes|mouth|views|shapes|film [--who hilario] [--text "..."] [--kind weak]
    node tools/people/scan/motion-check.mjs [--raw]                         lips and lids of every pair of moods, in millimetres
    node --test tools/people/scan/motion.test.mjs

Credit: Microsoft Rocketbox avatar library, MIT.
