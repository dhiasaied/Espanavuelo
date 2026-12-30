# What the camera can skip

`src/seen.js` filters the main camera's draw list. `src/seen-worker.js` estimates which objects are behind buildings. The sun still sees all its casters, including objects hidden from the camera. Film mode bypasses the worker.

## Visibility

1. A cell sends the positions of its fixed meshes to the worker before releasing their vertex buffers. The worker records the highest point of each object in every square it touches. It also draws building roofs on a separate one-metre grid. Undersides and the raised floors supplied by `buildings.js` leave passages open. Terrain alone never hides an object.
2. A roof becomes a blocker when its cell appears. When a cell leaves, its roofs stop blocking and the renderer invalidates answers that depended on them before removing the meshes.
3. The worker shrinks the roof outlines to allow for movement within each camera position's patch. It tests up to seven positions along the current velocity. Each covers half a metre in each horizontal direction when nearly still, one metre when moving. The vertical allowance ranges from 60 to 80 cm.
4. From each position, 512 rays split into 1,024 and then 2,048 as they travel. Each records the steepest angle to a blocking roof. The worker only uses roofs above the eye within 768 m. Where ground height varies by more than 15 m across the surrounding 300 m, the limit drops to 80 m because gaps can appear below uphill buildings.
5. The result gives a minimum visible height per square. Squares are 2 m near the camera and 8 m farther out. Each takes the lowest threshold of its neighbours. Very large objects use 128 m squares. Each fixed object gets a 32-bit mask of directions where some part can be seen. Turning the camera only changes which bits are tested.
6. Moving crowds and tree instances share draw calls. Each frame the camera checks the bounds of their copies until one passes. The full batch then draws.

The camera uses its actual position, including the third-person offset. Outside the tested patches, below ground, above 150 m, after a worker error or before an answer arrives, the renderer uses its ordinary draw list. Geometry with negative polygon offset stays on the ordinary path because its depth can put it in front of a wall. The roof model is an approximation. Gaps in buildings or wall bases and very narrow sight lines need checks against the rendered frame.

## Adding objects

- Mark a mesh with `userData.fixed = true` only if its position and geometry stay fixed. A cell's `put` registers its meshes directly.
- For shader-placed copies, supply `userData.spots` as a Float32Array of x, top elevation, z and half width per copy. The worker takes ownership of that array. For an explicit box use `userData.box = [x0, y0, z0, x1, y1, z1]` with elevations in metres above sea level.
- Set `userData.town` only when the shader already hides the part of the horizon covered by live cells.
- `screen.ask` in `land.js` can accept a batch, reject an object, or defer to the normal frustum test. Leave `visible` and `layers` alone so shadow passes and secondary cameras keep their objects.

- A landmark hides nothing by itself. `meta.hides`, a list of `[outline, height]` with outlines of [x, z] in metres from `meta.at`, says what of it does (`Seen.hide`). Keep the outlines convex and inside the walls.

## Checking

Run `node tools/seen-check.mjs` for the worker checks. For the browser, build with `PUBLIC=1 npx vite build`, serve the build and run `node tools/seen-views.mjs URL`. Pass space-separated zero-based place numbers after the URL to check a subset. The test stops the simulation, turns the camera in 45° steps and compares RGBA pixels with `LDN.cells.seen.on` enabled and disabled. Both passes use the same terrain geometry, shadow maps and previous colour and depth buffers. Measure shadow work separately with a forced update.

`LDN.cells.seen.stats.blind` counts frames drawn without a usable answer. A fallback frame with matching pixels provides no evidence of culling.

## High quality

The shared façade shader switches granite, shutter paint and close lettering with `uShopDetail`. The wall worker packs seeded grain into spare alpha channels and draws nine murals and sixteen tags into a sixth texture layer. It uses no additional image downloads. At desktop resolution that layer takes about 10.7 MiB including mipmaps, or 2.7 MiB on phones. All presets share the array so changing quality requires no new upload. Medium, Low and film mode use the original shading.
