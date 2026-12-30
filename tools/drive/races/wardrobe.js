import * as THREE from 'three';

const fade = (a, b, x) => THREE.MathUtils.smoothstep((x - a) / (b - a), 0, 1);

function paint(texture, draw, size = texture.image.width) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  c.scale(size / 1024, size / 1024);
  c.drawImage(texture.image, 0, 0, 1024, 1024);
  draw(c);
  texture.image = canvas;
  texture.needsUpdate = true;
}

function tint(c, top, bottom, dye) {
  const width = c.canvas.width, scale = width / 1024, image = c.getImageData(0, top * scale, width, (bottom - top) * scale), p = image.data;
  for (let i = 0; i < p.length; i += 4) {
    const x = (i / 4 % width) / scale, y = top + Math.floor(i / 4 / width) / scale;
    const rgb = dye(x, y, p[i], p[i + 1], p[i + 2]);
    if (rgb) [p[i], p[i + 1], p[i + 2]] = rgb;
  }
  c.putImageData(image, 0, top * scale);
}

function hoodie(c) {
  tint(c, 64, 1016, (x, y, r, g, b) => {
    if (b >= g * .65 || r < 32) return;
    if (x > 453 && x < 570 && y >= 466 && y < 543 && g > r * .8) return [r, r * .97, r * .92];
    const cotton = .25 + (r * .35 + g * .65) / 270;
    return [91 * cotton, 133 * cotton, 159 * cotton];
  });
}

const INK = '#1c2028', BONE = '#fff9e7', FLAME = '#ff6414', ICE = '#1de4d5';
function panel(c, path, color, width = 0) {
  if (width) { c.strokeStyle = color; c.lineWidth = width; c.stroke(new Path2D(path)); }
  else { c.fillStyle = color; c.fill(new Path2D(path)); }
}

function sleeve(c, side) {
  panel(c, 'M116 441H185L177 509L195 594L177 753L141 800L153 581Z', '#3e4650');
  panel(c, 'M119 441H173L167 488L136 541L158 587L143 677L117 589L103 534Z', FLAME);
  panel(c, 'M178 441H184L178 488L147 541L165 587L150 717L157 588L137 542L171 486Z', BONE);
  panel(c, 'M109 446L95 532L105 567M194 448L187 490L161 540L176 584L157 730', ICE, 2);
  panel(c, 'M117 789L143 646L152 703L191 629L171 790Z', FLAME);
  panel(c, 'M131 789L182 671L160 789Z', INK);
  panel(c, 'M183 789L201 669L149 789Z', BONE);
  panel(c, 'M36 791H248M36 798H248', '#878990', 1);
  c.save();
  c.translate(133, 547);
  c.rotate(Math.PI / 2);
  c.scale(side * .87, .92);
  panel(c, 'M-29 -17H32L26 18H-35Z', INK);
  panel(c, 'M-28 -16H31L25 17H-34Z', '#92959a', .8);
  c.transform(1, 0, -.2, 1, 0, 0);
  panel(c, 'M-27 -11H-23V12H-27Z', FLAME);
  panel(c, 'M-21 -11H-19V12H-21Z', ICE);
  panel(c, 'M-13 -6L-7 -11H-1V12H-8V-3L-13 0ZM6 -11H19L22 -8V9L19 12H5V7H16V4H6L3 1V-8ZM9 -6V-1H16V-6Z', BONE);
  c.restore();
}

