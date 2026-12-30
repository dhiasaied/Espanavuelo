"""Surfaces given as formulas (negative inside), turned into meshes that are fine only where they bend, and cut into panels with rounded edges.
Every normal comes from the formula, not from the triangles, so highlights stay clean whatever the mesh looks like. Points are arrays (n, 3); metres."""
import numpy as np


def solve_fair(P, reach, step, closed=False):
    """Moves the points of a line as little as needed so that its bend changes evenly. reach: metres over which it is evened out (number or one per point)."""
    n = len(P); D = np.zeros((n if closed else n - 3, n)); i = np.arange(len(D))
    for k, c in enumerate((-1, 3, -3, 1)): D[i, (i + k) % n] = c
    w = (np.broadcast_to(np.asarray(reach, float), (n,))[(i + 1) % n] / step) ** 6
    A = D.T @ (D * w[:, None]); A[np.arange(n), np.arange(n)] += 1
    return np.linalg.solve(A, P)


def coefficients(f):
    n = len(f); A = np.zeros((n, n)); i = np.arange(n); A[i, i] = 4 / 6; A[i[1:], i[:-1]] = A[i[:-1], i[1:]] = 1 / 6; A[0, 0] = A[-1, -1] = 5 / 6
    return np.linalg.solve(A, f)


def weights(t):
    s = 1 - t; return s * s * s / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (3 * s * s * s - 6 * s * s + 4) / 6, t * t * t / 6


class Curve:
    """A number that changes smoothly along x: through points (x, y), then evened out over `reach` metres."""
    def __init__(self, pts, reach=.12, n=420):
        p = np.array(pts, float); x, y = p[:, 0], p[:, 1]; self.x0, self.x1 = x[0], x[-1]; h = np.diff(x); d = np.diff(y) / h; m = np.zeros(len(x)); m[0], m[-1] = d[0], d[-1]
        for i in range(1, len(x) - 1): m[i] = 0 if d[i - 1] * d[i] <= 0 else 2 / (1 / d[i - 1] + 1 / d[i])
        q = np.linspace(x[0], x[-1], n); i = np.clip(np.searchsorted(x, q, 'right') - 1, 0, len(x) - 2); t = (q - x[i]) / h[i]; a = t * t * (3 - 2 * t)
        f = y[i] * (1 - a) + y[i + 1] * a + h[i] * t * (1 - t) * (m[i] * (1 - t) - m[i + 1] * t); self.h = q[1] - q[0]
        self.c = coefficients(solve_fair(f, reach, self.h)); self.n = n

    def __call__(self, x):
        u = np.clip((x - self.x0) / self.h, 0, self.n - 1.0001); i = u.astype(int); w = weights(u - i); c = self.c
        return sum(w[k] * c[np.clip(i + k - 1, 0, self.n - 1)] for k in range(4))


class Table:
    """A function of two numbers read back from a grid, smooth to the second derivative. Outside the grid the border value holds."""
    def __init__(self, f, lo, hi, h):
        self.lo, self.h = np.array(lo, float), h; self.n = np.ceil((np.array(hi) - lo) / h).astype(int) + 1; X, Y = np.meshgrid(*(self.lo[k] + h * np.arange(self.n[k]) for k in (0, 1)), indexing='ij')
        self.c = coefficients(coefficients(f(X.ravel(), Y.ravel()).reshape(self.n)).T).T.copy()

    def __call__(self, x, y):
        u, v = (np.clip((q - self.lo[k]) / self.h, 0, self.n[k] - 1.0001) for k, q in ((0, x), (1, y))); i, j = u.astype(int), v.astype(int); a, b = weights(u - i), weights(v - j); c, m = self.c.ravel(), self.n[1]
        I = [np.clip(i + k - 1, 0, self.n[0] - 1) * m for k in range(4)]; J = [np.clip(j + k - 1, 0, m - 1) for k in range(4)]
        return sum(a[p] * sum(b[q] * c[I[p] + J[q]] for q in range(4)) for p in range(4))


