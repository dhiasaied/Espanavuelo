// Pictures of the light in the temple. node tools/inside/light.mjs <round> [views] [hours] [day]
import fs from 'node:fs'; import path from 'node:path'; import { open } from '../chrome.mjs'; import { serve, ROOT } from '../serve.mjs';
const [round = '0', views = 'nave', hours = '9,13,17,21', day = '2026-12-26'] = process.argv.slice(2), out = path.join(ROOT, 'work/sagrada-in/new'), summer = /-0[4-9]-/.test(day) ? '+02:00' : '+01:00';
export const VIEWS = {
  nave: [[47, 1.7, 1.5], [-10, 13, -1], 66], altar: [[2, 1.7, 1], [-25, 9, 0], 60], cool: [[34, 1.7, 10], [27, 11.5, -21], 66], warm: [[33.5, 1.7, -10], [32, 11.5, 21], 70], up: [[22, 1.7, 3], [12, 40, -4], 74], zenith: [[-.5, 1.7, 0], [0, 60, 0], 88],
  glass: [[26, 1.7, 15.5], [26, 8, 22], 74], floor: [[33, 1.6, 2], [28, 0, 13], 60], nativity: [[4, 1.7, 9], [-1, 17, -30], 74], passion: [[-3, 1.7, -8], [1, 19, 30], 74], glory: [[13, 1.7, 1], [52, 17, 0], 74], cross: [[14, 1.7, 12], [-9, 22, -10], 72],
  flood: [[35, 1.7, 11.5], [48, 13.5, 20], 66], aisle: [[17, 1.7, 11.6], [52, 9.5, 17], 62], coolaisle: [[17, 1.7, -11.6], [52, 9.5, -17], 62], pano: [[14, 1.7, 0], [52, 15, 0], 92],
  ambulatory: [[-24, 1.7, -11.6], [-40, 8, -3], 78], loft: [[33, 1.7, 4], [36, 17, 20], 60], high: [[8, 34, 0], [40, 34, 0], 80], behind: [[-35, 1.7, 6], [-6, 16, -9], 80], door: [[1.9, 1.7, -27], [-3, 9, 20], 74], known: [[42, 14.5, 0], [-12, 9, 0], 62],
};
const s = await serve(), { p, errors, close } = await open(`http://127.0.0.1:${s.port}/tools/inside/light.html`, { w: 1280, h: 720 });
try {
  await p.waitForFunction('window.ready', null, { timeout: 60000 }).catch(e => { console.log(errors.join('\n')); throw e; });
  for (const v of views.split(',')) for (const h of hours.split(',')) { const [hh, mm = '00'] = h.split(':'), ms = Date.parse(`${day}T${hh.padStart(2, '0')}:${mm}:00${summer}`), [from, at, fov] = VIEWS[v]; const r = await p.evaluate(([from, at, fov, ms]) => { T.look(from, at, fov); const d = [at[0] - from[0], at[2] - from[2]], l = Math.hypot(...d); return T.shot(ms, { man: [from[0] + d[0] / l * 5 - d[1] / l * 1.6, 0, from[2] + d[1] / l * 5 + d[0] / l * 1.6] }); }, [from, at, fov, ms]); await p.screenshot({ path: path.join(out, `light-${round}-${v}-${hh}.png`) }); console.log(v, h, JSON.stringify(r)); }
  if (process.env.SPEED) console.log('ms a frame', JSON.stringify(await p.evaluate(ms => T.speed(ms), Date.parse(`${day}T13:00:00${summer}`))), 'made in', await p.evaluate('T.made'), 'in steps of', JSON.stringify(await p.evaluate('T.slow')));
} finally { if (errors.length) console.log([...new Set(errors)].slice(0, 6).join('\n')); await close(); s.close(); }
