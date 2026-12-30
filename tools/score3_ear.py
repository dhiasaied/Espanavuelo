"""What can be measured of a piece of sound without hearing it: loudness, colour, density, width."""
import subprocess
import numpy as np
from scipy.signal import stft
from score2_proof import weigh

RATE = 48000
BANDS = dict(sub=(30, 80), low=(80, 250), body=(250, 800), middle=(800, 2500), edge=(2500, 6000), air=(6000, 16000))


def load(path):
    """Any sound file as two channels at 48 kHz."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, '<f4').astype(float).reshape(-1, 2).T


def loudness(sound):
    """Mean loudness in LUFS, without a gate."""
    return -.691 + 10 * np.log10(np.mean(np.sum(weigh(sound, RATE) ** 2, 0)) + 1e-12)


def flux(sound, hop=240):
    """How much new sound starts in each 5 ms, and the times. Bands are compressed first, so quiet attacks count too."""
    freqs, times, z = stft(sound.mean(0), RATE, nperseg=1024, noverlap=1024 - hop)
    edges = np.geomspace(60, 16000, 33)
    power = np.stack([np.sum(np.abs(z[(freqs >= a) & (freqs < b)]) ** 2, 0) for a, b in zip(edges, edges[1:])])
    level = np.log10(power + 1e-9)
    return times, np.maximum(0, level[:, 2:] - level[:, :-2]).sum(0)


def attacks(sound, strength=4.0, apart=.05):
    """Times at which something clearly starts."""
    times, rise = flux(sound)
    span = 60
    padded = np.pad(rise, span, mode='edge')
    local = np.array([np.median(padded[i:i + 2 * span + 1]) for i in range(len(rise))])
    peaks = [i for i in range(1, len(rise) - 1) if rise[i] >= rise[i - 1] and rise[i] > rise[i + 1] and rise[i] > local[i] + strength]
    found = []
    for i in peaks:
        if not found or times[i + 1] - found[-1] > apart:
            found.append(times[i + 1])
    return np.array(found)


def portrait(sound):
    """Numbers that describe the kind of a piece."""
    spectrum = np.mean(np.abs(np.fft.rfft(sound[:, :sound.shape[1] // 65536 * 65536].reshape(2, -1, 65536) * np.hanning(65536), axis=2)) ** 2, axis=(0, 1))
    freqs = np.fft.rfftfreq(65536, 1 / RATE)
    total = spectrum[(freqs > 30) & (freqs < 16000)].sum()
    out = {name: 10 * np.log10(spectrum[(freqs >= a) & (freqs < b)].sum() / total) for name, (a, b) in BANDS.items()}
    centre = np.exp(np.sum(np.log(freqs[1:]) * spectrum[1:]) / spectrum[1:].sum())
    middle, side = sound.mean(0), (sound[0] - sound[1]) / 2
    peak, mean = np.abs(sound).max(), np.sqrt(np.mean(sound ** 2))
    return dict(out, centre=centre, attacks=len(attacks(sound)) / (sound.shape[1] / RATE), crest=20 * np.log10(peak / mean), width=10 * np.log10(np.mean(side ** 2) / np.mean(middle ** 2) + 1e-9), lufs=loudness(sound))


def line(name, sound):
    return '%-22s' % name + ' '.join('%s %.1f' % (k, v) for k, v in portrait(sound).items())
