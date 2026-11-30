// Scene 04 EP02 — segmen s04-01..s04-04 (t 0-20, waktu RELATIF per segmen).
// Pola = najmi-ep01/najmi-3d-vector/anim.js (C/Wk/span/snap/mix, hooks.frame
// dulu -> kamera -> pose -> walk -> hooks.who). Ground truth v4: SPEC.md §3.
// Kamera = S04_CAMS v3 (nilai TIDAK diubah, hanya drift/push-in kecil).
// ry = 0 di semua shot; Najmi menghadap +z. Lengan satu silinder (el dummy).
import { C, Wk, mat, box, L, buildMeja, inHandR, inHandL, pourBottle, makeStream, updateStream, addStream, addEggCrack, buildStove, buildTableGoods, buildTas, emptyMangkuk, cheer, pulseSteam, flickFlame, ramp, lerp, sm } from './s04-common.js';
import { buildKomporPortable, buildWajan, buildSpatula, buildPisau, buildTalenan, buildBawangMerah, buildBawangMerahIrisan, buildBawangPutih, buildDaunBawang, buildDaunBawangTaburan, buildKecapManis, buildBotolMinyak, buildMangkukNasi, buildPiringNasiGoreng, buildGaramMerica, buildAlasPiknik, buildTasMasak, buildMejaMasak } from './props-masak.js';

// Wajah fokus (override di hooks.who — pose P tetap pegang lengan, jadi
// JANGAN pakai face 'focused' di key who: applyPose('focused') akan
// menimpa bahu pose masak). Mulut line + alis tegas.
const focusedFace = (J) => {
  J.mouth.visible = true; J.mouthO.visible = false; J.mouthSmile.visible = false;
  J.mouth.scale.set(0.9, 0.3, 0.4);
  J.browL.rotation.z = -0.3; J.browR.rotation.z = 0.3;
  J.blushL.visible = J.blushR.visible = false; J.tongue.visible = false;
};

// ---- s04-01: wide establishing (0-5) -------------------------------------
// Meja KOSONG + tas TERTUTUP (-0,9, 0, 1,4) ry 0,4. Pose memilih-tempat.
// P memilih-tempat sudah punya shR [-2.0,0,0.35] (menunjuk) + headY 0,3:
// key awal menimpa shR ke bawah, lengan baru naik di 1,62 (kepala dulu).
const S01_POINT = { headY: 0.05, shR: [-2.0, 0, 0.35] };
const S01_DOWN = { headY: 0.05, shR: [0.1, 0, 0.1] };

// ---- s04-03: pasang kompor (10-15) ---------------------------------------
// Over v4 (SPEC §3.2): root (-0,25, 1,32), hipsX 0,37, headX 0,6,
// shR [-1,14,0,-0,43], shL [-1,14,0,0,32].
const S03_OVER = { hipsX: 0.37, headX: 0.6, shR: [-1.14, 0, -0.43], shL: [-1.14, 0, 0.32] };

