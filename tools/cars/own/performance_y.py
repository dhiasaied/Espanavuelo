import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

from body_make import Pile
from performance_y_shell import Shell
from performance_y_lamps import fittings, front, plate_uv, rear
from performance_y_wheels import wheels
from performance_y_studio import render, studio


def exterior(folder, fine):
    car = Pile()
    car.node('body')
    shell = Shell(car, fine)
    shell.press()
    shell.glass()
    shell.doors()
    front(shell)
    rear(shell)
    fittings(car, fine)
    wheels(car, fine)
    name = 'body.glb' if fine else 'mid.glb'
    print(name, sum(sum(parts.values()) for parts in car.count().values()), 'triangles')
    car.write(str(folder / name), uv={'plate': plate_uv})


def build(folder):
    from performance_y_cabin import cabin
    folder.mkdir(parents=True, exist_ok=True)
    exterior(folder, True)
    exterior(folder, False)
    cabin(folder)
    studio(folder)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    folder = Path(args[0]).resolve()
    build(folder)
    if len(args) > 1:
        render(folder, args[1:])
