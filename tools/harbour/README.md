# Barcelona’s working harbour · 27 December 2026

![Moll Sud looking north along the ship-to-shore cranes, with Adossat across the water](evidence/sud.webp)

## Where to go

From Colom, follow the port road south past the World Trade Center. Take the ramp to Porta d’Europa and continue down Moll Adossat. The road follows the old street graph, but now rises to the 20.3 m bridge deck. Leave the road on the quay side to get close to the ships. Three service routes are open for play: alongside the cruise ships, under the cranes at Moll Sud and beside the trains at Morrot. This is not a map of public access to the real port.

| View | Latitude, longitude | Local game time |
| --- | --- | --- |
| World Trade Center | 41.37259, 2.17756 | A small cruise ship leaves the south berth at 17:26. The inbound ship berths at 07:00. |
| Porta d’Europa, west barrier | 41.36531, 2.18021 | Watch the lift from 17:32. The ship passes the centre at about 17:34:38. |
| Morrot / Contradic crossing | 41.36176, 2.17081 | At 12:00:29 the signals start. The shunter passes at 12:00:44. The arms clear at about 12:01:44. |
| Moll Sud | 41.35230, 2.17001 | Look up. The centre berth starts a transfer at 12:00:11 and repeats every two minutes. |
| Adossat H | 41.34338, 2.17115 | Look south along the galleries in daylight, then return at night. |

![Adossat, ferry loading, Contradic, potash train, Moll Sud and departure](evidence/working-day.webp)

