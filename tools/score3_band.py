"""The players of the Norrsken film (tools/score3.py) that the first film did not have: rumba guitar, round bass, skins, organ, choir, electric piano."""
import numpy as np
from score2_band import R, SR, _bow, bp, body, both, bump, ease, hiss, hp, hz, lp, modal, once, sec, shape, string, sweep, through

CHORDS = dict(
    D=(45, 50, 57, 62, 66), B7=(47, 51, 57, 59, 66), Em=(40, 47, 52, 55, 59, 64), A7=(45, 52, 55, 61, 64),
    G=(43, 47, 50, 55, 59, 67), Gs=(44, 50, 53, 59, 65), Gadd9=(43, 50, 57, 59, 62), Dadd9=(50, 57, 62, 64, 69),
)


@once
def nylon(m, force=.6, ring=1.0):
    """One nylon string, struck with the nail."""
    f = hz(m)
    wound = m < 55
    d = min(3.2, (2.6 if wound else 1.7) * ring + .12)
    return string(f, d, (2.8 if wound else 1.5) * ring, (.16 + .16 * force) * min(1, ring * 1.6), at=R.uniform(.13, .19), width=.0011 - .0006 * force, noise=.07) * force ** 1.2


@once
def golpe(force=.6):
    """The hand falls flat on the strings: a dull knock of the lid and a short clack of wire."""
    t = sec(.14)
    lid = modal(1, ((104, 1, .07), (206, .8, .055), (410, .4, .035)), .14, 0, 900, .0008) * .5
    wire = shape(hiss(len(t)), both(hp(700), bump(2500, .7, 7), lp(6500))) * np.exp(-t * 120) * ease(t / .0006) * .5
    return (lid + wire) * force


class Guitar:
    """Six nylon strings. A string that is struck again, or covered by the hand, first stops ringing."""

    def __init__(self, seconds, box=98, seed=31):
        self.size = int(seconds * SR)
        self.struck = {k: [] for k in range(6)}
        self.wood = np.zeros(self.size)
        self.box = body(box, seed)

    def pluck(self, k, m, at, force=.6, ring=1.0):
        self.struck[k].append((at, nylon(m, round(force, 1), ring)))

    def strum(self, chord, at, force=.6, up=False, ring=1.0, reach=6, spread=.018):
        """A stroke over the chord; upwards it starts with the thin strings and seldom gets to the thick ones."""
        notes = list(enumerate(chord, 6 - len(chord)))
        notes = notes[::-1][:min(reach, 4)] if up else notes[-reach:]
        step = spread / max(1, len(notes) - 1)
        for n, (k, m) in enumerate(notes):
            self.pluck(k, m, at - spread * .35 + n * step + R.normal(0, .0008), force * R.uniform(.82, 1.05) * (1 - .05 * n if up else .86 + .04 * n), ring)

    def cover(self, at, force=.6):
        """The slap of the ventilador."""
        for k in self.struck:
            self.struck[k].append((at, None))
        i, x = int(max(0, at) * SR), golpe(round(force, 1))
        n = min(len(x), self.size - i)
        self.wood[i:i + n] += x[:n]

    def sound(self):
        dry = np.zeros(self.size)
        for played in self.struck.values():
            played.sort(key=lambda p: p[0])
            for (at, x), after in zip(played, [p[0] for p in played[1:]] + [1e9]):
                i = int(max(0, at) * SR)
                if x is None or i >= self.size:
                    continue
                n = min(len(x), self.size - i, int(max(.004, after - at) * SR) + 480)
                part = x[:n].copy()
                if n < len(x):
                    part[-480:] *= np.linspace(1, 0, 480)
                dry[i:i + n] += part
        both_ears = np.stack([dry, dry])
        return through(both_ears, self.box) * .8 + both_ears * .25 + np.stack([self.wood, self.wood]) * 1.2


