# Art

What the game plays with is made in two places that do not know each other. **Art** is made outside the game by `tools/art`: models and sprites in Blender, textures from CC0 scans. **Play** decides where a thing stands, how it moves and what it is worth. They meet in one list, `src/art/manifest.js`, and one loader, `src/art/library.js`.

![Six things before and after they moved out of the code: ramp, steps, food, bag and phone, feathers, shards of tile.](art-look.webp)

    tools/art/build.mjs        makes everything, or only what is named
      models/<kit>.py          Blender scripts; kit.py has the shapes, colours and shade they share
      sprites/<sheet>.py       Blender scripts; studio.py has the camera, light and sheet
      textures.mjs             fetches scans into work/art/scans and packs them
    tools/art/look.py          a picture of a kit, to judge it by
    tools/art/check.mjs        does the art fit the manifest and the ride?

    public/data/art/models/<kit>.glb                             what the game loads
    public/data/art/textures/<surface>/{colour,normal,orm}.webp
    public/data/art/sprites/<sheet>.webp

| Kit or sheet | What | Used by |
|---|---|---|
| `course` | ramp, ledge, steps | `src/play/course.js` |
| `props` | barretina, bag, phone | `src/play/hats.js`, `src/play/thieves.js` |
| `food` | seven foods that lie about, seven that people hold | `src/pigeon/food.js`, `src/pigeon/held.js` |
| `smoke` | eight puffs, each lit from six sides | `src/drive/smoke.js` |
| `shards` | tile, paper and sparks, eight pictures each | `src/play/fx.js` |
| `feathers` | four feathers | `src/pigeon/down.js` |

Landmarks, street things and vehicles have files of their own: [Models](MODELS.md).

## Change something

    node tools/art/build.mjs food
    blender -b --factory-startup -P tools/art/look.py -- work/art/raw/food.glb work/art/food.png pizza
    node tools/art/check.mjs

`build.mjs` needs Blender 5.3 or later; `BLENDER=path` if it is not on the `PATH`. Commit the script and the file it made together. The game never runs Blender.

To add a model, write a function in a script of `tools/art/models`, name it in `KITS`, and ask for it with `model(kit, name)` (with its materials) or `shape(kit, name)` (the shape alone, for a material or an `InstancedMesh` of your own). `main.js` waits for `loadArt()` before anything is set down. Textures and sheets come later by themselves.

A new scan needs a credit in `src/credits/tx-art-<surface>.json`; then run `node tools/catalogue.mjs`.

## Choose a surface from MatSynth

`tools/art/matsynth.json` indexes the 3,454 records marked `CC0` in [this MatSynth revision](https://huggingface.co/datasets/gvecchio/MatSynth/tree/5d5c84bbaf19fbdf64c617073a719e97082f6202). The game does not load the index. Search by name, category, source or tag:

```sh
node tools/art/matsynth.mjs find stucco wall
node tools/art/matsynth.mjs find terrazzo
```

1. Check the original source and licence. In `src/art/manifest.js`, give the surface a `matsynth` id instead of `from`. Use `terrazzo` for a colour map alone or `cast-concrete` for colour, normal and packed roughness. Set `metres` for the asset. The catalogue gives the tile width in `cm` only when known.
2. Assign the surface to a model. A `finish` in `src/play/spots.js` replaces only the stone of that ledge or steps, or the tread of that ramp. Geometry, rails and collision stay the same.
3. Run `node tools/art/build.mjs terrazzo` with the surface name. The first bake needs the DuckDB CLI on `PATH` (tested with 2.0.1) and network access. The tool checks the record licence again, reads the requested map columns from Hugging Face and caches the selected PNGs under `work/art/scans/matsynth/`. A column can span hundreds of MB. The game uses only the baked WebPs. Commit those and the credit, not the cache.
4. Run `node tools/catalogue.mjs` and `node tools/art/check.mjs`. Check the scale, colour and tiling in the game. Keep only the maps that change what you see.

`surface()` shares one material across all copies. A model starts with its mean colour. When the renderer draws a copy within 90 metres of the camera it requests the maps together. Six seconds after the last close view it releases the textures and decoded images. In the network panel, check `art/textures/` at MACBA, Sants and the Fòrum. Custom shaders that call `scan()` manage their own maps.

To regenerate the offline index, run `node tools/art/matsynth.mjs index`. It reads metadata from both splits, not the image columns. This is not a game build step.

## What art must keep to

- **The ride goes by numbers, not by pictures.** `src/play/course-kinds.js` holds length, width and height profile. The Blender script reads them. To change how high a ramp is, change the number and build `course` again.
- **Axes of the game:** metres, y up, front to -z. Things that lie about stand on y = 0. Things that people hold have the hand at the origin.
- **What people hold has few colours.** The crowd draws it from 256 flat patches shared with every phone and cup, one patch to a triangle. `held()` in `food.py` brings each model to 20 shades. One colour too many repaints somebody else's phone.
- **Colours stand in the corners** and are multiplied by the texture, if there is one. Shade in corners is worked out by `shaded()`.
