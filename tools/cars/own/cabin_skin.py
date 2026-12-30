"""The skin of our car as a formula, so that every lining and seal sits where the body has its glass.
Numbers and method are those of SEDAN in tools/cars/cars.mjs and tools/cars/shape.mjs. x right (all of it for x >= 0), y up, z backwards, metres."""
import numpy as np

W = .925
SIL = [(-2.15, .19), (-2.27, .24), (-2.32, .34), (-2.345, .46), (-2.345, .56), (-2.32, .655), (-2.22, .74), (-2.0, .81), (-1.65, .88), (-1.32, .935), (-1.14, .968), (-1.02, 1.005), (-.6, 1.205), (-.25, 1.35), (.05, 1.42), (.4, 1.442), (.75, 1.425), (1.15, 1.355), (1.55, 1.228), (1.9, 1.095), (2.12, 1.035), (2.24, 1.01, 1), (2.27, .92), (2.29, .8), (2.31, .68), (2.345, .58), (2.34, .45), (2.3, .33), (2.2, .24), (1.9, .19), (0, .175)]
SWEEP = [(-2.3, .58, 3), (-1.7, .4, 2.6), (-1.1, .26, 2.1), (-.3, .16, 2), (.3, 0, 2), (1.2, -.1, 2), (1.9, -.18, 2.2), (2.3, -.34, 3)]
DLO = [(-.76, .955), (0, 1.345), (.42, 1.36), (.95, 1.32), (1.4, 1.185), (1.6, 1.09), (1.46, .995), (.42, .972)]


def ss(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def curve(P):
    """Smooth curve through points that never overshoots; constant outside."""
    X, Y = np.array([p[0] for p in P], float), np.array([p[1] for p in P], float)
    h, d = np.diff(X), np.diff(Y) / np.diff(X)
    m = np.zeros(len(X)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(X) - 1):
        m[i] = 0 if d[i - 1] * d[i] <= 0 else 2 / (1 / d[i - 1] + 1 / d[i])

    def f(x):
        x = np.clip(np.asarray(x, float), X[0], X[-1]); i = np.clip(np.searchsorted(X, x, 'right') - 1, 0, len(h) - 1)
        t = (x - X[i]) / h[i]; a = t * t * (3 - 2 * t)
        return Y[i] * (1 - a) + Y[i + 1] * a + h[i] * t * (1 - t) * (m[i] * (1 - t) - m[i + 1] * t)
    return f


def trace(P, step=.012):
    """Dense closed line through control points (centripetal); a third number makes a sharp corner."""
    n, out, xy = len(P), [], [np.array(p[:2], float) for p in P]
    gap = lambda p, q: max(1e-3, np.hypot(*(p - q))) ** .5
    for i in range(n):
        a, b, c, d = (xy[(i + k) % n] for k in (-1, 0, 1, 2)); t1 = gap(a, b); t2 = t1 + gap(b, c); t3 = t2 + gap(c, d)
        tan = lambda p, q, r, u, v, w: (q - p) / (v - u) - (r - p) / (w - u) + (r - q) / (w - v)
        T1 = c - b if len(P[i]) > 2 else tan(a, b, c, 0, t1, t2) * (t2 - t1)
        T2 = c - b if len(P[(i + 1) % n]) > 2 else tan(b, c, d, t1, t2, t3) * (t2 - t1)
        k = max(1, int(np.ceil(np.hypot(*(b - c)) / step))); t = np.arange(k)[:, None] / k
        out.append((2 * t ** 3 - 3 * t ** 2 + 1) * b + (t ** 3 - 2 * t ** 2 + t) * T1 + (3 * t ** 2 - 2 * t ** 3) * c + (t ** 3 - t ** 2) * T2)
    return np.concatenate(out)


def outline(P):
    """Signed distance to a closed outline, negative inside."""
    B = np.asarray(P, float); A = np.roll(B, 1, 0); E = B - A; L = np.maximum((E ** 2).sum(1), 1e-9)

    def f(x, y):
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); out = np.empty(x.size)
        for s in range(0, x.size, 4096):
            q = np.stack([x.ravel()[s:s + 4096], y.ravel()[s:s + 4096]], 1)[:, None] - A; t = np.clip((q * E).sum(2) / L, 0, 1)
            d = ((q - E * t[..., None]) ** 2).sum(2).min(1); Y = q[..., 1]; left = E[:, 0] * Y > E[:, 1] * q[..., 0]
            flips = ((Y >= 0) & (Y < E[:, 1]) & left) | ((Y < 0) & (Y >= E[:, 1]) & ~left)
            out[s:s + 4096] = np.sqrt(d) * np.where(flips.sum(1) % 2, -1, 1)
        return out.reshape(x.shape)
    return f


_line = trace(SIL); _raw = outline(_line); _h = .0125
_x0, _y0 = _line.min(0) - (.5, .3); _x1, _y1 = _line.max(0) + (.5, .3)
_nx, _ny = int(np.ceil((_x1 - _x0) / _h)) + 1, int(np.ceil((_y1 - _y0) / _h)) + 1
_T = _raw(*np.meshgrid(_x0 + np.arange(_nx) * _h, _y0 + np.arange(_ny) * _h))


