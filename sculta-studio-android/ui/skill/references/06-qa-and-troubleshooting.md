# 06 — Gerbang QA & troubleshooting

## Gerbang terima (semua harus benar sebelum dilaporkan selesai)

1. Generator jalan sampai log `OK strict: ...` dicetak (bukan berhenti di render).
2. Semua part: `watertight`, `non_manifold_edges=0`, `boundary_edges=0`,
   `volume>0`, `nan_verts=0`. (`consistent_winding` juga bila generator baru.)
3. Header GLB valid (`glTF`, versi 2, panjang cocok), `placements > parts`,
   material khusus sesuai harapan (mis. ada `BLEND` untuk kaca Indomaret),
   ukuran GLB di bawah batas generator.
4. Asersi arsitektur lokal lolos (bagian wajib ada, lebar bukaan/lorong,
   relasi bbox).
5. **Render dibaca mata**: iso, depan, quad (+ atas/samping/interior/seberang
   sesuai jenis model). Tidak ada melayang, menembus, keluar tapak,
   fasad terbalik, teks terbalik/tidak terbaca, prop bertabrakan.
6. Angka yang dilaporkan ke user/doc = angka log run **terakhir**.

Skrip bantu tanpa engine: `scripts/check-glb.mjs <model.glb>` mencetak
ukuran, node mesh, segitiga, material (dengan penanda `BLEND`) — berguna
untuk audit cepat file hasil, bukan pengganti validasi generator.

## Katalog error generator (nyata, pernah terjadi di proyek ini)

| Gejala | Penyebab | Fix |
|---|---|---|
| `unknown identifier 'braket_..._-'` | nama bagian mengandung `-1` dari interpolasi angka negatif (`${side}` dengan side −1) | petakan tanda ke huruf: `side<0?'k':'n'`; audit semua template literal nama |
| `TypeError: value.toFixed is not a function` di `vec()` | elemen array bukan angka: destruktur `.entries()` yang salah (`[i,pt] of [[0,z],...].entries()` membuat `pt` = array), atau `undefined` dari destruktur angka | bentangkan pasangan langsung `for([i,z] of [[0,1.62],[1,1.05]])`; untuk array angka `.entries()` memang `[indeks, nilai]` — hati-hati hanya bila elemennya sendiri array |
| `Nama bagian berulang: ...` | dua `part/box` nama sama, atau `repeat` memakai nama yang sudah ada | `uniq('prefix')` untuk massal; nama tetap hanya untuk bagian yang diasertakan |
| Asersi repeat `positions.length>0` | repeat placeholder/posisi kosong tertinggal | hapus bloknya; teralis dsb. dibuat helper eksplisit per jendela |
| Error engine `line N: unknown/watertight` | nomor baris menunjuk file `.sculta` hasil generate, bukan generator | buka `.sculta` baris N, cari ekspresinya, petakan ke panggilan helper, perbaiki di generator |
| Mesh tidak tertutup pada satu nama | cutter grazing (tidak menembus penuh), atau dua solid menempel pas di bidang | cutter lebih tebal dari benda; overlap join ±0,02; panel dekoratif beri ketebalan & offset keluar 0,01–0,04 dari muka induknya |
| `placements == parts` | instancing tidak terekspor | pastikan ekspor scene (SDK `exportScene*`/CLI `--scene`) dan `repeat` benar-benar menulis `inst(...)` |
| GLB terlalu besar | terlalu banyak geometri unik (bukan instancing), atau `segs` bola/silinder berlebihan | ubah ke `repeat`, batch 3 warna bergantian untuk genteng, turunkan `segs` benda kecil (10–16), gabung material untuk kampung |

## Katalog cacat visual (terlihat di render, lolos strict) & fixnya

Strict hanya membuktikan mesh tertutup — **bukan** benar secara visual.
Cacat berikut semuanya pernah lolos strict lalu tertangkap di render:

1. **Selang menembus bak sink.** Rute `tube` LPG menyilang lubang meja
   sehingga terlihat melintasi wastafel. Fix: rute di belakang/atas
   backsplash atau di dalam kabinet (y di belakang lubang), muncul hanya
   di titik sambung. Prinsip: setiap `tube` panjang diperiksa terhadap
   **semua lubang/permukaan yang dilintasinya**, bukan hanya ujungnya.
2. **Tajuk pohon keluar kavling.** Bola tajuk di sudut barat melampaui
   pagar & alas di top view. Fix: kecilkan jari-jari & geser pusat ke
   dalam, verifikasi di `_atas`. Pohon di tepi tapak memang boleh
   menjuntai tipis (palem), tapi massa tajuk tidak boleh keluar alas.
