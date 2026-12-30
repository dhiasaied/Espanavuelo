import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { clamp, hash, lerp, normals, smooth } from './geo.mjs';

const bell = x => Math.exp(-x * x);
const trait = (seed, k) => hash(seed, k, 9) * 2 - 1;

export function restingFace(p, head) {
  const { lips: [mouth, , width], l, r, c } = p.face;
  const smile = trait(p.seed, 4) * .00145, skew = trait(p.seed, 1) * .00074;
  const touched = [];
  for (let i = 0; i < head.P.length; i += 3) {
    const x = head.P[i], y = head.P[i + 1], z = head.P[i + 2], side = Math.sign(x);
    const front = smooth(c[2] - .026, c[2] - .055, z);
    if (!front) continue;
    const corner = bell((Math.abs(x) - width * .91) / .012) * bell((y - mouth - .002) / .013);
    const eye = x < 0 ? l : r, lid = bell((x - eye[0]) / .012) * bell((y - eye[1] - .003) / .005);
    const rise = (smile + side * skew) * corner + (.0004 * trait(p.seed, 3) + side * skew * .38) * lid;
    if (Math.abs(rise * front) < .000001) continue;
    head.P[i + 1] += front * rise;
    touched.push(i);
  }
  const n = normals(head);
  for (const i of touched) head.N.set(n.subarray(i, i + 3), i);
}

function sample(values, x) {
  const k = clamp(x + (values.length - 1) / 2, 0, values.length - 1), i = Math.floor(k);
  return lerp(values[i], values[Math.min(i + 1, values.length - 1)], k - i);
}

function opening(hit, center) {
  const upper = [], lower = [];
  for (let dx = -16; dx <= 16; dx++) {
    const x = center[0] + dx * .001;
    let top = -10, bottom = 10;
    for (let j = -100; j <= 100; j++) {
      if (!hit(x, center[1] + j * .0001)?.eye) continue;
      top = j * .1 + .05;
      bottom = Math.min(bottom, j * .1 - .05);
    }
    upper.push(top);
    lower.push(bottom);
  }
  if (upper[16] - lower[16] < 3) throw new Error('Cannot fit the eyelid opening');
  for (const dir of [-1, 1]) {
    for (let i = 16 + dir; i >= 0 && i < upper.length; i += dir) {
      if (upper[i] < lower[i]) upper[i] = lower[i] = (upper[i - dir] + lower[i - dir]) / 2;
    }
  }
  const iris = (upper[16] + lower[16]) * .42 + .16;
  const at = dx => [sample(upper, dx), sample(lower, dx)];
  return { center, upper, lower, iris, at };
}

function mouthLine(hit, [y, , width]) {
  const n = Math.round(width * 1000), seam = [];
  for (let i = -n; i <= n; i++) {
    const depth = Array.from({ length: 81 }, (_, j) => hit(i * .001, y + (j - 40) * .0002)?.z ?? 0);
    let best = -Infinity, offset = 0;
    for (let j = 9; j < depth.length - 9; j++) {
      const recess = depth[j] - .5 * (depth[j - 9] + depth[j + 9]);
      const strength = Math.min(.008, recess) * bell((j - 46) / 32);
      if (strength > best) { best = strength; offset = (j - 40) * .2; }
    }
    seam.push(offset);
  }
  const smoothLine = seam.map((_, i) => {
    const near = seam.slice(Math.max(0, i - 2), i + 3).sort((a, b) => a - b);
    return near[Math.floor(near.length / 2)];
  });
  return x => y + sample(smoothLine, x * 1000) * .001;
}

