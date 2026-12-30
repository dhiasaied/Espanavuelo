import * as THREE from 'three';
import { catalogue } from '../../../src/harbour/ships/index.js';
import { U, setNoise } from '../../../src/kit.js';
import { noiseTexture } from '../../../src/textures.js';

setNoise(noiseTexture());
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(1440, 620);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1440 / 620, .1, 2000);
const sky = new THREE.HemisphereLight(0xebf6ff, 0x9ca6a6), sun = new THREE.DirectionalLight(0xffedd7);
sun.position.set(1, 1, -.62);
const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: 0x246177 }));
water.rotation.x = -Math.PI / 2;
scene.add(sky, sun, water);

export const names = Object.keys(catalogue);
export function picture(id, angle, elevation, night, far) {
  const { build, meta } = catalogue[id], { height, length } = meta.hull;
  const ship = build(far);
  scene.add(ship);
  U.uNight.value = night ? 1 : 0;
  sky.intensity = night ? .28 : 1.8;
  sun.intensity = night ? .25 : 2.26;
  scene.background = new THREE.Color(night ? 0x122239 : 0xc3deea);
  const distance = Math.max(length * 1.14, 3.12 * height);
  camera.position.set(distance * Math.cos(angle), height * .48 + elevation * distance, distance * Math.sin(angle));
  camera.lookAt(0, height * .48, 0);
  renderer.render(scene, camera);
  scene.remove(ship);
  ship.traverse(obj => { obj.geometry?.dispose(); if (obj.isInstancedMesh) obj.dispose(); });
  return renderer.domElement.toDataURL('image/png').split(',')[1];
}
