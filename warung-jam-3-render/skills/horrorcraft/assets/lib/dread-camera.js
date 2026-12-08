// horrorcraft / dread-camera.js
// A camera that is a character: a shot list that is a PURE function of the clock (so a capture and a live run film
// the same frames), with the moves horror uses and the ones it avoids, handheld, shake, a punch-in for the scare,
// and a frame that keeps the subject out of the lower third of a vertical video.
//
//   const rig = createCameraRig(H, { base: { target: [0, 2, -13], yaw: 0, pitch: 18, dist: 40 }, subjectY: 0.18 });
//   rig.hold(0, 2)                                   // the first two seconds: a locked, slightly wrong frame
//      .creep(2, 9, { amount: 0.25 })                // a push that barely starts, then commits
//      .hesitate(9, 13, { amount: 0.12 })            // it moves, stalls, goes on
//      .pan(13, 15, { to: [8, 3, -26] })             // the head turns toward what it heard
//      .vertigo(15, 18, { amount: 0.3 })             // dolly-zoom: the room stretches, the subject does not
//   rig.shake(19, { amp: 1, dur: 0.6 }); rig.punch(19, { amount: 0.28 });
//   rig.install();                                   // H.setCameraController(...), call after H.start() is NOT needed
//
// A pose is { target: [x, y, z], yaw (deg, 0 = camera on +z), pitch (deg above the ground), dist, fov (a multiple of
// the frame's own fovY, 1 = as authored), roll (deg) }. Moves are relative to the pose the previous move ended on, so
// they chain; give `from` / `to` to be exact. A shot that starts where the last did not end is a CUT (rig.cuts()).
import { ease, easeFn, lerp, unlerp, clamp, hash } from './dread-anim.js';

const RAD = Math.PI / 180;
const V = (a) => [a[0], a[1], a[2]];
const vlerp = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const polar = ({ target, yaw, pitch, dist }) => {
  const y = yaw * RAD, p = pitch * RAD;
  return [target[0] + Math.sin(y) * Math.cos(p) * dist, target[1] + Math.sin(p) * dist, target[2] + Math.cos(y) * Math.cos(p) * dist];
};
// smooth 1-D noise from incommensurate sines: never repeats within a clip, never needs state
const wob = (t, s) => 0.5 * Math.sin(t * 1.31 + s * 7.1) + 0.3 * Math.sin(t * 2.17 + s * 3.7) + 0.2 * Math.sin(t * 3.83 + s * 1.9);

