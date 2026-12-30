# How to put one more thing on every street

One object is **one file**: `src/models/<id>.js`. It holds the model (see `docs/MODELS.md`) and, in `meta.place`, the rule that says where it belongs. The game does the rest: `tools/bake.mjs` works out every place once, `src/props.js` loads the answer, `src/still.js` draws the copies near you.

```js
// src/models/cone.js : a traffic cone somebody forgot
export const meta = {
  id: 'cone', name: 'Traffic cone', kind: 'street',
  about: 'Under 180 characters, true, and the sort of thing a dry local would say.',
  place: { at: 'kerb', every: 80, chance: .2, districts: { poblenou: 1.4, gotic: .5, '*': 1 }, size: [.4, .4], tall: .75,
           out: .3, walk: 1.2, group: [1, 3], gap: .5, face: 'other', apart: 25, solid: .18, near: 16, far: 80, maxNear: 8, maxFar: 30 },
};
export function build(k, detail) { return { parts: { matte: [k.cyl(.03, .15, .7, 0xe5501c, detail ? 6 : 16, 0, .38), k.box(.4, .04, .4, 0x1b1c1e, 0, .02)] } }; }
```

```
node tools/shoot.mjs cone        the model by itself
node tools/placed.mjs cone       four pictures of it in the town: work/placed/cone.png. Works straight away, no baking.
node tools/placed.mjs cone --fresh     the same after you changed meta.place. Also --time golden|night, --rain, --away 9 --up 1 for tall things
```

**Do not run the catalogue or the bake when many people work at once.** Both write shared files. Whoever joins the work runs, once: `node tools/catalogue.mjs && node tools/bake.mjs`. Until then your model simply does not appear outside `placed.mjs`.

## The rule: every field of meta.place

