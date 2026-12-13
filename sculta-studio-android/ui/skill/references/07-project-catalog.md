# 07 — Katalog model proyek ini (acuan meniru pola)

Semua di `sculta/` kecuali disebut lain. Metrik = angka log/doc model
masing-masing (run terakhir yang tercatat); bila menulis model baru,
jangan menyalin angka lama sebagai klaim — ambil dari log run baru.
Subjek karakter sengaja tidak ada di katalog ini (di luar cakupan skill).

## Model bangunan/interior

| Model | Generator | Output utama | Ciri pola yang bisa ditiru |
|---|---|---|---|
| **Kos Melati** (kos 2 lantai, 8 kamar) | `buat-kos.mjs` | `kos_melati.{sculta,glb,fbx,png,svg}` + `KOS-MELATI.md` | Modul kamar berulang (pintu+nomor+jendela+ventilasi per kamar), koridor, tangga balik extrude+bordes, toren menara servis, AC per kamar, skuter fungsi lokal, genteng 3 batch. FBX terverifikasi baca ulang: 1.916 node, 91 geometri bersama, 26 material. |
| **Warung Madura** (kelontong 24 jam) | `buat-warung-madura.mjs` | `warung_madura.*` + `WARUNG-MADURA.md` + `_pemeriksaan.json` | Interior isi-penuh: rak per-jenis barang, gondola, rencengan sachet 36, LPG 3×, rak galon; asersi lebar lorong kasir↔kulkas ±1,95 m. Log: 250 bagian, 1.383 penempatan, 109.228 segitiga, 118 geometri, 35 material, GLB 1,33 MiB. |
| **Warung Padang** (RM Padang bagonjong) | `buat-warung-padang.mjs` | `warung_padang.*` + `WARUNG-PADANG.md` + `_pemeriksaan.json` | Atap loft bagonjong + gonjong serambi, singok extrude kurva, etalase 15 lauk, asersi bbox arah gonjong & tidak-melayang (toleransi 1e-4), render cutaway interior, laporan JSON kaya metrik. Log: 301 bagian, 564 penempatan, 92.106 segitiga, 137 geometri, 39 material, GLB ±1,66 MiB, pintu 1,54 m, lorong 2,55 m. |
| **Rumah Makan Padang Sari Minang** (dari nol dengan skill ini) | `buat-rumah-makan-padang.mjs` | `rumah_makan_padang.*` + `RUMAH-MAKAN-PADANG.md` + `_pemeriksaan.json` | Denah baru: bagonjong parametrik sendiri (halfD menyempit hanya di ujung), papan nama berdiri di balok teras, ring balok keliling (bukan pelat solid) agar cutaway bekerja, etalase 12 lauk, dapur berpartisi+hatch dengan hood, musala belakang-kanan, parkir motor+gerbang sejajar pintu, cutaway membuka atap+papan+dinding timur+partisi. Log: 512 bagian, 716 penempatan, 42.624 segitiga, 160 geometri, 57 material, GLB 0,79 MB. |
| **Gabungan Gang Melati** (Kos+Warung+Indomaret+Rumah Warga) | `gabung-kos-warung.mjs` + `bangunan-seberang.mjs` | `kos_melati_warung_madura.*` + doc + `_pemeriksaan.json` | `place()` tempel sumber tanpa mengubah asalnya, tapak/gang bersama 3,6 m, bangunan seberang yaw 180, asersi penempatan total & material tidak berubah & fasad menghadap gang. Log: 886 bagian, 4.301 penempatan, 206.220 segitiga, 285 geometri, 101 material, GLB 2,84 MiB, FBX 4,39 MiB. |
| **Kampung Melati** (kawasan padat) | `kampung/buat-kampung.mjs` (+ `gabung-material.mjs`) | `kampung/kampung_melati.*` + `kampung/KAMPUNG-MELATI.md` | Gang polyline, rumah prosedural seeded + cek tabrakan SAT, prefab per plan-kind + `use()` berotasi gang, musala/pos ronda/plaza sebagai void komunal, penggabungan material untuk ukuran file. |
| **Rumah Indonesia** (rumah tinggal 2 lantai) | `buat-rumah.mjs` | `rumah_indonesia.*` + `RUMAH-INDONESIA.md` | Teras→balkon pelat diperpanjang, teralis & roster fasad, pilaster bata, tangga dalam lurus + pelat dilubangi, carport+kanopi+mobil, pagar gerbang geser/pejalan miring, toren belakang. Log: 393 bagian, 1.473 penempatan, 58.524 segitiga, GLB 0,50 MB. |
| **Dapur Indonesia** (interior dollhouse terpisah) | `buat-dapur.mjs` | `dapur_indonesia.*` + `DAPUR-INDONESIA.md` | Dua dinding saja; kabinet L, niche LPG, backsplash instancing, cobek/rice cooker/microwave/kulkas, meja makan kursi plastik warna-warni, lampu dari balok. Log: 309 bagian, 567 penempatan, 17.096 segitiga, GLB 0,35 MB. |
| **Kos Anggrek** (varian) | — (tidak ada generator/doc di folder) | `kos_anggrek.{sculta(±22 KB),glb,png}` | Output varian tanpa generator tercatat; perlakukan sebagai artefak hasil, jangan dijadikan pola generator. |

## Modul & utilitas bersama

| File | Peran |
|---|---|
| `bangunan-seberang.mjs` | Builder module: `buatIndomaret()` (fasad kaca alpha, pita logo geometris, tiang logo, rak barang instancing per warna, kasir, keranjang `shell`, dak+AC rooftop, parkir motor) dan `buatRumahWarga()` (rumah 1 lantai hijau muda, genteng, teras, gerbang miring). Pola `builder(root)` varian B. |
| `gabung-material.mjs` | `gabungMaterial(glb)` — gabung mesh per grup-semantik+material, panggang transformasi; dipakai Kampung. |
| `gabung-kos-warung.mjs` | Penggabung lokasi dengan `place()` (varian D) + asersi gabungan ketat. |
| `konversi-kos-fbx.mjs` | GLB → FBX 7.4 binary statis (cm, Phong, 1 material/geometri). Pakai: `node sculta/konversi-kos-fbx.mjs sculta/<model>.glb`. |
| `sculta.sh` | Wrapper Android (node langsung, tanpa `#!/usr/bin/env`). |
| `INSTALASI.md` | Catatan pemasangan Sculta 0.4.6 lokal + batas engine (headless, bukan pengganti Blender). |
| `flange.sculta` | Smoke test awal engine (pelat berlubang) — pola eval CLI dasar. |

## Konvensi yang konsisten di semua model di atas

- Nama file: generator `buat-<snake>.mjs`; output `<snake>.sculta/.glb`
  (+ `.fbx` bila dikonversi), render `<snake>.png`, `<snake>_depan.png`,
  `<snake>_empat_tampak.png` (tambah `_atas/_samping/_seberang/_interior`
  sesuai kebutuhan); doc `<UPPER-KEBAB>.md`; laporan `_<snake>_pemeriksaan.json`.
- Doc model selalu berisi: fitur utama, daftar file, perintah buat ulang,
  hasil pemeriksaan, batasan jujur (termasuk "impor RuStudio belum diuji").
- Metrik kunci diulang di doc **dan** log generator; angka doc tanpa log
  run terakhir dianggap basi — periksa tanggal/log sebelum mengutip.
