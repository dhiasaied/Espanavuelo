# People seen from half a metre

These people play in the launch film (`film-*`). In the interviews of the game everybody comes from the Rocketbox library now: docs/HEADS.md. The street crowd (docs/PEOPLE.md) has about 24,000 triangles and one 1024px colour picture for a whole body; at a table one sees every lash. So these people have a finer grade of their own: same body, same tailor, same poses, but another head, other eyes, other hair, and a face that moves.

| File | What it does |
|---|---|
| `tools/people/cast/<id>.mjs` with `fine: true` | **One person**, in words and numbers. Read only by the build tool |
| `tools/people/fine/wardrobe.mjs` | Ready clothes: `shirt`, `tee`, `jumper`, `polo`, `suit`, `over`, `hoodie`, `labcoat`; `hoops`, `neckphones` |
| `tools/people/fine.mjs`, `tools/people/fine/*` | The builder: `head` (mesh, movements), `skin` (paint), `zones` (where hair grows), `strands` (hair), `glasses` |
| `public/data/people/<id>.json` | The finished person, 1.6 to 2.5 MB |
| `src/people/face.js` | Loads and draws them |
| `tools/people/faces.mjs` | Photographs them |

## Use

```js
import { face } from '../people/face.js';
const ana = face('recep_woman'); scene.add(ana); await ana.ready;    // a THREE.Group; feet on y 0, faces -z
ana.pose({ sit: .45, L: 'table', R: 'talk', gest: 1, lean: -.05 }); // all that solve() in src/people/pose.js takes
ana.set({ jaw: .4, wide: .3, smile: .5, brow: .3, lookX: .2 });     // where the face goes; it gets there by itself
ana.tick(dt);                                                       // every frame
```

`set` takes `jaw`, `wide`, `round`, `press`, `smile` (a number, below 0 sad, or `[left, right]`), `sad`, `grin`, `brow` (-1 down to 1 up), `frown`, `blink`, `squint`, `open`, `lookX` (1: to the right as seen by whoever faces them), `lookY` (1: up). 0 is rest, 1 as far as people go. `set(o, true)` jumps. `eyes()` gives the place of the eyes in the world. Blinks and small darts of the eyes come by themselves, unless `face(id, { lively: false })`. `{ detail: .4 }` draws 40 of 100 hairs, wider ones. `{ copy: true }` makes a second one of the same person. `dispose()` when done.

Whoever works out the bones himself (`src/play/interview/actors.js` does) may put his own function in place of `pose`: write `skeleton.boneMatrices`, set `fresh = true`; the eyes, lids and mouth are done by `apply()` after it. `d.b` is what `solve()` needs.

Hair writes alpha -1 into the picture: the sign for `src/light/finish.js` to leave it its own shade. Draw through that pass (or any target that is copied without alpha), or the canvas has holes where the hair is.

`brow` may be `[left, right]` like `smile`. `look(point)` puts **both eyes on one point** of the world at its true distance, so nobody squints past you; `look(null)` goes back to `lookX` and `lookY`. `closeUp({ pores: 2.1, glint: [-.42, .4, .82, 1.5] })` is for a lens half a metre away: more grain in the skin, and one window mirrored at the same spot in both eyes (its way in the world, and how bright).

## Acting

`src/people/acting.js` holds named faces, gestures and arms as plain functions of time. It knows nothing of the film or of the interview and works on every face here.

```js
import { act, atChin } from '../people/acting.js';
const moods = [[0, 'reading'], [2.6, 'oneBrow'], [3.8, 'heldSmile', .8, .5]], moves = [[0, 'upright'], [2.5, 'leanIn'], [5, 'nod']]; // [second, name, how much, seconds it takes]
const a = act(moods, moves, t, [2.5, 4.1]);                              // the last list: blinks
ana.set(a.face, true); ana.look(guestEyes); ana.pose({ ...a.body, R: 'act_pen' }); ana.apply();
```

| | |
|---|---|
| `MOODS` | `rest`, `reading`, `listening`, `oneBrow`, `doubt`, `heldSmile` (a smile that is suppressed), `smile`, `delight`, `givesUp`, `thinking`, `longing`, `loss`, `crime` (looks at something as at a crime), `tired`, `didYouSee`, `noComment` |
| `GESTURES` | that come and go: `nod`, `smallNod`, `no`, `sigh`, `start`, `chew`; that stay: `upright`, `leanIn`, `leanBack`, `headTilt`, `askance`, `overTheTable`, `toTheLeft`, `toTheRight` |
| `ARMS` | `think`, `prop`, `pen`, `crossed`, `open`, `stamp`; in `pose()` as `act_think` and so on |
| `atChin(face)` | where the wrist belongs so that the hand holds this very chin: `pose({ at: [null, atChin(face)] })` after a first `pose()` |

