"""The house is the band: what both versions of the groove share, and version A, a Catalan rumba played by Norrsken House.

The tune begins with the beep of the gate, and the gate has one note only. It beeps the first notes, everybody else finishes the sentence.
"""
import numpy as np
from score2_band import R, bowed, brass, clap, drum, ease, plate, timpani
from score3_band import CHORDS, Guitar, box, round_bass, skin
from score3_house import GATE, arrive, beep, cup, drop, grind, knock, printer, spacebar, steam, tray, tread

SAY = ((0, 69, .60), (.75, 69, .60), (1.5, 71, .24), (1.75, 69, .62), (2.5, 66, .45), (3, 63, .45), (3.5, 66, .45))
ANSWER = ((4, 71, .60), (4.75, 71, .60), (5.5, 73, .24), (5.75, 71, .62), (6.5, 69, .45), (7, 73, .45), (7.5, 76, .45))


class House:
    """One player for each thing in the house. Subclasses write the music."""

    swing = .010

    def __init__(self, desk, table, talk=None):
        self.desk, self.table, self.B, self.talk = desk, table, table.beat, talk or {}
        self.guitars = {side: Guitar(desk.seconds, *made) for side, made in dict(left=(98, 31), right=(104, 32)).items()}

    def when(self, beat):
        """The second of a beat in the pocket: every second sixteenth a little late, nobody a machine."""
        return beat * self.B + self.lag(beat)

    def lag(self, beat):
        sixteenth = round(beat * 4)
        return (self.swing if sixteenth % 2 else 0) + R.normal(0, .0016)

    def hit(self, track, sound, beat, gain=1.0, pan=0.0):
        self.desk.put(track, sound, beat, gain * R.uniform(.92, 1.06), pan, self.lag(beat))

    def pattern(self, a, b, phase, table, play):
        """Goes through the sixteenths from a to b. table: loudness by sixteenth, repeated; phase: the beat where the table begins."""
        for k in range(int(round((b - a) * 4))):
            beat = a + k / 4
            step = int(round((beat - phase) * 4)) % len(table)
            if table[step]:
                play(beat, table[step], step)

    def gate(self, beat, v=.6, gain=1.0, d=.11):
        self.desk.put('beep', beep(GATE, d, v), beat, gain)

    def finish(self):
        """Lays the guitars down when all is written."""
        for side, pan in (('left', -.42), ('right', .42)):
            sound = self.guitars[side].sound()
            if sound.any():
                self.desk.put('guitar', sound, 0, 1, pan)

    def bow(self, beat, m, beats, v=.6, pan=0.0, **how):
        self.desk.put('high' if m >= 55 else 'low', bowed(m, beats * self.B, v, **how), beat, 1, pan)

    def sing(self, start, notes, v=.7):
        """Strings with the tune, in two octaves."""
        for at, m, d in notes:
            for octave, g, pan in ((12, 1, -.3), (0, .8, .05)):
                self.bow(start + at, m + octave, d * .96, v * g, pan, attack=.025, release=.10)

    def rain(self, a, b, notes):
        """Drops in the gaps of the tune, from ear to ear. notes: the four of a chord for a beat."""
        for k in range(int((b - a) * 4)):
            place = (1, 2, 5, 7).index(k % 8) if k % 8 in (1, 2, 5, 7) else None
            if place is not None:
                self.hit('drops', drop(notes(a + k / 4)[place], .7), a + k / 4, 1, .6 * (-1) ** place)

    def play(self):
        """Every section between the beep at the gate and the beep at the end. Nothing here knows a time by heart: all come from the table or from the voices."""
        cue, start, end = self.table.cue, self.table.start, self.table.end
        self.enter(cue('card', 'beep'), start('fika'))
        self.coffee(start('fika'), end('fika'), self.talk['f1'][0] / self.B, self.talk['f1'][1] / self.B)
        self.climb(start('up'), end('up'), cue('up', 'sign'))
        self.ask(start('interview'), round(self.talk['n2'][1] / self.B * 4) / 4)
        self.hired(cue('interview', 'hired'), cue('interview', 'mug'), cue('interview', 'stop'), start('spa'))
        self.whole(start('roof'), start('end'), cue('end', 'name'), cue('roof', 'lift'))
        middle, close = sorted((cue('end', 'address'), cue('end', 'under')))
        self.calm(cue('end', 'name'), middle, close, cue('end', 'beep'))
        self.finish()


