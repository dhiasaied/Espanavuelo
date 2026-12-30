import * as THREE from 'three';
import { hash } from '../data.js';
import { fitText } from '../type.js';

/** Metres: the slip of a kitchen printer. */
export const TICKET = { wide: .080, high: .136 };

/** What the printer wrote: far too many. */
function written(c, w, h) {
  c.fillStyle = '#f8f6f0'; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = '#23211f'; c.textBaseline = 'alphabetic';
  const line = (text, y, size, align = 'center', weight = 700) => { fitText(c, text, size * w, w * (align === 'center' ? .84 : .4), weight, -.025); c.textAlign = align; c.fillText(text, align === 'left' ? w * .08 : align === 'right' ? w * .92 : w / 2, y * w); }, rule = y => { c.lineWidth = w * .006; c.setLineDash([w * .022, w * .016]); c.beginPath(); c.moveTo(w * .08, y * w); c.lineTo(w * .92, y * w); c.stroke(); };
  line('TEST KITCHEN', .155, .092); line('No. 0701', .245, .058, 'left', 600); line('FRI 07:01', .245, .058, 'right', 600); rule(.290);
  line('144', .745, .52); line('CROISSANTS', .900, .125); rule(.965);
  line('“One dozen, please.”', 1.060, .066, 'center', 600); rule(1.110);
  for (let i = 0, x = .16; x < .84; i++) { const wide = .006 + .012 * hash(i, 3); c.fillRect(x * w, 1.165 * w, wide * w, .165 * w); x += wide + .006 + .010 * hash(i, 5); }
  c.globalCompositeOperation = 'destination-out'; c.globalAlpha = .20; for (let i = 0; i < 260; i++) c.fillRect(0, hash(i, 8) * h, w, .7); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-over'; c.fillStyle = '#f8f6f0'; c.fillRect(0, 0, w, h);
}

/** Lies on y 0 with its middle at the origin, to be read by somebody at +z who looks to -z; the end that was torn off lifts a little, as paper from a roll does. */
export async function ticket() {
  const { wide, high } = TICKET, canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = Math.round(1200 * high / wide); written(canvas.getContext('2d'), canvas.width, canvas.height);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
  const g = new THREE.PlaneGeometry(wide, high, 24, 40), P = g.attributes.position, teeth = x => .0011 * Math.abs(((x / .0040) % 1 + 1) % 1 - .5);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), v = y / high + .5, lift = .0105 * Math.max(0, (v - .62) / .38) ** 2.2 + .0030 * Math.max(0, (.12 - v) / .12) ** 2; P.setXYZ(i, x, .0006 + lift, -y + (v > .999 ? teeth(x) : 0)); }
  g.computeVertexNormals();
  const G = new THREE.Group(), face = new THREE.MeshStandardMaterial({ map, roughness: .72 }), back = new THREE.MeshStandardMaterial({ color: 0xe9e6de, roughness: .85, side: THREE.BackSide });
  for (const look of [face, back]) { const m = new THREE.Mesh(g, look); m.castShadow = look === face; m.receiveShadow = true; G.add(m); }
  return G;
}
