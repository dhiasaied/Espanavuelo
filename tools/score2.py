# The sound of the second film, "Who is riding?", made from nothing: a caper for plucked strings, double bass, brushes and palmas at 100 beats a minute. It hides the Catalan carol "Fum, fum, fum" until the coat falls.
#   uv run --with numpy,scipy,numba,pillow tools/score2.py              -> work/film/score.wav (48 kHz stereo, -14 LUFS, true peak under -1 dB), score.png (spectrogram, loudness)
#   ... tools/score2.py interview=24 out=score-24                       another length for one shot, another file name
#   ... tools/score2.py with=metro out=score-metro                      also a shot that is still `off` in the table
#   ... tools/score2.py video                                           also work/film/<out>-scratch.mp4: a coloured card for each shot, on the beat, under this sound
#   ... tools/score2.py tracks                                          also prints how loud each track is in each shot
#   ... tools/score2.py stems                                           also music, city and voices apart
# The cut and the cues come from tools/score2.cut.json. Players and rooms: score2_band.py; noises: score2_city.py. ffmpeg is needed. Same seed, same sound.
# Voices: the lines and their places go to work/film2/voices.json; put a recording at work/film2/voices/<id>.wav (or .mp3) and run this again.
# The tune: "Segona serie de cançons populars catalanes" (1909), pages 100 and 101, on Catalan Wikisource; free of rights.
import json, os, re, subprocess, sys, wave
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from score2_band import *
import score2_city as C
ROOT = C.ROOT; OUT = os.path.join(ROOT, 'work', 'film'); LINES = os.path.join(ROOT, 'work', 'film2'); VOX = os.path.join(LINES, 'voices'); os.makedirs(OUT, exist_ok=True); os.makedirs(VOX, exist_ok=True)
CUT = json.load(open(os.path.join(ROOT, 'tools', 'score2.cut.json'))); ARG = dict(a.split('=') for a in sys.argv[1:] if '=' in a); NAME = ARG.get('out', 'score'); B = CUT['beat']; SHOTS = [s for s in CUT['shots'] if not s.get('off') or s['id'] in ARG.get('with', '').split(',')]; q = 0
for s in SHOTS: s['beats'] = int(ARG.get(s['id'], s['beats'])); s['at'] = q; q += s['beats']
BEATS = q; LEN = BEATS * B; N = int(round(LEN * SR)); SH = {s['id']: s for s in SHOTS}; L = lambda i: SH[i]['beats']
def cue(i, k): c = SH[i]['cues'][k]; return min(c, L(i) - .5) if c >= 0 else max(0, L(i) + c)
def T(i, b=0.0, swing=1): f = (b * 4) % 2; return (SH[i]['at'] + b + (.045 * swing if abs(f - 1) < .02 else 0)) * B  # the second and fourth sixteenth come a little late

class Bus:
    def __init__(s): s.b = np.zeros((2, N + SR * 8))
    def put(s, x, t, g=1.0, pan=0.0):
        i = int(round(t * SR)); x = np.asarray(x); a = (pan + 1) * np.pi / 4; l, r = (x, x) if x.ndim == 1 else x
        if i < 0: l, r, i = l[-i:], r[-i:], 0
        n = min(len(l), s.b.shape[1] - i)
        if n > 0: s.b[0, i:i + n] += l[:n] * g * np.cos(a) * 1.414; s.b[1, i:i + n] += r[:n] * g * np.sin(a) * 1.414
VLN, VLC, PIZ, PZC, BAS, TPT, TPO, HRN, CEL, HRP, BEL, SLB, DRM, PAL, FX = (Bus() for _ in range(15)); AIR, ST, SQ, GL, FAR, WEL = (Bus() for _ in range(6))

# ---------- the carol, in A minor: (beat, note, beats)
LINE = [(0, 69, .75), (.75, 68, .25), (1, 69, .5), (1.5, 72, .5), (2, 71, .5), (2.5, 69, .5), (3, 68, .5), (3.5, 64, .5)]      # a vint-i-cinc de desembre
FUM = [(0, 69, .5), (1, 68, .9), (2, 69, 1.5)]                                                                                   # fum, fum, fum
CALL = [(0, 72, .5), (.5, 72, .5), (1, 71, .5), (1.5, 71, .5)]                                                                   # ha nascut un / minyonet / ros i blan-
TURN = [(0, 72, 1.5), (1.5, 71, .25), (1.75, 72, .25), (2, 74, .75), (2.75, 72, .25), (3, 71, .75), (3.75, 69, .25), (4, 68, .5), (4.5, 64, .5), (5, 69, .5), (5.5, 68, .5), (6, 69, .5), (6.5, 72, .5), (7, 71, .5), (7.5, 69, .5), (8, 68, .5), (8.5, 64, .5)]  # -quet; fill de la Verge Maria, n'és nat en una establia
move = lambda notes, b=0, m=0: [(q + b, n + m, d) for q, n, d in notes]

# ---------- who plays: shot, beat, note ...
late = lambda i, b: i != 'flight' and b >= L(i) - .01  # a shot that was cut short: what does not fit is not played (only the end runs on, from 16 into 17)
def bass(i, b, m, d=.5, v=.75): late(i, b) or BAS.put(upright(m, round(d * B, 2), round(v, 1)), T(i, b), .92)
def pz(i, b, m, v=.6, pan=-.15, g=1.0): late(i, b) or (PIZ if m >= 55 else PZC).put(pizz(m, round(v, 1), 5), T(i, b), g, pan)
def sp(i, b, m, v=.6, pan=-.25, g=1.0): late(i, b) or (VLN if m >= 55 else VLC).put(spicc(m, v), T(i, b), g, pan)
def bow(i, b, m, d, v=.6, pan=0.0, g=1.0, **k): late(i, b) or (VLN if m >= 55 else VLC).put(bowed(m, d * B, v, **k), T(i, b, 0), g, pan)
def cel(i, b, m, v=.5, pan=.3): late(i, b) or CEL.put(celesta(m, round(v, 1)), T(i, b), 1, pan)
def hp_(i, b, m, v=.5, pan=.45): late(i, b) or HRP.put(harp(m, round(v, 1)), T(i, b), 1, pan)
def tpt(i, b, notes, g=1.0, mute=1, pan=.22): (TPT if mute else TPO).put(brass(notes, B, edge=.90 if mute else .84), T(i, b), .30 * g, pan)
def horns(i, b, notes, g=1.0): [HRN.put(brass([(q, m, d, v * .9) for q, m, d, v in notes], B, edge=.70, vib=5, breath=.03), T(i, b) + R.uniform(0, .012), .22 * g, p) for p in (-.5, -.3)]
def jingle(i, b0, b1, v0, v1): [SLB.put(sleigh(round(.35 + .3 * (k % 2 == 0), 2)), T(i, b0 + k * .5), (v0 + (v1 - v0) * k * .5 / max(.5, b1 - b0)) * (1 if k % 2 == 0 else .6), .35) for k in range(int((b1 - b0) * 2))]
def hit(i, b, m=33, v=.8): DRM.put(drum(v), T(i, b), 1); BAS.put(upright(m, .5, .9), T(i, b), .9); DRM.put(timpani(m + 12, round(v, 1)), T(i, b), .6, -.2)
def stab(i, b, chord, v=.8): [(pz(i, b, m, v, g=1.1), sp(i, b, m, v, g=.9)) for m in chord]
def beat(i, b0, b1, v=.7, claps=1.0, hats=1):
    """Brushes and palmas. Every shot opens a bar of four."""
    for k in range(int(round((b1 - b0) * 4))):
        b = b0 + k / 4; p = k % 16; s = round(R.uniform(.92, 1.08), 2)
        if p in (0, 7, 10): DRM.put(kick(.8 if p == 0 else .6), T(i, b), v * s * 1.05)
        if p in (4, 12): DRM.put(tap(.7), T(i, b), v * s * .9, -.12)
        if p in (3, 9, 15): DRM.put(tap(.3), T(i, b), v * s * .42, -.12)
        if p % 4 == 0: DRM.put(swish(.5, .4), T(i, b), v * .55, -.3 + .6 * (p % 8 == 0))
        if hats: DRM.put(hat(.4 if p % 4 == 2 else .2), T(i, b), v * s, .3)
        if claps and p in (2, 6, 8, 11, 14): PAL.put(clap(.6, 1), T(i, b) + .004, claps * v * s * .50, .25)
        if claps and p in (4, 12, 15): PAL.put(clap(.7), T(i, b), claps * v * s * .75, -.2)
RIFF = [(0, 33, .6), (.75, 40, .2), (1.5, 45, .22), (1.75, 44, .2), (2, 45, .4), (2.5, 48, .4), (3, 47, .22), (3.25, 45, .2), (3.5, 44, .22), (3.75, 40, .2)]  # the carol at double speed, where nobody looks for it
def riff(i, b0, b1, v=.8, up=0): [bass(i, b0 + k * 4 + q, m + up, d, v * (1 if q in (0, 2) else .82)) for k in range(8) for q, m, d in RIFF if b0 + k * 4 + q < b1 - .01]

SCALE = [57, 59, 60, 62, 64, 65, 68, 69, 71, 72, 74, 76, 77, 80, 81, 83, 84, 86, 88, 89, 92, 93]
def bed(bus, x, i, b=0.0, g=1.0, pan=0.0): x = np.array(x, float); k = 480; w = ease(np.arange(k) / k); x[..., :k] *= w; x[..., -k:] *= w[::-1]; bus.put(x, T(i, b, 0), g, pan)  # what lasts is let in and out within 10 ms, so that no cut clicks

