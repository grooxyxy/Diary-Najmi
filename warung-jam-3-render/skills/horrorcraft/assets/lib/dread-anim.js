// horrorcraft / dread-anim.js
// The twelve principles of animation as small PURE functions of time (engine-free, no state, deterministic: a capture
// and a live run give the same frame). Each function says which principle it is; references/animation.md maps all
// twelve to horror and shows the recipes.
//
//   timing + slow in / slow out ... ease.*, keys()
//   stepped (stop-motion, "on twos") onTwos(), steps()
//   anticipation .................. anticipate()
//   overshoot + settle ............ settle()
//   follow-through + overlap ...... lag(), chain()
//   squash and stretch ............ squash()
//   arcs .......................... arc(), swing()
//   secondary action .............. jitter(), breathe()
//   staging / exaggeration ........ hold(), pose()
//
// Usage: const k = keys([[0, 0], [1.2, 1], [2, 0.8]], 'inOut'); group.rotation.y = k(t);

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const unlerp = (a, b, v) => (b === a ? 0 : clamp((v - a) / (b - a)));
export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Easing: every curve maps 0..1 to 0..1 (outBack / elastic overshoot past 1 on the way). */
export const ease = {
  linear: (u) => u,
  in: (u) => u * u * u,                                             // slow in: a slow start, a hard finish (a lunge)
  out: (u) => 1 - (1 - u) ** 3,                                     // slow out: a fast start that settles
  inOut: (u) => u * u * u * (u * (u * 6 - 15) + 10),                // smootherstep: the default "slow in, slow out"
  inSine: (u) => 1 - Math.cos((u * Math.PI) / 2),
  outSine: (u) => Math.sin((u * Math.PI) / 2),
  inOutSine: (u) => 0.5 - 0.5 * Math.cos(Math.PI * u),
  inExpo: (u) => (u <= 0 ? 0 : 2 ** (10 * u - 10)),
  outExpo: (u) => (u >= 1 ? 1 : 1 - 2 ** (-10 * u)),                // the scare: nearly all of it in the first few frames
  outBack: (u) => { const c = 1.70158; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; },
  inBack: (u) => { const c = 1.70158; return (c + 1) * u * u * u - c * u * u; },   // pulls back first (anticipation) then goes
  creep: (u) => 0.65 * u * u + 0.35 * u ** 5,                       // barely moving, then committed: a camera that dares
  // the camera hesitates: moves, stalls near 40 %, then goes on (the stall is the dread)
  hesitate: (u) => (u < 0.4 ? 0.45 * ease.inOut(u / 0.4) : u < 0.62 ? 0.45 + 0.02 * ((u - 0.4) / 0.22) : 0.47 + 0.53 * ease.inOut((u - 0.62) / 0.38)),
};
export const easeFn = (e) => (typeof e === 'function' ? e : ease[e] || ease.inOut);

/** Keyframes [[t, value], ...] -> f(t). Eases between neighbours (per-key `ease` as a 3rd item), holds before / after. */
export function keys(frames, defaultEase = 'inOut') {
  const f = [...frames].sort((a, b) => a[0] - b[0]);
  return (t) => {
    if (t <= f[0][0]) return f[0][1];
    for (let i = 1; i < f.length; i++) {
      if (t <= f[i][0]) { const [t0, v0] = f[i - 1], [t1, v1, e] = f[i]; return lerp(v0, v1, easeFn(e || defaultEase)(unlerp(t0, t1, t))); }
    }
    return f[f.length - 1][1];
  };
}

/** Pose to pose: hold each pose, then change in `dur` seconds (a hard hold is staging: nothing else moves). */
export function pose(list, dur = 0.25, e = 'inOut') {   // list [[t, value], ...]: the value changes AT t, over dur
  const f = [...list].sort((a, b) => a[0] - b[0]);
  return (t) => { let v = f[0][1]; for (let i = 1; i < f.length; i++) { if (t >= f[i][0]) v = f[i][1]; else if (t > f[i][0] - 1e-9) break; }
    for (let i = 1; i < f.length; i++) if (t >= f[i][0] && t < f[i][0] + dur) return lerp(f[i - 1][1], f[i][1], easeFn(e)(unlerp(f[i][0], f[i][0] + dur, t)));
    return v; };
}
export const hold = (t, t0, t1) => t >= t0 && t < t1;

