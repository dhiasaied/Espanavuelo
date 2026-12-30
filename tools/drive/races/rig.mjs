import http from 'node:http';
import { open } from '../../chrome.mjs';
import { serve } from '../../serve.mjs';
import { clockwork } from './clock.js';

export const PAGE = [1440, 810], SIZES = { tiny: [640, 360], draft: [1280, 720], full: [3840, 2160] };
const DAY = '2026-12-28T01:20:00Z', HIDDEN = '.top, .moment, .swap, .roadsign, .hint, .toast, .parked';

/** The game from its source, in a browser of its own, with the player at the wheel, `stage` (stage.js) and `shots` (shots.js) in the page, and a way for the page to send bytes here: sink(f) gives an address, f gets what is posted to it. */
export async function start([W, H]) {
  const site = await serve(), sinks = new Map(), post = http.createServer((q, r) => { const parts = []; q.on('data', d => parts.push(d)); q.on('end', async () => { await sinks.get(q.url)?.(Buffer.concat(parts)); r.writeHead(200, { 'access-control-allow-origin': '*' }); r.end(); }); });
  await new Promise(ok => post.listen(0, '127.0.0.1', ok));
  const g = await open('about:blank', { w: PAGE[0], h: PAGE[1], dpr: W / PAGE[0], args: ['--js-flags=--expose-gc'] }), { p } = g; p.setDefaultTimeout(240000);
  await p.addInitScript(clockwork, DAY); await p.goto(`http://127.0.0.1:${site.port}/index.html`); await p.waitForFunction(() => window.LDN); await p.waitForTimeout(1500); await p.keyboard.press('Enter');
  await p.evaluate(async () => { const L = LDN; L.ride(); L.fly = null; L.play.saved.taught = L.play.saved.strolled = true; L.play.lesson.end?.(true); L.go(41.3893, 2.1640, 135); L.fly = null; await L.there(); await L.warm; L.A.quality('ultra'); L.drive.told = true; L.drive.races.dare.rest = 1e9; await L.drive.enter(); await L.gps.tiles.ready; });
  await p.waitForFunction(() => LDN.drive.on && LDN.drive.looks.own && LDN.drive.motor.desk); await p.waitForTimeout(3000);
  await p.evaluate(async () => { const [{ Stage }, { SHOTS }] = await Promise.all([import('/tools/drive/races/stage.js'), import('/tools/drive/races/shots.js')]); window.stage = await new Stage(LDN).hire(); window.shots = SHOTS; });
  await p.addStyleTag({ content: `html:has(body.film), body.film { background: transparent !important } body.film #view { visibility: hidden !important } body.film :is(${HIDDEN}), body.film #ui:has(.raceend:not(.off)) .gps-box { display: none !important }` });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  const got = await p.evaluate(() => [LDN.renderer.domElement.width, LDN.renderer.domElement.height]); if (got.join() !== [W, H].join()) throw new Error(`The picture is ${got.join(' x ')} and not ${W} x ${H}: this graphics card cannot draw it`);
  return { p, cdp, errors: () => [...new Set(g.errors)].filter(e => !/404|room\//.test(e)), sink(f) { const at = '/' + sinks.size; sinks.set(at, f); return `http://127.0.0.1:${post.address().port}${at}`; }, async close() { await Promise.race([g.close(), new Promise(r => setTimeout(r, 4000))]); site.close(); post.close(); } };
}
