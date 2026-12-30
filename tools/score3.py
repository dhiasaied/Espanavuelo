"""The sound of the film for the people of Norrsken: music, noises, voices and mix, all made by code. The house is the band.

  uv run --with numpy,scipy,numba,pillow tools/score3.py        both versions
  ... tools/score3.py a                                          only the rumba (b: only the beach)
  ... tools/score3.py tracks                                     also how loud each part is in each shot

Reads tools/norrsken.cut.json and writes to work/film/norrsken: score.wav (A) and score-b.wav (B), 48 kHz, -14 LUFS, true peak under -1 dB,
each with its stems -music, -noises, -voices, and voices.json with the place of every line. A cue moved in the table moves everything.
Voices: the same cuts as the lip tracks, from CUT=norrsken uv run --with numpy tools/film/mouths.py.
tools/score3_check.py measures the result.
"""
import json
import os
from pathlib import Path
import subprocess
import sys
import numpy as np
from film.mix import LIPS, inputs, write_receipt
from film.mouths import recorded_track
from score2_band import HORN, OPEN, R, SR, both, bump, body, ease, hall, hp, lp, ring, shape, sweep, through
from score3_band import choir, pad
from score3_beach import Beach
from score3_desk import Desk, Table, curve, echo, master, save, settle, slow, swallow, to_loudness, window
from score3_film import Film
from score3_groove import Rumba
from score3_morning import Morning

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'work', 'film', 'norrsken')
VOICES = os.environ.get('VOICES', os.path.join(ROOT, 'work', 'film-norrsken', 'voices'))
SPEECH = -16.5


def fresh(seed):
    """Every part rolls its own dice, so that a change in one leaves the others as they are."""
    R.bit_generator.state = np.random.default_rng(seed).bit_generator.state


def spoken(line, mouth):
    """Keep the start of the recording aligned with its lip track."""
    path = os.path.join(VOICES, line['id'] + '.wav')
    if not os.path.isfile(path):
        raise FileNotFoundError(f'{path} missing. Run CUT=norrsken uv run --with numpy tools/film/mouths.py first.')
    if mouth != recorded_track(line, path):
        raise ValueError(f'{path} does not match the recorded take and mouth track for {line["id"]}. Run CUT=norrsken tools/film/mouths.py with the approved clips.')
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float)
    x = shape(x, both(hp(85, 3), bump(260, .8, -1.5), bump(3200, .9, 2)))
    e = envelope(x)
    x = x / np.sqrt(np.mean(e[e > e.max() * .15] ** 2))
    return np.tanh(x * .45) / .45, os.path.basename(path)


