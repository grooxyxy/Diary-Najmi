// ============================================================================
// set-sungai-sela.js — SUNGAI SELA, Episode 02 Scene 04 "Memasak di Tepi
// Sungai" (29 Nov 2026).
// Sungai mengalir di sisi UTARA (z negatif) + area masak datar berpasir di
// tepi SELATAN (z positif) + pohon berdaun + gunung jauh di utara.
// Render dengan ?style=sakura (SEMUA MeshStandardMaterial — converter
// Sakura mengubah ke Toon; JANGAN pakai Water.js, shader itu tidak
// terkonversi ke toon).
//
// Layout (origin tengah, +z selatan/kamera, -z utara/sungai+gunung):
//   sungai .......... garis tengah z -8, lebar 4,5 m (z -10,25..-5,75),
//                     memanjang sepanjang x (-60..60), air y 0,05
//   area masak ...... datar berpasir di (0, 2), patch ~4x4 m
//   MEJA MASAK ...... (0, 0, 2.0), atas meja y 0,85 — kompor + wajan +
//                     talenan + bahan DI ATAS meja (koreksi Master
//                     29 Nov 2026: masak di meja setinggi pinggang,
//                     BUKAN di tanah; slab batu lama DIHAPUS)
//   Najmi masak ..... (0, 0, 0.6), menghadap +z (selatan: ke meja +
//                     ke kamera selatan) — di antara sungai & meja
//   pohon besar ..... (-10, -1,5) s1,25 + (11, -3,5) s1,15 (tepi utara,
//                     di balik sungai — tidak menutupi area masak)
//   pohon kecil ..... (-8, 8) s0,7 (barat-daya, di luar koridor kamera)
//   koridor kamera .. x -4..6, z 0..14 BEBAS pohon tinggi (kamera datang
//                     dari selatan/tenggara menghadap utara)
//   gunung jauh ..... 3 puncak z -55..-68, siluet biru-hijau berkabut
//
// Cahaya PAGI (bukan golden-hour sore): matahari dari timur (+x),
// lebih tinggi, putih-hangat 0xfff2d8, hemisphere ~0,6, bayangan lembut.
// Teknik daun: pola set-alam.js (leafAlphaTex + leafGeometry V-fold +
// InstancedMesh per helai), disederhanakan (2 pohon besar + 1 kecil).
// Target < 120.000 tris (terukur di log TRIANGLES sungai-sela).
// ============================================================================
import * as THREE from 'three';
import { rngKit, bake, trs, sstep } from './vendor/sakura/src/core/util.js';
import { countTriangles } from './vendor/buildings-detailed.js';

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });
const rng = rngKit(20261129);

// --- Koordinat penting (diexport untuk agen wiring) ---
export const SUNGAI_SELA = {
  river: { centerZ: -8, width: 4.5, zMin: -10.25, zMax: -5.75, waterY: 0.05 },
  cookArea: { x: 0, z: 2.0, size: 4 },          // patch pasir datar ~4x4 m
  mejaMasak: { x: 0, y: 0, z: 2.0, topY: 0.85 }, // meja camping (POSISI TETAP — ganti slab batu)
  najmiCook: { x: 0, y: 0, z: 0.6, facing: '+z' }, // menghadap meja + kamera selatan
  trees: [
    { x: -10, z: -1.5, s: 1.25, label: 'pohon besar barat (tepi utara)' },
    { x: 11, z: -3.5, s: 1.15, label: 'pohon besar timur (tepi utara)' },
    { x: -8, z: 8, s: 0.7, label: 'pohon kecil barat-daya' },
  ],
};

// Noise trig deterministik (ala padang-aruna / set-alam).
function reliefN(x, z) {
  return Math.sin(x * 0.32 + 1.3) * Math.sin(z * 0.27 - 0.8)
    + 0.55 * Math.sin(x * 0.71 - 0.5) * Math.sin(z * 0.63 + 1.9)
    + 0.28 * Math.sin(x * 1.45 + 0.2) * Math.sin(z * 1.2 + 2.4);
}

// Jarak dari garis tengah sungai (z -8): 0 = tengah, 1 = tepi air.
function riverE(z) {
  return Math.abs(z + 8) / 2.25;
}

/** Tinggi tanah: gelombang lembut + cekungan sungai + area masak rata +
 *  naik ke utara menuju pegunungan + cincin luar meninggi (sembunyikan tepi). */
