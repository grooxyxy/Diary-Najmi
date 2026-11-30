// Timeline animasi Episode 02 Scene 04 — "Memasak di Tepi Sungai"
// (Sungai Sela, 01:05-02:02 = 57 detik, 12 shot, Najmi only).
// Pola = najmi-ep01/najmi-3d-vector/anim.js (SEGS + setup + window.ANIM).
// Waktu RELATIF per segmen (t0 = awal shot). Dipakai dua tempat:
// render-scene04.mjs (hanya SEGS + ORDER) dan index.html (setup via ?anim=).
// Segmen didefinisikan di s04-a.js (01-04), s04-b.js (05-08), s04-c.js (09-12).
import { sm, lerp, lerpV, lerpAng, span } from './s04-common.js';
import { SEG_A } from './s04-a.js';
import { SEG_B } from './s04-b.js';
import { SEG_C } from './s04-c.js';

export const SEGS = {};
Object.assign(SEGS, SEG_A, SEG_B, SEG_C);

// urutan render = urutan tayang (dipakai assemble)
export const ORDER = ['s04-01', 's04-02', 's04-03', 's04-04', 's04-05', 's04-06', 's04-07', 's04-08', 's04-09', 's04-10', 's04-11', 's04-12'];

// ---- infra (copy dari anim.js EP01 — JANGAN ubah logikanya) ----
const JOINTS_V = ['shL', 'shR', 'hipL', 'hipR'];
function snap(j, applyPose, face, over = {}) {
  applyPose(j, face);
  const r = o => [o.rotation.x, o.rotation.y, o.rotation.z];
  const s = {
    rootY: j.root.position.y, hipsX: j.hips.rotation.x, head: r(j.head),
    shL: r(j.shL), shR: r(j.shR), hipL: r(j.hipL), hipR: r(j.hipR),
    kneeL: j.kneeL.rotation.x, kneeR: j.kneeR.rotation.x, eyes: j.eyeL.scale.y,
  };
  if (over.rootY !== undefined) s.rootY = over.rootY;
  if (over.hipsX !== undefined) s.hipsX = over.hipsX;
  if (over.headX !== undefined) s.head[0] = over.headX;
  if (over.headY !== undefined) s.head[1] = over.headY;
  if (over.headZ !== undefined) s.head[2] = over.headZ;
  for (const k of JOINTS_V) if (over[k]) s[k] = over[k];
  if (over.kneeL !== undefined) s.kneeL = over.kneeL;
  if (over.kneeR !== undefined) s.kneeR = over.kneeR;
  if (over.eyes !== undefined) s.eyes = over.eyes;
  return s;
}
function mix(a, b, u) {
  const o = { rootY: lerp(a.rootY, b.rootY, u), hipsX: lerp(a.hipsX, b.hipsX, u), head: lerpV(a.head, b.head, u), kneeL: lerp(a.kneeL, b.kneeL, u), kneeR: lerp(a.kneeR, b.kneeR, u), eyes: lerp(a.eyes, b.eyes, u) };
  for (const k of JOINTS_V) o[k] = lerpV(a[k], b[k], u);
  return o;
}

