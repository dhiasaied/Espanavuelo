"""The sound of the waterfront film: the game as its camera hears it, the sea in step with the waves in the picture, calls, a little music. All made by code.

  node tools/port/listen.mjs work/port/waterfront/heard
  uv run --with numpy,scipy,numba,pillow tools/port/waterfront_sound.py work/port/waterfront

Reads the cut from tools/port/waterfront.mjs, the tapes in <folder>/heard and the vendors' calls in tools/port/calls.
Writes <folder>/sound.wav, 48 kHz, 24 bit, and beside it music.wav and place.wav, the two halves of the mix.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.io import wavfile

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from score2_band import R, SR, both, bp, bump, celesta, ease, hall, hat, hiss, hp, lp, ring, shape, sweep
from score3_band import Guitar, box, pad, rhodes, round_bass, skin, wooden
from score3_desk import Desk, curve, echo, master, save, settle

FOLDER = Path(sys.argv[1])
LEAD = 1.0
OPEN_AIR = hall((70, 110, 30), (1.5, 1.4, 1.1, .5), wall=.5, src=(-6, 16), seed=4, tail=.7)
ROOM = hall((22, 34, 13), (2.2, 2.0, 1.6, .8), seed=3, tail=.9)


def cut():
    """The shots as the film has them, each with the second at which it starts."""
    said = subprocess.run(['node', '--input-type=module', '-e', "const { SHOTS, BEAT } = await import('./tools/port/waterfront.mjs'); console.log(JSON.stringify({ SHOTS, BEAT }))"], cwd=HERE.parent.parent, capture_output=True, text=True, check=True).stdout
    table, at = json.loads(said), 0
    for shot in table['SHOTS']:
        shot['at'] = at
        at += shot['beats']
    return table['SHOTS'], table['BEAT'], at


SHOTS, BEAT, BEATS = cut()
BY = {shot['name']: shot for shot in SHOTS}
DESK = Desk(BEATS, BEAT)
CLOCK, SIZE = DESK.clock, DESK.size
END = BEATS * BEAT


def seconds(d):
    return np.arange(int(d * SR)) / SR


def read(path):
    """A sound file as [left, right] at 48 kHz."""
    if Path(path).suffix == '.flac':
        said = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(path), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        return np.frombuffer(said, np.float32).reshape(-1, 2).T.astype(float)
    rate, x = wavfile.read(path)
    x = np.asarray(x, float) / (np.iinfo(x.dtype).max if x.dtype.kind == 'i' else 1)
    x = np.stack([x, x]) if x.ndim == 1 else x.T
    if rate == SR:
        return x
    n = int(x.shape[1] * SR / rate)
    return np.stack([np.interp(np.arange(n) * rate / SR, np.arange(x.shape[1]), c) for c in x])


COOKED = {}


def cooked(name):
    """A sound of the game itself."""
    if name not in COOKED:
        file = FOLDER / 'cooked' / f'{name}.wav'
        if not file.exists():
            subprocess.run(['node', 'tools/port/cooked.mjs', str(file.parent), name], cwd=HERE.parent.parent, check=True)
        COOKED[name] = read(file)
    return COOKED[name]


def looped(name, start, d, rate=1.0):
    """d seconds of a loop of the game, from any second of it."""
    x = cooked(name)
    at = np.mod((start + seconds(d) * rate) * SR, x.shape[1] - 1)
    i = at.astype(int)
    return x[:, i] * (1 - (at - i)) + x[:, i + 1] * (at - i)


def pitched(x, rate):
    n = int(x.shape[1] / rate)
    return np.stack([np.interp(np.arange(n) * rate, np.arange(x.shape[1]), c) for c in x])


def overlap(shot):
    """Seconds by which the sound of this shot begins before its picture and takes over from the last one."""
    return max(.36, shot.get('blend', 0))


def over(shot, soft=0.0):
    """1 while a shot is seen. It rises and falls together with its neighbours, so that their power adds up to one."""
    i = SHOTS.index(shot)
    a, b = shot['at'] * BEAT, (shot['at'] + shot['beats']) * BEAT
    into = overlap(shot) + soft
    out = overlap(SHOTS[i + 1]) + soft if i + 1 < len(SHOTS) else .1
    rise = ease((CLOCK - a + into / 2) / into) if i else np.ones(SIZE)
    fall = 1 - ease((CLOCK - b + out / 2) / out) if i + 1 < len(SHOTS) else np.ones(SIZE)
    return np.sin(rise * np.pi / 2) * np.sin(fall * np.pi / 2)


def lay(track, x, second, gain=1.0, pan=0.0):
    DESK.put(track, x, 0, gain, pan, second)


def tapes(levels):
    """What the ears of the camera heard in the game, each part of each shot at its own loudness in LUFS."""
    for shot in SHOTS:
        for part, lufs in levels.get(shot['name'], {}).items():
            x = read(FOLDER / 'heard' / f"{shot['name']}-{part}.wav")
            if np.sqrt(np.mean(x ** 2)) < 1e-4:
                print(f"{shot['name']}: the game has no {part} here")
                continue
            y, at = np.zeros((2, SIZE)), int((shot['at'] * BEAT - LEAD) * SR)
            x = x[:, int(shot['from'] * SR) + max(0, -at):]
            at = max(0, at)
            n = min(x.shape[1], SIZE - at)
            y[:, at:at + n] = x[:, :n]
            DESK.track(part)[:] += settle(y * over(shot), lufs)


OMEGA, SLOW = 2 * np.pi / 6.2, 2.6


def lag(x, z):
    return 1.5 * np.sin(x * .011 + z * .007) + 1.1 * np.sin(x * -.006 + z * .017 + 1.3) + .32 * np.sin(x * .058 + z * .049)


def power(k, x, z):
    return np.clip(.62 + .28 * np.sin(k * 2.399 + .6 * np.sin(k * .7)) + .26 * np.sin(x * .045 + z * .031 + k * 1.9) + .22 * np.sin(x * -.083 + z * .052 + k * 3.7), .14, 1.25)


def breaker(strength, travel):
    """One wave: it draws up, falls over, rolls in for `travel` seconds, runs hissing up the sand and drains away. The fall is one second after the start."""
    d = 1 + travel + 4.6
    t = seconds(d)
    fall, sand = t - 1, t - 1 - travel
    low = shape(hiss(len(t)), both(hp(38), bump(105, .9, 9), lp(240, 1)))
    mid = shape(hiss(len(t)), both(hp(260, 1), bump(620, 1.1, 6), lp(2200, 1)))
    high = shape(hiss(len(t)), both(hp(1700, 1), lp(8200, 1)))
    fizz = shape(hiss(len(t)) * (R.random(len(t)) < .02) * 6, both(hp(2600), lp(9000)))
    rise = np.where(fall < 0, np.clip(1 + fall, 0, 1) ** 3 * .5, 1)
    roll = np.exp(-np.maximum(fall, 0) / (travel * .55))
    wash = ease((sand + .9) / 1.1) * np.exp(-np.maximum(sand - .3, 0) / 1.25)
    drain = ease((sand - .9) / .8) * np.exp(-np.maximum(sand - 1.6, 0) / 1.0)
    crash = ease((fall + .12) / .2) * np.exp(-np.maximum(fall, 0) / .8)
    y = low * (rise * roll * 1.5 + wash * .5) + mid * (crash * 1.2 + roll * .42 * (fall > -.1) + wash * .8) + high * (crash * .5 + wash * 1.0 + roll * .16 * (fall > 0)) + fizz * drain * 1.1
    return y * strength ** 1.2 * (1 - ease((t - d + .8) / .8))


def surf(name, lufs, near=1.0):
    """The breakers of a beach shot, each heard when it is seen: the same sums as src/beach/waves.js at five places along the water's edge."""
    shot = BY[name]
    begin, clock = shot['at'] * BEAT, shot.get('clock', 312) + shot['from']
    y = np.zeros((2, SIZE))
    ex, _, ez = shot['eye'][0]
    tx, _, tz = shot['target'][0]
    ahead = np.array([tx - ex, tz - ez]) / np.hypot(tx - ex, tz - ez)
    for u, side in ((0, 0), (14, .5), (26, .75), (12, -.55), (24, -.8)):
        x, z = np.array([ex, ez]) + ahead * (4 + u * .5) + np.array([-ahead[1], ahead[0]]) * u * np.sign(side)
        first = int(np.floor((OMEGA * (clock - 9) + lag(x, z)) / (2 * np.pi)))
        for k in range(first, first + 5):
            strength = float(power(k, x, z))
            reach = np.sqrt(5.5 + 6.5 * strength + .3) - np.sqrt(.3)
            shore = (2 * np.pi * (k + .5) - lag(x, z)) / OMEGA - SLOW * np.sqrt(.3)
            wave = breaker(strength, SLOW * reach * .62)
            at = begin + shore - clock - SLOW * reach * .62 - 1
            dull = shape(wave, lambda w: 1 / np.sqrt(1 + (w / (9000 * near / (1 + u / 18))) ** 2))
            i, a = int(at * SR), (side + 1) * np.pi / 4
            lo, hi = max(0, i), min(SIZE, i + len(dull))
            if hi > lo:
                part = dull[lo - i:hi - i] / (1 + u / 12)
                y[0, lo:hi] += part * np.cos(a)
                y[1, lo:hi] += part * np.sin(a)
    DESK.track('surf')[:] += settle(y * over(shot), lufs)


