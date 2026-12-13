# 05 — Koordinat, datum & rumus tata letak

## Sistem sumbu (selalu sama)

- Sumber Sculta: **X timur, Y utara, Z atas**. Depan bangunan menghadap **−Y**.
- GLB: Y-up, meter — konversi otomatis oleh exporter; jangan menghitungnya manual.
- Semua primitif berpusat di origin; pusat `move` adalah pusat benda.
  Tinggi benda = posisi_z ± setengah tinggi. Datum lantai dipakai konsisten
  sebagai variabel (`F`, `F1`, `F2`, `CT`) dan semua z diturunkan darinya —
  jangan menulis angka z ajaib berserakan.

Pola datum dua lantai (Rumah Indonesia):

```js
const G = 0.08;                 // permukaan tanah/rumput jadi
const F1 = 0.62;                // lantai jadi 1 (atas slab lantai dasar)
const H1 = 3.0, H2 = 2.9;       // tinggi dinding bersih per lantai
const F2 = F1 + H1 + 0.22;      // pelat lantai 2 setebal 0,22 m di antaranya
const TOP2 = F2 + H2;           // atas dinding 2 → ring balok → atap
```

Dinding lantai-n selalu `box(lebar, tebal=0.18, H) | move(x, y_dinding, F + H/2)`.

## Dinding berlubang (fasad)

Satu dinding = satu `box` utuh + `cut` per bukaan. Cutter lebih tebal dari
dinding (0,60 vs 0,18) dan **persis selebar bukaan** (+0,04 toleransi ukur
di proyek rumah). Pusat cutter:

```
z_tengah_bukaan = lantai + z0 + h/2      (z0 = tinggi ambang dari lantai)
```

Pola generator (fasad depan, dinding di `FRONT_Y`):

```js
function dindingDepan(name, floor, height, openings, group) {
  const cuts = openings.map(o =>
    ` | cut(box(${o.w+0.04},0.60,${o.h+0.04}),at=${vec([o.x, FRONT_Y, floor+o.z0+o.h/2])})`).join('');
  part(name, `box(8.4,0.18,${height}) | move${vec([HX, FRONT_Y, floor+height/2])}${cuts}`, 'cream', group);
}
```

Aturan pemilik tepi: dinding depan/belakang selebar penuh bentang (X),
dinding samping hanya sepanjang di antara muka dalam kedua dinding itu
(`depth - 2*tebal`) supaya sudut tidak dobel-volume. Bukaan samping:
cutter `box(0.60, w, h)` di `(x_dinding, y_bukaan, z)`, modul jendelanya
ditukar sumbu (kusen `box(0.14, w+..., h+...)`, kaca `box(0.03, ...)`,
teralis di luar pada x ± offset dinding).

Modul di dalam bukaan (pola semua model):

- **Jendela**: ambang beton menonjol keluar di bawah bukaan → kusen =
  `box(frame) | cut(box(lubang dalam))` terpisah → kaca tipis di bidang
  tengah bukaan → mullion tegak/mendatar di muka luar kaca → (opsional)
  teralis: jeruji vertikal **di luar** kaca pada `y = muka_dinding − 0,17`.
- **Pintu**: kusen kiri/kanan/atas kayu di tepi bukaan → daun pintu di
  bidang dalam bukaan → panel dekoratif menempel di muka luar daun →
  gagang silinder berporos sumbu keluar (`axis=y` untuk fasad depan/belakang,
  `axis=x` untuk samping). Pintu balkon memakai panel kaca atas.
- Hati-hati arah "luar": untuk dinding belakang `dir=+1`, offset luar
  berlawanan tanda dengan fasad depan. Salah tanda = panel/gagang tertukar
  ke dalam ruangan (terlihat dari render belakang/quad).

## Tangga

Dua cara yang terbukti:

1. **Profil extrude (Kos Melati, tangga balik eksterior).** Gambar profil
   memanjang-samping (sumbu profil = arah jalan × tinggi) sebagai
   `extrude2d(profile, -w/2, w/2)`, lalu `| rot(90,0,0) | rot(0,0,90)`
   menaruhnya: lebar extrude menjadi sumbu X, profil menjadi YZ.
   Penerbangan atas/bawah memakai profil sama dengan `rot(0,0,180)` pada
   penerbangan balik. Bordes adalah slab persegi di titik balik; pegangan
   kedua penerbangan dihitung dari titik awal/akhir + tinggi 1,02 m.
