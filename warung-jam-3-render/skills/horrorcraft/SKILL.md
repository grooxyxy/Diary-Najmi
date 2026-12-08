---
name: horrorcraft
description: >-
  Builds horror scenes, games, animations, web pages and short videos (a vertical 9:16 TikTok / Reel / Short by default,
  also 16:9, square, 4K) as a lit 3D diorama of silhouettes seen from inside: cold light and deep fog, pieces printed
  with damp, rust, moss and cracks, one failing warm lamp, a lens that is slightly wrong (grain, vignette, flicker, a
  heartbeat, optional VHS tracking tear). Directed, not just rendered: a moving camera rig (creep, hesitate, orbit, pan,
  dutch, dolly zoom, rack focus, handheld, shake), animation principles (anticipation, stepped "on twos" motion, squash
  and stretch, overshoot), GENERATED sound effects (creaks, knocks, bells, breath, heartbeat, whispers, music box,
  stingers, wind and drone beds, a reverb room; no samples) and one properly built jumpscare (lull, anticipation, hit,
  cut to black) with a calm mode. Built in the browser with three.js, no image generation needed, for any place (a
  graveyard, a hospital, a forest, a suburb at 3 a.m., a school after hours). Exports an MP4 with the sound mixed in.
  Use when something should look, move or sound frightening or uncanny: horror, creepy, haunted, dread, analog horror,
  found footage, gothic, folk horror, liminal, jumpscare, horror sound effect, horror TikTok / Reel / Short. Not for
  gore, depictions of real people being harmed, or jump-scare spam (one hit per clip); not for papercraft or
  pop-up-book looks.
license: MIT
compatibility: Templates and kit run in any modern browser (three.js r187 via CDN). Scripts need Python 3 with numpy and Pillow; capture.py also needs Playwright with Chrome, and ffmpeg for video. scripts/gen_sfx.mjs needs Node 18+ (no packages).
---

# horrorcraft

A kit and a way of working for horror that is built, not generated: a three.js diorama of thin printed silhouettes in
fog, lit by one cold light and one warm failing one, filmed by a lens that is slightly wrong. It started as a pop-up
book kit; the engine (cards, hinges, folded boxes, a lens with depth of field and a grade, a deterministic clock, a
capture script) is the same and every visible choice is horror: grime instead of fibre, near-black sides and bleed
instead of cream, fog instead of haze, flicker and pulse instead of paper foley.

## 1. The look in 30 seconds

Cold moon (or sodium, or one red bulb) from behind. A pale path leads from the lens into the dark. Dark silhouettes
(dead trees, stones, a crooked house) separate against a LIGHTER fog. Everything is printed with decay: damp, rust,
moss, a crack across the face. One warm light, small and flickering. One thing that does not belong, far away, partly
in fog, not lit better than its surroundings. Grain, a closing vignette, a heartbeat when it matters. Open
`assets/gallery/moonfog-wide.jpg` before you build anything.

## 2. What it is not

- Not paper: no cream or tan anywhere, no pale rim or sticker outline, no visible fibre, no layered-collage lips.
- Not "dark": a black bottom half is a failure, not a mood (`references/look.md` 6).
- Not gore or cruelty: dread, not injury. No depicted harm to real or identifiable people.
- Not a jump-scare machine: one hard hit per clip at most, only after a long quiet (`references/dread.md`).

## 2b. What is new in this version

| Add-on | Lib | Read |
|---|---|---|
| **Portrait, TikTok-ready**: 1080x1920 by default, subject lifted clear of the caption, `?safe=tiktok`, `--preset tiktok` | harness `size`, `dread-camera.js` `subjectY`, `capture.py` | `portrait.md` |
| **Camera movement**: a shot list, pure in the clock: creep, hesitate, orbit, pan, whip, dutch, vertigo, rack focus, handheld, shake | `dread-camera.js` | `camera.md` |
| **Animation principles**: the twelve, as pure functions (easing, on twos, anticipation, overshoot, squash, follow-through, arcs) | `dread-anim.js` | `animation.md` |
| **Generated sound effects**: 18 voices, a mixer with pan / distance / reverb room / ducking, live playback, a CLI, a sound lab page | `dread-sfx.js`, `scripts/gen_sfx.mjs`, `sfx-lab.html` | `horror-sound.md` |
| **Jumpscare**: lull, anticipation, hit, aftermath, cut to black; `lunge` / `blackout` / `cut`; `calm` mode | `dread-scare.js` | `jumpscare.md` |