def bed(track, x, shot, lufs, soft=0.0):
    """Something that sounds all through a shot."""
    a = shot['at'] * BEAT - LEAD
    y = np.zeros((2, SIZE))
    i = max(0, int(a * SR))
    n = min(x.shape[1], SIZE - i)
    y[:, i:i + n] = x[:, :n]
    DESK.track(track)[:] += settle(y * over(shot, soft), lufs)


def long(shot):
    return shot['seconds'] + LEAD + 1.5


def lapping(d, big=1.0, seed=1):
    """Still water against a hull or a quay: slow slaps under it, and air that is caught and let go again."""
    r = np.random.default_rng(seed)
    n = int(d * SR)
    y = np.zeros((2, n))
    t = r.uniform(0, .5)
    while t < d - 1:
        long_, f = r.uniform(.5, 1.1) * big, r.uniform(240, 520) / big
        q = seconds(long_)
        slap = shape(hiss(len(q)), both(hp(120, 1), bump(f, .5, 12), lp(1500, 1))) * np.sin(np.pi * q / long_) ** 2 * r.uniform(.25, 1)
        for _ in range(r.integers(1, 5)):
            at, g = r.uniform(.1, .8) * long_, r.uniform(280, 900) / big
            p = seconds(.07 + .05 * r.random())
            drop = np.sin(2 * np.pi * (g * p + g * 2.2 * p ** 2)) * np.exp(-p * 48) * ease(p / .004) * r.uniform(.1, .5)
            i = int(at * SR)
            m = min(len(drop), len(slap) - i)
            slap[i:i + m] += drop[:m]
        i, a = int(t * SR), (r.uniform(-.8, .8) + 1) * np.pi / 4
        m = min(len(slap), n - i)
        y[0, i:i + m] += slap[:m] * np.cos(a)
        y[1, i:i + m] += slap[:m] * np.sin(a)
        t += r.uniform(.35, 1.1) * big
    return y


