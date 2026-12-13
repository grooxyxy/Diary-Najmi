# Sculta Studio (Android): desain dan peta fitur

Target: modifikasi Sculta menjadi APK Android **berbasis Rust** (shell Tauri v2 Mobile,
backend Rust, frontend WebView; nol Kotlin yang ditulis tangan). Kernel tetap
`sculta-core` upstream, tidak ditulis ulang. Coding proyek di repo ini,
kompilasi APK di GitHub Actions. Fase 1 memakai `sculta.wasm` yang sudah ada
(`ghibli-character-3d/sculta/node_modules/sculta-3d/`, v0.4.6) lewat
`lib/edge.mjs`; Fase 2 dapat beralih ke crate native `sculta-core`.

## 1. Fitur Sculta (upstream) → layar Android

Sumber: `SKILL.md`, `lib/index.d.ts`, `docs/explanation/architecture.md` pada paket lokal.

### Bahasa & pemodelan (Sculta-Pipe + Sculta-DSL/compact)
- Sintaks pipe `nama = expr | op | op`, makro `def f(p=default)=expr`,
  scalar persisten antar-eval, list comprehension `[expr for i in range(n)]`,
  helper lokal `_nama` (tidak masuk scene), `del("nama")`, satuan
  `m|cm|mm|um|in|ft` (`units("mm")`).
- Primitif: `box`, `cyl` (sumbu x/y/z, segs), `cone`, `sphere`, `torus`, `pipe`,
  `gear` involute, `extrude2d` (+holes), `revolve`, `loft`, `thread`,
  `arc_tube`, `tube`, `text3d`, `load` (.glb/.obj/.stl).
- Boolean CSG: `add`, `cut`, `intersect` (batch `at=[...]`).
- Fitur: `bevel` (selector semantik `vertical|top_rim|bottom_rim|outer_rim|sharp|all`),
  `shell`, `subsurf` (crease-aware), `extrude`/`inset` faces, `mirror`,
  `pattern_linear`/`array`, `pattern_radial`/`radial`, `decimate` (QEM).
- Transform: `move`, `rot`, `scale`, `on(base)`, `align`, `align_z0`.
- Material PBR: `mat(...)`/`color(...)`: color sRGB ke linear otomatis,
  metallic/roughness/alpha/transmission/ior/emissive/double_sided.
- Query spasial: `section(part,z)`, `clearance(a,b)`.
- Topik lanjutan (on-demand): `deform` (bend/twist/taper/curve/lattice, solidify),
  `curves` (bezier/nurbs/sweep), `uv` (smooth/flat/unwrap/decimate),
  `remesh` (voxel, bisect), `scene` (multi-part export).

### Kernel & verifikasi
- Mesh polyhedral f64, CSG BVH, watertight manifold **strict-by-default**:
  error/non-manifold → auto-rollback transaksional (copy-on-write Arc).
- Observasi ringkas per eval: `WT`, `NM`, boundary edges, genus `g`, volume,
  bbox/size, tags wajah; `sync:` menandai render/export basi (stale).
- `lint` deterministik (Layer A): floating shell, dinding tipis, gap singgungan,
  interpenetrasi antar-part + graf kontak (`Intersecting|FlushContact|NearGap|Disjoint`).
- `features(part)`: bidang datar (planar region), bore/boss silinder, simetri,
  ketebalan dinding (min/p01/med).
- Transaksi: `tx` = checkpoint/rollback/undo/reset (O(1) CoW).

### Render & export
- Studio PNG zero-GPU: `quad|front|back|right|left|top|iso`, ±2,8 ms @512px.
- Blueprint SVG ortografis 1200×900 berdimensi.
- Export: `.glb` (glTF Y-up, PBR+UV), `.step` (B-Rep analitik AP214),
  `.3mf`, `.stl`, `.obj`, `.svg`, `.png`, `.blend` (via bridge Blender, desktop).
