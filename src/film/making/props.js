import * as THREE from 'three';

/** Things for `build` of the shots about the making. */
export const MAKING = {
  /** Leaves things out of a shot by the names of their materials: hz-wall, the plain houses of the far city, has a shelf in the sea at Barceloneta. */
  without(L, names) {
    const o = new THREE.Object3D(), gone = []; L.scene.traverse(q => { if (q.material && names.includes(q.material.name)) { gone.push([q, q.layers.mask]); q.layers.mask = 0; } });
    o.dispose = () => { for (const [q, mask] of gone) q.layers.mask = mask; }; return o;
  },
  /** Waits until every boat near x, z lies there with all its rails and ropes, for the port fetches them only when somebody comes near. */
  async moored(L, x, z) {
    const { port } = L, late = () => [...port.kinds.values()].some(k => k.fetching.size || k.wants < Infinity), end = performance.now() + 60000;
    do { port.wait = 0; port.update(0, x, z, L.clock); await new Promise(r => setTimeout(r, 30)); } while (late() && performance.now() < end); if (late()) throw new Error('film: boats of the harbour did not load within a minute'); return new THREE.Object3D();
  },
  /** The beach as full as at midday, whatever hour the film's light is called. */
  async full(L) {
    const o = new THREE.Object3D(), { beaches } = L.streets; await beaches.loading; beaches.update = (camera, sky, t) => beaches.constructor.prototype.update.call(beaches, camera, { wet: sky.wet, now: sky.now, key: 'noon' }, t);
    o.dispose = () => { delete beaches.update; }; return o;
  },
  /** Prints of bare feet in the sand from the first picture on, laid as the game lays them (src/beach/prints.js): [[x, z, bearing in degrees, side], ...]. The game's own waves wash them away. */
  footprints(L, list) {
    const o = new THREE.Object3D(), { beaches } = L.streets; let laid = false;
    o.userData.tick = () => { if (laid) return; laid = true; const { prints } = beaches; prints.trail.length = 0; for (const [x, z, bearing, side] of list) { const yaw = bearing * Math.PI / 180; prints.put('bare', x + side * .09 * Math.cos(yaw), z + side * .09 * Math.sin(yaw), yaw, side, .29, L.clock); } prints.draw(L.camera.position, [], L.clock); };
    o.dispose = () => { beaches.prints.trail.length = 0; }; return o;
  },
};