`assets/templates/stage-3d/scene.js` ("Hollow Lane") is now a directed 22-second vertical short that uses all five; read its
section 4 as the pattern for your own film.

## 2c. Captions per dialog and a channel watermark

`assets/lib/dread-caption.js` burns text into the frame (after the lens, so it is in the exported MP4 and untouched by grain, flicker
or the cut to black): `createCaptions(H, { lines, watermark })`, then `await C.ready`. Dialog is data (`templates/stage-3d/dialog.js`:
`{ at, dur, text, who?, style: 'thought' | 'say' | 'whisper' | 'shout' }`), one caption per line, kept above the platform's unsafe
bottom (`safe: 'tiktok' | 'meta' | 'shorts'`). The watermark (`assets/brand/pukul-tiga-watermark.png`, `-wordmark.png` without the
handles row) sits top left at 30 % of the width, 60 % opacity, with a dark halo. Switches: `?nocaptions`, `?nowm`, `?nofigure` (the
empty lane, for a profile picture). `node scripts/export_srt.mjs` writes `captions.srt` from the same dialog. The harness gained
`H.overlays` (functions drawn after the lens). The sound stays synthesised: the captions are text, not a voice.

## 3. Brief to spec (do this before code)

Fill one row of `references/worlds.md` for the brief: the place, 2 to 3 silhouette families, the decay marks, the one
light, the wrong thing. Then derive colours by role (`references/palettes.md`): ground, path, pieces, the wrong note, the
practical light, fog lighter than the ground. State the spec in a few lines, then build.

## 4. Build path

1. Copy `assets/templates/stage-3d/` and `assets/lib/` into the project (keep the import-map names: `horrorcraft/lib/...`).
2. Keep `harness.js` as it is. Replace `scene.js` with your world; `assets/examples/graveyard.js` shows how a recipe
   becomes outline + paint pieces (never reuse its pieces for another place).
3. `createHarness({ mood, ground, stock, view, light, lens, surface })`: mood is `moonfog | sodium | embers | dawn` or one
   of yours; `surface` tunes the grime (`stains`, `damp`, `cracks`, `mould`, `grit`).
4. Print the ground with `H.printGround(...)`, add pieces with `H.popup(outline, paint, { x, z, yaw, scale, cross, sway,
   edgeWidth: 0 })`, fold boxes with `boxFold`, add lamps with `H.lamp(x, y, z, k, range)` and `H.glowing(group)`.
