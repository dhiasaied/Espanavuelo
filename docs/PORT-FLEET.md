# The real boats of the port

`public/data/port/fleet.json` lists 64 named vessels in and around Barcelona's recreational port. On **27 December 2026**, 58 reported their position by AIS. The museum and the Golondrines operator account for the other six, not sightings that day. Each entry has a source link and a date.

## What was found

| Where | Vessels | The ones to know |
|---|---|---|
| Marina Port Vell | 29 | Al Mirqab (133 m, navy), Hampshire II (78.5 m, navy), Jubilee (61 m), Better Place (50 m blue Wally sloop, 67.5 m mast) with her support ship Better Space, Power Play, Altair (white since her 2025 refit), Marae (33 m blue sloop) |
| Marina Vela | 14 | Meridian A (85 m, frozen by Spain since 2022), Sea Pearl (82 m, came on 23 December), Kahalani, Stormborn (navy) |
| Reial Club Nàutic | 1 | Aschanti IV of Vegesack, schooner of 1954 |
| Moll de Bosch i Alsina | 2 | Open Arms (red tug), Santa Eulàlia (three-masted schooner of 1918, museum) |
| Golondrines | 5 | the whole fleet of the operator |
| Fishing quay | 2 | Sant Pau, La Ostia |
| MB92 yard, **not a marina** | 10 | Opera (146 m), Al Raya (110 m), Germaine, Silver Fast, Mogambo, Dytan |
| Barcelona Nautic Center yard, **not a marina** | 1 | Olivium |

## How to read the file

- The interface is checked by `tools/port/fleet-check.mjs`. Extra fields: `imo`, `mmsi`, `formerNames`, `conflicts` (sources that disagree), `dimensionsFrom` (when only AIS gives the size, in whole metres), `observed.method`, `observed.alsoSeen`.
- `lat`, `lon`: `position: "hull-centre"` is the middle of the hull, worked out from the aerial and the heading. `"aerial"` is the aerial itself, up to half a length off, because the boat sends no heading. The source rounds to 0.0001°, about 10 m.
- `height` is the top of the mast above water. Those named in `estimated` were measured in side photographs, 10 to 20 % error.
- `hull` and `superstructure` were read by eye from photographs of other years. A new coat of paint would not show. `null` means that no usable photo was seen.
- `confidence`: `high` is AIS of the day plus an identity that a yacht database confirms. `medium` is AIS without a confirmed builder, or a page of the owner or operator without a dated sighting.
- `berth` is always `null`: AIS does not tell the berth.

## Refresh by hand

1. Open <https://shiptrail.io/port/esbcn-barcelona>. The table "In port now" lists each vessel; its page gives position, heading, size and last report. The site allows automatic reading; one page every second or two is enough.
2. Keep a vessel when its position is inside the outline of a marina. The outlines are in OpenStreetMap (`leisure=marina`; for the yards the names Marina Barcelona 92 and Barcelona Nautic Center).
3. Take builder, size and photos from <https://www.yachtbuyer.com/en/fleet/> or the shipyard. Compare the size with AIS. **Look at the photos for the hull colour**: the database calls Hampshire II white, and she is navy.
4. Remove vessels that have left. Set `made` and each `observed.date`.
5. Run `node tools/port/fleet-check.mjs`. It fails on a wrong field and lists sightings older than 60 days.

## Gaps

- Boats without AIS, or with it switched off, are missing. That is most of the small fleet, both clubs and the fishing fleet (25 boats by the guild, one seen).
- For Santa Eulàlia the newest evidence is the museum's page of 4 September 2026. For the Golondrines it is the operator's fleet page; no single boat was sighted.
- 16 boats, all under 40 m, have no confirmed builder (the Golondrines not counted). Byzantium may be the Heesen of 1994, but the sizes disagree.
- Valx, Out of the Blue, Sumaya and Sarah Sea were matched by name and size only.
- The hull colour of Aschanti IV (black) rests on an article about 2008, that of Power Play and Jubilee on photos from before a possible repaint.
- Pages of SuperYacht Times, the VSM paper and some others were read only as search excerpts, because the sites refuse automatic reading. MyShipTracking and YachtAtlas refuse it too and are not used as sources; the public port page of VesselFinder shows no names.
