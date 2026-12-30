"""Reads a BVH recording into joint places and turns (numpy)."""
import re
import numpy as np


def _rot(axis, deg):
    a = np.radians(deg); c, s, o, l = np.cos(a), np.sin(a), np.zeros_like(a), np.ones_like(a)
    m = {'X': [[l, o, o], [o, c, -s], [o, s, c]], 'Y': [[c, o, s], [o, l, o], [-s, o, c]], 'Z': [[c, -s, o], [s, c, o], [o, o, l]]}[axis]
    return np.moveaxis(np.array(m), -1, 0)


class Bvh:
    """names, parent, off (joints x 3), dt, P (frames x joints x 3), Q (frames x joints x 3 x 3), both in the world of the file."""

    def __init__(self, path):
        with open(path, errors='ignore') as source: head, body = source.read().split('MOTION', 1)
        self.names, self.parent, self.off, self.chan = [], [], [], []; stack, i, end = [], -1, False
        for line in head.splitlines():
            w = line.split()
            if not w: continue
            if w[0] in ('ROOT', 'JOINT'):
                self.names.append(' '.join(w[1:])); self.parent.append(stack[-1] if stack else -1); self.off.append([0, 0, 0]); self.chan.append([]); i = len(self.names) - 1; end = False
            elif w[0] == 'End':
                self.names.append(self.names[stack[-1]] + '_end'); self.parent.append(stack[-1]); self.off.append([0, 0, 0]); self.chan.append([]); i = len(self.names) - 1
            elif w[0] == '{': stack.append(i)
            elif w[0] == '}': stack.pop()
            elif w[0] == 'OFFSET': self.off[i] = [float(v) for v in w[1:4]]
            elif w[0] == 'CHANNELS': self.chan[i] = w[2:]
        self.off = np.array(self.off, float); rows = body.strip().splitlines(); self.dt = float(re.search(r'[\d.]+', rows[1].split(':')[1]).group())
        data = np.array([[float(v) for v in r.split()] for r in rows[2:] if r.strip()]); n, J = len(data), len(self.names)
        self.P = np.zeros((n, J, 3)); self.Q = np.zeros((n, J, 3, 3)); c = 0
        for j in range(J):
            t = np.tile(self.off[j], (n, 1)); q = np.tile(np.eye(3), (n, 1, 1))
            for ch in self.chan[j]:
                v = data[:, c]; c += 1
                if ch.endswith('position'): t[:, 'XYZ'.index(ch[0])] = v
                else: q = q @ _rot(ch[0], v)
            p = self.parent[j]
            if p < 0: self.P[:, j] = t; self.Q[:, j] = q
            else: self.P[:, j] = self.P[:, p] + np.einsum('nij,nj->ni', self.Q[:, p], t); self.Q[:, j] = self.Q[:, p] @ q

    def at(self, name): return self.P[:, self.names.index(name)]
    def turn(self, name): return self.Q[:, self.names.index(name)]