2. **Anak tangga individual (Rumah Indonesia, tangga dalam lurus).**
   `n` riser: `rise=(F2-F1)/n`, tread tetap; tiap anak = box tipis di
   `y0+i*tread`, `z=F1+(i+1)*rise`. Stringer & pegangan = `tube` lurus
   antar-ujung (dijamin geometrinya), baluster vertikal per 2 tread.
   Pelat lantai atas wajib di-`cut` persegi di atas jalur tangga;
   bordes atas menutup celah terakhir sejajar lantai jadi.

Asersi wajib: `n*rise == selisih lantai`, rise 0,15–0,18, tread ≥ 0,25
(pola Kos), serta lebar bordes ≥ lebar tangga.

## Atap pelana genteng (Kos/Rumah/Warung Madura/Rumah Warga)

Parameter: `pitch` (27–32°), `slope=tan(pitch)`,
`ridgeY` (tengah kedalaman), `roofRun` (ridge → tepi tritisan),
`ridgeZ`, `eaveZ = ridgeZ − roofRun*slope`.
Tiap sisi (depan `side=-1`, belakang `+1`):

```js
angle = front ? pitch : -pitch;
cy = ridgeY + side*roofRun/2;
cz = ridgeZ - roofRun/2*slope;
bidang = box(roofLenX, roofRun/cos(pitch), 0.095) | rot(angle,0,0) | move(HX,cy,cz);
// '"rot(angle,0,0)" memiringkan sumbu Y ke bidang atap; move setelahnya.'
```

Genteng: profil lengkung kecil
`[(-.184,0),(.184,0),(.184,.024),(.125,.050),(0,.072),(-.125,.050),(-.184,.024)]`
di-`extrude2d(profile,-.235,.235) | rot(90,0,0) | rot(angle,0,0)`, lalu
di-instancing per baris:

```js
for row: y = ridgeY + side*(0.18 + row*0.379)
  for col: x = x0 + col*0.37
    z = ridgeZ − |y−ridgeY|*slope + 0.052
// bagi (col*7+row*11)%3 → 3 repeat batch warna roof/roofLight/roofDark
```

Nok: `cyl(r,0.38,axis=x)` instancing sepanjang ridge di `ridgeZ+0,10`.
Gunungan (gabel): `extrude2d([(ridgeY-run,eaveZ),(ridgeY+run,eaveZ),(ridgeY,ridgeZ-0.08)],
-0.08,0.08) | rot(90,0,0) | rot(0,0,90) | move(x_gabel,0,0)` — tepi miring
segitiga sengaja mengikuti bidang atap sampai tritisan. Jaluzi gabel:
batang horizontal pendek instancing di muka luar gabel dekat puncak.
Lisplang di tepi tritisan, talang `tube` X sepanjang tepi di bawahnya,
pipa hujan: dari talang membelok ke bidang dinding (`[x,kurva]→[x,dinding,
atas]→[x,dinding,bawah]→[x,keluar,0,14]`).

## Atap bagonjong / loft (Warung Padang)

Definisi kurva sebagai fungsi `t=|x|/halfSpan` (0 di tengah, 1 di ujung):

```js
ridgeZ(t) = Z0 + A*t^2.35      // bubungan naik ke ujung (tanduk)
eaveZ(t)  = Z0e + B*t^4.5      // tritisan melengkung cekung
halfD(t)  = D0 - D1*((t-0.70)/0.30 clamped)^1.55   // bentang menyempit di ujung
zTop(t,u) = ridgeZ(t) - (ridgeZ(t)-eaveZ(t)) * u^0.68   // u = |y|/halfD
```

Per stasiun-x dibuat seksi loft `(z,[ (y,z)… ])` sebagai pita tertutup
[atas kiri→kanan, lalu bawah kanan→kiri dikurangi tebal] secara eksplisit
di JS; bentuk akhir `loft([...]) | rot(0,-90,0)` menaruh sumbu stasiun ke X.
Rusuk atap = `tube` mengikuti `zTop` pada x tetap. **Pelajaran koordinat
tercatat di sumbernya**: serambi gonjong depan sempat terbalik −Y/+Y;
perbaiki dengan memeriksa `bbox` hasil eval (`gonjong_depan.bbox_max[1] < 0`)
sebagai asersi — pola QA yang harus ditiru untuk bentuk loft apa pun.

