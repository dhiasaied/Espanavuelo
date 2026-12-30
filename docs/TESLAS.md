# US 2024 performance Teslas

`TESLAS[id]` in [`src/drive/teslas.js`](../src/drive/teslas.js) gives the picker its `name` and advertised `mph60` time in seconds. `eye` is the driver's eye position `[x, y, z]` in metres in the finished cabin model. Pass `spec` to [`new CarBody(spec)`](../src/drive/body.js). The solver does not read the target time. `OWN` is still the Long Range AWD baseline for the default body, borrowed vehicles and rivals.

## Reference vehicles

All four are AWD. The Model Y is the **pre-Juniper** car. The links in each row give the sources for the figures. Tesla's US manuals supply dimensions without mirrors, tyres and curb-to-curb turning circles. Curb mass excludes people and cargo. For the cars, use *Car and Driver*'s US 2024 base curb weight, converted at 0.45359237 kg/lb and rounded to the nearest kg. For the truck, use Tesla's tri-motor all-terrain column.

| Trim | Curb lb → kg | Length × width, mm | Wheelbase, mm | Track front/rear, mm | Tyres front / rear | Circle, m | 0–60 s / max mph |
|---|---:|---:|---:|---:|---|---:|---:|
| `3` Model 3 Performance | [4054 → 1839][3m] | [4724 × 1850][3d] | 2875 | 1582/1560 | [235/35R20 / 275/30R20][3t] | [11.7][3c] | [2.9 / 163][3v] |
| `s` Model S Plaid | [4776 → 2166][sm] | [5021 × 1987][sd] | 2960 | [1690/1700][sa] | [285/35R20 / 305/30R20][st] | [12.3][sc] | [1.99 / 200][sv] |
| `y` Model Y Performance | [4398 → 1995][ym] | [4751 × 1921][yd] | 2890 | 1646/1630 | [255/35R21 / 275/35R21][yt] | [12.1][yc] | [3.5 / 155][yv] |
| `cyberbeast` Cybertruck Cyberbeast | [6898 → 3129][bd] | [5682.9 × 2031.8][bd] | 3635 | 1772/1772 | [LT285/65R20 both][bt] | [13.25][bc] | [2.6 / 130][bv] |

**The 200 mph Model S requires the [carbon ceramic brakes and suitable tyres][strack].** This is the [20-inch Track Package][styre], not the standard speed limiter. Wheel options change the real weight; the three car masses above are trim references, not individual scale readings. The Cyberbeast on all-season tyres would weigh 3113 kg.

## Exterior references

