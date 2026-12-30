import * as THREE from 'three';
import { whole } from '/src/land.js';
import { greenGroup, lightState } from '/src/streets.js';

const HIGH = [3.14, 2.86, 2.58], OUT = .341, RADIUS = .103, COLOURS = [[1, .035, .02], [1, .42, .02], [.03, 1, .38]], LIT = 9, DARK = .012, PICTURE = 2048, ROWS = 21, QUICK = 26;

/** The front of a lamp with its light diodes, as one sees it from half a metre away. */
function diodes() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), M = PICTURE / 2, step = PICTURE / ROWS; c.width = c.height = PICTURE; g.fillStyle = '#2a2a2a'; g.fillRect(0, 0, PICTURE, PICTURE);
  for (let j = -ROWS; j <= ROWS; j++) for (let i = -ROWS; i <= ROWS; i++) {
    const x = M + (i + (j % 2) / 2) * step, y = M + j * step * Math.sqrt(3) / 2, d = Math.hypot(x - M, y - M) / M; if (d > .95) continue; const q = g.createRadialGradient(x, y, 0, x, y, step * .47);
    q.addColorStop(0, '#fff'); q.addColorStop(.35, '#f2f2f2'); q.addColorStop(.62, '#777'); q.addColorStop(1, '#2a2a2a00'); g.fillStyle = q; g.beginPath(); g.arc(x, y, step * .48, 0, 7); g.fill();
  }
  const edge = g.createRadialGradient(M, M, M * .8, M, M, M); edge.addColorStop(0, '#0000'); edge.addColorStop(1, '#000c'); g.fillStyle = edge; g.fillRect(0, 0, PICTURE, PICTURE);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** The three lamps of one traffic light, fit to be looked at from close by. They follow the lights of the city. */
export class Lamps {
  constructor(scene) {
    this.group = whole(new THREE.Group()); this.group.name = 'film lamps';
    const map = diodes(), disc = new THREE.CircleGeometry(RADIUS, 96), rubber = new THREE.MeshStandardMaterial({ color: 0x151619, roughness: .63 });
    const ring = new THREE.LatheGeometry([[.109, .276], [.109, OUT - .002], [.107, OUT + .002], [.103, OUT + .002], [.102, OUT - .003]].map(([r, z]) => new THREE.Vector2(r, z)), 96);
    this.on = [0, 0, 0]; this.lamps = HIGH.map(y => {
      const rim = new THREE.Mesh(ring, rubber), m = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false }));
      rim.rotation.x = -Math.PI / 2; rim.position.y = y; m.position.set(0, y, -OUT); m.rotation.y = Math.PI; this.group.add(rim, m); return m;
    });
    this.group.visible = false; scene.add(this.group);
  }
  /** post: a traffic light of props.sigGrid. */
  at(post) { this.post = post; this.group.position.set(post.x, post.y || 0, post.z); this.group.rotation.set(post.pitch || 0, -post.yaw, post.roll || 0); this.group.visible = true; this.on.fill(0); this.last = null; }
  point([right, high, distance]) { return this.group.localToWorld(new THREE.Vector3(-right, high, -OUT - distance)).toArray(); }
  /** state: 0 red, 1 amber, 2 green, 3 red and amber; without it that of the city. */
  step(dt, clock, state) {
    if (!this.post) return; const s = state ?? lightState(greenGroup(this.post.raw), clock), want = [s === 0 || s === 3, s === 1 || s === 3, s === 2]; this.state = s;
    this.lamps.forEach((m, i) => { this.on[i] = this.last === null ? +want[i] : this.on[i] + (want[i] - this.on[i]) * (1 - Math.exp(-dt * QUICK)); m.material.color.setRGB(...COLOURS[i].map(v => v * (DARK + LIT * this.on[i]))); }); this.last = s;
  }
}
