# How it moves and how it sounds

## Movement
- `src/bike.js` decides speed and path. Its numbers are fixed and checked with `node work/feel.mjs`: cruise 22.5 mph, sprint 33.7 mph, 15 mph after 8.8 m, stop from cruise in 6.4 m, from sprint in 14.3 m.
- `src/feel.js` decides how that looks and never changes the path: lean on a spring, a small opposite nudge of the bars before a turn, wobble below 2.6 m/s, sway with each pedal stroke (large only when sprinting), three gears, a dip under braking. At a stop the rider slides forward off the saddle (`OFF` in `bike.js`) and puts the left foot on the road (`DOWN`): the saddle is too high to reach the ground from.
- The road comes up through the frame, one wheel after the other. `GROUND` lists each surface: shake in metres, roughness for the ear, length of its bumps.
- The horizon tips by a fifth of the lean, a third of the shake reaches the eye, and the head looks into the turn. With "reduce motion" switched on in the system, shake, sway, dip and horizon tilt are zero, and a smaller lean and zoom remain. `node work/trace.mjs <tag> [ground]` draws every movement of the eye through a start, a bend and a stop.
- A blow throws the head and lets it swing back within half a second (`src/play/blow.js`): down after a landing, forward against a wall or a car. The harder the blow, the further, up to 10 cm. Always the same for the same blow; nothing at all with "reduce motion".
- The head has a small life of its own (`sway()` in `src/feel.js`): it lags on the neck, nods with the pedals, breathes, drifts by a few thousandths of a turn. Never more than about half a degree, and nothing with "reduce motion". Hands and bars are a little soft at high quality (`LOOK.near`, asked for each frame by `eyes()`), since she looks past them.
- Third person: the camera hangs 3.9 m behind on a soft line. It stops short of walls and vehicles, starts to move up .4 s before traffic drives in between, swings to the freer side, and leans out round posts before it reaches them. `node work/chase.mjs` rides 30 starts and counts any overlap.

## Sound
No recordings. `src/sound/cook.js` works out 98 sounds as numbers on a second thread (about a second), with a slower fallback on the main one. `src/sound/mixer.js` is the desk: beds that always run, 12 voices for things that move, short single sounds, and echoes for a street, a square and a railway arch. `src/sound/ears.js` looks round the town five times a second and moves the controls thirty times a second.
- **Traffic:** each engine has two loops, one at tick-over and one at work (`<name>Run`, `RUN` times faster), because metal rings at the same notes however fast it turns. Then gears, tyre noise and doppler, and is dulled when a wall stands between. New buses and cars switch off at the lights.
- **Echo:** eight rays through a map of roof heights give the width and height of the street.
- **Rain:** `rain` is the far wash of the whole street, `patter` the drops near the rider, `leafrain` the drops under trees, `brolly` those on umbrellas close by, `drip0`-`drip3` the water off balconies. The loops differ in length and `squall` in `ears.js` moves them, so nothing comes round again. The balance follows recordings of rain in Barcelona streets: as much at 300 Hz as at 2 kHz, about 3 dB less at 5 kHz, and a few loud drops over many soft ones. Too much treble sounds like frying, too many `bubble`s like a stream, too few near drops like a waterfall.
- **Clock:** The cathedral and the parish bells keep the time; an hour lasts 15 minutes of riding.
- Sound starts at the first click or key, stops with the menu or a hidden tab, and obeys the volume setting.

### Adding or changing a sound
1. Add a recipe to `RECIPES`: a generator (`* name() { … yield; … return … }`) that returns `loop(rate, samples)` or `shot(rate, samples)`. Both even out the loudness. `yield` every few milliseconds of work. Use `dice(seed)`, never `Math.random`. For slow changes use `walk`: regular swells sound like the sea.
2. Use it in `ears.js`: in `weather()`, `m.set(name, gain, rate, lowpass)` for a bed; in `look()`, after `add` is defined, `add(key, {x, z}, name, gain, near, far)` for a thing in the street, with the same `key` every time (gain .1 to .5); in `events()`, `if (this.due(name, 5, 15)) this.once(name, x, z, {gain})` for a single sound now and then.
3. Measure it. `node tools/sound.mjs loops` finds clicks at the joins. `node tools/sound.mjs park rain` rides those scenes against a tape and writes wav files, loudness and `work/sound/sheet-part.png`. `ONLY='crowd|step' node tools/sound.mjs rambla` plays those sounds alone; `node work/stems.mjs rambla` lists how loud each family is.
4. Ask what it sounds like. On a Mac, `swiftc -O tools/listen.swift -o work/listen` once, then `node work/ear.mjs crowd 'petrol*1.5' && work/listen work/sound/one/*.wav`. Apple's own classifier names what it hears, offline. It called the first crowd a saxophone, the electric taxi a foghorn and the rain a stream; all three were rebuilt until it did not. It is a second opinion, not a person: someone should still listen.

Keep a quiet street near -30 LUFS, cruising near -24, sprinting near -20, and the loudest moment of `worst` below -12.

### What it reads from the rest of the game
All of it may be missing. `traffic.v` (`x z v yaw t hue wait state.siren`), `traffic.types[t].id`, `traffic.p` (`x z ph go id`), `life.birds gulls boats route flap`, `props.L.things.terrassa`, `props.K.tree`, `props.sigGrid`, `streets.clear()`. A new vehicle needs one line in `KIND`. If the road is drawn with setts, covers or patches, define `streets.wear(x, z)` to return `{ kind: 'setts' | 'trench' | 'iron' | 'paving' | 'asphalt' | 'gravel' | 'grass' }` or `null`; the shake and the tyre noise follow it.
