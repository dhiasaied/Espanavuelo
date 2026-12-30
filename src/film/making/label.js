import { smooth } from '../track.js';
import { SANS } from '../../type.js';

const CARD = './work/film/making/card-4k.png';
let card = null;
/** Fetches the closing card that all films of the game share. It is made outside this repository; docs/FILM.md says where it comes from. */
export async function loadCard() {
  if (card) return; const image = new Image(); image.src = CARD;
  await image.decode().catch(() => { throw new Error(`film: no closing card at ${CARD}. Copy card-4k.png there first, see docs/FILM.md.`); }); card = image;
}
const shaded = (g, p) => { g.shadowColor = 'rgba(0, 0, 0, .75)'; g.shadowBlur = 18 * p; g.fillStyle = '#fff'; };
const rise = (q, t) => smooth(t / .22) * smooth((q.len - t) / .16);

/** The words of the film about the making, in points of a picture 1280 wide. label: what comes now, large, at the lower left. question: the one between the two parts. cta: the shared closing card over a soft dark, with the credits that the licences of the maps ask for. */
export const LABELS = {
  label(g, q, t, out, X) {
    const p = X(1 / 1280), k = rise(q, t), y = X(.5625) - 62 * p; g.globalAlpha = k; g.textAlign = 'left'; shaded(g, p); g.font = `700 ${50 * p}px ${SANS}`; g.letterSpacing = `${-.6 * p}px`;
    for (let i = 0; i < 2; i++) g.fillText(q.text, 60 * p, y + 10 * p * (1 - smooth(t / .3)));
  },
  question(g, q, t, out, X) {
    const p = X(1 / 1280); g.globalAlpha = rise(q, t); g.textAlign = 'center'; shaded(g, p); g.font = `700 ${92 * p}px ${SANS}`; g.letterSpacing = `${-1.6 * p}px`;
    for (let i = 0; i < 2; i++) g.fillText(q.text, X(.5), X(.5625) * .54);
  },
  cta(g, q, t, out, X) {
    const p = X(1 / 1280), h = X(.5625), k = smooth(t / .5); g.globalAlpha = k * .32; g.fillStyle = '#05070d'; g.fillRect(0, 0, X(1), h);
    const s = g.createRadialGradient(X(.5), h * .48, 0, X(.5), h * .48, X(.42)); s.addColorStop(0, 'rgba(5, 7, 13, .52)'); s.addColorStop(1, 'rgba(5, 7, 13, 0)'); g.globalAlpha = k; g.fillStyle = s; g.fillRect(0, 0, X(1), h);
    g.imageSmoothingQuality = 'high'; g.drawImage(card, 0, 8 * p * (1 - k), X(1), h);
    g.globalAlpha = smooth((t - .5) / .5) * .85; g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `400 ${13.5 * p}px ${SANS}`; q.credit.forEach((s, i) => g.fillText(s, X(.5), h - (26 + (q.credit.length - 1 - i) * 20) * p));
  },
};
