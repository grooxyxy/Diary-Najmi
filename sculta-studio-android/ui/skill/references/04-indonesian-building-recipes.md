# 04 — Resep bangunan Indonesia (anatomi per tipe)

Semua dimensi meter. "Wajib" = detail yang membuat bangunan terbaca sebagai
tipenya pada thumbnail, bukan sekadar kotak beratap. Bila user meminta tipe
baru yang mirip, ambil anatomi tipe terdekat lalu ganti penandanya.

## Kos 2 lantai — pola Kos Melati (`buat-kos.mjs`)

- Modul kamar ±3,1 × 4,6 m; 4 kamar per lantai berjajar belakang koridor
  terbuka ±1,5 m. Tinggi antar-lantai 2,98 m.
- Tiap kamar = satu "fasad modul": 1 pintu (kusen kayu, panel sage, gagang
  chrome, pelat nomor + `text3d` nomor kamar) + 1 jendela (kusen putih
  berongga, kaca, mullion, ambang beton) + ventilasi berpagar kisi di atas
  pintu. Dinding depan kamar satu `box` dengan 2× `cut`.
- Partisi dalam membentuk kamar sungguhan; dinding belakang berlubang jendela
  per kamar (sirkulasi silang) dengan panel kaca + kusen di dalam lubang.
- Struktur terbaca: fondasi/pelat lantai 2 ber-lis sage/ring balok sebagai
  slab penuh selebar bangunan, kolom teras 2 lantai dengan kaki sage.
- Tangga balik 2 bordes 18 riser (rise 0,166, tread 0,265): profil tangga
  `extrude2d` 2D dirotasi (`rot(90,0,0)|rot(0,0,90)`), bordes tengah/atas,
  pegangan + baluster `tube`/`inst` mengikuti kemiringan kedua arah.
- Atap pelana genteng: metode pada `05` (slab + genteng instancing 3 batch
  warna + nok silinder + gunungan segitiga + talang `tube` + pipa hujan).
- Penanda Indonesia wajib: toren oranye di menara servis belakang (revolve +
  rusuk torus), AC outdoor per kamar lantai 2 (badan, kipas torus, kisi,
  drainase `tube`), meter listrik, kanopi parkir seng gelombang
  (+ skuter sebagai skala), pagar jeruji + gerbang geser, papan nama
  `text3d`, jemuran, tanaman pot & palem (`sweep`).

## Rumah tinggal 2 lantai — pola Rumah Indonesia (`buat-rumah.mjs`)

- Jejak 8,4 × 6,6 m di kavling berpagar; lantai jadi dasar naik ±0,6 m
  (fondasi terlihat), lantai 2 = dasar + 3,0 m + pelat 0,22 m.
- Teras depan selebar rumah (±1,5–1,7 m) di lantai dasar; pelat lantai 2
  diperpanjang menaungi teras dan menjadi balkon: railing besi (jeruji
  instancing 0,13 m, rel atas/tengah/bawah) di depan + kedua sisi.
- Kolom teras putih berkaki sage menyangga balkon; tangga teras 2 pijakan
  sejajar pintu utama; bangku teras + rak sepatu/sandal di samping pintu.
- Fasad: pintu utama kayu (panel gelap, gagang kuningan), jendela kusen kayu
  dengan **teralis besi di luar kaca** khas rumah Indonesia, roster/bovenlicht
  ber-kisi di atas jendela, pilaster bata ekspos di sudut lantai 1/2.
- Atap pelana genteng terakota pitch ±32° dengan tritisan ±0,95 m;
  lisplang kayu, talang seng, pipa hujan PVC putih dari talang membelok ke dinding.
- Tangga dalam lurus 18 riser menyusuri dinding samping: anak tangga
  individual + stringer/pegangan `tube` + baluster; **pelat lantai 2 wajib
  dilubangi** di atas tangga (`cut` persegi panjang) + bordes di ujung atas.
- Carport samping (paving + kanopi seng gelombang di 4 tiang) berisi mobil
  LCGC (bodi/kabin bevel, pita kaca, 4 roda+velg, lampu, plat) dan/atau skuter.
- Pagar: tembok rendah + jeruji atas, pilar berkoping, gerbang mobil geser
  (panel tergeser ke dalam) dan gerbang pejalan miring terbuka (batang di
  garis miring), batas samping/belakang tembok rendah.