@once
def round_bass(m, d=.4, v=.7):
    """An electric bass with old strings, played with the thumb."""
    f = hz(m)
    x = string(f, d + .10, 2.4, .14 + .10 * v, at=.13, width=.0024 - .0010 * v, noise=.06, corner=1000)
    t = np.arange(len(x)) / SR
    x = np.tanh(x * 1.2) + .14 * np.sin(2 * np.pi * f * t) * np.exp(-t * 2) * ease(t / .004)
    finger = shape(hiss(len(x)), both(hp(400), lp(2600))) * np.exp(-t * 140) * .09
    return shape(x + finger, both(hp(34), bump(120, .8, 2), bump(760, .7, 3), lp(2900))) * (1 - ease((t - d) / .07)) * v


@once
def skin(m, v=.6, kind='open'):
    """Bongo or conga. kind: open rings, tip is a finger, slap cracks."""
    f = hz(m)
    long, crack = dict(open=(.26, .30), tip=(.05, .22), slap=(.06, 1.0))[kind]
    t = sec(.42)
    bend = f * (1 + .05 * np.exp(-t * 45))
    p = 2 * np.pi * np.cumsum(bend) / SR
    head = sum(g * np.sin(p * r) * np.exp(-6.9 * t / (long * q)) for r, g, q in ((1, 1, 1), (1.594, .45, .6), (2.136, .30, .45), (2.65, .18, .3)))
    hand = shape(hiss(len(t)), both(hp(600), bump(1900, .7, 6), lp(7500))) * np.exp(-t * 130) * crack
    return (head * .42 + hand * .5) * ease(t / .0009) * v


@once
def box(v=.7):
    """The low middle of a cajon."""
    t = sec(.34)
    p = 2 * np.pi * (66 * t + 1.1 * (1 - np.exp(-42 * t)))
    return (np.sin(p) * np.exp(-t * 15) * .85 + np.sin(p * 2.3) * np.exp(-t * 30) * .25 + shape(hiss(len(t)), both(hp(200), lp(2400))) * np.exp(-t * 110) * .35) * ease(t / .001) * v


@once
def deep(v=.7):
    """The four to the floor: short and round, no click to speak of."""
    t = sec(.42)
    p = 2 * np.pi * (47 * t + 1.9 * (1 - np.exp(-36 * t)))
    return (np.tanh(1.5 * np.sin(p) * np.exp(-t * 7.5)) * .72 + shape(hiss(len(t)), both(hp(900), lp(4500))) * np.exp(-t * 260) * .14) * ease(t / .0012) * (1 - ease((t - .34) / .08)) * v


@once
def rubber(m, d=.3, v=.7):
    """The bass of the beach version: one saw, one sine below, a filter that closes like a mouth."""
    t = sec(d + .06)
    f = hz(m)
    saw = _bow(np.full(len(t), f), np.zeros(len(t)))
    square = np.tanh(6 * np.sin(2 * np.pi * f * t))
    x = sweep(saw * .6 + square * .3, 170 + (520 + 900 * v) * np.exp(-t * 11), 1.5, 0) + .55 * np.sin(2 * np.pi * f * t)
    return np.tanh(x * 1.1) * ease(t / .003) * (1 - ease((t - d) / .05)) * v * .6


@once
def rhodes(m, d=.6, v=.5):
    """A hammer, a small rod, a pickup: soft it is a bell in wool, hard it barks."""
    t = sec(d + .16)
    f = hz(m)
    p = 2 * np.pi * f * t
    bark = (.35 + 1.9 * v) * np.exp(-t * (2.2 + f / 300))
    rod = np.sin(p * 7.03) * np.exp(-t * 16) * .10 * v
    x = np.sin(p + bark * np.sin(p + .3)) * np.exp(-t * (.9 + f / 900)) + rod
    return x * ease(t / .0022) * (1 - ease((t - d) / .14)) * v * .34


@once
def wooden(m, v=.5):
    """A marimba bar: the note and its fourth harmonic over a tube."""
    return modal(hz(m), ((1, 1, .55), (1.002, .4, .5), (3.93, .28 * v + .06, .12), (9.6, .10 * v, .04)), .7, .20 * v, 1500, .0010) * v * .36