class Rumba(House):
    """A. Two guitars with the ventilador, thumb bass, palmes, bongos, and the house in every gap."""

    CHANGES = (('D', 38, 45), ('B7', 35, 42), ('Em', 40, 47), ('A7', 33, 40))
    WATER = dict(D=(86, 90, 93, 98), B7=(87, 90, 93, 99), Em=(88, 91, 95, 98), A7=(85, 88, 91, 97))
    BARRE = dict(D=(50, 57, 62, 66, 69), B7=(47, 54, 57, 63, 66), Em=(52, 59, 64, 67, 71), A7=(45, 52, 55, 61, 64, 69), G=(43, 50, 55, 59, 62, 67), Gs=(44, 50, 53, 59, 65))

    def harmony(self, beat, phase):
        return self.CHANGES[int((beat - phase + 1e-6) // 2) % 4]

    def fan(self, a, b, phase, v=.7, sides=('left', 'right'), short=1.0, chords=None):
        """The ventilador: thumb, brush, brush, stroke, slap, brush, stroke, brush."""
        left, right = self.guitars['left'], self.guitars['right']
        chord_at = chords or (lambda beat: self.harmony(beat, phase)[0])

        def first(beat, g, step):
            at, chord, f = self.when(beat), CHORDS[chord_at(beat)], v * g
            if step == 0:
                left.pluck(6 - len(chord), chord[0], at, min(1, f * 1.15), short)
                left.strum(chord[1:], at + .004, f * .7, ring=short * .8)
            elif step == 4:
                left.cover(at, min(1, f * 1.1))
            else:
                left.strum(chord, at, f, up=step in (1, 2, 5, 7), ring=short if step in (3, 6) else short * .35)

        def second(beat, g, step):
            at, chord, f = self.when(beat), self.BARRE[chord_at(beat)], v * g
            if step in (4, 12):
                right.cover(at, f)
            else:
                right.strum(chord, at, f, up=step % 4 in (1, 3), ring=short * (.9 if step in (3, 6, 11, 14) else .3), spread=.012)
        if 'left' in sides:
            self.pattern(a, b, phase, (.75, .34, .45, .95, .85, .40, .90, .50), first)
        if 'right' in sides:
            self.pattern(a, b, phase, (0, 0, .5, .8, .7, 0, .8, .45, .5, 0, .45, .85, .7, .4, .8, .5), second)

    def thumb(self, a, b, phase, v=.8):
        """The bass holds the three long steps of the clave: root, fifth, and the way to the next chord."""
        def play(beat, g, step):
            name, root, fifth = self.harmony(beat, phase)
            after = self.harmony(beat + 1, phase)[1]
            m = root if step == 0 else after + (2 if after < root else -1) if step == 7 else fifth
            self.hit('bass', round_bass(m, {0: .40, 3: .36, 6: .15, 7: .12}[step], round(v * g, 1)), beat)
        self.pattern(a, b, phase, (1, 0, 0, .8, 0, 0, .75, .65), play)

    def palmes(self, a, b, phase, v=.7, bright=1.0):
        self.pattern(a, b, phase, (0, 0, 0, .9, 0, 0, 1, .45, 0, 0, .35, .9, 0, 0, 1, 0), lambda beat, g, step: bright and self.hit('palmes', clap(.7), beat, v * g * bright, -.30))
        self.pattern(a, b, phase, (.30, .45, .5, 0, .9, .4, 0, .4), lambda beat, g, step: self.hit('palmes', clap(.6, 1), beat, v * g * .8, .32))

    def bongos(self, a, b, phase, v=.6):
        self.pattern(a, b, phase, (.8, 0, .35, .25, .5, 0, .4, .25, .75, 0, .35, 0, .3, 0, .4, .3), lambda beat, g, step: self.hit('skins', skin(69, round(v * g, 1), 'slap' if step == 0 else 'tip' if step % 4 else 'open'), beat, 1, .38))
        self.pattern(a, b, phase, (0,) * 12 + (.9, 0, .55, 0), lambda beat, g, step: self.hit('skins', skin(62, round(v * g, 1)), beat, 1, .55))

    def kit(self, a, b, phase, v=.7, who='steps knock keys cups steam grinder'):
        """The house keeps time: shoes on the stairs, the filter on its drawer, a laptop, cups, steam, the grinder as a guiro."""
        if 'steps' in who:
            self.pattern(a, b, phase, (.95, 0, 0, .45, 0, 0, .65, 0), lambda beat, g, step: (self.hit('steps', tread(round(g, 1)), beat, v), self.hit('kick', box(round(g, 1)), beat, v)))
        if 'knock' in who:
            self.pattern(a, b, phase, (0, 0, 0, 0, .9, 0, 0, 0, 0, 0, 0, 0, .9, 0, 0, .3), lambda beat, g, step: self.hit('knock', knock(round(g, 1)), beat, v, .1))
        if 'keys' in who:
            self.pattern(a, b, phase, (.55, .3, .45, .35, .6, .25, .5, .4), lambda beat, g, step: self.hit('keys', spacebar(.6) if step == 4 else tray(round(g, 1)), beat, v * g, .15 + .12 * (step % 3)))
        if 'cups' in who:
            self.pattern(a, b, phase, (0,) * 10 + (.9, 0, .8, 0, 0, .35), lambda beat, g, step: self.hit('cups', cup(98 if step == 10 else 93, round(g, 1), 0), beat, v, -.5))
        if 'steam' in who:
            self.pattern(a, b, phase, (0, 0, .5, 0, 0, 0, .8, 0), lambda beat, g, step: self.hit('steam', steam(.10 if step == 2 else .17, round(g, 1)), beat, v, -.2))
        if 'grinder' in who:
            self.pattern(a, b, phase, (.8, 0, 0, 0, .55, 0, .6, 0), lambda beat, g, step: self.hit('grinder', grind(.30 if step == 0 else .075, round(g, 1)), beat, v, .5))

    def enter(self, a, b):
        """The first beep alone. The second gets an answer from the desk, the third from the hands, then the door of the cafe is open."""
        self.gate(a, .8, 1.35, .15)
        self.gate(a + .75, .6)
        self.hit('keys', spacebar(.7), a + .75, 1, .2)
        self.hit('steps', tread(.6), a + .75, .8)
        self.gate(a + 1.5, .6)
        self.hit('palmes', clap(.7), a + 1.5, .7, -.2)
        self.hit('steps', tread(.8), a + 1.5, 1)
        for k, v in ((1, .5), (1.25, .5), (1.75, .7)):
            self.hit('keys', tray(v), a + k, 1, .25)
        self.guitars['left'].cover(self.when(a + 1.5), .7)
        self.guitars['left'].strum(CHORDS['A7'], self.when(b - .25), .8, up=True, ring=.4)
        self.hit('bass', round_bass(37, .13, .8), b - .25)

    def coffee(self, a, b, speaks, silent):
        """The groove opens on the cut and makes itself small when Ondina speaks."""
        full = np.floor(speaks * 4) / 4
        quiet = min(b, np.ceil(silent * 4) / 4)
        self.desk.put('cymbals', plate(1.6, .5), a, .5)
        self.fan(a, full, a, .85)
        self.kit(a, full, a, .9)
        self.palmes(a, full, a, .9)
        self.thumb(a, full, a, .9)
        for at in (0, .75):
            self.gate(a + at)
        for at, m, d in SAY[:4]:
            self.guitars['right'].pluck(5, m, self.when(a + at), .9)
            self.guitars['right'].pluck(4, m - 12, self.when(a + at), .7)
        self.fan(full, quiet, a, .42, ('left',), .30)
        self.kit(full, quiet, a, .38, 'steps keys knock')
        self.palmes(full, quiet, a, .30, 0)
        self.thumb(full, quiet, a, .7)
        if quiet < b:
            self.fan(quiet, b, a, .8)
            self.kit(quiet, b, a, .8)
            self.palmes(quiet, b, a, .8)
            self.thumb(quiet, b, a, .8)

    def climb(self, a, b, sign):
        """Up the stairs: with every beat the bass goes up one, shoes on the beat, and the lift is there first."""
        chords = ('G', 'Gs', 'A7')
        beats = int(round(b - a))
        name = lambda beat: chords[min(2, int((beat - a) * 3 / beats))]
        self.fan(a, b, a, .85, chords=name)
        self.palmes(a, b, a, .9)
        self.kit(a, b, a, .85, 'knock keys steam grinder cups')
        for k in range(beats * 2):
            m = 43 + min(2, k * 3 // (beats * 2))
            self.hit('steps', tread(.9 if k % 2 == 0 else .6), a + k / 2, 1.25, -.15 + .3 * (k % 2))
            self.hit('kick', box(.8 if k % 2 == 0 else .5), a + k / 2, .8)
            self.hit('bass', round_bass(m - (12 if k % 2 == 0 and m > 43 else 0), .22, .8), a + k / 2)
        for k, m in enumerate((69, 71, 73, 74, 76, 79)):
            self.guitars['right'].pluck(5, m, self.when(b - 1.5 + k / 4), .8, .4)
        self.desk.put('lift', arrive(81, .8), sign, 1, .2)
        self.desk.put('lift', arrive(88, .5), sign, .6, .2)
        for k, m in enumerate((57, 57, 61, 64)):
            self.hit('printer', printer(m, .10, .7), b - 1 + k / 4, 1, .5)

    BASS_SAYS = ((0, 38, .42), (.75, 45, .42), (1.5, 47, .13), (1.75, 45, .40), (2.5, 42, .25), (3, 39, .25), (3.5, 35, .22), (4, 40, .42), (4.75, 47, .42), (5.5, 49, .13), (5.75, 47, .40), (6.5, 45, .25), (7, 37, .25), (7.5, 40, .22))

    def ask(self, a, stop):
        """Only the bass. It hums the tune to itself, for nobody else knows it yet, and shuts up when the question is asked."""
        length = stop - a
        for bar in range(int(length // 8) + 1):
            for at, m, d in self.BASS_SAYS:
                if bar * 8 + at < length - .2:
                    self.hit('bass', round_bass(m, d, .7), a + bar * 8 + at)
        self.pattern(a, stop, a, (0, 0, 0, 0, .5, 0, 0, 0), lambda beat, g, step: self.hit('palmes', clap(.4, 1), beat, g * .30, .3))

    def hired(self, a, mug, joke, splash):
        """Bring the band back on the hire and stop it as the mug comes to rest."""
        bar = np.ceil(a)
        self.guitars['left'].strum(CHORDS['D'], a * self.B, .5, ring=.4)
        self.desk.put('bass', round_bass(38, .30, .6), a)
        self.desk.put('kick', box(.8), a)
        self.desk.put('palmes', clap(.6, 1), a, .6)
        for k, m in ((-.5, 33), (-.25, 37)):
            if bar + k > a + .2:
                self.hit('bass', round_bass(m, .13, .8), bar + k)
        self.fan(bar, mug, bar, .8)
        self.kit(bar, mug, bar, .8)
        self.palmes(bar, mug, bar, .8)
        self.thumb(bar, joke, bar, .75)
        self.fan(mug, joke, bar, .42, ('left',), .30)
        self.kit(mug, joke, bar, .38, 'steps keys knock')
        self.palmes(mug, joke, bar, .30, 0)
        self.guitars['left'].strum(CHORDS['D'], joke * self.B, .8, ring=.3)
        self.guitars['left'].cover(joke * self.B + .22, .6)
        self.desk.put('bass', round_bass(38, .20, .9), joke)
        self.desk.put('kick', box(.8), joke, .8)

    def whole(self, a, thin, name, lift):
        """Everybody at once, the tune from its first note to its last. From `thin` on the drums are gone and the strings carry it home."""
        self.desk.put('cymbals', plate(2.4, .9), a, 1)
        self.desk.put('drums', drum(.9), a, .8)
        self.desk.put('drums', timpani(50, .8), a, .7)
        for k in (-.5, -.25):
            self.hit('palmes', clap(.8), a + k, .8, -.2)
            self.hit('steps', tread(.8), a + k, .9)
        self.fan(a, thin, a, .95)
        self.kit(a, thin, a, 1)
        self.palmes(a, thin, a, 1)
        self.bongos(a, thin, a, .8)
        self.thumb(a, thin, a, .95)
        tune = SAY + ANSWER
        self.sing(a, [n for n in tune if a + n[0] < thin], .95)
        for at, m, d in tune:
            if a + at < thin and m == 69:
                self.gate(a + at, .6, .9)
            if a + at < thin:
                self.guitars['right'].pluck(5, m, self.when(a + at), 1)
        for m, at, d in ((62, 0, 1.9), (57, 0, 1.9), (63, 2, 1.9), (57, 2, 1.9), (64, 4, 2), (59, 4, 2), (50, 0, 1.9), (47, 2, 1.9), (52, 4, 2)):
            self.bow(a + at, m, d, .55, .3, attack=.04)
        for at, m, d in ((2.5, 78, .3), (3, 75, .3), (3.5, 78, .3), (2.5, 74, .3), (3, 71, .3), (3.5, 74, .3), (4, 76, .9), (4, 71, .9)):
            self.desk.put('trumpets', brass([(0, m, d, .8)], self.B, edge=.84), a + at, .24, .35 if m > 74 else .5)
        self.rain(a, thin, lambda beat: self.WATER[self.harmony(beat, a)[0]])
        for k, m in enumerate((59, 59, 62, 66)):
            self.hit('printer', printer(m, .10, .8), a + 3 + k / 4, 1, .5)
        self.desk.put('lift', arrive(81, .8), lift, 1, -.2)
        self.desk.put('cymbals', plate(1.4, .7), lift, 1)
        self.desk.put('cymbals', plate(1.8, .6, swell=.9 * self.B), thin - 1, .7)
        rest = [n for n in tune if a + n[0] >= thin]
        self.sing(a, rest, .60)
        for at, m, d in rest:
            self.guitars['right'].pluck(5, m, self.when(a + at), .6)
        for k, m in enumerate((45, 52, 57, 61, 64, 67, 69, 73)):
            if thin + k / 4 < name:
                self.guitars['left'].pluck(k % 6, m, self.when(thin + k / 4), .55)
        for m in (45, 55, 61, 64):
            self.bow(thin, m, name - thin - .05, .5, .2, attack=.05, release=.12, swell=lambda u: 1 - .3 * u)
        self.hit('bass', round_bass(33, .9, .7), thin)

    def calm(self, name, middle, close, last):
        """The name stands on the chord of the morning. Then the sun is gone, and the gate says good night."""
        self.desk.put('cymbals', plate(3.0, .5), name, .7)
        self.desk.put('drums', timpani(50, .6), name, .6)
        self.guitars['left'].strum((38,) + CHORDS['D'][1:], name * self.B, .8, spread=.035)
        self.hit('bass', round_bass(38, 1.0, .8), name)
        first = middle - name
        for k, v, pan in ((50, .6, .3), (57, .5, .2), (62, .5, 0), (66, .5, -.2), (69, .5, -.3), (74, .6, -.2), (86, .45, -.4)):
            self.bow(name, k, first - .05, v, pan, attack=.03, release=.25, swell=lambda u: 1 - .35 * u)
        for k, v, pan in ((43, .5, .3), (59, .4, 0), (62, .4, -.2), (69, .45, -.3), (74, .4, -.3), (81, .35, -.4)):
            self.bow(middle, k, close - middle - .05, v, pan, attack=.08, release=.30)
        self.guitars['left'].strum(CHORDS['Gadd9'], middle * self.B, .55, spread=.09)
        self.hit('bass', round_bass(43, .55, .6), middle)
        self.guitars['left'].strum(CHORDS['Dadd9'], close * self.B, .5, spread=.14)
        self.hit('bass', round_bass(38, 1.1, .6), close)
        for k, v, pan in ((50, .45, .3), (57, .4, .1), (66, .35, -.2), (74, .4, -.3)):
            self.bow(close, k, last - close - .75, v, pan, attack=.10, release=.55, swell=lambda u: 1 - .8 * ease(u))
        self.gate(last, .8, 1.6, .15)

    def loop(self, a, beats):
        """The groove that goes on somewhere above the water: two chords, no hurry."""
        name = lambda beat: ('D', 'G')[int((beat - a) // 2) % 2]
        roots = dict(D=(38, 45), G=(43, 50))
        self.fan(a, a + beats, a, .8, chords=name)
        self.kit(a, a + beats, a, .8, 'steps knock steam cups')
        self.palmes(a, a + beats, a, .8)
        for k in range(int(beats * 4)):
            if k % 8 in (0, 3, 6):
                self.hit('bass', round_bass(roots[name(a + k / 4)][k % 8 == 3], .36, .8), a + k / 4)
        for bar in range(int(beats // 4)):
            for at in (0, .75, 1.75):
                self.gate(a + bar * 4 + at)
        self.finish()
