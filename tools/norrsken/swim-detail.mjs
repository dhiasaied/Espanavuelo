import sharp from 'sharp';

const size = 1024;
const clamp = x => Math.max(0, Math.min(1, x));
const spot = (x, y, w, h) => Math.exp(-((x / w) ** 2 + (y / h) ** 2));

/** Linear masks, in half millimetres: chest hair, fine body hair, and the light around muscle and bone. */
export async function detail() {
  const pixels = Buffer.alloc(size * size * 3);
  let seed = 391;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = Math.abs(i / 2 - 256), y = j / 2 + 980;
    const collar = 1401 + .26 * x + 3 * Math.sin(.042 * x);
    const pec = 1227 + .0035 * (x - 76) ** 2;
    const shade = .5 + .042 * (random() - .5)
      - .13 * spot(x - 53, y - collar + 9, 64, 8) + .094 * spot(x - 52, y - collar, 65, 5)
      - .19 * spot(x, y - 1410, 13, 9) - .07 * spot(x, y - 1316, 8, 68)
      - .108 * spot(x - 80, y - pec, 65, 9) + .04 * spot(x - 80, y - pec - 22, 53, 17)
      - .064 * spot(x, y - 1148, 6, 81) - .06 * spot(x - 68 - .13 * (y - 1144), y - 1138, 9, 91)
      - .042 * spot(x - 37, y - 1162 + .13 * x, 33, 6) - .038 * spot(x - 34, y - 1100 + .11 * x, 30, 7)
      - .29 * spot(x, y - 1041, 5, 6) - .09 * spot(x, y - 1046, 9, 5) + .1 * spot(x, y - 1033, 7, 3);
    pixels[3 * (j * size + i) + 2] = 255 * clamp(shade);
  }
  function hair(x, y, angle, length, curl, strength, channel) {
    const steps = Math.ceil(length * 2);
    for (let step = 0; step < steps; step++) {
      const u = step / steps;
      x += Math.sin(angle + u * curl);
      y += Math.cos(angle + u * curl);
      const i = Math.floor(x), j = Math.floor(y);
      for (let a = i; a <= i + 1; a++) for (let b = j; b <= j + 1; b++) {
        const k = 3 * ((a & 1023) + (b & 1023) * size) + channel;
        pixels[k] += (255 - pixels[k]) * (1 - Math.abs(x - a)) * (1 - Math.abs(y - b)) * strength * (1 - u * .8);
      }
    }
  }
  for (let i = 0; i < 24500; i++) {
    const x = random() * 326 - 163, y = 997 + random() * 413;
    const density = .58 * spot(x, y - 1312, 45, 70) + .32 * spot(Math.abs(x) - 78, y - 1320, 65, 57)
      + .33 * spot(x, y - 1235, 48, 119) + .48 * spot(x, y - 998, 19, 110) + .09 * spot(x, y - 1119, 82, 95);
    if (random() > density) continue;
    const turn = Math.sign(x) * (.78 + .48 * Math.sin(y / 26)) + (random() - .5) * 1.65;
    hair(512 + x * 2, (y - 980) * 2, (y > 1160 ? Math.PI : 0) + turn, 4 + random() * 14, (random() - .5) * 3.8, .42 + .56 * random(), 0);
  }
  for (let i = 0; i < 5550; i++) {
    const x = random() * size, y = random() * size;
    hair(x, y, Math.PI + .34 * Math.sin(x / 47) + (random() - .5) * 1.2, 4 + 11 * random(), (random() - .5) * 1.6, .32 + .6 * random(), 1);
  }
  await sharp(pixels, { raw: { width: size, height: size, channels: 3 } }).webp({ quality: 91, effort: 5, smartSubsample: true }).toFile('public/data/wear/swim-detail.webp');
}
