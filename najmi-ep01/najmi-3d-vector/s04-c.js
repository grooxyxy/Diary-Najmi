// Scene 04 EP02 — segmen s04-09..s04-12 (t 41-57). Worker C.
// Set: sungai-sela, siang, Sakura toon + makanan PBR. Najmi only, ry = 0.
// Ground truth: SPEC.md + storyboard stills v4 (root/pose/kamera/state wajan).
// Pola animasi = anim.js EP01 (C/Wk/span/snap/mix, hooks.frame dulu lalu
// hooks.who; face swap diskret di tengah interval — JANGAN pakai key
// ekspresi < 0,3 dtk). Lengan satu silinder (el dummy): artikulasi hanya
// bahu + condong badan. Kaki tidak selonjoran (pose P sudah benar).
// CATATAN face: key `face` ekspresi ('happy'/'focused') me-reset lengan ke
// pose dasar B di applyPose — jadi di semua shot di bawah, face key tetap
// nama POSE ('menuang'/'mengaduk'/'menyajikan') dan senyum/blush diberikan
// lewat cheer() di hooks.who (berjalan SETELAH applyPose tiap frame).
import { C, Wk, mat, box, L, buildMeja, inHandR, inHandL, pourBottle, makeStream, updateStream, addStream, addEggCrack, buildStove, buildTableGoods, buildTas, emptyMangkuk, cheer, pulseSteam, flickFlame, ramp, lerp, sm } from './s04-common.js';
import { buildKomporPortable, buildWajan, buildSpatula, buildPisau, buildTalenan, buildBawangMerah, buildBawangMerahIrisan, buildBawangPutih, buildDaunBawang, buildDaunBawangTaburan, buildKecapManis, buildBotolMinyak, buildMangkukNasi, buildPiringNasiGoreng, buildGaramMerica, buildAlasPiknik, buildTasMasak, buildMejaMasak } from './props-masak.js';

