# Skill: Sculta Indonesia Modeling

Skill agent (format OpenCode/Claude-compatible) untuk membuat model
arsitektur Indonesia dengan mesin Sculta lokal di proyek ini: kos, warung
Madura, warung Padang, rumah tinggal, dapur interior, minimarket/Indomaret,
rumah warga, dan kampung/gang. Khusus bangunan & interior — karakter tidak
termasuk.

Skill ini **bukan** dokumentasi engine. Dokumen bahasa Sculta-Pipe resmi
tetap di paket `sculta-3d` (`SKILL.md`/`AGENTS.md` di folder paketnya);
skill ini menambahkan konvensi proyek: pola generator JS, anatomi bangunan
Indonesia, rumus koordinat/atap/tangga, gerbang QA, dan katalog model yang
sudah ada sebagai acuan meniru.

## Isi paket

```
sculta-indonesia-modeling/
├── SKILL.md                              # inti: aturan wajib + loop kerja + routing
├── README.md                             # file ini
├── references/
│   ├── 01-workflow.md                    # alur lengkap: inspeksi → denah → generator → QA → doc
│   ├── 02-sculta-language.md             # cheat sheet bahasa Sculta-Pipe yang dipakai
│   ├── 03-generator-pattern.md           # 4 varian generator + ekor validasi/ekspor
│   ├── 04-indonesian-building-recipes.md # anatomi per tipe (kos, rumah, warung, Indomaret, dapur, kampung, prop)
│   ├── 05-coordinate-and-layout.md       # datum, fasad berlubang, tangga, atap pelana & bagonjong, gabungan, kampung
│   ├── 06-qa-and-troubleshooting.md      # gerbang terima + katalog error & cacat visual nyata
│   └── 07-project-catalog.md             # inventaris model proyek ini + file utilitas bersama
├── assets/templates/
│   ├── generator-template.mjs            # generator standalone runnable (salin ke root sculta/)
│   └── builder-template.mjs              # modul builder untuk bangunan yang akan digabung
└── scripts/
    └── check-glb.mjs                     # audit GLB tanpa engine
```

## Pasang sebagai skill agent

Salin **folder** `sculta-indonesia-modeling/` (bukan hanya `SKILL.md`) ke
folder skills agent Anda, misalnya OpenCode:

```sh
# dari root proyek (folder ini ada di sculta/skill/)
cp -r sculta/skill/sculta-indonesia-modeling ~/.config/opencode/skills/
# dan di path di atas $HOME Anda: ~/.config/opencode/skills/sculta-indonesia-modeling/
```

Jalankan ulang sesi agent setelah memasang agar skill terdeteksi. Nama
folder harus sama dengan `name:` di frontmatter `SKILL.md`
(`sculta-indonesia-modeling`).

Dari zip: ekstrak, lalu salin folder hasil ekstraknya ke folder skills.
Struktur zip sengaja satu folder teratas bernama skill, jadi:

```sh
cp -r sculta-indonesia-modeling ~/.config/opencode/skills/
```

## Prasyarat di mesin ini

- Node dan paket lokal `sculta-3d@0.4.6` di `sculta/node_modules/`
  (sudah terpasang; jangan unduh/instal ulang tanpa izin).
- Di Android/Termux pakai `node` langsung atau wrapper `sculta/sculta.sh`
  — shebang `#!/usr/bin/env node` bawaan paket tidak tersedia.
- FBX opsional memakai konverter proyek `sculta/konversi-kos-fbx.mjs`.

## Cara pakai cepat

1. Salin `assets/templates/generator-template.mjs` ke root `sculta/`
   (sejajar `node_modules/`), ganti `ROOT`, `output`, palet, dan isinya.
2. Jalankan: `node sculta/buat-<model>.mjs`
3. Baca render iso/depan/quad yang dihasilkan; perbaiki di generator.
4. Untuk bangunan yang akan digabung ke lokasi lain, mulai dari
   `assets/templates/builder-template.mjs` (varian B), bukan standalone.
5. Audit GLB kapan pun: `node scripts/check-glb.mjs <model.glb>`
   (path skrip relatif terhadap folder skill ini).

## Versi

- Paket skill: 1.1 (disusun dari model Kos Melati, Warung Madura,
  Warung Padang, Rumah Makan Padang Sari Minang,
  gabungan Kos+Warung+Indomaret+Rumah Warga, Kampung Melati,
  Rumah Indonesia, Dapur Indonesia per Des 2026).
- Engine target: Sculta `sculta-3d@0.4.6` (WASM lokal proyek).
