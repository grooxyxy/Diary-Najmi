// ============================================================================
// props-masak.js — PROPS MEMASAK untuk Episode 02 Scene 04 "Memasak di Tepi
// Sungai" (Diary Najmi). Kompor portable + wajan ber-isi + perkakas +
// bahan + botol + piring/mangkuk + alas piknik + tas masak + MEJA MASAK.
//
// Setiap builder mengembalikan THREE.Group, origin y=0 di alas,
// menghadap +z, skala meter dunia nyata. HANYA MeshStandardMaterial
// (converter Sakura mengubah ke Toon) — KECUALI mesh makanan yang
// ditandai userData.keepPBR (lihat markPBR): dilewati konversi Sakura,
// tetap PBR supaya makanan terbaca realistis di dunia toon
// ("makanan anime"). TANPA CanvasTexture — detail hanya lewat geometri.
// Part statis se-material digabung via mergeParts (bake/trs dari
// './vendor/sakura/src/core/util.js').
// Budget tiap item: MAKSIMAL 6.000 tris (terukur di log render test;
// butir nasi InstancedMesh terhitung 1 geometri saja).
//
// API interaktif (disimpan di group.userData):
//   buildKomporPortable().userData.setFlame(true|false) — nyala/matikan api
//   buildWajan().userData.setState('minyak'|'bawang'|'telur'|
//       'nasi-putih'|'nasi-goreng'|'kosong') — ganti isi wajan
//   buildWajan().userData.setSteam(true|false) — nyala/matikan uap wajan
//       (default tampil saat ada isi, mati saat 'kosong')
//   buildPiringNasiGoreng().userData.setSteam(true|false) — nyala/matikan uap
//   buildMejaMasak().userData.topY = 0.85 — permukaan meja (y atas)
//   MEJA_MASAK_LAYOUT — koordinat resmi isi meja (lokal + world)
// Subgroup isi wajan bernama 'minyak' | 'bawang' | 'telur' |
// 'nasi-putih' | 'nasi-goreng'; api kompor bernama 'api'; uap piring
// bernama 'uap' — semuanya bisa di-show/hide langsung bila perlu.
//
// Standalone: TIDAK dipakai index.html (parent yang menaruhnya di scene).
// ============================================================================
import * as THREE from 'three';
import { bake, trs, rngKit } from './vendor/sakura/src/core/util.js';

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });

// ---------- mesh helpers (pola props-alat.js) ----------
function box(w, h, d, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}
function cyl(rt, rb, h, seg, mat) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}
function sph(r, mat, ws = 10, hs = 8) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}
function put(m, x, y, z, rx = 0, ry = 0, rz = 0) {
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m;
}
/** Gabung daftar {geometry, matrix} jadi SATU mesh (mergeGeometries). */
function mergeParts(list, mat, parent, noShadow = false) {
  if (!list.length) return null;
  const m = new THREE.Mesh(bake(list), mat);
  m.castShadow = !noShadow; m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Tandai semua mesh di bawah obj sebagai MAKANAN PBR: converter Sakura
 *  (style-sakura.js) MELEWATI mesh dengan userData.keepPBR === true —
 *  tetap MeshStandardMaterial (gradasi halus + specular), tanpa toon,
 *  tanpa outline. HANYA untuk makanan (isi wajan, butir nasi, telur,
 *  bawang potong, minyak, isi mangkuk/piring, uap) — wajan, kompor,
 *  meja, botol, talenan TETAP toon. */
function markPBR(obj) {
  if (!obj) return obj;
  obj.traverse((o) => { if (o.isMesh) o.userData.keepPBR = true; });
  return obj;
}

// ---------- material kit (semua MeshStandardMaterial) ----------
const M = {
  panBlack: std({ color: 0x232323, roughness: 0.55, metalness: 0.2 }),
  steel: std({ color: 0xb8bcc0, roughness: 0.35, metalness: 0.65 }),
  steelDark: std({ color: 0x55595e, roughness: 0.45, metalness: 0.6 }),
  blade: std({ color: 0xd0d4d8, roughness: 0.25, metalness: 0.8 }),
  stoveSilver: std({ color: 0xc9ccd0, roughness: 0.35, metalness: 0.6 }),
  stoveTop: std({ color: 0x1e1e1e, roughness: 0.6, metalness: 0.3 }),
  knobRed: std({ color: 0xc0392b, roughness: 0.5 }),
  wood: std({ color: 0x8a6a42, roughness: 0.9 }),
  woodLight: std({ color: 0xa87c4f, roughness: 0.85 }),
  woodDark: std({ color: 0x5e4526, roughness: 0.95 }),
  handleDark: std({ color: 0x3a2a1a, roughness: 0.8 }),
  flameOrange: std({ color: 0xff7a1a, emissive: 0xff7a1a, emissiveIntensity: 2.2, roughness: 0.6, transparent: true, opacity: 0.92 }),
  flameYellow: std({ color: 0xffd23c, emissive: 0xffc21a, emissiveIntensity: 2.4, roughness: 0.6, transparent: true, opacity: 0.95 }),
  flameBlue: std({ color: 0x1e56c8, emissive: 0x2a6aff, emissiveIntensity: 1.5, roughness: 0.6, transparent: true, opacity: 0.88 }),
  // Gelembung minyak panas: bola kecil transparan kekuningan.
  bubble: std({ color: 0xffe9a8, roughness: 0.1, transparent: true, opacity: 0.55 }),
  // Uap wajan (lebih tebal dari uap piring — wajan sedang menggoreng).
  steamWok: std({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.32 }),
  oil: std({ color: 0xd8a018, roughness: 0.05, metalness: 0.1 }), // SANGAT mengkilap — kilau kena matahari
  onionWhite: std({ color: 0xf5f0e6, roughness: 0.7 }),
  onionRed: std({ color: 0x9e3a56, roughness: 0.65 }),
  onionRedLight: std({ color: 0xc05a78, roughness: 0.65 }),
  eggYellow: std({ color: 0xf2c230, roughness: 0.5 }),
  eggWhite: std({ color: 0xf7f3e8, roughness: 0.5 }),
  yolk: std({ color: 0xe8862a, roughness: 0.4 }),
  riceWhite: std({ color: 0xf8f5ec, roughness: 0.85 }),
  riceGrain: std({ color: 0xe6dcc0, roughness: 0.85 }),
  // Butir nasi instanced: warna ASLI dibawa instanceColor per butir,
  // jadi materialnya putih polos (pengali) — roughness yang menentukan
  // kilau: nasi putih agak mengkilap (0,5), nasi goreng berkecap (0,35).
  riceGrainPBR: std({ color: 0xffffff, roughness: 0.5 }),
  nasiGorengGrainPBR: std({ color: 0xffffff, roughness: 0.35 }),
  nasiGoreng: std({ color: 0xc98a3a, roughness: 0.8 }),
  nasiGorengDark: std({ color: 0xa86a28, roughness: 0.85 }),
  greenOnion: std({ color: 0x3f9e3a, roughness: 0.8 }),
  greenOnionPale: std({ color: 0xe8f0d8, roughness: 0.8 }),
  kecapDark: std({ color: 0x241610, roughness: 0.3 }),
  labelCream: std({ color: 0xf5ead0, roughness: 0.7 }),
  labelRed: std({ color: 0xc0392b, roughness: 0.6 }),
  capRed: std({ color: 0xb03024, roughness: 0.5 }),
  glassClear: std({ color: 0xf5e9c8, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.35 }),
  oilBottle: std({ color: 0xe8c33c, roughness: 0.15 }),
  capWhite: std({ color: 0xf5f5f0, roughness: 0.5 }),
  bowlWhite: std({ color: 0xf5f2ea, roughness: 0.35 }),
  bowlBlue: std({ color: 0x2a5a8a, roughness: 0.4 }),
  plateWhite: std({ color: 0xfafafa, roughness: 0.3 }),
  steam: std({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.45 }),
  salt: std({ color: 0xffffff, roughness: 0.6 }),
  pepper: std({ color: 0x1a1a1a, roughness: 0.6 }),
  matRed: std({ color: 0xc0392b, roughness: 0.9 }),
  matWhite: std({ color: 0xfafafa, roughness: 0.9 }),
  matEdge: std({ color: 0x8a2a20, roughness: 0.9 }),
  bagCanvas: std({ color: 0x6b5a3a, roughness: 1 }),
  bagDark: std({ color: 0x4a3d28, roughness: 1 }),
  bagStrap: std({ color: 0x3a2e1e, roughness: 1 }),
  garlicWhite: std({ color: 0xf5f0e0, roughness: 0.7 }),
  garlicGroove: std({ color: 0xd8cdb4, roughness: 0.8 }),
  garlicPale: std({ color: 0xf2e3b0, roughness: 0.6 }),
};

// ---------- potongan kecil isi wajan / nasi (dipakai ulang) ----------
// SEMUA helper di sini mengembalikan mesh MAKANAN PBR (markPBR) —
// dilewati konversi toon Sakura, tetap MeshStandardMaterial.

// Gumpalan orak-arik: icosahedron di-displace noise trig (fungsi posisi,
// jadi vertex duplikat di posisi sama bergeser sama — mesh tidak robek).
// Permukaan berbenjol, bukan bola mulus.
function lumpGeo(rad, seed) {
  const g = new THREE.IcosahedronGeometry(rad, 0); // detail 0 (20 tris) — cukup untuk gumpalan 2 cm; detail 1 bikin builder wajan > 6.000 tris
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 1 + 0.22 * Math.sin(x * 210 + seed) * Math.sin(y * 190 + seed * 1.7)
      + 0.12 * Math.sin(z * 260 + seed * 0.6);
    p.setXYZ(i, x * n, y * n, z * n);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

// Bawang iris: CINCIN tipis (torus pipih) ungu-merah / putih, rebah di
// minyak dengan miring acak — irisan TERBACA, bukan blob/kotak.
function bawangBits(parent, cx, cz, r, n) {
  const ringGeo = new THREE.TorusGeometry(0.011, 0.0028, 5, 10); // segmen rendah — cincin 11 mm, hemat tris
  const rng = rngKit(31);
  const whites = [], reds = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.7;
    const rr = r * (0.3 + 0.6 * ((i * 37 % 10) / 10));
    const m = trs(cx + Math.cos(a) * rr, 0.015, cz + Math.sin(a) * rr,
      Math.PI / 2 + (rng.next() - 0.5) * 0.5, 0, rng.next() * Math.PI * 2);
    (i % 2 ? reds : whites).push({ geometry: ringGeo, matrix: m });
  }
  markPBR(mergeParts(whites, M.onionWhite, parent, true));
  markPBR(mergeParts(reds, M.onionRed, parent, true));
}
// Telur orak-arik: gumpalan kuning BERBENJOL (lumpGeo) + sedikit putih.
function telurBits(parent, cx, cz, r, n, y = 0.016) {
  const rng = rngKit(41);
  const yellows = [], whites = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4;
    const rr = r * (0.3 + 0.6 * ((i * 53 % 10) / 10));
    const s = rng.range(0.8, 1.3);
    yellows.push({ geometry: lumpGeo(0.02, 100 + i), matrix: trs(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr, 0, rng.next() * Math.PI * 2, 0, s, s * 0.55, s) });
    if (i % 2 === 0) whites.push({ geometry: lumpGeo(0.011, 200 + i), matrix: trs(cx + Math.cos(a + 0.5) * rr * 0.8, y + 0.004, cz + Math.sin(a + 0.5) * rr * 0.8, 0, rng.next() * Math.PI * 2, 0, 1, 0.5, 1) });
  }
  markPBR(mergeParts(yellows, M.eggYellow, parent, true));
  markPBR(mergeParts(whites, M.eggWhite, parent, true));
}
// Daun bawang tabur: silinder kecil hijau tegak + 3 CINCIN hijau tipis
// (potongan melintang batang — lubang tengah terbaca).
function daunBawangBits(parent, cx, cz, r, n, y = 0.03) {
  const geo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.005, 8);
  const list = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 1.1;
    const rr = r * (0.25 + 0.65 * ((i * 29 % 10) / 10));
    list.push({ geometry: geo, matrix: trs(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr) });
  }
  markPBR(mergeParts(list, M.greenOnion, parent, true));
  const ringGeo = new THREE.TorusGeometry(0.005, 0.002, 5, 8);
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.6;
    rings.push({ geometry: ringGeo, matrix: trs(cx + Math.cos(a) * r * 0.5, y + 0.001, cz + Math.sin(a) * r * 0.5, Math.PI / 2, 0, 0) });
  }
  markPBR(mergeParts(rings, M.greenOnion, parent, true));
}