export const SEG_C = {
  // ---- s04-09 (41-45, 4 dtk): tuang kecap, CLOSE-UP ----
  // Kompor NYALA, wajan awal 'nasi-putih' -> 'nasi-goreng' di t=44,
  // steam NYALA, table goods, mangkuk KOSONG, botol kecap meja
  // DISEMBUNYIKAN (yang dipegang = botol itu). Pose 'menuang'
  // (P: hipsX 0,35, headX 0,55, shR [-1,52,0,-0,85], mulut 'o'),
  // root (-0,15, 1,20).
  's04-09': {
    set: 'sungai-sela', t0: 41, t1: 45,
    cam: [
      C(41, [-0.3, 1.35, 3.1], [0.0, 1.1, 1.6], 50),
      C(45, [-0.28, 1.32, 2.95], [0.0, 1.1, 1.6], 50), // push-in ringan ~0,15 m
    ],
    who: [
      // anticipation 3 frame: lengan sedikit lebih rendah, lalu naik penuh
      Wk(41, -0.15, 1.20, 0, 'menuang', { shR: [-1.30, 0, -0.70] }),
      Wk(41.15, -0.15, 1.20, 0, 'menuang'),
      Wk(44.7, -0.15, 1.20, 0, 'menuang'),
      Wk(45, -0.15, 1.20, 0, 'menuang', { shR: [-1.30, 0, -0.70] }),
    ],
    build(ctx) {
      buildMeja(ctx);
      const { kompor, wajan } = buildStove(ctx, true);
      wajan.userData.setState('nasi-putih');
      wajan.userData.setSteam(true);
      const goods = buildTableGoods(ctx);
      emptyMangkuk(goods.mangkuk);
      goods.kecapTbl.visible = false; // botol kecap sedang dipegang
      const wrapK = pourBottle(ctx, buildKecapManis, 1.91, 0.49);
      const stream = makeStream(ctx, { color: 0x3a1c08, mouthY: 0.14, r: 0.013, opacity: 0.9 });
      return {
        frame(t) {
          // TRANSISI MAKANAN: nasi putih -> nasi goreng cokelat keemasan
          // di akhir tuang. Bentuk if/else supaya scrubbing mundur juga benar.
          if (t >= 44) wajan.userData.setState('nasi-goreng');
          else wajan.userData.setState('nasi-putih');
          pulseSteam(wajan, t);
          flickFlame(kompor, t);
        },
        who(t, { J, G }) {
          // Botol: tegak (rx 0,25) saat diangkat -> miring 6 frame
          // (busur, 42,25-42,5) -> kembali tegak 44,0-44,7.
          let tilt = ramp(t, 42.25, 42.5, 0.25, 1.91);
          tilt = lerp(tilt, 0.25, ramp(t, 44.0, 44.7, 0, 1));
          wrapK.rotation.x = tilt;
          // Stream kecap: tumbuh dari mulut botol ke nasi 42,5-43,0,
          // penuh, lalu padam di 0,3 dtk terakhir. Posisi dihitung tiap
          // frame dari world matrix mulut botol (ikut tangan).
          let grow = ramp(t, 42.5, 43.0, 0, 1);
          grow *= 1 - ramp(t, 44.7, 45.0, 0, 1);
          updateStream(ctx, stream, wrapK, -0.28, 1.05, 1.95, { mouthY: 0.14 }, grow);
          // Puas setelah tuang selesai (mulut 'o' -> senyum + blush).
          if (t >= 44.5) cheer(ctx);
        },
      };
    },
  },

  // ---- s04-10 (45-50, 5 dtk): garam+merica + aduk rata, MACRO KETAT ----
  // Kompor NYALA, wajan 'nasi-goreng', steam NYALA, table goods,
  // mangkuk KOSONG, spatula di tangan kanan (rx 1,26, ry 0,73).
  // Pose 'mengaduk' (P: hipsX 0,45, headX 0,6, shR [-1,40,0,-0,84],
  // shL [-0,94,0,-0,25]), root (-0,15, 1,20). Face focused (mulut 'line').
  's04-10': {
    set: 'sungai-sela', t0: 45, t1: 50,
    cam: [
      C(45, [-0.2, 1.15, 2.9], [-0.2, 1.0, 1.6], 50),
      C(50, [-0.18, 1.13, 2.85], [-0.2, 1.0, 1.6], 50), // drift mikro
    ],
    who: [
      Wk(45, -0.15, 1.20, 0, 'mengaduk'),
      Wk(46.8, -0.15, 1.20, 0, 'mengaduk'),
      // tangan KIRI naik menabur di atas wajan (tahan 47,2-48,2) ...
      Wk(47.2, -0.15, 1.20, 0, 'mengaduk', { shL: [-1.3, 0, -0.3] }),
      Wk(48.2, -0.15, 1.20, 0, 'mengaduk', { shL: [-1.3, 0, -0.3] }),
      // ... lalu kembali bertumpu (48,5)
      Wk(48.5, -0.15, 1.20, 0, 'mengaduk'),
      Wk(50, -0.15, 1.20, 0, 'mengaduk'),
    ],
    build(ctx) {
      buildMeja(ctx);
      const { kompor, wajan } = buildStove(ctx, true);
      wajan.userData.setState('nasi-goreng');
      wajan.userData.setSteam(true);
      const goods = buildTableGoods(ctx);
      emptyMangkuk(goods.mangkuk);
      inHandR(ctx, buildSpatula(), 1.26, 0.73);
      // 6 butir garam/merica kecil (r 0,008, putih), tersembunyi dulu.
      // Start = posisi tangan kiri (perkiraan v4), end = atas wajan.
      const saltMat = new ctx.THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
      const grains = [];
      for (let i = 0; i < 6; i++) {
        const g = new ctx.THREE.Mesh(new ctx.THREE.SphereGeometry(0.008, 8, 6), saltMat);
        g.userData.keepPBR = true;
        g.visible = false;
        g.userData.sx = -0.35 + (((i * 37) % 10) / 10 - 0.5) * 0.06;
        g.userData.sz = 1.85 + (((i * 53) % 10) / 10 - 0.5) * 0.06;
        g.userData.ex = -0.28 + (((i * 71) % 10) / 10 - 0.5) * 0.10;
        g.userData.ez = 1.95 + (((i * 29) % 10) / 10 - 0.5) * 0.10;
        g.userData.t0 = 47.1 + i * 0.04; // jatuh beruntun, bukan serentak
        ctx.scene.add(g);
        grains.push(g);
      }
      return {
        frame(t) {
          pulseSteam(wajan, t);
          flickFlame(kompor, t);
          // Butir jatuh cepat dari tangan kiri ke wajan (47-48),
          // lalu diam di atas nasi sampai akhir shot.
          grains.forEach(g => {
            const k = ramp(t, g.userData.t0, g.userData.t0 + 0.6, 0, 1);
            g.visible = t >= 47;
            g.position.set(
              lerp(g.userData.sx, g.userData.ex, k),
              lerp(1.25, 1.05, k * k), // jatuh dipercepat (gravitasi)
              lerp(g.userData.sz, g.userData.ez, k),
            );
          });
        },
        who(t, { J, G }) {
          // Aduk KUAT terus (pola osilasi s02): amplitudo 0,18, ~6 rad/dtk.
          // Tangan kanan saja — tangan kiri bebas menabur via key who.
          J.shR.rotation.x = -1.40 + Math.sin(t * 6) * 0.18;
          J.shR.rotation.z = -0.84 + Math.cos(t * 6) * 0.22;
        },
      };
    },
  },

  // ---- s04-11 (50-53, 3 dtk): tabur daun bawang, FOOD MACRO ----
  // Kompor NYALA, wajan 'nasi-goreng', steam MATI (taburan hijau terbaca),
  // table goods TANPA daun bawang (skipDaunBawang: sudah habis),
  // mangkuk KOSONG. Pose 'menuang' + root (-0,13, 1,34),
  // over shR [-1,51,0,-0,93]. Face happy (via cheer di hooks.who).
  's04-11': {
    set: 'sungai-sela', t0: 50, t1: 53,
    cam: [
      C(50, [0.3, 1.6, 3.6], [-0.1, 1.15, 1.7], 50),
      C(53, [0.3, 1.6, 3.6], [-0.1, 1.15, 1.7], 50), // statis
    ],
    who: [
      // anticipation 3 frame: tangan sedikit lebih rendah, lalu angkat penuh
      Wk(50, -0.13, 1.34, 0, 'menuang', { shR: [-1.30, 0, -0.80] }),
      Wk(50.15, -0.13, 1.34, 0, 'menuang', { shR: [-1.51, 0, -0.93] }),
      Wk(53, -0.13, 1.34, 0, 'menuang', { shR: [-1.51, 0, -0.93] }),
    ],
    build(ctx) {
      buildMeja(ctx);
      const { kompor, wajan } = buildStove(ctx, true);
      wajan.userData.setState('nasi-goreng');
      wajan.userData.setSteam(false); // uap mati supaya hijau terbaca
      const goods = buildTableGoods(ctx, { skipDaunBawang: true });
      emptyMangkuk(goods.mangkuk);
      // Taburan di tangan kanan, 2,5x (rx 1,5).
      const tabur = inHandR(ctx, buildDaunBawangTaburan(), 1.5, 0);
      tabur.scale.setScalar(2.5);
      // Kelompok kedua, 2x — JATUH dari bawah kepalan ke nasi.
      const jatuh = buildDaunBawangTaburan();
      jatuh.scale.setScalar(2);
      jatuh.position.set(-0.28, 1.22, 1.90);
      ctx.scene.add(jatuh);
      return {
        frame(t) {
          flickFlame(kompor, t);
          // Taburan jatuh ~1 dtk (50,8-51,8): y 1,22 -> 1,08,
          // goyang x/z kecil (sebar <= +-0,04), lalu diam di atas nasi.
          // (Wajan 'nasi-goreng' sudah punya daun bawang di atasnya —
          // konsisten dengan hasil akhir.)
          const k = ramp(t, 50.8, 51.8, 0, 1);
          jatuh.position.set(
            -0.28 + Math.sin(k * 2.4) * 0.02,
            lerp(1.22, 1.08, k),
            1.90 + Math.cos(k * 2.0) * 0.02,
          );
          // Tangan kanan kosong setelah taburan terlepas.
          tabur.visible = t < 51.8;
        },
        who(t, { J, G }) {
          cheer(ctx); // happy sepanjang shot (senyum + blush)
        },
      };
    },
  },

  // ---- s04-12 (53-57, 4 dtk): matikan kompor + pindah nasi ke piring ----
  // Kompor API MATI dari awal, wajan awal 'nasi-goreng' (lalu 'kosong'
  // saat nasi pindah), table goods, mangkuk DISEMBUNYIKAN, alas piknik
  // (0,0,2,85) + piring nasi goreng (0, 0,012, 2,85), uap piring NYALA
  // sepanjang shot. Pose 'menyajikan' (P: hipsX 0,15, headX 0,2,
  // mulut 'smile', blush), root (0,0,0,6). Face happy (senyum lebar).
  's04-12': {
    set: 'sungai-sela', t0: 53, t1: 57,
    cam: [
      C(53, [0.15, 0.65, 3.25], [0, 0.05, 2.85], 50),
      C(57, [0.1, 0.5, 2.9], [0, 0.05, 2.85], 50), // SLOW PUSH-IN 0,35 m
    ],
    who: [
      Wk(53, 0, 0.6, 0, 'menyajikan'),
      // anticipation 0,4 dtk: membungkuk ambil wajan (53,5) ...
      Wk(53.5, 0, 0.6, 0, 'menyajikan', { hipsX: 0.4, headX: 0.5 }),
      // ... kembali tegak (54,2)
      Wk(54.2, 0, 0.6, 0, 'menyajikan'),
      // mundur selangkah + senyum lebar (56,2)
      Wk(56.2, 0.1, 0.5, 0, 'menyajikan'),
      Wk(57, 0.1, 0.5, 0, 'menyajikan'),
    ],
    build(ctx) {
      buildMeja(ctx);
      const { kompor, wajan } = buildStove(ctx, false); // api MATI
      wajan.userData.setState('nasi-goreng');
      wajan.userData.setSteam(true); // nasi panas tetap mengepul
      const goods = buildTableGoods(ctx);
      goods.mangkuk.visible = false; // mangkuk disembunyikan
      const alas = buildAlasPiknik();
      alas.position.set(0, 0, 2.85);
      ctx.scene.add(alas);
      const piring = buildPiringNasiGoreng();
      piring.position.set(0, 0.012, 2.85);
      piring.userData.setSteam(true); // uap piring NYALA sepanjang shot
      ctx.scene.add(piring);
      // Piring KOSONG di awal: buildPiringNasiGoreng tidak punya subgroup
      // isi bernama (nasiMound + telur + daun bawang ditambahkan langsung
      // ke group) — jadi sembunyikan semua mesh KECUALI piringnya
      // (LatheGeometry) dan uap (subgroup 'uap', tetap nyala).
      const isiPiring = [];
      piring.traverse(o => {
        if (!o.isMesh) return;
        let p = o, inSteam = false;
        while (p) { if (p === piring.userData.steam) { inSteam = true; break; } p = p.parent; }
        if (o.geometry.type === 'LatheGeometry' || inSteam) return;
        o.visible = false;
        isiPiring.push(o);
      });
      // Posisi kunci wajan (SATU objek wajan dari buildStove — jangan buat kedua).
      const W0 = [-0.28, 1.01, 1.95]; // di atas kompor
      const W1 = [-0.10, 1.35, 2.60]; // di atas piring, miring menuang
      const W2 = [-0.50, 0.87, 2.30]; // diletakkan di tepi meja
      return {
        frame(t) {
          // Wajan BUSUR kompor -> piring (54-55,5): lerp + busur naik
          // +0,25 di tengah + miring menuang rx ~0,6.
          let px = W0[0], py = W0[1], pz = W0[2], rx = 0;
          if (t >= 54) {
            const u = ramp(t, 54, 55.5, 0, 1);
            px = lerp(W0[0], W1[0], u);
            py = lerp(W0[1], W1[1], u) + Math.sin(u * Math.PI) * 0.25;
            pz = lerp(W0[2], W1[2], u);
            rx = lerp(0, 0.6, u);
          }
          // Wajan kembali diletakkan di tepi meja (55,5-56,5), tegak lagi.
          if (t >= 55.5) {
            const u = ramp(t, 55.5, 56.5, 0, 1);
            px = lerp(W1[0], W2[0], u);
            py = lerp(W1[1], W2[1], u);
            pz = lerp(W1[2], W2[2], u);
            rx = lerp(0.6, 0, u);
          }
          wajan.position.set(px, py, pz);
          wajan.rotation.x = rx;
          // NASI PINDAH (t=55,3): isi piring muncul + wajan jadi 'kosong'
          // (uap wajan ikut mati via setState). Bentuk if/else supaya
          // scrubbing mundur juga benar.
          if (t >= 55.3) {
            isiPiring.forEach(m => { m.visible = true; });
            wajan.userData.setState('kosong');
          } else {
            isiPiring.forEach(m => { m.visible = false; });
            wajan.userData.setState('nasi-goreng');
          }
          pulseSteam(wajan, t);
          pulseSteam(piring, t);
        },
        who(t, { J, G }) {
          // Senyum lebar + blush saat mundur selangkah (56,2 -> akhir).
          if (t >= 56.2) cheer(ctx, true);
        },
      };
    },
  },
};

