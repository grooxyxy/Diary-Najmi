// Scene 04 EP02 — segmen s04-05..s04-08 (t 20-41, 9:16 vertikal, Sakura toon + makanan PBR).
// Worker B. Ground truth: SPEC.md + stills v4 (index.html blok s04) + pola anim.js EP01
// (hooks.frame = benda, hooks.who = sendi + apa pun yang butuh posisi tangan dunia).
// Semua root/over/kamera = nilai v4 — tidak digeser. ry = 0 di semua shot.
import { C, Wk, mat, box, L, buildMeja, inHandR, inHandL, pourBottle, makeStream, updateStream, addStream, addEggCrack, buildStove, buildTableGoods, buildTas, emptyMangkuk, cheer, pulseSteam, flickFlame, ramp, lerp, sm } from './s04-common.js';
import { buildKomporPortable, buildWajan, buildSpatula, buildPisau, buildTalenan, buildBawangMerah, buildBawangMerahIrisan, buildBawangPutih, buildDaunBawang, buildDaunBawangTaburan, buildKecapManis, buildBotolMinyak, buildMangkukNasi, buildPiringNasiGoreng, buildGaramMerica, buildAlasPiknik, buildTasMasak, buildMejaMasak } from './props-masak.js';

export const SEG_B = {
  // ---- s04-05 (20-24): tuang minyak, CLOSE-UP ----
  's04-05': {
    set: 'sungai-sela', t0: 20, t1: 24,
    cam: [
      C(20, [-0.5, 1.5, 3.4], [0.04, 1.15, 1.57], 50),
      C(24, [-0.45, 1.45, 3.25], [0.04, 1.15, 1.57], 50), // push-in ringan 0,15 m
    ],
    who: [
      Wk(20, -0.15, 1.20, 0, 'menuang'), // face 'menuang' = mulut 'o' + fokus (SPEC §3.2/§6.05)
      Wk(24, -0.15, 1.20, 0, 'menuang'),
    ],
    build(ctx) {
      buildMeja(ctx);
      const { kompor, wajan } = buildStove(ctx, true);
      wajan.userData.setState('minyak');
      wajan.userData.setSteam(false); // uap wajan mulai s04-06
      const goods = buildTableGoods(ctx);
      goods.minyakTbl.visible = false; // botolnya sedang dipegang
      const wrap = pourBottle(ctx, buildBotolMinyak, 1.90, 0.19);
      const stream = makeStream(ctx, { color: 0xe8c33c, mouthY: 0.10, r: 0.009, opacity: 0.75 });
      return {
        frame(t) { flickFlame(kompor, t); },
        who(t, { J }) {
          // Anticipation: lengan kanan naik sedikit selama 1 detik pertama
          // (botol diangkat ke atas wajan), lalu miring 6 frame (busur).
          J.shR.rotation.x -= 0.10 * ramp(t, 20, 21, 0, 1);
          // Botol: 1,45 (dipegang tegak) -> 1,90 (miring penuh v4, selesai 21,5),
          // ditegakkan lagi 0,3 detik terakhir. Delta 0,45 rad di sekitar nilai
          // v4 yang terverifikasi — nilai tegak eksak tidak ada di ground truth.
          const tiltU = ramp(t, 21.25, 21.5, 0, 1) - ramp(t, 23.7, 24, 0, 1);
          wrap.rotation.x = 1.45 + 0.45 * Math.min(1, Math.max(0, tiltU));
          // Stream: tumbuh 21,5 -> 22, penuh, mati 0,3 detik terakhir.
          // Dihitung ulang tiap frame dari mulut botol (ikut tangan) — hooks.who.
          const grow = ramp(t, 21.5, 22.0, 0, 1) * (1 - ramp(t, 23.7, 24, 0, 1));
          updateStream(ctx, stream, wrap, -0.28, 1.03, 1.95, { mouthY: 0.10 }, grow);
        },
      };
    },
  },

  // ---- s04-06 (24-30): bawang masuk + aduk, CLOSE-UP on-axis ----
  's04-06': {
    set: 'sungai-sela', t0: 24, t1: 30,
    cam: [
      C(24, [-0.66, 1.3, 3.5], [-0.17, 1.0, 1.5], 50), // on-axis tangan -> wajan (v3)
      C(30, [-0.66, 1.3, 3.5], [-0.17, 1.0, 1.5], 50),
    ],
    who: [
      Wk(24, -0.15, 1.20, 0, 'mengaduk'),
      Wk(28.5, -0.15, 1.20, 0, 'mengaduk'),
      // Senyum 1 detik terakhir: face swap DISKRET terjadi di TENGAH interval
      // (SPEC §2) — pasangan key 28,5/29,5 menaruh swap tepat di t=29.
      // over membawa sendi pose 'mengaduk' penuh: face 'happy' saja akan
      // me-reset lengan via applyPose (ekspresi B = lengan turun).
      Wk(29.5, -0.15, 1.20, 0, 'happy', { headX: 0.3, hipsX: 0.45, shL: [-0.94, 0, -0.25], shR: [-1.40, 0, -0.84] }),
      Wk(30, -0.15, 1.20, 0, 'happy', { headX: 0.3, hipsX: 0.45, shL: [-0.94, 0, -0.25], shR: [-1.40, 0, -0.84] }),
    ],
    build(ctx) {
      buildMeja(ctx);
      const { kompor, wajan } = buildStove(ctx, true);
      wajan.userData.setState('minyak'); // bawang masuk di TENGAH shot (t=25), bukan di awal
      wajan.userData.setSteam(true);
      buildTableGoods(ctx);
      inHandR(ctx, buildSpatula(), 1.26, 0.73); // ujung bilah DI isi wajan (-0,28, 1,04, 1,95)
      let bawangIn = false;
      return {
        frame(t) {
          flickFlame(kompor, t);
          pulseSteam(wajan, t);
          if (!bawangIn && t >= 25) { bawangIn = true; wajan.userData.setState('bawang'); }
        },
        who(t, { J }) {
          // Aduk melingkar terus-menerus — pola s02 anim.js (osilasi bahu).
          J.shR.rotation.x = -1.40 + Math.sin(t * 5) * 0.15;
          J.shR.rotation.z = -0.84 + Math.cos(t * 5) * 0.20;
        },
      };
    },
  },

  // ---- s04-07 (30-36): pecah telur + orak-arik, CLOSE-UP ----
  's04-07': {
    set: 'sungai-sela', t0: 30, t1: 36,
    cam: [
      C(30, [-0.4, 1.5, 3.1], [-0.1, 1.15, 1.6], 50),
      C(36, [-0.4, 1.5, 3.1], [-0.1, 1.15, 1.6], 50),
    ],
    who: [
      Wk(30, -0.14, 1.30, 0, 'memecah-telur'),
      Wk(34.5, -0.14, 1.30, 0, 'memecah-telur'),
      // Senyum di detik terakhir — swap diskret di tengah interval 34,5/35,5 = t=35.
      // over membawa sendi pose 'memecah-telur' penuh (alasan sama seperti s04-06).
      Wk(35.5, -0.14, 1.30, 0, 'happy', { headX: 0.3, hipsX: 0.33, shL: [-1.34, 0, 0.10], shR: [-1.42, 0, -0.65] }),
      Wk(36, -0.14, 1.30, 0, 'happy', { headX: 0.3, hipsX: 0.33, shL: [-1.34, 0, 0.10], shR: [-1.42, 0, -0.65] }),
    ],
    build(ctx) {
      buildMeja(ctx);
      const { kompor, wajan } = buildStove(ctx, true);
      wajan.userData.setState('bawang'); // -> 'telur' di momen kuning mendarat (t=32,8)
      wajan.userData.setSteam(true);
      buildTableGoods(ctx);
      const { h1, h2, yolk } = addEggCrack(ctx);
      // Spatula orak-arik: tergeletak di tepi meja sampai handoff 33,5.
      const tableSpatula = buildSpatula();
      tableSpatula.position.set(0.45, 0.87, 2.05);
      tableSpatula.rotation.set(-0.10, 0.5, 0); // hampir horizontal
      ctx.scene.add(tableSpatula);
      const spatulaHand = inHandR(ctx, buildSpatula(), 1.51, 0.11);
      spatulaHand.visible = false; // muncul di handoff
      let yolkDropped = false, yolkStart = null, handedOff = false, telurIn = false;
      const DROP_T = 32.47, FALL = 8 / 24, LAND_T = 32.8; // jatuh 8 frame, mendarat 32,8
      return {
        frame(t) {
          flickFlame(kompor, t);
          pulseSteam(wajan, t);
          // Kuning JATUH: lepas dari tangan kiri (reparent ke scene, posisi
          // dunia dipertahankan), lalu turun dipercepat (kuadrat — jatuh
          // lebih cepat dari naik). hooks.frame jalan sebelum pose frame
          // ini diterapkan, jadi posisi dunia = pose frame sebelumnya;
          // kepalan diam (hover) saat itu, selisih < 1 frame, diabaikan.
          if (!yolkDropped && t >= DROP_T) {
            ctx.scene.updateMatrixWorld(true);
            yolkStart = new ctx.THREE.Vector3();
            yolk.getWorldPosition(yolkStart);
            ctx.scene.attach(yolk);
            yolkDropped = true;
          }
          if (yolkDropped) {
            const u = Math.min(1, Math.max(0, (t - DROP_T) / FALL));
            yolk.position.set(yolkStart.x, yolkStart.y - (yolkStart.y - 1.05) * u * u, yolkStart.z);
            if (!telurIn && t >= LAND_T) {
              telurIn = true;
              wajan.userData.setState('telur');
              yolk.visible = false; // kuning kini bagian isi wajan 'telur'
            }
          }
        },
        who(t, { J }) {
          // Anticipation: kedua kepalan naik sedikit (4 frame), lalu hover.
          const lift = 0.06 * ramp(t, 30, 30.17, 0, 1);
          J.shL.rotation.x -= lift;
          J.shR.rotation.x -= lift;
          // Ketuk + tarik belah: cangkang berpisah ±x (6 frame dari t=32).
          const sep = ramp(t, 32, 32.25, 0, 1);
          h1.position.x = -0.03 * sep;
          h2.position.x = 0.03 * sep;
          // Handoff spatula 33,5: samakan transform spatula meja dengan
          // spatula tangan di frame ini, lalu tukar visibilitas — tidak
          // ada lompatan posisi spatula yang dipegang. Cangkang kanan
          // disembunyikan: tangan itu kini menggenggam spatula (gagang
          // spatula dan cangkang berbagi titik genggam yang sama).
          if (!handedOff && t >= 33.5) {
            handedOff = true;
            ctx.scene.updateMatrixWorld(true);
            const grip = J.shR.localToWorld(new ctx.THREE.Vector3(0, -0.53, 0.04));
            const q = new ctx.THREE.Quaternion();
            spatulaHand.getWorldQuaternion(q);
            tableSpatula.position.copy(grip);
            tableSpatula.quaternion.copy(q);
            tableSpatula.visible = false;
            spatulaHand.visible = true;
            h2.visible = false;
          }
          // Orak-arik 2-3 sapuan (osilasi seperti 06, amplitudo 0,12),
          // fade-in 0,4 detik supaya tidak lompat di frame handoff.
          if (t >= 33.5) {
            const env = ramp(t, 33.5, 33.9, 0, 1);
            J.shR.rotation.x = -1.42 + Math.sin(t * 5) * 0.12 * env;
            J.shR.rotation.z = -0.65 + Math.cos(t * 5) * 0.12 * env;
          }
        },
      };
    },
  },

  // ---- s04-08 (36-41): masukkan nasi, MEDIUM ----
  's04-08': {
    set: 'sungai-sela', t0: 36, t1: 41,
    cam: [
      C(36, [-2.2, 1.7, 4.6], [-0.1, 1.0, 1.6], 50),
      C(41, [-2.2, 1.7, 4.6], [-0.1, 1.0, 1.6], 50),
    ],
    who: [
      Wk(36, -0.14, 1.11, 0, 'mengaduk', { hipsX: 0.47, shL: [-1.69, 0, -0.05], shR: [-1.56, 0, -0.61] }),
      Wk(41, -0.14, 1.11, 0, 'mengaduk', { hipsX: 0.47, shL: [-1.69, 0, -0.05], shR: [-1.56, 0, -0.61] }),
    ],
    build(ctx) {
      buildMeja(ctx);
      const { kompor, wajan } = buildStove(ctx, true);
      wajan.userData.setState('kosong'); // nasi masuk di momen miring penuh (t=38,5)
      wajan.userData.setSteam(true); // uap tampil begitu isi ada (setState 'nasi-putih')
      const goods = buildTableGoods(ctx);
      goods.mangkuk.visible = false; // mangkuknya sedang dipegang
      const bowlHand = buildMangkukNasi();
      emptyMangkuk(bowlHand); // KOSONG — nasinya sudah di wajan
      inHandL(ctx, bowlHand, 2.6, 0.2);
      inHandR(ctx, buildSpatula(), 1.51, 0.11);
      let nasiIn = false;
      return {
        frame(t) {
          flickFlame(kompor, t);
          pulseSteam(wajan, t);
          if (!nasiIn && t >= 38.5) { nasiIn = true; wajan.userData.setState('nasi-putih'); }
        },
        who(t, { J }) {
          // Anticipation: lengan kiri angkat sedikit (3 frame).
          J.shL.rotation.x -= 0.05 * ramp(t, 36, 36.13, 0, 1);
          // Mangkuk miring bertahap 2,6 -> 2,0, miring PENUH di 38,5
          // (saat nasi masuk), kembali tegak 39,3 -> 40,3.
          const tiltU = ramp(t, 36.13, 38.5, 0, 1) * (1 - ramp(t, 39.3, 40.3, 0, 1));
          bowlHand.rotation.x = 2.6 - 0.6 * tiltU;
          // Aduk 2x setelah nasi masuk (osilasi kecil, amplitudo 0,1),
          // fade-in 0,4 detik supaya tidak lompat.
          if (t >= 38.5) {
            const env = ramp(t, 38.5, 38.9, 0, 1);
            J.shR.rotation.x = -1.56 + Math.sin(t * 5) * 0.10 * env;
            J.shR.rotation.z = -0.61 + Math.cos(t * 5) * 0.10 * env;
          }
        },
      };
    },
  },
};