def envelope(x, step=480):
    return np.sqrt(np.mean(x[:len(x) // step * step].reshape(-1, step) ** 2, 1))


def speech_bounds(x):
    e = envelope(x)
    on = np.flatnonzero(e > e.max() * .08)
    return on[0] / 100, (on[-1] + 1) / 100


class Cast:
    """All voices in their places."""

    def __init__(self, table):
        self.lines, self.talk, self.sounds = table.lines(), {}, {}
        mouths = json.loads(LIPS.read_bytes())
        for line in self.lines:
            x, line['from'] = spoken(line, mouths.get(line['id']))
            first, last = speech_bounds(x)
            line['needs'] = len(x) / SR
            self.sounds[line['id']] = x
            self.talk[line['id']] = (line['start'] + first, line['start'] + last)
            if last > line['most'] + .05:
                print('%s lasts %.2f s, its place is %.2f s' % (line['id'], last, line['most']))

    def stage(self, desk):
        side = dict(Ondina=.05, Anselmo=-.10, Leandro=.16, you=0)
        for line in self.lines:
            desk.put('lobby' if line['shot'] == 'fika' else 'office', self.sounds[line['id']], line['start'] / desk.beat, 1, side[line['who']])
        lobby, office = desk.track('lobby'), desk.track('office')
        return settle(lobby + ring(lobby, LOBBY) * .16, SPEECH) + settle(office + ring(office, OFFICE) * .14, SPEECH)

    def over(self, clock, before=.10, after=.22):
        """1 while somebody speaks."""
        return np.max([window(clock, *self.talk[line['id']], before, after) for line in self.lines], axis=0)

    def write(self, path, length):
        rows = [{k: round(line[k], 3) if isinstance(line[k], float) else line[k] for k in ('id', 'who', 'words', 'shot', 'start', 'most', 'needs', 'from')} for line in self.lines]
        json.dump(dict(about='Lines in seconds from the start of the film. Each file also drives the lips.', length=round(length, 2), lines=rows), open(path, 'w'), ensure_ascii=False, indent=1)


CONCERT = hall((22, 34, 13), (2.0, 1.8, 1.5, .7), seed=3, tail=.9)
NAVE = hall((45, 60, 45), (6.5, 6.0, 4.2, 1.6), wall=.86, src=(-6, 18), seed=12, tail=1.5)
LOBBY = hall((13, 24, 4.2), (.9, .95, .8, .45), wall=.8, src=(-2, 4), seed=5, tail=.7)
OFFICE = hall((5.5, 8, 2.9), (.45, .5, .42, .3), wall=.82, src=(-1, 1.6), seed=7, tail=.6)
POOL = hall((9, 16, 3.4), (2.6, 2.7, 2.3, .9), wall=.93, src=(-1.6, 3), seed=9, tail=1.2)
STUDIO = hall((7, 9, 3.4), (.35, .38, .34, .22), wall=.72, src=(-1.4, 1.8), seed=15, tail=.6)
SKY = hall((60, 90, 40), (2.6, 2.6, 1.9, .7), src=(-8, 20), seed=8, first=False)


def balance(desk, levels):
    """Each track to its loudness; the names in `levels` are all there may be."""
    unknown = set(desk.tracks) - set(levels)
    if unknown:
        sys.exit('no loudness given for: ' + ', '.join(sorted(unknown)))
    return {k: settle(x, levels[k]) for k, x in desk.tracks.items()}


def by_shot(name, x, table):
    from score3_ear import loudness
    print('%-9s' % name, ' '.join('%s %.0f' % (s['id'][:4], loudness(x[:, int(s['at'] * table.beat * SR):int((s['at'] + s['beats']) * table.beat * SR)])) for s in table.shots))


def grand(table, desk, report):
    """The morning, in a concert hall; inside the temple in the temple."""
    fresh(1882)
    Morning(desk, table).play()
    t = desk.tracks
    t['bones'], t['trumpets'], t['horns'] = shape(t['bones'], both(hp(45), bump(900, .8, 4), lp(3600, 1))), shape(t['trumpets'], OPEN), shape(t['horns'], HORN)
    t['high'], t['low'] = through(t['high'], body(275, 11)), through(t['low'], body(105, 12))
    parts = balance(desk, dict(high=-17.5, low=-18.5, horns=-20, bones=-18, trumpets=-20, drums=-19, cymbals=-25, harp=-20, plucked=-22, organ=-15, choir=-15))
    if report:
        for name, x in parts.items():
            by_shot(name, x, table)
    dry = sum(parts.values())
    B = table.beat
    temple = window(desk.clock, table.cue('inside', 'chord') * B, table.end('inside') * B, .004, .03)
    wet = ring(dry * (1 - temple), CONCERT) * .30 + ring(dry * temple, NAVE) * .75
    tail = curve(desk.clock, [(table.end('inside') * B, 0), (table.end('inside') * B + .12, -9), (table.end('pedrera') * B, -18), (table.cue('sagrada', 'cross') * B - .1, -24), (table.cue('sagrada', 'cross') * B, 0)])
    wet = wet * np.where(desk.clock > table.end('inside') * B, tail, 1)
    return shape(dry * (1 - .25 * temple) + wet, both(hp(32), bump(300, .9, -1.5), bump(7500, 1.6, 5)))


RUMBA = dict(guitar=-15.5, bass=-15.5, kick=-18.5, steps=-23, knock=-24, keys=-29.5, cups=-29, steam=-30, grinder=-28.5, palmes=-20, skins=-22, beep=-23, high=-20.5, low=-24, trumpets=-24.5, drops=-29, printer=-29, lift=-27, cymbals=-27, drums=-22)
BEACH = dict(kick=-16, bass=-15.5, knock=-25, palmes=-24, steam=-27, keys=-30, cups=-29, skins=-22, grinder=-30, keysound=-20.5, chop=-24, lead=-21, wood=-25.5, pad=-26, beep=-24, high=-23, low=-25, drops=-29, printer=-30, steps=-25, lift=-27, cymbals=-28, drums=-22)


def rumba(desk, report=None):
    t = desk.tracks
    if 'trumpets' in t:
        t['trumpets'] = shape(t['trumpets'], OPEN)
    for name, wood, seed in (('high', 275, 11), ('low', 105, 12)):
        if name in t:
            t[name] = through(t[name], body(wood, seed))
    t['guitar'] = shape(t['guitar'], both(hp(85), bump(230, .7, -3), bump(3800, 1.2, 6)))
    t['bass'] = shape(t['bass'], bump(850, .9, 4))
    parts = balance(desk, RUMBA)
    for name in report or ():
        if name in parts:
            by_shot(name, parts[name], TABLE)
    send = lambda **g: sum(parts[k] * v for k, v in g.items() if k in parts)
    dry = sum(parts.values())
    room = ring(send(guitar=.5, palmes=.8, skins=.5, kick=.2, steps=.5, knock=.5, keys=.3, cups=.6, steam=.4, grinder=.4, printer=.4, bass=.08), STUDIO)
    big = ring(send(high=.30, low=.25, trumpets=.35, beep=.30, drops=.6, lift=.4, palmes=.12, drums=.3, guitar=.06), CONCERT)
    return dry + room * .55 + big


def beach(desk, report=None):
    t, clock = desk.tracks, desk.clock
    for name, wood, seed in (('high', 275, 11), ('low', 105, 12)):
        if name in t:
            t[name] = through(t[name], body(wood, seed))
    if 'lead' in t:
        t['lead'] = through(t['lead'], body(98, 31)) + t['lead'] * .3
    t['bass'] = shape(t['bass'], bump(700, .9, 3))
    swing = np.sin(2 * np.pi * clock / (desk.beat * 1.5))
    t['keysound'] = shape(np.tanh(t['keysound'] * 1.3), both(hp(110), bump(1800, 1, 2), lp(5200, 1))) * np.stack([1 + .28 * swing, 1 - .28 * swing])
    parts = balance(desk, BEACH)
    beat_of_kick = np.abs(parts['kick']).max(0)
    pumped = 1 - .45 * np.clip(shape(beat_of_kick, lp(7, 1)) / (beat_of_kick.max() * .16 + 1e-9), 0, 1)
    for name in ('pad', 'keysound'):
        if name in parts:
            parts[name] = parts[name] * pumped
    for name in report or ():
        if name in parts:
            by_shot(name, parts[name], TABLE)
    send = lambda **g: sum(parts[k] * v for k, v in g.items() if k in parts)
    dry = sum(parts.values())
    late = echo(send(beep=.55, chop=.5, lead=.30, wood=.45, cups=.4, drops=.4), .75 * desk.beat, .45, 5)
    room = ring(send(kick=.05, knock=.6, palmes=.8, skins=.5, keys=.3, cups=.4, steam=.4, steps=.5, grinder=.4, keysound=.25, printer=.4), STUDIO)
    big = ring(send(high=.35, low=.25, chop=.6, lead=.18, beep=.25, wood=.3, pad=.25, drops=.5, lift=.4, drums=.3) + late * .3, CONCERT)
    return dry + late + room * .55 + big


VERSIONS = dict(a=(Rumba, rumba, 'score'), b=(Beach, beach, 'score-b'))


def sunk(player, mixer, table, clock):
    """The groove from under the water: the tape sinks to half its speed and an octave down, the high notes stay above. The D of the band is still a D, and its beep is now the hum of the telephone."""
    fresh(144)
    small = Desk(12, table.beat)
    player(small, table).loop(0, 12)
    played = mixer(small)
    k = int(round(4 * table.beat * SR))
    loop = played[:, k:2 * k]
    at = table.cue('spa', 'splash') * table.beat
    x = slow(loop, clock, at, .45)
    u = clock - at
    corner = 430 + 9000 * np.exp(-np.maximum(u, 0) * 11) + 90 * np.sin(2 * np.pi * .37 * u)
    x = np.stack([sweep(sweep(c, corner, .9, 0), corner * 1.3, .7, 0) for c in x])
    out = table.cue('spa', 'hum') * table.beat
    x = settle(x * curve(clock, [(at + .35, 0), (at + 1.1, -6), (out - 1.2, -11), (out - .30, -30), (out - .1, -80)]) * window(clock, at, out, .003, .05), -22.5)
    return x + ring(x, POOL) * .45


def warmth(table, desk):
    """Pads over the water: D, then G, and always the A on top."""
    fresh(27)
    B = table.beat
    a, turn, hum = table.cue('spa', 'under'), table.cue('spa', 'splash') + 4, table.cue('spa', 'hum')
    for start, end, notes in ((a, turn, (50, 57, 62, 66, 69, 76)), (turn, hum - .4, (43, 50, 55, 59, 62, 69))):
        d = (end - start) * B
        desk.put('pad', pad(notes, d, .8, dark=760, rise=.9 if start == a else .5, fall=.9), start)
        desk.put('choir', choir(notes[1:], d, .7, 'oo', singers=4, rise=.9 if start == a else .5, fall=.9), start)
    x = settle(desk.track('pad'), -22) + settle(desk.track('choir'), -21.5)
    return x + ring(x, POOL) * .30


def scenes(table, cast, desk):
    """All noises, each in its room."""
    fresh(132)
    Film(desk, table, cast.talk).play()
    t = desk.tracks
    rooms = (('nave', NAVE, .5), ('lobby', LOBBY, .5), ('office', OFFICE, .5), ('pool', POOL, .9), ('roof', SKY, .25))
    return t['air'] + sum(t[k] * (.6 if k != 'pool' else .35) + ring(t[k], room) * wet for k, room, wet in rooms if k in t)


MUSIC = dict(sea=(-27, -19), batllo=-16.5, guell=-15.5, inside=-11.5, pedrera=-13, sagrada=(-14, -9.5), zoom=(-15, -12), door=-60, card=-21, fika=-21, up=-13, interview=-22.5, spa=-21.5, mugs=-33, roof=-10.5, end=(-14.5, -19.5))
NOISES = dict(sea=-20, batllo=-27, guell=-28, inside=-36, pedrera=-27, sagrada=-25, zoom=-16, door=-22, card=-28, fika=-27, up=-27, interview=-33, spa=-19, mugs=-27, roof=-18, end=(-28, -36))


def main():
    wanted = [v for v in VERSIONS if v in sys.argv] or list(VERSIONS)
    report = 'tracks' in sys.argv
    os.makedirs(OUT, exist_ok=True)
    table, B = TABLE, TABLE.beat
    new = lambda: Desk(table.beats, B)
    clock = new().clock
    sources = inputs()
    cast = Cast(table)
    voices = cast.stage(new())
    noises = scenes(table, cast, new())
    morning = grand(table, new(), report)
    pads = warmth(table, new())
    n = int(round(table.length * SR))
    silence = (table.cue('zoom', 'stop3') * B, table.start('door') * B)
    speaking = cast.over(clock)
    speech = lambda w: np.exp(-np.clip(np.abs(np.log2(w / 1500)) - 1.2, 0, 9) ** 2 / .4)
    aside = lambda x, whole, middle: (x - shape(x, speech) * (1 - 10 ** (middle * speaking / 20))) * 10 ** (whole * speaking / 20)
    out = ease(clock / .012) * (1 - ease((clock - table.length + .30) / .29))
    air = swallow(aside(to_loudness(noises, clock, table, NOISES), -3, -7), clock, [silence])
    for v in wanted:
        player, mixer, name = VERSIONS[v]
        fresh(100)
        desk = new()
        player(desk, table, cast.talk).play()
        groove = mixer(desk, sorted(desk.tracks) if report else None)
        groove = swallow(groove, clock, [(max(cast.talk['n2'][1] + .03, 0), table.cue('interview', 'hired') * B), (table.start('mugs') * B, (table.start('roof') - .5) * B - .02)])
        music = swallow(morning * window(clock, 0, table.start('door') * B, .01, .01), clock, [silence]) + groove + pads + sunk(player, mixer, table, clock)
        music = aside(to_loudness(music, clock, table, MUSIC), -3, -11)
        stems = {k: (x * out)[:, :n] for k, x in dict(music=music, noises=air, voices=voices).items()}
        if report:
            for k, x in stems.items():
                by_shot(k, x, table)
        wav = Path(OUT, name + '.wav')
        found, gain = master(sum(stems.values()), str(wav))
        for k, x in stems.items():
            save(np.clip(x * gain, -1, 1), os.path.join(OUT, '%s-%s.wav' % (name, k)))
        write_receipt(wav, sources)
        print('%s.wav  %.1f s, %.2f LUFS, true peak %.2f dB, range %.1f LU, gain %.1f dB' % (name, table.length, *found, 20 * np.log10(gain)))
    cast.write(os.path.join(OUT, 'voices.json'), table.length)
    print('voices: ' + ', '.join('%s %s' % (line['id'], line['from']) for line in cast.lines))


TABLE = Table(os.path.join(ROOT, 'tools', 'norrsken.cut.json'))
if __name__ == '__main__':
    main()
