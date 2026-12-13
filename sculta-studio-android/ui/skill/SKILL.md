---
name: sculta-indonesia-modeling
description: Build Indonesian architectural dioramas as watertight Sculta models (meter, Z-up source, Y-up GLB) — kos/kos-kosan, warung Madura, warung Padang (bagonjong), rumah tinggal, dapur interior, minimarket/Indomaret, rumah warga, dan kampung/gang. Use whenever the user asks to make or extend a Sculta/Forma model, .sculta/.glb building or interior in this project, or says "pakai Sculta buat ...". Covers the JS generator pattern, facade/roof modules, instancing, merging buildings, strict watertight validation, multi-view render QA, and optional FBX conversion. Architecture/interiors only — characters are out of scope.
---

# Sculta — Modeling Bangunan Indonesia

Skill ini merangkum cara model Sculta di proyek ini **selalu** dibuat: Kos Melati,
Warung Madura, Warung Padang, Rumah Makan Padang Sari Minang,
gabungan Kos+Warung+Indomaret+Rumah Warga, Kampung Melati,
Rumah Indonesia 2 lantai, dan Dapur Indonesia.
Baca referensi hanya yang relevan dengan tugas; template di `assets/` tinggal disalin.
Khusus arsitektur & interior — subjek karakter di luar cakupan skill ini.

## Non-negotiable

1. **Meter, Z-up di `.sculta`, Y-up di GLB.** Tulis `units("m")` di baris pertama.
   Fasad depan menghadap **−Y**, belakang +Y, atap +Z. GLB hasil ekspor otomatis Y-up.
2. **Jangan tulis `.sculta` raksasa manual.** Selalu buat generator JS
   `buat-<nama>.mjs` (pola di `assets/templates/generator-template.mjs`) yang
   menghasilkan string Sculta-Pipe, men-eval strict, memvalidasi, mengekspor.
   `.sculta` adalah artefak hasil generate — jangan edit tangan hasilnya.
3. **Instancing untuk semua yang berulang** (genteng, jeruji, ubin, barang rak,
   daun): `_nama = ... | mat(...) | group(...)` lalu
   `inst(_nama, at=[...], rot=[...]?, group="...", name="...")`.
   Jangan membuat ratusan `box` terpisah untuk pengulangan.
4. **Nama bagian unik & valid identifier** `[A-Za-z_][A-Za-z0-9_]*`. Angka negatif,
   titik, dan spasi **tidak boleh** masuk nama (petakan `-1/1` → `k/n`, desimal → `_`).
   Asersi duplikat di helper `part()` wajib dipertahankan.
5. **Grup semantik** selalu: `Root/Sub/Detail`, mis. `Kos_Melati/Bangunan/Lantai_1/Kamar_101`.
   Material lewat satu `palette` + helper `finish()` (metal/glass/emissive diatur di sana).
6. **Strict + QA visual, tidak pernah klaim selesai tanpa keduanya.**
   `session.eval(source,{strict:true})`, asersi semua part watertight
   (`NM=0`, `boundary=0`, `volume>0`, `nan=0`), cek header GLB, lalu baca render
   iso/depan/quad (dan interior/atas/seberang bila relevan) dengan mata sendiri.
7. **Tanpa unduhan.** Di mesin ini Sculta sudah terpasang lokal
   (`sculta/node_modules/sculta-3d`, wrapper `sculta/sculta.sh` untuk Android).
   Jangan `npm install`/clone/download apa pun tanpa izin eksplisit user.
8. **Ukuran masuk akal & terbaca thumbnail.** Bangunan tunggal target GLB < 2 MB
   (batas keras di generator: 6 MB); siluet harus terbaca di 200 px.

## Loop kerja (urutan selalu sama)

1. **Inspeksi folder dulu.** Baca generator/doc model sejenis yang sudah ada
   (katalog di `references/07-project-catalog.md`). Ikuti konvensi proyek:
   `buat-<nama>.mjs`, `<nama>.sculta/.glb/.png/.svg`, `<NAMA-UPPER>.md`, grup ber-root nama model.
2. **Kunci denah di atas kertas (angka) sebelum menulis kode:** tapak, sumbu,
   lantai jadi `F1/F2`, lebar bentang, posisi bukaan, jalur sirkulasi.
   Urutan desain: massa → fasad (bukaan) → modul (jendela/pintu/balkon) → detail.
   Lihat `references/05-coordinate-and-layout.md`.
3. **Pilih varian generator** (detail di `references/03-generator-pattern.md`):
   - **A. Standalone** — satu bangunan/interior: salin `generator-template.mjs`.
   - **B. Builder module** — bangunan yang akan digabung lokasi lain:
     `builder(root)` mengembalikan `{source, placements}` (pola `bangunan-seberang.mjs`,
     template di `assets/templates/builder-template.mjs`).
   - **C. Prefab massal** — puluhan rumah sama jenis: `prefab()` + `use()` +
     batch `inst` berotasi + `gabung-material.mjs` (pola Kampung Melati).
   - **D. Gabungan lokasi** — tempel `.sculta` yang sudah ada: fungsi `place()`
     (prefiks nama/material/grup, offset, yaw 0/180) — pola `gabung-kos-warung.mjs`.
4. **Tulis generatornya**, bukan hasilnya. Pakai helper `box/cylinder/tube/repeat/part/text`
   dan assembler fasad di template. Semua angka dari variabel denah (mis. `F1`, `H1`, `HX`).
