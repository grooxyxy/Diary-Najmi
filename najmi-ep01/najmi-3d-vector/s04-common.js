// Helper bersama Scene 04 EP02 (video 57 detik) — dipakai s04-a/b/c.js.
// JANGAN tulis ulang helper ini di file worker; import dari sini.
// Aset: ./props-masak.js (builders + MEJA_MASAK_LAYOUT). Semua nilai
// (posisi, rx/ry, stream, root) = ground truth storyboard stills v4
// (29 Nov 2026, kontak 9/9 shot masak TERUKUR ≤1 cm) — JANGAN diubah.
import {
  MEJA_MASAK_LAYOUT,
  buildKomporPortable, buildWajan, buildSpatula, buildPisau, buildTalenan,
  buildBawangMerah, buildBawangMerahIrisan, buildBawangPutih, buildDaunBawang,
  buildDaunBawangTaburan, buildKecapManis, buildBotolMinyak, buildMangkukNasi,
  buildPiringNasiGoreng, buildGaramMerica, buildAlasPiknik, buildTasMasak,
  buildMejaMasak,
} from './props-masak.js';

export {
  buildKomporPortable, buildWajan, buildSpatula, buildPisau, buildTalenan,
  buildBawangMerah, buildBawangMerahIrisan, buildBawangPutih, buildDaunBawang,
  buildDaunBawangTaburan, buildKecapManis, buildBotolMinyak, buildMangkukNasi,
  buildPiringNasiGoreng, buildGaramMerica, buildAlasPiknik, buildTasMasak,
  buildMejaMasak,
};

export const L = MEJA_MASAK_LAYOUT;
export const PI = Math.PI;

// ---- util animasi (copy dari najmi-ep01/najmi-3d-vector/anim.js) ----
export const sm = u => u * u * (3 - 2 * u);
export const lerp = (a, b, u) => a + (b - a) * u;
export const lerpV = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
export const lerpAng = (a, b, u) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * u; };
export function span(keys, t) {
  if (t <= keys[0].t) return [keys[0], keys[0], 0];
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i];
    if (t <= b.t) {
      const a = keys[i - 1];
      if (b.cut) return [b, b, 0];
      const u = (t - a.t) / Math.max(1e-6, b.t - a.t);
      return [a, b, b.e === 'l' ? u : sm(u)];
    }
  }
  const l = keys[keys.length - 1]; return [l, l, 0];
}
// C(t, p, l, fov, o) = key kamera; Wk(t, x, z, ry, face, over, o) = key Najmi.
export const C = (t, p, l, fov = 38, o = {}) => ({ t, p, l, fov, ...o });
export const Wk = (t, x, z, ry = 0, face = 'neutral', over, o = {}) => ({ t, x, z, ry, face, over, ...o });
export const mat = (THREE, c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
export const box = (THREE, w, h, d, m) => { const x = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); x.castShadow = true; return x; };
export const ramp = (t, a, b, v0, v1) => lerp(v0, v1, sm(Math.min(1, Math.max(0, (t - a) / (b - a)))));

