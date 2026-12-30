import * as THREE from 'three';
import { FOCUS, FRONT } from './front.js';

/** The laser scan of the ICGC as points, made by tools/film/scan_points.py: houses amber, trees green, ground grey, each as bright as the photograph taken with it. */
export async function scan(url = './work/film/making/scan.bin') {
  const r = await fetch(url); if (!r.ok) throw new Error(`film: no laser scan at ${url} (${r.status}). Run tools/film/scan_points.py first.`);
  const b = await r.arrayBuffer(), [size] = new Uint32Array(b, 0, 1), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, size))), g = new THREE.BufferGeometry();
  const spots = new THREE.BufferAttribute(new Uint16Array(b, 8 + size, head.n * 4), 4);
  g.setAttribute('position', spots); g.setAttribute('spot', spots);
  const m = new THREE.ShaderMaterial({ uniforms: { uFocus: FOCUS, uFront: { value: 0 }, uDim: { value: 1 }, uPixel: { value: .001 }, uCorner: { value: new THREE.Vector3(...head.corner) }, uStep: { value: head.step } },
    vertexShader: `${FRONT}\nattribute highp vec4 spot; uniform highp vec3 uCorner; uniform float uFront, uStep, uPixel, uDim; varying vec3 vTone;
      void main() { highp vec3 w = spot.xyz * uStep + uCorner; float d = frontAt(vec3(w.x, uFocus.y, w.z)), more = floor(spot.w / 256.), kind = spot.w - more * 256.; if (d > uFront) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
        float tip = rimAt(d, uFront), far = distance(w.xz, uFocus.xz), gap = .15 + far * .0007, light = more / 255.; w.y -= tip * tip * (4. + .02 * uFront); vec3 tone = kind > 1.5 ? vec3(.42, .70, .60) : kind > .5 ? vec3(1., .76, .45) : vec3(.40, .44, .53);
        vTone = mix(tone * (.26 + 1.10 * light), vec3(.95, 1., 1.), tip * .75) * uDim; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); gl_PointSize = clamp(gap / (uPixel * gl_Position.w), 1.25, 26.); }`,
    fragmentShader: 'varying vec3 vTone; void main() { gl_FragColor = vec4(vTone, 2.); }' });
  const p = new THREE.Points(g, m); p.frustumCulled = false; g.boundingSphere = new THREE.Sphere(); return { points: p, count: head.n };
}
