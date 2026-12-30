"""The soundtrack of the film about the making: every part of the light brings a player of its own, and every place its own air.
node tools/film/game_sounds.mjs work/film/making/game rain patter drip0 drip1 drip2 drip3 brolly leaves waves wings parakeet0 parakeet1 parakeet2 gull0 gull1 gull2 blackbird0 blackbird1 blackbird2 blackbird3 sparrow halyards terrace shutter0 step0 step1 step2 cutlery0 clink0
uv run --with numpy,scipy,numba,pillow python tools/film/making_score.py work/film/making/score.wav
Lengths and cues come from tools/making.cut.json, the players from tools/score2_band.py and score3_band.py, rain, birds, waves and shutters from the game itself (src/sound/cook.js). Everything is worked out by code: there is no recording in it."""
import json
import os
import sys

import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.dirname(HERE))
from score2_band import R, SR, bowed, both, celesta, clap, drum, ease, glock, hall, harp, hp, lp, bp, pizz, plate, ring, shape, spicc, tap, timpani, tower  # noqa: E402
from score2_city import wander, whoosh, wide, wind  # noqa: E402
from score3_band import CHORDS, Guitar, choir, golpe, organ, pad, rhodes, round_bass, wooden  # noqa: E402
from score3_desk import Desk, curve, master, settle, window  # noqa: E402
from score3_house import clink, knock, lap, swifts  # noqa: E402

GAME = os.path.join(ROOT, 'work/film/making/game')
CUT = json.load(open(os.path.join(ROOT, 'tools/making.cut.json')))
BEAT = CUT['beat']
START, at = {}, 0
for shot in CUT['shots']:
    START[shot['id']] = at * BEAT
    at += shot['beats']
LENGTH = at * BEAT
END = {s['id']: START[s['id']] + s['beats'] * BEAT for s in CUT['shots']}
CUE = {s['id']: {k: tuple(START[s['id']] + t for t in v) for k, v in s['cues'].items()} for s in CUT['shots']}

desk = Desk(LENGTH, 1.0)
rise = lambda u: .25 + .75 * ease(u)
bloom = lambda u: ease(u / .5) * (1 - .35 * ease((u - .6) / .4))
fall = lambda u: 1 - .5 * ease(u)


def game(name, seconds=None, start=0.0):
    """A sound of the game in two channels. A loop goes round until it fills `seconds`; start: seconds into it."""
    rate, x = wavfile.read(os.path.join(GAME, name + '.wav'))
    x = resample_poly(np.atleast_2d(x.T).astype(float), SR, rate, axis=1)
    x = np.repeat(x, 2, axis=0) if len(x) == 1 else x
    if seconds is None:
        return x
    n, first = int(seconds * SR), int(start * SR)
    return x[:, (np.arange(n) + first) % x.shape[1]]


def strings(notes, a, b, v, attack=.5, swell=None, players=8, release=.9):
    for m in notes:
        desk.put('strings', bowed(m, b - a, v, players, attack=attack, release=release, swell=swell), a)


def pattern(name, player, notes, a, b, step, v, swell=False, wide_=.5):
    """Notes in turn, from a to b; swell: they come out of nothing."""
    for i, t in enumerate(np.arange(a, b - .01, step)):
        force = v * (.8 + .2 * (i % 4 == 0)) * (rise((t - a) / max(.6, (b - a) * .6)) if swell else 1)
        desk.put(name, player(notes[i % len(notes)], round(force, 1) or .1), t, pan=float(np.sin(i * 1.7) * wide_))


def crossing(span, notes, v=.6):
    """The line that brings a new part of the light: air from the left to the right, small bells on its way, a soft beat where it arrives."""
    a, b = span
    d = b - a
    x = whoosh(d + .5, .6)
    pan = np.linspace(0, 1, x.shape[-1]) ** .8 * np.pi / 2
    x = np.stack([np.cos(pan), np.sin(pan)]) * (x if x.ndim == 1 else x.mean(0))
    desk.put('air', x, a - .15, .9)
    for i, m in enumerate(notes):
        u = (i + .5) / len(notes)
        desk.put('bells', glock(m, .5), a + d * (.2 + .6 * u), .5 * v, pan=u * 1.6 - .8)
    desk.put('drums', drum(.55), b - .12, .7)


