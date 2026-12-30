# How people move on foot

The game uses recorded movement for standing, walking, jogging, running and jumping. `src/play/recorded.js` contains 31,404 bytes of code and data. It loads with the game. There is no separate download.

## Recordings and rights

| Motion | Source | Use |
|---|---|---|
| Walk, 1.7 m/s | ACCAD Female1 B03, Male2 B3, Male1 B3 | The narrow cut uses the first two in an 80:20 mix. The broad cut uses all three in a 35:35:30 mix. |
| Jog, 3.4 m/s | CMU 09_01 to 09_11 | Seven complete strides, including mirrored strides. |
| Run, 6.1 m/s | ACCAD Female1 and Male1 C03, CMU 09 | The narrow cut uses Female1. The broad cut uses both runners. The arms also use the jog. |
| Standing | 100STYLE Neutral_ID | Twelve-second loop. |
| Standing jump | CMU 13_42 | Crouch, arm swing, flight and landing. |
| Running jump | CMU 49_05 | Mirrored as needed for a left or right push. |

- [Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data), ACCAD/The Ohio State University, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- [The 100STYLE Dataset](https://www.ianxmason.com/100style/), Ian Mason, Sebastian Starke and Taku Komura, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Archive](https://zenodo.org/records/8127870).
- The data used in this project was obtained from [mocap.cs.cmu.edu](http://mocap.cs.cmu.edu/). The database was created with funding from NSF EIA-0196217. The [BVH conversion by Bruce Hahne](https://github.com/una-dinosauria/cmu-mocap) includes CMU's permission for research and commercial use and adds no restrictions. See **Usage Rights** in `READMEFIRST.txt` in the conversion.

The game credits name the sources. The bake changes axes and proportions, averages strides, fits the contacts to the shoes, and samples each track into signed 16-bit numbers. There are 8,192 units per metre or radian. No raw recording ships.

## From a stride to a pose

`src/play/gait.js` works in metres, with the person facing −z and y up. `draft()` samples the hips, chest, head and arms over a whole stride. It samples each foot separately over stance and swing. `strideOf(v)` gives metres per full stride and `dutyOf(v, cut)` gives the fraction spent on one foot. The first step is shorter. So are steps on slopes. The two cuts in `src/together/people.js` share bones but differ in stance width and arm clearance.

`src/play/feet.js` keeps the contact in world coordinates until the foot lifts. `ride()` moves those contacts with an escalator or a train. The swing samples the next landing surface and the ground under the moving shoe. On a steep climb the foot rises at most 20 cm above the local ground or as high as its recorded swing, whichever is greater. Adding the full climb to that swing could lift the ankle above the hip. `finish()` rolls the shoe about the heel or ball, then `solve()` in `src/hero/acts.js` bends the knees and lowers the hips if necessary. The first-person camera takes only part of the movement of the hips.

`src/play/foot.js` keeps the original keys, speeds, upward speed (3.1 m/s) and gravity (9.81 m/s²). The crouch starts on the key and lasts at most 0.08 seconds of game time before take-off. A moving jump blends with the running leap between 1.2 and 2.8 m/s. The stride continues through the crouch. In flight it approaches the opposite foot's contact. The speed at impact sets how far the knees give.

For a remote rider, `gait()` does not read controller state. A receiver can use the person's cut, time, speed, stride phase and jump phase for a basic pose. The current packet has `crank` in radians, speed and an air flag. To recover flight progress the receiver also needs the change in height over time. Exact contacts, acceleration, wind and turns need local history. This change does not alter the wire format or add remote playback.

## Bake and inspect

Start in the repository root. Set `SRC` to `work/motion-lab/src` or a separate folder. Download the three BVH zip files from ACCAD and extract the folders under `$SRC/accad/`. Keep `Female1_bvh`, `Male1_bvh` and `Male2_bvh`, including the standing files used for calibration. Put `09_01.bvh` through `09_11.bvh`, `13_42.bvh` and `49_05.bvh` from the CMU conversion directly in `$SRC/cmu/`.

```sh
SRC=work/motion-lab/src
uv run python tools/motion/fetch_style100.py "$SRC/style100" '/Neutral_ID.bvh$'
uv run --with numpy python -W error tools/motion/bake.py "$SRC"
node tools/motion/check.mjs
npx vite build
export BROWSER_SLOTS=~/Code/bicing-bcn/work/slots
node tools/motion/street.mjs dist work/motion-lab/check walk jog run leap hop spin stop
node tools/motion/street.mjs dist work/motion-lab/floors hill kerb up down escalator train
WHO=m12 node tools/motion/street.mjs dist work/motion-lab/other run:back leap:eyes temple
node tools/motion/slides.mjs work/motion-lab/check/*.json
```

`check.mjs` reports hip drop in mm and knee bend in degrees. `street.mjs` needs Chrome and FFmpeg. Each frame advances the game by 1/60 s. A take is `name[:view[:speed]]`, for example `run:front:.25`. The game runs at the same speed during capture; the encoder changes playback speed. `tools/motion/takes.mjs` lists the key times. `tools/motion/film.mjs` uses the empty hero stage instead: `node tools/motion/film.mjs NAME scene.js 4 side`. The scene exports `make({ THREE, gait, moves })` returning a function of seconds that gives `{ pose, x, y, z, yaw }`.

`slides.mjs` sums horizontal travel of the lower heel or ball on the solved skeleton, frame by frame while the same shoe is planted. The train and belt are the reference frame when moving. On a slope the lower point is not always the pivot. This is a shoe-motion check, not a penetration test. The old build had no contact flags. Its estimate uses height and speed and is not directly comparable to the held-contact figures. The largest change is the largest second difference of a landmark in the character's own frame at 60 fps, not slide.
