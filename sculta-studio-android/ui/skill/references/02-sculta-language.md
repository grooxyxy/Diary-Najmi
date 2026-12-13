# 02 — Cheat sheet Sculta-Pipe (yang dipakai proyek ini)

Sumber resmi: `sculta/node_modules/sculta-3d/SKILL.md` + `AGENTS.md`. Dokumen
ini hanya subset yang benar-benar dipakai generator di proyek ini, plus
konvensi penulisannya. Bila butuh operator di luar daftar ini, baca sumber
resminya dulu — jangan mengarang nama op.

## Kepala file & penamaan

```sculta
units("m")                       /* selalu baris pertama, meter */
nama_bagian = box(2,1,0.5) | move(0,0,0.25) | mat(...) | group("Root/Sub")
```

- Nama: `[A-Za-z_][A-Za-z0-9_]*`. Tidak boleh ada `-`, `.`, spasi, diawali angka.
- Helper JS `_nama` = prototipe instancing (tidak ikut scene). Simbol yang
  diawali `_` dikecualikan dari pelacakan bagian oleh engine.
- Setiap bagian final berakhir `| mat("nama",...) | group("Root/...")` —
  di generator proyek ini ditambahkan helper `finish()`, bukan ditulis manual.

## Primitif yang dipakai

| Primitif | Bentuk | Pemakaian khas di proyek |
|---|---|---|
| `box(sx,sy,sz)` | balok terpusat di origin | hampir semua |
| `cyl(r,h,segs=,axis=x\|y\|z)` | silinder | tiang, toren, panci, knop |
| `cone(r0,r1,h,segs=)` | frustum, r0 bawah r1 atas | pot, kap lampu (dibalik: r0 besar), puncak gonjong |
| `sphere(r,segs=)` | bola UV | tajuk pohon, knop, buahan (sering diskala) |
| `torus(R,r)` | cincin di bidang XY | bibir pot, rusuk toren, cincin gonjong |
| `pipe(ro,ri,h)` | tabung berongga | tersedia; jarang — `tube` lebih sering |
| `extrude2d([(x,y)...],z0,z1)` | prisma poligon 2D | profil genteng, gunungan/gabel, singok, daun, papan baju |
| `revolve([(r,z)...],segs=)` | lathe sumbu Z, otomatis tertutup di r=0 | toren, pot wajan, mangkuk, badan rice cooker/ketel, cobek |
| `loft([(z,[(x,y)...])...],segs=)` | loft antar-seksi | atap bagonjong Warung Padang |
| `tube([(x,y,z)...],r=)` | pipa poli-line | pegangan tangga, keran, kabel sag, pipa hujan, selang |
| `sweep(profile2d,path3d,scale_end=)` | sapuan profil | pelepah palem |
| `text3d("TEKS",height=,depth=)` | teks ekstrusi | papan nama, nomor rumah/kamar, promo kaca |

Semua primitif berpusat di origin kecuali dinyatakan lain. `at=(x,y,z)` dan
`z0=` adalah alternatif `| move(...)` — proyek ini konsisten memakai `| move`.

## Transformasi & fitur

- `| move(x,y,z)` — translasi. **Selalu setelah rotasi/skala lokal** yang
  memang dimaksud sebagai transformasi objek (proyek menulis
  `box(...) | rot(...) | move(...)`).
- `| rot(rx,ry,rz)` — derajat, urutan bergantung konteks pemakaian di resep
  (atap miring, gabel `rot(90,0,0)|rot(0,0,90)`, loft bagonjong `rot(0,-90,0)`).
  Uji satu bagian kecil bila ragu: salah sumbu terlihat langsung di render.
- `| scale(sx,sy,sz)` — sebelum `| move` untuk bola lonjong (tajuk, nasi).
- `| bevel(vertical|top_rim|bottom_rim|outer_rim|sharp|all, w, segs=)` —
  hanya selector semantik, jangan menebak indeks tepi. **Bevel sebelum
  `shell()`** (resep keranjang Indomaret: `box|shell(.02,open_top=true)`).
- `| shell(t,open_top=true)` — wadah berongga (keranjang belanja).
- `| smooth(angle)` — penghalus shading, bukan penghalus geometri.
- `| cut(b,at=)` / `| add(b,at=)` — boolean; `at=[(x,y,z),...]` menjalankan
  batch CSG. **Aturan through-cut**: cutter harus lebih tebal dari benda yang
  dipotong (dinding 0,18 → cutter 0,60) agar tidak grazing/coplanar.