def city():
    L, end = CUE['city'], END['city']
    ask = L['ask'][0]
    strings((38, 50, 57), .05, L['shape'][0], .3, attack=1.2, swell=rise, players=8)
    strings((62, 69), .1, L['plans'][0], .22, attack=.9, swell=rise, players=5)
    grid = {'streets': (50, 57, 62, 66), 'plans': (47, 54, 62, 66), 'scan': (43, 50, 59, 66), 'shape': (45, 52, 61, 64), 'light': (43, 50, 59, 67), 'colour': (50, 57, 66, 69)}
    order = list(grid) + [None]
    pattern('plucked', pizz, (38, 50, 57, 50), .15, L['streets'][0], .3, .6)
    pattern('plucked', spicc, (50, 57, 62, 57), L['streets'][0], L['shape'][0], .15, .5, swell=True)
    for k, after in zip(grid, order[1:]):
        a, b = L[k][0], L[after][0] if after else ask
        pattern('plucked', pizz if k in ('streets', 'plans') else harp, grid[k], a, b, .15 if k in ('light', 'colour') else .3, .6)
    pattern('bells', wooden, (74, 78, 81, 78, 73, 78, 83, 78), L['plans'][0], L['shape'][0], .15, .4, swell=True)
    for t in np.sort(R.uniform(L['scan'][0], L['shape'][0] + .5, 70)):
        desk.put('bells', celesta(int(R.choice((74, 78, 81, 83, 85, 86, 90, 93))), .3), t, .55 * rise((t - L['scan'][0]) / 1.2), pan=R.uniform(-.9, .9))
    desk.put('drums', timpani(38, .5), L['shape'][0], .8)
    strings((45, 52, 57, 61, 64), L['shape'][0], L['light'][0], .52, attack=.3, swell=rise)
    desk.put('drums', timpani(43, .6), L['light'][0], .8)
    strings((43, 50, 59, 62, 67, 71), L['light'][0], L['colour'][0], .62, attack=.25, swell=rise)
    desk.put('drums', plate(2.6, .8, swell=L['colour'][0] - L['light'][0] - .1), L['light'][0] + .1, .8)
    desk.put('drums', drum(.9), L['colour'][0])
    desk.put('drums', timpani(38, .8), L['colour'][0])
    strings((38, 45, 54, 57, 62, 66, 69, 74), L['colour'][0], ask, .8, attack=.12, swell=lambda u: 1 - .25 * ease(u), players=10, release=.5)
    desk.put('choir', choir((62, 66, 69), ask - L['colour'][0], .5, 'ah', 6, rise=.3, fall=.3, swell=bloom), L['colour'][0])
    strings((45, 57, 62, 64), ask, end - .5, .42, attack=.15, swell=fall, players=6, release=.3)
    for i, m in enumerate((69, 74, 76)):
        desk.put('bells', celesta(m, .6), ask + i * .3, .8)


