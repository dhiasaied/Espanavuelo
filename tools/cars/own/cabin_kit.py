"""Mesh tools of the cabin: everything is a grid of points; the parts gather by node and material. x right, y up, z backwards, metres."""
import numpy as np

MIDDLE = np.array([0, .85, .3])


class Kit:
    """Gathers faces under (node, material). add() takes points and faces; twin draws the same thing on the other side of the car."""
    def __init__(self): self.m = {}

    def add(self, mat, V, F, node='body', twin=False, uv=None):
        o = self.m.setdefault((node, mat), dict(v=[], f=[], uv=[], n=0)); V = np.asarray(V, float).reshape(-1, 3); F = [tuple(f) for f in F]
        for s in ((1, -1) if twin else (1,)):
            o['v'].append(V * (s, 1, 1)); o['f'] += [tuple(i + o['n'] for i in (f if s > 0 else f[::-1])) for f in F]; o['n'] += len(V)
            o['uv'].append(np.zeros((len(V), 2)) if uv is None else np.asarray(uv, float).reshape(-1, 2))

    def sheet(self, mat, P, to=MIDDLE, tol=.00025, reverse=False, **k):
        """An open grid of points; its front looks towards the point `to`. Rows and columns that the shape does not need are left out."""
        P = thin(P, tol); F = quads(*P.shape[:2]); V = P.reshape(-1, 3); c, n = facing(V, F); self.add(mat, V, F if (((np.asarray(to) - c) * n).sum() >= 0) != reverse else [f[::-1] for f in F], **k)

    def solid(self, mat, VF, **k):
        """A closed thing: its front looks outwards."""
        V, F = VF; V = np.asarray(V, float); c, n = facing(V, F); self.add(mat, V, F if ((c - V.mean(0)) * n).sum() >= 0 else [f[::-1] for f in F], **k)


def facing(V, F):
    A = np.array([f[:3] for f in F]); B = np.array([(f[0], f[-2], f[-1]) for f in F]); V = np.asarray(V, float)
    n = np.cross(V[A[:, 1]] - V[A[:, 0]], V[A[:, 2]] - V[A[:, 0]]) + np.cross(V[B[:, 1]] - V[B[:, 0]], V[B[:, 2]] - V[B[:, 0]]); return V[A].mean(1), n


def quads(n, m, shut_n=False, shut_m=False):
    i, j = np.meshgrid(np.arange(n if shut_n else n - 1), np.arange(m if shut_m else m - 1), indexing='ij'); i, j = i.ravel(), j.ravel(); a, b = (i + 1) % n, (j + 1) % m
    return np.stack([i * m + j, i * m + b, a * m + b, a * m + j], 1).tolist()


def needed(P, tol, far):
    """The rows of a grid that hold its shape: the rest lies closer than tol to a straight line between two of them, and no two are farther apart than far."""
    P = P.reshape(len(P), -1, 3); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).max(1))]); keep, todo = {0, len(P) - 1}, [(0, len(P) - 1)]
    while todo:
        a, b = todo.pop()
        if b - a < 2: continue
        t = ((s[a + 1:b] - s[a]) / max(s[b] - s[a], 1e-9))[:, None, None]; off = np.linalg.norm(P[a + 1:b] - P[a] * (1 - t) - P[b] * t, axis=2).max(1); i = int(np.argmax(off))
        if off[i] < tol:
            if s[b] - s[a] < far: continue
            i = int(np.argmin(np.abs(s[a + 1:b] - (s[a] + s[b]) / 2)))
        keep.add(a + 1 + i); todo += [(a, a + 1 + i), (a + 1 + i, b)]
    return sorted(keep)


def thin(P, tol=.00025, far=.075):
    P = P[needed(P, tol, far)]; return P[:, needed(P.transpose(1, 0, 2), tol, far)]


def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def spin(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = np.cos(rx), np.sin(rx), np.cos(ry), np.sin(ry), np.cos(rz), np.sin(rz)
    return np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])


def put(VF, at=(0, 0, 0), rot=(0, 0, 0)):
    V, F = VF; return np.asarray(V, float) @ spin(*rot).T + at, F


def merge(*L):
    V, F, n = [], [], 0
    for v, f in L: V.append(np.asarray(v, float)); F += [tuple(i + n for i in q) for q in f]; n += len(v)
    return np.concatenate(V), F


