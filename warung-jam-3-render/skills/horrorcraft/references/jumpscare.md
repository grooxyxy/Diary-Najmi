# The jumpscare

`assets/lib/dread-scare.js`. One per clip, after a long quiet, with a lull in front of it: the lull is the setup, the hit is
the punchline. A scare with no quiet before it is just a loud noise.

```js
const scare = createScare(H, { at: 17.6, kind: 'lunge', figure: H.spots.figure, rig, sfx: S, height: 7.4, hold: 0.8 });
H.onStep((t) => { lamp.intensity = base * flicker(t) * scare.fx(t).lamp; });   // register this hook BEFORE createScare
```

| Phase (s, relative to `at`) | Picture | Sound (`S.scare`) | Camera |
|---|---|---|---|
| `[-lull, -0.4)` the lull | nothing moves; the frame tightens a hair | the bed leaves (`-50 dB`), real silence | holds |
| `[-0.4, 0)` anticipation | the lamp stutters down, the figure twitches | an intake (`suck`), a whoosh | recoil: the lens widens a hair |
| `[0, 0.25)` the hit | flash (one bright frame-pair), chroma burst, static, tear | `stinger` (slam, boom, cluster, screech), `thud` | shake + punch-in |
| `[0, hold)` aftermath | the figure at the lens, jittering on twos | the tail rings out | settles |
| `[hold, ...)` | hard cut to black (`post.fade = 0`) | music box winding down | |

`kind`: `lunge` (the figure rushes the lens, on twos), `blackout` (the light stutters out; when it returns the figure is
already there), `cut` (a hard cut to a close-up: give the rig a `cut` at `at`). `soundKind`: `slam | screech | boom`.

## Safety and taste

- **One per clip.** A second hit teaches the viewer to brace; the first stops working.
- **Photosensitivity.** The flash is a single frame-pair that decays in ~0.1 s, never a strobe (WCAG 2.3.1: no more than
  three flashes in a second). `calm: true` (`?calm` in the template) takes the flash to a third, drops the tear and halves
  the shake. Say in the caption that the video has a jump scare.
- **Loudness.** The stinger peaks near -4 dBFS against a bed around -38: a 20 dB jump. On a phone at night that is a lot;
  keep `masterDb` at 0 or lower and do not boost the mix.
- **Dread, not injury.** The scare is a face at the lens. No depicted harm to real or identifiable people.
- **End on black.** The cut is the fade: no fade out. A hold on black plus a quiet outro (the music box) lets the viewer
  breathe and makes the loop-back to the first frame land.