// Warna per butir nasi (instanceColor): putih = krem terang acak;
// nasi goreng = cokelat keemasan acak + ~12% butir gelap kena kecap.
function tintRiceWhite(col, rng) {
  col.setHSL(0.11 + rng.range(-0.01, 0.01), 0.28, rng.range(0.86, 0.94));
}
function tintNasiGoreng(col, rng) {
  if (rng.next() < 0.12) col.setHSL(0.07, 0.6, rng.range(0.24, 0.32));
  else col.setHSL(0.08 + rng.range(-0.01, 0.015), rng.range(0.5, 0.65), rng.range(0.42, 0.55));
}

// Butir nasi INSTANCED: satu geometri ellipsoid (~11x5 mm, sedikit
// dibesarkan supaya terbaca), ratusan instance — 1 draw call,
// geometri terhitung SEKALI di countTriangles. Sebaran deterministik
// di permukaan dome (mayoritas) + sedikit sebaran di lantai wajan
// (opts.spread, 0..1) supaya nasi di wajan tidak terlihat menara rapi.
function riceGrains(parent, { r, y, sy, count, mat, seed, spread = 0, tintFn }) {
  const geo = new THREE.SphereGeometry(1, 8, 6);
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const rng = rngKit(seed);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const a = rng.next() * Math.PI * 2;
    let rr, gy;
    if (i < count * (1 - spread)) {
      rr = r * Math.sqrt(rng.next()) * 0.96;
      gy = y + sy * r * Math.sqrt(Math.max(0, 1 - (rr / r) * (rr / r))) - 0.001 + rng.range(-0.0015, 0.0015);
    } else {
      rr = r * (0.55 + 0.45 * rng.next());
      gy = y + 0.002;
    }
    dummy.position.set(Math.cos(a) * rr, gy, Math.sin(a) * rr);
    dummy.rotation.set((rng.next() - 0.5) * 0.7, rng.next() * Math.PI * 2, (rng.next() - 0.5) * 0.7);
    const s = rng.range(0.85, 1.25);
    dummy.scale.set(0.0055 * s, 0.0026 * s, 0.0026 * s);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    tintFn(col, rng);
    inst.setColorAt(i, col);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.castShadow = true; inst.receiveShadow = true;
  inst.computeBoundingSphere();
  markPBR(inst);
  parent.add(inst);
  return inst;
}