def light():
    """Only colours: one dry plucked string. Then sun, sky, bounced light, glowing leaves and air each bring somebody."""
    a, L, glow, air = START['street'], CUE['street'], CUE['leaves']['glow'], CUE['air']['haze']
    sun, sky, bounce, end = L['sun'][1] - .1, L['sky'][1] - .1, L['bounce'][1] - .1, END['air']
    bars = ((a, (50, 57, 62, 57)), (a + 2.4, (50, 57, 62, 66)), (a + 4.8, (47, 54, 62, 66)), (a + 7.2, (43, 50, 59, 66)), (START['leaves'] + 1.2, (45, 52, 61, 64)), (START['air'] + 1.2, (43, 50, 62, 66)))
    for (t, notes), nxt in zip(bars, [b[0] for b in bars[1:]] + [end]):
        pattern('dry' if t < sun else 'plucked', pizz, notes, t, nxt, .3, .7, wide_=.1 if t < sun else .5)
    crossing(L['sun'], (74, 78, 81))
    desk.put('drums', timpani(38, .7), sun, .9)
    strings((38, 50, 57, 62, 66), sun, sky, .62, attack=.2, swell=rise)
    crossing(L['sky'], (78, 83, 86))
    strings((47, 54, 59, 62), sky, bounce, .5, attack=.4)
    strings((78, 83), sky, bounce + .3, .3, attack=.9, swell=bloom, players=5)
    desk.put('choir', choir((66, 71, 74), bounce - sky + .4, .5, 'oo', 6, rise=.5, fall=.5, swell=bloom), sky)
    crossing(L['bounce'], (74, 79, 83))
    strings((43, 50, 55, 59, 62, 67), bounce, glow[1], .62, attack=.3, swell=rise)
    pattern('plucked', harp, (55, 62, 67, 71, 74, 71, 67, 62), bounce, glow[0], .15, .6)
    crossing(glow, (81, 85, 88, 93), .9)
    for i, m in enumerate((69, 73, 76, 81, 85, 88, 85, 81, 76, 81, 85, 88)):
        desk.put('bells', glock(m, .5), glow[1] - .1 + i * .15, .6, pan=float(np.sin(i * 1.1) * .7))
    strings((45, 52, 57, 61, 64), glow[1], START['air'] + .1, .5, attack=.2, swell=fall)
    strings((55, 62, 69, 74), START['air'], air[1], .34, attack=.4, players=6)
    crossing(air, (74, 79, 86))
    desk.put('choir', choir((55, 62, 67, 71, 74), end - air[1] + .5, .6, 'oo', 8, rise=.6, fall=.7, swell=bloom), air[1] - .2)
    strings((43, 50, 59, 62, 69), air[1] - .1, end + .1, .5, attack=.6, swell=rise)


def day():
    """A clock of wood and strings that never stops, from the first bell to the lamps."""
    a, end, L = START['day'], END['day'], CUE['day']
    for t, m in ((0, 50), (1.2, 57)):
        desk.put('church', tower(m, .8), a + t, .6)
    dusk, lamps = L['sunset'][0], L['lamps'][0]
    pattern('bells', wooden, (74, 81, 78, 81, 74, 83, 78, 81), a, dusk, .15, .6)
    pattern('plucked', pizz, (38, 50, 45, 50), a, a + 2.4, .3, .7)
    pattern('plucked', pizz, (43, 50, 47, 50), a + 2.4, dusk, .3, .8)
    strings((50, 57, 62, 66), a, a + 2.4, .55, attack=.5, swell=rise)
    strings((55, 59, 62, 67, 71, 74), a + 2.4, dusk, .72, attack=.25, players=10)
    desk.put('drums', drum(.8), a + 2.4)
    desk.put('drums', timpani(43, .7), a + 2.4, .9)
    strings((45, 52, 61, 64, 69), dusk, lamps + .6, .56, attack=.4, swell=fall)
    for i, m in enumerate((69, 74, 76, 78, 81, 86, 88, 90)):
        desk.put('bells', celesta(m, .5), lamps + i * .11, .9, pan=i / 4 - 1)
    strings((47, 54, 62, 66), lamps + .5, end + .4, .4, attack=.5, swell=fall, players=6)


def weather():
    """The band goes home; what is left plays between the drops."""
    a, end, L = START['rain'], END['rain'], CUE['rain']
    desk.put('keys', pad((47, 54, 62), 2.6, .5, rise=.5, fall=.8), a)
    desk.put('keys', pad((43, 50, 59, 66), end - a - 2.2, .55, rise=.6, fall=.8), a + 2.3)
    for t, m in ((.6, 74), (1.2, 78), (1.8, 81), (3.0, 83), (3.3, 81), (3.9, 78), (4.5, 86), (4.8, 83), (5.4, 81)):
        desk.put('keys', rhodes(m, 1.1, .4), a + t, .55, pan=float(np.sin(t * 3) * .4))
        if a + t > L['mirror'][0]:
            desk.put('bells', celesta(m + 12, .3), a + t + .18, .5, pan=float(-np.sin(t * 3) * .7))
    strings((43, 55, 62, 66), L['mirror'][0], end, .36, attack=.8, swell=bloom, players=6)


