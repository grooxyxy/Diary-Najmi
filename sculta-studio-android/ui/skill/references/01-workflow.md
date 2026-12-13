# 01 — Workflow end-to-end

## 0. Pahami tugasnya dulu

Tentukan sebelum menyentuh kode:

- **Objek & sudut pandang**: eksterior penuh, interior dollhouse (dinding
  belakang+samping saja), gabungan lokasi, atau kawasan massal?
- **Model baru atau turunan?** Turunan (mis. gabungan gang) wajib memakai pola
  `place()`/`builder()` agar model sumber tidak diubah.
- **Terpisah atau digabung?** User pernah meminta dapur *terpisah* dari rumah.
  Bila ragu, buat file/scene sendiri (`pisah`), jangan diam-diam menggabung.
- **Aturan lokal**: tanpa unduhan/instalasi/clone tanpa izin eksplisit; tidak ada
  aset eksternal — semua geometri & warna ditulis di generator.

## 1. Inspeksi

1. Listing folder `sculta/` (dan subfoldernya, mis. `kampung/`).
2. Baca `<NAMA>.md` model sejenis + kepala generatornya (`buat-*.mjs`).
3. Catat: konvensi nama file, root grup, palette, helper yang sudah ada,
   metrik terakhir (bagian/segitiga/MB), dan cara ekspornya.
4. Cek `sculta/node_modules/sculta-3d/SKILL.md` bila ragu soal operator —
   jangan menebak sintaks.

## 2. Kunci denah (angka, bukan gambar)

Tulis di komentar generator / catatan kerja:

- Tapak: ukuran alas, posisi jalan/gang/trotoar, garis pagar.
- Massa: jejak (lebar × dalam), jumlah lantai, datum lantai jadi per lantai
  (`F1`, `F2`), tinggi dinding, tinggi pelat, posisi ridge atap.
- Fasad: daftar bukaan per dinding (jenis, lebar, ambang bawah `z0`, tinggi).
- Sirkulasi: lebar lorong minimum yang akan diasertakan (pintu ≥ 1,4 m untuk
  warung, gang kampung 1,75–2,45 m selebar motor).
- Daftar "bagian wajib" yang nanti diasertakan keberadaannya
  (mis. `pintu_utama`, `tabung_lpg`, `nama_indomaret`).

## 3. Pilih varian generator

Lihat `03-generator-pattern.md`. Ringkas: standalone (1 model) ·
builder module (bisa digabung `place()`) · prefab massal (kampung) ·
gabungan (tempel sumber lama). Model campuran yang benar:

- Bangunan baru dalam lokasi gabungan → tulis sebagai **builder module** dulu
  (pola Indomaret/Rumah Warga), baru gabung dengan `place()`.

## 4. Tulis generator

Struktur selalu sama (template menyediakan):

1. Import `assert`, `writeFile`, `loadSculta` lokal, `units("m")`.
2. `palette` + `ROOT` + helper `finish/part/box/cylinder/tube/repeat/text`
   (+ `uniq()` untuk nama massal, `plant()` bila perlu).
3. Urutan bangun: tapak → struktur → dinding & bukaan → modul fasad →
   atap → utilitas → perabot/prop → tanaman → detail kecil terakhir.
4. Asersi arsitektur lokal (jumlah pintu/jendela, dimensi tangga, lebar lorong,
   tidak ada bagian masuk jalan) **sebelum** eval engine.
5. Ekor wajib: tulis `.sculta` → `eval(strict)` → asersi watertight semua part →
   asersi bagian wajib → ekspor GLB + cek header/penempatan/ukuran →
   render PNG → SVG → (opsional) JSON pemeriksaan → `session.free()` di `finally`.

## 5. Jalankan & perbaiki

```sh
node sculta/buat-<nama>.mjs
```

- Error `assert(result.ok, result.text)` dari engine: nomor baris = baris di
  `.sculta` hasil generate. Cari baris itu di file `.sculta`, petakan ke
  pemanggilan helper di generator, perbaiki di generator, jalankan ulang.
- Error JS (`TypeError`, asersi generator): perbaiki generator; jangan
  menambal `.sculta`.
- Jangan pernah melonggarkan asersi watertight agar "bisa jalan" — perbaiki
  geometrinya (lihat `06-qa-and-troubleshooting.md`).

## 6. QA visual (wajib baca render)

Buka PNG dengan tool baca gambar. Minimal iso + depan + quad. Periksa per
tampak (daftar lengkap di `06`): melayang/tenggelam, menembus antar-bagian,
keluar tapak, kaca/pintu tertukar sisi, teks terbalik, prop bertabrakan,
bukaan yang seharusnya terlihat tertutup slab, kabel/pipa menembus bak sink, dsb.

Untuk model dengan sisi berlawanan penting (gabungan gang dua sisi), render
tambahan `_seberang` (iso dari arah berlawanan) dan `_atas` untuk memeriksa
lebar gang & batas tapak. Untuk interior warung, render cutaway sesi kedua.

Cacat visual **tidak** ditoleransi diam-diam: perbaiki, generate ulang,
baca ulang. Render lama yang sudah diganti jangan dilaporkan sebagai hasil.

## 7. Ekspor pendamping

- **FBX** (bila diminta user / mengikuti pola model lama):
  `node sculta/konversi-kos-fbx.mjs sculta/<model>.glb`
  Konverter hanya menerima GLB statis tanpa tekstur/animasi/skinning,
  menulis FBX 7.4 binary satu material per geometri, koordinat cm,
  material Phong — tampil kilap bisa beda dari PBR GLB; nyatakan itu di doc.
- **JSON pemeriksaan** `_<nama>_pemeriksaan.json` untuk model besar/gabungan:
  parts, placements, triangles, meshes, materials, glbBytes, watertight, NM=0,
  B=0, plus metrik arsitektur khas (lebar pintu, lorong, deviasi warna).
- **SVG** selalu ditulis generator (`exportSceneSvg()`), tetapi perhatikan:
  file SVG model besar bisa beberapa MB (dapur 2,1 MB, rumah ±6 MB) — normal
  untuk pola proyek ini, bukan tanda error.

## 8. Dokumentasi model

Tulis `<NAMA-UPPER>.md` di samping modelnya, mengikuti format doc Kos/Warung:
fitur utama (bullet), daftar file, perintah buat ulang persis, hasil
pemeriksaan (angka dari log generator terakhir), batasan jujur.
Jangan mengklaim "impor RuStudio teruji" bila belum — doc lama menulis
"belum diuji" dan itu pola yang benar.

## 9. Lapor ke user

Sertakan: gambar render hasil akhir (iso + depan), ringkasan isi model,
angka verifikasi (bagian tertutup/penempatan/segitiga/MB), tautan file
GLB + sumber + generator + doc, perintah buat ulang. Sebutkan batasan
(interior/struktur/hidden utility belum dimodelkan bila memang begitu),
dan bahwa GLB siap diimpor manual ke RuStudio.