- Utilitas penanda: nomor rumah di pilar (`text3d`), meteran PLN + kabel
  ke rumah, tiang listrik tepi jalan + kabel sag ke rumah, toren di halaman
  belakang, AC outdoor di dinding samping, lampu dinding teras/balkon,
  jemuran belakang, pohon mangga + palem.

## Rumah warga 1 lantai — pola builder di `bangunan-seberang.mjs`

- Jejak ±6,5 × 6,0 m, dinding 2,88 m, warna dinding tunggal khas (mis. hijau
  muda) + plint hijau; fondasi & lantai slab tipis.
- Fasad: pintu kayu berpanel + jendela besar berjeruji 9 batang instancing,
  satu jendela samping berjeruji, nomor rumah kecil, lampu dinding.
- Atap pelana pitch 27° genteng lengkung instancing (proporsi lebih rapat),
  gunungan berisi + pengisi sampai ring; teras kecil beratap genteng miring
  11° dengan rusuk instancing, bangku, 2 pijakan.
- Lanjutan ke trotoar: jalan setapak paving dengan nat, pagar rendah dua
  ruas menyisakan gerbang (gerbang miring 55° di engsel), meter listrik di
  dinding samping + kabel ke atap. Dipakai sebagai rumah seberang gang:
  dibangun menghadap −Y lalu di-`place()` yaw 180.

## Warung Madura / kelontong 24 jam — pola `buat-warung-madura.mjs`

- Ruang toko ±6,3 × 4,5 m 1 lantai, teras berkanopi seng, rolling door
  terbuka (daun tergulung separuh), atap pelana genteng.
- Interior sungguhan (dinding membentuk ruang): rak belakang bertingkat
  diisi barang berwujud beda per jenis — mi instan (balok warna-warni),
  botol minyak/sirup (silinder), susu/teh, sabun, kardus stok (bevel) —
  semua via `repeat` per jenis, bukan balok kosong.
- Gondola tengah + rak rendah meninggalkan **lorong masuk lebar wajib**
  (diasertakan ≥ ±1,9 m antara kasir dan kulkas).
- Kasir: meja, etalase kaca, stoples, kalkulator, timbangan digital.
  Kulkas minuman: badan + pintu kaca bening + botol warna di dalamnya.
- Penanda wajib: papan merah `WARUNG MADURA` + `24 JAM` (`text3d`), papan
  layanan (pulsa/token/es batu), **36 sachet gantung** berjejer (instancing
  kartu kecil warna-warni di rel), karung sembako (revolve gembung), peti
  telur (grid telur instancing), **3 tabung LPG 3 kg hijau** berjajar
  (revolve: kaki-bahu-katup, pola yang sama dipakai dapur/warung Padang),
  rak 6 galon biru (revolve) di samping.
- Eksterior: gang-got-trotoar, skuter parkir, bangku, meter listrik, pot.

## Warung Makan Padang — pola `buat-warung-padang.mjs`

- Penanda utama adalah atap: **bagonjong** loft lengkung cekung + gonjong
  serambi depan kecil di atas pintu. Metode & rumus di `05`.
- Fasad: papan nama `RM. PADANG / MINANG RASA`, papan `SELAMAT DATANG`,
  kolom fasad Minang, jendela etalase **ambangnya diturunkan** agar tiga
  tingkat lauk terlihat penuh dari luar; pintu ganda kaca terbuka lebar
  (bukaan kusen diasertakan ±1,54 m).
- **Etalase kaca 3 tingkat berisi 15 lauk** sebagai hero foreground: tiap
  lauk = mangkuk/piring + gundukan berwarna khasnya (rendang cokelat,
  sambal ijo hijau, telur balado merah, daun singkong, perkedel, dst,
  dibuat dari `sphere` diskala / `revolve` / kotak kecil per lauk),
  lampu penghangat, toples kerupuk, tumpukan piring.
- Singok: panel segitiga hitam di bawah kurva atap pada kedua gabel dengan
  ornamen belah ketupat merah-emas; pengisi spandrel mengikuti kurva atap
  (extrude poligon titik-kurva) — jangan biarkan celah segitiga kosong.
