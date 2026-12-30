"""Pieces that are not cut from the skin: turned, drawn along a line, or given by a formula of their own. All return (V, N, T): points, normals, triangles."""
import numpy as np
from body_skin import unit


def crease(V, T, sharp=35):
    """Normals that are smooth across an edge flatter than `sharp` degrees and hard across the others."""
    _, at = np.unique(np.round(V, 6), axis=0, return_inverse=True); at = at.ravel(); C = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); big = np.linalg.norm(C, axis=1) > 1e-13; T, C = T[big], C[big]; F = unit(C)
    who = at[T].ravel(); face = np.repeat(np.arange(len(T)), 3); w = np.empty(len(who))
    for k in range(3): a, b = V[T[:, (k + 1) % 3]] - V[T[:, k]], V[T[:, (k + 2) % 3]] - V[T[:, k]]; w[k::3] = np.arccos(np.clip((unit(a) * unit(b)).sum(1), -1, 1))
    o = np.argsort(who, kind='stable'); start = np.searchsorted(who[o], np.arange(who.max() + 2)); N = np.zeros((len(who), 3)); limit = np.cos(np.radians(sharp))
    for i in range(len(start) - 1):
        c = o[start[i]:start[i + 1]]; f = F[face[c]]; N[c] = ((f @ f.T > limit) * w[c]) @ f
    N = unit(N); key = np.c_[who, np.round(N * 500)]; _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); return V[T.ravel()[first]], N[first], inv.reshape(-1, 3)


def grid(P, around=False, along=False, flip=False, sharp=35):
    """A net of points (rows, columns, 3). around: the last column meets the first; along: the last row meets the first."""
    P = np.asarray(P, float); m, n = P.shape[:2]; I = np.arange(m * n).reshape(m, n)
    if around: I = np.hstack([I, I[:, :1]])
    if along: I = np.vstack([I, I[:1]])
    a, b, c, d = I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel(); T = np.vstack([np.stack([a, b, c], 1), np.stack([a, c, d], 1)]); return crease(P.reshape(-1, 3), T[:, ::-1] if flip else T, sharp)


def turned(line, n=32, a0=0., a1=2 * np.pi, flip=False, sharp=35):
    """A line of (radius, height) turned round the z axis. Seen from outside when the line runs up."""
    L = np.array(line, float); whole = a1 - a0 > 6.283; a = np.linspace(a0, a1, n + 1)[:-1 if whole else None]; return grid(np.stack([np.outer(np.cos(a), L[:, 0]), np.outer(np.sin(a), L[:, 0]), np.tile(L[:, 1], (len(a), 1))], -1), along=whole, flip=flip, sharp=sharp)


def drawn(path, section, up=(0, 1, 0), closed=False, caps=True, size=None, sharp=35):
    """A closed section of points (across, up) drawn along a path. up: a direction or one per point; size: a factor per point."""
    P = np.asarray(path, float); n = len(P); d = np.roll(P, -1, 0) - np.roll(P, 1, 0)
    if not closed: d[0], d[-1] = P[1] - P[0], P[-1] - P[-2]
    d = unit(d); up = np.broadcast_to(np.asarray(up, float), (n, 3)); s = unit(np.cross(d, up)); u = np.cross(s, d); S = np.asarray(section, float); z = np.ones(n) if size is None else np.asarray(size); G = P[:, None] + (s[:, None] * S[None, :, :1] + u[:, None] * S[None, :, 1:]) * z[:, None, None]
    V, N, T = grid(G, around=True, along=closed, sharp=sharp)
    if caps and not closed: V, N, T = join((V, N, T), lid(G[0], -d[0]), lid(G[-1], d[-1]))
    return V, N, T


def lid(P, n):
    """A flat, bulging outline filled in, seen from the side n points to."""
    P = np.asarray(P, float); n = np.asarray(n, float); m = len(P); V = np.vstack([P, P.mean(0)]); i = np.arange(m); T = np.stack([i, (i + 1) % m, np.full(m, m)], 1); c = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]).sum(0)
    return V, np.tile(n / np.linalg.norm(n), (m + 1, 1)), T if c @ n > 0 else T[:, ::-1]


