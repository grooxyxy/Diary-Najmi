#!/usr/bin/env bash
# Gabungkan segmen out/<id>.mp4 (urutan tayang anim-scene04.js ORDER)
# -> out/scene04-ep02.mp4 (H.264 + faststart) dan out/scene04-ep02-play.mp4
# (H.264 Constrained Baseline + faststart, bisa diputar dari lampiran).
# TANPA audio (Scene 04 tidak ada dialog di naskah).
set -euo pipefail
cd "$(dirname "$0")/.."
ORDER=$(node -e "import('./najmi-3d-vector/anim-scene04.js').then(m=>console.log(m.ORDER.join(' ')))")
: > out/list.txt
for id in $ORDER; do [ -f "out/$id.mp4" ] || { echo "segmen hilang: $id" >&2; exit 1; }; echo "file '$id.mp4'" >> out/list.txt; done
ffmpeg -y -loglevel error -f concat -safe 0 -i out/list.txt -c copy out/video-only.mp4
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/video-only.mp4)
FADE="fade=t=in:d=0.5,fade=t=out:st=$(awk "BEGIN{print $DUR-1.2}"):d=1.2"   # "cut to black" di akhir
ffmpeg -y -loglevel error -i out/video-only.mp4 -vf "$FADE" -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags +faststart out/scene04-ep02.mp4
ffmpeg -y -loglevel error -i out/video-only.mp4 -vf "$FADE" -c:v libx264 -profile:v baseline -level 4.0 -preset medium -crf 20 -pix_fmt yuv420p -movflags +faststart out/scene04-ep02-play.mp4
ls -la out/*.mp4
ffprobe -v error -show_entries format=duration,size -of default=noprint_wrappers=1 out/scene04-ep02.mp4
ffprobe -v error -show_entries format=duration,size -of default=noprint_wrappers=1 out/scene04-ep02-play.mp4
