# The launch film

"Who is riding?" A film of 82.8 seconds, 138 beats, shot inside the real game, in 3840 x 2160 at 60 frames a second. A commuter in a long navy overcoat, scarf and helmet goes through Barcelona; nobody shows us the face until the coat falls. Everything is written down as data and drawn frame by frame, so the same files always give the same film.

The shots in their order: `sea`, `batllo`, `guell`, `inside` (the temple), `sagrada` (the name), `fall`, `rambla`, `arc`, `macba`, `way`, `pigeon`, `metro`, `eyes`, `panel`, `phone`, `stairs`, `offices`, `interview`, `carmel`, `coat`, `flight` (the greeting), `turn` (where to play). Order: `src/film/shots/index.js`; length and cues of each: `tools/score2.cut.json`.

## Norrsken House — review cut

`CUT=norrsken` selects a separate 59.4 s film. The default film is unchanged. `tools/norrsken.cut.json` holds 99 beats of 0.6 s. Page order lives in `src/film/norrsken/index.js`. Open `?film&cut=norrsken` to inspect the scenes; use the MP4 to review the timed soundtrack.

| Start (s) | Shots |
|---|---|
| 0–9 | `sea` 0, `batllo` 1.8, `guell` 3, `inside` 4.2, `pedrera` 6, `sagrada` 7.2 |
| 9–18 | `zoom` 9, `door` 13.8, `card` 15.6 |
| 18–43.2 | `fika` 18, `up` 23.4, `interview` 25.2 |
| 43.2–59.4 | `spa` 43.2, `mugs` 48.6, `roof` 51, `end` 54.6 |

Use the matching House game data and loader, not a mix of bakes. The shots need the Inner Flow rooms and `mood.js`, swimwear, and the `norrsken_house` exterior. The terrace replaces the town roof for both shots of the pullback. The spa shows the pool and a lounger, never a changing room or shower. The interviewers are Anselmo and Leandro of Remotely, as in the playable interview: `src/film/norrsken/remotely.js`, used by `interview`, `roof` and `end`. The address of the call to action is `ADDRESS` in `16_end.js`: `invite` in `src/film/dusk.js` draws it largest of all words, under "Play it free in your browser", from cue `address` to the last picture; at cue `beep` its lamp turns green. The camera there looks down far enough to keep the lit house above it.

From the repository root with `npm ci`, Chrome, FFmpeg and uv installed, set `BROWSER_SLOTS` to the shared slot directory. Set `CLIPS` to a private folder containing the MP3s named by `clip` in `tools/norrsken.cut.json`. These include Nerina’s film-only reply (`65d5e4896fc8b9b4.mp3`), not just the game voices. The cut checks each recording by SHA-256. `skip` and `keep` are start and end times in the original MP3, in seconds. Then run:

```sh
CUT=norrsken uv run --with numpy tools/film/mouths.py
uv run --with numpy,scipy,numba,pillow tools/score3.py
uv run --with numpy,scipy,numba,pillow tools/score3_check.py
CUT=norrsken node tools/film.mjs preview --jobs 1 --size 1280x720 --fps 30 --ss 1
cd work/film/norrsken
ffmpeg -i preview.mp4 -i score-b.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -movflags +faststart preview-b.mp4
```

`preview.mp4` is A (rumba). B (beach house) reuses the same frames. Each shot starts in a fresh browser. Check the per-shot output for failed links, page errors and camera or actor collisions. A failed render must not join an older shot. Preview files, scores and recordings stay in `work/`. Final rendering and distribution are separate decisions.

## The making — light, weather and surfaces

`CUT=making` selects a film of 73.2 s. The city comes together once, from lines to colour. Then every shot adds or changes one part of the light, the weather or a surface, while the camera moves. `tools/making.cut.json` holds the length of each shot and the seconds of each change; picture, words and sound follow it. Pages: `src/film/making/`.

| File | What it does |
|---|---|
| `craft.js` | switches for the parts of the light: `sun`, `sky`, `bounce`, `mirrors`, `haze`, `rays`, `water`, `glow`. Changes the text blocks of the lit shaders before the first one is built, only with `cut=making` |
| `change.js` | `craft` on a page: draws a picture without the new part and one with it, and lays them together along a line that crosses the frame |
| `leaves.js` | for a view into a crown (`glow` in `craft`): the sunlight that comes through leaves, sprays that fade out softly when seen edge-on, bark without seams at 4K |
| `rays.js`, `water.js`, `weather.js` | the sun in the air, the mirror of the water and the first rain, which the film otherwise leaves out |
| `best.js` | the highest quality level. Without it a browser may choose Low, which has no reflections and no sun in the air |
| `strata.js`, `front.js`, `clay.js`, `ground.js`, `scan.js` | the first shot: contours, streets, plans of houses by year, points of the laser scan, shapes, light, colour |
| `props.js` | `footprints`, `full` (the beach at midday), `moored` (all boats with their rails and ropes), `without` (leaves out things by the name of their material) |

`craft` on a page: `{ start: { mirrors: 0 }, steps: [{ t: [.6, 1.6], to: { mirrors: 1 } }] }`. Parts that are not named are whole. `water: 1` gives the largest water in sight a true mirror, `weather: 1` lets it begin to rain without a jump in the sky.

    uv run --with "laspy[lazrs]",numpy,scipy,pyproj python tools/film/scan_points.py folder/with/laz work/film/making/scan.bin
    node tools/film/game_sounds.mjs work/film/making/game <names>      the list stands at the top of making_score.py
    uv run --with numpy,scipy,numba,pillow python tools/film/making_score.py work/film/making/score.wav
    CUT=making node tools/film.mjs final --jobs 1