def box_line(w, h, r=0., k=2):
    """The outline of a rounded box, for `drawn`."""
    w, h = w / 2, h / 2
    if not r: return np.array([(w, h), (-w, h), (-w, -h), (w, -h)])
    return np.array([(x * (w - r) + r * np.cos(a), y * (h - r) + r * np.sin(a)) for x, y, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in (a0 + np.linspace(0, 1, k + 1)) * np.pi / 2])


def join(*M):
    n = np.cumsum([0] + [len(m[0]) for m in M]); return np.vstack([m[0] for m in M]), np.vstack([m[1] for m in M]), np.vstack([m[2] + n[i] for i, m in enumerate(M)])
def mirrored(M): V, N, T = M; return V * [-1, 1, 1], N * [-1, 1, 1], T[:, ::-1]


def placed(M, at, to, up=(0, 1, 0)):
    """Moves a piece so that its z axis points along `to` and its y axis as near to `up` as can be."""
    z = np.asarray(to, float); z = z / np.linalg.norm(z); x = np.cross(up, z); x /= np.linalg.norm(x); R = np.stack([x, np.cross(z, x), z]); V, N, T = M; return V @ R + at, N @ R, T


class Pile:
    """All pieces by node and material; written as one GLB."""
    def __init__(self): self.nodes, self.where = {}, {}
    def node(self, name, at=(0, 0, 0), parent=None): self.where[name] = (np.array(at, float), parent); self.nodes[name] = {}
    def add(self, node, mat, *pieces):
        for m in pieces:
            if len(m[2]): self.nodes[node].setdefault(mat, []).append(m)
    def both(self, node, mat, *pieces):
        for m in pieces: self.add(node, mat, m, mirrored(m))
    def count(self): return {n: {m: sum(len(q[2]) for q in l) for m, l in d.items()} for n, d in self.nodes.items()}

    def write(self, path, same=None, uv=None):
        """same: nodes that show the meshes of another node; uv: function of the points of a mesh, by material."""
        import bpy
        bpy.ops.wm.read_factory_settings(use_empty=True); made, mats, shared = {}, {}, {}
        turn = lambda A: np.c_[A[:, 0], -A[:, 2], A[:, 1]]
        for name, (at, parent) in self.where.items():
            o = made[name] = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.location = turn(at[None])[0]
            if parent: o.parent = made[parent]
            source = (same or {}).get(name, name)
            for mat, pieces in sorted(self.nodes[source].items()):
                if (source, mat) not in shared:
                    V, N, T = join(*pieces); V, N, T = tidy(V, N, T); m = bpy.data.meshes.new(f'{source}_{mat}'); m.from_pydata(turn(V).tolist(), [], T.tolist()); m.shade_smooth()
                    if mat not in mats: mats[mat] = bpy.data.materials.new(mat)
                    m.materials.append(mats[mat]); assert len(m.polygons) == len(T)
                    if uv and mat in uv: q = m.uv_layers.new(name='UVMap'); q.data.foreach_set('uv', uv[mat](V)[T.ravel()].ravel())
                    m.normals_split_custom_set_from_vertices(turn(N).tolist()); shared[source, mat] = m
                p = bpy.data.objects.new(f'{name}_{mat}', shared[source, mat]); bpy.context.collection.objects.link(p); p.parent = o
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_animations=False, export_materials='EXPORT', export_tangents=False)


def tidy(V, N, T):
    """Same points once, no triangle without a surface."""
    _, first, inv = np.unique(np.round(np.c_[V * 2e5, N * 400]), axis=0, return_index=True, return_inverse=True); T = inv.ravel()[T]; V, N = V[first], N[first]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 2] != T[:, 0])]
    cross = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    inside = (cross * N[T].sum(1)).sum(1) < 0
    T[inside] = T[inside, ::-1]
    T = T[np.linalg.norm(cross, axis=1) > 2e-11]
    _, one = np.unique(np.sort(T, 1), axis=0, return_index=True)
    u, inv = np.unique(T[np.sort(one)], return_inverse=True)
    return V[u], N[u], inv.reshape(-1, 3)