def outline(L):
    """Signed distance to a closed line of points, negative inside."""
    A, B = L, np.roll(L, -1, 0); keep = np.hypot(*(B - A).T) > 1e-9; A, B = A[keep], B[keep]; E = B - A; ee = (E * E).sum(1)
    def f(x, y):
        out = np.empty(len(x))
        batch = max(512, 1200000 // len(A))
        for s in range(0, len(x), batch):
            X, Y = x[s:s + batch, None], y[s:s + batch, None]; wx, wy = X - A[:, 0], Y - A[:, 1]; t = np.clip((wx * E[:, 0] + wy * E[:, 1]) / ee, 0, 1); d = np.sqrt(((wx - E[:, 0] * t) ** 2 + (wy - E[:, 1] * t) ** 2).min(1))
            up = A[:, 1] <= Y; cross = (up != (B[:, 1] <= Y)) & ((E[:, 0] * wy > E[:, 1] * wx) == up); out[s:s + batch] = np.where(cross.sum(1) % 2, -d, d)
        return out
    return f


def rounded(pts, r=.02, step=.004):
    """Closed line with a round corner at each point (x, y[, radius]). A corner takes at most half of the shorter side beside it."""
    n = len(pts); out = []; P = np.array([p[:2] for p in pts], float)
    for i in range(n):
        p, a, b = P[i], P[i - 1], P[(i + 1) % n]; R = pts[i][2] if len(pts[i]) > 2 else r; la, lb = np.hypot(*(a - p)), np.hypot(*(b - p)); u, v = (a - p) / la, (b - p) / lb; c = np.clip(u @ v, -1, 1); half = np.arccos(c) / 2
        if half > 1.565 or R < 1e-6: out.append(p); continue
        t = min(R / np.tan(half), la * .499, lb * .499); R = t * np.tan(half); m = (u + v) / np.hypot(*(u + v)); o = p + m * R / np.sin(half); s, e = p + u * t - o, p + v * t - o; w = np.arctan2(s[0] * e[1] - s[1] * e[0], s @ e); k = max(2, int(abs(w) * R / step), int(abs(w) / .12))
        for q in np.linspace(0, w, k + 1): out.append(o + [s[0] * np.cos(q) - s[1] * np.sin(q), s[0] * np.sin(q) + s[1] * np.cos(q)])
    return np.array(out)


def shape(pts, r=.02, h=.004, margin=.05, even=0):
    """A flat shape as a smooth distance, for cutting: f(x, y). even: evens the outline out over so many metres."""
    L = rounded(pts, r)
    if even: L = resample(L, .004); L = solve_fair(L, even, .004, True)
    return Table(outline(L), L.min(0) - margin, L.max(0) + margin, h)


def resample(L, step, closed=True):
    Q = np.vstack([L, L[:1]]) if closed else L; s = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; n = int(np.ceil(s[-1] / step)); t = np.linspace(0, s[-1], n + 1)[:-1 if closed else None]
    return np.c_[np.interp(t, s, Q[:, 0]), np.interp(t, s, Q[:, 1])]


def spline_loop(pts, step):
    """Closed line, smooth to the second derivative, through all points."""
    P = np.array(pts, float); n = len(P); h = np.hypot(*(np.roll(P, -1, 0) - P).T) ** .5; A = np.zeros((n, n)); i = np.arange(n); hp = np.roll(h, 1); A[i, i] = 2 * (h + hp); A[i, (i + 1) % n] = h; A[i, i - 1] = hp
    d = (np.roll(P, -1, 0) - P) / h[:, None]; M = np.linalg.solve(A, 6 * (d - np.roll(d, 1, 0))); out = []
    for k in range(n):
        a, b, ma, mb, H = P[k], P[(k + 1) % n], M[k], M[(k + 1) % n], h[k]; c = max(2, int(np.hypot(*(b - a)) / .002)); t = np.linspace(0, H, c + 1)[:-1, None]
        out.append(ma * (H - t) ** 3 / (6 * H) + mb * t ** 3 / (6 * H) + (a / H - ma * H / 6) * (H - t) + (b / H - mb * H / 6) * t)
    return resample(np.vstack(out), step)


def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * t * (t * (6 * t - 15) + 10)
def soft(x, k): return np.where(x > k, x, np.where(x < -k, 0, (x + k) ** 2 / (4 * k)))
def both(*a, r=.008):
    """Inside all of them, corners rounded with r."""
    s = 0; m = a[0]
    for q in a: m = np.maximum(m, q); s = s + np.maximum(q + r, 0) ** 2
    return np.minimum(-r, m) + np.sqrt(s)
def either(*a, r=.008): return -both(*(-q for q in a), r=r)


EYE = np.eye(3)
def gradient(F, P, h=.0006):
    n = len(P); Q = np.concatenate([P + h * EYE[k] * s for k in range(3) for s in (1, -1)]); f = F(Q).reshape(6, n); return np.stack([(f[2 * k] - f[2 * k + 1]) / (2 * h) for k in range(3)], 1)
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-12)