- Interior: meja saji + rice steamer + ceret, kasir POS, kulkas kaca
  berbotol, dapur berpartisi (kompor 2 tungku, kuali rendang besar, panci
  gulai, 2 LPG 3 kg), ruang makan 3 meja/12 kursi dengan hidangan (nasi,
  es teh bersedotan, mangkok kobokan, tisu), lampu gantung, jam, AC split
  indoor/outdoor, wastafel cuci tangan di dinding luar.
- Preview interior cutaway wajib untuk model sepadat ini (sesi kedua,
  baris grup atap/papan/dinding kanan difilter keluar — GLB tetap lengkap).
- Papan menu A-frame di luar: bidang miring dengan teks mengikuti miringnya;
  koordinat teks dihitung dari kemiringan bidang, bukan ditempel datar.

## Minimarket / Indomaret — pola builder di `bangunan-seberang.mjs`

- Massa ±10,4 × 6,5 m, dinding 3,16 m ivory, **atap dak datar + parapet**
  (bukan pelana) dengan unit AC rooftop + kisi + kaki, pipa hujan.
- Fasad kaca penuh: etalase kiri-kanan (kaca `alpha=.18,double_sided=true`),
  kusen chrome vertikal, strip biru, stiker promo kuning/merah + teks
  `PROMO`/`HEMAT`; pintu ganda kaca menyorong dengan bingkai chrome,
  handle `tube` U, rel bawah, teks `SELAMAT DATANG`, keset + undakan.
- Papan nama geometris (tanpa gambar merek): fascia putih + **pita
  merah-kuning-biru** khas + bidang logo biru-putih dengan teks
  `INDOMARET` dan jam buka. Tiang logo terpisah di pelataran (`INDOMARET /
  MINIMARKET`).
- Kanopi teras lebar dengan lis biru, tiang baja, lampu kanopi emisif.
- Interior terlihat dari kaca: 2 baris rak gondola (ambalan + kaki),
  **barang instancing per warna** (kotak bevel kecil + label putih di muka),
  meja kasir berpanel merah + layar, keranjang belanja bertumpuk
  (`box|shell(open_top)` + bibir dari `box|cut`), lampu dalam emisif.
- Pelataran: paving dengan nat, garis parkir motor, bollard ber-pita kuning.

## Dapur interior terpisah — pola `buat-dapur.mjs`

- **Dollhouse**: hanya dinding belakang + satu dinding samping; sisi depan
  dan seberang terbuka. File/scene sendiri, tidak digabung eksterior rumah.
- Lantai keramik (slab + nat instancing + aksen ubin tepi), plint dinding,
  crown atas dinding, backsplash ubin dua warna instancing selang-seling
  (berhenti di bawah ambang jendela — jangan menutup bukaan).
- Jendela di atas sink: kusen, kaca, palang, ambang, rel gorden + gorden
  lipit (3 bilah per sisi, **offset dari tepi bukaan** ±0,78 dari tengah
  jendela, bukan selebar jendela). Roster ventilasi di dinding samping.
- Kabinet bawah L: run belakang (sink + oven tanam) dan run samping dengan
  **niche terbuka untuk LPG** (badan kabinet dibuat dua segmen menyisakan
  ceruk; LPG melon terlihat dari sisi terbuka, selang `tube` merah masuk
  ke dalam kabinet lalu muncul di belakang kompor — rute selang tidak
  boleh menyilang lubang sink).
- Meja granit: yang berlubang sink memakai `part(...|cut(...))`;
  dua meja yang bertemu di sudut **jangan overlap** (akhiran satu tepat di
  awal meja lain, hindari muka atas koplanar tumpang tindih).
- Peralatan meja: kulkas (pintu split, gagang, magnet, foto miring),
  microwave (kaca gelap + panel + tombol), rice cooker (revolve badan+tutup,
  gagang `tube`, lampu), ketel listrik (revolve + cerat + gagang).
- Persiapan: talenan miring + pisau + tomat/cabai (cone kecil berotasi),
  **cobek batu** (revolve dangkal, sambal merah, ulekan `tube` + bola),
  rak bumbu meja bertoples warna-warni, tempat utensil, rel gantung +
  spatula/panci, rak piring tiris dengan piring tegak.