def surfaces():
    """Five things to touch, one a bar's half: feet on wet setts, drops on tin, a mason, potsherds, wood."""
    ids = ('cobbles', 'paint', 'stone', 'tile', 'bark')
    for i, k in enumerate(ids):
        a, m = START[k], (38, 43, 45, 47, 45)[i]
        for t, up in ((0, 0), (.45, 7), (.9, 12)):
            desk.put('band', round_bass(m + up, .3, .75), a + t, .9)
        desk.put('band', drum(.6), a, .8)
        desk.put('band', clap(.5, 1), a + .6, .5, pan=-.25)
        pattern('plucked', pizz, ((62, 66, 69, 66), (62, 67, 71, 67), (61, 64, 69, 64), (62, 66, 71, 66), (61, 67, 69, 73))[i], a, a + 1.2, .15, .6)
    for t in (.0, .55, 1.0):
        desk.put('touch', game('step1' if t else 'step0'), START['cobbles'] + t, 1.4, pan=t - .5)
    for i, t in enumerate((.1, .3, .38, .66, .9, 1.02)):
        desk.put('touch', tap(.6), START['paint'] + t, .8, pan=float(np.sin(i * 2.3) * .6))
    for t in (0, .3, .6, .75, .9):
        desk.put('touch', golpe(.8), START['stone'] + t, 1.2, pan=.2)
        desk.put('touch', knock(.5), START['stone'] + t, .5, pan=.2)
    for i, m in enumerate((86, 90, 93, 88, 95, 98, 93)):
        desk.put('touch', clink(m, .6), START['tile'] + i * .15, 1.0, pan=float(np.sin(i * 1.9) * .7))
    for i, m in enumerate((62, 69, 66, 74, 69, 78, 74, 81)):
        desk.put('touch', wooden(m, .7), START['bark'] + i * .15, 1.1, pan=float(np.sin(i * 1.3) * .5))


def nave():
    a, end = START['nave'], END['nave']
    half = a + 2.4
    desk.put('church', organ((38, 50, 57, 62, 66), half - a - .1, .62, pedal=(38,)), a, .9)
    desk.put('church', choir((62, 66, 69, 74), half - a + .1, .66, 'ah', 8, rise=.15, fall=.3, swell=rise), a)
    desk.put('church', organ((43, 55, 59, 62, 67, 71), end - half - .3, .7, pedal=(43, 31)), half, .9)
    desk.put('church', choir((59, 62, 67, 71, 74, 79), end - half - .2, .82, 'ah', 8, rise=.12, fall=.5), half)
    desk.put('drums', timpani(38, .7), a, .8)
    desk.put('drums', timpani(43, .7), half, .8)


def woods():
    a, end, L = START['woods'], END['woods'], CUE['woods']['rays']
    for m in (57, 62, 66):
        desk.put('strings', bowed(m, L[1] - a, .34, 6, attack=.4, tremolo=8, swell=rise), a)
    crossing(L, (81, 86, 90, 93), .8)
    go = L[1] - .1
    strings((45, 52, 57, 61, 64, 69), go, end, .66, attack=.3, swell=bloom, players=10)
    desk.put('choir', choir((57, 61, 64), end - go, .4, 'oo', 8, rise=.5, fall=.6, swell=bloom), go)
    pattern('plucked', harp, (57, 64, 69, 73, 76, 81, 85, 88), go, end - .3, .15, .6)


