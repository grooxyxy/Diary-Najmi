# Sculta Studio (Android)

Workspace pemodelan 3D untuk HP berbasis engine Rust **Sculta**: tambah dan
atur bentuk tanpa kode (kode Sculta-Pipe digenerate dari panel), gizmo
Pindah/Putaran/Skala di viewport, material PBR, impor model dan material,
export GLB/STEP/3MF/STL/OBJ/SVG/PNG, dan skill Sculta Indonesia yang
dibundel di dalam aplikasi.

Arsitektur:

- `ui/` adalah frontend statis (HTML/CSS/JS) yang menjadi isi WebView APK.
  Engine berjalan dari `ui/sculta.wasm` plus `ui/sculta-edge.mjs` (salinan
  lokal paket npm `sculta-3d` v0.4.6).
- `ui/skill/` adalah salinan skill `sculta-indonesia-modeling` yang kita
  buat (SKILL.md, references 01 sampai 07, template generator dan builder,
  pemeriksa GLB). Tab Skill di aplikasi membacanya offline dari aset ini.
- `src-tauri/` adalah shell Tauri v2 berbahasa Rust. Aplikasi Android
  dihasilkan dari sini, bukan Kotlin tulisan tangan.
- `prototype/v2/` adalah mockup pengembangan sebelumnya, disimpan sebagai
  riwayat desain. Yang dikirim ke APK adalah `ui/`.
- `DESAIN.md` mencatat keputusan desain dan alasan tiap revisi UI.

## Build APK lewat GitHub Actions

1. Jadikan folder ini root repo GitHub, lalu push ke branch `main`.
2. Workflow `.github/workflows/build-android.yml` jalan otomatis saat ada
   perubahan di `ui/`, `src-tauri/`, atau `tests/`, dan bisa juga dijalankan
   manual dari tab Actions (workflow_dispatch).
3. Workflow menjalankan smoke test engine dulu (`node tests/smoke.mjs`),
   lalu menyiapkan Java 17, Android SDK dan NDK 26, target Rust Android,
   Tauri CLI v2, menginit proyek Android hasil generate, membangun APK
   arm64 (`cargo tauri android build --target aarch64`), dan mengunggah
   `.apk` sebagai artifact bernama `sculta-studio-apk`.
4. Unduh artifact dari halaman run workflow, lalu pasang APK di HP
   (sideload). APK ditandatangani dengan keystore signing CI (alias
   `sculta`, dibuat sekali oleh keytool pada run pertama lalu disimpan di
   cache GitHub Actions agar tanda tangannya stabil antar-build, dan
   diverifikasi dengan `apksigner verify` di dalam workflow). Password
   signing saat ini tertulis eksplisit di workflow sesuai permintaan
   pemilik proyek: anggap ini kredensial pribadi dan jangan jadikan repo
   publik tanpa memutar keystore. Untuk rilis Play Store perlu keystore
   rilis tersendiri lewat Secrets dan identifier aplikasi final.

Catatan jujur: scaffold ini ditulis di lingkungan tanpa `cargo` dan tanpa
Android SDK, jadi kompilasi pertamanya memang terjadi di GitHub Actions.
Bila run pertama gagal pada langkah init atau build, lognya menunjukkan
langkah mana yang perlu disesuaikan (biasanya penyesuaian kecil pada
perintah Tauri CLI), bukan pada ide aplikasinya.

## Pratinjau frontend tanpa APK

Frontend bisa dibuka langsung lewat server statis, misalnya:

```sh
python3 -m http.server 8000 --directory ui
```

Lalu buka http://localhost:8000 di browser. Fetch untuk `sculta.wasm` dan
dokumen skill butuh origin http, jadi membuka `ui/index.html` lewat
file:// akan menampilkan keadaan error yang jujur, bukan layar kosong.

## Live modeling oleh agent (MCP)

Tab MCP menjalankan jalur tool yang sama di semua lingkungan:
`eval`, `inspect`, `tx`, dan `export` persis seperti MCP upstream Sculta,
tetapi dieksekusi ke sesi yang sedang tampil di viewport, jadi edit agent
langsung terlihat di layar.

- Di APK final, backend Rust di `src-tauri/src/mcp_server.rs` membuka
  server HTTP di `127.0.0.1:38471` dengan token wajib (header
  `x-sculta-token`). Setiap `tools/call` diteruskan ke frontend lewat
  event Tauri `mcp://tool-call`, frontend menjalankan tool itu ke engine
  WASM, lalu menjawab lewat perintah `mcp_respond`. Tombol server di tab
  MCP memanggil `mcp_start` dan `mcp_stop`.
