# Warung Buka Jam 3 Pagi — animasi 180 detik, 1080x1920

## Render di GitHub
Lokasi di repo Diary-Najmi: folder `warung-jam-3-render/` ini, workflow
`.github/workflows/render-warung-jam-3.yml` di root repo.
1. Push ke folder ini auto-render 1080x1920.
   Atau manual: Tab Actions > Render Warung Jam 3 > Run workflow.
2. Untuk tes cepat pilih 360x640. Untuk final pilih 1080x1920.
3. Unduh artifact `warung-jam-3-final`.

Catatan render: workflow memanggil capture.py dengan `?res=1` — tanpa itu
di 1080x1920 halaman tidak pernah ready dalam 300 detik (kanvas ground
terlalu besar pada PRINT 2.5x). Jangan hapus `?res=1` itu.

Repo publik: menit Actions gratis. Repo privat: render penuh bisa memakan banyak kuota menit
(perkiraan kasar belasan jam-job untuk 1080x1920).

Satu potongan gagal? Pakai "Re-run failed jobs".

## Yang bisa diedit
- `film/timeline.js` : waktu shot, kamera, caption
- `film/scene.js`    : set, karakter, gerak
- `audio/final.mp3`  : audio final (mix v8), tidak diubah
- `naskah/`          : naskah, arahan, transkrip v7
- `skills/`          : horrorcraft + ponytail

Setelah edit: `node check.mjs`.

## Catatan
- Waktu caption mengikuti transkripsi otomatis audio v8, bukan transkrip v7.
  Teks narator disusun dari hasil itu + naskah: cek dengan telinga.
- Perubahan pada kit: flag `--enable-unsafe-swiftshader` di `scripts/capture.py` (render tanpa GPU),
  dan near plane kamera di `film/scene.js` agar close-up tidak terpotong.
- three.js disertakan di `vendor/` (lisensi MIT).
