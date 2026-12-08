// horrorcraft / templates / stage-3d / scene.js: the WORKED EXAMPLE: "Hollow Lane", a moonlit graveyard under fog.
// A path walks into the dark toward a crooked chapel with one lit window and, at its far end, something standing very
// still. It is a 22-second vertical short (1080x1920, TikTok / Reels / Shorts) directed end to end: a camera rig
// (dread-camera), generated sound (dread-sfx), animation principles (dread-anim) and one jumpscare (dread-scare).
// Replace the world with your own (SKILL.md section 3: the horror spec) and keep the film structure in section 4.
// Keep harness.js as it is.
//   ?format=wide   16:9 instead of 9:16        ?calm   a gentler scare (no hard flash, no tear, less shake)
//   ?free          no film: the original interactive overview (drag to look, click to fold)
//   ?safe=tiktok   outline the TikTok caption / button area        ?vhs   the analog-tape lens
//   ?nocaptions    hide the per-dialog captions (dialog.js)        ?nowm   hide the corner watermark (brand/)
//   ?nofigure      hide the figure (the empty lane: a profile picture without a character)
import * as P2 from 'horrorcraft/lib/horrorkit-2d.js';
import { boxFold, makeCard, layeredCard, clusterLayout } from 'horrorcraft/lib/horrorkit-3d.js';
import * as G from 'horrorcraft/examples/graveyard.js';
import { createLife } from 'horrorcraft/lib/dread-life.js';
import { createHarness } from './harness.js';
import { createCameraRig } from 'horrorcraft/lib/dread-camera.js';
import { createSfx } from 'horrorcraft/lib/dread-sfx.js';
import { createScare } from 'horrorcraft/lib/dread-scare.js';
import { onTwos, anticipate, hash as hsh } from 'horrorcraft/lib/dread-anim.js';
import { createCaptions } from 'horrorcraft/lib/dread-caption.js';
import { DIALOG } from './dialog.js';

const C = G.C;
const Q = new URLSearchParams(location.search);   // ?nomist, ?nofg: switch parts off to bisect a problem
// the leading line: the lane bends twice in frame and runs into the dark where the chapel and the figure wait
const pathX = (z) => 3.2 + z * 0.34 + Math.sin(z * 0.17) * 2.3 + Math.sin(z * 0.31 + 1) * 1.1;
const CHAPEL = { x: -10.5, z: -20, yaw: 0.42 }, FIGURE = { x: pathX(-26) + 0.2, z: -26 };

const FILM = !Q.has('free'), WIDE = (Q.get('format') || 'tiktok') === 'wide';       // a vertical 1080x1920 film unless ?format=wide
const H = createHarness({ ground: '#2c3430', mood: 'moonfog', view: { pitch: 28, dist: 42, target: [-3, 2, -13] },
  bounds: { x0: -64, x1: 64, z0: -66, z1: 38 }, stock: '#e0ddd0', light: { shadowExtent: 95 },
  autoOpen: !FILM, ...(FILM && !WIDE ? { size: [1080, 1920] } : {}), subject: [FIGURE.x, FIGURE.z] });
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { edgeWidth: 0, ink: '#050709', ...o });   // no printed edge: a pale rim on a dark piece reads as a sticker outline
let rnd = P2.rng(66);
const between = (a, b) => a + rnd() * (b - a);

// ---- 1. the printed ground: wet black earth, a pale gravel lane, leaf litter, dark puddles -----------------------------
H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, band, ribbon, drifts }) => {
  washes(['#566058', '#3a4642', '#4a5648', '#5d5f4a', '#33403f']);   // night ground is dark but not black: exposed for the moon
  torn(band(pathX, (z) => 1.45 + Math.sin(z * 0.4) * 0.22), '#b4b5a8', 'rgba(8,10,10,0.35)');
  ribbon(pathX, 0.8, P2.rgba('#a2a398', 0.28), undefined, undefined, 0.25);
  for (const sd of [-1, 1]) ribbon((z) => pathX(z) + sd * (1.7 + Math.sin(z * 0.5) * 0.15), 0.5, P2.rgba('#0c0f0e', 0.5), undefined, undefined, 0.2);   // the lane's wet verge
  for (let k = 0; k < 90; k++) { const z = H.bounds.z0 + r() * (H.bounds.z1 - H.bounds.z0), x = pathX(z) + (r() - 0.5) * 2.4, rr = (0.1 + r() * 0.12) * ppu;                      // grit and chips on the gravel
    g.fillStyle = r() < 0.6 ? P2.rgba('#1b1d1b', 0.55) : P2.rgba('#c4c3b6', 0.4); g.beginPath(); g.ellipse(X(x), Z(z), rr * 1.3, rr, r() * 3, 0, 7); g.fill(); }
  for (const [px, pz, rx, rz] of [[pathX(-2) + 3.4, -2, 2.4, 1.1], [pathX(-12) - 3.1, -12, 2.8, 1.2], [pathX(4) - 2.7, 4, 1.8, 0.8]]) {                                               // puddles: a flat, black, dull patch (no reflection)
    g.fillStyle = P2.rgba('#050709', 0.72); g.beginPath(); g.ellipse(X(px), Z(pz), rx * ppu, rz * ppu, 0.1, 0, 7); g.fill();
    g.strokeStyle = P2.rgba('#3b4440', 0.5); g.lineWidth = 0.1 * ppu; g.stroke(); }
  drifts((x, y) => { g.fillStyle = P2.rgba(r() < 0.5 ? '#4a3a26' : '#2b2216', 0.8); g.beginPath(); g.ellipse(x, y, 2.6 + r() * 2, 1.4 + r(), r() * 3, 0, 7); g.fill(); });   // dead leaves
});

