from hashlib import sha256
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

OUT = Path(__file__).resolve().parents[3] / 'public/data/radio/music'
CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/'


def encode(source, target, song):
    command = ['ffmpeg', '-hide_banner', '-nostdin', '-i', str(source), '-map', '0:a:0']
    meter = subprocess.run(command + ['-af', 'loudnorm=I=-16:TP=-2:LRA=15:print_format=json', '-f', 'null', '-'],
                           stderr=subprocess.PIPE, text=True, check=True).stderr
    stats = json.loads(meter[meter.rindex('{'):meter.rindex('}') + 1])
    gain = -15.5 - float(stats['input_i'])
    subprocess.run(command + [
        '-loglevel', 'error', '-y', '-map_metadata', '-1', '-af', f'volume={gain}dB,alimiter=limit=0.76:level=0:latency=1',
        '-ar', '44100', '-b:a', '128k', '-metadata', f"title={song['title']}",
        '-metadata', f"artist={song['artist']}", '-metadata', f"comment={CC0} · {song['source']}", str(target),
    ], check=True)
    audio = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(target), '-ac', '1', '-f', 's16le', '-'])
    return round(len(audio) / (44100 * 2), 3)


def main():
    songs = json.loads(Path(__file__).with_suffix('.json').read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    index = {}
    with TemporaryDirectory() as temp:
        for slug, song in songs.items():
            source = Path(temp) / f'{slug}.mp3'
            subprocess.run(['curl', '-fsSL', '--retry', '2', song['audio'], '-o', str(source)], check=True)
            if sha256(source.read_bytes()).hexdigest() != song['sha256']:
                raise ValueError(f"Check recording and CC0 dedication at {song['source']}")
            seconds = encode(source, OUT / source.name, song)
            index[slug] = {'file': f'music/{source.name}', 'title': song['title'], 'artist': song['artist'], 'seconds': seconds}
    (OUT / 'index.json').write_text(json.dumps(index, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