export function createCameraRig(H, { base = {}, subjectY = 0, handheld = 0.35, breath = 0.004, seed = 3 } = {}) {
  const B = { target: [0, 2, 0], yaw: 0, pitch: 20, dist: 40, fov: 1, roll: 0, ...base };
  const shots = [];          // { t0, t1, from, to, ease, pan, handheld, focus }
  const shakes = [], punches = [];
  let last = { ...B, target: V(B.target) };
  const rig = { shots, shakes, punches, subjectY, handheld, focusHooks: [] };   // focusHooks: (t, eval) => [x, y, z] | null (the scare pulls focus onto the thing)

  /** Add a shot. from defaults to where the last one ended; `to` merges over from. */
  rig.shot = (s) => {
    const from = { ...last, ...(s.from || {}) }, to = { ...from, ...(s.to || {}) };
    from.target = V(from.target); to.target = V(to.target);
    shots.push({ t0: s.t0, t1: s.t1 ?? s.t0, from, to, ease: s.ease || 'inOut', pan: !!s.pan, handheld: s.handheld ?? null, focus: s.focus || null });
    shots.sort((a, b) => a.t0 - b.t0);
    last = to;
    return rig;
  };
  const rel = (t0, t1, f, o = {}) => rig.shot({ t0, t1, to: f(last), ...o });
  // ---- the moves --------------------------------------------------------------------------------------------------
  /** Locked off (handheld still breathes). `pose` re-frames (a CUT) when given. */
  rig.hold = (t0, t1, pose) => rig.shot({ t0, t1, from: pose, to: pose || {}, ease: 'linear' });
  /** A cut to a new framing at t (the next shot starts there). */
  rig.cut = (t, pose, t1 = t) => rig.shot({ t0: t, t1, from: pose, to: pose, ease: 'linear' });
  /** Dolly in by `amount` (0.2 = 20 % of the distance). The default horror move. */
  rig.push = (t0, t1, { amount = 0.2, ease: e = 'inOut', ...o } = {}) => rel(t0, t1, (p) => ({ dist: p.dist * (1 - amount) }), { ease: e, ...o });
  rig.pull = (t0, t1, { amount = 0.2, ease: e = 'inOut', ...o } = {}) => rel(t0, t1, (p) => ({ dist: p.dist * (1 + amount) }), { ease: e, ...o });
  /** A push that barely starts and then commits (it should feel like the camera does not want to). */
  rig.creep = (t0, t1, { amount = 0.2, ...o } = {}) => rig.push(t0, t1, { amount, ease: 'creep', handheld: 0.6, ...o });
  /** A push that stalls near 40 % and goes on: the camera hesitates. */
  rig.hesitate = (t0, t1, { amount = 0.15, ...o } = {}) => rig.push(t0, t1, { amount, ease: 'hesitate', ...o });
  /** Arc round the subject by `deg` (a slow orbit shows the thing was never alone). Never faster than ~3 deg/s. */
  rig.orbit = (t0, t1, { deg = 12, ease: e = 'inOutSine', ...o } = {}) => rel(t0, t1, (p) => ({ yaw: p.yaw + deg }), { ease: e, ...o });
  /** Crane: change the height (pitch) and, if given, the aim height. */
  rig.crane = (t0, t1, { dPitch = 10, dY = 0, ease: e = 'inOut', ...o } = {}) => rel(t0, t1, (p) => ({ pitch: p.pitch + dPitch, target: [p.target[0], p.target[1] + dY, p.target[2]] }), { ease: e, ...o });
  /** Pan / tilt: the camera stays, its aim moves to `to` ([x, y, z]) or by `by`. */
  rig.pan = (t0, t1, { to, by, ease: e = 'inOut', ...o } = {}) => rig.shot({ t0, t1, pan: true, to: { target: to || [last.target[0] + (by?.[0] || 0), last.target[1] + (by?.[1] || 0), last.target[2] + (by?.[2] || 0)] }, ease: e, ...o });
  /** A whip pan: fast, hard-eased; counts as a cut for the continuity check. */
  rig.whip = (t0, t1, { to, ...o } = {}) => rig.pan(t0, t1, { to, ease: 'inExpo', whip: true, ...o });
  /** Tilt the horizon (Dutch angle) by deg: something is off. Small is worse than big: 3 to 7 degrees. */
  rig.dutch = (t0, t1, { roll = 5, ease: e = 'inOut', ...o } = {}) => rel(t0, t1, () => ({ roll }), { ease: e, ...o });
  /** Zoom (the lens, not the camera) to fov x. 1 = as authored; 0.7 = tighter. */
  rig.zoom = (t0, t1, { fov = 0.8, ease: e = 'inOut', ...o } = {}) => rel(t0, t1, () => ({ fov }), { ease: e, ...o });
  /** Dolly zoom: push in by `amount` while the lens widens to keep the subject the same size; the world stretches. */
  rig.vertigo = (t0, t1, { amount = 0.3, ease: e = 'inOut', ...o } = {}) => rel(t0, t1, (p) => ({ dist: p.dist * (1 - amount), fov: p.fov / (1 - amount) }), { ease: e, ...o });
  /** Rack focus: the lens moves from one point to another over t0..t1 (applies to the shot active at t0). */
  rig.rack = (t0, t1, from, to) => { const s = shots.findLast ? shots.findLast((q) => q.t0 <= t0) : [...shots].reverse().find((q) => q.t0 <= t0); if (s) s.focus = { t0, t1, from, to }; return rig; };
  /** Overlays on any shot: a decaying shake (amp 1 = ~1 degree) and a punch-in (the lens jumps closer and settles). */
  rig.shake = (t, { amp = 1, dur = 0.6, hz = 26 } = {}) => { shakes.push({ t, amp, dur, hz }); return rig; };
  rig.punch = (t, { amount = 0.25, dur = 0.5 } = {}) => { punches.push({ t, amount, dur }); return rig; };

  // ---- evaluate (pure in t) ---------------------------------------------------------------------------------------
  function shotAt(t) { let s = shots[0]; for (const q of shots) if (q.t0 <= t) s = q; return s; }
  /** The camera at time t: { pos, aim, fov (multiple), roll (deg), focus, shot }. withFocusHooks = false skips the focus hooks (they call this). */
  rig.eval = (t, withFocusHooks = true) => {
    const s = shotAt(t) || { from: last, to: last, t0: 0, t1: 0, ease: 'linear', pan: false, handheld: null, focus: null };
    const u = s.t1 > s.t0 ? easeFn(s.ease)(unlerp(s.t0, s.t1, t)) : 1;
    let pos, aim, pose;
    if (s.pan) { pos = polar(s.from); aim = vlerp(s.from.target, s.to.target, u); pose = { ...s.from, target: aim }; }
    else {
      pose = { target: vlerp(s.from.target, s.to.target, u), yaw: lerp(s.from.yaw, s.to.yaw, u), pitch: lerp(s.from.pitch, s.to.pitch, u), dist: lerp(s.from.dist, s.to.dist, u), fov: lerp(s.from.fov, s.to.fov, u), roll: lerp(s.from.roll, s.to.roll, u) };
      pos = polar(pose); aim = pose.target;
    }
    pos = V(pos);
    pose.dist *= 1 + breath * Math.sin(t * 1.1);
    let fov = pose.fov, roll = pose.roll, dyaw = 0, dpitch = 0;
    // handheld: the frame is never perfectly still (angles in degrees, tiny)
    const hh = (s.handheld ?? handheld);
    if (hh > 0) { dyaw += 0.22 * hh * wob(t, seed); dpitch += 0.18 * hh * wob(t, seed + 1); roll += 0.12 * hh * wob(t, seed + 2);
      pos[0] += 0.09 * hh * wob(t, seed + 3); pos[1] += 0.07 * hh * wob(t, seed + 4); }
    for (const k of shakes) { const d = t - k.t; if (d >= 0 && d < k.dur) { const e = Math.exp(-6 * d / k.dur) * (1 - d / k.dur); const n = (a) => hash(Math.floor(t * k.hz) + a * 31.7 + k.t * 13) * 2 - 1;
      dyaw += 1.1 * k.amp * e * n(1); dpitch += 0.9 * k.amp * e * n(2); roll += 0.7 * k.amp * e * n(3); } }
    for (const k of punches) { const d = t - k.t; if (d >= 0 && d < k.dur) fov *= 1 - k.amount * Math.exp(-5 * d / k.dur) * Math.cos(d / k.dur * Math.PI * 0.5) ** 2; }
    // a yaw / pitch wobble turns the aim about the camera (small angles: the aim point swings on the view sphere)
    if (dyaw || dpitch) { const dx = aim[0] - pos[0], dy = aim[1] - pos[1], dz = aim[2] - pos[2], r = Math.hypot(dx, dy, dz) || 1;
      const a = Math.atan2(dx, dz) + dyaw * RAD, e = Math.asin(clamp(dy / r, -1, 1)) + dpitch * RAD;
      aim = [pos[0] + Math.sin(a) * Math.cos(e) * r, pos[1] + Math.sin(e) * r, pos[2] + Math.cos(a) * Math.cos(e) * r]; }
    let focus = aim;
    if (s.focus) focus = vlerp(s.focus.from, s.focus.to, ease.inOut(unlerp(s.focus.t0, s.focus.t1, t)));
    const e0 = { pos, aim, fov, roll, focus, shot: s };
    if (withFocusHooks) for (const fh of rig.focusHooks) { const p = fh(t, e0); if (p) focus = p; }   // (hooks read the camera with withFocusHooks = false: no loop)
    return { pos, aim, fov, roll, focus, shot: s };
  };
  /** Hard cuts: where a shot starts away from where the last one ended (or is a whip): the continuity check skips them. */
  rig.cuts = () => shots.slice(1).filter((s, i) => {
    const p = shots[i], d = Math.hypot(...s.from.target.map((v, k) => v - p.to.target[k])), dd = Math.abs(s.from.dist - p.to.dist) + Math.abs(s.from.yaw - p.to.yaw) + Math.abs(s.from.pitch - p.to.pitch);
    return d > 0.5 || dd > 0.5;
  }).map((s) => s.t0);
  /** Run dread-motion's checkContinuity over the whole film (cuts excluded); returns { ok, issues }. */
  rig.check = async (duration, opts = {}) => {
    const { checkContinuity } = await import('./dread-motion.js');
    const whips = shots.filter((s) => s.ease === 'inExpo' && s.pan).map((s) => s.t1);
    return checkContinuity((t) => ({ pos: rig.eval(t).pos }), { duration, fps: 60, maxPosStep: 0.9, cuts: [...rig.cuts(), ...whips, ...punches.map((p) => p.t)], ...opts });
  };
  /** Apply a pose to the harness camera (ctx = what the harness passes a controller). */
  rig.apply = (e, ctx) => {
    const { camera, target, post, frame } = ctx;
    camera.position.set(e.pos[0], e.pos[1], e.pos[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(e.aim[0], e.aim[1], e.aim[2]);
    const fovY = frame.fovY * e.fov;
    if (rig.subjectY) camera.rotateX(-Math.atan(rig.subjectY * Math.tan(fovY * RAD / 2)));     // the subject rides above the middle: clear of the caption and the buttons
    if (e.roll) camera.rotateZ(e.roll * RAD);
    if (Math.abs(camera.fov - fovY) > 1e-4) { camera.fov = fovY; camera.updateProjectionMatrix(); }
    target.set(e.aim[0], e.aim[1], e.aim[2]);
    post.focus.set(e.focus[0], e.focus[1], e.focus[2]);
    if (ctx.shadowAt && ctx.fitShadow && ctx.shadowAt.distanceTo(target) > 4) { ctx.shadowAt.copy(target); ctx.fitShadow(ctx.lights, ctx.shadowAt); }
    camera.updateMatrixWorld();
  };
  rig.install = () => { H.setCameraController((time, dt, ctx) => rig.apply(rig.eval(time), ctx)); H.rig = rig; return rig; };
  return rig;
}
