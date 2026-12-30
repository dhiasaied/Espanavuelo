"""Recorded people -> src/play/recorded.js: walking, jogging, running as one clean loop each, standing, a jump from standing and one out of the run.

    uv run --with numpy python tools/motion/bake.py [folder of the recordings]

What a loop holds (docs/MOTION.md): the body over a whole stride, beginning when the left foot comes down; the foot while it stands and while it swings, each over its own time. So a foot that stands can be put exactly on one place, however loops are mixed.
"""
import base64, json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from person import Person, log

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'work/motion-lab/src')
LEG, ANKLE, HALF = .8597, .096, .088
BODY, STAND, SWING = 32, 13, 17
BALL = np.array([0, -.096, -.111]); HEEL = np.array([0, -.096, .069])
STILL = {'Female1': 'accad/Female1_bvh/Female1_A01_Stand.bvh', 'Male1': 'accad/Male1_bvh/Male1_A1_Stand.bvh', 'Male2': 'accad/Male2_bvh/Male2_A1_Stand.bvh'}
stills = {}


def person(name, **o):
    who = os.path.basename(name).split('_')[0]
    if who in STILL and who not in stills: stills[who] = Person(os.path.join(SRC, STILL[who]))
    return Person(os.path.join(SRC, name), stand=stills.get(who), **o)