def water():
    """Harbour and beach: the guitar tunes in, and the waves give the time."""
    a, shore, end, L = START['harbour'], START['beach'], END['beach'], CUE['harbour']['mirror']
    desk.put('keys', pad((50, 57, 62, 69), shore - a + .5, .6, rise=.4, fall=.8), a)
    crossing(L, (74, 81, 86), .8)
    for i, (t, m) in enumerate(((0, 74), (.3, 78), (.6, 81), (1.2, 86), (1.5, 81), (1.8, 78), (2.4, 81), (2.7, 86), (3.0, 90))):
        desk.put('keys', rhodes(m, 1.2, .5), a + t, .8, pan=.3)
        if a + t > L[0] + .5:
            desk.put('keys', rhodes(m - 24, 1.2, .4), a + t + .08, .6, pan=-.4)
    guitar = Guitar(end - shore + 2)
    for i, (t, notes) in enumerate(((0, (55, 62, 67, 71)), (1.2, (55, 62, 67, 71)), (1.8, (57, 61, 64, 69)), (2.4, (57, 61, 64, 69)), (3.0, (57, 64, 69, 73)), (3.3, (57, 64, 69, 73)))):
        guitar.strum(notes, t + .02, .6, ring=.9, spread=.07)
    desk.put('band', guitar.sound(), shore, .7)
    strings((55, 62, 67), shore, shore + 1.8, .3, attack=.5, players=6)
    strings((57, 61, 64), shore + 1.8, end, .4, attack=.4, swell=rise, players=6)


def small():
    """The rumba: things to find, one every two beats."""
    a, end = START['flower'], START['end']
    root = (38, 43, 45, 38)
    for i, bar in enumerate(np.arange(a, end - .05, 4 * BEAT)):
        for beat, up in ((0, 0), (1.5, 7), (2.5, 0), (3, 12)):
            if bar + beat * BEAT < end - .1:
                desk.put('band', round_bass(root[i % 4] + up, .32, .8), bar + beat * BEAT, .9)
        for beat in (0, 2):
            if bar + beat * BEAT < end - .1:
                desk.put('band', drum(.6), bar + beat * BEAT, .8)
    for t in np.arange(a, end - .05, BEAT):
        desk.put('band', clap(.6, 1), t, .5, pan=-.3)
        desk.put('band', clap(.5), t + BEAT / 2, .55, pan=.35)
    guitar = Guitar(end - a + 3)
    for i, t in enumerate(np.arange(0, end - a - .05, BEAT / 2)):
        guitar.strum(CHORDS[('D', 'G', 'A7', 'D')[min(3, int(t / (4 * BEAT)))]], t + .02, .72 if i % 4 == 0 else .5, up=i % 2 == 1, ring=.55)
        if i % 4 == 2:
            guitar.cover(t + BEAT / 4, .5)
    desk.put('band', guitar.sound(), a, .85)
    for t, m in ((0, 78), (.6, 81), (.9, 83), (1.2, 81), (1.8, 78), (2.4, 79), (3.0, 83), (3.3, 86), (3.6, 85), (4.2, 81), (4.8, 86), (5.4, 85), (6.0, 81)):
        desk.put('bells', glock(m, .5), a + t, .5, pan=.2)
    desk.put('touch', game('parakeet0'), START['parakeets'] + .05, 1.2, pan=.4)
    desk.put('touch', game('parakeet2'), START['parakeets'] + .5, .9, pan=-.3)
    desk.put('touch', game('wings')[:, :SR], START['parakeets'] + .4, .5, pan=-.5)
    desk.put('touch', game('cutlery0'), START['cat'] + .1, .6, pan=-.6)
    desk.put('touch', game('clink0'), START['cat'] + .55, .6, pan=-.4)
    desk.put('touch', game('shutter0')[:, int(.3 * SR):int(1.9 * SR)], START['shut'] - .12, 1.6, pan=.2)