def creak(d=.8, pitch=1.0, seed=2):
    """A rope or a gangway that takes the weight of a boat: it sticks and slips."""
    r = np.random.default_rng(seed)
    n = int(d * SR)
    x, at = np.zeros(n), 0.0
    while at < d - .02:
        u = at / d
        x[int(at * SR)] = np.sin(np.pi * u) * r.uniform(.6, 1)
        at += 1 / (pitch * (34 + 38 * np.sin(np.pi * u * .9)) * r.uniform(.93, 1.07))
    return shape(x, both(hp(180), bump(430 * pitch, .3, 16), bump(980 * pitch, .3, 11), lp(3200))) * .5


def crickets(d, seed=5, many=14):
    """Field crickets in the planting behind the beach: three or four pulses of one high tone, again and again, each at its own pace and distance."""
    r = np.random.default_rng(seed)
    n = int(d * SR)
    y = np.zeros((2, n))
    t = np.arange(n) / SR
    for k in range(many):
        f, pace, start, loud = r.uniform(4000, 5000), r.uniform(1.7, 2.9), r.uniform(0, 1), r.uniform(.5, 1) / (1 + k * .45)
        pulse = np.mod(t * pace + start, 1) / pace / r.uniform(.030, .038)
        count = np.floor(pulse)
        e = np.where(count < 4, np.sin(np.pi * np.clip((pulse - count) / .62, 0, 1)) ** 1.4, 0) * (.6 + .1 * np.minimum(count, 3))
        x = np.sin(2 * np.pi * f * t + 6 * r.random()) * e * loud * (.8 + .2 * np.sin(2 * np.pi * .11 * t + 6 * r.random()))
        a = (r.uniform(-.9, .9) + 1) * np.pi / 4
        y += np.stack([x * np.cos(a), x * np.sin(a)])
    return y + ring(y, OPEN_AIR) * .5


