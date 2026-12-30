import fs from 'node:fs';
import path from 'node:path';
import { open } from '../chrome.mjs';
import { serve, ROOT } from '../serve.mjs';
import { VIEWS } from './views.mjs';
const [want = 'all', hour = 'noon', dir = 'work/norrsken/new'] = process.argv.slice(2),
  out = path.resolve(ROOT, dir);
fs.mkdirSync(out, { recursive: true });
const s = await serve(ROOT),
  g = await open(`http://127.0.0.1:${s.port}/tools/norrsken/look.html`, { w: 1280, h: 720 }),
  names = want === 'all' ? Object.keys(VIEWS) : want.split(',');
await g.p
  .waitForFunction(() => window.ready, null, { timeout: 90000 })
  .catch(() => {
    console.error('the page does not get ready:', g.errors.slice(0, 6));
    process.exitCode = 1;
  });
if (!process.exitCode)
  for (const n of names) {
    const v = VIEWS[n];
    if (!v) {
      console.error(`no view called ${n}`);
      continue;
    }
    const r = await g.p.evaluate(
      async v => {
        let r;
        for (let i = 0; i < 3; i++) {
          r = view(v);
          await new Promise(q => requestAnimationFrame(q));
        }
        return r;
      },
      { ...v, hour: v.hour || hour }
    );
    await g.p.screenshot({ path: path.join(out, `${n}-${v.hour || hour}.png`) });
    console.log(n, JSON.stringify(r));
  }
if (g.errors.length) console.log('errors:', g.errors.slice(0, 5));
await g.close();
s.close();
process.exit();
