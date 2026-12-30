import { PEOPLE, CLOTHES, personOf } from '../together/people.js';
import { WHO } from './who.js';

const sheets = new Map(), W0 = 1920, H0 = 1080;
/** The dots of a sheet of public/cover/who, laid out as who.js says. */
const load = url => { if (!sheets.has(url)) sheets.set(url, (async () => { const im = new Image(); im.fetchPriority = 'high'; im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height); })().catch(e => { sheets.delete(url); throw e; })); return sheets.get(url); };
export const forgetPeople = () => sheets.clear();
const tint = {"bike":{"top":[[-0.082,0.467,0.39],[0.852,0.424,-0.186],[0.676,0.04,-0.009],[0.327,0.096,0.539],[0.127,0.399,0.61],[0.945,0.855,0.686],[0.921,0.358,0.446],[0.193,-0.013,0.037]],"helmet":[null,[1.017,0.929,0.772],[0.121,0.035,0.147],[0.867,0.516,-0.018],[0.365,0.158,0.652],[-0.055,0.553,0.505],[0.984,0.522,0.607]]},"walk":{"top":[[-0.093,0.403,0.423],[0.759,0.406,0.025],[0.549,0.094,0.138],[0.233,0.142,0.544],[0.088,0.375,0.601],[0.894,0.803,0.718],[0.811,0.39,0.513],[0.1,0.02,0.147]],"helmet":[null,[0.929,0.887,0.837],[0.039,0.021,0.223],[0.754,0.469,0.088],[0.278,0.165,0.691],[-0.085,0.502,0.583],[0.87,0.51,0.662]]}};
const asPictured = (m, brand) => brand === 'bicing' && m.person === PEOPLE[0].id && !m.helmet && CLOTHES.every(([key]) => m[key][0] === PEOPLE[0][key][0] && m[key][1] === 0);
const rgb = n => [n >> 16, n >> 8 & 255, n & 255].map(v => (v / 255) ** 1.24);

/** The bike is painted last and gives way where it is as near as a hand on its grip. */
const BEHIND_HANDS = -1;

function paint(out, depth, sheet, [x, y], colour, skin, bias) {
  const { data: src, width: stride, height } = sheet, width = stride / 2;
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const p = (j * stride + i) * 4, alpha = src[p + 3] / 255;
    if (!alpha) continue;
    const mask = p + width * 4, code = src[mask + 3], z = (code & 127) - bias;
    const at = (y + j) * out.width + x + i;
    if (depth[at] < z) continue;
    depth[at] = z;
    const mix = src[mask] / 255, dye = code & 128 ? skin : colour;
    for (let k = 0; k < 3; k++) {
      const o = at * 4 + k;
      out.data[o] += alpha * (src[p + k] * Math.max(0, 1 + mix * (dye[k] - 1)) - out.data[o]);
    }
    out.data[at * 4 + 3] = Math.max(out.data[at * 4 + 3], src[p + 3]);
  }
}

/** Paints the rider of the look m, and on the bike picture also the bike of the scheme brand, over the cover's own picture. Nerina on a Bicing is that picture, so then the canvas goes. A later call for the same canvas wins. */
export async function dressCover(canvas, way, m, brand) {
  const picture = WHO[way];
  canvas.wanted = m;
  if (!picture || asPictured(m, way === 'bike' ? brand : 'bicing')) { canvas.style.opacity = 0; return; }
  const { box: [x, y, w, h], pos, skin } = picture;
  const cut = personOf(m.person).cut ? '-m' : '';
  const parts = [[m.person + (m.helmet ? '-hat' : ''), tint[way].helmet[m.helmet] || [1, 1, 1], 0]];
  for (const [key, , , colours] of CLOTHES) {
    if (key === 'shoes' && way === 'walk') continue;
    const [style, index] = m[key];
    parts.push([style + (key === 'shoes' ? '' : cut), key === 'top' ? tint[way].top[index] : rgb(colours[index][1]), key === 'top' ? 1 : 0]);
  }
  if (way === 'bike') parts.push([brand, [1, 1, 1], BEHIND_HANDS]);
  let sheets;
  try {
    sheets = await Promise.all(['empty', ...parts.map(([id]) => id)].map(id => load('./cover/who/' + way + '-' + id + '.webp')));
  } catch {
    if (canvas.wanted === m) canvas.style.opacity = 0;
    return;
  }
  if (canvas.wanted !== m) return;
  const out = new ImageData(sheets[0].data.slice(), w, h), depth = new Uint8Array(w * h).fill(255);
  parts.forEach(([id, colour, bias], i) => paint(out, depth, sheets[i + 1], pos[id], colour, skin[m.person], bias));
  if (canvas.width !== W0) { canvas.width = W0; canvas.height = H0; }
  canvas.getContext('2d').putImageData(out, x, y);
  canvas.style.opacity = 1;
}