- Zona makan: meja kayu + kursi plastik monoblock warna-warni (duduk bevel,
  sandaran, 4 kaki; **tanpa bilah putih palsu di sandaran**), setting
  piring+nasi (sphere diskala)+gelas teh, mangkuk sup, keranjang jeruk
  (`sphere` instancing) + pisang `tube`, teko.
- Lampu gantung dari balok kayu melintang yang ditopang tiang di sisi
  terbuka (balok tipis warna kayu sedang — balok tebal gelap mendominasi
  render). Bola lampu harus **di bawah bibir kap** (`cone` r0 besar di
  bawah), bukan di dalam kap solid.
- Pelengkap: dispenser+galon, galon cadangan, sapu ijuk & pengki,
  tong pedal, keset bergaris, tanaman pot (fungsi `plant` generik).

## Kampung padat — pola `kampung/buat-kampung.mjs`

- Kavling ±52 × 47 m; gang selebar motor 1,75–2,45 m (4 gang horizontal +
  4 vertikal berbelok sebagai polyline titik). Jalan digambar per segmen:
  `box` panjang+0,14 sejajar arah segmen (yaw dari `atan2`) + bibir
  semen di kedua sisi normal segmen. **Tidak ada jalan arteri.**
- 32+ rumah deret 1–2 lantai (lantai 2,66 m), lebar petak 4,15–5,55 m
  ber-seed, warna dinding & atap bervariasi per rumah dari palet
  (dinding: cream/sand/mint/blue/yellow/peach/sage/white;
  atap: terakota/oranye/cokelat/zink/hijau).
- Rumah dibangun sebagai prefab per plan-kind (lebar²stories²warna²atap):
  dinding box massif dengan lubang pintu+jendela yang dipotong, lalu
  `use()` menempatkan prefab dengan rotasi mengikuti arah gang.
  Kolam prefab dibatasi jumlah kind; variasi datang dari penempatan.
- Ruang komunal mengosongkan petak (musala beranda+kuba, pos ronda, plaza
  RW dua lapis paving) — jangan menembus rumah yang sudah jadi.
- Utilitas kawasan: tiang PLN beton + kabel sag ringan antar-tiang,
  drainase sepanjang gang, lampu teras, nomor rumah, jemuran (seprai/
  handuk/keset), motor bebek/sepeda/gerobak skala gang, pohon mangga/
  rambutan bertajuk bertumpuk + planter + pot.
- Ekspor kampung memakai `gabungMaterial()` untuk menggabung per
  grup-semantik+material (lihat 03 varian C).

## Prop generik yang dipakai ulang di banyak model

- **`plant(id, at, scale)`**: pot `cone` + bibir `torus` + tanah silinder +
  7 daun `extrude2d` instancing dengan rotasi golden-angle (137,5°) —
  salin dari generator mana pun, ganti palet seperlunya.
- **Palem**: batang `tube` melengkung 3–4 titik + 8 pelepah `sweep`
  profil runcing di-`repeat` dengan rotasi z kelipatan 45° di puncak.
- **Pohon buah**: batang+cabang `tube`, tajuk 4–5 `sphere` diskala
  tumpang-tindih dua warna daun, buah `sphere` kecil instancing mengikuti
  permukaan tajuk. **Jaga tajuk tetap di dalam kavling** (cek top view).
- **Skuter**: fungsi lokal dengan string transformasi ditempelkan ke tiap
  bagian (`| rot(0,0,yaw) | move(origin)`), sehingga satu definisi lokal
  bisa diparkir di banyak sudut. Roda `torus` + velg silinder, jok, dek,
  tameng bevel, stang `tube`, spion, standar. Parkir sejajar dinding/
  carport, jangan menyilang sudut mobil.
- **Mobil LCGC**: bodi+kabin `bevel(vertical)`, pita kaca harus **lebih
  lebar/menonjol** dari kabin di semua sisi agar terlihat, atap tipis,
  4 roda+velg, lampu depan/belakang, plat, spion.
- **Torene/LPG/galon**: `revolve` profil badan + `torus` rusuk + tutup;
  LPG = revolve kaki-bahu-katup + regulator kotak miring.
- **Pagar**: tembok rendah + koping + rel atas/bawah + jeruji instancing
  (step 0,14); gerbang pejalan miring = batang ditempatkan di garis miring
  dari engsel (tanpa rotasi per batang); gerbang geser = panel tergeser
  menutup pagar dalam.