def through(C, t):
    """Smooth curve through the control points C (first axis) at places t, counted in points."""
    C = np.asarray(C, float); t = np.clip(np.asarray(t, float), 0, len(C) - 1); i = np.minimum(t.astype(int), len(C) - 2); f = (t - i).reshape(-1, *[1] * (C.ndim - 1))
    E = np.concatenate([[2 * C[0] - C[1]], C, [2 * C[-1] - C[-2]]]); a, b, c, d = E[i], E[i + 1], E[i + 2], E[i + 3]
    return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))


def even(P, n, shut=False):
    """n points at even distances along a line."""
    P = np.asarray(P, float); P = np.concatenate([P, P[:1]]) if shut else P; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); t = np.linspace(0, s[-1], n, endpoint=not shut)
    return np.stack([np.interp(t, s, P[:, k]) for k in range(P.shape[1])], 1)


def soften(P, r, n=6, shut=True):
    """Rounds the corners of a line with radius r (a fourth of it all round where sides are short)."""
    P = np.asarray(P, float); m = len(P); out = []
    for i in range(m):
        if not shut and i in (0, m - 1): out.append(P[i:i + 1]); continue
        a, b, c = P[i - 1], P[i], P[(i + 1) % m]; u, v = norm(a - b), norm(c - b); half = np.arccos(np.clip(u @ v, -1, 1)) / 2
        k = min(r / max(np.tan(half), 1e-3), .48 * np.linalg.norm(a - b), .48 * np.linalg.norm(c - b)); t = np.linspace(0, 1, n)[:, None]; p, q = b + u * k, b + v * k
        w = np.sin(half); d = (1 - t) ** 2 + 2 * w * t * (1 - t) + t * t; out.append(((1 - t) ** 2 * p + 2 * w * t * (1 - t) * b + t * t * q) / d)
    return np.concatenate(out)


def seams(n, *lines, width=.004, lo=0., hi=1.):
    """Places from lo to hi, n of them even and more around each line, so that a seam has corners to bend at."""
    t = [np.linspace(lo, hi, n)] + [c + np.array([-2.2, -1, -.4, 0, .4, 1, 2.2]) * width for c in lines]; t = np.unique(np.round(np.concatenate(t), 5)); t = t[(t >= lo) & (t <= hi)]
    keep = [t[0]]; near = width * .3
    for x in t[1:]:
        if x - keep[-1] > near: keep.append(x)
    keep[-1] = hi; return np.array(keep)


def normals(P):
    """Normals of a grid of points (sign as it comes)."""
    a = np.gradient(P, axis=0); b = np.gradient(P, axis=1); return norm(np.cross(a, b))


def box(w, h, d, r=.004, n=2):
    """A box with round edges; n: steps of the rounding, 0 for sharp edges."""
    if not n: V = np.array([(x, y, z) for x in (-w / 2, w / 2) for y in (-h / 2, h / 2) for z in (-d / 2, d / 2)]); return V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    A = np.array([w, h, d]) / 2; r = min(r, *(A * .98)); c = A - r; side = np.concatenate([-np.ones(n + 1), np.ones(n + 1)])
    V, F, m = [], [], 2 * (n + 1)
    ang = np.concatenate([np.linspace(-np.pi / 4, 0, n + 1), np.linspace(0, np.pi / 4, n + 1)]); s = np.tan(ang)
    for i in range(3):
        u, v = (i + 1) % 3, (i + 2) % 3
        for e in (1, -1):
            a, b = np.meshgrid(np.arange(m), np.arange(m), indexing='ij'); D = np.zeros((m, m, 3)); D[..., i] = e; D[..., u] = s[a]; D[..., v] = s[b]; D = norm(D) * r
            base = np.zeros((m, m, 3)); base[..., i] = e * c[i]; base[..., u] = side[a] * c[u]; base[..., v] = side[b] * c[v]
            f = np.array(quads(m, m)) + len(V) * m * m; F += (f if e < 0 else f[:, ::-1]).tolist(); V.append((base + D).reshape(-1, 3))
    return weld(np.concatenate(V), F)


def weld(V, F, eps=1e-5):
    K = np.round(np.asarray(V) / eps).astype(np.int64); _, first, back = np.unique(K, axis=0, return_index=True, return_inverse=True); back = back.ravel(); G = []
    for f in F:
        q = [int(back[i]) for i in f]; q = [a for k, a in enumerate(q) if a != q[k - 1]]
        if len(set(q)) == len(q) and len(q) > 2: G.append(tuple(q))
    return np.asarray(V)[first], G