# ---------- 1. sea: the band opens
i = 'sea'; n = L(i); grid = cue(i, 'grid'); hit(i, 0, 33, .9); FX.put(plate(2.2, .6), T(i), .9); beat(i, 0, n, .8, .7); riff(i, 0, grid, .9)
for m, v in ((57, .5), (64, .5), (69, .55), (76, .45)): bow(i, 0, m, grid - .05, v, attack=.05, swell=lambda u: .6 + .5 * u)
for q, m in ((.5, 81), (1, 80)): cel(i, q, m, .7); hp_(i, q, m - 12, .5)
[sp(i, 1.5 + k / 4, m, .45 + .06 * k) for k, m in enumerate((64, 69, 72, 76)) if 1.5 + k / 4 < grid]; [hp_(i, grid - .5 + k / 16, m, .55) for k, m in enumerate((65, 67, 69, 72, 74, 76, 77, 79))]
for m in (65, 69, 72, 77, 81): bow(i, grid, m, max(.3, n - grid - 1), .7, attack=.03, release=.12)
for m in (64, 68, 71, 76, 80): bow(i, max(grid + .3, n - 1), m, .95, .62, attack=.08, release=.05, tremolo=11, swell=lambda u: .5 + .8 * u)
horns(i, grid, [(0, 53, .9, .7)]); horns(i, grid, [(0, 60, .9, .7)]); hit(i, grid, 29, .8); FX.put(plate(1.8, .5), T(i, grid), .8); [bass(i, q, m, .25, .85) for q, m in ((grid + .5, 41), (n - .75, 40), (n - .5, 40), (n - .25, 44))]
for k, m in enumerate((64, 68, 71, 76)): pz(i, n - 1 + k / 4, m, .6 + .07 * k); sp(i, n - 1 + k / 4, m + 12, .5 + .07 * k, .3)
bed(AIR, C.sea(n * B) * (1 - .55 * ease((sec(n * B) - grid * B) / .5)), i, 0, 1.1); bed(AIR, C.wind(n * B, lambda u: .45 + .4 * u, .2), i, 0, .7); FAR.put(C.gull(1), T(i, cue(i, 'gull')), .7, -.6); AIR.put(C.gull(1), T(i, cue(i, 'gull')), 1.7, -.5); AIR.put(C.whoosh(.6, .9), T(i, grid - .5), .8)

# ---------- 2. up the front to the dragon's back: the trumpet climbs with the camera
i = 'batllo'; n = L(i); dragon = cue(i, 'dragon'); AIR.put(C.whoosh(.32, .8), T(i, -.4), .8); hit(i, 0, 29, .9); stab(i, 0, (65, 69, 72, 75), .8); beat(i, 0, n, .8, 1); [bass(i, q, m, .3, .8) for q, m in ((.75, 36), (1, 41), (1.5, 40), (2, 28), (2.5, 40), (2.75, 44))]
tpt(i, .5, [(0, 71, .5, .8), (.5, 72, .5, .8), (1, 76, .75, .9), (1.75, 74, .25, .7), (2, 71, .45, .8)], 1.0); [(sp(i, k / 4, m, .5 + .03 * k, -.5 + k / 12), cel(i, k / 4, m + 12, .4)) for k, m in enumerate((64, 65, 68, 71, 72, 74, 76, 77, 80, 83, 84, 86))]; bed(AIR, C.babble(n * B, 8) * .5, i, 0, .5); bed(AIR, C.wind(n * B, lambda u: .1 + .5 * u, .3), i, dragon, .5)

# ---------- 3. along the bench: the second half of the carol goes by in the plucked strings, too short to be known
i = 'guell'; n = L(i); hit(i, 0, 36, .8); beat(i, 0, n, .8, 1); [bass(i, q, m, .35, .8) for q, m in ((.75, 43), (1, 43), (1.5, 35), (1.75, 40), (2, 45), (2.5, 40))]
for q, m, d in CALL + [(2, 72, .5), (2.5, 74, .5)]: pz(i, q, m, .7); pz(i, q, m - 5 if m == 72 else m - 4, .6, .3); sp(i, q + .25, m + 12, .4, .4, .7); sp(i, q + .25, m, .4, -.4, .6)
tpt(i, 1, [(0, 76, .5, .6), (.5, 77, .25, .6), (.75, 76, .25, .6), (1, 79, .9, .8)], .75); bed(AIR, C.babble(n * B, 8) * .5, i, 0, .5); bed(AIR, C.wind(n * B, .3, .3), i, 0, .5); FAR.put(C.gull(0), T(i, 1.5), .25, -.6)

# ---------- 4. inside: the band stops; one chord fills the stone from the floor to the vault, and carries over into the light outside
i = 'inside'; n = L(i); up = cue(i, 'up'); DRM.put(timpani(40, .8), T(i), .8); FX.put(plate(3.2, .5), T(i), .6)
for m, v, q in ((28, .8, 0), (40, .8, 0), (47, .6, 0), (52, .6, 0), (59, .5, .25), (64, .5, .5), (68, .5, .75), (71, .5, 1), (76, .55, 1.5), (80, .5, 2), (83, .55, 2.5), (88, .5, 3)): bow(i, q, m, n - q - .04, v, (m % 7 - 3) / 8, 1.0, attack=.25, release=.10, swell=lambda u: .35 + .85 * u ** 1.5)
[horns(i, 0, [(0, m, n - .1, .55)], .8) for m in (40, 52, 59)]; [FAR.put(brass([(0, m, n - up - .1, .5)], B, edge=.60, vib=5, breath=.02), T(i, up), .22, p) for m, p in ((64, -.5), (68, .5), (71, 0), (76, .3))]
[(cel(i, up + k / 4, m, .45, -.6 + k * .12), hp_(i, up + k / 4, m - 12, .45)) for k, m in enumerate((76, 80, 83, 88, 80, 83, 88, 92, 88, 92, 95, 100))]; [WEL.put(C.steps(.11, 9, .8), T(i, q, 0), .7, p) for q, p in ((.1, .4), (.65, .3), (1.2, .5))]; AIR.put(C.whoosh((n - up) * B, .7, 1), T(i, up), .7); FX.put(plate(.2, .7, swell=.95 * B), T(i, n - 1), .8)

# ---------- 5. up the tower; the name stands there in brass, and its tile turns and locks
i = 'sagrada'; n = L(i); name, turns = cue(i, 'name'), cue(i, 'turn'); locks = cue(i, 'locked') if 'locked' in SH[i]['cues'] else min(turns + 1, n - 1)
hit(i, 0, 33, .8); beat(i, 0, name, .8, .8); riff(i, 0, name); k1 = int(name * 4)
for k in range(k1): m = SCALE[k + 14 - k1 if k1 < 15 else k % 15]; sp(i, k / 4, m, .55 + .04 * k, -.5 + k / k1); sp(i, k / 4, m - 12, .5, -.5 + k / k1, .8)
hit(i, name, 36, 1); FX.put(plate(3.0, .8), T(i, name), 1.0); DRM.put(timpani(48, .9), T(i, name), .8, -.2); hold = turns - name
[tpt(i, name, [(0, m, hold + .45, .95)], .75, 0, p) for m, p in ((60, -.3), (64, .3), (67, -.1), (72, .15))]; [horns(i, name, [(0, m, hold + .45, .9)], .9) for m in (48, 55, 60)]; [bow(i, name, m, locks - name - .05, .7, attack=.03, release=.12, swell=lambda u: 1 - .5 * u) for m in (72, 76, 79, 84)]; cel(i, name + .5, 91, .5); cel(i, name + .75, 96, .5)
[bow(i, turns, m, locks - turns - .04, .35, attack=.1, release=.04, tremolo=11, swell=lambda u: .4 + .9 * u) for m in (55, 62, 67, 71)]
hit(i, locks, 29, 1); DRM.put(drum(1, 42), T(i, locks), 1.0); [tpt(i, locks, [(0, m, .9, .9)], .7, 0, p) for m, p in ((65, -.3), (69, .3), (72, 0), (77, .15))]; [horns(i, locks, [(0, m, .9, .9)], .9) for m in (53, 60)]; [bow(i, locks, m, n - locks - .6, .6, attack=.03, release=.2) for m in (65, 69, 72, 81)]
beat(i, locks, n, .75, .8); [bass(i, q, m, .3, .8) for q, m in ((locks + .75, 36), (locks + 1, 40), (n - .75, 40), (n - .5, 44), (n - .25, 47)) if locks < q]; [bow(i, n - 1, m, .95, .6, attack=.1, release=.04, tremolo=11, swell=lambda u: .3 + 1.0 * u) for m in (64, 68, 74, 76)]; FX.put(plate(.2, .7, swell=.95 * B), T(i, n - 1), .8)
AIR.put(C.whoosh(1.1, .8, 1), T(i, .2), .8); bed(AIR, C.wind(n * B, .34, .3), i, 0, .6); AIR.put(C.stone((locks - turns) * B, .9), T(i, turns, 0), 3.2); FAR.put(C.stone((locks - turns) * B, .9), T(i, turns, 0), .5); AIR.put(C.thud(1, 46), T(i, locks, 0), 3.6); AIR.put(C.thud(1, 130), T(i, locks, 0), 2.6); AIR.put(C.plank(1, 84), T(i, locks, 0), 4.0); FAR.put(C.stereo(C.thud(1, 46)), T(i, locks, 0), 1.0); AIR.put(C.whoosh(.8, .8), T(i, n - 1), .8)

# ---------- 6. the fall, the hand, the lock
i = 'fall'; n = L(i); stop, click = cue(i, 'stop'), cue(i, 'lock')
for k, m in enumerate((88, 85, 81, 76, 71)): bow(i, 0, m, stop - .06, .72, -.4 + .2 * k, players=5, attack=.02, release=.03, bend=lambda u, k=k: -(17 + 3 * k) * u ** 1.4, swell=lambda u: .6 + .6 * u)
AIR.put(C.wind(stop * B, lambda u: .55 + .8 * u, 1.3) * (1 - ease((sec(stop * B) - stop * B + .05) / .045)), T(i), 1.25); [AIR.put(C.whoosh(.36, .9, 1)[::(-1) ** k], T(i, stop * q), .9) for k, q in enumerate((.30, .55, .74, .88))]
for k in range(int(stop * 4)): DRM.put(drum(.5, 60 - k), T(i, k / 4), .25 + .5 * k / (stop * 4))
AIR.put(C.thud(.5, 60), T(i, stop), .5); AIR.put(C.shape(C.hiss(7200), both(hp(500), lp(4200))) * np.hanning(7200), T(i, stop + .12), .035)  # a glove closes
ST.put(C.lock(), T(i, click) - .038, 1.5); AIR.put(C.lock(), T(i, click) - .038, 1.5); AIR.put(C.beep(), T(i, click) + .22, .9, .1); BAS.put(upright(40, .2, .7), T(i, n - .5)); BAS.put(upright(44, .16, .8), T(i, n - .25)); PAL.put(clap(.8), T(i, n - .5), .5); DRM.put(tap(.7), T(i, n - .25), .6)