// Gelembung minyak PANAS: bola kecil transparan kekuningan di permukaan
// minyak + cipratan halus di tepi. Deterministik (seed). Makanan PBR.
function oilBubbles(parent, n, seed, rMax = 0.09, y = 0.016) {
  const rng = rngKit(seed);
  const list = [];
  for (let i = 0; i < n; i++) {
    const a = rng.next() * Math.PI * 2;
    const rr = rMax * Math.sqrt(rng.next());
    const s = rng.range(0.004, 0.008);
    list.push({ geometry: new THREE.SphereGeometry(s, 6, 4), matrix: trs(Math.cos(a) * rr, y + rng.range(0, 0.002), Math.sin(a) * rr) });
  }
  for (let i = 0; i < 5; i++) {
    const a = rng.next() * Math.PI * 2;
    list.push({ geometry: new THREE.SphereGeometry(0.003, 5, 4), matrix: trs(Math.cos(a) * 0.108, y + 0.001, Math.sin(a) * 0.108) });
  }
  markPBR(mergeParts(list, M.bubble, parent, true));
}

// Gundukan nasi: dome pipih (massa nasi, warna sekeluarga dengan butir)
// + butir-butir instanced di atasnya. opts: { grainMat, tint, count,
// seed, spread }. Dome + butir = makanan PBR.
function nasiMound(parent, mat, r, y, sy = 0.38, opts = {}) {
  const mound = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 10), mat);
  mound.scale.set(1, sy, 1);
  put(mound, 0, y, 0);
  mound.castShadow = true; mound.receiveShadow = true;
  markPBR(mound);
  parent.add(mound);
  const o = {
    grainMat: M.riceGrainPBR, tint: tintRiceWhite,
    count: 200, seed: 11, spread: 0, ...opts,
  };
  riceGrains(parent, { r, y, sy, count: o.count, mat: o.grainMat, seed: o.seed, spread: o.spread, tintFn: o.tint });
}

// ============================================================================
// 1. KOMPOR PORTABLE — kotak 0,35 × 0,12 × 0,28 m + tungku bundar +
//    kenop + api. Tinggi total badan 0,12; puncak jeruji tungku y 0,161
//    (di sinilah alas wajan diletakkan — jeruji sengaja ditinggikan
//    supaya lidah api muat di celah tungku↔wajan tanpa menembus
//    mangkuk). Api default MENYALA.
//    group.userData.setFlame(true|false) — tampil/sembunyikan api.
//    Api juga subgroup bernama 'api' (group.getObjectByName('api')).
// ============================================================================
export function buildKomporPortable() {
  const g = new THREE.Group();

  // --- kaki (4) ---
  const feet = [];
  for (const [fx, fz] of [[-0.15, -0.11], [0.15, -0.11], [-0.15, 0.11], [0.15, 0.11]]) {
    feet.push({ geometry: new THREE.CylinderGeometry(0.012, 0.014, 0.015, 10), matrix: trs(fx, 0.0075, fz) });
  }
  mergeParts(feet, M.stoveTop, g);
  // --- badan perak (y 0,015–0,115) + pelat atas hitam ---
  const body = box(0.35, 0.10, 0.28, M.stoveSilver);
  put(body, 0, 0.065, 0); g.add(body);
  const top = box(0.34, 0.01, 0.27, M.stoveTop);
  put(top, 0, 0.12, 0); g.add(top);
  // --- garis sambungan tutup tabung gas (sisi kiri) ---
  const seam = box(0.002, 0.07, 0.20, M.steelDark);
  put(seam, -0.12, 0.065, 0); g.add(seam);

  // --- tungku: dudukan bundar + jeruji (puncak jeruji y 0,161) ---
  const burner = cyl(0.075, 0.075, 0.012, 20, M.steelDark);
  put(burner, 0, 0.13, 0); g.add(burner);
  const burnerInner = cyl(0.045, 0.045, 0.014, 16, M.stoveTop);
  put(burnerInner, 0, 0.131, 0); g.add(burnerInner);
  const grate = [];
  grate.push({ geometry: new THREE.TorusGeometry(0.085, 0.006, 6, 24), matrix: trs(0, 0.155, 0, Math.PI / 2, 0, 0) });
  grate.push({ geometry: new THREE.BoxGeometry(0.17, 0.006, 0.016), matrix: trs(0, 0.155, 0) });
  grate.push({ geometry: new THREE.BoxGeometry(0.016, 0.006, 0.17), matrix: trs(0, 0.155, 0) });
  mergeParts(grate, M.steelDark, g);

  // --- kenop merah di muka depan (+z) + garis penanda ---
  const knob = cyl(0.018, 0.018, 0.02, 14, M.knobRed);
  put(knob, 0.10, 0.065, 0.145, Math.PI / 2);
  g.add(knob);
  const knobMark = box(0.004, 0.012, 0.004, M.labelCream);
  put(knobMark, 0.10, 0.075, 0.156); g.add(knobMark);
  // --- tombol pemantik kecil (kiri kenop) ---
  const igniter = cyl(0.008, 0.008, 0.012, 10, M.steelDark);
  put(igniter, 0.055, 0.065, 0.143, Math.PI / 2);
  g.add(igniter);

  // --- API GAS: 8 lidah api biru-oranye menjilat dinding wajan.
  //     Revisi 29 Nov 2026 (koreksi Master): api lama (3 kerucut kuning
  //     r <= 0,034) jadi kuning-pucat setelah toon + tersembunyi di
  //     bawah wajan — wiring lama mengakalinya dengan scale XZ 5x yang
  //     justru terbaca seperti piring/cakram kuning di stills lama.
  //     Api baru: dasar BIRU (emissive 0x3a86ff) + ujung ORANYE
  //     (emissive 0xff7a1a), lidah miring ke luar supaya ujungnya
  //     menyembul DI LUAR bibir wajan (r 0,141) dan terbaca dari sudut
  //     samping TANPA scaling. Lidah PENDEK + TINGGI/MIRING ACAK
  //     (revisi cek visual: 10 lidah seragam h 0,07 terbaca seperti
  //     mahkota duri/es, bukan api). Emissive biru DIJINAKKAN (2,8 ->
  //     1,5, diffuse lebih pekat): emissive terlalu kuat justru
  //     ter-ACES jadi putih-biru pucat seperti es/tetes air — api
  //     harus BIRU JENUH, bukan putih. Ujung oranye DIPERBESAR supaya
  //     terbaca sebagai ujung api, bukan titik. Puncak lidah oranye
  //     y ~0,22 (bibir wajan 0,206 saat wajan di y 0,16) — lidah
  //     menyembul di tepi wajan. CATATAN UNTUK AGEN WIRING: JANGAN
  //     pakai widenFlame (scale 5x) pada api ini — api sudah terlihat
  //     apa adanya; di-scale justru jadi cakram raksasa.
  const flame = new THREE.Group();
  flame.name = 'api';
  const tiltQ = (a, tilt) => new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)), tilt); // miring ke luar (radial)
  // Kerucut: tempatkan dari TITIK DASAR sepanjang sumbu miring.
  const tongue = (geo, mat, a, baseR, baseY, h, tilt) => {
    const m = new THREE.Mesh(geo, mat);
    const ax = Math.sin(tilt), ay = Math.cos(tilt);
    m.position.set(Math.cos(a) * (baseR + ax * h / 2), baseY + ay * h / 2, Math.sin(a) * (baseR + ax * h / 2));
    m.quaternion.copy(tiltQ(a, tilt));
    m.castShadow = false; m.receiveShadow = false;
    return m;
  };
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    const bh = 0.04 + (i % 3) * 0.008;      // tinggi biru 0,04-0,056 (acak)
    const tilt = 0.35 + (i % 3) * 0.07;     // miring 0,35-0,49 rad (lebih tegak)
    flame.add(tongue(new THREE.ConeGeometry(0.014, bh, 8), M.flameBlue, a, 0.095, 0.13, bh, tilt));
    // Ujung oranye: mulai dari ujung biru, lebih gemuk supaya terbaca.
    const bx = 0.095 + Math.sin(tilt) * bh, by = 0.13 + Math.cos(tilt) * bh;
    flame.add(tongue(new THREE.ConeGeometry(0.012, 0.05, 8), M.flameOrange, a, bx, by, 0.05, tilt));
  }
  // Pusaran biru di tengah tungku (terlihat lewat celah jeruji).
  const coreBlue = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.04, 10), M.flameBlue);
  put(coreBlue, 0, 0.15, 0); coreBlue.castShadow = false; coreBlue.receiveShadow = false;
  flame.add(coreBlue);
  g.add(flame);

  g.userData.flame = flame;
  g.userData.setFlame = (on) => { flame.visible = !!on; };
  return g;
}

