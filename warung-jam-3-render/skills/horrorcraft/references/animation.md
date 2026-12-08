# Animation principles for horror

The twelve principles, read for dread. Each one maps to a function in `assets/lib/dread-anim.js` (pure functions of
time, so a capture and a live run agree) and to the place the Hollow Lane template uses it. Read this when a move
"works" but does not frighten: it is nearly always one of these missing.

| # | Principle | What it does for horror | Function / where used |
|---|---|---|---|
| 1 | **Squash and stretch** | The lunge stretches along its path, lands squashed, settles. Volume holds (a card has no thickness: width x height must). | `squash(v)`; `dread-scare.js` lunge |
| 2 | **Anticipation** | Every hard change is announced by a small move the other way: the lamp dips, the figure twitches back, the lens widens a hair. The viewer feels it coming a quarter-second before it lands. | `anticipate(u)`; the figure's four turns; the scare's `[-0.4, 0)` window |
| 3 | **Staging** | One thing moves, everything else is still. The figure turns only inside a dark window, where you cannot look. | `dark(t)` windows in `scene.js`; `hold()`, `pose()` |
| 4 | **Straight ahead / pose to pose** | Horror is pose to pose: hold a pose, change it fast, hold again. Frame-by-frame drift reads as a living thing; held poses read as something wrong. | `pose()`, `keys()` |
| 5 | **Follow-through and overlap** | The lunge ends and the cloak-edge, shadow and camera shake arrive late. Parts settle at different times. | `lag()`, `chain()`; shake and punch trail the hit in `dread-camera.js` |
| 6 | **Slow in, slow out** | The default for everything except the scare. A creeping camera eases out of stillness (`creep`); the hit has no ease-in (`outExpo`): nearly all of it in the first frames. | `ease.inOut`, `ease.creep`, `ease.outExpo` |
| 7 | **Arcs** | Nothing alive moves in a straight line. The lunge bows up by ~2 units on the way in; a swinging lamp is a decaying pendulum. | `arc()`, `swing()` |
| 8 | **Secondary action** | Tiny motion that is never exactly still: handheld drift, the lens breathing, a lamp's slow gutter, a mote crossing the lens. | `breathe()`, `jitter()`; camera `handheld` |
| 9 | **Timing** | Count in beats, not seconds. Hold 4 s, change in 0.3 s. Stepped time ("on twos", 8 to 12 fps) makes a pose change read as stop-motion: something that should not be moving, moving. | `onTwos(t, fps)`, `steps()`; the figure at 10 fps, the lunge at 18 fps |
| 10 | **Exaggeration** | A scare is the real thing pushed 30 % too far: the figure fills the frame, the hit is 20 dB over the bed, the flash is brighter than the scene. Quiet beats are exaggerated the other way (the bed leaves entirely). | `exaggerate()`; the scare's `fill` and flash |
| 11 | **Solid drawing** | The kit's equivalent: pieces are slotted crosses with real depth and a lit side, never a flat sticker. A thing that rushes the lens must still read as a body (`cross: true`, edge-on sliver at the start). | `H.popup(..., { cross: true })` |
| 12 | **Appeal** | In horror, appeal is the wrong note done well: a face that is almost a face, two dark holes and nothing else. The design is the animation's best frame. | `G.paintFigure()` |

## Recipes

**A turn that cannot be caught.** Four poses, each inside a lamp blackout, drawn on twos, with an anticipation twitch back:

```js
const STEPS = [1.45, 1.1, 0.72, 0.34, 0.0], DARK = [6.4, 9.7, 12.5, 15.0];
const yaw = (t) => { const tt = onTwos(t, 10); let y = STEPS[0];
  DARK.forEach((d, i) => { const u = (tt - d) / 0.3; if (u >= 0) y = u < 1 ? STEPS[i] + (STEPS[i + 1] - STEPS[i]) * anticipate(u, { pull: 0.16, go: 'outBack' }) : STEPS[i + 1]; });
  return y; };
```

**A lunge.** Anticipation (0.4 s: lamp stutters, figure twitches), then `outExpo` position on twos at 18 fps over 0.22 s,
stretched while it travels (`squash(+0.55 * (1 - u))`), then squashed on arrival and settled with `settle(t, { zeta: 0.22 })`.
See `createScare` (`dread-scare.js`).

**A camera that does not want to.** `creep` (barely moves, then commits), then `hesitate` (moves, stalls near 40 %, goes
on). The stall is the dread. Never a smooth heroic glide (`dread.md` law 5).

**Rule of one.** One thing moves per beat. If the camera, the lamp and the figure all move together the eye has
nothing to hold and the frame reads as busy, not wrong.

## Checks before you render

- Every move is a pure function of `t` (no `Math.random`, no wall clock). `rig.check(duration)` runs the continuity test.
- Count the movers in each beat: more than one is a staging failure.
- The scare has an anticipation, a hit and an aftermath (`kind`, `hold` in `createScare`); a hit with no anticipation is a
  bang, not a scare.
- Stepped motion (`onTwos`) only on the thing that should be wrong. Stepping the camera too reads as a dropped-frame bug.