# ---------- 7. La Rambla
i = 'rambla'; n = L(i); shout, honk, thief, down = (cue(i, k) for k in ('shout', 'horn', 'thief', 'down')); hit(i, 0, 33, 1); FX.put(plate(2.2, .6), T(i), .9)
beat(i, 0, down, .95, 1); riff(i, 0, down, .9)
for k in range(int(down * 2)): b = k / 2 + .25; [pz(i, b, m, .5 + .2 * (k % 4 == 1), .3) for m in ((69, 72, 76) if k % 8 < 4 else (68, 71, 76) if k % 8 > 5 else (69, 74, 77))]
tpt(i, honk + .0, [(.5, 76, .25, .7), (.75, 77, .25, .7), (1, 76, .5, .9), (1.5, 74, .25, .7), (1.75, 72, .25, .7), (2, 71, .45, .9)], .8)
for k in range(8): sp(i, down - 2 + k / 4, (69, 68, 69, 72, 71, 69, 68, 64)[k] + 12, .5 + .05 * k); sp(i, down - 2 + k / 4, (69, 68, 69, 72, 71, 69, 68, 64)[k], .5 + .05 * k, .3, .8)
hit(i, down, 33, 1); stab(i, down, (57, 64, 69, 72, 76), .9); stab(i, down + .5, (56, 64, 68, 71), .7)
[bass(i, n - .5 + q, m, .2, .8) for q, m in ((0, 33), (.25, 37))]; DRM.put(roll(.42 * B, .5), T(i, n - .45))
crowd = C.babble(n * B, 24); crowd *= 1 - .35 * ease((sec(n * B)[:crowd.shape[1]] - down * B) / .1); ST.put(crowd, T(i), .8); bed(AIR, crowd, i, 0, .55); bed(AIR, C.tyres(down * B, .8, .7), i, 0, .55); AIR.put(C.freewheel(down * B, lambda u: 17 + 5 * np.sin(6 * u), .5), T(i), .5, .1); ST.put(C.scooter(1.5, .7), T(i, 1.7), .8)
ST.put(C.horn(.13, .8), T(i, honk, 0), .9, .45); AIR.put(C.horn(.13, .8), T(i, honk, 0), .5, .45)
ST.put(C.steps((down - thief) * B, 5.6, .9), T(i, thief), .9, -.35); AIR.put(C.steps((down - thief) * B, 5.6, .9), T(i, thief), .5, -.2); AIR.put(C.tumble(1), T(i, down), 2.6, -.05); ST.put(C.tumble(1), T(i, down), .7); AIR.put(C.coin(.9), T(i, down + .5), 1.2, .1)