class Skin:
    """The zero surface of F with a mesh V, T. flat: keep points with x = 0 there (half a car, mirrored later)."""
    def __init__(self, F, flat=True): self.F, self.flat = F, flat
    def on(self, P, n=4):
        P = P.copy(); mid = (P[:, 0] < 1e-7) & self.flat
        for _ in range(n):
            g = gradient(self.F, P); g[mid, 0] = 0; f = self.F(P); d = np.clip(f / np.maximum((g * g).sum(1), .05), -.03, .03); P -= g * d[:, None]
        return P
    def normal(self, P):
        g = gradient(self.F, P)
        if self.flat: g[P[:, 0] < 1e-7, 0] = 0
        return unit(g)

    def net(self, lo, hi, h, rounds=14):
        """First mesh: one point in each cell the surface runs through, then slid about until evenly spread."""
        lo = np.array(lo, float); ax = [np.arange(lo[k], hi[k] + h, h) for k in range(3)]
        if self.flat: ax[0] = np.arange(-1.5 * h, hi[0] + h, h)
        n = [len(a) for a in ax]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); f = np.concatenate([self.F(G[i:i + 200000]) for i in range(0, len(G), 200000)]).reshape(n); s = f < 0
        c = sum(s[a:n[0] - 1 + a, b:n[1] - 1 + b, d:n[2] - 1 + d].astype(int) for a in (0, 1) for b in (0, 1) for d in (0, 1)); live = (c > 0) & (c < 8); idx = np.full(live.shape, -1); idx[live] = np.arange(live.sum()); I = np.argwhere(live)
        V = np.stack([ax[k][I[:, k]] + h / 2 for k in range(3)], 1); T = []
        for k in range(3):
            u, v = (k + 1) % 3, (k + 2) % 3; a = s.take(range(n[k] - 1), k); b = s.take(range(1, n[k]), k); E = np.argwhere(a != b); E = E[(E[:, u] > 0) & (E[:, v] > 0) & (E[:, u] < n[u] - 1) & (E[:, v] < n[v] - 1)]; inn = a[tuple(E.T)]; q = []
            for du, dv in ((1, 1), (0, 1), (0, 0), (1, 0)): e = E.copy(); e[:, u] -= du; e[:, v] -= dv; q.append(idx[tuple(e.T)])
            q = np.stack(q, 1); q[~inn] = q[~inn][:, ::-1]; T += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
        T = np.vstack(T); V[np.abs(V[:, 0]) < h * .01, 0] = 0
        if self.flat: T = T[(V[T, 0] > -h * .01).all(1)]; T = T[(V[T, 0] > 0).any(1)]
        V, T = compact(V, T); V = self.on(V, 8)
        for _ in range(rounds):
            e = np.unique(np.sort(T[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1), axis=0); mid = V[:, 0] == 0; s = np.zeros_like(V); c = np.zeros(len(V))
            for a, b in (e.T, e.T[::-1]): np.add.at(s, a, V[b]); np.add.at(c, a, 1)
            M = s / c[:, None]; M[mid, 0] = 0
            if self.flat:
                k = mid[e].all(1); s[:] = 0; c[:] = 0
                for a, b in (e[k].T, e[k].T[::-1]): np.add.at(s, a, V[b]); np.add.at(c, a, 1)
                ok = mid & (c > 0); M[ok] = s[ok] / c[ok][:, None]
            V = self.on(V + (M - V) * .6, 2)
        self.V, self.T = V, T; return self.flip()

    def flip(self):
        """Align triangle winding with the surface gradient."""
        N = self.normal(self.V); V, T = self.V, self.T; c = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); bad = (c * N[T].sum(1)).sum(1) < 0; T[bad] = T[bad][:, ::-1]; self.T = T; return self

    def refine(self, bend=1.2, off=.00025, least=.004, most=.09, where=None, rounds=9):
        """Halves edges until the surface strays from the triangles by less than `off` metres and the light by less than `bend` degrees."""
        for _ in range(rounds):
            V, T = self.V, self.T; N = self.normal(V); e = T[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2); e, inv = np.unique(np.sort(e, 1), axis=0, return_inverse=True); inv = inv.reshape(-1, 3); a, b = V[e[:, 0]], V[e[:, 1]]; L = np.linalg.norm(a - b, axis=1); M = (a + b) / 2
            Q = self.on(M, 3); NM = self.normal(Q); na = unit(N[e[:, 0]] + N[e[:, 1]]); turn = np.degrees(np.arccos(np.clip((NM * na).sum(1), -1, 1))); stray = np.linalg.norm(Q - M, axis=1)
            mark = (((turn > bend) | (stray > off)) & (L > least * 2)) | (L > most)
            if where is not None: mark &= where(M)
            if not mark.any(): break
            self.V, self.T = split(V, T, inv, L, mark, Q)
        return self

    def part(self, g, w=0., least=.004, near=.03, fit=.00012):
        """The piece where g < -w (distances measured along the surface). Returns V, T and the edge: point numbers and the direction out of the piece."""
        def along(P):
            G = gradient(g, P); N = self.normal(P); G -= N * (G * N).sum(1, keepdims=True); return G, np.maximum(np.linalg.norm(G, axis=1), .15)
        gv = g(self.V); k = (gv[self.T] < near).any(1); V, T = compact(self.V, self.T[k]); S = Skin(self.F, self.flat)
        def distance(q):
            return (g(q) + w) / along(q)[1]
        d = distance(V)
        for _ in range(8):
            s = d[T]; hit = (s.min(1) < 0) & (s.max(1) > 0)
            if not hit.any(): break
            e = T[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2); e, inv = np.unique(np.sort(e, 1), axis=0, return_inverse=True); inv = inv.reshape(-1, 3); L = np.linalg.norm(V[e[:, 0]] - V[e[:, 1]], axis=1); da, db = d[e[:, 0]], d[e[:, 1]]; cr = da * db < 0
            C = V[e[:, 0]] + (V[e[:, 1]] - V[e[:, 0]]) * np.clip(da / np.where(cr, da - db, 1), 0, 1)[:, None]; H = np.flatnonzero(hit); I = inv[H]; c = cr[I]; two = c.sum(1) == 2; H, I, c = H[two], I[two], c[two]; p, q = np.argmax(c, 1), 2 - np.argmax(c[:, ::-1], 1); r = np.arange(len(H)); M = S.on((C[I[r, p]] + C[I[r, q]]) / 2, 2)
            G, m = along(M); far = np.abs((g(M) + w) / m) > fit; mark = np.zeros(len(e), bool); J = I[far]; mark[J[np.arange(len(J)), np.argmax(L[J], 1)]] = True; mark &= L > least * 2
            near2 = (np.minimum(np.abs(da), np.abs(db)) < L * .5) & (da * db > 0) & (L > least * 2)
            if near2.any(): i = np.flatnonzero(near2); mm = S.on((V[e[i, 0]] + V[e[i, 1]]) / 2, 2); G, m = along(mm); mark[i[((g(mm) + w) / m) * da[i] < 0]] = True
            if not mark.any(): break
            M = (V[e[:, 0]] + V[e[:, 1]]) / 2
            V, T = split(V, T, inv, L, mark, M)
            V[len(d):] = S.on(V[len(d):], 3)
            d = np.r_[d, distance(V[len(d):])]
        def slide(P, n=5):
            mid = P[:, 0] < 1e-7
            for _ in range(n):
                G, m = along(P)
                if self.flat: G[mid, 0] = 0
                P = S.on(P - G * (np.clip((g(P) + w) / m, -.02, .02) / m)[:, None], 2)
            return P
        e = np.unique(np.sort(T[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1), axis=0); L = np.linalg.norm(V[e[:, 0]] - V[e[:, 1]], axis=1); short = np.full(len(V), 1.); np.minimum.at(short, e[:, 0], L); np.minimum.at(short, e[:, 1], L)
        close = np.abs(d) < short * .3
        if close.any(): V[close] = slide(V[close]); G, m = along(V[close]); left = np.abs((g(V[close]) + w) / m); d[close] = np.where(left < 5e-5, 0, d[close])
        side = np.where(d == 0, 0, np.sign(d)).astype(int); e = T[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2); e, inv = np.unique(np.sort(e, 1), axis=0, return_inverse=True); inv = inv.reshape(-1, 3); cr = np.flatnonzero(side[e[:, 0]] * side[e[:, 1]] < 0); num = np.full(len(e), -1); num[cr] = len(V) + np.arange(len(cr)); da, db = d[e[cr, 0]], d[e[cr, 1]]
        C = slide(V[e[cr, 0]] + (V[e[cr, 1]] - V[e[cr, 0]]) * (da / (da - db))[:, None]) if len(cr) else np.zeros((0, 3)); V = np.vstack([V, C]); out = [T[(side[T] <= 0).all(1) & (side[T] < 0).any(1)]]
        cut = (side[T] < 0).any(1) & (side[T] > 0).any(1)
        for t, i in zip(T[cut], inv[cut]):
            poly = []
            for k in range(3):
                if side[t[k]] <= 0: poly.append(t[k])
                if num[i[k]] >= 0: poly.append(num[i[k]])
            if len(poly) == 3: out.append([poly])
            elif len(poly) == 4: a, b, c, h = poly; out.append([[a, b, c], [a, c, h]] if np.linalg.norm(V[a] - V[c]) < np.linalg.norm(V[b] - V[h]) else [[a, b, h], [b, c, h]])
        T = np.vstack(out).astype(int); V, T = compact(V, T); return Piece(self, V, T, along)


class Piece:
    """A cut piece of skin and its edge."""
    def __init__(self, skin, V, T, along):
        self.skin = skin; self.V, self.T = weld(V, T, .0007); V, T = self.V, self.T; self.N = skin.normal(V); e = T[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2); key = np.sort(e, 1); _, inv, c = np.unique(key, axis=0, return_inverse=True, return_counts=True); e = e[c[inv.ravel()] == 1]
        if skin.flat: e = e[~(V[e, 0] < 1e-6).all(1)]
        self.edge = e; self.rim = np.unique(e); self.out = np.zeros_like(V)
        if len(e):
            G, _ = along(V[self.rim]); G = unit(G)
            if skin.flat: m = V[self.rim, 0] < 1e-6; G[m, 0] = 0; G = unit(G)
            self.out[self.rim] = G

    def solid(self, r=.002, deep=.014, steps=3, back=0., lift=0.):
        """The piece as a pressed sheet: rounded edge, wall going in, and a strip back under itself. r, deep: numbers or functions of points. lift moves all of it along the normal."""
        V, N, T, e = self.V, self.N, self.T, self.edge; i = self.rim; pos = np.full(len(V), -1); pos[i] = np.arange(len(i)); val = lambda q: (np.asarray(q(V[i])) if callable(q) else np.full(len(i), q))[:, None]; R, D = val(r), val(deep); V = V + N * lift; P, n, o = V[i], N[i], self.out[i]
        Vs, Ns, Ts = [V], [N], [T]; last = i.copy(); base = len(V); edge = e
        def ring(p, q, join):
            nonlocal base, last
            Vs.append(p); Ns.append(q); new = base + np.arange(len(i)); base += len(i)
            if join: a, b = pos[edge[:, 0]], pos[edge[:, 1]]; Ts.extend([np.stack([last[a], new[a], last[b]], 1), np.stack([last[b], new[a], new[b]], 1)])
            last = new
        for k in range(1, steps + 1): t = np.pi / 2 * k / steps; ring(P + o * R * np.sin(t) - n * R * (1 - np.cos(t)), n * np.cos(t) + o * np.sin(t), True)
        ring(P + o * R - n * D, o, True)
        if back: ring(P + o * R - n * D, -n, False); ring(P + o * (R - back) - n * D, -n, True)
        V, N, T = np.vstack(Vs), np.vstack(Ns), np.vstack(Ts); return V, N, T

    def sheet(self, lift=0., back=False):
        """Only the face, moved along the normal. back: seen from behind."""
        V = self.V + self.N * lift; return (V, -self.N, self.T[:, ::-1]) if back else (V, self.N, self.T)


def compact(V, T): u, inv = np.unique(T, return_inverse=True); return V[u], inv.reshape(-1, 3)


def weld(V, T, d):
    """Closes edges shorter than d."""
    for _ in range(3):
        e = np.unique(np.sort(T[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1), axis=0); s = e[np.linalg.norm(V[e[:, 0]] - V[e[:, 1]], axis=1) < d]
        if not len(s): break
        to = np.arange(len(V)); used = np.zeros(len(V), bool); q = np.sort(T[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1); _, inv, c = np.unique(q, axis=0, return_inverse=True, return_counts=True); rim = np.zeros(len(V), bool); rim[q[c[inv.ravel()] == 1].ravel()] = True
        for a, b in s:
            if used[a] or used[b]: continue
            if rim[b] and not rim[a]: a, b = b, a
            if V[b, 0] == 0 and V[a, 0] != 0:
                if rim[a]: continue
                a, b = b, a
            to[b] = a; used[a] = used[b] = True
        T = to[T]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 2] != T[:, 0])]
    return compact(V, T)


