import { me } from '../together/me.js';
import { carChooser, coverChooser } from './chooser.js';
import { dressCover, forgetPeople } from './person.js';
import { BRANDS, hire } from '../hire/brands.js';
import { schemeRow } from './scheme.js';

/** What is being prepared: each line names something that is really being built or fetched, spread evenly over the wait. */
const LINES = [[0, 'Ruling Cerdà’s grid, 113 metres to a block'], [.071, 'Cutting the corners off the Eixample'], [.143, 'Raising Montjuïc, Collserola and the Carmel'], [.214, 'Pouring the sea in at Barceloneta'], [.286, 'Lifting the last cross onto the Sagrada Família'], [.357, 'Smashing tiles for Gaudí’s benches'], [.429, 'Filling 540 Bicing stations'], [.5, 'Setting the metro clocks to the second'], [.571, 'Feeding the pigeons of Plaça de Catalunya'], [.643, 'Planting plane trees down the Rambla'], [.714, 'Hanging the washing in the Raval'], [.786, 'Rolling out the striped awnings'], [.857, 'Laying the panots, 20 centimetres each'], [.929, 'Sweeping the pavement'], [1, 'Som-hi! (Let’s go)']];
const lineAt = v => { let t = LINES[0][1]; for (const [a, s] of LINES) if (v >= a) t = s; return t; };
/** Sets the cover of the page in motion: picture and way go together while the game loads. */
(() => {
  const el = document.querySelector('.load.cv'); if (!el) return; const st = el.querySelector('[role=status]'), pc = el.querySelector('.pc'), bar = el.querySelector('.bar2 i'), meter = bar.parentNode, I = [...el.querySelectorAll('input')], A = [...el.querySelectorAll('.art')]; let P = A.map(a => a.appendChild(document.createElement('canvas'))), who = coverChooser(el.querySelector('.in'), el.querySelector('.menu'), el.querySelector('.foot')), VERBS = { walk: 'Walk', bike: 'Ride', car: 'Choose', pigeon: 'Fly' }, bikes = schemeRow(BRANDS);
  const car = carChooser(el.querySelector('.foot'));
  I.find(q => q.value === 'bike').parentNode.after(bikes);
  I.find(q => q.value === 'car').parentNode.after(car.row);
  let done = 0, want = 0, until = 0, run = 0, last = 0, was = -1, seen = false, held = '';
  const show = async () => {
    const way = I.find(q => q.checked)?.value;
    car.show(way === 'car');
    who.verb(VERBS[way]);
    bikes.classList.toggle('off', way !== 'bike');
    const i = A.findIndex(a => a.dataset.w === way);
    if (way !== 'car') {
      A[i].style.backgroundImage ||= `url(./cover/${way}.webp)`;
      const dressed = dressCover(P[i], way, { ...me }, hire.brand);
      if (!seen) await Promise.race([dressed, new Promise(f => setTimeout(f, 1500))]);
    }
    if (I.find(q => q.checked)?.value !== way) return;
    seen = true;
    for (const a of A) a.classList.toggle('on', a.dataset.w === way);
  };
  for (const q of I) q.addEventListener('change', show); show(); addEventListener('me', show); addEventListener('brand', show); addEventListener('load', () => setTimeout(() => { for (const a of A) if (a.dataset.w !== 'car') a.style.backgroundImage ||= `url(./cover/${a.dataset.w}.webp)`; }, 2500));
  const paint = () => { bar.style.width = done * 100 + '%'; const n = Math.round(done * 100); if (n !== was) { was = n; pc.textContent = held ? '' : n + ' %'; meter.setAttribute('aria-valuenow', n); const t = held || lineAt(done); if (st.textContent !== t) st.textContent = t; } };
  const tick = t => { const d = Math.min(.05, (t - last) / 1000 || .016); last = t; done = done < want ? Math.min(want, done + Math.max(d * .12, (want - done) * d * (want === 1 ? 9 : 2.2))) : Math.min(until, done + (until - done) * d * .16); paint(); run = done < want || done < until - .004 ? requestAnimationFrame(tick) : 0; };
  // the game's own count, and the share of the wait that has really passed by then (measured; the last hundredth is a third of it). Between two reports the floor goes on slowly, never as far as the next.
  const PACE = [[0, 0], [.6, .1], [.66, .16], [.737, .3], [.839, .41], [.873, .55], [.98, .7], [1, 1]];
  self.FLOOR = { preview: car.preview, get carModel() { return car.model; }, get carColour() { return car.colour; }, /** Resolves when nobody is choosing any more. After that the cover changes no more and lets go of its people. */ async chosen() { if (who.busy) { held = 'Ready when you are'; was = -1; self.FLOOR.progress(1); } await who.free(); el.inert = true; if (el.querySelector('.driving')) st.textContent = held = 'Preparing your car…'; removeEventListener('me', show); removeEventListener('brand', show); setTimeout(() => { car.release(); forgetPeople(); for (const c of P) c.width = c.height = 0; }, 6000); }, progress(v) { let i = PACE.findIndex(q => q[0] > v); if (i < 0) want = until = 1; else { const [a, b] = PACE[i - 1], [c, d] = PACE[i]; want = b + (d - b) * (v - a) / (c - a); until = d; } if (!run) { last = performance.now(); run = requestAnimationFrame(tick); } } }; paint(); self.FLOOR.progress(0);
})();
