from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from piper_tts import PiperVoice, SynthesisConfig
from scipy import ndimage, signal

OUT = Path(__file__).resolve().parents[3] / 'public/data/radio/talk'
SR = 22050
RNG = np.random.default_rng(9131008)
VOICES = {
    'ona': ('ca_ES-upc_ona-medium', '2411ea6bf26430ab166aab0859cdd78f107045adf6c54e7a5f49858411b634f5'),
    'pau': ('ca_ES-upc_pau-x_low', '38a4dbce4abaac84df0e78bc556c1452b24dc68501329fa6e9a413e63de378fe'),
    'carl': ('es_ES-carlfm-medium', '66f5e28cc08630d9c22bcc780ef26f810d605da3e2f25919f9fbd94e43f29ec7'),
    'dave': ('es_ES-davefx-medium', 'f7bf2543a873b953ee76a8ae3ebea2197b9b80c4c74455ef4d8184f7a22359f8'),
}
CATALAN = ('ESPAÑAVUELO · Original scripts, synthesized speech and effects. '
           'Piper Ona and Pau: UPC-FestCat, Universitat Politècnica de Catalunya, Col·lectivaT. '
           'Ona base: Hi-Fi TTS reader 92, Cori Samuel; Bakhturina et al. (2021), '
           'https://openslr.org/109/ · https://creativecommons.org/licenses/by/4.0/ · '
           'This recording: https://creativecommons.org/licenses/by-sa/3.0/es/')
SPANISH = 'ESPAÑAVUELO · Original scripts and effects. Piper davefx (CC0) and carlfm (public domain).'
CROWD = ' Crowd: D.jones and Philipp Feit, Freesound 528799 and 829453 (CC0).'


def load_crowd(directory, name, digest):
    path = directory / f'{name}.mp3'
    if sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f'Check crowd recording in speech.md: {path}')
    audio = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path), '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'])
    return np.frombuffer(audio, dtype='<f4')


def load_voice(directory, model, digest):
    path = directory / f'{model}.onnx'
    data = path.read_bytes() + path.with_suffix('.onnx.json').read_bytes()
    if sha256(data).hexdigest() != digest:
        raise ValueError(f'Check the voice revision and license for {model} in speech.md')
    return PiperVoice.load(path)


def clock(seconds):
    return np.arange(round(SR * seconds)) / SR


def level(x, db):
    return x * (10 ** (db / 20) / np.std(x))


def band(x, lo, hi):
    filt = signal.butter(3, (lo, hi), btype='bandpass', fs=SR, output='sos')
    return signal.sosfilt(filt, x)


def fade(x, attack=.005, release=.01):
    x[:round(SR * attack)] *= np.linspace(0, 1, round(SR * attack))
    x[-round(SR * release):] *= np.linspace(1, 0, round(SR * release))
    return x


def add(track, seconds, clip):
    start = round(SR * seconds)
    tail = track[start:start + len(clip)]
    tail += clip[:len(tail)]


def goal_call(x, seconds):
    """Sustain the vowel in a single-word goal call by looping whole pitch periods."""
    middle = np.argmax(ndimage.uniform_filter1d(x * x, round(.045 * SR)))
    start = middle - round(.016 * SR)
    reference = x[start:start + 200]
    end = max(range(start + 200, start + 580), key=lambda n: np.corrcoef(reference, x[n:n + 200])[0, 1])
    cycle = x[start:end].copy()
    blend = np.linspace(0, 1, len(reference))
    cycle[:len(blend)] = x[end:end + len(blend)] * (1 - blend) + reference * blend
    sustained = np.r_[x[:end], np.tile(cycle, round(seconds * SR / len(cycle))), x[end:]]
    t = np.linspace(0, 1, len(sustained))
    pitch = np.interp(t, [0, .17, .4, .72, .87, 1], [1.01, 1.15, 1.22, 1.18, 1.1, .95])
    position = np.cumsum(pitch + .025 * np.sin(64 * t))
    return np.interp(position[position < len(t)], np.arange(len(t)), sustained)