5. **Jalankan** dari root proyek: `node sculta/buat-<nama>.mjs`.
   Perbaiki error dari pesan Sculta (nomor baris menunjuk baris `.sculta` hasil generate —
   petakan balik ke generator). Katalog error nyata ada di
   `references/06-qa-and-troubleshooting.md`.
6. **QA visual:** baca PNG iso + depan + quad. Periksa: melayang, menembus, keluar
   tapak, bukaan tertutup panel, fasad membelakangi jalan, prop tumpang-tindih.
   Iterasi *di generator*, jalankan ulang, baca ulang. Jangan berhenti di render pertama
   bila ada cacat terlihat.
7. **Ekspor lengkap** mengikuti pola generator: `.sculta`, `.glb`, PNG iso/depan/quad
   (tambah `_atas/_samping/_interior/_seberang` bila berguna), `.svg`, dan bila pola
   proyek memintanya `_<nama>_pemeriksaan.json`. FBX opsional:
   `node sculta/konversi-kos-fbx.mjs <model>.glb` (statis saja, satuan cm, material Phong).
8. **Tulis `<NAMA>.md`** seperti doc model lain: fitur, daftar file, perintah buat ulang,
   batasan jujur (interior/struktur tidak dimodelkan, impor RuStudio belum diuji, dst).
   Laporkan ke user dengan gambar hasil render + angka verifikasi (bagian/penempatan/
   segitiga/MB). User mengimpor GLB **manual satu-satu** ke RuStudio — jangan asumsikan
   impor otomatis berhasil.

## Resep per jenis bangunan

Rincian anatomi, dimensi acuan, dan detail wajib tiap tipe ada di
`references/04-indonesian-building-recipes.md` (kos, rumah 1–2 lantai, warung
Madura, warung Padang bagonjong, minimarket/Indomaret, dapur dollhouse, kampung).
Ringkasan keputusan:

| Kebutuhan | Pakai |
|---|---|
| Atap pelana genteng | Slab miring `rot(±pitch,0,0)` + genteng `extrude2d` profil lengkung di-instancing 3 batch warna + `gunungan` (gabel) extrude segitiga |
| Atap bagonjong (Padang) | `loft()` bertingkat dengan fungsi tinggi `Zr(t),Ze(t)`, rusuk `tube` mengikuti kurva, puncak gonjong `cone` |
| Fasad berlubang | Satu `box` dinding + `cut(box(...),at=...)` per bukaan, lalu kusen+kaca+pintu diisi sebagai modul terpisah |
| Kaca minimarket | Material khusus `alpha=.18,double_sided=true`, roughness rendah; render preview Sculta hanya aproksimasi |
| Interior terlihat | Rolling door/etalase terbuka, atau render cutaway sesi kedua dengan baris grup tertentu difilter (pola Warung Padang) |
| Banyak rumah identik | Prefab dinding per plan-kind + `use()` per rumah + batch instansi; tabrakan antar-rumah dicek SAT di JS |
| Gabung bangunan lama | `place()`: prefiks semua simbol, `mat("prefix_...")`, grup `Root/Bangunan`, inst `at` ditransformasi, yaw 180 = negasi x/y + `rot` 180 |
| Prop organik (tanaman/kendaraan) | `sphere` diskala untuk tajuk, `sweep`+`repeat` rotasi untuk palem, fungsi lokal `scooter()` dengan transformasi ditempel per bagian |

## Perintah penting (mesin Android/Termux ini)

```sh
node sculta/buat-<nama>.mjs                      # generate + validasi + render + ekspor
sh sculta/sculta.sh eval --strict --scene --out model.glb --render preview.png --view iso --size 1400 model.sculta
node sculta/skill/sculta-indonesia-modeling/scripts/check-glb.mjs sculta/model.glb   # audit GLB tanpa engine
node sculta/konversi-kos-fbx.mjs sculta/model.glb                                    # GLB -> FBX (opsional)
```

Shebang `#!/usr/bin/env node` bawaan paket tidak jalan di Android — selalu lewat
`node .../sculta.mjs` atau wrapper `sculta.sh`. Tanpa `--scene`, ekspor CLI hanya
memuat bagian terakhir; generator JS memakai `exportSceneBytes('glb')` yang mencakup semua.

## Referensi

- `references/01-workflow.md` — alur lengkap dari inspeksi sampai laporan ke user.
- `references/02-sculta-language.md` — cheat sheet bahasa Sculta-Pipe yang dipakai di proyek ini.
- `references/03-generator-pattern.md` — arsitektur generator JS (4 varian + ekor validasi/ekspor).
- `references/04-indonesian-building-recipes.md` — anatomi & dimensi tiap tipe bangunan.
- `references/05-coordinate-and-layout.md` — konvensi koordinat, datum lantai, rumus fasad/atap/tangga/loft/gabung.
- `references/06-qa-and-troubleshooting.md` — gerbang QA + katalog error & cacat visual nyata beserta fixnya.
- `references/07-project-catalog.md` — inventaris model proyek ini (generator, metrik, file).
- `assets/templates/generator-template.mjs` — kerangka generator standalone yang bisa dijalankan.
- `assets/templates/builder-template.mjs` — kerangka modul builder yang bisa digabung.
- `scripts/check-glb.mjs` — pemeriksa GLB mandiri (header, node, segitiga, material).

Bahasa resmi engine ada di `sculta/node_modules/sculta-3d/SKILL.md` dan `AGENTS.md`
di paket yang sama — skill ini **tidak menggantikannya**, melainkan menambahkan
konvensi proyek (penamaan, denah Indonesia, QA, ekspor) di atasnya.