def _prof(x, y):
    u, v = np.clip((x - _x0) / _h, 1, _nx - 2.001), np.clip((y - _y0) / _h, 1, _ny - 2.001); i, j = u.astype(int), v.astype(int); a, b = u - i, v - j
    c = lambda p, q, r, s, t: q + .5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)))
    return c(*(c(*(_T[j + k, i + m] for m in (-1, 0, 1, 2)), a) for k in (-1, 0, 1, 2)), b)


sweep, _power = curve([s[:2] for s in SWEEP]), curve([(s[0], s[2]) for s in SWEEP])
_crown = curve([(-2.3, .04), (-1.6, .1), (-1, .07), (-.2, .055), (1.1, .06), (1.8, .05), (2.3, .03)])
_edge = curve([(-2.3, .15), (-1.4, .1), (-.6, .07), (0, .1), (1.2, .1), (1.9, .08), (2.3, .14)])
belt = curve([(-1.4, .91), (0, .93), (1, .955), (2.2, .99)])
_plan = curve([(-2.3, .09), (-1.8, .03), (-1.1, .005), (0, 0), (1, .005), (1.8, .03), (2.3, .09)])
_side = curve([(-.4, .12), (0, .06), (.1, .026), (.3, .008), (.55, 0), (.8, .004), (1, .03)])


def _soft(x, k): return np.where(x > k, x, np.where(x < -k, 0, (x + k) ** 2 / (4 * k)))


def wide(y, z):
    """Half width of the car at a height."""
    y, z = np.asarray(y, float), np.asarray(z, float); b = belt(z); h = np.maximum(0, y - b)
    o = _side(np.clip((y - .2) / (b - .2), -.4, 1)) + _plan(z) + _soft(y - b, .012) * .44 + h * h * .3
    for za in (-1.43, 1.445):
        e = np.hypot(z - za, y - .345) - .38
        o = o - .01 * np.exp(-((e - .01) ** 2) / .0025) * ss(.045, .325, y) - .026 * np.exp(-(((z - za) / .5) ** 2) - ((y - .785) / .13) ** 2)
    return W - o - .016 * ss(.28, .38, y) * ss(.64, .54, y) * ss(-1, -.65, z) * ss(1.05, .7, z)


def F(p):
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; t = np.minimum(1.25, x / W)
    a = _prof(z - sweep(z) * t ** _power(z), y + _crown(z) * t ** 2.2); b = (x - wide(y, z)) * .93
    r = .05 + (_edge(z) - .05) * ss(.32, .5, (y - _line[:, 1].min()) / np.ptp(_line[:, 1]))
    return np.minimum(-r, np.maximum(a, b)) + (np.maximum(a + r, 0) ** 2.4 + np.maximum(b + r, 0) ** 2.4) ** (1 / 2.4)


def grad(p, h=.003):
    E = np.eye(3) * h; g = np.stack([F(p + e) - F(p - e) for e in E], -1); l = np.linalg.norm(g, axis=-1, keepdims=True)
    return g / np.maximum(l, 1e-9), l[..., 0] / (2 * h)


def inset(p, d=0):
    """Slides points onto the skin and then d metres into the car."""
    p = np.array(p, float)
    for _ in range(12):
        gap = F(p)
        if np.max(np.abs(gap)) < 1e-10: break
        n, s = grad(p); p = p - n * np.clip(gap / np.maximum(s, .3), -.03, .03)[..., None]
    return p - grad(p)[0] * np.broadcast_to(d, p.shape[:-1])[..., None]


def top(x, z):
    """Height of the skin above a place."""
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); lo, hi = np.full(x.shape, .75), np.full(x.shape, 1.6)
    for _ in range(34):
        m = (lo + hi) / 2; inside = F(np.stack([x, m, z], -1)) < 0; lo, hi = np.where(inside, m, lo), np.where(inside, hi, m)
    return lo


def bent(x, zf):
    """The z of a line that runs across the car at zf in the middle and bends with the glass towards the sides."""
    z = np.array(np.broadcast_to(zf, np.shape(x)), float)
    u = np.minimum(1.25, np.abs(x) / W)
    for _ in range(30):
        prev = z; z = zf + sweep(z) * u ** _power(z)
        if np.max(np.abs(z - prev)) < 1e-10: break
    return z


def across(zf, inn, n=40):
    """A line on the skin across the car, from the middle to where the pillar begins (inn metres inside the side wall)."""
    lo, hi = np.zeros_like(zf), np.full_like(zf, .9, dtype=float)
    for _ in range(30):
        m = (lo + hi) / 2; z = bent(m, zf); ok = m < wide(top(m, z), z) - inn; lo, hi = np.where(ok, m, lo), np.where(ok, hi, m)
    x = np.linspace(0, lo, n); z = bent(x, zf); return np.stack([x, top(x, z), z], -1)


def pillar(z0, z1, inn, n=40):
    """The line on the skin beside a windscreen, from its lower to its upper corner."""
    return across(np.linspace(z0, z1, n), inn, 2)[-1]


def flank(Q):
    """Points of a side view (z, y) on the side of the car."""
    Q = np.asarray(Q, float); return inset(np.stack([wide(Q[:, 1], Q[:, 0]), Q[:, 1], Q[:, 0]], 1))