What makes it look alive: a thought comes before the line; the eyes go first, the head follows a tenth of a second later; one side of a face is ahead of the other; blinks lie on cuts and on turns of thought. `node tools/people/faces.mjs <id> --moods` photographs all of them, `node --test tools/people/acting.test.mjs` checks them. `act()` takes 4 millionths of a second.

`src/film/player.js` plays from the same scores: `moods`, `moves`, `meet: 1` (both eyes on the point), `chin`, `reach`, `turn`, `swing`.

## Add or change a person

1. Copy the cast file nearest to what you want. Everything on the head is described on the **average head**, so numbers mean the same on every face. Heights in decimetres: eyes 7.285, brows 7.45, nose 6.92, mouth 6.635, chin 6.17, hairline 7.98, top 8.49; `x` 0 is the middle, .31 the pupil, .5 the outer corner of the eye.
2. `body.face`: any MakeHuman face target with an amount (`targets/` in its data: head, forehead, eyebrows, eyes, nose, mouth, cheek, chin, ears, neck). `plain: true` starts from the average head, otherwise the seed draws a face. `sculpt: [{ at, r, d }]` pushes softly where no target does.
3. `hair`: `len` { top, side, back } in metres, `lift` and `sideLift` (how far it stands off), `quiff`, `comb` [x, y, z] (x: to the person's right, z: back), `part`, `curl` and `turns`, `mess`, `clump`, `recede`, `front`, `thinTop` (bald), `burn`, `nape`, `fade`; long hair `hang: 1`, `to` (below the eyes), `tuck`, `fringe`; tied hair `gather: { at, knot | tail, plait }`. `loose: [{ at: [x, y], len, n, out }]`: strands that hang by themselves in front of the face. `beard`: `style` (full, short, goatee, moustache, chin, soul), `len`, `chin`, `mous`, `n`, `bed` (how dark the skin under it). `skin`: `tone`, `red`, `age`, `tired`, `shave`, `freckles`, `moles`, `lips`, `rim` (how red the edge of the lids is, .4; less for eyes that stay shut), `wet` (roughness of that edge, .3; .12 is moist). `rest`: the face they have when nothing happens.
4. `MH=... node tools/people/build.mjs <id>` (35 s alone, 60 s with eight at once; `DEBUG=1` leaves the pictures in `work/people`, `--face` keeps the clothes of the last build and makes only the head).
5. `node tools/people/faces-check.mjs <id>` looks at it in numbers: do the lids meet, does the jaw open, do both corners smile, is any picture not a painted one. It has found lids that stopped short and lids that went too far, which no front view shows.
6. `node tools/people/faces.mjs <id>`: `-turn` (all round, day and lamp), `-near` (60 cm), `-say` (every movement), `-table` (seated). `--one '{"az":20,"d":.4,"set":{"jaw":.7}}'` any single view, `--cost` milliseconds a frame.

## How it is made

- **Head**: MakeHuman's own head with mouth, teeth, tongue and sockets, rounded once (Catmull-Clark, `mesh.mjs`) and thinned to 15,000 triangles where it is flat and still. The movements are MakeHuman's expression units, mixed in `MOVES` in `head.mjs`, and rounded together with the shape. Beard, brows and lashes carry the movement of the spot they grow from; lashes that of the base's own lash cards.
- **Lids**: each blink is stretched for this very face until the lids meet (`shut()` in `head.mjs`; `LIDS=1` prints it).
- **Skin**: colour 2048, relief 1024 (tilt, roughness, open light), painted in the base's uv; pores from the tile in `src/hero/wet.js`. Red light creeps furthest into the shade, ears glow with light behind them (`thin`), as on the lead character.
- **Eyes**: a ball with a cornea; the iris lies behind it and is seen through it bent, so it has depth from the side. Shade from the lid follows the lid.
- **Hair**: ribbons that turn to the eye. Each shows some five hairs of its own, each hair with its own end. They are grown in guides that lie on the skull (without the ears), others follow the nearest guide.
- **Clothes and hands**: the crowd's baker with a 1024 picture and up to 18,500 triangles, the head taken away (`out.split`), and the waist of the trousers cut away under the shirt.

## Measures

A person has about 34,000 triangles in body, head and mouth, 5,000 in the eyes, and 33,000 to 152,000 in hair (`detail` takes them down). Two people side by side, moving and talking, full HD on the Mac: 3.2 ms a frame. A file is 1.6 to 2.7 MB, most of it hair and movements.