def breeze(d, deep=1.0, seed=7):
    """Wind in the open: its pitch climbs as it grows."""
    r = np.random.default_rng(seed)
    t = seconds(d)
    knots = np.arange(0, d + 1, .55)
    y = []
    for _ in (0, 1):
        gust = np.interp(t, knots, np.convolve(r.uniform(0, 1, len(knots) + 2), (.25, .5, .25), 'valid')[:len(knots)])
        y.append(sweep(hiss(len(t)), 180 + 520 * gust, 1.6, 1) * gust ** 1.5 + shape(hiss(len(t)), both(hp(40), lp(130))) * gust * deep)
    return np.stack(y)


def gull(seed, cries=5, top=1200, long=.34):
    """The long call of a yellow-legged gull: a drawn cry, then a row of short ones, each up fast and down slowly."""
    r = np.random.default_rng(seed)
    y, at = np.zeros(int((cries * (long + .16) + 1.2) * SR)), .02
    for k in range(cries):
        d = long * r.uniform(.85, 1.15) * (1.7 if k == 0 and cries > 3 else 1)
        t = seconds(d)
        u = t / d
        f = top * r.uniform(.95, 1.05) * np.interp(u, (0, .14, .4, 1), (.62, 1, .97, .72)) * (1 + .012 * np.sin(2 * np.pi * 31 * t))
        p = 2 * np.pi * np.cumsum(f) / SR
        x = sum(np.sin(n * p + r.uniform(0, 6)) * g for n, g in zip(range(1, 9), (.55, 1, .9, .6, .4, .25, .15, .1)))
        x = shape(x * (1 + .3 * np.sin(2 * np.pi * 74 * t)), both(hp(500), bump(2500, .5, 10), bump(1500, .4, 5), lp(6500)))
        x = x * ease(u / .06) * (1 - ease((u - .55) / .45)) ** 1.2 + shape(hiss(len(t)), bp(2500, 1.5)) * .12 * np.sin(np.pi * u) ** 2
        i = int(at * SR)
        y[i:i + len(x)] += x[:len(y) - i] * r.uniform(.7, 1)
        at += d + r.uniform(.05, .13)
    return y


def splash(seed):
    r = np.random.default_rng(seed)
    t = seconds(1.3)
    y = shape(hiss(len(t)), both(hp(250), bump(700, .9, 9), lp(3000))) * np.exp(-t * 6) * ease(t / .025) * .8
    for _ in range(26):
        i, p, f = int(r.exponential(.28) * SR), seconds(r.uniform(.03, .08)), r.uniform(380, 1500)
        if i + len(p) < len(y):
            y[i:i + len(p)] += np.sin(2 * np.pi * (f * p + f * 3 * p ** 2)) * np.exp(-p * r.uniform(40, 90)) * ease(p / .003) * r.uniform(.05, .35)
    return y


def tread(seed):
    """A foot in dry sand."""
    t = seconds(.24)
    r = np.random.default_rng(seed)
    grains = shape(hiss(len(t)) * (r.random(len(t)) < .12) * 2.4, both(hp(700, 1), lp(5200, 1)))
    return (grains * .7 + shape(hiss(len(t)), both(hp(90), lp(420))) * .8) * np.sin(np.pi * np.clip(t / .24, 0, 1)) ** 1.5


