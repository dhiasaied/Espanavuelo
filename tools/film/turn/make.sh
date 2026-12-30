#!/bin/sh
# Draws everything the last shot is laid together from: work/plates/turn. Sharp in a film of 3840 x 2160. Some two hours on an M5 Pro, most of it for the pigeon. Needs Blender 5 and uv.
set -e; cd "$(dirname "$0")/../../.."; W="$PWD/work/turn"; mkdir -p "$W" work/plates/turn; blend() { blender -b --factory-startup --python tools/film/turn/cafe.py -- "$W" "$@"; }
node tools/film/turn/city.mjs "$W/city.png"; node tools/film/turn/ride.mjs "$W/ride"; node tools/film/turn/bird.mjs "$W/bird"
uv run --with fonttools,brotli python -I -c "import sys; from fontTools.ttLib import TTFont; f = TTFont(sys.argv[1]); f.flavor = None; f.save(sys.argv[2])" public/fonts/cabin.woff2 "$W/cabin.ttf"
ffmpeg -y -loglevel error -i "$W/ride/0.webp" -vf "pad=1152:720:0:56:color=0x2b2f3a" "$W/screen.png"
blend near 3840 48 0 999; blend plate 5120 170; blend bird 5120 48 0 999
uv run --with numpy,pillow,scipy python -I tools/film/turn/pack.py "$W" work/plates/turn
