// Where Cooltra's shared bikes stand in Barcelona, for src/hire/live.js. The company publishes it as GBFS 3.0 under CC BY 4.0, but lets no page of another site read it: this passes it on, thinned to what the game needs, and asks the company at most once a minute.
const FEED = 'https://maas.zeus.cooltra.com/gbfs/barcelona/3.0/en/vehicle_status.json', KEEP = 60, PATIENCE = 8000, MOST = 1200;
const BOX = [41.31, 2.05, 41.47, 2.24];
let last = null;
/** [[id, latitude, longitude, 1 if it can be hired], ...] out of the company's answer. Its scooters, which come in the same list, stay out. */
export const thin = feed => (feed?.data?.vehicles || []).filter(v => v.pricing_plan_id === 'basic_bike' && v.lat > BOX[0] && v.lat < BOX[2] && v.lon > BOX[1] && v.lon < BOX[3]).slice(0, MOST).map(v => [String(v.vehicle_id).slice(0, 24), +v.lat.toFixed(5), +v.lon.toFixed(5), v.is_disabled || v.is_reserved ? 0 : 1]);
/** The answer to /live/cooltra.json. Without the company it says so with 502, and the game draws by itself. */
export async function live(ask = fetch, now = Date.now()) {
  if (!last || now - last.t > KEEP * 1000) {
    try { const r = await ask(FEED, { signal: AbortSignal.timeout(PATIENCE), headers: { accept: 'application/json' }, cf: { cacheTtl: KEEP, cacheEverything: true } }); if (!r.ok) throw new Error(`Cooltra answers ${r.status}`); const feed = await r.json(); last = { t: now, body: JSON.stringify({ at: feed.last_updated, source: 'Cooltra, GBFS 3.0, CC BY 4.0', bikes: thin(feed) }) }; }
    catch (e) { if (!last || now - last.t > KEEP * 10000) return new Response(JSON.stringify({ error: String(e.message ?? e) }), { status: 502, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } }); }
  }
  return new Response(last.body, { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${KEEP}`, 'x-content-type-options': 'nosniff' } });
}
