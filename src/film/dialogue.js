import { clamp } from '../data.js';
import { smooth } from './track.js';
import { SANS, fitText } from '../type.js';
const GOLD = '#ffb21e', PAPER = [247, 245, 238], INK = [20, 22, 26], DARK = [16, 18, 22];
const TONE = { honest: [74, 163, 223], bold: [232, 98, 44], funny: [224, 161, 27], safe: [139, 143, 150], bluff: [168, 105, 201] };
/** How much larger than in a window 1280 wide: a film is also seen on a phone. */
const LARGER = 1.16;
const rgb = (c, k = 1, a = 1) => `rgba(${c.map(v => Math.min(255, Math.round(v * k))).join()}, ${a})`, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/** The cursor: how far card i is lit at second t. steps: the seconds at which it goes one down. */
const lit = (i, steps, t) => { const here = k => k < 0 ? 0 : 1 - smooth((t - (steps[k] ?? 1e9)) / .1), come = i ? smooth((t - steps[i - 1]) / .1) : 1; return come * here(i); };
/** A line in one or two rows of about the same length, no wider than `most`. */
function balanced(g, text, most) { if (g.measureText(text).width <= most) return [text]; const words = text.split(' '), wide = k => Math.max(g.measureText(words.slice(0, k).join(' ')).width, g.measureText(words.slice(k).join(' ')).width), at = words.slice(1).map((_, k) => k + 1).reduce((a, b) => wide(b) < wide(a) ? b : a); return [words.slice(0, at).join(' '), words.slice(at).join(' ')]; }
const shaded = (g, text, x, y, px) => { g.shadowColor = 'rgba(0, 0, 0, .8)'; g.shadowOffsetY = px; g.shadowBlur = px * 8; g.fillText(text, x, y); g.shadowOffsetY = 0; g.shadowBlur = px * 3; g.fillText(text, x, y); };

/** Words of an interview as the game draws them now (src/play/interview/ui.js), for `words` of a shot:
 * line { who, text, aside }: a subtitle, or above the open list;
 * choice { list: [[text, tone], ...], steps, pick }: times for moving down and confirming, in seconds since the menu appeared;
 * mission { text, under, y }: the big letters after an interview; y: their height in the picture. */
export const DIALOGUE = {
  line(g, q, t, _, X) {
    const px = X(LARGER / 1280), size = 25 * px, you = q.who === 'You'; g.globalAlpha *= clamp(t / .08, 0, 1); g.textBaseline = 'alphabetic'; g.textAlign = 'center'; g.font = `500 ${size}px ${SANS}`;
    const rows = balanced(g, q.text, X(.295)), x = X(.5), foot = X(.5625 * (q.aside ? .21 : .90)); g.fillStyle = '#fff'; rows.forEach((row, i) => shaded(g, row, x, foot - (rows.length - 1 - i) * size * 1.32, px));
    g.font = `700 ${16.6 * px}px ${SANS}`; g.letterSpacing = `${.33 * px}px`; g.fillStyle = you ? '#a9d3ff' : GOLD; shaded(g, q.who, x, foot - (rows.length - 1) * size * 1.32 - size * 1.10, px); g.letterSpacing = '0px';
  },
  choice(g, q, t, _, X) {
    const px = X(.30 / 432), W = X(.30), H = 51 * px, gap = 7 * px, x = X(.35), foot = X(.5625 * .89), n = q.list.length; g.globalAlpha *= clamp(t / .1, 0, 1); g.textBaseline = 'middle';
    q.list.forEach(([text, tone], i) => {
      const on = lit(i, q.steps, t), y = foot - (n - i) * H - (n - 1 - i) * gap, middle = y + H / 2, key = 26 * px, kx = x + 12 * px;
      const picked = t >= q.pick && on > .5;
      g.save();
      if (picked) {
        g.translate(x + W / 2, middle);
        const scale = .95 + .05 * smooth((t - q.pick) / .12);
        g.scale(scale, scale);
        g.translate(-x - W / 2, -middle);
      }
      g.fillStyle = rgb(mix(DARK, PAPER, on), 1, .85 + .15 * on); g.beginPath(); g.roundRect(x, y, W, H, 14 * px); g.fill();
      g.fillStyle = `rgba(255, 255, 255, ${.12 * (1 - on)})`; g.fillRect(kx, middle - key / 2, key, key); g.fillStyle = picked ? '#087554' : rgb(TONE[tone], 1, on); g.fillRect(kx, middle - key / 2, key, key);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${15 * px}px ${SANS}`; g.fillText(picked ? '✓' : String(i + 1), kx + key / 2, middle + .8 * px);
      g.fillStyle = rgb(TONE[tone], 1.45 - .83 * on); g.textAlign = 'right'; g.font = `500 ${14 * px}px ${SANS}`;
      const right = x + W - 14 * px, left = kx + key + 12 * px;
      const space = right - g.measureText(tone).width - 10 * px - left;
      g.fillText(tone, right, middle + .8 * px);
      g.fillStyle = rgb(mix([255, 255, 255], INK, on)); g.textAlign = 'left';
      fitText(g, text, 18.56 * px, space, 500);
      g.fillText(text, left, middle + .8 * px);
      g.restore();
    });
  },
  mission(g, q, t, _, X) {
    const x = X(.5), y = X(.5625 * (q.y ?? .5));
    g.globalAlpha *= smooth(t / .09);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    fitText(g, q.text, X(.042), X(.285), 700, -.04);
    shaded(g, q.text, x, y, X(.0014));
    if (q.under) {
      g.font = `500 ${X(.021)}px ${SANS}`; g.letterSpacing = '0px';
      shaded(g, q.under, x, y + X(.038), X(.001));
    }
  },
};
