# Races

Twelve places on the map where one can race, and rivals who turn up at red lights. The car itself: [DRIVE](DRIVE.md).

**Before the start.** Each flag has a gathering of four tuned cars and seven to ten people. They stand clear of the grid and leave when the race starts. The six new routes are The bends of Montjuïc, Camp Nou to Sants, Avinguda Meridiana, Three turns in Poblenou, Across the Guinardó and Up to La Pedrera.

**How it goes.** A golden ring in the street marks a start: drive in slowly and press Enter. Or choose a sign with a flag on the city map and press "Start this race", from wherever one is. Everybody is set on the grid, ten seconds of red light follow while the rivals talk, then green for all. Only the gates count; any way between them is allowed. In a race there is only the road: the walkers are gone until it is over, the traffic is not. First, second and third win money (`PRIZES`). X gives up, R puts the car back on the road.

**The way.** A band on the road shows the line a fast driver takes, round the traffic too. Green: go. Amber: lift. Red with bars: at this speed the bend or the car ahead comes too soon, so brake. A sign at the top names the next turn, some five seconds ahead, with a small second arrow when another follows at once. It is only advice. Whoever is more than 20 m off the line sees an arrow straight to the next gate instead, and one who has missed a gate is sent back to it. "Line on the road" on the city map turns the band off; the signs stay. From behind, the camera sits a metre higher during a race, or the car would hide the band.

![Six moments of a race: the band on the road in green, amber and red, and the sign for the next turn.](race-look.webp)

**At a red light.** Whoever waits at one for a second may get company in the next lane. Enter takes the dare, and that very light is the start. Whoever does nothing sees him drive off. After a race or a refusal it takes a while until the next one comes.

| File in `src/drive/race/` | What |
|---|---|
| `places.js` | The races, the prizes, the rivals and what they say |
| `route.js` | The way through the gates (found by `ways.js`, mode `car`), the line a fast driver takes along it with the speed each bend allows, and the grid |
| `pilot.js` | `Pilot`: follows such a line, brakes, goes round what is in the way, squeezes past or pushes after a while, backs out when stuck. Meant for the police too |
| `rival.js` | A car with a `Pilot` in it. It uses `CarBody` with its own tuning and touches everything the player touches. |
| `tuners.js`, `vinyl.js` | The seven rivals’ wheels, bodywork and liveries. The film uses the same kits. |
| `meet.js` | Places the cars and spectators near the start and removes them on departure or race entry. |
| `index.js` | `Races`: grid, light, gates, places, result, money |
| `dare.js` | The rival at the red light |
| `guide.js` | `Guide`: where the player is on the line, which way is free (with the eyes of a `Pilot`), how fast is too fast, and the next turn |
| `ribbon.js` | The band on the road that shows it |
| `marks.js`, `board.js` | What is seen in the street and on the screen |

**Fair, but kind.** A rival far in front takes it up to 30 % easier, one far behind tries 6 % harder (`EASE`, `HASTE` in `index.js`). Each has a good or a bad day (`DAY`), and every half minute or so somebody lifts too early or brakes too late (`form()` in `pilot.js`). A rival that gets nowhere for nine seconds is put back on the road a little further on.

**A new race** is one entry in `places.js`: at least 9 m of street at the start, 2 to 4.5 km, no ring roads. Then drive it: `node tools/drive/race.mjs <url> <id> 3`.

**What is kept:** `play.races` in the save: `money`, `best` time and `won` for each race, `dares` won.

## Checks

    node tools/drive/race.mjs <url> <id,id|all> [times] [skill]   # drives whole races by itself; ends with 1 if a car did not finish

It also counts shader programs that do not link (`unlinked` must be 0).

## The film

`tools/drive/races/` films a trailer of 52 s, in 3840 x 2160 at 60 pictures a second, with sound: two cars at a red light, Tristan laughs at us, green, the race, Tristan misses a bend and lands in a pond, we win. It needs FFmpeg, uv, a card that can draw 4K, and some 25 GB in `work/races`.

    node tools/drive/races/film.mjs shoot full                    # every shot, a quarter of an hour on an M5 Pro; with ids after it only those. tiny and draft are for trying things out
    node tools/drive/races/film.mjs join full                     # where each shot begins
    node tools/drive/races/film.mjs cook
    uv run --with numpy,scipy,numba,pillow tools/drive/races/music.py
    uv run --with numpy,scipy,numba,pillow tools/drive/races/sound.py full
    node tools/drive/races/film.mjs join full races.mp4 work/races/full/sound.wav card.png

- **It films the source**, not a built copy: `stage.js` and its people use modules of the game (`rig.mjs`). Do not change the source while it films. The public copy differs only in the people of the interviews, whom no race shows.
- **The clock stands still** (`clock.js`). Time, date, timers, chance and the motion of the page go on by a sixtieth of a second for each picture, however long it takes to draw. So a shot tried out in `tiny` comes out the same in `full`: of the 25, 22 did to the centimetre; in `launch`, `above` and `plunge` our car ends up to 2.4 m elsewhere, so look at the blows in `log.json` again after filming them. The date also places the sun: in December it stands low behind the cars.
- **A shot** is one line in `shots.js`, which explains its fields; `stage.js` plays it. `cut.json` is the order, in beats of 24 pictures, and holds the titles.
- **The drivers** (`cast.js`) are people of `src/people/head/looks.js`, invented faces only. Tristan's car is drawn apart, so that its windows open. His way into the water (`pond.js`) is a path and not physics: nobody touches him, and it is the same each time. `log.json` of a take lists every blow our car gets; in the parts that are shown there must be none.
- **A line can be exchanged without filming.** `lines.py` cuts a recording into `voices/<id>.flac` and measures it for the lips (`lines.json`); then run `sound.py` and `join` again. The words are laid over the picture in `join` (`captions.mjs`). Only the lips follow the recording that was there when the shot was filmed.
- **The sound of the race is the game's own.** The mixer plays into a tape that is held between two pictures, so motor and signals fit to the picture. `music.py` makes the music. Recordings are only the voices (ElevenLabs, eleven_v3, stock voices Aritz for Tristan and Melanie for us) and the files in `effects/` (ElevenLabs sound effects): the splash and the bobbing car, Tristan's skid, a tyre in a turn, a revving engine, the window, the start.
- The display of the game is photographed apart, with an empty background, and laid over the picture.