function groundH(x, z) {
  const e = riverE(z);
  const inRiver = 1 - sstep(0.7, 1.05, e); // 1 di dalam sungai, 0 di luar
  let h = reliefN(x * 0.3, z * 0.3) * 0.45 + reliefN(x * 0.8 + 7, z * 0.8 + 3) * 0.18;
  h *= 1 - inRiver * 0.9;                    // dasar sungai diratakan
  h -= 0.65 * inRiver;                       // dasar sungai y ~-0,65 (air y 0,05)
  const dc = Math.hypot(x, z - 2);           // area masak (0,2) rata ~0
  h *= 1 - (1 - sstep(2.0, 4.5, dc)) * 0.95;
  h += sstep(-14, -42, z) * 5;               // naik ke pegunungan utara
  const r = Math.max(Math.abs(x), Math.abs(z));
  h += sstep(48, 68, r) * 9;                 // cincin luar (tepi tak terlihat)
  return h;
}

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// --- Tekstur prosedural ---
// Tanah world-mapped (1024 px / 120 m): rumput hijau + pita pasir di
// kedua tepi sungai + patch pasir area masak + bercak kering.
function groundTex() {
  const S = 1024, W = 120;
  const toCx = (x) => ((x + 60) / W) * S;
  // CanvasTexture flipY: baris atas canvas (y=0) = v=1 = tepi UTARA
  // (z=-60) setelah PlaneGeometry di-rotateX(-PI/2). Jadi y canvas
  // NAIK seiring z naik: toCy(z) = ((z+60)/W)*S. (Rumus ((60-z)/W)*S
  // MEMBALIK peta — pita pasir sempat muncul di selatan, bukan di sungai.)
  const toCy = (z) => ((z + 60) / W) * S;
  return canvasTex(S, S, (g) => {
    g.fillStyle = '#3e8a2c'; g.fillRect(0, 0, S, S); // rumput dasar LEBIH HIDUP (29 Nov 2026, koreksi Master: hijau kusam -> jenuh cerah)
    const greens = ['#58a832', '#3a7d24', '#6fbf3a', '#4c9a2e', '#63b336'];
    for (let i = 0; i < 70; i++) {
      const x = (i * 173) % S, y = (i * 311) % S, r = 40 + ((i * 47) % 90);
      const gr = g.createRadialGradient(x, y, 4, x, y, r);
      const col = greens[i % greens.length];
      gr.addColorStop(0, col + '2e'); gr.addColorStop(1, col + '00');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 3000; i++) {
      const x = (i * 97) % S, y = (i * 193) % S;
      const v = 70 + ((i * 37) % 60);
      g.fillStyle = `rgba(${v},${v + 45},${v - 25},0.28)`;
      g.fillRect(x, y, 2, 2);
    }
    // Pita pasir di kedua tepi sungai (z -12,5..-3,5).
    g.fillStyle = '#c9b183';
    g.fillRect(0, toCy(-12.5), S, toCy(-3.5) - toCy(-12.5));
    // Pasir basah gelap tepat di garis air (z -10,6..-5,4).
    g.fillStyle = '#a08a5e';
    g.fillRect(0, toCy(-10.6), S, toCy(-5.4) - toCy(-10.6));
    // Patch pasir area masak (0,2) ~4,5x4,5 m, tepi lembut.
    const cx = toCx(0), cy = toCy(2), pr = (2.4 / W) * S;
    const gr2 = g.createRadialGradient(cx, cy, pr * 0.4, cx, cy, pr);
    gr2.addColorStop(0, '#d6c193'); gr2.addColorStop(0.8, '#cbb582'); gr2.addColorStop(1, '#cbb58200');
    g.fillStyle = gr2; g.beginPath(); g.arc(cx, cy, pr, 0, Math.PI * 2); g.fill();
    // Bercak tanah kering.
    for (let i = 0; i < 10; i++) {
      const x = (i * 211 + 80) % S, y = (i * 167 + 140) % S, r = 18 + ((i * 29) % 30);
      const gr3 = g.createRadialGradient(x, y, 2, x, y, r);
      gr3.addColorStop(0, 'rgba(140,110,70,0.30)'); gr3.addColorStop(1, 'rgba(140,110,70,0)');
      g.fillStyle = gr3; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  });
}

// Air: gradasi melintang — biru muda di tepi (dangkal, pasir terlihat)
// ke biru dalam di tengah. Canvas 64 (lebar sungai) x 512 (panjang).
function waterTex() {
  const t = canvasTex(64, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0.0, '#7cc4d8');   // tepi selatan (dangkal)
    grad.addColorStop(0.18, '#4aa8c4');
    grad.addColorStop(0.5, '#1f7fa8');   // tengah (dalam)
    grad.addColorStop(0.82, '#4aa8c4');
    grad.addColorStop(1.0, '#7cc4d8');   // tepi utara (dangkal)
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    // Kilau riak memanjang (searah arus, sumbu x).
    for (let i = 0; i < 90; i++) {
      const y = (i * 53) % h, x = (i * 29) % w;
      g.fillStyle = `rgba(255,255,255,${0.05 + (i % 4) * 0.03})`;
      g.fillRect(x, y, 8 + (i % 5) * 4, 1.5);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 6); // ulang sepanjang sungai supaya riak tidak meregang
  return t;
}

// Riak permukaan (bumpMap tileable, sin frekuensi bulat).
function rippleTex() {
  const t = canvasTex(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = Math.sin((x / w) * Math.PI * 2 * 4 + 0.5) * Math.sin((y / h) * Math.PI * 2 * 6 + 0.9)
        + 0.5 * Math.sin((x / w) * Math.PI * 2 * 9 + 2.1) * Math.sin((y / h) * Math.PI * 2 * 3 + 1.3);
      const v = 128 + 42 * n;
      const i = (y * w + x) * 4;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(8, 2);
  return t;
}

// Kulit kayu: garis vertikal gelap/terang + retak.
function barkTex() {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6b4a2f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = (i * 37) % w;
      const dark = i % 3 !== 0;
      g.strokeStyle = dark ? 'rgba(61,40,23,0.55)' : 'rgba(138,106,69,0.45)';
      g.lineWidth = 2 + ((i * 13) % 4);
      g.beginPath();
      let cx = x;
      g.moveTo(cx, 0);
      for (let y = 0; y <= h; y += 16) { cx += ((i * 7 + y) % 7) - 3; g.lineTo(cx, y); }
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

// Daun TUNGGAL (alpha) — pola set-alam.js leafAlphaTex(): bentuk oval
// berujung runcing + urat tengah, latar TRANSPARAN, isi PUCAT supaya
// instanceColor yang menentukan warna daun.
function leafAlphaTex() {
  return canvasTex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#d8eec2';
    g.beginPath();
    g.moveTo(64, 6);
    g.bezierCurveTo(104, 34, 108, 82, 64, 122);
    g.bezierCurveTo(20, 82, 24, 34, 64, 6);
    g.fill();
    g.strokeStyle = 'rgba(110,150,80,0.85)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(64, 10); g.lineTo(64, 120); g.stroke();
    g.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const y = 30 + i * 16;
      g.beginPath(); g.moveTo(64, y); g.lineTo(88, y + 14); g.stroke();
      g.beginPath(); g.moveTo(64, y); g.lineTo(40, y + 14); g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(64, 6);
    g.bezierCurveTo(104, 34, 108, 82, 64, 122); g.stroke();
  });
}

// Geometri daun: plane 0,17x0,24 DILIPAT V di urat tengah (pola set-alam).
function leafGeometry() {
  const geo = new THREE.PlaneGeometry(0.17, 0.24, 2, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getX(i)) > 0.07) p.setZ(i, -0.035);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

// Daun semak: alas pucat + banyak titik daun kecil (pola set-alam leafTex).
function leafTex() {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8fae78'; g.fillRect(0, 0, w, h);
    const cols = ['#3f6b28', '#5a8a3c', '#7ba84f', '#2f5420', '#8fb45a', '#4a7a2e'];
    for (let i = 0; i < 1800; i++) {
      const x = (i * 89) % w, y = (i * 137) % h;
      g.fillStyle = cols[i % cols.length];
      g.globalAlpha = 0.5 + (i % 5) * 0.08;
      g.beginPath();
      g.ellipse(x, y, 1 + (i % 3) * 0.8, 0.8 + (i % 3) * 0.5, (i * 0.7) % Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Gradasi vertikal gunung (map, BUKAN vertex color): converter Sakura
// TIDAK menyalin vertexColors, jadi gunung vertex-color sempat render
// PUTIH polos. UV kerucut: v=0 bawah, v=1 puncak; canvas y=0 (atas) =
// v=1 (flipY) = puncak pucat berkabut, bawah biru-hijau gelap.
function mountainTex() {
  const t = canvasTex(8, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, '#b8d0c8'); // puncak pucat (kabut pagi)
    grad.addColorStop(0.45, '#7a9a8a');
    grad.addColorStop(1.0, '#4a6a5e'); // kaki biru-hijau gelap
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
  });
  return t;
}

function rockTex() {
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8a8378'; g.fillRect(0, 0, w, h);
    const cols = ['#7a7268', '#9a938a', '#6e5f52', '#84796c'];
    for (let i = 0; i < 34; i++) {
      const x = (i * 67) % w, y = (i * 113) % h, r = 16 + ((i * 23) % 34);
      const gr = g.createRadialGradient(x, y, 2, x, y, r);
      gr.addColorStop(0, cols[i % cols.length] + '55'); gr.addColorStop(1, cols[i % cols.length] + '00');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(50,44,38,0.6)'; g.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) {
      let x = (i * 53) % w, y = (i * 79) % h;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += ((i * 11 + k * 17) % 24) - 12; y += ((i * 7 + k * 13) % 20) - 4; g.lineTo(x, y); }
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function displace(geo, amp, seed) {
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = reliefN(v.x * 0.9 + seed, v.y * 0.9 + v.z * 0.9 + seed * 2.1);
    const d = v.clone().normalize().multiplyScalar(amp * n);
    p.setXYZ(i, v.x + d.x, v.y + d.y, v.z + d.z);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function addColor(geo, hex, r) {
  const c = new THREE.Color(hex);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const cc = c.clone();
    cc.offsetHSL(0, 0, (r.next() - 0.5) * 0.08);
    arr[i * 3] = cc.r; arr[i * 3 + 1] = cc.g; arr[i * 3 + 2] = cc.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

export function buildSungaiSela(scene) {
  const g = new THREE.Group();
  const leafGeo = leafGeometry();
  const leafAlpha = leafAlphaTex();
  const leaf = leafTex();
  const rock = rockTex();
  const ripple = rippleTex();
  const mats = {
    ground: std({ map: groundTex(), roughness: 0.95 }),
    // Air: MeshStandardMaterial saja (bukan Water.js) supaya converter
    // Sakura bekerja — map gradasi + bump riak + transparan 0,85.
    // depthWrite false supaya dasar sungai terlihat samar lewat air.
    water: std({
      map: waterTex(), bumpMap: ripple, bumpScale: 0.015,
      transparent: true, opacity: 0.85, depthWrite: false, roughness: 0.25,
    }),
    rippleLine: std({ color: 0xffffff, transparent: true, opacity: 0.55, roughness: 0.4, depthWrite: false }),
    sand: std({ color: 0xc9b183, roughness: 1 }),
    bark: std({ map: barkTex(), bumpMap: barkTex(), bumpScale: 0.02, roughness: 0.95 }),
    core: std({ color: 0x4a7a2e, roughness: 1, flatShading: true }),
    // Daun per helai: alphaTest (bukan transparent) supaya urutan gambar
    // + bayangan tetap benar. color hijau tengah sebagai jaring pengaman
    // kalau converter toon tidak menyalin instanceColor — daun tetap hijau.
    leafInst: std({ map: leafAlpha, color: 0x86b364, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 }),
    leafDark: std({ map: leaf, vertexColors: true, bumpMap: leaf, bumpScale: 0.02, roughness: 0.95, flatShading: true }),
    rock: std({ map: rock, bumpMap: rock, bumpScale: 0.03, roughness: 0.95, flatShading: true }),
    // Gunung jauh: siluet biru-hijau berkabut — gradasi dari MAP
    // (lihat mountainTex: vertexColors TIDAK disalin converter Sakura).
    mountain: std({ map: mountainTex(), bumpMap: rock, bumpScale: 0.04, roughness: 0.95, flatShading: true }),
    grassBlade: std({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide }),
    flowerStem: std({ color: 0x3d6b28, roughness: 0.95 }),
    flowerHead: std({ color: 0xffffff, roughness: 0.7 }),
  };
  mats.mountain.bumpMap.repeat.set(3, 3);

  // --- Tanah 120x120, di-displace groundH ---
  const groundGeo = new THREE.PlaneGeometry(120, 120, 96, 96);
  groundGeo.rotateX(-Math.PI / 2);
  {
    const p = groundGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      p.setY(i, groundH(p.getX(i), p.getZ(i)));
    }
    groundGeo.computeVertexNormals();
    groundGeo.computeBoundingSphere();
  }
  const ground = new THREE.Mesh(groundGeo, mats.ground);
  ground.receiveShadow = true;
  g.add(ground);

  // --- Sungai: bidang air 120 x 4,5 m di z -8, y 0,05 ---
  // Plane 60x1 segmen (cukup — permukaan datar, riak dari bumpMap).
  const waterGeo = new THREE.PlaneGeometry(120, 4.5, 60, 1);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, mats.water);
  water.position.set(0, 0.05, -8);
  water.receiveShadow = true;
  g.add(water);

  // --- Garis riak/arus: 9 garis putih tipis melengkung di permukaan ---
  // TubeGeometry sepanjang kurva CatmullRom di bidang XZ (y 0,08),
  // searah arus (sumbu x), panjang 1,5-3 m — terbaca sebagai arus, bukan
  // garis lurus kaku.
  const rippleGroup = new THREE.Group();
  const rippleDefs = [
    [-30, -7.2, 2.6], [-18, -8.8, 2.0], [-9, -6.8, 1.6], [-2, -9.2, 2.4],
    [6, -7.0, 1.8], [14, -8.6, 2.8], [22, -6.9, 1.7], [30, -8.9, 2.2],
    [38, -7.4, 1.9],
  ];
  for (const [rx, rz, len] of rippleDefs) {
    const pts = [];
    for (let k = 0; k <= 4; k++) {
      const t = k / 4;
      pts.push(new THREE.Vector3(
        rx - len / 2 + len * t,
        0.08,
        rz + Math.sin(t * Math.PI) * 0.22 * (rng.next() > 0.5 ? 1 : -1),
      ));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.018, 5), mats.rippleLine);
    tube.castShadow = false; tube.receiveShadow = false;
    rippleGroup.add(tube);
  }
  g.add(rippleGroup);

  // (29 Nov 2026, koreksi Master) Slab batu kompor DIHAPUS — tidak ada
  // lagi area masak di tanah. Meja masak (buildMejaMasak, props-masak.js)
  // ditaruh agen wiring di (0, 0, 2.0), atas meja y 0,85. Patch pasir di
  // bawah/sekeliling meja TETAP (tekstur tanah + area masak rata) sebagai
  // tanah tempat berdiri + meja.

  // --- Pohon berdaun (pola set-alam.js, disederhanakan) ---
  // Batang bark + 3-4 cabang + inti gelap kecil + InstancedMesh daun
  // per helai (60 helai/m2 — cukup rimbun untuk toon, hemat tris).
  function buildTree(seed, scale) {
    const t = new THREE.Group();
    const r = rngKit(seed);
    const parts = [
      { geometry: new THREE.CylinderGeometry(0.16, 0.38, 4.4, 10), matrix: trs(0, 2.2, 0) },
      { geometry: new THREE.CylinderGeometry(0.045, 0.10, 2.0, 8), matrix: trs(0, 3.7, 0, 0.5, 0, 0.3) },
      { geometry: new THREE.CylinderGeometry(0.045, 0.10, 2.0, 8), matrix: trs(0, 4.0, 0, -0.7, 0, -0.4) },
      { geometry: new THREE.CylinderGeometry(0.04, 0.09, 1.8, 8), matrix: trs(0, 4.2, 0, 0.1, 0, -0.8) },
    ];
    const trunk = new THREE.Mesh(bake(parts), mats.bark);
    trunk.castShadow = trunk.receiveShadow = true;
    t.add(trunk);
    const blobs = [
      { p: [0, 5.6, 0], r: 2.7, c: 0x5d8f36 },
      { p: [1.5, 4.9, 0.7], r: 1.9, c: 0x4a7a2e },
      { p: [-1.4, 5.0, -0.6], r: 2.0, c: 0x6b9a40 },
      { p: [0.5, 6.6, -0.9], r: 1.8, c: 0x527f33 },
      { p: [-0.7, 6.4, 1.0], r: 1.6, c: 0x5d8f36 },
    ];
    const coreParts = blobs.map((b) => ({
      geometry: new THREE.IcosahedronGeometry(b.r * 0.45, 1),
      matrix: trs(b.p[0], b.p[1], b.p[2]),
    }));
    const core = new THREE.Mesh(bake(coreParts), mats.core);
    core.castShadow = true;
    t.add(core);
    const spots = [];
    const dir = new THREE.Vector3();
    for (const b of blobs) {
      const n = Math.round(60 * b.r * b.r);
      for (let i = 0; i < n; i++) {
        do {
          dir.set(r.next() * 2 - 1, r.next() * 2 - 1, r.next() * 2 - 1);
        } while (dir.lengthSq() > 1 || dir.lengthSq() < 0.01);
        dir.normalize();
        const rad = b.r * (0.5 + 0.5 * Math.sqrt(r.next()));
        spots.push([b.p[0] + dir.x * rad, b.p[1] + dir.y * rad, b.p[2] + dir.z * rad]);
      }
    }
    const leafInst = new THREE.InstancedMesh(leafGeo, mats.leafInst, spots.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    spots.forEach((s, i) => {
      dummy.position.set(s[0], s[1], s[2]);
      dummy.rotation.set(r.next() * Math.PI * 2, r.next() * Math.PI * 2, r.next() * Math.PI * 2);
      dummy.scale.setScalar(r.range(1.0, 1.9));
      dummy.updateMatrix();
      leafInst.setMatrixAt(i, dummy.matrix);
      col.setHSL(0.26 + r.range(-0.02, 0.03), 0.5 + r.range(-0.1, 0.1), 0.34 + r.range(-0.08, 0.09));
      leafInst.setColorAt(i, col);
    });
    leafInst.instanceMatrix.needsUpdate = true;
    if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
    leafInst.castShadow = true;
    leafInst.receiveShadow = true;
    leafInst.computeBoundingSphere();
    t.add(leafInst);
    t.scale.setScalar(scale);
    return t;
  }
  for (const td of SUNGAI_SELA.trees) {
    const t = buildTree(td.x * 13 + td.z * 7 + 101, td.s);
    t.position.set(td.x, groundH(td.x, td.z), td.z);
    t.rotation.y = rng.next() * Math.PI * 2;
    g.add(t);
  }

  // --- Semak (7): bola di-displace + daun per helai di permukaan ---
  const bushLeafSpots = [];
  const bushDefs = [
    [-14, -3.5, 0.9], [-6, -4.2, 0.7], [5, -4.6, 0.8], [15, -2.0, 1.0],
    [-12, 5.5, 0.8], [8, 6.5, 0.9], [14, 8.5, 0.7],
  ];
  for (let i = 0; i < bushDefs.length; i++) {
    const [x, z, r] = bushDefs[i];
    const geo = new THREE.IcosahedronGeometry(r, 2);
    displace(geo, 0.30, 200 + i * 5.3);
    addColor(geo, i % 2 ? 0x3d6b28 : 0x4a7a2e, rng);
    const bush = new THREE.Mesh(geo, mats.leafDark);
    bush.position.set(x, groundH(x, z) + r * 0.45, z);
    bush.castShadow = bush.receiveShadow = true;
    g.add(bush);
    const dir = new THREE.Vector3();
    for (let k = 0; k < 90; k++) { // 90 helai/semak — 60 terlalu jarang, bola polos menembus
      do {
        dir.set(rng.next() * 2 - 1, rng.next() * 2 - 1, rng.next() * 2 - 1);
      } while (dir.lengthSq() > 1 || dir.lengthSq() < 0.01);
      dir.normalize();
      const rad = r * (0.8 + 0.2 * rng.next());
      bushLeafSpots.push([
        x + dir.x * rad,
        groundH(x, z) + r * 0.45 + dir.y * rad,
        z + dir.z * rad,
      ]);
    }
  }
  {
    const inst = new THREE.InstancedMesh(leafGeo, mats.leafInst, bushLeafSpots.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    bushLeafSpots.forEach((s, i) => {
      dummy.position.set(s[0], s[1], s[2]);
      dummy.rotation.set(rng.next() * Math.PI * 2, rng.next() * Math.PI * 2, rng.next() * Math.PI * 2);
      dummy.scale.setScalar(rng.range(0.8, 1.3));
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      col.setHSL(0.25 + rng.range(-0.02, 0.03), 0.5 + rng.range(-0.1, 0.1), 0.30 + rng.range(-0.06, 0.08));
      inst.setColorAt(i, col);
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.computeBoundingSphere();
    g.add(inst);
  }

  // --- Batu (10): 6 di darat + 4 di tepi sungai (sebagian di air) ---
  function placeRock(x, z, r, sink = 0.25) {
    const geo = new THREE.IcosahedronGeometry(r, 1);
    displace(geo, 0.28, Math.round(x * 13 + z * 7 + r * 100));
    const rockM = new THREE.Mesh(geo, mats.rock);
    rockM.position.set(x, groundH(x, z) + r * sink, z);
    rockM.rotation.set(rng.next() * 0.6, rng.next() * Math.PI * 2, rng.next() * 0.6);
    rockM.scale.set(rng.range(0.9, 1.4), rng.range(0.55, 0.8), rng.range(0.9, 1.3));
    rockM.castShadow = rockM.receiveShadow = true;
    g.add(rockM);
    return rockM;
  }
  placeRock(-4.5, -4.0, 0.9);   // batu besar tepi selatan sungai
  placeRock(7.5, -4.3, 0.7);
  placeRock(-13, 3.0, 1.1);     // batu besar barat area masak
  placeRock(6.0, 7.5, 0.6);
  placeRock(-5.5, 9.0, 0.5);
  placeRock(12.5, 3.5, 0.8);
  // Di tepi air (sebagian terendam — dasar sungai y -0,65, air y 0,05).
  placeRock(-20, -9.5, 0.5, 0.55);
  placeRock(3.5, -10.0, 0.45, 0.55);
  placeRock(18, -6.5, 0.55, 0.5);
  placeRock(-26, -6.8, 0.4, 0.5);

  // --- Rumput 3D: InstancedMesh rumpun segitiga (200 instance) ---
  function tuftGeometry() {
    const pos = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rng.range(-0.2, 0.2);
      const h = 0.38 + (i % 3) * 0.07;
      const lean = 0.14;
      const ux = Math.cos(a + Math.PI / 2), uz = Math.sin(a + Math.PI / 2);
      const wx = Math.cos(a), wz = Math.sin(a);
      const bw = 0.05, tw = 0.008;
      const bl = [-ux * bw, 0, -uz * bw], br = [ux * bw, 0, uz * bw];
      const tr = [ux * tw + wx * lean * h, h, uz * tw + wz * lean * h];
      const tl = [-ux * tw + wx * lean * h, h, -uz * tw + wz * lean * h];
      pos.push(...bl, ...br, ...tr, ...bl, ...tr, ...tl);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }
  {
    const tuft = tuftGeometry();
    const count = 200;
    const inst = new THREE.InstancedMesh(tuft, mats.grassBlade, count);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let placed = 0, guard = 0;
    while (placed < count && guard++ < 4000) {
      const x = rng.range(-20, 20), z = rng.range(-14, 14);
      if (riverE(z) < 1.05 || Math.hypot(x, z - 2) < 3.2) continue; // bukan di sungai / area masak
      dummy.position.set(x, groundH(x, z), z);
      dummy.rotation.y = rng.next() * Math.PI * 2;
      const s = rng.range(0.8, 1.5);
      dummy.scale.set(s, s * rng.range(0.85, 1.2), s);
      dummy.updateMatrix();
      inst.setMatrixAt(placed, dummy.matrix);
      col.setHSL(0.29 + rng.range(-0.02, 0.02), 0.58, 0.36 + rng.range(-0.08, 0.08)); // rumput LEBIH HIDUP (saturasi 0,45 -> 0,58)
      inst.setColorAt(placed, col);
      placed++;
    }
    inst.count = placed;
    inst.castShadow = true;
    inst.receiveShadow = true;
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    g.add(inst);
  }

  // --- Bunga liar (100, naik dari 48 — 29 Nov 2026, koreksi Master):
  //     batang tipis + kepala warna-warni — titik-titik kecil
  //     pink/kuning/putih/ungu/oranye, tersebar di rumput selatan
  //     sungai + CLUSTER cincin di sekitar area masak (3,6-7 m dari
  //     (0,2)) supaya tepi area masak ikut ceria. JAUH dari sungai.
  {
    const flowerCols = [0xff7fa8, 0xffd94a, 0xffffff, 0xb678e8, 0xff9e5e, 0xffa726];
    const stemGeo = new THREE.CylinderGeometry(0.008, 0.012, 0.3, 5);
    const headGeo = new THREE.IcosahedronGeometry(0.045, 0);
    const stems = new THREE.InstancedMesh(stemGeo, mats.flowerStem, 100);
    const heads = new THREE.InstancedMesh(headGeo, mats.flowerHead, 100);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const placeFlower = (x, z) => {
      const gy = groundH(x, z);
      dummy.scale.setScalar(1);
      dummy.position.set(x, gy + 0.15, z);
      dummy.rotation.set(0, 0, rng.range(-0.15, 0.15));
      dummy.updateMatrix();
      stems.setMatrixAt(placed, dummy.matrix);
      dummy.position.set(x, gy + 0.32, z);
      dummy.rotation.set(rng.next() * Math.PI, rng.next() * Math.PI, 0);
      const s = rng.range(0.8, 1.3);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      heads.setMatrixAt(placed, dummy.matrix);
      col.set(flowerCols[placed % flowerCols.length]);
      heads.setColorAt(placed, col);
      placed++;
    };
    let placed = 0, guard = 0;
    while (placed < 65 && guard++ < 3000) {
      const x = rng.range(-16, 16), z = rng.range(-3, 12);
      if (riverE(z) < 1.05 || Math.hypot(x, z - 2) < 3.5) continue;
      placeFlower(x, z);
    }
    // Cluster cincin di sekitar area masak (3,6-7 m dari (0,2)).
    guard = 0;
    while (placed < 100 && guard++ < 2000) {
      const a = rng.next() * Math.PI * 2;
      const rr = 3.6 + rng.next() * 3.4;
      const x = Math.cos(a) * rr, z = 2 + Math.sin(a) * rr;
      if (riverE(z) < 1.05 || Math.abs(x) > 20 || z < -14 || z > 14) continue;
      placeFlower(x, z);
    }
    stems.count = heads.count = placed;
    stems.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
    if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
    stems.castShadow = true; heads.castShadow = true;
    stems.computeBoundingSphere(); heads.computeBoundingSphere();
    g.add(stems); g.add(heads);
  }

  // --- Gunung jauh di utara (z -55..-68): 3 puncak, siluet biru-hijau ---
  // Kerucut di-displace noise sudut (ala set-alam buildPeak, disederhanakan)
  // + gradasi biru-hijau via MAP mountainTex (bukan vertex color — tidak
  // disalin converter Sakura). TANPA salju (pagi musim panas, kabut tipis).
  function buildPeak(x, z, rad, h, seed) {
    const gy = groundH(x, z);
    const cone = new THREE.ConeGeometry(rad, h, 48, 12);
    const p = cone.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const t = (v.y + h / 2) / h;
      const a = Math.atan2(v.z, v.x);
      const ridge = Math.sin(a * 3 + seed) * 0.6
        + Math.sin(a * 5 + seed * 3.1) * 0.3
        + Math.sin(a * 7 + seed * 2.3) * 0.35
        + Math.sin(a * 13 + seed * 1.1) * 0.2;
      const f = 1 - sstep(0.85, 1, t);
      const nr = 1 + 0.30 * ridge * f;
      p.setX(i, v.x * nr);
      p.setZ(i, v.z * nr);
    }
    cone.computeVertexNormals();
    cone.computeBoundingSphere();
    const peak = new THREE.Mesh(cone, mats.mountain);
    peak.position.set(x, gy + h / 2 - 1, z);
    peak.castShadow = true; peak.receiveShadow = true;
    g.add(peak);
  }
  buildPeak(-28, -58, 16, 22, 3.1);
  buildPeak(2, -66, 19, 28, 7.7);
  buildPeak(30, -56, 15, 20, 12.3);
  // Bukit hijau dekat di balik sungai (z -26..-28) — transisi ke gunung.
  buildPeak(-14, -26, 7.5, 6, 21.1);
  buildPeak(16, -28, 8.5, 6.5, 25.9);

  // --- Langit + cahaya PAGI CERIA (29 Nov 2026, koreksi Master:
  //     stills lama datar/pucat — langit pucat, hijau kusam).
  //     Langit biru lebih CERAH JENUH (0x55aae8, bukan default day
  //     0x9fc8e8) + kabut biru muda jenuh (0x7cc0e8, sedikit lebih
  //     pucat dari langit supaya horizon menyatu). scene.userData
  //     .keepBackground = true supaya reset langit siang di
  //     style-sakura.js tidak menimpa warna ini.
  scene.userData.keepBackground = true;
  scene.background = new THREE.Color(0x55aae8);
  if (scene.fog) scene.fog.color.set(0x7cc0e8);
  // --- Cahaya PAGI: matahari dari timur (+x), tinggi, putih-hangat ---
  scene.add(new THREE.HemisphereLight(0xfff2d8, 0x5a7a4a, 0.6));
  const sun = new THREE.DirectionalLight(0xffe7b0, 3.0); // lebih hangat + terang (2,6 -> 3,0)
  sun.position.set(35, 28, 8); // timur, elevasi ~38°
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.02;
  sun.shadow.bias = -0.0001;
  sun.shadow.camera.left = -28;
  sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 28;
  sun.shadow.camera.bottom = -28;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 120;
  sun.shadow.camera.updateProjectionMatrix();
  sun.target.position.set(0, 0, -2);
  scene.add(sun);
  scene.add(sun.target);
  // Fill dingin lembut dari barat supaya sisi membayangi tidak hitam.
  const fill = new THREE.DirectionalLight(0xcfe0ff, 0.3);
  fill.position.set(-20, 14, 6);
  scene.add(fill);

  scene.add(g);
  const tris = countTriangles(g);
  g.userData.triangles = tris;
  console.log('TRIANGLES sungai-sela =', tris);
  return g;
}