3. **Motor menyilang sudut mobil.** Transformasi lokal motor (rotasi 90°)
   membuat panjangnya melintang ke area mobil. Fix: parkir sejajar sumbu
   bebas (di strip samping carport), cek overlap kotak 2D dengan mobil.
4. **Kabel tiang membentuk huruf V tajam.** Titik sag kabel di tengah
   lebih rendah dari kedua ujungnya yang timpang tinggi. Fix: tiang
   listrik lebih tinggi dari titik sambung rumah, sag dangkal.
5. **Gorden di luar jendela.** Offset lipit dihitung dari lebar penuh
   jendela (1,52 m) bukan setengahnya, sehingga "gorden" tertanam di
   dinding/kabinet. Fix: offset dari tepi bukaan (±(w/2−k) dari tengah);
   cek koordinat absolut hasil hitung sebelum percaya.
6. **Kursi berlabel putih.** Bilah putih di sandaran terbaca sebagai
   stiker/label, bukan lubang pegangan. Fix: hapus bilah palsu; detail
   yang tidak terbaca bentuknya jangan dibuat.
7. **Balok gantung mendominasi.** Balok tebal gelap melintang di semua
   tampak. Fix: tipiskan (0,09 m) dan pakai kayu sedang; struktur
   pendukung interior harus kalah visual dari isi ruangnya.
8. **Tangga kecil terbaca kardus.** Dua kotak sewarna di jalur dapur.
   Fix: prop yang bentuknya tidak terbaca sebagai fungsinya — hapus
   atau buat ulang dengan detail pembaca (anak tangga + pegangan).
9. **Panci menembus rak.** Panci gantung di dinding barat beririsan
   dengan ambalan rak pada z yang sama. Fix: hitung rentang-z semua
   benda di dinding yang sama (rak, panci, microwave di bawahnya) sebagai
   satu tumpukan; beri celah 0,02+ antar lapis.
10. **Kaca mobil tidak terlihat.** Pita kaca lebih sempit dari kabin
    (inset) sehingga tertutup bodi. Fix: pita kaca menonjol 0,03–0,04
    di semua sisi kabin bila dimaksudkan sebagai band kaca.
11. **Bola lampu di dalam kap.** Bola `sphere` ditempatkan di tengah kap
    `cone` solid sehingga tak terlihat. Fix: bola tepat di bawah bibir
    kap (z kap − setengah tinggi kap −ε).
12. **Loft gonjong terbalik arah** (Warung Padang, tercatat di sumbernya):
    serambi seharusnya −Y muncul di +Y. Fix: asersi bbox pada bagian
    tersebut di generator; periksa tanda rotasi loft dari render depan.

## Pemeriksaan render per tampak

- **ISO**: siluet & identitas tipe terbaca? Tidak ada massa asing
  melayang? Atap tidak terbalik miringnya?
- **Depan (`front`)**: fasad simetris sesuai denah, urutan bukaan benar,
  teks papan nama terbaca tidak terbalik, atap tidak menutupi fasad
  lantai atas berlebihan.
- **Quad (front/right/top/iso)**: sisi samping punya jendela/pintu sesuai
  denah (bukan dinding polos tak sengaja), top view: tidak ada benda
  keluar alas, gang/jalan lebarnya sesuai, atap menutup massa penuh.
- **Samping kiri/kanan** (warung): utilitas samping (galon, LPG, kisi)
  ada di sisi yang benar dan tidak bertabrakan pagar.
- **Interior/cutaway**: lorong tidak tertutup rak; perabot menyentuh
  lantai/meja (tidak melayang 0,01 pun terlihat sebagai bayangan aneh
  di preview); barang di rak terbaca jenisnya.
- **Seberang** (gabungan dua sisi gang): fasad Indomaret/rumah menghadap
  gang, trotoar menyambung ke pelataran & gerbang.

## Batas yang harus diakui di doc/laporan

- Preview alpha/transmisi Sculta adalah aproksimasi; kaca bisa tampak
  beda di RuStudio/Godot. Lampu emisif tidak menyinari nyata di preview.
- FBX: statis saja, satuan cm, material Phong — kilap bisa beda dari GLB,
  dan konverter menolak GLB bertekstur/animasi/skinning.
- Impor & performa di RuStudio **belum diuji** pada model-model ini
  (user mengimpor manual satu-satu) — tulis apa adanya.
- SVG proyeksi bisa berukuran MB-an pada model besar; itu metrik
  blueprint ortografis proyek ini, bukan kerusakan.
- Model eksterior: interior, struktur tulangan, dan instalasi tersembunyi
  tidak dimodelkan kecuali dinyatakan (tangga dalam/partisi di Rumah
  Indonesia ada sebagai geometri, furnitur rumah tidak).
