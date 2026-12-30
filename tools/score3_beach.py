"""Version B of the groove: the house plays house. Slow, warm, four to the floor, as on a terrace by the sea after work.

Same places and same tune as the rumba. The gate beeps with a long echo, the choir of the Sagrada Familia is cut into short chords, cups are the marimba.
"""
import numpy as np
from score2_band import clap, drum, plate, timpani
from score2_city import snap
from score3_band import choir, deep, nylon, pad, rhodes, rubber, skin, wooden
from score3_groove import ANSWER, House
from score3_house import arrive, cup, grind, knock, printer, steam, tray, tread

SAY = ((0, 69, .60), (.75, 69, .60), (1.5, 71, .24), (1.75, 69, .62), (2.5, 66, .45), (3, 61, .45), (3.5, 64, .45))


class Beach(House):
    """B. Deep drum, rubber bass, electric piano, congas, one nylon string, and steam where the open hat would be."""

    swing = .022
    CHANGES = (('Gmaj9', 43), ('Fsm7', 42), ('Em9', 40), ('A13', 33))
    KEYS = dict(Gmaj9=(59, 62, 66, 69), Fsm7=(57, 61, 64, 69), Em9=(59, 62, 66, 67), Asus=(59, 62, 64, 67), A13=(55, 59, 61, 66), Dmaj9=(57, 61, 64, 66))
    WATER = dict(Gmaj9=(86, 90, 93, 98), Fsm7=(85, 88, 90, 97), Em9=(86, 88, 91, 98), A13=(85, 88, 90, 97))
    ROOTS = dict(Gmaj9=43, Fsm7=42, Em9=40, A13=33, Dmaj9=38)

    def harmony(self, beat, phase):
        return self.CHANGES[int((beat - phase + 1e-6) // 2) % 4]

    def drums(self, a, b, phase, v=.8, who='kick snap steam keys cups congas'):
        if 'kick' in who:
            self.pattern(a, b, phase, (1, 0, 0, 0) * 3 + (1, 0, 0, .35), lambda beat, g, step: self.hit('kick', deep(round(g, 1)), beat, v))
        if 'snap' in who:
            self.pattern(a, b, phase, (0, 0, 0, 0, 1, 0, 0, 0), lambda beat, g, step: (self.hit('knock', knock(.8), beat, v, .05), self.hit('palmes', clap(.6), beat, v * .8, -.1), self.hit('palmes', snap(.8), beat, v * .6, .25)))
        if 'steam' in who:
            self.pattern(a, b, phase, (0, 0, 1, 0), lambda beat, g, step: self.hit('steam', steam(.15, .7), beat, v, -.15))
        if 'keys' in who:
            self.pattern(a, b, phase, (.5, .35, .3, .55, .45, .3, .35, .5), lambda beat, g, step: self.hit('keys', tray(round(g, 1)), beat, v * g, .2 + .1 * (step % 3)))
        if 'cups' in who:
            self.pattern(a, b, phase, (0, 0, 0, .6, 0, 0, .5, 0, 0, 0, .8, 0, 0, .6, 0, 0), lambda beat, g, step: self.hit('cups', cup(93 if step in (3, 10) else 98, round(g, 1), 0), beat, v, -.5))
        if 'congas' in who:
            self.pattern(a, b, phase, (.3, .2, 0, .2, .8, 0, .25, .2, .3, 0, .2, .2, .8, 0, .9, .8), lambda beat, g, step: self.hit('skins', skin(57 if step == 15 else 60, round(g, 1), 'slap' if step in (4, 12) else 'open' if g > .7 else 'tip'), beat, v, .4))
        if 'grinder' in who:
            self.pattern(a, b, phase, (0,) * 11 + (.5, 0, 0, .8, 0), lambda beat, g, step: self.hit('grinder', grind(.07 if step == 11 else .20, round(g, 1)), beat, v, .45))

    def line(self, a, b, phase, v=.8):
        """The bass: long, short, high, and a step towards the next chord."""
        def play(beat, g, step):
            name, root = self.harmony(beat, phase)
            after = self.harmony(beat + 1, phase)[1]
            m = root if step in (0, 3) else root + 12 if step == 6 else after + (1 if after < root else -1)
            self.hit('bass', rubber(m, {0: .34, 3: .16, 6: .14, 7: .12}[step], round(v * g, 1)), beat)
        self.pattern(a, b, phase, (1, 0, 0, .7, 0, 0, .7, .6), play)

    def piano(self, a, b, phase, v=.6, short=1.0):
        def play(beat, g, step):
            chord = self.KEYS[self.harmony(beat + (.25 if step == 7 else 0), phase)[0]]
            for k, m in enumerate(chord):
                self.desk.put('keysound', rhodes(m, .5 * short if step in (1, 7) else .16, round(v * g, 1)), beat, 1, -.35 + .22 * k, self.lag(beat))
        self.pattern(a, b, phase, (0, 0, .9, 0, 0, .6, 0, .8), play)

    def nave(self, beat, name, v=.7, d=.16):
        """A short piece out of the great chord of the morning."""
        self.desk.put('chop', choir(tuple(m + 12 for m in self.KEYS[name][:3]), d, v, singers=4, rise=.015, fall=.06), beat, 1, .1)

    def pluck(self, beat, m, v=.8, d=1.0):
        self.desk.put('lead', nylon(m, round(v, 1), d), beat, 1, .12, self.lag(beat))

    def tune(self, a, notes, v=.8, low=True):
        """One nylon string and a row of cups say the tune together."""
        for at, m, d in notes:
            self.pluck(a + at, m, v, 1.0 if d > .3 else .5)
            self.desk.put('wood', wooden(m + 12, round(v * .7, 1)), a + at, 1, -.25, self.lag(a + at))
            if low:
                self.pluck(a + at, m - 12, v * .7, .8)

    def warm(self, beat, notes, beats, v=.6, **how):
        self.desk.put('pad', pad(notes, beats * self.B, v, **how), beat)

    def enter(self, a, b):
        """The beep, and its echo in the hall finds the tempo by itself."""
        self.gate(a, .8, 1.35, .15)
        self.gate(a + .75, .5)
        self.gate(a + 1.5, .6)
        self.desk.put('kick', deep(.8), a + 1, .8)
        for k in range(4):
            self.hit('keys', tray(.3 + .12 * k), a + 1 + k / 4, 1, .25)
        self.hit('steam', steam(.17, .7), a + 1.5, .9, -.15)
        self.warm(a + .5, self.KEYS['Gmaj9'], b - a - .55, .7, rise=.7, fall=.10, dark=1500)
        self.hit('bass', rubber(42, .13, .7), b - .25)

    def coffee(self, a, b, speaks, silent):
        full = np.floor(speaks * 4) / 4
        quiet = min(b, np.ceil(silent * 4) / 4)
        self.desk.put('cymbals', plate(1.4, .4), a, .45)
        self.drums(a, full, a, .9)
        self.line(a, full, a, .9)
        self.piano(a, full, a, .7)
        self.gate(a, .5)
        self.gate(a + .75, .5)
        self.tune(a, SAY[:4], .9)
        self.nave(a, 'Gmaj9')
        self.drums(full, quiet, a, .45, 'kick keys')
        self.drums(full, quiet, a, .25, 'snap')
        self.line(full, quiet, a, .6)
        self.piano(full, quiet, a, .25, .5)
        if quiet < b:
            self.drums(quiet, b, a, .85, 'kick snap steam keys cups congas')
            self.line(quiet, b, a, .8)
            self.piano(quiet, b, a, .6)

    def climb(self, a, b, sign):
        """Up: three chords in three beats over a floor that does not move."""
        beats = int(round(b - a))
        steps = (('Gmaj9', 43), ('Asus', 45), ('A13', 33))
        self.drums(a, b, a, .9, 'kick snap steam keys congas grinder')
        for k in range(beats * 2):
            name, root = steps[min(2, k * 3 // (beats * 2))]
            self.hit('steps', tread(.9 if k % 2 == 0 else .6), a + k / 2, 1.25, -.15 + .3 * (k % 2))
            self.hit('bass', rubber(root + (12 if k % 2 and root < 40 else 0), .20, .8), a + k / 2)
            if k % 2:
                for j, m in enumerate(self.KEYS[name]):
                    self.desk.put('keysound', rhodes(m, .22, .7), a + k / 2, 1, -.35 + .22 * j)
        self.nave(a, 'Gmaj9')
        for k, m in enumerate((69, 71, 73, 74, 76, 78)):
            self.pluck(b - 1.5 + k / 4, m, .8, .4)
        self.desk.put('lift', arrive(81, .8), sign, 1, .2)
        self.desk.put('lift', arrive(88, .5), sign, .6, .2)
        for k, m in enumerate((57, 57, 61, 64)):
            self.hit('printer', printer(m, .10, .7), b - 1 + k / 4, 1, .5)

    BASS_SAYS = ((0, 43, .40), (.75, 45, .40), (1.5, 47, .12), (1.75, 45, .38), (2.5, 42, .24), (3, 37, .24), (3.5, 40, .20), (4, 40, .40), (4.75, 47, .40), (5.5, 49, .12), (5.75, 47, .38), (6.5, 33, .24), (7, 37, .24), (7.5, 40, .20))

    def ask(self, a, stop):
        length = stop - a
        for bar in range(int(length // 8) + 1):
            for at, m, d in self.BASS_SAYS:
                if bar * 8 + at < length - .2:
                    self.hit('bass', rubber(m, d, .6), a + bar * 8 + at)
        self.pattern(a, stop, a, (0, 0, 0, 0, .5, 0, 0, 0), lambda beat, g, step: self.hit('palmes', snap(.6), beat, g * .30, .3))

    def hired(self, a, mug, joke, splash):
        bar = np.ceil(a)
        for k, m in enumerate(self.KEYS['Dmaj9']):
            self.desk.put('keysound', rhodes(m, .5, .6), a, .8, -.35 + .22 * k)
        self.desk.put('kick', deep(.9), a)
        self.desk.put('bass', rubber(38, .30, .8), a)
        self.drums(bar, mug, bar, .85, 'kick snap steam keys cups congas')
        self.piano(bar, mug, bar, .6)
        self.line(bar, mug, bar, .8)
        self.line(mug, joke, bar, .6)
        self.drums(mug, joke, bar, .45, 'kick keys')
        self.drums(mug, joke, bar, .25, 'snap')
        self.piano(mug, joke, bar, .25, .5)
        self.desk.put('kick', deep(.9), joke, .9)
        self.desk.put('bass', rubber(38, .18, .8), joke)
        for k, m in enumerate(self.KEYS['Dmaj9']):
            self.desk.put('keysound', rhodes(m, .14, .7), joke, 1, -.35 + .22 * k)

    def whole(self, a, thin, name, lift):
        self.desk.put('cymbals', plate(2.4, .8), a, .9)
        self.desk.put('drums', drum(.9), a, .8)
        for k in (-.5, -.25):
            self.hit('palmes', clap(.7), a + k, .7, -.1)
            self.hit('skins', skin(57, .8), a + k, .9, .4)
        self.drums(a, thin, a, 1, 'kick snap steam keys cups congas grinder')
        self.line(a, thin, a, .95)
        self.piano(a, thin, a, .75)
        for k, (chord, _) in enumerate(self.CHANGES):
            if a + k * 2 < name:
                self.warm(a + k * 2, self.KEYS[chord], min(2, name - a - k * 2), .8, rise=.08, fall=.25, dark=2300)
        for at, chord in ((0, 'Gmaj9'), (2.5, 'Fsm7'), (3.75, 'Em9'), (4.75, 'Em9')):
            self.nave(a + at, chord, .8)
        tune = SAY + ANSWER
        self.tune(a, [n for n in tune if a + n[0] < thin], 1)
        self.sing(a, [n for n in tune if a + n[0] < thin], .85)
        for at in (0, .75, 1.75):
            self.gate(a + at, .6, .9)
        self.rain(a, thin, lambda beat: self.WATER[self.harmony(beat, a)[0]])
        for k, m in enumerate((61, 61, 64, 66)):
            self.hit('printer', printer(m, .10, .8), a + 3 + k / 4, 1, .5)
        self.desk.put('lift', arrive(81, .8), lift, 1, -.2)
        self.desk.put('cymbals', plate(1.4, .7), lift, 1)
        self.desk.put('cymbals', plate(1.8, .6, swell=.9 * self.B), thin - 1, .7)
        rest = [n for n in tune if a + n[0] >= thin]
        self.sing(a, rest, .55)
        self.tune(a, rest, .7, False)
        for k, m in enumerate(self.KEYS['A13']):
            self.desk.put('keysound', rhodes(m, (name - thin) * self.B - .1, .5), thin, 1, -.35 + .22 * k)
        self.hit('bass', rubber(33, .9, .6), thin)

    def calm(self, name, middle, close, last):
        self.desk.put('cymbals', plate(3.0, .5), name, .6)
        self.desk.put('drums', timpani(50, .6), name, .5)
        self.desk.put('kick', deep(.6), name, .7)
        self.pluck(name, 74, .8)
        for beat, notes, bass_, until, v in ((name, (62, 66, 69, 73, 76), 38, middle, .7), (middle, (59, 62, 66, 69, 74), 43, close, .55), (close, (57, 62, 66, 69, 76), 38, last - .6, .5)):
            for k, m in enumerate(notes):
                self.desk.put('keysound', rhodes(m, (until - beat) * self.B, v), beat, 1, -.4 + .2 * k, k * .006)
            self.warm(beat, notes[:4], until - beat, v, rise=.06, fall=.5, dark=1500)
            self.hit('bass', rubber(bass_, .5, v), beat)
        for k, v, pan in ((50, .5, .3), (57, .45, .2), (69, .5, -.3), (74, .55, -.2), (86, .45, -.4)):
            self.bow(name, k, middle - name, v, pan, attack=.03, release=.45, swell=lambda u: 1 - .4 * u)
        self.pluck(middle + .5, 74, .5)
        self.pluck(close, 69, .5)
        self.gate(last, .8, 1.6, .15)

    def loop(self, a, beats):
        for half in range(int(beats // 2)):
            name = ('Dmaj9', 'Gmaj9')[half % 2]
            b = a + half * 2
            for at, m in ((0, 0), (.75, 0), (1.5, 12)):
                self.hit('bass', rubber(self.ROOTS[name] + m, .3, .8), b + at)
            for at in (.5, 1.25):
                for k, m in enumerate(self.KEYS[name]):
                    self.hit('keysound', rhodes(m, .3, .7), b + at, 1, -.35 + .22 * k)
        self.drums(a, a + beats, a, .9, 'kick snap steam congas')
        for bar in range(int(beats // 4)):
            for at in (0, .75, 1.75):
                self.gate(a + bar * 4 + at)
