import * as THREE from 'three';
import { SANS } from '../type.js';
import { lathe, torus, merge } from '../shapes.js';

/** A picture drawn by hand, for a material. */
export function drawn(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}
const shaded = m => {
  m.castShadow = m.receiveShadow = true;
  return m;
};

/** A plain mug of the house, 9.5 cm high, its middle at the origin. color: the glaze; coffee: 0 leaves it empty. */
export function mug({ color = 0xf1ede4, coffee = 1 } = {}) {
  const wall = [
      [0, -0.046],
      [0.034, -0.046],
      [0.0385, -0.043],
      [0.041, -0.03],
      [0.0415, 0.046],
      [0.0405, 0.0482],
      [0.038, 0.046],
      [0.0375, -0.03],
      [0.034, -0.038],
      [0, -0.039],
    ],
    parts = [lathe(wall, color, 40), torus(0.024, 0.0055, color, 0, 0.002, 0.05, 0, Math.PI / 2)];
  if (coffee)
    parts.push(
      lathe(
        [
          [0.0378, 0.032],
          [0.03, 0.0322],
          [0, 0.0322],
        ],
        0x4a2a17,
        40
      )
    );
  return shaded(new THREE.Mesh(merge(parts.map(g => (g.index ? g.toNonIndexed() : g))), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.12, side: THREE.DoubleSide })));
}

/** The white card of the house. It lies flat, its long side along x, its face up. */
export function pass() {
  const w = 0.0428,
    h = 0.027,
    r = 0.0032,
    s = new THREE.Shape();
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.absarc(w - r, -h + r, r, -Math.PI / 2, 0);
  s.lineTo(w, h - r);
  s.absarc(w - r, h - r, r, 0, Math.PI / 2);
  s.lineTo(-w + r, h);
  s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-w, -h + r);
  s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.0008, bevelEnabled: false, curveSegments: 10 }),
    P = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i) / w / 2 + 0.5, P.getY(i) / h / 2 + 0.5);
  g.rotateX(-Math.PI / 2);
  const map = drawn(1024, 646, (c, W, H) => {
    c.fillStyle = '#fbfaf6';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#1d1c1a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `500 118px ${SANS}`;
    c.fillText('<norrsken>', W / 2, H / 2 - 8);
  });
  return shaded(new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.18 })));
}

/** The pavement before the door: the square tiles of the city with their four round petals. */
export function pavement(x0, z0, x1, z1) {
  const map = drawn(512, 512, (g, w) => {
    g.fillStyle = '#a9a49a';
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,250,240,.05)' : 'rgba(40,36,30,.06)';
      g.fillRect((i * 197.3) % w, (i * 91.7) % w, 2, 2);
    }
    g.strokeStyle = 'rgba(70,66,60,.75)';
    g.lineWidth = 5;
    g.strokeRect(0, 0, w, w);
    g.strokeStyle = 'rgba(88,84,77,.55)';
    g.lineWidth = 7;
    for (const [x, y] of [
      [0.5, 0.3],
      [0.5, 0.7],
      [0.3, 0.5],
      [0.7, 0.5],
    ]) {
      g.beginPath();
      g.arc(x * w, y * w, w * 0.15, 0, 7);
      g.stroke();
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set((x1 - x0) / 0.2, (z1 - z0) / 0.2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.86 }));
  m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  m.receiveShadow = true;
  return m;
}