def speak(voices, actor, text, match, sustain=0):
    pace, pitch = (.94, .965) if match else (.97, 1)
    if actor == 'pau':
        pace, pitch = (1, 1) if match else (1.035, 1)
    if actor.endswith('+'):
        pace, pitch = (.83, 1.055) if match else (.89, 1.04)
    if actor.endswith('!'):
        pace, pitch = .96, 1.08
    voice = voices[actor.rstrip('+!')]
    config = SynthesisConfig(length_scale=pace, sentence_silence=.105, noise_scale=.45, noise_w_scale=.34)
    raw = np.concatenate([chunk.audio_float_array for chunk in voice.synthesize(text, config)])
    x = signal.resample_poly(raw, SR, round(voice.config.sample_rate * pitch))
    if sustain:
        x = goal_call(x, sustain)
    elif match and actor.endswith('!'):
        t = np.linspace(0, 1, len(x))
        pitch = np.interp(t, [0, .23, .6, .9, 1], [.97, 1.12, 1.07, 1.02, .92])
        x = np.interp(np.cumsum(pitch), np.arange(len(x)), x, right=0)
    if match:
        active = np.flatnonzero(abs(x) > .016 * np.max(abs(x)))
        x = x[max(0, active[0] - round(.035 * SR)):active[-1] + round(.065 * SR)]
    x = band(x, 90, 8300)
    x += .25 * band(x, 1400, 4000)
    rms = np.sqrt(np.maximum(ndimage.uniform_filter1d(x ** 2, round(.06 * SR)), .0025))
    return fade(level(np.tanh(.53 * x / rms ** .58), -18 if actor.endswith('!') else -20))


def whistle():
    t = clock(.36)
    trill = np.sin(2 * np.pi * 23 * t)
    sound = np.sin(2 * np.pi * 3080 * t + 5 * trill) + .5 * np.sin(2 * np.pi * 3300 * t)
    return fade(level(sound * (1 + .3 * trill), -32), .035, .085)


def stadium(seconds, events, cheers):
    t = clock(seconds)
    crowd = np.zeros_like(t)
    times = np.arange(0, seconds + .3, .3)
    for lo, hi, db in [(125, 480, -37), (520, 820, -39), (1010, 1550, -42), (1890, 3400, -47)]:
        noise = band(RNG.normal(size=len(t)), lo, hi)
        crowd += level(noise, db) * np.interp(t, times, RNG.uniform(.5, 1.5, len(times)))
    claps = RNG.random(len(t)) < 75 / SR
    applause = signal.fftconvolve(claps, np.exp(-110 * clock(.1)))[:len(t)]
    crowd += level(band(applause * RNG.normal(size=len(t)), 900, 5900), -46)
    for start in RNG.uniform(0, seconds, round(seconds / 4)):
        add(crowd, start, whistle() * .14)
    intensity = np.zeros_like(t)
    for start, event in events:
        if event in ('silenci', 'away'):
            intensity += np.interp(t - start, [-2, 0, 1, 4], [0, -13, -13, 0])
        elif event in cheers:
            intensity += np.interp(t - start, [-3, -.35, 0, 1, 6], [0, 5, 2, 4, 0])
    crowd *= 10 ** (intensity / 20)
    for start, event in events:
        if event in cheers:
            add(crowd, max(0, start - .4), cheers[event])
    return fade(crowd, .18, .46)


def effect(name):
    t = clock(1.1)
    noise = RNG.normal(size=len(t))
    if name == 'id':
        sweep = band(noise, 280, 4750) * np.exp(-80 * (t - .21) ** 2)
        pulse = np.sin(2 * np.pi * 1080 * t) * (np.exp(-120 * t) + np.exp(-1000 * (t - .32) ** 2))
        return fade(level(.16 * sweep + pulse, -30))
    if name == 'whistle':
        return whistle()
    if name == 'final':
        gap = np.zeros(round(SR * .12))
        return np.r_[whistle(), gap, whistle(), gap, whistle()]
    if name in ('post', 'save', 'away', 'goal', 'victoria'):
        hit = band(noise, 95, 490) * np.exp(-32 * t)
        if name == 'post':
            hit += .095 * np.sin(2 * np.pi * 748 * t) * np.exp(-9 * t)
        return fade(level(hit, -37))
    if name in ('remote', 'reverse'):
        spacing, duration, freq = (.19, .092, 2530) if name == 'remote' else (.52, .26, 995)
        return level(np.sin(2 * np.pi * freq * t) * (t % spacing < duration) * (t < spacing * 2), -33)
    if name == 'crunch':
        cracks = sum(np.exp(-RNG.uniform(32, 165) * abs(t - a)) for a in RNG.uniform(.018, .78, 42))
        return fade(level(cracks ** 2 * band(noise, 580, 8200), -27))
    if name == 'surf':
        wave = np.tile(noise, 3) * np.sin(np.linspace(0, np.pi, 3 * len(t))) ** 2
        return level(band(wave, 120, 1150) + .12 * wave, -35)
    if name == 'bell':
        bell = sum(np.sin(2 * np.pi * hz * t) * np.exp(-decay * t) for hz, decay in [(2860, 5), (2868, 6), (6340, 14)])
        return fade(level(bell + np.roll(bell, round(SR * .14)), -32))
    if name == 'coffee':
        steam = band(noise, 1800, 6400) * (1 + .45 * np.sin(2 * np.pi * 18 * t))
        return fade(level(steam + .52 * np.sin(2 * np.pi * 105 * t), -26), .1, .3)
    raise ValueError(name)


