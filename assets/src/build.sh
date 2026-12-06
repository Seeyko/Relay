#!/bin/sh
# Regenerate every Relay visual. ~20 min on 4 CPU cores, no GPU needed.
#   pip install bpy numpy pillow scikit-image
#   sh assets/src/build.sh [RAW_DIR]
set -e
SRC="$(cd "$(dirname "$0")" && pwd)"
OUT="$(dirname "$SRC")"
RAW="${1:-/tmp/relay-art/raw}"
mkdir -p "$RAW"
python3 "$SRC/render.py" mark   "$RAW/mark.png"       --res 1024     --samples 256
python3 "$SRC/render.py" hero   "$RAW/hero_dark.png"  --theme dark   --res 1600x800 --samples 160
python3 "$SRC/render.py" hero   "$RAW/hero_light.png" --theme light  --res 1600x800 --samples 160
python3 "$SRC/render.py" fanout "$RAW/fan_dark.png"   --theme dark   --res 1600x720 --samples 128
python3 "$SRC/render.py" fanout "$RAW/fan_light.png"  --theme light  --res 1600x720 --samples 128
python3 "$SRC/render.py" anim   "$RAW/anim"           --res 400      --samples 56 --frames 40
python3 "$SRC/compose.py" "$RAW" "$OUT"