// ---- setup ----------------------------------------------------------
export function setup(ctx) {
  const { THREE, scene, camera, renderer, composer, params, applyPose, char } = ctx;
  const seg = SEGS[params.get('anim')];
  const dbg = params.get('dbg') ? params.get('dbg').split(',').map(v => (isNaN(+v) ? v : +v)) : null;
  const find = n => { let f = null; scene.traverse(o => { if (o.name === n) f = o; }); return f; };
  const J = char && char.joints, G = char && char.group;
  scene.updateMatrixWorld(true);
  const hooks = seg.build ? seg.build({ THREE, scene, find, J, G }) : {};
  const cache = new Map();
  const snapOf = k => { const key = k.face + JSON.stringify(k.over || {}); if (!cache.has(key)) cache.set(key, snap(J, applyPose, k.face || 'neutral', k.over)); return cache.get(key); };
  const pts = hooks.pts || {};
  const res = v => typeof v === 'string' ? pts[v]() : (typeof v[0] === 'string' ? pts[v[0]]().map((c, i) => c + (v[i + 1] || 0)) : v);

  function frame(t) {
    // animasi benda dulu (pintu, rak, uap) supaya titik bernama untuk kamera tidak telat satu frame
    if (hooks.frame) hooks.frame(t, { camera });
    scene.updateMatrixWorld(true);
    // kamera
    if (dbg) { camera.position.set(dbg[0], dbg[1], dbg[2]); camera.lookAt(dbg[3], dbg[4], dbg[5]); camera.fov = dbg[6] || 38; }
    else {
      const [a, b, u] = span(seg.cam, t);
      const p = lerpV(res(a.p), res(b.p), u), l = lerpV(res(a.l), res(b.l), u);
      camera.position.set(...p); camera.lookAt(...l);
      camera.fov = lerp(a.fov || 38, b.fov || 38, u);
    }
    camera.updateProjectionMatrix();
    // Najmi
    if (J) {
      let ka, kb, u;
      if (dbg) { ka = kb = { t, x: dbg[7] || 0, z: dbg[8] || 0, ry: dbg[9] || 0, face: dbg[10] || 'neutral' }; u = 0; }
      else [ka, kb, u] = span(seg.who, t);
      G.visible = !(u < 0.5 ? ka.hide : kb.hide);
      const x = lerp(ka.x, kb.x, u), z = lerp(ka.z, kb.z, u);
      G.position.set(x, 0, z);
      G.rotation.y = lerpAng(ka.ry || 0, kb.ry || 0, u);
      const s = mix(snapOf(ka), snapOf(kb), u);
      applyPose(J, (u < 0.5 ? ka : kb).face || 'neutral'); // bagian diskret (mulut, alis, blush)
      J.root.position.y = s.rootY; J.hips.rotation.x = s.hipsX; J.head.rotation.set(...s.head);
      for (const k of JOINTS_V) J[k].rotation.set(...s[k]);
      J.kneeL.rotation.x = s.kneeL; J.kneeR.rotation.x = s.kneeR; J.eyeL.scale.y = J.eyeR.scale.y = s.eyes;
      // jalan: ayun kaki + lengan sesuai jarak tempuh (bukan waktu), supaya tidak meluncur
      if (!dbg && (u < 0.5 ? ka.walk : kb.walk)) {
        const sw = Math.sin(walkPhase(seg, t)) * 0.55;
        J.hipL.rotation.x = sw; J.hipR.rotation.x = -sw;
        if (!kb.still) { J.shL.rotation.x += -sw * 0.6; J.shR.rotation.x += sw * 0.6; }
        J.root.position.y += Math.abs(Math.cos(walkPhase(seg, t))) * 0.03;
      }
      if (hooks.who) hooks.who(t, { J, G });
    }
    if (composer) composer.render(); else renderer.render(scene, camera);
  }
  return { t0: seg.t0, t1: seg.t1, frame };
}

// fase langkah = integral kecepatan (jarak) / panjang langkah; dihitung numerik dan di-cache per segmen
const STRIDE = 0.8;
function walkPhase(seg, t) {
  if (!seg._ph) {
    seg._ph = []; let d = 0; const dt = 1 / 48; let px = null, pz = null;
    for (let tt = seg.t0; tt <= seg.t1 + 1e-6; tt += dt) {
      const [a, b, u] = span(seg.who, tt);
      const x = lerp(a.x, b.x, u), z = lerp(a.z, b.z, u);
      if (px !== null && (u < 0.5 ? a.walk : b.walk)) d += Math.hypot(x - px, z - pz);
      px = x; pz = z; seg._ph.push(d);
    }
  }
  const i = Math.max(0, Math.min(seg._ph.length - 1, Math.round((t - seg.t0) * 48)));
  return (seg._ph[i] / STRIDE) * Math.PI * 2;
}
