# The light inside the Sagrada Família

`src/inside/light.js` lights the room that `src/inside/room.js` builds. Real sun, real hour: the place of the sun is worked out from the clock of the city (`src/transit/clock.js`), not from the four fixed skies of the street. In December the morning sun comes straight up the nave from the Glory front, at midday through the gold and orange of the Passion side, and at five it lies level and red across the columns. The Nativity side then has only the sky behind it.

## Hanging it in
In `src/inside/furnish.js`, after the group of the room stands at its place and before anything is drawn:

    const { light } = await import('./light.js'); const Li = await light(I, R, breath); R.light = Li;   // R.raw or R.plan: plan.json as it is
    R.life.unshift(() => Li);

and in `Inside.render`: `(this.room.light || b).swap()` in both places where `b.swap()` stands. That is what lets people take the colours of the place they stand in. `I.bodies?.()` may give `[{ x, y, z, h }]` in the frame of the temple: the first eleven throw a shade into the coloured patches, besides her own.

## How light gets to a stone
1. **Panes** (`windows.js`, `glass.js`). Every opening of plan.json gets a pane with a tone: two of the rows in `TONES` and how they are mixed, piece by piece (`toneOf`). The pattern is a rule in the shader: irregular pieces that fan out from a point below the window, discs of rings and rays, lead of uneven width, streaks, bubbles. It is worked out for each picture, so it is sharp at any distance. All panes are also drawn once onto one sheet (2048 x 2048) as colours the sun shines through.
2. **Sun** (`light.js` `cast`, `lit.js` `sunAt`). The room is drawn from the sun: once its depth, once the panes. One look into each tells every place what colour of sunlight reaches it. Drawn anew only when the sun has moved by .07 degrees, which is about every 17 seconds. Both get softer the longer the way from the glass.
3. **Light from all sides** (`field.js`). A coarse grid of 50 x 31 x 32 places holds how much light arrives and from where: from every group of panes, every patch of sun on floor and walls, the openings of the vaults, the lamps. Six slices a picture are worked out anew while the sun moves on.
4. **Floor** (`lit.js` `floorMirror`). The polished floor mirrors the windows out of the sheet; a small map of distances to the columns tells where one stands in between.
5. **Air** (`shafts.js`), **lamps** (`lamps.js`): ovals on the knots, evangelists at the crossing in our own simple lines, lamps under the lofts, forty-nine round the baldachin.
6. **People and things in the game's common materials** read the same light from a map of the town (`lTown`) that is drawn from the grid; `swap()` puts it in place.

## Why it looks bright and full of colour
Held against 50 photographs of the real room (`work/sagrada-in/looked/commons`), in numbers: how light, how strong in colour, what colour pale stone has.
- **The light a pane throws is not the mean of its colours.** `FLOOD` in `windows.js` has a clear colour for each tone; mixed honestly, all glass together gives brown.
- **White stone is white by day** (`whiteAt` in `light.js`): red to green 1.04, blue to green .88, as in the photographs. Only when the low sun comes through the Passion side does it keep half of that gold. Sunlit patches keep all their colour; they are what one sees.
- **Blue stays the blue of the sky.** Where gold and blue light meet, stone turns grey, not violet (`E.g` in `lit.js`).
- **Shade stays dark.** The finishing pass of the street opens deep shade; in here only a little (`open` in `LOOK`).
- **The eye opens in the morning**, when less light comes in (`exposure`, `USUAL`).

## Numbers to turn
`TONES` (six colours a tone, as shares of red, green and blue that pass), `FLOOD` (what each tone throws on stone), `toneOf` (which window has which tone), `daylight` in `sun.js`, `LOOK_INSIDE`, `lookAt` and `EXPOSURE` in `light.js`; `gain` is how bright glass looks from inside, `air` how thick the beams are.

## What is known and what is ours
Known (work/sagrada-in/reference.md): green and yellow next to the crossing on both sides, deep blue at the Glory end on the Nativity side, red at the Glory end on the Passion side; some red at the foot of the first bays; darkest below, clear at the top; clear grids at the Glory end; gold over the altar. Luke green, John blue, Mark red, Matthew gold. `light.test.mjs` checks the order. In December the Nativity glass gets no sun after about half past nine: it glows, but throws no patches. Not found: how the lamps burn at night; that, and all patterns, are our own.

## Looking and measuring
`node tools/inside/light.mjs <round> <views> <hours> [day]` takes pictures through the game's finishing pass, `SPEED=1` adds times; `node tools/inside/light_cost.mjs` shows what each part costs; `node tools/inside/light.test.mjs` checks the sun against the almanac and every pane against the plan.