def called(name, shot, calls_at, far, pan, lufs):
    """A vendor's call as it carries over the sand. far: metres when it begins and when it ends."""
    x = read(HERE / 'calls' / f'{name}.flac')
    x = shape(x, both(hp(190), bump(1500, .9, 3), bump(3000, .7, 5), lp(9000, 1)))
    t = np.linspace(0, 1, x.shape[1])
    x = np.tanh(x / np.abs(x).max() * 1.7) * (6 / np.interp(t, (0, 1), far))
    y = np.zeros((2, SIZE))
    i = int((shot['at'] * BEAT + calls_at - shot['from']) * SR)
    a = (np.interp(t, (0, 1), pan) + 1) * np.pi / 4
    y[:, i:i + x.shape[1]] = np.stack([x[0] * np.cos(a), x[1] * np.sin(a)]) * 1.2
    y += ring(y, OPEN_AIR) * .22
    DESK.track('calls')[:] += settle(y, lufs)


def place():
    """Everything that belongs to the pictures."""
    tapes({
        'open': dict(sea=-34, life=-33, rig=-38), 'arrival': dict(sea=-36, life=-35, town=-36), 'surf': dict(sea=-31, life=-34),
        'towels': dict(sea=-31, life=-35), 'beer': dict(sea=-32, life=-34, town=-42), 'breakers': dict(sea=-31, life=-34),
        'bogatell': dict(sea=-31, life=-36), 'food': dict(sea=-33, life=-33, town=-42), 'flagship': dict(sea=-34, life=-31, rig=-33, town=-38),
        'schooner': dict(sea=-34, life=-31, rig=-28, town=-38), 'palau': dict(sea=-35, life=-30, rig=-34, town=-36),
        'sterns': dict(sea=-31, town=-46), 'goodnight': dict(sea=-28, town=-46),
    })
    surf('surf', -19)
    surf('towels', -25, .5)
    surf('beer', -26, .55)
    surf('breakers', -20)
    surf('bogatell', -24, .5)
    surf('food', -28, .45)
    surf('goodnight', -21, .5)
    surf('arrival', -27, .35)
    surf('open', -33, .3)
    for name, lufs, seed in (('open', -24, 3), ('flagship', -23, 4), ('schooner', -24, 8), ('palau', -26, 9), ('sterns', -23, 11)):
        x = lapping(long(BY[name]), 1.4 if name in ('open', 'sterns') else 1.1, seed)
        bed('lap', settle(x, -23) + settle(looped('river', seed, long(BY[name])), -29), BY[name], lufs)
    for name, lufs, deep in (('open', -33, 1), ('arrival', -26, 2), ('towels', -31, 1), ('bogatell', -29, 1.5), ('schooner', -35, .6), ('goodnight', -37, .6)):
        bed('wind', breeze(long(BY[name]), deep, len(name)), BY[name], lufs)
    for name, lufs, start in (('towels', -29, 1.5), ('beer', -26, 0), ('breakers', -29, 4), ('bogatell', -30, 6), ('food', -26, 3), ('palau', -30, 5)):
        talk = looped('terrace', start, long(BY[name])) + looped('crowd', start + 2, long(BY[name]), 1.12) * .6
        bed('people', shape(talk, both(hp(220, 1), lp(3200, 1))), BY[name], lufs)
    for name, lufs, start in (('open', -40, 2), ('flagship', -33, 5), ('schooner', -26, 0), ('palau', -36, 8), ('sterns', -27, 3)):
        bed('rigging', looped('halyards', start, long(BY[name])), BY[name], lufs)
    bed('night', crickets(long(BY['sterns'])), BY['sterns'], -31, .3)
    bed('night', crickets(long(BY['goodnight']), 9), BY['goodnight'], -32, .3)
    at = lambda name, s: BY[name]['at'] * BEAT + s
    for k, (second, cries, top, gain, pan) in enumerate((
        (.7, 4, 1180, .085, -.5), (at('arrival', .3), 5, 1220, .07, .4), (at('arrival', 2.0), 2, 1050, .04, -.6), (at('surf', .7), 3, 1300, .06, -.6),
        (at('towels', .8), 3, 1400, .035, .7), (at('breakers', .4), 3, 1150, .05, .5), (at('bogatell', .7), 3, 1280, .05, -.4),
        (at('flagship', .3), 4, 1200, .09, -.5), (at('schooner', .9), 3, 1100, .075, .5), (at('palau', .7), 2, 1320, .05, -.6), (at('sterns', .8), 2, 1000, .02, .7))):
        lay('gulls', gull(k + 1, cries, top), second, gain, pan)
    for second, rate, gain, pan in ((at('towels', .5), 1.35, .035, -.3), (at('breakers', .9), 1.5, .05, .6), (at('bogatell', .8), 1.25, .03, -.5), (at('palau', .7), .95, .04, .4)):
        lay('laughs', pitched(cooked('laugh'), rate), second, gain, pan)
    for i, (second, gain, pan) in enumerate(((at('breakers', .1), .10, -.6), (at('breakers', 1.2), .06, .3), (at('surf', 1.1), .05, .5))):
        lay('splashes', splash(i), second, gain, pan)
    for name, pace in (('beer', 1.75), ('food', 1.7)):
        steps = int(BY[name]['seconds'] * pace)
        for i in range(steps):
            lay('steps', tread(i), at(name, i / pace + .1), .05 + .10 * i / steps, -.45 if name == 'beer' else 0)
    for i, second in enumerate((.5, 1.6, 2.7)):
        lay('steps', pitched(cooked(f'clink{i % 3}'), .8), at('beer', second), .016 + .006 * i, -.45)
    for i, second in enumerate((.2, .9, 1.4, 1.9)):
        lay('table', cooked(f'cutlery{i % 2}'), at('palau', second), .045, (-.4, .3, -.1, .5)[i])
    lay('table', cooked('clink1'), at('palau', 1.1), .03, .2)
    for name, second, gain, pan, pitch in (('open', 1.6, .05, -.1, .9), ('flagship', 1.1, .05, .4, .75), ('schooner', .3, .10, .2, .8), ('schooner', 1.4, .08, .4, .95)):
        lay('ropes', creak(.9 / pitch, pitch, int(second * 10)), at(name, second), gain, pan)
    lay('bells', cooked('church'), at('palau', .2), .035, -.6)
    called('beer', BY['beer'], BY['beer']['vendors'][0]['calls'][0][0], (12, 9), (-.55, -.35), -17.5)
    called('food', BY['food'], BY['food']['vendors'][0]['calls'][0][0], (12.8, 10), (-.1, .1), -17.5)
    for name, lufs in dict(gulls=-28, laughs=-32, splashes=-29, steps=-34, table=-33, ropes=-37, bells=-34).items():
        DESK.track(name)[:] = settle(DESK.track(name), lufs)
    dry = sum(DESK.tracks[k] for k in ('gulls', 'laughs', 'splashes', 'bells', 'table', 'ropes') if k in DESK.tracks)
    DESK.track('air')[:] = ring(dry, OPEN_AIR) * .5
    return sum(DESK.tracks.values())