def pitch_x(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def tilt(p, s, flat):
    """How far the heel is lifted (+) or the toes are (-), radians, and how far the foot points outwards."""
    d = p.P['toe' + s] - p.P['foot' + s]; return flat - np.arctan2(d[:, 1], np.hypot(d[:, 0], d[:, 2])), np.arctan2(d[:, 0] * (-1 if s == 'L' else 1), np.linalg.norm(d, axis=1)).clip(-.25, .25)


def straight(p, reach):
    """Skeletons fitted to markers have legs a little too long, so their knees never stretch. The leg that would stretch to `reach` of itself at its longest while standing."""
    far = [np.percentile(np.linalg.norm(p.P['foot' + s] - p.P['thigh' + s], axis=1)[a:b], 90) for s in 'LR' for a, b in p.stands(s)]; return min(p.leg, max(far, default=p.leg) / reach)


def frames(p, reach=.994):
    """Everything the game needs of each frame, in her size: pelvis, soles, turns, arms."""
    k = LEG / straight(p, reach); mid = (p.P['thighL'] + p.P['thighR']) / 2; o = {'mid': mid * k}; low = []
    for s in 'LR':
        d = p.P['toe' + s] - p.P['foot' + s]; on = np.zeros(len(p.t), bool)
        for a, b in p.stands(s): on[a + int((b - a) * .3):a + int((b - a) * .55)] = True
        flat = np.median(np.arctan2(d[:, 1], np.hypot(d[:, 0], d[:, 2]))[on]); foot = np.median(p.P['foot' + s][on][:, 1]); low.append(foot)
        lift, out = tilt(p, s, flat); joint = p.P['thigh' + s]; m = -1 if s == 'L' else 1
        o['lift' + s] = lift; o['out' + s] = out; o['on' + s] = on
        o['leg' + s] = (p.P['foot' + s] - joint) * k; o['joint' + s] = m
    o['mid'][:, 1] = (mid[:, 1] - np.mean(low)) * k + ANKLE
    for s in 'LR':
        gap = np.stack([np.full(len(p.t), HALF * o['joint' + s]), np.zeros(len(p.t)), np.zeros(len(p.t))], 1); ankle = o['mid'] + np.einsum('nij,nj->ni', p.Q['hips'], gap) + o['leg' + s]; sole = np.zeros_like(ankle)
        for i, a in enumerate(o['lift' + s]): R = pitch_x(-a); sole[i] = ankle[i] + (R @ HEEL + BALL - HEEL if a < 0 else R @ BALL)
        o['sole' + s] = sole; o['ankle' + s] = ankle
    for n in ('hips', 'chest', 'head'): o[n] = log(p.Q[n])
    for s in 'LR':
        for n, a, b in (('up', 'arm', 'fore'), ('fore', 'fore', 'hand')):
            d = p.P[b + s] - p.P[a + s]; d /= np.linalg.norm(d, axis=1)[:, None]; o[n + s] = np.einsum('nji,nj->ni', p.Q['chest'], d)
    return o


def at(a, i): j = np.clip(np.floor(i).astype(int), 0, len(a) - 2); w = (i - j).reshape((-1,) + (1,) * (a.ndim - 1)); return a[j] * (1 - w) + a[j + 1] * w


def strides(p, reach=.994):
    """Each whole stride of a recording, from left foot down to left foot down."""
    L, R = p.stands('L'), p.stands('R')
    if len(L) < 2 or not R: return []
    f = frames(p, reach); out = []
    for (a, b), (c, _) in zip(L, L[1:]):
        r = [q for q in R if a < q[0] < c]
        if a < 1 or not r: continue
        if r[0][1] >= len(p.t) - 1: continue
        way = f['mid'][c] - f['mid'][a]; S = np.hypot(way[0], way[2]); t = np.arange(BODY) / BODY; i = a + t * (c - a); ground = np.outer(t, [way[0], 0, way[2]]) + [f['mid'][a:c, 0].mean() - way[0] / 2, 0, f['mid'][a:c, 2].mean() - way[2] / 2]
        g = {'S': S, 'T': (c - a) / p.fps, 'duty': (b - a) / (c - a), 'body': np.concatenate([at(f['mid'], i) - ground] + [at(f[n], i) for n in ('hips', 'chest', 'head', 'upL', 'foreL', 'upR', 'foreR')], 1)}
        w = np.linspace(0, 1, STAND); u = np.linspace(0, 1, SWING)
        def foot(i): q = (i - a) / (c - a); return at(f['soleL'], i) - np.outer(q, [way[0], 0, way[2]]) - ground[0], at(f['liftL'], i), at(f['outL'], i), q
        g['stand'] = foot(a + w * (b - a)); g['swing'] = foot(b + u * (c - b)); out.append(g)
    return out


def mean_stride(names, **o):
    G = [g for n in names for q in [person(n, **o)] for p in (q, q.mirrored()) for g in strides(p)]
    m = {k: float(np.mean([g[k] for g in G])) for k in ('S', 'T', 'duty')}; m['n'] = len(G); m['body'] = np.mean([close(g['body']) for g in G], 0)
    for k in ('stand', 'swing'): m[k] = [np.mean([g[k][n] for g in G], 0) for n in range(3)]
    return m


def blend(parts): t = sum(w for _, w in parts); return sum(x * (w / t) for x, w in parts)


def loop(cast, arms=None, width=.045, out=.09, rise=0):
    """The mean stride of several people, { recordings: weight }, both feet alike. arms: whose arms, if not theirs; width, out: how far the feet stand from the middle and point outwards; rise: metres for the bend of the knee that comes from markers in front of the joint."""
    P = [(mean_stride(n), w) for n, w in cast.items()]; S, T, duty = [blend([(m[k], w) for m, w in P]) for k in ('S', 'T', 'duty')]; body = blend([(m['body'], w) for m, w in P]); half = body.copy()
    if arms: body[:, 12:] = blend([(mean_stride(n)['body'][:, 12:], w) for n, w in arms.items()]); half = body.copy()
    body[:, 1] += rise; half[:, 1] += rise; half[:, 12:18], half[:, 18:24] = body[:, 18:24].copy(), body[:, 12:18].copy(); flip = np.tile([-1, 1, 1], 8); flip[3:12] = np.tile([1, -1, -1], 3); body = (body + np.roll(half * flip, BODY // 2, 0)) / 2
    w, u = np.linspace(0, 1, STAND), np.linspace(0, 1, SWING); core = slice(int(STAND * .25), int(STAND * .7)); ease = u * u * (3 - 2 * u); feet = []
    for m, g in P:
        (at0, lift0, _), (at1, lift1, _) = m['stand'], m['swing']; z = at0[:, 2] - m['S'] * m['duty'] * w; ahead, side = -z[core].mean(), at0[core, 0].mean(); ground = -ahead + m['S'] * (m['duty'] + (1 - m['duty']) * u)
        along = (ground - at1[:, 2]) / m['S']; along += -along[0] * (1 - ease) + (1 - along[-1]) * ease; up = at1[:, 1] - at1[0, 1] * (1 - u) ** 4 - at1[-1, 1] * u ** 4; up = np.maximum(up, .024 * np.sin(np.pi * u).clip(0) ** .6); x = at1[:, 0] - side; x -= x[0] * (1 - ease) + x[-1] * ease
        join, land = (lift0[-1] + lift1[0]) / 2, (lift1[-1] + lift0[0]) / 2; ls = lift0 + (join - lift0[-1]) * w ** 6 + (land - lift0[0]) * (1 - w) ** 6; lw = lift1 + (join - lift1[0]) * (1 - u) ** 6 + (land - lift1[-1]) * u ** 6; ls[(w > .2) & (w < .5) & (np.abs(ls) < .08)] = 0
        feet.append((ahead / (m['S'] * m['duty']), ls, np.stack([x, up, along, lw], 1), g, np.ptp(z[core]) * 100))
    ahead = blend([(f[0], f[3]) for f in feet]) * S * duty; ls, sw = blend([(f[1], f[3]) for f in feet]), blend([(f[2], f[3]) for f in feet])
    print(f"  {[m['n'] for m, _ in P]} strides, v {S / T:.2f}, stride {S:.2f}, on the ground {duty:.2f}, ahead {ahead:.3f}, recorded slide {max(f[4] for f in feet):.1f} cm, hip {body[:, 1].min():.3f}..{body[:, 1].max():.3f}, lift {np.degrees(min(ls.min(), sw[:, 3].min())):.0f}..{np.degrees(max(ls.max(), sw[:, 3].max())):.0f}, swing up {sw[:, 1].max():.2f}")
    return {'v': S / T, 'stride': S, 'duty': duty, 'ahead': ahead, 'side': -width, 'out': out, 'body': body, 'stand': ls, 'swing': sw}


def close(b): n = len(b); return b - np.outer(np.arange(n) / n - .5 + .5 / n, b[-1] + (b[-1] - b[-2]) - b[0])


def leap(name, off, down, before, after, **o):
    """A jump: samples from `before` seconds ahead of the foot's leaving the ground to `after` seconds behind its landing. The soles are told from the pelvis, for the body flies."""
    p = person(name, **o); f = frames(p); rate = 40; t = np.arange(off - before, down + after, 1 / rate); i = t * p.fps; mid = at(f['mid'], i); cols = [mid * [0, 1, 0]] + [at(f[n], i) for n in ('hips', 'chest', 'head', 'upL', 'foreL', 'upR', 'foreR')]
    for s in 'LR': cols += [at(f['sole' + s], i) - mid * [1, 0, 1], at(f['lift' + s], i)[:, None], at(f['out' + s], i)[:, None]]
    return {'off': before, 'down': before + down - off, 'rate': rate, 'pose': np.concatenate(cols, 1)}


def quiet(name, a, b, long):
    """Somebody standing: the body over its two feet, joined to a loop."""
    p = person(name, a=a, b=b, keep=True); f = frames_still(p); rate = 8; n = int(long * rate); m = int(1.5 * rate); i = np.arange(n + m) / rate * p.fps; c = np.concatenate([at(f[k], i) for k in ('mid', 'hips', 'chest', 'head', 'upL', 'foreL', 'upR', 'foreR')], 1); w = np.linspace(0, 1, m)[:, None]; w = w * w * (3 - 2 * w); c[:m] = c[:m] * w + c[n:n + m] * (1 - w); return {'rate': rate, 'body': c[:n]}


def frames_still(p):
    k = LEG / p.leg; mid = (p.P['thighL'] + p.P['thighR']) / 2; feet = (p.P['footL'] + p.P['footR']) / 2; o = {'mid': (mid - feet.mean(0)) * k + [0, ANKLE, 0]}
    for n in ('hips', 'chest', 'head'): o[n] = log(p.Q[n])
    for s in 'LR':
        for n, a, b in (('up', 'arm', 'fore'), ('fore', 'fore', 'hand')): d = p.P[b + s] - p.P[a + s]; d /= np.linalg.norm(d, axis=1)[:, None]; o[n + s] = np.einsum('nji,nj->ni', p.Q['chest'], d)
    return o


def packed(o):
    if isinstance(o, dict): return {k: packed(v) for k, v in o.items()}
    if isinstance(o, np.ndarray):
        if not np.isfinite(o).all(): raise ValueError('Non-finite motion sample')
        a = np.atleast_2d(o.T).T
        return {'w': a.shape[1], 'd': base64.b64encode(np.round(np.clip(a, -3.99, 3.99) * 8192).astype('<i2').tobytes()).decode()}
    return round(o, 5) if isinstance(o, float) else o


F, M, N = 'accad/Female1_bvh/Female1_', 'accad/Male1_bvh/Male1_', 'accad/Male2_bvh/Male2_'
HER_WALK, HIS_WALK, STROLL = (F + 'B03_Walk1.bvh',), (N + 'B3_Walk.bvh',), (M + 'B3_Walk.bvh',)
JOG, HER_RUN, HIS_RUN = tuple(f'cmu/09_{n:02d}.bvh' for n in range(1, 12)), (F + 'C03_Run.bvh',), (M + 'C03_Run.bvh',)
CASTS = {
    'her': {'walk': lambda: loop({HER_WALK: .8, HIS_WALK: .2}, width=.04, out=.08, rise=.008), 'jog': lambda: loop({JOG: 1}, width=.012, out=.04), 'run': lambda: loop({HER_RUN: 1}, {HER_RUN: .3, JOG: .7}, width=.012, out=.03)},
    'him': {'walk': lambda: loop({HER_WALK: .35, HIS_WALK: .35, STROLL: .3}, width=.058, out=.12, rise=.008), 'jog': lambda: loop({JOG: 1}, width=.025, out=.08), 'run': lambda: loop({HER_RUN: .5, HIS_RUN: .5}, {HIS_RUN: .6, JOG: .4}, width=.022, out=.06)},
}

if __name__ == '__main__':
    if len(sys.argv) > 1: SRC = sys.argv[1]
    casts = {}
    for who, C in CASTS.items(): print(who); casts[who] = {k: f() for k, f in C.items()}
    data = {'CASTS': casts, 'QUIET': quiet('style100/Neutral_ID.bvh', 655, 1555, 12), 'JUMP': leap('cmu/13_42.bvh', 1.52, 2.11, .5, .8, keep=True), 'LEAP': leap('cmu/49_05.bvh', .42, .88, .2, .3)}
    text = '\n'.join(f'export const {k} = {json.dumps(packed(v), separators=(",", ":"), allow_nan=False)};' for k, v in data.items()) + '\n'
    with open(os.path.join(ROOT, 'src/play/recorded.js'), 'w') as dst: dst.write(text)
    print(len(text), 'bytes')