def finale():
    a, card = START['end'], CUE['end']['card'][0]
    desk.put('drums', plate(3.4, .8, swell=1.1), a - 1.2, .8)
    desk.put('drums', timpani(38, .9), a)
    desk.put('drums', drum(1.0), a)
    strings((38, 45, 50, 57, 62, 66, 69, 74, 78), a, card + .1, .84, attack=.1, swell=lambda u: 1 - .25 * ease(u), players=10, release=.7)
    desk.put('choir', choir((62, 66, 69, 74), card - a + .3, .7, 'ah', 8, rise=.12, fall=.5), a)
    pattern('plucked', harp, (50, 57, 62, 66, 69, 74, 78, 81), a, card, .15, .7)
    desk.put('drums', timpani(38, .8), card, .9)
    strings((38, 50, 57, 62, 66, 69, 74), card, LENGTH - 1.3, .62, attack=.25, swell=fall, players=9, release=1.2)
    desk.put('choir', choir((62, 66, 69), 2.6, .45, 'oo', 6, rise=.4, fall=1.4, swell=bloom), card)
    for i, m in enumerate((62, 66, 69, 74, 78, 81, 86)):
        desk.put('bells', glock(m, .5), card + .1 + i * .075, .8, pan=i / 3 - 1)
        desk.put('plucked', harp(m - 12, .6), card + i * .075, .9)
    for t, m in ((1.2, 81), (1.8, 78), (2.4, 86)):
        desk.put('bells', celesta(m, .5), card + t, .8)


def motors(d):
    """Many of them far away, and now and then one that is nearer."""
    n = int(d * SR)
    return shape(wide(n), both(hp(45), lp(420))) * wander(n, .6, .7, 1.1) * .5 + shape(wide(n), both(bp(900, .6), lp(2600))) * wander(n, .8, .3, 1) * .12


def places():
    """What one hears where the camera stands."""
    L, wet = CUE, START['rain']
    street, air, day_ = L['street'], L['air']['haze'], START['day']
    for a, b, v in ((L['city']['colour'][0], END['city'] - .4, .8), (street['sun'][0], END['leaves'], .5), (START['air'], day_ + 4.5, .7), (START['parakeets'], END['cat'], .5), (START['end'], START['end'] + 4, .8)):
        desk.bed('motors', motors(b - a), a, v, soft=.4)
    desk.bed('birds', swifts(END['city'] - L['city']['colour'][0] - .3, .5), L['city']['colour'][0], .8, soft=.4)
    desk.bed('birds', swifts(4.0, .5), day_ + 1.0, 1, soft=.6)
    desk.bed('birds', swifts(3.4, .5), START['end'], .9, soft=.6)
    for name, t, pan in (('blackbird0', day_ + .1, -.5), ('blackbird2', day_ + 1.1, .4), ('blackbird1', START['woods'] + .3, -.6), ('blackbird3', START['woods'] + 1.5, .5), ('blackbird2', START['woods'] + 2.5, -.2), ('blackbird0', END['bark'] - 1.0, .6)):
        desk.put('birds', game(name), t, .8, pan=pan)
    desk.bed('people', game('terrace', END['leaves'] - street['sun'][0]), street['sun'][0], .8, soft=.6)
    desk.bed('people', game('terrace', 2.4, 3), START['cat'], .8, soft=.2)
    desk.bed('wind', wind(L['street']['bounce'][0] - street['sky'][0] + .6, lambda u: .15 + .3 * np.sin(np.pi * u), .25), street['sky'][0], .7, soft=.6)
    desk.bed('wind', wind(END['air'] - air[0], lambda u: .2 + .35 * u, .3), air[0], 1, soft=.5)
    start = L['rain']['rain'][0]
    dry = END['paint']
    fade = lambda n: ease(np.arange(n) / SR / (L['rain']['mirror'][1] - start))
    n = int((dry - start) * SR)
    desk.bed('rain', game('rain', dry - start) * fade(n), start, 1.0, soft=.2)
    desk.bed('rain', game('patter', dry - start) * fade(n), start, .9, soft=.2)
    for i, t in enumerate((.2, .75, 1.1, 1.5, 1.8, 2.3, 2.9, 3.4, 4.0, 4.6)):
        desk.put('rain', game(f'drip{i % 4}'), start + t, .9, pan=float(np.sin(i * 2.1) * .8))
    desk.bed('rain', game('rain', 1.2, 4), START['umbrellas'], 1.1, soft=.06)
    desk.bed('rain', game('brolly', 1.2), START['umbrellas'], 1.3, soft=.06)
    desk.bed('leaves', game('leaves', END['bark'] - START['bark']), START['bark'], .8, soft=.1)
    desk.bed('leaves', game('leaves', END['woods'] - START['woods'] + .2, 2), START['woods'], 1, soft=.3)
    desk.bed('sea', lap(START['beach'] - START['harbour'] + .3, .7), START['harbour'], 1, soft=.3)
    desk.bed('sea', game('halyards', START['beach'] - START['harbour'] + .2), START['harbour'], .7, soft=.3)
    surf = game('waves', END['beach'] - START['beach'] + .5, 6)
    desk.bed('sea', surf * (.55 + .75 * window(np.arange(surf.shape[1]) / SR, 1.5, 2.6, .8, 1.2)), START['beach'], 1.5, soft=.25)
    for name, t, pan in (('gull0', START['harbour'] + .5, .6), ('gull2', START['harbour'] + 2.2, -.5), ('gull1', START['beach'] + .7, -.7)):
        desk.put('birds', game(name), t, .8, pan=pan)


