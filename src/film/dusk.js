import { clamp } from '../data.js';
import { fitText } from '../type.js';

const settle = (t, seconds) => 1 - (1 - clamp(t / seconds, 0, 1)) ** 3;

function ink(g, size) {
  g.fillStyle = '#fff';
  g.shadowColor = 'rgba(0, 0, 0, .65)';
  g.shadowBlur = size * .24;
  g.shadowOffsetY = size * .045;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'center';
}

export const DUSK = {
  dusk(g, q, t, _, X) {
    const [x, y] = q.at, whole = q.whole ?? q.text, k = settle(t, .26);
    const size = fitText(g, whole, X(q.size), X(.286), 700, -.045);
    ink(g, size);
    g.textAlign = 'left';
    const left = X(x) - g.measureText(q.center ? q.text : whole).width / 2, base = X(.5625 * y);
    const kept = q.text.slice(0, q.kept ?? 0);
    if (kept) g.fillText(kept, left, base);
    g.globalAlpha *= k;
    g.fillText(q.text.slice(kept.length), left + g.measureText(kept).width, base + (1 - k) * size * .13);
  },
  note(g, q, t, _, X) {
    const [x, y] = q.at, k = settle(t, .25);
    const size = fitText(g, q.text, X(q.size), X(.286), 500, -.02);
    g.globalAlpha *= k;
    ink(g, size);
    g.fillText(q.text, X(x), X(.5625 * y) + (1 - k) * size * .15);
  },
  /** Where to play, the largest words of the film: q.say, and the address q.text beneath it, over a shade that rises from the foot of the picture. The lamp before the address turns green q.lamp seconds in. */
  invite(g, q, t, _, X) {
    const [x, y] = q.at, h = X(.5625), k = settle(t, .3), top = h * (y - .34);
    const shade = g.createLinearGradient(0, top, 0, h);
    for (const [at, dark] of [[0, 0], [.35, .3], [.62, .7], [1, .86]]) shade.addColorStop(at, `rgba(6, 5, 16, ${dark})`);
    g.globalAlpha *= k;
    g.fillStyle = shade;
    g.fillRect(0, top, X(1), h - top);
    g.translate(X(x), h * y);
    const size = fitText(g, q.text, X(q.size), X(.8), 700, -.015), rise = (1 - k) * size * .13;
    ink(g, size);
    g.fillText(q.text, 0, rise);
    const left = -g.measureText(q.text).width / 2;
    fitText(g, q.say, size * .45, X(.8), 500, -.02);
    g.fillText(q.say, 0, rise - size * 1.08);
    g.fillStyle = t >= q.lamp ? '#5dffae' : 'rgba(255, 255, 255, .4)';
    g.beginPath();
    g.arc(left - size * .42, rise - size * .26, size * .13, 0, 2 * Math.PI);
    g.fill();
  },
  place(g, q, t, _, X) {
    const [x, y] = typeof q.at === 'function' ? q.at(q.t + t) : q.at;
    const size = fitText(g, q.text, X(q.size), X(.28), 700, .015);
    const k = settle(t, .22), up = q.dot ? size * 1.5 : 0;
    ink(g, size);
    g.globalAlpha *= k;
    g.translate(X(x), X(.5625 * y));
    if (q.dot) {
      g.strokeStyle = '#fff';
      g.lineWidth = size * .1;
      g.beginPath();
      g.moveTo(0, -size * .3);
      g.lineTo(0, -size * .3 - up * .55 * k);
      g.stroke();
      g.beginPath();
      g.arc(0, 0, size * .23 * (2 - k), 0, 2 * Math.PI);
      g.stroke();
    }
    g.fillText(q.text, 0, -up);
  },
};