Singok & pengisi spandrel: poligon titik mengikuti kurva yang sama
(`y` pada dinding samping / `x` pada dinding depan-belakang diturunkan dari
fungsi atap), di-`extrude2d` tipis dan dirotasi ke bidang dinding
(`rot(90,0,0)|rot(0,0,90)` untuk samping, `rot(90,0,0)` untuk depan).
Batasi titik poligon **persis** pada bentang dinding samping agar tidak ada
flap menggantung melewati sudut.

## Simpul sudut yang rawan

- **Plafon/overhang**: pelat lantai 2 yang diperpanjang ke depan menaungi
  teras bawah — sisakan kolom di tepi pelat, bukan di tepi teras. Tritisan
  atap 0,95 m hanya menaungi separuh balkon dalam 1,7 m; terima sebagai
  balkon terbuka atau perpanjang `roofRun` (pitch diturunkan agar ridge
  tidak melonjak).
- **Countertop sudut L**: akhiri meja pertama tepat di awal meja kedua.
  Overlap volume di sudut membuat dua muka atas koplanar bertabrakan
  (z-fighting di render) — terlihat sebagai kedip/artefak di sudut meja.
- **Kabinet yang menempel dinding**: badan kabinet depth penuh sampai
  dinding (tanpa gap) kecuali memang ada panel belakang; celah 0,006 m di
  belakang ubin backsplash tidak terlihat di render — intentional.
- **Kaca di dalam bukaan**: kaca di bidang tengah bukaan; panel dekoratif
  pintu menempel di muka luar daun (+0,04), bukan di muka dinding.

## Dollhouse interior (Dapur)

- Hanya 2 dinding dibangun (belakang +Y dan barat −X); sisi −Y dan +X
  terbuka dan menghadap kamera iso/front proyek (fasad −Y).
- Datum ruang kecil: `F` = atas lantai keramik, `CT` = atas meja.
  Semua perabot diturunkan dari keduanya; kaki benda menyentuh `F`/`CT`
  persis (`bbox_min[2]` pada asersi bila perlu).
- Lampu gantung butuh sumber gantung: balok melintang dari dinding ke
  tiang di sisi terbuka; tali dari balok (z balok bawah) ke kap; bola
  lampu **di bawah** bibir kap cone (kap solid akan menyembunyikan bola).

## Gabungan lokasi (`place()`, yaw 0/180)

- Yaw hanya 0 atau 180 (sejajar gang). Untuk 180: posisi instance
  `(x,y,z) → (−x+offX, −y+offY, z)`, rotasi instance `rz += 180`,
  bagian biasa ditambah `| rot(0,0,180) | move(off)` (rotasi dulu, lalu
  translasi — urutan pipe menentukan ini benar).
- Verifikasi arah hadap dari bbox hasil eval, bukan percaya transformasi:
  mis. `nama_indomaret.bbox_min[1] > dinding_belakang.bbox_max[1]`
  membuktikan fasad berada di sisi gang (−Y) setelah yaw.
- Tapak bersama menggantikan tapak tiap sumber: buang nama bagian tapak
  lama dari daftar simbol, gambar alas/jalan/trotoar bersama sekali.

## Kampung massal

- Gang = polyline titik; tiap segmen: `yaw=atan2(dy,dx)`, jalan =
  `box(len+0.14, w, h)` di tengah segmen berotasi yaw, bibir = normal
  segmen `(-dy,dx)/len * ±(w/2+0.1)`.
- Penempatan rumah: `pos(h,dx,dy) = h.xy + R(h.angle)·(dx,dy)`,
  sudut rumah = arah gang (sisi kiri gang +180°). Tabrakan dicek SAT
  (proyeksi sudut-sudut kedua jajajar ke 4 sumbu sisi; overlap proyeksi
  > 0,025 pada semua sumbu = tabrakan).
- PRNG ber-seed LCG sendiri (`rnd(seed)`) supaya hasil reproduksibel —
  jangan `Math.random` untuk tata letak yang diasertakan.