def frame(P, up, shut=False):
    T = norm(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if shut else norm(np.gradient(P, axis=0)); U = np.broadcast_to(np.asarray(up, float), P.shape); S = norm(np.cross(T, U)); return S, norm(np.cross(S, T))


def tube(P, section, up=(0, 1, 0), shut=False, caps=True, size=1., tol=.0002):
    """Draws a section [(side, up), ...] along a line; size swells it from place to place. up: a direction, or one for each point."""
    P = np.asarray(P, float); S, U = frame(P, up, shut); C = np.asarray(section, float); k = np.broadcast_to(size, len(P))[:, None, None]
    if len(P) > 3: i = needed(np.concatenate([P, P[:1]]) if shut else np.stack([P, P + S * k[:, 0] * np.abs(C).max()], 1), tol, .075); i = i[:-1] if shut else i; P, S, U, k = P[i], S[i], U[i], k[i]
    G = P[:, None] + (S[:, None] * C[None, :, :1] + U[:, None] * C[None, :, 1:]) * k; n, m = G.shape[:2]; F = quads(n, m, shut, True); V = G.reshape(-1, 3)
    if caps and not shut:
        V = np.concatenate([V, P[:1], P[-1:]]); F += [(j, (j + 1) % m, n * m)[::-1] for j in range(m)] + [((n - 1) * m + j, (n - 1) * m + (j + 1) % m, n * m + 1) for j in range(m)]
    return V, F


def oval(a, b=None, n=12, power=2.):
    t = np.arange(n) / n * 2 * np.pi; f = lambda q: np.sign(q) * np.abs(q) ** (2 / power); return np.stack([f(np.cos(t)) * a, f(np.sin(t)) * (b or a)], 1)


def lathe(P, n=32):
    """Turns a line [(radius, height), ...] round the y axis."""
    P = np.asarray(P, float); a = np.arange(n) / n * 2 * np.pi; G = np.stack([P[:, None, 0] * np.cos(a), np.broadcast_to(P[:, None, 1], (len(P), n)), P[:, None, 0] * np.sin(a)], -1)
    return weld(G.reshape(-1, 3), quads(len(P), n, False, True))


def slab(Q, h, r=.002, n=2, back=True):
    """A flat thing with outline Q (x, y), h thick towards +z, its front edge rounded by r."""
    Q = np.asarray(Q, float); T = norm(np.roll(Q, -1, 0) - np.roll(Q, 1, 0)); N = np.stack([T[:, 1], -T[:, 0]], 1); area = (Q[:, 0] * np.roll(Q[:, 1], -1) - np.roll(Q[:, 0], -1) * Q[:, 1]).sum(); N = N * np.sign(area)
    R = [(0, 0)] + [(r * (1 - np.cos(a)), h - r + r * np.sin(a)) for a in np.linspace(0, np.pi / 2, n + 1)]
    G = np.stack([np.concatenate([Q - N * d, np.full((len(Q), 1), z)], 1) for d, z in R]); m = len(Q); V = G.reshape(-1, 3); F = quads(len(R), m, False, True); c = Q.mean(0)
    V = np.concatenate([V, [[*c, h]], [[*c, 0]]]); k = (len(R) - 1) * m; F += [(k + j, k + (j + 1) % m, len(V) - 2) for j in range(m)] + ([((j + 1) % m, j, len(V) - 1) for j in range(m)] if back else [])
    return V, F


def oblong(w, h, r, n=5):
    return soften([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], r, n)


def stitches(P, up, step=.0075, long=.0052, thick=.0011):
    """Stitches along a line: small pointed ridges without an underside."""
    L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); n = max(2, int(L / step)); A = even(np.concatenate([P, np.broadcast_to(np.asarray(up, float), P.shape)], 1), n); Q, U = A[:, :3], norm(A[:, 3:]); T = norm(np.gradient(Q, axis=0)); S = norm(np.cross(T, U)); h = long / 2
    V = np.stack([Q - T * h, Q + S * thick * .8, Q + T * h, Q - S * thick * .8, Q + U * thick], 1)
    f = [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]; return V.reshape(-1, 3), [tuple(i + 5 * k for i in q) for k in range(n) for q in f]
