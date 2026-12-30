"""The house as an orchestra (tools/score3.py): every sound of Norrsken House made from how it comes about.

Nothing is recorded. A function gives one channel, or two where the thing is wide. `v` is how hard it is done, 0 to 1.
"""
import numpy as np
from score2_band import R, SR, _bow, both, bump, ease, hiss, hp, hz, lp, modal, once, sec, shape, sweep
from score2_city import add, breath, samples, stereo, thud, wander, wide

GATE = 93


@once
def beep(m=GATE, d=.15, v=.6):
    """The reader at the gate: a small piezo disc in a plastic box. Its note is the first of the tune."""
    t = sec(d + .12)
    f = hz(m)
    disc = sum(g * np.sin(2 * np.pi * f * k * t) for k, g in ((1, 1), (2, .10), (3, .24), (5, .07)) if f * k < 19000)
    box = .22 * np.sin(np.pi * f * t)
    held = ease(t / .0012) * (1 - ease((t - d) / .012))
    ringing = .05 * np.sin(2 * np.pi * f * t) * np.exp(-np.maximum(t - d, 0) * 34) * (t > d)
    return ((disc + box) * held + ringing) * v * .22


def gate(d=.62, v=.6):
    """Two leaves of glass run into the wall: motor up, rollers, a soft stop."""
    n = samples(d + .25)
    t = np.arange(n) / SR
    u = np.clip(t / d, 0, 1)
    speed = np.sin(np.pi * u ** .8) ** .7
    motor = _bow(150 + 190 * speed, hiss(n) * .3) * speed * .10
    rollers = shape(hiss(n), both(hp(700), bump(2400, .8, 5), lp(6500))) * speed * .13 * wander(n, 60, .6, 1)
    y = shape(motor, both(hp(120), lp(1800))) + rollers
    add(y, modal(1, ((640, .5, .03), (1750, .4, .02), (3100, .3, .012)), .06, .6, 2600), 0, .24)
    add(y, thud(.5, 82), d, .5)
    return y * v


def revolving(d, v=.6):
    """The revolving door: brushes on the floor, wings that push the air, the drum that turns above."""
    n = samples(d)
    t = np.arange(n) / SR
    u = t / d
    speed = ease(u / .22) * (1 - .55 * ease((u - .62) / .38))
    turn = np.cumsum(speed) / SR * 1.9
    wing = .28 + .72 * np.abs(np.sin(np.pi * turn)) ** 1.6
    brush = np.stack([sweep(hiss(n), 700 + 2300 * wing * speed, .8, 1) for _ in (0, 1)]) * wing * speed * .95
    air = shape(wide(n), both(hp(70), lp(420))) * wing * speed * .50
    drum = shape(_bow(31 + 26 * speed, hiss(n)), both(hp(60), lp(420))) * speed * .10
    side = np.sin(2 * np.pi * turn * .5) * .5
    return (brush + air + drum) * np.stack([1 - side, 1 + side]) * v * (1 - ease((u - .93) / .07))


def grind(d, v=.6):
    """Burrs start, beans crack between them, the motor runs out."""
    n = samples(d + .10)
    t = np.arange(n) / SR
    run = ease(t / .018) * (1 - ease((t - d) / .09))
    spin = 104 * (.55 + .45 * ease(t / .05)) * (1 - .4 * ease((t - d) / .10))
    turn = np.cumsum(spin) / SR
    teeth = .35 + .65 * np.maximum(0, np.sin(2 * np.pi * turn * 2)) ** 1.5
    motor = shape(_bow(spin, hiss(n) * .8), both(hp(80), bump(310, .5, 8), bump(1050, .4, 7), lp(3200)))
    whine = np.sin(2 * np.pi * turn * 11 + .8 * np.sin(2 * np.pi * turn)) * .10
    beans = np.tanh(hiss(n) * (.35 + 1.3 * wander(n, 95, 0, 1) ** 3)) * teeth
    beans = shape(beans, both(hp(420), bump(1350, .6, 9), bump(3300, .7, 6), lp(7800)))
    return np.tanh((motor * .42 + whine + beans * .55) * 1.5) * run * v * .34