// ---- 2. the pieces --------------------------------------------------------------------------------------------------
const free = (x, z, m = 0) => Math.abs(x - pathX(z)) > 2.3 + m && Math.hypot(x - CHAPEL.x, z - CHAPEL.z) > 8 + m && Math.hypot(x - FIGURE.x, z - FIGURE.z) > 3 + m;
const see = (x, z, m = 0.12) => H.inFrame(x, z, m, 1);
const K = {
  tree: () => { const h = between(8, 11.5); return [G.deadTree(rnd, { h }), G.paintTree(P2.shade(C.bark, (rnd() - 0.5) * 0.2))]; },
  slab: () => { const w = between(1.5, 2.1); return [G.stone('slab', { w, h: w * between(1.35, 1.7) }), G.paintStone(P2.shade(C.stone, (rnd() - 0.5) * 0.16), { carve: rnd() < 0.55 ? 'lines' : 'cross' })]; },
  cross: () => [G.stone('cross', { w: 1.7, h: between(2.4, 3.1) }), G.paintStone(P2.shade(C.stone, (rnd() - 0.5) * 0.12), { carve: 'none', moss: 1.4 })],
  obelisk: () => [G.stone('obelisk', { w: 1.8, h: between(3.8, 4.8) }), G.paintStone('#9aa39d', { carve: 'none', moss: 0.8, cracks: 1 })],
  broken: () => [G.stone('broken', { w: 1.9, h: 2.1 }), G.paintStone(P2.shade(C.stone, -0.12), { carve: 'lines', moss: 1.6 })],
  marker: () => [G.marker(between(2, 2.8)), G.paintMarker()],
  fence: () => [G.fence(rnd, { w: 6.2, h: 2.7 }), G.paintIron()],
  lantern: () => [G.lantern(4.6), G.paintLantern()],
  tuft: () => [P2.shape.mound(rnd, { w: between(2.6, 3.6), h: between(1.4, 2.2), lobes: 8, depth: 0.5 }), (P) => { P.gradient('#2a2d1f', '#10130d', 0.0); P.marks('tick', { color: '#07080a', alpha: 0.6, size: 0.1, angle: 1.4 }); P.marks('tick', { color: '#5b5c3d', alpha: 0.3, size: 0.07, angle: 1.7 }); P.innerShade('#000', { alpha: 0.5, blurPx: 5 }); }],
};
// a grave plot: a stone and what keeps it company (a marker, a tuft of dead grass)
const grave = (x, z, kind) => {
  popup(...K[kind](), { x, z, yaw: (rnd() - 0.5) * 0.7, scale: between(0.9, 1.15) });
  if (rnd() < 0.5) popup(...K.tuft(), { x: x + between(-1.4, 1.4), z: z + between(0.5, 1.5), yaw: (rnd() - 0.5) * 0.5, scale: between(0.6, 0.9), sway: 0.5 });
};