/** Stepped time ("on twos"): the pose changes only `fps` times a second. 12 fps reads as stop-motion; 6-8 reads as
 *  something that should not be moving. Feed the result to any f(t). */
export const onTwos = (t, fps = 12) => Math.floor(t * fps) / fps;
export const steps = (u, n) => Math.floor(clamp(u) * n) / n;

/** Anticipation: before the main move (u = 0..1 over the whole gesture) go the other way a little. Returns the 0..1
 *  progress, which dips below 0 by `pull` during the first `share` of the gesture, then goes (outExpo by default). */
export function anticipate(u, { pull = 0.12, share = 0.3, go = 'outExpo' } = {}) {
  u = clamp(u);
  if (u < share) return -pull * Math.sin((u / share) * Math.PI * 0.5) ** 2;   // winds back to -pull ...
  return lerp(-pull, 1, easeFn(go)((u - share) / (1 - share)));              // ... then goes
}

/** Overshoot and settle: the step response of a damped spring, closed form (a pure function of time since the
 *  move began). zeta < 1 overshoots; 0.25-0.45 reads as a heavy thing settling, 0.1 as a nervous one. */
export function settle(sec, { zeta = 0.35, hz = 2.2 } = {}) {
  if (sec <= 0) return 0;
  const w = 2 * Math.PI * hz, d = Math.sqrt(1 - zeta * zeta), wd = w * d;
  return 1 - Math.exp(-zeta * w * sec) * (Math.cos(wd * sec) + (zeta / d) * Math.sin(wd * sec));
}

/** Follow-through and overlapping action: the same curve, late. `lag(f, t, 0.15)` for a part that trails the body;
 *  `chain(f, t, 4, 0.08)` for n links (a coat hem, a chain, branches) each later than the one before. */
export const lag = (f, t, delay) => f(t - delay);
export const chain = (f, t, n, delay) => Array.from({ length: n }, (_, i) => f(t - delay * (i + 1)));

/** Squash and stretch with the volume kept: v = +1 fully stretched along its length, -1 fully squashed (a card
 *  has no thickness, so it is width x height that must hold). Returns { sx, sy } to multiply into group.scale. */
export function squash(v, k = 0.35) { const sy = 1 + k * v, sx = 1 / Math.sqrt(Math.max(0.2, sy)); return { sx, sy }; }

/** Arc: a path from a to b that bows up by `h` (positions are arrays [x, y, z]); no thing moves in a straight line. */
export function arc(a, b, h, u) { u = clamp(u); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 4 * h * u * (1 - u), lerp(a[2], b[2], u)]; }
/** A pendulum that loses energy (a swinging lamp, a hanging sign): angle in radians. */
export const swing = (t, { amp = 0.3, hz = 0.55, damp = 0.12, phase = 0 } = {}) => amp * Math.exp(-damp * Math.max(0, t)) * Math.sin(2 * Math.PI * hz * t + phase);

/** Secondary action: tiny motion that is never exactly still. `breathe` is a slow two-sine drift (0..1 around 0);
 *  `jitter` is stepped noise (a twitch), `rate` times a second. */
export const breathe = (t, hz = 0.23, seed = 0) => 0.6 * Math.sin(2 * Math.PI * hz * t + seed) + 0.4 * Math.sin(2 * Math.PI * hz * 1.618 * t + seed * 2.3);
export const jitter = (t, rate = 14, seed = 0) => hash(Math.floor(t * rate) + seed * 17.3) * 2 - 1;

/** Exaggeration (without it a horror beat is just a camera move): push a 0..1 value away from the middle. */
export const exaggerate = (u, k = 1.4) => clamp(0.5 + (u - 0.5) * k, -0.2, 1.2);