@once
def steam(d=.16, v=.5):
    """The wand is opened for a moment."""
    t = sec(d + .08)
    return shape(hiss(len(t)), both(hp(2600, 3), bump(5600, .5, 7), lp(13000))) * ease(t / .004) * np.exp(-np.maximum(t - d * .35, 0) * 3.2 / d) * v * .34


def milk(d, v=.6):
    """Steam goes into cold milk: it tears first, then rolls, and the jug sings lower as it warms."""
    n = samples(d)
    t = np.arange(n) / SR
    u = t / d
    tear = sweep(hiss(n), 6200 - 3900 * ease(u / .7), 1.1, 1) * (.75 - .35 * u) * wander(n, 34, .65, 1.1)
    roll = sweep(hiss(n), 520 - 170 * u, 3.5, 1) * ease((u - .12) / .4) * 1.5 * wander(n, 22, .5, 1.2)
    return (tear * .42 + roll * .55) * ease(t / .012) * (1 - ease((u - .86) / .14)) * v * .8


PORCELAIN = ((1, 1, .30), (1.0045, .5, .26), (1.83, .42, .16), (2.74, .30, .10), (3.61, .22, .07), (5.2, .10, .04))


@once
def cup(m=98, v=.5, settle=1):
    """A cup is put on its saucer: it touches, and comes to rest."""
    y = np.zeros(int(.5 * SR))
    f = hz(m)
    add(y, modal(f, PORCELAIN, .42, .5, 5200, .0002), 0, .5)
    if settle:
        for at, g, q in ((.031, .34, 1.12), (.058, .20, .97), (.079, .10, 1.12)):
            add(y, modal(f * q, PORCELAIN[:4], .2, .3, 6000, .0002), at * R.uniform(.9, 1.1), g * .5)
    return y * v * .42


@once
def clink(m=86, v=.6):
    """Two mugs meet: thick stoneware, a full note and a long one above it."""
    f = hz(m)
    body = modal(f, ((1, 1, .75), (1.003, .6, .6), (2.32, .5, .34), (3.85, .3, .18), (5.6, .16, .08)), 1.0, .5, 4200, .0002)
    other = modal(f * 1.335, ((1, .5, .4), (2.4, .3, .2), (4.1, .16, .09)), .6, .2, 5200, .0002)
    y = body * .8
    add(y, other, .0016, .6)
    return y * v * .30


def tray(v=.5):
    """The key of a laptop goes down and comes up."""
    q = R.uniform(.90, 1.12)
    y = np.zeros(int(.16 * SR))
    for at, g, low in ((0, 1, 1), (.068, .34, 1.35)):
        t = sec(.05)
        plate_ = modal(q * low, ((205, .8, .030), (520, .7, .024), (1480, .35, .014)), .05, 0, 2000, .0010)
        cap = shape(hiss(len(t)), both(hp(900), bump(2300 * q, .5, 8), lp(5200))) * np.exp(-t * 190) * ease(t / .0009)
        add(y, plate_ * .5 + cap * .8, at, g * .5)
    return y * v


def spacebar(v=.6):
    y = np.zeros(int(.2 * SR))
    for at, g in ((0, 1), (.082, .30)):
        t = sec(.07)
        cap = shape(hiss(len(t)), both(hp(400), bump(1200, .6, 7), lp(4200))) * np.exp(-t * 130) * ease(t / .001)
        add(y, modal(1, ((148, 1, .050), (365, .8, .035), (980, .35, .018)), .07, 0, 2000, .0012) * .7 + cap * .6, at, g * .5)
    return y * v


