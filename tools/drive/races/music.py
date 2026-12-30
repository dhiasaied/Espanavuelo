"""The music of the film of the races: a Catalan rumba in D minor over a breakbeat, 150 beats a minute, 24 pictures a beat. All of it is worked out here; the players are those of the other films (tools/score2_band.py, tools/score3_band.py).

    uv run --with numpy,scipy,numba,pillow tools/drive/races/music.py    writes work/races/music.npy, and music.wav to listen to
"""
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'tools'))
from score2_band import R, SR, _bow, both, bowed, brass, bump, clap, ease, hall, hat, hiss, hp, hz, lp, once, plate, ring, sec, shape, sweep, tap, timpani
from score3_band import Guitar, round_bass, skin
from score3_desk import Desk, echo, save, settle

BEAT = .4
END = 130
OUT = ROOT / 'work/races'
LOW = dict(Dm=(45, 50, 57, 62, 65), C=(48, 52, 55, 60, 64), Bb=(46, 53, 58, 62, 65), A=(45, 52, 55, 61, 64), D=(45, 50, 57, 62, 66), G=(43, 47, 50, 55, 59, 67))
HIGH = dict(Dm=(50, 57, 62, 65, 69), C=(48, 55, 60, 64, 67), Bb=(46, 53, 58, 62, 65, 70), A=(45, 52, 57, 61, 64, 69), D=(50, 57, 62, 66, 69), G=(43, 50, 55, 59, 62, 67))
BASS = dict(Dm=38, C=36, Bb=34, A=33, D=38, G=31)
FOUR = ('Dm', 'C', 'Bb', 'A')


@once
def thump(v=.9):
    """The kick: a skin that drops from a slap to 48 Hz."""
    t = sec(.30)
    p = 2 * np.pi * (48 * t + 3.4 * (1 - np.exp(-46 * t)))
    x = np.tanh(2.2 * np.sin(p) * np.exp(-t * 9.5)) * .82 + shape(hiss(len(t)), both(hp(1800), lp(9000))) * np.exp(-t * 320) * .30
    return x * ease(t / .0008) * (1 - ease((t - .24) / .06)) * v


@once
def snare(v=.8):
    """The backbeat: a tight skin, its wires, and hands on top."""
    t = sec(.26)
    skinny = (np.sin(2 * np.pi * (188 * t + .55 * (1 - np.exp(-60 * t)))) * np.exp(-t * 26) + .5 * np.sin(2 * np.pi * 331 * t) * np.exp(-t * 38)) * .62
    wires = shape(hiss(len(t)), both(hp(1300), bump(4200, 1, 5), lp(11000))) * (np.exp(-t * 24) * .42 + np.exp(-t * 170) * .5)
    return np.tanh((skinny + wires) * 1.5) * ease(t / .0007) * (1 - ease((t - .2) / .06)) * v * .8


@once
def reese(m, d, v=.8, bite=1.0):
    """Two saws that rub against each other over a sine, through a filter that snaps shut."""
    t = sec(d + .04)
    f = hz(m)
    x = sum(_bow(np.full(len(t), f * q), np.zeros(len(t))) for q in (.9945, 1.0055)) * .42
    x = sweep(x, 140 + (900 + 1500 * v) * bite * np.exp(-t * 9), 1.3, 0) + .75 * np.sin(2 * np.pi * f * t)
    return np.tanh(x * 1.5) * ease(t / .003) * (1 - ease((t - d) / .035)) * v * .55


@once
def spark(m, v=.6, open_=.5):
    """One step of the motor of the tune: a short bright saw."""
    t = sec(.13)
    f = hz(m)
    x = _bow(np.full(len(t), f), np.zeros(len(t))) + _bow(np.full(len(t), f * 1.006), np.zeros(len(t)))
    return sweep(x * .4, 350 + 5200 * open_ * np.exp(-t * 26), 1.6, 0) * ease(t / .002) * (1 - ease((t - .09) / .04)) * v * .5


def air(d, rising=True, v=.7):
    """Wind that opens towards a cut."""
    t = sec(d)
    u = t / d if rising else 1 - t / d
    y = np.stack([sweep(hiss(len(t)), 260 * 2 ** (5.2 * u ** 1.4), 1.0, 1) for _ in (0, 1)])
    return y * u ** 2.2 * v * .5