// ---- helper s04 (adaptasi blok stills index.html baris 507-830) ----
// ctx = { THREE, scene, J, G } (dari build(ctx) anim-scene04.js).
// buildMeja: meja masak SELALU ada (s04-01..12), atas y 0,85 di (0,0,2.0).
// PANGGIL INI DULU di setiap build() segmen.
export function buildMeja(ctx) {
  const meja = buildMejaMasak();
  meja.position.set(0, 0, 2.0);
  ctx.scene.add(meja);
  return meja;
}
// inHandR/L: prop ke titik genggam (0,-0,53,0,04) relatif bahu — sama
// seperti HP di blok selfie. rx/ry = rotasi prop.
export function inHandR(ctx, prop, rx = 0, ry = 0) {
  prop.position.set(0, -0.53, 0.04);
  prop.rotation.set(rx, ry, 0);
  ctx.J.shR.add(prop);
  return prop;
}
export function inHandL(ctx, prop, rx = 0, ry = 0) {
  prop.position.set(0, -0.53, 0.04);
  prop.rotation.set(rx, ry, 0);
  ctx.J.shL.add(prop);
  return prop;
}
// pourBottle: botol tuang di tangan kanan; wrap digeser -0,08 supaya mulut
// botol pas di titik genggam. rx/ry solver FK v4: minyak (1,90, 0,19),
// kecap (1,91, 0,49).
export function pourBottle(ctx, buildFn, rx = -2.55, ry = 0) {
  const wrap = new ctx.THREE.Group();
  const b = buildFn();
  b.position.y = -0.08;
  wrap.add(b);
  return inHandR(ctx, wrap, rx, ry);
}
// Stream cairan: silinder SATUAN (tinggi 1) supaya panjang bisa diubah
// tiap frame via scale.y. Buat sekali (tersembunyi), posisikan tiap frame
// dengan updateStream() dari hooks.who (pose tangan sudah diterapkan).
export function makeStream(ctx, opts = {}) {
  const { color = 0xe8c33c, r = 0.009, opacity = 0.75 } = opts;
  const m = new ctx.THREE.MeshStandardMaterial({ color, roughness: 0.1, transparent: true, opacity });
  const s = new ctx.THREE.Mesh(new ctx.THREE.CylinderGeometry(r, r * 0.8, 1, 8), m);
  s.userData.keepPBR = true;
  s.castShadow = false;
  s.visible = false;
  ctx.scene.add(s);
  return s;
}
// updateStream: mulut botol (world, mouthY) -> target; grow 0..1 = aliran
// tumbuh dari mulut ke bawah (ujung atas TETAP di mulut). Panggil dari
// hooks.who SETELAH scene.updateMatrixWorld(true). Panjang min 0,12 m.
export function updateStream(ctx, stream, wrap, tx, ty, tz, opts = {}, grow = 1) {
  const { mouthY = 0.10 } = opts;
  ctx.scene.updateMatrixWorld(true);
  const mouth = wrap.localToWorld(new ctx.THREE.Vector3(0, mouthY, 0));
  const target = new ctx.THREE.Vector3(tx, ty, tz);
  const dir = target.clone().sub(mouth);
  const len = Math.max(dir.length(), 0.12);
  dir.normalize();
  stream.visible = grow > 0.02;
  if (!stream.visible) return;
  stream.scale.set(1, len * grow, 1);
  stream.position.copy(mouth).addScaledVector(dir, (len * grow) / 2);
  stream.quaternion.setFromUnitVectors(new ctx.THREE.Vector3(0, 1, 0), dir);
}
// addStream: versi statis (stills) — buat + posisikan sekali. Untuk animasi
// pakai makeStream + updateStream.
export function addStream(ctx, wrap, tx, ty, tz, opts = {}) {
  const s = makeStream(ctx, opts);
  updateStream(ctx, s, wrap, tx, ty, tz, opts, 1);
  return s;
}
// addEggCrack: 2 belahan cangkang ditempel ke kepalan (h1 kiri, h2 kanan)
// + kuning di bawah kepalan kiri. Kembalikan { h1, h2, yolk }.
export function addEggCrack(ctx) {
  const shellM = new ctx.THREE.MeshStandardMaterial({ color: 0xf7f3e8, roughness: 0.5 });
  const yolkM = new ctx.THREE.MeshStandardMaterial({ color: 0xe8862a, roughness: 0.4 });
  const halfGeo = new ctx.THREE.SphereGeometry(0.06, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const h1 = new ctx.THREE.Mesh(halfGeo, shellM);
  h1.position.set(0, -0.53, 0.04); h1.rotation.set(0.4, 0, 0.6);
  h1.userData.keepPBR = true; h1.castShadow = true; ctx.J.shL.add(h1);
  const h2 = new ctx.THREE.Mesh(halfGeo, shellM);
  h2.position.set(0, -0.53, 0.04); h2.rotation.set(0.4, 0, -0.6);
  h2.userData.keepPBR = true; h2.castShadow = true; ctx.J.shR.add(h2);
  const yolk = new ctx.THREE.Mesh(new ctx.THREE.SphereGeometry(0.04, 12, 10), yolkM);
  yolk.position.set(0, -0.62, 0.10);
  yolk.userData.keepPBR = true; yolk.castShadow = true; ctx.J.shL.add(yolk);
  return { h1, h2, yolk };
}
// buildStove: kompor + wajan di posisi layout. Kembalikan { kompor, wajan }.
export function buildStove(ctx, flameOn) {
  const kompor = buildKomporPortable();
  kompor.userData.setFlame(flameOn);
  kompor.position.set(...L.kompor.world);
  ctx.scene.add(kompor);
  const wajan = buildWajan();
  wajan.position.set(...L.wajan.world);
  ctx.scene.add(wajan);
  return { kompor, wajan };
}
// buildTableGoods: isi meja (talenan + bahan + botol + mangkuk + garam-merica).
// Kembalikan { talenan, bm, bp, db, kecapTbl, minyakTbl, mangkuk, gm }.
export function buildTableGoods(ctx, { skipDaunBawang = false } = {}) {
  const talenan = buildTalenan();
  talenan.position.set(...L.talenan.world);
  talenan.rotation.y = L.talenan.ry;
  ctx.scene.add(talenan);
  const bm = buildBawangMerah();
  bm.position.set(...L.bawangMerah.world);
  ctx.scene.add(bm);
  const bp = buildBawangPutih();
  bp.position.set(...L.bawangPutih.world);
  ctx.scene.add(bp);
  let db = null;
  if (!skipDaunBawang) {
    db = buildDaunBawang();
    db.position.set(...L.daunBawang.world);
    db.rotation.y = L.daunBawang.ry;
    ctx.scene.add(db);
  }
  const kecapTbl = buildKecapManis();
  kecapTbl.position.set(...L.kecap.world);
  ctx.scene.add(kecapTbl);
  const minyakTbl = buildBotolMinyak();
  minyakTbl.position.set(...L.botolMinyak.world);
  ctx.scene.add(minyakTbl);
  const mangkuk = buildMangkukNasi();
  mangkuk.position.set(...L.mangkukNasi.world);
  ctx.scene.add(mangkuk);
  const gm = buildGaramMerica();
  gm.position.set(...L.garamMerica.world);
  ctx.scene.add(gm);
  return { talenan, bm, bp, db, kecapTbl, minyakTbl, mangkuk, gm };
}
// Mangkuk nasi KOSONG: sembunyikan gundukan + butir, sisakan mangkuk + bibir biru.
export function emptyMangkuk(mangkuk) {
  if (mangkuk) mangkuk.traverse(o => { if (o.isMesh) o.visible = (o.geometry.type === 'LatheGeometry' || o.geometry.type === 'TorusGeometry'); });
}
// buildTas: tas masak. open=false (s04-01): flap datar + peralatan
// menyembul disembunyikan; open=true (s04-02): terbuka apa adanya.
export function buildTas(ctx, { open, x, z, ry }) {
  const tas = buildTasMasak();
  if (!open) {
    tas.children.filter(c => c.isGroup).forEach(c => { c.visible = false; });
    tas.traverse(o => {
      if (o.isMesh && o.geometry.parameters && o.geometry.parameters.width === 0.42 && o.geometry.parameters.height === 0.015) {
        o.position.set(0, 0.272, 0); o.rotation.set(0, 0, 0);
      }
    });
  }
  tas.position.set(x, 0, z);
  tas.rotation.y = ry;
  ctx.scene.add(tas);
  return tas;
}
// cheer: senyum + blush (override wajah setelah applyPose) — panggil dari
// hooks.who. wide=true: senyum lebar (shot 01/12); false: senyum tipis.
export function cheer(ctx, wide = false) {
  const J = ctx.J;
  J.mouth.visible = false; J.mouthO.visible = false; J.mouthSmile.visible = true;
  J.mouthSmile.scale.set(wide ? 1.5 : 0.9, wide ? 1.6 : 0.9, 1);
  J.blushL.visible = J.blushR.visible = true;
  J.browL.rotation.z = 0.1; J.browR.rotation.z = -0.1;
  J.tongue.visible = false;
}
// Uap wajan berdenyut pelan (opsional, subtle): scale + opacity.
// Panggil dari hooks.frame. wajan.userData.steam = group 'uap'.
export function pulseSteam(wajan, t, amp = 0.05) {
  const s = wajan.userData.steam;
  if (!s || !s.visible) return;
  s.scale.y = 1 + Math.sin(t * 3.1) * amp;
  s.traverse(o => { if (o.isMesh && o.material && o.material.transparent) o.material.opacity = 0.32 + Math.sin(t * 3.1 + 1) * 0.06; });
}
// Api kompor berkedip pelan (opsional, subtle). kompor.userData.flame = group 'api'.
export function flickFlame(kompor, t, amp = 0.06) {
  const f = kompor.userData.flame;
  if (!f || !f.visible) return;
  f.scale.y = 1 + Math.sin(t * 9.3) * amp + Math.sin(t * 5.1) * amp * 0.5;
}
