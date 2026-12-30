# Memory

Barcelona's shapes and pictures live on the graphics card. After the first draw the page lets its own copies go (`src/lean.js`), which halves the memory the game holds.

**If you add something, keep to these rules**

- A shape that is rewritten while the game runs (a flag, clock hands, a repainted bike) must say so: `geometry.attributes.position.setUsage(THREE.DynamicDrawUsage)`. Shapes with any such attribute are left alone. Forget it and you get `Cannot read properties of null` on the next change.
- Do not read `attribute.array` of something in the scene after loading. Bounding boxes and spheres are kept.
- A picture made from numbers goes through `drop(texture)`.
- Walls: `streets.side(i)` gives `[x, z, x, z]`; they are stored in one flat list.
- Large coloured pictures are packed to a quarter on the graphics card a few seconds after the start (`src/squeeze.js`, BC7), a strip a frame: about 630 MB less, nothing more to download. `Press.scan` finds what was drawn once from a canvas or a file, has at least 600 000 dots and sides that divide by four. Everything else is named in `main.js` with `press.add`. Not for pictures that carry several unrelated numbers in one dot (reliefs), nor for one that `copyTextureToTexture` still writes to. A packed picture that is given `needsUpdate` begins again as a plain one.
- `?keep` and `?film` in the address keep every copy.
- If the browser takes the graphics card away, the page reloads.

## Phones

Españavuelo is for computers only. A device whose main pointer is a finger, phone or tablet, gets a page that says "Españavuelo is only available on desktop", with the link to copy and no way past it. A build shows it before the game is fetched (`tools/hold.mjs`, which `vite.config.js` puts in the start-up); run from its source, the game says the same through `desktopOnly()` in `src/main.js`. `node tools/test.mjs touch` checks both, with `SITE=dist` for the build. The game has no touch controls and no settings of its own for phones.

Measured on an iPhone 15 Pro, iOS 27.3, Safari, over HTTPS, in December 2026:

- Safari kills the page process at about 2 GB (1.95–1.99 GB in every run) and starts the page again. After two kills it shows "A problem repeatedly occurred". The kill comes halfway through the loading bar, while the docks, trees and traffic are built.
- The graphics process of the phone stays under 240 MB, while WebKit's graphics process on a Mac holds 2.4 GB for the same build. The phone most likely counts graphics memory against the page, so the 2 GB has to hold both the JavaScript and the pictures and shapes on the card.
- WebKit on a Mac (Playwright's WebKit, in the phone mode of that time) needs about 1.9 GB in the page and 2.4 GB in the graphics process while riding; its peak swings between 1.8 and 3.2 GB with the timing of garbage collection.
- Loading allocates about 5.7 GB of short-lived objects in Chrome. The largest parts: the far version of every landmark (1.3 GB), docks, trees and street things (1.1 GB), traffic (0.4 GB), the city blocks (0.4 GB), the warm-up of the materials (0.6 GB).
- On iOS 27, a plain `http://` page from the local network runs JavaScript without its fast compiler, in Safari and in Chrome alike (WebKit bug 324968). Measure a phone over HTTPS only, for example `tailscale serve` on the tailnet.
- Safari on an iPhone has no fullscreen for a page (`document.fullscreenEnabled` is undefined); only "Add to Home Screen" fills the screen. In landscape with Safari's bars, the game gets 734 × 263 CSS pixels.

The branch `espanavuelo/phone` (draft pull request #130, not to be merged) keeps all the phone and touch work: the touch controls with the stick and the ring of buttons, the phone layout, the `phone` settings of `src/lean.js`, and cuts that were measured but not enough on their own: the far version only of the skyline's landmarks, no woods of Collserola or their plants, city surfaces at half size, a shorter reach for wall relief, canvases let go after upload, shapes sent to the card during loading, and the far city after the start. Together they take the allocations from 5.7 to about 4 GB. A phone that plays would need about 60 % less memory on both sides.