CHORDS = {
    'D': (38, (54, 57, 61, 64)), 'G': (43, (57, 59, 62, 66)), 'Em': (40, (55, 59, 62, 66)), 'A': (45, (55, 59, 61, 66)),
    'As': (45, (55, 59, 62, 64)), 'Bm': (47, (57, 61, 62, 66)), 'Fm': (42, (57, 61, 64, 69)), 'D9': (38, (54, 61, 64, 69)),
}
SONG = (
    (0, 'G'), (4, 'As'), (6, 'D'), (10, 'G'), (12, 'Em'), (14, 'A'), (16, 'D'), (18, 'Bm'), (20, 'G'), (24, 'A'), (26, 'D'), (30, 'G'), (32, 'As'), (34, 'Em'), (38, 'A'),
    (40, 'D'), (42, 'Fm'), (44, 'Bm'), (46, 'G'), (48, 'Em'), (50, 'As'), (52, 'G'), (54, 'As'), (56, 'Em'), (58, 'As'), (60, 'D9'),
)
TUNE = (
    (12, ((0, 79), (.5, 81), (1, 83), (2, 81), (2.5, 78), (3, 76))), (16, ((0, 78), (.5, 81), (1.5, 83), (2, 81), (3, 78), (3.5, 76))),
    (26, ((0, 78), (.5, 81), (1.5, 85), (2.5, 83), (3.5, 81))), (30, ((0, 83), (.5, 81), (1.5, 79), (2, 78), (3, 76), (3.5, 78))),
    (40, ((0, 81), (.5, 85), (1.5, 88), (2.5, 85), (3.5, 81))), (44, ((0, 83), (.5, 81), (1.5, 78), (2, 79), (2.5, 78), (3.5, 74))),
)
SLOW_TUNE = ((48, 79, 1.5), (49.5, 78, .5), (50, 76, 2), (52, 81, 1.5), (53.5, 83, .5), (54, 85, 2), (56, 83, 1.5), (57.5, 81, .5), (58, 79, 1.5), (59.5, 76, .5), (60, 78, 3), (63, 81, 1), (64, 78, 5))
GROOVE, DUSK, HOME = 6, 52, 60


