import hashlib
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
LIPS = ROOT / 'public/data/film-voices-norrsken.json'


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def inputs():
    tools = ROOT / 'tools'
    files = [LIPS, tools / 'norrsken.cut.json', tools / 'film/mouths.py']
    files.extend(tools / f'score2_{name}.py' for name in ('band', 'city', 'proof'))
    files.extend(p for p in tools.glob('score3*.py') if p.stem not in ('score3_check', 'score3_ear'))
    return {str(p.relative_to(ROOT)): digest(p) for p in sorted(files)}


def write_receipt(wav, sources):
    if sources != inputs():
        raise RuntimeError('Score inputs changed during mixing. Run tools/score3.py again.')
    wav.with_suffix('.wav.json').write_text(json.dumps(dict(sha256=digest(wav), inputs=sources), indent=2))


def verify(wav):
    receipt = wav.with_suffix('.wav.json')
    if not wav.is_file() or not receipt.is_file() or json.loads(receipt.read_bytes()) != dict(sha256=digest(wav), inputs=inputs()):
        raise ValueError(f'Missing or stale mix: {wav}. Run tools/score3.py before joining.')


if __name__ == '__main__':
    verify(Path(sys.argv[1]))