function buildWorld() {
  // the chapel: a box fold (the front opens first, then the gables, then the roof), crooked, its door black, one window lit
  const cp = G.chapelPaints({ wallH: 7, lit: true });
  const node = boxFold({ w: 9, d: 7, wallH: 7, roofH: 5.4, overhang: 0.5, paper: H.paper, seed: 71, paints: cp, print: H.cardOpts(CHAPEL.x, CHAPEL.z), edgeWidth: 0, ink: '#050709' });
  const chapel = popup(null, null, { node, height: 12.4, x: CHAPEL.x, z: CHAPEL.z, yaw: CHAPEL.yaw, solid: 4 });
  H.glowing(chapel.group);
  H.lamp(CHAPEL.x + 3.2, 3.2, CHAPEL.z + 3.8, 0.9, 16);                                           // the lit window spills onto the ground in front
  // the iron fence round the plot, with the gate off its hinges
  for (const [dx, dz, yaw] of [[-7.5, 3.5, 0.5], [-3.2, 5.6, 0.3]]) popup(...K.fence(), { x: CHAPEL.x + dx, z: CHAPEL.z + dz, yaw: yaw + CHAPEL.yaw * 0.3, scale: 1.0 });
  // the lantern: the one warm thing, off the lane, flickering (the step hook below)
  const lx = pathX(-6) + 2.6, lz = -6;
  popup(...K.lantern(), { x: lx, z: lz, yaw: -0.2, scale: 1.2 }); H.lamp(lx + 1.3, 5.2, lz + 0.4, 1.0, 22);
  // the figure: two crossed planes, so it reads from every side; far down the lane, facing away, then not
  const fig = popup(G.figure(7.4), G.paintFigure(), { x: FIGURE.x, z: FIGURE.z, cross: true, sway: 0.0, yaw: 0.0 });
  H.spots.figure = fig;
  if (Q.has('nofigure')) fig.group.visible = false;                                                   // ?nofigure: the empty lane (a profile picture with no character)
  // graves: loose rows either side of the lane, uneven, leaning, thinning toward the dark
  const kinds = ['slab', 'slab', 'slab', 'cross', 'broken', 'marker', 'marker', 'obelisk'];
  rnd = P2.rng(404);
  let n = 0;
  for (let z = 14; z > -40; z -= 2.9) for (const sd of [-1, 1]) {
    const x = pathX(z) + sd * (4.2 + rnd() * 5.5 + (rnd() < 0.3 ? 5 : 0)), zz = z + (rnd() - 0.5) * 2.2;
    if (!free(x, zz, 0.6) || !see(x, zz, 0.3) || rnd() < 0.16) continue;
    grave(x, zz, kinds[Math.floor(rnd() * kinds.length)]); n++;
  }
  // dead trees in dense groups at the edges of the frame, a few near the lane so the dark has something to hide behind
  rnd = P2.rng(505);
  const trees = [[-17, -6], [-23, -14], [-19, 4], [14, -12], [9, -22], [16, 0], [-4, -29], [11, -31], [-27, -26], [22, -20], [-14, -35], [3, -40]];
  for (const [x, z] of trees) if (see(x, z, 0.6) && free(x, z, 0.5)) popup(...K.tree(), { x, z, cross: true, scale: between(0.95, 1.25), sway: 0.35 });
  // a few big, dark, blurred trees across the bottom edge sell the scale and close the frame in
  if (!Q.has('nofg')) for (const [sx, dz, s] of [[-1.12, 3.5, 1.45], [1.12, 4.0, 1.55]]) { const p = H.groundAt(sx, -1); if (p) popup(...K.tree(), { x: p.x, z: p.z + dz, cross: true, scale: s, sway: 0.3 }); }
  // tufts of dead grass, small and everywhere the stones are not
  rnd = P2.rng(606);
  for (let i = 0; i < 70; i++) { const x = -34 + rnd() * 66, z = 12 - rnd() * 56; if (see(x, z, 0.1) && free(x, z, 0.4)) popup(...K.tuft(), { x, z, yaw: (rnd() - 0.5) * 0.7, scale: between(0.7, 1.2), sway: 0.6 }); }
  console.log('graves', n, 'bottom', JSON.stringify(H.groundAt(0, -1)), 'top', JSON.stringify(H.groundAt(0, 1)));
}
buildWorld();

// ---- 3. life: fog sheets, crows, drifting spores; a failing lamp; a heartbeat when the figure turns ----------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: 3.6, seed: 9, wind: [0.9, 0.2] });
if (!Q.has('nomist')) life.mist({ count: 16, size: [2.2, 3.6], y: 0.45, alpha: 0.13, drift: 0.18, color: '#6f879c', night: 1.2 });
life.motes({ count: 30, colors: ['#9fb0a0'], size: [0.05, 0.09], speed: [0.1, 0.25], height: [0.4, 4.5], rise: 0.05, night: 1 });
life.flock({ size: 6, every: 14, cross: 12, height: 3.6, span: 60, wing: 0.42, flap: 5, colors: ['#050607', '#0a0b0d'], gap: 1.0, night: 1 });
H.onStep((t, dt) => life.update(dt, H.target)); H.onRestart(() => life.reset(H.target));

