#!/bin/bash
# Sambung 4 chunk mp4 (chunk0..3) jadi satu video 6 detik.
# Dipakai job 'gabung' di GitHub Actions. Jalankan dari folder proyek.
set -e
cd "$(dirname "$0")"
printf "file 'parts/chunk0.mp4'\nfile 'parts/chunk1.mp4'\nfile 'parts/chunk2.mp4'\nfile 'parts/chunk3.mp4'\n" > parts/list.txt
ffmpeg -y -f concat -safe 0 -i parts/list.txt -c copy pukul-tiga-desa-mawar.mp4
ffprobe -v error -show_entries format=duration,size -show_entries stream=width,height,r_frame_rate,codec_name -of default=noprint_wrappers=1 pukul-tiga-desa-mawar.mp4
