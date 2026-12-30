# The inside of the Sagrada Família

She walks up to the Nativity front, presses E, and stands among the columns. The room is a world of its own, as the metro is (`docs/TRANSIT.md`): while one is inside, only `temple.scene` is drawn and the street rests. Everything loads when somebody comes within 110 m of the temple, never at the start; who has been inside once finds the room still standing.

## Files: `src/inside/`
| File | What it does |
|---|---|
| `index.js` | `Inside`, at `LDN.below.temple`: loading, in and out, keys and hints, guard, map marks, the picture |
| `plan.js` | the frame of the temple, the doors, `read()` of `public/data/inside/plan.json`, `floorOf()` (what stops her feet and the camera), `free()` (may somebody stand here). No three.js |
| `stage.js` | the scene and its lamps |
| `furnish.js` | puts it all together: room, light, life. A new part gets one line here |
| `room.js`, `stone.js` | the stone: unpacks `room.bin`, one new material for each room that is built |
| `light.js` and seven more | glass, sun, lamps: `docs/INSIDE-LIGHT.md` |
| `cover.js` | the picture that stands before everything while the way in from far away, or the street on the way out, is made ready |
| `visitors.js` | who strolls, looks up, takes pictures, sits; `hours()` is the real timetable |
| `seats.js`, `signs.js`, `sound.js`, `bird.js`, `map.js` | benches, six boards, echo and organ, the pigeon, the plan on the small map |

## Frame
That of `src/models/sagrada_familia.js`: +x along the nave to the Glory front, -z Nativity, +z Passion, 0,0 under the tower of Jesus, y 0 the floor. `toWorld`, `toOwn` and `turned` change over; in the scene the room is turned by 45 degrees and stands at its true height `temple.y`.

## The stone: `tools/inside/`
`node tools/inside/bake.mjs` builds everything in about 10 s into `public/data/inside/` (`--grey`: without the shading of nooks); `node tools/inside/check.mjs` holds the plan against the measures. Always both after a change.
| File | What it builds |
|---|---|
| `plan.mjs` | the plan: columns, walls, doors, windows, steps, benches, what stops her feet |
| `lights.mjs` | the outline of every single light of every window: 1,466 of them |
| `wall.mjs` | walls pierced by many lights, each with its own flared edge; folds in the concrete, walkway, small gabled doors |
| `ends.mjs` | the three ends: Nativity, Passion, Glory |
| `vault.mjs`, `column.mjs` | vaults round their lamps; columns by Gaudi's double twist |
| `stone.mjs`, `detail.mjs`, `furniture.mjs` | puts the pieces together; lofts, piers, doors; altar, canopy, organ, benches |

What the real room looks like, with sources and how sure each value is: `work/sagrada-in/reference.md`; what we changed after it: `changes.md` beside it (both outside git). Its windows follow the real inside, not the openings of the model outside: the two are never seen together.

## A part
`{ group?, enter?(door), leave?(door), step?(dt), frame?(dt, camera), street?(), key?(k), hint?(), drop?() }`. `step` runs with the world (before she moves, or with the bird), `frame` once a picture inside, `street` once a picture outside. `key` returns true if the key was for it. `group` is made ready before it is seen.

## Rules
- A visit ends in `end()`, by whichever way she goes: a door, the map, the place chooser. The people of the street are lent to the room, so whoever skips it leaves the street empty.
- Never add, hide or remove a lamp: the clothes of everybody would need new shaders. `stage.lamps` are there to be lit.
- Every material in the room is `aloof` (`src/land.js`); `furnish.js` sees to it.
- What a player reads must be true. The boards: columns (double the points of the star: the temple's article on the columns), light (its article on the glass), baldachin and organ (its booklet on the interior), 2010 (its history). The tortoises stand on the model of the front, which was measured and drawn after photographs.
- Not proven: by which door one leaves. In the game both open doors lead both ways. The temple is open at night here, with few visitors; the real one is not.

## Way in and out
E before the door in the street, or straight in: the place chooser, "Go inside" on the card of the sight, `temple.visit('nativity' | 'passion')`. `temple.stand(x, z, yaw)` puts her anywhere. `visit()` covers the screen with a picture at once (`cover.js`), lets the world stand still (`A.sleep`), gives the building the whole computer (`hurry` in `src/transit/kit/breath.js`) and puts the room first in the queue of new materials (`firsts.haste`): 1.6 s instead of 14 to 23. The street before the door is not built then; it rests while she is inside (`hushed`), so that nothing stumbles, and is built in `ahead()` when she leaves, behind its own picture. After a change of the room or its light draw the pictures anew: `node tools/inside/robot.mjs cover`.

A bike stays outside, and nobody steals it meanwhile. The save (`ui.saved.inside`) keeps `{ visits, signs, at, flown }`; `at` is the door she came in by while she is inside, and the next ride offers to go on there.

## Tests
`node tools/inside/robot.mjs <run> ...`, runs in `tools/inside/runs/`:
- `enter` both doors and the straight way, `life` boards, benches, altar, eyes
- `roam` three minutes on random ways, then into every corner and at every column: she and the camera
- `crowd` two minutes of the visitors: nobody in a column, a bench or a wall
- `bird` in, up, baldachin, wild flight, out
- `pace` every frame on the way in and while walking, cold (`FAR=1`: straight in from the Rambla and out again)
- `cover` draws the pictures of `cover.js` and the one of the place chooser
- `light` pictures at four hours (`HOURS`, `VIEWS`) and the time of the frames, `film` a walk as a film (`HOUR`)
- `again` in, away until the room is let go, in again: as bright as the first time
- `busy` what holds the page up while the room is built
