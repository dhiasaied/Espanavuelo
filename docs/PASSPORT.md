# The Barcelona Passport

A notebook with a stamp for every monument the player goes to and photographs. It adds no city data and no second camera or map: the monuments are the landmarks of the game, the pictures come from the camera (`P`), the way there from the [GPS](GPS.md).

## Playing it

1. Go near a monument, on foot, by bike, by car, by metro or bus, or as the pigeon. A small sign names it once, for seven seconds, if it has no stamp yet.
2. Press `P`, get it into the picture and press `Space`. If it is on the picture and you stand near it, it gets its stamp.
3. `Esc`, then **Passport**, shows the monuments by quarter, the progress and the three routes. A monument opens with its text, its sources and every visit: photograph, date, hour of the game, weather and how you came.
4. On a monument, **Show on the map** makes it the goal and opens the city map. **Ride there** only sets the goal. **Take me there now** is the leap that the album has.

| Rule | Value | Where |
|---|---|---|
| Near | within 60 m of the walls, or 30 m of the place of the ghost picture | `REACH`, `SPOT` in `src/carnet/book.js` |
| One visit | pictures within ten minutes, made in the same way, light and weather; the newest replaces the one before | `VISIT` |
| By metro or bus | on foot, within ten minutes after getting off | `RODE` |
| At night | the light of the game is the night, chosen or by the clock | `visit.night` |

No stamp is given underground.

## Routes

| Route | Stops | Prize |
|---|---|---|
| Gaudí | 9 | Trencadís helmet |
| Seafront | 10 | Wave helmet |
| Barcelona by night | 9, and only stamps made at night count | City lights helmet |

The order is free. Stops are in `ROUTES` of `src/carnet/book.js`; the helmets are painted by `PAINT` in `src/hero/helmet.js`. She wears a prize at once, and **Esc → Tricks → Hat** changes it. They change nothing but the look.

## Keys

| | Keyboard | Gamepad |
|---|---|---|
| Camera | `P` | LB + ▲ |
| Aim, zoom | arrows or `W A S D`, `+` `–`; mouse: drag, wheel | sticks, LT RT |
| Take the picture, put the camera away | `Space`, `Esc` | A, B |
| Menu: move, press, back | arrows or `Tab`, `Enter`, `Esc` | cross or left stick, A, B |
| Menu: next tab | | LB, RB |

The gamepad and the arrow keys work in the whole menu, not only in the Passport.

## What is said about a monument

`tools/carnet/facts.mjs` holds the facts: what it is, by whom, and a year. Each names the record it stands in:

- the **heritage catalogue of the Ajuntament de Barcelona**, Open Data BCN, CC BY 4.0, as it is in `public/data/plaques.json`;
- **Wikidata**, CC0, by the number of its item.

`node tools/carnet/build.mjs` asks Wikidata, compares every fact with its record, and writes `public/data/carnet.json`. A name or year that its record does not hold stops it. What a monument *is* (its first words) is written by hand from the record and is not compared by the tool. Years are given as the record gives them, "dated" or "opened"; the catalogue does not say whether it means the start or the end of the work. Where the two records disagree, the Passport follows the city's.

To add a monument: it needs a model with `at`, a vantage point (`node tools/ghosts.mjs <id>`) and an entry in `facts.mjs`. Never fill a gap from memory; leave the fact out.

Landmarks without an own record are not in the Passport and stay in the album only, such as the offices round the harbour (`one_ocean_club`, `norrsken_house`), the towers of Marina Vela, `llotja_peix` and `corte_ingles`.

## What is kept, and where

Everything stays in the browser. There is no account, no key and no request to anybody.

| What | Where |
|---|---|
| Stamps, visits, finished routes | `localStorage`, `barcelona-by-bike-carnet` |
| Photographs, 240 × 180 | IndexedDB, `barcelona-by-bike-carnet`; `localStorage` is nearly full of the album |
| Helmets won | with the other hats, `play.hats` in `barcelona-by-bike` |

A damaged save loses only its damaged entries. Where the browser keeps nothing, the Passport lasts as long as the page, and the first stamp says so. Clearing the site's data clears the Passport.

## Files

| File | What it does |
|---|---|
| `src/carnet/book.js` | Rules and progress, without a page; tested in Node |
| `src/carnet/index.js` | Looks out for monuments, stamps after a picture, sets the goal, hands out prizes |
| `src/carnet/page.js` | The pages in the menu |
| `src/carnet/photos.js` | The photographs in IndexedDB |
| `src/play/focus.js` | Arrows and gamepad in the menu |

All of `src/carnet/` and its data (32 kB before zipping) load by `import()` after `allWarm` in `src/main.js`, when the city already stands, or earlier if somebody opens the page. Once a half second it measures the distance to the monuments; it adds nothing to a frame.

## Checks

```sh
node --test tools/carnet/book.test.mjs         # rules and data, part of npm test
node tools/carnet/build.mjs --check            # every fact against its record; needs the network
npm run build && node tools/carnet/play.mjs    # the whole way through the real game, needs Chrome
```