/** Trace the visible surface of the close mesh, not the hidden eyeball or the unsimplified eyelid. Lid coordinates are in millimetres from the eye pivot. */
export function fitFeatures(p, vert, indices, pivots) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vert.p, 3));
  geometry.setIndex(indices.filter(i => vert.s[i] === 1 && vert.page[i]));
  const tree = new MeshBVH(geometry), ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, 0, 1));
  const hit = (x, y) => {
    ray.origin.set(x, y, -.4);
    const h = tree.raycastFirst(ray, THREE.DoubleSide);
    return h && { eye: vert.detail[h.face.a * 2] === 2, z: h.point.z };
  };
  const eyes = pivots.sort((a, b) => a[0] - b[0]).map(center => opening(hit, center));
  for (let i = 0; i < vert.s.length; i++) {
    if (vert.s[i] !== 1 || vert.detail[i * 2] !== 1) continue;
    const x = vert.p[i * 3], eye = eyes[Number(x > 0)], dx = (x - eye.center[0]) * 1000;
    if (Math.abs(dx) >= 14 || vert.p[i * 3 + 2] > eye.center[2]) continue;
    const y = (vert.p[i * 3 + 1] - eye.center[1]) * 1000, [a, b] = eye.at(dx);
    const weight = smooth(14, 7, Math.abs(dx)) * (y > (a + b) * .5 ? bell((y - a) / 5.8) : .35 * bell((y - b) / 4.5));
    vert.detail[i * 2 + 1] = Math.round(weight * 255);
  }
  const lids = eyes[0].upper.flatMap((_, i) => eyes.flatMap(e => [e.upper[i], e.lower[i]].map(y => Math.round(128 + y * 10))));
  return { eyes, lids, seam: mouthLine(hit, p.face.lips), brows: eyes.map(e => eyebrow(p, e.center)) };
}

function eyebrow(p, eye) {
  const s = p.spec.skin, side = Math.sign(eye[0]), seed = p.seed;
  const start = 10 + trait(seed, 6), end = Math.abs(eye[0]) * 1000 + 18 + trait(seed, 5) * 2;
  const thick = s.brow * 1000 || (p.spec.body.male ? 4.1 : 3.2);
  const lift = 2.45 + trait(seed, 13) * 1.76, tilt = trait(seed, 7) * 2.4;
  const arch = t => (s.browY ?? .016) * 1000 + trait(seed, 1) * side * 1.04 + trait(seed, 8)
    + lift * Math.sin(t * 3.7 - .74) - 3.6 * t ** 4 + tilt * (t - .5);
  const width = t => thick * (1 - .75 * t ** 1.8) * smooth(-.1, .14, t);
  const bins = Array.from({ length: 64 }, () => []);
  for (let i = 0; i < thick * 60; i++) {
    const r = k => hash(seed * side, i, k), t = r(1) * .96, high = r(2) > .71;
    const x = lerp(start, end, t), y = arch(t) + width(t) * (r(3) * .95 + (high ? .1 : -.96));
    const reach = 1.1 + (2.5 + 3.8 * r(4)) * smooth(-.08, .55, t);
    const rise = (high ? -.54 : 1) * (1.95 + r(5) * 3) * (1 - t) - 3.3 * t ** 3;
    const curve = .15 + r(6) * .84, radius = .09 + r(7) * .13;
    const strand = { x, y, reach, rise, curve, radius, value: .39 + .47 * r(8) };
    for (let j = Math.floor(x) - 1; j <= x + reach + 1; j++) bins[j]?.push(strand);
  }
  return (x, y) => {
    const t = (x - start) / (end - start);
    if (t <= 0 || t >= 1.12) return 0;
    const base = bell((y - arch(t)) / Math.max(.5, width(t))) * smooth(0, .13, t) * smooth(1, .65, t);
    let coverage = .48 * base;
    for (const h of bins[Math.floor(x)] ?? []) {
      const u = (x - h.x) / h.reach;
      if (u <= 0 || u >= 1) continue;
      const d = y - h.y - u * (h.rise + 4 * (1 - u) * h.curve);
      const slope = (h.rise + 4 * (1 - 2 * u) * h.curve) / h.reach;
      const w = h.radius * (1 - .86 * u * u) * Math.hypot(1, slope);
      coverage += (1 - coverage) * h.value * bell(d / w) * smooth(0, .13, u);
    }
    return coverage * (.68 + .26 * smooth(.01, .28, t));
  };
}