def mix(lines, voices, station, cheers):
    match = station == 'gol'
    events = [(0, 'id')] if station == 'ciutat' else []
    cursor = .37 if station == 'ciutat' else .2
    parts = []
    for line in lines:
        actor, _, text = line.partition(' ')
        sustain = 0
        if not text:
            events.append((cursor, actor))
            cursor += {'final': 1.42, 'surf': .75, 'reverse': .92, 'coffee': 1, 'crunch': 1, 'remote': .37,
                       'aficio': 1.55, 'silenci': 1, 'away': 1.08, 'save': .27, 'goal': .2, 'victoria': .2}.get(actor, .46)
            if actor not in ('goal', 'victoria'):
                continue
            sustain = 3.9 if actor == 'victoria' else 2.4
            actor, text = 'ona!', 'Gol!'
        clip = speak(voices, actor, text, match, sustain)
        if match and actor == 'pau!':
            cursor -= .24
        parts.append((cursor, clip))
        cursor += len(clip) / SR + (.09 if match and actor.endswith(('!', '+')) else .21)
    seconds = cursor + (.69 if match else .15)
    bus = stadium(seconds, events, cheers) if match else np.zeros(round(seconds * SR))
    for start, name in events:
        if name not in ('aficio', 'silenci'):
            add(bus, start, effect(name))
    for start, clip in parts:
        add(bus, start, clip)
        if match:
            add(bus, start + .079, clip * .065)
    return bus


def encode(audio, file, title, station):
    credit = SPANISH if station == 'ad' else CATALAN
    if station == 'gol':
        credit += CROWD
    subprocess.run([
        'ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
        '-af', 'loudnorm=I=-15:TP=-2.2:LRA=9', '-ar', '44100', '-b:a', '80k',
        '-metadata', f'title={title}', '-metadata', f'comment={credit}', str(file),
    ], input=audio.astype('<f4').tobytes(), check=True)
    return {'file': f'talk/{file.name}', 'title': title, 'seconds': round(len(audio) / SR, 3)}


def main():
    directory = Path(sys.argv[1])
    voices = {name: load_voice(directory, *model) for name, model in VOICES.items()}
    goal = load_crowd(directory, 'goal', '06b918aa8986ac38bd5f189f0038b08f4194760f36801f5e588093cd842a6235')
    crowd = load_crowd(directory, 'cheer', '71acd26f6bccdacb1c30d4cb299ff400917dec2856adc3c9414a8609d04acfdc')
    cheers = {}
    for cue, recording, start, end, db in [
        ('aficio', crowd, 6.95, 11.6, -26), ('post', crowd, .1, 5.2, -27), ('save', crowd, 22, 27, -25),
        ('goal', goal, 3.7, 12, -25), ('victoria', goal, 3.7, 17, -24), ('final', crowd, 34.35, 42, -25),
    ]:
        clip = recording[round(SR * start):round(SR * end)]
        cheers[cue] = fade(level(clip, db), .25, 1.4)
    OUT.mkdir(parents=True, exist_ok=True)
    index = {}
    for script in Path(__file__).with_suffix('.txt').read_text().strip().split('\n\n'):
        header, *lines = script.splitlines()
        slug, title = header.split(' | ')
        station = slug.split('-')[0]
        audio = mix(lines, voices, station, cheers)
        index[slug] = encode(audio, OUT / f'{slug}.mp3', title, station)
    (OUT / 'index.json').write_text(json.dumps(index, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
