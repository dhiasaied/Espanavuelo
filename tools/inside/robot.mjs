// Robot runs of the inside of the Sagrada Família: node tools/inside/robot.mjs <run> ... ; pictures in work/sagrada-in/new (or OUT). Runs are the files tools/inside/runs/<run>.mjs, each `export default async t => result`.
import fs from 'node:fs'; import path from 'node:path'; import { open } from '../chrome.mjs'; import { serve, ROOT } from '../serve.mjs';
const out = path.resolve(process.env.OUT || path.join(ROOT, 'work/sagrada-in/new')); fs.mkdirSync(out, { recursive: true });
const s = await serve(process.env.BUILT ? path.resolve(process.env.BUILT) : ROOT), g = await open('about:blank', { w: 1280, h: 720 }), p = g.p, t0 = Date.now(); p.setDefaultTimeout(200000);
const say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a), run = (f, a) => p.evaluate(f, a);
await p.goto(`http://127.0.0.1:${s.port}/index.html`); const stop = async e => { console.error('not ready:', e.message.split('\n')[0], g.errors.slice(0, 8), await run(() => ({ game: !!window.LDN, below: !!window.LDN?.below, load: document.querySelector('.load')?.innerText?.slice(0, 200) })).catch(() => '')); await g.close(); process.exit(1); };
await p.waitForFunction(() => window.LDN || document.querySelector('.err')?.textContent, null, { timeout: 400000 }).catch(stop); await p.waitForFunction(() => window.LDN?.below?.temple, null, { timeout: 200000 }).catch(stop); say('ready');
const t = {
  p, run, say, out, errors: g.errors, sleep: ms => new Promise(r => setTimeout(r, ms)),
  /** Steps the held world by so many seconds with these keys down. */
  step: (sec, keys = {}) => run(([sec, keys]) => { const L = LDN; for (const k in L.K) L.K[k] = false; Object.assign(L.K, keys); L.step(sec, 1 / 60); for (const k in L.K) L.K[k] = false; }, [sec, keys]),
  /** Lets n true frames go by, then takes the picture. */
  pic: async (n, frames = 3) => { await run(async f => { LDN.hold(false); for (let i = 0; i < f; i++) await new Promise(r => requestAnimationFrame(r)); LDN.hold(true); }, frames); await p.screenshot({ path: path.join(out, n + '.png') }); await run(() => LDN.hold(false)); say('picture', n); },
  /** On foot at a place of the temple's own frame, in the street, looking that way (own yaw: 0 towards -z). */
  street: (x, z, yaw = 0) => run(async ([x, z, yaw]) => { const L = LDN; L.fly = null; const P = await import('/src/inside/plan.js'), [X, Z] = P.toWorld(x, z); await L.walk.set(X, Z, yaw + P.FRAME.yaw); L.fly = null; await L.there(); L.foot.blend = null; L.walk.at = -1; }, [x, z, yaw]),
};
for (const n of process.argv.slice(2)) { try { const f = (await import(`./runs/${n}.mjs`)).default; say(n, JSON.stringify(await f(t))); } catch (e) { console.error(n, 'failed:', e.message.slice(0, 900)); } }
if (g.errors.length) console.log('errors:', g.errors.slice(0, 12)); await g.close(); s.close(); process.exit(0);
