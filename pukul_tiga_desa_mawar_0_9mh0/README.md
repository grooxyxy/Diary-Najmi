# Pukul Tiga Desa Mawar — animasi Blender, 6 detik (showcase v1)

Cerita horor baru di Desa Mawar, jam 03.00. Beda dari Warung Jam 3 Pagi:
film ini **dirender Blender (EEVEE) dari file GLB**, bukan three.js di browser.

## Yang ada di zip kiriman (12 Des 2026)

| Isi | Keterangan |
|---|---|
| `assets/*.glb` (7 file, 38 MB) | Dimas, Raka, Pak RT, Ibu, Bu Sari, Bu Sari (hantu), latar Desa Mawar |
| `refs/*.png` (11 file) | Gambar referensi karakter + latar (gapura, warung siang/malam, udara) |

## Yang TIDAK ada di zip — jadi ini baru showcase, bukan film penuh

- **Tidak ada animasi** di GLB mana pun (dicek: `bpy.data.actions` kosong di
  semua 7 file). Karakter punya rig 59 tulang, tapi tanpa clip animasi.
- **Tidak ada file .blend, naskah, durasi, atau audio.**
- Karena itu v1 ini hanya **showcase 6 detik, 144 frame, 24 fps, 720x1280**:
  - Shot A (frame 1–72): dolly-in ke Gapura Desa Mawar, malam.
  - Shot B (frame 73–144): push-in ke Warung Bu Sari — Dimas, Raka, Pak RT,
    Ibu, Bu Sari berdiri di halaman depan warung (y ≈ -78, menghadap +Y ke
    kamera), Bu Sari (hantu) melayang di belakang kelompok sambil
    naik-turun pelan. Terverifikasi visual 12 Des 2026 (frame 73 dan 144,
    720x1280).
- Lokasi diambil dari latarnya sendiri: gapura `(0, -37)`, warung
  `(-10.5, -82)` (locator `warung_bu_sari` bawaan file).

**Untuk film cerita penuh, kirim: naskah + durasi + audio.**
Shot dan durasi tinggal diubah di `build_scene.py` — workflow-nya tetap sama.

## Render di GitHub (dari HP)

1. Folder ini (`pukul_tiga_desa_mawar_0_9mh0/`) sudah di-push ke repo
   Diary-Najmi, plus workflow di `.github/workflows/render-pukul-tiga-desa-mawar.yml`.
2. Push ke folder itu **otomatis** menjalankan render 720x1280.
   Atau manual: tab Actions > Render Pukul Tiga Desa Mawar (Blender) >
   Run workflow (bisa pilih 360x640 untuk tes cepat).
3. Unduh artifact `pukul-tiga-desa-mawar-final`
   (berisi `pukul-tiga-desa-mawar.mp4`, 6 detik).

## Render lokal (tes)

```bash
blender -b --python build_scene.py -- --start 1 --end 1 --size 360x640 --out /tmp/mawar-test
```

Di VM ini (4 CPU, tanpa GPU) satu frame 720x1280 ~2,5–3,5 menit setelah
optimasi (tanpa bayangan matahari, padi disembunyikan — lihat
`build_scene.py`). Sebelum optimasi: ~5–7 menit/frame di 360x640. Di
runner GitHub (2–4 CPU), 36 frame/chunk diperkirakan 1,5–2,5 jam — masih
di bawah timeout 360 menit per job. Jangan naikkan ke 1080x1920 sebelum
720x1280 hijau.

## File

- `build_scene.py` — import GLB, staging karakter + kamera + lampu malam,
  render rentang frame (`--start/--end/--size/--out`). Satu-satunya file
  yang perlu diubah untuk shot cerita.
- `gabung.sh` — sambung 4 chunk mp4 jadi satu video (job `gabung`).
- `check.py` — validasi cepat: semua GLB ada dan bisa dibaca, laporkan
  ada/tidaknya animasi di tiap file (`python3 check.py`).
- `assets/` — GLB asli dari zip kiriman, tidak diubah.
- `refs/` — PNG referensi dari zip kiriman, tidak dipakai render.