function jacket(c) {
  tint(c, 32, 995, (x, y, r, g, b) => {
    const torso = x > 330 && x < 694;
    if (!torso && (y < 443 || y > 864)) return;
    if (torso && y > 512 && y < 835 && (Math.abs(x - 512) < 16 || Math.abs(x - 514) > 74) && g > r * .7) return;
    const cloth = g > .7 * r ? .98 : r / 110;
    return [35 * cloth, 40 * cloth, 49 * cloth];
  });
  c.globalAlpha = .86;
  for (const side of [1, -1]) {
    c.save();
    if (side < 0) { c.translate(1023, 0); c.scale(-1, 1); }
    panel(c, 'M362 431H453L486 451L477 491L412 501H361Z', '#3e4650');
    panel(c, 'M366 439H451L477 453L468 484L365 491Z', FLAME);
    panel(c, 'M365 495L466 488L452 494L365 501Z', BONE);
    panel(c, 'M366 505L463 495L396 507Z', ICE);
    panel(c, 'M375 512L464 503L481 511M378 553L477 543', '#747882', .7);
    panel(c, 'M364 571L416 633L399 833H336V613Z', '#171b20');
    panel(c, 'M422 521L432 521L427 533H417ZM435 521H441L436 533H430Z', FLAME);
    panel(c, 'M444 521H477L475 526H442ZM441 528H468L466 533H439Z', BONE);
    sleeve(c, side);
    c.restore();
  }
  panel(c, 'M353 849L403 849L451 859L487 882M670 849L620 849L572 859L536 882', FLAME, 2);
  panel(c, 'M379 856L405 856L451 867L483 889M644 856L618 856L572 867L540 889', '#979ba1', .65);
  panel(c, 'M500 519Q512 524 524 519L511 564Z', BONE);
  panel(c, 'M509 565H514L513 584H508Z', '#a8acb1');
  panel(c, 'M510 576H512V582H510Z', INK);
}

function fadeCut(c) {
  tint(c, 115, 370, (x, y, r, g, b) => {
    const side = Math.abs(x - 512), short = fade(150, 285, y) * fade(135, 222, side) * fade(385, 308, side) * fade(100, 45, r);
    if (!short) return;
    const buzz = short * (.55 + ((x * 17 + y * 31) % 7) * .11);
    return [r + 34 * buzz, g + 25 * buzz, b + 21 * buzz];
  });
  panel(c, 'M331 223Q286 229 227 277Q281 238 330 228ZM313 241Q281 250 259 272Q288 250 311 245Z', '#a0795a');
}

function tips(c) {
  tint(c, 0, 490, (x, y, r, g, b) => {
    const crest = x > 804 && y < 264 ? fade(206, 75, y) : x > 250 && x < 760 && y > 240 ? fade(475, 280, y) : 0;
    if (!crest) return;
    const light = crest * (15 + 1.8 * r);
    return [r + light, g + light * .84, b + light * .62];
  });
}

function cut(h) {
  const rest = h.rest = h.rest.slice();
  for (let i = 0; i < h.S.c.hair * 3; i += 3) {
    const x = rest[i], y = rest[i + 1], z = rest[i + 2];
    const crest = fade(.087, .14, y) * fade(.118, .025, z);
    rest[i] -= .015 * crest + x * .088 * fade(.005, .051, y) * fade(.085, .064, y);
    rest[i + 1] += crest * (.012 + .003 * Math.sin(180 * x + 36 * z));
    rest[i + 2] -= .008 * crest;
  }
  for (const v of new Set(h.d.body)) {
    const i = 3 * v + 1;
    rest[i] -= .038 * fade(-.174, -.08, rest[i]);
  }
  h.now.set(rest);
  const canon = h.near.attributes.canon.clone(), uv = h.near.attributes.uv;
  for (let i = 0; i < canon.count; i++) {
    const x = Math.abs(uv.getX(i) - .5), y = uv.getY(i);
    if (x > .14 && x < .236 && y > .24 && y < .345) canon.setX(i, 9);
  }
  for (const g of [h.near, h.far]) g.setAttribute('canon', canon);
}

function studs(h) {
  for (const side of [-1, 1]) {
    const stud = new THREE.Mesh(new THREE.IcosahedronGeometry(.0036, 0), new THREE.MeshStandardMaterial({ color: 0xe7edf5, emissive: 0x78797e, roughness: .23, metalness: .45, flatShading: true }));
    stud.position.set(side * .085, -.054, .073);
    h.skull.add(stud);
  }
}

export function dress(h) {
  if (h.id === 'nerina') {
    paint(h.pic.body, hoodie);
    for (const part of [h.parts.skin, h.parts.hair]) part.material.uniforms.uDye.value.x = .78;
  } else if (h.id === 'm10') {
    paint(h.pic.body, jacket, 3072);
    paint(h.pic.color, fadeCut);
    paint(h.pic.hair, tips);
    cut(h);
    studs(h);
  }
}