- Mode `scene:true` = semua part bernama; tanpa itu hanya part terakhir.
- Impor: `load()` .glb/.obj/.stl; sesi WASM menerima asset in-memory (`insertAsset`).

### Permukaan agent (MCP/CLI)
- 4 tool MCP: `eval` (fused `out=[...]`, inline PNG), `inspect`
  (part/lint/topic), `tx`, `export` (batch `paths`); jurnal `--log` opsional.
- CLI: `eval|lint|render|draw|spec|mcp`, `--gbnf` grammar untuk constrained decoding.
- `sculta-server` HTTP upstream (referensi hardening Fase 2 MCP lokal).

## 2. UI Android (detail di `prototype/index.html`)

Prinsip: HP = **editor evaluasi cepat** (tulis → eval strict → lihat → export),
bukan workstation pemodelan berat. Lima tab bawah, tema gelap studio, target sentuh ≥44dp.

| Tab | Isi | Fase |
|---|---|---|
| Editor | Editor `.sculta` monospace + highlight, ▶ Eval, toggle strict, pemilih satuan, checkpoint/undo, chip operator, panel observation/diff, indikator rev/sync | 1 |
| Preview | Render Quad/Iso/Front/Top/Right/Left/Back, mode scene vs part terakhir, ukuran 512 (1024 nanti) | 1 |
| Parts | Kartu per part: WT, V/F, genus, volume, luas, bbox, ketebalan dinding; helper `_` ditandai; hasil lint + graf kontak | 1 |
| Export | Grid format upstream, scope scene eksplisit, Simpan (SAF) / Bagikan (share sheet); `.blend` ditandai desktop-only | 1 |
| MCP Lokal | Toggle server HTTP `127.0.0.1` + token (default mati), daftar 4 tool, salin alamat/token; stdio MCP bawaan tidak bisa jalan di sandbox APK | 2 |

Layar sekunder (Fase 2–3): file browser proyek `.sculta`/`.glb` (termasuk model
kos/warung/kampung yang ada), spec viewer per topik (`deform|curves|uv|remesh|scene`)
dari `inspect(topic)`, pengaturan satuan/render, log jurnal MCP.

## 3. Arsitektur singkat

```
Android APK (Tauri v2: Rust backend + WebView frontend)
  UI (HTML/JS) ──invoke/loadSculta──► Sculta engine
  Fase 1: sculta.wasm (±1,3 MB) via lib/edge.mjs  [eval/inspect/tx/export/render]
  Fase 2: crate native sculta-core/sculta-lang   [opsional, perlu izin clone]
  Rust commands: simpan/bagi file (SAF/share), proyek, MCP HTTP localhost (rmcp)
```

## 4. Build di GitHub Actions

- Smoke test dulu: `node sculta eval --strict --scene --out … --render …` (headless).
- `actions/setup-java` 17 + Android SDK/NDK + target Rust
  `aarch64-linux-android` (+armv7/x86_64 bila perlu) + Tauri CLI v2.
- `cargo tauri android init` (sekali, hasil generate) →
  `cargo tauri android build` → upload artifact `.apk`.
- Signing debug untuk sideload; release via keystore di Secrets.

## 5. Lisensi

Sculta GPL-3.0-or-later. Sideload pribadi: aman. Distribusi publik APK:
wajib sertakan source sesuai GPL.

## 6. Revisi v2 (mode antislop DURING, menggantikan mockup v1)

Mockup v1 dibuang. Arah v2: **workspace modeling ala Blender** seperti yang
diminta user (referensi eksplisit: Blender dan aplikasi modeling HP lain),
bukan deretan kartu generik. File: `prototype/v2/index.html` +
`styles.css` + `app.js`, memakai salinan lokal `sculta.wasm` dan
`sculta-edge.mjs` (lib/edge.mjs upstream). Ia benar-benar mengeksekusi
engine: Eval menjalankan Sculta-Pipe, viewport menampilkan PNG studio asli,
tool shelf menyisipkan primitif/operator ke editor, tab Export mengunduh
berkas asli (GLB/STEP/3MF/STL/OBJ/SVG/PNG).