def printer(m=57, d=.12, v=.5):
    """One run of the carriage: a belt that zips at a note, a plastic lid that rattles, a click where it turns."""
    t = sec(d + .04)
    f = hz(m) * (.90 + .10 * ease(t / .02))
    held = ease(t / .004) * (1 - ease((t - d) / .025))
    belt = np.exp(-((np.cumsum(f) / SR) % 1) * 7)
    zip_ = shape(belt * (.35 + hiss(len(t)) * .9), both(hp(500), bump(1700, .5, 8), bump(3900, .5, 9), lp(8500))) * .34
    y = zip_ * held
    add(y, modal(1, ((210, .7, .025), (560, .6, .02), (1350, .3, .01)), .06, .8, 1700, .0008), 0, .34)
    add(y, modal(1, ((260, .5, .02), (700, .4, .015)), .05, .5, 2000, .0008), d, .12)
    return y * v


def lift(d, m0, m1, v=.5):
    """The cabin goes up: the winch slides from one note to another."""
    n = samples(d)
    u = np.linspace(0, 1, n)
    f = hz(m0 + (m1 - m0) * ease(u))
    winch = shape(_bow(f, hiss(n) * .15) + .5 * _bow(f * 2.004, hiss(n) * .1), both(hp(70), bump(330, .7, 5), lp(1100)))
    return (winch * .16 + shape(hiss(n), both(hp(90), lp(420))) * .10) * ease(u / .1) * ease((1 - u) / .08) * v


@once
def arrive(m=81, v=.5):
    """The lift is there: one soft plate, no Christmas in it."""
    return modal(hz(m), ((1, 1, .9), (1.002, .4, .8), (2.02, .16, .35), (3.9, .05, .12)), 1.1, .10, 1800, .002) * v * .34


def tread(v=.6, heel=1):
    """A shoe on the wooden stairs: heel, hollow board, sole."""
    y = np.zeros(int(.4 * SR))
    q = R.uniform(.94, 1.07)
    for at, g, high in ((0, 1, 1), (.052, .42, 1.25)):
        t = sec(.12)
        board = modal(q * high, ((118, .9, .11), (232, .9, .09), (415, .7, .065), (742, .45, .045), (1290, .25, .03)), .24, 0, 900, .0010)
        leather = shape(hiss(len(t)), both(hp(260), bump(850, .7, 7), lp(3600))) * np.exp(-t * 75) * ease(t / .001)
        add(y, board * .42 + np.pad(leather, (0, len(board) - len(leather))) * .5, at, g if heel or not at else 0)
    return y * v


def knock(v=.6):
    """The barista empties the filter: metal on a rubber bar over a wooden drawer."""
    y = np.zeros(int(.3 * SR))
    t = sec(.09)
    add(y, modal(1, ((196, 1, .085), (322, .9, .07), (560, .7, .045), (905, .4, .03)), .2, 0, 1100, .0008), 0, .62)
    add(y, shape(hiss(len(t)), both(hp(350), bump(1100, .7, 6), lp(4200))) * np.exp(-t * 95) * ease(t / .0008), 0, .62)
    add(y, modal(1, ((1130, .5, .045), (1870, .3, .035)), .10, 0, 3400, .0006), .001, .14)
    return y * v


@once
def drop(m=86, v=.5):
    """A drop falls into water: the bubble it leaves shrinks, so its note climbs to where it belongs."""
    t = sec(.30)
    f = hz(m) * (1 - .30 * np.exp(-t * 42))
    ring = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (13 + hz(m) / 160)) * ease(t / .0018)
    tick = shape(hiss(len(t)), both(hp(2500), lp(9000))) * np.exp(-t * 700) * .30
    return (ring + tick) * v * .36


