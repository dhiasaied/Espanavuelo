// The game's own list of answers, drawn on the film's sheet of words: the types, colours, sizes and tags of src/play/interview/ui.js, a little larger so that a phone can show it. Kinds for `words` of a shot:
//   answers { list: [[text, tag], ...], pick }   the four lines slide in; at second `pick` (counted from t) the first is chosen, the others fall away
//   ask     { who, text }                        the spoken line on the left, as in an interview
//   gauges  { list: [[name, from, to], ...], at }  the meters in the corner; at second `at` they go up
import { clamp } from '../data.js';
import { smooth } from './track.js';
import { SANS } from '../type.js';
const NARROW = "'Archivo Narrow', 'Arial Narrow', sans-serif", ROUND = "Cabin, 'Gill Sans', 'Gill Sans Nova', Optima, sans-serif", TONE = { honest: '#4a9fdc', bold: '#e8622c', funny: '#e0a51c', safe: '#8b8f96' }, TAG = { honest: '#6db9ee', bold: '#ff8a4e', funny: '#ffc93c', safe: '#c3c7cd' };
const W = .405, H = .0405, GAP = .0055, LEFT = .555, FOOT = .5625 * .888;
const out = u => 1 - (1 - clamp(u, 0, 1)) ** 3, shade = (g, X) => { g.shadowColor = 'rgba(0, 0, 0, .8)'; g.shadowBlur = X(.006); g.shadowOffsetY = X(.0008); };
export const ANSWERS = {
  jobs(g, q, t, _, X) {
    const { boxes, header, selected, zoom } = q.layout(t), H = X(9 / 16);
    const gold = '#ffbf45', ink = '#101216', labels = 1 - smooth(zoom / .38);
    boxes.forEach(([l, r, top, bottom], i) => {
      const x = X(l), y = H * top, w = X(r - l), h = H * (bottom - top), focus = i === boxes.length - 1;
      if (w <= 0 || h <= 0) return;
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      if (!focus) { g.fillStyle = `rgba(6, 9, 15, ${.55 * selected})`; g.fillRect(x, y, w, h); }
      g.save(); g.globalAlpha *= 1 - zoom;
      g.lineWidth = X(.004); g.strokeStyle = ink; g.strokeRect(x, y, w, h);
      if (focus && selected) { g.strokeStyle = gold; g.lineWidth = X(.009) * selected; g.strokeRect(x, y, w, h); }
      g.restore();
      const k = smooth((Math.min(w / X(.5), h / H * 2) - .55) / .32);
      g.globalAlpha *= k * (focus ? 1 - smooth((zoom - .35) / .55) : labels * (1 - .5 * selected));
      const foot = y + h, shade = g.createLinearGradient(0, foot - X(.104), 0, foot);
      shade.addColorStop(0, 'rgba(5, 8, 15, 0)'); shade.addColorStop(.63, 'rgba(5, 8, 15, .81)'); shade.addColorStop(1, 'rgba(5, 8, 15, .96)');
      g.fillStyle = shade; g.fillRect(x, foot - X(.104), w, X(.104));
      const [, company, role] = q.jobs[i], start = x + X(.022);
      g.textAlign = 'left'; g.font = `700 ${X(.019)}px ${NARROW}`; g.fillStyle = gold;
      g.fillText(company, start, foot - X(.045));
      g.font = `600 ${X(.026)}px ${ROUND}`; g.fillStyle = '#fff'; g.fillText(role, start, foot - X(.016));
      g.restore();
    });
    g.globalAlpha *= labels; g.fillStyle = ink; g.fillRect(0, 0, X(1), H * header);
    g.font = `600 ${X(.030)}px ${ROUND}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    const { text: start, accent: end } = q;
    const x = (X(1) - g.measureText(start + end).width) / 2, y = H * header / 2;
    g.fillStyle = '#fff'; g.fillText(start, x, y); g.fillStyle = gold; g.fillText(end, x + g.measureText(start).width, y);
  },
  answers(g, q, t, _, X) {
    const n = q.list.length, u = t - q.pick, down = clamp(1 - Math.abs(u - .05) / .07, 0, 1), lit = smooth((u + .30) / .10), leave = clamp((q.len - t) / .22, 0, 1);
    q.list.forEach(([text, tag], i) => {
      const come = out((t - i * .055) / .26), first = i === 0, on = first ? lit : 0, fall = first ? 0 : clamp((u - .05 - (i - 1) * .04) / .30, 0, 1); if (come <= 0 || fall >= 1) return;
      const x = X(LEFT + .10 * (1 - come) - .008 * on), y = X(FOOT - (n - i) * (H + GAP) + .16 * fall ** 2 + .0016 * down * on), w = X(W), h = X(H), mid = y + h * .5;
      g.save(); g.globalAlpha *= come * (1 - fall) * (first ? leave : 1); if (first && down) { g.translate(x + w / 2, mid); g.scale(1 - .012 * down, 1 - .012 * down); g.translate(-x - w / 2, -mid); }
      g.beginPath(); g.roundRect(x, y, w, h, X(.0118)); g.fillStyle = `rgba(16, 18, 22, ${.85 * (1 - on)})`; g.fill(); g.fillStyle = `rgba(247, 245, 238, ${on})`; g.fill();
      const k = X(.0225), kx = x + X(.0115), ky = mid - k / 2 + X(.0014) * down * on; g.fillStyle = on > .5 ? TONE[tag] : 'rgba(255, 255, 255, .13)'; g.fillRect(kx, ky, k, k); g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `700 ${X(.0132)}px ${SANS}`; g.fillStyle = '#fff'; g.fillText(String(i + 1), kx + k / 2, ky + k * .54);
      g.textAlign = 'left'; g.font = `500 ${X(.0172)}px ${SANS}`; g.fillStyle = on > .5 ? '#14161a' : '#fff'; g.fillText(text, x + X(.0435), mid + X(.0006)); g.textAlign = 'right'; g.font = `500 ${X(.0128)}px ${SANS}`; g.fillStyle = on > .5 ? TONE[tag] : TAG[tag]; g.fillText(tag, x + w - X(.0125), mid + X(.0006));
      const ring = first ? clamp(u / .28, 0, 1) : 0; if (ring > 0 && ring < 1) { g.globalAlpha *= 1 - ring; g.strokeStyle = TONE[tag]; g.lineWidth = X(.0022); g.beginPath(); g.roundRect(x - X(.009) * ring, y - X(.009) * ring, w + X(.018) * ring, h + X(.018) * ring, X(.0118 + .009 * ring)); g.stroke(); }
      g.restore(); });
  },
  ask(g, q, t, _, X) { g.globalAlpha *= clamp(t / .1, 0, 1); shade(g, X); g.textAlign = 'left'; g.font = `700 ${X(.0140)}px ${SANS}`; g.fillStyle = q.who === 'You' ? '#a9d3ff' : '#ffb21e'; const y = X(.5625 * .872), x = X(.045); g.fillText(q.who, x, y - X(.026) * (q.text.length - .15)); g.font = `500 ${X(.0205)}px ${SANS}`; g.fillStyle = '#fff'; q.text.forEach((s, i) => { for (let k = 0; k < 2; k++) g.fillText(s, x, y - X(.026) * (q.text.length - 1 - i) + X(.002)); }); },
  gauges(g, q, t, _, X) {
    const come = smooth(t / .2), leave = clamp((q.len - t) / .25, 0, 1); g.globalAlpha *= come * leave; g.textBaseline = 'middle';
    q.list.forEach(([name, a, b], i) => { const u = clamp((t - q.at - i * .10) / .55, 0, 1), v = a + (b - a) * out(u), on = t > q.at + i * .10, x = X(.785), y = X(.066 + i * .0235), w = X(.115); g.save(); shade(g, X); g.textAlign = 'left'; g.font = `600 ${X(.0148)}px ${SANS}`; g.fillStyle = '#fff'; g.fillText(name, x, y); g.textAlign = 'right'; g.fillText(String(Math.round(v)), x + X(.193), y); g.restore();
      g.fillStyle = 'rgba(16, 18, 22, .55)'; g.fillRect(x + X(.0475), y - X(.0042), w, X(.0084)); g.fillStyle = 'rgba(255, 255, 255, .28)'; g.fillRect(x + X(.0475), y - X(.0032), w, X(.0064)); g.fillStyle = on ? '#57c08e' : '#f7f5ee'; g.fillRect(x + X(.0475), y - X(.0032), w * v / 100, X(.0064));
      if (on) { g.globalAlpha *= clamp(u * 6, 0, 1); shade(g, X); g.textAlign = 'left'; g.font = `700 ${X(.0140)}px ${SANS}`; g.fillStyle = '#7fe0b0'; g.fillText(`+${b - a}`, x - X(.030), y - X(.004) * (1 - u)); } });
  },
};