The ship, pilot, tug, bascules, cranes, trains, loading lanes and gates use game time. Their movements are illustrative. In particular, a tall ship’s passage through the bridge is an [exceptional operation](https://www.portdebarcelona.cat/sites/default/files/content/file/2021/09/30/1/ordenanza_reguladora_ordenacion.pdf), not a claim about a daily sailing. The tug and pilot escort the ship after the mooring lines and boarding gallery clear. No live tracking is used.

## What the sources support

- [Terminals, bridge and cranes](terminals/README.md): A and B open, C closed to ships, G under construction, WTC South still available. Worksite progress is illustrative. Compare the [Port’s APMT photograph](https://www.portdebarcelona.cat/en/communication/media-kit/apmt-container-terminal-and-cruise-terminals-adossat-wharf) with the first image above. The blue and ochre booms follow the quay opposite Adossat. The rows of pale refrigerated boxes cluster at the south end. Individual loads and crane stations are not a survey.
- [Aerial game view](evidence/port.webp), north up. Compare the angled Adossat and Sud edges, the turn to Prat and the breakwaters with the [ICGC colour orthophoto](https://geoserveis.icgc.cat/servei/catalunya/orto-territorial/wms?service=WMS&request=GetCapabilities), layer `ortofoto_color_2025`. The image covers 8.5 km centred at game coordinates (−600, 5250). It includes scenery outside the ride boundary. The outer water still uses the existing game renderer.
- [Freight photographs and limits](freight/README.md): 10 moving trains and a parked rake. The 251 m Contradic train has 12 container flats. The BEST train is about 557 m. Morrot, Can Tunis and the terminal lines use the city’s railway survey. The geometry includes 204 Iberian, 51 standard, 104 mixed and 20 metre-gauge ways. These are track segments, not services. Switches, buffers and road intersections are inferred. Of 71 possible crossings, 21 have gates on the modelled routes. The approaches follow the existing terrain, not surveyed vertical profiles.
- [Fleet inventory](../../public/data/harbour/fleet.json): original model notes and source links. [Placements](../../public/data/harbour/placements.json) cover 25 of the 36 berth envelopes. `verified` means a visit supports the **ship and terminal pairing**. It does not assert an exact mooring position, load or simultaneous presence on the snapshot date. An unverified placement uses a generic ship. The four dates below were checked by IMO number against [completed calls](https://opendata.portdebarcelona.cat/dataset/a3afd588-7acd-43b6-a0e0-8e1e5b3fc4cd). No call table, photographs, hull graphics or operator logos are included.

| Model | Length × beam (m) | Historical visit | Terminal |
| --- | ---: | --- | --- |
| MSC World Europa | 333.3 × 47 | 18 Nov 2026 | H |
| Costa Toscana | 337 × 42 | 30 Nov 2026 | E |
| Hypatia de Alejandría | 186.6 × 25.6 | 5 Nov 2026 | F1 |
| MSC Sixin | 399.82 × 61 | 20 Oct 2026 | BEST |

To refresh, match the IMO and arrival date in the Port’s completed calls. Check the terminal, then compare dimensions, deck plans and paint with the operator or builder. Leave unknown facts `null`. The inventory distinguishes air draught from draught; a model envelope is not a measured specification. Update `fleet.json`, the model and the berth assignment together. Run `node tools/harbour/placements.mjs` to check fit and regenerate placements. `node tools/harbour/ships/measure.mjs` reports the two levels of detail. The 18 models use at most 72,342 triangles near the camera. The distant models use 10.1–19.5% of the near counts.

**Marks to consider only with permission:** MSC’s compass rose on the cruise funnel and terminal, Costa’s blue C on the yellow funnel, Baleària on the ferry hull, the MSC lettering on the container hull, then the FGC and Renfe Mercancías cab marks. No approval is assumed.

## Visual checks

Left: before. Right: after. From the castle, the bridge, the Adossat galleries and beneath the cranes. The cameras, game time and quality setting match across each row.

![Before and after, same cameras](evidence/changes.webp)

From Norrsken House, Hotel W, the Barceloneta shore and BEST. The breakwater and hotel block parts of the view at sea level. The rooftop view uses the game, not a change to the Norrsken film.

![Coastal and southern views](evidence/coast.webp)

## Checks in the game

- A bicycle travelled 2,464.93 m from Colom to Adossat in 294.6 simulated seconds with no reset or browser error. Starting 8 m before each closed arm, the bike stopped 0.42 m short at both Contradic and Porta d’Europa. After release it passed each line by 12.27 m. The car collision and pedestrian movement routines blocked and released both approaches. `node tools/test.mjs traffic` passed 8/8 city checks.
- The 120-second crane cycle lifts the box to 50 m, lowers it to the chassis at 1.35 m and returns. The separate train sequence covers a complete 600-second shunt. The freight review sampled the gates 7,200 times at quarter-second intervals. No occupied crossing had an open arm in that sample.
- The same game clock drives the horizon ship and the detailed ship. Both placed it at the south berth at noon, in the channel at 17:34:35 and away at 22:20. The port builds off scene in stages. Only the last step adds the barriers. Three load and unload cycles left no harbour walls or scene children.

### Matched camera routes

`pace.mjs` ran against main at `0cf5f96e` and the working port on the same machine. Each pass moved the camera along the same path for 180 frames after warm-up, at 1440 × 810, high quality. The castle route also pans 52° across the port. Values are before → after.

| Route | Mean frame interval (ms) | 95th percentile (ms) | Mean draw calls | Mean triangles |
| --- | ---: | ---: | ---: | ---: |
| City centre | 16.67 → 16.67 | 16.8 → 16.8 | 339 → 338 | 1.294 M → 1.333 M |
| Montjuïc castle | 16.67 → 16.67 | 16.8 → 16.8 | 209 → 499 | 448 k → 1.093 M |
| Adossat | 16.67 → 16.67 | 16.8 → 16.7 | 115 → 467 | 138 k → 772 k |
| Moll Sud | 16.67 → 16.67 | 16.7 → 16.8 | 145 → 495 | 367 k → 1.145 M |

No sampled interval exceeded 20 ms. These are browser frame intervals at a 60 Hz ceiling, not uncapped GPU timings. The extra geometry is significant. The sample does not cover cold loading or prove that slower devices will keep up. In three separate direct scene builds, staging reduced the longest uninterrupted construction step from 106–139 ms to 16–20 ms. Total construction time spans several frames.

## Reproduce the captures

Use the source checkout from the repository root, not a production bundle. The camera tools use the game’s developer interface. Run one command at a time through the shared GPU lock on a shared machine. `views.mjs` takes an output folder name under `work/harbour` and the names of the cameras. The film needs `ffmpeg` on the path. Frames, clips and the silent film stay in `work/harbour/film` and out of the web build.

```sh
node tools/harbour/views.mjs after city castle lookout adossat sud bridge wtc aerial opening msc canTunis
node tools/harbour/views.mjs operations landing queue under potash princep forklift best night
node tools/harbour/pace.mjs
node tools/harbour/film.mjs lift crossing shunt
node tools/harbour/film.mjs skyline adossat sail lights
node tools/harbour/film.mjs join
```

`Barcelona.mp4` shows the castle panorama, the cruise quay, the level crossing, one complete ship-to-truck lift, the sunset passage and the night skyline. The separate `shunt.mp4` covers ten game minutes at Morrot. The shots compress game time independently.