Design Read: *"Reading this as: pro 3D modeling workspace for modelers on
phone, Blender-inspired dark viewport language, dial ENERGY 2 / RHYTHM 2 /
MOTION 1."*

Alasan keputusan (antislop R-31, satu baris tiap keputusan):
- Viewport tengah besar: pekerjaan modeling berpusat pada model, chrome minggir seperti Blender.
- Abu viewport solid #3d3d3d: netral ala viewport Blender, render berwarna tetap jadi fokus.
- Satu aksen oranye (selektif): hanya status aktif dan tombol Eval; warna sumbu X/Y/Z adalah konvensi 3D nyata, bukan palet dekoratif.
- Kotak oranye 10px pada wordmark: motif seleksi yang diulang di tool aktif, bukan hiasan.
- Radius 3-4px konsisten: perkakas profesional yang rapat, hindari pil di semua elemen.
- Portrait: panel bawah sebagai lembar (jangkauan jempol); landscape: panel kanan tetap seperti desktop. Dua tata letak grid berbeda, bukan satu layout yang diputar.
- Status bar bawah ala Blender: WT, verts/faces/parts, rev, ms selalu terlihat.
- Tanpa kartu bersarang: Parts adalah daftar datar per part agar angka mudah dipindai.
- Tanpa grid latar: garis bantu hanya tampil saat tombol Panduan ditekan (R-07).
- Tipografi: sans sistem untuk label UI (keterbacaan di HP), monospace hanya untuk kode dan angka status.