// BEATS (1 baris/shot):
// s04-05: angkat botol 20-21 -> miring busur 21,25-21,5 -> stream tumbuh 21,5-22, penuh s/d 23,7 -> botol tegak + stream mati 23,7-24. Prinsip: anticipation, arcs, slow in/out (stream tumbuh), follow-through (lengan naik dulu, botol ikut).
// s04-06: wajan 'minyak' -> 'bawang' di 25 -> aduk melingkar terus (osilasi bahu pola s02) -> kepala angkat + senyum di 29 (face swap diskret di tengah interval 28,5/29,5). Prinsip: transisi makanan di tengah shot, secondary motion (uap berdenyut), staging (on-axis), squash/antisipasi lewat angkat kepala.
// s04-07: kepalan naik 30-30,17 -> ketuk + cangkang berpisah 32-32,25 -> kuning jatuh dipercepat 32,47-32,8 -> wajan 'telur' 32,8 -> handoff spatula 33,5 (transform disamakan, tanpa lompatan) -> orak-arik 2-3 sapuan -> senyum di 35. Prinsip: anticipation, arcs (pisah cangkang), timing (jatuh kuadrat lebih cepat dari naik), staging, appeal (senyum akhir).
// s04-08: lengan kiri angkat 36-36,13 -> mangkuk miring bertahap ke 2,0, penuh di 38,5 -> nasi masuk ('nasi-putih') 38,5 -> aduk 2x -> mangkuk tegak 39,3-40,3. Prinsip: anticipation, slow in/out (miring bertahap), transisi makanan di momen miring penuh, secondary motion (uap).
// PRINSIP 12 YANG DIPAKAI: anticipation, staging, arcs, timing, slow in/out, follow-through, secondary action (uap/api), appeal, squash & stretch (ringan: angkat kepala/badan saat senyum), exaggeration (osilasi aduk).
// YANG TIDAK BISA DIVERIFIKASI SENDIRI: (1) render visual — tidak ada render di tugas ini (koordinator yang tes); kontak tangan->wajan, keterbacaan stream r=0,009 di HP, dan orientasi botol saat miring hanya dipercaya dari stills v4. (2) Handoff s04-07: spatula meja di (0,45,0,87,2,05) ~0,9 m dari genggaman — jangkauan lengan 0,53 m TIDAK SAMPAI ke sana, jadi handoff adalah tukar-visibilitas satu frame (transform disamakan di frame itu), BUKAN gerakan meraih yang fisik; di layar ia terbaca sebagai spatula "sudah di tangan" setelah cangkang dilepas. (3) Nilai tegak botol s04-05 (rx 1,45) bukan ground truth — hanya delta 0,45 rad dari nilai v4 terverifikasi (1,90); perlu cek visual apakah 1,45 cukup tegak. (4) Miring mangkuk s04-08 dibuat ramp panjang 36,13-38,5 (bukan 6 frame) supaya miring penuh bertepatan dengan transisi nasi 38,5 — timing "6 frame" SPEC dilonggarkan di sini. (5) Face swap s04-06/07 memakai pasangan key yang berpusat di 29/35 (bukan satu key di 29/35) karena swap diskret terjadi di tengah interval — deviasi dari perintah harfiah, demi swap mendarat tepat waktu. (6) cangkang kanan (h2) disembunyikan di handoff 33,5 — di stills v4 ia menempel di kepalan, tapi berbagi titik genggam dengan spatula sehingga akan clipping bila dipertahankan.