// ============================================================================
// 2. WAJAN — mangkuk hitam r ~0,14 (lathe, tebal dinding) + gagang
//    kayu panjang ke +z. Isi sebagai subgroup bernama yang bisa
//    di-show/hide per shot:
//      group.userData.setState('minyak'|'bawang'|'telur'|'nasi-putih'|
//                               'nasi-goreng'|'kosong')
//    Default: 'kosong'. Dipakai bersama kompor: letakkan wajan di
//    y = 0,16 (puncak jeruji kompor) — tinggi total kompor+wajan
//    ~0,21 m (bibir wajan) / ~0,22 m (puncak isi nasi).
//    Uap wajan: subgroup 'uap' + setSteam(true|false) — 4 wisps naik
//    dari isi, tampil saat ada isi, mati saat 'kosong'. State 'minyak'
//    (+ 'bawang') bergelembung — minyak panas.
// ============================================================================
export function buildWajan() {
  const g = new THREE.Group();

  // --- mangkuk: profil lathe luar-bawah -> bibir -> dalam-bawah ---
  const profile = [
    [0.001, 0], [0.07, 0], [0.105, 0.006], [0.13, 0.025], [0.14, 0.042],
    [0.141, 0.046], [0.136, 0.046], [0.132, 0.04], [0.11, 0.014],
    [0.05, 0.008], [0.001, 0.008],
  ].map((p) => new THREE.Vector2(p[0], p[1]));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(profile, 24), M.panBlack);
  bowl.castShadow = true; bowl.receiveShadow = true; g.add(bowl);

  // --- leher logam + gagang kayu ke +z (ujung z 0,38) ---
  const neck = box(0.03, 0.012, 0.05, M.steelDark);
  put(neck, 0, 0.032, 0.155); g.add(neck);
  const handle = box(0.024, 0.014, 0.20, M.woodDark);
  put(handle, 0, 0.032, 0.28); g.add(handle);
  const handleCap = cyl(0.013, 0.013, 0.004, 10, M.stoveTop);
  put(handleCap, 0, 0.032, 0.382, Math.PI / 2);
  g.add(handleCap);
  // --- 2 paku keling di dinding mangkuk ---
  const rivets = [];
  rivets.push({ geometry: new THREE.SphereGeometry(0.005, 8, 6), matrix: trs(-0.012, 0.032, 0.138) });
  rivets.push({ geometry: new THREE.SphereGeometry(0.005, 8, 6), matrix: trs(0.012, 0.032, 0.138) });
  mergeParts(rivets, M.steel, g, true);

  // --- ISI (subgroup per state, semua hidden kecuali yang aktif) ---
  const states = {};

  // minyak: lapisan mengkilap di dasar wajan + GELEMBUNG minyak panas
  // (bola kecil transparan kekuningan + cipratan halus di tepi).
  const minyak = new THREE.Group(); minyak.name = 'minyak';
  const oilDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.105, 0.005, 24), M.oil);
  put(oilDisc, 0, 0.012, 0); oilDisc.castShadow = false; oilDisc.receiveShadow = true;
  minyak.add(oilDisc);
  oilBubbles(minyak, 7, 51);
  g.add(minyak); states.minyak = minyak;

  // bawang: potongan bawang merah/putih + minyak panas bergelembung
  // di sela bawang (tumis — kilau minyak tetap terbaca).
  const bawang = new THREE.Group(); bawang.name = 'bawang';
  const oilUnder = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.105, 0.004, 24), M.oil);
  put(oilUnder, 0, 0.0115, 0); oilUnder.castShadow = false;
  bawang.add(oilUnder);
  bawangBits(bawang, 0, 0, 0.085, 12);
  oilBubbles(bawang, 5, 52);
  g.add(bawang); states.bawang = bawang;

  // telur: orak-arik kuning (+ sedikit putih)
  const telur = new THREE.Group(); telur.name = 'telur';
  const oilUnder2 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.105, 0.004, 24), M.oil);
  put(oilUnder2, 0, 0.0115, 0); oilUnder2.castShadow = false;
  telur.add(oilUnder2);
  telurBits(telur, 0, 0, 0.08, 7, 0.02);
  g.add(telur); states.telur = telur;

  // nasi-putih: gundukan nasi putih (dome + ~320 butir instanced)
  const nasiPutih = new THREE.Group(); nasiPutih.name = 'nasi-putih';
  nasiMound(nasiPutih, M.riceWhite, 0.10, 0.012, 0.38, { count: 320, seed: 21, spread: 0.15 });
  g.add(nasiPutih); states['nasi-putih'] = nasiPutih;

  // nasi-goreng: nasi cokelat keemasan + telur + daun bawang
  const nasiGoreng = new THREE.Group(); nasiGoreng.name = 'nasi-goreng';
  nasiMound(nasiGoreng, M.nasiGoreng, 0.10, 0.012, 0.38, { grainMat: M.nasiGorengGrainPBR, tint: tintNasiGoreng, count: 320, seed: 22, spread: 0.15 });
  const darkBits = [];
  const darkGeo = new THREE.SphereGeometry(0.011, 8, 6);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.9;
    darkBits.push({ geometry: darkGeo, matrix: trs(Math.cos(a) * 0.05, 0.048, Math.sin(a) * 0.05) });
  }
  markPBR(mergeParts(darkBits, M.nasiGorengDark, nasiGoreng, true));
  telurBits(nasiGoreng, 0, 0, 0.07, 4, 0.05);
  daunBawangBits(nasiGoreng, 0, 0, 0.08, 8, 0.052);
  g.add(nasiGoreng); states['nasi-goreng'] = nasiGoreng;

  // SEMUA isi wajan = makanan PBR (dilewati konversi toon Sakura).
  // Mangkuk/gagang wajan TIDAK ditandai — tetap toon.
  for (const grp of Object.values(states)) markPBR(grp);

  // --- UAP WAJAN: 4 wisps naik dari isi (lebih tinggi/tebal dari uap
  //     piring — wajan sedang menggoreng). Subgroup 'uap';
  //     group.userData.setSteam(true|false) — pola sama seperti piring.
  //     Default tampil saat ada isi (minyak/bawang/telur/nasi), mati
  //     saat 'kosong' (diatur setState di bawah). Agen wiring memakainya
  //     di shot 06, 07, 08, 09, 10, 12 (wajan mengepul).
  //     Kepul PIPIH-melebar + opacity 0,32 (revisi cek visual: blob
  //     bulat r 0,024 terbaca seperti gerombol gelembung/anggur di
  //     atas wajan, bukan uap naik).
  const steam = new THREE.Group();
  steam.name = 'uap';
  const wispGeo = new THREE.SphereGeometry(0.02, 7, 5); // segmen rendah — uap lembut, hemat tris
  const wokWisps = [
    [-0.05, 0.07, 0.015, 1.8, 0.5, 1.2, -0.03, 0.12, 0.0, 1.5, 0.45, 1.0],
    [0.035, 0.08, -0.045, 1.7, 0.55, 1.2, 0.055, 0.13, -0.055, 1.4, 0.45, 1.0],
    [0.06, 0.07, 0.04, 1.75, 0.5, 1.15, 0.07, 0.115, 0.055, 1.45, 0.45, 0.95],
    [-0.005, 0.09, -0.005, 1.6, 0.6, 1.2, 0.015, 0.14, -0.02, 1.3, 0.5, 1.0],
  ];
  const wblobs = [];
  for (const [x1, y1, z1, sx1, sy1, sz1, x2, y2, z2, sx2, sy2, sz2] of wokWisps) {
    wblobs.push({ geometry: wispGeo, matrix: trs(x1, y1, z1, 0, 0, 0, sx1, sy1, sz1) });
    wblobs.push({ geometry: wispGeo, matrix: trs(x2, y2, z2, 0, 0, 0, sx2, sy2, sz2) });
  }
  mergeParts(wblobs, M.steamWok, steam, true);
  steam.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  markPBR(steam); // uap = bagian masakan, tetap lembut translusen (PBR)
  g.add(steam);

  g.userData.states = states;
  g.userData.state = 'kosong';
  g.userData.steam = steam;
  g.userData.steamOn = true;
  g.userData.setSteam = (on) => {
    g.userData.steamOn = !!on;
    steam.visible = !!on && g.userData.state !== 'kosong';
  };
  g.userData.setState = (name) => {
    const key = (name === 'kosong') ? null : name;
    for (const [k, grp] of Object.entries(states)) grp.visible = (k === key);
    g.userData.state = states[name] ? name : 'kosong';
    steam.visible = g.userData.steamOn && key !== null;
  };
  g.userData.setState('kosong');
  return g;
}

