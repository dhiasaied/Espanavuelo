"""Cuts the recorded lines of the film of the races to length, makes them equally loud and measures them for the lips.

    uv run --with numpy,soundfile,librosa tools/drive/races/lines.py nil1=take.mp3 ...    writes voices/<id>.flac and lines.json; without arguments it only measures the files that are there

A line can be exchanged after filming: put another recording here and mix again. Only the lips then follow the old one.
"""
import json
import sys
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
RATE, LEVEL = 48000, -20
LINES = {
    'nil1': ('Tristan, 19', 'Hey! Does your mum know you have the car?'),
    'us1': ('You', "It's her car."),
    'nil2': ('Tristan, 19', 'Then try not to scratch it.'),
    'nil3': ('Tristan, 19', 'No, no, no, no, no!'),
    'nil4': ('Tristan, 19', "Please... don't tell my mum."),
}


def cut(path):
    x, _ = librosa.load(path, sr=RATE, mono=True)
    e = librosa.feature.rms(y=x, frame_length=960, hop_length=240)[0]
    on = np.where(e > e.max() * .02)[0]
    x = x[max(0, on[0] * 240 - 960):on[-1] * 240 + 4800]
    x[-2400:] *= np.linspace(1, 0, 2400)
    loud = e[e > e.max() * .1]
    return np.clip(x * 10 ** (LEVEL / 20) / np.sqrt((loud ** 2).mean()), -.98, .98)


for arg in sys.argv[1:]:
    name, path = arg.split('=')
    sf.write(HERE / 'voices' / f'{name}.flac', cut(path), RATE, subtype='PCM_16')
out = {}
for name, (who, text) in LINES.items():
    x, _ = sf.read(HERE / 'voices' / f'{name}.flac')
    e = np.array([np.sqrt((x[i:i + 1200] ** 2).mean()) for i in range(0, len(x), RATE // 60)])
    out[name] = dict(who=who, text=text, seconds=round(len(x) / RATE, 3), loud=[round(float(v), 2) for v in np.clip(e / np.percentile(e, 95), 0, 1)])
(HERE / 'lines.json').write_text('{\n' + ',\n'.join(f'  "{k}": {json.dumps(v, ensure_ascii=False)}' for k, v in out.items()) + '\n}\n')
print({k: v['seconds'] for k, v in out.items()})