# ---------- 8. on one wheel: the riff climbs a step with every beat, and the points tick up
POINTS = [76, 79, 81, 84, 86, 88, 91, 93, 96, 98, 100, 103, 105]
def climbs(i, b, root): [bass(i, b + q, root + m, .28, .9) for q, m in ((0, 0), (.5, 7), (.75, 6))]
i = 'arc'; n = L(i); hit(i, 0, 38, 1); FX.put(plate(2.4, .7), T(i), .9); beat(i, 0, n, 1, 1)
for k in range(n):
    r, c = ((38, (62, 65, 69, 74)), (40, (64, 67, 71, 76)), (41, (65, 69, 72, 77)))[k % 3]; climbs(i, k, r); stab(i, k, c, .6)
    for j in range(4): sp(i, k + j / 4, c[(3, 2, 1, 2)[j]], .6); sp(i, k + j / 4, c[(3, 2, 1, 2)[j]] + 12, .5, .3, .8); AIR.put(C.point(POINTS[min(12, k * 2 + j // 2)], .5 + .3 * (j % 2 == 0)), T(i, k + j / 4), .45, .35)
for notes, g, p in (([(0, 74, .75, .9), (.75, 72, .25, .7), (1, 76, .5, .9), (1.5, 74, .5, .8), (2, 77, .5, 1), (2.5, 76, .45, .9)], .95, .22), ([(0, 65, .75, .8), (.75, 64, .25, .6), (1, 67, .5, .7), (1.5, 65, .5, .7), (2, 69, .5, .8), (2.5, 67, .45, .8)], .5, -.3)): tpt(i, 0, [x for x in notes if x[0] < n], g, 1, p)
bed(AIR, C.roar(n * B, .9), i, 0, .75); SQ.put(C.roar(n * B + .3, .9), T(i), .8); SQ.put(C.applause(n * B + .5, .9), T(i), .8); bed(AIR, C.applause(n * B, .8), i, 0, .5); SQ.put(C.whistle(.7), T(i, .8), .7, -.6); SQ.put(C.clip('trick-ca-01'), T(i, 1.4), .8, .5); bed(AIR, C.freewheel(n * B, 30, .6), i, 0, .6)

# ---------- 9. once round; for one beat the world runs slow; three hits, and the coins
i = 'macba'; n = L(i); slow, land = cue(i, 'slow'), cue(i, 'board'); hit(i, 0, 43, .9); stab(i, 0, (62, 67, 71, 74, 79), .8); beat(i, 0, slow, .9, 1, 1); climbs(i, 0, 43); [AIR.put(C.point(POINTS[6 + k], .7), T(i, slow * k / 4), .45, .35) for k in range(4)]
for m in (52, 64, 68, 71, 77): bow(i, slow, m, land - slow - .08, .6, attack=.10, release=.05, bend=lambda u: -1.0 * np.sin(np.pi * u), swell=lambda u: .5 + .7 * u)
AIR.put(C.whoosh((land - slow) * B * 1.1, 1.0), T(i, slow - .05), 1.1); DRM.put(drum(.8, 44), T(i, slow), .8); [cel(i, slow + q, m, .4) for q, m in ((.33, 88), (.66, 83))]; FX.put(plate(.25, .7, swell=(land - slow) * B * .92), T(i, slow), .7)
for k, (m, c) in enumerate(((33, (57, 64, 69, 76)), (32, (56, 64, 68, 76)), (33, (57, 69, 76, 81)))):
    b = land + k * .5
    if b < n: hit(i, b, m, .9); stab(i, b, c, .85); AIR.put(C.tyres(.10, 1), T(i, b), 1.8); AIR.put(C.thud(.9, 110), T(i, b), 1.7); BEL.put(glock(c[-1] + 12, .6), T(i, b), .5, .3)
[AIR.put(C.coin(.9), T(i, land + q), .8, .35) for q in (.5, 1, 1.25, 1.5) if land + q < n]; [bass(i, n - .5 + q, m, .2, .8) for q, m in ((0, 40), (.25, 44))]
AIR.put(C.board(), T(i, land + .25), 1.0, .5); SQ.put(C.board(), T(i, land + .25), .8, .5); SQ.put(C.clip('trick-es-02'), T(i, land + .8), .8, -.5); SQ.put(C.applause(1.0, .7, 30), T(i, land + .9), .6); SQ.put(C.babble(n * B, 8), T(i), .4)

# ---------- 10. walk, ride, fly: four notes of the carol, handed from the low strings to the trumpet to the violins; then all together
i = 'way'; n = L(i); walk, ride, fly = (cue(i, k) for k in ('walk', 'ride', 'fly')); FIG = ((0, 69), (.25, 72), (.5, 71), (.75, 69)); out = fly + 1
for b, r, c in ((walk, 33, (57, 60, 64)), (ride, 41, (57, 60, 65)), (fly, 38, (57, 62, 65))): hit(i, b, r, 1); stab(i, b, c, .7); AIR.put(C.whoosh(.24, .9), T(i, b, 0) - .15, .9); DRM.put(tap(.7), T(i, b + .5), .6); PAL.put(clap(.7), T(i, b + .5), .5); FX.put(plate(.9, .4), T(i, b), .7)
[(pz(i, walk + q, m - 12, .85, g=1.3), bass(i, walk + q, m - 24, .22, .7)) for q, m in FIG]; tpt(i, ride, [(q, m, .24, .95) for q, m in FIG], 1.2); [bass(i, ride + q, m, .3, .7) for q, m in ((.5, 48), (.75, 40))]
[(sp(i, fly + q, m + 12, .85), sp(i, fly + q, m, .7, .2), cel(i, fly + q, m + 12, .6)) for q, m in FIG]; bass(i, fly + .5, 45, .3, .7)
if out < n:
    hit(i, out, 40, .9); beat(i, out, n, .8, 1)
    for k in range(int((n - out) * 4)): m = (64, 68, 71, 76)[k % 4] + 12 * (k // 4); sp(i, out + k / 4, m + 12, .6 + .08 * k); pz(i, out + k / 4, m, .7); bass(i, out + k / 4, (40, 40, 44, 47)[k % 4], .2, .8); AIR.put(C.flap(.8), T(i, out + k / 4, 0), 2.0, .2 - .1 * k)
    tpt(i, out, [(0, 74, .5, .8), (.5, 76, .45, .95)], .8); FX.put(plate(.2, .6, swell=(n - out) * B), T(i, out), .7)
[(ST.put(C.steps(.11, 9, 1.0), T(i, walk + q, 0), 1.2, -.4), AIR.put(C.steps(.11, 9, 1.0), T(i, walk + q, 0), 1.1, -.4)) for q in (0, .5)]; bed(AIR, C.freewheel(B, lambda u: 40 - 14 * u, .9), i, ride, 2.6); bed(AIR, C.tyres(B, .7), i, ride, .7); SQ.put(C.roar(B * 1.2, .6), T(i, ride), .5); [AIR.put(C.flap(1), T(i, fly + q, 0), 3.2, .35) for q in (0, .33, .67)]; bed(AIR, C.wind((n - fly) * B, lambda u: .3 + .4 * u), i, fly, .6)

# ---------- 11. pigeon: long strings over a running floor; one drop; nothing; Columbus
i = 'pigeon'; n = L(i); churro, drop, plop, land = (cue(i, k) for k in ('churro', 'drop', 'splat', 'land')); hit(i, 0, 41, .9); FX.put(plate(2.4, .6), T(i), .9)
for k in range(int(drop * 4)):
    c = ((29, 65, 69, 72), (31, 67, 71, 74), (36, 64, 67, 72), (28, 64, 68, 71))[k // 4 % 4]; sp(i, k / 4, (c[1], c[2], c[3], c[2])[k % 4], .55, -.35); sp(i, k / 4, (c[3], c[2], c[1], c[2])[k % 4] - 12, .5, .35, .9)
    if k % 4 in (0, 3): bass(i, k / 4, c[0] + (12 if c[0] < 33 else 0), .4 if k % 4 == 0 else .2, .8)
for q, m, d, v in ((0, 81, 1.4, .8), (1.5, 79, .25, .7), (1.75, 81, .25, .7), (2, 84, .75, .9), (2.75, 83, .22, .7)):
    if q + d <= drop + .1: bow(i, q, m, d, v, -.2, attack=.05, release=.10); bow(i, q, m - 12, d, v * .8, .2, .8, attack=.05, release=.10)
horns(i, 0, [(0, 60, .95, .7), (1, 62, .95, .75), (2, 64, .9, .75)], .8); beat(i, 0, drop, .8, .7); stab(i, drop, (68, 71, 76), .5); [pz(i, drop + q, m, .5) for q, m in ((.25, 68), (.5, 64)) if drop + q < plop]
long = (plop - drop - .1) * B; AIR.put(C.fall_whistle(long, .8), T(i, plop, 0) - long - .03, 1.1, .1); AIR.put(C.splat(1), T(i, plop, 0), 1.8, .05); ST.put(C.splat(1), T(i, plop, 0), .5)
hit(i, land, 33, 1); [tpt(i, land, [(0, m, .22, .9), (.25, m, .22, .8), (.5, m + 5, .47, 1)], .8, 0, p) for m, p in ((64, -.3), (68, .3), (71, .1))]; [horns(i, land, [(0, m, .45, .8), (.5, m + 5, .47, .95)], .9) for m in (52, 56)]; stab(i, land, (56, 64, 68, 71, 76), .8); hit(i, land + .5, 33, 1); stab(i, land + .5, (57, 64, 69, 73, 76, 81), .9); FX.put(plate(1.2, .6), T(i, land), .8); [BEL.put(glock(m, .6), T(i, land + .5), .5) for m in (93, 100)]
bed(AIR, C.wind(n * B, lambda u: .34 + .25 * np.sin(6.3 * u) ** 2, .3), i, 0, .7); [AIR.put(C.wings(d, 7, .7), T(i, q), 1.0, p) for q, d, p in ((.1, .5, 0), (1.2, .4, -.2), (churro + .3, .4, .1))]; bed(AIR, C.babble(churro * B, 10, bright=1500), i, 0, .35); AIR.put(C.snatch(1), T(i, churro, 0), 1.6, .15); ST.put(C.clip('near-ca-02')[:int(.42 * SR)] * (1 - ease((sec(.42) - .36) / .06)), T(i, churro + .3), .8, -.3); AIR.put(C.coo(.8), T(i, land + .55), .6)

# ---------- 12. the metro: the beat goes down the steps, the card, and the train takes over
i = 'metro'; n = L(i); tap_, train, doors = (cue(i, k) for k in ('tap', 'train', 'doors')); under = lambda x, f: shape(np.stack([x, x]), both(hp(30), lp(f)))
hit(i, 0, 45, .9); [bass(i, k * .5, m, .4, .85) for k, m in enumerate((45, 43, 41, 40)) if k * .5 < train]; [pz(i, k * .5 + .25, m, .6) for k, m in enumerate((69, 67, 65, 64)) if k * .5 < train]; beat(i, 0, tap_, .7, .5); [(ST.put(C.steps(.11, 9, .9), T(i, q, 0), 1.2), AIR.put(C.steps(.11, 9, .9), T(i, q, 0), 1.6)) for q in np.arange(0, tap_, .5)]
for k in range(int((doors - tap_) * 2)): b = tap_ + k / 2; FAR.put(under(kick(.7) if k % 2 == 0 else tap(.6), 260 if k % 2 == 0 else 700), T(i, b), .8 * (1 - .15 * k))
AIR.put(C.beep(), T(i, tap_, 0), 1.6, .15); ST.put(C.whoosh(.35, .5), T(i, tap_ + .3), .9)
x = sec((n - train) * B); near = ease(x / ((doors - train) * B)) ** 1.6 * (1 - .8 * ease((x - (doors - train) * B + .12) / .2)); [bed(AIR, shape(C.wide(len(x)), f) * near ** p, i, train, g) for f, p, g in ((both(hp(35), lp(190)), 1, 1.5), (both(hp(500), lp(3000)), 2, .30))]
AIR.put(C.whoosh((doors - train) * B, 1), T(i, train, 0), 1.2); [bow(i, train, m, doors - train - .05, .5, attack=.4, release=.08, tremolo=10, bend=lambda u: -1.5 * u ** 3, swell=lambda u: .2 + 1.1 * u) for m in (52, 57, 60, 64)]
AIR.put(C.squeak(.32, 2300, 1700, .5), T(i, doors, 0) - .34, .5); AIR.put(C.train_doors(1), T(i, doors, 0), 1.5); ST.put(C.train_doors(1), T(i, doors, 0), .7); hit(i, doors, 33, .6); [AIR.put(C.point(m, .6), T(i, doors + q, 0), .45, -.2) for q, m in ((.25, 81), (.5, 77))]; [(ST.put(C.steps(.11, 9, 1.0), T(i, doors + q, 0), 1.0), AIR.put(C.steps(.11, 9, 1.0), T(i, doors + q, 0), 1.2, .1)) for q in (.12, .88)]

# ---------- 13. she looks up and knows him: the doors shut, the band is gone, a low train and a heart; it misses a beat, she draws breath, and far away sound three notes of the carol, which nobody else hears
i = 'eyes'; n = L(i); up, knows, aside, back_ = (cue(i, k) for k in ('up', 'knows', 'aside', 'back')); ST.put(C.train_doors(.7), T(i), .45); bed(AIR, C.far_train(n * B), i, 0, .8); bed(FAR, C.far_train(n * B), i, 0, .3)
for k in (0, 1, 3, 4, 5): v = .4 if k < 3 else .5; bass(i, k, 33, .3, v); bass(i, k + .3, 33, .2, v / 2); DRM.put(drum(.3, 50), T(i, k), .30); DRM.put(drum(.3, 46), T(i, k + .3, 0), .18)
cel(i, up, 76, .5, .1); hp_(i, up, 64, .3, -.1); AIR.put(C.breath(.34, 1.1), T(i, knows, 0), 1.9, .05)
FARAWAY = [(0, 69, .72), (.75, 68, .22), (1, 69, .5)]; HRN.put(brass([(q, m, d, .5) for q, m, d in FARAWAY], B, edge=.62, vib=5, breath=.02), T(i, knows + .55), .20, .5); [cel(i, knows + .55 + q, m + 12, .45, .5) for q, m, d in FARAWAY]
for m, v in ((57, .34), (64, .32), (72, .28), (76, .24)): bow(i, knows + .3, m, n - knows - .35, v, attack=.6, release=.12, swell=lambda u: .35 + .75 * u)
[pz(i, aside + q, m, .5, .4) for q, m in ((.05, 64), (.3, 68), (.55, 64))]; [AIR.put(C.breath(.09, .8, 1), T(i, back_ + q, 0), 1.1, .05) for q in (.35, .62, .89)]; [(cel(i, back_ + k / 8, m, .5, -.3 + .08 * k), hp_(i, back_ + k / 8, m - 12, .45)) for k, m in enumerate((69, 73, 76, 81, 85, 88))]

# ---------- 14. the golden bells: one small bell for each row, tiptoe below; the glove waits; then it rings
i = 'panel'; n = L(i); over, press = cue(i, 'over'), cue(i, 'press'); rows = np.arange(over, press - .75, .5)
for k, b in enumerate(rows): m = (88, 91, 93, 96, 98)[k % 5]; BEL.put(glock(m, .6), T(i, b), .8, -.5 + .3 * k); BEL.put(glock(m + 5, .4), T(i, b + .125, 0), .5, -.4 + .3 * k); pz(i, b, (57, 60, 59, 56, 57)[k % 5], .6); bass(i, b, (33, 36, 35, 32, 33)[k % 5], .22, .6); pz(i, b + .25, (64, 64, 62, 64)[k % 4], .4, .2) if b + .25 < press - .9 else None
[AIR.put(C.leather(d, v), T(i, q), 1.6, .1) for q, d, v in ((over + .75, .3, .6), (press - .7, .34, 1.0))]; AIR.put(C.buzz(.9 * B, 1), T(i, press, 0), 1.6); ST.put(C.buzz(.9 * B, 1), T(i, press, 0), .5); AIR.put(C.key(.8), T(i, press, 0), .8)
AIR.put(C.wings(.34, 11, .9), T(i, press + .35, 0), 1.1, -.4); bed(ST, C.babble(n * B, 8, bright=1500), i, 0, .5); bed(AIR, C.wind(n * B, .2, .1), i, 0, .4)

# ---------- 15. the door phone: no music, a line that hums, a question, and a pigeon far too near
i = 'phone'; n = L(i); bird, opens = cue(i, 'bird'), cue(i, 'open'); AIR.put(C.key(1), T(i, cue(i, 'on'), 0), 1.3); bed(AIR, C.line_hum(opens * B), i, 0, .34); bed(AIR, C.loudspeaker(C.babble(opens * B, 6)[0]), i, 0, .06)
near_ = C.coo(1, 1)[:int(.60 * SR)]; near_ = near_ * ease((len(near_) - np.arange(len(near_))) / 1500); AIR.put(C.loudspeaker(near_) + near_ * 1.2, T(i, bird + .45, 0), 2.6); AIR.put(C.loudspeaker(C.leather(.18, 1)), T(i, bird, 0), .35)
AIR.put(C.half_laugh(.9), T(i, bird + 1.5, 0), 1.5, .3); GL.put(C.half_laugh(.9), T(i, bird + 1.5, 0), .5, .3); AIR.put(C.key(.9), T(i, opens, 0) - .01, 1.0); AIR.put(C.opener((n - opens) * B - .02, 1), T(i, opens, 0) + .02, 3.6, .1); GL.put(C.opener((n - opens) * B - .02, 1), T(i, opens, 0) + .02, .4, .1)

# ---------- 16. up the stairs: two notes to a beat, then four, six, and three to arrive
i = 'stairs'; n = L(i); light = cue(i, 'light'); climb = [k + j / c for k in range(int(light)) for c in [(2, 4, 6, 3)[min(3, int(k * 4 / light))]] for j in range(c)]; ST.put(C.iron_door(1), T(i, cue(i, 'door'), 0), .8); WEL.put(C.iron_door(1), T(i, cue(i, 'door'), 0), .8)
hit(i, 0, 33, .7); [bass(i, k, 33 + m, .45, .8) for k, m in enumerate((0, 2, 3, 5, 7)) if k < light]
for k, b in enumerate(climb): u = k / len(climb); m = SCALE[min(21, k + max(0, 15 - len(climb)))]; sp(i, b, m, .5 + .35 * u, -.4 + .8 * u, 1.1); sp(i, b, m + 12, .4 + .4 * u, .4 - .8 * u, .8); pz(i, b, m, .4 + .3 * u)
for b in SH[i].get('steps') or climb: u = min(1, b / light); WEL.put(C.steps(.11, 9, .7 + .3 * u), T(i, b, 0), 1.0 + .4 * u, -.5 + u); AIR.put(C.steps(.11, 9, .7 + .3 * u), T(i, b, 0), 2.2 + 1.6 * u, -.3 + .6 * u)
FX.put(plate(.4, .6, swell=light * B * .6), T(i, light * .4), .8); [bow(i, light - 1, m, .97, .5, attack=.3, release=.05, tremolo=11, swell=lambda u: .3 + .9 * u) for m in (52, 59, 64, 68)]
[bow(i, light, m, n - light - .03, .55, attack=.03, release=.08, tremolo=13, swell=lambda u: .8 + .4 * u) for m in (69, 76, 81, 88, 93)]; [cel(i, light + k / 6, m, .55, -.5 + .2 * k) for k, m in enumerate((93, 88, 95, 91, 96, 100)) if light + k / 6 < n]; [hp_(i, light + k / 12, m, .5, -.5 + .1 * k) for k, m in enumerate((69, 71, 74, 76, 78, 81, 83, 86, 88, 90)) if light + k / 12 < n]; BEL.put(glock(105, .5), T(i, light), .6); bass(i, light, 33, .8, .7); FX.put(plate(.1, .5, swell=(n - light) * B), T(i, light), .7); WEL.put(C.whoosh(1.0, .6, 1), T(i, light) - .45, .8)

i = 'offices'; n = L(i); one, two, three = (cue(i, k) for k in ('one', 'two', 'three'))
[(hit(i, b, m, .9), AIR.put(C.whoosh(.24, .9), T(i, b, 0) - .15, .9), bass(i, b + .5, m + 7, .2, .6), DRM.put(tap(.5), T(i, b + .5), .5)) for b, m in ((one, 33), (two, 41), (three, 40))]
stab(i, one, (57, 64, 69, 72, 76), 1.0); PAL.put(clap(.9), T(i, one), .9); [tpt(i, two, [(0, m, .30, 1)], 1.0, 1, p) for m, p in ((65, -.3), (69, .3), (72, 0), (77, .15))]; [cel(i, three, m, .8, p) for m, p in ((76, -.4), (80, .4), (83, 0), (88, .2))]; [BEL.put(glock(m, .7), T(i, three), .6) for m in (92, 100)]; [hp_(i, three, m, .7) for m in (52, 64, 68, 74)]; [bow(i, three, m, .85, .5, attack=.02, release=.05, tremolo=12) for m in (76, 80, 86)]
bed(GL, shape(C.wide(n * B * SR), both(hp(60), lp(700))), i, 0, .12); [GL.put(x, T(i, b, 0), .6, p) for b, x, p in ((one + .3, C.key(.8), -.4), (two + .3, C.rustle(.2, .7, 20), .3), (three + .3, C.key(.6), 0))]

AIR.put(C.whoosh(.24, .9), T(i, cue(i, 'four')) - .1, .9, .35)
GL.put(C.key(.85), T(i, cue(i, 'select')), .85, .35)
AIR.put(C.whoosh(.70, .6), T(i, cue(i, 'zoom')), .65)

# ---------- 18. the interview: no music. A clock, a machine behind glass, paper, a biscuit
i = 'interview'; n = L(i); stp = cue(i, 'stamp'); bite = cue(i, 'bite')
for k in range(n): GL.put(C.tick(k % 2), T(i, k, 0), 7 if k < stp else 3, -.45); AIR.put(C.tick(k % 2), T(i, k, 0), 6 if k < stp else 2.5, -.45)
bed(AIR, C.coffee(n * B), i, 0, .8, .5); AIR.put(shape(C.wide(n * B * SR), both(hp(60), lp(300))) * ease(sec(n * B) / .2) * ease((n * B - sec(n * B)) / .2), T(i), .15)

# ---------- 19. on the hill: the horns answer what she heard in the train
i = 'carmel'; n = L(i); lamps = cue(i, 'lamps'); [hp_(i, k / 8, m, .7, -.3 + .2 * k) for k, m in enumerate((45, 57, 64, 69))]
for m, v in ((45, .5), (52, .4), (57, .3), (64, .25)): bow(i, 0, m, n - 1, v, attack=.35, release=.3, swell=lambda u: .5 + .5 * u)
for m, v in ((40, .5), (52, .4), (56, .3), (59, .25)): bow(i, n - 1, m, .9, v, attack=.1, release=.12, swell=lambda u: .8 + .4 * u)
for k in range(int((n - lamps) * 4)): cel(i, lamps + k / 4, (81, 88, 93, 100, 93, 88)[k % 6], .22 + .01 * k, -.8 + 1.6 * k / (n * 4))
ANSWER = [(q - 1.5 + n - 2.5, m, d) for q, m, d in LINE if q >= 1.5]; tpt(i, 0, [(q, m, d * .94, .5 + .04 * k) for k, (q, m, d) in enumerate(ANSWER)], .22, 0, -.4); horns(i, 0, [(q, m, d * .96, .7 + .05 * k) for k, (q, m, d) in enumerate(ANSWER)], 1.1); horns(i, 0, [(q, m - 12, d * .96, .6) for q, m, d in ANSWER], .4); [bass(i, q, m, .8, .6) for q, m in ((0, 33), (n - 2, 38), (n - 1, 40))]; [DRM.put(drum(.4, 50), T(i, q), .3 + .1 * q / n) for q in np.arange(.5, n, .5)]
bed(AIR, C.wind(n * B, lambda u: .34 + .2 * u, .7), i, 0, 1.0); bed(AIR, C.freewheel(n * B, lambda u: 16 - 8 * u, .35), i, 0, .4); bed(AIR, C.tyres(n * B, .5), i, 0, .4); FAR.put(C.babble(n * B, 8, bright=900), T(i), .3)

# ---------- 20. the coat: wind, cloth, half a beat of nothing. When the coat leaves his shoulders the carol comes, whole for the first time, warm and unhurried; he winks on the third "fum"
i = 'coat'; n = L(i); opens = cue(i, 'open'); coat = cue(i, 'coat'); fling = cue(i, 'fling'); lid = cue(i, 'snap'); hush = coat - .5
for m, v in ((33, .5), (45, .5), (52, .4)): bow(i, 0, m, hush, v, attack=.3, release=.2, swell=lambda u: .8 - .3 * u)
[bow(i, 1, m, hush - 1, .34, attack=.8, release=.12, tremolo=10, swell=lambda u: .4 + .8 * u) for m in (64, 69, 76)]; [cel(i, q, m, .3, p) for q, m, p in ((.5, 88, -.3), (1.5, 84, .4), (2.5, 83, -.2))]
for q, m, d in LINE:
    bow(i, coat + q, m, d * .97, .74, -.2, 1.3, attack=.03, release=.12); bow(i, coat + q, m - 12, d * .97, .55, .25, .9, attack=.05, release=.14); cel(i, coat + q, m + 12, .55)
horns(i, coat, [(q, m - 12, d * .97, .55) for q, m, d in LINE], .8)
for q, c in enumerate(((33, 57, 60, 64), (36, 57, 60, 64), (40, 56, 59, 64), (40, 56, 62, 64))):
    bass(i, coat + q, c[0], .9, .65); [hp_(i, coat + q + k / 4, m, .55, -.4 + .2 * k) for k, m in enumerate((c[1], c[2], c[3], c[2] + 12))]; [bow(i, coat + q, m, .97, .30, .35, attack=.09, release=.16) for m in c[1:]]
jingle(i, coat, n, .42, .75); BEL.put(tubular(57, .7), T(i, coat), .5, .1); FX.put(plate(2.2, .5), T(i, coat), .5)
for q, m, d in FUM:
    b = coat + 4 + q; c = (40, 56, 59, 64, 68) if m == 68 else (33, 57, 60, 64, 69); DRM.put(timpani(c[0] + 12 if c[0] < 40 else 40, .7), T(i, b), .7, -.2); DRM.put(drum(.6), T(i, b), .55); bass(i, b, c[0], .8, .85); [pz(i, b, k, .7) for k in c[1:]]; [bow(i, b, k, d * .9, .6, attack=.015, release=.14) for k in c]; horns(i, b, [(0, m - 12, d * .9, .7)], .9); cel(i, b, m + 12, .7); BEL.put(tubular(m, .7), T(i, b), .6, .1)
wink = coat + 6; [BEL.put(glock(m, .7), T(i, wink + q), .8, .3) for q, m in ((0, 93), (.25, 100))]
[hp_(i, wink + 1 + k / 8, m, .5, -.5 + k * .1) for k, m in enumerate((57, 60, 64, 69, 72, 76, 81, 84)) if wink + 1 + k / 8 < n]
AIR.put(C.freewheel(1.6 * B, lambda u: 14 - 11 * u, .5), T(i), .5); AIR.put(C.tyres(1.7 * B, .5), T(i), .5); bed(AIR, C.wind(n * B, lambda u: .40 - .14 * u, .7), i, 0, .8)
AIR.put(C.cloth(.35, .5), T(i, opens - .5), .8, .1); AIR.put(C.cloth((coat - opens) * B, .7), T(i, opens), 1.0, .1); AIR.put(C.cloth(.6, 1), T(i, coat - .1), 1.6, 0); AIR.put(C.whoosh(.7, 1), T(i, fling) - .25, 1.3, .6); AIR.put(C.cloth(.5, 1), T(i, fling), 1.3, .7); AIR.put(C.snap(1), T(i, lid, 0) - .05, 3.4, -.1); GL.put(C.snap(1), T(i, lid, 0) - .05, 1.0, -.1); AIR.put(C.sparks(1.1, .9), T(i, lid, 0), 1.0); [(BEL.put(glock(m, .7), T(i, lid, 0) + .02 + k * .045, .8 - .07 * k, -.3 + .1 * k), hp_(i, lid + k * .075, m - 12, .6, .3 - .1 * k)) for k, m in enumerate((81, 84, 88, 93, 96, 100))]

# ---------- 21, the lip of the hill: one beat, everything runs, and on `lift` the wheels leave the ground
i = 'flight'; hit(i, 0, 40, .8); lift = cue(i, 'lift'); tug, moon = cue(i, 'tug'), cue(i, 'moon')
for k in range(int(lift * 8)): m = SCALE[max(0, 15 - int(lift * 8)) + k]; sp(i, k / 8, m, .5 + .05 * k, .2); sp(i, k / 8, m + 12, .5 + .05 * k, -.2); hp_(i, k / 8, m, .6)
[bass(i, q, 40, .4, .8) for q in np.arange(0, lift, .5)]; DRM.put(roll(lift * B - .03, .75), T(i)); FX.put(plate(.1, .9, swell=lift * B), T(i), .9); jingle(i, 0, lift, .7, 1)
[bow(i, 0, m, lift - .05, .85, p, 1.1, attack=.2, release=.05, tremolo=11, swell=lambda u: .35 + 1.1 * u * u) for m, p in ((40, .2), (52, .2), (59, .1), (62, -.1), (68, -.2), (76, -.3))]; horns(i, lift - 1, [(0, 52, .48, .8), (.5, 56, .45, 1)], 1.0)
bed(AIR, C.freewheel(lift * B, lambda u: 10 + 45 * u, .8), i, 0, .7); bed(AIR, C.tyres(lift * B, .8), i, 0, .6); bed(AIR, C.wind(lift * B, lambda u: .4 + .7 * u, 1), i, 0, .9)

# ---------- 21 and 22. in the air: the second half, in C, everybody. Beats count from the start of the flight. The first "fum" stands on the pigeon's first key: counted back from there, the call is sung as often as it fits, and what is left over the drums play alone
AGAIN = [(q, m, d) for q, m, d in TURN if q >= 5]; END = L(i) + L('turn'); last = L(i) + cue('turn', 'title'); TAPS = SH['turn']['taps']; fum3 = L(i) + TAPS[0]; free = fum3 - 9 - lift; more = 4 if free >= 8 else 0; calls = int(free - more) // 2; rest = free - more - calls * 2
if calls < 1: sys.exit('from the lift to the title the carol needs 13 beats; there are %.1f' % (last - lift))
sung = lift + rest; verse = sung + calls * 2; TUNE = [x for k in range(calls) for x in move(CALL, sung + 2 * k)] + move(TURN, verse) + (move(AGAIN, verse + 4) if more else []); G = lambda b: T('flight', b); early = lambda b: b < L('flight')
HARM = [(sung + 2 * k + q, c) for k in range(calls) for q, c in ((0, (36, 60, 64, 67)), (1, (35, 59, 62, 67)))] + [(verse + q, c) for q, c in ((0, (33, 57, 60, 64)), (1, (36, 60, 64, 67)), (2, (38, 57, 62, 65)), (3, (35, 59, 62, 68)), (4, (40, 56, 59, 64)), (5, (33, 57, 60, 64)), (6, (41, 57, 60, 65)), (7, (38, 57, 59, 65)), (8, (40, 56, 62, 64)))]
HARM += [(b + 4, c) for b, c in HARM if more and b >= verse + 5]; FX.put(plate(4.0, 1.0), G(lift), 1.0); DRM.put(drum(1, 48), G(lift), 1.0)
for q, m, d in TUNE:
    e = early(q); v = .92 if e else .50 + .05 * max(0, q - L(i)); s = d * (.93 if d > .3 else .85)
    bow(i, q, m + 12, s, v, -.25, 1.15 if e else .7, attack=.022, release=.10); bow(i, q, m, s, v, -.1, 1.0, attack=.022, release=.10); cel(i, q, m + 12, .8 if e else .9, .25)
    if e: BEL.put(glock(m + 24, .6), G(q), .55, .35); bow(i, q, m - 12, s, .8, .4, .9, attack=.022, release=.10)
    else: pz(i, q, m, .7); pz(i, q, m - 12, .6, .3)
horns(i, 0, [(q, m - 12, d * .95, .9) for q, m, d in TUNE if early(q)], 1.1); tpt(i, 0, [(q, m, d * .92, .85) for q, m, d in TUNE if early(q)], .85, 0)
for q, c in HARM:
    e = early(q); g = 1 if e else .6; bass(i, q, c[0], .45, .9 * g + .1); bass(i, q + .5, c[0] + (7 if c[0] < 38 else -5), .35, .7 * g); [hp_(i, q + k / 4, m + 12 * (k > 1), .7 if e else .5, -.4) for k, m in enumerate((c[1], c[2], c[3], c[1]))]; [bow(i, q, m, .95, .52 * g, .35, attack=.04, release=.12) for m in c[1:]]; bow(i, q, c[0] + 12, .95, .6 * g, .3, attack=.04, release=.12)
    if e: DRM.put(timpani(c[0] + 12 if c[0] < 38 else c[0], .8), G(q), .8, -.2); [sp(i, q + k / 4, m + 12, .5, .5, .8) for k, m in enumerate((c[3], c[2], c[3], c[1]))]
    if e and q % 2 == lift % 2: BEL.put(tubular(c[1] + 12 if c[1] < 62 else c[1], .7), G(q), .55, .1)
for k in range(int(lift * 2), int(fum3 * 2)): q = k / 2; e = early(q); SLB.put(sleigh(.8 if k % 2 == 0 else .5), G(q), .95 if e else .35, .35); (PAL.put(clap(.8), G(q), .5, -.2) if e and k % 2 else None)
beat(i, lift, L(i), .75, .6); FX.put(plate(.5, .4, swell=2.6 * B), G(fum3 - 2.8), .6)
PARCELS = SH[i].get('parcels') or [tug + k / 4 for k in range(7)]  # the rope draws tight: each parcel is jerked off the ground with three plucked notes, one step higher than the one before
for k, b in enumerate(PARCELS):
    c = next((c for q, c in reversed(HARM) if q <= b), HARM[0][1]); up = sorted(m + o for m in c[1:] for o in (12, 24, 36))
    for j in range(3): m = up[min(len(up) - 1, k // 2 + j)]; t = G(b) + j * .032; PIZ.put(pizz(m, .9, 5), t, 1.25, -.6 + .2 * k); HRP.put(harp(m, .9), t, 1.2, -.6 + .2 * k)
    AIR.put(C.leather(.09, 1), G(b), 3.0, -.6 + .2 * k); AIR.put(C.plank(.8, 300 + 40 * k), G(b), 2.4, -.6 + .2 * k)
# fum, fum ... : the orchestra holds its breath, the pigeon plays four notes on the keys P, L, A, Y, a beat of quiet, the strings tremble, and the last fum lights the title
for q, m, g, c in zip(TAPS, (81, 80, 83, 88), (2.1, 1.5, 1.9, 1.8), ((45, 60, 64), (40, 59, 64), (52, 62, 64), (40, 56, 62))):
    b = L(i) + q; BEL.put(glock(m + 12, .95), G(b), g, .1); BEL.put(glock(m, .7), G(b), g * .45, .1); cel(i, b, m, .95, .1); cel(i, b, m + 12, .6, .1); [pz(i, b, k, .42) for k in c]; bass(i, b, c[0], .3, .3)
start = cue('turn', 'play') + .5; [bow(i, L(i) + start, m, last - L(i) - start - .06, .9, p, 3.4, attack=.2, release=.04, tremolo=11, swell=lambda u: .2 + 1.0 * u * u) for m, p in ((52, .2), (59, .1), (62, -.1), (68, -.2), (76, -.3))]; DRM.put(roll(1.5 * B, .7), G(last - 1.5), 1.9); FX.put(plate(.5, .9, swell=1.6 * B), G(last - 1.6), 1.9)
c = (33, 57, 61, 64, 69, 73, 76, 81); hold = END - last - .3; m = FUM[-1][1]
DRM.put(timpani(40, .9), G(last), .9, -.2); DRM.put(drum(.9), G(last), .8); bass(i, last, c[0], min(hold, 2), .9); [pz(i, last, k, .8) for k in c[1:] + (c[1] - 12, c[3] - 12)]; BEL.put(tubular(m, .9), G(last), .8, .1); SLB.put(sleigh(.9), G(last), 1, .3); cel(i, last, m + 12, .8)
[bow(i, last, k, hold, .72, attack=.03, release=.5, swell=lambda u: 1 - .72 * ease(u * 1.15)) for k in c]; horns(i, last, [(0, m - 12, min(hold, 2.4), .8)], .9)
FX.put(plate(3.6, .6), G(last), .8); [hp_(i, last + .5 + k / 6, m, .5, -.6 + k * .1) for k, m in enumerate((57, 61, 64, 69, 73, 76, 81, 85, 88, 93))]; [BEL.put(glock(m, .5), G(last + q), .5, p) for q, m, p in ((1, 93, .5), (1.5, 97, -.4), (2, 100, .3))]
for k in range(int(max(0, END - last - 2) * 2)): SLB.put(sleigh(.5), G(last + 1 + k / 2), .4 * .85 ** k, .35)
if END - last >= 4.4: [cel(i, END - 2.5 + q, m, .45, .2) for q, m in ((0, 81), (.5, 80), (1, 81))]
AIR.put(C.whoosh(1.1, .9), G(lift - .25) + .16, .9); bed(AIR, C.wind((L(i) - lift) * B, lambda u: .42 - .12 * u, .4), i, lift, .6); [AIR.put(C.wings(.5, 7, .6), G(q), .5, .3) for q in (lift + 1.4, moon + 2)]; bed(AIR, C.sparks((L(i) - lift) * B, .6), i, lift, .5); AIR.put(C.whoosh(1.3, .8), G(moon - 1), .8); write, whole = cue(i, 'write'), cue(i, 'whole'); bed(AIR, C.sparks((whole - write) * B, .9, 40), i, write, 1.0); [cel(i, write + k * (whole - write) / 16, m, .5, -.5 + k / 15) for k, m in enumerate((72, 76, 79, 84, 76, 79, 84, 88, 79, 84, 88, 91, 84, 88, 91, 96))]

# ---------- 22. your turn: a room high over the town, a beak on four keys, and the game runs
i = 'turn'; n = L(i); play, title = cue(i, 'play'), cue(i, 'title'); bed(GL, C.babble(n * B, 7, bright=1300), i, 0, .35); bed(AIR, shape(C.wide(n * B * SR), both(hp(60), lp(500))), i, 0, .05)
[(AIR.put(C.plank(.7, 520), T(i, q, 0), 2.2, .1), AIR.put(C.key(1), T(i, q, 0), 3.0, .1), GL.put(C.key(1), T(i, q, 0), .5, .1)) for q in TAPS]; AIR.put(C.game_start(1), T(i, play, 0), 4.0, .1); AIR.put(shape(C.freewheel((title + 2 - play) * B, 24, .8), both(hp(900), lp(5000))) * ease((sec((title + 2 - play) * B)[::-1]) / .5), T(i, play, 0) + .16, .7, .1)
AIR.put(C.whoosh(1.0, .7, 1), T(i, title) - .8, .7)
for k, (m, p) in enumerate(((57, -.7), (64, .6), (61, -.2), (69, .8), (57, -.5))):  # the towers of the town answer, near and far
    if last + .5 + k * .62 < END - 2: FAR.put(tower(m, .7), G(last + .5 + k * .62) + R.uniform(-.03, .03), .5 - .05 * k, p)

# ---------- places for voices. words: (id, who, words, how, seconds it needs)
found = lambda id: next((f for f in (os.path.join(VOX, id + '.wav'), os.path.join(VOX, id + '.mp3'), os.path.join(VOX, 'robot', id + '.stand-in.wav')) if os.path.exists(f)), None)
def voiced(x): e = np.sqrt(np.mean(x[:len(x) // 2400 * 2400].reshape(-1, 2400) ** 2, 1)); return (np.nonzero(e > e.max() * .2)[0][-1] + 1) * .05  # until the last loud twentieth of a second
def says(id, who, words, how, shot, at, most, **k): PLACE.append(dict(id=id, who=who, words=words, how=how, shot=shot, at=at, most=most, needs=len(C.clip(found(id))) / SR if found(id) else most, **k))
PLACE = []; EXTRA = {'r1': dict(pan=-.35, gain=3.5, duck=2), 'r2': dict(pan=-.30, gain=4, duck=5), 'd1': dict(pan=.1), 'p1': dict(pan=.1, gain=5.5, duck=3), 'i5': dict(duck=4), 'z1': dict(gain=5, duck=5), 'z2': dict(gain=4, duck=4.5)}
LINES_ = [(s['id'], l) for s in SHOTS for l in s.get('lines', [])] + [('pigeon', dict(id='p1', who='Bald man', at=cue('pigeon', 'splat') * B + .10, most=.8, words='Ecs!', how='One short cry, looking up.')),
    ('flight', dict(id='z1', who='Voice', at=(tug + 1) * B, most=1.75, words='Ho, ho, ho.', how='The deep voice of the interview, now laughing out loud over the town. Exactly one "ho" every 0.6 seconds, on the beat.')), ('flight', dict(id='z2', who='Voice', at=(moon + .5) * B, most=1.5, words='Bon Nadal!', how='Same breath, big and warm, Catalan (bon nə-DAL).'))]  # who says what and when: the table is the same for sound, lips (tools/film/mouths.py) and subtitles; what it does not have yet stands here
for shot, l in LINES_: l['id'] in [p['id'] for p in PLACE] or says(l['id'], l['who'], l['words'], l.get('how', ''), shot, T(shot) + l['at'], l['most'], **EXTRA.get(l['id'], {}), **({'clip': l['clip']} if 'clip' in l else {}))
AT = {p['id']: p['at'] for p in PLACE}
PLACE.sort(key=lambda p: p['at'])
# the hands of the interview follow the words
i = 'interview'; GLS = lambda x, t, g=1.0, p=0.0: (AIR.put(x, t, g, p), GL.put(x, t, g * .8, p)); GLS(C.rustle(.5, .8), T(i) + .02, .8, -.3); GLS(C.rustle(.28, .6, 30), AT['i1'] + 1.9, .7, .1); GLS(C.rustle(.42, .9), AT['i3'] - .30, .8, -.3); GLS(C.modal(2900, ((1, 1, .02), (1.8, .5, .015)), .05, .5, 4000), AT['i5'] - .3, .05, .35)
ck = cue(i, 'cookie'); GLS(shape(hiss(14400), both(hp(500), lp(3600))) * np.hanning(14400) ** 2, T(i, ck), .10, -.1); GLS(C.modal(3150, ((1, 1, .5), (1.52, .5, .35), (2.7, .4, .2)), .6, .3, 5000), T(i, ck + .45), .035, 0); GLS(C.crunch(1), T(i, bite), 3.6, .1); GLS(C.crunch(.6), T(i, bite) + .30, 1.5, .1); pz(i, (bite + stp) / 2 + .25, 76, .8, .2, 1.3)  # the glance: one plucked note
ls, pk = cue(i, 'list'), cue(i, 'pick'); [GLS(C.modal(1, ((1900, 1, .02), (3200, .5, .012)), .05, .4, 4200), T(i, ls, 0) + k * .07, .16 - .02 * k, .3) for k in range(4)]; GLS(C.key(.9), T(i, pk, 0), 1.3, .15); GLS(C.point(88, .7), T(i, pk, 0) + .05, .35, .2); GLS(C.leather(.3, .6), AT['i4'] - .35, .5, -.3)
GLS(C.stamp(1), T(i, stp) - .045, 2.4); DRM.put(drum(.9, 46), T(i, stp), .7); hit(i, stp + .5, 33, .6) if stp + .5 < L(i) else None; [(hp_(i, stp + .5 + q, m, .7), cel(i, stp + .5 + q, m + 12, .7)) for q, m in ((0, 69), (.25, 73), (.5, 76), (.75, 81)) if stp + .5 + q < L(i)]; [bow(i, stp + .5, m, max(.4, L(i) - stp - .5), .5, attack=.25, release=.3, swell=lambda u: .5 + .5 * u) for m in (45, 57, 64, 69, 73)]

# ---------- rooms and mix
clock = np.arange(N + SR * 8) / SR; gate = lambda a, b, i, o: ease((clock - a + i) / i) * ease((b + o - clock) / o)
HALL = hall((22, 34, 13), (2.0, 1.8, 1.5, .7), seed=3, tail=.9); STAGE = hall((22, 34, 13), (1.6, 1.4, 1.1, .6), src=(-3.5, 9), seed=4, tail=1.0); STREETS = hall((14, 60, 22), (1.0, 1.1, .9, .4), wall=.72, src=(-3, 9), seed=5, tail=.6); SQUARE = hall((60, 70, 30), (1.5, 1.6, 1.3, .5), wall=.75, src=(-6, 14), seed=6, tail=.7); GLASS = hall((6.2, 8.5, 2.9), (.5, .55, .5, .35), wall=.86, src=(-1.1, 1.7), seed=7, tail=.6); WELL = hall((6, 7, 26), (2.4, 2.3, 1.8, .7), wall=.88, src=(-1.2, 2), seed=9, tail=1.2); SKY = hall((60, 90, 40), (3.4, 3.4, 2.4, .9), src=(-8, 20), seed=8, first=False)
wood = lambda bus, f, seed: through(bus.b, body(f, seed))
def power(x): y = shape(x, both(hp(60, 2), lambda w: 1 + .585 / (1 + (1600 / w) ** 4))) ** 2; e = np.cumsum(np.concatenate([[0], y.sum(0)])); k = np.arange(0, x.shape[1] - 19200, 4800); return (e[k + 19200] - e[k]) / 19200
def level(x, lufs):
    if not x.any(): return x
    e = power(x); e = e[e > e.max() * 1e-5]; e = e[e > e.mean() * .1]; return x * db(lufs + .69 - 10 * np.log10(e.mean() + 1e-15))  # each track is set by how loud it sounds while it plays
TRACK = {'violins': level(wood(VLN, 275, 11), -17.5), 'cellos': level(wood(VLC, 105, 12), -22), 'pizz': level(shape(wood(PIZ, 280, 13), both(hp(170), bump(2600, 1, 1))), -18), 'pizzlow': level(wood(PZC, 110, 14), -25),
    'bass': level(shape(wood(BAS, 62, 15), both(hp(36, 2), bump(110, .8, -2), bump(900, 1, 8), lp(6000, 1))), -19.5), 'trumpet': level(np.stack([shape(x, HARMON) for x in TPT.b]), -18), 'open': level(shape(TPO.b, OPEN), -19), 'horns': level(shape(HRN.b, HORN), -20), 'celesta': level(shape(CEL.b, bump(3500, 1.2, 5)), -23.5), 'harp': level(shape(HRP.b, bump(2500, 1.2, 4)), -25),
    'bells': level(BEL.b, -23), 'drums': level(np.tanh(shape(DRM.b, both(hp(38), bump(3500, 1.6, 4), bump(75, .8, -2))) * .8), -17), 'palmas': level(PAL.b, -24), 'sleigh': level(SLB.b, -25), 'cymbals': level(FX.b, -23)}
if any(np.isnan(x).any() for x in TRACK.values()): sys.exit('not a number in: ' + ', '.join(k for k, x in TRACK.items() if np.isnan(x).any()))
if 'only' in ARG: TRACK = {k: x if k in ARG['only'].split(',') else x * 0 for k, x in TRACK.items()}
if 'tracks' in sys.argv:  # how loud each track is in each shot, and which part of it lies above 2 kHz
    for k, x in TRACK.items(): print('%-9s' % k, ' '.join('%s %.0f' % (s['id'][:4], -.69 + 10 * np.log10(power(x[:, int(s['at'] * B * SR):int((s['at'] + s['beats']) * B * SR)]).mean() + 1e-7)) for s in SHOTS), ' bright %.0f' % (10 * np.log10(np.mean(shape(x, hp(2000, 8)) ** 2) / np.mean(x ** 2) + 1e-9)))
send = lambda **g: sum(TRACK[k] * v for k, v in g.items()); dry = sum(TRACK.values())
near = send(violins=.34, cellos=.3, pizz=.26, pizzlow=.2, bass=.05, trumpet=.24, open=.2, celesta=.3, harp=.3, palmas=.28, drums=.11, sleigh=.2); back = send(violins=.10, horns=.55, open=.3, bells=.4, cymbals=.2)
up = T('flight', lift, 0); big = ease((clock - up + .05) / .05); music = dry + ring(near, HALL) + ring(back, STAGE) + ring(send(violins=.15, horns=.2, bells=.35, celesta=.2, sleigh=.12) * big, SKY) + ring(send(violins=.5, pizz=.4, celesta=.5, harp=.4, drums=.15) * gate(T('stairs'), T('stairs') + L('stairs') * B, .01, .02), WELL)
city = AIR.b + ring(ST.b, STREETS) * .8 + ring(SQ.b, SQUARE) * .8 + ring(GL.b, GLASS) * .5 + ring(WEL.b, WELL) * .8 + ring(FAR.b, SKY) * .9 + FAR.b * .25
TOWN = {'eyes': -27, 'sea': -17.5, 'batllo': -18, 'guell': -18, 'inside': -20, 'sagrada': -17, 'fall': -15.5, 'rambla': -18, 'arc': -18.5, 'macba': -18, 'way': -17.5, 'pigeon': -18, 'metro': -14.5, 'panel': -17, 'phone': -20, 'stairs': -16, 'offices': -24, 'interview': -31, 'carmel': -25, 'coat': -23, 'flight': -21, 'turn': -24}; k, g = [], []  # how loud the city is in each shot
for s in SHOTS: e = power(city[:, int(s['at'] * B * SR):int((s['at'] + s['beats']) * B * SR)]); v = TOWN[s['id']] + .69 - 10 * np.log10((np.median(e) if s['id'] == 'interview' else e.mean()) + 1e-12); k += [s['at'] * B + .01, (s['at'] + s['beats']) * B - .01]; g += [v, v]
city *= db(np.interp(clock, k, g))
i0, i1 = T('interview'), T('interview') + L('interview') * B; shut = 1 - gate(i0 + .10, T('interview', stp) - .06, .10, .05); music *= shut  # the band stops dead at the office door
music *= 1 - .9992 * gate(T('coat', hush, 0) + .035, T('coat', coat, 0) - .004, .035, .004)  # half a beat without music: only the cloth
s0, s1 = T('fall', stop, 0), T('fall', click, 0); music *= 1 - .97 * gate(s0 + .04, s1 + .5 * B - .02, .04, .02)
silent = lambda a, b: 1 - .9995 * gate(a, b, .05, .004); music *= silent(T('panel', press, 0) - .5 * B, T('stairs')) * silent(T('pigeon', plop, 0) - .02, T('pigeon', land, 0) - .004); after = T('pigeon', plop, 0); city *= 1 - .75 * gate(after + .22, T('pigeon', land, 0) - .004, .08, .004)
k = gate(T('metro', tap_, 0), T('metro', train, 0) + .1, .4, .3) * .8; music = music * (1 - k) + shape(music, lp(420, 1)) * 1.3 * k  # heard from below the street
a0, a1 = T('macba', slow, 0), T('macba', land, 0); k = gate(a0 + .03, a1 - .02, .03, .02); music = music * (1 - k) + shape(music, lp(900, 1)) * 1.25 * k

dip, deep, talk, said = np.zeros(len(clock)), np.zeros(len(clock)), np.zeros((2, len(clock))), []; echo = Bus(); inside = Bus()
for p in PLACE:
    f = found(p['id']) or p.get('clip'); a, m = p['at'], p['most']; x = C.clip(f) if f else None
    if f and f == p.get('clip') and len(x) > round(m * SR):
        x = x[:round(m * SR)]
        x[-480:] *= ease(np.arange(480) / 480)[::-1]
    loud_ = voiced(x) if f else m; dip = np.maximum(dip, gate(a, a + loud_, .10, .22)); deep = np.maximum(deep, gate(a, a + loud_, .12, .30) * p.get('duck', 0))
    if not f: continue
    x = C.loudspeaker(x) if p['shot'] == 'phone' and 'stand-in' not in f else x; said.append(p['id']); long = len(x) / SR; z = C.stereo(x, p.get('pan', {'Isaura': -.35, 'Garcelan': .35}.get(p['who'], 0))) * 1.5 * db(p.get('gain', 0)); k = int(a * SR); m_ = min(z.shape[1], len(clock) - k); talk[:, k:k + m_] += z[:, :m_]; (inside if p['shot'] in ('interview', 'phone') else echo).put(x, a, 1.4 * db(p.get('gain', 0)), p.get('pan', 0) * .6)
    if long > m + .1: print('%s lasts %.2f s; its place is %.2f s' % (p['id'], long, m))
talk = talk + ring(echo.b, STREETS) * .35 + ring(inside.b, GLASS) * .22
speech = lambda w: np.exp(-np.clip(np.abs(np.log2(w / 1500)) - 1.2, 0, 9) ** 2 / .4); room_for = lambda x, wide_, mid: (x - shape(x, speech) * (1 - db(mid * dip))) * db(wide_ * dip); music = room_for(music, -4.0, -6); city = room_for(city, -2.0, -4) * db(-deep); music = music * db(-deep)
ARC = {'eyes': 0, 'sea': -.5, 'batllo': 0, 'guell': 0, 'inside': .6, 'sagrada': .7, 'fall': .5, 'rambla': 0, 'arc': .8, 'macba': 0, 'way': -.5, 'pigeon': 0, 'metro': .5, 'panel': -1.5, 'phone': 0, 'stairs': .5, 'offices': -1, 'interview': 0, 'carmel': -2.5, 'coat': 1.3, 'flight': -1.8, 'turn': 0}; k = [q for s in SHOTS for q in (s['at'] * B + .02, (s['at'] + s['beats']) * B - .05)]; arc = db(np.interp(clock, k, [ARC[s['id']] for s in SHOTS for _ in (0, 1)]))
tone = lambda w: (1 + .12 / (1 + (5000 / w) ** 2)) * (1 - .14 * np.exp(-(np.log2(w / 300) / .8) ** 2)); t = np.arange(N) / SR; last_ = (1 - ease((t - (LEN - 1.1)) / 1.05)) * ease(t / .012)
stems = {'music': shape(shape(music * arc, hp(30, 2))[:, :N], tone) * last_, 'city': shape(shape(city, hp(38, 2))[:, :N], tone) * last_, 'voices': talk[:, :N] * last_}
def save(x, p):
    with wave.open(p, 'wb') as f: f.setnchannels(2); f.setsampwidth(3); f.setframerate(SR); q = np.clip(np.round(x.T.reshape(-1) * 8388607), -8388608, 8388607).astype('<i4'); f.writeframes(q.view('u1').reshape(-1, 4)[:, :3].tobytes())
def loud(p): j = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', p, '-af', 'loudnorm=I=-14:TP=-1:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; j = json.loads(re.findall(r'\{[^{}]*\}', j)[-1]); return float(j['input_i']), float(j['input_tp']), float(j['input_lra'])
def limit(x, top):
    """Looks 5 ms ahead, lets go over 120 ms; peaks are measured between samples too."""
    m = x.shape[1]; X = np.fft.rfft(x, axis=1); up = np.fft.irfft(np.pad(X, ((0, 0), (0, m * 2 + 1 - X.shape[1]))), m * 4, axis=1) * 4; pk = np.abs(up).max(0).reshape(m, 4).max(1); q = 1 - np.minimum(1, top / np.maximum(pk, 1e-9)); k = 256; blocks = np.append(q[:m // k * k].reshape(-1, k).max(1), q[m // k * k:].max(initial=0)); e = 0; out = np.zeros(len(blocks) + 2); rel = np.exp(-k / SR / .12)
    for i, v in enumerate(blocks): e = max(v, e * rel); out[i] = e
    hold = np.maximum(np.maximum(out[:-1], np.roll(out[:-1], -1)), np.roll(out[:-1], 1)); return x * (1 - np.interp(np.arange(m), np.arange(len(hold)) * k + k / 2, hold))
p = os.path.join(OUT, NAME + '.wav'); mix = sum(stems.values()); one = np.sort(np.abs(mix).max(0))[int(N * .9995)]; knee = lambda x: np.tanh(x * 1.1) / np.tanh(1.1); mix = knee(mix / one); g = .6
for _ in range(9):
    y = limit(mix * g, db(-1.6)); save(y, p); info = loud(p)
    if abs(info[0] + 14) < .1: break
    g *= db(-14 - info[0])
if 'stems' in sys.argv: [save(np.clip(x / one, -1, 1), os.path.join(OUT, NAME + '-' + k + '.wav')) for k, x in stems.items()]
rows = [{k: (round(v, 2) if isinstance(v, float) else v) for k, v in dict(id=p_['id'], who=p_['who'], words=p_['words'], how=p_['how'], shot=p_['shot'], at=p_['at'], most=p_['most'], needs=p_['needs'], recorded=p_['id'] in said).items()} for p_ in PLACE]
json.dump({'about': 'Lines of the film. at: seconds from the start of the film; most: seconds free in this cut; needs: seconds the words take when spoken naturally. Put recordings at work/film2/voices/<id>.wav', 'length': round(LEN, 2), 'lines': rows}, open(os.path.join(LINES, 'voices.json' if NAME == 'score' else 'voices-%s.json' % NAME), 'w'), ensure_ascii=False, indent=1)
print('%s.wav  %.1f s, %.2f LUFS, true peak %.2f dB, range %.1f LU, limiter %.1f dB at most; voices %d of %d%s' % (NAME, N / SR, *info, -20 * np.log10(np.min(np.abs(y).max(0)[np.abs(mix * g).max(0) > .5] / np.abs(mix * g).max(0)[np.abs(mix * g).max(0) > .5])), len(said), len(PLACE), ''.join('; %s is %.1f s too long for its place' % (q['id'], q['needs'] - q['most']) for q in PLACE if q['needs'] > q['most'] + .05)))
if 'video' in sys.argv or 'proof' in sys.argv: import score2_proof; score2_proof.make(p, NAME, OUT, SHOTS, B, rows, 'video' in sys.argv)