def bubbles(d, rate, low=300, high=1500, v=.5):
    """Air on its way up. rate: how many a second, a number or a curve over 0..1."""
    n = samples(d + .3)
    y = np.zeros((2, n))
    at = 0.0
    while at < d:
        f = np.exp(R.uniform(np.log(low), np.log(high)))
        t = sec(min(.20, 26 / f + .03))
        x = np.sin(2 * np.pi * (f * t + f * R.uniform(.6, 2.4) * t * t)) * np.exp(-t * f / 14) * ease(t / .002)
        add(y, stereo(x, R.uniform(-.8, .8)), at, R.uniform(.25, 1) * (420 / f) ** .3)
        at += R.exponential(1 / max(.5, rate(at / d) if callable(rate) else rate))
    return y * v * .22


def splash(v=.9):
    """A body goes in: the slap of the surface, the hollow that falls shut behind it, the drops that come down after, and the water that closes over the ears."""
    n = samples(2.6)
    t = np.arange(n) / SR
    y = np.zeros((2, n))
    corner = 420 + 8800 * np.exp(-np.maximum(t - .10, 0) * 4.2)
    crown = ease(t / .006) * (.55 * np.exp(-t * 16) + .75 * ease(t / .09) * np.exp(-np.maximum(t - .09, 0) * 5.0) + .10 * np.exp(-t * 1.6))
    for c in (0, 1):
        y[c] = sweep(hiss(n) * wander(n, 60, .45, 1.1), corner, .75, 0) * crown * .62
    hollow = np.sin(2 * np.pi * (62 * t + 1.6 * (1 - np.exp(-13 * t)))) * np.exp(-t * 6.5) * ease(t / .006) * .42
    shut = np.maximum(t - .17, 0)
    hollow += np.sin(2 * np.pi * (96 * shut + 45 * shut * shut)) * np.exp(-shut * 9) * ease(shut / .02) * .36
    y += hollow
    for _ in range(70):
        add(y, stereo(drop(float(R.uniform(74, 100)), .6), R.uniform(-.9, .9)), .16 + abs(R.normal(0, .42)), R.uniform(.08, .40))
    add(y, bubbles(2.0, lambda u: 90 * (1 - u) ** 2 + 4, 240, 1300, .9), .16, .95)
    return y * v


def under(d, v=.5):
    """What one hears with the ears under water: one's own weight, and the pump of the pool far away."""
    n = samples(d)
    t = np.arange(n) / SR
    bed = shape(wide(n), both(hp(38), lp(190, 3))) * wander(n, 1.5, .55, 1)
    pump = sum(np.sin(2 * np.pi * f * t + f) * g for f, g in ((49, .5), (98, .3), (147, .16), (196, .08))) * .10
    return (bed * .85 + pump) * v


def lap(d, v=.5):
    """Small waves against the tiles."""
    n = samples(d)
    y = shape(wide(n), both(hp(180), lp(1400))) * wander(n, 2.2, 0, 1) ** 2.4 * .34
    add(y, bubbles(d, 5, 420, 1700, .8), 0, .5)
    return y[:, :n] * v


def sigh(d=1.5, v=.5):
    """All the air goes out, with a little voice in it: at last."""
    n = samples(d)
    u = np.linspace(0, 1, n)
    f = 128 * (1.05 - .34 * u) * (1 + .012 * wander(n, 14, -1, 1))
    source = _bow(f, hiss(n) * 1.2) * (.75 - .55 * u) + hiss(n) * .62
    mouth = lambda w: np.exp(-(np.log2(w / 640) / .30) ** 2) + .55 * np.exp(-(np.log2(w / 1150) / .26) ** 2) + .22 * np.exp(-(np.log2(w / 2500) / .28) ** 2) + .05
    return shape(shape(source, both(hp(120), lp(1500, 1))), mouth) * np.sin(np.pi * u ** .45) ** 1.4 * v * .60


def inhale(d=1.0, v=.5):
    return breath(d, v)


