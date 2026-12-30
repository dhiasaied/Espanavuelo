// Moves the focus through a panel with arrows, a stick or the cross of a gamepad: to the nearest thing one can press in that direction.
const WHAT = 'button:not([disabled]), a[href], input, select, summary';
/** From the box a, how good is b in the direction x, y? Smaller is better, null: it does not lie there. Boxes: { left, right, top, bottom }. */
export function step(a, b, x, y) {
  const cx = o => (o.left + o.right) / 2, cy = o => (o.top + o.bottom) / 2, gap = (p, q, r, s) => Math.max(0, r - q, p - s);
  const ahead = x ? (cx(b) - cx(a)) * x : (cy(b) - cy(a)) * y, clear = x ? (x > 0 ? b.left - a.right : a.left - b.right) : y > 0 ? b.top - a.bottom : a.top - b.bottom;
  if (ahead <= 1 || clear < -4) return null; const aside = x ? gap(a.top, a.bottom, b.top, b.bottom) : gap(a.left, a.right, b.left, b.right), slant = x ? Math.abs(cy(b) - cy(a)) : Math.abs(cx(b) - cx(a));
  if (x && aside > 0) return null; return Math.max(0, clear) + aside * 3 + slant * .3;
}
export function move(root, x, y) {
  const now = root.contains(document.activeElement) ? document.activeElement : null, L = [...root.querySelectorAll(WHAT)].filter(e => e !== now && e.getClientRects().length); if (!now) { L[0]?.focus(); return !!L[0]; }
  const a = now.getBoundingClientRect(); let best = null, least = Infinity; for (const e of L) { const k = step(a, e.getBoundingClientRect(), x, y); if (k !== null && k < least) { least = k; best = e; } }
  if (!best) return false; best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest' }); return true;
}
