// The Barcelona Passport without its pages: which monuments have a stamp, what each visit was like, how far the routes are. No page and no 3D in here, so tools/carnet/book.test.mjs can run it.
export const KEY = 'barcelona-by-bike-carnet';
/** How near one has to be, in metres: to the walls of a monument, or to the place of its ghost picture (public/data/ghosts.json), which may lie farther off. */
export const REACH = 60, SPOT = 30;
/** Another picture this soon, made in the same way and light, belongs to the same visit; and so long after getting off, one still came by metro or bus. */
export const VISIT = 10 * 60e3, RODE = 10 * 60e3;
export const WAYS = { foot: 'On foot', bike: 'By bike', car: 'By car', metro: 'By metro', bus: 'By bus', pigeon: 'As the pigeon' };
/** night: only stamps made at night count. hat: what one gets for it, src/play/hats.js. */
export const ROUTES = [
  { id: 'gaudi', name: 'Gaudí', text: 'His houses, his park and his basilica, from Pedralbes to the Raval.', hat: 'trencadis', stops: ['pavellons_guell', 'bellesguard', 'park_guell', 'casa_vicens', 'sagrada_familia', 'casa_mila', 'casa_batllo', 'casa_calvet', 'palau_guell'] },
  { id: 'sea', name: 'Seafront', text: 'From Columbus along the harbour and the beach to the golden fish.', hat: 'sea', stops: ['colom', 'rambla_de_mar', 'aquarium', 'gamba_mariscal', 'barcelona_head', 'palau_de_mar', 'hotel_w', 'torre_sant_sebastia', 'estel_ferit', 'peix_gehry'] },
  { id: 'night', name: 'Barcelona by night', text: 'Nine places after dark. Only stamps made at night count.', night: true, hat: 'night', stops: ['torres_venecianes', 'font_magica', 'palau_nacional', 'gran_teatre_liceu', 'catedral_barcelona', 'casa_batllo', 'arc_de_triomf', 'sagrada_familia', 'torre_glories'] },
];

/** How one came: { pigeon, car, foot: is it so?, ride: what one last got off, { by: 'metro' or 'bus', at } }. now, at: milliseconds. */
export function wayOf({ pigeon, car, foot, ride }, now) {
  if (pigeon) return 'pigeon'; if (car) return 'car'; if (!foot) return 'bike';
  return ride && now - ride.at < RODE ? ride.by : 'foot';
}
/** Is one there? m: { x, z, r }, spot: [x, z] of its ghost picture, or nothing. */
export const near = (m, spot, x, z) => Math.hypot(m.x - x, m.z - z) < (m.r || 0) + REACH || !!spot && Math.hypot(spot[0] - x, spot[1] - z) < SPOT;

const whole = v => v && Number.isFinite(v.at) && WAYS[v.by];
export class Book {
  /** store: localStorage, or anything with getItem and setItem. Where it refuses, the book lasts as long as the page. */
  constructor(store) { this.store = store; this.stamps = {}; this.routes = {}; this.read(); }
  read() {
    let s = null; try { s = JSON.parse(this.store.getItem(KEY)); } catch {} if (!s || typeof s !== 'object') return;
    this.stamps = {}; for (const [id, L] of Object.entries(s.stamps || {})) { const V = Array.isArray(L) ? L.filter(whole) : []; if (V.length) this.stamps[id] = V; }
    this.routes = {}; for (const r of ROUTES) if (Number.isFinite(s.routes?.[r.id])) this.routes[r.id] = s.routes[r.id];
  }
  write() { try { this.store.setItem(KEY, JSON.stringify({ stamps: this.stamps, routes: this.routes })); return true; } catch { return false; } }
  has(id) { return !!this.stamps[id]; }
  visits(id) { return this.stamps[id] || []; }
  /** Does it count for this route? */
  counts(route, id) { return this.visits(id).some(v => !route.night || v.night); }
  done(route) { return route.stops.filter(id => this.counts(route, id)).length; }
  /** One picture of a monument one stands at. visit: { at, hour: '14:05' in the game, night, rain, by }. Gives { first: is this its first stamp?, visit: the visit it belongs to, finished: routes that are complete with it }. */
  stamp(id, visit) {
    this.read(); // another tab may have written meanwhile
    const L = this.stamps[id] ||= [], first = !L.length, last = L.at(-1);
    if (last && visit.at - last.at < VISIT && last.by === visit.by && !!last.night === !!visit.night && !!last.rain === !!visit.rain) { last.hour = visit.hour; visit = last; } else L.push(visit);
    const finished = ROUTES.filter(r => !this.routes[r.id] && this.done(r) === r.stops.length); for (const r of finished) this.routes[r.id] = visit.at;
    this.kept = this.write(); return { first, visit, finished };
  }
  /** The monuments by quarter, in the order of the list: [{ quarter, all: [monument], done }]. */
  quarters(list) { const Q = new Map(); for (const m of list) { if (!Q.has(m.quarter)) Q.set(m.quarter, { quarter: m.quarter, all: [], done: 0 }); const q = Q.get(m.quarter); q.all.push(m); if (this.has(m.id)) q.done++; } return [...Q.values()]; }
  /** The nearest of these that has no stamp yet, or null. */
  next(list, x, z, open = m => !this.has(m.id)) { let best = null, least = Infinity; for (const m of list) { if (!open(m)) continue; const d = Math.hypot(m.x - x, m.z - z); if (d < least) { least = d; best = m; } } return best; }
}