def crown():
    """The plane tree over the street. It comes last, for every noise of its own would otherwise change the dice of all that follow."""
    desk.bed('rustle', game('leaves', END['leaves'] - START['leaves'] + .3, 4), START['leaves'] - .1, 1, soft=.35)
    desk.put('rustle', game('sparrow'), START['leaves'] + .35, .5, pan=-.5)
    desk.put('rustle', game('sparrow'), START['leaves'] + 1.9, .4, pan=.6)


for play in (city, light, day, weather, surfaces, nave, woods, water, small, finale, places, crown):
    play()

ROOMS = dict(stage=hall((34, 24, 15), (2.4, 2.1, 1.6, .8), seed=3), church=hall((90, 45, 45), (6.5, 5.8, 3.6, 1.3), wall=.86, seed=7, tail=1.4), yard=hall((14, 11, 5), (.7, .6, .5, .3), seed=5))
LEVEL = dict(strings=-21, plucked=-23, dry=-23, bells=-28, drums=-23, choir=-25.5, church=-19, keys=-23, band=-15.5, touch=-20, air=-31, birds=-33, motors=-34, people=-34, wind=-33, rain=-20.5, leaves=-30, sea=-25, rustle=-29)
WET = dict(strings=('stage', .5), plucked=('stage', .4), bells=('stage', .6), drums=('stage', .45), choir=('stage', .8), church=('church', .62), keys=('stage', .45), band=('yard', .22), touch=('yard', .2), air=('stage', .4), birds=('stage', .15), rustle=('stage', .15))
clock, mix = desk.clock, np.zeros((2, desk.size))
for name, track in desk.tracks.items():
    x = settle(track, LEVEL[name])
    if name in WET:
        room, share = WET[name]
        x = x + ring(x, ROOMS[room])[:, :desk.size] * share
    mix += x
quiet = np.ones_like(clock)
for t, depth in ((START['street'], .92), (START['rain'], .5), (START['nave'], .6), (START['woods'], .45)):
    quiet *= 1 - depth * window(clock, t - .12, t - .01, .16, .06)
mix = mix * quiet * curve(clock, ((0, -.5), (START['street'], 1), (START['day'], 0), (START['rain'], 0), (START['rain'] + .5, 2.5), (START['cobbles'], 3), (START['nave'] - .1, 3), (START['nave'], -.5), (END['woods'], 0), (START['harbour'], 2), (START['beach'], 3.5), (START['flower'], 1.5), (START['end'] - .1, 1.5), (START['end'], -1), (LENGTH, -1))) * (1 - ease((clock - LENGTH + 1.3) / 1.25))
mix = shape(mix, hp(28))[:, :int(LENGTH * SR)]
print('loudness, peak, range:', master(mix, sys.argv[1], lufs=-15.0, top=-2.0)[0])
