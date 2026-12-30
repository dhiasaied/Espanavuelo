"""One recording as places in metres and turns, in the game's axes: x to the right, y up, the way goes to -z."""
import numpy as np
from bvh import Bvh

SIDES = (('L', 'Left'), ('R', 'Right'))
NAMES = {
    'hips': ['Hips'], 'neck': ['Neck'], 'head': ['Head'], 'chest': ['Spine1', 'Chest4'],
    **{k + s: [w + n for n in v] for s, w in SIDES for k, v in {'arm': ['Arm', 'Shoulder'], 'fore': ['ForeArm', 'Elbow'], 'hand': ['Hand', 'Wrist'], 'thigh': ['UpLeg', 'Hip'], 'shin': ['Leg', 'Knee'], 'foot': ['Foot', 'Ankle'], 'toe': ['ToeBase', 'Toe']}.items()},
}
TURNS = ('hips', 'chest', 'head')
FLIP = np.diag([-1., 1, 1])


def log(q):
    """Turns (n x 3 x 3) as axis times angle."""
    a = np.arccos(np.clip((np.trace(q, axis1=1, axis2=2) - 1) / 2, -1, 1)); w = np.stack([q[:, 2, 1] - q[:, 1, 2], q[:, 0, 2] - q[:, 2, 0], q[:, 1, 0] - q[:, 0, 1]], 1)
    return w * (a / np.maximum(2 * np.sin(a), 1e-9))[:, None]


def about_y(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


class Person:
    """P[name]: frames x 3. Q[name]: turns out of standing upright. stand: a recording of the same person standing still, from which upright is taken."""

    def __init__(self, path, a=0, b=None, fps=120, stand=None, keep=None):
        f = Bvh(path); cmu = '/cmu/' in path; unit = .05644 if cmu else .01; s = slice(a + (1 if cmu else 0), b); self.fps = fps
        pick = {k: next(n for n in v if n in f.names) for k, v in NAMES.items()}
        for d, w in SIDES:
            if w + 'Shoulder' in f.names and w + 'Arm' in f.names: pick['arm' + d] = w + 'Arm'
        P = {k: f.at(n)[s] * unit for k, n in pick.items()}; Q = {k: f.turn(pick[k])[s] for k in TURNS}; t = np.arange(len(P['hips'])) * f.dt
        self.t = np.arange(0, t[-1], 1 / fps)
        P = {k: np.stack([np.interp(self.t, t, p[:, i]) for i in range(3)], 1) for k, p in P.items()}; Q = {k: self._turns(t, q) for k, q in Q.items()}
        way = P['hips'][-1] - P['hips'][0]; far = np.hypot(way[0], way[2]) > .7 and not keep
        ang = np.arctan2(way[0], way[2]) if far else self._faces(P)
        M = about_y(np.pi - ang); o = np.array([P['hips'][0][0], 0, P['hips'][0][2]]); self.P = {k: (p - o) @ M.T for k, p in P.items()}
        if stand: self.up = stand.up
        elif cmu or 'style100' in path: self.up = {k: np.diag([-1., 1, -1]) for k in TURNS}
        else: self.up = {k: self._mean(M @ q).T for k, q in Q.items()}
        self.Q = {k: M @ q @ self.up[k] for k, q in Q.items()}
        low = min(np.percentile(self.P['toe' + d][:, 1], 3) for d in 'LR')
        for p in self.P.values(): p[:, 1] -= low
        self.leg = np.mean([np.linalg.norm(self.P['shin' + d] - self.P['thigh' + d], axis=1).mean() + np.linalg.norm(self.P['foot' + d] - self.P['shin' + d], axis=1).mean() for d in 'LR'])

    @staticmethod
    def _faces(P): r = (P['thighL'] - P['thighR'] + P['armL'] - P['armR']).mean(0); return np.arctan2(-r[2], r[0])

    @staticmethod
    def _mean(q): u, _, v = np.linalg.svd(q.mean(0)); return u @ v

    def _turns(self, t, q):
        i = np.clip(np.searchsorted(t, self.t) - 1, 0, len(t) - 2); w = ((self.t - t[i]) / (t[i + 1] - t[i]))[:, None, None]
        u, _, v = np.linalg.svd(q[i] * (1 - w) + q[i + 1] * w); return u @ v

    def speed(self): d = np.gradient(self.P['hips'][:, [0, 2]], axis=0) * self.fps; return np.linalg.norm(d, axis=1)

    def mirrored(self):
        """The same person in a mirror: left is right."""
        o = object.__new__(Person); o.__dict__.update(self.__dict__); swap = lambda k: k[:-1] + ('R' if k[-1] == 'L' else 'L') if k[-1] in 'LR' and k[:-1] in ('arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe') else k
        o.P = {swap(k): p @ FLIP for k, p in self.P.items()}; o.Q = {k: FLIP @ q @ FLIP for k, q in self.Q.items()}; return o

    def stands(self, s):
        """[first, last) frames of each time foot s is on the ground."""
        v = np.median(self.speed()); out = np.zeros(len(self.t), bool)
        for n, h, k in (('toe', .07, .55), ('foot', .06, .5)) if v < 2.5 else (('toe', .045, .33), ('foot', .05, .3)):
            q = self.P[n + s]; sp = np.linalg.norm(np.gradient(q[:, [0, 2]], axis=0) * self.fps, axis=1); out |= (q[:, 1] < np.percentile(q[:, 1], 3) + h) & (sp < max(.35, k * v))
        e = np.flatnonzero(np.diff(np.r_[0, out.astype(int), 0])); r = []
        for a, b in zip(e[::2], e[1::2]):
            if r and a - r[-1][1] < .05 * self.fps: r[-1][1] = b
            else: r.append([a, b])
        return [(a, b) for a, b in r if b - a > .05 * self.fps]