- `| align(x\|y\|z, min\|center\|max, val)`, `| align_z0(z)`, `| on(base)` —
  dipakai `text()` dan penempatan presisi.
- `| pattern_linear/radial`, `mirror` — tersedia di bahasa; proyek ini
  menginstansiasi lewat JS (lebih terkontrol untuk posisi miring/berotasi).

## Material & grup

```sculta
| mat("sage",color=(0.38,0.53,0.44),roughness=0.82,metallic=0)
| mat("glass",color=(0.58,0.80,0.80),roughness=0.18,alpha=.18,double_sided=true)
| mat("lamp",color=(1,0.93,0.73),emissive=(1,.9,.68),emissive_strength=.5)
| group("Kos_Melati/Bangunan/Lantai_1/Kamar_101")
```

- Warna **sRGB 0..1**; GLB mengonversi ke linear. `alpha` → `alphaMode:"BLEND"`.
- Preview PNG Sculta hanya **aproksimasi** alpha/transmisi — kaca bening di
  PNG bisa terlihat keruh; nilai akhir bergantung aplikasi pengimpor
  (RuStudio/Godot/dll). Nyatakan itu di doc model.
- `transmission=`/`ior=` tersedia untuk kaca/water fisik; proyek ini memakai
  `alpha` datar untuk kaca etalase/pintu Indomaret dan kaca kusen biasa opaque.
- Palet proyek: satu objek JS `palette{name:[r,g,b]}` per generator/modul;
  `finish()` memilih roughness/metallic: metal (steel/chrome/zinc/brass/
  fridge) rough 0,42–0,44 metallic 0,4; glass rough 0,18–0,35; sisanya 0,82–0,86.
- Grup = hierarki folder untuk pengimpor. Root = nama model CamelCase
  (`Kos_Melati`, `Warung_Padang`, `Dapur_Indonesia`). Subgrup mengikuti
  anatomi (`Tapak`, `Bangunan/Struktur`, `Bangunan/Lantai_1/Dinding`, `Atap/...`).

## Instancing (sangat penting untuk ukuran file)

Generator menulis dua baris per jenis berulang:

```js
repeat('genteng_depan_0', gentengExpr, positions, 'roof', 'Atap/Depan');
// _genteng_depan_0 = <expr> | mat(...) | group(...)
// inst(_genteng_depan_0, at=[(x,y,z),...], group="...", name="genteng_depan_0")
```

- Satu nama repeat = satu prototipe `_`, semua penempatan berbagi geometri.
- `rot=[(rx,ry,rz),...]` sejajar panjang dengan `at` bila tiap instance
  berotasi berbeda (daun pot: golden angle 137,5°; daun palem: kelipatan 45°;
  bilah gerbang miring: posisi di garis miring + rotasi sama).
- `placements > parts` adalah asersi sehat: bila sama, instancing tidak
  terekspor (cek: jangan lupa `--scene`/SDK `exportScene*`).

## Teks

Konvensi proyek (fasad −Y):

```js
text3d("KOS MELATI",height=0.29,depth=0.012) | rot(90,0,0)
  | align(x,center,X) | align(y,min,Y_muka) | align(z,center,Z)
```

`Y_muka` = sedikit di luar muka papan (lebih negatif untuk fasad depan).
Label hanya `[A-Z0-9 ._:-]` — asertakan regex ini (pola builder Indomaret).
Teks miring (A-frame warung Padang) memakai `rot` tambahan dan koordinat
dihitung mengikuti bidang miringnya; uji terbaca-tidaknya dari render depan.

## Urutan op yang aman

`primitif (+cut/add/bevel/shell/smooth) → rot/scale lokal → move → mat → group`

- `mat`/`group` selalu terakhir (helper `finish()`), agar transformasi
  gabungan `place()` (menambah `| rot(0,0,180) | move(offset)` di-devel
  sebagai op sesudah grup pun tetap valid — engine menerimanya).
- Gabungan dua solid dengan `add()` harus overlap ±0,02, jangan menempel
  tepat di bidang (zero-thickness = nonmanifold).
- Jangan boolean-merge seluruh scene hanya untuk preview/ekspor —
  ekspor `--scene`/SDK membawa semua part dengan materialnya.