// ============================================================================
// 3. SPATULA — standalone, origin di TITIK GENGGAM gagang (tangan Najmi
//    ditempel di origin). Gagang kayu z -0,10..+0,06; leher + bilah baja
//    z +0,06..+0,21. Ujung bilah di z +0,21, ujung gagang di z -0,10.
// ============================================================================
export function buildSpatula() {
  const g = new THREE.Group();

  // --- gagang kayu (titik genggam = origin, di tengah gagang) ---
  const handle = box(0.022, 0.012, 0.16, M.wood);
  put(handle, 0, 0, -0.02); g.add(handle);
  // --- leher baja + bilah pipih ke +z ---
  const neck = box(0.02, 0.006, 0.05, M.steelDark);
  put(neck, 0, 0, 0.085); g.add(neck);
  const blade = box(0.055, 0.004, 0.10, M.steel);
  put(blade, 0, -0.001, 0.16); g.add(blade);
  // --- ujung bilah sedikit miring ke bawah (ujung depan lebih tipis) ---
  const tip = box(0.055, 0.002, 0.02, M.steel);
  put(tip, 0, -0.003, 0.215, -0.15); g.add(tip);

  return g;
}

// ============================================================================
// 4. PISAU — standalone, origin di TITIK GENGGAM gagang. Gagang kayu
//    gelap z -0,08..+0,03; bilah baja (extrude, ujung runcing)
//    z +0,03..+0,17. Ujung bilah di z +0,17.
// ============================================================================
export function buildPisau() {
  const g = new THREE.Group();

  // --- gagang kayu gelap (titik genggam = origin) ---
  const handle = box(0.024, 0.016, 0.11, M.handleDark);
  put(handle, 0, 0, -0.025); g.add(handle);
  // --- 2 paku keling kuningan di gagang ---
  const rivets = [];
  rivets.push({ geometry: new THREE.CylinderGeometry(0.004, 0.004, 0.018, 8), matrix: trs(0, 0, -0.055, Math.PI / 2, 0, 0) });
  rivets.push({ geometry: new THREE.CylinderGeometry(0.004, 0.004, 0.018, 8), matrix: trs(0, 0, 0.005, Math.PI / 2, 0, 0) });
  mergeParts(rivets, M.steel, g, true);

  // --- bilah: bentuk 2D (lebar x, panjang y) di-extrude 0,004 lalu
  //     dibaringkan (rotation.x = PI/2 -> panjang mengarah +z) ---
  const shape = new THREE.Shape();
  shape.moveTo(-0.016, 0);
  shape.lineTo(0.016, 0);
  shape.lineTo(0.016, 0.11);
  shape.lineTo(0, 0.14); // ujung runcing
  shape.lineTo(-0.016, 0.11);
  shape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: false });
  const blade = new THREE.Mesh(bladeGeo, M.blade);
  blade.castShadow = true; blade.receiveShadow = true;
  put(blade, 0, 0.004, 0.03, Math.PI / 2);
  g.add(blade);
  // --- pangkal bilah (bolster) ---
  const bolster = box(0.026, 0.018, 0.012, M.steelDark);
  put(bolster, 0, 0, 0.032); g.add(bolster);

  return g;
}

// ============================================================================
// 5. TALENAN — papan kayu 0,30 × 0,02 × 0,20 + tangkai + lubang gantung.
//    Total panjang 0,38 m (tangkai ke +x).
// ============================================================================
export function buildTalenan() {
  const g = new THREE.Group();

  const board = box(0.30, 0.02, 0.20, M.woodLight);
  put(board, 0, 0.01, 0); g.add(board);
  // --- lis tepi lebih gelap di bawah papan ---
  const trim = box(0.31, 0.004, 0.21, M.woodDark);
  put(trim, 0, 0.002, 0); g.add(trim);
  // --- tangkai + lubang gantung ---
  const tab = box(0.08, 0.015, 0.06, M.woodLight);
  put(tab, 0.19, 0.0075, 0); g.add(tab);
  const hole = cyl(0.012, 0.012, 0.02, 12, M.woodDark);
  put(hole, 0.21, 0.008, 0); g.add(hole);

  return g;
}

// --- 5a. BAWANG MERAH utuh: umbi ungu-merah + ujung runcing + akar ---
export function buildBawangMerah() {
  const g = new THREE.Group();
  const bulb = sph(0.035, M.onionRed, 14, 10);
  bulb.scale.set(1, 0.85, 1);
  put(bulb, 0, 0.03, 0); g.add(bulb);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.022, 10), M.onionRedLight);
  put(tip, 0, 0.068, 0); tip.castShadow = true; g.add(tip);
  const root = cyl(0.008, 0.01, 0.008, 8, M.woodDark);
  put(root, 0, 0.004, 0); g.add(root);
  return g;
}

// --- 5b. BAWANG MERAH IRISAN: 3 irisan tipis (ungu + cincin muda) ---
export function buildBawangMerahIrisan() {
  const g = new THREE.Group();
  const spots = [[0, 0, 0, 0], [0.055, 0.004, 0.025, 0.5], [-0.055, 0.004, -0.015, -0.4]];
  for (const [x, y, z, ry] of spots) {
    const slice = new THREE.Group();
    const outer = cyl(0.032, 0.032, 0.004, 18, M.onionRed);
    put(outer, 0, 0.002, 0); slice.add(outer);
    const inner = cyl(0.022, 0.022, 0.0045, 16, M.onionRedLight);
    put(inner, 0, 0.002, 0); slice.add(inner);
    const dot = cyl(0.006, 0.006, 0.005, 8, M.onionWhite);
    put(dot, 0, 0.002, 0); slice.add(dot);
    put(slice, x, y, z, 0, ry, 0);
    g.add(slice);
  }
  markPBR(g); // irisan bawang = makanan PBR
  return g;
}

// --- 5c. BAWANG PUTIH utuh: umbi putih + alur siung + ujung runcing ---
export function buildBawangPutih() {
  const g = new THREE.Group();
  const bulb = sph(0.032, M.garlicWhite, 14, 10);
  bulb.scale.set(1, 0.8, 1);
  put(bulb, 0, 0.026, 0); g.add(bulb);
  // alur siung: 3 strip tipis menempel di permukaan umbi
  const grooves = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    grooves.push({ geometry: new THREE.BoxGeometry(0.003, 0.04, 0.003), matrix: trs(Math.cos(a) * 0.028, 0.026, Math.sin(a) * 0.028, 0, -a, 0.25) });
  }
  mergeParts(grooves, M.garlicGroove, g, true);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.018, 10), M.garlicGroove);
  put(tip, 0, 0.058, 0); tip.castShadow = true; g.add(tip);
  const root = cyl(0.007, 0.009, 0.007, 8, M.woodDark);
  put(root, 0, 0.0035, 0); g.add(root);
  return g;
}

