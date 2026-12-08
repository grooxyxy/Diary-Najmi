// horrorcraft / dread-scare.js
// ONE jumpscare, built the way it works: a long quiet that is the real setup, a tiny anticipation, a hit that lands on
// silence (picture, sound, camera and lens in the same frame), a short aftermath, then a hard cut to black. It is a
// pure function of the clock (a capture and a live run agree), and it is the kit's only loud moment: one per clip.
//
//   const scare = createScare(H, { at: 19.2, figure: H.spots.figure, rig, sfx: S, kind: 'lunge', hold: 0.8 });
//   H.onStep((t) => { lamp.intensity = base * flicker(t) * scare.fx(t).lamp; });   // the lamps obey the scare (blackout)
//
//   kind: 'lunge'    the figure rushes the lens in ~0.2 s, on twos, stretched, then lands squashed and settles
//         'blackout' the light stutters out; when it returns the figure is already at the lens (nothing moved on screen)
//         'cut'      a hard cut to a close-up (give the rig a cut at `at`); the figure is placed at the lens at once
//
// Phases (seconds, relative to `at`):  [-lull, -0.4) the lull: bed gone, nothing moves, the frame tightens a hair
//                                      [-0.4, 0)     anticipation: the lamp dips, the figure twitches, the lens recoils
//                                      [0, 0.25)     the hit: flash, chroma burst, static, shake, punch-in, the stinger
//                                      [0, hold)     aftermath: the figure at the lens, jittering on twos
//                                      [hold, ...)   the cut to black (end: 'black'), or it stays (end: 'hold')
//
// Safety: a flash is ONE frame-pair that decays in ~0.1 s, never a strobe, and there is one per clip (WCAG 2.3.1: no more
// than three flashes in any second). { calm: true } (or ?calm in the template) cuts the flash to a third, drops the tear and
// halves the shake for viewers who asked for less. Say in the video's description that it has a jump scare.
import { ease, lerp, unlerp, clamp, hash, settle, squash, onTwos, jitter } from './dread-anim.js';