def chord(beat):
    return CHORDS[[name for at, name in SONG if at <= beat + 1e-6][-1]]


def music():
    """Guitar, soft skins and a bass for the day; keys for the evening. The groove comes in with the arrival, thins out at dusk and stops on the closing card, where the last chord rings out by itself."""
    desk = Desk(BEATS, BEAT)
    guitar = Guitar(desk.seconds)
    swing = .015
    late = lambda step: swing if step % 2 else 0
    cuts = {shot['at'] for shot in SHOTS}
    for k, m in enumerate((55, 62, 66, 69, 74, 69, 66, 62, 57, 62, 64, 69)):
        guitar.pluck(k % 6, m, (.25 + k * .5) * BEAT + R.normal(0, .005), .36 + .02 * (k % 3), 1.4)
    for k, lift in enumerate((.24, .28, .33, .38)):
        guitar.strum(chord(5)[1], (5 + k * .25) * BEAT, lift, bool(k % 2), .3, 4, .012)
    for cell in range(GROOVE, DUSK, 2):
        root, notes = chord(cell)
        guitar.pluck(0 if root < 45 else 1, root + (12 if root < 40 else 0), cell * BEAT, .46, .7)
        for eighth in (0, 1, 3) if cell % 4 else (1, 2, 3):
            guitar.strum(notes, (cell + eighth / 2) * BEAT + late(eighth), .44 if eighth in (0, 3) else .34, bool(eighth % 2), .4, 4, .012)
        if cell in cuts:
            guitar.strum(notes, cell * BEAT, .56, False, .9, 4, .016)
    for cell in range(DUSK, HOME, 2):
        root, notes = chord(cell)
        for k, m in enumerate((root + 12, *notes[1:])):
            guitar.pluck(1 + k, m, (cell + k * .5) * BEAT + R.normal(0, .004), .38, 1.0)
    for k, m in enumerate((50, 57, 62, 66, 69, 76)):
        guitar.pluck(k, m, HOME * BEAT + k * .022, .46, 2.2)
    for k, (beat, m) in enumerate(((2, 69), (2.5, 74), (3, 78), (4, 50), (4.04, 62), (4.08, 69), (4.12, 76), (5, 81))):
        guitar.pluck((3, 4, 5, 0, 2, 3, 4, 5)[k], m, (HOME + beat) * BEAT, .36, 2.4)
    desk.track('guitar')[:, :guitar.size] = guitar.sound()[:, :desk.size]
    for cell in range(GROOVE, HOME, 2):
        root = chord(cell)[0]
        fifth = root + 7 if root < 43 else root - 5
        desk.put('bass', round_bass(root, .55, .55), cell)
        if cell < DUSK:
            desk.put('bass', round_bass(root, .16, .30), cell + 1)
        desk.put('bass', round_bass(fifth, .26, .42), cell + 1.5, late=swing)
    for beat, v in ((HOME, .55), (HOME + 4, .42)):
        desk.put('bass', round_bass(38, 2.0, v), beat)
    for cell in range(GROOVE, HOME, 4):
        for step, (m, v, kind) in enumerate(((55, .34, 'tip'), (55, .16, 'tip'), (55, .46, 'slap'), (55, .20, 'tip'), (55, .30, 'tip'), (50, .30, 'open'), (50, .42, 'open'), (50, .50, 'open'))):
            beat = cell + step / 2
            if beat < HOME:
                desk.put('skins', skin(m, v * (.6 if beat >= DUSK else 1) * R.uniform(.88, 1.1), kind), beat, .8, .25, late(step))
    for step, v in enumerate((.26, .32, .40, .50)):
        desk.put('skins', skin(50 + step, v, 'open'), GROOVE - 1 + step / 4, .8, .1)
    for beat in range(GROOVE, DUSK):
        if beat % 2 == 0:
            desk.put('box', box(.55 if beat in cuts else .42), beat)
        elif beat % 4 == 1:
            desk.put('box', box(.30), beat + .5, late=swing)
    desk.put('box', box(.5), HOME)
    for step in range((HOME - GROOVE) * 4):
        beat = GROOVE + step / 4
        soft = .6 if beat >= DUSK else 1
        desk.put('shaker', hat((.12, .07, .22, .08)[step % 4]), beat, soft, -.3, R.normal(0, .0025))
    for at, notes in TUNE:
        for beat, m in notes:
            desk.put('bars', wooden(m, .5), at + beat, 1, .2, R.normal(0, .004))
    for beat, m, d in SLOW_TUNE:
        desk.put('keys', rhodes(m, d * BEAT, .34), beat, 1, -.1)
    for at, d in ((48, 2), (50, 2), (52, 2), (54, 2), (56, 2), (58, 2), (60, 4), (64, 5)):
        root, notes = chord(at)
        for k, m in enumerate((root + 12, *notes)):
            desk.put('keys', rhodes(m, d * BEAT, .22), at, .9, -.3 + k * .15, k * .015)
    for at, d, v in ((0, 4, .5), (4, 2, .5), (52, 2, .45), (54, 2, .5), (56, 2, .55), (58, 2, .6), (60, 5.5, .8)):
        root, notes = chord(at)
        desk.put('pad', pad((root, *notes), d * BEAT, v, 760, .5 if at else .9, 1.4), at)
    for k, m in enumerate((74, 78, 81, 85, 90)):
        desk.put('stars', celesta(m, .32), HOME + k * .25, .8, -.5 + k * .25)
    desk.put('stars', celesta(86, .28), HOME + 4.5, .8, .3)
    levels = dict(guitar=-21.5, bass=-24.5, skins=-26.5, box=-29, shaker=-34, bars=-24.5, keys=-25, pad=-27, stars=-31)
    t = {name: settle(x, levels[name]) for name, x in desk.tracks.items()}
    t['bars'] = t['bars'] + echo(t['bars'], BEAT * .75, .30, 3)
    wet = ring(t['guitar'] * .5 + t['skins'] * .4 + t['bars'] * .7 + t['keys'] * .8 + t['pad'] * .6 + t['stars'], ROOM) * .34
    return sum(t.values()) + wet