// ---- 4. the film: lamp, figure, camera, sound, scare (everything below is a pure function of the clock) ----------------
// a lamp that fails: a slow breath, fast jitter, and now and then a near blackout (deterministic in the clock)
const hash = hsh;
const flicker = (t, seed = 0) => { const slow = 0.88 + 0.1 * Math.sin(t * 2.1 + seed), fast = 1 + 0.12 * (hash(Math.floor(t * 18) + seed) - 0.5) * 2, k = Math.floor(t * 0.55 + seed), out = hash(k * 3.7 + seed) > 0.8 && ((t * 0.55 + seed) % 1) < 0.07;
  return slow * fast * (out ? 0.12 : 1); };
const FIG_H = 7.4, DURATION = 22, AT = 17.6;           // the film's length and the second of the scare

if (!FILM) {
  // ?free: the original interactive overview. The figure turns, a few degrees at a time, only while nothing is looking
  const TURN0 = 6, TURN1 = 22;
  H.onStep((t) => {
    H.lampLights.forEach((Lp, i) => { Lp.intensity = 5.5 * Lp.userData.k * flicker(t, i * 1.7); });
    H.post.flicker = 0.93 + 0.07 * flicker(t, 0.4);
    const k = Math.min(1, Math.max(0, (t - TURN0) / (TURN1 - TURN0))), s = k * k * (3 - 2 * k);
    H.spots.figure.group.rotation.y = 1.45 * (1 - s);
    H.post.pulse = k > 0.6 ? Math.max(0, Math.sin((t * 1.15) * Math.PI * 2)) ** 6 * (k - 0.6) * 1.2 : 0;
  });
} else {
  // -- the dark windows: the figure moves ONLY inside one (animation principle: staging; it moves where you cannot look) --
  const DARK = [6.4, 9.7, 12.5, 15.0];                                      // seconds: the lamp gutters out for ~0.4 s
  const dark = (t) => { for (const d of DARK) { const u = (t - d) / 0.42; if (u >= 0 && u <= 1) return Math.min(1, 0.2 + 1.6 * Math.sin(Math.PI * u)) * (hash(Math.floor(t * 30) + d) > 0.25 ? 1 : 0.55); } return 0; };
  // the figure's yaw: edge-on (a sliver) -> facing the lens in four steps, each landing in a dark window, each with
  // an anticipation twitch back first and a settle after (anticipation, overshoot), drawn on twos (stop-motion)
  const STEPS = [1.45, 1.1, 0.72, 0.34, 0.0];
  const figYaw = (t) => {
    const tt = onTwos(t, 10);
    let yaw = STEPS[0];
    DARK.forEach((d, i) => { const u = (tt - d) / 0.3; if (u >= 0) { const a = STEPS[i], b = STEPS[i + 1]; yaw = u < 1 ? a + (b - a) * anticipate(u, { pull: 0.16, share: 0.35, go: 'outBack' }) : b; } });
    return yaw;
  };

  // -- the camera (dread-camera): a locked low frame, a cut to the wide, a creep, a hesitation, a pan, the lull ------------
  const rig = createCameraRig(H, { base: { target: [-3, 2, -13], yaw: 0, pitch: 28, dist: 42 }, subjectY: WIDE ? 0 : 0.1, handheld: 0.35 });
  rig.hold(0, 2.0, { target: [-7.4, 4.2, -17.5], yaw: -7, pitch: 9, dist: 15 })                    // 0 - 2: the lit window, close and low, the lamp failing (the hook)
     .cut(2.0, { target: [-3.4, 3, -18], yaw: -4, pitch: 25, dist: 42, fov: 1, roll: 0 })             // 2: the wide
     .creep(2.0, 9.8, { amount: 0.12 })                                                               // a push that barely starts, then commits
     .orbit(5.0, 9.8, { deg: 7 })                                                                     // and a slow arc: the lane was never straight
     .hesitate(9.8, 14.2, { amount: 0.1 })                                                           // it moves, stalls, goes on
     .pan(12.6, 15.4, { to: [FIGURE.x, 4.2, FIGURE.z + 3] })                                          // it turns toward what it heard
     .dutch(14.2, 16.8, { roll: 2.6 })                                                                // the horizon leans, a little
     .vertigo(15.0, AT - 0.1, { amount: 0.1 });                                                       // the lens stretches the lane
  rig.rack(12.6, 15.4, [0.9, 3, -6], [FIGURE.x, 4, FIGURE.z]);                                        // focus leaves the lamp for the figure
  rig.install();

  // -- one step hook: lamps, the lens breathing, the figure's turn, the heartbeat that creeps into the picture. It is
  //    registered BEFORE createScare: the scare's own hook runs after it and multiplies the flicker, so the hit wins. ----
  let scare = null;
  H.onStep((t) => {
    const dk = dark(t), glow = 1 - 0.92 * dk, lampMul = scare ? scare.fx(t).lamp : 1;
    H.lampLights.forEach((Lp, i) => { Lp.intensity = 5.5 * Lp.userData.k * flicker(t, i * 1.7) * glow * lampMul; });
    H.post.flicker = (0.93 + 0.07 * flicker(t, 0.4)) * (1 - 0.8 * dk);
    if (t < AT - 0.4) H.spots.figure.group.rotation.y = figYaw(t);                                     // the scare takes the figure over from there
    const k = clamp01((t - 12.5) / (AT - 12.5));
    H.post.pulse = t < AT ? Math.max(0, Math.sin(t * 1.1 * Math.PI * 2)) ** 6 * k * 1.1 : 0;          // a heartbeat in the picture that speeds up with the dread
  });
  // -- the scare (dread-scare): one lunge, then black --------------------------------------------------------------------
  // -- sound (dread-sfx): generated, deterministic, mixed under the capture by --audio --------------------------------------
  const S = createSfx(H, { duration: DURATION, room: 'chapel' });
  S.bed({ drone: { f: 46 }, wind: { gust: 0.6 }, to: AT + 1 });
  S.at(0.35, 'creak', { pan: -0.5, distance: 0.35, pitch: 0.85 }).at(1.0, 'knock', { n: 2, pan: 0.45, distance: 0.55, db: -18 });
  S.at(3.6, 'bell', { f: 164.8, distance: 0.85, db: -21, pan: -0.3 }).at(7.4, 'caw', { n: 2, distance: 0.8, pan: 0.6, db: -25 });
  DARK.forEach((d, i) => S.at(d - 0.02, 'creak', { pitch: 0.55 + 0.12 * i, dur: 0.9, distance: 0.8 - 0.15 * i, pan: -0.2 + 0.15 * i, db: -19 }));   // sound leads: the creak, THEN the change
  S.at(11.0, 'whisper', { distance: 0.6, pan: 0.5, dur: 2.2, db: -27 }).at(13.4, 'scrape', { dur: 1.6, distance: 0.7, pan: -0.4, db: -26 });
  S.at(14.6, 'breath', { distance: 0.05, pan: 0.15, db: -26 }).at(15.2, 'heartbeat', { bpm: 66, beats: 3, db: -20 });
  S.at(AT + 1.1, 'musicbox', { dur: 5, wind: 1, db: -27, distance: 0.3 }).at(AT + 2.4, 'heartbeat', { bpm: 52, beats: 2, db: -26 });
  scare = createScare(H, { at: AT, kind: 'lunge', figure: H.spots.figure, rig, sfx: S, height: FIG_H, hold: 0.8, calm: Q.has('calm') });

  H.film = { duration: DURATION, fps: 30 };

  // -- captions per dialog line (dialog.js) and the channel watermark, top left (dread-caption): drawn into the frame after
  //    the lens, so they are in the exported MP4 and are not touched by grain, flicker or the cut to black -------------------
  const CAP = createCaptions(H, {
    lines: Q.has('nocaptions') ? [] : DIALOG, safe: Q.get('safe') || 'tiktok',
    watermark: Q.has('nowm') ? null : { src: new URL('../../brand/pukul-tiga-watermark.png', import.meta.url), x: 0.04, y: 0.035, width: WIDE ? 0.2 : 0.3, opacity: 0.6 },
  });
  await CAP.ready;                                                                                   // frame 0 already has the watermark
  window.__captions = CAP;
}
function clamp01(v) { return Math.min(1, Math.max(0, v)); }
if (FILM) H.onRestart(() => H.hinges.forEach((h) => h.reset(1)));   // a film starts with the world already standing (no pop-up rise on screen)
H.start();
if (FILM) H.hinges.forEach((h) => h.reset(1));
if (FILM && H.film) window.__horrorcraft.film = H.film;                                                // capture.py `film` reads the length from here
if (Q.has('vhs')) Object.assign(H.post.o, { scan: 0.14, tear: 0.8, noise: 0.07, chroma: 2.4, grain: 0.08 });   // ?vhs: the analog-tape lens (SKILL.md section 6)
for (const k of ['chroma', 'sharpen', 'edgeLine', 'ao', 'maxBlur']) if (Q.has('no' + k)) H.post.o[k] = 0;   // ?nochroma ?nosharpen ?noedgeLine ?noao ?nomaxBlur: isolate a lens artefact