- The scan needs the tiles 429581 to 432585 of the ICGC's LiDAR Territorial (about 320 MB each). It was flown from 2021 to 2023, so the tower of Jesus is not finished in it.
- The closing card is shared by all films of the game and is not in this repository. Put it at `work/film/making/card-4k.png`: 3840 x 2160, transparent.
- The words must stay true. The game follows no rays through the scene, so no text about it may say that it does.

## Make it again

    node tools/film.mjs final [ids]      3840x2160, 60 fps, 12 slivers of time a frame -> work/film/film.mp4 (--hd: 1920x1080)
    node tools/film.mjs preview [ids]    960x540, 15 fps, fast -> work/film/preview.mp4; with ids only those, e.g. preview-coat-wish.mp4
    node tools/film.mjs still "wish@7.8" [--final]      large single pictures in work/film/stills

Finished shots are kept in `work/film/final` (or `preview`). If the job stops, run it again: only missing or changed shots are drawn. Any change to the game (code or data files) counts, so after a merge every shot is drawn again. `node tools/film.mjs plan` lists what is still to do; naming a shot always films it again.

| Also | |
|---|---|
| `sheet arc 5` | five pictures a second of one shot |
| `check` | cameras or riders through walls, posts and trees |
| `look name "x,y,z>x,y,z@35" --time gold --sun 316,8` | try a camera anywhere; --sun: bearing and height of the sun |
| `still id@1.5 --set '{"ev":.4}'` | try other values without touching the page |
| `node tools/santa.mjs sheet` | the man himself in a studio, without the city (10 s) |
| `node --test tools/film/film.test.mjs` | checks that need no browser |
| `uv run --with numpy,scipy,numba,pillow tools/score2.py` | the soundtrack; `all` runs it first |

In a browser, `?film` plays the film, `?film=wish` one shot. No film code is loaded without `?film`.

## A shot

A page in `src/film/shots`, named in `index.js`. The music runs at 100 beats a minute (one beat is 0.6 s) and each shot lasts a whole number of beats.