def mix():
    around, tune = place(), music()
    calls = [(BY[n]['at'] * BEAT + c[0] - BY[n]['from'], c[1]) for n in ('beer', 'food') for c in BY[n]['vendors'][0]['calls']]
    duck = np.zeros(SIZE)
    for at, d in calls:
        duck = np.maximum(duck, ease((CLOCK - at + .35) / .35) * (1 - ease((CLOCK - at - d) / .8)))
    day, harbour, evening = (BY[name]['at'] * BEAT for name in ('arrival', 'flagship', 'sterns'))
    tune = tune * 10 ** (-3 * duck / 20) * curve(CLOCK, [(0, -1.5), (day, -3), (harbour, -3), (evening, -3), (evening + 2, -2), (END, -1)])
    begin, end = ease(CLOCK / .25), lambda seconds: 1 - ease((CLOCK - END + seconds) / (seconds - .03))
    return around * begin * end(1.1), tune * begin * end(.6)


if __name__ == '__main__':
    around, tune = mix()
    n = int(round(END * SR))
    save(around[:, :n], str(FOLDER / 'place.wav'))
    save(tune[:, :n], str(FOLDER / 'music.wav'))
    found, gain = master((around + tune)[:, :n], str(FOLDER / 'sound.wav'), -15.0, -2.2)
    print('loudness %.1f LUFS, true peak %.1f dB, range %.1f LU' % found)
