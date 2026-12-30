"""The sound of the film of the races: what the game made of each take, in step with it, the voices, the music, and winds, knocks and signals where the cut asks for them.

    node tools/drive/races/film.mjs join <size>                                                      says where each take begins
    node tools/drive/races/film.mjs cook                                                             the few sounds of the game that are used by themselves
    uv run --with numpy,scipy,numba,pillow tools/drive/races/sound.py <size>    writes work/races/<size>/sound.wav at -14 LUFS, and each part beside it
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path[:0] = [str(ROOT / 'tools'), str(HERE)]
from music import boom
from score2_band import SR, both, bump, db, ease, hiss, hp, lp, sec, shape, sweep
from score3_desk import master, save, settle, window

WORK = ROOT / 'work/races'
PICTURE = SR // 60
MIX = dict(lamp=(-6, 6), line=(0, 6), wheel=(2, 6), front=(2, 6), diss=(-2, 6), dry=(-6, 4), scratch=(-2, 6), hands=(3, 0), green=(-60, -60), launch=(5, 4), chase=(1, 5), turn=(1, 5), above=(3, 8), seat=(1, 5), slow=(0, 6), bonnet=(1, 5), brake=(1, 5), panic=(0, 2), miss=(3, 5), plunge=(-3, 8), sorry=(-60, 8), smile=(-2, 2), boost=(1, 5), finish=(0, 5), water=(2, 10))
FAR = ('launch', 'above', 'plunge', 'water')


def stereo(x):
    return x if x.ndim == 2 else np.stack([x, x])


def panned(x, side):
    return stereo(x) * np.array([[np.sqrt(1 - side)], [np.sqrt(1 + side)]])


def read(name):
    """One of the game's own sounds, or a recording that lies beside this file: voices/, effects/."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(HERE / name if '/' in name else WORK / 'cooked' / f'{name}.wav'), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(float)


def passing(x, warm, rows):
    """A car as somebody beside the road hears it: louder, brighter and higher as it comes, and across from ear to ear."""
    n = x.shape[1]
    at, k = np.arange(n) / PICTURE - warm, np.arange(len(rows))
    eye = np.array([r['eye'] for r in rows])
    turn = np.array([r['turn'] for r in rows])
    dx, dz = np.array([r['x'] for r in rows]) - eye[:, 0], np.array([r['z'] for r in rows]) - eye[:, 2]
    far = np.interp(at, k, [r['d'] for r in rows])
    side = np.interp(at, k, np.clip((dx * np.cos(turn) - dz * np.sin(turn)) / np.maximum(np.hypot(dx, dz), .5), -.9, .9))
    late = np.stack([np.interp(np.arange(n) - far / 343 * SR, np.arange(n), c) for c in x])
    dull = np.stack([sweep(c, 900 + 15000 * np.exp(-far / 30), .7, 0) for c in late])
    middle = dull.mean(0)
    return (.35 * dull + .65 * np.stack([middle * np.sqrt(1 - side), middle * np.sqrt(1 + side)])) * 6 / (6 + np.maximum(0, far - 3))


def street(town, signals):
    """Everything but the cars. Once the echo of the metro is up (src/transit/echo.js) the town goes through the bus of the signals too, and must not be counted twice."""
    power = (town ** 2).sum()
    if power < 1e-6 or (town * signals).sum() / power > .7:
        return signals
    return town + signals


def whoosh(d, v=.7, low=300, high=4200):
    """Air pushed aside: up and away again, from one ear to the other."""
    t = sec(d)
    u = t / d
    e = np.sin(np.pi * u ** .8) ** 2
    y = np.stack([sweep(hiss(len(t)), low * (high / low) ** e, .8, 1) for _ in (0, 1)])
    return y * e * v * np.stack([np.sqrt(1.8 - 1.6 * u), np.sqrt(.2 + 1.6 * u)]) * .5


def rev(idle, run, d, top, v):
    """Somebody on the grid plays with the pedal."""
    t = sec(d)
    up = ease(t / .16) * np.exp(-np.maximum(t - .20, 0) * 4.2)
    y = np.zeros((2, len(t)))
    for x, gain, share in ((idle, 1 - .7 * up, 1.0), (run, up, .62)):
        n = x.shape[1]
        y += np.stack([np.interp(np.cumsum((1 + (top - 1) * up) * share) % n, np.arange(n), c, period=n) for c in x]) * gain
    return y * ease(t / .05) * ease((d - t) / .12) * (.45 + .55 * up) * v


