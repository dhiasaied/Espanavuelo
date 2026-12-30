"""The grand part of the Norrsken film: one note A over the sea, a new chord and a new colour under it with every cut, the peak at the cross, then the fall to the front door.

The note that never moves is the note of the beep at the gate.
"""
import numpy as np
from score2_band import R, bowed, brass, drum, harp, pizz, plate, roll, spicc, timpani
from score3_band import choir, organ

RUNS = (
    (86, 84, 83, 81, 79, 78, 76, 74, 72, 71, 69, 67, 66, 64, 62, 61),
    (84, 82, 81, 79, 77, 76, 74, 72, 70, 69, 67, 65, 64, 62, 60, 59),
    (82, 81, 79, 77, 76, 74, 73, 70, 69, 67, 65, 64, 62, 61, 58, 57),
)
LANDINGS = ((36, 43, 48, 55, 60, 64, 69, 72), (34, 41, 46, 53, 58, 62, 65, 69))


class Morning:
    def __init__(self, desk, table):
        self.desk, self.table, self.B = desk, table, table.beat

    def bow(self, beat, m, beats, v=.6, pan=0.0, **how):
        self.desk.put('high' if m >= 55 else 'low', bowed(m, beats * self.B, v, **how), beat, 1, pan)

    def horn(self, beat, notes, v=1.0):
        for pan in (-.45, -.2):
            self.desk.put('horns', brass(notes, self.B, edge=.72, vib=5, breath=.03), beat, v * .22, pan, R.uniform(0, .01))

    def bones(self, beat, chord, beats, v=.8):
        """Trombones and tuba."""
        for k, m in enumerate(chord):
            self.desk.put('bones', brass([(0, m, beats, v)], self.B, edge=.80, vib=3, breath=.03, scoop=.4), beat, .24, -.35 + .7 * k / max(1, len(chord) - 1), R.uniform(0, .008))

    def strike(self, beat, m, v=.8):
        self.desk.put('drums', drum(v), beat)
        self.desk.put('drums', timpani(m, round(v, 1)), beat, .8, -.2)

    def play(self):
        self.sea()
        self.batllo()
        self.guell()
        self.inside()
        self.pedrera()
        self.sagrada()
        self.zoom()

    def sea(self):
        a, n = self.table.start('sea'), self.table.by['sea']['beats']
        for m, v in ((81, .55), (93, .22), (69, .40)):
            self.bow(a, m, n - .02, v, attack=.9, release=.10, swell=lambda u: .30 + .8 * u)
        for m, v in ((38, .7), (45, .5), (50, .4)):
            self.bow(a + .5, m, n - .52, v, attack=.8, release=.10, swell=lambda u: .35 + .75 * u)
        self.horn(a + n - 1.5, [(0, 50, .74, .5), (.75, 57, .72, .7)])
        self.desk.put('cymbals', plate(.3, .5, swell=1.4 * self.B), a + n - 1.4, .7)

    def batllo(self):
        """Wood and wire: low strings, and a harp that goes up the front like its waves."""
        a, n = self.table.start('batllo'), self.table.by['batllo']['beats']
        self.strike(a, 46, .6)
        for m, v in ((34, .8), (41, .7), (46, .7), (50, .6), (53, .6), (62, .6), (65, .6), (69, .6), (74, .5), (81, .5)):
            self.bow(a, m, n - .04, v, (m % 5 - 2) / 5, attack=.05, release=.10, swell=lambda u: .7 + .45 * u)
        for k, m in enumerate((46, 53, 57, 62, 65, 69, 74, 77, 81, 77, 81, 86, 89, 93)):
            if k / 8 < n:
                self.desk.put('harp', harp(m, .8), a + k / 8, 1, -.5 + k * .07)

    def guell(self):
        """Broken tiles: plucked strings in small bright pieces, horns behind them."""
        a, n = self.table.start('guell'), self.table.by['guell']['beats']
        self.strike(a, 45, .6)
        for m, v in ((45, .8), (53, .6), (60, .5), (77, .55), (84, .5), (81, .5)):
            self.bow(a, m, n - .04, v, (m % 5 - 2) / 5, attack=.05, release=.10, swell=lambda u: .7 + .45 * u)
        for m in (53, 57, 60, 65):
            self.horn(a, [(0, m, n - .05, .75)], .8)
        for k in range(int(n * 4)):
            for m in ((77, 72), (81, 69), (84, 77), (81, 72))[k % 4]:
                self.desk.put('plucked', pizz(m, .7), a + k / 4, 1, (-1) ** k * .5)

    def inside(self):
        """The whole nave sings one chord: pipes, throats, strings, from the crypt to the vault."""
        a = self.table.cue('inside', 'chord')
        n = self.table.end('inside') - a
        self.strike(a, 45, 1)
        self.desk.put('organ', organ((45, 52, 57, 61, 64, 69, 73, 76, 81), n * self.B - .03, .9, pedal=(45, 52)), a)
        self.desk.put('choir', choir((45, 52, 57, 61, 64, 69, 73, 76), n * self.B - .03, .8, swell=lambda u: .75 + .4 * u), a)
        for m, v in ((33, .9), (45, .8), (64, .5), (69, .5), (73, .5), (76, .5), (81, .55), (88, .4)):
            self.bow(a, m, n - .06, v, (m % 5 - 2) / 5, attack=.10, release=.12, swell=lambda u: .6 + .6 * u)
        self.desk.put('cymbals', plate(2.4, .5), a, 1)
        for m in (57, 61, 64, 69, 73, 76, 81):
            self.desk.put('high', spicc(m, 1), a, 1.6, (m % 5 - 2) / 5)

    def pedrera(self):
        """The warriors on the roof: low brass, and on drums and horns the rhythm that the gate will beep later."""
        a, n = self.table.start('pedrera'), self.table.by['pedrera']['beats']
        for at, v in ((0, .9), (.75, .6), (1.5, .8)):
            if at < n:
                self.strike(a + at, 43, v)
        self.bones(a, (31, 38, 43, 50, 55, 59), n - .06, .9)
        self.horn(a, [(0, 69, .7, .9), (.75, 69, .7, .9), (1.5, 71, .48, 1.0)], 1.3)
        for m, v in ((43, .8), (62, .6), (66, .6), (71, .6), (81, .6)):
            self.bow(a, m, n - .04, v, (m % 5 - 2) / 5, attack=.04, release=.10)

    def sagrada(self):
        """Up the towers; at the cross everybody."""
        a, top, end = self.table.start('sagrada'), self.table.cue('sagrada', 'cross'), self.table.end('sagrada')
        half = (top - a) / 2
        for beat, chord, low in ((a, (52, 55, 59, 62), 40), (a + half, (52, 57, 62, 64), 45)):
            self.strike(beat, low, .7)
            self.bones(beat, (low - 12, low, chord[0], chord[2]), half - .05, .8)
            for m in chord + (low,):
                self.bow(beat, m + (12 if m > 50 else 0), half, .6, (m % 5 - 2) / 5, attack=.04, release=.06, tremolo=11)
        climb = (62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81, 83, 85)
        steps = int(round((top - a) * 4))
        for k in range(steps):
            m = climb[max(0, len(climb) - steps + k)]
            for up, pan in ((0, -.4), (12, .3), (-12, .5)):
                self.desk.put('high', spicc(m + up, .7 + .02 * k), a + k / 4, .75, pan)
        self.horn(a, [(0, 71, half * .48, .8), (half * .5, 73, half * .48, .85), (half, 74, half * .48, .9), (half * 1.5, 76, half * .48, 1)], 1.2)
        self.desk.put('cymbals', plate(.2, .8, swell=1.6 * self.B), top - 1.6, .9)
        self.desk.put('drums', roll(1.0 * self.B, .5), top - 1, .8)
        hold = end - top + .35
        self.strike(top, 50, 1)
        self.strike(top, 38, 1)
        self.desk.put('cymbals', plate(3.0, 1), top, 1.1)
        self.bones(top, (26, 38, 45, 50, 57, 62), hold, 1)
        self.horn(top, [(0, 78, hold, 1)], 1.3)
        for m, pan in ((69, -.3), (74, .3), (81, 0)):
            self.desk.put('trumpets', brass([(0, m, hold, .95)], self.B, edge=.84), top, .28, pan)
        self.desk.put('organ', organ((50, 57, 62, 66, 69, 74), hold * self.B, .8, pedal=(38, 50)), top)
        self.desk.put('choir', choir((50, 57, 62, 66, 69, 74, 78), hold * self.B, .8), top)
        for m, v in ((38, .9), (50, .8), (62, .7), (66, .7), (69, .7), (74, .8), (78, .8), (81, .8), (86, .85), (90, .6), (93, .5)):
            self.bow(top, m, hold, v, (m % 5 - 2) / 5, attack=.02, release=.25)

    def zoom(self):
        """Over the edge and down: three runs, each lands a step lower, D, C, B flat. The A they all aim at does not come: it is the beep."""
        cue = lambda name: self.table.cue('zoom', name)
        tip, rush, end = cue('tip'), cue('rush'), cue('stop3')
        for m in (74, 81, 86, 93):
            self.bow(tip + .3, m, rush - tip - .42, .5, (m % 5 - 2) / 4, attack=.10, release=.05, tremolo=12, swell=lambda u: .4 + .9 * u)
        falls = ((rush, cue('stop1')), (cue('stop1') + .5, cue('stop2')), (cue('stop2') + .5, end))
        for part, ((a, b), notes) in enumerate(zip(falls, RUNS)):
            steps = int(round((b - a) * 8))
            self.strike(a, notes[-1] - 24, 1)
            self.desk.put('cymbals', plate(.9, .9), a, .9)
            for k in range(steps - 1):
                m, v, pan = notes[int(k * len(notes) / steps)], .55 + .4 * k / steps, .6 * np.cos(np.pi * k / steps)
                for up, g in ((0, 1), (-12, .9), (-24, .6)):
                    if m + up >= 43:
                        self.desk.put('high' if m + up >= 55 else 'low', spicc(m + up, v), a + k / 8, g * (1 if k else 2.2), pan)
            for k, m in enumerate((notes[0], notes[2], notes[4])):
                self.bow(a, m, b - a - .02, .8, -.5 + .5 * k, players=5, attack=.02, release=.03, bend=lambda u, k=k: -(11 + 2 * k) * u ** 1.7, swell=lambda u: .5 + .8 * u)
            self.desk.put('bones', brass([(0, notes[0] - 36, (b - a) * .5, .7), ((b - a) * .5, notes[-1] - 24, (b - a) * .5, 1)], self.B, edge=.82, vib=0, breath=.03), a, .26, .2)
            at, gap = a, .5
            while at < b - .05:
                self.desk.put('drums', drum(round(.4 + .5 * (at - a) / (b - a), 1), 58 - 6 * part), at, .7)
                gap = max(.125, gap * .82)
                at += gap
            self.desk.put('cymbals', plate(.12, .9, swell=(b - a) * self.B * .9), a + (b - a) * .1, .8)
            if b < end:
                self.strike(b, LANDINGS[part][0] + 12, .9)
                self.bones(b, LANDINGS[part][:4], .30, 1)
                for m in LANDINGS[part]:
                    self.desk.put('high' if m >= 55 else 'low', spicc(m, .9), b, 1.3)
                    self.bow(b, m, .22, .8, attack=.008, release=.12)
