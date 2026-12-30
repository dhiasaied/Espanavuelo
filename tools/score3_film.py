"""The noises of the Norrsken film, shot by shot, each in the room where it happens (tools/score3.py)."""
import numpy as np
from score2_band import R, both, ease, hp, lp, shape
from score2_city import applause, babble, gull, roar, rustle, sea, steps, wander, whistle, whoosh, wide, wind
from score3_house import GATE, bubbles, clink, cup, drop, finger, gate, hum, inhale, lap, lift, milk, pip, revolving, sigh, sleeve, slide, spacebar, splash, swifts, tick, tray, under

PHONE_GAP = .72


def hush(seconds, v=.5):
    """A room in which nothing happens: air from the ceiling."""
    n = int(seconds * 48000)
    return shape(wide(n), both(hp(70), lp(420, 1))) * wander(n, .8, .8, 1) * v


class Film:
    """Tracks are places: air, nave, lobby, office, pool, roof. The mixer builds a room around each."""

    def __init__(self, desk, table, talk):
        self.desk, self.table, self.B, self.talk = desk, table, table.beat, talk

    def bed(self, place, make, a, b, gain=1.0, soft=.05):
        self.desk.bed(place, make((b - a) * self.B), a, gain, soft=soft)

    def play(self):
        self.morning()
        self.zoom()
        self.door()
        self.card()
        self.coffee()
        self.stairs()
        self.interview()
        self.spa()
        self.mugs()
        self.roof()
        self.end()

    def morning(self):
        t = self.table
        a, b = t.start('sea'), t.end('sagrada')
        self.bed('air', lambda d: sea(d) * (1 - .8 * ease(np.linspace(-1.2, 1.4, int(round(d * 48000))))), a, t.end('batllo'), 1.0, .03)
        self.bed('air', lambda d: wind(d, .5, .25), a, t.start('inside'), .8)
        self.desk.put('air', gull(1), t.cue('sea', 'gull'), 1.5, -.5, -.035)
        self.desk.put('air', gull(0), t.start('sea') + 2.2, .7, .5)
        for shot in ('batllo', 'guell', 'pedrera', 'sagrada'):
            self.desk.put('air', whoosh(.55, .8), t.start(shot) - .4, .6)
        self.desk.put('nave', steps(1.5, 2.1, .5), t.start('inside') + .4, .5, .4)
        self.bed('air', lambda d: wind(d, lambda u: .45 + .5 * u, .4), t.start('pedrera'), b, .8)
        self.bed('air', lambda d: swifts(d, .9, 5), t.start('batllo'), t.end('guell'), 1.6)
        self.bed('air', lambda d: swifts(d, .9, 6), t.start('pedrera'), b, 1.8)

    def zoom(self):
        """Wind that falls with the camera and stops three times; the third time nothing is left."""
        cue = lambda name: self.table.cue('zoom', name)
        tip, end = cue('tip'), cue('stop3')
        stops = [(cue(k) - tip) / (end - tip) for k in ('stop1', 'stop2')]
        start = (cue('rush') - tip) / (end - tip)

        def force(u):
            f = .30 + .85 * ease((u - start * .5) / .35) + .25 * u
            for s in stops:
                f = f * (1 - .80 * np.exp(-np.maximum(u - s, 0) * 22) * (u >= s))
            return f
        self.bed('air', lambda d: wind(d, force, 1.1), tip, end, 1.5, .012)
        self.desk.put('air', inhale(.55, .9), tip + .05, 1.2)
        for k in ('stop1', 'stop2'):
            self.desk.put('air', inhale(.28, .9), cue(k) + .04, 1.5)
        for a, b in ((cue('rush'), cue('stop1')), (cue('stop1') + .5, cue('stop2')), (cue('stop2') + .5, end)):
            self.desk.put('air', whoosh((b - a) * self.B * 1.05, 1, 1), a, 1.0)
        self.bed('air', lambda d: swifts(d, .8, 3), cue('stop1'), cue('stop2'), 1.2)
        self.bed('air', lambda d: sea(d, 1.2), cue('stop2'), end, .8)

    def door(self):
        a, push, hall, b = self.table.start('door'), self.table.cue('door', 'push'), self.table.cue('door', 'hall'), self.table.end('door')
        self.bed('air', lambda d: sea(d, .5) + wind(d, .25, .1), a, hall, .22, .06)
        turning = (b - push) * self.B - .15
        self.desk.put('lobby', revolving(turning, .9), push, .55)
        self.desk.put('air', revolving(turning, .9), push, .55)
        inside = self.table.cue('card', 'hand')
        d = (inside - hall) * self.B
        there = babble(d + .4, 16, bright=1900) * 1.5 + hush(d + .4, .16)[:, :int((d + .4) * 48000)]
        n = there.shape[1]
        self.desk.put('lobby', there * ease(np.arange(n) / 9600) * (1 - ease((np.arange(n) / 48000 - (b - hall) * self.B + .12) / .30)), hall, 1.0)
        self.desk.put('lobby', cup(95, .8), hall + .35, .8, .5)
        self.desk.put('lobby', steps(.9, 1.9, .6), hall, .9, -.5)

    def card(self):
        """Nobody breathes: only the arm, and then the glass."""
        hint, hand, opened = (self.table.cue('card', k) for k in ('hint', 'hand', 'open'))
        self.desk.put('air', pip(81, .5), hint, .10)
        self.desk.put('lobby', sleeve(.42, .7), hand, .50, .2)
        self.desk.put('lobby', gate(.62, .8), opened, 1.1)
        self.desk.put('air', gate(.62, .8), opened, .7)

    def coffee(self):
        a, b = self.table.start('fika'), self.table.end('fika')
        self.bed('lobby', lambda d: babble(d, 9, bright=1500), a, b, .55, .10)
        self.desk.put('air', milk(1.45, .9), self.table.cue('fika', 'steam'), .95, -.35)
        self.desk.put('air', cup(93, .9), self.table.cue('fika', 'cup'), 2.4, .15)
        self.desk.put('lobby', cup(93, .9), self.table.cue('fika', 'cup'), 1.0, .15)
        self.desk.put('air', sleeve(.35, .6), self.table.cue('fika', 'turn'), .5)

    def stairs(self):
        a, b = self.table.start('up'), self.table.end('up')
        self.bed('lobby', lambda d: lift(d, 43, 45, .8), a, b, .8)
        self.bed('lobby', lambda d: babble(d, 6, bright=1300), a, b, .3, .10)

    def interview(self):
        t = self.table
        a, b = t.start('interview'), t.end('interview')
        self.bed('office', lambda d: hush(d, .20), a, b, 1.0, .08)
        for k in range(int(np.floor(self.talk['n2'][1] / self.B) - a + 1)):
            self.desk.put('office', tick(k % 2), a + k, .85, .55)
            self.desk.put('air', tick(k % 2), a + k, .45, .55)
        for k in range(4):
            self.desk.put('air', pip(74 + (0, 2, 4, 7)[k], .8), t.cue('interview', 'list'), 1.0, .2, k * .055)
        self.desk.put('air', rustle(.42, .8), t.cue('interview', 'ticket'), .8, -.1)
        for name, gain in (('tap', 1.5), ('tap2', 1.2)):
            self.desk.put('air', finger(.9), t.cue('interview', name), gain, -.1)
        for name, m in (('move', 76), ('move2', 78)):
            self.desk.put('air', pip(m, .8), t.cue('interview', name), 1.0, .2)
        self.desk.put('air', spacebar(.9), t.cue('interview', 'pick'), 1.1, .1)
        self.desk.put('air', pip(81, .9), t.cue('interview', 'pick'), 1.1, .2, .012)
        start, stop = (t.cue('interview', k) for k in ('mug', 'stop'))
        glide = slide((stop - start) * self.B, 74, 69, .8)
        for place, g in (('air', 1.0), ('office', .6)):
            self.desk.put(place, glide, start, g, .10)

    def spa(self):
        t = self.table
        cue = lambda name: t.cue('spa', name)
        self.desk.put('air', whoosh(.22, .9, 1), cue('splash') - .12 / self.B, .65)
        self.desk.put('air', splash(.9), cue('splash'), 1.05)
        self.desk.put('pool', splash(.9), cue('splash'), .22)
        self.bed('air', lambda d: under(d, .8), cue('under'), cue('hum') + .2, .9, .25)
        self.bed('air', lambda d: bubbles(d, lambda u: 11 * (1 - u) + 1, 260, 1100, .8), cue('under') + 1, cue('couch') + 1, 1.0)
        self.desk.put('air', sleeve(.5, .9), cue('couch') - .1, .9)
        self.desk.put('air', sigh(1.45, .9), cue('couch') + .35, 1.25, .05)
        self.bed('pool', lambda d: lap(d, .7), cue('couch'), t.end('spa'), .7, .4)
        for at, m in ((1, 81), (2.5, 81), (4, 83), (4.5, 81)):
            self.desk.put('pool', drop(m, .9), cue('splash') + at, 1.5, .35 * (-1) ** int(at))
            self.desk.put('air', drop(m, .9), cue('splash') + at, .8, .35 * (-1) ** int(at))
        for at in (0, PHONE_GAP / self.B):
            self.desk.put('air', hum(GATE - 12, .34, .9), cue('hum') + at, 1.7, -.3)
            self.desk.put('pool', hum(GATE - 12, .34, .9), cue('hum') + at, .30, -.3)
        self.desk.put('air', drop(GATE - 12, .9), cue('eye'), 1.9)
        self.desk.put('pool', drop(GATE - 12, .9), cue('eye'), 1.2)

    def mugs(self):
        a, b = self.table.start('mugs'), self.table.end('mugs')
        self.bed('lobby', lambda d: hush(d, .10), a, b, 1.0, .08)
        self.desk.put('air', clink(86, .9), self.table.cue('mugs', 'clink'), 1.3, .12)
        self.desk.put('lobby', clink(86, .9), self.table.cue('mugs', 'clink'), .9, .12)

    def roof(self):
        t = self.table
        a, b = t.start('roof'), t.end('roof')
        cheer, up = t.cue('roof', 'cheers'), t.cue('roof', 'lift')
        self.bed('roof', lambda d: babble(d, 26, bright=3000), a, b, .9)
        self.desk.put('roof', roar(2.1, 1), cheer, 1.7)
        self.desk.put('roof', applause(3.0, .6, 40), cheer + .4, .6)
        self.desk.put('roof', whistle(.6), cheer + .6, .5, -.5)
        for k in range(13):
            self.desk.put('air', clink(float(R.choice([69, 74, 76, 78])), .7), cheer, .30 if k else 1.0, R.uniform(-.8, .8), 0 if not k else abs(R.normal(0, .35)))
        self.bed('air', lambda d: swifts(d, .9, 6), a, t.cue('end', 'name'), 1.4, .3)
        self.desk.put('air', whoosh(1.4, .9, 1), up - .2, .8)
        self.bed('air', lambda d: wind(d, lambda u: .2 + .35 * np.sin(np.pi * u), .2), up, t.cue('end', 'under'), .8, .4)

    def end(self):
        t = self.table
        a, last = t.start('end'), t.cue('end', 'beep')
        self.bed('roof', lambda d: babble(d, 12, bright=1500), a, t.cue('end', 'under'), .5, .9)
        self.bed('air', lambda d: sea(d, .7), a, last + .9, .50, .8)
        self.desk.put('air', cup(93, .7), t.cue('end', 'under'), 1.1, .3)
        for k in range(3):
            self.desk.put('air', tray(.8), t.cue('end', 'address') + k / 4, 1.0, .3)
