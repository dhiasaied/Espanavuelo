import * as THREE from 'three';
import { smoother } from '../track.js';

/** Radius that no place in the city reaches: the layer lies everywhere. */
const WHOLE = 1e7;

/** A layer spreads from the focus of the shot. `front`: [from, to, first metres, last metres]; it grows by ratio, so the edge crosses the picture at an even pace. Left out, the layer never comes; `true`, it is there from the start. */
export function radius(front, t) {
  if (!front) return 0;
  if (front === true) return WHOLE;
  const [from, to, first, last] = front;
  if (t < from) return 0;
  return t >= to ? WHOLE : first * (last / first) ** (.4 * (t - from) / (to - from) + .6 * smoother((t - from) / (to - from)));
}

/** Where every front is measured from: x, height above the sea, z, and how much a metre of height counts. */
export const FOCUS = { value: new THREE.Vector4() };

/** frontAt(p): metres from the focus to p, with a ragged edge of the same roughness at every size. rimAt(d, r): 1 on the edge of a front of radius r, falling to 0 behind it. */
export const FRONT = `
uniform highp vec4 uFocus;
float dice(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float cloudy(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(dice(i), dice(i + vec3(1., 0., 0.)), f.x), mix(dice(i + vec3(0., 1., 0.)), dice(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(dice(i + vec3(0., 0., 1.)), dice(i + vec3(1., 0., 1.)), f.x), mix(dice(i + vec3(0., 1., 1.)), dice(i + vec3(1.)), f.x), f.y), f.z); }
float frontAt(highp vec3 p) { vec3 d = p - uFocus.xyz; d.y *= uFocus.w; float l = max(length(d), .01); vec3 q = vec3(d.xz / l * 6., log(l) * 5.) + 40.; return l * (1. + .16 * (cloudy(q) - .5) + .07 * (cloudy(q * 4.3) - .5) + .03 * (cloudy(q * 17.) - .5)); }
float rimAt(float d, float r) { return d < r ? exp((d - r) / (.04 * r + .15)) : 0.; }
`;
