// The visitor counter of this site: daily totals and nothing else. No cookies, no addresses, nothing about a person is stored or logged. docs/COUNTER.md
//   POST /count   {"e":"visit"|"ride","d":"computer"|"phone","s":seconds from opening the page to riding}      from the game's own page only (tools/count.mjs)
//   GET  /count   the figures (counter-page.js), behind the password in the secret STATS_PASSWORD, any user name
import { DurableObject } from 'cloudflare:workers';
import { page } from './counter-page.js';

/** Loading times are kept as a count for each of these steps (seconds, the lower end). */
export const STEPS = [0, 10, 15, 20, 30, 60, 120];
const LONGEST = 200, BURST = 300, PER_SECOND = 50;

/** What a message adds to the totals of its day, or null if it is not one of ours. */
export function read(text) {
  let m; try { m = JSON.parse(text); } catch { return null; }
  if (!m || !['visit', 'ride'].includes(m.e) || !['computer', 'phone'].includes(m.d)) return null;
  const what = [m.e]; if (m.e === 'ride' && Number.isFinite(m.s) && m.s > 0 && m.s < 3600) what.push('load:' + STEPS.findLast(s => m.s >= s));
  return { what, device: m.d };
}
/** The day in Barcelona, as 2026-12-28. */
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date());

/** The one place where the totals are kept. */
export class Tally extends DurableObject {
  constructor(state, env) { super(state, env); this.sql = state.storage.sql; this.sql.exec('create table if not exists tally (day text not null, what text not null, device text not null, n integer not null, primary key (day, what, device)) without rowid'); this.spare = BURST; this.at = Date.now(); }
  /** Adds one to each of these totals. False when too many come at once for them to be people: those are left out. */
  add({ what, device }) {
    const now = Date.now(); this.spare = Math.min(BURST, this.spare + (now - this.at) / 1000 * PER_SECOND); this.at = now; if (this.spare < 1) return false; this.spare--;
    for (const w of what) this.sql.exec('insert into tally (day, what, device, n) values (?, ?, ?, 1) on conflict (day, what, device) do update set n = n + 1', today(), w, device);
    return true;
  }
  rows() { return this.sql.exec('select day, what, device, n from tally order by day').toArray(); }
}

const say = (status, text = null, headers = {}) => new Response(text, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
const digest = text => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
/** Is this the right password? Compared by fingerprint, in the same time whether it is nearly right or not. */
async function may(header, password) {
  const [kind, value] = (header || '').split(' '); if (kind !== 'Basic' || !value) return false;
  let said; try { said = new TextDecoder().decode(Uint8Array.from(atob(value), c => c.charCodeAt(0))); } catch { return false; }
  return crypto.subtle.timingSafeEqual(await digest(said.slice(said.indexOf(':') + 1)), await digest(password));
}
const own = req => { try { return new URL(req.headers.get('origin')).host === new URL(req.url).host; } catch { return false; } };

/** Answers everything that is asked of /count. */
export async function count(req, env) {
  if (env.DOOR && !(await env.DOOR.limit({ key: 'count ' + (req.headers.get('cf-connecting-ip') || '') })).success) return say(429, 'Slowly');
  const tally = env.TALLY.get(env.TALLY.idFromName('all'));
  if (req.method === 'POST') {
    if (!own(req)) return say(403, 'Not from there'); if (+req.headers.get('content-length') > LONGEST) return say(413, 'Too long');
    const text = await req.text(), m = text.length <= LONGEST && read(text); if (!m) return say(400, 'Not a visit'); return await tally.add(m) ? say(204) : say(429, 'Slowly');
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return say(405, 'Only GET and POST', { allow: 'GET, HEAD, POST' });
  if (!env.STATS_PASSWORD) return say(503, 'Set STATS_PASSWORD to see the figures.');
  if (!await may(req.headers.get('authorization'), env.STATS_PASSWORD)) return say(401, 'Password needed.', { 'www-authenticate': 'Basic realm="Espanavuelo visitors", charset="UTF-8"' });
  return say(200, page(await tally.rows(), today(), STEPS), { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" });
}