def pad(notes, d, v=.5, dark=900, rise=.6, fall=.8):
    """Warm saws that never quite agree, from a cupboard."""
    n = int((d + fall) * SR)
    t = np.arange(n) / SR
    y = np.zeros((2, n))
    for m in notes:
        for k in range(6):
            f = hz(m + R.normal(0, .07)) * (1 + .0018 * np.sin(2 * np.pi * R.uniform(.12, .5) * t + R.uniform(0, 6)))
            x = _bow(f, np.zeros(n)) * .5
            a = np.pi / 4 * (1 + (k / 5 * 2 - 1) * .85)
            y += np.stack([x * np.cos(a), x * np.sin(a)])
    corner = dark * (.55 + .45 * ease(t / max(rise, .01) / 1.6)) * (1 + .15 * np.sin(2 * np.pi * .21 * t))
    y = np.stack([sweep(c, corner, .7, 0) for c in y])
    return y * ease(t / rise) * (1 - ease((t - d) / fall)) * v / len(notes) ** .6 * .16


STOPS = ((1, 1.0), (2, .70), (3, .30), (4, .45), (6, .20), (8, .22))


def organ(notes, d, v=.6, pedal=()):
    """Pipes: each stop a rank of its own, a breath before the note stands, no two in perfect tune. pedal: notes that also sound an octave below."""
    release = .16
    n = int((d + release) * SR)
    t = np.arange(n) / SR
    y = np.zeros((2, n))
    ranks = [(m, r, g) for m in notes for r, g in STOPS] + [(m - 12, r, g) for m in pedal for r, g in ((1, 1.7), (2, .8), (3, .25))]
    for m, r, g in ranks:
        f = hz(m) * r * 2 ** (R.normal(0, 1.6) / 1200)
        if f > 9000:
            continue
        speak = .020 + 7.0 / f
        e = ease((t - R.uniform(0, .012)) / speak) * (1 - ease((t - d) / release))
        p = 2 * np.pi * f * t + R.uniform(0, 6)
        pipe = np.sin(p) + .34 * np.sin(2 * p + .4) + .16 * np.sin(3 * p + 1) + .07 * np.sin(4 * p)
        chiff = shape(hiss(min(n, 4800)), bp(f * 2, 4)) * np.hanning(min(n, 4800)) * .25
        pipe = pipe * e
        pipe[:len(chiff)] += chiff
        a = np.pi / 4 * (1 + R.uniform(-.9, .9))
        y += np.stack([pipe * np.cos(a), pipe * np.sin(a)]) * g * (200 / f) ** .18
    return y * v * .055


VOWELS = dict(ah=((700, 1.0), (1150, .62), (2650, .30), (3400, .20)), oo=((330, 1.0), (780, .26), (2400, .05), (3200, .03)))


def choir(notes, d, v=.5, vowel='ah', singers=6, rise=.12, fall=.35, swell=None):
    """People who sing one vowel: each with an own throat, an own vibrato and an own idea of the moment to begin."""
    n = int((d + fall) * SR)
    t = np.arange(n) / SR
    y = np.zeros((2, n))
    for m in notes:
        for _ in range(singers):
            late = abs(R.normal(0, .022))
            shake = R.uniform(14, 30) * ease((t - .25) / .5) * np.sin(2 * np.pi * R.uniform(5.0, 6.1) * t + R.uniform(0, 6))
            drift = np.interp(t, np.arange(0, d + fall + .3, .15), R.normal(0, 6, len(np.arange(0, d + fall + .3, .15))))
            f = hz(m) * 2 ** ((shake + drift + R.normal(0, 7) - 45 * np.exp(-np.maximum(t - late, 0) / .05)) / 1200)
            x = _bow(f, hiss(n) * .16) * ease((t - late) / rise) * (1 - ease((t - d + late) / fall))
            size = R.uniform(.94, 1.08) * (1.12 if m > 62 else 1)
            throat = lambda w: sum(g * np.exp(-(np.log2(w / (c * size)) / .17) ** 2) for c, g in VOWELS[vowel]) + .035
            a = np.pi / 4 * (1 + R.uniform(-.95, .95))
            x = shape(x, both(throat, hp(130), lp(5200, 1)))
            y += np.stack([x * np.cos(a), x * np.sin(a)])
    if swell is not None:
        y *= swell(np.clip(t / d, 0, 1))
    return y * v / (len(notes) * singers) ** .5 * .55