| Field | Meaning |
|---|---|
| `beats`, `take`, `warm`, `clock` | length; a number that picks other traffic and people; unseen seconds of town life before the first frame |
| `time: [[0, 'gold'], [3, 'dusk']]` | hours, blended smoothly: dawn, two, afternoon, late, gold, sunset, dusk, blue, dark, lit, wish. `sun: { az, el }` moves the sun |
| `steady: 1` | sets the light anew at every step. For a slow change of the hour, which flickers at its ends without it |
| `wet`, `ev`, `warmth`, `fade` | rain, exposure in stops, colour; a number or `[[t, value], ...]` |
| `haze` | one number: how thick the air is, 1 (left out) as in the game. Below 1 it also thins the blue that the game lays over distant buildings |
| `far` | that blue by itself, 0 to 1, where it shall not follow `haze`: `sagrada` keeps all of it, for it makes the name white |
| `cam.keys: { t, p, look, mm, on }` | place, target and lens. `on: 'lead'` or `'bars'` counts `[right, up, ahead]` from the bike; `lk: 1` stands still and looks at the rider. Any key on `'bars'` is seen through the rider's eyes, with gloves and sleeves |
| `cam.snap: [[t, mm, seconds], ...]` | **snap zoom**: at t the lens jumps to mm in so many seconds (.18), swings a little past it and rests |
| `cam.f`, `cam.fine`, `cam.close` | depth of field (0: everything sharp); so many times more slivers, for a wide open lens close up (4); nearest thing drawn, in metres |
| `cam.focus` | metres to what is sharp: a number or `[[t, metres], ...]`. Left out, it is the distance to `look`, which is wrong for somebody who leans towards the lens. A preview without slivers draws everything sharp, so look at a `still --final` of every close shot |
| `cam.hand`, `bank`, `log`, `leave` | hand shake, leaning with the bike, falling evenly by height, when the camera leaves the rider's eyes |
| `cam.keys[].stop` | the camera comes to rest at this key, however fast it arrives |
| `sea: 1` | **heights above the sea** in this shot, for camera and flight. Without it every height is metres above the ground at that very place, so a shot on a slope is written as on the flat |
| `cells: { reach, max, ring, add }` | which cells of the city stand: `ring` (1) round lens, rider and `centre`, and all that lie in the picture up to `reach` metres (1500; 3200 from the air), at most `max` (90), the nearest first. All are built before the first frame |
| `marks: { reach, max }` | landmarks in the picture up to `reach` metres (3000) are built in full, at most `max` (70) |
| `cuts: [{ t, cam, from }, ...]` | **quick cuts inside the shot**: from second t another camera, whose keys count from the cut. `from` sets the rider's clock to another second of the story |
| `words: [{ t, len, kind, text, ... }]` | **words on the screen**: `combo` (`times`, `at`), `points`, `passed` (MISSION PASSED, `under`), `stamp`, `say` (`who`), `meter`, `title` (`under`, `y`, `size`; `hold: 1` does not fade). Drawn at the size of the picture: `src/film/words.js` |
| `lead.who` | `'hidden'` (when left out): navy overcoat with its collar up, grey scarf over the chin, wool cap, bike helmet, gloves, face in the shade; `'santa'`; `'nerina'`, the rider of the game |
| `lead.ride: { pts, speed, start }`, `lead.wheelie` | road and speed; the angle of the front wheel, `[[t, degrees], ...]` |
| `lead.air: [[t, [x, y, z]], ...]` or `'pen'` | in the air; `nose`, `tilt`, `along` steer the bike: see `Part.fly` in `lead.js` |
| `lead.ways: [{ air, nose, tilt, lean, road }, ...]` | several flights in one shot, each from the second of its first key. `road: 1`: heights over the ground, and the bike tips with the slope: a run-up and a leap |
| `lead.off` | the second at which overcoat, scarf and helmet fly off and the red cap springs up. They are gone 1.6 s later, about 5 m behind him. `veil: 1`: the wool cap stays on and nothing on his head gives him away |
| `lead.undress: 1`, `undo`, `lid`, `hands`, `foot` | he takes the coat off **with his own hands**: `undo` (0 to 1) opens it, at `off` it leaves the shoulders, half a second later he flings it away, at `lid` the helmet goes. `hands: { L: [[t, place], ...], R }`: places are `bars` and those of `HANDS` in `santa.js` (`lapel`, `wide`, `shed`, `fling`, `helmet`, `away`, `high`, which waves). `foot`: his left foot on the ground |
| `lead.smile`, `laugh`, `wink`, `brow`, `open`, `blink` | 0 to 1.2; 0 to 1 ("ho, ho, ho": jaw, belly and shoulders, 2.6 a second); 0 to 1 (his right eye); brows up; mouth open; the seconds at which he blinks |
| `lead.cuff`, `eye`, `look`, `wave`, `stand`, `wind`, `tray` | a white cuff peeps out; how much he looks into the lens; `[right, up]`; ...; `tray: ['parcel', 'pigeon', 'cap']`. Tracks: a number or `[[t, value], ...]` |
| `key: { p, at, k, c, angle, reach }` | the film lamp, held beside the bike; `off: [east, up, south]` instead of `p` keeps it on one side of the world, however he turns. `p` and `at` may be tracks |
| `free: [x, z]`, `lock` | the nearest hire bike leaves its dock, the lead has it; at second `lock` the lamp of that dock turns from red to green |
| `bird: 1`, `leaves: 0` | the game's own pigeon on the tray; no leaves in the wind |
| `wish: { at, yaw, width, size, drop, times, rider }` | the letters: see `src/film/wish.js` |
| `build` | `heaven` (sky, moon, stars), `flare` (the star with rays), `trail` (sparks behind the bike; `way`, `with` and `clear` for a camera that flies along), `breath` (in the cold), `fairLights` (wheel and tower on the Tibidabo), `ramp`, `folk`, `grade` and more: `props.js`, `heaven.js` |
| `cues`, `crowd`, `pigeons`, `traffic`, `gap`, `empty`, `dress`, `free`, `cloud`, `lights` | vehicles on cue, people in a square, birds and when they rise, how busy, clear road ahead, places kept free, any game model, the dock that is emptied, cloud to fall through, city lights from the air |

## Santa, and the coat that hides him

`src/film/santa.js`, on the bones and poses of `src/hero` (rig, body, `ride`). Made by `tools/film/santa_bake.py` (45 s): body and clothes are distance functions, some 400,000 hairs of beard, fur and nap are single curves; velvet, wool, knitting, leather, snow and the eyes are worked out in the shader, so nothing gets coarse in a close-up. The face is a character of the Rocketbox library (`santa_head.py` takes it out with Blender), made kinder in `kinder()` (round, full cheeks, broad nose, larger eyes) and painted in `paint()` (red cheeks, fine veins, laughter lines).

- **Expressions**: `faceMove()` in `santa.js` is one field for smile, wink and jaw. Skin, beard, moustache and every hair go through it, so they stay together. Lids and brows are bones.
- **Coats** are modelled with lifted arms (`UP2`, `LOW2`) and carried back to the rest pose by `lowered()`; `spread()` lets the weights run along the cloth. So there is cloth under the arm, and no crease when he waves.
- **What hides him** is `cloak`, `scarf`, `toque`, `helmet`; `FLY` says how each leaves him.
- The title's address: `ADDRESS` in `src/film/shots/20_turn.js`.

    blender -b --factory-startup --python tools/film/santa_head.py -- Male_Adult_03.fbx head.npz
    python tools/film/santa_bake.py head.npz folder/of/Male_Adult_03

`tinyCap()` is the pigeon's cap: put it on any bird's head, its foot is at the origin.

## The letters

