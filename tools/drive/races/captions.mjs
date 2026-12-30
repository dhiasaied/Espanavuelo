import fs from 'node:fs';
import path from 'node:path';
import { open } from '../../chrome.mjs';
import LINES from './lines.json' with { type: 'json' };

const SAFE = { '&': '&amp;', '<': '&lt;' }, FAST = '"Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", sans-serif';
const PAGE = `<!doctype html><meta charset="utf-8"><style>
html, body { margin: 0; background: transparent; width: 1920px; height: 1080px; font-family: ${FAST}; text-align: center; color: #fff }
.said { position: absolute; left: 0; right: 0; bottom: 84px; text-shadow: 0 0 5px #000, 0 2px 14px #000c, 0 0 30px #0009 }
.said i { display: block; font: italic 800 27px/1 ${FAST}; letter-spacing: .06em; text-transform: uppercase; color: #ffc046; margin-bottom: 9px }
.said b { font: 600 53px/1.15 ${FAST} }
.title { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-50%) skewX(-4deg); font: italic 900 158px/1 ${FAST}; letter-spacing: -.01em; text-transform: uppercase; color: #fff6dc; text-shadow: 0 6px 0 #4a2a02, 0 0 60px #000b, 0 0 22px #0008 }
</style><body></body>`;

/** Draws every caption ({ line: an id of lines.json }) and title ({ title: text }) as a picture with an empty ground. Gives them back with `file`. */
export async function captions(dir, [W, H], list) {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); const safe = s => s.replace(/[&<]/g, c => SAFE[c]), g = await open('about:blank', { w: 1920, h: 1080, dpr: W / 1920 }), out = [];
  try {
    await g.p.setContent(PAGE);
    for (const [i, q] of list.entries()) {
      const file = path.join(dir, `${String(i).padStart(2, '0')}.png`), l = LINES[q.line]; await g.p.evaluate(html => { document.body.innerHTML = html; return document.fonts.ready; }, l ? `<div class="said"><i>${safe(l.who)}</i><b>${safe(l.text)}</b></div>` : `<div class="title">${safe(q.title)}</div>`);
      await g.p.screenshot({ path: file, omitBackground: true }); out.push({ ...q, file });
    }
  } finally { await g.close(); }
  return out;
}