// --- 5d. BAWANG PUTIH SIUNG: 3 siung utuh + 1 siung kupas ---
export function buildBawangPutihSiung() {
  const g = new THREE.Group();
  const cloveGeo = new THREE.SphereGeometry(0.014, 10, 8);
  const cloves = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    cloves.push({ geometry: cloveGeo, matrix: trs(Math.cos(a) * 0.022, 0.014, Math.sin(a) * 0.022, 0.4, a, 0.5, 0.7, 1.3, 0.9) });
  }
  mergeParts(cloves, M.garlicWhite, g);
  const peeled = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), M.garlicPale);
  peeled.scale.set(0.7, 1.3, 0.9);
  put(peeled, 0, 0.014, 0, 0.4, 0, 0.5);
  g.add(peeled);
  return g;
}

// --- 5e. DAUN BAWANG utuh: 3 batang hijau berbaring + pangkal putih ---
export function buildDaunBawang() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const z = (i - 1) * 0.03;
    const stalk = cyl(0.008, 0.008, 0.22, 10, M.greenOnion);
    put(stalk, -0.03, 0.008, z, 0, 0, Math.PI / 2);
    g.add(stalk);
    const base = cyl(0.009, 0.009, 0.08, 10, M.greenOnionPale);
    put(base, 0.12, 0.009, z, 0, 0, Math.PI / 2);
    g.add(base);
    // ujung daun meruncing
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.03, 8), M.greenOnion);
    put(tip, -0.155, 0.008, z, 0, 0, Math.PI / 2);
    tip.castShadow = true; g.add(tip);
  }
  return g;
}

// --- 5f. DAUN BAWANG TABURAN: potongan kecil hijau (cincin + batang) ---
export function buildDaunBawangTaburan() {
  const g = new THREE.Group();
  const bits = [];
  const geo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.005, 8);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.6;
    const rr = 0.015 + 0.05 * ((i * 31 % 10) / 10);
    bits.push({ geometry: geo, matrix: trs(Math.cos(a) * rr, 0.0025, Math.sin(a) * rr) });
  }
  mergeParts(bits, M.greenOnion, g, true);
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 1.2;
    rings.push({ geometry: new THREE.TorusGeometry(0.006, 0.0022, 5, 8), matrix: trs(Math.cos(a) * 0.04, 0.002, Math.sin(a) * 0.04, Math.PI / 2, 0, 0) });
  }
  mergeParts(rings, M.greenOnion, g, true);
  markPBR(g); // taburan daun bawang = makanan PBR
  return g;
}

// ============================================================================
// 6. KECAP MANIS — botol gelap + label krem/merah + tutup merah.
//    Tinggi total ~0,22 m, diameter 0,07 m. Saat dituang, parent
//    memiringkan group (rotation.x / rotation.z).
// ============================================================================
export function buildKecapManis() {
  const g = new THREE.Group();

  const body = cyl(0.035, 0.035, 0.14, 20, M.kecapDark);
  put(body, 0, 0.07, 0); g.add(body);
  const shoulder = cyl(0.014, 0.035, 0.03, 20, M.kecapDark);
  put(shoulder, 0, 0.155, 0); g.add(shoulder);
  const neck = cyl(0.013, 0.013, 0.03, 14, M.kecapDark);
  put(neck, 0, 0.185, 0); g.add(neck);
  const cap = cyl(0.016, 0.016, 0.025, 14, M.capRed);
  put(cap, 0, 0.21, 0); g.add(cap);
  // --- label krem + pita merah ---
  const label = cyl(0.036, 0.036, 0.07, 20, M.labelCream);
  put(label, 0, 0.07, 0); g.add(label);
  const band = cyl(0.0365, 0.0365, 0.014, 20, M.labelRed);
  put(band, 0, 0.098, 0); g.add(band);

  return g;
}

// ============================================================================
// 7. BOTOL MINYAK — botol bening (transparan) + minyak kuning di dalam
//    + tutup putih. Tinggi total ~0,175 m, diameter 0,08 m.
// ============================================================================
export function buildBotolMinyak() {
  const g = new THREE.Group();

  // minyak di dalam (sedikit lebih kecil dari botol)
  const oil = cyl(0.036, 0.036, 0.115, 20, M.oilBottle);
  put(oil, 0, 0.058, 0); g.add(oil);
  // dinding botol bening
  const glass = cyl(0.04, 0.04, 0.13, 20, M.glassClear);
  put(glass, 0, 0.065, 0); glass.castShadow = false; g.add(glass);
  const shoulder = cyl(0.013, 0.04, 0.03, 20, M.glassClear);
  put(shoulder, 0, 0.145, 0); shoulder.castShadow = false; g.add(shoulder);
  const neck = cyl(0.012, 0.012, 0.015, 12, M.glassClear);
  put(neck, 0, 0.165, 0); neck.castShadow = false; g.add(neck);
  const cap = cyl(0.014, 0.014, 0.02, 12, M.capWhite);
  put(cap, 0, 0.168, 0); g.add(cap);
  // --- label krem kecil ---
  const label = cyl(0.041, 0.041, 0.04, 20, M.labelCream);
  put(label, 0, 0.06, 0); g.add(label);

  return g;
}

// ============================================================================
// 8. MANGKUK NASI — mangkuk putih + gundukan nasi putih dingin.
//    Tinggi total ~0,09 m (mangkuk 0,052 + nasi).
// ============================================================================
export function buildMangkukNasi() {
  const g = new THREE.Group();

  const profile = [
    [0.001, 0], [0.05, 0], [0.075, 0.006], [0.09, 0.028], [0.092, 0.05],
    [0.088, 0.052], [0.084, 0.045], [0.07, 0.02], [0.04, 0.012], [0.001, 0.01],
  ].map((p) => new THREE.Vector2(p[0], p[1]));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(profile, 24), M.bowlWhite);
  bowl.castShadow = true; bowl.receiveShadow = true; g.add(bowl);
  // --- bibir biru ---
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.089, 0.003, 6, 28), M.bowlBlue);
  put(rim, 0, 0.05, 0, Math.PI / 2);
  rim.castShadow = false; g.add(rim);
  // --- nasi putih dingin (gundukan menjulang di atas bibir mangkuk
  //     supaya terbaca dari kamera atas — revisi cek visual: y 0,02 /
  //     sy 0,4 pertama rata dengan bibir, mangkuk tampak kosong; kini
  //     puncak 0,081 vs bibir 0,052 + butir lebih gelap) ---
  //     Rebuild 29 Nov 2026: dome + ~300 butir instanced (PBR).
  nasiMound(g, M.riceWhite, 0.085, 0.03, 0.6, { count: 300, seed: 23 });

  return g;
}