def light(hertz, seconds, v):
    """The start lights, as src/drive/race/index.js has them sound: a square wave that dies away."""
    t = sec(seconds + .05)
    x = sum(np.sin(2 * np.pi * hertz * k * t) / k for k in range(1, 14, 2))
    return x * np.minimum(t / .004, 1) * 10 ** (-3 * np.maximum(t - .004, 0) / seconds) * v


def tick(v):
    """A finger on a button."""
    t = sec(.05)
    return (np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 180) + shape(hiss(len(t)), both(hp(1500), lp(8000))) * np.exp(-t * 500)) * v * .5


def follow(x, slow=.35):
    """How loud a track is from moment to moment, 0 to 1."""
    block = SR // 100
    e = np.sqrt((x[:, :x.shape[1] // block * block].reshape(2, -1, block) ** 2).mean((0, 2)))
    out, held, k = np.zeros(len(e)), 0, np.exp(-block / SR / slow)
    for i, v in enumerate(e):
        out[i] = held = max(v, held * k)
    return np.interp(np.arange(x.shape[1]), np.arange(len(out)) * block, out / (np.percentile(out, 95) + 1e-9)).clip(0, 1)


class Film:
    """The tracks of one cut. Places are beats, 24 pictures each. MIX: decibels for the car and for the street in each shot. FAR: the shots whose camera stands or flies away from the car."""

    def __init__(self, size):
        self.takes = WORK / size
        cut = json.loads((self.takes / 'cut.json').read_text())
        self.shots, self.n = cut['shots'], cut['end'] * PICTURE
        self.clock = np.arange(self.n) / SR
        self.at = {s['id']: s['at'] for s in self.shots}
        self.tracks = {k: np.zeros((2, self.n)) for k in ('car', 'town', 'effects', 'bed', 'voices')}

    def place(self, track, x, sample, gain=1.0):
        i, x = int(round(sample)), stereo(x)
        if i < 0:
            x, i = x[:, -i:], 0
        k = min(x.shape[1], self.n - i)
        if k > 0:
            self.tracks[track][:, i:i + k] += x[:, :k] * gain

    def put(self, x, beat, gain=1.0, late=0.0, track='effects'):
        self.place(track, x, beat * 24 * PICTURE + late * SR, gain)

    def between(self, a, b, rise, fall):
        return window(self.clock, a * .4, b * .4, rise, fall)

    def game(self):
        """The takes, each a breath longer than its picture."""
        for s in self.shots:
            sound = np.fromfile(self.takes / s['id'] / 'sound.f32', np.float32).reshape(-1, 8).T.astype(float)
            log = json.loads((self.takes / s['id'] / 'log.json').read_text())
            warm, rows = log['warm'], log['rows']
            first = (warm + s['from']) * PICTURE
            last = first + s['frames'] * PICTURE
            before, after = min(first, int(.012 * SR)), min(sound.shape[1] - last, int(.22 * SR))
            fade = np.concatenate([ease(np.linspace(0, 1, before)), np.ones(last - first), ease(np.linspace(1, 0, after)) ** 1.5])
            car = passing(sound[2:4], warm, rows) if s['id'] in FAR else sound[2:4]
            for track, x, gain in (('car', car, MIX[s['id']][0]), ('town', street(sound[4:6], sound[6:8]), MIX[s['id']][1])):
                self.place(track, x[:, first - before:last + after] * fade, s['start'] * PICTURE - before, db(gain))

    def voices(self):
        """Every line at the second its lips move, a little to the side of whoever speaks."""
        for s in self.shots:
            for q in s['says']:
                self.place('voices', panned(read(f"voices/{q['id']}.flac").mean(0), dict(us1=.12).get(q['id'], -.12)), q['at'] * SR)

    def cuts(self):
        """Engines and glass at the red light, the lamp, the start, winds that lead into the cuts, the way into the water."""
        at = self.at
        idle, run = read('petrol'), read('petrolRun')
        for b, d, top, v, side in ((at['line'] + .8, 1.2, 2.6, .5, .5), (at['front'] + .3, .9, 1.9, .3, .6)):
            self.put(panned(rev(idle, run, d, top, v), side), b, 1.2)
        revs = read('effects/rev.mp3')
        self.put(revs[:, int(.25 * SR):int(2.3 * SR)] * window(np.arange(int(2.05 * SR)) / SR, .05, 1.7, .05, .3), at['wheel'], .85, late=-.1)
        self.put(revs[:, int(.8 * SR):int(2.4 * SR)] * window(np.arange(int(1.6 * SR)) / SR, .05, 1.2, .05, .35), at['hands'], .45, late=-.55)
        self.put(read('effects/window.mp3'), at['diss'], 1.6, late=-.28)
        self.put(tick(.9), at['green'], late=0)
        self.put(tick(1.0), at['green'] + 3)
        self.put(tick(1.0), at['green'] + 6)
        self.put(light(523, .16, .5), at['green'] + 3)
        self.put(light(1047, .7, .6), at['green'] + 6)
        self.put(read('effects/launch.mp3'), at['green'] + 6, .95, late=-.12)
        self.put(whoosh(.5, .8, 200, 5200), at['launch'] + 4.4, late=-.1)
        for name in ('turn', 'seat', 'bonnet', 'boost'):
            self.put(whoosh(.36, .5), at[name], late=-.2)
        for name in ('above', 'finish'):
            self.put(whoosh(.5, .6, 260, 3600), at[name], late=-.26)
        self.put(read('effects/turn.mp3')[:, int(.1 * SR):], at['turn'] + 1.5, .5)
        self.put(whoosh(1.1, .8, 180, 2600), at['slow'], late=.2)
        self.put(read('effects/skid.mp3')[:, int(.15 * SR):int(1.9 * SR)] * window(np.arange(int(1.75 * SR)) / SR, .02, 1.4, .02, .3), at['brake'] + 1.6, .6)
        self.put(whoosh(1.0, .8, 160, 1500), at['plunge'], late=.0)
        self.put(whoosh(.9, .9, 200, 6500), at['water'], late=-.4)

    def pond(self):
        """The splash on the picture in which the car meets the water, and the water after it."""
        s = next(s for s in self.shots if s['id'] == 'plunge')
        rows = json.loads((self.takes / 'plunge' / 'log.json').read_text())['rows']
        wet = next(i for i, r in enumerate(rows) if r['wet'])
        hit = (s['start'] + wet - s['from']) * PICTURE
        x = read('effects/splash.mp3')
        first = int(np.argmax(np.abs(x).max(0) > np.abs(x).max() * .25))
        self.place('effects', x[:, max(0, first - 960):], hit - min(first, 960), 1.5)
        self.place('effects', boom(1.0), hit, 1.1)
        bob = read('effects/bob.mp3')[:, int(.9 * SR):int(4.3 * SR)]
        n = bob.shape[1]
        self.place('bed', bob * window(np.arange(n) / SR, .3, n / SR - .5, .3, .5), hit + 1.7 * SR, .8)

    def beds(self):
        """The street at the red light; gulls over the pond and the last card."""
        for name, a, b, rise, gain in (('crowd', 0, 33, .5, .10), ('waves', 119, 131, .5, .40)):
            x, n = read(name), int((b - a) * 24 * PICTURE)
            self.put(np.tile(x, (1, n // x.shape[1] + 1))[:, :n] * window(np.arange(n) / SR, rise, n / SR - rise, rise, rise), a, gain, track='bed')
        for k, b, gain, side in ((1, 95.6, .16, .5), (0, 121, .14, -.4), (1, 123.5, .10, .2), (2, 126.5, .13, .5)):
            self.put(panned(read(f'gull{k}'), side), b, gain, track='bed')

    def mix(self):
        self.game()
        self.cuts()
        self.pond()
        self.voices()
        self.beds()
        slow, talk = self.between(63.8, 69.9, .15, .25), follow(self.tracks['voices'], .28)
        car = settle(shape(self.tracks['car'], both(hp(45, 1), bump(170, .9, 1.5), bump(2600, 1.2, 2))), -18.5)
        car = car * (1 - slow) + shape(car, lp(420, 1)) * slow * db(-2)
        music = np.load(WORK / 'music.npy').astype(float)[:, :self.n]
        race = self.between(39, 119, .01, .2)
        music = settle(music, -17) * db(-3.2 * follow(car) * race + 3 * ease((self.clock - 119 * .4) / .6) - 5 * talk)
        fade = ease(self.clock / .004) * ease((self.clock[-1] - self.clock) / .6)
        voices = settle(shape(self.tracks['voices'], both(hp(90, 2), bump(3200, 1.0, 2.5), bump(240, .8, -1.5))), -14.5)
        hush = 1 - self.between(33.05, 38.95, .06, .01) * .96
        parts = dict(car=car * hush * db(-4 * talk), town=settle(self.tracks['town'], -29) * hush * db(-3 * talk), effects=settle(self.tracks['effects'], -17.5), bed=self.tracks['bed'] * hush, voices=voices, music=music)
        return {k: v * fade for k, v in parts.items()}


if __name__ == '__main__':
    film = Film(sys.argv[1])
    parts = film.mix()
    found, gain = master(sum(parts.values()), str(film.takes / 'sound.wav'), -14.0, -2.0)
    print('LUFS, true peak, range:', found)
    for name, x in parts.items():
        save(np.clip(x * gain, -1, 1), str(film.takes / f'sound-{name}.wav'))
