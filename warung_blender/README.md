# Warung Buka Jam 3 Pagi - proyek animasi Blender

Isi: `build_scene.py` (bangun adegan + animasi + 39 kamera), `render_frames.py` (render rentang frame, Cycles),
`assemble.py` (rakit frame + audio + caption + watermark + jumpscare + vignette -> MP4), `data/timings.json` (caption & lipsync),
`tools/` (pembuat timing/tekstur/envelope), `.github/workflows/render.yml` (render paralel 60 potongan x 90 frame).

## Cara render
**GitHub Actions (disarankan):** push folder ini ke repo publik, buka tab Actions -> *render-warung* -> Run workflow.
`draft=true` untuk uji cepat 540x960; `false` untuk 1080x1920. Hasil: artifact `video`.

**Lokal:** `pip install bpy==5.0.1 pillow numpy` (Python 3.11), lalu
`python build_scene.py` -> `python render_frames.py --start 0 --end 5399 --out frames` -> `python assemble.py --frames frames`.
Uji cepat satu momen: `python build_scene.py --draft --still 31,139.3 --res 360 --spp 14` (hasil di `preview/`).

## Catatan
- Sandbox tempat proyek dibuat hanya 1 CPU tanpa GPU: frame 360x640 butuh 25-50 dtk, jadi video penuh TIDAK dirender di sana.
- Timing - Timing dialog diambil dari transkrip v7 (mp3 yang dikirim v8); narator diperkirakan dari slot naskah. Koreksi di `data/timings.json`. teks caption diambil dari suara mix v8 (lihat `tools/make_timings.py`). Watermark: `assets/wm/pukul_tiga.png`; caption/kilat/stinger dibuat `tools/gen_overlay.py`.
- Pratinjau sebagian: `python assemble.py --frames frames --range 138.5 140.3 --scale 25 --out coba.mp4`.
- Foto lama & guntingan koran adalah tekstur buatan (`tools/gen_textures.py`); ganti PNG di `assets/gen/` bila punya yang asli.
- Grading warna VSE dimatikan (crash di Blender headless); tampilan malam berasal dari render Cycles (AgX Punchy).
