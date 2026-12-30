import * as THREE from 'three';
import { LAND, landUniforms } from '../../land.js';
import { FOCUS, FRONT } from './front.js';
import { loadPack } from '../../data.js';
import { CELL } from '../../pack.js';

const NEVER = 1e9, LIFT = .5;
const flat = (extra, vertexShader, fragmentShader, o) => new THREE.ShaderMaterial({ uniforms: { ...landUniforms, uFocus: FOCUS, uFront: { value: 0 }, uDim: { value: 1 }, ...extra }, vertexShader, fragmentShader, side: THREE.DoubleSide, ...o });
const attribute = (g, name, list, size, Kind = Float32Array) => g.setAttribute(name, new THREE.BufferAttribute(Kind === Float32Array ? Float32Array.from(list) : new Kind(list), size));
const still = (geometry, material) => { const m = new THREE.Mesh(geometry, material); m.frustumCulled = false; geometry.boundingSphere = new THREE.Sphere(); return m; };

/** Lines of equal height over the whole land, every 5 m and brighter every 25 m, from the elevation grid that also bends the streets of the game. */
export function contours() {
  const box = new THREE.PlaneGeometry(1, 1, 1100, 1240);
  return still(box, flat({}, `${LAND}\nvarying highp vec3 at; void main() { vec2 size = vec2(textureSize(lLand, 0)) / lLandG.z; at.xz = lLandG.xy + (position.xy + .5) * size; at.y = landAt(at.xz); gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); }`, `
    ${LAND}\n${FRONT}\nuniform float uFront, uDim; varying highp vec3 at;
    vec4 weights(float f) { float g = 1. - f; return vec4(g * g * g, 4. - 6. * f * f + 3. * f * f * f, 4. - 6. * g * g + 3. * g * g * g, f * f * f) / 6.; }
    float smoothLand(highp vec2 p) { highp vec2 q = (p - lLandG.xy) * lLandG.z / 2., b = floor(q); vec2 f = q - b; vec4 x = weights(f.x), y = weights(f.y); ivec2 most = textureSize(lLand, 0) - 1; float s = 0.; for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) s += x[i] * y[j] * float(texelFetch(lLand, clamp((ivec2(b) + ivec2(i, j) - 1) * 2, ivec2(0), most), 0).r); return s / 64. - 20.; }
    float line(float h, float every, float wide) { float q = h / every, f = max(fwidth(q), 1e-5), d = abs(fract(q - .5) - .5) / f; return (1. - smoothstep(wide - .6, wide + .6, d)) * smoothstep(.5, .08, f); }
    void main() { float d = frontAt(at), h = smoothLand(at.xz) - .4; if (d > uFront) discard; float away = exp(-distance(at, cameraPosition) / 9000.), k = max(line(h, 5., .55) * .42, line(h, 25., .95)); gl_FragColor = vec4(vec3(.80, .88, .95) * k * (.35 + .65 * away) * (1. + 1.6 * rimAt(d, uFront)) * uDim + vec3(.010, .014, .018), 1.); }`));
}

/** Metres along the streets from the crossing nearest to x, z to every other one. */
function reach(streets, x, z) {
  const { nodes, adj, a, b, len } = streets, n = nodes.length / 2, far = new Float64Array(n).fill(NEVER), heap = [];
  let first = 0, best = NEVER;
  for (let i = 0; i < n; i++) { const d = Math.hypot(nodes[i * 2] - x, nodes[i * 2 + 1] - z); if (d < best && adj[i].length > 2) { best = d; first = i; } }
  const push = (d, i) => { let k = heap.push([d, i]) - 1; while (k) { const up = (k - 1) >> 1; if (heap[up][0] <= heap[k][0]) break; [heap[up], heap[k]] = [heap[k], heap[up]]; k = up; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let k = 0; ;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[k][0]) break; [heap[c], heap[k]] = [heap[k], heap[c]]; k = c; } } return top; };
  far[first] = 0; push(0, first);
  while (heap.length) { const [d, i] = pop(); if (d > far[i]) continue; for (const e of adj[i]) { const j = a[e] === i ? b[e] : a[e], to = d + len[e]; if (to < far[j]) { far[j] = to; push(to, j); } } }
  return far;
}

