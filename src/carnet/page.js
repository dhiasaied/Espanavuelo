// The pages of the Passport in the menu: the monuments by quarter, the routes, and one page for each monument with all its visits.
import { metres } from '../play/gps.js';
import { SKIES } from '../moment.js';
import { ROUTES, WAYS } from './book.js';
import { find } from './photos.js';
import { HATS } from '../play/hats.js';

const CSS = `.carnet-near { position: absolute; left: 290px; bottom: 20px; width: max-content; max-width: 320px; padding: 9px 14px; background: #14161ac9; font-size: 14px; pointer-events: auto; cursor: pointer; transition: opacity .3s, visibility .3s }
.carnet-near b, .carnet-near span { display: block } .carnet-near b { font-size: 16px; line-height: 1.25; margin-bottom: 5px } @media (max-width: 1000px) { .carnet-near { left: 12px; bottom: 230px; max-width: min(260px, calc(100vw - 24px)) } }
.carnet-near kbd { font: 700 12px/1 var(--font-sans); background: var(--paper); color: var(--ink); border-radius: 4px; padding: 4px 6px }
.carnet-bar { height: 8px; margin: 0 0 18px; background: #e2ded2 } .carnet-bar i { display: block; height: 100%; background: var(--red) }
.carnet-routes { list-style: none; margin: 0 0 20px; padding: 0; display: grid; gap: 8px; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)) } .carnet-routes button { width: 100%; height: 100%; padding: 12px 14px; text-align: left; background: #ebe7db; display: flex; flex-direction: column; gap: 3px } .carnet-routes button:hover, .carnet-grid button:hover { background: #ded9ca } .carnet-routes b { font-size: 17px } .carnet-routes span { font-size: 15px; line-height: 1.3 } .carnet-routes i { font-style: normal; font-size: 14px; color: #55524a; margin-top: auto; padding-top: 5px } .carnet-routes .done i { color: #0f6a3c; font-weight: 600 }
.card .carnet-quarter { display: flex; justify-content: space-between; align-items: baseline } .carnet-quarter span { font-size: 14px; font-weight: 500; color: #55524a }
.carnet-grid { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)) } .carnet-grid button { width: 100%; height: 100%; text-align: left; background: #ebe7db; display: flex; flex-direction: column } .carnet-grid b { padding: 7px 9px 9px; font-size: 15px; line-height: 1.2 } .carnet-grid .no b { font-weight: 500; color: #55524a }
.carnet-pic { position: relative; display: block; width: 100%; aspect-ratio: 4 / 3; overflow: hidden; background: #cfcabb } .carnet-pic img { display: block; width: 100%; height: 100%; object-fit: cover } .carnet-pic svg { position: absolute; right: 6px; bottom: 6px; width: 58px; transform: rotate(-12deg) }
.carnet-one { display: grid; gap: 8px 22px; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); margin: 4px 0 20px; align-items: center } .carnet-one .carnet-pic { max-width: 420px } .carnet-go { display: flex; flex-wrap: wrap; gap: 8px } .card .carnet-go button { height: 46px; padding: 0 18px; background: #e2ded2; font-weight: 600 } .card .carnet-go button:hover { background: #d5cfbf } .card .carnet-go .main { background: var(--red); color: #fff } .card .carnet-go .main:hover { background: #a80c24 }
.carnet-visits { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)) } .carnet-visits b { display: block; margin-top: 6px } .carnet-visits span { display: block; font-size: 15px }
.card section :is(button, a):focus-visible, .card :is(header, nav) button:focus-visible { outline: 3px solid var(--blue); outline-offset: 2px }`;
const el = (tag, cls, text, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; parent?.append(e); return e; };
const day = (at, o = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(at).toLocaleDateString('en-GB', o);
/** The mark over a picture: a ring with the day on it. */
const ring = at => `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28" fill="#f7f5eee6" stroke="#c8102e" stroke-width="2.500"/><circle cx="30" cy="30" r="23" fill="none" stroke="#c8102e"/><g fill="#c8102e" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" text-anchor="middle"><text x="30" y="22" font-size="5.6" font-weight="700">BARCELONA</text><text x="30" y="35" font-size="11" font-weight="700">${day(at, { day: '2-digit', month: '2-digit' })}</text><text x="30" y="45" font-size="8">${day(at, { year: 'numeric' })}</text></g></svg>`;
const hatName = id => HATS.find(h => h[0] === id)[1];

export class Pages {
  constructor(carnet) { this.c = carnet; el('style', '', CSS, document.head); this.show = 'all'; this.leave(); }
  /** Fills the section of the menu. */
  render(q) { this.q = q; this.page ? this.page() : this.home(); }
  clear() { this.q.textContent = ''; const card = this.q.closest('.card'); if (card) card.scrollTop = 0; }
  /** Opens a page; back comes to what was open before, with the focus on the same button. */
  open(page, from) { this.trail.push({ page: this.page, key: from?.dataset.key, top: this.q.closest('.card')?.scrollTop || 0 }); this.page = page; page(); }
  back() { const o = this.trail.pop(); this.page = o?.page || null; this.page ? this.page() : this.home(); const card = this.q.closest('.card'); if (card && o) card.scrollTop = o.top; if (o) this.q.querySelector(`[data-key="${o.key}"]`)?.focus({ preventScroll: true }); }
  /** The next time the Passport begins with its first page. */
  leave() { this.page = null; this.trail = []; }
  backTo(text) { const b = el('button', 'back', text, this.q); b.onclick = () => this.back(); b.focus({ preventScroll: true }); }

  home() {
    const { book, list } = this.c, Q = book.quarters(list), n = list.filter(m => book.has(m.id)).length; this.clear(); const q = this.q; el('h3', '', 'Barcelona Passport', q).style.marginTop = 0;
    const p = el('p', '', `${n} of ${list.length} monuments have their stamp. Go up to one, by any means you like, and photograph it: `, q), cap = this.c.L.play?.keys.cap('camera'); if (cap) p.insertAdjacentHTML('beforeend', cap); else p.append('P'); p.append('.');
    const bar = el('div', 'carnet-bar', '', q); bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', 'Stamps'); bar.setAttribute('aria-valuemin', 0); bar.setAttribute('aria-valuemax', list.length); bar.setAttribute('aria-valuenow', n); el('i', '', '', bar).style.width = n / list.length * 100 + '%';
    const u = el('ul', 'carnet-routes', '', q); for (const r of ROUTES) { const d = book.done(r), N = r.stops.length, b = el('button', '', '', el('li', book.routes[r.id] ? 'done' : '', '', u)); b.dataset.key = 'route ' + r.id; el('b', '', r.name, b); el('span', '', r.text, b); el('i', '', book.routes[r.id] ? `Complete. You won the ${hatName(r.hat).toLowerCase()}` : `${d} of ${N} stops. Prize: ${hatName(r.hat).toLowerCase()}`, b); b.onclick = () => this.open(() => this.route(r), b); }
    const row = el('div', 'row', '', q); el('span', '', 'Show', row); for (const [k, t] of [['all', 'All'], ['no', 'Not visited'], ['got', 'Stamped']]) { const b = el('button', '', t, row); b.dataset.key = 'show ' + k; b.setAttribute('aria-pressed', this.show === k); b.onclick = () => { this.show = k; this.home(); this.q.querySelector(`[data-key="show ${k}"]`).focus(); }; }
    let any = false; for (const { quarter, all, done } of Q) { const M = all.filter(m => this.show === 'all' || book.has(m.id) === (this.show === 'got')); if (!M.length) continue; any = true; const h = el('h3', 'carnet-quarter', quarter, q); el('span', '', `${done} of ${all.length}`, h); this.grid(M, id => book.has(id)); }
    if (!any) el('p', '', this.show === 'got' ? 'No stamp yet.' : 'Every monument has its stamp.', q);
    const from = el('p', 'small', 'What the Passport says about a monument comes only from the heritage catalogue of the Ajuntament de Barcelona (Open Data BCN, CC BY 4.0) and from Wikidata (CC0). Stamps and photographs stay in this browser.', q); from.style.marginTop = '22px';
  }
  grid(M, got, night) { const u = el('ul', 'carnet-grid', '', this.q); for (const m of M) { const has = got(m.id), b = el('button', '', '', el('li', has ? '' : 'no', '', u)), V = this.c.book.visits(m.id); b.dataset.key = m.id; this.picture(b, m, has && (V.findLast(v => !night || v.night))); el('b', '', m.name, b); b.setAttribute('aria-label', `${m.name}, ${has ? 'stamped' : night && V.length ? 'not visited at night' : 'not visited'}`); b.onclick = () => this.open(() => this.monument(m), b); } }
  /** The photograph of a visit with its stamp, or the ghost picture to aim for. */
  picture(parent, m, visit, alt = '') { const box = el('span', 'carnet-pic', '', parent); if (!visit) { this.c.L.ui.ghosts.hang(box, m.id, alt); return box; } find(m.id, visit).then(url => { if (!url) return; const i = new Image(); i.alt = alt; i.src = url; box.prepend(i); }); box.insertAdjacentHTML('beforeend', ring(visit.at)); return box; }

  route(r) {
    const { book, by } = this.c, stops = r.stops.map(id => by.get(id)).filter(Boolean), left = stops.filter(m => !book.counts(r, m.id)), p = this.c.at || this.c.L.bike.pos; this.clear(); this.backTo('Back to the Passport'); const q = this.q; el('h3', '', r.name, q); el('p', '', r.text, q);
    el('p', '', book.routes[r.id] ? `Complete since ${day(book.routes[r.id])}. The ${hatName(r.hat).toLowerCase()} is yours: put it on under Tricks.` : `${stops.length - left.length} of ${stops.length} stops. The prize is the ${hatName(r.hat).toLowerCase()}.`, q);
    if (left.length) { const m = left.reduce((a, b) => Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a), go = el('div', 'carnet-go', '', q); go.style.marginBottom = '18px'; el('button', 'main', `Nearest stop: ${m.name}`, go).onclick = () => this.c.go(m, true); }
    this.grid(stops, id => book.counts(r, id), r.night);
  }
  monument(m) {
    const { book, L } = this.c, V = book.visits(m.id); this.clear(); this.backTo('Back'); const q = this.q, one = el('div', 'carnet-one', '', q); this.picture(one, m, V.at(-1), V.length ? `Your picture of ${m.name}` : `${m.name}, seen from the place to stand`);
    const side = el('div', '', '', one); el('h3', '', m.name, side).style.marginTop = 0; el('p', 'small', m.quarter, side); el('p', '', m.text, side); const from = el('p', 'small', 'Source: ', side), link = (text, href) => { const a = el('a', '', text, from); a.href = href; a.target = '_blank'; a.rel = 'noopener'; };
    if (m.city) { link('Ajuntament de Barcelona, Open Data BCN', 'https://opendata-ajuntament.barcelona.cat/'); from.append(`, heritage catalogue, “${m.city}” (CC BY 4.0); `); } link('Wikidata', `https://www.wikidata.org/wiki/${m.item}`); from.append(' (CC0)');
    if (this.c.spots[m.id]) { const G = L.gps, go = el('div', 'carnet-go', '', side), far = L.ui.ghosts.distance(m.id); el('p', '', `${metres(far)} from here.`, side); side.append(go); if (G) { el('button', 'main', 'Show on the map', go).onclick = () => this.c.go(m, true); el('button', '', G.car ? 'Drive there' : G.foot ? 'Walk there' : 'Ride there', go).onclick = () => this.c.go(m); } el('button', '', 'Take me there now', go).onclick = () => L.ui.ghosts.jump(m); }
    el('h3', '', V.length ? `Your visits: ${V.length}` : 'Not visited yet', q); if (!V.length) return; const u = el('ul', 'carnet-visits', '', q);
    for (const v of V.toReversed()) { const li = el('li', '', '', u); this.picture(li, m, v, `${m.name}, ${day(v.at)}`); el('b', '', day(v.at), li); el('span', '', `${v.hour} in the game${v.night ? ', at night' : ''}`, li); el('span', '', `${SKIES[v.rain ? 1 : 0][1]} weather`, li); el('span', '', WAYS[v.by], li); }
  }
}
