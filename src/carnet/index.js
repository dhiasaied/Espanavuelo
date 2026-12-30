// The Barcelona Passport: a stamp for every monument one goes to and photographs. docs/PASSPORT.md. Loaded when the city stands, or when its page is opened, so nothing waits for it.
import { on } from '../play/bus.js';
import { Book, ROUTES, near, wayOf } from './book.js';
import { keep } from './photos.js';
import { Pages } from './page.js';

const SHOWN = 7000, AGAIN = 160;
let ride = null; // what one last got off
const off = by => { ride = { by, at: Date.now() }; }, forget = () => { ride = null; };
on('alight', ({ car }) => off(car?.train ? 'metro' : 'bus')); on('busride', ({ on: up }) => up ? forget() : off('bus')); on('driving', e => e.on && forget()); on('pigeon', e => e.on && forget());

export class Carnet {
  /** L: window.LDN of src/main.js, with below() and photo mode. */
  constructor(L) { this.L = L; this.book = new Book(safe()); this.list = []; this.by = new Map(); this.pages = new Pages(this); this.told = null; this.until = 0; }
  async load() {
    const get = async f => { const r = await fetch(f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); }, [list, spots] = await Promise.all([get('./data/carnet.json'), this.L.ui.ghosts.load()]), marks = new Map(this.L.world.marks.map(m => [m.id, m]));
    this.spots = spots || {}; this.list = list.map(m => ({ ...m, r: marks.get(m.id)?.r || 0 })); this.by = new Map(this.list.map(m => [m.id, m])); return this;
  }
  /** Begins to look out for monuments. */
  start() {
    const e = this.sign = document.createElement('div'); e.className = 'carnet-near off'; e.setAttribute('role', 'status'); e.onclick = () => this.L.A.photo(true); this.L.ui.root.append(e); setInterval(() => this.look(), 500);
    for (const r of ROUTES) if (this.book.routes[r.id]) this.reward(r, true); return this; // a prize the page was closed on
  }
  /** Where one is: not below the ground, and as the pigeon where that is. */
  get at() { const { pigeon, bike } = this.L; if (this.L.below?.on) return null; return pigeon?.on ? pigeon.at : bike.pos; }
  get way() { const { pigeon, drive, foot, play } = this.L; if (!pigeon?.on && !drive?.on && !foot?.active && play) forget(); return wayOf({ pigeon: pigeon?.on, car: drive?.on, foot: foot?.active, ride }, Date.now()); }
  close(m, p = this.at) { return !!p && near(m, this.spots[m.id], p.x, p.z); }
  /** Says once, and for a moment only, that a monument without a stamp is here. */
  look() {
    const p = this.at, free = this.L.mode === 'ride' && !!p, now = Date.now(); if (this.L.mode === 'ride') this.way; // riding off by bike ends a journey by metro
    if (this.told && p && Math.hypot(this.told.x - p.x, this.told.z - p.z) > this.told.r + AGAIN) this.told = null;
    if (free && !this.told) { const m = this.book.next(this.list, p.x, p.z, m => !this.book.has(m.id) && this.close(m, p)); if (m) { this.told = m; this.until = now + SHOWN; this.sign.innerHTML = '<b></b><span></span>'; this.sign.firstChild.textContent = m.name; this.sign.lastChild.innerHTML = `${this.L.play.keys.cap('camera')} photograph it for your Passport`; } }
    this.sign.classList.toggle('off', !(free && this.told && now < this.until && !this.book.has(this.told.id)));
  }
  /** After a picture: r is what Game.snap gives. Every monument on it that one stands at gets its stamp. */
  snapped(r) {
    const { ui, play } = this.L, S = ui.saved, p = this.at, got = p ? r.all.map(s => this.by.get(s.id)).filter(m => m && this.close(m, p)) : []; if (!got.length) return [];
    const say = [], finished = [], by = this.way;
    for (const m of got) { const o = this.book.stamp(m.id, { at: Date.now(), hour: play.day.text, night: S.time === 'night', rain: !!+S.rain, by }); keep(m.id, o.visit, r.url); if (o.first) say.push(m.name); finished.push(...o.finished); }
    const n = this.list.filter(m => this.book.has(m.id)).length;
    if (say.length) ui.toast(`Stamp: ${say.join(', ')}`, `${n} of ${this.list.length} in the Barcelona Passport.`, this.book.kept ? '' : 'This browser does not keep it: it lasts until you close the page.', 5200);
    finished.forEach((route, i) => setTimeout(() => this.reward(route), 3600 + i * 5200)); return got.map(m => m.id);
  }
  /** The hat at the end of a route. */
  reward(route, quiet) { const { play } = this.L; if (play.saved.hats?.includes(route.hat)) return; if (quiet) { (play.saved.hats ||= []).push(route.hat); this.L.ui.save(); return; } play.gift(route.hat, `${route.name}: every stop has its stamp.`); this.L.ui.save(); }
  /** Makes a monument the goal of the map and of the road. show: opens the city map on it. */
  go(m, show) { const { ui, A } = this.L; ui.ghosts.guide(m); if (show && this.L.gps?.goal) A.map(); }
}
function safe() { try { localStorage.getItem(''); return localStorage; } catch { return { getItem: () => null, setItem() { throw new Error('no storage'); } }; } }