/** Every street of the map as a flat band of its true width. They grow out of the crossing nearest to the focus, along the network. */
export function roads(streets, x, z) {
  const far = reach(streets, x, z), P = [], N = [], K = [], I = [];
  for (let e = 0; e < streets.n; e++) {
    if (streets.rank[e] > 10) continue;
    const p = streets.pts.of(e), L = streets.len[e], from = far[streets.a[e]], to = far[streets.b[e]], half = streets.w[e] / 2 + .4, main = streets.rank[e] <= 4 ? 1 : .62;
    let s = 0;
    for (let k = 0; k + 3 < p.length; k += 2) {
      const dx = p[k + 2] - p[k], dz = p[k + 3] - p[k + 1], l = Math.hypot(dx, dz); if (l < .01) continue;
      const nx = -dz / l, nz = dx / l, parts = Math.ceil(l / 14), over = half * .5;
      for (let j = 0; j <= parts; j++) {
        const u = j / parts, along = u * l + (j === 0 ? -over : j === parts ? over : 0), d = Math.min(from + s + u * l, to + L - s - u * l), n = P.length / 2;
        for (const side of [-1, 1]) { P.push(p[k] + dx / l * along, p[k + 1] + dz / l * along); N.push(nx * side, nz * side); K.push(half, d, main); }
        if (j < parts) I.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
      }
      s += l;
    }
  }
  const g = new THREE.BufferGeometry(); attribute(g, 'position', P, 2); attribute(g, 'side', N, 2); attribute(g, 'road', K, 3); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1));
  return still(g, flat({ uPixel: { value: .001 } }, `${LAND}\nuniform float uPixel; attribute vec2 side; attribute vec3 road; varying vec3 vRoad; varying float vAway; void main() { vRoad = road; highp vec3 w = vec3(position.x, 0., position.y); w.y = landAt(w.xz) + ${LIFT}; vAway = distance(w, cameraPosition); w.xz += side * max(road.x, vAway * uPixel * (.45 + .55 * road.z)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); gl_Position.z -= .0004 * gl_Position.w; }`,
    `uniform float uFront, uDim; varying vec3 vRoad; varying float vAway; void main() { float d = uFront - vRoad.y; if (d < 0.) discard; float tip = exp(-d / (.05 * uFront + 6.)); gl_FragColor = vec4(mix(vec3(.45, .50, .56) * (.4 + .6 * vRoad.z), vec3(1.), tip) * (.3 + .7 * exp(-vAway / 6000.)) * mix(uDim, 1., tip), 1.); }`));
}

const AGE = [[1850, 0xff7a2e], [1900, 0xffa63d], [1930, 0xf6d06a], [1960, 0xb9c8a4], [1980, 0x6fb0bd], [2005, 0x4d8fe0], [2026, 0x7f7bff]].map(([year, c]) => [year, new THREE.Color().setHex(c, THREE.LinearSRGBColorSpace)]);
const UNKNOWN = new THREE.Color().setHex(0x6a7078, THREE.LinearSRGBColorSpace);
/** The colour of a year: orange for the oldest houses, then yellow, grey green, blue; grey where the Cadastre knows none. */
function aged(year) {
  if (!year) return UNKNOWN;
  let i = 0; while (i < AGE.length - 2 && year > AGE[i + 1][0]) i++;
  const [a, from] = AGE[i], [b, to] = AGE[i + 1];
  return from.clone().lerp(to, THREE.MathUtils.clamp((year - a) / (b - a), 0, 1));
}

