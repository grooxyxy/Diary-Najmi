# Dread: timing, camera, motion and sound

Horror is mostly what you withhold and when. The engine gives you flicker, pulse, fog and slow motion; this file says
how to use them. Everything here is a default you can break on purpose.

Read this when: planning a clip's beats, wiring `H.onStep`, or choosing what the camera and the sound do.

## 1. Laws

1. **Withhold.** Show the room before the thing in it; show the thing small, far, and partly in fog before it is near.
2. **Stillness is the threat.** A figure that does not move is worse than one that runs. Move it only while nothing is
   looking at it, or in steps that are too small to see (a few degrees a second).
3. **One wrong thing per frame.** A pale face, a door open that should be shut, a window lit in a dead house.
4. **Slow, then once, fast.** Long dolly or hold, then a single sharp change (a lamp dies, the figure is nearer). Never a
   second one in the same ten seconds.
5. **The camera is a character.** It creeps, it hesitates, it does not know what is behind it. Prefer a slow push-in over
   an orbit; never a smooth heroic glide.
6. **Sound leads.** The sound arrives a second before the picture changes and stays a second after.
7. **Restraint with gore.** Dread, not injury: no depicted harm to real or identifiable people; no gratuitous violence.

## 2. Flicker, pulse, turn: the three hooks used in `scene.js`

```js
// a failing lamp: slow breath * fast jitter * now and then a near blackout; deterministic in the clock
const flicker = (t, seed = 0) => { /* see templates/stage-3d/scene.js */ };
H.onStep((t) => {
  H.lampLights.forEach((L, i) => { L.intensity = 5.5 * L.userData.k * flicker(t, i * 1.7); }); // each H.lamp
  H.post.flicker = 0.93 + 0.07 * flicker(t, 0.4);                  // the whole frame breathes with it
  H.post.pulse = turnProgress > 0.6 ? (Math.max(0, Math.sin(t * 1.15 * 2 * Math.PI)) ** 6) * (turnProgress - 0.6) * 1.2 : 0;
  H.spots.figure.group.rotation.y = 1.45 * (1 - smoothstep(turnProgress));   // edge-on -> facing the lens
});
```
Everything is a pure function of the clock `t`, so a capture is deterministic and a restart replays identically.
Keep the near blackout rare (one in five seconds at most) and short (under 0.4 s).

## 3. A 20-second clip (the shape that works)

| t | beat | tools |
|---|---|---|
| 0 to 4 | establish: fog, a lit window, a lane, wind | pieces rise (`autoOpen`), `life.mist`, `life.motes` |
| 4 to 10 | slow push toward the chapel; the lamp flickers once | `setCameraController`, `flicker` |
| 10 to 16 | something far down the lane that was not there: the figure | position it in fog; nothing else moves |
| 16 to 19 | the lamp dies for 0.3 s; when it returns the figure has turned | `flicker` blackout, `rotation.y` |
| 19 to 20 | hold; heartbeat only; cut to black | `post.pulse`, hard cut |

## 4. Camera

Lower pitch than a "map" view (25 to 35 degrees), closer (`dist` 38 to 46), a target a little below the horizon of the
action. Add a 0.1 to 0.3 degree handheld drift (two incommensurate sines) so the frame is never perfectly still.
Never show the edge of the ground: fog and `bounds` cover it; keep `hazeEnd` inside the bounds.

## 5. Sound (what the picture needs)

The kit now generates it: `assets/lib/dread-sfx.js` (18 voices, a mixer with pan, distance, a reverb room and ducking;
`references/horror-sound.md`). The three layers are the same: a **bed** (a low drone, a detuned pair a few Hz apart, wind
under 400 Hz), **events** (a creak, a knock, a distant bell with a long tail, a breath, a heartbeat at 55 to 70 bpm under the
figure's turn) and **silence** (`S.silence(t, dur)` drops the bed; the half second before a turn is the loudest thing in the
clip). Events sit 10 to 15 dB over a bed you can barely hear, and sound leads the picture by a beat. A stinger is allowed once
per clip and only after a long quiet (`S.scare(t)`, `references/jumpscare.md`); more than one and the dread turns to noise.

## 6. Camera, animation, portrait

Moves: `references/camera.md` (`createCameraRig`). Principles: `references/animation.md`. A vertical clip needs a hook in the
first second and the subject above the caption area: `references/portrait.md`.