export function createScare(H, {
  at = 18, kind = 'lunge', figure = null, rig = null, sfx = null, lull = 1.8, hold = 0.9, end = 'black', fps = 18,
  flash = 1, shake = 1, chroma = 5, noise = 0.16, tear = 0.9, calm = false, fill = 0.8, sound = true, soundKind = 'slam', pan = 0, height = null,
} = {}) {
  const k = calm ? { flash: 0.33, shake: 0.5, tear: 0, chroma: 0.5 } : { flash: 1, shake: 1, tear: 1, chroma: 1 };
  const S = { at, kind, lull, hold, end, calm };
  let base = null, fig0 = null;                      // the figure's own place and scale, read on the first step
  const figH = () => height ?? (figure?.group?.userData?.height || 7.4);

  /** The lens and light at time t (all multipliers / additions; pure). */
  S.fx = (t) => {
    const d = t - at, pre = unlerp(at - lull, at - 0.4, t);
    let lamp = 1, frame = 1 - 0.05 * pre * (d < 0 ? 1 : 0), flashV = 0, ch = 0, nz = 0, tr = 0, black = 0;
    if (d >= -0.4 && d < 0) {                                          // anticipation: the lamp stutters down
      const u = unlerp(-0.4, 0, d), step = hash(Math.floor(d * 24) + 9.1);
      lamp = kind === 'blackout' ? (step > 0.5 ? 0.05 : 0.0) : lerp(1, 0.25, u) * (0.7 + 0.3 * step);
      if (kind === 'blackout') frame = 0.06 + 0.1 * step;
    }
    if (d >= 0 && d < 0.6) {
      const e = Math.exp(-d / 0.07), e2 = Math.exp(-d / 0.28);
      flashV = flash * k.flash * 1.6 * e * (d < 0.14 ? 1 : 0.4);                // one bright pair of frames, gone in a tenth of a second
      ch = chroma * k.chroma * e2; nz = noise * e2; tr = tear * k.tear * Math.exp(-d / 0.4);
      if (kind === 'blackout') lamp = 1;
    }
    if (d >= hold && end === 'black') black = 1;                                // the cut: no fade, the screen just stops
    return { lamp, frame, flash: flashV, chroma: ch, noise: nz, tear: tr, black, d };
  };

  /** The figure at time t: { pos: [x, y, z], yaw, sx, sy, jx, near } or null before it moves. Pure in t. */
  S.figureAt = (t) => {
    if (!figure || !fig0) return null;
    const d = t - at, e = rig ? rig.eval(t, false) : null; if (!e) return null;
    const cam = e.pos, aim = e.aim, fov = (H.frame?.fovY || 50) * e.fov, h = figH();
    const fwd = [aim[0] - cam[0], aim[1] - cam[1], aim[2] - cam[2]], r = Math.hypot(...fwd) || 1;
    for (let i = 0; i < 3; i++) fwd[i] /= r;
    const dist = Math.max(9, h * fill / (2 * Math.tan(fov * Math.PI / 360) * 0.85));   // far enough for the near plane, near enough to fill the frame
    const near = [cam[0] + fwd[0] * dist, cam[1] + fwd[1] * dist - h * 0.64, cam[2] + fwd[2] * dist];
    const yawTo = (p) => Math.atan2(cam[0] - p[0], cam[2] - p[2]);
    if (d < -0.4) return null;
    if (d < 0) {                                                                  // anticipation: it twitches, it does not step
      const j = onTwos(t, 12);
      return { pos: fig0.pos, yaw: null, sx: 1, sy: 1, jx: 0.03 * (hash(Math.floor(j * 12)) * 2 - 1) * (1 + (d + 0.4) * 2), near };
    }
    let u = 1;
    if (kind === 'lunge') u = ease.outExpo(clamp(onTwos(d, fps) / 0.22));         // stepped: four or five poses, no in-betweens
    const pos = kind === 'lunge' ? [lerp(fig0.pos[0], near[0], u), lerp(fig0.pos[1], near[1], u) + 2.2 * Math.sin(Math.PI * u) * (1 - u), lerp(fig0.pos[2], near[2], u)] : near;
    const stretch = kind === 'lunge' && d < 0.22 ? 0.55 * (1 - u) : 0, land = d >= (kind === 'lunge' ? 0.22 : 0) ? -0.4 * (1 - settle(d - (kind === 'lunge' ? 0.22 : 0), { zeta: 0.22, hz: 2.6 })) : 0;
    const sq = squash(stretch + land, 0.35);
    const after = d > 0.35 ? 0.05 * jitter(d, 9, 3) : 0;                           // aftermath: it never quite holds still
    return { pos: [pos[0] + after * 3, pos[1], pos[2]], yaw: yawTo(pos), sx: sq.sx, sy: sq.sy, jx: after, near };
  };

  H.onStep((t) => {
    const P = H.post, o = P?.o; if (!o) return;
    if (!base) { base = { chroma: o.chroma, noise: o.noise, tear: o.tear }; if (figure) fig0 = { pos: [figure.group.position.x, figure.group.position.y, figure.group.position.z], sc: [figure.group.scale.x, figure.group.scale.y, figure.group.scale.z] }; }
    const f = S.fx(t);
    P.flicker = (P.flicker ?? 1) * f.frame * (1 + f.flash);
    P.fade = 1 - f.black;                                                       // true black (post.fade): the haze and grain go too
    o.chroma = base.chroma + f.chroma; o.noise = base.noise + f.noise; o.tear = base.tear + f.tear;
    if (figure && fig0) {
      const g = figure.group, a = S.figureAt(t);
      if (!a) { g.position.set(...fig0.pos); g.scale.set(...fig0.sc); }       // before it moves, the scene owns the figure (rotation too)
      else { g.position.set(a.pos[0], a.pos[1], a.pos[2]); g.scale.set(fig0.sc[0] * a.sx, fig0.sc[1] * a.sy, fig0.sc[2]); if (a.yaw != null) g.rotation.y = a.yaw; g.rotation.z = a.jx; }
    }
  });
  H.onRestart?.(() => { if (figure && fig0) { figure.group.position.set(...fig0.pos); figure.group.scale.set(...fig0.sc); figure.group.rotation.z = 0; } });

  // the lens follows the thing once it moves (a blurred monster is a smudge), and the camera and the sound join the hit
  if (rig) {
    rig.shake(at, { amp: 1.15 * k.shake, dur: 0.7 });
    rig.punch(at, { amount: calm ? 0.1 : 0.26, dur: 0.45 });
    rig.punch(at - 0.12, { amount: -0.03, dur: 0.12 });                           // recoil: the lens widens a hair before the hit
    (rig.focusHooks ||= []).push((t) => { if (t < at - 0.05 || !figure) return null; const a = S.figureAt(t); return a ? [a.pos[0], a.pos[1] + figH() * 0.7 * a.sy, a.pos[2]] : null; });
  }
  if (sfx && sound) sfx.scare(at, { kind: soundKind, lull, pan });
  H.scare = S;
  return S;
}