`tools/film/letters_bake.py` turns the outlines of Great Vibes into triangles and finds the way of the pen (`WAY`: the points each letter's stroke passes). `Print.fine` in `look.js` draws them apart from the town, at every sliver, and lays them over the finished print: no glow, grain or film curve touches their edge. Anything else that must stay razor sharp can be added to `Print.fine`.

## People, a pigeon and a room

| | |
|---|---|
| `set: 'office'` | a stage of its own instead of the town: `src/film/office.js`, the interview. `SETS` in `src/film.js` names them. The set moves everything itself; `look` is its film stock, `play` its parts |
| `['players', [{ id, at, yaw, look, L, R, smile, brow, ... }, ...]]` | people of the fine grade (`docs/FACES.md`) for close shots: `src/film/player.js`. `look: [[t, place], ...]`, hands from `HANDS`, `lines` move the lips, `holds` a thing until a second, `v` and `side` metres gone, `fall`, `splash`, `from` |
| `lead: { who: 'pigeon', ways: [...] }` | the pigeon flies the shot. Each way is a flight of its own on the story's clock; a cut reaches it with `from`. `flap`, `fold`, `brake`, `fan`, `sits`, `watch`, `food`, `size`: tracks. Keys on `'bars'` look through its eyes |
| `['tray', {...}]`, `['drop', {...}]` | the pigeon in the rider's tray, and what it lets fall: `src/film/pigeon.js` |
| `['slip', {...}]`, `['macba', { at, bearing }]` | something that slips out of a hand (`folk.js`); the white front of the museum with its plinth and steps (`macba.js`), for the map has only a plain block there |

**Practice interviews (`offices`).** The first three job titles come from the Supersonik, Factorial and Perk adverts in `public/data/interviews/`. The fourth uses a [Barcelona night shift in Amazon Logistics](https://www.amazon.jobs/en/jobs/10613846/logistics-scheduler-eu-amzl-central-operations-speed-team). The dialogue is fiction, not a hiring offer. Amazon is a scene in the film, not an extra playable company. The four rooms open a beat apart. The selected room fills the frame before Isaura speaks.

Rebuild the four plates together with `node tools/film.mjs plates office_supersonik office_factorial office_perk office_amazon --jobs 1` before filming `offices`. The fourth plate plays the lead-in to `interview`. If its camera or cast changes, film both shots again. `15_offices.js` uses `[left, right, top, bottom]` masks in frame fractions. A two-value mask still spans the full height.

**Whose office it is (`interview`).** `BRAND` at the top of `src/film/amazon.js`: `'amazon'` (standard) or `'none'`: the same room, poster, parcels and jackets without any mark, other words on the poster (the motto is Amazon's too), and NIT DE REIS LOGISTICS on the glass. After a change, regenerate `office_amazon` and film `offices` and `interview` again. The mark belongs to Amazon. Its letters and the smile are strokes and curves in `src/film/amazon.js`; no picture of it is in the project. The jackets are cut by `courier()` in `tools/people/fine/wardrobe.mjs` in white cloth; `src/film/jacket.js` draws on them, from the place of each spot on the hanging jacket, the blue yoke, the reflecting band, seams, zip and signs, so these follow every fold and stay sharp in 4K.

**A shot that is not there yet.** `"off": true` in `tools/score2.cut.json` keeps it out of the score; `tools/score2.py with=<id> out=<name>` plays it all the same.

**Under the ground (`metro`).** `set: 'metro'` is `src/film/metro.js`: the true Urquinaona (`src/transit/special/urquinaona`) and a train of the 2100 series, built for the film alone, without the game's clock, player or passengers. Places are those of the station's own frame (`urquinaona/plan.js`). `play.parts` says which part of it plays from which second (`steps`, `gate`, `platform`, `doors`, `ride`, `leave`); `train: { in, v, stop, lamps }` is the second its front leaves the tunnel, its speed there, where it stands and how bright its lamps fall on the tiles; `others` are people who wait. The ride stands still: the tunnel goes by, 5 m a lamp. The hall's shader has room for ten lines of light and uses them all, so the train borrows the one farthest from the lens. `alone: 1` on a camera leaves the guest out. The gate he taps is `src/film/gate.js`: a finer machine that stands over the station's own, with steel that mirrors the hall (filmed once from the reader's place), the lamp, the edges and red discs of the wings, the card, and the yellow panels of the way down. He gets off at Maragall: most stations of the line have a wall between the tracks, and one would see only black through the window. `him` in `look` is the place of his eyes.

**The house (`house`).** `set: 'house'` is `src/film/house.js`: the baked Norrsken House of the game (docs/NORRSKEN.md) with the film's own hour, people and doors. Places are metres of the house, as in `tools/norrsken/views.mjs`: x along the building, z = 0 the sea side, z = 27.4 the front door, y = 0 the floor of the hall. Floors by number: −1 (y −4.3), 0, 1 (4.1), 2 (7.9), 3 (11.7), 4 (15.6), roof 5 (19.5). An eye stands 1.6 above its floor. Everything is written in the shot's page, which may hold functions of the second but imports nothing of the game:

    export default { id: 'fika', ..., set: 'house', cam: { f: 0, keys: [{ t: 0, p: [37, 1.6, 2.4], look: [27, 1.6, 7], mm: 28 }] }, play: { hour: 'morning', crowd: 1, players: [...], props: [...], doors: {...} } }

| `play` | |
|---|---|
| `hour` | `'morning'` (sun over the sea), `'noon'`, `'golden'` (low sun from the city side), `'night'`; or `{ like: 'golden', sun: [r, g, b], dir: [x, y, z] towards the sun, day: [r, g, b] daylight in the bake, lamp: 1, sky: [r, g, b] }`. `wet`: 0 to 1. Exposure is that of the game on that floor; the shot's `ev` and `look` come on top |
| `floor`, `floors` | the storey the shot plays on, and the groups that are drawn (8 is the staircase, 9 the courts). Left out, both follow from the camera: all that its eye sees anywhere in the shot is there from the first frame, so nothing pops |
| `players` | people for close shots, each lit by the light in the air of the room round them, with the sun behind the walls of the house. `floor` if it is not the shot's own, `name` to look at them |
| ... `{ who: 'nerina', at, yaw, look, pose, hands, holds, sit, seated }` | the lead (`src/hero.js`). `look: [[t, place or name or 'lens', how far the chest turns, seconds], ...]`; `pose`: what `strike` in `keyart.js` takes, or a function of the second; `hands: { R: { at: [[t, [x, y, z]], ...] the wrist, fingers, palm: directions, grip: relax, flat, push, pinch, card, mug, fist, pole: the elbow, k: 0 to 1, point: 'card' or centimetres in the hand, if `at` is not the wrist, lean: how far she bends for it (.12 m) } }`; `sit`: height of the seat, `seated: [[t, 0 to 1], ...]` |
| ... `{ id, head, at, yaw, look, L, R, smile, lines, holds, ... }` | the fine grade, as in `['players', ...]` above; hands also `mug`, `sip`, `phone`, `folded`, `pocket`, `hip`, `strap`, `tray`, `table`; `cast`: one of the library as they are |
| ... `way: { pts: [[x, z], ...], speed, start, from }` | instead of `at`: they walk it with their soles on the floor. `speed`: metres a second or `[[t, v], ...]`, `start`: metres gone at second 0, `from`: the second they set off. Nerina's way may lead over any stair of the house: her height and every sole follow the steps. With `yaw` as well, that is where they look while they stand still |
| ... `seat: [x, z]`, `y` | on the nearest seat of the house, whatever its height; another height of the floor, also a function of the second (stairs, a lift) |
| ... `holds: { thing, side, from, to, by, turn }` | `mug` (`color`, `coffee: 0`), `card`, or anything of `src/people/things.js` and `src/pigeon/held.js`; a list for several |
| `props` | `{ thing, at: [x, y, z], yaw, size, from, to, contact }`. `at` may be a function of the second, or a list `[[x, y, z, yaw], ...]`: 144 mugs are one drawing |
| `crowd` | `1`: the members of the game, a fourth of the seats taken, and those at the counters; none where the lens or a player comes near. `{ share, staff: 0, take, keep: [[x, z, radius], ...], list: [{ id: 'polo_man', at, yaw, way, seat, L, R, has, gest }, ...] }`; `id` as in `src/people/cast.js` |
| `doors` | `turn: [[t, degrees], ...]` the wings of the revolving door; `gates: [[lane 0 to 3, green at, opens at, shuts at], ...]`; `lifts: [[floor, 1 to 3, opens at, shuts at], ...]` |
| `mirror`, `focus` | the place from which steel, glass and eyes mirror the house (left out: the first of the players); round whom the fine shadows fall |
| `build` | `[async ({ L, scene, room, roomOf, players, THREE }) => ({ root, tick(t, camera), free() }), ...]`: anything else. `room.dress(object)` puts materials of three.js into the light of the room |

More for `build` in this stage, each in a file of its own under `src/film`; a page loads them inside the function, `async s => (await import('../guests.js')).guests(people, things)(s)`:

| | |
|---|---|
| `guests.js`: `guests(people, things)` | people of the library who hold things. A thing goes its own way (`at`, `turn`: functions of the second) and `reach` leads the hand to it, so nothing floats between two hands |
| `climb.js`: `climb(stretches)` | Nerina on a stair: `falls` says when and where each foot comes down |
| `steam.js`: `steam({ at })`, `lamps(list)` | steam over a cup; film lamps that light faces and things but not the house |
| `shift.js`: `shift(name, from, to)` | moves a thing of the house for one shot |
| `swum.js`: `swum()` | towel and wet hair |

**The roof in the town (`['terrace', {...}]`).** `src/film/terrace.js` sets floor 5 of the baked house on the house that stands in the town, so one flight leads from a mug on the roof out over the beach (`roof`, `end`). Its light is written as tracks (`day`, `lamp`, `sun`, `glow`, `room`) beside the shot's own `time`. `norrsken/party.js` has the people and their mugs for both shots: `party(sun, from)`.

A camera outside the front door (z > 27.4) brings the street front along. `check` tells when the lens or somebody goes through a wall, and when two people stand in one another.

**One table for words.** `lines` of a shot in `tools/score2.cut.json`: who says what, from which second, how long at most. `tools/score2.py` leaves the places for the voices there, the subtitles read it, and

    uv run --with numpy tools/film/mouths.py

measures how loud each line is, sixty times a second, for the lips (`public/data/film-voices.json`). Put a recording at `work/film2/voices/<id>.wav` and run it again: until then the Mac's own voice stands in. A shot's page must not import anything of the game: `tools/film.mjs` reads it outside a browser.

Invented faces of the fine grade, whose bodies still play: `film-isaura2`, `film-garcelan2`, `film-churro`, `film-lladre` in `tools/people/cast`; their heads come from the library.

## The new pieces of the cut

- **Display.** `hud` lays the game's display over a shot (`src/film/hud.js`): meter, points, trick, map, ways to go, speed. All of it is a function of the shot's time; the map is the game's own. The hire meter is seen once: it springs up when he takes the bike (`fall`), goes in `rambla` and never comes back (`gone: { meter: 1.2 }`, after that `-1`); the points then stand in its place. What the game draws (display, spoken lines, answers, MISSION PASSED) stands in the type of the game, `SANS`; what the film says (the name, Walk, Ride, Fly, the last picture) stays in Cabin. A test checks that the points go on from shot to shot.
- **Plates.** `set: 'plates'` (`src/film/plates.js`) lays finished pictures side by side or shows one folder: `way`, `offices`, `eyes`. `node tools/film.mjs plates way_walk` films a part into `work/plates`; the parts stand in `PARTS` in `index.js`. For a film in 4K add `--size 3840x2160 --ss 1`: every picture of `way`, and the first and last of `offices`, fill the whole screen at some moment.
- **The last shot (`turn`).** `tools/film/turn/make.sh` draws keyboard, table and pigeon into `work/plates/turn`; `src/film/cafe.js` lays them together. `taps` in the cut table are the beats of the four keys: beak, light and note all follow them (`story.mjs`, `score2.py`). The keyboard is the Spanish one.
- **The girl (`eyes`).** She looks up, knows him, looks at her sleeping grandmother and beams; the grown-ups round her see only their phones. Drawn in Blender Cycles, 216 pictures, 60 a second, some 12 s each, or 25 s at `--size 3840x2160 --samples 40`, which a film in 4K needs:

      blender -b --factory-startup -P tools/blender/girl.py -- eyes work/plates/eyes [--frames 1-216/2,2-216/2] [--size 1920x1080] [--samples 96]
      blender -b --factory-startup -P tools/blender/girl.py -- still out.png --smile .2      one picture to judge the face

  Pictures already there are left alone, so a stopped job goes on: empty the folder after a change. `eyes_pose()` is her acting, with the cues of the cut table. Her smile is `grin()` (corners more up than out, the cheeks up to the lids); the mouth is a mesh of its own (`arch()`, `mouthskin()`) with teeth up to its corners. Her head is `Female_Child_01` of the Rocketbox library, made a little younger in `younger()`; `grin()` makes a true smile out of the bones of her mouth, for the library's own is 4 mm wide. Broken fringe, combed sides, loose locks and short hairs (`hair()`) and the two plaits (`Plaits`, made anew for every turn of the head) grow from it. The lashes stand on the lids themselves (`rooted()`), so they go with a blink. `tools/blender/car.py` holds the train, the grandmother and the commuters.
- **The inside of the temple (`inside`).** `set: 'temple'` (`src/film/temple.js`) is the room of docs/INSIDE.md with its own light, at the hour the shot names (`play.hour`). Places are those of the temple's frame.
- **What he brings (`coat`, `flight`).** `GOODS` in `src/film/string.js`: turrons of Foix de Sarria and presents, nothing else. The look comes from the shop's Christmas catalogue: gold board, brown satin, the bar of burnt cream with FOIX pressed into it. The mark (`public/data/film-foix.webp`) belongs to the shop.
- **La Rambla (`rambla`).** The runner wears a brick-red hood over a sand cap, sunglasses, a scarf, gloves and a crossbody bag in `src/film/ramblaOutfit.js`. This wardrobe applies only in the film. `src/film/stumble.js` stops the run cycle at contact, bends the legs and keeps the lowest point of the posed costume above the paving. The shopper's “Lladre!” is the first cry in `robbed-ca-01`, mixed as dialogue before the chase. “ATRAPA UN LLADRE!” earns 1,000 points on top of 10 for the near miss, carried into `arc`.
- **The doorbell (`panel`, `phone`).** Sets `panel` and `phone` are stages of their own; panel, door phone and hand come from `src/play/interview`. The phone's screen is a second scene, filmed live through a fish eye. The hand is the MakeHuman base mesh (CC0), exported by `tools/film/bell_hand.mjs`.
- **The stairs.** `set: 'well'` is the round stairwell of `src/play/interview/stairwell.js`, lit by `bell_well.js`. `PACE` in the shot's page gives footfalls a second; his steps, coat and the camera follow from it. Sun through the windows is a spot lamp that carries the picture of the glass; his clothes take only its brightness, because orange on navy turns crimson.
- **Isaura and Garcelan.** `crown()` in `src/people/rocket.js` seats a head of the library (`src/people/head/`, docs/HEADS.md: `mathilda` and `garcelan`) on a person of the fine grade, whose body, jacket, hands and poses stay. `HEADS` in `src/film/office.js` says how: `calm` lets the lids sink a little, `lock` takes away a strand that hangs into the face.
- **Small parts.** `Resident` (`src/film/resident.js`) seats or stands a whole person of the library and plays a score of docs/HEAD-MOTION.md, words included (`lines`): the interviewers of `offices`, those who wait in `metro`, and with `cast` in a `players` entry the old man of `rambla` and the bald man of `pigeon`. `head` there puts only a library head on a person of the fine grade.
- **Hair against the sky.** `tresses()` (`src/film/tresses.js`) rounds the library's flat hair cards and lays single strands along the outline: Isaura and Garcelan.
- **The wild hill.** `['clearing', [[x, z, radius], ...]]` takes high grass, shrubs and large stones away for one shot; `TRACK` and `HILLTOP` in `17_carmel.js` say where he rides, stops and lifts off.
- **The snap (`coat`).** At cue `snap` his thumb and middle finger snap, sparks burst (`burst`), the helmet is gone and the red cap is there; the string of presents wakes with it.

## How it works

- **The city.** `Film.views()` looks through the camera at 33 moments; `Town.stand()` pins the cells these see (`cells.pin`, `cells.stand`), `Town.landmarks()` builds the monuments, `Town.fronts()` the mouldings and shops along the way. Nothing arrives while the camera runs. The Sagrada Família, which in the game fetches its fine pieces as one comes near, has them all from the first frame (`FILM` in `src/models/sagrada_familia.js`). The light map is 16 cells wide with `?film` (5 in the game).
- **Heights.** The game is flat and lifts things when it draws. The film's camera is worked out in true heights and handed over as height above the ground, with the ground in `camera.userData.hold`. `q.out()` gives true heights too, so lamps, sparks and lenses agree on a hill; `q.y` stays the height above the ground.
- `src/film.js` stages a shot and draws it. `track.js`: curves and roads. `camera.js`: lens, snap zoom, cuts. `look.js`: hours and the print. `lead.js`: where the rider is. `santa.js`: who it is. `heaven.js`, `wish.js`: night sky and letters. `town.js`: a settled, detailed town. `actors.js`, `folk.js`: extras.
- The game steps at exactly 1/60 s. Camera, rider and extras are plain functions of time, and traffic is read between two steps, so each final frame is the average of 12 moments with the shutter open for half the frame. The same 12 pictures give smooth edges and a real lens blur.
- `Star` in `lead.js` is the only place that knows `src/hero.js`.
- `tools/score2.py` reads the cut, so music and street sound follow when a shot changes length. Voices: `work/film2/voices/<id>.wav`.

## Extras with a part, and the film stock
`build` also takes these (`src/film/folk.js`, `src/film/props.js`):
- `['folk', [{ who, at: [x, z], yaw, L, R, has, wear, see, v, y }, ...]]`: people of the crowd posed for the shot. `L`/`R` are arms from `HOLD` in `src/people/pose.js` or from `ARMS` in `folk.js` (point, up, call, offer, arm, film, wide, clap, cheer, wave, toss, shoo); `has` also knows `tulips`, `tulipsL`, `pinks`; `wear` changes colours by slot; `see` is a place or a function of time; `y: 0` stands on the road.
- `['gulls', [[x, y, z, heading, speed, bank], ...]]`, `['board', x, z, yaw, [big word, lines...]]`, `['prune', [[x, z, radius], ...]]` (street trees out of the camera's way).
- `['grade', { con, sat, cool, warm, bloom, key }]`: the look of this shot, and an eye that settles at once, so that exposure does not depend on how fast the machine draws. `sun: { az, el, si, exp }` also sets the sun's strength and the exposure. Any of them may be a track, `[[t, value], ...]`. The eye brightens a dark picture at most 2.3 times (`src/light/finish.js`): where it is at that limit, a higher `key` changes nothing and only `ev` does.
- `['mirror', [x, metres up, z]]`: the canopy of the Encants as a true mirror of what stands round that place. `['trail', { ..., seen: [from, to] }]`: sparks drawn only between two seconds, so that a cut does not land in the middle of them.

## The second film: its sound

    uv run --with numpy,scipy,numba,pillow tools/score2.py video

writes `work/film/score.wav`, `score.png` (spectrogram, loudness) and `score-scratch.mp4` (a card for each shot, on the beat). `tools/score2.cut.json` is the only table: length of each shot in beats, and cues such as `lock`, `splat`, `stamp` in beats from its start (negative: from its end). Change a number and music, noises and places for voices follow. `interview=34 out=other` tries another length without touching the table.

- `score2_band.py`: instruments and rooms. `score2_city.py`: noises. `score2.py`: the score, the places for voices, the mix.
- The carol is "Fum, fum, fum" as printed in *Segona serie de cançons populars catalanes* (1909). The band hides it until the coat falls. Its first three notes sound far away in the train, when she knows him, and get no answer; on the hill the horns finish the line. After half a beat of silence it comes whole. The second half starts at `lift` and is counted back from the first of `taps` in `turn`. There the orchestra falls silent, the pigeon plays four notes on the keys P, L, A and Y, and after a beat of quiet the last "fum" lights the name; `score2.py` chooses how often the call is sung. No sleigh bells before the coat.
- The film opens with the band over the sea. Inside the temple one chord takes the place of the band. `eyes` is nearly silent: train, a heart that misses a beat, her breath, a small laugh. `snap` has the crack of the fingers and a run of small bells.
- The lines and their times go to `work/film2/voices.json`. Recordings go to `work/film2/voices/<id>.wav`; stand-ins lie in `robot/`. "Qui és?" is a stand-in, made with `uv run --with numpy,praat-parselmouth tools/film/mouths.py`.

## The film for Norrsken: its sound

    uv run --with numpy,scipy,numba,pillow tools/score3.py                               both versions, with stems
    uv run --with numpy,scipy,numba,pillow,mlx-whisper tools/score3_check.py hear        loudness, cues, clearness of the words, a chart

writes `score.wav` (A, a rumba) and `score-b.wav` (B, the house plays house) to `work/film/norrsken`; `CUT=norrsken node tools/film.mjs` joins `score.wav` to the picture. `tools/norrsken.cut.json` is the only table: move a cue and music, noises and voices follow.

- The beep of the NFC gate (A6, 1760 Hz) is the first note of the tune. The long note over the sea is the same A; the fall to the front door aims at it and stops one step before; the phone in the spa hums it an octave lower; it has the last word.
- `score3_morning.py`: sea to zoom. `score3_groove.py`: tune, house instruments, version A. `score3_beach.py`: version B. `score3_film.py`: noises by shot. `score3_house.py`, `score3_band.py`: instruments. `score3_desk.py`: table and mixer.
- The interview bass hums the tune and stops at the end of line `n2`, wherever that ends in the recording. Under the water the groove runs at half speed, so it stays in key, an octave down.
- `mouths.py` and `score3.py` share `work/film-norrsken/voices/<id>.wav` in this checkout, or the directory set by `VOICES`. Missing takes stop the mix. `voices.json` records the six filenames, start times and durations. The last line continues over the splash.

## Key art

The pictures behind the game's first screen, one for each way to go: `key_bike`, `key_pigeon`, `key_walk` (the platform) and `key_street` (the hill at blue hour). They are pages like any other but stand in `KEYART` in `src/film/shots/index.js`, not in the cut: `still` finds them, length, score and tests do not.

    node tools/film.mjs still key_bike@1.5 --final --subs 40 --fps 240     3840x2160; --fps 240 shortens the shutter, so faces stay sharp
    node tools/keyart.mjs <folder> key_bike@1.5=bike key_pigeon@0=pigeon key_street@1.1=walk key_walk@3.25=metro

`tools/keyart.mjs` lays a graduated filter over the logo's side (`SHADE`), takes specks out of the sky's photograph (`SPECKS`) and writes png, two sizes of webp and a tiny one in base64. `src/film/keyart.js` holds what the pages build: `sunglow`, `motes`, `lamp`, `birds`, `terraces`, `plumes` for the pigeon, and `strike`, which reads `lead.pose` (face, head, chest, hands of Nerina). `lead.gust` and `sway` blow her hair; `lead.walk` with `from: 99` has her on foot. A shot's `halation`, `grain` and `stars` (0 to 1) turn down the red glow of film, its grain and the drawn stars; `sun` may also carry any other field of an hour, such as `hor` or `pg`.

## The film for Norrsken: the interview

`CUT=norrsken`, page `src/film/norrsken/12_interview.js`, set `remotely` (`src/film/remotely.js`): the game's own meeting room (`office()` of `src/play/interview/office.js` with the `look` of the company), its table cleared, the corner behind the visitor dressed, the lamps set for each face as the game sets them.

- **Who.** Anselmo (`sm2`) and Leandro (`m15`), two fictional people of the library. Subtitle names stand in the page and in the cut table; a new name in the table asks for a new run of `tools/score3.py`, which gives the same sound.
- **Close: `closeup()`** (`src/film/closeup.js`), the field `close` of a `Resident` or `Sitter`. It makes a person of the library fit for a lens a metre away in 4K: round hands and sleeves, no seam at the neck, no skin through the shirt. `comb` draws single hairs into photographed curls, `strands` lays loose hairs over smooth hair (`tresses()`). The game's own people stay as they are.
- **People at a table, close: `Sitter`** (`src/film/sitter.js`), a `Resident` whose hands lie on things: `reach: { R: t => [how far, place, 'palm' | 'tip' | 'tips' | 'wrist'] }` moves the arm until that part of the hand is there. An arm reaches about .5 m from the shoulder; beyond that the body has to lean (`do: 'overTheTable'`). `phrases` lay the lips along a recording with pauses. Blinks stand at least 1.9 s apart and never on a cut; `lids: 1` (`src/film/lids.js`) gives Nerina smooth lids when her eyes shut.
- **Cameras.** `lit: { face, key, rim, fill, sky, sun, wide }` sets the lamps for one cut, `without: ['nerina']` takes away whoever sits where the lens stands. Cuts fall on thirtieths of a second; words must end on the same grid.
- **Words.** `src/film/dialogue.js` draws subtitles (`line`), the list with its cursor (`choice`) and the letters (`mission`) as `src/play/interview/ui.js` draws them now.
- **Things.** `src/film/mug.js`: `await mug({ coffee })` for a close view (11,000 triangles), `await mugs([[x, y, z, yaw, tilt], ...], { coffee })` for many in one draw call (500 each). Origin under the foot, handle at +x, print on both sides. `src/film/ticket.js`: the kitchen ticket, read from +z.
- **Voices.** `CUT=norrsken uv run --with numpy tools/film/mouths.py` cuts the game's recordings (`clip`, `keep` in the table) into `work/film-norrsken/voices/<id>.wav` and measures them for the lips.
- **Shade in a lens blur.** `finish.sliver` counts the slivers of a frame, so that the grain of the shade differs in each and vanishes in their sum.

## Credits

- Heads: "Male_Adult_03" (Santa), "Female_Child_01" (the girl), "Female_Adult_02" (her grandmother), "Female_Adult_05" (Isaura), "Medical_Male_01" (Garcelan), "Business_Male_02", "Female_Adult_09", "Female_Adult_11", "Male_Adult_08" (the commuters), Microsoft Rocketbox avatar library, MIT licence (`docs/licences/rocketbox-MIT.txt`).
- Letters: Great Vibes, The Great Vibes Pro Project Authors, SIL Open Font License 1.1 (`docs/licences/great-vibes-OFL.txt`).
- Moon: NASA's Scientific Visualization Studio, CGI Moon Kit (Lunar Reconnaissance Orbiter), public domain.
