"""The table of the cut and the mixing desk of the Norrsken film (tools/score3.py)."""
import json
import re
import subprocess
import wave
import numpy as np
from score2_band import SR, both, db, ease, hp, shape
from score2_proof import weigh

TAIL = 8.0


class Table:
    """tools/norrsken.cut.json: where every shot, cue and line stands. Beats count from the start of the film."""

    def __init__(self, path):
        cut = json.load(open(path))
        self.beat, self.shots, at = cut['beat'], cut['shots'], 0
        for shot in self.shots:
            shot['at'] = at
            at += shot['beats']
        self.beats, self.length = at, at * self.beat
        self.by = {s['id']: s for s in self.shots}

    def start(self, shot):
        return self.by[shot]['at']

    def end(self, shot):
        return self.by[shot]['at'] + self.by[shot]['beats']

    def cue(self, shot, name):
        return self.by[shot]['at'] + self.by[shot]['cues'][name]

    def cues(self):
        return [(s['id'], name, s['at'] + b) for s in self.shots for name, b in s['cues'].items()]

    def lines(self):
        """Every line with the second at which it begins in the film."""
        return [dict(line, shot=s['id'], start=s['at'] * self.beat + line['at']) for s in self.shots for line in s.get('lines', [])]


class Desk:
    """Tracks on one clock. A place is a beat; `late` is in seconds."""

    def __init__(self, beats, beat):
        self.beat, self.seconds = beat, beats * beat + TAIL
        self.size = int(self.seconds * SR)
        self.clock = np.arange(self.size) / SR
        self.tracks = {}

    def track(self, name):
        return self.tracks.setdefault(name, np.zeros((2, self.size)))

    def put(self, name, sound, beat, gain=1.0, pan=0.0, late=0.0):
        track, sound = self.track(name), np.asarray(sound)
        left, right = (sound, sound) if sound.ndim == 1 else sound
        i, a = int(round((beat * self.beat + late) * SR)), (np.clip(pan, -1, 1) + 1) * np.pi / 4
        if i < 0:
            left, right, i = left[-i:], right[-i:], 0
        n = min(len(left), self.size - i)
        if n > 0:
            track[0, i:i + n] += left[:n] * gain * np.cos(a) * 1.414
            track[1, i:i + n] += right[:n] * gain * np.sin(a) * 1.414

    def bed(self, name, sound, beat, gain=1.0, pan=0.0, soft=.03):
        """Something that lasts: let in and out, so that no cut clicks."""
        sound = np.array(sound, float)
        k = min(int(soft * SR), sound.shape[-1] // 2)
        sound[..., :k] *= ease(np.arange(k) / k)
        sound[..., -k:] *= ease(np.arange(k) / k)[::-1]
        self.put(name, sound, beat, gain, pan)


def window(clock, a, b, rise=.02, fall=.02):
    """1 between the seconds a and b, 0 elsewhere; it opens before a and closes after b."""
    return ease((clock - a + rise) / rise) * ease((b + fall - clock) / fall)


def to_loudness(x, clock, table, targets):
    """Brings each shot to its own loudness in LUFS, on the cut. targets: a number, or (from, to) for a slope over the shot."""
    B, points = table.beat, []
    for s in table.shots:
        a, b = s['at'] * B, (s['at'] + s['beats']) * B
        first, last = targets[s['id']] if isinstance(targets[s['id']], tuple) else (targets[s['id']],) * 2
        k = slice(int(a * SR), int(b * SR))
        sloped = x[:, k] * db(np.linspace(first - last, 0, k.stop - k.start))
        now = -.691 + 10 * np.log10(np.mean(np.sum(weigh(sloped, SR) ** 2, 0)) + 1e-12)
        gain = 0 if now < -80 else (first + last) / 2 - now
        points += [(a + .012, gain + first - last), (b - .012, gain)]
    return x * curve(clock, points)


def curve(clock, points):
    """A gain that goes through (second, decibel)."""
    return db(np.interp(clock, [p[0] for p in points], [p[1] for p in points]))


def _power(x):
    y = shape(x, both(hp(60, 2), lambda w: 1 + .585 / (1 + (1600 / w) ** 4))) ** 2
    e = np.cumsum(np.concatenate([[0], y.sum(0)]))
    k = np.arange(0, x.shape[1] - 19200, 4800)
    return (e[k + 19200] - e[k]) / 19200


def settle(x, lufs):
    """Sets a track by how loud it sounds while it plays."""
    if not x.any():
        return x
    e = _power(x)
    e = e[e > e.max() * 1e-5]
    e = e[e > e.mean() * .1]
    return x * db(lufs + .69 - 10 * np.log10(e.mean() + 1e-15))


def swallow(x, clock, rises):
    """Leaves nothing between two seconds, cut as with scissors. rises: (from, to)."""
    for a, b in rises:
        x = x * (1 - window(clock, a + .006, b - .004, .006, .004))
    return x


def echo(x, seconds, back=.4, times=4, dark=3200):
    """A delay that goes from ear to ear and gets darker."""
    y, last = np.zeros_like(x), x
    k = int(seconds * SR)
    for _ in range(times):
        last = np.pad(shape(last, lambda w: 1 / np.sqrt(1 + (w / dark) ** 2)), ((0, 0), (k, 0)))[::-1, :x.shape[1]] * back
        y += last
    return y


def slow(loop, clock, at, half=.45, beat=.6):
    """The loop as it sounds when the tape sinks to half its speed at the second `at`. Afterwards its first beat still falls on a beat of the film."""
    u = clock - at
    speed = 1 - .5 * ease(u / half)
    place = np.cumsum(speed) / SR
    settled = np.searchsorted(clock, at + half)
    place += (clock[settled] - at) / 2 - place[settled]
    length = loop.shape[1] / SR
    where = np.mod(place, length) * SR
    return np.stack([np.interp(where, np.arange(loop.shape[1]), c, period=loop.shape[1]) for c in loop]) * (u > 0)


def save(x, path):
    """48 kHz, 24 bit."""
    with wave.open(path, 'wb') as f:
        f.setnchannels(2)
        f.setsampwidth(3)
        f.setframerate(SR)
        q = np.clip(np.round(x.T.reshape(-1) * 8388607), -8388608, 8388607).astype('<i4')
        f.writeframes(q.view('u1').reshape(-1, 4)[:, :3].tobytes())


def loudnorm(path):
    """Integrated loudness, true peak and range, as ffmpeg measures them."""
    said = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'loudnorm=I=-14:TP=-1:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    found = json.loads(re.findall(r'\{[^{}]*\}', said)[-1])
    return float(found['input_i']), float(found['input_tp']), float(found['input_lra'])


def limit(x, top):
    """Looks 5 ms ahead and lets go over 120 ms; peaks are measured between the samples too."""
    m = x.shape[1]
    spectrum = np.fft.rfft(x, axis=1)
    fine = np.fft.irfft(np.pad(spectrum, ((0, 0), (0, m * 2 + 1 - spectrum.shape[1]))), m * 4, axis=1) * 4
    peak = np.abs(fine).max(0).reshape(m, 4).max(1)
    need, k = 1 - np.minimum(1, top / np.maximum(peak, 1e-9)), 256
    blocks = np.append(need[:m // k * k].reshape(-1, k).max(1), need[m // k * k:].max(initial=0))
    held, out, release = 0, np.zeros(len(blocks) + 2), np.exp(-k / SR / .12)
    for i, v in enumerate(blocks):
        held = max(v, held * release)
        out[i] = held
    out = np.maximum(np.maximum(out[:-1], np.roll(out[:-1], -1)), np.roll(out[:-1], 1))
    return x * (1 - np.interp(np.arange(m), np.arange(len(out)) * k + k / 2, out))


def master(mix, path, lufs=-14.0, top=-2.5):
    """Brings the mix to its loudness and writes it; `top` leaves room for what mp3 and AAC add to the peaks. Returns (loudness, true peak, range) and the gain that was used."""
    loud = np.sort(np.abs(mix).max(0))[int(mix.shape[1] * .9995)]
    bent = np.tanh(mix / loud * 1.05) / np.tanh(1.05)
    gain = .6
    for _ in range(10):
        save(limit(bent * gain, db(top)), path)
        found = loudnorm(path)
        if abs(found[0] - lufs) < .1:
            break
        gain *= db(lufs - found[0])
    return found, gain / loud
