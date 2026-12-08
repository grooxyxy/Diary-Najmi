#!/usr/bin/env bash
# Gabungkan parts/chunk*.mp4, pasang audio/final.mp3, hasil 1080x1920 30 fps 180 detik.
set -euo pipefail
n=$(ls parts/chunk*.mp4 | wc -l)
[ "$n" -eq "${PARTS:-20}" ] || { echo "potongan kurang: $n"; exit 1; }
for f in parts/chunk*.mp4; do echo "file '$f'"; done > list.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i list.txt -i audio/final.mp3 -map 0:v -map 1:a \
  -vf scale=1080:1920:flags=lanczos -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p \
  -af apad -c:a aac -b:a 192k -t "${SECONDS_TOTAL:-180}" -movflags +faststart warung-jam-3.mp4