export const SEG_A = {
  's04-01': {
    set: 'sungai-sela', t0: 0, t1: 5,
    cam: [
      C(0, [0, 5, 15], [0, 1.2, -4], 55),
      C(5, [0, 4.7, 14.3], [0, 1.2, -3], 55), // drift pelan turun + maju
    ],
    who: [
      Wk(0, 0, 0.6, 0, 'memilih-tempat', { headY: -0.5, shR: [0.1, 0, 0.1] }),
      Wk(0.75, 0, 0.6, 0, 'memilih-tempat', { headY: 0.5, shR: [0.1, 0, 0.1] }),
      Wk(1.5, 0, 0.6, 0, 'memilih-tempat', { headY: 0.05, shR: [0.1, 0, 0.1] }),
      Wk(1.62, 0, 0.6, 0, 'memilih-tempat', S01_POINT), // kepala dulu, lengan +3 frame
      Wk(2.5, 0, 0.6, 0, 'memilih-tempat', { ...S01_POINT, rootY: -0.02 }), // squash saat menunjuk
      Wk(2.62, 0, 0.62, 0, 'memilih-tempat', { shR: [0, 0, 0.1] }, { walk: true, e: 'l' }),
      Wk(5, 0, 1.35, 0, 'memilih-tempat', { shR: [0, 0, 0.1] }, { walk: true, e: 'l' }),
    ],
    build(ctx) {
      buildMeja(ctx);
      buildTas(ctx, { open: false, x: -0.9, z: 1.4, ry: 0.4 });
      return {
        who(t, { J }) { cheer(ctx, true); }, // senyum lebar + blush (01/12)
      };
    },
  },

  's04-02': {
    set: 'sungai-sela', t0: 5, t1: 10,
    cam: [
      C(5, [-3.4, 1.7, 4.4], [-0.4, 0.7, 1.2], 50),
      C(10, [-3.3, 1.65, 4.25], [-0.4, 0.7, 1.2], 50), // push-in ringan (~0,19 m)
    ],
    who: [
      // Jongkok: lutut dulu 0,3 dtk (key 5 = kaki masih lurus, 5,3 = jongkok penuh).
      Wk(5, 0, 0.6, 0, 'jongkok', { rootY: 0, hipL: [0, 0, 0], hipR: [0, 0, 0], kneeL: 0.05, kneeR: 0.05 }),
      Wk(5.3, 0, 0.6, 0, 'jongkok'),
      Wk(5.5, 0, 0.6, 0, 'jongkok'), // tangan hover 3 frame di atas flap...
      Wk(5.62, 0, 0.6, 0, 'jongkok'),
      Wk(6.2, 0, 0.6, 0, 'jongkok', { shL: [-0.9, 0, 0.3], shR: [-0.9, 0, -0.3] }), // ...lalu tarik flap
      Wk(7.0, 0, 0.6, 0, 'jongkok'), // tangan kembali ke depan, siap angkat
      Wk(7.5, 0, 0.6, 0, 'jongkok', { rootY: -0.26 }), // squash: badan turun dulu
      Wk(9.0, 0, 0.6, 0, 'jongkok', { rootY: -0.14 }), // naik bersama beban
      Wk(10, 0, 0.6, 0, 'jongkok'), // settle kembali ke jongkok P
    ],
    build(ctx) {
      buildMeja(ctx);
      buildTas(ctx, { open: true, x: -1.0, z: 1.2, ry: 0.5 });
      // Kompor + wajan TIDAK pakai buildStove (itu langsung ke layout):
      // mulai di atas tas terbuka, diantar hooks.frame ke posisi layout.
      const kompor = buildKomporPortable();
      kompor.userData.setFlame(false); // api MATI sepanjang shot
      ctx.scene.add(kompor);
      const wajan = buildWajan();
      wajan.userData.setState('kosong');
      ctx.scene.add(wajan);
      const START = { x: -1.0, y: 0.45, z: 1.2 }; // kompor di atas tas terbuka
      const END_K = L.kompor.world; // [-0,28, 0,85, 1,95]
      const END_W = L.wajan.world; // [-0,28, 1,01, 1,95] (kompor +0,16)
      kompor.position.set(START.x, START.y, START.z);
      wajan.position.set(START.x, START.y + 0.16, START.z);
      return {
        frame(t) {
          // Angkat 7-9: lerp + BUSUR (naik 0,15 di tengah lintasan).
          const u = ramp(t, 7, 9, 0, 1);
          let y = lerp(START.y, END_K[1], u) + Math.sin(u * Math.PI) * 0.15;
          // Letakkan 9-9,5: settle overshoot 0,02 ke bawah lalu kembali.
          if (t >= 9 && t < 9.5) y -= 0.02 * Math.sin(((t - 9) / 0.5) * Math.PI);
          kompor.position.set(lerp(START.x, END_K[0], u), y, lerp(START.z, END_K[2], u));
          wajan.position.set(kompor.position.x, y + 0.16, kompor.position.z);
        },
        who(t, { J }) {
          if (t < 9.3) focusedFace(J); // fokus saat buka tas + angkat
          else cheer(ctx, false); // happy tipis saat kompor mendarat
        },
      };
    },
  },

  's04-03': {
    set: 'sungai-sela', t0: 10, t1: 15,
    cam: [
      C(10, [2.2, 1.6, 4.6], [-0.1, 1.1, 1.5], 50),
      C(15, [2.1, 1.55, 4.5], [-0.1, 1.1, 1.5], 50), // push-in ringan (~0,15 m)
    ],
    who: [
      Wk(10, -0.25, 1.32, 0, 'membungkuk', { hipsX: 0.25, headX: 0.4, shR: [-0.7, 0, -0.3], shL: [-0.7, 0, 0.2] }),
      Wk(10.5, -0.25, 1.32, 0, 'membungkuk', S03_OVER), // membungkuk penuh
      Wk(10.8, -0.25, 1.32, 0, 'membungkuk', S03_OVER), // tangan hover 0,3 dtk
      Wk(13.0, -0.25, 1.32, 0, 'membungkuk', S03_OVER),
      // Api menyala di tekan ke-2 (t=13): kepala angkat sedikit.
      Wk(13.5, -0.25, 1.32, 0, 'membungkuk', { ...S03_OVER, headX: 0.45 }),
      Wk(15, -0.25, 1.32, 0, 'membungkuk', { ...S03_OVER, headX: 0.45 }),
    ],
    build(ctx) {
      buildMeja(ctx);
      const { kompor, wajan } = buildStove(ctx, false); // api MATI di awal
      wajan.userData.setState('kosong');
      return {
        frame(t) {
          if (t < 13) { kompor.userData.setFlame(false); return; }
          // Tekan ke-2 (t=13): api NYALA, scale 0->1 dalam 6 frame (0,25 dtk).
          kompor.userData.setFlame(true);
          const g = Math.max(ramp(t, 13, 13.25, 0, 1), 0.001);
          flickFlame(kompor, t, 0.06);
          kompor.userData.flame.scale.multiplyScalar(g);
        },
        who(t, { J }) {
          // Tekan tombol 2x (4 frame = 0,17 dtk sekali): tangan kanan
          // menekan kecil — dip di shR.x sebesar 0,08, bentuk sinus.
          for (const t0 of [11.0, 13.0]) {
            if (t >= t0 && t < t0 + 0.17) {
              J.shR.rotation.x -= 0.08 * Math.sin(((t - t0) / 0.17) * Math.PI);
            }
          }
          if (t < 13.3) focusedFace(J);
          else cheer(ctx, false); // happy tipis saat api menyala
        },
      };
    },
  },

  's04-04': {
    set: 'sungai-sela', t0: 15, t1: 20,
    cam: [
      C(15, [0.15, 1.35, 3.2], [0.15, 0.87, 1.6], 50),
      C(20, [0.14, 1.33, 3.15], [0.15, 0.87, 1.6], 50), // macro: drift mikro saja
    ],
    who: [
      // Pose memotong statis (root v4 (-0,26, 1,16), P: hipsX 0,29,
      // headX 0,65, shR [-1,15,0,0,26], shL [-0,90,0,0,33]); osilasi
      // potong dikerjakan hooks.who pada J.shR.rotation.x.
      Wk(15, -0.26, 1.16, 0, 'memotong'),
      Wk(20, -0.26, 1.16, 0, 'memotong'),
    ],
    build(ctx) {
      buildMeja(ctx);
      const { kompor, wajan } = buildStove(ctx, true); // kompor NYALA
      wajan.userData.setState('kosong');
      buildTableGoods(ctx);
      // Pisau di tangan kanan (solver FK v4: rx 2,11, ry -0,59 — ujung
      // bilah di bawang merah (0,10, 0,87, 1,80)).
      inHandR(ctx, buildPisau(), 2.11, -0.59);
      // 3 kelompok irisan kecil (skala 0,6, menyebar di talenan) — reveal
      // berurutan di hooks.frame, 1 kelompok per tebasan. Awal: sembunyi.
      const groups = [
        { p: [0.22, 0.87, 2.05], ry: 0.9 },
        { p: [0.30, 0.87, 2.12], ry: 0.4 },
        { p: [0.36, 0.87, 2.06], ry: 1.2 },
      ].map(({ p, ry }) => {
        const g = buildBawangMerahIrisan();
        g.scale.setScalar(0.6);
        g.position.set(...p);
        g.rotation.y = ry;
        g.visible = false;
        ctx.scene.add(g);
        return g;
      });
      // Tebasan: t=15,8 / 16,9 / 18,0 / 19,1. Tiap siklus 7 frame
      // (0,29 dtk): anticipation 3 frame -> tebas 2 frame -> settle 2.
      // Dampak (ujung tebas) = tChop + 5/7 siklus.
      const CHOPS = [15.8, 16.9, 18.0, 19.1];
      const DUR = 7 / 24;
      const IMPACT = CHOPS.map(c => c + (5 / 7) * DUR); // 16,01 / 17,11 / 18,21
      return {
        frame(t) {
          // Reveal irisan 1-3 di momen dampak tebasan 1-3.
          groups[0].visible = t >= IMPACT[0];
          groups[1].visible = t >= IMPACT[1];
          groups[2].visible = t >= IMPACT[2];
        },
        who(t, { J }) {
          // Osilasi potong di shR.x sekitar -1,15 (nilai P memotong):
          // angkat (anticipation, -1,15 -> -1,45) -> tebas cepat
          // (-1,45 -> -0,95) -> settle kembali (-0,95 -> -1,15).
          // Tangan kiri menahan bawang: diam (nilai P shL -0,90).
          for (const c0 of CHOPS) {
            if (t >= c0 && t < c0 + DUR) {
              const p = (t - c0) / DUR;
              if (p < 3 / 7) J.shR.rotation.x = lerp(-1.15, -1.45, sm(p / (3 / 7)));
              else if (p < 5 / 7) J.shR.rotation.x = lerp(-1.45, -0.95, sm((p - 3 / 7) / (2 / 7)));
              else J.shR.rotation.x = lerp(-0.95, -1.15, sm((p - 5 / 7) / (2 / 7)));
              break;
            }
          }
          // Face focused: pose memotong sudah bawa mulut line + alis
          // tegas ([-0,3, 0,3]) — tidak perlu override.
        },
      };
    },
  },
};

