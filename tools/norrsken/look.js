import * as THREE from 'three';
import { load } from '/src/norrsken/load.js';
import { Daylight } from '/src/norrsken/daylight.js';
import { HouseFloors } from '/src/norrsken/walk.js';
import { movingDoors } from '/src/norrsken/doors.js';
import { inSight } from '/src/norrsken/sight.js';
import { Finish, LOOK } from '/src/light/finish.js';
import { U } from '/src/data.js';
import { mood } from '/src/norrsken/mood.js';

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
const finish = new Finish(renderer);
finish.resize(innerWidth, innerHeight, 4);
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 900);
const house = await load(),
  light = new Daylight(house);
scene.add(house.group);
house.group.add(light.sky);
movingDoors(house, new HouseFloors(house.head.levels, 0));
scene.add(new THREE.HemisphereLight(0xfff4e3, 0x746353, 1.8));
window.house = house;
let last;
window.view = ({ from, at, fov = 66, levels, hour = 'noon', wet = 0 }) => {
  camera.position.set(...from);
  camera.lookAt(...at);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  if (last !== hour) light.sun(renderer, hour);
  last = hour;
  for (const [id, l] of house.levels) l.group.visible = !levels || levels.includes(id);
  light.set(camera.position, hour, wet);
  Object.assign(LOOK, mood(levels?.[0] ?? 0, from[0], from[2]));
  renderer.info.autoReset = false;
  renderer.info.reset();
  finish.fresh = true;
  U.uWet.value = 0.5;
  finish.render(scene, camera, 1.15);
  return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
};
/** One of the PICTURES of src/norrsken/mirrors.js at an hour: w by h linear colours, from the lower edge up, seen by an eye as far behind the glass as whoever looks stands before it. */
window.reflection = ({ x, side, eye: [far, up, along], deep, z, y, level }, hour, w, h) => {
  const target = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType }),
    glass = far + 0.1,
    k = glass / (far + deep),
    [left, right] = (side < 0 ? [along - z[1], along - z[0]] : [z[0] - along, z[1] - along]).map(v => v * k);
  camera.position.set(x - side * far, up, along);
  camera.lookAt(x + side, up, along);
  camera.updateMatrixWorld();
  camera.projectionMatrix.makePerspective(left, right, (y[1] - up) * k, (y[0] - up) * k, glass, 900);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  light.sun(renderer, hour);
  last = hour;
  light.set(camera.position, hour);
  for (const [id, l] of house.levels) l.group.visible = id === level;
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, camera);
  const out = new Float32Array(w * h * 4);
  renderer.readRenderTargetPixels(target, 0, 0, w, h, out);
  renderer.setRenderTarget(null);
  target.dispose();
  return Array.from(out, v => Math.round(v * 1e4) / 1e4);
};
const small = new THREE.WebGLRenderTarget(320, 180),
  frustum = new THREE.Frustum();
/** Draws only some groups of the house, small, and hands back the picture. */
function glance(want) {
  for (const [n, l] of house.levels) l.group.visible = want(n);
  renderer.setRenderTarget(small);
  renderer.clear();
  renderer.render(scene, camera);
  const pixels = new Uint8Array(320 * 180 * 4);
  renderer.readRenderTargetPixels(small, 0, 0, 320, 180, pixels);
  renderer.setRenderTarget(null);
  return pixels;
}
const apart = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if ([0, 1, 2].some(c => Math.abs(a[i + c] - b[i + c]) > 12)) n++;
  return n / (a.length / 4);
};
/** What an eye would miss if only the groups that inSight picks were drawn: the share of the picture, and the groups it lacks. */
window.missing = ({ from, yaw, pitch, id }) => {
  camera.position.set(...from);
  camera.rotation.set(pitch, -yaw, 0, 'YXZ');
  camera.fov = 66;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  light.set(camera.position, 'noon');
  frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const seen = inSight(id, camera.position, frustum),
    drawn = glance(n => seen.has(n)),
    share = apart(glance(() => true), drawn);
  if (share < 0.002) return { share };
  return { share, lost: [...house.levels.keys()].filter(q => !seen.has(q) && apart(glance(n => seen.has(n) || n === q), drawn) > 0.001) };
};
window.ready = true;