// BEATS PER SHOT (1 baris/shot):
// s04-09 (41-45): angkat botol 3f -> miring 6f (42,25-42,5) -> stream kecap tumbuh 42,5-43,0 -> nasi putih jadi nasi goreng di t=44 -> botol tegak + puas.
// s04-10 (45-50): aduk kuat terus (osilasi shR amp 0,18, 6 rad/dtk) -> tangan kiri menabur 47,2-48,2 + 6 butir putih jatuh 47,1-47,8 -> kembali aduk; uap tetap nyala.
// s04-11 (50-53): angkat tangan 3f -> taburan 2,5x di tangan + kelompok 2x jatuh 50,8-51,8 (y 1,22->1,08) -> mendarat di nasi; uap wajan MATI, face happy.
// s04-12 (53-57): api mati -> membungkuk ambil wajan 53,5-54,2 -> wajan busur ke piring 54-55,5 (naik +0,25, miring 0,6) -> nasi pindah + wajan kosong 55,3 -> wajan ke tepi meja 55,5-56,5 -> mundur + senyum lebar 56,2; slow push-in 0,35 m.
// PRINSIP 12 YANG DIPAKAI: anticipation (angkat botol/tangan 3f, membungkuk 0,4 dtk s12), arcs (miring botol, busur wajan +0,25, butir/taburan jatuh melengkung), squash & stretch (settle lengan kembali tegak), slow in/out (semua ramp() = smoothstep), timing/spacing (tuang 0,5 dtk, jatuh dipercepat k*k, aduk 6 rad/dtk), staging (close-up kecap, macro ketat aduk, food macro tabur, push-in piring), follow-through/overlap (uap berdenyut, api berkedip), appeal (cheer senyum+blush di akhir 09/11/12), exaggeration (osilasi aduk amp 0,18 + senyum lebar 1,5x di s12).
// YANG TIDAK BISA DIVERIFIKASI SENDIRI: (1) render visual — tidak ada render di tugas ini (koordinator yang tes); kontak tangan->wajan/botol/taburan hanya dari nilai pose v4 + perkiraan posisi tangan dunia, belum diukur dari gambar (skill render_legibility_check mensyaratkan cek di gambar penuh). (2) Posisi butir garam di s10 memakai perkiraan tangan kiri dunia (-0,35, 1,25, 1,85) dari task — belum dihitung ulang dari localToWorld shL (hooks.frame jalan SEBELUM pose diterapkan, jadi posisi tangan frame itu = pose frame sebelumnya). (3) Wajan s12 TIDAK ditempel ke tangan saat dibawa (bergerak di hooks.frame mengikuti busur waktu, bukan grip) — tangan hanya mendekati via pose membungkuk; perlu cek visual apakah tangan dan gagang wajan tampak menyatu. (4) Ujung gagang wajan di posisi akhir s12 (-0,5, 0,87, 2,3) menjorok ~0,33 m melewati tepi meja selatan (meja z maks 2,35, gagang sampai z ~2,68) — mengikuti angka task, tapi perlu cek visual apakah overhang itu tampak wajar. (5) Face 'happy' TIDAK dipakai sebagai key face (applyPose me-reset lengan ke pose dasar B) — senyum/blush diberikan via cheer() di hooks.who; perlu cek visual bahwa mulut senyum tidak tertimpa applyPose tiap frame (cheer jalan setelahnya, jadi seharusnya aman).