// ---------------------------------------------------------------------------
// BEATS (1 baris/shot):
// s04-01 (0-5): menoleh sapu kiri-kanan 0-1,5 -> kepala dulu 1,5 lalu lengan menunjuk +3 frame -> squash 0,02 -> jalan ke meja 2,5-5 (walk, e:'l').
// s04-02 (5-10): lutut dulu 0,3 dtk -> jongkok -> hover 3 frame + tarik flap -> angkat kompor+wajan 2 tangan BUSUR +0,15 (7-9) -> letak + settle overshoot 0,02.
// s04-03 (10-15): membungkuk (hover tangan 0,3 dtk) -> tekan tombol 2x @11,0 & 13,0 (4 frame, dip shR.x 0,08) -> api NYALA di tekan ke-2, flame scale 0->1 dlm 6 frame -> kepala angkat (headX 0,6->0,45).
// s04-04 (15-20): macro potong — 4 tebasan @15,8/16,9/18,0/19,1, tiap 7 frame (angkat 3 -> tebas 2 -> settle 2, osilasi shR.x -1,15/-1,45/-0,95) -> 3 kelompok irisan reveal di momen dampak.
// PRINSIP (12 Disney, per SPEC §6): 01 head leads + anticipation (kepala dulu, lengan +3 frame) + squash (rootY -0,02) + walk cycle dari jarak + follow-through syal (tidak dibuat — tak ada joint syal di J); 02 anticipation (lutut dulu, hover) + arcs (busur +0,15) + squash & stretch (rootY -0,26 -> -0,14) + settle/overshoot 0,02; 03 anticipation (hover 0,3 dtk) + timing (tekan 4 frame) + staging (api scale-in 6 frame) + head lift (appeal); 04 anticipation (angkat pisau) + timing/spacing (tebas 2 frame cepat vs angkat 3 frame) + staging macro on-axis + overlap (tangan kiri diam menahan bawang).
// YANG TIDAK BISA DIVERIFIKASI SENDIRI (tanpa render): (1) keterbacaan HP — kontak tangan->tas/kompor/pisau-bawang hanya dari nilai joint/solver v4, belum dicek di gambar render; (2) apakah kompor+wajan di atas tas (start -1,0/0,45/1,2) tidak clipping flap/pegangan tas & apakah busur +0,15 tidak menembus meja saat mendarat; (3) apakah flame scale-in + flickFlame tidak membuat api berkedip aneh di frame pertama nyala; (4) apakah walk-cycle s04-01 (ayun dari jarak tempuh) sinkron dengan langkah kaki di render — walkPhase dihitung anim-scene04.js, bukan di file ini; (5) apakah 3 kelompok irisan skala 0,6 terbaca di macro (bukan terlalu kecil/rapat) — butuh cek visual; (6) face swap: tidak ada key ekspresi berjarak <0,3 dtk (face dipegang pose P + override hooks.who), tapi transisi focused->happy via hooks.who belum dilihat mata.
// DEVIASI DARI SPEC/TUGAS: (a) s04-01 jalan 0,6 -> 1,35 (0,75 m, ~2 langkah ayun) bukan 1,2 m/3 langkah penuh — 1,2 m akan mendaratkan Najmi di z=1,8 = DI DALAM tapak meja (tepi depan z=1,65); (b) s04-04: 4 tebasan tapi hanya 3 kelompok irisan (tebasan ke-4 tanpa reveal baru — potong ulang); (c) s04-02 "buka flap" hanya digerakkan tangan (key hover+tarik) — geometri flap tas open=true sudah terlipat ke belakang sejak build, tidak ada animasi flap; (d) s04-01 follow-through syal tidak dibuat (tidak ada joint syal di J).