Verifikasi v2: `node --check` lolos untuk app.js dan sculta-edge.mjs;
engine di Node mengeksekusi skrip dan menghasilkan PNG 19.435 byte serta
GLB 1.452 byte; pemeriksa kontras skill antislop-human lolos AA normal
(rasio terendah 5,13:1) untuk semua pasangan teks utama; audit silang
HTML/JS menunjukkan semua ID cocok, 9 tool, 7 view, 7 format, 4 panel
semuanya punya handler nyata. Browser desktop tidak terpasang di sesi
Android ini, jadi klik langsung belum dijalankan di sini; mockup dibuka
lewat pratinjau chat untuk dicoba user (fetch wasm butuh origin http,
bukan file://).

## 7. Revisi v2.1: bentuk manual tanpa kode, material PBR, panel landscape

Empat permintaan user, dikerjakan sebagai satu model state di `app.js`:

1. **Tambah shape manual tanpa kode**: tab baru **Bentuk** berisi palet
   8 primitif (Box, Silinder, Kerucut, Bola, Torus, Pipa, Gear, Teks 3D).
   Ketuk bentuk membuat part bernama unik dari state GUI, terpilih otomatis.
   Shelf kiri juga punya jalan pintas Box, Silinder, Gear.
2. **Atur/bentuk shape tanpa kode**: properti bentuk terpilih digenerate
   per tipe primitif (slider + angka untuk tiap parameter, misalnya
   radius, tinggi, segmen, jumlah gigi, modul gear), transformasi
   (posisi XYZ, rotasi XYZ, skala), dan operator (bevel, shell, subsurf,
   mirror, lubang tembus dengan radius dan geser). Nama part bisa diganti,
   bentuk bisa diduplikat atau dihapus. Setiap perubahan men-generate
   ulang Sculta-Pipe dari state lalu me-reset sesi dan mengeval (debounce
   220ms), sehingga viewport, Parts, dan Export selalu memakai kode yang
   sama persis dengan yang terlihat di tab Kode. Mengedit kode manual lalu
   Eval mengembalikan mode ke mode kode (panel berhenti sinkron, dinyatakan
   di UI). Undo di mode panel memakai snapshot state bentuk, bukan tx engine.
3. **Panel tidak menutupi landscape**: di landscape panel sekarang
   **tertutup secara default** dan workarea hanya shelf + viewport penuh.
   Tombol Panel di viewport membuka panel sebagai drawer overlay kanan
   (bukan kolom grid), tombol silang di tab bar atau tombol Panel menutupnya,
   Escape menutup dan mengembalikan fokus. Portrait tetap lembar bawah yang
   juga bisa ditutup dengan cara yang sama.
4. **Material manual + PBR**: tiap bentuk punya material sendiri. Delapan
   preset (Baja, Kuningan, Kayu, Terakota, Plastik hitam, Kaca, Air,
   Lampu menyala) mengisi parameter PBR upstream `mat(...)` sepenuhnya:
   color sRGB, metallic, roughness, alpha, transmission, ior, emissive +
   emissive_strength, double_sided. Semua parameter itu juga bisa diatur
   manual lewat color picker dan slider; preset hanya jalan pintas pengisi
   nilai, bukan satu-satunya jalur.

Alasan keputusan v2.1 (R-31):
- GUI digenerate ke Sculta-Pipe, bukan jalur rendering kedua: satu sumber kebenaran (kode), jadi hasil panel selalu sama dengan hasil CLI/MCP upstream.
- Reset sesi sebelum tiap eval mode panel: scene GUI bersifat deklaratif penuh, sisa part dari skrip contoh tidak boleh bocor ke viewport.
- Panel landscape default tertutup: keluhan user bahwa panel menutupi layar dijawab dengan viewport penuh sebagai keadaan awal, drawer hanya saat diminta.
- Preset material sebagai pengisi nilai: modeler HP butuh sekali ketuk untuk bahan masuk akal, slider tetap tersedia untuk nilai persis.

Verifikasi v2.1: `node --check` lolos; audit silang ID HTML/JS bersih
(8 shape, 7 tool shelf, semua button bertipe); di Node, kode setara hasil
generate untuk kedelapan tipe lolos eval strict sebagai 8 part watertight
sekaligus dan menghasilkan PNG 84.867 byte, GLB 172.528 byte, STEP
2.667.012 byte. Kontras pasangan warna baru mengikuti token yang sama
dengan v2 yang sudah lolos AA. Klik langsung di browser tetap belum
dijalankan di sesi Android ini (browser desktop tidak terpasang); mockup
ditampilkan lewat pratinjau chat untuk dicoba user.

## 8. Revisi v2.2: gizmo pindah/putar/skala dan impor material

Sesuai tiga gambar referensi user (panah sumbu geser, cincin sumbu putar,
kubus ujung sumbu skala dengan kubus kuning di tengah) dan permintaan
impor material/texture:

- **Gizmo viewport interaktif** (`#gizmoSvg`, digenerate `buildGizmo()`):
  mode Pindah menggambar 3 panah sumbu berwarna (X merah, Y hijau,
  Z biru), mode Putar menggambar 3 cincin elips berwarna di atas cincin
  abu penuh, mode Skala menggambar garis sumbu dengan kubus di ujungnya
  plus kubus kuning tengah untuk skala semua sumbu. Pegangan bisa diseret
  (pointer events): geser memproyeksikan delta layar ke vektor sumbu
  pandangan aktif, putar memakai delta sudut di sekitar pusat, skala
  memakai proyeksi sepanjang sumbu relatif terhadap panjang panah.
  Pegangan juga elemen fokus (role slider) dengan tombol panah keyboard
  sebagai jalur aksesibilitas, dan ring fokus terlihat. Gizmo hanya tampil
  untuk bentuk manual terpilih; mengaktifkan gizmo dari Quad otomatis
  berpindah ke Iso agar proyeksi sumbu masuk akal. Pusat gizmo jatuh di
  pusat viewport, yang sama dengan pusat gambar render persegi yang
  di-contain engine.
- **Skala menjadi per sumbu** (`scale: {x, y, z}` menggantikan skalar):
  panel Bentuk menampilkan Skala X/Y/Z, kode men-generate
  `scale(sx, sy, sz)`, gizmo kubus kuning mengubah ketiganya sekaligus.
- **Impor model** (.glb/.obj/.stl): berkas dibaca di browser, disimpan di
  `assetStore` memori, disisipkan ke sesi WASM lewat `insertAsset`
  sebelum setiap eval manual, dan menjadi part `load("key")` yang bisa
  ditransformasi, dioperatori, dan diekspor bersama bentuk lain. Material
  bawaan berkas dipertahankan secara default (checkbox di panel properti
  untuk menimpanya dengan material PBR).
- **Impor tekstur gambar** (png/jpg/webp): jujur dibatasi. Engine Sculta
  tidak mendukung gambar tekstur per permukaan pada `mat(...)`, jadi
  gambar hanya dipakai sebagai warna rata-rata piksel terlihat dan alpha
  rata-rata bila tembus pandang. UI menyatakan batas ini langsung di
  bawah kontrolnya, bukan mengklaim tekstur permukaan.
- **Impor material JSON**: field yang dikenal divalidasi dan di-clamp
  (color array 0-1 atau 0-255 atau hex, metallic, roughness, alpha,
  transmission, ior, emissive, emissive_strength, double_sided), field
  tak dikenal diabaikan dan dilaporkan. Material saat ini juga bisa
  disimpan sebagai preset kustom untuk sesi berjalan.

Alasan keputusan v2.2 (R-31):
- Gizmo digambar sebagai overlay SVG 2D di atas PNG engine: PNG studio tetap satu-satunya sumber gambar model, gizmo tidak berpura-pura menjadi viewport 3D real-time.
- Pusat gizmo di tengah viewport: render persegi yang di-contain selalu berpusat di sana, jadi pegangan berlabuh pada asal model untuk pandangan tunggal.
- Drag memproyeksikan delta layar ke vektor sumbu pandangan: terasa benar di Iso tanpa memerlukan kamera 3D kedua di prototipe.
- Import tekstur dibatasi ke warna rata-rata dengan pernyataan eksplisit: mengklaim tekstur permukaan akan melanggar bukti (engine memang tidak punya jalur itu).
- Asset impor disisipkan ulang sebelum tiap eval manual: reset sesi untuk scene deklaratif penuh akan menghapus asset, jadi penyisipan ulang menjaga `load()` tetap bekerja setelah slider digeser.

Catatan batas jujur: gizmo adalah overlay 2D di atas render statis, bukan
manipulator 3D real-time; drag memperbarui state dan me-render ulang
setelah jeda debounce, bukan per frame. Proyeksi sumbu untuk pandangan
selain Iso/Front/Top memakai vektor cadangan untuk sumbu yang menunjuk ke
penonton. Verifikasi v2.2: `node --check` lolos, audit ID bersih, dan di
Node jalur `insertAsset` + `load()` + transformasi + skala per sumbu
diuji terhadap GLB hasil engine sendiri (lihat laporan sesi).

## 9. v3: layout Blender desktop penuh, skill dibundel, scaffold Tauri

User menyetujui "buatkan seperti itu" dengan dua syarat: skill yang kita
buat dimasukkan ke dalam APK, dan UI dirombak lagi. Arah rombakan dipilih
lewat satu pertanyaan penentu: **Blender desktop penuh** yang diadaptasi
ke sentuh. Frontend final bukan lagi `prototype/v2/` (disimpan sebagai
riwayat), melainkan `ui/` yang sama yang dibundel Tauri.

Anatomi Blender desktop yang dipetakan satu per satu:
- **Header atas**: menu Berkas sungguhan (contoh skrip, impor model,
  ekspor cepat), nama berkas, tab workspace Model/Kode/Skill ala tab
  workspace Blender, pilihan contoh, dan tombol Eval sebagai aksi utama.
- **Tool shelf kiri**: sama seperti v2 (Kode, jalan pintas bentuk,
  Bevel, Potong).
- **Header viewport**: strip di atas viewport berisi mode gizmo
  Pindah/Putar/Skala dan tombol Panel, meniru header 3D viewport Blender.
- **Outliner**: kotak tersendiri di atas kolom kanan berisi daftar part
  per scene (bisa diklik untuk memilih bentuk manual), menggantikan tab
  Parts lama.
- **Properties**: rel tab vertikal di kiri area properties (Bentuk,
  Material, Kode, Export, Skill, MCP) seperti ikon tab Properties
  Blender. Material dipisah menjadi tabnya sendiri sesuai anatomi Blender.
- **Timeline sesi**: strip penuh di bawah viewport berisi titik
  checkpoint sesi (bisa diklik untuk rollback), meniru timeline Blender
  tetapi isinya revisi transaksi engine, bukan frame animasi, karena
  Sculta tidak punya timeline animasi.
- **Status bar**: tetap penuh di paling bawah (WT, verts/faces/parts,
  rev, ms).

Di portrait, kolom kanan menjadi lembar bawah dengan urutan yang sama
(outliner di atas properties), workspace dan pemilih contoh disembunyikan
karena contoh tetap terjangkau dari menu Berkas. Di landscape panel
default tertutup seperti v2.2 dan dibuka sebagai drawer lewat tombol
Panel di header viewport.

**Skill di dalam APK**: seluruh folder skill `sculta-indonesia-modeling`
(SKILL.md, README, references 01-07, template generator dan builder,
scripts/check-glb.mjs) disalin ke `ui/skill/` sebagai aset aplikasi. Tab
Skill memuatnya lewat fetch relatif dan me-render Markdown secara lokal
tanpa dependensi, template .mjs ditampilkan sebagai kode dengan tombol
unduh berkas asli. Skill tidak dijalankan di HP (generatornya butuh Node
dan engine desktop); yang dibundel adalah pengetahuan dan templatnya
sebagai referensi offline di dalam aplikasi, dinyatakan begitu di UI.

**Scaffold build**: `src-tauri/` berisi proyek Tauri v2 berbahasa Rust
(`Cargo.toml`, `build.rs`, `src/main.rs`, `src/lib.rs` dengan satu
perintah `app_info`, `tauri.conf.json` dengan frontendDist `../ui`, dan
ikon placeholder hasil generate). Workflow
`.github/workflows/build-android.yml` menjalankan smoke test Node
(`tests/smoke.mjs` melawan WASM di `ui/`), menyiapkan Java 17, Android
SDK, NDK 26, target Rust Android, Tauri CLI v2, menjalankan
`cargo tauri android init --ci` (proyek Android hasil generate tidak
dikomit, lihat `.gitignore`), membangun APK arm64, dan mengunggah artifact.
Coding proyek dilakukan di folder ini; kompilasi APK seluruhnya di
GitHub Actions. Folder ini siap didorong sebagai root repo GitHub.

Verifikasi v3: `node --check ui/app.js` lolos; `node tests/smoke.mjs`
lolos (engine mengeval skrip strict dan menghasilkan PNG 10.548 byte dan
GLB 21.072 byte dari aset `ui/`); audit silang HTML/JS bersih (6 panel,
3 workspace, semua ID cocok termasuk syncInfo yang dipulihkan ke bawah
outliner); struktur HTML seimbang menurut parser. Kompilasi Rust dan
klik browser belum bisa dilakukan di lingkungan coding ini (tidak ada
cargo, Android SDK, atau browser desktop terpasang), jadi APK pertama
divalidasi oleh run workflow pertama di GitHub dan UI dipratinjau lewat
chat untuk dicoba user.

## 10. Perbaikan v3.1: panel bisa ditutup lagi, tampilan lebih bersih

Dua keluhan user setelah mencoba v3, diperbaiki bersama:

1. **Mode, Skill, dan Kode tidak bisa ditutup lagi.** Dua akar masalah:
   pertama, strip header viewport (berisi tombol Panel dan mode gizmo)
   hasil restrukturisasi v3 mendarat di dalam div viewport yang
   `overflow: hidden`, sehingga tombol Panel terpotong dan tidak bisa
   diklik sama sekali. Kedua, tombol workspace Model/Kode/Skill dan tab
   properties selalu membuka panel tanpa jalur menutup, dan tombol Panel
   di ujung kanan header viewport tertutup drawer landscape yang sedang
   terbuka. Perbaikan: header viewport dipindah menjadi anak langsung
   section viewport di luar div viewport; tombol Panel dipindah ke sisi
   kiri strip tersebut sehingga tidak pernah tertutup drawer; klik tab
   properties atau workspace yang sedang aktif sekarang menutup panel
   (dengan pengelolaan `currentPanel` dan pengembalian fokus ke tombol
   Panel), di samping tombol silang dan Escape yang sudah ada.
2. **Tampilan masih kotor.** Pembersihan visual tanpa mengubah anatomi
   Blender: satu tangga permukaan abu untuk header, panel, timeline, dan
   status bar dengan pemisah halus menggantikan puluhan border hitam
   pekat; sudut elemen diseragamkan 6px; kotak kosong dashed diganti
   teks polos; fieldset dan input memakai satu warna latar yang sama;
   kontrol ganda dihapus (pemilih contoh di header dihapus karena menu
   Berkas sudah menyediakannya, kini menu memanggil `loadSample`
   langsung); catatan pendamping halaman mockup diringkas dari belasan
   butir menjadi lima butir agar halaman presentasi ikut bersih.

Verifikasi v3.1: parser HTML membuktikan header viewport sekarang anak
section viewport (bukan div viewport); `node --check` dan smoke test
engine lolos; audit ID bersih dengan tepat satu tombol Panel; pasangan
kontras palet bersih lolos AA (teks redup 6,68:1, teks utama 12,54:1).
Klik langsung tetap belum dijalankan di sesi ini karena browser desktop
tidak terpasang; pratinjau chat adalah jalur ujinya.

## 11. v3.2: layer dan live modeling oleh agent lewat MCP

1. **Layer** (pengorganisasian ala collection Blender, hidup di state
   aplikasi karena engine Sculta tidak mengenal layer): outliner
   berkelompok per layer dengan header berisi buka/tutup kelompok, titik
   warna, nama sebagai pemilih layer aktif, mata visibilitas, dan kunci.
   Tombol + Layer menambah layer, baris aksi layer aktif menyediakan
   ganti nama inline dan hapus (part di dalamnya berpindah ke layer
   tersisa). Tiap part juga punya mata sendiri. Part dari layer
   tersembunyi atau yang tersembunyi sendiri difilter dari
   `generateSceneCode`, jadi tidak ikut render dan export, dan keadaan
   ini dinyatakan di outliner. Part di layer terkunci tidak bisa diedit
   (semua fieldset properti dan gizmo dinonaktifkan, catatan kunci
   ditampilkan). Bentuk baru dan model impor masuk ke layer aktif, dan
   editor bentuk punya pemilih layer untuk memindahkan part.
   Snapshot undo ikut menyimpan layer.
2. **Live modeling oleh agent**: satu implementasi tool
   (`runMcpTool` di `ui/app.js`) dipakai tiga jalur: API
   `window.ScultaLive` di konteks halaman, tombol simulasi agent di tab
   MCP, dan handler event Tauri `mcp://tool-call` di APK final. Di APK,
   `src-tauri/src/mcp_server.rs` adalah server HTTP localhost (std saja,
   token wajib lewat header `x-sculta-token`, hanya bind 127.0.0.1,
   default mati) yang mengimplementasikan initialize, ping, tools/list,
   dan tools/call untuk empat tool upstream, meneruskan panggilan ke
   frontend dan menunggu jawaban `mcp_respond` dengan timeout 25 detik.
   Di prototipe browser socket tidak bisa dibuka, jadi tombol server di
   tab MCP menyatakan itu dengan jujur dan mengarahkan ke Live Bridge
   yang memang aktif. Setiap aktivitas agent dicatat di log live tab MCP
   dan disiarkan ke subscriber Live Bridge.
   Batas jujur yang dinyatakan di UI: export lewat bridge mengunduh
   berkas di perangkat dan melaporkan ukurannya; penulisan ke jalur
   arbitrary agent menunggu plugin fs Tauri.

Verifikasi v3.2: `node --check` dan smoke test engine lolos; audit ID
bersih untuk semua kontrol layer dan MCP baru; kurung Rust seimbang dan
`tauri.conf.json` valid (`withGlobalTauri` diaktifkan agar frontend
statis tanpa bundler bisa memakai API Tauri). Kompilasi Rust tetap
divalidasi oleh run workflow pertama di GitHub Actions karena lingkungan
coding ini tidak punya cargo.

## 12. Export FBX dan panduan klien MCP

- **FBX**: engine tidak punya exporter FBX, jadi `ui/fbx.mjs` adalah
  porting penulis FBX binary 7.4 dari skrip desktop
  `konversi-kos-fbx.mjs` ke JavaScript browser murni (DataView dan
  TextEncoder, array ditulis mentah tanpa zlib). Perbedaan dari skrip
  asal: input dan output berupa byte di memori, mesh multi-primitive
  dan material default ditangani, node bermatriks didekomposisi menjadi
  TRS, dan satuan sentimeter dipertahankan. Tombol Export sekarang
  berjajar .glb, .step, .3mf, .stl, .fbx, .obj, .svg, .png; OBJ tetap
  diekspor langsung dari engine. Smoke test CI ikut mengonversi GLB
  contoh menjadi FBX dan memvalidasi magic serta versi 7400. Dua bug
  nyata tertangkap smoke test saat porting: indeks accessor 0 yang
  falsy pada cek POSITION, dan properti FileId bertipe R yang belum
  ditangani writer.
- **Cara pakai MCP lokal APK di klien lain** (ringkasan, versi lengkap di
  README): hidupkan server dari tab MCP dengan token, jaga aplikasi tetap
  di foreground, lalu hubungkan klien ke
  `http://127.0.0.1:38471/mcp` dengan header `x-sculta-token`. Claude Code
  lewat `claude mcp add --transport http ... --header ...` (header
  setelah URL) atau entri JSON bertipe http. Claude Desktop lewat
  jembatan `mcp-remote` di `claude_desktop_config.json` karena entri
  url langsung tidak konsisten antar versi, lalu restart penuh. VS Code
  lewat `.vscode/mcp.json` format servers (lama) atau `.mcp.json`
  portabel format mcpServers (baru). Agent di laptop perlu
  `adb forward tcp:38471 tcp:38471` karena server hanya bind localhost
  di HP; agent di Termux HP yang sama terhubung langsung.

## 13. Panduan MCP di dalam APK dan signing CI

- Tab MCP sekarang memuat panduan lengkap di dalam aplikasi: langkah
  menghidupkan server, jembatan `adb forward` untuk agent di laptop,
  blok konfigurasi per klien (Claude Code dengan perintah
  `claude mcp add --transport http` dan header setelah URL, Claude
  Desktop dan klien stdio-only lewat jembatan mcp-remote, VS Code format
  servers dan format portabel mcpServers, Cursor dan klien HTTP lain),
  prompt uji, dan troubleshooting 401/refused/timeout. Snippet konfigurasi
  utama diperbaiki memakai `"type": "http"` sesuai syarat Claude Code.
- Build release ditandatangani: workflow membuat keystore PKCS12 sekali
  dengan keytool (alias `sculta`, password yang diminta pemilik proyek),
  menyimpannya di cache GitHub Actions berkunci tetap agar sertifikat
  stabil antar-build, menulis `keystore.properties` dan env
  `ANDROID_KEYSTORE_*` setelah init Android, membangun dengan
  `--apk --target aarch64`, lalu memastikan hasil akhir tertanda tangan
  dengan `apksigner verify` (menandatangani manual lewat zipalign dan
  apksigner bila template menghasilkan APK unsigned). Ikon aplikasi
  tidak berubah dari placeholder yang sama.