For the [2024 Model 3 Performance](https://www.caranddriver.com/photos/g62598817/2024-tesla-model-3-performance-test-gallery/), compare the bonnet edges, slim lights, vertical air curtains and lower splitter with the Performance photos, not the Long Range bumper. The [rear badge](https://hips.hearstapps.com/hmg-prod/images/2024-tesla-model-3-performance-111-67115eae2db5b.jpg?resize=1100:*) replaces the earlier lettering. The [pre-refresh Model Y photos](https://carsandbids.com/auctions/30QdgnLP/2024-tesla-model-y-performance) show the roofline and rear door openings.

## Local measurements

One `CarBody` per run in Node, 240 calls to `drive(1/240, hands, {})` per second. Dry, level road, no boost, damage or extra speed limit. These are **simulation results**, not road tests.

| ID | 0–60 from rest, s | First foot, s | 0–60 after rollout, s (target) | ¼ mile, s @ mph | Max mph | 70–0 ft | Lift m/s² | Corner g | Circle m |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `3` | 3.217 | 0.317 | 2.900 (2.90) | 11.07 @ 124.7 | 162.95 | 163 | 1.92 | 0.92 | 11.68 |
| `s` | 2.271 | 0.279 | 1.992 (1.99) | 9.33 @ 150.6 | 199.95 | 149 | 2.03 | 1.13 | 12.27 |
| `y` | 3.842 | 0.338 | 3.504 (3.50) | 11.94 @ 115.0 | 154.94 | 157 | 1.65 | 0.94 | 12.08 |
| `cyberbeast` | 2.904 | 0.300 | 2.604 (2.60) | 10.98 @ 118.8 | 129.95 | 177 | 1.98 | 0.75 | 13.25 |

- **Launch:** Hold `{ go: 1 }` from rest. Count the first step at each threshold. For the advertised times, subtract the time to travel the first foot (`-z ≥ 0.3048 m`) from the time to reach 60 mph (26.8224 m/s). Subtract the same rollout for the quarter mile; report instantaneous speed at 402.336 m. Read maximum speed after 60 s. Results are rounded separately; one step is 4.17 ms.
- **Brakes and lift:** Start with `vz` set to minus the initial speed. From 70 mph, hold `{ brake: 1 }` to `v < 0.05 m/s` and measure `-z`. From 60 mph, release both pedals for one second. Lift is the speed lost per second, including drag.
- **Turns:** Hold `steer: 1` for six seconds. Below 20 m/s use `go: 1`, otherwise `0.001`. Average `spin × speed / 9.81` over the final three seconds. For the circle, repeat at 3.2 m/s with `go: 0.1` below that speed. Use the same initial speed as the target. Average twice the outer front hub's turning radius plus the front tyre width.

For comparison, *Car and Driver* recorded [11.0 s at 125 mph, 163 ft and 0.92 g for the 2024 Model 3][3test] and [11.0 s at 119 mph, 176 ft and 0.75 g for the 2024 Cyberbeast][btest]. The corner run above is not a fixed-diameter skidpad. Older tests give useful checks, not 2024 specifications: [2021 S Plaid, 9.4 s at 151 mph][stest] and [pre-refresh Y Performance, 12.0 s at 114.7 mph][ytest].

## What the simulation assumes

- `hl` and `hw` are half the body length and width. `front + back` is wheelbase; the split sets static axle loads. Assume 48% front for 3/S/Y. The truck uses Tesla's 1521 kg front and 1608 kg rear. `track` and `radius` describe the front axle. Rear values default to the front. Nominal radius in mm is `12.7 × rim inches + tyre width × aspect ratio / 100`; loaded rolling radius will differ.
- `push` limits drive force per kg. `power` is effective W/kg at the wheels, not rated motor output. Above 27 m/s power falls smoothly by `powerFade`, reaching that reduction at 55 m/s. `top` is the limiter in m/s (mph × 0.44704). `rearShare` is the assumed rear share of the requested tractive force before traction control. The solver groups the two rear motors of the Model S Plaid and Cyberbeast into one axle. It does not reproduce Tesla's control software.
- `brake` and `regen` request deceleration in m/s². Lift-off regeneration tapers near rest and is capped by `regenPower` in W/kg. No battery temperature or charge limits are simulated. `grip` is peak longitudinal grip at static load; `sideRatio` scales lateral force on the same combined-slip curve. These are fitted values, not tyre ratings.
- Drag coefficients, frontal areas, wheel inertia, centre-of-mass heights and suspension rates are estimates. Spring, compression, rebound and anti-roll values are front/rear pairs. Air and adaptive suspensions use one fixed road setting. The Cyberbeast models the [updated four-wheel steering][bsteer]: about 10° at the inside rear wheel at low speed. The rear axle steers against the front at parking speeds and slightly with it at speed. The 4–22 m/s transition is an assumption.

[3m]: https://www.caranddriver.com/tesla/model-3/specs/2024/tesla_model-3_tesla-model-3-performance_2024
[sm]: https://www.caranddriver.com/tesla/model-s/specs/2024/tesla_model-s_tesla-model-s_2024
[ym]: https://www.caranddriver.com/tesla/model-y/specs/2024/tesla_model-y_tesla-model-y_2024/452423
[3d]: https://service.tesla.com/docs/Public/OwnersManual/model3/en_us/GUID-56562137-FC31-4110-A13C-9A9FC6657BF0.html
[sd]: https://service.tesla.com/docs/Public/OwnersManual/models/en_us/GUID-91E5877F-3CD2-4B3B-B2B8-B5DB4A6C0A05.html
[sa]: https://service.tesla.com/docs/ModelS/ServiceManual/Palladium/en-us/GUID-6537652C-5A32-4F97-95B9-A624A267EA2C.html
[yd]: https://service.tesla.com/docs/Public/OwnersManual/2020_2024_modely/en_us/GUID-E47C4A6D-528E-419C-8C57-FD3864644C34.html
[bd]: https://service.tesla.com/docs/Public/OwnersManual/cybertruck/en_us/GUID-12A976DD-EB60-431B-AFF1-5A37E95006DB.html
[3t]: https://service.tesla.com/docs/Public/OwnersManual/model3/en_us/GUID-FDDB10EF-FFA9-46EB-B8CC-03614AE92B6B.html
[st]: https://service.tesla.com/docs/Public/OwnersManual/models/en_us/GUID-FDDB10EF-FFA9-46EB-B8CC-03614AE92B6B.html
[yt]: https://service.tesla.com/docs/Public/OwnersManual/2020_2024_modely/en_us/GUID-FDDB10EF-FFA9-46EB-B8CC-03614AE92B6B.html
[bt]: https://service.tesla.com/docs/Public/OwnersManual/cybertruck/en_us/GUID-9284C9F2-A2F2-4604-83BF-6599F47766B7.html
[3c]: https://service.tesla.com/docs/Public/OwnersManual/model3/en_us/GUID-E414862C-CFA1-4A0B-9548-BE21C32CAA58.html
[sc]: https://service.tesla.com/docs/Public/OwnersManual/models/en_us/GUID-E414862C-CFA1-4A0B-9548-BE21C32CAA58.html
[yc]: https://service.tesla.com/docs/Public/OwnersManual/2020_2024_modely/en_us/GUID-E414862C-CFA1-4A0B-9548-BE21C32CAA58.html
[bc]: https://service.tesla.com/docs/Public/OwnersManual/cybertruck/en_us/GUID-32CD64C8-5661-45A8-BFB6-35603858F7FB.html
[3v]: https://insideevs.com/news/719013/2024-tesla-model3-epa-range-consumption/
[sv]: https://insideevs.com/news/719347/2024-tesla-models-epa-range-energy-consumption/
[yv]: https://insideevs.com/news/719143/2024-tesla-modely-epa-range-consumption/
[bv]: https://insideevs.com/news/706361/2024-tesla-cybertruck-range-specs-pricing-overview/
[strack]: https://service.tesla.com/docs/Public/OwnersManual/models/en_us/GUID-4B41E787-8D69-4338-98B8-2F70A76629A8.html
[styre]: https://service.tesla.com/docs/ModelS/ServiceManual/Palladium/en-us/GUID-92AB1F42-7358-45AD-BACC-90A41BB3E715.html
[bsteer]: https://www.motortrend.com/news/best-tech-2025-tesla-cybertruck-steer-by-wire-chassis/
[3test]: https://www.caranddriver.com/reviews/a62597386/2024-tesla-model-3-performance-test/
[stest]: https://www.caranddriver.com/reviews/a38423992/2021-tesla-model-s-plaid-by-the-numbers/
[ytest]: https://www.motortrend.com/features/tesla-model-y-vs-ford-mustang-mach-e-price-value-comparison/
[btest]: https://www.caranddriver.com/tesla/cybertruck-2024