def split(V, T, inv, L, mark, Q):
    """Puts the points Q in the middle of the marked edges. A triangle that is cut is always cut at its longest edge too, which keeps it plump."""
    mark = mark.copy(); long = inv[np.arange(len(T)), np.argmax(L[inv], 1)]
    while True:
        need = mark[inv].any(1) & ~mark[long]
        if not need.any(): break
        mark[long[need]] = True
    num = np.full(len(mark), -1); i = np.flatnonzero(mark); num[i] = len(V) + np.arange(len(i)); m = num[inv]; k = np.argmax(L[inv], 1); r = np.arange(len(T)); a, b, c = T[r, k], T[r, (k + 1) % 3], T[r, (k + 2) % 3]; ab, bc, ca = m[r, k], m[r, (k + 1) % 3], m[r, (k + 2) % 3]; out = [T[ab < 0]]; h = ab >= 0
    for side, x in ((bc, 0), (ca, 1)):
        w = h & (side < 0); out.append(np.stack([ab, b, c] if x == 0 else [ab, c, a], 1)[w]); w = h & (side >= 0)
        out += [np.stack([ab, b, side], 1)[w], np.stack([ab, side, c], 1)[w]] if x == 0 else [np.stack([ab, c, side], 1)[w], np.stack([ab, side, a], 1)[w]]
    return np.vstack([V, Q[i]]), np.vstack(out)
