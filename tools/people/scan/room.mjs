/** Photographs people in the interviews' own rooms and light. Keeps one browser open for many rounds and ends by itself after 25 quiet minutes:
 *   node tools/people/scan/room.mjs &   then   curl -s localhost:7392 -d '{"out":"/tmp/a.jpg","script":"factorial","cols":4,"views":[{"who":"ondina"},{"id":"bf1","az":35},{"id":"m04","react":["funny"],"t":[1,2]},{"node":"hello2"}]}'
 * "real": true shows the private cast; "firm": "quadpack-group" instead of script: an interview put together by make.js. Views: see room.html. {"stop":1} ends it. */
import http from 'node:http';
import path from 'node:path';
import sharp from 'sharp';
import { pathToFileURL } from 'node:url';
import { serve, ROOT } from '../../serve.mjs';
import { open } from '../../chrome.mjs';
import { veil } from '../../open.mjs';

const server = await serve(), log = []; let page = null, idle, queue = Promise.resolve();
const end = async () => { await page?.close(); process.exit(0); }, rest = () => { clearTimeout(idle); idle = setTimeout(end, 25 * 6e4); };

async function load({ script = 'factorial', firm, real = false, w = 640, h = 720 }) {
  if (!page) { page = await open('about:blank', { w, h }); page.p.setDefaultTimeout(120000); page.p.on('console', m => { if (/error|warn/i.test(m.type())) log.push(m.text().slice(0, 700)); }); }
  await page.p.setViewportSize({ width: w, height: h }); await page.p.goto(`http://127.0.0.1:${server.port}/tools/people/scan/room.html`); await page.p.waitForFunction(() => document.title === 'ready');
  if (firm) return page.p.evaluate(async id => { const M = await import('/src/play/interview/make.js'), f = await M.firmOf(id); await ROOM.open(await M.script(id, f.jobs[0], 0, {})); }, firm);
  const q = structuredClone((await import(pathToFileURL(path.join(ROOT, 'src/play/interview/scripts', script + '.js')) + '?' + Date.now())).default); await page.p.evaluate(s => ROOM.open(s), real ? q : await veil(q));
}
async function pictures(o) {
  await load(o); const { w = 640, h = 720, views = [], out } = o, all = [];
  for (const v of views) all.push(...await page.p.evaluate(v => v.node ? ROOM.node(v) : ROOM.near(v), v));
  const cols = o.cols || all.length || 1; if (all.length) await sharp({ create: { width: cols * w, height: Math.ceil(all.length / cols) * h, channels: 3, background: '#222' } }).composite(all.map((u, i) => ({ input: Buffer.from(u.split(',')[1], 'base64'), left: i % cols * w, top: Math.floor(i / cols) * h }))).jpeg({ quality: 92 }).toFile(out);
  return out;
}
const faults = () => [...new Set([...log.splice(0), ...page?.errors.splice(0) || []])].filter(e => !/404/.test(e)).slice(0, 5).join('\n');
http.createServer((q, r) => { let text = ''; q.on('data', d => { text += d; }); q.on('end', () => { queue = queue.then(async () => { rest(); const o = JSON.parse(text); if (o.stop) { r.end('bye\n'); return end(); } try { r.end(`${await pictures(o)} ${faults()}\n`); } catch (e) { r.end(`FAILED ${String(e.stack || e).slice(0, 900)}\n${faults()}\n`); } }); }); }).listen(7392, '127.0.0.1', () => { rest(); console.log('ready'); });