def hum(m=GATE - 12, d=.42, v=.6):
    """A telephone on a wooden table: a small motor two octaves below, and the table that answers with the note `m`."""
    t = sec(d + .10)
    held = ease(t / .006) * (1 - ease((t - d) / .06))
    f = hz(m - 24) * (.90 + .10 * ease(t / .05)) * (1 - .10 * ease((t - d) / .08))
    turn = np.cumsum(f) / SR
    weight = np.exp(-(turn % 1) * 5) - .2
    motor = shape(weight, both(hp(120), lp(900))) * .55
    note = np.sin(2 * np.pi * turn * 4) * (.55 + .45 * np.sin(2 * np.pi * turn)) * .42
    rattle = shape(np.maximum(0, weight - .35) * hiss(len(t)), both(hp(1500), bump(3300, .6, 7), lp(8000))) * .55
    y = (motor + note + rattle) * held
    add(y, modal(1, ((240, .7, .03), (900, .5, .02)), .06, .7, 2000, .0004), 0, .22)
    return y * v * .62


def slide(d, m0, m1, v=.5):
    """A mug is pushed over the table and glides on by itself: its foot sticks and slips, slower and lower, until it stands."""
    n = samples(d)
    u = np.linspace(0, 1, n)
    speed = ease(u / .10) * (1 - u) ** .55
    f = hz(m1 + (m0 - m1) * (1 - ease(u / .8)))
    foot = shape(_bow(f, hiss(n) * 1.1) * wander(n, 40, .6, 1), both(hp(240), bump(900, .8, 5), lp(3600))) * .15
    grain = sweep(hiss(n), 700 + 1700 * speed, 1.1, 1) * wander(n, 70, .5, 1) * .42
    y = np.concatenate([(foot + grain) * speed, np.zeros(int(.5 * SR))])
    add(y, clink(m1 + 12, .8), d, .34)
    return y * v


@once
def finger(v=.5):
    """A fingertip on a sheet of paper on a table."""
    t = sec(.09)
    return (modal(1, ((165, 1, .05), (340, .7, .04), (720, .35, .02)), .09, 0, 1200, .0010) * .5 + shape(hiss(len(t)), both(hp(600), lp(3800))) * np.exp(-t * 190) * ease(t / .0008) * .35) * v


@once
def tick(tock=0):
    """The clock on the wall of the meeting room."""
    f = .80 if tock else 1
    return modal(f, ((1180, .8, .030), (2420, .7, .020), (3650, .5, .014), (640, .5, .035)), .07, 1.0, 3000, .0002) * .22


@once
def pip(m=81, v=.5):
    """The list of answers: a small soft mark of the game."""
    t = sec(.10)
    return (np.sin(2 * np.pi * hz(m) * t) + .18 * np.sin(4 * np.pi * hz(m) * t)) * np.exp(-t * 44) * ease(t / .0015) * v * .24


def sleeve(d=.35, v=.5):
    """An arm goes out, a card between two fingers."""
    n = samples(d)
    u = np.linspace(0, 1, n)
    return shape(hiss(n), both(hp(500), lp(4200))) * np.sin(np.pi * u) ** 2 * wander(n, 30, .5, 1) * v * .16


def swifts(d, v=.5, flocks=3):
    """The birds of a Barcelona summer: they chase each other over the roofs and scream."""
    n = samples(d)
    y = np.zeros((2, n + SR))
    for _ in range(flocks):
        start, across = R.uniform(0, max(.1, d - .8)), R.uniform(-.9, .9)
        for _ in range(int(R.integers(3, 6))):
            t = sec(R.uniform(.35, .75))
            u = t / t[-1]
            f = (3900 + 1500 * np.sin(np.pi * u ** .6) - 700 * u) * R.uniform(.94, 1.06) * (1 + .05 * np.sin(2 * np.pi * 74 * t))
            p = 2 * np.pi * np.cumsum(f) / SR
            x = (np.sin(p) + .3 * np.sin(2 * p)) * (.5 + .5 * np.sin(2 * np.pi * 74 * t)) ** 1.5
            add(y, stereo(x * np.sin(np.pi * u) ** .8, across), start + R.uniform(0, .5), R.uniform(.3, 1) * .07)
    return y[:, :n] * v