- Di prototipe browser, socket tidak bisa dibuka dari halaman. Jalur yang
  sama tetap bisa dicoba lewat `window.ScultaLive.eval(...)` dari konsol
  halaman dan lewat tombol simulasi agent di tab MCP, yang memanggil
  fungsi tool yang persis sama dengan yang dipakai jembatan Tauri.
- Tool `export` lewat bridge mengunduh berkas di perangkat dan melaporkan
  nama serta ukuran berkasnya ke agent. Menulis berkas ke jalur arbitrary
  milik agent adalah pekerjaan plugin fs Tauri pada tahap berikutnya.

Layer dikelola di state aplikasi (outliner berkelompok per layer):
part di layer tersembunyi atau part yang tersembunyi sendiri tidak ikut
digenerate, dirender, atau diekspor; part di layer terkunci tidak bisa
diubah pengaturannya dan gizmonya disembunyikan. Engine Sculta sendiri
tidak mengenal layer, jadi pengelompokan ini hidup di lapisan aplikasi.

## Cara menghubungkan MCP APK ke Claude dan klien lain

1. Di aplikasi, buka tab MCP, tekan **Buat token** (atau isi token sendiri),
   lalu **Hidupkan server MCP APK**. Status harus berbunyi berjalan di
   `127.0.0.1:38471`. Jaga aplikasi tetap di foreground selama agent bekerja.
2. Jangkauan localhost: agent di HP yang sama (Termux) terhubung langsung.
   Agent di laptop perlu meneruskan port lewat USB dulu:
   `adb forward tcp:38471 tcp:38471`, setelah itu URL laptop yang sama persis
   bisa dipakai. Server sengaja hanya bind localhost di HP, jadi IP LAN HP
   tidak akan menjawab.
3. Tambahkan server ke klien dengan URL `http://127.0.0.1:38471/mcp` dan
   header `x-sculta-token: TOKENMU`:
   - **Claude Code** (terminal):
     `claude mcp add --transport http sculta-phone http://127.0.0.1:38471/mcp --header "x-sculta-token: TOKENMU"`
     lalu cek dengan `claude mcp list` dan `/mcp` di dalam sesi. Flag
     `--header` harus setelah URL. Alternatif JSON `.mcp.json` memakai
     entri bertipe http lengkap dengan url dan headers.
   - **Claude Desktop**: entri url langsung tidak konsisten antar versi,
     jalur yang aman adalah jembatan stdio `mcp-remote` di
     `claude_desktop_config.json` (command `npx`, args `-y mcp-remote
     http://127.0.0.1:38471/mcp --header x-sculta-token:${SCULTA_TOKEN}`,
     token di env). Setelah mengubah config, keluar penuh dari Claude
     Desktop lalu buka lagi. Connector awan Claude tidak bisa menjangkau
     localhost HP.
   - **VS Code**: format editor lama di `.vscode/mcp.json` memakai kunci
     `servers` dengan type http, url, dan headers. Format portabel baru di
     `.mcp.json` root workspace atau `~/.copilot/mcp-config.json` memakai
     kunci `mcpServers` dengan field yang sama.
   - **Cursor dan klien lain**: umumnya `mcpServers` berisi url dan headers
     untuk server HTTP. Klien yang hanya mendukung stdio memakai pola
     jembatan `mcp-remote` yang sama seperti Claude Desktop.
4. Uji dengan prompt seperti: "pakai tool sculta-phone untuk membuat gear
   kuningan dan torus kaca dengan eval, lalu inspect dan export PNG".
   Perubahan harus terlihat langsung di viewport, dan aktivitasnya
   tercatat di log live tab MCP.
5. Troubleshooting: 401 berarti token salah atau server belum direstart
   setelah token diganti; connection refused berarti server belum hidup,
   `adb forward` belum dibuat, atau aplikasi tertutup; timeout biasanya
   aplikasi pindah ke background. Matikan server setelah selesai, karena
   token MCP setara izin menjalankan kode.

## Identifier dan ikon

Identifier saat ini `com.sculta.studio` adalah placeholder. Ganti di
`src-tauri/tauri.conf.json` sebelum rilis publik. Ikon di
`src-tauri/icons/icon.png` juga placeholder hasil generate skrip (kotak
oranye motif seleksi di atas latar gelap), silakan diganti dengan ikon
final sebelum distribusi.

## Lisensi

Engine Sculta berlisensi GPL-3.0-or-later. APK untuk sideload pribadi
tidak bermasalah; distribusi publik wajib menyertakan source sesuai GPL.