def siren(d, a, b, v=.4):
    """A tone that climbs under the wind."""
    t = sec(d)
    m = a + (b - a) * (t / d) ** 1.5
    x = sum(_bow(hz(m + c), np.zeros(len(t))) for c in (-.08, 0, .08)) / 3
    return sweep(x, 300 + 5000 * (t / d) ** 2, .9, 0) * (t / d) ** 1.6 * v * .5


@once
def boom(v=1.0):
    """The floor gives way: a sine that falls from 92 to 34 Hz."""
    t = sec(1.6)
    p = 2 * np.pi * np.cumsum(34 + 58 * np.exp(-t * 7)) / SR
    return (np.tanh(1.8 * np.sin(p)) * np.exp(-t * 2.6) * .7 + shape(hiss(len(t)), lp(900)) * np.exp(-t * 16) * .35) * ease(t / .002) * (1 - ease((t - 1.4) / .2)) * v


class Score:
    """The band. Places are beats of the film."""

    def __init__(self):
        self.d = Desk(END, BEAT)
        self.left, self.right = Guitar(self.d.seconds, 98, 31), Guitar(self.d.seconds, 104, 32)

    def hit(self, track, x, beat, gain=1.0, pan=0.0, loose=.0014):
        self.d.put(track, x, beat, gain * R.uniform(.94, 1.05), pan, R.normal(0, loose))

    def steps(self, a, b, table, play, unit=.25):
        """Goes from a to b in steps of `unit` beats and plays those that have a loudness in the table, which repeats."""
        for k in range(int(round((b - a) / unit))):
            g = table[k % len(table)]
            if g:
                play(a + k * unit, g, k % len(table))

    def beat(self, a, b, v=1.0, ghosts=True, hats=1.0, kick=(1, 0, 0, 0, 0, 0, .8, 0, 0, 0, .95, 0, 0, 0, 0, .45)):
        self.steps(a, b, kick, lambda t, g, k: self.hit('kick', thump(round(.9 * g, 1)), t, v, 0, 0))
        self.steps(a, b, (0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0), lambda t, g, k: (self.hit('snare', snare(.8), t, v, 0, 0), self.hit('palmes', clap(.8), t, .7 * v, -.15)))
        if ghosts:
            self.steps(a, b, (0, 0, 0, .3, 0, 0, 0, .45, 0, .5, 0, 0, 0, 0, .3, .5), lambda t, g, k: self.hit('snare', tap(round(g, 1)), t, .55 * v, .12))
        if hats:
            self.steps(a, b, (.8, .35, .9, .4, .7, .35, 1, .45), lambda t, g, k: self.hit('hats', hat(round(g, 1)), t, hats * v, .3))

    def palmes(self, a, b, v=.8):
        self.steps(a, b, (0, 0, 0, .9, 0, 0, 1, .4, 0, 0, .35, .9, 0, 0, 1, 0), lambda t, g, k: self.hit('palmes', clap(.7), t, v * g, -.42))
        self.steps(a, b, (.3, .4, .5, 0, .9, .4, 0, .45), lambda t, g, k: self.hit('palmes', clap(.6, 1), t, v * g * .8, .42))

    def bongos(self, a, b, v=.7):
        self.steps(a, b, (.8, 0, .4, .3, .5, 0, .45, .3, .8, 0, .4, 0, .9, 0, .5, .35), lambda t, g, k: self.hit('skins', skin(62 if k in (12, 14) else 69, round(g * v, 1), 'slap' if k in (0, 8) else 'open' if k in (4, 12) else 'tip'), t, 1, .5))

    def strum(self, a, b, chords, v=.75, bar=4, ring=.55):
        """The rumba stroke in eighths, one guitar in each ear."""
        name = lambda t: chords[int((t - a + 1e-6) // bar) % len(chords)]

        def first(t, g, k):
            at, c = t * BEAT + R.normal(0, .0015), LOW[name(t)]
            if k == 4:
                self.left.cover(at, .9 * v)
            elif k == 0:
                self.left.pluck(6 - len(c), c[0], at, min(1, v * 1.1), ring)
                self.left.strum(c[1:], at + .004, v * .8, ring=ring)
            else:
                self.left.strum(c, at, v * g, up=k in (1, 2, 5, 7), ring=ring * (1 if k in (3, 6) else .5), spread=.013)

        def second(t, g, k):
            at, c = t * BEAT + R.normal(0, .0015), HIGH[name(t)]
            if k in (4, 12):
                self.right.cover(at, .8 * v)
            else:
                self.right.strum(c, at, v * g, up=k % 2 == 1, ring=ring * (.9 if k in (3, 6, 11, 14) else .35), spread=.010)
        self.steps(a, b, (.8, .4, .5, .95, .9, .45, .95, .55), first, .5)
        self.steps(a, b, (0, 0, .5, .8, .8, 0, .9, .5, .6, 0, .5, .9, .8, .45, .9, .6), second, .5)

    def bass(self, a, b, chords, v=.85, bar=4, bite=1.0):
        name = lambda t: chords[int((t - a + 1e-6) // bar) % len(chords)]

        def play(t, g, k):
            m = BASS[name(t)]
            note = m + (12 if k in (6, 13) else 7 if k == 11 else 0)
            self.hit('bass', reese(note, {0: .26, 6: .10, 13: .09}.get(k, .14), round(v * g, 1), bite), t, 1, 0, 0)
        self.steps(a, b, (1, 0, 0, .8, 0, 0, .7, .75, 0, .8, 0, .75, 0, .7, .9, 0), play)

    def arp(self, a, b, chords, v=.5, bar=4, opens=(.2, .8)):
        for k in range(int(round((b - a) * 4))):
            t = a + k / 4
            c = HIGH[chords[int((t - a + 1e-6) // bar) % len(chords)]][-4:]
            u = opens[0] + (opens[1] - opens[0]) * (t - a) / (b - a)
            self.hit('arp', spark(c[(0, 2, 1, 3, 2, 0, 3, 1)[k % 8]] + 12, round(v * (1 if k % 4 == 0 else .75), 2), round(u, 1)), t, 1, .5 * (-1) ** k, 0)

    def bow(self, t, m, beats, v=.7, pan=0.0, **how):
        self.d.put('strings', bowed(m, beats * BEAT, v, **how), t, 1, pan)

    TUNE = ((0, 74, 1.4), (1.5, 76, .45), (2, 77, 1.9), (4, 76, 1.4), (5.5, 74, .45), (6, 72, 1.9), (8, 74, 1.4), (9.5, 72, .45), (10, 70, 1.4), (11.5, 69, .45), (12, 73, 1.9), (14, 76, 1.9))

    def tune(self, a, b, v=.8):
        for at, m, d in self.TUNE:
            if a + at < b:
                self.bow(a + at, m, d * .97, v, -.25, attack=.03, release=.12)
                self.bow(a + at, m - 12, d * .97, v * .8, .25, attack=.03, release=.12)
                self.right.pluck(5, m, (a + at) * BEAT, .9)

    def stabs(self, a, places, v=.5):
        for t, notes, d in places:
            for m in notes:
                self.d.put('brass', brass([(0, m, d, .9)], BEAT, edge=.86), a + t, v, .35 if m > 66 else -.2)

    def crash(self, t, v=.9, low=True):
        self.d.put('cymbals', plate(2.4, v), t)
        if low:
            self.d.put('drums', boom(.8), t, .8)

    def write(self):
        self.stare()
        self.hinge()
        self.race()
        self.trip()
        self.pond()
        self.last()
        self.won()
        self.card()
        self.d.put('guitar', self.left.sound(), 0, 1, -.45)
        self.d.put('guitar', self.right.sound(), 0, 1, .45)

    def stare(self):
        """Two cars at a red light: a drone, a heart, one guitar that says little. Room for the voices."""
        self.d.put('drums', boom(.9), 0, .9)
        for m, pan in ((38, .2), (45, -.2), (50, .1)):
            self.d.put('strings', bowed(m, 32.6 * BEAT, .6, attack=1.2, release=.06, swell=lambda u: .45 + .4 * u), 0, .8, pan)
        for t in range(2, 33, 2):
            v = .55 + .010 * t
            self.hit('drums', timpani(38, round(v, 1)), t, .7, 0, 0)
            self.hit('drums', timpani(38, .4), t + .5, .55, 0, 0)
        for t, m, v in ((4, 62, .8), (4.75, 65, .6), (5.5, 64, .6), (8, 62, .8), (8.75, 69, .7), (10, 70, .8), (10.75, 69, .6), (20, 62, .5), (20.75, 61, .5), (25, 57, .5), (31, 62, .7), (31.75, 65, .8), (32.5, 64, .8)):
            self.left.pluck(4, m, t * BEAT, v, 1.2)
        for t in (8, 10, 12, 25, 31, 32):
            self.hit('palmes', clap(.6, 1), t, .55, .3)
        self.left.cover(12 * BEAT, .8)
        self.d.bed('rise', air(1.9 * BEAT, True, .7), 31.1)

    def hinge(self):
        """Red, amber: nothing but a tone that climbs, and a roll in the last beat."""
        self.d.put('drums', boom(1.0), 33, .8)
        self.d.put('drums', boom(1.0), 36, .9)
        self.d.bed('rise', siren(5.9 * BEAT, 45, 81, .30), 33.05)
        self.d.bed('rise', air(5.9 * BEAT, True, .55), 33.05)
        for k in range(12):
            self.hit('snare', tap(round(.25 + .05 * k, 1)), 37.5 + k / 8, .35 + .045 * k)

    def race(self):
        """The light is green: everybody."""
        self.crash(39, 1.0)
        self.beat(39, 80)
        self.strum(39, 79.9, FOUR, .85)
        self.bass(39, 80, FOUR)
        self.palmes(39, 55, .75)
        self.palmes(63, 80, .8)
        self.bongos(45, 80, .7)
        self.arp(45, 80, FOUR, .42, opens=(.2, .9))
        self.stabs(39, ((0, (62, 65, 69), .4), (3.5, (60, 64, 67), .4), (8, (58, 62, 65), .4), (11.5, (57, 61, 64), .4)), .45)
        self.tune(55, 71, .8)
        for t in (55, 63, 71):
            self.crash(t, .75, False)
        self.stabs(71, ((0, (62, 65, 69), .4), (1.5, (62, 65, 69), .3), (4, (60, 64, 67), .4), (5.5, (60, 64, 67), .3)), .5)
        for k in range(8):
            self.hit('snare', snare(round(.4 + .07 * k, 1)), 78 + k / 4, .8, 0, 0)
        self.d.bed('rise', siren(4.8 * BEAT, 57, 82, .3), 75.1)

    def trip(self):
        """Tristan sees the bend: the band falls down the stairs and is gone."""
        self.crash(80, .9)
        for k, m in enumerate((74, 73, 70, 69, 65, 64, 62, 61, 57, 53, 50, 45)):
            self.right.pluck(5 - k // 3, m, (80 + k * .22 + .010 * k * k) * BEAT, .95, .8)
        for k in range(9):
            t = 80.5 + k * .30 + .022 * k * k
            self.hit('snare' if k % 2 else 'kick', snare(.7) if k % 2 else thump(.9), t, .8 - .05 * k)
        self.d.put('strings', bowed(81, 9.0 * BEAT, .55, attack=.5, release=.05, tremolo=13, swell=lambda u: .3 + .7 * u), 80, .6, -.2)
        self.d.put('strings', bowed(76, 9.0 * BEAT, .5, attack=.5, release=.05, tremolo=13, swell=lambda u: .3 + .7 * u), 80, .6, .2)

    def pond(self):
        """Only water; after his line two dry strokes, as if somebody shrugged."""
        self.right.strum(HIGH['A'], 103.0 * BEAT, .55, ring=.25)
        self.right.strum(HIGH['Dm'], 103.5 * BEAT, .8, ring=.25)
        self.right.cover(103.85 * BEAT, .8)
        self.hit('palmes', clap(.7), 103.0, .5)
        self.hit('palmes', clap(.8), 103.5, .7)

    def last(self):
        """The guitar starts again under her smile, then the boost, to the line."""
        self.palmes(104, 107, .6)
        self.strum(104, 107, ('Dm',), .7)
        self.d.bed('rise', air(2.8 * BEAT, True, .8), 104.1)
        for k in range(8):
            self.hit('snare', tap(round(.4 + .07 * k, 1)), 105 + k / 4, .8)
        self.crash(107, 1.0)
        self.beat(107, 113.5, 1.05)
        self.strum(107, 113.5, ('Dm', 'Bb', 'A'), .95, bar=3)
        self.bass(107, 113.5, ('Dm', 'Bb', 'A'), .95, bar=3, bite=1.3)
        self.palmes(107, 113.5, .85)
        self.bongos(107, 113.5, .8)
        self.arp(107, 113.5, ('Dm', 'Bb', 'A'), .5, bar=3, opens=(.5, 1.0))
        self.stabs(107, ((0, (62, 65, 69, 74), .5), (1.5, (62, 65, 69, 74), .3), (3, (58, 62, 65, 70), .5), (4.5, (58, 62, 65, 70), .3), (6, (57, 61, 64, 69), .7)), .45)
        for k in range(6):
            self.hit('snare', snare(round(.45 + .08 * k, 1)), 112.5 + k / 4, .75, 0, 0)

    def won(self):
        """Over the line, in the major."""
        self.crash(114, 1.0)
        self.stabs(114, ((0, (62, 66, 69, 74), 1.6), (2, (62, 66, 69, 74), .4), (3, (59, 62, 67, 74), .4), (3.5, (59, 62, 67, 74), 1.2)), .5)
        self.beat(114, 118.75, .8, ghosts=False, kick=(1, 0, 0, 0, 0, 0, .8, 0))
        self.strum(114, 118.9, ('D', 'G'), .8, bar=3)
        self.bass(114, 118.9, ('D', 'G'), .8, bar=3)
        self.palmes(114, 118.9, .8)

    def card(self):
        """One chord that rings."""
        self.crash(119, .9)
        self.left.strum(LOW['D'], 119 * BEAT, .9, spread=.05, ring=1.3)
        self.right.strum(HIGH['D'], 119 * BEAT + .02, .8, spread=.05, ring=1.3)
        self.d.put('bass', round_bass(38, 2.0, .9), 119)
        for m, pan in ((50, .3), (57, .2), (62, 0), (66, -.2), (69, -.3), (74, -.3)):
            self.d.put('strings', bowed(m, 6.5 * BEAT, .7, attack=.05, release=1.5, swell=lambda u: 1 - .55 * u), 119, .9, pan)
        for k, m in enumerate((62, 66, 69, 74, 78)):
            self.right.pluck(1 + k, m, (121.5 + k * .25) * BEAT, .6, 1.3)
        for t, g in ((120.5, .6), (121, .8), (122.5, .5), (123, .7)):
            self.hit('palmes', clap(.7), t, g * .8, -.3)
        self.left.strum(LOW['D'], 125 * BEAT, .8, spread=.03, ring=1.4)
        self.d.put('drums', timpani(38, .7), 125, .8)
        self.hit('palmes', clap(.8), 125, .8)

    LEVEL = dict(kick=-19.5, snare=-20, hats=-31, palmes=-25, skins=-28, guitar=-19.5, bass=-20, arp=-27, strings=-23.5, brass=-23, cymbals=-27, drums=-21, rise=-26)

    def mix(self):
        """Every track at its own loudness, out of the way of the kick, in one room."""
        d = self.d
        tracks = {k: settle(v, self.LEVEL[k]) for k, v in d.tracks.items()}
        kicks = np.zeros(d.size)
        env = np.abs(tracks['kick']).max(0)
        kicks = np.maximum.reduceat(env, np.arange(0, d.size, 240)) / (env.max() + 1e-9)
        held, out = 0.0, np.zeros(len(kicks))
        for i, v in enumerate(kicks):
            held = max(v, held * .972)
            out[i] = held
        duck = 1 - np.interp(np.arange(d.size), np.arange(len(out)) * 240, out)
        for k, most in dict(bass=.75, strings=.35, arp=.45, guitar=.22, brass=.15).items():
            tracks[k] = tracks[k] * (1 - most + most * duck)
        tracks['arp'] = tracks['arp'] + echo(tracks['arp'], .3, .4, 3)
        room = hall((11, 18, 6), (.9, .8, .6, .35), tail=.9, seed=4)
        sends = dict(snare=.16, palmes=.24, skins=.18, guitar=.16, strings=.32, brass=.26, cymbals=.1, drums=.1)
        wet = ring(sum(tracks[k] * g for k, g in sends.items()), room)
        whole = sum(tracks.values()) + shape(wet, hp(180))
        whole = shape(whole, both(hp(30, 2), bump(300, 1.0, -1.2), bump(9000, 1.2, 1.5)))
        return np.tanh(whole * 1.6) / 1.6


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    score = Score()
    score.write()
    music = score.mix()
    save(music / max(1, np.abs(music).max() / .97), str(OUT / 'music.wav'))
    np.save(OUT / 'music.npy', music.astype(np.float32))
