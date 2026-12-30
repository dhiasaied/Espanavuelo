<p align="center">
  <img src="public/logo.webp" alt="Españavuelo" width="560">
</p>

<p align="center"><strong>Barcelona’s public data, turned into an open-world game for the browser.</strong></p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#features">Features</a> ·
  <a href="#installation">Installation</a> ·
  <a href="#getting-started">Getting Started</a> ·
  <a href="#project-structure">Structure</a> ·
  <a href="#credits-and-data-sources">Credits</a>
</p>

## Project Name

**Españavuelo**

The technical name, used where the letter “ñ” is not accepted (npm package, URLs, identifiers), is `espanavuelo`.

## Overview

Españavuelo is a 3D open-world game set in Barcelona. Ride a red hire bike down La Rambla, walk into the Sagrada Família, drive a car, catch the metro on its published timetable, or press `Tab` and cross the city as a pigeon.

The city is built from public records: street maps, cadastral building footprints, terrain, trees, shops, bike stations and transit schedules. Python and JavaScript tools turn those records into compact city blocks, and [Three.js](https://threejs.org/) draws them in the browser as the player moves.

| Fact | Value |
|---|---|
| City cells | 593, each 512 × 512 metres |
| Cells built around the player | 5 × 5, moving with the player |
| Landmarks with their own model | 127 |
| Rail stations in the network | 216 |
| Platform | Desktop browsers; keyboard, mouse or gamepad |

## Project Objectives

- **Make open data tangible.** Present Barcelona’s public datasets as a place to explore rather than a table to read.
- **Stay close to the real city.** Use real streets, building outlines, stations and schedules, and estimate only where records are missing.
- **Run in a browser.** Require no installation, account or plug-in from the player.
- **Keep the city extensible.** Let contributors improve a single façade or add a new square of the map with documented tools.

## Features

| Area | What the player can do |
|---|---|
| **Four ways to travel** | Walk, ride a bike, drive a car or fly as a pigeon |
| **Public transport** | Board metro, FGC trains and buses positioned by their published timetables |
| **Bike hire** | Choose between [four hire schemes](docs/HIRE.md) and use the city’s real Bicing station locations |
| **Riding and tricks** | Hop, wheelie, grind and bar-spin, with [errands and missions](docs/PLAY.md) |
| **Driving** | Join [street races](docs/RACES.md), take on [police chases](docs/CHASE.md) and personalise the car’s model and paint |
| **Places to visit** | [Go inside](docs/INSIDE.md) landmarks, walk the [beaches](docs/BEACHES.md) and explore [Port Vell](docs/PORT.md) |
| **Practice interviews** | Ring a company’s doorbell for a [fictional job interview](docs/INTERVIEW.md) |
| **Maps** | Search the [city map](docs/GPS.md), set a goal, follow directions and open [3D data layers](docs/ATLAS.md) |
| **Barcelona Passport** | Collect a stamp for each of [132 monuments](docs/PASSPORT.md) you visit and photograph, and finish three routes: Gaudí, the seafront and Barcelona by night |
| **Atmosphere** | Change the time of day and the weather; sunlight follows Barcelona’s real sun |
| **Multiplayer (optional)** | [Ride with other players](docs/TOGETHER.md) when the Cloudflare Worker is running |

### Main controls

| Action | Keys |
|---|---|
| Move, steer, brake | `W` `A` `S` `D` or arrow keys |
| Hop, wheelie, grind, bar spin | `Space` `K` `L` `J` |
| Switch between bike and walking, fly as a pigeon, call the car | `Z` `Tab` `N` |
| Use a door, dock a bike, hail a bus, sit down | `E` |
| Open the map, then search | `M` then `/` |
| Change view, change time of day, take a photo | `V` `T` `P` |
| Read the Barcelona Passport | `Esc`, then **Passport** |
| On foot, steal a car; in it, boost and slow motion | `E` `Shift` `C` |

The [full key guide](docs/KEYS.md) lists every situation. A gamepad works too.

## Technologies Used

| Layer | Technology | Role |
|---|---|---|
| Language | JavaScript (ES modules), HTML, CSS | Game, interface and most tools |
| 3D rendering | [Three.js](https://threejs.org/) 0.188, custom GLSL shaders | City, people, vehicles, light and weather |
| Audio | Web Audio API, AudioWorklet | Synthesised car sound and city ambience |
| Build | [Vite](https://vite.dev/) 8 | Development server and production build |
| Asset pipeline | glTF Transform, Draco, meshoptimizer, three-mesh-bvh, sharp | Model compression, baking and image processing |
| Data pipeline | Python | Conversion of maps, terrain, transit and building records |
| Testing | Node.js test runner, playwright-core | Gameplay rules, driving and browser checks |
| Multiplayer and hosting (optional) | Cloudflare Workers, Durable Objects, R2, Wrangler | Rooms, visitor counter and static files |

## UI/UX Design

- **A cover that is already the menu.** The first screen shows the logo, asks how the player wants to travel and lets them choose a rider, bike or car while the city loads.
- **Meaningful waiting.** The progress bar is paired with short lines describing what is being prepared.
- **A quiet display.** Speed, goals, missions and a small map appear in play; everything else stays in the `Esc` menu.
- **Consistent typography.** The interface uses local Helvetica or Arial, with Cabin and Archivo Narrow supplied as web fonts.
- **Accessibility.** The cover uses real form controls, labelled regions, visible keyboard focus and a progress role. Animations respect `prefers-reduced-motion`.

## Project Architecture

```mermaid
flowchart LR
  A[Public records<br/>streets, buildings, terrain, transit] --> B[Data tools<br/>Python and Node.js]
  B --> C[public/data<br/>593 city cells and shared files]
  C --> D[Browser game<br/>src + Three.js]
  E[Cloudflare Worker<br/>optional] <-->|rooms| D
```

1. **Data preparation.** The [map tools](docs/MAP.md) combine the sources and measure everything in metres from Plaça de Catalunya. [`tools/cells.mjs`](tools/cells.mjs) cuts the result into cells.
2. **Moving window.** The browser builds only the cells [around the player](docs/WINDOW.md). [Simpler shapes](docs/HORIZON.md) keep the distant skyline visible.
3. **Rule-based façades.** [Façade rules](docs/FACADES.md) use a building’s age, shape and neighbourhood to place balconies, shutters and shopfronts.
4. **Flat simulation, hilly picture.** Traffic and collisions run on level ground; [shaders add the hills](docs/LAND.md) when the scene is drawn.
5. **One shared clock.** The [same clock](src/transit/clock.js) drives the sun, trains and buses.
6. **Local first.** Each browser simulates its own traffic and weather. In multiplayer, a [movement update](src/together/wire.js) takes 18 bytes.

![The 5 × 5 grid around the player on Barcelona’s street map. The centre cell shows building footprints, trees and the basilica in red. The game renders the same block in 3D.](docs/readme/sagrada.webp)

## Installation

**Requirements**

- Node.js 22.12 or newer (`.nvmrc` selects version 22)
- npm
- A desktop browser with WebGL 2 support

```bash
git clone https://github.com/dhiasaied/espanavuelo.git
cd espanavuelo
npm ci
```

The city data is included in `public/data/`. No map downloads or API keys are needed to run the game.

## Getting Started

Start the development server:

```bash
npm run dev
```

Then open [localhost:5199](http://localhost:5199/). The local game runs in solo mode.

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server on port 5199 |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the fast checks: gameplay rules, driving, shadows, the Passport and multiplayer logic |
| `npm run test:all` | Run every `*.test.mjs` file, including the local multiplayer Worker |

For a first ride, press `Esc` and choose **Ride → Start somewhere else → La Rambla**. Targeted checks for each kind of change are listed in [CONTRIBUTING.md](CONTRIBUTING.md#checks).

## Project Structure

```text
.
├── index.html            Cover and entry page of the game
├── workshop.html         Development page for viewing models
├── vite.config.js        Build, data fingerprints and link previews
├── src/
│   ├── main.js           Start-up and game loop
│   ├── cover/            First screen: travel mode, rider, bike and car
│   ├── models/           Landmarks and street objects
│   ├── facade/           Rules for building fronts
│   ├── drive/            Cars, races, chases and sound
│   ├── transit/          Metro, trains, buses and stations
│   ├── play/             Missions, maps, tricks and interviews
│   ├── carnet/           Barcelona Passport: stamps, visits and routes
│   ├── people/           Pedestrians, faces and animation
│   ├── together/         Multiplayer client
│   └── film/             Scenes used to film the game
├── public/
│   ├── data/             City cells, transit, models and textures
│   ├── cover/            Pictures of the first screen
│   ├── fonts/            Web fonts and their licences
│   └── logo.webp         Project logo
├── tools/                Data conversion, baking, tests and checks
├── deploy/               Cloudflare Worker and publishing scripts
└── docs/                 Guides to every system, with pictures
```

## Configuration

All settings are optional environment variables read at build time.

| Variable | Effect |
|---|---|
| `SITE_URL` | Public address of the site, used for link previews |
| `REPO_URL` | Repository address shown on the card at the edge of the city |
| `PUBLIC=1` | Builds the public copy, with its own notice in the interviews |

**Never publish the default build.** Create and check a public copy first:

```bash
SITE_URL=https://example.com PUBLIC=1 npm run build
node tools/open-check.mjs dist
```

**On Windows**, the system already defines a `PUBLIC` variable, so a plain build makes the public copy. Clear it for the current session before a normal build:

```powershell
Remove-Item Env:PUBLIC; npm run build
```

Publish `dist/` only after the check passes; the check covers the built site, not the repository or its history. The Worker is configured in [`deploy/wrangler.json`](deploy/wrangler.json), and its secret `STATS_PASSWORD` protects the [visitor counter](docs/COUNTER.md). The release procedure is described in [AGENTS.md](AGENTS.md#deploy-after-merging).

## Screenshots & Preview

![The Españavuelo logo over the game’s Barcelona.](docs/readme/landmarks-still.webp)

**On the street, underground and inside the Sagrada Família**

![The view over the handlebars on La Rambla, an L4 train at Urquinaona and the sunlit ceiling inside the Sagrada Família.](docs/readme/ride.webp)

| Beaches | Port |
|---|---|
| ![Nine beaches of Barcelona in the game.](docs/beach-look.webp) | ![Port Vell by day and by night.](docs/port-look.webp) |

## Video Presentation

The repository does not include a presentation video. This short animated preview shows the flight past the Sagrada Família, Casa Batlló, Torre Glòries and a bike jump at the Arc de Triomf:

![Animated preview: a pigeon flies past the Sagrada Família, followed by Casa Batlló, Torre Glòries and a bike jump in front of the Arc de Triomf.](docs/readme/landmarks.webp)

The tools for filming scenes inside the game are described in [docs/FILM.md](docs/FILM.md).

## Performance & Optimization

- **Streaming by cell:** only a 5 × 5 window of the city is built in detail, in small steps between frames.
- **Levels of detail:** landmarks have near and far versions, and distant districts use simplified shapes.
- **Web Workers:** heavy preparation such as cells, terrain and horizon runs outside the main thread.
- **Lower memory use:** page copies of shapes and pictures are released after upload, and large textures are [compressed on the graphics card](docs/MEMORY.md).
- **Compressed data:** the production build zips the city data and decompresses it in the browser.
- **Safe caching:** built data folders and scripts carry content fingerprints, so unchanged files are not downloaded again.
- **Quality settings:** the game offers several levels and an automatic mode.

## Responsive Design

The cover and menus adapt to wide, narrow, portrait and low-height desktop windows through CSS media queries and viewport-based sizes.

The game itself is **desktop only**. Devices whose main pointer is a finger receive a page explaining this, with a button to copy the link. Phones run out of memory before the city is built; the [measurements are documented](docs/MEMORY.md#phones).

## Security

- **No secrets in the repository.** Settings come from environment variables, and `.env` files are ignored by Git.
- **Publication check.** `tools/open-check.mjs` looks for private names, addresses and keys in a build before release.
- **Protected multiplayer.** The Worker accepts rooms only from its own host, limits request rates and validates each player’s appearance code.
- **Privacy-friendly counter.** The optional visitor counter uses no cookies and stores no addresses or visit log.
- **Safer responses.** Published files are served with `X-Content-Type-Options` and `Referrer-Policy` headers.

## Future Improvements

These directions follow from limits already documented in the project:

- Extend the map beyond the current edge, [one square at a time](docs/EXPAND.md).
- Replace estimated station depths and façades with recorded data where it becomes available.
- [Refresh the timetables](docs/TIMETABLE.md): the bundled calendars end on 17 January 2027 for AMB, 20 July 2027 for TMB and 31 December 2027 for FGC.
- Update the [bike hire model](docs/HIRE.md), whose licences run through 31 December 2026.
- Reduce memory use further, the main obstacle to running on phones and tablets.

## Credits and Data Sources

Españavuelo started as a fork of Altan Tutar’s [Boris Bikes: a ride through London](https://github.com/terminum-labs/boris-bikes), inspired by Anmol Tukrel’s *Bike Around NYC*. The original copyright and permission notices are kept in [LICENSE](LICENSE) and [public/licences.txt](public/licences.txt). Data and third-party assets have separate terms, listed below, in the game’s **Credits** and in [docs/licences](docs/licences/).

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

| What | Source and licence |
|---|---|
| Buildings | Dirección General del Catastro |
| Terrain, woods and landmark measurements | [ICGC](https://www.icgc.cat), CC BY 4.0 |
| Shops, trees, house numbers, signs, Bicing stations, terraces, bicycle racks and protected buildings | Ajuntament de Barcelona, [Open Data BCN](https://opendata-ajuntament.barcelona.cat/), CC BY 4.0 |
| Texts of the Barcelona Passport | Heritage catalogue of the Ajuntament de Barcelona, [Open Data BCN](https://opendata-ajuntament.barcelona.cat/), CC BY 4.0; [Wikidata](https://www.wikidata.org/), CC0 |
| Metro and buses | Font: TMB, dades actualitzades el 23/11/2026; AMB; FGC, CC BY 4.0 |
| Third-party 3D models in `public/data/m/` | CC BY 4.0 or CC0. See [src/credits/](src/credits/) |
| People | Nerina and the street and beach crowds: [Google GNM Body 4.0](https://google.github.io/GNM/), [Apache 2.0](public/gnm-licence.txt). Street and beach meshes: MakeHuman, CC0. Nerina, interviews and Santa’s face: [Microsoft Rocketbox avatar library](https://github.com/microsoft/Microsoft-Rocketbox), MIT |
| Motion | [ACCAD Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data), The Ohio State University, CC BY 3.0; [100STYLE](https://www.ianxmason.com/100style/) by Ian Mason, Sebastian Starke and Taku Komura, CC BY 4.0; [mocap.cs.cmu.edu](http://mocap.cs.cmu.edu), made with funding from NSF EIA-0196217, free to use. See [motion credits](docs/MOTION.md) |
| Skies and surfaces | Poly Haven and ambientCG, CC0 |
| Fonts | Local Helvetica Neue, Helvetica or Arial. Cabin, Archivo Narrow and Great Vibes: SIL OFL 1.1 |
| Moon | NASA, public domain |
| Voices | ElevenLabs |

Españavuelo is independent of Bicing, its operator, TMB, FGC, AMB, the Ajuntament de Barcelona and the companies shown in the game. Names and logos belong to their owners. No real fares or charges apply.

## Author

Dhia Eddine Saied - Full Stack Developer and UI/UX Designer

* GitHub: [@dhiasaied](https://github.com/dhiasaied)
* LinkedIn: [saied-dhia](https://www.linkedin.com/in/saied-dhia)
* TikTok: [@devdhia](https://www.tiktok.com/@devdhia)

## License

© Dhia Eddine Saied — All Rights Reserved.
