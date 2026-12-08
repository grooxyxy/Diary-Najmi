# Camera movement

`assets/lib/dread-camera.js`: a shot list that is a pure function of the clock. The camera is a character
(`dread.md` law 5): it creeps, it hesitates, it does not know what is behind it.

```js
const rig = createCameraRig(H, { base: { target: [-3, 2, -13], yaw: 0, pitch: 28, dist: 42 }, subjectY: 0.1, handheld: 0.35 });
rig.hold(0, 2, { target: [-7.4, 4.2, -17.5], yaw: -7, pitch: 9, dist: 15 })   // a pose is a CUT when it is not where the last shot ended
   .cut(2, { target: [-3.4, 3, -18], yaw: -4, pitch: 25, dist: 42 })
   .creep(2, 9.8, { amount: 0.12 }).orbit(5, 9.8, { deg: 7 })                   // moves overlap freely: they add up
   .hesitate(9.8, 14.2, { amount: 0.1 }).pan(12.6, 15.4, { to: [fx, 4.2, fz] })
   .dutch(14.2, 16.8, { roll: 2.6 }).vertigo(15, 17.5, { amount: 0.1 });
rig.rack(12.6, 15.4, lampPoint, figurePoint);                                    // focus leaves one thing for another
rig.install();                                                                   // before H.start()
```

A pose is `{ target: [x, y, z], yaw (deg, 0 = camera on +z), pitch (deg), dist, fov (a multiple of the frame's own, 1 = as
authored), roll (deg) }`. Moves are relative to where the previous one ended, so they chain.

## The moves

| Move | Use it for | Notes |
|---|---|---|
| `hold(t0, t1, pose?)` | the locked frame, the establishing beat | handheld still breathes; a pose re-frames (a cut) |
| `cut(t, pose)` | a hard cut | never cut onto the thing moving; cut onto the room, then let it move |
| `push` / `pull` | dolly in / out by a fraction of the distance | push is the default; pulling back reveals what was always there |
| `creep` | a push that barely starts, then commits | `ease.creep`, extra handheld |
| `hesitate` | moves, stalls near 40 %, goes on | the stall is the dread |
| `orbit(deg)` | a slow arc round the subject | never faster than ~3 deg/s |
| `crane(dPitch, dY)` | change height | rising = exposure, dropping = trapped |
| `pan(to / by)` | the camera stays, its aim moves | a head turning toward a sound |
| `whip(to)` | a fast pan | counts as a cut in the continuity check |
| `dutch(roll)` | tilt the horizon | 3 to 7 degrees; small is worse than big |
| `zoom(fov)` | the lens, not the camera | tighter = voyeur |
| `vertigo(amount)` | dolly zoom: push in, lens widens | the room stretches, the subject does not |
| `rack(t0, t1, from, to)` | rack focus | the lens leaves one thing for another |
| `shake(t, { amp, dur })`, `punch(t, { amount })` | overlays for the hit | decaying shake; the lens jumps closer and settles |

## Rules

1. The first frame is the hook: something wrong, in focus, in the safe area, in under a second.
2. One move at a time on the main axis (push OR orbit OR pan); overlays (handheld, dutch) are allowed.
3. A cut is a decision: cut at a sound, never mid-move.
4. `subjectY` (0.1 to 0.2) lifts the subject above the middle of a vertical frame: clear of the caption and buttons.
5. The ground must never show its edge: fog and `bounds` cover it; check the lowest pitch you use.
6. Run `await rig.check(duration)`: it steps every frame through `checkContinuity` (cuts, whips and punches excluded).
7. The rig is applied by `H.setCameraController`: dragging is off while it runs (`?free` in the template restores it).