/** The plan of every house within `wide` metres, from the Cadastre, in the colour of the year it was built. */
export async function plans(cells, x, z, wide = 2700) {
  const names = [...cells].filter(k => { const [a, b] = k.split('_').map(Number); return Math.hypot((a + .5) * CELL - x, (b + .5) * CELL - z) < wide; }), P = [], C = [], F = [], I = [], EP = [], ES = [], EC = [], EI = [];
  let count = 0;
  const lay = pack => {
    const ring = pack.lines('ring'), rings = pack.get('rings'), year = pack.get('year');
    for (let i = 0; i < year.length; i++) {
      const loops = []; for (let r = rings[i]; r < rings[i + 1]; r++) { const p = ring.of(r), l = []; for (let k = 0; k < p.length; k += 2) l.push(new THREE.Vector2(p[k], p[k + 1])); if (l.length > 3 && l[0].distanceTo(l.at(-1)) < .01) l.pop(); if (l.length > 2) loops.push(l); }
      if (!loops.length) continue; count++;
      const [outer, ...holes] = loops, all = loops.flat(), c = aged(year[i]), n = P.length / 2, mx = outer.reduce((s, q) => s + q.x, 0) / outer.length, mz = outer.reduce((s, q) => s + q.y, 0) / outer.length;
      for (const q of all) { P.push(q.x, q.y); C.push(c.r, c.g, c.b); F.push(mx, mz); }
      for (const t of THREE.ShapeUtils.triangulateShape(outer, holes)) I.push(n + t[0], n + t[1], n + t[2]);
      for (const l of loops) for (let k = 0; k < l.length; k++) { const a = l[k], b = l[(k + 1) % l.length], d = Math.hypot(b.x - a.x, b.y - a.y); if (d < .05) continue; const e = EP.length / 4; for (const [q, side] of [[a, -1], [a, 1], [b, -1], [b, 1]]) { EP.push(q.x, q.y, mx, mz); ES.push(-(b.y - a.y) / d * side, (b.x - a.x) / d * side); EC.push(c.r, c.g, c.b); } EI.push(e, e + 1, e + 2, e + 2, e + 1, e + 3); }
    }
  };
  for (let i = 0; i < names.length; i += 8) for (const pack of await Promise.all(names.slice(i, i + 8).map(k => loadPack(`./data/cells/${k}.json`)))) lay(pack);
  const fill = new THREE.BufferGeometry(), edge = new THREE.BufferGeometry(), own = { uPixel: { value: .001 } };
  attribute(fill, 'position', P, 2); attribute(fill, 'tone', C, 3); attribute(fill, 'middle', F, 2); fill.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1));
  attribute(edge, 'position', EP, 4); edge.setAttribute('spot', edge.attributes.position); attribute(edge, 'side', ES, 2); attribute(edge, 'tone', EC, 3); edge.setIndex(new THREE.BufferAttribute(new Uint32Array(EI), 1));
  const shine = `${FRONT}\nuniform float uFront, uDim, uEdge; varying vec3 vTone; varying highp vec3 vMiddle; varying float vAway; void main() { float d = frontAt(vMiddle); if (d > uFront) discard; float tip = rimAt(d, uFront); gl_FragColor = vec4(mix(vTone * uEdge, vec3(1.), tip * .8) * (.3 + .7 * exp(-vAway / 5000.)) * mix(uDim, 1., tip), 1.); }`;
  const vertex = wide => `${LAND}\nuniform float uPixel; attribute vec3 tone; attribute vec2 ${wide ? 'side; attribute vec4 spot' : 'middle'}; varying vec3 vTone; varying highp vec3 vMiddle; varying float vAway; void main() { vTone = tone; vMiddle = vec3(${wide ? 'spot.z, 0., spot.w' : 'middle.x, 0., middle.y'}); vMiddle.y = landAt(vMiddle.xz); highp vec3 w = vec3(position.x, 0., position.y); w.y = landAt(w.xz) + ${LIFT}; vAway = distance(w, cameraPosition); ${wide ? 'w.xz += side * max(.12, vAway * uPixel * .55);' : ''} gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); gl_Position.z -= ${wide ? '.0006' : '.0005'} * gl_Position.w; }`;
  const parts = [still(fill, flat({ ...own, uEdge: { value: .34 } }, vertex(false), shine)), still(edge, flat({ ...own, uEdge: { value: 1 } }, vertex(true), shine))];
  return { parts, count };
}
