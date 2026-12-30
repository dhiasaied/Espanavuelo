/**
 * Runs in the page before the game does. Gives it a clock that stands still until `TIME.step(ms)` moves it on: time, date, timers, frames, chance and the motion of the page all follow it.
 * Waits shorter than 5 ms stay real, because the town is built behind them and the film should wait for the town. day: the moment that Date starts from, which also places the sun.
 */
export function clockwork(day) {
  const real = { now: performance.now.bind(performance), frame: requestAnimationFrame.bind(window), later: setTimeout.bind(window), never: clearTimeout.bind(window), chance: Math.random, Date };
  const start = Date.parse(day), T = window.TIME = { on: false, t: 0, from: 0, asked: 0, id: 1e6, frames: [], timers: new Map(), moving: new Map(), later: real.later };
  const today = () => start + (T.on ? T.t - T.from : 0);
  let seed = 1;

  window.Date = class extends real.Date {
    constructor(...a) { if (a.length) super(...a); else super(today()); }
    static now() { return today(); }
  };
  performance.now = () => T.on ? T.t + ++T.asked * .001 : real.now();
  window.requestAnimationFrame = f => {
    const id = ++T.id;
    if (T.on) T.frames.push([id, f]); else real.frame(t => T.on ? T.frames.push([id, f]) : f(t));
    return id;
  };
  window.cancelAnimationFrame = id => { T.frames = T.frames.filter(q => q[0] !== id); };
  window.setTimeout = (f, ms = 0, ...a) => {
    if (!T.on || ms < 5 || typeof f !== 'function') return real.later(f, ms, ...a);
    const id = ++T.id;
    T.timers.set(id, [T.t + ms, () => f(...a)]);
    return id;
  };
  window.clearTimeout = id => { if (!T.timers.delete(id)) real.never(id); };
  Math.random = () => {
    if (!T.on) return real.chance();
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /** Stops the clock and starts chance from this number. */
  T.stop = n => {
    seed = n;
    T.t = T.from = real.now();
    T.asked = 0;
    T.on = true;
    return new Promise(r => real.frame(() => real.frame(() => r())));
  };
  /** Lets the clock run again by itself. */
  T.run = () => {
    T.on = false;
    for (const [, f] of T.frames.splice(0)) real.frame(f);
    for (const [, f] of T.timers.values()) real.later(f, 0);
    for (const a of T.moving.keys()) a.play();
    T.timers.clear();
    T.moving.clear();
  };
  T.step = ms => {
    T.t += ms;
    T.asked = 0;
    for (const [id, [at, f]] of [...T.timers].sort((a, b) => a[1][0] - b[1][0])) if (at <= T.t) { T.timers.delete(id); f(); }
    for (const [, f] of T.frames.splice(0)) f(T.t);
    for (const a of document.getAnimations()) {
      if (!T.moving.has(a)) { a.pause(); T.moving.set(a, Number(a.currentTime) || 0); }
      const at = T.moving.get(a) + ms;
      if (at < a.effect.getComputedTiming().endTime) { a.currentTime = at; T.moving.set(a, at); } else { a.finish(); T.moving.delete(a); }
    }
  };
}