5. Add life (`createLife`: `mist`, `motes`, `flock`) and the dread hooks (`H.onStep`: lamp flicker, `H.post.flicker`,
   `H.post.pulse`, the figure's turn) as in the template.
6. Render a first frame at a settled time and check the gates in `references/look.md` 7 before adding more pieces.
7. **Direct it** (the film pattern, `scene.js` section 4): build the beat sheet first (`dread.md` 3 and `portrait.md`: hook in
   the first second, one reveal, one hit, end on black), then in order: `createCameraRig(...)` + `rig.install()`; the lamp / figure
   step hook (register it BEFORE the scare); `createSfx(H, { duration })` with `S.bed`, `S.at`, `S.steps`, `S.silence`;
   `createScare(H, { at, figure, rig, sfx })`; `H.film = { duration, fps }`; `H.start()`. Start the world already standing
   (`autoOpen: false` and `H.hinges.forEach((h) => h.reset(1))`): a pop-up rise on screen is paper, not horror.
8. **Export**: `python scripts/capture.py <project> --preset tiktok --page <path to index.html>` writes `frames/film.mp4`
   (1080x1920, 30 fps, H.264 + AAC, the generated sound in). `time=SEC --safe tiktok` for stills with the caption area drawn.

Run the template in a browser from the project folder (any static server), or capture with
`python scripts/capture.py <project> overview time=6 video=20,24 --size 9:16`. Useful switches while tuning:
`?mood=NAME`, `?vhs`, `?nomist`, `?nofg`, `?nochroma`, `?nosharpen`, `?noedgeLine`, `?noao`, `?nomaxBlur`.

## 5. Knobs you will touch

Lens (`createHarness({ lens })` or `H.post.o.<name>` at run time): `haze*` (fog), `exposure`, `contrast`, `saturation`,
`vignette`, `grain`, `chroma`, `maxBlur`, and the horror set `scan`, `tear`, `noise`. Per frame: `H.post.flicker`,
`H.post.pulse`. Lights: moods in `harness.js` (`MOODS`), sets in `assets/lights.json`. Tables and numbers:
`references/look.md` 2 and 3.

## 6. Motion, timing, camera, sound

Withhold, hold still, change once. Beats for a 20-second clip, the flicker and pulse hooks and the laws are in
`references/dread.md`. The camera's moves and rules: `camera.md`. The twelve animation principles for horror: `animation.md`.
The generated sound, its mix and the CLI: `horror-sound.md`. The jumpscare and its safety rules: `jumpscare.md`. Vertical
video: `portrait.md`. Motion primitives (springs, easing, rise choreography) are in `references/motion.md`.

Rules that hold across all of them: everything is a pure function of the clock (no `Math.random`, no wall time); one thing
moves per beat; sound leads the picture; one hard hit per clip, after the longest quiet; never end on a fade, end on black.

## 7. Which reference to open

| Need | File |
|---|---|
| Numbers, knobs, failures and fixes, look gates | `look.md` |
| Colour roles, fog and light rules | `palettes.md` |
| Place, silhouettes, decay, the wrong thing | `worlds.md` |
| Timing, camera, flicker, pulse, sound | `dread.md` |
| Camera moves and rules (rig) | `camera.md` |
| The twelve animation principles, recipes | `animation.md` |
| Generated sound effects, the mix, the CLI | `horror-sound.md` |
| The jumpscare: phases, kinds, safety | `jumpscare.md` |
| Vertical video: TikTok / Reels / Shorts | `portrait.md` |
| The frames the template makes | `gallery.md` |
| Engine internals (written for the original card vocabulary: read "paper", "card" as "surface", "piece") | `three-js.md`, `structures.md`, `mechanisms.md`, `procedural-art.md`, `motion.md`, `sound.md`, `formats.md`, `engines.md`, `process.md` |

## 8. Known limits of this version

- Checked in headless Chromium (software GL): the template renders the 9:16 film, the stills at the hook, the hit and the black
  cut look as intended, `node tests/unit.mjs` passes (23 tests, including the sfx, camera and scare), and capture.py's `film`
  shot exports an MP4 (H.264 + AAC, mix at about -18 LUFS, peak -4 dBFS; verified on a 3 s window around the scare, the full 22 s
  was not rendered in the sandbox because software H.264 encoding there is slow). Not checked by ear: the sound is validated by spectrum and level, not by
  listening. Audition it (`sfx-lab.html`, or `gen_sfx.mjs --all`) and adjust `LEVELS` and the event `db` to taste.
- The sound is synthesised; it is good for beds, creaks, knocks, bells, breaths, hits and risers, and it will not replace
  recorded voices or a composed score. The `whisper` voice is deliberately not words.
- The camera rig and scare are for the 3D harness; the figure card lunge uses a flat cross card, so keep the hit short
  (the template's 0.8 s hold) and cut to black before the card's thin edge shows.
- Some engine reference files still use the original vocabulary and a few numbers from the paper look (colours, edge
  rims). When a reference and `look.md` disagree, `look.md` wins. `sound.md` is the old paper foley: use `horror-sound.md`.
- The 2D (Canvas/SVG) template and the image-generation notes from the original kit were removed; horror here is 3D.