| field | meaning | if left out |
|---|---|---|
| `at` | what kind of spot (table below) | `'kerb'` |
| `size` | `[along the kerb, away from the kerb]` in metres: the ground it covers. A model that faces along the street (`face: 'along'` or `'traffic'`) is turned, so give the size **as it stands**, not as modelled | `[.6, .6]` |
| `tall` | height in metres. Anything over 1.9 stays 95 m away from the 40 sights, so that it is never in a famous view | 1 |
| `every` | metres between tries (kerb, park, river, road) | 40 |
| `chance` | 0 to 1: how many of the tries succeed | 1 |
| `districts` | multiplies `chance`. Keys: a district from [BARCELONA](BARCELONA.md#districts) such as `gotic` or `poblenou`, or `'*'` for the rest. If you give `districts` without `'*'`, places not listed get none | everywhere the same |
| `streets` | any of `main` (the big avenues), `high` (busy through streets), `side` (ordinary), `lane` (service roads) | main, high, side |
| `by` | only in front of these buildings: `home shop pub office` | any |
| `out` | metres from the kerb (or the wall) to the middle of the object | just clear of the edge |
| `walk` | metres of pavement that must stay free beside it | 1.5 |
| `clear` | extra gap to other things | .12 |
| `apart` | least distance to the next one of its own kind | none |
| `group`, `gap` | `[least, most]` in a row, and the gap between | one |
| `jitter`, `turn` | untidiness: metres in and out, radians of twist | 0 |
| `face` | where the front (-z) looks: `road`, `wall`, `along`, `traffic` (towards oncoming drivers), `other` (anywhere) | `road` |
| `solid` | the bike bumps into it: `true`, a radius, or `0` for soft things. Long things get a row of posts; things over .9 m deep also turn walkers aside | true |
| `flat` | lies on the ground: needs no free space, may lie under other things | |
| `up` | mounted on a wall: height in metres or `[low, high]`. The origin of the model is where it is fixed | |
| `rail` | only at houses with railings (they stand 1.05 m out from the wall) | |
| `middle` | wall, home, office: at the middle of a bay instead of between the windows | |
| `high`, `fit` | `at: 'front'`: only on buildings `[low, high]` metres tall; stretch a model `fit` metres tall to the roof | |
| `max` | most copies in the whole town (then the luckiest, evenly spread) | 1600 |
| `order` | who chooses first: low numbers get the good spots. Big things 10 to 30, small 60 to 90 | 50 |
| `near`, `far` | metres at which the full model turns into the `detail 1` version, and at which that disappears | 18, 90 |
| `maxNear`, `maxFar` | most copies drawn of each. `maxFar: 0` means there is no far version | 14, 90 |
| `shadow`, `farShadow` | `false`: throws no shadow close by; `true`: also far off | yes, no |
| `colors` | a list; each copy gets one for its `tint` parts | |
| `dull` | the `tint` parts look like plastic or wood, not car paint | |
| `scale` | `[least, most]` | |
| `moves` | the model has `animate`: it uses the slower, moving kind of crowd. Prefer movement in a shader (see `wall_flag.js`) | |

| `at` | where |
|---|---|
| `kerb` | on the pavement along the kerb, both sides |
| `junction` | on the pavement, 3 to 6 m back from a junction |
| `wall`, `home`, `shop`, `pub`, `office` | against a wall. `wall`, `home`, `office` stand between two windows or doors; `shop`, `pub` before the shop window |
| `front` | against a whole house front, in as many modules side by side as fit (scaffolding, hoardings); one only, if `up` is set |
| `beside` | next to something: `of: 'station' busstop lamp bin signal bench tree dock crossing rank pub`, or the id of another placed model with a lower `order`; a list is fine. `off`: metres along the kerb, `within`: up to so many more, `both`: both sides |
| `park` | on the grass beside a path |
| `river` | along the river wall |
| `road` | on the road itself: `across: [from, to]` as shares of the width (-.5 left kerb, .5 right kerb). Only `flat` things: nothing solid may stand in the lane |
| `bay` | instead of a car in a residents' bay |
| `real` | where the city's records have it, see below |

## Where things really are
`tools/places.py` reads OpenStreetMap and the tables of Open Data BCN and writes `public/data/extras.json`: one list for each kind of thing, `[lat, lon, more]`. Only the bake reads it.

    uv run --with osmium --with pyshp --with shapely --with pyproj python tools/places.py <data/raw>     # 3 minutes; then node tools/bake.mjs

A model with `at: 'real'` takes its places from the list of its own name, or from the list named in `of`. `spots` says what is tried for each entry, best first: `bay` (a stretch of kerb in the place of parked cars; needs `road: q => ...`, which entries stand in the road), `here` (the very spot, then rings up to `reach` metres round it), `kerb` (along the nearest pavement, up to 14 m either way). `each: q => n` is how many stand in a row for an entry; where there is no room for all, half of them are tried. `quarter` also tries it turned by a right angle. `alone` leaves the entry out where a landmark of our own stands already. `water: true` is for what rises out of a pond.

- **Street bins** (`src/clutter/bins.js`) are single containers, one kind for each stream. `Placer.containers()` stands them in the rows the map has, in the road or on a pavement.
- **Terraces**: the tables of a licence, shared out over `terrassa` (five) and `terrassa_petita` (two).
- **Motorcycle bays** and **taxi ranks** are rows of the car park, kinds `m` and `t`.
- **Statues and sculptures** we have no model of get the nearest likeness (`likeness()` in the tool): a stand-in, not a portrait. The well known ones are landmarks with a model of their own. Murals and wall plaques are left out.
- Things that take room from parked cars are worked out for the cells round about as well, so that a street that crosses the rim comes out alike on both sides.

What you need not think about: nothing is ever put on a road (except `road`, `bay`), in a doorway, on a crossing (or its dropped kerb), at a dock, in a wall, in a railing or on top of another object. If you get few places, `placed.mjs` prints how many: relax `walk`, `chance` or `apart` first.

## What a good object costs
Up to 6,000 triangles near and a tenth of that far; two or three draws (slots `stone plain brick roof paint metal gold matte cloth` are joined into one; `tint`, `glass`, `glow` and each decal are one more each). Copies behind the rider are not drawn. Thirty kinds of object at three draws each, near and far, is about 180 draws in all, so spend them well: lettering on something seen at 15 m is worth a draw, a badge is not. Textures of 512 or less. Everything is made while the game loads: keep `build` under 20 ms.

## Clutter
`src/clutter/` holds some thirty kinds of small untidy thing, each in two to nine versions: racks of unlike bicycles, hire bikes (some fallen over), sacks and cardboard, trade bins, bar tables, kegs, roll cages, works barriers, cones, bent bollards, guard rail, pay machines, boards, alarm boxes, notices on lamp posts. A kind is `{ id, n, place, build(k, far, version) }`: `place` is the same as `meta.place` above, plus `maxLean`, `same` (neighbours share a version), `rare` ({ version: how often it may appear }), `ends` (walls: only at the two ends of a front, away from the windows) and `posts` (solid only at these distances along the object: `row`, five bollards in one copy). Not in the album.
All versions of all kinds share three batches (near, far, lettering on one 2048 sheet), so a new kind costs no more draws; use only slots known to `uber()` plus `tint`. `index.js` picks the nearest copies when the rider has gone 5 m or turned. Low quality draws the simple shapes only. The simple shape must keep every big part (basket, panniers, mudguards), or things change as you ride up; lettering stays on out to 2.6 times `near`. Look with `C.level = 0` against `C.level = 2` from one spot. `max` in `place` is meant for a town of 118 cells: one cell gets `max * 1.32 * 1.4 / 118` at most, or a quarter of `max * 1.32` where `named` or `districts` (without `*`) keep a kind to a few streets. Each copy costs about 11 bytes in the cell's `.street.json`.
`age.js` is `uber()` with dirt, rain runs, faded paint and rust, different on every copy; `weather(fleet)` gives it to anything that stands still. Old posts and boxes lean a little: `LEAN` in `props.js`.
Nothing solid is placed where it would catch a bicycle in its lane (`inLane`) or on the way from the street to a dock. After changes: `node tools/bake.mjs`, then the `docks`, `lanes` and `starts` tests.

## Parked cars
Rows live in the `.street.json` of the cell of their middle, and all together in `parked.json`, as `[street, side, from, to, kind]` in metres along the street (`p` bay, `t` taxi rank, `m` motorcycles, `v` van where nobody may stop, with its hazard lights going). `src/parking.js` fills them, always the same way, takes the yellow lines out from under them and paints the bays.
A row takes 2.1 m of road. A narrow one-way street that an errand in src/jobs.js leads the wrong way up stays free of cars, so rider and oncoming traffic can pass. One-way streets under 4.9 m wide and two-way streets under 6.4 m have none; up to 7.4 m (one-way) and 8.8 m (two-way) they have one side only, except quiet residential streets of 6.9 m and more, some of which have both, as in life. Those have a 2.7 m lane down the middle, so through traffic keeps away from them. None on the big avenues, near crossings (9 m; 15 m at zebras), signals (11), bus stops (17), docks (8.5), junctions, sights, and where a job starts or ends.
`streets.parking.lane(e, s, dir)` is where to ride; `.drive(...)` is where cars go; `.room(e, s)` is the free road left and right of the centre line; `.bump(p, r)` keeps a wheel out of a wing.

## Traffic signs and buses
- `node tools/signs.mjs [folder with the map] [--land folder]` writes `public/data/signs.json`; `src/signs.js` draws it cell by cell and `src/models/senyal.js` holds the faces. The city's own inventory (Open Data BCN) says what stands where, the street graph which way it looks and whether it is true there. No new sign goes up by chance: add a rule to `suits()` or `put()` in the tool, and a face with the same name to `FACES`.
- `node tools/zones.mjs <trams.csv>` writes `public/data/zones.json`: the colour of the parking bays on each side of a street, blue, green or loading, from the city's table; a side it does not name is white. It names streets by number as well.
- `python3 tools/buslines.py <gtfs.zip> ...` writes `public/data/buslines.json`, the streets that real bus lines use. It names streets by number, so run it, too, after the map is made anew: a file for another map is ignored.
- `node tools/right.mjs [traffic] [parked] [signs]` checks that everybody keeps to the right and that the signs tell the truth.
