// Cloudflare hands out the files of the game by itself; this program is asked only for the front page, which sends the old workers.dev address on to SITE, and for what is not among the files: a line to the room of a patch of the city, where the bikes of Cooltra stand (live.js), the visitor counter (counter.js), and files of earlier versions, which still lie in the R2 bucket for people who are playing while a new version goes out.
export { Room } from './room.js'; export { Tally } from './counter.js'; import { count } from './counter.js'; import { live } from './live.js';
const TYPE = { js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', mp3: 'audio/mpeg' };
const SITE = 'https://tourbarcelona.live';
const missing = () => new Response('Not here', { status: 404, headers: { 'cache-control': 'no-store' } });
/** The most rooms one patch may have. */
const ROOMS = 12;
/** The first room of this patch with a free place. Only pages of this very host may ask, and one address only so often. */
async function room(req, env, [, cx, cz]) {
  if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket') return new Response('A line, please', { status: 426, headers: { upgrade: 'websocket' } });
  let from; try { from = new URL(req.headers.get('origin')).host; } catch {} if (from !== new URL(req.url).host) return new Response('Not from there', { status: 403 });
  if (Math.abs(cx) > 40 || Math.abs(cz) > 40) return missing(); if (env.DOOR && !(await env.DOOR.limit({ key: req.headers.get('cf-connecting-ip') || '' })).success) return new Response('Slowly', { status: 429 });
  for (let n = 0; n < ROOMS; n++) { const r = await env.ROOMS.get(env.ROOMS.idFromName(`${+cx}_${+cz}_${n}`)).fetch(req.clone()); if (r.status !== 423) return r; } return new Response('All full', { status: 503 });
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url); if (url.pathname === '/count') return count(req, env);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Only GET', { status: 405, headers: { allow: 'GET, HEAD' } });
    if (url.pathname === '/') return url.hostname.endsWith('.workers.dev') ? Response.redirect(SITE + '/' + url.search, 301) : env.FILES.fetch(req);
    const key = url.pathname.slice(1), patch = /^room\/(-?\d{1,2})_(-?\d{1,2})$/.exec(key); if (patch) return room(req, env, patch); if (key === 'live/cooltra.json') return env.DOOR && !(await env.DOOR.limit({ key: 'live ' + (req.headers.get('cf-connecting-ip') || '') })).success ? new Response('Slowly', { status: 429 }) : live(); if (!/^(data-\w+|assets)\/[\w./-]+$/.test(key)) return missing();
    const old = await env.GAME.get(key); if (!old) return missing();
    return new Response(old.body, { headers: { 'content-type': TYPE[key.split('.').pop()] || 'application/octet-stream', etag: old.httpEtag, 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=31536000, immutable' } });
  },
};