// ============================================================================
// 9. PIRING NASI GORENG — piring putih + nasi goreng cokelat keemasan +
//    telur orak-arik + daun bawang + UAP (3 wisps putih translusen,
//    opacity 0,45). Uap = subgroup bernama 'uap';
//    group.userData.setSteam(true|false) untuk menyembunyikannya.
//    Tinggi total ~0,075 m (piring + nasi); uap sampai ~0,17 m.
// ============================================================================
export function buildPiringNasiGoreng() {
  const g = new THREE.Group();

  const profile = [
    [0.001, 0], [0.09, 0], [0.115, 0.004], [0.13, 0.012], [0.132, 0.014],
    [0.128, 0.014], [0.11, 0.008], [0.001, 0.006],
  ].map((p) => new THREE.Vector2(p[0], p[1]));
  const plate = new THREE.Mesh(new THREE.LatheGeometry(profile, 28), M.plateWhite);
  plate.castShadow = true; plate.receiveShadow = true; g.add(plate);

  // --- nasi goreng + pelengkap (dome + ~320 butir instanced PBR) ---
  nasiMound(g, M.nasiGoreng, 0.095, 0.012, 0.42, { grainMat: M.nasiGorengGrainPBR, tint: tintNasiGoreng, count: 320, seed: 24 });
  const darkBits = [];
  const darkGeo = new THREE.SphereGeometry(0.011, 8, 6);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.9;
    darkBits.push({ geometry: darkGeo, matrix: trs(Math.cos(a) * 0.05, 0.048, Math.sin(a) * 0.05) });
  }
  markPBR(mergeParts(darkBits, M.nasiGorengDark, g, true));
  telurBits(g, 0, 0, 0.07, 4, 0.052);
  daunBawangBits(g, 0, 0, 0.08, 8, 0.054);

  // --- UAP: 3 wisps (masing-masing 2 kepul PIPIH melebar — revisi cek
  //     visual putaran 2: gumpalan bulat sy 1,2-1,5 terbaca seperti
  //     gerombol balon/gelembung putih. Kini kepul lebar-rendah yang
  //     bergeser menyamping saat naik, seperti uap yang mengembang) ---
  const steam = new THREE.Group();
  steam.name = 'uap';
  const wispGeo = new THREE.SphereGeometry(0.02, 10, 8);
  const wisps = [
    [-0.035, 0.09, 0.01, 1.4, 0.7, 1.0, -0.02, 0.13, 0.0, 1.1, 0.6, 0.9],
    [0.02, 0.11, -0.03, 1.3, 0.75, 1.0, 0.035, 0.15, -0.04, 1.0, 0.6, 0.85],
    [0.045, 0.09, 0.03, 1.2, 0.7, 0.95, 0.055, 0.125, 0.045, 0.95, 0.6, 0.8],
  ];
  const blobs = [];
  for (const [x1, y1, z1, sx1, sy1, sz1, x2, y2, z2, sx2, sy2, sz2] of wisps) {
    blobs.push({ geometry: wispGeo, matrix: trs(x1, y1, z1, 0, 0, 0, sx1, sy1, sz1) });
    blobs.push({ geometry: wispGeo, matrix: trs(x2, y2, z2, 0, 0, 0, sx2, sy2, sz2) });
  }
  mergeParts(blobs, M.steam, steam, true);
  steam.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  markPBR(steam); // uap = bagian sajian, tetap lembut translusen (PBR)
  g.add(steam);

  g.userData.steam = steam;
  g.userData.setSteam = (on) => { steam.visible = !!on; };
  return g;
}

// ============================================================================
// 10. GARAM + MERICA — 2 botol kecil di atas nampan kayu tipis.
//     Garam putih (tutup perak) di x -0,04, merica hitam (tutup gelap)
//     di x +0,04. Tinggi tiap botol ~0,085 m.
// ============================================================================
export function buildGaramMerica() {
  const g = new THREE.Group();

  const tray = box(0.13, 0.008, 0.06, M.wood);
  put(tray, 0, 0.004, 0); g.add(tray);

  // --- garam: badan putih + tutup perak ---
  const saltBody = cyl(0.025, 0.025, 0.07, 16, M.salt);
  put(saltBody, -0.04, 0.043, 0); g.add(saltBody);
  const saltCap = cyl(0.02, 0.022, 0.015, 14, M.steel);
  put(saltCap, -0.04, 0.085, 0); g.add(saltCap);
  // --- merica: badan hitam + tutup gelap ---
  const pepperBody = cyl(0.025, 0.025, 0.07, 16, M.pepper);
  put(pepperBody, 0.04, 0.043, 0); g.add(pepperBody);
  const pepperCap = cyl(0.02, 0.022, 0.015, 14, M.steelDark);
  put(pepperCap, 0.04, 0.085, 0); g.add(pepperCap);

  return g;
}

// ============================================================================
// 11. ALAS PIKNIK — tikar lipat pipih 0,90 × 0,60 m, kotak-kotak
//     merah-putih (6×4 petak 0,15 m) + lis tepi + garis lipatan tengah.
// ============================================================================
export function buildAlasPiknik() {
  const g = new THREE.Group();

  const base = box(0.90, 0.012, 0.60, M.matWhite);
  put(base, 0, 0.006, 0); g.add(base);
  // --- petak merah (pola catur 6×4) digabung satu mesh ---
  const redGeo = new THREE.BoxGeometry(0.15, 0.002, 0.15);
  const reds = [];
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 4; j++) {
      if ((i + j) % 2 === 0) {
        reds.push({ geometry: redGeo, matrix: trs(-0.375 + i * 0.15, 0.013, -0.225 + j * 0.15) });
      }
    }
  }
  mergeParts(reds, M.matRed, g, true);
  // --- lis tepi merah ---
  const edge = [];
  edge.push({ geometry: new THREE.BoxGeometry(0.90, 0.004, 0.02), matrix: trs(0, 0.013, -0.29) });
  edge.push({ geometry: new THREE.BoxGeometry(0.90, 0.004, 0.02), matrix: trs(0, 0.013, 0.29) });
  edge.push({ geometry: new THREE.BoxGeometry(0.02, 0.004, 0.60), matrix: trs(-0.44, 0.013, 0) });
  edge.push({ geometry: new THREE.BoxGeometry(0.02, 0.004, 0.60), matrix: trs(0.44, 0.013, 0) });
  mergeParts(edge, M.matEdge, g, true);
  // --- garis lipatan tengah (seam) ---
  const seam = box(0.004, 0.002, 0.60, M.matEdge);
  put(seam, 0, 0.0135, 0); g.add(seam);

  return g;
}

// ============================================================================
// 12. TAS MASAK — tas kain Najmi TERBUKA (0,42 × 0,27 × 0,26 m):
//     dinding + dasar + tutup terlipat ke belakang + resleting terbuka
//     (2 strip miring + tarikan) + pegangan lengkung + peralatan
//     setengah keluar: wajan (gagang menyembul ke atas), spatula
//     (bilah menyembul), botol kecap (leher + tutup menyembul).
// ============================================================================
export function buildTasMasak() {
  const g = new THREE.Group();

  // --- badan tas terbuka: dasar + 4 dinding ---
  const bottom = box(0.42, 0.02, 0.26, M.bagCanvas);
  put(bottom, 0, 0.01, 0); g.add(bottom);
  const front = box(0.42, 0.26, 0.02, M.bagCanvas);
  put(front, 0, 0.14, 0.12); g.add(front);
  const back = box(0.42, 0.26, 0.02, M.bagCanvas);
  put(back, 0, 0.14, -0.12); g.add(back);
  const left = box(0.02, 0.26, 0.24, M.bagCanvas);
  put(left, -0.20, 0.14, 0); g.add(left);
  const right = box(0.02, 0.26, 0.24, M.bagCanvas);
  put(right, 0.20, 0.14, 0); g.add(right);
  // --- dalam tas lebih gelap (dasar dalam) ---
  const innerBottom = box(0.38, 0.01, 0.22, M.bagDark);
  put(innerBottom, 0, 0.025, 0); g.add(innerBottom);
  // --- tutup terlipat ke belakang (terbuka) ---
  const flap = box(0.42, 0.015, 0.20, M.bagCanvas);
  put(flap, 0, 0.30, -0.20, -0.55); g.add(flap);
  // --- resleting terbuka: 2 strip miring ke luar di bibir tas ---
  const zipL = box(0.42, 0.008, 0.012, M.steelDark);
  put(zipL, 0, 0.272, 0.125, 0.35); g.add(zipL);
  const zipR = box(0.42, 0.008, 0.012, M.steelDark);
  put(zipR, 0, 0.272, -0.125, -0.35); g.add(zipR);
  // --- tarikan resleting di bibir depan ---
  const pull = box(0.012, 0.03, 0.004, M.steel);
  put(pull, 0.12, 0.26, 0.135, 0.3); g.add(pull);
  // --- pegangan lengkung di atas tas ---
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 20, Math.PI), M.bagStrap);
  put(handle, 0, 0.27, 0);
  handle.castShadow = true; handle.receiveShadow = true; g.add(handle);

  // --- peralatan setengah keluar (revisi cek visual: posisi pertama
  //     terlalu dalam — gagang wajan + bilah spatula nyaris tak terlihat
  //     dari depan, jadi ketiganya dinaikkan + ditegakkan) ---
  // wajan: mangkuk di dalam tas, gagang miring menyembul ke atas-belakang
  const wajan = buildWajan();
  wajan.userData.setState('kosong');
  put(wajan, 0.03, 0.16, -0.02, -1.0, 0, 0.25);
  g.add(wajan);
  // spatula: bilah menyembul ke atas dari sisi kiri
  const spatula = buildSpatula();
  put(spatula, -0.10, 0.26, -0.02, -0.35, 0, -0.15);
  g.add(spatula);
  // botol kecap: leher + tutup menyembul di kanan
  const kecap = buildKecapManis();
  put(kecap, 0.13, 0.10, 0.03, 0, 0, 0.12);
  g.add(kecap);

  return g;
}

// ============================================================================
// 13. MEJA MASAK — meja camping kayu setinggi pinggang (29 Nov 2026,
//     KOREKSI Master: masak DI ATAS meja, bukan di tanah).
//     Permukaan 1,2 x 0,7 m, ATAS MEJA y 0,85 m — 5 papan slat kayu +
//     rangka bawah + kaki lipat X-frame di kedua ujung + palang
//     memanjang + tapak kaki. Origin y=0 di tanah, menghadap +z.
//     Ditaruh di (0, 0, 2.0) — TEPAT di posisi slab batu lama.
//     group.userData.topY = 0.85 (permukaan meja), .size = [1.2, 0.7].
//     Meja TETAP toon (bukan makanan — tidak ditandai keepPBR).
// ============================================================================
export function buildMejaMasak() {
  const g = new THREE.Group();

  // --- papan atas: 5 slat 1,2 x 0,128 m, celah 0,012, ATAS y 0,85 ---
  const slatGeo = new THREE.BoxGeometry(1.2, 0.03, 0.128);
  const slats = [];
  for (let i = 0; i < 5; i++) {
    slats.push({ geometry: slatGeo, matrix: trs(0, 0.835, -0.28 + i * 0.14) });
  }
  mergeParts(slats, M.woodLight, g);
  // --- rangka bawah papan: 2 rel memanjang + 2 rel ujung ---
  const rails = [];
  rails.push({ geometry: new THREE.BoxGeometry(1.1, 0.05, 0.04), matrix: trs(0, 0.795, -0.26) });
  rails.push({ geometry: new THREE.BoxGeometry(1.1, 0.05, 0.04), matrix: trs(0, 0.795, 0.26) });
  rails.push({ geometry: new THREE.BoxGeometry(0.04, 0.05, 0.56), matrix: trs(-0.5, 0.795, 0) });
  rails.push({ geometry: new THREE.BoxGeometry(0.04, 0.05, 0.56), matrix: trs(0.5, 0.795, 0) });
  mergeParts(rails, M.woodDark, g);
  // --- kaki lipat X-frame di kedua ujung (x +/-0,5): 2 batang silang
  //     di bidang YZ (y 0,02/z -/+0,32 ke y 0,78/z +/-0,32) + baut
  //     poros di titik silang (y 0,40) ---
  const legs = [];
  const legLen = Math.hypot(0.76, 0.64); // ~0,99
  const legAng = Math.atan2(0.64, 0.76); // ~0,70 rad dari vertikal
  for (const sx of [-0.5, 0.5]) {
    legs.push({ geometry: new THREE.BoxGeometry(0.05, legLen, 0.04), matrix: trs(sx, 0.40, 0, legAng, 0, 0) });
    legs.push({ geometry: new THREE.BoxGeometry(0.05, legLen, 0.04), matrix: trs(sx, 0.40, 0, -legAng, 0, 0) });
  }
  mergeParts(legs, M.wood, g);
  const bolts = [];
  for (const sx of [-0.5, 0.5]) {
    bolts.push({ geometry: new THREE.CylinderGeometry(0.02, 0.02, 0.07, 10), matrix: trs(sx, 0.40, 0, 0, 0, Math.PI / 2) });
  }
  mergeParts(bolts, M.steelDark, g);
  // --- palang memanjang penghubung kedua X-frame (y 0,40) ---
  const stretcher = box(1.0, 0.04, 0.04, M.woodDark);
  put(stretcher, 0, 0.40, 0); g.add(stretcher);
  // --- tapak kaki (4): bantalan kecil di ujung bawah tiap batang ---
  const feet = [];
  for (const sx of [-0.5, 0.5]) for (const sz of [-0.32, 0.32]) {
    feet.push({ geometry: new THREE.BoxGeometry(0.09, 0.02, 0.07), matrix: trs(sx, 0.01, sz) });
  }
  mergeParts(feet, M.woodDark, g);

  g.userData.topY = 0.85;
  g.userData.size = [1.2, 0.7];
  return g;
}

// Layout RESMI isi meja masak (29 Nov 2026, koreksi Master).
// Koordinat LOKAL meja (origin tengah meja, +z ke selatan / ke Najmi)
// + WORLD saat meja di (0, 0, 2.0). Dipakai agen wiring Scene 04 —
// koordinat di sini SATU-SATUNYA acuan (jangan karang posisi baru).
// Najmi tetap di (0, 0, 0.6) menghadap +z (di utara meja).
// Cek tabrakan: kompor x -0,455..-0,105 (botol/kecap di x -0,52 di
// luar tapaknya); talenan x 0,107..0,453 + tangkai s/d 0,51 (mangkuk
// pindah ke kolom barat supaya tidak bersentuhan); semua bahan di
// utara/selatan talenan tanpa tumpang tindih (jarak terdekat 0,04 m).
export const MEJA_MASAK_LAYOUT = {
  table: { x: 0, y: 0, z: 2.0, topY: 0.85, size: [1.2, 0.7] },
  kompor: { local: [-0.28, 0.85, -0.05], world: [-0.28, 0.85, 1.95] },
  wajan: { local: [-0.28, 1.01, -0.05], world: [-0.28, 1.01, 1.95] }, // di atas kompor (+0,16)
  talenan: { local: [0.28, 0.85, 0.10], world: [0.28, 0.85, 2.10], ry: -0.3 },
  bawangMerah: { local: [0.10, 0.87, -0.20], world: [0.10, 0.87, 1.80] },
  bawangPutih: { local: [0.24, 0.87, -0.22], world: [0.24, 0.87, 1.78] },
  daunBawang: { local: [0.44, 0.87, -0.20], world: [0.44, 0.87, 1.80], ry: 0.4 },
  kecap: { local: [-0.52, 0.85, -0.28], world: [-0.52, 0.85, 1.72] },
  botolMinyak: { local: [-0.52, 0.85, -0.05], world: [-0.52, 0.85, 1.95] },
  mangkukNasi: { local: [-0.50, 0.85, 0.22], world: [-0.50, 0.85, 2.22] },
  garamMerica: { local: [-0.02, 0.85, -0.26], world: [-0.02, 0.85, 1.74] },
  najmi: { x: 0, y: 0, z: 0.6, facing: '+z' },
};
